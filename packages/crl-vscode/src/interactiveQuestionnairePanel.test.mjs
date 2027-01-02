// REFACTOR:grounded: exercise the actual panel host's retained-form and current-definition restart contract.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,dirname,relative} from 'node:path';
import {randomUUID} from 'node:crypto';
import vm from 'node:vm';
import ts from 'typescript';
import {transformSync} from 'esbuild';
import {caseAnswerComparison} from './caseAnswerChanges';

const src=ts.createSourceFile('panel.ts',readFileSync(new URL('./interactiveQuestionnairePanel.ts',import.meta.url),'utf8'),ts.ScriptTarget.Latest,true);
const body=src.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name.text==='createInteractiveQuestionnairePanel').getText(src).replace(/^export /,'');
function fixture(hooks,options,initialStates=[{id:'one',label:'One'},{id:'two',label:'Two'}]){
 const messages=[],sessions=[],panels=[],visibility=[],status=[];let receive,revision=1,finishCleanup,failPrepare=false,failAdapter=false,cleanupSafe=true,finishEvaluation,failEvaluation=false,deferEvaluation=false;
 const cleanup=new Promise(resolve=>finishCleanup=resolve);
 const makePanel=()=>{const listeners=[];let disposed=false;const panel={reveal:()=>{},dispose:()=>{if(disposed)return;disposed=true;for(const fn of listeners)fn();},onDidDispose:fn=>listeners.push(fn),webview:{postMessage:m=>messages.push(m),onDidReceiveMessage:f=>{receive=f;return {dispose:()=>{}};},asWebviewUri:()=>({toString:()=>''}),cspSource:'test'}};panels.push(panel);return panel;};
 class Session {
  constructor(definitions){this.definitions=definitions;sessions.push(this);}
  reset(state){this.initial=state;this.selected=state.id;this.result=undefined;}
  resetWithDefaults(state,profiles){this.reset(state);this.profiles=profiles;}
  adoptSavedForm(questionnaire,response,dtr,terminal,handoff){return this.result={...handoff,questionnaire,response,activities:[]};}
  cancel(){this.cancelled=true;this.epoch=(this.epoch??0)+1;}
  emptyAssessment(){return this.initial;}
  cancelAndWait(){this.cancel();return cleanup;}
  async evaluate(response){const epoch=this.epoch;if(response && this.result)this.result={questionnaire:this.result.questionnaire,response:this.result.response,activities:[]};this.evaluated=true;if(deferEvaluation)await new Promise(resolve=>finishEvaluation=resolve);if(epoch!==this.epoch)return;if(failEvaluation)throw Error('Native failure');return this.result={questionnaire:{resourceType:'Questionnaire',id:String(this.definitions.revision),item:[{linkId:'one',type:'boolean'}]},activities:['Met'],nativeData:{private:'data'},nativeResult:{private:'result'}};}
 }
 const c=vm.createContext({join,randomUUID,InteractiveSession:Session,caseAnswerComparison,
  nativeInteractiveRunner:()=>({cleanupSafe:()=>cleanupSafe}),require:()=>{if(failAdapter)throw Error('Adapter unavailable');return {applySession:()=>{}};},
  prepareInteractivePolicy:()=>{if(failPrepare)throw Error('Invalid current definitions');return {definitions:{revision},definitionOrigins:[{kind:'CaseFeature',canonical:'urn:answer'}],planId:'plan',executionDefinitionClosureSha256:'digest',localReview:options?.localReview,initialStates,warnings:[]};},
  interactiveQuestionnaireDependencies:()=>({}),interactiveQuestionnaireHtml:()=>'<main>Actual HTML tested separately</main>',nextQuestionnaireColumn:()=>2,
  vscode:{window:{createWebviewPanel:makePanel,setStatusBarMessage:m=>status.push(m)},Uri:{joinPath:()=>({})}}});
 vm.runInContext(transformSync(body,{loader:'ts',target:'es2022'}).code,c);
 const api=c.createInteractiveQuestionnairePanel({subscriptions:[],extensionPath:'/synthetic',extensionUri:{}},undefined,undefined,()=>visibility.push(api.isOpen),hooks,options);
 return {api,messages,sessions,panels,visibility,status,receive:m=>receive(m),token:()=>messages.at(-1).token,finishCleanup,
  revision:v=>revision=v,failPrepare:v=>failPrepare=v,failAdapter:v=>failAdapter=v,cleanupSafe:v=>cleanupSafe=v,
  failEvaluation:v=>failEvaluation=v,deferEvaluation:v=>deferEvaluation=v,finishEvaluation:()=>finishEvaluation?.()};
}

