// REFACTOR:grounded: Nautilus moves a deleted question's saved MV flag to its case result.
// SaveCodify only checks existence. A live anchor is never reinterpreted using a case.
import { lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { join, relative } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { projectCaseList } from "../cel/caseLists";
import { resolveCelSuite } from "../cel/suite";
import type { ScenarioViewModel } from "../cre/viewModel";
import { buildSuiteExecutionModel } from "../provenance/cockpitModel";
import { buildCrlConceptLayer } from "../provenance/crlConceptLayer";
import { buildCrlStructure } from "../provenance/crlStructure";
import { collectLibs } from "../provenance/indexer";
import { executionRuntimePaths } from "../provenance/runPath";
import { coerceFlag, type MvFlagAnchor } from "./mvFlag";
import { resolveAnchor, type AnchorContext } from "./mvFlagAnchor";
import { hasLegacyFlagStore, loadFlags, MV_CASE_ID_FIELD, saveFlag } from "./mvFlagStore";
import { occurrenceByNodeId, occurrenceKeyValue } from "./occurrenceKey";

type Move = { flagId: string; caseId: string; from: MvFlagAnchor; to: MvFlagAnchor };

function terminalAnchor(scenario: ScenarioViewModel, ctx: AnchorContext): MvFlagAnchor | undefined {
  const root = scenario.decision;
  if (!root?.resolved || !root.libraryName) return;
  const run = executionRuntimePaths(scenario, { lib: root.libraryName, decision: root.name });
  if (run.kind !== "comparable" || run.paths.length !== 1) return;
  const path = run.paths[0];
  if (path.endpoint !== "produced" || path.gaps.length) return;
  const end = path.refs[path.refs.length - 1];
  if (!end) return;
  const owner = ctx.decisions.find(d => d.lib === end.lib && d.decision === end.decision);
  const leaf = owner && occurrenceByNodeId(owner, end.nodeId);
  if (!leaf?.isLeaf) return;
  const anchor: MvFlagAnchor = {
    scope: "decision", library: leaf.lib, name: leaf.decision,
    occurrenceKey: occurrenceKeyValue(leaf), label: leaf.decision + " · " + leaf.signature,
  };
  if (resolveAnchor(anchor, ctx).state === "live") return anchor;
}

// Flag files are owned by the candidate. Never follow a redirected store outside it.
function flagDirectory(root: string) {
  let dir = root;
  for (const part of ["src", "medical-validation", "flags"]) {
    dir = join(dir, part);
    const stat = lstatSync(dir, { throwIfNoEntry: false });
    if (stat && !stat.isDirectory()) throw Error("Expected a local directory at " + dir);
    if (!stat) return join(root, "src/medical-validation/flags");
  }
  for (const name of readdirSync(dir).filter(n => n.toLowerCase().endsWith(".json"))) {
    const stat = lstatSync(join(dir, name));
    if (!stat.isFile() || stat.nlink !== 1) throw Error("Expected an unlinked flag file: " + name);
  }
  return dir;
}

export function reassignMvFlags(project: string, mode: "apply" | "check") {
  const root = realpathSync(project);
  const dir = flagDirectory(root);
  const result = resolveCelSuite(root, "regression");
  if (!result.ok) throw Error(result.diagnostics.map(d => d.message).join("\n"));
  const { suite } = result;
  const graph = suite.files[0]?.graph;
  if (relative(root, suite.projectRoot) || !graph || !suite.caseLists)
    throw Error("Choose the candidate policy root with regression cases and MV case lists.");
  const legacy = hasLegacyFlagStore(join(suite.policySrc, "cel"));
  if (legacy.present) throw Error(legacy.warning ?? "Migrate the legacy flag store first.");
  const loaded = loadFlags(dir, { checkCaseLinks: true });
  if (loaded.warning) throw Error(loaded.warning);
  const { libs } = collectLibs(graph);
  const ctx: AnchorContext = {
    decisions: buildCrlStructure(graph), concepts: buildCrlConceptLayer(graph),
    libraries: [...libs.keys()],
  };
  const orphans = loaded.flags.filter(flag => {
    // Answer edits use a concept-shaped anchor for the owning terminology. Its code may
    // intentionally be absent after a deletion. A reassigned decision anchor resolves normally.
    if (flag.anchor.scope === "concept" && flag.editRequest?.kind === "answer-crud") {
      const target = flag.editRequest.target;
      const owner = libs.get(target.library);
      return !owner || relative(root, owner.entry.filePath).replace(/\\/g, "/") !== target.file ||
        !owner.decls.get(target.terminology)?.some(d => d.kind === "terminology");
    }
    const hit = resolveAnchor(flag.anchor, ctx);
    if (hit.state === "error") throw Error(flag.id + ": " + hit.reason);
    return hit.state === "orphaned";
  });
  const orphanIds = orphans.map(f => f.id);
  const moves: Move[] = [];
  const report = (ok: boolean) => ({ ok, mode, orphanIds: ok ? [] : orphanIds, moves: ok ? moves : [],
    ...(!ok ? { error: "Orphaned flags: " + orphanIds.join(", ") } : {}) });
  if (!orphans.length || mode === "check") return report(!orphans.length);

  // Project only the affected cases in memory. Never change either saved list or regenerate native evidence.
  const linked = new Set(orphans.map(f => f.fields[MV_CASE_ID_FIELD]));
  const selected = suite.caseLists.inventory.filter(id => linked.has(id));
  const model = buildSuiteExecutionModel(projectCaseList({ ...suite, caseLists: { ...suite.caseLists, selected } }));
  const cases = new Map(model?.scenarios.scenarios.map(s => [s.case.caseId, s]));
  const writes = [];
  for (const flag of orphans) {
    const caseId = flag.fields[MV_CASE_ID_FIELD];
    const scenario = caseId && cases.get(caseId);
    const node = flag.anchor.scope === "concept" || (flag.anchor.scope === "decision" && flag.anchor.occurrenceKey);
    if (flag.category !== "validation" || !node || !scenario) continue;
    const to = terminalAnchor(scenario, ctx);
    if (!to) continue;
    // Read the original record to retain history and additional fields not projected by coerceFlag.
    const file = join(dir, flag.id + ".json");
    const source = readFileSync(file, "utf8");
    const raw = JSON.parse(source);
    if (!isDeepStrictEqual(coerceFlag(raw), flag)) throw Error("Flag changed during reassignment: " + flag.id);
    writes.push({ file, source, record: { ...raw, anchor: to } });
    moves.push({ flagId: flag.id, caseId, from: flag.anchor, to });
  }
  if (moves.length !== orphans.length) return report(false);
  flagDirectory(root);
  for (const { file, source, record } of writes) {
    if (readFileSync(file, "utf8") !== source) throw Error("Flag changed during reassignment: " + record.id);
    saveFlag(dir, record);
  }
  return report(true);
}
