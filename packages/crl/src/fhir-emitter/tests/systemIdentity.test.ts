// REFACTOR:grounded — one logical code system across the SDK, publication and facts.
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { answerCodeSystemIdentity, emitCrlTwoLane, localCodeSystemIdentity } from "../../index";
import { emitCQL } from "../../cql-emitter";
import { emitCQLImports } from "../../imports/emit";
import { validateCRLImports } from "../../imports/validate";
import { emitCelToFhir } from "../../cel/emitter/emitFhir";
import { resolveCelImports } from "../../cel/imports";
import { validateCEL } from "../../cel/validator/validator";
import { runCel } from "../../cre/run";
import { emittedSystemErrors } from "../systemIdentity";
import { localCodeSystemSlug, uniqueCapSlugForSuffix } from "../slug";

const base = "https://example.org/aaaaaaaaaa";
const prefix = base + "/CodeSystem/";
const longName = "p".repeat(56);
const folders: string[] = [];
afterEach(() => folders.splice(0).forEach(folder => rmSync(folder, { recursive: true, force: true })));
function save(path: string, text: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  return path;
}
function project(name: string, systemMaxLength?: unknown, system?: string, canonicalBase = base) {
  const root = mkdtempSync(join(tmpdir(), "crl-system-"));
  folders.push(root);
  save(join(root, "package.json"), JSON.stringify({
    name, version: "1.0.0", crl: { canonicalBase, systemMaxLength, date: "2026-12-18" },
  }));
  const file = save(join(root, "src", "crl", "policy.crl"), `library "Policy".
${system ? `terminology "Answers":
- system is \`${system}\`.
- code is \`yes\` display is \`Yes\`.
- code is \`no\` display is \`No\`.` : ""}
concept "Answer":
- shape is Record.
- type is Observation.
- value type is ${system ? "CodeableConcept" : "boolean"}.
- code is \`stable\`.
${system ? `- value domain is answer options.
- value from is "Answers":
  - not qualifying is \`no\`.` : ""}
- shape reduction is most recent.
presentation for "Answer": - question text is "Documented?".
activity "Met": - request CPGTaskRequest. - with \`Met\`.
decision "Check": - when "Answer" then recommend activity "Met".`);
  return { root, file };
}

