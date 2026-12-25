// #187 — copy the shared catalog CQL assets into dist so the published package
// ships them. `tsc` compiles .ts only; the emitter's catalog loader
// (src/cql-emitter/catalog/loadCatalog.ts) reads these `.cql` at runtime via
// `readFileSync(join(__dirname, "<name>.cql"))`, which resolves to
// dist/cql-emitter/catalog/ in the built package. `package.json` `files`
// includes the dist `.cql` glob so they are packed.
//
// Single-threaded, sequential copy (E: Dev Drive I/O safety — no parallel
// heavy writes).
import { copyFileSync, readFileSync, existsSync, mkdirSync, writeFileSync } from "fs";
import { createRequire } from "node:module";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const here = dirname(fileURLToPath(import.meta.url));
// Ship the producer contract with both the SDK and VSIX; do not assume a separate SDK install in a Codespace.
const { flagChangeSummaryJsonSchema } = createRequire(import.meta.url)("../dist/flags/changeSummary.js");
writeFileSync(join(here, "..", "dist", "flag-change-summary.schema.json"), JSON.stringify(flagChangeSummaryJsonSchema, null, 2) + "\n");
const srcDir = join(here, "..", "src", "cql-emitter", "catalog");
const dstDir = join(here, "..", "dist", "cql-emitter", "catalog");

// The EXACT set the emitter ships into every policy. Assert each is present and
// fail loud on any miss — a partial copy would ENOENT at emit time (or ship a
// stale/renamed asset) rather than here at build time.
const EXPECTED = ["CRLCommon.cql", "CaseFeatureCommon.cql", "FHIRHelpers.cql"];

mkdirSync(dstDir, { recursive: true });

const missing = EXPECTED.filter((f) => !existsSync(join(srcDir, f)));
if (missing.length > 0) {
  process.stderr.write(
    `copy-catalog: missing expected catalog .cql under ${srcDir}: ${missing.join(", ")}. ` +
      `The emitter always ships CRLCommon/CaseFeatureCommon/FHIRHelpers — a rename or ` +
      `deletion must update both the catalog dir and loadCatalog.ts.\n`,
  );
  process.exit(1);
}

for (const f of EXPECTED) {
  // REFACTOR:grounded: distribute canonical LF before any consumer hashes or evaluates it.
  writeFileSync(join(dstDir, f), readFileSync(join(srcDir, f), "utf8").replace(/\r\n?/g, "\n"));
  process.stdout.write(`copied catalog ${f} -> dist/cql-emitter/catalog/${f}\n`);
}

// ⚠ ApplyDriver.java MUST ship inside the package. It shipped as a GitHub RELEASE ASSET ONLY in
// 4.114.0 — present in neither the vsix nor the npm tarball — so `emit_results` required a class the
// user had no way to obtain. A KE installed the extension, found only the class NAME referenced inside
// mcp-server.js, and was blocked. A tool whose dependency is not in the artifact that carries the tool
// is a tool that does not work.
{
  const drvSrc = join(here, "..", "src", "results", "driver", "ApplyDriver.java");
  const drvDst = join(here, "..", "dist", "results", "driver", "ApplyDriver.java");
  if (!existsSync(drvSrc)) {
    console.error(`copy-catalog: MISSING ${drvSrc} — emit_results cannot compile a driver it does not ship`);
    process.exit(1);
  }
  mkdirSync(dirname(drvDst), { recursive: true });
  copyFileSync(drvSrc, drvDst);
  // ⚠ The COMPILED class is what the runtime needs — shipping only the source is the 4.114.0 defect
  // (a tool requiring a class the user had no way to obtain). Built at OUR build time against the
  // engine, targeting the Java 17 floor, so the user needs only a JRE.
  const clsSrc = join(here, "..", "src", "results", "driver", "ApplyDriver.class");
  const clsDst = join(here, "..", "dist", "results", "driver", "ApplyDriver.class");
  if (!existsSync(clsSrc)) {
    console.error(`copy-catalog: MISSING ${clsSrc} — emit_results cannot run a driver it does not ship`);
    process.exit(1);
  }
  copyFileSync(clsSrc, clsDst);
  console.log("copied driver ApplyDriver.class -> dist/results/driver/ApplyDriver.class");
  console.log("copied driver ApplyDriver.java -> dist/results/driver/ApplyDriver.java");
}

{
  const src = join(here, "..", "src", "results", "driver", "windows-owned-process.ps1");
  const dst = join(here, "..", "dist", "results", "driver", "windows-owned-process.ps1");
  mkdirSync(dirname(dst), { recursive: true }); copyFileSync(src, dst);
}

// REFACTOR:grounded: runtime identity and installed verification retain the driver build provenance.
copyFileSync(join(here, "..", "src", "results", "driver", "ApplyDriver.build.json"),
  join(here, "..", "dist", "results", "driver", "ApplyDriver.build.json"));
for(const file of ['ApplyWorker.java','ApplyWorker.class','DtrDriver.java','DtrDriver$NextService.class','DtrDriver$NoForm.class','DtrDriver$PackageService.class','DtrDriver.class'])copyFileSync(join(here,'..','src','results','driver',file),join(here,'..','dist','results','driver',file));
