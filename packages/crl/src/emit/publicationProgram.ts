import { isValidFhirTemporal } from "../cel/temporal";
import type { Concept, CRL, Location, ReferenceName } from "../ast/types";
import { bmiRetirementReason } from "../template-match/bmiPublication";
import { systemIdentityErrors } from "../fhir-emitter/systemIdentity";
import type { CRLError } from "../types/errors";
import { localCodeSystemUrl, caseFeatureUrlFromPolicyId } from "../fhir-emitter/slug";
import { resolveAnswerDomain } from "./answerDomain";
import { emittedValueSetUrl } from "../fhir-emitter/valueSet";
import { matchNarrative } from "../template-match/matcher";
import { publicationCodeKey, normalizePublicationCodes, readFinitePublicationTerminology } from "./publicationDomain";
import type { PublicationCandidate } from "./publicationSelection";
import { publicationSourceAdmissionReason, type PublicationSource } from "./publicationSource";
import { readGenderProjection } from "./publicationGender";
import { readAgeProjection } from "./publicationAge";
import { readPublicationBMI } from "./publicationBMI";
import { readPublicationAnyMembership } from "../template-match/anyMembership";
import { readPublicationQuantity, publicationQuantityThresholdError, publicationQuantityUnitsCompatible } from "./publicationQuantity";

import {
  createPublicationContext,
  type PublicationContext,
  type QualifiedConceptIdentity,
  type PublicationArtifactIdentity,
  type PublicationLibrary,
  type PublicationPackageIdentity,
} from "./publicationContext";

// REFACTOR:grounded (#320, review 560): opt-in admission uses the raw declaration.
// Older lowering families are implementation history, not the meaning of this form.
export interface PublicationDescriptor {
  readonly identity: QualifiedConceptIdentity;
  readonly conceptId: string;
  readonly localContributorId?: string;
  readonly localCode?: PublicationCode;
  readonly title: string;
  readonly profileUrl?: string;
  readonly resourceType: "Observation";
  readonly valueType: PublicationValueType;
  readonly quantityUnit?: string;
  readonly valueElement: "value";
  readonly selector: { readonly kind: "mostRecent"; readonly equalTime: "error" | "preferLocal" };
  readonly valueDomain?: readonly PublicationCode[];
  readonly answerOptions?: { readonly valueSetUrl: string; readonly codes: readonly PublicationCode[] };
  readonly guardQualification?: { readonly domain: readonly PublicationCode[]; readonly qualifying: readonly PublicationCode[] };
  readonly producer?: PublicationProducer;
  readonly sources?: readonly PublicationSource[];
}

export type PublicationValueType = "boolean" | "string" | "dateTime" | "CodeableConcept" | "Quantity";

/** REFACTOR:grounded: an explicitly bound answer domain supplies the authored guard interpretation.
 * Other coded publications still need an explicit membership predicate. */
export function isPublicationAnswerGuard(concept: Readonly<Concept>): boolean {
  return publicationAdmissionReason(concept) === undefined && concept.valueTypes[0] === "CodeableConcept" &&
    concept.valueFrom !== undefined && concept.valueDomain?.terms.length === 1 &&
    concept.valueDomain.terms[0].type === "AnswerOptionsDomainTerm";
}

export function supportsPublicationGuard(descriptor: PublicationDescriptor): boolean {
  return descriptor.valueType === "boolean" || descriptor.guardQualification !== undefined;
}
// REFACTOR:grounded (#322): presence is defined only for these answer types.
export interface PublicationHasValueProducer {
  readonly kind: "hasValue";
  readonly producerId: string;
  readonly operand: QualifiedConceptIdentity;
  readonly operandValueType: PublicationValueType;
}
export interface PublicationCode { readonly system: string; readonly code: string }
export interface PublicationMembershipProducer {
  readonly kind: "membership";
  readonly producerId: string;
  readonly operand: QualifiedConceptIdentity;
  readonly domain: readonly PublicationCode[];
  readonly qualifying: readonly PublicationCode[];
}
export interface PublicationThresholdProducer {
  readonly kind: "quantityThreshold";
  readonly producerId: string;
  readonly operand: QualifiedConceptIdentity;
  readonly threshold: { readonly value: number; readonly unit: string };
  readonly comparison: "at-least" | "at-most";
}

// REFACTOR:grounded (#320, plan589): ordered dependencies and validity are distinct.
export interface PublicationBMIProducer {
  readonly kind: "bodyMassIndex";
  readonly producerId: string;
  readonly operands: readonly [QualifiedConceptIdentity, QualifiedConceptIdentity];
  readonly validityOperand: 0 | 1;
}
export interface PublicationAnyMembershipProducer {
  readonly kind: "anyMembership";
  // REFACTOR:grounded — this mode belongs to the authored operation, never a global null policy.
  readonly availableValuesOnly: boolean;
  readonly producerId: string;
  readonly operands: readonly QualifiedConceptIdentity[];
  readonly domains: readonly (readonly PublicationCode[])[];
  readonly qualifying: readonly PublicationCode[];
  readonly validityOperand: number;
}
export type PublicationProducer = PublicationMembershipProducer | PublicationThresholdProducer | PublicationBMIProducer | PublicationHasValueProducer | PublicationAnyMembershipProducer;
export function publicationProducerOperands(p: PublicationProducer | undefined): readonly QualifiedConceptIdentity[] {
  return p === undefined ? [] : p.kind === "bodyMassIndex" || p.kind === "anyMembership" ? p.operands : [p.operand];
}

