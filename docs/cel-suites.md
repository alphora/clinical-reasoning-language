# CEL for Medical Validation and regression

<!-- REFACTOR:grounded: one physical inventory, independent ordered lists and legacy split support. -->

## Policies with case lists

Keep all examples in `src/cel/regression/**/*.cel` under one policy with its own
`package.json`. Each case needs a unique frozen ID. Names can repeat across
files. Each file retains its library and its own facts. An invalid file or
duplicate ID prevents selection even when that case is outside both lists.

Create two regular UTF-8 files using the exact lowercase paths below.

- `src/cel/mv/default.json` holds the authored baseline used by Reset list.
- `src/medical-validation/case-examples/selected.json` holds the reviewer’s
  current selection within the Medical Validation save scope.

A UTF-8 BOM is accepted. Each file contains only these two fields.

```json
{"schemaVersion":1,"caseIds":["example-b","example-a"]}
```

Each list must be nonempty, ordered, and free of duplicates. Lists can
overlap and differ in order. IDs must resolve exactly once. A partial pair,
a linked list, a file larger than 2 MiB, or a mix with CEL files in `mv/`
is an error. Seed both lists before the first list-based native run.

`resolveCelSuite(project)` returns just the selected cases. Project folders
and physical regression files identify the same policy. The projected
files retain their regression-relative source paths. Emission and the
viewer use list order across files. `resolveCelSuite(project, "regression")`
returns the complete inventory once in physical order. Use
`projectCaseList(inventory, "default")` to inspect the baseline.
Provenance can link to any regression example using its frozen ID and
project-relative CEL path. Final review checks apply to the selection.

Keep the complete native regression output. A selected subset cannot
replace it through MV result production or retry. Older CRL versions
through 6.4.60 ignore the lists and can treat MV as empty. Upgrade the
tools before converting a policy.

### Edit the review list

After installing the complete verified results, use the CRL SDK to edit
`src/medical-validation/case-examples/selected.json`. Read the working list when the reviewer opens it.
Pass that original order and the desired new order in one call.

```ts
const opened = resolveCelSuite(policyRoot);
if (!opened.ok || !opened.suite.caseLists) throw Error("Open a policy with case lists.");
const expectedCaseIds = opened.suite.caseLists.selected;
const result = editSelectedCases(policyRoot, {
  expectedCaseIds,
  caseIds: [...new Set([...expectedCaseIds, caseToAdd])],
});
if (!result.ok) throw Error(result.reason);
```

To remove a case, filter it out of the desired list. To reorder cases, pass
their IDs in the new order. The list must retain at least one case. The
API checks both lists and requires a matching saved questionnaire and
response for each addition. You can remove or keep a case with missing
answers while reviewing other cases. It preserves unchanged bytes on a
no-op. It never generates results, changes the baseline or deletes history.
A case with a linked flag stays selected, even after approval or resolution.
Deleting the final flag releases that requirement. Baseline and manually added
cases keep their independent reasons for inclusion.

Before initializing or validating a list, call
`readFlagCaseRequirements(policyRoot)` from the CRL SDK. On success,
`caseIds` contains each explicitly linked case once in first-seen flag
filename order. `flags` contains the linked records, including their IDs,
status and `fields["mv-case-id"]`. An absent optional store under a valid
policy gives an empty list. An invalid record or a stranded legacy store
returns `{ ok: false, reason }`. Stop and reconcile that error before relying
on the list.

The read works before selection and does not filter by inventory. Compare
the required IDs with the verified cases and the preserved selection.
If a required case is missing, reconcile it in the source policy. Preserve
human-selected bytes and flag records during packaging. Pipeline still
checks coverage before delivery.

If the result code is `conflict`, reload and reconcile the reviewer’s choices.
For `busy`, wait for the other edit to finish. The API serializes cooperating
edits with `src/medical-validation/case-examples/.selected.lock` and replaces the list atomically.
An outside writer can still race the final comparison. Finish editing before
reprocessing, copying or packaging the policy. A crash or `lockWarning` may
leave a lock. Check for an active editor before clearing an abandoned lock.
An `ok` result with a warning means the edit succeeded.

