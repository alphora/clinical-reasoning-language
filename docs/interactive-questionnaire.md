# FHIR Questionnaire in Medical Validation

**FHIR Questionnaire** opens to the right of the Decision Tree when you launch Medical Validation. Use **Highlighted Source**, **Case Reviewer** and **FHIR Questionnaire** beside **Nautilus log** to show or hide these panels. Switching cases leaves a closed panel closed. **Flags** shows the policy-wide open count and opens the full list.

Select a row in **Case Reviewer** to follow its path in the tree, see the cited source and load the questionnaire with the saved answers. Two cases can share the same terminal and citation. When a case has several paths, the tree highlights them together.

You can also click an end node in the tree. If one case on your review list reaches that node, it opens directly. When several cases reach it, choose a case by its name in Case Reviewer. The list reveals the case even if a filter hid it. Use **Search Case Examples** to add other cases. If you have ad hoc answers, switching cases asks before replacing them.

Expand **U** in the tree to see the uncertainty check. The questionnaire shows its groups where it can draw a clear guide. Collapse **U** to hide those groups. This leaves your answers and other groups in place.

A **◆** marks a default case. A **+** marks a case added through search or a flag. Hover over either icon to see its meaning. **Remove** asks for confirmation when you remove a default case. You can remove an added case in one click. A case with a linked flag stays on the list.

**Reset list** restores the default cases in their original order, including any hidden by filters. It keeps extra cases with flags and removes the other additions from the list. Your saved verdicts and flags stay intact.

The divider separates result filters from review status filters. The numbers beside **Open**, **Reviewed** and **All** count cases for the chosen result. Use **All** in the review status group to include cases with a Pass or Fail verdict.

When you switch cases, **Changed** marks a different saved answer. Hover over the marker or tab to it to read the previous answer. **New** marks a question that was absent from the previous form. Comparisons stay in this panel and skip repeated or ambiguous questions.

Use the **target** beside a question to show its component in the tree. The tree opens any collapsed groups that contain the component and focuses the component itself. If a question occurs in several places, choose the occurrence you want to inspect.

Select **ALL OF** or **ANY OF** in the questionnaire to highlight its labels and connecting lines. Select it again to clear the highlight. Clearing a parent also clears the groups inside it. The Decision Tree has its own independent highlights.

Dashed branches lead to the questions in each group. When unrelated questions intervene, the label appears again beside the next member. Selecting either label highlights both occurrences. A question can belong to several groups. Hover over a label to see which criterion it belongs to.

When the same question appears in several branches under one top-level **ALL OF** or **ANY OF**, the questionnaire omits the guide for that whole group, including its nested groups. Use the **target** beside the question to inspect the branches in the Decision Tree. Independent groups keep their guides.

Green means the condition that owns the group evaluated true. Red means it evaluated false. Either type of group can have either color. When the result is unknown, the highlight stays neutral. After you edit an answer, labels that depended on the previous route disappear until the new route is known.

Editing an answer, starting a manual assessment or submitting an incomplete example puts the questionnaire in **Ad hoc** mode. The heading and selected case row turn gold. The form stays in Ad hoc mode until you reset it, select **Default**, or select another case.

In Ad hoc mode, compare your answers with the selected case. Hover over **Case Answer** or tab to it to see the saved answer when a field is blank. A different answer shows **Ad hoc · Case Answer**. Matching answers have no marker. **Not in case** means the new question was absent from the saved example. If you answer a question without a saved answer, it shows **Ad hoc**.

**Continue** glows gold when the form is ready to submit. At a final Ad hoc result, **Reset** glows instead. Below the questions, use **Reset** to clear your answers or **Default** to return to the selected case with its saved answers.

For saved answers, **Result** shows the case's determination and **Verdict** applies to that case alone. **Continue** turns gray at a terminal result. Changing an answer clears the determination and lets you continue. A verdict on a newly evaluated result applies to all matching cases on that route. The verdict picker tells you which cases it will affect.

During loading, a spinner appears and the questionnaire controls are disabled. **Cancel** is available during a manual evaluation. Expand **Warnings** at the bottom to read any warnings.

Open **More** to see the current case name or choose an initial state. **Default** beside **Reset** loads the selected example again without requiring an initial request folder. It uses the case selected in **Case Reviewer** first. If no reviewer case is selected, it uses the focused Decision Table row or tree case. A failed or cancelled manual load preserves the previous form and answers.