// REFACTOR:grounded (#320, plan587): unary comparison contributes its own Boolean record.
export function readPublicationThreshold(concept: Readonly<Concept>): { operand: ReferenceName; threshold: { value: number; unit: string }; comparison: "at-least" | "at-most"; location: Location } | undefined {
  if (concept.definition?.type !== "DefinitionIsDefinition") return undefined;
  const call = matchNarrative(concept.definition.body);
  if (!call.known || call.args.length !== 2) return undefined;
  const comparison = call.pattern === "AtLeast" ? "at-least" : call.pattern === "AtMost" ? "at-most" : undefined;
  if (comparison === undefined) return undefined;
  const [operand, threshold] = call.args;
  if (operand.type !== "ConceptRefArg" || threshold.type !== "QuantityArg") return undefined;
  return { operand: operand.library === undefined ? operand.value : { type: "QualifiedReference", libraryName: operand.library, name: operand.value, location: operand.location },
    threshold: { value: threshold.value, unit: threshold.unit }, comparison, location: call.location };
}

// REFACTOR:grounded (#322): only the exact unary selected-value presence form is admitted.
export function readPublicationHasValue(concept: Readonly<Concept>): { operand: ReferenceName; location: Location } | undefined {
  if (concept.definition?.type !== "DefinitionIsDefinition") return undefined;
  const call = matchNarrative(concept.definition.body);
  if (!call.known || call.pattern !== "HasValue" || call.args.length !== 1) return undefined;
  const operand = call.args[0];
  if (operand.type !== "ConceptRefArg") return undefined;
  return { operand: operand.library === undefined ? operand.value : { type: "QualifiedReference", libraryName: operand.library, name: operand.value, location: operand.location }, location: call.location };
}

// REFACTOR:grounded (#322, review783): inspect syntax tokens, including pipelines/projections,
// never words inside quoted names. No unsupported occurrence may fall through to the legacy catalog.
export function publicationHasValueFormError(concept: Readonly<Concept>): string | undefined {
  const contains = (node: unknown): boolean => {
    if (Array.isArray(node)) return node.some((_, i) => ["has", "a", "value"].every((word, j) => node[i + j]?.type === "NWord" && node[i + j].value.toLowerCase() === word)) || node.some(contains);
    return node !== null && typeof node === "object" && Object.values(node).some(contains);
  };
  const projection = (concept.representations ?? []).some(r => contains(r.valueProjection));
  if (!projection && !contains(concept.definition)) return undefined;
  if (!projection && readPublicationHasValue(concept) !== undefined && concept.shapeReduction !== undefined && concept.shape === "Record" && concept.conceptType === "Observation" && concept.valueTypes.length === 1 && concept.valueTypes[0] === "boolean") return undefined;
  return 'Has-value requires an exact definition on a Record/Observation/boolean with separate shape reduction is most recent; it is not a pipeline or projection stage.';
}

export function hasLocalPublicationContribution(descriptor: PublicationDescriptor): descriptor is PublicationDescriptor & {
  readonly localCode: PublicationCode; readonly localContributorId: string;
} {
  return descriptor.localCode !== undefined && descriptor.localContributorId !== undefined;
}

export interface PublicationMembershipSyntax {
  readonly operand: ReferenceName;
  readonly predicate: { readonly kind: "qualifying" } | { readonly kind: "terminology"; readonly reference: ReferenceName };
  readonly location: Location;
}

/** Exact unary production only; a legacy pipeline containing membership is not admitted by this helper. */
export function readPublicationMembership(concept: Readonly<Concept>): PublicationMembershipSyntax | undefined {
  if (concept.definition?.type !== "DefinitionIsDefinition") return undefined;
  const call = matchNarrative(concept.definition.body);
  if (!call.known || call.pattern !== "Membership" || call.args.length !== 2) return undefined;
  const [operand, predicate] = call.args;
  if (operand.type !== "ConceptRefArg") return undefined;
  const ref = (arg: { value: string; library?: string; location: Location }): ReferenceName =>
    arg.library === undefined ? arg.value : { type: "QualifiedReference", libraryName: arg.library, name: arg.value, location: arg.location };
  const term = predicate.type === "SubsetRefArg" && predicate.value === "qualifying"
    ? { kind: "qualifying" as const }
    : predicate.type === "TerminologyRefArg" ? { kind: "terminology" as const, reference: ref(predicate) } : undefined;
  return term === undefined ? undefined : { operand: ref(operand), predicate: term, location: call.location };
}

export interface PublicationNodeBinding {
  readonly descriptor: PublicationDescriptor;
  readonly role: "retrieve" | "public" | "interface";
  /** Physical source bindings, requalified independently of immutable semantic descriptors. */
  readonly sourceReferences?: readonly ReferenceName[];
  readonly source?: PublicationSource;
}

// FHIR R4 ObservationStatus value domain. Valid statuses do not supply a hidden final-only filter;
// the two explicit invalidation states below still require an eligibility/retraction policy.
export const PUBLICATION_OBSERVATION_STATUSES = Object.freeze([
  "registered", "preliminary", "final", "amended", "corrected", "cancelled", "entered-in-error", "unknown",
] as const);

export type PublicationLookup =
  | { readonly kind: "publication"; readonly descriptor: PublicationDescriptor }
  | { readonly kind: "legacy" }
  | { readonly kind: "error"; readonly diagnostic: CRLError };

export interface PublicationProgram {
  readonly declarations: PublicationContext;
  readonly diagnostics: readonly CRLError[];
  readonly warnings: readonly PublicationWarning[];
  readonly descriptors: readonly PublicationDescriptor[];
  get(identityKey: string): PublicationDescriptor | undefined;
  lookup(fromSourceIdentity: string, ref: ReferenceName, location?: Location): PublicationLookup;
}

// REFACTOR:grounded (#320, review 563): CRL diagnostic coordinates retain their owning source
// across CEL consumers. Portable semantic identity is unaffected by this local navigation metadata.
export interface PublicationWarning extends CRLError {
  readonly sourceIdentity: string;
  readonly filePath?: string;
}

