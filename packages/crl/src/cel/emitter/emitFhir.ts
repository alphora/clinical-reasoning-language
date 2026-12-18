import { normalizePublicationQuantity } from "../../emit/publicationQuantity";
import { isValidFhirTemporal } from "../temporal";
import { answerTerminologyResolver } from "../../emit/answerDomain";
import { conceptTypes, type ConceptType } from "../../grammar/conceptTypes";
import { ageMethod, hasAgeSource } from "../../emit/publicationAge";
import {
  isQualifiedRef,
  getRefName,
  getRefLibrary,
  type Statement,
  type Concept,
} from "../../ast/types";
import {
  hasLocalCode,
  hasSourceBinding,
  cannotDirectlyAssertConcept,
} from "../../emit/conceptDatumSignals";
import {
  resourceCodingPlacement,
  requiredStructuralElements,
  defaultValueJson,
  qicoreBaseProfile,
  valueJsonName,
} from "../../emit/resourceEmitRegistry";
import {
  deriveEffectiveRepresentations,
  type OwningLibraryMetadata,
} from "../../emit/effectiveRepresentation";
import { emittedSystemErrors, isSystemError } from "../../fhir-emitter/systemIdentity";
import { readCanonicalBase, readEmissionMetadata } from "../../fhir-emitter/metadata";
import { createLocalDomainResolver, deriveLocalConceptCoding } from "../../fhir-emitter/localDomain";
import { namedAnswerSet } from "../../fhir-emitter/namedAnswerSet";

/** The resource a local `code is` concept carries when it declares no `type is` (charter §3). Mirrors the
 *  validators' constant of the same name — the emit lane must not disagree with the lane that accepted it. */
import {
  parseCanonicalToken,
  classifyCanonicalToken,
  parseCodedValueToken,
  type CodeParts,
} from "../canonicalToken";
import { buildDefinedByCandidates } from "../definedByResolve";
// REFACTOR:grounded (#320, discussion 555): one authored date resolver for CEL emit and CRE.
import { resolveCaseFactDates, resolveFactDate, type CaseAnchors } from "../factDate";
import { localCodePathsOf } from "../localMembership";
import { isValueReadingBooleanConcept } from "../../template-match/recencyValueConcept";
import { hasLocalPublicationContribution, type PublicationDescriptor, type PublicationProgram } from "../../emit/publicationProgram";
import { preparePublicationContext } from "../../imports/preparePublicationContext";
import { emptyNamespace, type Registry, type RegistryEntry } from "../../imports/types";
import type { ResolvedCelGraph } from "../imports/types";
import type {
  CELFact,
  CELCase,
  CELDefinedByField,
  CELFactBody,
  CELCaseBody,
  CELFactRefField,
  CELCrossResourceField,
  CrossResourceRelation,
  CELValue,
  CELValueField,
} from "../ast/types";
import { celValueScalar } from "../ast/types";

import type {
  EmitResult,
  EmitDiagnostic,
  EmittedCase,
  EmittedResource,
  EmitCelOptions,
} from "./types";

/** Cap for the CEL FHIR id composite, comfortably under the 64-char FHIR id ceiling. */
const CEL_ID_BASE_MAX = 56;

const CONCEPT_TYPE_SET: Set<string> = new Set<string>(conceptTypes as readonly ConceptType[]);

/** Prepare once from the CEL resolver's existing covers graph. New-form consumers share this
 * owning declaration/domain snapshot; legacy facts retain their existing metadata path. */
export function prepareCelPublications(graph: ResolvedCelGraph): PublicationProgram | undefined {
  return prepareWithTarget(graph, graph.projectRoot ? readEmissionMetadata(graph.projectRoot) : undefined);
}

function prepareWithTarget(graph: ResolvedCelGraph, metadata?: ReturnType<typeof readEmissionMetadata>): PublicationProgram | undefined {
  const registry = graph.crlRegistry;
  if (!registry || !graph.coversTarget || !graph.resolvedLibraryPaths) return undefined;
  const entries = [...new Map([...registry.byNamePackage.values(), ...registry.byNameLocal.values()].map((entry) => [entry.filePath, entry])).values()];
  if (metadata?.systemMaxLength === undefined && !entries.some((entry) =>
    entry.ast.statements.some((node) => node.type === "Concept" && node.shapeReduction !== undefined))) return undefined;
  const prepared = preparePublicationContext({
    rootPath: graph.coversTarget.filePath, projectRoot: graph.projectRoot,
    resolvedLibraries: entries.filter((entry) => graph.resolvedLibraryPaths!.has(entry.filePath)),
    localLibraries: [...registry.byNameLocal.values()].filter((entry) => !graph.resolvedLibraryPaths!.has(entry.filePath)),
    registry, namespace: emptyNamespace(), diagnostics: [],
  }, metadata ?? { canonicalBase: graph.canonicalBase });
  return prepared.publications;
}

/** Public CEL operations diagnose malformed caller-owned graphs instead of throwing or
 * falling through to legacy emission after publication preparation failed. */
export function prepareCelPublicationOutcome(graph: ResolvedCelGraph):
  | { kind: "prepared"; program: PublicationProgram | undefined; systemMaxLength?: number }
  | { kind: "failed"; diagnostic: EmitDiagnostic } {
  try {
    // REFACTOR:grounded — fail before emitting a case, including one with only a Patient.
    const metadata = graph.projectRoot ? readEmissionMetadata(graph.projectRoot) : undefined;
    const program = prepareWithTarget(graph, metadata);
    const problem = program?.diagnostics.find(isSystemError);
    if (problem) return { kind: "failed", diagnostic: {
      kind: "publication-preparation-failed", severity: "error",
      message: problem.message, filePath: problem.filePath, location: problem.location,
    } };
    return { kind: "prepared", program, systemMaxLength: metadata?.systemMaxLength };
  }
  catch (error) {
    return { kind: "failed", diagnostic: {
      kind: "publication-preparation-failed", severity: "error", filePath: graph.filePath,
      message: `Publication preparation failed: ${error instanceof Error ? error.message : String(error)}`,
    } };
  }
}

function publicationForDerived(ctx: EmitContext, derived: DerivedType): PublicationDescriptor | undefined {
  if (!derived.concept || !derived.owningEntry) return undefined;
  const hit = ctx.publications?.lookup(derived.owningEntry.filePath, derived.concept.name);
  return hit?.kind === "publication" ? hit.descriptor : undefined;
}

/** REFACTOR:grounded (#189 CEL-writer, design panel disc 486 + impl round disc 487). A CEL fact's RESOLVED
 *  SEMANTIC ROLE — the axis the CEL instance writer dispatches on (NOT the raw resourceType). It determines HOW
 *  coding is produced:
 *   - "local"    : the backing concept carries a local `code is`. Its LOCAL arm is LIVE → coding is DERIVED from
 *                  the concept (local domain code + `<canonicalBase>/CodeSystem/<domain>-local`, design §4
 *                  derive-local). A concept that ALSO carries a `coded from`/`source representation` (a bothrep,
 *                  INCLUDING patient-age's Patient projection) is STILL "local" here: the source arm is DEFERRED
 *                  (#189 D2), never a reason to fail — the local arm emits. This mirrors the descriptor deriver,
 *                  which returns a live `derived[local-exact, …]` for exactly these (effectiveRepresentation.ts).
 *   - "remote"   : source-ONLY — a `coded from` / `source representation` with NO local `code is`. Basic emit
 *                  places the AUTHORED external code on the natural element WHEN one exists; an UNCODED posrep
 *                  (Patient/birthDate, no `coded from`) has no authored code — todo 2 splits coded-vs-uncoded or
 *                  fails closed. The full sourced model (external-VS validation, selective-rep) is #257-deferred.
 *   - "activity" : an Activity-derived OUTPUT instance (Task/CommunicationRequest/… via CPG_TO_FHIR) — category 3;
 *                  its own dating/coding rules, no concept-datum coding.
 *   - "bare-type": a bare `defined by <FhirType>` ref with no backing concept — an OPEN cell (todo 4: sniff/reject).
 *   - "derived"  : a concept with NO datum (no `code is`, no source binding; a pure `defined as`/code-less
 *                  reduction boolean) — ephemeral, not directly assertable as a CEL fact; the writer fails closed
 *                  (case-atomic, todo 4).
 *  ONE authority: the datum signals come from the SHARED `hasLocalCode`/`hasSourceBinding` predicates the
 *  descriptor deriver uses, so this cannot drift from the definition lane. INERT in todo 1 (computed + returned,
 *  consumed by NO write path yet). Todos 2/3 dispatch the write on this role AND resolve the effective-
 *  representation descriptor from the carried `Concept` + owning library (the single authority; the role tag is
 *  the dispatch discriminant, the descriptor is the payload). */
export type FactRole = "local" | "remote" | "activity" | "bare-type" | "derived";

/** Classify a resolved backing concept's representation role for the CEL writer (see `FactRole`). A local
 *  `code is` WINS (its local arm is live; any source arm is #189-D2-deferred, not fail-closed) — so a bothrep and
 *  patient-age both classify "local". Source-only (`coded from`/posrep, no code) → "remote". Neither datum →
 *  "derived" (ephemeral). Uses the SHARED datum predicates so it never drifts from the descriptor deriver. */
export function classifyConceptRole(c: Concept): FactRole {
  if (hasLocalCode(c)) return "local";
  if (hasSourceBinding(c)) return "remote";
  return "derived";
}

/**
 * Activity (CPG profile) → FHIR resource type mapping (per pitch v4 critical
 * decision #2 bounded MVP). Every entry in `activityTypes.json` maps somewhere.
 */
