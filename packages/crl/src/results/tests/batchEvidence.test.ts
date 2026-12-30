// REFACTOR:grounded: large batches get the same byte checks as small batches, including after staging failures.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';
import { batchEvidenceJsonSchema, BatchEvidenceWriter, REGRESSION_EVIDENCE_MIB, validateEvidenceRoot } from '../batchEvidence';
import { runOneCase } from '../runProducer';
import { DTR_SHA256 } from '../driver';
import { DEFAULT_BOUNDS } from '../spawn';
import type { ProducerCaseInput } from '../caseInput';
import type { OwnedProcessResult } from '../ownedProcess';
import { emitResultDefinitionClosure } from '../definitionClosure';
import { CODED_SOURCE_POLICY } from '../../authoring-kit/codedSourceExample';

const control=vi.hoisted(()=>({failFile:'',partialFile:'',failRename:false,simulateLarge:false,skipped:0,renames:0}));
vi.mock('node:fs',async original=>{
  const fs=await original<typeof import('node:fs')>();
  return {...fs,writeFileSync:(...args:Parameters<typeof fs.writeFileSync>)=>{
    if (control.simulateLarge && String(args[0]).includes(path.sep + 'cases' + path.sep)) {
      control.skipped += (args[1] as Buffer).length;
      return;
    }
    if(control.failFile&&String(args[0]).endsWith(control.failFile))throw new Error('capture disk failure');
    if(control.partialFile&&String(args[0]).endsWith(control.partialFile)){fs.writeFileSync(args[0],Buffer.from(args[1] as string).subarray(0,40),args[2]);throw new Error('partial write');}
    return fs.writeFileSync(...args);
  },renameSync:(...args:Parameters<typeof fs.renameSync>)=>{
    control.renames++;
    if (control.failRename || control.failFile === 'once.tmp') {
      control.failFile = '';
      throw new Error('rename failure');
    }
    return fs.renameSync(...args);
  }};
});
let parent:string,source:string,out:string;
const input=(id:string):ProducerCaseInput=>({caseName:'Same name',caseId:id,sourceFile:id+'.cel',compartmentDir:'patient/'+id,compartmentId:id,subjectReference:'Patient/'+id,resources:[]});
const validate=new AjvJsonSchemaValidator().getValidator(batchEvidenceJsonSchema as never);
const hash=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');
const params=(form=true)=>({resourceType:'Parameters',parameter:[{name:'return',resource:{resourceType:'Bundle',entry:[
  {resource:{resourceType:'Task',id:'actual-task',status:'requested',code:{text:'ACTUAL, NOT EXPECTATION'}}},
  ...(form?[{resource:{resourceType:'Questionnaire',id:'q',item:[]}},{resource:{resourceType:'QuestionnaireResponse',id:'qr'}}]:[]),
]}}]});
const result=(value:Record<string,unknown>=params()):OwnedProcessResult=>{
  const bytes=Buffer.from(JSON.stringify(value));
  return {stdout:bytes.toString(),stderr:'',status:0,cleanupConfirmed:true,outputCapture:{origin:'worker-job-files',workerPid:123,status:{kind:'worker-request',code:0},
    stdout:{bytes,observedBytes:bytes.length,retained:'all',complete:true},stderr:{bytes:Buffer.alloc(0),observedBytes:0,retained:'all',complete:true}}};
};
beforeEach(()=>{parent=mkdtempSync(path.join(tmpdir(),'batch-evidence-'));source=path.join(parent,'source');out=path.join(parent,'out');mkdirSync(source);mkdirSync(out);control.failFile='';control.partialFile='';control.failRename=false;});
afterEach(()=>{control.failFile='';control.partialFile='';control.failRename=false;control.simulateLarge=false;control.skipped=0;control.renames=0;rmSync(parent,{recursive:true,force:true});});
function writer(inputs=[input('a')],limits?:{artifactBytes:number;batchBytes:number},dtr=false){
  const root=validateEvidenceRoot(path.join(parent,'evidence'),[source,out]);
  const w=new BatchEvidenceWriter(root,{producerVersion:'test',suite:dtr?'regression':'mv',useCase:'prior-auth',inputClock:'2026-11-09T00:00:00Z'},inputs,limits);
  w.definitions([{resourceType:'PlanDefinition',id:'policy'}],{'L.cql':'library L'},'a'.repeat(64),'policy',[]);
  w.runtime({engineJarSha256:'engine',nativeMode:'worker',...(dtr?{questionnaireMode:'dtr',dtrSha256:DTR_SHA256}:{})},'b'.repeat(64));
  return w;
}
function repo(){const file=path.join(parent,'repository.json');writeFileSync(file,Buffer.from('{"resourceType":"Bundle","entry":[]}\n'));return file;}
const evaluation=(id='a')=>({caseName:'Same name',sourceFile:id+'.cel',caseId:id,compartmentDir:'patient/'+id,state:'generated' as const});

