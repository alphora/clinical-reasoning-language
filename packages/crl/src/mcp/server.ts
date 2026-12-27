// CRL MCP server factory (#132 step 4). The SINGLE source for the MCP tool surface, consumed by
// the `crl-mcp` CLI bin (packages/crl/src/cli/run-mcp-server.ts) and the VS Code extension's
// bundled server (packages/crl-vscode/src/mcp-server.ts) — both are thin shims that import
// createServer/main/selfTest from here, so the two can no longer drift. No module-level dispatch:
// importing this module must NOT start a server (the thin entries own the argv dispatch).
import { readFileSync, statSync } from "node:fs";
import { isAbsolute, join as pathJoin } from "node:path";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { packageFhir } from "../fhir-package";
import { registerPresentationEditing } from "./presentationEditing";

// Provenance must name the version that actually ran.
const CRL_PACKAGE_VERSION: string = (require("../../package.json") as { version: string }).version;

import { queryAuthoringKit } from "../authoring-kit/query";
import { CEL_DATA_MANIFEST } from "../cel/emitter";
import { publishMvCel } from "../cel/publishSuite";
import { resolveCelSuite } from "../cel/suite";
import { validateCelCommand } from "../cel/validateCommand";
import { resolveCelImports } from "../cel/imports";
import { validateCELFile } from "../cel/validator";
import { runCel, renderScenario } from "../cre";
import { emitCrlTwoLane } from "../emit-two-lane";
import { emitCrlBundle } from "../emit-bundle";
import { produceResults, shutdownProducer, inspectNativeRuntime, type ExpectedRuntimeContext } from "../results/produce";
import { ENGINE_JAR_SOURCE, engineJarHelp } from "../results/spawn";
import { RESULT_USE_CASES, isResultUseCase } from "../results/useCases";
import { writeTwoLane, EmitWriteError } from "../emit-writers";
import { resolveEmitOutput, LANE_PRODUCES, type EmitLane } from "../emit-layout";
import { emitFhirDefFromPath, scanFhirIds } from "../fhir-emitter";
import { readEmissionMetadata } from "../fhir-emitter/metadata";
// Import from the registry module directly (not the `../imports` barrel, which pulls
// in `../index`) to keep the mcp-server bundle's dep graph tight.
import { findProjectRoot } from "../imports/registry";
import type { ImportDiagnostic } from "../imports/types";
import { validateCRLImports } from "../imports/validate";
import { tokenizeCRL, buildCRL, validateCRL, emitCQL } from "../index";
import { flagCreationRetry } from "../flags/buildFlagDraft";
// #212 step 2 — the MCP flag tools write the `medical-validation/flags/` STORE (not `.crl` meta-tags): validate+build via the shared seam,
// then dedup-check + save. `createFlag`/`setFlagStatus` (the `.crl` splicers) are no longer used here.
import { validateAndBuildMvFlagDraft, flagStoreDir, hasLegacyFlagStore, loadFlags, saveFlag, isOpen, canonicalFlagTag, transitionMvFlag } from "../index";
import type { CreateFlagTarget, MvFlag, MvFlagScope, FlagStatus } from "../index";
// canonicalize a selector's tag alias — `canonicalFlagTag` (the flag vocab), NOT the `.crl` registry's `canonicalTag`
// (#212 step 4: flag tags left the registry, so the registry no longer knows them; the store holds the canonical tag).
import {
  validateProvenanceFiles,
  generateProvenanceFiles,
  canonicalizeSourceToFiles,
  normalizeProvenanceFiles,
} from "../provenance";

// Caps the CRL SOURCE (input) size. Response size scales with this — there is
// no separate output cap, but bounding input keeps responses bounded enough.
const MAX_INPUT_BYTES = 1_000_000;

type CrlFn = (input: string) => { success: boolean; result?: unknown; errors?: unknown };
type ToolArgs = { code?: string; path?: string };
type ValidateArgs = ToolArgs & { soft?: boolean };
type EmitArgs = ToolArgs & { libraryName?: string };

// Thrown for bad tool input (XOR violation, unreadable/oversized/dir path).
// These map to MCP isError responses; CRL parse/build failures do NOT — those
// are normal results with success:false.
class ToolInputError extends Error {}

