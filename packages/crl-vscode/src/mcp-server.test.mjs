// REFACTOR:grounded (MR10): authored activities use CPGTaskRequest and produce FHIR Task.
import { checkFhirPackage } from "../../crl/src/cli/tests/fhir-package-smoke.mjs";
import { checkEmitBundle } from "../../crl/src/cli/tests/emit-bundle-smoke.mjs";
// Integration test: spawn the BUILT dist/mcp-server.js as a real MCP stdio
// server and drive it with the SDK client. Run via `npm run test:mcp`
// (the script compiles first). Every check shares ONE connected client
// (connected in beforeAll, closed in afterAll), so the checks are
// `test.sequential` — they must not interleave against the single client.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import assert from "node:assert/strict";
import { getAuthoringKit } from "../../crl/dist/authoring-kit/index.js";
import { flagChangeSummaryJsonSchema } from "../../crl/dist/flags/changeSummary.js";
import { keFlagContentRevision } from "./flagWorkflowStore.ts";
import { isQaEditFlag } from "../../crl/dist/flags/mvFlagReview.js";
import { renderAuthoringKitMarkdown } from "../../crl/dist/authoring-kit/export.js";
import { readFileSync, mkdtempSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

// Minimal real `.docx` (a ZIP with one `word/document.xml`) — enough for the server's canonicalizer.
function crc32(buf) {
  let c = ~0 >>> 0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function makeDocx(text) {
  const name = "word/document.xml";
  const xml =
    `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">` +
    `<w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`;
  const data = Buffer.from(xml, "utf8");
  const comp = deflateRawSync(data);
  const crc = crc32(data);
  const nameB = Buffer.from(name, "utf8");
  const lh = Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(8, 8);
  lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22);
  lh.writeUInt16LE(nameB.length, 26);
  const local = Buffer.concat([lh, nameB, comp]);
  const ch = Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(8, 10);
  ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24);
  ch.writeUInt16LE(nameB.length, 28); ch.writeUInt32LE(0, 42);
  const central = Buffer.concat([ch, nameB]);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(1, 8); eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(central.length, 12); eocd.writeUInt32LE(local.length, 16);
  return Buffer.concat([local, central, eocd]);
}

const here = dirname(fileURLToPath(import.meta.url));
const serverPath = resolve(here, "../dist/mcp-server.js");
const fixturePath = resolve(
  here,
  "../../crl/src/tests/regression/testdata/clinical-reasoning-language-example.crl"
);
const BOM = String.fromCharCode(0xfeff);

const transport = new StdioClientTransport({ command: process.execPath, args: [serverPath] });
const client = new Client({ name: "crl-test", version: "0.0.0" });

// Explicit sequential (not relying on vitest's default in-file ordering): all checks drive the ONE shared client.
const check = test.sequential;

check('flag summary schema is bundled byte-semantically with the SDK contract and MCP exposes structured fields',async()=>{
  assert.deepEqual(JSON.parse(readFileSync(resolve(here,'../dist/flag-change-summary.schema.json'),'utf8')),flagChangeSummaryJsonSchema);
  const tool=(await client.listTools()).tools.find(t=>t.name==='create_flag');
  for(const key of ['question','sourceReference','sourceQuote'])assert.ok(tool.inputSchema.properties[key]);
});

let connected = false;
beforeAll(async () => {
  await client.connect(transport);
  connected = true;
});
afterAll(async () => {
  // Only close if connect actually succeeded — an unconditional close on a never-connected client would throw in
  // afterAll and mask the real (connect) failure.
  if (connected) await client.close();
});

check("MCP tools: exact 26-tool inventory including native_runtime_context", async () => {
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    assert.deepEqual(names, [
      "apply_presentation_edit",
      "authoring_kit",
      "build_crl_ast",
      "canonicalize_source",
      "check_fhir_ids",
      "create_flag",
      "emit_cel",
      "emit_cql",
      "emit_crl",
      "emit_crl_bundle",
      "emit_crl_fhir",
      "emit_results",
      "generate_provenance",
      "native_runtime_context",
      "normalize_provenance",
      "package_fhir",
      "preview_presentation_edit",
      "render_scenario",
      "revert_presentation_edit",
      "run_decision",
      "set_flag_status",
      "tokenize_crl",
      "validate_cel",
      "validate_crl",
      "validate_provenance",
      "validate_provenance_worklist",
    ]);
  });

