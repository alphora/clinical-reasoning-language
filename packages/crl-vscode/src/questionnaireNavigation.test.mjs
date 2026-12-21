// REFACTOR:grounded: manual FHIR Default replaces the retired saved pane; retained navigation contracts stay covered.
import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import vm from 'node:vm';
import {isDeepStrictEqual} from 'node:util';
import {resolveAnchor,resolveCelSuite,projectCaseList,buildSuiteExecutionModel,caseViewKey,isOpen} from '@smile-digital-health/crl';
import {reviewerRows} from './caseReviewer.ts';
import {casePickerNames} from './caseDisplayName.ts';
import {pickerFlagImage} from './reviewFlagIcon.ts';
import {executionRoutes} from './executionRoutes.ts';
import {treeTraversal} from './unpinnedTreeFocus.ts';
import {UNPINNED_TREE_FOCUS_STYLE} from './unpinnedTreeFocusWebview.ts';
import {buildRuntimeRefIndex} from './failedCriterionPeek.ts';
import {resolveThisNode} from './thisNodeMarker.ts';
import {computeFlagPlacement} from './flagPlacement.ts';
import ts from 'typescript';
import {transformSync} from 'esbuild';
import {COCKPIT_WEBVIEW_SCRIPT} from './correspondenceCockpit.ts';
import {FLOW_STYLE,expandQuestionInputs,renderFlowPane} from './flowPaneHtml.ts';
import {PaneRevealCoordinator} from './paneRevealCoordinator.ts';
import {initialState,reduce} from './correspondenceEngine.ts';
import {uncertaintyGuardCandidates,uncertaintyGuardExpanded} from './uncertaintyGuardDisplay.ts';
import {projectFlowStructure} from './flowProjection.ts';
import {installLformsReviewControls,LFORMS_REVIEW_STYLE} from './lformsReviewControls.ts';
import {browserExecutable,browserFixture} from '../test/browserHarness.mjs';

const raw=readFileSync(new URL('./correspondenceCockpit.ts',import.meta.url),'utf8'),ast=ts.createSourceFile('host.ts',raw,ts.ScriptTarget.Latest,true);
const root=ast.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='registerCorrespondenceCockpit');
const body=name=>root.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name).getText(ast);

// Run actual host transitions and the real reducer/coordinator; only external UI/model services are stubs.
function delayedNavigationHost(){
 const messages=[],failedOrigins=[],coord=new PaneRevealCoordinator(),index={version:1,anchorFilePath:'',steps:[],sourceCycleIds:[],crlNav:[],celNav:[{caseId:'case',label:'Case'}]};
 const view={gen:coord.startRender('tree'),indexVersion:1,acked:true,anchors:{root:{scrollTo:'render-root',segmentIds:['render-root']},terminal:{scrollTo:'render-terminal',segmentIds:['render-terminal']}},panel:{webview:{postMessage:m=>messages.push(m)}}};
 coord.ready('tree',view.gen,1);
 const c=vm.createContext({coord,indexVersion:1,views:new Map([['tree',view]]),crlMaps:{},mode:'medical-validation',scrollSuppressPane:undefined,disclosureFocus:undefined,
  state:{...initialState(),primary:'cel',paneVisibility:{tree:true},index,selection:{primary:'cel',caseId:'case',routeId:'route'}},reduce,
  selectingTreeFocus:false,clearTreeFocus(){},focusedCaseId:s=>s.selection?.primary==='cel'?s.selection.caseId:undefined,onNav:{fire(){}},reflectSelectionToTree(){},
  driveFailedCriteriaPeek:()=>failedOrigins.push(c.scrollSuppressPane),driveDiverters(){},driveLeafMarks(){},syncQuestionnaireDefaults(){},shouldRerenderQuestionnaire:()=>false,cockpitAgentBridge:{notifyChanged(){}},
  inspectedRoutes:()=>[{nodeKeys:['root','terminal']}],uncertaintyGuardCandidates:()=>new Map(),projectFlowStructure:()=>[],expandedUncertaintyGuards:new Set(),collapsedUncertaintyGuards:new Set(),forcedUncertaintyGuards:new Map(),
  unpinnedFocus:{token:'focus',options:[{caseId:'case',route:{terminalId:'route'}}],index:0},expandedGuardWhens:new Set(),expandTraversalCriteria:()=>new Set(['criterion']),crlStructure:[],conceptLayer:[],guardOutlines:new Map(),
  buildDefExprResolver(){},answerOptionsForDisplay(){},answersFromTerminologyForDisplay(){},postTreeFocus(){},conceptNodesForRow:()=>[],
  renderPane:()=>{view.gen=coord.startRender('tree');view.indexVersion=c.indexVersion;view.acked=false;},
  toIndex:()=>({...index,version:c.indexVersion}),toCelNav:()=>[],model:{},scenarios:{},caseIdByName:{},duplicateScenarioNames:new Set()});
 vm.runInContext(transformSync(['highlightRows','postReveal','applyReveal','dispatch','selectTreeTraversal'].map(body).join('\n'),{loader:'ts',target:'es2022'}).code,c);
 const rebuild=root.body.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text==='rebuild');
 const selection=rebuild.body.statements.find(n=>ts.isExpressionStatement(n)&&ts.isCallExpression(n.expression)&&n.expression.expression.getText(ast)==='dispatch'&&n.expression.arguments[0]?.getText(ast).includes('"setInputs"'));
 assertSelection(selection);
 const snapshot=rebuild.body.statements.find(n=>ts.isVariableStatement(n)&&n.declarationList.declarations.some(d=>d.name.getText(ast)==='uncertaintyDisclosure'));
 const restore=rebuild.body.statements.filter(n=>ts.isVariableStatement(n)&&n.declarationList.declarations.some(d=>d.name.getText(ast)==='preserveUncertainty')||ts.isExpressionStatement(n)&&/^(expandedUncertaintyGuards|collapsedUncertaintyGuards|forcedUncertaintyGuards|indexVersion)\s*(=|\+=)/.test(n.getText(ast)));
 if(restore.length<4)throw Error('Missing actual rebuild uncertainty reset/index statements');
 return {c,view,messages,failedOrigins,refresh(preserve=true,nextStructure=c.crlStructure){c.preservePin=preserve;c.nextStructure=nextStructure;coord.clearPending('tree');vm.runInContext(transformSync(`(()=>{${snapshot?.getText(ast)||''} crlStructure=nextStructure;${restore.map(n=>n.getText(ast)).join('\n')}${selection.getText(ast)}})()`,{loader:'ts'}).code,c);c.renderPane('tree');},flush(){view.acked=true;const target=coord.ready('tree',view.gen,c.indexVersion);if(target)c.postReveal('tree',target);return target;}};
}
function assertSelection(node){if(!node)throw Error('Missing actual rebuild selection dispatch');}

