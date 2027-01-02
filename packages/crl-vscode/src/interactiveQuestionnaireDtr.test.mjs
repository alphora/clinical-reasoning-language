// REFACTOR:grounded. Exercise the same pruned DTR pair as the panel, with synthetic inputs only.
import { expect, it } from 'vitest';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { emitCrlBundle } from '@smile-digital-health/crl';
import { questionUnitSource } from '../../crl/src/authoring-kit/questionUnitExample';
import { applySession, shutdownNativeRuntime } from '@smile-digital-health/crl/session';
import { InteractiveSession, nativeInteractiveRunner, interactiveRequest, hasProducedActivity } from './interactiveQuestionnaire';
import { pruneInteractiveResponse } from './interactiveQuestionnaireResponse';

const data=(...resources)=>({resourceType:'Bundle',type:'collection',entry:resources.map(resource=>({resource}))});
const subject='Patient/p1';
const initial={id:'one',label:'one',subject,bundle:data({resourceType:'Patient',id:'p1'},
  {resourceType:'ServiceRequest',id:'sr1',status:'active',intent:'order',subject:{reference:subject},
    authoredOn:'2025-06-06',code:{coding:[{system:'http://example.org/fhir/CodeSystem/synthetic-request',code:'synthetic-service'}]}})};
const timedOrder=structuredClone(initial);
timedOrder.bundle.entry[1].resource.authoredOn='2025-06-06T10:00:00Z';
const profile=k=>'http://example.org/fhir/synthetic/StructureDefinition/synthetic-request-validity-condition-'+k;
const def=k=>profile(k)+'#Observation.value[x]';
const item=k=>({linkId:k,type:'choice',definition:def(k),extension:[{
  url:'http://hl7.org/fhir/uv/sdc/StructureDefinition/sdc-questionnaire-definitionExtract',valueCanonical:profile(k)}]});
const q={resourceType:'Questionnaire',id:'x',url:'urn:x',item:[item('a'),item('b')]};
const qr={resourceType:'QuestionnaireResponse',subject:{reference:subject},questionnaire:q.url,status:'completed',
  item:q.item.map(({linkId})=>({linkId,answer:[{valueCoding:{code:'yes'}}]}))};

it('submits the retained QR without separate copies of answered, pruned or unseen defaults',async()=>{
 const fact=k=>({resourceType:'Observation',id:k,meta:{profile:[profile(k)]},subject:{reference:subject}});
 const requests=[];
 const profiles=['a','b','c'];
 const definitions=data({resourceType:'PlanDefinition',action:[{input:[{profile:profiles.map(profile)}]}]});
 const session=new InteractiveSession(definitions,'plan',async r=>{requests.push(r);return {questionnaire:q,response:qr,activities:[]};});
 session.resetWithDefaults({...initial,bundle:data(...initial.bundle.entry.map(e=>e.resource),...profiles.map(fact))},new Set(profiles.map(profile)));
 expect(session.adoptSavedForm(q,qr,true,true)).toMatchObject({responseSource:'saved',determinationReached:true});
 const retained={...q,item:[item('a')]};
 const edited={...qr,status:'in-progress',item:[qr.item[0]]};
 await session.evaluate(edited,retained);
 expect(requests[0].questionnaireOperation).toBe('next-question');
 const sent=JSON.parse(requests[0].requestDataJson).entry.map(e=>e.resource);
 expect(sent).toEqual([...initial.bundle.entry.map(e=>e.resource),edited]);
 expect(session.adoptSavedForm(q,qr).responseSource).toBe('legacy');
 expect(interactiveRequest(data(),'plan',initial).questionnaireOperation).toBe('questionnaire-package');
});

