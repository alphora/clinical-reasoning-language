// REFACTOR:grounded: real suite/data/filesystem path; only the external JVM is substituted.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
const suiteHash = (s: string) => createHash("sha256").update(s).digest("hex");
const scratchFault = vi.hoisted(() => ({ fail: false, escaped: 0 }));
vi.mock("node:fs", async original => {
  const fs = await original<typeof import("node:fs")>();
  return { ...fs, writeFileSync(...args: Parameters<typeof fs.writeFileSync>) {
    if (scratchFault.fail && /crl-produce-[^/\\]+[/\\]1\.json$/.test(String(args[0]))) throw new Error("scratch unavailable");
    return fs.writeFileSync(...args);
  } };
});
import { produceResults, produceRegressionResults, inspectNativeRuntime } from "../produce";
import { readSuiteResult } from "../readSuiteResult";
import * as suites from "../../cel/suite";
import { listPublicationOptions, verifyRegressionResults } from "../verifiedRegression";
import { openSavedCases } from "../savedCases";
import { nativeResultsCurrent } from "../current";
import { ENGINE_JAR_SOURCE } from "../spawn";
import { DTR_SHA256 } from "../driver";
import { uniqueCapSlug } from "../../fhir-emitter/slug";
import type { ProducerManifest } from "../manifest";
const listFixture = vi.hoisted(() => ({ enabled: false, noForm: "", omitQr: false }));
import type { ProducerCaseState } from "../manifest";
import { emitResultDefinitionClosure } from '../definitionClosure';
import { editSelectedCases } from "../../cel/editSelectedCases";

const engine = vi.hoisted(() => ({ state: "generated" as ProducerCaseState, calls: 0, javaExe:"fake-java", hasInputs: true, inputChanged: undefined as (() => void) | undefined, wait: undefined as ((input?:{repoPath:string;caseName:string}) => Promise<void>) | undefined, active:0,peak:0,fingerprints:0,prepFailAt:0,prepGate:undefined as Promise<void>|undefined,onPrepFail:undefined as (()=>void)|undefined, probeWait: undefined as Promise<void> | undefined, uncertainAt: 0 }));
vi.mock("../spawn", async original => ({ ...await original<typeof import("../spawn")>(), verifyJar: () => ({ ok: true, hasLauncher: true, sha256: ENGINE_JAR_SOURCE.sha256 }), resolveJavaAsync: async () => { await engine.probeWait; return { ok: true, javaExe: engine.javaExe, major: 21 }; } }));
vi.mock("../runtimeFingerprint", async original => ({ ...await original<typeof import("../runtimeFingerprint")>(), runtimeFingerprint: async (...args: unknown[]) => {engine.fingerprints++;if(engine.fingerprints===engine.prepFailAt){await engine.prepGate;engine.onPrepFail?.();throw new Error("preparation control failed");}return {sha256:(args[6] ? "b" : "a").repeat(64),cleanupConfirmed:true};} }));
vi.mock('../nativeWorker',async original=>{
  const real=await original<typeof import('../nativeWorker')>();
  return {...real,withNativeRuntime:(spec:{signal?:AbortSignal},use:(runtime:unknown)=>Promise<unknown>)=>
    real.withDefaultNativeJob(()=>use({mode:'worker'}).catch(error=>{scratchFault.escaped++;throw error;}),spec.signal,undefined,false)};
});
vi.mock("../driver", async original => ({ ...await original<typeof import("../driver")>(), driverReady: () => ({ ok: true }), verifiedDtrJar: () => "test-service.jar" }));
vi.mock("../../emit-two-lane", () => ({ emitCrlTwoLane: (_path: string, options: {date?: string} = {}) => ({ success: true, cql:{graph:{}}, cqlLibraries: [], fhir: { resources: [
  { resource: { resourceType: "PlanDefinition", id: "policy", type: { coding: [{ code: "workflow-definition" }] }, date: options.date ?? "2026-09-13", action: engine.hasInputs ? [{ input: [{ type: "Observation", profile: ["http://example.org/A"] }] }] : [] } },
] } }) }));
vi.mock("../runProducer", () => ({ runOneCase: async (opts: import("../runProducer").RunContext, input: { caseName: string; compartmentId: string;repoPath:string }) => {
  const call=++engine.calls;engine.active++;engine.peak=Math.max(engine.peak,engine.active);try{await engine.wait?.(input);}finally{engine.active--;}engine.inputChanged?.();
  if (listFixture.enabled) {
    const compartmentDir = "patient/" + input.compartmentId;
    if (listFixture.noForm && input.compartmentId.includes(listFixture.noForm)) {
      return { caseName: input.caseName, compartmentDir, state: "no-questionnaire", reason: "engine offered no questionnaire for this path" };
    }
    const id = uniqueCapSlug("policy-" + input.compartmentId, 64);
    const url = "https://example.org/fhir/Questionnaire/policy-" + input.compartmentId;
    const types = listFixture.omitQr ? ["Questionnaire"] : ["Questionnaire","QuestionnaireResponse"];
    const artifacts = types.map(resourceType => {
      const path = `tests/results/fhir/${compartmentDir}/${resourceType.toLowerCase()}/${id}.json`;
      const bytes = JSON.stringify({ resourceType, id, ...(resourceType === "Questionnaire" ? { url } :
        { questionnaire: url, ...(opts.dtrJar ? { status: "completed" } : {}), subject: { reference: "Patient/" + input.compartmentId } }) });
      const file = join(opts.artifactRoot, path);
      mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, bytes);
      return { path, resourceType, id, sha256: suiteHash(bytes) };
    });
    return { caseName: input.caseName, compartmentDir, state: "generated", artifacts, ...(opts.dtrJar ? { terminal: true } : {}) };
  }
  if(opts.dtrJar) {
    expect(opts.dtrPlan?.id).toBe('policy');
    expect(opts.dtrCaseSplit).toBe(1);
  }
  const noForm=opts.dtrJar && input.compartmentId.includes('control');
  const artifacts = noForm ? undefined : ["Questionnaire", "QuestionnaireResponse"].map(resourceType => {
    const path = `tests/results/fhir/patient/${input.compartmentId}/${resourceType.toLowerCase()}/form.json`;
    const bytes = JSON.stringify({ resourceType, id: "form" }) + "\n";
    const file = join(opts.artifactRoot, path); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, bytes);
    return { path, resourceType, id: "form", sha256: suiteHash(bytes) };
  });
  if(opts.evidence){
    opts.evidence.request({operation:opts.dtrJar?'dtr-case':'applyR5',dataLocation:'repository',repositoryPath:input.repoPath});
    const value={resourceType:'Parameters',parameter:[...(opts.dtrJar?[{name:'dtr-operation',valueCode:'dtr-case'}]:[]),{name:'return',resource:{resourceType:'Bundle',entry:[{resource:{resourceType:'Task',id:input.compartmentId}}]}}]},bytes=Buffer.from(JSON.stringify(value));
    opts.evidence.result({stdout:bytes.toString(),stderr:'',status:0,cleanupConfirmed:true,outputCapture:{origin:'worker-job-files',workerPid:1000+call,status:{kind:'worker-request',code:0},stdout:{bytes,observedBytes:bytes.length,retained:'all',complete:true},stderr:{bytes:Buffer.alloc(0),observedBytes:0,retained:'all',complete:true}}},value,{startedAt:'start',finishedAt:'finish',elapsedMs:1},'worker');
  }
  if(noForm)return {caseName:input.caseName,compartmentDir:'patient/'+input.compartmentId,state:'no-questionnaire',reason:'engine offered no questionnaire for this path'};
  return { caseName: input.caseName, compartmentDir: `patient/${input.compartmentId}`, state: engine.state, artifacts, ...(call === engine.uncertainAt ? {cleanupUncertain: true, state: "failed", reason: "cleanup unconfirmed"} : {}) };
} }));