/** Pure declaration check shared with authoring validation; artifact metadata is checked separately. */
export function publicationAdmissionReason(concept: Readonly<Concept>): string | undefined {
  if (concept.shapeReduction === undefined) return "No shape reduction was authored.";
  if (concept.shape !== "Record") return "This shape reduction currently requires explicit `shape is Record`.";
  // REFACTOR:grounded (#320, plan587): a selected measurement retains its Quantity and metadata.
  if (concept.conceptType !== "Observation" || concept.valueTypes.length !== 1 || !["boolean", "string", "dateTime", "CodeableConcept", "Quantity"].includes(concept.valueTypes[0]))
    return "This publication slice supports Observation with exactly one boolean, text (FHIR string), dateTime, CodeableConcept or Quantity value type.";
  const hasValue = readPublicationHasValue(concept);
  const membership = readPublicationMembership(concept);
  const threshold = readPublicationThreshold(concept);
  const bmi = readPublicationBMI(concept);
  const anyMembership = readPublicationAnyMembership(concept);
  if (concept.code !== undefined && concept.code.trim().length === 0) return "A local `code is` must be nonempty.";
  if (concept.definition !== undefined && hasValue === undefined && membership === undefined && threshold === undefined && bmi === undefined && anyMembership === undefined)
    return "Supported production is selected-value presence, selected-value membership, Quantity at least or at most thresholds, or body mass index with an explicit validity operand; other definitions cannot be ignored.";
  // REFACTOR:grounded (#320, plan585): an age calculation needs no invented answer identity.
  if (concept.code === undefined && hasValue === undefined && membership === undefined && threshold === undefined && bmi === undefined && anyMembership === undefined && concept.representations.length === 0) return "A publication requires a local code or an admitted producer/source.";
  const sourceReason = publicationSourceAdmissionReason(concept);
  if (sourceReason !== undefined) return sourceReason;
  if (hasValue !== undefined && concept.valueTypes[0] !== "boolean") return "Has-value produces an Observation with a boolean value.";
  if (membership !== undefined && concept.valueTypes[0] !== "boolean") return "Membership produces an Observation with a boolean value.";
  if (anyMembership !== undefined && concept.valueTypes[0] !== "boolean") return "Aggregate membership produces an Observation with a boolean value.";
  if (threshold !== undefined && concept.valueTypes[0] !== "boolean") return "A quantity comparison produces an Observation with a boolean value.";
  if (bmi !== undefined && concept.valueTypes[0] !== "Quantity") return "Body mass index produces an Observation with a Quantity value.";
  if (concept.valueElement !== undefined && concept.valueElement.path !== "value")
    return "An Observation<boolean> publication reads its `value` element.";
  if (concept.valueFrom !== undefined && concept.valueTypes[0] !== "CodeableConcept")
    return "Coded answer domains are not part of the Boolean publication slice.";
  if (concept.valueTypes[0] === "CodeableConcept" && concept.valueDomain === undefined)
    return "A selected CodeableConcept publication requires an explicit `value domain is` clause.";
  if (concept.valueTypes[0] !== "CodeableConcept" && concept.valueDomain !== undefined)
    return "An interpreted value domain belongs only to a CodeableConcept publication.";
  if (concept.shapeReduction.kind !== "mostRecent" || !["error", "preferLocal"].includes(concept.shapeReduction.equalTime))
    return "This publication slice supports most-recent selection and the authored local equal-time preference.";
  return undefined;
}

export function isLocalBooleanPublication(concept: Readonly<Concept> | undefined): boolean {
  return concept !== undefined && concept.shapeReduction !== undefined && concept.valueTypes[0] === "boolean" &&
    concept.code !== undefined && concept.definition === undefined && publicationAdmissionReason(concept) === undefined;
}

function diagnostic(message: string, location?: Location, kind = "publication-unsupported-form"): CRLError {
  return { type: "Validation", kind, message, line: location?.start.line ?? 1, column: location?.start.column ?? 0 };
}

