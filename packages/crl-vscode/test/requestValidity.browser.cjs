// REFACTOR:grounded: real LForms edits pass through the production session and pinned native engine.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async({native,applySession,root,post,mounted,evaluate,rpc,delay})=>{
 const {emitCrlBundle}=require('@smile-digital-health/crl');
 const emitted=emitCrlBundle(path.resolve('packages/crl-vscode/src/testdata/request-validity/src/crl/request.crl'),{localReview:true});
 assert.equal(emitted.success,true,JSON.stringify(emitted.diagnostics));
 const plan=emitted.bundle.entry.map(e=>e.resource).find(r=>r.resourceType==='PlanDefinition'&&r.type?.coding?.some(c=>c.code==='workflow-definition')).id;
 const request={resourceType:'ServiceRequest',id:'request',status:'active',intent:'order',subject:{reference:'Patient/p'},authoredOn:new Date().toISOString().slice(0,10),code:{coding:[{system:'http://example.org/fhir/CodeSystem/synthetic-request',code:'synthetic-service',display:'Synthetic service'}]}};
 const initial={id:'one',label:'one',subject:'Patient/p',bundle:{resourceType:'Bundle',type:'collection',entry:[{resource:{resourceType:'Patient',id:'p'}},{resource:request}]}},wire=[],receipts=[];
 const runner=native.nativeInteractiveRunner(async(r,o)=>{wire.push(JSON.parse(r.requestDataJson));return applySession(r,{...o,limits:{maxHeapMb:512}});},root);
 const session=new native.InteractiveSession(emitted.bundle,plan,runner,'dtr',emitted.dtrSources);session.reset(initial);
 let result=await session.evaluate();
 const show=async()=>{await post({type:'reset',token:20,subject:'Patient/p'});await post({type:'result',token:20,...result,subject:'Patient/p'});await mounted();};
 const key=async(name,code,modifiers=0)=>{const windowsVirtualKeyCode={a:65,Backspace:8,ArrowDown:40,Enter:13}[name];await rpc('Input.dispatchKeyEvent',{type:'keyDown',key:name,code,modifiers,windowsVirtualKeyCode});await rpc('Input.dispatchKeyEvent',{type:'keyUp',key:name,code,modifiers,windowsVirtualKeyCode});};
 const clearChoice=async(index)=>{await evaluate(`document.querySelectorAll('#form input[role=combobox]')[${index}].focus()`);await key('a','KeyA',2);await key('Backspace','Backspace');};
 const selectChoice=async(index,second=false)=>{
  await clearChoice(index);
  const text=second?'No':'Yes';
  // Select the visible label. The first suggestion can still be Yes while a No filter is pending.
  let point;
  for(let i=0;i<80&&!point;i++){
   point=await evaluate(`(()=>{
    const choice=[...document.querySelectorAll('li[autocomprawlistindex]')].find(el=>
      el.offsetHeight&&el.innerText.trim().endsWith(${JSON.stringify(text)}));
    if(!choice)return;
    choice.scrollIntoView({block:'nearest'});
    const b=choice.getBoundingClientRect();
    return {x:b.x+b.width/2,y:b.y+b.height/2};
   })()`);
   if(!point)await delay(50);
  }
  assert.ok(point,'No visible option for '+text);
  for(const type of ['mouseMoved','mousePressed','mouseReleased'])
    await rpc('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1});
  await delay(400);
  assert.equal(await evaluate(`document.querySelectorAll('#form input[role=combobox]')[${index}].value`),text);
 };
 const submit=async(name)=>{
  await evaluate(`document.getElementById('continue').click()`);
  const pair=await evaluate(`window.sent.filter(m=>m.type==='continue').at(-1)`);
  result=await session.evaluate(pair.response,pair.questionnaire);receipts.push({name,pair,result});
  fs.writeFileSync(path.join(root,'request-validity-progress.json'),JSON.stringify({wire,receipts},null,2));
 };
 await show();await selectChoice(1);await submit('answer-a');assert.deepEqual(result.activities,[]);
 // REFACTOR:grounded. The submission carries the complete current form, including unchanged answers.
 const answer=(r,k)=>r.response.item.find(i=>i.definition?.includes('-'+k+'#'))?.answer?.[0]?.valueCoding?.code;
 assert.equal(result.response.status,'in-progress');
 assert.equal(answer(result,'condition-a'),'yes');
 await show();await selectChoice(2);await submit('answer-b');assert.deepEqual(result.activities,['Met']);
 assert.equal(result.response.status,'completed');
 await show();await submit('unchanged');assert.deepEqual(result.activities,['Met']);
 assert.equal(answer({response:wire.at(-1).entry.find(e=>e.resource.resourceType==='QuestionnaireResponse').resource},'condition-a'),'yes');
 await show();await selectChoice(2,true);await submit('change-b');assert.deepEqual(result.activities,['Unmet']);
 assert.equal(result.response.status,'completed');
 await show();await clearChoice(2);await evaluate(`document.querySelectorAll('#form input[role=combobox]')[2].blur()`);await delay(400);await submit('clear-b');assert.deepEqual(result.activities,[]);
 assert.deepEqual(wire[0].entry.find(e=>e.resource.resourceType==='ServiceRequest').resource,request);
 for(const d of wire.slice(1)){
  assert.ok(!d.entry.some(e=>e.resource.resourceType==='ServiceRequest'),'the projected order is represented once by the full response');
  assert.ok(!d.entry.some(e=>e.resource.resourceType==='Observation'&&e.resource.code.coding[0].code==='requested-service'));
 }
 assert.equal(result.response.status,'in-progress');
 assert.equal(answer(result,'condition-b'),undefined);
 assert.equal(answer(result,'condition-a'),'yes');
 fs.writeFileSync(path.join(root,'request-validity.json'),JSON.stringify({passed:true,wire,receipts},null,2));
 console.log('Rendered same-day request default: cumulative answers, unchanged Continue, change and clear passed');
};
