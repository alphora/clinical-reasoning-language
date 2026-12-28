import { pruneInteractiveResponse, questionnaireWithoutDefaults, retainInteractiveQuestionnaire } from "./interactiveQuestionnaireResponse";
import { installBooleanAnswerClearControls } from "./lformsBooleanControls";
import { installPresentationChoiceGroups } from "./lformsPresentationGroups";
import { installLformsReviewControls, LFORMS_REVIEW_STYLE } from './lformsReviewControls';
import { caseAnswerSnapshot, compareCaseAnswers, type CaseChange } from './caseAnswerChanges';

// Self-contained browser function; passed explicit dependencies so the tested functions are the shipped ones.
export function installInteractiveQuestionnaire(prune: typeof pruneInteractiveResponse, withoutDefaults: typeof questionnaireWithoutDefaults,
  retain: typeof retainInteractiveQuestionnaire, inspect: (q: unknown) => string[], booleanControls: typeof installBooleanAnswerClearControls,
  presentationGroups?: typeof installPresentationChoiceGroups, reviewControls?: typeof installLformsReviewControls,
  takeSnapshot: typeof caseAnswerSnapshot = caseAnswerSnapshot, compare: typeof compareCaseAnswers = compareCaseAnswers) {
  const w = globalThis as any, doc = w.document, api = w.acquireVsCodeApi();
  const select = doc.getElementById("codeset"), start = doc.getElementById("start"), next = doc.getElementById("continue");
  // REFACTOR:grounded: changing cases resets the form. Availability alone never replaces edits.
  const restart = doc.getElementById("restart"), defaults=doc.getElementById('default');
  let defaultReason='Select a covered Decision Table row to use Default.', defaultLabel='', defaultBusy=false;
  let stale=false;
  const reset = doc.getElementById("reset"), cancel = doc.getElementById("cancel"), status = doc.getElementById("status");
  const feedback = doc.getElementById("feedback");
  const content = doc.getElementById("questionnaire"), loading = doc.getElementById("loading");
  // Keep the jumps local to this webview and move the keyboard starting point too.
  for (const position of ["top", "bottom"]) {
    doc.getElementById("jump-" + position).addEventListener("click", (event: Event) => {
      event.preventDefault();
      doc.getElementById(position === "top" ? "jump-bottom" : "jump-top").focus({preventScroll:true});
      w.scrollTo(0, position === "top" ? 0 : doc.documentElement.scrollHeight);
    });
  }
  let initiator: any;
  const feedbackFor = (button: any) => {
    initiator = button;
    const area = doc.getElementById(button ? "form-feedback" : "setup-feedback");
    if (feedback.parentElement !== area) area.append(feedback);
  };
  const mount = doc.getElementById("form"), outcomes = doc.getElementById("outcomes");
  const assessment=doc.getElementById('assessment');
  const showAssessment=(label?:string)=>{assessment.textContent=label??'';assessment.hidden=!label;};
  const results = doc.getElementById("results"), warnings = doc.getElementById("warnings"), warningList = doc.getElementById("warning-list");
  let definitionWarnings: string[] = [], evaluationWarnings: string[] = [];
  const showWarnings = () => {
    const messages = [...new Set([...definitionWarnings, ...evaluationWarnings])];
    warningList.replaceChildren();
    for (const message of messages) { const li = doc.createElement("li"); li.textContent = message; warningList.appendChild(li); }
    doc.getElementById("warning-summary").textContent = `Warnings (${messages.length})`;
    warnings.hidden = messages.length === 0;
  };
  let token = 0, render = 0, busy = false, ready = false, blocked = false, q: any, response: any, snapshot: any, subject: string;
  let transitioning = false, hasResult = false;
  // A terminal outcome, an empty assessment and a failed render all have !ready
  // without being in flight. Availability can overlap any of these phases.
  let initializing = true, available = true, mounting = false;
  let priorFocus: any;
  let observing = false, editError = false;
  let dependencies: Record<string, string[]> = {};
  let groupDispose: (() => void) | undefined;
  let savedCaseResult=false;
  // REFACTOR:grounded. A renderer export is a draft. Keep the last returned status
  // separately, even when LForms replaces the editable response while mounting.
  let responseSource='', returnedStatus='', reached=false, terminalDecision=false;
  // REFACTOR:grounded. These belong to the last evaluation, independent of verdict refreshes.
  let verifiedHandoff=false, canonicalDisplays:Record<number,{label:string;title:string}>={};
  const completion=doc.getElementById('completion'), notice=doc.getElementById('completion-warning');
  const completionValue=doc.getElementById('completion-value');
  const updateCompletion=()=>{
    const legacy=responseSource==='legacy';
    const verified=!!responseSource && !legacy;
    const complete=verified && returnedStatus==='completed';
    const inProgress=verified && returnedStatus==='in-progress';
    const missing=verified && !returnedStatus;
    const label=legacy?'Not verified':complete?'Complete':inProgress?'In progress':
      missing?'Unavailable':returnedStatus.replace(/-/g,' ');
    const handoff = verifiedHandoff && inProgress;
    terminal=handoff || (terminalDecision && !(q && inProgress));
    results.toggleAttribute('data-determined',reached || handoff);
    results.toggleAttribute('data-handoff',handoff);
    completion.hidden=!responseSource;
    completionValue.textContent=responseSource?label:'';
    completionValue.dataset.status=verified?returnedStatus:'';
    notice.hidden=!(verified && reached && !complete && !handoff);
    notice.textContent=notice.hidden?'':!q || missing
      ? 'A decision was reached without a response status. Completion cannot be confirmed.'
      : responseSource==='questionnaire-package' && inProgress
        ? 'A decision was reached. Select Continue to submit the response.'
        : 'A decision was reached, but the questionnaire response is not complete.';
    doc.getElementById('result-heading').hidden=!activityLabels.length;
    results.hidden=!activityLabels.length && !responseSource;
  };
  let terminal=false, adHoc=false, changes=new Map<string,CaseChange>();
  // Keep only the selected example, using the same LForms export as subsequent edits.
  // This is separate from the host's previous-case comparison and never submitted.
  let caseAnswers:ReturnType<typeof caseAnswerSnapshot>|undefined, captureReference=false, invalidReference=false;
  function markEdits(current:any) {
    changes.clear();
    if (caseAnswers) for (const change of compare(caseAnswers,takeSnapshot(q,current),true)) {
      changes.set(change.linkId,change);
    }
  }
  let reviewDispose: (() => void) | undefined, review: any, evaluationId = '', outcomeValid = false;
  // Keep the last explicit reveal across LForms remounts on Continue or edit.
  const flagScroll:{consumed?:string}={};
  function attachReviewControls(){
    reviewDispose?.();
    reviewDispose=reviewControls?.(mount,()=>review?.questions??[],
      (action,linkId)=>send('questionReviewAction',{action,linkId,evaluationId}),()=>!busy&&!stale&&ready,changes,
      ()=>outcomeValid&&!invalidReference&&!stale&&!editError,flagScroll);
  }
  function clearChanges(){
    changes.clear();
    for(const badge of mount.querySelectorAll('.crl-case-change'))badge.remove();
  }
  let activityLabels:string[]=[];
  const send = (type: string, extra = {}) => api.postMessage({ type, token, ...extra });
  const controls = () => {
    const pending = initializing || !available || busy || mounting || transitioning;
    if (pending && !content.inert) {
      priorFocus = busy && initiator ? initiator : content.contains(doc.activeElement) ? doc.activeElement : undefined;
    }
    content.inert = pending;
    content.setAttribute("aria-busy", String(pending));
    loading.hidden = !pending;
    // Only manual work can be cancelled. A policy hold still blocks the form
    // after that work ends.
    cancel.hidden = cancel.disabled = stale || !busy || transitioning || !initiator;
    mount.dispatchEvent(new w.Event('crl-review-state'));
    for(const button of outcomes.querySelectorAll('button'))button.disabled=pending || stale || !outcomeValid || (savedCaseResult && !ready) || button.dataset.unavailable==='true';
    start.disabled = busy || !select.value || hasResult; next.disabled = busy || !ready || !q || blocked || editError || terminal;
    if(terminal)next.title=verifiedHandoff ? 'Continues in another artifact. Edit an answer to continue here.'
      : 'A determination has been reached. Edit an answer to continue.';
    else next.removeAttribute('title');
    select.disabled = transitioning;
    defaults.disabled=busy||stale||!!defaultReason;defaults.title=defaultReason||`Load selected row: ${defaultLabel}`;
    doc.getElementById('ad-hoc').hidden=!adHoc;
    reset.disabled = !select.value || transitioning;
    if (stale) start.disabled = next.disabled = reset.disabled = select.disabled = true;
    const usable=!pending && !stale && !blocked && !editError && !invalidReference;
    next.classList.toggle('recommended',usable && !next.disabled);
    reset.classList.toggle('recommended',usable && adHoc && terminal && !reset.disabled && (ready || !q));
    mount.inert = stale || !ready;
    mount.setAttribute("aria-busy", String(pending));
    if (!pending && priorFocus) {
      const target = priorFocus;
      priorFocus = undefined;
      if (target.isConnected && (doc.activeElement === doc.body || doc.activeElement === cancel)) target.focus({preventScroll:true});
    }
  };
  const error = (e: any) => { status.textContent = `Could not update the questionnaire: ${e.message ?? e}`; };
  const exported = () => {
    const qr = w.LForms.Util.getFormFHIRData("QuestionnaireResponse", "R4", mount, { subject: { reference: subject } });
    if (!qr) throw new Error("LForms did not return a QuestionnaireResponse.");
    // LForms exports a fresh authored time. No custom clinical-resource or per-answer timestamp handling.
    return { ...response, ...qr, item: qr.item ?? [], questionnaire: q.url + (q.version ? "|" + q.version : ""), subject: { reference: subject }, status: "in-progress" };
  };
  const mountForm = async (suppressDefaults: boolean, focus?: { id: string; start: number | null; end: number | null; direction: string }) => {
    const mine = ++render;
    ready = false; observing = false; mounting = !!q; controls();
    reviewDispose?.();reviewDispose=undefined;groupDispose?.(); groupDispose = undefined;
    mount.replaceChildren();
    if (!q) return;
    try {
      let form = w.LForms.Util.convertFHIRQuestionnaireToLForms(suppressDefaults ? withoutDefaults(q) : q, "R4");
      if (response) form = w.LForms.Util.mergeFHIRDataIntoLForms("QuestionnaireResponse", response, form, "R4");
      let timeout: any;
      try {
        await Promise.race([w.LForms.Util.addFormToPage(form, "form", { prepopulate: false }),
          new Promise((_, reject) => { timeout = w.setTimeout(() => reject(new Error("The form did not finish rendering. Reset to retry.")), 15000); })]);
      } finally { w.clearTimeout(timeout); }
      if (render !== mine) return;
      groupDispose = presentationGroups?.(mount, q, observe);
      snapshot = exported();
      if (adHoc) markEdits(snapshot);
      else if (!suppressDefaults && captureReference) caseAnswers=takeSnapshot(q,snapshot);
      attachReviewControls();
      // Keep intentional empty items that the renderer omits in its export.
      response = { ...response, ...snapshot, item: response?.item ?? snapshot.item };
      ready = true; observing = true; mounting = false;
      if(savedCaseResult && !suppressDefaults)send('savedCaseReady',{evaluationId});
      controls();
      if (focus) {
        const element = doc.getElementById(focus.id);
        const target = element?.matches('label') ? element.querySelector('input[type="radio"]') : element;
        if (target && mount.contains(target)) {
          target.focus({ preventScroll: true });
          if (focus.start !== null && typeof target.setSelectionRange === "function")
            target.setSelectionRange(focus.start, focus.end, focus.direction);
        }
      }
      const element = mount.querySelector("wc-lhc-form");
      element?.addEventListener("onFormChange", observe);
    } catch (e) { if (render === mine) { ready = false; mounting = false; error(e); controls(); } }
  };
  function observe() {
    if (!observing || busy || !ready) return;
    try {
      const current = exported(), delta = prune(q, snapshot, current, retain, dependencies);
      const unsupported = inspect(delta.questionnaire);
      if (editError) status.textContent = blocked
        ? "This form cannot be submitted because the renderer does not support: " + unsupported.join("; ")
        : "Answers available. Continue to re-evaluate.";
      editError = false;
      if (!delta.changed) { controls(); return; }
      // Snapshot is only the current renderer value, never a branch history.
      response = delta.response;
      q = delta.questionnaire;
      blocked = unsupported.length > 0;
      snapshot = current;
      verifiedHandoff=false;canonicalDisplays={};
      terminal=false;adHoc=true;markEdits(current);
      outcomeValid=false;send('answersChanged',{evaluationId});outcomes.replaceChildren();
      results.hidden = true; evaluationWarnings = []; showWarnings();
      status.textContent = "Answers changed. Continue to re-evaluate.";
      if (delta.pruned) {
        status.textContent = "Dependent questions and answers removed. Continue to re-evaluate.";
        const active = doc.activeElement;
        const id = active?.id || active?.closest('label')?.id;
        const focus = id && mount.contains(active) ? { id, start: active.selectionStart ?? null, end: active.selectionEnd ?? null, direction: active.selectionDirection } : undefined;
        void mountForm(true, focus);
      }
      if (blocked) status.textContent = "This form cannot be submitted because the renderer does not support: " + unsupported.join("; ");
      controls();
    } catch (e) { outcomeValid=false;results.hidden=true;send('answersChanged',{evaluationId});editError = true; error(e); controls(); }
  }
  // Native input/change handle other widgets. ng-zorro Booleans cancel those events;
  // the clear adapter explicitly observes clears, and onFormChange handles selections.
  mount.addEventListener("input", observe);
  mount.addEventListener("change", observe);
  booleanControls(mount, observe);
  next.addEventListener("click", () => {
    observe();
    if (!ready || busy || blocked || editError || terminal) return;
    try {
      const current = exported();
      // Keep the current pruned tree, including explicit clears omitted by LForms.
      response = { ...response, ...current, item: response?.item ?? current.item };
      feedbackFor(next);
      busy = true; status.textContent = ""; controls();
      send("continue", { questionnaire: q, response });
    } catch (e) { results.hidden=true;editError = true; error(e); controls(); }
  });
  start.addEventListener("click", () => { if (busy || hasResult) return; feedbackFor(start); busy = true; status.textContent = ""; controls(); send("start"); });
  defaults.addEventListener('click',()=>{if(defaults.disabled)return;observe();feedbackFor(defaults);defaultBusy=true;busy=true;status.textContent='';controls();send('default');});
  const clear = () => { ++render;mounting=false;feedbackFor(undefined);showAssessment();reviewDispose?.();reviewDispose=undefined;outcomeValid=false;evaluationId='';review=undefined;activityLabels=[]; ready = false; blocked = false; editError = false; hasResult = false; q = response = snapshot = undefined; mount.replaceChildren(); outcomes.replaceChildren(); results.hidden = true; evaluationWarnings = []; showWarnings(); };
  const showOutcomes=(activities:string[])=>{
    activityLabels=activities;
    outcomes.replaceChildren();
    for(const [index,activity] of activities.entries()){
      const row=doc.createElement('div');row.className='interactive-outcome';
      const display=canonicalDisplays[index];
      const text=doc.createElement('p');text.textContent=display?.label ?? activity;
      if(display)text.title=display.title;
      row.append(text);
      if(review){const button=doc.createElement('button'),state=review.outcomes?.[index];button.type='button';
        button.textContent='Verdict: '+(state?.label??'Unavailable');button.title=state?.reason??(savedCaseResult?'Set verdict for this case only':'Set verdict for the corresponding route');
        button.dataset.unavailable=String(!state || !!state.reason);button.disabled=!state||!!state.reason;
        button.onclick=()=>{if(!button.disabled)send(savedCaseResult?'savedCaseVerdict':'outcomeVerdict',{index,evaluationId});};row.append(button);}
      outcomes.append(row);
    }
  };
  select.addEventListener("change", () => { if (transitioning) return; transitioning = true; controls(); send("select", { id: select.value }); });
  restart.addEventListener("click",()=>{if(stale && !transitioning){transitioning=true;controls();send("restart");}});
  reset.addEventListener("click", () => { if (transitioning) return; transitioning = true; controls(); send("reset"); });
  cancel.addEventListener("click", () => { if (transitioning || !busy) return; transitioning = true; controls(); send("cancel"); });
  w.addEventListener("message", (event: any) => {
    const m = event.data;
    if(m.type==='referenceInvalid' && m.token===token){
      invalidReference=true;captureReference=false;caseAnswers=undefined;clearChanges();controls();return;
    }
    if(m.type==='savedCaseInvalid' && m.token===token && m.evaluationId===evaluationId){
      terminal=false;
      if(m.retireReference){invalidReference=true;captureReference=false;caseAnswers=undefined;}
      if(m.retireReference || !adHoc)clearChanges();
      outcomeValid=false;outcomes.replaceChildren();results.hidden=true;
      if(m.message)status.textContent=m.message;
      controls();return;
    }
    if(m.type==='caseAvailability' && m.token===token){
      available=m.available;
      controls();
      return;
    }
    if(m.type==='interrupted' && m.token===token){
      transitioning=busy=defaultBusy=false;
      if(m.id)select.value=m.id;
      status.textContent='The policy changed before the action could start. Try again.';
      controls();
      return;
    }
    if(m.type==='defaults'&&m.token===token){defaultReason=m.reason??'';defaultLabel=m.label??'';controls();return;}
    // Reset, select and cancel acknowledge with a new token. Ignore the outgoing request until then.
    if(transitioning && m.token===token && (m.type==="result" || m.type==="error"))return;
    if(m.type === "definitionStale"){
      if(typeof m.token!=="number" || m.token<=token)return;
      token=m.token;initializing=false;stale=true;adHoc=false;captureReference=false;caseAnswers=undefined;clearChanges();
      busy=false;outcomeValid=false;results.hidden=true;transitioning=false;restart.hidden=false;status.textContent=m.message;controls();return;
    }
    if(m.type === "restartError"){if(m.token!==token)return;transitioning=false;status.textContent=m.message;controls();return;}
    if (m.type === "initial") {
      if(m.token<token)return;
      initializing=false;stale=false;restart.hidden=true;terminal=false;adHoc=false;invalidReference=false;caseAnswers=undefined;changes.clear();
      next.removeAttribute('title');
      available=m.available??available;
      dependencies = m.dependencies ?? {};
      defaultReason=m.defaults?(m.defaults.reason??''):'Default is unavailable.';defaultLabel=m.defaults?.label??'';defaultBusy=false;
      definitionWarnings = m.warnings ?? []; warnings.open = false;
      token = m.token; busy = false; transitioning = false; clear(); select.replaceChildren();
      for (const state of m.states) { const o = doc.createElement("option"); o.value = state.id; o.textContent = state.label; select.appendChild(o); }
      if(m.selectedId)select.value=m.selectedId;
      select.hidden = m.states.length < 2;
      doc.getElementById("codeset-label").hidden = m.states.length < 2;
      subject = m.subject;
      status.textContent = m.error || (m.initialStateError ? `Initial requests could not be loaded: ${m.initialStateError} Select Default to load the selected row.` : m.states.length ? "Select Start to begin or Default to load the selected row." : "Select Default to load the selected row, or add an initial request to start an empty assessment.");
      if(m.loadingCase){busy=true;status.textContent='';}
      controls();
    } else if (m.type === "cancelled") {
      token = m.token;if(!defaultBusy){outcomeValid=false;results.hidden=true;}defaultBusy=false; busy = false; transitioning = false; if (m.id) select.value = m.id; status.textContent = m.message; controls();
      if(doc.activeElement===cancel || doc.activeElement===doc.body) {
        initiator?.focus({preventScroll:true});
      }
    } else if (m.type === "reset") {
      adHoc=false;
      if(!m.keepReference){caseAnswers=undefined;invalidReference=false;}
      token = m.token;defaultBusy=false; busy = false; transitioning = false; subject = m.subject; terminal=false;changes.clear();clear();
      next.removeAttribute('title');
      if (m.id) select.value = m.id;
      showAssessment(m.label ? (m.emptyAssessment ? m.label : 'Initial state: '+m.label) : undefined);
      status.textContent = m.emptyAssessment ? "Ready for an empty assessment. Select Start to begin or Default to load the selected row." : "Select Start to begin."; controls();
      if(doc.activeElement===reset || doc.activeElement===doc.body)start.focus({preventScroll:true});
    } else if(m.token===token && m.type==='reviewError'){status.textContent=m.message;
    } else if(m.token===token && m.type==='review' && m.evaluationId===evaluationId){
      // A disclosure render ACK refreshes verdicts too. Keep the focused group
      // button mounted while the same questions remain on screen.
      review=m.review;
      if(outcomeValid) {
        terminalDecision=review?.terminal ?? terminalDecision;
        reached=review?.determinationReached ?? review?.terminal ?? reached;
        showOutcomes(activityLabels);
        updateCompletion();
      }
      controls();
    } else if (m.token === token && m.type === "result") {
      if(m.states){select.replaceChildren();for(const state of m.states){const option=doc.createElement('option');option.value=state.id;option.textContent=state.label;select.append(option);}select.value=m.selectedId;select.hidden=m.states.length<2;doc.getElementById('codeset-label').hidden=m.states.length<2;}
      defaultBusy=false;busy = false; editError = false; hasResult = true; q = m.questionnaire; response = m.response; subject = m.subject;
      review=m.review;evaluationId=m.evaluationId;
      savedCaseResult=!!m.savedForm;
      canonicalDisplays=m.canonicalDisplays ?? {};
      verifiedHandoff=m.verifiedHandoff===true && (m.responseSource==='saved'||m.responseSource==='next-question');
      terminalDecision=m.terminal===true;
      reached=m.determinationReached ?? terminalDecision;
      responseSource=m.responseSource ?? '';
      returnedStatus=m.response?.status ?? '';
      adHoc=m.adHoc ?? (!m.savedForm && !m.defaulted);
      invalidReference=false;
      captureReference=!adHoc;
      if(captureReference)caseAnswers=undefined;
      changes=new Map((m.caseChanges??[]).map((item:any)=>[item.linkId,item]));
      outcomeValid=!m.savedForm || !!m.savedResult;
      showOutcomes(savedCaseResult && m.savedResult?[m.savedResult]:m.activities);
      updateCompletion();
      status.textContent = q ? "" : m.activities.length ? "Select Reset to start again." : "The engine returned no questionnaire or activities.";
      if(m.savedForm || m.defaulted) showAssessment(m.defaultLabel);
      evaluationWarnings = m.warnings ?? []; showWarnings();
      blocked = !!m.unsupported?.length;
      if (blocked) status.textContent = "This form cannot be submitted because the renderer does not support: " + m.unsupported.join("; ");
      void mountForm(false);
    } else if (m.token === token && m.type === "error") {
      if(!defaultBusy) { outcomeValid=false;results.hidden=true; }
      defaultBusy=false;busy = false; status.textContent = m.message; controls();
    }
  });
  controls(); send("ready");
}