After **Default**, the initial-state selector includes **Empty assessment — <case name>**. **Reset** or selecting that entry clears the editable answers while preserving the patient and background inputs. **Start** begins an empty assessment in that context. After restarting with changed definitions, use **Default** to load current inputs.

Each successful `$apply` response supplies the current Questionnaire and
QuestionnaireResponse. The client displays that returned pair without adding
questions or answers from an earlier form. For independently extracted, non-repeating
case-feature answers, the client submits intentional changes and retains successful
native answer resources as session data. Untouched defaults and unanswered fields
are not new assertions; earlier answers keep their original validity. A changed
answer replaces its own session contribution; a clear contributes an unknown value.
Native extraction owns the resource contents and timestamps. Initial source data
remains unchanged. Verify progression, correction access and current-path applicability
through the returned form and actual native results. No-form completion stays no-form;
Reset starts a new assessment. Failed or cancelled evaluations retain the previous
successful answer data and leave the edited form available.

The tracked mode requires unique profile-bound singleton questions without extraction
on a containing group or nested answer children. Forms without those bindings retain
the existing full-response handling. A tracked session cannot silently transition to
ambiguous extraction: it retains its successful data and asks for Reset. Repeated
resource reconciliation remains a separate limitation.

For an empty interview with authored request context, put each initial state in the policy's own project, alongside its `src` folder:

```text
tests/
  interactive-questionnaire/
    request-1/
      request-bundle.json
    request-2/
      request-bundle.json
```

Each `request-bundle.json` is one FHIR R4 collection Bundle containing exactly one Patient and one or more requests of any combination of these types: `ServiceRequest`, `NutritionOrder`, `MedicationRequest`, `CommunicationRequest`, and `Task`. Use these names in JSON `resourceType`, without the `FHIR.` prefix. Separate resource files are not loaded.

Every request must refer to the initial Patient: use `patient.reference` for NutritionOrder, `for.reference` for Task, and `subject.reference` for the other types. Use the relative reference `Patient/<id>`. UUID or absolute references are rejected before evaluation because the native Patient retrieve does not reliably resolve them. Referenced supporting resources, such as Practitioner, Medication, or Device, can accompany the requests. Initial states have no QuestionnaireResponses or clinical answers. The extension checks the Bundle structure and Patient association; neither this check nor a successful evaluation certifies FHIR/profile conformance. Author resources against the profiles required by your policy.

For example, a communication request can be supplied as:

```json
{
  "resourceType": "Bundle",
  "type": "collection",
  "entry": [
    { "resource": { "resourceType": "Patient", "id": "p1" } },
    { "resource": {
      "resourceType": "CommunicationRequest",
      "id": "request1",
      "status": "active",
      "subject": { "reference": "Patient/p1" }
    } }
  ]
}
```