// CRL `request CPG<Type>` token → FHIR resource kind (the `kind` value
// on the emitted ActivityDefinition / the type of resource the activity
// instantiates when applied). Tokens align with the CPG IG Request
// column (https://build.fhir.org/ig/HL7/cqf-recommendations/profiles.html#activity-profiles)
// with the `Task` suffix consistently dropped except generic CPGTaskRequest — see grammar rename
// commit aligning to that convention.
//
// `kind` values verified against each cpg-XXX-activity profile FSH
// in HL7/cqf-recommendations:
//   * cpg-servicerequestactivity      kind = #ServiceRequest
//   * cpg-medicationrequestactivity   kind = #MedicationRequest
//   * cpg-immunizationactivity        kind = #MedicationRequest  (NOT ImmunizationRequest — IG models immunization recommendation as MedicationRequest)
//   * CPGTaskRequest (generic computable activity) kind = #Task
//   * cpg-collectinformationactivity  kind = #Task
//   * cpg-enrollmentactivity          kind = #Task
//   * cpg-proposediagnosisactivity    kind = #Task
//   * cpg-recorddetectedissueactivity kind = #Task
//   * cpg-recordinferenceactivity     kind = #Task
//   * cpg-reportflagactivity          kind = #Task
//   * cpg-generatereportactivity      kind = #Task
//   * cpg-dispensemedicationactivity  kind = #Task
//   * cpg-documentmedicationactivity  kind = #Task
//   * cpg-administermedicationactivity kind = #Task
const CPG_TO_FHIR: Record<string, string> = {
  CPGServiceRequest: "ServiceRequest",
  CPGMedicationRequest: "MedicationRequest",
  // T12 / #88: was "MedicationRequest" — not the right R4 type for an
  // immunization. R4 doesn't have an ImmunizationRequest resource;
  // ImmunizationRecommendation is the planning/request-shaped R4 type.
  CPGImmunizationRequest: "ImmunizationRecommendation",
  CPGTaskRequest: "Task",
  CPGCommunicationRequest: "CommunicationRequest",
  CPGQuestionnaire: "Task",
  CPGEnrollment: "Task",
  CPGProposeDiagnosis: "Task",
  CPGRecordDetectedIssue: "Task",
  CPGRecordInference: "Task",
  CPGReportFlag: "Task",
  CPGGenerateReport: "Task",
  CPGDispenseMedication: "Task",
  CPGDocumentMedication: "Task",
  CPGAdministerMedication: "Task",
};

// Slugify moved to `src/fhir-emitter/slug.ts` so CRL and CEL emitters
// share one helper. v2.3.0-FHIR-Todo-1 also added a 64-char truncation
// cap matching the FHIR `id` regex — CEL slugify wasn't hitting the cap
// in the corpus, but inheriting the cap is correct.
import { rawSlug, slugify, uniqueCapSlug } from "../../fhir-emitter/slug";
import { lookupCpgActivityProfile } from "../../fhir-emitter/cpgActivityProfiles";

interface DerivedType {
  fhirType: string;
  /** Source kind from the resolved CRL declaration; `undefined` for bare refs. */
  kind?: "Concept" | "Activity";
  /**
   * CPG-IG instance profile canonical (e.g. cpg-servicerequest). Present only
   * for Activity-kind derivations where the CPG activityType has a known
   * targetProfile (see fhir-emitter/cpgActivityProfiles.ts). Stamped onto
   * emitted instances as meta.profile per T12 / #89.
   */
  profileUrl?: string;
  /**
   * T12 / #87: the Activity declared `request do not perform <Type>`. The
   * emitted instance gets `doNotPerform: true` (for resources that support
   * it) so the prohibition propagates from the definition to every
   * instance — pre-fix the flag only fired when the CEL fact itself
   * carried `with absent intent`, inverting the clinical meaning of
   * contraindication scenarios.
   */
  definitionalDoNotPerform?: boolean;
  /** REFACTOR:grounded (#189 CEL-writer, disc 486/487). The fact's resolved semantic role — the CEL writer's
   *  dispatch axis. REQUIRED: every successful `deriveFhirType` return sets it (the early `undefined` returns
   *  never construct a `DerivedType`), so an absent role would be an impossible state. INERT in todo 1 (consumed
   *  by no write path yet). */
  role: FactRole;
  /** REFACTOR:grounded (#189 CEL-writer, disc 487 — panel: role alone is an insufficient payload). The resolved
   *  backing `Concept`, present ONLY for a `role: "local" | "remote" | "derived"` (concept-backed) derivation;
   *  absent for `activity` / `bare-type`. Carried so todos 2/3 resolve the effective-representation descriptor
   *  (derive-local `{system, code}`, value legality) from the SINGLE authority at the write site, rather than
   *  routing from a bare `{fhirType, role}` tag. INERT in todo 1. */
  concept?: Concept;
  /** REFACTOR:grounded (#189 CEL-writer, disc 487). The owning library NAME of `concept` — the identity todos 2/3
   *  pair with the project canonicalBase to compose the local CodeSystem URL (derive-local). Present iff `concept`
   *  is. INERT in todo 1. */
  owningLibrary?: string;
  /** REFACTOR:grounded (#189 CEL-writer T3b, disc 490). The RESOLVED owning `RegistryEntry` of `concept` — the
   *  derive-local identity keyed on `filePath` (name ALONE collides local-vs-package; disc 490 gpt56 #6). Carries
   *  the raw `ast.library.name` fallback used when the project has no policy id. Present iff `concept` is. */
  owningEntry?: RegistryEntry;
}

/** #189 (a) (disc 510) — resolve a `defined by` field to its backing `Concept` AST node, REGARDLESS of whether a
 *  FHIR type is derivable (`deriveFhirType` returns undefined for an untyped concept; this does not). Used to detect
 *  a RESOURCELESS DERIVED target BEFORE type derivation, so the loud `cannot-directly-assert-derived-concept` reject
 *  intercepts BOTH the untyped composite (which would otherwise mis-warn `unsupported-yet`) and the typed composite
 *  (which would otherwise FABRICATE a resource — a §4 violation). Binds the name through the SHARED
 *  `buildDefinedByCandidates` (first-write-wins across Concept+Activity — the SAME resolution the validator and
 *  `deriveFhirType` use), then narrows to Concept: a name a preceding Activity already claims resolves to that
 *  Activity in all three lanes, so the reject never fires on it (panel disc 511 — a hand-rolled Concept-only scan
 *  would bind cross-kind name collisions differently and reject a fact the validator passed). Returns undefined for
 *  a bare-type ref, an Activity-bound name, or an unresolved ref (none is a resourceless-derived concept). */
function resolveDefinedByConcept(
  field: CELDefinedByField,
  graph: ResolvedCelGraph,
): Concept | undefined {
  const ref = field.ref;
  if (!isQualifiedRef(ref)) return undefined;
  const libName = getRefLibrary(ref);
  const declName = getRefName(ref);
  const reg = graph.crlRegistry;
  if (!reg || libName === null) return undefined;
  const lib = reg.byNameLocal.get(libName) ?? reg.byNamePackage.get(libName);
  if (!lib) return undefined;
  const target = buildDefinedByCandidates(lib.ast.statements).get(declName);
  return target?.type === "Concept" ? target : undefined;
}

/**
 * Derive the FHIR resource type for a fact's `defined by` field.
 * Returns `undefined` when the ref doesn't resolve to a bare FHIR type
 * (caller emits `unsupported-yet`).
 */
function deriveFhirType(
  field: CELDefinedByField,
  graph: ResolvedCelGraph,
): DerivedType | undefined {
  const ref = field.ref;

  if (!isQualifiedRef(ref)) {
    const name = getRefName(ref);
    if (CONCEPT_TYPE_SET.has(name)) return { fhirType: name, role: "bare-type" };
    // ⭐⭐ AN UNQUALIFIED NAME MAY ALSO BE A CONCEPT IN THE **COVERED** LIBRARY, and until now it silently
    // was not: this branch handled only bare FHIR TYPE names and returned `undefined` for everything else,
    // so `- defined by "Performed For Cosmetic Purposes".` emitted NO RESOURCE AT ALL.
    //
    // ⚠ MEASURED via `$apply` on `tmp/bleph`: every boolean fact written in the natural unqualified form
    // produced only a `could not derive a FHIR resource type` WARNING, so the case data was missing those
    // answers entirely. The CRE passes such rows — it reads the `.cel` directly and never consults this
    // writer — so the two lanes DISAGREED: the CRE certified, `$apply` paused for want of an answer nobody
    // had written. A warning, not an error, is why it stayed quiet.
    //
    // ⚠ The canonical ServiceRequest fixture never hit it: its unqualified `defined by`s name bare TYPES
    // (`"Patient"`, `"ServiceRequest"`) and its concept refs are QUALIFIED. So no test could see it either.
    //
    // Resolution is against the `covers` target — the same library the validator resolves an unqualified
    // `defined by` against — never a search across the registry, which could bind a same-named concept in
    // an unrelated library.
    const covered = graph.coversTarget;
    if (covered) {
      for (const st of covered.ast.statements) {
        if (st.type !== "Concept" || st.name !== name) continue;
    // ⚠⚠ NO IMPLICIT TYPE. A local `code is` concept MUST declare its `type is`; there is no default.
    //
    // An earlier cut defaulted a type-less `code is` to Observation here, because reading `conceptType` raw
    // made such a concept emit nothing (#299 cell 1). That fixed the symptom by inventing a value the
    // author never wrote — the retrieve resource became invisible, decided in three lanes and refused in a
    // fourth. CRL optimizes WRITTEN == EXECUTED, not fewer keystrokes: a default that no line of the
    // artifact states is exactly the intent-versus-execution gap the language exists to close.
    //
    // The real fix is upstream: `local-code-missing-type` is a VALIDATOR error, so a type-less `code is`
    // never reaches emit at all.
        const ct = st.conceptType;
        if (!ct || !CONCEPT_TYPE_SET.has(ct)) return undefined;
        return {
          fhirType: ct,
          kind: "Concept",
          role: classifyConceptRole(st),
          concept: st,
          ...(typeof covered.name === "string" ? { owningLibrary: covered.name } : {}),
          owningEntry: covered,
        };
      }
    }
    return undefined;
  }

  const libName = getRefLibrary(ref);
  const declName = getRefName(ref);
  const reg = graph.crlRegistry;
  if (!reg || libName === null) return undefined;
  const lib = reg.byNameLocal.get(libName) ?? reg.byNamePackage.get(libName);
  if (!lib) return undefined;

  // Candidate set: Concept + Activity (matches validator Step 2).
  let target: Statement | undefined;
  for (const s of lib.ast.statements) {
    if ((s.type === "Concept" || s.type === "Activity") && s.name === declName) {
      target = s;
      break;
    }
  }
  if (!target) return undefined;

  if (target.type === "Concept") {
    // ⚠ No implicit type here either — the two spellings of the same reference must agree, and they agree
    // on requiring the author to have written one.
    const c = target.conceptType;
    if (c && CONCEPT_TYPE_SET.has(c)) {
      return {
        fhirType: c,
        kind: "Concept",
        role: classifyConceptRole(target),
        concept: target,
        owningLibrary: libName,
        owningEntry: lib,
      };
    }
    return undefined;
  }

  if (target.type === "Activity") {
    const activityType = target.body.request.activityType;
    const fhir = CPG_TO_FHIR[activityType];
    if (!fhir) return undefined;
    // T12 / #89: also pull the CPG instance profile canonical so the emitter
    // can stamp meta.profile on the emitted resource.
    const cpgProfile = lookupCpgActivityProfile(activityType);
    return {
      fhirType: fhir,
      kind: "Activity",
      role: "activity",
      ...(cpgProfile ? { profileUrl: cpgProfile.targetProfile } : {}),
      ...(target.body.request.doNotPerform === true ? { definitionalDoNotPerform: true } : {}),
    };
  }

  return undefined;
}

