/**
 * REFACTOR:grounded: fresh per-case repositories run on each case's selected warm runtime.
 * A failed request retires the worker; later cases may use its clean replacement.
 */

import { uniqueCapSlug } from "../fhir-emitter/slug";
import { runNativeProcess } from "./nativeProcess";
import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { caseResultsTypeDir } from "./useCases";
import { hasDtrCaseEcho, parseDriverStdout } from "./repoBundle";
import type { ProducerCaseEntry, ProducerCaseState } from "./manifest";
import { jvmFlags, type JvmBounds } from "./spawn";
import { driverArgs, driverReady } from "./driver";
import type {NativeRuntime} from './nativeWorker';
import type { CaseEvidenceCapture } from './batchEvidence';
import { localCanonicalHandoffs, type LocalCanonicalReviewProjection } from './localCanonicalReview';
import { submittedHandoff } from './submittedHandoff';

export interface RunOneCase {
  caseName: string;
  compartmentId: string;
  subjectReference: string;
  /** Absolute path to the case's repository bundle. ⚠ A BUILD INPUT — never written to the results tree. */
  repoPath: string;
}

export interface RunContext {
  javaExe: string;
  signal?: AbortSignal;
  /** ⚠ ONE JAR PATH, not a classpath. Nothing is extracted and the caller composes nothing. */
  engineJarPath: string;
  dtrJar?: string;
  dtrCaseSplit?: number;
  dtrPlan?: Record<string, unknown>;
  localReview?: LocalCanonicalReviewProjection;
  bounds: JvmBounds;
  planDefinitionId: string;
  /** Artifact root the results tree hangs from. */
  artifactRoot: string;
  runtime?:NativeRuntime;
  evidence?: CaseEvidenceCapture;
  /** REFACTOR:grounded: a lone response is not an intentional no-form control. */
  listMode?: boolean;
}

// REFACTOR:grounded. A source-only guard can stop package before a form exists.
// Only direct inputs matter here. Questions below a paused branch have not been reached.
function sourceOnlyNoForm(params: any, plan: any, subject: string): boolean {
  const single = (items: any) => Array.isArray(items) && items.length === 1 ? items[0] : undefined;
  const result = single(params?.parameter?.filter((p: any) => p?.name === 'return'))?.resource;
  const group = single(result?.entry)?.resource;
  if (!plan?.id || !plan.url || params?.parameter?.length !== 2 || result?.resourceType !== 'Bundle' ||
      group?.resourceType !== 'RequestGroup' || group.id !== plan.id || group.subject?.reference !== subject ||
      single(group.instantiatesCanonical) !== (plan.version ? plan.url + '|' + plan.version : plan.url) ||
      group.contained?.length || !Array.isArray(plan.action) || !plan.action.length ||
      !Array.isArray(group.action) || group.action.length !== plan.action.length) return false;

  function paused(emitted: any, returned: any): boolean {
    const guard = single(emitted?.condition);
    const condition = single(returned?.condition);
    return !emitted?.input?.length && !returned?.resource && !returned?.action?.length &&
      guard?.kind === 'applicability' && condition?.kind === 'applicability' &&
      typeof guard.expression?.expression === 'string' && guard.expression.expression.trim() !== '' &&
      isDeepStrictEqual(guard.expression, condition.expression) &&
      isDeepStrictEqual(condition.extension, [{
        url:'http://hl7.org/fhir/uv/cpg/StructureDefinition/cpg-action-condition-result',
        extension:[{url:'http://hl7.org/fhir/StructureDefinition/data-absent-reason',valueCode:'asked-unknown'}]
      }]);
  }
  if (plan.action.every((a: any, i: number) => paused(a, group.action[i]))) return true;

  // The compiler emits a two-arm first: as G and not G. When G is unknown,
  // Smile can stop before the otherwise arm. Other partial groups prove nothing.
  const root = single(plan.action), actual = single(group.action);
  const marker = [{url:'http://hl7.org/fhir/StructureDefinition/cqf-applicabilityBehavior',valueString:'any'}];
  if (!root || !actual || root.condition || actual.condition || root.input || actual.input ||
      root.definitionCanonical || actual.resource || !isDeepStrictEqual(root.extension, marker) ||
      !isDeepStrictEqual(actual.extension, marker) || !Array.isArray(root.action) || root.action.length !== 2) return false;
  const [first, fallback] = root.action;
  if (!paused(first, single(actual.action)) || fallback?.title !== 'otherwise' || fallback.input?.length) return false;
  const expr = first.condition[0].expression;
  const other = single(fallback.condition);
  return expr.language === 'text/cql-identifier' && /^CRL branch Ref L\d+C\d+$/.test(expr.expression) &&
    other?.kind === 'applicability' && isDeepStrictEqual(other.expression, {...expr, expression:'Not ' + expr.expression});
}

