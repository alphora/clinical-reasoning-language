// REFACTOR:grounded: suite contracts are derived from the approved MV/regression separation.
import { afterEach, describe, expect, it, vi } from "vitest";
import { linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { celSuiteRole, resolveCelSuite, suiteCaseKey, type CelSuite } from "../suite";
import { emitCelSuite } from "../suiteEmit";
import { publishMvCel } from "../publishSuite";
import { buildSuiteExecutionModel } from "../../provenance/cockpitModel";
import { caseViewKey } from "../../cre/viewModel";
import { runRegression } from "../regression";
import { validateCelCommand } from "../validateCommand";
import { projectCaseList, readCaseRetirements } from "../caseLists";
import { createHash } from "node:crypto";

const roots: string[] = [];
const crl = `library "Policy".
concept "Answer":
- shape is Record.
- type is Observation.
- value type is boolean.
- code is \`answer\`.
`;
function cel(library: string, id: string, value = "true"): string {
  return `library "${library}".
covers "Policy".
fact "Subject":
- name is "Subject".
- defined by "Patient".
fact "Answer":
- defined by "Policy"."Answer".
- value is ${value}.
case "Same display name":
- id is "${id}".
- subject is "Subject".
- fact is "Answer".
`;
}
function put(root: string, file: string, text: string): string {
  const p = join(root, file); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); return p;
}
function fixture(): string {
  const root = mkdtempSync(join(tmpdir(), "crl-suite-")); roots.push(root);
  put(root, "package.json", JSON.stringify({ name: "suite-test", version: "1.0.0", crl: { canonicalBase: "http://example.org/suite" } }));
  put(root, "src/crl/policy.crl", crl);
  put(root, "src/cel/mv/a.cel", cel("Clinical A", "a"));
  put(root, "src/cel/mv/nested/a.cel", cel("Clinical B", "b", "false"));
  put(root, "src/cel/regression/extra.cel", cel("Engineering", "extra"));
  return root;
}
function suite(root: string, purpose: "mv" | "regression" = "mv"): CelSuite {
  const result = resolveCelSuite(root, purpose);
  expect(result).toMatchObject({ ok: true });
  if (!result.ok) throw new Error(JSON.stringify(result));
  return result.suite;
}
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }); });

