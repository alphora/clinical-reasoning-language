// REFACTOR:grounded: the host owns case order, filters and the IDs valid for each rendered view.
import * as vscode from 'vscode';
import { randomUUID } from 'node:crypto';
import type { MvFlag } from '@smile-digital-health/crl';
import { chooseFocus, findExamples, matchesFilters, revealFilters, type CaseExample, type CaseFilters,
  type ListReset, type ReviewerRow, type ReviewerView } from './caseReviewer';
import { caseReviewerHtml } from './caseReviewerHtml';
import { isReviewState, type ReviewState } from './medicalValidationStore';

export const reviewerType='crlCockpit.caseReviewer';
export interface ReviewerHost {
  focus(id:string|undefined,terminalKey?:string,fromFlag?:boolean):void;
  verdict(id:string,value:ReviewState):boolean;
  flag(id:string,flag:MvFlag['id']):Promise<void>;
  edit(id:string,add:boolean):void;
  resetList(caseIds:readonly string[]):void;
  inventory():{examples:CaseExample[];eligible:Pick<ReadonlySet<string>,'has'>};
  layout():void;
}

export function createCaseReviewer(host:ReviewerHost) {
  let panel:vscode.WebviewPanel|undefined;
  let all:ReviewerRow[]=[], visible:ReviewerRow[]=[], focus:string|undefined;
  let advanceFrom:string|undefined;
  let filters:CaseFilters={outcome:'Met',review:'Open'};
  let token=randomUUID(), version=-1, ready=false, last='', message='', unavailable=false;
  let adHocId:string|undefined;
  let openFlag:string|undefined;
  let offers=new Set<string>();
  let confirming=false;
  let reset:ListReset|undefined;
  // REFACTOR:grounded: consent is only for the list the reviewer actually saw.
  async function confirmListChange(question:string,detail:string,action:string,apply:()=>void) {
    const view=panel, observed=token;
    if(!view || confirming)return;
    confirming=true;
    try {
      const choice=await vscode.window.showWarningMessage(question,{modal:true,detail},action);
      if(choice===action && panel===view && token===observed && !unavailable)apply();
    } finally {confirming=false;}
  }
  function post(content:unknown){ if(ready)void panel?.webview.postMessage(content); }
  function render(force=false, focusOnly=false, reveal=false) {
    const matches=all.filter(row=>matchesFilters(row,{...filters,review:'All'}));
    const reviewed=matches.filter(row=>matchesFilters(row,{...filters,review:'Reviewed'})).length;
    const view:ReviewerView={...filters,focus,openFlag,total:all.length,rows:visible,message,
      resetList:reset && ('disabled' in reset ? {enabled:false,title:reset.disabled}
        : {enabled:true,title:'Restore the default case list and keep cases with flags'}),
      counts:{Open:matches.length-reviewed,Reviewed:reviewed,All:matches.length}};
    // A flag can move between two filtered-out rows without changing any of the visible counts.
    const signature=JSON.stringify([version,view,reset]);
    if(!force && last===signature)return;
    last=signature;
    if(adHocId!==focus)adHocId=undefined;
    if(focusOnly){post({type:'focus',token,focus,adHoc:!!adHocId});return;}
    token=randomUUID();
    offers.clear();
    post({type:'view',token,view,adHoc:!!adHocId,reveal});
  }
  function select(id?:string, explicit=false, terminalKey?:string, fromFlag=false) {
    const before=focus;
    const row=all.find(entry=>entry.id===id);
    if(row)filters=revealFilters(row,filters);
    const previous=visible;
    visible=all.filter(item=>matchesFilters(item,filters));
    focus=row?.id??chooseFocus(previous,visible,advanceFrom??focus);
    advanceFrom=undefined;
    const reveal=!!terminalKey||fromFlag;
    render(reveal,false,reveal);
    if(fromFlag){
      // Re-show the row without reloading answers or moving to its terminal.
      if(focus!==before)host.focus(focus,undefined,true);
    }else if(terminalKey)host.focus(focus,terminalKey);
    else if(explicit||focus!==before)host.focus(focus);
  }
  function search(query:string,seq:number) {
    offers.clear();
    try {
      const {examples,eligible}=host.inventory();
      const selected=new Set(all.map(row=>row.id));
      const items=findExamples(examples,query).map(({id,title,description,result})=>{
        // REFACTOR:grounded: only ask for the matching row once.
        const available=eligible.has(id);
        if(available||selected.has(id))offers.add(id);
        return {id,title,description,result,selected:selected.has(id),available};
      });
      post({type:'matches',token,seq,items});
    }catch(error){post({type:'matches',token,seq,items:[],reason:String(error)});}
  }
  async function receive(msg:any) {
    if(msg?.type==='ready'){ready=true;render(true);return;}
    if(!msg || msg.token!==token || unavailable)return;
    if(confirming && (msg.type==='add'||msg.type==='remove'||msg.type==='resetList'))return;
    message='';
    try{
      if(msg.type==='search' && typeof msg.query==='string' && Number.isSafeInteger(msg.seq)){
        search(msg.query.slice(0,512),msg.seq);return;
      }
      if(msg.type==='filter'){
        if(msg.filter==='outcome'&&['Met','Unmet','All'].includes(msg.value))filters.outcome=msg.value;
        else if(msg.filter==='review'&&['Open','Reviewed','All'].includes(msg.value))filters.review=msg.value;
        else return;
        select();return;
      }
      if(msg.type==='resetList'){
        // Capture the host's complete list, even if filters leave no rows on screen.
        const plan=reset;
        if(plan && 'caseIds' in plan){
          const selected=new Set(all.map(row=>row.id));
          const additions=plan.caseIds.filter(id=>!selected.has(id));
          if(additions.length){
            const {eligible}=host.inventory();
            if(additions.some(id=>!eligible.has(id))){
              throw Error('A default case is unavailable for review. Your list has not changed.');
            }
          }
          await confirmListChange('Reset your review list?',plan.detail,'Reset list',()=>host.resetList(plan.caseIds));
        }
        return;
      }
      const id=msg.id;
      if(msg.type==='add'&&offers.has(id)){
        if(all.some(row=>row.id===id))select(id,true);
        else host.edit(id,true);
        return;
      }
      const row=visible.find(entry=>entry.id===id);
      if(!row)return;
      if(msg.type==='focus'){
        // A second click on this same grid may already be in flight. Focus alone
        // does not change which rows, flags or actions belong to this view.
        focus=id;
        advanceFrom=undefined;
        render(false,true);
        host.focus(id);
      }
      if(msg.type==='remove'&&!row.removeReason){
        if(row.origin==='default'){
          await confirmListChange('Remove this default case from your review list?',
            row.title+' ('+row.id+')\n\nYour saved verdict will be kept.','Remove',()=>host.edit(id,false));
        }else if(row.origin==='added')host.edit(id,false);
        return;
      }
      if(msg.type==='verdict'&&isReviewState(msg.value)){
        if(filters.review==='Open' && (msg.value==='pass'||msg.value==='fail'))advanceFrom=id;
        let saved=false;
        try {saved=host.verdict(id,msg.value);}
        finally {if(!saved)advanceFrom=undefined;}
        if(!saved){
          message='The verdict could not be saved. Check the review status and try again.';render(true);
        }
      }
      if(msg.type==='flag'&&row.flags.some(f=>f.id===msg.flag))await host.flag(id,msg.flag);
    }catch(error){
      if(msg.token===token){message=error instanceof Error?error.message:String(error);render(true);}
    }
  }
  return {
    get panel(){return panel;},
    get id(){return focus;},
    get cases():readonly ReviewerRow[]{return all;},
    // REFACTOR:grounded: only an explicit flag click may change case or filters.
    showFlag(id?:string,reveal=false) {
      if(openFlag===id&&!reveal)return;
      openFlag=id;
      const row=reveal && id && all.find(item=>item.flags.some(flag=>flag.id===id));
      if(row)select(row.id,false,undefined,true);
      else render();
    },
    focusTerminal(id:string,key:string) {
      if(!unavailable && all.some(row=>row.id===id))select(id,true,key);
    },
    adHocCase(id:string|undefined) {
      if(id===adHocId || (id && id!==focus))return;
      adHocId=id;
      // Mode is visual only. Keep the grid token, search results and keyboard focus.
      post({type:'mode',token,adHoc:!!id});
    },
    open(column:vscode.ViewColumn) {
      if(panel){panel.reveal(column,true);return;}
      const view=panel=vscode.window.createWebviewPanel(reviewerType,'Medical Validation — Case Reviewer',
        {viewColumn:column,preserveFocus:true},{enableScripts:true,retainContextWhenHidden:true,localResourceRoots:[]});
      const listener=view.webview.onDidReceiveMessage(msg=>{if(panel===view)return receive(msg);});
      view.onDidDispose(()=>{
        listener.dispose();
        if(panel===view){panel=undefined;ready=false;host.layout();}
      });
      view.webview.html=caseReviewerHtml(randomUUID());
    },
    reset() {
      unavailable=false;
      openFlag=undefined;
      reset=undefined;
      all=[];visible=[];focus=undefined;advanceFrom=undefined;message='';version=-1;
      filters={outcome:'Met',review:'Open'};
      render(true);
    },
    unavailable() {
      // Retain the case and filters across a temporary build failure, with no actionable rows.
      unavailable=true;all=[];visible=[];advanceFrom=undefined;reset=undefined;
      message='Cases are unavailable until the policy loads successfully.';
      render(true);
    },
    update(rows:ReviewerRow[],revision:number,requested?:string,policyLoaded=false,listReset?:ListReset) {
      // Flag and verdict changes cannot unlock a failed policy build.
      if(unavailable && !policyLoaded)return;
      const recovering=unavailable;
      if(unavailable){unavailable=false;message='';}
      all=rows;version=revision;reset=listReset;
      select(requested,!!requested||recovering);
    },
    dispose(){panel?.dispose();}
  };
}
