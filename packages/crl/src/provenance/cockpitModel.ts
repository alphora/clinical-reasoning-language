/**
 * Cockpit model — the resolve-ONCE entry the three-pane viewer shell uses (#156, C2b-2/C2c-1). One `resolveProvenance`
 * pass yields the correspondence model (source↔CRL↔CEL units), the CRL-structure view-model (decision tree), the scenario
 * render (CEL cases), and the name→frozen-caseId join — all from the same resolved graph, so their keys agree by
 * construction. (`renderScenario` runs the full CRE; it's on the debounced rebuild path.)
 */
import { leafEligibleConcepts } from "../cql-emitter/lowerLocalCodes";
import { renderScenario, type RenderScenarioResult } from "../cre";

import { buildCaseIdJoin } from "./caseIdJoin";
import { buildConceptShapeIndex, type ConceptShapeIndex } from "./conceptShape";
import { buildDefExprIndex, type DefExprIndex } from "./definedAsExpr";
import { buildCriterionIdentities, buildGuardOutlines, type CriterionIdentity, type GuardOutline } from "./guardOutline";
import { buildCorrespondenceModelFromResolved, type CorrespondenceModel } from "./correspondence";
import { buildCrlConceptLayer, type CrlConceptNode } from "./crlConceptLayer";
import { buildCrlStructure, type CrlDecisionStructure } from "./crlStructure";
import { collectLibs } from "./indexer";
import { resolveProvenance, type ResolveProvenanceResult } from "./validateFiles";
import type { ProvenanceValidationMode } from "./validators";
import type { ResolvedCelGraph } from "../cel/imports/types";
import { suiteCaseKey, validSuiteTime, type CelSuite } from "../cel/suite";
import { orderProjectedCases } from "../cel/caseLists";

export interface CockpitModel {
  correspondence: CorrespondenceModel;
  crlStructure: CrlDecisionStructure[];
  /** ALL concept declarations across the closure as addressable nodes (#166) — the CRL pane renders these alongside the
   *  decision tree; correspondence joins to them by nodeKey. */
  conceptLayer: CrlConceptNode[];
  /** Per-concept `defined as` SHAPE subtree (#187 Todo 1b), keyed by nodeKey — drives the Medical-Validation panes'
   *  faithful question/tree surface (leaf-eligibility ≡ the emitted PlanDefinition's `action.input`). Built on the
   *  shared inference walk; `leafEligible` sourced from the emitter's lowering (fail-closed on lowering errors). */
  conceptShape: ConceptShapeIndex;
  /** #187 Option-3: the operator-PRESERVING projection of the same `defined as` bodies (keyed by nodeKey) — the
   *  sem-or/and/not tree the MV Questionnaire renders as ANY OF / ALL OF boxes. Its leafEligible leaves are
   *  drift-guarded equal to `conceptShape`'s (`collectDefExprLeafKeys` == `codeIsLeavesPreorder`) — EXCEPT a
   *  `defined as exists` concept, which has no DefExpr body in increment 1 and thus knowingly diverges from
   *  `conceptShape`'s flattened operand (inert — exists never emits; closed by Todo 3's `exists` DefExpr kind;
   *  see the DRIFT GUARD carve-out in definedAsExpr.ts). */
  defExpr: DefExprIndex;
  /** #224 ii.3 Todo 3 / #242: guard OUTLINE per COMPOUND (or criterion-bearing) `when`, keyed by the `when`'s structure
   *  nodeKey — the Flow pane hangs it as the `defined as`-style operator outline (so a compound guard's operands + any
   *  criterion / `defined as` body are visible, not one opaque node). Every guard EXCEPT a single bare ref (which the
   *  single-concept path renders); a host-safety BREACH still yields a truthy outline (#233 hop-budget-0 named elided
   *  nodes), never an omission. A criterion-free compound carries no criterion nodes. */
  guardOutlines: Map<string, GuardOutline>;
  /** #233 Todo 2b: the render-INDEPENDENT canonical criterion inventory — one entry per DECLARED criterion (keyed by
   *  `criterionKey(lib,name)`), with its canonical body fingerprint + `elided`. The MV criterion-verdict GATE + chip
   *  identities source from THIS (not rendered occurrences / `soleCriterion`), so a criterion referenced ONLY in a
   *  compound/nested position — never sole — is still reviewed + gated. Built from the SAME `defExpr` as `guardOutlines`. */
  criterionIdentities: Map<string, CriterionIdentity>;
  /** The full scenario render (cases + status + the success/errors envelope so the CEL pane can show "why" on failure). */
  scenarios: RenderScenarioResult;
  /** caseViewKey(case) → frozen caseId (plain name for standalone cases, source+name for suite cases) — the join between renderScenario (keyed by name) and the correspondence (keyed by the
   *  frozen `- id is` caseId). Only cases WITH a frozen id; a name shared by ≥2 frozen cases is dropped (un-revealable,
   *  not mis-revealed). A scenario whose name is absent here renders but is not a cross-pane reveal target. */
  caseIdByName: Record<string, string>;
  /** caseViewKey identities shared by ≥2 frozen cases (dropped from caseIdByName → those cases are un-revealable). The shell surfaces
   *  these so a KE knows why some cases aren't navigable — it's a CEL data-quality signal, not a tool bug. */
  caseNameCollisions: string[];
  /** caseViewKey identities shared by >1 case in the render (FROZEN OR UNFROZEN) — the stronger mis-join guard: an unfrozen+frozen
   *  same-name pair survives caseIdByName (the frozen one wins) but is unsafe to compare. The correspondence check
   *  classifies a scenario unchecked (case-name-collision) when its name is in here, BEFORE the caseId lookup. */
  duplicateScenarioNames: Set<string>;
}