it('keeps the original package context and only the current response through clear and retry',async()=>{
 const fact=(k,id=k)=>({resourceType:'Observation',id,meta:{profile:[profile(k)+'|1']},subject:{reference:subject}});
 const patient={...initial.bundle.entry[0].resource,active:true}, order=initial.bundle.entry[1].resource;
 const coverage={resourceType:'Coverage',id:'coverage',beneficiary:{reference:subject}};
 const context=fact('handoff');
 const bundle=data(patient,fact('a'),order,coverage,fact('a','second'),fact('b'),context);
 const definitions=data({resourceType:'PlanDefinition',action:[{input:[{profile:[profile('a')]}],
   action:[{input:[{profile:[profile('b')+'|1']}]}]}]});
 const sent=[],form={...q,item:[q.item[0],{linkId:'unrelated',type:'group',repeats:true}]};
 const response={...qr,item:[qr.item[0]]};
 const session=new InteractiveSession(definitions,'plan',async r=>{
   sent.push([r.questionnaireOperation,JSON.parse(r.requestDataJson).entry.map(e=>e.resource)]);
   if(sent.length===2)throw Error('temporary failure');
   return {questionnaire:form,response,activities:['Met'],nativeResult:{},nativeDeterminations:true,
     determinationReached:true,verifiedHandoff:true,canonicalDisplays:{}};
 });
 session.resetWithDefaults({...initial,bundle},new Set(['a','b','handoff'].map(profile)));
 await session.evaluate();
 const cleared={...response,status:'in-progress',item:[{linkId:'a'}]};
 await expect(session.evaluate(cleared)).rejects.toThrow('temporary failure');
 expect(session.result).toEqual({questionnaire:form,response,activities:[]});
 await session.evaluate(cleared);
 expect(session.result.activities).toEqual(['Met']);
 expect(session.emptyAssessment().bundle).toEqual(data(patient,order,coverage,context));
 expect(sent).toEqual([
   ['questionnaire-package',bundle.entry.map(e=>e.resource)],
   ['next-question',[patient,order,coverage,context,cleared]],
   ['next-question',[patient,order,coverage,context,cleared]],
 ]);
});

it('cannot restore an old decision if a later Continue fails validation',async()=>{
 let finish,started;
 const pending=new Promise(resolve=>{started=resolve});
 const session=new InteractiveSession(data(),'plan',async()=>{
   started();
   return new Promise(resolve=>{finish=resolve});
 });
 session.reset(initial);
 session.adoptSavedForm(q,qr,true,true);
 const earlier=session.evaluate(qr);
 await pending;
 await expect(session.evaluate(qr,{...q,url:'urn:other'})).rejects.toThrow(/does not match/);
 finish({questionnaire:q,response:qr,activities:['Met']});
 expect(await earlier).toBeUndefined();
 expect(session.result).toEqual({questionnaire:q,response:qr,activities:[]});
});

it('does not reintroduce a raw default after its question is pruned and then reopened',async()=>{
 const raw={resourceType:'Observation',id:'b',code:{coding:[{system:'urn:source',code:'B'}]}};
 const bindings={[JSON.stringify(['Observation','urn:source','B'])]:[profile('b')]};
 const sent=[];
 const session=new InteractiveSession(data(),'plan',async r=>{
   sent.push(JSON.parse(r.requestDataJson).entry.map(e=>e.resource));
   return {questionnaire:q,response:qr,activities:[]};
 },'dtr',bindings);
 session.reset({...initial,bundle:data(initial.bundle.entry[0].resource,raw)});
 session.adoptSavedForm({...q,item:[q.item[0]]},{...qr,item:[qr.item[0]]},true);
 expect(session.emptyAssessment().bundle.entry.map(e=>e.resource)).toContainEqual(raw);
 await session.evaluate({...qr,item:[qr.item[0]]},{...q,item:[q.item[0]]});
 expect(sent[0]).toContainEqual(raw);
 const empty=session.emptyAssessment();
 await session.evaluate({...qr,item:[qr.item[0]]},{...q,item:[q.item[0]]});
 await session.evaluate(qr,q);
 for(const request of sent.slice(1))expect(request.map(r=>r.id)).not.toContain('b');
 session.reset(empty);
 await session.evaluate();
 expect(sent[3].map(r=>r.id)).not.toContain('b');
 session.reset({...initial,bundle:data(initial.bundle.entry[0].resource,raw)});
 await session.evaluate();
 expect(sent[4]).toContainEqual(raw);
});

