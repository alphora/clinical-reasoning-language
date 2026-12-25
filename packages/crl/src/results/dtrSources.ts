// REFACTOR:grounded. Host-only source identities from the same authored graph as
// the executable definitions. No change to shipped FHIR, CQL, or patient data.
import { normalizeEmissionMetadata } from '../fhir-emitter/metadata';
import { preparePublicationContext } from '../imports/preparePublicationContext';
import { publicationSourceResourceType } from '../emit/publicationSource';
import { terminologyMembers } from '../cel/sourceMembership';
import type { EmitCrlTwoLaneResult } from '../emit-two-lane';

// Keys are exact (resource type, system, code) triples. An empty owner means
// the declaration reads this fact without offering an editable question.
export type DtrSources = Record<string, string[]>;
const key=(type:string,system:string,code:string)=>JSON.stringify([type,system,code]);

export function dtrSources(emitted:EmitCrlTwoLaneResult):DtrSources {
  const graph=emitted.cql.graph;
  const result:DtrSources={};
  if (!graph.packageSnapshot) return result;
  const {canonicalBase,policyId,systemMaxLength}=normalizeEmissionMetadata(graph.packageSnapshot);
  if(!canonicalBase) return result;
  const {publications,rawFhirClosure,declarations}=preparePublicationContext(graph,{canonicalBase,policyId,systemMaxLength});
  const add=(type:string,c:{system:string;code:string},owner='')=>{
    const profiles=result[key(type,c.system,c.code)]??=[];
    if(!profiles.includes(owner)) profiles.push(owner);
  };
  for(const d of publications.descriptors) {
    if(d.localCode) add('Observation',d.localCode,d.profileUrl);
    for(const source of d.sources??[]) {
      if(source.kind==='ageToday'||source.kind==='patientGender') continue;
      for(const c of source.codes) add(publicationSourceResourceType(source),c,d.profileUrl);
    }
  }
  // Pre-reduction records still emit a case-feature profile. Use its actual
  // canonical and fixed coding, never reconstruct either from the concept title.
  const owners=new Map<string,string>();
  for(const feature of emitted.fhir.resources) {
    if(feature.sourceKind!=='CaseFeature') continue;
    const sd=feature.resource as Record<string,any>;
    if(!sd.url) continue;
    owners.set(JSON.stringify([feature.sourceLibraryName,feature.sourceName]),sd.url);
    for(const e of sd.differential?.element??[]) {
      if(e.path!=='Observation.code') continue;
      for(const c of (e.patternCodeableConcept??e.fixedCodeableConcept)?.coding??[])
        if(c.system && c.code) add('Observation',c,sd.url);
    }
  }
  for(const lib of rawFhirClosure) for(const concept of lib.ast.statements) {
    if(concept.type!=='Concept' || concept.shapeReduction!==undefined) continue;
    const owner=owners.get(JSON.stringify([lib.name,concept.name]))??'';
    const def=concept.definition;
    const sources=def?.type==='CodedFromDefinition'
      ? [...concept.representations,{...def,conceptType:def.retrieveResourceType??concept.conceptType??'Observation'}]
      : concept.representations;
    for(const rep of sources) {
      const type=rep.conceptType;
      if(!type || !rep.terminologyName || type==='Patient') continue;
      const term=declarations.lookupTerminology(lib.filePath,rep.terminologyName,rep.location);
      // Use the same local members as CEL and the emitted FHIR expansion. A pure
      // referenced ValueSet has one stub code here, not every code of this type.
      const codes=term.kind==='hit' ? terminologyMembers(term.node,canonicalBase) : [];
      for(const c of codes) add(type,c,owner);
      if(!codes.length || (term.kind==='hit' && term.node.body.length>1 &&
          term.node.body.some(line=>line.type==='TerminologyValueset'))) {
        // An opaque ValueSet cannot prove membership. Preserve the source unless
        // we would need to drop it, in which case the shared-input check refuses.
        add(type,{system:'',code:''},owner);
      }
    }
  }
  return result;
}

export function dtrSourceProfiles(bindings:DtrSources,r:Record<string,any>):string[] {
  const value=r.resourceType==='MedicationRequest'?r.medicationCodeableConcept:r.code;
  const profiles=new Set<string>();
  for(const c of value?.coding??[]) {
    for(const owner of bindings[key(r.resourceType,c.system,c.code)]??[]) profiles.add(owner);
  }
  // A possible match can veto dropping a fact. It cannot identify an answer.
  const uncertain=bindings[key(r.resourceType,'','')]??[];
  if(uncertain.some(p=>!p || (!profiles.has(p) && !r.meta?.profile?.some((v:string)=>v.split('|')[0]===p))))
    profiles.add('');
  return [...profiles];
}