/** #242: the shared concept-projection assembly from a resolved graph — the `conceptLayer`, its `defined as` SHAPE
 *  index (`$apply` projection) and OPERATOR index (questionnaire ANY OF/ALL OF + flow guard outlines). `conceptShape`
 *  and `defExpr` are built from ONE `collectLibs` + one `leafEligibleConcepts`-per-lib pass here, so they are mutually
 *  drift-guarded equal. (`conceptLayer` runs its OWN `collectLibs` inside `buildCrlConceptLayer` — this preserves the
 *  cockpit's prior sequence exactly; it is not a single filesystem snapshot across all three.) Extracted so the cockpit
 *  AND the flow↔questionnaire parity test consume the SAME assembly — the parity test used to hand-copy these lines,
 *  which silently went stale if the cockpit changed its inputs (a false-green vector). */
export function assembleConceptProjections(graph: ResolvedCelGraph): {
  conceptLayer: CrlConceptNode[];
  conceptShape: ConceptShapeIndex;
  defExpr: DefExprIndex;
} {
  const conceptLayer = buildCrlConceptLayer(graph);
  const { libs } = collectLibs(graph);
  const leafEligibleByLib = new Map<string, Set<string>>();
  for (const [lib, info] of libs) leafEligibleByLib.set(lib, leafEligibleConcepts(info.entry.ast));
  // Pass the SAME collected `libs` (no re-collect) so the shape builder's lib set matches `conceptLayer`'s.
  const conceptShape = buildConceptShapeIndex(libs, conceptLayer, leafEligibleByLib);
  // #187 Option-3: the operator-PRESERVING projection of the same `defined as` bodies (same inputs). Its leafEligible
  // leaves are drift-guarded == conceptShape's.
  const defExpr = buildDefExprIndex(libs, conceptLayer, leafEligibleByLib);
  return { conceptLayer, conceptShape, defExpr };
}

export function buildCockpitModel(
  artifactPath: string,
  celPath: string,
  anchorPath: string,
  mode: ProvenanceValidationMode = "final",
): CockpitModel {
  const r = resolveProvenance(artifactPath, celPath, anchorPath, mode);
  return buildCockpitModelFromResolved(r, { artifactPath, celPath });
}

/** Build the cockpit model from an ALREADY-resolved provenance result — the resolve-ONCE body of `buildCockpitModel`
 *  minus the `resolveProvenance` call. Folded into `validateProvenanceFiles` (final mode) so the cockpit-correspondence
 *  gate runs the SAME resolution the shell renders, without a second pipeline pass. */
export function buildCockpitModelFromResolved(
  r: ResolveProvenanceResult,
  opts: { artifactPath: string; celPath: string },
): CockpitModel {
  const { artifactPath, celPath } = opts;
  return { ...buildExecutionModel(r.graph), correspondence: buildCorrespondenceModelFromResolved(r, { artifactPath, celPath }) };
}

