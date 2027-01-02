import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, mkdtempSync, rmSync } from "node:fs";
import { join, relative, isAbsolute, resolve } from "node:path";
import { dtrDecision } from '@smile-digital-health/crl';
import { canonicalDisplay, type CanonicalDisplay } from './canonicalDisplay';
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { retainInteractiveQuestionnaire } from "./interactiveQuestionnaireResponse";
import { questionnaireProfiles } from "./interactiveQuestionnaireDependencies";
import { singletonAnswerBindings, prepareSingletonAnswers, adoptSingletonAnswers } from './interactiveQuestionnaireAnswers';
import { dtrSourceProfiles, type DtrSources, displayDetermination, determinationCategory, emitCrlBundle, resolveCelSuite, listPublicationOptions, localCanonicalHandoffs, type LocalCanonicalReviewProjection } from "@smile-digital-health/crl";
import type { DefinitionPublicationOptions } from '@smile-digital-health/crl';
import type { ApplySessionRequestV1, ApplySessionResult, ApplySessionOptions } from "@smile-digital-health/crl/session";

export type Fhir = { resourceType?: string; [key: string]: any };
export interface InitialState { id: string; label: string; bundle: Fhir; subject: string }
const PREFIX = "request-";
const MAX_BYTES = 16 * 1024 * 1024;
const REQUEST_TYPES = ["ServiceRequest", "NutritionOrder", "MedicationRequest", "CommunicationRequest", "Task"];
const isRequest = (resource: Fhir) => REQUEST_TYPES.includes(resource.resourceType ?? "");
const list = (value: any): any[] => Array.isArray(value) ? value : [];

/** Display only: request resources are passed to apply unchanged, including choice references. */
function requestLabels(resource: Fhir): string[] {
  let concepts: any[] = [], reference: any;
  switch (resource.resourceType) {
    case "ServiceRequest": concepts = [resource.code]; break;
    case "MedicationRequest": concepts = [resource.medicationCodeableConcept]; reference = resource.medicationReference; break;
    case "NutritionOrder": concepts = [...list(resource.oralDiet?.type), ...list(resource.supplement).map(s => s?.type), resource.enteralFormula?.baseFormulaType]; break;
    case "Task": concepts = [resource.code]; break;
    case "CommunicationRequest": concepts = list(resource.category); break;
  }
  const labels = concepts.flatMap(c => {
    const codes = list(c?.coding).map(code => code?.code).filter(v => typeof v === "string" && v.length);
    return codes.length ? codes : typeof c?.text === "string" && c.text.length ? [c.text] : [];
  });
  if (!labels.length && typeof reference?.reference === "string" && reference.reference.length) labels.push(reference.reference);
  return labels.length ? labels : [resource.resourceType!];
}

export function validateInitialBundle(bundle: Fhir): string {
  if (bundle?.resourceType !== "Bundle" || bundle.type !== "collection" || !Array.isArray(bundle.entry))
    throw new Error("Expected a collection Bundle with resource entries.");
  const resources = bundle.entry.map((e: any) => e?.resource);
  if (resources.some((r: Fhir) => !r?.resourceType)) throw new Error("Every Bundle entry must contain a resource.");
  const patients = resources.filter((r: Fhir) => r.resourceType === "Patient");
  if (patients.length !== 1 || !/^[A-Za-z0-9.-]{1,64}$/.test(patients[0].id ?? ""))
    throw new Error("Supply exactly one Patient with a FHIR id.");
  const subject = `Patient/${patients[0].id}`;
  const requests = resources.filter(isRequest);
  if (!requests.length) throw new Error(`Supply at least one supported request: ${REQUEST_TYPES.join(", ")}.`);
  const ids = new Set<string>();
  for (const r of resources) {
    if (r.id) {
      const key = `${r.resourceType}/${r.id}`;
      if (ids.has(key)) throw new Error(`Duplicate resource identity: ${key}`);
      ids.add(key);
    }
    if (["Questionnaire", "QuestionnaireResponse", "Observation", "Condition"].includes(r.resourceType))
      throw new Error("Initial states contain the Patient, requests and their supporting resources, without clinical answers or Q/QR.");
  }
  for (const request of requests) {
    const field = request.resourceType === "NutritionOrder" ? "patient" : request.resourceType === "Task" ? "for" : "subject";
    if (request[field]?.reference !== subject)
      throw new Error(`${request.resourceType}/${request.id ?? "?"}.${field} must reference the initial Patient as ${subject}; the native evaluator requires this relative reference.`);
  }
  return subject;
}

