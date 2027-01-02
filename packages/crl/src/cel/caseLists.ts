// REFACTOR:grounded: MV lists select immutable regression case IDs without moving or duplicating CEL.
import { closeSync, constants, fstatSync, lstatSync, openSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { TextDecoder } from "node:util";
import { CASE_ID_RE, DERIVED_CASE_ID_RE } from "./ast/caseId";
import type { CelSuite, CelSuiteFile } from "./suite";
import { parseTree } from "jsonc-parser";

/** REFACTOR:grounded. Match canonical project-relative CEL paths as emitted by resolveCelSuite. */
export function isTestOnly(sourceFile: string): boolean {
  return sourceFile.startsWith("src/cel/regression/tests/");
}

export type CaseListName = "default" | "selected";
/** REFACTOR:grounded: paths relative to the policy's src directory. Only selected is editable in MV. */
export const CASE_LIST_PATHS = {
  default: "cel/mv/default.json",
  selected: "medical-validation/case-examples/selected.json",
  legacySelected: "cel/mv/selected.json",
} as const;
export const CASE_LIST_BYTES = 2 * 1024 * 1024;
export interface CaseLists {
  readonly default: readonly string[];
  readonly selected: readonly string[];
  readonly inventory: readonly string[];
}

export function parseCaseList(value: unknown, label: string): string[] {
  const data = value as { schemaVersion?: unknown; caseIds?: unknown };
  if (!data || data.schemaVersion !== 1 || !Array.isArray(data.caseIds) ||
      !data.caseIds.length || Object.keys(data).length !== 2) {
    throw new Error(`${label} must contain only schemaVersion 1 and a nonempty caseIds array.`);
  }
  const seen = new Set<string>();
  for (const id of data.caseIds) {
    if (typeof id !== "string" || !CASE_ID_RE.test(id) || DERIVED_CASE_ID_RE.test(id)) {
      throw new Error(`${label} contains an invalid or provisional case ID.`);
    }
    if (seen.has(id)) throw new Error(`${label} repeats case ID "${id}".`);
    seen.add(id);
  }
  return [...seen];
}

// Check the actual spelling even on case-insensitive hosts. A dangling link is
// an entry too, so it cannot quietly select the other copy of a review list.
function hasEntry(entries: string[], name: string): boolean {
  if (entries.some(entry => entry !== name && entry.toLowerCase() === name)) {
    throw new Error(`Use the lowercase name ${name} for MV case lists.`);
  }
  return entries.includes(name);
}

function directoryEntries(dir: string): string[] {
  if (!lstatSync(dir).isDirectory()) throw new Error(`${dir} must be a directory, not a link.`);
  return readdirSync(dir);
}

export function readCaseLists(src: string): Pick<CaseLists, CaseListName> | undefined {
  const entries = directoryEntries(join(src, "cel/mv"));
  const baseline = hasEntry(entries, "default.json");
  const legacy = hasEntry(entries, "selected.json");
  const reviewDir = join(src, "medical-validation");
  const selected = hasEntry(directoryEntries(src), "medical-validation")
    && hasEntry(directoryEntries(reviewDir), "case-examples")
    && hasEntry(directoryEntries(join(reviewDir, "case-examples")), "selected.json");
  if (selected && legacy) {
    throw new Error(`Two selected.json files found. Reconcile src/${CASE_LIST_PATHS.legacySelected} and src/${CASE_LIST_PATHS.selected} before review.`);
  }
  if (!baseline && !selected && !legacy) {
    const regression = join(src, "cel/regression");
    const next = lstatSync(regression, { throwIfNoEntry: false });
    if (next?.isDirectory() && ["default.json", "selected.json"].every(name => lstatSync(join(regression, name), { throwIfNoEntry: false }))) {
      throw new Error(`Case lists belong at src/${CASE_LIST_PATHS.default} and src/${CASE_LIST_PATHS.selected}.`);
    }
    return undefined;
  }
  if (!baseline || !(selected || legacy)) throw new Error(`MV requires both src/${CASE_LIST_PATHS.default} and src/${CASE_LIST_PATHS.selected}.`);
  function load(name: CaseListName) {
    const file = join(src, CASE_LIST_PATHS[name === "selected" && legacy ? "legacySelected" : name]);
    return readReviewFile(file, text => {
      const ids = parseCaseList(JSON.parse(text), name + ".json");
      if (parseTree(text)?.children?.length !== 2) throw new Error("Duplicate case list field.");
      return ids;
    });
  }
  return { default: load("default"), selected: load("selected") };
}

function readReviewFile<T>(file: string, parse: (text: string, bytes: Buffer) => T): T {
  const stat = lstatSync(file);
  if (!stat.isFile() || stat.nlink !== 1 || stat.size > CASE_LIST_BYTES) throw new Error(`${file} must be an unlinked regular JSON file of at most 2 MiB.`);
  const fd = openSync(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const opened = fstatSync(fd);
    if (!opened.isFile() || opened.ino !== stat.ino || opened.dev !== stat.dev || opened.nlink !== 1 || opened.size !== stat.size)
      throw new Error("The file changed while opening.");
    const bytes = readFileSync(fd);
    return parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes), bytes);
  } catch (error) { throw new Error(`Cannot read ${file}: ${String(error)}`); }
  finally { closeSync(fd); }
}