it('submits a changed answer once even if another guard reads that answer',async()=>{
 const fact={resourceType:'Observation',id:'a',subject:{reference:subject},meta:{profile:[profile('a')]},
   code:{coding:[{system:'urn:source',code:'A'}]}};
 const bindings={[JSON.stringify(['Observation','urn:source','A'])]:[profile('a'),'']};
 const sent=[];
 const session=new InteractiveSession(data(),'plan',async r=>{
   sent.push(JSON.parse(r.requestDataJson).entry.map(e=>e.resource));
   return {questionnaire:q,response:qr,activities:[]};
 },'dtr',bindings);
 session.resetWithDefaults({...initial,bundle:data(initial.bundle.entry[0].resource,fact)},new Set([profile('a')]));
 session.adoptSavedForm(q,qr,true);
 const edited={...qr,status:'in-progress',item:[{linkId:'a',answer:[{valueCoding:{code:'no'}}]}]};
 await session.evaluate(edited,{...q,item:[q.item[0]]});
 expect(sent).toEqual([[initial.bundle.entry[0].resource,edited]]);
});

it('keeps the order on Continue when an opaque source cannot identify the answer',async()=>{
 const bindings={[JSON.stringify(['ServiceRequest','',''])]:[profile('a')]};
 const sent=[];
 const session=new InteractiveSession(data(),'plan',async r=>{
   sent.push(JSON.parse(r.requestDataJson).entry.map(e=>e.resource));
   return {questionnaire:q,response:qr,activities:[]};
 },'dtr',bindings);
 session.reset(initial);
 session.adoptSavedForm(q,qr,true);
 await session.evaluate(qr,q);
 expect(sent[0]).toContainEqual(initial.bundle.entry[1].resource);
});

it('preserves an order also read by a legacy concept-level coded from guard',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'crl-dtr-shared-'));
 try {
   cpSync(resolve(import.meta.dirname,'testdata/request-validity'),dir,{recursive:true});
   const file=join(dir,'src/crl/request.crl');
   writeFileSync(file,readFileSync(file,'utf8').replace('concept "Requested Service":',
    'concept "Order Guard":\n- type is ServiceRequest.\n- value type is CodeableConcept.\n- coded from "Local Request".\n\nconcept "Requested Service":'));
   const emitted=emitCrlBundle(file,{localReview:true});
   expect(emitted.success).toBe(true);
   const sent=[];
   const session=new InteractiveSession(data(),'plan',async r=>{
     sent.push(JSON.parse(r.requestDataJson).entry.map(e=>e.resource));
     return {questionnaire:q,response:qr,activities:[]};
   },'dtr',emitted.dtrSources);
   const order=q.item.map(i=>({...i,definition:i.definition.replace('condition-a','requested-service')}));
   session.reset(initial);
   session.adoptSavedForm({...q,item:order},qr,true);
   await session.evaluate(qr,{...q,item:order});
   expect(sent).toEqual([[...initial.bundle.entry.map(e=>e.resource),qr]]);
 } finally {rmSync(dir,{recursive:true,force:true});}
});

it('recognizes a produced ServiceRequest with no Task or form',()=>{
 const group={resourceType:'RequestGroup',id:'order',action:[{resource:{reference:'ServiceRequest/order'}}]};
 expect(hasProducedActivity(data(group))).toBe(false);
 expect(hasProducedActivity(data(group,{resourceType:'ServiceRequest',id:'order'}))).toBe(true);
});

