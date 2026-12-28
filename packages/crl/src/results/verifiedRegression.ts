// REFACTOR:grounded: a saved questionnaire belongs to exactly one frozen case in the complete regression run.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { resolveCelSuite, type CelSuite } from "../cel/suite";
import { isTestOnly } from "../cel/caseLists";
import { emitCelSuite } from "../cel/suiteEmit";
import { buildProducerInputs, type ProducerCaseInput } from "./caseInput";
import { digest } from "./runtimeFingerprint";
import { readRetry, readVerifiedPair, validNoForm, type SavedPair } from "./retry";
import { emitResultDefinitionClosure, type DefinitionPublicationOptions } from "./definitionClosure";
import { DTR_SHA256 } from "./driver";
import { matchesHandoff } from "./submittedHandoff";
import { ENGINE_JAR_SOURCE } from "./spawn";
import { suiteResultsManifestPath, type ProducerCaseEntry, type ProducerManifest } from "./manifest";

export interface RegressionPins {
  /** Directory containing tests/results. Omit to read the installed policy. */
  resultsRoot?: string;
  crlVersion?: string;
  jarSha256?: string;
  /** Obtain from the independently pinned runtime. A manifest cannot verify itself. */
  runtimeSha256?: string;
}
export interface RegressionCaseIndex {
  readonly inputClock: string;
  readonly manifestPath: string;
  readonly definitionClosureSha256: string;
  readonly executionDefinitionClosureSha256: string;
  readonly planDefinitionId: string;
  readonly runtimeVerified: boolean;
  readonly cases: ReadonlyMap<string, ProducerCaseInput>;
  /** All verified pairs, including paused regression controls. */
  readonly eligible: ReadonlySet<string>;
  /** Cases that may be added to a review list. */
  readonly reviewable: ReadonlySet<string>;
  /** Reads and verifies the exact bytes returned. No native execution. */
  load(caseId: string): SavedPair;
}

export function listPublicationOptions(projectRoot: string, requested?: DefinitionPublicationOptions): DefinitionPublicationOptions {
  const { crl } = JSON.parse(readFileSync(join(projectRoot, "package.json"), "utf8"));
  const date = crl?.date;
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date.slice(0,10)).toISOString().slice(0,10) !== date.slice(0,10)) {
    throw new Error("List-based regression needs a valid crl.date in package.json.");
  }
  if ((requested?.date !== undefined && requested.date !== date) ||
      (requested?.capability !== undefined && requested.capability !== "publishable")) {
    throw new Error("List-based regression uses the package crl.date and publishable capability.");
  }
  return { date, capability: "publishable" };
}

export type RegressionCheck = { ok: true; index: RegressionCaseIndex } | { ok: false; reason: string };
export function verifyRegressionResults(inputPath: string, pins: RegressionPins = {}): RegressionCheck {
  const resolved = resolveCelSuite(inputPath, "regression");
  if (!resolved.ok) return { ok: false, reason: resolved.diagnostics.map(d => d.message).join("; ") };
  try { return { ok: true, index: verifyInventory(resolved.suite, pins) }; }
  catch (error) { return { ok: false, reason: String(error) }; }
}

// Only this manifest and its verified resources may travel with the staged tree.
function assertExactFiles(root: string, expected: Set<string>): void {
  const dirs = ["tests/results"];
  while (dirs.length) {
    const dir = dirs.pop()!;
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const path = dir + "/" + entry.name;
      if (entry.isDirectory()) dirs.push(path);
      else if (!entry.isFile() || !expected.delete(path)) throw new Error("Unexpected saved result or link: " + path);
    }
  }
  if (expected.size) throw new Error("Missing saved result: " + expected.values().next().value);
}

// REFACTOR:grounded: a local handoff retains its source target even when execution substitutes a terminal.
export function regressionDefinitions(suite: CelSuite, p: ProducerManifest["provenance"]) {
  if (!suite.policyPath) throw new Error("Missing policy for the saved questionnaire.");
  const closure = emitResultDefinitionClosure(suite.policyPath, listPublicationOptions(suite.projectRoot), "mv");
  if (!closure.emitted.success || !closure.definitionClosureSha256 || closure.definitionClosureSha256 !== p.definitionClosureSha256 ||
      JSON.stringify(closure.projection) !== JSON.stringify(p.localReview)) throw new Error("The policy definitions have changed since the regression run.");
  const roots = closure.definitions.filter(r => r.resourceType === "PlanDefinition" &&
    (r.type as { coding?: { code?: string }[] })?.coding?.some(c => c.code === "workflow-definition"));
  if (roots.length !== 1 || !roots[0].id) throw new Error("Cannot identify the regression PlanDefinition.");
  return { planDefinitionId: String(roots[0].id),
    definitionClosureSha256: closure.projection?.sourceDefinitionClosureSha256 ?? closure.definitionClosureSha256,
    executionDefinitionClosureSha256: closure.definitionClosureSha256 };
}