function resolveSource(args: ToolArgs): string {
  // `code` counts as supplied if it is a string at all (empty string is a
  // valid — if degenerate — CRL document, not a bad argument). `path` must be
  // a non-blank string.
  const hasCode = typeof args.code === "string";
  const hasPath = typeof args.path === "string" && args.path.trim().length > 0;
  if (hasCode === hasPath) {
    throw new ToolInputError(
      "Provide exactly one of `code` (inline CRL) or `path` (a .crl file), not both or neither.",
    );
  }

  let text: string;
  if (hasCode) {
    text = args.code as string;
  } else {
    const p = (args.path as string).trim();
    try {
      const st = statSync(p);
      if (st.isDirectory()) {
        throw new ToolInputError(`Path is a directory, not a file: "${p}".`);
      }
      if (st.size > MAX_INPUT_BYTES) {
        throw new ToolInputError(`File too large: ${st.size} bytes > ${MAX_INPUT_BYTES}.`);
      }
      text = readFileSync(p, "utf8");
    } catch (e) {
      if (e instanceof ToolInputError) throw e;
      throw new ToolInputError(`Cannot read path "${p}": ${(e as Error).message}`);
    }
  }

  if (Buffer.byteLength(text, "utf8") > MAX_INPUT_BYTES) {
    throw new ToolInputError(`Input too large: > ${MAX_INPUT_BYTES} bytes.`);
  }
  // strip a leading UTF-8 BOM (clinical files are often saved with one)
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/** #212 step 2 — the WRITE tools need the `medical-validation/flags/` store LOCATION, which only a filesystem `path` provides. The
 *  path-required guard shared by both tools: reject inline `code` (no location), require a non-dir file path inside a
 *  discoverable policy, and return its store dir. NO content read (a status flip needs only the location — so it isn't
 *  size-capped on a large `.crl`). `flagStoreDir` undefined (path outside a policy) → ToolInputError. */
function resolveStoreDir(args: ToolArgs): { path: string; storeDir: string } {
  if (typeof args.code === "string") {
    throw new ToolInputError("Inline `code` can't locate a flag store — pass `path` (the target `.crl` file in the policy).");
  }
  if (typeof args.path !== "string" || args.path.trim().length === 0) {
    throw new ToolInputError("Provide `path` (the target `.crl` file in the policy).");
  }
  const p = args.path.trim();
  try {
    if (statSync(p).isDirectory()) throw new ToolInputError(`Path is a directory, not a file: "${p}".`);
  } catch (e) {
    if (e instanceof ToolInputError) throw e;
    throw new ToolInputError(`Cannot stat path "${p}": ${(e as Error).message}`);
  }
  const storeDir = flagStoreDir(p);
  if (!storeDir) {
    throw new ToolInputError(`"${p}" is not inside a discoverable policy (no ancestor \`src/\` with a \`provenance/\` dir) — can't locate the flag store.`);
  }
  return { path: p, storeDir };
}

/** `create_flag` additionally needs the `.crl` TEXT (to validate the target declaration). Reads it with the same size/BOM
 *  guards as resolveSource. A non-CRL file resolves here (readable) → the validator returns a `parse-failed` domain result. */
function resolvePathSource(args: ToolArgs): { text: string; storeDir: string; path: string } {
  const { path: p, storeDir } = resolveStoreDir(args);
  let text: string;
  try {
    if (statSync(p).size > MAX_INPUT_BYTES) throw new ToolInputError(`File too large: > ${MAX_INPUT_BYTES} bytes.`);
    text = readFileSync(p, "utf8");
  } catch (e) {
    if (e instanceof ToolInputError) throw e;
    throw new ToolInputError(`Cannot read path "${p}": ${(e as Error).message}`);
  }
  if (Buffer.byteLength(text, "utf8") > MAX_INPUT_BYTES) throw new ToolInputError(`Input too large: > ${MAX_INPUT_BYTES} bytes.`);
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  return { text, storeDir, path: p };
}

function runTool(fn: CrlFn, args: ToolArgs) {
  let source: string;
  try {
    source = resolveSource(args);
  } catch (e) {
    const msg =
      e instanceof ToolInputError ? e.message : `Unexpected error: ${(e as Error).message}`;
    return { content: [{ type: "text" as const, text: msg }], isError: true };
  }
  // A CRL lexical/parse/build failure is a normal ParseResult (success:false),
  // not a tool error — return it as content so the agent can read errors[].
  // Compact JSON (no pretty-print) keeps the LLM-facing payload small.
  const result = fn(source);
  return { content: [{ type: "text" as const, text: JSON.stringify(result) }] };
}

function runEmit(args: EmitArgs) {
  let source: string;
  try {
    source = resolveSource(args);
  } catch (e) {
    const msg =
      e instanceof ToolInputError ? e.message : `Unexpected error: ${(e as Error).message}`;
    return { content: [{ type: "text" as const, text: msg }], isError: true };
  }
  // #271 — the emitted local CodeSystem url is `<canonicalBase>/CodeSystem/<domain>-local`
  // and is REQUIRED (no urn fallback). For a path-based emit, resolve `crl.canonicalBase`
  // (and the policy id) from the nearest package.json so emit_cql's local codesystem
  // byte-matches the imports/FHIR lane. Inline `code` (no package.json) has no base, so a
  // library carrying local `code is` reports `missing-canonical-url-base` — pass a `path`.
  let canonicalBase: string | undefined;
  let localDomainId: string | undefined;
  let systemMaxLength: number | undefined;
  if (typeof args.path === "string" && args.path.trim()) {
    const projectRoot = findProjectRoot(args.path.trim());
    if (projectRoot) {
      // REFACTOR:grounded — use the same captured project target as the file emitter.
      ({ canonicalBase, policyId: localDomainId, systemMaxLength } = readEmissionMetadata(projectRoot));
    }
  }
  const result = emitCQL(source, {
    libraryName: args.libraryName,
    canonicalBase,
    localDomainId,
    systemMaxLength,
    // ⭐ #189 — THE POLICY ID, which this handler already read two lines up. `policyId` and
    // `localDomainId` are SEPARATE options, and passing only the latter left `policyId` undefined here.
    //
    // ⚠ That matters from the boundary transform onward: a `shape is Record` concept with an unprojected
    // `source representation` must stamp its replacement record with the case-feature StructureDefinition
    // url, which is composed from the policy id — so without it the emit REFUSES (correctly; a guessed
    // profile would make the two lanes disagree about what the record IS). MEASURED: `emit_cql` on the
    // goal's own `policy.crl` refused `Height` and `Weight`, which emitted fine before, purely because the
    // value was read here and then not passed on.
    policyId: localDomainId,
  });
  return { content: [{ type: "text" as const, text: JSON.stringify(result) }] };
}

function importDiagnosticToError(d: ImportDiagnostic): Record<string, unknown> {
  // Project ImportDiagnostic variants into a uniform { type, kind, message,
  // filePath?, line?, column? } shape so the slim response stays consistent
  // with single-file validation errors. The `kind` discriminator is preserved
  // so callers can branch on it without parsing the message.
  const base: Record<string, unknown> = { type: "Import", kind: d.kind };
  switch (d.kind) {
    case "parse-failure": {
      const first = d.errors[0];
      base.filePath = d.filePath;
      base.message = `Parse failure in ${d.filePath}${first ? `: ${first.message}` : ""}`;
      if (first) {
        base.line = first.line;
        base.column = first.column;
      }
      return base;
    }
    case "project-root-not-found":
      base.message = `No package.json found upward from ${d.fromPath}`;
      return base;
    case "package-resolution-failure":
      base.filePath = d.packagePath;
      base.message = d.message;
      return base;
    case "registry-duplicate":
      base.message = `Duplicate library "${d.name}" declared in ${d.filePaths.join(", ")}`;
      return base;
    case "unresolved-include":
      base.filePath = d.from.filePath;
      base.line = d.include.location?.start.line;
      base.column = d.include.location?.start.column;
      base.message = `Unresolved include of library "${d.include.name}" from ${d.from.filePath}`;
      return base;
    case "cycle":
      base.message = `Include cycle: ${d.filePaths.join(" → ")}`;
      return base;
    case "alias-not-yet-supported":
      base.filePath = d.from.filePath;
      base.line = d.include.location?.start.line;
      base.column = d.include.location?.start.column;
      base.message = `Include alias not yet supported (library "${d.include.name}")`;
      return base;
    case "redundant-local-include":
      base.filePath = d.from.filePath;
      base.line = d.include.location?.start.line;
      base.column = d.include.location?.start.column;
      base.message = `Redundant local include "${d.include.name}" (sibling libraries auto-resolve via qualified refs)`;
      return base;
    case "disposition-config":
      base.filePath = d.filePath;
      base.message = d.message;
      return base;
  }
}

function validationErrorToSlim(v: {
  kind: string;
  message: string;
  location?: { start: { line: number; column: number } };
  filePath?: string;
  libraryName?: string;
}): Record<string, unknown> {
  return {
    type: "Validation",
    kind: v.kind,
    message: v.message,
    line: v.location?.start.line,
    column: v.location?.start.column,
    filePath: v.filePath,
    libraryName: v.libraryName,
  };
}

function runValidate(args: ValidateArgs) {
  const hasCode = typeof args.code === "string";
  const hasPath = typeof args.path === "string" && args.path.trim().length > 0;
  if (hasCode === hasPath) {
    return {
      content: [
        {
          type: "text" as const,
          text: "Provide exactly one of `code` (inline CRL) or `path` (a .crl file), not both or neither.",
        },
      ],
      isError: true,
    };
  }

  // Path mode → cross-file/project validation. Sees sibling libraries the
  // same way the VS Code in-editor diagnostic surface does.
  if (hasPath) {
    const p = (args.path as string).trim();
    try {
      const st = statSync(p);
      if (st.isDirectory()) {
        throw new ToolInputError(`Path is a directory, not a file: "${p}".`);
      }
      if (st.size > MAX_INPUT_BYTES) {
        throw new ToolInputError(`File too large: ${st.size} bytes > ${MAX_INPUT_BYTES}.`);
      }
    } catch (e) {
      const msg =
        e instanceof ToolInputError
          ? e.message
          : `Cannot read path "${p}": ${(e as Error).message}`;
      return { content: [{ type: "text" as const, text: msg }], isError: true };
    }
    const full = validateCRLImports(p, { soft: args.soft === true });
    const errors: Record<string, unknown>[] = [
      ...full.importDiagnostics.filter((d) => d.severity === "error").map(importDiagnosticToError),
      ...full.validationErrors.map(validationErrorToSlim),
    ];
    const warnings: Record<string, unknown>[] = [
      ...full.importDiagnostics
        .filter((d) => d.severity === "warning")
        .map(importDiagnosticToError),
      ...full.validationWarnings.map(validationErrorToSlim),
    ];
    const slim = { success: full.success, errors, warnings };
    return { content: [{ type: "text" as const, text: JSON.stringify(slim) }] };
  }

  // Inline-code mode → single-file validation (no sibling-file context to see).
  let source: string;
  try {
    source = resolveSource(args);
  } catch (e) {
    const msg =
      e instanceof ToolInputError ? e.message : `Unexpected error: ${(e as Error).message}`;
    return { content: [{ type: "text" as const, text: msg }], isError: true };
  }
  // Strip the (potentially large) AST from the response — the agent only
  // needs the diagnostic envelope, not the full tree. Callers that need the
  // tree should use `build_crl_ast` separately.
  const full = validateCRL(source, { soft: args.soft === true });
  const slim = { success: full.success, errors: full.errors, warnings: full.warnings };
  return { content: [{ type: "text" as const, text: JSON.stringify(slim) }] };
}

function runValidateCel(args: { path?: string; soft?: boolean }) {
  const hasPath = typeof args.path === "string" && args.path.trim().length > 0;
  if (!hasPath) {
    return {
      content: [
        {
          type: "text" as const,
          text: "validate_cel requires a `path` argument (path to a .cel file).",
        },
      ],
      isError: true,
    };
  }
  const p = (args.path as string).trim();
  try {
    const st = statSync(p);
    if (st.isDirectory()) {
      throw new ToolInputError(`Path is a directory, not a file: "${p}".`);
    }
    if (st.size > MAX_INPUT_BYTES) {
      throw new ToolInputError(`File too large: ${st.size} bytes > ${MAX_INPUT_BYTES}.`);
    }
  } catch (e) {
    const msg =
      e instanceof ToolInputError ? e.message : `Cannot read path "${p}": ${(e as Error).message}`;
    return { content: [{ type: "text" as const, text: msg }], isError: true };
  }
  const result = validateCelCommand(p, { soft: args.soft === true });
  // Strip the .graph from the response — it carries the full registry which
  // can be very large. Callers needing the raw graph should use the npm
  // package directly.
  const slim = {
    success: result.errors.length === 0,
    errors: result.errors,
    warnings: result.warnings,
  };
  return { content: [{ type: "text" as const, text: JSON.stringify(slim) }] };
}

const inputSchema = {
  code: z.string().optional().describe("Inline CRL source text. Provide this OR `path`, not both."),
  path: z
    .string()
    .optional()
    .describe(
      "Path to a .crl file to read (absolute recommended; relative resolves against the server's working directory). Provide this OR `code`, not both.",
    ),
};

export function createServer(): McpServer {
  const server = new McpServer({ name: "crl", version: "0.1.0" });
  registerPresentationEditing(server);
  server.registerTool("package_fhir", {
    title: "Package FHIR definitions",
    description: "Build a CRMI FHIR NPM .tgz from existing project src/fhir definitions. Includes package.json, ImplementationGuide, resource index and embedded local Library attachments. Requires author, description, SemVer version and root package.json packageId (or explicit packageId override); preserves canonical identities and source files. Legacy crl.packageId is accepted when root packageId is absent. Replaces only the requested archive. Does not emit, publish, resolve remote dependencies or validate executable conformance.",
    inputSchema: {
      projectRoot: z.string().describe("Absolute project directory containing package.json and src/fhir"),
      outputFile: z.string().optional().describe("Absolute .tgz destination; default output/package.tgz"),
      packageId: z.string().optional().describe("Dotted FHIR NPM package ID; defaults to root package.json packageId, then legacy crl.packageId"),
    },
  }, async args => {
    const result = await packageFhir(args);
    return { content: [{ type: "text" as const, text: JSON.stringify(result) }], isError: !result.success };
  });

  server.registerTool(
    "tokenize_crl",
    {
      title: "Tokenize CRL",
      description:
        "Lex Clinical Reasoning Language (CRL) source into tokens. Pass exactly one of `code` (inline) or `path` (file). " +
        "Returns a ParseResult JSON envelope: { success: boolean; result?: Token[]; errors?: CRLError[] }. " +
        "Check `success` first; on false, `errors` lists { type, line, column, message, details }. " +
        "Token = { line, column, type, text }.",
      inputSchema,
    },
    (args) => runTool(tokenizeCRL, args),
  );

  server.registerTool(
    "build_crl_ast",
    {
      title: "Build CRL AST",
      description:
        "Parse CRL source and build its Abstract Syntax Tree. Pass exactly one of `code` (inline) or `path` (file). " +
        "Returns a ParseResult JSON envelope: { success: boolean; result?: <AST>; errors?: CRLError[] }. " +
        "success:true means lexing/parsing/AST construction succeeded — it does NOT perform semantic validation. " +
        "The successful AST root is { type: 'CRL', header?, library, includes[], statements[], location }. An optional leading '#' header precedes the required `library \"Name\".` declaration. Version clauses are not supported. Includes follow the library declaration and any library metadata, before statements; includes is always an array (may be empty).",
      inputSchema,
    },
    (args) => runTool(buildCRL, args),
  );

  server.registerTool(
    "validate_crl",
    {
      title: "Validate CRL",
      description:
        "Validate a CRL document end-to-end: lex, parse, build AST, then run semantic checks (name uniqueness, " +
        "reference resolution, cycle detection, action uniqueness). Pass exactly one of `code` (inline) or " +
        "`path` (file), plus an optional `soft` flag. " +
        "When `path` is provided the validator runs in PROJECT mode: it walks up to the nearest package.json and " +
        "validates the file in the context of its sibling local libraries and node_modules packages — so " +
        'qualified refs like "OtherLib"."X" resolve the same way they do for the VS Code in-editor ' +
        "diagnostics. When `code` is provided the validator runs in SINGLE-FILE mode (no sibling context). " +
        "Returns { success, errors[], warnings[] } — the AST is omitted (use build_crl_ast for that). " +
        "In soft mode, reference-target-exists checks demote to warnings (useful while authoring); name uniqueness " +
        "and cycle detection remain errors.",
      inputSchema: {
        ...inputSchema,
        soft: z
          .boolean()
          .optional()
          .describe("If true, demote reference-target-exists errors to warnings."),
      },
    },
    (args) => runValidate(args as ValidateArgs),
  );

  server.registerTool(
    "validate_cel",
    {
      title: "Validate CEL",
      description:
        "Validate a CEL (Case Example Language) document end-to-end against the covered CRL library's " +
        "closure. List policies validate the full inventory and limit off-path advice to selected cases. Legacy regression files validate both sets. Pass `path` (a .cel file); inline `code` is not supported in this tool because the " +
        "validator needs the file's project root to walk the CRL closure. " +
        "Returns { success, errors[], warnings[] } — the AST is omitted (use build_crl_ast on a .crl file " +
        "for AST inspection, or call buildCEL from the npm package). " +
        "Diagnostic kinds include: unresolved-bare-type, unresolved-qualified-library, " +
        "unresolved-qualified-declaration, unsupported-yet, unresolved-result-leaf, invalid-result-shape, " +
        "invalid-result-leaf-kind, unresolved-fact-ref, duplicate-fact-name, duplicate-case-name, " +
        "unresolved-cel-include, alias-not-yet-supported, plus passthrough kinds from the resolver " +
        "(parse-failure, project-root-not-found, unresolved-covers, covers-missing-but-cases-present, " +
        "crl-import). See docs/cel-spec.md for the full semantics. " +
        "In soft mode, unsupported-yet and alias-not-yet-supported warnings are silenced; ref-resolution " +
        "and structural errors stay strict (CEL diverges from CRL's soft-mode semantics).",
      inputSchema: {
        path: z
          .string()
          .describe(
            "Path to a .cel file (absolute recommended; relative resolves against the server CWD).",
          ),
        soft: z
          .boolean()
          .optional()
          .describe("If true, silence unsupported-yet and alias-not-yet-supported warnings."),
      },
    },
    (args) => runValidateCel(args as { path?: string; soft?: boolean }),
  );

  server.registerTool(
    "emit_cql",
    {
      title: "Emit CQL",
      description:
        "Emit CQL from a CRL document. Pass exactly one of `code` (inline) or `path` (file), plus optional " +
        "`libraryName`. " +
        "#271 — LOCAL `code is` CONTENT NEEDS A `path`: the emitted local CodeSystem url is " +
        "`<canonicalBase>/CodeSystem/<domain>-local`, and `crl.canonicalBase` is REQUIRED (no urn fallback). " +
        "This tool reads it from the nearest `package.json` walking up from `path`; inline `code` has no " +
        "package.json, so a library with local `code is` concepts returns `missing-canonical-url-base` — pass a " +
        "`path` inside a project whose `package.json` declares `crl.canonicalBase`. " +
        "NOTE: `emit_cql` is the single-library DIRECT lane; for a NON-primary library in a multi-library " +
        "`code is` project it does NOT reproduce the closure's cross-lib codesystem disambiguation — use " +
        "`emit_crl` / the CLI closure emit for a multi-library policy. " +
        "Returns { success, result?, errors?, unmatched? }: on full success, `result` is the generated CQL text " +
        "targeting the CRLCommon library (src/cql-emitter/catalog/CRLCommon.cql). The emitted CQL library declaration is " +
        "unversioned (npm packaging IS the version system); `include CRLCommon` is also unversioned. " +
        "Parameters come from explicit parameter declarations, not empty-URL terminology. " +
        "Terminology/concept name collisions are disambiguated with a ' Code' / " +
        "' ValueSet' suffix. " +
        "Issue #79 — when one or more `- definition is …` narrative bodies fail to match a catalog " +
        "pattern, `success` becomes `false`, `unmatched[]` lists each failing narrative ({text, line, column}), " +
        'and `errors[]` mirrors them as `kind: "emit-unmatched-narrative"`. The `result` CQL is still ' +
        "populated so callers can inspect partial output — each unmatched spot contains a compile-failing " +
        "`CRLCommon.UnmatchedNarrative(...)` sentinel that downstream CQL translation will reject. " +
        "Require `success === true`; other emission errors can occur without unmatched narratives. Inspect errors, not just " +
        "the presence of `result`. The output may still need a CQL compiler to validate end-to-end.",
      inputSchema: {
        ...inputSchema,
        libraryName: z
          .string()
          .optional()
          .describe("Library name for the emitted CQL (default: GeneratedFromCRL)."),
      },
    },
    (args) => runEmit(args as EmitArgs),
  );

  server.registerTool(
    "emit_crl_fhir",
    {
      title: "Emit FHIR Definition Resources from CRL",
      description:
        "Emit cpg-conformant FHIR Definition resources (ValueSet, CodeSystem, Library, ActivityDefinition, PlanDefinition) from a CRL document. " +
        "Local concept codes and owned answer codes have emitted CodeSystems under canonicalBase. One FHIR Library is emitted per emitted CQL library; dependencies use the actual emission manifest, including source-typed layers when present. " +
        "Closure walks from the file's nearest package.json. Returns a SUMMARY envelope by default to keep tool output small: " +
        "`{ success, resourceCount, resourceManifest:[{resourceType, id, relativePath, sourceKind, sourceName}], errors, unmatched, importDiagnostics, metadataErrors }`. " +
        "Pass `includeResources: true` to also receive the full `resources[]` array (each with the full FHIR JSON). " +
        "Policy resource versions come from package.json; shared catalog Libraries retain their own versions. Publishable+ emission requires a reproducible date: explicit `date`, then SOURCE_DATE_EPOCH, then package.json `crl.date`. Without one, missing-publishable-date is an error; wall-clock partial resources are for inspection, not successful publication. Emitted CQL stays version-less. Default capability is publishable. " +
        'A CRL `first:` decision (ordered/first-match) emits the standard `cqf-applicabilityBehavior` "any" extension on a grouping action so a FHIR engine applies the first applicable branch. The menu `any:` qualifier still emits a `crl-logical-switch` extension URL whose StructureDefinition is not yet shipped (its FHIR selection semantics are pending — GitHub #184); strict validators may require an ignore-list for that URL until then. ' +
        'Prepared closure emission supports qualified selected-publication references and imported answer terminology. Unsupported or unresolved contexts produce diagnostics; inspect the success envelope rather than assuming arbitrary cross-library expressions are supported. ' +
        "Deliberate spec deviation: PlanDefinitions reference publishable-only sub-decisions via action.definitionCanonical (the published cpg-strategydefinition target-profile constraint is wrong; operator is amending the spec).",
      inputSchema: {
        path: z
          .string()
          .min(1)
          .describe("Absolute path to a .crl file. Imports walk to nearest package.json."),
        includeResources: z
          .boolean()
          .optional()
          .describe(
            "Include the full resources[] array in the result. Default false (summary only).",
          ),
        date: z
          .string()
          .min(1)
          .optional()
          .describe(
            "Publication date (ISO) for reproducible emit. Highest precedence (over SOURCE_DATE_EPOCH env and package.json crl.date). Only stamped at publishable+.",
          ),
        capability: z
          .enum(["shareable", "computable", "publishable", "executable"])
          .optional()
          .describe(
            "CRMI capability level (shareable|computable|publishable; default publishable). Gates date + meta.profile + knowledgeCapability together. `executable` is not yet supported (needs ELM/expansion — issue #113).",
          ),
      },
    },
    (args) =>
      runEmitCrlFhir(
        args as {
          path: string;
          includeResources?: boolean;
          date?: string;
          capability?: "shareable" | "computable" | "publishable" | "executable";
        },
      ),
  );

  server.registerTool(
    "emit_crl",
    {
      title: "Emit CRL (two-lane: CQL + FHIR)",
      description:
        "Emit BOTH lanes from one .crl in a single call: the layered CQL closure AND the cpg-conformant FHIR Definition resources that reference it — the SAME two-lane composition as the CLI `crl-emit --target fhir-def` (shared `emitCrlTwoLane`, so the two cannot drift). " +
        "Use this for coordinated project-closure artifacts. `emit_cql` is the single-library direct lane; supported local-plus-Patient publications can emit there, but it does not replace closure dependency and artifact coordination. The FHIR `Library.content` URLs point at the sibling `cql/<name>.cql`, so emitting one lane without the other ships broken references — this returns both together. " +
        "Returns both lane manifests and diagnostics. `success` is true iff BOTH lanes are clean AND no CQL filename collides. Writes BOTH lanes under the project root by default: `src/cql/<outputFilename>` and `src/fhir/<ResourceType>/<id>.json`. Pass `out` to replace that ROOT, retaining the layout. Successful writes return `written: { cql, fhir }` with absolute paths and omit the CQL bodies; `includeResources: true` also returns full FHIR resources. Use an explicit scratch root for inspection because omitting `out` still writes. " +
        "Publishable+ emit needs a publication date — pass `date` (ISO) or set `crl.date` in the artifact package.json. " +
        "A `defined as` `sem-not` whose operand is not a truth-set (a `coded from` resource list, or a cross-library/`definition is`/cyclic operand whose flavor can't be established) cannot be lowered: `success` becomes `false` with an `emit-unlowerable-negation` error, and the CQL carries a compile-failing `CRLCommon.UnsupportedNegation(...)` sentinel (never a silent unnegated body). Selected publications do not admit legacy sem composition. Use supported producers; use decision/criterion `not` only when it preserves the intended Boolean question.",
      inputSchema: {
        path: z
          .string()
          .min(1)
          .describe("Absolute path to a .crl file. Imports walk to the nearest package.json."),
        includeResources: z
          .boolean()
          .optional()
          .describe("Include the full FHIR resources[] array (default false: manifest only)."),
        date: z
          .string()
          .min(1)
          .optional()
          .describe(
            "Publication date (ISO) for reproducible FHIR emit (publishable+). Over SOURCE_DATE_EPOCH / package.json crl.date.",
          ),
        capability: z
          .enum(["shareable", "computable", "publishable", "executable"])
          .optional()
          .describe(
            "CRMI capability level (default publishable). `executable` unsupported (#113).",
          ),
        out: z
          .string()
          .min(1)
          .optional()
          .describe(
            "Optional ABSOLUTE output ROOT; omission uses the nearest package.json project root and STILL WRITES. " +
              "CQL goes to `<root>/src/cql/<outputFilename>`, FHIR to `<root>/src/fhir/<ResourceType>/<id>.json`. " +
              "Pass the project root, not its src directory: passing src would produce src/src/cql. Uses the " +
              "SAME shared writer as `crl-emit --target fhir-def --out-dir`, so MCP and CLI cannot drift. The " +
              "response then carries `written: { cql: string[], fhir: string[] }` (ABSOLUTE paths) and OMITS the " +
              "full `cql.libraries[].cql` bodies (they are on disk). Nothing is written if a hard error or CQL " +
              "filename collision blocks emit (`written: null`); unmatched-ref / warning deliverables still write " +
              "(mirrors the CLI's write-then-exit-2). Relative paths are REJECTED (the server CWD is not your " +
              "workspace). The write is NOT transactional — on a filesystem failure `<out>` may hold a partial " +
              "deliverable. After preflight succeeds, the complete generated src/cql and src/fhir directories are replaced, including custom files. Use Git for recovery; do not " +
              "target one directory from concurrent calls.",
          ),
      },
    },
    (args) =>
      runEmitCrl(
        args as {
          path: string;
          includeResources?: boolean;
          date?: string;
          capability?: "shareable" | "computable" | "publishable" | "executable";
          out?: string;
        },
      ),
  );

  server.registerTool("emit_crl_bundle", {
    title: "Emit a FHIR definition Bundle",
    description: "Return a definitions-only FHIR collection Bundle from one CRL file and its emitted dependency closure, with CQL embedded in Library.content.data. Uses the same two-lane emitter and native repository assembly as execution. Refuses emission errors, unresolved references, collisions, or missing CQL; failures never return a partial Bundle. Returns warnings and diagnostics. Read-only: does not write or replace project files. No patient data, static Questionnaire, or transaction conversion is added. External dependencies such as hl7.fhir.uv.cql.FHIRHelpers remain runtime dependencies. For an NPM archive of existing emitted definitions, use package_fhir.",
    inputSchema: {
      path: z.string().min(1).describe("Absolute path to a readable .crl file; imports resolve through its package.json."),
      date: z.string().min(1).optional().describe("ISO publication date; otherwise use project metadata."),
      capability: z.enum(["shareable", "computable", "publishable", "executable"]).optional()
        .describe("CRMI capability level, default publishable. Executable is currently unsupported."),
    },
  }, (args) => {
    try {
      const problem = absolutePathProblem(args.path, "path");
      if (problem) throw new ToolInputError(problem);
      if (!statSync(args.path).isFile()) throw new ToolInputError("Path must be a regular file.");
      // Reuse the MCP entry-file bound and readable-file validation without calling
      // the write-capable emit handler. Operational errors are distinct from emit refusals.
      resolveSource({ path: args.path });
      const result = emitCrlBundle(args.path, { date: args.date, capability: args.capability });
      return { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }] };
    } catch (error) {
      return { content: [{ type: "text" as const, text: error instanceof Error ? error.message : String(error) }], isError: true };
    }
  });

  server.registerTool(
    "emit_cel",
    {
      title: "Emit FHIR Instance Resources from CEL",
      description:
        "Emit supported FHIR instance resources for each CEL (Case Example Language) case. Repeated emitting identities can invalidate a case; repeated Patient references do not add Patients. Inspect diagnostics and the returned resource/case manifests. " +
        "Pass an absolute policy directory or CEL file. Case lists select the IDs in src/medical-validation/case-examples/selected.json across the regression inventory. Legacy policies select all src/cel/mv CEL and refuse regression inputs. Unclassified files are refused. Each file independently covers the same CRL root. Failed validation preserves previous output. " +
        "Returns a SUMMARY envelope by default: " +
        "`{ success, caseCount, resourceCount, caseManifest:[{caseSlug, librarySlug, resourceCount}], resourceManifest:[{caseSlug, resourceType, id, outputPath}], diagnostics }`. " +
        "Pass `includeResources: true` to also receive the full `emittedCases[]` array (each case's full FHIR JSON bodies). " +
        "Writes the instance tree under the nearest package.json project root by default. Pass `out` (an ABSOLUTE root) to replace that root, retaining `tests/data/fhir/`; returns a `written` manifest. Use a scratch root for inspection because omission still writes. " +
        "success is true iff there are zero error-severity diagnostics; `unsupported-yet` and `result-deferred` warnings are surfaced but non-fatal. A declared case that cannot emit refuses the complete MV publication. " +
        "Diagnostic kinds: unsupported-yet (an underivable fact may emit no resource while other case resources remain), " +
        "result-deferred (`result is` is an expectation and emits no FHIR data resource), " +
        "precondition-failed (a declared case could not emit; complete MV publication refused); mv-off-path-data (conservative CRE advice about later skipped local Boolean inputs; data is unchanged).",
      inputSchema: {
        path: z
          .string()
          .min(1)
          .describe("Absolute policy directory or CEL file. Emits selected examples for case lists, or all legacy MV cases."),
        includeResources: z
          .boolean()
          .optional()
          .describe(
            "Include the full emittedCases[] array (with resource bodies). Default false (summary only).",
          ),
        out: z
          .string()
          .min(1)
          .optional()
          .describe(
            "Optional ABSOLUTE output ROOT; omission uses the nearest package.json project root and STILL WRITES. " +
              "Instances go to `<root>/tests/data/fhir/patient/<compartmentId>/<lowercase-type>/<id>.json`. " +
              "Pass the project root, not tests/data/fhir. Uses the SAME shared writer as " +
              "`crl-emit --path x.cel --out-dir`, so MCP and CLI cannot drift. The response then carries " +
              "`written: string[]` (ABSOLUTE paths). Nothing is written if any error-severity diagnostic is " +
              "present (`written: null`); warning-only results (unsupported-yet / result-deferred) still write " +
              "(mirrors the CLI's write-then-exit-2). Relative paths are REJECTED (the server CWD is not your " +
              "workspace). The write is NOT transactional. ⚠ the complete `<root>/tests/data/fhir/` directory is WIPED AND REPOPULATED — the " +
              "CEL data tree is producer-owned, so a renamed case cannot leave its old compartment behind. Do " +
              "not hand-author anywhere under that generated FHIR tree (including custom siblings), and do not target one directory from concurrent calls — " +
              "the wipe makes that strictly worse than it was. A `cel-data-manifest.json` is written beside the tree " +
              "(case → compartmentDir → [{path, sha256}]) so the tree can be audited later by anyone, " +
              "without the response that produced it.",
          ),
      },
    },
    (args) => runEmitCel(args as { path: string; includeResources?: boolean; out?: string }),
  );

  server.registerTool(
    "check_fhir_ids",
    {
      title: "Check committed FHIR resource ids for conformance",
      description:
        "Scan committed FHIR JSON for resource ids that violate the FHIR id datatype `[A-Za-z0-9-.]{1,64}` — " +
        "too long (> 64 chars), off-charset, or empty. Emit-time id derivation (#237) already keeps NEWLY " +
        "emitted ids conformant; this READ-ONLY check finds resources ALREADY committed with invalid ids (e.g. a " +
        "pre-fix exemplar with a 76-char id) so a content project can find and fix them. It does NOT fix anything. " +
        "Pass `path` — an ABSOLUTE directory (scanned recursively; node_modules/.git/dist and dot-dirs skipped, walk " +
        "bounded by file + visit caps) or a single `.json` file (a non-`.json` file root is a tool error). Checks each " +
        "resource's top-level `id` and, for a Bundle, every `entry[].resource` id recursively; it does NOT descend " +
        "`contained[]` or `Parameters.parameter[].resource` (a deliberate v1 boundary). A present id that is empty, " +
        "non-string, > 64 chars, or off-charset is a violation; an ABSENT id is not. " +
        "Returns `{ pass, complete, filesChecked, resourcesChecked, violations:[{ file, resourceType, id, idLength, " +
        "reasons, location }], readErrors:[{ file, message }], truncated? }`. `pass` is true iff zero violations were " +
        "found AMONG THE FILES PARSED; `complete` is true iff nothing was skipped (no read/parse errors, not " +
        "truncated). A conformance gate should require `pass && complete` — a JSON parse failure or oversized file is a " +
        "non-fatal `readError` (flips `complete`, not `pass`); a non-FHIR JSON file (no `resourceType`) is skipped.",
      inputSchema: {
        path: z
          .string()
          .min(1)
          .describe("Absolute directory to scan (recursively) or a single .json file."),
      },
    },
    (args) => runCheckFhirIds(args as { path: string }),
  );

  server.registerTool(
    "run_decision",
    {
      title: "Run CRL decisions over CEL cases (CRE)",
      description:
        "Evaluate the CRL decision(s) a CEL document covers over each case's facts and check the case's " +
        "`result is` oracle — the CRL Clinical Reasoning Engine (#115), an authoring-time interpreter " +
        "(NOT the FHIR/CQL engine). Pass `path` (an absolute .cel file path); the resolver walks to the " +
        "nearest package.json to load the covered CRL closure. Supported local/source representations check explicit code membership. A local concept without a derivable local code set fails loudly; some non-local forms use name-based presence, which is not a code check. " +
        "a pure question reads its stated boolean answer, with omission unknown. Branch/criterion guards preserve unknown. " +
        "Use branch/criterion composition for current selected publications: true OR unknown and false AND unknown remain determinate. Legacy `defined as` Boolean/sem interpreter coverage is not support for composing selected publications that way. Legacy existence behavior is not certified for present-but-unanswered records (#320). " +
        "It walks the full decision shape (first:/all:/any:/otherwise + " +
        "`unless`/`only when` guards). An unquoted `result is \"Decision\" is pause` asserts CRE's prediction of " +
        "a reached unknown condition with no produced activity, after input validation; native $apply remains authoritative. " +
        "Expected is {leaf,branch} or {leaf,pause:true}; a reached unknown trace node has unknown:true and no satisfied field. " +
        "Compound branch traces preserve explicit true and false, omitting satisfied only for unknown. Validate CRL separately and check native answers. " +
        "Pause attribution identifies reached decision conditions; their compound traces retain operand truth. An activity `result is` passes iff its branch is " +
        "in the produced recommendation set. Same-library `use decision` is evaluated in place and produces its delegated activities, not the sub-decision name. Foreign delegation under publication preparation is refused with publication-unsupported-scope; legacy cross-library successes do not certify that path. " +
        "Multiple ordinary CEL results are legal data assertions but CRE refuses the case with cre-multiple-result-assertions; none are checked and no Decision/tree is selected. Use one supported activity or pause expectation per case; Boolean Concept expectations remain unsupported even individually. Cases with pause plus another assertion use conflicting-pause-results. " +
        "Raw run schemaVersion is 1 (separate from render_scenario schemaVersion 7). Returns { schemaVersion, success, caseCount, passCount, " +
        "failCount, errorCount, runs:[{case, decision, status, expected, produced, trace:[{node, nodeId, " +
        "source, satisfied, ...}], diagnostics, conceptTruth:[{lib, name, satisfied}]}], errors, importDiagnostics }. " +
        "#224: a `when` may guard on a compound `and`/`or`/`not` — such a node OMITS `concept` and carries " +
        "`conditionTrace` (op:and|or|not|ref|criterion tree; a `not` node carries `operand`, each ref-leaf " +
        "{name,libraryName?}); #236: a `criterion` node carries {criterion:{name,libraryName}, satisfied, and either " +
        "`body` (its own boolean sub-tree, on the criterion's FIRST occurrence per case) or `reference:true` (a later " +
        "occurrence — body shown once, keeping the trace linear in distinct criteria); a single-ref `when` keeps `concept`. " +
        "`conceptTruth` is the case's per-concept answer over the whole closure — including OFF-path concepts " +
        "`first:` never evaluated; an absent (lib,name) means no authoritative Boolean value in this projection. It can reflect unknown or an unsupported/failed off-path probe; use the reached condition trace to establish pause. Record-existence reach-through is supported; " +
        "other reductions/projections may remain unsupported. Read runtime diagnostics rather than treating a successful parse as execution proof.",
      inputSchema: {
        path: z
          .string()
          .min(1)
          .describe("Absolute path to a .cel file. Imports walk to nearest package.json."),
        case: z
          .string()
          .optional()
          .describe("Optional: run only the named case (default: all cases)."),
      },
    },
    (args) => runDecision(args as { path: string; case?: string }),
  );

  // REFACTOR:grounded: independent same-process control-plane context, never a clinical evaluation.
  server.registerTool("native_runtime_context",{
    title:"Inspect the actual native runtime without evaluating a policy",
    description:"Probe the owned runtime in this MCP process before emit_results. Caller supplies a fresh nonce, retains this independent receipt on the SAME client/transport, verifies installed pins and passes its four expectedRuntimeContext bindings to emit_results. May initialize a reusable JVM; makes zero clinical evaluations. Installation must remain immutable for this process lifetime. No raw environment values or cryptographic attestation.",
    inputSchema:{challenge:z.string().min(1).max(256),jarPath:z.string().min(1).optional(),jarSha256:z.string().regex(/^[a-fA-F0-9]{64}$/).optional(),caseTimeoutMs:z.number().int().min(1).max(2147483647).optional()}
  },async(args,extra)=>{
    const fail=(reason:string)=>({isError:true,content:[{type:'text' as const,text:JSON.stringify({ok:false,status:'unavailable',reason})}]});
    if(process.env.CRL_ENABLE_RESULTS!=="1")return fail("Native runtime inspection is disabled; enable CRL_ENABLE_RESULTS=1 and restart the client.");
    if(args.jarPath!==undefined&&!isAbsolute(args.jarPath))return fail("jarPath must be an ABSOLUTE path.");
    const result=await inspectNativeRuntime({...args,crlVersion:CRL_PACKAGE_VERSION,signal:extra.signal});
    return {...(!result.ok?{isError:true}:{}),content:[{type:'text' as const,text:JSON.stringify(result)}]};
  });

  server.registerTool(
    "emit_results",
    {
      title: "Run an engine over an emitted artifact and write the results (JVM)",
      description:
        "Produce results for every case under legacy src/cel/mv. Refuses case lists, an installed regression manifest in the destination, and regression or unclassified input. For case lists use full native regression with crl-run-regression --native --dtr for managed DTR or --native alone for direct $apply. The normal results manifest reports each case's generated, no-questionnaire or failure state. For " +
        "`prior-auth` that is a Questionnaire + QuestionnaireResponse per case, from " +
        "`PlanDefinition/$apply`. ⚠ THIS IS NOT AN `emit_*` IN THE PURE SENSE: every other `emit_*` here " +
        "is a function of source, while this SPAWNS A JVM. Results are not case data — CEL emits the " +
        "facts a case STATES into `tests/data/fhir/patient/<compartmentId>/`; this writes what an engine " +
        "PRODUCED into `tests/results/fhir/patient/<compartmentId>/<type>/`. The only difference in the " +
        "two paths is `data` vs `results`, and the compartmentId is the same, so a case's data and its " +
        "results address alike. " +
        "⚠ DISABLED UNLESS ENABLED. In VS Code turn on `crl.enableResults` (User scope) and restart the " +
        "client; the extension writes the flag into the `crl` server's `env` in .mcp.json, which reaches " +
        "this process directly. Headless/CI can set `CRL_ENABLE_RESULTS=1` in the launching environment. " +
        "Never read from workspace settings. ⚠ It IS read from `.mcp.json`, so treat that file as " +
        "commit-sensitive: committing it commits the flag. Needs only a " +
        "JRE 17+ (the driver ships compiled; the engine runs unextracted) and the jar's sha256 is verified " +
        "before every launch. ⚠ REPLACES the complete generated tests/results directory on normal runs — " +
        "use Git for recovery; explicit retry retains verified successful results. " +
        "Returns `{ ok, manifestPath, cases:[{caseName, state, reason?, artifacts?}], notEmitted, pruned, " +
        "orphaned, failed, " +
        "java }`. Every case gets exactly ONE terminal state — `generated` | `no-questionnaire` | " +
        "`populate-degraded` | `failed` | `timeout` | `not-run` — so 'the policy asked nothing', 'the run " +
        "failed' and 'the producer never ran' stay distinguishable, which a directory listing cannot do. " +
        "⚠ V1 runs a baseline `$apply` whose answers come from `$populate` over the case's emitted facts; " +
        "it does NOT yet drive the answer-reveal loop or assert dispositions against the `result is` " +
        "oracle, so a form whose deeper questions are revealed only by answering may under-reach.",
      inputSchema: {
        celPath: z.string().min(1).describe("Absolute legacy MV CEL file or policy directory. Case lists require full native regression."),
        crlPath: z.string().min(1).describe("Absolute path to the .crl library the suite covers."),
        useCase: z
          .string()
          .min(1)
          .describe("Result use case. Only `prior-auth` has a driver today; `measure` is refused."),
        // ⭐ THE URL LIVES HERE, in the PARAMETER the caller is looking at while composing the call —
        // not only in a refusal they reach after making it. Both are optional so the common case
        // needs neither.
        jarPath: z
          .string()
          .min(1)
          .optional()
          .describe(
            "OPTIONAL absolute path to the engine jar. " + engineJarHelp().join(" "),
          ),
        jarSha256: z
          .string()
          .min(1)
          .optional()
          .describe(
            "OPTIONAL expected sha256, verified before every launch. Omit it and this build’s pinned " +
              `value is used: ${ENGINE_JAR_SOURCE.sha256}. Pass one only to pin a different engine build.`,
          ),
        outRoot: z
          .string()
          .optional()
          .describe(
            "ABSOLUTE output root the tests/results tree hangs from. Defaults to the project root " +
              "(nearest package.json). Must be absolute: the MCP server's working directory is not your workspace.",
          ),
        expectedRuntimeContext:z.object({processInstanceId:z.string().min(1).max(256),fingerprintSha256:z.string().regex(/^[a-f0-9]{64}$/),runtimeSha256:z.string().regex(/^[a-f0-9]{64}$/),executionSha256:z.string().regex(/^[a-f0-9]{64}$/)}).strict().optional().describe("Independent native_runtime_context bindings from this SAME MCP process before the batch; mismatch refuses before evaluation. Use identical runtime selectors."),
        evidenceRoot:z.string().optional().describe("New absolute private directory outside source/output trees for bounded raw same-call native evidence. No extra evaluation. Retained retry successes have unavailable capture; incomplete evidence returns isError."),
        retryFailed: z.boolean().optional().describe("Retain compatible successful native results and retry remaining cases."),
        caseTimeoutMs: z.number().int().min(1).max(2147483647).optional().describe("Per-case timeout in milliseconds; default 600000."),
        workerLimit:z.number().int().min(1).max(32).optional().describe("Concurrent independent cases in this process; bounded by aggregate heap admission. Omitted keeps the process limit (initially 1)."),
        prune: z.literal(true).optional().describe("Normal runs replace the complete generated results directory. false is not supported; use Git or a scratch output root. Explicit retry retains verified successful results."),
      },
    },
    (args, extra) =>
      emitResults(
        { ...args, signal: extra.signal } as {
          celPath: string;
          crlPath: string;
          useCase: string;
          jarPath?: string;
          jarSha256?: string;
          outRoot?: string;
          prune?: boolean;
          retryFailed?: boolean;
          caseTimeoutMs?: number;
  workerLimit?:number;
  evidenceRoot?:string;
  expectedRuntimeContext?:ExpectedRuntimeContext;
          signal?: AbortSignal;
        },
      ),
  );

  server.registerTool(
    "render_scenario",
    {
      title: "Render the scenario/decision view-model (CRE→UI contract)",
      description:
        "Run the CRE over a CEL document and project each case into the stable scenario view-model — the " +
        "host-independent CRE↔UI contract (roadmap item #2) the scenario-runner UI consumes. Unlike " +
        "`run_decision` (raw evaluation trace), this retains all local branches and actions in entered Decision frames, " +
        "overlaid with per-node run state. Schema7 defers unentered resolved delegations instead of copying their subtrees: " +
        "action.expanded:false, deferred:true, targetSource for source inspection and reachableActivities for possible " +
        "source continuations (NOT produced results). The static MV tree retains all definitions. Entered occurrence IDs are unchanged. " +
        "Per-node state includes: " +
        "`evaluated` (reached?), `condition` (overall satisfied + facts, plus `expr`: the #224 guard expression " +
        "tree — a single `ref` leaf, `and`/`or` nodes, a `not` node (op:\"not\", carries `operand`), or a #236 " +
        "`criterion` node (op:\"criterion\", carries `criterion:{name,libraryName}` + on its FIRST occurrence per " +
        "case a `body` sub-view, on a LATER occurrence `reference:true` and no body — an undefined/cyclic criterion " +
        "carries neither), each with per-node satisfied + leaf facts/`defined as` explanation; v2 replaced condition.concept, v3 added not, v4 added criterion, v5 added composition explanations. SchemaVersion 6 " +
        "adds expected:{decision,pause:true} and node.unknown:true (condition.satisfied omitted for unknown). Scenario discardedUnknown:true means a reached legacy guard discarded unknown evidence, so a supported pause cannot be established. Compound branch traces preserve explicit true and false, omitting satisfied only for unknown. Supported concept composition and its explanation tree also preserve unknown by omitting satisfied. Raw blockedUnknown means an ordered halt, while unknown includes unordered conditions), " +
        "`guard` provenance, `guardedOut`, `action` (recommend-activity vs use-decision, qualifier, " +
        'produced), `unreachedReason:"preempted"` for first:-short-circuited branches, and a `source` ' +
        "span (filePath + 0-based range) per node for navigation. Pass `path` (absolute .cel); `case` " +
        "renders only one case. Returns { schemaVersion, success, source, caseCount, passCount, failCount, " +
        "errorCount, scenarios:[{case, decision, status, expected, produced, tree, diagnostics, " +
        "conceptTruth:[{name, libraryName, satisfied}]}], errors }. `conceptTruth` is the case's per-concept " +
        "answer projection over the closure (including off-path concepts); an absent row supplies no authoritative Boolean value. It can reflect unknown or failed/unsupported probing, not necessarily a question that needs an answer. " +
        "This is a CRE preview; verify emitted behavior independently with native $apply.",
      inputSchema: {
        path: z
          .string()
          .min(1)
          .describe("Absolute path to a .cel file. Imports walk to nearest package.json."),
        case: z
          .string()
          .optional()
          .describe("Optional: render only the named case (default: all cases)."),
      },
    },
    (args) => runRenderScenario(args as { path: string; case?: string }),
  );

  server.registerTool(
    "authoring_kit",
    {
      title: "CRL authoring kit",
      description: "One kit for all CRL authoring. Start with overview (default): introduction and complete index. " +
        "Use search with query to find task/syntax aliases, entry with a stable id for complete guidance and prerequisites, " +
        "or full for the complete export. JSON is the default; its responses identify view, completeness and fullContentHash. " +
        "Only full includes the canonical contentHash. For the complete Markdown document, use {view:\"full\",format:\"markdown\"}; " +
        "it returns raw Markdown text with canonical contentHash and audit metadata, identical to the downloadable .md. Read applicability and verification limits. " +
        "stage/useCase kit selectors have been removed; authorization guidance is included without a selector. " +
        "emit_results retains its separate runtime useCase setting.",
      inputSchema: z.object({
        view: z.enum(["overview", "search", "entry", "full"]).optional(),
        format: z.enum(["json", "markdown"]).optional(),
        query: z.string().optional(),
        id: z.string().optional(),
      }).passthrough(),
    },
    (args) => runAuthoringKit(args),
  );

  server.registerTool(
    "validate_provenance",
    {
      title: "Validate a provenance artifact (§9)",
      description:
        "Run the §9 provenance validators on a policy's provenance artifact: resolve the .cel's CRL closure, build the " +
        "AST index, derive two-sense coverage, and check referential integrity, content-hash drift, source-acknowledgement, " +
        "linkRequirement (Missed₁), drivesDetermination ancestry, authored-item discipline, §9.1 MN-keyword, §9.2 structural " +
        "mis-tag, and over-reach. A CEL ref to a case lacking an explicit (frozen) `- id is` → provenance-references-unfrozen-case " +
        "(§7). This is the FINAL/strict gate on a COMPLETED artifact — over the in-progress check, use validate_provenance_worklist " +
        "(it re-grades the attribution backlog to remaining-work). FINAL mode ALSO surfaces judge-lens WAIVERS — every escape hatch " +
        "that suppresses a finding (authored over-reach support, ignored span, legal intentional-unlink, non-decision dispositionClass) — " +
        "as uniform manual-review findings (kinds waiver-*) for a Judge to adjudicate; see the authoring_kit `judgeLens` rubric for the " +
        "earned-ness weighting. FINAL mode ALSO runs the cockpit-correspondence gate (kind cockpit-correspondence, integrity/error): per CEL " +
        "case it asserts the cockpit's lit decision-row set (the REAL crlRevealMaps resolution) equals the case's run path — green now " +
        "GUARANTEES the cockpit lights exactly each case's path, not just referential integrity (a case that cannot be compared is reported " +
        "as an explicit unchecked finding, never silently skipped). Pass three ABSOLUTE paths. Returns { policyId, policyVersion, " +
        "diagnostics[], findings:[{kind, severity (error|manual-review|warning), class (attribution|integrity), message, itemId?, " +
        "cluster?, ref?, range?, scrutiny? (routine|scrutinize, on waiver-* only)}], errorCount, manualReviewCount, warningCount, worklistCount, " +
        "waiverCount, waiverScrutinizeCount, pass }. pass=true ⇔ zero error-severity findings (waivers are manual-review — they do NOT fail the " +
        "gate). Scrutiny labels prioritize review; every waiver still needs source-fidelity adjudication. A zero scrutinize-count does not certify that routine waivers are earned.",
      inputSchema: {
        artifact: z.string().min(1).describe("Absolute path to the provenance artifact JSON."),
        cel: z
          .string()
          .min(1)
          .describe("Absolute path to the policy .cel (imports walk to nearest package.json)."),
        anchor: z.string().min(1).describe("Absolute path to the canonical anchor-source .txt."),
      },
    },
    (args) => runValidateProvenance(args as { artifact: string; cel: string; anchor: string }),
  );

  server.registerTool(
    "validate_provenance_worklist",
    {
      title: "Validate a provenance artifact — IN-PROGRESS (worklist mode)",
      description:
        "The IN-PROGRESS / authoring counterpart to validate_provenance. Runs the SAME §9 validators, but in worklist " +
        "mode: attribution-class findings (the COVERAGE backlog — over-reach, uncovered-span, missed-decision) are " +
        're-graded from error to "warning" and reported as REMAINING WORK, not failures — so a fresh, half-attributed ' +
        "scaffold does not read as a wall of red. Integrity issues (drift, mistag, mn-keyword, malformed, referential, " +
        "etc.) retain their native severity: errors fail; manual-review and warning findings remain visible review obligations. Use this WHILE authoring; use " +
        "validate_provenance for the final/strict gate on a completed artifact. Pass three ABSOLUTE paths. Returns the " +
        "same envelope as validate_provenance plus `worklistCount` (the attribution-backlog tally) and a `remaining` " +
        "note. pass=true ⇔ zero error-severity findings (so a fresh scaffold's attribution backlog passes).",
      inputSchema: {
        artifact: z.string().min(1).describe("Absolute path to the provenance artifact JSON."),
        cel: z
          .string()
          .min(1)
          .describe("Absolute path to the policy .cel (imports walk to nearest package.json)."),
        anchor: z.string().min(1).describe("Absolute path to the canonical anchor-source .txt."),
      },
    },
    (args) =>
      runValidateProvenance(args as { artifact: string; cel: string; anchor: string }, "worklist"),
  );

  server.registerTool(
    "generate_provenance",
    {
      title: "Generate a provenance scaffold (Model A)",
      description:
        "Generate the structurally-derivable MAJORITY of a provenance artifact for a policy from its .cel + its " +
        "canonical anchor-source .txt, leaving the KE only the source-attribution work. Resolves the .cel's CRL " +
        "closure, builds one cluster per covered decision with provisional refs (nodeKind/ownership straight from the " +
        "§5-authoritative index, so they pass V1/V2), and emits NO items — the source-attribution layer is the KE's. " +
        "The anchor .txt is treated as ALREADY canonical: we hash its bytes (sha256) for anchorSource.textHash; we do " +
        "NOT re-canonicalize a .docx here. Pass `existingArtifact` to MERGE the fresh scaffold onto a prior artifact " +
        "(mergeScaffold — preserves the KE's items + linked refs, surfaces every broken link as a merge diagnostic). " +
        "The anchor .txt is treated as ALREADY canonical: we hash its bytes (sha256) for anchorSource.textHash; we do " +
        "NOT re-canonicalize a .docx here. Returns a SUMMARY envelope by default to keep tool output small: " +
        "{ success, policyId, policyVersion, clusterCount, diagnosticCountsByKind, mergeDiagnosticCountsByKind? (only " +
        "when merging), merged, advisories? }. #250: because this tool returns the artifact INLINE (it writes no file), " +
        "`anchorSource.derivedFrom` is made carrier-relative to the anchor's directory (or, when merging, the existing " +
        "artifact's directory) — the `advisories` array (present only when non-empty) says so, and also carries other " +
        "non-blocking producer advisories (e.g. the anchor resolves outside the carrying checkout); if you persist the " +
        "returned artifact anywhere else, run normalize_provenance (CLI crl-normalize-provenance) on save so derivedFrom stays resolvable, then re-validate. " +
        "The `diagnostics`/`mergeDiagnostics` COUNTS describe the FRESH-scaffold worklist " +
        "(the attribution + over-reach BASELINE); when `merged` is true they are the PRE-MERGE baseline, NOT the " +
        "merged artifact's residual. While ATTRIBUTING the scaffold, run `validate_provenance_worklist` on the output " +
        "(the in-progress check — the attribution backlog reads as remaining work, not errors); run the strict " +
        "`validate_provenance` for the FINAL gate on the completed artifact. Pass " +
        "`includeArtifact: true` to also receive the full `artifact` (use the `crl-generate-provenance` CLI's --out for " +
        "the full body in scripts). Bad/missing/unreadable/oversized paths or an unresolved `covers` target → a tool " +
        "error. NOTE: generate succeeding does NOT mean the artifact is complete — the diagnostics ARE the KE's worklist. " +
        '`clusterBy` (default "decision") selects the clustering strategy: "decision" emits one cluster per covered ' +
        "decision (the per-case CEL pass attaches frozen cases to each). #175: the default mode is now CHAIN-AWARE — a " +
        "case whose branch result `D is X` fires X in a SUB-decision D delegates to (`use decision`) is attached to that " +
        "SUB's cluster + arm via the run path, instead of orphaning the sub-clusters; a NON-chained case is unchanged. A " +
        "chained case that can't be clustered defers with a diagnostic (never a guessed attach): `ambiguous-cel-branch` " +
        "(X fired in ≥2 distinct subs), or `cel-result-run-mismatch` (the run produced no X, or the chained case's run " +
        'path is unavailable/ungroundable), or `unfrozen-case`. "disposition-path" instead renders the CEL and ' +
        "emits one cluster per distinct RUN PATH (decision-node refs ONLY) + one policy-owned-leaf coverage cluster — a " +
        "scaffold whose grounded, frozen, uniquely identified and successfully rendered cases can satisfy the correspondence check before source attribution. Check generation diagnostics and FINAL validation; success alone does not clear the gate. An actual evaluated unknown condition can ground an Awaiting input path even with no produced action. An expected pause alone is not evidence: execution errors, unresolved entered decisions and ungroundable paths remain unchecked. A same-lib inlined `use decision` chain RESOLVES (the run path is " +
        "decomposed into each sub's standalone rows — #175); a case that can't be path-clustered (unfrozen, name-collision, " +
        "no/unresolved decision, neither a produced action nor an actual grounded pause, a run error, or an unresolved/ungroundable path, including across libraries) is surfaced " +
        "as a deferred-disposition-path diagnostic, never silently dropped. Changing clusterBy is a STRUCTURAL mode switch, " +
        "not a safe `existingArtifact` regen (a cross-mode merge orphans the prior mode's clusters).",
      inputSchema: {
        cel: z
          .string()
          .min(1)
          .describe("Absolute path to the policy .cel (imports walk to nearest package.json)."),
        anchor: z
          .string()
          .min(1)
          .describe(
            "Absolute path to the canonical anchor-source .txt (already canonicalized; its bytes are hashed).",
          ),
        policyVersion: z
          .string()
          .optional()
          .describe('Policy version stamped into the artifact (default "1").'),
        existingArtifact: z
          .string()
          .optional()
          .describe(
            "Absolute path to an existing provenance artifact JSON to MERGE the fresh scaffold onto (mergeScaffold). Omit to emit a fresh scaffold.",
          ),
        includeArtifact: z
          .boolean()
          .optional()
          .describe(
            "Include the full `artifact` JSON in the result. Default false (summary only — use the CLI's --out for the full body).",
          ),
        clusterBy: z
          .enum(["decision", "disposition-path"])
          .optional()
          .describe(
            'Clustering strategy. Default "decision" (one cluster per covered decision). "disposition-path" emits one cluster per distinct run path (decision-node refs only) + a policy-owned-leaf coverage cluster — correspondence-correct by construction. Changing it is a structural mode switch, not a safe regen.',
          ),
      },
    },
    (args) =>
      runGenerateProvenance(
        args as {
          cel: string;
          anchor: string;
          policyVersion?: string;
          existingArtifact?: string;
          includeArtifact?: boolean;
          clusterBy?: "decision" | "disposition-path";
        },
      ),
  );

  server.registerTool(
    "canonicalize_source",
    {
      title: "Canonicalize a refined-source .docx into the anchor .txt + sidecar",
      description:
        "Render a refined-source `.docx` into the CANONICAL anchor-source `.txt` plus a `<name>.anchormeta.json` " +
        "sidecar — the byte-stable anchor that a provenance artifact's offsets cite into. This is the FIRST step of the " +
        "provenance flow: `canonicalize_source` (make the anchor) → `generate_provenance` (scaffold clusters against " +
        "the anchor's bytes) → attribute items → `validate_provenance`. It is the MCP equivalent of the " +
        "`crl-canonicalize-source` CLI bin, so an MCP-only KE (no CLI) can now produce the anchor those provenance " +
        "offsets require. Because a `.docx` is BINARY it can't be passed inline — pass `in` (an absolute path to the " +
        "`.docx`); the tool WRITES two files and returns a summary. `out` (optional) sets the `.txt` path (default: the " +
        "input path with its extension replaced by `.txt`); the sidecar is always written beside the `.txt` as " +
        "`<name>.anchormeta.json`. The sidecar carries `textHash` (sha256 over the UTF-8 text — what " +
        "`generate_provenance` re-hashes for `anchorSource.textHash`), `offsetUnit` (`utf8-byte`), `derivedFromHash`, " +
        "and canonicalization `warnings`. Returns { success, textPath, metaPath, textHash, offsetUnit, byteLength, " +
        "warnings, advisories? }. WARNINGS ARE NON-FATAL — gate on the returned `warnings` array (they are also persisted in the " +
        "sidecar), not on success alone; a hard/fail-closed canonicalization returns { success:false, error, warnings } " +
        "and writes nothing. `advisories` (if present) are non-blocking (e.g. the `.docx` resolves outside the carrying " +
        "checkout, so `derivedFrom` won't resolve in a clone lacking it). A missing/unreadable/oversized/directory `in` " +
        "path is a tool error. ⚠ Offsets + `textHash` " +
        "are comparable only within one canonicalization-rule version — regenerate the anchor if the source changes.",
      inputSchema: {
        in: z
          .string()
          .min(1)
          .describe("Absolute path to the refined-source `.docx` to canonicalize."),
        out: z
          .string()
          .optional()
          .describe(
            "Absolute path for the canonical `.txt` (default: the input path with its extension replaced by `.txt`). The `<name>.anchormeta.json` sidecar is written beside it.",
          ),
      },
    },
    (args) => runCanonicalizeSource(args as { in: string; out?: string }),
  );

  server.registerTool(
    "normalize_provenance",
    {
      title: "Normalize a legacy provenance carrier into the #250 convention",
      description:
        "Repair a legacy provenance carrier so it satisfies the #250 gate: rewrite `derivedFrom` to CARRIER-RELATIVE + " +
        'POSIX, bump the artifact to `schemaVersion:"1.1"`, and stamp the `derivedFromContract` marker. This is the ' +
        "sanctioned migration tool that makes the (delivery-H) hard gate SAFE — a corpus repairs itself instead of " +
        "hard-failing with no recourse. Pass EXACTLY ONE of `artifact` (the provenance JSON; its `<name>.anchormeta.json` " +
        "sidecar is auto-discovered beside the anchor and normalized too) OR `sidecar` (a standalone `.anchormeta.json`, " +
        "whose own `derivedFrom` is in gate scope). `anchor` (optional) overrides the anchor `.txt` used for a closed-form " +
        "`anchor-self` repair (default: `anchorSource.path` beside the artifact). `searchRoot` (optional) enables candidate " +
        "DISCOVERY for a DEAD upstream-source path (one that resolves NOWHERE): one bounded, single-threaded scan of that " +
        "directory relocates the source by hashing candidates against `derivedFromHash`, then rewrites it carrier-relative " +
        "(without it, a dead upstream path stays worklisted). `dryRun:true` computes the plan + " +
        "readiness WITHOUT writing. Every rewrite is VERIFIED against the oracle already in the data (`derivedFromHash`): a " +
        "record is rewritten only when its source hashes correctly, and each written carrier is RE-VALIDATED after write. " +
        "Records that cannot be repaired — a dead upstream path with no `searchRoot` (or one whose scan finds nothing / is " +
        "ambiguous / exhausts its budget), a real hash-mismatch, or a self-inconsistent marker — are WORKLISTED (left " +
        "byte-untouched), never guessed. Returns { success:true, fullyNormalized, dryRun, carriers[], worklist[] (structured " +
        "reason codes: no-oracle | hash-mismatch | dead-path-needs-discovery | anchor-not-found | marker-tell-disagreement | " +
        "sidecar-hash-equals-text | no-carrier-relative | ambiguous | budget-exhausted), advisories? }. `fullyNormalized:" +
        "false` ⇔ the worklist is non-empty (normalization is incomplete; records remain worklisted — re-validate to clear the gate). A bad-args / unloadable-carrier / " +
        "write / post-write-revalidation failure is a tool error.",
      inputSchema: {
        artifact: z
          .string()
          .optional()
          .describe(
            "Absolute path to the provenance artifact JSON to normalize (its sidecar is auto-discovered).",
          ),
        sidecar: z
          .string()
          .optional()
          .describe(
            "Absolute path to a standalone `<name>.anchormeta.json` sidecar to normalize (mutually exclusive with `artifact`).",
          ),
        anchor: z
          .string()
          .optional()
          .describe(
            "Absolute path to the anchor `.txt` for a closed-form anchor-self repair (default: `anchorSource.path` beside the artifact).",
          ),
        searchRoot: z
          .string()
          .optional()
          .describe(
            "Absolute path to a directory to scan for a DEAD upstream-source path, relocating the source by hash (E2). Required to attempt discovery; without it a dead upstream path stays worklisted.",
          ),
        dryRun: z
          .boolean()
          .optional()
          .describe("Plan + report readiness without writing (default false)."),
      },
    },
    (args) =>
      runNormalizeProvenance(
        args as {
          artifact?: string;
          sidecar?: string;
          anchor?: string;
          searchRoot?: string;
          dryRun?: boolean;
        },
      ),
  );

  server.registerTool(
    "create_flag",
    {
      title: "Create a review flag (#205 crl-refactors)",
      description:
        "Author a REVIEW FLAG as a store record under the policy's `medical-validation/flags/` (#212). WRITES a `<id>.json` file directly " +
        "(the flag store is machine-managed sidecar metadata, not `.crl` source). Pass `path` — the target `.crl` file in the " +
        "policy (used to VALIDATE the target exists AND to locate the store via the enclosing `src/`); inline `code` is NOT " +
        "supported (a store can't be located without a filesystem path). Plus the target + flag: `kind` is concept|decision|" +
        "library; `name` is that node's name (for library, the library name). `tag` must be a registered flag tag (aliases " +
        "canonicalized); `title` is the preferred short title, with legacy `gist` accepted. If both are supplied their trimmed values must match. `question` holds the succinct reviewer question; `sourceReference` and `sourceQuote` hold actual source citations. `description` holds supporting interpretation, alternatives and consequences; legacy descriptions remain readable. Description is plain text: outer whitespace trimmed, blank omitted; newlines, semicolons and backticks allowed. Use top-level `description`, never `fields.description`. Optional issue links use `fields.ref`. `fields` supplies " +
        "extra `; key value` fields — any registry-REQUIRED field (e.g. `@fidelity-defect` needs `direction`) is enforced and " +
        "enum fields are checked. To anchor the flag to a SPECIFIC decision node, pass its occurrence key as `fields.key` " +
        "(`<nodeId>~<signature>`) — it is NOT validated for placement, so a stale/wrong key just orphans to the policy. " +
        "`status` defaults to `open`. Returns { success:true, flag } on success — `flag` is the written MvFlag record (its " +
        "`id` selects it for set_flag_status; NOTE the shape: `tag`, `anchor.scope`, `status`, `fields` — there is NO `source`). " +
        "IDEMPOTENT while OPEN: structured question/source fields contribute to generated keys. A stored-key content mismatch or structured upgrade of an open legacy concern returns content-conflict with the existing id and full stored flag record, without overwrite/duplication. Description is excluded from retry identity; rewording it returns the existing record without overwriting detail. A retry with the same anchor, tag, gist and fields returns the existing open record ({ success:true, flag, " +
        "deduped:true }) rather than duplicating (a previously-RESOLVED same-content flag does NOT suppress a new open one). " +
        "On a domain failure: { success:false, reason, message } (reason: unknown-tag | missing-field | invalid-value | " +
        "decl-not-found | parse-failed | store-warning | content-conflict). Bad tool args (missing fields, or `code`/no `path`, or a path outside " +
        "a policy) come back as a tool error.",
      inputSchema: {
        ...inputSchema,
        kind: z.enum(["concept", "decision", "library"]).describe("The kind of object the flag goes on."),
        name: z.string().min(1).describe("The concept/decision name — or, for kind=library, the library name."),
        library: z.string().optional().describe("The declaring library name (optional; a .crl declares exactly one). Ignored for kind=library."),
        tag: z.string().min(1).describe("The flag tag id (e.g. `validation-concern`, `fidelity-defect`); aliases are canonicalized."),
        title: z.string().min(1).optional().describe("Short human-readable flag title. Supply title or legacy gist; at least one is required, and both must agree if supplied. Put the full explanation in description. Stored in the existing gist field."),
        gist: z.string().min(1).optional().describe("Compatibility alias for title. Supply title or gist; if both are supplied their trimmed values must match."),
        description: z.string().optional().describe("Plain-text Description shown in MV; outer whitespace is trimmed, internal formatting preserved. Not fields.description."),
        question: z.string().optional().describe("Succinct question for the reviewer, displayed separately from supporting description."),
        sourceReference: z.string().optional().describe("Actual source document/section/page reference, displayed immediately below the question."),
        sourceQuote: z.string().optional().describe("Verbatim source quotation, as plain text. Disclose unavailable source in description; never invent a quotation."),
        fields: z.record(z.string(), z.string()).optional().describe("Extra `; key value` fields (e.g. { direction: 'over-reach', ref: '#203' }). Required fields for the tag are enforced."),
        status: z.enum(["open", "resolved"]).optional().describe("The `; status` (default `open`)."),
      },
    },
    (args) => runCreateFlag(args as CreateFlagArgs),
  );

  server.registerTool(
    "set_flag_status",
    {
      title: "Set a review flag's status (#205 crl-refactors)",
      description:
        "Change ONE review flag store record located by a selector. MV flags use open (Pending fix), fixed, then approved; " +
        "resolved is an alias for approval and requires Fixed first. KE flags retain open/resolved. Q/A edit flags require their dedicated UI. The counterpart to " +
        "create_flag. Pass `path` (the target `.crl` — locates the `medical-validation/flags/` store; inline `code` is NOT supported), the " +
        "selector, and `status` (the NEXT status). Selector: `scope` (concept|decision|library) + `name` + `tag` " +
        "(canonicalized) identify the flag when there is one such flag; pass `key` (a decision-occurrence key or the record's " +
        "dedup key) to disambiguate, and `library` to require a specific library. NOTE the store is POLICY-WIDE (all libraries), " +
        "so `library` is often needed when the same concept/tag appears in more than one library. WRITES the record " +
        "(status+editedAt merged onto the current on-disk record). Returns { success:true, changed, flag } — `changed:false` " +
        "means it was already at that status (no write; a sweeper skips). On failure: { success:false, reason, message, " +
        "candidates? } (reason: not-found | ambiguous | store-warning); `ambiguous` returns `candidates` (id/status/key/gist/" +
        "anchor) so the caller can pass a distinguishing `key`. A pre-#212 `.crl`-embedded flag is NOT addressable (migrate " +
        "it first). Bad tool args come back as a tool error.",
      inputSchema: {
        ...inputSchema,
        scope: z.enum(["concept", "decision", "library"]).describe("The scope the flag is on."),
        name: z.string().min(1).describe("The concept/decision name — or, for scope=library, the library name."),
        library: z.string().optional().describe("Require this declaring library (optional)."),
        tag: z.string().min(1).describe("The flag tag id (canonicalized)."),
        key: z.string().optional().describe("A decision-occurrence key or the record's dedup key, to disambiguate two same-tag flags on one node."),
        id: z.string().optional().describe("The flag record's `id` (from a create result or an `ambiguous` candidate) — uniquely selects it."),
        status: z.enum(["open", "fixed", "approved", "resolved"]).describe("MV: Pending (open), Fixed, then Approved. KE: open or resolved."),
      },
    },
    (args) => runSetFlagStatus(args as SetFlagStatusArgs),
  );

  return server;
}