it('accepts a clean no-form terminal with seeded facts and refuses a missing operation echo',async()=>{
 const session=new InteractiveSession(data(),'plan',async()=>({activities:['Met'],nativeDeterminations:true}));
 session.resetWithDefaults({...initial,bundle:data(initial.bundle.entry[0].resource,
  {resourceType:'Observation',id:'f',meta:{profile:[profile('a')]},subject:{reference:subject}})},new Set([profile('a')]));
 expect((await session.evaluate()).activities).toEqual(['Met']);
 const old=nativeInteractiveRunner(async()=>({ok:true,cleanupConfirmed:true}));
 await expect(old(interactiveRequest(data(),'plan',initial),new AbortController().signal)).rejects.toThrow(/requested Smile operation/);
});

it.skipIf(!process.env.CRL_DTR_NATIVE)('retains relative DTR subjects with absolute entry URLs and rejects a different Patient',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'crl-dtr-subject-'));
 try {
  cpSync(resolve(import.meta.dirname,'testdata/request-validity'),dir,{recursive:true});
  const {bundle,dtrSources}=emitCrlBundle(join(dir,'src/crl/request.crl'),{localReview:true});
  const plan=bundle.entry.map(e=>e.resource).find(r=>r.resourceType==='PlanDefinition'&&r.type?.coding?.some(c=>c.code==='workflow-definition')).id;
  const state=structuredClone(timedOrder);
  state.bundle.entry[0].resource.active=true; // Exercise the data-aware Continue path.
  for(const e of state.bundle.entry) e.fullUrl='https://example.org/fhir/'+e.resource.resourceType+'/'+e.resource.id;
  const session=new InteractiveSession(bundle,plan,nativeInteractiveRunner(applySession,dir),'dtr',dtrSources);
  session.reset(state);
  const first=await session.evaluate();
  expect(first.response.subject.reference).toBe(subject);
  const reply=structuredClone(first.response);
  reply.authored='2025-06-06T13:00:00Z';
  reply.item.find(i=>i.definition===def('a')).answer=[{valueCoding:{system:'http://example.org/fhir/CodeSystem/synthetic-answers',code:'yes'}}];
  const next=await session.evaluate(reply,first.questionnaire);
  expect(next.response.subject.reference).toBe(subject);
  expect(next.response.item.some(i=>i.definition===def('b'))).toBe(true);
  state.bundle.entry[0].fullUrl='https://example.org/fhir/Patient/different';
  const bad=await applySession(interactiveRequest(bundle,plan,state),{outDir:join(dir,'conflict')});
  expect(bad.ok).toBe(false);
  expect(readFileSync(bad.artifacts['stderr.log'].path,'utf8')).toContain('Patient fullUrl conflicts with Patient id');
 } finally {await shutdownNativeRuntime();rmSync(dir,{recursive:true,force:true});}
},180000);