const roots: string[] = [];
let root: string;
function put(file: string, text: string): void { const p = join(root, file); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); }
const cel = (lib: string, id: string) => `library "${lib}".
covers "Policy".
fact "Subject":
- name is "Subject".
- defined by "Patient".
fact "A":
- defined by "Policy"."A".
- value is true.
case "Same name":
- id is "${id}".
- subject is "Subject".
- fact is "A".
`;
beforeEach(() => {
  listFixture.enabled = false; listFixture.noForm = ""; listFixture.omitQr = false;
  engine.javaExe="fake-java";engine.state = "generated"; engine.calls = 0; engine.hasInputs = true; engine.inputChanged = undefined; engine.wait = undefined; engine.probeWait = undefined; engine.uncertainAt = 0;engine.active=0;engine.peak=0;engine.fingerprints=0;engine.prepFailAt=0;engine.prepGate=undefined;engine.onPrepFail=undefined;
  root = mkdtempSync(join(tmpdir(), "crl-suite-results-")); roots.push(root);
  put("package.json", JSON.stringify({ name: "results", version: "1.0.0", crl: { canonicalBase: "http://example.org/results" } }));
  put("src/crl/policy.crl", 'library "Policy".\nconcept "A":\n- shape is Record.\n- type is Observation.\n- value type is boolean.\n- code is `a`.\n');
  put("src/cel/mv/a.cel", cel("Clinical A", "a")); put("src/cel/mv/b.cel", cel("Clinical B", "b")); put("src/cel/regression/control.cel", cel("Control", "control"));
});
afterEach(() => { for (const p of roots.splice(0)) rmSync(p, { recursive: true, force: true }); });
const request = () => ({ celPath: join(root, "src/cel/mv/a.cel"), crlPath: join(root, "src/crl/policy.crl"), outRoot: root, useCase: "prior-auth" as const, crlVersion: "test", jarPath: "fake.jar" });

// @kit produce-results:protect-inventory
it.each([false, true])("a selection cannot replace the full inventory or retry it as MV (retry %s)", async retryFailed => {
  for (const id of ["a", "b"]) renameSync(join(root, "src/cel/mv", id + ".cel"), join(root, "src/cel/regression", id + ".cel"));
  for (const file of ["src/cel/mv/default.json", "src/medical-validation/case-examples/selected.json"]) put(file, JSON.stringify({schemaVersion: 1, caseIds: ["a"]}));
  const manifest = "tests/results/questionnaire-manifest-regression.json", example = "tests/results/fhir/patient/control/questionnaire/form.json";
  put(manifest, "original manifest"); put(example, "inactive pair");
  const r = await produceResults({ ...request(), celPath: root, retryFailed });
  expect(r).toMatchObject({ ok: false, reason: expect.stringContaining("full regression") });
  expect(readFileSync(join(root, manifest), "utf8")).toBe("original manifest");
  expect(readFileSync(join(root, example), "utf8")).toBe("inactive pair");
  expect(engine.calls).toBe(0);
});

// @kit produce-results:protect-destination
it.each([false, true])("protects installed inventory independently of the input layout (empty MV %s)", async empty => {
  if (empty) for (const id of ["a", "b"]) rmSync(join(root, "src/cel/mv", id + ".cel"));
  const destination = empty ? root : mkdtempSync(join(tmpdir(), "crl-protected-"));
  if (!empty) roots.push(destination);
  const results = join(destination, "tests/results"), manifest = join(results, "questionnaire-manifest-regression.json");
  mkdirSync(results, { recursive: true });
  writeFileSync(manifest, "original");
  const r = await produceResults({ ...request(), celPath: root, outRoot: destination });
  expect(r).toMatchObject({ ok: false, reason: expect.stringContaining("full regression") });
  expect(readFileSync(manifest, "utf8")).toBe("original");
  expect(engine.calls).toBe(0);
});

async function listedRun(questionnaireMode?: "dtr") {
  listFixture.enabled = true;
  put("package.json", JSON.stringify({ name: "results", version: "1.0.0", crl: { canonicalBase: "http://example.org/results", date: "2026-10-03" } }));
  for (const id of ["a", "b"]) renameSync(join(root, "src/cel/mv", id + ".cel"), join(root, "src/cel/regression", id + ".cel"));
  for (const [file, id] of [["src/cel/mv/default.json", "a"], ["src/medical-validation/case-examples/selected.json", "b"]]) put(file, JSON.stringify({schemaVersion: 1, caseIds: [id]}));
  const args = { ...request(), projectPath: root, crlVersion: require("../../../package.json").version, jarSha256: ENGINE_JAR_SOURCE.sha256, questionnaireMode };
  const result = await produceRegressionResults(args);
  if (!result.ok) throw new Error(result.reason);
  const resultsRoot = dirname(dirname(dirname(result.manifestPath)));
  roots.push(resultsRoot);
  return { result, args, resultsRoot, pins: { resultsRoot } };
}