const defaultState={id:'row-default:case',label:'Selected row',subject:'Patient/p',bundle:{resourceType:'Bundle'}};
test('a policy hold acknowledges concurrent actions without starting work or clearing the selected state',async()=>{
 const f=fixture();
 f.api.open('owner.cel');
 f.api.caseAvailability(false);
 await f.receive({type:'ready'});
 assert.equal(f.messages.at(-1).available,false);
 const token=f.token();
 for(const type of ['start','continue','default','select','reset']){
   const count=f.messages.length;
   await f.receive({type,token,id:'two'});
   assert.equal(f.messages.length,count+1);
   assert.equal(f.messages.at(-1).type,'interrupted');
   assert.equal(f.messages.at(-1).id,'one');
 }
 assert(!f.sessions.some(s=>s.evaluated));
 f.api.caseAvailability(true);
 const work=f.receive({type:'start',token});
 f.api.caseAvailability(false);
 await f.receive({type:'cancel',token});
 assert.equal(f.messages.at(-1).type,'cancelled');
 assert.notEqual(f.token(),token);
 f.api.caseAvailability(true);
 f.finishCleanup();await work;
 assert.equal(f.messages.at(-1).available,true);
 assert(!f.sessions.some(s=>s.evaluated));
});
// REFACTOR:grounded: exercise the actual result watcher while a form is waiting on cleanup.
test('an unrelated result write leaves a pending saved case active',async()=>{
 const host=readFileSync(new URL('./correspondenceCockpit.ts',import.meta.url),'utf8');
 const start=host.indexOf('const onFs = (uri:vscode.Uri)');
 const end=host.indexOf('watcher.onDidCreate(onFs)',start);
 assert(start>0 && end>start);
 let valid=true,rebuilt=false,invalidations=0;
 const f=fixture(undefined,{defaults:{usesSavedForms:()=>true,reviewerCase:()=> 'one',savedResult:()=> 'Met',
   describe:()=>({label:'One'}),load:()=>({caseId:'one',initial:defaultState,current:()=>valid && !rebuilt && ctx.questionnaireDefaultRevision===1,
     saved:{planId:'plan',sourceSha256:'digest',executionSha256:'digest',matches:()=>valid,q:{resourceType:'Questionnaire'},qr:{}}})}});
 const ctx=vm.createContext({dirname,relative,src:join('example','src'),mvSidecarPath:undefined,reviewLists:{selected:['one','two']},
   savedDefaults:{invalidate(){++invalidations;}},searchInventory:{},questionnaireDefaultRevision:1,
   interactiveQuestionnaire:f.api,scheduleRebuild(){rebuilt=true;}});
 vm.runInContext(transformSync(host.slice(start,end)+'\nglobalThis.notify=onFs;',{loader:'ts',target:'es2022'}).code,ctx);
 f.api.open('owner.cel');await f.receive({type:'ready'});
 await new Promise(resolve=>setImmediate(resolve));
 ctx.notify({fsPath:join('example','tests','results','fhir','two.json')});
 assert.equal(invalidations,1);assert.equal(ctx.searchInventory,undefined);assert.equal(rebuilt,false);
 f.finishCleanup();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(f.messages.at(-1).savedResult,'Met');
 valid=false;
 ctx.notify({fsPath:join('example','tests','results','questionnaire-manifest-regression.json')});
 assert.equal(f.messages.at(-1).type,'savedCaseInvalid');
 ctx.CASE_LIST_PATHS=(await import('@smile-digital-health/crl')).CASE_LIST_PATHS;
 ctx.mvEditBusy=false;ctx.mvRevision=1;
 ctx.notify({fsPath:join('example','src','medical-validation','case-examples','selected.json')});
 assert.equal(ctx.mvRevision,2);assert.equal(rebuilt,true);
});

// REFACTOR:grounded. Saved labels survive the panel boundary without becoming native activities.
test('Default forwards handoff display and completion evidence with the case result',async()=>{
 const target='https://example.org/PlanDefinition/RX-104|1.0';
 const handoff={verifiedHandoff:true,canonicalDisplays:{0:{label:'↗ RX-104',title:'Continues in another artifact.'}}};
 const saved={planId:'plan',matches:()=>true,sourceSha256:'digest',executionSha256:'digest',dtr:true,terminal:true,handoff,
  q:{resourceType:'Questionnaire',url:'urn:case'},qr:{resourceType:'QuestionnaireResponse',questionnaire:'urn:case',status:'in-progress'}};
 const f=fixture(undefined,{defaults:{reviewerCase:()=> 'one',savedResult:()=>target,describe:()=>({label:'One'}),
  load:()=>({caseId:'one',initial:defaultState,saved,current:()=>true})}});
 f.api.open('owner.cel');await f.receive({type:'ready'});f.finishCleanup();await new Promise(resolve=>setImmediate(resolve));
 const result=f.messages.at(-1);
 assert.equal(result.savedResult,target);assert.equal(result.activities.length,0);
 assert.equal(result.verifiedHandoff,true);assert.equal(result.canonicalDisplays[0].label,'↗ RX-104');
});