type CreateFlagArgs = ToolArgs & { kind: CreateFlagTarget["kind"]; name: string; library?: string; tag: string; title?: string; gist?: string; description?: string; question?: string; sourceReference?: string; sourceQuote?: string; fields?: Record<string, string>; status?: FlagStatus };
type SetFlagStatusArgs = ToolArgs & { scope: MvFlagScope; name: string; library?: string; tag: string; key?: string; id?: string; status: FlagStatus };

type ToolResponse = { content: Array<{ type: "text"; text: string }>; isError?: boolean };

/** ok→success envelope: the write tools return `{ success, ...rest }` to match the read tools' `{ success, … }` shape. */
function writeResult(r: { ok: boolean } & Record<string, unknown>): ToolResponse {
  const { ok, ...rest } = r;
  return { content: [{ type: "text" as const, text: JSON.stringify({ success: ok, ...rest }) }] };
}
const toolError = (e: unknown): ToolResponse => ({ content: [{ type: "text" as const, text: e instanceof ToolInputError ? e.message : `Unexpected error: ${(e as Error).message}` }], isError: true });

/** The unified selector key a caller passes (and candidates report): a decision-occurrence anchor's `occurrenceKey`, else the
 *  re-add-guard `dedupKey`. They're mutually exclusive on a record (legacyToMvFlag), so `??` picks the right one. */