// @kit mv-case-authoring:test-only
it.each([true,false])("runs nested Test Cases and keeps their pairs without offering new DTR selection (DTR %s)", async dtr => {
  put("src/cel/regression/tests/nested/pause.cel",cel("Nested","nested"));
  put("src/cel/regression/tests-extra/sibling.cel",cel("Sibling","sibling"));
  const { pins, resultsRoot }=await listedRun(dtr?"dtr":undefined);
  const checked=verifyRegressionResults(root,pins);
  if(!checked.ok)throw Error(checked.reason);
  expect(engine.calls).toBe(5);
  cpSync(join(resultsRoot,"tests/results"),join(root,"tests/results"),{recursive:true});
  const full=suites.resolveCelSuite(root,"regression");
  if(!full.ok)throw Error("Cannot resolve test inventory");
  const saved=openSavedCases(full.suite);
  for(const index of [checked.index,saved]){
    expect(index.eligible.has("nested")).toBe(true);
    expect(index.reviewable.has("nested")).toBe(!dtr);
    expect(index.reviewable.has("sibling")).toBe(true);
  }
  expect(editSelectedCases(root,{expectedCaseIds:["b"],caseIds:["b","nested"]})).toMatchObject(dtr?{ok:false,code:"ineligible"}:{ok:true});
});

// @kit mv-case-authoring:installed-selection
it("edits the working list against the real verifier without changing the installed run",async()=>{
  listFixture.noForm="control";
  const {resultsRoot}=await listedRun();
  cpSync(join(resultsRoot,"tests/results"),join(root,"tests/results"),{recursive:true});
  const calls=engine.calls;
  let expectedCaseIds=["b"];
  for(const caseIds of [["b","a"],["a","b"],["a"]]){
    expect(editSelectedCases(root,{expectedCaseIds,caseIds})).toEqual({ok:true,changed:true,caseIds});
    const checked=verifyRegressionResults(root);
    if(!checked.ok)throw Error(checked.reason);
    for(const id of caseIds){
      const pair=checked.index.load(id);
      expect(pair.qr.questionnaire).toBe(pair.q.url);
    }
    expectedCaseIds=caseIds;
  }
  expect(editSelectedCases(root,{expectedCaseIds,caseIds:["control"]})).toMatchObject({ok:false,code:"ineligible"});
  expect(engine.calls).toBe(calls);
});

// @kit produce-results:verified-forms
it("verifies staged pairs with original identity and distinguishes independent runtime verification", async () => {
  listFixture.noForm = "control";
  const { result, pins, resultsRoot } = await listedRun();
  expect(result.readiness).toEqual({ ok: true });
  const checked = verifyRegressionResults(root, pins);
  if (!checked.ok) throw new Error(checked.reason);
  expect([...checked.index.eligible]).toEqual(["a","b"]);
  expect([...checked.index.reviewable]).toEqual(["a","b"]);
  expect(checked.index.runtimeVerified).toBe(false);
  expect(checked.index.cases.size).toBe(3);
  expect(() => checked.index.load("control")).toThrow(/no valid/);
  const b = checked.index.load("b");
  expect(b.qr.questionnaire).toBe(b.q.url);
  const bound = verifyRegressionResults(root, { ...pins, runtimeSha256: result.manifest.provenance.runtimeSha256 });
  expect(bound.ok && bound.index.runtimeVerified).toBe(true);
  for (const bad of [{ runtimeSha256: "a".repeat(64) }, { jarSha256: "wrong" }, { crlVersion: "wrong" }]) {
    expect(verifyRegressionResults(root, { ...pins, ...bad }).ok).toBe(false);
  }
  expect(verifyRegressionResults(root)).toMatchObject({ ok: false, reason: expect.stringContaining("Install the complete") });
  cpSync(join(resultsRoot, "tests/results"), join(root, "tests/results"), { recursive: true });
  const digest = checked.index.definitionClosureSha256;
  expect(nativeResultsCurrent(root, digest, "policy", result.manifest.provenance.crlVersion)).toBe(false);
  expect(readSuiteResult(root, checked.index.cases.get("b")!.compartmentDir, digest).qr).toEqual(b.qr);
  expect(readSuiteResult(root, checked.index.cases.get("a")!.compartmentDir, digest).q).toBeUndefined();
  put("tests/results/questionnaire-manifest-regression.json", JSON.stringify({ ...result.manifest,
    provenance: {...result.manifest.provenance, crlVersion: "older-version"} }));
  // REFACTOR:grounded: the producing toolchain matters at qualification, never when displaying saved answers.
  const compartment = checked.index.cases.get("b")!.compartmentDir;
  expect(verifyRegressionResults(root).ok).toBe(false);
  expect(readSuiteResult(root, compartment, digest).qr).toEqual(b.qr);
  expect(readSuiteResult(root, compartment, "another policy")).toMatchObject({stale:true});
  expect(verifyRegressionResults(root, {crlVersion:"older-version"}).ok).toBe(true);
  // The selection can change between recognizing list mode and opening the inventory.
  const previous = suites.resolveCelSuite(root);
  put("src/medical-validation/case-examples/selected.json", JSON.stringify({ schemaVersion: 1, caseIds: ["a"] }));
  const routing = vi.spyOn(suites, "resolveCelSuite").mockReturnValueOnce(previous);
  try {
    expect(readSuiteResult(root, compartment, digest).qr).toBeUndefined();
  } finally {
    routing.mockRestore();
  }
  const saved = result.manifest;
  const aRow = saved.cases.find(row => row.caseId === "a")!;
  const bRow = saved.cases.find(row => row.caseId === "b")!;
  function replaceRows(...cases: unknown[]) {
    put("tests/results/questionnaire-manifest-regression.json", JSON.stringify({
      ...saved, provenance: { ...saved.provenance, producerJarSha256: "old", runtimeSha256: null }, cases
    }));
  }
  put("src/medical-validation/case-examples/selected.json", JSON.stringify({ schemaVersion: 1, caseIds: ["a", "b"] }));
  replaceRows({...aRow,compartmentDir:compartment},bRow);
  expect(readSuiteResult(root, compartment, digest).qr).toEqual(b.qr);
  replaceRows(null, aRow, aRow, bRow);
  expect(readSuiteResult(root, compartment, digest).qr).toEqual(b.qr);
  for (const rows of [[aRow], [bRow,bRow], [{...bRow,inputSha256:"incorrect"}],
      [{...bRow,artifacts:aRow.artifacts}], [{...bRow,artifacts:[]}], [{...bRow,state:"failed"}]]) {
    replaceRows(...rows);
    expect(readSuiteResult(root, compartment, digest).qr).toBeUndefined();
  }
  put("tests/results/questionnaire-manifest-regression.json", JSON.stringify(result.manifest));
  put("tests/results/questionnaire-manifest-mv.json", "stale legacy manifest");
  expect(verifyRegressionResults(root)).toMatchObject({ ok:false, reason:expect.stringContaining("Unexpected saved") });
  put("src/medical-validation/case-examples/selected.json", JSON.stringify({ schemaVersion: 1, caseIds: ["control"] }));
  expect(verifyRegressionResults(root, pins)).toMatchObject({ ok: false, reason: expect.stringContaining("selected.json") });
  expect(engine.calls).toBe(3);
});

