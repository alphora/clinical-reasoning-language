import { cqlStringLiteral } from "./cqlStrings";
import { PUBLICATION_CANDIDATE_CQL_TYPE, PUBLICATION_NATIVE_VALIDITY, PUBLICATION_SELECTION_CQL_FUNCTIONS, PUBLICATION_SELECTION_CQL_PREFIX, PUBLICATION_SELECTION_RESULT_CQL_TYPE } from "./renderPublicationSelection";
import { PUBLICATION_CODE_TABLE_TYPE } from "./renderPublicationProducer";
import { resourceEmitRow } from "../emit/resourceEmitRegistry";

export const requestCodeHelper = (type: "ServiceRequest" | "MedicationRequest") => `__CRL_PublicationSelection_v1_${type}CodeCandidate`;
export const selectServiceRequestCode = `${PUBLICATION_SELECTION_CQL_PREFIX}SelectServiceRequestCode`;

// REFACTOR:grounded (#330): the current response may express the same service as the order.
// Retain the order's actual precision. A different answer still needs a comparable time.
function serviceRequestAgreement(): string {
  const prefix = PUBLICATION_SELECTION_CQL_PREFIX;
  const fn = PUBLICATION_SELECTION_CQL_FUNCTIONS;
  const context = "(R.extension E where E.url.value = 'http://hl7.org/fhir/us/davinci-dtr/StructureDefinition/qr-context')";
  const questions = "(from ((First(R.contained) as FHIR.Questionnaire).item) Q where Q.definition.value = profile + '#Observation.value[x]')";
  const items = `(R.item I where I.linkId.value = First(${questions}).linkId.value)`;
  return `

define function "${prefix}SameServiceCode"(A FHIR.Coding, B FHIR.Coding):
  A.system.value = B.system.value and A.code.value = B.code.value
    and (A.version.value = B.version.value or (A.version is null and B.version is null))

define function "${prefix}AgreesWithOrder"(S ${PUBLICATION_CANDIDATE_CQL_TYPE}, O ${PUBLICATION_CANDIDATE_CQL_TYPE},
  R FHIR.QuestionnaireResponse, profile System.String):
  Length(S.validity) = 10 and S.validity = Substring(O.validity, 0, 10)
    and "${fn.compare}"(S.validity, O.validity) = 'indeterminate'
    and R.status.value = 'in-progress' and Count(R.contained) = 1
    and First(R.contained) is FHIR.Questionnaire and R.questionnaire.value = '#' + First(R.contained).id.value
    and R.subject.reference.value = S.resource.subject.reference.value
    and O.resource.subject.reference.value = S.resource.subject.reference.value
    and "${PUBLICATION_NATIVE_VALIDITY}"(R.authored.value) = O.validity
    and Count(${context}) = 1 and (First(${context}).value as FHIR.Reference).reference.value = S.retrievedInputIdentity
    and Count(O.resource.focus) = 1 and First(O.resource.focus).reference.value = S.retrievedInputIdentity
    and O.resource.status.value = 'final' and not exists(O.resource.modifierExtension)
    and exists (O.resource.meta.profile P where First(Split(P.value, '|')) = profile)
    and exists (O.resource.category C where exists (C.coding K
      where K.system.value = 'http://terminology.hl7.org/CodeSystem/observation-category' and K.code.value = 'survey'))
    and Count(${questions}) = 1 and Count(${items}) = 1 and Count(First(${items}).answer) = 1
    and (First(${items}).definition is null or First(${items}).definition.value = profile + '#Observation.value[x]')
    and Count((S.resource.value as FHIR.CodeableConcept).coding) = 1
    and Count((O.resource.value as FHIR.CodeableConcept).coding) = 1
    and "${prefix}SameServiceCode"(First((S.resource.value as FHIR.CodeableConcept).coding),
      First((O.resource.value as FHIR.CodeableConcept).coding))
    and "${prefix}SameServiceCode"(First((S.resource.value as FHIR.CodeableConcept).coding),
      First(First(${items}).answer).value as FHIR.Coding)

define function "${prefix}ReconcileOrder"(outcome ${PUBLICATION_SELECTION_RESULT_CQL_TYPE}, total System.Integer, profile System.String):
  if total = 2 and outcome.failureCode = 'publication-incomparable-validity' then
    if Count([QuestionnaireResponse]) = 1 and "${prefix}AgreesWithOrder"(
      First(outcome.affected C where C.arm = 'source' and StartsWith(C.retrievedInputIdentity, 'ServiceRequest/')),
      First(outcome.affected C where C.arm = 'local'), First([QuestionnaireResponse]), profile)
    then "${fn.choose}"((outcome.affected C where C.arm = 'source'), outcome.conceptId, null)
    else outcome
  else outcome

define function "${selectServiceRequestCode}"(candidates List<${PUBLICATION_CANDIDATE_CQL_TYPE}>, conceptId System.String, equalTime System.String, profile System.String):
  "${prefix}ReconcileOrder"("${fn.select}"(candidates, conceptId, equalTime), Count(candidates), profile)`;
}