// @kit mv-case-authoring:saved-default
// REFACTOR:grounded: only live actions require a working engine.
for (const mode of ['valid','changed','wrong digest','wrong target','unsafe cleanup']) test('saved Default checks identity after cleanup and makes no clinical call: '+mode, async()=>{
 const saved={planId:'plan',matches:()=>true,sourceSha256:mode==='wrong target'?'other-target':'digest',executionSha256:mode==='wrong digest'?'different':'digest',
  q:{resourceType:'Questionnaire',url:'urn:case'},qr:{resourceType:'QuestionnaireResponse',questionnaire:'urn:case'}};
 let current=true;
 const f=fixture(undefined,{localReview:mode==='wrong target'?{sourceDefinitionClosureSha256:'prior-target'}:undefined,defaults:{describe:()=>({label:'Case'}),load:()=>({initial:defaultState,saved,current:()=>current})}});
 f.api.open('owner.cel');await f.receive({type:'ready'});
 if(mode==='unsafe cleanup')f.cleanupSafe(false);
 const work=f.receive({type:'default',token:f.token()});
 await new Promise(resolve=>setImmediate(resolve));if(mode==='changed')current=false;
 f.finishCleanup();await work;
 const last=f.messages.at(-1);assert.equal(f.sessions.some(s=>s.evaluated),false);
 if (mode==='valid' || mode==='unsafe cleanup') {assert.equal(last.savedForm,true);assert.equal(last.response,saved.qr);assert.equal(last.activities.length,0);}
 else {assert.equal(last.type,'error');assert.equal(f.messages.some(m=>m.type==='result'),false);}
});
for(const change of ['before','during','after']) test('checks saved case identity '+change+' Continue independently of tree focus',async()=>{
 let valid=true,focused=true,verdicts=0;
 const saved={planId:'plan',sourceSha256:'digest',executionSha256:'digest',matches:()=>valid,
  q:{resourceType:'Questionnaire',url:'urn:case'},qr:{resourceType:'QuestionnaireResponse',questionnaire:'urn:case'}};
 const f=fixture({describe:()=>({questions:[],outcomes:[]}),verdict:()=>verdicts++},
   {defaults:{describe:()=>({label:'Case'}),load:()=>({initial:defaultState,saved,current:()=>focused&&valid})}});
 f.api.open('owner.cel');await f.receive({type:'ready'});f.finishCleanup();
 await f.receive({type:'default',token:f.token()});
 focused=false;
 valid=change!=='before';
 f.deferEvaluation(change==='during');
 const work=f.receive({type:'continue',token:f.token(),questionnaire:saved.q,response:saved.qr});
 if(change==='during'){await new Promise(resolve=>setImmediate(resolve));valid=false;f.finishEvaluation();}
 await work;
 const last=f.messages.at(-1);
 assert.equal(f.sessions.some(s=>s.evaluated),change!=='before');
 if(change==='after'){
   assert.equal(last.type,'result');
   valid=false;
   await f.receive({type:'outcomeVerdict',token:f.token(),evaluationId:last.evaluationId,index:0});
   assert.equal(verdicts,0);
 }else{
   assert.match(last.message,/Could not verify the saved case/);
   assert.equal(f.messages.filter(m=>m.type==='result').length,1);
 }
});
test('Default works with no request folders; definition restart requires a fresh explicit Default',async()=>{
 const f=fixture(undefined,{defaults:{describe:()=>({label:'Row'}),load:()=>({initial:defaultState,current:()=>true})}},[]);
 f.api.open('policy.cel');await f.receive({type:'ready'});assert.equal(f.messages.at(-1).states.length,0);f.finishCleanup();
 await f.receive({type:'default',token:f.token()});assert.equal(f.messages.at(-1).type,'result');
 f.api.definitionsChanged('policy.cel');await f.receive({type:'restart',token:f.token()});assert.equal(f.messages.at(-1).states.length,0);
 await f.receive({type:'default',token:f.token()});assert.equal(f.messages.at(-1).type,'result');
});
test('Default is manual, adopts current row only on success, and publishes native review controls',async()=>{
 let calls=0;const f=fixture(undefined,{defaults:{describe:()=>({label:'Row'}),load:()=>{calls++;return {initial:defaultState,current:()=>true};}}});
 f.api.open('policy.cel');await f.receive({type:'ready'});f.api.defaultsChanged();assert.equal(calls,0);assert.equal(f.messages.at(-1).type,'defaults');
 f.finishCleanup();await f.receive({type:'default',token:f.token()});assert.equal(calls,1);assert.equal(f.messages.at(-1).type,'result');assert.equal(f.messages.at(-1).selectedId,defaultState.id);assert.equal(f.sessions.at(-1).selected,defaultState.id);
 assert.equal(f.messages.at(-1).states.at(-1).label,'Empty assessment — Selected row');assert.equal(f.messages.at(-1).defaulted,true);
 await f.receive({type:'reset',token:f.token()});assert.equal(f.messages.at(-1).emptyAssessment,true);assert.equal(f.messages.at(-1).label,'Empty assessment — Selected row');
 f.api.defaultsChanged();assert.equal(calls,1);assert.equal(f.messages.at(-1).type,'defaults');
});
test('Reset and Start use the empty row after a later answer was presented',async()=>{
 const f=fixture(undefined,{defaults:{describe:()=>({label:'Row'}),load:()=>({initial:defaultState,current:()=>true})}});
 f.api.open('policy.cel');await f.receive({type:'ready'});f.finishCleanup();
 await f.receive({type:'default',token:f.token()});
 const active=f.sessions.at(-1);
 const remaining={resourceType:'Bundle',entry:[{resource:{resourceType:'Patient',id:'p'}}]};
 active.emptyAssessment=()=>({...defaultState,bundle:remaining});
 await f.receive({type:'continue',token:f.token(),questionnaire:active.result.questionnaire,response:{resourceType:'QuestionnaireResponse'}});
 await f.receive({type:'reset',token:f.token()});
 await f.receive({type:'start',token:f.token()});
 assert.equal(active.initial.bundle,remaining);
 assert.notEqual(defaultState.bundle,remaining);
});
test('failed or cancelled Default preserves the old evaluation controls, including invalidated verdict state',async()=>{
 for(const cancellation of [false,true]){
  const calls=[];const f=fixture({describe:()=>({questions:[],outcomes:[]}),question:(ctx)=>calls.push(ctx.current()),verdict:()=>calls.push('verdict')},{defaults:{describe:()=>({label:'Row'}),load:()=>({initial:defaultState,current:()=>true})}});
  f.api.open('policy.cel');await f.receive({type:'ready'});await f.receive({type:'start',token:f.token()});const prior=f.messages.at(-1);
  await f.receive({type:'answersChanged',token:f.token(),evaluationId:prior.evaluationId});f.finishCleanup();f.failEvaluation(!cancellation);f.deferEvaluation(cancellation);
  const manual=f.api.assessment;
  assert.equal(manual.adHoc,true);
  const work=f.receive({type:'default',token:f.token()});
  f.api.refreshReview();
  await new Promise(resolve=>setImmediate(resolve));
  if(cancellation){await f.receive({type:'cancel',token:f.token()});f.finishEvaluation();}await work;
  assert.equal(f.api.assessment.adHoc,true);assert.notEqual(f.api.assessment,manual);
  assert.equal(f.messages.at(-1).type,'review');
  assert.equal(f.messages.at(-1).evaluationId,prior.evaluationId);
  await f.receive({type:'questionReviewAction',token:f.token(),evaluationId:prior.evaluationId,linkId:'one',action:'focus'});
  await f.receive({type:'outcomeVerdict',token:f.token(),evaluationId:prior.evaluationId,index:0});assert.deepEqual(calls,[true]);
 }
});
test('row changes during Default discard candidate; a closed panel cannot adopt late results',async()=>{
 for(const close of [false,true]){
  let current=true;const f=fixture(undefined,{defaults:{describe:()=>({label:'Row'}),load:()=>({initial:defaultState,current:()=>current})}});
  f.api.open('policy.cel');await f.receive({type:'ready'});f.finishCleanup();f.deferEvaluation(true);
  const work=f.receive({type:'default',token:f.token()});await new Promise(resolve=>setImmediate(resolve));current=false;if(close)f.api.close();f.finishEvaluation();await work;
  assert.equal(f.messages.filter(m=>m.type==='result').length,0);if(!close)assert.match(f.messages.at(-1).message,/selected row changed/);
 }
});
test('reopened panel waits for controller cleanup, and unsafe cleanup refuses another native run',async()=>{
 const f=fixture(undefined,{defaults:{describe:()=>({label:'Row'}),load:()=>({initial:defaultState,current:()=>true})}});
 f.api.open('one');await f.receive({type:'ready'});f.api.close();f.api.open('two');await f.receive({type:'ready'});
 const work=f.receive({type:'default',token:f.token()});await new Promise(resolve=>setImmediate(resolve));assert.equal(f.sessions.some(s=>s.evaluated),false);
 f.cleanupSafe(false);f.finishCleanup();await work;assert.match(f.messages.at(-1).message,/cleanup was not confirmed/);assert.equal(f.sessions.some(s=>s.evaluated),false);
});

