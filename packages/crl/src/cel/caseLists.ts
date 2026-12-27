// REFACTOR:grounded: MV lists select immutable regression case IDs without moving or duplicating CEL.
import { closeSync, constants, fstatSync, lstatSync, openSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TextDecoder } from "node:util";
import { CASE_ID_RE, DERIVED_CASE_ID_RE } from "./ast/caseId";
import type { CelSuite, CelSuiteFile } from "./suite";
import { parseTree } from "jsonc-parser";

/** REFACTOR:grounded. Match canonical project-relative CEL paths as emitted by resolveCelSuite. */
export function isTestOnly(sourceFile: string): boolean {
  return sourceFile.startsWith("src/cel/regression/tests/");
}

export type CaseListName = "default" | "selected";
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

export function readCaseLists(mv: string): Pick<CaseLists, CaseListName> | undefined {
  if (lstatSync(mv).isSymbolicLink()) throw new Error("The MV directory cannot be a link.");
  const entries = readdirSync(mv);
  const names = ["default.json", "selected.json"];
  const count = names.filter(name => entries.includes(name)).length;
  if (entries.some(name => names.includes(name.toLowerCase()) && !names.includes(name))) {
    throw new Error("MV case lists must be named default.json and selected.json in lowercase.");
  }
  if (!count) {
    const regression = join(mv, "../regression");
    const next = lstatSync(regression, { throwIfNoEntry: false });
    if (next?.isDirectory() && names.every(name => lstatSync(join(regression, name), { throwIfNoEntry: false }))) {
      throw new Error("Both case lists belong in src/cel/mv, not src/cel/regression.");
    }
    return undefined;
  }
  if (count !== 2) throw new Error("MV requires both src/cel/mv/default.json and src/cel/mv/selected.json.");
  function load(name: CaseListName) {
    const file = join(mv, name + ".json");
    const stat = lstatSync(file);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > CASE_LIST_BYTES) throw new Error(`${file} must be an unlinked regular JSON file of at most 2 MiB.`);
    const fd = openSync(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    try {
      const opened = fstatSync(fd);
      if (!opened.isFile() || opened.ino !== stat.ino || opened.dev !== stat.dev || opened.nlink !== 1 || opened.size !== stat.size) {
        throw new Error("The file changed while opening.");
      }
      const text = new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(fd));
      const ids = parseCaseList(JSON.parse(text), name + ".json");
      if (parseTree(text)?.children?.length !== 2) throw new Error("Duplicate case list field.");
      return ids;
    } catch (error) { throw new Error(`Cannot read ${file}: ${String(error)}`); }
    finally { closeSync(fd); }
  }
  return { default: load("default"), selected: load("selected") };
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