it("accepts local publication dates across UTC midnight and rejects invalid calendar days", () => {
  for (const date of ["2026-10-03T23:30:00-05:00", "2026-10-03T00:00:00+05:00"]) {
    put("package.json", JSON.stringify({crl:{date}}));
    expect(listPublicationOptions(root).date).toBe(date);
  }
  put("package.json", JSON.stringify({crl:{date:"2026-02-29T23:30:00-05:00"}}));
  expect(() => listPublicationOptions(root)).toThrow(/crl.date/);
});

it("never retries into a second checkout's installed regression results", async () => {
  const { result, resultsRoot, args } = await listedRun();
  const other = mkdtempSync(join(tmpdir(),"crl-regression-")); roots.push(other);
  cpSync(root,other,{ recursive:true });
  cpSync(join(resultsRoot,"tests"),join(other,"tests"),{ recursive:true });
  put("src/cel/regression/control.cel",cel("Control","changed"));
  const snapshot = () => readdirSync(other, {recursive:true,withFileTypes:true}).filter(e => e.isFile()).map(e =>
    [e.name,suiteHash(readFileSync(join(e.parentPath,e.name),"utf8"))]);
  const before = snapshot();
  const retryFrom = result.manifestPath.replace(resultsRoot,other);
  expect(await produceRegressionResults({...args,retryFrom})).toMatchObject({ok:false, reason:expect.stringContaining("scratch")});
  expect(snapshot()).toEqual(before);
  expect(engine.calls).toBe(3);
});

it.each(["stale","link"])("checks the final tree after retry pruning (%s)", async kind => {
  const { result, resultsRoot, args } = await listedRun();
  const path = join(resultsRoot, "tests/results/fhir", "extra");
  if (kind === "link") symlinkSync(root,path,"junction");
  else writeFileSync(path,"unclaimed");
  const fs = await import("node:fs");
  const remove = fs.rmSync;
  const mock = vi.spyOn(fs,"rmSync").mockImplementation((file,opts) => {
    if (file === path) throw new Error("file busy");
    remove(file,opts);
  });
  const retry = await produceRegressionResults({...args,retryFrom:result.manifestPath}).finally(() => mock.mockRestore());
  expect(retry).toMatchObject({ok:true,readiness:{ok:false}});
  expect(engine.calls).toBe(3);
});

it("preserves clinical outcomes while refusing a Q-only set for staging", async () => {
  listFixture.omitQr = true;
  const { result, pins } = await listedRun();
  expect(result.failed).toBe(0);
  expect(result.readiness?.ok).toBe(false);
  expect(verifyRegressionResults(root, pins).ok).toBe(false);
});

// @kit produce-results:review-eligibility
it("refuses selected no-form cases and mismatched publication options", async () => {
  listFixture.noForm = "clinical-b";
  const { result, args } = await listedRun();
  expect(result.failed).toBe(0);
  expect(result.readiness).toMatchObject({ ok: false, reason: expect.stringContaining("selected.json") });
  const wrong = await produceRegressionResults({ ...args, definitionOptions: { date: "2025-01-01" } });
  expect(wrong).toMatchObject({ ok: false, reason: expect.stringContaining("crl.date") });
  expect(engine.calls).toBe(3);
});

// REFACTOR:grounded. Keep invalid evidence out of new selections without hiding a readable form.
it('refuses unrelated handoff proof on a generated form or no-form row',async()=>{
  listFixture.noForm="control";
  const {result,resultsRoot,pins}=await listedRun("dtr");
  for (const id of ['a','control']) {
    const manifest=structuredClone(result.manifest);
    const row=manifest.cases.find(r=>r.caseId===id)!;
    expect(row.state).toBe(id==='a'?'generated':'no-questionnaire');
    row.canonicalHandoff={target:'https://example.org/PlanDefinition/RX-104',path:['unknown']};
    writeFileSync(result.manifestPath,JSON.stringify(manifest));
    expect(verifyRegressionResults(root,pins).ok).toBe(false);
    if(id==='a'){
      cpSync(join(resultsRoot,"tests/results"),join(root,"tests/results"),{recursive:true});
      const full=suites.resolveCelSuite(root,"regression");
      if(!full.ok)throw Error('Cannot resolve test inventory');
      const saved=openSavedCases(full.suite);
      expect(saved.eligible.has(id)).toBe(true);
      expect(saved.reviewable.has(id)).toBe(false);
    }
  }
});

