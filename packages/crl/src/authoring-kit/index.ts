// REFACTOR:grounded (MR10): authored activities use CPGTaskRequest and produce FHIR Task.
// REFACTOR:grounded (review642): one kit; applicability never filters teaching.
import { UNCERTAINTY_REFERENCE_CRL, UNCERTAINTY_REFERENCE_CEL } from "./uncertaintyExample";
import { ANSWER_EXAMPLE_BASE, ANSWER_EXAMPLE_TERMS, ANSWER_EXAMPLE_CEL, answerExampleSource } from "./answerExample";
import { INTAKE_CRL, INTAKE_CEL, DATETIME_ANSWER } from "./intakeExample";
import { quantityIntakeSource, QUANTITY_INTAKE_CEL } from "./quantityIntakeExample";
import { questionUnitSource } from "./questionUnitExample";
import { quantityThresholdSource } from "./quantityThresholdExample";
import { SELECTION_REFERENCE_CRL, SELECTION_REFERENCE_CEL } from "./selectionExample";
import { QUANTITY_EXAMPLE_DECLARATION, QUANTITY_EXAMPLE_FACT } from "./quantityExample";
import { REUSED_CONDITION_SNIPPET, REUSED_CONDITION_CRL, REUSED_CONDITION_CEL, SHARED_CONTINUATION_CRL, SHARED_CONTINUATION_CEL } from "./decisionExamples";
import { CODED_SOURCE_POLICY } from "./codedSourceExample";
import { SOURCE_ORDER_EXAMPLE } from "./sourceOrderExample";
/**
 * `authoring_kit` — the self-contained authoring knowledge a fresh-context KE
 * agent needs to encode an artifact, served
 * over MCP (no filesystem access to this repo required).
 *
 * Design (see .vibe-tools/discussions/084): the type vocabularies are imported
 * from the generated grammar wrappers (source of truth — they can't drift); the
 * prose rules are anchored to docs/validator rule-names; every example and the
 * reference artifacts are validated by the unit test (no unverified CRL ships);
 * `contentHash` is derived so the kit's identity can't lie.
 */
import { CANONICAL_TERMINAL_CRL, CANONICAL_TERMINAL_CEL } from "./canonicalTerminalExample";
import audit from "./audit.json";
import { aggregateDomainSource } from "./aggregateDomainExample";
import { PATIENT_GENDER_CRL } from "./genderExample";
import { buildKitIndex } from "./navigation";
import { artifactRequirements } from "./requirements";
import { createHash } from "node:crypto";

import { DISPOSITION_CATEGORIES } from "../dispositions/categories";
import { activityTypes } from "../grammar/activityTypes";
import { conceptTypes } from "../grammar/conceptTypes";
import { conceptValueTypes } from "../grammar/conceptValueTypes";
import { ENGINE_JAR_SOURCE } from "../results/spawn";

import {
  DISPOSITION_ARBITRATION_REFERENCE_CEL,
  DISPOSITION_ARBITRATION_REFERENCE_CRL,
  PA_DETERMINATION_REFERENCE_CEL,
  PA_DETERMINATION_REFERENCE_CRL,
  PATIENT_AGE_BOTH_REP_REFERENCE_CRL,
  PUBLICATION_REFERENCE_CRL,
  SOURCE_DELEGATED_DECISION_REFERENCE_CEL,
  SOURCE_DELEGATED_DECISION_REFERENCE_CRL,
} from "./reference";
import type {
  AuthoringKit,
  ConceptLayerEntry,
  DispositionModel,
  ForceModel,
  JudgeLens,
  KitExample,
  KitRule,
  ReferenceArtifact,
  TypeAllowlist,
  VerificationLegendEntry,
  VerifyLoop,
} from "./types";

export type {
  AuthoringKit,
} from "./types";

// "1.0" → "1.1": additive shape change — the `judgeLens` field (the waiver-adjudication rubric) joins the kit.
// "1.1" → "1.2": SHAPE change for the KE decision-composition teaching package (§0–§4) — four additions:
//   (1) `forceModel` (the §0 force levels — read first); (2) per-rule `clauses` (the machine-readable
//   default/invariant/validator-enforced force breakdown, each invariant clause carrying a RESOLVABLE `test`);
//   (3) a SECOND judge-lens family `judgeLens.composition` (the §2/§3 source-fidelity checks with no
//   mechanical home — invented-determination-boundary / hollowed-criteria / dropped-or-added-criterion); and
//   (4) `verifyLoop.methodologyRequirements` (the §4 durable per-policy checks an invariant `test` anchors to
//   via `verifyLoop:<id>`). All four ship together as the single 1.1→1.2 shape change.
// "1.2" → "1.3": CONTENT change — adds the tightly-scoped patient-age both-representation exception (the one
//   `definition is` carve-out). A both-rep concept `code is <age-code>` + `definition is age today at least <N>
//   years` recency-merges a local age Observation with the live age computed over `Patient.birthDate`; earned
//   because Patient.birthDate is a genuine clinical record that can COMPUTE the age. Adds the CONCEPT_LAYER_MODEL
//   both-rep entry, the `patient-age-both-rep` rule, the carve-out wording in concept-form / boundary, the
//   verifyLoop `doesNotProve` recency-execution note, and the `patient-age-both-rep-reference.crl` exemplar.
//   AGE ONLY — the SOLE sanctioned `definition is` exception; do NOT generalize.
// "1.3" → "1.4": SHAPE + CONTENT change — the `useCase` specialization axis (#191 lattice). Additions:
//   (1) `useCase` + `chain` on the payload (the resolved edge chain, name-order); (2) every `KitRule`,
//   `ReferenceArtifact`, and `verifyLoop.methodologyRequirement` carries an `edge` (`cpg` | `prior-auth`);
//   (3) an advisory `facets?` channel present only on the `prior-auth` chain (non-selector, home-TBD).
//   The PA/CPG-FUSED `dispositions` rule is UN-FUSED: its CPG-base prose stands alone (plain activity / no
//   invented verbs / no rationale-at-site / disposition-type-follows-act) and its PA `communicated-not-ordered`
//   invariant RELOCATES to the `prior-auth` `pa-disposition-set` rule (it is NOT a dup of that rule's
//   shared-lib-membership clause — the two anchor DIFFERENT verifyLoop checks). PA boundary items + PA reference
//   artifacts move to the `prior-auth` edge. BEHAVIOR CHANGE: `getAuthoringKit(stage)` with no `useCase` now
//   returns the neutral `cpg` base, NOT PA — pass `useCase:"prior-auth"` for the PA kit (fail-loud, never
//   silent-PA). TWO distinct contentHashes now (one per useCase); the PA seat re-syncs on the bump.
// "1.4" → "1.5": SHAPE + CONTENT change — the configurable-PA-leaves determination model (T3a). The prior-auth
//   `pa-disposition-set` rule is rewritten config-driven (determinations are configured `<category>.<key>` plain
//   activities; certify/not-certify/pended = PAS review-actions; membership/communicated-not-ordered/finality-by-mode
//   are always-on invariants that are ALSO validator-enforced when the project configures `crl.dispositions`). Two
//   new prior-auth rules (`configure-dispositions`, `disposition-mode`). The verifyLoop `shared-lib-membership` →
//   `configured-membership` and `no-pend` → `finality-by-mode`. The three advisory `facets` are RETIRED (they became
//   concrete rules); a new prior-auth `dispositionModel` field surfaces the framework categories + config contract.
//   T3b (same schemaVersion, hash re-pinned): migrated the PA reference artifacts to the config-driven model
//   (local `<category>.<key>` activities; removed the shared `medical-policy-determination.crl`, 12→11 artifacts).
// "1.5" → "1.6": CONTENT change (KE #203 Todo 6) — adds the `review-flags` authoring rule (cpg/process; teaches all
//   four tags customer-confirmable / internal-inconsistency / open-fork / fidelity-defect{direction}) + 3 cross-scope
//   examples (open-fork on a concept, fidelity-defect on a decision, gap-filed the not-a-flag contrast), the LEAN
//   form (gist + fields in the `.crl`; rich detail in a tracker
//   issue filed at creation, linked via the new optional `; ref`), and the `@gap-filed` (not-a-flag pointer)
//   contrast. NO payload-shape change. BOTH useCase hashes re-pin (schemaVersion is in the hashed base AND the
//   cpg-edge rule/examples inherit into the prior-auth chain). Registry companion: metadata-registry.json v0.3.1
//   adds the optional `ref` field to the four flag tags (so the taught `; ref` is registry-grounded).
// "1.6" → "1.7": CONTENT change (KE #203 Piece 1) — the `review-flags` rule gains a phase-boundary + PRESERVATION
//   clause: the four flags are EXTRACTION concerns (CRL-vs-narrative fidelity); the new `category:validation`
//   `@validation-concern` (CRL-vs-CUSTOMER-INTENT) is authored by a HUMAN in MV — the extraction agent does NOT
//   author it but MUST preserve it across re-extraction. Registry companion: metadata-registry.json v0.3.2 adds the
//   `@validation-concern` tag + the reference-point category discriminator + the reRunReplaceRule preservation entry.
//   NO payload-shape change. BOTH useCase hashes re-pin.
// "1.7" → "1.8": CONTENT change (KE #207) — the `review-flags` rule gains an EMIT clause documenting Todo 5's shipped
//   status-aware CQL emit (already reviewed + shipped b21b8e5): an OPEN flag at `concept` scope renders as a CQL block
//   comment on the concept's `define`; `decision`/`library` scope is gate-only (no CQL — decision-scope emit reserved
//   for a FHIR `.meta` marker, #206); `resolved` emits nothing; no FHIR flag emit yet. Teaches the KE that the SCOPE
//   they pick is also the downstream surface. NO payload-shape change, NO registry change (the behavior is data-driven
//   from the existing registry `emit` block). BOTH useCase hashes re-pin (schemaVersion is in the hashed base).
// "1.8" → "1.9": CONTENT change (KE #205/#203) — the `review-flags` rule gains a WRITE-TOOLS clause (author flags via
//   the `create_flag`/`set_flag_status` MCP tools, not by hand-editing meta lines); registry companion metadata-registry
//   .json v0.3.3 adds `@validation-concern`'s optional `; kind` triage enum (the KE-delivered validation taxonomy) + the
//   GAP-3 occurrence-`key` note. NO payload-shape change. BOTH useCase hashes re-pin.
// "1.9" → "1.10": CONTENT change (#212 step 4c) — review FLAGS left `.crl` for the `.crl/flags/` store. The `review-flags`
//   rule is rewritten to the store model: a flag is NOT a `- meta is` line but a `.crl/flags/<id>.json` record authored via
//   `create_flag` (path-required, WRITES the store, does NOT return `.crl` source); the emit clause now states flags do NOT
//   emit to CQL/FHIR (they left the registry); `@fidelity-defect`'s `direction` is enforced by `create_flag` (not the `.crl`
//   validator); the 3 flag EXAMPLES became `text` tool-call illustrations (a `.crl` flag tag would now be `meta-unknown-tag`).
//   `@gap-filed` stays a `.crl` meta tag. Registry companion metadata-registry.json v0.3.4 removed the flag entries + flagModel.
//   NO payload-shape change. BOTH useCase hashes re-pin.
// "1.10" → "1.11": CONTENT change (KE #234) — the `decision-composition` invariant was UNFALSIFIABLE: nothing anchored
//   "one fact," so the composite's own NAME supplied it (name four diseases `Substantial Co Morbidity` → they become its
//   "representations" → every disjunction is rung-1 → the invariant can never fail). Adds a UNIT ANCHORING invariant clause
//   (the one fact must be nameable WITHOUT the composite's label; co-occurrence tell: SEPARATE independently-occurring
//   events are DISTINCT criteria, alternative records of the SAME underlying occurrence are one fact; mechanical corollary: an operand
//   that is also a guard atom is a distinct criterion), amends the rule `why` + the `hollowed-criteria` judge guidance/4th
//   checkpoint, and REPLACES the `Failed Conservative Therapy` `defined as` EXAMPLE (an EXPIRED pre-#224 workaround — a `when`
//   took a single concept ref, so `defined as ( A sem-or B )` was the only way to feed a disjunction into a branch) with the
//   guard-`or` `criterion` form + adds a genuine rung-1 example (viral suppression) and the vacuity-trap DON'T. PROPAGATION
//   (the payload MISSED this): the flagship `criteria-decision-reference` artifact committed the exact outlawed pattern —
//   `Failed Conservative Therapy` re-grounded to a `criterion` (truth-identical, CEL cases unchanged; the artifact now
//   executes ZERO `defined as` end-to-end — deliberate, the language layer covers inference execution); the `concept-form`
//   rule + conceptLayerModel `defined as` + model prose + `docs/decision-shapes.md` (cited-by-name) all re-worded off the
//   FCT-as-inference gloss. Examples-harness contract EXTENDED: `valid:false` + no `expectRule` = a JUDGE-lens violation that
//   is validator-clean (only `unresolved-reference`). NO payload-shape change. BOTH useCase hashes re-pin (schemaVersion is
//   hashed AND the cpg-edge rule/examples/judgeLens inherit into prior-auth; the prior-auth-edge artifact reinforces the PA move).
// "1.11" → "1.12": CONTENT change (KE #234 follow-ups on 1.11). Three fixes, no payload-shape change. (1) FINDING 4 —
//   the vacuity-trap EXAMPLE now DECLARES its four disease operands, so pasting it is fully validator-clean (ZERO
//   unresolved-reference noise); the judge-lens `hollowed-criteria` violation is its only blemish, which is the point.
//   (2) FINDING 2 — 1.11 left the sanctioned rung-1 `defined as` construct with NO end-to-end referenceArtifact (the
//   FCT conversion removed the last one). The `criteria-decision-reference` artifact regains a GENUINE rung-1 pair
//   ("Viral Suppression Documented" = a lab result OR a chart note of ONE occurrence) wired as a third nested `when`
//   node on the approve path — it EMITS (one opaque `condition[]`, the sem-or collapsed in CQL) AND RUNS (5 CEL cases:
//   approve via the lab arm, approve via the chart arm, deny when neither record is present, + the two prior deny
//   nodes). DELIBERATE reversal of the 1.11 "no `defined as` survives in the artifact" state — one genuine exemplar
//   returns. (3) FINDING 1 — a SIZE clause on `decision-composition`: a `when` gated by `or` lowers to the
//   PlanDefinition in DNF (K arms, the downstream subtree DEEP-CLONED under each — ~K×(S+1) actions, and a mixed
//   `and`-of-`or` guard multiplies the arm count cartesianly), the transparent-but-unbounded counterpart to `defined
//   as`'s ONE opaque bounded `condition[]`; flags #236 (which MEASURED a ~51× PlanDefinition blow-up on a real policy)
//   as load-bearing for the recommended distinct-criteria shape at scale. (Finding 3 — the
//   schemaVersion-vs-contentHash convention — was RESOLVED by the operator in favour of KEEPING the convention:
//   schemaVersion bumps on any content change and the change CLASS is read from this version-history tag; hence this
//   CONTENT bump moves schemaVersion.) BOTH useCase hashes re-pin (the cpg-edge decision-composition clause + examples
//   inherit into prior-auth; the artifact rides the prior-auth edge).
// "1.12" → "1.13": CONTENT change (#215 — the patient-age UPPER-bound predicate). The `patient-age-both-rep`
//   rule + its clauses, the `concept-form` carve-out mentions, the conceptLayerModel both-rep entry, and the
//   `patient-age-both-rep-reference.crl` exemplar all WIDEN from `at least <N>` to the full comparator set:
//   `at least` (≥) / `at most` (≤) / `under` / `younger than` (<). Teaches: the upper bounds are the engine-verified
//   alternative to the INCORRECT `sem-not "Age N Or Older"` complement (unknown age → FALSE/deny under closed world,
//   not TRUE — a measured wrong determination); the truncation equivalence `at most 21` ≡ `under 22`; the anchored
//   `age at start of <ref> <cmp> <N> years` form; and that `validate_crl` now REJECTS an unsupported comparator
//   (`less than`) / non-year unit at author time (#215). The reference exemplar gains an `Under Twenty One` (`under
//   21`) both-rep concept + pediatric decision (both concepts carry the do-not-persist marker; the shared activities
//   use NEUTRAL payload text so a pediatric approval does not read "adult"). The `value type is boolean` clause is
//   annotated: enforcement of a non-boolean declaration is tracked (#241). Also CORRECTS a pre-existing prose error the
//   panel caught: the recency merge keys on `Observation.effective` (DTR/SDC extraction populates it from
//   QuestionnaireResponse.authored), NOT `Observation.issued` — 5 kit sites fixed. The unknown-age teaching is qualified
//   to the EXACT closed-world cell (no usable birthDate AND no local assertion → FALSE; a session-fresh local TRUE still
//   wins), and the anchored `age at start of` form is marked engine-supported but a COMPUTE-ONLY inference OUTSIDE the
//   both-rep carve-out. NO payload-shape change. BOTH useCase hashes re-pin (schemaVersion is hashed AND the cpg-edge
//   rule/model/reference inherit into the prior-auth chain).
// "1.13" → "1.14": CONTENT change (#230) — the review-flag STORE moved from the untracked `<policy>/.crl/flags/` (artifact
//   root, outside every KELP entity → never captured by `kelp save`, dirtied the worktree, blocked `kelp lock`) into the
//   `medical-validation/flags/` subfolder of the tracked `medical-validation` entity. The `review-flags` rule + examples now
//   teach the new location, and a new clause documents the migration: `create_flag`/`set_flag_status` REFUSE with
//   `reason: legacy-flag-store-present` while records remain at the old `.crl/flags/` path (manual migration required). NO
//   payload-shape change beyond the one added clause. BOTH useCase hashes re-pin (schemaVersion is hashed AND the cpg-edge
//   review-flags rule inherits into the prior-auth chain).
// "1.14" → "1.15": CONTENT change (#250) — the PROVENANCE/PROMOTION verify-loop note now teaches the derivedFrom
//   carrier-relative portability gate: carrier/CLI producer output is conformant (a dest-less MCP generate saved elsewhere
//   needs normalizing), the gate bites legacy + hand-edited records, validate_provenance grades `derived-from-*`
//   warning-in-transition/error-at-delivery, and normalize_provenance (per-record write; exit 0 = every record
//   normalized+oracle-verified — then re-validate, since the D2 artifact↔sidecar cross-check runs only in validate; exit 2
//   = residue: a dead path → --search-root, else adjudicate) is the repair. NO payload-shape change. BOTH useCase hashes
//   re-pin (schemaVersion is hashed AND the base note inherits into both chains).
// #257 (schemaVersion 1.15→1.16): the concept-model redesign makes `value type` REQUIRED on EVERY concept
//   (A.10 — `missing-value-type` is now a validator ERROR). Every reference-artifact/example concept declares
//   its `value type` (the case-feature determinations are `value type is boolean`). NO doctrine change — the
//   examples gain the now-mandatory shape. BOTH useCase hashes re-pin (schemaVersion is hashed + the concept
//   declarations inherit into both chains).
// #257 (schemaVersion 1.16→1.17): the concept-model PROSE — teach what `value type` MEANS (1.16 added the shape
//   mechanically). New `value-type` rule (published-shape doctrine; the ROLE heuristic — boolean=determination
//   incl. any guard-consumed concept / Quantity=measurement / CodeableConcept=coded refinement / scalar; the
//   A.10b guard⇒boolean lesson; VALUE-PRESERVING inference taught to the SHIPPED rule-B composition-leaf /
//   bare-ref / posrep checks, not the design-doc's looser sentence; NORMATIVE-vs-SHIPPED so use-site typing is
//   not over-claimed — #266; the `defined as exists` LANE MATRIX as CAPABILITY-STATUS, NOT a usable Stage-1 form
//   — run_decision status:errors on it, #270). `concept-form` gains `value type is` + the composition
//   `concept = value type + (n source contributions and/or ≤1 derived)` (framed via the existing scope tags so Stage-1's
//   producer boundary is unchanged); a leading `value type` conceptLayerModel entry; the stale posrep `form` fixed
//   to the fully-explicit self-describing shape; the patient-age `#241` annotation reconciled with rule-B.
//   Correlated resource-level temporal refinement is DEFERRED (boundary-OUT; a scope note only, no syntax). Design
//   round: disc 407 (both design arms; the C4 defer/teach split resolved on the verified run_decision status:error
//   fact). BOTH useCase hashes re-pin (schemaVersion is hashed + the cpg rule/model inherit into both chains).
// #257 (schemaVersion 1.17→1.18): SHAPE + CONTENT — the artifact `verification` taxonomy + the reachable v3
//   multi-representation exemplar. SHAPE: `ReferenceArtifact` gains a REQUIRED `verification` tier
//   (`cre-run` | `engine-run` | `validate-only`), and the payload gains a `verificationLegend` (the in-payload
//   meaning of each tier — a TS docstring never reaches the MCP consumer). CONTENT: all 11 existing artifacts get
//   a tier (the 5 decision `.crl`+`.cel` pairs `cre-run`; patient-age `engine-run` = construct verified at
//   `$r5.apply` POINT-IN-TIME, honestly NOT a per-build regression over the exact artifact); the mammogram
//   multi-source + BMI exemplar ships as `representation-reference.crl` (edge cpg, `validate-only`) — reachable so
//   a remote-MCP consumer can READ the value-preserving `sem-or` union (a missing worked `sem-or` regenerated the
//   "defined-as is boolean" misconception, disc 398). The kit `boundary` (posrep + `definition is` entries)
//   cross-references it as a forward-looking capability PREVIEW (proof axis) that is still OUT of scope to AUTHOR
//   (authoring-scope axis) — the two axes are orthogonal. The `reference.ts` "proven, not asserted" header +
//   `concept-form`/`value-type` dead-path refs are corrected. Design round: disc 408 (both design arms; two
//   criticals — patient-age engine-run overstatement resolved to point-in-time construct verification, and the
//   boundary contradiction resolved by the proof-vs-authoring-axis cross-refs). BOTH useCase hashes re-pin.
// #257 age slice (schemaVersion 1.18→1.19): T1 MECHANICAL kit migration for the patient-age →
//   posrep recency change. The `definition is age today` carve-out is RETIRED (replaced by a Patient
//   age `source representation` whose `value projection is age today …` recency-merges with a local
//   `code is` override); `patient-age-both-rep-reference.crl` is migrated to that form so it validates
//   clean. This is the mechanical/compat half only — the DEEPER kit re-teach (the CONCEPT_LAYER_MODEL
//   both-rep entry, the `patient-age-both-rep` rule prose, the boundary `definition is` carve-out
//   wording, the representation-reference exemplar) is T3, in the SAME pre-release work-set (no release
//   ships between). Design + impl rounds: disc 409. BOTH useCase hashes re-pin (the migrated exemplar
//   inherits into both; schemaVersion is hashed).
// #257 age slice (schemaVersion 1.19→1.20): T3 — the DEEPER kit RE-TEACH deferred by T1, in the SAME
//   pre-release work-set (no release ships between T2 and this). Patient age is now taught as a Patient
//   `source representation` with a `value projection` (NOT a `definition is` carve-out — the carve-out is
//   retired): the `patient-age-both-rep` rule is RENAMED `patient-age-projection` and reframed to teach
//   BOTH shapes (standalone / `code is`+projection recency); the CONCEPT_LAYER_MODEL entries, `concept-form`
//   rule, methodology, boundary, `doesNotProve`, the two ReferenceArtifact `purpose` strings, and the SUMMARY
//   are swept clean of the retired `definition is age today` doctrine (a serialized-payload anti-regression
//   test now guards it). UNITS widen to `years|months` (#257 T2). The `representation-reference` exemplar +
//   its byte-pinned fixture gain a STANDALONE months age `value projection` concept (`Patient Under Six
//   Months`) — validate-only, so the engine-run patient-age artifact keeps its honest years-recency
//   $r5.apply claim (transfers via T1 byte-identity); the retirement error repoints at the served exemplars
//   by name. The served artifact FILENAME `patient-age-both-rep-reference.crl` is kept as a stable identity.
//   Version-history comments above are HISTORICAL records — left untouched. Design + impl rounds: disc 411.
//   BOTH useCase hashes re-pin.
// #257 age slice (schemaVersion 1.20→1.21): T3 impl-panel follow-up (disc 411 impl round). Honesty fixes on
//   the T3 re-teach: (1) the `value projection` catalog-boundary claim is NARROWED — only the age-today family
//   is tool-ENFORCED; any other projection phrase parses+validates but is runtime-DEFERRED / OUT-by-rule, not
//   tool-rejected (a non-age projection like `convert to canonical units` validates clean; concept-model-t1
//   test). (2) `coded from` and `value projection` are INDEPENDENT slots (grammar permits both on one rep),
//   not an exclusive-or. (3) the RECENCY concept's `type is Observation` is EFFECTIVE/implicit (the exemplar
//   omits it), reworded so it no longer contradicts concept-form's "exemplars are explicit". (4) `validate-only`
//   legend + the representation-reference `purpose` reworded so "the age construct is runtime-shipped" ≠ "this
//   artifact is engine-run" (artifact tier vs construct status). Non-payload comments (reference.ts docstring)
//   + the serialized-payload guard (regex + semantic pins) also hardened — see tests. BOTH useCase hashes re-pin.
// #271 (schemaVersion 1.21→1.22): teach the project-config REQUIREMENT that landed with the canonicalBase
//   precursor slice — a content project's `package.json` must declare `crl.canonicalBase`; the emitted local
//   CodeSystem url is `<canonicalBase>/CodeSystem/<domain>-local`, so CQL/CEL emit now hard-errors
//   `missing-canonical-url-base` without it (the urn fallback is removed — the CQL lane now matches the FHIR
//   lane, which always required it). Added to VERIFY_LOOP_NOTE_BASE (the project-root/package.json note), incl.
//   the `emit_cql`-needs-a-`path` consequence. NO payload-shape change. BOTH useCase hashes re-pin (schemaVersion
//   is hashed AND the base note inherits into both chains).
// #189 grammar+validation slice IMPL 4 (schemaVersion 1.22→1.23): the concept-model `value type` requirement is
//   now SHAPE-CONDITIONAL. The #189 validation slice shipped the concept-level `- shape is Scalar | Record |
//   RecordSet.` cardinality line (A.10 relaxation: `missing-value-type` is a validator ERROR only for a Scalar
//   concept — the default; a `shape is Record | RecordSet` concept may omit `value type` and takes its result
//   type from `type is`). The kit's global "value type REQUIRED on EVERY concept / A.10 is an ERROR" claim was
//   FALSE against the shipped validator (a contradiction for a KE authoring a non-Scalar concept) — reworded to
//   shape-conditional in the `value-type` rule (+ its validator-enforced clause), `concept-form`, and the
//   CONCEPT_LAYER_MODEL `value type` entry. Added a MINIMAL `shape is` CONCEPT_LAYER_MODEL entry (scope `out`):
//   Scalar is the default + only Stage-1 shape; Record/RecordSet DECLARE cardinality intent, are validate-only
//   (NOT emit-active — a reduction on one trips `emit-reduction-not-active`; emit activates at the #189 flip),
//   and are OUT of Stage-1 authoring. Teach-what-works: the marker exists + parses + validates, so a KE reading a
//   validate-only capability artifact understands it; authoring Record/RecordSet stays deferred. NO other
//   payload-shape change. BOTH useCase hashes re-pin (the cpg concept-model rules/model inherit into prior-auth).
// #189 full-slice sanity panel follow-up (schemaVersion 1.23→1.24): KE-facing honesty fixes from the closing
//   two-arm panel (disc 415 R4). (1) The `code is` CONCEPT_LAYER_MODEL entry now names the `no-bare-scalar-code`
//   validate-only MIGRATION PROMPT (fires on every bare Scalar boolean leaf) and reconciles it with the
//   `definition is` OUT-of-stage rule — do NOT act on it in Stage-1 (the reduction is not emit-active; authoring
//   it fails `emit-reduction-not-active`). (2) The `value-type` shipped-checks clause narrows the guard warning:
//   `decision-guard-record-shaped` fires on a TYPED record-shaped operand only; a value-type-less Record/RecordSet
//   guard operand is silent in N (a residual flip hole). Paired VALIDATOR fix (reductionShapeValidator): the
//   sanctioned age-recency posrep (`code is` + `value projection`) is now EXEMPT from `no-bare-scalar-code` (it was
//   false-warning with a suggestion that breaks the recency merge). NO payload-shape change. BOTH useCase hashes re-pin.
// #236 criterion-as-reducer flip (schemaVersion 1.24→1.25): the #236 named-criterion-define lowering shipped
//   (commit 7f9aaf1), so the kit's pre-flip "a `criterion` inline-expands byte-identical / NOT an arm reducer"
//   framing is now false and is FLIPPED. A `criterion` lowers ONCE to a named boolean CQL define referenced BY
//   IDENTITY (one condition per ref — a `text/cql-identifier` with nullable negation in its CQL definition; body
//   emitted once, a linear DAG); it IS an arm reducer — a ref is always ONE parent leaf, so naming reduces the
//   arm count exactly when the inlined-then-NNF body would have >1 DNF arm (impl-panel R2/R3, disc 422: not a
//   simple "carries an `or`" — a negated criterion ref is not inherently reducing). CRUX (both design-panel
//   arms, disc 422): the faithfulness DISCRIMINATOR is re-grounded from
//   "each criterion its own action-level `condition[]`" → "anonymous OPAQUE inference boolean (`defined as`/
//   `sem-*`) vs named TRANSPARENT decomposable define (`criterion`)". Per design §2a there is NO atom-visibility
//   loss: a named criterion's atoms stay visible in its define body + the use-site `input[]` (recursive atom
//   closure) + a cockpit ANY-OF node — the visibility is RELOCATED, not lost. Re-grounded the `decision-composition`
//   + `concept-form` invariants and the `hollowed-criteria`/`dropped-or-added-criterion` judge lenses accordingly;
//   swept every "each atom visible" prose surface to distinguish inline (action `condition[]`) from named criterion.
//   Retired the `criterion-expansion-overflow`/criterion-atom bound (the guard no longer materializes). `docs/
//   decision-shapes.md` folded into the same transaction (it was cited by the flipped rules' `ref` fields).
//   CONTENT bump; NO payload-shape change. BOTH useCase hashes re-pin.
// "1.27" → "1.28": CONTENT bump covering TWO things a KE must be told.
//
//   1. ⚠ THE REFERENCE ARTIFACTS ALREADY CHANGED UNDER 1.27, AND THIS IS THE ENTRY THAT EXPLAINS IT.
//      `reference.ts` was corrected in-tree (concepts retyped to their natural `type is`, explicit
//      `type is` added where a local `code is` had been relying on the removed implicit-Observation
//      default, and the negative facts those cases need) while SCHEMA_VERSION stayed 1.27. That was
//      correctness, not teaching — but the artifacts are IN the hashed payload, so BOTH contentHashes
//      moved with no version change and no changelog. MEASURED across releases:
//          cpg         28386d52… → ac231e05…
//          prior-auth  8f003cce… → 9792fad1…
//      A KE agent pinned to 1.27 + the old hash saw a mismatch it could not account for. Shipped that
//      way in 4.114.0–4.116.0. This bump gives the move a version and a reason.
//
//   2. NEW TOOL TAUGHT: `emit_results`. The kit had never mentioned it, so the tool that produces the
//      Questionnaire/QuestionnaireResponse a medical reviewer reads was invisible to the agent whose
//      job is to produce them. Adds the `produce-results` rule + the verifyLoop `note` clause: how to
//      enable it, where the engine jar comes from, where results land, and ⚠ that the results tree is
//      PRODUCER-OWNED and hand-authored Q/QR placed there WILL be deleted.
//
//   NO payload-shape change. BOTH useCase hashes re-pin.
// "1.28" → "1.29": CONTENT bump — the emitted trees became PRODUCER-OWNED and a KE must be told before
//   they lose something. `emit_cel` now WIPES `tests/data/fhir/patient/` and repopulates; `emit_results`
//   already deleted unclaimed Q/QR. Both now write a MANIFEST beside their tree so it can be audited
//   later by anyone, without the response that produced it. New `emitted-trees-are-ours` rule carries the
//   field measurement that motivated it (a 47→48 suite with 12 renames left 60 dirs / 964 stale files) AND
//   the non-obvious consequence: stale output defeats a downstream mirror-and-prune, which reports 0 pruned
//   and is correct, because the junk is in its source. NO payload-shape change. BOTH useCase hashes re-pin.
// Sibling KE agents pin schemaVersion + contentHash and re-sync; the bump signals the new content.
// schemaVersion 1.29 → "1.30": consolidated null/pause, representation, terminology and output-root teaching;
// verification is now a set, with test-bound fhir-emit evidence alongside CRE/historical engine proof.
// REFACTOR:grounded (#320): schemaVersion 1.30 → "1.31" teaches CEL pause assertions and native acceptance.
// REFACTOR:grounded (#320, plan583): schemaVersion 1.32 → "1.33" retires legacy age and adds explicit uncoded publication.
// REFACTOR:grounded (#320, plan595): schemaVersion 1.33 → "1.34": explicit BMI validity, legacy retirement and native verification limits.
// CONTENT 1.34 → "1.35": corrected complete engine acquisition; no clinical semantics change.
// CONTENT 1.35 → "1.36": complete engine includes applicability pause; acquisition identity changes.
// CONTENT 1.36 → 1.37: named answer ValueSets and independent presentation declarations.
// schemaVersion → "1.37": named answer ValueSets, explicit question presentation, and migrated worked references.
// "1.37" → "1.38": correct removed inline-answer teaching shipped in the prior-auth 1.37 kit,
// reconcile selected-publication scope, guards, CRE limits and shared-determination judging across channels.
// 1.38 (released in CRL 5.0.0): retire Scalar teaching and legacy templates; selected answers
// gain pause cases; the supported BMI subset becomes an emitting reference.
// Broad audit: teach final selection from the owning CRE inputs and scope answer
// interpretation to the selected record. Audit coverage is recorded separately.
// "1.38" → "2.0": one complete kit with task/topic retrieval, executable prerequisites,
// explicit applicability and separate repository audit identity. No kit use-case selector.
// "2.0" → "2.1" (SHAPE + CONTENT): every rule has explicit force clauses; no implicit classification.
// schemaVersion → "2.2": MV case intent, route inspection, and CRL wording-patch ownership.
// Language syntax and native verification obligations are unchanged.
// "2.2" → "2.3": MV suite selection, regression runner, and conservative off-path advice.
// "2.3" → "2.4": construct roles, shared continuations, and explicit CRE expectation limits.
// schemaVersion → "2.5": native runtime reliability/retry, reached-pause correspondence, and durable concept flags.
// schemaVersion → "2.6": text answers and explicit selected-value presence; no collection architecture.
// schemaVersion → "2.7": standard dateTime answers, presence and measured renderer boundary.
// schemaVersion → "2.8": policy entry-point identity and complete generated-directory replacement.
// schemaVersion → "2.9": flag descriptions and KE acceptance workflow.
// "2.9" → "2.10": preferred Title/Description authoring vocabulary with legacy gist compatibility; stored records unchanged.
// "2.10" → "2.11": shared owner wording edits and native question/answer association.
// "2.11" → "2.12": identifier-only PlanDefinition conditions preserve their CQL guard semantics.
// "2.12" → "2.13": coded Observation sourcing and FHIR NPM packaging guidance.
// → "2.14": definitions-only Bundle composition and explicit native session API.
// → "2.15": bounded CRE record-status preview and explicit existence verification.
// → "2.16": upstream definition-based engine identity and cache instructions.
// → "2.17": exact question association for flat and grouped native inputs.
// → "2.18": CONTENT change — removes two invalid clause anchors. The `verify-loop` RecordSet-preview
//   clauses are `force: "default"`, but each carried a `test`, which by contract (types.ts) is the
//   anchor an INVARIANT clause names. Their values named `verify-loop:…` — the RULE id, not the
//   `verifyLoop:` methodology namespace — so both resolved to nothing, and the force-coverage gate
//   missed it by only checking invariants. The `test` fields are DELETED rather than given
//   requirements to point at: inventing a methodology requirement so the anchor resolves would turn
//   optional guidance into a per-policy obligation nobody reviewed. The clauses keep their evidence
//   through the `@kit verify-loop:record-status-…` tags on conditionStatus.test.ts, which are a
//   separate `<ruleId>:<claim>` namespace. The gate is now bidirectional: an invariant clause must
//   carry a resolving anchor, and a non-invariant clause must carry none.
// REFACTOR:grounded: schemaVersion → "2.20": security-patched engine acquisition identity; language semantics unchanged.
// REFACTOR:grounded: schemaVersion → "2.21": interactive edits preserve siblings; parent follow-ups and repeated-group limits are explicit.
// REFACTOR:grounded: schemaVersion → "2.22": available-value reads do not request operand questions.
// REFACTOR:grounded: schemaVersion → "2.23": single available-answer membership preserves passive inputs and explicit negative witnesses.
// REFACTOR:grounded: schemaVersion → "2.24": shared executable terminal-uncertainty teaching.
// schemaVersion → "2.25": distinguish source precedence from explicitly selected interview order.
// schemaVersion → "2.26": explicit Patient gender source mapping, supplied-data testing and dated-over-undated recency.
// schemaVersion → "2.27": parent-owned criterion information controls reveal hidden descriptions with a white active glow.
// schemaVersion → "2.28": native Q/QR owns assessment state; clients do not restore omitted answered items.
// schemaVersion → "2.30": generic MV activities, distinct Task/CommunicationRequest and independent disposition membership.
// schemaVersion → "2.30": MV and disposition classification preserve distinct authored activity kinds.
// schemaVersion → "2.31": selected Quantity presence for numeric intake and threshold validation parity.
// REFACTOR:grounded (MV/KE): schemaVersion → "2.32": MV-only requests, separate KE apply and manual review.
// schemaVersion → "2.33": CRL Knowledge Engineer app previews/runs Q/A requests; KELP lifecycle stays external.
// schemaVersion → "2.34": source-scoped cross-library publication delegation in CRE.
// schemaVersion → "2.35": passive questionnaire defaults retain source validity; bounded native singleton session state.
// schemaVersion → "2.36": independent Boolean presentation choice groups, bounded native collection and root packageId guidance.
// schemaVersion → "2.37": reusable native JVM and streaming CLI guidance.
// schemaVersion → "2.38": bounded concurrent reusable JVM jobs, serial session ownership and case controls.
// schemaVersion → "2.39": content-keyed compiled definitions, fresh clinical state and updated engine identity.
// schemaVersion → "2.40": dependency-only security engine acquisition identity; semantics unchanged.
// schemaVersion → "2.41": structured review questions/source citations and artifact-local rerun reports.
// REFACTOR:grounded (#328): schemaVersion → "2.43": source-qualified Quantity form units, distinct from released runtime availability.
// REFACTOR:grounded: explicit display metadata is discoverable independently of clinical uncertainty policy.
// CONTENT schemaVersion → "2.46": uncertainty guard display is an optional Presentation property.
// CONTENT schemaVersion → "2.48": supported prebatch runtime binding and canonical shared-CQL delivery.
// CONTENT schemaVersion → "2.49": inclusive Quantity thresholds, percentage/millisecond units and shared tested examples.
// CONTENT schemaVersion → "2.50": release availability of qualified percent/ms thresholds.
// CONTENT schemaVersion → "2.51": aggregate target unions retain each selected input's own domain and error behavior.
// schemaVersion → "2.52": explicit canonical decision terminals, local MV evidence and runnable examples.
// schemaVersion → "2.53" covers case lists, saved questionnaires and regression evidence limits.
// schemaVersion → "2.54" covers flag-linked case protection and default list checks.
// REFACTOR:grounded — schemaVersion → "2.55" documents the opt-in full System URI budget and authoring diagnostics.
// REFACTOR:grounded — schemaVersion → "2.56" documents DTR evidence and Test Cases outside new MV selections.
// REFACTOR:grounded — schemaVersion → "2.57" places the working selection in Medical Validation.
// REFACTOR:grounded — schemaVersion → "2.58" distinguishes a verified local handoff from a final determination.
// REFACTOR:grounded — schemaVersion → "2.59" recognizes ordered and paired source-only DTR pauses.
const SCHEMA_VERSION = "2.59";
/** Where KE agents file gap-issues — the repo where the kit + tools are maintained. */
const FEEDBACK_URL = "https://github.com/alphora/clinical-reasoning-language/issues/new";