const selectorKey = (f: MvFlag): string | undefined => f.anchor.occurrenceKey ?? f.dedupKey;

/** #230 — refuse a flag WRITE while records remain at the OLD `.crl/flags/` location: creating/flipping in the new store while
 *  old records sit hidden would split-brain a half-migrated policy (and the cockpit is already blocking mvComplete on them). A
 *  domain result (not a tool error) — the fix is the user's: migrate + delete the old dir. `undefined` when the store is clean. */
function legacyStoreRefusal(celPath: string): ToolResponse | undefined {
  const legacy = hasLegacyFlagStore(celPath);
  if (!legacy.present) return undefined;
  return writeResult({
    ok: false,
    reason: "legacy-flag-store-present",
    message: legacy.warning
      ? "an unreadable legacy flag store remains at the old `.crl/flags/` location — migrate it to `medical-validation/flags/` and delete the old dir before authoring flags (CRL#230)"
      : `${legacy.count} legacy flag record(s) remain at the old \`.crl/flags/\` store — migrate them to \`medical-validation/flags/\` and delete the old dir before authoring flags (CRL#230)`,
  });
}

/** #212 step 2 — `create_flag` WRITES a `medical-validation/flags/<id>.json` store record. Validate+build via the shared seam (against the
 *  `.crl` at `path`), then dedup-check the store (an agent RETRY after a dropped response returns the existing record, not a
 *  duplicate) and `saveFlag`. Bad args / a path outside a policy → isError; a domain failure (bad tag/field/target, or an
 *  un-migrated #230 legacy store) → `{success:false, reason, …}`; an IO/store-write failure → isError. */
