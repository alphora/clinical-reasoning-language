import type { DefinitionPublicationOptions } from "@smile-digital-health/crl";
import * as vscode from "vscode";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { InteractiveSession, nativeInteractiveRunner, prepareInteractivePolicy, withLocalCanonicalResults, type NativeApply } from "./interactiveQuestionnaire";
import { interactiveQuestionnaireHtml } from "./interactiveQuestionnaireHtml";
import { nextQuestionnaireColumn } from "./branchQuestionnairePanel";
import { interactiveQuestionnaireDependencies } from "./interactiveQuestionnaireDependencies";
import type { InteractiveResult } from './interactiveQuestionnaire';
import type {SavedDefault} from './rowQuestionnaireDefaults';
import type { InteractiveQuestionControl } from './lformsReviewControls';
import { caseAnswerComparison } from './caseAnswerChanges';

export interface QuestionReviewContext {
  /** REFACTOR:grounded: the actual case behind this form, absent for a standalone assessment. */
  caseId?: string;
  cel:string; prepared:Pick<ReturnType<typeof prepareInteractivePolicy>,'definitionOrigins'>;
  result:Pick<InteractiveResult,'questionnaire'>; current():boolean;
}
export interface InteractiveReviewContext extends QuestionReviewContext {
  cel: string; prepared: ReturnType<typeof prepareInteractivePolicy>; result: InteractiveResult;
  /** Case Reviewer's actual determination for a verified saved pair. Never a native activity. */
  savedResult?: string;
  current(): boolean; outcomeCurrent(): boolean;
}
export interface InteractiveReviewPresentation {
  questions: InteractiveQuestionControl[];
  outcomes: { label: string; reason?: string }[];
  terminal?: boolean;
  determinationReached?: boolean;
}
export interface InteractiveReviewHooks {
  describe(context: InteractiveReviewContext): InteractiveReviewPresentation;
  question(context: InteractiveReviewContext, action: 'focus'|'edit'|'flag', linkId: string): void | Promise<void>;
  verdict(context: InteractiveReviewContext, index: number): void | Promise<void>;
  invalidated?(): void;
}
// REFACTOR:grounded: a saved example has no fresh engine determination until the reviewer submits it.
interface LoadedDefault {caseId?:string;initial:NonNullable<InteractiveSession['initial']>;saved?:SavedDefault;current():boolean}
export interface InteractivePanelOptions {
  defaults?: {
    reviewerCase?():string|undefined;
    usesSavedForms?():boolean;
    savedResult?(id:string):string|undefined;
    describe(cel:string): {label?:string;reason?:string};
    load(cel:string): LoadedDefault | Promise<LoadedDefault>;
  };
  /** Presentation only. An ad hoc assessment never changes case or verdict ownership. */
  adHocCase?(id:string|undefined): void;
  column?(): vscode.ViewColumn;
}