const SUMMARY =
  "Local decision support: express clinical intent through coded answers, supported source representations and explicit computed publications. Author decision/criterion structure for distinct criteria, named terminology for coded answer choices, and presentations for question wording. Validate and compare CRE predictions with emitted CQL/FHIR and native execution in the target mode (DTR or direct $apply). Supported age, request, qualification, threshold and finite-code BMI forms are in scope; broader #320 limitations are listed separately.";

/**
 * The FORCE model — kit teaching §0. How an agent must APPLY the rules. Read first. Every rule carries a
 * force at CLAUSE granularity because an agent that mechanically enforces an authoring PREFERENCE will revert
 * a human KE's deliberate, faithful refactor — destroying intent.
 */
const FORCE_MODEL: ForceModel = {
  summary:
    "Every rule carries nonempty explicit `clauses`; each clause states its force. A rule may mix forces: " +
    "do not collapse them into a rule-wide default. Read clauses with their rule prose and applicability. " +
    "Prose still describes language semantics and tool behavior; a force level does not make those facts " +
    "overridable. Use the explicit clauses to determine force. If prose appears to introduce a different obligation, report the ambiguity instead of guessing its force. " +
    "Invariant anchors identify manual source or verification obligations; resolving an anchor does not prove " +
    "the obligation was performed. The force tells the agent how hard to bind. It exists so an " +
    "agent that mechanically enforces an authoring PREFERENCE does not revert a human KE's deliberate, " +
    "faithful refactor. The force is operator-governed content, not agent-editable.",
  levels: [
    {
      level: "validator-enforced",
      meaning:
        "The grammar/validator reports the stated condition within its documented scope and preconditions. " +
        "An error rejects the input; an explicitly described warning leaves it legal. A warning is not a " +
        "rejection; absence of a diagnostic outside the checked scope is not proof of correctness.",
    },
    {
      level: "invariant",
      meaning:
        "An obligation that applies regardless of author: either source fidelity (avoid an ADD or HOLLOW " +
        "against the source) or per-policy verification and artifact integrity. Every invariant carries a `test` that RESOLVES to a real check — never " +
        '"looks wrong," and never a dangling/typo\'d anchor (a `test` pointing at nothing IS the K4 fake-green ' +
        "this guards against; the force-model test asserts every invariant's `test` resolves). The anchor names " +
        "the adjudication MODE: a `judgeLens.composition:<check>` (a §2/§3 source-fidelity judge call with no " +
        "mechanical home), or a `verifyLoop:<id>` methodology requirement (a structural check the KE applies per policy, §4).",
    },
    {
      level: "default",
      meaning:
        "Blank-slate generative guidance. A FAITHFUL override STANDS. The review/judge gate checks " +
        "faithfulness-to-source, NEVER conformance-to-this-default; so a faithful structure is never reverted " +
        "toward the default, and the agent need not know whether a human or an agent authored it.",
    },
  ],
  governingPrinciple:
    "Do not prefer the agent's default over a faithful human structure; do not prefer the human's structure " +
    "over the source. A human refactor is protected ONLY when faithful — an unfaithful one (invents a " +
    "determination boundary, hides distinct criteria, drops a criterion, fakes green) is flagged even if " +
    "deliberate. Authoring agents editing an existing artifact must NOT re-normalize faithful surrounding " +
    "structure to their defaults.",
};

const CONCEPT_LAYER_MODEL: ConceptLayerEntry[] = [
  {
    form: "- value type is <shape>.",
    meaning:
      "Declare value type explicitly on selected Observation publications: boolean for a finding used as a guard, Quantity for a measurement, CodeableConcept for a coded answer, text for a free-text answer (normalized to FHIR string). The Case Feature expression returns the selected record; Boolean guards read its Boolean value; directly bound answer-options CodeableConcept guards classify the selected coding by the authored not-qualifying exceptions. Do not relabel coded or numeric data as boolean to satisfy a guard: use the direct answer-options guard when its exact domain contract applies, or derive a qualification, threshold or has-value publication. Missing answers remain unknown; record presence does not establish a true answer. Selected publications are rejected in legacy aliases, sem composition, collection-existence reductions and per-action menu guards (publication-unsupported-context). Use supported publication producers and branch/criterion guards. Validation checks do not replace emitted CQL and native execution.",
    scope: "in",
  },
  {
    form: "- shape is Record.",
    meaning:
      "A selected publication returns one Observation record. Declare its value type and shape reduction is most recent explicitly. Eligible local, sourced and inferred candidates enter the final selection after each producer's own operations. RecordSet history and arbitrary reductions are outside this supported contract.",
    scope: "in",
  },
  {
    form: "- code is `local-code`.",
    meaning:
      "The local code identifies the analytical Case Feature and its answer representation, not a chart diagnosis. Use the explicit selected Observation publication contract. A missing answer is unknown; false is an answer value. A presentation is optional: absence warns and uses the concept name as question text with no description.",
    scope: "in",
  },
  {
    form: '- source representation: - type is <Resource>. - [ coded from "Value Set" ] - [ value projection is <phrase> ].',
    meaning:
      "Write every concept-level field before the first source representation; source representations come last, and indentation does not close them. A source representation declares its resource type, optional coded from membership and value projection. Model information supplies the datum carrier; do not author value element is or value type is on the representation. coded from retrieves matching source records; value from is binds offered answers. Supported publication forms include Patient age projection, explicit Patient administrative-gender-to-answer mapping (patient-gender-projection), matching ServiceRequest with value projection is exists this, finite-code Observation Quantity and CodeableConcept sources, and inline ServiceRequest/MedicationRequest code projections (see request-code-sources). CodeableConcept sources preserve the complete coded value and validity; a named value domain interprets the selected value. Missing records or values remain unknown, recognized nonmembers are false, and unrecognized or conflicting interpretations are errors. Final selection precedes domain interpretation, so an older unrecognized value does not defeat a newer valid one. Source and local contributions join before the final authored selector. Patient age has its own daily recalculation/same-day assertion policy; no universal local-wins rule follows. Opaque ValueSet retrieval and arbitrary projection/producer combinations remain unsupported in this publication path; parsing a phrase is not proof of emission.",
    scope: "in",
  },
  {
    form: "- definition is <predicate>.",
    meaning:
      "definition is contributes inferred candidates using a supported producer; it does not select the final combined collection. This kit teaches selected-answer in qualifying, named-set membership over a declared value domain, explicit any of and any available value of aggregates, inclusive Quantity at least and at most thresholds, and body mass index with an explicit validity operand. Each pattern owns its input, missing-value and validity behavior. shape reduction is most recent selects the final Record. General count/temporal/collection refinements do not have a complete publication replacement. Patient age today is a source value projection; anchored age at start of is a separate measure-context form outside these worked examples.",
    scope: "in",
  },
  {
    form: "- shape is Record. - type is Observation. - value type is boolean. - code is `age-code`. - shape reduction is most recent. - source representation: - type is Patient. - value projection is age today <at least | at most | under | younger than> <N> years|months.",
    meaning: "The age pattern recalculates from Patient birthDate each day. A same-day assertion can override; a determinate fresh calculation supersedes older assertions. Missing birthDate remains unknown.",
    scope: "in",
  },
];