check("canonicalize_source: a missing `in` path → tool error (isError)", async () => {
  const r = await client.callTool({ name: "canonicalize_source", arguments: { in: "/no/such/file.docx" } });
  assert.ok(r.isError, "an unreadable `in` path is a tool error");
  assert.match(r.content[0].text, /not readable|is not a file/);
});

check("canonicalize_source: a real .docx → writes .txt + .anchormeta.json + returns textHash (round-trip through the BUILT server)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "canon-"));
  const docxPath = join(dir, "src.docx");
  writeFileSync(docxPath, makeDocx("Hello world"));
  const r = await client.callTool({ name: "canonicalize_source", arguments: { in: docxPath } });
  assert.ok(!r.isError, `not a tool error: ${r.content?.[0]?.text}`);
  const out = JSON.parse(r.content[0].text);
  assert.equal(out.success, true);
  const txtPath = join(dir, "src.txt");
  const metaPath = join(dir, "src.anchormeta.json");
  assert.equal(out.textPath, txtPath, "default .txt path derives from the input");
  assert.equal(out.metaPath, metaPath, "sidecar sits beside the .txt");
  assert.ok(existsSync(txtPath) && existsSync(metaPath), "wrote BOTH files");
  assert.equal(readFileSync(txtPath, "utf8"), "Hello world", "the canonical text");
  assert.match(out.textHash, /^sha256:[0-9a-f]{64}$/, "sha256 textHash");
  assert.equal(out.offsetUnit, "utf8-byte");
  const meta = JSON.parse(readFileSync(metaPath, "utf8"));
  assert.equal(meta.textHash, out.textHash, "sidecar textHash == summary textHash");
});

check("authoring_kit defaults to a complete index, not a filtered payload", async () => {
    const r = await client.callTool({ name: "authoring_kit", arguments: {} });
    assert.ok(!r.isError);
    const kit = JSON.parse(r.content[0].text);
    assert.equal(kit.view, "overview");
    assert.equal(kit.complete, false);
    assert.equal(kit.contentHash, undefined);
    assert.match(kit.fullContentHash, /^[0-9a-f]{64}$/);
    assert.ok(kit.index.some(e => e.id === "rule:pa-disposition-set"));
    assert.ok(kit.introduction.verificationLegend.length > 0);
    const search = JSON.parse((await client.callTool({ name: "authoring_kit", arguments: { view: "search", query: "dropdown with a none answer" } })).content[0].text);
    assert.equal(search.results[0].id, "rule:named-answer-options");
    const entry = JSON.parse((await client.callTool({ name: "authoring_kit", arguments: { view: "entry", id: search.results[0].id } })).content[0].text);
    assert.equal(entry.fullContentHash, kit.fullContentHash);
    const artifact = entry.entries.find(e => e.id === "artifact:named-answer-reference.crl").content;
    assert.ok(artifact.requires.crl.canonicalBase);
    assert.ok(entry.entries.some(e => e.id === "artifact:named-answer-terms.crl"));
  });

// @kit verify-loop:kit-markdown
check("authoring_kit delivers raw audited Markdown through MCP", async () => {
    const overview = JSON.parse((await client.callTool({ name: "authoring_kit", arguments: {} })).content[0].text);
    assert.deepEqual(overview.exports.markdown, { view: "full", format: "markdown" });
    const result = await client.callTool({ name: "authoring_kit", arguments: overview.exports.markdown });
    assert.ok(!result.isError);
    assert.equal(result.content[0].text, renderAuthoringKitMarkdown(getAuthoringKit()));
    for (const args of [{ format: "markdown" }, { view: "full", format: "html" }]) {
      assert.equal((await client.callTool({ name: "authoring_kit", arguments: args })).isError, true);
    }
  });

