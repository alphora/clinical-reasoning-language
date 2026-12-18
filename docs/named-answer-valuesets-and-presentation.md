# Named answer ValueSets and question presentation

A concept names a clinical fact. Its question wording is authored separately. Neither question text nor description changes a concept's code, canonical identity, or computation.

## Independent Boolean choice groups

Use a named presentation group to display normal Boolean concepts as a select-all panel:

```crl
library "Symptoms Demo".

concept "Blurred Vision":
- shape is Record.
- type is Observation.
- value type is boolean.
- code is `blurred-vision`.
- shape reduction is most recent.

concept "Eye Strain":
- shape is Record.
- type is Observation.
- value type is boolean.
- code is `eye-strain`.
- shape reduction is most recent.

presentation group "Symptoms":
- question text is "Which symptoms apply?".
- question description is "Select each documented symptom.".
- columns is 3.
- control is checkbox.

presentation for "Blurred Vision":
- question text is "Blurred vision".
- choice group is "Symptoms".

presentation for "Eye Strain":
- question text is "Eye strain".
- choice group is "Symptoms".

activity "Record Finding":
- request CPGTaskRequest.
- with `Finding documented`.

decision "Review":
- when "Blurred Vision" or "Eye Strain" then recommend activity "Record Finding".
```

Each option retains its own concept, Boolean Observation, profile and selection.
There is no shared answer terminology or multi-answer value. Use ordinary authored
conditions to interpret the independent facts. A group requires title text; its
description is optional. Columns must be a positive integer and default to one;
control defaults to `radio`, or use `checkbox`. Members appear in the order of
their default presentation declarations. This slice supports local coded selected
Record/Observation/boolean members with most-recent shape reduction. Empty groups,
missing/duplicate membership, incompatible members and scoped group reassignment
are errors. Imported groups use their actual owner's metadata.

At the first native encounter of any member, the complete declared panel is
collected before population. A later-branch member can therefore appear early;
its clinical branch condition still evaluates normally. Use separate groups when
questions must remain private to their branches. Nonmembers and entirely
unencountered groups keep normal collection. All co-collected wording must be
compatible, including scoped wording. Editing a presentation peer does not make
it a clinical dependency of another member's branch.

The native Questionnaire contains one answerless, nonrepeating list group around
the original independent profile items. Their linkIds, population, extraction,
enablement and read-only state are retained. Checked means true; unchecked means
an explicit false; mixed, labeled **Not answered**, means unknown. Clear restores
unknown. Showing a question or leaving it untouched never asserts false. The
client adapts columns to available width; unfamiliar rendering shapes retain
normal Yes/No/Clear controls.

CRL 6.4.42 includes the grouping compiler, MV client adapter and a protocol 1
native engine selected by default. Upgrade these together; the driver refuses
grouped inputs under older engines. Other FHIR consumers can display the standard
Questionnaire group with independent Boolean controls. The responsive checkbox
grid is a renderer enhancement, not a new answer representation. The engine reads
the emitted presentation extension, never CRL syntax. Normal authored branch
selection still applies; use `first:` explicitly for an ordered single outcome.
For an older engine that ignores the custom extension, ordinary `cpg-input-text`
repeats the authored group question before each member question. This gives flat
Yes/No questions meaningful wording; it does not promise whole-panel collection
or a shared heading on that older engine.

The generation instruction is the CRL-owned extension
`http://clinicalreasoninglanguage.org/fhir/StructureDefinition/presentation-choice-group`,
not an HL7-defined extension. Its protocol, group identity, wording, layout hints and
ordered profile members are described in the [native contract](../patches/cqframework/presentation-choice-groups/README.md).

## Answer options

Use a named terminology as the answer ValueSet. The terminology owns codes, code-system URLs, and displays. A concept lists only exceptions to qualification:

```crl
library "Policy".

terminology "Policy Documented Complaint Answer Options":
- system is `https://example.org/complaint-codes`.
- code is `impaired-vision` display is `Impaired vision`.
- code is `none` display is `None of the listed complaints`.

concept "Documented Complaint":
- shape is Record.
- type is Observation.
- value type is CodeableConcept.
- code is `documented-complaint`.
- value domain is answer options.
- shape reduction is most recent.
- value from is "Policy Documented Complaint Answer Options":
  - not qualifying is `none`.