// @kit produce-results:stored-integrity
it("fails closed on stale, incomplete, cross-case and unbound stored results without running native", async () => {
  const { result, resultsRoot, pins } = await listedRun();
  const mutate = (change: (m: ProducerManifest) => void) => {
    const m = structuredClone(result.manifest); change(m);
    writeFileSync(result.manifestPath, JSON.stringify(m));
    expect(verifyRegressionResults(root, pins).ok).toBe(false);
  };
  mutate(m => { m.cases.pop(); });
  mutate(m => { m.cases[0].caseId = m.cases[1].caseId; });
  mutate(m => { m.cases[0].sourceFile = "src/cel/mv/legacy.cel"; });
  mutate(m => { m.cases[0].caseName = "renamed"; });
  mutate(m => { m.cases[0].inputSha256 = "a".repeat(64); });
  mutate(m => { m.cases[0].state = "populate-degraded"; });
  mutate(m => { m.provenance.inputClock = "invalid"; });
  mutate(m => { m.provenance.definitionClosureSha256 = "a".repeat(64); });
  mutate(m => { m.cases[0].artifacts![0].path = "../outside.json"; });
  mutate(m => { m.cases[0].artifacts = m.cases[1].artifacts; });
  mutate(m => { m.cases[0].artifacts!.shift(); });
  writeFileSync(result.manifestPath, JSON.stringify(result.manifest));
  const checked = verifyRegressionResults(root, pins);
  if (!checked.ok) throw new Error(checked.reason);
  const file = join(resultsRoot, result.manifest.cases[0].artifacts![1].path);
  const qr = JSON.parse(readFileSync(file, "utf8"));
  for (const bad of [{ ...qr, questionnaire: "" }, { ...qr, subject: { reference: "Patient/other" } }]) {
    const bytes = JSON.stringify(bad);
    writeFileSync(file, bytes);
    mutate(m => { m.cases[0].artifacts![1].sha256 = suiteHash(bytes); });
    expect(() => checked.index.load("a")).toThrow();
  }
  expect(engine.calls).toBe(3);
});

// @kit produce-results:preserve-original-pairs
it("retries only the failed case while retaining original list pairs", async () => {
  scratchFault.fail = true;
  const first = await listedRun().finally(() => { scratchFault.fail = false; });
  expect(first.result.readiness?.ok).toBe(false);
  const retry = await produceRegressionResults({ ...first.args, retryFrom: first.result.manifestPath });
  if (!retry.ok) throw new Error(retry.reason);
  expect(engine.calls).toBe(3);
  expect(retry.readiness?.ok).toBe(true);
  expect(retry.manifest.cases[0]).toMatchObject({ reused: true, producedAt: first.result.manifest.cases[0].producedAt });
});

it('result manifest identifies the exact publication settings MV saved',async()=>{
 const definitionOptions={date:'2026-10-08',capability:'publishable' as const};
 const result=await produceResults({...request(),definitionOptions});expect(result.ok).toBe(true);if(!result.ok)throw Error(result.reason);
 expect(result.manifest.provenance.definitionClosureSha256).toBe(emitResultDefinitionClosure(request().crlPath,definitionOptions).definitionClosureSha256);
 expect(result.manifest.provenance.definitionClosureSha256).not.toBe(emitResultDefinitionClosure(request().crlPath).definitionClosureSha256);
 const compartment=result.manifest.cases[0].compartmentDir;
 expect(readSuiteResult(request().celPath,compartment,result.manifest.provenance.definitionClosureSha256).stale).toBeUndefined();
 expect(readSuiteResult(request().celPath,compartment,'different-definitions')).toMatchObject({stale:true,q:{resourceType:'Questionnaire'}});
});

it("publishes two same-name MV cases once, replaces all generated files and verifies manifest-bound reading", async () => {
  put("tests/results/questionnaire-manifest-old-library.json", "{}");
  put("tests/results/fhir/patient/old/observation/keep.json", "user");
  put("tests/results/fhir/patient/old/questionnaire/old.json", "old");
  const result = await produceResults(request()); expect(result.ok).toBe(true); if (!result.ok) throw new Error(result.reason);
  expect(existsSync(join(root,"tests/results/questionnaire-manifest-old-library.json"))).toBe(false);
  expect(engine.calls).toBe(2); expect(result.manifest.cases.map(c => c.caseId)).toEqual(["a", "b"]);
  expect(result.manifest).toMatchObject({ schemaVersion: 1, celLibrary: "mv" });
  expect(existsSync(join(root, "tests/results/fhir/patient/old/questionnaire/old.json"))).toBe(false);
  expect(existsSync(join(root, "tests/results/fhir/patient/old/observation/keep.json"))).toBe(false);
  expect(readSuiteResult(request().celPath, result.manifest.cases[0].compartmentDir)).toMatchObject({ q: { resourceType: "Questionnaire" }, qr: { resourceType: "QuestionnaireResponse" } });
  const artifact = result.manifest.cases[0].artifacts![0]; writeFileSync(join(root, artifact.path), "{}");
  expect(readSuiteResult(request().celPath, result.manifest.cases[0].compartmentDir).lookedFor).toContain("identity differs");
});

it.each(["failed", "timeout", "not-run", "populate-degraded"] as ProducerCaseState[])("reports %s in the normal results manifest", async state => {
  engine.state = state;
  const result = await produceResults(request()); expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.reason);
  expect(result.failed).toBe(2);
  expect(result.manifest.cases.every(c => c.state === state)).toBe(true);
  expect(readSuiteResult(request().celPath, result.manifest.cases[0].compartmentDir).lookedFor).toContain(state);
  expect(existsSync(join(root, "tests/results/failed-candidates"))).toBe(false);
});
it.each([true, false])("reports native no-questionnaire without inferring route applicability from closure inputs (%s)", async hasInputs => {
  engine.hasInputs = hasInputs; engine.state = "no-questionnaire";
  const result = await produceResults(request());
  expect(result.ok).toBe(true);
  if (result.ok) expect(result.manifest.cases.every(c => c.state === "no-questionnaire")).toBe(true);
});
it("clears owned results for explicitly empty MV without invoking the engine", async () => {
  const first = await produceResults(request()); if (!first.ok) throw new Error(first.reason);
  rmSync(join(root, "src/cel/mv"), { recursive: true }); mkdirSync(join(root, "src/cel/mv")); engine.calls = 0;
  const result = await produceResults({ ...request(), celPath: root }); expect(result.ok).toBe(true); expect(engine.calls).toBe(0);
  expect(JSON.parse(readFileSync(first.manifestPath, "utf8")).cases).toEqual([]);
});
// @kit mv-case-authoring:regression-isolation
it("runs MV plus regression once each in an automatically created temporary directory", async () => {
  const result = await produceRegressionResults({ ...request(), projectPath: root });
  expect(result.ok).toBe(true); if (!result.ok) throw new Error(result.reason);
  roots.push(dirname(dirname(dirname(result.manifestPath))));
  expect(result.manifest.celLibrary).toBe("regression"); expect(engine.calls).toBe(3);
  expect(existsSync(join(root, "tests/results/questionnaire-manifest-mv.json"))).toBe(false);
  expect(result.manifestPath.startsWith(root)).toBe(false);
});