// @kit canonical-decision-terminal:projected-evidence-schema
it('validates an actual projected batch index and rejects incomplete projection metadata',()=>{
  writeFileSync(path.join(source,'package.json'),JSON.stringify({name:'schema-handoff',version:'1.0.0',description:'Synthetic',crl:{canonicalBase:'https://example.org/schema'}}));
  const file=path.join(source,'policy.crl');
  writeFileSync(file,'library "Schema".\nconcept "A": - shape is Record. - type is Observation. - value type is boolean. - code is `a`. - shape reduction is most recent.\ndecision "Root":\n- when "A" then use decision canonical `https://example.org/PlanDefinition/parent`.\n');
  const closure=emitResultDefinitionClosure(file,{date:'2026-11-22'},'mv');
  expect(closure.emitted.success).toBe(true);expect(closure.projection).toBeDefined();
  const w=new BatchEvidenceWriter(validateEvidenceRoot(path.join(parent,'evidence'),[source,out]),{producerVersion:'test',suite:'mv',useCase:'prior-auth',inputClock:'2026-11-22T00:00:00Z'},[input('a')]);
  w.definitions(closure.definitions,closure.cql,closure.definitionClosureSha256!,'schema-handoff',[file],closure.projection);
  const index=JSON.parse(readFileSync(w.indexPath,'utf8'));
  expect(index.localReview).toEqual(closure.projection);expect(validate(index).valid).toBe(true);
  for(const mutate of [(p:any)=>delete p.executionDefinitionClosureSha256,(p:any)=>p.actions[0].kind='unknown',(p:any)=>delete p.actions[0].conditions,(p:any)=>p.mode='unknown',(p:any)=>p.actions=[]]){
    const bad=structuredClone(index);mutate(bad.localReview);expect(validate(bad).valid).toBe(false);
  }
});

// @kit produce-results:raw-same-call-evidence
it('indexes exact same-call repository/native Task bytes with duplicate case-name disambiguation',()=>{
  const w=writer([input('a'),input('b')]),repository=repo();
  for(let i=0;i<2;i++){
    const capture=w.begin(i,input(i?'b':'a'),'policy',repository);capture.request({dataBundle:null,dataLocation:'repository'});
    capture.result(result(),params(),{startedAt:'s',finishedAt:'f',elapsedMs:1},'worker');expect(validate(JSON.parse(readFileSync(w.indexPath,'utf8'))).valid).toBe(true);w.finishCase(i,evaluation(i?'b':'a'));
  }
  const receipt=w.finish();expect(receipt.complete).toBe(true);
  const bytes=readFileSync(receipt.indexPath),index=JSON.parse(bytes.toString());expect(hash(bytes)).toBe(receipt.sha256);expect(validate(index).valid).toBe(true);
  expect(new Set(index.cases.map((c:any)=>c.captureId)).size).toBe(2);
  for(const row of index.cases){
    for(const file of Object.values(row.files) as any[]){const b=readFileSync(path.join(w.root,file.path));expect(hash(b)).toBe(file.sha256);expect(b.length).toBe(file.bytes);}
    expect(readFileSync(path.join(w.root,row.files.repository.path))).toEqual(readFileSync(repository));
    expect(JSON.parse(readFileSync(path.join(w.root,row.files.parameters.path),'utf8')).parameter[0].resource.entry[0].resource.id).toBe('actual-task');
    expect(row.native.statusKind).toBe('worker-request');
  }
});

// @kit produce-results:evidence-failure-separation
it('a capture-write failure preserves successful clinical outputs and makes exactly one native call',async()=>{
  const w=writer(),repository=repo(),capture=w.begin(0,input('a'),'policy',repository),run=vi.fn(async()=>result());
  control.failFile='stdout.bin';
  const entry=await runOneCase({javaExe:'unused',engineJarPath:'unused.jar',bounds:DEFAULT_BOUNDS,planDefinitionId:'policy',artifactRoot:out,evidence:capture,runtime:{mode:'worker',pid:123,run}},
    {caseName:'Same name',compartmentId:'a',subjectReference:'Patient/a',repoPath:repository});
  expect(run).toHaveBeenCalledTimes(1);expect(run.mock.calls[0]?.[1]).toMatchObject({captureOutput:true});
  expect(entry.state).toBe('generated');expect(entry.artifacts).toHaveLength(2);
  expect(entry.artifacts!.every(a=>existsSync(path.join(out,a.path)))).toBe(true);
  w.finishCase(0,entry);const receipt=w.finish();expect(receipt.complete).toBe(false);expect(receipt.errors.join()).toContain('capture disk failure');
  expect(w.index.cases[0].evaluation?.state).toBe('generated');
});

