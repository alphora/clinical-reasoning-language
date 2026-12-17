/**
 * ⭐⭐ THE JVM SPAWN CONTRACT for result producers.
 *
 * `$apply` and `$evaluate-measure` run on the cqf engine, which is Java. Nothing here runs Java in-process:
 * this module decides HOW a child is launched and bounded, and every decision below exists because of a
 * measured failure rather than a preference.
 *
 * ⚠ AN UNBOUNDED RUN OF THIS CRASHED VS CODE AND THE MACHINE. That is the recorded local measurement, and
 * it is why bounding is part of the contract rather than an option a caller may omit.
 */

import { createHash } from "node:crypto";
import { closeSync, existsSync, fstatSync, openSync, readSync, statSync } from "node:fs";
import path from "node:path";

/** The engine entry point. ⚠ `applyR5` ONLY — the R4 processor re-opens the null-behaviour findings. */
export const APPLY_OPERATION = "applyR5" as const;

export interface JvmBounds {
  /** Max heap. A cap is mandatory: the crash that motivated this contract was an unbounded heap. */
  maxHeapMb: number;
  /** Per-case wall timeout in ms. Historical property name retained for callers. */
  batchTimeoutMs: number;
  /** Max bytes retained from each of stdout/stderr. Beyond this the TAIL is kept — errors land last. */
  maxCapturedBytes: number;
}

export const DEFAULT_BOUNDS: JvmBounds = {
  maxHeapMb: 1024,
  batchTimeoutMs: 10 * 60 * 1000,
  maxCapturedBytes: 1 << 20,
};

/**
 * The JVM flags for a bounded run.
 *
 * `ExitOnOutOfMemoryError` matters more than the heap cap: without it a JVM at its ceiling thrashes GC
 * indefinitely and looks like a hang, so the batch timeout is the only thing that ends it — a ten-minute
 * stall instead of a fast, legible failure.
 */
export const jvmFlags = (b: JvmBounds): string[] => [
  `-Xmx${b.maxHeapMb}m`,
  "-XX:+ExitOnOutOfMemoryError",
  // Headless: the engine pulls in AWT-touching transitive deps; a stray window on a KE's machine is a bug.
  "-Djava.awt.headless=true",
];

/**
 * ⚠ RETRIEVE SETTINGS. Without in-memory filtering, valueset retrieves die against a repository built
 * from files. This is a measured trap from the working recipe, not a tuning knob.
 */
export const RETRIEVE_SETTINGS = "FILTER_IN_MEMORY" as const;

/**
 * ⭐ MEASURED, not guessed: every class in `cqf-fhir-cr-cli-4.7.0.jar` is class-file major 61 = Java 17.
 * The KE's working runs were on JDK 23, so 17 is the conservative floor. A JDK below this fails with
 * `UnsupportedClassVersionError` deep inside the engine, which reads as a mysterious producer crash.
 */
export const MIN_JAVA_MAJOR = 17;

export type JavaResolution =
  | { ok: true; javaExe: string; source: "JAVA_HOME" | "PATH"; major: number }
  | { ok: false; reason: "not-found" }
  | { ok: false; reason: "too-old"; javaExe: string; major: number; required: number };

/**
 * Parse `java -version` output into a major version.
 *
 * ⚠ `java -version` WRITES TO STDERR, not stdout — a probe that captures only stdout gets an empty
 * string and every JDK on the machine looks absent. That is not a hypothetical: the first check written
 * against this function made exactly that mistake and reported `not-found` on a box with JDK 23 on PATH.
 * A caller MUST concatenate stderr (and may add stdout).
 */
export function parseJavaMajor(versionOutput: string): number | undefined {
  // `"23.0.1"` / `"17.0.9"` / legacy `"1.8.0_392"`.
  const m = /version "(\d+)(?:\.(\d+))?/.exec(versionOutput);
  if (!m) return undefined;
  const first = Number(m[1]);
  return first === 1 ? Number(m[2]) : first;
}

