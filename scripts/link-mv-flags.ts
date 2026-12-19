// REFACTOR:grounded: one-shot deployment tool. No activation hook or repository discovery.
import { createHash, randomUUID } from 'node:crypto';
import { closeSync, lstatSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { applyEdits, modify, visit } from 'jsonc-parser';
import {
  buildSuiteExecutionModel, caseViewKey, isOpen, loadFlags, MV_CASE_ADDED_FIELD, MV_CASE_ID_FIELD,
  readFlagCaseRequirements, resolveAnchor, resolveCelSuite, type MvFlag,
} from '@smile-digital-health/crl';
import { linkCase } from '../packages/crl-vscode/src/caseReviewer';
import { executionRoutes } from '../packages/crl-vscode/src/executionRoutes';
import { buildRuntimeRefIndex } from '../packages/crl-vscode/src/failedCriterionPeek';
import { resolveThisNode } from '../packages/crl-vscode/src/thisNodeMarker';
import { treeTraversal } from '../packages/crl-vscode/src/unpinnedTreeFocus';
import { CASE_ID_RE, DERIVED_CASE_ID_RE } from '../packages/crl/src/cel/ast/caseId';

const digest = (s:string) => createHash('sha256').update(s).digest('hex');
const byName = (root:string) => join(root, 'src', 'medical-validation', 'flags');
const read = (path:string) => new TextDecoder('utf-8', { fatal:true, ignoreBOM:true }).decode(readFileSync(path));

function local(path:string, directory:boolean) {
  const st = lstatSync(path);
  if (st.isSymbolicLink() || !(directory ? st.isDirectory() : st.isFile()))
    throw Error('Expected a local ' + (directory ? 'directory' : 'file') + ' at ' + path);
  return st;
}

function storeSnapshot(root:string) {
  for (const path of [root, join(root,'src'), join(root,'src/cel'), join(root,'src/medical-validation'), byName(root)])
    local(path,true);
  const records = new Map<string,string>();
  for (const name of readdirSync(byName(root)).sort()) {
    if (!/\.json$/i.test(name)) continue;
    const path = join(byName(root),name);
    local(path,false);
    records.set(name,read(path));
  }
  return records;
}

// Don't serialize a coerced MvFlag. Preserve the original fields, including extensions and v2 requests.
function validateRecord(flag:MvFlag, text:string) {
  const raw = JSON.parse(text);
  const keys:Set<string>[] = [];
  visit(text, {
    onObjectBegin:()=>{ keys.push(new Set()); },
    onObjectEnd:()=>{ keys.pop(); },
    onObjectProperty:key=>{
      const seen = keys[keys.length-1];
      if(seen.has(key)) throw Error('Duplicate property in flag ' + flag.id);
      seen.add(key);
    }
  });
  if (raw.id !== flag.id || (raw.status !== undefined && raw.status !== flag.status) ||
      ['library','entityId','occurrenceKey'].some(k=>raw.anchor[k] !== undefined &&
        (typeof raw.anchor[k] !== 'string' || !raw.anchor[k].trim())))
    throw Error('Invalid status or anchor identity on ' + flag.id);
}

function policyCases(root:string) {
  const resolved = resolveCelSuite(root,'regression');
  if (!resolved.ok) throw Error(resolved.diagnostics.map(d=>d.message).join('\n'));
  const {suite} = resolved;
  if (realpathSync(suite.projectRoot) !== root) throw Error('Choose one policy root with its own package.json.');
  const model = buildSuiteExecutionModel(suite);
  if (!model || model.scenarios.errorCount || model.duplicateScenarioNames.size || model.caseNameCollisions.length)
    throw Error('Cannot establish the complete set of case routes.');
  const {crlStructure:decisions,conceptLayer:concepts} = model;
  const index = buildRuntimeRefIndex(decisions);
  const ids = new Set<string>();
  const selected = new Set(suite.caseLists?.selected);
  const mvFiles = new Set(suite.files.filter(f=>f.role==='mv').map(f=>f.sourceFile));
  const traversals = model.scenarios.scenarios.flatMap(sv=>{
    const id = model.caseIdByName[caseViewKey(sv.case)];
    if (!id || !CASE_ID_RE.test(id) || DERIVED_CASE_ID_RE.test(id) || ids.has(id) || sv.status==='error')
      throw Error('Every case must have a unique stable ID and an evaluable route.');
    ids.add(id);
    if (!suite.caseLists && mvFiles.has(sv.case.sourceFile!)) selected.add(id);
    const entry = {lib:sv.decision?.libraryName ?? '',decision:sv.decision?.name ?? ''};
    const routes = executionRoutes(sv,decisions);
    if (!routes.length) throw Error('No unambiguous route for '+id);
    return routes.map(route=>{
      if (route.gaps.length || route.terminalKind==='error') throw Error('Incomplete route in ' + id);
      return treeTraversal(id,sv,route,n=>resolveThisNode(n,entry,sv.tree,index,undefined).nodeKey);
    });
  });
  if (!selected.size || ids.size!==model.scenarios.caseCount || (suite.caseLists && ids.size!==suite.caseLists.inventory.length))
    throw Error('No selected cases or incomplete inventory.');
  function matches(flag:MvFlag) {
    const hit = resolveAnchor(flag.anchor,{decisions,concepts,libraries:[]});
    if (hit.state==='error') throw Error(hit.reason);
    if (hit.state!=='live') return [];
    const cases = new Set<string>();
    for (const {caseId,operands,route} of traversals) {
      if (hit.nodeKey && route.nodeKeys.includes(hit.nodeKey)) cases.add(caseId);
      if (hit.concept && operands.some(({concept:[lib,name]})=>lib===hit.concept!.lib && name===hit.concept!.name))
        cases.add(caseId);
    }
    return [...cases].sort();
  }
  return {inventory:[...ids], selected:[...selected], matches};
}

type Row = {flag:string; status:string; caseId?:string; candidates?:string[]; selectedCandidates?:string[]};
export function preview(rootPath:string, pairs:string[] = []) {
  if (!isAbsolute(rootPath) || !rootPath.trim()) throw Error('Specify one absolute --policy directory.');
  const root = resolve(rootPath);
  local(root,true);
  if (root!==realpathSync(root)) throw Error('Use the physical policy directory, with no redirected paths.');
  const records = storeSnapshot(root);
  const checked = readFlagCaseRequirements(root);
  if (!checked.ok) throw Error(checked.reason);
  const {flags,warning} = loadFlags(byName(root),{checkCaseLinks:true});
  if (warning || flags.length!==records.size) throw Error(warning || 'Flag store changed.');
  const {inventory,selected,matches} = policyCases(root);
  const requested = new Map<string,string>();
  for (const pair of pairs) {
    const [id,target,...rest] = pair.split('=');
    if (!id || !target || rest.length || requested.has(id)) throw Error('Expected one --link FLAG_ID=CASE_ID per flag.');
    requested.set(id,target);
  }
  const changes = new Map<string,string>();
  const rows:Row[] = flags.map(flag=>{
    const name=flag.id+'.json', text=records.get(name);
    if (text===undefined) throw Error('Flag filename changed: '+name);
    validateRecord(flag,text);
    const existing=flag.fields[MV_CASE_ID_FIELD];
    if (existing) return {flag:flag.id,status:'already-linked',caseId:existing};
    if (flag.category!=='validation') return {flag:flag.id,status:'extraction'};
    if (flag.anchor.scope==='library' || (flag.anchor.scope==='decision' && !flag.anchor.occurrenceKey))
      return {flag:flag.id,status:'broad-anchor'};
    const candidates=matches(flag), selectedCandidates=candidates.filter(id=>selected.includes(id));
    const explicit=requested.get(flag.id);
    const info={flag:flag.id,candidates,selectedCandidates};
    if (!explicit && selectedCandidates.length && (flag.editRequest || !isOpen(flag)))
      return {...info,status:'explicit-only'};
    const caseId=explicit ?? (candidates.length===1 ? selectedCandidates[0] : undefined);
    if (!caseId) return {...info,status:!candidates.length?'no-match':candidates.length>1?'ambiguous':'outside-selection'};
    if (!selectedCandidates.includes(caseId)) throw Error('Requested case is not a matching MV case for '+flag.id);
    requested.delete(flag.id);
    const linked=linkCase(flag,caseId,selected,flags);
    let next=text;
    for (const field of [MV_CASE_ID_FIELD,MV_CASE_ADDED_FIELD]) {
      const formattingOptions={insertSpaces:true,tabSize:2,eol:text.includes('\r\n')?'\r\n':'\n'};
      if (linked.fields[field]) next=applyEdits(next,modify(next,['fields',field],linked.fields[field],{formattingOptions}));
    }
    changes.set(name,next);
    return {...info,status:explicit?'explicit':'unique',caseId};
  });
  if (requested.size) throw Error('Unknown, already linked or ineligible flag: '+[...requested.keys()].join(', '));
  const review=digest(JSON.stringify([root,inventory,selected,[...records],rows]));
  return {root,records,changes,report:{policy:root,review,inventory:inventory.length,selected:selected.length,planned:changes.size,rows}};
}

// Check the entire policy again before writing. Files are atomic individually, a batch is not.
export function apply(plan:ReturnType<typeof preview>,review:string,written:string[]) {
  const {root,changes,records}=plan;
  if (review!==plan.report.review) throw Error('Preview changed. Run the dry run again before applying.');
  for (const [name,next] of changes) {
    const path=join(byName(root),name), temp=path+'.'+randomUUID()+'.tmp';
    const current=storeSnapshot(root);
    if (current.size!==records.size || [...records].some(([n,text])=>current.get(n)!==text))
      throw Error('Flags changed. Run the dry run again.');
    const st=local(path,false);
    const fd=openSync(temp,'wx',st.mode);
    try {
      try { writeFileSync(fd,next); } finally { closeSync(fd); }
      local(path,false);
      if (read(path)!==records.get(name)) throw Error('Concurrent edit to '+name);
      renameSync(temp,path);
    } catch (error) {
      try { unlinkSync(temp); }
      catch (cleanup) { throw Error(String(error)+'; failed to remove '+temp+': '+String(cleanup)); }
      throw error;
    }
    written.push(name);
    records.set(name,next);
  }
}

export function run(args:string[], written:string[]) {
  const {values} = parseArgs({args,strict:true,allowPositionals:false,options:{
    policy:{type:'string',multiple:true},link:{type:'string',multiple:true},apply:{type:'string',multiple:true}
  }});
  if (values.policy?.length!==1 || (values.apply && values.apply.length!==1))
    throw Error('Usage: link-mv-flags --policy ABSOLUTE_POLICY_DIR [--link FLAG_ID=CASE_ID]... [--apply REVIEW_HASH]');
  const plan=preview(values.policy[0],values.link);
  if (values.apply) apply(plan,values.apply[0],written);
  return {...plan.report,mode:values.apply?'apply':'preview',written};
}

if (typeof module!=='undefined' && require.main===module) {
  const written:string[]=[];
  try { console.log(JSON.stringify(run(process.argv.slice(2),written),null,2)); }
  catch (err) { console.error(JSON.stringify({error:err instanceof Error ? err.message : String(err),written})); process.exitCode=1; }
}