// REFACTOR:grounded. Record a single unambiguous disposition from this very evaluation.
// A projected handoff has no Task, and an empty RequestGroup alone proves nothing.
export function dtrDecision(params: any, planId:string, projection?:LocalCanonicalReviewProjection) {
  const entries = params?.parameter?.find((p:any)=>p.name==='return')?.resource?.entry ?? [];
  const targets = new Set<string>();
  let tasks=0;
  const labels:string[]=[];
  for (const {resource:r} of entries) if(r?.id && r.resourceType!=='RequestGroup') {
    targets.add(r.resourceType+'/'+r.id);
    if(r.resourceType==='Task') tasks++;
  }
  let produced=0;
  function visit(actions:any[]) {
    for (const a of actions ?? []) {
      if(targets.has(a?.resource?.reference)) {
        produced++;
        if(a.title) labels.push(a.title);
      }
      if(a?.action) visit(a.action);
    }
  }
  for (const {resource:r} of entries) if(r?.resourceType==='RequestGroup') visit(r.action);
  const handoffs=projection ? localCanonicalHandoffs(params,planId,projection) : [];
  const terminal=tasks>0 || produced>0 || handoffs.length>0;
  const actualDisposition=produced===1 && tasks<=1 && labels.length===1 && !handoffs.length ? labels[0] :
    !tasks && !produced && handoffs.length===1 ? handoffs[0].label : undefined;
  // REFACTOR:grounded. A reached local output and a verified transfer of the whole form
  // are different when another branch is unresolved or produced a conflicting result.
  const canonicalHandoff = projection && !tasks && !produced && handoffs.length === 1
    ? submittedHandoff(params, planId, projection, handoffs[0]) : undefined;
  return {terminal,actualDisposition,...(canonicalHandoff ? {canonicalHandoff} : {})};
}

/** What the engine returned, reduced to the two things a result consumer needs. */
interface ExtractedResults {
  bindingError?: string;
  questionnaire?: Record<string, unknown>;
  questionnaireResponse?: Record<string, unknown>;
  /** Bounded diagnostic text; every returned outcome is still inspected. */
  errors?: string[];
}

/**
 * Pull the Questionnaire and QuestionnaireResponse out of an `$apply` Parameters envelope.
 *
 * They arrive nested — `Parameters.parameter[].resource` is a Bundle whose entries include a
 * RequestGroup, and the Questionnaire may be a top-level entry OR contained on one. Both are searched,
 * because which one it is depends on engine version and is not worth coupling to.
 */
