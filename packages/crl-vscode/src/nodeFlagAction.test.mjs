import { readFileSync } from 'node:fs';
import { transformSync } from 'esbuild';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import { displayDetermination, isOpen } from '@smile-digital-health/crl';
import { casePickerNames } from './caseDisplayName.ts';

// Execute the actual host action with controlled async chooser/discard boundaries.
const source = readFileSync(new URL('./correspondenceCockpit.ts', import.meta.url), 'utf8');
const action = source.match(/async function nodeFlagAction\([\s\S]*?\n  \}/)[0];
const guard = source.match(/function flagNavigationGuard\([\s\S]*?\n  \}/)[0];
const other = source.match(/function chooseOtherCaseFlag\([\s\S]*?\n  \}/)[0];
const js = transformSync([guard,other,action].join('\n'), { loader: 'ts', target: 'es2022' }).code;
function setup() {
  const tree = { gen: 3, acked:true, reveals: { r: { nodeKey: 'n' } }, flaggableGids: ['g'] };
  const created = [], opened = [], choices = [{ kind: 'concept', shortLabel: 'Concept' }, { kind: 'decision', label: 'This condition (L:A/L:B)', shortLabel: 'This condition' }];
  const state = {
    views: new Map([['tree', tree]]), mode: 'medical-validation', indexVersion: 1, currentCel: 'policy.cel',
    cockpitDisposed:false,routeSelectionRequest:0,interactiveQuestionnaire:{assessment:{}},
    // REFACTOR:grounded: the clicked case is captured before the scope chooser.
    treeFlagCase:()=> 'case-A', reviewer:{id:'case-A',cases:[{id:'case-A',title:'First assessment'}]}, CASE_FIELD:'mv-case-id', flagsByGid: new Map(), flagTargetChoices: () => choices,
    flagNote: () => {}, openNodeFlags: gid => opened.push(gid), openFlagDrawer: draft => created.push(draft),
    guardDrawerDiscard: async () => true,
    vscode: { window: { showQuickPick: async items => items[1] } },
  };
  const run = runInNewContext(js + '\nnodeFlagAction', state);
  return { tree, state, run, created, opened, choices };
}
test('grey flag retains concept versus occurrence choice; yellow opens without creating', async () => {
  const s = setup();
  s.state.vscode.window.showQuickPick=items=>{
    expect(items[1]).toMatchObject({label:'$(flag) This condition',description:'First assessment'});
    return items[1];
  };
  await s.run('r','g',3); expect(s.created[0].target).toBe(s.choices[1]);
  s.state.flagsByGid.set('g', [{category:'validation'}]); await s.run('r','g',3); expect(s.opened).toEqual(['g']); expect(s.created).toHaveLength(1);
});
// REFACTOR:grounded: a closed tree badge cannot consume the questionnaire's Add flag action.
test('closed flags are ignored only for questionnaire creation, including after discard',async()=>{
 const {state,run,opened,created,choices}=setup();
 const closed={category:'validation',status:'approved',fields:{'mv-case-id':'case-A'}};
 state.flagsByGid.set('g',[closed,{...closed,fields:{'mv-case-id':'case-B'}}]);
 state.vscode.window.showQuickPick=items=>{expect(items[0].target).toBe(choices[0]);return items[0];};
 await run('r','g',3,'validation',undefined,'case-A',false,isOpen);
 expect(created).toHaveLength(1);
 expect(opened).toEqual([]);
 await run('r','g',3);
 expect(opened).toEqual(['g']);
});
test('flag picker identifies linked cases, short targets and lookalikes without displaying paths',()=>{
  const functions=source.match(/function flagPickItems\([\s\S]*?\n  \}/)[0];
  const {state}=setup();
  const crlNav=['certify.Met','certify.Met','when Eligibility','when QRS/PR'].map((label,i)=>({nodeKey:'node'+i,label}));
  const items=runInNewContext(transformSync(functions,{loader:'ts'}).code+'\nflagPickItems',{
    ...state, casePickerNames, displayDetermination, anchorCtx:{}, state:{index:{crlNav}},
    resolveAnchor:a=>a.nodeKey?{state:'live',nodeKey:a.nodeKey}:{state:'orphaned'},
    isOpen:f=>f.status==='open', vscode:{ThemeIcon:class{},ThemeColor:class{}}
  });
  const flag={tag:'Clarification',gist:'Check the wording',status:'open',fields:{'mv-case-id':'case-A'},
    anchor:{name:'Decision',nodeKey:'node0',occurrenceKey:'when[0]~L:Root/L:Eligibility→L:certify.Met'}};
  const other={...flag,anchor:{...flag.anchor,nodeKey:'node1',occurrenceKey:'when[1]~L:Root/L:Other→L:certify.Met'}};
  const unlinked={...flag,fields:{ref:'Review 6'},anchor:{name:'Eligibility'},status:'resolved'};
  const criterion={...flag,anchor:{name:'Decision',nodeKey:'node2',occurrenceKey:'when[2]~criterion(L:Eligibility)'}};
  const slash={...flag,anchor:{name:'Decision',nodeKey:'node3',occurrenceKey:'when[3]~L:QRS/PR'}};
  const orphan={...flag,anchor:{name:'Decision',occurrenceKey:'when[4]~L:Old'}};
  const rows=items([flag,other,unlinked,criterion,slash,orphan]);
  expect(rows[0]).toMatchObject({label:'First assessment',description:'Met · open',detail:'Clarification — Check the wording'});
  expect(rows[1].description).toBe('Met · open · Flag 2');
  expect(rows[1].flag).toBe(other);
  expect(rows[2]).toMatchObject({label:'Clarification — Check the wording',description:'Eligibility · resolved · Review 6'});
  expect(rows.slice(3).map(row=>row.description)).toEqual(['when Eligibility · open','when QRS/PR · open','Decision · open']);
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