// REFACTOR:grounded (#189 B4, disc 501 — both crl-emit arms #4). The CHECKED token parser for a CodeableConcept
// `value is` DATUM. Unlike `parseCanonicalToken` (which tolerates a pipe-less/bare code — historical for the
// identity `code is`), a DATUM must carry `<system>|<code>` in full: a system-less Coding can never match the B5
// membership read (`coded from "VS"` filters on system+code), so a malformed token fails CLOSED here rather than
// emitting a value B5 cannot validate. Requires exactly one pipe with non-empty system and code.

function codeableConceptFromParts(cp: CodeParts): Record<string, unknown> {
  return {
    coding: [
      {
        ...(cp.system !== undefined ? { system: cp.system } : {}),
        code: cp.code,
      },
    ],
  };
}

function codeableConcept(raw: string): Record<string, unknown> {
  return codeableConceptFromParts(parseCanonicalToken(raw));
}

/** REFACTOR:grounded (#189 B4, disc 501 #1). Resolve a local fact's `OwningLibraryMetadata` — the
 *  `{libraryName, canonicalBase, localDomainId}` triple the effective-representation descriptor deriver consumes —
 *  via the SAME project resolution `deriveLocalCoding` uses. Extracted so the coding-write path and the B4
 *  value-write path share ONE owning-identity computation (no second-authority drift; disc 501 #1). Fail-closed on
 *  a missing base / covers closure / registry — the loud floor "never a silent partial." */
function localOwningMeta(
  ctx: EmitContext,
  derived: DerivedType,
  factName: string,
): { meta: OwningLibraryMetadata } | { error: EmitDiagnostic } {
  const graph = ctx.graph;
  const mkErr = (message: string): { error: EmitDiagnostic } => ({
    error: {
      kind: "local-coding-derivation-failed",
      severity: "error",
      message,
      caseSlug: ctx.caseSlug,
      factName,
      filePath: graph.filePath,
    },
  });

  const concept = derived.concept;
  const owningEntry = derived.owningEntry;
  if (!concept || !owningEntry) return mkErr(`local fact "${factName}" has no resolved concept/owning library`);

  // canonicalBase — ONE consuming-project value (disc 490 D1). Missing base → hard failure (charter forbids a
  // urn/manufactured fallback). NOTE: a file-level precondition gated on ≥1 local fact (disc 490 D3 REFINE) is
  // a T3c ergonomic follow-up; the write-site guard here is the loud floor that satisfies "never silent partial."
  // REFACTOR:grounded — the fact writer uses the definition's full system target.
  const metadata = graph.projectRoot ? readEmissionMetadata(graph.projectRoot) : undefined;
  const base = metadata?.canonicalBase;
  if (!base) {
    return mkErr(`project has no \`crl.canonicalBase\`; cannot compose the local CodeSystem url for "${concept.name}"`);
  }

  // The include-walked covers closure (primary seed). Absent → no covers target → fail loudly (disc 490
  // [critical]: NO sole-primary fallback — it would over-disambiguate included code-bearing libraries).
  const seed = graph.resolvedLibraryPaths;
  if (!seed) return mkErr(`no resolved covers closure; cannot resolve the local domain for "${concept.name}"`);
  const registry = graph.crlRegistry;
  if (!registry) return mkErr(`no CRL registry; cannot resolve the local domain for "${concept.name}"`);

  const policyId = metadata?.policyId;
  const resolver = createLocalDomainResolver({
    primarySeedPaths: seed,
    localCodePaths: localCodePathsOf(registry),
    policyId,
  });
  // Metadata-less fallback mirrors the CQL lowering: `ast.library.name`, NOT the nullable `RegistryEntry.name`
  // (disc 490 Fable #12).
  const domainId = resolver.domainIdFor(owningEntry) ?? owningEntry.ast.library.name;

  return {
    meta: {
      libraryName: derived.owningLibrary ?? owningEntry.ast.library.name,
      canonicalBase: base,
      localDomainId: domainId,
      systemMaxLength: metadata?.systemMaxLength,
    },
  };
}

/** #189 CEL-writer T3b (disc 490). DERIVE a local `code is` fact's `{system, code}` from the concept via the
 *  SAME project resolution the CQL definition lane uses, so the instance coding byte-matches the retrieve's
 *  CodeSystem BY CONSTRUCTION. Returns the parts, or a case-atomic error (the fact is then SKIPPED — never
 *  emitted coding-less, which `$apply` drops silently). Scope of the by-construction guarantee (disc 490):
 *  covers-target ≡ the project emit entry, and only the shapes `lowerLocalCodes` actually lowers (a `code is`
 *  bothrep-with-`source representation` is preserved-but-not-lowered on the shipped CQL lane — its round-trip is
 *  UNVERIFIED against the definition lane here; dme101-030 is pure-local so unaffected). */
function deriveLocalCoding(
  ctx: EmitContext,
  derived: DerivedType,
  factName: string,
): { parts: CodeParts } | { error: EmitDiagnostic } {
  const graph = ctx.graph;
  const publication = publicationForDerived(ctx, derived);
  if (publication && hasLocalPublicationContribution(publication)) return { parts: publication.localCode };
  const mkErr = (message: string): { error: EmitDiagnostic } => ({
    error: {
      kind: "local-coding-derivation-failed",
      severity: "error",
      message,
      caseSlug: ctx.caseSlug,
      factName,
      filePath: graph.filePath,
    },
  });

  const concept = derived.concept;
  const owningEntry = derived.owningEntry;
  if (!concept || !owningEntry) return mkErr(`local fact "${factName}" has no resolved concept/owning library`);

  // Empty concept code → derivation failure (disc 490 Fable #6: never emit `coding.code: ""`). Checked BEFORE the
  // owning-metadata resolution to preserve the pre-B4 error priority (code-absent reported ahead of base-absent).
  if (typeof concept.code !== "string" || concept.code.trim() === "") {
    return mkErr(`local concept "${concept.name}" carries no \`code is\`; cannot derive a local coding`);
  }

  const meta = localOwningMeta(ctx, derived, factName);
  if ("error" in meta) return meta;

  // #189 Piece 2 (disc 508 — D1): the ONE local-concept coding derivation, shared with the CRE membership index so
  // the instance coding and the tree-lane set are identical by construction.
  const derivedCoding = deriveLocalConceptCoding({
    conceptName: concept.name,
    conceptCode: concept.code,
    base: meta.meta.canonicalBase,
    domainId: meta.meta.localDomainId,
    systemMaxLength: meta.meta.systemMaxLength,
  });
  if ("error" in derivedCoding) return mkErr(derivedCoding.error);
  return { parts: { system: derivedCoding.coding.system, code: derivedCoding.coding.code } };
}

/** REFACTOR:grounded (#189 B4, disc 501 — both crl-emit arms). Write a LOCAL fact's CodeableConcept DATUM to the
 *  resource's value element — the value/interface convention's local-override arm (disc 496: an Observation whose
 *  `code` is the concept IDENTITY and whose `value` is the case-specific device CodeableConcept). The datum SHAPE
 *  is resolved from the effective-representation descriptor (the SINGLE authority both lanes read — design §4 /
 *  disc 501 #1), NEVER raw `concept.valueTypes` (which skips the value-path-is-coding-element guard and would
 *  diverge the CEL lane from the CQL lane at F). Returns:
 *   - "written"        — the resource carries a `value<CC>` datum.
 *   - "error"          — a diagnostic was pushed; the caller SKIPS the fact (never a wrong/partial datum). Full
 *                        case-atomic discard (zero resources) is F/T3c (disc 501 gpt56 #5); the loud diagnostic +
 *                        skip here meets the "never silently drop" bar. Fires for ZERO corpus facts.
 *   - "not-applicable" — this fact's local datum is NOT a CodeableConcept (a boolean/Quantity value, a valueless
 *                        concept, a coding-element conflation, a deferred/errored derivation): the caller falls
 *                        through to the legacy value switch, byte-unchanged. Only the CC cell is B4's; routing
 *                        EVERY value type through the descriptor is the F correctness slice (disc 501 #7).
 *  Caller-gated to `role === "local"` (remote = sourced-CEL, D2-deferred to F/#257; derived = ephemeral, charter
 *  §4), so a remote/bare/activity value never reaches the descriptor here (disc 501 gpt56 #3 / Claude #2). */
