# Attach existing Medical Validation flags to one policy

Spaces can run this utility once on each policy the operator names. Installing the extension never runs it. No policies are selected by default. Use an idle, writable policy checkout with a clean flag store so the operator can inspect or undo the diff. The tool neither commits nor pushes.

## Prepare the utility

Use the pinned CRL checkout with the release dependencies and core build already present. From the repository root run the following command. Only the generated file and Node.js 22 are needed at the destination.

```sh
npm exec --offline -- esbuild scripts/link-mv-flags.ts --platform=node --bundle --alias:jsonc-parser=jsonc-parser/lib/esm/main.js --outfile=tmp/link-mv-flags.cjs
```

Check the supplied SHA-256 if using a prebuilt copy. This file travels separately from the VSIX and SDK.

## Preview before making changes

Supply the absolute directory containing the policy's own `package.json` and `src`. A parent directory, wildcard or second policy argument cannot select a batch.

```sh
node link-mv-flags.cjs --policy "/absolute/path/to/one-policy"
```

Read the JSON report. The utility uses the current CRL anchor and the evaluated CEL routes. A candidate means the current example visits that question or node. It cannot establish which example a reviewer originally had open.

- `unique` proposes a link for an open validation flag only when exactly one case in the full inventory matches and that case is on the active MV list. For legacy policies the MV examples come from the MV folder. Case IDs must be stable.
- `explicit-only` requires a deliberate choice even with one match. This protects resolved and approved flags and wording requests from automatically retaining a case on the list. If several examples match, leave the flag unlinked unless its intended case is known.
- `ambiguous` lists every candidate and the eligible subset in `selectedCandidates`. Even one eligible case needs a deliberate choice when other examples reach the same anchor. Leave it unlinked if the flag is meant to be shared or the intended case is unknown.
- `outside-selection`, `no-match`, `broad-anchor`, `already-linked` and `extraction` are left alone. A flag on an entire decision or library has no particular node to match.

If needed, repeat the preview with one `--link FLAG_ID=CASE_ID` per reviewed choice. Only cases in that flag's `selectedCandidates` are eligible. For example, on a **disposable** Bleph demo copy with the case link removed from the demo flag, use the following command.

```sh
node link-mv-flags.cjs --policy "/absolute/path/to/demo-copy" --link mv-ptosis-demo=ptosis-mrd-met
```

## Apply the reviewed plan

Check **all** proposed links, including unique matches. Use the same command and options, adding `--apply` with the exact `review` digest from that preview. The digest binds the policy path, case IDs, selection, original flag records and proposed results.

```sh
node link-mv-flags.cjs --policy "/absolute/path/to/demo-copy" --link mv-ptosis-demo=ptosis-mrd-met --apply REVIEW_HASH
```

Inspect `written` and the Git diff under `src/medical-validation/flags`. Only `fields.mv-case-id` and, for a case already owned exclusively by automatic flag additions, `fields.mv-case-added` can be added. The operation preserves clinical content, case lists, verdicts, timestamps, status and existing links. A link keeps the case on the review list while the flag exists.

Each file is replaced atomically. Multiple files do not form a transaction. A nonzero exit means stop and inspect the error and any files in `written`. After an interruption, check for leftover `<flag>.json.<uuid>.tmp` files from this run. Run a fresh preview without prior choices, review the remaining candidates and reapply only the remaining links. A successful run can leave ambiguous or otherwise ineligible flags unlinked. Run the plain preview again to verify the result. Keep reports in the same access boundary as the policy.
