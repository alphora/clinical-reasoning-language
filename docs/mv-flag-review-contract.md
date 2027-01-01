# Flag questions and change reports

CRL 6.4.46 introduced structured questions and artifact-local change summaries. Pipeline producers must check the MCP schema and SDK exports in their pinned toolchain for these capabilities.

## When Nautilus deletes a flagged question

CRL 6.4.65 adds `crl-reassign-mv-flags`. The Nautilus agent runs it on the updated candidate after preparing the regression cases and MV lists, before SaveCodify.

```sh
crl-reassign-mv-flags --project <candidate-root> --apply --json
```

CRL looks up a deleted question’s MV flag by its saved `mv-case-id`. It replaces the flag’s `anchor` with the terminal occurrence reached by that case in the current policy. A reviewer can open the same flag on that node. The ID, case link, description, history and status stay intact. A live anchor stays where it is, even if the case’s result changes.

SaveCodify runs a read-only check against the files it will deliver.

```sh
crl-reassign-mv-flags --project <delivery-root> --check --json
```

The root contains the policy’s `package.json`, CRL, regression CEL, MV lists and flag store under `src/medical-validation/flags/`. The check resolves each stored anchor against the current policy. It never chooses a terminal or predicts whether a case can repair a flag.

Starting with 6.4.76, both modes report `historyIds` and `anchorMoves` alongside `orphanIds` and `moves` on exits 0 and 2. History IDs are unique, sorted by ASCII flag ID and disjoint from blocking IDs. The file for each ID is `src/medical-validation/flags/<id>.json`. Neither mode rewrites a historical flag. The policy’s flag list still opens its original target details. Reopening the flag makes a missing target block again.

History requires a version 1 validation flag (the legacy default when category is absent), literal status `resolved`, neither `mv-case-id` nor `mv-case-added` in `fields`, and a decision occurrence with an address and signature. The named decision must be gone or both the address and exact signature must be absent from that decision. A different occupant at the old address, a surviving signature elsewhere in the decision or an ambiguous owner prevents the exception. Broad anchors, concept anchors, specialized edit requests and other statuses keep their existing checks.

The history check examines only the candidate. For new matched runs, SaveCodify must independently verify each history file byte for byte against both the original staged and current canonical file, including unchanged status and absent links. If either comparison is missing or fails, stop the save. Never resolve an active flag or strip its link to make it qualify. Retained runs keep their original tool versions.

### Open flags on retired or split concepts

Use both options together on a disposable copy of the candidate with the original flags restored. Supply the trusted original policy root and the authorized map.

```sh
crl-reassign-mv-flags --project <copy> --apply --json --original-project <original> --anchor-map <map.json>
```

```json
{
  "schemaVersion": 1,
  "entries": [
    {"flagId":"f","originalSha256":"<lowercase SHA-256 of original file bytes>","kind":"retired"},
    {"flagId":"g","originalSha256":"<lowercase SHA-256 of original file bytes>","kind":"split","replacements":["A","B"]}
  ]
}
```

Each ID must occur once and match a byte-identical, ordinary version 1 concept flag with literal status `open`, validation or extraction ownership and neither case field. CRL checks the original local declaration and library, including any durable ID. The original concept must be gone. The library must survive unambiguously.

Retirement places the flag on that library. A split needs one `when` in the library with just the two distinct named local concepts joined by `and` or `or`, in either order. CRL derives the signed occurrence from the source tree. Both moves preserve the original label and every field outside `anchor`. A map cannot supply an arbitrary target or move a live flag.

On success, `anchorMoves` reports one `{flagId, kind, from, to}` per mapped move in ASCII flag ID order, separate from case-linked moves and history. It is empty without a map, on a plain check and on exit 2. SaveCodify independently replays the authorized map, compares the exact output files and checks the final delivery with plain `--check`. A successful check proves current placement only. Discard the disposable copy on any failure.

### Approved repairs to older flags

<!-- REFACTOR:grounded: exact source placement and explicit targets for anchor-only repair. -->
CRL 6.4.77 adds two entries to the same command. Use map version 2 when a batch includes either repair. Retain earlier split and retirement entries in the cumulative map. The flag file version stays at 1. Keep version 1 maps on existing runs.

```json
{
  "schemaVersion": 2,
  "entries": [
    {
      "kind": "legacy-concept-rename", "flagId": "a", "originalSha256": "<original file SHA-256>",
      "from": {"library":"Former","name":"Prior question"},
      "to": {"library":"Policy","name":"Other"}
    },
    {
      "kind": "occurrence-to-decision", "flagId": "c", "originalSha256": "<original file SHA-256>",
      "from": {"library":"Policy","name":"D","occurrenceKey":"when[0]~Policy:Answer"},
      "to": {"library":"Policy","name":"D"}
    }
  ]
}
```

