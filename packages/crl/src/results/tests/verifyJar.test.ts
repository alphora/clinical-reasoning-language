// REFACTOR:grounded: each reservation verifies all current bytes without a JAR-sized allocation.
import { createHash } from "node:crypto";
import { appendFileSync, closeSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LAUNCHER_ENTRY, verifyJar } from "../spawn";

const io = vi.hoisted(() => ({
  limit: Infinity, bytes: 0, largest: 0, beforeRead: undefined as (() => void) | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const fs = await importOriginal<typeof import("node:fs")>();
  return {
    ...fs,
    openSync: vi.fn(fs.openSync),
    closeSync: vi.fn(fs.closeSync),
    readFileSync: vi.fn(fs.readFileSync),
    readSync(fd: number, buffer: Buffer, offset: number, length: number, position: number) {
      expect(offset + length).toBeLessThanOrEqual(buffer.length);
      io.beforeRead?.();
      io.largest = Math.max(io.largest, buffer.length);
      const count = fs.readSync(fd, buffer, offset, Math.min(io.limit, length), position);
      io.bytes += count;
      return count;
    },
  };
});

const sha = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const marker = Buffer.from(LAUNCHER_ENTRY);
const chunkSize = 256 * 1024;
let jar: string;
beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(io, { limit: Infinity, bytes: 0, largest: 0, beforeRead: undefined });
  jar = path.join(mkdtempSync(path.join(tmpdir(), "crl-stream-")), "engine.jar");
});
afterEach(() => rmSync(path.dirname(jar), { recursive: true, force: true }));

it.each([7, marker.length - 1])("carries %i marker bytes and hashes the entire trailer on every call", split => {
  const bytes = Buffer.alloc(3 * chunkSize + 1);
  marker.copy(bytes, chunkSize - split);
  const expected = sha(bytes);
  writeFileSync(jar, bytes);
  expect(verifyJar(jar, expected.toUpperCase())).toEqual({ ok: true, sha256: expected, hasLauncher: true });
  expect(io.bytes).toBe(bytes.length);
  expect(io.largest).toBeLessThanOrEqual(chunkSize + marker.length - 1);
  expect(readFileSync).not.toHaveBeenCalled();
  bytes[bytes.length - 1] = 1;
  writeFileSync(jar, bytes);
  expect(verifyJar(jar, expected)).toEqual({ ok: false, reason: "sha-mismatch", actualSha256: sha(bytes) });
  expect(io.bytes).toBe(2 * bytes.length);
  expect(closeSync).toHaveBeenCalledTimes(2);
});

it("handles many short reads without hashing the overlap twice", () => {
  io.limit = 3;
  writeFileSync(jar, marker);
  expect(verifyJar(jar, sha(marker))).toEqual({ ok: true, sha256: sha(marker), hasLauncher: true });
  expect(io.bytes).toBe(marker.length);
});

it("never completes a marker from stale bytes after a one-byte final read", () => {
  const bytes = Buffer.alloc(chunkSize + 1);
  marker.copy(bytes, chunkSize - 9, 0, 10);
  marker.copy(bytes, marker.length, 10);
  writeFileSync(jar, bytes);
  expect(verifyJar(jar, sha(bytes))).toEqual({ ok: true, sha256: sha(bytes), hasLauncher: false });
});

it("retains empty-file behavior", () => {
  const empty = Buffer.alloc(0);
  writeFileSync(jar, empty);
  expect(verifyJar(jar, sha(empty))).toEqual({ ok: true, sha256: sha(empty), hasLauncher: false });
});

it("refuses a growing file and closes the descriptor", () => {
  writeFileSync(jar, marker);
  io.beforeRead = () => appendFileSync(jar, "x");
  expect(() => verifyJar(jar, sha(marker))).toThrow(/size changed/);
  expect(closeSync).toHaveBeenCalledOnce();
});

it("propagates failed reads, closes only opened files and refuses premature EOF", () => {
  writeFileSync(jar, marker);
  vi.mocked(openSync).mockImplementationOnce(() => { throw new Error("open failed"); });
  expect(() => verifyJar(jar, sha(marker))).toThrow("open failed");
  expect(closeSync).not.toHaveBeenCalled();
  io.limit = 0;
  expect(() => verifyJar(jar, sha(marker))).toThrow(/ended during verification/);
  io.limit = 1;
  io.beforeRead = () => { if (io.bytes) throw new Error("read failed"); };
  expect(() => verifyJar(jar, sha(marker))).toThrow("read failed");
  expect(closeSync).toHaveBeenCalledTimes(2);
});
