# CRL Release Notes

Updates since CRL 6.4.41 through 6.4.79.

Managed environments provide KALM AI: What's New for the combined Release Notes.

## 6.4.79 — Continue a questionnaire with a same\-day order

### Confirm the requested service

If an order has a date but no time, you can confirm the same service on its questionnaire that day\. If Continue fails, the form stays open for another try and the previous result clears\.

### Keep the history of a retired case

When a case has been removed with a recorded retirement, its verdict and notes are protected from changes\. Other cases remain available for review\.

## 6.4.78 — Replay cases on the original date

### Keep the original age when checking a saved case

When a review tool replays a case using its recorded time, it checks age and relative dates as of that run\. A birthday since then won’t change the result\. A new run still uses the current date\.

## 6.4.77 — Keep review flags with updated policies

### Find a flag after a question moves

When a policy author approves a rename, an older flag can follow the question to another library\. It keeps its original label, status and review history\.

### Keep a flag on the decision it belongs to

If a policy update changes the branch an open flag pointed to, an approved repair can attach it to the whole decision\. You’ll see the decision name on the flag\. The flag stays open\.

## 6.4.76 — Find review flags after a policy update

### Review the original target

A resolved flag without a linked case can stay in review history when a policy update removes the question or result it referred to\. Open the flag from the policy’s flag list to see the original target in Details\.

![A resolved review flag shows the original Prior treatment question in Details, even though the question is gone from the tree\.](removed-flag.png)

Example review flag with its original target\. The drawer displays resolved flags as Approved\.

### Follow an open flag when a question changes

When a policy author retires a question, an open flag without a linked case can stay with the library\. If the question splits into two, the flag can follow the one condition that combines both replacements\. The flag stays open and keeps its original label\.

## 6.4.74 — Continue after changing a saved answer

### Review the current answers

Fixed a problem that could prevent you from continuing when more than one rule used the same answer\. Continue keeps the original request and uses the answers on the current form\. A saved answer from another branch no longer travels with your changes\.

## 6.4.73 — Prepare cases with missing request details

### Keep test cases from blocking review

Fixed a problem that could block preparation of an entire case list when a test case lacked the service request needed to start a questionnaire\. The test case stays paused and out of the review list\.

## 6.4.72 — Open a questionnaire from a request

### Start and continue a questionnaire

Fixed a problem that prevented a questionnaire from opening when the request included the full address of the patient record\. You can use the original request without editing it\.

## 6.4.71 — Review cases that pause for an answer

### Keep the unanswered question available

Fixed a problem saving a case when an earlier check read an unanswered choice on a form without groups or repeats\. The question stays blank so you can review the earlier answers and continue\.

## 6.4.70 — See where a case continues

### Recognize a handoff to another policy

In the Decision Tree and FHIR Questionnaire, an arrow beside a short ID shows which policy continues the review\. When the route ends at a verified handoff, the response can still say In progress in gold\. You can review the case here without answering more questions\. The arrow identifies the next policy\. It does not open it\.

![FHIR Questionnaire showing an arrow beside RX\-104 in the Result row and In progress in gold in the Response row\.](questionnaire-handoff.png)

The local questions end here\. Review continues in RX\-104\.

## 6.4.69 — Keep your Case Examples with your review

### Save your case list in Medical Validation

When you add or remove a Case Example, your list now saves with your review\. After saving, you can switch policies and return to the same list\. Reset list brings back the default cases and keeps cases linked to flags\.

![Case Reviewer showing seven open Met examples with the third case selected and verdicts on the right\.](case-reviewer.png)

Use Search Case Examples to add a case or Remove to take it off your list\.

## 6.4.68 — Check whether the questionnaire is complete

### Read the result and response together

Result shows the decision for the case\. Response shows whether the questionnaire is finished\. A green Complete means the response is finished\. A gold In progress means you can keep working\.

![FHIR Questionnaire showing Met in gold and Complete in green\. Continue is disabled\.](terminal-complete.png)

This example has both a decision and a completed response\.

### Spot an unfinished response after a decision

Red In progress means a decision appeared before the response was complete\. Read the warning and flag the issue if it persists\. Continue runs a new check\. In Ad hoc mode, a verdict can apply to several cases on the same route\. Select Default to return to the saved answers and result\. Older responses may show Not verified until they are updated\.

![Met appears above In progress in red\. A warning says the response is incomplete and Continue is available\.](terminal-in-progress.png)

In this example the case met the criteria, but the questionnaire is still open\.

### See which flags are open

The FHIR Questionnaire highlights only open flags\. The Decision Tree case picker counts every flag linked to each case, including resolved flags, just like Case Reviewer\.

## 6.4.67 — Follow a flag to the question