// REFACTOR:grounded. One saved case is one driver job, even when it performs both DTR operations.
const dtrWriter=()=>writer(undefined,undefined,true);
// REFACTOR:grounded. A handoff can end a no-form case, but only a submitted
// pair has completion evidence to persist on the case and captured evaluation.
it.each([true,false])('persists submitted handoff evidence only with a form (form %s)',async form=>{
  const w=dtrWriter(),repository=repo(),subject={reference:'Patient/a'};
  writeFileSync(repository+'.sources','[]');
  const capture=w.begin(0,input('a'),'policy',repository,'dtr');
  const plan='https://example.org/PlanDefinition/policy',url='https://example.org/Questionnaire/policy';
  const target='https://example.org/PlanDefinition/RX-104|1.0';
  const localReview={mode:'local-canonical-terminals' as const,sourceDefinitionClosureSha256:'a'.repeat(64),
    executionDefinitionClosureSha256:'b'.repeat(64),actions:[{kind:'canonical-terminal' as const,
      definitionCanonical:plan,library:'Demo',decision:'Route',nodeId:'node',actionId:'transfer',target,conditions:[]}]};
  const resources=[{resourceType:'RequestGroup',subject,id:'policy',instantiatesCanonical:[plan],action:[{id:'transfer'}]},
    ...(form?[{resourceType:'Questionnaire',id:'policy',url},{resourceType:'QuestionnaireResponse',id:'qr',
      subject,status:'in-progress',questionnaire:url}]:[])];
  const run=async()=>result({resourceType:'Parameters',parameter:[{name:'dtr-operation',valueCode:'dtr-case'},
    {name:'return',resource:{resourceType:'Bundle',entry:resources.map(resource=>({resource}))}}]});
  const entry=await runOneCase({javaExe:'unused',engineJarPath:'unused.jar',bounds:DEFAULT_BOUNDS,planDefinitionId:'policy',
    dtrJar:'service.jar',dtrCaseSplit:1,localReview,runtime:{mode:'worker',pid:123,run},artifactRoot:out,evidence:capture},
    {caseName:'Same name',compartmentId:'a',subjectReference:subject.reference,repoPath:repository});
  w.finishCase(0,entry);
  expect(w.finish().complete).toBe(true);
  expect(w.index.cases[0].evaluation).toEqual(entry);
  expect(entry).toMatchObject({state:form?'generated':'no-questionnaire',terminal:true,actualDisposition:target});
  expect(entry.canonicalHandoff).toEqual(form?{target,path:['transfer']}:undefined);
});

async function captureDtr(echoes: string[], failCopy=false) {
  const w=dtrWriter(), repository=repo(), supplied=Buffer.from('[["urn:example:question"]]\n');
  writeFileSync(repository+'.sources',supplied);
  if (failCopy) control.failFile='repository.json.sources';
  const capture=w.begin(0,input('a'),'policy',repository,'dtr');
  const value=params();
  const response={...value,parameter:[...value.parameter,...echoes.map(valueCode=>({name:'dtr-operation',valueCode}))]};
  const run=vi.fn(async()=>result(response));
  const options={javaExe:'unused',engineJarPath:'unused.jar',bounds:DEFAULT_BOUNDS,planDefinitionId:'policy',
    dtrJar:'service.jar',dtrCaseSplit:1,runtime:{mode:'worker' as const,pid:123,run}};
  const patient={caseName:'Same name',compartmentId:'a',subjectReference:'Patient/a',repoPath:repository};
  const entry=await runOneCase({...options,artifactRoot:out,evidence:capture},patient);
  expect(run).toHaveBeenCalledTimes(1);
  w.finishCase(0,entry);
  const receipt=w.finish(), row=w.index.cases[0];
  expect(validate(JSON.parse(readFileSync(receipt.indexPath,'utf8'))).valid).toBe(true);
  expect(row.evaluation).toEqual(entry);
  const bytes=(name:string)=>readFileSync(path.join(w.root,row.files[name].path));
  expect(bytes('stdout')).toEqual(Buffer.from(JSON.stringify(response)));
  return {entry,receipt,row,bytes,supplied,options,patient};
}

it('describes the DTR case split and preserves the supplied profiles without changing the evaluation',async()=>{
  const {entry,receipt,row,bytes,supplied,options,patient}=await captureDtr(['dtr-case']);
  expect(receipt.complete).toBe(true);
  expect(row.captureState).toBe('complete');
  expect(bytes('dtrSources')).toEqual(supplied);
  expect(row.files.dtrSources.sha256).toBe(hash(supplied));
  expect(JSON.parse(bytes('request').toString())).toMatchObject({
    operation:'dtr-case',dataBundle:{type:'collection',firstEntry:1},args:expect.arrayContaining(['--dtr-case=1']),
  });
  expect(entry.state).toBe('generated');
  expect(entry.terminal).toBe(true); // Unlabelled Task, no actualDisposition needed.
  const without=await runOneCase({...options,artifactRoot:path.join(parent,'control')},patient);
  expect(options.runtime.run).toHaveBeenCalledTimes(2);
  expect(without).toEqual(entry);
});

