// REFACTOR:grounded: the shipped native form preserves local edits until an explicit successful Default.
import {it,expect} from 'vitest';
import {interactiveQuestionnaireHtml} from './interactiveQuestionnaireHtml';
import {browserExecutable,browserFixture} from '../test/browserHarness.mjs';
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
    document.querySelector('#more #codeset')!==null && document.getElementById('default').getClientRects().length===0`)).toBe(true);
  await browser.evaluate(`document.querySelector('#more summary').click()`);
  expect(await browser.evaluate(`document.getElementById('default').getBoundingClientRect().height>=24`)).toBe(true);
  expect(await browser.evaluate(`document.getElementById('default').disabled`)).toBe(false);
  expect(await browser.evaluate(`document.getElementById('start').getBoundingClientRect().height>=24 && getComputedStyle(document.getElementById('cancel')).display==='none'`)).toBe(true);
  expect(await browser.evaluate(`document.getElementById('status').textContent`)).toContain('request-1/request-bundle.json: invalid bundle');
  await browser.evaluate(`document.getElementById('default').click()`);expect(await browser.evaluate(`sent.at(-1).type`)).toBe('default');
  await send({type:'result',token:1,evaluationId:'first',states:[{id:'row-default:first',label:'Empty assessment — First row'}],selectedId:'row-default:first',defaulted:true,defaultLabel:'First row',questionnaire:q,response,subject:'Patient/p',activities:['Met'],review:{questions:[{linkId:'one'}],outcomes:[]}});
  await browser.until(()=>browser.evaluate(`document.querySelectorAll('[data-question-review]').length===3 && !document.getElementById('continue').disabled`),'native form');
  expect(await browser.evaluate(`document.getElementById('assessment').textContent`)).toBe('Loaded row: First row');
  expect(await browser.evaluate(`document.getElementById('assessment').hidden`)).toBe(false);
  expect(await browser.evaluate(`document.getElementById('status').textContent`)).toContain('Selected row defaults loaded.');
  await browser.evaluate(`window.original=document.querySelector('wc-lhc-form');const radio=[...document.querySelectorAll('label')].find(e=>e.textContent.trim()==='No');radio.click();`);
  await browser.until(()=>browser.evaluate(`LForms.Util.getFormFHIRData('QuestionnaireResponse','R4',document.getElementById('form')).item[0].answer[0].valueBoolean===false`),'edited answer');
  expect(await browser.evaluate(`(()=>{
    const actions=document.getElementById('form-actions'),reset=document.getElementById('reset'),start=document.getElementById('start');
    return actions.previousElementSibling===document.getElementById('form') && actions.querySelector('#continue').textContent==='Continue' &&
      reset.nextElementSibling===start && actions.scrollWidth<=actions.clientWidth &&
      start.getBoundingClientRect().right<=innerWidth && Math.abs(reset.getBoundingClientRect().top-start.getBoundingClientRect().top)<1;
  })()`)).toBe(true);
  await send({type:'defaults',token:1,label:'Second row'});
  expect(await browser.evaluate(`document.getElementById('assessment').textContent`)).toBe('Loaded row: First row');
  expect(await browser.evaluate(`original===document.querySelector('wc-lhc-form')`)).toBe(true);
  await browser.evaluate(`document.getElementById('default').click()`);await send({type:'error',token:1,message:'Failed candidate'});
  expect(await browser.evaluate(`original===document.querySelector('wc-lhc-form') && LForms.Util.getFormFHIRData('QuestionnaireResponse','R4',document.getElementById('form')).item[0].answer[0].valueBoolean===false`)).toBe(true);
  expect(await browser.evaluate(`document.getElementById('continue').disabled`)).toBe(false);
  await browser.evaluate(`document.getElementById('form').style.minHeight="1000px";
    document.getElementById('results').style.minHeight="700px";document.getElementById('jump-bottom').click()`);
  expect(await browser.evaluate(`scrollY>500 && document.activeElement.id==='jump-top' &&
    document.getElementById('jump-bottom').getBoundingClientRect().bottom<0 &&
    document.activeElement.getBoundingClientRect().bottom<=innerHeight &&
    document.activeElement.getBoundingClientRect().top>0 && document.activeElement.previousElementSibling.id==='results'`)).toBe(true);
  await browser.evaluate(`document.getElementById('jump-top').click()`);
  expect(await browser.evaluate(`scrollY===0 && document.activeElement.id==='jump-bottom' && original===document.querySelector('wc-lhc-form')`)).toBe(true);
  await browser.evaluate(`document.getElementById('continue').scrollIntoView();document.getElementById('continue').click()`);
  expect(await browser.evaluate(`sent.at(-1).type`)).toBe("continue");
  expect(await browser.evaluate(`(()=>{const b=document.getElementById('cancel').getBoundingClientRect();return b.top>=0&&b.height>=24&&b.bottom<=innerHeight;})()`)).toBe(true);
  await browser.evaluate(`document.getElementById('cancel').focus();document.getElementById('cancel').click()`);
  expect(await browser.evaluate(`sent.at(-1).type`)).toBe("cancel");
  const late={type:'result',token:1,evaluationId:'late',questionnaire:q,response,subject:'Patient/p',activities:['Unmet']};
  await send(late);
  await send({type:'cancelled',token:2,message:'Cancelled'});
  await send(late);
  expect(await browser.evaluate(`document.activeElement.id==='continue' && getComputedStyle(document.getElementById('cancel')).display==='none' &&
    original===document.querySelector('wc-lhc-form') && LForms.Util.getFormFHIRData('QuestionnaireResponse','R4',document.getElementById('form')).item[0].answer[0].valueBoolean===false`)).toBe(true);
  await browser.evaluate(`document.getElementById('form').style.minHeight='';document.getElementById('default').click()`);await send({type:'result',token:2,evaluationId:'second',defaulted:true,defaultLabel:'Second row',questionnaire:q,response,subject:'Patient/p',activities:['Met']});
  await browser.until(()=>browser.evaluate(`original!==document.querySelector('wc-lhc-form') && !document.getElementById('continue').disabled`),'replacement form');
  expect(await browser.evaluate(`document.getElementById('assessment').textContent`)).toBe('Loaded row: Second row');
  await browser.evaluate(`document.getElementById('reset').focus();document.getElementById('reset').click()`);
  expect(await browser.evaluate(`sent.at(-1).type`)).toBe('reset');
  await send({type:'reset',token:3,id:'row-default:first',subject:'Patient/p',label:'Empty assessment — First row',emptyAssessment:true});
  expect(await browser.evaluate(`document.getElementById('assessment').textContent`)).toBe('Empty assessment — First row');
  expect(await browser.evaluate(`document.getElementById('status').textContent`)).toContain('Ready for an empty assessment.');
  expect(await browser.evaluate(`document.getElementById('status').textContent`)).toContain('Default to load');
  expect(await browser.evaluate(`!document.querySelector('wc-lhc-form')&&!document.getElementById('start').disabled`)).toBe(true);
  await browser.evaluate(`document.getElementById('default').click();document.querySelector('#more summary').click();
    document.getElementById('cancel').focus();document.getElementById('cancel').click()`);
  await send({type:'cancelled',token:4,message:'Cancelled'});
  expect(await browser.evaluate(`document.activeElement===document.querySelector('#more summary')`)).toBe(true);
  await browser.evaluate(`document.getElementById('start').click()`);
  expect(await browser.evaluate(`sent.at(-1).type`)).toBe('start');
  await send({type:'definitionStale',token:5,message:'Policy definitions changed.'});
  expect(await browser.evaluate(`!document.getElementById('restart').hidden &&
    document.querySelector('#form-feedback #restart').parentElement===document.getElementById('status').parentElement`)).toBe(true);
 }finally{await browser.close();}
},45000);
