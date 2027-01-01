# Artifact Linking

**Design record · January 1, 2027 · Deferred until the four weekend fixes are in production**

The operator chose a **one-to-one supplemental relationship** for the first release. This document records the agreed scope and identifies proposals still to confirm. It does not enable a link, change a lifecycle state or authorize a migration. The weekend fixes ship separately from Artifact Linking.

## Purpose and scope

An operator should be able to open either artifact and see which policy and supplement belong together, what each supplies and whether those exact versions can ship together. Today people often discover the pair by naming convention, reconcile handoffs during delivery and manually remember to recheck the parent. A durable KELP link should carry that information through Source Updates, Nautilus, Medical Validation (MV), Package and Publish.

The first release covers **Supplemental Linking**. A standalone parent has zero or one active supplement. A linked supplement belongs to exactly one parent. Each retains its own artifact identity, work, history and review. Multiple simultaneous supplements, child selection and arbitration between children are outside this release. A replacement is an explicit change of partner.

### Two kinds of Artifact Linking

| | Supplemental | Routing |
|---|---|---|
| Relationship | 1:1 | 1:many |
| Purpose | Extend a policy's assessment | Select the appropriate assessment |
| Interface | Shared clinical inputs and outputs | Destination entry point |
| Coordinated staging | Yes, initially and when the interface changes | Generally unnecessary |
| MV cases | Available through the parent | Verify routing to each destination |
| Package owner | Parent | Routing questionnaire |
| Independent packaging | Supplement prohibited | Depends on release configuration |

```mermaid
flowchart TD
    RQ[Routing Questionnaire]
    RQ --> A[Medical Policy A]
    RQ --> B[Medical Policy B]
    RQ --> C[Medical Policy C]
    A --- AS[Supplement A]
    C --- CS[Supplement C]
```

Arrows show routing destinations. The plain lines show supplemental membership. The diagram describes the possible future combination, with B standalone and A and C paired. It does not prescribe clinical execution order. A routing destination may itself own a supplement. A routing link never consumes that policy's supplemental slot. In a paired assessment the supplement can finish locally or enter the parent. In a routing release the router owns the outer archive.

## Seven workflow rules

### 1. Link and Unlink in Source Updates

Offer **Link** and **Unlink** on the supplement's Source Updates card. Show the partner, role, current relationship state, interface revision and relevant work on both cards. Edit from the supplement. Use a maintained KELP relationship keyed by stable artifact identities and relationship type. Derive labels and reverse lookup from that record. A filename, suffix, label or shared library name alone cannot establish a link.

### 2. Establish the pair and show Linking

On first link, validate both endpoints and show the operator the lifecycle impact. Reserve both slots together. Move the target parent's authoring work to **Ready to codify** for first authoring or **Ready to re-codify** for an existing implementation. Ensure the supplement is eligible for the joint stage. Apply **Linking** to both. If KELP tracks rework separately, the new work item moves while the artifact retains its furthest milestone. Confirm which card carries the change in each lifecycle mode before implementation. Preserve source updates, holds, existing assignments and locks. An active conflicting run requires reconciliation before the switch. A repeated request for the same link must be safe.

Proposed safeguard — reject a self-link, incorrect roles, cross-customer pairing and a second active or pending partner. Show the existing pair and offer an explicit replacement workflow. Record who changed the link, why and which versions were affected. Concurrent requests must not claim the same slot.

### 3. Stage both against one shared interface

Nautilus stages the pair together. During preparation, establish one versioned interface and pin the same revision in both assignments before either is released for authoring. Keep separate run IDs, candidates, validation, deliveries and evidence. A failed second stage leaves both visibly Linking and resumable. Recover the missing step without overwriting a successful run or mixing revisions.

The interface should state the entry point, shared library identity, supplied fields, coded values and meanings, required or optional values, missing and uncertain input behavior, routes that finish locally, handoff conditions and the payload each route sends. Pin the member identities, interface revision and exact implementations separately. A new source commit alone does not prove an interface change.

Proposed label rule — show **Linked** when both members have accepted the same interface and the pair is coherent. Show verification and packaging readiness separately. A Linked label alone never proves that the resulting assessment has passed.

### 4. Recheck compatibility after changes

Check both directions on a refresh, material delivery, replacement or relink. Keep unaffected work whenever the existing contract remains valid. An unchanged partner does not need a new Codify run just to record a new commit on its counterpart.

| Change | Codify and staging action | Verification before release |
|---|---|---|
| Internal change with no change to the handoff | Stage only the changed member if needed | Verify the relevant behavior and exact pair |
| Compatible revision under the existing interface | Keep the unchanged member's assignment and reviews | Recheck affected handoffs and linked outcomes against the new inputs |
| Required interface or behavior changes | Return both to Linking and repeat rules 2 and 3 | Establish and verify the new contract together |
| Comparison missing or inconclusive | Identify the missing evidence and investigate | Keep the affected pair out of packaging until resolved |