presentation for "Documented Complaint":
- question text is "Which complaint supports this request?".
- question description is "Select the complaint documented for the requested procedure.".
```

Every recognized offered member qualifies except those named by `not qualifying is`. Omitting exceptions is legal and warns, even without a qualifying predicate. Every member may be nonqualifying. Unknown exceptions, ambiguous bare-code exceptions, duplicate system/code members, and missing member displays are errors. Exception tokens must uniquely identify a code within the answer ValueSet; system-qualified exception syntax is not part of this release.

A selected `Record`/`Observation`/`CodeableConcept` with exactly `value domain is answer options` and a named `value from is` binding can be used directly in decision and Criterion guards: `when "Documented Complaint" then ...`. The guard classifies the selected answer by those authored exceptions. Negation and compound guards preserve the same missing-value and error behavior. No intermediate Boolean concept is needed, and case-feature expressions still publish the original coded Observation. Menu action guards remain outside this supported publication surface. Other coded domains require an explicit membership calculation.

For four directional answers, mark `false` and `unknown-false` as nonqualifying; leave `true` and `unknown-true` qualifying. These are ordinary authored codes, with no compiler-reserved spelling. A separate uncoded terminal calculation can inspect the original answers for uncertainty without adding a question.

The selected answer remains unknown when absent. An answer with no recognized domain coding, or one mixing recognized qualifying and nonqualifying codings, raises an evaluation error; it must not silently become a clinical determination. Additional out-of-domain codings do not change the classification supplied by recognized domain codings. An unrelated `in "Other Terminology"` predicate tests that separate set and does not use the question's exceptions. It can return false for an interpreted value that is outside that set but inside the concept's explicitly declared `value domain`. A selected value whose codings are all outside the interpreted domain is still an error. Use `in qualifying` for question-option qualification; use named-set membership for a separate predicate over a declared broader domain. Neither spelling turns unrecognized data into false.

Publication `in qualifying` requires the offered and interpreted finite domains to match. An opaque external ValueSet may supply an answer binding, but finite interpretation requires known complete membership. Neither unresolved references nor partially enumerated system segments establish a complete domain.

Use logical library name plus concept name plus `Answer Options` for a concept-specific ValueSet, and `Answer Codes` for its locally owned CodeSystem. FHIR IDs use the shared capped/hash formatter. Do not derive terminology identity from the physical split CQL Library resource or questionnaire wording. Library names used for new concept-specific terminology must be unique within the publishing namespace; reuse an authored canonical deliberately when sharing a vocabulary across policies. The naming convention is for new declarations; authored system URLs remain stable identities when a concept is renamed. Systems under the project's canonical base followed by `/CodeSystem/` are owned by this artifact: their enumerated members are emitted once, including the union from multiple emitted ValueSets, and conflicting displays are errors. Shared CodeSystem metadata comes from the authored system identity, not a consuming concept or traversal order. If a terminology deliberately references an already generated local system, its current members join that system; the existing system metadata and code order are preserved. This combines current emission contributions only, never prior output files. Other explicit `system is` URLs identify external authorities and are not re-published as local CodeSystems. A locally owned system ID must be FHIR-valid and at most 64 characters. Use the shared formatter when creating long IDs; ownership does not depend on reproducing its hash. An external answer ValueSet can instead use an explicit `valueset is` canonical for a stable published binding. Inline `value from:` answer lists and the old `value from "Name"` spelling are removed. Use `value from is "Name".` when there are no exception lines.

## Target limits on System URIs

<!-- REFACTOR:grounded — the SDK and both emitters share one target-specific identity. -->
If a consumer limits the length of a complete System URI, configure the package that
emits the definitions. For example, this target accepts up to 100 characters.

```json
{
  "crl": {
    "canonicalBase": "https://example.org/aaaaaaaaaa",
    "systemMaxLength": 100
  }
}
```

The normalized base plus `/CodeSystem/` takes 42 characters. That leaves 58 for the
entire ID, including `-local` or `-answer-codes` and any hash. The FHIR ID limit
of 64 still applies. Omit `systemMaxLength` to keep the existing ID rules alone.

Use the public SDK before authoring a new local answer vocabulary.

```ts
import { answerCodeSystemIdentity, localCodeSystemIdentity } from "@smile-digital-health/crl";

