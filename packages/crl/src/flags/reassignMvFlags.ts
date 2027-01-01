// REFACTOR:grounded: Nautilus moves a deleted question's saved MV flag to its case result.
// SaveCodify verifies preserved history against trusted copies. Live anchors never move.
import { lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { join, relative } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { projectCaseList } from "../cel/caseLists";
import type { ResolvedCelGraph } from "../cel/imports/types";
import { resolveCelSuite } from "../cel/suite";
import type { ScenarioViewModel } from "../cre/viewModel";
import { buildSuiteExecutionModel } from "../provenance/cockpitModel";
import { buildCrlConceptLayer } from "../provenance/crlConceptLayer";
import { buildCrlStructure } from "../provenance/crlStructure";
import { collectLibs } from "../provenance/indexer";
import { executionRuntimePaths } from "../provenance/runPath";
import { coerceFlag, type MvFlag, type MvFlagAnchor } from "./mvFlag";
import { resolveAnchor, type AnchorContext } from "./mvFlagAnchor";
import { hasLegacyFlagStore, loadFlags, MV_CASE_ID_FIELD, saveFlag, writeFlagFile } from "./mvFlagStore";
import { occurrenceByNodeId, occurrenceKeyValue, occurrencesOf, parseOccurrenceKey } from "./occurrenceKey";
import { planConceptMoves, type AnchorMove } from "./openConceptMoves";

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

function originalRecord(dir: string, flag: MvFlag) {
  const file = join(dir, flag.id + ".json");
  const source = readFileSync(file, "utf8");
  const raw = JSON.parse(source);
  if (!isDeepStrictEqual(coerceFlag(raw), flag)) throw Error("Flag changed during reassignment: " + flag.id);
  return { file, source, raw };
}

// REFACTOR:grounded: only an absent signed occurrence can be history. A navigation
// orphan can also be a replacement or an ambiguous match. SaveCodify separately
// verifies the file against the original and current canonical bytes.
export function removedOccurrence(anchor: MvFlagAnchor, ctx: AnchorContext, graph: ResolvedCelGraph): boolean {
  const { library, name, occurrenceKey } = anchor;
  if (anchor.scope !== "decision" || !library || !occurrenceKey || !graph.coversTarget?.name || !graph.crlRegistry)
    return false;
  const { nodeId, signature } = parseOccurrenceKey(occurrenceKey);
  if (!/^(?:(?:when\[(?:0|[1-9]\d*)\]|otherwise)\/)*(?:when|action)\[(?:0|[1-9]\d*)\]$/.test(nodeId)
      || !signature.trim() || signature !== signature.trim() || /[\r\n`;]/.test(signature)) return false;
  // signatureFor emits qualified guards and guard→qualified action targets.
  const arrow = signature.indexOf("→");
  if (/(?:^|\/)action\[/.test(nodeId)
      ? arrow < 1 || !/.:./.test(signature.slice(arrow + 1))
      : !/.:./.test(signature)) return false;

  // collectLibs keeps one source per name. Never infer absence from a shadowed source.
  const sources = [graph.coversTarget, graph.crlRegistry.byNameLocal.get(library), graph.crlRegistry.byNamePackage.get(library)];
  const paths = new Set(sources.filter(entry => entry?.name === library).map(entry => entry!.filePath));
  if (paths.size > 1) return false;
  const owners = ctx.decisions.filter(d => d.lib === library && d.decision === name);
  // Registry discovery can skip broken local files or declared package libraries.
  if (owners.length !== 1) return owners.length === 0 &&
    !graph.diagnostics.some(d => d.kind === "crl-import" &&
      (d.underlying.kind === "parse-failure" || d.underlying.kind === "package-resolution-failure"));
  // A local use-decision occupies an action slot even though it is not flaggable.
  const decision = owners[0];
  const occupied = (nodes: typeof decision.children): boolean =>
    nodes.some(n => n.nodeId === nodeId || occupied(n.children));
  return !occupied(decision.children) && !occurrencesOf(decision).some(o => o.signature === signature);
}

export function reassignMvFlags(project: string, mode: "apply" | "check",
    options?: { originalProject: string; anchorMap: string }) {
  if (options && (mode !== "apply" || !options.originalProject || !options.anchorMap))
    throw Error("Use --original-project and --anchor-map together with --apply.");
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
  const historyIds: string[] = [];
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
    if (hit.state === "live") return false;
    // checkCaseLinks rejected malformed or partial links before coercion.
    if (flag.schemaVersion === 1 && flag.category === "validation" && flag.status === "resolved"
        && !flag.fields[MV_CASE_ID_FIELD] && removedOccurrence(flag.anchor, ctx, graph)) {
      const { raw } = originalRecord(dir, flag);
      if (raw.anchor.entityId !== undefined || !flag.anchor.label.trim()
          || flag.anchor.name !== flag.anchor.name.trim() || flag.anchor.library !== flag.anchor.library?.trim()
          || Object.values(raw.fields ?? {}).some(value => typeof value !== "string"))
        throw Error("Invalid historical flag: " + flag.id);
      historyIds.push(flag.id);
      return false;
    }
    return true;
  });
  historyIds.sort();
  const orphanIds = orphans.map(f => f.id);
  const moves: Move[] = [];
  const anchorMoves: AnchorMove[] = [];
  const report = (ok: boolean) => ({ ok, mode, historyIds, orphanIds: ok ? [] : orphanIds, moves: ok ? moves : [],
    anchorMoves: ok ? anchorMoves : [],
    ...(!ok ? { error: "Orphaned flags: " + orphanIds.join(", ") } : {}) });
  const writes = [];
  if (options) {
    const original = realpathSync(options.originalProject);
    if (!relative(root, original)) throw Error("The original and candidate must be separate projects.");
    const plans = planConceptMoves(original, flagDirectory(original), options.anchorMap, graph, ctx, orphans,
      flag => originalRecord(dir, flag));
    for (const plan of plans) {
      if (!plan) return report(false);
      anchorMoves.push(plan.move);
      writes.push(plan.write);
    }
    anchorMoves.sort((a, b) => a.flagId < b.flagId ? -1 : a.flagId > b.flagId ? 1 : 0);
  }
  if (!orphans.length || mode === "check") return report(!orphans.length);

  // Project only the affected cases in memory. Never change either saved list or regenerate native evidence.
  const linked = new Set(orphans.map(f => f.fields[MV_CASE_ID_FIELD]));
  const selected = suite.caseLists.inventory.filter(id => linked.has(id));
  const model = selected.length ? buildSuiteExecutionModel(projectCaseList({ ...suite, caseLists: { ...suite.caseLists, selected } })) : undefined;
  const cases = new Map(model?.scenarios.scenarios.map(s => [s.case.caseId, s]));
  for (const flag of orphans) {
    const caseId = flag.fields[MV_CASE_ID_FIELD];
    const scenario = caseId && cases.get(caseId);
    const node = flag.anchor.scope === "concept" || (flag.anchor.scope === "decision" && flag.anchor.occurrenceKey);
    if (flag.category !== "validation" || !node || !scenario) continue;
    const to = terminalAnchor(scenario, ctx);
    if (!to) continue;
    // Read the original record to retain history and additional fields not projected by coerceFlag.
    const { file, source, raw } = originalRecord(dir, flag);
    writes.push({ file, source, record: { ...raw, anchor: to } });
    moves.push({ flagId: flag.id, caseId, from: flag.anchor, to });
  }
  if (writes.length !== orphans.length) return report(false);
  flagDirectory(root);
  const checkSource = ({ file, source, record }: { file: string; source: string; record: MvFlag }) => {
    if (!readFileSync(file).equals(Buffer.from(source))) throw Error("Flag changed during reassignment: " + record.id);
  };
  // Catch a stale batch before writing, and check again in case another edit arrived during a prior save.
  writes.forEach(checkSource);
  for (const write of writes) {
    checkSource(write);
    if ("text" in write && write.text !== undefined) writeFlagFile(dir, write.record.id, write.text);
    else saveFlag(dir, write.record);
  }
  return report(true);
}
