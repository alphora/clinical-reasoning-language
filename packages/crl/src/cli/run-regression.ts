#!/usr/bin/env node
// REFACTOR:grounded: native regression is explicit and never publishes retained MV output.
import { runRegression } from "../cel/regression";
import { installNativeSignals } from "./nativeSignals";
import { resolveCelSuite } from "../cel/suite";
import { produceRegressionResults } from "../results/produce";
import { REGRESSION_EVIDENCE_MIB } from "../results/batchEvidence";

const options: Record<string, string | boolean> = {};
const lifecycle = installNativeSignals();
async function main(): Promise<void> {
try {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === "--help") {
      console.log(`crl-run-regression --project <policy> [--native [--dtr] [--jar <engine.jar>] [--case-timeout-ms <ms>] [--retry-from <manifest>] [--workers <n>] [--evidence-root <new-absolute-directory> [--evidence-batch-mib <1..4096>]]]\nRuns the full regression inventory once. Default: CRE checks only, no FHIR emission. --dtr uses the provisioned Smile DTR services for saved cases and captures the same native case calls when --evidence-root is set. --native enables the JVM and writes results to a new temporary directory. --retry-from retains compatible successes in the original scratch directory under the same temporary parent. Evidence defaults to ${REGRESSION_EVIDENCE_MIB} MiB per batch.`);
      process.exit(0);
    }
    if (flag === "--native") options.native = true;
    else if (flag === "--dtr") options.dtr = true;
    else if (["--project", "--jar", "--case-timeout-ms", "--retry-from", "--workers", "--evidence-root", "--evidence-batch-mib"].includes(flag)) {
      if (!args[i + 1] || args[i + 1].startsWith("--")) throw new Error(`Missing value for ${flag}`);
      options[flag.slice(2)] = args[++i];
    } else throw new Error(`Unknown option ${flag}`);
  }
  if (typeof options.project !== "string") throw new Error("--project is required");
  if (options.dtr && !options.native) throw new Error("--dtr requires --native");
  const budget = options["evidence-batch-mib"];
  if (budget !== undefined) {
    if (!options.native || !options["evidence-root"]) throw new Error("--evidence-batch-mib requires --native and --evidence-root");
    if (typeof budget !== "string" || !/^[1-9][0-9]*$/.test(budget) || Number(budget) > 4096) throw new Error("--evidence-batch-mib requires an integer from 1 to 4096");
  }
  if (!options.native && (options.jar || options["case-timeout-ms"] || options["retry-from"] || options.workers || options["evidence-root"])) throw new Error("--jar, --case-timeout-ms, --retry-from, --workers and --evidence-root require --native");
  if(options.workers!==undefined&&(!Number.isSafeInteger(Number(options.workers))||Number(options.workers)<1||Number(options.workers)>32))throw new Error("--workers requires an integer from1to32");
  const checks = runRegression(options.project);
  let native;
  if (options.native && checks.success) {
    const selected = resolveCelSuite(options.project, "regression");
    if (!selected.ok) throw new Error(selected.diagnostics.map(d => d.message).join("\n"));
    native = await produceRegressionResults({ projectPath: options.project, retryFrom: options["retry-from"] as string | undefined,
      crlPath: selected.suite.policyPath ?? options.project, useCase: "prior-auth", jarPath: options.jar as string | undefined,
      questionnaireMode:options.dtr ? "dtr" : undefined,
      evidenceRoot:options["evidence-root"] as string | undefined,
      evidenceBatchMiB: budget === undefined ? undefined : Number(budget),
      workerLimit:options.workers===undefined?undefined:Number(options.workers),
      caseTimeoutMs: options["case-timeout-ms"] === undefined ? undefined : Number(options["case-timeout-ms"]),
      crlVersion: (require("../../package.json") as { version: string }).version });
  }
  if (lifecycle.interrupted) return;
  console.log(JSON.stringify({ checks, ...(native ? { native } : {}) }, null, 2));
  process.exitCode = checks.success && (!options.native || (native?.ok && native.failed === 0 && native.evidence?.complete!==false && native.readiness?.ok !== false)) ? 0 : 2;
} catch (error) { console.error(String(error)); process.exitCode = 1; }

}
void main();