const RULES: KitRule[] = [
  {
  "id": "patient-gender-projection",
  "applicability": "Supplying an answer from Patient administrative gender",
  "category": "concept-model",
  "rule": "Use an explicit Record/Observation/CodeableConcept publication with a finite answer domain and shape reduction is most recent. Its Patient source representation uses value projection is administrative gender female as \"Yes Answer\" male as \"No Answer\". Each output names a singleton terminology in the answer domain. Add code is for a local answer and its four-choice presentation. Choose mappings only when administrative gender faithfully supplies the authored datum; it does not establish menopause or other clinical qualifications.",
  "ref": "artifact:patient-gender-reference.crl; docs/patient-gender-projection.md",
  "clauses": [
    {
      "text": "Source keys are female, male, other and unknown. Every authored key is unique and maps to one system/code identity in the finite domain. Missing or valid unmapped gender contributes no answer; malformed gender remains an error. Do not map unknown to a clinical No implicitly.",
      "force": "default"
    },
    {
      "text": "Use actual Patient.meta.lastUpdated as source validity. Ordinary most-recent selection applies, preserving selected local uncertainty. Dated candidates take precedence over undated candidates, regardless of origin. An explicit dated answer, uncertainty or clear can therefore override an undated Patient. Once Patient validity exists, ordinary timestamp ordering applies. A lone undated source remains fallback; multiple all-undated candidates remain ambiguous. Do not invent a timestamp.",
      "force": "default"
    },
    {
      "text": "CEL currently has no Patient gender/lastUpdated fields. Test the source using an external Patient JSON Bundle with native apply/session; locally supplied CEL answers do not test it. Verify populate, edit to both uncertain choices, and clear, including missing/unmapped data and the undated competition boundary.",
      "force": "default"
    }
  ]
},
  {
    id: "text-answers", applicability: "Authoring typed intake questions", category: "concept-model",
    rule: "Use value type is text on an explicit Record/Observation with code is and shape reduction is most recent. text is the author-facing alias for FHIR string; existing string spelling remains accepted. Emission uses Observation.valueString and a string Questionnaire item whose response uses valueString. Preserve the answer text; has-value does not trim it or judge clinical sufficiency. For a Boolean decision guard, derive a separate uncoded Record/Observation/boolean concept with definition is \"Primary Diagnosis\" has a value and its own most-recent reduction. The uncoded guard contributes no question; its answerable operand is included in the form.",
    clauses: [
      { text: "Quantity thresholds support inclusive at least (>=) and at most (<=) over selected Quantity publications. Units are m/cm, kg/g, kg/m2, same-unit % and same-unit ms, with magnitude at most 10^6 and at most eight decimal places. Threshold comparison uses numeric order, including zero and negative values; it adds no clinical plausibility range. Strict less-than/greater-than selected Quantity producers are not supported; do not replace them with inclusive bounds. For an upper-bound percentage use definition is \"Measurement\" at most 55 '%'.; for milliseconds use at least 120 'ms'. Declare the input Quantity unit explicitly for numeric entry and its executable normalization contract. The synthetic quantity-percent-upper-bound and quantity-ms-lower-bound examples share the owning evaluator/native tests; their labels are not clinical recommendations. Use quoted UCUM codes, not spelled-out milliseconds/seconds. Ratios in unit 1 are not percentages; no ratio scaling or seconds conversion is inferred. Unsupported units, raw unitless numeric values, comparators and invalid systems error. Malformed Quantities fail candidate validation before selection. A declared unit also normalizes every candidate carrying a numeric value before selection, so an older incompatible numeric candidate can fail despite a newer valid answer. Without a declared unit, an otherwise valid selected Quantity with an unsupported comparison unit fails when consumed by a threshold comparison; presence-only and display consumers do not impose the threshold unit list. Missing/valueless input remains unknown, not false. Percent/ms thresholds and selected-Quantity at most require CRL6.4.55 or later; CRL6.4.54 does not support them. Re-emit the affected include closure together when adopting them.", force: "validator-enforced" },
      // REFACTOR:grounded (#328): author the fresh-entry unit explicitly; never infer it from prose or a threshold.
      { text: "Source capability #328: declare value type is Quantity 'kg/m2'. on a selected Record/Observation concept; presentation supplies only wording. A local code adds a question; uncoded computed Quantities also normalize without an answer slot. CQL/CRE normalize local/source/computed publication values to the declared unit before selection, preserving raw inputs and actual validity. CEL normalizes its locally asserted Quantity before stamping the profile. Same-unit values retain existing admission; conversion supports m/cm and kg/g only, with both input and output limited to magnitude 10^6 and eight decimal places. Conversion bounds apply even when a concept is used only for presence or display. The canonical unit applies to populated numeric values. Unit-only input is an explicit semantic unit assertion; typed output uses the authored canonical UCUM identity, while raw source data stays unchanged. Lossy conversion or incompatible units error. Threshold/BMI operations retain their own supported domains. Unknown/valueless data stays unchanged; comparators and raw unitless numeric Quantities error. CEL facts still state their own unit. Codes are explicit author UCUM assertions; lexical admission is not UCUM dictionary validation. Changing a shared declared unit changes its executable contract: regenerate and deploy the affected include closure together; mixing stale owner artifacts with new consumer artifacts is unsupported. Primitive annotations are carried through opaquely; unit-dependent annotation contents are not recalculated.", force: "validator-enforced" },
      { text: "Declared Quantity units emit standard elementdefinition-allowedUnits on Observation.value[x] in the concept profile and executable CQL type normalization. The shared generator maps profile units to standard questionnaire-unitOption; no custom CRL presentation extension or numeric initial answer is emitted. CRL6.4.46 and later ship the qualified mapping and matching driver. Earlier engines, including the6.4.45 runtime, lack this capability; the matching driver refuses them. The shipped LForms client attaches the offered unit to numeric entry. Other clients need separate rendered qualification; unitOption itself specifies choices rather than a universal default. Verify Start, untouched entry, change, clear, exported QR, native extraction and static outputs with the exact candidate digest. No declaration keeps existing behavior.", force: "default" },
      { text: "Has-value tests only the selected publication's value. No selected record or a selected valueless/extension-only primitive record produces false. Valid text, Boolean false and recognized Unknown/N/A codes produce true. Supported operands are selected Boolean, text/string, dateTime, domain-interpreted CodeableConcept and Quantity publications. Quantity presence tests the numeric value: zero is answered; unit-only and extension-only numeric values are unanswered. Presence needs no threshold or unit conversion. Populated exact Quantities require a nonempty unit/code identity and UCUM system when supplied; comparator quantities are rejected. Valueless unit metadata and UCUM lexical validity retain existing validation limits. Invalid type, unrecognized coded domain and selection failures remain errors. This predicate does not establish whether a diagnosis exists clinically or whether a dataset is complete.", force: "validator-enforced" },
      { text: "CEL rejects empty text values. Native inputs must be valid FHIR: the pinned FHIR parser can normalize an invalid empty valueString to an absent primitive before CQL evaluates it, so has-value is not a raw JSON schema validator. Clear an answer by retaining its response item without an answer, not by sending an empty string.", force: "default" },
      { text: "A selected operand supplies the computed record's validity and provenance; no operand yields an undated computed false with no invented clinical timestamp or evidence reference. A newer valueless record can replace an earlier answer. Clearing is a client/request contract, not removal of historical records: prove actual Q/QR extraction and selection with older answers still present. Omitting a field is not an instruction to clear it.", force: "default" },
      { text: "Do not use first: sibling presence guards to enumerate optional questions: the first true guard can stop later questions. The synthetic intake reference uses one compound presence guard and the same review activity in otherwise. It exposes the dependencies and recommends review even with incomplete answers; it adds neither requiredness nor a submission milestone. Author source-required conditional questions separately and test the applicable question set. An intake result is not a clinical eligibility finding.", force: "default" },
      { text: "Numeric count/rate answers use selected Quantity and a separate uncoded has-value Boolean. CEL examples include 0 '1', 3 '{session}', 2 'd/wk' and 1.5 'h/d'. For optional evidence use a compound guard and the same outcome in otherwise. For source-required completion a single unqualified when branch can withhold the result until all required presence predicates hold; an empty result with false presence is not a null-condition pause. Do not invent a threshold to collect counts. Verify actual rendered Quantity entry/export and clear separately from native execution. Unsupported Quantity thresholds are rejected during validation and executable preparation.", force: "default" },
      { text: "Use value type is dateTime for temporal answers. It emits Observation.valueDateTime, Questionnaire type dateTime and QuestionnaireResponse valueDateTime using the standard engine. CEL value is contains the answer; date is timestamps the assertion for selection. Valid calendar-only values and zoned timestamps are accepted without inventing missing time. Renderer input/export behavior must be verified separately; a dateTime picker need not preserve date-only precision. Radio versus dropdown presentation and Record/RecordSet multiple-selection extensions remain backlog #322. Do not post-process emitted CQL, profiles or CEL data to invent unsupported language behavior.", force: "default" }
    ],
    ref: "docs/typed-intake-answers.md; src/emit/tests/publicationHasValue.test.ts; src/emit/tests/questionUnit.test.ts; example:quantity-question-unit; intake-reference.crl; intake-reference.cel"
  },
  {
    id: "concept-form",
    applicability: "All CRL authoring",
    category: "concept-model",
    rule: "For selected concepts declare shape is Record, type is Observation, value type is and shape reduction is most recent. Supply data with code is, a supported source representation or a supported definition is producer. code is provides the local answer representation; an uncoded calculation has no local answer slot. Coded answers use value domain is answer options and value from is \"Named Terminology\". Presentations separate questions from concept names. Supported patterns include Patient age, ServiceRequest existence, finite-code Quantity and CodeableConcept sources, typed request-code sources, answer qualification, selected-answer aggregates, thresholds and BMI with explicit validity. These are bounded contracts; unsupported composition is a capability gap, not a reason to copy legacy Scalar content. Missing evidence for an answerable determination stays unknown; false needs an explicit negative or a computation establishing it. For selected-datum membership, an interpretable known non-member yields false; no selected datum or value leaves it unknown. Membership of one selected datum is not existence of any matching record: a selected non-repair request cannot establish that no repair was requested elsewhere. Inferring a broader negative from absent records requires an explicit completeness assumption for subject, scope and time. The completeness language/enforcement remains #320 design work; neither code is nor receipt of a data bundle supplies that contract.",
    why: "Separate what supplies data, what computes a candidate, what selects the published record and what expresses the decision. A kit scope label must not forbid forms that the same kit teaches. Preserve distinct source criteria as auditable decision operands; do not infer one fact merely from a shared label.",
    ref: "concept-layer-model; publication-reference.crl; named-answer-options",
    clauses: [
  {
    "text": "For selected concepts declare shape is Record, type is Observation, value type is and shape reduction is most recent. Supply data with code is, a supported source representation or a supported definition is producer. code is provides the local answer representation; an uncoded calculation has no local answer slot. Coded answers use value domain is answer options and value from is \"Named Terminology\". Presentations separate questions from concept names. Supported patterns include Patient age, ServiceRequest existence, finite-code Quantity and CodeableConcept sources, typed request-code sources, answer qualification, selected-answer aggregates, thresholds and BMI with explicit validity. These are bounded contracts; unsupported composition is a capability gap, not a reason to copy legacy Scalar content. Missing evidence for an answerable determination stays unknown; false needs an explicit negative or a computation establishing it. For selected-datum membership, an interpretable known non-member yields false; no selected datum or value leaves it unknown. Membership of one selected datum is not existence of any matching record: a selected non-repair request cannot establish that no repair was requested elsewhere. Inferring a broader negative from absent records requires an explicit completeness assumption for subject, scope and time. The completeness language/enforcement remains #320 design work; neither code is nor receipt of a data bundle supplies that contract.",
    "force": "default"
  },
  {
    "text": "Keep distinct criteria in decision STRUCTURE, with their source meaning visible in the applicability expression and dependency input[] or in a named criterion's transparent define. A shared label does not turn separate events into one fact. Do not fuse distinct criteria into a defined as composite.",
    "force": "invariant",
    "test": "judgeLens.composition:hollowed-criteria"
  }
],
  },
  {
    "id": "request-code-sources",
    "applicability": "Selected request-code publications",
    "category": "concept-model",
    "rule": "An explicit Record/Observation/CodeableConcept publication can project inline ServiceRequest.code or MedicationRequest.medicationCodeableConcept with source representation: type is ServiceRequest or MedicationRequest; coded from a finite named terminology. Source fields follow all concept fields. The concept declares a finite value domain and shape reduction is most recent. The complete source CodeableConcept and actual optional authoredOn validity are preserved. Omit code is for source-only input with no editable answer profile; an authored local code adds the answer contribution and normal selection. This capability does not add code projections for every request type accepted by the interactive fixture loader.",
    "clauses": [
      {
        "text": "The source adapter supports active orders, valid FHIR IDs and matching Patient association, inline nonempty system/code codings, supported authoredOn precision, no prohibition and no modifier extensions. MedicationReference resolution is unsupported. Validate before finite-code filtering: invalid input remains an error even when its code would not match. A valid nonmatch contributes nothing. Equal-time competitors retain normal selection ambiguity.",
        "force": "default"
      },
      {
        "text": "For an assessment of one requested service, supply exactly that request and use relative Patient/id references in the native input Bundle. This is an invocation contract, not a global compiler cardinality guarantee. A selected request nonmember does not prove no matching request exists elsewhere. Missing selected values remain unknown unless a separately authored has-value predicate explicitly tests slot presence. Native FHIR parsing can discard unsupported raw timestamp precision; source checks alone do not prove lexical preservation.",
        "force": "default"
      }
    ],
    "ref": "src/emit/tests/publicationRequest.test.ts; src/cre/tests/publicationRequest.test.ts; docs/interactive-questionnaire.md"
  },
  {
    "id": "uncertainty-guard-display",
    "applicability": "Presenting an already-authored uncertainty guard in Medical Validation",
    "category": "process",
    "rule": "Optionally declare presentation for \"Guard Name\": followed by - uncertainty guard passes when false. Use passes when false for a Boolean predicate detecting uncertainty, passes when true for one establishing no uncertainty. The target is an existing Boolean Concept or Criterion, including an uncoded computation. Preserve its authored condition and clinical basis. This property changes tree display only; it creates no answer slot and changes no CQL/FHIR or evaluation semantics.",
    "clauses": [
      { "text": "The property requires exactly true or false and occurs at most once per declaration. A tree-only declaration requires neither question text nor code is. Adding question fields still requires nonempty question text and a coded Concept; a Criterion cannot become a question. Duplicate/ambiguous targets, defaults, invalid types and overlapping scopes are errors.", "force": "validator-enforced" },
      { "text": "The normal in decision and in criterion contexts select one scoped presentation over a base. For a whole Criterion guard, criterion scope contains that Criterion itself, never its descendants. A direct Concept guard has no enclosing Criterion scope. Imported owners supply their default; caller-local overrides and accidental same-name foreign scopes are unsupported. Whole direct guards and optional NOT carry the display role; an operand within a compound does not mark the whole compound.", "force": "default" },
      { "text": "Mark only a real uncertainty guard already required by the policy; do not invent clinical checks or uncertainty answers for appearance. The shared uncertainty-reference pair demonstrates the property without changing its18 CRE expectations. Emitted-resource parity and rendered viewer behavior are separate evidence; source syntax alone does not upgrade installed tooling.", "force": "default" }
    ],
    "ref": "artifact:uncertainty-reference.crl; artifact:uncertainty-reference.cel; src/emit/tests/uncertaintyPresentation.test.ts; src/provenance/tests/crlStructure.test.ts; src/fhir-emitter/tests/uncertaintyGuardDisplay.test.ts"
  },
  {
    "id": "selected-answer-aggregate",
    "applicability": "Boolean computations over explicitly selected coded answers",
    "category": "concept-model",
    "rule": "Use definition is any of \"A\" and \"B\" in \"Flagged Answers\" using validity of \"A\" on an explicit Record/Observation/boolean publication with most-recent selection. Operands are distinct selected CodeableConcept publications with finite interpreted domains. Every target terminology member must belong to at least one operand domain. Each selected input is interpreted only against its own domain, even when the target set spans different systems and codes; do not add another question's choices to its answer set. The validity anchor names one operand. Union-domain target admission requires CRL6.4.59 or later; earlier versions require each target in every operand domain. Imported operands and terminology retain their owner identities. Any member yields true; all selected interpretable nonmembers yield false; otherwise the ordinary any of result is unknown. Selection or interpretation errors survive a positive sibling.",
    "clauses": [
      {
        "text": "The explicit any available value of form accepts one or more distinct operands; ordinary any of requires two or more. It inspects only available selected values: absent and valueless operands are ignored, so an empty available set yields false. A single-answer check uses the sole operand as its validity anchor. Establish an available negative answer with membership in an explicit negative-answer terminology; negating an available positive check would incorrectly treat absence as negative. This check does not request its operand questions; their computation and answer definitions remain available, and independently reached questions still gather normally. This result concerns the enumerated available values; it does not establish that unanswered questions are negative or that required evidence is complete. Ordinary any of remains three-state and gathers answerable operands. Both operations preserve errors, use only the anchor's actual optional validity and invent no timestamp.",
        "force": "default"
      },
      {
        "text": "Omit code is when the calculation must not become a question. For a terminal quality check, enumerate the answers the rule must inspect, including other alternatives when any currently present uncertainty must prevent Met. Preserve required-question prerequisites separately. A coded available-value aggregate retains its own answer slot. Explicit unknown answer codes are authored terminology members, not compiler-reserved spellings. Generated standard PlanDefinition inputs preserve currently supplied answer slots after the preceding route is established, including when the available-value consumer itself remains unresolved. The passive check does not gather absent operand questions. Definitively excluded parent routes remove their downstream state. This is current wire state, not answer history; a client need not reconstruct omitted items. A terminal uncertainty policy must check every otherwise-Met endpoint and explicitly enumerate its covered answers; the compiler does not infer that policy requirement. The assumed direction controls clinical routing, not the final Met result. A supplied unused uncertainty can yield Unmet and remain available for correction in the returned Q/QR. Verify resubmission using that pair and initial data only, including a clear that supersedes an older supplied answer. In a persisted dataset, clear/replacement must supersede old records under the normal selection rules, or old uncertainty or selection errors can remain. The worked uncertainty-reference CRL/CEL pair shows both routing directions and the explicit terminal check.",
        "force": "default"
      }
    ],
    "ref": "artifact:uncertainty-reference.crl; artifact:uncertainty-reference.cel; src/emit/tests/publicationAnyMembership.test.ts; docs/selected-answer-aggregate.md"
  },
  {
    "id": "interactive-questionnaire",
    "applicability": "VS Code policy testing with native adaptive forms",
    "category": "process",
    "rule": "Open the interactive questionnaire from the Medical Validation tree. With case lists, Default loads the selected saved Questionnaire and QuestionnaireResponse without an evaluation. Start runs $questionnaire-package and Continue submits the applicable answers through $next-question. Read Result and Response separately. In progress in red means the decision was reached while the response is still unfinished. A verified handoff to another artifact may stay In progress in gold. The arrow and ID identify the next artifact. A legacy response marked Not verified needs conversion before it can establish completion. No starting request folder is required for Default. To test a separate initial request, supply policy-local tests/interactive-questionnaire/request-1/request-bundle.json and additional numbered request directories as needed. Each collection Bundle has one Patient and at least one supported ServiceRequest, NutritionOrder, MedicationRequest, CommunicationRequest or Task associated through relative Patient/id references. The loader checks structure and association, not FHIR profile conformance or every source-adapter state restriction. Initial request resources are preserved.",
    "clauses": [
      {
        "text": "DTR Continue submits the complete retained Questionnaire and QuestionnaireResponse after the client removes downstream answers made inapplicable by an edit. It keeps independent input facts and excludes already presented defaults so a cleared answer cannot return as a separate fact. Reset discards the session. For direct $apply only, tracked independent singleton questions submit intentional changes with retained native answer resources. After successful evaluation, display the native returned Q/QR unchanged; never restore omitted questions or answers from a previous form. The exchanged pair must preserve necessary answers, correction access and current-path applicability. For DTR, verify each retained pair with independent and unseen facts throughout the interview. For direct $apply, verify unchanged initial source data and retained successful native singleton contributions. Check preservation across subsequent submissions even after a correct first disposition. A no-form completion stays no-form. Missing necessary display answers or correction access remains content/runtime debt; retained extracted session data does not authorize reconstructing a displayed form. Availability-based shortcuts retain their currently supplied qualifying inputs through standard conditional input actions without asking absent alternatives. Verify both the initial result and unchanged returned-pair resubmission. Editing or clearing an answer preserves sibling questions and answers. Editing an ordinary parent removes its nested follow-ups without restoring defaults. The testing client also prunes flat downstream inputs when complete PlanDefinition ancestry proves that every use depends on an edited input. Independent/grouped peers stay; incomplete delegation, ambiguous or repeated identities and unsafe enablement defer this optional pruning to native evaluation. Repeated-group occurrences are preserved as exported with empty answer slots normalized within surviving occurrences; LForms omits wholly unanswered occurrences. Array position does not establish occurrence identity, so applicability inside repeats waits for Continue. There is no persisted answer history or automatic display restoration. A changed answer hides the previous result; a failed evaluation leaves the edited form available for correction or retry. Verify actual native results and returned questions, not only a preview or initial population.",
        "force": "default"
      },
      {
        "text": "Invalid nested trims that break literal enableWhen references produce an undoable edit error. Optional flat pruning is skipped when it would break such a reference or when surviving enableWhenExpression dependencies are opaque. Expressions are not analyzed. Tree INPUT groups start collapsed, direct question choices remain on their owning condition and descriptions remain on their criterion. This testing UI is not certification of a separate production client or customer-policy correctness.",
        "force": "default"
      }
    ],
    "ref": "docs/interactive-questionnaire.md; src/interactiveQuestionnaire.test.mjs; test/interactiveQuestionnaire.browser.cjs"
  },
  {
    id: "value-type",
    applicability: "All CRL authoring",
    category: "concept-model",
    rule: "Declare value type explicitly on selected Observation publications: boolean for a finding used as a guard, Quantity for a measurement, CodeableConcept for a coded answer, text for a free-text answer (normalized to FHIR string). The Case Feature expression returns the selected record; Boolean guards read its Boolean value; directly bound answer-options CodeableConcept guards classify the selected coding by the authored not-qualifying exceptions. Do not relabel coded or numeric data as boolean to satisfy a guard: use the direct answer-options guard when its exact domain contract applies, or derive a qualification, threshold or has-value publication. Missing answers remain unknown; record presence does not establish a true answer. Selected publications are rejected in legacy aliases, sem composition, collection-existence reductions and per-action menu guards (publication-unsupported-context). Use supported publication producers and branch/criterion guards. Validation checks do not replace emitted CQL and native execution.",
    why: "The published value type is what makes a concept's result legible AND checkable at every use site; Declaring it explicitly and checking it against the supported producer output contract catches disagreements at validation rather than at apply time (the #231 lane bug the redesign closes). Guard admission checks the published type and explicit answer-domain binding; it must not erase the original coded value or treat arbitrary coded resources as Boolean. Separating normative doctrine from shipped enforcement keeps the kit honest: it teaches the model to author to without claiming coverage the validator does not yet have.",
    ref: "src/emit/publicationProgram.ts; src/validator/useSiteTypeValidator.ts; named-answer-options",
    clauses: [
  {
    "text": "Selected-publication admission requires an explicit value type, Record shape, Observation type and supported shape reduction.",
    "force": "validator-enforced"
  },
  {
    "text": "Guard operands use Boolean publications or explicitly bound answer-options CodeableConcept qualification. Preserve the real type; other coded domains and numeric data need a supported predicate.",
    "force": "default"
  }
],
  },
  {
    "id": "publication-selection",
    "applicability": "All CRL authoring",
    "category": "concept-model",
    "rule": "shape reduction is most recent selects one record from the candidates admitted by the concept's producers. It preserves that record's value: a newer false or unknown answer replaces an older true answer. A selected unknown can pause a decision; selection failure is an error, not a negative answer. Each producer owns its candidate and validity rules first, including Patient age's daily calculation and same-day assertion rule. See selection-reference.crl and its CEL companion for a newer false answer.",
    "clauses": [
      { "text": "The final selector requires demonstrable recency. Equally recent competing records error by default, even if their values agree. Author shape reduction is most recent, on equal time prefer local only when that tie policy is intended. It selects a unique local candidate at the latest equal time; it does not override a newer source or resolve two equally recent local candidates.", "force": "default" },
      { "text": "Dated candidates take precedence over undated candidates, regardless of local, source or inferred origin. Select most recent among the dated candidates. With none dated, one undated candidate is a usable fallback; multiple undated candidates remain an error. Overlapping dated validity that prevents identifying a unique latest record is an error. Malformed validity and repeated retrieved identities within one contributor are errors even on losing candidates. Do not invent dates or discard unknown answers to force a result; correct the input or report the unsupported case.", "force": "default" }
    ],
    "ref": "src/emit/tests/publicationSelection.test.ts; src/cre/tests/publication.test.ts; selection-reference.crl"
  },
  {
    "id": "named-answer-options",
    "applicability": "All CRL authoring",
    "category": "concept-model",
    "rule": "Declare offered answers once in a named terminology and reference it with value from is \"<terminology>\". Inline value from: lists and per-option qualifying markers are removed. Each finite answer member needs an authored display. The concept lists only not qualifying is `<code>` exceptions beneath its value from is declaration. For a target with a complete System URI limit, set crl.systemMaxLength in package.json alongside crl.canonicalBase. A limit of 100 includes the entire prefix, /CodeSystem/, the id and any suffix or hash. A 42-character prefix leaves 58 for the id. Omit the setting for the usual 64-character FHIR id limit alone. For a new local answer vocabulary call answerCodeSystemIdentity(libraryName, conceptName, canonicalBase, systemMaxLength) and author its url consistently. CRL budgets implicit local systems automatically. Keep codes stable. If an existing System changes, migrate persisted answers with the owner and regenerate definitions, case data and results together. Fix an overlong authored identifier at its source with its owner. Never silently rename an external system. Recognized members other than these exceptions qualify. Classify the selected record, not every historical answer: a missing answer remains unknown; a selected answer with no interpretable domain coding or conflicting domain codings is an error, never a clinical negative. A foreign translation alongside a recognized domain coding does not change its classification; code identity uses system and code, not display or version.",
    "why": "The terminology owns answer identity and wording; the concept owns the classification. A KE should not duplicate a positive list or confuse an unrecognized code with a negative answer.",
    "ref": "docs/named-answer-valuesets-and-presentation.md; src/emit/answerDomain.ts; src/validator/answerOptionsValidator.ts",
    "clauses": [
      {
        "text": "Use the logical CRL library name plus concept name plus Answer Options for a concept-specific terminology. The local Answer Codes CodeSystem uses the same logical owner names and the existing capped/hash ID helper; never use a physical split CQL Library ID. External systems keep their authored canonical URLs. IDs and code/system comparisons do not depend on question wording.",
        "force": "default"
      },
      {
        "text": "Omitting not qualifying is is legal and always warns (answer-options-all-qualifying), even when no predicate consumes the question. Every member may be marked nonqualifying. Duplicate or unknown exceptions are errors; a bare exception shared by multiple systems is ambiguous and must be resolved in the authored answer domain.",
        "force": "validator-enforced"
      },
      {
        "text": "A selected Record/Observation/CodeableConcept with exactly value domain is answer options and a named value from is binding can be a direct decision or criterion guard. It classifies the selected answer without converting its published coded Observation. Negation and compound guards preserve unknown/errors. Other coded domains require an explicit membership predicate; per-action menu guards remain unsupported. Use definition is \"Question\" in qualifying when a separately published Boolean is itself needed. For the publication model, declare Record, Observation, CodeableConcept, value domain is answer options, and shape reduction is most recent on the question. The offered and interpreted domains must match. A separately named predicate, in \"Other Terminology\", remains a distinct operation and is not an alternative spelling of the question's exceptions.",
        "force": "default"
      },
      {
        "text": "An opaque external ValueSet can be bound as an offered set, but finite membership interpretation cannot guess its expansion. Referenced/mixed/unenumerated system segments are rejected wherever complete answer-domain classification is required.",
        "force": "validator-enforced"
      },
      {
        "text": "A CEL bare coded value resolves only when exactly one offered system/code member has that code. Use explicit <system>|<code> for disambiguation and invalid-input test cases. An explicit unrecognized coding does not become a determinate false in qualifying. Preserve complete clinical answer codes and authored displays when moving them into the terminology.",
        "force": "default"
      }
    ]
  },
  {
    "id": "concept-presentation",
    "applicability": "All CRL authoring",
    "category": "concept-model",
    "rule": "Keep concept identity separate from human wording. Author question presentation for \"Concept\": with required question text is and optional question description is double-quoted or backtick-delimited text fields. Question text must be nonempty. A base presentation supplies defaults. Optional repeatable in decision \"Name\" and in criterion \"Name\" entries are alternative contexts; a matching scoped presentation inherits omitted fields.",
    "why": "Concept names identify knowledge. Questionnaire text asks a question in context; changing wording must not change computation, codes, or canonicals.",
    "ref": "docs/named-answer-valuesets-and-presentation.md; src/emit/presentation.ts; src/fhir-emitter/decision.ts",
    "clauses": [
      {
        "text": "Group independent Boolean questions with presentation group \"Symptoms\": - question text is \"Which symptoms apply?\". - columns is 3. - control is checkbox. Add choice group is \"Symptoms\" to each member's default presentation for declaration. Each member remains its own local coded Record/Observation/boolean with shape reduction is most recent. Group title is required; description is optional; columns is a positive integer (default 1); control is radio (default) or checkbox. Order is member default-presentation declaration order. Groups are separate annotations, never concept symbols, a shared terminology, a multi-answer value, or a clinical ANY/ALL reducer. Imported owner groups are inherited; scoped membership/reassignment and importing overrides are refused. Scoped wording must remain compatible for every member collected together.",
        "force": "validator-enforced"
      },
      {
        "text": "At the first ordinarily encountered member, a protocol 1 native runtime collects every declared group member together before population, including members behind a later branch. Unencountered groups and ungrouped questions keep normal collection. This can offer a grouped later-branch question early; author separate groups for branch-private intake. Emitted action inputs carry complete ordered profile/wording descriptors keyed by the actual owning emitted Library canonical, authored version and group name. One nonrepeating answerless Questionnaire group wraps the original independent profile items. Profile identities, CQL computations, enablement, extraction and values stay unchanged. Presentation-only peers do not become clinical pruning dependencies.",
        "force": "default"
      },
      {
        "text": "Checkbox mode preserves true (checked), explicit false (unchecked) and unanswered (mixed and labeled Not answered); Clear restores unanswered. Untouched, omitted or cleared controls never imply false. Columns adapt to available width. An unfamiliar renderer can use ordinary independent Yes/No/Clear controls. CRL 6.4.42 supplies the grouping compiler and MV renderer with a protocol 1 default native engine. Keep compiler, client and default engine together when upgrading; older engines are refused for grouped inputs. A generic consumer can render the standard Questionnaire group with independent Boolean controls; the checkbox grid is a client presentation enhancement. Older engines that ignore the optional grouping extension receive ordinary cpg-input-text containing the authored group question followed by each member question. That flat fallback can gather members at different stages; it does not provide complete-panel collection or the checkbox grid. Clinical logic still uses the independent concept values. Use first: explicitly when the authored decision requires a single ordered outcome; grouping does not change branch selection. Installed tooling qualification does not establish customer clinical acceptance.",
        "force": "default"
      },
      {
        "text": "Explicit scopes for one target must not overlap, even if text is identical or different fields are supplied. There is no last-declaration, decision-vs-criterion, or file-order precedence. A profile cannot silently retain the first of conflicting presentations in one form.",
        "force": "validator-enforced"
      },
      {
        "text": "Question text maps to cpg-input-text, question description to cpg-input-description. The concept name remains the short label; presentation does not add a separate label field. Concept identity remains unchanged.",
        "force": "default"
      },
      {
        "text": "Question presentation is optional for any concept declaring code is, across answer types; missing question presentation warns even if the concept is not reached. Question wording on an uncoded concept errors. A separate tree-only uncertainty guard property may target a Boolean Concept or Criterion without adding a question. Without presentation, the emitted input has no question-text extension and the tested engine uses the concept name; description is absent, not a repeated name. Authored text maps to cpg-input-text. Authored description is preserved in cpg-input-description but the delivered CQFramework does not yet display it. Verify emitted description separately from native question text and pause/leaf behavior. Co-occurring occurrences of the same input profile must resolve compatible wording, including authored text versus concept-name fallback. A scoped presentation without a base can therefore conflict with an unpresented occurrence (presentation-overlap); identical effective text is compatible.",
        "force": "default"
      },
      {
        "text": "For the tested selected Observation inputs, identify exactly one non-group answer item whose definition is the exact input profile plus #Observation.value[x]. When there is no owning input group, verify authored question text on that answer item. If a group with definition equal to the exact input profile is present, require exactly one such group, verify its question text, and require it to contain the identified answer. Match the QuestionnaireResponse item by both linkId and definition. Reject missing or misassociated wording, duplicate associations, and wording borrowed from unrelated ancestors or siblings. These checks cover the tested selected Observation shape, not arbitrary Questionnaire hierarchies. Continue verifying authored descriptions in emitted extensions. The KE apply path adds descriptions as help items to its static forms and is verified separately in LForms; ordinary engine output and existing interactive sessions do not gain that enrichment automatically.",
        "force": "default"
      },
      {
        "text": "Imported questions inherit their owning library's presentation. Importing-library presentation overrides are deferred to issue #321; do not author unsupported overrides. The future rule is most local presentation wins by import hierarchy, not textual order.",
        "force": "default"
      }
    ]
  },
  {
    "id": "bmi-publication",
    "applicability": "All CRL authoring",
    "category": "concept-model",
    "rule": "BMI uses explicit Record/Observation/Quantity publications for Weight, Height and BMI, each with shape reduction is most recent. Author definition is body mass index of \"Weight\" and \"Height\" using validity of \"Weight\". Choose either selected operand as the validity anchor; no timestamp is invented. Both measurements determine the value; only the named operand supplies validity. The separate final selector arbitrates local, sourced and calculated BMI. Add code is only for a local answer representation. Legacy BMI without this contract, including prefix or then-most-recent pipelines, is retired with emit-bmi-form-retired (validator rule bmi-form-retired). Those identifiers also report incomplete new BMI publications; use the message to distinguish missing contract fields from retired syntax. When touching existing content, migrate the relevant dependency closure and re-emit its CQL/FHIR together; unrelated policies need no bulk rewrite. CRLCommon is now version 0.3.0 and removes BodyMassIndex. Migrate touched CRL and regenerate the complete artifact set; do not retain or mix the old catalog to preserve the retired path. At deployment, check for previously generated policies sharing unversioned catalog names: replacing a catalog can break old callers, so regenerate affected deployed artifacts together.",
    "why": "The author must choose derived validity and final selection explicitly. A calculation must not silently replace answers or inherit an invented timestamp.",
    "ref": "#320; docs/CRL-NORTH-STAR.md; publicationBMI.ts",
    "clauses": [
      { "text": "Absent operands produce no candidate; selected unknown values produce an unknown candidate. Invalid measurements remain errors even when the other operand is missing. Positive kg/g and m/cm inputs are supported; output is kg/m2 truncated to eight decimals. Inputs admit magnitude at most 10^6 and eight decimal places; height in centimetres admits at most four decimal places; output magnitude is at most 10^6. These are implementation bounds, not clinical ranges.", "force": "default" },
      { "text": "Prepared imported publication operands are supported, including a threshold over calculated BMI. Source-scoped delegated decisions inside the prepared emit closure are supported; caller-scope/runtime owner mismatches are refused. Foreign legacy expressions and CEL-only publications outside emit closure remain unsupported. Source coding currently requires finite explicit codes; an opaque ValueSet URL is not a supported source membership resolver for this publication path. This restriction applies to Weight, Height and BMI publication sources. Content depending on opaque ValueSets cannot yet migrate to this path; retain that as a migration blocker, never substitute arbitrary codes. Synthetic finite codes in the reference demonstrate syntax, not replacement membership for a clinical ValueSet.", "force": "default" },
      { "text": "CRE predicts outcomes. Verify the emitted native execution in the target mode. Verify actual activities, values, null-condition witnesses and errors. Package/shadow CRE tests do not certify package artifact identity. Full generated QuestionnaireResponse resubmission for coded BMI remains open because untouched defaults can be extracted as new assertions; direct-data and edited-item session tests do not certify that flow or a renderer.", "force": "default" }
    ]
  },
  {
    "id": "patient-age-projection",
    "applicability": "All CRL authoring",
    "category": "concept-model",
    "rule": "For an answerable age determination, declare shape is Record, type is Observation, value type is boolean, code is, shape reduction is most recent, and one Patient source representation with value projection is age today <comparison> <threshold> years or months. The age pattern owns daily recalculation: a determinate current calculation supersedes older assertions; a same-day assertion takes precedence. Patient record update time does not determine current age. Missing/insufficient birthDate leaves the calculation unknown, never false. A local answer can repair it. COMPARATORS: at least (>=), at most (<=), under / younger than (<); years use completed years and months use completed months (AgeInMonths in the pattern catalog). PROJECTION COVERAGE: this contract concerns age today, not arbitrary patterns or a universal arbitration default. Omit code is for a read-only age calculation: it publishes a record without a local answer slot or profile. Implicit/Scalar age-today and definition is age today are retired; migrate to this explicit Record form when touching content. Anchored age at start of remains separate. Use a criterion to negate the selected Boolean; publication aliases and concept-space composition remain unsupported.",
    "why": "Time changes age without any Patient update. Patterns must carry predictable temporal and selection semantics through CRL, CQL and CRE.",
    "ref": "#320; docs/CRL-NORTH-STAR.md; publicationAge.ts",
    "clauses": [
      {
        "text": "Each age family only contract is prepared from its exact supported pattern. This form admits one Patient age projection plus local answers; mixed producers require an implemented policy, not silent dropping.",
        "force": "invariant",
        "test": "verifyLoop:patient-age-projection"
      },
      {
        "text": "Generated age Observations carry an asserted or calculated determination method. CEL answers and submitted QuestionnaireResponse answers are asserted; this does not prove a human edited them. Same-day saved calculations can supply missing current computation, but cannot suppress an available fresh calculation. Yesterday's calculated age has expired; an older assertion can still supply the answer when no current calculation is available.",
        "force": "default"
      },
      {
        "text": "Unmarked legacy age data needs migration from known provenance; retrieval through the local arm does not prove assertion. Same-day unknown answers remain unknown. Multiple eligible assertions use the authored selector, including its ambiguity errors. Undated assertions and cached calculations are fallback and do not block dated calculations or dated assertions. A partial date with genuinely uncertain same-day status still requires resolution.",
        "force": "invariant",
        "test": "verifyLoop:patient-age-projection"
      },
      {
        "text": "Test emitted $apply behavior separately from CRE, including missing input, repair, birthday recalculation, same-day false override, persisted calculation and full Q/QR answer/clear. Native operation evidence does not establish renderer visibility. Numeric age entry is a separate capability from this Boolean age-eligibility question.",
        "force": "default"
      }
    ]
  },
  {
    id: "interface-concept-naming",
    applicability: "All CRL authoring",
    category: "concept-model",
    rule: "Name a concept as a clinical concept. Put the question's wording in a separate presentation declaration with required question text and optional question description. Presentation has no separate short label. Check generated questionnaires and population with the native engine. For case lists use full native regression. Use emit_results only for an unprotected legacy MV suite. CRE alone cannot verify questionnaire behavior.",
    why: "A prompt should name the determination the reviewer can answer. A computed condition and the records feeding it are different surfaces.",
    ref: "docs/CRL-NORTH-STAR.md §4; #317; #318",
    clauses: [
      {
        "text": "Name concepts for the clinical determinations they represent; put question wording in a presentation rather than turning the concept name into a question.",
        "force": "default"
      },
      {
        "text": "The concept-presentation rule defines presentation validation: only concepts declaring code is may have a presentation; its question text must be nonempty, description is optional, and label/short fields are rejected. Missing presentation on a coded concept is legal and warns even if unreached; the question fallback is the concept name with no description.",
        "force": "validator-enforced"
      },
      {
        "text": "Check generated question text and populated answers against the intended determination. CRE success alone does not verify Questionnaire behavior.",
        "force": "invariant",
        "test": "verifyLoop:native-outcome-verification"
      }
    ],
  },
  {
    id: "decision-qualifiers",
    applicability: "All CRL authoring",
    category: "decision-shape",
    rule: "A multi-branch decision must declare a qualifier: `first:` (ordered, first match wins — top-level requires trailing `otherwise`; nested may omit it), `all:` (every matching branch fires), or `any:` (over actions only — offer alternatives). A `then:` body is closed by `end.`. A single-member block takes no qualifier. Every later branch of `first:`, including `otherwise`, receives null-propagating priority exclusions for prior guards. The author writes no condition on `otherwise`; the emitted action is guarded. Compound priors automatically get named CQL defines. `priority-exclusion-inexpressible` means an unresolved reference: correct its name/library qualification, not its guard shape. Earlier unknown prevents a later disposition; `all:` has no ordered exclusions.",
    ref: "docs/decision-shapes.md; validator rules qualifier-required / otherwise-required / any-over-branches / first-over-actions",
    clauses: [
      {
        "text": "Multi-member blocks require a qualifier: first/all over branches, any/all over actions. A top-level first requires trailing otherwise; nested first may omit it. A singleton takes no qualifier. A then block closes with end. Otherwise is unconditioned, last, restricted to first, and cannot be the only branch.",
        "force": "validator-enforced"
      },
      {
        "text": "Verify the authored ordering: first priority exclusions preserve an earlier unknown instead of reaching a later disposition; all has no ordered exclusions. Inspect emitted conditions and executed paths rather than treating successful parsing as proof of precedence. Resolve priority-exclusion-inexpressible by correcting the referenced name/library qualification; do not change guard meaning to hide an unresolved reference.",
        "force": "invariant",
        "test": "verifyLoop:native-outcome-verification"
      }
    ],
  },
  {
  "id": "canonical-decision-terminal",
  "applicability": "Source- or workflow-required delegation to a separately packaged decision",
  "category": "decision-shape",
  "rule": "Since CRL 6.4.60, use decision canonical `https://example.org/PlanDefinition/parent` explicitly ends the local route at that canonical. Supply an absolute URI, optionally followed by |resource-version; relative references, fragments, whitespace and empty versions are rejected. Ordinary use decision \"Local\" still resolves and follows a local declaration. MV treats the canonical as a local handoff terminal, without finding, loading, navigating to or executing its parent. A handoff is not the parent's Met/Unmet determination. Each source occurrence and each local caller route remains distinct, including repeated calls to the same canonical. Production FHIR retains the literal definitionCanonical; linking and supplying its target are packaging responsibilities. Direct production $apply without that target can fail. MV uses a private execution copy that omits only explicitly bound terminal targets, retaining their local applicability. Both original delivery and actual MV execution hashes plus exact source/action bindings identify its evidence; do not substitute raw delivery hashes for executed bytes or accept merely present actions as reached. Selected Record per-action guards remain unsupported; use supported branch guards without changing source intent. The complete canonical-terminal-source and canonical-terminal-cases examples share the exact native fixture. Required package.json: name canonical-local, version 1.0.0, crl.canonicalBase https://example.org/local-mv. This reference uses legacy MV with emit_results. Full native regression for case lists also uses local review projection. Production emission and legacy regression retain production targets.",
  "ref": "docs/decision-shapes.md; canonical-terminal-source; canonical-terminal-cases",
  "clauses": [
    {
      "text": "Use an explicit absolute canonical literal for a separate-artifact handoff. Keep ordinary named local delegation and malformed/unresolved-reference diagnostics intact.",
      "force": "validator-enforced"
    },
    {
      "text": "Treat only a verified reached local handoff as a terminal. Never infer parent Met/Unmet or manufacture a parent result, and keep separate local caller occurrences separate.",
      "force": "invariant",
      "test": "verifyLoop:native-outcome-verification"
    },
    {
      "text": "Keep the unchanged production definitionCanonical separate from MV execution projection. Retain both closure identities and exact occurrence bindings; generated output alone does not establish reached routes or native outcome correctness.",
      "force": "invariant",
      "test": "verifyLoop:native-outcome-verification"
    }
  ]
},
  {
    id: "decision-composition",
    applicability: "All CRL authoring",
    category: "decision-shape",
    rule: "Choose structure from the source meaning. Alternative records of ONE clinical fact belong to that concept's supported source representations or producers; separate independently occurring facts used as policy criteria belong to decision logic. Do not invent a composition syntax when the required producer is unsupported: report the gap. DISTINCT criteria sharing a consequence can use a compound branch guard or a named criterion. Criteria routing to different consequences use separate when branches. Under first:, a false guard skips its branch, a true guard selects it, and a decisive unknown pauses; ordered siblings are not interchangeable with Boolean OR when an earlier operand is unknown. Full-conjunction guards permit later qualifying pathways when the earlier conjunction is false. A matched branch's descendants remain within that branch. Separate source-delegated or genuinely shared determinations may use use decision. Do not manufacture inference concepts merely to hide a policy's Boolean logic. Start with three responsibilities: a Concept provides a datum from supported answers, sources or computation; a Criterion names a transparent Boolean condition assessed as a unit and may reuse that condition in multiple guards; a Decision expresses applicability, actions and order required by the source or explicitly selected by the workflow. An interview sequence must preserve source eligibility and source-required precedence while declaring its partial-input behavior; see guard-or-vs-sibling-or. Keep one-use conditions inline by default when no meaningful named grouping is selected. A source- or workflow-justified single-use Criterion is a faithful override; do not erase it merely to reduce construct count. Ordinary nested branches need no helper. An action-bearing continuation genuinely repeated within one decision can use a same-library helper without becoming a separate clinical determination; see chaining-necessity. Neither branch count nor criterion length determines fidelity. Vertical AND and horizontal AND are visual shorthand, not CRL constructs: distinguish ordered nested guards from operands in one compound guard. With A unknown and B false, nested A-then-B pauses at A, while A AND B is false; see guard-or-vs-sibling-or for worked references.",
    why: "Source fidelity depends on the meaning and dependencies of each criterion, not the number of emitted condition entries.",
    ref: "branch-guards; criterion; chaining-necessity; disposition-arbitration-reference",
    clauses: [
  {
    "text": "Keep distinct criteria in decision STRUCTURE, with their source meaning visible in the applicability expression and dependency input[] or in a named criterion's transparent define. A shared label does not turn separate events into one fact. Do not fuse distinct criteria into a defined as composite.",
    "force": "invariant",
    "test": "judgeLens.composition:hollowed-criteria"
  },
  {
    "text": "UNIT ANCHORING — identify ONE underlying event/state without using the composite's label. A lab result and a clinician note may record the same suppression; drug-therapy failure and physical-therapy failure are separate events. Different diseases do not become representations of one event merely by naming their collection \"Substantial Co Morbidity\". This distinction remains essential even where the replacement producer is not implemented.",
    "force": "invariant",
    "test": "judgeLens.composition:hollowed-criteria"
  },
  {
    "text": "OR-of-PATHWAYS: put each alternative pathway's FULL conjunction in its branch guard, or reference a named criterion for that conjunction. A false earlier conjunction can fall through; an unknown one cannot be treated as false to reach an activity.",
    "force": "default"
  },
  {
    "text": "Publication-reachable branch guards preserve the whole Boolean expression in a named CQL definition referenced by one text/cql-identifier applicability condition, including references through criteria, with dependency input[]. Naming a criterion supports reuse and readability; the number of condition entries is not a source-fidelity test.",
    "force": "default"
  }
],
  },
  {
    id: "chaining-necessity",
    applicability: "All CRL authoring",
    category: "decision-shape",
    rule: "Named use decision invokes action-bearing branch structure inside the emitted closure. For an explicit separate-artifact handoff, see canonical-decision-terminal. Use it for a source-delegated determination, a genuinely shared determination, or a behavior-preserving internal continuation reached from several paths. A repeated remaining interview can be defined once in the same library and invoked from both callers; it need not have a separate clinical outcome or a name in the source. Preserve when it is reached, precedence, unknown/error behavior, action identity and multiplicity, and relevant question scope. Ordinary local nesting does not require a helper, and a meaningful Boolean condition can be named in a criterion, while reuse of action-bearing flow belongs in decision structure. Never couple independently owned policies merely because their criteria look alike. CRE publication preparation supports same-library and cross-library delegation inside the prepared emitted closure, evaluating each decision in its own source scope. Missing targets, mismatched include/runtime owners and outside-closure decisions are explicit errors; foreign legacy expression support remains a separate limitation. Factoring existing CRL changes structural addresses and can change review attribution display: regenerate/check provenance and renew affected MV review; semantic equivalence does not mean identical node IDs. The worked inline-versus-shared comparison proves CRE activities and condition order only. Re-verify native action IDs, RequestGroup nesting and Questionnaire grouping for the actual policy; preservation is an obligation, not a guarantee supplied by factoring. Every helper emits an independently applicable PlanDefinition; no internal-only marker prevents direct invocation. Verify deployment and invocation paths expose the intended policy root, not the helper alone. For PA, also check the delegated closure under pa-disposition-set and verifyLoop:mutual-exclusivity-spans-closure, including callers that both delegate and recommend. Decisions contain branches, not bare top-level actions. Use a guarded action block for several roots only when the source has a real common applicability condition. Otherwise place independently invoked roots in separate policy packages (one unreferenced root per package); no verified unconditional action-only coordinator is supplied, and an always-true question must not be invented. See shared-continuation-reference for the small ordered example and source-delegated-decision-reference for a separate determination.",
    why: "Reuse should preserve source meaning and ownership. Factoring the same remaining actions differs from inventing an independent determination or coupling lookalike policies.",
    ref: "decision-composition; criterion; shared-continuation-reference; source-delegated-decision-reference; docs/decision-shapes.md",
    clauses: [
  {
    "text": "Use same-library helpers for genuinely repeated action-bearing continuations and use decision for source-delegated or genuinely shared determinations. Use inline nesting for local structure and criteria for meaningful named Boolean conditions, including actual reuse.",
    "force": "default"
  },
  {
    "text": "An internal reuse helper must represent action-bearing structure genuinely reached from multiple caller paths; a single-use wrapper cannot claim this reuse rationale. Source-required separate determinations remain a distinct legitimate case. Do not present an internal helper as a new clinical determination. Preserve source applicability, precedence, unknown/error behavior, resulting actions and multiplicity, and question scope. Independently owned lookalike policies must not be coupled.",
    "force": "invariant",
    "test": "judgeLens.composition:invented-determination-boundary"
  },
  {
    "text": "Verify the intended root and each relevant caller path, including missing inputs and exact native output/question evidence. A passed single activity assertion alone does not prove that no extra actions fired.",
    "force": "invariant",
    "test": "verifyLoop:native-outcome-verification"
  }
],
  },
  {
    id: "guards",
    applicability: "All CRL authoring",
    category: "guards",
    rule: "Per-action only when / unless guards are unsupported for selected publications: validation reports publication-unsupported-context and FHIR emit reports publication-action-guard-unsupported. Use branch conditions when that expresses the source intent. If the source requires a guarded action menu, report the missing publication capability; do not fall back to legacy Scalar answers. CRE legacy unknown coercion is not an intended pause contract.",
    ref: "docs/decision-shapes.md; validator rule guard-on-single-action",
    clauses: [
      {
        "text": "A per-action guard on a single action is always rejected as guard-on-single-action. For an admitted selected publication resolved in the prepared source context, per-action only when/unless guards report publication-unsupported-context. FHIR emission separately reports publication-action-guard-unsupported. This does not certify legacy/unadmitted operands or unresolved package references.",
        "force": "validator-enforced"
      },
      {
        "text": "Use branch conditions only when they preserve source intent. If a guarded action menu is required, report the missing capability instead of substituting a legacy Scalar answer or accepting its unknown coercion.",
        "force": "invariant",
        "test": "judgeLens.composition:hollowed-criteria"
      }
    ],
  },
  {
    id: "branch-guards",
    applicability: "All CRL authoring",
    category: "guards",
    rule: "A when branch condition combines concept/criterion references with and, or, not and parentheses. A homogeneous chain may be bare; mixed and/or requires parentheses, as does not over a compound operand. Strong Kleene applies: not unknown is unknown. Publication-reachable branch guards, including references through a criterion, preserve the whole Boolean expression in a named CQL definition referenced by one text/cql-identifier applicability condition, with dependency input[] and null-propagating priority exclusions. Legacy guards use per-atom condition[] and DNF arms. Both retain source criteria in decision logic; the number of condition[] entries is not a source-fidelity test. Per-action only when / unless is a separate restricted menu construct (see guards). Publication-reachable means at least one operand in the guard dependency closure is an admitted selected publication: follow criterion references and imported operands too. This is an implementation choice, not a separate authored switch; migrating a dependency can change the lowering. Whole-expression evaluation prevents a true alternative from hiding an evaluated publication error (for example ambiguous selection or uninterpretable data). An evaluated error fails the case and cannot be bypassed by later first: branches; it is different from unknown and must not be treated as a pause. DNF arm-count relief is irrelevant for a guard already using whole-expression lowering. Logical grouping is not record identity: (recipient finding AND recipient assessment) OR (caregiver finding AND caregiver assessment) prevents mixing the two Boolean pairs, but each pair must already refer to the same identified person. Parentheses do not join arbitrary clinical records. The emitted dependency input[] retains the compound guard operands, including through named criteria. Do not infer native question suppression from a known truth value or from MV path display; inspect the actual native Questionnaire for the policy. CRE truth evaluation alone does not prove native question visibility.",
    why: "Distinct policy criteria belong in auditable decision/criterion expressions. Keep source operands and dependencies traceable while preserving unknown and authored precedence; do not assert that one applicability condition necessarily hides the decision.",
    ref: "docs/decision-shapes.md; #224",
    clauses: [
      {
        text: "A MIXED `and`/`or` branch condition MUST be parenthesized (a bare mixed chain is a builder error), and a `not` over a COMPOUND operand must parenthesize it (`not ( A or B )`); `not` over a single ref needs none (`not X`). `not` IS in the branch-condition grammar (#224 iii.3). The tool enforces the parenthesization, not the agent.",
        force: "validator-enforced",
      },
      {
        text: "Publication-reachable branch guards, including references through a criterion, preserve the whole Boolean expression in a named CQL definition referenced by one text/cql-identifier applicability condition, with dependency input[] and null-propagating priority exclusions. Legacy guards use per-atom condition[] and DNF arms. Both retain source criteria in decision logic; the number of condition[] entries is not a source-fidelity test. A single-determination first: exclusion uses branch not, not menu-only unless.",
        force: "default",
      },
      {
        text: "Legacy inline DNF has an emitter materialization bound. A faithful model exceeding it is a capability gap, not an authoring-complexity violation. A criterion emits one named define and can reduce a legacy parent DNF. A faithful single-use factoring can be an explicit remedy for that compiler bound; report the gap as well and verify the resulting semantics. This exception does not change the default of naming for reuse. Whole-expression selected-publication guards already avoid this expansion. Single-use compiler-bound relief here is the Criterion remedy, not a reason to add a single-use Decision wrapper. Use a same-library continuation for actual multiple-caller reuse or a source-required delegated determination, preserving behavior and source ownership; never change ordering or invent a determination merely to satisfy an implementation bound.",
        force: "default",
      },
    ],
  },
  {
    id: "criterion",
    applicability: "All CRL authoring",
    category: "decision-shape",
    rule: "A criterion names a transparent and/or/not branch condition, optionally reused: criterion \"Name\": - when ( <condition> ). Parenthesize its declaration body. It lowers once to a named Boolean CQL define, preserving its expression and unknown values. Reference it unqualified or self-qualified in branch conditions; publication-reachable guards preserve the whole applicability expression with dependency input[]. A criterion is library-local, unassertable and not a concept: CEL cannot define a fact by it. Foreign criterion references, cycles and concept-only uses are errors. Cross-library reuse must reflect a genuine shared determination via use decision, or a genuine shared concept; otherwise report the missing structural capability. CRE supports scoped cross-library decision delegation inside the prepared publication closure; a legacy-only cross-library run does not verify that publication path. Actual reuse of the same condition can justify a criterion. A meaningful source- or workflow-selected grouping can also justify one at a single use site; no repeated caller is needed for that rationale. Keep one-use conditions inline by default when no such grouping is selected. Do not introduce an empty wrapper merely for a label. Single-use criteria are not rejected by a usage-count rule. A criterion cannot recommend an activity, accept a CEL fact, or create its own question boundary. Keeping one-use expressions inline avoids redundant named wrappers and keeps the applicability at its use site; faithful overrides remain allowed by the force model. The reused-condition-reference uses Qualifying Evidence on both single-service and combined-service paths. Optional description is text before when belongs to the criterion, not its operands. It accepts nonempty quoted/backtick wording, preserves executable logic and creates no question. The entire Criterion descriptions section is hidden at rest. The tree marks described criterion occurrences with an information control that keeps focus on and gives the activated occurrence a white glow, opens the selectable Criterion descriptions disclosure, and scrolls its deduplicated owner entry into view; the entry identifies rendered branch, decision and enclosing-criterion contexts. Activating the same control again closes the disclosure and removes the glow; activating another occurrence transfers the selection. Ordinary focus alone does not glow. The control exposes expanded state and an accessible relationship to the description text. The same wording remains in the owner tooltip, and nested entries appear when their owners are rendered. Description edits invalidate the owner and enclosing criterion review identities. Emission retains sanitized comments on named CQL definitions and Expression.description only on directly referenced positive criterion conditions, not compound guards, negations or priority complements. Native Questionnaire question-description transfer remains a separate engine limitation.",
    why: "A named criterion preserves source criteria and their dependencies while providing inspectable grouping and optional reuse. It does not invent an assertable clinical fact or a determination boundary.",
    ref: "artifact:reused-condition-reference.crl; docs/decision-shapes.md; validator rules criterion-cycle / criterion-misuse; #224",
    clauses: [
  {
    "text": "Criterion cycles, concept-only uses and foreign references are rejected; CEL cannot define a fact by a criterion.",
    "force": "validator-enforced"
  },
  {
    "text": "Define the same Boolean condition once for reuse at multiple guards with the same meaning and scope. Keep one-use conditions inline by default unless a meaningful source- or workflow-selected named grouping justifies a faithful override; this is authoring guidance, not a validator usage-count rule. Preserve the condition and its answerable dependencies.",
    "force": "default"
  }
],
  },
  {
    id: "guard-or-vs-sibling-or",
    applicability: "All CRL authoring",
    category: "decision-shape",
    rule: "A combined when (A or B) expresses alternatives within one Boolean condition. Ordered sibling when A / when B branches express precedence, including when data is missing. With selected Boolean A unknown and B true, the combined condition is true but first: sibling branches pause at A. Do not silently split or merge them as equivalent layouts. Use a compound guard when either alternative must settle the assessment without resolving the other; use ordered branches for source-required precedence, different routes, or an explicitly selected interview sequence. A workflow may choose to ask A before B even when the source defines independent alternatives: record that A unknown/B true pauses, A false continues to B, and A true can finish without B. The order governs interview completion, not clinical necessity: A need not be true for B to qualify. Preserve complete-answer eligibility, source-required precedence, output identity and multiplicity, and any explicit requirement to settle from supplied evidence. An authorized interview choice is a declared behavioral contract, not a presentation-only rewrite. Under all:, two satisfied sibling branches can each fire, while one combined OR branch fires its body once. Preserve authored clinical intent and test missing-data cases as well as fully known inputs. The same distinction applies to AND: unknown A AND false B is false in either operand order, whereas requiring A in an outer first: branch pauses before B. Nest when establishing A first is required by the source or explicitly selected for the interview, with its missing-input pause documented. Keep a complete compound condition when any known failure must settle it despite another unknown. Verify errors separately; an interview preference cannot relabel an evaluated error as missing or false. Boolean settlement describes the expression result, not questionnaire completion or permission to skip a presented question. Criteria and compound Decision guards may present all operand questions together; verify actual form membership and client behavior separately. The reused-condition and shared-continuation references demonstrate distinct behavior; they are not interchangeable encodings or universal interview templates.",
    ref: "artifact:reused-condition-reference.crl; artifact:shared-continuation-reference.crl; docs/decision-shapes.md §3; #224",
    clauses: [
      {
        "text": "Preserve source alternatives, source-required precedence and explicitly selected interview behavior. Combined OR and ordered branches are not interchangeable with missing inputs. An authorized interview sequence must declare its partial-input pauses and preserve complete-answer eligibility, errors, output identity/multiplicity and any explicit supplied-evidence settlement requirement; it cannot silently turn an alternative into a clinical prerequisite. Do not split or merge merely for presentation or expression size.",
        "force": "invariant",
        "test": "judgeLens.composition:hollowed-criteria"
      },
      {
        "text": "Verify relevant unknown and known cases: unknown A with true B satisfies combined OR, but first sibling branches pause at A; under all, satisfied siblings may each fire while one combined OR branch fires once.",
        "force": "invariant",
        "test": "verifyLoop:native-outcome-verification"
      }
    ],
  },
  {
    id: "dispositions",
    applicability: "All CRL authoring",
    category: "dispositions",
    rule: "Model dispositions as plain `activity` declarations. CRL has no approve/deny/pend verbs — do not invent them. The triggering condition explains branch selection. Concept `meta is` text is not automatically propagated as a disposition rationale. An activity's own `because` supplies its ActivityDefinition description; configured reason codes are separate. Activity type follows the authored act. New coverage examples use `request CPGTaskRequest`, a generic computable ActivityDefinition with core FHIR Task target, not a published CPGTaskRequest profile. `CPGCommunicationRequest` remains a distinct supported activity producing CommunicationRequest; service and medication requests retain their own types and coding. MV loading, review and question/answer edits work across supported activity types without changing unrelated activities. Automatic disposition metadata currently maps Task labels to description and CommunicationRequest labels to payload.contentString; both use note.text for narrative and reasonCode for PAS/reason coding. Other profiles retain ordinary authored emission, including terminology lowering and its explicit limitations, without injected Task fields. The emitter maps the authored request profile to its FHIR kind; it does not infer intent from an activity name or review category.",
    why: "CRL is general (cognitive support, CDS, prior-auth, quality measures), not tied to any one disposition vocabulary; keep the core minimal. The disposition's request type follows what the ACT is — an ORDER vs a COMMUNICATION — which the author expresses through request; inventing approve/deny/pend verbs bakes one domain's taxonomy into the language.",
    ref: "src/fhir-emitter/tests/cpgActivityProfiles.test.ts (authored request profile to resource kind); src/fhir-emitter/tests/activity.test.ts (configured Task description and reason codes)",
    clauses: [
      {
        text: "Model dispositions as plain `activity` declarations; CRL has no approve/deny/pend verbs — do not invent them.",
        force: "default",
      },
      {
        text: "Do not rely on concept metadata becoming emitted rationale. ActivityDefinition description uses the activity's own `because`, otherwise its name.",
        force: "default",
      },
    ],
  },
  {
    id: "pa-answers-not-records",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    category: "concept-model",
    rule:
      "In a PA deployment where the submitter/reviewer supplies clinical criteria, model them as locally coded answers. Patient and ServiceRequest commonly supply source data; other clinical sources are appropriate where the deployment actually provides them. Declare coded answer choices in named terminology and bind them with value from is \"Named Terminology\". Policy-owned codes belong in that terminology with authored systems and displays; named terminology is not reserved for external service codes. code is identifies the analytical answer, value from is offers values, and source representation / coded from retrieves source records.",
    why:
      "Model the data the deployment can supply without replacing missing evidence with false. Local answers and source records may coexist; authored projections and selection determine the result.",
    ref: "concept-layer-model; named-answer-options; concept-presentation; docs/CRL-NORTH-STAR.md",
    clauses: [
      {
        text:
          "For submitter/reviewer-attested criteria, use a locally coded answer. Source Patient, ServiceRequest and other clinical data where the deployment provides them; do not fabricate a data source to make a test pass.",
        force: "default",
      },
      {
        text:
          "Use value from is \"Named Terminology\" for every coded answer vocabulary, including policy-owned options. Put optional not qualifying is exceptions under the binding; classify the selected answer with definition is \"Question\" in qualifying. The old inline value from: and value from \"Name\" spellings are removed. See named-answer-options.",
        force: "default",
      },
      {
        text:
          "A missing answer is unknown and pauses when needed on the reached decision path. Explicit negative answers or supported computations can establish false. Irrelevant unknowns do not block a determinate branch. Pause occurs before a leaf activity and does not require adding a pended disposition.",
        force: "default",
      },
    ],
  },
  {
    id: "pa-disposition-set",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    category: "dispositions",
    rule: "A PA / medical-policy coverage determination is a configured disposition: a plain local `activity` named `<category>.<key>`, with PAS category certify, not-certify or pended and a deployment-defined reason/flavor. Membership requires a configured leaf, or a bare single-option category. Mutual exclusivity requires exactly one determination on completion and none during a needed-unknown pause across the delegated closure; author ordered precedence with `first:` and `otherwise`, and do not emit multiple determinations through sibling fan-out. Standalone mode requires final leaves; embedded mode permits a non-final pended contribution. Configured membership and mode-dependent finality are validator-enforced for nonempty resolved options. Review the clinical intent of a coverage conclusion versus a service order; its request type is authored independently, and configuration does not require Task or convert other resources. New coverage examples use Task. MV remains generic across supported types, including existing CommunicationRequest. Automatic label/narrative/PAS metadata currently covers only Task and CommunicationRequest; other activity profiles preserve their ordinary authored emission. Selecting the correct keyed reason and clinical act remains a reviewer/Judge fidelity check.",
    why: "The universal kit is customer-agnostic — it serves every deployment's content project, not one denial taxonomy. The determination vocabulary is per-deployment CONFIG (the closed set), so the kit constrains SHAPE (a communicated, mutually-exclusive, mode-appropriate-finality determination drawn from the configured set) without hard-coding any activity set; a distinct further not-certify flavor is legitimate content, not a defect (#167). The structural invariants catch the modeling defects #134 targeted — a determination modeled as a service order, an unconfigured/ad-hoc determination, a contradictory double-determination across a parent+sub.",
    ref: "#134; #167; §4; crl.dispositions",
    clauses: [
      {
        text: "A coverage conclusion communicates its result rather than ordering a service. Inspect the authored clinical act and emitted resource meaning; a configured review category does not require Task or change the activity type. MV review and question/answer edits remain generic across supported request profiles.",
        force: "invariant",
        test: "verifyLoop:communicated-not-ordered",
      },
      {
        text: "MEMBERSHIP: every recommended determination is a CONFIGURED `<category>.<key>` disposition (or a bare single-option `<category>`) from the deployment's `crl.dispositions` set — never an unconfigured/ad-hoc determination. ALSO validator-enforced (`disposition-not-configured`) with a configured, nonempty resolved vocabulary; always-on per-policy check otherwise.",
        force: "invariant",
        test: "verifyLoop:configured-membership",
      },
      {
        text: "MUTUAL EXCLUSIVITY spans the DELEGATED CLOSURE: exactly one determination on completion and none during a needed-unknown pause over parent + any chained sub together; no path may emit two (a branch that both delegates and `recommend`s is the case an in-tree-only check misses). Author ordered precedence with `first:` + `otherwise`.",
        force: "invariant",
        test: "verifyLoop:mutual-exclusivity-spans-closure",
      },
      {
        text: "FINALITY BY MODE: `standalone` requires FINAL determination leaves (certify/not-certify); a non-final `pended` (PAS A4) leaf is legitimate ONLY in `embedded` mode. ALSO validator-enforced (`disposition-non-final-leaf`) with a configured, nonempty resolved vocabulary; always-on per-policy check otherwise.",
        force: "invariant",
        test: "verifyLoop:finality-by-mode",
      },
      {
        text: "The categories are certify / not-certify / pended (PAS review-actions). A category may carry multiple keyed flavors (e.g. two `not-certify` reasons) — WHICH keys exist, and their labels/codes, are the deployment's config, not a defect (#167). Whether a policy picks the RIGHT flavor is a reviewer/Judge fidelity call.",
        force: "default",
      },
    ],
  },
  {
    id: "configure-dispositions",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    category: "dispositions",
    rule: "Configure the deployment vocabulary in package.json `crl.dispositions`: standalone/embedded `mode` and `options` mapping PAS categories certify/not-certify/pended to keyed reasons with label and optional code. A configured activity is named `<category>.<key>`; its authored request profile remains independent. New coverage examples use CPGTaskRequest; existing CPGCommunicationRequest and other supported profiles remain valid for generic MV review and editing. Nonempty resolved options enable closed membership and standalone finality validation, without a Task-only constraint. Empty options warn and leave those checks inactive. Default unconfigured names are certify.Approve and not-certify.Deny. Automatic configured label/narrative/PAS output currently has explicit mappings for Task and CommunicationRequest; service and medication profiles retain their authored coding and existing Interface limitations.",
    why: "The determination vocabulary is per-deployment (one payer per content project) — Approve/Deny for a standalone full-PA deployment, Met/Unmet for one that is part of a larger adjudication. Making it CONFIG (not hard-coded in the language or the kit) is what lets a deployment relabel or add a flavor without re-authoring policies, and keeps the universal kit customer-agnostic. This rule is GUIDANCE — the validator does NOT error on a MISSING config (an unconfigured project keeps today's behavior); it is the nudge to configure so the closed-set + finality checks turn on.",
    ref: "crl.dispositions; #134",
    clauses: [
      {
        "text": "Configure the deployment disposition vocabulary and standalone/embedded mode in package.json crl.dispositions. Missing configuration is not rejected; unconfigured defaults are certify.Approve and not-certify.Deny. Resolve empty-vocabulary warnings before relying on config-gated checks.",
        "force": "default"
      },
      {
        "text": "A configured, nonempty resolved vocabulary gates disposition-not-configured and standalone disposition-non-final-leaf diagnostics. Missing configuration or an empty resolved vocabulary does not enable those checks.",
        "force": "validator-enforced"
      },
      {
        "text": "Check every recommended determination against the deployment vocabulary, including when configuration does not enable automatic validation.",
        "force": "invariant",
        "test": "verifyLoop:configured-membership"
      },
      {
        "text": "Review the clinical intent of a coverage conclusion versus a service order. New examples use Task, while MV supports distinct authored activity kinds without inferring clinical intent from type alone.",
        "force": "invariant",
        "test": "verifyLoop:communicated-not-ordered"
      }
    ],
  },
  {
    id: "disposition-mode",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    category: "dispositions",
    rule: "A local canonical handoff is not a completed coverage determination and does not assert the parent outcome; see canonical-decision-terminal. `crl.dispositions.mode` is first-class and gates FINALITY only. `standalone` — our decision IS the whole coverage adjudication; every determination leaf must be FINAL (certify / not-certify). `embedded` — our decision is a SUB-determination feeding a larger cross-company adjudication; a non-final `pended` (PAS A4) leaf is legitimate (a refer-up / need-info contribution). In BOTH modes our decision still issues EXACTLY ONE determination on completion; a needed-unknown pause emits none (mutual-exclusivity is not relaxed by mode — do NOT read `embedded` as permission to emit two determinations across a parent + sub).",
    why: "The customer described two operating modes: Smile as the whole PA (Approve/Deny final) vs Smile as part of a larger system (Met/Unmet contributions that the larger tree finalizes). Only finality differs — a contribution may be non-final; it is still one contribution per run. Making mode explicit lets the same policy CRL run either way per deployment, and lets the validator enforce standalone-finality without guessing.",
    ref: "crl.dispositions.mode",
    clauses: [
      {
        "text": "Standalone determinations must be final; embedded determinations may contribute a non-final pended result. Mode governs finality, not whether multiple conclusions are allowed.",
        "force": "invariant",
        "test": "verifyLoop:finality-by-mode"
      },
      {
        "text": "Across the complete executed closure, a completed coverage determination produces exactly one conclusion; a needed-unknown pause produces none. Check delegated and sibling emission paths in both modes.",
        "force": "invariant",
        "test": "verifyLoop:mutual-exclusivity-spans-closure"
      }
    ],
  },
  {
    id: "minimalism",
    applicability: "All CRL authoring",
    category: "minimalism",
    rule: "Declare the MINIMAL set that captures the clinical intent and let the emitter do the heavy lifting. Do not over-specify properties the emitter can derive. Minimalism is over EMITTER-DERIVABLE detail, NOT over FIDELITY: a branch guard that keeps each distinct criterion VISIBLE (an inline atom in the applicability expression and dependency `input[]`, or a named criterion as one identifier `condition[]` resolving to a transparent define with its atoms in `input[]`) is NOT 'over-specified' relative to a `defined as` composite that hides them in one opaque boolean — semantic fidelity (same-fact vs distinct-criteria; see decision-composition) governs over node-count.",
    ref: "docs/CRL-NORTH-STAR.md §4.0",
    clauses: [
      {
        "text": "Omit emitter-derivable detail where doing so preserves the authored meaning; prefer the minimal faithful declaration.",
        "force": "default"
      },
      {
        "text": "Retain each distinct source criterion as an auditable decision operand. A smaller opaque Boolean composite is not a faithful substitute merely because it has fewer nodes.",
        "force": "invariant",
        "test": "judgeLens.composition:hollowed-criteria"
      }
    ],
  },
  {
    id: "library-scoping",
    applicability: "All CRL authoring",
    category: "process",
    rule: 'A document may start with one # header, followed by its required library "Name". declaration and optional library metadata, then includes before statements. Library and include declarations do not accept version clauses. Use logical CRL library and declaration names, not generated CQL filenames. Validate multifile content with validate_crl(path); inline code has no sibling context. The nearest package.json defines the project, and nested packages are separate projects. A qualified local sibling reference such as "Shared"."Choices" resolves without include, as in named-answer-reference.crl and named-answer-terms.crl. Installed packages must expose CRL files through package.json crl.libraries and be discoverable under the project\'s top-level node_modules (including scoped packages); nested dependency installations are not scanned. Each referencing CRL library must explicitly include a package library by its declared CRL name. Being installed, discovered or transitively included by another library does not grant reference visibility.',
    why: 'Discovery, reference visibility and physical CQL routing are distinct. Explicit include resolves an installed package before a same-named local library; without that include, a local qualified reference resolves locally. Avoid ambiguous ownership names. Packages cannot fall back to consumer-local libraries. Include aliases are unsupported: use declared names. Fix missing imports, cycles and emitted-name collision diagnostics in the source/package configuration, not generated CQL. Criteria are library-local; a concept and criterion cannot share a name within one library, and including another library does not make its criteria exportable.',
    ref: "imports/tests/preparePublicationContext.test.ts; imports/tests/registry.test.ts; imports/tests/criterionMultifile.test.ts; docs/decision-shapes.md",
    clauses: [
      {
        "text": "CRL requires a library declaration before statements and places includes before statements. Library/include version clauses and include aliases are unsupported. Project-path validation checks import visibility: a referenced installed package library needs an explicit include in the referencing library; discovery or transitive inclusion alone does not grant visibility. Inline validation has no sibling project context. Criteria are library-local; same-library concept/criterion name collisions are rejected.",
        "force": "validator-enforced"
      },
      {
        "text": "Use logical CRL names, validate multifile content by path, and avoid ambiguous ownership names. Installed packages should expose crl.libraries through discoverable top-level node_modules; nested package roots are separate projects.",
        "force": "default"
      },
      {
        "text": "Verify emitted references resolve to the intended local or package owner. Inspect import/cycle/identity diagnostics; repair source or configuration rather than generated CQL. Package code must not acquire unintended consumer-local dependencies.",
        "force": "invariant",
        "test": "verifyLoop:native-outcome-verification"
      }
    ],
  },
  {
    id: "cel-cases",
    applicability: "All CRL authoring",
    category: "cel",
    rule: "For a policy with case lists, author every case once under src/cel/regression. Select clinician examples by frozen ID. Keep the authored baseline in src/cel/mv/default.json and the editable list in src/medical-validation/case-examples/selected.json. See mv-case-authoring for legacy policies and conversion. A single list file is an error. Supply both default.json and selected.json. Author each companion `.cel`: `covers \"<CRL library>\"`; a Patient subject `fact` (`- defined by \"Patient\".`); separately named clinical `fact` records linked to their concept via `- defined by \"<library>\".\"<concept>\".`; and one `case` per path with `- subject is …`, the relevant `- fact is …`, and a `- result is \"<decision>\" is \"<branch>\".` oracle. For expected missing evidence before any activity, use `- result is \"<decision>\" is pause.` instead; a pause case must have exactly one result assertion. Quoted \"pause\" is an activity name. A passing pause assertion checks CRE's prediction only: native DTR for managed authoring or direct $apply for legacy runs is the source of truth. Each case requires independent error/activity/Questionnaire/QuestionnaireResponse answer-state checks. All-false empty results and partial `all:` activity production are not whole-decision pauses. CRE attribution currently identifies the decision condition, not an unknown compound operand. The CRE resolves concept-linked facts and checks code membership for supported representations; a matching explicit resource code participates in that representation. A well-formed nonmember can be authored deliberately and may warn; it is not a false answer. Malformed tokens are errors. CURRENT LIMIT: a local concept without a derivable local code set fails loudly. Some non-local forms still use name-based presence; this is not evidence of code membership. A bare concept-linked fact uses its declared local code. For a value-reading boolean question, write `value is true` or `value is false`; omission preserves an UNKNOWN answer, not an implicit no. A pause depends on the reached conditions: an unreached missing answer or a determinate compound such as true OR unknown does not by itself pause the decision. There is no absence code. Legacy closed-world record-existence fixtures are not selected-answer examples. Current ServiceRequest existence projection produces no candidate without a matching witness; it does not turn absence into a false local answer. A bare-type CEL fact without a code cannot match a coded retrieve; CEL validation emits warning `bare-type-fact-uncoded` for those resource types (#312). Patient is exempt because its retrieve is not code-scoped. CRE limitation: use exactly one supported Decision/activity or Decision/pause expectation per case. Multiple ordinary results remain legal CEL for data emission, but run_decision and render_scenario report cre-multiple-result-assertions before evaluating any expectation. Multiple results involving pause retain conflicting-pause-results validation. For a missing or single Boolean expectation, the existing diagnostic is: CRE supports an activity or pause `result is` on a Decision. Boolean Concept expectations are unsupported even individually; splitting them does not fix that. Separate single-activity cases can reuse fact definitions, but each emitted case has its own patient dataset. One activity assertion checks membership in the produced set, not exact set equality. The refused case has no selected Decision or tree. For existing multi-result cases, retain their authored expectations for an evaluator that supports them, or make separate supported single-activity CRE cases with the same required facts and renewed review. Full regression and FINAL MV checks cannot pass unsupported CRE cases; validate/data-emission success alone is insufficient.",
    ref: "pa-determination-reference.cel; src/cre/run.ts",
    clauses: [
      {
        text: "COMPOUND-GUARD operand LOAD-BEARING: every source-required conjunct of an `and` branch guard (or a `criterion` body) must be demonstrably load-bearing — a dropped conjunct is a DROPPED CRITERION (source infidelity), not a testing nicety. A compound-guard branch whose operands are not each shown load-bearing is flagged.",
        force: "invariant",
        test: "judgeLens.composition:dropped-or-added-criterion",
      },
      {
        text: "METHOD (default): for an N-way `and` guard, author a SATISFYING case PLUS one FAILING case per conjunct (that conjunct false, the rest true) — the DROP-ONE battery (a dropped conjunct still passes the satisfying case and fakes green); an equivalent proof is acceptable. For OR-of-pathways, add an OVERLAP/TRAP oracle: a case satisfying pathway-2 but only PARTIALLY pathway-1 must still reach the shared disposition — and assert the EXACT outcome/disposition (a precedence inversion produces a DIFFERENT disposition and fails; pathway identity, when it matters, needs a `conditionTrace`/`viaWhen` assertion — see assert-path), not merely that one fired.",
        force: "default",
      },
    ],
  },
  {
    id: "mv-case-authoring",
    applicability: "Preparing cases for clinician Medical Validation",
    category: "cel",
    rule: "Prepare clinician-facing CEL cases to demonstrate the authored question routes, with only the data needed for the route being reviewed. Include earlier false answers required to reach a later branch; missing evidence is not No. Keep deliberate overlap, precedence, conflicting-evidence and pause/clear controls in engineering verification. Those controls remain necessary where required by cel-cases and native-outcome-verification; simplifying an MV demonstration must not remove their proof. Each policy needs its own package.json beside src. All CEL files must cover the same CRL root. Files have independent fact namespaces. CEL has no CEL-to-CEL fact import. Library names and frozen case IDs must be unique across files. Display names may repeat across files. Before conversion check the running toolchain for case-list support via authoring_kit, rule mv-case-authoring (introduced in kit schema 2.53). Releases through CRL 6.4.60 can mistake a list policy for empty MV. A development build may report the same package version. For list policies put every .cel file under src/cel/regression. Before the first native run seed src/cel/mv/default.json (authored baseline) and src/medical-validation/case-examples/selected.json (active review). Preserve existing reviewer selections on reprocessing. When upgrading an earlier list policy, move src/cel/mv/selected.json unchanged to src/medical-validation/case-examples/selected.json in authoring staging. The previous location is read-only in MV. Stop if both copies exist and reconcile them before continuing. Each list file has only the fields in `{\"schemaVersion\":1,\"caseIds\":[\"example-b\",\"example-a\"]}`. Each list must be nonempty and ordered with no repeated IDs. The selection can include cases outside the baseline. Stale IDs fail validation. Full regression runs even the cases in neither list. Each ID resolves once to a frozen case in the full inventory. An invalid unselected case, mixed MV CEL or partial list pair blocks selection. Keep controls without a saved form outside both lists. For managed DTR authoring, put intentional Test Cases in CEL files under src/cel/regression/tests/ (including subfolders). They run in full regression even when completed. Keep them outside both MV lists. Author potential Case Examples elsewhere under src/cel/regression. A DTR terminal with a completed QuestionnaireResponse can be added to MV. An in-progress form qualifies only for a verified definitionCanonical handoff. Use reviewable.has(caseId) for eligibility. Selection and eligibility are separate. Use isTestOnly(sourceFile) with the project-relative source path and reviewable.has(caseId) on the verified SDK index. MV, emit_cel and FINAL correspondence use the selection. Opening a physical CEL file selects the policy, never just that file. Link provenance by frozen ID and project-relative source path, including for unselected cases. Once installed, use the SDK instead of hand editing selected.json. Call editSelectedCases(policyRoot, {expectedCaseIds, caseIds}). Pass the ordered selection you read and the complete desired order. If an action depends on which cases are defaults, also pass expectedDefaultCaseIds in the order you read. A case linked to a flag stays on the list even after the flag is resolved. Keep it in the desired order. If the flag records cannot be verified, removal is blocked. On a conflict reload the lists before retrying. This requires verified installed results and preserves the baseline. Removing a case from the selection preserves its verdict history. For a standalone legacy policy with local libraries run `crl-upgrade-case-lists --project <policy> --out <new-parent>` on a stable saved policy. This stages a separate copy with both lists seeded in MV order. Check source links, review history and unresolved references. Old generated data and results are excluded. Regenerate and qualify the new copy before use. Without either list the legacy split layout remains supported. Legacy MV and emit_cel use all src/cel/mv CEL, with extra controls under src/cel/regression. Explicit legacy regression inputs cannot open MV. Legacy mv/ may be empty but must exist. Legacy validation of an MV file checks MV. Validating a regression file checks both sets. For either layout `crl-run-regression --project <policy>` checks the complete inventory once with CRE. Use --native --dtr for managed DTR and --native alone for direct $apply. Data/results manifests retain each case source and frozen ID. Normal command results and native case states report failures. Explicit MV emit/validation commands may warn about supplied local Boolean question facts used only by definitively skipped later CRE conditions; unknown, computed, source/selector, criterion and potentially shared dependencies suppress this conservative advice. No warning is proof that all data is necessary. A deliberately retained clinical alternative can be valid despite advice; judge it against the intended demonstration instead of automatically deleting it. Warnings neither remove facts nor establish native equivalence. Use Git for source and review-history changes. Preserve frozen IDs for unchanged examples and check review associations when moving cases. Changed case data or meaning requires renewed review; use a new frozen ID or explicitly reset its prior verdict. In a legacy suite retain the old review file in Git before clearing obsolete regression-only entries that block completion. In a list policy a hidden inventory case is still valid. The pinned Result Questionnaire walks the selected executed route and its answerable inputs. Extra data for a skipped condition does not add that question to this route; parallel produced routes remain separately inspectable. The retained CRL Questionnaire covers the complete reached case rather than just the pinned route. The FHIR Questionnaire shows the associated native output. These three views serve different purposes and can differ legitimately. Displayed answer labels and choice highlights are not a terminology-validation oracle; validate coding identity and native behavior independently. Tree execution does not depend on authored source correspondence; source-text highlighting still does. Neither viewer repairs authored CEL or replaces native verification. Shared continuations retain their full source definitions in the tree; the case view expands actual entered occurrences instead of repeatedly copying every possible unentered path. Off-path advice follows CRE traces and conservatively keeps possible shared uses. A CRE error in any sibling case suppresses advice for that entire CEL file. It remains advice, not a completeness proof. Keep assertion stress controls in regression; worked reference files marked engineering are not ready-made minimal MV suites.",
    why: "A clinician should be able to review a question route without interpreting an implementation stress test. Author intent, execution evidence and native result verification remain separate responsibilities.",
    ref: "cel-cases; verify-loop; docs/cel-suites.md; docs/mv-component-view.md; docs/medical-validation-plan.md; crl-vscode/src/executionRoutes.test.mjs",
    clauses: [
      { text: "Default MV examples to minimally sufficient route data, retaining necessary earlier false answers and meaningful clinical alternatives. Keep deliberate engineering controls and reuse MV cases where practical; do not invent CEL case inheritance.", force: "default" },
      { text: "Verify the actual entry point, complete case/output inventory and native outcomes. For case lists, emit_cel publishes selected examples. Full native regression uses isolated output. Legacy MV uses its whole MV suite. Route-focused MV does not discharge native verification or source-fidelity obligations.", force: "invariant", test: "verifyLoop:native-outcome-verification" },
    ],
  },
  {
    id: "shared-wording-editing",
    applicability: "Editing locally owned CRL question wording",
    category: "process",
    rule: "Use CRL: Edit Question Wording in the owning CRL editor, or MCP preview_presentation_edit followed by apply_presentation_edit. Select by library/concept identity and an existing default or scope, supply only changed fields, and review the old/new text, per-field owner impact and source diff. Editing an inherited field edits its actual shared owner; it does not create a new per-use override. External consumers are unknown. The tools preserve ordinary CRL, comments and unrelated computation rather than inventing another authoring format.",
    ref: "docs/shared-presentation-editing.md; concept-presentation; mv-wording-patches",
    clauses: [
      { text: "MCP works on saved files within the explicit owning package. It refuses packaged/generated/linked targets, unsupported intent and stale source/project snapshots; apply requires the exact preview token. Omitted fields stay unchanged. Empty description requests removal, but removal exposing unexpected inherited wording is refused. Unsupported literal text, ambiguous ownership and source validation failures are errors, not permission to overwrite the file. Re-preview current source after a conflict.", force: "default" },
      { text: "The human editor includes participating unsaved CRL buffers, refreshes untouched fields and retains edited drafts on conflict. Apply uses one ordinary editor undo step and leaves the document unsaved. MCP cannot see other editors' unsaved buffers; save/reconcile those before using it. MCP revert_presentation_edit accepts its original receipt only against the exact resulting source, validates the reversal, and refuses intervening changes. Use Git for broader recovery; neither adapter promises a cross-process transaction.", force: "default" },
      { text: "This is source/import/presentation validation, not full emission compatibility or native acceptance. Regenerate CRL/CQL/FHIR and native results, verify group/answer associations and behavior, then renew review. Source edits do not resolve flags or mark verdicts. Medical Review Q/A Save writes only requested-state flags in the MV scope; the separate KE update command applies source, definitions and static forms. MV manually marks Fixed and Approved. Existing legacy proposals require explicit disposition.", force: "default" }
    ]
  },
  // REFACTOR:grounded (MV/KE): MV requests remain in MV; KE applies content without changing MV review state.
  {
    id: "mv-wording-patches",
    applicability: "Question and answer changes requested during Medical Review",
    category: "process",
    rule: "Use the existing pinned question/answer UI. Save writes only a Question Edit or Answer CRUD flag under src/medical-validation/flags, never CRL, CQL, FHIR, CEL, results or provenance. One current-state flag belongs to each actual question presentation target, and one to each terminology/system/code answer across consumers. The flag retains authored baseline and requested state; editing then deleting an answer retains only deletion, while creating then deleting an unapplied answer removes its request. Revert withdraws the request and never undoes authored content, even if KE already applied a still-Pending flag. Question and answer forms are mutually exclusive; the answer add control appears only in the expanded editor. Locally owned CRL presentations and terminology are request targets; imported or externally owned targets explain their read-only state. Shared inherited question fields affect all their uses; new answers retain explicit qualification for every consuming local question. Pending and Fixed cards preview requested state and expose current authored content separately; Approved cards show actual authored content. Generic flag controls and MCP cannot create or alter these reserved request types. Open the separate CRL Knowledge Engineer app with crl.knowledgeEngineering.show and one artifact/entity-folder file URI. Select pending requests and Preview current versus proposed CRL/CEL source and known definition paths. For case lists or an installed regression manifest, KE Updates blocks Run to protect the full inventory. Request a full policy reprocess from the Pipeline operator. The native verification step is documented in produce-results. The following Run procedure applies only to unprotected legacy policies. Run the unchanged selection. Static output folders are checked/refreshed on Run; Preview does not generate native forms. Run rechecks the preview basis and request revisions; changed source requires another Preview. Closing the view does not cancel an active operation; reopening observes its result. The app uses crl.keUpdates to apply selected pending requests in KE scopes, compiles complete definitions and generates static native questionnaires/responses without rerunning an authoring agent. It updates local ValueSets and owned CodeSystems, clears deleted selections in saved CEL routes, preserves authored expected outcomes and lists affected cases for review. Native generation is not an expected-outcome comparison. CRL saves to disk without observing KELP locks; KELP handles lock, commit, push and unlock externally. The app and backend never write MV flags or provenance. Repeat application verifies current source, definitions and native forms, including authored help, before returning no-op. Interrupted local publication has explicit local recover before another update. Every MV flag uses manual Pending fix, Fixed, Approved; both Pending and Fixed block completion. The deterministic KE Updates app reports its result in its own view without rerunning an authoring agent or writing a change-summary file. When a Nautilus or other authoring agent implements selected MV flags instead, follow review-flags to deliver Before and After/Not implemented reporting. In either route MV marks Fixed then reviews actual changes and approves; no automatic Fixed or approval is inferred. Interactive sessions keep their current definitions until Restart. Existing legacy proposals and receipts remain historical with explicit legacy dispositions.",
    ref: "concept-presentation; docs/mv-presentation-patches.md; docs/ke-updates-command.md; crl-vscode/src/qaFlagEditing.test.mjs; crl-vscode/src/keQaApply.test.mjs",
    clauses: [
      { text: "MV Q/A Save changes only the current requested-state flag. Withdraw the request through Q/A Revert; this never reverses authored content. Keep question presentation identity and answer terminology/system/code identity stable; preserve qualifications for every affected local question.", force: "default" },
      { text: "For case lists or an installed regression manifest reprocess through Pipeline. Otherwise apply pending requests separately in KE scopes. Then have MV mark Fixed and approve after inspecting current authored changes. KE must not write MV status. The deterministic KE Updates app reports in its own view; a Nautilus or other authoring agent implementing selected flags delivers the change report described in review-flags. A completion message does not replace that agent report. Validate generated artifacts and compare native outcomes independently; successful generation does not prove renewed medical approval.", force: "invariant", test: "verifyLoop:native-outcome-verification" },
    ],
  },
  {
    id: "cel-identity",
    applicability: "All CRL authoring",
    category: "cel",
    rule: "Use distinct fact names for distinct resources in a case. Referencing the same emitting fact twice with different dates or intents does not create new resource identities and can invalidate the case. Different names can also collide after identity normalization. Patient references do not create extra Patients; an ambient Encounter participates in identity checks. Reusing a fact in separate cases is supported. Inspect diagnostics and the returned case/resource manifest; do not assume every referenced fact emitted a resource or that a warning skipped the whole case.",
    ref: "cel/validator/tests/identityDiagnostics.test.ts; emit_cel",
    clauses: [
      {
        "text": "Collisions in actual emitted resource paths, within a case or with a previously emitted case in the same run, report id-collision as an error and prevent the colliding case from emitting. Normal MV publication refuses the complete selected suite when any case has an error or cannot emit; it does not publish a partial demonstration set. Different fact names can collide after normalization; repeated Patient references are exempt, and the ambient Encounter participates. Reusing a fact across separate cases is legal when their emitted paths remain distinct.",
        "force": "validator-enforced"
      },
      {
        "text": "Check identity diagnostics and the complete case/resource manifest, including normalization collisions, Patient references and ambient Encounter participation. Confirm that the intended resources actually emitted; do not infer resource presence or whole-case rejection from a warning.",
        "force": "invariant",
        "test": "verifyLoop:artifact-integrity"
      }
    ],
  },
  {
    id: "cel-quantity",
    applicability: "All CRL authoring",
    category: "cel",
    rule: "For a concept-linked Quantity answer, use a unit-bearing CEL literal, for example value is 90 'kg'. A bare number or whitespace-only unit is rejected. Unit presence validation does not certify UCUM spelling or dimensional compatibility; the producer and native execution must support the intended units. A numeric literal is not a CodeableConcept answer. Do not infer support for integer or other publication types from legacy numeric-validator tests.",
    ref: "cel/validator/tests/numericValueRules.test.ts; quantity-declaration; quantity-answer",
    clauses: [
      {
        "text": "For a numeric/Quantity literal whose qualified defined by reference resolves to a concept with exactly one declared value type, Quantity requires a unit-bearing literal: bare numbers and whitespace-only units are rejected. A numeric literal targeting CodeableConcept is a value-type mismatch. This numeric check does not cover bare FHIR-type facts or unresolved/multiple-value-type targets; absence of a diagnostic there does not certify the value. Legacy integer/decimal targets have separate unitless rules, not proof of new publication support.",
        "force": "validator-enforced"
      },
      {
        "text": "Verify units are supported by the intended producer and native execution. Unit-presence validation alone does not establish UCUM or dimensional correctness; legacy numeric tests do not establish other publication-type support.",
        "force": "invariant",
        "test": "verifyLoop:native-outcome-verification"
      }
    ],
  },
  {
    id: "emit-output-root",
    applicability: "All CRL authoring",
    category: "process",
    rule: "ONE OUTPUT ROOT for the writing emit tools. MCP `emit_cql` returns CQL inline and never writes. Normally omit MCP `out` / `outRoot`, CLI `--out-dir` (`--out` for crl-emit-results): the nearest package.json defines the project root. `emit_crl` (target fhir-def) writes `<root>/src/cql/` and `<root>/src/fhir/<ResourceType>/<id>.json`; target cql writes `<root>/src/cql/`. `emit_cel` writes `<root>/tests/data/fhir/patient/<compartmentId>/<lowercase-type>/<id>.json`; only legacy `emit_results` writes under `<root>/tests/results/fhir/patient/<compartmentId>/` and it refuses an installed regression manifest there. For case lists run full native regression in scratch and use the verified results tree. An explicit output argument replaces ROOT, retaining that entire layout. Never pass a leaf such as src or tests/data/fhir as the root: src would become src/src/cql. Omission WRITES for emit_crl and emit_cel; use an explicit scratch root for inspection. A scratch tree mirrors the project layout. For both-representation content use closure emit_crl, not the single-library emit_cql tool. Consume returned paths and manifests; tools own placement. Successful writes replace the complete generated directories after preflight: CRL src/cql and src/fhir, standalone CQL src/cql, CEL tests/data/fhir, normal results tests/results. Custom files there are removed too; use Git for recovery. Explicit failed-case retry retains verified successful results. The policy root PlanDefinition and generated Questionnaire use <canonicalBase>/<FHIR resource type>/<package.json name> exactly; decision names do not change entry-point URLs. Supporting definitions keep distinct IDs. Multiple root decisions are an emission error. Saved per-case MV review copies retain case-specific IDs and URLs; they are not policy entry-point definitions for deployment.",
    ref: "packages/crl/TOOLING.md — the ROOT",
    clauses: [
      {
        "text": "Normally omit output-root arguments to use the nearest project package.json. Use an explicit scratch root for inspection and closure emit_crl for both-representation content; consume returned paths instead of constructing output paths.",
        "force": "default"
      },
      {
        "text": "Verify that the selected root and complete returned paths are intended before publishing. Select a root above the documented generated layout, not a leaf that duplicates src or tests/data/fhir below itself. Account for complete CRL/CEL/results replacement, and verify the emitted path set after renames.",
        "force": "invariant",
        "test": "verifyLoop:artifact-integrity"
      }
    ],
  },
  {
    id: "written-equals-executed",
    applicability: "All CRL authoring",
    category: "process",
    rule: "CRL owes you written == executed. It optimizes clarity, not fewer keystrokes. The emitter translates CRL into CQL/FHIR; it does not invent a CRL expression the author could and should have written. Report a mismatch when a determination behaves differently from its source, even if the tool reports success. Target-language plumbing that CRL cannot express, such as the FHIR structural floor, belongs to emit. It must not manufacture a determination value. An unanswered pure question pauses because nothing supplies its value; that behavior follows from its declaration and must agree in the CRE. Explicitness is useful where the form exists; do not replace a faithful model merely to obtain a green run.",
    ref: "docs/CRL-NORTH-STAR.md §0 and §4.0",
    clauses: [
      {
        "text": "The computable representation must preserve source criteria and outcomes. Do not introduce or remove a determination merely to obtain a green run; report written/executed mismatches.",
        "force": "invariant",
        "test": "judgeLens.composition:dropped-or-added-criterion"
      },
      {
        "text": "Verify emitted behavior against authored intent, including unanswered questions. Compiler-owned structural plumbing must not manufacture determination values; CRE alone does not prove native agreement.",
        "force": "invariant",
        "test": "verifyLoop:native-outcome-verification"
      }
    ],
  },
  {
    id: "terminology-forms",
    applicability: "All CRL authoring",
    category: "concept-model",
    rule: "A terminology has three forms. Pure `valueset is` is a reference: when its final path segment is a FHIR id (1-64 letters, digits, dot or hyphen), the emitted placeholder uses that declared canonical, and deployment supplies the real membership there. CURRENT LIMIT: a canonical without that id-legal tail, including a URN OID, falls back to a policy slug canonical. This does not satisfy the fixed-canonical deployment model; inspect emitted identity and report the mismatch rather than assuming the swap works. `system is` plus `code is` entries instantiates membership. Mixed `valueset is` plus codes emits ONE policy-owned ValueSet identity and includes the authored external canonical by reference alongside its explicit codes; CQL references that same policy-owned identity. Do not assume a named reference contains a usable dropdown: instantiate the offered codes or deploy the real terminology. `value from is` binds offered answer values, never source retrieves. With value domain is answer options and in qualifying, that offered finite set also supplies the interpreted domain and concept-local exceptions; representation-local `coded from` selects which source records participate. They may name the same terminology when those roles genuinely coincide. A terminology code may carry optional `display is` and `description is`, in that order after its code. Each finite answer ValueSet member requires its display. Displays and descriptions are authored, never inferred. A member description is emitted as the ValueSet concept-definition extension on compose and expansion, and as concept.definition in a locally owned generated CodeSystem; external CodeSystems are not manufactured. Medical Review edits the associated locally owned CRL terminology and regenerates its ValueSet and owned CodeSystem directly. Imported/nonlocal terminology and external-system answer members are read-only with an explanation. Shared consumers retain concept-local qualification. Example instantiated terminology:\n\n```crl\nterminology \"Example Choices\":\n- system is `http://example.org/CodeSystem/choices`.\n- code is `a` display is `Choice A`.\n- code is `b` display is `Choice B`.\n```\n\nA coded question without `value from is` still warns `answer-options-missing`. #313 remains open: this release adds displays but does not fix the titled codeless-reference defect.",
    ref: "docs/CRL-NORTH-STAR.md; #313; #316",
    clauses: [
      {
        "text": "Choose reference, instantiated or mixed terminology to express the intended membership. Use value from is for offered answer values and representation-local coded from for source retrieval; share a terminology only when those roles coincide.",
        "force": "default"
      },
      {
        "text": "Finite answer ValueSet members require authored displays at the answer use site. A missing value from is on a coded question warns rather than failing.",
        "force": "validator-enforced"
      },
      {
        "text": "Inspect emitted ValueSet/CodeSystem identities and actual membership, including mixed/reference forms. Deploy real membership for an opaque reference before relying on it. Report the documented non-id-tail canonical fallback instead of assuming its identity or dropdown is correct.",
        "force": "invariant",
        "test": "verifyLoop:native-outcome-verification"
      }
    ],
  },
  {
    id: "verify-loop",
    applicability: "All CRL authoring",
    category: "process",
    rule: "Verify with the MCP tools in order: validate_crl(path) clean → validate_cel(path) clean → run_decision(path) with every case's `result is` passing. For case lists validate the complete regression inventory and require default.json and selected.json together. A single list file is an error. For legacy policies MV files check MV and regression files check both sets. Use crl-run-regression for the complete engineering check across all cases. validate_cel and run_decision need FILES under a project root (a package.json) — they do not accept inline code. For a COMPOUND-GUARD branch, cite the run_decision `conditionTrace` (the per-operand truth-table) as the audit surface, and demonstrate that each conjunct is load-bearing; the DROP-ONE battery (see cel-cases) is recommended, and equivalent proof is acceptable. A satisfying case alone is insufficient.",
    ref: "verifyLoop",
    clauses: [
      {
        "text": "CRE/MV preview evaluates explicit Condition and Observation RecordSet retrieves against the emitted CEL patient resources, matching resource type and exact system/code. Unary Condition active and verified filters compose on the same records; Observation verified accepts final, amended and corrected. An explicit existence test returns false for an empty resulting set and true for a matching record even when its Boolean value is false. This answers existence within the authored set, not a selected answer value or a broader clinical negative; preserve the required scope/completeness assumption. These preview checks do not replace independent native execution.",
        "force": "default"
      },
      {
        "text": "This RecordSet preview supports unprojected coded retrieves and a local collection with one unprojected source representation of the same declared type. Reached unsupported operations, temporal/multi-operand status filters, selections/projections, ambiguous owners, cycles, multiple source representations, and locally coded or Boolean-annotated narrative RecordSet filters produce an evaluation error, not false. Unused unsupported collections do not fail an otherwise supported path. Treat these as bounded runtime limitations; retain the faithful authored criteria and record any unverified cases rather than weakening the model to make preview pass.",
        "force": "default"
      },
      {
        "text": "Validate CRL and CEL, compare supported CRE predictions with independent native activity/pause expectations, and record unsupported or unexecuted cases as unverified. Establish that each distinct criterion is consequential and relevant unknown behavior is correct; equivalent proof methods are acceptable.",
        "force": "invariant",
        "test": "verifyLoop:native-outcome-verification"
      },
      {
        "text": "Prefer file-based CRL validation to supply project context. For compound guards, the conditionTrace and a drop-one battery are a recommended way to demonstrate that each conjunct matters.",
        "force": "default"
      },
      {
        "text": "The validate_cel and run_decision MCP tools require a file path under a project root and reject inline code. This restriction does not apply to validate_crl, which also accepts inline CRL.",
        "force": "validator-enforced"
      },
      {
        "text": "Check the executed path as well as the disposition; a matching activity name alone can hide a wrong fall-through or delegation route.",
        "force": "invariant",
        "test": "verifyLoop:assert-path"
      }
    ],
  },
  {
    id: "emitted-trees-are-ours",
    applicability: "All CRL authoring",
    category: "process",
    rule: "Emitted trees are producer-owned. After complete preflight, CRL replaces src/cql and src/fhir, standalone CQL replaces src/cql, CEL replaces tests/data/fhir, and normal native results replace tests/results. Every old or custom file in those generated directories is removed; keep authored files elsewhere and use Git for recovery. Explicit failed-case retry retains verified successful outputs and retries the rest. Linked output boundaries are refused; links within a removed tree are never followed. Failed validation leaves prior output intact; a filesystem failure after replacement begins can leave partial output and is reported. CEL and native results write case manifests with paths and hashes. Re-hashing listed files proves integrity, not completeness: compare the complete path set too. Consume returned paths and manifests.",
    ref: "verifyLoop",
    clauses: [
      {
        "text": "Keep authored files outside producer-owned data/results trees. Compare the complete expected path/resource set with returned manifests as well as file hashes; inspect replacement, explicit-retry retention, symlink and removal diagnostics. Integrity of listed files alone does not prove completeness or absence of stale output.",
        "force": "invariant",
        "test": "verifyLoop:artifact-integrity"
      }
    ],
  },
  {
    id: "fhir-packaging",
    applicability: "Distributing existing FHIR definitions as an NPM package",
    category: "process",
    rule: "For a definitions-only FHIR collection Bundle, call emit_crl_bundle with an absolute CRL path, or SDK emitCrlBundle(path). It emits the dependency closure and embeds local CQL in Library.content.data without writing files or adding patient data or a static Questionnaire. Inspect success and diagnostics; emission errors, unresolved references, filename collisions and missing CQL refuse the Bundle. External dependencies such as hl7.fhir.uv.cql.FHIRHelpers still need runtime resolution. This is not native execution or FHIR/profile validation. After emitting and verifying definitions, call package_fhir with an absolute projectRoot, or crl-package-fhir --project <path>. This packages existing src/fhir; it does not emit, publish, or run $apply. Configure package.json name (the policy ID), exact SemVer version, author, description and crl.canonicalBase, plus a separate dotted root packageId (at most 64 characters) and exact crl.fhirDependencies for external FHIR packages. packageId/--package-id overrides the root package ID. Existing crl.packageId is accepted only when the root field is absent; a present invalid root value is rejected. The R4 core dependency is 4.0.1. An optional license must be a single FHIR R4 SPDX code; no license is invented. The default output/package.tgz contains package/package.json, an ImplementationGuide resource inventory, a v2 .index.json and the canonical definitions. Existing resource identities and versions are preserved. Local Library attachments within src are embedded only in the archive copy; source files are unchanged. Only the chosen archive is replaced. Optional outputFile/--out selects its destination outside src. Patient examples and MV/regression data are refused under src/fhir. Duplicate identities, unsafe paths and invalid metadata are errors. Identical inputs produce identical archive bytes. Known CPG, CRMI, SDC, CQL and terminology dependencies are checked, but packaging does not resolve transitive dependencies or prove FHIR/profile/CQL executable validity. Inspect the archive's package/.index.json and ImplementationGuide inventory and independently validate content for its intended use. A separate CRMI asset-collection manifest Library is not required merely to create an NPM package; this tool does not implement a server $package operation.",
    ref: "docs/fhir-npm-packaging.md; fhir-package/index.test.ts",
    clauses: [
      { text: "Provide valid package metadata and keep patient/case data outside src/fhir; the packager refuses invalid metadata, duplicate identities and unsafe paths.", force: "validator-enforced" },
      { text: "Verify emitted definitions before packaging and independently validate the resulting package for its intended consumer; packaging success is not executable or clinical validation.", force: "default" },
    ],
  },
  {
    id: "native-apply-session",
    applicability: "Applications submitting successive native QuestionnaireResponse edits",
    category: "process",
    rule: "Use @smile-digital-health/crl/session applySession or crl-apply-session for one stateless clinical native R4 $r5.apply request. The process-default pool starts with one reusable JVM; independent jobs may run concurrently on a configured pool. Each evaluation has fresh repositories, settings, clinical state and terminology expansion caches. Compiled definitions may be reused only for identical current definition content; embedded definition edits invalidate that retained generation. Evaluated clinical results are never reused, and external library-content URLs use fresh compilation. Keep a single crl-apply-session --serve process for repeated CLI steps: send one NDJSON object per line with request and out path fields, and read one structured result per line. Independent CLI processes cannot share a JVM. End stdin to close the CLI. createNativeWorkerPool({workerLimit,maxHeapMb}) queues complete independent sessions through runJob(async ({signal}) => ...); await each applySession step in that callback so one owner holds the serial session. Use a unique output directory for every step. setWorkerLimit(n) adjusts that same pool from outside its jobs; decreases await removed owners at job boundaries. status() reports actual PIDs, jobs and heap reservations. shutdown() closes that pool; shutdownNativeRuntime() retires all native workers and releases their reservations but permits later calls. Never await resizing, recursive same-pool runJob or shutdown from within its own job. CLI --serve --workers N runs independent controls concurrently; {workers:N} adjusts that process, and responses remain in input order. Pipeline independent controls; dependent steps must wait for and consume prior successful results. A failed call is not replayed; timeout, cancellation or native failure during execution retires the worker so a later call starts cleanly. Unconfirmed cleanup requires restarting the tool. Supply schemaVersion 1, request/case/step IDs, PlanDefinition ID, subject, immutable repository JSON and explicit current request-data JSON; the CLI accepts JSON file paths instead. Include the matching returned Questionnaire with a submitted response. buildSessionResponse requires the exact response SHA256, authored time and mode: full reasserts supplied contents; edits-only submits explicit edits and ancestors, omitting untouched answers. Echoing a source-populated request in full mode creates a new local assertion; a date-only source overlapping its authored instant can correctly fail publication selection. Use edits-only with retained successful caller data when changing only a later question. Set native value[x] answers; clear retains an item without its answer. False is a value. No date coercion or timestamp inference occurs. Edits-only under repeating groups or answer children is refused; full mode preserves supplied hierarchy but does not establish persistence identity. The caller owns resource replacement, retained extracted state and acceptance of successful results; no hidden state or universal merge rule exists. Error/fatal native outcomes, invalid inputs, process failures, timeout, cancellation, output limits or unconfirmed cleanup fail the request. Raw input/output artifacts, hashes and runtime identity remain available. A returned Questionnaire or ok:true alone does not prove a clinical disposition; inspect expected actions and answers. Use JRE17+ and the pinned engine. See packages/crl/docs/apply-session.md for the exact API and limits. Native engine question structure is consumed as returned, not repaired by this adapter.",
    ref: "packages/crl/docs/apply-session.md; results/tests/sessionResponse.test.ts; results/tests/session.test.ts; results/tests/nativeWorker.test.ts; results/tests/nativeWorker.native.test.ts; results/tests/sessionCli.test.ts",
    clauses: [
      { text: "Choose full or edits-only explicitly and distinguish omission from clear; retain prior successful caller state on failure.", force: "default" },
      { text: "Verify native actions, answers and errors independently from adapter success; repeated-resource reconciliation remains caller-owned.", force: "default" },
    ],
  },
  {
    id: "produce-results",
    applicability: "All CRL authoring",
    category: "process",
    rule: "The runtime generates questionnaires with $questionnaire-package and $next-question for managed DTR or direct `$apply` for legacy runs. No Questionnaire appears in the CRL definition emit. After validation and CRE checks, use the native command for the policy layout. For case lists use full native regression. Only for a legacy suite without a regression manifest at the destination, call `emit_results(celPath, crlPath, useCase)` (useCase selects result-driver behavior). The following MCP settings apply to emit_results. Enable `crl.enableResults` in VS Code User settings and restart the MCP client. An absent setting preserves an existing opt-in; explicit false removes it. A JRE 17+ and the CRL-maintained complete CLI engine " + ENGINE_JAR_SOURCE.buildId + " are required. The tool gives the download command when missing, discovers <home>/" + ENGINE_JAR_SOURCE.cacheRelativePath + ", and verifies the pinned hash; normal use needs no manual hashing, extraction, or classpath. The original Maven jar is not the corrected default. `jarPath` and `jarSha256` are overrides. Legacy emit_results selects the complete MV suite. Its schema-1 manifest is tests/results/questionnaire-manifest-mv.json; celLibrary labels the selected set and each entry retains sourceFile and caseId. Read every case state: generated / no-questionnaire / populate-degraded / failed / timeout / not-run. The unsuccessful-case count includes degradation and not-run while preserving their distinct states. A clean no-questionnaire result must be compared with the particular case expectations; inputs elsewhere in the definition closure do not prove this route should have a form. Normal runs replace the complete generated results directory, including old manifests, after source/runtime preflight. Custom files there are deleted; Git owns recovery. An absent file alone is not evidence that the policy asked nothing. generated means a Questionnaire was returned, not that the intended activity or pause was verified; compare those outcomes against each case oracle. Written MV pairs have stable per-case identities and omit QuestionnaireResponse.authored to avoid run-time churn. They are MV review artifacts; do not resubmit these normalized files unchanged as interactive responses. The results tree is producer-owned; use returned paths/manifests and keep hand-authored Q/QR elsewhere. Set caseTimeoutMs (CLI --case-timeout-ms) to increase the per-case deadline; default 600000 milliseconds. Native runs own their subprocesses and allow one active producer per server. Set workerLimit (CLI --workers N) to run independent cases concurrently on reusable JVMs; an omitted limit retains the process-default limit, initially1. Workers take the next queued case, with fresh clinical state per evaluation and no automatic failed-case replay. The raised default limit persists until changed or the process exits. setNativeWorkerLimit(n) adjusts the same process-default pool outside its jobs; other processes cannot control it. Warm JVMs and their heap reservations remain until shrinking, shutdownNativeRuntime or exit. Aggregate admission covers all explicit pools and multi-worker default capacity: the default budget is half effective physical/constrained memory; CRL_NATIVE_HEAP_BUDGET_MB can set an explicit MiB budget within effective memory. The exclusive legacy default limit1 preserves its existing caller-supplied heap cap; explicit pools and additional workers require budget admission. Heap caps do not predict total RSS; select concurrency using real measurements. workerPool metrics report actual workerPids/nativeCalls/peakActiveCases/elapsedMs, not proof of clinical correctness. Manifest entries keep input order and every scheduled case receives a terminal state before scratch cleanup. On Windows they require Windows 10/Server 2016 or later and Windows PowerShell. If cleanup is unconfirmed, inspect the reported processes and restart that server before another native run. Output preserves UTF-8 question and answer text. Use retryFailed: true (CLI --retry-failed) to retain compatible successful results and rerun unsuccessful, changed, or damaged cases. A changed model or runtime, or an older manifest without compatibility fingerprints, requires a full run. Retry replays the original CEL input clock; retained rows are historical results with their original producedAt, while reruns evaluate at the live engine time. generatedAt identifies the current invocation and reused marks retained rows. For a fresh evaluation of all cases, run without retry. For case lists set package.json crl.date to a valid publication date. Native regression uses capability \"publishable\" automatically. Run `crl-run-regression --project <policy> --native --dtr --evidence-root <new-absolute-directory>` for managed DTR on the entire inventory. Set questionnaireMode to 'dtr' for the corresponding SDK calls, including the pre-run probe. For direct $apply omit --dtr. For managed DTR generation check every Test Case and Case Example against the original returned evidence. Final determinations with a form require QuestionnaireResponse.status completed. Only a verified definitionCanonical handoff may stay in-progress at a terminal. Compare the exact canonicalHandoff target and ordered source action IDs in path with the native dtrDecision, modeled route, manifest case and evaluation. Verify the saved pair with normalizePersistedPair and input.compartmentId. Preserve the actual status. Correct any other unfinished terminal or stop the run. An in-progress response without a decision can be an expected regression pause. A confirmed terminal without a form has no response status. Neither is a Case Example. This uses local review for canonical handoffs and records source and execution hashes in the regression manifest. Published definitions retain their original targets. Check CRE, native.ok, zero clinical failures, native.readiness.ok and requested evidence completeness separately. A no-questionnaire control can succeed outside both lists. Only cases with a verified Questionnaire and QuestionnaireResponse can be listed. Replace tests/results as a whole with the qualified tree including questionnaire-manifest-regression.json. Never merge partial output. In MV, Default opens the saved pair. Continue submits changes for a new outcome. Retry failed native work with --retry-from <manifest> only in the original temporary regression directory. Reused successes need their original evidence. A retry cannot recreate missing evidence. For independent native outcome review, set optional evidenceRoot (CLI --evidence-root) to a new absolute private directory outside the project and output trees. Capture preserves the full raw native Parameters carrier, including Tasks and errors, from the same evaluations; normalized MV Q/QR alone cannot establish activity or pause outcomes. Use the returned evidence index, exact case inventory and input/definition/runtime/file hashes. Capture completeness and clinical success are separate: incomplete, truncated, missing or retained-success evidence is not a complete audit. Retrying compatible successes makes no new evaluations and marks their new capture unavailable; do not rerun a clinical evaluation merely to recover missing historical evidence. Compare native observations with independently authored expectations and caller-owned original source/import provenance. The regression CLI can capture evidence but cannot accept expectedRuntimeContext. For bound regression use inspectNativeRuntime with a fresh challenge and the actual CRL package version in the same SDK process before produceRegressionResults. Verify the successful receipt and challenge. Before dispatch compare its runtimeSha256 with an independently approved value for this installation and environment, such as a retained qualification pin verified against the trusted launcher and installation. Stop on mismatch or a missing pin. Never derive the expected value from the run being checked. Check success, challenge, version and pinned engine against the intended installation. Retain the original receipt separately and pass processInstanceId, fingerprintSha256, runtimeSha256 and executionSha256 from it as expectedRuntimeContext with the same runtime options. Use verifyRegressionResults(policyRoot, {runtimeSha256}) with the independent pre-run pin for the installed results. Check ok and index.runtimeVerified. Without a pin this checks file and input consistency only. For independent runtime binding with legacy MCP, obtain native_runtime_context with a fresh caller nonce before emit_results on the same connected, independently pin-verified MCP process. Validate the probe success, nonce and versioned receipt before dispatch, retain that original receipt separately, and supply its processInstanceId, fingerprintSha256, runtimeSha256 and executionSha256 as expectedRuntimeContext with identical runtime options. Drift or mismatched execution settings refuses the affected dispatch; never use a separate-process SDK probe or copy expected values from the batch index. The installation must remain immutable for the server lifetime; current disk hashes alone do not prove loaded code. This is a trusted local execution boundary, not cryptographic attestation. Historical results without an independently retained trusted context remain verification-unavailable; do not replay them to fill evidence. Shared executable CQL catalog libraries use canonical LF before distribution, loading, embedding, hashing and evaluation, so ordinary Git LF delivery preserves the qualified bytes. Verify exact standalone and consumed Library bytes; text equivalence after execution is not an evidence waiver. The limit per evidence artifact is 64 MiB. Legacy MV evidence defaults to 512 MiB per batch. Native regression defaults to 2048 MiB. Only native regression with a private evidence root accepts an integer from 1 through 4096 via --evidence-batch-mib or SDK evidenceBatchMiB. Native stream limits are unchanged. Do not publish private evidence with policy review files.",
    ref: "verifyLoop",
    clauses: [
      {
        "text": "For case lists use full native regression. For unprotected legacy MV use emit_results after validation and CRE checks, enabling it through crl.enableResults in VS Code User settings and restarting the MCP client, and using the maintained verified engine. Consume returned paths and manifests; use explicit jar overrides only for a deliberate alternate engine. Use caseTimeoutMs for a larger per-case native deadline and retryFailed to retain compatible historical successes. Inspect reused and producedAt; retry is not a fresh evaluation of every case. Changed model/runtime requires a full run. Use regression --retry-from only for the earlier regression scratch manifest. When raw native evidence is required, set optional evidenceRoot for same-call capture. Check its complete flag separately from case success. Retained cases are capture-unavailable; missing historical evidence is not recovered by replay. A complete capture does not establish clinical correctness. For independent runtime binding on an immutable, independently verified installation, retain the prebatch probe receipt. Use same-process SDK inspectNativeRuntime and expectedRuntimeContext for full regression, or same-client native_runtime_context and expectedRuntimeContext with legacy MCP emit_results. Historical results without that independent context remain unavailable. Shared executable catalog bytes are canonical LF before qualification and delivery; never normalize only after evaluating.",
        "force": "default"
      },
      {
        "text": "Inspect every results case state and compare actual activity/path and answer states with independent expectations. Generated means a Questionnaire was returned, not that the expected conclusion or pause was proved. Failed extraction, degradation, timeout or missing output is not evidence of a clinical pause. Keep result files under producer control: use returned paths/manifests rather than manually placing $apply output or hand-authored Q/QR in its generated tree. MV-normalized Q/QR files omit interactive metadata and must not be resubmitted unchanged as session responses.",
        "force": "invariant",
        "test": "verifyLoop:native-outcome-verification"
      }
    ],
  },
  {
    id: "review-flags",
    applicability: "All CRL authoring",
    category: "process",
    rule:
      "When extraction hits a problem you cannot cleanly resolve — a source ambiguity, a source self-contradiction, an " +
      "unsettled modeling fork, or a place your encoding does not match the source — author a REVIEW FLAG rather than " +
      "silently choosing. A flag is NOT `.crl` content: it is a structured STORE RECORD you create with the `create_flag` " +
      "MCP tool, which writes a `<policy>/src/medical-validation/flags/<id>.json` file — a per-flag record inside the tracked " +
      "`medical-validation` entity (so `kelp save medical-validation` captures it), NOT a `- meta is` line. Anchor it at the NARROWEST faithful scope — `concept`, `decision`, or `library` — by passing that node's name. " +
      "For concept flags, create_flag captures an authored `- meta is `@id: stable-concept-id`.` as anchor.entityId. Keep that unique ID when renaming or moving the same concept; tree badges, folded Criterion rollups and flag navigation resolve its current location without rewriting the saved anchor/history. A supplied ID that is absent or duplicated never falls back to a reused name. Older flags without entityId still require a unique library/name match and do not automatically gain rename safety. Empty or repeated target IDs are refused when creating a flag; malformed identity metadata prevents reliable ID resolution. Generated dedup keys use the stable ID when present; explicit supplied keys remain unchanged. After a rename, inspect unresolved flags and their original evidence; do not assign a different concept the old ID merely to move a flag. " +
      "The four tags, by what went wrong: `@customer-confirmable` — an EXTERNAL-stakeholder ambiguity you resolved " +
      "provisionally (carry the reading you took as the `assumption` field); `@internal-inconsistency` — the SOURCE " +
      "contradicts itself (source-vs-source); `@open-fork` — an INTERNAL modeling fork you encoded one way but did not " +
      "settle (`chosen`/`alternatives` fields); `@fidelity-defect` — a known encoding≠source defect, with a REQUIRED " +
      "`direction` = `over-reach|criterion-drop` (over-reach = you ADDED logic the source doesn't support; criterion-drop = " +
      "you OMITTED a source-required criterion). Use a short `title`, a succinct top-level `question`, and the actual source document/section/page and quotation in `sourceReference` and `sourceQuote`. Put supporting interpretation, alternatives and consequences in top-level `description`. Source fields are optional plain text; disclose unavailable source rather than inventing a quotation. Older descriptions remain readable without migration. " +
      "When a Nautilus or other authoring agent implements selected MV flags, deliver a change report linked to their actual flagIds under src/medical-validation/change-summaries/<runId>.json before existing final candidate gates. The same MV flag shows the report; rerun is not a separate flag type. Write for nurses and informaticists: the existing Description states the request; Changes shows Before and After, or Not implemented with the actual reason. These are user-facing information, never hidden in Details. Keep priorState a concise factual description of the prior source, and implementedChange the actual resulting behavior, including any partial implementation or remaining limitation; use notImplementedReason when no change was implemented. The required JSON requestedChange summarizes the selected request; the view omits this redundant row. Preserve human descriptions, selected scope, flag IDs and review history. Initial authoring without prior selected MV flag work does not fabricate a report. Source quotation remains visible; sourceReference, internal Type/Workflow, exact target/flag IDs and prior source revision live in technical Details. User-significant assumptions, alternatives, affected node names and evidence remain visible.  Validate against the SDK flagChangeSummarySchema or flagChangeSummaryJsonSchema (schemaVersion1, including recordedAt as a UTC ISO timestamp with milliseconds). runId is a producer-chosen report filename token (1-128 ASCII letters, digits, underscores or hyphens), not a claimed Nautilus run identifier. beforeCommit is the actual full lowercase 40- or 64-hex Git commit SHA of the inspected prior source, not the eventual delivery commit. Do not invent a baseline, a source quotation, a completed change or evidence. items, flagIds and affectedTargets must be nonempty. Supply exactly one of implementedChange or notImplementedReason per item. evidence may be empty; each supplied entry has a label, a forward-slash artifact-relative src/ or tests/ file path and its actual lowercase 64-hex SHA256. Absolute paths, URLs, traversal, backslashes, controls and tmp-only references are refused. Final delivery SHA stays in post-delivery run evidence. Summaries never mark human flags Fixed or Approved and are not clinical approval. Title is the flag header; Description is the separate explanation. The API accepts `title` (preferred) or legacy `gist`; when both are supplied they must match after trimming. Records keep schema1 `gist` and `description`: no stored-record rename or migration. Verify the persisted record and rendered header/Description after authoring. Description is plain text displayed in MV; `fields.description` is rejected: use the top-level parameter. Description is trimmed at the edges, omitted when blank, and permits newlines, semicolons and backticks. Description does not participate in retry identity; retrying with changed detail returns the actual existing record without overwriting it. Structured question/source fields do participate in generated keys. A matching stored key with different structured content, or structured regeneration of an open legacy concern, returns content-conflict with its existing id and full flag record without overwriting or duplicating it. Read and retain that existing record; create_flag is not an amend operation. Report proposed revisions for its owner to review, and do not resolve an unanswered flag merely to recreate it or file a duplicate with a changed gist. Legacy questions remain usable without structured-field upgrades. An optional issue link belongs in `fields.ref` (e.g. `#207`). " +
      "In Medical Review, Answer Flag resolves the KE question and creates a distinct open MV flag at the same anchor. Its Description retains the structured Question, Source and Supporting context, followed by Answer: for the reviewer; flags without structured fields retain the original Description fallback. Linked answers report when current question content differs from the captured content; this does not change review status. Ignore Flag resolves only the KE question. KE content is read-only in MV; resolved KE questions can be reopened. New MV flags are stored locally without creating tracker issues. All MV flags start Pending fix (`open`), then MV manually marks Fixed and Approved; Pending and Fixed block completion. KE cannot write MV flags to mark them Fixed. Completion messages do not replace the change report when an authoring agent implements selected MV flags. Meaningful changes reset the MV review to Pending; unchanged saves preserve status. Legacy resolved MV flags count as Approved. Extraction flags retain open/resolved. An open extraction flag blocks Medical Validation " +
      "completion. Separately, `@gap-filed` IS still a `.crl` meta tag (NOT a flag) — a durable `- meta is `@gap-filed: …; " +
      "ref <issue>`.` pointer to an already-filed gap, REQUIRED `; ref`; it ships fine and does not gate. The four flag " +
      "tags above belong to extraction (CRL versus narrative fidelity). The validation-phase vocabulary has four general " +
      "MV types: validation-concern (CRL versus customer intent), narrative-defect (the narrative itself is wrong), " +
      "tooling-bug and other, plus reserved Question Edit and Answer CRUD types editable only through the Q/A UI. The stored category identifies KE or MV ownership, not a new user workflow or an API permission or a claim that " +
      "only a human can file a flag. During narrative extraction, use the extraction vocabulary; do not infer " +
      "customer intent from the narrative alone. Preserve existing MV flags and their review history during " +
      "re-extraction, regardless of type. A tool accepting a validation tag does not establish that the caller " +
      "has evidence or authorization to make that judgment. " +
      "Synthetic reporting examples (not executed policy evidence): replace the sample flagIds, beforeCommit, targets, timestamp and filename token with actual inspected values; aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa is an illustrative baseline placeholder, never a real baseline receipt. Each object is a complete schema1 file; write it at the filename matching its runId. The examples omit evidence rather than fabricate it. Implemented example:\n```json\n{\n  \"schemaVersion\": 1,\n  \"runId\": \"activity-review\",\n  \"recordedAt\": \"2026-11-02T12:00:00.000Z\",\n  \"beforeCommit\": \"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\n  \"items\": [\n    {\n      \"flagIds\": [\n        \"mv-activity\"\n      ],\n      \"priorState\": \"Walking and swimming are asked in separate questions.\",\n      \"requestedChange\": \"Ask one question accepting either activity.\",\n      \"implementedChange\": \"One activity question now accepts walking or swimming.\",\n      \"affectedTargets\": [\n        {\n          \"scope\": \"concept\",\n          \"name\": \"Activity\",\n          \"library\": \"Example\",\n          \"label\": \"Activity question\"\n        }\n      ],\n      \"evidence\": []\n    }\n  ]\n}\n```\nNot-implemented example:\n```json\n{\n  \"schemaVersion\": 1,\n  \"runId\": \"activity-review-deferred\",\n  \"recordedAt\": \"2026-11-02T12:00:00.000Z\",\n  \"beforeCommit\": \"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\",\n  \"items\": [\n    {\n      \"flagIds\": [\n        \"mv-activity\"\n      ],\n      \"priorState\": \"Walking and swimming are asked in separate questions.\",\n      \"requestedChange\": \"Ask one question accepting either activity.\",\n      \"notImplementedReason\": \"No change: clarification of the source is still needed.\",\n      \"affectedTargets\": [\n        {\n          \"scope\": \"concept\",\n          \"name\": \"Activity\",\n          \"library\": \"Example\",\n          \"label\": \"Activity question\"\n        }\n      ],\n      \"evidence\": []\n    }\n  ]\n}\n```\nFor evidence, use [{\"label\":\"Delivered source\",\"path\":\"src/crl/policy.crl\",\"sha256\":\"<actual lowercase SHA-256 of delivered file>\"}] only after computing the actual file hash; the placeholder is not schema-valid evidence.",
    why:
      "A silent guess buries a narrative→CRL problem inside a green-looking artifact; a flag surfaces it and prevents " +
      "Medical Validation completion while open — the review signal is the point. Flags live in the `medical-validation/flags/` store " +
      "(not `.crl` source) so an AI re-extraction that rewrites the `.crl` cannot clobber the human review trail.",
    ref: "spec/metadata-model.md (review flags → the `medical-validation/flags/` store); src/flags/flagVocab.ts (the flag vocabulary); the `create_flag`/`set_flag_status` MCP tools.",
    clauses: [
      {
        text:
          "When you cannot cleanly resolve a source/encoding problem during extraction, author a flag (via `create_flag`) " +
          "at the narrowest faithful scope rather than silently choosing. Create a store record with status `open`, " +
          "a short title in `gist`, a separate succinct `question`, actual `sourceReference`/`sourceQuote`, and supporting reasoning and consequences in `description`; an optional tracker issue can be linked with `ref`. (`assumption`/" +
          "`chosen`/`alternatives` are the semantic fields to include when they apply — not required.)",
        force: "default",
      },
      {
        text:
          "`@fidelity-defect` REQUIRES a `direction` = `over-reach|criterion-drop` — `create_flag` rejects a missing " +
          "required field (`reason: missing-field`) rather than writing the record. Separately, the `.crl` meta tag " +
          "`@gap-filed` REQUIRES `; ref <issue>` — omitting it is a `meta-missing-field` validator error on the `.crl`.",
        force: "validator-enforced",
      },
      {
        text:
          "A `@validation-concern` records evidence of a " +
          "CRL-vs-customer-intent concern, distinct from extraction fidelity. Category is not author permission: use session authorization and evidence. Preserve existing `@validation-concern` " +
          "store record on re-extraction (the flag store is deliberately OUTSIDE `.crl` so an AI `.crl` rewrite can't " +
          "touch it).",
        force: "default",
      },
      {
        text:
          "Flags do NOT appear in generated CQL/FHIR — they left `.crl` for the `medical-validation/flags/` store, so nothing renders " +
          "into the compiled artifact. The store is their home; they surface in the Medical Validation cockpit (the flag " +
          "list + the mvComplete gate), not in the generated logic. Scope still matters for the ANCHOR (where the flag " +
          "points + how it's grouped in the cockpit), not for any emit surface.",
        force: "default",
      },
      {
        text:
          "How to WRITE flags — use the `crl` MCP tools; they write the store directly. `create_flag` authors a flag on a " +
          "concept, decision, or library (pass `kind`, `name`, the `tag`, a short `title`, optional plain-text `question`, `sourceReference`, `sourceQuote`, supporting `description`, and required extra `fields` " +
          "like `direction`, and the optional issue link as `fields.ref`); `set_flag_status` flips one flag " +
          '`open`<->`resolved` for extraction by selector. Ordinary MV flags use open, fixed, approved under MV authorization; reserved Q/A flags refuse this API and use only Q/A controls. This KE automation API remains distinct from human MV Answer/Ignore: resolving an extraction flag leaves it KE-owned and creates no MV flag. Pass `tag` as the BARE tag id — `"open-fork"`, `"fidelity-defect"` (the `@` ' +
          'prefix is display-only prose; `tag: "@open-fork"` is an `unknown-tag`). Both REQUIRE a `path` to a `.crl` file ' +
          "in the policy (inline `code` is NOT accepted — a store can't be located without a filesystem path); `create_flag` " +
          "uses it to VALIDATE the anchor target exists AND to locate the store, while `set_flag_status` uses it ONLY to " +
          "locate the store (it does no `.crl` content read). They WRITE the `medical-validation/flags/<id>.json` record (they do NOT " +
          "return `.crl` source for you to apply, and they never edit `.crl` files). `create_flag` is idempotent while open " +
          "(a same-content retry returns the existing record; Description is excluded from generated keys and does not overwrite existing detail on retry; question/source content is checked on matching keys and an open legacy upgrade conflicts instead of silently duplicating; explicit keys remain caller-owned). PRECONDITION: the store is located by walking up to the " +
          'policy\'s `src/` dir, identified by `provenance/` or by both `crl/` and `cel/`; if the tool errors "not inside a discoverable policy", check that layout. ' +
          "Source correspondence is still required for source highlighting and the provenance/promotion workflow, but not to locate this flag store. (`@validation-concern`'s optional " +
          "`kind` triage enum + any occurrence `key` are carried as `fields` by the same tools.)",
        force: "default",
      },
      {
        text:
          "#230 MIGRATION: the flag store moved from the pre-#230 `<policy>/.crl/flags/` location (artifact root, untracked) " +
          "into the `medical-validation/flags/` subfolder of the tracked `medical-validation` entity. Do NOT hand-create or " +
          "hand-edit records at the old `.crl/flags/` path. If a policy STILL has records there (an old checkout / a legacy " +
          "store), BOTH `create_flag` and `set_flag_status` REFUSE with `reason: legacy-flag-store-present` — move those " +
          "`<id>.json` records to `medical-validation/flags/` and DELETE the old `.crl/flags/` dir before authoring (a manual " +
          "migration; the untracked residue also keeps dirtying the worktree, which blocks `kelp lock`).",
        force: "default",
      },
    ],
  },
];