// REFACTOR:grounded: follow the selected occurrence, even if several examples share a terminal.
function reviewNavigationHost(){
 const h=delayedNavigationHost(),{c,view}=h;
 c.state.index.celNav.push({caseId:'next',label:'Next'},{caseId:'missing',label:'Missing'});
 c.state.paneVisibility.source=true;
 const sourceMessages=[],source={...view,gen:c.coord.startRender('source'),acked:true,
  anchors:Object.fromEntries(['case','next','shared','deep'].map(k=>[k,{scrollTo:k,segmentIds:[k]}])),
  panel:{webview:{postMessage:m=>sourceMessages.push(m)}}};
 c.views.set('source',source);c.coord.ready('source',source.gen,1);
 view.focusNodes={terminal:{terminal:true}};
 const route={terminalKind:'produced',nodeKeys:['root','terminal'],terminalId:'route',gaps:[]};
 let token=0;
 Object.assign(c,{
  crlMaps:{sourceBearingUnits:new Set(['case','next','shared','deep'])},
  unitsForCase:id=>id==='missing'?[]:[id],unitsForRow:k=>[k==='root'?'shared':'deep'],
  decisionTable:undefined,pinnedCards:undefined,reviewer:{},routeSelectionRequest:0,flagFocus:undefined,
  scenarioByCaseId:new Map(['case','next','missing'].map(id=>[id,{answer:id}])),
  routesForCase:id=>id==='missing'?[]:[route],whenKeyResolver(){},
  treeTraversal:(caseId,s,route)=>({caseId,answer:s.answer,route}),randomUUID:()=>String(++token),
  treeFocusPaint:([entry],key)=>({key,nodeKeys:entry.route.nodeKeys,answer:entry.answer,operands:[],conditions:[]}),
  interactiveQuestionnaire:{caseChanged(){}},unpinnedFocus:undefined,
  handleDecisionTableMessage:()=>false,flushQuestionFocus(){},renderTreeChrome(){},legacyQuestionMode:'off',
  branchQuestionnaire:{isOpen:false},branchQuestionnaireOwner:undefined,
  driveDoneOverlay(){},driveFlagBadges(){},driveNodeFocus(){},driveThisNode(){},
 });
 vm.runInContext(transformSync(['focusReviewCase','postTreeFocus','clearTreeFocus','inspectedRoutes','onWebviewMessage','chooseTerminalCase','reachesTerminal'].map(body).join('\n'),{loader:'ts',target:'es2022'}).code,c);
 return {...h,sourceMessages,ack(gen=view.gen){c.onWebviewMessage('tree',{type:'ready',gen,questionnaireOpen:false});},select(id){c.reviewer.id=id;c.focusReviewCase(id);}};
}
// REFACTOR:grounded: count the same flags as Case Reviewer, keeping the case title searchable.
function pickerMarks(item){
 if(!item.iconPath)return 0;
 expect(item.iconPath).toMatch(/^data:image\/svg\+xml;base64,/);
 const image=Buffer.from(item.iconPath.split(',')[1],'base64').toString();
 expect(image).toContain('fill="#ffd700"');
 return image.match(/<path /g)?.length??0;
}
function terminalHost(ids,flags=[]){
 const h=reviewNavigationHost(),{c,view}=h,calls=[];
 Object.assign(c,{cockpitDisposed:false,flagsList:flags,casePickerNames,pickerFlagImage,vscode:{Uri:{parse:value=>value},window:{
  showQuickPick:async items=>{calls.push(items);return items[1];},
  showWarningMessage:async()=>{calls.push('confirm');},
  setStatusBarMessage:()=>calls.push('empty'),showErrorMessage:error=>{throw Error(error);},
 }}});
 c.interactiveQuestionnaire={assessment:{adHoc:false},caseChanged:()=>calls.push(c.reviewer.id)};
 const cases=reviewerRows(ids.map(id=>({id,title:'Saved '+id})),{},flags,ids,false);
 c.reviewer={cases,focusTerminal(id,key){this.id=id;c.focusReviewCase(id,key);}};
 return {...h,calls,click:()=>c.onWebviewMessage('tree',{type:'treeFocus',gen:view.gen,key:'terminal'}),
  settled:()=>new Promise(resolve=>setImmediate(resolve))};
}
// REFACTOR:grounded: exercise the same host path from a case button and a node
// (including the FHIR toolbar after it has resolved a question occurrence).
function flagHost(){
 const h=reviewNavigationHost(),{c,view}=h;
 const flag={id:'check',category:'validation',fields:{'mv-case-id':'next'},anchor:{scope:'concept',name:'A',library:'L'}};
 const shows=[],forms=[];
 view.panel.reveal=()=>{};
 view.conceptOccurrences=[{gid:'render-root',lib:'L',name:'A'}];view.criterionOccurrences=[];
 Object.assign(c,{
  isDeepStrictEqual,resolveAnchor,computeFlagPlacement,flagsList:[flag],flagsByGid:new Map([['render-root',[flag]]]),
  anchorCtx:{decisions:[],concepts:[{name:'A',lib:'L'}],libraries:['L']},CASE_FIELD:'mv-case-id',
  flagFocus:undefined,flagEditDraft:undefined,flagActionView:undefined,flagEditDirty:false,flagDraft:undefined,
  flagDrawerSession:undefined,flagStoreWarning:false,flagStateNote:undefined,flagNote(){},reviewGridSnapshot:undefined,
  flagChangeSummaries:{clear(){},clearLinks(){}},settleDrawer(){},clearReviewGridState(){},guardDrawerDiscard:async()=>true,
  renderFlagActionDrawer:()=>'<aside class="flag-drawer">Check</aside>',flagActionViewModel:()=>({}),flagTags:()=>[],
  cockpitDisposed:false,currentCel:'case.cel',findPolicySrc(){},treeRenderOptions:()=>({}),expandQuestionInputs:set=>set,
  driveFlagBadges:()=>c.driveFlagNodeHighlight(),vscode:{window:{showWarningMessage:async()=> 'Switch case'}},
  interactiveQuestionnaire:{assessment:{adHoc:false},caseChanged(){},refreshReview(){forms.push(c.flagFocus?.id);}},
  reviewer:{id:'case',cases:[{id:'next',flags:[flag]}],showFlag(id,reveal){
   shows.push(id);
   if(reveal&&this.id!=='next'&&id==='check'){this.id='next';c.focusReviewCase('next',undefined,true);}
  }}
 });
 vm.runInContext(transformSync(['flagNavigationGuard','openReviewerFlag','openNodeFlags','keysForBadges','navigateToFlag','interactiveQuestionScope',
  'openFlagActionView','postFlagDrawer','closeFlagActionView','flagPlacementFor','gidsForFlag','driveFlagNodeHighlight']
  .map(body).join('\n'),{loader:'ts',target:'es2022'}).code,c);
 return {...h,shows,forms,flag,open:()=>c.openReviewerFlag('next','check')};
}
// REFACTOR:grounded: only FHIR navigation excludes closed flags during a pending confirmation.
it('stops questionnaire navigation if the flag closes during confirmation, keeping its case history available',async()=>{
 const {c,flag,shows,open}=flagHost();
 flag.status='fixed';
 c.guardDrawerDiscard=async()=>{c.flagsList=[{...flag,status:'resolved'}];return true;};
 await c.openNodeFlags('render-root','validation',undefined,isOpen);
 expect(shows).toEqual([]);
 expect(c.reviewer.id).toBe('case');
 await open();
 expect(shows).toEqual(['check']);
});
it('reveals a case flag after expansion once, with no competing terminal scroll, and clears all three panes',async()=>{
 const h=flagHost();
 await h.open();
 expect(h.shows).toEqual(['check']);
 expect(h.forms.at(-1)).toBe('check');
 expect(h.messages.some(m=>m.type==='flagDrawer'&&m.html)).toBe(true);
 expect(h.messages.filter(m=>m.type==='flagHl'&&m.reveal)).toHaveLength(0);
 h.ack();h.c.driveFlagNodeHighlight();
 expect(h.messages.filter(m=>m.type==='flagHl'&&m.reveal)).toMatchObject([{gids:['render-root'],preferred:'render-root'}]);
 expect(h.messages.some(m=>m.type==='unpinnedTreeFocus'&&m.reveal)).toBe(false);
 const token=h.c.flagFocus.token;
 await h.c.openNodeFlags('render-root','validation');
 expect(h.c.flagFocus.token).not.toBe(token);
 expect(h.messages.at(-1)).toMatchObject({type:'flagHl',reveal:true});
 h.c.closeFlagActionView();
 expect(h.forms.at(-1)).toBeUndefined();expect(h.shows.at(-1)).toBeUndefined();
 expect(h.messages.at(-1)).toMatchObject({type:'flagHl',gids:[]});
});
it('opens a live flagged occurrence from the case and badge even after its case reaches another result',async()=>{
 const h=flagHost(),{c,flag,view}=h;
 const leaf={kind:'action',actionKind:'recommend-activity',nodeId:'action[0]',nodeKey:'unmet',
  refKeys:['["L","activity","Unmet",null]'],children:[]};
 c.anchorCtx.decisions=[{decision:'D',lib:'L',children:[leaf]}];
 flag.anchor={scope:'decision',name:'D',library:'L',occurrenceKey:'action[0]~(top)→L:Unmet'};
 view.anchors.unmet={scrollTo:'render-unmet',segmentIds:['render-unmet']};
 c.flagsByGid=new Map([['render-unmet',[flag]]]);
 await h.open();
 h.ack();c.driveFlagNodeHighlight();
 expect(c.reviewer.id).toBe('next');
 const reveals=()=>h.messages.filter(m=>m.type==='flagHl'&&m.reveal);
 const saved={gids:['render-unmet'],preferred:'render-unmet'};
 expect(reveals()).toMatchObject([saved]);
 c.closeFlagActionView();
 await c.openNodeFlags('render-unmet','validation');
 expect(reveals()).toMatchObject([saved,saved]);
});
it('reveals the question once without lighting a different case when the linked example is outside the list',async()=>{
 const h=flagHost(),{c}=h;
 c.reviewer.cases=[];c.reviewer.showFlag=id=>h.shows.push(id);
 await c.openNodeFlags('render-root','validation');
 h.ack();c.driveFlagNodeHighlight();
 expect(c.reviewer.id).toBe('case');
 expect(c.flagActionView.flag.id).toBe('check');
 expect(h.messages.filter(m=>m.type==='flagHl'&&m.reveal)).toMatchObject([{gids:['render-root'],revealOnly:true}]);
 expect(h.messages.filter(m=>m.type==='flagHl').at(-1).gids).toEqual([]);
});
it('case focus before acknowledgment clears the old flag and returning restores only its glow',async()=>{
 const h=flagHost();
 await h.open();
 const open=h.c.flagActionView;
 h.select('case');h.ack();
 const latest=()=>h.messages.filter(m=>m.type==='flagHl').at(-1);
 expect(latest().gids).toEqual([]);
 h.select('next');h.ack();
 expect(h.c.flagActionView).toBe(open);
 expect(latest()).toMatchObject({gids:['render-root'],category:'validation'});
 expect(h.c.flagFocus.passive).toBe(true);
 expect(h.messages.some(m=>m.type==='flagHl' && m.reveal)).toBe(false);
 const target=()=>h.c.interactiveQuestionScope({caseId:'next',savedResult:true}).flags.target;
 const previous=target().token;
 expect(target().passive).toBe(true);
 await h.open();
 expect(target().token).not.toBe(previous);
 expect(target().passive).toBeUndefined();
 expect(h.messages.filter(m=>m.type==='flagHl' && m.reveal)).toHaveLength(1);
});
it('limits a linked flag to its own case even when two visible rows share the question',async()=>{
 const h=flagHost(),{c}=h;
 await h.open();h.ack();
 const a={caseId:'case',view:h.view},b={caseId:'next',view:h.view},seen=new Map();
 c.decisionTable={sessions:new Map([['a',a],['b',b]])};
 c.postBranch=(session,m)=>seen.set(session,m.gids);
 c.driveFlagNodeHighlight();
 expect(seen.get(a)).toEqual([]);
 expect(seen.get(b)).toEqual(['render-root']);
});
it('opens a collapsed table criterion and reveals its flagged child only after the row renders',async()=>{
 const h=flagHost(),{c}=h,posts=[];
 c.reviewer.id='next';
 const session={mounted:true,caseId:'next',expanded:new Set(),row:{pathKeys:['root']},view:{...h.view,conceptOccurrences:[],
  criterionOccurrences:[{gid:'render-root',collapsed:true,bodyConcepts:[{lib:'L',name:'A'}]}]}};
 c.decisionTable={suspended:false,sessions:new Map([['row',session]])};
 c.branchSessionCurrent=s=>s===session;
 c.expandQuestionInputs=(expanded,cards,structure,options,target)=>{
  expect(target).toEqual({library:'L',concept:'A',ownerKeys:['root']});
  return new Set([...expanded,'criterion']);
 };
 c.renderBranchSession=s=>{
  s.view.gen++;s.view.acked=false;
  s.view.anchors={root:{scrollTo:'new-root'},leaf:{scrollTo:'child'}};
  s.view.focusNodes={leaf:{owner:'root'}};
  s.view.criterionOccurrences=[];s.view.conceptOccurrences=[{lib:'L',name:'A',gid:'child'}];
 };
 c.postBranch=(_,m)=>posts.push(m);
 await c.navigateToFlag(h.flag,c.flagNavigationGuard(session),session,'render-root');
 expect([...session.expanded]).toEqual(['criterion']);
 expect(c.expandedGuardWhens.size).toBe(0);
 expect(posts.some(m=>m.reveal)).toBe(false);
 session.view.acked=true;c.driveFlagNodeHighlight();c.driveFlagNodeHighlight();
 expect(posts.filter(m=>m.reveal)).toMatchObject([{gids:['child'],preferred:'child'}]);
});
it('a same-case flag supersedes the terminal scroll already queued by a prior case click',async()=>{
 const h=flagHost();
 h.select('next');
 expect(h.c.unpinnedFocus.revealCase).toBe('next');
 await h.open();h.ack();
 expect(h.messages.some(m=>m.type==='flagHl'&&m.reveal)).toBe(true);
 expect(h.messages.some(m=>m.type==='unpinnedTreeFocus'&&m.reveal)).toBe(false);
});
it('follows the linked route even when the user clicked a visible copy on a different branch',async()=>{
 const h=flagHost(),{c,view}=h;
 view.anchors.other={scrollTo:'wrong',segmentIds:['wrong']};
 view.conceptOccurrences.unshift({gid:'wrong',lib:'L',name:'A'});
 await c.navigateToFlag(h.flag,c.flagNavigationGuard(),undefined,'wrong');h.ack();
 expect(h.messages.filter(m=>m.type==='flagHl'&&m.reveal)).toMatchObject([{preferred:'render-root'}]);
 expect(c.reviewer.id).toBe('next');
});
// REFACTOR:grounded: a source can be both the question a condition tests and an
// input to other conditions. Exercise the real renderer, including a NOT outline.
function renderedFlagHost({lastDirect=false,collapsed=false,middle='not'}={}){
 const h=flagHost(),{c,view,flag}=h;
 const source={lib:'L',name:'A',nodeKey:'a',hasLocalCode:true,definitionRefs:[]};
 const helper={lib:'L',name:'Summary',nodeKey:'helper',definitionKind:'definition-is',definitionRefs:['a','b']};
 const alias={lib:'L',name:'Alias',nodeKey:'alias',definitionKind:'defined-as',definitionRefs:['a']};
 const concepts=[alias,source,{...source,name:'B',nodeKey:'b'},helper];
 const when=(key,ref,children=[])=>({nodeKey:key,nodeId:key,lib:'L',decision:'D',kind:'when',label:key,refKeys:[ref],location:{},children});
 const middleRef=middle==='nested-input'?'helper':middle==='definition'||middle==='nested-definition'?'alias':'a';
 const structure=[{nodeKey:'root',lib:'L',decision:'D',location:{},children:[
  when('before','helper',[when('middle',middleRef,[when('after',lastDirect?'a':'helper')])])
 ]}];
 const leaf={kind:'leaf',nodeKey:'a',lib:'L',name:'A',isSource:true};
 const criterion=operand=>({kind:'criterion',name:'Check',lib:'L',bodyHash:'x',operand});
 const expr=middle==='criterion'?criterion(leaf)
  :middle==='nested-criterion'?{kind:'not',operand:criterion(leaf)}
  :middle==='nested-input'?{kind:'not',operand:{kind:'leaf',nodeKey:'helper',lib:'L',name:'Summary',isSource:false}}
  :middle==='nested-definition'?criterion({kind:'leaf',nodeKey:'alias',lib:'L',name:'Alias',isSource:false,composite:leaf})
  :{kind:'not',operand:leaf};
 const guardOutlines=new Map(middle==='definition'?[]:[['middle',{expr}]]);
 const defExpr=(_,name)=>name==='Alias'?{...alias,hasDefinedAs:true,body:{kind:'not',operand:{
  kind:'ref',ref:{...source,hasCodeIs:true,leafEligible:true,crossLib:false}
 }}}:undefined;
 const options={concepts,guardOutlines,defExpr};
 const expandedGuardWhens=collapsed?new Set():expandQuestionInputs(new Set(),[],structure,options,{library:'L',concept:'A'});
 const rendered=renderFlowPane(structure,{...options,expandedGuardWhens});
 Object.assign(view,rendered);
 const route={terminalKind:'produced',nodeKeys:['root','before','middle','after','terminal'],terminalId:'route',gaps:[]};
 c.routesForCase=()=>[route];
 const badges=c.flagPlacementFor(view,[flag]).gids;
 const matches=c.keysForBadges(view,badges);
 const byOwner=Object.fromEntries(matches.map(key=>[view.focusNodes[key].owner,view.anchors[key]?.scrollTo??view.focusNodes[key].containerGid]));
 expect(badges).toHaveLength(3);
 expect(Object.keys(byOwner).sort()).toEqual(['after','before','middle']);
 for(const gid of badges)c.flagsByGid.set(gid,[flag]);
 return {...h,route,byOwner,reveals:()=>h.messages.filter(m=>m.type==='flagHl'&&m.reveal)};
}
it('finds the direct question between two INPUT uses without removing their flags',async()=>{
 const h=renderedFlagHost(),{c,byOwner}=h;
 await h.open();h.ack();
 await c.openNodeFlags(byOwner.before,'validation');
 await c.openNodeFlags(byOwner.after,'validation');
 expect(h.reveals().map(m=>m.preferred)).toEqual(Array(3).fill(byOwner.middle));
 expect(h.reveals()[0].gids).toHaveLength(3);
});
it('uses the earliest direct question even when another direct badge was clicked',async()=>{
 const h=renderedFlagHost({lastDirect:true,middle:'criterion'});
 await h.open();h.ack();
 await h.c.openNodeFlags(h.byOwner.after,'validation');
 expect(h.reveals().map(m=>m.preferred)).toEqual([h.byOwner.middle,h.byOwner.middle]);
});
it('keeps the first match when the NOT is inside a definition, and prefers a plain guard when present',async()=>{
 for(const lastDirect of [false,true]){
  const h=renderedFlagHost({middle:'definition',lastDirect});
  await h.open();h.ack();
  expect(h.reveals().at(-1)?.preferred).toBe(lastDirect?h.byOwner.after:h.byOwner.before);
 }
});
it('does not promote an INPUT under NOT or an inlined helper body to a direct question',async()=>{
 for(const middle of ['nested-input','nested-definition']){
  const h=renderedFlagHost({middle,lastDirect:true});
  await h.open();h.ack();
  expect(h.reveals().at(-1)?.preferred,middle).toBe(h.byOwner.after);
 }
});
it('prefers the direct question within the displayed pin and table, including rolled up inputs',async()=>{
 const h=renderedFlagHost({collapsed:true}),{c,view,route,flag,byOwner}=h;
 c.reviewer.id='next';
 c.pinnedCards={caseId:'next',epoch:c.indexVersion,traversal:{route}};
 await h.open();
 expect(h.reveals().at(-1)?.preferred).toBe(byOwner.middle);
 c.pinnedCards.traversal.route={...route,nodeKeys:['root','middle']};
 await h.open();
 expect(h.reveals().at(-1)?.preferred).toBe(byOwner.middle);
 await c.openNodeFlags(byOwner.before,'validation');
 expect(h.reveals().at(-1)?.preferred).toBe(byOwner.before);
 c.pinnedCards=undefined;
 const row={mounted:true,caseId:'next',expanded:new Set(),row:{pathKeys:route.nodeKeys},view:{...view}};
 c.branchSessionCurrent=s=>s===row;
 c.decisionTable={suspended:false,sessions:new Map([['row',row]])};
 const sent=[];c.postBranch=(s,m)=>{if(s===row&&m.type==='flagHl'&&m.reveal)sent.push(m.preferred);};
 await c.navigateToFlag(flag,c.flagNavigationGuard(row),row);
 expect(sent).toEqual([byOwner.middle]);
});
it.each([
 ['criterion','middle'],['nested-criterion','middle'],['nested-definition','after']
])('checks direct use inside a folded pinned %s without opening it',async(middle,expected)=>{
 const h=renderedFlagHost({collapsed:true,middle,lastDirect:true});
 h.c.reviewer.id='next';
 h.c.pinnedCards={caseId:'next',epoch:h.c.indexVersion,traversal:{route:h.route}};
 await h.open();
 expect(h.reveals().at(-1)?.preferred).toBe(h.byOwner[expected]);
 const [folded]=h.view.criterionOccurrences;
 expect(folded.collapsed).toBe(true);
 expect(folded.occurrenceKey==='middle').toBe(middle!=='nested-criterion');
});
function repeatedQuestionFlagHost(){
 const h=flagHost(),{c,view,flag}=h;
 // The Uncertainty copy is rendered first even though it is last on the case route.
 const route={terminalKind:'produced',nodeKeys:['root','clinical','uncertainty','terminal'],terminalId:'route',gaps:[]};
 c.routesForCase=()=>[route];
 view.conceptOccurrences=[];
 for(const owner of ['off-route','uncertainty','clinical']){
  const key=owner+'-input',gid=owner+'-badge';
  view.anchors[key]={scrollTo:gid,segmentIds:[gid]};
  view.focusNodes[key]={owner,parent:owner};
  view.conceptOccurrences.push({gid,lib:'L',name:'A'});
  c.flagsByGid.set(gid,[flag]);
 }
 return {...h,route,reveals:()=>h.messages.filter(m=>m.type==='flagHl'&&m.reveal)};
}
it('prefers a direct question to an input of the same guard, ignoring a direct copy off the route',async()=>{
 const h=repeatedQuestionFlagHost(),{c,view}=h;
 view.focusNodes['off-route-input'].directQuestions=[['L','A']];
 view.focusNodes['clinical-input'].directQuestions=[['L','B'],['Other','A']];
 view.focusNodes['clinical-direct']={owner:'clinical',parent:'clinical',directQuestions:[['L','A']]};
 view.anchors['clinical-direct']={scrollTo:'direct-badge',segmentIds:['direct-badge']};
 view.conceptOccurrences.push({gid:'direct-badge',lib:'L',name:'A'});
 c.flagsByGid.set('direct-badge',[h.flag]);
 await h.open();h.ack();
 await c.openNodeFlags('clinical-badge','validation');
 await c.openNodeFlags('direct-badge','validation');
 expect(h.reveals().map(m=>m.preferred)).toEqual(Array(3).fill('direct-badge'));
});
it('falls back to the first route match on initial, repeat and badge clicks when direct use is unknown',async()=>{
 const h=repeatedQuestionFlagHost();
 await h.open();h.ack();
 await h.open();
 await h.c.openNodeFlags('uncertainty-badge','validation');
 expect(h.reveals().map(m=>m.preferred)).toEqual(Array(3).fill('clinical-badge'));
 expect(h.reveals()[0].gids).toContain('uncertainty-badge');
 expect(h.c.reviewer.id).toBe('next');
});
it('orders repeated flag targets within the displayed pin or table row',async()=>{
 const h=repeatedQuestionFlagHost(),{c,view,flag,route}=h;
 c.reviewer.id='next';
 c.pinnedCards={caseId:'next',epoch:c.indexVersion,traversal:{route}};
 await h.open();
 expect(h.reveals().at(-1)?.preferred).toBe('clinical-badge');
 await c.openNodeFlags('uncertainty-badge','validation');
 await c.openNodeFlags('off-route-badge','validation');
 c.pinnedCards.traversal.route={...route,nodeKeys:['root','clinical']};
 await c.openNodeFlags('uncertainty-badge','validation');
 c.pinnedCards.traversal.route={...route,nodeKeys:['root','unrelated']};
 await c.openNodeFlags('uncertainty-badge','validation');
 expect(h.reveals().map(m=>m.preferred)).toEqual([
  'clinical-badge','clinical-badge','off-route-badge','uncertainty-badge','uncertainty-badge']);
 c.pinnedCards=undefined;
 const row={mounted:true,caseId:'next',expanded:new Set(),row:{pathKeys:route.nodeKeys},view:{...view}};
 c.branchSessionCurrent=s=>s===row;
 c.decisionTable={suspended:false,sessions:new Map([['row',row]])};
 const sent=[];c.postBranch=(s,m)=>{if(s===row&&m.type==='flagHl'&&m.reveal)sent.push(m.preferred);};
 await c.navigateToFlag(flag,c.flagNavigationGuard(row),row);
 expect(sent).toEqual(['clinical-badge']);
});
it('compares positions from each route root when several routes are available',async()=>{
 const h=repeatedQuestionFlagHost();
 h.c.routesForCase=()=>[{nodeKeys:['root','other','uncertainty']},{nodeKeys:['root','clinical']}];
 await h.open();h.ack();
 expect(h.reveals().at(-1)?.preferred).toBe('clinical-badge');
});
it('follows the child of the second clicked group after expansion regenerates both copies',async()=>{
 const h=flagHost(),{c,view}=h;
 view.focusNodes.second={owner:'root',parent:'root',containerGid:'closed'};
 const render=c.renderPane;
 c.renderPane=()=>{
  render();
  view.anchors.a={scrollTo:'first-child',segmentIds:['first-child']};
  view.anchors.b={scrollTo:'second-child',segmentIds:['second-child']};
  view.focusNodes.second.containerGid='expanded';
  view.focusNodes.a={owner:'root',parent:'first'};
  view.focusNodes.b={owner:'root',parent:'second'};
  view.conceptOccurrences=['first-child','second-child'].map(gid=>({gid,lib:'L',name:'A'}));
 };
 await c.navigateToFlag(h.flag,c.flagNavigationGuard(),undefined,'closed');
 h.ack();c.driveFlagNodeHighlight();
 expect(h.messages.filter(m=>m.type==='flagHl'&&m.reveal)).toMatchObject([{preferred:'second-child'}]);
});
it('falls back to the case result for an unplaced flag without marking the terminal as flagged',async()=>{
 const h=flagHost();h.view.conceptOccurrences=[];
 await h.open();h.ack();
 expect(h.c.flagActionView.flag.id).toBe('check');
 expect(h.messages.filter(m=>m.type==='flagHl').every(m=>!m.gids.length)).toBe(true);
 const reveals=()=>h.messages.filter(m=>m.type==='flagHl'&&m.reveal);
 expect(reveals()).toMatchObject([{preferred:'render-terminal'}]);
 h.c.unpinnedFocus=undefined;
 h.c.interactiveQuestionnaire.assessment={adHoc:true};
 h.c.interactiveQuestionnaire.caseChanged=()=>{throw Error('Same case must keep manual answers');};
 await h.open();h.c.driveFlagNodeHighlight();
 expect(reveals()).toMatchObject([{preferred:'render-terminal'},{preferred:'render-terminal'}]);
 expect(h.messages.some(m=>m.type==='unpinnedTreeFocus'&&m.reveal)).toBe(false);
});
it('does not jump to another case when a linked flag has no matching target or unique complete route',async()=>{
 const h=flagHost();
 h.c.reviewer.id='next';
 const route={terminalKind:'produced',nodeKeys:['different','terminal'],gaps:[]};
 for(const routes of [[],[route,route],[{...route,gaps:['missing']}]]) {
  h.c.routesForCase=()=>routes;
  await h.open();
 }
 expect(h.messages.some(m=>m.type==='flagHl'&&m.reveal)).toBe(false);
});
it('cancelling or changing the form or case link during the prompt cannot replace ad hoc answers',async()=>{
 for(const change of ['cancel','link','form','dirty']){
  const h=flagHost(),{c}=h;
  c.interactiveQuestionnaire.assessment={adHoc:true};
  c.guardDrawerDiscard=async()=>change!=='dirty';
  c.vscode.window.showWarningMessage=async()=>{
   if(change==='link')c.flagsList=[{...h.flag,fields:{'mv-case-id':'case'}}];
   if(change==='form')c.interactiveQuestionnaire.assessment={adHoc:true};
   return change==='cancel'?undefined:'Switch case';
  };
  await h.open();
  expect(h.shows).toEqual([]);
  expect(c.flagActionView).toBeUndefined();
  expect(c.reviewer.id).toBe('case');
 }
});
it('selects the one listed case reaching the clicked terminal, keeps source in sync and preserves the tree viewport',()=>{
 const h=terminalHost(['next','missing']);
 h.click();
 expect(h.calls).toEqual(['next']);
 expect(h.c.state.selection).toMatchObject({caseId:'next',routeId:'route'});
 expect(h.sourceMessages.at(-1).scrollTo).toBe('next');
 h.ack();
 expect(h.messages.filter(m=>m.type==='unpinnedTreeFocus').at(-1)).toMatchObject({reveal:false,answer:'next'});
});
it('offers exact review titles once per case, keeps repeated occurrences and ignores unrelated or incomplete routes',async()=>{
 const h=terminalHost(['case','next','missing']),{c}=h,route=c.routesForCase('case')[0];
 c.routesForCase=id=>id==='next'?[{...route,nodeKeys:['root','left','terminal']},
  {...route,terminalId:'another',nodeKeys:['root','right','terminal']}]:id==='case'?[route]:[
  {...route,nodeKeys:['root','elsewhere']},{...route,gaps:['gap']},{...route,terminalKind:'paused'}];
 h.click();await h.settled();
 expect(h.calls[0].map(i=>i.label)).toEqual(['Saved case','Saved next']);
 expect(h.calls.slice(1)).toEqual(['next']);
 expect(c.state.selection.caseId).toBe('next');
 expect(c.inspectedRoutes('next')).toHaveLength(2);
 expect(h.messages.some(m=>m.scrollTo)).toBe(false);
 expect(h.sourceMessages.at(-1).scrollTo).toBe('next');
 expect(c.scrollSuppressPane).toBeUndefined();
});
it('marks just the linked Bleph margin example among the four cases at the same Met terminal',async()=>{
 const demo=new URL('../../../examples/bleph-medical-validation/',import.meta.url);
 const selected=resolveCelSuite(fileURLToPath(demo),'regression');
 const cm=buildSuiteExecutionModel(projectCaseList(selected.suite,'default'));
 const scenarioByCaseId=new Map(cm.scenarios.scenarios.map(sv=>[cm.caseIdByName[caseViewKey(sv.case)],sv]));
 const flag=JSON.parse(readFileSync(new URL('src/medical-validation/flags/mv-ptosis-demo.json',demo),'utf8'));
 const {c,view}=terminalHost([...scenarioByCaseId.keys()],[flag]);
 Object.assign(c,{executionRoutes,treeTraversal,resolveThisNode,scenarioByCaseId,crlStructure:cm.crlStructure,
  runtimeRefIndex:buildRuntimeRefIndex(cm.crlStructure),crlMaps:undefined,routeCacheVersion:-1,routeCache:new Map(),traversalCache:undefined});
 vm.runInContext(transformSync(['routesForCase','whenKeyResolver','treeTraversalEntries'].map(body).join('\n'),
  {loader:'ts',target:'es2022'}).code,c);
 const key=c.routesForCase('ptosis-mrd-met')[0].nodeKeys.at(-1);
 let offered,options;
 c.vscode.window.showQuickPick=async (rows,opts)=>{offered=rows;options=opts;};
 await c.chooseTerminalCase(view,key);
 expect(offered).toHaveLength(4);
 expect(options.matchOnDescription).toBe(true);
 expect(offered.filter(row=>row.iconPath).map(row=>[row.label,row.description,pickerMarks(row)]))
  .toEqual([['Saved ptosis-mrd-met','Flagged (1)',1]]);
});
const pickerFlag=(id,linked,status='open')=>({id,status,category:'validation',anchor:{scope:'concept',library:'L',name:'A'},
 fields:linked?{'mv-case-id':linked}:{}});
