// REFACTOR:grounded: real policy files, retained case IDs and the same resolver used by MV.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { reassignMvFlags, removedOccurrence } from "../reassignMvFlags";
import { resolveCelSuite } from "../../cel/suite";
import { buildCrlStructure } from "../../provenance/crlStructure";
import { buildQaEditFlag } from "../mvFlagReview";
import { loadFlags, saveFlag } from "../mvFlagStore";
import * as store from "../mvFlagStore";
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
  expect(reassignMvFlags(root,"check")).toEqual({ok:true,mode:"check",historyIds:[],orphanIds:[],moves:[],anchorMoves:[]});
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
    expect(reassignMvFlags(root,mode)).toEqual({ok:true,mode,historyIds:["a","a-","z"],orphanIds:[],moves:[],anchorMoves:[]});
    expect(files()).toEqual(original);
  }
});

const withConcept = (name: string) => policy.replace('activity "certify.Met":',
  policy.slice(policy.indexOf("concept"),policy.indexOf("activity")).replace("Answer",name).replace("answer","extra") +
  'activity "certify.Met":');
const candidate = (condition = '"Answer" or "Other"') => withConcept("Other").replace('when "Answer"', "when "+condition);
function mapped(ids = ["split"], source = withConcept("Deleted")) {
  const originalProject = join(base,"original");
  const anchorMap = join(base,"map.json");
  cpSync(root,originalProject,{recursive:true});
  writeFileSync(join(originalProject,"src/crl/policy.crl"), source);
  put("src/crl/policy.crl",candidate());
  const entries = ids.map(flagId => ({
    flagId, originalSha256:createHash("sha256").update(raw(flagId)).digest("hex"),
    ...(flagId.startsWith("r") ? {kind:"retired"} : {kind:"split", replacements:["Other","Answer"]}),
  }));
  writeFileSync(anchorMap,JSON.stringify({schemaVersion:1, entries}));
  return {originalProject,anchorMap};
}
const openConcept = (id:string): MvFlag => ({...flag(id),status:"open",
  anchor:{scope:"concept",library:"Policy",name:"Deleted",label:"Original label"}});

it("moves mapped open concepts, retaining original labels, status, category and all non-anchor fields",()=>{
  const split = {...openConcept("split"),category:"extraction" as const,history:[{note:"unchanged"}]};
  const retired = {...openConcept("retired"),category:undefined};
  for(const f of [split,retired]) put("src/medical-validation/flags/"+f.id+".json",JSON.stringify(f)+"\r\n");
  saveFlag(dir,resolved("history"));
  saveFlag(dir,flag("linked","left"));
  const before = ["retired","split","history","linked"].map(raw);
  const options = mapped(["split","retired"]);
  expect(reassignMvFlags(root,"apply")).toMatchObject({ok:false,anchorMoves:[],moves:[]});
  expect(["retired","split","history","linked"].map(raw)).toEqual(before);
  const anchors = [
    {scope:"library",name:"Policy",label:"Original label"},
    {scope:"decision",library:"Policy",name:"D",occurrenceKey:"when[0]~or(Policy:Answer,Policy:Other)",label:"Original label"},
  ];
  const report = reassignMvFlags(root,"apply",options);
  expect(report).toMatchObject({ok:true,historyIds:["history"],orphanIds:[],moves:[{flagId:"linked",caseId:"left"}]});
  expect(report.anchorMoves).toEqual([retired,split].map(({id,anchor},i)=>({
    flagId:id,kind:id,from:anchor,to:anchors[i],
  })));
  for (const [i, id] of ["retired","split"].entries())
    expect(raw(id)).toBe(JSON.stringify({...JSON.parse(before[i]),anchor:anchors[i]},null,2)+"\n");
  expect(raw("history")).toBe(before[2]);
  expect(reassignMvFlags(root,"check")).toEqual({ok:true,mode:"check",historyIds:["history"],orphanIds:[],moves:[],anchorMoves:[]});
});

it("places a split on the nested guard itself and refuses to reuse a consumed map",()=>{
  saveFlag(dir,openConcept("split"));
  const options = mapped();
  put("src/crl/policy.crl",candidate().replace('when "Answer" or "Other" then recommend activity "certify.Met".',
    'when "Answer" then:\n    first:\n    - when "Other" and "Policy"."Answer" then recommend activity "certify.Met".\n' +
    '    - otherwise then recommend activity "not-certify.Unmet".\n    end.'));
  expect(reassignMvFlags(root,"apply",options).anchorMoves[0].to.occurrenceKey)
    .toBe("when[0]/when[0]~Policy:Answer/and(Policy:Other,Policy:Answer)");
  const saved = raw("split");
  expect(reassignMvFlags(root,"check").ok).toBe(true);
  expect(()=>reassignMvFlags(root,"apply",options)).toThrow(/unused/);
  expect(raw("split")).toBe(saved);
});