const STAGE_RECOMMENDED_CONCEPT_TYPES = ["Observation"];

const STAGE_RECOMMENDED_ACTIVITY_TYPES = [
  "CPGTaskRequest",
  "CPGServiceRequest",
  "CPGMedicationRequest",
  "CPGProposeDiagnosis",
  "CPGRecordDetectedIssue",
];

const TYPE_ALLOWLIST: TypeAllowlist = {
  conceptTypes: [...conceptTypes],
  conceptValueTypes: [...conceptValueTypes],
  activityTypes: [...activityTypes],
  recommended: {
    conceptTypes: STAGE_RECOMMENDED_CONCEPT_TYPES,
    activityTypes: STAGE_RECOMMENDED_ACTIVITY_TYPES,
  },
  note:
    "conceptTypes / conceptValueTypes / activityTypes are the full grammar-legal " +
    "vocabularies, not a promise that every type works in every declaration. The " +
    "selected-publication contract taught here uses Observation with boolean, " +
    "text (FHIR string), dateTime, CodeableConcept or Quantity values. Patient and ServiceRequest can be source " +
    "representation types under their supported projection contracts; they are " +
    "not substitutes for the concept's Observation type. Other grammar types " +
    "need their own supported emission and execution contract. `recommended` " +
    "lists this kit's current concept and activity guidance.",
};

