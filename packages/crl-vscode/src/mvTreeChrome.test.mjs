import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { renderMvTreeChrome, hasReviewEditHistory, MV_TREE_CHROME_STYLE } from './mvTreeChrome.ts';
import { scopeNeedsRecovery, scopeHasRetainedLocks } from './mvEditRecovery.ts';

const input = () => ({flagButton:'<button data-mv-flags>Flags (2 open)</button>',reviewerOpen:true,sourceOpen:false,fhirOpen:true,status:'Reviewed 0/11',highlighting:'Highlight controls',explanation:'Explain outcome',tools:'Tools',questionnaires:'Questionnaires',legend:'Legend entries',documents:{documents:[],complete:true,warnings:[]},documentToken:'owned-token',history:false,recovery:false});
test('puts status above legend left and wider actions right, with plain bold headings', () => {
  const html=renderMvTreeChrome(input());
  assert.match(html,/mv-toolbar-context[\s\S]*aria-label="Status"[\s\S]*aria-label="Legend"[\s\S]*aria-label="Actions"/);
  assert.match(MV_TREE_CHROME_STYLE,/\.mv-toolbar\{display:grid;grid-template-columns:/);
  assert.match(MV_TREE_CHROME_STYLE,/overflow-x:auto/);
  assert.doesNotMatch(MV_TREE_CHROME_STYLE,/\.mv-toolbar-heading\{[^}]*text-shadow:/);
  assert.doesNotMatch(html,/data-mv-edit-action/);
  assert.equal((html.match(/disabled/g)||[]).length,2);
  assert.match(html,/<h3[^>]*mv-toolbar-subheading[^>]*>Source documents<\/h3>[\s\S]*mv-document-buttons/);
});
test('launches the three review panes beside Nautilus log without opening More',()=>{
 const [quick,more]=renderMvTreeChrome(input()).split('<details');
 assert.match(quick,/Nautilus log<\/button>.*data-mv-flags.*Highlighted Source/);
 assert.doesNotMatch(more,/data-mv-flags/);
 assert.match(MV_TREE_CHROME_STYLE,/\.mv-flags-open\{[^}]*text-shadow/);
 assert.match(quick,/Nautilus log<\/button>.*data-highlighted-source aria-pressed="false">Highlighted Source.*data-toggle-reviewer aria-pressed="true">Case Reviewer.*data-interactive-questionnaire aria-pressed="true">FHIR Questionnaire/);
 assert.doesNotMatch(more,/data-highlighted-source|data-interactive-questionnaire|data-toggle-reviewer/);
 assert.match(more,/Questionnaires/);
});
test('orders actions as tools, highlighting, outcome, questionnaires, optional editing, then sources', () => {
  const x=input();x.tools='Review verdicts / Export snapshot';x.history=true;
  const html=renderMvTreeChrome(x);
  assert.match(html,/Review verdicts \/ Export snapshot[\s\S]*Highlight controls[\s\S]*Explain outcome[\s\S]*Questionnaires[\s\S]*Edit history[\s\S]*mv-document-buttons/);
});
test('direct source buttons use escaped names and host indices, never paths; empty/unreadable state is honest', () => {
  const x=input();x.documents={complete:false,warnings:['Cannot read <source>'],documents:[
    {group:'Source',relativePath:'a<&.pdf',filePath:'/private/a.pdf'},
    {group:'Source',relativePath:'b.docx',filePath:'/private/b.docx'},
    {group:'Refined source',relativePath:'refined.md',filePath:'/private/c.md'},
  ]};
  const html=renderMvTreeChrome(x);
  assert.match(html,/Source: a&lt;&amp;.pdf/);assert.match(html,/data-source-document="2"/);
  assert.match(html,/>Refined source<\/button>/);assert.match(html,/Cannot read &lt;source&gt;/);
  assert.doesNotMatch(html,/\/private|Source documents…/);
});
test('history and recovery are independently conditional; history includes unreadable matching receipts', () => {
  const x=input();x.history=true;assert.match(renderMvTreeChrome(x),/Edit history/);assert.doesNotMatch(renderMvTreeChrome(x),/Recover interrupted/);
  x.recovery=true;assert.match(renderMvTreeChrome(x),/Recover interrupted edit/);
  const root=mkdtempSync(join(tmpdir(),'crl-header-history-'));
  try {
    assert.equal(hasReviewEditHistory(root),false);
    const dir=join(root,'medical-validation/direct-edits');mkdirSync(dir,{recursive:true});writeFileSync(join(dir,'.gitkeep'),'');
    assert.equal(hasReviewEditHistory(root),false);
    writeFileSync(join(dir,'00000000-0000-0000-0000-000000000000.json'),'invalid json');
    assert.equal(hasReviewEditHistory(root),true);
  }finally{rmSync(root,{recursive:true,force:true});}
});

test('Nautilus log stays enabled before any report exists and carries only the escaped host token',()=>{
  const x=input();assert.match(renderMvTreeChrome(x),/data-open-mv-fix-log/);
  x.nautilusLog={token:'token<&"',present:false};const html=renderMvTreeChrome(x);
  assert.match(html,/<button class="fc-toggle-btn" data-open-mv-fix-log data-log-token="token&lt;&amp;&quot;"[^>]*>Nautilus log<\/button>/);
  assert.doesNotMatch(html,/nautilus-log\.md|src\/qa|tests\//);
});

test('Nautilus log is the first Actions button and glows only when the log is available',()=>{
  const x=input();x.nautilusLog={token:'owned',present:true};x.tools='<button>Review verdicts</button>';
  let html=renderMvTreeChrome(x);
  // REFACTOR:grounded: reviewers keep the log in view while the old dashboard is collapsed.
  assert.match(html,/mv-quick[^]*?<button[^>]*mv-log-present[^>]*>Nautilus log<\/button>[^]*?<details class="mv-more"><summary>More<\/summary>[^]*?Review verdicts/);
  x.nautilusLog.present=false;html=renderMvTreeChrome(x);
  assert.match(html,/<button[^>]*data-open-mv-fix-log[^>]*>Nautilus log<\/button>/);
  assert.doesNotMatch(html,/<button[^>]*mv-log-present[^>]*>Nautilus log/);
});
test('recovery availability uses backend operation eligibility, including retained locks but excluding pre-existing locks', () => {
  const phases=['planning','locked','acquiring','scope-outcome-unknown','publishing','local-applied','save-failed','save-in-flight','save-outcome-unknown','saved','no-live-change'];
  for(const phase of phases){
    const op={phase,acquired:[],preExisting:[]};
    assert.equal(scopeNeedsRecovery(op),!['saved','no-live-change'].includes(phase));
    assert.equal(scopeNeedsRecovery({...op,localComplete:true}),false);
  }
  assert.equal(scopeHasRetainedLocks({acquired:['ours','prior'],preExisting:['prior'],released:['ours']}),false);
  assert.equal(scopeHasRetainedLocks({acquired:[],attempted:['unknown'],preExisting:[]}),true);
});
