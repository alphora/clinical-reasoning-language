/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
// REFACTOR:grounded: render policy text as text, with no case data in markup or inline handlers.
import type { CaseExample, ReviewerView } from './caseReviewer';

function installCaseReviewer() {
  const api=(window as any).acquireVsCodeApi();
  const $=(id:string)=>document.getElementById(id)!;
  const search=$('search') as HTMLInputElement;
  const results=$('results'), rows=$('rows');
  const resetList=$('reset-list') as HTMLButtonElement;
  let token='', current:string|undefined, timer:ReturnType<typeof setTimeout>|undefined, ticket=0;
  const send=(type:string,extra={})=>api.postMessage({type,token,...extra});
  resetList.onclick=()=>send('resetList');
  function clearSearch(){
    ++ticket;
    clearTimeout(timer);
    results.replaceChildren();
    results.hidden=true;
    search.value='';
    search.setAttribute('aria-expanded','false');
  }
  function runSearch(){
    clearTimeout(timer);
    const query=search.value.trim(), seq=++ticket;
    if(!query){clearSearch();return;}
    results.hidden=false;
    search.setAttribute('aria-expanded','true');
    results.textContent='Searching…';
    timer=setTimeout(()=>send('search',{query,seq}),140);
  }
  search.addEventListener('input',runSearch);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!results.hidden){clearSearch();search.focus();}
    if(e.key==='ArrowDown'&&e.target===search){e.preventDefault();results.querySelector('button')?.focus();}
  });
  document.addEventListener('pointerdown',e=>{if(!$('find').contains(e.target as Node))clearSearch();});
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-filter]')){
    button.dataset.value=button.textContent!;
    button.onclick=()=>send('filter',{filter:button.dataset.filter,value:button.dataset.value});
  }
  function cell(parent:HTMLElement,text:string,cls=''){
    const el=document.createElement('td');el.textContent=text;el.className=cls;parent.append(el);return el;
  }
  function nameButton(item:CaseExample,action:()=>void) {
    const button=document.createElement('button');
    button.className='name';
    button.textContent=item.title;
    button.title=[item.title,item.description,item.id].filter(Boolean).join('\n');
    button.onclick=action;
    return button;
  }
  function render(view:ReviewerView, reveal=false) {
    const changed=current!==view.focus;
    current=view.focus;
    const active=document.activeElement as HTMLElement|null;
    const before=active?.closest('tr')?.dataset.case;
    const fromGrid=!!before;
    const restore=active?.className;
    for(const button of document.querySelectorAll<HTMLButtonElement>('[data-filter]')){
      const key=button.dataset.filter as 'outcome'|'review';
      const value=button.dataset.value!;
      button.setAttribute('aria-pressed',String(view[key]===value));
      if(key==='review'&&view.counts)button.textContent=value+' ('+view.counts[value as ReviewerView['review']]+')';
    }
    $('count').textContent=view.rows.length+' of '+view.total;
    resetList.hidden=!view.resetList;
    resetList.disabled=!view.resetList?.enabled;
    resetList.title=view.resetList?.title??'';
    $('empty').hidden=!!view.rows.length;
    $('message').textContent=view.message??'';
    rows.replaceChildren();
    let focused:HTMLElement|undefined;
    for(const item of view.rows){
      const tr=document.createElement('tr');
      tr.dataset.case=item.id;
      if(item.id===current){tr.setAttribute('aria-current','true');focused=tr;}
      const choose=()=>send('focus',{id:item.id});
      tr.onclick=e=>{if(!(e.target as Element).closest('button,select'))choose();};
      const name=nameButton(item,choose);
      const label=document.createElement('div');
      label.className='case-label';
      // REFACTOR:grounded: origin is a list property, independent of the Ad hoc form indicator.
      if(item.origin){
        const origin=document.createElement('span');
        origin.className='origin '+item.origin;
        origin.textContent=item.origin==='default'?'◆':'+';
        origin.title=item.origin==='default'?'Default case':'Added case';
        origin.setAttribute('aria-hidden','true');
        name.setAttribute('aria-description',origin.title);
        label.append(origin);
      }
      label.append(name);
      cell(tr,'').append(label);
      const result=cell(tr,item.result,'result');
      result.title=item.result;
      const flags=cell(tr,'','flags');
      for(const flag of item.flags){
        const icon=document.createElement('button');
        icon.textContent='⚑';
        icon.className=flag.resolved?'resolved':'flag';
        if(flag.id===view.openFlag){
          tr.setAttribute('data-flag-target','');
          icon.setAttribute('aria-pressed','true');
        }
        icon.title=flag.description;
        icon.setAttribute('aria-label',(flag.resolved?'Resolved flag — ':'Flag — ')+flag.description);
        icon.onclick=()=>send('flag',{id:item.id,flag:flag.id});
        flags.append(icon);
      }
      const verdict=document.createElement('select');
      verdict.className='verdict';
      verdict.setAttribute('aria-label','Verdict for '+item.title);
      for(const [value,label] of [['unreviewed','To do'],['pending','Pending'],['pass','Pass'],['fail','Fail']])verdict.add(new Option(label,value));
      verdict.value=item.verdict;
      verdict.onchange=()=>{const value=verdict.value;verdict.value=item.verdict;send('verdict',{id:item.id,value});};
      cell(tr,'').append(verdict);
      const remove=document.createElement('button');
      remove.textContent='Remove';
      remove.className='remove';
      remove.title=item.removeReason??'Remove from this review list only';
      remove.setAttribute('aria-label','Remove '+item.title+' from this review list');
      remove.disabled=!!item.removeReason;
      remove.onclick=()=>send('remove',{id:item.id});
      cell(tr,'').append(remove);
      rows.append(tr);
      if(fromGrid && (before===item.id || (item.id===current && !view.rows.some(r=>r.id===before)))){
        (restore==='verdict'?verdict:name).focus({preventScroll:true});
      }
    }
    if((changed||reveal)&&focused)focused.scrollIntoView({block:'nearest'});
    if(fromGrid&&!view.rows.length)search.focus();
  }
  window.addEventListener('message',({data:m})=>{
    if(m.type==='view' || ((m.type==='mode' || m.type==='focus') && m.token===token)){
      rows.toggleAttribute('data-ad-hoc',!!m.adHoc);
    }
    if(m.type==='focus' && m.token===token){
      current=m.focus;
      $('message').textContent='';
      for(const tr of rows.querySelectorAll('tr')){
        if(tr.dataset.case===current){
          tr.setAttribute('aria-current','true');
          tr.scrollIntoView({block:'nearest'});
        }else tr.removeAttribute('aria-current');
      }
    }
    if(m.type==='view') {
      const reset=token!==m.token;
      token=m.token;
      if(reset){
        if(m.reveal)clearSearch();
        else if(search.value.trim() && m.view.total)runSearch();
        else {
          const query=m.view.message ? search.value : '';
          clearSearch();
          search.value=query;
        }
      }
      render(m.view, m.reveal);
    }
    if(m.type==='matches' && m.token===token && m.seq===ticket){
      results.replaceChildren();
      if(!m.items.length)results.textContent=m.reason||'No matching cases.';
      for(const item of m.items){
        const btn=nameButton(item,()=>{clearSearch();send('add',{id:item.id});});
        const detail=document.createElement('small');
        detail.textContent=[item.selected?'On list':item.available?'Add':'No saved form',item.result,item.id].join(' · ');
        btn.disabled=!item.available && !item.selected;
        btn.append(detail);results.append(btn);
      }
    }
  });
  send('ready');
}