it('uses only Case Reviewer links when five cases share a terminal and a flagged question',async()=>{
 const h=terminalHost(['case','next','third','fourth','fifth'],[
  pickerFlag('shared'),pickerFlag('closed',undefined,'approved'),pickerFlag('linked','next')]);
 h.click();await h.settled();
 expect(h.calls[0].map(pickerMarks)).toEqual([0,1,0,0,0]);
 expect(h.calls[0].map(pickerMarks)).toEqual(h.c.reviewer.cases.map(row=>row.flags.length));
});
it('counts every linked flag on the same question, including closed flags and duplicate case names',async()=>{
 const h=terminalHost(['case','next','empty'],[
  pickerFlag('a','case'),pickerFlag('b','case','approved'),pickerFlag('c','case','resolved'),pickerFlag('d','next','fixed')]),{c}=h;
 c.reviewer.cases[0].title=c.reviewer.cases[1].title='Duplicate';
 h.click();await h.settled();
 expect(h.calls[0].map(item=>[item.label,item.description,pickerMarks(item)])).toEqual([
  ['Duplicate','case · Flagged (3)',3],['Duplicate','next · Flagged (1)',1],['Saved empty',undefined,0]]);
 expect(h.calls.slice(1)).toEqual(['next']);
});
it('keeps a searchable text count when many flags share the small picker icon',async()=>{
 const h=terminalHost(['case','next'],Array.from({length:8},(_,i)=>pickerFlag(String(i),'case')));
 h.click();await h.settled();
 expect(h.calls[0][0]).toMatchObject({label:'Saved case',description:'Flagged (8)'});
 expect(pickerMarks(h.calls[0][0])).toBe(8);
});
it('does not select an unrelated example, or replace work after a cancelled or superseded prompt',async()=>{
 const h=terminalHost(['missing']),{c}=h,before=c.state.selection;
 c.treeFocusPaint=()=>({key:'terminal'});
 h.click();expect(h.calls).toEqual(['empty']);
 c.reviewer.cases=[{id:'next',title:'Next',flags:[]}];
 c.interactiveQuestionnaire.assessment={adHoc:true};
 h.click();await h.settled();
 expect(h.calls).toEqual(['empty','confirm']);
 c.vscode.window.showWarningMessage=async()=> 'Switch case';
 h.click();c.interactiveQuestionnaire.assessment={adHoc:true};await h.settled();
 c.reviewer.cases.push({id:'case',title:'Next',flags:[]});
 c.vscode.window.showQuickPick=async items=>{expect(items.map(i=>i.description)).toEqual(['next','case']);};
 h.click();await h.settled();
 c.vscode.window.showQuickPick=async items=>items[0];
 h.click();h.view.gen++;await h.settled();
 expect(c.state.selection).toBe(before);expect(c.reviewer.id).toBeUndefined();
 h.click();await h.settled();
 expect(c.reviewer.id).toBe('next');
});
it('switching reviewer rows while expanding waits for the latest render and reveals the exact case once',()=>{
 const h=reviewNavigationHost();
 h.select('case');expect(h.view.acked).toBe(false);
 const token=h.c.unpinnedFocus.token;
 h.select('next');expect(h.c.unpinnedFocus.token).not.toBe(token);
 expect(h.sourceMessages.map(m=>m.scrollTo)).toEqual(['case','next']);
 expect(h.sourceMessages.at(-1).segmentIds).toEqual(['next','deep','shared']);
 expect(h.messages.some(m=>m.reveal)).toBe(false);
 h.ack(h.view.gen-1);expect(h.view.acked).toBe(false);
 h.ack();
 expect(h.messages.filter(m=>m.reveal)).toMatchObject([{key:'terminal',answer:'next',token:h.c.unpinnedFocus.token}]);
 expect(h.messages.some(m=>m.scrollTo==='render-root')).toBe(false);
 h.c.unitsForCase=()=>[];h.select('case');
 expect(h.sourceMessages.at(-1).scrollTo).toBe('deep');
 h.select('missing');
 expect(h.c.unpinnedFocus).toBeUndefined();expect(h.sourceMessages.at(-1).type).toBe('clearHighlight');
 expect(h.messages.at(-1).type).toBe('clearHighlight');
});
it('several terminals keep the whole case selected without inventing a terminal focus',()=>{
 const h=reviewNavigationHost(),route=h.c.routesForCase('case')[0];
 h.view.anchors.fork={scrollTo:'fork',segmentIds:['fork']};
 h.c.routesForCase=()=>[{...route,nodeKeys:['root','fork','terminal']},{...route,terminalId:'second',nodeKeys:['root','fork','alternative']}];
 h.select('case');
 expect(h.c.state.selection.caseId).toBe('case');
 expect(h.c.state.selection.routeId).toBeUndefined();
 expect(h.c.unpinnedFocus).toBeUndefined();
 expect(h.sourceMessages.at(-1).scrollTo).toBe('case');
 expect(h.messages.at(-1).scrollTo).toBe('fork');
});

