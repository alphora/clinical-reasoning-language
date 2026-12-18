// REFACTOR:grounded: the SDK serializes review edits without regenerating or mutating cases.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { editSelectedCases } from "../editSelectedCases";
import { saveFlag, removeFlag } from "../../flags/mvFlagStore";
import { resolveCelSuite } from "../suite";
import { verifyRegressionResults, type RegressionCaseIndex } from "../../results/verifiedRegression";

vi.mock("../../results/verifiedRegression", () => ({ verifyRegressionResults: vi.fn() }));
const verified = { ok: true as const, index: { eligible: new Set(["left","right"]) } as RegressionCaseIndex };
const check = vi.mocked(verifyRegressionResults);
const add = { expectedCaseIds: ["left"], caseIds: ["left","right"] };
let root: string, selected: string, baseline: string, history: string, lock: string;
function put(name: string, text: string) {
  const path = join(root,name);
  mkdirSync(dirname(path),{recursive:true});
  writeFileSync(path,text);
  return path;
}
function list(...caseIds: string[]) { return JSON.stringify({schemaVersion:1,caseIds}); }
// @kit mv-case-authoring:linked-removal
it("protects linked rows even after approval, without writing over human selections",()=>{
  const dir=join(root,"src/medical-validation/flags");
  saveFlag(dir,{schemaVersion:1,id:"review",category:"validation",tag:"other",status:"approved",
    gist:"Check",createdAt:"2026-12-17T00:00:00.000Z",fields:{"mv-case-id":"left"},anchor:{scope:"library",name:"Policy",label:"Policy"}});
  const replace={expectedCaseIds:["left"],caseIds:["right"]};
  expect(editSelectedCases(root,replace)).toMatchObject({ok:false,code:"ineligible"});
  put("src/medical-validation/flags/bad.json","{");
  removeFlag(dir,"review");
  expect(editSelectedCases(root,replace)).toMatchObject({ok:false,code:"unverified"});
  expect(readFileSync(selected,"utf8")).toEqual(list("left"));
  removeFlag(dir,"bad");
  expect(editSelectedCases(root,replace)).toMatchObject({ok:true,changed:true});
});
beforeEach(()=>{
  root = mkdtempSync(join(tmpdir(),"selection-"));
  put("package.json", JSON.stringify({name:"example",version:"1.0.0"}));
  put("src/crl/policy.crl",'library "Policy".\n');
  put("src/cel/regression/examples.cel",'library "Examples".\ncovers "Policy".\n'+
    'fact "Subject":\n- name is "Test".\n- defined by "Patient".\n'+
    ["left","right","control"].map(id=>'case "'+id+'":\n- id is "'+id+'".\n- subject is "Subject".\n').join(""));
  selected=put("src/cel/mv/selected.json",list("left"));
  baseline=put("src/cel/mv/default.json",list("right"));
  history=put("src/medical-validation/example.json",'{"schemaVersion":2,"byCaseId":{"left":"pass"}}');
  lock=join(dirname(selected),".selected.lock");
  check.mockReset().mockReturnValue(verified);
});
afterEach(()=>rmSync(root,{recursive:true,force:true}));

