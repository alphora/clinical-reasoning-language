// REFACTOR:grounded. Completion comes from the new response, never from the old status.
import { expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { sameForm } from '../upgradeQuestionnaires';
import { DTR_SHA256, verifiedDtrJar } from '../driver';
import { savedReviewState } from '../verifiedRegression';
import { produceRegressionResults } from '../produce';
import { dtrDecision } from '../runProducer';
import { dtrSources, dtrSourceProfiles } from '../dtrSources';
import { emitCrlTwoLane } from '../../emit-two-lane';

it('maps legacy questions and guards to their exact local and referenced ValueSet codes',()=>{
  const policy=join(__dirname,'../../tests/fixtures/policies/dme101-030/dme101-030.crl');
  const emitted=emitCrlTwoLane(policy);
  expect(emitted.success).toBe(true);
  const feature=emitted.fhir.resources.find(r=>r.sourceKind==='CaseFeature' && r.sourceName==='Covered Device')!;
  const sd=feature.resource as any;
  const code=sd.differential.element.find((e:any)=>e.path==='Observation.code').patternCodeableConcept;
  const bindings=dtrSources(emitted);
  expect(dtrSourceProfiles(bindings,{resourceType:'Observation',code})).toContain(sd.url);
  const source=(resourceType:string,system:string,value:string)=>({resourceType,code:{coding:[{system,code:value}]}});
  const dme='http://example.org/hcsc/dme101-030/CodeSystem/reference-vs-stub';
  expect(dtrSourceProfiles(bindings,source('ServiceRequest',dme,'covered-devices'))).toEqual([sd.url]);
  expect(dtrSourceProfiles(bindings,source('ServiceRequest',dme,'unrelated'))).toEqual([]);
  const old=emitCrlTwoLane(join(__dirname,'../../fhir-emitter/tests/fixtures/code-is-decision-vs/code-is-decision-vs.crl'));
  expect(old.success).toBe(true);
  const base='http://example.org/crl/code-is-decision-vs';
  const byCode=dtrSources(old);
  expect(dtrSourceProfiles(byCode,source('Observation',base+'/CodeSystem/reference-vs-stub','gi-referral-reasons'))).toEqual(['']);
  expect(dtrSourceProfiles(byCode,source('Observation',base+'/CodeSystem/code-is-decision-vs-fixture-local','adult-18-or-older')))
    .toEqual([base+'/StructureDefinition/code-is-decision-vs-fixture-adult-patient']);
});

it('records one unambiguous native determination and never infers one from an empty group',()=>{
  const decision=(...resources:unknown[])=>dtrDecision({parameter:[{name:'return',resource:{
    entry:resources.map(resource=>({resource}))
  }}]},'root');
  const group={resourceType:'RequestGroup',action:[{action:[{title:'certify.Met',resource:{reference:'Task/one'}}]}]};
  const task={resourceType:'Task',id:'one'};
  expect(decision(group,task)).toEqual({terminal:true,actualDisposition:'certify.Met'});
  expect(decision(group)).toEqual({terminal:false,actualDisposition:undefined});
  const referral={resourceType:'RequestGroup',action:[{title:'Refer',resource:{reference:'ServiceRequest/one'}}]};
  expect(decision(referral,{resourceType:'ServiceRequest',id:'one'})).toEqual({terminal:true,actualDisposition:'Refer'});
  expect(decision(group,task,{...task,id:'another'})).toEqual({terminal:true,actualDisposition:undefined});
});

// @kit mv-case-authoring:dtr-reviewable
it('requires completed DTR determinations without turning older pairs into verified handoffs',()=>{
  const dtr={questionnaireMode:'dtr',dtrSha256:DTR_SHA256};
  const label={actualDisposition:'certify.Met'};
  const state=(row:object,status='completed',provenance:object=dtr)=>
    savedReviewState(provenance as any,row as any,{q:{},qr:{status}});
  expect(state(label)).toEqual({dtr:true,terminal:true,reviewable:true});
  expect(state({terminal:true})).toEqual(state(label));
  const nested={terminal:true,sourceFile:'src/cel/regression/tests/nested/boundary.cel'};
  expect(state(nested)).toEqual({dtr:true,terminal:true,reviewable:false});
  expect(state(nested,'completed',{}).reviewable).toBe(true);
  expect(state({...nested,sourceFile:'src/cel/regression/tests-extra/boundary.cel'}).reviewable).toBe(true);
  expect(state({terminal:true},'in-progress')).toEqual({dtr:true,terminal:true,reviewable:false});
  expect(state({},'in-progress').reviewable).toBe(false);
  for(const row of [{},{actualDisposition:' '},{actualDisposition:1},...['false',null,false].map(terminal=>({...label,terminal}))])
    expect(state(row).reviewable).toBe(false);
  for(const p of [{questionnaireMode:'dtr'},{...dtr,dtrSha256:'wrong'},{dtrSha256:DTR_SHA256}])
    expect(state(label,'completed',p)).toEqual({dtr:false,terminal:false,reviewable:false});
  expect(state(label,'in-progress',{})).toEqual({dtr:false,terminal:false,reviewable:true});
});

// REFACTOR:grounded. A verified handoff ends only the supplemental route.
// @kit mv-case-authoring:verified-canonical-handoff
it('exempts the exact submitted canonical action, never its label, a pause, a Test Case or a conflicting outcome',()=>{
  const expression={language:'text/cql-identifier',expression:'Route'};
  const condition={kind:'applicability',expression};
  const binding={kind:'canonical-terminal' as const,definitionCanonical:'https://example.org/PlanDefinition/s',version:'1',
    decision:'Route',library:'Example',nodeId:'node',actionId:'transfer',target:'https://example.org/PlanDefinition/p|2',conditions:[condition]};
  const localReview={mode:'local-canonical-terminals' as const,sourceDefinitionClosureSha256:'a'.repeat(64),
    executionDefinitionClosureSha256:'b'.repeat(64),actions:[binding]};
  const subject={reference:'Patient/sample'};
  const action={id:binding.actionId,condition:[{...condition,extension:[{
    url:'http://hl7.org/fhir/uv/cpg/StructureDefinition/cpg-action-condition-result',valueBoolean:true}]}]};
  const root={resourceType:'RequestGroup',id:'s',instantiatesCanonical:[binding.definitionCanonical+'|1'],subject,action:[action]};
  const q={resourceType:'Questionnaire',id:'s',url:'https://example.org/Questionnaire/s'};
  const qr={resourceType:'QuestionnaireResponse',subject,status:'in-progress',questionnaire:q.url};
  const native=(...resources:unknown[])=>({resourceType:'Parameters',parameter:[
    {name:'return',resource:{resourceType:'Bundle',entry:resources.map(resource=>({resource}))}},
    {name:'dtr-operation',valueCode:'dtr-case'}]});
  const decide=(params:unknown)=>dtrDecision(params,'s',localReview);
  const decision=decide(native(root,q,qr));
  const proof={target:binding.target,path:['transfer']};
  const contained=(severity:string)=>native({...root,contained:[{resourceType:'OperationOutcome',issue:[{severity}]}]},q,qr);
  expect(decide(contained('warning')).canonicalHandoff).toEqual(proof);
  expect(decide(contained('fatal')).canonicalHandoff).toBeUndefined();
  const other='https://different.org/Questionnaire/s';
  expect(decide(native(root,{...q,url:other},{...qr,questionnaire:other})).canonicalHandoff).toBeUndefined();
  const retained=(kind:string)=>({...action,id:undefined,condition:[{...action.condition[0],
    expression:{...expression,expression:'CRL retention '+kind+' '+'c'.repeat(64)}}]});
  const withSibling=(sibling:object)=>decide(native({...root,action:[action,sibling]},q,qr)).canonicalHandoff;
  expect(withSibling(retained('reach'))).toEqual(proof);
  expect(withSibling({...retained('reach'),action:[{...retained('presence'),action:[{title:'Saved answer'}]}]})).toEqual(proof);
  expect(withSibling({...retained('reach'),action:[{resource:{reference:'Task/conflict'}}]})).toBeUndefined();
  const absent=structuredClone(retained('presence'));
  absent.condition[0].extension[0].valueBoolean=false;
  expect(withSibling({...retained('reach'),action:[absent]})).toEqual(proof);
  expect(withSibling({...retained('reach'),action:[{...absent,action:[{resource:{reference:'Task/missing'}}]}]})).toBeUndefined();
  expect(withSibling({...retained('reach'),action:[{condition:[condition]}]})).toBeUndefined();
  expect(withSibling({title:'Retain available A'})).toBeUndefined();
  expect(decision).toEqual({terminal:true,actualDisposition:binding.target,canonicalHandoff:proof});
  const saved=(row:object,status='in-progress')=>savedReviewState({questionnaireMode:'dtr',dtrSha256:DTR_SHA256,
    localReview} as any,row as any,{q,qr:{...qr,status}},'s');
  expect(saved(decision)).toMatchObject({reviewable:true,canonicalHandoff:proof});
  expect(saved(decision,'completed').reviewable).toBe(true);
  expect(saved({...decision,canonicalHandoff:{...proof,path:['bad']}},'completed').reviewable).toBe(false);
  const displaced=native(root,q,qr);
  Object.assign(displaced.parameter[0],{part:[{name:'extra',resource:{resourceType:'Task'}}]});
  expect(decide(displaced).canonicalHandoff).toBeUndefined();
  for(const status of ['stopped','entered-in-error','']) expect(saved(decision,status).reviewable).toBe(false);
  for(const patch of [{terminal:false},{actualDisposition:binding.target.split('|')[0]},
    {canonicalHandoff:undefined},{canonicalHandoff:{...proof,path:['other']}},{canonicalHandoff:{...proof,path:[]}},
    {canonicalHandoff:{...proof,target:'other'}},{sourceFile:'src/cel/regression/tests/a.cel'}])
    expect(saved({...decision,...patch}).reviewable).toBe(false);
  const split=native(root);
  split.parameter.push(...native(q,qr).parameter);
  const paused={id:'sibling',condition:[{...condition,extension:[{...action.condition[0].extension[0],valueBoolean:undefined}]}]};
  const initial=native(root,q,qr);
  initial.parameter[1].valueCode='questionnaire-package';
  for (const invalid of [initial,split,native(root),native(root,qr),native(root,q,qr,qr),native(root,q,qr,root),
    native({...root,subject:{reference:'Patient/different'}},q,qr),native(root,q,{...qr,questionnaire:'wrong'}),
    native({...root,instantiatesCanonical:[binding.definitionCanonical]},q,qr),native({...root,action:[action,paused]},q,qr),
    native({...root,action:[action,action]},q,qr),native({...root,action:[action,{resource:{reference:'Task/missing'}}]},q,qr),
    native(root,q,qr,{resourceType:'Task'}),native({...root,contained:[{resourceType:'Task'}]},q,qr),
    native(root,q,qr,{resourceType:'OperationOutcome',issue:[{severity:'error'}]})])
    expect(decide(invalid).canonicalHandoff).toBeUndefined();
  expect(decide(native(root))).toEqual({terminal:true,actualDisposition:binding.target});
});

function pair() {
  const item = (value: number) => ({linkId:'group',item:[{linkId:'q',answer:[
    {valueInteger:value,item:[{linkId:'why',answer:[{valueString:'a'}]}]},
    {valueInteger:value+1,item:[]}
  ]}]});
  return {
    q:{item:[{linkId:'group',type:'group',item:[{linkId:'q',type:'integer',text:'How many?'}]}]},
    qr:{status:'in-progress',item:[item(0),item(1)]}
  };
}

it('allows a service status change while preserving the complete ordered form and typed answers',()=>{
  const after=pair();
  after.qr.status='completed';
  expect(sameForm(pair(),after)).toBe(true);
  for(const change of [
    (p:typeof after)=>{p.q.item[0].item[0].text='When?';},
    (p:typeof after)=>{p.qr.item.reverse();},
    (p:typeof after)=>{p.qr.item[0].item[0].answer.pop();},
    (p:typeof after)=>{p.qr.item[0].item[0].answer[0].item[0].answer[0].valueString='b';},
    (p:typeof after)=>{p.qr.item[1].item[0].answer[1].valueInteger=0;}
  ]) {
    const changed=pair();
    change(changed);
    expect(sameForm(pair(),changed)).toBe(false);
  }
});

it('pairs a returned blank by linkId without changing question or occurrence order',()=>{
  const blank = {linkId:'1', definition:'a#Observation.value[x]'};
  const answered = {linkId:'2', definition:'b#Observation.value[x]', answer:[{valueBoolean:false}]};
  const q = {item:[{...blank,type:'choice'}, {linkId:'2',definition:answered.definition,type:'boolean'}]};
  const original = {q,qr:{item:[blank,answered]}};
  const returned = {q,qr:{item:[answered,blank]}};
  expect(sameForm(original,returned)).toBe(true);
  expect(returned.qr.item[0]).toBe(answered);
  expect(sameForm(original,{...returned,q:{item:[...q.item].reverse()}})).toBe(false);
  for(const item of [
    [answered], [answered,answered], [answered,{...blank,definition:'other'}],
    [{...answered,answer:[{valueBoolean:true}]},blank],
    [{...answered,linkId:'1'},{...blank,linkId:'2'}]
  ]) expect(sameForm(original,{q,qr:{item}})).toBe(false);
  const repeated = {item:q.item.map(item=>({...item,repeats:true}))};
  expect(sameForm({...original,q:repeated},{...returned,q:repeated})).toBe(false);
});

it('refuses missing and unrecognized sidecars before starting Smile',()=>{
  const root=mkdtempSync(join(tmpdir(),'crl-dtr-sidecar-'));
  try {
    const jar=join(root,'engine.jar');
    expect(()=>verifiedDtrJar(jar,{})).toThrow(/CRL_DTR_JAR/);
    const file=join(root,'unrecognized.jar');
    writeFileSync(file,Buffer.alloc(35650));
    expect(()=>verifiedDtrJar(jar,{CRL_DTR_JAR:file})).toThrow(/CRL_DTR_JAR/);
  } finally { rmSync(root,{recursive:true,force:true}); }
});

it('rejects an invalid saved input clock before DTR dispatch',async()=>{
  const args={projectPath:'.',crlPath:'file.crl',useCase:'prior-auth',crlVersion:'test',questionnaireMode:'dtr'} as const;
  expect(await produceRegressionResults({...args,savedInputClock:'not a timestamp'}))
    .toMatchObject({ok:false,reason:expect.stringContaining('savedInputClock')});
});