const EXAMPLES: KitExample[] = [
  { id: "canonical-terminal-source", title: "Local canonical handoff source", language: "crl", valid: true, snippet: CANONICAL_TERMINAL_CRL, note: "Complete synthetic native fixture. Save as policy.crl with cases.cel from canonical-terminal-cases. package.json requires name canonical-local, version 1.0.0 and crl.canonicalBase https://example.org/local-mv. Local calls to Shared reach two distinct routes; the canonical never asserts the parent outcome." },
  { id: "canonical-terminal-cases", title: "Local handoff and paused cases", language: "cel", valid: true, snippet: CANONICAL_TERMINAL_CEL, note: "Complete companion to canonical-terminal-source. Qualified Boolean Observation facts produce one or two local handoffs; missing answers pause. Maintained CRE/native evidence checks caller occurrence identity, not parent execution. Native error refusal is separately tested." },
  { id: "datetime-answer", title: "Date/time answer", language: "crl", valid: true, snippet: DATETIME_ANSWER, note: "Selected Observation dateTime answer. Add to a CRL library with crl.canonicalBase for emission; pair with a has-value predicate when a Boolean guard is needed. Native intake acceptance verifies the actual generated dateTime question, calendar precision, timestamps and clear. Client picker behavior is a separate boundary." },
  { id: "source-field-order", title: "source-field-order", language: "crl", valid: true, snippet: SOURCE_ORDER_EXAMPLE, note: "Exact declaration shared with concept-body-order-independence.test.ts: all concept fields precede the trailing source block. The owning test checks AST ownership and publication preparation, not native execution." },
  { id: "coded-observation-source", title: "Selected coded Observation source", language: "crl", valid: true, snippet: CODED_SOURCE_POLICY, note: "Complete synthetic source-only policy shared with the coded-source emitter and CRE tests. Declare the tested source and result terminology; do not replace it with clinical codes without source justification. Supply package.json name coded-source and crl.canonicalBase https://example.org/coded-source. No local code means no editable question. Interpretation follows final selection; no extra indeterminate modifier is introduced. These source tests do not certify a customer policy or native execution." },
  { id: "quantity-declaration", title: "quantity-declaration", language: "crl", valid: true, snippet: QUANTITY_EXAMPLE_DECLARATION, note: "Exact current Quantity declaration from the owning CEL numeric-literal test. Supply package.json crl.canonicalBase for emission. This example defines a measurement, not a Boolean decision guard." },
  { id: "selected-answer-distinct-domains", title: "Available membership across distinct answer domains", language: "crl", valid: true, snippet: aggregateDomainSource(), note: "Synthetic example shared with publicationUnionDomains.test.ts. Supply package.json crl.canonicalBase. Request and Dose retain distinct finite answer systems and choices; the target terminology spans their union. A foreign-only Request coding remains an error even beside a flagged Dose. Available absence and clear yield false; the check gathers no operand questions. Requires CRL6.4.59 or later. Native evidence and package acceptance are distinct gates." },
  { id: "quantity-percent-upper-bound", title: "Inclusive percentage upper bound", language: "crl", valid: true, snippet: quantityThresholdSource("%", "at most", 55), note: "Synthetic numeric example shared with publicationQuantity.test.ts (evaluator, admission and emission), CRE and questionUnit.native.test.mjs. Supply package.json crl.canonicalBase. Real native session checks below/equal/above, zero, edit, unchanged resubmission, clear and incompatible-unit error. Requires CRL6.4.55 or later; unavailable in6.4.54. No ratio scaling or clinical recommendation." },
  { id: "quantity-ms-lower-bound", title: "Inclusive millisecond lower bound", language: "crl", valid: true, snippet: quantityThresholdSource("ms", "at least", 120), note: "Synthetic numeric example shared with the owning evaluator, CRE and native session checks. Supply package.json crl.canonicalBase. Use ms as the unit code, not the bare word milliseconds; seconds are not converted. Requires CRL6.4.55 or later; unavailable in6.4.54. No clinical recommendation." },
  { id: "quantity-question-unit", title: "Quantity question with an explicit unit", language: "crl", valid: true, snippet: questionUnitSource(), note: "Synthetic BMI threshold example shared with questionUnit.test.ts and questionUnit.native.test.mjs. Supply package.json crl.canonicalBase. Requires CRL6.4.46 or later with the standard profile-unit mapping engine and matching driver; the6.4.45 runtime is unsupported. Fresh number entry uses kg/m2; no clinical eligibility recommendation is intended by the Above/Below labels. No post-processing or engine-specific CRL is needed." },
  { id: "quantity-answer", title: "quantity-answer", language: "cel", valid: true, snippet: QUANTITY_EXAMPLE_FACT, note: "Fact excerpt shared verbatim with numericValueRules.test.ts. Use within a CEL library covering L with a Patient subject and case referencing F. The owning test checks numeric-literal diagnostics; this excerpt does not establish BMI, unit conversion or native execution." },

  {
    id: "terminology-displays", title: "Instantiated terminology with authored displays",
    language: "crl",
    snippet:
      'terminology "Example Choices":\n- system is `http://example.org/CodeSystem/choices`.\n- code is `a` display is `Choice A`.\n- code is `b` display is `Choice B`.',
    valid: true,
    note: "The terminology contains the offered codes. A pure valueset reference instead needs deployment-provided membership; see terminology-forms.",
  },
  {
    id: "local-answer", title: "Local case-feature concept (asserted, in scope)",
    language: "crl",
    snippet:
      "concept \"Documented Nonunion\":\n- shape is Record.\n- shape reduction is most recent.\n- type is Observation.\n- value type is boolean.\n- code is `documented-nonunion`.",
    valid: true,
    note: "A locally attested question: the boolean answer lives in Observation.value; omission is unknown, and an explicit false answer is not absence.",
  },
  {
    id: "decision-alternatives", title: "A policy's ALTERNATIVES are joined in the DECISION layer, not by `defined as`",
    language: "crl",
    snippet:
      "concept \"Failed Drug Therapy\":\n- shape is Record.\n- shape reduction is most recent.\n- type is Observation.\n- value type is boolean.\n- code is `failed-drug`.\nconcept \"Failed Physical Therapy\":\n- shape is Record.\n- shape reduction is most recent.\n- type is Observation.\n- value type is boolean.\n- code is `failed-pt`.\ncriterion \"Failed Conservative Therapy\":\n- when ( \"Failed Drug Therapy\" or \"Failed Physical Therapy\" ).",
    valid: true,
    note: "Drug-therapy failure and physical-therapy failure are DISTINCT events. The named criterion combines their selected Boolean values in decision logic. Publication guards preserve the expression and expose its dependency inputs; no inference concept is invented to name these alternatives.",
  },
  {
    id: "vacuity-trap", title: 'THE VACUITY TRAP — the label supplying "the one fact"',
    language: "crl",
    snippet:
      'concept "Life Threatening Cardiovascular Disease":\n- type is Condition.\n- value type is boolean.\n- code is `cv-disease`.\nconcept "Sleep Apnea":\n- type is Condition.\n- value type is boolean.\n- code is `sleep-apnea`.\nconcept "Uncontrolled Diabetes Mellitus":\n- type is Condition.\n- value type is boolean.\n- code is `uncontrolled-dm`.\nconcept "Severe Musculoskeletal Problem":\n- type is Condition.\n- value type is boolean.\n- code is `msk-problem`.\nconcept "Substantial Co Morbidity":\n- value type is boolean.\n- defined as ( "Life Threatening Cardiovascular Disease" sem-or "Sleep Apnea" sem-or "Uncontrolled Diabetes Mellitus" sem-or "Severe Musculoskeletal Problem" ).',
    valid: false,
    note: "Legacy counterexample, not current authoring: naming cardiovascular disease, sleep apnea, diabetes and a musculoskeletal problem as one co-morbidity does not make them one event. They are independently occurring criteria. Repair both the operands and the composition according to the narrative. For submitter/reviewer-attested Boolean answers, use shape is Record, type is Observation, value type is boolean, code is and shape reduction is most recent. Condition has no Boolean answer value slot. For chart-derived Condition evidence, report the outstanding Condition source projection/merge capability gap; do not substitute local attestation. Combine selected Boolean answers in a library-local criterion, as in policy-alternatives. That repair does not provide an imported or CEL-assertable composite concept; report the outstanding concept-composition capability if either is needed. Parser or validator acceptance of old syntax does not establish correct source modeling or current authoring.",
  },
  {
    id: "menu-less-guard", title: "DON'T: a guard on a single menu-less action",
    language: "crl",
    snippet: 'decision "D":\n- when "A" then:\n  - recommend activity "X" unless "C".\n  end.',
    valid: false,
    expectRule: "guard-on-single-action",
    note: "Gate the whole branch with when. Per-action guards over selected publications are unsupported; do not repair this by switching to a legacy Scalar concept.",
  },
  {
    id: "any-when", title: "DON'T: `any:` over when-branches",
    language: "crl",
    snippet:
      'decision "D":\nany:\n- when "A" then recommend activity "X".\n- when "B" then recommend activity "Y".',
    valid: false,
    expectRule: "any-over-branches",
    note: "any: selects among actions, not when branches. Use ordered first: branches for source-required precedence or an explicitly selected interview sequence, or a Boolean OR guard for settlement from either known alternative. They differ on unknown input: an earlier unknown ordered guard pauses even if a later branch could qualify. Declare that behavior and preserve source eligibility; ordering is not an additional clinical requirement.",
  },
  {
    id: "compound-guard", title: "Compound branch guard — distinct criteria as `when ( A and B )` (#224)",
    language: "crl",
    snippet:
      'decision "Coverage":\nfirst:\n- when ( "Has Qualifying Diagnosis" and "Failed Conservative Therapy" ) then recommend activity "certify.Approve".\n- otherwise then recommend activity "not-certify.Deny".',
    valid: true,
    note: "Distinct criteria conjoined in decision logic. For selected publications, the emitter keeps the whole applicability expression and its dependency input[]. This is an excerpt: supply the referenced concepts/criteria and activity in the containing library. Mixed and/or must be parenthesized.",
  },
  {
    id: "criterion-reuse", title: "`criterion` — a named, reusable branch guard (#224)",
    language: "crl",
    snippet: REUSED_CONDITION_SNIPPET,
    valid: true,
    note: "Fictional source: every in-scope request is single or combined. Resolve that request type first; then either finding qualifies, and only combined requests need documentation. Qualifying Evidence is reused twice. The four inputs are selected Boolean Record/Observation concepts, not presence tests; missing is unknown. Complete declarations and engineering cases are in reused-condition-reference. Other or overlapping request categories need their own source-faithful model. Neither this excerpt nor its CRE checks certify native question visibility.",
  },
  {
    id: "open-fork-flag", title:
      "Review flag: an @open-fork on the concept it concerns (via create_flag — short title, detail in Description)",
    language: "text",
    snippet:
      'create_flag(\n  path: "<policy>/src/crl/coverage-policy.crl",\n  kind: "concept", name: "BMI Threshold",\n  tag: "open-fork",\n  title: "Eligibility threshold",\n  question: "Should BMI 35 plus a comorbidity also qualify?",\n  sourceReference: "Fictional policy, eligibility section",\n  sourceQuote: "BMI at least 40, or at least 35 with a listed comorbidity.",\n  description: "Encoded BMI-40-only provisionally. The alternate reading would include BMI 35 with a comorbidity; please confirm the intended eligibility.",\n  fields: { chosen: "bmi-40-only", alternatives: "bmi-35-plus-comorbidity", ref: "#207" }\n)\n→ writes <policy>/src/medical-validation/flags/<id>.json  (status defaults to open)',
    valid: true,
    note: "The flag is a STORE record, not a `.crl` line: a short gist + detailed `description` + `chosen`/`alternatives` (semantic, optional) + an optional issue `ref`. `create_flag` writes `medical-validation/flags/<id>.json`; it does NOT touch the `.crl`. An open flag blocks Medical Validation completion.",
  },
  {
    id: "fidelity-defect-flag", title: "Review flag: an @fidelity-defect on a DECISION (required `direction` field)",
    language: "text",
    snippet:
      'create_flag(\n  path: "<policy>/src/crl/coverage-decision.crl",\n  kind: "decision", name: "Coverage Decision",\n  tag: "fidelity-defect",\n  title: "Remove the added location restriction",\n  question: "Should the location restriction be removed?",\n  sourceReference: "Fictional policy, findings section",\n  sourceQuote: "A qualifying finding is required.",\n  description: "The encoding additionally requires an axillary finding; the supplied source does not restrict the location.",\n  fields: { direction: "over-reach", ref: "#207" }\n)',
    valid: true,
    note: 'Anchor at the narrowest faithful scope — here `kind: "decision"`. `@fidelity-defect` REQUIRES a `direction` = over-reach|criterion-drop; omitting it → `create_flag` returns `reason: missing-field` and writes nothing.',
  },
  {
    id: "gap-filed", title:
      "@gap-filed is NOT a flag — it stays a `.crl` meta tag (required `; ref`), ships fine, does not gate",
    language: "crl",
    snippet:
      "concept \"Renal Function\":\n- shape is Record.\n- shape reduction is most recent.\n- type is Observation.\n- value type is boolean.\n- meta is `@gap-filed: eGFR unit normalization not yet expressible; ref #180`.\n- code is `renal-function`.",
    valid: true,
    note: "A durable pointer to already-tracked work — a REAL `.crl` meta tag (unlike flags, which left `.crl`), REQUIRED `; ref`, does not block mvComplete. Contrast with a review flag (a `medical-validation/flags/` store record authored via create_flag, blocks while open).",
  },
  {
    id: "library-flag", title:
      "Review flag at LIBRARY scope: an @internal-inconsistency spanning the whole policy (via create_flag)",
    language: "text",
    snippet:
      'create_flag(\n  path: "<policy>/src/crl/policy.crl",\n  kind: "library", name: "Coverage Policy",\n  tag: "internal-inconsistency",\n  title: "Clarify conflicting imaging requirements",\n  question: "Is prior imaging required or excluded?",\n  sourceReference: "Fictional policy, eligibility and exclusions",\n  sourceQuote: "Eligibility: prior imaging is required. Exclusions: prior imaging excludes eligibility.",\n  description: "These two source statements conflict. Please confirm which applies before the model is finalized.",\n  fields: { ref: "#207" }\n)',
    valid: true,
    note: 'Use `kind: "library"` (name = the library name) for a contradiction that isn\'t about one concept or decision. `@internal-inconsistency` = the SOURCE contradicts itself. The flag anchors to the library; nothing is written into the `.crl`.',
  },
];