// REFACTOR:grounded (859): request identity and datum are preserved without inventing an answer slot.
export function renderPublicationRequestHelpers(type: "ServiceRequest" | "MedicationRequest"): string {
  const coding = resourceEmitRow(type)!.coding;
  const value = coding.kind === "choice-codeable-concept" ? `(S.${coding.field} as FHIR.CodeableConcept)` : `S.${coding.field}`;
  const fail = (code: string, message: string) => `Message(null as ${PUBLICATION_CANDIDATE_CQL_TYPE}, true, '${code}', 'Error', '${message}')`;
  return `define function "${requestCodeHelper(type)}"(S FHIR.${type}, contributorId System.String,
  conceptId System.String, code FHIR.CodeableConcept, profile System.String, subjectReference System.String,
  sourceCodes ${PUBLICATION_CODE_TABLE_TYPE}):
  if S.status.value is null or S.status.value != 'active' or S.intent.value is null or S.intent.value != 'order'
    or S.doNotPerform.value = true or (S.doNotPerform is not null and S.doNotPerform.value is null)
    or exists(S.modifierExtension) then
    ${fail("publication-source-state-unsupported", "Request code projection supports active orders without prohibition or modifier extensions")}
  else if subjectReference is null or S.subject.reference.value is null
    or not Matches(S.subject.reference.value, ${cqlStringLiteral(String.raw`\A(https?://[^?#]+/)?Patient/[A-Za-z0-9.-]{1,64}(/_history/[A-Za-z0-9.-]{1,64})?\z`)})
    or ('Patient/' + Last(Split(
      if PositionOf('/_history/', S.subject.reference.value) >= 0
        then Substring(S.subject.reference.value, 0, PositionOf('/_history/', S.subject.reference.value))
        else S.subject.reference.value, '/'))) != subjectReference then
    ${fail("publication-source-subject-unsupported", "The source must resolve to the current evaluation Patient")}
  else if S.id.value is null or not Matches(S.id.value, ${cqlStringLiteral(String.raw`\A[A-Za-z0-9.-]{1,64}\z`)}) then
    ${fail("publication-missing-input-identity", "A retrieved request requires a valid FHIR id")}
  else if ${type === "MedicationRequest" ? "S.medication is FHIR.Reference or " : ""}${value} is null or not exists(${value}.coding)
    or exists (from (${value}.coding) C where C.system.value is null or Matches(C.system.value, ${cqlStringLiteral(String.raw`\A\s*\z`)}) or C.code.value is null or Matches(C.code.value, ${cqlStringLiteral(String.raw`\A\s*\z`)})) then
    ${fail("publication-source-code-unsupported", "Request code projection requires inline nonempty system/code codings; reference resolution is not implemented")}
  else if S.authoredOn is not null and S.authoredOn.value is null then
    ${fail("publication-invalid-validity", "Extension-only request authoredOn requires an explicit interpretation")}
  else if S.authoredOn.value is not null and "${PUBLICATION_SELECTION_CQL_FUNCTIONS.validityState}"("${PUBLICATION_NATIVE_VALIDITY}"(S.authoredOn.value)) != 'supported' then
    ${fail("publication-incomparable-validity", "Request authoredOn precision is unsupported")}
  else if not exists (from (${value}.coding) C where exists (sourceCodes K where K.system = C.system.value and K.code = C.code.value)) then
    null as ${PUBLICATION_CANDIDATE_CQL_TYPE}
  else Tuple {
    key: ToString(Length(contributorId)) + ':' + contributorId + ToString(Length('${type}/' + S.id.value)) + ':' + '${type}/' + S.id.value,
    contributorId: contributorId, arm: 'source', retrievedInputIdentity: '${type}/' + S.id.value,
    resource: FHIR.Observation {
      status: FHIR.ObservationStatus { value: 'final' },
      subject: FHIR.Reference { reference: FHIR.string { value: subjectReference } },
      meta: if profile is null then null as FHIR.Meta else FHIR.Meta { profile: { FHIR.canonical { value: profile } } },
      code: code, value: ${value}, effective: S.authoredOn
    },
    validity: "${PUBLICATION_NATIVE_VALIDITY}"(S.authoredOn.value)
  }${type === "ServiceRequest" ? serviceRequestAgreement() : ""}`;
}
