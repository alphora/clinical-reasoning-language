# Bleph Medical Validation

A light example based on Noridian's [L34194 — Blepharoplasty, Eyelid Surgery, and Brow Lift](https://www.cms.gov/medicare-coverage-database/view/lcd.aspx?lcdid=34194&ver=27), revision R7, effective October 16, 2025.

The example assesses ordinary functional upper blepharoplasty and blepharoptosis repair, one procedure and eye per case. It checks cosmetic purpose and functional necessity once, then selects the procedure-specific findings and photographs. Clinical findings and photographic evidence are entered as reviewer assessments. The complaint and skin-finding questions demonstrate named answer choices.

**Tree-display teaching additions:** the complaint and skin questions also offer **Uncertain — assume Yes (demo)** and **Uncertain — assume No (demo)**. Only the upper-blepharoplasty branch has an explicit uncertainty guard. These synthetic choices and this asymmetric guard demonstrate the viewer; they are not requirements from L34194 or a model to deploy clinically. The original ordinary answers and 46 case expectations are preserved. The source and refinement remain unchanged; provenance records the additions as authored.

For a session containing multiple procedures, review each procedure separately and assess its necessity in the context of the planned session. Each case represents one assessment; the example does not reconcile answers between separate cases.

## Open and review

Use a development build that supports case lists. The released 6.4.60 extension looks for CEL files in the MV folder and can show an empty review for this example. In the regular repository checkout on
`develop`, select **Run Bleph Medical Validation** in Run and Debug, and press
**F5**. It builds core and the extension from that checkout and opens this example.
Stop an existing debug session before launching again to load the rebuilt code.

Run **CRL: Show Medical Validation** in the example workspace. The Case Reviewer opens above the tree. The starting list contains 18 examples. **Met** and **Open** show the cases that meet criteria and still need a verdict.

- Select a case to follow its path in the tree and highlighted source. Open **FHIR Questionnaire** to see that case’s saved answers. Choosing another case automatically loads its answers.
- Set both filters to **All** to see the whole review list. Use **Search Case Examples** to find an example outside the list. Try “mixed session” and select a match to add it. **Remove** takes an example off the review list and keeps its saved form and review history.
- Under **Open**, a Pass or Fail removes that row from view and selects the next open case. A pending case stays open.
- With the original 18 cases, focus **Cosmetic Surgical Purpose** in the tree. The glowing pin appears on focus. Click it to compare six rows. Expand **U** to reveal the seventh branch. Use **Shallower** or **Deeper** to change the scope. Exploring the table leaves your case selection in the Case Reviewer.

Choose **Met** and set review status to **All** to compare the three upper blepharoplasty examples with the four ptosis examples, including cases you already reviewed. The four ptosis examples reach the same Met node and cite the same passage. Compare their answers to the daily activity question.

**Flags** beside **Nautilus log** opens both demo flags. The KE flag concerns the policy. The MV flag belongs to **Ptosis repair — actual-margin MRD 2.0 mm or less**. Hover over its flag in the case row to read the note, then click it to review. Approving it changes the open count and keeps the case link. Saved example verdicts in `review-samples/` are separate from active review state.

## Test flag navigation in F5

1. Set both Case Reviewer filters to **All**. Select an upper blepharoplasty case.
2. Close any open flag drawer. Click the **+** in the Tree four times from 100% to reach 207%. Drag the background until the ptosis questions are offscreen.
3. In Case Reviewer, click the flag beside **Ptosis repair — actual-margin MRD 2.0 mm or less**. The row should become selected and the Tree should bring the flag on **Ptosis Margin Requirement Met** into view beside the drawer.
4. Pan away and click the same flag again. It should come back into view. Click the case name to go to the **Met** result instead.

## Find a question by case name in F5

1. With both filters on **All**, select **Upper blepharoplasty — another affected daily activity**. Click **U** beside its **Met** result in the Tree.
2. Click the target icon beside the daily activity question in the FHIR Questionnaire. The current case appears first, once for each place the question occurs. The criterion under each name distinguishes the two branches.
3. Type **driving** and select **Ptosis repair — visual interference with driving**. The Tree should focus the question under **Functional Necessity Documented**. The selected case and questionnaire answers should stay the same. To load another case's answers, select its row in Case Reviewer.

## Try the new tree displays

Use the development build and set both filters to **All** for these examples.

1. Select **Upper blepharoplasty — pseudo-MRD 2.0 mm or less**. The ordinary upper route reaches **Met**, with a small **U** beside its terminal. The uncertainty check is hidden, not removed. Click **U** to show the original check and both alternatives; click it again to hide them.
2. Expand the questions and their **Answers** under **Functional Necessity Documented**, **Upper Blepharoplasty Evidence**, and the revealed **Upper Branch Has Uncertainty**. Each check groups its full answer choices by the branch they contribute toward. The earlier checks treat **Uncertain — assume Yes (demo)** as qualifying; the final **ANY OF** instead groups both uncertain choices together, separately for each of its two questions. One question can therefore have different groups under different checks.
3. On the revealed uncertainty check, the green/up group leads to **Unmet**, and the red/down group leads to **Met**. Colors describe the connector path, not whether a result is favorable. Group headings and arrows use the connector glow; answer text retains its ordinary color.
4. Select **DEMO — upper branch rejects an uncertain qualifying complaint**. Its expected result is **Unmet**. The reached uncertainty check opens automatically. Use **U** to hide or show the check while keeping the actual **Unmet** terminal visible.
5. Compare **DEMO — ptosis branch has no uncertainty guard**. It contains the same uncertain qualifying complaint but reaches **Met** through the deliberately unguarded ptosis branch. There is no uncertainty check on that branch. This contrast is for teaching, not a clinical recommendation.