test('definition changes freeze evaluation and Restart uses current definitions while retaining the selected initial case',async()=>{
 const f=fixture();f.api.open('policy.cel');await f.receive({type:'ready'});
 await f.receive({type:'select',token:f.token(),id:'two'});f.revision(2);f.api.definitionsChanged('policy.cel');
 await f.receive({type:'start',token:f.token()});assert.ok(!f.sessions.some(s=>s.evaluated));
 const restarted=f.receive({type:'restart',token:f.token()});f.finishCleanup();await restarted;
 assert.equal(f.messages.at(-1).type,'initial');assert.equal(f.messages.at(-1).selectedId,'two');assert.equal(f.sessions.at(-1).definitions.revision,2);
 await f.receive({type:'start',token:f.token()});assert.equal(f.messages.at(-1).questionnaire.id,'2');
});

test('review actions bind to the actual evaluation and keep native artifacts host-side',async()=>{
 const calls=[];const f=fixture({describe:()=>({questions:[{linkId:'one'}],outcomes:[{label:'To do'}]}),question:(ctx,action,id)=>calls.push([ctx.current(),action,id]),verdict:(ctx,index)=>calls.push([ctx.outcomeCurrent(),'verdict',index])});
 f.api.open('policy.cel');await f.receive({type:'ready'});await f.receive({type:'start',token:f.token()});
 const result=f.messages.at(-1);assert.equal(result.type,'result');assert.ok(result.evaluationId);assert.ok(!('nativeData'in result));assert.ok(!('nativeResult'in result));
 for(const action of ['focus','edit','flag'])await f.receive({type:'questionReviewAction',token:f.token(),evaluationId:result.evaluationId,linkId:'one',action});
 await f.receive({type:'outcomeVerdict',token:f.token(),evaluationId:result.evaluationId,index:0});
 assert.deepEqual(calls,[[true,'focus','one'],[true,'edit','one'],[true,'flag','one'],[true,'verdict',0]]);
 await f.receive({type:'outcomeVerdict',token:f.token(),evaluationId:'old-result',index:0});assert.equal(calls.length,4);
 await f.receive({type:'answersChanged',token:f.token(),evaluationId:result.evaluationId});
 await f.receive({type:'outcomeVerdict',token:f.token(),evaluationId:result.evaluationId,index:0});assert.equal(calls.length,4);
 await f.receive({type:'questionReviewAction',token:f.token(),evaluationId:result.evaluationId,linkId:'one',action:'focus'});assert.equal(calls.length,5,'navigation remains available after answer edits');
});

test('failed or cancelled Continue keeps question actions and retry but invalidates verdicts',async()=>{
 for(const cancel of [false,true]){
  const calls=[];
  let captured;
  const f=fixture({describe:()=>({questions:[],outcomes:[]}),question:(ctx,action)=>{captured=ctx;calls.push(action)},verdict:()=>calls.push('verdict')});
  f.api.open('policy.cel');await f.receive({type:'ready'});await f.receive({type:'start',token:f.token()});
  const {evaluationId,questionnaire}=f.messages.at(-1);
  const submit=()=>f.receive({type:'continue',token:f.token(),response:{resourceType:'QuestionnaireResponse'},questionnaire});
  f.failEvaluation(true);f.deferEvaluation(cancel);
  const run=submit();
  await new Promise(resolve=>setImmediate(resolve));
  if(cancel){await f.receive({type:'cancel',token:f.token()});f.finishEvaluation();f.finishCleanup();}
  await run;
  await f.receive({type:'questionReviewAction',token:f.token(),evaluationId,linkId:'one',action:'focus'});
  await f.receive({type:'outcomeVerdict',token:f.token(),evaluationId,index:0});
  assert.deepEqual(calls,['focus']);
  assert.equal(captured.result.activities.length,0);
  assert.equal(captured.result.nativeResult,undefined);
  f.failEvaluation(false);f.deferEvaluation(false);await submit();
  assert.notEqual(f.messages.filter(m=>m.type==='result').at(-1).evaluationId,evaluationId);
 }
});

test('answer edits during a verdict menu invalidate its captured write predicate',async()=>{
 let finish,context,writes=0;const pending=new Promise(resolve=>finish=resolve);
 const f=fixture({describe:()=>({questions:[],outcomes:[{label:'To do'}]}),question:()=>{},verdict:async ctx=>{context=ctx;await pending;if(ctx.outcomeCurrent())writes++;}});
 f.api.open('policy.cel');await f.receive({type:'ready'});await f.receive({type:'start',token:f.token()});const id=f.messages.at(-1).evaluationId;
 const menu=f.receive({type:'outcomeVerdict',token:f.token(),evaluationId:id,index:0});assert.ok(context.outcomeCurrent());
 await f.receive({type:'answersChanged',token:f.token(),evaluationId:id});finish();await menu;assert.equal(writes,0);
 f.api.policyChanged('other.cel');assert.equal(context.current(),false);
});
test('form replacement and manual closure invalidate retained editor controls; ordinary answer edits do not',async()=>{
 for(const transition of ['reset','select','continue','cancel','dispose']){
  let invalidations=0;const f=fixture({describe:()=>({questions:[],outcomes:[]}),question:()=>{},verdict:()=>{},invalidated:()=>invalidations++});
  f.api.open('policy.cel');await f.receive({type:'ready'});await f.receive({type:'start',token:f.token()});const baseline=invalidations,id=f.messages.at(-1).evaluationId;
  await f.receive({type:'answersChanged',token:f.token(),evaluationId:id});assert.equal(invalidations,baseline);
  if(transition==='dispose')f.panels.at(-1).dispose();else await f.receive({type:transition,token:f.token(),id:'two',questionnaire:{resourceType:'Questionnaire'},response:{resourceType:'QuestionnaireResponse'}});
  assert.equal(invalidations,baseline+1,transition);
 }
});
test('review refusal appears once in the current panel, or globally if its captured form was replaced',async()=>{
 for(const invalidated of [false,true]){
  let finish;const pending=new Promise(resolve=>finish=resolve);const f=fixture({describe:()=>({questions:[],outcomes:[{label:'To do'}]}),question:()=>{},verdict:async()=>{await pending;throw new Error('Not applied');}});
  f.api.open('policy.cel');await f.receive({type:'ready'});await f.receive({type:'start',token:f.token()});const id=f.messages.at(-1).evaluationId;
  const action=f.receive({type:'outcomeVerdict',token:f.token(),evaluationId:id,index:0});if(invalidated)f.api.policyChanged('other.cel');finish();await action;
  assert.equal(f.messages.filter(m=>m.type==='reviewError'&&m.message.includes('Not applied')).length,invalidated?0:1);assert.equal(f.status.length,invalidated?1:0);
 }
});