function writeCodedLocalValue(
  ctx: EmitContext,
  derived: DerivedType,
  factName: string,
  rawValue: unknown,
  resourceBody: Record<string, unknown>,
): "written" | "error" | "not-applicable" {
  const concept = derived.concept;
  if (!concept) return "not-applicable";
  const publication = publicationForDerived(ctx, derived);
  if (publication !== undefined) {
    if (publication.valueType !== "CodeableConcept") return "not-applicable";
    let parts: CodeParts | undefined;
    let error: string | undefined;
    if (typeof rawValue !== "string") error = "a CodeableConcept answer requires a coded string value";
    else if (!rawValue.includes("|")) {
      const matches = publication.answerOptions?.codes.filter((code) => code.code === rawValue) ?? [];
      if (matches.length === 1) parts = matches[0];
      else error = `bare answer code ${JSON.stringify(rawValue)} must resolve to exactly one offered code`;
    } else {
      const parsed = parseCodedValueToken(rawValue);
      if ("error" in parsed) error = parsed.error;
      else parts = parsed.parts;
    }
    if (error || !parts) {
      ctx.publicationFailed = true;
      ctx.diagnostics.push({ kind: "local-coded-value-invalid", severity: "error", message: `Fact "${factName}": ${error}`, caseSlug: ctx.caseSlug, factName, filePath: ctx.graph.filePath });
      return "error";
    }
    resourceBody.valueCodeableConcept = codeableConceptFromParts(parts);
    return "written";
  }

  const meta = localOwningMeta(ctx, derived, factName);
  // Unresolvable owning identity — we cannot yet know if this datum is a CodeableConcept (that lives in the
  // descriptor we can't compute). The coding path's own loud failure covers a local fact that can't resolve;
  // don't double-report. Fall through to the legacy switch.
  if ("error" in meta) return "not-applicable";

  const outcome = deriveEffectiveRepresentations(concept, meta.meta);
  const localArm =
    outcome.status === "derived" ? outcome.descriptors.find((d) => d.arm === "local-exact") : undefined;
  // Only the CodeableConcept local datum is B4's. Every other shape is NOT-APPLICABLE → the legacy switch handles
  // it byte-unchanged (the inertness contract: the existing numeric `value is` facts derive a Quantity/integer
  // datum → land here → fall through, verified by the full-corpus diff).
  //
  // ⭐⭐ A RECORD-SHAPED QUESTION CARRIES ITS ANSWER ON `answerCarrier`, NOT ON THE READ PATH, and testing
  // only `datumValueType` MISSED EVERY CODED QUESTION IN THE CORPUS.
  //
  // For a Record concept the READ fields (`valueElement` / `datumValueType`) are deliberately UNDEFINED —
  // `effectiveRepresentation.ts` says so in as many words: the selection reads no value, but the RECORD still
  // carries one, and that carrier is what the case-feature SD emits as the answerable `value[x]`. This writer
  // WRITES that same answer, so it must resolve the same carrier the SD does.
  //
  // ⚠ MEASURED, and it was PRE-EXISTING rather than introduced here: bleph AND the canonical ServiceRequest
  // fixture both emitted `valueString: "http://www.ama-assn.org/go/cpt|37718"` instead of a
  // `valueCodeableConcept`. The CRE passes those rows because it reads the `.cel` directly, so the defect was
  // invisible to every test — it only appears when the emitted FHIR is inspected or executed. The call site's
  // note that this path "fires for ZERO corpus facts" was true when written and has been false since the first
  // coded question was authored.
  const carrier =
    localArm?.arm === "local-exact" && localArm.datumValueType === "CodeableConcept"
      ? { element: localArm.valueElement, valueType: localArm.datumValueType }
      : localArm?.arm === "local-exact" && localArm.answerCarrier?.valueType === "CodeableConcept"
        ? localArm.answerCarrier
        : undefined;
  if (!localArm || localArm.arm !== "local-exact" || carrier === undefined) {
    return "not-applicable";
  }

  // From here B4 OWNS the write: a CodeableConcept-declared local datum MUST emit a CodeableConcept value, never
  // fall through to a manufactured shape (disc 501 gpt56 #2 / Claude #3).
  const mkErr = (message: string): "error" => {
    ctx.diagnostics.push({
      kind: "local-coded-value-invalid",
      severity: "error",
      message,
      caseSlug: ctx.caseSlug,
      factName,
      filePath: ctx.graph.filePath,
    });
    return "error";
  };

  if (!carrier.element) {
    return mkErr(
      `local concept "${concept.name}" declares a CodeableConcept value type but its representation reads no value element; cannot place the authored \`value is\``,
    );
  }
  if (typeof rawValue !== "string") {
    return mkErr(
      `local concept "${concept.name}" declares a CodeableConcept value type, so its \`value is\` must be a \`<system>|<code>\` token, not ${typeof rawValue === "number" ? "a number" : "a boolean"}`,
    );
  }
  // ⭐⭐ #189 — a BARE inline-option code resolves its system from the `defined by` concept's own answer
  // CodeSystem. Without this the concept-level system — a MINTED url in no authored source — would have to
  // be typed by hand here, and a typo would silently make the value a NON-MEMBER: a confident deny in the
  // lane whose job is catching confident denies. Both review arms raised this independently as [critical].
  let answerError: string | undefined;
  const answerSet = derived.owningEntry ? namedAnswerSet(concept, derived.owningEntry.ast, "", meta.meta.canonicalBase, (error) => { answerError = `${error.code}: ${error.message}`; }, ctx.graph.crlRegistry ? answerTerminologyResolver(derived.owningEntry, ctx.graph.crlRegistry) : undefined) : undefined;
  if (answerError) return mkErr(`fact "${factName}": ${answerError}`);
  const parsed = parseCodedValueToken(
    rawValue,
    answerSet?.members,
  );
  if ("error" in parsed) return mkErr(`fact "${factName}": ${parsed.error}`);
  const jn = valueJsonName(carrier.element, "CodeableConcept");
  if ("errorKind" in jn) return mkErr(`fact "${factName}": ${jn.detail}`);

  resourceBody[jn.jsonName] = codeableConceptFromParts(parsed.parts);
  return "written";
}

/**
 * The flat view of a fact's body.
 *
 * ⚠⚠ NAMED FIELDS, NOT A `Record<string, …>` INDEX SIGNATURE, and that is the whole point. As a Record this
 * lookup let a consumer read `body.unit` and get `undefined` with `tsc` green — which is exactly how the
 * writer emitted dimensionless quantities while the validator demanded units. It ALSO would have let
 * `typeof body.value === "number"` quietly fall through to `valueString` once `value` became a union,
 * stringifying an object. Named fields make both of those compile errors instead of behaviours.
 */
interface FlatFactBody {
  name?: string;
  birthDate?: string;
  code?: string;
  date?: string;
  stage?: string;
  /** ⭐ The WHOLE value, never a flattened scalar — a consumer must switch on `kind`. */
  value?: CELValue;
}

/** Read body fields from a fact into a flat lookup. */
function readFactBody(fact: CELFact): FlatFactBody {
  const out: FlatFactBody = {};
  for (const b of fact.body) {
    if (b.type === "CELNameField") out.name = b.value;
    else if (b.type === "CELBirthDateField") out.birthDate = b.value;
    else if (b.type === "CELCodeField") out.code = b.value;
    else if (b.type === "CELDateField") out.date = b.value;
    // ⚠ THE WHOLE `CELValue` TRAVELS, never a flattened scalar. This lookup used to hold primitives, and
    // the unit fell off here — silently, because a `Record<string, …>` index signature lets a consumer read
    // `body.unit` and simply get `undefined`. `tsc` was green while the validator demanded units and the
    // writer emitted dimensionless quantities. The union is carried whole so a consumer must switch on
    // `kind` and cannot lose half the value by omission.
    else if (b.type === "CELValueField") out.value = b.value;
    else if (b.type === "CELStageField") out.stage = b.value;
    // CELDefinedByField intentionally not flattened — caller has the field.
  }
  return out;
}

const STAGE_TO_INTENT: Record<string, string> = {
  proposed: "proposal",
  ordered: "order",
};

interface EmitContext {
  graph: ResolvedCelGraph;
  publications?: PublicationProgram;
  publicationFailed?: boolean;
  /** Map of fact name → fact declaration for the file. */
  facts: Map<string, CELFact>;
  /** The case being emitted. */
  c: CELCase;
  caseSlug: string;
  librarySlug: string;
  /**
   * #237/T1 — the RAW (un-slugified) library name, for the collision-safe FHIR id
   * composite. `librarySlug`/`caseSlug` stay for `outputPath` (file grouping), but
   * the FHIR id composes from the uncapped raw parts so `uniqueCapSlug`'s hash sees
   * the full discriminating tail. `c.name` already carries the raw case name.
   */
  libraryName: string;
  /**
   * #189 — the subject Patient's id, i.e. the KALM compartment directory every resource in this case sits under
   * (`patient/<patientCompartmentId>/<type>/...`). Set once in `emitCase` after the (required) subject resolves;
   * "" before that.
   */
  patientCompartmentId: string;
  // REFACTOR:grounded (#320): date preflight is case-atomic and keyed by reference identity.
  anchors: CaseAnchors;
  factDates: Map<CELFactRefField, string | undefined>;
  /** Maps fact-name → emitted resource id (within this case), for cross-resource references. */
  emittedIds: Map<string, { id: string; resourceType: string }>;
  diagnostics: EmitDiagnostic[];
}

// #237/T1 — the CEL FHIR resource id. Was `${librarySlug}-${caseSlug}-${slugify(fact)}`
// with NO composite cap (the #237 defect: ids ran 76–125 chars). Now the SAME
// collision-safe `uniqueCapSlug` the CRL/FHIR lane uses, over the component-wise
// `rawSlug` composite of the raw library/case/fact names — one id formatter across
// both lanes, ids always ≤64.
function makeResourceId(ctx: EmitContext, factName: string): string {
  return celResourceId(ctx.libraryName, ctx.c.name, factName);
}

/**
 * ⭐⭐ THE ONE AUTHORITY for a CEL case's on-disk identity. EXPORTED because it is NOT RECOMPOSABLE
 * by a caller: the id is a capped slug of THREE names (library, case, subject) plus a 12-hex hash, so
 * anything that recomputes it by hand reproduces a truncation rule that must then agree forever.
 *
 * ⚠ THAT DRIFT IS NOT HYPOTHETICAL — IT IS THE BUG THIS EXISTS TO STOP. `0e7641da` (#189 remote-channel
 * T1, the KALM Patient-compartment layout) MERGED the former `<library>-cases/<case>/` pair into ONE
 * hashed compartment segment and lowercased the type segment. Everything that had hard-coded the old
 * three-segment shape kept compiling and silently stopped matching: the MV questionnaire pane's disk
 * read, this file's own `EmittedCase.caseSlug`/`librarySlug` doc, `types.ts`'s `EmitOptions` comment,
 * `docs/_old/questionnaire-pane-integration-plan.md` §5a and `docs/questionnaire-pane-api-contract.md`. Five
 * readers, one writer, no error anywhere — found only by a KE diffing the same artifact across two
 * emitter versions.
 *
 * So: CALL THIS. Never re-derive a case directory from names, and never document the path as a string
 * a human is expected to reproduce.
 */
export function celResourceId(libraryName: string, caseName: string, factName: string): string {
  return uniqueCapSlug(
    `${rawSlug(libraryName)}-${rawSlug(caseName)}-${rawSlug(factName)}`,
    CEL_ID_BASE_MAX,
  );
}

/**
 * The case's Patient-compartment id — `celResourceId` over the SUBJECT's name, which is why
 * `{library, case}` alone cannot address a case directory. Every resource of the case lands under it.
 */
export function celCaseCompartmentId(
  libraryName: string,
  caseName: string,
  subjectName: string,
): string {
  return celResourceId(libraryName, caseName, subjectName);
}

/**
 * The case's directory RELATIVE to an emit `outDir` — what a producer writes into and a viewer reads
 * from. Type subdirectories below it are LOWERCASE (`observation/`, `questionnaire/`), matching what
 * the writer emits.
 */
export function celCaseCompartmentDir(
  libraryName: string,
  caseName: string,
  subjectName: string,
): string {
  return `patient/${celCaseCompartmentId(libraryName, caseName, subjectName)}`;
}