const base = "https://example.org/aaaaaaaaaa";
const answers = answerCodeSystemIdentity("Eligibility", "Requested treatment", base, 100);
const local = localCodeSystemIdentity(base, "example-policy", 100);
```

Each helper returns `{ id, url }`. Use `answers.url` in the terminology’s `system is` line.
CRL generates the implicit observation system automatically. The second call shows how
to reproduce its identity for a primary library whose local domain is `example-policy`.
For a component and a routing package, use the original logical inputs, the same effective
base and the same limit on each call. Never feed an already shortened ID back to the helper.

Fitting IDs stay unchanged. Shortening retains the suffix and a 12-character hash of the
full normalized stem. Codes, profile IDs, library names and policy IDs keep their existing
rules. A limit must be a positive integer. A prefix that leaves too little room for the
hash and suffix on an overflowing name produces an error.

**Treat first use on an existing package as a coding migration.** When an implicit
System changes, a saved answer with the old System and the same code no longer matches.
Identify affected persisted answers and coordinate migration with their owner before
switching. The evaluator can still read historical case data. Publication refuses
a case whose explicit System exceeds its target. Regenerate definitions, case data
and saved results together. Verify both
existing and newly captured answers against the new package.

CRL reports overlong authored systems at the declaration. Coordinate a change to an
existing identifier with its owner, including every reference. An external URI is never
rewritten. CRL also checks Systems on the emitted case resources, including Patient
identifiers, and those embedded in disposition expressions on imported decisions.
The packaging step must still check the complete System values after assembly.

## Presentation

<!-- REFACTOR:grounded — authoring text and form validation have different responsibilities. -->
The server sets `Questionnaire.item.required` when it generates the form. The client
validates the form it receives. We declined group-based flags so users can submit a partial
answer set for early guard evaluation. See [Server-time required answers](decisions/0002-server-time-required-answers.md).

A question presentation is optional for a question-enabled concept. Missing presentation warns. With no presentation, no question-text extension is invented; the tested CQFramework4.7 generator uses the concept/profile metadata as its fallback label and still creates an answerable item. A concept with `code is` declares its local Case Feature answer identity; question wording cannot target uncoded computational concepts. Tree-only uncertainty guard presentation is described below. Resource/type validity and supported answer emission are checked separately. Eligibility is not limited to boolean: coded options and quantities can also be answers.

Each declaration containing question fields requires nonempty `question text is`; `question description is` is optional. Both accept double-quoted text or backtick-delimited free text. Use backticks for text containing double quotes or multiple lines; these fields are text, never declaration references. Duplicate fields are errors. There is no separate short or label field: the concept name remains the short metadata.

Question text emits `http://hl7.org/fhir/uv/cpg/StructureDefinition/cpg-input-text` with `valueString`. Description emits `http://hl7.org/fhir/uv/cpg/StructureDefinition/cpg-input-description` with `valueMarkdown` only when authored. These belong to PlanDefinition action inputs. CQFramework4.7 consumes the text extension but leaves description consumption unimplemented in ProcessAction. The KE apply path adds authored descriptions as display/help children to its static Questionnaires, matched by input profile and question text. This local enrichment leaves engine behavior and answer extraction unchanged; it refuses ambiguous descriptions rather than guessing an authored context. Ordinary native generation and existing interactive sessions do not gain this enrichment automatically.

A base declaration supplies default wording. Optional repeated `in decision "Name"` and `in criterion "Name"` entries select alternative contexts. A scoped declaration supplies its own required question text and inherits an omitted description from the base. There is no syntax to clear an inherited description in this release. Overlapping scopes are errors even when wording agrees; source order does not choose a winner. A single native question profile cannot silently take the first of conflicting applicable wordings. Inputs on visited sibling guards may coexist even when only one branch wins. Different wording for the same concept is therefore allowed only when the emitted graph proves the input occurrences cannot share a form, such as descendants of mutually exclusive first-match branches; criterion-scoped wording on the sibling guards themselves can conflict. A missing presentation remains warning-only; genuinely different effective wording for co-occurring uses still conflicts, including authored wording versus the concept-name fallback. This check follows structural reachability, not CQL theorem proving.

Imported inputs inherit their owning library's default presentation. Importing-library overrides remain backlog issue #321. Do not author them until supported. Future locality precedence is about import hierarchy, not declaration order.

## Criterion descriptions

A named criterion can own explanatory text for its grouped condition:

```crl
criterion "Evidence Group":
- description is "Supporting documentation for the grouped evidence.".
- when ("Finding A" and "Finding B").
```

The optional `description is` precedes `when` and accepts the same quoted or backtick text as question descriptions. Empty or duplicate descriptions are errors. The wording belongs to the criterion; it adds no answer, prerequisite or question and does not change its Boolean body.

