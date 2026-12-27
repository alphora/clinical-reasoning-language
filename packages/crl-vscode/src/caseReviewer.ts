// REFACTOR:grounded: case identity, actual clinical result and human verdict are independent.
import { determinationCategory, displayDetermination, isOpen, isTestOnly, MV_CASE_ID_FIELD as CASE_FIELD,
  MV_CASE_ADDED_FIELD as AUTOMATIC_FIELD, requiredCaseIdsForFlags,
  type CaseLists, type MvFlag, type ScenarioViewModel, type ViewNode } from '@smile-digital-health/crl';
import { caseDisplayName } from './caseDisplayName';
import type { ReviewState } from './medicalValidationStore';

export type Outcome = 'Met' | 'Unmet' | 'All';
export type ReviewFilter = 'Open' | 'Reviewed' | 'All';
export interface CaseFilters { outcome: Outcome; review: ReviewFilter }
export interface CaseExample {
  id: string;
  title: string;
  description: string;
  result: string;
  group?: 'Met' | 'Unmet';
  words: string;
}
export interface ReviewerRow extends CaseExample {
  origin?: 'default' | 'added';
  verdict: ReviewState;
  flags: { id:string; description:string; resolved:boolean }[];
  removeReason?: string;
}
export interface ReviewerView extends CaseFilters {
  focus?: string;
  openFlag?: string;
  total: number;
  counts: Record<ReviewFilter, number>;
  rows: ReviewerRow[];
  resetList?: { enabled:boolean; title:string };
  message?: string;
}

