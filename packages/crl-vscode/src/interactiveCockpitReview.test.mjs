// REFACTOR:grounded: manual FHIR Default replaces the retired saved pane; retained navigation contracts stay covered.
import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {basename,dirname,relative,isAbsolute,sep} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import vm from 'node:vm';
import ts from 'typescript';
import {transformSync} from 'esbuild';
import {reviewCasesForRoute,interactiveQuestionWordingMatches,questionReviewOwners,questionReviewPresentation,questionFlagsByOwner} from './interactiveReview.ts';
import {resolveSourceWordingTarget} from './presentationProposal.ts';
import {setAllReviewState} from './medicalValidationStore.ts';
import {overlayQaRequests,questionFlagTarget} from './qaFlagEditing.ts';
import {branchMessageIsCurrent} from './decisionTableSessions.ts';
import {casePickerNames} from './caseDisplayName.ts';
import {buildQaEditFlag,emitCrlBundle,isOpen} from '@smile-digital-health/crl';
import {fileURLToPath} from 'node:url';
const file=readFileSync(new URL('./correspondenceCockpit.ts',import.meta.url),'utf8'),ast=ts.createSourceFile('host.ts',file,ts.ScriptTarget.Latest,true);
const root=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='registerCorrespondenceCockpit');
const names=['describeInteractiveReview','interactiveContextCurrent','interactiveRoutes','interactiveVerdict','interactiveWordingTarget','interactiveQuestionAction','refreshInteractiveQuestionRequest','saveInteractiveQuestion','invalidateInteractiveEdit','flushQuestionFocus','acceptQuestionFocusResult','handleDecisionTableMessage'];
const code=[...names,'interactiveQuestionScope','questionCriteria','keysForBadges','visibleFlagSession','chooseOtherCaseFlag'].map(name=>root.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(ast)).join('\n');
function fixture(){
 const writes=[],paints=[],actions=[],payloads=[];let pick={state:'pass'},failPersist=false,allow=true;
 const route={nodeKeys:['root','terminal'],terminalKind:'produced'};
 const context={cel:'E:/fixture/src/cel/mv/policy.cel',prepared:{planId:'root',definitionOrigins:[]},result:{activities:['Met'],questionnaire:{item:[{linkId:'q',type:'boolean',text:'Question'}]},nativeResult:{}},current:()=>allow,outcomeCurrent:()=>allow};
 const target={view:{gen:2,acked:true,panel:{reveal:()=>actions.push(['reveal'])},focusNodes:{key:{owner:'owner',outline:true},owner:{owner:'owner',parent:''}},criterionOccurrences:[],reveals:{reveal:{nodeKey:'key'}}},session:undefined,key:'key',gid:'gid'};
 const wording={filePath:'E:/fixture/src/crl/policy.crl',library:'L',concept:'A',baseline:'source',questionText:'Question',questionDescription:'Description',owners:{questionText:{contexts:[]}},scopeLabel:'Default'};
 const c=vm.createContext({basename,dirname,relative,isAbsolute,sep,isDeepStrictEqual,randomUUID:()=>String(payloads.length+1),
  cockpitDisposed:false,indexVersion:1,mvRevision:1,mvSidecarPath:'sidecar',mode:'medical-validation',currentCel:context.cel,casePickerNames,
  anchorCtx:undefined,flagFocus:undefined,reviewer:{id:'one',cases:[{id:'one',title:'Initial assessment'},{id:'other',title:'Follow-up visit'}]},CASE_FIELD:'mv-case-id',questionFlagsByOwner,isOpen,
  routesForCase:id=>c.entries.filter(entry=>entry.caseId===id).map(entry=>entry.route),
  reviewByCaseId:{},notesByCaseId:{},crlStructure:[{nodeKey:'root',lib:'L',decision:'D',children:[{nodeKey:'owner',children:[]}]}],
  interactiveGroupCache:undefined,criterionQuestionGroups:()=>new Map(),conceptLayer:[],buildDefExprResolver:()=>undefined,guardOutlines:new Map(),
  scenarioByCaseId:new Map(),
  interactiveRouteCache:undefined,nativeReviewRoutes:()=>[{keys:route.nodeKeys}],reviewCasesForRoute,tableEntries:()=>c.entries,entries:[{caseId:'one',route},{caseId:'other',route:{nodeKeys:['different'],terminalKind:'produced'}}],
  pinnedVerdict:()=>({state:'unreviewed',label:'To do'}),REVIEW_ORDER:['unreviewed','pass','fail','pending'],REVIEW_LABEL:{unreviewed:'To do',pass:'Pass',fail:'Fail',pending:'Pending'},
  setAllReviewState,persistMv:map=>{if(failPersist)return false;writes.push(map);return true;},renderPane:p=>paints.push(p),renderTreeChrome:()=>paints.push('chrome'),driveDoneOverlay:()=>paints.push('tree'),cockpitAgentBridge:{notifyChanged:()=>{}},
  questionReviewPresentation,interactiveQuestionWordingMatches,questionReviewOwners:()=>new Map([['q',{library:'L',concept:'A'}]]),interactiveQuestionTarget:async()=>target,
  focusBranchSession:s=>actions.push(['row',s]),pinnedCards:undefined,focusTreeNode:key=>actions.push(['focus',key]),postBranch:(s,m)=>actions.push(['post',m]),views:new Map([['tree',target.view]]),
  isSubQuestionHit:()=>false,nodeFlagAction:async(...args)=>actions.push(['flag',...args]),wordingSources:new Map([['L',{filePath:wording.filePath,source:'source',packaged:false}]]),
  resolveSourceWordingTarget:()=>wording,findPolicySrc:()=> 'E:/fixture/src',vscode:{window:{showQuickPick:()=>pick,showWarningMessage:()=> 'Discard',setStatusBarMessage:message=>actions.push(['statusBar',message])},workspace:{textDocuments:[]}},assertMvWriteAllowed:()=>{if(!allow)throw Error('Not allowed');},
  interactiveEdit:undefined,interactiveEditPanel:{open:p=>payloads.push(p),update:p=>payloads.push(p),post:p=>payloads.push(p),layoutPanel:{reveal:()=>{}}},resolveCelSuite:()=>({ok:true,suite:{projectRoot:'E:/fixture'}}),flagStoreDir:()=> 'flags',saveQuestionRequest:(...args)=>{actions.push(['save',...args]);return {};},reloadReviewFlags:()=>{},driveFlagBadges:()=>{},overlayQaRequests,flagsList:[],changeQaRequest:(...args)=>actions.push(['status',...args]),
 });
 vm.runInContext(transformSync(code,{loader:'ts',target:'es2022'}).code,c);
 return{c,context,target,writes,paints,actions,payloads,pick:p=>pick=p,deny:()=>allow=false,failPersist:()=>failPersist=true};
}
// REFACTOR:grounded. Completion is returned independently of optional answers.
it('recognizes a reached terminal with blank items and a produced route alongside a pause',()=>{
 const f=fixture();
 const terminal=()=>f.c.describeInteractiveReview(f.context).terminal;
 expect(terminal()).toBe(true);
 f.context.result.response={item:[{linkId:'group',item:[{linkId:'q',answer:[{valueBoolean:false}]}]}]};
 expect(terminal()).toBe(true);
 f.c.nativeReviewRoutes=()=>[{reason:'Unmatched'}];f.c.interactiveRouteCache=undefined;
 expect(terminal()).toBe(false);
 f.c.nativeReviewRoutes=()=>[{keys:['root','match']},{reason:'Unmatched'}];f.c.interactiveRouteCache=undefined;
 f.context.result.activities.push('Other');
 expect(f.c.describeInteractiveReview(f.context).determinationReached).toBe(true);
 expect(terminal()).toBe(false);
 f.context.result.nativeDeterminations=true;
 expect(terminal()).toBe(true);
 f.context.caseId='one';f.context.savedResult='Met';f.c.canReviewCase=()=>true;
 expect(terminal()).toBe(true);
 f.c.entries.push({caseId:'one',route:{terminalKind:'paused'}});
 expect(f.c.describeInteractiveReview(f.context).determinationReached).toBe(true);
 expect(terminal()).toBe(false);
 f.c.entries=[];f.context.savedResult='No result';
 expect(terminal()).toBe(false);
 f.context.result.determinationReached=true;
 expect(f.c.describeInteractiveReview(f.context)).toMatchObject({terminal:false,determinationReached:true});
});
it('resolves repeated questions against the saved or live path, never an earlier case',()=>{
 const f=fixture(),{context,c}=f;
 context.prepared.definitionOrigins=[{kind:'CaseFeature',canonical:'urn:q',library:'L',name:'A'}];
 context.result.questionnaire.item[0].definition='urn:q';
 context.caseId='one';context.savedResult='Met';c.canReviewCase=()=>true;
 let builds=0;
 c.criterionQuestionGroups=()=>{
  builds++;
  return new Map([['["L","A"]',[
   {ownerKey:'root',groups:[{key:'k',operator:'ALL OF',criterion:'Documentation'}]},
   {ownerKey:'different',groups:[]},
  ]]]);
 };
 const current=()=>c.describeInteractiveReview(context).questions[0].groups;
 expect(current()).toEqual([{path:[{operator:'ALL OF',id:'k',criterion:'Documentation'}],routeOnly:true}]);
 c.entries[0].route.gaps=[];c.scenarioByCaseId.set('one',{});
 c.whenKeyResolver=()=>()=>undefined;
 c.treeTraversal=()=>({conditions:[{key:'root',result:'false'}],guards:[]});
 expect(current()[0].result).toBe('false');
 c.views.get('tree').foldedUncertaintyGuards=new Set(['root']);
 expect(current()??[]).toEqual([]);
 c.views.get('tree').foldedUncertaintyGuards.clear();
 expect(current()[0].result).toBe('false');
 c.treeTraversal=()=>({conditions:[{key:'root',result:'false'},{key:'root',result:'true'}],guards:[]});
 expect(current()[0].result).toBeUndefined();
 c.entries[0].route.gaps=['missing'];
 expect(current()[0].result).toBeUndefined();
 context.savedResult=undefined;
 c.nativeReviewRoutes=()=>[{keys:['root'],conditions:[{key:'root',result:'true'}]}];
 expect(current()[0].result).toBe('true');
 c.interactiveRouteCache=undefined;
 c.nativeReviewRoutes=()=>[{keys:['different']}];
 expect(current()).toBeUndefined();
 c.interactiveRouteCache=undefined;c.nativeReviewRoutes=()=>[];
 expect(current()).toBeUndefined();
 expect(builds).toBe(1);
 c.indexVersion++;c.nativeReviewRoutes=()=>[{keys:['root']}];
 expect(current()[0].path[0].criterion).toBe('Documentation');
 expect(builds).toBe(2);
});
it('a saved result reviews only the current case and rechecks ownership after the menu',async()=>{
 for (const change of ['none','edited','advanced','reloaded','removed']) {
  const f=fixture();let finish,member=true;
  f.context.caseId='one';f.context.savedResult='Met';f.context.result.activities=[];
  f.c.canReviewCase=id=>id==='one'&&member;
  f.c.applyVerdict=(id,state)=>{f.writes.push({id,state});return true;};
  f.c.nativeReviewRoutes=()=>{throw Error('No native replay');};
  expect(f.c.describeInteractiveReview(f.context).outcomes[0].label).toBe('To do');
  f.pick(new Promise(resolve=>finish=resolve));const menu=f.c.interactiveVerdict(f.context,0);
  if(change==='edited')f.context.outcomeCurrent=()=>false;
  if(change==='advanced')f.context.current=()=>false;
  if(change==='reloaded')f.c.indexVersion++;
  if(change==='removed')member=false;
  finish({value:'pass'});
  if(change==='none')await menu;else await expect(menu).rejects.toThrow();
  expect(f.writes).toEqual(change==='none'?[{id:'one',state:'pass'}]:[]);
 }
});
it('actual cockpit verdict handler writes only the resolved route cases and paints after successful persistence',async()=>{
 const f=fixture();await f.c.interactiveVerdict(f.context,0);expect(f.writes).toEqual([{one:'pass'}]);expect(f.paints).toContain('tree');
 const failed=fixture();failed.failPersist();await failed.c.interactiveVerdict(failed.context,0);expect(failed.writes).toEqual([]);expect(failed.paints).toEqual([]);
});
it('actual cockpit verdict handler refuses changed coverage/review/form after the menu opens',async()=>{
 for(const change of [f=>f.c.indexVersion++,f=>f.c.mvRevision++,f=>f.deny(),f=>f.c.entries.push({caseId:'one',route:{nodeKeys:['other'],terminalKind:'paused'}})]){
  const f=fixture();let finish;f.pick(new Promise(resolve=>finish=resolve));const menu=f.c.interactiveVerdict(f.context,0);change(f);finish({state:'pass'});await expect(menu).rejects.toThrow();expect(f.writes).toEqual([]);expect(f.paints).toEqual([]);
 }
});
it('actual question handler routes focus to the chosen table row and flags to its exact reveal/gid',async()=>{
 const f=fixture();f.target.session={id:'row'};
 await f.c.interactiveQuestionAction(f.context,'focus','q');expect(f.actions[0]).toEqual(['row',f.target.session]);expect(f.actions.some(a=>a[0]==='post'&&a[1].type==='armQuestionFocus'&&a[1].key==='key')).toBe(true);
 f.c.acceptQuestionFocusResult(f.target.view,{...f.target.view.questionFocus,status:'armed'},f.target.session);expect(f.actions.some(a=>a[0]==='post'&&a[1].type==='focusQuestionNode')).toBe(true);
 // REFACTOR:grounded: a standalone assessment has no case, even over a focused table.
 await f.c.interactiveQuestionAction(f.context,'flag','q');expect(f.actions.at(-1)).toEqual(['flag','reveal','gid',2,'validation',f.target.session,null,false,isOpen]);
});
it('question Focus selects the component and waits for that same question render ACK',async()=>{
 const f=fixture();f.target.view.acked=false;
 await f.c.interactiveQuestionAction(f.context,'focus','q');expect(f.actions.filter(a=>a[0]==='focus')).toEqual([['focus','key']]);expect(f.actions.some(a=>a[0]==='post'&&a[1].type==='focusQuestionNode')).toBe(false);
 f.c.acceptQuestionFocusResult(f.target.view,{...f.target.view.questionFocus,status:'armed'});
 f.target.view.acked=true;f.c.flushQuestionFocus(f.target.view);expect(f.actions.find(a=>a[0]==='post'&&a[1].type==='focusQuestionNode')[1]).toMatchObject({key:'key',gen:2});
});
it('manual interaction while Focus awaits render ACK cancels the host request and repeated ACK cannot reveal it',async()=>{
 const f=fixture();f.target.view.acked=false;await f.c.interactiveQuestionAction(f.context,'focus','q');
 const pending={...f.target.view.questionFocus};f.c.acceptQuestionFocusResult(f.target.view,{...pending,status:'armed'});
 f.c.acceptQuestionFocusResult(f.target.view,{...pending,status:'cancelled'});expect(f.target.view.questionFocus).toBeUndefined();
 f.target.view.acked=true;f.c.flushQuestionFocus(f.target.view);f.c.flushQuestionFocus(f.target.view);
 f.c.acceptQuestionFocusResult(f.target.view,{...pending,status:'armed'});expect(f.actions.some(a=>a[0]==='post'&&a[1].type==='focusQuestionNode')).toBe(false);
 await f.c.interactiveQuestionAction(f.context,'focus','q');f.target.view.gen++;f.c.flushQuestionFocus(f.target.view);expect(f.target.view.questionFocus).toBeUndefined();expect(f.actions.at(-1)).toEqual(['statusBar',expect.stringMatching(/view changed before Focus completed/)]);
 await f.c.interactiveQuestionAction(f.context,'focus','q');const cancelled={...f.target.view.questionFocus,status:'cancelled',reason:'render'};f.target.view.gen++;f.c.acceptQuestionFocusResult(f.target.view,cancelled);expect(f.target.view.questionFocus).toBeUndefined();expect(f.actions.at(-1)).toEqual(['statusBar',expect.stringMatching(/view changed before Focus completed/)]);f.c.flushQuestionFocus(f.target.view);
});
it('row cancellation keeps manual intent silent across a newer row gen and refuses another epoch',async()=>{
 const f=fixture(),view=f.target.view,session={id:'row',view,mounted:true,epoch:'epoch',sourceVersion:1,generation:view.gen};f.target.session=session;
 f.c.decisionTable={epoch:'epoch',sessions:new Map([['row',session]])};f.c.branchMessageIsCurrent=branchMessageIsCurrent;
 vm.runInContext(transformSync(root.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='branchSessionCurrent').getText(ast),{loader:'ts',target:'es2022'}).code,f.c);expect(f.c.branchSessionCurrent({...session})).toBe(false);
 await f.c.interactiveQuestionAction(f.context,'focus','q');const message={type:'questionFocusResult',...view.questionFocus,status:'cancelled',reason:'intent'};view.gen++;
 session.generation=view.gen;
 f.c.handleDecisionTableMessage({type:'decisionTableRow',epoch:'old',rowId:'row',message});expect(view.questionFocus).toBeDefined();
 session.sourceVersion=0;f.c.handleDecisionTableMessage({type:'decisionTableRow',epoch:'epoch',rowId:'row',message});expect(view.questionFocus).toBeDefined();session.sourceVersion=1;
 session.mounted=false;f.c.handleDecisionTableMessage({type:'decisionTableRow',epoch:'epoch',rowId:'row',message});expect(view.questionFocus).toBeDefined();session.mounted=true;
 for(const status of ['armed','done'])f.c.handleDecisionTableMessage({type:'decisionTableRow',epoch:'epoch',rowId:'row',message:{...message,status,ok:false}});expect(view.questionFocus).toBeDefined();expect(view.questionFocus.armed).toBeUndefined();
 f.c.handleDecisionTableMessage({type:'decisionTableRow',epoch:'epoch',rowId:'row',message});expect(view.questionFocus).toBeUndefined();f.c.flushQuestionFocus(view,session);expect(f.actions.some(a=>a[0]==='statusBar')).toBe(false);
});