function runCreateFlag(args: CreateFlagArgs): ToolResponse {
  let src: { text: string; storeDir: string; path: string };
  try {
    src = resolvePathSource(args);
  } catch (e) {
    return toolError(e);
  }
  const refusal = legacyStoreRefusal(src.path);
  if (refusal) return refusal; // #230: don't add to the new store while old records sit hidden at `.crl/flags/`
  try {
    const built = validateAndBuildMvFlagDraft(src.text, { kind: args.kind, name: args.name, library: args.library }, { tag: args.tag, title: args.title, gist: args.gist, description: args.description, question: args.question, sourceReference: args.sourceReference, sourceQuote: args.sourceQuote, fields: args.fields, status: args.status });
    if (!built.ok) return writeResult(built); // domain validation failure — no file written
    const loaded = loadFlags(src.storeDir);
    if (loaded.warning) return writeResult({ ok: false, reason: "store-warning", message: loaded.warning }); // don't write into a partially-unreadable store
    const retry = flagCreationRetry(loaded.flags, built.flag);
    if (retry.state === "conflict") return writeResult({ ok: false, reason: "content-conflict", id: retry.flag.id, flag: retry.flag, message: retry.message });
    if (retry.state === "deduped") return writeResult({ ok: true, flag: retry.flag, deduped: true });
    saveFlag(src.storeDir, built.flag);
    return writeResult({ ok: true, flag: built.flag });
  } catch (e) {
    return toolError(e);
  }
}