/** REFACTOR:grounded: CRL/CEL execution does not depend on source correspondence. */
export function buildExecutionModel(graph: ResolvedCelGraph): Omit<CockpitModel, "correspondence"> {
  return buildExecutionModelAt(graph);
}

function buildExecutionModelAt(graph: ResolvedCelGraph, now?: Date): Omit<CockpitModel, "correspondence"> {
  const { caseIdByName, frozenCollisions, duplicateScenarioNames } = buildCaseIdJoin(graph);

  // #187 Todo 1b: the per-concept shape index. Leaf-eligibility is the emitter's own lowering
  // (`leafEligibleConcepts`, fail-closed on lowering errors) computed per source library HERE — the impure
  // step — and passed into the PURE `buildConceptShapeIndex` (keeps `cql-emitter` out of the shape builder).
  // #242: the shared assembly (also consumed by the flow↔questionnaire parity test) — one collectLibs + one
  // leafEligible pass yields conceptLayer + the drift-guarded-equal conceptShape ($apply) and defExpr (operator tree).
  const { conceptLayer, conceptShape, defExpr } = assembleConceptProjections(graph);
  // #233 Todo 2b: the canonical per-declaration criterion inventory (the gate/verdict identity source), same defExpr —
  // built ONCE and threaded into `buildGuardOutlines` so the criterion nodes' STAMPED bodyHash == the gate's inventory hash
  // structurally (one value), and a second expansion pass is dropped (disc 330 nit).
  const criterionIdentities = buildCriterionIdentities(graph, defExpr);
  // #224 ii.3 Todo 3 / #242: guard outlines for every compound (or criterion-bearing) when (Flow pane), same defExpr index.
  const guardOutlines = buildGuardOutlines(graph, defExpr, criterionIdentities);

  return {
    crlStructure: buildCrlStructure(graph),
    conceptLayer,
    conceptShape,
    defExpr,
    guardOutlines,
    criterionIdentities,
    scenarios: renderScenario(graph, { now }),
    caseIdByName,
    caseNameCollisions: frozenCollisions,
    duplicateScenarioNames,
  };
}

/** REFACTOR:grounded: every file keeps its own graph and case identity in a shared policy tree.
 * For replay supply the recorded instant and run in the original time zone. */
export function buildSuiteExecutionModel(suite: CelSuite, options?: { now?: Date }): Omit<CockpitModel, "correspondence"> | undefined {
  const now = options?.now;
  if (!validSuiteTime(now)) throw new RangeError("Suite replay requires a valid Date.");
  if (!suite.files.length) return undefined;
  const base = buildExecutionModelAt(suite.files[0].graph, now);
  const scenarios = { ...base.scenarios, scenarios: [] as typeof base.scenarios.scenarios, errors: [] as string[], caseCount: 0, passCount: 0, failCount: 0, errorCount: 0 };
  const ids: Record<string, string> = {}, collisions: string[] = [], duplicateNames = new Set<string>();
  for (const [i, file] of suite.files.entries()) {
    const rendered = i === 0 ? base.scenarios : renderScenario(file.graph, { now });
    const join = buildCaseIdJoin(file.graph);
    scenarios.success &&= rendered.success;
    scenarios.errors.push(...rendered.errors.map(e => `${file.sourceFile}: ${e}`));
    scenarios.caseCount += rendered.caseCount;
    scenarios.passCount += rendered.passCount;
    scenarios.failCount += rendered.failCount;
    scenarios.errorCount += rendered.errorCount;
    for (const sc of rendered.scenarios) {
      const identity = suiteCaseKey(file.sourceFile, sc.case.name), caseId = join.caseIdByName[sc.case.name];
      if (caseId !== undefined) ids[identity] = caseId;
      if (join.duplicateScenarioNames.has(sc.case.name)) duplicateNames.add(identity);
      scenarios.scenarios.push({ ...sc, case: { ...sc.case, identity, sourceFile: file.sourceFile, caseId } });
    }
    collisions.push(...join.frozenCollisions.map(name => suiteCaseKey(file.sourceFile, name)));
  }
  orderProjectedCases(suite, scenarios.scenarios, sc => sc.case.caseId);
  return { ...base, scenarios, caseIdByName: ids, duplicateScenarioNames: duplicateNames, caseNameCollisions: collisions };
}