it('terminal expansion retains its tree-local no-scroll intent after delayed render acknowledgement',()=>{
 const h=delayedNavigationHost();h.c.selectTreeTraversal();expect(h.view.acked).toBe(false);expect(h.c.scrollSuppressPane).toBeUndefined();
 const target=h.flush();expect(target.preserveViewport).toBe(true);expect(h.messages.at(-1).scrollTo).toBeUndefined();expect(h.failedOrigins).toEqual(['tree']);
});
it('same-policy sidecar refresh replays selection without root navigation while fresh navigation can still scroll',()=>{
 const h=delayedNavigationHost();h.refresh();const target=h.flush();expect(target.preserveViewport).toBe(true);expect(h.messages.at(-1).scrollTo).toBeUndefined();expect(h.failedOrigins).toEqual(['tree']);
 expect(h.c.state.selection.routeId).toBeUndefined();
 h.c.dispatch({type:'select',selection:{primary:'cel',caseId:'case'}});expect(h.messages.at(-1).scrollTo).toBe('render-root');
 const fresh=delayedNavigationHost();fresh.refresh(false);fresh.flush();expect(fresh.messages.at(-1).scrollTo).toBe('render-root');
});
it('unchanged-structure refresh preserves Show and Hide choices through actual rebuild state resets and ACK',()=>{
 const h=delayedNavigationHost();
 const node=(nodeKey,kind,children=[],extra={})=>({nodeKey,nodeId:nodeKey,lib:'L',decision:'D',kind,label:nodeKey,refKeys:[],location:{},children,...extra});
 const terminal=key=>node(key,'action',[],{refKeys:['activity'],actionKind:'recommend-activity'});
 h.c.crlStructure=[{nodeKey:'D',lib:'L',decision:'D',location:{},children:[node('u','when',[terminal('met')],{uncertaintyGuard:{passWhen:true},refKeys:['guard']}),node('otherwise','otherwise',[terminal('unmet')])]}];
 Object.assign(h.c,{uncertaintyGuardCandidates,uncertaintyGuardExpanded,projectFlowStructure,
  reduce:(state,action)=>({...reduce(state,action),effects:[{pane:'tree',target:{kind:'crlNode',id:'u'}}]})});
 h.view.anchors.u={scrollTo:'guard-anchor',segmentIds:['guard-anchor']};
 expect(uncertaintyGuardCandidates(projectFlowStructure(h.c.crlStructure)).size).toBe(1);
 h.c.expandedUncertaintyGuards.add('u');h.c.forcedUncertaintyGuards.set('u','case');
 h.refresh();const first=h.flush();
 expect(first.expandUncertainty).toBe(false);expect(first.preserveViewport).toBe(true);
 expect(h.c.expandedUncertaintyGuards.has('u')).toBe(true);expect(h.c.forcedUncertaintyGuards.size).toBe(0);
 expect(h.messages.at(-1).segmentIds).toContain('guard-anchor');expect(h.messages.at(-1).scrollTo).toBeUndefined();
 h.c.expandedUncertaintyGuards.delete('u');h.c.collapsedUncertaintyGuards.add('u');h.refresh();h.flush();
 expect(h.c.expandedUncertaintyGuards.has('u')).toBe(false);expect(h.c.collapsedUncertaintyGuards.has('u')).toBe(true);
 h.c.applyReveal({pane:'tree',target:{kind:'crlNode',id:'u'}});h.flush();
 expect(h.c.expandedUncertaintyGuards.has('u')).toBe(true);expect(h.c.collapsedUncertaintyGuards.has('u')).toBe(false);
 h.refresh();h.flush();expect(h.c.expandedUncertaintyGuards.has('u')).toBe(true);expect(h.messages.at(-1).scrollTo).toBeUndefined();
 const changed=structuredClone(h.c.crlStructure);changed[0].children[0].uncertaintyGuard.passWhen=false;
 h.refresh(true,changed);h.flush();expect(h.c.expandedUncertaintyGuards.size).toBe(0);expect(h.c.collapsedUncertaintyGuards.size).toBe(0);
 h.c.expandedUncertaintyGuards.add('u');h.refresh(false);expect(h.c.expandedUncertaintyGuards.size).toBe(0);
 h.flush();expect(h.c.expandedUncertaintyGuards.has('u')).toBe(true);expect(h.view.acked).toBe(false);
 h.flush();expect(h.messages.at(-1).scrollTo).toBe('guard-anchor');
});
it('overlapping preserving refreshes reject stale ACK while the latest reveal retains disclosure and pan',()=>{
 const h=delayedNavigationHost();h.c.expandedUncertaintyGuards.add('u');
 h.refresh();const staleGen=h.view.gen,staleIndex=h.c.indexVersion;
 h.refresh();expect(h.c.coord.ready('tree',staleGen,staleIndex)).toBeUndefined();
 const target=h.flush();expect(target.preserveViewport).toBe(true);expect(h.c.expandedUncertaintyGuards.has('u')).toBe(true);expect(h.messages.at(-1).scrollTo).toBeUndefined();
});
it('passive tree preservation leaves observable CRL and source reveal scrolling unchanged',()=>{
 const h=delayedNavigationHost();
 h.c.unitsForRow=()=>['u'];
 for(const pane of ['crl','source']){
  const v={...h.view,gen:h.c.coord.startRender(pane),acked:false,anchors:{u:{scrollTo:'other-pane-anchor',segmentIds:['other-pane-anchor']}}};h.c.views.set(pane,v);h.c.scrollSuppressPane='tree';
  h.c.applyReveal({pane,target:{kind:'crlNode',id:'u'}},true);
  const target=h.c.coord.ready(pane,v.gen,1);expect(target.preserveViewport).toBe(false);h.c.postReveal(pane,target);expect(h.messages.at(-1).scrollTo).toBe('other-pane-anchor');
 }
});
it('actual replay preserves the viewport through immediate and queued coordinator delivery; direct reveals still navigate',()=>{
 const calls=[],view={gen:1,indexVersion:1,acked:true},coord=new PaneRevealCoordinator();coord.setPaneCapability('tree','renderable');coord.startRender('tree');coord.ready('tree',1,1);
 const c=vm.createContext({coord,indexVersion:1,views:new Map([['tree',view]]),crlMaps:{},mode:'medical-validation',scrollSuppressPane:undefined,disclosureFocus:undefined,conceptNodesForRow:()=>[],highlightRows:(v,keys,preserve)=>calls.push(preserve)});
 vm.runInContext(transformSync(body('postReveal')+'\n'+body('applyReveal'),{loader:'ts',target:'es2022'}).code,c);
 c.applyReveal({pane:'tree',target:{kind:'crlNode',id:'root'}},true);expect(calls).toEqual([true]);
 view.acked=false;coord.startRender('tree');c.applyReveal({pane:'tree',target:{kind:'crlNode',id:'root'}},true);const pending=coord.ready('tree',2,1);expect(pending.preserveViewport).toBe(true);c.postReveal('tree',pending);expect(calls).toEqual([true,true]);
 c.postReveal('tree',{kind:'crlNode',id:'question'});expect(calls.at(-1)).toBe(false);
});
it('actual dispatch also suppresses failed-criteria scrolling on passive replay and restores its caller origin',()=>{
 const seen=[],state={},c=vm.createContext({state,selectingTreeFocus:false,scrollSuppressPane:'source',mode:'medical-validation',views:new Map(),clearTreeFocus(){},focusedCaseId:()=>undefined,reduce:()=>({state,effects:[]}),onNav:{fire(){}},reflectSelectionToTree(){},driveFailedCriteriaPeek:()=>seen.push(c.scrollSuppressPane),driveDiverters(){},driveLeafMarks(){},syncQuestionnaireDefaults(){},shouldRerenderQuestionnaire:()=>false});
 vm.runInContext(transformSync(body('dispatch'),{loader:'ts',target:'es2022'}).code,c);
 c.dispatch({type:'select'},true);expect(seen).toEqual(['tree']);expect(c.scrollSuppressPane).toBe('source');
 c.dispatch({type:'select'},false);expect(seen).toEqual(['tree','source']);expect(c.scrollSuppressPane).toBe('source');
});
it('actual pin toggle keeps keyboard focus but does not request automatic centering',()=>{
 const line=raw.split('\n').find(l=>l.includes('const toggleFlowPin=k=>')),code=line.slice(line.indexOf('const toggleFlowPin='),line.lastIndexOf('`')),calls=[];
 const c=vm.createContext({gen:1,options:{},v:{postMessage:m=>calls.push(m)},pinFocusVersion:0,pendingPinFocus:'',pinnedFlowKey:'root',pinnedRouteKeys:[],routeCardUi:{reset(){}},applyFlowPin(){},applyZoom(){},focusPinLeaf:(key,reveal)=>calls.push({key,reveal})});
 vm.runInContext(code+';toggleFlowPin("root");',c);expect(calls).toContainEqual({key:'root',reveal:false});
});
const html=(head='',scripts='')=>`<!doctype html><html><head>${head}</head><body><div id="fcChrome"></div><div id="root"></div><div id="flagDrawer"></div>${scripts}<script>window.sent=[];window.acquireVsCodeApi=()=>({postMessage:m=>sent.push(m)});${COCKPIT_WEBVIEW_SCRIPT.replace(/<\/script/gi,'<\\/script')}</script></body></html>`;
it.skipIf(!browserExecutable)('tree groups start dashed and toggle on and off even with a focused case',async()=>{
 const browser=await browserFixture(html('<style>'+FLOW_STYLE+'</style>'));
 try{
  const send=m=>browser.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(m)}}))`);
  const flow='<svg class="flow-svg" width="300" height="100"><path class="flow-def-edge" data-flow-from="a" data-flow-to="q" d="M10,10L90,70"/><g class="flow-logic-label" data-flow-key="a" data-flow-logic="a" data-flow-logic-kind="all" role="button" tabindex="0"><text>ALL OF</text></g></svg>';
  const render={type:'render',gen:4,indexVersion:1,mode:'medical-validation',html:flow};
  const click=()=>browser.evaluate("document.querySelector('text').dispatchEvent(new MouseEvent('click',{bubbles:true}))");
  const read=()=>browser.evaluate("[document.querySelector('[data-flow-logic]').getAttribute('aria-pressed'),document.querySelectorAll('.flow-group-halo').length]");
  await send(render);await click();
  expect(await browser.evaluate("sent.some(m=>m.type==='toggleLogicGroup')")).toBe(false);
  expect(await read()).toEqual(['true',1]);
  await send({...render,gen:5});expect(await read()).toEqual(['true',1]);
  await click();
  expect(await read()).toEqual(['false',0]);
  const focus=result=>send({type:'unpinnedTreeFocus',gen:5,key:'q',token:'selected',nodeKeys:['q'],operands:[],conditions:[],
   groupKeys:['a'],groupOutcomes:[{key:'a',result}]});
  const paint=()=>browser.evaluate(`(()=>{
   const edge=document.querySelector('.flow-def-edge'),halo=document.querySelector('.flow-group-halo');
   return [getComputedStyle(edge).strokeDasharray!=='none',halo?.classList[1]??null,!!halo&&getComputedStyle(halo).filter!=='none'];
  })()`);
  const snapshot=async()=>{
   await send({type:'requestSnapshot',token:'copy'});
   return browser.evaluate(`(()=>{
    const copy=new DOMParser().parseFromString(sent.findLast(m=>m.type==='snapshotDom').html,'text/html');
    return [!!copy.querySelector('.flow-group-solid'),copy.querySelector('.flow-group-halo')?.classList[1]??null];
   })()`);
  };
  await focus('true');
  expect(await paint()).toEqual([true,null,false]);
  await click();
  expect(await read()).toEqual(['true',1]);
  expect(await paint()).toEqual([false,'flow-condition-true',true]);
  expect(await snapshot()).toEqual([true,'flow-group-orange']);
  expect(await paint()).toEqual([false,'flow-condition-true',true]);
  await focus('false');
  expect(await paint()).toEqual([false,'flow-condition-false',true]);
  await click();
  expect(await read()).toEqual(['false',0]);
  expect(await snapshot()).toEqual([false,null]);
  expect(await paint()).toEqual([true,null,false]);
  const key=k=>browser.evaluate(`document.querySelector('[data-flow-logic]').dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(k)},bubbles:true,cancelable:true}))`);
  await key('Enter');
  expect(await paint()).toEqual([false,'flow-condition-false',true]);
  await key(' ');
  expect(await paint()).toEqual([true,null,false]);
 }finally{await browser.close();}
},30000);
it.skipIf(!browserExecutable)('tree focus glows on the hollow ring and leaves the verdict behind the label untouched',async()=>{
 const browser=await browserFixture(html('<style>'+FLOW_STYLE+UNPINNED_TREE_FOCUS_STYLE+'</style>'));
 try{
  const send=m=>browser.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(m)}}))`);
  const row=(key,classes)=>`<g data-flow-key="${key}" class="${classes}"><rect width="130" height="32"/><g class="flow-ring"><rect width="134" height="36"/></g></g>`;
  await send({type:'render',gen:4,indexVersion:1,mode:'medical-validation',
   html:`<svg class="flow-svg">${row('q','flow-row flow-leaf review-pass')}${row('inputs','flow-outline flow-input-row')}</svg>`});
  const focus=key=>send({type:'unpinnedTreeFocus',gen:4,key,token:key,nodeKeys:['q','inputs'],operands:[],conditions:[]});
  const read=key=>browser.evaluate(`(()=>{
   const n=document.querySelector('[data-flow-key="${key}"]'),body=getComputedStyle(n.querySelector(':scope>rect'));
   const ring=n.querySelector('.flow-ring>rect'),style=getComputedStyle(ring);
   return [body.filter,body.fillOpacity,style.fill,ring.getBoundingClientRect().width>0,style.filter];
  })()`);
  await focus('q');
  expect(await read('q')).toEqual(['none','0.2','none',true,expect.stringContaining('drop-shadow')]);
  await focus('inputs');
  expect(await read('q')).toEqual(['none','0.2','none',true,'none']);
  expect((await read('inputs'))[4]).toContain('drop-shadow');
 }finally{await browser.close();}
},30000);
it.skipIf(!browserExecutable)('Case Reviewer brings the exact terminal into view once, without resetting a subsequent pan',async()=>{
 const h=reviewNavigationHost(),browser=await browserFixture(html());
 try{
  const send=m=>browser.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(m)}}))`);
  const flow='<svg class="flow-svg" width="4000" height="3000" viewBox="0 0 4000 3000"><g id="render-root" class="flow-row" data-flow-key="root"><rect x="0" y="0" width="100" height="40"/></g><g id="render-terminal" class="flow-row" data-flow-key="terminal"><rect x="3000" y="2000" width="100" height="40"/></g></svg>';
  h.select('case');h.select('next');
  await send({type:'render',gen:h.view.gen,indexVersion:1,mode:'medical-validation',viewportKey:'policy',html:flow});
  h.ack();
  for(const m of h.messages)await send(m);
  expect(await browser.evaluate(`document.querySelector('.tree-focus-selected').id`)).toBe('render-terminal');
  expect(await browser.evaluate(`(() => {const r=document.getElementById('render-terminal').getBoundingClientRect();
   return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight;})()`)).toBe(true);
  await browser.evaluate('window.scrollTo(130,240)');
  h.c.postTreeFocus();await send(h.messages.at(-1));
  expect(await browser.evaluate('[scrollX,scrollY]')).toEqual([130,240]);
  await browser.evaluate(`document.getElementById('render-terminal').innerHTML='<rect x="3000" y="2000" width="348" height="80"/><text data-flow-label="Met" x="3174" y="2040" text-anchor="middle">Met</text>'`);
  await send({type:'flagDrawer',html:'<aside class="flag-drawer" style="position:fixed;left:126px;right:0;top:0;bottom:0">Flag</aside>'});
  h.select('next');await send(h.messages.findLast(m=>m.type==='unpinnedTreeFocus'));
  expect(await browser.evaluate(`(() => {const r=document.querySelector('#render-terminal text').getBoundingClientRect();
   return r.width>0 && r.left>=0 && r.right<=126;})()`)).toBe(true);
 }finally{await browser.close();}
},30000);
for(const action of ['terminal expansion','same-policy refresh'])it.skipIf(!browserExecutable)(`${action} preserves real browser pan through render, ACK and queued host highlight`,async()=>{
 const browser=await browserFixture(html()),h=delayedNavigationHost();
 try{
  const send=m=>browser.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(m)}}))`);
  const flow='<svg class="flow-svg" width="4000" height="3000" viewBox="0 0 4000 3000"><g id="render-root" class="flow-row" data-flow-key="root"><rect x="0" y="0" width="100" height="40"/></g><g id="render-terminal" class="flow-row" data-flow-key="terminal"><rect x="3000" y="2000" width="100" height="40"/></g></svg>';
  await send({type:'render',gen:1,indexVersion:1,mode:'medical-validation',viewportKey:'policy',html:flow});
  await browser.evaluate('window.scrollTo(350,400);window.savedPan=[scrollX,scrollY]');expect(await browser.evaluate('savedPan[0]>0&&savedPan[1]>0')).toBe(true);
  if(action==='terminal expansion')h.c.selectTreeTraversal();else h.refresh();
  await send({type:'render',gen:h.view.gen,indexVersion:h.c.indexVersion,mode:'medical-validation',viewportKey:'policy',html:flow});
  h.flush();for(const message of h.messages)await send(message);
  await browser.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  expect(await browser.evaluate('[scrollX,scrollY]')).toEqual(await browser.evaluate('savedPan'));
  await send({type:'highlight',gen:h.view.gen,segmentIds:['render-root'],scrollTo:'render-root'});
  expect(await browser.evaluate('[scrollX,scrollY]')).not.toEqual(await browser.evaluate('savedPan'));
 }finally{await browser.close();}
},30000);
it.skipIf(!browserExecutable)('a flag on a shared question scrolls to the specific target with the drawer open',async()=>{
 const browser=await browserFixture(html('<style>'+FLOW_STYLE+'.flag-drawer{position:fixed;right:0;top:0;width:230px;height:100vh}</style>'));
 try{
  const send=m=>browser.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(m)}}))`);
  const flow='<svg class="flow-svg" width="4000" height="3000" viewBox="0 0 4000 3000"><g id="first" class="flow-row"><rect x="20" y="20" width="100" height="40"/></g><g id="second" class="flow-row"><rect x="3000" y="2000" width="100" height="40"/></g></svg>';
  await send({type:'render',gen:1,indexVersion:1,mode:'medical-validation',viewportKey:'policy',html:flow});
  await send({type:'flagDrawer',html:'<aside class="flag-drawer">Flag details</aside>'});
  await send({type:'flagHl',gen:1,gids:['first','second'],preferred:'second',reveal:true});
  expect(await browser.evaluate(`(() => {const r=document.getElementById('second').getBoundingClientRect();
   return r.left>=0 && r.right<=document.querySelector('.flag-drawer').getBoundingClientRect().left && r.top>=0 && r.bottom<=innerHeight;})()`)).toBe(true);
  expect(await browser.evaluate("document.querySelectorAll('.flag-current').length")).toBe(2);
  await browser.evaluate('window.scrollTo(110,210)');
  await send({type:'flagHl',gen:1,gids:['first','second']});
  expect(await browser.evaluate('[scrollX,scrollY]')).toEqual([110,210]);
  await send({type:'flagHl',gen:1,gids:['second'],reveal:true,revealOnly:true});
  expect(await browser.evaluate('scrollX>110 && scrollY>210')).toBe(true);
  expect(await browser.evaluate("document.querySelectorAll('.flag-current').length")).toBe(0);
  await browser.evaluate('window.scrollTo(0,0)');
  await send({type:'flagHl',gen:1,gids:[],preferred:'second',reveal:true});
  expect(await browser.evaluate("scrollX>110 && scrollY>210 && !document.querySelector('.flag-current')")).toBe(true);
  await send({type:'flagHl',gen:1,gids:[],reveal:true});
  expect(await browser.evaluate("document.querySelectorAll('.flag-current').length")).toBe(0);
  expect(await browser.evaluate("document.querySelector('.flag-drawer').textContent")).toBe('Flag details');
 }finally{await browser.close();}
},30000);
// REFACTOR:grounded: presence and focus have distinct colors on the original question control.
it.skipIf(!browserExecutable)('a late question gets a glowing flag and a single reveal without disturbing answers',async()=>{
 const browser=await browserFixture(`<!doctype html><style>${LFORMS_REVIEW_STYLE}</style>
 <div id="mount" style="padding:1800px 0"></div><script>
 window.q={linkId:'a',flags:{open:1,elsewhere:0,target:'click1'}};
 window.update=()=>mount.dispatchEvent(new Event('crl-review-state'));
 window.actions=[];
 window.scrollState={};
 window.install=()=>(${installLformsReviewControls.toString()})(mount,()=>[q],(action,id)=>actions.push([action,id]),()=>true,undefined,undefined,scrollState);
 window.dispose=install();
 </script>`);
 try{
  const run=s=>browser.evaluate(s);
  await run(`mount.innerHTML='<lhc-item id="item-a/1"><lhc-item-question><label id="label-a/1">Prompt</label><input value="answer"></lhc-item-question></lhc-item>';`);
  await browser.until(()=>run("!!mount.querySelector('[data-flag-target]')"),'mounted flag target');
  await run(`window.flag=mount.querySelector('[data-question-review=flag]');window.heading=mount.querySelector('lhc-item-question');`);
  expect(await run('scrollY>0 && heading.getBoundingClientRect().bottom<=innerHeight')).toBe(true);
  expect(await run('getComputedStyle(heading).backgroundColor')).toBe('rgba(0, 0, 0, 0)');
  const colors=()=>run(`(()=>{
   const svg=getComputedStyle(flag.querySelector('svg')),path=getComputedStyle(flag.querySelector('path'));
   return [path.fill,path.stroke,svg.backgroundColor,svg.borderRadius,svg.boxShadow!=='none'];
  })()`);
  expect(await colors()).toEqual(['rgb(0, 0, 0)','rgb(0, 0, 0)','rgb(255, 215, 0)','50%',true]);
  expect(await run("flag.getAttribute('aria-label')")).toContain('1 open');
  await run("scrollTo(0,0); update();flag.click();");
  expect(await run('[scrollY,actions.at(-1)]')).toEqual([0,['flag','a']]);
  await run("dispose();dispose=install();flag=mount.querySelector('[data-question-review=flag]')");
  expect(await run("scrollY")).toBe(0);
  await run("q.flags.target='click2';update()");
  expect(await run("scrollY>0")).toBe(true);
  await run("delete q.flags;update()");
  expect(await run("[flag.hasAttribute('data-flag-state'),!!mount.querySelector('[data-flag-target]'),flag.getAttribute('aria-pressed')]")).toEqual([false,false,'false']);
  expect((await colors())[0]).toBe('none');
  const yellow=['rgb(241, 204, 0)','rgb(241, 204, 0)','rgba(0, 0, 0, 0)','0px',false];
  await run("q.flags={open:1,elsewhere:0};update()");
  expect(await colors()).toEqual(yellow);
  await run("q.flags={open:0,elsewhere:1};update()");
  expect(await colors()).toEqual(yellow);
  expect(await run("flag.title")).toContain('other cases');
  await run("delete q.flags;update();flag.click()");
  expect(await run("[getComputedStyle(flag.querySelector('path')).fill,flag.title,actions.length,mount.querySelector('input').value]"))
   .toEqual(['none','Manage question flags',2,'answer']);
 }finally{await browser.close();}
},30000);
it.skipIf(!browserExecutable)('toolbar removal matches complete slash-containing linkIds',async()=>{
 const browser=await browserFixture(`<!doctype html><div id="mount"><lhc-item id="item-a/1"><lhc-item-question><label id="label-a/1">A</label></lhc-item-question></lhc-item><lhc-item id="item-a/b/1"><lhc-item-question><label id="label-a/b/1">B</label></lhc-item-question></lhc-item></div><script>window.questions=[{linkId:'a'},{linkId:'a/b'}];window.actions=[];(${installLformsReviewControls.toString()})(document.getElementById('mount'),questions,(action,linkId)=>actions.push({action,linkId}),()=>true);</script>`);
 try{
  expect(await browser.evaluate(`document.querySelectorAll('[data-question-review]').length`)).toBe(6);
  await browser.evaluate(`questions.splice(1);document.getElementById('mount').dispatchEvent(new Event('crl-review-state'));`);
  expect(await browser.evaluate(`document.getElementById('item-a/1').querySelectorAll('button').length`)).toBe(3);
  expect(await browser.evaluate(`document.getElementById('item-a/b/1').querySelectorAll('button').length`)).toBe(0);
  await browser.evaluate(`document.getElementById('item-a/b/1').id='item-a/1/1';document.getElementById('label-a/b/1').id='label-a/1/1';questions.push({linkId:'a/1'});document.getElementById('mount').dispatchEvent(new Event('crl-review-state'));`);
  expect(await browser.evaluate(`document.getElementById('item-a/1/1').querySelectorAll('button').length`)).toBe(3);
  await browser.evaluate(`questions.splice(1);document.getElementById('mount').dispatchEvent(new Event('crl-review-state'));`);
  expect(await browser.evaluate(`document.getElementById('item-a/1/1').querySelectorAll('button').length`)).toBe(0);
  await browser.evaluate(`window.reused=document.getElementById('item-a/1');reused.id='item-first/1';document.getElementById('label-a/1').id='label-first/1';questions.splice(0,questions.length,{linkId:'first'},{linkId:'second'});document.getElementById('mount').dispatchEvent(new Event('crl-review-state'));`);
  await browser.evaluate(`reused.id='item-second/1';document.getElementById('label-first/1').id='label-second/1';`);
  await browser.until(()=>browser.evaluate(`reused.querySelectorAll('button').length===3`),'reused question controls');
  await browser.evaluate(`reused.querySelector('[data-question-review="flag"]').click()`);expect(await browser.evaluate(`actions.at(-1)`)).toEqual({action:'flag',linkId:'second'});
  await browser.evaluate(`const repeated=reused.cloneNode(true);repeated.id='item-second/2';repeated.querySelector('label').id='label-second/2';repeated.querySelector('.crl-question-review-tools').remove();document.getElementById('mount').append(repeated);`);
  await browser.until(()=>browser.evaluate(`document.querySelectorAll('[data-question-review]').length===0`),'ambiguous repeated question disables all tools');
 }finally{await browser.close();}
},30000);
it.skipIf(!browserExecutable)('tree pan is restored after retained criterion descriptions expand the new layout',async()=>{
 const browser=await browserFixture(html());
 try{
  const send=m=>browser.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(m)}}))`);
  const flow='<svg class="flow-svg" width="4000" height="3000" viewBox="0 0 4000 3000"><g data-flow-criterion="c"><g class="flow-criterion-info" data-criterion-info="occ"><rect x="10" y="10" width="20" height="20"/></g></g></svg><details class="flow-criterion-descriptions" hidden><summary>Descriptions</summary><div class="flow-criterion-description" data-criterion-description="c" style="height:2500px">Criterion</div></details>';
  await send({type:'render',gen:1,indexVersion:1,mode:'medical-validation',viewportKey:'policy',html:flow});
  await browser.evaluate(`document.querySelector('[data-criterion-info]').dispatchEvent(new MouseEvent('click',{bubbles:true}));window.scrollTo(350,1200);window.beforeDescriptionPan=[scrollX,scrollY];`);
  expect(await browser.evaluate(`document.querySelector('.flow-criterion-descriptions').open&&scrollY===1200`)).toBe(true);
  await send({type:'render',gen:2,indexVersion:1,mode:'medical-validation',viewportKey:'policy',preserveViewport:true,html:flow.replace('height="3000"','height="100"')});
  expect(await browser.evaluate(`[scrollX,scrollY]`)).toEqual(await browser.evaluate('beforeDescriptionPan'));
 }finally{await browser.close();}
},30000);

