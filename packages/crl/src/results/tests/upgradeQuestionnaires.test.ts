// REFACTOR:grounded. Completion comes from the new response, never from the old status.
import { expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { sameForm } from '../upgradeQuestionnaires';
import { verifiedDtrJar } from '../driver';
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

it('never issues an apply receipt for a pair generated in DTR mode',async()=>{
  const args={projectPath:'.',crlPath:'file.crl',useCase:'prior-auth',crlVersion:'test',questionnaireMode:'dtr'} as const;
  expect(await produceRegressionResults({...args,evidenceRoot:'unused'}))
    .toMatchObject({ok:false,reason:expect.stringContaining('single-apply evidence')});
  expect(await produceRegressionResults({...args,savedInputClock:'not a timestamp'}))
    .toMatchObject({ok:false,reason:expect.stringContaining('savedInputClock')});
});