/** Discover only the selected policy's direct interactive-questionnaire request folders; never traverse into other policies. */
export function discoverInitialStates(projectRoot: string): InitialState[] {
  const root = join(projectRoot, "tests", "interactive-questionnaire");
  if (!existsSync(root)) return [];
  const realRoot = realpathSync(projectRoot);
  const inside = (file: string) => {
    const r = relative(realRoot, realpathSync(file));
    if (isAbsolute(r) || r === ".." || r.startsWith("..\\") || r.startsWith("../"))
      throw new Error(`Initial state is outside the selected policy: ${file}`);
  };
  inside(root);
  return readdirSync(root, { withFileTypes: true })
    .filter(e => new RegExp(`^${PREFIX}[1-9][0-9]*$`).test(e.name))
    .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))
    .map(e => {
      const folder = join(root, e.name), file = join(folder, "request-bundle.json");
      try {
        if (!e.isDirectory() || e.isSymbolicLink()) throw new Error("Expected a regular directory.");
        inside(folder);
        const stat = lstatSync(file);
        if (!stat.isFile() || stat.isSymbolicLink() || stat.size > MAX_BYTES) throw new Error("request-bundle.json must be a regular file of at most 16 MiB.");
        inside(file);
        const bundle = JSON.parse(readFileSync(file, "utf8"));
        const subject = validateInitialBundle(bundle);
        const codes = bundle.entry.map((x: any) => x.resource).filter(isRequest).flatMap(requestLabels);
        return { id: e.name, label: `Request ${e.name.slice(PREFIX.length)}${codes.length ? " — " + codes.join(", ") : ""}`, bundle, subject };
      } catch (error) { throw new Error(`${e.name}/request-bundle.json: ${(error as Error).message}`); }
    });
}

// REFACTOR:grounded: row defaults do not depend on optional standalone request folders.
export function prepareInteractivePolicy(celPath: string, definitionOptions: DefinitionPublicationOptions = {}, tolerateInitialStateError = false) {
  const selected = resolveCelSuite(celPath);
  if (!selected.ok) throw new Error(selected.diagnostics.map(d => d.message).join("; "));
  if (!selected.suite.policyPath) throw new Error("The selected MV policy has no CRL root.");
  let initialStates: InitialState[] = [], initialStateError: string | undefined;
  try { initialStates = discoverInitialStates(selected.suite.projectRoot); }
  catch(error) { if(!tolerateInitialStateError)throw error;initialStateError=error instanceof Error?error.message:String(error); }
  const options = selected.suite.caseLists ? listPublicationOptions(selected.suite.projectRoot,definitionOptions) : definitionOptions;
  const emitted = emitCrlBundle(selected.suite.policyPath, { ...options, sourceOrigins: true, localReview: true });
  if (!emitted.success) throw new Error("Cannot prepare policy definitions: " + JSON.stringify(emitted.diagnostics));
  const roots = emitted.bundle.entry.map(e => e.resource).filter((r: Fhir) => r.resourceType === "PlanDefinition" &&
    r.type?.coding?.some((c: any) => c.code === "workflow-definition"));
  if (roots.length !== 1 || !roots[0].id) throw new Error("The policy must emit exactly one workflow-definition PlanDefinition.");
  return { initialStates, initialStateError, definitions: emitted.bundle, dtrSources:emitted.dtrSources, definitionOrigins: emitted.definitionOrigins ?? [], planId: roots[0].id, ...(emitted.localReview ? { localReview: emitted.localReview } : {}),
    executionDefinitionClosureSha256: emitted.executionDefinitionClosureSha256,
    warnings: emitted.diagnostics.filter(d => d.severity === "warning").map(d => {
      const detail = d.detail as { message?: unknown; line?: unknown };
      return typeof detail?.message === "string" ? detail.message + (typeof detail.line === "number" ? ` (line ${detail.line})` : "") : JSON.stringify(d.detail);
    }) };
}