test('a second Restart during cleanup receives an acknowledgment and can be retried',async()=>{
 const f=fixture(); f.api.open('policy.cel'); await f.receive({type:'ready'});
 f.api.definitionsChanged('policy.cel');
 const pending=f.receive({type:'restart',token:f.token()});
 f.api.definitionsChanged('policy.cel');
 await f.receive({type:'restart',token:f.token()});
 assert.equal(f.messages.at(-1).type,'restartError');
 f.finishCleanup();await pending;
 await f.receive({type:'restart',token:f.token()});
 assert.equal(f.messages.at(-1).type,'initial');
});
test('a definition revision arriving during native cleanup keeps the retained form stale until a fresh Restart',async()=>{
 const f=fixture();f.api.open('policy.cel');await f.receive({type:'ready'});f.api.definitionsChanged('policy.cel');
 const restart=f.receive({type:'restart',token:f.token()});f.revision(3);f.api.definitionsChanged('policy.cel');
 f.finishCleanup();await restart;assert.equal(f.messages.at(-1).type,'definitionStale');assert.equal(f.sessions.length,1);
 await f.receive({type:'restart',token:f.token()});assert.equal(f.messages.at(-1).type,'initial');assert.equal(f.sessions.at(-1).definitions.revision,3);
});

test('failed preparation or unsafe native cleanup preserves the old form and reports why Restart failed',async()=>{
 const f=fixture(undefined,{defaults:{usesSavedForms:()=>false,reviewerCase:()=>undefined,describe:()=>({})}});
 f.api.open('policy.cel');await f.receive({type:'ready'});f.api.definitionsChanged('policy.cel');
 f.failPrepare(true);await f.receive({type:'restart',token:f.token()});assert.equal(f.messages.at(-1).type,'restartError');assert.equal(f.sessions.length,1);
 f.failPrepare(false);f.cleanupSafe(false);f.finishCleanup();await f.receive({type:'restart',token:f.token()});
 assert.match(f.messages.at(-1).message,/cleanup was not confirmed/);assert.equal(f.sessions.length,1);
});

test('a missing adapter becomes an in-panel error instead of throwing from open',async()=>{
 const f=fixture();f.failAdapter(true);assert.doesNotThrow(()=>f.api.open('policy.cel'));await f.receive({type:'ready'});
 assert.equal(f.messages.at(-1).type,'initial');assert.match(f.messages.at(-1).error,/Adapter unavailable/);
});

test('toggle follows actual tab lifetime, refreshes chrome and cancels the closed session',async()=>{
 const f=fixture();assert.equal(f.api.isOpen,false);
 f.api.toggle('policy.cel');assert.equal(f.api.isOpen,true);assert.deepEqual(f.visibility,[true]);
 await f.receive({type:'ready'});const session=f.sessions.at(-1);
 f.api.open('policy.cel');assert.equal(f.panels.length,1);assert.equal(f.api.isOpen,true);
 f.api.toggle('policy.cel');assert.equal(f.api.isOpen,false);assert.ok(session.cancelled);assert.deepEqual(f.visibility,[true,false]);
 f.api.toggle('policy.cel');assert.equal(f.api.isOpen,true);
 f.panels.at(-1).dispose();assert.equal(f.api.isOpen,false);assert.deepEqual(f.visibility,[true,false,true,false]);
 f.api.close();assert.equal(f.visibility.length,4,'already closed is not another visibility change');
 f.api.toggle('policy.cel');f.api.policyChanged('other.cel');assert.equal(f.api.isOpen,false);
});

test('the cockpit uses the live panel state for blue/pressed styling and dispatches toggle',()=>{
 const host=readFileSync(new URL('./correspondenceCockpit.ts',import.meta.url),'utf8');
 assert.match(host,/interactivePublication,\s*interactivePanelChanged/);
 assert.match(host,/msg\.type==='openInteractiveQuestionnaire'[^\n]+interactiveQuestionnaire\.toggle\(currentCel\)/);
 assert.match(host,/fhirOpen:interactiveQuestionnaire\.isOpen/);
 const f=fixture();
 assert.equal(f.api.isOpen,false);
 f.api.toggle('policy.cel');assert.equal(f.api.isOpen,true);
 f.api.toggle('other.cel');assert.equal(f.api.isOpen,false);
});