// T12 / #91: per-case namespace prefix so subject Patient ids don't collide
// when multiple cases share the same subject fact and resources merge into
// a single Bundle. Previously `slugify(factName)` only; now matches the
// `<librarySlug>-<caseSlug>-<factSlug>` shape every other emitted resource
// already uses.
function makePatientId(ctx: EmitContext, factName: string): string {
  // #237/T1 — the Patient id uses the SAME derivation as every other resource id
  // (T12/#91 made them share the `<library>-<case>-<fact>` shape); delegate so there
  // is one id formatter, not a mirror that can drift.
  return makeResourceId(ctx, factName);
}

/** Emit the subject Patient resource. */
function emitSubjectPatient(ctx: EmitContext, patientFact: CELFact): EmittedResource | undefined {
  const body = readFactBody(patientFact);
  const id = makePatientId(ctx, patientFact.name);
  const patientProfile = qicoreBaseProfile("Patient");
  const out: Record<string, unknown> = {
    resourceType: "Patient",
    id,
    ...(patientProfile ? { meta: { profile: [patientProfile] } } : {}),
  };
  // #189 base QI-Core (disc 495): QI-Core Patient requires `identifier` 1..* and `name` 1..*. The case Patient is
  // SYNTHETIC test data (an identity the case author invented — not a real member, not clinical data), so the
  // emitter completes these administrative fields. The identifier lives in a DEDICATED synthetic namespace
  // (`<canonicalBase>/identifier/cel-test-patient`), NOT the bare canonicalBase (which is the CodeSystem/SD
  // namespace — conflating them would make a fixture identifier look like a real member-id namespace). `name`
  // falls back to a VISIBLY-synthetic text when the fact carries none. (us-core-6 family/given is only a WARNING,
  // so text-only satisfies validation — disc 495 invariant sweep.)
  const base = ctx.graph.projectRoot ? readCanonicalBase(ctx.graph.projectRoot) : undefined;
  if (base) {
    out.identifier = [{ system: `${base}/identifier/cel-test-patient`, value: id }];
  }
  out.name = typeof body.name === "string" ? [{ text: body.name }] : [{ text: `Synthetic Patient ${id}` }];
  if (typeof body.birthDate === "string") {
    out.birthDate = body.birthDate;
  }
  return {
    resourceType: "Patient",
    id,
    outputPath: `patient/${ctx.patientCompartmentId}/patient`,
    body: out,
  };
}

/** Slot a date-or-period field onto an emitted resource based on FHIR type. */
function applyDateField(body: Record<string, unknown>, fhirType: string, isoDate: string): void {
  // Pitch v4 v1: pick the most obvious date field per resource type.
  const map: Record<string, string> = {
    Observation: "effectiveDateTime",
    Encounter: "period",
    Condition: "recordedDate",
    Procedure: "performedDateTime",
    MedicationRequest: "authoredOn",
    MedicationStatement: "effectiveDateTime",
    MedicationDispense: "whenHandedOver",
    MedicationAdministration: "effectiveDateTime",
    ServiceRequest: "authoredOn",
    Task: "authoredOn",
    DiagnosticReport: "effectiveDateTime",
    CommunicationRequest: "authoredOn",
    EpisodeOfCare: "period",
    DetectedIssue: "identifiedDateTime",
    Flag: "period",
  };
  const field = map[fhirType];
  if (!field) return;
  if (field === "period") {
    body[field] = { start: isoDate };
  } else {
    body[field] = isoDate;
  }
}

const SUBJECT_RESOURCES: ReadonlySet<string> = new Set([
  "Observation",
  "Encounter",
  "Condition",
  "Procedure",
  "MedicationRequest",
  "MedicationStatement",
  "MedicationDispense",
  "MedicationAdministration",
  "ServiceRequest",
  "Task",
  "DiagnosticReport",
  "CommunicationRequest",
  "EpisodeOfCare",
  "DetectedIssue",
  "AllergyIntolerance",
  "Goal",
  "QuestionnaireResponse",
  "NutritionIntake",
  "NutritionOrder",
  "Immunization",
  "ClinicalImpression",
  "FamilyMemberHistory",
  "RiskAssessment",
  "Communication",
  "Flag",
]);

const ENCOUNTER_RESOURCES: ReadonlySet<string> = new Set([
  "Observation",
  "Condition",
  "Procedure",
  "MedicationRequest",
  "MedicationStatement",
  "MedicationAdministration",
  "ServiceRequest",
  "Task",
  "DiagnosticReport",
  "CommunicationRequest",
  "Communication",
  "DetectedIssue",
]);

/** Resolve the case's subject fact (the Patient). */
function findSubject(ctx: EmitContext): CELFact | undefined {
  for (const b of ctx.c.body) {
    if (b.type === "CELSubjectField") return ctx.facts.get(b.factName);
  }
  return undefined;
}

function findEncounter(ctx: EmitContext): CELFact | undefined {
  for (const b of ctx.c.body) {
    if (b.type === "CELEncounterField") return ctx.facts.get(b.factName);
  }
  return undefined;
}

interface EmitOneArgs {
  ctx: EmitContext;
  factName: string;
  factRefField?: CELFactRefField;
}

