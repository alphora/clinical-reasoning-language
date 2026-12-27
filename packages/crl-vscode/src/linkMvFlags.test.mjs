// REFACTOR:grounded: the deployment utility may change only reviewed flag links in one policy.
import {afterEach,expect,it,vi} from 'vitest';
import {cpSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,realpathSync,rmSync,symlinkSync,writeFileSync,renameSync} from 'node:fs';
import * as routes from './executionRoutes';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {qaEditFlagId} from '@smile-digital-health/crl';
import {apply,preview,run} from '../../../scripts/link-mv-flags.ts';

vi.mock('node:fs',async importOriginal=>{
 const fs=await importOriginal();
 return {...fs,writeFileSync:vi.fn(fs.writeFileSync)};
});

const base=fileURLToPath(new URL('../test/fixtures/canonical-terminal/',import.meta.url));
const demo=fileURLToPath(new URL('../../../examples/bleph-medical-validation/',import.meta.url));
const roots=[];
const read=p=>readFileSync(p,'utf8');
const json=p=>JSON.parse(read(p));
const put=(p,o)=>writeFileSync(p,JSON.stringify(o,null,2)+'\n');
const store=root=>join(root,'src/medical-validation/flags');
const file=(root,id='old')=>join(store(root),id+'.json');
const flag={schemaVersion:1,id:'old',category:'validation',tag:'validation-concern',gist:'test',
 status:'open',createdAt:'2026-07-23T09:01:00Z',fields:{kind:'original',unknown:{n:7}},
 anchor:{scope:'concept',library:'Canonical Local',name:'Ready',label:'Ready'},extension:[1,'two']};
function temporary() {
 const root=realpathSync(mkdtempSync(join(tmpdir(),'crl-mv-link-')));
 roots.push(root);return root;
}
afterEach(()=>{for(const dir of roots.splice(0))rmSync(dir,{recursive:true,force:true});});
function fixture() {
 const root=temporary();
 for(const d of ['src/crl','src/cel/mv','src/medical-validation/flags'])mkdirSync(join(root,d),{recursive:true});
 cpSync(join(base,'package.json'),join(root,'package.json'));
 cpSync(join(base,'policy.crl'),join(root,'src/crl/policy.crl'));
 const cel=read(join(base,'cases.cel')).split('case "both":')[0].replace('case "one":','case "one":\n- id is "one".');
 writeFileSync(join(root,'src/cel/mv/one.cel'),cel);
 put(file(root),flag);return root;
}