it('preserves the primary native failure when a timed-out DTR job emits no Parameters',()=>{
  const w=dtrWriter(), repository=repo();
  writeFileSync(repository+'.sources','[]');
  const capture=w.begin(0,input('a'),'policy',repository,'dtr');
  capture.result({...result(),failure:'timeout'},undefined,{startedAt:'s',finishedAt:'f',elapsedMs:1},'worker');
  expect(w.index.cases[0].native?.failure).toBe('timeout');
  expect(w.index.cases[0].reason).not.toContain('DTR case result');
  expect(w.finish().complete).toBe(false);
});

it('losing the DTR evidence copy makes capture incomplete without failing the native result',async()=>{
  const {entry,receipt,row}=await captureDtr(['dtr-case'],true);
  expect(entry.state).toBe('generated');
  expect(receipt.complete).toBe(false);
  expect(row.captureState).toBe('incomplete');
  expect(receipt.errors.join()).toContain('capture disk failure');
});

it.each([[],['next-question'],['dtr-case','dtr-case'],['dtr-case','next-question']].map(echoes=>({echoes})))(
  'preserves the bytes but rejects an invalid DTR echo list $echoes',async({echoes})=>{
    const {entry,receipt,row}=await captureDtr(echoes);
    expect(entry.state).toBe('failed');
    expect(receipt.complete).toBe(false);
    expect(row.captureState).toBe('incomplete');
  });

it('capture-off retains the old invocation options and clinical shape',async()=>{
  const run=vi.fn(async()=>result()),repository=repo();
  const entry=await runOneCase({javaExe:'unused',engineJarPath:'unused.jar',bounds:DEFAULT_BOUNDS,planDefinitionId:'policy',artifactRoot:out,runtime:{mode:'worker',run}},
    {caseName:'Same name',compartmentId:'a',subjectReference:'Patient/a',repoPath:repository});
  expect(run).toHaveBeenCalledTimes(1);expect(run.mock.calls[0]?.[1]).not.toHaveProperty('captureOutput');expect(entry.state).toBe('generated');
});

// REFACTOR:grounded. A missing source can pause before there is a local question.
function sourceControl() {
  const expression={language:'text/cql-identifier',expression:'CRL branch Ref L39C7'};
  const guard={kind:'applicability',expression};
  const plan={id:'policy',url:'urn:test:policy',version:'1',action:[{condition:[guard],action:[{input:[{type:'Observation'}]}]}]};
  const outcome={url:'http://hl7.org/fhir/uv/cpg/StructureDefinition/cpg-action-condition-result',
    extension:[{url:'http://hl7.org/fhir/StructureDefinition/data-absent-reason',valueCode:'asked-unknown'}]};
  const group={resourceType:'RequestGroup',id:plan.id,instantiatesCanonical:['urn:test:policy|1'],
    subject:{reference:'Patient/a'},action:[{condition:[{...guard,extension:[outcome]}]}]};
  const response={resourceType:'Parameters',parameter:[{name:'dtr-operation',valueCode:'dtr-case'},
    {name:'return',resource:{resourceType:'Bundle',entry:[{resource:group}]}}]};
  return {plan,group,response};
}
async function savedControl({plan,response}:ReturnType<typeof sourceControl>,listMode:boolean,capture:boolean) {
  const repository=repo(), w=capture ? dtrWriter() : undefined;
  writeFileSync(repository+'.sources','[]');
  const run=vi.fn(async()=>result(response));
  const entry=await runOneCase({javaExe:'unused',engineJarPath:'unused.jar',bounds:DEFAULT_BOUNDS,planDefinitionId:'policy',
    dtrJar:'service.jar',dtrPlan:plan,dtrCaseSplit:1,listMode,artifactRoot:out,runtime:{mode:'worker',run},
    evidence:w?.begin(0,input('a'),'policy',repository,'dtr')},
    {caseName:'Same name',compartmentId:'a',subjectReference:'Patient/a',repoPath:repository});
  expect(run).toHaveBeenCalledTimes(1);
  if(w) {
    w.finishCase(0,entry);
    expect(w.finish().complete).toBe(true);
    expect(w.index.cases[0].evaluation).toEqual(entry);
  }
  return entry;
}