function emitOneFact(args: EmitOneArgs): EmittedResource | undefined {
  const { ctx, factName, factRefField } = args;
  const fact = ctx.facts.get(factName);
  if (!fact) return undefined;

  const definedBy = fact.body.find(
    (b): b is CELDefinedByField => b.type === "CELDefinedByField",
  );
  if (!definedBy) {
    ctx.diagnostics.push({
      kind: "unsupported-yet",
      severity: "warning",
      message: `Fact "${factName}" has no defined-by field; skipping`,
      caseSlug: ctx.caseSlug,
      factName,
      filePath: ctx.graph.filePath,
    });
    return undefined;
  }
  // #189 (a) (disc 510) — resolve the target concept BEFORE type derivation. A RESOURCELESS DERIVED concept (no
  // `code is`, no source binding) has no FHIR resource, so it cannot be directly asserted. Reject loud + skip, both
  // cells: an UNTYPED composite (deriveFhirType would mis-warn `unsupported-yet`) AND a TYPED composite
  // (deriveFhirType would SUCCEED and fabricate a resource for an ephemeral concept — a §4 violation). The validator
  // is the primary gate; this backstops emission for a caller that skips it.
  const targetConcept = resolveDefinedByConcept(definedBy, ctx.graph);
  if (targetConcept && cannotDirectlyAssertConcept(targetConcept)) {
    if (targetConcept.shapeReduction !== undefined) ctx.publicationFailed = true;
    ctx.diagnostics.push({
      kind: "cannot-directly-assert-derived-concept",
      severity: "error",
      message: `Fact "${factName}" is \`defined by\` read-only concept "${targetConcept.name}", which has no local answer representation. Assert its operands instead, or declare a local \`code is\` answer contribution.`,
      caseSlug: ctx.caseSlug,
      factName,
      filePath: ctx.graph.filePath,
    });
    return undefined;
  }
  // #189 Piece 3 (Option C, disc 512/513) — a VALUE-READING boolean concept (member-existence interface) asserted
  // directly MUST carry an explicit boolean `value is`; its determination IS its value. Author-time gate mirroring the
  // validator (shared kind name — all three lanes one voice) + the derived-concept backstop above, so a caller that
  // skips validation (e.g. projectless `emit_cel`) still sees it. Skip the fact: a valueless value-reading Observation
  // reads false in `$apply` regardless, so the verdict (Deny) is unchanged and both lanes still agree — the CRE reads
  // it false too (+ a diagnostic). Classification uses the SHARED predicate over the concept's own-library siblings.
  if (targetConcept) {
    const libName = getRefLibrary(definedBy.ref);
    const reg = ctx.graph.crlRegistry;
    const lib = reg ? (reg.byNameLocal.get(libName ?? "") ?? reg.byNamePackage.get(libName ?? "")) : undefined;
    const siblings = lib ? lib.ast.statements.filter((s): s is Concept => s.type === "Concept") : [];
    const publicationLookup = lib ? ctx.publications?.lookup(lib.filePath, targetConcept.name) : undefined;
    if (targetConcept.shapeReduction !== undefined && publicationLookup?.kind !== "publication") {
      ctx.publicationFailed = true;
      ctx.diagnostics.push({ kind: "publication-form-unsupported", severity: "error", message: `Fact "${factName}" targets a publication that was not admitted: "${targetConcept.name}".`, caseSlug: ctx.caseSlug, factName, filePath: ctx.graph.filePath });
      return undefined;
    }
    const publication = publicationLookup?.kind === "publication" ? publicationLookup.descriptor : undefined;
    // REFACTOR:grounded (#322): backstop callers that emit without a separate validation call.
    if (publication?.valueType === "dateTime") {
      const vf = fact.body.find((b): b is CELValueField => b.type === "CELValueField");
      const value = vf === undefined ? undefined : celValueScalar(vf.value);
      if (vf !== undefined && (typeof value !== "string" || !isValidFhirTemporal(value))) {
        ctx.publicationFailed = true;
        ctx.diagnostics.push({ kind: "invalid-date", severity: "error", message: `Fact "${factName}" requires a valid FHIR dateTime: a calendar date or a timestamp with seconds and timezone.`, caseSlug: ctx.caseSlug, factName, filePath: ctx.graph.filePath });
        return undefined;
      }
    }
    if (publication?.valueType === "string") {
      const vf = fact.body.find((b): b is CELValueField => b.type === "CELValueField");
      const value = vf === undefined ? undefined : celValueScalar(vf.value);
      if (vf !== undefined && (typeof value !== "string" || value.length === 0)) {
        ctx.publicationFailed = true;
        ctx.diagnostics.push({ kind: "value-reading-assertion-needs-text", severity: "error", message: `Fact "${factName}" requires text; omit value is for an unanswered record.`, caseSlug: ctx.caseSlug, factName, filePath: ctx.graph.filePath });
        return undefined;
      }
    }
    if (publication?.valueType === "boolean" || (publication === undefined && isValueReadingBooleanConcept(targetConcept, siblings))) {
      const vf = fact.body.find((b): b is CELValueField => b.type === "CELValueField");
      // REFACTOR:grounded (#320): a new publication can retain an unanswered record. A present
      // non-Boolean value is invalid; an absent value stays absent and can displace an older answer.
      if ((!vf && publication === undefined) || (vf && vf.value.kind !== "boolean")) {
        if (publication !== undefined) ctx.publicationFailed = true;
        ctx.diagnostics.push({
          kind: "value-reading-assertion-needs-boolean",
          severity: "error",
          message: `Fact "${factName}" supplies value-reading boolean concept "${targetConcept.name}": an answer must state \`value is true\` or \`value is false\`. Only an admitted selected Record publication accepts an absent value as an unknown answer.`,
          caseSlug: ctx.caseSlug,
          factName,
          filePath: ctx.graph.filePath,
        });
        return undefined;
      }
    }
  }

  const derived = deriveFhirType(definedBy, ctx.graph);
  if (!derived) {
    ctx.diagnostics.push({
      kind: "unsupported-yet",
      severity: "warning",
      message: `Fact "${factName}" defined-by could not derive a FHIR resource type`,
      caseSlug: ctx.caseSlug,
      factName,
      filePath: ctx.graph.filePath,
    });
    return undefined;
  }

  const fhirType = derived.fhirType;
  if (fhirType === "Patient") {
    // The patient is emitted once via the subject; reusing the same fact as a
    // case-body `fact is "<Patient>"` reference doesn't re-emit.
    return undefined;
  }

  const body = readFactBody(fact);
  const id = makeResourceId(ctx, factName);
  // #189 base QI-Core (disc 495) + T12/#89: stamp `meta.profile` ADDITIVELY — any CPG instance profile (activity
  // output) AND the base QI-Core profile for the resource type; an activity-output resource conforms to both. CPG
  // first (more specific), then the base QI-Core canonical. A type with no QI-Core mapping stays unstamped.
  const publication = publicationForDerived(ctx, derived);
  const profiles = (publication === undefined ? [derived.profileUrl, qicoreBaseProfile(fhirType)] : [publication.profileUrl]).filter(
    (p): p is string => typeof p === "string",
  );
  const resourceBody: Record<string, unknown> = {
    resourceType: fhirType,
    id,
    ...(profiles.length ? { meta: { profile: profiles } } : {}),
    ...(publication !== undefined && hasAgeSource(publication) ? { method: ageMethod("asserted") } : {}),
  };

  // Subject reference.
  const subject = findSubject(ctx);
  if (subject && SUBJECT_RESOURCES.has(fhirType)) {
    // REFACTOR:grounded (MR10): Task has `for`; other patient resources retain `subject`.
    resourceBody[fhirType === "Task" ? "for" : "subject"] = { reference: `Patient/${makePatientId(ctx, subject.name)}` };
  }

  // #189 base QI-Core (disc 495): QI-Core MedicationRequest requires `requester` when intent is an order-type
  // (us-core-21), and the floor defaults intent=order. For SYNTHETIC test data the requester is the case subject
  // (a valid requester reference type) — administrative scaffolding, not a clinical claim. (Procedure `performed`
  // — us-core-7, required when status=completed — is already satisfied for a dated fact by `applyDateField`.)
  if (fhirType === "MedicationRequest" && subject) {
    resourceBody.requester = { reference: `Patient/${makePatientId(ctx, subject.name)}` };
  }

  // Encounter reference (case-level ambient; cross-resource `during encounter` may override later).
  const encFact = findEncounter(ctx);
  if (encFact && ENCOUNTER_RESOURCES.has(fhirType)) {
    // REFACTOR:grounded (#320, review 556): partially authored encounters have no defined-by yet.
    // emitOneFact reports that unsupported fact; identity preflight must not turn it into a crash.
    const encDefinedBy = encFact.body.find(
      (b): b is CELDefinedByField => b.type === "CELDefinedByField",
    );
    const encDerived = encDefinedBy ? deriveFhirType(encDefinedBy, ctx.graph) : undefined;
    if (encDerived?.fhirType === "Encounter") {
      resourceBody.encounter = { reference: `Encounter/${makeResourceId(ctx, encFact.name)}` };
    }
  }

  // Code — #189 CEL-writer T2: registry-driven coding PLACEMENT on the resource's natural element. Placement is a
  // RESOURCE-level fact (the registry row), NOT role-gated: a fact carrying a code places it on that resource's
  // natural element regardless of role — Observation/Condition/ServiceRequest → `code`, MedicationRequest →
  // `medicationCodeableConcept`, Encounter → `type[]` (killing the universal `.code` that was invalid for
  // non-`.code` resources). This applies equally to a `coded from` (remote) fact, a bare `defined by <Type>`
  // fact, and — at T3 — a local fact (whose `{system, code}` is DERIVED from the concept rather than authored on
  // the fact). A resource with NO registry row (an activity-only resource like Task/CommunicationRequest, or any
  // unlisted type) keeps the pre-flip `.code` write — category-3 activity coding + unlisted fail-closed are T4.
  // (Role governs the code VALUE/system — derive-local vs authored, T3 — not the coding element, which is T2.)
  // #189 Piece 2 (disc 508): a LOCAL-role fact's code is its MEMBERSHIP/DATA INPUT (charter §3/§4 — "a CEL fact
  // carries a code … checked, explicitly, against the concept's set"). A BARE local fact defaults to the concept's
  // own `{system, code}` (`deriveLocalCoding` — the degenerate case, a member by construction, byte-matching the
  // CQL retrieve). An AUTHORED local code is routed to the resource coding AS AUTHORED, exactly like the remote
  // branch — `$apply`'s system-qualified retrieve then computes membership: a matching code populates the concept,
  // a different one does not (closed-world → the concept's `exists` is false), and BOTH lanes agree by construction.
  // The loud floor stays: a bare-path derivation failure, or a MALFORMED authored token, SKIPS the fact (never a
  // `coding.code:""` partial `$apply` drops silently). A well-formed authored NON-member is NOT skipped — it is the
  // legitimate wrong-code datum (the CEL validator flags it with `fact-code-not-in-local-set`). (This flip replaces
  // T3b's `local-authored-code-conflict`, whose reject contradicted the membership model.)
  let coding: CodeParts | undefined;
  if (derived.role === "local" && typeof body.code !== "string") {
    // Bare local fact → derive the concept's own coding (degenerate membership).
    const local = deriveLocalCoding(ctx, derived, factName);
    if ("error" in local) {
      ctx.diagnostics.push(local.error);
      return undefined;
    }
    coding = local.parts;
  } else if (derived.role === "local" && typeof body.code === "string") {
    // Authored local code = data input. Malformed → error + skip; well-formed → route as authored (membership is
    // computed downstream by the retrieve / the CRE, not here).
    const cls = classifyCanonicalToken(body.code);
    if (cls.kind === "malformed") {
      ctx.diagnostics.push({
        kind: "local-authored-code-malformed",
        severity: "error",
        message: `Fact "${factName}" (local concept "${derived.concept?.name ?? "?"}") authors a malformed \`code is\` token: ${cls.reason}.`,
        caseSlug: ctx.caseSlug,
        factName,
        filePath: ctx.graph.filePath,
      });
      return undefined;
    }
    coding = cls.parts;
  } else if (typeof body.code === "string") {
    coding = parseCanonicalToken(body.code);
  }
  if (coding) {
    const cc = codeableConceptFromParts(coding);
    const placement = resourceCodingPlacement(fhirType);
    if (placement) {
      resourceBody[placement.jsonName] = placement.array ? [cc] : cc;
    } else {
      resourceBody.code = cc;
    }
  } else if (derived.role === "bare-type" && resourceCodingPlacement(fhirType) !== undefined) {
    // ⚠⚠ #312 — AN UNCODED RESOURCE OF A CODED-RETRIEVE TYPE IS INERT, AND NOTHING ELSE SAYS SO.
    //
    // A bare-type fact (`- defined by "ServiceRequest".`) supplies a resource directly. Its coding comes from
    // `code is`, and there is no fallback: a LOCAL fact derives one from its concept (`deriveLocalCoding`),
    // but a bare-type fact has no concept to derive from. So omitting `code is` emits a resource with no
    // coding at all, on a type whose retrieves filter BY that coding.
    //
    // MEASURED IN THE FIELD: a KE wrote `- value is "<system>|<code>".` instead of `- code is`. `validate_cel`
    // clean, `emit_cel` success, and the emitted ServiceRequest carried no `code` — so the posrep retrieve
    // could never find it. Silent, and green at every gate.
    //
    // ⚠ A WARNING, NOT AN ERROR, and the reason is honest rather than cautious: a `source representation` may
    // omit `coded from`, which emits an UNFILTERED retrieve that an uncoded resource legitimately matches. We
    // cannot prove from here that no concept retrieves this type uncoded, so we say "probably inert" and name
    // the cause instead of refusing.
    //
    // ⚠ Types with NO coding placement (Patient, Task) never reach this branch — measured — so supplying an
    // uncoded Patient, the commonest bare-type fact there is, stays silent.
    ctx.diagnostics.push({
      kind: "bare-type-fact-uncoded",
      severity: "warning",
      message:
        `Fact "${factName}" supplies a bare \`${fhirType}\` with no \`code is\`, so the emitted resource ` +
        `carries no ${resourceCodingPlacement(fhirType)?.jsonName}. A ${fhirType} retrieve filters on that ` +
        `element, so nothing coded will match this resource — it is inert unless some concept retrieves ` +
        `${fhirType} unfiltered. If you meant to give it a code, the property is \`code is\` ` +
        `(\`value is\` sets the datum, not the coding).`,
      caseSlug: ctx.caseSlug,
      factName,
      filePath: ctx.graph.filePath,
    });
  }

  // Status — #189 homeostasis-core (disc 493): `Observation.status` (REQUIRED 1..1; an Observation emitted
  // without it is invalid FHIR and `$apply` drops it SILENTLY → wrong PA determination) is now the registry
  // structural default `final` (an asserted analytical determination HOLDS at emit), applied by
  // `applyStructuralDefaults` below — unified with every other resource's required-element floor rather than a
  // per-resource hardcode.

  // Value — #189 B4 (disc 501): a LOCAL fact's CodeableConcept datum (the value/interface local-override arm,
  // disc 496) is resolved from the effective-representation descriptor and written to the resource's value[x].
  // Gated to `role === "local"` (remote = sourced-CEL D2-deferred to F/#257; derived = ephemeral). Fires for ZERO
  // corpus facts (no `.cel` authors a CodeableConcept `value is`), so this path is emit-byte-inert.
  let codedValueWritten = false;
  if (body.value !== undefined && derived.role === "local") {
    // ⚠ The SCALAR, deliberately: this arm writes a CodeableConcept parsed from a `system|code` STRING, so
    // it wants the authored text, not the value node. Passing the node stringified it into a parse failure.
    const written = writeCodedLocalValue(ctx, derived, factName, celValueScalar(body.value), resourceBody);
    if (written === "error") return undefined; // diagnostic pushed; skip the fact (never a partial/wrong datum)
    codedValueWritten = written === "written";
  }

  // Value (boolean, numeric, or string) — Observation primarily. #189 S1 — a boolean value lowers to
  // `Observation.valueBoolean` (the shape the local `code is` truth-set retrieve consumes). REFACTOR:suspect
  // (#189 B4, disc 501 Claude #7): this whole switch is the old-world value writer — it mis-spells non-Observation
  // value carriers (silent drop), non-Quantity numbers (`integer`→`valueQuantity`), and non-string temporals
  // (`date`/`dateTime`/`time`→`valueString`). Routing ALL value writes through the descriptor + `valueJsonName` is
  // the F correctness slice (design §10 obligation); B4 adds only the descriptor-gated CodeableConcept path above
  // and leaves this switch byte-identical.
  if (!codedValueWritten && body.value !== undefined && fhirType === "Observation") {
    // ⚠ EXHAUSTIVE SWITCH ON `kind`, NOT `typeof`. A `typeof body.value === "number"` test still COMPILES
    // against a union — it narrows to `never` and assigns silently — so the previous shape would have
    // stringified a value object into `valueString` with `tsc` green. Switching on the discriminant is what
    // makes a new value kind a compile error instead of a wrong resource.
    const v = body.value;
    switch (v.kind) {
      case "boolean":
        resourceBody.valueBoolean = v.value;
        break;
      case "quantity":
        // ⭐⭐ A QUANTITY CARRIES ITS UNIT, and a unitless one is DIMENSIONLESS, not undecided.
        // `FHIRHelpers.ToQuantity` coalesces `Coalesce(code, unit, '1')`, so `{value: 118}` becomes
        // `System.Quantity{unit:'1'}` and is NULL against every real unit — measured on the cqf engine, and
        // shipped in seven goldens before the validator required a unit.
        //
        // ⚠ SHAPE MATCHED TO THE CONSTRUCTOR LANE ON PURPOSE. `fhirQuantityFromSystemQuantity` builds
        // `{value, unit}` from a CQL System.Quantity, and FHIRHelpers accepts a null `system` — so both
        // lanes evaluate identically. Emitting `system`/`code` HERE ONLY would make a CEL-written record and
        // a producer-constructed one differ in shape while agreeing in value: the cross-lane drift this
        // refactor exists to remove. If the payload gains them, BOTH lanes gain them together (disc 529 §3).
        resourceBody.valueQuantity = { value: v.value, unit: v.unit };
        break;
      case "number":
        // A bare number reaching the writer means the validator admitted it — i.e. an integer/decimal
        // target, where a unit is FORBIDDEN. ⚠ It still lands on `valueQuantity`, which is the OLD-WORLD
        // mis-spelling this switch is marked `REFACTOR:suspect` for (`integer` -> `valueQuantity`); routing
        // it to the descriptor's carrier is the F correctness slice, not this one. Left byte-identical
        // deliberately, and called out so it is not mistaken for a decision.
        resourceBody.valueQuantity = { value: v.value };
        break;
      case "string":
        if (publication?.valueType === "dateTime") resourceBody.valueDateTime = v.value;
        else resourceBody.valueString = v.value;
        break;
    }
  }

  // REFACTOR:grounded (#328): a locally asserted typed value must conform before profile stamping.
  if (publication?.quantityUnit !== undefined) {
    const normalized = normalizePublicationQuantity(resourceBody.valueQuantity, publication.quantityUnit);
    if (normalized.kind === "error") {
      ctx.publicationFailed = true;
      ctx.diagnostics.push({ kind: normalized.code as "publication-invalid-quantity" | "publication-quantity-unit-unsupported" | "publication-quantity-precision-unsupported", severity: "error", message: normalized.message,
        caseSlug: ctx.caseSlug, factName, filePath: ctx.graph.filePath });
      return undefined;
    }
    if (normalized.quantity !== undefined) resourceBody.valueQuantity = normalized.quantity;
  }

  // Stage → intent for Request-shaped resources.
  if (typeof body.stage === "string") {
    const intent = STAGE_TO_INTENT[body.stage] ?? body.stage;
    if (
      fhirType === "ServiceRequest" ||
      fhirType === "MedicationRequest" ||
      fhirType === "ImmunizationRequest" ||
      fhirType === "CommunicationRequest" ||
      fhirType === "Task"
    ) {
      resourceBody.intent = intent;
    }
  }

  // T12 / #87: definitional `do not perform` from the Activity declaration
  // takes precedence — applies even when the CEL fact carries no intent
  // modifier.
  if (derived.definitionalDoNotPerform === true) {
    if (
      fhirType === "ServiceRequest" ||
      fhirType === "MedicationRequest"
    ) {
      resourceBody.doNotPerform = true;
    } else if (fhirType === "Task") {
      // REFACTOR:grounded (MR10): R4 Task prohibits action with this standard modifier extension.
      resourceBody.modifierExtension = [{ url: "http://hl7.org/fhir/StructureDefinition/request-doNotPerform", valueBoolean: true }];
    } else {
      resourceBody.status = "entered-in-error";
    }
  }
  // #189 Piece 2 (disc 508 D5(3)) backstop: an intent modifier on a LOCAL determination fact inverts its clinical
  // meaning, but its resource is retrieved by CODE (which still matches) → `$apply` would read the concept PRESENT,
  // the opposite of the intent. Reject + skip (never emit a self-contradicting membership resource) until negation
  // semantics land (#257). Intent on an activity/recommendation fact is legitimate — this is gated to role local.
  if (derived.role === "local" && factRefField?.intent !== undefined) {
    ctx.diagnostics.push({
      kind: "intent-modifier-on-local-fact",
      severity: "error",
      message: `Fact "${factName}" (local concept "${derived.concept?.name ?? "?"}") is referenced with an "${factRefField.intent}" intent modifier — a negated/absent local determination would still match its code-based retrieve and read PRESENT (the opposite). Rejected (negation semantics = #257).`,
      caseSlug: ctx.caseSlug,
      factName,
      filePath: ctx.graph.filePath,
    });
    return undefined;
  }
  // Status / intent modifiers (fact-level — combine with or override the
  // definitional flag above).
  if (factRefField?.intent === "absent") {
    if (
      fhirType === "ServiceRequest" ||
      fhirType === "MedicationRequest"
    ) {
      resourceBody.doNotPerform = true;
    } else if (fhirType === "Task") {
      // REFACTOR:grounded (MR10): R4 Task prohibits action with this standard modifier extension.
      resourceBody.modifierExtension = [{ url: "http://hl7.org/fhir/StructureDefinition/request-doNotPerform", valueBoolean: true }];
    } else {
      // Best-effort: most resources have a `status` field. Mark as entered-in-error.
      resourceBody.status = "entered-in-error";
    }
  } else if (factRefField?.intent === "negative") {
    resourceBody.status = fhirType === "Task" ? "cancelled" : "stopped";
  }

  // REFACTOR:grounded (#320, discussion 555): preflight resolves each case clause before emission.
  // Encounter references have no at-clause and use the same literal fact-body fallback.
  const fallback = factRefField ? undefined : resolveFactDate(undefined, fact, ctx.anchors);
  const isoDate = factRefField
    ? ctx.factDates.get(factRefField)
    : fallback?.kind === "resolved"
      ? fallback.date
      : undefined;
  if (isoDate) applyDateField(resourceBody, fhirType, isoDate);

  // Because text → note (Annotation array).
  if (factRefField?.because) {
    resourceBody.note = [{ text: factRefField.because }];
  }

  // #189 homeostasis-core (disc 493): apply the registry's STRUCTURAL-default floor — a FHIR-required,
  // concept-independent element (Encounter `status`/`class`, ServiceRequest `status`/`intent`) gets its
  // overridable default when the source didn't supply it, so the emitted resource is valid FHIR. Author-set and
  // already-wired (`subject`) values are preserved (only MISSING elements are filled).
  applyStructuralDefaults(resourceBody, fhirType);
  // REFACTOR:grounded (MR10): administrative completeness for activity outputs, without extending concept publications.
  if (derived.kind === "Activity" && fhirType === "Task") {
    resourceBody.status ??= "draft";
    resourceBody.intent ??= "proposal";
  }

  ctx.emittedIds.set(factName, { id, resourceType: fhirType });

  return {
    resourceType: fhirType,
    id,
    // #189 (disc 492): KALM Patient-compartment — dir = the subject Patient's prefixed id, type lowercased.
    outputPath: `patient/${ctx.patientCompartmentId}/${fhirType.toLowerCase()}`,
    body: resourceBody,
  };
}