export function interactiveQuestionnaireHtml(nonce: string, cspSource: string, asset: (name: string) => string,
  inspect: (q: unknown) => string[] = () => []): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${cspSource}; style-src 'unsafe-inline' ${cspSource}; script-src 'nonce-${nonce}';">
<link rel="stylesheet" href="${asset("styles.css")}"><style>
body{padding:16px;color:var(--vscode-editor-foreground,#222);background:var(--vscode-editor-background,#fff);font:14px var(--vscode-font-family,Arial)}
nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}button,select{padding:6px 10px;font:inherit}button{cursor:pointer}button:disabled{cursor:default}#status{line-height:1.5}#status:empty{display:none}h1{font-size:18px}
#questionnaire[inert]{opacity:.45}
#loading:not([hidden]){position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;cursor:progress}
#loading [role=progressbar]{width:26px;height:26px;border:3px solid var(--vscode-panel-border,#888);border-top-color:var(--vscode-progressBar-background,#007acc);border-radius:50%;box-shadow:0 0 0 8px var(--vscode-editor-background,#fff);background:var(--vscode-editor-background,#fff);animation:spin .85s linear infinite}
@keyframes spin{to{transform:rotate(1turn)}}
@media(prefers-reduced-motion:reduce){#loading [role=progressbar]{animation:none}}
#results:not([hidden]){display:flex;flex-wrap:wrap;align-items:flex-start;gap:4px 12px;margin-top:16px;padding:12px 16px;border:1px solid var(--vscode-panel-border,#777);border-radius:4px}
#completion,#completion-warning{flex-basis:100%;line-height:1.45;margin:0}
#completion{color:var(--vscode-foreground)}
#results[data-determined] #outcomes p,#results:not([data-determined]) #completion-value[data-status="in-progress"],#results[data-handoff] #completion-value[data-status="in-progress"]{text-shadow:0 0 3px #ffd54f,0 0 7px #ffd54f}
#results[data-determined]:not([data-handoff]) #completion-value[data-status="in-progress"]{color:var(--vscode-errorForeground,#f48771);font-weight:600}
#completion-value[data-status="completed"]{color:var(--vscode-testing-iconPassed,#73c991)}
#completion-warning{border-left:3px solid var(--vscode-editorWarning-foreground,#cca700);padding-left:8px;color:var(--vscode-editorWarning-foreground,#cca700)}
#results h2{font-size:16px;line-height:24px;margin:0}
#outcomes{flex:1;min-width:0}#outcomes p{line-height:24px;margin:0;overflow-wrap:anywhere}
.interactive-outcome+.interactive-outcome{margin-top:6px}
#outcomes button{max-width:100%;overflow-wrap:anywhere}
footer{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:start;gap:4px 12px;margin-top:8px}
#jump-top{grid-column:2;grid-row:1}
#warnings summary{cursor:pointer;line-height:24px;color:var(--vscode-editorWarning-foreground,#c79420)}
#warning-list{line-height:1.5;overflow-wrap:anywhere;margin:4px 0 0;padding-inline-start:18px}
@media(max-width:190px){#warnings{grid-row:2;grid-column:1/-1}}
${LFORMS_REVIEW_STYLE}
@media(max-width:500px){
body{margin:0;padding:10px 8px}
lhc-item-question:has(>.crl-question-review-tools){padding-right:0}
lhc-item-question:has(>.crl-question-review-tools)>.lhc-de-label-button{box-sizing:border-box;padding-right:78px;min-height:24px}
lhc-item-question:has(>.crl-question-review-tools)>.lhc-de-input-unit{width:100%!important}
}
.questionnaire-actions,#feedback{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.questionnaire-actions[hidden],.questionnaire-actions [hidden],#feedback [hidden]{display:none!important}
.questionnaire-actions{font:12px var(--vscode-editor-font-family,monospace)}
.questionnaire-actions button,#feedback button,.interactive-outcome button{font:12px var(--vscode-editor-font-family,monospace);cursor:pointer;padding:1px 8px;min-height:24px;border-radius:0;border:1px solid var(--vscode-contrastBorder,var(--vscode-panel-border,#454545));background:var(--vscode-editorWidget-background,#252526);color:var(--vscode-foreground,#eee)}
.questionnaire-actions select{max-width:100%;min-width:0;padding:2px 4px;min-height:24px;background:var(--vscode-dropdown-background,#333);color:var(--vscode-dropdown-foreground,#eee);border:1px solid var(--vscode-dropdown-border,#555)}
:is(.questionnaire-actions,#feedback,.interactive-outcome) button:enabled:hover{background:var(--vscode-toolbar-hoverBackground,#454545)}
:is(.questionnaire-actions,#feedback,.interactive-outcome) button:disabled{opacity:.5;cursor:default}
:is(.questionnaire-actions,#feedback,.interactive-outcome) button:focus-visible{outline:1px solid var(--vscode-focusBorder,#007fd4);outline-offset:2px}
#continue{background:var(--vscode-button-background,#0e639c);color:var(--vscode-button-foreground,#fff);border-color:var(--vscode-contrastActiveBorder,var(--vscode-button-background,#0e639c))}
#continue:enabled:hover{background:var(--vscode-button-hoverBackground,#1177bb)}
#continue:disabled{background:var(--vscode-button-secondaryBackground,#383838);color:var(--vscode-disabledForeground,#aaa);opacity:1}
#form-actions button.recommended:enabled{background:var(--vscode-button-secondaryHoverBackground,rgba(255,255,255,.06));border-color:var(--vscode-button-border,#297aa0);color:var(--vscode-foreground,#eee);filter:drop-shadow(0 0 3px #ffd54f) drop-shadow(0 0 6px #ffd54f)}
#form-actions button.recommended:enabled:hover{background:var(--vscode-button-secondaryBackground,transparent)}
#ad-hoc{font:600 12px/18px var(--vscode-font-family,sans-serif);color:#362600;background:#ffe393;border-radius:3px;padding:1px 5px;white-space:nowrap}
#form-actions{margin-top:12px}.assessment-actions{display:flex;gap:6px;margin-inline-start:auto;flex-wrap:wrap}#status{flex:1 1 11em;overflow-wrap:anywhere;margin:8px 0}
@media(max-width:340px){#form-actions button{padding-inline:5px}}
#assessment,#codeset-label{overflow-wrap:anywhere}
.jump{display:block;margin-inline-start:auto;width:max-content;font-size:12px;line-height:24px;color:var(--vscode-textLink-foreground,#356090);text-decoration:none}
.jump:hover,.jump:focus-visible{text-decoration:underline}
header{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
header h1{margin:0 0 8px}
@media(max-width:350px){header{gap:4px}header h1{font-size:15px}#ad-hoc{font-size:11px;padding-inline:4px}}
#more:not([open])>.questionnaire-actions{display:none}
#more{min-width:0;max-width:100%}#more summary{cursor:pointer;padding:4px 0}
#more[open] summary{margin-bottom:4px}
#assessment{margin:6px 0;color:var(--vscode-descriptionForeground,inherit)}
#setup{margin-bottom:8px}
</style></head><body>
<main id="questionnaire" inert aria-busy="true">
<header><h1>FHIR Questionnaire</h1><span id="ad-hoc" role="status" hidden>Ad hoc</span><a class="jump" id="jump-bottom" href="#jump-top">↓ Bottom</a></header>
<div id="setup" class="questionnaire-actions">
<details id="more"><summary>More</summary><div class="questionnaire-actions">
<label id="codeset-label" for="codeset">Initial state</label><select id="codeset"></select></div>
<p id="assessment" hidden></p></details>
</div>
<div id="setup-feedback" aria-live="polite">
<div id="feedback"><p id="status"></p>
<button id="restart" hidden>Restart with current definitions</button></div>
</div>
<div id="form"></div>
<div id="form-actions" class="questionnaire-actions" role="group" aria-label="Questionnaire actions">
<button id="continue" disabled>Continue</button>
<span class="assessment-actions"><button id="default" disabled>Default</button><button id="reset" title="Clear the current form and return to the starting state">Reset</button><button id="start">Start</button></span>
</div>
<div id="form-feedback" aria-live="polite"></div>
<section id="results" aria-labelledby="result-heading" aria-live="polite" hidden><h2 id="result-heading">Result</h2><div id="outcomes"></div>
<p id="completion" hidden>Response: <span id="completion-value"></span></p><p id="completion-warning" role="alert" hidden></p></section>
<footer>
<details id="warnings" hidden><summary id="warning-summary">Warnings</summary><ul id="warning-list"></ul></details>
<a class="jump" id="jump-top" href="#jump-bottom">↑ Top</a>
</footer>
</main>
<div id="loading" class="questionnaire-actions">
<div role="progressbar" aria-label="Loading questionnaire"></div>
<button id="cancel" title="Cancel and keep your answers" hidden disabled>Cancel</button>
</div>
<script nonce="${nonce}" src="${asset("zone.min.js")}"></script><script nonce="${nonce}" src="${asset("lhc-forms.js")}"></script><script nonce="${nonce}" src="${asset("lformsFHIR.min.js")}"></script>
<script nonce="${nonce}">(${installInteractiveQuestionnaire.toString()})(${pruneInteractiveResponse.toString()},${questionnaireWithoutDefaults.toString()},${retainInteractiveQuestionnaire.toString()},${inspect.toString()},${installBooleanAnswerClearControls.toString()},${installPresentationChoiceGroups.toString()},${installLformsReviewControls.toString()},${caseAnswerSnapshot.toString()},${compareCaseAnswers.toString()});</script></body></html>`;
}