it.each([[true,true],[false,true],[true,false],[false,false]])(
  'records a source guard with no form and no disposition (list %s, capture %s)',async(list,capture)=>{
    const entry=await savedControl(sourceControl(),list,capture);
    expect(entry).toMatchObject({state:'no-questionnaire',reason:'engine offered no questionnaire for this path'});
    expect(entry).not.toHaveProperty('artifacts');
    expect(entry).not.toHaveProperty('actualDisposition');
    expect(entry.terminal).toBe(false);
  });

it.each([[true,true],[false,true],[true,false],[false,false]])(
  'rejects a stray response on an apparent no-form case (list %s, capture %s)',async(list,capture)=>{
    const c=sourceControl();
    Object.assign(c.group,{contained:[{resourceType:'QuestionnaireResponse'}]});
    expect((await savedControl(c,list,capture)).state).toBe('failed');
  });

it.each([[true,'Task'],[false,'Task'],[true,'RequestGroup'],[false,'RequestGroup']] as const)(
  'rejects a contained activity or group (capture %s, resource %s)',async(capture,resourceType)=>{
    const c=sourceControl();
    Object.assign(c.group,{contained:[{resourceType,id:'stray',status:'requested'}]});
    expect((await savedControl(c,true,capture)).state).toBe('failed');
  });

it.each(['lost form','first wrapper','empty group','other plan','other subject','other condition','duplicate result','false sibling',
  'unknown parent','linked group','extra response','error outcome'])('rejects an unproven no-form case (%s)',async kind=>{
  const c=sourceControl(),action=c.group.action[0],condition=action.condition[0];
  switch(kind) {
    case 'lost form': Object.assign(c.plan.action[0],{input:[{type:'Observation'}]}); break;
    case 'first wrapper': Object.assign(c.plan,{action:[{action:c.plan.action}]}); break;
    case 'empty group': c.group.action=[]; break;
    case 'other plan': c.group.instantiatesCanonical=['urn:test:other|1']; break;
    case 'other subject': c.group.subject.reference='Patient/b'; break;
    case 'other condition': condition.expression={...condition.expression,expression:'unrelated'}; break;
    case 'duplicate result': condition.extension.push(condition.extension[0]); break;
    case 'false sibling': action.condition.push(Object.assign({...condition},{extension:[{url:condition.extension[0].url,valueBoolean:false}]})); break;
    case 'unknown parent': Object.assign(action,{action:[structuredClone(action)]}); break;
    case 'linked group': Object.assign(action,{resource:{reference:'RequestGroup/delegated'}}); break;
    case 'extra response': Object.assign(c.response,{parameter:[...c.response.parameter,{name:'other',resource:{resourceType:'QuestionnaireResponse'}}]}); break;
    case 'error outcome': Object.assign(c.group,{contained:[{resourceType:'OperationOutcome',issue:[{severity:'error'}]}]}); break;
  }
  expect((await savedControl(c,false,false)).state).toBe('failed');
});

// @kit produce-results:ordered-source-pause
it.each(['all unknown','missing','extra','reordered','question','false','mixed value','nested result','linked activity'])(
  'checks the entire flat list of source guards (%s)',async kind=>{
    const c=sourceControl(),planned=c.plan.action,returned=c.group.action;
    planned.push(structuredClone(planned[0]));
    returned.push(structuredClone(returned[0]));
    planned[1].condition[0].expression.expression=returned[1].condition[0].expression.expression='CRL branch Ref L40C7';
    const outcome=returned[1].condition[0].extension[0];
    switch(kind) {
      case 'missing': returned.pop(); break;
      case 'extra': returned.push(returned[1]); break;
      case 'reordered': returned.reverse(); break;
      case 'question': Object.assign(planned[1],{input:[{type:'Observation'}]}); break;
      case 'false': Object.assign(outcome,{valueBoolean:false,extension:undefined}); break;
      case 'mixed value': Object.assign(outcome,{valueString:'unproven'}); break;
      case 'nested result': Object.assign(returned[1],{action:[returned[0]]}); break;
      case 'linked activity': Object.assign(returned[1],{resource:{reference:'Task/other'}}); break;
    }
    const entry=await savedControl(c,true,true);
    if(kind==='all unknown') expect(entry).toMatchObject({state:'no-questionnaire',terminal:false});
    else expect(entry.state).toBe('failed');
  });

it('still pauses on a source guard that has a nested first group',async()=>{
  const c=sourceControl();
  Object.assign(c.plan.action[0],{extension:[{url:'http://hl7.org/fhir/StructureDefinition/cqf-applicabilityBehavior',valueString:'any'}]});
  expect(await savedControl(c,false,false)).toMatchObject({state:'no-questionnaire',terminal:false});
});

