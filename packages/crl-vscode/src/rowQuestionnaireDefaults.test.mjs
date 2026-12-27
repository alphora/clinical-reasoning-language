// REFACTOR:grounded: list policies use saved pairs. Legacy CEL still supplies live defaults.
import {it,expect} from 'vitest';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {cpSync,mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolveCelSuite,buildSuiteExecutionModel,emitCelSuite,buildProducerInputs,editSelectedCases,savedCasesUseDtr} from '@smile-digital-health/crl';
import {searchExamples} from './caseReviewer';
import {SavedRowDefaults,rowQuestionnaireDefaults} from './rowQuestionnaireDefaults';
import {resolveLaunchTarget} from './policyLaunchTarget';
import {prepareInteractivePolicy} from './interactiveQuestionnaire';
const example=resolve(import.meta.dirname,'../../../examples/bleph-medical-validation');
function isolated(t) {
 const parent=mkdtempSync(join(tmpdir(),'bleph-review-'));
 t.onTestFinished(()=>rmSync(parent,{recursive:true,force:true}));
 const policy=join(parent,'bleph-medical-validation');
 const copy=(file,target=file)=>cpSync(join(example,file),join(policy,target),{recursive:true});
 copy('package.json');
 copy('src/crl');
 return {copy,policy};
}

it('opens two saved Bleph cases and adds a control from the other file without altering the baseline',t=>{
 const {copy,policy}=isolated(t);
 copy('src/cel');copy('src/medical-validation/case-examples');
 copy('tests/results');
 const baseline=join(policy,'src/cel/mv/default.json');
 const bytes=readFileSync(baseline,'utf8');
 // Isolate the starting selection from changes made in the F5 window.
 writeFileSync(join(policy,'src/medical-validation/case-examples/selected.json'),bytes);
 const ids=JSON.parse(bytes).caseIds;
 const other='mixed-session-upper-met';
 expect(ids).not.toContain(other);
 const inventory=resolveCelSuite(policy,'regression').suite;
 const forms=new SavedRowDefaults();
 const verified=forms.inventory(inventory).index;
 expect(verified.eligible.has(other)).toBe(true);
 expect(verified.reviewable.has(other)).toBe(true);
 const paused='upper-missing-procedure';
 expect(verified.eligible.has(paused)).toBe(true);
 expect(verified.reviewable.has(paused)).toBe(false);
 const first=resolveCelSuite(policy).suite.caseLists.selected;
 expect(editSelectedCases(policy,{expectedCaseIds:first,caseIds:[...first,paused]})).toMatchObject({ok:false,code:'ineligible'});
 const order=[other,...ids];
 expect(editSelectedCases(policy,{expectedCaseIds:first,caseIds:order})).toMatchObject({ok:true});
 const current=resolveCelSuite(policy).suite;
 const scenarios=buildSuiteExecutionModel(current).scenarios.scenarios;
 expect(scenarios.map(s=>s.case.caseId)).toEqual(order);
 // Both metadata files launch the current selection, including a control from the other library.
 for(const entry of [policy,baseline,join(policy,'src/medical-validation/case-examples/selected.json')]){
  expect(resolveLaunchTarget(entry)).toEqual({kind:'cel',celPath:join(policy,'src/cel/regression/medical-validation.cel')});
 }
 expect(()=>prepareInteractivePolicy(policy,{date:'2026-10-08'})).toThrow(/package crl.date/);
 const prepared=prepareInteractivePolicy(policy);
 for(const id of [other,'upper-pseudo-mrd-met','ptosis-mrd-met']){
  const scenario=scenarios.find(s=>s.case.caseId===id);
  const form=forms.load(policy,scenario,current.caseLists);
  expect(form.saved.executionSha256).toBe(prepared.executionDefinitionClosureSha256);
  expect(form.saved.qr.subject.reference).toBe(form.initial.subject);
  expect(form.saved.qr).toEqual(verified.load(id).qr);
  expect(form.saved.terminal).toBe(true);
  expect(form.current()).toBe(true);
 }
 expect(editSelectedCases(policy,{expectedCaseIds:order,caseIds:ids})).toMatchObject({ok:true});
 expect(resolveCelSuite(policy).suite.caseLists.selected).toEqual(ids);
 expect(readFileSync(baseline,'utf8')).toBe(bytes);
},90000);

it('keeps the DTR search filter when policy definitions are stale',t=>{
 const {copy,policy}=isolated(t);
 copy('src/cel');copy('src/medical-validation/case-examples');copy('tests/results');
 const manifest=join(policy,'tests/results/questionnaire-manifest-regression.json');
 const data=JSON.parse(readFileSync(manifest,'utf8'));
 data.provenance.definitionClosureSha256='0'.repeat(64);
 const suite=resolveCelSuite(policy,'regression').suite;
 const technical=['selected','other'].map(id=>({case:{caseId:id,name:id,sourceFile:'src/cel/regression/tests/controls.cel'},status:'pass',produced:[],tree:[]}));
 for(const mode of ['dtr',undefined]){
   data.provenance.questionnaireMode=mode;
   if(!mode)delete data.provenance.dtrSha256;
   writeFileSync(manifest,JSON.stringify(data));
   expect(()=>new SavedRowDefaults().inventory(suite)).toThrow(/definitions/);
   expect(searchExamples(technical,['selected'],savedCasesUseDtr(suite)).map(c=>c.id))
     .toEqual(mode?['selected']:['selected','other']);
 }
});

