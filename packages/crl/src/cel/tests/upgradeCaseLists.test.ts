// REFACTOR:grounded: moving a case must not change its frozen ID, history or linked source.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, dirname, basename, parse } from "node:path";
import { tmpdir } from "node:os";
import { upgradeCaseLists } from "../upgradeCaseLists";
import { resolveCelSuite } from "../suite";

const fault = vi.hoisted(() => ({change:undefined as undefined | (()=>void), missingRoot:""}));
vi.mock("node:fs", async original => {
  const fs = await original<typeof import("node:fs")>();
  return { ...fs, lstatSync(file:string,options?:{throwIfNoEntry?:boolean}) {
    return fault.missingRoot===file ? undefined : fs.lstatSync(file,options);
  }, writeFileSync(...args:Parameters<typeof fs.writeFileSync>) {
    fs.writeFileSync(...args);
    if (fault.change && String(args[0]).endsWith("selected.json")) {
      const change = fault.change; fault.change = undefined; change();
    }
  }};
});
let dir:string,root:string,out:string;
const sidecar="src/medical-validation/sample.json", prov="src/provenance/example.provenance.json";
const digest=(s:string)=>"sha256:"+createHash("sha256").update(s).digest("hex");
function put(key:string,value:string) {
  mkdirSync(dirname(join(root,key)),{recursive:true}); writeFileSync(join(root,key),value);
}
const cel=(id:string)=>`library "${id} examples".
covers "Policy".
fact "Subject":
- name is "Subject".
- defined by "Patient".
case "Same name":
- id is "${id}".
- subject is "Subject".
`;
function article(){
  return {schemaVersion:"1.0",policyId:"sample",policyVersion:"1",items:[],ignoredRanges:[],
    anchorSource:{textHash:digest("anchor"),derivedFrom:"../refined-source/source.md",derivedFromHash:digest("source")},
    clusters:[{id:"c",items:[],crl:[],cel:["alpha","beta","control"].map((id,i)=>({
      kind:"case",relation:"tests-branch",status:"linked",caseId:id,file:["src/cel/mv/a/one.cel","b.cel",join(root,"src/cel/regression/one.cel")][i]
    }))}]};
}
beforeEach(()=>{
  dir=mkdtempSync(join(tmpdir(),"crl-upgrade-"));root=join(dir,"sample");out=join(dir,"out");
  put("package.json",JSON.stringify({name:"sample",version:"1.0.0",crl:{canonicalBase:"https://example.org/sample",date:"2026-10-09"}}));
  put("src/crl/policy.crl",'library "Policy".\n');
  put("src/cel/mv/a/one.cel",cel("alpha"));put("src/cel/mv/b.cel",cel("beta"));put("src/cel/regression/one.cel",cel("control"));
  put("src/cel/mv/.gitkeep","");put("tests/results/old.json","old");put("tests/data/fhir/old.json","old");
  put(sidecar,'{"byCaseId":{"beta":"pass"},"notesByCaseId":{"beta":"note"},"criterionVerdictsByKey":{},"definitionRevision":"same"}\r\n');
  put("src/medical-validation/flags/test.json","flag");put("src/anchor-source/anchor.txt","anchor");put("src/refined-source/source.md","source");
  put("src/medical-validation/direct-edits/receipt.json","history");put(".crl/flags/test.json","old");
  put("src/cel/mv/a/NOTES.md","review");put("src/provenance/old/archive.provenance.json","historic bytes");
  put(prov,JSON.stringify(article(),null,2)+"\r\n");
});
afterEach(()=>{fault.change=undefined;rmSync(dir,{recursive:true,force:true});});
// @kit mv-case-authoring:legacy-upgrade
it("stages all original cases, ordered MV IDs and history while changing only qualified file references",()=>{
  const before=readFileSync(join(root,prov),"utf8");
  const result=upgradeCaseLists(root,out);
  expect(result).toMatchObject({fullCount:3,caseIds:["alpha","beta"],updatedProvenance:[prov],requiresQualification:true});
  const copy=result.destination;
  expect(basename(copy)).toBe("sample");
  expect(readFileSync(join(root,prov),"utf8")).toEqual(before);
  expect(existsSync(join(root,"src/cel/mv/selected.json"))).toBe(false);
  for (const key of [sidecar,"src/medical-validation/flags/test.json","src/cel/mv/.gitkeep","src/cel/regression/one.cel",
      "src/medical-validation/direct-edits/receipt.json",".crl/flags/test.json","src/cel/mv/a/NOTES.md","src/provenance/old/archive.provenance.json"]) {
    expect(readFileSync(join(copy,key))).toEqual(readFileSync(join(root,key)));
  }
  expect(readFileSync(join(copy,"src/cel/regression/mv/a/one.cel"))).toEqual(readFileSync(join(root,"src/cel/mv/a/one.cel")));
  expect(existsSync(join(copy,"tests/results"))).toBe(false);
  expect(existsSync(join(copy,"tests/data/fhir"))).toBe(false);
  expect(existsSync(join(copy,"src/cel/mv/selected.json"))).toBe(false);
  expect(readFileSync(join(copy,"src/medical-validation/case-examples/selected.json"))).toEqual(readFileSync(join(copy,"src/cel/mv/default.json")));
  const selected=resolveCelSuite(copy);
  if(!selected.ok)throw Error(JSON.stringify(selected.diagnostics));
  expect(selected.suite.caseLists).toMatchObject({default:["alpha","beta"],selected:["alpha","beta"]});
  const changed=readFileSync(join(copy,prov),"utf8");
  expect(changed.endsWith("\r\n")).toBe(true);
  expect(JSON.parse(changed).clusters[0].cel.map((r:{file:string})=>r.file)).toEqual(["src/cel/regression/mv/a/one.cel","src/cel/regression/mv/b.cel","src/cel/regression/one.cel"]);
  expect(()=>upgradeCaseLists(root,out)).toThrow(/destination/);
  expect(()=>upgradeCaseLists(copy,join(dir,"next"))).toThrow(/already/);
});
it.each(["same-id","review"])("refuses a mixed snapshot after a concurrent %s save",kind=>{
  fault.change=()=>kind==="review"?put(sidecar,"new review"):put("src/cel/mv/b.cel",cel("beta").replace('name is "Subject"','name is "New name"'));
  expect(()=>upgradeCaseLists(root,out)).toThrow(/Source changed/);
  expect(existsSync(join(out,"sample"))).toBe(false);
});
it("stops at an inaccessible volume root and refuses unfinished source edits",()=>{
  fault.missingRoot=parse(root).root;
  try { expect(()=>upgradeCaseLists(root,join(fault.missingRoot,"missing-upgrade-parent-7ecc8231"))).toThrow(/accessible output parent/); }
  finally {fault.missingRoot="";}
  put("src/crl/.crl-wording-123.tmp","pending");
  expect(()=>upgradeCaseLists(root,out)).toThrow(/Finish saving/);
});
it("rejects overlap, links, reserved paths and missing IDs",()=>{
  expect(()=>upgradeCaseLists(root,join(root,"sub"))).toThrow(/destination/);
  expect(existsSync(join(root,"sub"))).toBe(false);
  const link=join(root,"link");symlinkSync(out,link,"junction");
  expect(()=>upgradeCaseLists(root,out)).toThrow(/unlinked/);rmSync(link);
  const reserved=join(root,"src/cel/regression/Mv");mkdirSync(reserved);
  expect(()=>upgradeCaseLists(root,out)).toThrow(/Reserved/);rmSync(reserved,{recursive:true});
  put("src/cel/mv/b.cel",cel("beta").replace('- id is "beta".',''));
  expect(()=>upgradeCaseLists(root,out)).toThrow(/freeze|ID/);
});
it.each(["unqualified","external","stale","mismatch","unsupported"])("rejects %s source links",kind=>{
  const v=article();
  if(kind==="unqualified")v.clusters[0].cel[0].file="one.cel";
  if(kind==="external")v.anchorSource.derivedFrom="../../../shared.md";
  if(kind==="stale")v.anchorSource.textHash=digest("other");
  if(kind==="mismatch")v.clusters[0].cel[0].file="b.cel";
  if(kind==="unsupported")v.schemaVersion="42";
  put(prov,JSON.stringify(v));
  expect(()=>upgradeCaseLists(root,out)).toThrow(kind==="external"?/external or changed/:kind==="stale"?/anchor text/:
    kind==="unsupported"?/schemaVersion/:/unresolved CEL reference/);
  expect(existsSync(out)).toBe(false);
});
it("follows the anchor metadata's upstream reference relative to the sidecar",()=>{
  const key="src/anchor-source/anchor.anchormeta.json";
  const anchor={...article().anchorSource,path:"anchor.txt",warnings:[]};
  put(key,JSON.stringify({...anchor,derivedFrom:"../../../outside.docx"}));
  expect(()=>upgradeCaseLists(root,out)).toThrow(/external/);
  expect(existsSync(out)).toBe(false);
  rmSync(join(root,"src/anchor-source/anchor.txt"));
  put("src/anchor-source/anchor.TXT","anchor");
  put(key,JSON.stringify(anchor));
  expect(upgradeCaseLists(root,out).requiresQualification).toBe(true);
});
it("reports and preserves unresolved provisional references",()=>{
  const v=article();
  v.clusters[0].cel[0].status="needs-relink";v.clusters[0].cel[0].file="missing.cel";
  put(prov,JSON.stringify(v));
  const result=upgradeCaseLists(root,out);
  expect(result.warnings.some(message=>message.includes("unresolved CEL reference"))).toBe(true);
  expect(readFileSync(join(result.destination,prov),"utf8")).toContain("missing.cel");
});
