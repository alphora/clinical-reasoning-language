// REFACTOR:grounded. Re-evaluate case inputs, never infer completion from a disposition
// or patch old QR statuses. Only the private producer staging tree is written.
import { dirname } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { resolveCelSuite } from '../cel/suite';
import { DTR_SHA256 } from './driver';
import { produceRegressionResults } from './produce';
import { readRetry, type SavedPair } from './retry';
import { verifyRegressionResults } from './verifiedRegression';

// Compare the ordered tree, including group occurrences and nested answers. Ignore
// run-specific form metadata and population annotations, never the typed answer.
function items(list: unknown): unknown[] {
  if (list === undefined) return [];
  if (!Array.isArray(list)) throw Error('Malformed questionnaire items.');
  return list.map(item => ({
    linkId:item.linkId, definition:item.definition, type:item.type, text:item.text,
    item:items(item.item), answer:(item.answer ?? []).map((a:Record<string,unknown>)=>({
      value:Object.fromEntries(Object.entries(a).filter(([key])=>/^_?value[A-Z]/.test(key))),
      item:items(a.item)
    }))
  }));
}

// Smile can append a blank after a populated sibling. Only match by linkId
// for a flat one-to-one binding. Never reorder the captured data itself.
function flatAnswers({q,qr}: SavedPair) {
  if (!Array.isArray(q.item) || !Array.isArray(qr.item) || q.item.length !== qr.item.length) return;
  const byId = new Map(qr.item.map(item => [item.linkId, item]));
  const ordered = [];
  for (const question of q.item) {
    const id = question.linkId;
    const response = byId.get(id);
    if (typeof id !== 'string' || !id || !response || question.repeats || question.item ||
        question.type === 'group' || response.definition !== question.definition || response.item ||
        response.answer?.some((answer: Record<string,unknown>) => answer.item)) return;
    ordered.push(response);
    byId.delete(id);
  }
  return ordered;
}

export function sameForm(before: SavedPair, after: SavedPair): boolean {
  if (!isDeepStrictEqual(items(before.q.item),items(after.q.item))) return false;
  const a = flatAnswers(before), b = flatAnswers(after);
  return a && b ? isDeepStrictEqual(items(a),items(b))
                : isDeepStrictEqual(items(before.qr.item),items(after.qr.item));
}

export async function upgradeQuestionnaires(project:string, stage:boolean) {
  const selected=resolveCelSuite(project,'regression');
  if(!selected.ok) throw Error(selected.diagnostics.map(d=>d.message).join('\n'));
  const {projectRoot,policyPath,caseLists}=selected.suite;
  if(!caseLists || !policyPath) throw Error('Expected a policy with regression cases and both MV lists.');
  const prior=readRetry(projectRoot,'regression','prior-auth',true);
  const p=prior.provenance;
  // Validate the original inventory at its recorded version; this is not runtime qualification.
  const before=verifyRegressionResults(projectRoot,{crlVersion:p.crlVersion,jarSha256:p.producerJarSha256});
  if(!before.ok) throw Error('Needs full regression: '+before.reason);
  const caseIds=[...before.index.cases.keys()];
  const report={project:projectRoot,caseIds,forms:before.index.eligible.size,
    noFormCaseIds:caseIds.filter(id=>!before.index.eligible.has(id))};
  if(p.questionnaireMode==='dtr' && p.dtrSha256===DTR_SHA256) return {...report,state:'current'};
  if(!stage) return {...report,state:'preview'};
  const result=await produceRegressionResults({projectPath:projectRoot,crlPath:policyPath,useCase:'prior-auth',
    crlVersion:require('../../package.json').version,questionnaireMode:'dtr',savedInputClock:before.index.inputClock});
  if(!result.ok) throw Error(result.reason);
  const reject=(reason:string):never=>{throw Error('Do not adopt '+result.manifestPath+' — '+reason);};
  if(result.failed) {
    const failures=result.manifest.cases.filter(row=>row.state!=='generated' && row.state!=='no-questionnaire');
    reject(failures.map(row=>`${row.caseId}: ${row.state} (${row.reason ?? 'unknown'})`).join(', '));
  }
  if(result.readiness?.ok === false) reject(result.readiness.reason);
  if(!result.readiness?.ok) reject('Native generation failed.');
  const root=dirname(dirname(dirname(result.manifestPath)));
  const after=verifyRegressionResults(projectRoot,{resultsRoot:root});
  if(!after.ok) return reject(after.reason);
  if(after.index.executionDefinitionClosureSha256!==before.index.executionDefinitionClosureSha256 ||
     after.index.inputClock!==before.index.inputClock || after.index.cases.size!==before.index.cases.size)
    reject('Policy or inventory changed during the upgrade.');
  const oldRows=new Map(prior.cases.map(row=>[row.caseId,row]));
  const unverifiedNoFormDispositionIds:string[]=[];
  for(const row of result.manifest.cases) {
    const previous=oldRows.get(row.caseId);
    // Older manifests can omit the disposition even for a terminal action.
    if(row.state==='no-questionnaire' && row.caseId && previous?.actualDisposition===undefined && row.actualDisposition===undefined)
      unverifiedNoFormDispositionIds.push(row.caseId);
    if(previous?.actualDisposition!==undefined && previous.actualDisposition!==row.actualDisposition)
      reject('Determination changed for '+row.caseId);
  }
  const statuses:Record<string,string>=Object.create(null);
  for(const [id,input] of before.index.cases) {
    if(!isDeepStrictEqual(input,after.index.cases.get(id)) ||
       before.index.eligible.has(id)!==after.index.eligible.has(id)) reject('Case or form availability changed for '+id);
    if(!before.index.eligible.has(id)) continue;
    const pair=after.index.load(id);
    if(!sameForm(before.index.load(id),pair)) reject('Questions or answers changed for '+id);
    statuses[id]=String(pair.qr.status ?? 'missing');
  }
  return {...report,state:'staged',manifestPath:result.manifestPath,statuses,unverifiedNoFormDispositionIds};
}
