// REFACTOR:grounded: convert a closed policy snapshot, preserving frozen identities and review history.
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { applyEdits, findNodeAtLocation, parseTree, type Edit, type Node } from "jsonc-parser";
import { parseAnchorMeta, parseProvenanceArtifact } from "../provenance/loadArtifact";
import { classifyDerivedFrom, metaPathForAnchor } from "../provenance/derivedFromPolicy";
import { CASE_LIST_PATHS, parseCaseList } from "./caseLists";
import { pathWithin, resolveCelSuite, type CelSuite, type CelSuiteFile } from "./suite";
import { validateCEL } from "./validator";

const hash = (bytes: Buffer) => "sha256:" + createHash("sha256").update(bytes).digest("hex");
const portable = (path: string) => path.split(sep).join("/");
type Snapshot = Map<string, string>;

// Include untracked reviews and flags. Never copy a repository or old generated case output.
function snapshot(root: string): Snapshot {
  const files: Snapshot = new Map();
  function walk(dir: string) {
    for (const name of readdirSync(join(root, dir)).sort()) {
      const key = dir ? dir + "/" + name : name;
      if (name === ".git" || name === "node_modules" || key === "tests/results" || key === "tests/data/fhir") continue;
      if (dir && name === "package.json") throw Error("Nested package outside standalone upgrade scope: " + key);
      if (/\.tmp$/i.test(name)) throw Error("Finish saving changes before upgrading: " + key);
      const source = join(root, key);
      const st = lstatSync(source);
      if (st.isDirectory()) walk(key);
      else if (st.isFile() && st.nlink === 1) files.set(key, hash(readFileSync(source)));
      else throw Error("Expected a regular unlinked policy file: " + key);
    }
  }
  walk("");
  return files;
}

function suite(root: string, purpose: "mv" | "regression"): CelSuite {
  const result = resolveCelSuite(root, purpose);
  if (!result.ok) throw Error(result.diagnostics.map(d => d.message).join("\n"));
  if (relative(root, result.suite.projectRoot)) throw Error("Select the owning policy folder.");
  return result.suite;
}

function indexCases(s: CelSuite): Map<string, CelSuiteFile> {
  const ids = new Map<string, CelSuiteFile>();
  const errors: string[] = [];
  for (const file of s.files) {
    if (!s.caseLists) {
      const validation = validateCEL(file.graph, { now: new Date() });
      for (const error of validation.errors) errors.push(file.sourceFile + ": " + error.message);
    }
    for (const stmt of file.graph.cel!.statements) if (stmt.type === "CELCase") {
      if (!stmt.caseId) errors.push(file.sourceFile + ": freeze the case ID for " + stmt.name);
      else ids.set(stmt.caseId, file);
    }
  }
  if (errors.length) throw Error(errors.join("\n"));
  return ids;
}

function uniqueFields(node: Node, file: string): void {
  if (node.type === "object") {
    const keys = node.children?.map(prop => prop.children![0].value) ?? [];
    if (new Set(keys).size !== keys.length) throw Error("Duplicate JSON field in " + file);
  }
  for (const child of node.children ?? []) uniqueFields(child, file);
}

function verifySource(key: string, files: Snapshot, source: {derivedFrom:string;derivedFromHash:string}) {
  const {derivedFrom,derivedFromHash}=source;
  if (classifyDerivedFrom(derivedFrom) !== "ok") throw Error(key + ": invalid upstream path " + derivedFrom);
  const target = portable(join(dirname(key), derivedFrom));
  if (!files.has(target) || files.get(target) !== derivedFromHash) {
    throw Error(key + ": missing, external or changed upstream source " + derivedFrom);
  }
}

