// REFACTOR:grounded: real policy files, retained case IDs and the same resolver used by MV.
import { afterEach, beforeEach, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { reassignMvFlags } from "../reassignMvFlags";
import { buildQaEditFlag } from "../mvFlagReview";
import { loadFlags, saveFlag } from "../mvFlagStore";
import type { MvFlag } from "../mvFlag";

let base: string, root: string, dir: string;
const policy = `library "Policy".
concept "Answer":
- shape is Record.
- type is Observation.
- value type is boolean.
- code is \`answer\`.
- shape reduction is most recent.

activity "certify.Met":
- request CPGTaskRequest.
- with \`Met\`.
activity "not-certify.Unmet":
- request CPGTaskRequest.
- with \`Unmet\`.
decision "D":
first:
- when "Answer" then recommend activity "certify.Met".
- otherwise then recommend activity "not-certify.Unmet".
`;
const cel = `library "Examples".
covers "Policy".
fact "Subject":
- name is "Test".
- defined by "Patient".
fact "Yes":
- value is true.
- defined by "Policy"."Answer".
fact "No":
- value is false.
- defined by "Policy"."Answer".
case "A":
- id is "left".
- subject is "Subject".
- fact is "Yes".
- result is "D" is "certify.Met".
case "B":
- id is "right".
- subject is "Subject".
- fact is "No".
- result is "D" is "not-certify.Unmet".
case "No answer":
- id is "pending".
- subject is "Subject".
- result is "D" is pause.
`;
function put(file: string, text: string) {
  const path = join(root, file);
  mkdirSync(dirname(path), {recursive:true});
  writeFileSync(path, text);
}
function flag(id: string, caseId?: string): MvFlag {
  return {schemaVersion:1,id,category:"validation",tag:"other",gist:"Remove question",description:"Original request",
    status:"fixed",createdAt:"2026-12-17T00:00:00.000Z",fields:caseId ? {"mv-case-id":caseId} : {},
    anchor:{scope:"concept",library:"Policy",name:"Deleted",label:"Deleted"}};
}
const raw = (id: string) => readFileSync(join(dir,id+".json"),"utf8");
beforeEach(()=>{
  base=mkdtempSync(join(tmpdir(),"crl-flag-move-"));
  root=join(base,"candidate");dir=join(root,"src/medical-validation/flags");
  put("package.json",JSON.stringify({name:"test",version:"1.0.0",crl:{canonicalBase:"http://example.org/test"}}));
  put("src/crl/policy.crl",policy);
  put("src/cel/regression/examples.cel",cel);
  for(const name of ["default","selected"])put("src/cel/mv/"+name+".json",JSON.stringify({schemaVersion:1,caseIds:["left","right","pending"]}));
});
afterEach(()=>rmSync(base,{recursive:true,force:true}));

it("writes only the anchor, using the linked case's current result, and round-trips through MV",()=>{
  const a={...flag("a","left"),history:[{text:"Note before reprocessing"}]};
  const b=flag("b","right");
  b.anchor={scope:"decision",library:"Policy",name:"D",occurrenceKey:"when[9]~gone",label:"Removed condition"};
  b.status="approved";
  saveFlag(dir,a);saveFlag(dir,b);
  const original=raw("a");
  expect(reassignMvFlags(root,"check")).toMatchObject({ok:false,orphanIds:["a","b"],moves:[]});
  expect(raw("a")).toBe(original);
  const result=reassignMvFlags(root,"apply");
  expect(result.ok).toBe(true);
  expect(result.moves.map(m=>[m.flagId,m.caseId])).toEqual([["a","left"],["b","right"]]);
  const loaded=loadFlags(dir).flags;
  expect(loaded[0].anchor.occurrenceKey).toMatch(/^when\[0\]\/action\[0\]~.*certify\.Met$/);
  expect(loaded[1].anchor.occurrenceKey).toMatch(/^otherwise\/action\[0\]~.*not-certify\.Unmet$/);
  for (const [index,previous] of [a,b].entries()) {
    expect(loaded[index].anchor).toMatchObject({scope:"decision",library:"Policy",name:"D"});
    expect(JSON.parse(raw(previous.id))).toEqual({...previous,anchor:loaded[index].anchor});
  }
  const saved=raw("a");
  expect(reassignMvFlags(root,"check")).toEqual({ok:true,mode:"check",orphanIds:[],moves:[]});
  expect(reassignMvFlags(root,"apply").moves).toEqual([]);
  expect(raw("a")).toBe(saved);
});

it("reports all remaining orphans including unlinked ones without changing any files",()=>{
  saveFlag(dir,flag("a","left"));saveFlag(dir,flag("b"));saveFlag(dir,flag("c","absent"));saveFlag(dir,flag("d","pending"));
  const before=raw("a");
  for(const mode of ["check","apply"] as const){
    expect(reassignMvFlags(root,mode)).toMatchObject({ok:false,orphanIds:["a","b","c","d"],moves:[]});
    expect(raw("a")).toBe(before);
  }
});

it("leaves a valid anchor alone even after the case changes result or has no result or link",()=>{
  saveFlag(dir,flag("a","left"));
  put("src/cel/regression/examples.cel",cel.replace('- fact is "Yes".','- fact is "No".'));
  expect(reassignMvFlags(root,"apply").moves[0].to.occurrenceKey).toContain("not-certify.Unmet");
  const saved=raw("a");
  put("src/cel/regression/examples.cel",cel);
  for(const item of [flag("b"),flag("c","pending")]) {
    item.anchor.name="Answer";saveFlag(dir,item);
  }
  expect(reassignMvFlags(root,"check").ok).toBe(true);
  expect(reassignMvFlags(root,"apply").moves).toEqual([]);
  expect(raw("a")).toBe(saved);
});

it.each(["pending","absent"])("leaves the file alone when its case is %s",caseId=>{
  saveFlag(dir,flag("a",caseId));
  const before=raw("a");
  expect(reassignMvFlags(root,"apply")).toMatchObject({ok:false,orphanIds:["a"],moves:[]});
  expect(raw("a")).toBe(before);
});

it("uses the local action of the delegated decision",()=>{
  put("src/crl/policy.crl",policy.replace('then recommend activity "certify.Met".','then use decision "Inner".')+
    'decision "Inner": first: - when "Answer" then recommend activity "certify.Met". - otherwise then recommend activity "not-certify.Unmet".');
  saveFlag(dir,flag("a","left"));
  expect(reassignMvFlags(root,"apply").moves[0].to).toMatchObject({
    name:"Inner",occurrenceKey:expect.stringMatching(/^when\[0\]\/action\[0\]~/)
  });
  expect(reassignMvFlags(root,"check").ok).toBe(true);
});

it.each(['recommend activity "not-certify.Unmet"', 'use decision "Missing"'])(
  "does not guess when an extra action is reached alongside the result (%s)",action=>{
    put("src/crl/policy.crl",policy.split('decision "D"')[0]+'decision "D": all: '+
      '- when "Answer" then recommend activity "certify.Met". - when "Answer" then '+action+'.');
    put("src/cel/regression/examples.cel",cel.replace('is "not-certify.Unmet".','is pause.'));
    saveFlag(dir,flag("a","left"));
    const before=raw("a");
    expect(reassignMvFlags(root,"apply")).toMatchObject({ok:false,orphanIds:["a"],moves:[]});
    expect(raw("a")).toBe(before);
  });

it.each([false,true])("recognizes a live answer terminology distinct from the question (linked %s)",linked=>{
  put("src/crl/policy.crl",policy+'terminology "Options": - system is `urn:local`. - code is `b` display is `Other`.\n');
  const request=buildQaEditFlag({kind:"answer-crud",
    target:{kind:"answer",file:"src/crl/policy.crl",library:"Policy",terminology:"Options",system:"urn:local",code:"a"},
    before:{display:"Removed",description:"",qualifications:{'["Policy","Answer"]':true}},desired:null})!;
  if(linked)request.fields["mv-case-id"]="left";
  saveFlag(dir,request);
  const before=raw(request.id);
  expect(reassignMvFlags(root,"check").ok).toBe(true);
  expect(reassignMvFlags(root,"apply").moves).toEqual([]);
  expect(raw(request.id)).toBe(before);
  put("src/crl/policy.crl",policy);
  expect(reassignMvFlags(root,"check").orphanIds).toEqual([request.id]);
  if(linked){
    expect(reassignMvFlags(root,"apply").moves).toHaveLength(1);
    expect(reassignMvFlags(root,"check").ok).toBe(true);
    expect(loadFlags(dir).flags[0].editRequest).toEqual(request.editRequest);
  }
});

it("refuses to follow a redirected flag folder",()=>{
  const outside=join(base,"outside");
  saveFlag(outside,flag("a","left"));
  mkdirSync(dirname(dir),{recursive:true});
  symlinkSync(outside,dir,process.platform==="win32"?"junction":"dir");
  expect(()=>reassignMvFlags(root,"apply")).toThrow(/local directory/);
  expect(loadFlags(outside).flags[0].anchor.name).toBe("Deleted");
});