// REFACTOR:grounded: real artifacts and list edits, including a replacement that is itself valid.
it('isolates damaged answers while binding the displayed answers to the current case',t=>{
 const {copy,policy}=isolated(t);
 copy('src/cel');copy('src/medical-validation/case-examples');copy('tests/results');
 const manifest=join(policy,'tests/results/questionnaire-manifest-regression.json');
 const data=JSON.parse(readFileSync(manifest,'utf8'));
 const keep='upper-pseudo-mrd-met', damaged='ptosis-mrd-met', extra='mixed-session-upper-met';
 const current=resolveCelSuite(policy).suite;
 const rows=buildSuiteExecutionModel(current).scenarios.scenarios;
 const row=id=>rows.find(s=>s.case.caseId===id);
 const qr=id=>data.cases.find(c=>c.caseId===id).artifacts.find(a=>a.resourceType==='QuestionnaireResponse');
 const forms=new SavedRowDefaults();
 const opened=forms.load(policy,row(keep),current.caseLists);
 const ids=current.caseLists.selected;
 expect(ids).toContain(damaged);
 rmSync(join(policy,qr(damaged).path));
 expect(()=>forms.load(policy,row(damaged),current.caseLists)).toThrow(/missing|damaged/);
 data.provenance.crlVersion='previous';
 data.cases.push(null);
 writeFileSync(manifest,JSON.stringify(data));
 forms.invalidate();
 expect(opened.current()).toBe(true);
 const change=(expectedCaseIds,caseIds)=>editSelectedCases(policy,{expectedCaseIds,caseIds});
 const next=[...ids,extra], removed=next.filter(id=>id!==damaged);
 expect(change(ids,next)).toMatchObject({ok:true});
 expect(change(next,removed)).toMatchObject({ok:true});
 expect(change(removed,next)).toMatchObject({ok:false,code:'ineligible'});
 expect(opened.saved.matches()).toBe(true);
 const artifact=qr(keep), path=join(policy,artifact.path);
 const update=qr=>{
   const text=JSON.stringify(qr);
   writeFileSync(path,text);
   artifact.sha256=createHash('sha256').update(text).digest('hex');
   writeFileSync(manifest,JSON.stringify(data));
 };
 const refreshed=()=>forms.load(policy,row(keep),resolveCelSuite(policy).suite.caseLists);
 update({...opened.saved.qr,authored:'2026-10-15'});
 expect(opened.saved.matches()).toBe(false);
 expect(refreshed().saved.qr.authored).toBe('2026-10-15');
 update({...opened.saved.qr,subject:{reference:'Patient/someone-else'}});
 expect(refreshed).toThrow(/mismatched/);
 update({...opened.saved.qr,questionnaire:'urn:wrong'});
 expect(refreshed).toThrow(/mismatched/);
},90000);

it('loads one legacy Bleph row with exact patient/facts, pinned clock and no fabricated request',t=>{
 const {copy,policy}=isolated(t);
 const file='src/cel/mv/medical-validation.cel';
 copy('src/cel/regression/mv/medical-validation.cel',file);
 const cel=join(policy,file);
 const suite=resolveCelSuite(cel).suite,scenario=buildSuiteExecutionModel(suite).scenarios.scenarios[0],clock=new Date('2026-11-20T12:00:00Z');
 const actual=rowQuestionnaireDefaults(cel,scenario,clock),expected=buildProducerInputs(emitCelSuite(suite,clock).result).inputs.find(i=>i.compartmentDir===scenario.compartmentDir);
 expect(actual.bundle.entry.map(e=>e.resource)).toEqual(expected.resources.map(r=>r.body));expect(actual.subject).toBe(expected.subjectReference);
 expect(actual.bundle.entry.filter(e=>e.resource.resourceType==='Observation')).toHaveLength(6);
 expect(actual.bundle.entry.some(e=>e.resource.resourceType==='ServiceRequest')).toBe(false);
 expect(rowQuestionnaireDefaults(cel,scenario,clock)).toEqual(actual);
 expect(rowQuestionnaireDefaults(cel,{...scenario,case:{...scenario.case,sourceFile:undefined,caseId:undefined}},clock)).toEqual(actual);
 expect(()=>rowQuestionnaireDefaults(cel,{...scenario,case:{...scenario.case,sourceFile:'other'}},clock)).toThrow(/source-matched/);
 expect(()=>rowQuestionnaireDefaults(cel,{...scenario,compartmentDir:undefined},clock)).toThrow(/no emitted patient/);
});