function migrateLinks(key: string, bytes: Buffer, files: Snapshot, old: Map<string,CelSuiteFile>,
    moved: Map<string,string>, aliases: Set<string>, warnings: string[]): Buffer {
  const text = bytes.toString("utf8"), value = JSON.parse(text);
  if (!key.endsWith(".provenance.json") && !value?.clusters) return bytes;
  const parsed = parseProvenanceArtifact(value);
  if (!parsed.ok) throw Error(key + ": " + parsed.message);
  const tree = parseTree(text)!;
  uniqueFields(tree, key);
  const { anchorSource, clusters } = parsed.artifact;
  verifySource(key, files, anchorSource);
  const { textHash } = anchorSource;
  if (![...files].some(([name, digest]) => /^src\/anchor-source\/[^/]+\.txt$/i.test(name) && digest === textHash)) {
    throw Error(key + ": no local anchor text matches the recorded hash.");
  }
  const edits: Edit[] = [];
  for (const [i, cluster] of clusters.entries()) {
    if (!Array.isArray(cluster.cel)) throw Error(key + ": missing CEL references in cluster " + i);
    for (const [j, ref] of cluster.cel.entries()) {
      const before = old.get(ref.caseId);
      if (!before || !(ref.file === before.path || ref.file === before.sourceFile ||
          (aliases.has(ref.file) && ref.file === basename(before.path)))) {
        const message = key + ": unresolved CEL reference " + ref.file + " / " + ref.caseId;
        if (!["provisional","needs-relink","intentionally-unlinked"].includes(ref.status)) throw Error(message);
        warnings.push(message);
        continue;
      }
      const newPath=moved.get(before.sourceFile) ?? before.sourceFile;
      if (ref.file === newPath) continue;
      const field = findNodeAtLocation(tree, ["clusters", i, "cel", j, "file"])!;
      edits.push({ offset: field.offset, length: field.length, content: JSON.stringify(newPath) });
    }
  }
  return edits.length ? Buffer.from(applyEdits(text, edits)) : bytes;
}

export interface CaseListUpgrade {
  source: string;
  destination: string;
  caseIds: string[];
  fullCount: number;
  updatedProvenance: string[];
  warnings: string[];
  requiresQualification: true;
}

export class IncompleteCaseListUpgrade extends Error {
  constructor(readonly partialStaging:string, error:unknown) {
    super(String(error) + "\nIncomplete staging copy left at " + partialStaging);
  }
}