test('the actual chrome callback waits for retargeting to finish and is inert after disposal',()=>{
 const host=readFileSync(new URL('./correspondenceCockpit.ts',import.meta.url),'utf8');
 const ast=ts.createSourceFile('host.ts',host,ts.ScriptTarget.Latest,true);
 const root=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='registerCorrespondenceCockpit');
 const fn=root.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='interactivePanelChanged');
 const pending=[],painted=[],widthRequests=[];let policy='old';
 const c=vm.createContext({queueMicrotask:f=>pending.push(f),cockpitDisposed:false,renderTreeChrome:()=>painted.push(policy),mvPaneLayout:{request:()=>widthRequests.push(policy)}});
 vm.runInContext(transformSync(fn.getText(ast),{loader:'ts',target:'es2022'}).code,c);
 c.interactivePanelChanged();assert.deepEqual(painted,[]);policy='new';pending.shift()();assert.deepEqual(painted,['new']);
 c.interactivePanelChanged();c.cockpitDisposed=true;pending.shift()();assert.deepEqual(painted,['new']);
 assert.deepEqual(widthRequests,['new'],'open/close restores widths only after retargeting, never after disposal');
});

test('same-policy relaunch preserves definition comparison and reconciles an exhausted Open list',async()=>{
 const host=readFileSync(new URL('./correspondenceCockpit.ts',import.meta.url),'utf8');
 const ast=ts.createSourceFile('host.ts',host,ts.ScriptTarget.Latest,true);
 const root=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='registerCorrespondenceCockpit');
 const sidecar=root.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='loadReviewSidecar');
 const c=vm.createContext({mode:'medical-validation',currentCel:'owner.cel',currentDefinitions:{state:'current',digest:'abc'},
  modelDefinitionDigest:'abc',REVIEW_STATES:[],clearFlagDraft(){},medicalValidationSidecarPath:()=>undefined});
 vm.runInContext(transformSync(sidecar.getText(ast),{loader:'ts',target:'es2022'}).code,c);
 c.loadReviewSidecar(true);assert.equal(c.currentDefinitions.digest,'abc');
 c.loadReviewSidecar(false);assert.equal(c.currentDefinitions.digest,undefined);
 let id='one',valid=true;
 const f=fixture(undefined,{defaults:{usesSavedForms:()=>true,reviewerCase:()=>id,savedResult:()=> 'Met',describe:()=>({label:'One'}),load:()=>({
  caseId:'one',initial:defaultState,current:()=>true,
  saved:{planId:'plan',sourceSha256:'digest',executionSha256:'digest',matches:()=>valid,q:{resourceType:'Questionnaire'},qr:{}}})}});
 f.failAdapter(true);
 f.api.open('owner.cel');f.finishCleanup();await f.receive({type:'ready'});await new Promise(resolve=>setImmediate(resolve));
 const result=f.messages.at(-1);assert.equal(result.savedResult,'Met');
 assert.equal(f.sessions.some(s=>s.evaluated),false);
 f.api.caseAvailability(true);assert.equal(f.messages.at(-1),result,'unrelated list changes keep the verified form');
 valid=false;f.api.caseAvailability(true);
 assert.equal(f.messages.at(-1).type,'savedCaseInvalid');assert.equal(f.messages.at(-1).evaluationId,result.evaluationId);
 assert.match(f.messages.at(-1).message,/Select Default beside Reset/);
 id=undefined;f.api.policyChanged('owner.cel');f.api.caseAvailability(true);
 assert.equal(f.messages.at(-1).type,'initial');assert.equal(f.messages.at(-1).loadingCase,false);
});

for(const action of ['failed','cancelled','interrupted','rollback','new result'])test('saved result ownership after '+action,async()=>{
 let valid=true,result='Met';
 const saved={planId:'plan',sourceSha256:'digest',executionSha256:'digest',matches:()=>valid,
  q:{resourceType:'Questionnaire'},qr:{resourceType:'QuestionnaireResponse'}};
 let failDefault=false;
 let captured;
 const f=fixture({describe:()=>({questions:[],outcomes:[]}),question:ctx=>{captured=ctx}},{defaults:{reviewerCase:()=> 'one',savedResult:id=>id==='one'?result:undefined,describe:()=>({}),load:()=>{
  if(failDefault)throw Error('Default failed');
  return {caseId:'one',initial:defaultState,current:()=>true,saved};
 }}});
 f.api.open('owner.cel');f.finishCleanup();await f.receive({type:'ready'});await new Promise(resolve=>setImmediate(resolve));
 const form=f.messages.at(-1);
 const invalidations=()=>f.messages.filter(m=>m.type==='savedCaseInvalid' && m.evaluationId===form.evaluationId).length;
 assert.equal(form.savedResult,'Met');
 if(action==='new result')result='Unmet';
 else if(action==='rollback'){failDefault=true;await f.receive({type:'default',token:f.token()});}
 else {
  if(action==='interrupted')f.api.caseAvailability(false);
  f.failEvaluation(action==='failed');f.deferEvaluation(action==='cancelled');
  const work=f.receive({type:'continue',token:f.token(),questionnaire:saved.q,response:saved.qr});
  if(action==='cancelled'){await new Promise(resolve=>setImmediate(resolve));await f.receive({type:'cancel',token:f.token()});f.finishEvaluation();}
  await work;
 }
 assert.equal(invalidations(),['failed','cancelled'].includes(action)?1:0);
 if(action==='failed'||action==='cancelled'){
  await f.receive({type:'questionReviewAction',token:f.token(),evaluationId:form.evaluationId,linkId:'one',action:'focus'});
  assert.equal(captured.savedResult,undefined);
  assert.equal(captured.result.activities.length,0);
 }
 if(action!=='new result')valid=false;
 f.api.caseAvailability(true);assert.equal(invalidations(),1);
});