// @kit produce-results:evidence-budget-sdk
it.each([undefined, 4096, 1])("keeps regression budget %s local to the batch and bounds scratch by admission", async evidenceBatchMiB => {
  const evidenceRoot = root + '-evidence';
  roots.push(evidenceRoot);
  const fileCounts: number[] = [];
  engine.wait = async input => { fileCounts.push(readdirSync(dirname(input!.repoPath)).length); };
  const result = await produceRegressionResults({ ...request(), projectPath: root, workerLimit: 1, evidenceRoot, evidenceBatchMiB });
  if (!result.ok) throw new Error(result.reason);
  roots.push(dirname(dirname(dirname(result.manifestPath))));
  expect(fileCounts).toEqual([1, 1, 1]);
  expect(result.evidence?.complete).toBe(true);
  const batch = JSON.parse(readFileSync(result.evidence!.indexPath, 'utf8'));
  expect(batch.limits).toEqual({ artifactBytes: 64 * 1024 * 1024, batchBytes: (evidenceBatchMiB ?? 2048) * 1024 * 1024 });
});

it("contains a scratch fault inside worker admission and continues with the next input", async () => {
  scratchFault.fail = true;
  scratchFault.escaped = 0;
  try {
    const result = await produceRegressionResults({ ...request(), projectPath: root, workerLimit: 1 });
    if (!result.ok) throw new Error(result.reason);
    roots.push(dirname(dirname(dirname(result.manifestPath))));
    expect(result.manifest.cases.map(c => c.state)).toEqual(["generated", "failed", "generated"]);
    expect(result.manifest.cases[1].reason).toContain("scratch unavailable");
    expect(result.manifest.cases[1].producedAt).toBeUndefined();
    expect(scratchFault.escaped).toBe(0);
    expect(engine.calls).toBe(2);
  } finally { scratchFault.fail = false; }
});

it("rejects invalid SDK budgets and non-regression use before creating evidence or running native", async () => {
  const evidenceRoot = root + '-evidence';
  const args = { ...request(), projectPath: root, evidenceRoot, evidenceBatchMiB: 512 };
  for (const evidenceBatchMiB of [0, 1.1, 4097, Infinity, NaN, '128' as unknown as number]) {
    expect(await produceRegressionResults({ ...args, evidenceBatchMiB })).toMatchObject({ ok: false, reason: expect.stringContaining('evidenceBatchMiB') });
  }
  expect(await produceRegressionResults({ ...args, evidenceRoot: undefined })).toMatchObject({ ok: false, reason: expect.stringContaining('evidenceRoot') });
  expect(await produceResults(args)).toMatchObject({ ok: false, reason: expect.stringContaining('regression') });
  expect(existsSync(evidenceRoot)).toBe(false);
  expect(engine.calls).toBe(0);
});

it("does not read a case compartment redirected outside the selected project", async () => {
  const result = await produceResults(request()); if (!result.ok) throw new Error(result.reason);
  const entry = result.manifest.cases[0];
  const outside = mkdtempSync(join(tmpdir(), "crl-outside-results-")); roots.push(outside);
  const original = join(root, "tests/results/fhir", entry.compartmentDir), moved = join(outside, "case");
  renameSync(original, moved); symlinkSync(moved, original, process.platform === "win32" ? "junction" : "dir");
  expect(readSuiteResult(request().celPath, entry.compartmentDir).lookedFor).toContain("escapes its policy root");
});