/**
 * Find a USABLE JAVA RUNTIME. JAVA_HOME first, then PATH — deliberately NOT the Windows registry or
 * common-directory scanning. For a default-off tool a KE opts into, a loud refusal beats a filesystem
 * crawl that can pick a runtime below the floor.
 *
 * ⚠ A JRE IS ENOUGH — do not re-derive a JDK requirement from an older comment. The driver ships
 * COMPILED and the engine runs unextracted through Spring Boot's PropertiesLauncher, so neither
 * `javac` nor `jar` is needed at runtime. Requiring a JDK is what made this tool unusable in
 * 4.114.0; on Windows `java` commonly resolves to the Oracle javapath shim, which has no `jar` at all.
 *
 * ⚠ EXISTENCE IS NOT ENOUGH, and this was a real defect here rather than a hypothetical. On the machine
 * this was written, `java` on PATH was 23 while `JAVA_HOME` still pointed at a JDK 11 from an old
 * install. An earlier cut of this function checked only that the executable existed, so it preferred
 * JAVA_HOME and would have handed the engine a runtime that cannot load its classes — surfacing as
 * `UnsupportedClassVersionError` from inside cqf, nowhere near the cause. A stale JAVA_HOME is the
 * COMMON case, not an edge one.
 *
 * So: probe each candidate and take the first that SATISFIES the minimum. Report a too-old runtime by name
 * and version rather than falling through silently, because "no Java found" would be a lie that sends a
 * KE to install a second copy.
 */
function javaCandidates(env: NodeJS.ProcessEnv, isWindows: boolean) {
  // A plain snapshot loses process.env's case-insensitive Windows property access.
  // Prefer the exact spelling, including an empty value, if a synthetic env has duplicates.
  const value = (name: string): string | undefined => env[name] ?? (isWindows
    ? env[Object.keys(env).find(key => key.toUpperCase() === name) ?? name]
    : undefined);
  const exe = isWindows ? "java.exe" : "java";
  const candidates: { javaExe: string; source: "JAVA_HOME" | "PATH" }[] = [];
  const home = value("JAVA_HOME")?.trim();
  if (home) {
    const c = path.join(home, "bin", exe);
    if (existsSync(c)) candidates.push({ javaExe: c, source: "JAVA_HOME" });
  }
  for (const dir of (value("PATH") ?? "").split(path.delimiter)) {
    if (!dir) continue;
    const c = path.join(dir, exe);
    if (existsSync(c)) candidates.push({ javaExe: c, source: "PATH" });
  }
  return candidates;
}

export function resolveJava(
  env: NodeJS.ProcessEnv,
  isWindows: boolean,
  probe: (javaExe: string) => string | undefined,
): JavaResolution {
  const candidates = javaCandidates(env, isWindows);
  let tooOld: { javaExe: string; major: number } | undefined;
  for (const c of candidates) {
    const major = parseJavaMajor(probe(c.javaExe) ?? "");
    if (major === undefined) continue;
    if (major >= MIN_JAVA_MAJOR) return { ok: true, ...c, major };
    tooOld ??= { javaExe: c.javaExe, major };
  }
  if (tooOld) return { ok: false, reason: "too-old", ...tooOld, required: MIN_JAVA_MAJOR };
  return { ok: false, reason: "not-found" };
}

/** Async discovery for bounded native execution; synchronous API remains available. */
export async function resolveJavaAsync(
  env: NodeJS.ProcessEnv,
  isWindows: boolean,
  probe: (javaExe: string) => Promise<string | undefined>,
): Promise<JavaResolution> {
  const candidates = javaCandidates(env, isWindows);
  let tooOld: { javaExe: string; major: number } | undefined;
  for (const c of candidates) {
    const major = parseJavaMajor((await probe(c.javaExe)) ?? "");
    if (major === undefined) continue;
    if (major >= MIN_JAVA_MAJOR) return { ok: true, ...c, major };
    tooOld ??= { javaExe: c.javaExe, major };
  }
  if (tooOld) return { ok: false, reason: "too-old", ...tooOld, required: MIN_JAVA_MAJOR };
  return { ok: false, reason: "not-found" };
}