for(const label of ['Met',undefined]) for(const refresh of [true,false])
test(`case comparison skips an invalidated mount (result ${label}, refresh ${refresh})`,async()=>{
 let selected='a',valid=true;
 const f=fixture(undefined,{defaults:{reviewerCase:()=>selected,savedResult:id=>id==='a'?undefined:id==='b'?label:'Met',describe:()=>({}),
   load:()=>({caseId:selected,initial:defaultState,current:()=>true,saved:{planId:'plan',sourceSha256:'digest',executionSha256:'digest',matches:()=>valid,
     q:{resourceType:'Questionnaire',item:[{linkId:'1',type:'boolean',definition:'urn:q'}]},
     qr:{item:[{linkId:'1',answer:[{valueBoolean:selected!=='a'}]}]}}})}});
 const settle=()=>new Promise(resolve=>setImmediate(resolve));
 const ack=async()=>{const form=f.messages.filter(m=>m.type==='result').at(-1);
   await f.receive({type:'savedCaseReady',token:form.token,evaluationId:form.evaluationId});return form;};
 f.api.open('owner.cel');f.finishCleanup();await f.receive({type:'ready'});await settle();
 assert.equal((await ack()).caseChanges.length,0);
 selected='b';f.api.caseChanged();await settle();
 valid=false;if(refresh)f.api.caseChanged();
 await ack();
 assert.equal(f.messages.at(-1).type,'savedCaseInvalid');
 valid=true;
 selected='c';f.api.caseChanged();await settle();
 assert.equal((await ack()).caseChanges[0].previous,'No');
 await f.receive({type:'default',token:f.token()});
 assert.equal((await ack()).caseChanges[0].previous,'No');
 f.api.close();
});

test('ad hoc row styling is tied to the current review, separate from saved verdict ownership',async()=>{
 let valid=true;
 const modes=[];
 const f=fixture(undefined,{adHocCase:id=>modes.push(id),defaults:{reviewerCase:()=> 'one',savedResult:()=> 'Met',describe:()=>({}),
   load:()=>({caseId:'one',initial:defaultState,current:()=>true,saved:{planId:'plan',sourceSha256:'digest',executionSha256:'digest',matches:()=>valid,
     q:{resourceType:'Questionnaire'},qr:{resourceType:'QuestionnaireResponse'}}})}});
 f.api.open('owner.cel');f.finishCleanup();await f.receive({type:'ready'});await new Promise(resolve=>setImmediate(resolve));
 const saved=f.messages.at(-1);
 const send=(type,fields={})=>f.receive({type,token:f.token(),...fields});
 assert.equal(saved.adHoc,false);
 await send('answersChanged',{evaluationId:'obsolete'});
 assert.equal(modes.at(-1),undefined);
 f.api.caseAvailability(false);
 await send('answersChanged',{evaluationId:saved.evaluationId});
 f.api.caseAvailability(true);
 assert.equal(modes.at(-1),'one');
 valid=false;f.api.caseChanged();assert.equal(f.messages.at(-1).type,'referenceInvalid');
 valid=true;await send('default');assert.equal(modes.at(-1),undefined);
 await send('reset');assert.equal(f.messages.at(-1).keepReference,true);
 await send('start');assert.equal(modes.at(-1),'one');assert.equal(f.messages.at(-1).adHoc,true);
 await send('select',{id:'two'});assert.equal(f.messages.at(-1).keepReference,false);assert.equal(modes.at(-1),undefined);
 await send('start');assert.equal(modes.at(-1),'one');
 await send('default');assert.equal(f.messages.at(-1).adHoc,false);assert.equal(modes.at(-1),undefined);
 await send('answersChanged',{evaluationId:f.messages.at(-1).evaluationId});
 f.api.close();assert.equal(modes.at(-1),undefined);
});

test('saved results allow only a verified single-case verdict until answers or ownership change',async()=>{
 let selected='one',valid=true;
 const verdicts=[];
 const f=fixture({describe:()=>({questions:[],outcomes:[{label:'To do'}]}),verdict:(ctx,index)=>verdicts.push([ctx.caseId,index])},
  {defaults:{reviewerCase:()=>selected,savedResult:()=> 'Met',describe:()=>({label:'Case'}),load:()=>({caseId:selected,initial:defaultState,current:()=>true,
    saved:{planId:'plan',sourceSha256:'digest',executionSha256:'digest',matches:()=>valid,q:{resourceType:'Questionnaire'},qr:{}}})}});
 f.api.open('owner.cel');f.finishCleanup();await f.receive({type:'ready'});await new Promise(resolve=>setImmediate(resolve));
 const result=f.messages.at(-1);
 assert.equal(result.savedResult,'Met');assert.equal(result.activities.length,0);
 const msg={type:'savedCaseVerdict',token:f.token(),evaluationId:result.evaluationId,caseId:'other'};
 await f.receive(msg);assert.equal(verdicts.length,0,'no verdict before the saved form has rendered');
 await f.receive({...msg,type:'savedCaseReady'});
 await f.receive({...msg,type:'outcomeVerdict',index:0});await f.receive({...msg,evaluationId:'old'});
 valid=false;await f.receive(msg);assert.equal(verdicts.length,0);
 valid=true;await f.receive(msg);
 await f.receive({...msg,type:'answersChanged'});await f.receive(msg);
 selected=undefined;f.api.caseChanged();await f.receive(msg);
 assert.deepEqual(verdicts,[['one',0]]);
 assert.equal(f.messages.at(-1).type,'initial');
});

