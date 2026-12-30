## Missing source data before a DTR question, schema 2.59

REFACTOR:grounded. Audit baseline 92fbc5880db1f2371df83ab60abb9edd363a9d98.
Target is the reviewed source-only pause change. The metadata commit records its revision.
Content 7fc87185d412c47ce055ef8e2706f53e8189a13a6028485119588416e1092995.

- Existing guidance sufficient through c44fe0a939cddeba4e028fb49384e53dfb5ec45a.
  ApplyDriver.java, class and build record preserve an interactive relative
  Patient subject with absolute entry URLs. The untagged
  interactiveQuestionnaireDtr.test.mjs case checks Start, Continue and refusal
  of a conflicting Patient URL. This matches interactive-questionnaire and
  packages/crl/docs/apply-session.md. No change to batch data or resolution.
  No owning tags changed in that interval. The three package versions, lockfile,
  release notes catalog and README are delivery metadata. The prior audit.json
  and coverage.md changes record the completed 2.58 audit.
- Kit updated in the verification steps and native-outcome-verification in
  section:verifyLoop. The producer and docs/native-batch-evidence.md now cover
  complete ordered source guards and the narrow first/otherwise case.
  In results/tests/batchEvidence.test.ts, produce-results:ordered-source-pause
  checks two matching unknowns and rejects missing, extra, reordered, answerable,
  false, conflicting, nested or linked results. The untagged guarded singleton
  checks that a downstream grouping marker cannot suppress an existing pause.
  produce-results:paired-source-pause emits CODED_SOURCE_POLICY with a synthetic
  downstream question and an otherwise branch under a synthetic canonical.
  It rejects alternatives, different or action guards, a direct input, stray
  branches or roots, missing or incorrect grouping, wrapper conditions, wrong
  or extra returned children and resource references. No new taught example.
- These tests exercise the producer with simulated responses. Offline comparison
  of 597 recorded results changed eight failures to nonterminal pauses. All 588
  generated pairs and one direct terminal stayed identical. This establishes
  classification only. A pause has no determination and stays out of review
  lists. Completion rules, policy approval and hosted execution remain separate.
- The query.test.ts retrieval assertions cover both copies. The schema and hash
  pins in authoring-kit.test.ts, run-mcp-server.test.mjs and mcp-server.test.mjs
  identify delivery. The canonical content delta is confined to the schema,
  verification step and corresponding methodology requirement.

## Untouched blanks in saved interviews, schema 2.58

REFACTOR:grounded. Audit baseline c021836996ab63121998da2c0df11b02c9ae60b5.
Audited revision 92fbc5880db1f2371df83ab60abb9edd363a9d98.
Content eeb7bd76f7cd5e5ad452c0685684cdee261a14a2d7ac9b8248f93783e6e2102c.

- Existing guidance sufficient for produce-results, interactive-questionnaire
  and mv-case-authoring. A saved interview may pause at an unanswered question.
  DtrDriver.java, its compiled class and ApplyDriver.build.json correct automatic
  submission of an untouched blank that an earlier check reads passively.
  The native-batch-evidence and apply-session documentation explains the boundary.
  No new syntax, source binding, completion rule or action comparison.
- The new untagged native-acceptance/saved-passive-pause.cjs reuses the
  progressive synthetic interview. Missing A and B must remain editable at a
  pause, a supplied valueless A keeps its retention action, uncertain B still
  completes and a lost prerequisite must fail. These exercise transport of
  existing examples. No author guidance relies on the wire representation.
- Existing guidance sufficient for the saved-form comparison. The untagged
  upgradeQuestionnaires.test.ts control matches a reordered response in
  upgradeQuestionnaires.ts by unique link and definition on a flat form.
  Question order, repeated occurrences and typed answers must still agree.
- The prior audit and coverage stamp, version manifests, lockfile, bundled
  notes and handoff image are metadata and presentation. The flowPaneHtml
  hover change and canonicalTerminal, flagWorkflowHost and mcp-server test
  changes cover display and test setup. They change no authored claim.
  No kit tag was added, lost or left without its owning assertion. The
  reviewed scope excludes hosted replay and customer conversion.

## Verified local handoffs, schema 2.58

REFACTOR:grounded. Audit baseline 6f5eec2ae6ff723fe37f34e57e257557de3ed336.
Audited revision c021836996ab63121998da2c0df11b02c9ae60b5.
Content eeb7bd76f7cd5e5ad452c0685684cdee261a14a2d7ac9b8248f93783e6e2102c.
A final determination requires a completed form. The local end of a verified
definitionCanonical route can retain its in-progress response. A handoff
does not establish a parent outcome. No change to policy emission.

- Updated produce-results, mv-case-authoring and interactive-questionnaire.
  results/tests/upgradeQuestionnaires.test.ts covers the submitted form,
  subject, exact version and target, incomplete siblings, conflicting
  activities, no-form control, Test Case exclusion and saved proof under
  mv-case-authoring:verified-canonical-handoff. submittedHandoff, runProducer,
  manifest, savedCases and verifiedRegression share this rule. The existing
  pair normalizer is exported to support comparison with the original capture.
  The delivery verifier must still replay the original native evidence.
- The unchanged canonical-terminal example supplies the nested callers for
  crl-vscode/src/canonicalTerminal.test.mjs. The question and tree display
  tests cover typed references, separate matching occurrences, saved and live
  outcomes, short IDs, hover text and retained verdict keys. The browser
  check covers warning, status, Continue, redraw and edit behavior. No new
  syntax, grammar, worked example, retrieval dependency or navigation.
- query.test.ts checks the exception and the ordinary requirement. Full kit
  and both MCP tests pin delivery. Other changes since the prior audit are
  its metadata stamp, version synchronization and release notes. These do
  not change authoring. No earlier tagged coverage was removed.

## Medical Validation owns the review selection, schema 2.57

REFACTOR:grounded. Audit baseline 6a1711c309f0a1c15f56bf8ad162e52cfdea32db.
Audited revision 6f5eec2ae6ff723fe37f34e57e257557de3ed336.
Content a1a25b69a79f93aad4d2f29ce8e69e5286edccbc5aad0e9ba5845599469db096.
The authored baseline stays in src/cel/mv/default.json. The reviewer changes
src/medical-validation/case-examples/selected.json within the MV save scope.

- Updated cel-cases, mv-case-authoring, kit navigation and emit_cel help.
  In cel/tests/editSelectedCases.test.ts, mv-case-authoring:selection-scope
  uses a standalone Policy package with two synthetic reviewable IDs, a control
  and a stub saved index. The old pair opens read-only. A byte-preserving move
  enables an edit, with the lock observed only beside the working file. Both
  same-content and different-content duplicates and redirected parent directories
  are refused. selection-edit, expected-defaults and linked-removal still cover
  order, concurrent baseline changes, flags and history.
- cel/caseLists, suite, editSelectedCases, upgradeCaseLists and the core export
  share source-relative paths. The suite, upgradeCaseLists, offPathWarnings,
  generate-disposition-path and suiteProduction fixtures exercise the split
  locations. ordered-projection, complete-list-pair and legacy-upgrade verify
  order across libraries, unsafe and missing files, and the two initial files
  on the staged copy. Existing guidance covers the unchanged physical CEL,
  provenance, selected warnings, no-form and DTR eligibility rules.
- Both maintained examples move the selected file unchanged. The Bleph guide and
  rowQuestionnaireDefaults, mvWorkspaceFixture and savedRowDefaults tests cover
  baseline preservation and reopening saved answers. policyLaunchTarget,
  provenanceFindings and their tests cover either list entry, folder launches,
  reprocessing and exact source links. correspondenceCockpit, decisionTableHost,
  interactiveQuestionnairePanel, linkMvFlags and keQaApply exercise internal
  watcher invalidation, a blocked flag reconciliation, flag linking and protection
  of the full results. These introduce no new clinical decision or evidence rules.
- list-discovery in authoring-kit/tests/query.test.ts checks the path search
  and both locations in the entry. authoring-kit.test.ts, run-mcp-server.test.mjs
  and mcp-server.test.mjs pin the full export. The single new test tag is
  mv-case-authoring:selection-scope. No tags removed. The earlier audit metadata,
  release versions, notes, flag picker assertion and stub reviewable correction
  since the baseline provide no additional authoring guidance. Local filesystem
  checks do not establish hosted lock or deployment behavior.

## 6.4.68 managed DTR and Case Examples, schema 2.56

REFACTOR:grounded. Audit baseline 16dde79347a2d23032b44eeb443153f1b63a80bc.
The intervening sections below cover earlier maintenance through 6.4.67.
The current review covers a40295d746267e85fb5ff70d4c9c785d9cd135bb through
6a1711c309f0a1c15f56bf8ad162e52cfdea32db.
Kit content 0c31b4d6b2a8fc360e4095a121ff8d7ea498881fc3e7a5f92de996a5f70bef80.

**New owning checks in packages/crl/src/results/tests**

- `suiteProduction.test.ts`, “runs nested Test Cases and keeps their pairs without offering new DTR selection”, owns `mv-case-authoring:test-only`. Both modes run five synthetic frozen cases with a published date, including one under tests/nested and one under tests-extra. Both indexes retain their pairs. With a substituted driver returning completed terminals, only the DTR run excludes nested from review and refuses a new addition. The same list edit succeeds in legacy mode. Existing installed-selection and verified-forms checks still protect the control without a form.
- `upgradeQuestionnaires.test.ts`, “requires completed DTR determinations without turning older pairs into verified handoffs”, owns `mv-case-authoring:dtr-reviewable`. A terminal bit or the unambiguous older DTR label and a completed response allow a new example. A pause, partial identity, malformed terminal, unfinished form without verified handoff evidence or Test Case cannot become a new example. The test passes synthetic returned status and the implementation digest. It does not certify a client.
- `authoring-kit/tests/query.test.ts` extends `mv-case-authoring:list-discovery` for the directory, predicate and --dtr. The kit content and both server pins change together. No prior test tag was removed. Two case-selection tags were added.

| Other evidence since 6.4.67 | Disposition and limits |
|---|---|
| results/tests/batchEvidence, suiteProduction, upgradeQuestionnaires | Updated produce-results, cel-cases, verification loop and outcome instructions. Same-call evidence distinguishes a DTR case from direct apply. The tests check operation echo, original input split, failure vs lost capture, a no-form result, Task linkage, repair refusals and response status. Keep the independent pre-run context, native result and no-replay obligations. A clean pause can remain in regression. The consuming pipeline checks original terminal and completion evidence for every case. |
| results/tests/driver, runtimeIdentity, runtimeFingerprint, compiled cache checks and qualification scripts | Internal packaging and runtime checks. Direct apply and DTR have separate identities. Compiled definitions may be reused without carrying a previous patient's answers. The new adapter is shipped with CRL. Live DTR still requires the matching runtime. No new clinical syntax or terminology guidance. |
| crl-vscode interactiveQuestionnaireDtr, interactiveCockpitReview, rowQuestionnaireDefaults, caseReviewer | Updated interactive-questionnaire and mv-case-authoring. Opening the saved pair does no live evaluation. Start and Continue use local DTR. Test doubles exercise answer pruning, independent guard facts, missing operation echo, switching, historical selections and separate decision and response state. The optional native check uses a synthetic blank, edit and return to the route. A screen result alone cannot establish a completed response. |
| canonicalTerminal, interactiveQuestionnaireAnswers, questionUnit and presentationChoiceGroups | Keep the explicitly direct apply tests for extraction and emission. They do not establish DTR completion. Projected local handoffs identify the canonical only. No claim about running the remote policy. BMI teaching identifies the intended native mode while retaining its coded resubmission limit. |
| interactiveReview, questionnaireNavigation, nodeFlagAction, browser controls, reader, two engineering reference purposes and release metadata | Existing flag lifecycle and clinical assertions stand. Open badges and picker behavior affect navigation only. Keep engineering demonstrations separate from new clinician examples. Only placement guidance changed in the shared examples. No new source semantics. |

This audit covers CRL behavior and teaching. Existing saved responses retain their
historical status until conversion. Hosted EPIC behavior, sandbox delivery and
customer conversion require separate verification.

## 6.4.67 maintenance review, schema 2.55

REFACTOR:grounded. Audit baseline 16dde79347a2d23032b44eeb443153f1b63a80bc.
The preceding reviews cover changes through 6ee31f439a5b9ac8ccb0bb77a8130aceafb163f2.
The new interval ends at 82bc689f0141141a3c7d1b3cd7a871238821cf4d plus release metadata.
All 380 @kit lines match the audited revision by file and text. No owning assertion or
authoring example changed. Kit content remains
c941e21cbfc5bc54997a17f4463d07621586dab13cc29ff1a8e6543731771c3e.

| Changes and checks | Disposition |
|---|---|
| crl-vscode correspondenceCockpit, flowPaneHtml, unpinnedTreeFocus and questionnaireNavigation tests | Viewer navigation only. A repeated case flag goes to the first direct test of the question on the route. Computed inputs and helper bodies retain their badges. With no direct test, the original first match still wins. Checks include negation, folded criteria, repeated clicks, a pinned route and a table row. The viewer reads existing case and concept identities. No change to authoring, flag storage, generated definitions, answers or evaluation. |
| Three version manifests, lockfile, release notes catalog, README, one synthetic image and this ledger | Release metadata and reviewer instructions only. |

## 6.4.66 maintenance review, schema 2.55

REFACTOR:grounded. Audit baseline 16dde79347a2d23032b44eeb443153f1b63a80bc.
The preceding reviews and the delivery records through 336cdca0786f5428cc36b96bf51c33b8aa794609
cover the earlier interval. This check extends through a61fb8990ea30bb454318ba06e8f67f45978e2c5
and the release metadata. The 380 @kit lines in *.test.ts, *.test.tsx, *.test.js and *.test.mjs
are unchanged by file and text from the audited revision. No owning tag or assertion changed
in this release. The kit content hash remains
c941e21cbfc5bc54997a17f4463d07621586dab13cc29ff1a8e6543731771c3e.

| Changes and checks | Disposition |
|---|---|
| crl-vscode caseDisplayName, correspondenceCockpit, cockpitWebviewScript, decisionTableHost, interactiveCockpitReview, nodeFlagAction and treeInteractionHost tests, Bleph README | Reviewer display only. The FHIR target, flag, case, route and verdict choices show case names, distinguish duplicates and retain the underlying IDs. The F5 example illustrates moving tree focus without changing the saved case or its questionnaire answers. No change to CEL case identity, saved defaults or authored rules. |
| correspondenceCockpit and unpinnedTreeFocusWebview, questionnaireNavigation and decisionTableWebview tests | The first displayed match on a flagged route wins, including repeated clicks, a pin or a table row. The selected ring carries the glow while verdict fills stay readable. These are navigation and styling checks. Flag storage, case paths and computation are unchanged. |
| Three manifests, lockfile, notes catalog, README, two synthetic images and this ledger | Release metadata and viewer instructions only. No effect on kit guidance, language, emission or runtime. |

## 6.4.65 maintenance review, schema 2.55

REFACTOR:grounded. The audit baseline is 16dde79347a2d23032b44eeb443153f1b63a80bc.
The reviews below cover the interval through 469702cd2ea7867289ac409b712b0438ede55217.
This review covers the remaining changes through 850596489cd0a22c327d5b7a007da1a77a564eab
and the release metadata. The content hash remains
c941e21cbfc5bc54997a17f4463d07621586dab13cc29ff1a8e6543731771c3e.
The test inventory has 408 matching @kit lines at both revisions and no changed tags.

| Changes and checks | Disposition |
|---|---|
| crl-vscode correspondenceCockpit, flowPaneHtml, unpinnedTreeFocus and its webview. decisionTableHost, interactiveCockpitReview, questionnaireNavigation and flagDrawerPan checks. Bleph README | Viewer behavior. A flag reveals its target on the selected branch. The question picker labels occurrences by case and distinguishes repeated uses. The zoomed navigation and repeated-question checks concern focus, scrolling and labels. No authoring syntax, case identity or selection contract changes. |
| cli/run-reassign-mv-flags, flags/reassignMvFlags and its tests, bin and lock entries, docs/mv-flag-review-contract.md | Reprocessing and save operations. Fixtures cover linked concept and decision targets, delegation, retained live targets, answer terminology, missing and paused cases, multiple actions, unlinked flags and redirected storage. Only an orphan with a single resolved terminal can move. Check mode reports orphans without writing. Existing case identity and decision guidance still applies. The command uses local execution for placement and makes no native evaluation claim. |
| Version manifests, notes, picker screenshot and ledger | Delivery metadata and review instructions. The kit, language, emission, runtime and MCP guidance keep their existing scope. |

## 6.4.64 maintenance review, schema 2.55

REFACTOR:grounded. Reviewed the interval from 16dde79347a2d23032b44eeb443153f1b63a80bc
through 0e21e732e751e18819391ec58a6bbed18d3be3e3 and the release changes.
The prior review below covers 6.4.63. The stamped authoring content remains
c941e21cbfc5bc54997a17f4463d07621586dab13cc29ff1a8e6543731771c3e.

| Changes and checks | Disposition |
|---|---|
| Saved case reader, selection edits and SDK export | The viewer checks each saved pair by frozen ID. Additions require the corresponding saved pair. Production, retry, staging, language, engine pins and qualification retain their existing requirements. |
| Case Reviewer, interactive Default, demo and tests | Review consumes the existing saved answers across viewer updates. Live operations still need the native adapter. No changes to authors' case lists, clinical expressions or expected outcomes. |
| Documentation, release notes and versions | Authoring guidance still calls for delivery verification. The viewing instructions distinguish this from reading a single case. The SDK authoring kit, MCP guidance and kit stamp remain unchanged. |

## 6.4.63 maintenance review, schema 2.55

REFACTOR:grounded. Reviewed the interval from 16dde79347a2d23032b44eeb443153f1b63a80bc
through eadaa0ccbd52120f696b35b006ac9c9d3006b229 and the release changes.
The stamped content remains c941e21cbfc5bc54997a17f4463d07621586dab13cc29ff1a8e6543731771c3e.
The previous audit and ledger describe the same authoring content.
Spaces receipt 468e82fa confirms 6.4.62 for all three sandboxes targeted by
this release-notes export. Production and staging are outside this rollout.

| Changes and checks | Disposition |
|---|---|
| Case Reviewer, flag workflow, cockpit, decision table, review icon and navigation tests | Linked-case focus, flag badges, picker counts and cancellation are review controls. They add no authored form, case ID or decision syntax. |
| Interactive review, manual defaults and browser harness | Operator guides follow displayed order and omit ambiguous groupings. Flags identify the current case. Evaluation and question ownership are unchanged. |
| CRE publication and decision table fixtures | Six test injections now intercept the evaluation projection. The verdict paint fixture supplies the closed flag drawer state. Authored examples, expected decisions and publication behavior are unchanged. |
| Release metadata, notes, example manifest and explicit flag-linking utility | The utility operates on existing named cases and flag records outside authoring. No CEL example or list is created. The SDK, both MCP help surfaces and the kit stamp retain the existing contract. |

## Opt-in complete System URI limit, schema 2.55

REFACTOR:grounded. Baseline 6d2502f064e4ad026486907b99885c60e6ddcfb1, schema 2.54,
content 650e59e6d0dfc4c5963293bbc46ff8c7584539e3eaeaa2a08c47fd42d037b3b9.
The audit metadata and ledger after that baseline record the prior review. Through
c0e301c0a the other changes are dependency manifests, build exclusions for the FSH
transformer, release notes, example result manifest and ADR 0002 about server-time
required flags. None changes the supported authored forms. The intake flags remain
unchanged. No owning test changed in that interval.

| Changes and evidence | Disposition |
|---|---|
| fhir-emitter/{slug,systemIdentity,metadata,types,localDomain,codeSystem,namedAnswerSet,structureDefinition,activity,closureOrchestrator}.ts and tests/{systemIdentity,activity}.test.ts | Update named-answer-options. An optional full URI limit budgets a generated id including hash and suffix. Explicit identifiers keep their authored spelling. The tests cover the inclusive boundary, collision handling, invalid targets, authored and external values, final resource fields and a System embedded in a disposition expression. |
| imports/{emit,validate,preparePublicationContext}, emit/{publicationContext,publicationProgram,effectiveRepresentation,externalBindings}, cql-emitter/{emitCQL,lowerLocalCodes}, cel/{localMembership,emitter/emitFhir,emitter/types}, cre/run, validator/{validator,answerOptionsValidator}, mcp/server and SDK index | Keep the pre-existing language. Use the same effective base and limit across publication, validation, membership, facts and output. Document migration of persisted answers if their System changes. Synthetic source, prepared and direct CQL, CRE and emitted definitions are checked separately from native evidence. imports/tests/externalBindings.test.ts checks component identity and an imported disposition. Case publication checks generated and explicit Systems and preserves source diagnostics. |
| authoring-kit/{index,navigation}, authoring-kit/tests/{authoring-kit,query}.test.ts and standalone and bundled MCP checks | Only named-answer-options and its navigation entry change in the payload. Search by systemMaxLength, System URI length or answerCodeSystemIdentity. The existing terminology prerequisites and reference artifacts still apply. |
| docs/named-answer-valuesets-and-presentation.md and SDK identity functions | Show the package option, how to call both formatters from logical inputs and when to coordinate migration. Pipeline owns the final check after assembly. No target activation, runtime rollout, hosted-client verification or proof of external acceptance. |

Reviewed content commit 16dde79347a2d23032b44eeb443153f1b63a80bc, schema 2.55, content hash c941e21cbfc5bc54997a17f4463d07621586dab13cc29ff1a8e6543731771c3e.
550 checks passed across 18 test files. The synthetic native checks confirmed the generated local System in compiled ELM, the two named choice codings in a Questionnaire and ten expected guard outcomes. The standalone MCP probe retrieved the updated guidance and emitted both complete Systems at 100 characters.

## Protect case selection during Medical Validation, schema 2.54

REFACTOR:grounded. Baseline c32a8a81db7adad0c9bb3f6b6304efb564126e09, schema 2.53, content 7b8e0a1ec645980b1403d8fd1435e5499933d7905ca789c889e6354565dca647. The subsequent 89a185d00 stamp recorded that review and changed no teaching. This interval includes the Case Reviewer through 5eff0fb4addaab0975a9d4ed6dec257ae8a3ea5f and the 6.4.61 release preparation. Compare those revisions with the reviewed content commit below for the full file inventory.

| Changes and evidence | Disposition |
|---|---|
| cel/editSelectedCases.ts, cel/tests/editSelectedCases.test.ts, flags/{flagVocab,mvFlagStore}.ts, flags/tests/mvFlagStore.test.ts and the SDK export in index.ts | Kit updated. The SDK protects a row linked to a flag, including an approved flag. The linked-removal test puts an approved flag on left and attempts a replacement. The expected-defaults test changes the baseline order without changing the selected list. The optional ordered default guard rejects the stale edit. The flag reader tests require complete validation and stable deduplication before list creation. Never discard flag history to make a case removable. |
| authoring-kit/index.ts, tests/{authoring-kit,query}.test.ts, cli/tests/run-mcp-server.test.mjs and crl-vscode/src/mcp-server.test.mjs | Kit updated. The existing list-discovery test checks that the complete mv-case-authoring entry explains expectedDefaultCaseIds, continued protection after resolution and unverifiable flags. Two new ownership tags on the SDK tests above. No removed tags. The three delivery checks pin the new schema and full content hash. The two-field example still works when no decision depends on the observed baseline. |
| results/spawn.ts and results/tests/verifyJar.test.ts | Existing produce-results guidance is sufficient. Bounded reads still hash the whole engine and check its launcher. Short reads, overlap boundaries, an empty file, growth, premature EOF, stale trailing bytes, read errors and descriptor closure test internal verification mechanics. No new runtime selector, Java class or engine identity. |
| Bleph example, .gitattributes, workspace launch, source links, list manifests, saved patient data and forms, mvWorkspaceFixture, savedRowDefaults, rowQuestionnaireDefaults and associated checks | Existing guidance covers one regression inventory, an ordered default and working list, and verified results per producer. The example uses 52 synthetic cases across two files with 18 defaults. Fixture verification checks actual selection, manifest integrity and every form. This is evidence of binding and usability, not clinical fidelity. |
| crl-vscode Case Reviewer, cockpit layout, navigation, serialization, flags, verdicts, source focus, Decision Tree and Table, FHIR panel, LForms controls and tests, tree fixtures, MV documentation and release media | No new language contract. Presentation and navigation tests cover filtered focus, saved answers, independent ad hoc answers, comparison, group toggles, U disclosure, verdict persistence, flagged cases and restoring the list. The new location of Default is beside Reset. The earlier reference to More describes the prior layout. Case selection does not change the underlying regression facts or establish a native result by itself. |

Reviewed content 6d2502f064e4ad026486907b99885c60e6ddcfb1. Schema 2.54, content 650e59e6d0dfc4c5963293bbc46ff8c7584539e3eaeaa2a08c47fd42d037b3b9. Discussions 1778–1781. Seven focused suites passed all 278 checks. Native replay and independent result verification covered the 52 synthetic Bleph cases, 18 initially selected, with all 104 saved forms and patient bundles byte-identical. These checks cover local behavior only.

## Percentage and millisecond Quantity thresholds - schema2.49 maintenance

REFACTOR:grounded. Baseline completed audit04657bd7222763eff9c466a8853314a79d702f67, schema2.48/content66dc778106e7986e52b1a6f0a1d89c0993ffd2a51c982311441791695abea8db. Feature baseline develop7c7a83cc0c79bf32d729d2752b798d048e5a0699. Reviewed content target 4ca314c2ddbdab6cd42b73ed760405d57e197a62; finalized in the separate metadata-only audit stamp. Schema2.49/content10496ccfe465096fe31a3ec14dba93eac27828b9ae900958ee2460bbb676fed8. Full changed-path inventory: maintenance-quantity-thresholds-paths.txt. Plan1507, code1508. Operator requests numeric LVEF% and QRS/PRms thresholds; pictured LVEF55% or less requires inclusive AtMost. No clinical threshold recommendation, customer policy migration, runtime upgrade or release is inferred.

| Paths, assertions and meaningful inputs | Disposition / limits |
| --- | --- |
| Baseline to develop package.json/package-lock plus both package manifests, release notes README/catalog | Not author-facing for this feature: inspected eight-path interval contains6.4.53 to54 version/release text, no dependency/runtime/logic change. Prior audit/ledger stamp pins reviewed04657bd7; metadata only. |
| emit/publicationQuantity.ts, publicationProgram.ts, publicationProducer.ts; cql-emitter/renderPublicationQuantity.ts and emitCQL.ts | Kit updated: text-answers threshold clause and concept-layer definition teaching admit inclusive AtLeast/AtMost. Required prepared comparison discriminator; shared TS/CQL unit map adds isolated % and ms factor1. Exact arithmetic, timestamp/selection/unknown/error contracts retained. Admission reorder changes only diagnostic priority (unsupported production before missing code), not admission. Malformed candidate validation and declared-unit normalization precede selection; without a declared unit only a selected otherwise-valid Quantity consumed by a threshold is checked for comparison-unit support. Valueless candidates remain unchanged; the normalization contract applies to numeric values. Both helper functions emitted in existing threshold/BMI gate, so generated CQL bytes change even for existing BMI/AtLeast consumers; no catalogue, driver, engine or customer goldens rewritten. |
| emit/tests/publicationQuantity.test.ts - inclusive lower/upper boundaries, admission/emission, unsupported spelling, wrong result/operand and nested age tests | Kit updated. text-answers:quantity-thresholds covers %/ms/m/kg/m2 exact55+/-1e-8/equal/zero/negative, both comparators, code over display, missing/valueless, invalid units/system/comparator, ratio1/s/prototype name/cross-dimension, >8places and >1e6. Ordinary preparation/emission covers both operators/%/ms/kg/m2 direct+partitioned; milliseconds/seconds/1/s/mm[Hg] rejected with supported-unit diagnostic. Known Below/Exceeds patterns remain refused with inclusive-only guidance; wrong value type/nonQuantity operand/nested retired age refusal is negative boundary coverage, not positive author guidance. |
| emit/tests/quantityIntake.test.ts unsupported threshold negatives | Existing guidance sufficient: unchanged d/wk/h/d/1/toString/constructor refusal remains; strengthen assertion to exact offending unit and diagnostic kind after diagnostic text improvement. |
| emit/tests/questionUnit.test.ts - ordinary validation accepts both inclusive operators and rejects spelled-out unit | Kit updated, text-answers:quantity-thresholds-validation. Actual imports validation for %/ms x both operators;2preparation rows reject declared% against thresholdms and the inverse; existing profile-unit/normalization/type/packaging guards unchanged. |
| cre/tests/publicationQuantity.test.ts x both inclusive operators with unit identities and imported owners | Kit updated, text-answers:quantity-thresholds-cre. Shared quantityThresholdSource; %/ms x both operators x local/imported owner, four exact numeric rows + missing pause (40CRE cases). CEL FHIR retains unit code, actual CRE passes expected activities, imported CQL emission checks the actual comparison-specific candidate call. CRE is prediction, not native proof. |
| Plan1507 and code1508 discussion records | Not author-facing: actual review requests/responses, counts, dispositions and measured proof. No language rule is sourced from a reviewer assertion alone. |
| authoring-kit/quantityThresholdExample.ts and index/navigation.ts; docs/CRL-NORTH-STAR.md and typed-intake-answers.md | Kit updated. Two complete synthetic examples quantity-percent-upper-bound and quantity-ms-lower-bound are the same pure source generator used by owning tests, configured with package.json crl.canonicalBase. Numeric entry/unit identity remain explicit; no ratio scaling/time conversion. New forms explicitly unavailable in released6.4.54. Discovery aliases LVEF/milliseconds/ms/QRS/PR/at-most reach text-answers and example semantic prerequisites. Existing BMI input domain remains positive mass/length only; no stale old unit allowlist retained. |
| authoring-kit/tests/query.test.ts, authoring-kit.test.ts, cli/tests/run-mcp-server.test.mjs, crl-vscode/src/mcp-server.test.mjs | Kit updated: real schema/content identity repinned from built full payload. Overview measured39485bytes after2new indexed examples/aliases; bounded guard grows39000 to40000, still complete and well below full payload. Three new search rows verify LVEF/milliseconds/at-most discovery. Existing full/entry/export/artifact-emission gates retained. No new abstract behavior suite. |
| crl-vscode/src/questionUnit.native.test.mjs | Kit updated, text-answers:quantity-thresholds-native. Shared % at most55 and ms at least120; actual applySession with verified pinned engine2ee7aa8e checks Start/no measurements, standard unitOption, exact boundary updates, zero, unchanged resubmission, explicit clear and incompatible1/s error. Existing declared BMI native session is the shared-helper regression control. New paired-candidate tests use older1ms and newer55%: declared% returns a normalization error even with the newer valid answer; undeclared selects55% and recommendsMeets. CRE/CEL counterpart returns explicit per-case error on typed admission and passes undeclared, with both facts retained. Both eight-call sessions passed. Typed invalid-unit tests exercise normalization; two additional actual calls with NO declared type unit prove the comparison group guard itself rejects ratio1/s. Existing BMI control passed in a separate retry root after the lead corrected an overlapping dist rebuild. This Windows synthetic proof is not Linux/installed/UI/customer-policy qualification. |

Tag delta: adds text-answers:quantity-thresholds, quantity-thresholds-validation, quantity-thresholds-cre, quantity-thresholds-native, quantity-thresholds-native-unit-guard, quantity-thresholds-candidate-order, quantity-thresholds-native-candidate-order; existing query discovery tag gains3rows. No tags/owning assertions removed. Untagged negative admission cases explicitly dispositioned above. Existing guidance sufficient for unchanged mass/length conversions, BMI arithmetic, source metadata/actual validity, missing/valueless unknown, selected-value errors and immutable raw input; this feature does not change those contracts.

Validation: initial owning4files85/85passed. Expanded9files351passed/2failed on missing schema changelog and measured overview bound; both corrected. Four kit files240/240pass after corrections, including actual reference-artifact emission and retrieval/export assertions. Core+extension compile/typecheck passed. Final core/kit9files358/358pass (after7diagnostic-test failures were corrected: actionable admission ordering and exact offending-unit assertions). Real core stdio MCP smoke passed; extension MCP37/37passed. The final declared-unit native sessions passed2/2; separate BMI+MCP targeted run6pass/42unselectedskips; untyped comparison guard+MCP run7pass/43unselectedskips. Raw receipts preserved on operator storage; no successful native replay. Native reviewer0C1I0N/external0C6I6N: Accept8/Refine4/Reject1, all consequential corrections above; Final core/kit9files360/360pass; publicationProgram30/30pass separately. Native round2 converged0C0I0N; external round2 had0C1I4N, all5accepted through precise declared/undeclared teaching and stronger boundary tests. Round3native0C0I0N; external0C2I3N, all5closed by lead (Accept4/Refine1) with exact existing-message proof, new declared/undeclared older-bad/newer-valid CEL/native pair, and precise numeric/threshold-only wording. These were test/doc corrections; production comparison code did not change after round2. No unaddressed finding or gap in this bounded scope; final external counts are retained honestly, not relabeled as0. Supported%versusms native mismatch passed. Final measured9core/kit files362pass plus30publicationProgram tests =392distinct focused core checks. Native8targeted checks passed across27same-call receipts: two8step numeric sessions,6step BMI control,3single-call unit guards and2paired-candidate controls. Final candidate-order+kitMCP run7pass/46unselectedskips; no failed native run is counted as passing. Original five stage-distinct diagnostic messages verified directly from saved receipts, without rerun. Source Windows evidence is separate from Linux/client/customer qualification.

## Named native retention conditions - 6.4.54 bounded implementation maintenance

Baseline completed audit cd7dbbcc40d59af4139710acd26e01ba6271a769, schema2.48/content66dc778106e7986e52b1a6f0a1d89c0993ffd2a51c982311441791695abea8db. Reviewed implementation target 04657bd7222763eff9c466a8853314a79d702f67, schema2.48/content66dc778106e7986e52b1a6f0a1d89c0993ffd2a51c982311441791695abea8db. Full baseline-through53 interval is inspected in maintenance-retention-identifiers-paths.txt. Its release/audit/notes/provider/tool-inventory/qualification changes are delivery maintenance already dispositioned in the deployment-integrity section. New implementation corrects generated condition transport, with no authored spelling, clinical aggregate, engine, driver, native/session API or kit-content change.

| Owning changes/assertions | Disposition |
| --- | --- |
| emit/publicationInputs.ts extracted declaration-owned definition/question traversal; emit/retentionPredicates.ts shared passive-slot and prerequisite inventory; fhir-emitter decision/orchestrator consume it | Existing named-answer-options:available-wire-state, selected-answer-aggregate:question-inputs and interactive-questionnaire guidance sufficient. Passive checks ask no absent alternatives, preserve supplied answer/clear slots, pause behind earlier unresolved guards. Optional uncertainty annotation remains tree-only. This is executable transport repair, not a new authoring rule. |
| imports/retentionDefines.ts/emit.ts append deterministic owned named predicates with public DefineLedger enrollment; booleanTotality plan-retention-condition allows explicit transport-only Coalesce boundary | Not author-facing. Named reach/presence helpers resolve in the PlanDefinition's actual physical Root/Interface library. Boundaries apply only to existing total transport predicates, never authored nullable clinical guards. Errors still propagate. |
| generatedRetentionExpression.ts WeakMap deleted; planExpressionInvariant removes inline exemption; tests require every PD expression to resolve as public identifier, remove carrier from real manifest to observe refusal | Not author-facing. Removed assertions tested in-memory provenance, which did not establish native execution. Missing helper/inline carrier negatives are observed; no semantic oracle weakened. |
| imports/tests/retentionDefines.test.ts Root/Interface owner rows, deterministic CQL-only/two-lane equivalence, same-name imported inputs, coded aggregate own question, prior gathered input, generated-name collision and unsupported legacy bridge | Existing guidance sufficient. Assertions inspect actual emitted profile/condition bindings and ledger coverage. Legacy alias/exists bridge to selected publication remains explicitly refused publication-unsupported-context, rather than relaxing a language limit to create a passing fixture. |
| Existing passiveRetention scoped wording and progressive/nested actual profile counts; new test/acceptance/retention-owners fixture shared by public source tests and native8step harness | Existing current-answer guidance sufficient. Source checks establish emitted shape/bindings, not native behavior or medical-policy fidelity. New native control verifies supplied unused uncertainty, exact returned-pair resubmit, clear over stable older supplied answer, and cleared resubmit for BOTH physical owners with imported answer profiles. |
| Actual corrected original705eightcase export, original probe/receipt/raw native artifacts and offline expected Task check | Bounded defect reproduction corrected. All8CELexpected activities match one raw Task each, zero error/fatal outcomes, all retained file sizes/hashes verified. Customer narrative fidelity, Pipeline's48case classification and UAT remain with Pipeline/operator. No old evaluation replayed merely to obtain historical evidence. |

No new/removed kit tags or canonical content bytes. New untagged transport tests dispositioned individually above. Stable owning available-wire-state tag retains its actual behavioral assertion with identifier-body lookup. Native plan1458 0C2I1N Accept2/Refine1, code1459 0C0I0N converged. Configured external arm unavailable earlier same chat, not retried.54focused tests, source core/extension builds/types, native21passive+8owner controls and original705eightcase native checks pass. Full source, actual packaged Windows/Linux and publication gates are tracked separately and must not be inferred here. Separate auditedRevision stamp follows the committed reviewed implementation.

## Deployment integrity — schema2.48 bounded maintenance (6.4.53)

Release-gate followups after the implementation stamp: audit scope was shortened without changing kit content or its existing bounded-overview assertion; the complete 94-test query suite passes. Installed qualification now exclusively saves original requests before dispatch and original MCP envelopes before validation, and refuses reused run directories before changing diagnostics (both refusal controls observed with zero native calls). These are qualification/metadata changes, not author-facing runtime or clinical behavior. The real MCP inventory assertion was corrected to keep the new native_runtime_context entry in its sorted 26-tool position; no tool or assertion was removed. Original gate failures are retained in release evidence; final exact-source CI and installed gates remain separate requirements.

Baseline completed stamp `6232b83e89a8d53dbad7ccee5a743dfcd2de3314`, schema2.47/content70ef410fef7cff81a1ffa70fe35ab42876bb1735be05f092732d94a3b51374e4. Its metadata stamp53b4100 and release40a0b767 change only reviewed stamp/version/MCP pins/notes and verifier raw QR canonical correction (1344), dispositioned as delivery/metadata; no unreviewed semantic interval. Reviewed implementation target `cd7dbbcc40d59af4139710acd26e01ba6271a769`, schema2.48/content66dc778106e7986e52b1a6f0a1d89c0993ffd2a51c982311441791695abea8db, is bound by the separate audit stamp. Full changed-path inventory maintenance-runtime-context-lf-paths.txt includes baseline-through52 plus current owned changes; all changed assertions/fixtures listed below. Existing clinical expectations/CRL/CEL/oracles/Java/engine unchanged.

| Owning changes and asserted observations | Disposition |
| --- | --- |
| runtimePreparation.ts extracted exact old producer preconditions, no altered default diagnostics/Java discovery/bounds/admission; runtimeContext.ts + runtimeIdentity.ts; suiteProduction tests: no-evaluation independent probe followed by same-process bound batch, wrong4bindings refuse beforeclear/calls, mode/bounds/Java path/bytes mismatch despite same defaults, equivalentboundsreorderedkeysaccepted, boundempty preservesoldoutput, percasechecks preserveearliersuccess/no replay | Kit updated produce-results: supported maintained prebatch probe/caller-owned pinned immutable process, exact settings and original receipt, optional expected binding. Mocked ownership tests prove mechanics, not Java engine or medical correctness. Existing unbound/zero-case/sixworker/retry/cleanup tests retained. |
| runtimeIdentity.test.ts uses transpiled actual module in disposable child, replacement/addition/removal afterstartup must refuse; missing/unreadable startup nativefiles withnativeoff allowpuremoduleloadandboundrefusal; runtimeFingerprint existing tests preserve retry algorithm/defaults | Kit updated immutable-installation/loaded-code boundary; no attestation from current files alone. Source-process tests do not certify a maliciously modified launcher or arbitrary JVM shared libraries. |
| MCP nativeEvidence tests: new probe enablement/structured available-unavailable and expectedbinding forwarding/schema, disabled dispatchesneitherprobe norproduce; actual tool lists add native_runtime_context in both maintained MCP integration tests and qualification inventory | Kit updated supported invocation/discovery; existing runtime enablement and tools-delivery claims remain exact, no count/assertion weakening. |
| .gitattributes/scoped catalog .cql LF; loadCatalog/copy-catalog/esbuild; catalogEol unit mixedCRLF/bareCR; catalogDelivery test actual emitter->standalone->executionLibrary->Git eol=lf blob exactbytes for CRLCommon/CaseFeatureCommon, FHIRHelpers standaloneonly | Kit updated canonical LF before any binding/evaluation/delivery. No CQL logical token change or new FHIR Library; standalone FHIRHelpers remains absent from authored runtime definition resources. Git-byte check requires no clinical evaluation. |
| authoring-kit index/navigation/unit pins and query guidance | Kit updated current full/summary/aliases, same canonical owning rule; no new clinical rule or changed language example. Source content hash and separate audited target remain mandatory. |
| installed/Linux qualification helpers and runtime/public identities | Bounded delivery proof: independent same-client probe before existing2new generic native calls, altered context controls refuse without eval, actual runtime files/pins/receipt and original capture outcome/hash checks. No oldpolicy replay; freshSDK/VSIX/sourceCI/Linux and Pipeline adapter uptake remain separate pending gates until executed. |

New stable owning tags: produce-results:independent-runtime-context, produce-results:canonical-cql-bytes, produce-results:catalog-delivery-identity. Existing independent-outcome, retry, failure and clinical proof tiers retained. Native1373planconverged afterAccept4;1374codeconverged afterAccept4 (startupsoftload,boundssort,requestedboundsverification,isolatednegativecontrol). Focused267ownerchecks/9filesPASS; core53build/noEmittypecheckPASS. Actualindependentverifier7negativecontrolsPASS andremovedboundsassertobservedFAILwith0nativecalls. No erasedexpectedoutcomes/goldens; priorharnessfailuresretainedandcorrectedwithoutproductworkarounds. New implementation/API is runtime/tooling; full-boundary installed qualification must not be inferred from source unit success.

## Native batch evidence — schema2.47 bounded maintenance (6.4.52)

Prior completed stamp: `26a3413bf51b8679990c103fda6ce23f49f2b9b6`, schema2.46,
content `ee5ba4d8bcd791aae1d3533593eeed225f4a7530be2c5102a52361c12f6fbd93`.
Complete prior-stamp through implementation target
`94dd03cb992cca5497df5bd74162fbfed436950c` path inventory is
`maintenance-native-evidence-release-paths.txt`. Earlier UI/Decision Table/release
intervals have their dispositions in the following maintenance sections. New
implementation since released `154a1bace2c84d09c4016d19f885aac6aacf0b31` is the
raw evidence boundary plus human legend cleanup; no compiler/clinical/Java/engine
semantics change. Reviewed guidance target `6232b83e89a8d53dbad7ccee5a743dfcd2de3314` is bound by the separate audit
stamp. Pending release metadata is not an audited SHA.

| Owning changes and actual assertions | Disposition |
| --- | --- |
| `results/batchEvidence.ts`, `nativeOutput.ts`, JSON schema; `batchEvidence.test.ts`: duplicate case names retain separate identities; original repository/Task bytes and every descriptor hash; write failure preserves one native call and clinical Q/QR; no-form raw Task stays distinct; timeout/cancel/output-limit/uncertain cleanup incomplete; invalid UTF8 retained; retained/not-run unavailable; bounded total/artifact/partial/rename storage; every intermediate index schema-valid; unsafe linked/overlapping roots refused | Kit updated `produce-results`: optional same-call raw evidence, explicit capture failure and completeness limits, private bounded storage, no historical replay. Tests establish capture mechanics, not clinical correctness, universal runtime attestation or customer acceptance. |
| `results/produce.ts`, `runProducer.ts`; `suiteProduction.test.ts`: six selected calls/index rows at workerLimit6, unchanged ordered clinical manifest; retry makes zero calls and marks retained success capture-unavailable; unsafe root rejected before results replacement | Kit updated same rule and retrieval terms for evidenceRoot/--evidence-root. Existing concurrency/retry guidance remains sufficient: no scheduling/clinical-state/default-limit change; evidence does not convert a retained result into a fresh evaluation. |
| `nativeWorkerOwner.ts`, `ownedProcess.ts`; owning tests preserve exceptional original bytes/control before cleanup, identify unreadable logs; evidence failure does not retire successful worker; actual replacement PID and request-versus-worker-exit origin; real Node transport invalidUTF8 | Existing native-lifetime guidance sufficient. New capture provenance supports same-call evidence; the producer's synthetic worker tests do not certify medical outcomes. Windows raw transport can include supervisor protocol, which is labeled, not represented as pure JVM stderr. |
| CLI/MCP/index exports, `nativeEvidence.test.ts` in both entrypoints: option discoverable/forwarded; incomplete capture produces CLI2/MCPisError even with clinical failed0; omitted option preserves prior result behavior | Kit updated default produce-results clause and main prose; query discovery checks optional evidence. Existing authored outcome-verification obligation unchanged. |
| `cli/tests/run-mcp-server.test.mjs` and `crl-vscode/src/mcp-server.test.mjs`: real MCP full-kit schema/hash pins advance to 2.47/70ef410f with the audited content | Existing guidance sufficient. Delivery-identity assertions remain exact; old 2.46 pins are updated rather than weakening matching or replacing independent outcome checks. |
| `docs/native-batch-evidence.md`: exact outer runtime digest matches preserved actual sample; changed version/property order mismatch; nested fingerprint lacks full runtime/env preimage | Kit updated limitation: nested hash requires separately trusted historical context, otherwise verification unavailable. Full consumed definitions/CQL are not a substitute for caller-owned original source/import provenance. No raw credentials disclosed, no automatic audit verdict. |
| `flowPaneHtml.ts`/owning test, toolbar/component-view docs, release notes screenshot/catalog/version manifests/lock and prior release/UI files | Not author-facing: human Groups legend removed, conditional connector/clinical behavior unchanged. Existing prior-ledger dispositions apply to unchanged older files. No syntax, question, expected clinical oracle or reference artifact changed. |
| `scripts/qualification/installed.cjs`, `batch-evidence.cjs` | Delivery qualification only: enables capture on the same existing two generic native calls and validates exact raw/derived parity, Task multiplicity/code, unanswered Q/QR, exact manifest inventory, file/binding identity and retry0calls. Raw QR binds the returned Questionnaire URL and explicit version; normalized MV pair references remain a distinct output. Mutated copied evidence exercises raw mismatch, contradictory Task, wrong/duplicate case, missing raw file and populated unanswered QR refusal without native calls. Does not add duplicate evaluations for capture. Fresh installed/Linux evidence is a release gate, not a source-test claim or blanket customer qualification. |

New owner tags: `produce-results:raw-same-call-evidence`,
`produce-results:evidence-failure-separation`, `produce-results:evidence-no-replay`,
`produce-results:evidence-parallel-retry`, `produce-results:raw-evidence-discovery`.
No existing tag/clinical assertion/fixture is removed. Source implementation checks
138 passed before this teaching update; kit/query187checks pass after final guidance review. Final installed release
qualification is recorded separately in discussions1341/1342 and release receipts. No full prior claim census is restated or silently re-audited.

## MV panel correction release 6.4.51 — bounded UI maintenance

Reviewed implementation delta: released baseline `658482345baf9187206feba674f26cea34c5f3c7`
through accepted local feature `df0709644b2faa32a1a075d93ccc359c31f87880`.
The complete delta plus pending release metadata/media is inventoried in
`maintenance-mv-legend-left-release-paths.txt`. The earlier audited-revision
interval is covered by the preceding maintenance sections. Schema 2.46, canonical
kit content/hash and its audit stamp remain unchanged; this is not a new full audit.

| Owning changes and assertions | Disposition |
| --- | --- |
| `correspondenceCockpit.ts`, `decisionTableHost.test.mjs`: separate Source column before Tree with Result/FHIR preserved; manual closure; delayed focus and duplicate opens; stale policy during focus; timeout/listener cleanup/retry; closed or retargeted tree during split; user-occupied group and split error retry | Not author-facing. Editor focus/group ownership and current-policy display checks do not change authoring, questions, clinical inputs, guidance or evaluation. Existing pane renderer and width controller are reused. |
| `flowPaneHtml.ts` and its test: exactly one glowing swatch per ANY OF/ALL OF label | Not author-facing. The human legend changes only; authored group operators, condition truth, execution and connector painting do not change. |
| `docs/medical-validation-toolbar.md`, release catalog/README/sample screenshot and version manifests/lock | Not author-facing. Human documentation and software identity only. No new tagged claim, language fixture, kit rule or shared reference artifact. |

No @kit tags are added or removed. The existing five owning modules passed 154
checks, and actual regular-checkout Code 1.145.2 verified Source/Tree/Result/FHIR
order, panel reopen/depth widths and one glowing swatch per group. That is accepted
local UI evidence, not installed-release or customer clinical qualification.
Release 6.4.51 separately qualifies its packaged and installed entry points.

<!-- REFACTOR:grounded (#328): bounded maintenance interval; no installed-release claim. -->

## MV workspace release 6.4.50 — bounded UI maintenance

Reviewed baseline `db2d77ec3a2251ae8bab94accd6df826175e86fa` (6.4.49) through
`47a1108468c7e69403b500e0342e34c2d2e24151` is identified by the release source
history; the complete changed-path inventory is `maintenance-mv-workspace-release-paths.txt`.
This interval and the 6.4.50 legend correction are UI-only. The existing schema2.46
content hash and audit stamp remain unchanged; this is not a new full audit or a
claim of installed-release qualification.

| Changed paths and owning evidence | Disposition |
| --- | --- |
| `crl-vscode/src/correspondenceCockpit.ts`, `mvTreeChrome.ts`, `mvTreeChrome.test.mjs`, `test/mvTreeChrome.browser.cjs` | Not author-facing: review-control placement, human legend and button wording, direct document buttons and panel toggles. No authoring declaration, flag payload, MCP tool or emitted behavior changes. |
| `sourceDocuments.ts`, `sourceDocuments.test.mjs`, `sourceDocumentOpener.ts`, `sourceDocumentOpener.test.mjs`, `mvEditRecovery.ts` | Not author-facing: document discovery, original-URI opening with scoped editor read-only defaults, and visibility of existing recovery actions. Source bytes and authoring contracts unchanged. The editor setting does not establish PDF/DOCX viewer enforcement. |
| `mvPaneLayout.ts`, `mvPaneLayout.test.mjs`, `branchQuestionnairePanel.ts`, `interactiveQuestionnairePanel.ts`, `interactiveQuestionnairePanel.test.mjs`, `decisionTableHost.test.mjs` | Not author-facing: compact editor-group defaults, topology/epoch ownership, panel disposal and lifecycle controls. Ordinary focus preserves manual widths; current policy/case ownership and native requests remain unchanged. |
| `routeReviewMatch.ts`, `routeReviewMatch.test.mjs`, `decisionTableVerdictPaint.test.mjs`, host paint changes | Not author-facing: projection of stored human review verdicts across repeated nodes with the same outgoing branch. Opposite branches, terminal votes, coverage errors and clinical evaluation retain their separate meanings. |
| `flowPaneHtml.ts`, `flowPaneHtml.test.mjs`, toolbar/review-color documentation and release-notes media | Not author-facing: visible KE flag identification and evaluated True/False line samples for both logic group types. Existing syntax, evaluation and manual group emphasis unchanged. |
| Version manifests/lockfile and generated release notes | Not author-facing: release identity and user documentation. No kit content/navigation/tag/assertion or runtime dependency change. |

Core implementation, grammar, CQL/FHIR emission and native runtime paths are
unchanged from 6.4.49. The earlier interval from the recorded audit revision is
covered by the existing Decision Table maintenance below. Retain its evidence
limits; final release archives, installed entry points and runtime identity
comparison are qualified separately by the release process.

## Decision Table control probe ownership — evidence correction, 2026-11-05

REFACTOR:grounded: bounded UI/test-evidence maintenance from `01214dad2e297eaa74f8528baccc5e8e30f83649`; the reviewed target and execution receipts are recorded in discussion1298 and the implementing commit. This is not a new full kit audit. The saved schema2.46 audit stamp and author-facing content are unchanged. No CRL/CQL/FHIR/native behavior, kit tag or claim is added or retired.

Earlier maintenance sections below describe their historical executions. Current `flowPinGlow.browser.cjs`, `flowPinVisibility.browser.cjs` and `routeCards.browser.cjs` entry points delegate to maintained production browser/host/panel suites. They are no longer independent evidence of all assertions formerly in those scripts. Current ownership is:

| Affected paths/evidence | Disposition and limits |
| --- | --- |
| `crl-vscode/src/decisionTableWebview.test.mjs`, `decisionTableHost.test.mjs`, `branchQuestionnairePanel.test.mjs`, `routeCardsWebview.test.mjs`; `test/runDecisionTableControlTests.cjs` | Not author-facing: focus-only yellow pins; hidden retained case selection; off/panel/inline display; row/paging ownership; real editor events, cancellation, disclosures, shared wording variants; current panel disposal and column reuse. Browser/host tests do not establish clinical correctness or released availability. |
| `test/answerContributions.browser.cjs`, `flowInputs.browser.cjs`, `routeQuestionDedup.browser.cjs`, `uncertaintyGuard.browser.cjs` | Existing guidance sufficient: retain their distinct grouping/input/dedup/uncertainty assertions, replacing the removed Questions button with explicit production question-mode state. These synthetic bridges exercise renderer/controller behavior, not native clinical qualification. |
| Historical uncertainty live/static evidence below | Current full uncertainty execution belongs to `test/uncertaintyGuard.browser.cjs` and its parsed source fixture, plus `src/uncertaintyHostNavigation.test.mjs` for real host dispatch. The pin-glow delegate is not a substitute for that independent uncertainty execution. Original source annotation and byte-parity claims retain their own core tests. |


## Quantity type units (#328) — schema2.43 maintenance

REFACTOR:grounded: user places the unit on the Quantity value type, affecting CQL and concept profile. Prior completed audit a76ad3927f72f94552936599bda1bc8761c01b6a/schema2.42/hash8e4591f12700e0223610f133f11bb78172f74f896b78c4ffe7e93660b2c32fb0; intervening c89bd1fb04bce21259a4faffc347b3374ead1cef is metadata-only. That unreleased presentation-default interpretation is superseded. Exact deleted doctrine and before-state are retained in Git and discussion1220. Reviewed source target `c5966c5f80aad52ec582774766e7332a9bdaddf4` is named by this separate metadata stamp; do not relabel older evidence as this semantic change. Source schema2.43/hash0eb8c7e65c10a9c43e380971e782f04e71c4defa91e8a8025f515f85275db6a8; the stamp now binds the existing final reviewed source.

| Changed paths/assertions | Disposition, owning evidence and limits |
| --- | --- |
| grammar/CRLParser.g4,CRLLexer.g4; ast/types.ts,builder.ts; emit/presentation.ts,questionUnit.ts | Kit updated text-answers:question-unit; shared questionUnitExample drives compiler/native/example. Unit is Concept Quantity facet, independent of presentation wording. Owning parse/edit, invalid empty/whitespace/nonQuantity, mixed duplicate and representation facet refusals. Old presentation transport removed, not retained as a second authoring model. |
| emit/publicationProgram.ts,publicationQuantity.ts; cql-emitter/emitCQL.ts,renderQuantityType.ts; cre/run.ts | Kit updated same-unit vs conversion boundaries and owner resolution. Owning exact180cm,zero,arbitrary same-unit1,lossy/overflow/bare/incompatible,unknown unit-only, imported owner/shadow and imported BMI fixture2include rows. CQL copies Observation fields and candidate identity/validity; CRE exact rational divisibility. Native error controls prove conversion precision and range rather than a round-only check. |
| cel/emitter/emitFhir.ts,types.ts | Kit updated local CEL normalization before profile claim. Actual emitted180cm and UCUM metadata, CRE expected outcome, incompatibleCEL emission error. Existing nondeclared quantity CEL remains unit-only and existing comparison domain remains intact. |
| fhir-emitter/structureDefinition.ts,closureOrchestrator.ts,decision.ts,presentationGroups.ts,presentationReachability.ts,types.ts | Kit updated standard allowedUnits on value[x]; no custom annotation/extension resource and no profile whole-value fixed/default/pattern. Owning exact Coding and executable-CQL assertions. Old custom extension-package assertion removed because no custom resource remains; actual static result native assertion still checks saved Q/QR. |
| results/driver/ApplyDriver.java,class,build.json; patches/cqframework/quantity-type-units/* | Matching driver refuses unsupported standard-mapping generator. Explicit old-engine negative control; no public engine pin changed. Engine recipe preserves132dependency hashes/131otherjars and replaces ItemGenerator plus exception only; Java17floor. Superseded presentation-question-unit patch/helper removed. Existing source/binary drift assertions retained. |
| crl-vscode/src/questionUnit.native.test.mjs | Kit owning text-answers:question-unit-native-session/alternate/static. Exact candidate Start/untouched/40/30/clear/reapply;1.8m=>180cm population with raw source unchanged and no passive renewal; four actual CQLerror cases; oldengine refusal; repeatedinput oneQ; malformedstandardmetadataerror; real produceResults savedQ/QR canonicalUCUMvalue. No-declaration native control passed separately and in the final8test run. Primitive metadata is probed inside native CQL before SDC population, whose independent metadata loss is documented. Stateless full-QR echo controls retain the existing extraction/timestamp behavior and compare canonicalized numeric assertions with the undeclared baseline. Full engine-overlay native evidence is not installed production release. |
| crl-vscode/test/questionUnit.browser.cjs | Real shipped LForms43.1.0 and production InteractiveSession, native candidate path/digest. Four browsercases blank/40/30/clear show actual QR code/system and exact activities. Unit-only and styled-source browser controls are restored with canonical typed-output expectations and unchanged raw source/no passive renewal assertions. No universal other-client default or adaptive-SDC claim. |
| authoring-kit/index.ts,navigation.ts,questionUnitExample.ts; owning kit/core+extensionMCP identity pins; docs/CRL-NORTH-STAR.md,typed-intake-answers.md | Kit updated2.43 and exact runnable example, no changed flag/summary contract. One canonical rule teaches current type contract and conditional runtime availability. Exampleabove/below synthetic, no clinical recommendation claim. Documentation covers UCUM author assertion/dictionary limits, conversion bounds, missing-unit policy, shared include regeneration and profile advisory meaning. |

Actual review1220 native0C3I0N, external2C8I2N; all15 dispositions recorded (10accept/3refine/2reject). Substantive code review1221 records native clean closure and all external finding dispositions. Native8owning tests plus3closurecontrolsPASS, real browser6casesPASS, finalcorekit/driver125PASS and affectedneighbors133PASS. MCP/export readback and the actual reviewed source commit are recorded by the following metadata stamp. No release/push/customer content, pins or pipeline packets changed.

## Structured review context and rerun reporting — schema2.41 maintenance

Prior completed audit: `0aaafaf28201c4b7a6ff417a8cbf77b5bcb4b154`, schema2.40/hash `d4664026afe0d21fffa422b1f7be954d9036bf99297c47551f54388fbc908cdc`. Implementation baseline: `9771168b4457e516e7bf2ef902b6c963fe0c05f4`. Reviewed source target is `ccf40e5fc590400ac4ff870ccd1f34fa30549633`, bound by this separate metadata-only stamp. Audited content identity: schema2.41/hash `194964e6020ba0e350a03727bc711eaf8a60a6dfc76d9ba4338a73862ca5b3b2`.

The complete prior-audit-to-baseline delta is nine paths: root/core/extension package versions and package-lock (release metadata), audit.json/coverage.md (previous stamp and qualifications), ApplyDriver.build.json and patches/cqframework/cli-build.json (build identity), and security-20261029/runtime-dependencies.json (132-jar inventory). These were inspected as existing dependency-only release records; no language/clinical assertion is changed by them. Reviewed scope is the generic flag context/retry/coercion/MCP, KE Answer-copy/content revision, summary schema/reader/drawer, their owning tests and this teaching update. The three-line source-pane cutoff correction is separately bounded UI behavior with its own evidence, not authoring guidance. Exact changed-file inventory/diff and full reviewer dispositions are in discussions1216/1217.

| Affected evidence | Disposition and proof limits |
| --- | --- |
| `review-flags:structured-context` in flags/tests/flagContext.test.ts and cli/tests/run-mcp-server.test.mjs | Kit updated: optional question/sourceReference/sourceQuote are distinct persisted plain-text values. Exact retry returns current record; structured mismatch/legacy upgrade conflicts without overwrite or duplicate. Tests use the real synthetic L/C target and actual stdio tools/list/create_flag/set_flag_status. No clinical interpretation or native $apply claim. |
| Existing `review-flags:description` assertions | Existing guidance retained: legacy title/gist and description round trips, description excluded from retry identity, no implicit amend. Structured fields add their own identity; no old records migrated. |
| changeSummary.test.ts and flagChangeSummaryStore.test.mjs | Kit updated: version1 run-report contract, mutually exclusive implementation/reason, safe artifact-relative references, SHA256 binding, bounds, historical overwrite and link-owner checks. Exported JSON Schema checked with the SDK's actual AJV validator against runtime Zod results. Technical reporting never attests approval or changes human status. |
| flagWorkflowStore.test.mjs | Kit updated: structured Answer copy and host-owned content revision; original legacy copy and pending-answer safety retained. No full revision hash rewrite, no status/category migration. |
| flagActionDrawerHtml.test.mjs and cockpitWebviewScript.test.mjs | UI-only mechanics plus matched guidance: separate readable rows, escaped content, opaque evidence intent and watcher preservation of unsaved drafts. Headless/source-host checks do not claim installed human usability or production deployment. |
| Existing core flag/status/Q/A tests | Existing guidance sufficient: current status transitions and dedicated Q/A control boundaries remain unchanged. Multiple ordinary human flags still use independent records. |
| Remaining changed declarations/schema+hash pins, docs and loader controls | Not language-authoring semantics: public metadata contract and retrieval identity. No change to grammar, CQL/FHIR emit, clinical evaluation, engine, driver or cached outcomes. |

Verified owning checks: core flags170PASS; kit/query180PASS; actual core MCP72checksPASS; affected extension284PASS and one Windows file-symlink permission skip; typecheck/bundlePASS. Runtime/export JSON Schema parity includes UTC millisecond precision and offset refusal. Core baseline fixture retains the captured6.4.45 record and exact retry behavior; source-host tests cover fresh/stale answer revisions and dirty path aliases. Full responses, previous failures and dispositions are retained in discussion1217. Native final closure0C0I0N; external final closure identified one tool-description omission and minor text/test details, all corrected in the recorded source target. All findings and the verification note are dispositioned in discussion1217; no substantive issue remains. The separate stamp names source `ccf40e5fc590400ac4ff870ccd1f34fa30549633`, schema2.41/hash `194964e6020ba0e350a03727bc711eaf8a60a6dfc76d9ba4338a73862ca5b3b2`; explicit built export and exact MCP identity are the delivery gate. Native final closure and all owning checks pass; two completed external code assessments have individual dispositions. Final external conditional convergence required documenting the full conflict record in the actual MCP description; that text and the minor controls are corrected. Intermediate audit500402aa changed only audit/coverage metadata and was inspected in this interval; it adds no behavior. Installed UI and production delivery remain outside this source audit. No release or installed-capability claim follows from these source results.

## Configurable native worker pool — schema2.38 maintenance

Prior completed audit d2ef56aadadb999911cdee88f060b64d817d7b04 (schema2.37, c6749e23a46d597fe33523cb3746a06ad41a47ec1cd79ca1d33926151795121e). Working baseline6c8f15e6e5160b8dc80cfbe045c7f0dd8f84eca2; reviewed content target `a9724cb0fdabdeb52c05a5d8d2660ef76b39c5d6` is bound in this separate metadata-only stamp. Sourceaudit is distinct from installed/performance/release qualification. Content2.38/hash a40923e661e389ed6a49334f92d4bfcaf2470c70fee008b5db720dd8326a4417.

Complete committed prior-audit→baseline inventory: root/package versions and package-lock.json (release metadata only), authoring-kit/audit.json+coverage.md (preceding metadata stamp, inspected, no content semantics), nativeWorker.native.test.ts (watchdog javac sourcepath fixture correction; existing isolation assertion unchanged). No dependency updates. Complete34-file reviewed target inventory is in Git:1175contains the implementation/kit diff,1176adds the reviewed corrections/retrymock, and root/core/extension manifests+lock are dev-version metadata; no omitted external fixtures or clinical content. No Java/CQL/FHIR/grammar/emitter change.

| Owning paths / assertions | Disposition and evidence |
|---|---|
| nativeWorker.ts, new nativeWorkerOwner.ts/nativeWorkerPool.ts/nativeProcess.ts; nativeWorker.test.ts | Kit updated native-apply-session/produce-results. Existing limit1 request reuse/cancel/deadline/identity/SHA/crash/quarantine contracts retained. New pool-queue proves2owner overlap and sameowner serial handles; pool-resize proves raise/drain, removed owners and self-wait refusal including queued increase; pool-budget proves aggregate refusal before spawn, capacity release and sole legacydefaultlimit1 exception. New process-health rows discovery/fingerprint prove crosspool quarantine. Sibling cancel/crash, restartable versus terminal close,24callback one-source subscription/removal are not separate clinical semantics. Mock-owned process proof, not actual engine results. |
| session.ts/session.test.ts | Existing guidance sufficient for schema1 artifacts and state preparation; kit updated whole-operation ownership/refusedclosedscopes. New delayed-discovery unawaited call proves owner retained through all API evidence, late timer refuses before filesystem/probe, job cancellation composes independent request signal. Existing request snapshots, input/output budgets, failure evidence, override refusal and native errors retained. |
| produce.ts, runProducer.ts, runtimeFingerprint.ts; suiteProduction.test.ts | Kit updated produce-results concurrency/accounting. parallel-cases runs3existing fixture cases on2slots and asserts manifest input order, nativeCalls3/peak2. parallel-settlement retains active scratch while sibling prep fails and queuedthird cancels, terminal states generated/failed/not-run and failed2. Invalidworkerlimit parameter rows0,-1,33,1.5,NaN refuse beforecases. Existing retry/normalization/fingerprint/rerun/cancel/quarantine/prune cases retained; internal mock fingerprint scheduling changed to real scheduler. No new CRL/CEL teaching example needed: actual pre-existing cel() fixture is reused. |
| run-apply-session.ts, new sessionInputQueue.ts; sessionCli.test.ts/sessionInputQueue.test.ts | Kit updated serve independentcontrols/orderedresponses/resizing. Existingone-shot/failure/signal/boundedline tests retained. New ordered failure/resize acknowledgments and24queued failures preserve finalnonzero/no listener warning. Invalidworkers0/33/1.5/text refuse. Realfile input tests cover held allowance, queuedloader cancellation and cumulative control budget failure through evidencefinalization; not a clinicalproof. |
| nativeWorker.native.test.ts | New pool-native-isolation tag on existing native matrix:2concurrent jobs reuse distinct PIDs; each same-ID changed Library/ValueSet then restoredA gives Unmet→Met with ownsamePID,4nativecalls; prior isolatedbaseline/patient/terminology/library A-B-A, crash/timeout replacement and watchdog100000 control retained. ActualJava pinnedengine runPASS132.58s. This is2worker stateisolation, NOT realpolicyperformance or fullclinicalacceptance. |
| mcp/server.ts, run-emit-results.ts, run-regression.ts, index.ts/session exports | Kit updated supportedworkerLimit/--workers/publicpool APIs. Existing25toolinventory retained; coreMCP owner now asserts workerLimit integer1..32. Backend workerPool diagnostics reflect actual dispatch, no new telemetry/controlservice. Defaultomit retainscurrentprocesslimit(initial1). |
| spawn.ts | Narrow SingleFlight comment to helper with unchanged refusal behavior; preserve explicitheap bounds/unboundedheapcrash evidence. Userapprovedboundedconcurrency; helper is not current producer runtime gate. Existing spawn.test owns helper. |
| docs/apply-session.md, authoring-kit/index.ts/navigation.ts, kit/query tests, core/extensionMCP pins | Kit updated2canonicalrules, exactpool controls/heapbudget/warmreservation lifetime/isolation scope, discovery aliases and2existing searchtablerows. Schemaonce2.38/currenthash pins; no duplicated reference artifacts. Payload diff in codepacket. Separate metadata stamp names reviewed content target a9724cb0fdabdeb52c05a5d8d2660ef76b39c5d6; explicit export/bothMCP equality required before committing it. No deployed-kit claim. |

Tags added pool-queue/pool-resize/pool-budget/pool-draining-capacity/process-health/pool-native-isolation and produce-results parallel-cases/parallel-settlement; prior tags retained, no lost owning assertion. Remaining changed untagged tests individually dispositioned above. retry.test.ts retains all15assertions and existingtags; its external-JVM mock now uses the real shared scheduler, preserving limit1 ordering. Initial broad run469PASS/4mockFAIL/1nativeSKIP; correctedretry15PASS; correctedowner+retry43PASS. Four newowner controls cover prelaunch budget in worker/isolated modes, isolated concurrent/unawaited/closedhandles, and active-draining retirement failure propagated to bothjobandresize. Code1175native1C2I0N allAccepted, native1176confirmation0C0I0N. Externalcode high180stimeout plusone permittedmedium180stimeoutbeforefindings: incompletecoverage, noexternalcleanclaim. Prior externalplan1173/1174completed. Final exactdevcandidate owning339checks/9files, core+extensionbuild PASS. Earlier broadresults/kit run and correctedretry/owner passes above remain separatelyreported. ActualcoreMCP priorpass includesworkerLimit schema and2.38payload; finalstampdelivery follows. Native code confirmation1176PASS0C0I0N; corrected actual native2worker matrixPASS222.10s. Runtime candidate versions are6.4.44-dev.1 in root/core/extension+lock (metadata only, no dependency change). Finalsource339owningchecks/9files/core+extensionbuildPASS; localfrozenMEDunchangedexistingcase2calls on1reusedPIDPASS60.65s (harnesssmoke, not8corebenchmark). Explicit auditedexport and both fresh actualcore/extensionMCP fullJSON/Markdown equality plus reusableJVM/parallelcase discovery PASS (runtime-worker-pool/audit-delivery-verification.json). Installedcandidate and frozenrealMED1/4/6 qualification remain pending. Sourceaudit, nativecontrol, clinicalaudit and release are separate tiers.

## Reusable native execution - schema2.37 maintenance review

Audit baseline `414dc98ba6070ca706d6d7637ffea06e7da3720e`, schema2.36/hash
`4d90afadf04e1de61f8cd3e740a49a0841a981667b4952ed9fc20054abf01a99`.
Reviewed content target `d2ef56aadadb999911cdee88f060b64d817d7b04`, schema2.37/hash
`c6749e23a46d597fe33523cb3746a06ad41a47ec1cd79ca1d33926151795121e`,
bound by the separate metadata-only stamp. Owning kit/worker/CLI195tests pass;
release/kit code review converged0critical0important with1accepted wording nit.
Explicit audited export and both fresh MCP delivery checks are required before
committing this stamp. Installed release and remote qualification remain separate.

Operator authorizes one reusable JVM per tool process and a runtime-only6.4.43
release. Clinical inputs remain explicit and stateless per request. No CRL/CQL/FHIR
emission or clinical determination rule changes. Unfinished Move work is excluded.

| Complete changed-path / assertion inventory | Disposition and proof boundary |
| --- | --- |
| Prior `271cbec53953560b552b34de04c04e028a6e07d0` audit/coverage and `3644907a1a075cbc4ebca266c4f2a7415245e32a` versions/lock | Metadata-only: inspected complete delta from audit baseline. The former binds reviewed2.36 content; the latter releases it. Neither changes a runtime assertion. Existing guidance remains sufficient. |
| `results/nativeWorker.ts`, `driver/ApplyWorker.java/.class`, `ApplyDriver.build.json`; `tests/nativeWorker.test.ts` | Kit updated `native-apply-session`: worker-reuse/failure/quarantine tags own repeated request results/samePID/one launch, no crash replay then fresh next worker, and cleanup uncertainty refusing later launch/shutdown. Other unit cases (concurrent calls within lease and escaped-use refusal, per-request deadlines beyond combined worker lifetime, queued/active cancellation, different-heap serialized reservation, engine change during lease/queue, hash verification and producer idle shutdown) establish internal lifecycle mechanics; they are not additional clinical or authoring capabilities. Tests use synthetic bounded owned-process transport; they do not establish real native execution. |
| `tests/nativeWorker.native.test.ts` | Kit updated `native-apply-session:native-isolation`. Actual pinned engine synthetic same-ID/canonical/version Library+expanded ValueSet and Patient/Observation data A/B/A changes produce expected Met/Unmet Task codes; isolated A control, one workerPID, removing first evidence dir, native crash/timeout then replacement and expected result. Same fixture invokes actual Java100000transition deadline/token monitor and stale-completion expiry controls. Full FHIR/CQL fixture is runtime qualification, not a recommended CRL clinical model or completeness assumption. Opt-in requires CRL_NATIVE_WORKER_JAR and maintainer JDK; ordinary installed use still requires onlyJRE17+. |
| `results/ownedProcess.ts`, `driver/windows-owned-process.ps1`; `tests/ownedProcess.test.ts` | Existing ownership guidance sufficient; new persistent-mode test keeps actual target alive beyond former lifetime deadline, cancels and confirms cleanup. Existing descendant/owner-loss/quoting/overflow/pre-cancel cases retained. Persistent process ownership is internal, not hidden clinical persistence. POSIX owning tests unchanged and explicitly run remotely. |
| `results/session.ts`, `runtimeFingerprint.ts`; `tests/session.test.ts`, `runtimeFingerprint.test.ts` | Kit updated for default reuse and shutdown API. Existing session inputs/typed/error/raw evidence/cancellation cases unchanged; test change borrows controlled runtime for boundary tests. New fingerprint case asserts actual-worker fields avoid an extra JVM launch: internal retry/provenance mechanic. Driver/engine/environment identity checks still bind actual execution; workerPID is diagnostic, excluded from compatibility hash. No answer/clear/recency contract changed. |
| `results/produce.ts`, `runProducer.ts`; `tests/retry.test.ts`, `suiteProduction.test.ts` | Kit updated `produce-results` to say suite reuses JVM with fresh clinical state and no failed-call replay. Existing producer/retry assertions unchanged; test module injection supplies borrowed runtime only. Existing classify/persisted-pair/cleanup assertions remain sufficient. No manifest state, output directory, expected disposition or retry oracle changed. |
| `cli/run-apply-session.ts`; `tests/sessionCli.test.ts` | Kit updated `native-apply-session:streaming-cli` and `bounded-controls`. Existing malformed/missing/ambiguous/prior-evidence tests retained. Live child control test receives3independent errors and continues; oversized65537byte unterminated input produces input-limit before newline, then discard/recovery yields next control result. These tests verify transport/evidence failures, not native clinical execution; installed two-request samePID check is separate. No fresh CRL teaching example needed; canonical docs own exact request/out envelope. |
| `cli/nativeSignals.ts`, `cli/tests/nativeSignals.test.ts`, `mcp/server.ts` | Existing cleanup/error guidance sufficient. Existing SIGINT/SIGTERM cases still await cleanup before signal exit; new rejection case verifies visible cleanup-unconfirmed and exit. MCP EOF/signals explicitly await worker shutdown and return failure on uncertainty. Actual local MCP idle EOF/signal-handler controls confirm dead PID and removed mailbox; this is tooling process behavior. |
| `scripts/build-driver.mjs`, `copy-catalog.mjs`, `results/driver.ts`, `driver/ApplyDriver.java`; `tests/driver.test.ts`; extension `esbuild.js`, `src/stableServer.ts` | Not author-facing mechanics. Java compilation now ships exact2class set at Java17 floor, both source/class hashes; legacy ApplyDriver method unchanged (header-only edit). Worker source/class copied beside all bundled/stable runtime owners. Drift/magic/class-major and asset inventory checks retain maintainer setup responsibility; user needs no javac/jar extraction. Existing engine pin remains unchanged. |
| `authoring-kit/index.ts`, `navigation.ts`; `tests/authoring-kit.test.ts`, `query.test.ts`; core CLI and extension MCP tests | Kit updated2canonical process rules and native-session owning refs; schema2.37, new --serve/reusableJVM/NDJSON discovery rows, current identity pins. No examples/artifacts/clinical syntax added. Full/entry/search/export content identity remains separately verified, including both installed MCP surfaces. |
| `crl/docs/apply-session.md` | Kit updated canonical user instructions: one process, explicit clinical data, fresh evaluation state, --serve path envelope, EOF/shutdown, per-request bounds, no replay, uncertainty restart and isolated comparison mode. Existing typed response preparation and clinical proof limits retained. |
| `scripts/qualification/installed.cjs`, `.github/workflows/linux-qualification.yml`, `docs/linux-qualification.md` | Qualification mechanics. Compare installed runtime JS and6Java/supervisor assets to built source before source controls, record worker class hash, and require positive identical workerPID across6session/4typed steps. Source ownership/native isolation/watchdog tests use the downloaded pinned engine only after installed-byte binding. This closes source-vs-package proof gap; it is not new clinical guidance. Remote source-build and release-asset receipts remain distinct. |
| Root/core/extension package versions and lock | Metadata-only6.4.43 lockstep bump; dependency versions unchanged. Installed acceptance and publication are separate from source tests. |

Added owning tags: native-apply-session:{worker-reuse,worker-failure,
worker-quarantine,native-isolation,streaming-cli,bounded-controls}. No prior tag
removed or changed. Existing verify-loop:kit-discovery parameterized declaration
adds3rows, each expecting native-apply-session as the first current search hit.
No language/golden/shared authoring example changed. Untagged new lifecycle/mock
and metadata assertions are dispositioned individually by purpose above.

Source runtime review1158plan/1159-1160code converged after5/4accepted lifecycle
findings. Local168focused tests and installed read-only HCSC/runtime comparisons
passed; these do not substitute for final6.4.43 full suite, installed delivery or
remote Linux receipts. Release/kit plan review accepts installed byte/PID binding.
Audit scope excludes customer clinical acceptance, fleet deployment, unfinished
Move editing and assertions of old/new engine or Codespaces performance parity.

## Presentation choice groups - schema 2.36 maintenance review

Accepted audit baseline `6be0ed61b534c6c5ad2981fb4e199ee8bc8a02f9`, schema2.35/hash
`5a6c62de639fd4a7752669d30d021c7ff439a50d76f9072cfac033de08ed22cd`. Reviewed
content target `414dc98ba6070ca706d6d7637ffea06e7da3720e`, schema2.36/hash
`4d90afadf04e1de61f8cd3e740a49a0841a981667b4952ed9fc20054abf01a99`, bound in this
separate metadata-only stamp. The complete delta and evidence dispositions below
cover the held feature and release completion interval. Explicit export, actual MCP
and installed/public release acceptance remain separate checks.

Operator intent: ordinary independent Boolean concepts can share a presentation
choice group and responsive checkbox/Boolean layout. The accepted design explicitly
widens question collection at first member encounter, including later-branch
members, while preserving clinical values, predicates and independent extraction.
This is not multi-answer concept cardinality or a shared answer terminology.

Complete relevant path dispositions (tracked and new):

| Paths / owning observations | Disposition and evidence limits |
| --- | --- |
| `grammar/CRLLexer.g4`, `CRLParser.g4`, `ast/types.ts`, `builder.ts`; `emit/tests/presentationGroups.test.ts` | Kit updated, `concept-presentation`. Groups are separate AST annotations; member order/defaults preserved. Parser rejects columns0/1.5/2147483648, invalid control, duplicate fields and empty title. Both standalone control words and new phrases remain valid narratives. Catalog rejects missing/duplicate/empty groups, scoped membership, nonboolean/uncoded/unselected members and multiple memberships. Existing ordinary presentations retain their broader answer-type support. Q wording edit preserves group declaration/membership. |
| `emit/presentation.ts`, `fhir-emitter/presentationGroups.ts`, `closureOrchestrator.ts`, `decision.ts`, `presentationReachability.ts`; `fhir-emitter/tests/presentationEmit.test.ts` | Kit updated, same entry. Full protocol1 ordered descriptors resolve prepared owner profiles and actual emitted Library/version/name identity; group-only members gain normal definitions without clinical operand edges. Unused member profile, imported/delegated owner, stable identity across checkout paths and widened scoped-wording conflicts are asserted. Exact emitted CQL Libraries and existing Boolean profile contracts match the ordinary control. Presentation collection is deliberately broader; these assertions do not establish clinical source fidelity. |
| `patches/cqframework/presentation-choice-groups/{groups.patch,candidate.json,dependency-delta.json,README.md}` | Kit updated. Complete native source/tests patch against dcac972fc38bc9a29aae2c662dfb5c4917d27234 plus unchanged security patch. Seven native tests cover original item/value reuse, all-tree linkId allocation, top-level movement/references, supplied conditional-parent refusal, descriptor/profile conflicts, missing/duplicate profiles, malformed annotated inputs and typed protocol. Actual current candidate controls demonstrate split collection1→2 with ungrouped input absent; ordinary/grouped Met/Unmet and QR population parity; two original extracted resources with distinct IDs; false retained and clear value absent; same ordinary/grouped clear outcome; actual delegated ApplyRequest reuse; three malformed inputs fail through driver. Native runtime17/heap512, sequential calls. Candidate SHA and qualification receipts are in the canonical active design; no installed release/customer qualification. |
| `results/driver/ApplyDriver.java`, `.class`, `.build.json`; existing `results/tests/driver.test.ts` | Existing guidance sufficient for shipped Java17 class/source hash and generic engine execution. Kit updated for protocol1 compatibility: actual old default runtime refuses grouped input instead of silently collecting a partial panel. Release6.4.42 promotes the protocol1 default runtime for ordinary and grouped policies together. Compiler/client are upgraded together; replacing only the released6.4.41 engine cannot enable new syntax/rendering. |
| `crl-vscode/src/lformsPresentationGroups.ts`, `lformsBooleanControls.ts` and `.test.mjs`; `test/presentationChoiceGroups.browser.cjs` | Kit updated. Production adapter operates native vendor labels; true/false/unknown, explicit false, Clear, Space/focus, inert/readOnly, question-specific accessibility labels and both Clear ownership orders are checked in actual shipped LForms43.1.0/Edge. Exact linkId binding, original tree and ordinary fallback remain. Prefilled response rendering is separate from native population evidence. Responsive6-item renderer control shows3/2/1 columns at1100/600/360px without overflow; screenshots inspected. Six-item grid fixture clones native leaves and is renderer evidence, not six-member native generation proof. No vendor bytes changed. |
| `interactiveQuestionnaireDependencies.ts` and `.test.mjs` | Kit updated: co-collected peers are registered, but only actual guard inputs propagate clinical pruning dependencies. Nested actual B guard remains a dependency; a display-only B peer preserves C while editing controlling A removes C. This is an optional editing convenience; evaluator remains authoritative. |
| `interactiveQuestionnaireHtml.ts`, `applyQuestionnairePaneHtml.ts`, `correspondenceCockpit.ts`; `presentationChoiceGroups.native.test.mjs` | Kit updated. All three bootstraps deliver grouping; host remount/case replacement disposes adapter state. New opt-in real native tests own independent singleton retention/no-op validity/change/clear and KE Question Edit regeneration of grouped static Q/QR while MV flags stay unchanged. The retained-host test passed six actual calls; the KE-static test passed in a separate corrected run after its temporary storage setup failed before execution. The initial combined run is not credited as a passing whole suite. Existing source-edit preservation test covers membership syntax. Answer CRUD remains terminology CRUD and does not manage these Boolean members. |
| `crl-vscode/syntaxes/crl.tmLanguage.json` | Not author-facing behavior change: syntax highlighting for the added phrases. |
| `docs/CRL-NORTH-STAR.md`, `docs/named-answer-valuesets-and-presentation.md`, `authoring-kit/index.ts` | Kit updated in place with one canonical group contract, complete synthetic authoring example, explicit collection effect, candidate compiler/client/native requirement, independent truth states and qualification limits. Existing identity/predicate rules remain. |
| `authoring-kit/tests/authoring-kit.test.ts`, `cli/tests/run-mcp-server.test.mjs`, `crl-vscode/src/mcp-server.test.mjs` | Not independent semantic evidence: current schema/content pins changed after reviewed teaching; full/entry/search/Markdown delivery and actual MCP identity checks continue. No reference artifact count changed. |

Added tags: `concept-presentation:choice-group-annotation`, `choice-group-validation`,
`choice-group-edit-preservation`, `choice-group-emission`, `choice-group-coexistence`,
`choice-group-pruning`, `choice-group-native-session`, `choice-group-ke-static` (all
share the `concept-presentation:` prefix). No existing tag removed. Untagged new
default, narrative compatibility, membership rows, imported identity and CQL/profile
parity assertions belong to the same entry as detailed above. No owning assertion
was removed. Existing presentation, reachability, selected-publication, driver,
interactive answer/wire/panel and KE-apply tests were retained.

The baseline-to-implementation-base delta contains release metadata/audit stamps
and independently owned codification pilot materials with a deliberately pinned
2.35 kit cache. They do not alter this compiler/client/native feature; this round
does not update or certify that pilot or its customer bindings. Operator-owned
Bleph MV JSON changes are excluded and untouched. No audit advancement is inferred
from those exclusions or from passing suites.

Plan/code reviews1077–1083 use the callable native CRL reviewer gpt-6-astra/high;
external Anthropic unavailable earlier in this session and not retried. Each
record includes full response/disposition and qualification boundaries. Compiler,
native/client code and teaching reviews converged. Validation receipts and pending
integration/export/release limits are maintained in the one active design; release
requires its separate artifact execution gate and explicit authorization.

## Release pause-correspondence regression delta - schema 2.35

Accepted audit baseline `8f8e812017f8c60e64aa9595ce5abb099f81cdbe`, schema2.35/hash `5a6c62de639fd4a7752669d30d021c7ff439a50d76f9072cfac033de08ed22cd`. Working base `7aad3f69658fbeffe4ba5ae321806b1f7a0f9d01` differs only by its inspected metadata stamp. Reviewed correction target `6be0ed61b534c6c5ad2981fb4e199ee8bc8a02f9` is bound in a separate metadata-only commit. Kit content is unchanged; no schema increment.

Complete semantic delta: `provenance/tests/pause-correspondence.test.ts` replaces a stale blanket foreign selected-publication refusal with actual root and foreign subdecision pauses, exact P/Shared provenance refs, and unique activity names that avoid unrelated identity collisions. New tag `chaining-necessity:provenance-cross-library-pause`; existing chaining/provenance guidance is sufficient. This is CRE/correspondence evidence, not native or customer conformance. Missing-decision admission still fails closed with a specific diagnostic, error scenario, unchecked/run-error, deferred/render-failed and no case-linked disposition clusters; separate runtime-path unresolved-decision guard remains. Both affected tests and seven existing tests pass. Ledger changes and previous stamp are metadata only; release version/lock changes are not author-facing behavior.

Native CRL gpt-6-astra/high code review1056:0C0I0N, converged,0Accept/0Refine/0Reject; external unavailable earlier same session, no retry. Before-state and exact test diff retained. First full remote release gate failed these two stale expectations and is not credited; corrected full gate must pass before publication. No implementation, kit wording, fixture recommendation or clinical guidance is changed by this correction.

## Interactive request-default validity - schema 2.35

Accepted baseline `a670ed2127a9aa4deceae25e538cc990d75a9228`, schema2.34/hash `c702d3adde3a92bf23d6b978c7141cef89e24fab9cd9821b8458f65fe5f68cd3`; working base `4fb716440cd2869ce865263b6f2265b73be0d698` adds only its prior audit metadata. Reviewed source target `8f8e812017f8c60e64aa9595ce5abb099f81cdbe` is bound by a separate metadata-only commit after content review. Schema2.35/hash `5a6c62de639fd4a7752669d30d021c7ff439a50d76f9072cfac033de08ed22cd`. The older wire-state sections below describe historical full-response measurements; current singleton session behavior is bounded here.

| Changed owners / claims | Disposition |
|---|---|
| `interactiveQuestionnaireAnswers.ts`, `interactiveQuestionnaire.ts`, answer unit/native tests and `src/testdata/request-validity` package/CRL | Kit updated `interactive-questionnaire:answer-validity`, `:answer-state`, `:native-answer-validity`. Changed-only singleton submissions, native identity/profile replacement, retained validity/false, explicit clear, failure/cancel/reset, explicit browser pruning vs native omission, and legacy-to-tracked transition limits. Tests use independently stated synthetic source/request/Yes-No outcomes. Controlled omission/unsupported transitions are unit evidence, not generalized native reconciliation. Native fixture executes source default, two cumulative answers, unchanged Continue, No, invalid-answer rollback and Clear. |
| `interactiveQuestionnairePanel.ts`, `esbuild.js`, browser harness and `requestValidity.browser.cjs` | Internal-only native extracted data stays out of webview messages; JSON parser alias makes the new host helper executable. Kit `interactive-questionnaire` already requires actual runtime/renderer verification. Browser adapter uses shipped LForms plus built host functions; no installed VSIX or clinical acceptance follows. |
| North-star, usage/development guides, native apply guide, kit index | Kit updated singleton caller-owned contribution state and unchanged explicit public `full` reassertion contract. Correct date-only interval comparison and native full-response/BMI limitations retained; no timestamp coercion, automatic local precedence, or customer policy rewrite. |
| Kit unit, core/extension MCP pins | Not a semantic change: current schema/hash identity and full delivery pins. Source kit2.35 differs from public6.4.40 kit2.33; no release claimed. |
| Prior audit metadata commit | Not author-facing: reviewed baseline-to-working-base delta is the audit stamp only. Operator's unrelated two MV files excluded and untouched. |

Plan1054 native CRL gpt-6-astra/high rounds0C1I0N and0C2I0N, all3Accept; external unavailable earlier same session, no retry. Code1055 contains full diff, before-state and final dispositions: final0C0I0N including root/group extraction guard, converged, code0Accept/0Refine/0Reject. Final validation:55 targeted checks/5suites;90 kit tests; full core TypeScript and extension TypeScript/bundle pass. Original report reproduced all4 full variants on current API/pinned engine and bounded edits-only Yes/No/Clear controls. Actual production session6-call sequence passes native identities, preserved source/earlier validity, No and Clear; permanent8-call native test adds invalid-answer rollback and passes. Rendered same-day source-default interview passes using actual built host and shipped LForms (local browser-keycodes/request-validity.json receipt from the committed browser harness): source default, two cumulative answers, unchanged Continue, No and Clear, with native Task/extraction and timestamp/identity assertions. Initial wrong test expectations, missing host parser alias and browser keycode harness failures retained and not credited as passes. No general full-QR, repeated-resource, installed package, customer or release conformance claimed.

After binding the existing source commit, explicit kit export2.35 passed and both rebuilt actual MCP providers deliver25tools, full JSON and Markdown identical to the audited export, and matching overview/search/entry identity (local tmp/request-validity-review/delivery.json). Full core MCP protocol passed; affected extension MCP authoring-kit controls5passed/31intentionally filtered skips. Export JSON comparisons normalize undefined-only JavaScript properties and exclude the MCP view envelope; the first raw-object comparison failure is retained as a harness error, not credited. Stamp revision resolves in Git and names the reviewed source content; later metadata finalizes this ledger only. Public6.4.40 remains unchanged.

## Multi-decision publication tooling - schema 2.34

Accepted audit baseline `602bcfc8c6af0fe2e187d85bb00706fc658738e4`, schema2.33/hash `2560908e70c401e8d963470a1a30df67b984ef8d9bdd6248c1faec12ee8cff1e`. Working released base `cbbe5b37a8cf375f5ce79c1e7bb9f5642e53a213`. Reviewed source target `a670ed2127a9aa4deceae25e538cc990d75a9228`, stamped in a separate metadata-only commit. Current content schema2.34/hash `c702d3adde3a92bf23d6b978c7141cef89e24fab9cd9821b8458f65fe5f68cd3`.

Operator requires linked decisions to emit separate PDs with canonical delegation; internal tools must support that flow. Historical foreign-publication-delegation refusals elsewhere in this ledger remain records of earlier measurements and are superseded for the admitted shape below. Independently invoked multiple roots, two included code-is seed libraries sharing a local domain, foreign legacy expressions and CEL-only outside-closure publications remain distinct limitations; no native/package/global compatibility claim follows from a CRE pass.

| Complete changed owner / affected assertions | Disposition |
|---|---|
| Previous baseline-to-release package manifests/lock, audit.json, ledger and core MCP two pins | Not author-facing: inspected7-path delta, release versions plus metadata/pins only; no runtime changes beyond reviewed baseline. |
| `cre/run.ts` and `cre/tests/publication.test.ts` | Kit updated `chaining-necessity`, `criterion` and `publication-selection` limit clause: typed scoped delegation admitted, child criteria/activity checks scanned in actual source, explicit caller/runtime decision, criterion and legacy-concept index mismatch refused. New owning tags `:cross-library-publication`, `:transitive-publication`; retained `:foreign-scope-refusal` now checks foreign legacy guard, not the retired blanket delegation refusal. Existing direct/criterion/CEL alias rows narrowed to actual unsupported foreign legacy expression cases. New untagged package, shadow (including no matching local decision), missing-target, child foreign-criterion and cross-library cycle controls qualify boundaries; meaningful true/false/unknown rows, recursive trace/source and view-model ownership. Existing same-library and imported-operand controls retained. |
| `docs/CRL-NORTH-STAR.md`, `docs/decision-shapes.md`, kit index, authoring-kit.test.ts | Kit updated current capability in place, schema2.34 once, version/hash pins and stable rule's source/owner/error wording checked. No new production examples; tested pure selection inputs and actual synthetic topology supply evidence. Owning tests measure CRE, not clinical fidelity. |
| Core CLI / extension MCP test identity pins | Not author-facing: assert current delivered schema/full hash; existing full/search/reference/protocol scenarios retained. |
| `crl-vscode/keQaApply.test.mjs` | Existing implementation guidance sufficient; new `chaining-necessity:ke-static-delegation` actual KE preview/apply/repeat test validates linked two-PD Q/A/static forms and MV byte invariance. Native outcome proof remains separate. |

Plan discussion1052: native CRL gpt-6-astra/high0C0I0N, Accept0/Refine0/Reject0. Code1053 round1 native0C1I0N, Accept1 criterion/legacy index-owner gap; corrected controls and round2 native0C0I0N, cumulative Accept1/Refine0/Reject0, converged. External unavailable this session, not retried. Final focused171/4suites passed; publication/reference/query245/3suites and final kit90 passed; kit/FHIR149 earlier. Core tsc and normal core/extension full build/typecheck/esbuild passed initially; post-review full core TypeScript refresh and rebuilt extension bundles also passed. Internal interactive/KE37 passed6expected native skips. Dedicated actual linked-KE native control passed1/11filtered skips: preview readonly, changed Q/A and static descriptions, two Decision PDs with canonical edge, MV invariance and repeat no-op. Actual core MCP complete protocol passed; extension MCP35 passed/1 startup timeout, failed test alone retry passed with120sec, no passing initial whole-run claim. Stable published640 unchanged emitter/driver6 native root/child true/false/unknown calls passed; actual interactive reader asserts activities, Q/QR binding and distinct root2/child1 slots (native-final/checked.json). These are direct-data and backend/static checks, not rendered interactive edit/resubmit or customer clinical acceptance. Wrong-subject, rebuild-interrupted and recommendation-PD misclassified harness failures retained/discarded. Final source audit2.34 names reviewed commit a670ed2127a9aa4deceae25e538cc990d75a9228. Export gate passed; full audited JSON/Markdown equality and run/render source ownership are checked through both rebuilt actual MCP providers before the metadata-only stamp is committed (tmp/multi-decision/final-mcp.json). The first export attempt missed the required space in the human-readable schema scope; the first rebuilt extension response retained that earlier scope. Corrected metadata and fresh bundle qualify the final delivery, with no content hash or product semantic change. No release or IEHP/customer acceptance is claimed.

## Native wire-state, passive answer retention and Boolean controls - schema 2.28

Baseline completed audit: `58d2c714411540ce8149c8896012501da63eb2d5`, kit2.27/hash `4a2bb92987826bdb3654046b4922fbacec50fb9d9072ddcb5ba8142ef28b0cf8`. Working base `d6cb7dfedc5315e89af80d0c1bce8beb035354a7`. Target reviewed content: `349c245a5a6d7e9b8f5a0c3cefaa27cd88939518`. This separate metadata-only stamp binds that existing commit. Schema2.28/hash `105ddb71fd9588e9ec0a72fdab730e14af14a4c372b1353e471364b7f5015652`. Source verification and bounded audit are complete; post-stamp installed delivery remains separate.

Operator intent: assessment state travels in the native Q/QR; clients must not reconstruct omitted answers from history. Optional current-form pruning improves MV editing, while an unpruned submission remains valid. An earlier excluded or unanswered ancestor removes downstream state; reopening asks again with blank answers. Passive available-value computations preserve currently supplied answer/clear state after preceding route prerequisites are established, without gathering absent alternatives. Their own unresolved compound condition is not an earlier prerequisite. Retained unused supplied uncertainty continues to prevent otherwise-Met when enumerated by the authored check. Scoped question wording belongs to the ordinary gathered occurrence.

Kit updated: `interactive-questionnaire` removes the rejected client restoration contract, teaches returned-pair-only qualification, standard conditional retention and conservative optional current-form pruning. `selected-answer-aggregate` teaches the same passive dependency distinction and wire state. No customer outcome/clinical policy guidance is introduced. Mechanical full-content comparison with released2.27 found only rules, schema/hash and audit metadata changed; all22 reference artifacts, examples, concept model, allowlist, navigation, disposition and other sections remain byte-equivalent. Whole-kit canonical identity pins are updated in core and both MCP delivery suites.

Owning evidence and dispositions:

- `closureOrchestrator.ts`, `decision.ts`, `generatedRetentionExpression.ts`, `planExpressionInvariant.ts`: Kit updated. Discover uncoded passive producers through full dependency closure; retain coded supplied operands via conditional standard PlanDefinition inputs. The raw asserted presence predicate includes valueless clears without selecting clinical data. Preceding established guards constrain scope; deduplicate profiles and preserve ordinary scoped input wording. Authored guards remain owned named public CQL expressions. Compiler transport expressions have private exact text/owner/referenced-public-name provenance; unregistered, mutated, wrong-owner and unknown-name inline expressions are rejected. No custom wire extension or history cache. Imported/computed traversal was inspected; native generalization beyond the recorded simple fixtures is not claimed.
- `passiveRetention.test.ts`, `planExpressionInvariant.test.ts`: Kit updated. Three structural fixture tests (progressive/nested and scoped Criterion wording) plus seven ownership/invariant tests observe profile inventories, standard conditional presence, no question for passive consumers, ordinary named clinical guards and refusal boundaries. Scoped wording is emitter evidence only, not a rendered/native wording claim.
- `publicationAnyMembership.test.ts`: Kit updated. Seven owning input-inventory rows previously counted every conditional PD input as a requested question. All old ordinary expected inventories are preserved; additional explicit conditional-retention inventories cover singleton, two operands, coded aggregate, independent ordinary use and imported operands. Clinical Boolean/missing/error expectations are unchanged. Revised48-test emitter/aggregate/invariant run passed. Imported unit evidence does not prove imported native execution.
- `test/acceptance/passive-retention/{progressive,nested}` and `scripts/native-acceptance/passive-retention.cjs`: Kit updated. Actual reusable synthetic G/A/B four-choice fixtures with package canonical/request configuration. Twenty-one raw native returned-pair-only calls passed using engine8bf5d9e7/driver84392646, candidate6.4.35. They cover answer/change/clear, unchanged resubmit, unused retained uncertainty, prior exclusion/reopening blank, supplied-later shortcut without gathering missing A, excluded and unanswered parent with conflicting later records, and a clear overriding an older source record over resubmit. Evidence E:/crl-scratch/passive-retention-stable/summary.json and each raw request/result. Earlier runs interrupted by build-time driver removal remain failures, not semantic passes; stable copied runtime avoided that overlap. No client merge, client prune or extracted-answer cache used.
- `interactiveQuestionnaire.ts`, deleted `interactiveQuestionnaireRetention.ts`/test: Kit updated. Adopt the exact successful native pair, including no-form completion; rejected historical reconstruction deleted. `interactiveQuestionnaireWireState.test.mjs` checks omitted state is absent on the next wire request, metadata/values/IDs, immutable snapshots and no-form handling. Prior failure/cancel behavior remains.
- `interactiveQuestionnaireDependencies.ts`/test and `interactiveQuestionnaireResponse.ts`, panel/HTML callers: Kit updated. Derive ancestors and ordered preceding guards from the complete resolved PD graph; grouped peers remain peers, multiple occurrences intersect, repeats/ambiguous profiles are protected. Missing/ambiguous/duplicate/cyclic delegates disable inference. Optional pruning defers for retained literal or opaque SDC enablement references; removal includes every descendant before reference checking. Current Q and QR are trimmed together, with no client history. Structural tests cover these fallbacks, multiple edits and maintained Bleph Cosmetic ancestry.
- `lformsBooleanControls.ts`/test, Boolean browser harness, pane/cockpit/interactive adapters: Existing language guidance sufficient. UI-only presentation replaces visible Not Answered radio with accessible Clear answer, calling LForms' native null handler; data/Questionnaire semantics are unchanged. Tests cover editable/read-only, selection and keyboard behavior, vendor-shape fallback, idempotent disposal/restoration and queued refresh after disposal. Source real bundled Edge qualification passed in the earlier slice; installed qualification is a separate release gate.
- `interactiveQuestionnaire.browser.cjs`: Kit updated. Actual bundled LForms in Edge; generic peer/parent/clear/error/no-form controls and exact native-pair adoption. Maintained Bleph source-built r3 verifies immediate Cosmetic edit trims both Q/QR before Continue, raw unpruned submission returns equivalent Unmet, and returning No reopens blank clinical answers. E:/crl-scratch/bleph-current-pruning-r3/bleph-pruning.json. Prior harness failures were corrected, retained and not credited. Bleph authored CRL/CEL/clinical CQL/FHIR/results unchanged by this slice.
- Bleph README, request CEL/bundle, generate-request.cjs and `mvWorkspaceFixture.test.mjs`: Existing guidance sufficient. Separate interactive starter request is generated from the existing request declaration and verified read-only by default. No new clinical branch, answer, outcome or validation case.
- package manifests/lockfile: Not author-facing; lockstep6.4.35 release metadata. Previous audit.json/ledger stamp from the baseline interval inspected as metadata-only. Current audit metadata is not automatically advanced by builds.
- `docs/interactive-questionnaire.md`: Kit updated; same current native/optional-prune contract and qualification limits. Historical restoration and known shortcut-loss guidance corrected in place after the native fix.

Complete changed-path inventory (baseline to working source, including untracked source; grouped dispositions above cover every path):

- `docs/interactive-questionnaire.md`
- `examples/bleph-medical-validation/README.md`
- `examples/bleph-medical-validation/tests/interactive-questionnaire/generate-request.cjs`
- `examples/bleph-medical-validation/tests/interactive-questionnaire/request-1/request-bundle.json`
- `examples/bleph-medical-validation/tests/interactive-questionnaire/requests.cel`
- `package-lock.json`
- `package.json`
- `packages/crl-vscode/package.json`
- `packages/crl-vscode/src/applyQuestionnairePaneHtml.ts`
- `packages/crl-vscode/src/correspondenceCockpit.ts`
- `packages/crl-vscode/src/interactiveQuestionnaire.ts`
- `packages/crl-vscode/src/interactiveQuestionnaireDependencies.test.mjs`
- `packages/crl-vscode/src/interactiveQuestionnaireDependencies.ts`
- `packages/crl-vscode/src/interactiveQuestionnaireHtml.ts`
- `packages/crl-vscode/src/interactiveQuestionnairePanel.ts`
- `packages/crl-vscode/src/interactiveQuestionnaireResponse.ts`
- `packages/crl-vscode/src/interactiveQuestionnaireRetention.test.mjs`
- `packages/crl-vscode/src/interactiveQuestionnaireRetention.ts`
- `packages/crl-vscode/src/interactiveQuestionnaireWireState.test.mjs`
- `packages/crl-vscode/src/lformsBooleanControls.test.mjs`
- `packages/crl-vscode/src/lformsBooleanControls.ts`
- `packages/crl-vscode/src/mcp-server.test.mjs`
- `packages/crl-vscode/src/mvWorkspaceFixture.test.mjs`
- `packages/crl-vscode/test/interactiveQuestionnaire.browser.cjs`
- `packages/crl-vscode/test/lformsBooleanControls.browser.cjs`
- `packages/crl/package.json`
- `packages/crl/scripts/native-acceptance/passive-retention.cjs`
- `packages/crl/src/authoring-kit/audit.json`
- `packages/crl/src/authoring-kit/index.ts`
- `packages/crl/src/authoring-kit/tests/authoring-kit.test.ts`
- `packages/crl/src/authoring-kit/tests/coverage.md`
- `packages/crl/src/cli/tests/run-mcp-server.test.mjs`
- `packages/crl/src/emit/tests/publicationAnyMembership.test.ts`
- `packages/crl/src/fhir-emitter/closureOrchestrator.ts`
- `packages/crl/src/fhir-emitter/decision.ts`
- `packages/crl/src/fhir-emitter/generatedRetentionExpression.ts`
- `packages/crl/src/fhir-emitter/planExpressionInvariant.ts`
- `packages/crl/src/fhir-emitter/tests/passiveRetention.test.ts`
- `packages/crl/src/fhir-emitter/tests/planExpressionInvariant.test.ts`
- `packages/crl/test/acceptance/passive-retention/nested/package.json`
- `packages/crl/test/acceptance/passive-retention/nested/src/crl/synthetic-interview.crl`
- `packages/crl/test/acceptance/passive-retention/progressive/package.json`
- `packages/crl/test/acceptance/passive-retention/progressive/src/crl/synthetic-interview.crl`

Review: native CRL gpt-6-astra/high and native impl gpt-6-astra/high code consultations converged; latest rounds each0 critical/0 important/0 nit. Recorded findings/dispositions in discussions1003/1004, earlier Boolean/starter/wire consultations996-1002. Imported/scoped breadth limits remain explicit. Anthropic unavailable after prior failure; no full panel claimed. Source verification passed:5464core/32skip, real run-mcp-server.test,1397extension/3expectedfail; core build, extension compile and both typechecks. Revised48 owning tests and21 native calls passed. Installed-release qualification remains pending and separately recorded. No universal-client, clinical certification, full KE pipeline run or customer deployment is inferred from the source audit.

## Criterion information controls and terminal-route projection — schema 2.27

Baseline completed audit: `e0e61e4e69370854caafa11255f278db611b45ff`, schema2.26/hash `8096ebe01f51942f8cbcedf012af2d937135b86fb0b4a4ace590934492963521`. Working base: released `3e1881fd1fc924452842bb690b4a0c4a0ad395be`. Target reviewed content: `58d2c714411540ce8149c8896012501da63eb2d5`. This separate metadata-only stamp binds that existing commit. Schema2.27/hash `4a2bb92987826bdb3654046b4922fbacec50fb9d9072ddcb5ba8142ef28b0cf8`. This completes the bounded source audit; rebuilt post-stamp delivery and installed-release qualification remain separate.

Operator intent: criterion descriptions are hidden until their owning i control is activated; that occurrence alone gets a white glow, and activating it again hides the section and removes the glow. Nonterminal focus selects prefixes through the clicked node; only that node gets white focus. Terminal focus selects one executed route per endpoint. Criterion-owned nodes receive blue path borders, never Boolean labels or answer choices. Route group connectors use the exact existing green Yes/left or red No/right glow, overriding independent manual toggles. Unknown gets no invented polarity. Pinned view retains actual case evidence and all-frozen-case approval; six Bleph display stops do not replace its sixteen authored cases or establish all feasible policy paths.

Kit updated: `criterion` retains current authoring/grouping, emission and native limitations, adding only the parent-owned information control, hidden-at-rest disclosure, active white glow, toggle, owner contexts and accessible text relationship. Existing guidance sufficient for language/clinical semantics: no criterion Boolean body, source policy, terminology, question wording, CEL facts, qualification or selector implementation changes. UI path projection is not a new language traversal contract. All22 reference artifacts and configuration remain unchanged. Navigation derives the same criterion entry; no alias, force or prerequisite is retired.

Owning assertions: `authoring-kit.test.ts` test “criterion guidance describes the parent-owned hidden information toggle” checks serialized canonical wording; it does not prove rendering. `flowPaneHtml.test.mjs` test “criterion descriptions are selectable, deduplicated and geometry-neutral” checks exact information control/accessibility markup, hidden section, escaped selectable owner text, repeated/nested context and unchanged graph geometry. Both add `criterion:description-navigation` tags; no prior tag/claim was removed. Existing criterion browser checks observe closed-at-rest, click/keyboard toggle, sole white active control, transfer, heading close, focus/rerender and snapshot behavior with zero CSP violations. Tree browser checks measure six tree/pinned display endpoints, all sixteen actual answer routes, group native color parity/manual restoration, independent disclosure, hidden-halo geometry/current generation and future multi-route keyboard/count/arrow glyphs. These are source-built browser evidence, not installed-host or clinical certification. Pin browser checks fifty invitation/state cases; approval still requires all frozen cases.

Generated Bleph fixture: only one non-executable criterion description and demo flag wording are authored. Current emitter regenerated CQL/PlanDefinition; CQL changes are description comment and origin-line identifiers, not recency/helper logic. All46 CRE expectations, including14 pauses, pass. Two independent native runs regenerated sixteen saved Q/QR pairs and verified sixteen dispositions against expectations frozen before execution. Raw and saved typed answers, Q/QR associations, artifact hashes and immutable clinical inputs match. Saved Q/QR payloads equal6.4.33; manifest updates generation timestamp/runtime identity to the truthful private6.4.34 source candidate. The source-binding test is updated only after these checks. This is source-fixture regression evidence; final stamped release artifacts and installed qualification remain separate.

Complete changed-path dispositions (paths relative to repository; no hidden untracked source excluded):

- `package.json`, `package-lock.json`, `packages/crl/package.json`, `packages/crl-vscode/package.json`: not author-facing; baseline-to-working-base6.4.33 release metadata, unchanged by this content slice.
- `packages/crl/src/authoring-kit/audit.json`: not author-facing; inspected prior2.26 metadata stamp. Retained until reviewed content has an existing commit SHA.
- `packages/crl/src/authoring-kit/tests/coverage.md`: audit evidence and complete delta dispositions; historical completed audits retained.
- `packages/crl/src/authoring-kit/index.ts`: kit updated; criterion UI clause and once-only schema bump, not older2.23 language guidance.
- `packages/crl/src/authoring-kit/tests/authoring-kit.test.ts`: canonical guidance assertion and schema/hash pins; no artifact or semantic oracle weakened.
- `packages/crl/src/cli/tests/run-mcp-server.test.mjs`, `packages/crl-vscode/src/mcp-server.test.mjs`: schema/hash delivery pins only;22-artifact and Patient-source assertions retained.
- `packages/crl/src/migration/tests/migrationInventory.test.ts`: not author-facing; only the whole-repository census gets a bounded120-second budget. Discovery, exclusions and all three integrity assertions remain unchanged; default30-second unit budget retained.
- `docs/named-answer-valuesets-and-presentation.md`: kit updated; owning information-control interaction and unchanged description emission contract.
- `docs/mv-component-view.md`: UI behavior contract; not author-facing language semantics.
- `examples/bleph-medical-validation/README.md`: truthful candidate fixture provenance/qualification boundary.
- `examples/bleph-medical-validation/src/crl/blepharoplasty-blepharoptosis-repair.crl`: one criterion description; executable condition unchanged.
- `examples/bleph-medical-validation/src/cql/L34194BlephExampleInterface.cql`, `examples/bleph-medical-validation/src/fhir/PlanDefinition/l34194-bleph-example.json`: description metadata/origin-line regeneration as verified above; latest selector logic retained.
- `examples/bleph-medical-validation/src/medical-validation/flags/ke-ui-demo.json`: demo-facing flag wording only; identity/category/anchor unchanged.
- `examples/bleph-medical-validation/tests/results/questionnaire-manifest-mv.json`: fresh generation provenance; all actual saved form payloads unchanged from working base.
- `packages/crl-vscode/src/mvWorkspaceFixture.test.mjs`: verified source/provenance pins; existing tagged clinical/branch assertions retained.
- `packages/crl-vscode/src/criterionDescriptionNavigation.ts`, `packages/crl-vscode/src/flowPaneHtml.ts`, `packages/crl-vscode/src/flowPaneHtml.test.mjs`, `packages/crl-vscode/test/criterionDescription.browser.cjs`: kit updated owning UI behavior/assertions; no added questionnaire boundary or evaluation logic.
- `packages/crl-vscode/src/unpinnedTreeFocus.ts`, `packages/crl-vscode/src/unpinnedTreeFocus.test.mjs`, `packages/crl-vscode/src/unpinnedTreeFocusWebview.ts`: not author-facing language semantics; executed-route projection and exact clicked focus. Independent original arrow glyphs retained.
- `packages/crl-vscode/src/branchNavigation.ts`, `packages/crl-vscode/src/branchNavigation.test.mjs`: not author-facing language semantics; endpoint display grouping retains actual route evidence.
- `packages/crl-vscode/src/branchVerdict.ts`, `packages/crl-vscode/src/branchVerdict.test.mjs`, `packages/crl-vscode/src/branchVerdictHost.test.mjs`: not author-facing language semantics; shared all-case verdict predicate and pin cue checks, not narrowed approval.
- `packages/crl-vscode/src/correspondenceCockpit.ts`, `packages/crl-vscode/src/cockpitWebviewScript.test.mjs`, `packages/crl-vscode/src/treeInteractionHost.test.mjs`: UI state coordination/current-render disclosure and payload tests; no clinical semantics.
- `packages/crl-vscode/src/flowKeyboardActions.ts`, `packages/crl-vscode/src/flowLogicHighlight.ts`, `packages/crl-vscode/src/routeCardsWebview.ts`: internal focus/manual-route visual channels, keyboard and route-color behavior; no clinical semantics.
- `packages/crl-vscode/test/flowPinGlow.browser.cjs`, `packages/crl-vscode/test/treeHighlight.browser.cjs`, `packages/crl-vscode/test/treeHighlight.fixture.ts`: source browser evidence/helper, not installed-artifact or medical verification.

Reconciliation: every original dirty file is backed up exactly and dispositioned separately in `tmp/release-6.4.34/reconciliation-verification.json`. Five normalize identically to latest upstream, seven match an earlier shipped commit, and pending UI guidance is merged selectively rather than overwriting newer Patient/recency/retention teaching. Generated cache and empty local human verdict state are quarantined recoverably, not committed. No old stash is dropped.

Validation: complete root npm test with outside-repo E-drive TEMP/TMP passes:330core files/5,460tests,32skipped; actual run-mcp-server.test passed;87extension files/1,408tests,3expected failures. Core build and extension compile/typechecks pass. Source candidate439focused checks/MCP, sixteen native outcomes/typed answers and46CRE expectations pass. Root943tree browser assertions,50pin checks and all info-toggle/CSP checks pass; actual full/entry/search kit retrievals match canonical content through both rebuilt development MCP servers. All22 reference artifacts remain identical. Export correctly refuses this content against the prior2.26 stamp. Original partial full run reported the census exceeding30seconds and an orphan-diagnostics failure; the lead had incorrectly placed OS TEMP under the source repository, causing orphan tests to acquire its package context and scan scratch trees. Those aborted-run logs are preserved, not called green. ProjectIndex independently confirms the wrong inside-repo root and correct outside-repo null context. Isolated same25census tests pass with120seconds (fullscan55,135ms); compiled224file census has no failures/divergences. Native plan990:0critical/1important/0nit, accepted arrow fix/glyph assertion; integrated code991 and bounded census-budget follow-up992 each0/0/0 converged. External unavailable after earlier failure/retry, not retried. No publication or installed-client claim.

## Windows Java environment lookup — implementation-only follow-up, schema 2.26

Baseline audited content: `007b84963aa3a6e8c7542601f09020689f49bff3`, schema2.26/hash `8096ebe01f51942f8cbcedf012af2d937135b86fb0b4a4ace590934492963521`. Target reviewed implementation is `e0e61e4e69370854caafa11255f278db611b45ff`; this separate metadata-only stamp binds that existing commit. Full source rerun5,459core/32skip, realMCP and1,367extension/3expectedfail pass. Direct Path-only/noJAVA_HOME source-native proof selects OracleJava23. Subsequent baseline-to-working changes are audit metadata and historical-ledger line-ending preservation; kit teaching and its hash remain unchanged.

Existing guidance sufficient: Java discovery still requires a usable17+ runtime and preserves usable JAVA_HOME-before-PATH order and old-version fallback. The shared synchronous/asynchronous discovery helper now reads Windows environment snapshots case-insensitively while exact keys, including empty values, retain precedence. POSIX lookup remains case-sensitive. Owning spawn.test.ts adds four cases covering Path/pAtH, both APIs, mixed-case home, missing/too-old home fallback and POSIX. Red-before observed3fail/17pass; all20 owning cases pass after correction. This fixes the actual installed direct-session failure with Windows Path/noJAVA_HOME; SDK-normalized successful MCP retrieval was insufficient evidence. No language, CQL, driver, engine or clinical-source change. Earlier16Bleph native receipts remain explicitly retained for unchanged definition/data/engine/driver bytes and CQ logic; they are not current compiled-runtime fingerprint evidence. New full-source and rebuilt installed qualification remain separate.

## Patient gender and general recency — schema 2.26

Accepted audit baseline: `0c4a0339384f5b01a61869b6e763bbca6408210d`, schema 2.25. Working base: released `67bfa8cd8ffdc1f6a856694bd02d2f021e1053c3`. Target reviewed content is `007b84963aa3a6e8c7542601f09020689f49bff3`. This separate metadata-only commit stamps that existing content revision. Schema 2.26 / content hash `8096ebe01f51942f8cbcedf012af2d937135b86fb0b4a4ace590934492963521`. Prior baseline-to-base changes concern the ledger/stamp and 6.4.32 release metadata.

Kit updated: patient-gender-projection, publication-selection and patient-age-projection teach explicit administrative-gender mappings, actual source validity, and general dated-over-undated selection. Navigation adds discovery/prerequisites. The complete genderExample.ts is byte-compared with its owning fixture and emitted by the reference-artifact gate. No CEL gender/lastUpdated fields or implicit clinical equivalence are claimed. Metadata schema/hash/inventory pins and the complete discovery size bound were updated.

Runtime inventory: emit/publicationGender.ts, publicationProgram.ts, publicationSource.ts, publicationSelection.ts, publicationAge.ts; cre/run.ts; cql-emitter/renderPublicationGender.ts, renderPublicationSelection.ts, renderPublicationAge.ts, emitCQL.ts, lowerLocalCodes.ts, layeredEmit.ts; template-match/referenceRoles.ts; validator/representationShapeValidator.ts. Typed mapping and terminology resolution preserve four-choice local answers. Selection validates all candidates before preferring dated candidates across all arms. One undated candidate is fallback; multiple all-undated candidates remain ambiguous. Age preserves daily calculation and same-day assertion precedence, with undated asserted/cached fallback. Partial dates with indeterminate same-day status remain errors. The emitted age Day helper explicitly handles null before Length.

Owning tests cover mappings, imported terminology identity, missing/unmapped values, uncertainty/clear, repaired source timestamps, general three-arm precedence, ties/overlaps, malformed/duplicate inputs, ServiceRequest, BMI and age fallback. Exact age CQL goldens were reviewed. Native selector harness observes explicit pass/fail Observation values independently of action retention, retaining exact selected-resource/error assertions; current engine/driver pins are verified. MCP discovery now checks general dated precedence and all-undated ambiguity rather than the superseded mixed-validity error.

Verification: TypeScript passes; final kit/emitter/selected-CRE run 1,434 passed/1 opt-in skip, full CRE run 490 passed (overlapping suites, not additive). Native generic selector passes 119 vectors. Native Patient session passes 12 states including both uncertainties, clear, removal and repaired timestamps. Six native age cases pass for undated asserted/cached data, dated competitors and fallback. Evidence and final MCP receipt reside in parent workspace tmp/patient-undated-override; prior mapping qualification remains in tmp/patient-sol-update. No rendered UI or installed-release claim. Native review 941/942 converged after two accepted age findings; external arm unavailable after prior failure/retry.

Maintained Bleph example: existing guidance sufficient. Its two checked-in CQL selector helpers were regenerated from the reviewed emitter, with fresh native forms and manifest from the current pinned engine. CRL/CEL, source/refined/anchor documents, configuration and provenance remain byte-identical (14 input files). All 46 CRE expectations pass, including 14 pauses. Sixteen actual native MV dispositions match the explicit expectations frozen before execution; every returned/saved typed answer matches its input and Q/QR associations and artifact hashes are checked. The older saved forms used CRL6.4.1/engine9870fc86; refreshed forms use6.4.33/engine8bf5d9e7 and are not asserted to have identical question sets. README and mvWorkspaceFixture.test.mjs bind current provenance/source identity only after these checks. No policy logic or HCSC trial changes. Regeneration receipts and full before-state are in parent tmp/release-6.4.33. This is generated-output consistency and measured regression evidence, not clinical recertification.

Release source gates: core5,455passed/32skipped, actual run-mcp-server.test passed; final extension86files/1,367passed/3expectedfail after generated-example correction. Review944 native0C0I0N converged. Audit stamp does not claim installed qualification or published delivery.

# Authoring-kit coverage and audit ledger

## Interview order, meaningful grouping and questionnaire boundaries — schema 2.25

Baseline audited revision `934119386cd4399ef7e161efd22acb736a47f255`, schema2.24/hash `1ca2457a49c4a177c4bc9467f60eff73f7d11ca4398051cebc41723364096796`. Working base is released `9a968025c74c4f1433f665d19701eeaa36fd1f59`. Target reviewed content is `0c4a0339384f5b01a61869b6e763bbca6408210d`; schema2.25/hash `88e055261b8244adeaf4dff9d24d1f0b79eb45e93c4e73608ac2823249123e37`. The subsequent metadata-only stamp binds that reviewed content; installed delivery remains separately qualified.

Intent: source-required order and explicitly selected interview order are distinct valid reasons for nested/ordered Decisions. Preserve source eligibility, required precedence, declared partial-input behavior, errors and output identity/multiplicity. A meaningful source- or workflow-selected single-use Criterion can override the one-use-inline default; it needs no manufactured second caller. Grouping and reuse are distinct rationales. Boolean settlement does not establish questionnaire completion or permission to skip presented questions. The language supplies no universal preference for maximum depth, minimum questions or a customer's particular flow.

Complete baseline-to-working-base delta: root/package versions and lockfile are release metadata; audit.json and ledger record the prior audit. No runtime/tests changed in that interval. Current source changes and dispositions:

- authoring-kit/index.ts: Kit updated — decision-composition, chaining-necessity, criterion, guard-or-vs-sibling-or; example:any-when note and hollowed-criteria judge checkpoint align. Schema/hash identifies changed teaching. No runtime or reference-artifact change.
- docs/decision-shapes.md: Kit updated — corresponding responsibilities, single-use override, ordered interview and Boolean-versus-questionnaire boundaries.
- authoring-kit/tests/authoring-kit.test.ts: metadata schema/content pins only. The chaining-necessity reuse assertion briefly exposed loss of the literal term; prose now explicitly preserves action-bearing reuse. No behavioral oracle weakened.
- cli/tests/run-mcp-server.test.mjs and crl-vscode/src/mcp-server.test.mjs: schema/hash pins updated to the reviewed2.25 content after the full run exposed stale2.24 expectations; all behavior assertions retained. Corrected MCP and extension runs are recorded separately from the initial failure and passed core suite.
- authoring-kit/tests/coverage.md: audit evidence only.

Existing evidence: cre/tests/publication.test.ts guard-or-vs-sibling-or:unknown-order observes absent A/present true B: combined OR approves while ordered siblings have blockedUnknown and no activity. Criterion declarations/references and named dependency preservation are exercised by criterion and publication suites; authoring-kit.test.ts runs reused-condition/shared-continuation examples; referenceArtifactsEmit.test.ts emits them. Single-use grouping is a faithful authoring-default override, not a new runtime capability. No behavior, fixture or @kit assertion changed.

Verification: core build;318 tests across kit/query/export/reference emission and CRE publication;9 real MCP retrievals matching JSON kit. All reference artifacts byte-equivalent to released2.24. Copied pipeline preparation4/reviewer packet7 pass. Syntax/AST of renamed responsibilities skeleton and validation/CQL/FHIR emission of shortened uncertainty excerpt pass under6.4.31, with only answer concepts generating profiles. These are not native/client or fresh-author reproduction evidence. Prior926/927 reviewed interview order; reconciliation928/929 records current scoped review and coverage. Installed release acceptance remains separate.

## Terminal uncertainty worked example and safe answer retention - schema 2.24

Baseline audited content: `f1fbb52f20bfe09bc70fcd2d8a2779a59c0fcc11`, schema2.23. Parent `f97d56f63b2868278a4f9eecff4a29f53d9a6ad9` contains the prior metadata-only audit commits. Target reviewed content: `934119386cd4399ef7e161efd22acb736a47f255`; schema2.24, content hash `1ca2457a49c4a177c4bc9467f60eff73f7d11ca4398051cebc41723364096796`. This separate metadata-only commit binds the existing reviewed content revision; installed qualification is separate.

Operator intent: an explicitly enumerated uncoded available-value check before every otherwise-Met reads current covered answers, including retained unused alternatives. Missing operands add no questions through this operation; ordinary required guards pause. Assumed direction controls routing; either uncertainty code prevents otherwise-Met. Errors propagate. Current submitted answered items remain editable after native omission; cleared/pruned history is not restored.

Kit updated: selected-answer-aggregate rule, discovery aliases, prerequisites and the shared uncertaintyExample.ts CRL/CEL pair with embedded Met/Unmet configuration. The18 literal CEL expectations cover required pauses, ordered alternatives, both uncertainty directions, unused supplied answers and direct negative-route Unmet. Artifact comments distinguish coding from qualification, unknown otherwise behavior, explicit validity-anchor/no-competitor scope, vocabulary maintenance and separate native error/clear controls. Retrieval includes native-apply-session. This is an eligibility slice after request/EIU, not a customer-policy template. Outcome/question-set equality alone cannot identify which Unmet path executed; path explanations follow the authored decision.

Owning evidence: authoring-kit.test.ts STEP-4 executes all18 delivered CEL cases; referenceArtifactsEmit.test.ts validates/emits the delivered CRL and declared configuration. query.test.ts adds two search rows and selected-answer-aggregate:worked-example-discovery, asserting exact retrieved pair/configuration. No prior owning assertion/tag was removed. The unchanged publicationAnyMembership.test.ts cases cover actual validity, finite domains, selected-clear and invalid/conflicting-value behavior, with separate emitter and reducer limits. Delivery pins measure packaging, not native execution.

Client updated: interactiveQuestionnaireRetention.ts refuses unsafe matched-ancestor extraction/enablement changes only while restoring omitted answered descendants. Native-only branches stay native. The owning submitted-answer-retention suite covers extension, modifierExtension, code, enableWhen and enableBehavior changes with state/input preservation, plus unchanged matched ancestors with stable or renumbered question IDs. Literal gate references must use the existing identity mapping; arbitrary expressions are not normalized. A later omitted gate can retain its original ID; collision-renaming that would require changing native conditions refuses. Ancestor condition equality is not current enablement equality. This is conservative support for supplied Questionnaire structure, not evidence that CRL emits enabled native groups. The documentation states ordering, current-only retention, refusal and close/reopen to load changed definitions; Reset keeps the loaded definitions.

Current verification status:242 final kit/emitter checks and60 targeted extension checks pass, including26 retention cases. MV warning verification binds the current18-case fixture's kit hash and both artifact hashes and reports0warnings. The full earlier gate passed5411core/32skipped and1359extension/3expectedfail plus build/types/MCP; it preceded final retention refinements and is not a final test of them. The final22-row source-example-release/verification.json matrix passed:18 actual MCP-emitted CEL cases plus4 controls that mutate emitted resources, including an older uncertain B and newer valueless B. Its expectations include exact outcomes and question sets. Earlier21-row results are historical and do not prove the added competing-clear control. Installed/UI qualification remains separate. Plan920 and source921 record actual reviewers, responses, dispositions and convergence status.

Boundaries: caller owns retained data, editing external supplied answers and persistent replacement/clear. The compiler does not infer which concepts or Met endpoints an author's uncertainty policy covers. CRE and emission are separate from native and rendered interaction; no customer-policy or generalized repeated-extraction acceptance is claimed.

Complete changed-path dispositions for this interval:

- `docs/interactive-questionnaire.md` - Kit updated: shared example, retrieval, owning gates or reconciled guidance described above.
- `docs/release-integration.md` - Release scope/evidence record; no new semantics.
- `docs/selected-answer-aggregate.md` - Kit updated: shared example, retrieval, owning gates or reconciled guidance described above.
- `package-lock.json` - Not author-facing semantics: release version/lock metadata only.
- `package.json` - Not author-facing semantics: release version/lock metadata only.
- `packages/crl-vscode/package.json` - Not author-facing semantics: release version/lock metadata only.
- `packages/crl-vscode/src/interactiveQuestionnaireRetention.test.mjs` - Client behavior correction and owning refusal test described above.
- `packages/crl-vscode/src/interactiveQuestionnaireRetention.ts` - Client behavior correction and owning refusal test described above.
- `packages/crl-vscode/src/mcp-server.test.mjs` - Kit updated: schema/hash/artifact delivery identity.
- `packages/crl/package.json` - Not author-facing semantics: release version/lock metadata only.
- `packages/crl/src/authoring-kit/audit.json` - Not author-facing: inspected prior2.23 metadata-only stamp; next stamp is separate.
- `packages/crl/src/authoring-kit/index.ts` - Kit updated: shared example, retrieval, owning gates or reconciled guidance described above.
- `packages/crl/src/authoring-kit/navigation.ts` - Kit updated: shared example, retrieval, owning gates or reconciled guidance described above.
- `packages/crl/src/authoring-kit/requirements.ts` - Kit updated: shared example, retrieval, owning gates or reconciled guidance described above.
- `packages/crl/src/authoring-kit/tests/authoring-kit.test.ts` - Kit updated: shared example, retrieval, owning gates or reconciled guidance described above.
- `packages/crl/src/authoring-kit/tests/coverage.md` - Kit updated: shared example, retrieval, owning gates or reconciled guidance described above.
- `packages/crl/src/authoring-kit/tests/query.test.ts` - Kit updated: shared example, retrieval, owning gates or reconciled guidance described above.
- `packages/crl/src/authoring-kit/uncertaintyExample.ts` - Kit updated: shared example, retrieval, owning gates or reconciled guidance described above.
- `packages/crl/src/cli/tests/run-mcp-server.test.mjs` - Kit updated: schema/hash/artifact delivery identity.

## Singleton available-answer membership — candidate content delta, schema 2.23

Baseline audited content: d9abb61871bf4f3d999cd601b52e4d24fe86aca4, kit2.22. Candidate parent: 7f6043e68b225140be9adaa2472c3074496444f9. All intervening committed changes are the2.22 audit stamp and its scope wording; no additional implementation changes. Target reviewed content: f1fbb52f20bfe09bc70fcd2d8a2779a59c0fcc11; kit2.23 hash441cb04b5ce32ed86895683070f2b9f8a14f59cd1621f62a89c38e88ee505a8d. This metadata-only commit binds that existing revision in audit.json. The complete incremental file list is the recognizer, owning membership tests, aggregate documentation, kit index, kit/core-MCP/extension-MCP identity tests and this ledger. The unchanged runtime, driver and engine retain their existing evidence; installed candidate qualification remains separate. The immutable6.4.29 artifacts and existing2.22 ledger are preserved.

Kit updated: selected-answer-aggregate permits one operand only for `any available value of`, explains the sole validity anchor and explicit negative-answer witness. Ordinary `any of` remains at least two; zero operands and duplicates remain refused. The owning recognizer is shared by producer preparation and reference-role resolution. The existing reducer/CQL implementations are unchanged. Documentation is reconciled in selected-answer-aggregate.md.

Owning assertions: publicationAnyMembership.test.ts tag selected-answer-aggregate:singleton-available, three positive/nonmember/absent rows through preparation, reduction, public reference validation, CQL/FHIR emission, preserved profile and no question inputs; separate selected-clear/validity, invalid/conflicting coding, zero/ordinary-singleton/dangling/duplicate syntax, invalid anchor and out-of-domain predicate controls. The domain refusal is asserted at publication preparation and emission, not falsely attributed to basic reference validation. All 38 owning tests pass after a red run with 5 failures/33 passes before the one-line recognizer correction. An earlier sandbox run could not create external E-drive temporary fixtures and is not behavioral evidence.

Source qualification completed in tmp/nested-interview-qualification/verification.json: 19 native nested cases (18 frozen cases plus the review's supplied-B-and-D/A-absent control), eight direct singleton native controls, and 13 full-Q/QR InteractiveSession steps. Exact typed inputs and all 40 native receipts/artifact hashes are verified. Missing/clear, both assumed directions, invalid/conflicting inputs, necessary pauses, later complete alternatives, false-conjunct shortcuts, all-current uncertainty and retained-answer reopening pass. The direct singleton controls test membership itself, not a policy disposition or uncertainty rule. The nested fixture is a development project, not independent full-policy authoring evidence or a newly installed/rendered client.

203 focused tests pass (38 membership, 88 kit, 77 use-site validation); builds/typechecks, 69 core MCP checks and 36 extension MCP checks pass. The first concurrent core MCP attempt failed while the extension suite's global setup rebuilt shared core output; after that build completed, the whole core MCP suite passed sequentially. No product change was made for that harness conflict. Kit2.23 full hash is 441cb04b5ce32ed86895683070f2b9f8a14f59cd1621f62a89c38e88ee505a8d, matched by both rebuilt MCP entrypoints. The2.23 audit names the reviewed content revision above. Plan review914: one important explicit-negative concern accepted, zero critical/nit. Code review915: zero critical/important/nit, converged; external unavailable. The reviewed-content commit and audit stamp are recorded above; installed qualification and copied-pipeline adoption remain separate work. All62 original migration files match their saved hashes.



## Available-value question inputs — candidate source delta, schema 2.22

Baseline audit: `861e7d3aec35e7e5e5bebc8553096f2db8d450b6`. Implementation base: `0f1fa4f2d9b3bd5f212604b1cb6b8be025663fc8`. Target is the feature-content commit containing this section; audit.json records its resolved SHA separately after review. Kit content hash: `6e7ee65ddc9d048258f392a9d35e2d95929cf6283655e5f6f123b486eaf31baa`. This is not an installed-kit or release claim.

The complete committed delta since the baseline is release-integration.md, package versions/lock, audit.json, this ledger, and interactiveQuestionnaire.browser.cjs. The first six paths are release/audit metadata; the browser delta adds a coded-choice sibling-retention control and supports the existing interactive-questionnaire guidance. No intervening language implementation changes were found.

Pending implementation: closureOrchestrator.ts separates full publication/profile gathering from questionnaire-input traversal. Available-value membership reads its finite current answer set without requesting operands. Its own coded answer remains gatherable; direct guards and ordinary aggregate dependencies remain gatherable. Current operator intent requires any enumerated present uncertainty to prevent Met, even in another alternative. Required-question prerequisites remain separate.

Kit updated: selected-answer-aggregate clauses and schema; charter and aggregate documentation remove an overbroad route-only restriction. Owning assertions: publicationAnyMembership.test.ts tag `selected-answer-aggregate:question-inputs` (ordinary/available two rows), coded aggregate own-answer case, independent direct-guard case, and both imported-operand rows. They assert exact PlanDefinition input profile membership and preservation of all operand StructureDefinitions. Existing value/clear/error/arbitration tests retain the computation contract. Kit/core-MCP/extension-MCP identity pins change with content; they measure delivery, not native behavior. No shared example or previous tag is removed.

Native evidence: `tmp/uncertainty-inputs/` retains identical-source before/after bundles and raw session artifacts. Only the PlanDefinition changes; all Library/CQL and profile resources are identical. Fresh native before-state returns Met with G/A/B; fixed state returns Met with G/A. Both uncertain codes on supplied unused B yield Unmet without a B question; B No or selected valueless yields Met. Missing required B still pauses with B asked; invalid/conflicting supplied B still errors. Generated full Q/QR sequence A unanswered → uncertain Yes → Yes → clear yields pause → Unmet → Met → pause, always G/A only. Browser renderer confirms before three controls and after two. These are synthetic compiler/runtime/renderer controls, not a rerun of the customer policy pipeline. Plan review905 accepts one request for the Q/QR control; code review is recorded separately.


Current submitted-answer retention is also part of this pending schema2.22 delta. `interactiveQuestionnaire.ts` now reconciles only the exact successful submitted Q/QR; new `interactiveQuestionnaireRetention.ts` retains omitted answered items, native values win, stable definitions prevent positional-ID reassignment, and unsafe expression/repeated-parent merges fail visibly. The owning `interactiveQuestionnaireRetention.test.mjs` tag `interactive-questionnaire:submitted-answer-retention` covers current-only retention, no-form completion, clear/prune, immutable snapshots, collision/reference handling, and refusal without replacing the current form. No history or client-side extraction is introduced. The interactive-questionnaire kit clause and its documentation are updated; the three existing kit delivery identity assertions are synchronized. No example or old assertion is removed.

Client evidence: 86 focused extension checks passed, then the final 17-test retention suite passed after adding one refusal-state control (87 distinct focused checks cumulatively); 88 kit tests and the built core MCP smoke pass. Build/typecheck pass. Nine ordinary and seven ID-collision native exchanges pass; replaying all sixteen recorded exchanges with the narrowed expression whitelist produces identical client pairs. Real production LForms exports an edited A=Yes and then an explicit clear to two fresh native requests: Met then pause, G/A retained, unused B absent. No-form completion retains A through resubmission and change; final clear verification is recorded in `tmp/answer-retention/result.md`. This is local-source client qualification, not an installed-extension, customer-policy or generalized repeated-native-extraction claim. Plan/code discussions908/909 carry the review findings and dispositions; the committed audit stamp remains unchanged.

## Questionnaire sibling retention — schema 2.21 audit

Baseline audit: `b4f3066699d3450a30c85d33e33ed20f69df2553`. Implementation baseline: `bb3a7646a82d9418c0d49837a46b5d353d4a3c01`. Target: `861e7d3aec35e7e5e5bebc8553096f2db8d450b6`. Kit 2.21 hash `887a421914af2937e39d1471fb9181a4dc3b8d31a3174ed817647e19545b4193`. The metadata-only stamp names this reviewed source commit.

The complete committed delta since the prior audit consists of release-integration.md, the three package versions and package-lock.json, and audit.json. Inspection finds only release evidence/version/audit metadata, with no additional implementation or teaching changes. Reviewed scope: interactiveQuestionnaireResponse.ts changes invalidation from global order to ordinary-parent nesting and normalizes supplied repeated groups without matching occurrence positions; interactiveQuestionnaireHtml.ts changes status wording; the owning unit and browser tests establish sibling retention, explicit clears and repeated-structure preservation. The interactive docs and kit rule are updated together. Kit/core-MCP/extension-MCP tests repin schema/content identity; these are delivery checks, not runtime evidence. Existing panel lifecycle coverage is unchanged and remains sufficient.

| Claim / disposition | Owning assertions and inputs | Evidence boundary |
| --- | --- | --- |
| interactive-questionnaire:sibling-retention — kit updated | interactiveQuestionnaire.test.mjs five flat Boolean siblings, changed false answer with unrelated branch, unanswered/display items, change-back, empty string, canonical order, forward enableWhen; browser five siblings and no implicit Continue | Renderer state and exact Q/QR structure; order is not a dependency |
| interactive-questionnaire:parent-followups — kit updated | parameterized item/answer.item parents, two edits in one export, removed-child dependency refusal; browser nested child/default removal and caret restoration | Ordinary parents invalidate only their nested follow-ups; literal enableWhen is checked, expression dependencies remain unvalidated |
| interactive-questionnaire:repeat-preservation — kit updated | first/middle removal, reorder, empty addition/removal, omitted-child clear, canonical definition; browser occurrence removals | Supplied occurrence structure is preserved; no inferred positional identity or per-occurrence pruning, no generalized native repeated extraction claim |

No CRL/CEL example or existing @kit tag is removed. Three owning tags are added. Old prefix-pruning assertions are replaced because they contradicted the operator's requested sibling behavior. Retry, canonical metadata, cancellation and unsupported-feature checks remain. Plan discussion899 records native findings and external review unavailability. Final focused runs:122 questionnaire/panel/kit-content tests,146 kit-query/reference/extension-MCP tests and3 export tests pass; built core MCP smoke passes. Builds/typechecks pass. Real LForms browser covers siblings, nested pruning/focus, first/middle repeat removals, new occurrence answer/clear/removal, and the measured omission of wholly unanswered occurrences. Native browser-to-engine sequence passes completion, sibling-preserving change-back and explicit clear with the unchanged security-patched engine and Java17. This does not qualify native repeated extraction. Source review900 converged with zero native findings; external review remains incomplete after timeout/failed retry. Source content is distinct from released2.20, and no new release is claimed here. The metadata-only audit stamp binds this reviewed content commit; explicit JSON/Markdown export is verified separately.

## 6.4.27 engine security maintenance — schema 2.20

Baseline: `560cb6ff4e654c392c7393fc69714c3c01fb02f1`. Target: the source commit containing this section; audit.json records its resolved SHA after review. The intervening 6.4.26 audit stamp and release versions are metadata-only. This delta updates the engine acquisition identity interpolated into `native-execution`; schema 2.20/hash `3188854fd41afdaf6a30ba42ba1b82abd453f0ebaecbd1b607955c6cfb815de5` teach the security-patched dependency build. Language and clinical semantics are unchanged.

Changed-path dispositions: `results/spawn.ts` and `authoring-kit/index.ts` update the engine identity/cache path and kit version. `results/tests/spawn.test.ts` existing hash-before-launch, launcher presence, absent cache, and distinct-cache assertions remain the owning contract; they use the live engine constants. `authoring-kit.test.ts`, core MCP and extension MCP assertions update content identity only; existing navigation/query tests remain sufficient. `qualification/session.cjs` and `typed.cjs` now exercise default engine lookup with no request override, asserting the runtime path/hash on every native step. Those are runtime qualification controls, not new language claims. `patches/cqframework` manifests, dependency patch/inventories and instructions record the actual locally patched build; acceptance README updates current acquisition guidance while retaining historical evidence. Package versions/lockfile, release documentation and later audit stamp are metadata. No owning assertion, kit tag or language example is deleted; no new example is introduced. The complete delta includes untracked provenance assets listed by the release source review.

The four owning source suites passed 186 assertions before the content commit. Review 897 covers the release plan; source review and final installed Windows/Linux evidence are recorded separately. The exact candidate engine passed the dated Trivy gate (zero fixable HIGH/CRITICAL versus 32 for the prior pin). This is dependency scan evidence, not a reachability or customer-policy certification. Native and installed checks remain mandatory for compatibility; this ledger does not claim a refreshed 116-case Bleph acceptance. The previous engine's historical receipt identities below are preserved.

## 6.4.26 cumulative language/tooling maintenance — schema 2.19

Baseline: `88b0440dc1ddaa4ae536df61f5cb924fa82e8def`. Target: `560cb6ff4e654c392c7393fc69714c3c01fb02f1`. Kit hash: `320e43eb9e98e6dc0d6dbd6c56cee01046e539b82321e021208afe76fa897011`. This section covers the complete delta through the isolated release candidate, including uncommitted and untracked source. The reviewed source/teaching audit is complete; later release-version and audit-stamp changes are metadata-only and installed qualification is separate.

Intent: release the latest qualified features while preserving original answer values, unknown/error distinctions, explicit available-value semantics, source-owned explanatory wording and the native Q/QR testing contract. The current north star and named-answer/aggregate/interactive docs describe scope. Existing tests measure behavior, not clinical intent. No customer-policy certification or broader #320 completion is claimed.

| Claim / disposition | Owning assertion and inputs | Observation and limits |
| --- | --- | --- |
| request-code-sources:projection — kit updated | emit/tests/publicationRequest.test.ts, preserves ServiceRequest/MedicationRequest, valid nonmatch rows, unsupported-input rows and optional local code; requestPolicy/type fixtures | Full inline CodeableConcept and optional authoredOn preserved; active/order, subject/id/coding/precision refusals precede membership. CQL structure and source adapter, not native lexical preservation. |
| request-code-sources:cre — kit updated | cre/tests/publicationRequest.test.ts, both resource rows: match, nonmatch, missing, unsupported state, invalid sibling, equal-time ambiguity | CRE prediction and explicit failure; fixture injection is raw FHIR. Exactly-one-request assessment is a caller constraint, not general compiler cardinality. |
| named-answer-options:direct-guard — kit updated | cre/tests/publication.test.ts direct selected coded answer suite; imports/tests/publicationEmit.test.ts direct coded guard routing; cql-emitter/tests/publicationRecord.test.ts and fhir-emitter/tests/criterionEmit.test.ts adjusted refusal domains | yes/no/unknown-yes/unknown-no route by authored exceptions while retaining coded data; missing/valueless pauses, not/criterion/import routing, exact-domain refusal and positive-first error. Old broad refusal tests are narrowed to unsupported named/broader domains; no loss of those refusals. |
| selected-answer-aggregate:three-state — kit updated | emit/tests/publicationAnyMembership.test.ts classifies rows and source fixture; public validation, same-name collision, duplicate refs/separator, non-first validity anchor, local arbitration and imported rows | Ordinary any of preserves missing/valueless unknown; true member wins over unknown but not errors. Exact operand identities, finite domains, anchor metadata and local selection retained. |
| selected-answer-aggregate:available-values — kit updated | same suite, checks only available values rows, valueless-clear/error/anchor case and both-operations-in-one-library case | Missing/valueless skipped, empty available set false, errors eager, optional actual validity retained, distinct producer IDs/CQL flags. Source/CRE/emission evidence is separate from installed native checks. |
| criterion:description-syntax / description-emission — kit updated | ast/tests/criterionDescription.test.ts literal, empty, duplicate, misplaced and narrative rows; imports/tests/criterionDescription.test.ts nested comments, positive generated condition, negative/compound/complement and delimiter tests | Exact descriptive text with unchanged predicates/FHIR apart from metadata; comments cannot inject definitions. No native Questionnaire description claim. |
| criterion description review identity — existing review-flags guidance extended by criterion | provenance/tests/guardOutline.test.ts new root/nested/repeated/negated description and hash assertions; flowPaneHtml.test.mjs description rendering; criterionDescription.browser.cjs | Owner/ancestor review becomes stale; absent wording keeps old identity. Tree disclosure escaped/selectable, owner-scoped and rendered nested nodes; source browser proof is labeled separately from installed UI. |
| interactive-questionnaire:request-preservation — kit updated | crl-vscode/src/interactiveQuestionnaire.test.mjs requestExamples and bundle/pruning/session tests; interactiveQuestionnairePanel.test.mjs all ownership/race/error rows; interactiveQuestionnaire.browser.cjs | Five fixture request types, relative Patient association, raw initial resources, full current Q/QR, change/clear pruning, no history, selection/cancellation/errors. Loader structure is not profile validation. Literal dangling enableWhen checked; expressions remain a limitation. |
| Tree inputs — kit updated | flowPaneHtml.test.mjs changed rows and flowInputs.browser.cjs production renderer/controllers | Direct question dedup, collapsed INPUT, keyed state, hidden badge/flag scoping, focus/geometry and nonce CSP controls. Host bridge does not establish complete installed extension interaction. |
| Adaptive marker / Bleph pins — existing guidance sufficient | fhir-emitter/tests/decision.test.ts boolean root marker; emit-fhir-golden.test.ts full Bleph corpus; acceptance contract/README/checker | Root marker is Boolean true per operator; exact pins guard artifact drift. Known pinned-engine null-warning identity mismatch does not constitute new native success; no fresh 116-case pass claimed by this audit. |

Added tags above cover existing owning assertions, not new duplicate behavior tests. No existing @kit tags removed and no prior owning assertion deleted. Newly untagged cases in these changed suites are dispositioned by the named row groups above (validation, errors, imports, identity, renderer and cancellation); mechanical fixture/configuration changes inherit the owning assertion's evidence tier. The earlier dual-tag conditionStatus limitation remains explicit in its historical audit section and is not silently counted as new independent coverage.

The new guidance introduces no new positive standalone example. Syntax references are bounded forms exercised by the named owning fixtures. Existing shared kit artifacts continue through validation/emission/CRE packaging gates; no untested customer example is added. Retrieval aliases and prerequisites make all three new rules and criterion descriptions discoverable.

Validation and review: core 5,389 passed/32 skipped plus the sole overview-size failure corrected and all72 query checks passed; extension1,336 passed/3expected failures. Core/extension builds and typechecks passed. All three standalone browser harnesses passed (criterion descriptions, tree inputs and interactive questionnaire). Source/kit review896 native0critical/0important/0nit converged. Core real-MCP smoke passed; installed artifact evidence is tracked in the release receipts. Plan review 895: native three important findings accepted, external exhausted its model-turn budget with no usable critique. Code/source review896 completed before the content commit. Release qualification receipts live separately from this semantic audit.

### Complete changed-path disposition

| Path | Disposition |
| --- | --- |
| `.claude/skills/crl-cleanup/SKILL.md` | Not author-facing language: workspace instructions, local cleanup/mail records, package/version/lock metadata and release process; no new CRL semantics. |
| `.claude/skills/crl-release/SKILL.md` | Not author-facing language: workspace instructions, local cleanup/mail records, package/version/lock metadata and release process; no new CRL semantics. |
| `AGENTS.md` | Not author-facing language: workspace instructions, local cleanup/mail records, package/version/lock metadata and release process; no new CRL semantics. |
| `CLAUDE.md` | Not author-facing language: workspace instructions, local cleanup/mail records, package/version/lock metadata and release process; no new CRL semantics. |
| `docs/CRL-NORTH-STAR.md` | Existing guidance sufficient or reconciled by 2.19: language/interactive docs map to the canonical rules above; release records are evidence, not new policy acceptance. |
| `docs/interactive-questionnaire-development.md` | Existing guidance sufficient or reconciled by 2.19: language/interactive docs map to the canonical rules above; release records are evidence, not new policy acceptance. |
| `docs/interactive-questionnaire.md` | Existing guidance sufficient or reconciled by 2.19: language/interactive docs map to the canonical rules above; release records are evidence, not new policy acceptance. |
| `docs/named-answer-valuesets-and-presentation.md` | Existing guidance sufficient or reconciled by 2.19: language/interactive docs map to the canonical rules above; release records are evidence, not new policy acceptance. |
| `docs/release-integration.md` | Existing guidance sufficient or reconciled by 2.19: language/interactive docs map to the canonical rules above; release records are evidence, not new policy acceptance. |
| `docs/selected-answer-aggregate.md` | Existing guidance sufficient or reconciled by 2.19: language/interactive docs map to the canonical rules above; release records are evidence, not new policy acceptance. |
| `examples/bleph-medical-validation/src/fhir/PlanDefinition/l34194-bleph-example.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `mail-context.md` | Not author-facing language: workspace instructions, local cleanup/mail records, package/version/lock metadata and release process; no new CRL semantics. |
| `package-lock.json` | Not author-facing language: workspace instructions, local cleanup/mail records, package/version/lock metadata and release process; no new CRL semantics. |
| `package.json` | Not author-facing language: workspace instructions, local cleanup/mail records, package/version/lock metadata and release process; no new CRL semantics. |
| `packages/crl-vscode/package.json` | Not author-facing language: workspace instructions, local cleanup/mail records, package/version/lock metadata and release process; no new CRL semantics. |
| `packages/crl-vscode/src/correspondenceCockpit.ts` | Kit updated: interactive-questionnaire/tree INPUT presentation; existing review-flags guidance remains sufficient. Renderer evidence is separate from native outcomes. |
| `packages/crl-vscode/src/flowComponentContainers.ts` | Kit updated: interactive-questionnaire/tree INPUT presentation; existing review-flags guidance remains sufficient. Renderer evidence is separate from native outcomes. |
| `packages/crl-vscode/src/flowPaneHtml.test.mjs` | Kit updated: interactive-questionnaire/tree INPUT presentation; existing review-flags guidance remains sufficient. Renderer evidence is separate from native outcomes. |
| `packages/crl-vscode/src/flowPaneHtml.ts` | Kit updated: interactive-questionnaire/tree INPUT presentation; existing review-flags guidance remains sufficient. Renderer evidence is separate from native outcomes. |
| `packages/crl-vscode/src/interactiveQuestionnaire.test.mjs` | Kit updated: interactive-questionnaire; loader structure, request identity, full Q/QR, pruning, cancellation and renderer behavior. CWD test correction changes harness resolution only. |
| `packages/crl-vscode/src/interactiveQuestionnaire.ts` | Kit updated: interactive-questionnaire; loader structure, request identity, full Q/QR, pruning, cancellation and renderer behavior. CWD test correction changes harness resolution only. |
| `packages/crl-vscode/src/interactiveQuestionnaireHtml.ts` | Kit updated: interactive-questionnaire; loader structure, request identity, full Q/QR, pruning, cancellation and renderer behavior. CWD test correction changes harness resolution only. |
| `packages/crl-vscode/src/interactiveQuestionnairePanel.test.mjs` | Kit updated: interactive-questionnaire; loader structure, request identity, full Q/QR, pruning, cancellation and renderer behavior. CWD test correction changes harness resolution only. |
| `packages/crl-vscode/src/interactiveQuestionnairePanel.ts` | Kit updated: interactive-questionnaire; loader structure, request identity, full Q/QR, pruning, cancellation and renderer behavior. CWD test correction changes harness resolution only. |
| `packages/crl-vscode/src/interactiveQuestionnaireResponse.ts` | Kit updated: interactive-questionnaire; loader structure, request identity, full Q/QR, pruning, cancellation and renderer behavior. CWD test correction changes harness resolution only. |
| `packages/crl-vscode/src/mcp-server.test.mjs` | Kit updated / delivery checks: 2.19 content, navigation, ledger and identity pins; audit stamp handled separately. |
| `packages/crl-vscode/src/routeCardsWebview.ts` | Kit updated: interactive-questionnaire/tree INPUT presentation; existing review-flags guidance remains sufficient. Renderer evidence is separate from native outcomes. |
| `packages/crl-vscode/src/testdata/interactive-questionnaire/package.json` | Kit updated: interactive-questionnaire; loader structure, request identity, full Q/QR, pruning, cancellation and renderer behavior. CWD test correction changes harness resolution only. |
| `packages/crl-vscode/src/testdata/interactive-questionnaire/src/cel/mv/cases.cel` | Kit updated: interactive-questionnaire; loader structure, request identity, full Q/QR, pruning, cancellation and renderer behavior. CWD test correction changes harness resolution only. |
| `packages/crl-vscode/src/testdata/interactive-questionnaire/src/crl/policy.crl` | Kit updated: interactive-questionnaire; loader structure, request identity, full Q/QR, pruning, cancellation and renderer behavior. CWD test correction changes harness resolution only. |
| `packages/crl-vscode/src/testdata/interactive-questionnaire/tests/interactive-questionnaire/request-1/request-bundle.json` | Kit updated: interactive-questionnaire; loader structure, request identity, full Q/QR, pruning, cancellation and renderer behavior. CWD test correction changes harness resolution only. |
| `packages/crl-vscode/src/webviewHit.ts` | Kit updated: interactive-questionnaire/tree INPUT presentation; existing review-flags guidance remains sufficient. Renderer evidence is separate from native outcomes. |
| `packages/crl-vscode/test/criterionDescription.browser.cjs` | Kit updated: criterion description syntax, metadata, review identity and disclosure; no new question or Boolean operand. |
| `packages/crl-vscode/test/flowInputs.browser.cjs` | Kit updated: interactive-questionnaire/tree INPUT presentation; existing review-flags guidance remains sufficient. Renderer evidence is separate from native outcomes. |
| `packages/crl-vscode/test/interactiveQuestionnaire.browser.cjs` | Kit updated: interactive-questionnaire; loader structure, request identity, full Q/QR, pruning, cancellation and renderer behavior. CWD test correction changes harness resolution only. |
| `packages/crl/package.json` | Not author-facing language: workspace instructions, local cleanup/mail records, package/version/lock metadata and release process; no new CRL semantics. |
| `packages/crl/scripts/native-acceptance/check.cjs` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/ast/builder.ts` | Kit updated: criterion description syntax, metadata, review identity and disclosure; no new question or Boolean operand. |
| `packages/crl/src/ast/tests/criterionDescription.test.ts` | Kit updated: criterion description syntax, metadata, review identity and disclosure; no new question or Boolean operand. |
| `packages/crl/src/ast/types.ts` | Kit updated: criterion description syntax, metadata, review identity and disclosure; no new question or Boolean operand. |
| `packages/crl/src/authoring-kit/audit.json` | Kit updated / delivery checks: 2.19 content, navigation, ledger and identity pins; audit stamp handled separately. |
| `packages/crl/src/authoring-kit/index.ts` | Kit updated / delivery checks: 2.19 content, navigation, ledger and identity pins; audit stamp handled separately. |
| `packages/crl/src/authoring-kit/navigation.ts` | Kit updated / delivery checks: 2.19 content, navigation, ledger and identity pins; audit stamp handled separately. |
| `packages/crl/src/authoring-kit/tests/authoring-kit.test.ts` | Kit updated / delivery checks: 2.19 content, navigation, ledger and identity pins; audit stamp handled separately. |
| `packages/crl/src/authoring-kit/tests/coverage.md` | Kit updated / delivery checks: 2.19 content, navigation, ledger and identity pins; audit stamp handled separately. |
| `packages/crl/src/cli/tests/run-mcp-server.test.mjs` | Kit updated / delivery checks: 2.19 content, navigation, ledger and identity pins; audit stamp handled separately. |
| `packages/crl/src/cql-emitter/emitCQL.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/cql-emitter/lowerLocalCodes.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/cql-emitter/renderPublicationAnyMembership.ts` | Kit updated: selected-answer-aggregate; ordinary/available-set semantics, owner resolution, errors and validity. |
| `packages/crl/src/cql-emitter/renderPublicationRequest.ts` | Kit updated: request-code-sources; typed inline request projection, admission errors before filtering, optional local representation, CRE limits. |
| `packages/crl/src/cql-emitter/tests/publicationRecord.test.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/cre/run.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/cre/tests/publication.test.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/cre/tests/publicationRequest.test.ts` | Kit updated: request-code-sources; typed inline request projection, admission errors before filtering, optional local representation, CRE limits. |
| `packages/crl/src/emit/producerCandidate.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/emit/publicationAnyMembership.ts` | Kit updated: selected-answer-aggregate; ordinary/available-set semantics, owner resolution, errors and validity. |
| `packages/crl/src/emit/publicationDomain.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/emit/publicationProducer.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/emit/publicationProgram.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/emit/publicationSource.ts` | Kit updated: request-code-sources; typed inline request projection, admission errors before filtering, optional local representation, CRE limits. |
| `packages/crl/src/emit/tests/effectiveRepresentation.test.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/emit/tests/publicationAnyMembership.test.ts` | Kit updated: selected-answer-aggregate; ordinary/available-set semantics, owner resolution, errors and validity. |
| `packages/crl/src/emit/tests/publicationRequest.test.ts` | Kit updated: request-code-sources; typed inline request projection, admission errors before filtering, optional local representation, CRE limits. |
| `packages/crl/src/fhir-emitter/closureOrchestrator.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/fhir-emitter/decision.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/fhir-emitter/tests/criterionEmit.test.ts` | Kit updated: criterion description syntax, metadata, review identity and disclosure; no new question or Boolean operand. |
| `packages/crl/src/fhir-emitter/tests/decision.test.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/fhir-emitter/tests/emit-fhir-golden.test.ts` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/ActivityDefinition/mcpm-bleph-certify-met.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/ActivityDefinition/mcpm-bleph-not-certify-unmet.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/CodeSystem/blepharoplasty-and-blepharoptosis-repa-1f64a73b6291-answer-codes.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/CodeSystem/blepharoplasty-and-blepharoptosis-repa-4ab684469e25-answer-codes.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/CodeSystem/blepharoplasty-and-blepharoptosis-repa-a54eec6c1900-answer-codes.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/CodeSystem/blepharoplasty-and-blepharoptosis-repa-c19d8d02609d-answer-codes.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/CodeSystem/mcpm-bleph-local.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/Library/CRLCommon.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/Library/CaseFeatureCommon.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/Library/McpmBlephExternalConcepts.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/Library/McpmBlephExternalElements.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/Library/McpmBlephInferences.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/Library/McpmBlephInterface.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/Library/McpmBlephLocalConcepts.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/Library/McpmBlephLocalElements.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/PlanDefinition/mcpm-bleph-certify-met-recommendation.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/PlanDefinition/mcpm-bleph-not-certify-unmet-recommendation.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/PlanDefinition/mcpm-bleph.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/StructureDefinition/mcpm-bleph-blepharoplasty-requested.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/StructureDefinition/mcpm-bleph-blepharoptosis-repair-requested.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/StructureDefinition/mcpm-bleph-cosmetic-surgical-purpose.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/StructureDefinition/mcpm-bleph-documented-patient-complaint.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/StructureDefinition/mcpm-bleph-functional-or-reconstructive-surgical-indication.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/StructureDefinition/mcpm-bleph-individual-blepharoplasty-documentation.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/StructureDefinition/mcpm-bleph-individual-blepharoptosis-repair-documentation.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/StructureDefinition/mcpm-bleph-photograph-submission-standards-met.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/StructureDefinition/mcpm-bleph-photographic-demonstration-submitted.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/StructureDefinition/mcpm-bleph-visual-field-demonstration-submitted.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/StructureDefinition/mcpm-bleph-visual-field-examination-standards-met.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/ValueSet/mcpm-bleph-blepharoplasty-and-blepharoptosis-repair-0c544edc395d.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/ValueSet/mcpm-bleph-blepharoplasty-and-blepharoptosis-repair-13387ec190e0.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/ValueSet/mcpm-bleph-blepharoplasty-and-blepharoptosis-repair-2aa31e7fdaeb.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/ValueSet/mcpm-bleph-blepharoplasty-and-blepharoptosis-repair-a0ebda795232.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/ValueSet/mcpm-bleph-blepharoplasty-service-codes.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/ValueSet/mcpm-bleph-blepharoptosis-repair-service-codes.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/bleph/_unmatched.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/cms22/PlanDefinition/cms22.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/cms69/PlanDefinition/cms69.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/code-is-decision-vs/PlanDefinition/code-is-decision-vs-fixture.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/code-is-decision/PlanDefinition/code-is-decision-fixture.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/coded-question/PlanDefinition/coded-question.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/fhir-emitter/tests/golden/service-request/PlanDefinition/service-request.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/src/grammar/CRLLexer.g4` | Kit updated: criterion description syntax, metadata, review identity and disclosure; no new question or Boolean operand. |
| `packages/crl/src/grammar/CRLParser.g4` | Kit updated: criterion description syntax, metadata, review identity and disclosure; no new question or Boolean operand. |
| `packages/crl/src/imports/computeEmitClosure.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/imports/emit.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/imports/tests/criterionDescription.test.ts` | Kit updated: criterion description syntax, metadata, review identity and disclosure; no new question or Boolean operand. |
| `packages/crl/src/imports/tests/publicationEmit.test.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/src/provenance/definedAsExpr.ts` | Kit updated: criterion description syntax, metadata, review identity and disclosure; no new question or Boolean operand. |
| `packages/crl/src/provenance/guardOutline.ts` | Kit updated: criterion description syntax, metadata, review identity and disclosure; no new question or Boolean operand. |
| `packages/crl/src/provenance/tests/guardOutline.test.ts` | Kit updated: criterion description syntax, metadata, review identity and disclosure; no new question or Boolean operand. |
| `packages/crl/src/template-match/anyMembership.ts` | Kit updated: selected-answer-aggregate; ordinary/available-set semantics, owner resolution, errors and validity. |
| `packages/crl/src/template-match/referenceRoles.ts` | Kit updated: selected-answer-aggregate; ordinary/available-set semantics, owner resolution, errors and validity. |
| `packages/crl/src/validator/useSiteTypeValidator.ts` | Kit updated: shared request/aggregate/direct-answer/criterion pathways. Owning assertions and limits mapped in claim table; mechanical type threading does not add an independent authoring rule. |
| `packages/crl/test/acceptance/bleph/README.md` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/test/acceptance/bleph/contract.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |
| `packages/crl/test/acceptance/bleph/sha256.json` | Existing guidance sufficient: exact emitted-artifact and native verification remain separate. Boolean adaptive marker/entrypoint pins and new Bleph goldens are bounded artifact checks; dcac972f null-warning mismatch remains a stated harness limitation. |

## 6.4.9 verify-loop invalid clause anchors removed

Baseline: bc05b043dc660b422e9e03b450b70506e8ad540c. Target: 88b0440dc1ddaa4ae536df61f5cb924fa82e8def. Kit schema 2.18; content hash 30e932e249f5c8f7b1d4f8d7b780b67fe21898339e1163c57e794553842f25a3. The two `verify-loop` RecordSet-preview clauses are `force: "default"`, but each carried a `test`. By `types.ts` a `test` is "a RESOLVABLE anchor the `invariant` clause names — REQUIRED when `force === \"invariant\"`", and `methodologyRequirements` is "the resolvable home an invariant clause's `test` anchors to". Their values were `verify-loop:record-status-{preview,boundaries}` — the RULE id, not the `verifyLoop:` methodology namespace — and no requirement with either id existed, so both anchors resolved to nothing. Measured across the whole kit: 37 clauses carry a `test`, and exactly those 2 are non-invariant; there is no other precedent. The force-coverage gate missed it because it only checked resolution when `force === "invariant"`.

- Kit updated: both `test` fields are DELETED. The first attempt at this fix instead ADDED two `methodologyRequirements` (`record-status-preview`, `record-status-boundaries`, applicability "All CRL authoring") so the anchors would resolve. Both review arms rejected that independently and they were right: `methodologyRequirements` are served to agents as retrieval context, so adding them would have turned optional `default` guidance into a durable per-policy obligation on every KE — a teaching change nobody reviewed, made under the heading of a correctness fix, with an applicability that is wrong on its face because a policy with no Condition/Observation RecordSet retrieve has nothing to check. Deleting loses nothing the 2.17 kit actually had. No clause text changed and no requirement was added, so no teaching moved; what changed is that two clauses stopped citing evidence that did not exist.
- Kit updated: `assertForceCoverage` in authoring-kit.test.ts is now bidirectional — an `invariant` clause must carry an anchor AND that anchor must resolve; a non-invariant clause must carry none. Checking resolution alone would still have permitted a `default` clause to carry a RESOLVING `verifyLoop:` anchor, which is the same category error wearing a valid name. Two negative rows were added to the malformed-metadata table using a REAL anchor (`verifyLoop:native-outcome-verification`) on `default` and on `validator-enforced`, because an unresolvable value would only re-prove the dangling-name check rather than the force/anchor pairing. Watched fail before trusting: restoring the original `verify-loop:` spelling throws `verify-loop: unresolved anchor verify-loop:record-status-preview`.
- Existing guidance sufficient: the owning assertions in `packages/crl/src/cre/tests/conditionStatus.test.ts` are unchanged, and so are their `@kit verify-loop:record-status-{preview,boundaries}` tags. Those tags are correct as written and are now the only link between the clauses and their evidence — which is what they were at 2.17. The `@kit` tag namespace is `<ruleId>:<claim>` (every tag in the suite uses a kebab-case rule id), a DIFFERENT namespace from a clause anchor; the two merely resemble each other, which is the confusion that produced the defect. No tag was added or removed and no claim lost an owning assertion.
- Kit updated (pins): the schema/content pins moved with the content, in all three places that hold them — `authoring-kit.test.ts`, `packages/crl/src/cli/tests/run-mcp-server.test.mjs` and `packages/crl-vscode/src/mcp-server.test.mjs`. The first pass missed the two MCP files and the full suite went red on them; a review arm predicted that before the run reported it.
- Not author-facing: root/core/extension version and lock metadata for 6.4.9; the FHIR-emitter PlanDefinition adaptive-marker change and its goldens (emit contract, no kit claim); the bleph acceptance `contract.json`/`sha256.json` repin and its README note; the `fix-pd-adaptive-marker` correction script and its tests; the crl-release and crl-cleanup skills; AGENTS.md, CLAUDE.md and mail-context.md. The previous audit stamp and this ledger are metadata.
- Unresolved gap: all 14 `it` declarations in conditionStatus.test.ts carry BOTH `record-status-preview` and `record-status-boundaries`, so neither claim has a distinguishing owning assertion. The assertions mostly split — the boundary cases are largely the refusal ones — but not cleanly: `conditionStatus.test.ts:133` (retains local and unprojected source records in one collection) and `:193` (union admission) are boundary claims that assert ADMISSION rather than refusal. Splitting the tags per claim is a separate kit pass; recorded here rather than silently corrected inside a release.

Changed paths for this correction: packages/crl/src/authoring-kit/index.ts; packages/crl/src/authoring-kit/tests/authoring-kit.test.ts; packages/crl/src/authoring-kit/tests/coverage.md; packages/crl/src/cli/tests/run-mcp-server.test.mjs; packages/crl-vscode/src/mcp-server.test.mjs. The following separate audit stamp changes audit.json and this ledger only. No compiler, CRE, CQL/FHIR emitter or engine implementation changed for this kit delta, and no new clinical or native-execution claim is made.

## 6.4.7 flat and grouped native question association

Baseline: 0a164fdc83b49d9ba9a9a9cb9261fb83f4399169. Target: bc05b043dc660b422e9e03b450b70506e8ad540c. Kit schema 2.17; content hash b94d87cf2fd940d71c56017b8e172e8d877f7fef80982808bdea84f64a7d9813. The engine adoption changed generated Questionnaire shape without changing the existing group-only teaching. A matching content hash did not establish that this runtime-dependent claim remained valid. This section corrects that earlier audit conclusion.

- Kit updated: concept-presentation now identifies the exact profile/value-path answer, verifies wording on the flat answer or its exact owning input group, and joins the response by both linkId and definition. No invented group or output repair. The unchanged presentation-check.cjs implements both shapes. Its tagged native-association controls cover grouped positive, missing/swapped text and wrong owner; flat positive, missing text, wrong response link and duplicate answers. The shared fixture is synthetic Observation/string, with no customer content. The already-produced 6.4.6 native Boolean Questionnaire/Response provides the separate bounded flat native observation. Neither tier establishes arbitrary hierarchies or native description rendering.
- Existing guidance sufficient: sibling-answer-preservation and emitted description checks remain unchanged. docs/shared-presentation-editing.md and intake.cjs receipt labels now use the same flat/grouped ownership wording. The reverse claim map includes the previously untagged flat test; one existing native-association tag was added, none removed, no claim loses its assertions.
- Not author-facing: root/core/extension version and lock metadata, kit schema/hash test pins, previous audit stamp and release-integration.md qualification receipts. The full baseline-to-release delta otherwise contains only those metadata/docs changes; no engine/evaluator/emitter/session implementation changed after the 6.4.6 engine audit. Historical ledger sections remain historical.

Changed paths for this correction: docs/shared-presentation-editing.md; package.json; package-lock.json; packages/crl/package.json; packages/crl-vscode/package.json; packages/crl/scripts/native-acceptance/intake.cjs; packages/crl/scripts/native-acceptance/presentation-check.test.cjs; packages/crl/src/authoring-kit/index.ts; packages/crl/src/authoring-kit/tests/coverage.md; packages/crl/src/authoring-kit/tests/reverse-claim-map.md; packages/crl/src/authoring-kit/tests/authoring-kit.test.ts; packages/crl/src/cli/tests/run-mcp-server.test.mjs; packages/crl-vscode/src/mcp-server.test.mjs. The following separate audit stamp changes audit.json and this ledger only. Installed delivery qualification is recorded separately.

## Local 6.4.6 engine-identity content correction

Baseline: ef474dc6885c11f04e1054e4cda31d2107ae4a64; target: 0a164fdc83b49d9ba9a9a9cb9261fb83f4399169. The export gate correctly rejected the earlier unchanged-content assumption below: the native-results rule interpolates ENGINE_JAR_SOURCE, so the engine build ID and cache path change the canonical kit payload. The inspected full diff from installed 6.4.5 contains only that rule's two engine identifiers plus version/hash/audit metadata. No semantic clauses or examples change. Kit schema advances to 2.16; content hash is d5099f1b7a0b82af0b23b2ec2706afec50dd23799da6ad43b12426a92598fbd4.

Disposition: kit updated for native-results engine identity/cache instructions; existing native-results acquisition and independent-native-proof assertions still own the behavior. Index version comment and three unit/MCP schema/hash pins are mechanical metadata changes. No tags are added or removed. Complete changed paths: authoring-kit/index.ts, authoring-kit/tests/authoring-kit.test.ts, cli/tests/run-mcp-server.test.mjs, crl-vscode/src/mcp-server.test.mjs, audit.json and this ledger. The earlier audit stamp is superseded by this correction; it did not pass the delivery gate. Reviewed engine/runtime behavior and bounded native evidence from 837/838 remain applicable.

## Local 6.4.6 upstream runtime adoption

Baseline: 9adb36a190620817afb2241f409fac569733cf95; target: ef474dc6885c11f04e1054e4cda31d2107ae4a64. Kit2.15 content hash remains 4be4afc2a6f18625eee21d08397a87330daf89d95c2d50df9faae09ec2a60278. No kit claims or tags added/removed. The complete delta includes the 6.4.5 final audit/test pins/docs plus the runtime files listed below. Mechanical 6.4.6 version metadata remains pending packaging qualification.

- Existing guidance sufficient: results/spawn.ts changes only default engine source/hash/cache/URL. verify-loop independent native proof and native-apply-session explicit Q/QR/state/error requirements remain correct. Exact unmodified upstream dcac972 adds asked-unknown metadata and deduplicates shared profiles. The generic shared-input reproduction now returns1question; three previous failing source-data controls return3distinctquestions with preserved outcomes. Compound false/unknown in both orders, first/nested pause and evaluated errors pass. Full six-step answer/change/clear and four-step dateTime/Coding controls pass with the unchanged installed driver. These are bounded native observations, not universal policy or clinical acceptance.
- Existing guidance sufficient: patches/cqframework/README.md, applicability-pause/README.md, cli-build.json and test/acceptance/bleph/README.md identify the unmodified upstream source and retire current-use instructions for local patches/configurable pause/QR-only extraction. Old patch files remain historical. Current session instructions require the returned Questionnaire by canonical; old Bleph QR-only evidence is explicitly unqualified for this engine. No diagnostic suppression added.
- Not author-facing: root/core/extension versions and lock; release-integration.md; audit metadata and this ledger. Later 6.4.5 MCP tests only repin the already reviewed2.15 identity; both real transports passed. New runtime delivery requires accessible exact engine bytes/default selection and installed6.4.6 Windows/Linux qualification; those are delivery gates, not a language change.
- Owning source tests: results/tests/spawn.test.ts acquisition/cache/hash checks and existing session/response/error tests. No assertions weakened. Prior kit source/native evidence is retained only where runtime checks support it. Review837 plan0findings;838 code1important accepted (obsolete QR-only recipe), final0findings. External unavailable.

Changed-path inventory since baseline: docs/release-integration.md; package.json; package-lock.json; packages/crl/package.json; packages/crl-vscode/package.json; packages/crl-vscode/src/mcp-server.test.mjs; packages/crl/src/cli/tests/run-mcp-server.test.mjs; packages/crl/src/authoring-kit/audit.json; packages/crl/src/authoring-kit/tests/coverage.md; packages/crl/src/authoring-kit/tests/maintenance-6.4.5-paths.txt; packages/crl/src/results/spawn.ts; packages/crl/test/acceptance/bleph/README.md; patches/cqframework/cli-build.json; patches/cqframework/README.md; patches/cqframework/applicability-pause/README.md.

## Local 6.4.5 record-status preview maintenance

Baseline: 72560b0b4b88cf93b875a395af22972d55e1535e (kit2.14). Target: 9adb36a190620817afb2241f409fac569733cf95. Focused kit, CRE and affected AST qualification: 713 tests across 30 files passed. Kit2.15 content 4be4afc2a6f18625eee21d08397a87330daf89d95c2d50df9faae09ec2a60278. Complete changed-path inventory: maintenance-6.4.5-paths.txt. This audit covers the complete baseline delta; installed delivery qualification is separate.

| Disposition | Changes and owning evidence | Scope and limits |
|---|---|---|
| Kit updated | verify-loop clauses and discovery aliases; conditionStatus.test.ts, "evaluates active and verified over the same CEL Condition that native execution receives" | Shared condition-status fixture and its package canonical base exercise Matching, Nonmatching and Empty through actual CEL emission, runCel and renderScenario. Explicit exists observes the authored set; it does not establish clinical completeness. Three independent retained-engine native controls agree with these activities. |
| Kit updated | conditionStatus.test.ts, status rows, same-record test, exact system/code and other-patient test, imported operand scope test | Five Condition rejection rows: missing clinical status, inactive, wrong clinical-status system, missing verification, refuted. Separate records cannot supply the two required statuses. These are evaluator controls over emitted resource objects, not five new native executions. |
| Kit updated | conditionStatus.test.ts, local/source union test, one/two-source emission comparison | Same-type unprojected local/source records are retained; mismatched resource kind refuses. One equal-value-type source representation emits and previews; two sources refuse in both lanes. No general collection union or projection support claimed. |
| Kit updated | conditionStatus.test.ts, cycles/unresolved references, locally coded narrative, ambiguous owners, unsupported operations and off-path tests | Reached failures stay errors. Owner rows cover source/local/scalar shadow; operation rows cover active during, most recent active and performed. Off-path unsupported collections do not contaminate reached supported paths. Limitations are implementation boundaries owned by the CRL lead, not language prohibitions or clinical negatives. |
| Kit updated | conditionStatus.test.ts, false-valued Observation existence and verification-status rows | Explicit exists differs from selected Boolean answer consumption. final/amended/corrected are retained; preliminary/missing are excluded. Boolean-annotated narrative filters refuse because emitter collection lowering is absent. These observations are CRE/evaluator evidence, not universal native parity. |
| Existing guidance sufficient | sourceMembership.ts terminology helper export; recordCollections.ts and run.ts implementation | Existing source-representation/library-scoping and independent native verification requirements remain. All 27 new test cases are accounted for above; both added tags map to verify-loop. No prior tag removed. Both real MCP transport suites passed after updating their schema/hash pins to kit2.15; extension MCP has36 checks. Existing 450 CRE cases pass. No new clinical example or customer fixture is introduced. |
| Existing guidance sufficient | concept-model-t1.test.ts, definedAsBooleanComposition-t1.test.ts and runInlineCel.ts | Seven presence/composition controls now resolve their unchanged CRL/CEL through a temporary project with explicit canonical base, registry and covers closure. All67 assertions still pass; no expected outcome removed or weakened. This supplies the same record emission prerequisites as production. |
| Existing guidance sufficient | emit-bundle-smoke.mjs changes Unix nonregular fixture from FIFO to /dev/null | fhir-packaging:definition-bundle-mcp still checks refusal before reading. EOF is bounded and works on the WSL mount; no product behavior changed. |
| Not author-facing | docs/release-integration.md, versions/lock, previous audit stamp and ledger finalization | Delivery/evidence metadata inspected; no new dependency, engine, public release or consumer-content migration. Prior metadata names the reviewed 6.4.4 source; source ancestry retains every local build. |
| Not author-facing | kit schema/hash pins, navigation additions, this ledger and path inventory, test tags | Retrieval and audit wiring for the bounded guidance; no duplicated behavior suite. Full canonical payload diff must contain only schema, two verify-loop clauses and their discovery metadata. |

Kit code review836 converged with zero findings; audit finalization and test-pin changes are mechanical. Source plan/code reviews833/834 converged with five important findings accepted. Local build plan835 accepts one important finding: run the installed npm preview on Linux as well as Windows; unchanged native/session evidence alone cannot qualify changed TypeScript. External review unavailable after the exhausted session retry. No Connectathon fixture or IEHP trial is part of this qualification. Broad existing engine/session proof is retained by exact asset identity; newly changed preview is qualified independently.

## Local 6.4.4 definition Bundle and native session maintenance

Baseline: 13a190955dddd169c84a9a768bd46a61f00592f4, kit2.13. Target: 72560b0b4b88cf93b875a395af22972d55e1535e; kit2.14 content ed2f2be40009500cbc7e01a2e6c6d51926e4101c96df243b021dd20659f76eaf. Source audit complete; installed qualification remains separate. Complete delta inventory: maintenance-6.4.4-paths.txt.

- Kit updated: fhir-packaging now distinguishes definitions-only emit_crl_bundle/emitCrlBundle from package_fhir. emit-bundle.test.ts owns exact real two-lane composition, embedded CQL, resource identity/source immutability, unmatched refs, physical filename collision, CQL import failure and missing-CQL refusal with no partial Bundle. Shared emit-bundle-smoke.mjs runs through both real MCP transports: no writes/patient/staticQ, bad paths/oversized input, authored syntax refusal; Unix non-regular /dev/null input refuses before read (WSL mount cannot create FIFOs). Tags fhir-packaging:definition-bundle and :definition-bundle-mcp added. No new clinical semantics or universal dependency-resolution claim.
- Kit updated: native-apply-session maps sessionResponse.test.ts typed edits (false, Coding, Quantity raw decimals, dateTime precision/offset), stale pointer, type/multiplicity/subject/canonical/version/hierarchy refusal, full versus edits-only, clear versus omission, repeated/answer-child constraints. session.test.ts owns immutable explicit input, correlation/runtime evidence, errors beside Questionnaire, bounded outputs, timeout/cancel/cleanup and failure artifacts. sessionErrors.test.ts covers actual embedded diagnostic shapes; sessionCli.test.ts covers preprocessing failure evidence, nonzero exit and preserving caller-owned directories. These are controlled unit/process boundaries, not native repeated-resource reconciliation. Tags :typed-edits and :failure-boundary added.
- Existing guidance sufficient: source-publication-identity.test.ts and changed foreignPublicationInterface/criterionEmit/membershipPublication assertions cover uncoded supporting sources beside a coded root, distinct physical CQL names, preserved publication canonicals, actual condition Library ownership and genuine code/slug collisions. Existing source-representation, library-scoping and identifier-only PlanDefinition guidance remains correct. New source tests do not define a new language form. Five native adult/minor/missing DOB and yes/no/missing answer controls pass on retained engine9870fc; no invented age question.
- Not author-facing: session CLI/SDK exports, esbuild and stableServer delivery, catalog copy, driver Java/class/source sidecars and runtime fingerprint env wiring implement the documented adapter. sessionBundle.test.mjs verifies physical runtime assets and API exports. Existing batch driver invocation remains; session mode is additive. Native helper and presentation association tests admit either grouped or direct question layouts with exact identity and independent sibling preservation. These broaden test oracles, not user-visible engine behavior. Prior audit/version/lock changes are metadata; no new dependency or engine adoption.
- Limits: latest upstream c34 emits a structurally invalid empty data-absent-reason extension on unknown condition results; adoption is held. Six candidate steps pass functionally but do not establish conformance or mixed-condition completeness. Retained-engine six-step cumulative text/Boolean answer/change/clear checks pass; installed Windows/Linux qualification is recorded separately in the6.4.4 delivery receipt; no shipped/native/client-persistence claim here.

Reviews825/826 source fix and828/829 Bundle converge natively; external coverage unavailable. Session code reviews810/818 already converged; cumulative integration preserves all6.4.3 changes. Five Bundle unit tests and actual core/extension Bundle MCP checks pass; complete kit/source and installed qualification follow. No prior kit tags removed; untagged helper/type/packaging changes are dispositioned above.

## Local6.4.3 MV question identity maintenance

Baseline a9c841c416078343b369752cc99ca66e53292e44 (kit2.13); reviewed target 13a190955dddd169c84a9a768bd46a61f00592f4. Kit content/schema remain2.13 with hash daf1df90d2aa8796f3cbc1de923e1c8e0f4f3d257c3dcd5c492a6ee2ba9caa4c.

Delta inventory: prior audit stamp, synchronized6.4.2 versions and release-retention ledger are metadata-only. Current routeCards.ts/Webview.ts changes and docs/mv-component-view.md change MV presentation only: one semantic input per Result Questionnaire card; every tree owner/path retained; equivalent wording targets share drafts; scoped variants and mixed determinations remain accessible. Existing mv-wording-patches guidance remains sufficient: proposals still target original authored field owners, never mutate CRL automatically. No language/emitter/driver/FHIR packaging change, no changed kit payload or tags removed.

Owning verification: routeCards.test.mjs adds three-owner/three-input grouping with real inherited presentation resolution, separate libraries, preserved Unknown, paired criterion paths and numbering. Existing distinct scoped wording assertion now also requires one semantic question number. routeQuestionDedup.browser.cjs verifies3questionnaire/9tree placements, edits from a secondary owner, every selected-choice marker, distinct variant proposal IDs, delayed success/failure state, value-only+Unknown visibility and stale response rejection. These are UI assertions, not clinical or native semantics claims. Native reviews823/824 accepted all5important findings and converged; external arm unavailable after exhausted attempts.24focused model/panel tests, extension compile/typecheck, new browser and existing browser regression checks pass. Actual installed6.4.3 extension renders3editable inputs for a synthetic3condition route; installed npm emitted that fixture through the retained engine. Both installed MCPs return contentMatchesAudit:true. Prior6.4.2 full-suite/native/packaging evidence retained; no full retest.

# Maintenance - coded Observation source local 6.4.2

Baseline audit: `5020abfe4c509c20ecf65e11dcaba401193b5d29`. Implementation base: `5574fc1d349e06f52b593ddb14e2cbc4e36878f3`. Target: `a9c841c416078343b369752cc99ca66e53292e44`. Kit schema2.13/hash `daf1df90d2aa8796f3cbc1de923e1c8e0f4f3d257c3dcd5c492a6ee2ba9caa4c`. Reviewed source audit complete; installed qualification follows.

Operator scope is coded Observation source admission using existing syntax. Includes the previously reviewed FHIR NPM packager from 1fefb03f2ee418edb4021aec5ff2fa2beac95875. No new indeterminate/null syntax, source clinical interpretation, upstream engine adoption or session API. Baseline-to-base changes were inspected: package/lock versions, prior audit metadata and ledger finalization only.

| Disposition | Owning assertions and shared input | Meaning and limits |
|---|---|---|
| Kit updated | `emit/tests/publicationCodedSource.test.ts`, preserve full value/lineage with local answer false/true; direct and partitioned references; shared `codedSourceExample.ts` | `source-representation:coded-value-preservation`: preserve all codings, text, version, display, source identity and actual validity without mutating the source. Optional local code controls profile/answerability. Emission assertions are not native execution. Existing source model and concept-form teaching now admit CodeableConcept. |
| Kit updated | `cre/tests/publicationCodedSource.test.ts`, negative/positive/absent, missing source, newer missing; older/newer invalid, agreeing/conflicting codings and foreign extras | `source-representation:coded-source-outcomes` and `:coded-source-selection-before-interpretation`: existing final selection and membership behavior applies to external coded inputs. Shared synthetic policy is served verbatim as example:coded-observation-source. Raw FHIR resources are injected at the CEL emission boundary to exercise CRE, not asserted as new CEL syntax. |
| Existing guidance sufficient | Same CRE test, wrong present type and unrelated subject/source code; ordinary additional recognized nonmember | Wrong types/interpretation errors remain errors; unrecognized data cannot be called negative. No special meaning for equivocal is invented. Existing three-valued guards remain unchanged. |
| Existing guidance sufficient | Existing emitter/CRE publicationQuantity tests | Shared adapter helper extraction must preserve Quantity behavior and helper identity. Both Quantity suites passed with the new source suites (38 tests total). |
| Not author-facing | Source discriminant/valueType, extracted CQL adapter factory and forwarding call sites | Implementation plumbing; no grammar, engine/driver, selection algorithm or global domain semantics change. |
| Not author-facing | Synchronized6.4.2 versions/lock, kit schema/hash pins and prior audit metadata | Local delivery identity; no public release. Audit stamp advances only after review and validation. |

Added source-representation:coded-source-local-arbitration: three CRE cases use the answer-enabled shared fixture, checking newer local positive, newer source negative, and newer local clear. Native counterpart verifies offered answer binding/population and actual full-QR change/clear extraction against retained external data. No tagged claim removed. The two new source suites' untagged cases are individually covered above. New tags use the existing source-representation family. Combined97 kit/CRE tests pass after correcting the full-library example wrapper and changelog. Native8 source-only controls and5 local/source competition and full-response extraction controls pass with unchanged engine9870fc867547f65518c5cd6e698ace77b60a9e98797ed38330c25d06cbf5cb2e. The test-only session helper required the same namespace registration already present in production ApplyDriver; no engine behavior changed. Full core5142/32skip, real MCP smoke and extension1295/3expected-fail passed before packaging integration. Packaging32 and kit82 pass; both actual MCP integration checks pass (extension35). Final wording correction was repinned and kit82/extension35 reran green. Installed qualification follows; no broad-suite restart.

Packaging integration: `fhir-packaging` rule/navigation teaches the existing CLI/MCP contract. Added tags `fhir-packaging:archive-identity` (determinism, resource identity, attachment embedding, IG/index) and `fhir-packaging:metadata-refusals` (all parameterized metadata rows). The remaining existing package tests cover dependency declarations/versioned inclusion, optional metadata, source/output boundaries, patient-resource refusal, symlinks and cleanup failures; all support that same rule. CLI and both MCP tests execute real archives. No packaging implementation semantics were changed from the converged review815 commit; only owning tags were added. Package metadata is configuration, not a CRL example requiring a second semantic fixture. Dependency tar7.5.22 and CLI registration are runtime delivery changes; lock and build files have no independent language semantics. Packaging is not full FHIR/profile/executable validation.

# Maintenance — local native evaluation fixes 6.4.1

Baseline audit: `50b7965614480b18d1cccf8de00b36badde8771a`. Implementation base: `bc847098d58b0af1e7642718fc2e9562a353bc20`. Target: `5020abfe4c509c20ecf65e11dcaba401193b5d29`. Reviewed source audit completed; metadata is stamped separately. Kit2.12/hash `3a42be05e23f55976acefbaca4e08d5bd70a9f6e9f40ec418795ff4b4d41b597`. Complete changed-path inventory: maintenance-6.4.1-paths.txt.

The full baseline-to-base delta was inspected: package/lock versions, audit metadata, coverage finalization and reverse-map wording only. Current scope adds source binding, Condition status coding, native error classification, qualified FHIRHelpers and named PlanDefinition conditions. Session API, upstream engine adoption and Linux qualification are excluded. No authored syntax, clinical interpretation or customer content migration changes.

| Disposition | Owning evidence | Meaning and limits |
|---|---|---|
| Existing guidance sufficient | `emit/tests/publicationAge.test.ts`, source-only binding rows (coded/uncoded, full/custom names) and full two-lane mixed source/answer fixture through Criterion and delegated Decision; `publicationQuantity.test.ts` uncoded source control | patient-age-projection:source-only-layer-binding and quantity's source binding assertion. Source-only computation must resolve independently of local answerability; the nested fixture creates only the actual Answer profile. These assertions establish emission, not native execution. |
| Existing guidance sufficient | `resourceEmitRegistry.test.ts` exact default verification coding; CEL and FHIR profile golden changes | produce-results:condition-verification-identity. Correct shared default system is condition-ver-status; accepted status vocabulary and customer facts are unchanged. Synthetic native active-confirmed yields one communication, refuted/inactive yield none. |
| Existing guidance sufficient | `runProducer.test.ts`, error/fatal through Parameters.part, Bundle response, contained resources, after 100 warnings, with/without Q; warning/info and clean empty controls; diagnostics fallback/bounds | produce-results:engine-errors-block-publication and case-states. Exit zero cannot erase a native error. Diagnostic storage is bounded, severity inspection is not cut off. No manifest schema or raw-patient archive added. Actual future-birth-date runOneCase returns failed and no Q/QR artifacts. |
| Kit updated | `membershipPublication.test.ts`, whole-guard rows with direct/named/foreign publications; `selectedPublication.test.ts`; `criterionEmitEndToEnd.test.ts`, self-qualified guard; `planConditionCarriers.test.ts` | branch-guards and criterion now describe named CQL definitions referenced by text/cql-identifier. Existing complete-expression error/null boundaries and legacy action-unless behavior are preserved. Tests follow the actual bound CQL owner rather than merely matching a name. The action-unless test is a compatibility control, not a general language requirement. |
| Existing guidance sufficient | `guardDefines.test.ts`, `guardDefineBothLanes.test.ts`, foreign criterion/layer tests; `planExpressionInvariant.test.ts` same-name/wrong-owner, explicit reference, inline-language refusals and StructureDefinition control | Compiler-generated names/collision checks and owner-bound identifier backstop; not full FHIR validation or proof that CQL translates/evaluates. CQL/PlanDefinition goldens change only helper includes and generated condition definitions/references. |
| Not author-facing | `emitCQL.ts` and both shared catalogs use standard qualified FHIRHelpers; ApplyDriver registers the standard namespace and Java17 class is rebuilt against the unchanged engine | Local native setup is automatic. No policy-local FHIRHelpers resource, new engine, session argument or session output behavior. Unit include/version assertions and source/class hash gate support delivery. Separate engine consumers own their engine configuration. |
| Kit updated | docs/decision-shapes.md, canonical kit rule/summary/clause and live coverage row | Removed stale inline-expression description; preserved strong-Kleene branch semantics, dependency inputs, authored decision structure and existing legacy action compatibility. All three delivery hash/schema pins updated. Reference CRL/CEL examples remain unchanged. |
| Existing guidance sufficient | `crl-vscode/src/mvWorkspaceFixture.test.mjs` branch-guards:l34194-shared-checks and mv-case-authoring:l34194-example; regenerated example CQL/FHIR and native outputs | Authored CRL/CEL/source/provenance/config remain unchanged. Guard assertions now follow the bound named CQL body; the source/result fingerprint was advanced after all16 native MV dispositions passed. Existing46 CRE controls and14 pauses retain their assertions. No new clinical interpretation. |
| Not author-facing | Version/lock consistency, new test helper, remaining fixture/golden changes, audit inventory/stamp | Local packaging/test mechanics. No timing improvement, general clinical conformance, upstream pause semantics or Linux qualification claim. |

Added owning tags: patient-age-projection:source-only-layer-binding and produce-results:condition-verification-identity; existing produce-results:engine-errors-block-publication expanded. The new untagged uncoded Quantity control supports the existing source-representation:quantity-value-validity claim. No owning tagged claim removed. Changed untagged guard carrier, name collision, wrong-owner and include assertions are dispositioned above. Historical evidence remains historical; source native verification is separate from installed-artifact verification.

Verification: source combined native six-case peer fixture plus missing/future birth-date and three Condition controls passed with engine SHA9870fc867547f65518c5cd6e698ace77b60a9e98797ed38330c25d06cbf5cb2e; future error also passed actual runOneCase. Core5123 passed/32 skipped and actual run-mcp-server.test passed. Full extension1293 passed/2 failed/3 expected failures; both failures were stale Bleph generated artifacts and inline-expression assumptions. After normal regeneration and all16 native MV dispositions passed, the owning8 tests passed. Builds/types and native branch/action compatibility controls passed. Code817 native converged0critical/0important/0nit; generated-example follow-up also converged0/0/0. All32 regenerated Q/QR files preserve question content, structure and answers; only their identity bindings changed. Installed VSIX/npm gates remain pending. Reviews816 plan: native three-fix0critical/1important/1nit, both accepted; emitter inclusion0critical/0important/1nit accepted. External unavailable; no external convergence claim. No public release.

# Maintenance — shared question wording edits

Baseline audit: `1e16e14f14aef1c95b3fb70ba62070e15b56ff61`. Target: `50b7965614480b18d1cccf8de00b36badde8771a`. Reviewed implementation commits bec2b895, dd99d72a and1296b3d0 are included. Audit metadata is stamped separately. Kit2.11/hash `db69bde7a50a776fa7fce6d9b2946dffea2ad0722521e5c6c8ead31fff55c657`. No release or installed acceptance claim. Complete inventory: maintenance-shared-wording-paths.txt.

| Disposition | Owning observations | Guidance and limits |
|---|---|---|
| Kit updated | editing/presentationEdit.test.ts: targeted literal edits preserve comments, BOM, CRLF, Unicode, unmodified AST; exact inverse for additions/removals; scoped field-owner impact; exposed inherited-description refusal; invalid literals/encoding, no-op and stale baseline refusal. Full parameterized LF/CRLF rows retained. | shared-wording-editing; existing Boolean Complaint/default/scoped fixture, no second invented teaching fixture. Source evidence only. |
| Kit updated | editing/presentationFile.test.ts: explicit owner/package/realpath refusal, candidate validation and discovery/config/content staleness, bounded writes/cleanup, lossless UTF-8, exact receipt reversal; mcp/presentationEditing.test.ts: real transport schema, preview/apply/revert and unsupported intent refusal. | Saved-file boundary and optimistic one-file protection, not a cross-process transaction or authorization credential. No locks/journals/migration. |
| Kit updated | presentationEditor.test.mjs and presentationEditorHost.test.mjs: per-field dirty intent and owner conflict, stale response/ack handling, early initialization guards, immutable successive diffs, nested project exclusion, local dependency inclusion, editor-apply refusal. | Human editor and normal undo contract; these are model/script/host-adapter tests. Actual VSCode1.138.0 development host also verified preview/diff, unsaved apply, normal undo, stale refusal/draft retention and untouched-field refresh; packaged-host acceptance remains separate. |
| Existing guidance sufficient | MV presentationProposal.ts now delegates to core; routeCards.test.mjs19 existing assertions preserve proposal-only sidecar behavior, owners, source immutability and completion gates. | mv-wording-patches still controls owner application and explicit disposition. No automatic proposal acceptance or review status update. |
| Kit updated | native-acceptance/intake.cjs --presentation-only: planner-edited three-input fixture through emitted CQL/FHIR and five native stages; exact group profile, contained answer definition, QR linkId/definition; empty/populated/presence/change/clear outcomes, sibling preservation and historical answers retained. Emitted description checked as valueMarkdown. | concept-presentation group/answer association. Source native verification only; no arbitrary hierarchy, native description rendering, customer policy or client persistence claim. |
| Kit updated | presentation-check.test.cjs: positive exact association; missing/wrong/swapped group negatives; duplicate answer labels cannot hide altered sibling. Same assertion rejects corrupt copies of real native output. | Association and preservation checks use identity, not wording. These controls validate the oracle; native run supplies execution evidence separately. |
| Existing guidance sufficient | fhir-emitter/tests/presentationEmit.test.ts adds source-valid shared presentation edit whose co-occurrence fails emission. | concept-presentation compatible shared-profile wording requirement; preview does not claim full emit acceptance. |
| Not author-facing | language-services exports, MCP registration/tool-count pins, command contribution/activation, immutable URI bookkeeping, nonce CSP/text insertion and strict messages. | Adapter delivery/security mechanics support the mapped workflow, not additional language features. No grammar/dependency/native engine change. |
| Not author-facing | Prior c3ff590b audit metadata/ledger update and current hash/schema pins. | Inspected metadata-only prior stamp. Source target and separate audit metadata are recorded above; installed delivery remains independent. |

Tag delta: added shared-wording-editing:preservation/:mcp/:editor and concept-presentation:native-association/:sibling-answer-preservation. Existing tagged behavior remains; other new tests are mapped individually by behavior above. No owning claim removed. The process-test timing allowance and synchronized6.4.0 package metadata are not author-facing; production cleanup behavior is unchanged. Reference CRL/CEL artifacts and their required configuration remain unchanged. New search term preview_presentation_edit resolves the complete shared-wording-editing entry and its prerequisites.

Evidence so far:17 planner +17 filesystem +1 MCP tests;19 MV tests;8 editor tests after fresh core/extension build/typecheck;2 native oracle controls; five final native stages with Unicode wording and emitted-description checks passed. Kit153 and core MCP smoke passed. Full core5102 passed/32 skipped initially with three failures; corrected changelog153 recheck and owned-process10 recheck pass. Full extension1295 passed/3 expected fail after fresh build. Native code804 converged0/0/0; plan803 accepted1 important sibling identity correction; human plan/code801/802 converged. Test-only Windows timeout allowance5000->15000/outer25000->35000 preserves every owned-process cleanup assertion; review805 converged0/0/0. Source native and actual development-host evidence are distinct from final installed acceptance. External reviewer unavailable; no external convergence claimed. Primary scratch keeps execution receipts. This completes the bounded source audit at the literal target above. Subsequent local6.4.0 qualification:5105core/32skip,1295extension/3expectedfail and actual MCP smoke passed. Both installed MCPs match the audited JSON/Markdown export; six actual installed-editor checks and installed/staged archive equality pass. Later audit-scope wording and package versions are metadata-only, inspected separately. Native five-stage evidence remains source execution, not an installed native rerun. No public release or customer migration.

## Maintenance - local build 6.3.2

Baseline audit: `3bf25ef2420f7d52d39161292973333860827f26`. Target: `1e16e14f14aef1c95b3fb70ba62070e15b56ff61`. Audit metadata is committed separately. Kit schema 2.10, content hash `5fb897620d481340a5466cf182d6b7b9c6b5fa8eb1da99f784d27a49f424a940`. Complete changed-path inventory: [maintenance-6.3.2-paths.txt](maintenance-6.3.2-paths.txt). This local delivery has a completed, bounded content audit; public publication is independent of audit consistency. No customer content or historical flag migration.

Intent: the operator requires coherent versions/audit metadata in local builds and a new patch version for installation. The title implementation follows the accepted short Title / separate Description contract. The audit does not certify medical fidelity or new native language behavior. The intervening 6.3.0 audit/ledger finalization and package/lock version changes were read and are metadata-only; no dependencies, native engine/driver, compiler, grammar, fixtures or reference artifact source changed in this interval.

| Disposition | Changed paths and owning assertions | Teaching and evidence limits |
|---|---|---|
| Kit updated | `flags/flagVocab.ts`, `flags/mvFlag.ts`, `flags/tests/buildFlagDraft.test.ts`: `title and legacy gist produce identical persisted records and retry identities` compares preferred, legacy and whitespace-normalized dual aliases against the same fixed ID/time. It asserts schema1 gist/description, extraction/open and absence of persisted title. `invalid title aliases fail without throwing` covers title42, gistnull, numeric second alias, conflicting aliases, blank title, neither alias, nested fields.title. | `review-flags:title-description`; preferred title is input vocabulary only. Existing storage and description retry exclusion remain. Direct SDK validation returns structured invalid-value; MCP schema separately rejects nonstring title/gist in both entry-point tests; neither alias gives a normal domain refusal envelope with success:false/reason:invalid-value, not protocol isError. |
| Kit updated | `mcp/server.ts` schema, description, handler forwarding; core `cli/tests/run-mcp-server.test.mjs` and bundled `crl-vscode/src/mcp-server.test.mjs`, both `title creation survives persisted reload, legacy retry, and conflict rejection`. Synthetic concept C/Observation/code c, explicit CRL path under src/crl, sibling src/cel; rentalTitle/rentalDescription fixtures. Actual MCP creates disk record; legacy retry with changed detail returns same record and bytes; alias conflict refuses and preserves bytes. | Three owning executions share `review-flags:title-description`. Titles and descriptions are synthetic explanatory samples, not clinical source assertions. Core/bundled protocol observations are separate from installed-artifact delivery. |
| Kit updated | `correspondenceCockpit.ts`, `flagDrawerHtml.ts`, `flagDrawerHtml.test.mjs`: `flag form names the two inputs Title and Description` asserts label and aria-label; bundled MCP test executes the source-extracted host view-model function in a VM with synthetic helper stubs and the action renderer on persisted record, asserting header and separate Description. | User-facing Title labels, required/single-line/forbidden-character messages, explanatory placeholder; existing internal summary/stub message fields retained. Renderer tests alone do not prove installed UI. Dedicated installed-window check is required in delivery evidence. |
| Kit updated | `authoring-kit/index.ts`: rule summary/write clause and three existing store examples prefer title, retain gist compatibility, describe matching aliases and unchanged persisted schema. `authoring-kit.test.ts` version/hash pins and supported example argument keys; both MCP version/hash pins. | Schema2.10 already identifies this content; no additional content bump for audit-only correction. Full payload delta must contain only schema, review-flags text/derived index and three examples; all19 reference artifacts remain unchanged. Existing kit search/prerequisite/example gates still apply. |
| Existing guidance sufficient | Existing `review-flags:description` tests retain top-level plain text, outer trim/blank omission, arbitrary internal text, nested/nontext refusal, and byte-preserving retry assertions. `review-flags` teaches Answer/Ignore; the description-storage API assertions remain applicable. | This audit changes no Description behavior, flag ID, anchor, ownership/status transition, native runtime or root canonical behavior. Prior 6.3.0 proof remains bounded to its exact recorded scenarios. |
| Not author-facing | Package/lock files move root/core/extension together to6.3.2; audit.json and ledger/inventory supply explicit provenance. Test tags are aligned immediately above owning declarations. | No dependency or export-name addition. Public CreateFlagInput now has optional title/gist properties; downstream code that reads gist as always-present must narrow it. Existing gist-only callers remain valid. The VM test uses already-present TypeScript/esbuild development dependencies. Content identity and package version are distinct; metadata does not hash itself. |
| Outside content commit, inspected | Existing edits in `.claude/skills/crl-release/SKILL.md`, `AGENTS.md`, `mail-context.md`: normal installed-Code test-host rule, mail listener instructions and removal of an old mail hold. | Preserved byte-for-byte. These do not alter shipped code or kit claims; the installed-host procedure follows the current operator rule. |

Production caller audit: MCP `runCreateFlag` and cockpit create dry/final calls mutate or validate intended writes; cockpit edit calls `validateFlagFields` and retains the existing gist adapter. Both cockpit summary paths already type-check and trim string payloads, so the reviewer claim of a newly prevented host `.trim()` throw was not supported. `validateAndBuildMvFlagDraft` delegates to `validateFlagFields`; direct SDK exports remain public. Optional title/gist properties support legacy and preferred callers, while shared runtime validation requires at least one nonblank title and allows agreeing dual aliases. MCP advertises both aliases as optional individually and states their joint runtime requirement in descriptions; no static JSON-schema one-of guarantee is claimed. The pure `flagVocab.test.ts` suite was not extended; new SDK cases execute its validator via buildFlagDraft.

The new fields.title rejection is deliberate at all four write/draft validation callers; no read-time store revalidation is introduced, and unknown historical fields remain preserved by edit merging. CRL Assist editorAgentPrompt summary and cockpitAgentBridge concern describe their distinct existing internal agent/issue adapter, not create_flag MCP input; existing guidance is sufficient for those unchanged tool contracts.6.3.1 was an uncommitted local worktree build, not a Git release revision. Its historical receipt remains preserved with a superseded marker;6.3.2 provides the first committed reviewed identity for this title implementation.

Tag delta: one new claim ID `review-flags:title-description`, applied to SDK equality/invalid rows, core MCP, bundled MCP and drawer label assertion; no removed claim IDs. Changed version/hash/example-key tests are delivery consistency assertions covered above. No changed test declaration or parameterized row is left unclassified. Supporting baseline/current tag inventories and full payload diff are in local verification evidence. No unresolved gap in this bounded audit; broader language/native proof limits remain unchanged.

Verification: current6.3.2 full core5067 passed/32 skipped, extension1287 passed/3 expected failures; actual run-mcp-server.test passed and both typechecks/builds passed. Full kit payload diff is exactly schema, review-flags rule/write clause and three examples; all19 reference artifacts unchanged. Kit source is byte-equal to the reviewed6.3.1 snapshot. Stale export was observed refusing before any output. Reviews796/797 contain both arms and every disposition; native final follow-up converged0/0/0, external findings assessed without claiming a second external convergence. Initial environment/encoding setup failures were corrected before the complete passing run. The source audit is complete; after stamping, installed delivery remains a separate required gate, recorded with archive hashes and MCP/UI identities in `tmp/local-audit-6.3.2/delivery-receipt.json`. No public publication or broad clinical/native certification is asserted.

## Maintenance - release 6.3.0

Baseline: `510c931f2323c89f9822592e01668112dd6ff795`. Target: `3bf25ef2420f7d52d39161292973333860827f26`. Audit metadata is committed separately. Kit schema2.9, content hash `46d007bb22697b3ae67ebff58ed74157b9e48b785a95c7ab17c7151c314af826`. Complete changed-path inventory: [maintenance-6.3.0-paths.txt](maintenance-6.3.0-paths.txt). The earlier pending2.6–2.8 records below retain intermediate evidence; this section consolidates the release interval.

All paths in the inventory were reviewed against the saved audit, including old/new root goldens, untracked shared fixtures/helpers, CLI/MCP guidance, tests and UI. The intervening6.0 release bump/lock and prior audit metadata add no language behavior. No dependency addition or native engine/driver change. Goldens are expectations, not semantic authority. Operator requirements and CRL north star govern.

| Disposition | Changed behavior and owning evidence | Teaching / limits |
|---|---|---|
| Kit updated | `emit/tests/publicationHasValue.test.ts`, `publicationProgram.test.ts`, `validator/tests/publication.test.ts`, shared `intakeExample.ts`: selected local text/string/dateTime answers, missing/false presence, typed CEL/FHIR/CRE/CQL, invalid-type and temporal controls, dependencies and profiles. `publicationHasValue` helper has production callers in publication preparation, CQL and CRE. | `text-answers`, type/reference rules, `intake-reference` CRL/CEL and temporal variants. Source typechecks/emit/CRE evidence separate from native sessions. Presentation choice and RecordSet expansion remain outside scope. |
| Kit updated | `fhir-emitter/tests/decision.test.ts` (`emit-output-root:policy-canonical`), `closureOrchestrator.test.ts`, all renamed root-golden fixtures: root name cannot change policy id/url/path, support resources stay distinct, multiple unreferenced roots error. | `emit-output-root`, `chaining-necessity`, reference artifacts: independently invoked roots need separate policy packages. Native generated Questionnaire has policy identity; saved MV per-case review copies remain distinct. Golden replacements do not certify clinical meaning. |
| Kit updated | `tests/emit-writers.test.ts`, `cli/tests/run-emitter.test.ts`, `results/tests/{orphans,produceCleanup,suiteProduction}.test.ts`: complete generated-tree replacement after preflight, arbitrary output siblings removed, source siblings retained, malformed/collision inputs preserve prior output, empty output replacement, filesystem failures reported. Existing retry assertions retain verified successful cases. | `emitted-trees-are-ours`, `emit-output-root`, produce-results/verifyLoop, MCP and user/tool guides. No custom-file preservation, transaction/rollback promise or pruning opt-out. Git handles history. Platform-conditional link checks retain their limits. |
| Kit updated | `flagWorkflowHost.test.mjs`, `flagActionDrawerHtml.test.mjs`, `cockpitWebviewScript.test.mjs`: KE Answer creates a distinct open validation answer and resolves the original extraction question; Ignore resolves extraction without an MV copy; Reopen retained, fields/content preserved, stale intent and write failures refused, delegated buttons route correctly. | `review-flags`: Answer/Ignore workflow, original KE ownership remains and the answer is independently MV-owned. Tests exercise host/storage and drawer wiring; actual installed rendering is a separate release gate. No human review completion implied. |
| Existing guidance sufficient | `policyLaunchTarget.test.mjs` and host launch call: mixed MV/regression/unclassified policy resolves only src/cel/mv, including active-editor bypass. | Existing `mv-vs-regression`/MV suite guidance already assigns human review to MV paths. UI picker text and editor selection are launch behavior, not CRL semantics. Resolver tests do not prove rendered-client behavior. |
| Kit updated | `flags/tests/buildFlagDraft.test.ts` and real core/bundled `run-mcp-server.test.mjs`/`mcp-server.test.mjs` (`review-flags:description`): trim/blank omission, internal text preserved, SDK nontext and MCP schema rejection, fields.description refusal, actual top-level disk persistence, retry returns original detail/id, legacy and explicit keys unchanged. Both UI dry/final builds pass Description. | `review-flags`, flag example and retrieval aliases: short gist/title, top-level detail, optional issue link. Description is excluded from creation-time retry identity; retries do not update existing records. No MCP edit API or migration. Existing free-text/store inputs remain uncapped. |
| Not author-facing | Grammar-generated type aliases, internal publication helpers, manifest cleanup traversal, version/lock updates, test source-shape pins, package hash/schema delivery pins and current inventory/ledger metadata. | Supporting implementation of mapped claims, not independent authoring concepts. No new native runtime dependencies. |

Release-review follow-ups: generated-output boundaries permit linked ancestors but reject a linked deletion boundary (`emit-writers.test.ts`, `emitted-trees-are-ours:linked-root`, red then green). `run-emitter.test.ts` (`emit-output-root:ambiguous-preflight`) proves ambiguous roots preserve both prior lanes. Two legacy guard test fixtures now select the exact policy ID and provide one synthetic common root; all prior exclusion/define assertions remain. Existing guidance sufficient: these preserve documented root/guard semantics rather than adding language. Native harness adds an unrecognized CodeableConcept control to verify Interpret-to-HasValue error propagation with zero activities; do not infer native success until its run completes.

Final fixture integration: completion oracle adds `text` for value/parameter types; maintained Bleph definitions were regenerated with the exact policy entry-point ID. Its other25definitions and all8CQL libraries are unchanged. Historical source-bound5.4.2 MV Q/QR remain labeled with their actual producing version; this is not a new clinical or native evidence claim.

Public writer caller audit: `writeFhirResources` is used by its writer tests and namedAnswerClosure with successful envelopes; direct SDK callers must pass an admitted successful result and handle preflight throws. `writeEmitResult` is called by `publishCelSuite` after error-diagnostic refusal; warning-only CEL remains writable. `planFhirWrites` is used by the direct FHIR writer and `writeTwoLane`; the latter independently rejects both-lane hard errors/collisions then explicitly admits warning deliverables. The actual CLI warning fixture verifies write-then-exit2. Per-library `emitDecisionPlanDefinitionsForLibrary` requires a library-local single root; closure members and foreign references should use `emitFhirDefFromPath` for package-wide entry-point resolution. No external caller inventory or automatic migration is asserted.

Tag delta: new `text-answers:selected-presence`, `text-answers:datetime`, `emit-output-root:policy-canonical`, `emitted-trees-are-ours:crl-replacement`, `review-flags:description`; changed results cleanup assertions remain under their existing results tags. No known owning assertion lost. New untagged temporal/negative/collision/root/flag/UI cases are mapped by behavior in the rows above; metadata/source-only pins are not separate claims. Baseline/current tag listings and full patch retained in release evidence.

Review: native CRL audit found4important issues (stale replacement docs, independent-root teaching, reversed sibling evidence, missing consolidated ledger); all accepted. Description plan native0/0/0 and external0critical/9important/3nit:9accepted3refined, preserving retry identity and centralized validation. Prior semantic reviews782–788 and UI789–790 retain their original scope. Final release code review and execution status are recorded by release verification; this ledger does not infer installed-artifact success from working-tree tests.

Native evidence inherited for semantics:15-stage text/coded presence session and6-stage dateTime/canonical session, using emitted definitions and complete returned QRs for answer/change/clear. Prior extracted6.2.1 initial2-case emission is only population evidence. Pending6.3 installed-artifact checks must independently bind tested bytes and current kit. No clinical-policy certification, rendered-client date precision guarantee or full policy coverage claim.

## Pending maintenance - policy entry-point identity and complete output replacement

Baseline audited revision: 510c931f2323c89f9822592e01668112dd6ff795; current HEAD9a2dcd6b1664a23fa161b6561d9efdb56b5449a3 plus reviewed pending text/dateTime work. Target is uncommitted, kit2.8; prior audit stamp remains unchanged. This is a bounded follow-on to the pending2.6/2.7 maintenance below, not a new completed audit.

Operator-confirmed changes: exact policy-ID entry-point PlanDefinition/native Questionnaire URLs; supporting definitions remain distinct; multiple roots error. All normal emits replace their full generated directories after preflight, with no custom-file/type preservation. Explicit failed-case retry retains verified successful cases. Saved MV review copies are separate case-specific artifacts, not deployment entry points.

Kit updated: emit-output-root and emitted-trees-are-ours; produce-results/verifyLoop wording reconciled. Owning tests: fhir-emitter/tests/decision.test.ts tag emit-output-root:policy-canonical (three root names, fixed URL/id/path); closureOrchestrator existing cross-library/supporting-reference tests; emit-writers.test.ts tag emitted-trees-are-ours:crl-replacement and CEL collision/preflight cases; results/tests/produceCleanup.test.ts existing results-prune/results-retain/results-removal-failure tags now assert full replacement, refusal of obsolete opt-out, and visible failure. results/suiteProduction and retry tests cover normal replacement, uncertainty and retained success. Identity-only golden updates change root filenames/id/url; supporting resources and clinical action content unchanged. Complete scoped file list and diff: tmp/787-canonical-changed.json and tmp/787-canonical-diff.patch. New helper and CLI/MCP guidance are direct dependencies of those claims. No clinical policy changes.

Native evidence: six intake $apply/QR edit stages in tmp/787-canonical-native/verification.json assert exact policy entry-point URLs and matching native QR references, alongside prior dateTime behavior. Normal saved MV copies retain their separate per-case URLs. Review787 plan accepted/refined replacement sequencing; review788 code found caller gate mismatch and CEL collision preflight, both corrected with regression cases. Final validation recorded in discussion788 when complete. These pending changes do not update any installed kit.

## Maintenance - standard dateTime intake (#322)

Baseline audit510c931f2323c89f9822592e01668112dd6ff795; pending worktree delta from source9a2dcd6b1664a23fa161b6561d9efdb56b5449a3 and preserved text-intake snapshot. Audit stamp remains unchanged. Changed-file delta: authoring kit index/intakeExample/navigation, publicationProgram/publicationHasValue, useSiteTypeValidator, CQL emit/selection/producer, CEL validator/emitter, publicationHasValue tests, native intake harness and typed-intake/north-star docs. Standard dateTime expands the selected-value and presence contract; engine, grammar and profile emission use their existing dateTime handling. Custom date-only profile/engine edits were removed before delivery.

Kit updated: text-answers rule, dateTime example, type allowlist note and navigation. Owning tag `text-answers:datetime` asserts CRL validation, profile value type, CEL validation/emission, CRE and CQL for year/month/day and zoned timestamp values. Invalid date/time rows assert rejection before emission. Primitive absence and metadata are tested separately. Native intake dateTime rows exercise actual generated Q/QR and full response edits with retained historical answers, including an earlier answer value with newer assertion validity and a clear. No native sub-millisecond/leap-second precision claim.

Renderer boundary: actual emitted Q was mounted with the shipped LForms43.1.0 renderer. Its dateTime control normalizes populated date-only answers to local midnight and exports a UTC timestamp. This is an explicit client limitation, not precision preservation. There is no added renderer write-back workflow or date conversion workaround. Plan785/code786 carry review and exact local evidence. No removed owning tags; existing text/presence, conditional visibility and coded-domain guidance remains applicable. Internal helper names and temporal-only harness mode are not author-facing language changes. Version/package hash updates are metadata only. Completed evidence: affected language78 and final kit151 checks passed; native6/6 temporal cases; actual extracted local6.2.0 VSIX MCP kit/validation and native2/2 cases passed. Runtime bytes verified against the archive, kit2.7/hash819c89994d6433b29fc849c05e288fcc6e3760ed98b87d26cce8133f49ab42d2. No full-suite, installed-host or public-release claim.

## Maintenance - typed intake answers (#322)

Baseline audit510c931f2323c89f9822592e01668112dd6ff795; source baseline9a2dcd6b1664a23fa161b6561d9efdb56b5449a3. The intervening tracked delta is version/lock/release metadata plus the prior audit/ledger: no additional language behavior to teach. Current content advances to2.6; the audit stamp remains at the last reviewed commit until content review and commit are complete.

Changed behavior: author `text` alias normalizes to FHIR string; selected local string answers validate/emit; explicit has-value production over selected Boolean/string/domain-coded records is total for missing values, preserves false as answered, propagates errors and gathers only real question dependencies. Kit rule text-answers, value-type guidance, paired shared intake fixtures, prerequisites and search aliases teach that bounded contract. Presentation controls and RecordSet additions remain issue322.

| Owning tag | Test/source | Verified assertion | Claim |
|---|---|---|---|
| `text-answers:selected-presence` | `emit/tests/publicationHasValue.test.ts`; shared `authoring-kit/intakeExample.ts` | Actual CRL/CQL/FHIR/CEL plus CRE, three question profiles and dependencies, exactly one review for empty and answered inputs. Other tests cover invalid values, false, coded Unknown/N/A, imports and newer valueless input. | rule:text-answers; intake-reference CRL/CEL |

Native evidence: `scripts/native-acceptance/intake.cjs`,15 stages passed in tmp/322-native-intake-verified. Empty/populated/presence/change/clear, category switch and return (historical answers retained), conditional Boolean false, recognized coded Unknown/N/A, raw empty/extension-only/wrong-type and malformed QR empty controls. Full returned QR plus generated extraction bindings, fixed initial data retaining old text, newer explicit response time. No positive emitted resources are patched; malformed raw-FHIR controls are explicitly negative. The pinned parser normalizes raw empty strings before CQL; malformed empty QR fails. Native inputs must be valid FHIR. No rendered-client, request-isolation, persistence or untouched timestamp-preservation claim; engine wording limitations unchanged.

Reviews782?784: plan accepted2 important findings (type boundary, exact clear contract); code accepted3/refined1 (pipeline refusal, measured parser boundary, native conditional/coded coverage, consumer identity), follow-up0/0/0. Native CRL lens only; external unavailable. Complete core sweep5022 passed/32 skipped/9 failures; all9 corrected and covered by successful final affected reruns169+33+24. Rebuilt extension consumer/catalog/completion36 passed; actual core MCP passed, builds/typechecks passed. Full sweep is not represented as a single green invocation. New artifact count19, overview34k bound. Final kit2.6 hash7ea14c91065981ce7ec539bd0e3a3975c43358dd55117741c3905d91c08cb265. Generated grammar/type tables derive from grammar. Unrelated operator changes remain outside this audit.


# Kit evidence ledger

## Maintenance - release test integration

Baseline: `6e861e1a77cfa6c4cf8f0a6495ccfd1171bf0722`; reviewed target: `510c931f2323c89f9822592e01668112dd6ff795` (finalized by the separate metadata stamp).
Kit schema2.5 and hash90ea3fe4dc8f1a0e0234f42a4150be82f9b47e7a202a01bdf9f9715395388b96 are unchanged.
Complete delta inspected: prior audit metadata, `crl-vscode/src/cockpitWebviewScript.test.mjs`, `flagPlacement.ts` (comments only), `mvWorkspaceFixture.test.mjs`, this ledger and maintenance inventory.
**Existing guidance sufficient:** removed one redundant source-regex rollup check and one obsolete stored-name regex. `flagPlacement.test.mjs` already asserts resolved rename/replacement identities and folded/expanded rollups; actual host coverage remains. Corrected matching comments reflect that same behavior. No runtime code changes.
**Existing guidance sufficient:** example test now checks active human review state is untracked, allowing local reviewer use without packaging their verdicts. The tracked historical sample/demo flag assertions remain. This is repository-content evidence, not human approval or new clinical evidence.
**Not author-facing:** prior audit and inventory edits are metadata. No owning tags or kit content changed. Review779 converged0/0/0 native-only. Core5009 passed32 skipped plus realMCP; corrected complete extension1279 passed3 expected-fail. Earlier environmental and obsolete-assertion failures are retained in release logs, not counted as passing runs.

## Maintenance - public MCP guidance and delivery pins

Baseline: `d9a4115593064d2cd5e406a8f6199c3ebca93398` (reviewed kit2.5 content). Reviewed target: `6e861e1a77cfa6c4cf8f0a6495ccfd1171bf0722`; finalized in the separate metadata stamp.
Kit remains schema2.5/hash90ea3fe4dc8f1a0e0234f42a4150be82f9b47e7a202a01bdf9f9715395388b96.
All subsequent paths inspected: the prior audit/ledger stamp is metadata-only; the maintenance inventory rename reflects the selected6.0.0 release number.
`mcp/server.ts` generate_provenance description now matches verify-loop's actual reached-pause evidence rule. Existing guidance is sufficient; this corrects a stale delivery copy, not runtime semantics. The core tools/list contract rejects both stale blanket no-action exclusions and requires actual evaluated-unknown evidence. Its new assertion failed against the old bundle and the complete MCP integration test now passes against the corrected one.
Core and extension MCP content-hash pins now name the already reviewed2.5 content; these are delivery assertions, not new teaching or semantic claims. No owning tags changed. Review778 accepted all three release/guidance findings and converged0/0/0 (native-only; external unavailable). Final installed-artifact acceptance is recorded by the release process, not asserted by this metadata audit.

## Maintenance - native reliability, pause correspondence and stable concept flags

Baseline: `85e11736c904729710a0839befdda0f0fdf12b3c`.
Reviewed target: `d9a4115593064d2cd5e406a8f6199c3ebca93398`; finalized in this separate metadata stamp.
Kit schema: `2.5`; content hash: `90ea3fe4dc8f1a0e0234f42a4150be82f9b47e7a202a01bdf9f9715395388b96`.
Complete changed-path inventory: [maintenance-6.0.0-paths.txt](maintenance-6.0.0-paths.txt).
The intervening 82443d8b audit/ledger delta was inspected and is metadata-only.
Five owning tags were added; none removed. Unchanged tags retain their owning assertions.
The changed kit identity pin, version assertion and retrieval aliases are delivery evidence, not new language semantics.
All changed runtime tests, helper/packaging dependencies, metadata documentation, host placement tests and CLI/MCP surfaces are dispositioned below. No grammar, reference-example inputs or dependency versions changed in this audit interval. The earlier L34194 example audit remains separately bounded below.

### Pause correspondence and stable concept flags

| Changed implementation / owning assertion | Disposition and bounds |
| --- | --- |
| `provenance/runPath.ts`, `generate.ts`, `correspondenceCheck.ts`; `tests/pause-correspondence.test.ts`, `@kit provenance-pause-paths` | **Kit updated**, verify-loop. Actual authored Record Boolean cases exercise root/shared-decision pause, wrong expectation, independent action+pause and multiple frontiers; generated clusters round trip through actual FINAL correspondence without waived errors. Corrupted lighting still yields bleed/miss; missing rows, unfrozen/colliding cases, discarded unknowns, invalidation and unresolved entered decisions refuse. Settled compound guards do not create pauses. This proves CRE-to-cockpit correspondence, not full source attribution, native equivalence or clinical review. Selected-publication cross-library delegation remains an explicit runtime error; its negative control must not be promoted to pause support. |
| `tests/cross-lib-chain.test.ts` unresolved-target expectation | **Existing guidance sufficient**: still unchecked and blocked; reason is now precise `unresolved-decision` instead of generic `no-produced-action`. Existing completed-path IDs and delegation behavior retained by broader provenance tests. |
| `meta/conceptIdentity.ts`, `flags/buildFlagDraft.ts`, `mvFlagAnchor.ts`, `mvFlag.ts`; flag tests, `@kit durable-concept-flags`; `provenance/crlConceptLayer.ts` and its tests | **Kit updated**, review-flags and metadata-model/registry. Creation captures authored ID, rejects empty/repeated/same-source duplicate IDs; inventory carries ID/invalid metadata through the complete concept layer, including unrendered concepts. Unique ID resolves current concept after rename/move without rewriting anchor/history. Missing/ambiguous ID does not bind old-name replacement. Legacy ID-less matching still uses unique library/name and does not depend on unrelated malformed IDs. Generated dedup stable through rename, different for replacement ID; explicit keys unchanged. General split/merge migration and automatic identity backfill are not implemented. |
| `crl-vscode/{flagPlacement,correspondenceCockpit}.ts`; `flagPlacement.test.mjs`, `flagWorkflowHost.test.mjs` | **Kit updated**, review-flags placement claim. Actual host ID projection/resolve callback drives badges and drawer gids. Direct multi-occurrence and folded Criterion rollups use resolved current identity; flag status/category/history preserved. Full-index duplicate ID is rejected even if duplicate is unrendered. |
| `authoring-kit/navigation.ts`, content hash pin | **Kit updated** retrieval for renamed concept / stable ID / flag placement / orphaned flag. No syntax or emitted clinical semantics changed. |

Two owning tags added; no tags removed. Plan review776 accepted two important findings, no critical/nit. Code review777 accepted two important findings: host error visibility/recovery and exact-tag identity parsing. Both have owning regression assertions. Actual pinned native engine produced named unanswered A/B with no actions at the two pauses and exact MET with true A+B at completion. Actual renderer/browser confirmed renamed-ID KE/MV placement and independent yellow/green status colors. Native complete-QR submission/clear also passed (A true/B unknown -> B true/MET -> B cleared/no action), using a timeline strictly after the day-precision source fact. Core and bundled extension MCP entry points return the exact updated kit hash and capture/deduplicate stable IDs across rename while preserving the original stored anchor, including an unrelated @id-source tag. This does not claim native support for the cross-library negative control or source attribution completion. Prior runtime work and unrelated files are preserved.

### Native runtime reliability and retry

| Change | Disposition and evidence |
| --- | --- |
| `results/driver/ApplyDriver.java`, class/build metadata; `scripts/native-acceptance/unicode.cjs` | **Kit updated**, `produce-results`: explicit UTF-8 output. Actual pinned engine/Java 23 baseline corrupts non-ASCII question and coded answer under Windows-1252; fixed raw/saved Q/QR preserves them. Two reflective batch captures remain isolated;4096-byte output cap fails rather than leaks/truncates success. Java 17 class/API floor verified; Java 17 runtime not executed. No new clinical semantic claim. |
| `ownedProcess.ts`, Windows helper, `spawn.ts`, `runProducer.ts`, producer lifecycle; ownedProcess/Posix/suiteProduction/nativeSignals tests; `lifecycle.cjs` | **Kit updated**, one active producer, bounded timeouts and uncertain-cleanup restart. Ten actual Windows tests cover launcher/descendant lifetime, timeout/cancel/startup/owner-loss, sentinel isolation, quoting, overflow and missing executable. Mocked POSIX grace and double-signal tests cover sequencing; actual Ubuntu four CLI signal combinations terminate owned descendants. Actual MCP EOF terminates active ApplyDriver. SIGKILL owner-loss remains a stated POSIX limitation. Request-local cancellation does not cancel an unrelated accepted invocation. |
| `retry.ts`, runtimeFingerprint, producer/manifest; `retry.test.ts`, `runtimeFingerprint.test.ts`, `retry.cjs` | **Kit updated**, `produce-results:compatible-retry` and `produce-results:runtime-compatibility`. Four failure states retry, same-named distinct files remain distinct; unchanged outputs preserve bytes/mtime/producedAt; damaged artifacts/changed data rerun, removed cases prune. Old/duplicate/global model/runtime mismatches refuse. Linked output paths refuse before case invocation; arbitrary manifest paths are not followed. Effective Java timezone affects fingerprint even with identical caller environment/version. Real native generated/timeout/generated becomes all generated with one case invocation; repeat invokes zero cases. Historical retention is explicitly not fresh evaluation or clinical correctness. |
| Regression `retryFrom`, CLI `--retry-from`; retry tests | **Kit updated**, `mv-case-authoring:regression-retry-isolation`: reuse previous regression scratch, refuse copied regression manifest in policy MV destination and destinations with an MV manifest. Default remains a fresh temporary run. No ownership registry or transaction/recovery framework. |
| CLI/MCP `caseTimeoutMs`/`retryFailed`; README; kit index/navigation | **Kit updated**, `produce-results` and aliases. Default 600000 ms; positive integer bound; operational timeout can increase onretry. Separate inputClock, invocation generatedAt, per-case producedAt/reused. Public produceRegressionResults becomes awaitable. Source documentation mirrors the options; bundled/installed delivery is a separate release gate. |
| package allowlist/copy-catalog/esbuild/stableServer | **Not author-facing language semantics**: ship Windows helper beside driver in core and extension staging. Existing stable-server tests (4) passed. No new dependency. |
| produceCleanup and existing suite/prune assertions | **Existing guidance sufficient**, `emitted-trees-are-ours`; existing output ownership and complete accounting remain. Linked write destinations now refuse rather than write through; stale unowned links are reported, never followed. |
| JFR measurement | **Not author-facing semantics**. One tiny named-answer fixture:19.66 s,98/253 execution samples contain compiler/parser frames. Not exact phase timing or per-library compile counts; no cache implemented or promised. |
| Unrelated local release skill, AGENTS, mail-context, Bleph review record | **Outside this task; preserved**. Not included in runtime/kit audit certification or release claims. |

Alias-root correction: fresh regression and retry work through a linked temporary-directory parent; links beneath the chosen root still refuse.
Core/extension clean builds, 271 focused runtime/kit tests before that correction, 38 affected tests afterward, core MCP smoke and 36 bundled MCP/staging tests pass.

Three owning tags added; no tags removed. No grammar/CRL/CEL authoring syntax, emitted clinical meaning, reference fixtures, dependency versions or MV clinical verdicts changed.
Reviews 770-774 cover plan/UTF8/lifecycle; retry code 775 converged (one important root-alias finding accepted and verified). Native-only after external review request was blocked before execution by automatic approval review; no external convergence claimed.



## Maintenance — L34194 example and criterion border

Baseline: `9208fe17c46ad0c9480c7a9d6df8e0e24ac72255` (last completed audit).
Reviewed target: `85e11736c904729710a0839befdda0f0fdf12b3c`.
Finalized in a separate metadata stamp after the example and UI commits.
Kit schema remains `2.4`; content hash remains
`4275ddb15f678fdf9a912e9812f1345ca195749a802dd327f2b99f4f1652c0ff`.
The complete changed-path inventory is [maintenance-l34194-paths.txt](maintenance-l34194-paths.txt).
This is a bounded maintenance delta, not a new full test census or a clinical certification.

| Changed assertion, input, or implementation | Disposition and evidence limits |
| --- | --- |
| `examples/bleph-medical-validation/src/{source,refined-source,anchor-source,provenance}/**`; README | **Existing guidance sufficient**, source fidelity and verification. Versioned L34194 v27/R7 source, structured refinement, canonical DOCX-derived anchor and source attribution accompany a light ordinary upper-blepharoplasty/ptosis example. Scope is one procedure/eye per assessment. Strict final provenance passes with explicit scope waivers. This is source attribution and bounded review, not complete LCD implementation or human MV sign-off. |
| Example CRL, CEL and configured package; `mvWorkspaceFixture.test.mjs`, “L34194 cases select the correct procedure evidence and preserve unanswered states” (`@kit mv-case-authoring:l34194-example`) | **Existing guidance sufficient**, `mv-case-authoring`, `cel-cases`, `named-answer-options`, `criterion`, `guard-or-vs-sibling-or`. Actual example uses eight answerable inputs, three criteria, shared cosmetic/functional checks and procedure-specific findings/photos. The owning test runs 16 MV plus30 regression controls, asserts46 passes/14 expected pauses, both positive evidence routes and a closed two-code procedure domain. Earlier unknown gates pause before later negative evidence; a false conjunction operand can determine its own criterion despite an unknown sibling. These are authored sequencing choices, not a language change or a guarantee of native question suppression. |
| Same owner, “the policy shares common checks before selecting procedure-specific evidence” (`@kit branch-guards:l34194-shared-checks`) | **Existing guidance sufficient**, `branch-guards`, `guard-or-vs-sibling-or`. Exact emitted PlanDefinition requires one occurrence of each guard, procedure evidence under the common gate, both applicability conditions and correct negations on the common/otherwise branches, and no Coalesce. Assertions also pin the shared rejection's source union and four MV references. CRE rows cover cosmetic exclusion with otherwise qualifying evidence, rejection before procedure selection, false/unknown common operands, and earlier unanswered gates. Structural assertions do not alone prove execution. |
| Same owner, “procedure selection uses recency and rejects ambiguous or unrecognized answers” | **Existing guidance sufficient**, selected-publication identity/selection. Actual graph mutations test a newer ptosis answer, tied different answers and a foreign code. CRE accepts the newer value and refuses ambiguous/invalid selection without an activity. Native coverage comes from the authored CEL controls, not these in-memory mutations. |
| Example `src/{cql,fhir}/**`, `tests/{data,results}/**`; same owner, “the Bleph MV example is discoverable and its native forms match its MV cases”, “the L34194 native delivery stays bound to its source snapshot and emitted patient data”, “the Bleph example includes the complete matching FHIR definition set” | **Existing guidance sufficient**, `verify-loop` and `mv-case-authoring`. Eight CQL files and26 FHIR definitions match actual two-lane emission. Sixteen native Q/QR pairs have correct suite membership, output hashes, installed CRL5.4.2 provenance and pinned engine identity; normalized source/config and emitted patient resources are bound by assertions. Fresh native execution separately passed all46 cases, including14 pauses, with exact disposition/route and typed answer comparisons. Evidence consists of45 cases plus one added cosmetic-precedence probe with byte-identical emitted FHIR/CQL. This is concrete example evidence, not universal emitter conformance. |
| Same owner, debugger/workspace test and demonstration flag/review test; example review samples and MV flags | **Not author-facing language semantics.** Workspace entry remains runnable; a labeled KE flag exercises inspection/resolution, while saved verdict samples remain outside active MV state. No human approval was synthesized. Frozen acceptance fixture and unrelated working-tree files are outside this change. |
| `crl-vscode/src/flowPaneHtml.ts` | **Not author-facing language semantics.** Remove the expanded criterion header's transparent stroke override so its neutral border remains. Existing selected-path treatment is unchanged. All92 existing tree-rendering tests and extension build/typecheck pass. This is the operator's visual tweak; it needs no new behavior suite. |
| Prior audit/coverage finalization and root/core/extension versions plus lockfile | **Not author-facing semantics.** Baseline-to-HEAD delta inspected: prior metadata stamp and5.4.2 version changes only; no dependency or kit content change. |

Two new owning tags are listed above; no existing tags removed or changed.
All eight fixture tests are dispositioned, including unchanged workspace coverage.
No grammar, compiler, runtime, MCP contract, kit teaching or reference artifact changed.
Existing kit proof tiers remain intact. The delivered kit does not embed this example's source.

Review: substantive source plan/code covered in rounds763–768; final767/768
native reviews0critical/0important/0nit. External767 incomplete; external768
completed1critical/5important/3nits plus scope note. Lead dispositions Accept4,
Refine5, Reject1 after verifying findings; ordered partial-data behavior retained,
precedence/guard/provenance assertions added, scope rationale clarified. No unrun
re-review claimed. Mechanical border and evidence-record edits need no new panel.
Validation: all46 CRE/native cases,16 native form pairs,8 focused fixture tests,
strict provenance,92 tree tests, core/extension builds and typechecks pass.
Installed5.4.2 MV verified both procedure routes and their six questions, separate
Result Questionnaire and populated saved FHIR form. Kit retrieval/export identity
matches schema2.4/hash4275ddb15f678fdf9a912e9812f1345ca195749a802dd327f2b99f4f1652c0ff
in the actual MCP full response; all188 kit/reference/retrieval/export tests pass.
The connected installed MCP carries its earlier audit metadata; it is not upgraded
by this source commit. Export identity is checked again after the metadata stamp.
Staged authored/generated text passes whitespace checks with CRLF accepted;
downloaded CMS source whitespace is retained verbatim and excluded from that check.

## Maintenance — MV result order and runnable Bleph workspace (5.4.2)

Baseline: `badef3ce5f10c1a5d09e657371ced6c7576392e4` (last completed kit audit).
Reviewed implementation target: `9208fe17c46ad0c9480c7a9d6df8e0e24ac72255`. This maintenance preserves kit schema
`2.4` and content hash `4275ddb15f678fdf9a912e9812f1345ca195749a802dd327f2b99f4f1652c0ff`.
Finalized by the separate metadata stamp; kit teaching and content identity are unchanged.

| Changed assertions, inputs, and implementation | Disposition and evidence limits |
| --- | --- |
| `crl-vscode/src/branchNavigation.ts` and its test | **Not author-facing language semantics.** Next/Previous and one-based count use visual disposition order, preserving the first authored route for each covered result. New rows cover scrambled case order, alternate routes, uncovered/duplicate visual keys, empty terminal keys, non-disposition fallback and unchanged empty-order behavior. Existing endpoints do not wrap. The original implementation fails the new order assertion; restored implementation passes all five tests. |
| `crl-vscode/src/correspondenceCockpit.ts`, `treeInteractionHost.test.mjs`, `flowPaneHtml.test.mjs` | **Not author-facing language semantics.** Both navigation dispatch and counter use the same helper. VM coverage asserts the structural keys passed by that actual helper. SVG tests compare rendered result y positions against structural order for first/otherwise, nested first, and multiple decisions. Live Bleph traversed 1 of 6 through 6 of 6 and back, matching visual result identities. No authored CEL cases or route evaluation were changed. |
| `crl-vscode/src/mvWorkspaceFixture.test.mjs`; `examples/bleph-medical-validation/**` (467 files) | **Existing guidance sufficient**, `mv-case-authoring` and `cel-cases`. The example retains the already tested 5.4.0 delivery: 37 MV cases and 69 full regression cases. All 465 prior delivery files compare byte-for-byte; README and a workspace entry make it runnable. Tests resolve actual suites, require the MV/regression split, and check the native manifest's case membership, Q/QR presence, paths and hashes. Snapshot assertions also bind the normalized source/configuration and original manifest provenance; patient data hashes and exact workspace layout are checked. These are fixture-integrity checks, not fresh native execution or clinical certification; existing source correspondence findings remain KE work. |
| `.vscode/launch.json`, `.vscode/tasks.json`, `.gitignore`, acceptance Bleph README | **Not author-facing semantics.** Debugger opens the maintained policy-shaped workspace and compiles the development extension. The frozen 116-case native fixture is unchanged except a README pointer. Tests resolve the workspace, build task and development extension path. |
| `crl-vscode/package.json` setting descriptions and cockpit discovery message | **Existing guidance sufficient**, `mv-case-authoring`. Text identifies src/cel/mv and distinguishes optional Worklist panes from result review in the tree. No discovery rule or setting default changed. Other package edits are versions or equivalent JSON Unicode serialization. |
| `.claude/skills/crl-release/SKILL.md` | **Not author-facing language semantics.** Maintainer Windows test copies require separate application identity and a dedicated profile. This prevents test executables from replacing regular recent-project launch entries. It is not a CRL renderer fix or a new KE setup requirement. The separate-process startup stall cleared after the operator restarted the laptop; fresh installed-artifact verification remains a separate release gate. |
| Previous audit/coverage finalization; root/core/extension package versions and lockfile | **Not author-facing semantics.** Complete saved-audit-to-release delta inspected. No dependency, grammar, compiler, CEL assertion, FHIR emission, runtime asset or kit-content change. |

No owning @kit tags were added, removed or changed. New untagged UI and fixture
assertions are dispositioned above; existing teaching remains sufficient.
The complete source path inventory is in
[maintenance-5.4.2-paths.txt](maintenance-5.4.2-paths.txt), including generated example files.
It includes the prior audit.json stamp finalization already changed since the baseline.
The new audit.json stamp remains untouched until the reviewed source commit exists.

Validation: full core 4,945 passed/32 skipped, real MCP passed, extension 1,271
passed/3 expected failures; both typechecks passed. Final 104 focused checks passed after the narrow review corrections, with fresh core/extension builds. Review 759 covers the order
plan and 760 the code. Installed-archive acceptance is recorded separately in the
release receipt; this source audit alone does not certify it or native outcomes.


## Maintenance — reusable conditions and shared continuations (754/755)

Baseline: `74d4f1e6322cd81c8fa3ccf5fd1583cb1c456f5f` (last completed audit).
Implementation target before kit edits: `fe4e8ba5b7c2e779b28d287297377edfc5f722d9`.
Final reviewed content target: `badef3ce5f10c1a5d09e657371ced6c7576392e4`. Kit schema `2.4`;
content hash `4275ddb15f678fdf9a912e9812f1345ca195749a802dd327f2b99f4f1652c0ff`. Finalized by the separate metadata stamp. The source audit includes the complete saved-audit delta, not just
kit bytes. No release or installed-user upgrade is implied.

Intent: teach source applicability and independent Boolean conditions, actual
Criterion reuse, and valid same-library action-bearing continuations. Reuse-only
is authoring purpose/default guidance, not a grammar count gate. Keeping one-use
expressions inline avoids redundant wrappers in the MV view; faithful overrides
remain allowed. Legacy DNF factoring capability is preserved as a compiler
mechanism rather than the default reason to introduce a Criterion.

The role lesson and fictional transfer evidence arrived through authorized mail.
The lead independently recomputed the supplied 12 source rows and found no
outcome/question-set mismatch. The peer's 24 native invocations and source judge
remain peer-reported evidence, not locally rerun or clinical certification. This
supports concise teaching; it does not certify a customer policy or universal
prevention of modeling errors. New exact reference bytes have CRE/emission tiers
only. Their native/interactive verification remains an explicit per-policy task.

| Changed assertion, input, or implementation | Disposition and evidence limits |
| --- | --- |
| `cre/tests/sharedDecisionScaling.test.ts`: 25-definition emission, one graph visit per definition, 3 actual cases retaining 25 static definitions and fewer than 260 case nodes; original two-path source generator | **Kit updated**, `chaining-necessity:shared-definition-emission`, `mv-case-authoring:shared-case-projection`. Full normal two-lane emission and actual model/validation/advice APIs run on selected Boolean C/D/E Observations with canonicalBase. Limits are these bounded graphs, not universal linear runtime. The pure source builder moves into `decisionExamples.ts` and serves the small reference too. |
| Same owner: delivered nine-case shared continuation | **Kit updated**, `chaining-necessity:ordered-shared-continuation`. Exact CRL/CEL and served `requires.crl` are executed; exact activity arrays, condition sequence and both Met terminal occurrence IDs are asserted. Source requires C0, applicable D0, then E; C0-unknown/E-false and D0-unknown/E-false pause. C0=false bypasses D0, D0=false stops before E, E true/false/missing establishes Met/Unmet/pause when reached. An inline-duplicated comparator checks the same nine CRE activity arrays and entered condition sequences, without claiming native structural equality. Nine cases are bounded engineering coverage, not exhaustive 27-state coverage. No native tier is inherited from earlier, different CEL bytes. |
| Same owner: reused-condition reference and `criterion-reuse` snippet | **Kit updated**, `criterion:reused-applicable-condition`. One pure snippet is embedded in the complete library and the short example. Explicit single/combined universe, request type first, A OR B reused at two guards; documentation only combined. Eleven exact-output CRE rows include unknown intake, independent OR, each known drop-one conjunct, both findings true, and false conjunct dominating another unknown. Emission succeeds with the actual served project config; no native/client visibility proof. Both new CEL files explicitly belong in engineering regression, one pair per scratch project with an empty mv directory. Owning tests exercise validateCelCommand, runRegression and exact empty diagnostic sets. All answerable concepts have presentations; copied CRL includes its source assumptions. |
| `cre/tests/pauseResult.test.ts`: eight multiple-result parameter rows; pause multiplicity assertion; `cre/run.ts` | **Kit updated**, `cel-cases:multiple-expectations-refused`. Wrong-first/correct-last, reverse, duplicate, Boolean-only/mixed, two roots and same-root all cases: ordinary CEL validation succeeds and data emits, but CRE returns error/null expected/no trace/no production and exactly one cre-multiple-result-assertions. Pause multiplicity uses existing conflicting-pause-results only. Existing zero/single Boolean unsupported message is not assigned an invented diagnostic code. Full regression/FINAL execution obligations remain binding. |
| Same pause file deferred attribution rows and `provenance/tests/failedCriteria.test.ts`; `provenance/failedCriteria.ts` | **Existing guidance sufficient**, source fidelity and failed-criterion attribution. False/unknown/preempting ancestor and excluded action are preserved; no target is fabricated through an ancestor cycle. Legacy action-guard fixture distinguishes entered, excluded, unresolved and cyclic trace fields; it is not positive selected-publication action-menu teaching. Static reachable activity summaries do not establish executed child failures. |
| `ast/decisionArms.ts`, `ast/decisionSpine.ts`, `ast/tests/decisionSpine.test.ts`, `cre/viewModel.ts`, `cre/tests/viewModel.test.ts`, `cre/tests/branchConditionEval.test.ts`, `provenance/tests/crlStructure.test.ts` | **Kit updated**, compact case projection and factoring migration. Entered occurrence IDs remain source-identical; source definitions remain complete; unentered target descendants are absent from the case tree, with source access. Positive root/action and entered foreign legacy occurrence assertions prevent vacuous subset checks. The corrected local fact code activates the intended legacy fixture path; it does not certify foreign publication delegation. Remaining changes are schema7 mechanics. |
| `cel/offPathWarnings.ts`, `cel/tests/offPathWarnings.test.ts` | **Existing guidance sufficient**, `mv-case-authoring:off-path-advisory`, with clearer whole-file refusal note. Positive B warning persists without renderer; possible unentered use suppresses it; unused source definition alone does not. One errored sibling suppresses all file advice. Regression remains excluded and CRE refusal cannot break data-only emission. Cross-library advisory test substitutes an actual local trace whose changed delegation never entered; this isolates advisory identity and does not establish foreign runtime support. |
| `fhir-emitter/presentationReachability.ts`, its tests | **Existing guidance sufficient**, `concept-presentation`, with new `concept-presentation:shared-coexistence` tag. 256 independent Boolean execution structures; 40-definition read count; exclusive vs simultaneous/versioned delegation; earlier guard inputs; cycles and permutations; unreachable first siblings; independent missing targets and conflicts; W1/W2 exclusive plus W3 simultaneous; distinct composition-site errors. These verify structural overlap checks and bounded scaling, not native question population or logical correlation across independent calls. Existing conservative cross-invocation correlation limitation remains; report a faithful-model conflict rather than changing meaning to silence it. |
| `docs/cel-spec.md`, `docs/provenance-spec.md`, core MCP descriptions | **Kit updated**, explicit unsupported assertion contract, no tree on refusal, schema7 and authored-versus-executed correspondence. Added run_decision description makes refusal searchable. No new validator warning or runtime capability was added in kit5. |
| `crl-vscode/src/executionRoutes.ts` and test, `renderScenarioHtml.ts` and test, `flowPaneHtml.ts` and test, `correspondenceCockpit.ts`, `flowSnapshotHtml.ts` and test | **Not language semantics** beyond source access explained above. Target-root/blocked-guard identity, trusted opaque source reveal, rendered-target-only links, theme glyph, pinned hiding/restoration, and nested-SVG-safe snapshot CSS. Actual devhost evidence for fixes1–4 is retained separately; this kit todo does not claim another live UI run. |
| Prior audit.json/coverage stamp and package/lock version changes | **Not author-facing semantics**: inspected previous stamp and 5.4.0 version-only changes. No dependency/compiler/driver update. New audit must span them, not pretend the 2.3 stamp covered fixes1–4. |
| Kit index/navigation/requirements and owner tags; query and kit/reference tests | **Kit updated**: seven existing rules, two paired references, criterion-reuse, related judge wording, aliases and prerequisites. Rule-to-example references are discovery pointers, not transitive prerequisites; artifact-to-rule requirements remain. Focused Criterion and decision-composition payloads stay below half of full (observed fail before correction/pass after). Generic CRE gate now materializes only served dependencies/config rather than all references under a private config. This deliberately removes incidental co-resolution of unrelated reference roots; completeness of each declared closure is checked by validation and execution. Search covers internal helper/shared continuation/multiple results/vertical AND. Full/entry/overview/Markdown checks remain; four additional reference entries justify a bounded 32KB overview ceiling. Packaging assertions prove retrieval and synchronization, not clinical truth. |
| `docs/decision-shapes.md` | **Kit updated**: role/order lesson and shared-helper/migration guidance; legacy DNF example is explicitly mechanism evidence. Corrected the misleading blanket OR→ordered-branches table row. No grammar or lowering changes. |

Six new owning tags; existing tags retained, none unknown or orphaned. Updated
query parameter rows retain their existing discovery tag. Untagged parameter
boundaries are dispositioned above; there is no whole-file unreviewed exclusion.
Complete path inventory follows. The content commit is immediately followed by a separate metadata stamp commit; the intermediate contentMatchesAudit=false state is deliberate and is not releasable.

Retained 5.4 delivery copies inspected: Bleph 37 MV cases and RX 10 MV cases each
have zero multiple-result cases. This is a bounded local-copy inventory, not a
new customer-content review or proof for arbitrary policy suites. Existing
clinical/source-correspondence findings remain unresolved KE work.

Validation: build and249 final affected tests pass; actual MCP full JSON/API and Markdown equality, complete overview, four searches and paired prerequisite retrieval pass. Full5.4.1 suite on preceding kit content passed core4945/32skipped, real MCP and extension1266/3expected failures. Subsequent changes are kit/docs/reference/test refinements only; final affected tests passed again. Native/runtime outcomes remain bounded by their separate prior receipts. Export and installed identity are checked after the separate stamp.

Review754: native0critical/1important/1nit,Accept2, follow-up converged0/0/0. External4critical/7important/4nit,Accept8/Refine7/Reject0. Review755 round1: native0critical/2important/1nit,Accept3; external1critical/9important/5nit,Accept7/Refine6/Reject2. Round2: native0/0/0; external0critical/3important/2nit,Accept5; corrected prerequisite backedges, helper root exposure, Criterion-only single-use bound remedy, overview rationale and question wording. Round3 native0/0/0; external0critical/2important/4nit,Accept4/Refine1/Reject1. Final bounded corrections verify artifact discovery IDs, restore the Boolean-rule prerequisite, require explicit question text and clarify independent helper application. A deliberate missing artifact ID failed the new assertion before original bytes were restored. Final249 affected tests and actual MCP retrieval pass hash4275ddb15f678fdf9a912e9812f1345ca195749a802dd327f2b99f4f1652c0ff. No further broad external round or unrun external convergence claimed; native narrow closeout converged0/0/0. Full inputs, responses and individual dispositions in discussions754/755. No unrun convergence asserted.


Complete changed-path inventory (baseline through this content):

- `docs/cel-spec.md`
- `docs/decision-shapes.md`
- `docs/provenance-spec.md`
- `package-lock.json`
- `package.json`
- `packages/crl-vscode/package.json`
- `packages/crl-vscode/src/mcp-server.test.mjs`
- `packages/crl-vscode/src/correspondenceCockpit.ts`
- `packages/crl-vscode/src/executionRoutes.test.mjs`
- `packages/crl-vscode/src/executionRoutes.ts`
- `packages/crl-vscode/src/flowPaneHtml.test.mjs`
- `packages/crl-vscode/src/flowPaneHtml.ts`
- `packages/crl-vscode/src/flowSnapshotHtml.test.mjs`
- `packages/crl-vscode/src/flowSnapshotHtml.ts`
- `packages/crl-vscode/src/renderScenarioHtml.test.mjs`
- `packages/crl-vscode/src/renderScenarioHtml.ts`
- `packages/crl/package.json`
- `packages/crl/src/ast/decisionArms.ts`
- `packages/crl/src/ast/decisionSpine.ts`
- `packages/crl/src/ast/tests/decisionSpine.test.ts`
- `packages/crl/src/authoring-kit/audit.json`
- `packages/crl/src/authoring-kit/decisionExamples.ts`
- `packages/crl/src/authoring-kit/index.ts`
- `packages/crl/src/authoring-kit/navigation.ts`
- `packages/crl/src/authoring-kit/requirements.ts`
- `packages/crl/src/authoring-kit/tests/authoring-kit.test.ts`
- `packages/crl/src/authoring-kit/tests/coverage.md`
- `packages/crl/src/authoring-kit/tests/query.test.ts`
- `packages/crl/src/cel/offPathWarnings.ts`
- `packages/crl/src/cel/tests/offPathWarnings.test.ts`
- `packages/crl/src/cli/tests/run-mcp-server.test.mjs`
- `packages/crl/src/cre/run.ts`
- `packages/crl/src/cre/tests/branchConditionEval.test.ts`
- `packages/crl/src/cre/tests/pauseResult.test.ts`
- `packages/crl/src/cre/tests/sharedDecisionScaling.test.ts`
- `packages/crl/src/cre/tests/viewModel.test.ts`
- `packages/crl/src/cre/viewModel.ts`
- `packages/crl/src/fhir-emitter/presentationReachability.ts`
- `packages/crl/src/fhir-emitter/tests/presentationReachability.test.ts`
- `packages/crl/src/mcp/server.ts`
- `packages/crl/src/provenance/failedCriteria.ts`
- `packages/crl/src/provenance/tests/crlStructure.test.ts`
- `packages/crl/src/provenance/tests/failedCriteria.test.ts`

## Maintenance — MV and regression case sets (744–746)

Baseline: `cc1b675ed9431d047bd5fb34305abef1b9af18a8`.
Target: `74d4f1e6322cd81c8fa3ccf5fd1583cb1c456f5f`. Kit schema `2.3`; content hash
`75720d63e074fc63f88f9e8d3f6f98d3097be313c5b8f4dd91a3fa1d11aea7b8`.
This is a complete source/test delta from the saved audit, including its following
metadata commit and the small post-audit 5.3 keyboard-focus correction. Historical
5.3 limitations below describe that release; this section supersedes them for 5.4.

Operator intent: MV contains clinical question-path examples; regression evaluates
those same examples plus engineering controls. Runtime data is never rewritten to
make a demonstration cleaner. Git owns source and review history. The abandoned
prototype's freshness protocol, output transactions, scratch ownership, failed-run
receipts and history migration API are excluded, not teaching to preserve.

| Changed assertion/input or implementation | Disposition, observation and limits |
| --- | --- |
| `cel/tests/suite.test.ts`: selects every MV file from file or policy; same-name cases retain IDs; independent Boolean facts emit true/false unchanged; regression union has three cases versus two MV; missing/empty folders, duplicate library/ID, foreign policy and unclassified inputs | **Kit updated**, `mv-case-authoring:suite-selection`. Fixture is the test's Policy/Answer Observation, two Clinical files and Engineering control, with a policy package.json and canonicalBase. Verifies discovery, CRE identity and FHIR data emission, not native outcome or clinical completeness. Invalid engineering syntax does not disable normal MV. |
| Same suite tests (including explicit MV validation with invalid regression): invalid sibling returns no publishable partial suite, explicit empty MV clears data inventory, authored now values share one clock | **Existing guidance sufficient**, `emitted-trees-are-ours` and explicit CEL clock guidance. Aggregate before the existing writer; no transaction/recovery promise. Preserved prior files on validation refusal do not establish rollback after a write failure. |
| `cel/tests/regression.test.ts`: actual API and built CLI with pass, incorrect expected disposition, and missing result assertion | **Kit updated**, `mv-case-authoring:regression-assertions`. Policy A with Approve/Deny verifies case status, checks.success and exit 0/2. Running CRE successfully is insufficient unless each assertion passes. No native oracle claim. |
| `results/tests/suiteProduction.test.ts`: same-name MV cases, source/frozen IDs, union once each in automatic temporary output, normal unsuccessful states, no-questionnaire with/without closure inputs, superseded manifest reporting, explicit empty MV, manifest identity and outside-root redirect | **Kit updated**, `mv-case-authoring:regression-isolation`; existing emitted ownership guidance covers pruning and foreign-resource preservation. Real suite/data/filesystem, substituted compiler/JVM. Temporary union contains three cases; normal MV remains separate. Failed/timeout/not-run/populate-degraded stay ordinary case states. No proof of native activities, pause or interactive sequences. |
| `results/tests/produceCleanup.test.ts`: empty suite with prune on/off and injected deletion failure; `runProducer.test.ts`: ordinary ERROR text classification | **Existing guidance sufficient**, three `emitted-trees-are-ours` tags retained. Removed mock graph/compiler prerequisites in favor of real empty-folder selection. Failed deletion remains reported while other owned Q/QR files are pruned; foreign resources remain outside ownership. Error-marker correction prevents classifying an engine failure as success, including a separate genuine error beside the known repeats diagnostic. Aggregate unsuccessful counts include degradation/not-run without erasing their distinct case states. Removed the unverified closure-wide no-questionnaire promotion; case-specific native expectations remain the oracle. |
| `cel/tests/offPathWarnings.test.ts`: supplied preempted B, earlier false A, missing A, criterion-computed B, possible source overlap, regression purpose and CRE refusal | **Kit updated**, `mv-case-authoring:off-path-advisory`. Uses actual two-condition first-match CRL/CEL. Asserts B warning and byte-unchanged CEL; uncertain/shared dependencies and failed evaluation suppress advice. Conservative local Boolean advice only; absence of warning does not prove minimality or coverage. Cross-library frame lookup is implementation-reviewed, not independently native-tested. |
| `provenance/tests/correspondenceCheck.test.ts`: MV/regression same-basename files, project-relative links, FINAL only MV, conflicting frozen IDs excluded; correspondence unresolved wording | **Kit updated**, `mv-case-authoring` source identity and FINAL scope. Reuses existing L/D approve-inner-deny-outer-deny fixture with independent CEL library/IDs. Valid engineering references resolve without entering MV completion; conflicts cannot attach engineering evidence to MV IDs. Source correspondence remains independent of execution. |
| `provenance/generateFiles.ts`: scaffold each selected graph and merge corresponding clusters | **Existing guidance sufficient**, source-fidelity/correspondence rules remain binding; generation remains scaffolding, not proof of final narrative coverage. The added `generate-disposition-path.test.ts` case calls the generator on two same-basename independent suites: four source/ID references occur exactly once, two cases share one cluster without duplicate CRL refs, two other clusters survive, and FINAL correspondence reports no mismatch or unchecked case. The test runs both MV+MV and MV+regression variants and passes the suite model through checkCockpitCorrespondence; all 18 generator tests pass. caseViewKey consistently supplies standalone or source-aware identity. |
| `cel/validateCommand.ts`, CLI/MCP emission/validation, producer wrappers, source-aware view model and cockpit, caseInput/manifest/writer | **Kit updated**, complete MV selection and ordinary result reporting. Existing low-level CEL/FHIR semantics are reused. The schema remains 1 with optional sourceFile/caseId, not a freshness protocol. Native regression invokes existing form production; independent native-outcome verification remains required. |
| `cli/tests/run-mcp-server.test.mjs`: CMS22 fixture copied to package/src/crl and src/cel/mv, tool output and write checks retained; kit full JSON/Markdown pins | **Existing guidance sufficient**, entry-point verification and kit identity rules. Actual transport is exercised. Fixture facts are unchanged; folder placement now supplies required project scope. Kit hash/retrieval checks do not prove native execution. |
| Extension launch tests, CEL selection routing, watcher/result lookup, same-name key and script literal | **Not language semantics** beyond the suite selection taught above. Tests replace obsolete per-file ambiguity with whole-policy selection, retain policy boundaries, reject explicit regression and loose CEL. Viewer geometry/design is unchanged. |
| Prior audit/ledger stamp, 5.3 flow focus selector, package versions/lock/bin, docs | **Not author-facing semantics** for stamp/version/focus. New CLI bin and docs expose the reviewed operations. No dependency version, grammar, CQL/FHIR compiler or driver change. Package changes remain separately reviewed release metadata. |

Four new owning tags: `mv-case-authoring:suite-selection`,
`:regression-assertions`, `:regression-isolation`, `:off-path-advisory`.
No existing owning tag or language-kit assertion was removed. Untagged boundary
rows are dispositioned above rather than excluded as whole files. The rules `cel-cases`, `mv-case-authoring`, `cel-identity`, `verify-loop` and `produce-results` now consistently teach the selected-set contract, complete-publication refusal, validation scope, result states and review reset obligations. Reference artifacts, examples, grammar and native verification obligations remain unchanged. No second teaching fixture
or native assertion oracle was introduced.

Final bounded corrections: explicit validation checks every selected graph with
source-path diagnostics; FINAL with no MV graphs reports render-failed; same-file
duplicate names retain collision diagnostics without contaminating another file;
cross-file repeated display names show source suffixes in the UI. The shared
classifier follows platform path casing. These extend the selected-set, identity
and FINAL obligations above without changing syntax or native semantics.

Final source checks: core4901 pass/32 skipped, actual MCP passed; extension1262
pass/3 expected failures;32 focused core checks cover the final bounded fixes;
builds/typechecks and diff checks pass. Review746 round2 external2critical,
7important,1nit received3Accept/3Refine/4Reject; final native code0critical,
1important,0nit accepted and corrected a test-fixture identity. All dispositions
and full responses are recorded; no unrun external convergence is claimed.
Installed release verification remains separate from this source/kit audit.

Bleph delivery FINAL is not clean:36 source-correspondence errors and24 manual
findings, versus66 errors/24manual in the original copy; exact comparison shows
no new findings and no retired-case-ID references. These existing content issues
remain KE/source-review work. Clinical copies are local test inputs, not certified
release content. Neither their CRE outcomes nor native form production proves
clinical validity or resolves those source-correspondence findings.

Additional review746: native initially0/0/0; external3critical/8important/6nit.10Accept/6Refine/1Reject dispositions recorded in746-followup.md.342 affected core tests pass after corrections; core/extension and actual MCP gates rerun before stamping. Real Bleph37 and RX10 MV sets produce zero conservative advisories; that is not a minimality proof.29 edited Bleph examples receive new IDs, with no MV review sidecars in the delivery copy. Final source review/check status is recorded above; installed release gates are separate. Discussion744
accepted all three native findings (regression assertion status, conflicting
provenance identities, stale failure-receipt promise); follow-up converged with
zero critical/important/nit findings. External743 returned no substantive findings
before exhausting its budget; no external code convergence is claimed.

Complete changed-path inventory (including new candidate files):

- `packages/crl/src/provenance/tests/generate-disposition-path.test.ts`
- `packages/crl-vscode/src/mcp-server.test.mjs`
- `packages/crl-vscode/src/celPaneHtml.test.mjs`
- `packages/crl/src/provenance/correspondenceCheck.ts`

- `docs/cel-suites.md`
- `docs/medical-validation-plan.md`
- `package-lock.json`
- `package.json`
- `packages/crl-vscode/package.json`
- `packages/crl-vscode/src/celPaneHtml.ts`
- `packages/crl-vscode/src/cockpitWebviewScript.test.mjs`
- `packages/crl-vscode/src/correspondenceCockpit.ts`
- `packages/crl-vscode/src/flowPaneHtml.ts`
- `packages/crl-vscode/src/policyLaunchTarget.test.mjs`
- `packages/crl-vscode/src/policyLaunchTarget.ts`
- `packages/crl/package.json`
- `packages/crl/src/authoring-kit/audit.json`
- `packages/crl/src/authoring-kit/index.ts`
- `packages/crl/src/authoring-kit/tests/authoring-kit.test.ts`
- `packages/crl/src/authoring-kit/tests/coverage.md`
- `packages/crl/src/cel/emitter/types.ts`
- `packages/crl/src/cel/emitter/writer.ts`
- `packages/crl/src/cel/offPathWarnings.ts`
- `packages/crl/src/cel/publishSuite.ts`
- `packages/crl/src/cel/regression.ts`
- `packages/crl/src/cel/suite.ts`
- `packages/crl/src/cel/suiteEmit.ts`
- `packages/crl/src/cel/tests/offPathWarnings.test.ts`
- `packages/crl/src/cel/tests/regression.test.ts`
- `packages/crl/src/cel/tests/suite.test.ts`
- `packages/crl/src/cel/validateCommand.ts`
- `packages/crl/src/cli/run-emit-results.ts`
- `packages/crl/src/cli/run-emitter.ts`
- `packages/crl/src/cli/run-regression.ts`
- `packages/crl/src/cli/run-validator.ts`
- `packages/crl/src/cli/tests/run-mcp-server.test.mjs`
- `packages/crl/src/cre/viewModel.ts`
- `packages/crl/src/index.ts`
- `packages/crl/src/mcp/server.ts`
- `packages/crl/src/provenance/cockpitModel.ts`
- `packages/crl/src/provenance/correspondence.ts`
- `packages/crl/src/provenance/generateFiles.ts`
- `packages/crl/src/provenance/tests/correspondence.test.ts`
- `packages/crl/src/provenance/tests/correspondenceCheck.test.ts`
- `packages/crl/src/provenance/validateFiles.ts`
- `packages/crl/src/results/caseInput.ts`
- `packages/crl/src/results/manifest.ts`
- `packages/crl/src/results/produce.ts`
- `packages/crl/src/results/readSuiteResult.ts`
- `packages/crl/src/results/runProducer.ts`
- `packages/crl/src/results/tests/produceCleanup.test.ts`
- `packages/crl/src/results/tests/runProducer.test.ts`
- `packages/crl/src/results/tests/suiteProduction.test.ts`

## Maintenance — MV route inspection and wording handoff (737/738)

Baseline: `34d591eeab7fae22485546add54efe41106d756d`.
Target: `cc1b675ed9431d047bd5fb34305abef1b9af18a8` (reviewed content commit). Kit schema `2.2`; content hash `f31aadf37e8e371f55d83f9632933baa383259bfa8023b5d31bba29d08392e36`. This following metadata-only commit stamps that existing revision.
Scope: complete delta from the saved audit, including the preceding metadata stamp,
5.2 documentation/version updates, and the 5.3 candidate core/MV implementation.
No grammar, CQL emitter, CEL emitter, FHIR-emitter directory or driver source changes are included. Shared `emit/presentation.ts` adds field ownership; its wording/diagnostic behavior and scoped CQL/FHIR outputs match 5.2.0 in the bounded parity probe.
The separate dirty ordered-input FHIR experiment and corrupted service-request fixture
are excluded from this candidate and preserved in the source workspace.

| Changed evidence and exact observations | Disposition and limit |
| --- | --- |
| `executionRoutes.test.mjs`: “first route retains earlier No prerequisites but omits skipped later data” asserts A=no and B=yes, excluding supplied but unevaluated Extra; “parallel terminal occurrences inspect separately without changing the original case” asserts separate A/B routes and original JSON unchanged. Same-label occurrences, delegated callers, invalid/unknown prefixes and missing mappings retain distinct identity/error states. | Kit updated: `mv-case-authoring:prerequisites` and `:parallel-routes`. These synthetic executed-tree rows prove display projection, not CEL/native evaluation. Minimal-data case authoring is an operator-directed default, not a validator rule. |
| `routeCards.test.mjs`: “real Bleph execution exposes selected coded publication values” runs `completed.cel` through actual CRE; coded-choice tests distinguish system/code, ambiguity, imported wording, unknown determination and Quantity display. `crlConceptLayer.test.ts` now includes coding systems in expected choice members. | Kit updated: `mv-case-authoring:selected-values`; existing `named-answer-options` remains sufficient for terminology semantics. Added optional CRE `conceptValues` reads the already-selected resource cache; no selection or emitter semantics changed. Proof is CRE/display only. The actual Bleph fixture and its package dispositions are reused, not copied into new teaching. |
| `routeCards.test.mjs`: “wording proposal preserves baseline, validates new CRL, and writes only into MV” asserts parsed candidate, unchanged source and exclusive MV patch creation; “scoped text and inherited description retain different owners in the patch” asserts separate scoped/default owners. Missing-description and imported-owner rows retain owner/editability limits. | Kit updated: `mv-wording-patches:scope` and `:field-owners`. The existing `L`/`Complaint` Boolean CRL and scoped/default presentation fixture prove patch construction. No automatic KE consumption, full emit or clinical approval is claimed. Baseline reconciliation and ownership are manual workflow obligations. |
| `routeCards.test.mjs`: “pending and malformed MV patches prevent completion, explicit dispositions clear the gate” asserts proposed and unreadable counts; rejected clears only its own pending count. | Kit updated: `mv-wording-patches:completion`. Implementation enumerates applied/rejected/withdrawn/superseded statuses; status is not proof of re-emission. |
| `query.test.ts` adds MV CEL, off path data, edit question and KE handoff searches; existing full/overview/entry prerequisite checks cover both new rules. `authoring-kit.test.ts` advances content/version pins. | Kit updated: `verify-loop:kit-discovery`. Retrieval and identity proof only. New rules carry explicit default/invariant clauses and existing native verification anchors. |
| Execution-model extraction, policy discovery without correspondence, structural child qualifiers, optional reveal maps, and all questionnaire route tests | Existing source-fidelity/provenance guidance remains binding; new MV guidance distinguishes execution from source highlighting. No removal of FINAL correspondence or native verification obligations. |
| Remaining extension tests and browser fixtures listed below: pane lifecycle, focus, layout, leaf navigation, pin visibility, result/criterion verdicts, independent KE/MV flag controls, question badges and disclosures | Not CRL authoring semantics. Assertions cover UI identity, message routing, rendering and interaction. Existing `review-flags` phase vocabulary remains sufficient; this release does not add creator-based semantics or change the core flag API. KE flag content is read-only in MV but resolution is available. |
| `mvFlagStore.test.ts` tracked-store tag now covers provenance+cel and crl+cel; incomplete crl-only and cel-only layouts return undefined. | Kit corrected: `review-flags:tracked-store-location`. Discovery is shared by flags and MV sidecars; source correspondence remains a separate dependency. |
| Prior audit.json/coverage/test-inventory changes | Inspected metadata-only previous stamp finalization; no changed consumer content or owning assertions. |
| README/TOOLING/package manifests and lockfile | Release/documentation metadata; exact dependency versions and complete generated inventories remain governed by existing guidance. No dependency range or compiler/runtime dependency change. |

Eight new owning @kit tags were added in routeCards/executionRoutes. Existing tags
are retained; the query discovery tag gains four parameter rows. New invalid-presentation and package-owner rows verify visible wording diagnostics, rejection of read-only patches, and package-origin enforcement even below the policy root. Fixture paths are module-relative so the Bleph rows run from the package working directory.
No owning assertion
was removed from the language kit. The historical full inventory remains historical;
this maintenance is a complete delta, not a new full census.

Explicit remaining gap: suite-aware MV/regression discovery and emission, suite-wide
ownership/migration and off-path-data warnings are unimplemented in 5.3.0. The revised
`docs/medical-validation-plan.md` owns that future work. Folder naming does not isolate
emission. The kit teaches this limitation rather than claiming an implemented feature.
No new CRL/CEL example syntax is introduced. Existing load-bearing/overlap controls
and independent native-outcome verification remain required at their stated scope.

Validation before audit advancement: core build/typecheck and4,864 tests passed
(32 skipped); the actual `run-mcp-server.test passed` marker was observed. The
extension build/typecheck and1,261 tests passed (three expected-failure tests).
The combined command initially stopped at a stale extension cache type; after
replacing it with the helper's ReturnType, the complete extension command passed.
No core runtime changed during that correction. Scoped presentation emit payloads
and19 Bleph CRE cases were compared with installed5.2.0; only the documented optional
conceptValues field differed. Kit delta verification found only the two added rules
and review-flags prerequisite correction; all reference artifacts are unchanged.
Panel737:13 Accept,4 Refine,3 Reject. Panel738:9 Accept,1 Refine,2 Reject.
Final739 native review:0 critical/important/nit, converged. External739 exhausted
its turn budget without returning findings; final two-arm convergence is not claimed.
Prior external findings are fully dispositioned. Installed artifact/native/UI gates
remain release verification, not a prerequisite claimed complete by this stamp.

Post-audit release review: UI-only commit a17e386c exempts text-only ALL OF/ANY OF
controls from blanket focus-outline suppression. Discussion740 accepted one native
finding; code review converged.90 focused tests, browser checks and trusted Tab on
the final installed VSIX passed; pointer outlines remain absent. No kit content,
language behavior, API or owning kit assertion changed, so the audited content
revision/hash remains the target above. Final installed core/MCP/driver fingerprints
match the artifacts that passed116 native Bleph cases and19 installed Q/QR cases
through each MCP entry point. These are release-specific native checks, not an
extension of the kit's general clinical proof claims.

Complete changed-path inventory (includes untracked candidate files):

- `docs/medical-validation-plan.md`
- `docs/mv-component-view.md`
- `docs/mv-presentation-patches.md`
- `package-lock.json`
- `package.json`
- `packages/crl-vscode/README.md`
- `packages/crl-vscode/package.json`
- `packages/crl-vscode/src/branchNavigation.test.mjs`
- `packages/crl-vscode/src/branchNavigation.ts`
- `packages/crl-vscode/src/branchQuestionnairePanel.test.mjs`
- `packages/crl-vscode/src/branchQuestionnairePanel.ts`
- `packages/crl-vscode/src/branchVerdict.test.mjs`
- `packages/crl-vscode/src/branchVerdict.ts`
- `packages/crl-vscode/src/branchVerdictHost.test.mjs`
- `packages/crl-vscode/src/cockpitPaneSerializers.test.mjs`
- `packages/crl-vscode/src/cockpitPaneSerializers.ts`
- `packages/crl-vscode/src/cockpitWebviewScript.test.mjs`
- `packages/crl-vscode/src/correspondenceCockpit.ts`
- `packages/crl-vscode/src/correspondenceEngine.ts`
- `packages/crl-vscode/src/executionRoutes.test.mjs`
- `packages/crl-vscode/src/executionRoutes.ts`
- `packages/crl-vscode/src/flagActionDrawerHtml.test.mjs`
- `packages/crl-vscode/src/flagActionDrawerHtml.ts`
- `packages/crl-vscode/src/flagBadgesWebview.ts`
- `packages/crl-vscode/src/flagPlacement.test.mjs`
- `packages/crl-vscode/src/flagPlacement.ts`
- `packages/crl-vscode/src/flagWorkflow.test.mjs`
- `packages/crl-vscode/src/flagWorkflow.ts`
- `packages/crl-vscode/src/flagWorkflowHost.test.mjs`
- `packages/crl-vscode/src/flowComponentContainers.ts`
- `packages/crl-vscode/src/flowConnectorBorders.ts`
- `packages/crl-vscode/src/flowDisclosureFocus.ts`
- `packages/crl-vscode/src/flowKeyboardActions.ts`
- `packages/crl-vscode/src/flowLogicHighlight.ts`
- `packages/crl-vscode/src/flowPaneHtml.test.mjs`
- `packages/crl-vscode/src/flowPaneHtml.ts`
- `packages/crl-vscode/src/flowPinVisibility.ts`
- `packages/crl-vscode/src/flowProjection.test.mjs`
- `packages/crl-vscode/src/flowProjection.ts`
- `packages/crl-vscode/src/flowSnapshotHtml.test.mjs`
- `packages/crl-vscode/src/flowSnapshotHtml.ts`
- `packages/crl-vscode/src/mcp-server.test.mjs`
- `packages/crl-vscode/src/medicalValidationStore.ts`
- `packages/crl-vscode/src/nodeFlagAction.test.mjs`
- `packages/crl-vscode/src/package.test.mjs`
- `packages/crl-vscode/src/paneOrder.test.mjs`
- `packages/crl-vscode/src/paneOrder.ts`
- `packages/crl-vscode/src/presentationProposal.ts`
- `packages/crl-vscode/src/provenanceFindings.ts`
- `packages/crl-vscode/src/questionnaireModel.test.mjs`
- `packages/crl-vscode/src/questionnaireModel.ts`
- `packages/crl-vscode/src/questionnairePaneHtml.test.mjs`
- `packages/crl-vscode/src/questionnairePaneHtml.ts`
- `packages/crl-vscode/src/reviewGridHtml.test.mjs`
- `packages/crl-vscode/src/reviewGridHtml.ts`
- `packages/crl-vscode/src/routeCards.test.mjs`
- `packages/crl-vscode/src/routeCards.ts`
- `packages/crl-vscode/src/routeCardsWebview.ts`
- `packages/crl-vscode/src/treeInteractionHost.test.mjs`
- `packages/crl-vscode/src/webviewHit.ts`
- `packages/crl-vscode/test/flagBadges.browser.cjs`
- `packages/crl-vscode/test/flowComponentContainers.browser.cjs`
- `packages/crl-vscode/test/flowConnectorBorders.browser.cjs`
- `packages/crl-vscode/test/flowDisclosureFocus.browser.cjs`
- `packages/crl-vscode/test/flowKeyboardActions.browser.cjs`
- `packages/crl-vscode/test/flowLogicHighlight.browser.cjs`
- `packages/crl-vscode/test/flowPinVisibility.browser.cjs`
- `packages/crl-vscode/test/routeCards.browser.cjs`
- `packages/crl/README.md`
- `packages/crl/TOOLING.md`
- `packages/crl/package.json`
- `packages/crl/src/authoring-kit/audit.json`
- `packages/crl/src/authoring-kit/index.ts`
- `packages/crl/src/authoring-kit/navigation.ts`
- `packages/crl/src/authoring-kit/tests/authoring-kit.test.ts`
- `packages/crl/src/authoring-kit/tests/coverage.md`
- `packages/crl/src/authoring-kit/tests/query.test.ts`
- `packages/crl/src/authoring-kit/tests/reverse-claim-map.md`
- `packages/crl/src/authoring-kit/tests/test-inventory.json`
- `packages/crl/src/cli/tests/run-mcp-server.test.mjs`
- `packages/crl/src/cre/run.ts`
- `packages/crl/src/cre/viewModel.ts`
- `packages/crl/src/emit/presentation.ts`
- `packages/crl/src/flags/tests/mvFlagStore.test.ts`
- `packages/crl/src/index.ts`
- `packages/crl/src/provenance/cockpitModel.ts`
- `packages/crl/src/provenance/crlConceptLayer.ts`
- `packages/crl/src/provenance/crlStructure.ts`
- `packages/crl/src/provenance/index.ts`
- `packages/crl/src/provenance/policyLayout.ts`
- `packages/crl/src/provenance/revealMaps.ts`
- `packages/crl/src/provenance/tests/crlConceptLayer.test.ts`


## Maintenance - Elements library names (668)

Baseline: `5e105580a3390bedcbf7874ddb37e9f5f7d6279d`.
Implementation base: `d79f4c676b2c9ec0f70012ed8017a5982b20eb92`.
Target: `34d591eeab7fae22485546add54efe41106d756d` (reviewed content commit). Kit schema `2.1` and consumer content hash `28bf5d87e4802bd3da9a6e4b5798414a805ccecd740ecede8c6b977553809336` are unchanged.
The intervening commit changes only the prior audit stamp and ledger target.

The operator directs the Elements naming throughout this project, including
project-authored split libraries, fixtures, goldens and harness examples. No new
concept category is introduced. Ordinary primitive datatype terminology remains.

| Changed evidence | Disposition |
| --- | --- |
| Layer routing, internal source tags, generated identity references in emitter/import/closure tests | Not CRL authoring syntax. Assertions retain their query/value contracts and use the new layer names. Existing `artifact-integrity` guidance covers complete, resolvable artifacts. |
| CMS22/CMS69 authored fixture declarations, filenames, qualified CRL/CEL refs and emitted goldens | Existing `library-scoping` guidance sufficient: declaration/reference identity is consistent. These legacy fixtures remain bounded compiler regressions, not new recommended authoring examples. |
| CQL/FHIR goldens and checked-in native harness packages | Artifact identity changed, including encoded CQL where present. This does not certify legacy clinical intent; current Bleph and bounded BMI native checks provide separately scoped runtime evidence. |
| `elementLayers.test.ts`: short/long/shared-prefix identities, CQL includes and FHIR reference closure | Not new CRL syntax. Existing `artifact-integrity` obligation remains sufficient; these assertions add compiler packaging evidence, not a clinical claim. |
| Existing kit source comment and inventory test titles | Naming reconciliation only; no full JSON/Markdown teaching or navigation content change. |
| USER_GUIDE emitted-library section | Corrected current compilation responsibilities and complete-set replacement procedure. Existing `emit-output-root` and `artifact-integrity` claims remain sufficient; emission does not automatically prune all old CRL files. |

All changed owning test files are listed below. Each assertion/input change in this
slice is a layer-name substitution; added coverage is the identity test above.
Existing `@kit` tags and their clinical/value semantics are unchanged. No new
claims, examples or aliases are needed merely to name the compilation layers.
Inventory maintenance668 refreshes the29 affected records with current titles, line numbers and source hashes. Unaffected records retain their prior historical provenance; this is not a new full census.

- `packages/crl/src/ast/tests/definedAsBooleanComposition-t1.test.ts`
- `packages/crl/src/cql-emitter/tests/caseFeatureGuards.test.ts`
- `packages/crl/src/cql-emitter/tests/dme101-030-emit.test.ts`
- `packages/crl/src/cql-emitter/tests/heterogeneousSourceEmit.test.ts`
- `packages/crl/src/cql-emitter/tests/layeredEmit.test.ts`
- `packages/crl/src/cql-emitter/tests/ledgerEnrollment2a.test.ts`
- `packages/crl/src/cql-emitter/tests/lowerLocalCodes.test.ts`
- `packages/crl/src/cql-emitter/tests/pureQuestionEmit.test.ts`
- `packages/crl/src/cql-emitter/tests/recencyRecordMerge.test.ts`
- `packages/crl/src/cql-emitter/tests/recordUnionTerms.test.ts`
- `packages/crl/src/cql-emitter/tests/semnotLowering.test.ts`
- `packages/crl/src/cql-emitter/tests/totalScalarBoolean.test.ts`
- `packages/crl/src/emit/tests/closeIndex.test.ts`
- `packages/crl/src/emit/tests/declaredResultIndex.test.ts`
- `packages/crl/src/emit/tests/producerCandidate.test.ts`
- `packages/crl/src/emit/tests/publicationAge.test.ts`
- `packages/crl/src/emit/tests/publicationSource.test.ts`
- `packages/crl/src/fhir-emitter/tests/caseFeatureRecord.test.ts`
- `packages/crl/src/fhir-emitter/tests/closureOrchestrator.test.ts`
- `packages/crl/src/fhir-emitter/tests/decision.test.ts`
- `packages/crl/src/fhir-emitter/tests/example-fhir-golden.test.ts`
- `packages/crl/src/fhir-emitter/tests/partial-split-author-vs-golden.test.ts`
- `packages/crl/src/fhir-emitter/tests/partial-split-fhir-golden.test.ts`
- `packages/crl/src/fhir-emitter/tests/structureDefinition.test.ts`
- `packages/crl/src/imports/tests/criterionEmitEndToEnd.test.ts`
- `packages/crl/src/imports/tests/definedAsExistsInferred.test.ts`
- `packages/crl/src/imports/tests/emit.test.ts`
- `packages/crl/src/imports/tests/publicationEmit.test.ts`

Verification: core4855 passed/32 existing skips; core MCP smoke and extension MCP32 passed; builds/typechecks passed. The4 new identity checks cover actual CQL/FHIR references, including long shared-prefix policies. Before/after complete Bleph9CQL/35FHIR and BMI9CQL/20FHIR outputs equal modulo the identity map. Native Bleph116/116 plus returned-QR4/4 pass on the unchanged shipped corrected engine; bounded BMI11/11 passes its documented original4.7 control engine. These do not resolve broader BMI full-response or opaque ValueSet source limitations. Consumer schema2.1/hash28bf5d87e4802bd3da9a6e4b5798414a805ccecd740ecede8c6b977553809336 remain unchanged. Review668 native0/0/2: packet completeness accepted, evidence provenance refined; external failed twice with internal error, so external coverage is incomplete. No new clinical or installed-release certification.

## Maintenance — explicit rule force (665/666)

Baseline: `18799337ec6b91e91a4b1577c0e31a7f1b575714`.
Implementation base: `6d3e06831ee3e75a666a08651cc9832e22f080da`.
Target: `5e105580a3390bedcbf7874ddb37e9f5f7d6279d` (reviewed content commit). Schema `2.1`; content hash
`28bf5d87e4802bd3da9a6e4b5798414a805ccecd740ecede8c6b977553809336`. This is a bounded correction
of the 16 rules with no clauses, not a new full semantic audit of existing clauses.
The baseline is an ancestor of the implementation base. All intervening changes
were inspected: root/core/extension package versions and lockfile versions only,
plus the prior audit stamp and ledger target. No dependency, implementation or
test behavior changed in that interval; existing tag sets are unchanged.

Intent: consumers must not invent force for missing metadata. Every rule now has
nonempty explicit clauses using the existing three forces. Grammar/validator
rejections, authoring defaults and manual fidelity/verification obligations remain
distinct. The new `native-outcome-verification` and `artifact-integrity` anchors
are manual obligations, not claims that resolving an anchor executes a test.
Drop-one remains a default method; equivalent evidence is allowed. The qualifier
summary now includes the already-supported nested-first otherwise exception.

| Corrected rule | Owning evidence inspected; bounded observation | Force disposition |
| --- | --- | --- |
| interface-concept-naming | `emit/tests/presentation.test.ts`: required/nonempty text, rejected label/short, missing-presentation warning, preserved identity and Bleph migration. `fhir-emitter/tests/presentationEmit.test.ts`: input text/description and identity. Existing presentation examples reused. | Naming default; authored syntax rejection; manual native question/population check. |
| decision-qualifiers | `validator/tests/decisionShape.test.ts`: qualifier-required, singleton, first/all/any, top-level otherwise-required and nested omission controls. `fhir-emitter/tests/membershipPublication.test.ts`: whole prior expression/null-preserving exclusion. | Syntax rejection; manual runtime precedence obligation. Structural emission alone does not prove pause. |
| guards | `validator/tests/decisionShape.test.ts`: unconditional single-action guard rejection. `cre/tests/publication.test.ts`: publication-boundary and unsupported contexts. `fhir-emitter/tests/selectedPublication.test.ts`: selected-publication action-guard emitter refusal. | Rejected action-guard context; manual faithful replacement/capability-gap decision. |
| guard-or-vs-sibling-or | Same CRE suite: unknown A/true B combined OR versus ordered siblings; failed-operand controls. Existing cases retained. | Source-fidelity and manual unknown/fan-out verification, not universal automatic enforcement. |
| configure-dispositions | `dispositions/tests/config.test.ts`: replacement and empty vocabulary. `validator/tests/dispositionValidation.test.ts`: configured membership/type, missing/empty config controls. | Configuration default; explicit config-gated diagnostics; manual membership/request-type obligations remain. |
| disposition-mode | Same validator suite: standalone pended refusal versus identical embedded acceptance. | Existing finality and closure-wide exclusivity invariants; validator is not claimed to prove every runtime path. |
| minimalism | Charter and `judgeLens.composition:hollowed-criteria`; existing transparent criterion/expression emission mapping. | Derivable-detail default; source-criterion fidelity remains manual. No automatic clinical-sameness classifier. |
| library-scoping | `ast/tests/library-and-include-structure.test.ts`: declaration syntax. `imports/tests/{registry,preparePublicationContext,criterionMultifile}.test.ts`: discovery, package visibility, local/package priority, aliases and criterion locality. | Syntax/visibility rejection; workflow defaults; manual emitted ownership check. No new package-native certification. |
| cel-identity | `cel/validator/tests/identityDiagnostics.test.ts`: repeated reference, Patient exemption, ambient Encounter, normalized collision, distinct resources and cross-case reuse. | Explicit collision error; manual full resource/diagnostic check. Warning does not imply whole-case rejection. |
| cel-quantity | `cel/validator/tests/numericValueRules.test.ts`: shared Quantity literal, missing/blank unit and CodeableConcept number diagnostics. Legacy integer controls are not current authoring examples. | Bounded literal rejection; manual producer/unit/native verification. |
| emit-output-root | `tests/emit-layout.test.ts`: default and alternate root layout. `tests/emit-writers.test.ts`: written manifest and stale CEL removal. | Default tool/root choice; manual complete artifact/path verification. |
| written-equals-executed | Charter and source judge, existing kit reference-emission and CRE cases. | Fidelity plus independent native verification obligation. These tests do not certify clinical meaning or all native behavior. |
| terminology-forms | `fhir-emitter/tests/valueSet.test.ts`: pure, instantiated, mixed identity/membership. `terminologyCodeDisplay.test.ts`: authored display presence. `validator/tests/namedAnswerOptions.test.ts`: finite-domain display rejection. | Role choice default; finite-answer display rejection; manual identity/membership verification including recorded canonical limitation. |
| verify-loop | Existing kit reference cases/emission and trace mappings; native acceptance remains independently version-bound. | Verification and path obligations; conditionTrace/drop-one as recommended methods with equivalent proof permitted. |
| emitted-trees-are-ours | `tests/emit-writers.test.ts`: preflight, stale removal, disk hashes. `results/tests/produceCleanup.test.ts`: prune, retain and removal failure. | Manual full-set/integrity obligation; no claim hashes certify completeness. |
| produce-results | `results/tests/runProducer.test.ts`: generated is not an outcome oracle, case states. `persistedPair.test.ts`: MV identity/authored normalization. Existing extension opt-in mapping retained. | Setup default; manual actual outcome/error check. No new installed-engine or rendered-client claim. |

Changed files: `index.ts` adds the16 clause sets and two concrete methodology
anchors, corrects implicit-force/otherwise/drop-one/configuration wording, and
bumps the kit content version. `types.ts` makes clauses a nonempty tuple.
`authoring-kit.test.ts` replaces skip-on-absence with completeness/anchor checks;
the `verify-loop:kit-force-coverage` tests mutate every rule to absent/empty clauses
and reject invalid force, text and anchors. These are metadata integrity tests,
not a duplicate language suite. `query.test.ts` checks the exact clauses and
resolved obligations in every focused entry. Existing full export tests compare
every JSON/Markdown leaf, including all new clauses. No CRL/CEL example changed.
This ledger and reverse-map wording carry the bounded audit scope.

The delivered extension README now names schema 2.1. The initial test survey and
test-inventory.json retain their historical revision, source hashes and run counts;
the survey now explicitly points to this ledger for later changes. They are not a
current-checkout census. The audit metadata commit must use the literal phrase
`schema 2.1` in its scope as well as the matching schema, hash and content revision.

Reviews 665/666: plan findings were dispositioned before implementation. Native
code review found 0 critical/important/nit. External code review found 2 critical,
6 important and 4 nit; 7 accepted, 2 refined, 3 rejected with reasons recorded in
666-dispositions.md. Concrete corrections cover guard rejection, presentation
scope, mandatory tool context, output placement and emitted-path identity. Shared
manual anchors remain methods, not assertions of automatic semantic coverage.
Native follow-up on the applied corrections converged with 0/0/0. No unrun
external follow-up convergence is claimed. Full final diff: review 666.

Both real MCP smoke suites (`src/cli/tests/run-mcp-server.test.mjs` and
`packages/crl-vscode/src/mcp-server.test.mjs`) pin the updated schema and hash.
Verification: 172 kit tests pass; 365 owning tests pass with one existing skip;
32 extension MCP tests pass; core MCP smoke passes. The extension build generated
fresh core output and passed core/extension typechecks. The final core MCP run was
sequential after that build: an earlier parallel attempt collided with the build
clearing dist and failed before exercising the server. No new native clinical
acceptance or installed-release verification is claimed by this metadata change.

Relevant test changes are these metadata/delivery assertions only. Existing
owning cases and shared examples remain unchanged; no semantic tags lost their
assertions. Added tags: `verify-loop:kit-force-coverage`; no removed tags. Source
fidelity and method obligations remain manual even after the metadata tests pass.

## Maintenance — Markdown MCP delivery (655/656)

Baseline: `451be38f1fc33723cfe44eec12c1add689c5c52b`.
This is the maintenance baseline (last audited revision). The implementation
review diff starts at released `6ef4357a80f99a0e91a4ddb1639faad791889bef`;
the intervening maintenance delta consists of the release/docs/stamp rows below.
Target: `18799337ec6b91e91a4b1577c0e31a7f1b575714` (reviewed implementation). The next metadata-only commit stamps this existing revision. Kit schema `2.0` and canonical
content hash `e9870c0042e7cb2e76a66d10b0edc72056786e0a53ccb73dc417544c8753c8b2`
remain unchanged: this adds transport access to the existing Markdown export.
All changed paths since the baseline were reviewed, including the intervening
5.1.0 release corrections. No compiler, emitter, CRE, driver or clinical example
changed in that interval.

| Changed paths / owning assertions | Disposition |
| --- | --- |
| Root/core/extension package.json and package-lock.json | Not author-facing semantics: lockstep release versions only; dependency graph unchanged. |
| audit.json and this ledger | Metadata-only prior stamp reviewed; new audit will bind the tested transport change to an existing commit. |
| Core/extension README and TOOLING.md since baseline | Existing guidance sufficient: installation, versioned links, tool counts and retirement/migration wording corrected. New Markdown call documented with raw-text format, full-only scope, no file-write promise and audit requirement. |
| docs/authoring-kit.md | Delivery guidance updated; JSON response identity distinguished from canonical Markdown metadata. The full document is available without checking out or building CRL. |
| query.ts, types.ts and export.ts | Kit updated at delivery layer: optional explicit JSON preserves existing views; Markdown requires full and reuses the canonical renderer. The file-export audit gate stays intact; development reads expose honest stale metadata. Overview provides executable export arguments. No new language claim or canonical content change. |
| query.test.ts | `@kit verify-loop:kit-markdown`: actual overview arguments retrieve text byte-equal to the existing Markdown renderer. Four JSON rows preserve overview/full/search/entry responses. Six invalid format/view rows fail. Stale-audit control preserves visible mismatch in both Markdown and JSON; the existing file-export tests still reject stale stamps. These are transport/evidence safeguards, not a second semantic suite. |
| mcp/server.ts, core CLI and extension MCP tests | `@kit verify-loop:kit-markdown`: real stdio calls follow overview arguments and assert raw text equals the canonical exporter; malformed format/full combinations return tool errors. Both entry points exercise the same production handler. Description/schema advertise format. |

Tag delta: three owning `verify-loop:kit-markdown` tags added; no tags removed.
The public query result adds a Markdown variant; explicit JSON deliberately does
not echo format so its existing response remains unchanged. The renderer has two
production callers: gated file export and ungated read-only query. It is not a
top-level npm export. The owning export test asserts renderer/export byte equality;
the query stale-flag control also asserts the file-delivery gate rejects it.
The claim belongs to the existing verify-loop delivery guidance and this explicit
transport documentation; all existing examples and semantic assertions remain
unchanged. Existing native-execution and clinical-fidelity limits are retained.
Plan655 and code656 ran native Astra/high and external Opus5 (high plan, low code).
Native code review:0 critical/0 important/0 nit. External code review:1 critical/
4 important/5 nit; lead accepted2, refined4, rejected4 with checked reasons.
The exact invalid-format MCP call passed; the reviewer had conflated candidate
and root files for version claims. The concrete export-equality and stale-gate
assertions were added and rerun. No unrun external convergence is claimed.
Verification:135 kit checks across4 files, core4814 passed/32 existing skips,
extension1184 passed/3 expected failures, both typechecks and full real core MCP
smoke passed. The extension suite includes the bundled raw-Markdown MCP check.
Measured before the metadata stamp:JSON190461 bytes, Markdown179106 bytes.
Final stamped file/MCP byte equality is a release gate; full is deliberately the
complete document, while search/entry remain the focused retrieval choices.

## Maintenance — unified retrieval and audited baseline (642/643)

Baseline: `345af5782c61188b11de87b788aecf0276421f1a` (CRL 5.0.0,
kit 1.38). Reviewed content target: `451be38f1fc33723cfe44eec12c1add689c5c52b` (C1).
Schema: `2.0`; content hash: `e9870c0042e7cb2e76a66d10b0edc72056786e0a53ccb73dc417544c8753c8b2`.
The subsequent metadata-only commit (C2, identified by Git history) stamps that existing target.
Observed Git checks: target resolves as a commit; baseline is its ancestor; the clean C1 checkout built this exact pinned hash.
C2 changes only audit.json and this ledger. Final file/compiled-MCP equality receipts accompany the generated kit; no installed upgrade is implied.

Baseline provenance: `git diff 1231273e 345af578 -- packages/crl/src/authoring-kit`
is empty. Thus the 639-audited kit content is byte-identical at the released
baseline. The historical unreleased sentence below describes the state when
639 was written; release640/641 subsequently shipped those exact two payloads.
The new unified payload is reviewed as a transformation of their complete union,
not asserted to be the same bytes. Its source schema is 2.0.

Current operator intent: one kit, no CPG/PA/use-case selector; navigable reference
material supporting a comprehensive and correct computable representation of
L1 narrative and/or L2 semi-structured source. Format is revisable. Named rules,
examples and artifacts remain canonical; all former PA guidance stays available
with intent-based applicability, even before configuration exists.

| Changed scope | Disposition and evidence |
|---|---|
| authoring-kit/index.ts, types.ts, navigation.ts, query.ts | Kit updated: one full payload; generated complete index; stable IDs and authored aliases; overview/search/entry/full. Query tests observe plain-language and retired-spelling discovery, counterexample labeling, exact prerequisite closure, invariant anchor resolution, no-match/error behavior and complete-vs-focused identity. No claim that search replaces reading the referenced entries. |
| requirements.ts; referenceArtifactsEmit.test.ts | Kit updated: companion/import IDs and project configuration travel with each artifact. Existing validation/FHIR emission gate now uses precisely that served context, including named terminology and disposition vocabulary. The determination examples now use standalone mode with their authored Approve/Deny final leaves, aligning the configuration with the teaching instead of embedded mode. Thirteen artifacts remain; CRE and FHIR proof limits remain separate. |
| authoring-kit.test.ts | Existing guidance sufficient for unchanged semantic behavior: preserved actual-input equality, CRE cases, source-shape admission, force/verification/coverage and retired-form checks. Removed only selector/filter/old per-use-case hash assertions; replaced by unified identity/discovery tests. Historical pin history remains in Git. No owning behavioral claim was removed. |
| query.test.ts | New author-facing discovery assertions: `@kit verify-loop:kit-discovery` maps plain-language and retired spellings to current guidance. Other declarations check internal delivery integrity, malformed requests, complete index and audit boundaries; these need no separate CRL language claim. |
| src/index.ts, mcp/server.ts, core CLI and extension MCP tests | Kit updated: public retrieval API; old selectors produce migration errors; real core/bundled MCP tests exercise overview/search/entry/full, 13 artifacts and actual validation. emit_results.useCase is unchanged runtime behavior. |
| audit.json | New metadata-only audit identity, excluded from content hash. Content equality does not prove repository audit currency; future implementation-only changes still require review. |
| export.ts, export.test.ts, scripts/export-authoring-kit.mjs | Delivery integrity: explicit JSON/Markdown export refuses stale schema/hash stamps and modified content. Both files derive from the same canonical object; actual tested sources and proof limits are retained. These assertions add no CRL semantic claims. |
| concept-form evidence/quantification explanation | Kit updated: makes the existing charter §2/§3 completeness boundary explicit; its unimplemented spelling stays a #320 limitation. Existing cre/tests/publication.test.ts selected-datum membership tests observe known member/nonmember, missing/unknown operands, and unsupported non-Boolean guards. These tests do not establish broad collection completeness or clinical fidelity. |
| publication.test.ts (unchanged owning assertions; two added tags) | Kit updated: `concept-form:selected-datum-membership` tags known yes/no parameter rows; `concept-form:missing-evidence` tags absent/present-unknown rows. Rerun these existing assertions; no new parallel semantic suite. Completeness design limitation is a manually reviewed operator/charter requirement, not a claimed implementation feature. |
| packages/crl/package.json and package-lock.json | Test tooling only: declare already-resolved markdown-it14.2.0 directly for rendered export regression; no runtime dependency or compiler behavior changes. |
| dispositions request-kind wording; cpgActivityProfiles.test.ts | Kit updated: replace misleading inference wording with mapping from the authored request profile to FHIR kind. Existing table test covers CPGServiceRequest/ServiceRequest and CPGCommunicationRequest/CommunicationRequest (plus other existing rows); added `dispositions:authored-request-kind` tag without changing assertions. |
| crl-release skill | Release verification updated: successful audited file export plus canonical equality/audit-match through both installed MCP entry points. Development retrieval remains available with explicit stale audit metadata; no release performed here. |
| canonical kit skill and Codex entry point | Kit maintenance updated: baseline/target Git delta, old/new tags and assertions, renamed/deleted/shared inputs, untagged cases and implementation/config changes without test deltas. The coverage ledger remains authoritative. No duplicate behavior suite or automatic audit advancement. |
| docs/authoring-kit.md and TOOLING.md | Kit updated: delivery/migration contract and L1/L2 purpose. Manual review against operator intent and Boxwala terminology; not an executable clinical-fidelity claim. |

No compiler, CQL/FHIR emitter, CRE or engine implementation changed. No new
clinical or native-execution claims. Existing scoped gaps remain explicit in the
kit. Review642 accepted/refined retrieval and audit safeguards. Code reviews643,
646 and647 have complete prompts, responses and dispositions in the workspace's
discussion records. Native647:0 critical/0 important/0 nit. External647:0 critical,
4 important,4 nit, explicitly no blocking fault; lead accepted3/refined4/rejected1,
verified the concrete corrections and recorded the review iteration bound.
No unrun final panel convergence is claimed.

Final source verification: **234 passed across6 files** (kit, existing publication
and request-kind owners), **31 bundled MCP checks passed**, complete core MCP smoke
passed, full core/extension builds and both typechecks passed. Skill frontmatter
validation passed. Three new owning @kit tags label existing assertions without
changing their behavior. The stale-audit export was observed to fail before any
output was created; rendered placeholder loss has a known-bad control and passing
correction. Metadata stamping and final export/MCP equality are the next step;
new source is not released or installed merely by updating this ledger.

## Initial broader audit — 624–639

Source review and the grouped reverse mapping are complete, with explicit evidence limits. All300 originally discovered test files were read, including parameterized rows/helpers;639 adds a producer cleanup suite (301 total). See [reverse-claim-map.md](reverse-claim-map.md) for every substantive payload claim group and [survey-dispositions.md](survey-dispositions.md) for applicable, internal and legacy cases. The machine inventory records source hashes and execution separately.

Source kit1.38 remains unreleased; installed4.123.0/kit1.37 is unchanged. This audit does not recertify native engines, installed clients, rendered questionnaires or clinical fidelity. Those limits are mapped explicitly rather than counted as passing source tests.

The inventory links118 primary test declarations to stable `@kit` claims, plus
four extension-owned assertions. Final639 added40 reviewed declaration tags
across21 files; a byte comparison verified those edits only insert comments.
Parameterized declarations retain their existing rows and evidence limits.
Examples reuse the owning inputs described below; tags do not create a second
behavior suite or turn internal/legacy cases into recommended authoring.

### Final corrections — 639

- Empty disposition options produce a warning and disable disposition checks; corrected rule, all invariant clauses, methodology and model. Owning config/validator tests retain actual input `{ options: {} }` and are tagged.
- Producer cleanup tests cover complete generated-directory replacement, rejection of `prune:false`, and visible removal failure. Custom files inside generated output are replaced; authored siblings remain outside the output boundary.
- Linked TOOLING/USER_GUIDE now describe reproducible dates, shared catalog versions and supported prepared imports accurately. MCP date/capability inputs remain supported; explicit date has precedence.
- Extension-owned opt-in and MV flag gate assertions are linked/tagged separately from the CRL census; source assertion inspection does not claim an installed-client run.

Review638:0 critical,1 important,0 nit; accepted. Review639 first round:0 critical,2 important,0 nit; both accepted and corrected. Final verification and follow-up review recorded below. Native GPT-6 Astra/high, crl-emit-v0.1.0; external unavailable after two624 failures.

Final639 verification: **244 passed,0 failed,0 skipped across10 files**; TypeScript and complete MCP smoke passed in isolation. Native follow-up review found0 critical/important/nit and closed both findings. CPG contentHash remains `ed833359fba7a0efb09af8ddd291c404b5401424bba03873913c8ceb3141e5c9`; PA contentHash is `cb36c1692d48a3300e1aa778c10e1f10892a88ea22ac16da074a647e73e78f6d`. These are payload content hashes, not serialized-file SHA256.

### CQL, FHIR, CRE and reference corrections — 637

Reviews631/633/635/636 accepted25 findings (0 critical,19 important,6 nit).
Code review637 found0 critical,0 important,1 nit; both path-description corrections
were applied. Native GPT-6 Astra/high used crl-emit-v0.1.0; external arm unavailable.

| Claim / consumer | Owning evidence and actual observation | Limit |
|---|---|---|
| MCP emission success / parameters | terminologyIdentifierCollision and emitCQL-parameters CQL suites: non-narrative failure and authored parameter declarations | success is required; returned text is inspectable, not certified |
| MCP FHIR dates / identities / imports | reproDate, closureOrchestrator, membershipPublication, namedAnswerClosure FHIR suites | missing publishable date errors; catalog versions differ; prepared imported bindings resolve. JSON/CQL text, not native |
| dispositions rationale | activity.test.ts and reviewed activity emitter: own because description or name | no automatic concept-meta rationale propagation |
| publication-selection:local-source-tie-preference | validator/publication.test.ts explicit Height local+finite Observation source | new control failed before warning-predicate fix; now no errors/warnings. Selector behavior remains owned by publicationSelection tests |
| value-type repair guidance | lowerLocalCodes, reductionShape and useSiteType owning suites | retain typed refusal without prescribing existence/Scalar migration. Legacy positive shapes remain internal |
| CRE projection / foreign delegation | cre/publication.test.ts off-path failed publication omitted; foreign delegation refused | no authoritative conceptTruth row does not establish pause. Existing supported local delegation/imported operands remain distinct |
| decision-composition:arbitration | shared reference CRL/CEL, eight exact CRE output arrays | new X=false,Y=true,severe=false case denies; deleting severe conjunct fails owning test (637-arbitration-mutation). No native run |
| reference project context | referenceArtifactsEmit: real project validation for every artifact, appropriate PA config including EIU, actual dependency closure | declaration admission/emission distinct from native and clinical fidelity |
| emitted tree failure / output layout | MCP smoke checks no output root on parse failure; CLI paths include src | path equivalence, not byte identity or transactional writes |
| legacy collector order | collectCaseFeatures local/foreign same-name branches in both orders | legacy collector regression, not current imported publication semantics |
| review flags / disposition mode / chaining | existing flag/config/disposition checks and reviewed source | category is not authorization; standalone finality not bypassed by config; shared determination reuse valid, foreign publication delegation limited |

Final latest-per-file validation: **603 passed,0 failed,0 skipped in31 files**.
TypeScript and complete MCP smoke passed. Per-file reports/tested-source hashes
are preserved in637-execution.json and the inventory. Source kit1.38 is unreleased.
Both assembled payloads were reviewed. The subsequent638 reverse map and639 corrections complete the initial grouped survey; release/native gates remain separate.

### Grammar and provenance corrections — 632

Current intent: teach admitted syntax and preserve faithful narrative attribution.
Parser recovery and zero coverage/error counts cannot supply that evidence alone.

| Tag / consumer | Owning evidence | Observation and limit |
|---|---|---|
| `source-representation:field-order` | `ast/tests/concept-body-order-independence.test.ts`; shared `sourceOrderExample.ts` | Complete selected Patient-age declaration prepares without diagnostics; reordered source fields preserve the AST; dedented projection remains in the source; concept-only trailing lines fail. Kit embeds the exact declaration. No native execution claim |
| `library-scoping:declaration-syntax` | `ast/tests/library-and-include-structure.test.ts` | Required library, rejected library/include version clauses; include negative has a valid required library so the rejection is specific. Existing ordering cases own header/include structure |
| Positive syntax evidence | `ast/tests/parseInput.ts` and builder positive-fixture tests | Rejects lexer/parser diagnostics before building. Two malformed inputs prove the helper catches recovery.27 previously recovered fixtures repaired; this does not validate their legacy semantics |
| `provenance-source:excluded-text` | `provenance/tests/canonicalize.test.ts`, footnote criterion input | Successful canonicalization excludes footnote text and reports excluded-part-text. Source completeness requires reviewing that warning; source-fidelity adjudication remains manual |
| `provenance-source:coverage-is-not-fidelity` | `provenance/tests/generate-loop.test.ts`, intentionally incorrect20-byte source span plus ignored denial | Coverage clears but item-text-drift error and waiver-ignored-span review remain, including after merge. This is an explicit counterexample, not a positive attribution recipe |
| Correspondence eligibility / verification note and MCP | `provenance/tests/correspondenceCheck.test.ts`, `generate-disposition-path.test.ts`; reviewed production branches | Frozen identity and grounded produced paths required. Pauses/no-produced-action and unfrozen cases remain unchecked; full gate can fail. Existing legacy fixtures establish provenance mechanics, not clinical or native correctness |
| Waiver priority / worklist severity / judge and MCP | `provenance/tests/validators.test.ts`; reviewed authoredKind classifier and MN-keyword severity branches | Routine labels are hints; manual-review/warning do not fail the error count but retain review obligations. Truth of the waiver label is manual evidence |
| Derived-from enforcement / verification note | `provenance/tests/derivedFromResolution.test.ts`, `derivedFromPolicy.ts` | Enforced state is true; transition-window teaching removed. Source integrity is distinct from source fidelity |

Read-only reviews629/630 accepted all12 findings. Corrected44-distinct-file run had
916pass/3fail/9skip; stale ValueSet expectation and two payload-pin failures were
fixed, then112pass/0fail/5skip in affected builder/library/kit follow-up. TypeScript
build and complete MCP smoke passed. Final latest-per-file results: 44 files, 921 passed, 0 failed, 9 skipped;
source hashes and individual reports are recorded in632-execution.json; no installed or native-engine result is claimed. Broader
mapping and remaining test survey are still prerequisites to release.

### CEL and library scope corrections — 628

Intent: current selected answers retain unknown; resource identity is distinct
from answer value. Logical declaration scope must be explicit to an AI author.
Plan review627 and CEL audit626 accepted these corrections; code review628 tracks
final verification. Source kit1.38 remains unreleased.

| Tag / consumer | Exact owning evidence and input | Observation and limits |
|---|---|---|
| `cel-cases:nonmember-warning` | CEL `localMembershipWarning.test.ts`, warning-not-error case, membership CEL fixture | Well-formed wrong local codes warn and remain authorable; diagnostic explicitly avoids false-answer teaching. The legacy fixture's outcome expectations are not asserted here |
| `cel-cases:authored-nonmember-preserved`, `:malformed-code-rejected` | CEL `derive-local.test.ts`, authored-code mutation and empty-code mutation of DME input | Authored valid coding appears in emitted data; malformed token produces error and no matching resource. These are coding/diagnostic assertions, not native outcomes |
| `cel-identity:repeated-reference`, `:patient-exception`, `:ambient-encounter`, `:normalized-collision`, `:cross-case-reuse`, `:distinct-instances` | CEL `identityDiagnostics.test.ts`; `graphFrom`/`fact` and exact named cases | Changed date/intent does not create new identity; repeated Patient refs emit one Patient; Encounter/normalized collisions diagnosed; reused fact in two cases has different ids; two separately named instances produce two ServiceRequests. Other identity diagnostic helpers do not prove whole clinical validity |
| `cel-quantity:unit-required`, `:unit-bearing-literal`, `:nonempty-unit` | CEL `numericValueRules.test.ts`; shared `quantityExample.ts` declaration/fact plus owning context | Missing/blank unit errors;90 'kg' avoids numeric-shape errors. Kit embeds exact declaration and fact excerpt; policy adds library L. Existing kit gate validates the declaration. Integer/coded legacy companion declarations are not delivered examples. This is not UCUM validation, dimensional compatibility, full CEL validation or native BMI evidence |
| `library-scoping:package-discovery`, `:project-boundary` | `imports/tests/registry.test.ts`; four new manifest/location rows and existing nested-package row | Top-level plain/scoped `crl.libraries` packages discovered; missing manifest and nested node_modules not discovered; nested package excluded from parent project. Registry evidence, not execution |
| `library-scoping:explicit-package-priority`, `:implicit-local-priority`, `:package-visibility`, `:aliases-unsupported`, `:package-owner-isolation` | `imports/tests/preparePublicationContext.test.ts`; matching named cases and generated package/local fixtures | Asserts actual owner/origin or unresolved/visibility diagnostics. Same-name package/local shadows are boundaries to avoid, not recommended architecture. No native execution |
| `library-scoping:criterion-local` | `imports/tests/criterionMultifile.test.ts`, qualified criterion misuse fixture | Known foreign local criterion yields criterion-misuse; does not require an external-package include. Concept/criterion name collisions have both ordering rows in the same file |
| `cel-cases` omission boundary / MCP `run_decision` | Existing `cre/tests/publication.test.ts`, determinate disjunction versus ordered unknown branch | OR true/unknown can approve; earlier unknown ordered branch pauses. Already mapped under guard-or-vs-sibling-or. No duplicate kit truth-table suite added |

Library-scope example reuses the existing exact `answerExample.ts` library/terms
closure with the imported-answer owning test; it does not purport to demonstrate
package installation. Package boundaries are diagnostics guidance backed by the
owning generated fixtures. Native outcomes, human policy fidelity and deployed
client behavior are outside this batch's evidence.

MCP partial-emission description is supported by inspection of `emitFhir.ts`:
failed derive returns no resource while the caller continues collecting other
resources. The identity suite tests skipped-reference diagnostic handling, not
every possible partial-emission cause. This is source-reviewed behavior with a
remaining exact owning-assertion gap; do not label it native or fully verified.

Baseline 60e0cd0c; source kit 1.38 remains unreleased. The initial discovery now
includes **300 tracked test files**, including CLI and native checker tests.
[test-survey.md](test-survey.md) and [test-inventory.json](test-inventory.json)
record discovered declarations, source hashes, runner membership and unreviewed
areas. This is discovery, not a completed semantic census. Parameter tables,
helper assertions and documented native entry points still need explicit review.
Inspection and execution are separate: a native test skipped for a missing jar
does not gain runtime evidence from its passing registration sibling.

### First corrected claims

Current intent: independent final selection after producer-owned operations,
preserve selected false/unknown, explicit equal-time policy, and classify a
selected coded answer. Basis: north star assembly model, operator's pattern-owned
behavior clarification, and the #320 selection/membership contracts tested below.

| Tag / kit consumer | Actual input and owning assertion | Evidence and limits |
|---|---|---|
| `concept-form:publication-admission` / typeAllowlist | `emit/tests/publicationProgram.test.ts`: “refuses unsupported %s”; Scalar, Condition, string, empty producer and legacy selector mutations of explicit Answer | No descriptor, one error, lookup fails. Grammar vocabulary is not an execution allowlist. This kit's selected concepts recommend Observation; Patient/ServiceRequest are source types. Other supported Quantity/coded/age forms retain their separate evidence |
| `publication-selection:syntax` | `ast/tests/shape-reduction.test.ts`: plain selector and authored prefer-local tests; exact `line`/body strings | AST has equalTime `error` or authored `preferLocal`; syntax only |
| `publication-selection:newest-value` | `cre/tests/publication.test.ts`: “newer false wins independent of order”; both reference orders | Selects New and produces Deny. `selectionExample.ts` holds the actual policy, decision, fact and CEL builders. The delivered CRL/CEL pair is exactly the non-reversed test input; the generic kit gate also executes it. CRE, not native `$apply` |
| `publication-selection:newest-unknown` | Same file: “newer unknown displaces old true”; dated Old/New facts | No activity, blockedUnknown true, selected fact New, emitted newer Observation lacks valueBoolean. The test deliberately supplies Deny as an unmet oracle; that oracle is not taught as the expected outcome |
| `publication-selection:single-undated` | `emit/tests/publicationSelection.test.ts`: “selects one undated %s record”; false and unknown resources | Exact resource retained for both rows; pure selector evidence |
| `publication-selection:equal-time-error` | Same file: “does not merge equal-time records…”; agreeing/disagreeing values and every order | `publication-ambiguous-selection`, not a value merge |
| `publication-selection:local-tie-only` | Same file: authored local preference, older-local/newer-source, and multiple maximal locals tests | Unique local wins at equal latest time; newer source wins over older local; two latest locals still fail. Each helper checks permutations |
| `publication-selection:incomparable-validity` | Same file: “does not treat %s versus %s as an equal-time tie”; calendar overlap plus unsupported comparison rows | Fails as incomparable, not a tie. These unit rows do not establish arbitrary precision support |
| `publication-selection:undated-competition` | Same file: three undated competition/repair tests | Additional dated answer cannot repair undated competition; correcting actual validity can |
| `publication-selection:invalid-input` | Same file: malformed validity table and repeated contributor/input identity table | Invalid input fails even when another row is newer; duplicate identity is scoped to a contributor. Same input in different contributors remains distinct (separate existing tests), not blanket deduplication |
| `named-answer-options:domain-coding` | `emit/tests/publicationMembership.test.ts`: “ignores foreign/display/version codings…”; both coding orders | Recognized yes plus foreign no remains true; adding recognized no errors; no domain coding errors. Display/version do not decide membership |
| `named-answer-options:selected-record-only` | Same file: “does not interpret an older losing value”; older unrecognized and newer yes | Selects newer yes, then produces true. Does not excuse malformed carrier/identity/validity |
| `produce-results:generated-is-not-an-outcome-oracle`, `:case-states` | `results/tests/runProducer.test.ts`: synthetic clean Questionnaire and each non-generated state | `generated` classifies returned form presence; no activity assertion. Non-generated cases carry reasons. Synthetic classification does not prove native behavior |
| `produce-results:mv-pair-normalization` | `results/tests/persistedPair.test.ts`: “drops QuestionnaireResponse.authored…” | Written MV pair lacks run-authored time; do not treat it as a complete interactive request. No client interaction is executed by this unit test |
| `review-flags:phase-vocabulary`, `:required-direction`, `:optional-issue-reference` | `flags/tests/flagVocab.test.ts`: complete tag/category table, missing direction failure, all eight optional-ref rows | Four extraction tags and four validation types; fidelity-defect requires direction, issue ref is optional. Phase is distinct from actor identity per flagVocab's workflow contract. Preservation and authority to judge customer intent are manual workflow requirements, not conclusions from these tests |
| `review-flags:gap-pointer-required-reference` | `validator/tests/metaTag.test.ts`: missing `@gap-filed` ref errors | Filtered metadata diagnostic only; legacy fixture is not a positive selected-concept example. The delivered Renal Function gap-pointer snippet is validated by the existing kit example gate |

Removed four duplicated flag/metadata behavior checks from the kit suite. Negative
direction and gap-reference assertions already belong to the flag and metadata
validator suites. The optional-ref check moved to the flag suite and now validates
all eight types both with and without ref rather than merely inspecting five registry entries. Positive
gap-pointer authoring remains covered by the delivered-example validation gate.

Validation of this slice: isolated released emitter plus audit changes; TypeScript
build and 495 tests across 24 files passed, plus the complete MCP smoke. Review625
found and closed two gaps: share the concrete selection case as well as its builders,
and test optional references both present and absent. The affected209 tests across4
files passed afterward; delivered kit hashes were unchanged by those fixes. Exact
per-case outputs: tmp/625-vitest.json and tmp/625-followup-vitest.json; MCP log:
tmp/625-mcp.log. Native review converged; external review was unavailable after
two internal errors. No fresh native execution is claimed. The
optional native selector test requires CRL_PUBLICATION_CQL_ENGINE_JAR and its
matching driver configuration; it was not included in this command. The results
orphan symlink test can return early when the OS refuses symlink creation, so its
passing status alone is not proof that symlink rejection executed.

Further inspected areas have candidate mappings, not completed coverage:
ServiceRequest and Quantity source bounds; import visibility; all results tests;
flag workflow vocabulary; native checker false-positive defenses. The remaining
survey must cover both complete payloads and all applicable tests before release.

## Earlier correction evidence

Initial adoption of `crl-kit-update`, 2026-09-08. Diff baseline: CRL v4.123.0,
`8f62a14a99aa3823fc3c54fb47a2d5fa4009604c`. Current audit covers the kit correction
and shared answer example in this change. **The complete CRL test census is not
finished.** Inventory command `rg --files packages/crl -g '*test.ts' -g '*spec.ts'
-g '!node_modules' -g '!dist'` found 294 TypeScript test files. CLI .mjs tests and native acceptance harnesses
are additional inventory work; this is a file count, not a count
of reviewed cases or assertions. Untagged tests remain unreviewed, not excluded.

Intent basis: operator instructions for named ValueSet answer bindings, optional
negative exceptions with warning, presentation separate from concept identity,
null-preserving decisions and native `$apply` as execution authority;
`docs/named-answer-valuesets-and-presentation.md`, `docs/CRL-NORTH-STAR.md`.
Existing tests are measured evidence and are subject to correction.

Paths below are relative to `packages/crl/src`. Each `@kit` tag points to the
owning behavioral test, not a duplicate kit implementation.

| Claim | Owning test and actual input | Asserted observation / limit | Kit consumers | Status |
|---|---|---|---|---|
| `named-answer-options:finite-domain` | `validator/tests/namedAnswerOptions.test.ts`, “accepts a finite named answer domain without per-code positive markers”; `question()` | No answer-options diagnostics for the finite list and negative exception. This test filters to that diagnostic family; it does not establish complete validation or execution. | named-answer-options; pa-answers-not-records | Verified bounded assertion |
| `named-answer-options:all-qualifying-warning` | Same file, “warns without failing when no negatives are declared, even without a consumer”; `question("")` | No answer-options error; `answer-options-all-qualifying` warning. | named-answer-options | Verified bounded assertion |
| `named-answer-options:retired-syntax` | Same file, “removes inline answer lists and the former named spelling”; mutations of `question()` | Both removed spellings fail building. Invalid inputs are rejection examples, never positive teaching. | named-answer-options; pa-answers-not-records | Verified bounded assertion |
| `named-answer-options:imported-classification` | `fhir-emitter/tests/namedAnswerClosure.test.ts`, “uses an imported answer vocabulary in CQL, FHIR, CEL and CRE (publication=%s)”; `authoring-kit/answerExample.ts`, `source(true)` and legacy mutation | CQL emits with classification refusal, FHIR has the offered systems and owned code, CEL resolves positive/negative codings, CRE produces Met/Unmet/pause. Only the `true` row supplies current teaching; the legacy row is not a recommended publication form. No native `$apply` execution in this test. | named-answer-options; named-answer-reference CRL/CEL and terminology dependency | Verified bounded assertion |
| `concept-presentation:emitted-text` | Same owning test/input; presentation in `answerExampleSource()` | Decision input contains authored text and description extensions. Does not prove native display of description. | concept-presentation; named-answer reference | Verified bounded assertion |
| `concept-presentation:overlap` | `emit/tests/presentation.test.ts`, “rejects overlapping decision and criterion contexts even inside one declaration”; `head + base + scoped declaration` | `presentation-overlap` diagnostic, including one declaration whose selectors overlap. This row does not certify co-occurring fallback-wording comparison; that claim also relies on the linked presentation design and emitter source inspection. | concept-presentation | Verified bounded assertion |
| `branch-guards:whole-publication-expression` | `fhir-emitter/tests/membershipPublication.test.ts`, “preserves a whole publication condition and its inputs: %s”; three guard rows and their fixture/config | One `text/cql-identifier` condition bound to a named CQL definition with no Coalesce, two dependency inputs; tests direct publication and traversal through a criterion. FHIR structure only; does not prove native pause. | branch-guards; criterion; decision-composition; docs/decision-shapes.md | Verified bounded assertion |
| `branch-guards:priority-exclusion` | Same file, “preserves the same compound failure boundary in first priority exclusions”; selected Photo/Answer fixture | Successor exclusion is `not (<whole prior expression>)`. FHIR structure, not native execution. | branch-guards; docs/decision-shapes.md | Verified bounded assertion |
| `guard-or-vs-sibling-or:unknown-order` | `cre/tests/publication.test.ts`, “distinguishes a determinate disjunction from an earlier unknown ordered branch”; Answer missing, Other true | Combined OR produces Approve; ordered sibling guards produce no activity and mark the first branch blockedUnknown. CRE evidence, not a native run. | guard-or-vs-sibling-or; docs/decision-shapes.md | Verified bounded assertion |
| `guards:publication-boundary` | `cre/tests/publication.test.ts`, “makes the same-library publication activation boundary explicit (publication=%s)”; legacy + optional unused publication | Missing legacy action guard yields error/no activities with a publication, but legacy no-publication case yields Deny. This is a limitation, not desired semantics or a pattern to copy. | guards; docs/decision-shapes.md | Verified bounded assertion |
| `cel-cases:missing-local-membership` | `cre/tests/localMembership.test.ts`, “an AUTHORED-code local fact with no derivable base fails the run LOUD…” and “a BARE local fact in a real project with no base ALSO fails loud…”; existing fixtures/helpers | Both fail loudly; no name-based fallback for these local-code inputs. Does not claim every non-local form checks membership. | cel-cases; verifyLoop; MCP descriptions; north star | Verified bounded assertion |
| `branch-guards:publication-error-boundary` | `cre/tests/publication.test.ts`, “keeps a true OR sibling from masking an evaluated operand failure” and “does not cross a failed first: prerequisite to a later true activity or otherwise”; existing ambiguous-selection inputs | An evaluated error is not hidden by a true alternative or later branch; distinct from an unknown pause. CRE evidence only. | branch-guards | Verified bounded assertion |

## Example synchronization

`answerExample.ts` contains pure CRL/CEL fixture data and the source builder;
the owning behavior test and kit assembly import it directly. The delivered
example is exactly the publication=true input, its imported terminology and
its CEL including a missing-answer pause. `ANSWER_EXAMPLE_BASE` is required project context. Editing the shared
input changes what the behavior test executes; no second copy is maintained.
The kit/reference packaging suite separately verifies the delivered closure.

The mixed mammography/representation preview is withdrawn from the kit. Its old
fixture remains a legacy validator regression, not a recommended example. The
supported BMI/threshold and uncoded-age declarations now live in the shared
`PUBLICATION_REFERENCE_CRL` constant, with synthetic decisions keeping those
dependencies in the emitted closure. The kit's emission gate executes that exact
source; it does not claim whole-artifact native execution. Missing presentations
remain legal warning/fallback examples, not proof of authored question wording.

## Scalar teaching correction (review 622)

Scope: both payloads, all positive CRL examples/reference artifacts, affected
normative/judge text, and active charter wording. Compiler Scalar/default paths
remain #320 retirement debt. RecordSet history, arbitrary composition/collection
operations and publication action-menu guards are not replaced by this kit edit.

| Tag | Shared input / owning assertion | Bounded claim |
| --- | --- | --- |
| `concept-form:local-answer-pause` | `PA_DETERMINATION_REFERENCE_CRL/CEL`; kit CRE test asserts all three cases pass | Explicit true approves, false denies, missing predicts pause |
| `chaining-necessity:local-delegation-pause` | `SOURCE_DELEGATED_DECISION_REFERENCE_CRL/CEL`; five CRE cases plus delegated-Deny trace assertions | Bare same-library delegation preserves its path and unknown-input pause prediction; no foreign-delegation claim |
| `decision-composition:arbitration` | `DISPOSITION_ARBITRATION_REFERENCE_CRL/CEL`; eight cases with exact outputs for every case | Explicit negatives in both overlap cases, false-dominant conjunction with other inputs absent, and wholly missing input; CRE only |
| `bmi-publication:kit-finite-source-and-missing` | `cql-emitter/tests/bmiRetirement.test.ts`; extracts actual terms/BMI concepts from `PUBLICATION_REFERENCE_CRL` | CQL/FHIR emission and three CRE outcomes: high BMI approves, a newer lower weight denies, missing height pauses. Existing subsection hash is unchanged; historical native evidence is not a fresh run. |

All source constants are consumed directly by the delivered kit and the owning
tests. The admission gate is a packaging check using `publicationAdmissionReason`;
it rejects omitted shape, explicit Scalar and a Record marker without reduction.
It does not substitute for running the examples. Every remaining CRL reference
must validate and emit without an exemption. Withdrawn delivery tests and reasons
are recorded in discussion 622; compiler regression tests were not deleted.

The revised inputs pass all 81 kit checks and the complete MCP smoke in the isolated checkout. The three migrated companions pass 15 cases, and every remaining CRL artifact emits. After the exact-output assertion fix, all 55 checks in the affected kit suite pass; the 22 BMI retirement checks also pass with the renamed shared reference and unchanged native-evidence hash. Discussion 623 records commands and source hashes. Prior 621 counts below describe the earlier revision only.

## Manual evidence and remaining work

- Genuine shared determination versus independent lookalikes: manual source and
  ownership adjudication. `chaining-necessity` and its judge must agree; no test
  can establish that two customers mean the same clinical rule.
- Initial channel survey found and corrected stale selected-shape/source scope,
  PA inline answers, action-guard assumptions, compound-emission generalizations,
  CRE fallback wording and completion-versus-pause language. Both assembled use
  cases and the MCP description copies are in scope.
- Historical621 census work is completed by the301-file inventory and reverse map above. Manual clinical/source fidelity and explicitly listed native/installed gaps remain obligations; this is not comprehensive runtime certification.
- A wording/hash/synchronization test is packaging evidence, not behavioral
  evidence. Historical engine stamps are not fresh native execution.

Verification: isolated checkout of the diff baseline plus this kit patch, with
`fhir-emitter/decision.ts` unchanged (Git blob
`60eef8f6801ad438a407dbbed63a7c45cdb410f5`). Core build passed; 360 tests in
10 targeted files passed; the complete `run-mcp-server.test.mjs` smoke passed.
The targeted files are the kit suites and the owning suites listed above, plus
`fhir-emitter/tests/decision.test.ts` and `selectedPublication.test.ts`.
Initial main-checkout results included unrelated paused599 emitter work and are
not used for these verified labels. No fresh native engine run is claimed.
After the final verification-legend correction, the 109 affected kit/example
checks and MCP smoke passed again. Commands and logs are recorded in discussion 621. Refresh this ledger's evidence when a mapped assertion, input,
configuration or intended behavior changes; do not retain a verified label on
an invalidated mapping. Source kit 1.38 is unreleased until the release gates run.

### Security follow-up source review 898

The 2.20 delta also includes session.ts selecting its default engine with the captured environment; session.test.ts adds the no-override cache/path/hash assertion. Existing native-apply-session and native-execution teaching is sufficient. spawn.test.ts compares source acquisition identity to cli-build.json (internal provenance consistency). The native-acceptance session helper is rebuilt against the new engine; no Java helper source change. Runtime delta, toolchain, HTTP/XSLT qualification limits and BOM annotation version are documented explicitly. These are provenance/qualification changes, not changed clinical or language semantics. No owning @kit assertion was removed. Native six-step and typed four-step source controls passed; installed receipts remain separate. External review findings and dispositions are in discussion898.
# Medical Review flag lifecycle maintenance (pending source delta, 2026-10-08)

Baseline audited content349c245a5a6d7e9b8f5a0c3cefaa27cd88939518, schema2.28/hash105ddb71fd9588e9ec0a72fdab730e14af14a4c372b1353e471364b7f5015652. Target is uncommitted source against cb4dd54e6fea8cf359663956a93b8121ae82662a, schema2.29/hash957a1a77f85ec9740c29fdf262eaaccaea9f9d7ee7876129e53484a560bff055. Prior audit stamp retained; delivery/export is not claimed.

| Disposition | Changed inputs and exact evidence | Scope and limits |
|---|---|---|
| Kit updated | review-flags rule and automation clause: Answer creates separate open validation/other answer with original Description under Question: and Answer: header, then resolves original KE; Ignore resolves KE only. flagWorkflowStore.test.mjs preserves original metadata, tests creation/resolve failures, version retry, collision refusal, and real vocabulary edit eligibility. flagWorkflowHost.test.mjs executes Answer/Ignore, actual local submit, full answer edit/correlation preservation, hidden correlation rows, delete consequence, stale intents and persistent partial-save warning. flagActionDrawerHtml.test.mjs checks open Answer/Ignore, resolved Reopen and no KE edit/delete. | Operator explicitly requests replacement lifecycle and local MV creation. MCP KE authoring write capabilities remain separate. Optimistic existing MV ownership boundary is not cross-process CAS. Unsupported hard-link filesystems refuse Answer with actionable message and original open. |
| Kit updated | navigation adds Answer/Ignore aliases; retired search words point to corrected entry rather than positive retired teaching. authoring-kit.test.ts pins schema/hash; query.test.ts checks entry/navigation/content contracts. | Owning165kit tests pass; source kit is not installed/released. All reference artifacts unchanged. |
| Not author-facing | flagWorkflowStore hard-link exclusive publication, revision hashing, cleanup and host busy/policy guards; source-only doctrine comments and agentChat local failure result; label-script existing-issue maintenance wording. | Internal recovery mechanics, not language changes. Existing GitHub utilities remain separate; no MV creation caller. |
| Existing guidance sufficient | Stable flag ID/anchor/Description store, MCP creation/status and evidence ownership retain existing reviewed behavior. | This slice changes human MV controls, not clinical eligibility, authored CRL or native determination behavior. |

Changed paths are recorded completely in discussion1010, its diff and new files, with additional kit before-state tmp/mr-flags-kit-before.md; startup pane ordering and operator-dirty fixture are separate. Four owning extension suites218tests pass, core/extension build/types pass,165kit tests pass. Source rendered Edge receipt verifies Answer/Ignore intents, KE read-only and MV edit; actual host/store tests provide write evidence. Installed VSIX and release acceptance remain unexecuted. Code review round2 pending; no completed audit claim.
# Medical Review direct wording maintenance (pending source delta, 2026-10-08)

Audited baseline349c245a5a6d7e9b8f5a0c3cefaa27cd88939518, schema2.28/hash105ddb71fd9588e9ec0a72fdab730e14af14a4c372b1353e471364b7f5015652. Target is uncommitted source against cb4dd54e6fea8cf359663956a93b8121ae82662a, schema2.29/hash9f34860b3ebd93f55a7a0f4017cfde319f49901e3c71d13d60f46eba66f9ea49. Prior audit stamp retained; no source audit, installed delivery or release claimed. This updates the preceding pending flag-only identity.

| Disposition | Changed authority and exact evidence | Scope and limits |
|---|---|---|
| Kit updated | shared-wording-editing and mv-wording-patches: operator expressly requires direct owned CRL/generated FHIR Save with optional best-effort KELP coordination and no KE-agent run. mvDirectEdit.test.mjs checks emitted text/description, pass-only demotion, failure/note/history preservation, shared imported local owner, broken/multiple-policy refusal, missing/extra/publication drift refusal and no live writes during planning. mvScopeCoordinator.test.mjs and mvEditTransaction.test.mjs cover real Git/bare remote commit/outcome/ownership, recoverable publication and exact baselines. | Local complete candidate compilation and recoverable publication are distinct from KELP network execution, native runtime correctness and renewed medical approval. Single independent local policy and pinned metadata remain current limits; KELP is optional. |
| Kit updated | Existing routeCards legacy proposal helper remains history; explicit Withdraw preserves original evidence and refuses changed records. New tree saves create direct-edits receipts. | Legacy pending/unreadable gate remains; no automatic supersession or handoff/KE rerun for new Save. Host/UI source integration review1014 and actual rendered/native direct Save/Restart acceptance pending. |
| Existing guidance sufficient | Neutral method mapped composition, inference, Criterion, case authoring, partial-answer and native evidence rules are unchanged by question wording/local flag lifecycle. No reference artifact rewritten. | In-play native execution/medical acceptance distinctions remain required; current kit source is pending rather than silently accepted as audited. CPGTaskRequest remains a separate unfinished requested migration. |
| Not author-facing | Captured import package snapshot, per-operation compile cache, Git dirt inventory, journal idempotence/phase-only historical inspection, per-entry recovery diagnostics and shared host correlation constant. | Internal mechanics; full current-source and candidate validation remains fail-closed. No cross-process atomicity or universally refreshed native result claim. |

Source kit168owning tests pass after wording update. Most recent intermediate8extension suites138pass, following earlier harness-only failures now corrected; further final retention/operation fixes are under current10suite rerun. Actual source-rendered flags Edge receipt proves repeated-answer, newest deletion and empty-title fallback; direct host/interactive acceptance not established by that receipt. Plan1011, core1012, coordinator1013, flags1010, host1014 contain complete change descriptions/input/diffs/findings/dispositions. All five-round limits respected; bounded findings corrected without a sixth review, no formal whole-slice panel convergence claimed.

# Medical Review answer CRUD maintenance (pending source delta, 2026-10-08)

Audited baseline349c245a5a6d7e9b8f5a0c3cefaa27cd88939518, schema2.28/hash105ddb71fd9588e9ec0a72fdab730e14af14a4c372b1353e471364b7f5015652. Target is uncommitted source against cb4dd54e6fea8cf359663956a93b8121ae82662a, schema2.29/hash8415752bbdc0ca6c5803248c7d45e3c3b329a1fe2033d7a0e5b41fbed49b8da3. This supersedes the preceding pending wording-only identity. Existing audit stamp retained; no completed audit, export, installed delivery or release claimed.

| Disposition | Changed authority and exact evidence | Scope and limits |
|---|---|---|
| Kit updated | terminology-forms and shared answer example add optional member description, CRL terminology ownership, associated ValueSet/local CodeSystem CRUD and independent per-question classification. namedAnswerDescriptions.test.ts checks compose/expansion standard extension, CS definition, both merge orders, conflicts, external VS-only and existing CS metadata. terminologyEdit.test.ts checks lossless literal/token edits, BOM/Unicode/CRLF, repeated system groups, CRUD/classifications and refusals. namedAnswerClosure.test.ts verifies the shared example across emitted artifacts. | Existing finite-domain and classification semantics retained. No external CodeSystem manufacture; opaque/nonlocal vocabularies are read-only. Member coding identity cannot change during update. |
| Existing guidance sufficient | Mapped neutral method0.1.1 clauses retain source fidelity, per-concept qualification, author/client/native evidence distinctions and full artifact regeneration. All reference artifacts unchanged. | This is tooling plus synthetic acceptance; no customer policy binding, independent clinical acceptance or full pipeline run. |
| Not author-facing | answerEditing.ts ownership resolution, multi-file overlays, saved CEL impact receipt and existing direct-edit publisher integration. | KELP owns concurrency. Exact CEL-impact acknowledgement prevents applying unshown consequences; no case data rewrite. No independent locking framework added. |

Four owning core suites113PASS; six extension suites246PASS plus36owning extension MCP tests and full core MCP smoke, fresh core/extension build and extension typecheck pass. Actual rendered branch questionnaire/controller and host Save use real compiler/publication with injected KELP CLI: CRUD, shared classification, description, refresh, nonlocal read-only and concrete example-impact acknowledgement pass; screenshot inspected. Four actual native apply calls verify original, updated, created and deleted choices from republished definitions, retaining the old session immutable. Evidence tmp/mr-answer-browser/verification.json and tmp/mr-answer-native/verification.json. Native description display, installed VSCode host and live KELP network remain unverified. Plan1015/code1016 contain actual review evidence/dispositions; no source audit stamp advanced.

Final target validation additionally rechecks initiating question source identity/terminology binding at every preview and post-lock validation. New namesake-after-pin test passes. Native code R3 converged0C0I0N after five accepted findings; external code review incomplete (R1 turn-budget/no substantive findings, R2 internal error). MCP schema/hash assertions corrected for pending source identity; earlier missing flagsList VM dependency corrected, owning36PASS. No audit metadata changed.

# Medical Review optional KELP correction (pending source delta, 2026-10-08)

Operator requires filesystem Save regardless of absent/failing KELP. Audited baseline remains349c245a5a6d7e9b8f5a0c3cefaa27cd88939518, kit2.28/hash105ddb71fd9588e9ec0a72fdab730e14af14a4c372b1353e471364b7f5015652. Pending uncommitted target against cb4dd54e6fea8cf359663956a93b8121ae82662a remains schema2.29 (one increment for the ongoing unreleased feature), hash13ba0e1aa51883354b76cca831b9a0190690cc56d6f0681f982809b45cd365e9. Previous pending hash8415752bbdc0ca6c5803248c7d45e3c3b329a1fe2033d7a0e5b41fbed49b8da3 captured in tmp/mr-kelp-optional-kit-before.json; full after/delta inspected. Audit stamp unchanged; no export, commit, install or release.

| Disposition | Exact owning evidence | Scope/limits |
|---|---|---|
| Kit updated | mv-wording-patches removes managed CLI/ownership prerequisite, states optional best-effort lock/Save/release and CLI-free journal recovery. mvScopeCoordinator.test.mjs failure rows no-cli/status/lock/save/release/mapping assert actual source, FHIR and MV bytes plus localComplete; foreign-lock row preserves peer owner and no release; interrupted no-CLI row recovers recorded files. mvDirectEditHost.test.mjs project/CLI/malformed config/path rows assert successful UI response, plus completed-operation picker control. | Valid complete compiler/input/filesystem checks remain; KELP-only availability is not local-edit authorization. No new language, emission or clinical semantics. Live KELP network unverified. |
| Existing guidance sufficient | Existing wording/terminology owner, classification, frozen native session, stale approval and notes/history rules. Real compiler browser direct CRUD plus two no-KELP saves preserve actual generated outputs and refresh. | Installed/nonlocal terminology remains read-only; this change concerns KELP availability, not terminology ownership. No policy rewrite or KE-agent run. |
| Not author-facing | LocalComplete journal marker, receipt diagnostics, recovery list filters, concise pinned icon/delete/disclosure/font controls; three hash pins updated to actual pending kit identity. | Product controls do not teach compiler internals. Actual rendering inspected at320px. No changes to maintained clinical fixture. |

Owning six-suite90PASS before final UI/hash changes; prior final six-suite286PASS, core kit90PASS, actual core MCP smoke PASS; fresh core/extension build/types pass. Counts overlap and are not cumulative. Source-rendered browser actual host/real compiler/publication plus injected KELP and absent/invalid KELP paths PASS (tmp/mr-answer-icons-browser/verification.json). Plan1019/code1020 record reviewers and dispositions. Reference CRL/CEL artifacts unchanged; no new native runtime rerun warranted for this coordination/UI-only correction.


Final local verification: six targeted suites / 270 PASS after the bounded corrections (tmp/mr-kelp-optional-completion-tests.log); prior six extension/UI/MCP suites / 286 PASS, three owning suites / 61 PASS, core kit / 90 PASS and core MCP smoke PASS. Counts overlap, not cumulative. Final source compile/typecheck/esbuild PASS after retaining question drafts (tmp/mr-kelp-optional-final-compile.log). Final real rendered UI/host/compiler/browser PASS: compact icons, inherited 12px label, plus only expanded, one visible editor, concise deletion, CRUD and CRL/FHIR publication, no-CLI/invalid-config saves, notes and examples preserved, shared users refreshed, zero KE-agent runs. Screenshots inspected; receipt tmp/mr-answer-icons-browser/verification.json. No installed VSCode/live KELP network acceptance, commit/install/release or peer message. Final mail: no pending unanswered sent/received exchanges; three old expired questions were answered before expiry. Native final0C0I0N; external final1C3I3N disposed5Accept0Refine2Reject, cumulative17Accept6Refine4Reject. Warranted final corrections tested; no whole-panel post-correction convergence claimed at the bounded cap.


# Medical Review Task request maintenance (pending source delta, 2026-10-08)

QUOTED operator: "CPGCommunicationRequest needs to become a CPGTaskRequest." Audited baseline349c245a5a6d7e9b8f5a0c3cefaa27cd88939518, kit2.28/hash105ddb71fd9588e9ec0a72fdab730e14af14a4c372b1353e471364b7f5015652 remains unchanged. Pending uncommitted target against cb4dd54e6fea8cf359663956a93b8121ae82662a is kit2.29/hash49e8c0af9291e4d5bd9e8b03c24fbc49639a40c9af8a1d7f2b9f672985159e69 (one increment for the ongoing unreleased MR feature). No audit-stamp advance, installed kit, commit or release. Current complete changed-path inventory tmp/mr10-changed.json and dirty-before diff tmp/mr10-code.diff; prior Git authority tmp/mr10-provenance.txt. Existing older audit history is preserved as history, not current positive teaching.

| Disposition | Owning assertion/example | Scope and proof limit |
|---|---|---|
| Kit updated | dispositions, disposition-mode, configure-dispositions, current token list, all runnable reference/examples: CPGTaskRequest emits Task; configured label -> description, narrative -> note.text, unchanged PAS and optional reason -> reasonCode. activity.test.ts configured label/no-narrative/reason, narrative/no-reason, escaping and wrong-request-type rows; dispositionValidation.test.ts configured Task acceptance and ServiceRequest refusal; cpgActivityProfiles.test.ts generic computable AD/core Task target. | Existing published generic profiles, no invented cpg-taskrequest URL or abstract-profile-only claim. Generic Task terminology-with lowering remains explicitly unsupported; other activity families retain their mappings. |
| Kit updated | Shared task-request fixture and cel/emitter/tests/taskRequest.test.ts accept new token, actionable retirement message, activity-derived CEL Task patient for, required status/intent and standard request-doNotPerform modifierExtension. | Real native apply verifies fresh artifacts in tmp/mr10-native/verification.json: Approve, Deny, missing-input pause, free-text Task and prohibited Task. Actual output description/note/reason/PAS/for/status/intent and prohibition checked. Native CEL input Task accepted. This is synthetic mechanical evidence, not customer medical acceptance. |
| Existing guidance sufficient | Literal-only migration of owning CRL/CEL test fixtures, kit reference declarations and parser/catalog expectations; maintained Bleph uses same activities renamed to Task token. | Full policy CQL remains byte-identical after regeneration, all16MV and30regression CRE cases pass. All26FHIR/eightCQL files replaced from one successful emission; original decisions and questions unchanged. Historical native receipts are not relabeled as fresh execution. |
| Not author-facing | Structural administrative Task floor, renamed unmatched kind, test hash pins and generated grammar/type rebuild. | No new clinical defaults, KELP locking, UI or independent state framework. Real FHIR CommunicationRequest input support remains. |

Plan1024: native0C/1I/0N, accepted CEL gap; external internal error on first call and one retry, no review completed. Code1025 records substantive review and final verification. Owning/core/build/MCP results will be finalized there; no unsupported audit/export claim.

Final MR10 local evidence:17affected suites443PASS;5MV suites116PASS; fresh core/extension build/types and real core MCP PASS; final five native calls PASS; all46Bleph CRE cases PASS and policy CQL unchanged. Broader338suite run5483PASS/32skip identified only the nine old AD goldens and a shared-registry proof pin, all resolved/rechecked in443PASS. Task defaults remain bounded to CEL activity outputs; shared concept registry unchanged. Native1025final0C0I0N converged; external unavailable. Kit2.29/hash49e8c0af9291e4d5bd9e8b03c24fbc49639a40c9af8a1d7f2b9f672985159e69 source remains pending, prior2.28stamp retained. No completed audit/release/install/commit.

# Completed Medical Review release audit 6.4.36

Baseline349c245a5a6d7e9b8f5a0c3cefaa27cd88939518 (kit2.28) resolves and is an ancestor of the reviewed candidate. This section supersedes pending MR sections above as current audit status; those sections retain exact per-feature owning assertions, shared inputs, failure cases and bounded proof. Candidate kit2.29/hash49e8c0af9291e4d5bd9e8b03c24fbc49639a40c9af8a1d7f2b9f672985159e69. Reviewed target da2a1fa4f8199f4dba66a07b4212974e17280748; audited schema 2.29, content hash 49e8c0af9291e4d5bd9e8b03c24fbc49639a40c9af8a1d7f2b9f672985159e69. This literal identity is finalized by the separate metadata-only stamp commit. No historical audit identity is rewritten.

Intent is the operator's MR1-MR10 request and subsequent UI/local-save corrections. MR11 Request promotion is explicitly deferred. Reviews1009-1025 cover feature plans/code and findings; release1026/1027 cover audit and qualification. External reviewer unavailable after two internal errors; native coverage is identified separately. This is tooling/emission evidence, not independent medical-policy approval.

The complete delta includes the prior2.28 stamp and6.4.35 metadata, disposed as metadata-only after inspection, and every changed/untracked path below. Literal-only request-token migrations preserve assertion/fixture semantics; nine generated AD goldens now target core Task/generic computable activity, with fresh native controls in the Task maintenance section. All other changes join the existing MR flag, wording, answer and optional-KELP mappings above. Workflow/verdict cues are presentation of human review, never an engine truth override; route/body/input approval and checked Criterion coverage is in branchVerdictHost/cockpitWebviewScript/treeHighlight/flowPinGlow owning suites and rendered receipts discussed1021-1023. No owning @kit claim was removed; changed token inputs retain their existing claims. New direct-edit/answer/flag tests are mapped above instead of blanket-excluded as untagged.

Kit updated: named local terminology descriptions and membership CRUD, associated VS/CS and complete generated FHIR publication, optional best-effort KELP with unconditional valid local writes, KE Answer/Ignore local MV lifecycle, CPGTaskRequest replacement and bounded native Task mappings. Existing guidance sufficient: clinical/missing semantics, genuine CommunicationRequest input resources, ordinary source representation and native response/retention/pruning boundaries. Not author-facing: version/hash/test census, recoverable publication internals, UI icon/layout and review cue mechanics. Explicit limitations: external terminology editing remains read-only; native interactive sessions require Restart after edits; live KELP network, arbitrary imported/computed native behavior, customer deployment and clinical acceptance are not certified. All reference CRL declarations with the retired activity token are migrated; no claim that their old generated bytes are unchanged. Maintained Bleph CQL remains byte-identical;46 CRE cases and5 fresh synthetic native Task calls pass.

Installed qualification session.cjs and typed.cjs retain all six/four existing steps and now assert exact Task description, intent/status and absent payload, plus patient reference in the six-step control. Native installed execution remains a release gate; source passes alone do not certify it. Full source/root test results and installed receipts are recorded by release qualification separately.

Complete changed-path inventory, grouped dispositions above:
- `docs/cel-spec.md` — literal-only token migration.
- `docs/cpg-ig-alignment.md`
- `docs/mv-component-view.md`
- `docs/mv-presentation-patches.md`
- `docs/named-answer-valuesets-and-presentation.md`
- `docs/shared-presentation-editing.md`
- `examples/bleph-medical-validation/medical-validation.code-workspace`
- `examples/bleph-medical-validation/src/crl/medical-policy-determination.crl` — literal-only token migration.
- `examples/bleph-medical-validation/src/fhir/ActivityDefinition/l34194-bleph-example-certify-met.json`
- `examples/bleph-medical-validation/src/fhir/ActivityDefinition/l34194-bleph-example-not-certify-unmet.json`
Operator active MV sidecar excluded from release (not audited/shipped).
- `harness/PlanDefinition-apply/policies/dme101-030/src/dme101-030.crl` — literal-only token migration.
- `harness/PlanDefinition-apply/policies/patient-age/src/crl/patient-age.crl` — literal-only token migration.
- `harness/PlanDefinition-apply/src/patient-age-upper/src/crl/patient-age-upper.crl` — literal-only token migration.
- `package-lock.json`
- `package.json`
- `packages/crl-vscode/README.md`
- `packages/crl-vscode/package.json`
- `packages/crl-vscode/scripts/create-mv-labels.mjs`
- `packages/crl-vscode/src/agentChat.ts`
- `packages/crl-vscode/src/answerEditing.test.mjs`
- `packages/crl-vscode/src/answerEditing.ts`
- `packages/crl-vscode/src/branchQuestionnairePanel.test.mjs`
- `packages/crl-vscode/src/branchQuestionnairePanel.ts`
- `packages/crl-vscode/src/branchVerdictHost.test.mjs`
- `packages/crl-vscode/src/cockpitAgentBridge.ts`
- `packages/crl-vscode/src/cockpitWebviewScript.test.mjs`
- `packages/crl-vscode/src/correspondenceCockpit.ts`
- `packages/crl-vscode/src/criterionReviewProjection.test.mjs`
- `packages/crl-vscode/src/criterionReviewProjection.ts`
- `packages/crl-vscode/src/editorAgentPrompt.test.mjs`
- `packages/crl-vscode/src/editorAgentPrompt.ts`
- `packages/crl-vscode/src/extension.ts`
- `packages/crl-vscode/src/flagActionDrawerHtml.test.mjs`
- `packages/crl-vscode/src/flagActionDrawerHtml.ts`
- `packages/crl-vscode/src/flagCloseEligibility.ts`
- `packages/crl-vscode/src/flagDrawerHtml.test.mjs`
- `packages/crl-vscode/src/flagDrawerHtml.ts`
- `packages/crl-vscode/src/flagIssueText.ts`
- `packages/crl-vscode/src/flagWorkflow.ts`
- `packages/crl-vscode/src/flagWorkflowHost.test.mjs`
- `packages/crl-vscode/src/flagWorkflowStore.test.mjs`
- `packages/crl-vscode/src/flagWorkflowStore.ts`
- `packages/crl-vscode/src/flowPaneHtml.ts`
- `packages/crl-vscode/src/flowQuestionnaireParity.test.mjs`
- `packages/crl-vscode/src/githubIssue.ts`
- `packages/crl-vscode/src/interactiveQuestionnaire.test.mjs`
- `packages/crl-vscode/src/interactiveQuestionnaire.ts`
- `packages/crl-vscode/src/interactiveQuestionnaireHtml.ts`
- `packages/crl-vscode/src/interactiveQuestionnairePanel.test.mjs`
- `packages/crl-vscode/src/interactiveQuestionnairePanel.ts`
- `packages/crl-vscode/src/kelpEditScopes.test.mjs`
- `packages/crl-vscode/src/kelpEditScopes.ts`
- `packages/crl-vscode/src/mcp-server.test.mjs`
- `packages/crl-vscode/src/medicalValidationStore.ts`
- `packages/crl-vscode/src/mvDefinitionFreshness.ts`
- `packages/crl-vscode/src/mvDefinitionRevision.test.mjs`
- `packages/crl-vscode/src/mvDirectEdit.test.mjs`
- `packages/crl-vscode/src/mvDirectEdit.ts`
- `packages/crl-vscode/src/mvDirectEditHost.test.mjs`
- `packages/crl-vscode/src/mvEditRecovery.ts`
- `packages/crl-vscode/src/mvEditTransaction.test.mjs`
- `packages/crl-vscode/src/mvEditTransaction.ts`
- `packages/crl-vscode/src/mvScopeCoordinator.test.mjs`
- `packages/crl-vscode/src/mvScopeCoordinator.ts`
- `packages/crl-vscode/src/mvWorkspaceFixture.test.mjs`
- `packages/crl-vscode/src/package.test.mjs`
- `packages/crl-vscode/src/paneOrder.test.mjs`
- `packages/crl-vscode/src/paneOrder.ts`
- `packages/crl-vscode/src/presentationEditor.test.mjs`
- `packages/crl-vscode/src/presentationProposal.ts`
- `packages/crl-vscode/src/questionnaireModel.test.mjs`
- `packages/crl-vscode/src/questionnairePaneHtml.test.mjs`
- `packages/crl-vscode/src/routeCards.test.mjs`
- `packages/crl-vscode/src/routeCards.ts`
- `packages/crl-vscode/src/routeCardsWebview.ts`
- `packages/crl-vscode/src/testdata/interactive-questionnaire/src/crl/policy.crl` — literal-only token migration.
- `packages/crl-vscode/test/flowPinGlow.browser.cjs`
- `packages/crl-vscode/test/oracle/golden/completion.json` — literal-only token migration.
- `packages/crl-vscode/test/treeHighlight.browser.cjs`
- `packages/crl-vscode/test/treeHighlight.fixture.ts`
- `packages/crl/USER_GUIDE.md`
- `packages/crl/package.json`
- `packages/crl/scripts/native-acceptance/intake.cjs` — literal-only token migration.
- `packages/crl/scripts/qualification/fixtures/native/src/crl/policy.crl` — literal-only token migration.
- `packages/crl/scripts/qualification/session.cjs`
- `packages/crl/scripts/qualification/typed.cjs`
- `packages/crl/src/ast/builder.ts`
- `packages/crl/src/ast/tests/activity-structure.test.ts`
- `packages/crl/src/ast/tests/builder.test.ts`
- `packages/crl/src/ast/tests/concept-model-t1.test.ts`
- `packages/crl/src/ast/tests/criterionClassify.test.ts`
- `packages/crl/src/ast/tests/decisionSpine.test.ts`
- `packages/crl/src/ast/tests/definedAsBooleanComposition-t1.test.ts`
- `packages/crl/src/ast/tests/guardDefines.test.ts`
- `packages/crl/src/ast/types.ts`
- `packages/crl/src/authoring-kit/answerExample.ts`
- `packages/crl/src/authoring-kit/audit.json`
- `packages/crl/src/authoring-kit/codedSourceExample.ts`
- `packages/crl/src/authoring-kit/decisionExamples.ts`
- `packages/crl/src/authoring-kit/genderExample.ts`
- `packages/crl/src/authoring-kit/index.ts`
- `packages/crl/src/authoring-kit/intakeExample.ts`
- `packages/crl/src/authoring-kit/navigation.ts`
- `packages/crl/src/authoring-kit/reference.ts`
- `packages/crl/src/authoring-kit/selectionExample.ts`
- `packages/crl/src/authoring-kit/tests/authoring-kit.test.ts`
- `packages/crl/src/authoring-kit/tests/coverage.md`
- `packages/crl/src/authoring-kit/tests/test-inventory.json`
- `packages/crl/src/authoring-kit/uncertaintyExample.ts`
- `packages/crl/src/cel/emitter/emitFhir.ts`
- `packages/crl/src/cel/emitter/tests/taskRequest.test.ts`
- `packages/crl/src/cel/tests/offPathWarnings.test.ts`
- `packages/crl/src/cel/tests/regression.test.ts`
- `packages/crl/src/cli/tests/emit-bundle-smoke.mjs`
- `packages/crl/src/cli/tests/run-emitter.test.ts`
- `packages/crl/src/cli/tests/run-mcp-server.test.mjs`
- `packages/crl/src/cql-emitter/tests/bmiRetirement.test.ts`
- `packages/crl/src/cql-emitter/tests/compositionErrorKinds.test.ts`
- `packages/crl/src/cql-emitter/tests/criterionLoweringPin.test.ts`
- `packages/crl/src/cql-emitter/tests/fixtures/age-chain/age-chain.crl` — literal-only token migration.
- `packages/crl/src/cql-emitter/tests/fixtures/guard-define/guard-define.crl` — literal-only token migration.
- `packages/crl/src/cql-emitter/tests/fixtures/heterogeneous-source/heterogeneous-source.crl` — literal-only token migration.
- `packages/crl/src/cql-emitter/tests/fixtures/pure-question/pure-question.crl` — literal-only token migration.
- `packages/crl/src/cql-emitter/tests/fixtures/semnot-age-232/semnot-age-232.crl` — literal-only token migration.
- `packages/crl/src/cql-emitter/tests/layeredEmit.test.ts`
- `packages/crl/src/cql-emitter/tests/publicationRecord.test.ts`
- `packages/crl/src/cre/tests/branchConditionEval.test.ts`
- `packages/crl/src/cre/tests/caseFactDates.test.ts`
- `packages/crl/src/cre/tests/composition.test.ts`
- `packages/crl/src/cre/tests/conceptTruth.test.ts`
- `packages/crl/src/cre/tests/criterionEval.test.ts`
- `packages/crl/src/cre/tests/decisionResolver.test.ts`
- `packages/crl/src/cre/tests/fixtures/condition-status/policy.crl` — literal-only token migration.
- `packages/crl/src/cre/tests/fixtures/dme-interface-ownvalue/policy.crl` — literal-only token migration.
- `packages/crl/src/cre/tests/fixtures/dme-membership-intent/policy.crl` — literal-only token migration.
- `packages/crl/src/cre/tests/fixtures/dme-membership-nobase/policy.crl` — literal-only token migration.
- `packages/crl/src/cre/tests/fixtures/dme-source-membership/policy.crl` — literal-only token migration.
- `packages/crl/src/cre/tests/fixtures/dme101-030-composition/policy.crl` — literal-only token migration.
- `packages/crl/src/cre/tests/fixtures/dme101-030-membership/policy.crl` — literal-only token migration.
- `packages/crl/src/cre/tests/fixtures/membership-refusal/policy.crl` — literal-only token migration.
- `packages/crl/src/cre/tests/fixtures/source-projectionless/policy.crl` — literal-only token migration.
- `packages/crl/src/cre/tests/interfaceOwnValue.test.ts`
- `packages/crl/src/cre/tests/pauseResult.test.ts`
- `packages/crl/src/cre/tests/pipelineFamily.test.ts`
- `packages/crl/src/cre/tests/publication.test.ts`
- `packages/crl/src/cre/tests/publicationImports.test.ts`
- `packages/crl/src/cre/tests/publicationRequest.test.ts`
- `packages/crl/src/cre/tests/run.test.ts`
- `packages/crl/src/cre/tests/unsatisfiedFrontier.test.ts`
- `packages/crl/src/cre/tests/viewModel.test.ts`
- `packages/crl/src/editing/presentationEdit.test.ts`
- `packages/crl/src/editing/presentationFile.ts`
- `packages/crl/src/editing/terminologyEdit.test.ts`
- `packages/crl/src/editing/terminologyEdit.ts`
- `packages/crl/src/emit-two-lane.test.ts`
- `packages/crl/src/emit-two-lane.ts`
- `packages/crl/src/emit/answerDomain.ts`
- `packages/crl/src/emit/tests/fixtures/producer-wire/policy.crl` — literal-only token migration.
- `packages/crl/src/emit/tests/fixtures/publication-age.crl` — literal-only token migration.
- `packages/crl/src/emit/tests/fixtures/publication-bmi.crl` — literal-only token migration.
- `packages/crl/src/emit/tests/fixtures/publication-gender.crl` — literal-only token migration.
- `packages/crl/src/emit/tests/fixtures/publication-imports/policy.crl` — literal-only token migration.
- `packages/crl/src/emit/tests/fixtures/publication-quantity.crl` — literal-only token migration.
- `packages/crl/src/emit/tests/fixtures/publication-source.crl` — literal-only token migration.
- `packages/crl/src/emit/tests/publicationAnyMembership.test.ts`
- `packages/crl/src/emit/tests/publicationHasValue.test.ts`
- `packages/crl/src/emit/tests/publicationRequest.test.ts`
- `packages/crl/src/fhir-emitter/activity.ts`
- `packages/crl/src/fhir-emitter/closureOrchestrator.ts`
- `packages/crl/src/fhir-emitter/cpgActivityProfiles.ts`
- `packages/crl/src/fhir-emitter/metadata.ts`
- `packages/crl/src/fhir-emitter/namedAnswerSet.ts`
- `packages/crl/src/fhir-emitter/tests/activity.test.ts`
- `packages/crl/src/fhir-emitter/tests/answerOptionsBinding.test.ts`
- `packages/crl/src/fhir-emitter/tests/closureOrchestrator.test.ts`
- `packages/crl/src/fhir-emitter/tests/corpusProbe.test.ts`
- `packages/crl/src/fhir-emitter/tests/cpgActivityProfiles.test.ts`
- `packages/crl/src/fhir-emitter/tests/fixtures/activities-only-nonekind-consumer/shared.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/activities-only-standalone/dispositions.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/activities-only-sub-only-recommend/shared.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/activities-only-two-decisions/shared.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/code-is-two-libraries/main.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/code-is-two-libraries/sub.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/cross-lib-activity-collision/shared-a.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/cross-lib-activity-collision/shared-b.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/cross-lib-activity-missing/shared.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/cross-lib-activity/shared.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/cross-lib-decision-split/shared.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/cross-lib-decision/shared.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/malformed-dispositions/malformed-dispositions.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/none-code-is-sibling/sib.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/fixtures/patient-age/src/crl/patient-age.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/golden/bleph/ActivityDefinition/mcpm-bleph-certify-met.json`
- `packages/crl/src/fhir-emitter/tests/golden/bleph/ActivityDefinition/mcpm-bleph-not-certify-unmet.json`
- `packages/crl/src/fhir-emitter/tests/golden/cms22/ActivityDefinition/cms22-confirm-continued-control.json`
- `packages/crl/src/fhir-emitter/tests/golden/cms22/ActivityDefinition/cms22-document-provisional-hypertension.json`
- `packages/crl/src/fhir-emitter/tests/golden/cms69/ActivityDefinition/cms69-send-bmi-care-communication.json`
- `packages/crl/src/fhir-emitter/tests/golden/coded-question/ActivityDefinition/coded-question-certify-met.json`
- `packages/crl/src/fhir-emitter/tests/golden/coded-question/ActivityDefinition/coded-question-not-certify-unmet.json`
- `packages/crl/src/fhir-emitter/tests/golden/example-bothrep/src/crl/example-bothrep.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/golden/example-direct/src/crl/example-direct.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/golden/example-for-emit/src/crl/example-for-emit.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/golden/example-nested/src/crl/example-nested.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/golden/example-semand/src/crl/example-semand.crl` — literal-only token migration.
- `packages/crl/src/fhir-emitter/tests/golden/service-request/ActivityDefinition/service-request-approve-endoluminal-ablation.json`
- `packages/crl/src/fhir-emitter/tests/golden/service-request/ActivityDefinition/service-request-deny-endoluminal-ablation.json`
- `packages/crl/src/fhir-emitter/tests/membershipPublication.test.ts`
- `packages/crl/src/fhir-emitter/tests/namedAnswerClosure.test.ts`
- `packages/crl/src/fhir-emitter/tests/namedAnswerDescriptions.test.ts`
- `packages/crl/src/fhir-emitter/tests/presentationEmit.test.ts`
- `packages/crl/src/fhir-emitter/tests/selectedPublication.test.ts`
- `packages/crl/src/fhir-emitter/types.ts`
- `packages/crl/src/fhir-emitter/valueSet.ts`
- `packages/crl/src/flags/flagVocab.ts`
- `packages/crl/src/flags/mvFlag.ts`
- `packages/crl/src/flags/tests/buildFlagDraft.test.ts`
- `packages/crl/src/flags/tests/occurrenceSig.test.ts`
- `packages/crl/src/grammar/CRLLexer.g4` — literal-only token migration.
- `packages/crl/src/grammar/CRLParser.g4`
- `packages/crl/src/imports/index.ts`
- `packages/crl/src/imports/packageSnapshot.ts`
- `packages/crl/src/imports/registry.ts`
- `packages/crl/src/imports/tests/criterionAcceptance.test.ts`
- `packages/crl/src/imports/tests/criterionDescription.test.ts`
- `packages/crl/src/imports/tests/criterionEmitEndToEnd.test.ts`
- `packages/crl/src/imports/tests/criterionTripwire.test.ts`
- `packages/crl/src/imports/tests/dispositionValidate.integration.test.ts`
- `packages/crl/src/imports/tests/fixtures/criterion-foreign-qualified/root.crl` — literal-only token migration.
- `packages/crl/src/imports/tests/fixtures/decision-when-alias-to-reduction/root.crl` — literal-only token migration.
- `packages/crl/src/imports/tests/fixtures/decision-when-named-reduction/root.crl` — literal-only token migration.
- `packages/crl/src/imports/tests/fixtures/decision-when-reduction/root.crl` — literal-only token migration.
- `packages/crl/src/imports/tests/fixtures/sibling-slug-collision/sib-one.crl` — literal-only token migration.
- `packages/crl/src/imports/tests/fixtures/sibling-slug-collision/sib-two.crl` — literal-only token migration.
- `packages/crl/src/imports/tests/fixtures/standalone-age/standalone-age.crl` — literal-only token migration.
- `packages/crl/src/imports/tests/foreignPublicationInterface.test.ts`
- `packages/crl/src/imports/tests/publicationEmit.test.ts`
- `packages/crl/src/imports/tests/source-publication-identity.test.ts`
- `packages/crl/src/imports/types.ts`
- `packages/crl/src/index.ts`
- `packages/crl/src/language-services/index.ts`
- `packages/crl/src/language-services/tests/criterionRename.test.ts`
- `packages/crl/src/language-services/tests/hover.test.ts`
- `packages/crl/src/lexer/CRLLexerErrorListener.ts`
- `packages/crl/src/mcp/presentationEditing.ts`
- `packages/crl/src/provenance/crlConceptLayer.ts`
- `packages/crl/src/provenance/tests/conceptShape.test.ts`
- `packages/crl/src/provenance/tests/correspondence.test.ts`
- `packages/crl/src/provenance/tests/correspondenceCheck.test.ts`
- `packages/crl/src/provenance/tests/coverage.test.ts`
- `packages/crl/src/provenance/tests/criterionReachability.test.ts`
- `packages/crl/src/provenance/tests/crlConceptLayer.test.ts`
- `packages/crl/src/provenance/tests/crlStructure.test.ts`
- `packages/crl/src/provenance/tests/cross-lib-boundary.test.ts`
- `packages/crl/src/provenance/tests/cross-lib-chain.test.ts`
- `packages/crl/src/provenance/tests/definedAsExpr.test.ts`
- `packages/crl/src/provenance/tests/delegated-reachability.test.ts`
- `packages/crl/src/provenance/tests/derivedFromContract.test.ts`
- `packages/crl/src/provenance/tests/derivedFromResolution.test.ts`
- `packages/crl/src/provenance/tests/failedCriteria.test.ts`
- `packages/crl/src/provenance/tests/fixtures/chainFixture.ts`
- `packages/crl/src/provenance/tests/generate-default-chain.test.ts`
- `packages/crl/src/provenance/tests/generate-disposition-path.test.ts`
- `packages/crl/src/provenance/tests/generate-loop.test.ts`
- `packages/crl/src/provenance/tests/generate.test.ts`
- `packages/crl/src/provenance/tests/guardOutline.test.ts`
- `packages/crl/src/provenance/tests/indexer.test.ts`
- `packages/crl/src/provenance/tests/merge.test.ts`
- `packages/crl/src/provenance/tests/pause-correspondence.test.ts`
- `packages/crl/src/provenance/tests/validators.test.ts`
- `packages/crl/src/results/definitionClosure.ts`
- `packages/crl/src/results/produce.ts`
- `packages/crl/src/results/readSuiteResult.ts`
- `packages/crl/src/results/tests/definitionClosure.test.ts`
- `packages/crl/src/results/tests/suiteProduction.test.ts`
- `packages/crl/src/template-match/tests/membershipPattern.test.ts`
- `packages/crl/src/tests/fixtures/corpus/cms22/cms22-strategy.crl` — literal-only token migration.
- `packages/crl/src/tests/fixtures/corpus/cms69/cms69-strategy.crl` — literal-only token migration.
- `packages/crl/src/tests/fixtures/corpus/coded-question/coded-question.crl` — literal-only token migration.
- `packages/crl/src/tests/fixtures/obesity/policy-layered.crl` — literal-only token migration.
- `packages/crl/src/tests/fixtures/obesity/policy-recordset.crl` — literal-only token migration.
- `packages/crl/src/tests/fixtures/obesity/policy.crl` — literal-only token migration.
- `packages/crl/src/tests/fixtures/policies/dme101-030/dme101-030.crl` — literal-only token migration.
- `packages/crl/src/tests/fixtures/policies/patient-age-remote/patient-age-remote.crl` — literal-only token migration.
- `packages/crl/src/tests/fixtures/policies/resource-coverage/resource-coverage.crl` — literal-only token migration.
- `packages/crl/src/tests/fixtures/service-request/policy.crl` — literal-only token migration.
- `packages/crl/src/tests/fixtures/task-request/cases.cel`
- `packages/crl/src/tests/fixtures/task-request/package.json`
- `packages/crl/src/tests/fixtures/task-request/policy.crl`
- `packages/crl/src/tests/regression/testdata/IMMZ_All_Decisions.crl` — literal-only token migration.
- `packages/crl/src/tests/regression/testdata/clinical-reasoning-language-example.crl` — literal-only token migration.
- `packages/crl/src/tests/regression/testdata/regression-ast-expected.json` — literal-only token migration.
- `packages/crl/src/tests/regression/testdata/regression-lexer-expected.tokens` — literal-only token migration.
- `packages/crl/src/tests/regression/testdata/regression-parser-expected.parse` — literal-only token migration.
- `packages/crl/src/tests/regression/testdata/regression-transformer-expected.crl` — literal-only token migration.
- `packages/crl/src/transformer/fsh-to-crl/docs/Activity Deduplication and Reference Requirements.md`
- `packages/crl/src/transformer/fsh-to-crl/docs/ActivityMappingRules.md` — literal-only token migration.
- `packages/crl/src/transformer/fsh-to-crl/docs/FSH-to-CRL-Transformer-Requirements.md`
- `packages/crl/src/transformer/fsh-to-crl/mapping/activityDefinition.test.ts`
- `packages/crl/src/transformer/fsh-to-crl/mapping/activityDefinition.ts`
- `packages/crl/src/validator/dispositionValidator.ts`
- `packages/crl/src/validator/tests/criterionSemantics.test.ts`
- `packages/crl/src/validator/tests/decisionShape.test.ts`
- `packages/crl/src/validator/tests/dispositionValidation.test.ts`
- `packages/crl/src/validator/tests/publication.test.ts`
- `packages/crl/src/validator/tests/useSiteType.test.ts`
- `packages/crl/src/validator/validator.ts`
- `packages/crl/test/acceptance/bleph/src/crl/medical-policy-determination.crl` — literal-only token migration.
- `packages/crl/test/acceptance/passive-retention/nested/src/crl/synthetic-interview.crl` — literal-only token migration.
- `packages/crl/test/acceptance/passive-retention/progressive/src/crl/synthetic-interview.crl` — literal-only token migration.

Release qualification test corrections: six language-service test imports combine Vitest default and named namespaces to retain all80 actual exports rather than discarding star reexports. Tree pin VM supplies the new currentCel guard. FHIR header assertion binds the shared addHeader implementation plus success/failure calls. These are Not author-facing test harness changes; no shipped language/API behavior change, no removed assertions. Full supplemental diff and source metadata in discussion1027. Bleph source binding will advance only after fresh native16-case regeneration; patient data/result artifact checks retained.
- `packages/crl-vscode/src/catalog.test.mjs`
- `packages/crl-vscode/src/completion.test.mjs`
- `packages/crl-vscode/src/concepts.test.mjs`
- `packages/crl-vscode/src/crl-patterns-coverage.test.mjs`
- `packages/crl-vscode/src/embedded-catalog.test.mjs`
- `packages/crl-vscode/src/highlight.test.mjs`
- Saved-pane `fhirQuestionnaireBranch.test.mjs` is historical and retired. Current explicit Default/browser coverage is `packages/crl-vscode/src/manualQuestionnaireDefault.test.mjs`; this does not reassert the earlier native qualification below.

Final maintained Bleph regeneration: all16 native MV cases generated Questionnaire/QuestionnaireResponse with actual6.4.36 provenance; all32 artifact hashes/resources checked. Source/config binding repinned only after this run; prior CQL/clinical conditions remain unchanged. Producer generation does not adjudicate native outcomes against CEL expectations, so no clinical-approval claim. Fresh native5 synthetic Task controls separately assert Task semantics. Source/installed qualification is separate. Operator active MV sidecar and ke-ui-demo edit excluded from candidate commit.

Generated native qualification delta paths (all read and hash-verified; existing guidance sufficient with generation/proof limits above):
- `examples/bleph-medical-validation/tests/results/questionnaire-manifest-mv.json`

Completed audit: full source5498core/32skipped plus actualMCP integration, final98extension suites1564pass/3expectedfail, builds/typechecks and whitespace PASS. Source review1026/1027 native final0C0I0N converged after3important findings accepted across plan/code rounds; external unavailable. Installed/release acceptance remains a separately recorded gate.


## Kit 2.30 maintenance: generic MV activities

MCP delivery owners: `packages/crl/src/cli/tests/run-mcp-server.test.mjs` and `packages/crl-vscode/src/mcp-server.test.mjs` retain full kit/artifact/prerequisite assertions and advance their schema/content identity pins from 2.29 to 2.30. Not new semantics; actual protocol retrieval is rerun after correcting the stale pins. The first standalone rerun overlapped the extension's required core rebuild and found its temporarily absent dist files; that harness ordering failure is preserved and corrected by sequential execution. Core compiler results remain 5508pass/32skip. No full-suite rerun is warranted by these mechanical pin corrections.

Baseline: `da2a1fa4f8199f4dba66a07b4212974e17280748` (completed 2.29 audit). Target: `862e53ad79f82517f5a2049baf828faf7c90ae0e` (reviewed content commit). Schema 2.30; content hash `4a3a5aeac2e0731dacaaceb5083944d2e20f80eca7e6255e8b453a4adf573bea`.

Operator intent: MV loading and direct question/answer editing work across supported activity types and preserve unrelated activities. Task is the new coverage-example type; existing CommunicationRequest remains a legitimate distinct resource. Configured disposition membership/finality/cardinality do not infer the resource kind. Clinical fidelity remains manual.

Complete interval inventory follows. The 6.4.36 stamp and lockstep version commit were inspected: their changes are audit identity/evidence and package versions, with no additional runtime semantics. Current operator flag and human MV sidecar are excluded from this operation, preserved rather than counted as audited changes.

- `docs/CRL-NORTH-STAR.md`
- `docs/cel-spec.md`
- `docs/cpg-ig-alignment.md`
- `package-lock.json`
- `package.json`
- `packages/crl-vscode/package.json`
- `packages/crl-vscode/src/answerEditing.test.mjs`
- `packages/crl-vscode/src/mvDirectEdit.test.mjs`
- `packages/crl/package.json`
- `packages/crl/src/authoring-kit/audit.json`
- `packages/crl/src/authoring-kit/index.ts`
- `packages/crl/src/authoring-kit/tests/authoring-kit.test.ts`
- `packages/crl/src/authoring-kit/tests/coverage.md`
- `packages/crl/src/cel/emitter/emitFhir.ts`
- `packages/crl/src/cel/emitter/tests/taskRequest.test.ts`
- `packages/crl/src/fhir-emitter/activity.ts`
- `packages/crl/src/fhir-emitter/cpgActivityProfiles.ts`
- `packages/crl/src/fhir-emitter/tests/activity.test.ts`
- `packages/crl/src/fhir-emitter/tests/cpgActivityProfiles.test.ts`
- `packages/crl/src/fhir-emitter/types.ts`
- `packages/crl/src/grammar/CRLLexer.g4`
- `packages/crl/src/imports/tests/dispositionValidate.integration.test.ts`
- `packages/crl/src/lexer/CRLLexerErrorListener.ts`
- `packages/crl/src/transformer/fsh-to-crl/mapping/activityDefinition.test.ts`
- `packages/crl/src/transformer/fsh-to-crl/mapping/activityDefinition.ts`
- `packages/crl/src/validator/dispositionValidator.ts`
- `packages/crl/src/validator/tests/dispositionValidation.test.ts`
- `packages/crl/src/validator/validator.ts`


| Changed assertion/input or behavior | Disposition and evidence |
|---|---|
| Lexer, listener and profile registry accept distinct CommunicationRequest and Task | Kit updated: `dispositions`, `pa-disposition-set`, `configure-dispositions` describe generic supported profiles and explicit metadata scope. `cel/emitter/tests/taskRequest.test.ts` accepts both tokens; `fhir-emitter/tests/cpgActivityProfiles.test.ts` checks all 15 fixed mappings including distinct kinds/profiles; unknown-token rejection remains. Syntax/profile emission proof, not native execution. |
| Configured request-type guard removed; membership/finality retained | Kit updated. Tag `configure-dispositions:generic-activity-kind`, `validator/tests/dispositionValidation.test.ts`, four Task/CommunicationRequest/ServiceRequest/MedicationRequest rows with normalized explicit disposition options. Import integration validates the same non-Task kinds in actual configured projects with valid selected Boolean input. Existing membership, mutual exclusion, malformed config and mode/finality assertions remain. Clinical conclusion versus service-order fidelity remains manual, including `communicated-not-ordered` methodology anchor. |
| Configured service/medication coding and Interface failure | Kit updated. Tag `dispositions:generic-authored-activity`, `fhir-emitter/tests/activity.test.ts`: ServiceRequest `code` and MedicationRequest `medicationCodeableConcept` terminology lowering exactly equals ordinary authored emission; Interface scoped terminology explicitly fails rather than dropping coding. Configuration alone adds no PAS/Task override. |
| CommunicationRequest label/narrative restored; Task mapping retained | Kit updated, same emitter owner: configured and unconfigured CommunicationRequest use payload.contentString; configured note.text/reasonCode only for the explicit Task/CommunicationRequest mappings. Task positive rows remain. Resource emission proof separate from native execution. |
| FSH import and CEL resource map | Existing guidance sufficient: preserve authored resource kind. Import parameter rows cover CommunicationRequest/Task string and Coding forms plus ServiceRequest; CEL mapping preserves distinct output types. No migration of untouched activities. |
| MV load/question save and answer CRUD | Existing direct-edit guidance sufficient. `crl-vscode/src/mvDirectEdit.test.mjs` exercises actual freshness/compiler/publication with four activity types, configured and unconfigured (8 rows); question changes preserve authored activity source, emitted ActivityDefinition resource and actual CQL text. `answerEditing.test.mjs` same 8 rows perform update/create/delete through actual planner/journal; ActivityDefinition bytes stay unchanged, local vocabulary updates; answer membership can legitimately change vocabulary-dependent CQL. Source coordinates/AST presentation metadata are not runtime artifacts. Actual installed UI is a separate release gate. |
| Documentation and kit pins | Kit updated; North Star, CEL and IG mapping docs reflect independent kinds. Schema/hash pin updated with full canonical payload; all reference-artifact dependencies and invariant anchors retained. No new clinical/source fidelity claim. |
| Error type union removal and unmatched-reference kind restoration | Not additional teaching: remove obsolete request-type error contract; retain explicit unsupported CommunicationRequest-with-terminology diagnostic. Actual caller emission paths and owning negative controls cover these. |
| Package versions, lock and audit-only historical changes | Not author-facing semantics: lockstep 6.4.37 and inspected prior metadata stamp. No dependency, engine, driver, MIN_JAVA_MAJOR or crl.* configuration change. Installed byte comparison remains release gate. |

Tag delta: added `configure-dispositions:generic-activity-kind` and `dispositions:generic-authored-activity`; no removed owning tags. Existing tags were reviewed at assertion/input level, not merely counted. The historical bootstrap inventory records its original test titles; this maintenance section and reverse map supersede its obsolete request-type observations. No unreviewed relevant case is excluded. Retained limits: no arbitrary custom activity grammar, no added PAS metadata mappings for other profiles, no customer deployment/clinical approval or live KELP guarantee; MR11 Request promotion deferred.

Validation/review: full source 5508 core/32skip plus actual MCP integration, 1580 combined extension checks/3expectedfail (1579 full-suite passes plus corrected completion oracle; all four actual oracle generators rerun); ordered builds/typechecks and whitespace pass. Generic MV 8 question/load and 8 answer CRUD rows pass using actual compiler/journal publication. Native plan1028 accepted one important coding-preservation finding; native code1029 converged0C0I0N. External unavailable. Installed/native/Linux/package qualification remains separate.

Completion delivery owner in this interval: `packages/crl-vscode/test/oracle/golden/completion.json`. The actual generator diff adds exactly two CPGCommunicationRequest completion entries in supported request contexts; pruning just those entries yields byte-structurally identical prior data, with no lost completion. Existing generic activity guidance is sufficient. Full extension suite1579pass/3expectedfail had only this intentional snapshot delta; all four existing oracle generators were rerun against their goldens after repinning and pass. Combined extension coverage1580pass/3expectedfail; no full-suite repetition or new production change. Source generic MV8question/load+8answer CRUD rows passed in the full suite.


## Medical Review scaffolding maintenance — release 6.4.38

Baseline `862e53ad79f82517f5a2049baf828faf7c90ae0e` (schema2.30, hash `4a3a5aeac2e0731dacaaceb5083944d2e20f80eca7e6255e8b453a4adf573bea`). Target: `b127c1e2768c4ecaed6f920ce96c33301918086a`; unchanged schema2.30/content hash `4a3a5aeac2e0731dacaaceb5083944d2e20f80eca7e6255e8b453a4adf573bea`, finalized in the separate metadata stamp. Kit content/schema are unchanged.

Complete baseline delta before this slice: inspected `authoring-kit/audit.json` and final literal-target/validation additions in this ledger, metadata of the completed637 audit. New changed-file inventory: root/core/extension `package.json`, `package-lock.json`, `crl-vscode/src/mvDirectEdit.ts`, `mvDirectEdit.test.mjs`, `answerEditing.test.mjs`, this ledger and subsequent metadata-only `authoring-kit/audit.json`. No dependency, grammar, emitter, activity, engine, session/driver, KELP or clinical-policy change. No owning tag changes; three new untagged test cases are dispositioned below.

| Changed behavior/assertion | Disposition and evidence |
|---|---|
| `.gitkeep` falsely treated as a foreign generated definition by the shared load/save inventory | Existing direct-edit guidance sufficient: question/answer edits publish owning CRL and generated definitions directly; repository scaffolding is not generated output. The private basename-exact predicate excludes `.gitkeep` only, and carries live path/bytes into replacement CQL/FHIR trees. Not a new CRL/CEL semantic or authoring syntax. |
| New question fixture: root/nested, empty/nonempty `.gitkeep` in both lanes | Existing guidance sufficient; `mvDirectEdit.test.mjs` test `scaffolding placeholders preserve load freshness, publication and rollback without entering definition drift` uses real configured policy compiler and journal. Freshness is current before/after edits; placeholder-only byte changes leave definition digest unchanged. Injected publication failure after FHIR lane asserts rolled-back/source restoration and exact placeholder preservation; successful question save updates CRL/PD and preserves placeholders. No new concurrency or KELP guarantee. |
| New negative fixture: foreign regular/hidden `.cql`/`.json` beside placeholders | Existing guidance sufficient; same file test `ordinary and hidden foreign generated artifacts still block load and save even alongside placeholders` checks all four rows, freshness unknown and save refusal naming actual foreign artifact, with unchanged source/foreign bytes. No blanket hidden-file exemption. |
| New answer fixture: update/create/delete with both lane placeholders | Existing local terminology/direct-edit guidance sufficient; `answerEditing.test.mjs` test `answer CRUD preserves scaffolding in both generated lanes while publishing terminology and FHIR` uses real planner/journal, both root/nested bytes preserved after each operation, CRL terminology, ValueSet display and CodeSystem definition assertions. Existing coding/classification and foreign-terminology restrictions unchanged. |
| Versions/lock/coverage/audit stamp | Not author-facing semantics: lockstep patch version, no dependency changes, inspect literal reviewed target separately. |

Review: native impl1030 plan0C1I0N Accept1 adds load freshness coverage;1031 code0C1I0N Accept1 corrects fault injection wiring, final0C0I0N converged. External unavailable; no whole-panel claim. Original blocker reproduced before production fix (38pass3fail); corrected owning41pass. Full release source/installed gates recorded separately. No new kit content/example/claim/tag, native execution or clinical-fidelity claim. Native/Linux evidence may be retained only after explicit unchanged runtime/output comparisons; actual installed scaffolded editor qualification is separate.

Source validation: core5508passed/32skip, actualMCP passed, extension1583passed/3expected-failure controls; exact fullsource log and installed release receipts recorded separately.

## Quantity intake maintenance — kit 2.31 / issue 324

Baseline: b127c1e2768c4ecaed6f920ce96c33301918086a, audited schema 2.30/content 4a3a5aeac2e0731dacaaceb5083944d2e20f80eca7e6255e8b453a4adf573bea. Target: 77d7351fa71ed6e4ed581f57de51a6208a7842f0. Reviewed schema 2.31/content 713344a161486ea034ec04d45fe5a465a79d8ec35da6293a9a1cc030ea9f8495. Separate metadata stamp finalized after content review/verification; source identity distinct from released638/kit2.30.

All baseline-to-release638 changes inspected: root/core/extension manifests and lock version identity, audit metadata and final reviewed target text in this ledger; metadata-only, no unseen language change. New complete changed-file inventory: docs/CRL-NORTH-STAR.md, docs/typed-intake-answers.md, authoring-kit/index.ts/navigation.ts/requirements.ts/quantityIntakeExample.ts, this ledger, authoring-kit/tests/authoring-kit.test.ts/query.test.ts, cli/tests/run-mcp-server.test.mjs, crl-vscode/src/mcp-server.test.mjs, emit/publicationProgram.ts/publicationHasValue.ts/publicationQuantity.ts, cql-emitter/renderPublicationProducer.ts/renderPublicationSelection.ts, validator/useSiteTypeValidator.ts, emit/tests/publicationHasValue.test.ts/quantityIntake.test.ts, subsequent audit.json metadata. No grammar, engine, driver, activity, dependency, KELP, customer policy or MV sidecar change. The operator's existing two MV files are excluded and preserved.

| Change/owning assertion | Disposition |
|---|---|
| Quantity rejected by selected-value presence admission/use-site validation | Kit updated: rule text-answers, canonical typed-intake doc and charter now admit Quantity. Existing exact syntax and Record/Observation most-recent contract retained; no new integer type. |
| Quantity presence numeric slot versus wrapper | Kit updated: quantityIntake.test.ts tagged text-answers:quantity-presence, rows missing/valueless/unit-only/extension-only numeric values false; zero, dimensionless 1, annotated session count/rate, d/wk/h/d, UCUM code taking precedence over display all true. Existing adaptation errors for bad type/nonfinite/missing unit/non-UCUM/comparator remain errors. Valueless unit metadata deliberately keeps prior unanswered contract; UCUM lexical validity is not claimed. produceHasValueCandidate preserves selected validity/direct provenance; newer valueless clear and selection conflict checked. |
| Optional numeric evidence versus required result gate | Kit updated: text-answers:quantity-workflows uses pure shared quantityIntakeExample.ts, served numeric-intake-reference.crl/cel and companion requirements/navigation. Real validate/emit/CEL/CRE/profile assertions: three Quantity question profiles, compound same-outcome guard returns one Review for blank and zero/rate answers. Required single unqualified when withholds Review until all presences true; false empty result distinguished from null pause. Qualified imported owner executes through all layers. Synthetic package canonicalBase/date recorded in test; served kit context uses its existing emitted artifact requirements and actual reference-artifact gate. No customer fidelity claim. |
| Existing test rejects Quantity presence | Kit updated: publicationHasValue.test.ts now asserts admitted selected Quantity presence; other complex types, legacy pipelines and nonselected forms remain outside supported admission. Existing Boolean/text/dateTime/coded tests retained. |
| Unsupported threshold workaround accepted by ordinary validation but rejected by execution | Kit updated: shared publicationQuantityThresholdError keeps bounded threshold domain unchanged and rejects unsupported d/wk,h/d,1 plus prototype-key strings in validation and emission/CRE. Presence does not require these thresholds. No arbitrary UCUM threshold conversion claim. |
| Whitespace-only populated Quantity unit identity | Existing exact-unit guidance sufficient: native code1033 found the CRE trim versus CQL empty-string mismatch. Native before-control confirms U+00A0 survives and incorrectly returns Review; after-control rejects ASCII space and U+00A0, while valueless blank metadata and valid zero still return Review. renderPublicationSelection.ts uses the exact ECMAScript blank-character class with CQL Matches; owning Quantity parameter rows reject populated unit/code blanks. No normalization of nonblank unit identity, UCUM lexical validation or valueless-metadata tightening. |
| Native and renderer proof tiers | Kit updated: 13 fresh pinned-native controls in tmp/quantity324/native.cjs and E:/crl-scratch/quantity324/native-r1/verification.json independently check native Task outcomes, three quantity questions, blank/zero/count/rates, valueless metadata/primitive-extension rows, invalid-unit/comparator/missing-unit, selection conflict, actual QR zero extraction and explicit QR clear against historical values. Rendered Edge bundled LForms43.1 actual native Q checks zero with unit1 and rates d/wk,h/d, Quantity export and count clear preserving siblings with 0pageerrors; screenshot inspected. Explicit units are entered; no unit inference/default, installed-extension certification or persistence reconciliation claim. |
| Schema/hash/discovery/artifact-count pins | Not new language semantics: schema 2.31 and actual hash/24 artifacts/10 executable paired references updated in owning kit/core-MCP/extension-MCP tests. Complete overview index remains bounded below 38k after two new artifact entries/aliases; no truncated index. Initial stale inventory/sort/count/hash/changelog failures retained and corrected against actual payload, not weakened behavior assertions. |

Tag delta: adds text-answers:quantity-presence and text-answers:quantity-workflows; existing selected-presence tag retained. All new/changed untagged negative, clear/conflict, threshold and import cases dispositioned above. All active copies of blanket Quantity-presence refusal corrected; historical audit ledger observations remain dated evidence. New guidance reachable through Number/Quantity/count/sessions/rate/d/wk/h/d aliases and paired artifacts; complete actual kit context is materialized by the reference-artifact emission/CRE gates.

Source evidence: 94 initial owning tests pass, later numeric26/kit215 =241 pass after two prototype-negative rows and corrected served-context pins. Broad345/347 passed before correcting two mechanical kit inventory/count pins; its 132 numeric/use-site/BMI owning tests passed and final241 reruns those corrected kit gates. Final numeric29 and affected parity116 pass; ordered core/extension builds/types and actual core-MCP retrieval pass, extension-MCP36 pass with its mandatory fresh rebuild. Thirteen native workflow controls and four fresh post-fix native unit boundary controls pass; actual LForms export/clear passes. Source code review completion recorded separately. Native plan1032:0C2I0N Accept2 (valueless metadata scope and actual rendered control). Native code1033:0C1I0N Accept1 aligns whitespace-only unit validation after reproduced NBSP mismatch; final0C0I0N converged after fresh native controls and ledger review. External unavailable after earlier failures, not retried. Existing published638/audited2.30 remain unchanged until a separately authorized release.


## MV/KE requested-state workflow maintenance — kit 2.32

Baseline `77d7351fa71ed6e4ed581f57de51a6208a7842f0`, audited schema2.31/hash `713344a161486ea034ec04d45fe5a465a79d8ec35da6293a9a1cc030ea9f8495`. Target reviewed content: `995a38d85ff6b5b90c81a7dfc7c66808661315c9`. The separate metadata-only stamp binds this existing full commit SHA; no uncommitted work is represented as an audited SHA. Reviewed through core9693a02f3, UIcf87b08ab and KE60a8064ae. Canonical content now schema2.32/hash `ce4f381b5c3d07884093106821955958aaea4f1226c1cef30f60b5252b29330e`; this maintenance identity is finalized in the separate metadata-only stamp.

Operator authority replaces cross-scope MV Save: "keep the scope to MV"; "KE cannot write the MV flags to mark them Fixed"; out-of-band messages suffice. Q/A requested-state flags are MV-only; separate KE application updates content; MV manually marks Fixed and Approved. Old direct-save tests and teaching are patients, not reasons to retain a forbidden MV write path. Independent human source editing and historical recovery remain intact. No grammar, emitter meaning, engine/JRE/driver, dependency, customer policy or new concurrency/receipt system changed. Two operator-owned Bleph MV files are preserved and excluded.

Complete baseline-to-target and pending changed-file inventory (including metadata, tests and fixture):

`docs/fixtures/ke-updates.json`, `docs/ke-updates-command.md`, `docs/mv-presentation-patches.md`, `docs/named-answer-valuesets-and-presentation.md`, `docs/shared-presentation-editing.md`, `packages/crl-vscode/src/branchQuestionnairePanel.ts`, `packages/crl-vscode/src/correspondenceCockpit.ts`, `packages/crl-vscode/src/extension.ts`, `packages/crl-vscode/src/flagActionDrawerHtml.test.mjs`, `packages/crl-vscode/src/flagActionDrawerHtml.ts`, `packages/crl-vscode/src/flagPlacement.ts`, `packages/crl-vscode/src/keQaApply.test.mjs`, `packages/crl-vscode/src/keQaApply.ts`, `packages/crl-vscode/src/keStaticPresentation.ts`, `packages/crl-vscode/src/keUpdatesCommand.ts`, `packages/crl-vscode/src/mcp-server.test.mjs`, `packages/crl-vscode/src/mvDefinitionFreshness.ts`, `packages/crl-vscode/src/mvDirectEditHost.test.mjs`, `packages/crl-vscode/src/presentationProposal.ts`, `packages/crl-vscode/src/qaFlagEditing.test.mjs`, `packages/crl-vscode/src/qaFlagEditing.ts`, `packages/crl-vscode/src/qaFlagEditingFixture.mjs`, `packages/crl-vscode/src/qaRequestHost.test.mjs`, `packages/crl-vscode/src/routeCards.ts`, `packages/crl-vscode/src/routeCardsWebview.ts`, `packages/crl/src/authoring-kit/audit.json`, `packages/crl/src/authoring-kit/index.ts`, `packages/crl/src/authoring-kit/navigation.ts`, `packages/crl/src/authoring-kit/tests/authoring-kit.test.ts`, `packages/crl/src/authoring-kit/tests/coverage.md`, `packages/crl/src/authoring-kit/tests/query.test.ts`, `packages/crl/src/authoring-kit/tests/reverse-claim-map.md`, `packages/crl/src/cli/tests/run-mcp-server.test.mjs`, `packages/crl/src/flags/flagVocab.ts`, `packages/crl/src/flags/mvFlag.ts`, `packages/crl/src/flags/mvFlagReview.ts`, `packages/crl/src/flags/qaEditRequest.ts`, `packages/crl/src/flags/tests/flagVocab.test.ts`, `packages/crl/src/flags/tests/qaEditRequest.test.ts`, `packages/crl/src/index.ts`, `packages/crl/src/mcp/presentationEditing.ts`, `packages/crl/src/mcp/server.ts`, `packages/crl/src/results/current.ts`.

The interval's earlier audit.json/coverage changes finalize the prior Quantity audit only: inspected and dispositioned as metadata, with historical claims unchanged. Native code review packets contain complete source diffs/new files for each feature slice; current guidance before-state is preserved in tmp/mv-ke-workflow/guidance-before.md. The staged fixture JSON is generated from the owning test's verbatim fixture function and shared pure qaFlagEditingFixture, with KELP's supplied neutral project graph; no easier authoring substitute. It contains33 files, actual current request IDs/revisions, read-only discovery and compiled preview. Its graph has not been independently qualified by CRL's tests as a KELP lifecycle or access policy.

| Changed claim/case family | Disposition, exact owners and proof limits |
|---|---|
| Flag vocabulary/schema and reserved UI requests | Kit updated: mv-wording-patches and review-flags. flagVocab.test.ts phase-vocabulary now checks ten tags and excludes the two reserved editors from the four general MV type/issue-label selectors; extraction enum/aliases/field validation retained. qaEditRequest.test.ts `only dedicated Q/A UI creates reserved types` rejects generic creation of both types, and malformed reserved payload cases check absent/mismatched payload, wrong schema/identity. mvFlag/coerce schema1 legacy and schema2 request loading preserve intended lifecycle. No generic MCP authorization is inferred from category. |
| One current-state record and qualifications | Kit updated: qaEditRequest.test.ts `question identity excludes wording, distinguishes presentation scope`, update→delete/original baseline, create→delete/cancel, return-to-baseline/revert, applied-baseline amendment, answer coding/system identity, unsafe-path five rows and required canonical consumer qualifications. qaFlagEditing.test.mjs `Q save previews, reuses one flag and reverts with every other artifact byte unchanged`, scoped/default identity, answer edit→delete, pending create→edit→delete, missing qualifications/final-member/external refusal. Stable identity is tied to actual presentation text owner and terminology/system/code; existing inherited-description-removal actual planner regression proves same flag remains reviewable. |
| Manual lifecycle on all MV flags | Kit updated: review-flags and mv-wording-patches. qaEditRequest.test.ts `manual Pending -> Fixed -> Approved blocks completion until approval` checks illegal premature approval, Fixed still isOpen, Approved completion and serialized preservation; normal resolved creation refused, meaningful amendment resetsPending, unchanged generic/Q/A saves and equivalent aliases preserve status, legacy resolved MV approved and KE open/resolved unchanged. Actual built core MCP run-mcp-server.test.mjs manual lifecycle check uses real create_flag/set_flag_status, premature approval domain failure, fixed→resolved alias approved, repeated no-op and legacy alias. No KE write, machine fix detection or attestation is promised. |
| Actual MV host Save/read-only/status behavior | Kit updated: qaRequestHost.test.mjs `actual cockpit Q/A Save writes flags with no source publication or KELP dependency` uses actual extracted Save functions, real store/CRL and all-other-byte invariant. Stale pin/arbitrary ID refused; Q/A-only manual status permitted. pin construction applied-deletion local+external vocabulary regression retains controls; mixed installed/local branch skips nonlocal owner without throwing. qaFlagEditing.test.mjs Fixed mismatch remains visible; Approved renders subsequent authored content; Approved historical create/delete excluded from final-member guard. flagActionDrawerHtml tests now render Pending/Fixed/Approved and no generic mutation controls for all three reserved states. |
| Existing direct-save host tests removed; historical source helpers/recovery retained | Kit updated boundary, not author-facing loss: removed tests specifically assumed MV Save publication/locks/receipts and automatic demotion, forbidden by current scope. Independent queued rebuild/pin retarget/freshness/banner/interactive metadata checks remain; two actual historical recovery-picker/refresh checks restored. Existing mvDirectEdit/answerEditing helpers and file transaction remain available for authorized source workflows; not taught as MV Save. Old historical audit/release observations remain dated evidence. |
| Pinned UI/current preview contract | Kit updated: routeCards/routeCardsWebview/branchQuestionnairePanel/cockpit adapters carry requests and refresh pins; editor mutual exclusion, pencil/trash icons, expanded-editor plus, compact answer list and manual comparison/status controls. Actual current browser controller10checks/0errors (request-ui.png/rendered-verification.json) exercises forms, pendingpreview/deletedrow, mutually exclusive editors, plus visibility and generic reserved guards; pure render and real host owning tests check card contents. No installedVSIX claim. |
| Separate KE application and output ownership | Kit updated: keQaApply.test.mjs real preview/discovery checks full compiler/source diffs and no artifact write; selected fingerprint divergence and authored conflict refuse; producer ok:true with failed1 blocks publication. Five explicitly enabled native cases qualify word/description and local ValueSet/CodeSystem updates plus generic CommunicationRequest ActivityDefinition byte preservation; matching desired source with old outputs regenerates; current ordinary native forms missing help repair without native rerun and unchanged repeat. All tests assert unchanged MV/provenance bytes, stillpending flags and actual registered command result despite cosmetic refresh failure. Core current.ts exports only existing manifest/input/definition/file freshness checks; source equality alone cannot qualify outputs. |
| Deleted selected routes and native proof | Kit updated: keQaApply.test.mjs `deleted selected answer is cleared in CEL, test data and static responses while expected outcome remains authored` creates replacement/deletesyes, removes whole tokenized CEL value field at actual defined-by source/coding binding, asserts affected Selected case, preserved expectedMet and cleared data/static QR. Both saved MV/regression source CEL are scanned by implementation; this native fixture qualifies its MV route, not every possible FHIR datatype/hierarchy. Candidate compilation/native generation preserves identity, but does not compare expected dispositions; human review explicitly required. |
| Static question descriptions and rendered proof | Kit updated: concept-presentation, both presentation companion docs and reverse-claim-map distinguish unchanged engine omission from KE help enrichment. keQaApply.test.mjs real native cases assert help artifacts and current-output repair/idempotence; helper refuses ambiguous canonical/text contexts. Actual shipped static-form renderer + vendored LForms/Edge uses the saved native Q/QR; edited question, selected RequestedYes input display, accessible help control, visible RequestedDetail popover and original yes coding export pass,0pageerrors; screenshot inspected. Earlier harness failures used text locators for input values/hidden help copy; corrected to actual input and visible popover, no product change. Question help qualification does not claim native answer-description rendering, interactive enrichment or clinical truth. |
| Interrupted publication/recovery | Existing file transaction reused; kit/contract updated for explicit recovery. keQaApply.test.mjs `actual KE command exposes interrupted recovery, blocks application, rolls back only its artifact` injects EditInterrupted after first publication, actual discover/recover handler, otherartifact unchanged and original full tree restored; `KE recovery preserves conflicting external bytes and continues to block publication` refuses overwriting unrelated authored bytes. Artifact-isolated local journals are not MV flags or a new lock system; KELP still owns scope concurrency/Save/unlock. |
| KELP/Spaces contract | Kit/doc updated; peer-owned integration limitation explicit. KELP accepted command direction/root/entity mapping, pendingexplicitQ/A-only Updates filter, complete readonly snapshot requirement; ordinary findings separate. supplied graph is neutral illustrative v0.10.1, no universal tests key; adapter must map actual configured owners and full writes before lock/apply/recover. Spaces reports boundary compatible with paths-mv/paths-ke and recursive rules live; CRL does not independently certify that deployment. No receipts/provenance write; manual MV states/out-of-band notifications. Native generate, local apply, KELPSave and medical approval are separate. KELP code/review/installed release remain pending peer facts. KELP decoded/materialized the original33-file payload with exact hash5e415007030a9f76bc7f405e925f3cb96ce20af2c90f7b9f6da60fa95d930245, but executed no payload/apply/lifecycle. Its original-source clarification changed the unreleased CRL metadata field from hasSource to hasCrl; all fixture file-content strings and request IDs/revisions remain unchanged. KELP supplies reserved original-document presence separately for the KE filter. |
| Canonical guidance/discovery/delivery identities | Kit updated stable mv-wording-patches in place, shared-wording-editing scope boundary, review-flags/manual states, concept-presentation help qualification; navigation aliases route retired patch searches and new QuestionEdit/AnswerCRUD/KEUpdates to replacements. Existing query discovery parameterization adds those three rows. MCP presentation preview description and freshness UI message corrected. Final code review1041 Accept3 corrects Revert to request withdrawal (never source undo, even while Pending after KE apply), artifact-root versus entity-folder invocation, and regeneration messaging without assuming pending requests. Historical README/release claims left dated, not rewritten as new release claims. Schema2.32 and exact payload hash repinned in core kit/core MCP/extension MCP owners; no new CRL example needed because this is workflow guidance with existing tested pure synthetic inputs. |

Tag delta: no owning tags removed. Existing review-flags:phase-vocabulary tag is retained with changed ten-tag assertion; existing verify-loop:kit-discovery gains three new workflow queries. New stable tags above existing owners: mv-wording-patches:current-state, :answer-delete, :reserved-ui, :mv-only-save, :ke-static-apply, :deleted-selections; review-flags:manual-mv-review. Untagged changed/new cases are dispositioned by the rows above, including UI/error/recovery/internal fingerprint cases. No separate duplicate behavioral suite was created.

Review/validation status: core model109PASS + actualMCP, UI7files83PASS + current rendered10checks, KE10/10PASS (fivecandidate/recovery tests and five realnative scenarios), ordered core/extension builds/types. KE initialnative7-case run5pass2fail corrected7/7, then expanded10/10 after review fixes. Native plan1034/core1035, UIplan1036/code1037, KEplan1038/code1039 converge; final1039 reviewed code0C0I0N, Accept2 recovery/idempotenthelp. Todo4 plan1040 important1Accepted broadens linked active-guidance sweep and renderedhelp qualification. External Anthropic unavailable after earlier failures, no retry; native-only coverage is reported. Initial allflags/kit356unique cases355passed/1mechanical changelog-comment failure; corrected owner90PASS then final completekit suite rerun after Revert clarification. UI/extensionMCP initial105cases104PASS/1boundedVM missing actualisQaEditFlag binding; corrected real-function binding yields37PASS (MCP36 plus flagWorkflow1), previous6files69PASS retained. Core actualMCP passed. Final complete kit suite218PASS after the Revert correction; the unchanged138 flag cases retain their qualified evidence (356 unique kit/flag cases). Fresh extension MCP36 plus KE candidate/recovery5 =41PASS, with five native cases deliberately skipped in that non-native rerun; prior real-native10/10 qualification remains current because only the discovery field hasCrl and test tags changed after it. Mandatory ordered builds/types passed. Fresh actual core MCP passed with final kit hash. Native code1041 initial0C3I0N Accept3 (Revert semantics, artifact-root invocation, generic drift message), final0C0I0N converged. KELP confirmed hasCrl/original-source distinction and no further contract clarification; all33 fixture file-content strings remain unchanged. Final metadata delivery passed: explicit built-core export emitted schema2.32/hashce4f381b5c3d07884093106821955958aaea4f1226c1cef30f60b5252b29330e bound to reviewed content995a38d85ff6b5b90c81a7dfc7c66808661315c9. Both freshly built actual core and extension MCP full JSON (canonical fields) and exact Markdown equal the inspected export; both report contentMatchesAudit:true and24 artifacts. Full Git target resolves, baseline ancestry and committed index/navigation bytes equal current audited content. Ordered metadata rebuilds/extension typecheck passed. Evidence tmp/mv-ke-workflow/audit-delivery-verification.json and exported authoring-kit files. This metadata-only stamp does not claim installed or peer lifecycle qualification. Source feature/kit are not installed or released;6.4.38/kit2.30 still deployed candidate, MR11 Automate Request remains deferred.


## MV flag host evidence maintenance — release 6.4.40

Baseline audited content `995a38d85ff6b5b90c81a7dfc7c66808661315c9`, schema2.32/hash `ce4f381b5c3d07884093106821955958aaea4f1226c1cef30f60b5252b29330e`; Reviewed target `18b920a20c23d81b4156dabbceced2d9df6c2368`, schema2.32/hash `ce4f381b5c3d07884093106821955958aaea4f1226c1cef30f60b5252b29330e`, finalized in this separate metadata-only stamp. Canonical kit content and schema are unchanged. All baseline-to-target paths inspected: prior `authoring-kit/audit.json` and coverage metadata inspected as the completed workflow stamp; three correction files below plus this ledger and subsequent audit metadata. Independent published639 branch changes only4package/lockfiles and dates its Quantity audit scope; release640 merges that metadata, preserves2.32 content and excludes two operator MV files.

| Changed owner/claim | Disposition and evidence limits |
|---|---|
| crl-vscode/src/flagWorkflowHost.test.mjs | Existing guidance sufficient: review-flags and mv-wording-patches teach manual Pending/Fixed/Approved and meaningful edits resetting Pending. Bound the real built isQaEditFlag/mvReviewStatus/transitionMvFlag/renewMvFlag functions into the existing VM of actual private host handlers; no fake lifecycle. Existing validation-record case refuses premature resolved with no save, writes Fixed then Approved, edits an Approved description back to Pending, retains confirmed deletion. New owning review-flags:manual-mv-review tag on that existing case; no duplicated suite. Other stale ownership, policy, busy/recovery, authoring read-only, Answer/Ignore, field-correlation and relationship assertions remain. |
| crl-vscode/src/cockpitWebviewScript.test.mjs | Existing guidance sufficient/not new runtime behavior: four source-pattern tests assumed the old spread-status, current-status validation and unconditional timestamp write. Patterns corrected to reviewed manual helper and Pending validation; whitespace variation admitted for the actual single-flight call. Description-only case now states isolated description payload with manual-review renewal, preserving retyping/relabeling exclusions. These static assertions do not prove execution; real host VM and core owning lifecycle cases supply behavioral evidence. No owning tags removed. |
| crl-vscode/src/correspondenceCockpit.ts | Not new behavior: correct the stale description-only comment that promised preserving status verbatim. Tag/gist/fields remain preserved, meaningful MV edits renew Pending. Product logic, engine, driver, dependencies and public command contract unchanged. |
| Full-suite coverage gap and release limits | Initial bumped640 core5563PASS32skip plus actual MCP. Extension14FAIL1578PASS3expectedfail5skip: four old static patterns and ten missing isQaEditFlag VM bindings; exact failures preserved. Corrected202 owning tests PASS with mandatory fresh builds/types (root package638, same product logic); isolated640 full extension rerun1592PASS3expectedfail5skip across101files (222.47s). Existing native10/10, pinned browser10/static5 checks are source evidence; installed640 command/UI/MCP/native qualification and release/Linux/registry remain separate gates, not implied by these host fixes. |

Baseline whole delta and old/new tag ownership inspected; new manual-MV tag adds an existing behavioral owner, with no lost assertion or unknown rule. No new CRL reference example is needed: these are actual host tests of already-taught workflow. Native correction review1043 converged0C0I0N (Accept0/Refine0/Reject0); actual targeted log202PASS checked. Post-stamp explicit export and both freshly built actual MCP full JSON/Markdown equality are required before committing this stamp, recorded in tmp/release-6.4.40/audit-delivery-verification.json. This delivery verifies schema2.32/hashce4f381b5c3d07884093106821955958aaea4f1226c1cef30f60b5252b29330e and literal audited target18b920a20c23d81b4156dabbceced2d9df6c2368; it does not qualify installed or peer lifecycle behavior. Published639 delivers Quantity and kit2.31, not this workflow; MR11 Automate Request remains deferred.

## Windows policy-owner evidence maintenance — release6.4.40

Baseline audited content18b920a20c23d81b4156dabbceced2d9df6c2368, schema2.32/hashce4f381b5c3d07884093106821955958aaea4f1226c1cef30f60b5252b29330e. Reviewed target551d2dfb770e7cef5cf2998fcdd59f99a7a75d12, schema2.32/hashce4f381b5c3d07884093106821955958aaea4f1226c1cef30f60b5252b29330e, finalized in this separate metadata stamp. Whole delta includes ab405ea4d audit/coverage metadata, inspected as the preceding completed host-evidence stamp; only two path-correction owners and this ledger are new implementation/evidence. No canonical kit, schema, hash, reference CRL input or tag changes.

| Changed owner | Disposition and measured limits |
|---|---|
| crl-vscode/src/mvDirectEdit.ts | Existing guidance sufficient: local source ownership remains required. Replace only final resolved-path string equality with platform-native relative-path equality. Installed VS Code passed a lowercase drive letter while the CEL suite retained uppercase; one actual owner incorrectly failed. Independent-root count, diagnostics and generation checks remain. Windows comparison follows Windows casing; POSIX distinctions remain. No KELP/lock/scope or clinical change. |
| crl-vscode/src/mvDirectEdit.test.mjs | Existing cross-library independent-owner test gains the actual Windows alternate-drive-case row, with distinct input assertion and real checker invocation. Red1FAIL22PASS in windows-owner-red.log; green owner+KE candidate/recovery28PASS5nativeSKIP in windows-owner-green.log. No mock, duplicate suite or removed assertion/tag. Five native skips retain prior source qualification; actual installed native apply is a separate pending gate. |
| Installed/full-suite evidence | Initial installed640 exact payload/activation/staging/fullkit and both MCP generic native checks passed, but actual KE preview failed the owner comparison. That attempt is not release acceptance. Final full isolated640 extension rerun1592PASS3expectedfail5skip (101files) passes; rebuilt installed command/UI/static gates remain separate and pending. Native plan1044 converged0C0I0N; code1045 converged0C0I0N, no corrections. Post-stamp explicit export and both freshly built actual core/extension MCP full JSON/Markdown identity are required before committing this stamp; receipt tmp/release-6.4.40/audit-delivery-verification.json records literal target551d2dfb770e7cef5cf2998fcdd59f99a7a75d12 and unchanged schema2.32/hashce4f381b5c3d07884093106821955958aaea4f1226c1cef30f60b5252b29330e. This does not certify installed acceptance. Published639/kit2.31 remains the public build; peer lifecycle and MR11 deferred. |

All changed/added test rows dispositioned above; no owning tag lost and no new CRL example is needed for filesystem identity. Audit does not imply installed acceptance or customer deployment.

## Windows scratch/source identity correction — release6.4.40

Baseline551d2dfb770e7cef5cf2998fcdd59f99a7a75d12, schema2.32/hashce4f381b5c3d07884093106821955958aaea4f1226c1cef30f60b5252b29330e. Whole delta includes16a0517c5 audit/coverage metadata, inspected as the preceding completed stamp; four extension source/test owners below and this ledger are new. Canonical guidance, schema, hash and reference inputs remain unchanged. Operator subsequently requested a dedicated CRL KE app; this correction is source qualification, not that unimplemented UI or release acceptance. The final workflow maintenance stamp will cover the app plus this correction after qualification.

| Owner | Disposition and evidence |
|---|---|
| keQaApply.ts | Existing local-ownership/deleted-selection guidance sufficient. Three platform-relative comparisons replace case-sensitive path strings: answer source owner, deleted CEL source binding, storage equal to artifact root. Boundary checks remain. Installed VS Code scratch starts lowercase drive; compiler source metadata uses canonical uppercase. No lock/schema/semantic ownership expansion. |
| mvDirectEdit.ts | Existing independent-policy guidance sufficient. All included-set insertions/lookups and self-source comparison use one resolved Windows-lowercase key, preserving POSIX spelling. Independent root count, source diagnostics, workflow emission and final relative owner match remain. This normalizes filesystem identity; it does not relax policy ownership. |
| keQaApply.test.mjs | Existing real fixture swaps Windows scratch drive spelling for all five candidate/recovery and five native cases, reproducing the actual VS Code scratch. Red1FAIL27PASS5skip at real preview's answer-owner check. Green33PASS across owner+KE files WITH native acceptance enabled; all five native cases execute (254.85s tests,306.95s total), E default engine/cache, no fake native. Native edits/static help/repeat/deletion/MV invariance retained. No changed CRL/CEL inputs, duplicate suite or removed tag. |
| mvDirectEdit.test.mjs | Existing cross-library owner case adds lowercase root/original policy spelling on Windows. Existing alternate-drive policy row and all23 owner safeguards remain; no new suite. |
| Reviews/full suite | Native plan1046/code1047 each0C0I0N, no corrections, Accept0/Refine0/Reject0; external unavailable. Final isolated640 extension1592PASS3expectedfail5skip across101files (271.86s). Unchanged core5563PASS32skip plus actual MCP retained. Both prior installed attempts proved payload/kit/native MCP, but KE preview failed; neither is release acceptance. Final installed command/UI/static and publication gates remain pending. |

All test/tag deltas dispositioned; existing tested inputs are sufficient for a platform filesystem correction. No clinical or peer KELP lifecycle qualification. MR11 remains deferred.

## CRL Knowledge Engineer app — release6.4.40

Baseline551d2dfb770e7cef5cf2998fcdd59f99a7a75d12, schema2.32/hashce4f381b5c3d07884093106821955958aaea4f1226c1cef30f60b5252b29330e. Reviewed interval includes16a0517c5 metadata and a2578d0587e12a07981457f2b62d675e39c8e787 Windows source identity correction above. Reviewed target602bcfc8c6af0fe2e187d85bb00706fc658738e4, schema2.33/hash2560908e70c401e8d963470a1a30df67b984ef8d9bdd6248c1faec12ee8cff1e, finalized in separate metadata stamp. Explicit export and both freshly built actual core/extension MCP full JSON/Markdown identity are checked before committing this stamp (tmp/ke-app-audited-kit/audit-delivery-verification.json). Current guidance schema2.33/hash2560908e70c401e8d963470a1a30df67b984ef8d9bdd6248c1faec12ee8cff1e. Operator explicitly directs CRL to save to disk without observing KELP locks; KELP owns lock, commit, push and unlock externally. No new persisted summary/receipt or MV status automation.

| Changed owner / assertion | Disposition and evidence |
|---|---|
| keAppLaunch.ts/.test.mjs | Kit updated mv-wording-patches:ke-app-launch. Real pure qaFixture package/CRL inputs resolve a nonexistent entity-folder URI without CEL or locks. Existing managed-package test selects shallowest package below artifacts even with nested package, and refuses project-root miswiring. Unsupported supplied URI schemes are errors and cannot fall back to another artifact; only absent arguments select active file/picker. No additional CRL example needed. |
| keAppController.ts/.test.mjs | Kit updated user workflow; remaining state mechanics not author-facing. Eight distinct tests cover selected revisions/root binding, unchanged fresh preview basis, view detach/reopen with single active operation/result, invalidation during preview, failed apply/independent controller, post-failure recovery discovery, separate discovery error, explicit recovery and disposal. Injected operations prove controller semantics only, not native execution or KELP lifecycle. |
| keAppHtml.ts, keAppPanel.ts, extension.ts, extension package.json | Kit updated: crl.knowledgeEngineering.show launches selected Preview/Run app, original request baseline versus requested state, separate current source diff, local writes and external lifecycle. Nonce CSP/textContent renderer; watcher and artifact registry preserve operation across panel closure. Actual Edge production HTML has seven checks: real fixture cards, selected preview/run, result case identities without Preview, reloaded result, recovery state, literal authored markup, retained checkbox focus. Screenshot inspected. Result/failure renderer fixtures are explicit synthetic state, not native/installed qualification. |
| keQaApply.ts/.test.mjs | Kit updated mv-wording-patches:ke-app-preview; prior ke-static-apply tag retained on native test now using the real app controller. Actual source candidate combines multiple edits into one final diff per source file, includes deleted selected CEL value and preserved expected outcome, distinguishes tests/results and tests/data/fhir refreshed on Run. Package/CRL/CEL and definition units bind ephemeral basis; unrelated changed CEL is refused before Apply with MV/provenance bytes unchanged. Existing native five cases retain question/answer/help, repeat, deleted-selection, generic activity and registered command proof. Recovery message no longer requires KELP locks. No language/emitter/native engine change. |
| docs/fixtures/ke-updates.json | Existing owning fixture() and pure qaFixture are reused verbatim to regenerate33files, actual discovery/request revisions and compiled preview including new basis/refreshedFolders. No simplified substitute or customer model; illustrative graph remains peer-supplied. This is not KELP lifecycle or access-policy qualification. |
| docs/ke-updates-command.md, docs/mv-presentation-patches.md | Kit updated in place: CRL owns app/local writes; one entity-folder URI versus backend artifactRoot; source preview versus native static output; no lock observer; manual MV status and out-of-band notification. Removes stale conditional recovery/lock gate. Complete before-state and diff in code review packet, baseline a2578d0587e12a07981457f2b62d675e39c8e787. |
| authoring-kit/index.ts/navigation.ts, authoring-kit.test.ts/query.test.ts, crl-vscode/mcp-server.test.mjs | Kit updated stable rule in place with discoverable app command/Knowledge Engineer aliases, unchanged prerequisites and reference source inputs. Two new query rows in existing parameterization, schema2.33/full hash pins in core and extension protocol owners; no lost owning tags. Current audit metadata intentionally retained pending reviewed target and actual export/MCP equality. |

New tags only mv-wording-patches:ke-app-launch and :ke-app-preview; no tag removed. All new/changed untagged cases dispositioned above. Native plan1048 converged after Accept3/Refine0/Reject0 (complete source preview, fresh basis, artifact lifetime). Native code1049 first0C3I0N, all3Accepted: unsupported URI fallback, result case list, failed-publication recovery discovery. All3corrected; native code1049 round2 converged0C0I0N, no additional correction. Fresh corrected owning run17PASS5nativeSKIP/3files, fresh kit/reference/query217PASS/3files, actual Edge7checks and inspected screenshot pass. Actual source MCP36 and all5native cases passed in the initial combined run, with failed recovery assertions separately corrected; no failed whole gate is treated as passed. Initial combined source run273PASS2FAIL across7files included all five native cases; two new recovery assertions were run against the earlier loaded controller while correction was being made. It is not a passing whole gate. Fresh corrected source checks, complete isolated extension suite, final audit export/MCP, installed app/native/MV/static workflow and published artifacts remain separate pending gates. Prior unchanged core5563PASS32skip and actual MCP are retained; new kit/protocol owners are freshly checked. External review unavailable, not retried. MR11 remains deferred.

Release640 follow-through: remote candidate CI37955933907 passed5564 core tests/33skip on Ubuntu (Windows crash-cleanup case skipped), then exposed core MCP test identity pins still at2.32/ce4f381... despite current2.33/2560908... delivery. Updated exactly those two existing assertions, preserving the full protocol scenario. Metadata scope shortened to keep overview bounded; canonical content/hash unchanged. These corrections are mechanical evidence maintenance, no runtime or new behavior. Full updated candidate CI and installed qualification required before publication.


## Pending root packageId placement (2026-10-18)

Operator requests package identity at the manifest root in both content and implementation. Current last completed audit stays6be0ed61b534c6c5ad2981fb4e199ee8bc8a02f9/schema2.35/hash5a6c62de639fd4a7752669d30d021c7ff439a50d76f9072cfac033de08ed22cd; this uncommitted delta is NOT a completed audit. Exact before-state is tmp/package-id-root/before at HEAD9b3fdbe0135d9e21b3106a65ffc6956c3934c60f with previously reviewed held multi-select changes preserved. New scope: fhir-package/index.ts/.test.ts, cli/tests/fhir-package-smoke.mjs, mcp/server.ts, docs/fhir-npm-packaging.md, authoring-kit/index.ts/tests/authoring-kit.test.ts and this ledger. One operator-specified external RX manifest changes field placement only, separate from CRL source/audit. No grammar/emitter/default-engine/version/dependency changes from this delta.

Kit updated: rule fhir-packaging teaches root packageId, explicit override precedence and legacy fallback only when root absent. New owning tag fhir-packaging:package-id-placement covers actual same-fixture archive/hash equivalence with legacy location, conflicting legacy/root IDs and explicit override, and four invalid root rows(null,empty,hyphen-only-ID,number) refusing before replacing the old archive. Existing metadata-refusals rows and archive-identity shared fixture now exercise root placement; prior tags retained. The remaining32 original tests still cover the same identity/boundary/dependency/cleanup obligations. Shared real CLI/MCP smoke fixture now uses root and verifies archive identity/hash/refusal. MCP descriptions/docs and kit wording corrected together. No new clinical semantics or policy template claimed.

Evidence:38owning tests pass with actual tar7.5.22;170kit/query tests pass; actual source-bundled MCP archive smoke plus entry/full root guidance and content-hash retrieval pass; actual source CLI on the operator-supplied migrated RX artifact emits39resources and identical prior SHA239d018596e686a355056b2795c276691b41a65a8c1206deacdc482da1c05679. This is source candidate evidence, not an installed/released CRL build. Pending source kit2.36 hash138f24107d2fbcfc394e6385ee6b9f034191fe4b91d09aafb99e809f5fe5ba06; prior audit stamp deliberately unchanged and held choice-group source not released. Plan1084 native0C0I0N converged; code1085 accepted1important MCP hash-pin omission, final0C0I0N converged. Both source MCP entries and the existing core/extension expected-hash assertions verified. Scoped delta also includes core cli/tests/run-mcp-server.test.mjs and extension src/mcp-server.test.mjs hash pins; no full normal MCP-suite or installed/release pass claimed.


## Release6.4.42 completion interval - schema2.36

Baseline6be0ed61b534c6c5ad2981fb4e199ee8bc8a02f9 (schema2.35/hash5a6c62de639fd4a7752669d30d021c7ff439a50d76f9072cfac033de08ed22cd); working base9b3fdbe0135d9e21b3106a65ffc6956c3934c60f. Reviewed content target `414dc98ba6070ca706d6d7637ffea06e7da3720e` is bound in this separate metadata-only stamp, schema2.36/hash4d90afadf04e1de61f8cd3e740a49a0841a981667b4952ed9fc20054abf01a99. Single schema increment2.36 covers held groups, rootpackageId placement, runtime availability and search aliases; current canonical hash4d90afadf04e1de61f8cd3e740a49a0841a981667b4952ed9fc20054abf01a99.

Complete committed baseline-to-base inventory comprises74paths:68docs/codification-codespace-pilot paths (pipeline templates/provisioning, frozen2.35cache and reviewed customer-binding examples), root/2package versions+lock, prior audit.json and coverage finalization. No language/compiler/test runtime source changed in those committed74paths. The68pipeline paths are not current language teaching: they preserve intentionally pinned6.4.41/kit2.35 pilot execution contexts; no deployment or customer-authority migration is inferred. Prior release versions/lock are package metadata; prior audit delta is inspected metadata finalizing the saved baseline. Complete exact inventory retained in release evidence (audit-committed-delta.nul) and code review packet; no whole runtime/test file is excluded.

The pending feature, rootpackageId and demo additions are inventoried and dispositioned above and below. Original two operator Bleph MV files excluded, original hashes preserved.

| Additional changed owners / assertions | Disposition and evidence limits |
| --- | --- |
| results/spawn.ts; patches/cqframework/cli-build.json; presentation-choice-groups/candidate.json,README.md,nested-jars.json | Kit updated concept-presentation protocol availability. Default6.4.42runtime uses existing qualified781dd60bc1c8a065980a5a9a1c373b403c61c3cba3276f6d3f6a93100370c516 bytes, Java17 driver already built against that JAR. Complete group Java patch plus inherited security patch,130nested-JAR hashes and old/new dependency-byte comparison retained. No new dependency or changed clinical logic; HTTP/XSLT paths and fresh vulnerability scan are not established by these controls. Engine asset is a GitHub prerelease to prevent triggering stable CRL npm publication. |
| concept-presentation clauses; authoring-kit/navigation.ts; tests/query.test.ts | Kit updated same canonical entry: multi-select/select all that apply/checkbox/choice group search rows must discover it first. Explicit release/default-runtime pairing, generic FHIR group fallback and authored first: selection distinguished from presentation grouping. Optional group description remains optional. Existing parser/emitter/native/client tagged assertions above provide independent proof tiers; navigation rows do not establish clinical behavior. |
| cql-emitter/tests/renderPublicationSelection.test.ts | Existing publication-selection guidance sufficient. Explicit opt-in current engine and driver identity assertions updated to promoted bytes; actual existing selector vector execution remains required before retaining native evidence. Frozen old6.4.36 Bleph fixture provenance and historical acceptance identities are deliberately unchanged. |
| examples/presentation-choice-demo; .vscode/launch.json,tasks.json | Kit example supplement, no medical authority. Six independent selected Boolean activities, three-column group, optional authored description, two fully answered CEL cases and blank Patient/ServiceRequest initial state. User observed flat otherwise firing alongside Met; corrected the intended demo to first:. Actual native confirmation gives exactly one Met Task. Debug harness now uses unmodified session adapter and released default cache, internal verified download when absent, no maintainer engine directory. Controlled user profile/cache/temp are local scratch; no global pin or customer edits. Native static generation, full-response selection/false/Clear and actual viewer rendering are separate release checks. |
| authoring-kit/identity and core/extension MCP expected hashes; package versions/lock | Same schema2.36, updated canonical content hash and exact export/MCP identity pins; no additional semantic claim. Both installed MCP servers must return contentMatchesAudit:true after separate stamp. |

No old @kit tag removed; new group tags and existing parameterized coverage listed in the opening table. Search adds4parameter rows to verify-loop:kit-discovery. All reference artifacts remain unchanged and pass existing emission gates. A tag alone is not proof; installed source/engine/driver/renderer equality and actual native execution are separately recorded in release receipts.

Operator follow-up adds portable ordinary CPG wording: cpg-input-text carries the authored group question plus each member question for engines ignoring the optional group descriptor. Descriptor member wording stays original so capable engines retain one shared heading. Existing presentationEmit test asserts both forms and grouped-host test asserts short native member labels. keStaticPresentation now indexes descriptor originals as well as ordinary input text so grouped and flat static forms retain member help; existing KE-static native test asserts the edited description on an actual display/help child under the correct member. Whole-panel collection under an older engine is explicitly not promised. Newcontenthash4d90afadf04e1de61f8cd3e740a49a0841a981667b4952ed9fc20054abf01a99, singleunreleasedschema2.36. Prior broad baseline340corefiles/5607PASS32skip,104extensionfiles/1614PASS3expectedfail9skipandactualMCPpassed; followupfinalowning/nativechecksandexactcommittedCIremainrequired. InitialabortedTEMP-under-repoattemptnotcredited.

Final source evidence before the reviewed-content commit: ordered build/typechecks PASS; fresh 274 affected owning tests PASS; both real-native grouped host and KE-static owners PASS (2/2); publication-selection owners PASS (2/2 including pinned native vector execution). One compilation supplied byte-identical emitted repository JSON unchanged to both released 6.4.41 and current engines: old six fully worded Boolean items, current one authored heading/six original short members, identical extraction definitions; receipt definitions SHA2561345843fa03bc981953858146e0cbb5ed351ae766959a32e492e03b2a2557076. Demo static forms regenerated with6.4.42/current engine. Native-only fallback plan1099 Accept1 static help, code1100 converged0C0I0N. Installed artifacts and exact committed remote full CI remain independent release gates.

Qualification-only follow-up to the 2.37 audit: `nativeWorker.native.test.ts` restricts the watchdog control compiler source path to its scratch directory. This prevents fresh checkout mtimes from implicitly recompiling the shipped driver source without the engine dependencies. Existing `native-apply-session:native-isolation` assertions and kit claims are unchanged; not author-facing. Remote failed run40482045407 is retained as the observed negative control; replacement qualification must pass before release.


## Compiled-definition reuse and engine identity — schema2.39

Prior completed audit a9724cb0fdabdeb52c05a5d8d2660ef76b39c5d6, schema2.38, contenthash a40923e661e389ed6a49334f92d4bfcaf2470c70fee008b5db720dd8326a4417. Preceding05489cf4642cb3b1c24776c59909dcd9dc0d664f inspected as audit/ledger metadata only. Reviewed content target 107bafb441ad1e4189831e19e79a8382f172c713, finalized in this separate metadata-only stamp after code review and owning checks. Newschema2.39/hash0d83f69f861b4583d6c576103d1222034c0b8873749b07e32175882e48ed5faa. No CRL/CEL syntax, emitter or clinical authoring rule changes.

| Changed owner | Disposition and evidence |
|---|---|
| results/driver/ApplyDriver.java,class,build.json; ApplyWorker.java comment | Kit updated native-apply-session: current embedded definition content may reuse compiled library/model definitions; clinical repositories/evaluated results/terminology expansion remain fresh. One generation per worker; changed MetadataResource/Binary entry wrappers from either input and strict/legacy boundary invalidate. External content URL and ambiguous nested knowledge opt out. Error/fatal/throw clears. Existing compiled-definition maintainer controls cover22boundaries; final driver/engine13actual same-path CQL edits/reverts, Patient change, ValueSet membership a/b/a, action deletion/restoration produce exact original uncached outputs. Separate good/invalid/invalid/restored control preserves both failures and restored success. These are bounded runtime controls, not all-policy clinical validation. |
| results/spawn.ts; patches/cqframework/cli-build.json; normalized-library-cache files | Kit updated derived produce-results engine identity. Completeengine98f7787af513275c7fe7c3a9b170e46e123a69718ae003060d13a3716355e56f, Java17 floor retained. Private source-built CQL5.3.0 module0dfb6101 from88693ba tag with generic normalized-identifier cache repair; eight new and21existing LibraryManager tests passed. OnlyfourLibraryManager-familyclasses differ frompriorengine, plusbuildtimestamp; all otherclasses/dependencyversions unchanged. Source-built module explicitly distinguished from upstream Maven binary. Installed delivery and full native qualification remain separate release gates. |
| results/tests/driver.test.ts | Existing binary provenance/floor owner now checks engine sidecar against default pin. WrongengineSHA red control fails and restoration green passes; no new redundant suite. |
| cql-emitter/tests/renderPublicationSelection.test.ts | Existing two real-native publication-vector tests receive finalengine/driver identities so the opt-in owner cannot silently rot. Actual native execution required before release; no changed vector/input/oracle. |
| scripts/native-acceptance/CompiledDefinitionCacheCheck.java,CompiledDefinitionExecutionCheck.java,CompiledDefinitionFailureCheck.java | New maintainer-only executable controls, not CRL teaching or public API. Reflection/captured artifacts establish cache identity/state boundaries, exact native outcomes and error restoration. No new clinical example or interpretation. |
| docs/apply-session.md; test/acceptance/bleph/README.md; docs/release-integration.md | Existing caller-owned answer/error behavior sufficient; correct current compile-cache wording and engine setup/provenance. Historicalknown-red Bleph and old engine records retain original identities. No claim those historical defects now pass. Changed runtime requires full native rerun; retry cannot reuse old-engine/driver results. |
| root/core/extension package manifests and package-lock | Release metadata only; versions aligned6.4.44, no dependency version changes. Separate release commit after final artifact gates. |
| authoring-kit/index.ts and authoring-kit.test.ts | Canonical native-apply-session current-content/freshclinical guidance plusderived engine ID update; schema/hash owner repinned2.39. No reference example changes or lost owning tags. |

Source planning/code discussions1187/1188/1190/1192 andreleaseintegration1194 record actual panels/limits. Nativeplanfinal0C0I0N; external R1/R2 concerns dispositioned with actual branch/byte evidence, no falseexternalzero claim. Sourceownerchecks, final code review, separate audit stamp, full source suite and exact installed NPM/VSIX/MCP/LINUX evidence remain explicit gates. Performance screen is not acceptance: local combinedcandidate5.49xwarm/3.26xtotal, while selected production-target concurrency6comes fromseparate stock8-vCPU32GB1/4/6/8/10measurement. No further performance tuning included.

Final audit target6aa1d10f35ede608ac6ec81e09eb87b1b4d65fff includes only one later test-harness correction after107bafb: suiteProduction's mock resolves importOriginal once in its factory, preserving synchronous real queue admission instead of awaiting another import before every queued call. All28 existing assertions retained and owning suite passes; full-suite context remains a release gate. Discussion1196 records native0C0I0N and external2C3I1N dispositions Accept1/Refine1/Reject4, including rejection of claims drawn from an unrelated primary checkout. No runtime, API, clinical or kit payload change; schema2.39/hash unchanged. This separate metadata-only stamp follows that reviewed content commit; final release-version commit remains distinct.

Final release audit target superseded by e4c1cda79a369b78f0ec2de3b6221f98f9fae64e: both existing MCP integration owners now assert current2.39/hash0d83f69f instead of obsolete2.38/a40923e6. This is a mechanical identity-assertion refresh, no new behavior or kit payload. Full core source context passed5665checks including the corrected mock and actual native publication vectors. First real MCP run correctly rejected its obsolete expected schema; both MCP paths and complete extension suite must pass with refreshed pins before release. No failed-run pass claimed.

Current audit target23cdbcc92e5490269bfaff78961d268e4c9055b3: GitHub CI exposed the same per-call importOriginal scheduling defect in retry.test.ts. Applied the identical synchronous-admission mock already reviewed in discussion1196; all original retry expectations retained. Both owning suites pass43tests. This is a mechanical extension of that reviewed correction, not a new runtime/API/cache change. GitHub-hosted Java17 installed-runtime run40904510962 passed on prior source4cb; final target6-worker295calls/47assertions and1612filehashes independently passed on SDK a15fa35c. Retention requires explicit old/new package production-runtime/engine/driver comparison and fresh final kit/MCP verification; no claim old metadata is the new package. Schema2.39/contenthash0d83f69f unchanged; only auditrevision/coverage and compiled test payload change. Source code and clinical inputs/oracles remain unchanged.

## Dependency-only engine acquisition update - schema2.40 (2026-10-29)

Baseline23cdbcc92e5490269bfaff78961d268e4c9055b3, reviewed through4168e3074a6a2f3b08002cba4f57b8c407ebe4a8 and this dependency-only change. Target: 0aaafaf28201c4b7a6ff417a8cbf77b5bcb4b154. Prior audit-only01bab590 and version-only4168e307 inspected, no author-facing behavior changes. Changed source inventory: results/spawn.ts new engine identity; cql-emitter/tests/renderPublicationSelection.test.ts exact new engine SHA; kit index version2.40 and three existing kit/MCP identity assertions; CQFramework build manifest/new dependency patch/inventories/procedure and current README link. Package versions are a separate release commit.

Disposition: existing guidance sufficient for language/authoring, only derived engine acquisition strings and schema/hash/audit change. Canonical full kit normalized old engine identifiers to new identifiers is byte-structurally equal (release-6.4.45/kit-content-delta.json). No rules, references, examples, navigation, tags, semantic assertions or expected clinical outcomes added/deleted. Owning authoring-kit.test.ts90checks and both typechecks PASS. Engine full-JAR scan with checksum-verifiedTrivy0.75.0/fresh2026-10-29 databases finds zero fixable HIGH/CRITICAL; prior98engine one HIGH Guava. New99079b9c engine retains all CQF application classes and exact0dfb6101 normalized-cache CQL module; Guava33.7.2 runtime plus dependency graph only. Original compile API retained because newer nullability annotations otherwise require unrelated Kotlin source edits. No source workaround/driver/class overlay.

This is a mechanical dependency/identity update; no panel judgment round required under the dependency-bump exception. Full suite and installed/native release qualification are separately required and are not claimed by this source audit. Historical complete policy results remain historical; they are not relabeled as executions against this changed dependency. Final export must bind schema2.40/hashd4664026afe0d21fffa422b1f7be954d9036bf99297c47551f54388fbc908cdc and the actual stamped source commit.
Post-audit build-provenance corrections (metadata only): full source run5664pass/31skip exposed the stale driver sidecar engine SHA, then a concurrent driver rebuild correctly tripped one native reservation's runtime-changed guard. Rebuilt both Java classes with JDK17/new99079b9c JAR; d01ff0ad driver and afc6612d worker bytes unchanged. Refreshed only sidecar engine filename/SHA. Both owning suites rechecked after build stopped:12/12PASS, including native A/B/A/library/terminology/patient replacement/recovery and two-worker isolation. All original assertions retained. No full-suite replay; other341file results retained. Complete current runtime dependency inventory extracted from all132actualnestedjars replaces historical inventory link in cli-build.json; no runtime/kit content change. These mechanical metadata corrections are inspected after stamped0aaafaf2, with schema2.40/contenthash unchanged. Final packages must include the corrected sidecar and be freshly installed/checked; earlier installed candidates are evidence for their own hashes only.

#328 final review closure: source5ffad2dc contains the primary type correction; subsequent bounded correction independently mirrors existing adapter admission in the private CQL normalizer, tests both profile-refusal shapes and native foreign-system/comparator errors, clarifies opaque annotation and shared-artifact deployment limits, and corrects the browser-control ledger. Final reviewed source target c5966c5f80aad52ec582774766e7332a9bdaddf4 is stamped separately after commit. Both native code closures0C0I0N; R1 combined15findings dispositioned and bounded closure1C4I3N all8points dispositioned(5Accept/3Refine). No external zero-finding claim. Final owning compiler/kit/driver126PASS; prior affected133PASS retained because final guards do not alter valid no-declaration paths. Current kit2.43/hash0eb8c7e65c10a9c43e380971e782f04e71c4defa91e8a8025f515f85275db6a8. Profile units and CQL syntax remain source capabilities pending separately qualified released assets.

Final source qualification: all9current native test declarations covered by final8test run,3bounded control reruns and final7-row admission rerun (foreign-system/comparator included), retaining exact engine/driver receipts per run; final browser6scenariosPASS against final CQL+driver, corekit/driver126PASS, affectedneighbor133PASS. Engine2ee7aa8ea7e76b0cf10cac558fc123d4326491087ae905f65b74f9354947b8fa dependency coordinates/versions unchanged from released99079b9c;131other nested JARs byte-identical and one CQF-CR application JAR changes only two generator classes; local generator overlay only. No source evidence is relabeled as installed release acceptance. Final exact-source MCP and exported audit readbacks recorded in the shared task record.


## Release6.4.46 engine identity and independent Release Notes — schema2.43

Audit baseline c5966c5f80aad52ec582774766e7332a9bdaddf4; reviewed target dcb739d8b84a833a6a5d2aa5345d2478e7d43cf3. The intervening c65e3cbb commit is metadata-only and was inspected. All changed paths were inspected: new independent notes reader/host adapter, four focused view/export/discovery test files, catalog/README/media, release documentation/skill, extension activation/content-readiness binding and commands/preferences; engine default pin/build manifest/driver sidecar; existing three kit/MCP expected hashes and one native publication-test engine hash. Root/core/extension version bump remains a separate pending release commit.

- **Kit updated:** only derived produce-results engine acquisition identity changes from security-20261029/99079b9c to quantity-units-20261101/2ee7aa8e. Structural canonical comparison after those exact build/URL/cache/SHA substitutions is equal, excluding audit/contentHash. No rule, example, reference artifact, search navigation, syntax or clinical expectation changed. Keep schema2.43; new content hash3335e25050a9b4c5c9621780cac1838cc52c30ba2aa80e1b58d536f15ae6c8f9.
- **Existing guidance sufficient:** Quantity type syntax, standard allowedUnits/unitOption transport and exact admission remain as reviewed in #328. Actual candidate native and shipped LForms entry40/change30/clear/untouched controls passed again for synthetic media capture. Candidate generator patch/dependency recipe is unchanged. Driver rebuild against the new candidate retains identical driver bytes3d98989f and worker bytesafc6612d; only sidecar engine identity changes. Existing driver provenance owner and native publication owner use the selected engine SHA. No old fixture or medical expectation was edited.
- **Not author-facing:** notes schema/coordinator/renderer/export/host/discovery tests are informational UX and publishing controls. They neither change CRL semantics nor teach a new medical-policy rule. Source catalog permits future drafts while reader clamps; no runtime/KELP dependency introduced. Newly added tests have no kit tags, so no owning authoring assertion/tag was removed or reassigned. Existing kit/MCP assertions change only their exact payload hash.
- **Separate gates:** fresh full-JAR Trivy0.75.0 scan reports zero fixable HIGH/CRITICAL using fresh vulnerability/Java databases and no ignore file. It is not a clinical or image scan. Native code review1223 converged after discovery-continuation and manual-history recovery fixes; the external code arm remains pending at this audit and is not claimed clear. Existing complete Quantity/flag reviews1220/1221 are retained. Exact archive, full source suite, installed VSIX/staged MCP/fresh SDK and remote Linux acceptance remain required before release. This source content stamp does not claim publication/deployment.

Post-review source target d22f29c06dfd8c3ffe2294f01bece3104e351d08: independent Release Notes closure preserves latched existing view visibility, invalidates stale manual/discovery callbacks, tolerates unreferenced runtime sidecars, gives the shared release-body helper an actual CLI caller, and tests manifest/packaging inputs. These changes are not language/kit guidance. Current artifact contract now names CRL6.4.46 explicitly. Canonical schema2.43/hash3335e250 unchanged. The existing overview bound remains unchanged; concise audit prose replaces redundant narrative, with complete details retained here. Targeted query89PASS and four notes/wiring suites57PASS; current full core run5720PASS/one metadata-size failure, corrected owner89PASS,33skips. Source MCP integration passed. External code closure pending; full extension and final installed/native/Linux/publication gates not yet claimed.

Final reviewed source target 8e9b442578bdfa7076b2dc7c7005dc0f64fa55c4 includes the bounded CLI/source-binding/fallback closure and corrected complete engine inventory. New59notes/CLI/wiring assertions and final typecheck pass. Existing schema2.43 payload remains structurally equal after engine acquisition identity substitution, hash3335e250 unchanged. Corrected inventory binds all132 current hashes: one application JAR changes the two generator classes,131other JARs are byte-identical. Original engine metadata is retained with a transparent supplemental corrected manifest/inventory/source archive; executable engine2ee7aa8e unchanged. Subsequent release-version/audit metadata commits are not new language or evaluation behavior. Final installed/native and remote release gates remain separate.


## CRL6.4.48 reviewer-facing flags and self-sufficient reporting — schema2.44

Audit baseline `8e9b442578bdfa7076b2dc7c7005dc0f64fa55c4`; release before-state `b99a8b9512709907edc565f62da1d0879b33367a`. Reviewed final content target `bcfbdc5b82ea0f82dd1cbf4df224165d2bde117a`, bound by this separate metadata-only stamp; schema2.44, canonical hash `e75cae86a9517c56e4d0b277595aa66cd072ec9b257cfc4fdec27234f6892f1d`, bound by this separate metadata-only stamp. Full changed-path inventory is maintenance-6.4.48-paths.txt, including the complete32-path baseline-to6.4.47 interval, current source/tests/media/config and this ledger. No prior baseline was silently replaced. Rule deletion provenance, complete assertion diff and matching plan/code review inputs are retained in discussions1233/1234. Scope is customer-neutral software and synthetic teaching, no policy authoring or customer lifecycle change.

| Changed paths / owning observations | Disposition, claim and limits |
|---|---|
| Prior32-path interval: release-notes provider/reader removal, extension/provenance wiring, schemas/validator/build/package integration and renamed provenance test, added contract/provider/ZIP fixtures/tests, removed reader tests | Not author-facing language semantics. Full diff including old renamed/deleted tests inspected; these tests cover standalone reader removal, Spaces-owned discovery and provider content/archive contracts. Runtime, source language, clinical expectations and kit examples unchanged in that interval. AJV/schema fixture/build-only dependency and ordinary version metadata do not change clinical evaluation. Existing release-notes and provider gates remain; current86focused owner assertions pass. |
| Prior audit.json stamp d22f29c0→8e9b4425 and coverage.md final qualification line | Not author-facing: inspected metadata/ledger only. Existing2.43 canonical content hash unchanged. No future semantic exclusion is inferred from commit names. |
| authoring-kit/index.ts review-flags, all3worked create_flag examples and mv-wording-patches competing completion prose | Kit updated2.44: structured succinct question/actual quotation/supporting Description, no invented citations; an authoring agent implementing selected MV concerns writes actual Before/After or Not implemented report, preserving saved descriptions/status/history. Deterministic KE Updates app remains distinct and does not acquire an agent report lifecycle. Complete synthetic implemented and nonimplementation JSON are embedded in the canonical entry. Existing structured-context owner in authoring-kit.test.ts extracts both JSON objects and validates each through runtime Zod AND exported producer AJV schema; verifies all3KE examples have question/sourceReference/sourceQuote/description. Empty evidence is deliberate, not proof of execution. Literal sample Git SHA/flagIDs explicitly placeholders, never delivered evidence. No new clinical CRL/CEL fixture is required. |
| navigation.ts and query.test.ts | Kit updated: KE flags/MV change report/Before After aliases and mv-wording-patches→review-flags prerequisite. Existing discovery parameterization gains3rows; new review-flags:reporting-discovery owner queries the actual entry/prerequisite response and asserts full report instructions/JSON/status boundary, not a search-only match or external repository document. All entry prerequisite closure/index bounds continue to pass. |
| flagActionDrawerHtml.ts/.test.mjs | Kit updated review-flags:reader-layout. Existing owners assert Question/quotation/Description/status remain visible, Type/Workflow/sourceReference/raw IDs/revisions are in Details, legacy empty title falls back to question/target, and no Run label, redundant Requested change row or status disclaimer. Existing report owner checks escaped Before and visible After/evidence with opaque keys. Historical owner checks both implemented/deferred outcomes, same-time reports with distinct actual content, absent report without invented After, and missing Description falling back to the explicitly attributed latest reported request without saved-record mutation. Existing missing-target auto-open and KE Answer/Ignore/read-only, MV manual Fixed/Approved/edit/delete and reserved Q/A actions remain. Pure HTML assertions and production-renderer synthetic screenshots prove display, not clinical correctness or arbitrary customer histories. |
| Existing changeSummary.test.ts, flagChangeSummaryStore.test.mjs, flagWorkflowStore.test.mjs and flagWorkflowHost.test.mjs | Existing guidance sufficient: JSON fields, identity/date/evidence validation and watched-store behavior are unchanged. Existing tests exercise both schema variants, refusal of invalid proof/status fields, opaque link/hash ownership, invalidation, Answer/Ignore and manual review transitions. Windows file-symlink control remains skipped without privilege; no unsupported coverage claim. Source watcher implementation not changed. |
| Core kit/core MCP/extension MCP schema/hash identity pins | Kit updated delivery identity only. New schema/hash changes are explicit and paired; actual installed SDK + staged VSIX full JSON/Markdown equality with canonical audited export remains the release gate, not inferred from source pins. |
| release skill, docs/mv-flag-review-contract.md, docs/release-notes.md, catalog/README and2flag PNGs | Kit updated supporting contract description; user-facing changes stay visible while requestedChange remains required JSON. Release skill/editorial audience nurses/informaticists, explicit operator curation removes technical/self-notes entries without faking deployment receipts. Notes source/portable/VSIX contract tests are packaging/display evidence only. Actual synthetic production renderer+CSS captures inspected; no customer data. |
| interactiveQuestionnairePanel.ts/.test.mjs and correspondenceCockpit.ts | Not author-facing language semantics: existing Interactive FHIR Questionnaire button now toggles the actual tab and derives blue/aria-pressed styling from its live state. Open/close/manual tab disposal/policy changes notify chrome; closing retains existing session cancellation. Existing panel harness now uses actual disposal callbacks and tests toggle/cancellation/notifications plus host wiring; existing cockpit webview suite checks unrelated controls. No source definition, native answer or evaluation-cache contract changes. |
| root/core/extension versions and lockfile | Not author-facing semantics: lockstep6.4.48; no dependency/runtime/engine implementation change. Existing native/Linux evidence may be retained only after actual package runtime/engine/driver comparison, separately recorded in release evidence. |

Tag delta: no old owning tags removed. Existing review-flags:structured-context gains actual JSON variants/field roles; verify-loop:kit-discovery retains prior cases plus3newqueries. Added review-flags:reader-layout (existing renderer owners and historical outcome case) and review-flags:reporting-discovery (actual prerequisite entry). Prior release-note test additions/removals carry no new language claims. All changed untagged tests/fixtures/config are dispositioned above; no unreviewed claim is excluded by suite count.

Validation before source stamp:203kit/query/export/schema owners PASS;67renderer/store/workflow owners PASS with1Windows symlink-privilege skip;86notes/provider/provenance owners PASS. Known-bad stale reporting text deliberately injected into canonical rule fails the existing structured-context test; exact original source bytes restored, final positive owners pass. Builds/core+extension typechecks pass. Source hash `e75cae86a9517c56e4d0b277595aa66cd072ec9b257cfc4fdec27234f6892f1d`; schema2.44. Source/content audit does not assert installed delivery, full remote CI, publication or deployment. Those gates are separate.

Code-review closure: canonical force-clause field roles and completion-message qualifier corrected in place; existing owner rejects both stale instructions. Header tolerates degraded labels, borrowed request is attributed, dated Changes remain visible and report metadata grouped. Interactive chrome refresh deferred until retarget finishes and inert after disposal; actual chrome declaration and observer executed. The operator subsequently removed the extra per-policy open-state guard: the button reflects the one open tab and a second click closes it. Existing policy/branch reset behavior stays unchanged. SDK1.29.0 exported validation subpath/API directly verified; existing schema owner adds invalid baseline/tmp-evidence controls. Full installed GUI/MCP and remote CI gates remain separate.

Final bounded source owners after review corrections:203kit/schema/query/export PASS and206interactive panel/actual chrome callback+markup/flag renderer PASS. Prior unchanged store/workflow subset retained; one Windows symlink-privilege skip remains explicit. Both stale main-prose and stale force-clause injections failed the owning test and were restored byte-for-byte. Native closure1235 converged0C0I0N; external closure still pending at content checkpoint, initial full external findings all dispositioned and corrected. No installed/publication pass claimed here.

Final code closure1235: native0C0I0N; external0C3I5N dispositioned3Accept/2Refine/3Reject. Actual controller order and existing cache/history owner verified; external old completion-text citation disproved against frozen candidate. Removed ambiguous LEAN field inventory, standardized report dates and tested undefined policy chrome. Final203kit/schema/query/export and86notes owners PASS; final36panel/renderer/summary-store owners PASS with1existing Windows symlink-permission skip; unchanged cockpit/workflow owners retained. This resolves source-scope findings; installed artifact/GUI/full CI/publication are still separate.

Operator final toggle correction: remove isOpenFor and derive blue/pressed state directly from isOpen; toggle always closes an existing interactive tab. Actual panel/chrome/cockpit owners188PASS. This reverses only the added defensive selection check, explicitly requested by the operator, and changes no language/runtime/kit content or existing branch reset lifecycle. No new panel for this direct mechanical UI correction; full source/base reviews1233-1235 remain, final artifact and CI gates rerun.


## Optional uncertainty guard display — schema2.45 maintenance

REFACTOR:grounded: operator requests ordinary MV tree hiding with explicit U reveal, preserving actual uncertainty outcomes and all review identities. Prior completed audit `bcfbdc5b82ea0f82dd1cbf4df224165d2bde117a`, schema2.44/hash `e75cae86a9517c56e4d0b277595aa66cd072ec9b257cfc4fdec27234f6892f1d`. Reviewed content target `17c4cd2d2c10f4311223fed71b7888c0057abb05`, schema2.45/hash `c55212466cd02ab92714df40bbde8f6b8bfdd7ca1ce6d31690dad8d2b8f0c375`, bound by this separate metadata-only stamp; source feature base `d641e1fe87d4e653f5ffb65d2fe7e09d14deac80`. Complete changed-path inventory: maintenance-uncertainty-display-paths.txt. Baseline resolves and is an ancestor of feature base. All relevant committed and uncommitted paths were included; no native or customer-policy qualification is inferred.

| Changed paths / observations | Disposition, claim, evidence and limits |
| --- | --- |
| Intervening audit.json/coverage.md stamp `0c8c9c7f` | Not author-facing: inspected exact previous audit binding/ledger final SHA changes; canonical2.44 hash unchanged. No future changes excluded by commit name. |
| Intervening provenance/conditionAnswers.ts, crlConceptLayer.ts, index.ts; conditionAnswers.test.ts, conditionAnswersGraphs.test.ts | Existing guidance sufficient: selected-answer-aggregate, named-answer-options and publication-selection already distinguish valid coded uncertainty from missing/unknown and producer inputs from arbitrated selected results. These additions expose read-only per-condition domain metadata; they do not change source/evaluation/emission semantics. Exact subset A/C vs B, same coding identity, competing local publication refusal, any vs any-available separation, duplicate owner refusal, resolved package vs local shadow, compound/named boundary and shared Boolean graph owners inspected. No owning old tags removed. |
| Intervening answerContributions/conditionAnswerExpr/routeCards/renderers and tests/browser; flag navigation/pan, README, snapshot capture | Not new author-facing language semantics: grouped full answers per actual check, branch contribution preview and manual viewport behavior. Existing branch/aggregate teaching sufficient; no new clinical answer classification. Tests preserve full coding domains, NOT/ANY/ALL occurrence semantics, calculation/opaque refusal, source owners, selected/pinned truth, actual branch hues/glow and no implicit terminal prediction. Browser and actual private VS Code evidence recorded in1258/1259/RN039. All related changed tests/fixtures were inspected, not excluded by filenames. |
| metadata-registry.json; grammar/CRLParser.g4; ast/types.ts,builder.ts; validator/metaTagValidator.ts,validator.ts; meta/uncertaintyGuard.ts and owning test | Kit updated uncertainty-guard-display:explicit-marker. Optional durable metadata on exactly Boolean Concept or Criterion, required pass true/false, no heuristic from labels/body. Parameterized decoder covers both polarities; malformed/missing/duplicate/extra fields, invalid target and nonBoolean target refused. Criterion accepts metadata/description before its required condition in either order; duplicate descriptions still rejected (existing criterionDescription owner now expects builder diagnostic). Small existing test normalized LF; no case deleted. Registry-only formatting/old text encoding preserved. |
| provenance/crlStructure.ts and crlStructure.test.ts | Kit updated display admission limits: whole direct reference only, optional NOT polarity reversal, imported declaration's own marker, unique source owner, duplicate/malformed metadata refusal, unmarked/compound guards unchanged. This does not prove the author chose a medically correct uncertainty predicate. |
| fhir-emitter/tests/uncertaintyGuardDisplay.test.ts; shared authoring-kit/uncertaintyExample.ts | Kit updated shared reference artifact: one optional pass-false marker added to existing real kit CRL; original18 CEL expected outcomes unchanged. Owning Concept/Criterion annotation controls compare the entire serialized emitted resource set, including embedded CQL, byte-for-byte with the annotation removed, fixed authored date. Kit STEP-4 materializes actual artifact requirements/companions and executes18 CRE cases. No new native execution, compiler specialization, runtime or clinical change claimed. |
| uncertaintyGuardDisplay.ts/.test.mjs; flowPaneHtml.ts; correspondenceCockpit.ts | Kit updated display limits: only unique two-terminal unguarded topology folds. Default render opt-in only; parent incoming edge preserved; answer contributions read unfolded graph. Raw actual selected/pinned nonpass/unknown/invalid/error/unavailable and flag evidence forces full guard; unmarked/unsupported topology stays full. New answerContributions test asserts preceding preview remains Continue despite promoted terminal. Existing route/review/flag identity and execution paint keys unchanged. |
| uncertaintyHostNavigation.test.mjs; paneRevealCoordinator.ts; cockpitWebviewScript.test.mjs | Kit updated explicit navigation distinction: execute actual host dispatch/applyReveal/postReveal and coordinator ACK path. Source-unit and CRL navigation disclose hidden original target; superseded ACK ignored; replay after Hide remains collapsed. Actual placement through computeFlagPlacement onto a non-anchor nested Criterion/flagGid proxy forces full original guard. Renderer returns review-owner lookup independently of source anchors. Existing worklist-before-reveal ordering owner retained with replay-aware call. |
| flowKeyboardActions.ts, unpinnedTreeFocusWebview.ts; flowSnapshotHtml.ts; browser fixture/harness; flowPinGlow.browser.cjs | Kit updated live U/static snapshot limitation. Actual production webview/controller browser uses parsed source18 CRE cases at1200/800/420px, keyboard and pointer independent disclosure, pin visibility without false traversal, pinned/selected disagreement, forced uncertainty, model reset, inert static controls and snapshot screening. First browser failure found U interception by unpinned navigation and was fixed; prior flow-pin extracted harness now supplies actual visibility helper. Browser host bridge flag force is explicitly synthetic; actual host placement regression above supplies missing coverage. Actual extension smoke separately executes built host controls; no native claim. |
| authoring-kit/index.ts,navigation.ts,tests/query.test.ts | Kit updated2.45 optional rule, exact pass false/true teaching, shared reference prerequisite and aliases. Existing discovery owner plus new uncertainty-guard-display:discovery retrieves full rule and actual marked reference. New entry increases overview38572 bytes; bounded budget39000 replaces38000 while focused/full ratio bounds remain. Full payload before hash reproduced exactly; only schema, new rule, marked CRL artifact and associated navigation change. No hidden teaching rewrite or deleted guidance. |
| Core kit test, core CLI MCP and extension MCP identity pins | Kit updated content identity only: schema2.45/hash `c55212466cd02ab92714df40bbde8f6b8bfdd7ca1ce6d31690dad8d2b8f0c375`. No installed kit/release claim from pins; final source-built actual SDK retrieval/export parity checked separately after stamp. |

Tag delta: added uncertainty-guard-display:explicit-marker and uncertainty-guard-display:discovery; no old owning tags removed. New untagged UI/host/byte-parity cases dispositioned above. Authoring rule is optional view metadata, not a new required medical-policy convention. Unmarked customer policies remain full until their owning KE marks a genuine guard. Complex topologies deliberately stay full. Existing native proof tiers retained because entire emitted computational artifacts are unchanged by marker; CRE/UI tests are not native clinical qualification.

Reviewed content target is `17c4cd2d2c10f4311223fed71b7888c0057abb05`; review and qualification evidence follows below. Source content is distinct from released CRL6.4.48/schema2.44; no publication/deployment in this maintenance scope.


Source qualification before content commit: core/kit8files286checks PASS (including actual shared-artifact CRE and emitted-resource parity); earlier broad metadata6files69PASS retained for unchanged neighboring tags. UI8files335PASS; final ACK/navigation correction2files183PASS. Final production-controller browser three widths102checksPASS; exact current built extension in isolated official VSCode1.144ZIP profile PASS for U Enter/click/collapse/no-pan and actual host Met pin/alternate branch without false traversal. Operator installed VSCode updater lock was avoided with separate same-version archive, no operator installation changed. Failure receipts retained. CRL reviews1260/1262 and implementation1261/1263 converge0C0I0N; code review total six accepted findings including one duplicated encoding nit, no rejected concerns. Source/full payload delta inspected against reproduced exact prior hash. Final delivery/export/MCP and audit commit follow this content commit; no installed release or customer medical qualification inferred.


Final source-built delivery gate PASS: explicit export-authoring-kit script accepted schema2.45/hash `c55212466cd02ab92714df40bbde8f6b8bfdd7ca1ce6d31690dad8d2b8f0c375`, audit target `17c4cd2d2c10f4311223fed71b7888c0057abb05`. Fresh actual SDK stdio clients against BOTH built core CLI and built extension server returned byte-matching complete Markdown and field-identical canonical full JSON, audit.contentMatchesAudit=true; search/entry returned optional guard rule and marked shared artifact. Built core/extension typecheck/bundle passed after the stamp. This is source-built delivery evidence, not a published NPM/VSIX or deployed image claim. Existing computational output parity/native limits remain as stated above.


## Uncertainty display Presentation carrier — schema2.46 maintenance

REFACTOR:grounded: operator directs display settings use presentation rather than meta is. Prior completed audit/content target `17c4cd2d2c10f4311223fed71b7888c0057abb05`, schema2.45/hash `c55212466cd02ab92714df40bbde8f6b8bfdd7ca1ce6d31690dad8d2b8f0c375`; intervening `508f581392174b0ad54dd78059170e8d90cf78ac` is the inspected audit/ledger-only stamp. Reviewed content target `26a3413bf51b8679990c103fda6ce23f49f2b9b6`, schema2.46/hash `ee5ba4d8bcd791aae1d3533593eeed225f4a7530be2c5102a52361c12f6fbd93`, bound by this separate metadata stamp. Complete interval inventory maintenance-uncertainty-presentation-paths.txt includes deleted decoder/tests, all updated tests, source, docs and pending additions. No customer policy or released artifact is changed.

| Changed paths/assertions | Disposition and evidence limits |
| --- | --- |
| grammar/CRLLexer.g4,CRLParser.g4; ast/types.ts,builder.ts; criterionDescription.test.ts | Kit updated uncertainty-guard-display:explicit-marker/criterion-annotation. Existing presentation for carrier has optional typed uncertaintyGuardPassWhen; standalone role requires true/false once, question fields retain required text. Criterion.meta extension removed, original description-only prefix/duplicate parser refusal restored. New phrase remains ordinary narrative vocabulary outside the declaration. No answer type or clinical condition added. |
| emit/presentation.ts; emit/tests/uncertaintyPresentation.test.ts; existing presentation.test.ts,presentationGroups.test.ts | Kit updated display target/scope semantics; existing concept-presentation wording corrected to distinguish question versus tree-only presentation. Unique Boolean Concept or Criterion role target, independent question code/text requirements, field/default/context conflicts explicit. Shared exact whole-guard uncertaintyContext contains self Criterion only or empty Concept ancestry; descendants cannot leak outward. hasDeclaration and missing-question warnings remain question-specific. Original question/group tests retained. No new native question behavior claimed. |
| provenance/crlStructure.ts and owning crlStructure.test.ts | Kit updated occurrence/source-owner claims: direct whole reference plus NOT, actual source owner's default across foreign call, owner-local scope only on owner's own occurrence, same-name caller decision cannot select it. Actual nested Criterion provenance tests reject descendant scope and accept self. No marker inferred from names or compound operands. Existing renderer contract unchanged. |
| meta/uncertaintyGuard.ts and its test deleted; metadata-registry.json; validator/metaTagValidator.ts | Kit updated carrier, not parallel supported spellings. Removed unreleased tag/decoder/Criterion metadata support. Former concept/library/decision tag gets actionable presentation migration error; Criterion old meta grammar is refused. Prior decoder tags explicit-marker/criterion-annotation/target-validation transferred to new parser/catalog owner with both Boolean rows, malformed/duplicate, wrong/nonBoolean/ambiguous targets and migration controls. Removed registry-only status/carrier claim is an agent-derived rule, not operator clinical policy. |
| editing/presentationEdit.ts and .test.ts | Existing shared-wording-editing preservation guidance sufficient: new two-row owner edits combined or initially tree-only presentation, preserves role, writes actual questionText instead of duplicate description, and round-trips receipt/revert. Existing comment/encoding/context/editing tests retained. |
| fhir-emitter/tests/uncertaintyGuardDisplay.test.ts; shared uncertaintyExample.ts | Kit updated canonical reference to Presentation spelling; original18 CEL assertions unchanged. Existing exact entire emitted-resource/embedded-CQL equality now covers uncoded Boolean Concept, Criterion and coded Boolean with no question wording. This verifies tree-only declaration neither adds a question nor changes computational artifacts; no native rerun inferred. |
| authoring-kit/index.ts,navigation.ts,tests/query.test.ts,identity pins in core kit/core CLI/extension MCP | Kit updated2.46: concise author syntax/polarity/target/scope/proof guidance; role prerequisite includes concept-presentation. Retired search alias leads to current syntax. Viewer U/capture instructions moved to extension README. Existing full artifact emission+CRE and discovery owners verify actual canonical source; full payload/identity inspection and source-built delivery verified separately before stamp. |
| docs/CRL-NORTH-STAR.md; docs/named-answer-valuesets-and-presentation.md; extension README | Kit updated supporting documentation. Narrow old blanket presentation-on-uncoded prohibition to question wording; explain standalone Boolean Concept/Criterion tree display without creating a local answer. Same scopes and exact Criterion context as implementation. Viewer operations/snapshot limitations remain user docs. No clinical evaluation doctrine changed. |

Source baseline508f5813, plan1264 native0C1I0N Accept1 then0C0I0N; external remains unavailable and is not retried. Deleted rules/decoder/test cases preserved mechanically in1264 provenance and full code-review before/diff packets. No old kit claim silently counted as covered by a new test name. First108focused owning checks PASS including both editor rows and all3emission parity rows; new native evidence is unnecessary for unchanged computational bytes. Final core/kit/UI/browser/private-extension and MCP/export evidence follows at the final stamp. No release/deploy.


Final source qualification before content commit:11files344core/kit checks PASS; final description-only editor correction2files34PASS, including exact undo for default role-only and decision-scoped role inheriting base text. Rebuilt extension3files113PASS and full production controller browser3widths102PASS using new Presentation source and original18CRE cases. Code1265 native1importantAccept then0C0I0N closure; plan1264 likewise1importantAccept then0C0I0N. Full prior2.45 payload hash reproduced exactly; canonical delta is schema, two rules (uncertainty-guard-display and narrowed question wording), one CRL artifact and associated discovery navigation only. Source hash2.46 `ee5ba4d8bcd791aae1d3533593eeed225f4a7530be2c5102a52361c12f6fbd93`. No prior claims or unrelated artifacts removed. Fresh actual private extension and post-stamp SDK/export verification remain explicit completion gates, not inferred from source checks.


Final source-built kit delivery PASS for actual reviewed target `26a3413bf51b8679990c103fda6ce23f49f2b9b6`, schema2.46/hash `ee5ba4d8bcd791aae1d3533593eeed225f4a7530be2c5102a52361c12f6fbd93`: explicit audited export accepted; BOTH fresh actual SDK stdio clients (built core CLI and built extension MCP) returned canonical complete JSON and byte-identical Markdown, audit.contentMatchesAudit=true, and discoverable current Presentation rule/shared artifact. Final typecheck/build/bundle PASS. Actual private official VSCode1.144 feature extension loaded the newly authored Presentation kit policy and passed U Enter/click/no-pan/actual host Met pin/alternate branch without false traversal. The subsequent unpublished content amendment only preserves original document line endings; feature source behavior is unchanged. No released NPM/VSIX, deployment or native clinical result is claimed. Viewer behavior remains the qualified prior implementation; this maintenance corrects its CRL carrier and editor preservation.


## Decision Table release maintenance — schema 2.46 retained

REFACTOR:grounded: bounded implementation delta from audited source `26a3413bf51b8679990c103fda6ce23f49f2b9b6` through feature baseline `117a95b03e009f313aad331db464b386467f5d52`. The complete 95-path inventory for that historical interval is `maintenance-decision-table-release-paths.txt`. Additional release-preparation test repairs are recorded below. Kit schema `2.46`, content hash `ee5ba4d8bcd791aae1d3533593eeed225f4a7530be2c5102a52361c12f6fbd93` and audited revision remain unchanged. The later core implementation delta contains only the inspected prior audit stamp and coverage evidence. No new canonical kit rule, tag, reference artifact or language evaluation contract is introduced. The teaching example's authored tree changes are identified explicitly below.

| Changed paths and evidence | Disposition and limits |
| --- | --- |
| `authoring-kit/audit.json`, `tests/coverage.md` | Not author-facing. The separate 2.46 stamp binds the already reviewed Presentation carrier. The existing Decision Table control-probe ownership section corrects current UI evidence ownership. Neither changes canonical kit content. No automatic semantic restamp is performed. |
| `decisionTableModel.ts` and tests | Not author-facing. Source-path enumeration, exact scope identity, several cases per branch, missing/error/paused evidence, shared-decision callers, uncertainty folding, parallel activities and bounded depth-24 DAG access are viewer inventory behavior. `enumerates modeled missing branches and associates several cases without fabricated answers` preserves a visible coverage error with zero fabricated cases. `real Bleph has seven covered underlying paths and six compact rows, with exact deeper counts` verifies this example's projection. These counts do not certify clinical completeness. |
| `decisionTableSessions`, `decisionTableHost`, `decisionTableWebview`, `correspondenceCockpit`, their owning tests and browser harness | Not author-facing. Explicit row/generation/source ownership, full saved FHIR selection, panel/inline/off state, drafts, manual close, paging, source rebuild and capture barriers reuse existing case evidence. `same-pin refresh preserves disclosures while a new case, route or source reveals its questions` uses the production traversal signature and covers the legacy pin path. Core evaluation is unchanged. |
| `flowPaneHtml`, `flowDisclosureFocus`, `flowKeyboardActions`, `flowLogicHighlight`, `flowPinVisibility`, `flowSnapshotHtml`, `routeCards`, `routeCardsWebview`, `criterionDescriptionNavigation`, `paneRevealCoordinator`, `snapshotCapture`, `unpinnedTreeFocusWebview` and their listed tests | Existing guidance sufficient. Per-check answer groups and question ownership remain projections of the authored conditions. Focus-only yellow pins, Input width/disclosure, manual panning and preserved snapshot terminal labels change rendering or navigation. They neither classify new answers nor rewrite policy predicates. The owning production browser/host tests and actual Code execution support UI claims only. |
| `uncertaintyGuardDisplay` browser fixtures/tests and `uncertaintyHostNavigation` | Existing `uncertainty-guard-display` guidance remains sufficient. Presentation annotations and whole-guard polarity are unchanged. New checks cover U placement inside terminals, blue expanded state, collapse/reopen for nonpassing cases, stale generation refusal and explicit hidden-target navigation. Forced visibility remains tied to actual case/review evidence. No new native clinical claim is made. |
| `sourceDocuments`, extension manifest/README and cockpit integration | Not author-facing. Enumerates the selected policy's existing Source and Refined source files with bounded traversal and opens the selected file through its default editor. Does not read source prose as executable evidence or change KE authoring rules. Existing source-document tests own listing, stale selection and path-boundary behavior. |
| Bleph CRL/CEL, CQL/FHIR resources, result forms/manifests and README | Teaching additions change this shipped example's upper-blepharoplasty decision path by inserting a non-LCD uncertainty guard. The underlying terminal routes increase from six to seven, and the ordinary upper Met case now reaches an otherwise arm with `viaWhen:null`. Six labelled DEMO cases are added, two MV and four regression controls, increasing the combined suite from 46 to 52 cases and pauses from 14 to 15. The original 46 authored expectations are preserved. The ptosis branch deliberately lacks this guard. These additions demonstrate the viewer and are not L34194 requirements. Generated native forms and bounded decision evidence support the demonstration, without replacing the canonical kit's separate 18-case uncertainty reference or establishing clinical completeness. |
| `.vscode`, `.gitignore`, `CLAUDE.md`, `docs/development-workflow.md`, `docs/mv-component-view.md`, release skill and listed browser entry points | Not author-facing language semantics. Primary `develop` debug workflow, generated-output storage and viewer instructions are operational. Browser wrappers retain their recorded owners instead of claiming obsolete standalone checks. No deferred tree-editing or #320 implementation is included. |

The final feature fix had 134 selected owning checks and a primary Bleph Code 1.145.1 run passing. This was bounded feature evidence. The first full release run exposed 19 stale-fixture failures in seven extension test files. Their repairs land with release preparation, beyond the historical 95-path interval, in `branchVerdictHost.test.mjs`, `mvDirectEditHost.test.mjs`, `mvWorkspaceFixture.test.mjs`, `qaRequestHost.test.mjs`, `sourceDocuments.test.mjs`, `treeInteractionHost.test.mjs` and `unpinnedTreeFocus.test.mjs`. They restore production closure dependencies and current example/debug identities while preserving behavior assertions. The repaired full run passed 5765 core tests, the real MCP integration check and 1810 extension tests. A further 71 owning tests passed after review strengthened mode, stale-read and procedure-path assertions. Feature baseline `117a95b03` was still local, with no remote CI run for that SHA. Release preparation is the first full-suite verification of that complete candidate.

Earlier feature rounds retain their distinct source/browser/Code evidence in RN-055 through RN-060. Release 6.4.49 separately requires actual installed artifact execution, exact full-kit identity through both delivered MCP entry points and final source CI. Those receipts do not retroactively turn CRE or UI evidence into native clinical acceptance.


## Questionnaire review and manual row defaults — schema2.49 retained

Bounded maintenance from audited 4ca314c2ddbdab6cd42b73ed760405d57e197a62 through 7b8adde8cf22749f3cb4525c80d82b71fd27e589. All changed paths inspected (release evidence kit-maintenance-paths.txt). Separate stamp51d37d6fa changes only audit/ledger identity. Definition-origin exports in emit-bundle/closureOrchestrator/types/index add owner/profile metadata without changing CQL/FHIR resource meaning; owning emit-bundle tests prove imported physical owners and versioned origins. InteractiveReview/lformsReviewControls/questionNodeFocus and cockpit/panel/HTML/routeCards/pane ordering changes provide Focus, pencil, flag, route-scoped Verdict and retained navigation; owning host, native-result fixture and actual LForms/browser tests support UI behavior, not new clinical semantics. Retired saved-pane tests/config/serializer rendering are replaced by manual Default, rowQuestionnaireDefaults and current native form; strict standalone initial-state Bundle guidance stays sufficient for that separate path. Default uses exact public CEL producer inputs with no fabricated request, passive rows never replace forms; source-aware stale checks and native replacement/clear invariants covered by396 affected tests and actual synthetic Default/edit/clear/Reset→Start. User-facing instructions in docs/interactive-questionnaire.md describe this MV shortcut. No new author-facing language construct, canonical kit claim, tagged-test meaning, reference artifact or schema change is introduced by this later UI interval. Historical ledger descriptions remain dated measurements. Kit2.49/hash10496ccfe465096fe31a3ec14dba93eac27828b9ae900958ee2460bbb676fed8 and audited source4ca314c2ddbdab6cd42b73ed760405d57e197a62 remain unchanged. Source tests, installed/native/Linux/customer proof stay separate; release55 records exact installed checks independently.


## Release availability — schema2.50 maintenance

Baseline4ca314c2ddbdab6cd42b73ed760405d57e197a62/schema2.49/hash10496ccfe465096fe31a3ec14dba93eac27828b9ae900958ee2460bbb676fed8 plus inspected later interval above. Operator explicitly includes Quantity work in6.4.55. Update only the text-answers threshold clause, two shared numeric-example notes and typed-intake-answers.md to state Requires CRL6.4.55 or later instead of pending release. Numeric syntax, shared source generators, boundaries, unit/error behavior and independent proof tiers are unchanged. Existing owning tests/gates retain all assertions; schema/hash pins advance mechanically. Release review1524 C1 accepted, plan1523 final operator scope governs. Final content commit,2.50hash and separate audit binding are recorded below after review/checks. Installed/native/Linux qualification remains mandatory for the release and is not established by this wording correction.

Release review1524 R2 also accepts adjacent declared-unit availability cleanup: #328 ships from6.4.46 (existing immutable notes/runtime source), so remove the obsolete unreleased doc heading and qualify its required engine/driver by release. Historical6.4.45 incompatibility remains explicit. Canonical delta has exactly six paths: /schemaVersion, /rules/1/clauses/0/text, /rules/1/clauses/2/text, /examples/4/note, /examples/5/note, /examples/6/note. The plain docs edit is outside canonical JSON/hash; North Star already describes supported semantics without a release-availability claim and needs no edit. Top-of-ledger schema2.49 audit records an immutable target and the still-true6.4.54 limitation; it is historical evidence, not an unreleased statement about6.4.55. No @kit tag or owning assertion removed. The new hash is independently computed by built getAuthoringKit(), not transcribed from the diff; full canonical before/after proof compared to frozen7b8 source.

Final availability review1524: native0C0I0N; external1C3I1N, A2/F1/R2 in last round. Critical historical-floor objection independently disproved by actual v6.4.46 tagd25f51280dcdcdc86ff1c450ebf0a08787af49aa dated2026-11-01 and published2026-11-02, engine2ee7aa8e, releasedVSIX003e4304695ef39f8ec15d8f18502607829dee8e130d59c24a9c2992f98772d4 checksum and bundled MCP/driver protocol verified. Patch quantity-type-units README and old source-qualification ledger prose are historical-at-patch-time; they do not describe current release availability. Independently computed content hashc90d52d86246393795d3eed939d430274882c488de4eb9182bc9841d0e930ca7; all230kit/export/bothpinowners and realcorestdioMCP passed before contentcommit. Source export explicitly refused staleaudit, as required. No joint convergence claim. This content assumes Quantity ships in6.4.55; if scope/version changes, rereview availability, repin canonical hash/schema and create a new real-commit audit stamp before release.

Final metadata binding: reviewed content target22ae27ac64d55aa0024e5c92ad8e32abb7bcebeb, schema2.50, canonical hashc90d52d86246393795d3eed939d430274882c488de4eb9182bc9841d0e930ca7. This separate metadata-only stamp binds that existing commit; it introduces no content or behavior change. The source content was independently rebuilt and all230owning checks plus the real core MCP integration passed before stamping. Final release package and installed qualification are tracked separately.


## MV fix-log and navigation release maintenance ? schema2.50 retained

Bounded complete delta from audited content22ae27ac64d55aa0024e5c92ad8e32abb7bcebeb through the reviewed release56 candidate, including existing implementation b0dfb8b0d47454f39154039f221d40914d21ab39 and subsequent preparation/follow-up. Complete29-path inventory is maintenance-mv-log-release-paths.txt; final literal committed target is recorded after review/checks. The existing committed interval contained26paths; the complete inventory also includes browser test startup repair, this inventory and release56 image. No canonical kit entry, source generator, tagged assertion, language syntax, clinical predicate or native-runtime behavior changes in this interval. Kit2.50/content hashc90d52d86246393795d3eed939d430274882c488de4eb9182bc9841d0e930ca7 retained. Installed artifact qualification is separate and remains required; no source/browser count is a native clinical pass.

| Changed paths and owning assertions | Disposition and limits |
| --- | --- |
| docs/mv-fix-log.md and docs/medical-validation-toolbar.md | Not author-facing language guidance. Describe the optional MV reader for Pipeline-owned append-only reports, configured unique medical-validation entity folder, exact-file source read-only setting and locked Markdown preview. Reading does not author/fix/approve a flag, paint a verdict or qualify a result. The 2MiB/path/identity/race limits and native preview discovery10s versus unbounded serialized open are explicit. No kit rule about clinical source, uncertainty, flag states or KELP lifecycle changes. |
| mvReprocessLog.ts/test | Not author-facing. Existing reader lookup tests assert configured MV mapping rather than guessed paths, first arrival/deletion/repair visibility, missing/duplicate/differently keyed/malformed mapping explanations,2MiB limitation, unsafe/nonregular paths and directory junction refusal. File-symlink case is an explicit Windows privilege skip when unavailable, not a passing negative check. Inputs are synthetic KELP layouts; no clinical model/evaluation. |
| mvReprocessLogHost.test and cockpit reader integration | Not author-facing. Actual host tests cover byte-preserving report/flag/source open; stale/forged pane tokens and policy switches; mapping repair; async config/readonly activation retarget, deletion/growth and junction changes; missing preview command without editable fallback; concurrent append/click coalescing; unmanaged-debug explanation; same-policy toolbar refresh; preflight failure without settings/file writes; opaque-token tree-only message dispatch. These are UI/path contracts, not source-fidelity or clinical claims. |
| sourceDocumentOpener.ts/test | Not author-facing. Extends existing shared exact-file readonly opener with locked preview. Owning assertions cover exact file/glob escaping and scoped-setting preservation, dirty/custom editor refusal, explicit exclusions, stale file/policy revalidation, serialized writes, missing/failed preview discovery before durable setting, timeout including late activation, and intentional lack of separate terminal-command timeout. Native editor readonly is not filesystem permission or protection against other writers. |
| mvTreeChrome.ts/test | Not author-facing. Existing chrome assertions retain order, names, opaque indices/tokens, conditional history/recovery; Nautilus log remains enabled before the report arrives and emits only the escaped host token. No generated question or authored logic changes. |
| questionnaireNavigation.test plus cockpit two-line navigation follow-up | Existing guidance sufficient: explicit Focus navigates; passive review refresh/disclosure preserves viewport. Assertions exercise actual host/reveal coordinator and browser ACK paths: terminal expansion retains tree-local intent after delayed ACK; same-policy sidecar refresh avoids root navigation; fresh selection and direct Focus remain navigation controls. Immediate/queued replay, failed-criteria scroll suppression/origin restoration and pin focus controls remain. No clinical or questionnaire answer semantics changed. Installed acceptance must observe completed sidecar watcher refresh and render ACK from a recorded nonzero pan; not just an immediate sample. |
| branchVerdictHost, flowPaneHtml, interactiveReview, manualQuestionnaireDefault, treeInteractionHost and uncertaintyHostNavigation tests | Not author-facing. Prior release55 fixture updates add real host closure dependencies (interactive review refresh/layout/default sync/flush focus), replace working-directory-dependent LForms asset lookup with import-relative URL, and strengthen current compound guard/self-scoped procedure rows. Existing selected-answer and Default guidance remains sufficient; no owning @kit claim or assertion is removed. These fixture repairs do not certify independent native/installed behavior. |
| package manifests/lock, release55 catalog/README/questionnaire-default.png, authoring-kit/audit.json and earlier coverage additions | Not author-facing language semantics. Inspect metadata versions, existing nurse-facing notes/image and completed2.50 audit binding separately from behavior. Prior availability content is unchanged and stamp still binds22ae; metadata cannot certify later unseen implementation. Full-path inventory includes these rather than excluding by commit name. |

Release56 preparation adds only lockstep versions, nurse-facing reader/navigation notes and actual synthetic UI evidence plus this ledger/inventory and separate audit metadata. It changes no canonical kit payload or runtime dependency. Final reviewed target/stamp and source/archive/installed/remote evidence are recorded after completion, never inferred from the intended version. Spaces owns image and combined What's New acceptance.


Release56 navigation follow-up retains current uncertainty disclosure (Show/Hide and intentional explicit navigation) only for identical complete structure on preserving refresh; changed/fresh structures reset and case/flag evidence recomputes. Owning questionnaireNavigation tests execute actual snapshot/reset/index/dispatch statements with nonempty guard, Show/Hide/explicit-reveal transitions, changed predicate reset, overlapping stale ACK and observable cross-pane scroll controls. Existing uncertaintyHostNavigation/uncertaintyGuardDisplay tests own forced evidence/flag/case behavior. Not author-facing language or native logic. Browser test helper now waits for the actual generated file URL as well as complete DOM, avoiding about:blank as a false loaded fixture; no assertion or skip policy weakened. Existing explicit Focus and uncertainty guidance remain sufficient. Final complete changed-path inventory includes this test helper and release56 mv-fix-log.png/ledger additions beyond the original26-path committed feature interval.


Portable release-note baseline receipt: Spaces direct answer01M804W526NZS2SX2WXV9SA72P in thread01M804S0HF10V7Z38J91JMN3QV (2026-11-21), fetched and re-read, reports actual HCSC/IEHP production and staging CRL6.4.54/KELP0.14.25/Nautilus0.5.1 from publication records, image-branch vendor manifests and deployed-digest crane labels; sandboxes carry CRL6.4.55. Therefore current deployedBaselineVersion6.4.54 is the oldest supported target receipt for this release, with retained floor6.4.41 unchanged. This is owner-reported deployed evidence, not an inference from a software tag and not combined-UI acceptance. Earlier published release55 remains immutable. Spaces owns subsequent image/staging receipt and human confirmation before production.


Reader follow-up assertions distinguish a debug policy outside managed artifacts (informational no mapping) from a managed artifact missing its package (explicit incomplete-artifact warning). Startup harness retries bounded transient context/target-navigation errors only; other CDP/timeouts retain stderr diagnostics. These remain internal UI/test mechanics. Qualification environment must actually satisfy orphan-fixture assumptions: earlier maintainer temp under the checkout found its real parent package and correctly failed; final full run uses E: temp outside all package ancestors, with no validator/test assertion change.

Final review refinements keep outside-artifact classification ahead of MV mapping validation, while malformed project and incomplete managed package remain specific warnings. Actual resolver/host assertions cover valid, absent and unsafe mapping on debug folders, incomplete artifact without settings or report writes, and invalid config without path disclosure. Browser startup target discovery is bounded and preserves the last probe failure; exact fixture identity and complete DOM remain required. All five Vitest browserFixture caller suites execute in the post-refinement check; the sixth caller, standalone test/mvTreeChrome.browser.cjs, is also qualified separately. These are internal reader/test diagnostics; no new canonical kit content, owning @kit semantics, clinical model or native runtime change.

Source qualification2026-11-22: complete npm test5853core PASS/33skip, actual MCP integration PASS,1912extension PASS/3expectedFail/27skip; post-refinement typecheck and13affected suites99PASS/1Windows file-symlinkskip. Browser tests executed rather than skipped. Final installed archive and actual source-CI evidence remain separate from this source audit.

Completed MV-reader maintenance binding: baseline 22ae27ac64d55aa0024e5c92ad8e32abb7bcebeb through reviewed content e06004cc63d5014bf8201fb21819ecd93ba7b529, complete29-path inventory verified against Git. Schema2.50/contentHash c90d52d86246393795d3eed939d430274882c488de4eb9182bc9841d0e930ca7 unchanged. Plan1531/code1532 full panel findings dispositioned; final code panel native0C0I0N and external0C0I1N converged, sole doc nit accepted. Final source checks and proof limits are recorded above. This separate stamp commit changes only audit metadata and this literal binding. Pending lockstep56 package/lock version-only changes were reviewed and classified as metadata; exact sourceCI/archive/installed/publication gates remain required separately.

Inventory clarification: the29 committed paths are the complete delta from audited22ae through e06004, not merely the new changes after release55. The four manifest/lock paths already changed54-to55 in that interval; their later55-to56 changes remain pending version-only metadata. The audit path already changed2.49-to2.50 in the prior55 stamp. questionnaire-default.png was added by release55; mv-fix-log.png is the new release56 image. Exact Git comparison and these committed before/after identities independently verify all29paths; no working-tree addition is being counted as a committed path.


Nautilus-log correction (operator requested): reader/UI guidance belongs to MV; configured medical-validation folder owns nautilus-log.md, and standalone F5 examples use the local medical-validation folder. Every-run producer coordination is owned by Pipeline. Button remains first in Actions, present histories glow gold, absence is ordinary information. Policy-scoped log tokens and filesystem availability refresh are UI mechanics, not authoring-kit language semantics. The Bleph sample log is explicitly synthetic and makes no run/evaluation/approval claim. Correction qualification is recorded below; release56 historical evidence does not qualify this later behavior.

## Nautilus log correction maintenance for release 6.4.57

Baseline e06004cc63d5014bf8201fb21819ecd93ba7b529; reviewed target 1884b58c3c4feae542dfa2328ac1df8fbafaddbb. The complete delta includes the prior release56 audit/coverage stamp and lockstep version metadata, plus the reader/UI changes classified here. Canonical kit schema2.50 and contentHash c90d52d86246393795d3eed939d430274882c488de4eb9182bc9841d0e930ca7 remain unchanged.

- Resolver and host cases: configured medical-validation/nautilus-log.md, standalone F5 local MV discovery, missing and malformed states, path safety, byte preservation, stable policy token through render-before-click, asynchronous retarget and explicit stale/busy notices. Not author-facing: filesystem/UI admission, with no authored language or native evaluation change.
- New nautilusLogState cases: cached status, token identity, package/config repair, disposal, current artifact scope and containing-folder-only deletion/creation. Not author-facing: availability mechanics; directory-only regression demonstrably failed before the fix.
- Toolbar assertions and complete browser checks: first action, available-only gold glow, bold theme-accent section headings, hidden states, controls and five widths. Not author-facing: existing toolbar intent clarified; no @kit claim changes.
- Synthetic Bleph sample and README, docs/mv-fix-log.md, docs/medical-validation-toolbar.md: operator testing and producer handoff, explicitly not real run/evaluation/approval evidence. Pipeline owns every-run producer adoption; a UI pass does not establish that integration.
- Release catalog/README/nautilus-log.png, manifest/lock and audit metadata: reviewed notes, real synthetic screenshot and delivery identities; no language teaching changes. Existing ApplyDriver/ApplyWorker/engine and results runtime retain their independent proof tiers.

Plan1534/code1535 record dispositions. External code review produced no assessment before turn-budget exhaustion; operator explicitly waived further external review. Native code follow-up and required source/archive/installed gates are recorded separately; no inherited release56 source pass qualifies this changed reader.

Completed correction maintenance binding: target1884b58c3c4feae542dfa2328ac1df8fbafaddbb, unchanged schema2.50/contentHash c90d52d86246393795d3eed939d430274882c488de4eb9182bc9841d0e930ca7. Native code round2 converged0C0I0N after accepted folder-event finding; external follow-up explicitly waived by operator. Five affected source suites51PASS/1Windows file-symlink privilege skip, complete-shell browser five widths PASS, initial fresh57core/extension build/typechecks PASS. The focused suites reused that just-built unchanged core while the complete npm suite ran independently; they did not claim a second fresh build. No @kit owning assertion/tag changed; the entire core delta is metadata/ledger. Full release suite, installed archives and publication remain separate required gates.

Complete committed22-path interval inventory:

- `docs/medical-validation-toolbar.md`
- `docs/mv-fix-log.md`
- `examples/bleph-medical-validation/README.md`
- `examples/bleph-medical-validation/src/medical-validation/nautilus-log.md`
- `package-lock.json`
- `package.json`
- `packages/crl-vscode/media/release-notes/README.md`
- `packages/crl-vscode/media/release-notes/catalog.json`
- `packages/crl-vscode/media/release-notes/nautilus-log.png`
- `packages/crl-vscode/package.json`
- `packages/crl-vscode/src/correspondenceCockpit.ts`
- `packages/crl-vscode/src/mvReprocessLog.test.mjs`
- `packages/crl-vscode/src/mvReprocessLog.ts`
- `packages/crl-vscode/src/mvReprocessLogHost.test.mjs`
- `packages/crl-vscode/src/mvTreeChrome.test.mjs`
- `packages/crl-vscode/src/mvTreeChrome.ts`
- `packages/crl-vscode/src/nautilusLogState.test.mjs`
- `packages/crl-vscode/src/nautilusLogState.ts`
- `packages/crl-vscode/test/mvTreeChrome.browser.cjs`
- `packages/crl/package.json`
- `packages/crl/src/authoring-kit/audit.json`
- `packages/crl/src/authoring-kit/tests/coverage.md`

Pending57 lockstep version/lock metadata is classified separately from this committed target; no implementation is being counted as an unstated audited SHA.


## Schema-6 Nautilus log discovery maintenance for release 6.4.58

Baseline `1884b58c3c4feae542dfa2328ac1df8fbafaddbb`; reviewed target `613aa3959e68075d48ad92022ba738765e22fd94`. Current kit schema2.50/hash c90d52d86246393795d3eed939d430274882c488de4eb9182bc9841d0e930ca7 remain unchanged. All changed paths since the baseline inspected, including prior audit/coverage metadata and release57 lockstep versions. The new correction removes an accidental schema1-only project-discovery check; it does not change any authoring-kit claim, CRL/CEL semantics, emission, native runtime or human MV lifecycle.

- `packages/crl-vscode/src/kelpEditScopes.ts`: not author-facing; shape-limited filesystem discovery accepts a positive safe-integer project schema and wrapped entity array. KELP CLI still validates full supported schema/status/ownership before editing. No semantic support is inferred for an arbitrary future version.
- `packages/crl-vscode/src/kelpEditScopes.test.mjs`: not author-facing; schema1/6/7 locator controls and malformed version/wrapper/entity shape refusals. Version7 establishes locator behavior only.
- `packages/crl-vscode/src/mvReprocessLog.test.mjs`: not author-facing; parameterized1/6 configured folder discovery and existing managed read-only safety cases now default schema6. No QA fallback.
- `packages/crl-vscode/src/mvReprocessLogHost.test.mjs`: not author-facing; actual opener/glow/state path uses wrapped schema6 and preserves source/log/human bytes. It reproduced the real staged failure before correction.
- `packages/crl-vscode/media/release-notes/catalog.json` and README.md: nurse-facing log-access correction, not authoring-language guidance.
- Root/package/extension manifests and lockfile: lockstep release metadata only.
- Prior audit.json/coverage.md interval: metadata-only unchanged-kit audit; no kit owning assertion, tag, fixture or canonical example changed.

Focused RED24checks against prior helper; GREEN38PASS/1Windows file-symlink privilege skip. Native implementation review1539 converged0C0I0N; external expressly waived. Source full suite, actual archives, installed schema6 UI and publication are independent release gates, not established by these counts. Existing57 schema1 installed evidence did not qualify real HCSC schema6 and is not relabeled as a pass.

Completed maintenance binding: target `613aa3959e68075d48ad92022ba738765e22fd94`, unchanged schema2.50/hash c90d52d86246393795d3eed939d430274882c488de4eb9182bc9841d0e930ca7. Native1539 ledger follow-up0C0I0N; external waived. Audit binds reviewed source only; release execution and actual HCSC acceptance remain independent.


## Codify-owned Nautilus log maintenance for release 6.4.58

Baseline `613aa3959e68075d48ad92022ba738765e22fd94`; reviewed content target `f963a7b3b1d228fdd72da3d532130e8d69cfd1db`. Operator directs Nautilus/Codify ownership and read-only MV access. Pipeline selects the existing configured `qa` entity (`tests` in current HCSC/IEHP); Native confirms existing Codify admission, with no new lifecycle or permission mechanism. Kit schema2.50/content hash remain unchanged.

- `mvReprocessLog.ts` and resolver tests: not author-facing language guidance. Primary unique qa mapping; MV/provenance decoys ignored; schema1/6/custom-folder coverage; malformed, duplicate, unsafe, linked and oversized cases. Standalone lookup uses an immediate src-parent package or selected package, never arbitrary ancestors. Existing private missing-mapping reasons retained for host information behavior. No new public SDK symbol.
- `nautilusLogState.ts` and state tests: not author-facing; standalone watchers cover the owning package's tests folder outside src, including folder-only arrival/deletion. Managed artifact-wide watch and stable policy tokens remain.
- `mvReprocessLogHost.test.mjs`: not author-facing; actual opener uses qa output and absent qa mapping is informational, with read-only and unchanged log/source/human flag byte checks, retarget/race and stale-context controls.
- `docs/mv-fix-log.md`, toolbar documentation and example README: describe producer-owned log/read-only MV access. Removed derived MV-lock/Save delivery instructions. Pipeline owns every-run producer qualification; no historical evaluations rerun solely for logs. No CRL/CEL, flag workflow or clinical teaching changes.
- Synthetic Bleph log moved byte-for-byte from src/medical-validation to tests; explicitly no actual run/evaluation/approval evidence. Human/F5 files preserved separately.
- Release catalog/README: plain user-facing processing-history access. No language guidance, runtime, emitter or authoring-kit content change. Version metadata remains pending release-only scope.

Initial focused owner run34PASS/1Windows file-symlink privilege skip; after correction, maintained pure filesystem reader/watch suites17PASS/1skip including missing/invalid/self-owned package repair. These source-only suites use a scratch config to avoid rebuilding dist during the full release suite; the normal full npm test remains independent. Prior release56/57 location descriptions above are historical evidence only; the Codify path in this section supersedes their current-location guidance.

Native plan1542:0critical/1important/0nit, Accept1 (keep private reason tags and assert informational host notice); follow-up0/0/0 converged. Initial scratch commands failed at config/temporary-directory setup before executing tests and do not count as product RED evidence. Native code1543 converged after Accept3/Refine0/Reject0 (0critical/2important/1nit); restored dated historical evidence exactly, observed the bounded candidate parent for ownership repairs and corrected toolbar wording. Full source and installed final-location qualification remain separate gates.

Completed maintenance binding: reviewed target `f963a7b3b1d228fdd72da3d532130e8d69cfd1db`, unchanged kit schema2.50/hash c90d52d86246393795d3eed939d430274882c488de4eb9182bc9841d0e930ca7. All changed paths from613aa395 inspected, including2ba3d2b audit/ledger metadata. No kit tags or owning clinical assertions changed. Historical source descriptions are preserved; final full-source, installed archive and actual staged acceptance remain separate.

## Independent supplemental SDK assembly maintenance for release 6.4.59

Baseline `f963a7b3b1d228fdd72da3d532130e8d69cfd1db`; reviewed content target `07f0502870c48f7e6632a5c4798ff07163a7d52a`. Complete 15-path interval inspected: the nine feature paths below, root/package/extension manifests and lockfile, and the previous audit/ledger metadata. No authoring-kit content or existing tagged assertion changed. Schema2.50/content hash c90d52d86246393795d3eed939d430274882c488de4eb9182bc9841d0e930ca7 remain unchanged. Pending release59 versions are metadata, not an additional audited implementation revision.

- `emit/externalBindings.ts`, `emit-two-lane.ts`, and `index.ts`: a bounded engineering SDK interface for same-process source-informed captures and explicit bindings. It adds no CRL syntax, CLI/MCP option or external-binding CRE/CEL evaluation. SDK callers retain branded capture objects; portable emitted inventories are distinct from reusable captures. These SDK mechanics are not new KE authoring forms. The public contract and limitations live in `docs/supplemental-external-bindings.md`.
- `imports/preparePublicationContext.ts` and `imports/emit.ts`: actual provider descriptors/targets enter before consumer lowering, question inputs and retention. Existing concept-form/publication-selection and named-answer/presentation guidance remains sufficient: provider meanings, support identities and code/profile domains are preserved, rather than redefining selected values or inventing questions. Private producer/envelope consumers and consumed unbound declarations from a replaced source remain explicitly unsupported SDK cases.
- `imports/computeEmitClosure.ts`: prunes replaced source edges and their otherwise-only descendants; restores a package dependency only when originally admitted and explicitly included by an active owner. Existing import admission is not relaxed by registry visibility. This is assembly coordination, not a new author-visible import rule.
- `fhir-emitter/closureOrchestrator.ts`: ordinary prepared-lane aggregation is shared; strict borrowed artifact union precedes existing closure invariants. Original provider metadata, resource IDs, physical CQL names, bytes and presentation-group profile dependencies remain intact. Existing group, question-input and native verification guidance remains sufficient; source emission alone still does not prove native behavior.
- `docs/supplemental-external-bindings.md`: SDK usage, original entries and unimplemented KELP two-entry packaging / MV navigation boundaries. It does not promise a second packager, JSON-restorable captures, external-binding source evaluation or full original clinical parent Indication consumption.
- Root/package/extension manifests and lockfile, and prior audit/ledger metadata: release-only metadata, not authoring semantics.

All 19 new parameterized cases in `imports/tests/externalBindings.test.ts` have explicit dispositions; none is an unreviewed untagged KE example:

| Actual assertion / meaningful rows | Disposition and observation |
|---|---|
| Original-context identity/content, helper explicit include false/true | Existing guidance sufficient: selected publication, vocabulary, profile and complete CQL content equal independently emitted original-context output. |
| Missing qualified CQL dependency | Not author-facing: assembly refuses the complete missing dependency name. |
| Presentation group member outside computational operands | Existing group guidance sufficient: the original independent member profile is preserved. |
| Originally admitted shared package true/false | Existing import guidance sufficient: only the admitted, explicitly consumed package survives pruning; registry membership alone is insufficient. |
| Changed replaced parent placeholder | Not author-facing: original pre-exclusion source pins participate in drift refusal. |
| Direct guard / same-library Criterion false/true | Existing concept/criterion guidance sufficient: actual provider Boolean target/input closure is used, original support bytes preserved; no new guard meaning. |
| Original parent entry binding | Not author-facing: borrowed parent entry/canonical remains original rather than being regenerated under supplement metadata. |
| Identical union and conflicting content | Not author-facing: identical artifacts coalesce with origins; conflicting bytes refuse. |
| Implicit catalogs / actual publication target | Not author-facing: captures retain real dependency files and target, not a guessed library suffix. |
| Duplicate binding / private consumer / mixed source / stale provider | Not author-facing: precise bounded API failures, not new language restrictions. |
| Available-value operands and no helper question | Existing available-value guidance sufficient: actual profile/code/retention closure retained without requesting computational operands through that check. |
| Transitive helper provenance / post-parent helper mutation | Not author-facing: transitive pins survive and mutations refuse. |
| Missing/non-Boolean export, unsafe path, canonical conflict | Not author-facing: supported export and artifact-inventory boundary refuses invalid assembly. |
| Descendant reachable only through replaced decision | Not author-facing: compilation-only orphan does not leak into output. |
| Embedded CQL mismatch | Not author-facing: actual attachment bytes must match inventory CQL. |
| Different-base catalog collision | Not author-facing: an actual identity/content collision refuses without rewriting either resource; no blanket same-base rule is invented. |

Plan1544/code1545/evidence1546 native reviews converged after five accepted findings; external review expressly waived. Meaningful RED/GREEN controls covered parent-placeholder pins and originally admitted shared dependency repair. Owning suite19PASS, affected91suites1668PASS/2skip; source full core5872PASS/33skip and actual MCP passed. Exact-source Linux CI45028900892 passed for the target. Independently emitted original P/S pair42FHIR/13CQL matched compiled SDK output; new native20states and nine returned-Q/QR edit/clear steps passed on the pinned engine/runtime. Independent raw readback verifies actual runtime hashes, profile URL/version, value, subject, validity, singleton/clear, withdrawal and earliest missing input. No old policy/reference evaluations were rerun. These are source/native evidence, not final installed59 archive, KELP mapped/extracted package, full original clinical parent or deployed UI acceptance.


## External decision support closure maintenance for release 6.4.59

Baseline `07f0502870c48f7e6632a5c4798ff07163a7d52a`; reviewed content target `76167ee493107189c2565e664b321837c7402cb2`. Complete five-path interval: `emit/externalBindings.ts`, `fhir-emitter/closureOrchestrator.ts`, `imports/tests/externalBindings.test.ts`, and the prior audit/ledger metadata. Existing nineteen case dispositions remain; the following seven additional parameterized cases bring the owning total to26. No kit content or tagged claim changed; schema2.50/hash c90d52d86246393795d3eed939d430274882c488de4eb9182bc9841d0e930ca7 remain unchanged.

| Actual added assertion / row | Disposition and evidence |
|---|---|
| Component inventory without Decision | Not author-facing: the original component inventory is returned without demanding a policy entry. |
| Direct activity reference | Not author-facing: an unused recommendation wrapper is omitted while its directly referenced generated activity remains. |
| Nested recommendation with version | Not author-facing: helper traversal retains the nested exact-version target and activity; this helper-only control does not certify end-to-end version-qualified references. |
| Other retained typed reference | Not author-facing: a retained Library reference protects the generated recommendation and activity; input inventory remains unchanged. |
| Unused generated pair | Not author-facing: only the unreachable generated recommendation and its unreferenced generated activity are omitted; Library support remains, missing policy entry refuses. |
| Complete external assembly versus ordinary emission | Not author-facing: ordinary no-bindings output retains both unused resources, externally bound policy output omits them, referenced parent support remains, FHIR and provenance inventory agree, closure validates, unsupported helper-with-bindings stays refused. |
| Conflicting unused resources | Not author-facing: conflicting generated unused resources still fail validation before selection can conceal them. |

The implementation validates the full combined inventory before selecting generated support, preserving ordinary emission, component captures, retained references, all CQL and supporting profiles/terminology. It adds no language syntax or authoring operation, so existing concept, publication and verification guidance remains sufficient. Prior audit/ledger changes are metadata only. Pending release notes/versions and SDK documentation clarify availability, independent P/S review/production use, optional package-time linking and MV terminal-only scope; no origin/discovery requirement.

Meaningful RED reproduced the unused two-resource output; owning26 tests, core build and typecheck pass. Native1548 plan Refine1 (no-Decision component guard; the initial externally-bound helper example was unsupported), then0C0I0N. Native1549 code0C0I0N converged; external waived. Actual unpublished installed SDK candidate ba4d0aeac10ee576ad8af6d732a01d9787fe31c3bbcc199a0cb8fbe965a59280 invokes all four APIs and compiles public types. Actual40FHIR resources equal the old42 except precisely the unused supplemental EIU recommendation/AD; all13CQL and retained resources match, and referenced parent EIU remains. Original42-resource native20/9 remains reference evidence only. Pipeline owns the newly sealed/mapped/extracted archive20/9 and KELP owns baseline plus five refusal checks. Standalone source placeholders and distinct-domain production uncertainty remain explicit gaps, not behavior certified by this audit. No old native evaluations rerun. Final59 source suite, installed archives and deployed UI acceptance remain separate.


## Contact metadata and union-domain aggregate maintenance (2026-11-22)

Baseline `76167ee493107189c2565e664b321837c7402cb2`; target `1259ad5e1fb1ae9631d652a401a02643163fec06`. Complete interval: 21 paths:

- `docs/selected-answer-aggregate.md`
- `packages/crl/src/authoring-kit/aggregateDomainExample.ts`
- `packages/crl/src/authoring-kit/audit.json`
- `packages/crl/src/authoring-kit/index.ts`
- `packages/crl/src/authoring-kit/navigation.ts`
- `packages/crl/src/authoring-kit/tests/authoring-kit.test.ts`
- `packages/crl/src/authoring-kit/tests/coverage.md`
- `packages/crl/src/authoring-kit/tests/query.test.ts`
- `packages/crl/src/emit/publicationProgram.ts`
- `packages/crl/src/emit/tests/publicationUnionDomains.test.ts`
- `packages/crl/src/fhir-emitter/activity.ts`
- `packages/crl/src/fhir-emitter/codeSystem.ts`
- `packages/crl/src/fhir-emitter/decision.ts`
- `packages/crl/src/fhir-emitter/library.ts`
- `packages/crl/src/fhir-emitter/metadata.ts`
- `packages/crl/src/fhir-emitter/namedAnswerSet.ts`
- `packages/crl/src/fhir-emitter/recommendation.ts`
- `packages/crl/src/fhir-emitter/structureDefinition.ts`
- `packages/crl/src/fhir-emitter/tests/contactMetadata.test.ts`
- `packages/crl/src/fhir-emitter/types.ts`
- `packages/crl/src/fhir-emitter/valueSet.ts`


| Changed scope | Disposition and owning evidence |
|---|---|
| Prior audit.json / coverage.md | Not author-facing: preceding bounded closure audit and ledger only. |
| Eight FHIR emitters, metadata.ts helper and types.ts | Not author-facing language semantics: preserve normalized npm author points and publisher, emit FHIR R4 ContactDetail.telecom rather than malformed flattened ContactPoint. All ten assignments inspected. Existing package FHIR wrapper remains unchanged to avoid double-wrapping. |
| contactMetadata.test.ts: named URL | Existing guidance sufficient: author string preserved, URL contact wrapped, six resource kinds plus owned AnswerOptions and ReferenceStubCodeSystem covered. |
| Same: name + email + URL | Existing guidance sufficient: both contact points and publisher retained. |
| Same: object name/email/URL | Existing guidance sufficient: object metadata normalization and emitted contact values retained. |
| Same: email-only | Existing guidance sufficient: unknown publisher and supplied email retained. |
| Same: Pipeline Integration Tests (synthetic) | Existing guidance sufficient: exact caller author preserved, no replacement URL or deletion to evade parser. |
| Same: no author | Existing guidance sufficient: unknown publisher, contact omitted; original no-author output unaffected. |
| publicationProgram.ts aggregate admission | Kit updated: selected-answer-aggregate now admits each target system/code from at least one operand domain; each input retains its own domain. Both ordinary and available forms use the same existing producer. Unary membership remains unchanged. |
| publicationUnionDomains.test.ts nine value rows x both forms =18 | Kit updated: shared pure synthetic aggregateDomainSource supplies Request preferredA/nonpreferredB/nonpreferredC, Dose valid10/valid20/otherDose, distinct systems and union target. B/C/other yield true, both valid nonmembers false; missing is ignored only by available form, ordinary remains unknown where necessary. Ordered domain membership and authored anchor validity asserted. |
| Same: clear x2 | Existing guidance sufficient: explicit valueless anchor retains its actual validity, available false versus ordinary unknown. |
| Same: invalid input in both operand orders x2 forms =4 | Kit updated: own-domain errors survive a positive sibling, including after reversed source operand preparation. No union of question choices. |
| Same: coding interpretation x2 | Existing guidance sufficient: wrong system errors, harmless foreign translation beside recognized coding ignored, conflicting recognized classifications error. |
| Same: public emission/outside-union refusal x2 | Kit updated: both public forms emit separate original answer ValueSets, and a target absent from the complete union still fails publication-membership-domain-coverage. |
| aggregateDomainExample.ts / index.ts / navigation.ts | Kit updated to2.51, hash e96469532e1a4bc9922c78ab6f9fa1a9a7978172913d2a427bae3931208e9d31. Canonical rule and version availability6.4.59 corrected; complete runnable synthetic example shares exact owning source. Distinct-domain aliases and owning-rule prerequisites added. |
| authoring-kit.test.ts / query.test.ts | Not new language behavior: current schema/hash pins and complete bounded index. New complete example/aliases increases overview to40370bytes; bound41000 retains introduction/index completeness and relative-to-full limits. |
| docs/selected-answer-aggregate.md | Kit updated: generic target union rule reconciled. Earlier worked shared-domain uncertainty example remains factually valid. |

No tags removed. Added owning tag selected-answer-aggregate:union-domains; unchanged aggregate and unary owning tags retain their assertions. New contact cases are explicit metadata representation checks; no clinical doctrine is inferred. No source policy, Boolean producer, syntax, runtime engine, question choices, selection or retention contract changes.

Evidence: contact meaningful RED5failed/1passed, GREEN71focused plus41emitter suites744PASS, core build/typecheck; native1551plan0 and1552code Accept1/Refine0/Reject0 then0findings. Actual installed SDK1dff3e0... preserves40FHIR/13CQL no-author parity and all four public API/types. Exact author-bearing copied inputs emit40wrapped contacts with unchanged13CQL; independently hashed pinned engine2ee7 strict R4 wholeBundle PASS while flattened-contact control FAILS. Parse-only, zero clinical evaluations for contact fix.

Union evidence: source admission RED reproduced then93aggregate/unary focused checks PASS; kit240PASS; fresh final core build/typecheck PASS. Native1553plan0/1554code0. Installed SDK33b6085... actual12 NEW available-value cases PASS: B, C, Other, valid10, valid20, absent, valueless, harmless foreign translation, foreign-only value before and after a positive, wrong system and conflicting coding. Each raw artifact hash checked; error controls specifically require native-error and publication-uninterpretable-value or publication-ambiguous-coded-value, no actions, so timeout is not a passing error. Corrected harness recognizes retained supplied slots and checks absent questions are not gathered. Already successful raw B reused after checker correction; no evaluation rerun merely for evidence. No native proof of a new ordinary-form session or customer policy is claimed; ordinary source/producer behavior is tested and CQL helpers unchanged.

Original frozen20/9 and224 reference artifacts remain untouched. Pipeline owns fresh actual extracted linked-package20/9 following unchanged-input re-emission and normal KELP packaging. Standalone supplemental source/production dependency handling (including current test placeholder), optional package composition and MV canonical-terminal admission remain separate unqualified work, not capabilities certified by these checks. Full source suite, final audited archives/install/MCP/UI/CI/publication remain release gates.


### Post-audit MCP identity pins (2026-11-22)

Two actual MCP integration checks retained the old2.50/c90 identity in JavaScript: src/cli/tests/run-mcp-server.test.mjs and crl-vscode/src/mcp-server.test.mjs. Updated only expected schema/hash to reviewed2.51/e964; production/compiler/fixture/asserted kit contents unchanged. Not new author-facing behavior. Full core359suites5913PASS/33skip before the CLI MCP identity assertion failed; preserve that full log and successful core evidence. Re-run both actual MCP entry checks and the remaining full extension suite, without treating the failed wrapper invocation as a full pass. No engine/policy evaluation replay.

Audit maintenance target `15a5977fd1921db279cb8e6944dbb90f4d664e1c`, baseline `1259ad5e1fb1ae9631d652a401a02643163fec06`: complete four-path interval contains audit.json, this ledger and the two JavaScript MCP test pins listed above. All classified as metadata/test-only; kit2.51 content e9646953 unchanged. This stamp is not final suite or deployment acceptance.

The actual archive export gate rejected the audit description because its required explicit schema2.51 token was absent. Corrected the descriptive scope to contain `Schema 2.51 maintenance`; kit content/hash, audit target and production code are unchanged. Rebuild both archives and execute export/installed checks on the corrected metadata. Preserve failed packaging receipt; do not relabel it as a pass.

## Explicit canonical decision terminals — schema2.52 maintenance (2026-11-22)

REFACTOR:grounded. Baseline completed audit 15a5977fd1921db279cb8e6944dbb90f4d664e1c, schema2.51/content e96469532e1a4bc9922c78ab6f9fa1a9a7978172913d2a427bae3931208e9d31. Released feature baseline fa726d17798680a6ae1007a785ce4bb9237268c9. Reviewed content target `39f19f7f2b07beead42cb1275d2e0490d93724e6`; schema2.52/content 0fd2f69ec781b3aa0c315fd1a60d55cbf01d8f554b2238e019b4cfb4c25be738. The separate metadata-only stamp binds this existing reviewed content commit, schema and content hash. Complete interval+current inventory: maintenance-canonical-terminal-paths.txt (72 paths). Operator authority: independent P/S artifacts and ordinary shared Libraries; Pipeline authors, KELP optionally links. CRL scope is local MV canonical terminals only; no parent discovery/load/navigation/execution or new Library facade/loader/binding APIs. Previously released59 assembly APIs are not extended or prerequisites.

| Complete path groups / owning assertions | Disposition, observation and limits |
| --- | --- |
| Prior interval docs/supplemental-external-bindings.md, emit-two-lane.ts | Existing guidance sufficient: inspection shows released59 availability/comment updates and bounded omission/linking documentation, not new execution mechanics. Its ordinary prior API is not the new canonical syntax or a shared-Library source recipe. |
| Prior/current root/package manifests and lock; prior audit.json/ledger; release-notes README/catalog | Not author-facing language changes:6.4.59→60 version pins and generated release text. Prior audit description adds required Schema2.51 token; no dependency upgrade/runtime replacement. New catalog item teaches local MV handoff only. |
| ast/canonicalDecision.ts, builder.ts, types.ts, grammar CRLLexer/CRLParser, validator/referenceResolver.ts, validator.ts; emit/tests/canonicalTerminal.test.ts | Kit updated canonical-decision-terminal. Owning source cases accept absolute HTTPS, HTTPS with resource version and URN; reject relative, empty version, multiple versions, whitespace and fragment. Two identical canonical source occurrences remain distinct and deterministic. Ordinary unresolved named delegation remains an error. Only explicit new action admits absent foreign target. No medical inference. |
| fhir-emitter/decision.ts, closureOrchestrator.ts, presentationReachability.ts, types.ts; imports/computeEmitClosure.ts; fhir-emitter/tests/decision.test.ts | Kit updated source/execution distinction and occurrence claim. Final cloned compound canonical/local-caller action rows assert distinct runtime IDs with same correct source binding and inherited conditions. Ordinary no-canonical emission retains IDless delegation and previous digest. Explicit exact source binding permits terminal external reference and suppresses foreign presentation traversal; ordinary closure failures remain errors. Direct emitter structural tests do not establish selected Record per-action native support. |
| ast/decisionArms.ts, cre/run.ts, cre/viewModel.ts; provenance/crlStructure.ts, failedCriteria.ts, generate.ts; flags/occurrenceKey.ts; provenance/tests/crlStructure.test.ts | Kit updated local handoff and caller identity. Actual CRE in canonicalTerminal.test.mjs asserts one/two canonical local productions vs missing pause, table rows and execution routes. Structure accepts only-when/unless guard references without a fake foreign declaration; legacy structural tests do not certify unsupported selected publication guards. Local canonical leaf is flaggable; no parent outcome asserted. |
| results/localCanonicalReview.ts, definitionClosure.ts, manifest.ts, produce.ts, current.ts, retry.ts, batchEvidence.ts, batch-evidence.schema.json; index.ts, emit-bundle.ts; results/tests/localCanonicalReview.test.ts and batchEvidence.test.ts | Kit updated actual execution identity and evidence. Six freshness controls use actual emitted definitions/CEL but explicitly no JVM: matching expected projection passes; absent expectation, changed bindings/source/execution/mode refuse; retry rejects corruption. Original definitions never mutate. Production/regression output unchanged. Actual BatchEvidenceWriter index containing emitted MV projection validates; missing execution hash, action conditions, unknown kind/mode or empty actions reject. Source-only/schema evidence, not native replay. |
| crl-vscode src decisionTableModel.ts, correspondenceCockpit.ts, interactiveReview.ts, interactiveQuestionnaire.ts, interactiveQuestionnairePanel.ts, keQaApply.ts | Kit updated local terminal review contract, existing interactive-questionnaire/produce-results guidance sufficient for unchanged lifecycle. Canonical routes join exact native caller ancestry and current source bindings; ordinary activities remain separate. Missing/false conditions, wrong caller/ref type, duplicate groups and native errors refuse handoffs. Eager adapter initialization restored existing behavior. No parent navigation or loaded dependency. |
| crl-vscode src flowPaneHtml.ts, answerContributions.ts and corresponding .test.mjs; canonicalTerminal.test.mjs | Kit updated guard and occurrence UI limits. Canonical guard is ref0; ordinary guard remains ref1. Renderer exposes local guard tab, contribution preview with guard says Continue; unguarded canonical can be immediate terminal. Fifteen canonical integration rows include exact kit fixture bytes, native one/both/missing/error, two caller table rows/verdict association, flag/pin/no foreign navigation, six tampered-evidence refusals and unchanged production projection. |
| canonical-terminal fixture package.json, policy.crl, cases.cel, one.json, both.json, missing.json, bad-value.json, evidence.json | Kit updated full canonical-terminal-source/CEL examples and required package config. Exact source/CEL bytes compared to shared pure constants; package name canonical-local/version1.0.0/canonicalBase https://example.org/local-mv. Four actual new native calls: one handoff, two separate caller handoffs, missing pause, wrong Boolean input native error. Preserved raw artifact SHA256 verified. Runtime engine2ee7 unchanged. Not parent execution or medical truth. |
| authoring-kit canonicalTerminalExample.ts, index.ts, navigation.ts; tests authoring-kit.test.ts, query.test.ts; core CLI and extension mcp-server.test.mjs; docs/decision-shapes.md | Kit updated schema2.52, full examples, aliases canonical terminal/definitionCanonical/external handoff/use decision canonical and branch/CEL/native prerequisites. Ordinary named delegation and completed coverage determination rules explicitly scoped; no clinical finality requirement retired. Full content hash repinned; complete overview measured41678 bytes before scope wording change, bounded42KB and untruncated. Source kit192 checks PASS; actual packaged MCP retrieval/export remain release gates. Inventory and ledger are maintainers' evidence, not a second behavior suite. |

Owning tags added canonical-decision-terminal:* above source, native fixture, evidence schema, freshness and retrieval assertions; no old owning tags removed. Existing activity-only clinical rules are scoped to actual determinations, not claimed parent outcomes. Selected Record per-action guards remain an explicit unsupported capability. All new assertions are language/emission/engineering evidence, not source-policy fidelity certification.

Plan1564 converged; native code1565 R1 0C2I0N bothAccepted (guard consumer and evidence schema); post-fix49 core and128 extension PASS. Separate kit plan1566 0C0I0N. Full source suite, code/kit closure review, actual archives/installed MCP and rendered MV checks, publication and Pipeline/KELP production qualification remain pending. Pipeline supplied exact smoke source: three additional genuine native InteractiveSession calls show initial question/nohandoff, answer true/localhandoff, change false/ordinaryUnmet. Those retained receipts are parsed snapshots, not original-file-byte evidence. No historical20/9 replay. Shared-Library source capability is separately reported bounded limitation; not new machinery or a blocker invented for this MV slice.


## Ordered Medical Validation case lists and saved questionnaires, schema 2.53

The baseline is 39f19f7f2b07beead42cb1275d2e0490d93724e6, schema 2.52, content 0fd2f69ec781b3aa0c315fd1a60d55cbf01d8f554b2238e019b4cfb4c25be738. The implementation interval through 1b82a45ce76cdd221b2edc5a6c12ba15933cb670 contains 55 changed paths. The previous revision had 351 test tags. The new revision adds selection-edit for a total of 352 before kit-specific test updates. No owning tags were removed. The grouped inventory below includes the SDK editing work. The kit content commit also adds the unmocked suiteProduction installed-selection test and the bundled MCP parser alias in crl-vscode/esbuild.js. The earlier alias in that file covered the extension. Test names below use distinctive fragments. All paths are relative to packages/crl/src unless qualified. Earlier split-policy positive assertions still describe the legacy format.

| Changed files and owning checks | Disposition and evidence |
|---|---|
| Root package.json, package-lock.json, packages/crl and crl-vscode package.json, authoring-kit/audit.json and tests/coverage.md | The 6.4.60 version bump and 2.52 metadata are not author-facing behavior. The additional crl-upgrade-case-lists bin and lock entry are covered by the upgrade guidance. |
| cel/{caseLists,suite,suiteEmit,validateCommand}.ts, cel/tests/{suite,offPathWarnings}.test.ts and docs/cel-suites.md | Kit updated in cel-cases, mv-case-authoring and verify-loop. The suite-selection assertion still proves legacy behavior. New ordered-projection uses listed(), separate libraries sharing display names, an inactive example, partial overlap of baseline and selection, ordered emission and viewer, and matching physical resources/compartments at one clock. The complete-list-pair and list-format checks refuse a missing list, mixed CEL, link, wrong case, oversized input and invalid unselected CEL. Invalid JSON, empty arrays, repeated, unknown, provisional and malformed IDs are negative cases. A BOM is accepted. Property-name collisions, original error locations and unrelated metadata are implementation safeguards. The selected-advice test limits off-path hints to selected examples even on a physical file. CRE prediction is separate from native proof. |
| cel/editSelectedCases.ts, its tests, caseLists.ts, index.ts, docs/cel-suites.md and results/tests/suiteProduction.test.ts | Kit updated in mv-case-authoring. The guarded SDK replaces only selected.json. selection-edit covers ordered writes, no-op on dense input, size and syntax, stale and concurrent edits, lost ownership, missing forms and refusal on unverified data. installed-selection exercises the real verifier while the lock is held. The baseline and review history stay intact. |
| cel/upgradeCaseLists.ts, cli/run-upgrade-case-lists.ts, index.ts and cel/tests/upgradeCaseLists.test.ts | Kit updated in mv-case-authoring, legacy-upgrade. A standalone saved policy becomes a separate copy with MV order in both lists. Original case data, review history and flags are preserved. Active qualified links are adjusted. Tests reject collisions, missing IDs, external, stale and unsupported links, unsafe staging paths, unfinished writes and concurrent changes to facts or review state. Uppercase anchor extensions, relative metadata and unresolved provisional references are checked. This is no conversion guarantee for external library trees. |
| provenance/{caseIdJoin,cockpitModel,validateFiles}.ts and tests/generate-disposition-path.test.ts. crl-vscode/src/provenanceFindings.ts and its test | Kit updated in mv-case-authoring, inventory-provenance. The scaffold accepts inactive examples at their physical paths. FINAL checks the selection. Qualified links win over a basename collision. The viewer refuses a nonmatching explicit link. No claim of clinical fidelity follows from correspondence. |
| results/{batchEvidence,produce,runProducer,retry,verifiedRegression,current,readSuiteResult}.ts, cli/run-regression.ts and docs/native-batch-evidence.md | Kit updated in produce-results, canonical-decision-terminal and emit-output-root. suiteProduction.test.ts covers protect-inventory with and without retry, protect-destination with a legacy checkout, verified-forms with a and b plus a no-form control, review-eligibility and stored-integrity. It verifies original artifacts, plan, compartment, case, clock, version, runtime pin, source and local execution identity. Wrong pins, missing, mixed, unbound, extra, stale or Q-only files block readiness. Date tests cover offset rollover and a bad calendar date. Separate scratch retry retains compatible successes, rejects an installed tree and checks stale files and links after pruning. runProducer.test.ts original-pair rejects ambiguity before normalization. Fatal errors and timeouts keep precedence. These fixtures use controlled driver responses. The prior independent-runtime-context tests and a separately pinned SDK challenge with synthetic inputs distinguish runtime binding from offline file checks. CLI capture alone has no expected context argument. |
| results/tests/{batchEvidence,suiteProduction}.test.ts and cli/tests/nativeEvidence.test.ts | Kit updated in produce-results. The budget cases cover default, 1 and 4096 MiB with an evidence root. Zero, negative, decimal, exponent, hexadecimal, out-of-range, NaN, missing root and non-native options are refused on their respective paths. One synthetic batch accounts for 417 repositories including two no-form controls with simulated storage. The readiness test distinguishes successful engine evaluation from qualification. Checkpoint affordability, failed writes and final renames, incomplete descriptors, scratch allocation failure and worker admission test internal recovery rather than clinical behavior. No replay for missing evidence. |
| emit-bundle.ts. crl-vscode/esbuild.js and crl-vscode/src/{correspondenceCockpit,interactiveQuestionnaire,interactiveQuestionnaireHtml,interactiveQuestionnairePanel,medicalValidationStore,policyLaunchTarget,rowQuestionnaireDefaults}.ts with interactiveQuestionnaireAnswers, interactiveQuestionnairePanel, medicalValidationStore, policyLaunchTarget and savedRowDefaults tests | Kit updated in interactive-questionnaire and mv-case-authoring. saved-default, saved forms seed replaceable answers, inactive-verdict and launch tests cover opening without dispatch, matching identity, replacing a seeded answer, retained verdicts on deselection, duplicate ID and invalid source handling, retirement of a file and late replacement before/during/after Continue. The standalone bundle parser and UI scheduling are not additional language rules. A prior synthetic installed pair opened without evaluating. A deliberate answer change returned Unmet in one native dispatch. This does not qualify a hosted client. |
| crl-vscode/src/manualQuestionnaireDefault.test.mjs and interactiveQuestionnaireHtml.ts | The browser check covers explicit Default in More, two jump links, narrow layouts, cancellation, late replies, Start after Reset, and stale feedback. The kit describes the manual saved form and the need to Continue. Placement, feedback and jump links have no language effect. Bundling includes the same jsonc-parser entry for extension and MCP. |
| crl-vscode/src/keQaApply.ts and its test | Kit updated in mv-wording-patches. protect-selection and protect-manifest leave the tree intact for a listed policy before installation and a legacy checkout with a protected manifest. Preview remains separate from applying edits. |
| authoring-kit/{index,navigation}.ts, tests/{authoring-kit,query}.test.ts, mcp/server.ts, cli/tests/run-mcp-server.test.mjs and crl-vscode/src/mcp-server.test.mjs | Kit updated. list-discovery checks list, SDK editing and upgrade search, the budget and verifier, individual rule bodies and full verification note. interface-concept-naming also distinguishes the legacy command. MCP help distinguishes validation, instance emission and native generation. Existing 24 reference artifacts remain unchanged. They teach CRL/CEL authoring rather than a ready-to-stage list policy. Use the suite and migration fixtures above for file-layout examples. |

The initial combined run passed 982 checks across 32 test files with six optional checks skipped. Standalone and bundled MCP checks passed. Reviewed search terms cover package publication date, native CLI and SDK entry points and editing. No clinical cases were rerun for documentation. The two-list example describes the exact JSON for each list. Case Reviewer layout, flag-to-case association, automatic switching and hosted deployment are separate work. No installed or released version is implied.

Reviewed content commit c32a8a81db7adad0c9bb3f6b6304efb564126e09, schema 2.53, content hash 7b8e0a1ec645980b1403d8fd1435e5499933d7905ca789c889e6354565dca647. The final interval contains 375 test tags. Source and bundled MCP retrieval were checked against the new pins. The separate metadata commit records this revision.