export function extractResults(params: Record<string, unknown>, listMode = false, planDefinitionId?: string): ExtractedResults {
  const out: ExtractedResults = {};
  // REFACTOR:grounded: inspect all embedded outcomes, even after finding the Q/QR.
  // The process capture bounds total input. Bound displayed text, never error detection.
  const pending: unknown[] = [params];
  const seen = new Set<object>();
  while (pending.length > 0) {
    const item = pending.pop();
    if (!item || typeof item !== "object" || seen.has(item)) continue;
    seen.add(item);
    const res = item as Record<string, unknown>;
    if (res.resourceType === "Questionnaire" || res.resourceType === "QuestionnaireResponse") {
      const key = res.resourceType === "Questionnaire" ? "questionnaire" : "questionnaireResponse";
      if (listMode && out[key]) out.bindingError = `Ambiguous native output: multiple ${res.resourceType} resources.`;
      out[key] ??= res;
    }
    if (res.resourceType === "OperationOutcome" && Array.isArray(res.issue)) {
      for (const raw of res.issue) {
        if (!raw || typeof raw !== "object") continue;
        const issue = raw as Record<string, unknown>;
        if (issue.severity !== "error" && issue.severity !== "fatal") continue;
        const errors = out.errors ??= [];
        if (errors.length >= 5) continue;
        const details = issue.details as { text?: unknown } | undefined;
        const detail = [issue.diagnostics, details?.text, issue.code]
          .find((value): value is string => typeof value === "string" && value.trim().length > 0);
        errors.push((issue.severity + ": " + (detail ?? "OperationOutcome reported an error")).replace(/\s+/g, " ").slice(0, 300));
      }
    }
    // Reverse for stable document-order traversal, including Parameters.part and Bundle.response.outcome.
    const children = Object.values(res);
    for (let i = children.length - 1; i >= 0; i--) {
      if (children[i] && typeof children[i] === "object") pending.push(children[i]);
    }
  }
  // Resolve the original canonical before normalization rewrites the saved reference.
  if (listMode && !out.bindingError && out.questionnaireResponse) {
    const q = out.questionnaire, ref = out.questionnaireResponse.questionnaire;
    if (!q || typeof q.url !== "string" || !q.url ||
        (ref !== q.url && !(typeof q.version === "string" && q.version && ref === q.url + "|" + q.version))) {
      out.bindingError = "The native QuestionnaireResponse does not reference its Questionnaire.";
    }
  }
  if (listMode && planDefinitionId && out.questionnaire && out.questionnaire.id !== planDefinitionId) {
    out.bindingError ??= "The native Questionnaire does not belong to this PlanDefinition.";
  }
  return out;
}

/**
 * The most explanatory line of a JVM stderr, appended to a failure reason.
 *
 * Prefers an explicit error/exception line over the tail, because the tail of a stack trace is
 * usually a frame rather than the message. Bounded, so a manifest entry stays one readable line.
 */
export function describeStderr(stderr: string, limit = 300): string {
  const lines = stderr
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const best =
    lines.find((l) => /^(Error|Exception|Caused by)|Could not find or load|(Error|Exception):/.test(l)) ??
    lines[lines.length - 1];
  if (!best) return "";
  return ` — ${best.length > limit ? `${best.slice(0, limit)}…` : best}`;
}

/** Classify an engine outcome. ⚠ Every case gets exactly one terminal state; absence is never a state. */
export function classify(
  results: ExtractedResults,
  stderr: string,
  timedOut: boolean,
  exitCode: number | null,
  outputReadable = true,
): { state: ProducerCaseState; reason?: string } {
  if (timedOut) return { state: "timeout", reason: "per-case wall timeout" };
  if (exitCode !== 0) {
    // ⚠ CARRY THE CAUSE. `driver exited 1` is what a missing PropertiesLauncher, a driver compiled
    // against another engine (`NoSuchMethodError`), a class above the runtime floor
    // (`UnsupportedClassVersionError`) and a bad `loader.path` (`ClassNotFoundException: ApplyDriver`)
    // ALL look like. Reporting the bare exit code hands a user N identical lines and no cause, while
    // the JVM already said exactly what was wrong on a stderr we captured and then dropped.
    return { state: "failed", reason: `driver exited ${exitCode ?? "signal"}${describeStderr(stderr)}` };
  }
  // ⚠ UNREADABLE OUTPUT IS A FAILURE, NOT AN EMPTY RESULT. An earlier cut turned an unparseable stdout
  // into `{}` and then classified it `no-questionnaire` — recording "the policy asked nothing" for a run
  // whose output we could not read at all. Those are opposite facts.
  if (!outputReadable) {
    return { state: "failed", reason: "driver produced no readable JSON on stdout" };
  }
  // ⚠ An engine can exit 0 having reported errors in its OperationOutcome. Treating a clean exit as
  // proof of a clean run is what made the very first apply against our layout look successful.
  // REFACTOR:grounded: FHIR error/fatal outcomes take precedence over successful-looking forms.
  if (results.errors?.length) {
    return { state: "failed", reason: ("engine OperationOutcome — " + results.errors.join("; ")).slice(0, 1100) };
  }
  const otherErrors = stderr.split(/\r?\n/).filter(line => !/multiple values for a non repeating group/i.test(line)).join("\n");
  if (/\bERROR\b|encountered exception/i.test(otherErrors)) {
    return { state: "failed", reason: `engine reported an error${describeStderr(stderr)}` };
  }
  // Preserve the known repeats/population diagnostic as its own case state. The aggregate
  // unsuccessful count includes degradation; the state does not certify a disposition.
  if (results.bindingError) return { state: "failed", reason: results.bindingError };
  const populateError = /multiple values for a non repeating group/i.test(stderr);
  if (!results.questionnaire) {
    return populateError
      ? { state: "populate-degraded", reason: "populate error; no questionnaire produced" }
      : { state: "no-questionnaire", reason: "engine offered no questionnaire for this path" };
  }
  if (populateError) {
    return { state: "populate-degraded", reason: "multiple values for a non repeating group" };
  }
  return { state: "generated" };
}

