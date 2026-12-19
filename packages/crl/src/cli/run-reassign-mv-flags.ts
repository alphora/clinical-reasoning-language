#!/usr/bin/env node
import { parseArgs } from "node:util";
import { reassignMvFlags } from "../flags/reassignMvFlags";

const usage = "crl-reassign-mv-flags --project <candidate policy> (--apply | --check) [--json]";
try {
  const { values } = parseArgs({ options: {
    project: { type: "string" }, apply: { type: "boolean" }, check: { type: "boolean" },
    json: { type: "boolean" }, help: { type: "boolean" },
  } });
  if (values.help) console.log(usage);
  else {
    if (!values.project || values.apply === values.check) throw Error(usage);
    const result = reassignMvFlags(values.project, values.apply ? "apply" : "check");
    if (values.json) console.log(JSON.stringify(result));
    else if (!result.ok) console.error(result.error);
    else console.log(values.apply ? "Moved flags: " + result.moves.length : "No orphaned flags.");
    if (!result.ok) process.exitCode = 2;
  }
} catch (e) {
  const error = e instanceof Error ? e.message : String(e);
  if (process.argv.includes("--json")) console.log(JSON.stringify({ ok: false, error }));
  else console.error(error);
  process.exitCode = 1;
}