export function preparePublicationProgram(declarations: PublicationContext): PublicationProgram {
  // REFACTOR:grounded — validate the whole closure before lowering discards source identities.
  const systemErrors = systemIdentityErrors(declarations.getLibraries());
  const byIdentity = new Map<string, PublicationDescriptor>();
  const rejected = new Map<string, CRLError>();
  const diagnostics: CRLError[] = [...systemErrors];
  const warnings: PublicationWarning[] = [];
  const visiting = new Set<string>();
  const finiteTerms = new Map<string, readonly PublicationCode[]>();
  const offeredSets = new Map<string, readonly PublicationCode[]>();
  const normalized = normalizePublicationCodes;
  const fail = (message: string, location: Location | undefined, kind: string): never => {
    throw diagnostic(message, location, kind);
  };
  // REFACTOR:grounded (#328): resolve the producer's actual operand owner, never a global same-name concept.
  const checkQuestionUnit = (owner: PublicationLibrary, operand: Readonly<Concept>, expected: string, consumer: string, location: Location): void => {
    const declared = operand.quantityUnit;
    if (declared !== undefined && !publicationQuantityUnitsCompatible(declared, expected))
      fail(`Quantity type unit '${declared}' for "${owner.libraryName}"."${operand.name}" is not supported for ${consumer}; requires units compatible with '${expected}'.`, location, "publication-quantity-unit-incompatible");
  };
  const finiteTerminology = (owner: string, ref: ReferenceName, location: Location): { key: string; codes: readonly PublicationCode[] } => {
    const hit = declarations.lookupTerminology(owner, ref, location);
    if (hit.kind !== "hit") return fail(`Value terminology cannot resolve in its owning scope: ${hit.kind}.`, location, "publication-domain-resolution");
    const cached = finiteTerms.get(hit.identity.key);
    if (cached !== undefined) return { key: hit.identity.key, codes: cached };
    const result = readFinitePublicationTerminology(hit.node);
    if (result.kind === "error") return fail(result.message, result.location ?? location, result.code);
    finiteTerms.set(hit.identity.key, result.codes);
    return { key: hit.identity.key, codes: result.codes };
  };
  const offered = (library: PublicationLibrary, concept: Readonly<Concept>): readonly PublicationCode[] => {
    if (concept.valueFrom === undefined) return [];
    const key = JSON.stringify([library.sourceIdentity, concept.name]);
    const cached = offeredSets.get(key);
    if (cached !== undefined) return cached;
    const hit = declarations.lookupTerminology(library.sourceIdentity, concept.valueFrom.terminologyName, concept.valueFrom.location);
    if (hit.kind !== "hit") return fail("The answer ValueSet cannot resolve in its owning scope.", concept.valueFrom.location, "publication-domain-resolution");
    const answer = resolveAnswerDomain(concept.valueFrom, hit.node);
    if (answer.kind === "error") return fail(answer.message, answer.location ?? concept.valueFrom.location, answer.code);
    const result = normalized(answer.members);
    offeredSets.set(key, result);
    return result;
  };
  const domainFor = (library: PublicationLibrary, concept: Readonly<Concept>): readonly PublicationCode[] => {
    const codes: PublicationCode[] = [];
    const terms = new Set<string>();
    for (const term of concept.valueDomain?.terms ?? []) {
      const resolved = term.type === "AnswerOptionsDomainTerm"
        ? { key: "answer-options", codes: offered(library, concept) }
        : finiteTerminology(library.sourceIdentity, term.terminologyName, term.location);
      if (terms.has(resolved.key)) return fail("A value domain repeats the same resolved term.", term.location, "publication-domain-duplicate-term");
      if (resolved.codes.length === 0) return fail("The answer-options domain term requires a finite nonempty offered answer set.", term.location, "publication-domain-answer-options");
      terms.add(resolved.key);
      codes.push(...resolved.codes);
    }
    const domain = normalized(codes);
    const keys = new Set(domain.map(publicationCodeKey));
    if (domain.length === 0) return fail("The interpreted value domain must be explicitly finite and nonempty.", concept.valueDomain?.location ?? concept.location, "publication-domain-not-finite");
    if (offered(library, concept).some((code) => !keys.has(publicationCodeKey(code))))
      return fail("Every offered answer must belong to the interpreted value domain.", concept.valueFrom?.location ?? concept.location, "publication-domain-answer-coverage");
    return domain;
  };
  const prepare = (library: PublicationLibrary, concept: Readonly<Concept>): PublicationDescriptor | undefined => {
    const hit = declarations.lookupConcept(library.sourceIdentity, concept.name, concept.location);
    if (hit.kind !== "hit") {
      diagnostics.push(diagnostic(`Cannot resolve publication "${concept.name}": ${hit.kind}.`, concept.location, "publication-declaration-resolution"));
      return undefined;
    }
    if (byIdentity.has(hit.identity.key)) return byIdentity.get(hit.identity.key);
    if (rejected.has(hit.identity.key)) return undefined;
    if (visiting.has(hit.identity.key)) return fail(`Publication dependency cycle at "${concept.name}".`, concept.location, "publication-dependency-cycle");
    visiting.add(hit.identity.key);
    try {
      const reason = publicationAdmissionReason(concept);
      if (reason !== undefined) fail(`Concept "${concept.name}": ${reason}`, concept.shapeReduction?.location, "publication-unsupported-form");
      const base = library.artifact.canonicalBase;
      if (base === undefined || base.trim() === "") fail(`Concept "${concept.name}" requires the owning canonical URL base for its identity.`, concept.location, "missing-canonical-url-base");
      const localCode = concept.code === undefined ? undefined : Object.freeze({
        system: localCodeSystemUrl(base!, library.artifact.localDomainId ?? library.libraryName, library.artifact.systemMaxLength), code: concept.code.trim(),
      });
      const portableTuple = [base, library.artifact.policyId ?? null, library.libraryName,
        library.packageIdentity?.name ?? null, library.packageIdentity?.version ?? null, concept.name];
      const conceptId = localCode === undefined ? `crl:concept:v1:${encodeURIComponent(JSON.stringify(portableTuple))}`
        : `${localCode.system}#${encodeURIComponent(localCode.code)}`;
      const valueDomain = concept.valueTypes[0] === "CodeableConcept" ? domainFor(library, concept) : undefined;
      // REFACTOR:grounded (#320, review 564): prepare every declared source before lowering.
      if (localCode !== undefined && concept.representations.length > 0 && !library.artifact.policyId)
        fail("A source-produced Case Feature requires an owning policy identity.", concept.location, "publication-source-profile-required");
      const sources = concept.representations.map((rep, index): PublicationSource => {
        const contributorId = `crl:source:v1:${encodeURIComponent(JSON.stringify([...portableTuple, ["source", index]]))}`;
        const gender = readGenderProjection(rep);
        if (gender) {
          const mappings = gender.map(m => {
            const codes = finiteTerminology(library.sourceIdentity, m.terminology, rep.location).codes;
            if (codes.length !== 1) fail("Each administrative gender mapping requires a singleton terminology.", rep.location, "publication-gender-mapping");
            const answer = codes[0];
            if (!answer || !valueDomain?.some(c => publicationCodeKey(c) === publicationCodeKey(answer)))
              fail("Administrative gender mapping outputs must belong to the concept value domain.", rep.location, "publication-gender-mapping");
            return Object.freeze({ gender: m.gender, answer });
          });
          return Object.freeze({ kind: "patientGender", contributorId, mappings: Object.freeze(mappings) });
        }
        const age = readAgeProjection(rep);
        if (age) return Object.freeze({ ...age, contributorId });
        const common = { contributorId, terminology: rep.terminologyName!,
          codes: finiteTerminology(library.sourceIdentity, rep.terminologyName!, rep.location).codes };
        return rep.conceptType === "Observation"
          ? Object.freeze({ kind: "observationValue", valueType: concept.valueTypes[0] as "Quantity" | "CodeableConcept", ...common })
          : concept.valueTypes[0] === "CodeableConcept" && (rep.conceptType === "ServiceRequest" || rep.conceptType === "MedicationRequest")
          // REFACTOR:grounded (859): typed request datum projection, independent of answerability.
          ? Object.freeze({ kind: "requestCode", resourceType: rep.conceptType, ...common })
          : Object.freeze({ kind: "serviceRequestWitness", ...common });
      });
      let answerOptions: PublicationDescriptor["answerOptions"];
      let guardQualification: PublicationDescriptor["guardQualification"];
      // REFACTOR:grounded (#320, 615): only named answer ValueSets are supported.
      if (concept.valueFrom !== undefined) {
        const term = declarations.lookupTerminology(library.sourceIdentity, concept.valueFrom.terminologyName, concept.valueFrom.location);
        if (term.kind !== "hit") fail("The offered answer terminology cannot resolve.", concept.valueFrom.location, "publication-domain-resolution");
        else {
          if (!term.library.artifact.canonicalBase || !term.library.artifact.policyId)
            fail("An offered terminology requires its owning canonical base and policy identity for FHIR publication.", concept.valueFrom.location, "publication-answer-identity-missing");
          answerOptions = Object.freeze({ valueSetUrl: emittedValueSetUrl(term.node as import("../ast/types").Terminology,
            term.library.artifact.canonicalBase!, term.library.artifact.policyId!), codes: offered(library, concept) });
          if (isPublicationAnswerGuard(concept)) {
            const answer = resolveAnswerDomain(concept.valueFrom, term.node);
            if (answer.kind === "error") return fail(answer.message, answer.location, answer.code);
            guardQualification = Object.freeze({ domain: valueDomain!, qualifying: normalized(answer.qualifying) });
          }
        }
      }
      if (concept.valueFrom && !concept.valueFrom.notQualifying?.length) warnings.push(Object.freeze({
        ...diagnostic(`No nonqualifying answers are declared for "${concept.name}". Every answer in the referenced ValueSet will qualify.`, concept.valueFrom.location, "answer-options-all-qualifying"),
        sourceIdentity: library.sourceIdentity,
        ...(library.filePath === undefined ? {} : { filePath: library.filePath }),
      }));
      const syntax = readPublicationMembership(concept);
      let producer: PublicationProducer | undefined;
      if (syntax !== undefined) {
        // REFACTOR:grounded (#320, code review 563): a coded computation promises
        // its own CF profile. Missing metadata cannot silently make it uncoded-like.
        if (localCode !== undefined && !library.artifact.policyId)
          return fail("A coded membership producer requires an owning policy identity to publish its Case Feature profile.", concept.location, "publication-producer-profile-identity-missing");
        const operand = declarations.lookupConcept(library.sourceIdentity, syntax.operand, syntax.location);
        if (operand.kind !== "hit") return fail(`Membership operand cannot resolve: ${operand.kind}.`, syntax.location, "publication-reference-resolution");
        if (operand.node.shapeReduction === undefined) return fail("Membership production requires an explicitly selected Record publication operand; legacy operands are not silently migrated.", syntax.location, "publication-membership-operand-unsupported");
        const prepared = prepare(operand.library, operand.node);
        if (prepared === undefined) return fail("Membership operand preparation failed.", syntax.location, "publication-dependency-failed");
        if (prepared.valueType !== "CodeableConcept" || prepared.valueDomain === undefined)
          return fail("Membership consumes a CodeableConcept-valued publication, not a Boolean producer result.", syntax.location, "publication-membership-operand-unsupported");
        const domain = prepared.valueDomain;
        let qualifying: readonly PublicationCode[];
        if (syntax.predicate.kind === "terminology") qualifying = finiteTerminology(library.sourceIdentity, syntax.predicate.reference, syntax.location).codes;
        else {
          const valueFrom = operand.node.valueFrom;
          if (!valueFrom) return fail("`in qualifying` requires a named answer ValueSet on its operand.", syntax.location, "publication-membership-answer-options-required");
          const term = declarations.lookupTerminology(operand.library.sourceIdentity, valueFrom.terminologyName, valueFrom.location);
          if (term.kind !== "hit") return fail("The operand's answer ValueSet cannot resolve.", syntax.location, "publication-domain-resolution");
          const answer = resolveAnswerDomain(valueFrom, term.node);
          if (answer.kind === "error") return fail(answer.message, answer.location, answer.code);
          const offeredKeys = new Set(answer.members.map(publicationCodeKey));
          if (domain.length !== offeredKeys.size || domain.some((code) => !offeredKeys.has(publicationCodeKey(code))))
            return fail("`in qualifying` requires the interpreted domain to equal the offered answer ValueSet.", syntax.location, "publication-membership-domain-coverage");
          qualifying = normalized(answer.qualifying);
        }
        const domainKeys = new Set(domain.map(publicationCodeKey));
        if (qualifying.some((code) => !domainKeys.has(publicationCodeKey(code))))
          return fail("Every qualifying code must belong to the operand's interpreted domain.", syntax.location, "publication-membership-domain-coverage");
        if (syntax.predicate.kind === "terminology" && qualifying.length === domain.length) warnings.push(Object.freeze({
          ...diagnostic(`Membership producer "${concept.name}" has no negative value in its explicit domain.`, syntax.location, "publication-membership-no-negative-domain"),
          sourceIdentity: library.sourceIdentity,
          ...(library.filePath === undefined ? {} : { filePath: library.filePath }),
        }));
        producer = Object.freeze({ kind: "membership", producerId: `crl:producer:v1:${encodeURIComponent(JSON.stringify([...portableTuple, ["membership", 0]]))}`,
          operand: prepared.identity, domain, qualifying: normalized(qualifying) });
      }
      // REFACTOR:grounded (#322): resolve the selected operand in its owning scope, never raw retrieval.
      const aggregate = readPublicationAnyMembership(concept);
      if (aggregate !== undefined) {
        if (localCode !== undefined && !library.artifact.policyId) return fail("A coded producer requires an owning policy identity.", concept.location, "publication-producer-profile-identity-missing");
        const inputs: PublicationDescriptor[] = [];
        for (const ref of aggregate.operands) {
          const hit = declarations.lookupConcept(library.sourceIdentity, ref.value, ref.location);
          if (hit.kind !== "hit") return fail("Aggregate membership operand cannot resolve.", ref.location, "publication-reference-resolution");
          if (hit.node.shapeReduction === undefined) return fail("Aggregate membership requires explicitly selected operands.", ref.location, "publication-membership-operand-unsupported");
          const prepared = prepare(hit.library, hit.node);
          if (!prepared) return fail("Aggregate membership operand preparation failed.", ref.location, "publication-dependency-failed");
          if (prepared.valueType !== "CodeableConcept" || !prepared.valueDomain) return fail("Aggregate membership requires CodeableConcept operands with finite domains.", ref.location, "publication-membership-operand-unsupported");
          if (inputs.some(p => p.identity.key === prepared.identity.key)) return fail("Aggregate membership operands must be distinct.", ref.location, "publication-duplicate-operand");
          inputs.push(prepared);
        }
        const anchor = declarations.lookupConcept(library.sourceIdentity, aggregate.validity.value, aggregate.validity.location);
        const validityOperand = anchor.kind === "hit" ? inputs.findIndex(p => p.identity.key === anchor.identity.key) : -1;
        if (validityOperand < 0) return fail("Aggregate validity must name one of its resolved operands.", aggregate.validity.location, "publication-validity-operand-unsupported");
        const qualifying = finiteTerminology(library.sourceIdentity, aggregate.terminology.value, aggregate.terminology.location).codes;
        const domains = inputs.map(p => p.valueDomain!);
        // REFACTOR:grounded — admit targets across the union; interpretation still uses each input's own domain.
        const domainKeys = new Set(domains.flatMap(domain => domain.map(publicationCodeKey)));
        if (qualifying.some(code => !domainKeys.has(publicationCodeKey(code))))
          return fail("Every qualifying code must belong to at least one operand domain.", aggregate.terminology.location, "publication-membership-domain-coverage");
        producer = Object.freeze({ kind: "anyMembership", availableValuesOnly: aggregate.availableValuesOnly,
          producerId: `crl:producer:v1:${encodeURIComponent(JSON.stringify([...portableTuple, [aggregate.availableValuesOnly ? "anyAvailableMembership" : "anyMembership", 0]]))}`,
          operands: Object.freeze(inputs.map(p => p.identity)), domains: Object.freeze(domains), qualifying: normalized(qualifying), validityOperand });
      }
      const presence = readPublicationHasValue(concept);
      if (presence !== undefined) {
        if (localCode !== undefined && !library.artifact.policyId) return fail("A coded producer requires an owning policy identity.", concept.location, "publication-producer-profile-identity-missing");
        const operand = declarations.lookupConcept(library.sourceIdentity, presence.operand, presence.location);
        if (operand.kind !== "hit") return fail("Has-value operand cannot resolve.", presence.location, "publication-reference-resolution");
        if (operand.node.shapeReduction === undefined) return fail("Has-value requires an explicitly selected Record operand.", presence.location, "publication-has-value-operand-unsupported");
        const prepared = prepare(operand.library, operand.node);
        if (prepared === undefined) return fail("Has-value operand preparation failed.", presence.location, "publication-dependency-failed");
        if (!["boolean", "string", "dateTime", "CodeableConcept", "Quantity"].includes(prepared.valueType))
          return fail("Has-value supports selected boolean, text, dateTime, CodeableConcept or Quantity answers; presence is not defined for this type.", presence.location, "publication-has-value-operand-unsupported");
        producer = Object.freeze({ kind: "hasValue", producerId: `crl:producer:v1:${encodeURIComponent(JSON.stringify([...portableTuple, ["hasValue", 0]]))}`,
          operand: prepared.identity, operandValueType: prepared.valueType });
      }
      const comparison = readPublicationThreshold(concept);
      if (comparison !== undefined) {
        if (localCode !== undefined && !library.artifact.policyId) return fail("A coded producer requires an owning policy identity.", concept.location, "publication-producer-profile-identity-missing");
        const hit = declarations.lookupConcept(library.sourceIdentity, comparison.operand, comparison.location);
        if (hit.kind !== "hit") return fail("The quantity operand cannot resolve.", comparison.location, "publication-reference-resolution");
        if (hit.node.shapeReduction === undefined) return fail("Quantity comparison requires an explicitly selected Record operand.", comparison.location, "publication-quantity-operand-unsupported");
        const operand = prepare(hit.library, hit.node);
        if (operand?.valueType !== "Quantity") return fail("Quantity comparison requires a Quantity-valued publication.", comparison.location, "publication-quantity-operand-unsupported");
        const thresholdError = publicationQuantityThresholdError(comparison.threshold);
        if (thresholdError !== undefined)
          return fail(thresholdError, comparison.location, "publication-quantity-unit-unsupported");
        checkQuestionUnit(hit.library, hit.node, comparison.threshold.unit, `quantity threshold in "${library.libraryName}"."${concept.name}"`, comparison.location);
        producer = Object.freeze({ kind: "quantityThreshold", producerId: `crl:producer:v1:${encodeURIComponent(JSON.stringify([...portableTuple, ["quantityThreshold", 0]]))}`,
          operand: operand.identity, threshold: Object.freeze(comparison.threshold), comparison: comparison.comparison });
      }
      // REFACTOR:grounded (#320, plan589): prepare both selected inputs and resolve anchor identity.
      const bmi = readPublicationBMI(concept);
      if (bmi !== undefined) {
        if (localCode !== undefined && !library.artifact.policyId) return fail("A coded producer requires an owning policy identity.", concept.location, "publication-producer-profile-identity-missing");
        const operands = [bmi.weight, bmi.height].map((ref, role) => {
          const dependency = declarations.lookupConcept(library.sourceIdentity, ref, bmi.location);
          if (dependency.kind !== "hit") return fail("A BMI operand cannot resolve.", bmi.location, "publication-reference-resolution");
          if (dependency.node.shapeReduction === undefined) return fail("BMI requires explicitly selected Record operands.", bmi.location, "publication-bmi-operand-unsupported");
          const prepared = prepare(dependency.library, dependency.node);
          if (prepared?.valueType !== "Quantity") return fail("BMI requires Quantity-valued publications.", bmi.location, "publication-bmi-operand-unsupported");
          checkQuestionUnit(dependency.library, dependency.node, role === 0 ? "kg" : "m", `BMI ${role === 0 ? "weight" : "height"} input of "${library.libraryName}"."${concept.name}"`, bmi.location);
          return prepared.identity;
        }) as [QualifiedConceptIdentity, QualifiedConceptIdentity];
        const anchor = declarations.lookupConcept(library.sourceIdentity, bmi.validity, bmi.location);
        const index = anchor.kind === "hit" ? operands.findIndex(operand => operand.key === anchor.identity.key) : -1;
        if (index < 0) return fail("BMI validity must name one of its two operands.", bmi.location, "publication-bmi-validity-operand");
        checkQuestionUnit(library, concept, "kg/m2", `BMI output "${library.libraryName}"."${concept.name}"`, bmi.location);
        producer = Object.freeze({ kind: "bodyMassIndex", producerId: `crl:producer:v1:${encodeURIComponent(JSON.stringify([...portableTuple, ["bodyMassIndex", 0]]))}`,
          operands: Object.freeze(operands), validityOperand: index as 0 | 1 });
      }
      const descriptor: PublicationDescriptor = Object.freeze({ identity: hit.identity, conceptId, title: concept.name,
        ...(localCode === undefined ? {} : { localCode, localContributorId: `${conceptId}/local`,
          ...(library.artifact.policyId === undefined ? {} : { profileUrl: caseFeatureUrlFromPolicyId(base!, library.artifact.localDomainId ?? library.artifact.policyId, concept.name) }) }),
        resourceType: "Observation", valueType: concept.valueTypes[0] as PublicationValueType, valueElement: "value",
        ...(concept.quantityUnit === undefined ? {} : { quantityUnit: concept.quantityUnit }),
        selector: Object.freeze({ kind: "mostRecent", equalTime: concept.shapeReduction!.equalTime }),
        ...(valueDomain === undefined ? {} : { valueDomain }), ...(producer === undefined ? {} : { producer }),
        ...(answerOptions === undefined ? {} : { answerOptions }),
        ...(guardQualification === undefined ? {} : { guardQualification }),
        ...(sources.length === 0 ? {} : { sources: Object.freeze(sources) }),
      });
      byIdentity.set(hit.identity.key, descriptor);
      return descriptor;
    } catch (error) {
      const item = error as CRLError;
      if (item.type !== "Validation") throw error;
      rejected.set(hit.identity.key, item);
      diagnostics.push(item);
      return undefined;
    } finally { visiting.delete(hit.identity.key); }
  };
  // REFACTOR:grounded (#320, plan595): prepared closures reject old BMI even when no publication was declared.
  for (const library of declarations.getLibraries()) for (const concept of library.ast.statements) {
    if (concept.type !== "Concept") continue;
    // REFACTOR:grounded (#328): do not accept a unit facet on an unimplemented publication path.
    if (concept.quantityUnit !== undefined && !/^[\x21-\x7e]+$/.test(concept.quantityUnit))
      diagnostics.push(diagnostic("The Quantity type unit must be a nonempty code without whitespace.", concept.location, "publication-quantity-unit-type"));
    if (concept.quantityUnit !== undefined && (concept.shape !== "Record" || concept.conceptType !== "Observation" || concept.valueTypes.length !== 1 || concept.valueTypes[0] !== "Quantity" || concept.shapeReduction === undefined))
      diagnostics.push(diagnostic("A Quantity unit currently requires a selected Record/Observation/Quantity publication.", concept.location, "publication-quantity-unit-type"));
    const presenceError = publicationHasValueFormError(concept);
    if (presenceError !== undefined) { diagnostics.push(diagnostic(presenceError, concept.location, "publication-unsupported-form")); continue; }
    const retirement = bmiRetirementReason(concept);
    if (retirement !== undefined) {
      const item = diagnostic(`${library.libraryName} (${library.sourceIdentity}): ${retirement}`, concept.location, "emit-bmi-form-retired");
      diagnostics.push(item);
      const hit = declarations.lookupConcept(library.sourceIdentity, concept.name, concept.location);
      if (hit.kind === "hit") rejected.set(hit.identity.key, item);
    }
  }
  // Establish every retirement before recursive preparation, independent of declaration order.
  for (const library of systemErrors.length ? [] : declarations.getLibraries()) for (const concept of library.ast.statements) {
    if (concept.type !== "Concept") continue;
    if (concept.shapeReduction !== undefined && concept.__publication === undefined) prepare(library, concept);
  }
  return Object.freeze({
    declarations,
    diagnostics: Object.freeze(diagnostics),
    warnings: Object.freeze(warnings),
    descriptors: Object.freeze([...byIdentity.values()]),
    get: (key: string): PublicationDescriptor | undefined => byIdentity.get(key),
    lookup(fromSourceIdentity: string, ref: ReferenceName, location?: Location): PublicationLookup {
      const hit = declarations.lookupConcept(fromSourceIdentity, ref, location);
      if (hit.kind !== "hit") return { kind: "error", diagnostic: diagnostic(`Publication reference cannot resolve: ${hit.kind}.`, location, "publication-reference-resolution") };
      const error = rejected.get(hit.identity.key);
      if (error !== undefined) return { kind: "error", diagnostic: error };
      const descriptor = byIdentity.get(hit.identity.key);
      return descriptor === undefined ? { kind: "legacy" } : { kind: "publication", descriptor };
    },
  });
}