describe("CEL suite selection", () => {
  it("uses platform path casing and does not attribute same-file duplicate names to a sibling", () => {
    const root = fixture();
    expect(celSuiteRole(join(root, "src/cel/mv/a.cel"))).toBe("mv");
    expect(celSuiteRole(join(root, "src/cel/MV/a.cel"))).toBe(process.platform === "win32" ? "mv" : undefined);
    const original = cel("Clinical A", "a");
    put(root, "src/cel/mv/a.cel", original + "\n" + original.slice(original.indexOf("case ")).replace('- id is "a".', '- id is "a-duplicate".'));
    const model = buildSuiteExecutionModel(suite(root))!;
    const duplicate = suiteCaseKey("src/cel/mv/a.cel", "Same display name");
    expect(model.caseNameCollisions).toEqual([duplicate]);
    expect([...model.duplicateScenarioNames]).toEqual([duplicate]);
    expect(model.caseIdByName[suiteCaseKey("src/cel/mv/nested/a.cel", "Same display name")]).toBe("b");
  });
  it("keeps same-name MV cases navigable by their own IDs and excludes regression from MV progress", () => {
    const root = fixture(), model = buildSuiteExecutionModel(suite(root))!;
    expect(model.scenarios.scenarios).toHaveLength(2);
    expect(model.scenarios.scenarios.map(sc => model.caseIdByName[caseViewKey(sc.case)])).toEqual(["a", "b"]);
    expect(model.duplicateScenarioNames.size).toBe(0);
    const regression = runRegression(root);
    expect("caseCount" in regression && regression.caseCount).toBe(3);
    expect(readFileSync(join(root, "src/cel/mv/a.cel"), "utf8")).toBe(cel("Clinical A", "a"));
  });
  it("publishes the complete MV suite and preserves it on an invalid sibling", () => {
    const source = fixture(); const out = mkdtempSync(join(tmpdir(), "crl-suite-publish-")); roots.push(out);
    const first = publishMvCel(join(source, "src/cel/mv/a.cel"), out);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error(JSON.stringify(first));
    const manifest = readFileSync(first.manifest, "utf8");
    expect(JSON.parse(manifest)).toMatchObject({ schemaVersion: 1, cases: [{ caseId: "a" }, { caseId: "b" }] });
    put(source, "src/cel/mv/nested/a.cel", "invalid CEL");
    expect(publishMvCel(source, out).ok).toBe(false);
    expect(readFileSync(first.manifest, "utf8")).toBe(manifest);
    for (const p of first.written) expect(readFileSync(p, "utf8")).toBeTruthy();
    rmSync(join(source, "src/cel/mv"), { recursive: true }); mkdirSync(join(source, "src/cel/mv"));
    expect(publishMvCel(source, out)).toMatchObject({ ok: true, written: [] });
    expect(JSON.parse(readFileSync(first.manifest, "utf8")).cases).toEqual([]);
  });
  // @kit mv-case-authoring:suite-selection
  it("selects every MV file from either file or policy, retaining same names in distinct files", () => {
    const root = fixture(), selected = suite(root);
    expect(selected.files.map(f => f.sourceFile)).toEqual(["src/cel/mv/a.cel", "src/cel/mv/nested/a.cel"]);
    const direct = resolveCelSuite(join(root, "src/cel/mv/nested/a.cel"));
    expect(direct.ok && direct.suite.files.map(f => f.sourceFile)).toEqual(selected.files.map(f => f.sourceFile));
    expect(suiteCaseKey(selected.files[0].sourceFile, "Same display name")).not.toBe(suiteCaseKey(selected.files[1].sourceFile, "Same display name"));
    expect(suite(root, "regression").files.map(f => f.role)).toEqual(["mv", "mv", "regression"]);
  });
  it("refuses normal direct regression and unclassified selections", () => {
    const root = fixture();
    expect(resolveCelSuite(join(root, "src/cel/regression/extra.cel"))).toMatchObject({ ok: false, diagnostics: [{ code: "selection" }] });
    put(root, "src/cel/old.cel", cel("Old", "old"));
    expect(resolveCelSuite(root)).toMatchObject({ ok: false, diagnostics: [{ code: "layout" }] });
  });
  it.each(["duplicate-library", "duplicate-case-id", "policy-mismatch"] as const)("diagnoses %s before aggregation", code => {
    const root = fixture();
    let text = cel(code === "duplicate-library" ? "Clinical A" : "Other", code === "duplicate-case-id" ? "a" : "other");
    if (code === "policy-mismatch") { put(root, "src/crl/foreign.crl", 'library "Foreign".'); text = text.replace('covers "Policy"', 'covers "Foreign"'); }
    put(root, "src/cel/mv/nested/a.cel", text);
    expect(resolveCelSuite(root)).toMatchObject({ ok: false, diagnostics: [{ code }] });
  });
  it("invalid regression content is not evaluated by normal MV selection", () => {
    const root = fixture(); put(root, "src/cel/regression/extra.cel", "invalid regression input");
    expect(suite(root).files).toHaveLength(2);
    expect(validateCelCommand(join(root, "src/cel/mv/a.cel")).errors).toEqual([]);
    expect(resolveCelSuite(root, "regression")).toMatchObject({ ok: false });
  });
  it("distinguishes a missing MV folder from an explicitly empty one", () => {
    const root = fixture(); rmSync(join(root, "src/cel/mv"), { recursive: true });
    expect(resolveCelSuite(root)).toMatchObject({ ok: false, diagnostics: [{ code: "layout" }] });
    mkdirSync(join(root, "src/cel/mv")); expect(suite(root).files).toHaveLength(0);
  });

});