it.each(['"Answer"', '"Answer" and not "Other"', '"Answer" and "Answer" and "Other"',
  '"Other" and "Answer" then recommend activity "certify.Met".\n- when "Answer" or "Other"'])
("rejects partial, negated, repeated or ambiguous coverage without writing even a valid retirement (%s)",condition=>{
  for(const id of ["retired","split"]) saveFlag(dir,openConcept(id));
  const options = mapped(["retired","split"]);
  const before = [raw("retired"),raw("split")];
  put("src/crl/policy.crl",candidate(condition));
  expect(reassignMvFlags(root,"apply",options)).toMatchObject({ok:false,anchorMoves:[],moves:[],orphanIds:["retired","split"]});
  expect([raw("retired"),raw("split")]).toEqual(before);
});

it("requires an exact map, the original bytes and a genuinely missing target even in a mixed batch",()=>{
  saveFlag(dir,flag("linked","left"));
  saveFlag(dir,openConcept("split"));
  const options = mapped();
  const before = [raw("linked"),raw("split")];
  const map = JSON.parse(readFileSync(options.anchorMap,"utf8"));
  const [entry] = map.entries;
  for (const invalid of [
    {...map,extra:true}, {...map,schemaVersion:3}, { ...map,entries:[entry,entry] },
    ...[{flagId:"missing"}, {flagId:"linked"}, {kind:"other"}, {to:{}}, {kind:"retired"},
      {originalSha256:"0".repeat(64)}, {originalSha256:entry.originalSha256.toUpperCase()},
      {replacements:["Answer","Answer"]}, {replacements:["Answer","Missing"]}].map(patch=>(
        {...map,entries:[{...entry,...patch}]})),
  ]) {
    writeFileSync(options.anchorMap,JSON.stringify(invalid));
    expect(()=>reassignMvFlags(root,"apply",options)).toThrow();
    expect([raw("linked"),raw("split")]).toEqual(before);
  }
  writeFileSync(options.anchorMap,'{"entries":[],'+JSON.stringify(map).slice(1));
  expect(()=>reassignMvFlags(root,"apply",options)).toThrow(/duplicate/i);
  writeFileSync(options.anchorMap,JSON.stringify(map));
  expect(()=>reassignMvFlags(root,"check",options)).toThrow(/apply/);
  put("src/medical-validation/flags/split.json",before[1]+"\n");
  expect(()=>reassignMvFlags(root,"apply",options)).toThrow(/unchanged/);
  expect(raw("linked")).toBe(before[0]);
  put("src/medical-validation/flags/split.json",before[1]);
  put("src/crl/policy.crl",withConcept("Deleted"));
  expect(()=>reassignMvFlags(root,"apply",options)).toThrow(/unused/);
  expect([raw("linked"),raw("split")]).toEqual(before);
});

// REFACTOR:grounded: versioned, approved repairs affect only the selected anchors.
function repairs(key = "when[0]~Policy:Answer", source = withConcept("Deleted")) {
  const from = {library:"Former",name:"Prior question"};
  const to = {library:"Policy",name:"Other"};
  const decision = {library:"Policy",name:"D"};
  const a = {...openConcept("a"),anchor:{...openConcept("a").anchor,...from}};
  const b = {...a,id:"b",category:"extraction",status:"resolved",history:[{note:"preserved"}]};
  const c = {...openConcept("c"),anchor:{scope:"decision",...decision,label:"Old branch",occurrenceKey:key}};
  for (const f of [a,b,c,openConcept("retired")])
    put("src/medical-validation/flags/"+f.id+".json",JSON.stringify(f)+"\r\n");
  const options = mapped(["retired"], source);
  const binding = (flagId:string) => ({flagId,originalSha256:createHash("sha256").update(raw(flagId)).digest("hex")});
  const rename = {kind:"legacy-concept-rename",from,to};
  const occurrence = {kind:"occurrence-to-decision",from:{...decision,occurrenceKey:key},to:decision};
  const entries = [{...binding("retired"),kind:"retired"}, {...binding("b"),...rename},
    {...binding("a"),...rename}, {...binding("c"),...occurrence}];
  const map = {schemaVersion:2,entries};
  writeFileSync(options.anchorMap,JSON.stringify(map));
  return {options,map,a,b,c,to,decision};
}

