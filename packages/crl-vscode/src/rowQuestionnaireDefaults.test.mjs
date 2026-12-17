// REFACTOR:grounded: list policies use saved pairs. Legacy CEL still supplies live defaults.
import {it,expect} from 'vitest';
import {resolve,join} from 'node:path';
import {cpSync,mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolveCelSuite,buildSuiteExecutionModel,emitCelSuite,buildProducerInputs,editSelectedCases} from '@smile-digital-health/crl';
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
 copy('src/cel');
 copy('tests/results');
 const baseline=join(policy,'src/cel/mv/default.json');
 const bytes=readFileSync(baseline,'utf8');
 const ids=JSON.parse(bytes).caseIds;
 const other='mixed-session-upper-met';
 expect(ids).not.toContain(other);
 const inventory=resolveCelSuite(policy,'regression').suite;
 const forms=new SavedRowDefaults();
 const verified=forms.inventory(inventory).index;
 expect(verified.eligible.has(other)).toBe(true);
 const first=resolveCelSuite(policy).suite.caseLists.selected;
 const order=[other,...ids];
 expect(editSelectedCases(policy,{expectedCaseIds:first,caseIds:order})).toMatchObject({ok:true});
 const current=resolveCelSuite(policy).suite;
 const scenarios=buildSuiteExecutionModel(current).scenarios.scenarios;
 expect(scenarios.map(s=>s.case.caseId)).toEqual(order);
 // Both metadata files launch the current selection, including a control from the other library.
 for(const entry of [policy,baseline,join(policy,'src/cel/mv/selected.json')]){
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
  expect(form.current()).toBe(true);
 }
 expect(editSelectedCases(policy,{expectedCaseIds:order,caseIds:ids})).toMatchObject({ok:true});
 expect(resolveCelSuite(policy).suite.caseLists.selected).toEqual(ids);
 expect(readFileSync(baseline,'utf8')).toBe(bytes);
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