it('real owner disclosure renders synchronously before Focus arms the new generation',async()=>{
 const f=fixture(),view=f.target.view;view.anchors={key:{segmentIds:['gid']}};view.conceptOccurrences=[{lib:'L',name:'A',gid:'gid'}];
 Object.assign(f.c,{decisionTable:undefined,expandedGuardWhens:new Set(),expandQuestionInputs:()=>new Set(['opened']),treeRenderOptions:()=>({}),treeTraversalEntries:()=>[],postTreeFocus:()=>{},routeSelectionRequest:0,
  renderPane:()=>{view.gen++;view.acked=false;f.actions.push(['render',view.gen]);}});
 const actual=['interactiveQuestionTarget','focusTreeNode','selectTreeTraversal'].map(name=>root.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(ast)).join('\n');
 vm.runInContext(transformSync(actual,{loader:'ts',target:'es2022'}).code,f.c);
 await f.c.interactiveQuestionAction(f.context,'focus','q');expect(f.actions[0]).toEqual(['render',3]);expect(view.questionFocus.gen).toBe(3);expect(view.acked).toBe(false);
 expect(f.c.unpinnedFocus.key).toBe('key');
 expect(f.actions.find(a=>a[0]==='post')[1]).toMatchObject({type:'armQuestionFocus',gen:3,key:'key'});
 const render=root.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='renderPane');expect(render.modifiers?.some(m=>m.kind===ts.SyntaxKind.AsyncKeyword)??false).toBe(false);
 expect(render.getText(ast).indexOf('v.acked = false')).toBeLessThan(render.getText(ast).indexOf('if (pane === "source")'));
});