/**
 * The launcher entry `driverArgs` names. Its PACKAGE MOVED in Spring Boot 3.2
 * (`org.springframework.boot.loader` → `…loader.launch`), so a jar built against an older Boot has no
 * such class — and the JVM reports that as `Could not find or load main class …`, exit 1, which
 * `classify` would otherwise render as a bare "driver exited 1" for every case with no cause named.
 */
// REFACTOR:grounded (#320, plan597): the delivered engine has a distinct identity and cache.
/** Maintainer build with recorded dependency overrides and protocol 1 presentation-group generation. */
export const ENGINE_JAR_SOURCE = {
  buildId: "cqf-definition-dcac972f-normalized-cache-quantity-units-20261101",
  upstreamBase: "feature-definition-based-population",
  sourceCommit: "dcac972fc38bc9a29aae2c662dfb5c4917d27234",
  url: "https://github.com/alphora/clinical-reasoning-language/releases/download/engine-dcac972f-normalized-cache-quantity-units-20261101/cqf-fhir-cr-cli-definition-dcac972f-normalized-cache-quantity-units-20261101.jar",
  sha256: "2ee7aa8ea7e76b0cf10cac558fc123d4326491087ae905f65b74f9354947b8fa",
  cacheRelativePath: ".cache/crl/engines/cqf-fhir-cr-cli-definition-dcac972f-normalized-cache-quantity-units-20261101.jar",
} as const;

/** One identified cache location; never replace or discover an upstream Maven artifact. */
export function defaultEngineJarPath(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const home = env.HOME ?? env.USERPROFILE;
  if (!home) return undefined;
  const candidate = path.join(home, ...ENGINE_JAR_SOURCE.cacheRelativePath.split("/"));
  return existsSync(candidate) ? candidate : undefined;
}

/** Shared acquisition guidance for CLI, MCP schema and runtime refusals. */
export function engineJarHelp(): string[] {
  return [
    `build: ${ENGINE_JAR_SOURCE.buildId} (CRL-maintained; upstream base ${ENGINE_JAR_SOURCE.upstreamBase})`,
    `download: ${ENGINE_JAR_SOURCE.url}`,
    `sha256: ${ENGINE_JAR_SOURCE.sha256} (default; supply a hash only for a different engine build)`,
    `cache: <home>/${ENGINE_JAR_SOURCE.cacheRelativePath}; omit jarPath after placing it here`,
    "Use the -cli artifact; a plain cqf-fhir-cr library jar will not launch.",
  ];
}

/** Fetch to the distinct cache; the producer verifies the pinned hash before every launch. */
export function engineJarFetchCommand(): string {
  return `curl -fL --create-dirs -o "$HOME/${ENGINE_JAR_SOURCE.cacheRelativePath}" "${ENGINE_JAR_SOURCE.url}"`;
}

export const LAUNCHER_ENTRY = "org/springframework/boot/loader/launch/PropertiesLauncher.class";

export type JarVerification =
  | { ok: true; sha256: string; hasLauncher: boolean }
  | { ok: false; reason: "missing" | "not-a-file" | "sha-mismatch"; actualSha256?: string };

/**
 * Verify the producer jar BEFORE EVERY LAUNCH, not once at download.
 *
 * ⚠ An atomic download-then-rename prevents a TRUNCATED jar masquerading as complete. It does not
 * prevent a wrong or substituted one, and it says nothing about a file that changed after it landed.
 * Hashing at launch is what makes "the jar we tested" and "the jar we ran" the same claim.
 */