Pipeline must bind the exact approved entries, original revision, file digests and checker independently of the editable map. Use the full flag ID and lower-case SHA-256 of the original file. Both repairs require ordinary validation or extraction flags without either case field. Both retain every byte outside the anchor. The report uses the same sorted `anchorMoves` with complete anchors. Replay from restored original files, then compare delivered bytes and check placement.

- A rename updates only the library and name of an open or resolved concept flag without an entity ID. The label stays unchanged. The previous concept must be absent in the candidate. If it was already missing in the original, require independent approval of the earlier repair before launch. A surviving declaration ID must belong to the unique local target.
- A move to the whole decision requires an open flag. Copy the exact signed key from the original flag. It must resolve on the original source and lose that placement on the candidate. The same local decision must still be unique. CRL removes the key and sets the label to the decision name.

An invalid entry stops the batch before any writes. These repairs neither infer a case link nor change flag status.

| Exit | Meaning |
| --- | --- |
| 0 | No blocking targets remain. Check reports no moves. Apply reports each case-linked move with `flagId`, `caseId`, `from` and `to`. A clean rerun without a map has no moves. |
| 2 | Stop the save and report `orphanIds`. If apply cannot place every blocking orphan, it reports the original blocking IDs, returns no moves and leaves the files unchanged. |
| 1 | Invalid input or a read/write error. Stop and inspect `error` before retrying. Each flag file is saved atomically. |

## Structured questions

`create_flag` accepts optional top-level plain-text `question`, `sourceReference`, and `sourceQuote`. Use the short `title` for the flag list/header, `question` for the succinct question to MV, the actual document/section/page in `sourceReference`, and the actual quotation in `sourceQuote`. Put interpretation, alternatives and consequences in supporting `description`. Missing source is disclosed in description; a quote is never invented. Multiple citations can be accurately labeled in these text fields.

The three fields are trimmed at their edges; blank values are omitted. Newlines, punctuation and quotation marks are preserved. Authoring rejects non-string values and misplaced `fields.question`, `fields.sourceReference`, or `fields.sourceQuote`. `fields.ref` keeps its existing issue-reference meaning. Existing flags remain readable and retain their ids, statuses, gist, descriptions and schema versions. There is no automatic extraction or migration of legacy descriptions. On disk, null optional context is treated as absent; nulling a previously authored field still conflicts with a retry carrying that content; other malformed non-string context uses the existing store-warning path.

Exact structured retries return the actual existing record with `deduped: true`. Different structured content contributes to generated creation keys. A matching stored key whose structured content differs returns `success: false`, `reason: "content-conflict"`, the existing `id` and full `flag` record, and an actionable message without changing that record. This includes a record externally edited after its creation. A structured regeneration matching an open legacy concern also returns this conflict instead of silently duplicating or upgrading it. Read and retain the existing record; report the proposed revision for its owner to review. There is currently no MCP amendment operation, so this is a disclosed limitation rather than a claimed update. Do not resolve an unanswered flag merely to recreate it with structured fields. The existing legacy question remains usable and answerable without upgrading it.

Legacy Description remains mutable detail outside retry identity: a retry with a different description returns the actual persisted record without overwriting it. Inspect the returned record; `create_flag` is not an amend operation. This behavior remains unchanged. Closed records retain the existing re-add behavior. The cockpit's explicit human Add flag action continues to create independent flags; it shares validation/building, not the MCP retry lookup.

Answer Flag copies a structured question, its source and supporting context into the new MV answer description. With none of the three structured fields, the exact legacy copy behavior is preserved. Answer records retain the captured full question revision and a separate host-owned `ke-content-revision` fingerprint that excludes status/timestamps/link bookkeeping and issue-reference metadata. MV displays when a linked answer concerns different current question content. Neither old records nor human review statuses are rewritten. Reserved correlation fields cannot be authored through create_flag.

## Artifact-local change summaries

SDK exports:

The same generated JSON Schema is also shipped as `dist/flag-change-summary.schema.json` in both the SDK and VSIX. Producers can validate against this file without assuming the Codespace separately installs the SDK. The build generates it from the runtime schema and copies that exact contract into the extension.