export interface InteractiveResult {
  /** REFACTOR:grounded. Display every reached handoff, exempt only a verified submission. */
  canonicalDisplays?: Record<number, CanonicalDisplay>;
  verifiedHandoff?: boolean;
  /** Only an actual service call or a DTR-generated saved case can verify completion. */
  responseSource?: ApplySessionRequestV1["questionnaireOperation"] | "saved" | "legacy";
  questionnaire?: Fhir; response?: Fhir; activities: string[]; nativeDeterminations?: boolean; determinationReached?: boolean; warnings?: string[]; nativeData?: Fhir; nativeResult?: Fhir }
// REFACTOR:grounded: append deliberate local handoffs after ordinary native activities, in the same review order.
export function withLocalCanonicalResults(result: InteractiveResult, planId: string, projection?: LocalCanonicalReviewProjection): InteractiveResult {
  const handoffs = projection && result.nativeResult ? localCanonicalHandoffs(result.nativeResult, planId, projection) : [];
  if (result.responseSource && !result.questionnaire && !result.nativeDeterminations && !handoffs.length)
    throw Error('No questionnaire or confirmed terminal action was returned.');
  if (!handoffs.length) return result;
  const verifiedHandoff = result.responseSource === 'next-question' &&
    !!dtrDecision(result.nativeResult, planId, projection).canonicalHandoff;
  return { ...result, determinationReached:true, ...(!result.questionnaire ? {nativeDeterminations:true} : {}),
    verifiedHandoff,
    canonicalDisplays: Object.fromEntries(handoffs.map((h, i) => [result.activities.length + i, canonicalDisplay(h.label)])),
    activities: [...result.activities, ...handoffs.map(h => h.label)] };
}
/** Single ordered native traversal shared by displayed determinations and their review identity. */
export function enumerateInteractiveNative(native:Fhir):{resources:Fhir[];outcomes:{ref:string;label:string}[]} {
  const resources: Fhir[] = [];
  const visit = (v: any) => {
    if (!v || typeof v !== "object") return;
    if (v.resourceType) resources.push(v);
    for (const value of Object.values(v)) if (value && typeof value === "object") visit(value);
  };
  visit(native);
  const outcomes:{ref:string;label:string}[]=[];
  const groups=resources.filter(r=>['RequestGroup','RequestOrchestration'].includes(r.resourceType!)),ids=new Set(groups.map(r=>r.id));
  const actions=(items:Fhir[])=>{for(const a of items??[]){const ref=a.resource?.reference;
    const groupRef=ref?.includes('/') ? groups.some(g=>ref===g.resourceType+'/'+g.id) : ids.has(ref?.replace(/^#/,''));
    if(ref&&!groupRef)outcomes.push({ref,label:a.title||a.description||a.code?.[0]?.text||ref});
    actions(a.action);
  }};
  for(const group of groups)actions(group.action);
  return {resources,outcomes};
}
export function hasProducedActivity(native:Fhir):boolean {
  const {resources,outcomes}=enumerateInteractiveNative(native);
  return resources.some(r=>r.resourceType==='Task' ||
    (r.id && outcomes.some(o=>o.ref===r.resourceType+'/'+r.id)));
}

export function readInteractiveResult(native: Fhir): InteractiveResult {
  const {resources,outcomes}=enumerateInteractiveNative(native);
  const unique = (type: string) => [...new Map(resources.filter(r => r.resourceType === type).map(r => [JSON.stringify(r), r])).values()];
  const qs = unique("Questionnaire"), qrs = unique("QuestionnaireResponse");
  if (qs.length > 1 || qrs.length > 1) throw new Error("The engine returned multiple distinct Questionnaires or responses; this session cannot select an unambiguous form.");
  const questionnaire = qs[0], response = qrs[0];
  if (questionnaire && !questionnaire.url) throw new Error("The returned Questionnaire has no canonical URL.");
  const [url, version] = (response?.questionnaire ?? "").split("|");
  if (response && (!questionnaire || url !== questionnaire.url || version && version !== questionnaire.version))
    throw new Error("The engine returned an unbound QuestionnaireResponse.");
  const activities=outcomes.map(o=>displayDetermination(o.label));
  // A determination can be final even when provenance cannot identify one route for a verdict.
  const nativeDeterminations=outcomes.length>0 && outcomes.every(o=>!!determinationCategory(o.label));
  return { questionnaire, response, activities, nativeDeterminations,
    ...(outcomes.some(o=>!!determinationCategory(o.label)) ? {determinationReached:true} : {}) };
}

export function interactiveRequest(definitions: Fhir, planId: string, initial: InitialState, questionnaire?: Fhir, response?: Fhir, answers: Fhir[] = []): ApplySessionRequestV1 {
  if (response && !questionnaire) throw new Error("A response needs its returned Questionnaire.");
  return {
    schemaVersion: 1, requestId: randomUUID(), caseId: initial.id, stepId: randomUUID(),
    questionnaireOperation: response ? "next-question" : "questionnaire-package",
    planDefinitionId: planId, subjectReference: initial.subject,
    repositoryJson: JSON.stringify({ ...definitions, entry: [...definitions.entry, ...(questionnaire ? [{ resource: questionnaire }] : [])] }),
    requestDataJson: JSON.stringify({ ...initial.bundle, entry: [...initial.bundle.entry, ...answers.map(resource => ({ resource })), ...(response ? [{ resource: response }] : [])] }),
  };
}

export type NativeApply = (request: ApplySessionRequestV1, options: ApplySessionOptions) => Promise<ApplySessionResult>;
export function nativeInteractiveRunner(apply: NativeApply, scratchRoot = tmpdir()) {
  let quarantined = false;
  const run = async (request: ApplySessionRequestV1, signal: AbortSignal): Promise<InteractiveResult> => {
    if (quarantined) throw new Error("Native process cleanup was not confirmed. Reopen the panel after checking the reported process failure.");
    const dir = mkdtempSync(join(resolve(scratchRoot), "crl-interactive-"));
    let cleanup = false;
    try {
      const result = await apply(request, { outDir: join(dir, "step"), signal });
      cleanup = result.cleanupConfirmed;
      quarantined = !cleanup;
      if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}${cleanup ? "" : ` (native files retained at ${dir})`}`);
      if (request.questionnaireOperation && result.questionnaireOperation !== request.questionnaireOperation)
        throw new Error("The installed CRL runtime did not return the requested Smile operation.");
      const artifact = result.artifacts["native-result.json"];
      if (!artifact || artifact.bytes > 32 * 1024 * 1024) throw new Error("Native result is missing or too large.");
      const nativeResult = JSON.parse(readFileSync(artifact.path, 'utf8'));
      const form = readInteractiveResult(nativeResult);
      if (!request.questionnaireOperation) {
        const data = result.artifacts['native-data.json'];
        if (!data || data.bytes > 32 * 1024 * 1024) throw new Error('Native extracted data is missing or too large.');
        form.nativeData = JSON.parse(readFileSync(data.path,'utf8'));
      }
      // A local canonical terminal has no Task. Only the owning projection can confirm it.
      if (result.questionnaireOperation && !form.questionnaire)
        form.nativeDeterminations = hasProducedActivity(nativeResult);
      return { ...form, nativeResult, responseSource:result.questionnaireOperation,
        warnings: result.diagnostics.filter(d => d.severity === "warning").map(d => d.message) };
    } finally {
      // dir is our absolute mkdtemp child of the chosen scratch root, never a supplied project path.
      if (cleanup) rmSync(dir, { recursive: true, force: true });
    }
  };
  return Object.assign(run, { cleanupSafe: () => !quarantined });
}

/** REFACTOR:grounded. Start can seed a form. Continue uses the current response and original request context. */
export class InteractiveSession {
  private epoch = 0;
  private abort?: AbortController;
  private work: Promise<unknown> = Promise.resolve();
  private answers = new Map<string, Fhir>();
  // Raw extraction qualification still exercises the direct session API. MV never falls back to it.
  private trackSingletons = false;
  // Retire defaults for every question seen on this run, including those
  // subsequently pruned. Failed/cancelled submissions never reach this step.
  private readonly presented=new Set<string>();
  // The panel also uses this context for Reset / Empty assessment.
  emptyAssessment():InitialState {
    const initial=this.initial;
    if (!initial) throw new Error("Select an initial state.");
    if (this.mode!=='dtr') return initial;
    const questions=questionnaireProfiles(this.definitions);
    const entry=initial.bundle.entry.filter((e:Fhir)=>{
      if (e.resource.resourceType !== 'Observation') return true;
      const owners=dtrSourceProfiles(this.sources,e.resource);
      const projected=(e.resource.meta?.profile??[]).some((p:string)=>{
        const profile=p.split('|')[0];
        return questions.has(profile) || this.presented.has(profile);
      });
      return !projected && !owners.some(p=>this.presented.has(p));
    });
    return {...initial,bundle:{...initial.bundle,entry}};
  }
  private recordPresented(q?:Fhir) {
    if (!q) return;
    if (this.mode==='apply') {
      if (this.answers.size && !singletonAnswerBindings(q)) throw Error("This form cannot safely replace individual case answers. The previous form was retained.");
      return;
    }
    const pending=[...(q.item??[])];
    while (pending.length) {
      const item=pending.pop();
      if (item.definition) this.presented.add(item.definition.split(/[|#]/)[0]);
      pending.push(...(item.item??[]));
    }
  }
  result?: InteractiveResult;
  initial?: InitialState;
  constructor(private definitions: Fhir, private planId: string,
    private run: (r: ApplySessionRequestV1, signal: AbortSignal) => Promise<InteractiveResult>,
    private mode:"dtr"|"apply"="dtr",private readonly sources:DtrSources={}) {}
  cancel() { ++this.epoch; this.abort?.abort(); }
  async cancelAndWait(): Promise<void> { this.cancel(); await this.work.catch(() => {}); }
  reset(initial: InitialState) { this.cancel(); this.initial = initial; this.result = undefined; this.answers.clear(); this.presented.clear(); this.trackSingletons=false; }
  // REFACTOR:grounded: case facts seed replaceable answer slots; background resources remain exact.
  resetWithDefaults(initial: InitialState, answerProfiles: ReadonlySet<string>) {
    const entries=initial.bundle.entry;
    if(initial.bundle.resourceType!=='Bundle'||initial.bundle.type!=='collection'||!Array.isArray(entries))throw new Error('Default requires a case collection Bundle.');
    const resources=entries.map((e:Fhir)=>e.resource),patients=resources.filter((r:Fhir)=>r?.resourceType==='Patient');
    if(patients.length!==1||!patients[0].id||initial.subject!==`Patient/${patients[0].id}`)throw new Error('Default requires exactly one matching Patient.');
    const answers=new Map<string,Fhir>(),identities=new Set<string>(),base:Fhir[]=[];
    for(const entry of entries){
      const r=entry.resource;
      if(!r?.resourceType||!r.id)throw new Error('Default case resources require an identity.');
      const identity=`${r.resourceType}/${r.id}`;
      if(identities.has(identity))throw new Error('Default case contains duplicate resource identities.');identities.add(identity);
      const profiles=[...new Set<string>((r.meta?.profile??[]).map((p:string)=>p.split('|')[0]))].filter(p=>answerProfiles.has(p));
      if(this.mode==='apply' && (profiles.length>1||profiles.some(p=>answers.has(p))))throw new Error('Default case has ambiguous answer slots.');
      if(profiles.length && r.subject?.reference!==initial.subject)throw new Error('Default answer belongs to a different Patient.');
      if(this.mode==='apply' && profiles.length){
        answers.set(profiles[0],JSON.parse(JSON.stringify(r)));
      }else base.push(entry);
    }
    this.reset({...initial,bundle:JSON.parse(JSON.stringify({...initial.bundle,entry:base}))});this.answers=answers;
  }
  // REFACTOR:grounded: adopt the original pair and initialize the same editing rules as a native response.
  adoptSavedForm(q:Fhir, qr:Fhir, dtr=false, terminal=false,
                 handoff?: Pick<InteractiveResult, 'canonicalDisplays' | 'verifiedHandoff'>):InteractiveResult {
    if (!this.initial || q.resourceType!=="Questionnaire" || qr.resourceType!=="QuestionnaireResponse" ||
        !q.url || qr.questionnaire!==q.url || (qr.subject && qr.subject.reference!==this.initial.subject)) {
      throw Error("This questionnaire does not match the selected case.");
    }
    this.recordPresented(q);
    this.trackSingletons=this.mode==="apply" && !!singletonAnswerBindings(q);
    return this.result={...handoff,questionnaire:q,response:qr,activities:[],responseSource:dtr?"saved":"legacy",
      determinationReached:dtr && terminal};
  }
  async evaluate(response?: Fhir, retainedQuestionnaire?: Fhir): Promise<InteractiveResult | undefined> {
    if (!this.initial) throw new Error("Select an initial state.");
    // An attempted Continue supersedes the last decision even if input validation
    // fails. Keep the mounted pair for retry, without its evaluation evidence.
    const continuing = this.mode === "dtr" && !!response;
    if (continuing) {
      this.cancel();
      if (this.result) {
        const {questionnaire, response} = this.result;
        this.result = {questionnaire, response, activities: []};
      }
    }
    let questionnaire = this.result?.questionnaire;
    if (retainedQuestionnaire) {
      if (!response || !questionnaire || retainedQuestionnaire.resourceType !== "Questionnaire" ||
        retainedQuestionnaire.url !== questionnaire.url || retainedQuestionnaire.version !== questionnaire.version)
        throw new Error("The retained Questionnaire does not match the current form.");
      const validate = (items: any[]) => {
        if (!Array.isArray(items)) throw new Error("Expected retained Questionnaire items.");
        const ids = new Set();
        for (const item of items) {
          if (!item || typeof item !== "object" || typeof item.linkId !== "string" || !item.linkId)
            throw new Error("Expected a retained Questionnaire item with a nonempty linkId.");
          if (item.answer !== undefined) throw new Error("Questionnaire items cannot contain response answers.");
          if (ids.has(item.linkId)) throw new Error("Duplicate retained Questionnaire item.");
          ids.add(item.linkId);
          if (item.item !== undefined) validate(item.item);
        }
      };
      validate(retainedQuestionnaire.item);
      questionnaire = retainInteractiveQuestionnaire(questionnaire, retainedQuestionnaire);
    }
    if (!continuing) this.cancel();
    const epoch = this.epoch, abort = this.abort = new AbortController();
    const prepared = this.trackSingletons && response && questionnaire && this.result?.questionnaire && this.result.response
      ? prepareSingletonAnswers(questionnaire, this.result.questionnaire, this.result.response, response, this.answers) : undefined;
    if (this.mode==="apply" && response && !prepared && this.answers.size)
      throw new Error('This form no longer has independent singleton answer bindings. Previous answers are retained. Reset to start a new assessment.');
    // Send the complete retained pair even on an unchanged Continue. A case default
    // already shown to the user must never reappear after that question was pruned.
    const request = interactiveRequest(this.definitions, this.planId, response ? this.emptyAssessment() : this.initial, response ? questionnaire : undefined,
      prepared ? prepared.response : response, this.mode==='dtr' ? [] : [...(prepared?.retained ?? this.answers).values()]);
    if (this.mode==="apply") delete request.questionnaireOperation;
    const previous = this.work;
    const work = (async () => {
      await previous.catch(() => {});
      if (epoch !== this.epoch) return;
      try {
        const native = await this.run(request, abort.signal);
        if (epoch !== this.epoch) return;
        if (this.mode==="dtr") this.recordPresented(native.questionnaire);
        else {
          if(!this.result && this.answers.size && (!native.questionnaire || !singletonAnswerBindings(native.questionnaire)))
            throw new Error('Default cannot load an editable assessment without independent singleton answer bindings.');
          if (prepared) {
            if (!native.nativeData) throw Error("Native extraction data is missing.");
            this.answers=adoptSingletonAnswers(prepared, native.nativeData, this.initial!.subject);
          }
          if (!this.result) this.trackSingletons=!!native.questionnaire && !!singletonAnswerBindings(native.questionnaire);
          else if (response && !prepared) this.trackSingletons=false;
        }
        this.result = native;
        return native;
      } catch (error) { if (epoch === this.epoch) throw error; }
    })();
    this.work = work;
    return work;
  }
}