/** #212 step 2 — `set_flag_status` flips a store record's status. Loads the WHOLE policy store (store is policy-wide, unlike the
 *  old per-`.crl` selector), matches by the selector, and saves the freshly-loaded record with only status+editedAt merged (no
 *  stale-snapshot overwrite). 0 → not-found; >1 → ambiguous + candidates (pass `key` to disambiguate); already-at-status →
 *  changed:false. Store-only: a pre-#212 `.crl`-embedded flag is NOT addressable here (all content is migrated). */
function runSetFlagStatus(args: SetFlagStatusArgs): ToolResponse {
  let resolved: { path: string; storeDir: string };
  try {
    resolved = resolveStoreDir(args); // status flip needs only the location — no `.crl` read/size-cap
  } catch (e) {
    return toolError(e);
  }
  const refusal = legacyStoreRefusal(resolved.path);
  if (refusal) return refusal; // #230: refuse a flip while old records sit hidden at `.crl/flags/`
  const storeDir = resolved.storeDir;
  try {
    const loaded = loadFlags(storeDir);
    if (loaded.warning) return writeResult({ ok: false, reason: "store-warning", message: loaded.warning });
    const canon = canonicalFlagTag(args.tag) ?? args.tag; // match on the CANONICAL tag (the store holds canonical; the selector may be an alias)
    const matches = loaded.flags.filter(
      (f) =>
        f.anchor.scope === args.scope &&
        f.anchor.name === args.name &&
        f.tag === canon &&
        (args.library === undefined || f.anchor.library === args.library) &&
        (args.key === undefined || selectorKey(f) === args.key) &&
        (args.id === undefined || f.id === args.id), // `id` (from an `ambiguous` candidate) uniquely disambiguates
    );
    if (matches.length === 0) return writeResult({ ok: false, reason: "not-found", message: `no ${args.scope} flag @${canon} on "${args.name}"${args.library ? ` in "${args.library}"` : ""}${args.key ? ` with key "${args.key}"` : ""}${args.id ? ` (id ${args.id})` : ""} in the store` });
    if (matches.length > 1) {
      return writeResult({
        ok: false,
        reason: "ambiguous",
        message: `${matches.length} flags match — pass \`id\` (or \`key\`/\`library\`) to disambiguate`,
        candidates: matches.map((f) => ({ id: f.id, status: f.status, key: selectorKey(f), gist: f.gist, anchor: f.anchor })),
      });
    }
    const matched = matches[0];
    // REFACTOR:grounded (MV/KE workflow): specialized request state belongs to the Q/A UI.
    if (matched.tag === "question-edit" || matched.tag === "answer-crud")
      return writeResult({ ok: false, reason: "invalid-value", message: "Use the Question and Answer UI to change this edit flag." });
    if (matched.status === args.status || matched.category === "validation" &&
      (matched.status === "approved" || matched.status === "resolved") && (args.status === "approved" || args.status === "resolved"))
      return writeResult({ ok: true, changed: false, flag: matched });
    // Re-read by id right before save: merge status+editedAt onto the CURRENT on-disk record (don't clobber a concurrent edit
    // to gist/fields/anchor, and don't resurrect a record deleted between the load and the save — return not-found).
    const current = loadFlags(storeDir).flags.find((f) => f.id === matched.id);
    if (!current) return writeResult({ ok: false, reason: "not-found", message: "the flag was removed before the update could be applied — reload and retry" });
    if (current.category === "extraction" && args.status !== "open" && args.status !== "resolved")
      return writeResult({ ok: false, reason: "invalid-value", message: "KE flags use open or resolved." });
    let updated: MvFlag;
    try { updated = current.category === "validation" ? transitionMvFlag(current, args.status) : { ...current, status: args.status, editedAt: new Date().toISOString() }; }
    catch (error) { return writeResult({ ok: false, reason: "invalid-value", message: error instanceof Error ? error.message : String(error) }); }
    if (updated === current) return writeResult({ ok: true, changed: false, flag: current });
    saveFlag(storeDir, updated);
    return writeResult({ ok: true, changed: true, flag: updated });
  } catch (e) {
    return toolError(e);
  }
}

/** Tally diagnostics by `kind` into a plain record (sorted-insertion is irrelevant for an object; JSON readers don't rely on key order). */
function countsByKind(diags: ReadonlyArray<{ kind: string }>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const d of diags) out[d.kind] = (out[d.kind] ?? 0) + 1;
  return out;
}

/**
 * `canonicalize_source` — render a refined-source `.docx` into the canonical anchor-source `.txt` +
 * a `<name>.anchormeta.json` sidecar, the SAME artifact the `crl-canonicalize-source` CLI produces.
 * This is the anchor that `generate_provenance`'s offsets cite into — an MCP-only KE previously had
 * no way to make it (the capability lived only in the CLI bin). WRITES the two files (a `.docx` is
 * binary → it can't be passed inline), then returns a summary. `out` defaults to the input path with
 * its extension replaced by `.txt`; the sidecar sits beside it as `<name>.anchormeta.json`.
 */
function runCanonicalizeSource(args: { in: string; out?: string }): {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
} {
  const inPath = args.in;
  // The `.docx` is BINARY — read it as a Buffer (not utf8), with the shared dir/size guards.
  let input: Buffer;
  try {
    const st = statSync(inPath);
    if (!st.isFile())
      return { content: [{ type: "text", text: `in path "${inPath}" is not a file.` }], isError: true };
    if (st.size > MAX_INPUT_BYTES)
      return {
        content: [{ type: "text", text: `in file too large: ${st.size} bytes > ${MAX_INPUT_BYTES}.` }],
        isError: true,
      };
    input = readFileSync(inPath);
  } catch (e) {
    return {
      content: [{ type: "text", text: `in path "${inPath}" not readable: ${(e as Error).message}` }],
      isError: true,
    };
  }

  // Path derivation, carrier-relative derivedFrom (#250 A), the `upstream-source` marker, and the two writes all live
  // in the shared `canonicalizeSourceToFiles` (the CLI bin runs the identical logic).
  const result = canonicalizeSourceToFiles(input, inPath, args.out);
  if (!result.ok) {
    // A fail-closed canonicalization is a DOMAIN result (mirrors validate_* returning success:false), not a tool
    // error — nothing is written, so surface the structured error + any warnings. A paths/carrier/write failure IS
    // operational (bad output location / cross-drive / fs error) → an isError envelope.
    if (result.stage === "canonicalize") {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                success: false,
                error: result.error,
                warnings: result.warnings,
              },
              null,
              2,
            ),
          },
        ],
      };
    }
    return {
      content: [
        {
          type: "text",
          text: `canonicalize_source failed [${result.stage}]: ${result.message}`,
        },
      ],
      isError: true,
    };
  }
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            success: true,
            textPath: result.txtPath,
            metaPath: result.metaPath,
            textHash: result.textHash,
            offsetUnit: result.offsetUnit,
            byteLength: result.byteLength,
            warnings: result.warnings,
            ...(result.advisories ? { advisories: result.advisories } : {}),
          },
          null,
          2,
        ),
      },
    ],
  };
}

/**
 * `normalize_provenance` — the #250 provenance NORMALIZER (Todo E1 closed-form core), the MCP equivalent of the
 * `crl-normalize-provenance` CLI bin. Rewrites ONE legacy carrier (an artifact + its discovered sidecar, OR a standalone
 * sidecar) into the carrier-relative + POSIX + marked convention, verifying every rewrite against the recorded oracle and
 * re-validating each written carrier. Unrepairable records are worklisted, never guessed. A domain outcome (including a
 * non-empty worklist) is `success:true` with `fullyNormalized:false`; an operational failure is a tool error.
 */