/** Run one case. Bounded, isolated, and it writes nothing unless the engine produced something. */
export async function runOneCase(ctx: RunContext, c: RunOneCase): Promise<ProducerCaseEntry> {
  const ready = driverReady();
  if (!ready.ok) {
    return {
      caseName: c.caseName,
      compartmentDir: `patient/${c.compartmentId}`,
      state: "failed",
      reason: `the shipped driver class is missing at ${ready.expectedAt}`,
    };
  }
  const args=driverArgs({
      jvmFlags: jvmFlags(ctx.bounds),
      engineJarPath: ctx.engineJarPath,
      dtrJar: ctx.dtrJar, dtrCaseSplit: ctx.dtrCaseSplit,
      loaderPath: ready.loaderPath,
      repoPath: c.repoPath,
      planDefinitionId: ctx.planDefinitionId,
      subjectReference: c.subjectReference,
    });
  const options={
      timeoutMs: ctx.bounds.batchTimeoutMs,
      maxBytes: ctx.bounds.maxCapturedBytes,
      signal: ctx.signal,
      ...(ctx.evidence ? {captureOutput:true} : {}),
    };
  const startedAt=new Date().toISOString(),started=performance.now();
  const mode=ctx.runtime?.mode??'isolated';
  ctx.evidence?.request({schemaVersion:1,operation:ctx.dtrJar ? 'dtr-case' : 'applyR5',kind:'invocation-descriptor',javaExe:ctx.javaExe,args,
    nativeMode:mode,reservedWorkerPid:ctx.runtime?.pid??null,planDefinitionId:ctx.planDefinitionId,subjectReference:c.subjectReference,
    ...(ctx.dtrJar ? {dataLocation:'repository',dataBundle:{type:'collection',firstEntry:ctx.dtrCaseSplit}}
      : {dataBundle:null,dataLocation:'repository'}),
    repositoryPath:c.repoPath,bounds:ctx.bounds,startedAt});
  const proc=ctx.runtime?await ctx.runtime.run(args,options):await runNativeProcess(ctx.javaExe,args,options);
  const { stdout, stderr } = proc;
  const params = parseDriverStdout(stdout);
  ctx.evidence?.result(proc,params,{startedAt,finishedAt:new Date().toISOString(),elapsedMs:performance.now()-started},mode);
  const timedOut = proc.failure === "timeout";
  if (proc.failure && !timedOut) return {
    caseName: c.caseName, compartmentDir: `patient/${c.compartmentId}`, state: "failed",
    reason: `${proc.failure}${describeStderr(stderr)}`,
    ...(!proc.cleanupConfirmed ? { cleanupUncertain: true } : {}),
  };

  // REFACTOR:grounded. A raw apply response cannot be promoted as a verified DTR case.
  if (ctx.dtrJar && proc.status === 0 && !hasDtrCaseEcho(params))
    return { caseName:c.caseName, compartmentDir:"patient/"+c.compartmentId, state:"failed", reason:"Missing DTR case result." };
  const results = params ? extractResults(params, ctx.listMode, ctx.planDefinitionId) : {};
  const { state, reason } = classify(results, stderr, timedOut, proc.status, params !== undefined);

  const decision=ctx.dtrJar && (state==='generated' || state==='no-questionnaire')
    ? dtrDecision(params,ctx.planDefinitionId,ctx.localReview) : undefined;
  if(decision && state==='no-questionnaire' && !decision.terminal &&
     (results.questionnaireResponse || !sourceOnlyNoForm(params,ctx.dtrPlan,c.subjectReference)))
    return {caseName:c.caseName,compartmentDir:'patient/'+c.compartmentId,state:'failed',reason:'No form, source-only pause or confirmed terminal action.'};
  const entry: ProducerCaseEntry = {
    ...(decision ? {terminal:decision.terminal} : {}),
    ...(state === 'generated' && decision?.canonicalHandoff ? {canonicalHandoff:decision.canonicalHandoff} : {}),
    ...(decision?.actualDisposition ? {actualDisposition:decision.actualDisposition} : {}),
    caseName: c.caseName,
    compartmentDir: `patient/${c.compartmentId}`,
    state,
    ...(reason ? { reason } : {}),
  };
  if (state !== "generated" && state !== "populate-degraded") return entry;

  // ⚠ Normalise BEFORE writing: the engine stamps every case's Questionnaire with the PlanDefinition's
  // id and points the response at a timestamped canonical the Questionnaire does not carry.
  const norm = normalizePersistedPair(results.questionnaire, results.questionnaireResponse, c.compartmentId);
  if (!pairIsConsistent(norm.questionnaire, norm.questionnaireResponse)) {
    return { ...entry, state: "failed", reason: "persisted Q/QR pair does not resolve to itself" };
  }

  const artifacts: NonNullable<ProducerCaseEntry["artifacts"]> = [];
  for (const [resource, type] of [
    [norm.questionnaire, "Questionnaire"],
    [norm.questionnaireResponse, "QuestionnaireResponse"],
  ] as const) {
    if (!resource) continue;
    const dir = caseResultsTypeDir(c.compartmentId, type);
    mkdirSync(path.join(ctx.artifactRoot, dir), { recursive: true });
    const id = String(resource.id ?? c.compartmentId);
    const rel = `${dir}/${id}.json`;
    const bytes = `${JSON.stringify(resource, null, 2)}\n`;
    writeFileSync(path.join(ctx.artifactRoot, rel), bytes, "utf8");
    artifacts.push({
      id,
      path: rel,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      resourceType: type,
    });
  }
  return { ...entry, artifacts };
}