For example, six RX501.051 Initial cases began carrying uncertainty. The fields still existed but the values reaching the parent changed. Test whether an otherwise favorable outcome becomes pending as required, even when the schema matches. A removed product, a new code or changed local-versus-parent routing also requires an explicit compatibility decision.

### 5. Make the supplement's MV cases available from the parent

On supplement completion of **Codify in progress**, copy its MV cases and associated Questionnaires and QuestionnaireResponses (Q/QRs) into the parent's review view. On parent completion, reconcile anything missing. Support either order, repeated events and later revisions. Use the same reconciliation for repair. Compare source artifact, stable case ID, source revision and content. Retain the previous revision's history and show changed evidence for fresh review. Keep both records distinct if the same case ID exists in each artifact.

The reviewer's original case, flags, verdict, order and history stay attributable to the original artifact. A synchronized copy must never create a second independent verdict, silently approve a changed case or delete history. Updating a view must not write through another active lock. Retired cases remain historically discoverable. A handoff example proves the handoff only. A linked example must also demonstrate what the parent actually did with it.

**Presentation proposal to discuss** — separate Parent, Supplement and Linked assessments sections, with a source link for each case. Decide later whether the view uses references or materialized copies and how the review tool handles edits. Either approach must make the cases and their Q/QRs available for review.

### 6. Package through the parent

The [current optional assembly contract](supplemental-external-bindings.md) allows independent production use. Under this proposal the independent packaging restriction applies **while linked**. The supplement can still be the runtime entry point while the parent owns the package. Allow the parent to leave **Ready for package** only when its supplement is also there or beyond for the exact included revision. Check for holds, reopened work, current review eligibility and linked execution of the selected pair. Recheck the exact revisions at package time so a change during packaging cannot slip through. Verify a normal handoff, uncertainty, local exits and relevant edits or clears. Keep older published releases immutable.

The parent owns the pair's package, version and receipt. Record both input revisions and the interface used. Reflect Package and Publish on the included versions only after the corresponding action succeeds. A tracking retry should reconcile the recorded action without building or publishing a second time.

### 7. Unlink and recover

Remove the current relationship, both labels and the current derived MV entries. Preserve the original cases, Q/QRs, decision history, delivered evidence and earlier package receipts. Invalidate use of the old pair for future releases. Return work at Package or later to **Ready for package** for the next release. Preserve any earlier unfinished work. This affects future eligibility and does not withdraw an already published package.

**Proposed safety refinement** — check that each remaining artifact can actually operate independently. A parent that expects supplied Product and Indication may have no way to collect them after unlink. Send affected work to **Ready to re-codify** when it needs changes, and keep a dependent supplement ineligible to ship alone. Replacing a supplement must also reconcile the former member. A partial cancellation or failure must leave the previous valid pairing or an explicit recoverable state.

## Return to this design

| Sequence | Scope | Completion example |
|---|---|---|
| 1. Supplemental Linking | The seven rules above, one pair | Link, stage, complete in either order, reconcile cases once, validate and package, then exercise unlink and replacement |
| 2. Cross-artifact decision-tree navigation | Follow a link terminal during KE or MV review | Continue in the correct Codespace with the exact revision, selected case, answers and uncertainty, then return to the original diagram |
| 3. Routing Linking | One questionnaire to multiple destinations | Resolve a standalone policy and a supplemental pair through their public entry points and verify the selected release |

Navigation is a follow-up. Offer **Continue in linked artifact** on a link node. Reuse the right Codespace when possible, otherwise offer to open one. Preserve the originating location. Require permission for the destination and avoid exporting unrelated data. If the exact version or evidence is unavailable, explain why traversal cannot continue. Review navigation should not implicitly acquire a Codify lock, save answers or change eligibility.

### Before implementation

- Confirm the precise Linking to Linked transition, when a pending change takes effect and how to present a failed stage.
- Choose review sections, copy storage, attribution and who can edit or retire a synchronized example. Keep the separate weekend work on review-linked retirement independent.
- Confirm the standalone readiness check after unlink and the rules for replacement while either member is locked, under review or already published.
- Inventory existing pairs using explicit assembly evidence. Reconcile ambiguous matches with the operator. Preserve existing runs and avoid a mass restage.
- Suggested responsibilities are KELP for relationship and lifecycle, Pipeline for staging and comparison, Nautilus for assignment and delivery evidence, CRL for execution and review behavior, and Spaces for hosting and deployment. These are design proposals.

### Existing reference points

- [KELP supplemental assemblies](https://github.com/alphora/knowledge-engineering-lifecycle-project/blob/v0.14.41/docs/fhir-packaging.md#supplemental-assemblies) describe existing packaging and shared Library handling.
- [KELP routing packages](https://github.com/alphora/knowledge-engineering-lifecycle-project/blob/v0.14.41/docs/fhir-packaging.md#routing-packages) cover standalone and assembled destinations.
- [KELP project workflow](https://github.com/alphora/knowledge-engineering-lifecycle-project/blob/v0.14.41/docs/project-workflow.md#schema6-requests-and-recovery) describes existing work tracking and recovery. A supplemental link has a longer lifetime than a particular reprocessing request.