check("authoring_kit full exports all 22 artifacts and determination guidance", async () => {
    const r = await client.callTool({ name: "authoring_kit", arguments: { view: "full" } });
    assert.ok(!r.isError);
    const kit = JSON.parse(r.content[0].text);
    assert.equal(kit.view, "full");
    assert.equal(kit.complete, true);
  assert.equal(kit.schemaVersion, "2.59");
  assert.equal(kit.contentHash, "7fc87185d412c47ce055ef8e2706f53e8189a13a6028485119588416e1092995");
    assert.equal(kit.fullContentHash, kit.contentHash);
    assert.equal(kit.referenceArtifacts.length, 24);
    assert.equal(kit.dispositionModel.categories.length, 3);
    assert.equal(kit.useCase, undefined);
    const crl = kit.referenceArtifacts.find(a => a.name === "selection-reference.crl").source;
    const v = JSON.parse((await client.callTool({ name: "validate_crl", arguments: { code: crl } })).content[0].text);
    assert.equal(v.success, true);
  });

check("authoring_kit removed stage selector → migration error", async () => {
    const r = await client.callTool({ name: "authoring_kit", arguments: { stage: "emit" } });
    assert.equal(r.isError, true);
    assert.match(r.content[0].text, /one kit/);
  });

check("authoring_kit removed useCase selector → migration error", async () => {
    const r = await client.callTool({ name: "authoring_kit", arguments: { useCase: "measure" } });
    assert.equal(r.isError, true);
    assert.match(r.content[0].text, /authorization guidance/);
  });

// #189 — UN-MARKED. dme101-030's both-rep age concept was un-evaluable by the CRE (the age `value projection`
// posrep drove the run to status error), so success/passCount=3 did not hold. The CRE now evaluates it and
// `.fails` flagged GREEN, which is what it is for.
check("run_decision via path → dme101-030.cel: 3 cases pass the result-is oracle", async () => {
    const dme101Cel = resolve(here, "../../crl/src/tests/fixtures/policies/dme101-030/dme101-030.cel");
    const r = await client.callTool({ name: "run_decision", arguments: { path: dme101Cel } });
    assert.ok(!r.isError, "should not be a tool error");
    const out = JSON.parse(r.content[0].text);
    assert.equal(out.success, true);
    assert.equal(out.caseCount, 3);
    assert.equal(out.passCount, 3);
    assert.equal(out.errorCount, 0);
  });

check("run_decision without path → isError", async () => {
    const r = await client.callTool({ name: "run_decision", arguments: {} });
    assert.equal(r.isError, true);
  });

// #189 DEFERRED (expected-fail): same CRE age-posrep limitation as above — `out.success` (all cases pass) is
// false for dme101-030's both-rep age concept. `.fails` self-tracks (flags GREEN→un-mark when the CRE catches up).
check("render_scenario via path → dme101-030.cel: view-model envelope through the bundled server", async () => {
    const dme101Cel = resolve(here, "../../crl/src/tests/fixtures/policies/dme101-030/dme101-030.cel");
    const r = await client.callTool({ name: "render_scenario", arguments: { path: dme101Cel } });
    assert.ok(!r.isError, "should not be a tool error");
    const out = JSON.parse(r.content[0].text);
    assert.equal(typeof out.schemaVersion, "number");
    assert.equal(out.success, true);
    assert.equal(out.caseCount, 3);
    assert.ok(out.scenarios[0].tree.every((n) => typeof n.nodeId === "string" && n.source?.range), "tree nodes carry nodeId + source");
  });

check("validate_cel via path → cms22.cel validates clean", async () => {
    const cms22Cel = resolve(here, "../../crl/src/tests/fixtures/corpus/cms22/cms22.cel");
    const r = await client.callTool({ name: "validate_cel", arguments: { path: cms22Cel } });
    assert.ok(!r.isError);
    const out = JSON.parse(r.content[0].text);
    assert.equal(out.success, true, `cms22.cel should validate cleanly; errors: ${JSON.stringify(out.errors).slice(0, 200)}`);
    assert.equal(out.errors.length, 0);
  });

check("validate_cel without path → isError", async () => {
    const r = await client.callTool({ name: "validate_cel", arguments: {} });
    assert.equal(r.isError, true);
  });

check("build_crl_ast via path → valid AST with expected structure", async () => {
    const r = await client.callTool({ name: "build_crl_ast", arguments: { path: fixturePath } });
    assert.ok(!r.isError, "should not be a tool error");
    const ast = JSON.parse(r.content[0].text);
    assert.equal(ast.success, true);
    assert.equal(ast.result.type, "CRL");
    assert.equal(ast.result.library?.name, "CMS69 BMI Screening GPG Strategy example");
    assert.equal(ast.result.statements[0].type, "Decision");
    assert.equal(ast.result.statements[0].name, "CMS69 BMI Screening Strategy");
  });