it.skipIf(!browserExecutable)('actual tree runtime retains pan across index/redraw and deliberate Focus cancels on manual interaction or a newer Focus',async()=>{
 const browser=await browserFixture(html());
 try{
  const send=m=>browser.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(m)}}))`);
  const flow='<svg class="flow-svg" width="4000" height="3000" viewBox="0 0 4000 3000"><g class="flow-row" data-flow-key="root"><rect x="0" y="0" width="100" height="40"/></g><g class="flow-row" data-flow-key="a"><rect x="3000" y="2000" width="100" height="40"/></g><g class="flow-row" data-flow-key="b"><rect x="2800" y="1800" width="100" height="40"/></g></svg>';
  await send({type:'render',gen:1,indexVersion:1,mode:'medical-validation',viewportKey:'policy',html:flow});
  await browser.evaluate(`window.scrollTo(350,400);window.panBefore=[scrollX,scrollY];`);expect(await browser.evaluate('panBefore[0]>0&&panBefore[1]>0')).toBe(true);
  await send({type:'render',gen:2,indexVersion:2,mode:'medical-validation',viewportKey:'policy',html:flow});expect(await browser.evaluate('[scrollX,scrollY]')).toEqual(await browser.evaluate('panBefore'));
  await browser.evaluate(`window.reveals=[];Element.prototype.scrollIntoView=function(){reveals.push(this.dataset.flowKey)};window.dispatchEvent(new MessageEvent('message',{data:{type:'armQuestionFocus',gen:2,key:'a',token:'cancel'}}));document.dispatchEvent(new WheelEvent('wheel',{bubbles:true}));window.dispatchEvent(new MessageEvent('message',{data:{type:'focusQuestionNode',gen:2,key:'a',token:'cancel'}}));`);
  await browser.evaluate(`new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);expect(await browser.evaluate('reveals')).toEqual([]);
  expect(await browser.evaluate(`sent.some(m=>m.type==='questionFocusResult'&&m.token==='cancel'&&m.status==='cancelled'&&m.reason==='intent')`)).toBe(true);
  await send({type:'focusQuestionNode',gen:2,key:'a',token:'cancel'});expect(await browser.evaluate('reveals')).toEqual([]);
  await send({type:'armQuestionFocus',gen:2,key:'a',token:'other-row'});await browser.evaluate(`const other=document.createElement('button');other.textContent='Another row control';document.body.append(other);other.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));other.remove();`);
  await send({type:'focusQuestionNode',gen:2,key:'a',token:'other-row'});expect(await browser.evaluate(`sent.some(m=>m.type==='questionFocusResult'&&m.token==='other-row'&&m.status==='cancelled')&&reveals.length===0`)).toBe(true);
  await browser.evaluate(`for(const key of ['a','b'])for(const type of ['armQuestionFocus','focusQuestionNode'])window.dispatchEvent(new MessageEvent('message',{data:{type,gen:2,key,token:key}}));`);
  await browser.until(()=>browser.evaluate('reveals.length===1'),'latest question focus');expect(await browser.evaluate('reveals')).toEqual(['b']);expect(await browser.evaluate('document.activeElement.dataset.flowKey')).toBe('b');
  await browser.evaluate(`for(const message of ${JSON.stringify([{type:'render',gen:3,indexVersion:2,mode:'medical-validation',viewportKey:'policy',html:flow},{type:'armQuestionFocus',gen:3,key:'a',token:'before-ack'}])})window.dispatchEvent(new MessageEvent('message',{data:message}));`);
  expect(await browser.evaluate(`sent.some(m=>m.type==='questionFocusResult'&&m.token==='before-ack'&&m.status==='armed')&&!sent.some(m=>m.type==='questionFocusResult'&&m.token==='before-ack'&&m.status==='cancelled')`)).toBe(true);
 }finally{await browser.close();}
},30000);