function firstSourceControl() {
  // Use the compiler's actual names and a downstream question below the paused branch.
  const file=path.join(source,'policy.crl');
  writeFileSync(path.join(source,'package.json'),JSON.stringify({name:'policy',version:'1.0.0',description:'Synthetic',crl:{canonicalBase:'https://example.org/synthetic'}}));
  writeFileSync(file,CODED_SOURCE_POLICY
    .replace('activity "Yes":','concept "Extra": - shape is Record. - type is Observation. - value type is boolean. - code is `extra`. - shape reduction is most recent.\nactivity "Yes":')
    .replace('then recommend activity "Yes".','then:\n  - when "Extra" then recommend activity "Yes".\n  - otherwise then recommend activity "No".\n  end.'));
  const closure=emitResultDefinitionClosure(file,{date:'2026-12-29'},'regression');
  expect(closure.emitted.success).toBe(true);
  const plan=closure.definitions.find(r=>r.resourceType==='PlanDefinition' && r.id==='policy') as any;
  const wrapper=plan.action[0], [first,other]=wrapper.action;
  expect(first.action[0].input).toHaveLength(1);
  const c=sourceControl(), result=c.group.action[0];
  result.condition[0].expression=structuredClone(first.condition[0].expression);
  const returned={extension:structuredClone(wrapper.extension),action:[result]};
  Object.assign(c.group,{instantiatesCanonical:[plan.url+'|'+plan.version],action:[returned]});
  return {control:{...c,plan},wrapper,first,other,returned,result};
}

// @kit produce-results:paired-source-pause
it.each(['source pause','other alternative','wrong complement','action guard','answerable','extra branch','wrong marker',
  'missing marker','guarded wrapper','extra root','wrong child','two returned','linked wrapper','linked child'])(
  'requires an emitted first branch and its otherwise for a partial source result (%s)',async kind=>{
    const {control,wrapper,first,other,returned,result}=firstSourceControl();
    switch(kind) {
      case 'other alternative': other.title='Other'; break;
      case 'wrong complement': other.condition[0].expression.expression='Not CRL branch Ref L1C1'; break;
      case 'action guard':
        first.condition[0].expression.expression=result.condition[0].expression.expression='CRL action Ref L1C1';
        other.condition[0].expression.expression='Not CRL action Ref L1C1';
        break;
      case 'answerable': first.input=first.action[0].input; break;
      case 'extra branch': wrapper.action.push(other); break;
      case 'wrong marker': wrapper.extension[0].valueString='all'; break;
      case 'missing marker': returned.extension=[]; break;
      case 'guarded wrapper': wrapper.condition=first.condition; break;
      case 'extra root': control.plan.action.push(first); break;
      case 'wrong child': result.condition[0].expression=other.condition[0].expression; break;
      case 'two returned': returned.action.push(result); break;
      case 'linked wrapper': Object.assign(returned,{resource:{reference:'RequestGroup/other'}}); break;
      case 'linked child': Object.assign(result,{resource:{reference:'Task/other'}}); break;
    }
    const entry=await savedControl(control,true,true);
    if(kind==='source pause') {
      expect(entry).toMatchObject({state:'no-questionnaire',terminal:false});
      expect(entry).not.toHaveProperty('actualDisposition');
      expect(entry).not.toHaveProperty('artifacts');
    } else expect(entry.state).toBe('failed');
  });

it('captures a no-form native Task without inventing a Questionnaire',async()=>{
  const w=writer(),repository=repo(),value=params(false);
  const entry=await runOneCase({javaExe:'unused',engineJarPath:'unused.jar',bounds:DEFAULT_BOUNDS,planDefinitionId:'policy',artifactRoot:out,evidence:w.begin(0,input('a'),'policy',repository),runtime:{mode:'worker',run:async()=>result(value)}},
    {caseName:'Same name',compartmentId:'a',subjectReference:'Patient/a',repoPath:repository});
  expect(w.index.cases[0].files).not.toHaveProperty('dtrSources');
  expect(entry.state).toBe('no-questionnaire');w.finishCase(0,entry);expect(w.finish().complete).toBe(true);
});

it.each(['timeout','cancelled','output-limit','cleanup-unconfirmed'] as const)('retains incomplete %s evidence separately from evaluation',failure=>{
  const w=writer(),capture=w.begin(0,input('a'),'policy',repo()),proc=result();proc.failure=failure;proc.cleanupConfirmed=failure!=='cleanup-unconfirmed';proc.outputCapture!.stdout.complete=false;
  capture.result(proc,undefined,{startedAt:'s',finishedAt:'f',elapsedMs:1},'worker');w.finishCase(0,{...evaluation(),state:'failed'});
  expect(w.finish().complete).toBe(false);expect(w.index.cases[0].native?.failure).toBe(failure);expect(w.index.cases[0].files.stdout).toBeDefined();
});