// REFACTOR:grounded. An existing list remains readable even when a new list
// would exclude one of its cases. Only old DTR rows lack the terminal bit.
export function savedReviewState(p: ProducerManifest["provenance"], row: ProducerCaseEntry, pair: SavedPair, planId = "") {
  const legacy = p.questionnaireMode === undefined && p.dtrSha256 === undefined;
  const dtr = p.questionnaireMode === "dtr" && p.dtrSha256 === DTR_SHA256;
  const terminal = dtr && (row.terminal === undefined
    ? typeof row.actualDisposition === "string" && row.actualDisposition.trim().length > 0
    : row.terminal === true);
  // REFACTOR:grounded. Historical rows remain readable. A label alone never
  // exempts an unfinished response. Keep test-only cases outside new lists.
  const canonicalHandoff = dtr && row.terminal === true && row.canonicalHandoff &&
    matchesHandoff(planId, p.localReview, row.canonicalHandoff, row.actualDisposition)
      ? row.canonicalHandoff : undefined;
  const accepted = pair.qr.status === "completed" || (pair.qr.status === "in-progress" && !!canonicalHandoff);
  const validEvidence = row.canonicalHandoff === undefined || !!canonicalHandoff;
  const reviewable = legacy || (terminal && validEvidence && accepted && !isTestOnly(row.sourceFile ?? ""));
  return { dtr, terminal, reviewable, ...(canonicalHandoff ? { canonicalHandoff } : {}) };
}

function verifyInventory(suite: CelSuite, pins: RegressionPins): RegressionCaseIndex {
  if (!suite.caseLists || !suite.policyPath) throw new Error("Expected a complete regression inventory and both MV lists.");
  const root = pins.resultsRoot ?? suite.projectRoot;
  const manifest = readRetry(root, "regression", "prior-auth", true, reason => {
    throw new Error("Cannot load saved regression results: " + reason + ". Install the complete verified regression output.");
  });
  const p = manifest.provenance;
  const clock = new Date(p.inputClock!);
  if (clock.toISOString() !== p.inputClock || !Number.isFinite(Date.parse(manifest.generatedAt))) throw new Error("Invalid native result clock.");
  if (typeof p.crlVersion !== "string" || !p.crlVersion || p.crlVersion !== (pins.crlVersion ?? require("../../package.json").version) ||
      typeof p.producerJarSha256 !== "string" || !/^[a-f0-9]{64}$/.test(p.producerJarSha256) ||
      p.producerJarSha256 !== (pins.jarSha256 ?? ENGINE_JAR_SOURCE.sha256) ||
      !/^[a-f0-9]{64}$/.test(p.runtimeSha256!) || (pins.runtimeSha256 !== undefined && p.runtimeSha256 !== pins.runtimeSha256)) {
    throw new Error("The producer, engine or runtime does not match the requested regression run.");
  }
  const definitions = regressionDefinitions(suite, p);
  const { planDefinitionId } = definitions;
  const emitted = emitCelSuite(suite, clock).result;
  const built = buildProducerInputs(emitted);
  const errors = [...emitted.diagnostics.filter(d => d.severity === "error"), ...built.diagnostics];
  if (errors.length) throw new Error("Cannot reconstruct regression inputs: " + errors.map(d => d.message).join("; "));
  if (built.inputs.length !== suite.caseLists.inventory.length || manifest.cases.length !== built.inputs.length) {
    throw new Error("Regression manifest does not cover the full case inventory.");
  }
  const entries = new Map<string, ProducerCaseEntry>();
  for (const row of manifest.cases) {
    if (!row.caseId || entries.has(row.caseId)) throw new Error("Missing or duplicate frozen regression result ID.");
    entries.set(row.caseId, row);
  }
  const files = new Set([suiteResultsManifestPath("regression")]);
  const cases = new Map<string, ProducerCaseInput>(), eligible = new Set<string>(), reviewable = new Set<string>();
  function load(id: string): SavedPair {
    const input = cases.get(id), entry = entries.get(id);
    const pair = input && entry && readVerifiedPair(root, entry, { input, planDefinitionId });
    if (!pair) throw new Error(`Case "${id}" has no valid saved Questionnaire and QuestionnaireResponse pair.`);
    return pair;
  }
  for (const input of built.inputs) {
    const id = input.caseId!, row = entries.get(id);
    if (!id || cases.has(id) || !row || row.sourceFile !== input.sourceFile || row.caseName !== input.caseName ||
        row.compartmentDir !== input.compartmentDir || row.inputSha256 !== digest({ input, planDefinitionId }) ||
        !row.producedAt || !Number.isFinite(Date.parse(row.producedAt)) || row.cleanupUncertain) {
      throw new Error(`Regression result does not match frozen case "${id}".`);
    }
    cases.set(id, input);
    if (validNoForm(row) && row.canonicalHandoff === undefined) continue;
    if (row.state !== "generated") throw new Error(`Case "${id}" is not ready for review (${row.state}).`);
    const state = savedReviewState(p, row, load(id), planDefinitionId);
    if (row.canonicalHandoff !== undefined && !state.canonicalHandoff)
      throw new Error(`Invalid saved canonical handoff for case "${id}".`);
    if (state.reviewable) reviewable.add(id);
    for (const artifact of row.artifacts!) files.add(artifact.path);
    eligible.add(id);
  }
  assertExactFiles(root, files);
  for (const name of ["default", "selected"] as const) {
    for (const id of suite.caseLists[name]) if (!eligible.has(id)) throw new Error(`${name}.json contains case "${id}" without a reviewable form.`);
  }
  return { inputClock: p.inputClock, manifestPath: join(root, suiteResultsManifestPath("regression")),
    ...definitions, runtimeVerified: pins.runtimeSha256 !== undefined,
    cases, eligible, reviewable, load };
}