export function upgradeCaseLists(project: string, out: string): CaseListUpgrade {
  const source = realpathSync(project);
  if (!lstatSync(project).isDirectory() || !existsSync(join(source,"package.json"))) throw Error("Select the standalone policy folder.");
  // Resolve any existing ancestors before creating the output parent, including directory junctions.
  let existing = resolve(out);
  while (!lstatSync(existing, { throwIfNoEntry: false })) {
    if (dirname(existing) === existing) throw Error("No accessible output parent for " + out);
    existing = dirname(existing);
  }
  const parent = join(realpathSync(existing),relative(existing,resolve(out)));
  const destination = join(parent,basename(source));
  function checkDestination() {
    if (source === destination || pathWithin(source, destination) || pathWithin(destination, source) ||
        lstatSync(destination, {throwIfNoEntry:false})) throw Error("Use a new, non-overlapping destination: " + destination);
  }
  checkDestination();
  const files = snapshot(source);
  const legacy = suite(source,"regression");
  if (legacy.caseLists) throw Error("This policy already has case lists.");
  if (lstatSync(join(source,"src/cel/regression"),{throwIfNoEntry:false}) &&
      readdirSync(join(source,"src/cel/regression")).some(f=>f.toLowerCase()==="mv")) throw Error("Reserved regression/mv path already exists.");
  const original = indexCases(legacy);
  const caseIds = parseCaseList({schemaVersion:1,caseIds:[...indexCases(suite(source, "mv")).keys()]},"Legacy MV cases");
  const names = new Map<string,number>();
  for (const file of legacy.files) {
    const name=basename(file.path);
    names.set(name,(names.get(name) ?? 0)+1);
    for (const lib of file.graph.resolvedLibraryPaths ?? []) {
      if (!files.has(portable(relative(source,lib)))) throw Error("This standalone upgrade requires local CRL libraries. External or installed dependency: " + lib);
    }
  }
  const aliases = new Set([...names].filter(([,n])=>n===1).map(([name])=>name));
  const moved = new Map(legacy.files.filter(f=>f.role==="mv").map(f=>[f.sourceFile, f.sourceFile.replace(/^src\/cel\/mv\//, "src/cel/regression/mv/")]));
  const warnings: string[] = [], updatedProvenance: string[] = [];
  const links = new Map<string,Buffer>();
  const anchors = [...files.keys()].filter(key=>/^src\/anchor-source\/[^/]+\.txt$/i.test(key));
  for (const key of files.keys()) {
    const sidecar = /^src\/anchor-source\/[^/]+\.anchormeta\.json$/i.test(key);
    if (!sidecar && !/^src\/provenance\/[^/]+\.provenance\.json$/i.test(key)) {
      if (/^src\/provenance\/.*\.json$/i.test(key)) warnings.push("Preserved inactive provenance file unchanged: " + key);
      continue;
    }
    const bytes=readFileSync(join(source,key));
    if (hash(bytes)!==files.get(key)) throw Error("Source changed during upgrade: " + key);
    if (sidecar) {
      const text = bytes.toString("utf8"), parsed = parseAnchorMeta(JSON.parse(text));
      if (!parsed.ok) throw Error(key + ": " + parsed.message);
      uniqueFields(parseTree(text)!,key);
      verifySource(key, files, parsed.meta);
      const matches = anchors.filter(file=>metaPathForAnchor(file)===key);
      if (matches.length!==1 || files.get(matches[0]) !== parsed.meta.textHash) {
        throw Error(key + ": missing, ambiguous or changed anchor text.");
      }
    } else {
      const result=migrateLinks(key,bytes,files,original,moved,aliases,warnings);
      if (bytes!==result) {updatedProvenance.push(key);links.set(key,result);}
    }
  }
  mkdirSync(parent,{recursive:true});
  const stage = mkdtempSync(join(parent, "." + basename(source) + ".partial-"));
  try {
    const expected: Snapshot = new Map();
    function write(key: string, bytes: Buffer) {
      const file = join(stage,key);
      mkdirSync(dirname(file),{recursive:true});
      writeFileSync(file,bytes,{flag:"wx"});
      expected.set(key,hash(bytes));
    }
    for (const [key, digest] of files) {
      const bytes = readFileSync(join(source,key));
      if (hash(bytes) !== digest) throw Error("Source changed during upgrade: " + key);
      write(moved.get(key) ?? key,links.get(key) ?? bytes);
    }
    const list = Buffer.from(JSON.stringify({schemaVersion:1,caseIds},null,2)+"\n");
    write("src/" + CASE_LIST_PATHS.default, list);
    write("src/" + CASE_LIST_PATHS.selected, list);
    const migrated = suite(stage,"regression");
    const current = indexCases(migrated);
    if (original.size!==current.size || [...original].some(([id,f]) => current.get(id)?.sourceFile !== (moved.get(f.sourceFile) ?? f.sourceFile)) ||
        !isDeepStrictEqual(migrated.caseLists?.selected,caseIds) || !isDeepStrictEqual(migrated.caseLists?.default,caseIds)) throw Error("Case identity or selection changed.");
    if (!isDeepStrictEqual(snapshot(stage),expected)) throw Error("Staged bytes changed during upgrade.");
    if (!isDeepStrictEqual(snapshot(source),files)) throw Error("Source changed during upgrade. Finish saving and try again.");
    checkDestination();
    renameSync(stage,destination);
    return {source,destination,caseIds,fullCount:current.size,updatedProvenance,warnings,requiresQualification:true};
  } catch (error) {
    throw new IncompleteCaseListUpgrade(stage,error);
  }
}