- `flagChangeSummarySchema` and `validateFlagChangeSummary(value)` for runtime validation.
- `flagChangeSummaryJsonSchema` for producer-side JSON Schema validation (draft 7).
- `FlagChangeSummary`, `FlagChangeItem`, and `FlagChangeEvidence` types.

The pipeline writes `src/medical-validation/change-summaries/<runId>.json` **before** the existing final candidate consultation, native inspection and frozen delivery manifest. The verified existing medical-validation scope already captures this path. Write for nurses and informaticists: report the actual prior state and implemented outcome, including partial changes and remaining limitations, or the reason no change was implemented. Do not fabricate a report for initial authoring without selected MV work. `runId` is a producer-chosen filename token, never a claimed platform run ID. `beforeCommit` is the actual full prior source Git SHA. This reporting is not an approval, a change in flag status, or an authorization to modify excluded concerns. Initial authoring without prior flag work does not fabricate a rerun summary.

Version 1 shape:

```typescript
{
  schemaVersion: 1,
  runId: string,       // 1–128 ASCII letters, digits, underscores or hyphens; exact filename match
  recordedAt: string, // UTC ISO timestamp of summary creation, e.g. 2026-11-01T12:00:00.000Z
  beforeCommit: string, // full lowercase Git SHA (40 or 64 hex digits)
  items: [{
    flagIds: string[], // originating selected flags; existing safe flag-id alphabet
    priorState: string,
    requestedChange: string,
    implementedChange: string, // OR notImplementedReason: string; exactly one
    affectedTargets: [{scope: "concept" | "decision" | "library", name: string,
      label: string, library?: string, entityId?: string, occurrenceKey?: string}],
    evidence: [{label: string, path: string, sha256: string}]
  }]
}
```

Items, flagIds and affectedTargets are nonempty; text must be nonblank. Evidence may be empty, without implying evidence exists. Every supplied evidence reference has a lowercase 64-hex SHA-256 and a forward-slash artifact-relative file path under `src/` or `tests/`. No absolute paths, URLs, traversal, backslashes, controls or tmp-only references. Prefer run-specific retained evidence files inside the delivered MV scope. References to mutable generated files become unavailable if later runs overwrite their bytes.

A file cannot embed the SHA of the commit that contains that file. The actual SaveCodify delivery SHA and final immutable evidence-ref binding stay in post-delivery run evidence. Never label planned evidence-ref publication as already complete.

The MV flag drawer shows matching change reports newest recordedAt first (runId breaks ties). The flag's Description carries the request. Each visible Changes section has its recorded date, Before and After (or Not implemented with the actual reason), affected nodes and evidence buttons. These user-facing details stay outside the collapsed technical Details section. There is no separate Requested change row; `requestedChange` remains a required JSON field for compatibility and supplies a Description fallback only when the flag has no Description. Rendering never edits the saved flag. Internal Type/Workflow, source reference, exact target/flag IDs, report filename and prior source Git revision stay in Details. The report filename token is not presented as a Nautilus run ID. The flag's own review status stays independent. Summary absence is normal; invalid, oversized, unreadable or unresolvable summaries produce informational notices and never hide flags or change completion gates. A bounded notice distinguishes folder-wide read problems from missing references in the selected flag's summaries. Parsed summaries are reused until a file event or policy change invalidates them; rapid summary events are coalesced. Summary JSON limits are 1 MiB per file, 16 MiB aggregate and 512 directory entries.

Evidence buttons contain only render-scoped opaque keys. At opening, the host rechecks selected artifact/flag, realpath containment, regular-file status and SHA-256 using streamed asynchronous reads, with a 64 MiB evidence limit. Missing, changed or oversized evidence is unavailable for that historical run. An existing dirty text buffer must be saved or reverted before opening verified evidence. File events, drawer refreshes and policy changes invalidate old keys. Verified files open through VS Code's default editor. No remote download, temporary evidence substitute or status mutation occurs.

The summary watcher is rooted at the existing src directory and uses a path-segment glob, which VS Code documents as recursive. User files.watcherExclude settings can suppress events. Explicitly opening/closing a flag or retargeting the policy invalidates the summary cache; installed-host watcher behavior remains part of UI qualification.

## Agent entry point

The released `authoring_kit` rule `review-flags` is the complete authoring contract, including KE field roles, MV reporting duties, schema-valid illustrative JSON for both outcomes and evidence rules. Retrieve it through `authoring_kit` entry/search; the `mv-wording-patches` entry includes it as a prerequisite. No private pipeline handoff or access to this repository document is required. The deterministic KE Updates app reports in its own view without rerunning an authoring agent or producing these agent reports. Manual MV status remains separate in either route.
