import { readFileSync } from 'node:fs';
import { transformSync } from 'esbuild';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';

// Execute the actual host action with controlled async chooser/discard boundaries.
const source = readFileSync(new URL('./correspondenceCockpit.ts', import.meta.url), 'utf8');
const action = source.match(/async function nodeFlagAction\([\s\S]*?\n  \}/)[0];
const guard = source.match(/function flagNavigationGuard\([\s\S]*?\n  \}/)[0];
const other = source.match(/function chooseOtherCaseFlag\([\s\S]*?\n  \}/)[0];
const js = transformSync([guard,other,action].join('\n'), { loader: 'ts', target: 'es2022' }).code;
function setup() {
  const tree = { gen: 3, acked:true, reveals: { r: { nodeKey: 'n' } }, flaggableGids: ['g'] };
  const created = [], opened = [], choices = [{ kind: 'concept', label: 'Concept' }, { kind: 'decision', label: 'This condition' }];
  const state = {
    views: new Map([['tree', tree]]), mode: 'medical-validation', indexVersion: 1, currentCel: 'policy.cel',
    cockpitDisposed:false,routeSelectionRequest:0,interactiveQuestionnaire:{assessment:{}},
    // REFACTOR:grounded: the clicked case is captured before the scope chooser.
    treeFlagCase:()=> 'case-A', reviewer:{id:'case-A'}, CASE_FIELD:'mv-case-id', flagsByGid: new Map(), flagTargetChoices: () => choices,
    flagNote: () => {}, openNodeFlags: gid => opened.push(gid), openFlagDrawer: draft => created.push(draft),
    guardDrawerDiscard: async () => true,
    vscode: { window: { showQuickPick: async items => items[1] } },
  };
  const run = runInNewContext(js + '\nnodeFlagAction', state);
  return { tree, state, run, created, opened, choices };
}
test('grey flag retains concept versus occurrence choice; yellow opens without creating', async () => {
  const s = setup(); await s.run('r','g',3); expect(s.created[0].target).toBe(s.choices[1]);
  s.state.flagsByGid.set('g', [{category:'validation'}]); await s.run('r','g',3); expect(s.opened).toEqual(['g']); expect(s.created).toHaveLength(1);
});
test('stale generation and unknown targets cannot create flags', async () => {
  const s = setup(); await s.run('r','g',2); await s.run('missing','g',3); await s.run('r','missing',3);
  s.state.flagTargetChoices = () => []; await s.run('r','g',3); expect(s.created).toEqual([]); expect(s.opened).toEqual([]);
});
test('a freshly expanded question sees its existing flag before the first badge paint', async()=>{
  const {state,opened,created,run}=setup();
  const tree=state.views.get('tree');
  tree.acked=false;
  state.flagsList=[{id:'pending',category:'validation',fields:{'mv-case-id':'case-A'}}];
  state.flagPlacementFor=(view,flags)=>{expect(view).toBe(tree);return {byGid:new Map([['g',flags]])};};
  await run('r','g',3);
  expect(opened).toEqual(['g']);
  expect(created).toEqual([]);
});
test('rebuild while choosing a target does not create a stale draft', async () => {
  const s = setup(); s.state.vscode.window.showQuickPick = async items => { s.tree.gen++; return items[0]; };
  await s.run('r','g',3); expect(s.created).toEqual([]);
});
test('retarget while confirming draft discard does not create a stale draft', async () => {
  const s = setup(); s.state.guardDrawerDiscard = async () => { s.state.currentCel = 'another.cel'; return true; };
  await s.run('r','g',3); expect(s.created).toEqual([]);
});
test('changing the form while choosing another case cannot navigate the new form',async()=>{
  const s=setup();
  s.state.flagsByGid.set('g',[{category:'validation',fields:{'mv-case-id':'case-B'}}]);
  s.state.vscode.window.showQuickPick=async items=>{s.state.interactiveQuestionnaire.assessment={adHoc:true};return items[0];};
  await s.run('r','g',3);
  expect(s.opened).toEqual([]);
  expect(s.created).toEqual([]);
});
test('flag appearing during chooser opens the existing flag instead of creating another', async () => {
  const s = setup(); s.state.vscode.window.showQuickPick = async items => { s.state.flagsByGid.set('g',[{category:'validation'}]); return items[0]; };
  await s.run('r','g',3); expect(s.created).toEqual([]); expect(s.opened).toEqual(['g']);
});
test('single target skips scope picker and discard cancellation preserves the draft', async () => {
  const s = setup(); s.state.flagTargetChoices = () => [s.choices[0]];
  s.state.vscode.window.showQuickPick = async () => { throw Error('Unexpected scope picker'); };
  s.state.guardDrawerDiscard = async () => false; await s.run('r','g',3); expect(s.created).toEqual([]);
  s.state.guardDrawerDiscard = async () => true; await s.run('r','g',3); expect(s.created[0].target).toBe(s.choices[0]);
});

test('another case at this node cannot consume the create action, including during confirmation',async()=>{
 for(const when of ['before','during']){
  const {state,run,opened,created}=setup();
  const other=()=>state.flagsByGid.set('g',[{category:'validation',fields:{'mv-case-id':'case-B'}}]);
  if(when==='before')other();
  else state.guardDrawerDiscard=async()=>{other();return true;};
  await run('r','g',3);
  expect(opened).toEqual([]);
  expect(created).toHaveLength(1);
  state.flagsByGid.set('g',[{category:'validation',fields:{'mv-case-id':'case-A'}}]);
  await run('r','g',3);
  expect(opened).toEqual(['g']);
 }
});