/** Single raw AST entry; layered callers must pass the original prepared program instead. */
export function prepareSingleLibraryPublication(
  ast: CRL,
  artifact: PublicationArtifactIdentity,
  sourceIdentity = ast.library.name,
  packageIdentity?: PublicationPackageIdentity,
): PublicationProgram {
  return preparePublicationProgram(createPublicationContext({
    libraries: [{ sourceIdentity, ast, artifact,
      ...(packageIdentity === undefined ? {} : { packageIdentity }),
    }],
    resolveLibrary: () => ({ kind: "not-visible", detail: "single-library-entry" }),
  }));
}

export interface PublicationEmitScope {
  readonly program: PublicationProgram;
  readonly fromSourceIdentity: string;
  readonly renderedSourceByLibrary: ReadonlyMap<string, string>;
  publicTarget(identityKey: string): { readonly libraryName: string; readonly define: string } | undefined;
}

/** Call only in a Boolean operand position. A record reference elsewhere remains a record. */
export function publicationBooleanRead(recordExpression: string): string {
  return `FHIRHelpers.ToBoolean((${recordExpression}).value as FHIR.boolean)`;
}

/** REFACTOR:grounded (#320, plan587): local and projected measurements share wire validation. */
export function publicationResourceError(descriptor: PublicationDescriptor, resource: Record<string, unknown>):
  { kind: "error"; code: string; message: string } | undefined {
  const fail = (code: string, message: string): { kind: "error"; code: string; message: string } =>
    ({ kind: "error", code, message: descriptor.conceptId + ": " + message });
  if (resource.resourceType !== "Observation")
    return fail("publication-invalid-resource", "Expected an Observation candidate.");
  if (!PUBLICATION_OBSERVATION_STATUSES.some((status) => status === resource.status))
    return fail("publication-invalid-status", "Expected a present, valid FHIR Observation status.");
  if (resource.status === "entered-in-error" || resource.status === "cancelled")
    return fail("publication-invalidated-record", "Explicitly invalidated or cancelled candidates need an authored eligibility policy.");
  const choice = `value${descriptor.valueType === "boolean" ? "Boolean" : descriptor.valueType === "string" ? "String" : descriptor.valueType === "dateTime" ? "DateTime" : descriptor.valueType}`;
  const value = resource[choice];
  if (Object.keys(resource).some((key) => /^_?value[A-Z]/.test(key) && key !== choice &&
      !(["boolean", "string", "dateTime"].includes(descriptor.valueType) && key === `_${choice}`)) ||
      (value != null && (descriptor.valueType === "boolean" ? typeof value !== "boolean"
        : descriptor.valueType === "string" ? typeof value !== "string" || value.length === 0
        : descriptor.valueType === "dateTime" ? typeof value !== "string" || !isValidFhirTemporal(value)
        : typeof value !== "object" || Array.isArray(value))))
    return fail("publication-invalid-value", `A present answer must be a FHIR ${descriptor.valueType}; absence remains unknown.`);
  if (descriptor.valueType === "Quantity") {
    const quantity = readPublicationQuantity(value);
    if (quantity.kind === "error") return fail(quantity.code, quantity.message);
  }
  if (Object.keys(resource).some((key) => /^_?effective[A-Z]/.test(key) && key !== "effectiveDateTime" && key !== "_effectiveDateTime") ||
      (resource.effectiveDateTime != null && typeof resource.effectiveDateTime !== "string"))
    return fail("publication-invalid-validity-choice", "This publication accepts effectiveDateTime or absent validity.");
}