check("tokenize_crl via code → tokens", async () => {
    const code = readFileSync(fixturePath, "utf8");
    const r = await client.callTool({ name: "tokenize_crl", arguments: { code } });
    assert.ok(!r.isError);
    const out = JSON.parse(r.content[0].text);
    assert.equal(out.success, true);
    assert.ok(Array.isArray(out.result) && out.result.length > 0);
  });

check("malformed CRL → success:false content, NOT a tool error", async () => {
    const r = await client.callTool({ name: "build_crl_ast", arguments: { code: "@@@ not valid" } });
    assert.ok(!r.isError, "malformed CRL is a normal result");
    const out = JSON.parse(r.content[0].text);
    assert.equal(out.success, false);
    assert.ok(Array.isArray(out.errors) && out.errors.length > 0);
  });

check("both code+path → isError", async () => {
    const r = await client.callTool({ name: "tokenize_crl", arguments: { code: "x", path: "y" } });
    assert.equal(r.isError, true);
  });

check("neither code nor path → isError", async () => {
    const r = await client.callTool({ name: "tokenize_crl", arguments: {} });
    assert.equal(r.isError, true);
  });

check("nonexistent path → isError (not a crash)", async () => {
    const r = await client.callTool({ name: "build_crl_ast", arguments: { path: "/no/such/file.crl" } });
    assert.equal(r.isError, true);
  });

check("directory path → isError (not a crash)", async () => {
    const r = await client.callTool({ name: "build_crl_ast", arguments: { path: here } });
    assert.equal(r.isError, true);
  });

check("oversized inline code → isError", async () => {
    const r = await client.callTool({ name: "tokenize_crl", arguments: { code: "x".repeat(1_000_001) } });
    assert.equal(r.isError, true);
  });

check("empty code → success:false content, NOT a tool error", async () => {
    const r = await client.callTool({ name: "build_crl_ast", arguments: { code: "" } });
    assert.ok(!r.isError, "empty code is a degenerate document, not bad input");
    const out = JSON.parse(r.content[0].text);
    assert.equal(typeof out.success, "boolean");
  });

check("leading BOM is stripped → parses like the fixture", async () => {
    const code = BOM + readFileSync(fixturePath, "utf8");
    const r = await client.callTool({ name: "build_crl_ast", arguments: { code } });
    assert.ok(!r.isError);
    const out = JSON.parse(r.content[0].text);
    assert.equal(out.success, true);
    assert.equal(out.result.library?.name, "CMS69 BMI Screening GPG Strategy example");
  });

  // --- Cross-file validation (issue #66) ---
  //
  // The cms22 corpus has sibling libraries that reference each other via
  // qualified refs. Single-file validation can't see across files and would
  // flag every cross-library ref as missing-include; project-mode validation
  // resolves them through the resolved-imports graph.
  const cms22Inferred = resolve(
    here,
    "../../crl/src/tests/fixtures/corpus/cms22/cms22-inferences.crl"
  );

check("validate_crl via path → project mode resolves sibling libraries", async () => {
    const r = await client.callTool({
      name: "validate_crl",
      arguments: { path: cms22Inferred },
    });
    assert.ok(!r.isError, "should not be a tool error");
    const out = JSON.parse(r.content[0].text);
    assert.equal(
      out.success,
      true,
      `cms22-inferred should validate cleanly in project mode; got errors: ${JSON.stringify(out.errors).slice(0, 200)}`
    );
    assert.equal(out.errors.length, 0);
  });

  // --- #187: catalog CQL must be resolvable in the BUNDLED server ---
  //
  // emit_crl_fhir routes through emitFhirDefFromPath → emitCQLImports +
  // emitFhirDefClosure, which read the three shared catalog `.cql`
  // (CRLCommon/CaseFeatureCommon/FHIRHelpers) via core's loadCatalog. In the
  // esbuild bundle `__dirname` is crl-vscode/dist with no catalog siblings, so
  // without the esbuild catalog-copy step this would ENOENT. Registration-only
  // tests miss it — this INVOKES the tool through the built bundle end-to-end and
  // asserts success + the two emitted catalog Libraries are present.