export interface CaseRetirement {
  schemaVersion: 1;
  repository: string;
  artifactId: string;
  caseId: string;
  baselineCommit: string;
  caseSha256: string;
  records: [string, string][];
  approvedBy: string;
  approvedAt: string;
  approvalRef: string;
  reason: string;
}

/** REFACTOR:grounded: read evidence only. A decision can precede removal. The caller
 * must verify scope, approval, prior inventory and linked bytes before authorizing a transition. */
export function readCaseRetirements(policyRoot: string): {caseId: string; recordSha256: string; record: CaseRetirement}[] {
  const src = join(policyRoot, "src"), review = join(src, "medical-validation");
  if (!hasEntry(directoryEntries(src), "medical-validation") || !hasEntry(directoryEntries(review), "case-retirements")) return [];
  const dir = join(review, "case-retirements");
  const sha = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex");
  const digest = (value: unknown) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
  return directoryEntries(dir).sort().map(name => readReviewFile(join(dir, name), (text, bytes) => {
    const record: CaseRetirement = JSON.parse(text);
    if (record?.schemaVersion !== 1 || Object.keys(record).length !== 11 || parseTree(text)?.children?.length !== 11 ||
        ![record.repository, record.artifactId, record.caseId, record.baselineCommit, record.approvedBy, record.approvedAt,
          record.approvalRef, record.reason].every(v => typeof v === "string" && v.trim()) ||
        !CASE_ID_RE.test(record.caseId) || DERIVED_CASE_ID_RE.test(record.caseId) || name !== sha(record.caseId) + ".json" ||
        !/^[a-f0-9]{40}$/.test(record.baselineCommit) || !digest(record.caseSha256) ||
        !/^(?!0000)\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(record.approvedAt) ||
        new Date(record.approvedAt).toJSON()?.slice(0,19) !== record.approvedAt.slice(0,19) ||
        !Array.isArray(record.records) || !record.records.length) throw new Error("Invalid case retirement decision.");
    let previous = Buffer.alloc(0);
    for (const row of record.records) {
      if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== "string" || !digest(row[1]) ||
          !/^src\/medical-validation\/(?:flags\/(?:[^/]+\/)*)?[^/]+\.json$/.test(row[0]) ||
          row[0].split("/").some(part => part === "." || part === ".." || /[\\:\x00-\x1f]/.test(part)) ||
          previous.compare(Buffer.from(row[0])) >= 0) throw new Error("Invalid or unordered retirement evidence.");
      previous = Buffer.from(row[0]);
    }
    return {caseId: record.caseId, recordSha256: sha(bytes), record};
  }));
}

/** Project exactly once from a complete list-based inventory. Keep facts, source paths and library identity. */
export function projectCaseList(suite: CelSuite, name: CaseListName = "selected"): CelSuite {
  if (!suite.caseLists || suite.purpose !== "regression" || !["default", "selected"].includes(name)) {
    throw new Error("Case list projection requires a full list-based regression suite and a valid list name.");
  }
  const remaining = new Set(suite.caseLists[name]);
  const files: CelSuiteFile[] = [];
  for (const file of suite.files) {
    const cel = file.graph.cel!;
    const before = remaining.size;
    const statements = cel.statements.filter(s => s.type !== "CELCase" || remaining.delete(s.caseId!));
    if (remaining.size < before) files.push({ ...file, role: "mv", graph: { ...file.graph, cel: { ...cel, statements } } });
  }
  if (remaining.size) throw new Error(`Unresolved ${name} case IDs: ${[...remaining].join(", ")}`);
  return { ...suite, purpose: "mv", files, projection: name };
}

export function orderProjectedCases<T>(suite: CelSuite, cases: T[], id: (item: T) => string | undefined): void {
  if (!suite.projection || !suite.caseLists) return;
  const rank = new Map(suite.caseLists[suite.projection].map((caseId, i) => [caseId, i]));
  cases.sort((a, b) => rank.get(id(a)!)! - rank.get(id(b)!)!);
}