/** #189 homeostasis-core (disc 493): the registry-driven structural-default floor. For a SCHEMA'D resource,
 *  writes the `default` fulfillment of every required element the body is missing (`status`, `class`, `intent`);
 *  `wired` (subject) is already set upstream and `authored` is the author's job, so both are skipped here. An
 *  UNSCHEMA'D resource is left untouched (no error — its completeness is a separate, tracked gap). */
function applyStructuralDefaults(resourceBody: Record<string, unknown>, fhirType: string): void {
  const schema = requiredStructuralElements(fhirType);
  if (schema === undefined) return;
  for (const el of schema) {
    if (el.fulfillment.via === "default" && resourceBody[el.element] === undefined) {
      resourceBody[el.element] = defaultValueJson(el.fulfillment.value);
    }
  }
}

const CROSS_RESOURCE_FIELD: Record<CrossResourceRelation, string> = {
  "based-on": "basedOn",
  "part-of": "partOf",
  "during-encounter": "encounter",
  "requested-by": "requester",
  "performed-by": "performer",
  "not-done-because": "statusReason",
};

function applyCrossResource(
  resources: EmittedResource[],
  wiring: CELCrossResourceField,
  emittedIds: Map<string, { id: string; resourceType: string }>,
): void {
  const src = emittedIds.get(wiring.sourceName);
  const tgt = emittedIds.get(wiring.targetName);
  if (!src || !tgt) return;
  const srcRes = resources.find((r) => r.id === src.id);
  if (!srcRes) return;
  const field = CROSS_RESOURCE_FIELD[wiring.relation];
  if (field === "statusReason") {
    // statusReason is a CodeableConcept, not a Reference — best-effort: stash a coding.text.
    srcRes.body[field] = { text: `Not done because: ${wiring.targetName}` };
    return;
  }
  const ref = { reference: `${tgt.resourceType}/${tgt.id}` };
  // Reference-array fields (basedOn, partOf) vs single-Reference (encounter, requester, performer).
  if (field === "basedOn" || field === "partOf") {
    const existing = Array.isArray(srcRes.body[field]) ? (srcRes.body[field] as unknown[]) : [];
    existing.push(ref);
    srcRes.body[field] = existing;
  } else {
    srcRes.body[field] = ref;
  }
}