export function caseReviewerHtml(nonce:string):string {
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0;padding:8px 12px;display:flex;flex-direction:column;height:100vh;overflow:hidden;font:var(--vscode-font-size,13px) var(--vscode-font-family,sans-serif);color:var(--vscode-editor-foreground)}
header,fieldset{display:flex;gap:4px;align-items:center}header{gap:10px;flex-wrap:wrap;padding-bottom:6px}
fieldset{padding:0;border:0;margin:0;gap:1px}button,select,input{font:inherit;color:inherit;border:1px solid var(--vscode-contrastBorder,transparent);padding:3px 8px;min-height:24px}
fieldset+fieldset{border-inline-start:1px solid var(--vscode-contrastBorder,var(--vscode-descriptionForeground,#999));padding-inline-start:10px}
button{background:var(--vscode-button-secondaryBackground,#37373d);color:var(--vscode-button-secondaryForeground);cursor:pointer}
button:hover:enabled{background:var(--vscode-button-secondaryHoverBackground,#48484c)}
button:disabled{opacity:.55;cursor:default}button[aria-pressed=true]{background:var(--vscode-button-background,#0078d4);color:var(--vscode-button-foreground,white)}
:focus-visible{outline:1px solid var(--vscode-focusBorder,#168bd5);outline-offset:-1px}
#find{flex:1 1 186px;min-width:130px}input{width:100%;background:var(--vscode-input-background,#333);color:var(--vscode-input-foreground)}
#results{position:absolute;left:12px;right:12px;top:36px;max-height:calc(100vh - 42px);background:var(--vscode-editorWidget-background,#282828);border:1px solid var(--vscode-widget-border,#555);overflow:auto;padding:5px;box-shadow:0 3px 10px var(--vscode-widget-shadow,#0007);z-index:3}
#results .name{display:flex;justify-content:space-between;gap:12px;white-space:normal;padding:6px}
#results .name:hover:enabled{background:var(--vscode-list-hoverBackground,#404040)}
#count,small,th,#empty{color:var(--vscode-descriptionForeground,#aaa)}small{font-size:.92em;overflow-wrap:anywhere}
#message:empty{display:none}#message{max-height:3em;overflow:auto;color:var(--vscode-editorWarning-foreground,#fc6)}
main{overflow:auto;min-height:0;scroll-padding-top:26px}table{width:100%;border-spacing:0;table-layout:fixed;min-width:385px}
@media(max-width:740px){
  #find{flex-basis:calc(100% - 160px)}header{row-gap:4px}
  fieldset{order:1}fieldset button{padding-inline:5px}
}
@media(max-width:360px){fieldset+fieldset{flex-basis:100%;padding:4px 0 0;border-inline-start:0;border-top:1px solid var(--vscode-descriptionForeground,#999)}}
th{text-align:left;font-weight:600;position:sticky;top:0;background:var(--vscode-editor-background,#202020);height:25px;z-index:1}
td,th{padding:2px 5px;border-bottom:1px solid var(--vscode-panel-border,#444)}
tr{cursor:pointer}tr:hover{background:var(--vscode-list-hoverBackground,#292929)}
tr[aria-current]{background:var(--vscode-list-activeSelectionBackground,#064973);color:var(--vscode-list-activeSelectionForeground,white)}
tr[aria-current] td:first-child{box-shadow:inset 3px 0 var(--vscode-focusBorder,#079eef)}
#rows[data-ad-hoc] tr[aria-current],#rows tr[aria-current][data-flag-target]{background:#ffe393;color:#362600}
#rows[data-ad-hoc] tr[aria-current] td:first-child,#rows tr[aria-current][data-flag-target] td:first-child{box-shadow:inset 3px 0 #b87800}
#rows[data-ad-hoc] tr[aria-current] .name::before{content:"Ad hoc · ";font-weight:bold}
#rows tr[aria-current][data-flag-target]{background:#ffeb79;outline:1px solid #b87800;outline-offset:-1px}
#rows tr[aria-current][data-flag-target] button[aria-pressed=true]{box-shadow:inset 0 -2px currentColor}
#rows[data-ad-hoc] tr[aria-current] button:enabled:hover,#rows tr[aria-current][data-flag-target] button:enabled:hover{background:#f5ca62}
#rows[data-ad-hoc] tr[aria-current] .flags .flag,#rows tr[aria-current][data-flag-target] .flags .flag{color:#784000}
#rows[data-ad-hoc] tr[aria-current] .flags .resolved,#rows tr[aria-current][data-flag-target] .flags .resolved{color:#165632}
#rows[data-ad-hoc] tr[aria-current] select,#rows tr[aria-current][data-flag-target] select{color:var(--vscode-dropdown-foreground,#eee)}
select{width:100%;background:var(--vscode-dropdown-background,#333);color:var(--vscode-dropdown-foreground);padding:1px 4px}
.name,.flags button,.remove{color:inherit;background:transparent}.name,.result{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.name{width:100%;display:block;text-align:left;padding-left:3px}
.case-label{display:flex;align-items:center;gap:3px}.case-label .name{min-width:0}
.origin{flex:0 0 14px;text-align:center;font-size:11px;line-height:1}.origin.added{font-size:17px;font-weight:600}
.flags button{padding:0 3px;font-size:16px}.flags .flag{color:var(--vscode-editorWarning-foreground,#ffcc00)}.flags .resolved{color:var(--vscode-testing-iconPassed,#73c991)}
.remove{padding:1px 3px}col:nth-child(2){width:15%}col:nth-child(3){width:14%}col:nth-child(4){width:94px}col:last-child{width:75px}#empty{text-align:center;padding:9px;margin:0}
@media(max-width:460px){table{min-width:326px}td,th{padding-inline:3px}col:nth-child(4){width:84px}col:last-child{width:64px}}
</style></head><body>
<header><div id="find"><input type="search" id="search" placeholder="Search Case Examples" aria-label="Search Case Examples" autocomplete="off" aria-controls="results" aria-expanded="false"><div id="results" hidden></div></div>
<fieldset aria-label="Result">${['Met','Unmet','All'].map(v=>'<button data-filter="outcome">'+v+'</button>').join('')}</fieldset>
<fieldset aria-label="Review status">${['Open','Reviewed','All'].map(v=>'<button data-filter="review">'+v+'</button>').join('')}</fieldset>
<span id="count" aria-live="polite"></span><button id="reset-list" hidden disabled>Reset list</button></header>
<div id="message" role="status"></div>
<main><table aria-label="Case examples"><colgroup><col><col><col><col><col></colgroup>
<thead><tr><th>Case</th><th>Result</th><th>Flags</th><th>Verdict</th><th aria-label="Actions"></th></tr></thead>
<tbody id="rows"></tbody></table><p id="empty" hidden>No cases match these filters. Choose All or search for a case.</p></main>
<script nonce="${nonce}">(${installCaseReviewer.toString()})();</script></body></html>`;
}
