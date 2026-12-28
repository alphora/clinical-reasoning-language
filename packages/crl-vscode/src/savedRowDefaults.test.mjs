// REFACTOR:grounded: an MV case must stay bound to its saved inputs and form while Default opens.
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from "node:fs";
import {join,dirname} from "node:path";
import {tmpdir} from "node:os";
import {resolveCelSuite,suiteResultsManifestPath,openSavedCases} from "@smile-digital-health/crl";
import {SavedRowDefaults,rowQuestionnaireDefaults} from "./rowQuestionnaireDefaults";

vi.mock("@smile-digital-health/crl",async original=>({...await original(),openSavedCases:vi.fn()}));
let root,cel,lists,forms,index;
const manifest=suiteResultsManifestPath("regression");
const input={caseId:"alpha",caseName:"Example",sourceFile:"rows.cel",compartmentDir:"a",subjectReference:"Patient/alpha",
  resources:[{body:{resourceType:"Patient",id:"alpha"}}]};
const row={case:{name:input.caseName,caseId:input.caseId,sourceFile:input.sourceFile},compartmentDir:input.compartmentDir,
  status:'pass',tree:[],produced:[{actionKind:'recommend-activity',recommendation:'certify.Met'}]};
const pair={q:{resourceType:"Questionnaire",id:"q"},qr:{resourceType:"QuestionnaireResponse",subject:{reference:"Patient/alpha"}}};
function put(path,value){
  const file=join(root,path);
  mkdirSync(dirname(file),{recursive:true});
  writeFileSync(file,typeof value==="string"?value:JSON.stringify(value));
  return file;
}
beforeEach(()=>{
  root=mkdtempSync(join(tmpdir(),"saved-cases-"));
  put("package.json",{name:"example",version:"1.0.0"});
  put("src/crl/policy.crl",'library "Policy".\n');
  cel=put("src/cel/regression/rows.cel",'library "Examples".\ncovers "Policy".\n'+
    'fact "Subject":\n- name is "Test".\n- defined by "Patient".\n'+
    'case "Example":\n- id is "alpha".\n- subject is "Subject".\n'+
    'case "Other":\n- id is "beta".\n- subject is "Subject".\n');
  for(const file of ["src/cel/mv/default.json","src/medical-validation/case-examples/selected.json"])put(file,{schemaVersion:1,caseIds:["alpha"]});
  lists=resolveCelSuite(cel).suite.caseLists;
  forms=new SavedRowDefaults();
  // REFACTOR:grounded: the manifest snapshot can change independently from a saved pair.
  index={planDefinitionId:"plan",executionDefinitionClosureSha256:"digest",
    load:vi.fn(()=>({...pair,input,identity:"original"}))};
  openSavedCases.mockReset().mockImplementation(()=>{
    const original=readFileSync(join(root,manifest),"utf8");
    return {...index,current:()=>readFileSync(join(root,manifest),"utf8")===original};
  });
});
afterEach(()=>rmSync(root,{recursive:true,force:true}));

// REFACTOR:grounded. Native completion evidence cannot change the case result.
it("requires a sole matching case handoff to suppress the saved-form warning",()=>{
  put(manifest,{});
  const target='https://example.org/PlanDefinition/RX-104|1';
  const reached={actionKind:'use-canonical-decision',recommendation:target};
  index.load.mockReturnValue({...pair,input,identity:'original',dtr:true,terminal:true,canonicalHandoff:{target,path:['transfer']}});
  const show=patch=>forms.load(cel,{...row,...patch},lists).saved.handoff;
  expect(show({produced:[reached]})).toMatchObject({verifiedHandoff:true,canonicalDisplays:{0:{label:'↗ RX-104'}}});
  expect(show({status:'error',produced:[reached]})).toBeUndefined();
  expect(show({produced:[]})).toBeUndefined();
  expect(show({})).toBeUndefined();
  expect(show({produced:[reached,reached]}).verifiedHandoff).toBe(false);
  expect(show({produced:[{...reached,recommendation:target+'2'}]}).verifiedHandoff).toBe(false);
});