/** The common verify-loop note; conditional determination guidance follows. */
const VERIFY_LOOP_NOTE_BASE =
  "The runtime generates questionnaires. For case lists use full native regression with --native --dtr for managed authoring or --native for direct $apply. Use emit_results only for legacy MV without an installed regression manifest. Never hand-author engine output. For definition/data emission use emit-output-root: omitted output arguments write under the project root, and explicit arguments replace that root. " +
  "For those legacy policies after this loop is clean, `emit_results` produces the Questionnaire/QuestionnaireResponse a medical reviewer " +
  "reads (see the `produce-results` rule): it needs an enabled MCP tool and a verified engine, and it " +
  "REPLACES the generated `tests/results/` directory on normal runs — do not hand-author artifacts there. " +
  "validate_cel and run_decision require FILES under a project root (a package.json); they do not accept inline code. In a content project's artifact-package layout, author <artifact>.crl and <artifact>.cel under the artifact's package and pass absolute paths. " +
  "PROJECT CONFIG — the project's `package.json` MUST declare `crl.canonicalBase` (e.g. `\"crl\": { \"canonicalBase\": \"http://example.org/crl/<project>\" }`): the analytical local CodeSystem url is `<canonicalBase>/CodeSystem/<domain>-local`; owned answer vocabularies have separate logical-owner CodeSystem identities, so emit fails with `missing-canonical-url-base` without it (no urn fallback). Projects that emit FHIR already require it; `emit_cql` for local-`code is` content likewise needs a `path` (not inline `code`) so it can read the base from the nearest package.json. " +
  "PROVENANCE / PROMOTION (beyond the run_decision proof): canonicalize the source, inspect excluded/dropped-text warnings against the original, and resolve meaningful omissions before attributing its anchor. Successful canonicalization and matching hashes do not prove the anchor includes every source criterion. Generate the scaffold with `generate_provenance` " +
  'clusterBy:"disposition-path" — it clusters per grounded RUN PATH (decision-node refs only). Correspondence requires frozen, uniquely identified cases, successful rendering and grounded execution paths. Reached unknown conditions contribute pause endpoints; produced actions contribute action endpoints. A partial path with both retains both and is labeled Awaiting input. A pause expectation alone is not execution evidence: no-output runs without a reached unknown, unresolved entered decisions, evaluation errors and discarded unknown evidence remain unchecked. Check generation diagnostics and FINAL validate_provenance results; generation success alone is insufficient. The check compares actual CRE paths with cockpit lighting and detects missing or extra rows, including on pause paths. It neither proves native equivalence nor completes source attribution. Keep useful pause tests; never invent a disposition to clear a diagnostic. ' +
  'The default clusterBy:"decision" is the per-decision concept-attribution VIEW (it cites ' +
  "concept refs that fan out / over-light the gate) — inspect with it, do NOT promote with it. " +
  "DERIVEDFROM PORTABILITY (#250): the anchorSource.derivedFrom back-pointer must be CARRIER-RELATIVE + POSIX — " +
  "relative to the directory of the file that carries it, `/` only, a leading `../` is legal. canonicalize_source and the " +
  "CLI crl-generate-provenance write the carrier file and are conformant; a DESTINATION-LESS generate_provenance (the MCP " +
  "path that returns the artifact inline, its derivedFrom relative to the producer-assumed carrier dir) must be NORMALIZED " +
  "if you save it to a different " +
  "directory. The gate otherwise bites LEGACY + hand-edited records. validate_provenance emits `derived-from-*` findings " +
  "as errors under the enforced contract; when one fires, do NOT " +
  "hand-edit the path — run normalize_provenance (CLI crl-normalize-provenance) to rewrite it carrier-relative + stamp " +
  "the 1.1 marker, oracle-verified. It writes each VERIFIED record and leaves each WORKLISTED record byte-untouched " +
  "(per-record — a run can rewrite the artifact yet worklist its sidecar). Exit 0 = every record normalized; exit 2 = " +
  "residue remains (a dead upstream path → re-run with --search-root <dir>; a hash mismatch / cross-drive source / " +
  "marker-tell disagreement → adjudicate). ALWAYS re-run validate_provenance after — normalize checks each record's own " +
  "source trail, but the artifact↔sidecar oracle cross-check runs only in validate. normalize processes one artifact (+ " +
  "its discovered sidecar), or one standalone sidecar, per invocation; corpus enumeration is external. " +
  "PROOF STATUS IS ORTHOGONAL TO FAITHFULNESS (§4): faithfulness decides the model, provability decides whether run_decision can prove it yet. Encode the FAITHFUL model, test its actual supported paths, and record a proof gap only where execution is unsupported — never substitute a less-faithful provable model, and never assert a composite to fake green (K4). Read artifact proof from `verification` and `verificationLegend`; scope in/out describes this introductory kit's coverage, not a language legality check or an execution verdict. Validate and execute forms outside the worked examples rather than assuming all predicates are deferred. " +
  "DURABLE proof-methodology (independent of which constructs are evaluated): ASSERT THE PATH, not just the disposition. an activity `result is` checks disposition MEMBERSHIP only — two paths ending in the same disposition (a sub-decision's `otherwise` Deny and a parent's `otherwise` Deny) are indistinguishable, so a case short-circuiting to the WRONG `otherwise` still 'passes'. Fall-through / chained proof cases must assert the path via the run trace (`viaWhen` / nodeId) or use DISTINCT disposition activities per path.";

