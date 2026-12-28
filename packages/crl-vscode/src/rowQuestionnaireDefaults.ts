// REFACTOR:grounded: the case owns its facts and, for list policies, the pair generated with those facts.
import {resolveCelSuite,emitCelSuite,buildProducerInputs,openSavedCases,suiteResultsManifestPath,
  type ScenarioViewModel,type CaseLists,type CelSuite} from '@smile-digital-health/crl';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import type {InitialState,Fhir,InteractiveResult} from './interactiveQuestionnaire';
import {savedCanonicalDisplay} from './canonicalDisplay';

export interface SavedDefault {
  handoff?: Pick<InteractiveResult, 'canonicalDisplays' | 'verifiedHandoff'>;
  dtr:boolean;
  terminal:boolean;
  q:Fhir;
  qr:Fhir;
  planId:string;
  sourceSha256:string;
  executionSha256:string;
  /** Verify the loaded case independently of other cases entering or leaving review. */
  matches:()=>boolean;
}

type CaseInput=ReturnType<typeof buildProducerInputs>['inputs'][number];
function initialState(input:CaseInput):InitialState {
  return {id:'row-default:'+JSON.stringify([input.sourceFile,input.caseId,input.compartmentDir]),label:input.caseName,
    subject:input.subjectReference,bundle:{resourceType:'Bundle',type:'collection',entry:input.resources.map(resource=>({resource:resource.body}))}};
}

function resultStamp({projectRoot:root,files}:CelSuite):string {
  const digest=createHash('sha256');
  // A frozen ID can survive a change to its facts. Include the physical sources even
  // when an edit races the VS Code watcher or leaves the lists and manifest unchanged.
  const paths=new Set(['package.json','src/cel/mv/default.json'].map(file=>join(root,file)));
  for(const file of files) {
    paths.add(file.path);
    if(!file.graph.resolvedLibraryPaths?.size)throw Error("Cannot check the policy sources for "+file.sourceFile);
    for(const source of file.graph.resolvedLibraryPaths)paths.add(source);
  }
  for(const path of paths) {
    const bytes=readFileSync(path);
    digest.update(JSON.stringify([path,bytes.length])).update(bytes);
  }
  return digest.digest('hex');
}

/** Reuse the manifest and definition snapshot. Each load checks its own saved pair. The watcher invalidates this object before debouncing the UI. */
export class SavedRowDefaults {
  private cache?: {root:string; stamp:string; index:ReturnType<typeof openSavedCases>};
  invalidate(){ this.cache=undefined; }
  // REFACTOR:grounded: search and form loading share a snapshot, never a global eligibility verdict.
  inventory(suite:CelSuite) {
    const root=suite.projectRoot,stamp=resultStamp(suite);
    if(this.cache?.root!==root || this.cache.stamp!==stamp || !this.cache.index.current()) {
      this.cache={root,stamp,index:openSavedCases(suite)};
    }
    return this.cache;
  }
  load(cel:string,scenario:ScenarioViewModel,rendered:CaseLists) {
    const selected=resolveCelSuite(cel,"regression");
    if(!selected.ok)throw Error(selected.diagnostics.map(d=>d.message).join('; '));
    const {caseLists,projectRoot:root}=selected.suite;
    const id=scenario.case.caseId;
    if(!id || !caseLists || JSON.stringify(caseLists)!==JSON.stringify(rendered) || !caseLists.selected.includes(id)) {
      throw Error("The review list changed. Select the case again.");
    }
    if(!existsSync(join(root,suiteResultsManifestPath("regression")))) {
      throw Error('Install the verified regression results before opening this saved form.');
    }
    const {index,stamp}=this.inventory(selected.suite);
    const {input,q,qr,identity,dtr,terminal,canonicalHandoff}=index.load(id);
    if(input.sourceFile!==scenario.case.sourceFile || input.caseName!==scenario.case.name ||
        input.compartmentDir!==scenario.compartmentDir) {
      throw Error("The saved form does not match the selected case.");
    }
    const matches=()=>{
      try {
        // Re-enumerate membership too. A newly added file can duplicate an ID
        // without touching any of the original files.
        const latest=resolveCelSuite(root,"regression");
        if(!latest.ok || !latest.suite.caseLists?.selected.includes(id) || resultStamp(latest.suite)!==stamp)return false;
        // REFACTOR:grounded: a valid replacement for this pair retires the old answers.
        return this.inventory(latest.suite).index.load(id).identity===identity;
      } catch {return false;}
    };
    // REFACTOR:grounded. A typed case action supplies a label, never a completion exemption.
    const display=savedCanonicalDisplay(scenario);
    const handoff=display && {canonicalDisplays:{0:display}, verifiedHandoff:
      scenario.produced.length===1 && scenario.produced[0].recommendation===canonicalHandoff?.target};
    const saved:SavedDefault={q,qr,dtr,terminal,handoff,planId:index.planDefinitionId,sourceSha256:index.definitionClosureSha256,
      executionSha256:index.executionDefinitionClosureSha256,matches};
    return {initial:initialState(input),saved,current:matches};
  }
}

export function rowQuestionnaireDefaults(cel:string,scenario:ScenarioViewModel,clock:Date):InitialState {
  if(!scenario.compartmentDir)throw new Error('The selected row has no emitted patient compartment.');
  const selected=resolveCelSuite(cel);
  if(!selected.ok)throw new Error(selected.diagnostics.map(d=>d.message).join('; '));
  if(selected.suite.caseLists)throw Error('Open the saved case from the current review list.');
  const emitted=emitCelSuite(selected.suite,clock).result;
  if(emitted.diagnostics.some(d=>d.severity==='error'))throw new Error('Cannot load row defaults: '+emitted.diagnostics.filter(d=>d.severity==='error').map(d=>d.message).join('; '));
  const built=buildProducerInputs(emitted);
  const matches=built.inputs.filter(input=>input.compartmentDir===scenario.compartmentDir&&
    (scenario.case.sourceFile===undefined||input.sourceFile===scenario.case.sourceFile)&&(scenario.case.caseId===undefined||input.caseId===scenario.case.caseId));
  if(matches.length!==1)throw new Error('The selected row does not have one source-matched case input.');
  return initialState(matches[0]);
}
