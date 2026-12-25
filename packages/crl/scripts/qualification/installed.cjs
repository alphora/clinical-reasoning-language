'use strict';
// Run from the repository, but execute only the separately installed npm package.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createRequire}=require('node:module'),{execFileSync}=require('node:child_process');
const {Readable}=require('node:stream'),{pipeline}=require('node:stream/promises');
const [packageArg,outArg,archiveArg]=process.argv.slice(2);
assert(packageArg&&outArg&&archiveArg,'Usage: installed.cjs INSTALLED_PACKAGE OUT ARCHIVE');
const pkg=fs.realpathSync(packageArg),out=path.resolve(outArg),archive=path.resolve(archiveArg),repo=path.resolve(__dirname,'../../../..');
assert(!pkg.startsWith(repo+path.sep),'Install the package outside the source checkout');
const load=createRequire(path.join(pkg,'package.json')),hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const objects=x=>!x||typeof x!=='object'?[]:[x,...Object.values(x).flatMap(v=>Array.isArray(v)?v.flatMap(objects):objects(v))];
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'qualification-started.json'),JSON.stringify({startedAt:new Date().toISOString(),packagePath:pkg}),{flag:'wx'});
const receipt={passed:false,packagePath:pkg,packageVersion:load('./package.json').version,archiveSha256:hash(fs.readFileSync(archive)),sourceCommit:process.env.GITHUB_SHA||null,artifactMode:process.env.RELEASE_TAG?'release-asset':'source-build',releaseTag:process.env.RELEASE_TAG||null,platform:process.platform,stages:[]};
const save=()=>fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(receipt,null,2));
const stage=name=>{receipt.stages.push(name);save();console.log(name+' passed');};save();
async function main(){
 assert.equal(receipt.packageVersion,read(path.join(repo,'packages/crl/package.json')).version);
 const expected= require(path.join(repo,'packages/crl/dist/authoring-kit')).getAuthoringKit();
 const installed=load('./dist/authoring-kit').getAuthoringKit();assert.deepEqual(installed,expected);assert(installed.audit.contentMatchesAudit);
 receipt.kit={schema:installed.schemaVersion,hash:installed.contentHash,audit:installed.audit};stage('installed kit identity');
 // Bind source lifecycle controls to the actual installed runtime bytes.
 receipt.runtimeFiles={};
 for(const relative of [...['session','nativeWorker','ownedProcess','driver','runtimeFingerprint','produce','runProducer','spawn','batchEvidence','nativeOutput','nativeWorkerOwner','runtimePreparation','runtimeContext','runtimeIdentity'].map(n=>'results/'+n+'.js'),'results/batch-evidence.schema.json',...['ApplyDriver.class','ApplyDriver.java','ApplyWorker.class','ApplyWorker.java','DtrDriver.java','DtrDriver$NextService.class','DtrDriver$NoForm.class','DtrDriver$PackageService.class','DtrDriver.class','ApplyDriver.build.json','windows-owned-process.ps1'].map(n=>'results/driver/'+n)]){
  const bytes=fs.readFileSync(path.join(pkg,'dist',relative));
  assert.deepEqual(bytes,fs.readFileSync(path.join(repo,'packages/crl/dist',relative)),relative+' differs from source controls');
  receipt.runtimeFiles[relative]=hash(bytes);
 }
 stage('installed lifecycle runtime identity');
 const engineSource=load('./dist/results/spawn').ENGINE_JAR_SOURCE;
 const home=path.join(out,'home'),jar=path.join(home,engineSource.cacheRelativePath);fs.mkdirSync(path.dirname(jar),{recursive:true});
 const response=await fetch(engineSource.url,{signal:AbortSignal.timeout(180000)});assert(response.ok,'Engine HTTP '+response.status);
 await pipeline(Readable.fromWeb(response.body),fs.createWriteStream(jar));assert.equal(hash(fs.readFileSync(jar)),engineSource.sha256);
 const engine={path:jar,sha256:engineSource.sha256};const engineFile=path.join(out,'engine.json');fs.writeFileSync(engineFile,JSON.stringify(engine));
 receipt.engine={...engineSource,path:jar};receipt.driverSha256=hash(fs.readFileSync(path.join(pkg,'dist/results/driver/ApplyDriver.class')));receipt.workerSha256=hash(fs.readFileSync(path.join(pkg,'dist/results/driver/ApplyWorker.class')));stage('pinned engine download');
 const env={...process.env,HOME:home,USERPROFILE:home,CRL_ENABLE_RESULTS:'1',CRL_TEST_PACKAGE:pkg,CRL_TEST_ENGINE:engineFile};
 const {Client}=load('@modelcontextprotocol/sdk/client/index.js'),{StdioClientTransport}=load('@modelcontextprotocol/sdk/client/stdio.js');
 const server=path.join(pkg,'dist/cli/run-mcp-server.js'),{pinnedFiles,verifyProbe,verifyBoundIndex,contextNegativeControls,prepareCatalogProof,verifyConsumedCatalog}=require('./runtime-context.cjs');
 const trustedFiles=pinnedFiles(path.join(pkg,'dist/results'),server),javaExe=path.join(process.env.JAVA_HOME,'bin',process.platform==='win32'?'java.exe':'java');
 const client=new Client({name:'remote-installed-qualification',version:'1'}),transport=new StdioClientTransport({command:process.execPath,args:[path.join(pkg,'dist/cli/run-mcp-server.js')],env,stderr:'pipe'});
 const log=fs.createWriteStream(path.join(out,'mcp-stderr.log'));transport.stderr?.pipe(log);
 const wireCall=async(label,name,args,timeout=120000)=>{const request={name,arguments:args};fs.writeFileSync(path.join(out,label+'-request.json'),JSON.stringify(request,null,2),{flag:'wx'});const r=await client.callTool(request,undefined,{timeout});fs.writeFileSync(path.join(out,label+'-mcp.json'),JSON.stringify(r,null,2),{flag:'wx'});return r;};
 let callIndex=0;const call=async(name,args,timeout=120000)=>{const r=await wireCall('call-'+(++callIndex)+'-'+name,name,args,timeout);assert(!r.isError,JSON.stringify(r));return JSON.parse(r.content.find(x=>x.type==='text').text);};
 try{
  await client.connect(transport,{timeout:120000});
  const k=await call('authoring_kit',{view:'full'});const {view,complete,fullContentHash,...canonical}=k;assert.equal(complete,true);assert.equal(fullContentHash,installed.contentHash);assert.deepEqual(canonical,JSON.parse(JSON.stringify(installed))); // Compare the JSON wire shape; undefined properties are omitted.
  const names=(await client.listTools()).tools.map(x=>x.name).sort();assert.deepEqual(names,read(path.join(__dirname,'expected-tools.json')).sort());receipt.tools=names;stage('installed MCP kit and inventory');
  const fixture=path.join(out,'preview');fs.cpSync(path.join(repo,'packages/crl/src/cre/tests/fixtures/condition-status'),fixture,{recursive:true});
  for(const tool of ['run_decision','render_scenario']){const r=await call(tool,{path:path.join(fixture,'cases.cel')});fs.writeFileSync(path.join(out,tool+'.json'),JSON.stringify(r,null,2));assert.equal(r.caseCount,3);assert.equal(r.passCount,3);assert.equal(r.failCount,0);assert.equal(r.errorCount,0);}stage('three generic preview cases');
  const native=path.join(out,'native');fs.cpSync(path.join(__dirname,'fixtures/native'),native,{recursive:true});
  await call('emit_crl',{path:path.join(native,'src/crl/policy.crl'),out:native});const catalogPins=prepareCatalogProof(native,path.join(pkg,'dist/cql-emitter/catalog'));
  const challenge=crypto.randomUUID(),probeWire=await wireCall('runtime-context','native_runtime_context',{challenge,caseTimeoutMs:120000});
  assert(!probeWire.isError);const probe=JSON.parse(probeWire.content.find(x=>x.type==='text').text);
  const pins={challenge,files:trustedFiles,engineSha:engineSource.sha256,version:receipt.packageVersion,javaExe,enginePath:jar,bounds:{maxHeapMb:1024,batchTimeoutMs:120000,maxCapturedBytes:1<<20}};const expectedRuntimeContext=verifyProbe(probe,pins);
  const driftFile=path.join(pkg,'dist/results','__qualification-drift.js');assert(!fs.existsSync(driftFile));
  try{fs.writeFileSync(driftFile,'// qualification-owned drift control\n');const bad=await wireCall('runtime-drift-refusal','native_runtime_context',{challenge:'drift-control',caseTimeoutMs:120000});assert(bad.isError);assert.match(JSON.parse(bad.content.find(x=>x.type==='text').text).reason,/Runtime files changed/);}
  finally{fs.unlinkSync(driftFile);}
  const mismatch=await wireCall('runtime-mismatch-refusal','emit_results',{celPath:path.join(native,'src/cel/mv/cases.cel'),crlPath:path.join(native,'src/crl/policy.crl'),useCase:'prior-auth',caseTimeoutMs:120000,expectedRuntimeContext:{...expectedRuntimeContext,executionSha256:'f'.repeat(64)}});
  assert(mismatch.isError);assert(!fs.existsSync(path.join(native,'tests/results/questionnaire-manifest-mv.json')),'mismatch cannot publish results');
  const r=await call('emit_results',{expectedRuntimeContext,celPath:path.join(native,'src/cel/mv/cases.cel'),crlPath:path.join(native,'src/crl/policy.crl'),useCase:'prior-auth',caseTimeoutMs:120000,evidenceRoot:path.join(out,'native-evidence')},300000);
  fs.writeFileSync(path.join(out,'native-mcp.json'),JSON.stringify(r,null,2));assert(r.ok,JSON.stringify(r));assert.equal(r.failed,0);assert.equal(r.engineJar.defaulted,true);assert.equal(path.resolve(r.engineJar.path),path.resolve(jar));
  const manifest=read(r.manifestPath);assert.equal(manifest.cases.length,2);assert.equal(manifest.provenance.producerJarSha256,engineSource.sha256);
  assert.deepEqual(manifest.cases.map(c=>c.caseName).sort(),['Answered','Unanswered']);
  for(const c of manifest.cases){
   assert.equal(c.state,'generated');assert(!c.cleanupUncertain);
   // Batch emission persists Q/QR, not action dispositions. The session controls
   // below assert native actions from the complete returned Parameters.
   const resources=c.artifacts.map(a=>{const file=path.resolve(native,a.path);assert(file.startsWith(native+path.sep));const bytes=fs.readFileSync(file);assert.equal(hash(bytes),a.sha256);return JSON.parse(bytes);});
   const qs=resources.filter(x=>x.resourceType==='Questionnaire'),qrs=resources.filter(x=>x.resourceType==='QuestionnaireResponse');assert.equal(qs.length,1);assert.equal(qrs.length,1);
   assert.equal(qrs[0].questionnaire,qs[0].url);
   const items=objects(qs[0]).filter(x=>x.linkId&&x.type&&!['group','display'].includes(x.type));assert.equal(items.length,1);assert.equal(items[0].type,'boolean');
   const answers=objects(qrs[0]).filter(x=>x.linkId===items[0].linkId&&x.definition===items[0].definition);assert.equal(answers.length,1);
   if(c.caseName==='Answered')assert.deepEqual(answers[0].answer,[{valueBoolean:true}]);else assert(!answers[0].answer?.length);
  }
  assert.equal(r.workerPool.nativeCalls,2);assert.equal(r.evidence.complete,true);
  const evidenceBytes=fs.readFileSync(r.evidence.indexPath);assert.equal(hash(evidenceBytes),r.evidence.sha256);const evidence=JSON.parse(evidenceBytes);
  const {verifyBatchEvidence,negativeControls}=require('./batch-evidence.cjs');
  receipt.catalogIntegrity=verifyConsumedCatalog(path.dirname(r.evidence.indexPath),evidence,catalogPins);
  verifyBoundIndex(evidence,probe);const contextControls=contextNegativeControls(probe,pins,evidence);
  const verified=verifyBatchEvidence(path.dirname(r.evidence.indexPath),evidence,manifest,engineSource.sha256);
  const controls=negativeControls(path.dirname(r.evidence.indexPath),evidence,manifest,engineSource.sha256,path.join(out,'evidence-negative-controls'));
  fs.writeFileSync(path.join(out,'evidence-negative-controls.json'),JSON.stringify(controls,null,2));
  const retryWire=await wireCall('retry','emit_results',{celPath:path.join(native,'src/cel/mv/cases.cel'),crlPath:path.join(native,'src/crl/policy.crl'),useCase:'prior-auth',caseTimeoutMs:120000,retryFailed:true,expectedRuntimeContext,evidenceRoot:path.join(out,'retry-unavailable')},300000);
  assert.equal(retryWire.isError,true);const retry=JSON.parse(retryWire.content.find(x=>x.type==='text').text);fs.writeFileSync(path.join(out,'retry-decoded.json'),JSON.stringify(retry,null,2));assert(retry.ok);assert.equal(retry.failed,0);assert.equal(retry.workerPool.nativeCalls,0);assert.equal(retry.evidence.complete,false);
  const retained=read(retry.evidence.indexPath);assert(retained.cases.every(c=>c.captureState==='unavailable'&&c.evaluation.reused&&!c.native));
  receipt.runtimeContext={verified:true,probeReceiptSha256:hash(fs.readFileSync(path.join(out,'runtime-context-mcp.json'))),...expectedRuntimeContext,clinicalProbeCalls:0,negativeControls:contextControls};
  receipt.rawEvidence={originalNativeCalls:2,retryNativeCalls:0,...verified,negativeControls:controls.map(c=>c.name),indexSha256:r.evidence.sha256};
  stage('installed MCP native evidence and no-replay retry');
 }finally{await client.close();log.end();}
 for(const [script,count] of [['session',6],['typed',4]]){
  const target=path.join(out,script),logFile=fs.openSync(path.join(out,script+'.log'),'w');
  try{execFileSync(process.execPath,[path.join(__dirname,script+'.cjs'),target],{env,stdio:['ignore',logFile,logFile],timeout:script==='session'?780000:540000});}finally{fs.closeSync(logFile);}
  const result=read(path.join(target,'verification.json'));assert(result.passed);assert.equal(result.rows.length,count);
  const pids=result.rows.map(row=>row.runtime?.workerPid);assert(pids.every(pid=>Number.isSafeInteger(pid)&&pid>0));assert.equal(new Set(pids).size,1,script+' must reuse its installed worker');
  receipt[script+'WorkerPid']=pids[0];stage(script+' native steps');
 }
 // REFACTOR:grounded - qualify changed emitter transport through the actual
 // installed core, including both physical owners and native returned-pair clears.
 const retentionOut=path.join(out,'retention-owners'),retentionLog=fs.openSync(path.join(out,'retention-owners.log'),'w');
 try{execFileSync(process.execPath,[path.join(__dirname,'../native-acceptance/retention-owners.cjs'),retentionOut],{
  env:{...env,CRL_RETENTION_CORE_ROOT:pkg},stdio:['ignore',retentionLog,retentionLog],timeout:300000});}finally{fs.closeSync(retentionLog);}
 const retention=read(path.join(retentionOut,'summary.json'));assert(retention.passed);assert.equal(retention.rows.length,8);
 assert(retention.rows.every(row=>row.runtime.packageVersion===receipt.packageVersion&&row.runtime.engineSha256===engineSource.sha256));
 receipt.retention={passed:true,steps:8,owners:[...new Set(retention.rows.map(row=>row.owner))]};stage('Root and Interface native retention steps');
 receipt.passed=true;save();
}
main().catch(e=>{receipt.error=String(e.stack||e);save();console.error(e);process.exitCode=1;});