it("repairs missing-library open/resolved flags and a changed occurrence with exact replay and v1 entries",()=>{
  const {options,a,b,c,to,decision} = repairs();
  const ids = ["a","b","c","retired"];
  const before = ids.map(raw);
  const report = reassignMvFlags(root,"apply",options);
  expect(report.ok).toBe(true);
  expect(report.moves).toEqual([]);
  const whole = {scope:"decision",...decision,label:"D"};
  expect(report.anchorMoves).toEqual([
    ...[a,b].map(f=>({flagId:f.id,kind:"legacy-concept-rename",from:f.anchor,to:{...f.anchor,...to}})),
    {flagId:"c",kind:"occurrence-to-decision",from:c.anchor,to:whole},
    {flagId:"retired",kind:"retired",from:openConcept("retired").anchor,to:{scope:"library",name:"Policy",label:"Original label"}},
  ]);
  const after = ids.map(raw);
  for(const [i,f] of [a,b,c].entries()){
    const replacement = i===2 ? whole : {...f.anchor,...to};
    expect(after[i].replace(JSON.stringify(JSON.parse(after[i]).anchor),"ANCHOR"))
      .toBe(before[i].replace(JSON.stringify(f.anchor),"ANCHOR"));
    expect(JSON.parse(after[i]).anchor).toEqual(replacement);
  }
  expect(reassignMvFlags(root,"check").ok).toBe(true);
  ids.forEach((id,i)=>put("src/medical-validation/flags/"+id+".json",before[i]));
  expect(reassignMvFlags(root,"apply",options)).toEqual(report);
  expect(ids.map(raw)).toEqual(after);
});

it("rejects v1 repairs, mismatched targets, altered approval and still-live occurrences without writing any flag",()=>{
  const {map,options}=repairs();
  const ids=["a","b","c","retired"], before=ids.map(raw);
  const entries=map.entries.slice(0,3);
  for(const invalid of [
    {...map,schemaVersion:1},
    ...[{to:{library:"Policy",name:"Other"}},{originalSha256:"0".repeat(64)},
      {from:{library:"Policy",name:"D",occurrenceKey:"when[1]~Policy:Answer"}}]
      .map(change=>({...map,entries:[...entries,{...map.entries[3],...change}]})),
  ]){
    writeFileSync(options.anchorMap,JSON.stringify(invalid));
    expect(()=>reassignMvFlags(root,"apply",options)).toThrow();
    expect(ids.map(raw)).toEqual(before);
  }
  writeFileSync(options.anchorMap,JSON.stringify(map));
  put("src/crl/policy.crl",withConcept("Other"));
  expect(()=>reassignMvFlags(root,"apply",options)).toThrow(/unused/);
  expect(ids.map(raw)).toEqual(before);
});

it.each(["when[1]","when[1]~","when[1]~Policy:Other"])("rejects an unverified source key %s",key=>{
  const {options}=repairs(key,withConcept("Deleted").replace('first:\n','first:\n- when "Deleted" then recommend activity "certify.Met".\n'));
  expect(()=>reassignMvFlags(root,"apply",options)).toThrow(/signed occurrence/);
});

it.each(["package.json","src/crl/policy.crl"])("rejects a rename without original %s",file=>{
  const {options,map}=repairs();
  writeFileSync(options.anchorMap,JSON.stringify({...map,entries:map.entries.slice(1,3)}));
  rmSync(join(options.originalProject,file));
  const before=["a","b"].map(raw);
  expect(()=>reassignMvFlags(root,"apply",options)).toThrow(/original policy/);
  expect(["a","b"].map(raw)).toEqual(before);
});

it("does not redirect a legacy flag away from its surviving original identity",()=>{
  const {options,map,a}=repairs();
  const original = withConcept("Deleted").replace('- code is `extra`.','- code is `extra`. - meta is `@id: durable`.');
  const other = original.slice(original.indexOf('concept "Deleted"'),original.indexOf("activity"));
  writeFileSync(join(options.originalProject,"src/crl/former.crl"),'library "Former".\n'+other.replace("Deleted",a.anchor.name));
  put("src/crl/elsewhere.crl",'library "Elsewhere".\n'+other.replace("Deleted","Moved"));
  expect(()=>reassignMvFlags(root,"apply",options)).toThrow(/survives elsewhere/);
  for (const e of map.entries.slice(1,3)) Object.assign(e,{to:{library:"Elsewhere",name:"Moved"}});
  writeFileSync(options.anchorMap,JSON.stringify(map));
  expect(reassignMvFlags(root,"apply",options).ok).toBe(true);
});

it("rejects linked flags and ambiguous replacement ownership before applying a repair",()=>{
  const {options,map,b}=repairs();
  const saved = raw("a");
  put("src/crl/second.crl",policy);
  expect(()=>reassignMvFlags(root,"apply",options)).toThrow();
  put("src/crl/second.crl",'library "Second".');
  const linked=JSON.stringify({...b,fields:{"mv-case-id":"left"}});
  for(const path of [root,options.originalProject]) writeFileSync(join(path,"src/medical-validation/flags/b.json"),linked);
  map.entries[1].originalSha256=createHash("sha256").update(linked).digest("hex");
  writeFileSync(options.anchorMap,JSON.stringify(map));
  expect(()=>reassignMvFlags(root,"apply",options)).toThrow();
  expect(raw("a")).toBe(saved);
});