it('actual pencil handler opens the existing editor expanded and saves an MV question request',async()=>{
 const f=fixture();await f.c.interactiveQuestionAction(f.context,'edit','q');const payload=f.payloads[0];expect(payload.cards[0].editing).toBe(true);expect(payload.cards[0].text).toBe('Question');
 await f.c.saveInteractiveQuestion({type:'routeCardSave',token:payload.token,key:payload.cards[0].id,fields:{questionText:'Updated',questionDescription:'More'}});
 expect(f.actions.find(a=>a[0]==='save').slice(-3)).toEqual(['Updated','More',undefined]);expect(f.payloads.at(-1).ok).toBe(true);
 expect(f.payloads.findLast(p=>p.cards)?.authoritativeDrafts).toBe(true);
});
it('opens pending requested wording and preserves it when saved unchanged or description-only edited',async()=>{
 for(const description of ['Requested description','Changed description']){
  const f=fixture(),target=f.c.resolveSourceWordingTarget(),identity=questionFlagTarget('E:/fixture',target);
  f.c.flagsList=[buildQaEditFlag({kind:'question-edit',target:identity,before:{text:'Question',description:'Description'},desired:{text:'Requested question',description:'Requested description'}})];
  await f.c.interactiveQuestionAction(f.context,'edit','q');const card=f.payloads[0].cards[0];expect(card.text).toBe('Requested question');expect(card.description).toBe('Requested description');expect(card.questionRequest.id).toBe(f.c.flagsList[0].id);
  await f.c.saveInteractiveQuestion({type:'routeCardSave',token:f.c.interactiveEdit.token,key:card.id,fields:{questionText:card.text,questionDescription:description}});
  expect(f.actions.find(a=>a[0]==='save').slice(-3)).toEqual(['Requested question',description,undefined]);
 }
});
it('rechecks dirty source on save and keeps the editor draft',async()=>{
 const f=fixture();await f.c.interactiveQuestionAction(f.context,'edit','q');const edit=f.c.interactiveEdit;
 await f.c.saveInteractiveQuestion({type:'routeCardDraft',token:edit.token,key:edit.card.id,fields:{draftText:'Unsaved draft'}});
 f.c.vscode.workspace.textDocuments.push({uri:{fsPath:edit.target.filePath},isDirty:true});
 await f.c.saveInteractiveQuestion({type:'routeCardSave',token:edit.token,key:edit.card.id,fields:{questionText:'Unsaved draft',questionDescription:'Description'}});
 expect(f.actions.some(a=>a[0]==='save')).toBe(false);expect(f.payloads.at(-1)).toMatchObject({ok:false,message:expect.stringMatching(/Save or revert/)});expect(edit.card.draftText).toBe('Unsaved draft');expect(edit.card.editing).toBe(true);
});
it('request status controls are bound to the captured request',async()=>{
 const f=fixture();await f.c.interactiveQuestionAction(f.context,'edit','q');const edit=f.c.interactiveEdit;edit.card.questionRequest={id:'request'};
 await f.c.saveInteractiveQuestion({type:'qaRequestAction',token:edit.token,key:edit.card.id,requestId:'wrong',value:'fixed'});expect(f.actions.some(a=>a[0]==='status')).toBe(false);
 edit.card.draftText='Keep unsaved intent';await f.c.saveInteractiveQuestion({type:'qaRequestAction',token:edit.token,key:edit.card.id,requestId:'request',value:'fixed'});expect(f.actions).toContainEqual(['status','flags','request','fixed']);expect(f.payloads.at(-1).note).toMatch(/unsaved wording draft is retained/);expect(edit.card.draftText).toBe('Keep unsaved intent');
});
// REFACTOR:grounded: questionnaire flags stay open-only, even when the tree retains history.
it('offers a new question flag when the only flags are closed, including flags on other cases',async()=>{
 const {c,context,actions}=fixture();
 context.caseId='one';
 const flag={category:'validation',anchor:{scope:'concept',library:'L',name:'A'}};
 c.anchorCtx={concepts:[{lib:'L',name:'A'}],libraries:['L'],decisions:[]};
 c.flagsList=[{...flag,id:'old',status:'approved',fields:{'mv-case-id':'one'}},
  {...flag,id:'other',status:'resolved',fields:{'mv-case-id':'other'}}];
 await c.interactiveQuestionAction(context,'flag','q');
 expect(actions).toEqual([['flag','reveal','gid',2,'validation',undefined,'one',false,isOpen]]);
});
it('rechecks other-case flags after the prompt and skips a flag closed while choosing',async()=>{
 const {c,context,actions}=fixture();
 context.caseId='one';
 const flag={category:'validation',status:'open',anchor:{scope:'concept',library:'L',name:'A'},fields:{'mv-case-id':'other'}};
 Object.assign(c,{decisionTable:undefined,flagsList:['a','b','c'].map(id=>({...flag,id})),anchorCtx:{concepts:[{lib:'L',name:'A'}],libraries:['L'],decisions:[]},
  flagNavigationGuard:()=>()=>true,flagPickItems:flags=>flags.map(flag=>({flag})),
  navigateToFlag:(snapshot,current,session,gid,eligible)=>{
   if(eligible(c.flagsList.find(f=>f.id===snapshot.id)))actions.push(snapshot.id);
  }});
 const offers=[];
 c.vscode.window.showQuickPick=items=>{
  if(!items[0].flag){c.flagsList[0]={...c.flagsList[0],status:'approved'};return {create:false};}
  offers.push(items.map(item=>item.flag.id));
  c.flagsList[1]={...c.flagsList[1],status:'approved'};
  return items[0];
 };
 await c.interactiveQuestionAction(context,'flag','q');
 expect(offers).toEqual([['b','c']]);
 expect(actions).toEqual([]);
 c.flagNote=message=>actions.push(message);
 c.vscode.window.showQuickPick=()=>{c.flagsList[2]={...c.flagsList[2],status:'resolved'};return {create:false};};
 await c.interactiveQuestionAction(context,'flag','q');
 expect(actions).toEqual(['No open flags remain on this question.']);
});
it('opens a filled flag for a question outside the visible table page, including after Reset',async()=>{
 const {c,context,actions}=fixture();
 const flag={id:'one-flag',category:'validation',status:'open',anchor:{scope:'concept',library:'L',name:'A'},fields:{'mv-case-id':'one'}};
 context.prepared.definitionOrigins=[{kind:'CaseFeature',library:'L',name:'A',canonical:'urn:a'}];
 context.result.questionnaire.item[0].definition='urn:a';
 context.caseId='one';
 Object.assign(c,{decisionTable:{suspended:false,visible:['other'],sessions:new Map([['other',{caseId:'other'}]])},
  flagsList:[flag],anchorCtx:{concepts:[{lib:'L',name:'A'}],libraries:['L'],decisions:[]},
  flagNavigationGuard:()=>()=>true,navigateToFlag:(flag,current,session)=>actions.push([flag.id,session]),
  interactiveQuestionTarget(){throw Error('An existing flag does not require a visible occurrence');}});
 expect(c.describeInteractiveReview(context).questions[0].flags.open).toBe(1);
 await c.interactiveQuestionAction(context,'flag','q');
 expect(actions).toEqual([['one-flag',undefined]]);
 c.flagFocus={id:flag.id,token:'click'};
 delete context.caseId;
 expect(c.describeInteractiveReview(context).questions[0].flags).toEqual({open:0,elsewhere:1,target:'click'});
 expect(context.caseId).toBeUndefined();
});
it('reveals a shared flag in the active form’s row without assigning it to that case',async()=>{
 const {c,context,actions}=fixture();
 const flag={id:'shared',category:'validation',status:'open',anchor:{scope:'concept',library:'L',name:'A'},fields:{}};
 context.caseId='one';
 const session=caseId=>({caseId,view:{anchors:{shared:{scrollTo:'shared-gid'}}},row:{pathKeys:['shared']}});
 const a=session('other'),b=session('one');
 Object.assign(c,{decisionTable:{suspended:false,visible:['A','B'],sessions:new Map([['A',a],['B',b]])},
  flagsList:[flag],anchorCtx:{concepts:[{lib:'L',name:'A'}],libraries:['L'],decisions:[]},
  flagPlacementFor:()=>({gids:['shared-gid']}),flagNavigationGuard:()=>()=>true,
  navigateToFlag:(flag,current,session)=>actions.push([flag.id,session])});
 await c.interactiveQuestionAction(context,'flag','q');
 expect(actions.at(-1)[1]).toBe(b);
 b.view.anchors={};
 b.view.focusNodes={input:{owner:'shared',containerGid:'shared-gid'}};
 actions.length=0;
 await c.interactiveQuestionAction(context,'flag','q');
 expect(actions.at(-1)[1]).toBe(b);
 expect(flag.fields).toEqual({});
});
it('labels repeated question occurrences with case names and keeps the exact target across shared and uncovered branches',async()=>{
 const {c,context,target,actions}=fixture(),view=target.view;
 const keys=['leaf:["first"]','leaf:["second"]','leaf:["third"]'];
 c.reviewer.cases.unshift({id:'shared',title:'Another initial assessment'});
 c.entries.push({caseId:'shared',route:c.entries[0].route});
 Object.assign(c,{decisionTable:undefined,expandedGuardWhens:new Set(),expandQuestionInputs:set=>set,treeRenderOptions:()=>({})});
 view.anchors={};view.conceptOccurrences=[];
 view.criterionOccurrences=[{occurrenceKey:'root',name:'Initial criteria'}];
 keys.forEach((key,i)=>{
  view.anchors[key]={segmentIds:['g'+i],scrollTo:'g'+i};
  view.focusNodes[key]={owner:['root','different','unused'][i],parent:['root','different','unused'][i]};
  view.conceptOccurrences.push({lib:'L',name:'A',gid:'g'+i});
 });
 const actual=root.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='interactiveQuestionTarget').getText(ast);
 vm.runInContext(transformSync(actual,{loader:'ts',target:'es2022'}).code,c);
 const pick=()=>c.interactiveQuestionTarget(context,{library:'L',concept:'A'});
 c.vscode.window.showQuickPick=(items,config)=>{
  expect(config.matchOnDetail).toBe(true);
  expect(items.map(i=>i.label)).toEqual(['Initial assessment','Follow-up visit','A']);
  expect(items[0].detail).toContain('Initial criteria');
  expect(items[0].description).toContain('2 cases');
  expect(items[0].description).toContain('Current case');
  expect(items[2].description).toContain('Branch 3');
  for(const {label,description,detail} of items)expect([label,description,detail].join(' ')).not.toContain('leaf:');
  return items[1];
 };
 expect(await pick()).toMatchObject({gid:'g1',key:keys[1]});
 expect(c.reviewer.id).toBe('one');
 context.caseId='one';
 const form=context.result;
 c.vscode.window.showQuickPick=(items,config)=>{
  expect(config.placeHolder).toContain('case name');
  expect(items.map(i=>i.label)).toEqual(['Initial assessment','Another initial assessment','Follow-up visit','No matching review case']);
  expect(items[0].description).toContain('Current case');
  expect(items[1].description).not.toContain('Current case');
  expect(items[3].description).toContain('Branch 3');
  for(const {label,description,detail} of items)expect([label,description,detail].join(' ')).not.toMatch(/leaf:|Default|\["|→/);
  return items.find(i=>i.label==='Another initial assessment');
 };
 await c.interactiveQuestionAction(context,'focus','q');
 expect(actions).toContainEqual(['focus',keys[0]]);
 expect(context.result).toBe(form);expect(context.caseId).toBe('one');expect(c.reviewer.id).toBe('one');
 view.reveals={again:{nodeKey:keys[0]}};
 c.vscode.window.showQuickPick=items=>{expect(items).toHaveLength(3);return items[0];};
 await c.interactiveQuestionAction(context,'flag','q');
 expect(actions).toContainEqual(['flag','again','g0',2,'validation',undefined,'one',false,isOpen]);
 for(const [i,name] of ['First requirement','Second requirement'].entries()){
  view.criterionOccurrences.push({occurrenceKey:'group'+i,name});
  view.focusNodes['group'+i]={parent:'root',owner:'root'};
  view.focusNodes[keys[i]]={parent:'group'+i,owner:'root'};
 }
 c.vscode.window.showQuickPick=items=>{
  expect(items[0].detail).toContain('First requirement');
  expect(items[1].detail).toContain('Second requirement');
  return items[0];
 };
 expect(await pick()).toMatchObject({gid:'g0',key:keys[0]});
 c.reviewer.cases[0].title='Initial assessment';
 c.vscode.window.showQuickPick=items=>{
  expect(items.map(i=>i.label).slice(0,4)).toEqual(Array(4).fill('Initial assessment'));
  expect(new Set(items.slice(0,4).map(i=>i.description)).size).toBe(4);
  expect(items.slice(0,2).every(i=>i.description.includes('Current case'))).toBe(true);
  return items[3];
 };
 expect(await c.interactiveQuestionTarget(context,{library:'L',concept:'A'},true)).toMatchObject({gid:'g1',key:keys[1]});
 c.vscode.window.showQuickPick=items=>{view.gen++;return items[0];};
 await expect(pick()).rejects.toThrow(/view changed/);
});
it('case mapping and verdict choices use review names without changing the selected ID or other panes',async()=>{
 const {c}=fixture(),lists=[],writes=[];
 const source=['selectInPrimary','pickVerdictLoop'].map(name=>root.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(ast)).join('\n');
 vm.runInContext(transformSync(source,{loader:'ts',target:'es2022'}).code,c);
 const ids=['one','other'];
 Object.assign(c,{scrollSuppressPane:undefined,PANE_TITLE:{cel:'Cases',source:'Source'},labelInPrimary:id=>({label:id+' -> Met',description:'ok'}),
  pickThenSelect:items=>lists.push(items),scenarioByCaseId:new Map(ids.map(id=>[id,{}])),applyVerdict:(id,s)=>writes.push([id,s])});
 c.selectInPrimary(ids,'cel');c.selectInPrimary(ids,'source');
 expect(lists[0].map(i=>[i.label,i.value])).toEqual([['Initial assessment','one'],['Follow-up visit','other']]);
 expect(lists[1].map(i=>i.label)).toEqual(['one -> Met','other -> Met']);
 let step=0;
 c.vscode.window.showQuickPick=items=>{
  if(++step===1){
   const rows=items.filter(i=>i.caseId);
   expect(rows.map(i=>i.label)).toEqual(['Initial assessment','Follow-up visit']);
   return rows[1];
  }
  if(step===2)return items.find(i=>i.state==='pass');
 };
 await c.pickVerdictLoop(ids,1,'sidecar');
 expect(writes).toEqual([['other','pass']]);
 c.reviewer.cases[1].title='Initial assessment';
 c.vscode.window.showQuickPick=(_,opts)=>{expect(opts.placeHolder).toBe('Set review verdict — Initial assessment · other');};
 await c.pickVerdictLoop(['other'],1,'sidecar');
});
it('actual occurrence chooser excludes off-row metadata and retains the shared prefix',async()=>{
 const f=fixture(),owner={library:'L',concept:'A'};
 const view={gen:2,focusNodes:{question:{owner:'branchA'}},criterionOccurrences:[],anchors:{question:{segmentIds:['gid']}},conceptOccurrences:[{lib:'L',name:'A',gid:'gid'}]};
 const a={id:'a',index:0n,expanded:new Set(),row:{cases:[{caseId:'one'}],pathKeys:['root','branchA'],label:'A'},view},b={id:'b',index:1n,expanded:new Set(),row:{cases:[{caseId:'other'}],pathKeys:['root','branchB'],label:'B'},view};
 Object.assign(f.c,{decisionTable:{suspended:false,visible:['a','b'],sessions:new Map([['a',a],['b',b]])},expandQuestionInputs:expanded=>expanded,treeRenderOptions:()=>({}),branchSessionCurrent:()=>true,renderBranchSession:()=>{}});
 const actual=root.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='interactiveQuestionTarget').getText(ast);
 vm.runInContext(transformSync(actual,{loader:'ts',target:'es2022'}).code,f.c);
 expect((await f.c.interactiveQuestionTarget(f.context,owner)).session.id).toBe('a');
 f.c.decisionTable.visible=['b'];await expect(f.c.interactiveQuestionTarget(f.context,owner)).rejects.toThrow(/no visible/);
 view.focusNodes.question.owner='root';expect((await f.c.interactiveQuestionTarget(f.context,owner)).session.id).toBe('b');
 f.c.decisionTable.visible=['a','b'];
 const pick=f.c.vscode.window.showQuickPick;
 f.c.vscode.window.showQuickPick=items=>{
  expect(items.map(i=>i.label)).toEqual(['Initial assessment','Follow-up visit']);
  return items[1];
 };
 expect((await f.c.interactiveQuestionTarget(f.context,owner)).session.id).toBe('b');
 a.caseId=b.caseId=f.context.caseId='one';
 b.row.cases.push({caseId:'one'});
 f.c.vscode.window.showQuickPick=items=>{
  expect(items.map(item=>item.label)).toEqual(['Initial assessment','Initial assessment','Follow-up visit']);
  expect(items[2].description).toContain('Row 2');
  return items[2];
 };
 await f.c.interactiveQuestionAction(f.context,'focus','q');
 expect(f.actions.find(([action])=>action==='row')[1]).toBe(b);
 expect(f.context.caseId).toBe('one');expect(b.caseId).toBe('one');expect(f.c.reviewer.id).toBe('one');
 f.c.vscode.window.showQuickPick=pick;f.c.expandQuestionInputs=()=>new Set(['opened']);f.pick(undefined);
 expect(await f.c.interactiveQuestionTarget(f.context,owner,true)).toBeUndefined();expect(a.expanded.size).toBe(0);expect(b.expanded.size).toBe(0);
 let finish;f.pick(new Promise(resolve=>finish=resolve));const chooser=f.c.interactiveQuestionTarget(f.context,owner);f.c.indexVersion++;finish(undefined);expect(await chooser).toBeUndefined();expect(a.expanded.size).toBe(0);expect(b.expanded.size).toBe(0);
});
it('refuses editing a different presentation than the rendered question',async()=>{
 const f=fixture();f.context.result.questionnaire.item[0].text='Other scope question';
 await expect(f.c.interactiveQuestionAction(f.context,'edit','q')).rejects.toThrow(/does not match this source presentation/);expect(f.payloads).toEqual([]);
});
it('real imported choice-group emission opens its member pencil for ordinary and capable engine wording',async()=>{
 const root=new URL('../../crl/src/fhir-emitter/tests/fixtures/interactive-origin-owner/root.crl',import.meta.url),shared=new URL('./shared.crl',root);
 const emitted=emitCrlBundle(fileURLToPath(root),{sourceOrigins:true});expect(emitted.success).toBe(true);
 const inputTexts=[];const walk=value=>{if(!value||typeof value!=='object')return;for(const e of value.extension??[])if(e.url?.endsWith('cpg-input-text'))inputTexts.push(e.valueString);Object.values(value).forEach(v=>{if(v&&typeof v==='object')Array.isArray(v)?v.forEach(walk):walk(v);});};walk(emitted.bundle);
 expect(inputTexts).toContain('Choose applicable findings: Imported question?');
 const origin=emitted.definitionOrigins.find(o=>o.kind==='CaseFeature'&&o.name==='Imported Answer');
 for(const text of ['Imported question?',inputTexts.find(t=>t.startsWith('Choose applicable findings: '))]){
  const f=fixture();f.c.questionReviewOwners=questionReviewOwners;f.c.resolveSourceWordingTarget=resolveSourceWordingTarget;f.c.wordingSources=new Map([['Origin Shared',{filePath:'E:/fixture/src/crl/shared.crl',source:readFileSync(shared,'utf8'),packaged:false}]]);
  f.context.prepared.definitionOrigins=emitted.definitionOrigins;f.context.result.questionnaire={item:[{linkId:'q',type:'boolean',text,definition:origin.canonical+'#Observation.value[x]'}]};
  await f.c.interactiveQuestionAction(f.context,'edit','q');expect(f.payloads[0].cards[0].text).toBe('Imported question?');
 }
});
it('real presentation-less emission remains editable for any engine fallback label',async()=>{
 const root=new URL('../../crl/src/fhir-emitter/tests/fixtures/interactive-origin-owner/root.crl',import.meta.url),emitted=emitCrlBundle(fileURLToPath(root),{sourceOrigins:true});expect(emitted.success).toBe(true);
 const origin=emitted.definitionOrigins.find(o=>o.kind==='CaseFeature'&&o.name==='Unworded Answer');expect(origin).toBeDefined();
 const inputs=[];const walk=v=>{if(!v||typeof v!=='object')return;inputs.push(...(v.input??[]));Object.values(v).forEach(c=>{if(c&&typeof c==='object')Array.isArray(c)?c.forEach(walk):walk(c);});};walk(emitted.bundle);
 const own=inputs.filter(i=>i.profile?.includes(origin.canonical));expect(own.length).toBeGreaterThan(0);expect(own.every(i=>!(i.extension??[]).some(e=>e.url?.endsWith('cpg-input-text')))).toBe(true);
 const f=fixture();f.c.questionReviewOwners=questionReviewOwners;f.c.resolveSourceWordingTarget=resolveSourceWordingTarget;f.c.wordingSources=new Map([['Origin Shared',{filePath:'E:/fixture/src/crl/shared.crl',source:readFileSync(new URL('./shared.crl',root),'utf8'),packaged:false}]]);
 f.context.prepared.definitionOrigins=emitted.definitionOrigins;f.context.result.questionnaire={item:[{linkId:'q',type:'boolean',text:'Engine fallback label',definition:origin.canonical+'#Observation.value[x]'}]};
 await f.c.interactiveQuestionAction(f.context,'edit','q');expect(f.payloads[0].cards[0].text).toBe('Unworded Answer');expect(f.payloads[0].note).toMatch(/fallback.*add default/);
 expect(interactiveQuestionWordingMatches(undefined,f.c.interactiveEdit.target)).toBe(false);
});
it('pre-picker stale/mode/sidecar and invalidated question actions throw for the panel refusal router',async()=>{
 for(const change of [f=>f.c.mode='cockpit',f=>f.c.mvSidecarPath=undefined,f=>f.deny()]){const f=fixture();change(f);await expect(f.c.interactiveVerdict(f.context,0)).rejects.toThrow();expect(f.writes).toEqual([]);}
 const f=fixture();f.c.interactiveQuestionTarget=async()=>{f.c.mode='cockpit';return f.target;};await expect(f.c.interactiveQuestionAction(f.context,'focus','q')).rejects.toThrow();
});
it('a stale discard confirmation throws and preserves the previous draft',async()=>{
 const f=fixture();await f.c.interactiveQuestionAction(f.context,'edit','q');const edit=f.c.interactiveEdit;edit.card.draftText='Keep me';edit.target={...edit.target,baseline:'older source'};
 f.c.vscode.window.showWarningMessage=async()=>{f.c.mode='cockpit';return 'Discard';};
 await expect(f.c.interactiveQuestionAction(f.context,'edit','q')).rejects.toThrow(/confirmation was open/);expect(f.c.interactiveEdit.card.draftText).toBe('Keep me');
});
it('a scoped-only presentation cannot be edited through an unscoped or other-decision occurrence',async()=>{
 const source='library "L".\nconcept "A": - shape is Record. - type is Observation. - value type is boolean. - code is `a`. - shape reduction is most recent.\nactivity "Met": - request CPGTaskRequest.\ndecision "D": - when "A" then recommend activity "Met".\npresentation for "A": - in decision "D". - question text is "Scoped question?".\n';
 const f=fixture();f.c.resolveSourceWordingTarget=resolveSourceWordingTarget;f.c.wordingSources.set('L',{filePath:'E:/fixture/src/crl/policy.crl',source,packaged:false});f.context.result.questionnaire.item[0].text='Scoped question?';
 f.c.crlStructure[0].decision='Other';
 await expect(f.c.interactiveQuestionAction(f.context,'edit','q')).rejects.toThrow(/does not match/);expect(f.payloads).toEqual([]);
 const unscoped=resolveSourceWordingTarget(f.c.wordingSources.get('L'),'A');expect(unscoped.owners.questionText).toBeUndefined();expect(interactiveQuestionWordingMatches('Scoped question?',unscoped)).toBe(false);
 f.c.crlStructure[0].decision='D';await f.c.interactiveQuestionAction(f.context,'edit','q');expect(f.payloads[0].cards[0].text).toBe('Scoped question?');
});
it('a verdict save and unchanged-definition rebuild do not invalidate a wording draft',async()=>{
 const f=fixture();await f.c.interactiveQuestionAction(f.context,'edit','q');const edit=f.c.interactiveEdit;edit.card.draftText='Keep intent';
 f.c.persistMv=map=>{f.writes.push(map);f.c.mvRevision++;return true;};await f.c.interactiveVerdict(f.context,0);f.c.indexVersion++;
 await f.c.saveInteractiveQuestion({type:'routeCardSave',token:edit.token,key:edit.card.id,fields:{questionText:'Keep intent',questionDescription:'Description'}});
 expect(f.payloads.at(-1).ok).toBe(true);expect(f.actions.some(a=>a[0]==='save')).toBe(true);
});
it('retains an invalidated draft with save disabled and rebinds only after reopening its unchanged owner',async()=>{
 const f=fixture();await f.c.interactiveQuestionAction(f.context,'edit','q');const edit=f.c.interactiveEdit;
 await f.c.saveInteractiveQuestion({type:'routeCardDraft',token:edit.token,key:edit.card.id,fields:{draftText:'Keep this draft'}});
 f.c.invalidateInteractiveEdit();expect(f.c.interactiveEdit.card.draftText).toBe('Keep this draft');expect(f.payloads.at(-1).cards[0].editBlockedReason).toMatch(/draft is retained/);
 await f.c.interactiveQuestionAction(f.context,'edit','q');expect(f.c.interactiveEdit.card.draftText).toBe('Keep this draft');expect(f.c.interactiveEdit.card.editBlockedReason).toBeUndefined();
});