it("uses the verified case and exact pair, rechecks the pair and drops an invalidated snapshot",()=>{
  put(manifest,{});
  const opened=forms.load(cel,row,lists);
  expect(opened.saved).toMatchObject({...pair,planId:"plan",executionSha256:"digest"});
  expect(opened.initial.bundle.entry).toEqual([{resource:input.resources[0].body}]);
  expect(opened.initial.subject).toBe(input.subjectReference);
  expect(opened.current()).toBe(true);
  forms.load(cel,row,lists);
  expect(openSavedCases).toHaveBeenCalledTimes(1);
  index.load.mockImplementationOnce(()=>{throw Error("changed pair");});
  expect(opened.current()).toBe(false);
  forms.invalidate();
  expect(opened.current()).toBe(true);
  expect(opened.saved.matches()).toBe(true);
  forms.load(cel,row,lists);
  expect(openSavedCases).toHaveBeenCalledTimes(2);
});

it("checks changed case facts even when the watcher has not run and the ID is unchanged",()=>{
  put(manifest,{});
  const first=forms.load(cel,row,lists);
  writeFileSync(cel,readFileSync(cel,"utf8").replace('"Test"','"Changed"'));
  expect(first.current()).toBe(false);
  expect(first.saved.matches()).toBe(false);
  openSavedCases.mockImplementationOnce(()=>{throw Error("changed input");});
  expect(()=>forms.load(cel,row,lists)).toThrow(/changed input/);
  expect(openSavedCases).toHaveBeenCalledTimes(2);
});

it("refuses an added duplicate case even after an unrelated focus refresh",()=>{
  put(manifest,{});
  const first=forms.load(cel,row,lists);
  forms.invalidate();
  expect(first.saved.matches()).toBe(true);
  put("src/cel/regression/new.cel",readFileSync(cel,"utf8").replace('"Examples"','"New examples"'));
  expect(first.saved.matches()).toBe(false);
});

it("checks the covered policy before using a cached form",()=>{
  put(manifest,{});
  const opened=forms.load(cel,row,lists);
  put("src/crl/policy.crl",'library "Policy".\n\n');
  expect(opened.current()).toBe(false);
  expect(opened.saved.matches()).toBe(false);
  forms.load(cel,row,lists);
  expect(openSavedCases).toHaveBeenCalledTimes(2);
});

it("refuses missing or replaced results, different ownership and a changed selection",()=>{
  expect(()=>rowQuestionnaireDefaults(cel,row,new Date())).toThrow(/saved case/);
  expect(()=>forms.load(cel,row,lists)).toThrow(/Install/);
  put(manifest,{});
  expect(()=>forms.load(cel,{...row,case:{...row.case,sourceFile:"other.cel"}},lists)).toThrow(/match/);
  expect(()=>forms.load(cel,{...row,compartmentDir:"b"},lists)).toThrow(/match/);
  expect(index.load).toHaveBeenCalledTimes(2);
  const prior=forms.load(cel,row,lists);
  put(manifest,{revision:2});
  expect(prior.current()).toBe(true);
  index.load.mockImplementationOnce(()=>({...pair,input,identity:"updated"}));
  expect(prior.current()).toBe(false);
  forms.invalidate();
  openSavedCases.mockImplementationOnce(()=>{throw Error("wrong run");});
  expect(()=>forms.load(cel,row,lists)).toThrow(/wrong run/);
  const next=forms.load(cel,row,lists);
  put("src/medical-validation/case-examples/selected.json",{schemaVersion:1,caseIds:["beta"]});
  expect(next.current()).toBe(false);
  expect(()=>forms.load(cel,row,lists)).toThrow(/list changed/);
});

// REFACTOR:grounded: selection is a review filter, never a reason to lose another case's edits.
it('preserves the current verified form across unrelated selection edits but requires live membership',()=>{
 put(manifest,{});
 const prior=forms.load(cel,row,lists);
 put('src/medical-validation/case-examples/selected.json',{schemaVersion:1,caseIds:['beta','alpha']});
 forms.invalidate();
 expect(prior.saved.matches()).toBe(true);
 put('src/medical-validation/case-examples/selected.json',{schemaVersion:1,caseIds:['beta']});
 expect(prior.saved.matches()).toBe(false);
});