// REFACTOR:grounded: open, reviewer change, advance and clearing selection share one tokenized owner.
test('automatic saved case switch supersedes a pending load and preserves edits across an identical focus',async()=>{
 let selected='alpha',requests=[];
 const saved=id=>({caseId:id,initial:{...defaultState,id:'row-default:'+id,label:id},current:()=>id===selected,
  saved:{planId:'plan',sourceSha256:'digest',executionSha256:'digest',matches:()=>true,q:{resourceType:'Questionnaire',url:'urn:'+id},qr:{resourceType:'QuestionnaireResponse',questionnaire:'urn:'+id}}});
 const f=fixture(undefined,{defaults:{reviewerCase:()=>selected,describe:()=>({label:selected}),
  load:()=>new Promise(resolve=>requests.push(resolve))}});
 f.api.open('owner.cel');await f.receive({type:'ready'});const first=f.token();
 assert.equal(requests.length,1);assert.equal(f.messages.at(-1).loadingCase,true);
 selected='beta';f.api.caseChanged();assert.notEqual(f.token(),first);
 f.finishCleanup();requests[1](saved('beta'));await new Promise(resolve=>setImmediate(resolve));
 requests[0](saved('alpha'));await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(f.messages.filter(m=>m.type==='result').map(m=>m.questionnaire.url),['urn:beta']);
 assert.equal(f.sessions.some(s=>s.evaluated),false);
 await f.receive({type:'answersChanged',evaluationId:f.messages.at(-1).evaluationId,token:f.token()});
 f.api.caseChanged();f.api.defaultsChanged();
 assert.equal(requests.length,2);
 f.api.caseAvailability(false);
 assert.equal(f.messages.at(-1).available,false);
 f.api.caseAvailability(true);
 assert.equal(requests.length,2,'a temporary case parse failure preserves edited answers');
 selected='gamma';f.api.caseChanged();
 assert.equal(requests.length,3);
 requests[2](saved('gamma'));await new Promise(resolve=>setImmediate(resolve));
 assert.equal(f.messages.at(-1).questionnaire.url,'urn:gamma','no Restart for unchanged definitions');
 selected=undefined;f.api.caseChanged();
 assert.equal(f.messages.at(-1).type,'initial');assert.equal(f.messages.at(-1).loadingCase,false);
 assert(!f.messages.at(-1).states.some(x=>x.id.startsWith('row-default:')));
});
test('failed automatic switch clears the previous case and never evaluates a saved pair as fallback',async()=>{
 let id='alpha';
 const f=fixture(undefined,{defaults:{reviewerCase:()=>id,describe:()=>({label:id}),load:()=>{
   if(id==='beta')throw Error('Missing verified pair');
   return {caseId:id,initial:defaultState,current:()=>true,saved:{matches:()=>true,planId:'plan',sourceSha256:'digest',executionSha256:'digest',q:{resourceType:'Questionnaire'},qr:{}}};
 }}});
 f.finishCleanup();f.api.open('policy.cel');await f.receive({type:'ready'});await new Promise(r=>setImmediate(r));
 assert.equal(f.messages.at(-1).type,'result');
 id='beta';f.api.caseChanged();await new Promise(r=>setImmediate(r));
 assert.equal(f.messages.at(-2).type,'initial');assert.match(f.messages.at(-1).message,/Missing verified/);
 assert.equal(f.sessions.some(s=>s.evaluated),false);
});

for(const early of [false,true])test('interrupted automatic load retries after recovery '+(early?'before':'after')+' cleanup',async()=>{
 let version=0;
 const loaded=[];
 const f=fixture(undefined,{defaults:{reviewerCase:()=> 'beta',describe:()=>({label:'Beta'}),load:()=>{
  const captured=version;
  loaded.push(captured);
  return {caseId:'beta',initial:defaultState,current:()=>version===captured,saved:{
   planId:'plan',sourceSha256:'digest',executionSha256:'digest',matches:()=>true,
   q:{resourceType:'Questionnaire',url:'urn:beta:'+captured},qr:{resourceType:'QuestionnaireResponse',questionnaire:'urn:beta:'+captured}}};
 }}});
 f.api.open('owner.cel');await f.receive({type:'ready'});
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(loaded,[0]);
 f.api.caseAvailability(false);version++;
 if(early)f.api.caseAvailability(true);
 f.finishCleanup();
 await new Promise(resolve=>setImmediate(resolve));
 if(!early)f.api.caseAvailability(true);
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(loaded,[0,1]);
 const availability=f.messages.filter(m=>m.type==='caseAvailability');
 assert.equal(availability[0].token,availability[1].token);
 assert.deepEqual(f.messages.filter(m=>m.type==='result').map(m=>m.questionnaire.url),['urn:beta:1']);
 assert.equal(f.messages.some(m=>m.type==='error'),false);
 assert.equal(f.sessions.some(s=>s.evaluated),false);
});

test('availability after opening and restarting loads the reviewer case on the new token',async()=>{
 let loads=0;
 const f=fixture(undefined,{defaults:{reviewerCase:()=>'case',describe:()=>({label:'Selected row'}),load:()=>{
   loads++;
   return {caseId:'case',initial:defaultState,current:()=>true,saved:{matches:()=>true,planId:'plan',
     sourceSha256:'digest',executionSha256:'digest',q:{resourceType:'Questionnaire',url:'urn:case'},qr:{resourceType:'QuestionnaireResponse'}}};
 }}});
 f.api.open('owner.cel');f.finishCleanup();
 f.api.caseAvailability(false);
 await f.receive({type:'ready'});
 assert.equal(loads,0);
 const before=f.token();
 f.api.caseAvailability(true);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(f.messages.at(-1).type,'result');
 assert(f.token()>before);
 f.api.definitionsChanged('owner.cel');
 const stale=f.token();
 await f.receive({type:'restart',token:stale});
 await new Promise(resolve=>setImmediate(resolve));
 const current=f.messages.at(-1);
 assert.equal(current.type,'result');
 assert(current.token>stale);
 assert.equal(f.messages.at(-2).type,'initial');
 assert.equal(f.messages.at(-2).token,current.token);
 assert.equal(loads,2);
 assert(!f.sessions.some(s=>s.evaluated));
});

test('a definition restart retires an interrupted case even if the new policy has no matching row',async()=>{
 let selected='beta',calls=0;
 const f=fixture(undefined,{defaults:{reviewerCase:()=>selected,describe:()=>({label:'Beta'}),load:()=>{
  if(++calls>1)throw Error('Manual default unavailable');
  return {caseId:'beta',initial:defaultState,current:()=>true};
 }}});
 f.api.open('owner.cel');await f.receive({type:'ready'});
 f.api.caseAvailability(false);
 f.api.definitionsChanged('owner.cel');selected=undefined;
 f.api.caseAvailability(true);f.finishCleanup();
 await f.receive({type:'restart',token:f.token()});
 await f.receive({type:'start',token:f.token()});
 const result=f.messages.at(-1);
 assert.equal(result.type,'result');
 await f.receive({type:'answersChanged',token:f.token(),evaluationId:result.evaluationId});
 await f.receive({type:'default',token:f.token()});
 assert.match(f.messages.at(-1).message,/Manual default unavailable/);
 const token=f.token();
 f.api.caseAvailability(false);f.api.caseAvailability(true);
 assert.equal(f.token(),token);
 assert.equal(f.messages.at(-1).type,'caseAvailability');
 assert.equal(calls,2);
});