check("emit_crl_fhir via path → emits successfully + catalog Libraries resolve (bundle catalog-copy guard)", async () => {
    const semandCrl = resolve(
      here,
      "../../crl/src/fhir-emitter/tests/golden/example-semand/src/crl/example-semand.crl"
    );
    const r = await client.callTool({
      name: "emit_crl_fhir",
      arguments: { path: semandCrl, date: "2026-01-01T00:00:00.000Z" },
    });
    assert.ok(!r.isError, `emit_crl_fhir should not be a tool error: ${r.content?.[0]?.text?.slice(0, 300)}`);
    const out = JSON.parse(r.content[0].text);
    assert.equal(
      out.success,
      true,
      `example-semand should emit cleanly; errors: ${JSON.stringify(out.errors).slice(0, 400)}`
    );
    // The two always-emitted catalog Libraries prove loadCatalog read the .cql
    // through the bundle (an ENOENT would have flipped success to false with an
    // Exception error before any Library was produced).
    const libNames = out.resourceManifest
      .filter((m) => m.resourceType === "Library")
      .map((m) => m.id);
    assert.ok(libNames.includes("CRLCommon"), `expected CRLCommon Library; got ${JSON.stringify(libNames)}`);
    assert.ok(
      libNames.includes("CaseFeatureCommon"),
      `expected CaseFeatureCommon Library; got ${JSON.stringify(libNames)}`
    );
  });

  // emit_crl (two-lane) returns BOTH the CQL closure AND the FHIR resources in one
  // call, through the SAME shared emitCrlTwoLane the CLI uses. Exercised on the
  // patient-age BOTH-REPRESENTATION fixture — the case emit_cql "direct" mode
  // rejects — proving the layered lane lowers it and both lanes come back.
