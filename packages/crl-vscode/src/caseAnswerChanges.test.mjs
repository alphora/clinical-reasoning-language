import { expect, it } from 'vitest';
import { caseAnswerComparison, caseAnswerSnapshot, compareCaseAnswers } from './caseAnswerChanges';

const pair=(fields)=>({
  questionnaire:{url:'urn:test',item:fields.map(([linkId,definition,,extra])=>({linkId,definition,type:'choice',...extra}))},
  response:{item:fields.map(([linkId,,value])=>({linkId,answer:value?[value]:[]}))},
});
it('labels cleared answers and distinct manual questions, skipping ambiguous matches',()=>{
  const snap=fields=>{const {questionnaire,response}=pair(fields);return caseAnswerSnapshot(questionnaire,response);};
  const saved=snap([['a','urn:q',{valueBoolean:false}],['b','urn:r',{valueDecimal:0}]]);
  const edited=snap([['1','urn:q'],['2','urn:r',{valueDecimal:0}],['3','urn:s'],['4','urn:t',{valueBoolean:false}],
    ['5','urn:repeat',{valueInteger:2},{repeats:true}]]);
  expect(compareCaseAnswers(saved,edited,true)).toEqual([{linkId:'1',previous:'No',manual:'cleared'},
    {linkId:'3',manual:'absent'},{linkId:'4',manual:'added'}]);
  const local=snap([['a',undefined,undefined,{text:'Different wording'}]]);
  expect(compareCaseAnswers(saved,local,true)).toEqual([]);
  expect(compareCaseAnswers(local,saved,true)).toEqual([]);
  expect(compareCaseAnswers(local,snap([['a',undefined,undefined,{text:'Reworded'}]]),true)).toEqual([]);
  expect(compareCaseAnswers(snap([['a','urn:q']]),snap([['a','urn:q',{valueBoolean:false}]]),true))
    .toEqual([{linkId:'a',manual:'added'}]);
  expect(compareCaseAnswers(saved,snap([['a','urn:q',{valueBoolean:true}],['b','urn:r']]),true))
    .toEqual([{linkId:'a',previous:'No',manual:'different'},{linkId:'b',previous:'0',manual:'cleared'}]);
});
it('compares distinct cases only after mount, retains the prior case on Default and ignores failed loads',()=>{
  const diff=caseAnswerComparison();
  const form=(id,value)=>pair([[id,'urn:question',{valueBoolean:value}]]);
  expect(diff.prepare('a','1',form('1',false))).toEqual([]);
  diff.mounted('1');
  expect(diff.prepare('failed','2',form('1',true))).toEqual([{linkId:'1',previous:'No'}]);
  expect(diff.prepare('b','3',form('2',true))).toEqual([{linkId:'2',previous:'No'}]);
  diff.mounted('2');
  diff.mounted('3');
  expect(diff.prepare('b','4',form('2',true))).toEqual([{linkId:'2',previous:'No'}]);
  diff.mounted('4');
  expect(diff.prepare('b','5',form('2',false))).toEqual([]);
  diff.mounted('5');
  expect(diff.prepare('c','6',pair([['3','urn:question']]))).toEqual([{linkId:'3',previous:'No'}]);
  diff.reset();
  expect(diff.prepare('next','7',form('1',false))).toEqual([]);
});
it('never guesses a local question identity across generated questionnaire URLs',()=>{
  const diff=caseAnswerComparison();
  diff.prepare('a','1',pair([['1',undefined,{valueBoolean:false}]]));diff.mounted('1');
  const other=pair([['1',undefined,{valueBoolean:true}]]);
  expect(diff.prepare('b','2',other)).toEqual([{linkId:'1',previous:'No'}]);
  other.questionnaire.url='urn:other';
  expect(diff.prepare('c','3',other)).toEqual([]);
});
it('compares values and units independent of incidental display, hiding ambiguous and repeated questions',()=>{
  const diff=caseAnswerComparison();
  const code=(code,display)=>({valueCoding:{system:'urn:choices',code,display}});
  const qty=unit=>({valueQuantity:{system:'urn:units',code:unit,unit,value:0}});
  const first=pair([['1','q1',code('x','First')],['2','q2',qty('ms')],['3','q3',code('x','Use this label')],
    ['4','q4'],['5','q5',{valueDecimal:2}],['6','q5'],['7','q7'],['8','q8',qty('s')]]);
  diff.prepare('a','1',first);diff.mounted('1');
  const next=pair([['1','q1',code('x','New display')],['2','q2',qty('s')],['3','q3',code('y','Other')],
    ['4','q4',{valueBoolean:false}],['5','q5',{valueInteger:12}],['6','q7',code('y'),{repeats:true}],['7','q9']]);
  expect(diff.prepare('b','2',next)).toEqual([{linkId:'2',previous:'0 ms'},{linkId:'3',previous:'Use this label'},
    {linkId:'4',previous:'No answer'},{linkId:'7'}]);
});