it.skipIf(!process.env.CRL_DTR_NATIVE)('accepts overlapping order and response times only for the same linked service on either Patient path',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'crl-dtr-overlap-'));
 try {
  cpSync(resolve(import.meta.dirname,'testdata/request-validity'),dir,{recursive:true});
  const {bundle,dtrSources}=emitCrlBundle(join(dir,'src/crl/request.crl'),{localReview:true});
  const plan=bundle.entry.map(e=>e.resource).find(r=>r.resourceType==='PlanDefinition'&&r.type?.coding?.some(c=>c.code==='workflow-definition')).id;
  for(const detailed of [false,true]){
   const state=structuredClone(initial);
   if(detailed)state.bundle.entry[0].resource.active=true;
   let diagnostics;
   const runner=nativeInteractiveRunner(async(request,options)=>{
    const result=await applySession(request,{...options,limits:{maxHeapMb:512}});
    if(!result.ok)diagnostics=readFileSync(result.artifacts['stderr.log'].path,'utf8');
    return result;
   },dir);
   const session=new InteractiveSession(bundle,plan,runner,'dtr',dtrSources);
   session.reset(state);
   const first=await session.evaluate();
   const reply={...structuredClone(first.response),authored:'2025-06-06T13:00:00Z'};
   const service=reply.item.find(i=>i.definition.endsWith('-requested-service#Observation.value[x]'));
   expect(service.answer[0].valueCoding.code).toBe('synthetic-service');
   delete service.extension; // An editor need not attest that the supplied value is untouched.
   if(!detailed){
    const unlinked=structuredClone(reply);
    unlinked.extension=unlinked.extension.filter(e=>!e.url.endsWith('/qr-context'));
    await expect(session.evaluate(unlinked)).rejects.toThrow(/native-error/);
    expect(diagnostics).toContain('publication-incomparable-validity');
    diagnostics=undefined;
   }
   service.answer[0].valueCoding.code='synthetic-other';
   await expect(session.evaluate(structuredClone(reply))).rejects.toThrow(/native-error/);
   expect(diagnostics).toContain('publication-incomparable-validity');
   expect(session.result).toEqual({questionnaire:first.questionnaire,response:first.response,activities:[]});
   service.answer[0].valueCoding.code='synthetic-service';
   if(detailed)delete service.definition; // The contained question already supplies the definition.
   reply.item.find(i=>i.definition===def('a')).answer=[{valueCoding:{system:'http://example.org/fhir/CodeSystem/synthetic-answers',code:'yes'}}];
   const next=await session.evaluate(reply);
   expect(next.responseSource).toBe('next-question');
   expect(next.response.item.some(i=>i.definition===def('b'))).toBe(true);
  }
 } finally {await shutdownNativeRuntime();rmSync(dir,{recursive:true,force:true});}
},300000);

