import { pruneInteractiveResponse, questionnaireWithoutDefaults, retainInteractiveQuestionnaire } from "./interactiveQuestionnaireResponse";
import { installBooleanAnswerClearControls } from "./lformsBooleanControls";
import { installPresentationChoiceGroups } from "./lformsPresentationGroups";
import { installLformsReviewControls, LFORMS_REVIEW_STYLE } from './lformsReviewControls';

// Self-contained browser function; passed explicit dependencies so the tested functions are the shipped ones.
export function installInteractiveQuestionnaire(prune: typeof pruneInteractiveResponse, withoutDefaults: typeof questionnaireWithoutDefaults,
  retain: typeof retainInteractiveQuestionnaire, inspect: (q: unknown) => string[], booleanControls: typeof installBooleanAnswerClearControls,
  presentationGroups?: typeof installPresentationChoiceGroups, reviewControls?: typeof installLformsReviewControls) {
  const w = globalThis as any, doc = w.document, api = w.acquireVsCodeApi();
  const select = doc.getElementById("codeset"), start = doc.getElementById("start"), next = doc.getElementById("continue");
  // REFACTOR:grounded: changing cases resets the form. Availability alone never replaces edits.
  const restart = doc.getElementById("restart"), defaults=doc.getElementById('default');
  let defaultReason='Select a covered Decision Table row to use Default.', defaultLabel='', defaultBusy=false;
  let stale=false;
  const reset = doc.getElementById("reset"), cancel = doc.getElementById("cancel"), status = doc.getElementById("status");
  const feedback = doc.getElementById("feedback");
  const more = doc.getElementById("more");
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
    const area = doc.getElementById(button === next || button === start ? "form-feedback" : "setup-feedback");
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
  let observing = false, editError = false;
  let dependencies: Record<string, string[]> = {};
  let groupDispose: (() => void) | undefined;
  let reviewDispose: (() => void) | undefined, review: any, evaluationId = '', outcomeValid = false;
  let activityLabels:string[]=[];
  const send = (type: string, extra = {}) => api.postMessage({ type, token, ...extra });
  const controls = () => {
    mount.dispatchEvent(new w.Event('crl-review-state'));
    for(const button of outcomes.querySelectorAll('button'))button.disabled=busy || stale || !outcomeValid || button.dataset.unavailable==='true';
    start.disabled = busy || !select.value || hasResult; next.disabled = busy || !ready || !q || blocked || editError;
    select.disabled = transitioning;
    defaults.disabled=busy||stale||!!defaultReason;defaults.title=defaultReason||`Load selected row: ${defaultLabel}`;
    cancel.hidden=stale || !busy || transitioning;
    if(stale){start.disabled=true;next.disabled=true;reset.disabled=true;select.disabled=true;cancel.disabled=true;return;}
    reset.disabled = !select.value || transitioning; cancel.disabled = !busy || transitioning;
    mount.inert = busy || !ready;
    mount.setAttribute("aria-busy", String(busy || !ready));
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
    ready = false; observing = false; controls();
    reviewDispose?.();reviewDispose=undefined;groupDispose?.(); groupDispose = undefined;
    mount.replaceChildren();
    if (!q) { controls(); return; }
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
      reviewDispose = reviewControls?.(mount, review?.questions ?? [], (action,linkId)=>send('questionReviewAction',{action,linkId,evaluationId}),()=>!busy && !stale && ready);
      snapshot = exported();
      // Keep intentional empty items that the renderer omits in its export.
      response = { ...response, ...snapshot, item: response?.item ?? snapshot.item };
      ready = true; observing = true; controls();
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
    } catch (e) { if (render === mine) { ready = false; error(e); controls(); } }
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
    } catch (e) { outcomeValid=false;send('answersChanged',{evaluationId});editError = true; error(e); controls(); }
  }
  // Native input/change handle other widgets. ng-zorro Booleans cancel those events;
  // the clear adapter explicitly observes clears, and onFormChange handles selections.
  mount.addEventListener("input", observe);
  mount.addEventListener("change", observe);
  booleanControls(mount, observe);
  next.addEventListener("click", () => {
    observe();
    if (!ready || busy || blocked || editError) return;
    try {
      const current = exported();
      // Keep the current pruned tree, including explicit clears omitted by LForms.
      response = { ...response, ...current, item: response?.item ?? current.item };
      feedbackFor(next);
      outcomeValid=false;busy = true; status.textContent = "Evaluating… Cancel keeps your answers."; controls();
      feedback.scrollIntoView({block:"nearest"});
      send("continue", { questionnaire: q, response });
    } catch (e) { editError = true; error(e); controls(); }
  });
  start.addEventListener("click", () => { if (busy || hasResult) return; feedbackFor(start); busy = true; status.textContent = "Evaluating…"; controls(); send("start"); });
  defaults.addEventListener('click',()=>{if(defaults.disabled)return;observe();feedbackFor(defaults);defaultBusy=true;busy=true;status.textContent=`Loading ${defaultLabel || 'selected row'}… Cancel keeps your answers.`;controls();feedback.scrollIntoView({block:"nearest"});send('default');});
  const clear = () => { ++render;feedbackFor(undefined);showAssessment();reviewDispose?.();reviewDispose=undefined;outcomeValid=false;evaluationId='';review=undefined;activityLabels=[]; ready = false; blocked = false; editError = false; hasResult = false; q = response = snapshot = undefined; mount.replaceChildren(); outcomes.replaceChildren(); results.hidden = true; evaluationWarnings = []; showWarnings(); controls(); };
  const showOutcomes=(activities:string[])=>{
    activityLabels=activities;
    outcomes.replaceChildren();
    for(const [index,activity] of activities.entries()){
      const row=doc.createElement('div');row.className='interactive-outcome';
      const text=doc.createElement('p');text.textContent=activity;row.append(text);
      if(review){const button=doc.createElement('button'),state=review.outcomes?.[index];button.type='button';
        button.textContent='Verdict: '+(state?.label??'Unavailable');button.title=state?.reason??'Set verdict for the corresponding route';
        button.dataset.unavailable=String(!state || !!state.reason);button.disabled=!state||!!state.reason;
        button.onclick=()=>{if(!button.disabled)send('outcomeVerdict',{index,evaluationId});};row.append(button);}
      outcomes.append(row);
    }
  };
  select.addEventListener("change", () => { if (transitioning) return; transitioning = true; clear(); busy = true; controls(); send("select", { id: select.value }); });
  restart.addEventListener("click",()=>{if(stale){status.textContent="Preparing current definitions...";send("restart");}});
  reset.addEventListener("click", () => { if (transitioning) return; transitioning = true; clear(); busy = true; controls(); send("reset"); });
  cancel.addEventListener("click", () => { if (transitioning || !busy) return; transitioning = true; controls(); send("cancel"); });
  w.addEventListener("message", (event: any) => {
    const m = event.data;
    if(m.type==='caseAvailability' && m.token===token){
      doc.body.inert=!m.available;
      const reason='Waiting for the policy to load. Your answers are retained.';
      if(!m.available)status.textContent=reason;
      else if(status.textContent===reason)status.textContent='';
      return;
    }
    if(m.type==='defaults'&&m.token===token){defaultReason=m.reason??'';defaultLabel=m.label??'';controls();return;}
    // Reset, select and cancel acknowledge with a new token. Ignore the outgoing request until then.
    if(transitioning && m.token===token && (m.type==="result" || m.type==="error"))return;
    if(m.type === "definitionStale"){if(typeof m.token!=="number" || m.token<=token)return;token=m.token;stale=true;busy=false;transitioning=false;mount.inert=true;restart.hidden=false;status.textContent=m.message;controls();return;}
    if(m.type === "restartError"){if(m.token!==token)return;status.textContent=m.message;return;}
    if (m.type === "initial") {
      if(m.token<token)return;
      stale=false;mount.inert=false;restart.hidden=true;
      dependencies = m.dependencies ?? {};
      defaultReason=m.defaults?(m.defaults.reason??''):'Default is unavailable.';defaultLabel=m.defaults?.label??'';defaultBusy=false;
      definitionWarnings = m.warnings ?? []; warnings.open = false;
      token = m.token; busy = false; transitioning = false; clear(); select.replaceChildren();
      for (const state of m.states) { const o = doc.createElement("option"); o.value = state.id; o.textContent = state.label; select.appendChild(o); }
      if(m.selectedId)select.value=m.selectedId;
      select.hidden = m.states.length < 2;
      doc.getElementById("codeset-label").hidden = m.states.length < 2;
      subject = m.subject;
      status.textContent = m.error || (m.initialStateError ? `Initial requests could not be loaded: ${m.initialStateError} Open More and select Default to load the selected row.` : m.states.length ? "Select Start, or open More and select Default to load the selected row." : "Open More and select Default to load the selected row, or add an initial request to start an empty assessment.");
      if(m.loadingCase){busy=true;status.textContent='Loading '+(defaultLabel||'case')+'…';}
      controls();
    } else if (m.type === "cancelled") {
      token = m.token;if(!defaultBusy)outcomeValid=false;defaultBusy=false; busy = false; transitioning = false; if (m.id) select.value = m.id; status.textContent = m.message; controls();
      if(doc.activeElement===cancel || doc.activeElement===doc.body) {
        (initiator === defaults && !more.open ? more.querySelector('summary') : initiator)?.focus({preventScroll:true});
      }
    } else if (m.type === "reset") {
      token = m.token;defaultBusy=false; busy = false; transitioning = false; subject = m.subject; clear();
      if (m.id) select.value = m.id;
      showAssessment(m.label ? (m.emptyAssessment ? m.label : 'Initial state: '+m.label) : undefined);
      status.textContent = m.emptyAssessment ? "Ready for an empty assessment. Select Start, or open More and select Default to load the selected row." : "Select Start to begin."; controls();
      if(doc.activeElement===reset || doc.activeElement===doc.body)start.focus({preventScroll:true});
    } else if(m.token===token && m.type==='reviewError'){status.textContent=m.message;
    } else if(m.token===token && m.type==='review' && m.evaluationId===evaluationId){
      review=m.review;
      if(outcomeValid)showOutcomes(activityLabels);
      if(ready){reviewDispose?.();reviewDispose=reviewControls?.(mount,review?.questions??[],(action,linkId)=>send('questionReviewAction',{action,linkId,evaluationId}),()=>!busy&&!stale&&ready);}
      controls();
    } else if (m.token === token && m.type === "result") {
      if(m.states){select.replaceChildren();for(const state of m.states){const option=doc.createElement('option');option.value=state.id;option.textContent=state.label;select.append(option);}select.value=m.selectedId;select.hidden=m.states.length<2;doc.getElementById('codeset-label').hidden=m.states.length<2;}
      defaultBusy=false;busy = false; editError = false; hasResult = true; q = m.questionnaire; response = m.response; subject = m.subject;
      review=m.review;evaluationId=m.evaluationId;outcomeValid=!m.savedForm;showOutcomes(m.activities);
      results.hidden = m.activities.length === 0;
      status.textContent = m.activities.length
        ? q ? "Evaluation complete. You can change answers and re-evaluate." : "Evaluation complete. Select Reset to start again."
        : q ? "Answer the questions, then Continue." : "The engine returned no questionnaire or activities.";
      if(m.savedForm){showAssessment('Saved case: '+m.defaultLabel);status.textContent='Review the saved answers, then select Continue for a determination.';}
      else if(m.defaulted){showAssessment('Loaded row: '+(m.defaultLabel??'Selected row'));status.textContent='Selected row defaults loaded. '+status.textContent;}
      evaluationWarnings = m.warnings ?? []; showWarnings();
      blocked = !!m.unsupported?.length;
      if (blocked) status.textContent = "This form cannot be submitted because the renderer does not support: " + m.unsupported.join("; ");
      void mountForm(false);
    } else if (m.token === token && m.type === "error") {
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
nav{display:flex;align-items:center;gap:8px;flex-wrap:wrap}button,select{padding:6px 10px;font:inherit}button{cursor:pointer}button:disabled{cursor:default}#status{line-height:1.5}#form[aria-busy=true]{opacity:.6}h1{font-size:18px}#results{margin-top:20px;padding:12px 16px;border:1px solid var(--vscode-panel-border,#777);border-radius:4px}#results h2{font-size:16px;margin:0 0 8px}#outcomes p{margin:6px 0;overflow-wrap:anywhere}#warnings{margin:12px 0}#warnings summary{cursor:pointer;color:var(--vscode-editorWarning-foreground,#c79420)}#warning-list{line-height:1.5;overflow-wrap:anywhere}
${LFORMS_REVIEW_STYLE}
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
#form-actions{margin-top:12px}.assessment-actions{display:flex;gap:6px;margin-inline-start:auto;flex-wrap:wrap}#status{flex:1 1 11em;overflow-wrap:anywhere;margin:8px 0}
#assessment,#codeset-label{overflow-wrap:anywhere}
.jump{display:block;margin-inline-start:auto;width:max-content;font-size:12px;line-height:24px;color:var(--vscode-textLink-foreground,#356090);text-decoration:none}
.jump:hover,.jump:focus-visible{text-decoration:underline}
#jump-top{margin-top:8px}header{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
header h1{margin:0 0 8px}
#more:not([open])>.questionnaire-actions{display:none}
#more{min-width:0;max-width:100%}#more summary{cursor:pointer;padding:4px 0}
#more[open] summary{margin-bottom:4px}
</style></head><body>
<header><h1>FHIR Questionnaire</h1><a class="jump" id="jump-bottom" href="#jump-top">↓ Bottom</a></header>
<div id="setup" class="questionnaire-actions">
<details id="more"><summary>More</summary><div class="questionnaire-actions">
<label id="codeset-label" for="codeset">Initial state</label><select id="codeset"></select>
<button id="default" disabled>Default</button></div></details>
</div>
<div id="setup-feedback" aria-live="polite">
<div id="feedback"><p id="status">Loading initial states…</p><button id="cancel" aria-describedby="status" hidden disabled>Cancel</button>
<button id="restart" hidden>Restart with current definitions</button></div>
</div>
<p id="assessment" hidden></p><details id="warnings" hidden><summary id="warning-summary">Warnings</summary><ul id="warning-list"></ul></details>
<div id="form"></div>
<div id="form-actions" class="questionnaire-actions" role="group" aria-label="Questionnaire actions">
<button id="continue" disabled>Continue</button>
<span class="assessment-actions"><button id="reset" title="Clear the current form and return to the starting state">Reset</button><button id="start">Start</button></span>
</div>
<div id="form-feedback" aria-live="polite"></div>
<section id="results" aria-labelledby="result-heading" aria-live="polite" hidden><h2 id="result-heading">Result</h2><div id="outcomes"></div></section>
<a class="jump" id="jump-top" href="#jump-bottom">↑ Top</a>
<script nonce="${nonce}" src="${asset("zone.min.js")}"></script><script nonce="${nonce}" src="${asset("lhc-forms.js")}"></script><script nonce="${nonce}" src="${asset("lformsFHIR.min.js")}"></script>
<script nonce="${nonce}">(${installInteractiveQuestionnaire.toString()})(${pruneInteractiveResponse.toString()},${questionnaireWithoutDefaults.toString()},${retainInteractiveQuestionnaire.toString()},${inspect.toString()},${installBooleanAnswerClearControls.toString()},${installPresentationChoiceGroups.toString()},${installLformsReviewControls.toString()});</script></body></html>`;
}