check("emit_crl via path → both-rep patient-age emits BOTH cql.libraries AND fhir resources", async () => {
    const patientAgeCrl = resolve(
      here,
      "../../crl/src/fhir-emitter/tests/fixtures/patient-age/src/crl/patient-age.crl"
    );
    // ⚠ `out` IS AN EXPLICIT SCRATCH ROOT. Omitting it now defaults to the source's project root,
    // which for this fixture is `fixtures/patient-age/` — the call would emit into `packages/`.
    const { mkdtempSync, rmSync } = await import("node:fs");
    const os = await import("node:os");
    const outDir = mkdtempSync(resolve(os.tmpdir(), "vsc-emitcrl-"));
    try {
      const r = await client.callTool({
        name: "emit_crl",
        arguments: { path: patientAgeCrl, date: "2026-01-01T00:00:00.000Z", out: outDir },
      });
      assert.ok(!r.isError, `emit_crl should not be a tool error: ${r.content?.[0]?.text?.slice(0, 300)}`);
      const out = JSON.parse(r.content[0].text);
      assert.equal(out.success, true, `emit_crl should succeed; hardErrors: ${JSON.stringify(out.hardErrors).slice(0, 400)}`);
      // CQL lane: the closure the FHIR Libraries reference. Bodies are suppressed once they are on
      // disk, so the lane is proven by `written.cql` — which is the stronger evidence anyway.
      assert.ok(Array.isArray(out.cql?.libraries) && out.cql.libraries.length > 0, "cql.libraries must be non-empty");
      assert.ok(
        out.cql.libraries.every((l) => typeof l.outputFilename === "string"),
        "each cql library carries an outputFilename"
      );
      assert.ok(out.written?.cql?.length > 0, "CQL lane written to disk");
      // FHIR lane: resources emitted alongside, in the same call.
      assert.ok(out.fhir?.resourceCount > 0, "fhir.resourceCount must be > 0");
      assert.ok(out.written?.fhir?.length > 0, "FHIR lane written to disk");
      assert.equal(out.filenameCollisions.length, 0, "no CQL filename collisions");
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });

check("validate_crl via inline code → single-file mode (no cross-file context)", async () => {
    // A file that uses qualified refs into a sibling library will be flagged
    // when validated as inline code — there's no project context to resolve
    // against. This is the documented inline-code behavior.
    const code = readFileSync(cms22Inferred, "utf8");
    const r = await client.callTool({ name: "validate_crl", arguments: { code } });
    assert.ok(!r.isError);
    const out = JSON.parse(r.content[0].text);
    assert.equal(out.success, false, "inline-code mode cannot resolve cross-library refs");
    assert.ok(
      out.errors.some((e) => e.kind === "external-library-not-included"),
      "expected at least one external-library-not-included error in single-file mode"
    );
  });
  // --- #224 criterion + compound-guard: the BUNDLE must parse/validate the new
  // grammar (the previously-shipped bundle FAILS on `when (`). These inline-code
  // checks are the "don't release shit" functional gate before the KE handoff. ---
  const CRIT_VALID = [
    "# Criterion functional",
    'library "CritFn".',
    'concept "Has Qualifying Diagnosis":',
    "- type is Observation.",
    "- value type is boolean.",
    "- code is `dx`.",
    'concept "Failed Drug Therapy":',
    "- type is Observation.",
    "- value type is boolean.",
    "- code is `fdt`.",
    'concept "Failed Physical Therapy":',
    "- type is Observation.",
    "- value type is boolean.",
    "- code is `fpt`.",
    'concept "Failed Conservative Therapy":',
    "- value type is boolean.",
    '- defined as ( "Failed Drug Therapy" sem-or "Failed Physical Therapy" ).',
    'concept "Imaging Not Recent":',
    "- type is Observation.",
    "- value type is boolean.",
    "- code is `inr`.",
    'criterion "Meets Coverage Preconditions":',
    '- when ( "Has Qualifying Diagnosis" and "Failed Conservative Therapy" ).',
    'decision "Advanced Imaging Coverage":',
    "first:",
    '- when ( "Meets Coverage Preconditions" and "Imaging Not Recent" ) then recommend activity "Approve".',
    '- otherwise then recommend activity "Deny".',
    'activity "Approve":',
    "- request CPGServiceRequest.",
    "- with `ok`.",
    'activity "Deny":',
    "- request CPGTaskRequest.",
    "- with `no`.",
  ].join("\n");

check("#224 build_crl_ast (code) → the bundle parses `criterion` + compound `when (` guard", async () => {
    const r = await client.callTool({ name: "build_crl_ast", arguments: { code: CRIT_VALID } });
    assert.ok(!r.isError, "criterion doc is a normal result");
    const out = JSON.parse(r.content[0].text);
    assert.equal(out.success, true, `bundle must parse criterion/compound grammar; errors: ${JSON.stringify(out.errors ?? []).slice(0, 300)}`);
    const kinds = out.result.statements.map((s) => s.type);
    assert.ok(kinds.includes("Criterion"), `expected a Criterion statement; got ${JSON.stringify(kinds)}`);
    assert.ok(kinds.includes("Decision"));
  });

check("#224 validate_crl (code) → a valid criterion doc validates clean through the bundle", async () => {
    const r = await client.callTool({ name: "validate_crl", arguments: { code: CRIT_VALID } });
    assert.ok(!r.isError);
    const out = JSON.parse(r.content[0].text);
    assert.equal(out.success, true, `valid criterion doc should validate; errors: ${JSON.stringify(out.errors ?? []).slice(0, 300)}`);
  });

check("#224 validate_crl (code) → a mixed bare `and`/`or` guard is rejected (compound-guard builder is live)", async () => {
    const bad = CRIT_VALID.replace(
      '- when ( "Meets Coverage Preconditions" and "Imaging Not Recent" ) then recommend activity "Approve".',
      '- when "Meets Coverage Preconditions" or "Imaging Not Recent" and "Has Qualifying Diagnosis" then recommend activity "Approve".',
    );
    const r = await client.callTool({ name: "validate_crl", arguments: { code: bad } });
    assert.ok(!r.isError, "a mixed-bare guard is a normal (failing) result, not a tool error");
    const out = JSON.parse(r.content[0].text);
    assert.equal(out.success, false);
    assert.ok(
      JSON.stringify(out.errors).match(/requires parentheses|parenthesize/i),
      `expected a mixed-guard parentheses diagnostic; got ${JSON.stringify(out.errors).slice(0, 300)}`,
    );
  });

check("#224 validate_crl (code) → a criterion name in a `defined as` slot → criterion-misuse", async () => {
    const misuse = [
      "# misuse",
      'library "Mis".',
      'concept "A":',
      "- type is Observation.",
      "- code is `a`.",
      'criterion "Gate":',
      '- when ( "A" ).',
      'concept "Bad":',
      '- defined as ( "Gate" sem-or "A" ).',
      'decision "D":',
      "first:",
      '- when "Bad" then recommend activity "Act".',
      '- otherwise then recommend activity "Act".',
      'activity "Act":',
      "- request CPGServiceRequest.",
      "- with `ok`.",
    ].join("\n");
    const r = await client.callTool({ name: "validate_crl", arguments: { code: misuse } });
    assert.ok(!r.isError);
    const out = JSON.parse(r.content[0].text);
    assert.equal(out.success, false);
    assert.ok(
      out.errors.some((e) => e.kind === "criterion-misuse"),
      `expected a criterion-misuse error; got ${JSON.stringify(out.errors).slice(0, 300)}`,
    );
  });

  // --- Cross-server tool parity (drift guard) ---
  // The CLI server (src/cli/run-mcp-server.ts → dist) and this extension bundle
  // historically drift: a tool added to one but not the other ships a broken
  // VSIX. Spawn BOTH and assert identical tool NAME sets. Requires the root
  // package to be built (dist/cli/run-mcp-server.js present).
check("CLI and extension MCP servers expose the identical tool set (drift guard)", async () => {
    const cliServerPath = resolve(here, "../../crl/dist/cli/run-mcp-server.js");
    const cliTransport = new StdioClientTransport({ command: process.execPath, args: [cliServerPath] });
    const cliClient = new Client({ name: "crl-cli-parity", version: "0.0.0" });
    await cliClient.connect(cliTransport);
    try {
      const extNames = (await client.listTools()).tools.map((t) => t.name).sort();
      const cliNames = (await cliClient.listTools()).tools.map((t) => t.name).sort();
      assert.deepEqual(
        extNames,
        cliNames,
        `tool sets diverge — extension: ${JSON.stringify(extNames)} vs CLI: ${JSON.stringify(cliNames)}`,
      );
    } finally {
      await cliClient.close();
    }
  });

// @kit review-flags:description
check("bundled create_flag persists Description separately and preserves retry identity", async () => {
    const root = mkdtempSync(join(tmpdir(), "flag-description-"));
    const src = join(root, "src");
    mkdirSync(join(src, "crl"), { recursive: true });
    mkdirSync(join(src, "cel"));
    const crlPath = join(src, "crl", "policy.crl");
    writeFileSync(crlPath, 'library "L".\nconcept "C":\n- type is Observation.\n- code is `c`.');
    const detail = "Source `quote`; context\nWhat should apply?";
    const args = { path: crlPath, kind: "concept", name: "C", tag: "open-fork", gist: "Eligibility question", description: `  ${detail}  ` };
    const call = async (a) => JSON.parse((await client.callTool({ name: "create_flag", arguments: a })).content[0].text);
    const a = await call(args);
    assert.equal(a.success, true);
    assert.equal(a.flag.description, detail);
    const disk = JSON.parse(readFileSync(join(src, "medical-validation", "flags", `${a.flag.id}.json`), "utf8"));
    assert.equal(disk.description, detail);
    assert.equal(disk.gist, args.gist);
    const retry = await call({ ...args, description: "Reworded detail" });
    assert.equal(retry.deduped, true);
    assert.equal(retry.flag.id, a.flag.id);
    assert.equal(retry.flag.description, detail);
    const blank = await call({ ...args, gist: "Blank description", description: " \n " });
    assert.equal(blank.success, true);
    assert.ok(!Object.hasOwn(blank.flag, "description"));
    const misplaced = await call({ ...args, fields: { description: "misplaced" } });
    assert.equal(misplaced.success, false);
    assert.match(misplaced.message, /top-level `description`/);
    const invalid = await client.callTool({ name: "create_flag", arguments: { ...args, description: 42 } });
    assert.equal(invalid.isError, true, "MCP schema rejects nonstring input before domain validation");
  });

import vm from "node:vm";
import ts from "typescript";
import { transformSync } from "esbuild";
import { renderFlagActionDrawer } from "./flagActionDrawerHtml.ts";
import { displayFlagOccurrence } from "./canonicalDisplay.ts";
import { isAuthoringFlag } from "./flagWorkflow.ts";

// @kit review-flags:title-description
check("title creation survives persisted reload, legacy retry, and conflict rejection", async () => {
  const root = mkdtempSync(join(tmpdir(), "flag-title-"));
  const src = join(root, "src"); mkdirSync(join(src, "crl"), { recursive: true }); mkdirSync(join(src, "cel"));
  const crlPath = join(src, "crl", "policy.crl");
  writeFileSync(crlPath, 'library "L".\nconcept "C":\n- type is Observation.\n- code is `c`.');
  const title = "Rental documentation scope";
  const description = "We applied the general documentation requirement to rentals because it covers all requests and gives no rental exception. Please verify this interpretation.";
  const args = { path: crlPath, kind: "concept", name: "C", tag: "open-fork", title, description };
  const call = async a => JSON.parse((await client.callTool({ name: "create_flag", arguments: a })).content[0].text);
  const result = await call(args); assert.equal(result.success, true);
  const file = join(src, "medical-validation", "flags", result.flag.id + ".json");
  const before = readFileSync(file, "utf8"), disk = JSON.parse(before);
  assert.equal(disk.gist, title); assert.equal(disk.description, description); assert.ok(!Object.hasOwn(disk, "title"));
  assert.equal(disk.category, "extraction"); assert.equal(disk.anchor.name, "C");
  const { title: ignoredTitle, ...oldArgs } = args;
  const retry = await call({ ...oldArgs, gist: title, description: "Different detail" });
  assert.equal(retry.deduped, true); assert.deepEqual(retry.flag, disk); assert.equal(readFileSync(file, "utf8"), before);
  const conflict = await call({ ...args, gist: "Different title" }); assert.equal(conflict.success, false); assert.match(conflict.message, /must match/);
  assert.equal(readFileSync(file, "utf8"), before);
  const { title: unusedTitle, ...missingTitle } = args;
  const missing = await client.callTool({ name: "create_flag", arguments: missingTitle });
  assert.notEqual(missing.isError, true, "missing alias is a domain refusal, not a schema error");
  assert.deepEqual(JSON.parse(missing.content[0].text), { success: false, reason: "invalid-value", message: "a title is required (legacy gist is also accepted)" });
  for (const invalidArgs of [{ ...args, title: 42 }, { ...args, gist: 42 }]) {
    const invalid = await client.callTool({ name: "create_flag", arguments: invalidArgs });
    assert.equal(invalid.isError, true, "nonstring aliases are rejected by MCP schema");
  }
  assert.equal(readFileSync(file, "utf8"), before);
  const source = ts.createSourceFile("host.ts", readFileSync(resolve(here, "correspondenceCockpit.ts"), "utf8"), ts.ScriptTarget.Latest, true);
  const modelFunctions = [];
  function visit(n) { if (ts.isFunctionDeclaration(n) && ["flagAnchorLabel","flagActionViewModel"].includes(n.name?.text)) modelFunctions.push(n.getText(source)); ts.forEachChild(n, visit); }
  visit(source); assert.equal(modelFunctions.length, 2);
  const context = vm.createContext({ displayFlagOccurrence, keFlagContentRevision, flagDisplayNameOf: () => undefined, FLAG_VIEW_PLUMBING: new Set(), issueRefOf: () => undefined, gidsForFlag: () => ["target"], isAuthoringFlag, isQaEditFlag, flagsList: [disk], flagStoreWarning: false });
  vm.runInContext(transformSync(modelFunctions.join("\n"), { loader: "ts", target: "es2022" }).code, context);
  assert.equal(disk.anchor.occurrenceKey, undefined, "bounded VM fixture has no occurrence helper dependency");
  const model = context.flagActionViewModel(disk); assert.equal(model.summary, title); assert.equal(model.description, description);
  const html = renderFlagActionDrawer(model);
  assert.ok(html.includes("Flag — " + title)); assert.ok(html.includes(description)); assert.match(html, />Description<\/span>/);
});

check("FHIR package through actual extension MCP bundle", () => checkFhirPackage(client));
check("Definition Bundle through actual extension MCP bundle", () => checkEmitBundle(client));