it.skipIf(!process.env.CRL_DTR_NATIVE)('same-day DTR, optional blank, edit and pruned route return',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'crl-dtr-wire-'));
 const file=join(dir,'src/crl/request.crl');
 try {
  cpSync(resolve(import.meta.dirname,'testdata/request-validity'),dir,{recursive:true});
  for(const optional of [false,true]) {
   if(optional){
    const src=readFileSync(file,'utf8');
    writeFileSync(file,src.slice(0,src.indexOf('    - when "Condition A"'))+
      '    - when "Condition A" or "Condition B" then recommend activity "certify.Met".\n    - otherwise then recommend activity "not-certify.Unmet".\n    end.\n');
   }
   const emitted=emitCrlBundle(file,{localReview:true});
   const plan=emitted.bundle.entry.map(e=>e.resource).find(r=>r.resourceType==='PlanDefinition'&&r.type?.coding?.some(c=>c.code==='workflow-definition')).id;
   const runner=nativeInteractiveRunner((request,options)=>applySession(request,{...options,limits:{maxHeapMb:512}}),dir);
   const session=new InteractiveSession(emitted.bundle,plan,runner,'dtr',emitted.dtrSources);
   session.reset(timedOrder);
   let result=await session.evaluate();
   expect(result.responseSource).toBe('questionnaire-package');
   expect(result.response.status).toBe('in-progress');
   const edit=async (key,code)=>{
    const reply=structuredClone(result.response);
    reply.authored='2025-06-06T13:00:00Z';reply.status='in-progress';
    const question=reply.item.find(i=>i.definition===def(key));
    if(code)question.answer=[{valueCoding:{system:'http://example.org/fhir/CodeSystem/synthetic-answers',code}}];
    else delete question.answer;
    const pair=pruneInteractiveResponse(result.questionnaire,result.response,reply,undefined,optional?{}:{[profile('b')]:[profile('a')]});
    result=await session.evaluate(pair.response,pair.questionnaire);
    expect(result.responseSource).toBe('next-question');
   };
   await edit('a','yes');
   if(!optional){expect(result.response.status).toBe('in-progress');await edit('b','yes');}
   expect(result.activities).toEqual(['Met']);
   expect(result.response.status).toBe('completed');
   if(optional){
    expect(result.response.item.find(i=>i.definition===def('b')).answer).toBeUndefined();
    continue;
   }
   await edit('a','no');
   expect(result.activities).toEqual(['Unmet']);
   expect(result.response.item.find(i=>i.definition===def('b'))).toBeUndefined();
   await edit('a','yes');
   expect(result.response.status).toBe('in-progress');
   expect(result.response.item.find(i=>i.definition===def('b')).answer).toBeUndefined();
   await edit('b','no');expect(result.activities).toEqual(['Unmet']);
   await edit('b',null);expect(result.response.status).toBe('in-progress');
  }
  // An order read only as a guard must survive the submission of a different answer.
  const makeSession=(path,resources)=>{
   const emitted=emitCrlBundle(path,{localReview:true});
   const plan=emitted.bundle.entry.map(e=>e.resource).find(r=>r.resourceType==='PlanDefinition'&&r.type?.coding?.some(c=>c.code==='workflow-definition')).id;
   const runner=nativeInteractiveRunner((request,options)=>applySession(request,{...options,limits:{maxHeapMb:512}}),dir);
   const session=new InteractiveSession(emitted.bundle,plan,runner,'dtr',emitted.dtrSources);
   session.reset({...initial,bundle:data(initial.bundle.entry[0].resource,...resources(emitted.bundle))});
   return session;
  };
  const collision=join(dir,'collision');
  cpSync(resolve(import.meta.dirname,'../../crl/test/acceptance/passive-retention/progressive'),collision,{recursive:true});
  const policy=join(collision,'src/crl/synthetic-interview.crl');
  writeFileSync(policy,readFileSync(policy,'utf8').replace('urn:synthetic:request','urn:synthetic:four-answers').replace('`included`','`true`'));
  const progressive=makeSession(policy,
    ()=>[{...initial.bundle.entry[1].resource,code:{coding:[{system:'urn:synthetic:four-answers',code:'true'}]}}]);
  const first=await progressive.evaluate();
  expect(first.response.item.map(i=>i.text)).toEqual(['Synthetic G?']);
  const submitted=structuredClone(first.response);
  submitted.item[0].answer=[{valueCoding:{system:'urn:synthetic:four-answers',code:'true'}}];
  const continued=await progressive.evaluate(submitted);
  expect(continued.activities).toEqual([]);
  expect(continued.response.item.map(i=>i.text)).toEqual(['Synthetic G?','Synthetic A?']);

  // A same-day, date-only raw Observation must not compete with its own prefilled answer.
  const raw=join(dir,'raw');
  mkdirSync(join(raw,'src/crl'),{recursive:true});
  writeFileSync(join(raw,'package.json'),JSON.stringify({name:'quantity',version:'0.0.0',private:true,
    crl:{canonicalBase:'https://example.org/question-unit',date:'2026-11-01'}}));
  const source=join(raw,'src/crl/policy.crl');
  writeFileSync(source,questionUnitSource());
  const quantity=makeSession(source,b=>{
    const system=b.entry.map(e=>e.resource).find(r=>r.resourceType==='CodeSystem'&&r.concept?.some(c=>c.code==='bmi')).url;
    return [{resourceType:'Observation',id:'prior',status:'final',subject:{reference:subject},
      code:{coding:[{system,code:'bmi'}]},effectiveDateTime:'2025-06-06',valueQuantity:{value:40,unit:'kg/m2'}}];
  });
  const populated=await quantity.evaluate();
  expect(populated.activities).toEqual(['Above']);
  const echoed=await quantity.evaluate({...populated.response,authored:'2025-06-06T13:00:00Z'});
  expect(echoed.activities).toEqual(['Above']);
  expect(echoed.response.status).toBe('completed');
  expect(echoed.response.item[0].answer[0].valueQuantity.value).toBe(40);
 } finally {await shutdownNativeRuntime();rmSync(dir,{recursive:true,force:true});}
},600000);
