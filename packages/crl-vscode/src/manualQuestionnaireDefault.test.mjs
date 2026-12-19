// REFACTOR:grounded: the shipped native form preserves local edits until an explicit successful Default.
import {it,expect} from 'vitest';
import {interactiveQuestionnaireHtml} from './interactiveQuestionnaireHtml';
import {browserExecutable,browserFixture} from '../test/browserHarness.mjs';
it.skipIf(!browserExecutable)('real LForms shows only actual members, preserves the focused label, and handles nested or repeated groups',async()=>{
 const html=interactiveQuestionnaireHtml('test','file:',name=>new URL('../media/lforms/'+name,import.meta.url).href)
  .replace('<script nonce="test" src=',`<script nonce="test">window.sent=[];window.acquireVsCodeApi=()=>({postMessage:m=>sent.push(m)});</script><script nonce="test" src=`);
 const b=await browserFixture(html);
 try {
  await b.rpc('Emulation.setDeviceMetricsOverride',{width:300,height:900,deviceScaleFactor:1,mobile:false});
  const send=m=>b.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify({token:1,evaluationId:'case',...m})}}))`);
  const item=Array.from({length:5},(_,i)=>({linkId:String(i+1),type:'boolean',text:'Question '+(i+1)}));
  const q={resourceType:'Questionnaire',url:'urn:criteria',status:'active',item};
  const response={resourceType:'QuestionnaireResponse',questionnaire:q.url,subject:{reference:'Patient/p'},item:item.map(({linkId})=>({linkId,answer:[{valueBoolean:true}]}))};
  const step=(id,operator='ALL OF')=>({id,operator,criterion:'Check'});
  const group={path:[step('shared')],routeOnly:true,result:'true'};
  const questions=item.map(({linkId},i)=>({linkId,groups:i%2?[]:[group]}));
  const review={questions,outcomes:[{label:'To do'}]};
  await send({type:'initial',states:[{id:'one',label:'One'}],defaults:{label:'Example'},loadingCase:true});
  await send({type:'result',savedForm:true,savedResult:'Met',terminal:true,questionnaire:q,response,review,activities:[],caseChanges:[{linkId:'3',previous:'No'}]});
  await b.until(()=>b.evaluate("sent.some(m=>m.type==='savedCaseReady')"),'saved form');
  const labels=()=>b.evaluate("[...document.querySelectorAll('.crl-criterion-group')].map(n=>n.textContent)");
  const lit=()=>b.evaluate("[...document.querySelectorAll('lhc-item-question')].map(n=>!!n.querySelector('.crl-criterion-segment[data-group-highlight]'))");
  const questionStyle=()=>b.evaluate("[...document.querySelectorAll('lhc-item-question')].map(n=>{const s=getComputedStyle(n);return [s.backgroundColor,s.boxShadow,s.border,s.outline]})");
  const original=await questionStyle();
  expect(await labels()).toEqual(['ALL OF','ALL OF','ALL OF']);
  expect(await b.evaluate("document.querySelectorAll('.crl-criterion-segment.start.end.branch').length")).toBe(3);
  await b.evaluate("window.group=document.querySelectorAll('.crl-criterion-group')[1];group.focus()");
  async function space(){
   for (const type of ['keyDown','keyUp'])await b.rpc('Input.dispatchKeyEvent',{type,key:' ',code:'Space',windowsVirtualKeyCode:32});
  }
  await space();
  expect(await b.evaluate("sent.some(m=>m.type==='toggleLogicGroup')")).toBe(false);
  await send({type:'review',review});
  expect(await lit()).toEqual([true,false,true,false,true]);
  const guard={path:[step('uncertainty','ANY OF')],routeOnly:true,result:'false'};
  const disclosed=questions.map((q,i)=>i===0?{...q,groups:[group,guard]}:q);
  await send({type:'review',review:{...review,questions:disclosed}});
  expect(await labels()).toContain('ANY OF');
  await send({type:'review',review});
  expect(await labels()).not.toContain('ANY OF');
  expect(await lit()).toEqual([true,false,true,false,true]);
  expect(await questionStyle()).toEqual(original);
  expect(await b.evaluate("document.querySelectorAll('.crl-criterion-group[data-group-highlight=true]').length")).toBe(3);
  expect(await b.evaluate("getComputedStyle(group.closest('.crl-criterion-segment'),'::before').borderLeftColor")).toBe('rgb(0, 139, 72)');
  expect(await b.evaluate("document.activeElement===group && group.getAttribute('aria-pressed')==='true' && !!group.closest('lhc-item-question').querySelector('.crl-case-change')")).toBe(true);
  await space();
  expect((await lit()).some(Boolean)).toBe(false);
  const path=Array.from({length:5},(_,i)=>step('nested'+i,i%2?'ANY OF':'ALL OF'));
  questions.forEach((q,i)=>q.groups=[{path:path.slice(0,i+1),routeOnly:false,result:'false'}]);
  await send({type:'review',review});
  expect(await labels()).toEqual(['ALL OF','ANY OF','ALL OF','ANY OF','ALL OF']);
  expect(await b.evaluate("[...document.querySelectorAll('.crl-criterion-group')].every(t=>t.getBoundingClientRect().right<t.closest('lhc-item-question').querySelector('.crl-question-review-tools').getBoundingClientRect().left)")).toBe(true);
  await b.evaluate("document.querySelectorAll('.crl-criterion-group')[2].click()");
  // The parent rail ends at the next nested label. The fifth row only
  // has its own and its direct parent's branches, which stay untouched.
  expect(await lit()).toEqual([false,false,true,true,false]);
  expect(await b.evaluate("document.querySelectorAll('.crl-criterion-segment[data-group-highlight=false]').length")).toBe(2);
  expect(await b.evaluate("document.querySelectorAll('[data-group-highlight]:not([data-group-key=nested2])').length")).toBe(0);
  expect(await b.evaluate("getComputedStyle(document.querySelector('.crl-criterion-group[data-group-highlight]')).borderTopColor")).toBe('rgb(197, 49, 53)');
  await b.evaluate("document.querySelectorAll('.crl-criterion-group')[0].click();document.querySelectorAll('.crl-criterion-group')[0].click()");
  expect((await lit()).some(Boolean)).toBe(false);
  // REFACTOR:grounded: a shared selector in 34 alternatives cannot stand in
  // for 34 branches. Keep the unrelated pair of questions and its highlight.
  const alternative=id=>({path:[step('alternatives','ANY OF'),step(id)],routeOnly:true});
  const selector=Array.from({length:34},(_,i)=>alternative('choice'+i));
  const pair={path:[step('pair')],routeOnly:true,result:'true'};
  const linked=questions.map(({linkId},i)=>({linkId,groups:i===1||i===2?[pair]:[]}));
  const show=questions=>send({type:'review',review:{...review,questions}});
  await show(linked);
  await b.evaluate("document.querySelector('[data-group-key=pair] button').click()");
  const expanded=linked.map(q=>({...q,groups:[...q.groups]}));
  expanded[0].groups=selector;
  expanded[1].groups.push(selector[0]);
  expanded[3].groups.push(selector[1]);
  const partial=[...expanded.slice(1),{linkId:'not-mounted',groups:selector}];
  for(const controls of [expanded,[...expanded].reverse(),partial]){
   await show(controls);
   expect(await labels()).toEqual(['ALL OF']);
   expect(await lit()).toEqual([false,true,true,false,false]);
   expect(await b.evaluate("[...document.querySelectorAll('.crl-criterion-segment')].map(n=>n.classList.contains('end'))"))
    .toEqual([false,true]);
   expect(await b.evaluate("document.querySelectorAll('[data-group-key=alternatives]').length")).toBe(0);
   expect(await b.evaluate("document.querySelectorAll('.crl-criterion-path').length")).toBe(2);
  }
  await show(expanded);
  const focusHelp=()=>b.evaluate("document.querySelector('[data-question-review=focus]').getAttribute('aria-description')");
  expect(await focusHelp()).toBe('Some groups are shown only in the Decision Tree.');
  expect(await b.evaluate("document.querySelectorAll('[data-question-review=flag]').length")).toBe(5);
  await show(linked);
  expect(await focusHelp()).toBeNull();
  expect(await lit()).toEqual([false,true,true,false,false]);

  // Same label, different operator identity. Rebuild handlers in a grid too.
  const chain=id=>[{path:[step('root'),step(id)],routeOnly:true}];
  await b.evaluate("document.querySelector('lhc-item').parentElement.style.display='grid'");
  questions.forEach((q,i)=>q.groups=i?[]:chain('first'));
  await send({type:'review',review});expect(await labels()).toHaveLength(2);
  questions[0].groups=chain('second');
  await send({type:'review',review});
  await b.evaluate("document.querySelectorAll('.crl-criterion-group')[1].click()");
  expect(await b.evaluate("document.querySelector('[aria-pressed=true]').dataset.groupKey")).toBe('second');
  expect(await b.evaluate("document.querySelector('[aria-pressed=true]').dataset.groupHighlight")).toBe('neutral');
  questions[0].groups.push({path:[step('root')],routeOnly:true});
  await send({type:'review',review});
  expect(await labels()).toEqual([]);
  questions[0].groups=chain('second');
  await send({type:'review',review});
  expect(await labels()).toHaveLength(2);
  expect(await b.evaluate("document.querySelectorAll('.crl-criterion-group[aria-pressed=true]').length")).toBe(0);
  questions[4].groups=[{path:[step('structural','ANY OF')],routeOnly:false,result:'true'}];
  await send({type:'review',review});
  await b.evaluate("document.querySelector('[data-group-key=structural]').click()");
  expect(await b.evaluate("document.querySelector('[data-group-key=structural]').dataset.groupHighlight")).toBe('true');
  expect(await b.evaluate("sent.some(m=>m.type==='answersChanged')")).toBe(false);
  await b.evaluate("[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='No').click()");
  await b.until(()=>b.evaluate("sent.some(m=>m.type==='answersChanged')"),'edit');
  expect(await labels()).toEqual(['ANY OF']);
  await b.evaluate("document.querySelector('[data-group-key=structural]').click()");
  await send({type:'review',review});
  expect(await b.evaluate("document.querySelector('[data-group-key=structural]').dataset.groupHighlight")).toBe('neutral');
  expect(await labels()).toEqual(['ANY OF']);
 }finally{await b.close();}
},30000);
it.skipIf(!browserExecutable)('real LForms Default is manual; availability and failures retain form/answers; success replaces it',async()=>{
 const nonce='test',html=interactiveQuestionnaireHtml(nonce,'file:',name=>new URL('../media/lforms/'+name,import.meta.url).href)
  .replace('<script nonce="test" src=',`<script nonce="test">window.sent=[];window.acquireVsCodeApi=()=>({postMessage:m=>sent.push(m)});</script><script nonce="test" src=`);
 const browser=await browserFixture(html);
 try{
  await browser.rpc("Emulation.setDeviceMetricsOverride",{width:300,height:380,deviceScaleFactor:1,mobile:false});
  const send=m=>browser.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify(m)}}))`);
  const q={resourceType:'Questionnaire',url:'urn:manual-default',status:'active',item:[{linkId:'one',type:'boolean',text:'Question one'}]};
  const response={resourceType:'QuestionnaireResponse',questionnaire:q.url,subject:{reference:'Patient/p'},item:[{linkId:'one',answer:[{valueBoolean:true}]}]};
  await send({type:'initial',token:1,states:[],defaults:{label:'First row'},initialStateError:'request-1/request-bundle.json: invalid bundle'});
  expect(await browser.evaluate(`document.querySelector('h1').textContent`)).toBe('FHIR Questionnaire');
  expect(await browser.evaluate(`!document.getElementById('more').open &&
    document.querySelector('#more #codeset')!==null && !!document.querySelector('#form-actions #default + #reset + #start')`)).toBe(true);
  expect(await browser.evaluate(`document.getElementById('default').getBoundingClientRect().height>=24`)).toBe(true);
  expect(await browser.evaluate(`document.getElementById('default').disabled`)).toBe(false);
  expect(await browser.evaluate(`document.getElementById('start').getBoundingClientRect().height>=24 && getComputedStyle(document.getElementById('cancel')).display==='none'`)).toBe(true);
  expect(await browser.evaluate(`document.getElementById('status').textContent`)).toContain('request-1/request-bundle.json: invalid bundle');
  expect(await browser.evaluate(`document.getElementById('status').textContent`)).not.toContain('More');
  await browser.evaluate(`document.getElementById('default').click()`);expect(await browser.evaluate(`sent.at(-1).type`)).toBe('default');
  await send({type:'result',token:1,evaluationId:'first',states:[{id:'row-default:first',label:'Empty assessment — First row'}],selectedId:'row-default:first',defaulted:true,defaultLabel:'First row',questionnaire:q,response,subject:'Patient/p',activities:['Met'],review:{questions:[{linkId:'one'}],outcomes:[]}});
  await browser.until(()=>browser.evaluate(`document.querySelectorAll('[data-question-review]').length===3 && !document.getElementById('continue').disabled`),'native form');
  expect(await browser.evaluate(`document.querySelector('#more #assessment').textContent`)).toBe('First row');
  expect(await browser.evaluate(`document.getElementById('status').textContent`)).toBe('');
  await browser.evaluate(`window.original=document.querySelector('wc-lhc-form');const radio=[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='No');radio.click();`);
  await browser.until(()=>browser.evaluate(`LForms.Util.getFormFHIRData('QuestionnaireResponse','R4',document.getElementById('form')).item[0].answer[0].valueBoolean===false`),'edited answer');
  expect(await browser.evaluate(`(()=>{
    const actions=document.getElementById('form-actions'),reset=document.getElementById('reset'),start=document.getElementById('start');
    return actions.previousElementSibling===document.getElementById('form') && actions.querySelector('#continue').textContent==='Continue' &&
      reset.previousElementSibling.id==='default' && reset.nextElementSibling===start && actions.scrollWidth<=actions.clientWidth &&
      Math.abs(actions.querySelector('#continue').offsetTop-reset.offsetTop)<1 &&
      start.getBoundingClientRect().right<=innerWidth && Math.abs(reset.getBoundingClientRect().top-start.getBoundingClientRect().top)<1;
  })()`)).toBe(true);
  await send({type:'defaults',token:1,label:'Second row'});
  expect(await browser.evaluate(`document.getElementById('assessment').textContent`)).toBe('First row');
  expect(await browser.evaluate(`original===document.querySelector('wc-lhc-form')`)).toBe(true);
  await browser.evaluate(`document.getElementById('default').click()`);await send({type:'error',token:1,message:'Failed candidate'});
  expect(await browser.evaluate(`!!document.querySelector('#form-feedback #status') && !document.getElementById('more').open`)).toBe(true);
  expect(await browser.evaluate(`original===document.querySelector('wc-lhc-form') && LForms.Util.getFormFHIRData('QuestionnaireResponse','R4',document.getElementById('form')).item[0].answer[0].valueBoolean===false`)).toBe(true);
  expect(await browser.evaluate(`document.getElementById('continue').disabled`)).toBe(false);
  await browser.evaluate(`document.getElementById('form').style.minHeight="1000px";
    document.getElementById('results').style.minHeight="700px";document.getElementById('jump-bottom').click()`);
  expect(await browser.evaluate(`scrollY>500 && document.activeElement.id==='jump-top' &&
    document.getElementById('jump-bottom').getBoundingClientRect().bottom<0 &&
    document.activeElement.getBoundingClientRect().bottom<=innerHeight &&
    document.activeElement.getBoundingClientRect().top>0 && document.activeElement.closest('footer').previousElementSibling.id==='results'`)).toBe(true);
  await browser.evaluate(`document.getElementById('jump-top').click()`);
  expect(await browser.evaluate(`scrollY===0 && document.activeElement.id==='jump-bottom' && original===document.querySelector('wc-lhc-form')`)).toBe(true);
  await browser.evaluate(`document.getElementById('continue').scrollIntoView();document.getElementById('continue').click()`);
  expect(await browser.evaluate(`sent.at(-1).type`)).toBe("continue");
  expect(await browser.evaluate(`(()=>{const b=document.getElementById('cancel').getBoundingClientRect();return b.top>=0&&b.height>=24&&b.bottom<=innerHeight;})()`)).toBe(true);
  await send({type:'caseAvailability',token:1,available:false});
  await browser.evaluate(`document.getElementById('cancel').focus();document.getElementById('cancel').click()`);
  expect(await browser.evaluate(`sent.at(-1).type`)).toBe("cancel");
  const late={type:'result',token:1,evaluationId:'late',questionnaire:q,response,subject:'Patient/p',activities:['Unmet']};
  await send(late);
  await send({type:'cancelled',token:2,message:'Cancelled'});
  await send(late);
  expect(await browser.evaluate(`document.querySelector('main').inert`)).toBe(true);
  await send({type:'caseAvailability',token:2,available:true});
  expect(await browser.evaluate(`document.activeElement.id==='continue' && getComputedStyle(document.getElementById('cancel')).display==='none' &&
    original===document.querySelector('wc-lhc-form') && LForms.Util.getFormFHIRData('QuestionnaireResponse','R4',document.getElementById('form')).item[0].answer[0].valueBoolean===false`)).toBe(true);
  await browser.evaluate(`document.getElementById('form').style.minHeight='';document.getElementById('default').click()`);await send({type:'result',token:2,evaluationId:'second',defaulted:true,defaultLabel:'Second row',questionnaire:q,response,subject:'Patient/p',activities:['Met']});
  await browser.until(()=>browser.evaluate(`original!==document.querySelector('wc-lhc-form') && !document.getElementById('continue').disabled`),'replacement form');
  expect(await browser.evaluate(`document.getElementById('assessment').textContent`)).toBe('Second row');
  await browser.evaluate(`document.getElementById('reset').focus();document.getElementById('reset').click()`);
  expect(await browser.evaluate(`sent.at(-1).type`)).toBe('reset');
  await send({type:'reset',token:3,id:'row-default:first',subject:'Patient/p',label:'Empty assessment — First row',emptyAssessment:true});
  expect(await browser.evaluate(`document.getElementById('assessment').textContent`)).toBe('Empty assessment — First row');
  expect(await browser.evaluate(`document.getElementById('status').textContent`)).toContain('Ready for an empty assessment.');
  expect(await browser.evaluate(`document.getElementById('status').textContent`)).toContain('Default to load');
  expect(await browser.evaluate(`!document.querySelector('wc-lhc-form')&&!document.getElementById('start').disabled`)).toBe(true);
  await browser.evaluate(`document.getElementById('default').click();
    document.getElementById('cancel').focus();document.getElementById('cancel').click()`);
  await send({type:'cancelled',token:4,message:'Cancelled'});
  expect(await browser.evaluate(`document.activeElement.id==='default' && !document.getElementById('more').open`)).toBe(true);
  await browser.evaluate(`document.getElementById('start').click()`);
  expect(await browser.evaluate(`sent.at(-1).type`)).toBe('start');
  await send({type:'definitionStale',token:5,message:'Policy definitions changed.'});
  expect(await browser.evaluate(`!document.getElementById('restart').hidden &&
    document.querySelector('#form-feedback #restart').parentElement===document.getElementById('status').parentElement`)).toBe(true);
  await browser.evaluate(`document.getElementById('restart').click()`);
  expect(await browser.evaluate(`document.querySelector('main').inert`)).toBe(true);
  await send({type:'restartError',token:5,message:'Invalid definitions'});
  expect(await browser.evaluate(`!document.querySelector('main').inert && document.body.innerText.includes('Invalid definitions')`)).toBe(true);
 }finally{await browser.close();}
},45000);