### Upgrade an existing pair of lists

Use the updated authoring and MV tools together. With the policy closed,
move `src/cel/mv/selected.json` byte-for-byte to
`src/medical-validation/case-examples/selected.json` in the staged authoring copy.
Leave the baseline, saved forms, case IDs, flags and review history in place.
Preserve the working list on subsequent runs, including any cases the reviewer
added or removed. Verify its order and save the move in the same change.

MV can read the old pair but cannot edit the list until it is moved. If both
locations contain a selection, stop and reconcile them before saving. A missing
selection must be recovered from the existing policy, never reset silently.

### Upgrade a legacy policy

Finish saving reviews and close the policy. Run
`crl-upgrade-case-lists --project <legacy-policy> --out <new-parent> [--json]`.
The command stages a self-contained policy under its original folder name.
It leaves the original untouched. Use a private, unused output location
and keep both locations free of concurrent edits during conversion.

Every MV and regression case needs a unique frozen ID. The command seeds both
lists in legacy review order and moves the copied MV examples under
`src/cel/regression/mv/`. It keeps the existing regression cases, review
history, notes and flags. Non-CEL files remain at their original paths,
including notes under MV subfolders. It qualifies CEL links in active
`src/provenance/*.provenance.json` artifacts
and checks the local source and anchor hashes. Review reported unresolved
provisional references. Historic receipts keep their original bytes.
The standalone command requires local CRL libraries. It cannot convert
policies that rely on libraries from installed packages. Links, nested
packages, external sources and an existing regression/mv folder require
attention before conversion.

The copy excludes Git metadata, installed dependencies and old generated
case data and results. A failure after staging starts reports the partial
folder. Leave it out of the installation. Complete the qualification below
on the staged copy, including Pipeline's coverage and selection checks.
After acceptance, use the normal KELP lock and save process for managed
policies. Preserve the checkout and its Git metadata, keep dependencies
installed and retire superseded MV case files. Never swap the repository
directory with the staging copy.

### Saved questionnaires

List-based native regression uses the package `crl.date` and publishable
definitions. Canonical handoffs terminate locally on a private execution
copy. The delivered definitions retain their targets. For a policy with
handoffs, `provenance.localReview` records the source and execution hashes.