/** The conditional authorization/coverage paragraph in the verify-loop note (the coverage cardinality invariant). */
const VERIFY_LOOP_NOTE_PRIOR_AUTH =
  " MUTUAL-EXCLUSIVITY SPANS ALL EMISSION PATHS (coverage / PA — the consumer of this invariant). The 'exactly one determination on completion, none during a needed-unknown pause' invariant is evaluated over EVERY emission path — the DELEGATED CLOSURE (parent + any chained `use decision` sub together) AND `all:`/`any:` sibling FAN-OUT — not in-tree branches or delegation alone: a branch that both delegates and `recommend`s, or two determinations placed under one `all:`, each emit two determinations an in-tree-only check misses. Note BOTH `first:` and `all:` are legal branch qualifiers (validator: `first:` or `all:` over when-branches; `any:` is over ACTIONS only) — a determination authored `all:` fans out multiple outcomes and so HITS this invariant; author a determination's precedence with `first:` + `otherwise` so exactly one fires on completion and none during a needed-unknown pause.";

const SOURCE_ONLY_PAUSE =
  "A source-only DTR regression control can pause without a form or decision when the subject and emitted plan match. Require every root guard in order, each with one matching asked-unknown applicability result and no direct question input. The only partial result allowed is the first guard of a sole unguarded first: group with a simple source reference and its complementary otherwise. That guard must meet the same checks.";

const VERIFY_LOOP_BASE: Omit<VerifyLoop, "note" | "methodologyRequirements"> = {
  steps: [
    "validate_crl(path) — clean (no errors)",
    "validate_cel(path) — clean (no errors)",
    "run_decision(path) — every supported case's activity or pause `result is` passes as a CRE prediction; unsupported evaluation is not acceptance",
    "Native acceptance — emit CRL and CEL, execute the emitted artifacts with each case's data through managed DTR or legacy $apply, and check engine errors, activity identity/path and Q/QR answer states against independently specified expectations. An answerable pause needs a named unanswered question and no activity. " + SOURCE_ONLY_PAUSE + " Exclude execution errors and never count an empty group alone. Keep this control out of review lists. Record unexecuted cases as unverified.",
  ],
  proves:
    "After all steps, the validated decision and its emitted artifacts agree with the independently specified activity or pause expectations for the executed cases. CRE alone establishes only its supported prediction; native execution in the target mode supplies emitted-runtime evidence.",
  doesNotProve:
    "That a concept's `code is` is the clinically correct code, or that the concept-to-intent mapping is right. The CRE checks explicit code membership for supported local and source representations; a local concept without a derivable local code set fails loudly. Some non-local forms still use name-based presence, so a green run does not prove every code was checked. Passing these cases does not establish that the chosen codes match clinical intent. A green run means the wiring is right, NOT that the encoding is clinically complete or correct. " +
    "Age publication requires independent runtime evidence for its pattern-specific recalculation, same-day assertion and unknown-input behavior. A legacy age fixture is not proof of the new publication contract.",
};