### Find the question when a flag appears more than once

Open a question flag in Case Reviewer\. If the flag appears in several places along the case’s path, the Decision Tree takes you to the first flagged place that checks the answer directly\. If none of them checks it directly, the tree takes you to the first match\.

![The same question has a gold flag under INPUT on the left and under ALL OF in the criterion on the right\.](direct-question.png)

Both copies keep their gold flags\. Here the tree takes you to the question under ALL OF\.

## 6.4.66 — Find a question in the Decision Tree

### Search by case name from the FHIR Questionnaire

Click the target icon beside a FHIR question that appears in several places\. When the list opens, matches for your current case appear first\. Type a case name to narrow the list\. Use the branch number and the criterion, when shown, to choose a location\. Your case and answers stay in place\. To load a different case, select it in Case Reviewer\. You can also find cases by name in flag, route and verdict lists\.

![The current case appears twice in the question picker, once under Upper Branch Has Uncertainty and once under Functional Necessity Documented\.](find-question-by-case.png)

In this example, the criterion below each case name distinguishes the two branches\.

### Go to the first flagged question on the path

When the same flag appears more than once on a case’s path, clicking the flag in Case Reviewer or on the path takes you to the first matching question from the root\. Selecting a node in the Decision Tree puts the glow around its border so you can read the text and see the verdict color\.

![A light outline surrounds Ptosis Margin Requirement Met\. The green background, question text and gold flag remain visible\.](tree-focus-ring.png)

The outline shows which question is in focus\. The gold flag marks the item under review\.

## 6.4.65 — Find the right question in the Decision Tree

### Go straight to a flagged question

Open a flag in Case Reviewer to bring the flagged question into view in the Decision Tree\. If a question was removed during reprocessing, look for its flag on the linked case’s result\. The original request and review status stay with the flag\.

### Choose a branch by case name

When a question appears in several places, use the case name and the line below it to choose the branch you want to review\. Look for “Current case” to stay on the case you have open\.

![The picker shows two branches for the current upper blepharoplasty case\. One refers to uncertainty and the other to functional necessity\.](question-case-picker.png)

The same question appears on two branches of this example case\. The second line tells you where each choice leads\.

## 6.4.64 — Review saved cases after an update

### Keep reviewing saved answers

Select a case in Case Reviewer to open its saved questionnaire and answers, even if they were created with an earlier version\. If one case has missing or mismatched answers, you can still open the other cases\.

## 6.4.63 — Find flagged questions during review

### Follow a flag across the review

Open a flag from Case Reviewer, the Decision Tree or the FHIR Questionnaire\. Look for the gold glow on the matching flag in each view\. If the linked case is in Case Reviewer, opening the flag selects it\. Its glow disappears when you switch cases and returns when you come back\.

![A black flag in a gold circle marks the question about the upper eyelid measurement\. An ALL OF bracket connects it to the photograph question below\.](flagged-question.png)

A yellow flag marks a question with an existing flag\. The black flag on gold shows which one you opened\.

### Find a case from the tree

When several cases reach the same end node, the case picker shows a yellow flag for each distinct flagged question on a case’s path\. Type flagged in the picker to narrow the list\.

### Read related questions together

ALL OF and ANY OF guides connect related questions in the order they appear\. When a question belongs to several paths and a single guide would be misleading, use the Decision Tree to see the full logic\.

## 6.4.62 — Medical Validation maintenance

### Reviewing cases

This maintenance update keeps the review workflow introduced in 6\.4\.61\. Select a case in Case Reviewer to see its path in the Decision Tree and its answers in the FHIR Questionnaire\.

## 6.4.61 — Review one case across the tree and questionnaire

### Choose a case in Case Reviewer

Select a row to see its path in the Decision Tree, the highlighted source and the saved questionnaire answers\. You can also click an end node in the tree\. If several cases on your list reach that node, choose one by name\. The list brings that case into view even when a filter had hidden it\.

![Case Reviewer showing seven open Met examples with the third case selected and verdicts on the right\.](case-reviewer.png)

Filter by result or review status\. With Open selected, recording Pass or Fail moves you to the next open case\.

### Adjust your review list

On policies with an editable list, use Search Case Examples to find and add a case\. A diamond marks a default case and a plus sign marks an added case\. Remove keeps the saved verdict\. Reset list restores the default order and keeps cases linked to flags\. Select a flag icon in a row to review it\.

### Compare answers and try a change

Changed marks answers that differ from the previous case\. When you try a different answer, Ad hoc tells you that you are exploring\. Select Continue to check the new result or Default to return to the saved answers\. Select ALL OF or ANY OF to highlight related questions\. The uncertainty group appears when you expand U in the tree\.

