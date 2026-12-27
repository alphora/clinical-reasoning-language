// REFACTOR:grounded: persist only selected IDs and explicit case ownership, never infer from shared paths.
import {it,expect,vi} from 'vitest';
import {caseExample,searchExamples,findExamples,reviewerRows,chooseFocus,linkCase,flagSelection,rememberFlagSelection,matchesFilters,revealFilters,planListReset} from './caseReviewer';
import {caseReviewerHtml} from './caseReviewerHtml';
import {browserExecutable,browserFixture} from '../test/browserHarness.mjs';
import {createCaseReviewer} from './caseReviewerPanel';
import {readFileSync} from 'node:fs';
import {interactiveQuestionnaireHtml} from './interactiveQuestionnaireHtml';
import {caseAnswerComparison} from './caseAnswerChanges';

const controls=vi.hoisted(()=>({messages:[],confirm:vi.fn()}));
vi.mock('vscode',()=>({window:{showWarningMessage:controls.confirm,createWebviewPanel(){
  return {webview:{onDidReceiveMessage(fn){controls.receive=fn;return {dispose(){}};},
    postMessage(m){controls.messages.push(m);}},onDidDispose(fn){this.dispose=fn;}};
}}}));
function sample(id,result='certify.Met'){
  return caseExample(id,{case:{name:'Activity '+id,description:'Blurry vision'},status:'pass',
    produced:result?[{recommendation:result}]:[],tree:[{evaluated:true,label:'Procedure type',children:[
      {evaluated:true,label:'Threshold reached'},{evaluated:false,label:'Unvisited'}]}]});
}
it('omits test-only files from DTR search while retaining existing selections and legacy examples',()=>{
  const scenarios=['tests/nested','tests-extra','tests','examples'].map((dir,i)=>({
    case:{caseId:String(i),name:'Example '+i,sourceFile:'src/cel/regression/'+dir+'/cases.cel'},
    status:'pass',produced:[],tree:[]
  }));
  const ids=(dtr,selected)=>searchExamples(scenarios,selected,dtr).map(e=>e.id);
  expect(ids(true,['2'])).toEqual(['1','2','3']);
  expect(ids(false,['2'])).toEqual(['0','1','2','3']);
});
const examples=[sample('a-one'),sample('b'),sample('c'),sample('d','not-certify.Unmet'),sample('e',''),sample('f','pended.Wait')];
const filters={outcome:'Met',review:'Open'};
const baseline=['a-one','b'];
const build=verdicts=>reviewerRows(examples,verdicts,[],baseline,false);
// REFACTOR:grounded: removing and re-adding a default cannot convert it to a personal addition.
it('classifies by the default list even after re-adding a case, and leaves fixed lists unlabeled',()=>{
  const order=[examples[2],examples[1],examples[0]];
  expect(reviewerRows(order,{},[],baseline,false).map(r=>r.origin)).toEqual(['added','default','default']);
  const fixed=reviewerRows(order,{},[],undefined,false);
  expect(fixed.every(r=>r.origin===undefined && r.removeReason?.includes('fixed'))).toBe(true);
});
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
  const rows=reviewerRows(examples,{},[flag,one,two],baseline,false);
  expect(rows[2].origin).toBe('added');
  expect(rows[0].flags).toEqual([]);
  expect(rows[2].flags.map(f=>f.id)).toEqual(['one','two']);
  expect(rows[2].removeReason).toMatch(/flags/);
  expect(rows[2].flags[0].description).toContain('Which activity?');
  expect(reviewerRows(examples.slice(0,1),{},[],baseline,false)[0].removeReason).toMatch(/last/);
  expect(reviewerRows(examples,{},[],baseline,true)[1].removeReason).toMatch(/flag/);
});
it('uses the policy open states for row flags, including fixed and approved',()=>{
  const flags=['open','fixed','approved','resolved'].map((status,i)=>({id:String(i),status,fields:{'mv-case-id':'b'},gist:'Check'}));
  const row=reviewerRows(examples,{},flags,baseline,false).find(r=>r.id==='b');
  expect(row.flags.map(f=>f.resolved)).toEqual([false,false,true,true]);
  expect(row.removeReason).toMatch(/flag/);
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
  expect(latest().view.counts).toEqual({Open:3,Reviewed:0,All:3});
  await send('focus',{id:'c',token:stale});
  await send('focus',{id:'a-one',token:stale});
  expect(focus.mock.calls.slice(-2)).toEqual([['c'],['a-one']]);
  await send('verdict',{id:'b',value:'fail'});
  reviewer.update(build({}).slice(0,3),1);
  expect(reviewer.id).toBe('a-one');
  verdict.mockReturnValueOnce(true);
  await send('verdict',{id:'b',value:'pass'});
  reviewer.update(build({b:'pass'}).slice(0,3),1);
  expect(reviewer.id).toBe('c');
  expect(latest().view.counts).toEqual({Open:2,Reviewed:1,All:3});
  await send('focus',{id:'a-one',token:stale});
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
// REFACTOR:grounded: the host decides membership, including for same-title rows.
it('reveals only the linked flag case, retaining same-case answers and filters on close',async()=>{
  const focus=vi.fn(), reviewer=createCaseReviewer({focus,layout(){}});
  reviewer.open(1);
  const rows=build({d:'pass'});
  rows.find(r=>r.id==='d').flags=[{id:'check',description:'Check the dose'}];
  reviewer.update(rows,1);
  await controls.receive({type:'ready'});
  const latest=()=>controls.messages.at(-1);
  expect(latest().view.rows.some(r=>r.id==='d')).toBe(false);
  focus.mockClear();
  reviewer.showFlag('check',true);
  expect(latest()).toMatchObject({reveal:true,view:{focus:'d',openFlag:'check',review:'All',outcome:'All'}});
  expect(focus).toHaveBeenCalledWith('d',undefined,true);
  reviewer.adHocCase('d');
  reviewer.showFlag('check',true);
  expect(latest()).toMatchObject({reveal:true,adHoc:true,view:{focus:'d'}});
  reviewer.showFlag('unlinked',true);
  reviewer.showFlag();
  expect(latest().view.openFlag).toBeUndefined();
  expect(latest()).toMatchObject({reveal:false,adHoc:true,view:{focus:'d',review:'All',outcome:'All'}});
  expect(focus).toHaveBeenCalledTimes(1);
});
it('reveals filtered terminal matches including a repeated choice without editing the review list',async()=>{
  const focus=vi.fn(),edit=vi.fn(),reviewer=createCaseReviewer({focus,edit,layout(){}});
  reviewer.open(1);
  reviewer.update(build({b:'pass'}).slice(0,3),1);
  await controls.receive({type:'ready'});
  const latest=()=>controls.messages.at(-1);
  expect(latest().view.rows.some(row=>row.id==='b')).toBe(false);
  expect(reviewer.cases.map(row=>row.id)).toContain('b');
  reviewer.focusTerminal('b','result');
  expect(latest()).toMatchObject({reveal:true,view:{focus:'b',review:'All',outcome:'Met'}});
  expect(focus).toHaveBeenLastCalledWith('b','result');
  const token=latest().token;
  reviewer.focusTerminal('b','result');
  expect(latest().token).not.toBe(token);
  reviewer.focusTerminal('not-on-list','result');
  expect(reviewer.id).toBe('b');expect(edit).not.toHaveBeenCalled();
  reviewer.dispose();
});
it('confirms only removable defaults, cancels safely, and ignores stale or overlapping actions',async()=>{
  const edit=vi.fn();
  controls.confirm.mockReset();
  const reviewer=createCaseReviewer({focus(){},edit,layout(){}});
  reviewer.open(1);
  const rows=build({}).slice(0,3);
  rows[1].title=rows[0].title;
  reviewer.update(rows,1);
  await controls.receive({type:'ready'});
  const remove=id=>controls.receive({type:'remove',id,token:controls.messages.at(-1).token,origin:'added'});
  await remove('b');
  expect(controls.confirm).toHaveBeenCalledWith(expect.stringContaining('default case'),
    {modal:true,detail:expect.stringContaining(rows[0].title+' (b)')},'Remove');
  expect(edit).not.toHaveBeenCalled();
  controls.confirm.mockResolvedValueOnce('Remove');
  await remove('b');
  expect(edit).toHaveBeenCalledWith('b',false);
  await remove('c');
  expect(controls.confirm).toHaveBeenCalledTimes(2);
  expect(edit).toHaveBeenLastCalledWith('c',false);
  edit.mockClear();
  let complete;
  const pending=()=>controls.confirm.mockImplementationOnce(()=>new Promise(resolve=>{complete=resolve;}));
  pending();
  const first=remove('a-one');
  await remove('b');await remove('c');
  expect(controls.confirm).toHaveBeenCalledTimes(3);
  reviewer.update(rows,2);
  complete('Remove');await first;
  reviewer.update(reviewerRows(examples,{},[{id:'flag',fields:{'mv-case-id':'b'},gist:'Check'}],baseline,false),3);
  await remove('b');
  expect(controls.confirm).toHaveBeenCalledTimes(3);
  pending();
  const last=remove('a-one');
  reviewer.dispose();reviewer.open(1);
  complete('Remove');await last;
  expect(edit).not.toHaveBeenCalled();
  reviewer.dispose();
});

const linked=id=>({id:'flag-'+id,fields:{'mv-case-id':id},status:'resolved',gist:'Check'});
it('restores the policy order, retaining each flagged addition once in selection order',()=>{
  const lists={default:baseline,selected:['d','b','e','c']};
  const flags=[linked('c'),linked('b'),linked('d'),linked('d')];
  const result=planListReset(lists,flags,false);
  expect(result.caseIds).toEqual(['a-one','b','d','c']);
  expect(result.detail).toContain('1 case will return');
  expect(result.detail).toContain('1 case will be removed');
  expect(result.detail).toContain('2 cases will stay');
  expect(lists.selected).toEqual(['d','b','e','c']);
  expect(planListReset({...lists,selected:result.caseIds},flags,false).disabled).toContain('flags');
  expect(planListReset({...lists,selected:baseline},[],false).disabled).toContain('default');
  expect(planListReset({...lists,selected:['b','a-one']},[],false)).toEqual({
    caseIds:baseline,detail:expect.stringContaining('default order')});
  expect(planListReset(lists,[],true).disabled).toContain('flag');
  expect(planListReset(undefined,[],false)).toBeUndefined();
});
it('resets across empty filters, ignores webview IDs and invalidates approval if hidden links swap',async()=>{
  controls.confirm.mockReset();
  const resetList=vi.fn();
  const eligible=new Set(['a-one']);
  const reviewer=createCaseReviewer({focus(){},resetList,layout(){},inventory:()=>({eligible})});
  reviewer.open(1);
  const lists={default:baseline,selected:['b','c','d']};
  const update=(flags,incomplete=false)=>reviewer.update(
    reviewerRows(examples.slice(1,4),{},flags,baseline,incomplete),5,undefined,true,
    planListReset(lists,flags,incomplete));
  const latest=()=>controls.messages.at(-1);
  const send=()=>controls.receive({type:'resetList',token:latest().token,caseIds:['forged']});
  update([linked('c')]);
  await controls.receive({type:'ready'});
  await controls.receive({type:'filter',filter:'review',value:'Reviewed',token:latest().token});
  expect(latest().view.rows).toEqual([]);
  expect(latest().view.resetList.enabled).toBe(true);
  eligible.clear();
  await send();
  expect(controls.confirm).not.toHaveBeenCalled();
  expect(resetList).not.toHaveBeenCalled();
  expect(latest().view.message).toContain('unavailable for review');
  eligible.add('a-one');
  await send();
  expect(resetList).not.toHaveBeenCalled();
  let complete;
  controls.confirm.mockImplementationOnce(()=>new Promise(resolve=>{complete=resolve;}));
  const first=send();
  await send();
  expect(controls.confirm).toHaveBeenCalledTimes(2);
  update([linked('d')]);
  complete('Reset list');await first;
  expect(resetList).not.toHaveBeenCalled();
  controls.confirm.mockResolvedValueOnce('Reset list');
  await send();
  expect(resetList).toHaveBeenCalledExactlyOnceWith(['a-one','b','d']);
  update([],true);
  expect(latest().view.resetList.enabled).toBe(false);
  await send();
  reviewer.unavailable();
  await send();
  expect(controls.confirm).toHaveBeenCalledTimes(3);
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
    const view={...filters,rows,total:3,focus:'a-one',counts:{Open:3,Reviewed:0,All:3}};
    await post({type:'view',token:'a',view});
    expect(await run("document.getElementById('reset-list').hidden")).toBe(true);
    await post({type:'view',token:'a',view:{...view,resetList:{enabled:false,title:'Already reset'}}});
    expect(await run("document.getElementById('reset-list').disabled")).toBe(true);
    await post({type:'view',token:'a',view:{...view,resetList:{enabled:true,title:'Restore defaults'}}});
    await run("document.getElementById('reset-list').click()");
    expect(await run('sent.at(-1)')).toEqual({type:'resetList',token:'a'});
    expect(await run("document.querySelectorAll('#rows tr').length")).toBe(3);
    expect(await run("document.querySelectorAll('#rows b').length")).toBe(0);
    expect(await run("[...document.querySelectorAll('.origin')].map(e=>[e.textContent,e.title,e.nextElementSibling.getAttribute('aria-description')])"))
      .toEqual([['◆','Default case','Default case'],['◆','Default case','Default case'],['+','Added case','Added case']]);
    expect(await run("getComputedStyle(document.querySelector('fieldset+fieldset')).borderInlineStartWidth")).toBe('1px');
    await browser.rpc('Emulation.setDeviceMetricsOverride',{width:434,height:240,deviceScaleFactor:1,mobile:false});
    expect(await run(`document.getElementById('find').offsetTop===document.getElementById('reset-list').offsetTop &&
      document.querySelector('fieldset').offsetTop===document.querySelector('fieldset+fieldset').offsetTop`)).toBe(true);
    await post({type:'mode',token:'a',adHoc:true});
    expect(await run(`getComputedStyle(document.querySelector('tr[aria-current] .name'),'::before').content`)).toContain('Ad hoc');
    await run("document.querySelector('tr[aria-current] .origin').click()");
    expect(await run('sent.at(-1)')).toMatchObject({type:'focus',id:'a-one'});
    await run("document.querySelector('.flag').click()");
    expect(await run('sent.at(-1)')).toMatchObject({type:'flag',id:'a-one',flag:'check'});
    await post({type:'mode',token:'a',adHoc:false});
    const selectedColor=await run("getComputedStyle(document.querySelector('tr[aria-current]')).backgroundColor");
    rows[0].flags.push({id:'resolved',resolved:true,description:'Done'});
    await post({type:'view',token:'a',view:{...view,openFlag:'check'},reveal:true});
    const flagStyle=()=>run(`[...document.querySelectorAll('.flags button')].map(button=>{
      const circle=getComputedStyle(button.querySelector('.flow-flag-control'));
      return [button.querySelector('.flow-flag-glyph').textContent,circle.fill,circle.filter.includes('drop-shadow')];
    })`);
    const highlighted=await flagStyle();
    expect(highlighted).toEqual([['⚑','rgb(230, 194, 0)',true],['⚑','rgb(63, 185, 80)',false]]);
    expect(await run("getComputedStyle(document.querySelector('tr[aria-current]')).backgroundColor")).toBe(selectedColor);
    const idle=highlighted.map(([glyph,fill])=>[glyph,fill,false]);
    // A row click updates focus in place. Tree navigation can redraw the entire grid.
    await post({type:'focus',token:'a',focus:'b'});
    expect(await flagStyle()).toEqual(idle);
    await post({type:'view',token:'a',view:{...view,openFlag:'check',focus:'b'}});
    expect(await flagStyle()).toEqual(idle);
    await post({type:'focus',token:'a',focus:view.focus});
    expect(await flagStyle()).toEqual(highlighted);
    await post({type:'view',token:'a',view});
    expect(await flagStyle()).toEqual(idle);
    await run("const v=document.querySelector('select');v.value='pass';v.dispatchEvent(new Event('change'))");
    expect(await run('sent.at(-1)')).toMatchObject({type:'verdict',id:'a-one',value:'pass'});
    await run("const q=document.querySelector('#search');q.value='d';q.dispatchEvent(new Event('input'))");
    await browser.until(()=>run("sent.at(-1).type==='search'"));
    await post({type:'matches',token:'a',seq:await run('sent.at(-1).seq'),items:[{...examples[3],available:true}]});
    await run("q.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})); document.activeElement.click()");
    expect(await run('sent.at(-1)')).toMatchObject({type:'add',id:'d'});
  }finally{await browser.close();}
},30000);

it.skipIf(!browserExecutable)('follows the four Bleph Met rows, then shows the reviewed branch with new questions',async()=>{
  const demo=new URL('../../../examples/bleph-medical-validation/',import.meta.url);
  const read=file=>JSON.parse(readFileSync(new URL(file,demo),'utf8'));
  const manifest=read('tests/results/questionnaire-manifest-regression.json');
  const ids=['upper-pseudo-mrd-met','upper-side-gaze-met','upper-other-activity-met',
    'ptosis-mrd-met','ptosis-driving-met','ptosis-other-activity-met','demo-ptosis-unguarded-met'];
  const rows=reviewerRows(ids.map(id=>sample(id)),Object.fromEntries(ids.slice(0,3).map(id=>[id,'pass'])),[],ids,false);
  const bridge='<script nonce="test">window.sent=[];window.acquireVsCodeApi=()=>({postMessage:m=>sent.push(m)});</script>';
  const grid=await browserFixture(caseReviewerHtml('test').replace('<script nonce="test">',bridge+'<script nonce="test">'));
  const comparison=caseAnswerComparison();
  const focus=vi.fn();
  const reviewer=createCaseReviewer({focus,layout(){}});
  const post=(browser,m)=>browser.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(m)}}))`);
  let form;
  try{
    form=await browserFixture(interactiveQuestionnaireHtml('test','file:',n=>new URL('../media/lforms/'+n,import.meta.url).href)
      .replace('<script nonce="test" src=',bridge+'<script nonce="test" src='));
    await form.rpc('Emulation.setDeviceMetricsOverride',{width:300,height:800,deviceScaleFactor:1,mobile:false});
    reviewer.open(1);reviewer.update(rows,1);
    await controls.receive({type:'ready'});
    await post(grid,controls.messages.at(-1));
    expect(await grid.evaluate("document.querySelector('[data-filter=review]').parentElement.textContent")).toContain('Reviewed (3)');
    let token=0;
    async function choose(id){
      const msg=await grid.evaluate(`document.querySelector('tr[data-case="${id}"] .name').click();sent.at(-1)`);
      await controls.receive(msg);
      await post(grid,controls.messages.at(-1));
      expect(await grid.evaluate("document.querySelector('tr[aria-current]').dataset.case")).toBe(id);
      expect(focus).toHaveBeenLastCalledWith(id);
      const row=manifest.cases.find(r=>r.caseId===reviewer.id);
      const resource=type=>read(row.artifacts.find(a=>a.resourceType===type).path);
      const questionnaire=resource('Questionnaire'),response=resource('QuestionnaireResponse');
      const questions=questionnaire.item.map(({linkId})=>({linkId}));
      const evaluationId=String(++token),caseChanges=comparison.prepare(id,evaluationId,{questionnaire,response});
      await post(form,{type:'initial',token,loadingCase:true,states:[{id:'one',label:'One'}]});
      await post(form,{type:'result',token,evaluationId,caseChanges,questionnaire,response,terminal:true,
        savedForm:true,savedResult:'Met',activities:[],review:{questions,outcomes:[{label:'To do'}]}});
      await form.until(()=>form.evaluate(`sent.some(m=>m.type==='savedCaseReady'&&m.evaluationId==='${evaluationId}')`),'case ready');
      comparison.mounted(evaluationId);
      expect(await form.evaluate("document.getElementById('continue').disabled")).toBe(true);
      return form.evaluate(`(()=>{const q=document.getElementById('2/1');return {answer:q.value,fits:q.scrollWidth<=q.clientWidth+1,
        changes:[...document.querySelectorAll('.crl-case-change')].map(n=>[n.closest('lhc-item').id,n.firstChild.data,n.title])}})()`);
    }
    const first=await choose(ids[3]);
    expect(first).toEqual({answer:'Visual interference affecting reading',fits:true,changes:[]});
    const second=await choose(ids[4]);
    expect(second).toEqual({answer:'Visual interference affecting driving',fits:true,
      changes:[['item-2/1','Changed','Previous answer: '+first.answer]]});
    const third=await choose(ids[5]);
    expect(third.answer).toMatch(/^Another daily activity/);
    expect(third.changes).toEqual([['item-2/1','Changed','Previous answer: '+second.answer]]);
    const last=await choose(ids[6]);
    expect(last.answer).toMatch(/Uncertain/);
    expect(last.changes).toEqual([['item-2/1','Changed','Previous answer: '+third.answer]]);
    await controls.receive(await grid.evaluate("document.querySelectorAll('[data-filter=review]')[2].click();sent.at(-1)"));
    await post(grid,controls.messages.at(-1));
    expect(await grid.evaluate("document.querySelectorAll('#rows tr').length")).toBe(7);
    const upper=await choose(ids[0]);
    expect(upper.changes.filter(change=>change[1]==='New').map(change=>change[0])).toEqual(['item-5/1','item-6/1']);
    await form.evaluate("document.querySelector('.crl-case-change').focus()");
    expect(await form.evaluate("document.querySelector('.crl-case-change>span').innerText")).toContain('Previous answer');
    await form.evaluate("[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='Yes').click()");
    await form.until(()=>form.evaluate("!document.getElementById('continue').disabled && document.querySelector('.crl-case-change')?.firstChild.data==='Ad hoc · Case Answer'"),'edit unlock');
    expect(await form.evaluate("[...document.querySelectorAll('.crl-case-change')].map(n=>[n.closest('lhc-item').id,n.title])")).toEqual([['item-1/1','Case answer: No']]);
    expect(await form.evaluate("!document.getElementById('ad-hoc').hidden && document.querySelector('.recommended')?.id==='continue'")).toBe(true);
    const gridToken=controls.messages.at(-1).token;
    reviewer.adHocCase(ids[0]);
    expect(controls.messages.at(-1)).toMatchObject({type:'mode',token:gridToken,adHoc:true});
    await post(grid,controls.messages.at(-1));
    expect(await grid.evaluate("getComputedStyle(document.querySelector('tr[aria-current]')).backgroundColor")).toBe('rgb(255, 227, 147)');
    await post(grid,{type:'mode',token:'obsolete',adHoc:false});
    expect(await grid.evaluate("document.querySelector('#rows').hasAttribute('data-ad-hoc')")).toBe(true);
    // A later LForms clone must keep one live comparison and one set of actions.
    await form.evaluate(`const heading=document.querySelector('.crl-case-change').closest('lhc-item-question');
      const copy=heading.cloneNode(true),orphan=copy.querySelector('.crl-case-change');heading.replaceWith(copy)`);
    await form.until(()=>form.evaluate("!orphan.isConnected && !!copy.querySelector('.crl-question-review-tools')"),'controls reattached');
    expect(await form.evaluate("copy.querySelectorAll('.crl-case-change').length")).toBe(1);
    expect(await form.evaluate("copy.querySelectorAll('.crl-question-review-tools').length")).toBe(1);
    await post(form,{type:'referenceInvalid',token});
    expect(await form.evaluate("!!copy.querySelector('.crl-case-change')")).toBe(false);
    await choose(ids[4]);
    expect(await grid.evaluate("document.querySelector('#rows').hasAttribute('data-ad-hoc')")).toBe(false);
    expect(await form.evaluate("document.getElementById('ad-hoc').hidden && !document.querySelector('.recommended')")).toBe(true);
    // Both procedures reuse slots 5 and 6. Only the original questions can show saved answers.
    const pair=(id,type)=>read(manifest.cases.find(c=>c.caseId===id).artifacts.find(a=>a.resourceType===type).path);
    const original=pair(ids[4],'QuestionnaireResponse');
    async function continueWith(id){
      const questionnaire=pair(id,'Questionnaire'),response=pair(id,'QuestionnaireResponse');
      response.item=[...original.item.slice(0,3),response.item[3]];
      await post(form,{type:'result',token,evaluationId:'live-'+id,adHoc:true,questionnaire,response,activities:[],
        review:{questions:questionnaire.item.map(({linkId})=>({linkId})),outcomes:[]}});
      await form.until(()=>form.evaluate("!document.querySelector('main').inert"),'manual route');
      return form.evaluate("[...document.querySelectorAll('.crl-case-change')].map(n=>[n.closest('lhc-item').id,n.firstChild.data,n.title])");
    }
    const other=await continueWith(ids[0]);
    expect(other.map(m=>m.slice(0,2))).toEqual([['item-4/1','Ad hoc · Case Answer'],['item-5/1','Not in case'],['item-6/1','Not in case']]);
    expect(other[0][2]).toContain('Blepharoptosis repair');
    expect(await continueWith(ids[4])).toEqual([['item-5/1','Case Answer','Case answer: Yes'],['item-6/1','Case Answer','Case answer: Yes']]);
    expect(await form.evaluate("const marker=document.querySelector('.crl-case-change');marker.focus();marker.innerText")).toContain('Case answer: Yes');
    expect(await form.evaluate("[marker.getAttribute('role'),marker.getAttribute('aria-description'),marker.lastChild.getAttribute('aria-hidden')]"))
      .toEqual(['note','Case answer: Yes','true']);
  }finally{reviewer.dispose();await form?.close();await grid.close();}
},90000);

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