it('retains original non-UTF8 bytes and explicitly identifies derived parsed JSON',()=>{
  const w=writer(),capture=w.begin(0,input('a'),'policy',repo()),proc=result();const raw=Buffer.from([0xff,0xfe,0,0x61]);proc.outputCapture!.stderr={bytes:raw,observedBytes:raw.length,retained:'all',complete:true};
  capture.result(proc,params(),{startedAt:'s',finishedAt:'f',elapsedMs:1},'worker');w.finishCase(0,evaluation());expect(w.finish().complete).toBe(true);
  expect(readFileSync(path.join(w.root,w.index.cases[0].files.stderr.path))).toEqual(raw);
});

// @kit produce-results:evidence-no-replay
it('retained successes and unexecuted cases remain unavailable, without new native calls',()=>{
  const w=writer([input('a'),input('b')]);w.finishCase(0,{...evaluation(),reused:true});w.finishCase(1,{...evaluation('b'),state:'not-run'});
  expect(w.finish().complete).toBe(false);expect(w.index.cases.map(c=>c.captureState)).toEqual(['unavailable','unavailable']);expect(w.index.cases[0].reason).toContain('not evaluated again');
});

it('artifact and batch-budget exhaustion leave an incomplete receipt',()=>{
  const w=writer(undefined,{artifactBytes:10000,batchBytes:16000});const capture=w.begin(0,input('a'),'policy',repo());
  capture.request({large:'x'.repeat(10001)});capture.result(result(),params(),{startedAt:'s',finishedAt:'f',elapsedMs:1},'worker');w.finishCase(0,evaluation());
  expect(w.finish().complete).toBe(false);expect(w.index.errors.join()).toContain('limit exceeded');
});

it('initial and interrupted indexes cannot masquerade as complete',()=>{
  const w=writer();expect(JSON.parse(readFileSync(w.indexPath,'utf8'))).toMatchObject({state:'running',complete:false});w.begin(0,input('a'),'policy',repo());
  expect(JSON.parse(readFileSync(w.indexPath,'utf8'))).toMatchObject({state:'running',complete:false});
});

it('refuses an unaffordable inventory before creating the root', () => {
  expect(() => writer([{ ...input('a'), caseName: '雪'.repeat(300) }], { artifactBytes: 5000, batchBytes: 2500 })).toThrow('inventory');
  expect(existsSync(path.join(parent, 'evidence'))).toBe(false);
});

it('reserves an exact incomplete inventory when the full terminal index cannot fit', () => {
  const row = { ...input('a'), caseName: 'λ雪\\n"'.repeat(8) };
  const w = writer([row], { artifactBytes: 12000, batchBytes: 40000 });
  w.finishCase(0, { ...evaluation(), reason: 'x'.repeat(13000) });
  const receipt = w.finish(), bytes = readFileSync(receipt.indexPath);
  const index = JSON.parse(bytes.toString());
  expect(validate(index).valid).toBe(true);
  expect(index).toMatchObject({ state: 'finished', complete: false, errors: receipt.errors,
    cases: [{ caseName: row.caseName, caseId: 'a', captureState: 'incomplete', inputSha256: expect.stringMatching(/^[0-9a-f]{64}$/) }] });
  expect(receipt.errors.join()).toContain('limit exceeded');
  expect(receipt.sha256).toBe(hash(bytes));
});

it('charges a failed checkpoint, stops checkpointing and still publishes after payload exhaustion', () => {
  const cases = Array.from({length: 64}, (_, i) => input(String(i)));
  const w = writer(cases, { artifactBytes: 120000, batchBytes: 240000 });
  const repository = repo();
  control.failRename = true;
  const before = control.renames;
  cases.forEach((c, index) => {
    w.begin(index, c, 'policy', repository).request({ bytes: 'x'.repeat(10000) });
    w.finishCase(index, evaluation(String(index)));
    if (index === 31) control.failRename = false;
  });
  expect(control.renames).toBe(before + 1);
  expect(w.index.errors.join()).toContain('limit exceeded');
  expect(w.index.errors.join()).toContain('rename failure');
  const receipt = w.finish(), bytes = readFileSync(receipt.indexPath);
  expect(receipt).toMatchObject({ complete: false, sha256: hash(bytes) });
  expect(JSON.parse(bytes.toString())).toMatchObject({ state: 'finished', errors: receipt.errors });
  expect(validate(JSON.parse(bytes.toString())).valid).toBe(true);
});

it('retains all descriptors and reports the cause on a transient final rename failure', () => {
  const w = writer();
  w.begin(0, input('a'), 'policy', repo());
  control.failFile = 'once.tmp';
  const receipt = w.finish(), bytes = readFileSync(receipt.indexPath);
  expect(receipt).toMatchObject({ complete: false, sha256: hash(bytes), errors: ['Error: rename failure'] });
  expect(JSON.parse(bytes.toString())).toMatchObject({ state: 'finished', errors: receipt.errors,
    cases: [{ files: { repository: expect.anything() } }] });
});

