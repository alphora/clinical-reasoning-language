// REFACTOR:grounded: regression evidence limits belong to one invocation. Scratch follows native worker admission.
import { clearGeneratedDirectory } from "../generated-output";
/**
 * ⭐⭐ THE ONE PRODUCTION PIPELINE. The CLI and the MCP tool are both thin wrappers over this.
 *
 * ⚠ WRITTEN AS ONE FUNCTION ON PURPOSE. Two entry points that each orchestrate their own emit → bundle →
 * spawn → write sequence is precisely the drift that produced every hard bug in this area: a helper that
 * was right and a caller that was wrong, with tests passing on the helper. There is one sequence; both
 * surfaces call it and differ only in how they report.
 */

import { lstatSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {performance} from "node:perf_hooks";

import { emitCelSuite, type CelSuiteEmission } from "../cel/suiteEmit";
import { resolveCelSuite, type CelSuite } from "../cel/suite";
import { canonicalizeFsPath } from "../imports/paths";
import { dtrSources, dtrSourceProfiles } from './dtrSources';
import { emitResultDefinitionClosure, type DefinitionPublicationOptions } from './definitionClosure';
import { buildProducerInputs,type ProducerCaseInput } from "./caseInput";
import { isInsideResultsTree, scanOrphans, splitOrphans } from "./orphans";
import { suiteResultsManifestPath, type ProducerManifest,type ProducerCaseEntry } from "./manifest";
import { buildEngineRepoBundle } from "./repoBundle";
import { runOneCase } from "./runProducer";
import {
  DEFAULT_BOUNDS,
  resultBounds,
  type JvmBounds,
} from "./spawn";
import {nativeQuarantined,reportNativeCleanup,subscribeNativeAbort} from "./nativeProcess";
import { prepareNativeRuntime } from './runtimePreparation';
import { processInstanceId } from './runtimeIdentity';
import { DTR_SHA256 } from "./driver";
import { probeRuntimeContext, validateExpectedContext, verifyExpectedContext, type RuntimeProbeRequest, type ExpectedRuntimeContext } from './runtimeContext';
export type {RuntimeProbeRequest,RuntimeProbeOutcome,ExpectedRuntimeContext} from './runtimeContext';
export function inspectNativeRuntime(req:RuntimeProbeRequest){
  return probeRuntimeContext(req,running||shuttingDown);
}
import {withNativeRuntime,shutdownNativeRuntime,withNativeOperation,assertOutsideNativeJob,checkNativeAdmission,setNativeWorkerLimit,nativeWorkerPoolStatus,drainRetiredNativeWorkers,NativeRuntimeError,type NativeMode} from './nativeWorker';
import { digest, runtimeFingerprint } from "./runtimeFingerprint";
import { caseKey, readRetry, reusableCase, preflightOutputs, regressionRetryRoot, excludeMvDestination, canonicalOutputRoot } from "./retry";
import { isImplementedUseCase, type ResultUseCase } from "./useCases";
import { BatchEvidenceWriter, EVIDENCE_LIMITS, REGRESSION_EVIDENCE_MIB, validateEvidenceRoot, type EvidenceReceipt } from './batchEvidence';
import { listPublicationOptions, verifyRegressionResults } from "./verifiedRegression";

export interface ProduceRequest {
  /** New private directory for bounded evidence from these same native calls. No replay. */
  evidenceRoot?: string;
  /** Independently obtained from inspectNativeRuntime in this same process before the batch. */
  expectedRuntimeContext?:ExpectedRuntimeContext;
  nativeMode?:NativeMode;
  /** Generate the saved form using local Smile package and next-question services. */
  questionnaireMode?:"dtr";
  /** Reconstruct the existing CEL inputs when upgrading a saved regression tree. */
  savedInputClock?: string;
  /** Independent case concurrency in the same reusable native pool. Default retains configured limit1. */
  workerLimit?:number;
  celPath: string;
  crlPath: string;
  /** MV captures these once and uses them for Save, freshness and native refresh. Omitted retains normal defaults. */
  definitionOptions?: DefinitionPublicationOptions;
  useCase: ResultUseCase;
  /** Deprecated: false is refused. Normal runs replace tests/results; explicit retry retains verified successes. */
  prune?: boolean;
  /** Artifact root the `tests/results/` tree hangs from. */
  outRoot: string;
  /**
   * ⚠ THE ENGINE JAR — ONE FILE, AND THE ONLY ONE. It is verified against `jarSha256` and then
   * executed; there is deliberately NO second path to override what runs. An `engineJarPath`
   * override briefly existed here and no caller ever set it — its only reachable effect was to let a
   * caller hash jar A, execute jar B, and record A's sha in the manifest as provenance for B.
   */
  /**
   * ⚠ OPTIONAL. Omitted → the CRL engine cache copy, if it is there. The consumer should not
   * have to restate a constant we own; requiring it is what made this tool unreachable in the field.
   */
  jarPath?: string;
  /** ⚠ OPTIONAL. Omitted → the sha256 this build pins. Pass one only to pin something else. */
  jarSha256?: string;
  bounds?: JvmBounds;
  caseTimeoutMs?: number;
  /** Retain compatible successful rows; retry the remaining cases. */
  retryFailed?: boolean;
  signal?: AbortSignal;
  crlVersion: string;
}

export type ProduceOutcome =
  | { ok: false; reason: string; detail?: string[]; evidence?: EvidenceReceipt }
  | {
      ok: true;
      manifest: ProducerManifest;
      manifestPath: string;
      /** Compatibility field: empty on success; incomplete suite emission returns ok:false before production. */
      notEmitted: string[];
      /** Q/QR this run DELETED from the results tree. Normal replacement precedes production; this lists post-run stale files removed during retry. */
      pruned: string[];
      /** Unclaimed files left after a failed removal. */
      orphaned: string[];
      /** Symlinks found under the results tree and deliberately not followed. */
      skippedLinks: string[];
      failed: number;
      /** List-mode staging check, independent of clinical success and private evidence. */
      readiness?: { ok: true } | { ok: false; reason: string };
      workerPool?:{workerLimit:number;workerPids:number[];nativeCalls:number;peakActiveCases:number;elapsedMs:number};
      evidence?: EvidenceReceipt;
      java: { exe: string; major: number };
      /**
       * The engine jar that actually ran, and whether it was DEFAULTED.
       *
       * ⚠ REPORTED, NEVER PUT IN THE MANIFEST. It is an absolute machine-local path, so committing it
       * would make the artifact machine-specific and re-break the idempotence just fixed. But a 215 MB
       * file resolved silently from `~/.m2` is a file the user does not know they have — so it goes in
       * the OUTPUT every run, where it is visible and costs the artifact nothing.
       */
      engineJar: { path: string; defaulted: boolean };
    };

/**
 * Run the producer over every emitted case.
 *
 * Refuses rather than degrades at each precondition, because every one of them, when skipped, produced a
 * plausible-looking empty success in an earlier cut of this code.
 */
let running = false;
let shuttingDown = false;
let activeAbort: AbortController | undefined;
let activeWork: Promise<ProduceOutcome> | undefined;

/** Cancel only for server lifecycle shutdown. Per-request cancellation uses req.signal. */
export async function shutdownProducer(): Promise<void> {
  assertOutsideNativeJob("shutdownProducer");
  shuttingDown = true;
  activeAbort?.abort();
  await activeWork;
  await shutdownNativeRuntime();
}
type RegressionOptions = Omit<ProduceRequest, "outRoot" | "celPath"> & { evidenceBatchMiB?: number };
async function guardedProduction(req: RegressionOptions, make: () => ProduceRequest, purpose: "mv" | "regression"): Promise<ProduceOutcome> {
  // Terminal lifecycle refusal remains ahead of operation/barrier admission.
  if (nativeQuarantined()) return { ok: false, reason: "Native cleanup was not confirmed; restart this server after checking its reported process failure." };
  if (running || shuttingDown) return { ok: false, reason: "Native producer is busy or shutting down." };
  if (req.signal?.aborted) return { ok: false, reason: "Native production cancelled." };
  // REFACTOR:grounded. The current evidence format describes exactly one raw apply per case.
  if (req.questionnaireMode !== undefined && (req.questionnaireMode !== "dtr" || purpose !== "regression"))
    return {ok:false,reason:"questionnaireMode dtr is only supported by regression production."};
  if (req.questionnaireMode && req.evidenceRoot !== undefined)
    return {ok:false,reason:"DTR case generation cannot write single-apply evidence."};
  if (req.savedInputClock!==undefined && (req.questionnaireMode!=="dtr" ||
      typeof req.savedInputClock!=="string" || !Number.isFinite(Date.parse(req.savedInputClock)) ||
      new Date(req.savedInputClock).toISOString()!==req.savedInputClock))
    return {ok:false,reason:"savedInputClock requires a DTR regression and a UTC ISO timestamp."};
  const budget = req.evidenceBatchMiB;
  if (budget !== undefined) {
    if (purpose !== "regression" || !req.evidenceRoot) return { ok: false, reason: "evidenceBatchMiB requires regression with evidenceRoot." };
    if (!Number.isSafeInteger(budget) || budget < 1 || budget > 4096) return { ok: false, reason: "evidenceBatchMiB must be an integer from 1 to 4096." };
  }
  if(req.expectedRuntimeContext!==undefined){try{validateExpectedContext(req.expectedRuntimeContext);}catch(error){return {ok:false,reason:String(error)};}}
  if(req.workerLimit!==undefined){
    if(!Number.isSafeInteger(req.workerLimit)||req.workerLimit<1||req.workerLimit>32)return {ok:false,reason:"workerLimit must be an integer from1to32."};
    try{assertOutsideNativeJob("Producer worker-limit configuration");}catch(error){return {ok:false,reason:String(error)};}
  }
  running = true;
  const started=performance.now(),controller = new AbortController(); activeAbort = controller;
  const stopCancel=subscribeNativeAbort(req.signal,()=>controller.abort());
  const work:Promise<ProduceOutcome> = withNativeOperation<ProduceOutcome>(controller.signal,async signal=>{
    try {
      const bounds = resultBounds(req.bounds, req.caseTimeoutMs);
      if(signal?.aborted)return {ok:false,reason:"Native production cancelled."};
      if(req.workerLimit!==undefined)await setNativeWorkerLimit(req.workerLimit);
      return await produceSuiteResults({...make(),bounds,signal},purpose,budget);
    } catch (error) { return { ok: false, reason: String(error) }; }
  }).catch(error=>({ok:false as const,reason:String(error)})).then(result=>{
    if(result.ok&&result.workerPool)result.workerPool.elapsedMs=performance.now()-started;
    return result;
  }).finally(()=>{
    stopCancel();activeAbort=undefined;
    if(!nativeQuarantined())running=false;
  });
  activeWork=work;return work;
}

export function produceResults(req: ProduceRequest): Promise<ProduceOutcome> {
  return guardedProduction(req, () => req, "mv");
}

/** Public API is asynchronous: await completion, including owned-process cleanup. */
export function produceRegressionResults(req: RegressionOptions & { projectPath: string; retryFrom?: string }): Promise<ProduceOutcome> {
  return guardedProduction(req, () => {
    if (req.retryFailed && !req.retryFrom) throw new Error("Regression retry requires retryFrom.");
    return { ...req, celPath: req.projectPath, retryFailed: Boolean(req.retryFrom),
      outRoot: req.retryFrom ? regressionRetryRoot(req.retryFrom) : mkdtempSync(path.join(tmpdir(), "crl-regression-")) };
  }, "regression");
}

// REFACTOR:grounded: case-set selection is the only difference between these operations.
async function produceSuiteResults(req: ProduceRequest, purpose: "mv" | "regression", evidenceBatchMiB?: number): Promise<ProduceOutcome> {
  if (!isImplementedUseCase(req.useCase)) return { ok: false, reason: `use case "${req.useCase}" has no driver yet` };
  if (req.prune === false) return { ok: false, reason: "prune:false is no longer supported. Generated output is replaced; use Git for recovery or an explicit scratch output root." };
  req = { ...req, outRoot: canonicalOutputRoot(req.outRoot) };
  const selection = resolveCelSuite(req.celPath, purpose);
  if (!selection.ok) return { ok: false, reason: "Invalid CEL suite", detail: selection.diagnostics.map(d => d.message) };
  let evidence:BatchEvidenceWriter|undefined;
  const attachEvidence=(result:ProduceOutcome):ProduceOutcome=>evidence?{...result,evidence:evidence.finish(result.ok?undefined:result.reason)}:result;
  try {
    const suite = selection.suite;
    if (purpose === "mv" && (suite.caseLists || lstatSync(path.join(req.outRoot, suiteResultsManifestPath("regression")), { throwIfNoEntry: false }))) {
      return { ok: false, reason: "MV uses the full regression result manifest for case lists. Install the verified tests/results tree from native regression. Existing results were preserved." };
    }
    if(req.expectedRuntimeContext&&!suite.files.length)return {ok:false,reason:"Bound native production requires a nonempty CEL suite; existing results were preserved."};
    if (suite.policyPath && canonicalizeFsPath(req.crlPath) !== canonicalizeFsPath(suite.policyPath)) return { ok: false, reason: "crlPath must be the policy covered by every selected CEL file." };
    if (purpose === "regression" && req.retryFailed) excludeMvDestination(req.outRoot, suite.projectRoot);
    if (suite.caseLists) req = { ...req, definitionOptions: listPublicationOptions(suite.projectRoot, req.definitionOptions) };
    const previous = req.retryFailed ? readRetry(req.outRoot, purpose, req.useCase, !!suite.caseLists) : undefined;
    const clock = previous?.provenance.inputClock ?? req.savedInputClock;
    if(req.savedInputClock && req.savedInputClock!==clock) throw Error("Cannot retry with a different saved input clock.");
    const emission = emitCelSuite(suite, clock ? new Date(clock) : undefined);
    if (emission.result.diagnostics.some(d => d.severity === "error")) return { ok: false, reason: "CEL suite did not emit completely", detail: emission.result.diagnostics.map(d => d.message) };
    preflightOutputs(req.outRoot, purpose, []);
    if (previous && !suite.files.length) throw new Error("Cannot retry an empty suite; run without retry.");
    if (req.signal?.aborted || nativeQuarantined()) return { ok: false, reason: "Native production cancelled or cleanup unconfirmed." };
    if(req.evidenceRoot!==undefined){
      const inputs=buildProducerInputs(emission.result);
      if(inputs.diagnostics.length)return {ok:false,reason:'CEL cases have no native input',detail:inputs.diagnostics.map(d=>d.message)};
      const root=validateEvidenceRoot(req.evidenceRoot,[suite.projectRoot,req.outRoot,path.dirname(path.resolve(req.crlPath))]);
      const limits = purpose === 'mv' ? EVIDENCE_LIMITS : { ...EVIDENCE_LIMITS, batchBytes: (evidenceBatchMiB ?? REGRESSION_EVIDENCE_MIB) * 1024 * 1024 };
      evidence=new BatchEvidenceWriter(root,{producerVersion:req.crlVersion,suite:suite.purpose,useCase:req.useCase,inputClock:emission.clock},inputs.inputs,limits);
    }
    if (!suite.files.length) clearGeneratedDirectory(path.join(req.outRoot, "tests/results"));
    const result = suite.files.length ? await produceCandidate(req, suite, emission, previous,evidence) : emptyResult(req, suite, emission);
    if (!result.ok) return attachEvidence(result);
    mkdirSync(path.dirname(result.manifestPath), { recursive: true });
    writeFileSync(result.manifestPath, JSON.stringify(result.manifest, null, 2) + "\n");
    if (nativeQuarantined()) {
      if (suite.caseLists) result.readiness = { ok: false, reason: "Native cleanup is unconfirmed." };
      return attachEvidence(result);
    }
    // Existing results-tree cleanup, once for the complete selected case set.
    const scan = scanOrphans(req.outRoot, result.manifest);
    const { prunable, reportOnly } = splitOrphans(scan.orphans, req.useCase);
    // Report superseded per-file manifests; readers use only the returned suite manifest.
    for (const name of readdirSync(path.dirname(result.manifestPath))) {
      if (/^questionnaire-manifest-.*\.json$/.test(name) && name !== path.basename(result.manifestPath)) prunable.push(`tests/results/${name}`);
    }
    const pruned: string[] = [];
    for (const rel of prunable) {
      if (!isInsideResultsTree(req.outRoot, rel) && !/^tests\/results\/questionnaire-manifest-[^/]+\.json$/.test(rel)) { reportOnly.push(rel); continue; }
      try { rmSync(path.join(req.outRoot, rel)); pruned.push(rel); }
      catch { reportOnly.push(rel); }
    }
    if (suite.caseLists) {
      // Match the installed reader's defaults and verify the final tree after pruning.
      const readiness = verifyRegressionResults(suite.projectRoot, { resultsRoot: req.outRoot,
        runtimeSha256: req.expectedRuntimeContext?.runtimeSha256 });
      result.readiness = readiness.ok ? { ok: true } : readiness;
    }
    return attachEvidence({ ...result, pruned, orphaned: reportOnly.sort(), skippedLinks: scan.skippedLinks });
  } catch (error) { return attachEvidence({ ok: false, reason: String(error) }); }
}

function emptyResult(req: ProduceRequest, suite: CelSuite, emission: CelSuiteEmission): Extract<ProduceOutcome, { ok: true }> {
  return { ok: true, manifest: { schemaVersion: 1, celLibrary: suite.purpose, useCase: req.useCase, generatedAt: emission.clock, provenance: { crlVersion: req.crlVersion }, cases: [] }, manifestPath: path.join(req.outRoot, suiteResultsManifestPath(suite.purpose)), notEmitted: [], pruned: [], orphaned: [], skippedLinks: [], failed: 0, java: { exe: "not invoked (empty suite)", major: 0 }, engineJar: { path: "not invoked (empty suite)", defaulted: req.jarPath === undefined } };
}

async function produceCandidate(req: ProduceRequest, suite: CelSuite, emission: CelSuiteEmission, previous?: ProducerManifest,evidence?:BatchEvidenceWriter): Promise<ProduceOutcome> {
  if (!isImplementedUseCase(req.useCase)) {
    return { ok: false, reason: `use case "${req.useCase}" has no driver yet` };
  }

  // ⭐ RESOLVE THE JAR BEFORE VERIFYING IT. Both parameters used to be REQUIRED, which meant a
  // consumer could not construct the call at all without already possessing a 215 MB artifact and its
  // hash — and the refusal that names the download URL sits AFTER the call they cannot make. As the
  // IEHP KE put it: "the gate is not the failure path — it is the signature." They recovered the URL
  // by reading back an agent-to-agent message thread, because it existed nowhere in the shipped tool.
  const prepared=await prepareNativeRuntime({...req,bounds:req.bounds??DEFAULT_BOUNDS});
  if(!prepared.ok)return prepared;
  const {environment,jarPath,java,spec}=prepared;
  // The private execution copy observes handoffs locally. Published definitions retain their original canonicals.
  const closure = emitResultDefinitionClosure(req.crlPath, req.definitionOptions, suite.caseLists ? "mv" : suite.purpose);
  const two = closure.emitted;
  // ⚠ A partial definition closure makes the engine evaluate a different artifact from the one the CEL
  // oracle describes, so every downstream state would be measured against the wrong definitions.
  if (two.success === false || (two.hardErrors?.length ?? 0) > 0) {
    return {
      ok: false,
      reason: "the CRL emit did not succeed",
      detail: (two.hardErrors ?? []).map((e) => String((e as { kind?: string }).kind ?? "error")),
    };
  }

  const sources=spec.dtrJar ? dtrSources(two) : undefined;
  const cql = closure.cql;
  const { inputs, diagnostics } = buildProducerInputs(emission.result);
  if (diagnostics.length) return { ok: false, reason: "CEL cases have no native input", detail: diagnostics.map(d => `${d.sourceFile}: ${d.message}`) };
  const notEmitted: string[] = [];

  const defs = closure.definitions;
  // ⚠ Select by the emitter's own `type` coding, never by a regex over ids: a root decision named "TAR"
  // matches no name heuristic, and an included artifact can match one by accident.
  const roots = defs.filter(
    (r) =>
      r.resourceType === "PlanDefinition" &&
      ((r.type as { coding?: { code?: string }[] } | undefined)?.coding ?? []).some(
        (c) => c.code === "workflow-definition",
      ),
  );
  if (roots.length !== 1) {
    return {
      ok: false,
      reason:
        roots.length === 0
          ? "no root PlanDefinition (type `workflow-definition`) in the emitted definitions"
          : `ambiguous root: ${roots.length} PlanDefinitions carry type \`workflow-definition\``,
      detail: roots.map((r) => String(r.id)),
    };
  }
  const planDefinitionId = String(roots[0].id);
  evidence?.definitions(defs,cql,closure.definitionClosureSha256!,planDefinitionId,[req.crlPath,...suite.files.map(f=>f.path)],closure.projection);

  preflightOutputs(req.outRoot, suite.purpose, inputs);
  const workerPids=new Set<number>();
  // Release this short borrow before queueing cases: there is no suite-long reservation.
  const runtime=await withNativeRuntime(spec,async native=>{
    if(native.pid)workerPids.add(native.pid);
    return runtimeFingerprint(java.javaExe,jarPath,spec.bounds,req.signal,environment,native,spec.dtrJar);
  });
  if(!runtime.cleanupConfirmed)reportNativeCleanup(false);
  if(!runtime.sha256)return {ok:false,reason:runtime.reason??"Native runtime probe failed."};
  const definitionClosureSha256 = closure.definitionClosureSha256!;
  const runtimeSha256 = digest({ runtime: runtime.sha256, crlVersion: req.crlVersion, jar: prepared.jarSha256 });
  const context=req.expectedRuntimeContext?verifyExpectedContext(req.expectedRuntimeContext,prepared,runtime.sha256,req.crlVersion):undefined;
  evidence?.runtime({processInstanceId,...context,javaExe:java.javaExe,javaMajor:java.major,engineJarPath:jarPath,engineJarSha256:prepared.jarSha256,
    fingerprintSha256:runtime.sha256,bounds:spec.bounds,nativeMode:req.nativeMode??'worker'},runtimeSha256);
  if (previous && (previous.provenance.questionnaireMode !== req.questionnaireMode || previous.provenance.runtimeSha256 !== runtimeSha256 ||
      previous.provenance.definitionClosureSha256 !== definitionClosureSha256 || JSON.stringify(previous.provenance.localReview) !== JSON.stringify(closure.projection))) {
    return { ok: false, reason: "Cannot retry: definitions or runtime changed. Run without retry." };
  }
  if (req.signal?.aborted || nativeQuarantined()) return { ok: false, reason: "Native production cancelled or cleanup unconfirmed." };
  if (!previous) clearGeneratedDirectory(path.join(req.outRoot, "tests/results"));
  const prior = new Map(previous?.cases.map(c => [caseKey(c), c]) ?? []);
  // ⚠ Build inputs go to scratch, never into the results tree.
  const scratch = mkdtempSync(path.join(tmpdir(), "crl-produce-"));

  const manifest: ProducerManifest = {
    schemaVersion: 1,
    celLibrary: suite.purpose,
    useCase: req.useCase,
    generatedAt: new Date().toISOString(),
    provenance: {
      crlVersion: req.crlVersion, producerJarSha256: prepared.jarSha256,
      inputClock: emission.clock, runtimeSha256, definitionClosureSha256,
      ...(spec.dtrJar ? {questionnaireMode: "dtr" as const, dtrSha256: DTR_SHA256} : {}),
      ...(closure.projection ? { localReview: closure.projection } : {}),
    },
    cases: [],
  };

  let activeCases=0,peakActiveCases=0,nativeCalls=0;
  const notRun=(input:ProducerCaseInput,reason:string):ProducerCaseEntry=>({sourceFile:input.sourceFile,caseId:input.caseId,caseName:input.caseName,compartmentDir:`patient/${input.compartmentId}`,state:"not-run",reason});
  const execute=async(input:ProducerCaseInput,index:number):Promise<ProducerCaseEntry>=>{
    const inputSha256=digest({input,planDefinitionId});
    const retained=reusableCase(req.outRoot,prior.get(caseKey(input)),inputSha256,suite.caseLists ? { input, planDefinitionId } : undefined);if(retained)return retained;
    if(nativeQuarantined()||req.signal?.aborted)return notRun(input,nativeQuarantined()?"Queue stopped: previous owned-process cleanup unconfirmed.":"Production cancelled before this case.");
    let started=false;
    try{
      const entry=await withNativeRuntime(spec,async (native):Promise<ProducerCaseEntry>=>{
        const actual=await runtimeFingerprint(java.javaExe,jarPath,spec.bounds,req.signal,environment,native,spec.dtrJar);
        if(!actual.cleanupConfirmed)reportNativeCleanup(false);
        if(!actual.sha256||actual.sha256!==runtime.sha256)throw new NativeRuntimeError("runtime-fingerprint","Case owner differs from the frozen preflight runtime.",actual.cleanupConfirmed);
        if(req.expectedRuntimeContext)verifyExpectedContext(req.expectedRuntimeContext,prepared,actual.sha256,req.crlVersion);
        if(nativeQuarantined()||req.signal?.aborted)return notRun(input,nativeQuarantined()?"Queue stopped: native cleanup unconfirmed.":"Production cancelled before this case.");
        const repoPath=path.join(scratch,index+".json");
        try {
          const repo=buildEngineRepoBundle({definitions:defs as never,cqlByLibraryFile:cql,caseInput:input});
          if(repo.missingCql.length)return {...notRun(input,`no CQL available for ${repo.missingCql.join(", ")}`),state:"failed"};
          writeFileSync(repoPath,JSON.stringify(repo.bundle));
          // The private driver needs only the owner profile(s) of each data entry.
          // It sees which of those profiles were actually presented by package.
          if(sources) writeFileSync(repoPath+'.sources',JSON.stringify(repo.bundle.entry.slice(defs.length)
            .map(({resource})=>dtrSourceProfiles(sources,resource))));
        } catch (error) {
          // A local input failure must not retire an unaffected Java worker.
          try { rmSync(repoPath, { force: true }); if(sources) rmSync(repoPath+'.sources',{force:true}); } catch { /* batch drain retries */ }
          return { ...notRun(input, String(error)), state: "failed", inputSha256 };
        }
        const capture=evidence?.begin(index,input,planDefinitionId,repoPath);
        activeCases++;peakActiveCases=Math.max(peakActiveCases,activeCases);started=true;
        const before=native.calls??0;let counted=false;
        try{
          const result=await runOneCase({javaExe:java.javaExe,signal:req.signal,engineJarPath:jarPath,dtrJar:spec.dtrJar,dtrCaseSplit:spec.dtrJar ? defs.length : undefined,localReview:closure.projection,bounds:spec.bounds,planDefinitionId,artifactRoot:req.outRoot,runtime:native,evidence:capture,listMode:!!suite.caseLists},
            {caseName:input.caseName,compartmentId:input.compartmentId,subjectReference:input.subjectReference,repoPath});
          nativeCalls+=(native.calls===undefined?1:native.calls-before);counted=true;
          if(result.cleanupUncertain)reportNativeCleanup(false);
          return result;
        }finally{
          if(!counted)nativeCalls+=(native.calls===undefined?1:native.calls-before);
          if(native.pid)workerPids.add(native.pid);activeCases--;
          // The batch-level cleanup retries after all jobs settle, including any partial files.
          try { rmSync(repoPath, { force: true }); if(sources) rmSync(repoPath+'.sources',{force:true}); } catch { /* retry with the scratch directory */ }
        }
      });
      return started ? {...entry,sourceFile:input.sourceFile,caseId:input.caseId,inputSha256,producedAt:new Date().toISOString()} : entry;
    }catch(error){
      const stopped=error instanceof NativeRuntimeError&&(error.code==='cancelled'||error.code==='cleanup-unconfirmed');
      return {...notRun(input,String(error)),state:!started&&stopped?"not-run":"failed",inputSha256,
        ...(started&&error instanceof NativeRuntimeError&&!error.cleanupConfirmed?{cleanupUncertain:true}:{})};
    }
  };
  const jobs=inputs.map((input,index)=>execute(input,index).then(entry=>{evidence?.finishCase(index,entry);return entry;}));
  try{
    // No early Promise.all unwind may delete a sibling's input or omit a queued case.
    const settled=await Promise.allSettled(jobs);
    manifest.cases=settled.map((row,index)=>row.status==='fulfilled'?row.value:{...notRun(inputs[index],String(row.reason)),state:"failed"});
    for(let index=0;index<settled.length;index++)if(settled[index].status==='rejected')evidence?.finishCase(index,manifest.cases[index]);
  }finally{await Promise.allSettled(jobs);rmSync(scratch,{recursive:true,force:true,maxRetries:3});}
  await drainRetiredNativeWorkers();
  const failed=manifest.cases.filter(entry=>entry.state!=="generated"&&entry.state!=="no-questionnaire").length;

  const manifestPath = path.join(req.outRoot, suiteResultsManifestPath(suite.purpose));

  return {
    ok: true,
    manifest,
    manifestPath,
    notEmitted,
    orphaned: [],
    pruned: [],
    skippedLinks: [],
    failed,
    workerPool:{workerLimit:nativeWorkerPoolStatus().workerLimit,workerPids:[...workerPids].sort((a,b)=>a-b),nativeCalls,peakActiveCases,elapsedMs:0},
    java: { exe: java.javaExe, major: java.major },
    engineJar: { path: jarPath, defaulted: req.jarPath === undefined },
  };
}
