import {describe,it,expect} from 'vitest';
import {buildCRL,decisionSpine,emitCrlBundle,resolveCelImports,assembleConceptProjections,buildCrlStructure,buildGuardOutlines,nodeKey,conceptDeclRef} from '@smile-digital-health/crl';
import {collectGuardDefines} from '../../crl/src/ast/guardDefines.ts';
import {occurrenceByNodeKey,occurrenceKeyValue} from '@smile-digital-health/crl';
import {questionReviewOwners,questionReviewPresentation,nativeReviewRoutes,reviewCasesForRoute,terminalFlagCounts} from './interactiveReview.ts';
import {criterionQuestionGroups,expandQuestionInputs,renderFlowPane} from './flowPaneHtml.ts';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {enumerateInteractiveNative,readInteractiveResult} from './interactiveQuestionnaire.ts';

const resultUrl='http://hl7.org/fhir/uv/cpg/StructureDefinition/cpg-action-condition-result';
function fixture(body='first:\n- when "A" then recommend activity "Met".\n- otherwise then recommend activity "Unmet".',extra=''){
 const source=`library "L".\nconcept "A": - value type is boolean.\nconcept "B": - value type is boolean.\n${extra}\nactivity "Met": - request CPGTaskRequest. - with \`MET\`.\nactivity "Unmet": - request CPGTaskRequest. - with \`UNMET\`.\ndecision "D":\n${body}\n`;
 const parsed=buildCRL(source);expect(parsed.success).toBe(true);
 const decisions=parsed.result.statements.filter(s=>s.type==='Decision');
 const structure=decisions.map(d=>{
  const spine=decisionSpine(d),shape=n=>({lib:'L',decision:d.name,nodeId:n.nodeId,nodeKey:'L/'+d.name+'/'+n.nodeId,kind:n.kind,label:n.kind==='action'?n.node.action.type==='UseDecision'?n.node.action.decisionName:n.node.action.activityName:n.kind,actionKind:n.kind==='action'?n.node.action.type==='UseDecision'?'use-decision':'recommend-activity':undefined,childrenQualifier:n.node.body?.qualifier,location:{range:{startLine:n.node.location.start.line-1,startCol:n.node.location.start.column}},children:[]});
  const rows=new Map(spine.map(n=>[n.nodeId,shape(n)])),roots=[];
  for(const [id,row] of rows){const parent=id.includes('/')?rows.get(id.slice(0,id.lastIndexOf('/'))):undefined;(parent?.children??roots).push(row);}
  return{lib:'L',decision:d.name,nodeKey:'L/'+d.name,childrenQualifier:d.body.qualifier,children:roots};
 });
 const origins=decisions.map(d=>({canonical:'urn:plan:'+d.name,library:'L',name:d.name,kind:'Decision',decision:d,conditions:collectGuardDefines(d)}));
 for(const name of ['Met','Unmet'])origins.push({canonical:'urn:activity:'+name,library:'L',name,kind:'Activity'});
 const condition=(value=false,index=0,dec='D')=>origins.find(o=>o.name===dec).conditions.filter(g=>g.planCondition?.carrier==='branch'&&g.planCondition.negated===value)[index].name;
 const native=(expressions,activity='Met')=>({resourceType:'Bundle',entry:[{resource:{resourceType:'RequestGroup',id:'root',instantiatesCanonical:['urn:plan:D'],action:[{condition:expressions.map(expression=>({kind:'applicability',expression:{expression},extension:[{url:resultUrl,valueBoolean:true}]})),resource:{reference:'Task/out'}}]}},{resource:{resourceType:'Task',id:'out',instantiatesCanonical:'urn:activity:'+activity}}]});
 return{origins,structure,condition,native};
}
describe('interactive review source joins',()=>{
 // REFACTOR:grounded: a question marker follows the live source and the actual
 // form case, even when the tree shows only a rolled-up badge on a criterion.
 it('distinguishes question flags, other cases, source renames and occurrence scope',()=>{
  const origins=['A','B'].map(name=>({kind:'CaseFeature',library:'L',name,canonical:'urn:'+name}));
  const q={item:origins.map(o=>({linkId:o.name,text:'Same prompt',type:'boolean',definition:o.canonical}))};
  const row={nodeKey:'when',nodeId:'when[0]',kind:'when',sigLabel:'L:A',children:[]};
  const decision={decision:'D',lib:'L',children:[row]};
  const anchors={decisions:[decision],libraries:['L'],concepts:[{lib:'L',name:'A',id:'key'},{lib:'Other',name:'A'},{lib:'L',name:'B'}]};
  const condition={scope:'decision',library:'L',name:'D',occurrenceKey:occurrenceKeyValue(occurrenceByNodeKey(decision,'when'))};
  const anchor={scope:'concept',library:'L',name:'A'};
  const flags={caseId:'c',anchors,target:{id:'one',token:'click'},records:[
   {category:'validation',id:'one',anchor:{...anchor,name:'Old',entityId:'key'},status:'fixed',fields:{'mv-case-id':'c'}},
   {category:'validation',id:'two',anchor:condition,status:'approved',fields:{}},
   {category:'validation',id:'three',anchor:{...anchor,name:'B'},status:'open',fields:{'mv-case-id':'other'}},
   {category:'validation',id:'foreign',anchor:{...anchor,library:'Other'},status:'open',fields:{}},
   {category:'validation',id:'orphan',anchor:{...anchor,entityId:'gone'},status:'open',fields:{}},
   {category:'extraction',id:'ke',anchor,status:'open',fields:{}},
  ]};
  const render=(route=['when'])=>questionReviewPresentation(q,origins,undefined,{index:new Map(),flags,route:new Set(route)});
  expect(render().map(q=>q.flags)).toEqual([{open:1,resolved:0,elsewhere:0,target:'click'},{open:0,resolved:0,elsewhere:1}]);
  flags.selectedCaseId='other';
  expect(render()[0].flags.target).toBeUndefined();
  flags.selectedCaseId='c';flags.target.passive=true;
  expect(render()[0].flags).toMatchObject({target:'click',passive:true});
  flags.tree={anchors:{when:{scrollTo:'g'}},conceptOccurrences:[{lib:'L',name:'A',gid:'g'}]};
  const counts=()=>terminalFlagCounts({...flags,records:[flags.records[1]]},
   ['when','another-use'].map(owner=>({caseId:owner,operands:[{owner,concept:['L','A']}]})),
   [{lib:'L',name:'A',hasLocalCode:true}]);
  expect([...counts()]).toEqual([['when',1]]);
  expect(render()[0].flags.resolved).toBe(1);
  expect(render(['other'])[0].flags.resolved).toBe(0);
  flags.tree.conceptOccurrences.push({lib:'L',name:'B',gid:'g'});
  expect(counts().size).toBe(0);
  expect(render()[0].flags.resolved).toBe(0);
  flags.caseId='other';
  expect(render()[0].flags).toEqual({open:0,resolved:0,elsewhere:1});
  expect(render()[1].flags).toEqual({open:1,resolved:0,elsewhere:0});
  flags.records=[];
  expect(render().every(control=>!control.flags)).toBe(true);
 });
 it('uses profile origin even without population expressions and preserves library and version',()=>{
  const origins=[{canonical:'urn:profile',version:'1',kind:'CaseFeature',library:'Foreign',name:'A'}];
  const q={item:[{linkId:'1',type:'boolean',definition:'urn:profile|1#Observation.value[x]'}]};
  expect(questionReviewOwners(q,origins).get('1')).toEqual({library:'Foreign',concept:'A'});
  expect(questionReviewOwners(q,[{...origins[0],version:'2'}]).size).toBe(0);
  expect(questionReviewOwners(q,[...origins,{...origins[0],library:'Other'}]).size).toBe(0);
 });
 it('refuses duplicate linkIds and repeated descendants',()=>{
  const origins=[{canonical:'urn:p',kind:'CaseFeature',library:'L',name:'A'}],q={linkId:'a',type:'boolean',definition:'urn:p#Observation.value[x]'};
  expect(questionReviewOwners({item:[q,q]},origins).size).toBe(0);
  expect(questionReviewOwners({item:[{linkId:'g',type:'group',repeats:true,item:[q]}]},origins).size).toBe(0);
  expect(questionReviewOwners({item:[{...q,linkId:'1'},{...q,linkId:'1/1'}]},origins).size).toBe(0);
 });
 it('the real Bleph emission supplies direct identities independently of display text',()=>{
  const emitted=emitCrlBundle(fileURLToPath(new URL('../../../examples/bleph-medical-validation/src/crl/blepharoplasty-blepharoptosis-repair.crl',import.meta.url)),{date:'2026-10-08',sourceOrigins:true});
  expect(emitted.success).toBe(true);
  const feature=emitted.definitionOrigins.find(o=>o.kind==='CaseFeature');expect(feature).toBeDefined();
  expect(questionReviewOwners({item:[{linkId:'q',type:'boolean',definition:feature.canonical+'#Observation.value[x]',text:'Different wording'}]},emitted.definitionOrigins).get('q')).toEqual({library:feature.library,concept:feature.name});
  expect(emitted.definitionOrigins.filter(o=>o.kind==='Decision').every(o=>o.decision&&o.conditions)).toBe(true);
 });
 // REFACTOR:grounded: use the same saved questions, profile origins and actual
 // criterion expressions as the Bleph example. No display text or answer joins.
 it('keeps the two Bleph ALL OF groups distinct and adds ANY OF only on its route',()=>{
  const demo=new URL('../../../examples/bleph-medical-validation/',import.meta.url);
  const read=file=>JSON.parse(readFileSync(new URL(file,demo),'utf8'));
  const manifest=read('tests/results/questionnaire-manifest-regression.json');
  const graph=resolveCelImports(fileURLToPath(new URL('src/cel/regression/mv/medical-validation.cel',demo)));
  const {definitionOrigins}=emitCrlBundle(fileURLToPath(new URL('src/crl/blepharoplasty-blepharoptosis-repair.crl',demo)),{date:'2026-10-08',sourceOrigins:true});
  const {conceptLayer,defExpr}=assembleConceptProjections(graph),structure=buildCrlStructure(graph);
  const guardOutlines=buildGuardOutlines(graph,defExpr);
  const opts={concepts:conceptLayer,defExpr:(lib,name)=>defExpr.get(nodeKey(conceptDeclRef(lib,name))),guardOutlines};
  const index=criterionQuestionGroups(structure,opts);
  const key=name=>[...guardOutlines].find(([,outline])=>outline.expr.name===name)[0];
  const first=key('Functional Necessity Documented'),upper=key('Upper Blepharoplasty Evidence');
  const other=key('Blepharoptosis Repair Evidence'),guard=key('Upper Branch Has Uncertainty');
  const form=id=>read(manifest.cases.find(r=>r.caseId===id).artifacts.find(a=>a.resourceType==='Questionnaire').path);
  const describe=(q,keys,foldedGuards)=>questionReviewPresentation(q,definitionOrigins,undefined,{index,route:new Set(keys),foldedGuards});
  const caption=g=>g.operator;
  const labels=controls=>controls.map(q=>q.groups?.map(g=>caption(g.path.at(-1)))??[]);
  const ptosis=form('ptosis-mrd-met'),bleph=form('upper-pseudo-mrd-met');
  const flag=read('src/medical-validation/flags/mv-ptosis-demo.json');
  const flags={records:[flag],anchors:{decisions:structure,concepts:conceptLayer,libraries:[]},
   caseId:'ptosis-mrd-met',target:{id:flag.id,token:'click'}};
  const marked=form=>questionReviewPresentation(form,definitionOrigins,undefined,{index,flags})
   .filter(control=>control.flags?.target==='click').map(control=>control.linkId);
  expect(marked(ptosis)).toEqual(['5']);
  expect(marked(bleph)).toEqual([]);
  expect(labels(describe(ptosis,[first,other]))).toEqual([[],['ALL OF'],['ALL OF'],[],['ALL OF'],['ALL OF']]);
  const controls=describe(bleph,[first,upper,guard]);
  expect(labels(controls)).toEqual([[],['ALL OF','ANY OF'],['ALL OF'],[],['ALL OF','ANY OF'],['ALL OF']]);
  const keyAt=(i,j=0)=>controls[i].groups[j].path[0].id;
  expect(keyAt(1)).toBe(keyAt(2)); expect(keyAt(4)).toBe(keyAt(5));
  expect(keyAt(1)).not.toBe(keyAt(4)); expect(keyAt(1,1)).toBe(keyAt(4,1));
  const treeOptions={...opts,expandedGuardWhens:new Set([guard])};
  const closed=renderFlowPane(structure,{...treeOptions,uncertaintyDisplay:{expanded:new Set()}});
  expect(closed.focusNodes[keyAt(1,1)]).toBeUndefined();
  const open=renderFlowPane(structure,{...treeOptions,uncertaintyDisplay:{expanded:new Set([guard])}});
  expect(open.focusNodes[keyAt(1,1)]?.logic).toBe(true);
  const groups=tree=>labels(describe(form('upper-other-activity-met'),[first,upper,guard],tree.foldedUncertaintyGuards));
  expect(groups(closed)).toEqual([[],['ALL OF'],['ALL OF'],[],['ALL OF'],['ALL OF']]);
  expect(groups(open)).toEqual(labels(controls));
  const forced=renderFlowPane(structure,{...treeOptions,uncertaintyDisplay:{collapsed:new Set([guard]),forced:new Map([[guard,'flag']])}});
  expect(groups(forced)).toEqual(groups(open));
  expect(controls[1].groups.map(g=>g.path[0].criterion)).toEqual(['Functional Necessity Documented','Upper Branch Has Uncertainty']);
  expect(labels(describe(bleph,[first,upper])).flat().some(s=>s.startsWith('ANY'))).toBe(false);
  expect(describe({item:[ptosis.item[1],ptosis.item[1]]},[first]).every(q=>q.reason&&!q.groups)).toBe(true);
  // Five nested operators, with a fresh occurrence identity for each level.
  const {expr}=guardOutlines.get(first),[a,b]=expr.operand.operands;
  for (const kind of ['or','and','or','and']) expr.operand={kind,operands:[a,expr.operand]};
  const nested=criterionQuestionGroups(structure,opts);
  const [control]=questionReviewPresentation({item:[ptosis.item[2]]},definitionOrigins,undefined,{index:nested,route:new Set([first])});
  expect(control.groups).toHaveLength(1);
  expect(control.groups[0].path.map(caption)).toEqual(['ALL OF','ANY OF','ALL OF','ANY OF','ALL OF']);
  const ids=control.groups[0].path.map(p=>p.id);
  expect(new Set(ids).size).toBe(5);
  const expanded=expandQuestionInputs(new Set(),[],structure,opts,{library:b.lib,concept:b.name});
  expect(expanded.has(first)).toBe(true);
  const tree=renderFlowPane(structure,{...opts,expandedGuardWhens:expanded});
  for(const id of ids)expect(tree.focusNodes[id].logic).toBe(true);
  const leaf=tree.conceptOccurrences.find(o=>o.name===b.name);
  const [keyOfLeaf]=Object.entries(tree.anchors).find(([,v])=>v.segmentIds.includes(leaf.gid));
  expect(tree.focusNodes[keyOfLeaf]).toMatchObject({owner:first,outline:true,concept:[b.lib,b.name]});
  // Both uses of the repeated source B are inside one owner. Without any
  // terminal selection, both occurrences still contribute to the highlight.
  expr.operand={kind:'or',operands:[{kind:'and',operands:[a,b]},{kind:'and',operands:[b,a]}]};
  const query=(index,route)=>questionReviewPresentation({item:[ptosis.item[2]]},definitionOrigins,undefined,{index,route})[0].groups;
  const repeated=query(criterionQuestionGroups(structure,opts));
  expect(repeated.map(g=>g.routeOnly)).toEqual([false,false]);
  expect(repeated[0].path[0].id).toBe(repeated[1].path[0].id);
  expect(repeated[0].path[1].id).not.toBe(repeated[1].path[1].id);
  // A separate recommendation uses exactly the same source as its direct guard.
  const action={nodeKey:'guarded',nodeId:'guarded',lib:b.lib,decision:structure[0].decision,kind:'action',label:'Met',
    actionKind:'recommend-activity',location:{},refKeys:['activity',b.nodeKey],children:[]};
  const guarded=criterionQuestionGroups([{...structure[0],children:[...structure[0].children,action]}],opts);
  expect(query(guarded)).toBeUndefined();
  expect(query(guarded,new Set(['guarded']))).toBeUndefined();
  expect(query(guarded,new Set([first])).map(g=>g.routeOnly)).toEqual([true,true]);
 });
 it('focus expansion exposes the real Bleph question inside its collapsed INPUT group',()=>{
  const graph=resolveCelImports(fileURLToPath(new URL('../../../examples/bleph-medical-validation/src/cel/regression/mv/medical-validation.cel',import.meta.url)));
  const {conceptLayer,defExpr}=assembleConceptProjections(graph),structure=buildCrlStructure(graph);
  const opts={concepts:conceptLayer,defExpr:(lib,name)=>defExpr.get(nodeKey(conceptDeclRef(lib,name))),guardOutlines:buildGuardOutlines(graph,defExpr)};
  const owner={library:'Blepharoplasty And Blepharoptosis Repair',concept:'Procedure Under Review'};
  const expanded=expandQuestionInputs(new Set(),[],structure,opts,owner);expect(expanded.size).toBeGreaterThan(0);
  expect(expandQuestionInputs(new Set(),[],structure,opts,{...owner,ownerKeys:[]}).size).toBe(0);
  const rendered=renderFlowPane(structure,{...opts,expandedGuardWhens:expanded});
  expect(rendered.conceptOccurrences.some(o=>o.lib===owner.library&&o.name===owner.concept)).toBe(true);
 });
});
describe('native condition evidence to existing structural routes',()=>{
 it('joins original native output bytes to current source provenance without evaluating',()=>{
  const directory=new URL('../test/fixtures/interactive-review-native/',import.meta.url),emitted=emitCrlBundle(fileURLToPath(new URL('policy.crl',directory)),{sourceOrigins:true});
  expect(emitted.success).toBe(true);
  const structure=buildCrlStructure(resolveCelImports(fileURLToPath(new URL('cases.cel',directory)))),decision=structure.find(d=>d.decision==='Assessment');
  const when=decision.children.find(n=>n.kind==='when'),otherwise=decision.children.find(n=>n.kind==='otherwise');
  for(const [file,hash,tail]of [['meets.json','1c48098030976742780bdfeea19fb54a9511abd7d3434ac03857b42d989957a9','when[0]/action[0]'],['unmet.json','154bd480e5f426513b41326c4feaa12c77fa4d24ba12f88a380c64f171670bed','otherwise/action[0]']]){
   const bytes=readFileSync(new URL(file,directory));expect(createHash('sha256').update(bytes).digest('hex')).toBe(hash);
   const native=JSON.parse(bytes),routes=nativeReviewRoutes(native,'question-unit-native',emitted.definitionOrigins,structure);
   expect(routes[0].conditions).toEqual([{key:when.nodeKey,result:file==='meets.json'?'true':'false'}]);
   expect(routes).toHaveLength(1);expect(routes[0].keys).toEqual(file==='meets.json'?[decision.nodeKey,when.nodeKey,when.children[0].nodeKey]:[decision.nodeKey,when.nodeKey,otherwise.nodeKey,otherwise.children[0].nodeKey]);
   expect(readInteractiveResult(native).activities).toEqual(enumerateInteractiveNative(native).outcomes.map(o=>o.label));
  }
 });
 it('positive and negative routes preserve first-block prerequisites',()=>{
  const f=fixture();expect(nativeReviewRoutes(f.native([f.condition()]),'root',f.origins,f.structure)[0].keys).toEqual(['L/D','L/D/when[0]','L/D/when[0]/action[0]']);
  expect(nativeReviewRoutes(f.native([f.condition(true)],'Unmet'),'root',f.origins,f.structure)[0].keys).toEqual(['L/D','L/D/when[0]','L/D/otherwise','L/D/otherwise/action[0]']);
 });
 it('uses reconstructed condition truth for a skipped first branch and a reached second branch',()=>{
  const f=fixture('first:\n- when "A" then recommend activity "Unmet".\n- when "B" then recommend activity "Met".\n- otherwise then recommend activity "Unmet".');
  const [route]=nativeReviewRoutes(f.native([f.condition(true),f.condition(false,1)]),'root',f.origins,f.structure);
  expect(route.conditions).toEqual([{key:'L/D/when[0]',result:'false'},{key:'L/D/when[1]',result:'true'}]);
  expect(nativeReviewRoutes(f.native([]),'root',f.origins,f.structure)[0].conditions).toBeUndefined();
 });
 it('uses whole compound and criterion inventory carriers without assuming Ref names',()=>{
  for(const [guard,extra] of [['"A" and "B"',''],['"C"','criterion "C": - when ("A" and "B").']]){
   const f=fixture(`first:\n- when ${guard} then recommend activity "Met".\n- otherwise then recommend activity "Unmet".`,extra);
   expect(nativeReviewRoutes(f.native([f.condition()]),'root',f.origins,f.structure)[0].keys?.at(-1)).toBe('L/D/when[0]/action[0]');
  }
 });
 it('keeps an unknown action-unless distinct from a false branch',()=>{
  const f=fixture('first:\n- when "A" then:\n  all:\n  - recommend activity "Met" unless "B".\n  end.\n- otherwise then recommend activity "Unmet".');
  const carrier=f.origins[0].conditions.find(g=>g.planCondition?.carrier==='action'&&g.planCondition.negated).name;
  expect(nativeReviewRoutes(f.native([f.condition(),carrier]),'root',f.origins,f.structure)[0].keys?.at(-1)).toBe('L/D/when[0]/action[0]');
 });
 it('refuses missing, unknown, unrecognized and conflicting carriers',()=>{
  const f=fixture();for(const names of [[],['unrecognized'],[f.condition(),f.condition(true)]])expect(nativeReviewRoutes(f.native(names),'root',f.origins,f.structure)[0].reason).toBeTruthy();
  const native=f.native([f.condition()]);delete native.entry[0].resource.action[0].condition[0].extension[0].valueBoolean;
  expect(nativeReviewRoutes(native,'root',f.origins,f.structure)[0].reason).toBeTruthy();
 });
 it('keeps the caller path when a shared decision produces the determination',()=>{
  const f=fixture('first:\n- when "B" then use decision "Shared".\n- otherwise then recommend activity "Unmet".','decision "Shared": first:\n- when "A" then recommend activity "Met".\n- otherwise then recommend activity "Unmet".');
  const native=f.native([f.condition(false,0,'D')]);
  native.entry[0].resource.action[0].resource.reference='RequestGroup/shared';
  native.entry.push({resource:{resourceType:'RequestGroup',id:'shared',instantiatesCanonical:['urn:plan:Shared'],action:[{condition:[{kind:'applicability',expression:{expression:f.condition(false,0,'Shared')},extension:[{url:resultUrl,valueBoolean:true}]}],resource:{reference:'Task/out'}}]}});
  expect(nativeReviewRoutes(native,'root',f.origins,f.structure)[0].keys).toEqual(['L/D','L/D/when[0]','L/D/when[0]/action[0]','L/Shared','L/Shared/when[0]','L/Shared/when[0]/action[0]']);
 });
 it('refuses duplicate unconditional terminal occurrences',()=>{
  const f=fixture('all:\n- when "A" then:\n  all:\n  - recommend activity "Met".\n  - recommend activity "Met".\n  end.');
  expect(nativeReviewRoutes(f.native([f.condition()]),'root',f.origins,f.structure)[0].reason).toBeTruthy();
 });
 it('requires a resolved unique native terminal even with exact recommendation provenance',()=>{
  const f=fixture(),native=f.native([f.condition()]);
  const recommendation={resourceType:'RequestGroup',id:'rec',instantiatesCanonical:['urn:rec:Met'],action:[{resource:{reference:'Task/out'}}]};
  native.entry[0].resource.action[0].resource.reference='RequestGroup/rec';native.entry.push({resource:recommendation});
  f.origins.push({canonical:'urn:rec:Met',library:'L',name:'Met',kind:'Recommendation'});
  delete native.entry[1].resource.instantiatesCanonical;
  expect(nativeReviewRoutes(native,'root',f.origins,f.structure)[0].keys).toBeTruthy();
  const terminal=native.entry.splice(1,1)[0];expect(nativeReviewRoutes(native,'root',f.origins,f.structure)[0].reason).toMatch(/missing or ambiguous/);
  native.entry.push(terminal,structuredClone(terminal));expect(nativeReviewRoutes(native,'root',f.origins,f.structure)[0].reason).toMatch(/missing or ambiguous/);
 });
 it('does not let a missing parallel branch prove a unique route',()=>{
  const f=fixture('all:\n- when "A" then recommend activity "Met".\n- when "B" then recommend activity "Met".');
  expect(nativeReviewRoutes(f.native([f.condition()]),'root',f.origins,f.structure)[0].reason).toBeTruthy();
 });
 it('a missing unrelated parallel branch does not erase a proven source route',()=>{
  const f=fixture('all:\n- when "A" then recommend activity "Met".\n- when "B" then recommend activity "Unmet".');
  expect(nativeReviewRoutes(f.native([f.condition()]),'root',f.origins,f.structure)[0].keys?.at(-1)).toBe('L/D/when[0]/action[0]');
 });
});
describe('route verdict write scope',()=>{
 const entry=(caseId,keys,kind='produced')=>({caseId,route:{nodeKeys:keys,terminalKind:kind}});
 it('updates all and only saved cases on the exact route',()=>{
  expect(reviewCasesForRoute(['a'],[entry('one',['a']),entry('two',['a']),entry('other',['b'])])).toEqual({caseIds:['one','two'],reason:undefined});
  expect(reviewCasesForRoute(['uncovered'],[entry('one',['a'])]).reason).toMatch(/No saved/);
 });
 it.each(['produced','paused','blocked','error'])('refuses collateral %s routes without mutating entries',kind=>{
  const entries=[entry('one',['a']),entry('one',['b'],kind)],before=JSON.stringify(entries);
  expect(reviewCasesForRoute(['a'],entries).caseIds).toEqual([]);expect(JSON.stringify(entries)).toBe(before);
 });
});