// @kit mv-case-authoring:selection-edit
it("edits only selected.json, preserving order, unchanged bytes, baseline and reviews",()=>{
  const old=readFileSync(history),before=statSync(selected).mtimeMs;
  let current=["left"];
  for(const next of [["left"],["left","right"],["right","left"],["right"]]){
    const result=editSelectedCases(root,{expectedCaseIds:current,caseIds:next});
    expect(result).toEqual({ok:true,caseIds:next,changed:current.join()!==next.join()});
    if(next.length===1 && next[0]==="left"){
      expect(statSync(selected).mtimeMs).toBe(before);
      expect(readFileSync(selected,"utf8")).toBe(list("left"));
    }
    const opened=resolveCelSuite(root);
    expect(opened.ok && opened.suite.caseLists?.selected).toEqual(next);
    expect(existsSync(lock)).toBe(false);
    current=next;
  }
  expect(readFileSync(history)).toEqual(old);
  expect(readFileSync(baseline,"utf8")).toBe(list("right"));
});
// @kit mv-case-authoring:expected-defaults
it("guards the observed default list even when the working selection has not changed",()=>{
  const replace={expectedCaseIds:["left"],caseIds:["right"],expectedDefaultCaseIds:["right"]};
  writeFileSync(baseline,list("right","left"));
  expect(editSelectedCases(root,replace)).toMatchObject({ok:false,code:"conflict"});
  expect(editSelectedCases(root,{...replace,expectedDefaultCaseIds:[]})).toMatchObject({ok:false,code:"invalid"});
  expect(readFileSync(selected,"utf8")).toBe(list("left"));
  expect(existsSync(lock)).toBe(false);
  expect(editSelectedCases(root,{...replace,expectedDefaultCaseIds:["right","left"]})).toMatchObject({ok:true,changed:true});
});
it("refuses simultaneous, stale and externally replaced selections",()=>{
  check.mockImplementationOnce(()=>{
    const owner=readFileSync(lock);
    expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"busy"});
    expect(readFileSync(lock)).toEqual(owner);
    return verified;
  });
  expect(editSelectedCases(root,add).ok).toBe(true);
  const winner=readFileSync(selected);
  expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"conflict"});
  expect(readFileSync(selected)).toEqual(winner);
  check.mockImplementationOnce(()=>{writeFileSync(selected,list("right"));return verified;});
  expect(editSelectedCases(root,{expectedCaseIds:add.caseIds,caseIds:["left"]})).toMatchObject({ok:false,code:"conflict"});
  expect(readFileSync(selected,"utf8")).toBe(list("right"));
  expect(existsSync(lock)).toBe(false);
});
it("never removes another owner's lock",()=>{
  check.mockImplementationOnce(()=>{writeFileSync(lock,"new owner");return verified;});
  expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"conflict",lockWarning:expect.any(String)});
  expect(readFileSync(lock,"utf8")).toBe("new owner");
});
it("leaves a replacement lock alone even if the token was copied",()=>{
  check.mockImplementationOnce(()=>{
    const token=readFileSync(lock);
    rmSync(lock); writeFileSync(lock,token);
    return verified;
  });
  expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"conflict",lockWarning:expect.any(String)});
  expect(existsSync(lock)).toBe(true);
});
it("checks output size only when serializing a changed selection",()=>{
  const ids=Array.from({length:16000},(_,i)=>"a".repeat(120)+i);
  expect(Buffer.byteLength(list(...ids))).toBeLessThan(2*1024*1024);
  expect(editSelectedCases(root,{...add,caseIds:ids})).toMatchObject({ok:false,code:"invalid",reason:expect.stringContaining("2 MiB")});
  // No-op input still must compare against the current selection under the lock.
  expect(editSelectedCases(root,{expectedCaseIds:ids,caseIds:ids})).toMatchObject({ok:false,code:"conflict"});
});
it("refuses missing or linked selections and never creates them",()=>{
  rmSync(selected);
  expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"layout"});
  expect(existsSync(selected)).toBe(false);
  linkSync(baseline,selected);
  expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"layout"});
  expect(readFileSync(baseline,"utf8")).toBe(list("right"));
});
it("refuses unknown, duplicate, empty, oversize, no-form and unverified cases without writing",()=>{
  for(const caseIds of [[],["left","left"],["k1"]]){
    expect(editSelectedCases(root,{...add,caseIds})).toMatchObject({ok:false,code:"invalid"});
  }
  expect(check).not.toHaveBeenCalled();
  for(const id of ["absent","control"]){
    expect(editSelectedCases(root,{...add,caseIds:[id]})).toMatchObject({ok:false,code:"ineligible"});
  }
  check.mockReturnValueOnce({ok:false,reason:"Missing pair for left"});
  expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"unverified"});
  expect(readFileSync(selected,"utf8")).toBe(list("left"));
  expect(existsSync(lock)).toBe(false);
});
