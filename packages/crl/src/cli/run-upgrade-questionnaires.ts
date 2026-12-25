#!/usr/bin/env node
// REFACTOR:grounded. Explicit local projects only. A staged run never replaces a policy.
import { upgradeQuestionnaires } from '../results/upgradeQuestionnaires';
import { shutdownProducer } from '../results/produce';
import { installNativeSignals } from './nativeSignals';

const usage='crl-upgrade-questionnaires --project <policy> [--project <policy> ...] [--stage]';
async function main(args:string[]) {
  if(args.includes('--help')) { console.log(usage);return; }
  const projects=new Set<string>();
  let stage=false;
  for(let i=0;i<args.length;i++) {
    if(args[i]==='--stage') stage=true;
    else if(args[i]==='--project' && args[i+1] && !args[i+1].startsWith('--')) projects.add(args[++i]);
    else throw Error(usage);
  }
  if(!projects.size) throw Error(usage);
  const lifecycle=installNativeSignals();
  for(const project of projects) {
    if(lifecycle.interrupted) break;
    try { console.log(JSON.stringify(await upgradeQuestionnaires(project,stage))); }
    catch(error) {
      console.error(JSON.stringify({project,state:'failed',error:String(error)}));
      process.exitCode=1;
    }
  }
}
void main(process.argv.slice(2)).catch(error=>{
  console.error(String(error));process.exitCode=1;
}).finally(()=>shutdownProducer());
