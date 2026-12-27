// REFACTOR:grounded: edit an installed policy's working selection, never its baseline or clinical data.
import { randomUUID } from "node:crypto";
import { closeSync, existsSync, fstatSync, lstatSync, openSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { canonicalizeFsPath } from "../imports/paths";
import { writeFileAtomic } from "../provenance/writeFileAtomic";
import { openSavedCases } from "../results/savedCases";
import { CASE_LIST_BYTES, CASE_LIST_PATHS, parseCaseList, readCaseLists } from "./caseLists";
import { resolveCelSuite } from "./suite";
import { readFlagCaseRequirements } from "../flags/mvFlagStore";

export interface CaseSelectionEdit {
  /** Exact ordered working list observed by the caller, never the baseline. */
  expectedCaseIds: readonly string[];
  /** Also check the baseline when the edit depends on which cases are defaults. */
  expectedDefaultCaseIds?: readonly string[];
  /** Complete replacement, in review order. */
  caseIds: readonly string[];
}

type Refusal = "invalid" | "layout" | "busy" | "conflict" | "unverified" | "ineligible" | "io";
export type CaseSelectionResult = (
  | { ok: true; changed: boolean; caseIds: string[] }
  | { ok: false; code: Refusal; reason: string }
) & { lockWarning?: string };

const refuse = (code: Refusal, reason: string): CaseSelectionResult => ({ ok: false, code, reason });
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, i) => id === b[i]);

/** Cooperating callers serialize on this policy. A lock is never stolen on timeout. */
export function editSelectedCases(policyRoot: string, edit: CaseSelectionEdit): CaseSelectionResult {
  let expected: string[], desired: string[], baseline: string[] | undefined;
  try {
    expected = parseCaseList({ schemaVersion: 1, caseIds: edit.expectedCaseIds }, "Expected selection");
    if (edit.expectedDefaultCaseIds !== undefined) {
      baseline = parseCaseList({ schemaVersion: 1, caseIds: edit.expectedDefaultCaseIds }, "Expected defaults");
    }
    desired = parseCaseList({ schemaVersion: 1, caseIds: edit.caseIds }, "New selection");
  } catch (error) { return refuse("invalid", String(error)); }
  const changed = !same(expected, desired);
  const data = changed ? JSON.stringify({ schemaVersion: 1, caseIds: desired }, null, 2) + "\n" : "";
  if (Buffer.byteLength(data) > CASE_LIST_BYTES) return refuse("invalid", "The selected case list exceeds 2 MiB.");
  const owner = resolveCelSuite(policyRoot, "regression");
  if (!owner.ok) return refuse("layout", owner.diagnostics.map(d => d.message).join("\n"));
  const { projectRoot, policySrc, caseLists } = owner.suite;
  if (!caseLists || canonicalizeFsPath(policyRoot) !== projectRoot) return refuse("layout", "Choose the policy root with both existing case lists.");
  // REFACTOR:grounded: a reviewer cannot move or lock anything in the author's CEL folder.
  const file = join(policySrc, CASE_LIST_PATHS.selected);
  if (!existsSync(file)) return refuse("layout", "The Case Examples list is read-only until the policy is upgraded. Your selection was not changed.");
  const lock = join(dirname(file), ".selected.lock");
  const token = process.pid + " " + randomUUID();
  let fd: number;
  try { fd = openSync(lock, "wx", 0o600); }
  catch (error) {
    return (error as NodeJS.ErrnoException).code === "EEXIST"
      ? refuse("busy", "Another selection edit holds " + lock) : refuse("io", String(error));
  }
  function ownsLock(): boolean {
    const own = fstatSync(fd, { bigint: true }), live = lstatSync(lock, { bigint: true });
    return live.isFile() && own.dev === live.dev && own.ino === live.ino;
  }
  let marked = false;
  function commit(): CaseSelectionResult {
    writeFileSync(fd, token);
    marked = true;
    const before = readCaseLists(policySrc);
    if (!before || !same(before.selected, expected)) return refuse("conflict", "The selection changed. Reload it before editing.");
    // REFACTOR:grounded: the policy can change after a row is shown but before its edit acquires the lock.
    if (baseline && !same(before.default, baseline)) return refuse("conflict", "The default cases changed. Reload the list before editing.");
    const prior = readFileSync(file);
    // REFACTOR:grounded: validate additions under the lock. A missing pair must not trap a case on the list.
    const priorIds = new Set(expected);
    const additions = desired.filter(id => !priorIds.has(id));
    if (additions.length) {
      const full = resolveCelSuite(projectRoot, "regression");
      if (!full.ok) return refuse("unverified", full.diagnostics.map(d => d.message).join("\n"));
      try {
        const saved = openSavedCases(full.suite);
        for (const id of additions) {
          if (!saved.reviewable.has(id)) return refuse("ineligible", "No reviewable questionnaire for case " + id);
        }
      } catch (error) { return refuse("unverified", String(error)); }
    }
    const current = readCaseLists(policySrc);
    if (!ownsLock() || readFileSync(lock, "utf8") !== token || !current ||
        !same(current.selected, expected) || !same(current.default, before.default) || !prior.equals(readFileSync(file))) {
      return refuse("conflict", "The policy changed while saving. Reload it before editing.");
    }
    if (expected.some(id => !desired.includes(id))) {
      const required = readFlagCaseRequirements(projectRoot);
      if (!required.ok) return refuse("unverified", required.reason);
      const held = required.caseIds.find(id => expected.includes(id) && !desired.includes(id));
      if (held) return refuse("ineligible", "Case " + held + " still has flags.");
    }
    if (changed) writeFileAtomic(file, data);
    return { ok: true, changed, caseIds: desired };
  }
  let result: CaseSelectionResult;
  try { result = commit(); } catch (error) {
    result = refuse((error as NodeJS.ErrnoException).code === "ENOENT" ? "conflict" : "io", String(error));
  }
  // A cleanup failure after rename must never prompt the caller to replay a successful edit.
  try {
    if (!ownsLock() || (marked && readFileSync(lock, "utf8") !== token)) throw Error("The lock was replaced.");
    unlinkSync(lock);
  } catch (error) { result.lockWarning = lock + ": " + String(error); }
  finally {
    try { closeSync(fd); } catch (error) {
      result.lockWarning = [result.lockWarning, lock + ": " + String(error)].filter(Boolean).join("\n");
    }
  }
  return result;
}
