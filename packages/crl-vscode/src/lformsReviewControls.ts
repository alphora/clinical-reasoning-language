/// <reference lib="dom" />
import type { CaseChange } from './caseAnswerChanges';
export interface QuestionGroupTag { path: {id:string;operator:'ALL OF'|'ANY OF';criterion:string}[]; routeOnly: boolean; result?:'true'|'false' }
export interface InteractiveQuestionControl {
  linkId: string;
  reason?: string;
  groups?: QuestionGroupTag[];
  flags?: {open:number;elsewhere:number;target?:string;passive?:boolean};
}

/** Attach review actions to exact rendered item identities, independent of wording and answers. */
export function installLformsReviewControls(mount: HTMLElement, source: InteractiveQuestionControl[] | (()=>InteractiveQuestionControl[]),
  action: (kind: 'focus' | 'edit' | 'flag', linkId: string) => void, enabled: () => boolean,
  changes?: ReadonlyMap<string,CaseChange>, routeCurrent: () => boolean = () => false,
  flagScroll:{consumed?:string}={}): () => void {
  const doc = mount.ownerDocument, win = doc.defaultView!;
  // REFACTOR:grounded: a reading aid local to the mounted form. A button can
  // appear after each gap, but the operator occurrence is the same.
  const active=new Set<string>();
  let questions:InteractiveQuestionControl[]=[];
  let wasCurrent=false;
  function toggleGroup(key:string) {
    if (!active.delete(key)) active.add(key);
    else for(const q of questions)for(const {path} of q.groups??[]){
      const index=path.findIndex(p=>p.id===key);
      if(index!==-1)for(const child of path.slice(index+1))active.delete(child.id);
    }
    refresh();
  }
  const owned = new Map<HTMLElement, HTMLElement>();
  const badges = new WeakMap<HTMLElement, HTMLElement>();
  function marker(change:CaseChange) {
    switch (change.manual) {
      case 'different': return ['Ad hoc · Case Answer','Case answer: '+change.previous];
      case 'cleared': return ['Case Answer','Case answer: '+change.previous];
      case 'added': return ['Ad hoc','The selected case has no saved answer for this question.'];
      case 'absent': return ['Not in case','This question was absent from the selected case.'];
      default: return change.previous===undefined ? ['New','This question was absent from the previous case.']
        : ['Changed','Previous answer: '+change.previous];
    }
  }
  function clearGroups(heading: HTMLElement) {
    heading.querySelector(':scope > .crl-criterion-path')?.remove();
    heading.style.removeProperty('--crl-indent');
    heading.style.removeProperty('--crl-head');
  }
  function remove(toolbar: HTMLElement) {
    if (toolbar.parentElement) clearGroups(toolbar.parentElement);
    badges.get(toolbar)?.remove();
    toolbar.remove();
  }
  const identities = new WeakMap<HTMLElement, string>();
  let stopped = false, pending = false;
  const paths = {
    focus: 'M3 9 V3 H9 M15 3 H21 V9 M21 15 V21 H15 M9 21 H3 V15 M8 12 H16 M12 8 V16',
    edit: 'M4 16 L16 4 L20 8 L8 20 L4 20 Z M13 7 L17 11',
    flag: 'M5 22 V3 M5 4 C10 0 14 8 20 4 V14 C14 18 10 10 5 14',
  };
  const labels = { focus: 'Focus question in tree', edit: 'Edit question', flag: 'Manage question flags' };
  const refresh = () => {
    pending = false;
    if (stopped) return;
    // A U disclosure changes group membership without replacing the mounted answers.
    questions=typeof source==='function'?source():source;
    const items = Array.from(mount.querySelectorAll<HTMLElement>('lhc-item'));
    const matches = new Map(questions.map(q => {
      const prefix = 'item-' + q.linkId + '/';
      return [q.linkId, items.filter(n => n.id.startsWith(prefix) && /^\d+(\/\d+)*$/.test(n.id.slice(prefix.length)))] as const;
    }));
    for (const [node, toolbar] of owned) if (!mount.contains(node)) { remove(toolbar); owned.delete(node); }
    for (const [node, toolbar] of owned) {
      const linkId = identities.get(toolbar), nodes = linkId === undefined ? undefined : matches.get(linkId);
      if (!nodes || nodes.length !== 1 || nodes[0] !== node) { remove(toolbar); owned.delete(node); }
    }
    type Row={q:InteractiveQuestionControl;heading:HTMLElement;groups:QuestionGroupTag[];path:QuestionGroupTag['path'];treeOnly:boolean};
    const rows = new Map<Element,Row>();
    const current=routeCurrent();
    if(wasCurrent && !current)active.clear();
    wasCurrent=current;
    // REFACTOR:grounded: one form row cannot represent several branches of
    // the same operator. Hide that whole guide, including its other rows.
    // Check all eligible questions before painting, even during a partial mount.
    const treeOnlyRoots=new Set<string>();
    const eligible=questions.map(q=>{
      const groups=q.reason ? [] : q.groups?.filter(g=>g.path.length && (!g.routeOnly || current)) ?? [];
      const seen=new Set<string>();
      for(const {path} of groups){
        const root=path[0].id;
        if(seen.has(root))treeOnlyRoots.add(root);
        seen.add(root);
      }
      return {q,groups};
    });
    const hiddenHighlights=new Set(active);
    for (const {q,groups:all} of eligible) {
      const groups=all.filter(g=>!treeOnlyRoots.has(g.path[0].id));
      if(hiddenHighlights.size){
        for(const {path} of groups)for(const step of path)hiddenHighlights.delete(step.id);
      }
      const nodes = matches.get(q.linkId)!;
      // Repeated DOM occurrences cannot be addressed by linkId alone.
      if (nodes.length !== 1) continue;
      const node = nodes[0];
      const label = doc.getElementById('label-' + node.id.slice(5));
      const heading = label?.closest<HTMLElement>('lhc-item-question');
      if (!heading || heading.closest('lhc-item') !== node) continue;
      rows.set(node,{q,heading,groups,path:[],treeOnly:groups.length!==all.length});
    }
    for(const id of hiddenHighlights)active.delete(id);
    // An independent tag beside a chain must not make it look like a nested group.
    // Only join an unambiguous path through adjacent, vertically stacked questions.
    const sibling = (node: Element|null) => node ? rows.get(node) : undefined;
    for (const [node,row] of rows) {
      if (!row.groups.length || node.parentElement?.style.display==='grid') continue;
      const neighbors=[sibling(node.previousElementSibling),sibling(node.nextElementSibling)];
      const joined=row.groups.filter(g=>neighbors.some(r=>r?.groups.some(other=>other.path[0].id===g.path[0].id)));
      if (row.groups.length===1) row.path=row.groups[0].path;
      else if (joined.length===1 && row.groups.length===2 && row.groups.every(g=>g.path.length===1)) row.path=joined[0].path;
    }
    // REFACTOR:grounded: walk back from the last rendered branch in DOM order.
    // The next sibling's visible step must already be known, even after a redraw.
    const steps=new Map<Element,{start:boolean;branch:boolean;end:boolean;visible:boolean}[]>();
    for (let index=items.length-1;index>=0;index--) {
      const node=items[index],path=rows.get(node)?.path;
      if(!path)continue;
      const before=sibling(node.previousElementSibling)?.path, next=node.nextElementSibling;
      steps.set(node,path.map((g,i)=>{
        const start=before?.[i]?.id!==g.id;
        const branch=!path[i+1] || before?.[i+1]?.id!==path[i+1].id;
        const end=!next || sibling(next)?.path[i]?.id!==g.id || !steps.get(next)?.[i]?.visible;
        return {start,branch,end,visible:branch||!end};
      }));
    }
    for (const node of items) {
      const row=rows.get(node);
      if (!row) {
        // LForms may clone an entire row, including our markup but no handlers.
        for (const h of node.querySelectorAll<HTMLElement>(':scope > lhc-item-question')) {
          clearGroups(h);
          for(const orphan of h.querySelectorAll(':scope > .crl-question-review-tools, :scope > .crl-case-change'))orphan.remove();
        }
        continue;
      }
      const {q,heading,groups,path,treeOnly}=row;
      let toolbar = owned.get(node);
      if (!toolbar || !heading.contains(toolbar)) {
        if (toolbar) remove(toolbar);
        // A cloned heading carries our HTML but none of the original event handlers.
        for (const orphan of heading.querySelectorAll(':scope > .crl-question-review-tools, :scope > .crl-case-change')) orphan.remove();
        clearGroups(heading);
        toolbar = doc.createElement('span'); toolbar.className = 'crl-question-review-tools';
        toolbar.setAttribute('role', 'group'); toolbar.setAttribute('aria-label', 'Question review controls');
        for (const kind of ['focus', 'edit', 'flag'] as const) {
          const button = doc.createElement('button'); button.type = 'button';
          button.dataset.questionReview = kind;
          button.setAttribute('aria-label', labels[kind]);
          const icon = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
          icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('width', '15'); icon.setAttribute('height', '15'); icon.setAttribute('aria-hidden', 'true');
          const path = doc.createElementNS(icon.namespaceURI, 'path');
          path.setAttribute('d', paths[kind]); path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'currentColor');
          path.setAttribute('stroke-width', '1.7'); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round');
          icon.append(path); button.append(icon);
          button.addEventListener('click', event => {
            event.preventDefault(); event.stopPropagation();
            const current = questions.find(item => item.linkId === identities.get(toolbar!));
            if (enabled() && current && !current.reason && !button.disabled) action(kind, current.linkId);
          });
          button.addEventListener('keydown', event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault(); event.stopPropagation();
            if (!event.repeat && !button.disabled) button.click();
          });
          toolbar.append(button);
        }
        heading.append(toolbar); owned.set(node, toolbar);
      }
      // REFACTOR:grounded: each operator owns a narrow step only for its members.
      // Use the rendered neighbors so a redraw or edit can move the first label.
      const describe=(steps:QuestionGroupTag['path'])=>steps.map(p=>p.operator+' — '+p.criterion).join(' › ');
      const help=groups.map(g=>describe(g.path)).join('\n');
      const focusHelp=treeOnly ? [help,'Some groups are shown only in the Decision Tree.'].filter(Boolean).join('\n') : help;
      const segments=steps.get(node)!;
      const prior=heading.querySelector<HTMLElement>(':scope > .crl-criterion-path');
      const signature=JSON.stringify([groups,path,segments]);
      if (prior?.dataset.layout!==signature && (prior || groups.length)) {
        clearGroups(heading);
        if (groups.length) {
          const rail=doc.createElement('span');
          rail.className='crl-criterion-path';
          rail.dataset.layout=signature;
          rail.title=help;
          const addTag=(container:HTMLElement,chain:QuestionGroupTag['path'])=>{
            const g=chain.at(-1)!;
            const tag=doc.createElement('button');
            tag.type='button';
            tag.className='crl-criterion-group';
            tag.dataset.groupKey=g.id;
            tag.textContent=g.operator;
            tag.title='Highlight '+describe(chain);
            tag.setAttribute('aria-label',tag.title);
            tag.addEventListener('click',event=>{
              event.preventDefault();event.stopPropagation();
              if(!stopped && enabled() && !tag.disabled && mount.contains(tag))toggleGroup(g.id);
            });
            tag.addEventListener('keydown',event=>{
              if(event.key==='Enter'||event.key===' ')event.stopPropagation();
            });
            container.append(tag);
          };
          if (path.length) {
            rail.classList.add('stepped');
            const line=21, height=Math.max(groups.length>1?1:0,segments.filter(s=>s.start).length)*line;
            let offset=0;
            path.forEach((g,i)=>{
              const {start,end,visible,branch}=segments[i];
              if(!visible)return;
              const segment=doc.createElement('span');
              segment.className='crl-criterion-segment';
              segment.dataset.groupKey=g.id;
              segment.style.setProperty('--level',String(i));
              if (end) segment.classList.add('end');
              const top=start?offset:0;
              if (start) {
                segment.classList.add('start');
                segment.style.setProperty('--offset',top+'px');
                offset+=line;
                addTag(segment,path.slice(0,i+1));
              }
              if (branch) {
                segment.classList.add('branch');
                const joint=i===path.length-1 ? height+12 : offset+10;
                segment.style.setProperty('--joint',joint-top+'px');
              }
              rail.append(segment);
            });
            heading.style.setProperty('--crl-indent',String(path.length));
            heading.style.setProperty('--crl-head',height+'px');
          }
          // A shared question can participate in independent criteria. Keep
          // every distinct operator reachable without drawing a false hierarchy.
          const shown=new Set(path.map(g=>g.id));
          for (const group of groups) for (const [i,g] of group.path.entries()) {
            if(shown.has(g.id))continue;
            shown.add(g.id);
            addTag(rail,group.path.slice(0,i+1));
          }
          heading.prepend(rail);
        }
      }
      for(const part of heading.querySelectorAll<HTMLElement>(':scope > .crl-criterion-path [data-group-key]')) {
        const key=part.dataset.groupKey!,pressed=active.has(key);
        // Previous evidence can still be present after an edit or failed Continue.
        // Gate every paint, including a second click on an unchanged question.
        if(pressed) {
          const result=current ? groups.find(g=>g.path.some(step=>step.id===key))?.result : undefined;
          part.dataset.groupHighlight=result??'neutral';
        } else delete part.dataset.groupHighlight;
        if(part instanceof win.HTMLButtonElement) {
          part.setAttribute('aria-pressed',String(pressed));
          part.disabled=!enabled();
        }
      }
      // The same question controls survive answer edits and LForms redraws.
      const change = changes?.get(q.linkId);
      const [badgeLabel,title] = change ? marker(change) : ['',''];
      const existing = badges.get(toolbar);
      if (!change) {
        existing?.remove();
        badges.delete(toolbar);
      } else if (!existing || !heading.contains(existing) || existing.title !== title || existing.firstChild?.textContent !== badgeLabel) {
        existing?.remove();
        const badge = doc.createElement('span');
        badge.className = 'crl-case-change';
        badge.textContent = badgeLabel;
        badge.tabIndex = 0;
        badge.title = title;
        badge.setAttribute('role','note');
        badge.setAttribute('aria-label',badgeLabel);
        badge.setAttribute('aria-description',title);
        const detail = doc.createElement('span');
        detail.setAttribute('aria-hidden','true');
        detail.textContent = title;
        badge.append(detail);
        heading.prepend(badge);
        badges.set(toolbar,badge);
      }
      identities.set(toolbar, q.linkId);
      // REFACTOR:grounded: LForms keeps the control through edits and can replace
      // the row while the flag drawer remains open. Scroll once per explicit open.
      const target=q.flags?.target;
      toolbar.toggleAttribute('data-flag-target',!!target);
      if(target && !q.flags?.passive && target!==flagScroll.consumed && enabled() && heading.getClientRects().length){
        heading.scrollIntoView({block:'nearest',inline:'nearest'});
        flagScroll.consumed=target;
      }
      for (const button of Array.from(toolbar.querySelectorAll<HTMLButtonElement>('button'))) {
        const disabled = !enabled() || !!q.reason;
        if (button.disabled !== disabled) button.disabled = disabled;
        const kind=button.dataset.questionReview as keyof typeof labels;
        button.title = q.reason ?? labels[kind]+(kind==='focus' && focusHelp?'\n'+focusHelp:'');
        if(kind==='flag'){
          const counts=q.flags;
          if(counts){
            // REFACTOR:grounded: closed flags leave only the ordinary Add flag control.
            const {open,elsewhere}=counts;
            button.dataset.flagState=open?'open':'elsewhere';
            const details=[open&&open+' open',elsewhere&&elsewhere+' on other cases'].filter(Boolean);
            button.title=labels.flag+' — '+details.join(', ');
          }else delete button.dataset.flagState;
          button.setAttribute('aria-label',button.title);
          button.setAttribute('aria-pressed',String(!!target));
        }
        if (kind==='focus') {
          if (focusHelp) button.setAttribute('aria-description',focusHelp);
          else button.removeAttribute('aria-description');
        }
      }
    }
  };
  const schedule = () => { if (!pending && !stopped) { pending = true; win.queueMicrotask(refresh); } };
  const observer = new win.MutationObserver(schedule);
  observer.observe(mount, { subtree: true, childList: true, attributes: true, attributeFilter: ['id', 'inert', 'aria-busy'] });
  mount.addEventListener('crl-review-state', refresh);
  refresh();
  return () => { stopped = true; observer.disconnect(); mount.removeEventListener('crl-review-state', refresh); for (const toolbar of owned.values()) remove(toolbar); owned.clear(); };
}