describe("Ordered review lists over regression", () => {
  const list = (...caseIds: string[]) => JSON.stringify({ schemaVersion: 1, caseIds });
  function listed() {
    const root = fixture();
    rmSync(join(root, "src/cel/mv"), { recursive: true });
    put(root, "src/cel/mv/default.json", list("a", "extra"));
    put(root, "src/medical-validation/case-examples/selected.json", list("b", "extra", "a"));
    const a = cel("Clinical", "a");
    const extraCase = (id: string) => a.slice(a.indexOf("case ")).replace("Same display name", "Example " + id).replace('"a".', '"' + id + '".');
    put(root, "src/cel/regression/nested/clinical.cel", a + extraCase("b") + extraCase("inactive"));
    return root;
  }
  const order = (s: CelSuite) => emitCelSuite(s).result.emittedCases.map(c => c.caseId);
  it("reads exact decision bytes without removing live cases or granting an exemption", () => {
    const root = listed(), before = suite(root).caseLists;
    expect(readCaseRetirements(root)).toEqual([]);
    const hash = (s: string) => createHash("sha256").update(s).digest("hex");
    const path = "src/medical-validation/case-retirements/" + hash("a") + ".json";
    const record = {schemaVersion:1, repository:"example/content", artifactId:"policy", caseId:"a",
      baselineCommit:"a".repeat(40), caseSha256:hash("case"), approvedBy:"owner", approvedAt:"2027-01-01T20:00:00Z",
      approvalRef:"example#1", reason:"Duplicate", records:[["src/medical-validation/flags/nested/f.json",hash("flag")],
        ["src/medical-validation/policy.json",hash("sidecar")]]};
    const bytes = JSON.stringify(record, null, 2) + "\n";
    const file = put(root, path, bytes);
    expect(readCaseRetirements(root)).toEqual([{caseId:"a", recordSha256:hash(bytes), record}]);
    expect(suite(root).caseLists).toEqual(before);
    for (const bad of [{caseId:"b"}, {caseSha256:"bad"}, {records:[]}, {records:[...record.records].reverse()},
      {approvedAt:"2027-01-01"}, {approvedAt:"2027-02-30T12:00:00Z"},
      {records:[record.records[0], [record.records[0][0],hash("other")]]}, {records:[[path,hash("self")]]},
      {records:[["src/medical-validation/flags/../other.json",hash("escape")]]}]) {
      writeFileSync(file, JSON.stringify({...record, ...bad}));
      expect(() => readCaseRetirements(root)).toThrow();
    }
    writeFileSync(file, bytes.replace("{", '{"caseId":"a",'));
    expect(() => readCaseRetirements(root)).toThrow();
    writeFileSync(file, bytes);
    linkSync(file, join(root,"linked.json"));
    expect(() => readCaseRetirements(root)).toThrow(/unlinked/);
  });
  it("replays list validation and both files at the recorded time across a birthday", () => {
    const root = listed();
    put(root, "src/crl/policy.crl", readFileSync(join(__dirname, "../../emit/tests/fixtures/publication-age.crl"), "utf8"));
    const birthday = (id: string) => `library "Age ${id}".
covers "Age Publication".
fact "Known":
- defined by "Patient".
- birth date is "2008-09-07".
case "Birthday":
- id is "${id}".
- subject is "Known".
- result is "D" is "Deny".
`;
    put(root, "src/cel/regression/extra.cel", birthday("extra"));
    put(root, "src/cel/regression/nested/clinical.cel", birthday("b") + `fact "No":
- defined by "Age Publication"."Adult".
- value is false.
case "Same day":
- id is "a".
- subject is "Known".
- anchor is now.
- fact is "No" at anchor.
- result is "D" is "Deny".
`);
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      // Age uses the local calendar day in the original runtime time zone.
      vi.setSystemTime(new Date(2026, 8, 7, 12));
      const now = new Date(2026, 8, 6, 12);
      const result = resolveCelSuite(root, "mv", { now });
      if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
      const replay = buildSuiteExecutionModel(result.suite, { now })!;
      expect(replay.scenarios.scenarios.map(s => [replay.caseIdByName[caseViewKey(s.case)], s.status]))
        .toEqual([["b", "pass"], ["extra", "pass"], ["a", "pass"]]);
      expect(buildSuiteExecutionModel(result.suite)!.scenarios.scenarios.map(s => s.status))
        .toEqual(["fail", "fail", "pass"]);
      // The relative fact cannot use a year-zero anchor during physical list validation.
      const invalid = resolveCelSuite(root, "mv", { now: new Date("0000-01-01T00:00:00Z") });
      expect(invalid.ok).toBe(false);
      if (!invalid.ok) expect(invalid.diagnostics).toContainEqual(expect.objectContaining({
        code: "invalid-cel", message: expect.stringMatching(/clinical\.cel: Cannot resolve ambient anchor/),
      }));
    } finally { vi.useRealTimers(); }
  });
  it("rejects an invalid replay date instead of silently using wall time", () => {
    const root = listed(), now = new Date(NaN);
    expect(resolveCelSuite(root, "mv", { now })).toMatchObject({ ok: false, diagnostics: [{ code: "invalid-cel" }] });
    expect(() => buildSuiteExecutionModel(suite(root), { now })).toThrow(/valid Date/);
  });
  it("preserves per-file diagnostic locations for all erroneous physical examples", () => {
    const root = listed();
    const files = ["nested/clinical.cel", "extra.cel"].map(rel => join(root, "src/cel/regression", rel));
    for (const f of files) writeFileSync(f, readFileSync(f, "utf8").replace('fact is "Answer"', 'fact is "Missing"'));
    const errors = validateCelCommand(files[0]).errors.filter(d => d.message.includes("Missing"));
    expect(errors).toHaveLength(2);
    for (const file of files) expect(errors.some(d => d.filePath === file && d.location)).toBe(true);
  });
  // @kit mv-case-authoring:list-format
  it("accepts a BOM, rejects duplicate fields, aliases, uppercase names and oversized lists", () => {
    const root = listed(), file = join(root, "src/medical-validation/case-examples/selected.json");
    writeFileSync(file, "\ufeff" + list("extra"));
    expect(order(suite(root))).toEqual(["extra"]);
    writeFileSync(file, '{"schemaVersion":1,"caseIds":["a"],"caseIds":["b"]}');
    expect(resolveCelSuite(root).ok).toBe(false);
    writeFileSync(file, list("extra") + " ".repeat(2 * 1024 ** 2));
    expect(resolveCelSuite(root).ok).toBe(false);
    writeFileSync(file, list("extra"));
    linkSync(file, join(root, "link.json"));
    expect(resolveCelSuite(root).ok).toBe(false);
    rmSync(file);
    put(root, "src/medical-validation/case-examples/Selected.json", list("extra"));
    expect(resolveCelSuite(root).ok).toBe(false);
  });
  it("does not mistake unrelated legacy metadata for an MV list or a pair in regression for empty MV", () => {
    const root = listed();
    for (const file of ["src/cel/mv/default.json", "src/medical-validation/case-examples/selected.json"]) rmSync(join(root, file));
    put(root, "src/cel/mv/notes.json", "{}");
    expect(suite(root).files).toEqual([]);
    for (const name of ["default", "selected"]) put(root, "src/cel/regression/" + name + ".json", list("extra"));
    expect(resolveCelSuite(root).ok).toBe(false);
    expect(resolveCelSuite(root, "regression").ok).toBe(false);
  });
  it("maps names shared with JavaScript properties as ordinary user text", () => {
    const root = listed();
    const file = join(root, "src/cel/regression/nested/clinical.cel");
    writeFileSync(file, readFileSync(file, "utf8").replace("Example b", "constructor"));
    const execution = buildSuiteExecutionModel(suite(root))!;
    expect(execution.scenarios.scenarios[0].case).toMatchObject({ name: "constructor", caseId: "b" });
    expect(execution.caseIdByName[suiteCaseKey("src/cel/regression/nested/clinical.cel", "constructor")]).toBe("b");
  });
  // @kit mv-case-authoring:ordered-projection
  it("projects by frozen ID across files and preserves physical folders, facts and compartments", () => {
    const root = listed();
    const all = suite(root, "regression"), mv = suite(root);
    expect(all.caseLists?.inventory).toEqual(["extra", "a", "b", "inactive"]);
    expect(order(mv)).toEqual(["b", "extra", "a"]);
    expect(order(projectCaseList(all, "default"))).toEqual(["a", "extra"]);
    expect(order(suite(join(root, "src/cel/regression/nested/clinical.cel")))).toEqual(order(mv));
    expect(order(suite(join(root, "src/cel/mv")))).toEqual(order(mv));
    expect(() => projectCaseList(mv)).toThrow(/full/);
    expect(mv.files.every(f => f.role === "mv" && f.sourceFile.startsWith("src/cel/regression/"))).toBe(true);
    expect(buildSuiteExecutionModel(mv)!.scenarios.scenarios.map(s => s.case.caseId)).toEqual(order(mv));
    expect(order(all)).toEqual(["extra", "a", "b", "inactive"]);
    const clock = new Date("2026-12-01T00:00:00Z");
    const physical = emitCelSuite(all, clock).result.emittedCases;
    for (const selected of emitCelSuite(mv, clock).result.emittedCases) {
      expect(selected).toEqual(physical.find(c => c.caseId === selected.caseId));
    }
    put(root, "src/medical-validation/case-examples/selected.json", list("b"));
    expect(suite(root).files).toHaveLength(1);
    expect(order(suite(root, "regression"))).toEqual(order(all));
  });
  it.each(["{", "[]", list(), list("a", "a"), list("absent"), list("k1"), list("bad id"),
    '{"schemaVersion":2,"caseIds":["a"]}', '{"schemaVersion":1,"caseIds":["a"],"extra":true}'])("rejects bad list %s for either purpose", bad => {
    const root = listed();
    put(root, "src/cel/mv/default.json", bad);
    for (const purpose of ["regression", "mv"] as const) expect(resolveCelSuite(root, purpose).ok).toBe(false);
  });
  // @kit mv-case-authoring:complete-list-pair
  it("refuses mixed, missing, linked, or invalid unselected cases before projection", () => {
    const root = listed(), selected = join(root, "src/medical-validation/case-examples/selected.json");
    const mixed = put(root, "src/cel/mv/legacy.cel", cel("Legacy", "legacy"));
    expect(resolveCelSuite(root).ok).toBe(false);
    rmSync(mixed);
    rmSync(selected);
    expect(resolveCelSuite(root).ok).toBe(false);
    const dir = join(root, "src/cel/regression/nested");
    symlinkSync(dir, selected, process.platform === "win32" ? "junction" : "dir");
    expect(resolveCelSuite(root).ok).toBe(false);
    rmSync(selected);
    put(root, "src/medical-validation/case-examples/selected.json", list("a"));
    const file = join(dir, "clinical.cel"), text = readFileSync(file, "utf8");
    for (const invalid of [text.replace("Example inactive", "Same display name"), text.replace('- id is "inactive".', ""),
      text.replace('"inactive".', '"k1".'), text.replace('"inactive".', '"extra".'), "not CEL"]) {
      writeFileSync(file, invalid);
      expect(resolveCelSuite(root).ok).toBe(false);
    }
  });
});