export function createInteractiveQuestionnairePanel(context: vscode.ExtensionContext, inspectQuestionnaire: (q: unknown) => string[] = () => [], publication: (cel:string)=>DefinitionPublicationOptions = ()=>({}), onOpenChanged: () => void = () => {}, reviewHooks?: InteractiveReviewHooks, options:InteractivePanelOptions={}) {
  let current: vscode.WebviewPanel | undefined, owner: string | undefined, session: InteractiveSession | undefined;
  let followCase:(()=>void)|undefined;
  // A manual form can have answers even if the review filters leave no active row.
  // Identity changes also invalidate an outstanding terminal choice or discard prompt.
  let assessment={adHoc:false};
  const setAssessment=(adHoc:boolean,id?:string)=>{
    assessment={adHoc};
    options.adHocCase?.(adHoc ? id : undefined);
  };
  let casesAvailable=true;
  let token = 0, markStale: (()=>void)|undefined, refreshReview: (()=>void)|undefined, refreshDefaults:(()=>void)|undefined;
  let candidate:InteractiveSession|undefined,cleanup:Promise<void>=Promise.resolve();
  let runner:ReturnType<typeof nativeInteractiveRunner>|undefined;
  const getRunner=()=>{if(!runner){const adapter=require(join(context.extensionPath,'dist','apply-session.js')) as {applySession:NativeApply};runner=nativeInteractiveRunner(adapter.applySession);}return runner;};
  // REFACTOR:grounded: adopting an existing pair needs no native adapter. Load it for live execution.
  const newSession=(prepared:ReturnType<typeof prepareInteractivePolicy>)=>new InteractiveSession(prepared.definitions,prepared.planId,async(request,signal)=>withLocalCanonicalResults(await getRunner()(request,signal),prepared.planId,prepared.localReview),'dtr',prepared.dtrSources);
  const drain=()=>{const owned=[session,candidate].filter((s):s is InteractiveSession=>!!s);for(const s of owned)s.cancel();candidate=undefined;cleanup=Promise.all([cleanup,...owned.map(s=>s.cancelAndWait())]).then(()=>{});return cleanup;};
  const close = () => { if(current)setAssessment(false); reviewHooks?.invalidated?.(); followCase=undefined;refreshReview=undefined;refreshDefaults=undefined;markStale=undefined;++token;void drain();session = undefined; const old = current; current = undefined; owner = undefined; old?.dispose(); if(old)onOpenChanged(); };
  context.subscriptions.push({ dispose: close });
  return {
    close,
    get assessment(){return assessment;},
    refreshReview() { refreshReview?.(); },
    defaultsChanged() { refreshDefaults?.(); },
    caseChanged() { followCase?.(); },
    caseAvailability(available:boolean) {
      if(!current)return;
      // Every successful model refresh must reconcile a retained form, even with the same case ID.
      if(available===casesAvailable){if(available)followCase?.();return;}
      casesAvailable=available;
      void current.webview.postMessage({type:'caseAvailability',available,token});
      followCase?.();
    },
    get isOpen() { return !!current; },
    get layoutPanel() { return current; },
    toggle(cel: string) { if(current)close();else this.open(cel); },
    definitionsChanged(cel: string) { if(owner===cel)markStale?.(); },
    policyChanged(cel: string | undefined) { if (current && owner !== cel) close(); },
    open(cel: string, preserveFocus=false) {
      if (current && owner === cel) { current.reveal(undefined, true); return; }
      close();
      const panel = vscode.window.createWebviewPanel("crl.interactiveQuestionnaire", "Medical Validation — FHIR Questionnaire",
        { viewColumn: options.column?.() ?? nextQuestionnaireColumn(), preserveFocus }, {
          enableScripts: true, retainContextWhenHidden: true,
          localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, "media", "lforms")],
        });
      current = panel; owner = cel; casesAvailable=true;
      const generation = ++token;
      const comparison = caseAnswerComparison();
      let states: ReturnType<typeof prepareInteractivePolicy>["initialStates"] = [];
      let selected: typeof states[number] | undefined, busy = false, stale = false, restartActive=false;
      // REFACTOR:grounded: only a new reviewer case replaces a form automatically.
      // Ordinary focus, same-case refreshes and availability messages preserve edits.
      let observedCase:string|undefined, formCase:string|undefined;
      let automaticLoad:number|undefined, retryAutomatic=false;
      let savedOrigin: {id:string; matches:()=>boolean} | undefined;
      const originCurrent=()=>!savedOrigin || selected?.id!==savedOrigin.id || savedOrigin.matches();
      const checkOrigin=()=>{
        if(!originCurrent()){
          post({type:'referenceInvalid'});
          throw Error('Could not verify the saved case. Your edits are still visible. Retry after checking the case. Default replaces your edits with the current case.');
        }
      };
      let preparedPolicy: ReturnType<typeof prepareInteractivePolicy> | undefined;
      let reviewContext: InteractiveReviewContext | undefined, evaluationId = '', outcomeValid = false, savedMounted = false;
      let savedFormValid = false;
      const invalidate = (notifyEditor=true) => {
        comparison.discardPending();
        savedFormValid = false;
        outcomeValid = false;
        if(notifyEditor)reviewHooks?.invalidated?.();
      };
      const post = (m: any) => { if (current === panel) void panel.webview.postMessage({ ...m, token }); };
      // A saved example can be compared even when it has no verdict target.
      const verifySavedForm = () => {
        if (!savedFormValid || !reviewContext) {
          // An edited form can still be showing comparisons with the saved pair.
          if (!originCurrent()) post({type:'referenceInvalid'});
          return false;
        }
        const {caseId, savedResult} = reviewContext;
        if (caseId && (options.defaults?.savedResult?.(caseId) !== savedResult || !originCurrent())) {
          invalidate(false);
          post({type:'savedCaseInvalid',evaluationId,retireReference:true,message:'The saved case changed. Select Default beside Reset to load the current answers.'});
          return false;
        }
        return true;
      };
      const defaultsState=()=>{try{return options.defaults?.describe(cel)??{reason:'Select a covered Decision Table row to use Default.'};}catch(error){return {reason:String(error)};}};
      refreshDefaults=()=>post({type:'defaults',...defaultsState()});
      let pendingReview=false;
      refreshReview=()=>{
        pendingReview=busy && !!reviewContext;
        if(reviewContext?.current() && reviewHooks)try{post({type:'review',evaluationId,review:reviewHooks.describe(reviewContext)});}catch(error){post({type:'reviewError',message:error instanceof Error?error.message:String(error)});}
      };
      // If Default fails or is cancelled, apply the latest U state to the retained form.
      const finishEvaluation=()=>{
        busy=false;
        if(pendingReview)refreshReview?.();
      };
      markStale=()=>{setAssessment(false);comparison.reset();invalidate(true);stale=true;automaticLoad=undefined;retryAutomatic=false;++token;void drain();if(!restartActive)busy=false;post({type:"definitionStale",message:"Policy definitions changed. This form is retained for inspection. Restart with current definitions to evaluate again."});};
      followCase = () => {
        if (current!==panel || !preparedPolicy || stale || !session) return;
        // A failed build invalidates pending snapshots. Only interrupt an unmounted
        // automatic load. The user's current form and manual actions stay intact.
        if(!casesAvailable){
          if(automaticLoad===token){
            retryAutomatic=true;
            automaticLoad=undefined;
            // drain detaches the candidate. Keep the displayed token until the
            // webview has received its matching availability notification.
            void drain();
            busy=false;
          }
          return;
        }
        const next=options.defaults?.reviewerCase?.();
        if(next===observedCase && !retryAutomatic){
          verifySavedForm();
          return;
        }
        retryAutomatic=false;
        observedCase=next;
        setAssessment(false);
        formCase=undefined;
        ++token;
        void drain();
        invalidate();
        reviewContext=undefined;
        savedOrigin=undefined;
        states=preparedPolicy.initialStates;
        selected=states[0];
        session=newSession(preparedPolicy);
        if(selected)session.reset(selected);
        busy=false;
        post({type:'initial',states:states.map(({id,label})=>({id,label})),subject:selected?.subject,
          warnings:preparedPolicy.warnings,initialStateError:preparedPolicy.initialStateError,defaults:defaultsState(),
          dependencies:interactiveQuestionnaireDependencies(preparedPolicy.definitions,preparedPolicy.planId),
          loadingCase:!!next});
        if(next)void loadDefault(next);
      };
      const initialize = () => {
        if (current !== panel || generation !== token) return;
        try {
          const prepared = prepareInteractivePolicy(cel, publication(cel),true);
          preparedPolicy = prepared;
          savedOrigin=undefined;
          states = prepared.initialStates;
          selected = states[0];
          // Keep the prebuilt standalone adapter's asset paths; do not bundle another native runtime.
          if(!options.defaults?.usesSavedForms?.())getRunner();
          session = newSession(prepared);
          if (selected) session.reset(selected);
          if(casesAvailable && options.defaults?.reviewerCase?.()){followCase?.();return;}
          post({ type: "initial", available:casesAvailable, states: states.map(({ id, label }) => ({ id, label })), subject: selected?.subject,
            warnings: [...prepared.warnings,...(prepared.initialStateError?[prepared.initialStateError]:[])], initialStateError:prepared.initialStateError, defaults:defaultsState(), dependencies: interactiveQuestionnaireDependencies(prepared.definitions, prepared.planId) });
        } catch (e) { post({ type: "initial", states: [], error: String(e) }); }
      };
      const listener = panel.webview.onDidReceiveMessage(async message => {
        if (current !== panel) return;
        if (message?.type === "ready") { if(stale)markStale?.();else initialize(); return; }
        if(message?.type==='restart' && message.token===token && stale){
          if (busy) {
            post({type:'restartError',message:'Definitions changed during a previous restart. Try Restart again shortly.'});
            return;
          }
          busy=true;restartActive=true;const restartToken=token;
          try{
            // Prepare the replacement before disturbing the retained form; await old native cleanup.
            const prepared=prepareInteractivePolicy(cel,publication(cel),true),selectedId=selected?.id;
            await drain();
            if(!options.defaults?.usesSavedForms?.() && !getRunner().cleanupSafe())throw new Error('Native cleanup was not confirmed. Reload the window after reconciling the reported process failure.');
            if(current!==panel || owner!==cel || token!==restartToken)return;
            states=prepared.initialStates;selected=states.find(s=>s.id===selectedId)??states[0];
            preparedPolicy=prepared;savedOrigin=undefined;reviewContext=undefined;formCase=undefined;observedCase=undefined;invalidate();
            session=newSession(prepared);if(selected)session.reset(selected);
            stale=false;busy=false;
            if(casesAvailable && options.defaults?.reviewerCase?.()){followCase?.();return;}
            ++token;
            post({type:'initial',states:states.map(({id,label})=>({id,label})),selectedId:selected?.id,subject:selected?.subject,warnings:[...prepared.warnings,...(prepared.initialStateError?[prepared.initialStateError]:[])],initialStateError:prepared.initialStateError,defaults:defaultsState(),dependencies:interactiveQuestionnaireDependencies(prepared.definitions,prepared.planId)});
          }catch(error){if(token===restartToken)post({type:'restartError',message:String(error)});}finally{restartActive=false;if(stale||token===restartToken)busy=false;}
          return;
        }
        if (message?.token !== token || !session) return;
        if(stale)return;
        // A click can cross a policy hold in transit. Cancel can still stop
        // existing work. Acknowledge rejected starts so the form can unlock.
        if(message.type==='savedCaseReady' && message.evaluationId===evaluationId && savedFormValid && reviewContext && verifySavedForm()){
          comparison.mounted(evaluationId);
          savedMounted=!!reviewContext.savedResult;
          return;
        }
        // A local edit already happened even if case availability changed in transit.
        if(message.type==='answersChanged' && message.evaluationId===evaluationId && evaluationId){
          setAssessment(true,observedCase);
          invalidate(false);
          return;
        }
        if (!casesAvailable && message.type !== 'cancel') {
          if (['reset','select','start','continue','default'].includes(message.type))
            post({type:'interrupted',id:selected?.id});
          return;
        }
        if(message.type==='questionReviewAction' || message.type==='outcomeVerdict' || message.type==='savedCaseVerdict'){
          const captured=reviewContext;
          if(!captured || !reviewHooks || message.evaluationId!==evaluationId || !captured.current())return;
          try{
            if(message.type!=='questionReviewAction' || message.action!=='focus')checkOrigin();
            if(message.type==='questionReviewAction' && ['focus','edit','flag'].includes(message.action) && typeof message.linkId==='string')
              await reviewHooks.question(captured,message.action,message.linkId);
            else if(message.type==='savedCaseVerdict' && savedMounted && captured.savedResult && captured.caseId && captured.outcomeCurrent())
              await reviewHooks.verdict(captured,0);
            else if(message.type==='outcomeVerdict' && !captured.savedResult && captured.outcomeCurrent() && Number.isInteger(message.index) && message.index>=0 && message.index<captured.result.activities.length)
              await reviewHooks.verdict(captured,message.index);
            refreshReview?.();
          }catch(error){const message=error instanceof Error?error.message:String(error);if(captured.current())post({type:'reviewError',message});else vscode.window.setStatusBarMessage(`Medical Validation: action not applied — ${message}`,5000);}
          return;
        }
        if (message.type === "cancel") {
          if(!candidate)invalidate();
          ++token; void drain(); assessment={...assessment};
          void panel.webview.postMessage({ type: "cancelled", token, id: selected?.id, message: "Evaluation cancelled. Your current answers are still available." });
          finishEvaluation();
          return;
        }
        if (message.type === "select" || message.type === "reset") {
          const next = message.type === "select" ? states.find(s => s.id === message.id) : selected;
          if (!next) return;
          const keepReference=message.type==='reset' && next.id===savedOrigin?.id;
          setAssessment(false);
          comparison.reset();invalidate();reviewContext=undefined;
          formCase=undefined;
          void drain();selected = next; ++token; busy = false; session.reset(next);
          post({ type: "reset", id: selected.id, keepReference, subject: selected.subject,label:selected.label,emptyAssessment:selected.id.startsWith('row-default:') }); return;
        }
        if(message.type==='default')return loadDefault();
        if (!["start", "continue"].includes(message.type) || !selected || busy) return;
        if (message.type === "start" && session.result) return;
        if (message.type === "continue" && (!session.result?.questionnaire || message.response?.resourceType !== "QuestionnaireResponse" || message.questionnaire?.resourceType !== "Questionnaire")) {
          post({ type: "error", message: "A current Questionnaire and QuestionnaireResponse are required to continue." }); return;
        }
        if (message.type === "start") session.reset(selected);
        // Once Continue owns this form the saved result is obsolete, even on failure or cancellation.
        if (reviewContext?.savedResult) post({type:'savedCaseInvalid',evaluationId});
        invalidate();
        if (reviewContext && message.type === "continue") {
          const {questionnaire, response} = reviewContext.result;
          reviewContext = {...reviewContext, savedResult:undefined, result:{questionnaire, response, activities:[]}};
        }
        // Continue retains the mounted form if it fails or is cancelled.
        // current() blocks actions during work and rejects a replaced result.
        // The old outcome stays invalid even when its questions remain usable.
        if (message.type==='start')reviewContext=undefined;
        assessment={...assessment};
        busy = true;
        const mine = token, active = session;
        try {
          await cleanup;
          if(current!==panel||mine!==token)return;
          if(!getRunner().cleanupSafe())throw new Error('Native cleanup was not confirmed. Reload the window after reconciling the reported process failure.');
          checkOrigin();
          const result = await active.evaluate(message.type === "continue" ? message.response : undefined,
            message.type === "continue" ? message.questionnaire : undefined);
          if (current !== panel || mine !== token || !result) return;
          checkOrigin();
          // Reset and reselect share this empty row. A later question may
          // have consumed a raw input that was still present on first load.
          if (selected?.id.startsWith('row-default:')) selected.bundle=active.emptyAssessment().bundle;
          publish(result,active,mine);
        } catch (e) { if (current === panel && mine === token) post({ type: "error", message: String(e) }); }
        finally { if (current === panel && mine === token) finishEvaluation(); }
      });
      async function loadDefault(expected?:string) {
        if(busy || !preparedPolicy || !options.defaults || !session)return;
        const mine=token,previous=session;
        if(expected)automaticLoad=mine;
        assessment={...assessment};
        busy=true;
        let active:InteractiveSession|undefined;
        try{
          active=candidate=newSession(preparedPolicy);
          const loaded=await options.defaults.load(cel);
          if(current!==panel||token!==mine||candidate!==active)return;
          if(expected && loaded.caseId!==expected)throw Error('The selected case changed. Select Default to retry.');
          // REFACTOR:grounded: two local handoffs can execute the same projection with different targets.
          const source=preparedPolicy.localReview?.sourceDefinitionClosureSha256 ?? preparedPolicy.executionDefinitionClosureSha256;
          if(loaded.saved && (loaded.saved.planId!==preparedPolicy.planId || loaded.saved.sourceSha256!==source ||
              !preparedPolicy.executionDefinitionClosureSha256 || loaded.saved.executionSha256!==preparedPolicy.executionDefinitionClosureSha256)) {
            throw Error('The saved questionnaire uses different policy definitions. Reopen the current policy.');
          }
          active.resetWithDefaults(loaded.initial,new Set(preparedPolicy.definitionOrigins.filter(o=>o.kind==='CaseFeature').map(o=>o.canonical.split('|')[0])));
          await Promise.all([cleanup,previous.cancelAndWait()]);
          if(current!==panel||token!==mine||candidate!==active)return;
          if(!loaded.saved && !getRunner().cleanupSafe())throw new Error('Native cleanup was not confirmed. Reload the window after reconciling the reported process failure.');
          if(!loaded.current())throw new Error('The selected row changed. Select Default again to load that row.');
          // REFACTOR:grounded. Keep canonical display and saved proof separate from the verdict.
          const result=loaded.saved ? active.adoptSavedForm(loaded.saved.q,loaded.saved.qr,loaded.saved.dtr,loaded.saved.terminal,loaded.saved.handoff) : await active.evaluate();
          if(current!==panel||token!==mine||candidate!==active||!result)return;
          if(!loaded.current())throw new Error(expected?'The selected case changed. Select Default to retry.':'The selected row changed. The previous form was retained.');
          invalidate();session=active;candidate=undefined;formCase=loaded.caseId;
          selected={...active.emptyAssessment(),label:`Empty assessment — ${loaded.initial.label}`};
          states=[...states.filter(s=>!s.id.startsWith('row-default:')),selected];
          savedOrigin=loaded.saved ? {id:selected.id,matches:loaded.saved.matches} : undefined;
          publish(result,active,mine,{states:states.map(({id,label})=>({id,label})),selectedId:selected.id,defaulted:true,defaultLabel:loaded.initial.label},!!loaded.saved,loaded.saved && loaded.caseId ? options.defaults.savedResult?.(loaded.caseId) : undefined);
        }catch(error){if(current===panel&&mine===token&&(!expected||automaticLoad===mine))post({type:'error',message:String(error)});}
        finally{
          if(automaticLoad===mine)automaticLoad=undefined;
          if(candidate===active)candidate=undefined;
          if(current===panel&&mine===token)finishEvaluation();
        }
      }
      function publish(result:InteractiveResult,active:InteractiveSession,mine:number,extra={},savedForm=false,savedResult?:string){
        if(current!==panel||mine!==token)return;
        const {nativeData:_data,nativeResult:_native,...display}=result;
        const currentEvaluation=evaluationId=randomUUID();savedMounted=false;savedFormValid=savedForm;outcomeValid=!savedForm || !!savedResult;
        // Operation tokens reject late work; result ownership preserves controls after Default rollback/cancel.
        // Passive overlay refresh uses only ownership. Check disk on actions and again at verdict commit.
        // Continue can discard a decision while the same form is mounted for retry.
        const ownsForm=()=>active.result===result || (!outcomeValid && !!result.questionnaire &&
          active.result?.questionnaire===result.questionnaire && active.result.response===result.response);
        const isCurrent=()=>current===panel&&owner===cel&&session===active&&ownsForm()&&casesAvailable&&!stale&&!busy&&evaluationId===currentEvaluation;
        reviewContext={cel,caseId:formCase,savedResult,prepared:preparedPolicy!,result,current:isCurrent,outcomeCurrent:()=>isCurrent()&&outcomeValid&&originCurrent()};
        let review:InteractiveReviewPresentation|undefined;
        try{review=reviewHooks?.describe(reviewContext);}catch(error){post({type:'reviewError',message:String(error)});}
        const reviewing=savedForm && formCase===options.defaults?.reviewerCase?.() ? formCase : undefined;
        const caseChanges=reviewing ? comparison.prepare(reviewing,evaluationId,result) : undefined;
        // Manual evaluations never replace the last saved example. Switching to
        // another standalone form ends the comparison.
        if(!reviewing && !formCase)comparison.reset();
        const adHoc=!('defaulted' in extra);
        pendingReview=false;
        setAssessment(adHoc,observedCase);
        post({type:'result',adHoc,...display,...extra,...(savedForm?{savedForm:true,savedResult,caseChanges}:{}),
          // REFACTOR:grounded. Keep response state independent of verdict availability.
          terminal:review?.terminal ?? !!result.nativeDeterminations,
          determinationReached:review?.determinationReached ?? (review?.terminal || !!result.nativeDeterminations || !!result.determinationReached),
          evaluationId,review,subject:selected!.subject,unsupported:inspectQuestionnaire(result.questionnaire)});
      }
      panel.onDidDispose(() => { listener.dispose(); if (current === panel) { setAssessment(false);invalidate();followCase=undefined;refreshReview=undefined;refreshDefaults=undefined;void drain();session = undefined; current = undefined; owner = undefined; markStale=undefined;++token;onOpenChanged(); } });
      const root = vscode.Uri.joinPath(context.extensionUri, "media", "lforms");
      panel.webview.html = interactiveQuestionnaireHtml(randomUUID(), panel.webview.cspSource,
        name => panel.webview.asWebviewUri(vscode.Uri.joinPath(root, name)).toString(), inspectQuestionnaire);
      onOpenChanged();
    },
  };
}