export function verifyJar(jarPath: string, expectedSha256: string): JarVerification {
  if (!existsSync(jarPath)) return { ok: false, reason: "missing" };
  if (!statSync(jarPath).isFile()) return { ok: false, reason: "not-a-file" };
  // REFACTOR:grounded: verify every reservation, including a warm worker, in one bounded pass.
  // ZIP entry names are stored uncompressed. A name may span even several short reads.
  const marker = Buffer.from(LAUNCHER_ENTRY);
  const chunkSize = 256 * 1024;
  const buffer = Buffer.allocUnsafe(chunkSize + marker.length - 1);
  const hash = createHash("sha256");
  let hasLauncher = false;
  const fd = openSync(jarPath, "r");
  try {
    const opened = fstatSync(fd);
    if (!opened.isFile()) return { ok: false, reason: "not-a-file" };
    const size = opened.size;
    let position = 0, carry = 0;
    while (position < size) {
      const count = readSync(fd, buffer, carry, Math.min(chunkSize, size - position), position);
      if (!count) throw new Error("Engine JAR ended during verification.");
      const end = carry + count;
      hash.update(buffer.subarray(carry, end));
      position += count;
      if (hasLauncher) continue;
      hasLauncher = buffer.subarray(0, end).includes(marker);
      carry = hasLauncher ? 0 : Math.min(marker.length - 1, end);
      buffer.copyWithin(0, end - carry, end);
    }
    if (fstatSync(fd).size !== size) throw new Error("Engine JAR size changed during verification.");
  } finally {
    closeSync(fd);
  }
  const actual = hash.digest("hex");
  if (actual !== expectedSha256.toLowerCase()) {
    return { ok: false, reason: "sha-mismatch", actualSha256: actual };
  }
  return { ok: true, sha256: actual, hasLauncher };
}

/**
 * The kill command for a JVM that must die.
 *
 * ⚠ ON WINDOWS A BARE `kill()` ORPHANS THE CHILD'S CHILDREN. The engine spawns helpers; killing only the
 * direct child leaves a JVM holding memory with nothing supervising it — which is the crash scenario
 * again, minus the process that would have reported it. `/T` is the tree.
 */
export const killTreeCommand = (
  pid: number,
  isWindows: boolean,
): { cmd: string; args: string[] } =>
  isWindows
    ? { cmd: "taskkill", args: ["/pid", String(pid), "/T", "/F"] }
    : { cmd: "kill", args: ["-KILL", String(-pid)] };

/**
 * Keep the TAIL of a stream, not the head.
 *
 * A truncated-from-the-front capture loses the stack trace and keeps the banner — exactly backwards for
 * diagnosis, since the interesting output of a failing run is last.
 */
export function capTail(chunks: readonly Buffer[], maxBytes: number): string {
  const all = Buffer.concat(chunks as Buffer[]);
  if (all.length <= maxBytes) return all.toString("utf8");
  return `…[${all.length - maxBytes} bytes elided]…\n${all.subarray(all.length - maxBytes).toString("utf8")}`;
}

/**
 * SingleFlight is a refusal-based guard for callers choosing one active operation.
 * Native worker pools separately bound queued jobs and aggregate JVM heap capacity.
 * Every native process still needs an explicit heap bound; unbounded heaps crashed a machine.
 */
export class SingleFlight {
  private held = false;
  tryAcquire(): boolean {
    if (this.held) return false;
    this.held = true;
    return true;
  }
  /** ⚠ Release only after the process tree is CONFIRMED dead — not when the timeout merely fired. */
  release(): void {
    this.held = false;
  }
  get busy(): boolean {
    return this.held;
  }
}

/**
 * The working directory for a run. NEVER inside `packages/**`: sibling sessions share this working tree,
 * and scratch under a package pollutes their test gate.
 */
export function assertSafeWorkingDir(dir: string, repoRoot: string): void {
  const rel = path.relative(repoRoot, path.resolve(dir));
  if (!rel.startsWith("..") && rel.split(path.sep)[0] === "packages") {
    throw new Error(
      `Refusing to run a producer inside packages/ ("${dir}") — scratch there pollutes other sessions' test gate.`,
    );
  }
}

/** Validate before emission or native launch; Node timers must not overflow to 1ms. */
export function resultBounds(bounds: JvmBounds = DEFAULT_BOUNDS, caseTimeoutMs?: number): JvmBounds {
  const value = { ...bounds, batchTimeoutMs: caseTimeoutMs ?? bounds.batchTimeoutMs };
  for (const [name, n] of Object.entries(value)) {
    const max = name === "maxCapturedBytes" ? 268435456 : 2147483647;
    if (!Number.isSafeInteger(n) || n <= 0 || n > max) throw new Error(`${name} must be an integer from 1 to ${max}.`);
  }
  return value;
}