![FHIR Questionnaire showing two ALL OF groups, the saved answers, a Met result and the verdict control\.](case-questionnaire.png)

The result, verdict and controls are together below the questions\. Bottom and Top help you move through long forms\.

## 6.4.60 — Review a handoff to another policy

### Review the local route before a policy handoff

A route that hands off to another policy can end at a reference node in Medical Validation\. Review its questions, flags and verdict without opening or running the other policy\. Repeated routes remain separate in the Decision Table\.

## 6.4.59 — Policy processing maintenance

### More flexible policy checks

Policy checks can use questions with different answer sets while keeping each question's choices separate\. Generated FHIR resources also preserve author contact details in the required structure\.

## 6.4.58 — Open the Nautilus log in managed projects

### Read your policy processing history

Read the Nautilus processing history delivered with your policy\. Medical Validation finds the log in Codify output, lights its button when available, and opens it read\-only beside your review\.

## 6.4.57 — Find the Nautilus log in Medical Validation

### Open the Nautilus log from Actions

Nautilus log is the first action in Medical Validation\. It glows gold when a log is available and explains when no log has been delivered yet\. The log opens beside your review and stays read\-only in the editor\.

![Medical Validation toolbar with a glowing Nautilus log button first in Actions and bold blue section headings\.](nautilus-log.png)

Synthetic example; no patient information is shown\.

### Calmer review toolbar

Status, Legend, Actions and Source documents use bold headings in the theme's accent color\. Gold glow remains on attention indicators, making them easier to distinguish\.

## 6.4.56 — Read the fix report without losing your place

### Open the MV fix log

Choose MV fix log in Actions to read the running report of changes made after review\. Earlier entries remain visible\. The report opens read\-only; reading it does not approve a flag or change your verdict\.

![Medical Validation Actions beside a read\-only MV fix log showing two appended synthetic comparison entries\.](mv-fix-log.png)

Synthetic report with both the earlier comparison and its follow\-up visible\. No patient information is shown\.

### Keep your place during review

Expanding a terminal path or setting a Verdict from FHIR Questionnaire keeps the tree where you left it, including after the review refresh\. Focus still takes you to the selected question\.

## 6.4.55 — Review policy paths from the questionnaire

### Load a decision row when you choose

FHIR Questionnaire is now one editable form\. Select a Decision Table row, then choose Default to load its answers\. Changing rows keeps your current form until you choose Default again\. Change or clear answers, then re\-evaluate to see the result\.

![Synthetic six\-question form with Default, a Loaded row label, question review icons and a Met result\.](questionnaire-default.png)

A demonstration policy shows the selected row’s answers in the editable FHIR Questionnaire\.

### Review questions without losing your place

Use the controls to the right of each question to focus it in the tree, edit its wording with the pencil, or manage its flags\. Focus navigates to the question; editing and pinning preserve your place\. The result uses the terminal name, such as Met or Unmet, and offers Verdict for the corresponding route when available\.

### Review percentage and timing thresholds

Measurement questions can use percentages, such as LVEF, and milliseconds, such as QRS or PR duration\. Policies can compare those values with an inclusive at\-least or at\-most threshold while keeping the measurement unit explicit\.

## 6.4.54 — More reliable uncertainty checks

### Continue reviewing retained uncertain answers

Fixed an error that prevented questionnaires from opening for some policies that check uncertainty in earlier answers\. Retained uncertain answers remain available to review and correct\.

## 6.4.53 — More dependable policy validation

### Keep validation consistent through review

Policy validation can now check that results came from the expected validation tools and preserve the same policy calculations between testing and delivery\.

## 6.4.52 — A simpler decision\-tree legend

### Read the condition colors without a second group legend

The legend now focuses on review status, navigation, flags and True/False conditions\. ANY OF and ALL OF labels remain in the tree, where their connector colors follow the selected case and path\.

![Medical Validation legend with review, True and False condition colors, navigation and flags; no separate ANY OF or ALL OF row\.](condition-legend.png)

The condition samples keep their green and red glow\. This view uses a demonstration policy\.

## 6.4.51 — Keep policy review panels in order

### Read the source beside the tree

Highlighted Source opens immediately to the left of the Decision Tree or Decision Table\. The question panels stay to the right, and the tree keeps the remaining space\. You can close and reopen the source panel from Show Panel\.

![Sample workspace with Highlighted Source on the left, the Decision Table in the middle, and both question panels on the right\.](source-panel-left.png)

The source, decision paths and questions remain visible together\. This demonstration uses sample artifacts\.

### Read a simpler group legend

ANY OF and ALL OF each have one glowing line sample\. The duplicate paired lines have been removed\.

## 6.4.50 — A clearer policy review workspace

### Find review controls and policy files