/** Emit all resources for a single CELCase. Returns an EmittedCase or undefined when skipped. */
function emitCase(ctx: EmitContext): EmittedCase | undefined {
  const resources: EmittedResource[] = [];

  // 1. Subject Patient — REQUIRED (disc 492): the KALM compartment directory is the subject Patient's id, so a
  //    case with no resolved subject has no compartment. Per source-atomic gating the WHOLE case is skipped
  //    (loud), never emitted into an invented directory.
  const subject = findSubject(ctx);
  if (!subject) {
    ctx.diagnostics.push({
      kind: "missing-subject",
      severity: "error",
      message: `Case "${ctx.c.name}" has no resolved subject Patient; skipped (no Patient compartment to place its resources under).`,
      caseSlug: ctx.caseSlug,
      filePath: ctx.graph.filePath,
    });
    return undefined;
  }
  // The compartment id = the subject Patient's id; compute BEFORE emitting any resource so every resource's
  // outputPath points at the one compartment.
  ctx.patientCompartmentId = makeResourceId(ctx, subject.name);
  const pat = emitSubjectPatient(ctx, subject);
  if (pat) {
    resources.push(pat);
    ctx.emittedIds.set(subject.name, { id: pat.id, resourceType: "Patient" });
  }

  // 2. Encounter (case-level ambient).
  const encFact = findEncounter(ctx);
  if (encFact) {
    const emitted = emitOneFact({ ctx, factName: encFact.name });
    if (emitted) resources.push(emitted);
  }

  // 3. Walk fact-is references in case body.
  for (const cb of ctx.c.body) {
    if (cb.type === "CELFactRefField") {
      const emitted = emitOneFact({ ctx, factName: cb.factName, factRefField: cb });
      if (emitted) resources.push(emitted);
    }
  }

  // 4. Apply cross-resource wiring.
  for (const cb of ctx.c.body) {
    if (cb.type === "CELCrossResourceField") {
      applyCrossResource(resources, cb, ctx.emittedIds);
    }
  }

  // 5. Note result-is lines as deferred.
  for (const cb of ctx.c.body) {
    if (cb.type === "CELResultField") {
      ctx.diagnostics.push({
        kind: "result-deferred",
        severity: "warning",
        message: cb.value.type === "CELPauseResult"
          ? `result is "${cb.leafName}" is pause is a test expectation; no FHIR data resource is emitted for it. Native $apply must be checked separately.`
          : `result is "${cb.leafName}" is a test expectation; no FHIR data resource is emitted for it.`,
        caseSlug: ctx.caseSlug,
        filePath: ctx.graph.filePath,
        location: cb.location,
      });
    }
  }

  if (resources.length === 0) return undefined;
  return {
    // The ONE addressable location for this case. `ctx.patientCompartmentId` is set in `emitCase`
    // before any resource is emitted, so every resource's `outputPath` sits under exactly this.
    compartmentDir: `patient/${ctx.patientCompartmentId}`,
    caseName: ctx.c.name,
    caseSlug: ctx.caseSlug,
    librarySlug: ctx.librarySlug,
    resources,
  };
}

/**
 * Emit FHIR JSON instance fixtures for every case in a CEL file. Source-atomic per case: if a case fails
 * (precondition / missing subject / unsupported-yet / id collision) it is skipped with a diagnostic; the rest
 * proceed. Each emitted resource lands in the KALM Patient compartment `patient/<patientId>/<type>/…`. A fact
 * emits its code-determined resource — its representation arm is decided by the fact's code, not a channel.
 */
export function emitCelToFhir(graph: ResolvedCelGraph, opts?: EmitCelOptions): EmitResult {
  return materializeCases(graph, "publish", opts);
}

/** REFACTOR:grounded — internal, in-memory CRE projection. Historical answers
 * retain their original coding, so an old System cannot match a new one.
 * The emitted package and case writers always use emitCelToFhir. */
export function projectCasesForEvaluation(graph: ResolvedCelGraph, opts?: EmitCelOptions): EmitResult {
  return materializeCases(graph, "evaluate", opts);
}

function materializeCases(graph: ResolvedCelGraph, purpose: "publish" | "evaluate", opts?: EmitCelOptions): EmitResult {
  // REFACTOR:grounded (#320): only authored now anchors use this single invocation clock.
  const now = opts?.now ?? new Date();
  const diagnostics: EmitDiagnostic[] = [];
  const emittedCases: EmittedCase[] = [];
  const preparation = prepareCelPublicationOutcome(graph);
  if (preparation.kind === "failed") return { emittedCases, diagnostics: [preparation.diagnostic] };
  const publications = preparation.program;
  for (const warning of publications?.warnings ?? []) diagnostics.push({
    kind: warning.kind as EmitDiagnostic["kind"], severity: "warning", message: warning.message ?? "Publication warning",
    // REFACTOR:grounded (#320, review 563): point at the owning CRL source, never this CEL file.
    ...(warning.filePath === undefined ? {} : { filePath: warning.filePath }),
    ...(warning.line === undefined || warning.column === undefined ? {} : { location: { start: { line: warning.line, column: warning.column }, end: { line: warning.line, column: warning.column } } }),
  });

  const cel = graph.cel;
  if (!cel) {
    diagnostics.push({
      kind: "precondition-failed",
      severity: "error",
      message: "No parsed CEL AST",
      filePath: graph.filePath,
    });
    return { emittedCases, diagnostics };
  }

  // Surface resolver-side blockers as precondition-failed.
  const blockingDiag = graph.diagnostics.find(
    (d) =>
      d.kind === "project-root-not-found" ||
      d.kind === "unresolved-covers" ||
      d.kind === "covers-missing-but-cases-present",
  );
  if (blockingDiag) {
    diagnostics.push({
      kind: "precondition-failed",
      severity: "error",
      message: `Resolver blocker: ${blockingDiag.kind}`,
      filePath: graph.filePath,
    });
    return { emittedCases, diagnostics };
  }

  const librarySlug = slugify(cel.library.name);

  // Build fact map.
  const facts = new Map<string, CELFact>();
  for (const s of cel.statements) {
    if (s.type === "CELFact") facts.set(s.name, s);
  }

  // #189 — id-collision backstop: the CEL lane has no closure invariant, so track every written relative path
  // `<outputPath>/<id>.json` across the whole emit and refuse a duplicate (which would silently overwrite on disk /
  // collapse a golden Map) BEFORE keeping the offending case.
  const writtenPaths = new Set<string>();

  for (const s of cel.statements) {
    if (s.type !== "CELCase") continue;
    const c = s;
    // REFACTOR:grounded (#320): a failed authored date cannot fall back or emit a partial case.
    const caseDates = resolveCaseFactDates(c, facts, now);
    if (caseDates.diagnostics.length > 0) {
      diagnostics.push(
        ...caseDates.diagnostics.map(
          (d): EmitDiagnostic => ({
            ...d,
            severity: "error",
            caseSlug: slugify(c.name),
            filePath: graph.filePath,
          }),
        ),
      );
      continue;
    }
    const ctx: EmitContext = {
      graph,
      publications,
      facts,
      c,
      caseSlug: slugify(c.name),
      librarySlug,
      libraryName: cel.library.name,
      patientCompartmentId: "",
      anchors: caseDates.anchors,
      factDates: caseDates.dates,
      emittedIds: new Map(),
      diagnostics: [],
    };

    const emitted = emitCase(ctx);
    diagnostics.push(...ctx.diagnostics);
    if (!emitted || ctx.publicationFailed) continue;

    // REFACTOR:grounded — generated identifiers and explicit codes also carry systems.
    // Refuse the whole affected case. Historical inputs remain readable by CRE.
    if (purpose === "publish" && preparation.systemMaxLength !== undefined) {
      const problems = emittedSystemErrors(emitted.resources.map(r => ({
        resource: r.body, relativePath: `${r.outputPath}/${r.id}.json`,
      })), preparation.systemMaxLength);
      if (problems.length) {
        for (const problem of problems) diagnostics.push({
          kind: "system-length-exceeded", severity: "error", message: problem.message,
          caseSlug: ctx.caseSlug, filePath: graph.filePath, location: c.location,
        });
        continue;
      }
    }

    // Check the case's resource paths for collisions before keeping it (source-atomic: reject the whole case).
    const keys = emitted.resources.map((r) => `${r.outputPath}/${r.id}.json`);
    const collision =
      keys.find((k) => writtenPaths.has(k)) ?? keys.find((k, i) => keys.indexOf(k) !== i);
    if (collision) {
      diagnostics.push({
        kind: "id-collision",
        severity: "error",
        message: `Case "${c.name}" produces a duplicate output path "${collision}"; skipped to avoid a silent overwrite.`,
        caseSlug: ctx.caseSlug,
        filePath: graph.filePath,
        // REFACTOR:grounded (#320, review 556): distinguish colliding cases even with identical names.
        location: c.location,
      });
      continue;
    }
    for (const k of keys) writtenPaths.add(k);
    emittedCases.push(emitted);
  }

  return { emittedCases, diagnostics };
}

/**
 * REFACTOR:grounded (#320, review 556): authoring validation and CRE use the writer's actual
 * output-path collisions. The cheap scan is deliberately conservative: Patient fact references,
 * unsupported facts, and different resource types can share a potential key without a collision.
 * Only one read-only emit runs when needed; no validation call or filesystem write occurs here.
 */
export function celIdentityDiagnostics(
  graph: ResolvedCelGraph,
  opts?: EmitCelOptions,
): EmitDiagnostic[] {
  const cel = graph.cel;
  if (!cel) return [];
  const potentialPaths = new Set<string>();
  let needsCollisionPreflight = false;
  for (const c of cel.statements) {
    if (c.type !== "CELCase") continue;
    const subject = c.body.find((b) => b.type === "CELSubjectField");
    if (!subject || subject.type !== "CELSubjectField") continue;
    const compartment = celCaseCompartmentId(cel.library.name, c.name, subject.factName);
    for (const ref of c.body) {
      if (
        ref.type !== "CELSubjectField" &&
        ref.type !== "CELFactRefField" &&
        ref.type !== "CELEncounterField"
      )
        continue;
      const key = `${compartment}/${celResourceId(cel.library.name, c.name, ref.factName)}`;
      if (potentialPaths.has(key)) needsCollisionPreflight = true;
      potentialPaths.add(key);
    }
  }
  return needsCollisionPreflight
    ? projectCasesForEvaluation(graph, opts).diagnostics.filter((d) => d.kind === "id-collision")
    : [];
}
