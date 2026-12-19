// REFACTOR:grounded: the Case Reviewer uses the tree's flag face inside
// native buttons without adding a nested tab stop.
export function reviewFlagFace(x:number,y:number,escapedGid?:string):string {
  const control=escapedGid===undefined?'':` data-mv-flag-badge="1" data-flag-category="validation" data-node-flag-gid="${escapedGid}" role="button" tabindex="0" aria-label="Review MV flag"`;
  return `<circle class="flow-flag-control"${control} cx="${x}" cy="${y}" r="7"/><text class="flow-flag-glyph" x="${x}" y="${y+3.5}">⚑</text>`;
}

export const REVIEW_FLAG_TEMPLATE=`<template id="crl-review-flag"><svg class="crl-review-flag" viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" focusable="false">${reviewFlagFace(9,9)}</svg></template>`;

// REFACTOR:grounded: Quick Pick recolors text and font icons on selection.
// Its single image slot can show all the yellow flags as a compact group.
export function pickerFlagImage(count:number):string {
  const columns=Math.ceil(Math.sqrt(count)),rows=Math.ceil(count/columns);
  const flags=Array.from({length:count},(_,i)=>
    `<path transform="translate(${i%columns*12} ${Math.floor(i/columns)*15})" d="M1 14V1h1.6v.6C5 0 8 3 11 1v7c-3 2-6-1-8.4.6V14Z"/>`);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="20" viewBox="0 0 ${columns*12} ${rows*15}" fill="#ffd700" stroke="#574600" stroke-width=".65" stroke-linejoin="round">${flags.join('')}</svg>`;
  return 'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
}

// The tree and Case Reviewer use the same bright rim and outer glow.
const FLAG_SHADOW='filter:drop-shadow(0 0 1px #fff1a3) drop-shadow(0 0 3px #ffbd00) drop-shadow(0 0 3px #e99900)';
export const FLAG_GLOW=FLAG_SHADOW+';stroke:#fff1a3;stroke-width:1.5';
export const REVIEW_FLAG_STYLE=`
.crl-review-flag{display:block;overflow:visible;pointer-events:none;flex:none}
.flow-flag-control{fill:var(--vscode-descriptionForeground,#999);stroke:var(--vscode-editorWidget-background,#252526);stroke-width:1.2}
.flow-flag-glyph{fill:#1e1e1e;font:700 9px "Segoe UI Symbol",sans-serif;text-anchor:middle;pointer-events:none}
[data-flag-state=open]>.flow-flag-control,[data-flag-state=open]>.crl-review-flag>.flow-flag-control{fill:#e6c200}
[data-flag-state=resolved]>.flow-flag-control,[data-flag-state=resolved]>.crl-review-flag>.flow-flag-control{fill:var(--vscode-testing-iconPassed,#3fb950)}
`;