The tree marks every described criterion occurrence with an information control. The entire **Criterion descriptions** section, including its heading, is hidden until an information control is activated. Activating it keeps focus on and gives that exact control a white glow, reveals the selectable description section, scrolls the owner's deduplicated entry into view, and identifies the branch, decision, and enclosing criterion context for each rendered occurrence. Activating the same control again hides the entire section and removes the glow; activating another occurrence transfers the glow and displayed context. Closing from the section's heading returns focus to the active information control without a glow. Ordinary focus alone does not glow. The control exposes its expanded state and an accessible relationship to the description text. The same text remains available in the owning criterion's tooltip. Expand an enclosing criterion to expose a nested owner's entry. Editing a description makes the owner's medical review stale, along with enclosing criteria whose reviewed body includes it.

Emission preserves the wording in a comment on the named CQL definition, neutralizing comment delimiters. A directly referenced positive criterion also supplies `Expression.description` on its PlanDefinition condition, even when that condition uses a generated CQL identifier. Negated conditions and generated priority complements do not inherit the positive wording. Nested descriptions remain on their own definitions. Operand question wording is separate; this metadata does not add a description item to the runtime Questionnaire.

## Verification

Migrate clinical names and terminology identities consistently across CRL, CEL, and expected artifact references. Preserve the policy's clinical expected outcomes. Verify emitted CQL/FHIR, CEL data, native `$apply` recommendations and question states independently. Bleph acceptance includes the QR-only answer/change/clear sequence: 3 → 11 → 11 → 3 question groups and pause → Met → Unmet → pause. A passing CRE prediction is not native acceptance evidence.

## Editing answer vocabulary in Medical Review

Answers belong to the associated CRL terminology. Medical Review can edit a locally owned member's display and description, add a member with explicit qualification for each local question, or delete a member and its local nonqualifying references. Save records the current requested state in one MV-only Answer CRUD flag per terminology/system/code; it publishes no source or generated files. Separate KE application updates the terminology and generated definitions/static forms without an authoring-agent rerun. Installed-package terminology, opaque domains and externally owned CodeSystem members show a read-only explanation; neither CRL nor FHIR is edited for them. Ordinary local included libraries remain editable.

The optional terminology member syntax is `- code is ` followed by a backtick code, optional `display is` text, then optional `description is` text, all in backticks. Descriptions are carried in ValueSet compose/expansion using [FHIR's concept-definition extension](https://hl7.org/fhir/R4/extension-valueset-concept-definition.html), and in `CodeSystem.concept.definition` for generated local systems. The ValueSet copy makes the authored meaning available to consumers reading its expansion without resolving the CodeSystem; both copies retain the same meaning. Medical Review renders authored descriptions from CRL and previews unapproved requested descriptions from the MV flag. Native Questionnaire answer-description rendering is not claimed. Absent description emits no description field or extension.

Coding identity stays fixed during wording edits. Creation requires a code unique across this terminology, an existing owned system, display, and per-question qualification. Shared coding declared in another terminology is identified and refused for wording edits until its owners are reconciled. Deleting the final finite member is refused; adding its replacement first keeps the domain valid. Source retrievals, explicit domains and activity uses of the same terminology are listed because membership edits affect them too. Out-of-workspace consumers require separate review.

KE application clears deleted selections in saved MV and regression CEL routes while preserving case identity and authored expected outcomes. It compiles the complete candidate and generates native static questionnaires/responses before publication; failed or degraded generation blocks publication. Affected cases are listed for human outcome review. MV flags remain unchanged until MV manually marks Fixed then Approved. Revert in the Q/A controls withdraws the request; it never undoes authored content, even if KE has already applied a still-Pending flag. Existing interactive sessions retain their old definitions until Restart.


## Uncertainty guard tree presentation

<!-- REFACTOR:grounded: display role belongs to Presentation and is independent of question answerability. -->
```crl
presentation for "Current Answers Include Uncertainty":
- uncertainty guard passes when false.
```

Use `false` when the existing predicate detects uncertainty, or `true` when it establishes no uncertainty. The property targets an existing Boolean Concept or Criterion and may stand alone on an uncoded computation. It never adds a question or changes the authored predicate, emitted CQL/FHIR or evaluation. Question fields keep their existing coded-Concept and question-text requirements. A Boolean coded Concept may combine question wording and this property in the same declaration.

Base and scoped declarations follow the ordinary single-applicable-scope rule. For this whole-guard display property, `in criterion` matches only the referenced Criterion itself, not its descendants; a direct Concept guard has no Criterion ancestry. Imported owner defaults are inherited, and caller overrides remain unsupported. Duplicate properties/defaults, nonBoolean or ambiguous targets and overlapping applicable scopes are errors. Compatible viewers use the property only on supported whole-guard topologies; the full tree remains available. See the extension README for operating the view and exports.