const words = (value:string) => value.normalize('NFKC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// REFACTOR:grounded. Preserve access to an existing selection even when a file moves to tests/.
export function searchExamples(scenarios:readonly ScenarioViewModel[], selected:readonly string[], dtr:boolean):CaseExample[] {
  const listed=new Set(selected);
  return scenarios.flatMap(s=>{
    const {caseId,sourceFile}=s.case;
    if(!caseId || (dtr && isTestOnly(sourceFile??'') && !listed.has(caseId)))return [];
    return [caseExample(caseId,s)];
  });
}

export function caseExample(id:string, scenario:ScenarioViewModel): CaseExample {
  const {name,description=''}=scenario.case;
  const search=[id,name,description,scenario.decision?.name??''];
  function collect(nodes:ViewNode[]) {
    for(const node of nodes) {
      if(!node.evaluated)continue;
      search.push(node.label);
      if(node.children)collect(node.children);
    }
  }
  collect(scenario.tree);
  const outputs=[...new Set(scenario.produced.map(p=>p.recommendation))];
  const category=outputs.length && outputs.every(o=>determinationCategory(o)===determinationCategory(outputs[0]))
    ? determinationCategory(outputs[0]) : undefined;
  const error=scenario.status==='error';
  const group=error ? undefined : category==='certify' ? 'Met' : category==='not-certify' ? 'Unmet' : undefined;
  const result=error ? 'Error' : outputs.map(displayDetermination).join(', ') || 'No result';
  return {id,title:caseDisplayName(name)||id,description,result,group,words:words(search.join(' ')).join(' ')};
}

export function findExamples(examples:readonly CaseExample[], query:string) {
  const terms=words(query);
  return terms.length ? examples.filter(item=>terms.every(term=>item.words.includes(term))) : [];
}

export function matchesFilters(row:ReviewerRow, filters:CaseFilters):boolean {
  const reviewed=row.verdict==='pass'||row.verdict==='fail';
  return (filters.outcome==='All'||filters.outcome===row.group)
    && (filters.review==='All'||(filters.review==='Reviewed')===reviewed);
}

export function revealFilters(row:ReviewerRow, filters:CaseFilters):CaseFilters {
  return {
    outcome:matchesFilters(row,{...filters,review:'All'}) ? filters.outcome : 'All',
    review:matchesFilters(row,{...filters,outcome:'All'}) ? filters.review : 'All',
  };
}

/** Advance in the previous visible order, including after bulk changes and removal. */
export function chooseFocus(previous:readonly ReviewerRow[], visible:readonly ReviewerRow[], focus?:string) {
  if(!visible.length)return undefined;
  const present=new Set(visible.map(row=>row.id));
  if(focus && present.has(focus))return focus;
  const index=previous.findIndex(row=>row.id===focus);
  if(index>=0)for(const row of previous.slice(index+1))if(present.has(row.id))return row.id;
  return visible[0].id;
}

export { CASE_FIELD, AUTOMATIC_FIELD };
export function caseFlags(flags:readonly MvFlag[],id:string) {
  return flags.filter(flag=>flag.fields[CASE_FIELD]===id);
}

// REFACTOR:grounded: restore the entire ordered baseline, retaining extra cases still required by flags.
export type ListReset = {caseIds:string[]; detail:string} | {disabled:string};
export function planListReset(lists:Pick<CaseLists,'selected'|'default'>|undefined,
  flags:readonly MvFlag[], incomplete:boolean):ListReset|undefined {
  if(!lists)return undefined;
  if(incomplete)return {disabled:'Check the flag records before resetting the list.'};
  const {selected,default:baseline}=lists;
  const defaults=new Set(baseline), required=new Set(requiredCaseIdsForFlags(flags));
  const added=selected.filter(id=>!defaults.has(id));
  const kept=added.filter(id=>required.has(id));
  const caseIds=[...baseline,...kept];
  if(caseIds.length===selected.length && caseIds.every((id,i)=>id===selected[i])){
    return {disabled:kept.length?'Already reset. Extra cases with flags stay on the list.':'Already using the default list.'};
  }
  const restored=baseline.length-(selected.length-added.length), removed=added.length-kept.length;
  const count=(n:number)=>n+(n===1?' case':' cases');
  const detail=['Restore the default order for the entire list, including hidden cases.',
    restored && count(restored)+' will return.',
    removed && count(removed)+' will be removed from the list.',
    kept.length && count(kept.length)+' will stay on the list because of flags.',
    'Saved verdicts and flags will be kept.'].filter(Boolean).join(' ');
  return {caseIds,detail};
}

// Only remove rows whose last recorded reason was an automatic flag.
// The selection API still verifies the inventory, saved pair and exact previous order.
export function flagSelection(selected:readonly string[], baseline:readonly string[], inventory:readonly string[],
  previous:readonly MvFlag[], current:readonly MvFlag[]) {
  const next=new Set(selected);
  for(const id of requiredCaseIdsForFlags(current))if(inventory.includes(id))next.add(id);
  for(const flag of previous) {
    const id=flag.fields[CASE_FIELD];
    if(!id||baseline.includes(id)||caseFlags(current,id).length)continue;
    if(caseFlags(previous,id).every(f=>f.fields[AUTOMATIC_FIELD]==='true'))next.delete(id);
  }
  return [...next];
}

// A manual row always stays manual. Each additional flag inherits automatic
// ownership only when the original selection came exclusively from flags.
export function linkCase(flag:MvFlag, id:string|undefined, selected:readonly string[], flags:readonly MvFlag[],inserted=false) {
  if(!id)return flag;
  const prior=caseFlags(flags,id);
  // Inherit only proven ownership. An absent case may be added manually before our list write.
  const automatic=inserted || (selected.includes(id) && prior.length>0 && prior.every(f=>f.fields[AUTOMATIC_FIELD]==='true'));
  return {...flag,fields:{...flag.fields,[CASE_FIELD]:id,...(automatic?{[AUTOMATIC_FIELD]:'true'}:{})}};
}

/** Remember a proven insertion without ever writing an observed flag back to its store.
 * A new draft can store its own proof. For imported flags, prefer keeping an ambiguous
 * manual selection if evidence of the original insertion is lost between sessions. */
export function rememberFlagSelection(before:readonly string[], after:readonly string[],
  previous:readonly MvFlag[], current:readonly MvFlag[]) {
  const automatic=new Set(after.filter(id=>!before.includes(id)));
  for(const f of previous){
    const id=f.fields[CASE_FIELD];
    if(f.fields[AUTOMATIC_FIELD]==='true' && after.includes(id) &&
        current.some(c=>c.id===f.id && c.fields[CASE_FIELD]===id))automatic.add(id);
  }
  return current.map(f=>automatic.has(f.fields[CASE_FIELD]) ? {...f,fields:{...f.fields,[AUTOMATIC_FIELD]:'true'}} : f);
}

export function reviewerRows(examples:readonly CaseExample[], verdicts:Readonly<Record<string,ReviewState>>,
  flags:readonly MvFlag[], baseline:readonly string[]|undefined, incomplete:boolean):ReviewerRow[] {
  // REFACTOR:grounded: membership in the policy default list survives removal and re-addition.
  const defaults=baseline && new Set(baseline);
  return examples.map((row):ReviewerRow=>{
    const linked=caseFlags(flags,row.id);
    const removeReason=!defaults ? 'This policy uses a fixed list of examples.' :
      incomplete ? 'Check the flag records before removing a case.' :
      linked.length ? 'This case is included because it has flags.' :
      examples.length===1 ? 'Add another case before removing the last one.' : undefined;
    return {...row,origin:defaults ? (defaults.has(row.id)?'default':'added') : undefined,
      verdict:Object.prototype.hasOwnProperty.call(verdicts,row.id)?verdicts[row.id]:'unreviewed',removeReason,
      flags:linked.map(flag=>({id:flag.id,description:[flag.gist,flag.description].filter(Boolean).join(' — ')||flag.anchor.label,
        resolved:!isOpen(flag)}))};
  });
}
