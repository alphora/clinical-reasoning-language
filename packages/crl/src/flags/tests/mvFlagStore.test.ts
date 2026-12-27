// #212/#230 flags→MV — the flag STORE IO (per-flag files under `medical-validation/flags/`). (Ported node:test → jest, disc 248.)
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { flagStoreDir, legacyFlagStoreDir, hasLegacyFlagStore, loadFlags, saveFlag, removeFlag, readFlagCaseRequirements } from "../mvFlagStore";
import type { MvFlag } from "../mvFlag";

const mkFlag = (id: string, over: Partial<MvFlag> = {}): MvFlag =>
  ({
    schemaVersion: 1, id, category: "validation", tag: "validation-concern", gist: `g-${id}`,
    status: "open", fields: {}, anchor: { scope: "library", name: "L", label: "lib" }, createdAt: "2026-07-13T00:00:00.000Z", ...over,
  }) as MvFlag;
const tmp = () => mkdtempSync(join(tmpdir(), "mvflagstore-"));

test("flag requirements preserve every linked record and deduplicate case IDs in store order before list creation", () => {
  const root = tmp(), dir = join(root, "src/medical-validation/flags");
  expect(readFlagCaseRequirements(root).ok).toBe(false);
  mkdirSync(join(root, "src/provenance"), { recursive: true });
  expect(readFlagCaseRequirements(root)).toEqual({ ok: true, caseIds: [], flags: [] });
  const flags = (["approved", "resolved", "open", "fixed"] as const).map((status, i) =>
    mkFlag("f" + i, { status, fields: { "mv-case-id": ["z", "z", "a", "unknown"][i], "mv-case-added": "true", ref: "keep" } }));
  for (const flag of [...flags].reverse()) saveFlag(dir, flag);
  saveFlag(dir, mkFlag("other"));
  saveFlag(dir, mkFlag("ke", {category:"extraction", tag:"customer-confirmable"}));
  expect(readFlagCaseRequirements(root)).toEqual({ ok: true, caseIds: ["z", "a", "unknown"], flags });
  expect(existsSync(join(root, "src/cel/mv/selected.json"))).toBe(false);
  expect(existsSync(join(root, "src/medical-validation/case-examples/selected.json"))).toBe(false);
  saveFlag(join(root, ".crl/flags"), mkFlag("stranded"));
  expect(readFlagCaseRequirements(root)).toMatchObject({ ok: false, reason: expect.stringContaining("legacy") });
});

test("one bad flag prevents a partial requirements list", () => {
  const root = tmp(), dir = join(root, "src/medical-validation/flags");
  mkdirSync(join(root, "src/provenance"), { recursive: true });
  saveFlag(dir, mkFlag("good", {fields: {"mv-case-id": "a"}}));
  for (const fields of [{"mv-case-id": 1}, {"mv-case-id": " "}, {"mv-case-id": "k1"}, {"mv-case-added":"true"}, {"mv-case-id":"a","mv-case-added":true}]) {
    writeFileSync(join(dir, "broken.json"), JSON.stringify({...mkFlag("broken"), fields}));
    expect(loadFlags(dir).flags.map(f=>f.id)).toEqual(["broken","good"]);
    const checked = loadFlags(dir,{checkCaseLinks:true});
    expect(checked.flags.map(f=>f.id)).toEqual(["broken","good"]);
    expect(checked.warning).toContain("broken.json");
    const result = readFlagCaseRequirements(root);
    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining("broken.json") });
    expect(result).not.toHaveProperty("caseIds");
  }
  writeFileSync(join(dir, "broken.json"), "{");
  expect(readFlagCaseRequirements(root).ok).toBe(false);
});

test("loadFlags: a missing dir → empty, NO warning (a fresh policy)", () => {
  const r = loadFlags(join(tmp(), "does-not-exist"));
  expect(r).toEqual({ flags: [] });
});

test("saveFlag → loadFlags: per-flag files round-trip; each flag is its own <id>.json", () => {
  const d = tmp();
  saveFlag(d, mkFlag("a"));
  saveFlag(d, mkFlag("b", { status: "resolved" }));
  expect(existsSync(join(d, "a.json")) && existsSync(join(d, "b.json"))).toBe(true);
  const r = loadFlags(d);
  expect(r.warning).toBeUndefined();
  expect(r.flags.map((f) => f.id).sort()).toEqual(["a", "b"]);
  expect(r.flags.find((f) => f.id === "b")!.status).toBe("resolved");
});

test("saveFlag: overwrites the same id atomically (no leftover .tmp)", () => {
  const d = tmp();
  saveFlag(d, mkFlag("a", { gist: "first" }));
  saveFlag(d, mkFlag("a", { gist: "second" }));
  const r = loadFlags(d);
  expect(r.flags.length).toBe(1);
  expect(r.flags[0].gist).toBe("second");
  expect(readdirSync(d).some((f) => f.endsWith(".tmp"))).toBe(false);
});

test("removeFlag: deletes the file; idempotent on a missing id", () => {
  const d = tmp();
  saveFlag(d, mkFlag("a"));
  removeFlag(d, "a");
  expect(existsSync(join(d, "a.json"))).toBe(false);
  removeFlag(d, "a");
  removeFlag(d, "never");
});