/** Methodology requirements retain explicit applicability; all invariant anchors resolve in this one kit. */
const METHODOLOGY_REQUIREMENTS: VerifyLoop["methodologyRequirements"] = [
  {
    "id": "native-outcome-verification",
    "applicability": "All CRL authoring",
    "text": "Manual verification obligation: validate and emit the intended artifact closure, then compare native activity identities from the intended execution mode (managed DTR or legacy $apply), paths and relevant question/answer states with independently specified case expectations. Verify source/terminology ownership, membership, units and input prerequisites relevant to the case. Check known and missing-input cases and evidence that distinct criteria remain consequential; drop-one is one acceptable method, not a mandatory battery. An answerable pause requires an identified unanswered question and no activity, with setup, extraction and evaluation errors excluded. " + SOURCE_ONLY_PAUSE + " Exclude execution errors and never count an empty group alone. Keep this control out of review lists. When execution or a required capability is unavailable, record the affected cases as unverified with the blocking gap and owner/issue; this permits continued authoring but does not discharge runtime acceptance. CRE and successful emission are separate evidence tiers; neither proves native behavior or clinical fidelity."
  },
  {
    "id": "artifact-integrity",
    "applicability": "All CRL authoring",
    "text": "Manual artifact check: keep authored files outside producer-owned trees; inspect tool diagnostics, returned paths and manifests. Compare the complete intended case/resource/path set as well as listed file hashes. Check for identity collisions, omitted resources, stale definitions and pruning/removal failures. Confirm that alternate output roots retain the documented layout. Hash equality alone proves neither completeness nor runtime or clinical correctness."
  },

  {
    id: "assert-path",
    applicability: "All CRL authoring",
    text: "§4-req1 — ASSERT THE PATH, not just the disposition: an activity `result is` checks disposition membership only, so two paths ending in the same disposition (a sub's `otherwise` Deny vs a parent's `otherwise` Deny) are indistinguishable; a fall-through / chained proof case must assert the path via the run trace (`viaWhen`/nodeId) or use DISTINCT disposition activities per path.",
  },
  {
    id: "patient-age-projection",
    applicability: "All CRL authoring",
    text: "Patient age Record publication: validate the supported comparator/unit, explicit shape reduction and answer representation. Verify birthday recalculation, same-day overrides, missing-input repair and method-preserving extraction through native $apply. CRE is a separate prediction. See patient-age-projection for the pattern-owned contract.",
  },
  {
    id: "mutual-exclusivity-spans-closure",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    text: "§4-req2 — the coverage 'exactly one determination on completion, none during a needed-unknown pause' invariant is checked over ALL emission paths (the DELEGATED CLOSURE — parent + any chained `use decision` sub together — AND `all:`/`any:` sibling FAN-OUT): run_decision over the policy's cases must show no run producing >1 determination, INCLUDING a branch that both delegates and `recommend`s, or two determinations placed under one `all:`. (PA is a consumer of this coverage invariant.)",
  },
  {
    id: "communicated-not-ordered",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    text: "Inspect whether the authored act communicates a coverage conclusion or orders a service, and verify the emitted resource carries that intent. This is a manual policy-fidelity check; configured classification does not impose a request type, and MV remains generic across supported activity profiles.",
  },
  {
    id: "configured-membership",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    text: "Every recommended determination is a CONFIGURED `<category>.<key>` disposition (or a bare single-option `<category>`) from the deployment's `crl.dispositions` set — never an unconfigured/ad-hoc determination (#167). AUTO with a configured, nonempty resolved vocabulary (validator `disposition-not-configured`); a manual per-policy check otherwise.",
  },
  {
    id: "finality-by-mode",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    text: "FINALITY BY MODE: under `standalone` mode every determination leaf must be FINAL (certify/not-certify) — a non-final `pended` (PAS A4) leaf is legitimate ONLY under `embedded` mode. run_decision has no notion of mode/finality, so this is a MANUAL per-policy check UNLESS the project configures a nonempty resolved `crl.dispositions` vocabulary (then the validator enforces it: `disposition-non-final-leaf`).",
  },
];

/**
 * The PA determination MODEL for authorization/coverage determinations (feature: configurable PA leaves) — customer-agnostic:
 * the framework category vocabulary + the `crl.dispositions` config contract. Replaces the retired advisory facets
 * (act-modality / determination-cardinality / outcome-finality), which became concrete rules (see pa-disposition-set,
 * configure-dispositions, disposition-mode). NOT a deployment's option labels — only the spec-anchored framework.
 */
const DISPOSITION_MODEL: DispositionModel = {
  activityNamePattern:
    '"<category>.<key>" — a plain local `activity` (the KEY elides for a single-option category)',
  localActivityRequired: true,
  categories: DISPOSITION_CATEGORIES.map((c) => ({
    name: c.name,
    reviewActionCode: c.reviewActionCode,
    finality: c.finality,
    meaning: c.meaning,
  })),
  config: {
    location: "the content project's package.json, under `crl.dispositions`",
    shape:
      "{ version, mode: standalone|embedded, options: { <category>: { <key>: { label, code? } } } }",
    modes: {
      standalone:
        "our decision IS the whole adjudication; determination leaves must be FINAL (certify/not-certify)",
      embedded:
        "our decision feeds a larger adjudication; a non-final (pended) leaf is legitimate; ONE determination on completion, none during a needed-unknown pause",
    },
    closedSet:
      "configured `options` must resolve to a nonempty vocabulary for CLOSED-set enforcement; `options: {}` warns empty-vocabulary and does not enforce. Resolve config diagnostics before relying on these checks. Unconfigured projects do not enable enforcement",
    optionCode:
      "an option's `code` is a PAS review-decision-reason code in full-PAS (Approve/Deny) intent, or the larger system's own code in embedded (Met/Unmet) intent",
  },
};

/**
 * The judge-lens rubric — TWO families, each carrying the source-fidelity weighting the uniform severity omits.
 * (1) `waivers` — one rule per provenance WAIVER kind (validators.ts `WAIVER_KINDS`): `validate_provenance`
 *     (FINAL mode) surfaces every escape hatch that suppresses a finding as a UNIFORM manual-review; this rubric
 *     carries the earned-ness weighting (axis, earned-vs-rubber-stamped guidance, checkpoints).
 * (2) `composition` — the decision-composition / chaining source-fidelity checks (§2/§3) with no mechanical home:
 *     the invented-determination-boundary / hollowed-criteria / dropped-or-added-criterion checks that a rule's
 *     `invariant` clause anchors its `test` to via `judgeLens.composition:<check>`.
 */
const JUDGE_LENS: JudgeLens = {
  summary:
    "Two judge-lens families carry the source-fidelity weighting the uniform severity deliberately omits. " +
    "(1) `waivers` — in FINAL mode validate_provenance surfaces every WAIVER (an escape hatch that suppresses a " +
    "finding) as a uniform manual-review; for each, rank scrutiny by its `weightedBy` axis, judge earned-ness " +
    "with `guidance`, and walk the `checkpoints` (the message names the loci — cluster, blast radius, span " +
    "preview, dispositionClass). (2) `composition` — the decision-composition / chaining source-fidelity checks " +
    "(§2/§3) that have NO mechanical (validator) home: whether a `use decision` chain, a `defined as` composite, " +
    "or a refactor INVENTS / HOLLOWS / DROPS a determination boundary or criterion vs the source. A rule's " +
    "invariant clause with a source-fidelity force points its `test` at a composition check via " +
    "`judgeLens.composition:<check>`. A FAITHFUL human refactor STANDS; an unfaithful one is flagged even if deliberate.",
  composition: [
    {
      check: "invented-determination-boundary",
      weightedBy:
        "whether the use preserves a source-delegated determination, genuinely shared determination, or repeated internal continuation.",
      guidance:
        "A use decision is faithful for source-delegation OR a genuinely shared determination, and can also factor a behavior-preserving internal action-bearing continuation. An internal helper need not yield its own separate clinical determination. Reuse alone does not establish shared clinical identity: independent policies with coincidentally similar criteria may diverge and must not be coupled. Check source meaning, ownership, applicability, order, unknown/error behavior, actions/multiplicity and question scope.",
      checkpoints: ["Is this source-delegated/shared determination, or is the internal continuation genuinely reached from multiple caller paths rather than a single-use wrapper?", "Does factoring preserve the callers and resulting behavior, including unknowns and native questions?", "Is a condition-only reuse better represented as a criterion?", "Would factoring independent lookalike policies create false coupling?"],
    },
    {
      check: "hollowed-criteria",
      weightedBy:
        "Whether separate source criteria remain visible as decision operands with traceable dependencies, rather than being renamed as one clinical fact.",
      guidance:
        "APPLY UNIT ANCHORING FIRST: identify the underlying event or state without using the composite's label. Alternative records of one fact differ from independently occurring criteria. Put distinct criteria in decision expressions or named criteria and preserve their dependencies. Do not use legacy sem composition to evade an unsupported publication producer. A green legacy test is not evidence that the construct belongs in new teaching. Compare source meaning and missing-data behavior, not the number of emitted condition entries; moving logic can change unknown propagation.",
      checkpoints: [
  "Can you identify one underlying event without using the composite's label, or are these distinct independently occurring events?",
  "Are the distinct criteria retained in the applicability expression or a named criterion's transparent define + use-site input[]?",
  "Is first: ordering source-required or explicitly selected by the interview contract? Does it preserve source eligibility and required precedence, with declared missing-input pauses, error behavior and any supplied-evidence settlement requirement?",
  "Does a proposed normalization require a publication capability that has not been implemented?"
],
    },
    {
      check: "dropped-or-added-criterion",
      weightedBy: "presence/absence of each source criterion in the encoding.",
      guidance:
        "The encoding must neither DROP a source criterion (HOLLOW) nor ADD a criterion / boundary the source " +
        "does not state. A FAITHFUL human refactor STANDS; an unfaithful one (invents / hollows / drops) is " +
        "flagged even if deliberate.",
      checkpoints: ["Is every source criterion a visible node/operand (an operand in the applicability expression and dependency `input[]`, a `when` node, a named criterion's transparent define + use-site `input[]`, or a rung-1 representation)?","Is any criterion or determination boundary present that the source does not state?"],
    },
  ],
  waivers: [
    {
      kind: "waiver-authored",
      weightedBy:
        "authoredKind — clinical-assumption / derived-glue (clinical logic with NO source span) = highest scrutiny; " +
        "implementation-artifact / modeling-rationale = routine priority. These labels are prioritization hints, not earned acceptance; every waiver still needs its source-fidelity checks.",
      guidance:
        "An authored item with `supports` suppresses the over-reach of every candidate CRL node in its cluster (the " +
        "BLAST RADIUS named in the message). Earned when the suppressed logic is genuine glue/implementation the source " +
        "implies; suspect when it invents a clinical decision the narrative never states.",
      checkpoints: [
        "Read the blast radius: is each suppressed node really implied by this cluster's source, or invented?",
        "Is the authoredKind honest — is a `clinical-assumption` truly assumption, not a dodged criterion?",
        "Would removing this authored support re-expose a real over-reach the KE should have linked instead?",
      ],
    },
    {
      kind: "waiver-ignored-span",
      weightedBy:
        "MN-keyword / clinical language in the span preview — a ⚠ MN-hard match means the ignored text likely IS a " +
        "coverage criterion (scrutinize hard); plain chrome (page numbers, headers) is routine.",
      guidance:
        "An ignoredRange suppresses an uncovered-span (Missed₂) — the span is deliberately not modeled. Earned for " +
        "true page chrome / boilerplate; a dodged coverage criterion is the failure mode this waiver exists to catch.",
      checkpoints: [
        "Read the span text preview: is it genuinely non-clinical chrome, or a criterion ignored away?",
        "If the message flags MN language, treat the ignore as suspect until proven boilerplate.",
        "Does the `reason` actually justify the omission, or is it a placeholder?",
      ],
    },
    {
      kind: "waiver-intentional-unlink",
      weightedBy:
        "the node's decision relation + the cluster's source context — an intentionally-unlinked decision-sub-node in a " +
        "clinically-loaded cluster is more suspect than one in a clearly out-of-scope branch.",
      guidance:
        "A LEGAL intentionally-unlinked ref (not a must-link-decision item's decision ref — that is the illegal-" +
        "intentional-unlink ERROR) suppresses an over-reach candidate. This is an OVER-REACH escape, NOT a Missed₁ gap. " +
        "Earned when the node truly is out of scope for this policy; suspect when it silences logic the policy needs.",
      checkpoints: [
        "Confirm the omission is deliberate and the node is genuinely out of this policy's decision scope.",
        "Check the cluster's source context — does the narrative actually exclude this node, or is it being dodged?",
      ],
    },
    {
      kind: "waiver-disposition-class",
      weightedBy:
        "dispositionClass — route-elsewhere / presumed-scope / pend assert 'not my decision' (scrutinize, esp. " +
        "presumed-scope on clinical language); no-operational-disposition is routine admin/definition.",
      guidance:
        "A source item tagged non-decision-role + dispositionClass acknowledges a span out of decision scope — the " +
        "laundering route a genuine criterion can take to evade missed-decision / V9 / over-reach. Earned for true " +
        "applicability/admin spans; a presumed-scope on a clinical criterion is the failure mode. If V8 mn-keyword also " +
        "fired on the item, the coverage language strengthens the concern.",
      checkpoints: [
        "Is the span genuinely out-of-decision-scope, or a criterion acknowledged away under a disposition tag?",
        "Be especially suspicious of presumed-scope / route-elsewhere on clinically-loaded text.",
        "If mn-keyword also fired here, reconcile the role before accepting the waiver.",
      ],
    },
  ],
};

const BOUNDARY_ENTRIES: { text: string; applicability: string }[] = [
  {
    text: "New kit authoring uses explicit selected publications. Scalar remains compiler-legal in general legacy paths and is the implicit result of omitting shape; full compiler retirement is unfinished under #320. It is not a recommended kit form. Legacy sem composition, aliases, action guards and general source-collection operations lack complete publication replacements. Report a required missing capability rather than copying old syntax.",
    applicability: "All CRL authoring",
  },
  {
    text: "publication-reference.crl demonstrates finite-code Quantity sources, BMI with explicit validity, a numeric threshold and an uncoded Patient-age projection. It is validated and FHIR-emitted, not a whole-artifact native $apply proof. ServiceRequest projections remain supported but lack a complete served worked example. General count/temporal/collection refinements and arbitrary pipelines require separate implementation evidence.",
    applicability: "All CRL authoring",
  },
  {
    text: "PA Pended (HCR01 A4) is a configured non-final leaf allowed only in embedded mode; standalone requires final leaves. A needed-unknown pause is before any leaf, produces no determination, and never requires adding a pended activity.",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
  },
  {
    text: "the numeric legacy emit MATERIALIZATION cap (an INLINE compound guard's expanded-DNF ARM bound) — owned by the EMITTER as a resource bound and REPORTED by it (`compound-guard-expansion-overflow`); the kit reasons about PROXIMITY qualitatively (see branch-guards over-envelope doctrine) and defers the cap's VALUE to the emitter, never copying it into the kit (drift). (A `criterion` no longer has an expansion cap — post-#236 it is one referenced define, not materialized into the DNF; the old `criterion-expansion-overflow` + criterion-atom bound are retired.)",
    applicability: "All CRL authoring",
  },
  {
    text: "Engine and FHIR round-trip proof beyond the specific checks named by verificationLegend.",
    applicability: "All CRL authoring",
  },
];

/** Worked sources retain their applicability and independent proof limits. */
/**
 * The in-payload legend for `ReferenceArtifact.verification` (a TS docstring never reaches the remote-MCP
 * consumer). The independent tiers are different KINDS of proof, NOT an ordered rank. It states the PROOF axis
 * (is it runtime-proven, and by what?) — ORTHOGONAL to the AUTHORING-SCOPE axis (`boundary` / `conceptLayerModel`
 * `scope`): a `validate-only` artifact can demonstrate a construct that is OUT of scope to AUTHOR in these introductory examples.
 */
const VERIFICATION_LEGEND: VerificationLegendEntry[] = [
  {
    tier: "fhir-emit",
    means:
      "This exact CRL artifact and its declared dependency/configuration context emit successfully in the kit suite with no hard errors. Decision examples must produce case-feature StructureDefinitions; the named terminology dependency must produce its ValueSet.",
    doesNotProve:
      "CQL translation, engine execution, questionnaire population/extraction, clinical correctness, or emission of its CEL companion.",
  },
  {
    tier: "cre-run",
    means:
      "The artifact — a `.crl` + `.cel` PAIR — is executed through the CRE (the engine behind `run_decision`) by the kit's OWN test suite every build (a `.cel`'s tier names the pair it proves). For each supplied case, checks activity membership or the asserted whole-decision pause prediction, according to its CEL result assertion.",
    doesNotProve:
      "Activity assertions prove membership, not exact output, absence of other guarded items, or path identity. Pause assertions prove the CRE prediction, not native `$apply` pausing. Neither proves clinical `code is` correctness, engine retrieval, FHIR emit, or `$apply`. CRE code-membership execution is not a clinical terminology review.",
  },
];

const REFERENCE_ARTIFACTS: ReferenceArtifact[] = ([
  { name: "patient-gender-reference.crl", language: "crl", applicability: "Supplying a coded answer from Patient administrative gender", verification: ["fhir-emit"], purpose: "Explicit gender-to-answer mapping with four-choice local answers and a passive uncertainty check. This exact fixture is used by projection and CRE tests with injected raw FHIR; external Patient JSON and native Q/QR checks are separate from CEL. See patient-gender-projection for timestamp and editing limits.", source: PATIENT_GENDER_CRL },
  { name: "uncertainty-reference.crl", language: "crl", applicability: "Teaching a terminal check over currently supplied four-choice answers", verification: ["cre-run", "fhir-emit"], purpose: "Complete synthetic eligibility slice after request/EIU assessment, not a customer-policy template. G is required; A then B are ordered alternatives. Each otherwise-Met tests the explicitly enumerated G/A/B values, including retained unused B. Missing B is not requested by the check. Four-choice qualification follows the assumed direction; either uncertainty code blocks otherwise-Met. A absent/B supplied still pauses at A under this chosen order. Read with uncertainty-reference.cel and its declared package configuration. Native question visibility, extraction and edit/clear behavior require native verification; the listed tiers prove only CRE predictions and emission.", source: UNCERTAINTY_REFERENCE_CRL },
  { name: "uncertainty-reference.cel", language: "cel", applicability: "Controls for the synthetic uncertainty teaching slice", verification: ["cre-run"], purpose: "Eighteen cases exercise missing prerequisites, both alternatives, both uncertainty directions, retained unused answers, and the ordered A-absent/B-supplied pause. A missing or cleared input has no fact; it is not a negative answer code. This companion predicts CRE activities/pauses, not native question sets or UI retention.", source: UNCERTAINTY_REFERENCE_CEL },
  // REFACTOR:grounded (#322): exact inputs shared with owning and native tests.
  { name: "numeric-intake-reference.crl", language: "crl", applicability: "Authoring numeric intake questions", verification: ["cre-run", "fhir-emit"], purpose: "Synthetic optional counts and rates using selected Quantity presence. Same Review result with blank or populated answers; zero is answered. No numeric threshold or unit conversion.", source: quantityIntakeSource() },
  { name: "numeric-intake-reference.cel", language: "cel", applicability: "Authoring numeric intake questions", verification: ["cre-run"], purpose: "Blank and zero-valued count/day-per-week/hour-per-day examples paired with numeric intake CRL. Unit identities are not compared; no clinical eligibility claim.", source: QUANTITY_INTAKE_CEL },
  { name: "intake-reference.crl", language: "crl", applicability: "Authoring typed intake questions", verification: ["cre-run", "fhir-emit"], purpose: "Synthetic text, Boolean false and explicit has-value guards. Both branches recommend Human Review, including with incomplete answers; no clinical eligibility or submission-timing rule. Use the paired CEL and supplied project requirements. Question reachability is tested independently of outcome equality.", source: INTAKE_CRL },
  { name: "intake-reference.cel", language: "cel", applicability: "Authoring typed intake questions", verification: ["cre-run"], purpose: "Empty and answered engineering examples. Place beside the paired CRL in the served project context, under src/cel/regression for full regression. Exactly one review recommendation is checked; Boolean false remains an answered field. Separate native Q/QR session checks cover change and clear.", source: INTAKE_CEL },
  { name: "selection-reference.crl", language: "crl", applicability: "All CRL authoring", verification: ["cre-run", "fhir-emit"], purpose: "Actual input of the CRE newer-false selection test. A selected Boolean answer preserves false and follows the otherwise branch. Missing presentation is a legal warning with concept-name fallback. Use with selection-reference.cel in a project with crl.canonicalBase = http://example.org/publication. This is CRE and emission evidence, not native $apply execution.", source: SELECTION_REFERENCE_CRL },
  { name: "selection-reference.cel", language: "cel", applicability: "All CRL authoring", verification: ["cre-run"], purpose: "The existing test's two dated answers: the newer false answer produces Deny. Both input orders are checked in the owning CRE test.", source: SELECTION_REFERENCE_CEL },
  { name: "named-answer-reference.crl", language: "crl", applicability: "All CRL authoring", verification: ["cre-run", "fhir-emit"], purpose: "Selected coded answers, explicit negative exceptions and question presentation. Use with named-answer-terms.crl and named-answer-reference.cel; package.json crl.canonicalBase = " + ANSWER_EXAMPLE_BASE + ". The owning test also checks CQL emission and emitted presentation extensions; it does not execute native $apply.", source: answerExampleSource() },
  { name: "named-answer-terms.crl", language: "crl", applicability: "All CRL authoring", verification: ["fhir-emit"], purpose: "Imported answer vocabulary for named-answer-reference.crl. Validated and emitted as a terminology module (ValueSet, no Case Feature profile), and used by the tested CRL/CEL closure. Use the same canonicalBase as the named-answer reference; this module defines no standalone decision.", source: `library "Shared".\n${ANSWER_EXAMPLE_TERMS}` },
  { name: "named-answer-reference.cel", language: "cel", applicability: "All CRL authoring", verification: ["cre-run"], purpose: "Actual positive and explicit-negative CEL cases consumed by the named-answer closure test; bare answer codes resolve to their unique offered systems.", source: ANSWER_EXAMPLE_CEL },
  {
    name: "pa-determination-reference.crl",
    language: "crl",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    purpose:
      "Coverage communication using configured certify.Approve and not-certify.Deny activities. A local selected Boolean answer supplies the criterion; unanswered input pauses before a disposition.",
    verification: ["cre-run", "fhir-emit"],
    source: PA_DETERMINATION_REFERENCE_CRL,
  },
  {
    name: "pa-determination-reference.cel",
    language: "cel",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    purpose:
      "Explicit true approves, explicit false denies and missing input predicts pause in the CRE.",
    verification: ["cre-run"],
    source: PA_DETERMINATION_REFERENCE_CEL,
  },
  {
    name: "reused-condition-reference.crl",
    language: "crl",
    applicability: "Learning reusable conditions and source-ordered continuations",
    purpose: "Fictional request universe: single or combined only. Resolve request type first. Both paths reuse Finding A OR Finding B; combined additionally requires documentation in the same guard. False documentation can decide failure despite unknown findings. Concepts use selected Boolean Observations; Criterion is not an extra answer. Question presentations are included. No native or clinical-source certification. The owning test checks exact activities and distinguishes the single and combined branches; the CEL activity assertion alone checks membership.",
    verification: ["cre-run", "fhir-emit"],
    source: REUSED_CONDITION_CRL,
  },
  {
    name: "reused-condition-reference.cel",
    language: "cel",
    applicability: "Learning reusable conditions and source-ordered continuations",
    purpose: "Engineering regression reference, including explicit missing-input controls. Use one reference pair per separate scratch project. Place under src/cel/regression with the companion CRL under src/crl and the served requires.crl configuration in package.json. Create src/cel/mv too. It may be empty for these standalone engineering examples. In a managed DTR policy place the engineering controls under src/cel/regression/tests/. Validate the CEL, then run crl-run-regression --project <project>. Reuse selected path demonstrations separately for MV. Keep the complete stress set out of MV. Exact CRE outputs are checked. Native outcomes and interactive answer/change/clear behavior require separate verification.",
    verification: ["cre-run"],
    source: REUSED_CONDITION_CEL,
  },
  {
    name: "shared-continuation-reference.crl",
    language: "crl",
    applicability: "Learning reusable conditions and source-ordered continuations",
    purpose: "Fictional ordered source: resolve C0 (does extra evidence apply?) first, then D0 (is it sufficient?) only if applicable, then E (remaining check). Step1 is the same remaining branch/action structure used by both paths. C0 unknown/E false and C0 true/D0 unknown/E false both pause: this is deliberately not the flat formula (not C0 or D0) and E. Schematic names keep the structure small. Question presentations are included. No native or clinical-source certification. The owning test checks exact activities and entered condition paths; the CEL activity assertion alone checks membership.",
    verification: ["cre-run", "fhir-emit"],
    source: SHARED_CONTINUATION_CRL,
  },
  {
    name: "shared-continuation-reference.cel",
    language: "cel",
    applicability: "Learning reusable conditions and source-ordered continuations",
    purpose: "Engineering regression reference, including explicit missing-input controls. Use one reference pair per separate scratch project. Place under src/cel/regression with the companion CRL under src/crl and the served requires.crl configuration in package.json. Create src/cel/mv too. It may be empty for these standalone engineering examples. In a managed DTR policy place the engineering controls under src/cel/regression/tests/. Validate the CEL, then run crl-run-regression --project <project>. Reuse selected path demonstrations separately for MV. Keep the complete stress set out of MV. Exact CRE outputs are checked. Native outcomes and interactive answer/change/clear behavior require separate verification.",
    verification: ["cre-run"],
    source: SHARED_CONTINUATION_CEL,
  },
  {
    name: "source-delegated-decision-reference.crl",
    language: "crl",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    purpose:
      "Exemplar B — SOURCE-REQUIRED delegation (§2/§5-B): the source NAMES a separate determination, so the policy chains to it with a BARE same-library `use decision`. Source delegation is this example's reason; genuine shared-determination reuse is also legitimate. The bare same-library delegation IS evaluated (recursed; the sub determination bubbles up), so the oracle names the DELEGATED disposition, not the sub-decision name. One parent + one delegated sub.",
    verification: ["cre-run", "fhir-emit"],
    source: SOURCE_DELEGATED_DECISION_REFERENCE_CRL,
  },
  {
    name: "source-delegated-decision-reference.cel",
    language: "cel",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    purpose:
      "Two delegated and two parent outcome cases plus missing delegated input. Path assertions distinguish the delegated Deny from the parent Deny; unknown delegated input predicts pause.",
    verification: ["cre-run"],
    source: SOURCE_DELEGATED_DECISION_REFERENCE_CEL,
  },
  {
    name: "disposition-arbitration-reference.crl",
    language: "crl",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    purpose:
      "One determination with overlapping full-conjunction pathways and first: outcome precedence. Selected Boolean publications preserve whole applicability expressions and dependency inputs. Explicit false permits fall-through; decisive unknown pauses. Distinct Deny and EIU activities make the outcome observable.",
    verification: ["cre-run", "fhir-emit"],
    source: DISPOSITION_ARBITRATION_REFERENCE_CRL,
  },
  {
    name: "disposition-arbitration-reference.cel",
    language: "cel",
    applicability: "Authoring authorization or coverage determinations, including before project configuration exists",
    purpose:
      "Cases for both qualifying pathways, explicit-negative overlap cases, within-indication Deny, off-indication EIU and missing-answer pause.",
    verification: ["cre-run"],
    source: DISPOSITION_ARBITRATION_REFERENCE_CEL,
  },
  {
    name: "patient-age-both-rep-reference.crl",
    language: "crl",
    applicability: "All CRL authoring",
    purpose:
      "Synthetic age Record publication with Patient calculation and local answers. The age pattern recalculates daily and admits same-day asserted overrides; missing input remains unknown. Execute the emitted artifact and its full Q/QR interaction. See patient-age-projection for method metadata and temporal rules.",
    verification: ["fhir-emit"],
    source: PATIENT_AGE_BOTH_REP_REFERENCE_CRL,
  },
  {
    name: "publication-reference.crl",
    language: "crl",
    applicability: "All CRL authoring",
    purpose:
      "Selected Quantity publications for Height, Weight and BMI, a Boolean threshold, and uncoded Patient age. Synthetic finite source codes; explicit BMI validity. This exact source validates and emits; no CEL companion or whole-artifact native execution is claimed.",
    verification: [
  "fhir-emit"
],
    source: PUBLICATION_REFERENCE_CRL,
  },
] as Omit<ReferenceArtifact, "requires">[]).map(a => ({ ...a, requires: artifactRequirements(a.name) }));

/** Complete canonical content. Audit metadata never participates in its content hash. */
export function getAuthoringKit(): AuthoringKit {
  const content = {
    introduction: {
      goal: "Help the KE create a comprehensive and correct computable representation of source material at L1 (narrative), L2 (semi-structured recommendations), or both, using CRL and emitted CQL/FHIR. L2 organizes clinical scenarios, decisions and actions; it is not a required pre-existing intermediate step. Preserve criteria, alternatives, exceptions and outcomes, and validate source coverage separately from execution. Knowledge levels: Boxwala et al. (2011), https://pmc.ncbi.nlm.nih.gov/articles/PMC3241169/. Kit format is a means to this goal, not a language requirement.",
      reading: "Read applicability before applying guidance. The index is complete and unfiltered. Search results are discovery summaries, not complete instructions; retrieve their entry IDs and read the force clauses before acting. Entry includes prerequisites. Rule ref fields are human-readable source notes (documents, issues, validator names), not retrieval IDs; use index IDs and requires for tool navigation. Read counterexamples as warnings, never positive templates. Introductory coverage and verification evidence are separate axes.",
      navigation: 'authoring_kit({view:"entry",id:"rule:named-answer-options"}); authoring_kit({view:"full"}) exports everything.',
      auditMeaning: "contentMatchesAudit compares content only. auditedRevision is the last reviewed source revision, not the build revision or proof that subsequent implementation changes were audited. Development retrieval remains available with contentMatchesAudit:false; release acceptance requires matching audited content.",
    },
    schemaVersion: SCHEMA_VERSION,
    summary: SUMMARY,
    forceModel: FORCE_MODEL,
    conceptLayerModel: CONCEPT_LAYER_MODEL,
    rules: RULES,
    typeAllowlist: TYPE_ALLOWLIST,
    referenceArtifacts: REFERENCE_ARTIFACTS,
    verificationLegend: VERIFICATION_LEGEND,
    examples: EXAMPLES,
    verifyLoop: { ...VERIFY_LOOP_BASE, note: VERIFY_LOOP_NOTE_BASE + VERIFY_LOOP_NOTE_PRIOR_AUTH,
      methodologyRequirements: METHODOLOGY_REQUIREMENTS },
    judgeLens: JUDGE_LENS,
    feedbackUrl: FEEDBACK_URL,
    boundary: BOUNDARY_ENTRIES.map(b => b.applicability === "All CRL authoring" ? b.text : `${b.applicability}: ${b.text}`),
    dispositionModel: DISPOSITION_MODEL,
  };
  const base = { ...content, navigation: buildKitIndex(content) };
  const contentHash = createHash("sha256").update(JSON.stringify(base)).digest("hex");
  return { ...base, contentHash, audit: { ...audit,
    contentMatchesAudit: audit.auditedContentHash === contentHash && audit.auditedSchemaVersion === SCHEMA_VERSION } };
}
