// REFACTOR:grounded: only an explicit map and the original policy authorize an open concept move.
// The caller authenticates the map. The resolver proves ownership, removal and a unique destination.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { z } from "zod";
import { decisionSpine } from "../ast/decisionSpine";
import { normalizeLocalRef } from "../ast/types";
import type { ResolvedCelGraph } from "../cel/imports/types";
import { buildRegistry } from "../imports/registry";
import type { Registry, RegistryEntry } from "../imports/types";
import { conceptIdentity } from "../meta/conceptIdentity";
import { JsonDocument, sha256, type JsonNode } from "../results/sessionJson";
import { isValidFlagId, type MvFlag, type MvFlagAnchor } from "./mvFlag";
import { resolveAnchor, type AnchorContext } from "./mvFlagAnchor";
import { MV_CASE_ADDED_FIELD, MV_CASE_ID_FIELD } from "./mvFlagStore";
import { occurrenceByNodeId, occurrenceKeyValue } from "./occurrenceKey";

const name = z.string().min(1).refine(s => s === s.trim());
const base = { flagId: z.string().refine(isValidFlagId), originalSha256: z.string().regex(/^[a-f0-9]{64}$/) };
const entrySchema = z.discriminatedUnion("kind", [
  z.strictObject({ ...base, kind: z.literal("retired") }),
  z.strictObject({ ...base, kind: z.literal("split"), replacements: z.tuple([name, name]).refine(([a, b]) => a !== b) }),
]);
const mapSchema = z.strictObject({ schemaVersion: z.literal(1), entries: z.array(entrySchema) });
type Entry = z.infer<typeof entrySchema>;
export type AnchorMove = { flagId: string; kind: Entry["kind"]; from: MvFlagAnchor; to: MvFlagAnchor };

function owner(registry: Registry, library: string) {
  const entry = registry.byNameLocal.get(library);
  if (!entry || registry.byNamePackage.has(library)) throw Error("Missing or ambiguous local library: " + library);
  return entry;
}

function concept(entry: RegistryEntry, name: string) {
  const matches = entry.ast.statements.filter(s => s.type === "Concept" && s.name === name);
  if (matches.length !== 1 || matches[0].type !== "Concept") throw Error("Expected one local concept: " + name);
  const identity = conceptIdentity(matches[0].meta);
  if (identity.kind === "invalid") throw Error("Invalid concept identity: " + name);
  return identity.kind === "id" ? identity.id : undefined;
}

// Durable IDs are global. Inspect both buckets, including sources hidden by name-based lookup.
function countId(registry: Registry, id: string) {
  let hits = 0;
  for (const bucket of [registry.byNameLocal, registry.byNamePackage]) for (const entry of bucket.values()) {
    for (const s of entry.ast.statements) if (s.type === "Concept") {
      const key = conceptIdentity(s.meta);
      if (key.kind === "invalid") throw Error("Invalid concept identity: " + s.name);
      if (key.kind === "id" && key.id === id) hits++;
    }
  }
  return hits;
}

function splitTarget(registry: Registry, entry: RegistryEntry, library: string, label: string, [a, b]: [string, string], ctx: AnchorContext) {
  for (const replacement of [a, b]) {
    const id = concept(entry, replacement);
    if (id && countId(registry, id) !== 1) throw Error("Ambiguous replacement identity: " + replacement);
  }
  let target: MvFlagAnchor | undefined;
  for (const decision of entry.ast.statements) {
    if (decision.type !== "Decision") continue;
    for (const { node, nodeId } of decisionSpine(decision)) {
      if (node.type !== "WhenBlock") continue;
      const c = node.condition;
      if ((c.type !== "BranchConditionAnd" && c.type !== "BranchConditionOr") || c.operands.length !== 2) continue;
      const names = c.operands.map(x => x.type === "BranchConditionRef" && normalizeLocalRef(x.ref, library));
      if (!names.includes(a) || !names.includes(b)) continue;
      const owners = ctx.decisions.filter(d => d.lib === library && d.decision === decision.name);
      const ref = owners.length === 1 && occurrenceByNodeId(owners[0], nodeId);
      if (target || !ref || ref.isLeaf || !ref.signature) return;
      target = { scope: "decision", library, name: decision.name, occurrenceKey: occurrenceKeyValue(ref), label };
    }
  }
  return target;
}

// saveFlag pretty-prints the entire record. Do not round a value hidden in extension data.
function checkNumbers(doc: JsonDocument, node: JsonNode): void {
  if (node.type === "number" && JSON.stringify(node.value) !== doc.raw(node))
    throw Error("Cannot preserve a numeric flag value during reassignment.");
  for (const child of node.children ?? []) checkNumbers(doc, child);
}

export function planConceptMoves(originalRoot: string, originalDir: string, mapFile: string,
    graph: ResolvedCelGraph, ctx: AnchorContext, orphans: MvFlag[],
    read: (flag: MvFlag) => { file: string; source: string; raw: MvFlag }) {
  const map = new JsonDocument(readFileSync(mapFile, "utf8"));
  const { entries } = mapSchema.parse(JSON.parse(map.text));
  const original = buildRegistry(originalRoot);
  const candidate = graph.crlRegistry;
  if (!candidate || original.diagnostics.length || graph.diagnostics.some(d => d.kind === "crl-import"))
    throw Error("Cannot verify the original and candidate CRL libraries.");
  const byId = new Map(orphans.map(f => [f.id, f]));
  return entries.map(({ flagId, ...entry }) => {
    const flag = byId.get(flagId);
    if (!flag || !byId.delete(flagId)) throw Error("Duplicate or unused anchor map entry: " + flagId);
    const { file, source, raw } = read(flag);
    const bytes = readFileSync(join(originalDir, flagId + ".json"));
    if (sha256(bytes) !== entry.originalSha256 || !bytes.equals(Buffer.from(source)))
      throw Error("Expected the unchanged original flag: " + flagId);
    const doc = new JsonDocument(source);
    checkNumbers(doc, doc.root);
    const from = flag.anchor;
    const { library, name, label, entityId } = from;
    if (raw.schemaVersion !== 1 || raw.status !== "open" || from.scope !== "concept" || !library ||
        library !== library.trim() || name !== name.trim() || !label.trim() || from.occurrenceKey ||
        !isDeepStrictEqual(raw.anchor, from) || (raw.fields && !isDeepStrictEqual(raw.fields, flag.fields)) ||
        MV_CASE_ID_FIELD in flag.fields || MV_CASE_ADDED_FIELD in flag.fields)
      throw Error("Expected an unlinked open concept flag: " + flagId);
    const prior = owner(original.registry, library);
    const current = owner(candidate, library);
    const id = concept(prior, name);
    if ((entityId && entityId !== id) || (id && (countId(original.registry, id) !== 1 || countId(candidate, id))) ||
        current.ast.statements.some(s => s.type === "Concept" && s.name === name))
      throw Error("Concept identity is ambiguous, changed or still present: " + flagId);
    const to: MvFlagAnchor | undefined = entry.kind === "retired" ? { scope: "library", name: library, label }
      : splitTarget(candidate, current, library, label, entry.replacements, ctx);
    if (!to || resolveAnchor(to, ctx).state !== "live") return;
    const move: AnchorMove = { flagId, kind: entry.kind, from, to };
    return { move, write: { file, source, record: { ...raw, anchor: to } } };
  });
}