The guard is a Criterion combining two membership checks with `or`, displayed as **ANY OF**. Both answers are required by earlier criteria on this route. Missing evidence still pauses there; it is not interpreted as an ordinary or negative answer. **Uncertain — assume No (demo)** fails the earlier qualifying test and never reaches the terminal guard.

## Interactive questionnaire

Open **FHIR Questionnaire** and choose an example in the Case Reviewer. The saved form loads without another evaluation. Use **Default** beside **Reset** to restore the selected case after editing answers. **Continue** is below the questions. **Bottom** and **Top** move between the case header and the actions.

Try **Upper blepharoplasty — pseudo-MRD 2.0 mm or less**. Select **ANY OF** beside the daily activity question. Both **ANY OF** labels light up red because **Upper Branch Has Uncertainty** evaluated false. Select the first **ALL OF** to highlight its label and lines in green. The question backgrounds and Decision Tree stay unchanged.

For an empty interview, choose the starter request under **More** and select **Start**. The synthetic patient and request start with the cosmetic purpose question unanswered. **Reset** and **Start** are together below the questions.

The request supplies demo context only. Its CPT code does not answer Procedure Under Review; choose that procedure in the questionnaire when asked. Either procedure branch can be exercised from this starter.

`tests/interactive-questionnaire/requests.cel` authors the initial Patient and ServiceRequest. The pane reads the matching `request-1/request-bundle.json`, not CEL directly. This starter is deliberately separate from the 18 MV cases and 34 regression controls; open the policy folder in Medical Validation. Normal suite-based CEL emission does not select this seed.

With the repository dependencies installed and core built, run from the repository root:

```sh
node examples/bleph-medical-validation/tests/interactive-questionnaire/generate-request.cjs --check
node examples/bleph-medical-validation/tests/interactive-questionnaire/generate-request.cjs --write
```

The first command checks CEL/bundle agreement; the second regenerates only the initial request bundle. Neither replaces MV patient data, native results, or saved review state.

## Included artifacts

- `src/source/`: versioned L34194 HTML, readable policy text, and retrieval metadata.
- `src/refined-source/`: structured L34194 source in Markdown and Word.
- `src/anchor-source/`: canonical text rendered from the Word source, with hash metadata.
- `src/provenance/`: source attribution for the CRL and clinical cases.
- `src/crl/`: policy and communicated determination activities.
- `src/cel/regression/mv/medical-validation.cel`: 16 original clinical examples plus two labeled tree-display demonstrations.
- `src/cel/regression/medical-validation.cel`: 30 original controls plus four demo controls; full regression evaluates all 52 cases.
- `src/cql/` and `src/fhir/`: matching generated CQL and FHIR definitions.
- `src/cel/mv/default.json` contains the original 18 case IDs in review order. The viewer updates `src/medical-validation/case-examples/selected.json` when you change the list. Both CEL files stay under `src/cel/regression/`.
- `tests/data/fhir/` contains the patient data and manifest for all 52 examples.
- `tests/interactive-questionnaire/`: answer-free interactive starter CEL, its generator, and request bundle.
- `tests/nautilus-log.md`: clearly marked synthetic log for the F5 viewer test; it records no actual Nautilus run, clinical evaluation or human approval.
- `tests/results/` contains 52 saved form pairs and the regression manifest. This example requires a list-aware development build. The SDK verifies the producer version, engine, definitions and case inputs before loading the forms.

The full source remains available for reading; provenance identifies the portions represented by the executable example. The frozen suite at `packages/crl/test/acceptance/bleph` separately exercises engine behavior, including ServiceRequest sourcing and local/source selection.

## Test the Nautilus log in F5

Stop and restart **Run Bleph Medical Validation** after rebuilding the extension. **Nautilus log** is the first item in the tree's Actions and glows gold for the included sample. Clicking it opens the sample read-only. This local example does not need a KELP project. A missing log leaves the button unlit and explains that no log has been delivered; opening the viewer does not generate one.

## Maintain

Author expected results in CEL before running checks. Use full regression for both clinical and engineering cases. When the example inputs or engine change, regenerate the complete regression output using the [case-list instructions](../../docs/cel-suites.md#saved-questionnaires). Regenerate with the matching SDK when its version changes. Emit patient data for the full inventory at the manifest input clock and compare the engine’s routes and answers with the case expectations. Editing only the review list reuses the saved results. Missing evidence should remain unanswered; explicit negative findings should produce the appropriate unmet result.

The assessment follows the authored sequence: cosmetic purpose, functional necessity, procedure, then its evidence. An unanswered earlier step pauses assessment before later steps. Within each criterion, a known negative requirement establishes that criterion is unmet even if a sibling answer is missing.

Keep generated resources in the paths above so the viewers find matching definitions, data, and results. Human Medical Validation verdicts are recorded through the viewer.

Run `node examples/bleph-medical-validation/tests/check-tree-demo.cjs` from the repository root after building core. It checks all 52 CRE expectations, the single upper-branch presentation marker, both complete uncertainty answer partitions, and their contrast with ordinary qualification. Native execution and rendered-viewer checks remain separate evidence.