// REFACTOR:grounded: yellow means a flag exists. Black on gold identifies the active one.
export const LFORMS_REVIEW_STYLE = `
lhc-item-question:has(>.crl-question-review-tools){position:relative;display:block;padding-right:78px;min-height:24px}
lhc-item-question:has(>.crl-criterion-path.stepped){--step:min(14px,4vw);padding-inline-start:calc(var(--step) * var(--crl-indent) + 3px)!important;padding-block-start:var(--crl-head)!important}
.crl-criterion-path{display:flex;flex-wrap:wrap;gap:3px;max-width:calc(100% - 78px)}
.crl-criterion-path.stepped{position:absolute;inset:0 auto -1px 2px;width:0}
.crl-criterion-segment{position:absolute;top:var(--offset,0px);bottom:0;left:calc(var(--level)*var(--step));width:var(--step);color:#71889e}
.crl-criterion-segment::before,.crl-criterion-segment.branch::after{content:"";position:absolute;left:4px;pointer-events:none}
.crl-criterion-segment::before{top:var(--stem,0px);bottom:0;border-left:1px dashed}
.crl-criterion-segment.branch::after{top:var(--joint);width:calc(var(--step) - 5px);border-top:1px dashed}
.crl-criterion-segment.start{--stem:18px}
.crl-criterion-segment.end::before{height:calc(var(--joint) - var(--stem,0px));bottom:auto}
.crl-criterion-path.stepped .crl-criterion-group{position:absolute;top:1px;left:0}
.crl-criterion-path.stepped>.crl-criterion-group{left:68px}
.crl-criterion-path button.crl-criterion-group{cursor:pointer;white-space:nowrap;font:600 11px/16px var(--vscode-font-family,sans-serif);letter-spacing:.03em;color:#324960;background:#eef3f8;border:1px solid #c5d2df;border-radius:3px;padding:0 5px}
.crl-criterion-path button.crl-criterion-group:hover{border-color:#456582}
.crl-criterion-group:focus-visible{outline:2px solid #0066b1;outline-offset:1px}
.crl-criterion-path [data-group-highlight=true]{--group-ink:#006130;--group-line:#008b48;--group-glow:#00e676}
.crl-criterion-path [data-group-highlight=false]{--group-ink:#90171b;--group-line:#c53135;--group-glow:#f14c4c}
.crl-criterion-path [data-group-highlight=neutral]{--group-ink:#1e3244;--group-line:#41566a;--group-glow:#9caebe}
.crl-criterion-path button.crl-criterion-group[data-group-highlight]{color:var(--group-ink);border-color:var(--group-line);box-shadow:0 0 4px var(--group-glow);text-decoration:underline}
.crl-criterion-segment[data-group-highlight]::before,.crl-criterion-segment[data-group-highlight]::after{color:var(--group-line);border-style:solid;border-width:0;filter:drop-shadow(0 0 2px var(--group-glow))}
.crl-criterion-segment[data-group-highlight]::before{border-left-width:2px}
.crl-criterion-segment[data-group-highlight]::after{border-top-width:2px}
.crl-case-change{display:block;width:fit-content;max-width:calc(100% - 78px);font:600 12px/18px var(--vscode-font-family,sans-serif);color:#533600;background:#ffe39a;border-radius:3px;padding:0 5px;overflow-wrap:anywhere}
.crl-case-change:focus-visible{outline:2px solid var(--vscode-focusBorder,#007fd4)}
.crl-case-change>span{display:none;font-weight:400}
.crl-case-change:focus>span{display:block}
.crl-question-review-tools{position:absolute;right:0;top:0;display:inline-flex;gap:2px;align-items:center;width:auto!important}
.crl-question-review-tools button{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:3px;border:1px solid transparent;background:transparent;color:inherit;cursor:pointer}
.crl-question-review-tools button:hover{border-color:currentColor}
.crl-question-review-tools button[data-flag-state] svg{color:#f1cc00}
.crl-question-review-tools button[data-flag-state] path{fill:currentColor}
.crl-question-review-tools button[data-flag-state][aria-pressed=true] svg{color:#000;background:#ffd700;border-radius:50%;overflow:visible;box-shadow:0 0 0 2px #ffd700,0 0 5px 2px #ffd700}
lhc-item-question:has(>.crl-question-review-tools[data-flag-target]){scroll-margin-block:12px}
.crl-question-review-tools button:focus-visible{outline:2px solid var(--vscode-focusBorder,#007fd4);outline-offset:1px}
.crl-question-review-tools button:disabled{opacity:.45;cursor:default}
.interactive-outcome{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.interactive-outcome button{font-size:12px;padding:3px 7px}
`;
