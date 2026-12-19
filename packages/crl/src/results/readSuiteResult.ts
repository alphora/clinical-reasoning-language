// REFACTOR:grounded: load the selected policy's case from its ordinary results manifest.
import { readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { projectCaseList } from "../cel/caseLists";
import { celCaseCompartmentDir } from "../cel/emitter";
import { pathWithin, resolveCelSuite } from "../cel/suite";
import { suiteResultsManifestPath, type ProducerManifest } from "./manifest";
import { openSavedCases } from "./savedCases";

export interface SuiteResultRead { q?: unknown; qr?: unknown; lookedFor: string; definitionClosureSha256?: string; stale?: boolean; }
/** Single read. For a case grid, use one openSavedCases index per snapshot and load by frozen ID. */
export function readSuiteResult(inputPath: string, compartmentDir: string, expectedDefinitionClosureSha256?: string): SuiteResultRead {
  const selected = resolveCelSuite(inputPath);
  if (!selected.ok) return { lookedFor: selected.diagnostics.map(d => d.message).join("; ") };
  if (selected.suite.caseLists) {
    // REFACTOR:grounded: read just the selected pair, without authoring or engine pins.
    try {
      const full = resolveCelSuite(inputPath, "regression");
      if (!full.ok) throw Error(full.diagnostics.map(d => d.message).join("; "));
      const index = openSavedCases(full.suite);
      if (expectedDefinitionClosureSha256 && expectedDefinitionClosureSha256 !== index.definitionClosureSha256) {
        return { stale: true, lookedFor: "The saved regression forms use different policy definitions." };
      }
      // Resolve the compartment from the selected CEL, never another manifest row's claim.
      const ids: string[] = [];
      for (const { graph } of projectCaseList(full.suite).files) {
        const cel = graph.cel;
        if (!cel?.library?.name) continue;
        for (const item of cel.statements) {
          if (item.type !== "CELCase" || !item.caseId) continue;
          const subject = item.body.find(b => b.type === "CELSubjectField");
          if (subject?.type === "CELSubjectField" &&
              celCaseCompartmentDir(cel.library.name, item.name, subject.factName) === compartmentDir) ids.push(item.caseId);
        }
      }
      if (ids.length !== 1) return { lookedFor: "No unique saved form in this review selection." };
      const { q, qr } = index.load(ids[0]);
      return { q, qr, lookedFor: index.manifestPath, definitionClosureSha256: index.definitionClosureSha256 };
    } catch (error) { return { stale: true, lookedFor: String(error) }; }
  }
  const root = selected.suite.projectRoot, file = join(root, suiteResultsManifestPath());
  try {
    const manifest = JSON.parse(readFileSync(file, "utf8")) as ProducerManifest;
    const entries = manifest.cases.filter(c => c.compartmentDir === compartmentDir);
    if (entries.length !== 1) return { lookedFor: "No unique native result for this case. Run emit_results." };
    const entry = entries[0];
    if (entry.state !== "generated") return { lookedFor: `Native result: ${entry.state}${entry.reason ? ` — ${entry.reason}` : ""}` };
    const actual = manifest.provenance?.definitionClosureSha256;
    const stale = expectedDefinitionClosureSha256 !== undefined && actual !== expectedDefinitionClosureSha256;
    const out: SuiteResultRead = { lookedFor: stale ? 'Native results use different or unidentified definitions. Refresh before reviewing them as current.' : file,
      ...(typeof actual === 'string' ? { definitionClosureSha256: actual } : {}), ...(stale ? { stale: true } : {}) };
    const owned = realpathSync(join(root, "tests/results/fhir", compartmentDir));
    if (!pathWithin(realpathSync(root), owned)) throw new Error("Result compartment escapes its policy root.");
    for (const artifact of entry.artifacts ?? []) {
      if (artifact.resourceType !== "Questionnaire" && artifact.resourceType !== "QuestionnaireResponse") continue;
      const target = realpathSync(resolve(root, artifact.path));
      if (!pathWithin(owned, target)) throw new Error("Result artifact escapes its case compartment.");
      const resource = JSON.parse(readFileSync(target, "utf8"));
      if (resource.resourceType !== artifact.resourceType || resource.id !== artifact.id) throw new Error("Result resource identity differs from its manifest.");
      if (artifact.resourceType === "Questionnaire") out.q = resource;
      else out.qr = resource;
    }
    return out;
  } catch (error) { return { lookedFor: `Cannot load native results: ${String(error)} Run emit_results.` }; }
}