it("rejects overlapping requests; cancelling the rejected request does not affect the accepted run", async () => {
  let release!: () => void;
  const wait = new Promise<void>(resolve => { release = resolve; }); engine.wait = () => wait;
  const first = produceResults(request());
  await vi.waitFor(() => expect(engine.calls).toBe(1));
  const rejectedAbort = new AbortController();
  const second = await produceResults({ ...request(), signal: rejectedAbort.signal });
  expect(second).toMatchObject({ok:false, reason:expect.stringContaining("busy")});
  rejectedAbort.abort(); release();
  expect(await first).toMatchObject({ok:true, failed:0}); expect(engine.calls).toBe(2);
});
it("cancels discovery without launching a case", async () => {
  let release!: () => void;
  engine.probeWait = new Promise<void>(resolve => { release = resolve; });
  const controller = new AbortController(); const work = produceResults({...request(), signal:controller.signal});
  controller.abort(); release();
  expect(await work).toMatchObject({ok:false, reason:expect.stringContaining("cancelled")}); expect(engine.calls).toBe(0);
});
it("cancellation persists between cases and accounts for unreached rows", async () => {
  const controller = new AbortController(); engine.inputChanged = () => controller.abort();
  const outcome = await produceResults({...request(), signal:controller.signal});
  expect(outcome.ok).toBe(true); if(!outcome.ok) throw Error(outcome.reason);
  expect(outcome.manifest.cases.map(c=>c.state)).toEqual(["generated","not-run"]); expect(engine.calls).toBe(1);
});
it.each([0,-1,NaN,Infinity,1.5,2147483648])("refuses invalid timeout %s before execution", async caseTimeoutMs => {
  const result = await produceResults({...request(), caseTimeoutMs});
  expect(result.ok).toBe(false); expect(engine.calls).toBe(0);
});
// @kit produce-results:parallel-cases
it('parallelizes independent cases inside one admitted producer and preserves manifest order',async()=>{
  const {setNativeWorkerLimit}=await import('../nativeWorker');
  put('src/cel/mv/c.cel',cel('Clinical C','c'));engine.wait=async()=>{await new Promise(resolve=>setTimeout(resolve,25));};
  const result=await produceResults({...request(),workerLimit:2});expect(result.ok).toBe(true);if(!result.ok)throw Error(result.reason);
  expect(engine.peak).toBe(2);expect(engine.calls).toBe(3);expect(result.manifest.cases.map(c=>c.caseId)).toEqual(['a','b','c']);
  expect(result.workerPool).toMatchObject({workerLimit:2,nativeCalls:3,peakActiveCases:2});expect(result.failed).toBe(0);
  await setNativeWorkerLimit(1);
});
// @kit produce-results:parallel-settlement
it('retains scratch through a preparation failure, active sibling and cancelled queued case',async()=>{
  const {setNativeWorkerLimit}=await import('../nativeWorker');put('src/cel/mv/c.cel',cel('Clinical C','c'));
  let release!:()=>void,started!:()=>void,savedRepo='';const held=new Promise<void>(r=>{release=r;}),active=new Promise<void>(r=>{started=r;});
  const controller=new AbortController();engine.prepFailAt=3;engine.prepGate=active;engine.onPrepFail=()=>controller.abort();
  engine.wait=async input=>{savedRepo=input!.repoPath;started();await held;};
  let done=false;const work=produceResults({...request(),workerLimit:2,signal:controller.signal}).then(r=>{done=true;return r;});
  await vi.waitFor(()=>expect(engine.fingerprints).toBe(3));await active;
  expect(done).toBe(false);expect(existsSync(savedRepo)).toBe(true);expect(engine.calls).toBe(1);
  release();const result=await work;expect(result.ok).toBe(true);if(!result.ok)throw Error(result.reason);
  expect(result.manifest.cases.map(c=>c.caseId)).toEqual(['a','b','c']);
  expect(result.manifest.cases.map(c=>c.state)).toEqual(['generated','failed','not-run']);expect(result.failed).toBe(2);
  expect(existsSync(savedRepo)).toBe(false);await setNativeWorkerLimit(1);
});
it.each([0,-1,33,1.5,NaN])('refuses invalid worker limit%s before starting cases',async workerLimit=>{
  expect(await produceResults({...request(),workerLimit})).toMatchObject({ok:false,reason:expect.stringContaining('workerLimit')});expect(engine.calls).toBe(0);
});
// @kit produce-results:evidence-parallel-retry
it('six-worker capture indexes every original call; retry does not replay uncaptured retained successes',async()=>{
  const {setNativeWorkerLimit}=await import('../nativeWorker');
  for(let i=2;i<6;i++)put('src/cel/mv/extra'+i+'.cel',cel('Clinical Extra'+i,'extra'+i));
  const evidenceRoot=join(root,'..',root.split(/[\\/]/).at(-1)+'-capture');roots.push(evidenceRoot);
  engine.wait=()=>new Promise(resolve=>setTimeout(resolve,15));
  try{
    const result=await produceResults({...request(),workerLimit:6,evidenceRoot});expect(result.ok).toBe(true);if(!result.ok)throw Error(result.reason);
    expect(result.workerPool).toMatchObject({workerLimit:6,nativeCalls:6});expect(engine.calls).toBe(6);expect(result.evidence?.complete).toBe(true);
    const index=JSON.parse(readFileSync(result.evidence!.indexPath,'utf8'));expect(index.cases).toHaveLength(6);expect(new Set(index.cases.map((c:any)=>c.captureId)).size).toBe(6);
    expect(index.limits.batchBytes).toBe(512 * 1024 ** 2);
    expect(index.cases.every((c:any)=>c.captureState==='complete'&&c.inputSha256&&c.files.repository&&c.files.parameters)).toBe(true);
    const next=evidenceRoot+'-retry';roots.push(next);
    const retry=await produceResults({...request(),retryFailed:true,evidenceRoot:next});expect(retry.ok).toBe(true);if(!retry.ok)throw Error(retry.reason);
    expect(engine.calls).toBe(6);expect(retry.manifest.cases.every(c=>c.reused)).toBe(true);expect(retry.evidence?.complete).toBe(false);
    expect(JSON.parse(readFileSync(retry.evidence!.indexPath,'utf8')).cases.every((c:any)=>c.captureState==='unavailable')).toBe(true);
  }finally{await setNativeWorkerLimit(1);}
});
it('unsafe evidence root refuses before any native evaluation or result replacement',async()=>{
  put('tests/results/sentinel.txt','preserve');
  const result=await produceResults({...request(),evidenceRoot:join(root,'evidence')});expect(result.ok).toBe(false);expect(engine.calls).toBe(0);expect(readFileSync(join(root,'tests/results/sentinel.txt'),'utf8')).toBe('preserve');
});

// REFACTOR:grounded: the prebatch control plane is independent of captured results.
async function observedContext(questionnaireMode?: "dtr"){
 engine.javaExe=join(root,'java.exe');writeFileSync(engine.javaExe,'synthetic executable');
 const jarPath=join(root,'engine.jar');writeFileSync(jarPath,'synthetic engine');
 const probe=await inspectNativeRuntime({challenge:'independent-before-batch',crlVersion:'test',jarPath,questionnaireMode});
 if(!probe.ok)throw Error(probe.reason);expect(probe.ok).toBe(true);
 expect(engine.calls).toBe(0);expect(probe.clinicalEvaluations).toBe(0);
 const {processInstanceId,fingerprintSha256,runtimeSha256,executionSha256}=probe;
 return {jarPath,expectedRuntimeContext:{processInstanceId,fingerprintSha256,runtimeSha256,executionSha256}};
}
// REFACTOR:grounded. Verify the public batch API passes DTR identity and input to every capture.
it('binds the DTR probe, supplies the source file and retains form and no-form successes without replay',async()=>{
  const ordinary=await observedContext(), context=await observedContext("dtr");
  const evidenceRoot=root+'-dtr', retryRoot=root+'-retry';
  roots.push(evidenceRoot,retryRoot);
  const args={...request(),projectPath:root,questionnaireMode:'dtr' as const,workerLimit:1};
  const wrong=await produceRegressionResults({...args,...ordinary});
  expect(wrong).toMatchObject({ok:false,reason:expect.stringContaining('context mismatch')});
  expect(engine.calls).toBe(0);
  const first=await produceRegressionResults({...args,...context,evidenceRoot});
  if(!first.ok)throw new Error(first.reason);
  roots.push(dirname(dirname(dirname(first.manifestPath))));
  expect(first.evidence?.complete).toBe(true);
  const batch=JSON.parse(readFileSync(first.evidence!.indexPath,'utf8'));
  const expected={questionnaireMode:'dtr',dtrSha256:DTR_SHA256};
  expect(batch.runtime).toMatchObject(expected);
  expect(first.manifest.provenance).toMatchObject(expected);
  expect(batch.runtimeSha256).toBe(context.expectedRuntimeContext.runtimeSha256);
  expect(batch.cases).toHaveLength(3);
  for(const row of batch.cases) {
    const supplied=readFileSync(join(evidenceRoot,row.files.dtrSources.path),'utf8');
    expect(suiteHash(supplied)).toBe(row.files.dtrSources.sha256);
  }
  expect(first.manifest.cases.map(c=>c.state).sort()).toEqual(['generated','generated','no-questionnaire']);
  const retry=await produceRegressionResults({...args,...context,evidenceRoot:retryRoot,retryFrom:first.manifestPath});
  if(!retry.ok)throw new Error(retry.reason);
  expect(engine.calls).toBe(3);
  expect(retry.evidence?.complete).toBe(false);
  const index=JSON.parse(readFileSync(retry.evidence!.indexPath,'utf8'));
  expect(index.cases.map((c:any)=>c.evaluation)).toEqual(JSON.parse(JSON.stringify(retry.manifest.cases)));
  expect(index.cases.every((c:any)=>c.evaluation.reused&&c.captureState==='unavailable')).toBe(true);
});

