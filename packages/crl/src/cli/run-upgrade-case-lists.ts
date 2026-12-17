#!/usr/bin/env node
// REFACTOR:grounded: explicit operator upgrade only. A staged copy always requires new qualification.
import { upgradeCaseLists, IncompleteCaseListUpgrade } from "../cel/upgradeCaseLists";
const args = process.argv.slice(2);
const usage = "crl-upgrade-case-lists --project <legacy policy> --out <staging parent> [--json]";
try {
  if (args.includes("--help")) console.log(usage);
  else {
    const opts = new Map<string,string>();
    for (let i=0;i<args.length;i++) {
      const flag = args[i];
      if (opts.has(flag) || !["--project","--out","--json"].includes(flag)) throw Error(usage);
      const value = flag === "--json" ? "true" : args[++i];
      if (!value || value.startsWith("--")) throw Error(usage);
      opts.set(flag,value);
    }
    if (!opts.has("--project") || !opts.has("--out")) throw Error(usage);
    const report = upgradeCaseLists(opts.get("--project")!,opts.get("--out")!);
    if (opts.has("--json")) console.log(JSON.stringify({ok:true,...report},null,2));
    else {
      console.log("Original policy", report.source);
      console.log("Staged copy", report.destination);
      console.log("Review cases in order", report.caseIds.join(", "));
      console.log("Total regression cases", report.fullCount);
      for (const warning of report.warnings) console.warn(warning);
      console.log("Qualify the staged copy before adoption through the normal policy save process.");
      console.log('crl-run-regression --project "' + report.destination + '" --native --evidence-root <new-absolute-directory>');
    }
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  if (args.includes("--json")) console.log(JSON.stringify({ok:false,error:message,
    ...(error instanceof IncompleteCaseListUpgrade ? {partialStaging:error.partialStaging} : {})}));
  else console.error(message);
  process.exitCode=1;
}
