import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { SourceDocumentListing } from './sourceDocuments';

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function hasReviewEditHistory(src: string): boolean {
  for (const [folder, pattern] of [
    ['direct-edits', /^[a-f0-9-]{36}\.json$/],
    ['crl-patches', /\.crl\.patch\.json$/],
  ] as const) {
    try {
      if (readdirSync(join(src, 'medical-validation', folder)).some(name => pattern.test(name))) return true;
    } catch (error) {
      // An unreadable history must remain reachable through the history action.
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') return true;
    }
  }
  return false;
}

export interface MvTreeChrome {
  flagButton: string;
  reviewerOpen: boolean;
  sourceOpen: boolean;
  fhirOpen: boolean;
  status: string;
  highlighting: string;
  explanation: string;
  tools: string;
  questionnaires: string;
  legend: string;
  documents: SourceDocumentListing;
  documentToken: string;
  nautilusLog?: { token: string; present: boolean; message?: string };
  history: boolean;
  recovery: boolean;
}

/** Host-owned document indices only: no file path from the webview is trusted. */
export function renderMvTreeChrome(input: MvTreeChrome): string {
  const group = (title: string, content: string) => `<section class="mv-toolbar-group mv-toolbar-${title.toLowerCase()}" aria-label="${title}"><h2 class="mv-toolbar-heading">${title}</h2>${content}</section>`;
  const documents = (['Source', 'Refined source'] as const).map(name => {
    const entries = input.documents.documents.map((document, index) => ({ document, index })).filter(entry => entry.document.group === name);
    if (!entries.length) return `<button class="fc-toggle-btn" disabled title="No ${name.toLowerCase()} documents available">${name}</button>`;
    return entries.map(({ document, index }) => `<button class="fc-toggle-btn" data-source-document="${index}" data-source-token="${escape(input.documentToken)}" title="Open ${escape(name + ': ' + document.relativePath)} read-only">${escape(entries.length === 1 ? name : name + ': ' + document.relativePath)}</button>`).join(' ');
  }).join(' ');
  const history = input.history ? '<button class="fc-toggle-btn" data-mv-edit-action="history">Edit history</button>' : '';
  const recovery = input.recovery ? '<button class="fc-toggle-btn mv-attention" data-mv-edit-action="recovery">Recover interrupted edit</button>' : '';
  const reportStatus = input.nautilusLog?.message ?? (input.nautilusLog?.present ? 'Log available — open read-only' : 'No Nautilus log has been delivered for this policy yet.');
  const report = `<div class="fc-toggle"><button class="fc-toggle-btn${input.nautilusLog?.present ? ' mv-log-present' : ''}" data-open-mv-fix-log data-log-token="${escape(input.nautilusLog?.token ?? '')}" title="${escape(reportStatus)}" aria-label="Nautilus log: ${escape(reportStatus)}">Nautilus log</button></div>`;
  const warning = !input.documents.complete ? `<div class="mv-toolbar-notice" role="status">${escape(input.documents.warnings.join(' '))}</div>` : '';
  const actions = `${input.tools}<div class="mv-display-controls">${input.highlighting}${input.explanation}</div>${input.questionnaires}`
    + (history || recovery ? `<div class="fc-toggle">${history}${recovery}</div>` : '')
    + `<section aria-labelledby="mv-source-documents-heading"><h3 id="mv-source-documents-heading" class="mv-toolbar-heading mv-toolbar-subheading">Source documents</h3><div class="fc-toggle mv-document-buttons">${documents}</div></section>`;
  // REFACTOR:grounded: reserve the old header height for case review, keep all tools accessible.
  const toggle = (action: string, label: string, open: boolean) =>
    `<button class="fc-toggle-btn${open ? ' fc-active' : ''}" data-${action} aria-pressed="${open}">${label}</button>`;
  const panels = toggle('highlighted-source', 'Highlighted Source', input.sourceOpen)
    + toggle('toggle-reviewer', 'Case Reviewer', input.reviewerOpen)
    + toggle('interactive-questionnaire', 'FHIR Questionnaire', input.fhirOpen);
  return `<div class="mv-quick">${report}${input.flagButton}${panels}</div><details class="mv-more"><summary>More</summary><div class="mv-toolbar"><div class="mv-toolbar-context">${group('Status', input.status + warning)}${group('Legend', input.legend)}</div>${group('Actions', actions)}</div></details>`;
}

export const MV_TREE_CHROME_STYLE = `
.mv-quick{float:left;display:flex;flex-wrap:wrap;max-width:100%;gap:6px;margin:0 8px 4px 0}.mv-quick .fc-toggle-btn{min-height:24px}.mv-quick .fc-toggle{padding:0}.mv-quick>.fc-toggle-btn{font-size:.85em}
.mv-more::after{content:"";display:block;clear:both}
.mv-more{min-height:29px;margin-bottom:4px}.mv-more summary{width:max-content;cursor:pointer;line-height:24px;display:inline-block;padding:0 8px;color:var(--vscode-button-secondaryForeground);background:var(--vscode-button-secondaryBackground,#383838)}
.mv-more summary::before{content:'▸ ';opacity:.8}.mv-more[open] summary::before{content:'▾ '}.mv-more[open] .mv-toolbar{clear:both}
.mv-toolbar{display:grid;grid-template-columns:max-content minmax(510px,1fr);align-items:start;gap:18px;overflow-x:auto;padding:8px 0 12px;margin-bottom:10px;border-bottom:1px solid var(--vscode-panel-border,#454545)}
.mv-toolbar-context{display:flex;flex-direction:column;gap:18px;min-width:310px}
.mv-toolbar-group{min-width:0;max-width:100%}
.mv-toolbar-heading{font:600 13px var(--vscode-font-family,sans-serif);margin:0 0 9px;color:var(--vscode-textLink-foreground,#3794ff)}
.mv-toolbar-subheading{font-size:12px;margin-top:8px}
.mv-toolbar .fc-toggle{flex-wrap:wrap;gap:5px;padding:0 0 7px}.mv-toolbar .fc-toggle-label{opacity:1;color:var(--vscode-descriptionForeground,#aaa)}
.mv-toolbar .fc-toggle-btn{white-space:normal;overflow-wrap:anywhere;min-height:24px}.mv-toolbar .fc-toggle-btn:disabled{opacity:.5;cursor:default}
.mv-toolbar .fc-toggle-btn:focus-visible{outline:1px solid var(--vscode-focusBorder,#007fd4);outline-offset:2px}
@media(min-height:240px){#fcChrome:has(>.mv-quick){position:sticky;top:0;left:0;z-index:5;background:var(--vscode-editor-background,#202020);max-height:45vh;overflow:auto}}
.mv-quick .mv-log-present,.mv-quick .mv-flags-open{color:var(--vscode-foreground,#fff);text-shadow:0 0 3px #ffd54f,0 0 7px #ffd54f}
.mv-toolbar .mv-questionnaires{display:block}
.mv-toolbar .fc-legend{display:flex;flex-direction:column;gap:8px;padding:0;max-width:none}.mv-toolbar .fc-legend-group{gap:7px;flex-wrap:nowrap;white-space:nowrap}
.mv-toolbar .mv-progress{margin:0 0 7px}.mv-toolbar-notice{font-size:12px;overflow-wrap:anywhere}.mv-toolbar .mv-attention{color:var(--vscode-foreground,#fff);text-shadow:0 0 3px #ffd54f,0 0 7px #ffd54f}
`;