Review actions are grouped together, with status and the legend alongside them\. Open Source and Refined source files directly from their named buttons\. Show Panel lets you open or close Highlighted Source, and Show Questionnaire groups the questionnaire controls\. The legend shows the KE flag badge and the green/red lines used by both ANY OF and ALL OF\.

![Medical Validation toolbar with Status and Legend on the left, grouped review actions and direct policy document buttons on the right\.](review-toolbar.png)

A fictional example of the review controls and source document buttons\.

### Keep the tree in view

Questionnaire panels and Highlighted Source open at compact, matching widths, leaving the remaining space for the tree or Decision Table\. These defaults return when you reopen the table or use Shallower and Deeper\. Selecting another row keeps your manual width adjustments\.

### See shared review progress across rows

When a branch passes review, its shared steps on the same path also show as passed in other Decision Table rows, including steps before the pin\. Different paths keep their own review colors\. A failed outcome remains failed even when its earlier shared steps passed\.

## 6.4.49 — Explore and compare policy paths

### Compare paths in a Decision Table

Select a node, then click its glowing yellow pin to see its downstream branches stacked in one view\. Use Shallower and Deeper to broaden or narrow the comparison\. Pinning an outcome shows one branch\. Branches without a test case are marked with a coverage error\.

![Two fictional policy paths stacked in Decision Table, with a yellow scope pin and inline questions in the first row\.](decision-table.png)

The familiar branch view is repeated for each path\. This example uses fictional questions and answers\.

### Keep questions beside the path you are reviewing

The question\-results icon cycles through a separate panel, questions inside the branch, and off\. The first row opens its question panel automatically\. If you move from a row using the panel to a row with questions switched off, the panel follows you\. The saved FHIR Questionnaire follows the focused row\. Both questionnaires can remain visible beside the tree\. Input groups keep your expand or collapse choice\.

### See which answers feed each path

Expand Answers under a question to see its choices grouped by the path they contribute to\. Each question has its own groups\. The headings use the connector colors and show the next outcome when it is known\. Green and red identify the paths\.

![Two treatment checks show different groups of answers under green and red path headings\.](answer-paths.png)

The same answer can contribute to different paths at different checks\. The example is fictional\.

### Show uncertainty checks when you need them

For policies prepared with marked uncertainty checks, the U control inside an outcome node shows or hides the check\. A blue border indicates that it is shown\. Some checks stay visible when needed for the selected case or a review flag\. Showing or hiding changes the view only\.

![A fictional policy tree with uncertainty checks expanded and blue\-bordered U controls inside outcome nodes\.](uncertainty-checks.png)

Use U to inspect the uncertainty check associated with an outcome\.

### Open the policy source documents

Choose Source documents in Medical Validation to list the selected policy's Source and Refined source files\. Select a file to open it in its usual editor, including the document viewers supplied in your workspace\.

### Keep the tree reachable beside a flag

While a flag panel is open, pan farther to bring nodes clear of the panel\. Opening the panel keeps your current position\. Selecting a flag from the flag list can still navigate to its target\.

### A reminder about multiple flags

Already available in 6\.4\.48, a node can hold several flags\. Click its flag icon to choose the flag to read\. To add another, right\-click the node and choose Add flag on the intended target\.

## 6.4.48 — Simpler review flags

### Focus on the review question

The flag view keeps the question, policy quotation, description and review status in view\. Internal classifications and technical identifiers are tucked into Details\.

![Example review flag showing its question, policy quotation and description with Details collapsed\.](flag-context.png)

A fictional example of a question for the reviewer\.

### Compare Before and After

Changes shows Before and After beside the flag's description, without repeating the request in another field\. If a request has not been implemented, the reason stays visible\. Affected questions and evidence links remain available\.

![Example review flag with its description, visible Before and After, and affected question\.](flag-summary.png)

The request and the resulting change stay together for review\.

### Open and close the interactive questionnaire

The Interactive FHIR Questionnaire button turns blue while its tab is open\. Click it again to close the tab, just as you can with FHIR Questionnaire\.

## 6.4.46 — Clearer questions and review flags

### Measurement questions supply their unit

When a measurement question has a specified unit, such as BMI in kg/m2, enter the number and the form supplies the unit\. You can change or clear the answer\.

![Example BMI question with 40 entered and the unit kg/m2 supplied by the form\.](quantity-entry.png)

Illustrative BMI question; no patient information is shown\.

### Read the review question separately

A knowledge engineer can provide a short question and a quotation from the policy separately from the supporting explanation, making it easier to see what needs your review\.

### See what changed after a review request

A flag can include a summary of the earlier wording and the change made, with links to supporting evidence\. You can review the result before marking the flag Fixed or Approved\.

Images and demonstrations use sample artifacts.