/**
 * Remove a trailing engine run-timestamp (`-YYYY-MM-DD-HH.MM.SS`) from a version string.
 *
 * Deliberately a SUFFIX strip rather than a reconstruction: the rest of the version is the engine’s to
 * compose, and rebuilding it here would silently drop anything it adds later. A version that carries no
 * timestamp is returned untouched.
 */
export function stripRunTimestamp(version: unknown): string | undefined {
  if (typeof version !== "string") return undefined;
  const stripped = version.replace(/-[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{2}[.][0-9]{2}[.][0-9]{2}$/, "");
  return stripped.length > 0 ? stripped : undefined;
}

/**
 * ⭐⭐ NORMALISE THE PERSISTED PAIR so it is internally consistent and reproducible.
 *
 * ⚠ TWO DEFECTS, BOTH MEASURED on real engine output, both invisible until someone asked what identity a
 * per-case Questionnaire carries:
 *
 *  1. EVERY case's Questionnaire arrives with the SAME id — the PlanDefinition's — while carrying
 *     DIFFERENT content per case (each form holds only what its path reached). N distinct resources
 *     claiming one identity. They do not collide on disk only because each sits in its own compartment
 *     directory; anything that flattened them, or resolved by id, would bind whichever it saw first.
 *
 *  2. The QuestionnaireResponse references a VERSIONED canonical that embeds the RUN TIMESTAMP:
 *         …/Questionnaire/<pd-id>|1.0.0-<compartmentId>-2026-09-03-03.22.02
 *     while the persisted Questionnaire's `url` carries no version at all. So the pair does not resolve
 *     to itself, and a re-run rewrites the reference — churning the diff of a committed artifact on every
 *     execution, with nothing about the content having changed.
 *
 * Both are fixed here rather than in the driver: the engine's output is what it is, and the producer owns
 * what gets written down.
 */
export function normalizePersistedPair(
  questionnaire: Record<string, unknown> | undefined,
  questionnaireResponse: Record<string, unknown> | undefined,
  compartmentId: string,
): { questionnaire?: Record<string, unknown>; questionnaireResponse?: Record<string, unknown> } {
  if (!questionnaire) return { questionnaire, questionnaireResponse };

  // Compartment-derived, so a case's form has an identity that is its own and is stable across runs.
  //
  // ⚠ CAP WITH A HASH, NEVER `.slice(64)`. A bare truncation silently DELETES the discriminator when
  // the engine id already fills the FHIR id ceiling — and a CRL PlanDefinition id is
  // `<package>-<decision>-<hash>`, so reaching 64 is ordinary for a real policy, not an edge case.
  // MEASURED by the IEHP KE: a 64-char engine id gave all 44 of their compartments ONE id, which is
  // exactly the collision compartment-suffixing exists to prevent. It survived our own tests because
  // the fixture id is 36 chars, and it is invisible from the pane because `caseResultsTypeDir` keys on
  // the compartment DIRECTORY — it only bites when something loads these into a repository keyed by
  // `id`, at which point 43 of 44 are clobbered in silence.
  //
  // `uniqueCapSlug` hashes the FULL string, so two compartments sharing a stem still separate.
  // (`uniqueCapSlugForSuffix` is the wrong tool here: it guarantees <= 64 only for a suffix of <= 52
  // chars, and a compartmentId is capped at 56.)
  const qId = uniqueCapSlug(`${String(questionnaire.id ?? "questionnaire")}-${compartmentId}`, 64);
  const baseUrl = String(questionnaire.url ?? "");
  const qUrl = baseUrl ? `${baseUrl}-${compartmentId}` : undefined;

  // ⚠ STRIP THE RUN CLOCK. The engine stamps `version` as `<base>-<compartmentId>-YYYY-MM-DD-HH.MM.SS`
  // and `authored` as the instant that case was applied. These are COMMITTED artifacts, so every
  // re-run rewrites every file with no semantic change: the IEHP KE measured all 88 of theirs churning
  // across two identical runs. That buries a real diff under timestamp noise and defeats the obvious
  // integrity check — re-run and compare — because the comparison can never succeed.
  //
  // It is not even stable WITHIN one run: our own fixture emits 10.56.41, 10.56.54 and 10.57.02 for
  // three cases of a single invocation, because each `$apply` reads the clock as it runs.
  //
  // The run time is not lost — the manifest records `producedAt` for each executed case, which is where a
  // fact about the run belongs, rather than restamped into 88 artifacts that did not change.
  // This is the same defect as the versioned `QR.questionnaire` reference, in the two fields that
  // fix did not reach.
  const q: Record<string, unknown> = { ...questionnaire, id: qId, ...(qUrl ? { url: qUrl } : {}) };
  const version = stripRunTimestamp(q.version);
  if (version === undefined) delete q.version;
  else q.version = version;

  if (!questionnaireResponse) return { questionnaire: q, questionnaireResponse };

  // ⚠ Rewrite the REFERENCE in the same pass. Restamping the Questionnaire's identity while leaving the
  // response pointing at the old one produces a pair that is individually valid and jointly broken —
  // the failure mode is silence, since nothing validates the link at write time.
  const qr = {
    ...questionnaireResponse,
    ...(qUrl ? { questionnaire: qUrl } : {}),
  };
  // `authored` is 0..1 in FHIR, and an accurate "when this artifact was produced" already lives in
  // the manifest. A per-case wall-clock here buys nothing and costs idempotence.
  delete (qr as Record<string, unknown>).authored;

  return { questionnaire: q, questionnaireResponse: qr };
}

/** The pair a consumer binds must resolve to itself. Cheap to assert; expensive to discover later. */
export function pairIsConsistent(
  questionnaire: Record<string, unknown> | undefined,
  questionnaireResponse: Record<string, unknown> | undefined,
): boolean {
  if (!questionnaire || !questionnaireResponse) return true;
  const url = questionnaire.url;
  const ref = questionnaireResponse.questionnaire;
  return typeof url !== "string" || typeof ref !== "string" || ref === url;
}