/** Observable resource violations are errors, not missing answers. The selector stays opaque. */
export function adaptPublicationCandidate<T extends Record<string, unknown>>(
  descriptor: PublicationDescriptor,
  resource: T,
): { kind: "candidate"; candidate: PublicationCandidate<T> } | { kind: "error"; code: string; message: string } {
  const fail = (code: string, message: string): { kind: "error"; code: string; message: string } =>
    ({ kind: "error", code, message: `${descriptor.conceptId}: ${message}` });
  if (!hasLocalPublicationContribution(descriptor)) return fail("publication-no-local-contributor", "This publication has no local answer representation.");
  const violation = publicationResourceError(descriptor, resource);
  if (violation !== undefined) return violation;
  const identity = typeof resource.id === "string" && resource.id.trim() !== "" ? `Observation/${resource.id}` : undefined;
  return { kind: "candidate", candidate: {
    key: identity ?? "Observation/<missing-id>",
    contributorId: descriptor.localContributorId,
    arm: "local",
    resource,
    ...(identity === undefined ? {} : { retrievedInputIdentity: identity }),
    ...(typeof resource.effectiveDateTime === "string" ? { validity: resource.effectiveDateTime } : {}),
  } };
}

/** Compatibility name for the first Boolean slice; delegates to the descriptor's typed adapter. */
export function adaptBooleanPublicationCandidate<T extends Record<string, unknown>>(
  descriptor: PublicationDescriptor, resource: T,
): ReturnType<typeof adaptPublicationCandidate<T>> {
  return adaptPublicationCandidate(descriptor, resource);
}