// @kit produce-results:independent-runtime-context
it('independently probes before binding the same process and exact execution settings without clinical calls',async()=>{
 const context=await observedContext();
 const result=await produceResults({...request(),...context});expect(result.ok).toBe(true);expect(engine.calls).toBe(2);
});
it('accepts equivalent SDK execution bounds regardless of property insertion order',async()=>{
 const c=await observedContext();const bounds={maxCapturedBytes:1<<20,batchTimeoutMs:600000,maxHeapMb:1024};
 const result=await produceResults({...request(),...c,bounds});expect(result.ok).toBe(true);expect(engine.calls).toBe(2);
});
it.each(['processInstanceId','fingerprintSha256','runtimeSha256','executionSha256'] as const)('refuses changed expected context %s before replacement or evaluation',async key=>{
 const c=await observedContext();c.expectedRuntimeContext[key]=key==='processInstanceId'?'different-process':'f'.repeat(64);
 put('tests/results/keep.txt','old output');const result=await produceResults({...request(),...c});
 expect(result.ok).toBe(false);expect(engine.calls).toBe(0);expect(readFileSync(join(root,'tests/results/keep.txt'),'utf8')).toBe('old output');
});
it.each(['mode','bounds','java-bytes','java-path'] as const)('binds execution configuration independently of identical Java reported defaults: %s',async kind=>{
 const c=await observedContext();const extra:Partial<ReturnType<typeof request>>&{nativeMode?:'isolated';caseTimeoutMs?:number}={};
 if(kind==='mode')extra.nativeMode='isolated';if(kind==='bounds')extra.caseTimeoutMs=123456;
 if(kind==='java-bytes')writeFileSync(engine.javaExe,'replaced executable');
 if(kind==='java-path'){engine.javaExe=join(root,'other-java.exe');writeFileSync(engine.javaExe,'synthetic executable');}
 const result=await produceResults({...request(),...c,...extra});expect(result.ok).toBe(false);expect(engine.calls).toBe(0);
});
it('refuses bound empty suites without clearing saved results',async()=>{
 const c=await observedContext();rmSync(join(root,'src/cel/mv/a.cel'));rmSync(join(root,'src/cel/mv/b.cel'));put('tests/results/keep.txt','old output');
 const result=await produceResults({...request(),...c,celPath:root});expect(result.ok).toBe(false);expect(engine.calls).toBe(0);expect(readFileSync(join(root,'tests/results/keep.txt'),'utf8')).toBe('old output');
});
it('rechecks bound executable identity before each case without replaying earlier success',async()=>{
 const c=await observedContext();engine.inputChanged=()=>writeFileSync(engine.javaExe,'changed between cases');
 const result=await produceResults({...request(),...c});expect(result.ok).toBe(true);if(!result.ok)throw Error(result.reason);
 expect(engine.calls).toBe(1);expect(result.failed).toBe(1);expect(result.manifest.cases.map(c=>c.state)).toEqual(['generated','failed']);
});

it('rejects malformed or cancelled context probes before runtime preparation',async()=>{
 for(const challenge of ['', 'a'.repeat(257)])expect((await inspectNativeRuntime({challenge,crlVersion:'test'})).ok).toBe(false);
 const controller=new AbortController();controller.abort();expect((await inspectNativeRuntime({challenge:'cancelled',crlVersion:'test',signal:controller.signal})).ok).toBe(false);
 expect(engine.fingerprints).toBe(0);expect(engine.calls).toBe(0);
});
it('returns no raw environment values in the independent context receipt',async()=>{
 vi.stubEnv('JAVA_TOOL_OPTIONS','-Dprivate.token=qualification-secret');
 try{engine.javaExe=join(root,'java.exe');writeFileSync(engine.javaExe,'synthetic executable');const jarPath=join(root,'engine.jar');writeFileSync(jarPath,'synthetic engine');
 const probe=await inspectNativeRuntime({challenge:'public-nonce',crlVersion:'test',jarPath});expect(probe.ok).toBe(true);expect(JSON.stringify(probe)).not.toContain('qualification-secret');expect(JSON.stringify(probe)).not.toContain('JAVA_TOOL_OPTIONS');expect(engine.calls).toBe(0);}
 finally{vi.unstubAllEnvs();}
});
it("accounts for cleanup uncertainty, skips pruning, and quarantines subsequent requests", async () => {
  put("src/cel/mv/c.cel", cel("Clinical C", "c"));
  expect(await produceResults(request())).toMatchObject({ok:true,failed:0});
  put("tests/results/fhir/patient/stale/questionnaire/stale.json", "{}");
  engine.calls=0; engine.uncertainAt=2;
  engine.inputChanged=()=>put("tests/results/during-run.txt","keep after cleanup uncertainty");
  const result=await produceResults(request()); expect(result.ok).toBe(true); if(!result.ok) throw Error(result.reason);
  expect(result.manifest.cases.map(c=>c.state)).toEqual(["generated","failed","not-run"]);
  expect(result.failed).toBe(2); expect(result.pruned).toEqual([]);
  expect(existsSync(join(root,"tests/results/fhir/patient/stale/questionnaire/stale.json"))).toBe(false);
  expect(existsSync(join(root,"tests/results/during-run.txt"))).toBe(true);
  expect(JSON.parse(readFileSync(result.manifestPath,"utf8")).cases[1].cleanupUncertain).toBe(true);
  expect(await produceResults(request())).toMatchObject({ok:false,reason:expect.stringContaining("cleanup was not confirmed")});
  expect(engine.calls).toBe(2);
});
