# CEL for Medical Validation and regression

<!-- REFACTOR:grounded: one physical inventory, independent ordered lists and legacy split support. -->

## Policies with case lists

Keep all examples in `src/cel/regression/**/*.cel` under one policy with its own
`package.json`. Each case needs a unique frozen ID. Names can repeat across
files. Each file retains its library and its own facts. An invalid file or
duplicate ID prevents selection even when that case is outside both lists.

Create two regular UTF-8 files directly under `src/cel/mv/`. Use the exact
lowercase names `default.json` for the baseline and `selected.json` for the
current review list. A UTF-8 BOM is accepted. Each file contains only these
two fields, for example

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