Place intentional Test Cases under `src/cel/regression/tests/` in managed
DTR policies. They run in full regression and stay outside new MV selections.
Place potential Case Examples elsewhere under `src/cel/regression/`.
<!-- REFACTOR:grounded. Apply the same rule to Test Cases. -->
Final determinations with a questionnaire require a completed response,
including in Test Cases. A [verified handoff](native-batch-evidence.md#decisions-and-review-lists)
to another artifact may keep its in-progress response. A legitimate pause or a verified case without a form stays
in regression. Existing review selections remain readable.

For direct `$apply` omit `--dtr`. For managed DTR run
`crl-run-regression --project <policy> --native --dtr --evidence-root <new-absolute-directory>`
on the seeded policy. Before installing results check the CRE tests,
`native.ok`, zero clinical failures, `native.readiness.ok` and requested
evidence completeness. Replace the whole `tests/results` directory with
the generated one from the reported scratch root. Merging can leave stale
forms or manifests that block review. Keep evidence private.

`--retry-from` updates an original temporary regression manifest and its
tree in place. Both legacy and list-based retries need the original scratch
directory under the same temporary parent. Keep the original evidence and use a new evidence directory.
The retry alone has incomplete evidence for retained cases and exits 2.
For those cases match the original same-call evidence by frozen ID, input
hash, runtime, production time and artifact hashes. Reject any gaps. Never
retry an installed policy or re-evaluate cases just to capture evidence.

The read-only SDK call `verifyRegressionResults(policyRoot, pins)` checks the
installed tree or `pins.resultsRoot` (the directory containing `tests/`).
It recomputes inputs at the manifest clock, verifies version, engine,
definitions, exact case inventory, identities, patient, paths and file hashes.
It checks an external runtime SHA-256 only when supplied as `pins.runtimeSha256`.
Use a prior independent runtime observation, as described in
[native evidence](native-batch-evidence.md). The SDK result reports
`index.runtimeVerified` separately from file consistency.
Readiness and the verifier use the installed SDK version and bundled
engine pin by default. For a different producing version, qualify with the
matching SDK or supply independently known pins.

On success, `index.eligible` contains the IDs with a complete bound form
and response. `index.load(caseId)` verifies the requested pair again as
it reads it. A no-questionnaire control stays in the inventory, outside
both review lists. A failed, degraded or ambiguous result, a missing
response, or a listed control blocks staging. Reconcile those cases before
delivery. Changing the selected list does not require a new native run.

## Reading saved cases in Medical Validation

Use `resolveCelSuite(policyRoot, "regression")` and pass its successful
`suite` to `openSavedCases`. Call `load(caseId)` with the frozen ID to read
the saved Questionnaire and QuestionnaireResponse. A case must match its
local policy, inputs and patient. The reader checks only that pair's paths,
hashes and references. A missing, ambiguous or damaged pair affects that
case alone. A missing manifest or a different policy affects the whole set.

Opening a form needs no matching producer version, Java installation or
new evaluation. Use the strict verifier above for delivery decisions.
Keep presentation help in the view so stored resource bytes stay intact.

## Legacy policies without either list

Each policy needs its own `package.json` beside `src`, including its `crl.canonicalBase` and other emission configuration. An outer repository package alone is insufficient for suite operations. Use two folders under each policy's `src/cel/`:

- `mv/`: authored examples covering distinct question paths for human Medical Validation. Include the positive and negative answers needed to reach each path. Missing evidence is not No.
- `regression/`: additional engineering controls, such as overlap, precedence, conflicting evidence and pause/clear cases. Regression runs these together with the MV cases; do not copy the MV cases.

Normal `emit_cel` and `emit_results` select the complete MV set, even when given one MV file. The MV viewer uses that same set. Files resolve independently against the same policy CRL. Give CEL libraries and frozen case IDs distinct identities; case display names may repeat across files. Generated manifests retain the source file and case ID so those cases remain distinguishable.

`crl-run-regression --project <policy>` evaluates the MV cases plus the additional regression controls. `--native` also runs the existing native results producer, with output in a new temporary directory. Its path is reported in the command result. The normal result contains errors and per-case states. Native form production alone does not verify the expected activity/disposition or an interactive answer sequence; use the existing native acceptance checks for those assertions.

When migrating, first create the policy's own `package.json` and preserve its emission configuration; then put existing mixed CEL cases into the appropriate folders. Validate the selected set before emitting. Use Git to record source and review-history changes. Keep frozen IDs for unchanged examples and check existing review associations after moving cases. Unclassified CEL is diagnosed rather than silently included in MV.

Explicit MV emission and validation may warn about supplied local Boolean facts used only by definitively skipped later conditions. The advice is conservative: uncertain dependencies suppress it. Warnings do not change authored facts or prove complete path coverage.

The Result Questionnaire shows questions on the pinned route. The CRL Questionnaire shows the reached case; the FHIR Questionnaire shows native output. These views serve different purposes and may differ. Source correspondence supports source-text highlighting; it does not control tree execution.

MV validation checks MV files; validating a regression file checks the union. A broken engineering file does not prevent normal MV validation or emission. Normal publication refuses the whole selected suite if a declared case cannot emit.

Changed case data or meaning requires renewed review: use a new frozen ID or reset its prior verdict explicitly. Before removing regression-only stale rows from the current MV review file, retain that file in Git. Moving files alone must not carry approval onto changed examples. Superseded generated per-library result manifests are reported as orphaned files for removal from delivery output.