describe("complete System target", () => {
  // @kit named-answer-options:system-limit
  it.each([99, 100, 101])("budgets an actual %i-character system including suffix", (length) => {
    expect(prefix).toHaveLength(42);
    const raw = "a".repeat(length - prefix.length - "-local".length);
    const local = localCodeSystemIdentity(base + "///", raw, 100);
    const original = localCodeSystemIdentity(base, raw);
    expect(original.url).toHaveLength(length);
    expect(original.id).toBe(localCodeSystemSlug(raw));
    const concept = "q".repeat(length - prefix.length - "a--answer-codes".length);
    const answer = answerCodeSystemIdentity("A", concept, base, 100);
    const full = answerCodeSystemIdentity("A", concept, base);
    expect(full.url).toHaveLength(length);
    for (const [before, after] of [[original, local], [full, answer]]) {
      expect(after.url).toBe(prefix + after.id);
      expect(after.url).toHaveLength(Math.min(100, length));
      if (length <= 100) expect(after).toEqual(before);
      else expect(after.id).toMatch(/-[a-f0-9]{12}-(local|answer-codes)$/);
    }
  });

  it("preserves default 64-character ids and hashes each full logical identity once", () => {
    const stem = "shared".repeat(25);
    const ids = ["a", "b"].map(tail => {
      const logical = stem + tail;
      expect(localCodeSystemIdentity(base, logical).id).toBe(localCodeSystemSlug(logical));
      const answer = answerCodeSystemIdentity("A", logical, base);
      expect(answer.id).toBe(uniqueCapSlugForSuffix("a-" + logical, "-answer-codes"));
      expect(answer.id).toHaveLength(64);
      expect(answerCodeSystemIdentity("A", logical, base, 120)).toEqual(answer);
      const limited = answerCodeSystemIdentity("A", logical, base, 100);
      expect(limited.id.slice(-25)).toBe(answer.id.slice(-25));
      expect(limited).toEqual(answerCodeSystemIdentity("A", logical, base + "/", 100));
      return limited.id;
    });
    expect(new Set(ids).size).toBe(2);
  });

  it("keeps a fitting short name even when there is no room for a hash", () => {
    expect(localCodeSystemIdentity(base, "x", 49).url).toBe(prefix + "x-local");
    expect(localCodeSystemIdentity(base, longName, 60).id).toMatch(/^[0-9a-f]{12}-local$/);
    expect(() => localCodeSystemIdentity(base, longName, 59)).toThrow(/at least 18/);
    expect(() => answerCodeSystemIdentity("A", longName, base, 66)).toThrow(/at least 25/);
    expect(() => localCodeSystemIdentity(base, "x", NaN)).toThrow(/positive/);
  });

  it.each([0, -1, 1.5, "100", null])("rejects invalid configuration %j", (target) => {
    const { file } = project(longName, target);
    expect(validateCRLImports(file).validationErrors.map(e => e.kind)).toContain("system-limit-invalid");
    expect(emitCQLImports(file).success).toBe(false);
    expect(emitCrlTwoLane(file).success).toBe(false);
  });

  it("reports an unusable prefix before attempting to publish resources", () => {
    const { file } = project(longName, 100, undefined, base + "b".repeat(41));
    const result = emitCrlTwoLane(file);
    expect(result.success).toBe(false);
    expect(result.fhir.resources).toEqual([]);
    expect(JSON.stringify(result.hardErrors)).toContain("leaves 17 characters");
  });

  it.each([true, false])("diagnoses the authored declaration without rewriting it (local %s)", (owned) => {
    const start = owned ? prefix : "https://outside.example/";
    const { file } = project("short", 100, start.padEnd(101, "x"));
    const errors = validateCRLImports(file).validationErrors;
    const error = errors.find(e => e.kind === "system-length-exceeded");
    expect(error?.location?.start.line).toBe(3);
    expect(error?.filePath).toBe(file);
    expect(error?.message).toMatch(/101.*100/);
    expect(error?.message.includes(prefix)).toBe(owned);
    expect(emitCQLImports(file).success).toBe(false);
    const result = emitCrlTwoLane(file);
    expect(result.success).toBe(false);
    expect(result.fhir.resources).toEqual([]);
  });

  it("rejects a collision between a shortened implicit system and an explicit declaration", () => {
    const { file } = project(longName, 100, localCodeSystemIdentity(base, longName, 100).url);
    const result = emitCrlTwoLane(file);
    expect(result.success).toBe(false);
    expect(JSON.stringify(result.hardErrors)).toContain("system-identity-collision");
  });

  it("checks complete system fields in captured resources without restricting other URLs", () => {
    const url = prefix.padEnd(101, "q");
    const resource = { resourceType: "CodeSystem" as const, url, extension: [{ url, valueCoding: { system: url } }] };
    const errors = emittedSystemErrors([{ resourceType: "CodeSystem", relativePath: "cs.json",
      sourceKind: "AnswerOptions", sourceName: url, resource }], 100);
    expect(errors).toHaveLength(2);
    expect(errors.map(e => e.message).join(" ")).toMatch(/cs.json.url.*extension\[0\].valueCoding.system/);
  });

  it("matches the direct CQL lane with package emission using the original logical domain", () => {
    const { file } = project(longName, 100);
    const text = readFileSync(file, "utf8");
    const options = { canonicalBase: base, localDomainId: longName, policyId: longName };
    const expected = localCodeSystemIdentity(base, longName, 100);
    const direct = emitCQL(text, { ...options, systemMaxLength: 100 });
    expect(direct.success, JSON.stringify(direct.errors)).toBe(true);
    expect(direct.result).toContain(expected.url);
    expect(emitCQL(text, { ...options, systemMaxLength: 40 }).success).toBe(false);
    expect(JSON.stringify(emitCQLImports(file).cqlByLibrary)).toContain(expected.url);
  });

  it("uses the identical system with normalized bases in CQL, profiles, CEL and CRE", () => {
    const expected = localCodeSystemIdentity(base, longName, 100);
    expect(expected.url).toHaveLength(100);
    for (const effectiveBase of [base, base + "/"]) {
      const { file, root } = project(longName, 100, undefined, effectiveBase);
      const result = emitCrlTwoLane(file);
      expect(result.success, JSON.stringify(result.hardErrors)).toBe(true);
      const definitions = result.fhir.resources.map(r => r.resource as any);
      expect(definitions.find(r => r.resourceType === "CodeSystem")).toMatchObject({
        ...expected, concept: [expect.objectContaining({ code: "stable" })],
      });
      expect(definitions.some(r => r.resourceType === "PlanDefinition" && r.id === longName)).toBe(true);
      const profiles = JSON.stringify(definitions.filter(r => r.resourceType === "StructureDefinition"));
      expect(profiles).toContain(expected.url);
      const cql = result.cqlLibraries.map(l => l.cql).join("\n");
      expect(cql).toContain(expected.url);
      expect(cql).not.toContain(localCodeSystemIdentity(base, longName).url);
      const cel = save(join(root, "tests", "data", "cel", "cases.cel"), `library "Cases".
covers "Policy".
fact "Subject":
- name is "Synthetic".
- birth date is "1970-01-01".
- defined by "Patient".
fact "Answer":
- defined by "Policy"."Answer".
- value is true.
case "Case":
- subject is "Subject".
- fact is "Answer".
- result is "Check" is "Met".`);
      const graph = resolveCelImports(cel);
      const facts = emitCelToFhir(graph).emittedCases[0]?.resources.map(r => r.body as any);
      expect(facts.find(r => r.resourceType === "Observation")?.code.coding[0]).toMatchObject({
        system: expected.url, code: "stable",
      });
      expect(runCel(graph).runs[0]?.status).toBe("pass");
    }
  });

  it.each([true, false])("preserves fitting explicit URIs (local %s) in ValueSets and CQL", (owned) => {
    const system = owned ? answerCodeSystemIdentity("Policy", longName, base, 100).url
      : "https://outside.example/".padEnd(100, "t");
    const { file } = project("short", 100, system);
    const result = emitCrlTwoLane(file);
    expect(result.success, JSON.stringify(result.hardErrors)).toBe(true);
    const definitions = result.fhir.resources.map(r => r.resource as any);
    expect(definitions.some(r => r.resourceType === "CodeSystem" && r.url === system)).toBe(owned);
    expect(JSON.stringify(definitions.filter(r => r.resourceType === "ValueSet"))).toContain(system);
    expect(result.cqlLibraries.map(l => l.cql).join("\n")).toContain(system);
  });

  it("distinguishes a saved old-System fact from an explicit false under the new System", () => {
    const { file, root } = project(longName, 100);
    const oldSystem = localCodeSystemIdentity(base, longName).url;
    const current = localCodeSystemIdentity(base, longName, 100).url;
    const original = readFileSync(file, "utf8");
    save(file, original.replace('decision "Check":', 'activity "Negative": - request CPGTaskRequest.\ndecision "Check":\nfirst:') +
      '\n- otherwise then recommend activity "Negative".');
    const cel = save(join(root, "tests", "data", "cel", "saved.cel"), `library "Saved".
covers "Policy".
fact "Subject":
- name is "Synthetic".
- birth date is "1970-01-01".
- defined by "Patient".
fact "Old Answer":
- code is "${oldSystem}|stable".
- defined by "Policy"."Answer".
- value is true.
fact "Current Answer":
- code is "${current}|stable".
- defined by "Policy"."Answer".
- value is false.
case "Old alone":
- subject is "Subject".
- fact is "Old Answer".
- result is "Check" is pause.
case "Current false":
- subject is "Subject".
- fact is "Current Answer".
- result is "Check" is "Negative".`);
    const graph = resolveCelImports(cel);
    const publication = emitCelToFhir(graph);
    expect(publication.emittedCases.map(c => c.caseName)).toEqual(["Current false"]);
    expect(publication.diagnostics).toContainEqual(expect.objectContaining({
      kind: "system-length-exceeded", message: expect.stringMatching(/104.*100/),
    }));
    const runs = runCel(graph).runs;
    expect(runs.map(r => r.status), JSON.stringify(runs.map(r => r.diagnostics))).toEqual(["pass", "pass"]);
  });

  function onlyPatient(root: string) {
    return resolveCelImports(save(join(root, "tests", "data", "cel", "patient.cel"), `library "Patient Cases".
covers "Policy".
fact "Subject":
- name is "Synthetic".
- birth date is "1970-01-01".
- defined by "Patient".
case "No inputs":
- subject is "Subject".
- result is "Check" is pause.`));
  }

  it("keeps the owning CRL error even for a patient-only case", () => {
    const { file, root } = project("x", 100, prefix.padEnd(101, "x"));
    const graph = onlyPatient(root);
    const emitted = emitCelToFhir(graph);
    expect(emitted.emittedCases).toHaveLength(0);
    const problem = { kind: "publication-preparation-failed", message: expect.stringMatching(/101.*100/),
      filePath: file, location: expect.objectContaining({ start: expect.objectContaining({ line: 3 }) }) };
    expect(emitted.diagnostics).toContainEqual(expect.objectContaining(problem));
    expect(validateCEL(graph).errors).toContainEqual(expect.objectContaining(problem));
  });

  it("refuses a generated Patient identifier exceeding the budget even when the local System fits", () => {
    const { root } = project("x", 100, undefined, base.padEnd(76, "x"));
    const result = emitCelToFhir(onlyPatient(root));
    expect(result.emittedCases).toHaveLength(0);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      kind: "system-length-exceeded", message: expect.stringMatching(/identifier.*system.*104.*100/),
    }));
  });

  it("keeps the existing unbounded package behavior", () => {
    const system = prefix.padEnd(106, "t");
    const { file } = project(longName, undefined, system);
    const result = emitCrlTwoLane(file);
    expect(result.success, JSON.stringify(result.hardErrors)).toBe(true);
    const urls = result.fhir.resources.filter(r => r.resourceType === "CodeSystem").map(r => (r.resource as any).url);
    expect(urls).toEqual(expect.arrayContaining([system, localCodeSystemIdentity(base, longName).url]));
  });
});
