#!/usr/bin/env node
import { parseArgs } from "node:util";
import { reassignMvFlags } from "../flags/reassignMvFlags";

// REFACTOR:grounded: only apply accepts the paired inputs. Report mapped and case-linked moves separately.
const usage = "crl-reassign-mv-flags --project <candidate policy> (--apply [--original-project <original> --anchor-map <file>] | --check) [--json]";
try {
  const { values } = parseArgs({ options: {
    project: { type: "string" }, apply: { type: "boolean" }, check: { type: "boolean" },
    "original-project": { type: "string" }, "anchor-map": { type: "string" },
    json: { type: "boolean" }, help: { type: "boolean" },
  } });
  if (values.help) console.log(usage);
  else {
    if (!values.project || values.apply === values.check) throw Error(usage);
    const originalProject = values["original-project"], anchorMap = values["anchor-map"];
    if ((originalProject !== undefined || anchorMap !== undefined) && (!values.apply || !originalProject || !anchorMap))
      throw Error(usage);
    const result = reassignMvFlags(values.project, values.apply ? "apply" : "check",
      originalProject && anchorMap ? { originalProject, anchorMap } : undefined);
    if (values.json) console.log(JSON.stringify(result));
    else if (!result.ok) console.error(result.error);
    else console.log(values.apply ? "Moved flags: " + (result.moves.length + result.anchorMoves.length) : "No orphaned flags.");
    if (!result.ok) process.exitCode = 2;
  }
} catch (e) {
  const error = e instanceof Error ? e.message : String(e);
  if (process.argv.includes("--json")) console.log(JSON.stringify({ ok: false, error }));
  else console.error(error);
  process.exitCode = 1;
}