it("refuses links, non-open statuses, malformed raw fields or identity keys and duplicate properties",()=>{
  const f = openConcept("retired");
  const texts = [
    ...[{fields:{"mv-case-id":"left"}},{fields:{"mv-case-added":"true"}},{fields:{ref:3}},
      {status:"fixed"},{status:"resolved"},{status:"unknown"},{status:undefined},
      {anchor:{...f.anchor,entityId:"absent"}},{anchor:{...f.anchor,entityId:42}},
      {anchor:{...f.anchor,occurrenceKey:"when[1]"}},{anchor:{...f.anchor,library:"Other"}}]
      .map(patch=>JSON.stringify({...f,...patch})),
    '{"status":"resolved",'+JSON.stringify(f).slice(1),
    '{"extra":9007199254740993,'+JSON.stringify(f).slice(1),
  ];
  for(const source of texts) {
    put("src/medical-validation/flags/retired.json",source);
    const options = mapped(["retired"]);
    expect(()=>reassignMvFlags(root,"apply",options)).toThrow();
    expect(raw("retired")).toBe(source);
  }
});

it.each([true,false])("detects a retained declaration ID even across libraries (flag has ID %s)",hasId=>{
  const f = openConcept("retired");
  if(hasId) f.anchor.entityId = "durable";
  saveFlag(dir,f);
  const identified = withConcept("Deleted").replace('- code is `extra`.','- code is `extra`. - meta is `@id: durable`.');
  const options = mapped(["retired"],identified);
  const saved = raw("retired");
  const other = identified.slice(identified.indexOf('concept "Deleted"'),identified.indexOf("activity"));
  for(const count of [1,2]) {
    put("src/crl/elsewhere.crl",'library "Elsewhere".\n'+Array.from({length:count},(_,i)=>other.replace('Deleted','Renamed'+i)).join("\n"));
    expect(()=>reassignMvFlags(root,"apply",options)).toThrow();
    expect(raw("retired")).toBe(saved);
  }
  put("src/crl/elsewhere.crl",'library "Elsewhere".');
  expect(reassignMvFlags(root,"apply",options).anchorMoves[0].to.scope).toBe("library");
});

it.each(["same","different"])("rejects duplicate replacement IDs in the %s library",placement=>{
  saveFlag(dir,openConcept("split"));
  const options = mapped();
  const saved = raw("split");
  const tagged = candidate().replace('- code is `extra`.','- code is `extra`. - meta is `@id: repeated`.');
  if (placement === "same") {
    put("src/crl/policy.crl",tagged.replace('- code is `answer`.','- code is `answer`. - meta is `@id: repeated`.'));
  } else {
    put("src/crl/policy.crl",tagged);
    put("src/crl/other.crl",'library "Different".\n'+tagged.slice(tagged.indexOf('concept "Other"'),tagged.indexOf("activity")));
  }
  expect(()=>reassignMvFlags(root,"apply",options)).toThrow(/ambiguous replacement identity/i);
  expect(raw("split")).toBe(saved);
});

it("does not overwrite a concurrent edit to the second linked flag while saving the first",()=>{
  saveFlag(dir,flag("a","left"));
  saveFlag(dir,flag("b","right"));
  const edited = {...flag("b","right"),description:"Edited during save"};
  const save = store.saveFlag;
  const spy = vi.spyOn(store,"saveFlag").mockImplementationOnce((folder,record)=>{
    save(folder,record);
    save(folder,edited);
  });
  try {
    expect(()=>reassignMvFlags(root,"apply")).toThrow(/changed during reassignment: b/);
    expect(JSON.parse(raw("b"))).toEqual(edited);
  } finally { spy.mockRestore(); }
});

it("refuses a package shadowing the local owner on either side",()=>{
  saveFlag(dir,openConcept("retired"));
  const options = mapped(["retired"]);
  const saved = raw("retired");
  for (const project of [root, options.originalProject]) {
    const pkg = join(project,"node_modules/example");
    mkdirSync(pkg,{recursive:true});
    writeFileSync(join(pkg,"package.json"),JSON.stringify({crl:{libraries:["shadow.crl"]}}));
    writeFileSync(join(pkg,"shadow.crl"),'library "Policy".');
    expect(()=>reassignMvFlags(root,"apply",options)).toThrow(/ambiguous/);
    expect(raw("retired")).toBe(saved);
    rmSync(pkg,{recursive:true});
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
    expect(reassignMvFlags(root,mode)).toEqual({ok:true,mode,historyIds:["history"],orphanIds:[],moves:[],anchorMoves:[]});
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
