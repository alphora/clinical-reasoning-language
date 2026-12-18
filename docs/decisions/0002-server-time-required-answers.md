# ADR 0002 — Required answers are a server-time decision

**Decided December 18, 2026.** Keep partial submission available. We declined the proposed `ALL OF` and `ANY OF` rule so users can submit early and let the server evaluate a guard as soon as enough information is available.

The server sets `Questionnaire.item.required` when it generates the form, before the user fills it out. The client validates the form it received. The server can use answers already submitted, but it cannot see edits still on the client. We do not control that client and cannot assume it runs the payer’s decision logic as the user types.

## What happens at each step

1. **Generate.** The server decides which questions to return and supplies each item's validation rules. CRL 6.4.62’s native generator derives requiredness from the underlying element’s minimum cardinality. A selected Observation with a nullable value produces an optional question in the examples below.
2. **Fill out.** The client enforces the returned flags for enabled questions. An answer of **No** counts as an answer. Leaving a question blank or clearing it supplies no value. A local edit to A does not toggle B’s required flag.
3. **Submit.** The server evaluates the submitted answers. It may have enough information to advance, or the decision may still be pending. The next adaptive response can contain a different set of questions. Keep the policy’s completion checks independent of the flags.

[FHIR R4](https://hl7.org/fhir/R4/questionnaire-definitions.html#Questionnaire.item.required) defines required answers for a completed response. [Da Vinci DTR 2.1](https://hl7.org/fhir/us/davinci-dtr/STU2.1/specification.html) also requires the client to validate the current answers before the user advances to the next adaptive set. The payer decides when the adaptive response is complete.

## Why a partial submission can matter

We seeded synthetic CEL facts for separate native `$apply` calls. CRL 6.4.62 returned both Boolean questions with `required=false` in every case. B was blank throughout this comparison.

| Decision | A | Native `$apply` result |
| --- | --- | --- |
| A AND B | No | Negative Task |
| A AND B | Yes | Pending, no Task |
| A OR B | No | Pending, no Task |
| A OR B | Yes | Positive Task |

The two pending cases had a null condition. The returned answers preserved No and the missing B separately. These checks covered server evaluation only. They did not submit a partial `QuestionnaireResponse` through a hosted DTR client.

## Why we declined the group-based rule

The proposal would make standalone questions and `ALL OF` members required, with questions inside `ANY OF` individually optional. For `A AND (B OR C)`, that would require A and leave B and C individually optional. Logical alternatives differ from multiple answer choices on a single question or a visual group of checkboxes.

A user can answer Yes to A and submit early to pass `A OR B`. For `A AND B`, a No to A can settle the guard early in the other direction. Requiring both AND answers would block that submission. If the enclosing guard requires that conjunction to be false, the same No lets the guard pass. The user should have the option to submit what they know and let the server decide whether more information is necessary.

Keep existing item flags and nullable answer records. Do not infer requiredness from logical groups or ask the client to recalculate it while the user edits. A partial submission can advance the questionnaire only when the authored logic allows it. It never overrides an explicit completion check.
