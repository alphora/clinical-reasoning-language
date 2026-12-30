// REFACTOR:grounded: real policy files, retained case IDs and the same resolver used by MV.
import { afterEach, beforeEach, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { reassignMvFlags, removedOccurrence } from "../reassignMvFlags";
import { resolveCelSuite } from "../../cel/suite";
import { buildCrlStructure } from "../../provenance/crlStructure";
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
  expect(reassignMvFlags(root,"check")).toEqual({ok:true,mode:"check",historyIds:[],orphanIds:[],moves:[]});
  expect(reassignMvFlags(root,"apply").moves).toEqual([]);
  expect(raw("a")).toBe(saved);
});

function resolved(id: string, key = "when[1]/when[1]/when[0]~Policy:A/Policy:B/Policy:C"): MvFlag {
  return { ...flag(id), status:"resolved",
    anchor:{scope:"decision",library:"Policy",name:"D",occurrenceKey:key,label:"Original question"} };
}

it("keeps unlinked resolved occurrences as exact history while a changed occupant blocks until its owner is removed",()=>{
  const retired = resolved("z");
  const occupied = resolved("a", "when[0]~Policy:D");
  const legacy = {...retired, id:"a-", category:undefined, fields:{kind:"other", ref:"#1"}, extra:["saved"]};
  for (const f of [retired,occupied,legacy]) put("src/medical-validation/flags/"+f.id+".json",JSON.stringify(f)+"\r\n");
  const files = () => ["z","a","a-"].map(raw);
  const original = files();
  for (const mode of ["check","apply"] as const) {
    expect(reassignMvFlags(root,mode)).toMatchObject({ok:false,mode,historyIds:["a-","z"],orphanIds:["a"],moves:[]});
    expect(files()).toEqual(original);
  }
  put("src/crl/policy.crl",policy.replace('library "Policy"', 'library "New"').replace('decision "D"', 'decision "Other"'));
  put("src/cel/regression/examples.cel",cel.replaceAll('"Policy"','"New"').replaceAll('"D"','"Other"'));
  for (const mode of ["check","apply"] as const) {
    expect(reassignMvFlags(root,mode)).toEqual({ok:true,mode,historyIds:["a","a-","z"],orphanIds:[],moves:[]});
    expect(files()).toEqual(original);
  }
});

it("repairs only a linked flag, preserves the live and historical records, and blocks on reopen",()=>{
  saveFlag(dir,resolved("history"));
  saveFlag(dir,resolved("live","when[0]~Policy:Answer"));
  saveFlag(dir,flag("repair","left"));
  const before = [raw("history"),raw("live")];
  expect(reassignMvFlags(root,"check")).toMatchObject({historyIds:["history"],orphanIds:["repair"],moves:[]});
  const report = reassignMvFlags(root,"apply");
  expect(report).toMatchObject({ok:true,historyIds:["history"],orphanIds:[],moves:[{flagId:"repair",caseId:"left"}]});
  expect([raw("history"),raw("live")]).toEqual(before);
  saveFlag(dir,{...resolved("history"),status:"open"});
  expect(reassignMvFlags(root,"check")).toMatchObject({ok:false,orphanIds:["history"],historyIds:[]});
});

it.each(["local","package"])("does not infer a removed owner from a skipped %s CRL source",origin=>{
  const f = resolved("history");
  f.anchor.library = "Retired";
  saveFlag(dir,f);
  const original = raw("history");
  const src = origin === "local" ? "src/crl/retired.crl" : "node_modules/example/retired.crl";
  if (origin === "package") put("node_modules/example/package.json",JSON.stringify({crl:{libraries:["retired.crl"]}}));
  put(src,'library "Retired". decision "D": first: - when');
  for (const mode of ["check","apply"] as const)
    expect(reassignMvFlags(root,mode)).toMatchObject({ok:false,historyIds:[],orphanIds:["history"],moves:[]});
  if (origin === "local") rmSync(join(root,src));
  else put(src,'library "Replacement".');
  for (const mode of ["check","apply"] as const)
    expect(reassignMvFlags(root,mode)).toEqual({ok:true,mode,historyIds:["history"],orphanIds:[],moves:[]});
  expect(raw("history")).toBe(original);
});

it("does not excuse a surviving signature, an unsigned key, malformed address, different scope or status",()=>{
  const keys = ["when[9]~Policy:Answer","when[9]","when[9]~","otherwise~Policy:Old","action[0]/when[1]~Policy:Old","bogus~Policy:Old",
    "action[9]~Policy:Old","when[9]~garbage","action[9]~Policy:Answer→garbage"];
  keys.forEach((key,i)=>saveFlag(dir,resolved("invalid"+i,key)));
  for (const status of ["open","fixed","approved","unknown"]) {
    put("src/medical-validation/flags/"+status+".json",JSON.stringify({...resolved(status),status}));
  }
  saveFlag(dir,{...resolved("ke"),category:"extraction"});
  saveFlag(dir,{...flag("concept"),status:"resolved"});
  saveFlag(dir,{...resolved("linked"),fields:{"mv-case-id":"absent"}});
  const all=loadFlags(dir).flags.map(f=>f.id);
  expect(all.length).toBe(keys.length+7);
  for (const mode of ["check","apply"] as const)
    expect(reassignMvFlags(root,mode)).toMatchObject({ok:false,historyIds:[],orphanIds:all,moves:[]});
});

it("cannot use a removed recommendation as history when a delegation now occupies its action slot",()=>{
  put("src/crl/policy.crl",policy.replace('then recommend activity "certify.Met".','then use decision "Inner".')+
    'decision "Inner": first: - when "Answer" then recommend activity "certify.Met". - otherwise then recommend activity "not-certify.Unmet".');
  saveFlag(dir,resolved("delegate","when[0]/action[0]~Policy:Answer→Policy:certify.Met"));
  expect(reassignMvFlags(root,"check")).toMatchObject({ok:false,historyIds:[],orphanIds:["delegate"]});
});

it("does not infer absence from duplicate decisions or competing source files",()=>{
  const result=resolveCelSuite(root,"regression");
  if(!result.ok) throw Error(JSON.stringify(result.diagnostics));
  const graph=result.suite.files[0].graph!;
  const decisions=buildCrlStructure(graph);
  const ctx={decisions,concepts:[],libraries:["Policy"]};
  const anchor=resolved("missing").anchor;
  expect(removedOccurrence(anchor,ctx,graph)).toBe(true);
  expect(removedOccurrence(anchor,{...ctx,decisions:[...decisions,...decisions]},graph)).toBe(false);
  const collision={...graph.coversTarget!,filePath:join(root,"other.crl"),origin:"package" as const};
  const crlRegistry={...graph.crlRegistry!,byNamePackage:new Map([["Policy",collision]])};
  expect(removedOccurrence(anchor,ctx,{...graph,crlRegistry})).toBe(false);
});

it("rejects malformed records before allowing a history exception or writing other flags",()=>{
  saveFlag(dir,flag("repair","left"));
  const before=raw("repair");
  const record=resolved("bad");
  for (const patch of [{fields:{"mv-case-added":"true"}},{fields:{"mv-case-id":false}},
    {anchor:{...record.anchor,entityId:42}},{fields:{kind:42}}]) {
    put("src/medical-validation/flags/bad.json",JSON.stringify({...record,...patch}));
    expect(()=>reassignMvFlags(root,"apply")).toThrow(/invalid/i);
    expect(raw("repair")).toBe(before);
  }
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
