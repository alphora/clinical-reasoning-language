// REFACTOR:grounded: the SDK serializes review edits without regenerating or mutating cases.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { editSelectedCases } from "../editSelectedCases";
import { saveFlag, removeFlag } from "../../flags/mvFlagStore";
import { resolveCelSuite } from "../suite";
import { openSavedCases } from "../../results/savedCases";

vi.mock("../../results/savedCases", () => ({ openSavedCases: vi.fn() }));
// REFACTOR:grounded: only new IDs need saved results.
const verified = { reviewable: new Set(["left","right"]) } as ReturnType<typeof openSavedCases>;
const check = vi.mocked(openSavedCases);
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
  selected=put("src/medical-validation/case-examples/selected.json",list("left"));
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
// @kit mv-case-authoring:selection-scope
it("reads an earlier list without ever locking, creating or changing CEL during review",()=>{
  const legacy=join(root,"src/cel/mv/selected.json");
  renameSync(selected,legacy);
  const before=readFileSync(legacy);
  const opened=resolveCelSuite(root);
  expect(opened.ok && opened.suite.caseLists?.selected).toEqual(["left"]);
  expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"layout",reason:expect.stringContaining("read-only")});
  expect(readFileSync(legacy)).toEqual(before);
  expect(readdirSync(dirname(legacy)).sort()).toEqual(["default.json","selected.json"]);
  expect(readdirSync(dirname(selected))).toEqual([]);
  renameSync(legacy,selected);
  expect(readFileSync(selected)).toEqual(before);
  check.mockImplementationOnce(()=>{
    expect(readdirSync(dirname(baseline))).toEqual(["default.json"]);
    expect(readdirSync(dirname(selected)).sort()).toEqual([".selected.lock","selected.json"]);
    return verified;
  });
  expect(editSelectedCases(root,add)).toMatchObject({ok:true,changed:true});
  expect(check).toHaveBeenCalledOnce();
  expect(readdirSync(dirname(selected))).toEqual(["selected.json"]);
  expect(readdirSync(dirname(baseline))).toEqual(["default.json"]);
});

it.each(["left","right"])("refuses two selections, including an identical copy (%s)",id=>{
  const legacy=put("src/cel/mv/selected.json",list(id));
  for(const purpose of ["regression","mv"] as const) {
    expect(resolveCelSuite(root,purpose)).toMatchObject({ok:false,diagnostics:[{code:"selection",message:expect.stringContaining("Two selected.json")}]});
  }
  expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"layout"});
  expect(readFileSync(legacy,"utf8")).toBe(list(id));
  expect(readFileSync(selected,"utf8")).toBe(list("left"));
  expect(existsSync(lock)).toBe(false);
});

it.each(["medical-validation","medical-validation/case-examples"])("refuses a redirected %s directory",part=>{
  const dir=join(root,"src",part), other=join(root,"redirected");
  renameSync(dir,other);
  symlinkSync(other,dir,process.platform==="win32"?"junction":"dir");
  expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"layout"});
  expect(readFileSync(selected,"utf8")).toBe(list("left"));
  expect(existsSync(lock)).toBe(false);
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
  writeFileSync(selected,list("left"));
  check.mockImplementationOnce(()=>{writeFileSync(selected,list("right"));return verified;});
  expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"conflict"});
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
  check.mockImplementationOnce(()=>{throw Error("Missing saved results");});
  expect(editSelectedCases(root,add)).toMatchObject({ok:false,code:"unverified"});
  expect(readFileSync(selected,"utf8")).toBe(list("left"));
  expect(existsSync(lock)).toBe(false);
});