it.skipIf(!browserExecutable)('ad hoc differences use the selected answers through edits, Continue and Reset',async()=>{
 const html=interactiveQuestionnaireHtml('test','file:',name=>new URL('../media/lforms/'+name,import.meta.url).href)
   .replace('<script nonce="test" src=',`<script nonce="test">window.sent=[];window.acquireVsCodeApi=()=>({postMessage:m=>sent.push(m)});</script><script nonce="test" src=`);
 const b=await browserFixture(html);
 let token=1;
 const send=msg=>b.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify({token,...msg})}}))`);
 const form={type:'result',evaluationId:'s',questionnaire:{resourceType:'Questionnaire',url:'urn:example',status:'active',
   item:[{linkId:'q',type:'boolean',text:'First item',definition:'urn:concept'}]},subject:'Patient/p',activities:[],
   review:{questions:[{linkId:'q'}],outcomes:[{label:'To do'}]}};
 const response=value=>({resourceType:'QuestionnaireResponse',questionnaire:'urn:example',item:[{linkId:'q',answer:[{valueBoolean:value}]}]});
 const state=()=>b.evaluate(`({
   manual:!document.getElementById('ad-hoc').hidden,
   marks:[...document.querySelectorAll('.crl-case-change')].map(el=>[el.firstChild.data,el.title]),
   glow:[...document.querySelectorAll('button.recommended')].map(el=>el.id)
 })`);
 const settled=()=>b.until(()=>b.evaluate("!document.querySelector('main').inert"),'finished rendering');
 const click=answer=>b.evaluate(`[...document.querySelectorAll('label')].find(el=>el.textContent.trim()==='${answer}').click()`);
 const changed={manual:true,marks:[['Ad hoc · Case Answer','Case answer: No']],glow:['continue']};
 const glow=id=>b.evaluate(`getComputedStyle(document.getElementById('${id}')).filter`);
 const gold='drop-shadow(rgb(255, 213, 79) 0px 0px 3px) drop-shadow(rgb(255, 213, 79) 0px 0px 6px)';
 try{
   await send({type:'initial',states:[{id:'case',label:'Case'}],defaults:{label:'Case'}});
   const saved={...form,defaulted:true,savedForm:true,savedResult:'Met',terminal:true,response:response(false)};
   await send(saved);await settled();
   expect(await state()).toEqual({manual:false,marks:[],glow:[]});
   await click('Yes');await b.until(async()=>!!(await state()).manual,'manual mode');
   expect(await state()).toEqual(changed);
   expect(await glow('continue')).toBe(gold);
   expect(await glow('reset')).toBe('none');
   await click('No');await b.until(async()=>!(await state()).marks.length,'answer restored');
   expect(await state()).toEqual({...changed,marks:[]});
   await click('Yes');await b.until(async()=>!!(await state()).marks.length,'new edit');
   await b.evaluate("document.getElementById('continue').click()");
   expect((await state()).glow).toEqual([]);
   await send({type:'savedCaseInvalid',evaluationId:'s'});
   await send({type:'error',message:'Retry evaluation'});
   expect(await state()).toEqual(changed);
   await b.evaluate("document.getElementById('continue').click()");
   await send({...form,evaluationId:'live',adHoc:true,terminal:true,response:response(true),activities:['Unmet']});await settled();
   expect(await state()).toEqual({...changed,glow:['reset']});
   expect(await glow('reset')).toBe(gold);
   expect(await glow('continue')).toBe('none');
   expect(await b.evaluate("document.getElementById('continue').disabled")).toBe(true);
   await b.evaluate("document.getElementById('reset').click()");
   ++token;await send({type:'reset',id:'case',keepReference:true});
   expect(await state()).toEqual({manual:false,marks:[],glow:[]});
   await b.evaluate("document.getElementById('start').click()");
   await send({...form,adHoc:true,response:response(true)});await settled();
   expect(await state()).toEqual(changed);
   await send({type:'referenceInvalid'});
   expect(await state()).toEqual({...changed,marks:[],glow:[]});
   await send(saved);await settled();
   expect(await state()).toEqual({manual:false,marks:[],glow:[]});
 }finally{await b.close();}
},45000);

it.skipIf(!browserExecutable)('case loading locks the full panel and leaves warnings and results in the footer',async()=>{
 const html=interactiveQuestionnaireHtml('test','file:',name=>new URL('../media/lforms/'+name,import.meta.url).href)
   .replace('<script nonce="test" src=',`<script nonce="test">window.sent=[];window.acquireVsCodeApi=()=>({postMessage:m=>sent.push(m)});</script><script nonce="test" src=`);
 const browser=await browserFixture(html);
 const view=width=>browser.rpc('Emulation.setDeviceMetricsOverride',{width,height:570,deviceScaleFactor:1,mobile:false});
 const send=msg=>browser.evaluate(`window.dispatchEvent(new MessageEvent('message',{data:${JSON.stringify({token:1,...msg})}}))`);
 const pending=()=>browser.evaluate(`document.querySelector('main').inert &&
   document.querySelector('main').getAttribute('aria-busy')==='true' &&
   document.querySelector('[role=progressbar]').getBoundingClientRect().width>0 &&
   !document.body.innerText.match(/Waiting for|Loaded row|Loading |defaults loaded/i)`);
 const usable=()=>browser.evaluate(`!document.querySelector('main').inert && document.getElementById('loading').hidden`);
 const initial={type:'initial',loadingCase:true,states:[{id:'one',label:'One'}],defaults:{label:'Case A'},warnings:['First warning']};
 const form={type:'result',questionnaire:{resourceType:'Questionnaire',url:'urn:loading',status:'active',item:[{linkId:'one',type:'boolean',text:'A question'}]},subject:'Patient/p',activities:[]};
 try{
   await view(365);
   expect(await pending()).toBe(true);
   await send(initial);
   expect(await pending()).toBe(true);
   await send({...form,evaluationId:'incomplete',defaulted:true,savedForm:true});
   await browser.until(()=>browser.evaluate(`sent.some(m=>m.type==='savedCaseReady' && m.evaluationId==='incomplete')`),'mount of incomplete case');
   expect(await browser.evaluate(`!document.getElementById('continue').disabled && document.getElementById('results').hidden`)).toBe(true);
   await send(initial);
   await send({...form,evaluationId:'saved',defaulted:true,savedForm:true,terminal:true,savedResult:'Met',defaultLabel:'Case A',review:{outcomes:[{label:'To do'}]}});
   await browser.until(usable,'mount of saved case');
   expect(await browser.evaluate(`document.querySelector('#outcomes p').innerText==='Met' && !document.getElementById('results').hidden`)).toBe(true);
   expect(await browser.evaluate(`document.querySelector('#outcomes button').click();sent.at(-1).type`)).toBe('savedCaseVerdict');
  expect(await browser.evaluate(`document.getElementById('continue').title`)).toContain('determination');
   expect(await browser.evaluate(`!document.body.innerText.includes('Case A') && !document.getElementById('status').textContent`)).toBe(true);
   expect(await browser.evaluate(`document.getElementById('continue').disabled`)).toBe(true);
   await send({type:'review',evaluationId:'saved',review:{terminal:false,outcomes:[{label:'To do'}]}});
   expect(await browser.evaluate(`document.getElementById('continue').disabled`)).toBe(false);
   await send({type:'review',evaluationId:'saved',review:{terminal:true,outcomes:[{label:'To do'}]}});
   expect(await browser.evaluate(`document.getElementById('continue').disabled`)).toBe(true);
   await browser.evaluate(`window.original=document.querySelector('wc-lhc-form');document.getElementById('reset').focus()`);
   await send({type:'caseAvailability',available:false});
   await send({type:'caseAvailability',available:true,token:0});
   expect(await pending()).toBe(true);
   expect(await browser.evaluate(`document.getElementById('jump-bottom').focus();document.activeElement.id!=='jump-bottom' && document.getElementById('cancel').hidden`)).toBe(true);
   await send({type:'caseAvailability',available:true});
   expect(await usable()).toBe(true);
   expect(await browser.evaluate(`original===document.querySelector('wc-lhc-form') && document.activeElement.id==='reset'`)).toBe(true);
   await browser.evaluate(`document.getElementById('reset').click()`);
   await send({type:'caseAvailability',available:false});
   await send({type:'interrupted',id:'one'});
   expect(await pending()).toBe(true);
   await send({type:'caseAvailability',available:true});
   expect(await usable()).toBe(true);
   expect(await browser.evaluate(`original===document.querySelector('wc-lhc-form')`)).toBe(true);
   await browser.evaluate(`[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='No').click()`);
   await browser.until(()=>browser.evaluate(`document.getElementById('results').hidden`),'answer edit clears saved determination');
   expect(await browser.evaluate(`document.getElementById('continue').disabled`)).toBe(false);
   await send({type:'review',evaluationId:'saved',review:{terminal:true,outcomes:[{label:'Pass'}]}});
   expect(await browser.evaluate(`document.getElementById('continue').disabled`)).toBe(false);
   expect(await browser.evaluate(`document.getElementById('results').hidden && !document.querySelector('#outcomes button')`)).toBe(true);
   await browser.evaluate(`document.getElementById('continue').click()`);
   expect(await pending()).toBe(true);
   await send({...form,activities:['Met','Unmet'],review:{outcomes:[{label:'Pass'},{label:'To do'}]},warnings:['First warning','Second warning']});
   await browser.until(usable,'rendered outcomes');
   expect(await browser.evaluate(`(() => {
     const pos=s=>document.querySelector(s).getBoundingClientRect();
     return Math.abs(pos('#result-heading').top-pos('#outcomes p').top)<2 &&
       pos('#outcomes p').left>pos('#result-heading').right && pos('#outcomes button').left>pos('#outcomes p').right &&
       pos('#warning-summary').top>pos('#results').bottom && Math.abs(pos('#warning-summary').top-pos('#jump-top').top)<2 &&
       document.querySelectorAll('#outcomes button').length===2 && document.querySelector('#warning-summary').textContent==='Warnings (2)';
   })()`)).toBe(true);
   await view(180);
   expect(await browser.evaluate(`document.querySelector('#warning-summary').getBoundingClientRect().top>=document.getElementById('jump-top').getBoundingClientRect().bottom`)).toBe(true);
   await view(365);
   await browser.evaluate(`document.getElementById('warning-summary').click()`);
   expect(await browser.evaluate(`document.body.innerText.includes('Second warning')`)).toBe(true);
   await browser.evaluate(`document.getElementById('continue').click()`);
   await send({type:'caseAvailability',available:false});
   expect(await browser.evaluate(`!document.getElementById('cancel').hidden`)).toBe(true);
   await send({type:'interrupted',id:'one'});
   expect(await pending()).toBe(true);
   await send({type:'caseAvailability',available:true});
   expect(await browser.evaluate(`!document.querySelector('#outcomes button').disabled`)).toBe(true);
   await browser.evaluate(`LForms.Util.addFormToPage=()=>new Promise((_,reject)=>window.failRender=reject)`);
   await send({...form,evaluationId:'failed',savedForm:true,savedResult:'Unmet',review:{outcomes:[{label:'To do'}]}});
   expect(await pending()).toBe(true);
   await browser.evaluate(`failRender(Error('synthetic mount failure'))`);
   await browser.until(usable,'renderer failure released panel');
   expect(await browser.evaluate(`document.body.innerText.includes('synthetic mount failure') && !document.getElementById('reset').disabled`)).toBe(true);
   expect(await browser.evaluate(`document.querySelector('#outcomes button').disabled && !sent.some(m=>m.type==='savedCaseReady' && m.evaluationId==='failed')`)).toBe(true);
   await send({type:'savedCaseInvalid',evaluationId:'failed',message:'Changed case'});
   expect(await browser.evaluate(`document.querySelector('#results').hidden && !document.querySelector('#outcomes button')`)).toBe(true);
   await send({type:'result',activities:['Met']});
   expect(await usable()).toBe(true);
   await send({type:'result',activities:[]});
   expect(await browser.evaluate(`document.body.innerText.includes('no questionnaire or activities')`)).toBe(true);
 }finally{await browser.close();}
},45000);
