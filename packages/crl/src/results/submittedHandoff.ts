// REFACTOR:grounded. A local branch can end without completing the parent questionnaire.
import { validLocalCanonicalProjection, type LocalCanonicalHandoff, type LocalCanonicalReviewProjection } from './localCanonicalReview';
import type { ProducerCaseEntry } from './manifest';

type Handoff = NonNullable<ProducerCaseEntry['canonicalHandoff']>;

// The saved case is already bound to its input, exact form bytes and re-emitted
// projection. Follow source action IDs rather than the engine's temporary group IDs.
export function matchesHandoff(planId: string, projection: LocalCanonicalReviewProjection | undefined,
                               proof: Handoff, disposition?: string): boolean {
  if (!planId || !validLocalCanonicalProjection(projection) || !proof || proof.target !== disposition ||
      !Array.isArray(proof.path) || !proof.path.length || proof.path.length > projection.actions.length) return false;
  let owner: string | undefined;
  for (const [index, id] of proof.path.entries()) {
    const matches = projection.actions.filter(a => a.actionId === id && (owner === undefined
      ? a.definitionCanonical.endsWith('/PlanDefinition/' + planId)
      : owner === a.definitionCanonical || owner === versioned(a)));
    if (matches.length !== 1) return false;
    const action = matches[0];
    if (index === proof.path.length - 1) return action.kind === 'canonical-terminal' && action.target === proof.target;
    if (action.kind !== 'local-decision') return false;
    owner = action.target;
  }
  return false;
}

function versioned(a: LocalCanonicalHandoff['actions'][number]) {
  return a.version ? a.definitionCanonical + '|' + a.version : a.definitionCanonical;
}

// localCanonicalHandoffs already matched the exact inherited applicability
// expressions and their true results. Also exclude a parallel pause or activity.
function onlyRoute(actions: any[], actionId: string, childId?: string): boolean {
  let reached = 0;
  // A false guard can omit its inputs, but cannot hide an activity reference.
  function inactive(action: any): boolean {
    return !!action && !action.resource && (!action.action ||
      (Array.isArray(action.action) && action.action.every(inactive)));
  }
  // CRL emits input-only retention siblings beside a decision. A true reach
  // can have no returned child, or a presence check with a passive input.
  function check(action: any, insideRetention = false): boolean {
    if (!action || !Array.isArray(action.condition ?? []) || !Array.isArray(action.action ?? [])) return false;
    if (insideRetention && (action.id || action.resource)) return false;
    for (const condition of action.condition ?? []) {
      if (condition?.kind !== 'applicability') continue;
      const results = condition.extension?.filter((e: any) =>
        e.url === 'http://hl7.org/fhir/uv/cpg/StructureDefinition/cpg-action-condition-result');
      if (results?.length !== 1 || typeof results[0].valueBoolean !== 'boolean') return false;
      if (!results[0].valueBoolean) return inactive(action);
    }
    if (action.id !== actionId) {
      if (action.resource) return false;
      const predicate = action.condition?.[0]?.expression;
      const retention = insideRetention || (!action.id && action.condition?.length === 1 &&
        action.condition[0].kind === 'applicability' && predicate?.language === 'text/cql-identifier' &&
        /^CRL retention reach [0-9a-f]{64}$/.test(predicate.expression));
      return action.action?.length ? action.action.every((a: any) => check(a, retention)) : retention;
    }
    reached++;
    if (action.action?.length) return false;
    if (!childId) return !action.resource;
    const ref = action.resource?.reference;
    return ref === childId || ref === '#' + childId || ref === 'RequestGroup/' + childId;
  }
  return Array.isArray(actions) && actions.every(a => check(a)) && reached === 1;
}

/** Only a submitted form can claim the completion exception. A starting package
 * still needs Continue. No-form outcomes retain their normal terminal semantics. */
export function submittedHandoff(params: any, planId: string, projection: LocalCanonicalReviewProjection,
                                 reached: LocalCanonicalHandoff): Handoff | undefined {
  const fields = params?.parameter;
  if (params?.resourceType !== 'Parameters' || params.contained?.length || !Array.isArray(fields) || fields.length !== 2) return;
  const output = fields.find(p => p.name === 'return');
  const bundle = output?.resource;
  const echo = fields.find(p => p.name === 'dtr-operation');
  if (!['dtr-case', 'next-question'].includes(echo?.valueCode) || echo.resource || echo.part ||
      output?.part || bundle?.resourceType !== 'Bundle' || !Array.isArray(bundle.entry)) return;
  const resources = bundle.entry.map((entry: any) => entry.resource);
  const ofType = (type: string) => resources.filter((r: any) => r?.resourceType === type);
  const questions = ofType('Questionnaire'), responses = ofType('QuestionnaireResponse'), groups = ofType('RequestGroup');
  const q = questions[0], qr = responses[0], subject = qr?.subject?.reference;
  const formUrl = reached.actions[0].definitionCanonical.replace('/PlanDefinition/', '/Questionnaire/');
  if (questions.length !== 1 || responses.length !== 1 || !subject || q?.id !== planId || q.url !== formUrl ||
      qr.questionnaire !== (q.version ? q.url + '|' + q.version : q.url) ||
      groups.length !== reached.actions.length || resources.some((r: any) =>
        r?.contained?.some((c: any) => c?.resourceType !== 'OperationOutcome' || c.contained?.length) ||
        !['Questionnaire', 'QuestionnaireResponse', 'RequestGroup', 'OperationOutcome'].includes(r?.resourceType))) return;
  const proof = { target: reached.label, path: reached.actions.map(a => a.actionId) };
  if (!matchesHandoff(planId, projection, proof, reached.label)) return;
  for (const [i, binding] of reached.actions.entries()) {
    const group = groups.find((g: any) => g.id === reached.path[2 * i]);
    if (group?.subject?.reference !== subject || group.instantiatesCanonical?.length !== 1 ||
        group.instantiatesCanonical[0] !== versioned(binding) ||
        !onlyRoute(group.action, binding.actionId, reached.path[2 * i + 2])) return;
  }
  return proof;
}
