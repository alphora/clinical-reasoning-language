// REFACTOR:grounded: review one saved pair by frozen ID. Producer qualification remains in verifiedRegression.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { projectCaseList } from "../cel/caseLists";
import type { CelSuite } from "../cel/suite";
import { emitCelSuite } from "../cel/suiteEmit";
import { buildProducerInputs } from "./caseInput";
import { DTR_SHA256 } from "./driver";
import { suiteResultsManifestPath, type ProducerCaseEntry, type ProducerManifest } from "./manifest";
import { assertSafePath, readVerifiedPair } from "./retry";
import { digest } from "./runtimeFingerprint";
import { regressionDefinitions } from "./verifiedRegression";

/** A snapshot of the manifest. Only a requested case reads files or reconstructs inputs. */
export function openSavedCases(suite: CelSuite) {
  const { projectRoot: root, caseLists } = suite;
  if (!caseLists || suite.purpose !== "regression") throw Error("Choose a regression suite with both review lists.");
  const lists = caseLists;
  const manifestPath = join(root, suiteResultsManifestPath("regression"));
  function readManifest() {
    assertSafePath(manifestPath, root);
    return readFileSync(manifestPath, "utf8");
  }
  const text = readManifest();
  const manifest: ProducerManifest = JSON.parse(text);
  const clock = new Date(manifest?.provenance?.inputClock ?? "");
  if (manifest?.schemaVersion !== 1 || manifest.celLibrary !== "regression" || manifest.useCase !== "prior-auth" ||
      !Array.isArray(manifest.cases) || !Number.isFinite(clock.getTime())) {
    throw Error("The saved case manifest is invalid.");
  }
  const definitions = regressionDefinitions(suite, manifest.provenance);
  const { planDefinitionId } = definitions;
  const rows = new Map<string, ProducerCaseEntry | undefined>();
  for (const row of manifest.cases) {
    const id = row?.caseId;
    if (typeof id === "string" && id) rows.set(id, rows.has(id) ? undefined : row);
  }

  function load(id: string) {
    const row = rows.get(id);
    if (!row || row.state !== "generated" || row.cleanupUncertain) {
      throw Error(`Case "${id}" has no unique saved questionnaire.`);
    }
    const projected = projectCaseList({ ...suite, caseLists: { ...lists, selected: [id] } });
    const { result } = emitCelSuite(projected, clock);
    const { inputs, diagnostics } = buildProducerInputs(result);
    const input = inputs[0];
    if (result.diagnostics.some(d => d.severity === "error") || diagnostics.length || inputs.length !== 1 || input.caseId !== id || input.sourceFile !== row.sourceFile ||
        input.caseName !== row.caseName || input.compartmentDir !== row.compartmentDir ||
        digest({ input, planDefinitionId }) !== row.inputSha256) {
      throw Error(`The saved questionnaire does not match case "${id}".`);
    }
    const pair = readVerifiedPair(root, row, { input, planDefinitionId });
    if (!pair) throw Error(`The saved questionnaire or answers for case "${id}" are missing, damaged or mismatched.`);
    // REFACTOR:grounded. Opening an older form must never imply that Smile verified its status.
    const dtr = manifest.provenance.questionnaireMode === "dtr" && manifest.provenance.dtrSha256 === DTR_SHA256;
    return { ...pair, input, dtr, identity: digest([definitions, row.inputSha256, row.artifacts, dtr]) };
  }

  // Search and list edits need a per-case answer, never an all-or-nothing inventory verdict.
  const eligible = { has(id: string) {
    try { load(id); return true; } catch { return false; }
  } };
  return { ...definitions, manifestPath, load, eligible, current: () => readManifest() === text };
}