describe("CEL suite aggregate emission", () => {
  it("emits same-named independent facts and cases with file ownership and unchanged Boolean values", () => {
    const root = fixture(), result = emitCelSuite(suite(root)).result;
    expect(result.diagnostics.filter(d => d.severity === "error")).toEqual([]);
    expect(result.emittedCases.map(c => c.caseId)).toEqual(["a", "b"]);
    expect(result.emittedCases.map(c => c.sourceFile)).toEqual(["src/cel/mv/a.cel", "src/cel/mv/nested/a.cel"]);
    expect(result.emittedCases.map(c => c.resources.find(r => r.resourceType === "Observation")?.body.valueBoolean)).toEqual([true, false]);
  });
  it("returns no publishable partial suite when the second file fails validation", () => {
    const root = fixture(); put(root, "src/cel/mv/nested/a.cel", cel("Clinical B", "b").replace('fact is "Answer"', 'fact is "Missing"'));
    const result = emitCelSuite(suite(root)).result;
    expect(result.diagnostics.some(d => d.severity === "error")).toBe(true);
    expect(result.emittedCases).toEqual([]);
    expect(validateCelCommand(join(root, "src/cel/mv/a.cel")).errors.some(d => d.filePath === join(root, "src/cel/mv/nested/a.cel") && d.message.includes("Missing"))).toBe(true);
  });
  it("validates semantic errors in regression only when checking the regression union", () => {
    const root = fixture(), control = join(root, "src/cel/regression/extra.cel");
    writeFileSync(control, cel("Engineering", "extra").replace('fact is "Answer"', 'fact is "Missing"'));
    expect(validateCelCommand(join(root, "src/cel/mv/a.cel")).errors).toEqual([]);
    expect(validateCelCommand(control).errors.some(d => d.filePath === control && d.message.includes("Missing"))).toBe(true);
    put(root, "src/cel/mv/nested/a.cel", cel("Clinical B", "b").replace('fact is "Answer"', 'fact is "Missing"'));
    expect(validateCelCommand(control).errors.some(d => d.filePath === join(root, "src/cel/mv/nested/a.cel") && d.message.includes("Missing"))).toBe(true);
  });
  it("uses one clock for authored now anchors in every selected file", () => {
    const root = fixture();
    for (const f of ["a.cel", "nested/a.cel"]) {
      const p = join(root, "src/cel/mv", f);
      writeFileSync(p, readFileSync(p, "utf8").replace('- fact is "Answer".', '- anchor is now.\n- fact is "Answer" at anchor.'));
    }
    const now = new Date("2026-09-13T10:00:00.000Z"), emitted = emitCelSuite(suite(root), now);
    expect(emitted.result.diagnostics.filter(d => d.severity === "error")).toEqual([]);
    expect(emitted.result.emittedCases.map(c => c.resources.find(r => r.resourceType === "Observation")?.body.effectiveDateTime)).toEqual([now.toISOString(), now.toISOString()]);
  });
});
