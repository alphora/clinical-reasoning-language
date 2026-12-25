# Multi-select presentation demo

In this repository's Run and Debug menu, select **Run Multi-select Demo (isolated)** and press **F5**.
The extension builds and opens Medical Validation on this demo automatically.

- Select **Two activities selected** in Case Reviewer. **FHIR Questionnaire** loads the saved answers and response status. Use **All** to see the other case.
- Click **Reset** and **Start** for a blank form. **Default** reloads the selected case.
- Check several activities, then click **Continue**. Each activity keeps its own Boolean answer.
- A mixed checkbox is unanswered; checked is Yes; unchecked is an explicit No. Use **Clear** to return a choice to unanswered.
- The group requests three columns and adapts to the pane width. Widen the questionnaire pane to see the columns.

This is a synthetic presentation example, not a medical policy. Its ordered decision returns Met when an activity is Yes and Unmet when all six are explicitly No. Unanswered choices retain their unknown state.

The debug target uses the released default engine and the same local Smile DTR module as Bleph. For live submissions, place the licensed `cdr-prior-auth-dtr-2026.11.R01.jar` in the checkout's `tmp/crl-dtr/` folder.
It copies the extension into `tmp/presentation-choice-debug/extension` and uses a
separate profile/cache. Preparation downloads and verifies the default engine if
that isolated cache is empty; it does not need a maintainer engine checkout or a
native build. The normal Bleph debug target is unchanged.

To regenerate this demo's saved FHIR/CQL, case data and native questionnaires after editing its source, run from the repository root:

```powershell
$env:CRL_DTR_JAR = (Resolve-Path 'tmp/crl-dtr/cdr-prior-auth-dtr-2026.11.R01.jar').Path
node examples/presentation-choice-demo/prepare-debug.cjs --results
```

That command needs the current core/extension builds and access to the default engine download (or its cache). F5 builds the current code; normal debug preparation reuses the saved questionnaires without rerunning their cases.