function runNormalizeProvenance(args: {
  artifact?: string;
  sidecar?: string;
  anchor?: string;
  searchRoot?: string;
  dryRun?: boolean;
}): { content: Array<{ type: "text"; text: string }>; isError?: boolean } {
  // Validate the single named carrier is a readable file within the size cap (mirrors the other file-reading tools). The
  // auto-discovered sidecar is size-capped inside the shared impl (readCarrierJson / MAX_CARRIER_BYTES); the hashed upstream
  // SOURCE is a corpus document read in full for hashing (bounded by the trusted corpus per disc-375 P1, not capped).
  const named: Array<[string, string]> = [];
  if (args.artifact) named.push(["artifact", args.artifact]);
  if (args.sidecar) named.push(["sidecar", args.sidecar]);
  if (named.length !== 1) {
    return {
      content: [
        { type: "text", text: "pass exactly one of `artifact` or `sidecar`." },
      ],
      isError: true,
    };
  }
  if (args.sidecar && args.anchor) {
    // --anchor targets a closed-form anchor-self repair (artifact mode); it is meaningless with a standalone sidecar.
    return {
      content: [
        {
          type: "text",
          text: "`anchor` is not valid with `sidecar` (a standalone sidecar is upstream-source).",
        },
      ],
      isError: true,
    };
  }
  for (const [label, p] of named) {
    let stat;
    try {
      stat = statSync(p);
    } catch {
      return {
        content: [{ type: "text", text: `${label} path "${p}" not readable.` }],
        isError: true,
      };
    }
    if (!stat.isFile())
      return {
        content: [
          { type: "text", text: `${label} path "${p}" is not a file.` },
        ],
        isError: true,
      };
    if (stat.size > MAX_INPUT_BYTES)
      return {
        content: [
          {
            type: "text",
            text: `${label} file too large: ${stat.size} bytes > ${MAX_INPUT_BYTES}.`,
          },
        ],
        isError: true,
      };
  }

  const result = normalizeProvenanceFiles({
    ...(args.artifact !== undefined ? { artifactPath: args.artifact } : {}),
    ...(args.sidecar !== undefined ? { sidecarPath: args.sidecar } : {}),
    ...(args.anchor !== undefined ? { anchorPath: args.anchor } : {}),
    ...(args.searchRoot !== undefined ? { searchRoot: args.searchRoot } : {}),
    ...(args.dryRun !== undefined ? { dryRun: args.dryRun } : {}),
  });
  if (!result.ok) {
    // input/load/write/postwrite are all OPERATIONAL — a tool error (nothing safely repaired, or a write went wrong).
    return {
      content: [
        {
          type: "text",
          text: `normalize_provenance failed [${result.stage}]: ${result.message}`,
        },
      ],
      isError: true,
    };
  }
  // A domain result — including a non-empty worklist (fullyNormalized:false) — is success:true (mirrors validate_* / the
  // canonicalize fail-closed envelope): the corpus state is DATA the caller acts on, not a tool malfunction.
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            success: true,
            fullyNormalized: result.fullyNormalized,
            dryRun: result.dryRun,
            carriers: result.carriers,
            worklist: result.worklist,
            ...(result.advisories ? { advisories: result.advisories } : {}),
          },
          null,
          2,
        ),
      },
    ],
  };
}

function runGenerateProvenance(args: {
  cel: string;
  anchor: string;
  policyVersion?: string;
  existingArtifact?: string;
  includeArtifact?: boolean;
  clusterBy?: "decision" | "disposition-path";
}): {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
} {
  // Required cel + anchor must be readable files (each ≤ MAX_INPUT_BYTES); the optional existingArtifact (when given)
  // too. Mirrors runValidateProvenance's file checks + the other file-reading tools' size cap.
  const toCheck: Array<[string, string]> = [
    ["cel", args.cel],
    ["anchor", args.anchor],
  ];
  if (args.existingArtifact) toCheck.push(["existingArtifact", args.existingArtifact]);
  for (const [label, p] of toCheck) {
    let stat;
    try {
      stat = statSync(p);
    } catch {
      return {
        content: [{ type: "text", text: `${label} path "${p}" not readable.` }],
        isError: true,
      };
    }
    if (!stat.isFile()) {
      return {
        content: [{ type: "text", text: `${label} path "${p}" is not a file.` }],
        isError: true,
      };
    }
    if (stat.size > MAX_INPUT_BYTES) {
      return {
        content: [
          {
            type: "text",
            text: `${label} file too large: ${stat.size} bytes > ${MAX_INPUT_BYTES}.`,
          },
        ],
        isError: true,
      };
    }
  }
  try {
    const r = generateProvenanceFiles(args.cel, args.anchor, {
      ...(args.policyVersion !== undefined ? { policyVersion: args.policyVersion } : {}),
      ...(args.existingArtifact !== undefined
        ? { existingArtifactPath: args.existingArtifact }
        : {}),
      ...(args.clusterBy !== undefined ? { clusterBy: args.clusterBy } : {}),
    });
    // SUMMARY by default (matches emit_crl_fhir / emit_cel / render_scenario): counts, not the full artifact. The
    // diagnostic counts are the FRESH-scaffold BASELINE; when merged they are PRE-MERGE — steer to validate_provenance.
    const summary = {
      success: true,
      policyId: r.policyId,
      policyVersion: r.policyVersion,
      clusterCount: r.artifact.clusters.length,
      diagnosticCountsByKind: countsByKind(r.diagnostics),
      ...(r.mergeDiagnostics !== undefined
        ? { mergeDiagnosticCountsByKind: countsByKind(r.mergeDiagnostics) }
        : {}),
      merged: r.merged,
      ...(r.merged
        ? {
            note: "diagnostics are the pre-merge baseline; run validate_provenance_worklist on the output for the in-progress residual (or validate_provenance for the final/strict gate).",
          }
        : {}),
      // #250 A — this tool returns the artifact inline (no file written here), so derivedFrom was made relative to the
      // anchor's directory; the advisory tells the caller to normalize on save if it persists the artifact elsewhere.
      ...(r.advisories?.length ? { advisories: r.advisories } : {}),
      ...(args.includeArtifact ? { artifact: r.artifact } : {}),
    };
    return { content: [{ type: "text", text: JSON.stringify(summary, null, 2) }] };
  } catch (e) {
    return {
      content: [{ type: "text", text: `generate_provenance failed: ${(e as Error).message}` }],
      isError: true,
    };
  }
}

function runValidateProvenance(
  args: { artifact: string; cel: string; anchor: string },
  mode: "worklist" | "final" = "final",
): {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
} {
  for (const [label, p] of [
    ["artifact", args.artifact],
    ["cel", args.cel],
    ["anchor", args.anchor],
  ] as const) {
    let stat;
    try {
      stat = statSync(p);
    } catch {
      return {
        content: [{ type: "text", text: `${label} path "${p}" not readable.` }],
        isError: true,
      };
    }
    if (!stat.isFile()) {
      return {
        content: [{ type: "text", text: `${label} path "${p}" is not a file.` }],
        isError: true,
      };
    }
    if (stat.size > MAX_INPUT_BYTES) {
      return {
        content: [
          {
            type: "text",
            text: `${label} file too large: ${stat.size} bytes > ${MAX_INPUT_BYTES}.`,
          },
        ],
        isError: true,
      };
    }
  }
  try {
    const result = validateProvenanceFiles(args.artifact, args.cel, args.anchor, mode);
    // In worklist mode add a `remaining` note steering the reader: the worklistCount attribution findings are remaining
    // work (graded "warning"), not errors; integrity findings still surface. The base envelope already carries worklistCount.
    const payload =
      mode === "worklist"
        ? {
            ...result,
            remaining:
              `${result.worklistCount} attribution finding(s) remain as warnings (the coverage backlog — ` +
              `remaining work, not errors); integrity findings are still reported at native severity. ` +
              `Use validate_provenance for the final/strict gate.`,
          }
        : result;
    return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
  } catch (e) {
    return {
      content: [
        {
          type: "text",
          text: `${mode === "worklist" ? "validate_provenance_worklist" : "validate_provenance"} failed: ${(e as Error).message}`,
        },
      ],
      isError: true,
    };
  }
}

function runAuthoringKit(args: unknown): {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
} {
  try {
    const kit = queryAuthoringKit(args);
    return { content: [{ type: "text", text: "markdown" in kit ? kit.markdown : JSON.stringify(kit, null, 2) }] };
  } catch (e) {
    return { content: [{ type: "text", text: (e as Error).message }], isError: true };
  }
}

/**
 * `emit_results` — the MCP surface over the SAME pipeline `crl-emit-results` calls.
 *
 * ⚠ IT CALLS `produceResults`; it does not re-orchestrate. Two entry points each running their own
 * emit → bundle → spawn → write sequence is how a helper ends up right and a caller wrong, with the
 * helper's tests passing throughout — the defect shape this whole area has been fixing.
 *
 * ⚠ ENABLEMENT COMES FROM THE SERVER'S ENVIRONMENT, NOT THE WORKSPACE. `CRL_ENABLE_RESULTS` is read
 * from `process.env`, never from workspace settings, so merely opening a repository does not enable it.
 * ⚠ It IS delivered via `.mcp.json`, which a project CAN commit — that file is commit-sensitive and
 * the boundary is a convention, not an enforced one. A workspace can
 * supply arguments; it cannot supply the environment the server was launched with.
 */
async function emitResults(args: {
  celPath: string;
  crlPath: string;
  useCase: string;
  jarPath?: string;
  jarSha256?: string;
  outRoot?: string;
  prune?: boolean;
  retryFailed?: boolean;
  caseTimeoutMs?: number;
  workerLimit?:number;
  evidenceRoot?:string;
  expectedRuntimeContext?:ExpectedRuntimeContext;
  signal?: AbortSignal;
}): Promise<{ content: Array<{ type: "text"; text: string }>; isError?: boolean }> {
  const err = (text: string) => ({ content: [{ type: "text" as const, text }], isError: true });

  for (const [k, v] of [
    ["celPath", args.celPath],
    ["crlPath", args.crlPath],
  ] as const) {
    if (!isAbsolute(v)) return err(`${k} must be an ABSOLUTE path (got "${v}").`);
  }
  // ⚠ `outRoot` IS OPTIONAL BUT MUST STILL BE ABSOLUTE WHEN GIVEN. It is the root this tool WRITES
  // to and now DELETES under, and the server’s working directory is not the user’s workspace — a
  // relative value would resolve somewhere neither of them meant.
  // jarPath is optional now, but an absolute path is still the only kind that means anything here.
  if (args.jarPath !== undefined && !isAbsolute(args.jarPath)) {
    return err(`jarPath must be an ABSOLUTE path (got "${args.jarPath}").`);
  }
  if (args.outRoot !== undefined && !isAbsolute(args.outRoot)) {
    return err(`outRoot must be an ABSOLUTE path (got "${args.outRoot}").`);
  }
  if (!isResultUseCase(args.useCase)) {
    return err(`Unknown useCase "${args.useCase}". Valid: ${RESULT_USE_CASES.join(", ")}.`);
  }

  // ⚠ ENABLEMENT IS AN ENVIRONMENT FLAG, NOT A CLASSPATH. `CRL_ENABLE_RESULTS=1` is read from the
  // SERVER's environment rather than workspace settings on purpose. ⚠ The extension delivers it
  // through `.mcp.json`, which a project can commit, so this is a convention and not a boundary; opt a
  // user into running a JVM.
  //
  // ⚠ IT USED TO BE `CRL_PRODUCER_CLASSPATH`, and that was indefensible — it made a knowledge engineer
  // hand-type `…\out;…\lib\*` after finding a 216 MB jar, hashing it and extracting 131 nested libraries.
  // The driver now ships COMPILED and the engine runs unextracted through Spring Boot's
  // PropertiesLauncher, so there is no classpath for anyone to compose.
  if (process.env.CRL_ENABLE_RESULTS !== "1") {
    return err(
      "Result production is disabled, because it spawns a JVM.\n" +
        "In VS Code: turn on the `crl.enableResults` setting (User scope). The extension writes " +
        "CRL_ENABLE_RESULTS=1 into the `env` of the `crl` server in .mcp.json, which is handed " +
        "directly to this process; then restart your MCP client.\n" +
        "Headless/CI: set CRL_ENABLE_RESULTS=1 in the environment this server is launched from. " +
        "⚠ An exported/`setx` variable is NOT inherited by an editor launched from a pre-existing " +
        "shell or desktop session on any OS, which is why the setting exists.\n" +
        "It is never read from workspace settings; it IS read from .mcp.json, so treat that file as " +
        "commit-sensitive. Opening a repository does not by itself opt a user into " +
        "running a JVM. Medical-validation users read committed results and never need this.",
    );
  }

  // ⚠ THE DEFAULT WAS `dirname(celPath)` WHILE BOTH THE CLI HELP AND THIS TOOL'S OWN SCHEMA SAID
  // "project root". They coincide only when the .cel sits beside package.json; in the documented layout
  // it lives under `src/cel/`, so the default wrote `src/cel/tests/results/fhir/` — which the consumer
  // glob in `results/useCases.ts` (`**/tests/results/fhir/patient/…`) WOULD have matched. Nobody
  // reported it because every caller passes an explicit root: the default was unfired, not harmless.
  const resultsRoot = resolveEmitOutput("results", args.celPath, args.outRoot);
  if (!resultsRoot.ok) return err(resultsRoot.reason);

  const outcome = await produceResults({
    celPath: args.celPath,
    crlPath: args.crlPath,
    useCase: args.useCase,
    outRoot: resultsRoot.root,
    jarPath: args.jarPath,
    jarSha256: args.jarSha256,
    prune: args.prune,
    caseTimeoutMs: args.caseTimeoutMs,
    workerLimit:args.workerLimit,
    evidenceRoot:args.evidenceRoot,
    expectedRuntimeContext:args.expectedRuntimeContext,
    retryFailed: args.retryFailed,
    signal: args.signal,
    crlVersion: CRL_PACKAGE_VERSION,
  });

  if (!outcome.ok) {
    return { content: [{ type: "text" as const, text: JSON.stringify(outcome) }], isError: true };
  }
  return {
    ...(outcome.evidence?.complete===false?{isError:true}:{}),
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            ok: true,
            manifestPath: outcome.manifestPath,
            failed: outcome.failed,
            workerPool:outcome.workerPool,
            ...(outcome.evidence?{evidence:outcome.evidence}:{}),
            notEmitted: outcome.notEmitted,
            // Superseded artifacts this run removed, and unclaimed files it LEFT (types it does
            // not own). A renamed case leaves a complete pair behind that the viewer shows as real.
            pruned: outcome.pruned,
            // ⚠ Why nothing was deleted, when it was not. Silence about a refusal reads as "the tree
            // is clean", which is the failure mode this whole area exists to remove.
            ...(outcome.skippedLinks.length ? { skippedLinks: outcome.skippedLinks } : {}),
            orphaned: outcome.orphaned,
            java: outcome.java,
            // Which 215 MB file ran, and whether we chose it. Never silent.
            engineJar: outcome.engineJar,
            cases: outcome.manifest.cases.map((c) => ({
              caseName: c.caseName,
              state: c.state,
              ...(c.reason ? { reason: c.reason } : {}),
              ...(c.artifacts ? { artifacts: c.artifacts.map((a) => a.path) } : {}),
            })),
          },
          null,
          2,
        ),
      },
    ],
    // ⚠ A failed case is a TOOL-LEVEL error, not a quiet field: a caller that reads only `content`
    // must not take a run with failures for a clean one.
    ...(outcome.failed > 0 ? { isError: true } : {}),
  };
}