The patient-field and code-field mappings follow the FHIR R4 definitions for [NutritionOrder](https://hl7.org/fhir/R4/nutritionorder.html), [ServiceRequest](https://hl7.org/fhir/R4/servicerequest.html), [MedicationRequest](https://hl7.org/fhir/R4/medicationrequest.html), [CommunicationRequest](https://hl7.org/fhir/R4/communicationrequest.html), and [Task](https://hl7.org/fhir/R4/task.html).

One request state is selected automatically. Multiple states appear in a selector labelled with their request number and available request codes, references, or resource types. **Start** applies the policy to the selected state. Invalid request folders prevent request-state loading and show their error in the status area; Default remains independent of those optional folders. Answer the form and select **Continue** to submit the current QuestionnaireResponse to `$apply`. Returned activities appear in the **Result** area below the refreshed form. Definition and evaluation warnings appear in a separate **Warnings** section, collapsed initially; errors remain visible in the status area. A form without activities is not automatically a final policy disposition.

Editing or clearing an answer keeps its sibling questions and their answers, including later unanswered siblings. Question order alone does not establish a dependency. Editing a parent question removes its nested follow-up questions and answers from the current Q/QR pair. Flat downstream questions are also removed when the complete emitted PlanDefinition proves that every use depends on the edited input; grouped peers and independently used inputs remain. Incomplete delegation, ambiguous identities, repeats and unsafe enablement dependencies defer this optional pruning to native evaluation; changing it back does not restore them. Explicitly pruned singleton answers are withdrawn from session data after successful evaluation. A question omitted by the engine does not by itself withdraw its previously supplied answer. **Continue** lets `$apply` determine the applicable questions again. **Reset** or selecting another initial state discards the current form and session answers. Nothing is persisted as answer history or written into `tests/results`. A failed evaluation leaves the current form available for correction or retry; **Cancel** stops the pending evaluation.

If trimming would remove a question referenced by a retained question's `enableWhen`, the edit cannot be submitted. Undo that edit or Reset to recover. This check covers literal `enableWhen.question` references only; dependencies inside FHIRPath expressions (including enablement, calculated, or initial expressions) are not analyzed or validated after trimming.

Repeated groups share one question template. The pane preserves the occurrences exported by the form, including additions, removals and their remaining answers. It normalizes empty answer slots within surviving occurrences. LForms omits wholly unanswered occurrences from its export; their UI presence is not a submitted assertion or clear. The pane does not infer occurrence identity from array position or prune nested follow-ups inside repeated groups; their applicability is reevaluated on Continue. The shared template remains available even when all occurrences are removed. Editing an ordinary parent outside a repeated group still removes that entire nested group.

The native engine performs extraction internally as part of `$apply`. The extension submits the unchanged background data, retained singleton answer resources and intentional edits, with the policy definitions and current retained Questionnaire. Legacy full-response sessions retain their existing handling. The extension does not extract clinical resources itself. LForms supplies the response's authored time on export; the extension does not assign timestamps to individual answers.

For available-value checks, the emitter includes conditional standard PlanDefinition inputs that retain currently supplied answer slots after its preceding route is established, including when the consumer itself remains unresolved. Missing slots are not gathered through the passive check. A definitively excluded parent route removes its downstream state. The synthetic native acceptance resubmits only returned Q/QR pairs, including supplied-later qualification, both uncertainty directions, an unused retained uncertain alternative, explicit clear and route exclusion. The maintained Bleph browser check verifies immediate client pruning and the same native outcome from an unpruned submission. These checks use the pinned engine; they do not certify every third-party client's rendering or every alternative engine.

The displayed native metadata, question identities, answers and canonical binding are preserved. The client does not restore or merge omitted display items. Changed-only submissions use a fresh response id so native extraction produces distinct resource identities; retained resources keep their native ids and validity. Local edit preparation does not infer decision dependencies from flat item order.

This differs from the stateless `buildSessionResponse` API's explicit `full` mode,
which intentionally reasserts every supplied answer at the response authored time.
Echoing a date-only source default in that mode can create overlapping validity and
fail selection. `edits-only` omits passive defaults; its caller must retain successful
earlier answer resources when needed. See [native apply sessions](../packages/crl/docs/apply-session.md).

The loader accepts the five request types above as input data. The compiler currently supports natural CodeableConcept source projections from ServiceRequest and MedicationRequest for active orders with inline system/code codings. Loading another request type does not establish support for every CRL projection from it; unsupported projections still report compiler errors.

For policies with case lists, opening a saved form works across extension updates. If a case has missing or mismatched answers, you can still review other cases. Select **Default** to reload a corrected form.

Running a live assessment with **Start** or **Continue** requires the extension's hash-pinned native engine and Java 17 or newer. The form uses the extension's bundled LForms renderer. Unsupported form features are displayed and prevent submission while they remain in the form. Removing an unsupported nested follow-up can remove that block; an unsupported sibling remains and continues to block submission. Each session currently supports one returned Questionnaire/QuestionnaireResponse pair, including multiple resulting activities; ambiguous multiple forms produce an explicit error. Definition changes retain the old form for inspection and offer Restart with current definitions. Reopen the panel after changing initial-state files to load those changes.

Developer validation: `interactiveQuestionnaire.test.mjs` tests discovery, pruning and request ownership. `test/interactiveQuestionnaire.browser.cjs` runs the shipped renderer in an isolated Chromium profile; set `BROWSER_EXE` for your installed browser and `CRL_IQ_NATIVE=1` to include the browser-to-native round trip using the synthetic fixture under `src/testdata/interactive-questionnaire`. Set TEMP/TMP to the desired scratch drive before running.

For source ownership, packaging and keeping the extension and agent-facing MCP server synchronized, see [the local development handoff](interactive-questionnaire-development.md).
