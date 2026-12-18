import type { CRL, Location } from "../ast/types";
import type { PublicationArtifactIdentity } from "../emit/publicationContext";
import type { CRLError } from "../types/errors";
import { generatedSystemIdentity, localCodeSystemUrl, rawSlug } from "./slug";

// REFACTOR:grounded — always start with logical names, never a previously
// emitted id or the identity of the physical Library containing the CQL.
export function answerCodeSystemIdentity(libraryName: string, conceptName: string, canonicalBase: string, systemMaxLength?: number) {
  return generatedSystemIdentity(canonicalBase, rawSlug(`${libraryName}-${conceptName}`), "-answer-codes", systemMaxLength);
}

/** An authored URL is never rewritten. Only suggest a new local name when it
 * is possible to construct one, without suggesting an alias for an external system. */
export function authoredSystemProblem(system: string, base: string | undefined, limit: number, library: string, name: string): string | undefined {
  if (!Number.isSafeInteger(limit) || limit <= 0) return "crl.systemMaxLength must be a positive safe integer.";
  if (system.length <= limit) return;
  const reason = `Terminology "${library}"."${name}" has a System of ${system.length} characters. The configured limit is ${limit}.`;
  if (!base || !system.startsWith(`${base.trim().replace(/\/+$/, "")}/CodeSystem/`))
    return reason + " Review the external identifier with its owner.";
  try {
    const suggestion = answerCodeSystemIdentity(library, name, base, limit);
    return reason + ` For a new local vocabulary, one option is ${suggestion.url}. Update all references together.`;
  } catch {
    return reason + " Choose a shorter local identifier or canonical base.";
  }
}

type Owner = { ast: CRL; artifact: PublicationArtifactIdentity; filePath?: string };
type SystemError = CRLError & { filePath?: string; location: Location };

export function isSystemError(error: CRLError): error is SystemError {
  return error.kind?.startsWith("system-") === true && "location" in error;
}

/** Check before lowering strips local codes and before owned terminology can
 * coalesce with another system. Intentional sharing of unchanged URLs is legal. */
export function systemIdentityErrors(owners: readonly Owner[]): SystemError[] {
  const errors: SystemError[] = [];
  const authored = new Map<string, { location: Location; filePath?: string }>();
  const generated = new Map<string, string>();
  const shortened = new Map<string, string>();
  const add = (kind: string, message: string, location: Location, filePath?: string) =>
    errors.push({ type: "Validation", kind, message, line: location.start.line, column: location.start.column,
      location, ...(filePath ? { filePath } : {}) });
  for (const { ast, artifact, filePath } of owners) {
    const { canonicalBase: base, systemMaxLength: limit, localDomainId = ast.library.name } = artifact;
    if (limit === undefined) continue;
    if (!Number.isSafeInteger(limit) || limit <= 0) {
      add("system-limit-invalid", "crl.systemMaxLength must be a positive safe integer.", ast.library.location, filePath);
      continue;
    }
    for (const statement of ast.statements) {
      if (statement.type !== "Terminology") continue;
      for (const line of statement.body) if (line.type === "TerminologySystem") {
        authored.set(line.system, { location: line.location, filePath });
        const problem = authoredSystemProblem(line.system, base, limit, ast.library.name, statement.name);
        if (problem) add("system-length-exceeded", problem, line.location, filePath);
      }
    }
    if (!base || !ast.statements.some(s => s.type === "Concept" && s.code)) continue;
    try {
      const original = localCodeSystemUrl(base, localDomainId);
      const url = localCodeSystemUrl(base, localDomainId, limit);
      const previous = generated.get(url);
      if (previous && previous !== original)
        add("system-identity-collision", `Shortening distinct local systems would merge them at ${url}.`, ast.library.location, filePath);
      generated.set(url, original);
      if (url !== original) shortened.set(url, original);
    } catch (e) {
      add("system-limit-invalid", `Library "${ast.library.name}": ${(e as Error).message}`, ast.library.location, filePath);
    }
  }
  for (const [url, original] of shortened) {
    const conflict = authored.get(url);
    if (conflict) add("system-identity-collision",
      `Shortening ${original} would merge it with the authored System ${url}. Use distinct identities.`, conflict.location, conflict.filePath);
  }
  return errors;
}

/** Check actual resource fields as well as author declarations. This covers
 * generated metadata and captured external resources at their final URLs. */
export function emittedSystemErrors<T extends {
  resource: unknown; relativePath: string; reasonSystemLengths?: readonly number[];
}>(resources: readonly T[], limit?: number): CRLError[] {
  if (limit === undefined) return [];
  const errors: CRLError[] = [];
  const visit = (value: unknown, path: string): void => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((child, index) => visit(child, `${path}[${index}]`));
      return;
    }
    const object = value as Record<string, unknown>;
    for (const [key, child] of Object.entries(object)) {
      if ((key === "system" || (key === "url" && object.resourceType === "CodeSystem"))
          && typeof child === "string" && child.length > limit)
        errors.push({ type: "Validation", kind: "system-length-exceeded",
          message: `${path}.${key} has ${child.length} characters. The configured limit is ${limit}.` });
      else if (typeof child === "object") visit(child, `${path}.${key}`);
    }
  };
  for (const resource of resources) {
    visit(resource.resource, resource.relativePath);
    for (const length of resource.reasonSystemLengths ?? []) {
      if (length > limit) errors.push({ type: "Validation", kind: "system-length-exceeded",
        message: `${resource.relativePath} reasonCode system has ${length} characters. The configured limit is ${limit}.` });
    }
  }
  return errors;
}