test("loadFlags: ignores stray non-.json files (a crash-residue .tmp, editor junk) with NO warning", () => {
  const d = tmp();
  saveFlag(d, mkFlag("a"));
  writeFileSync(join(d, "a.json.999.tmp"), "partial", "utf8");
  writeFileSync(join(d, "notes.txt"), "hi", "utf8");
  writeFileSync(join(d, ".DS_Store"), "x", "utf8");
  const r = loadFlags(d);
  expect(r.flags.length).toBe(1);
  expect(r.warning).toBeUndefined();
});

test("loadFlags: a file whose basename ≠ its record id is REJECTED with a warning (identity contract)", () => {
  const d = tmp();
  writeFileSync(join(d, "a.json"), JSON.stringify(mkFlag("b")), "utf8");
  const r = loadFlags(d);
  expect(r.flags.length).toBe(0);
  expect(r.warning).toBeTruthy();
  expect(r.warning).toMatch(/a\.json/);
});

test("loadFlags: a record with an unsafe id (path traversal) is REJECTED with a warning", () => {
  const d = tmp();
  writeFileSync(join(d, "evil.json"), JSON.stringify(mkFlag("../../escape")), "utf8");
  const r = loadFlags(d);
  expect(r.flags.length).toBe(0);
  expect(r.warning).toBeTruthy();
});

test("saveFlag/removeFlag: refuse an unsafe id (defense in depth — never join() a `../x`)", () => {
  const d = tmp();
  expect(() => saveFlag(d, mkFlag("../../x"))).toThrow(/unsafe id/);
  expect(() => removeFlag(d, "../../x")).toThrow(/unsafe id/);
});

test("loadFlags: an invalid/malformed record is NOT dropped silently — it sets a WARNING (→ the caller blocks the gate)", () => {
  const d = tmp();
  saveFlag(d, mkFlag("good"));
  writeFileSync(join(d, "broken.json"), "{ not json", "utf8");
  writeFileSync(join(d, "wrong.json"), JSON.stringify({ id: "wrong" }), "utf8");
  const r = loadFlags(d);
  expect(r.flags.length).toBe(1);
  expect(r.flags[0].id).toBe("good");
  expect(r.warning).toBeTruthy();
  expect(r.warning).toMatch(/broken\.json/);
  expect(r.warning).toMatch(/wrong\.json/);
});

test("flagStoreDir: a path not inside a policy src/ → undefined (mirrors medicalValidationSidecarPath)", () => {
  expect(flagStoreDir(join(tmpdir(), "nowhere", "x.cel"))).toBeUndefined();
});

// @kit review-flags:tracked-store-location
test.each([['provenance', 'cel'], ['crl', 'cel']])("flagStoreDir resolves the tracked store with layout %j", (...dirs) => {
  const root = tmp();
  const src = join(root, "src");
  for (const dir of dirs) mkdirSync(join(src, dir), { recursive: true });
  const dir = flagStoreDir(join(src, "cel", "policy.cel"));
  expect(dir).toBe(join(src, "medical-validation", "flags"));
  saveFlag(dir!, mkFlag('layout-write'));
  expect(loadFlags(dir!).flags.map(f=>f.id)).toEqual(['layout-write']);
});

test.each(['crl', 'cel'])("flagStoreDir rejects an incomplete %s-only layout", dir => {
  const src=join(tmp(), 'src'); mkdirSync(join(src, dir), {recursive:true});
  expect(flagStoreDir(join(src, dir, 'policy.cel'))).toBeUndefined();
});

const mkPolicySrc = (): { root: string; src: string; cel: string } => {
  const root = tmp();
  const src = join(root, "src");
  mkdirSync(join(src, "provenance"), { recursive: true }); // findPolicySrc marker: a `src/` with a `provenance/` child
  return { root, src, cel: join(src, "cel", "policy.cel") };
};

test("legacyFlagStoreDir: #230 — points at `<artifactRoot>/.crl/flags` (the OLD, untracked location this code no longer reads)", () => {
  const { root, cel } = mkPolicySrc();
  expect(legacyFlagStoreDir(cel)).toBe(join(root, ".crl", "flags"));
  expect(legacyFlagStoreDir(join(tmpdir(), "nowhere", "x.cel"))).toBeUndefined();
});

test("hasLegacyFlagStore: #230 — a clean policy (no old dir) → not present; records at the old location → present (incl. resolved)", () => {
  const { cel } = mkPolicySrc();
  expect(hasLegacyFlagStore(cel)).toEqual({ present: false, count: 0 }); // the common case — nothing to migrate
  const legacy = legacyFlagStoreDir(cel)!;
  saveFlag(legacy, mkFlag("old-open"));
  saveFlag(legacy, mkFlag("old-resolved", { status: "resolved" })); // resolved counts — the audit trail still needs moving
  const r = hasLegacyFlagStore(cel);
  expect(r.present).toBe(true);
  expect(r.count).toBe(2);
});

test("hasLegacyFlagStore: #230 — an unreadable/corrupt old record → present (absence can't be established safely)", () => {
  const { cel } = mkPolicySrc();
  const legacy = legacyFlagStoreDir(cel)!;
  mkdirSync(legacy, { recursive: true });
  writeFileSync(join(legacy, "broken.json"), "{ not json", "utf8");
  const r = hasLegacyFlagStore(cel);
  expect(r.present).toBe(true);
  expect(r.warning).toBeTruthy();
});