it('requires exactly one policy and a fresh preview for that physical policy',()=>{
 const a=fixture(), b=fixture();
 for(const args of [[],['--all'],['--policy','.'],['--policy',a,'--policy',b],['--policy',join(a,'src')]])
   expect(()=>run(args,[])).toThrow();
 const original=read(file(a)), args=['--policy',a];
 const report=run(args,[]);
 expect(report.planned).toBe(1);
 expect(read(file(a))).toBe(original);
 expect(()=>run(['--policy',b,'--apply',report.review],[])).toThrow(/Preview/);
 expect(run([...args,'--apply',report.review],[]).written).toEqual(['old.json']);
 expect(read(file(a))).toBe(JSON.stringify({...flag,fields:{...flag.fields,'mv-case-id':'one'}},null,2)+'\n');
 expect(read(file(b))).toBe(original);
 expect(run(args,[]).planned).toBe(0);
});
it('keeps all candidate IDs, including hidden examples, and supports a reviewed pair',()=>{
 const root=temporary();
 cpSync(join(demo,'package.json'),join(root,'package.json'));
 for(const dir of ['src/crl','src/cel'])cpSync(join(demo,dir),join(root,dir),{recursive:true});
 mkdirSync(store(root),{recursive:true});
 const f=json(file(demo,'mv-ptosis-demo'));delete f.fields['mv-case-id'];put(file(root,f.id),f);
 mkdirSync(join(root,'src/medical-validation/case-examples'),{recursive:true});
 const list=join(root,'src/medical-validation/case-examples/selected.json');
 put(list,{schemaVersion:1,caseIds:['ptosis-mrd-met']});
 const report=preview(root).report;
 expect(report.rows[0]).toMatchObject({status:'ambiguous',selectedCandidates:['ptosis-mrd-met']});
 expect(report.planned).toBe(0);
 expect(()=>preview(root,[f.id+'=ptosis-photos-unmet'])).toThrow(/matching MV case/);
 const pair=f.id+'=ptosis-mrd-met';
 const plan=preview(root,[pair]);
 put(list,{schemaVersion:1,caseIds:['ptosis-mrd-met','ptosis-photos-unmet']});
 expect(()=>run(['--policy',root,'--link',pair,'--apply',plan.report.review],[])).toThrow(/Preview/);
 const original=read(list);
 const next=preview(root,[pair]);
 apply(next,next.report.review,[]);
 expect(json(file(root,f.id)).fields['mv-case-id']).toBe('ptosis-mrd-met');
 expect(read(list)).toBe(original);
},30000);
it('links wording requests and resolved records only by explicit choice, retaining proven automatic ownership',()=>{
 const root=fixture();
 const target={kind:'question',file:'src/crl/policy.crl',library:'Canonical Local',concept:'Ready'};
 const request={kind:'question-edit',target,before:{text:'Ready?',description:''},desired:{text:'Ready now?',description:''}};
 const edit={...flag,schemaVersion:2,id:qaEditFlagId(target),tag:request.kind,status:'approved',editRequest:request};
 put(file(root,edit.id),edit);
 const prior={...flag,id:'prior',fields:{'mv-case-id':'one','mv-case-added':'true'}};
 put(file(root,prior.id),prior);
 put(file(root),{...flag,status:'resolved'});
 const previous=read(file(root,prior.id)), initial=preview(root);
 expect(initial.report.rows.filter(r=>r.status==='explicit-only')).toHaveLength(2);
 expect(initial.changes.size).toBe(0);
 const plan=preview(root,[edit.id+'=one','old=one']);
 apply(plan,plan.report.review,[]);
 expect(json(file(root)).status).toBe('resolved');
 expect(json(file(root,edit.id))).toEqual({...edit,fields:{...edit.fields,...prior.fields}});
 expect(read(file(root,prior.id))).toBe(previous);
});
it('does not reinterpret extraction, global, orphaned or already linked flags',()=>{
 const root=fixture();
 for(const f of [{...flag,category:'extraction'},{...flag,anchor:{scope:'library',name:'L',label:'L'}},
  {...flag,anchor:{...flag.anchor,entityId:'retired'}},{...flag,fields:{'mv-case-id':'one'}}]){
  put(file(root),f);expect(preview(root).changes.size).toBe(0);
 }
 for(const f of [{...flag,status:'invalid'},{...flag,anchor:{...flag.anchor,entityId:5}},{...flag,fields:{'mv-case-id':'k1'}},
  {...flag,fields:{'mv-case-added':'true'}},{...flag,id:'wrong-filename'}]){
  put(file(root),f);expect(()=>preview(root)).toThrow();
 }
});
it('rejects an intervening edit, a redirected store and malformed files before writing',()=>{
 const root=fixture(), plan=preview(root);
 put(file(root),{...flag,gist:'Changed'});
 expect(()=>apply(plan,plan.report.review,[])).toThrow(/changed/i);
 expect(json(file(root)).gist).toBe('Changed');
 writeFileSync(file(root),'{');
 expect(()=>preview(root)).toThrow();
 put(file(root),flag);
 const outside=join(temporary(),'elsewhere');
 renameSync(store(root),outside);
 symlinkSync(outside,store(root),process.platform==='win32'?'junction':'dir');
 expect(()=>preview(root)).toThrow(/local/);
 expect(json(join(outside,'old.json'))).toEqual(flag);
});
it('can resume with a fresh preview after only the first file was written',()=>{
 const root=fixture();
 put(file(root,'second'),{...flag,id:'second'});
 const first=preview(root);
 expect(first.changes.size).toBe(2);
 writeFileSync(file(root),first.changes.get('old.json'));
 const current=read(file(root)), next=preview(root);
 expect([...next.changes.keys()]).toEqual(['second.json']);
 apply(next,next.report.review,[]);
 expect(read(file(root))).toBe(current);
 expect(preview(root).changes.size).toBe(0);
});
it('refuses an incomplete route inventory and removes a failed temporary write',()=>{
 const root=fixture(), original=read(file(root));
 const spy=vi.spyOn(routes,'executionRoutes').mockReturnValueOnce([]);
 try { expect(()=>preview(root)).toThrow(/No unambiguous route/); }
 finally { spy.mockRestore(); }
 const plan=preview(root);
 writeFileSync.mockImplementationOnce(()=>{throw Error('test write failed');});
 expect(()=>apply(plan,plan.report.review,[])).toThrow(/test write failed/);
 expect(readdirSync(store(root))).toEqual(['old.json']);
 expect(read(file(root))).toBe(original);
});
