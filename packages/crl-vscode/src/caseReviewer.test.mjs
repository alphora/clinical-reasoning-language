// REFACTOR:grounded: persist only selected IDs and explicit case ownership, never infer from shared paths.
import {it,expect,vi} from 'vitest';
import {caseExample,findExamples,reviewerRows,chooseFocus,linkCase,flagSelection,rememberFlagSelection,matchesFilters,revealFilters} from './caseReviewer';
import {caseReviewerHtml} from './caseReviewerHtml';
import {browserExecutable,browserFixture} from '../test/browserHarness.mjs';
import {createCaseReviewer} from './caseReviewerPanel';

const controls=vi.hoisted(()=>({messages:[]}));
vi.mock('vscode',()=>({window:{createWebviewPanel(){
  return {webview:{onDidReceiveMessage(fn){controls.receive=fn;return {dispose(){}};},
    postMessage(m){controls.messages.push(m);}},onDidDispose(fn){this.dispose=fn;}};
}}}));
function sample(id,result='certify.Met'){
  return caseExample(id,{case:{name:'Activity '+id,description:'Blurry vision'},status:'pass',
    produced:result?[{recommendation:result}]:[],tree:[{evaluated:true,label:'Procedure type',children:[
      {evaluated:true,label:'Threshold reached'},{evaluated:false,label:'Unvisited'}]}]});
}
const examples=[sample('a-one'),sample('b'),sample('c'),sample('d','not-certify.Unmet'),sample('e',''),sample('f','pended.Wait')];
const filters={outcome:'Met',review:'Open'};
const build=verdicts=>reviewerRows(examples,verdicts,[],true,false);
it('uses actual determinations independently of review and searches only reached labels and case text',()=>{
  const rows=build({b:'pending',c:'pass',d:'fail'});
  expect(rows.filter(r=>matchesFilters(r,filters)).map(r=>r.id)).toEqual(['a-one','b']);
  expect(rows[3].group).toBe('Unmet');
  expect(rows[3].result).toBe('Unmet');
  expect(revealFilters(rows[3],filters)).toEqual({outcome:'All',review:'All'});
  for(const item of rows.slice(4))expect(item.group).toBeUndefined();
  expect(findExamples(rows,'ONE blurry threshold')).toEqual([rows[0]]);
  expect(findExamples(rows,'unvisited')).toEqual([]);
  expect(findExamples(rows,'  ')).toEqual([]);
  expect(chooseFocus(rows,[rows[0],rows[2]],'b')).toBe('c');
  expect(chooseFocus(rows,[rows[0]],'c')).toBe('a-one');
  expect(chooseFocus(rows,[],'a-one')).toBeUndefined();
});
it('keeps baseline and manual reasons, including when automatic flags are removed in creation order',()=>{
  const flag={id:'one',category:'validation',fields:{},gist:'Check wording',description:'Which activity?',status:'open'};
  const manual=linkCase(flag,'b',['b'],[]);
  const draft=linkCase(flag,'c',['b'],[]);
  expect(draft.fields['mv-case-added']).toBeUndefined();
  // Another writer added C manually before the list commit. A failed CAS must not claim it.
  expect(flagSelection(['b','c'],[],['b','c'],[draft],[])).toEqual(['b','c']);
  const [one]=rememberFlagSelection(['b'],['b','c'],[],[draft]);
  expect(linkCase(flag,'c',['b'],[],true)).toEqual(one);
  const two=linkCase({...flag,id:'two'},'c',['b','c'],[one]);
  const select=(ids,old,live,base=[])=>flagSelection(ids,base,['b','c'],old,live);
  expect(select(['b'],[],[manual,one])).toEqual(['b','c']);
  expect(select(['b','c'],[manual,one,two],[two])).toEqual(['b','c']);
  expect(select(['b','c'],[two],[])).toEqual(['b']);
  expect(select(['b','c'],[two],[],['c'])).toEqual(['b','c']);
  expect(select(['b','c'],[manual],[])).toEqual(['b','c']);
  const rows=reviewerRows(examples,{},[flag,one,two],true,false);
  expect(rows[0].flags).toEqual([]);
  expect(rows[2].flags.map(f=>f.id)).toEqual(['one','two']);
  expect(rows[2].removeReason).toMatch(/flags/);
  expect(rows[2].flags[0].description).toContain('Which activity?');
  expect(reviewerRows(examples.slice(0,1),{},[],true,false)[0].removeReason).toMatch(/last/);
  expect(reviewerRows(examples,{},[],true,true)[1].removeReason).toMatch(/flag/);
});
it('accepts actions for this view only, advances on committed changes, and reveals eligible search hits',async()=>{
  const focus=vi.fn(),edit=vi.fn(),verdict=vi.fn(()=>false),flag=vi.fn();
  const reviewer=createCaseReviewer({focus,flag,verdict,edit,layout(){},
    inventory:()=>({examples,eligible:new Set(['a-one','b','c','d'])})});
  reviewer.open(1);
  const latest=()=>controls.messages.at(-1);
  const send=(type,data={})=>controls.receive({type,token:latest()?.token,...data});
  reviewer.update(build({}).slice(0,3),1);
  await send('ready');
  expect(reviewer.id).toBe('a-one');
  const stale=latest().token;
  await send('verdict',{id:'b',value:'fail'});
  reviewer.update(build({}).slice(0,3),1);
  expect(reviewer.id).toBe('a-one');
  verdict.mockReturnValueOnce(true);
  await send('verdict',{id:'b',value:'pass'});
  reviewer.update(build({b:'pass'}).slice(0,3),1);
  expect(reviewer.id).toBe('c');
  reviewer.update(build({}).slice(0,3),1,'a-one');
  await send('verdict',{id:'a-one',value:'pass'});
  expect(reviewer.id).toBe('a-one');
  reviewer.update(build({'a-one':'pass'}).slice(0,3),1);
  expect(reviewer.id).toBe('b');
  await send('remove',{id:'b',token:stale});
  await send('add',{id:'d'});
  await send('search',{query:'vision',seq:2});
  expect(latest().items).toHaveLength(6);
  await send('add',{id:'f'});
  expect(edit).not.toHaveBeenCalled();
  await send('add',{id:'d'});
  expect(edit).toHaveBeenCalledWith('d',true);
  reviewer.update(build({d:'pass'}).slice(0,4),2,'d');
  expect(reviewer.id).toBe('d');
  expect(latest().view.review).toBe('All');
  expect(latest().view.outcome).toBe('All');
  await send('remove',{id:'d'});
  expect(edit).toHaveBeenLastCalledWith('d',false);
  await send('flag',{id:'b',flag:'forged'});
  expect(flag).not.toHaveBeenCalled();
  reviewer.dispose();
});
it.skipIf(!browserExecutable)('runs the real grid with keyboard search, safe policy labels, flags and verdict controls',async()=>{
  const html=caseReviewerHtml('test').replace('<script nonce="test">','<script nonce="test">window.sent=[];window.acquireVsCodeApi=()=>({postMessage:m=>sent.push(m)});</script><script nonce="test">');
  const browser=await browserFixture(html);
  try{
    const run=s=>browser.evaluate(s);
    const post=data=>run(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(data)}}))`);
    await browser.until(()=>run("window.sent?.[0]?.type==='ready'"));
    const rows=build({}).slice(0,3);
    rows[0].title='<b>malicious</b>';rows[0].flags=[{id:'check',description:'Review it'}];
    await post({type:'view',token:'a',view:{...filters,rows,total:3,focus:'a-one'}});
    expect(await run("document.querySelectorAll('#rows tr').length")).toBe(3);
    expect(await run("document.querySelectorAll('#rows b').length")).toBe(0);
    await run("document.querySelector('.flag').click()");
    expect(await run('sent.at(-1)')).toMatchObject({type:'flag',id:'a-one',flag:'check'});
    await run("const v=document.querySelector('select');v.value='pass';v.dispatchEvent(new Event('change'))");
    expect(await run('sent.at(-1)')).toMatchObject({type:'verdict',id:'a-one',value:'pass'});
    await run("const q=document.querySelector('#search');q.value='d';q.dispatchEvent(new Event('input'))");
    await browser.until(()=>run("sent.at(-1).type==='search'"));
    await post({type:'matches',token:'a',seq:await run('sent.at(-1).seq'),items:[{...examples[3],available:true}]});
    await run("q.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})); document.activeElement.click()");
    expect(await run('sent.at(-1)')).toMatchObject({type:'add',id:'d'});
  }finally{await browser.close();}
},30000);

it('preserves case and filters through an unavailable build and clears selection at zero matches',async()=>{
  const focus=vi.fn();
  const reviewer=createCaseReviewer({focus,layout(){}});
  reviewer.open(1);
  const latest=()=>controls.messages.at(-1);
  const send=(type,data={})=>controls.receive({type,token:latest()?.token,...data});
  reviewer.update(build({}),4,'d');
  await send('ready');
  await send('filter',{filter:'outcome',value:'Unmet'});
  reviewer.unavailable();
  expect(latest().view.rows).toHaveLength(0);
  const interrupted=latest().token;
  reviewer.update([],5);
  expect(latest().token).toBe(interrupted);
  expect(focus).toHaveBeenCalledTimes(1);
  reviewer.update(build({}),5,undefined,true);
  expect(reviewer.id).toBe('d');
  expect(latest().view.outcome).toBe('Unmet');
  expect(focus).toHaveBeenCalledTimes(2);
  expect(focus).toHaveBeenLastCalledWith('d');
  await send('filter',{filter:'review',value:'Reviewed'});
  expect(reviewer.id).toBeUndefined();
  expect(focus).toHaveBeenLastCalledWith(undefined);
  reviewer.dispose();
});