function runDecision(args: { path: string; case?: string }): {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
} {
  let stat;
  try {
    stat = statSync(args.path);
  } catch {
    return {
      content: [{ type: "text", text: `Path "${args.path}" not readable.` }],
      isError: true,
    };
  }
  if (!stat.isFile()) {
    return {
      content: [{ type: "text", text: `Path "${args.path}" is not a file.` }],
      isError: true,
    };
  }
  const graph = resolveCelImports(args.path);
  const result = runCel(graph);
  const runs = args.case ? result.runs.filter((r) => r.case === args.case) : result.runs;
  const summary = {
    schemaVersion: result.schemaVersion,
    success: result.success && runs.every((r) => r.status !== "error"),
    caseCount: runs.length,
    passCount: runs.filter((r) => r.status === "pass").length,
    failCount: runs.filter((r) => r.status === "fail").length,
    errorCount: runs.filter((r) => r.status === "error").length,
    runs,
    errors: result.errors,
    importDiagnostics: graph.diagnostics.filter((d) => d.severity === "error"),
  };
  return { content: [{ type: "text", text: JSON.stringify(summary, null, 2) }] };
}

function runRenderScenario(args: { path: string; case?: string }): {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
} {
  let stat;
  try {
    stat = statSync(args.path);
  } catch {
    return {
      content: [{ type: "text", text: `Path "${args.path}" not readable.` }],
      isError: true,
    };
  }
  if (!stat.isFile()) {
    return {
      content: [{ type: "text", text: `Path "${args.path}" is not a file.` }],
      isError: true,
    };
  }
  const graph = resolveCelImports(args.path);
  const vm = renderScenario(graph, args.case ? { case: args.case } : undefined);
  return { content: [{ type: "text", text: JSON.stringify(vm, null, 2) }] };
}

// Optional `out` directory for the write-capable emit tools (`emit_crl`,
// `emit_cel`). Must be absolute when present — the MCP server's CWD is the
// provisioned server copy, NOT the caller's workspace, so a relative path would
// write files somewhere no one can find. Empty/whitespace and relative paths
// are rejected as tool-input errors (isError), distinct from emit success:false.
// Shared absolute-path validation for the write/scan tools. The MCP server's CWD
// is the provisioned server copy, NOT the caller's workspace, so a relative path
// resolves somewhere no one intends. Returns an error string, or null if fine.
// win32 `isAbsolute("/tmp/x")` is true but DRIVE-RELATIVE (resolves against the
// server process's current drive), so require a drive-letter or UNC root there.
function absolutePathProblem(p: unknown, label: string): string | null {
  if (typeof p !== "string" || p.trim().length === 0) {
    return `\`${label}\` must be a non-empty absolute path.`;
  }
  if (!isAbsolute(p)) {
    return (
      `\`${label}\` must be an ABSOLUTE path — the MCP server's working directory is not your ` +
      `workspace, so a relative path resolves to an unexpected location. Got: ${JSON.stringify(p)}.`
    );
  }
  if (process.platform === "win32" && !/^[a-zA-Z]:[\\/]|^[\\/][\\/]/.test(p)) {
    return (
      `\`${label}\` must be a drive-rooted (\`C:\\...\`) or UNC (\`\\\\host\\...\`) absolute path on ` +
      `Windows; a drive-relative path like ${JSON.stringify(p)} resolves against the server's current drive.`
    );
  }
  return null;
}

type OutDirResult = { ok: true; outDir: string } | { ok: false; errorText: string };

/**
 * Resolve where a write-capable emit tool writes.
 *
 * ⭐ `out` IS THE ROOT THE PRODUCES TABLE HANGS OFF, and OMITTING IT IS NOW THE NORMAL CASE — it
 * defaults to the source file's project root, so output lands where every consumer already reads.
 * Passing the project root explicitly is byte-identical.
 *
 * ⚠ THIS IS A BEHAVIOUR CHANGE: omitting `out` used to mean DO NOT WRITE, and `emit_crl` then returned
 * the full CQL bodies inline. It writes now. **Read-only inspection of a LAYERED closure is genuinely
 * removed** — `emit_cql` provides direct single-library emission, not coordinated closure artifacts,
 * and `emit_crl_fhir` returns FHIR only. The
 * replacement is to pass a scratch `out`: under the rule above a scratch root receives a
 * layout-identical mirror, so you inspect the real closure rather than a degraded rendering of it.
 *
 * `out` still must be ABSOLUTE when given — the server's CWD is the provisioned server copy, not the
 * caller's workspace.
 */
function validateOutDir(out: unknown, lane: EmitLane, sourcePath: string): OutDirResult {
  if (out !== undefined) {
    const problem = absolutePathProblem(out, "out");
    if (problem) return { ok: false, errorText: problem };
  }
  const resolved = resolveEmitOutput(lane, sourcePath, out as string | undefined);
  return resolved.ok
    ? { ok: true, outDir: resolved.dir }
    : {
        ok: false,
        errorText: `${resolved.reason}\n\nThis tool writes ${LANE_PRODUCES[lane]} under that root.`,
      };
}

function runCheckFhirIds(args: { path: string }): {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
} {
  const problem = absolutePathProblem(args.path, "path");
  if (problem) {
    return { content: [{ type: "text", text: problem }], isError: true };
  }
  let report;
  try {
    report = scanFhirIds(args.path);
  } catch (e) {
    return {
      content: [{ type: "text", text: `Path "${args.path}" not scannable: ${(e as Error).message}` }],
      isError: true,
    };
  }
  return { content: [{ type: "text", text: JSON.stringify(report, null, 2) }] };
}

function runEmitCrlFhir(args: {
  path: string;
  includeResources?: boolean;
  date?: string;
  capability?: "shareable" | "computable" | "publishable" | "executable";
}): {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
} {
  let stat;
  try {
    stat = statSync(args.path);
  } catch {
    return {
      content: [{ type: "text", text: `Path "${args.path}" not readable.` }],
      isError: true,
    };
  }
  if (!stat.isFile()) {
    return {
      content: [{ type: "text", text: `Path "${args.path}" is not a file.` }],
      isError: true,
    };
  }

  const result = emitFhirDefFromPath(args.path, {
    ...(args.date !== undefined ? { date: args.date } : {}),
    ...(args.capability !== undefined ? { capability: args.capability } : {}),
  });
  const summary = {
    success: result.success,
    resourceCount: result.resources.length,
    resourceManifest: result.resources.map((r) => ({
      resourceType: r.resourceType,
      id: (r.resource as { id?: string }).id ?? null,
      relativePath: r.relativePath,
      sourceKind: r.sourceKind,
      sourceName: r.sourceName,
    })),
    errors: result.errors,
    unmatched: result.unmatched,
    importDiagnostics: result.importDiagnostics,
    metadataErrors: result.metadataErrors,
    ...(args.includeResources ? { resources: result.resources } : {}),
  };

  return {
    content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
  };
}

function runEmitCrl(args: {
  path: string;
  includeResources?: boolean;
  date?: string;
  capability?: "shareable" | "computable" | "publishable" | "executable";
  out?: string;
}): {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
} {
  const outCheck = validateOutDir(args.out, "crl", args.path);
  if (!outCheck.ok) {
    return { content: [{ type: "text", text: outCheck.errorText }], isError: true };
  }
  const outDir = outCheck.outDir;

  let stat;
  try {
    stat = statSync(args.path);
  } catch {
    return {
      content: [{ type: "text", text: `Path "${args.path}" not readable.` }],
      isError: true,
    };
  }
  if (!stat.isFile()) {
    return {
      content: [{ type: "text", text: `Path "${args.path}" is not a file.` }],
      isError: true,
    };
  }
  // Bound the entry file like resolveSource does — `emit_crl` returns full CQL
  // libraries (+ optional full FHIR), so guard the input to keep the response sane.
  if (stat.size > MAX_INPUT_BYTES) {
    return {
      content: [{ type: "text", text: `File too large: ${stat.size} bytes > ${MAX_INPUT_BYTES}.` }],
      isError: true,
    };
  }

  // Same shared two-lane composition as the CLI `--target fhir-def`.
  const two = emitCrlTwoLane(args.path, {
    ...(args.date !== undefined ? { date: args.date } : {}),
    ...(args.capability !== undefined ? { capability: args.capability } : {}),
  });

  // When `out` is set, write to disk. Gate on the CLI-exact condition — the same
  // three checks the CLI makes SEPARATELY (`run-emitter.ts`): no FHIR hard
  // errors, the CQL lane succeeded, no CQL filename collision. `two.cql.success`
  // is checked in its own right because `emitCQLImports` can fail with NO
  // `errors` field (zero resolved libraries / error-severity import diagnostics),
  // so `hardErrors.length === 0` does NOT imply it — without this term MCP could
  // write a FHIR lane with zero CQL (a broken `attachment.url` deliverable) where
  // the CLI exits 1. This is still LOOSER than `two.success` (which also forbids
  // `fhir.unmatched`): the CLI writes an unmatched/warning deliverable and exits
  // 2, so MCP parity does the same. A blocked write reports `written: null`; a
  // filesystem failure surfaces as isError (with the partial-write list).
  let written: { cql: string[]; fhir: string[] } | null = null;
  {
    const canWrite =
      two.hardErrors.length === 0 && two.cql.success && two.filenameCollisions.length === 0;
    if (canWrite) {
      try {
        written = writeTwoLane(two, outDir);
      } catch (e) {
        const partial = e instanceof EmitWriteError ? e.partial : { cql: [], fhir: [] };
        return {
          content: [
            { type: "text", text: JSON.stringify({ error: (e as Error).message, written: partial }, null, 2) },
          ],
          isError: true,
        };
      }
    }
  }

  const payload = {
    success: two.success,
    cql: {
      // Suppress the full CQL bodies ONLY when they actually landed on disk
      // (`written !== null`) — the `written.cql` paths are then authoritative. On
      // a gate-blocked write (`written === null`) nothing was written, so the
      // successfully-emitted bodies are still returned rather than withheld.
      libraries:
        written !== null
          ? two.cqlLibraries.map((l) => ({ outputFilename: l.outputFilename }))
          : two.cqlLibraries,
    },
    fhir: {
      resourceCount: two.fhir.resources.length,
      resourceManifest: two.fhir.resources.map((r) => ({
        resourceType: r.resourceType,
        id: (r.resource as { id?: string }).id ?? null,
        relativePath: r.relativePath,
        sourceKind: r.sourceKind,
        sourceName: r.sourceName,
      })),
      errors: two.fhir.errors,
      unmatched: two.fhir.unmatched,
      ...(args.includeResources ? { resources: two.fhir.resources } : {}),
    },
    hardErrors: two.hardErrors,
    warnings: two.warnings,
    filenameCollisions: two.filenameCollisions,
    importDiagnostics: two.fhir.importDiagnostics,
    metadataErrors: two.fhir.metadataErrors,
    written,
  };

  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}

function runEmitCel(args: { path: string; includeResources?: boolean; out?: string }): {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
} {
  const outCheck = validateOutDir(args.out, "cel", args.path);
  if (!outCheck.ok) {
    return { content: [{ type: "text", text: outCheck.errorText }], isError: true };
  }
  const outDir = outCheck.outDir;

  // REFACTOR:grounded: selecting one MV file publishes all files in its policy suite.
  const root = resolveEmitOutput("cel", args.path, args.out);
  if (!root.ok) return { content: [{ type: "text", text: root.reason }], isError: true };
  const publication = publishMvCel(args.path, root.root);
  if (!publication.ok) return { content: [{ type: "text", text: JSON.stringify({ success: false, ...publication, written: null }, null, 2) }], isError: true };
  const { result, written } = publication;

  const resourceCount = result.emittedCases.reduce((n, c) => n + c.resources.length, 0);
  const summary = {
    success: true,
    caseCount: result.emittedCases.length,
    resourceCount,
    caseManifest: result.emittedCases.map((c) => ({
      sourceFile: c.sourceFile,
      caseId: c.caseId,
      caseName: c.caseName,
      caseSlug: c.caseSlug,
      librarySlug: c.librarySlug,
      resourceCount: c.resources.length,
    })),
    resourceManifest: result.emittedCases.flatMap((c) =>
      c.resources.map((r) => ({
        caseSlug: c.caseSlug,
        resourceType: r.resourceType,
        id: r.id,
        outputPath: r.outputPath,
      })),
    ),
    diagnostics: result.diagnostics,
    // ⚠ The manifest is deliberately NOT in `written` (that array means resource paths), but a consumer
    // mirroring the tree must not silently MISS it either — an MCP caller cannot import the exported
    // constant, so the absolute path is surfaced here rather than left to be composed by hand.
    ...(written !== null
      ? { manifest: pathJoin(outDir, CEL_DATA_MANIFEST) }
      : {}),
    ...(args.includeResources ? { emittedCases: result.emittedCases } : {}),
    written,
  };

  return {
    content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
  };
}

export async function main(): Promise<void> {
  // stdout is the MCP JSON-RPC channel. Route the stray console writers to
  // stderr so a debug line (ours or a dependency's) can't corrupt the stream.
  // The transport writes protocol frames to process.stdout directly, not via
  // console, so this is safe. (console.warn is already stderr; included for
  // completeness.)
  console.log = console.info = console.debug = console.warn = console.error;

  const server = createServer();
  const transport = new StdioServerTransport();

  // The host shuts us down by closing stdin (EOF) or signalling. The transport
  // does not exit on its own (it listens only for stdin 'data'/'error'), so
  // wire explicit teardown to avoid a lingering process.
  let exiting = false;
  const exit = async () => {
    if (exiting) return; exiting = true;
    try { await shutdownProducer(); process.exit(0); }
    catch(error) { console.error('Native cleanup failed: '+String(error)); process.exit(1); }
  };
  process.stdin.on("end", exit);
  process.on("SIGTERM", exit);
  process.on("SIGINT", exit);

  await server.connect(transport);
}

// Build-time smoke (dependency-free, fast): proves the bundled CRL functions
// execute standalone. Distinct from `test:mcp`, which exercises the MCP layer.
export function selfTest(fixturePath?: string): number {
  const sample = 'decision "T":\n  - when "C" then recommend activity "A".\n';
  const tok = tokenizeCRL(sample);
  const lexOk = tok.success === true && Array.isArray(tok.result) && tok.result.length > 0;

  let buildOk: boolean;
  let report: Record<string, unknown>;
  if (fixturePath) {
    const built = buildCRL(readFileSync(fixturePath, "utf8"));
    buildOk = built.success === true;
    report = { lexOk, buildOk, fixture: fixturePath };
  } else {
    const built = buildCRL(sample);
    buildOk = typeof built.success === "boolean";
    report = { lexOk, buildRan: buildOk, tokenCount: tok.result?.length ?? 0 };
  }

  const ok = lexOk && buildOk;
  process.stdout.write(JSON.stringify({ ok, ...report }) + "\n");
  return ok ? 0 : 1;
}