it('omits the receipt hash when no final rename succeeds', () => {
  const w = writer();
  control.failRename = true;
  const receipt = w.finish();
  expect(receipt.complete).toBe(false);
  expect(receipt.sha256).toBeUndefined();
  expect(JSON.parse(readFileSync(w.indexPath,'utf8')).state).toBe('running');
});

// @kit produce-results:batch-capacity
it('accounts for 417 large synthetic repositories with bounded checkpoint writes and two no-form controls', () => {
  const cases = Array.from({length: 417}, (_, i) => input('large-' + i));
  const w = writer(cases, { artifactBytes: 64 * 1024 ** 2, batchBytes: REGRESSION_EVIDENCE_MIB * 1024 ** 2 });
  const repository = repo();
  writeFileSync(repository, Buffer.alloc(1519710, 32));
  control.simulateLarge = true; // Exercise actual hashing and byte accounting without retaining 700+ MiB in test scratch.
  for (const [i, c] of cases.entries()) {
    const capture = w.begin(i, c, 'policy', repository);
    const parameters = { ...params(i < 415), padding: 'x'.repeat(141464) };
    capture.request({ repository });
    capture.result(result(parameters), parameters, { startedAt: 's', finishedAt: 'f', elapsedMs: 1 }, 'worker');
    w.finishCase(i, { ...evaluation(c.caseId), state: i < 415 ? 'generated' : 'no-questionnaire' });
  }
  const receipt = w.finish();
  expect(receipt.complete).toBe(true);
  expect(control.skipped).toBeGreaterThan(700 * 1024 ** 2);
  expect(control.renames).toBe(4 + Math.floor(cases.length / 32));
  const index = JSON.parse(readFileSync(receipt.indexPath, 'utf8'));
  expect(validate(index).valid).toBe(true);
  expect(index.cases).toHaveLength(417);
  expect(index.cases.filter((row: any) => row.evaluation.state === 'no-questionnaire')).toHaveLength(2);
}, 60000);

it('refuses existing, relative, overlapping and linked roots before dispatch',()=>{
  for(const root of ['relative',source,path.join(source,'capture'),parent])expect(()=>validateEvidenceRoot(root,[source,out])).toThrow();
  const link=path.join(parent,'alias');symlinkSync(source,link,process.platform==='win32'?'junction':'dir');expect(()=>validateEvidenceRoot(path.join(link,'capture'),[source,out])).toThrow();
});

it('schema distinguishes missing, unsafe, corrupted and incomplete evidence from complete capture',()=>{
  const w=writer(),capture=w.begin(0,input('a'),'policy',repo());capture.request({dataBundle:null});
  capture.result(result(),params(),{startedAt:'s',finishedAt:'f',elapsedMs:1},'worker');w.finishCase(0,evaluation());w.finish();
  const copy=()=>JSON.parse(JSON.stringify(w.index));
  for(const mutate of [
    (x:any)=>{delete x.cases[0].files.stdout;},
    (x:any)=>{x.cases[0].files.stdout.path='../outside';},
    (x:any)=>{x.cases[0].files.stdout.sha256='corrupt';},
    (x:any)=>{x.cases[0].streams.stdout.complete=false;},
    (x:any)=>{x.state='running';},
    (x:any)=>{x.cases[0].native.failure='timeout';},
  ]){const value=copy();mutate(value);expect(validate(value).valid).toBe(false);}
});
it('pre-dispatch batch stop records every selected row as unavailable',()=>{
  const w=writer([input('a'),input('b')]);const receipt=w.finish('probe failed');
  expect(receipt.complete).toBe(false);expect(w.index.cases.every(c=>c.captureState==='unavailable'&&c.inputSha256.length===64)).toBe(true);
  expect(validate(w.index).valid).toBe(true);
});

it.each(['rename','partial'] as const)('retained disk bytes stay bounded after repeated %s failures',kind=>{
  const w=writer(undefined,{artifactBytes:12000,batchBytes:20000}),capture=w.begin(0,input('a'),'policy',repo());
  if(kind==='rename')control.failRename=true;else control.partialFile='request.json';
  for(let i=0;i<100;i++)capture.request({dataBundle:null});
  const receipt=w.finish();expect(receipt.complete).toBe(false);
  const size=(dir:string):number=>readdirSync(dir).reduce((sum,name)=>{const file=path.join(dir,name);return sum+(statSync(file).isDirectory()?size(file):statSync(file).size);},0);
  expect(size(w.root)).toBeLessThanOrEqual(20000);expect(receipt.errors.length).toBeGreaterThan(0);
});
