// Unit tests for the flow-pane RENDERER (graphical decision-tree flowchart, T2 / disc 132). vscode-free → imported directly.
import assert from "node:assert/strict";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

import { renderFlowPane as renderUnchecked, FLOW_STYLE, flowLegendChrome as legendUnchecked, wrapLabel, collectDispositionLeafKeys, toggleCriterionExpansion, expandTraversalCriteria, expandQuestionInputs } from "./flowPaneHtml.ts";

const renderFlowPane = (...args) => {
 const result=renderUnchecked(...args);
 assert.ok(!/ style=|<style\b/.test(result.html),'Every renderer fixture must be CSP-safe');
 return result;
};
const flowLegendChrome = (...args) => {
 const html=legendUnchecked(...args);
 assert.ok(!/ style=|<style\b/.test(html),'Every legend fixture must be CSP-safe');
 return html;
};

const check = test;

check('a canonical terminal displays its local guard without a foreign declaration ref',()=>{
  const action=node('handoff','action','https://example.org/PlanDefinition/RX-104|1.0',['c:G'],[],{actionKind:'use-canonical-decision'});
  const r=renderFlowPane([{decision:'D',lib:'Pol',nodeKey:'root',location:{},children:[action]}],{concepts:[concept('c:G','G')]});
  assert.match(r.html,/class="flow-guard-tab/);
  assert.ok(r.html.includes('↗ RX-104'));
  assert.ok(!r.html.includes('https://example.org/PlanDefinition/'));
  assert.ok(Object.values(r.reveals).some(v=>v.conceptNodeKey==='c:G'));
  assert.ok(!r.html.includes('data-flow-open-decision='));
});

// ── fixtures (the renderer ignores `location`, so {} suffices) ──
const node = (nodeKey, kind, label, refKeys, children = [], extra = {}) => ({
  nodeKey, nodeId: nodeKey, decision: "D", lib: "Pol", kind, label, refKeys, location: {}, children, ...extra,
});
const concept = (nodeKey, name, extra = {}) => ({
  nodeKey, name, lib: "Pol", label: `concept "${name}"`, location: {}, hasLocalCode: false, hasRepresentations: false, definitionRefs: [], ...extra,
});

// decision D: when A → recommend X; when B → use-decision D2; recommend Y (guarded by G); when Z (UNRESOLVED); otherwise → recommend Q
const structure = [{
  decision: "D", lib: "Pol", nodeKey: "d:D", location: {},
  children: [
    node("w:A", "when", "when A", ["c:A"], [node("a:X", "action", "ActX", ["act:X"], [], { actionKind: "recommend-activity" })]),
    node("w:B", "when", "when B", ["c:B"], [node("a:D2", "action", "D2", ["d:D2"], [], { actionKind: "use-decision" })]),
    node("a:Y", "action", "ActY", ["act:Y", "c:G"], [], { actionKind: "recommend-activity" }), // guarded recommend
    node("w:Z", "when", "when Z", ["c:Z"], []), // c:Z is NOT in the concept map → unresolved
    node("o", "otherwise", "otherwise", [], [node("a:Q", "action", "ActQ", ["act:Q"], [], { actionKind: "recommend-activity" })]),
  ],
}];
const concepts = [concept("c:A", "A"), concept("c:B", "B", { definitionKind: "defined-as" }), concept("c:G", "G")];
const STRUCT_KEYS = ["d:D", "w:A", "a:X", "w:B", "a:D2", "a:Y", "w:Z", "o", "a:Q"]; // every structure node

const r = renderFlowPane(structure, { concepts, revealPrefix: "g1_" });
const revVals = Object.values(r.reveals);

check("empty structure → placeholder, no anchors/reveals", () => {
  const e = renderFlowPane([]);
  assert.match(e.html, /placeholder/);
  assert.deepEqual(e.anchors, {});
  assert.deepEqual(e.reveals, {});
});

check("anchors keyed by EVERY structure nodeKey → a generated (non-nodeKey) id", () => {
  assert.deepEqual(Object.keys(r.anchors).sort(), [...STRUCT_KEYS].sort());
  for (const k of STRUCT_KEYS) {
    const a = r.anchors[k];
    assert.ok(a && typeof a.scrollTo === "string", `anchor for ${k}`);
    assert.match(a.scrollTo, /^g1_flow\d+$/, "id is a generated counter, not the nodeKey");
    assert.deepEqual(a.segmentIds, [a.scrollTo]);
  }
});

check("reveals: one {nodeKey} per structure node; the ONLY concept peek here is the guarded recommend's guard tab (c:G)", () => {
  const nodeKeys = revVals.filter((v) => "nodeKey" in v).map((v) => v.nodeKey).sort();
  assert.deepEqual(nodeKeys, [...STRUCT_KEYS].sort());
  // Dots gone (Todo 2); the a:Y recommend is guarded (guard c:G) → its "when …" TAB peeks c:G. No outline in this fixture.
  const conceptKeys = revVals.filter((v) => "conceptNodeKey" in v).map((v) => v.conceptNodeKey).sort();
  assert.deepEqual(conceptKeys, ["c:G"], "only the guard-tab peek (a:Y's guard G)");
});

check("unresolved concept (when Z → c:Z absent from map): node still selectable", () => {
  assert.ok(r.anchors["w:Z"], "w:Z still anchored");
  assert.ok(revVals.some((v) => v.nodeKey === "w:Z"), "w:Z still has a {nodeKey} reveal");
  assert.ok(!revVals.some((v) => v.conceptNodeKey === "c:Z"), "no dangling {conceptNodeKey} for the unresolved ref");
});

check("Todo 2: an unresolved `when` concept is NEUTRAL grey (isSource undefined ≠ false → NOT purple-inferred)", () => {
  // w:Z's concept c:Z is absent → isSource undefined → the base grey `.flow-when`, never `.flow-inferred` (purple).
  // An unresolved when's label falls back to the stripped structure label ("Z"); its <text> is "Z".
  const zRow = r.html.match(/class="(flow-row flow-when[^"]*)"[^>]*><title>[^<]*<\/title><rect[^>]*\/><text[^>]*>Z<\/text>/);
  assert.ok(zRow, "the unresolved when Z renders");
  assert.ok(!zRow[1].includes("flow-inferred"), "an unresolved when is NOT flow-inferred (stays neutral grey)");
});

check("Todo 2b: the peek DOT is gone; a guarded recommend now exposes its guard via a labeled, clickable 'when …' TAB", () => {
  assert.ok(!/flow-peek/.test(r.html), "no `.flow-peek` DOT glyph (the dot is removed)");
  // the a:Y recommend (guard c:G) renders a `.flow-guard-tab` labeled "when G" that peeks the guard concept.
  assert.match(r.html, /<g class="flow-guard-tab[^"]*" data-reveal="[^"]*"><title>guard: G[^<]*<\/title><rect[^>]*\/><text[^>]*>when G<\/text><\/g>/, "a labeled clickable 'when G' guard tab");
  assert.ok(revVals.some((v) => v.conceptNodeKey === "c:G"), "the guard tab peeks the guard concept G");
  // c:G has no local code is → the tab reads inferred (purple).
  assert.match(r.html, /class="flow-guard-tab flow-inferred"/, "the guard tab is bordered by the guard's Source (c:G inferred → purple)");
});

check("node shapes by kind (class counts)", () => {
  const count = (cls) => (r.html.match(new RegExp(`class="flow-row ${cls}[ "]`, "g")) || []).length; // allow trailing classes (e.g. flow-inferred)
  assert.equal(count("flow-decision"), 1);
  assert.equal(count("flow-when"), 3); // A, B, Z
  assert.equal(count("flow-activity"), 3); // X, Y, Q (recommend)
  assert.equal(count("flow-use"), 1); // D2 (use-decision)
  assert.equal(count("flow-fallback"), 1);
});

check("determination recommend leaf shows the KEY, not the dotted <category>.<key> (MV Tree is non-technical)", () => {
  const struct = [
    {
      decision: "Cov",
      lib: "Pol",
      nodeKey: "d:c",
      location: {},
      children: [
        node("o2", "otherwise", "otherwise", [], [
          node("a:u", "action", "not-certify.Unmet", ["act:u"], [], { actionKind: "recommend-activity" }),
        ]),
      ],
    },
  ];
  const rr = renderFlowPane(struct, {});
  assert.match(rr.html, />Unmet</, "leaf renders the key 'Unmet'");
  assert.doesNotMatch(rr.html, /not-certify\.Unmet/, "no dotted <category>.<key> anywhere");
  assert.doesNotMatch(rr.html, />No</, "fallback identity has no visible label");
});

check("emits a sized <svg> with numeric intrinsic width/height (scrolls, not 100%)", () => {
  const m = r.html.match(/<svg class="flow-svg"[^>]* width="(\d+)" height="(\d+)" viewBox="0 0 \1 \2"/);
  assert.ok(m, "svg with matching width/height/viewBox");
  assert.ok(Number(m[1]) > 0 && Number(m[2]) > 0);
});

check("no <style> or style= inside the SVG (CSP); FLOW_STYLE carries var() + fallbacks", () => {
  assert.ok(!/<style/.test(r.html), "no <style> element in the SVG payload");
  assert.ok(!/ style=/.test(r.html), "no inline style= attribute");
  assert.ok(/var\(--vscode-[\w-]+,#/.test(FLOW_STYLE), "FLOW_STYLE uses var(--vscode-*, fallback) pairs");
  // #187 Todo 3: the on-path highlight is the SVG-friendly RING (a rect stroke on `.flow-ring>rect`), NOT a CSS outline.
  assert.ok(/\.flow-ring>rect\{[^}]*stroke:/.test(FLOW_STYLE), "SVG-friendly on-path ring (rect stroke)");
  assert.ok(!/\.flow-row\.current>rect\{stroke:/.test(FLOW_STYLE), "Todo 3: .current no longer recolors the base rect stroke COLOUR (a stroke-WIDTH thicken is fine)");
  // #210 (disc 239): the flag-anchor focus is a THEME-ADAPTIVE neutral GLOW (drop-shadow — a SEPARATE axis from the rect
  // stroke; every semantic colour is taken), so it does NOT recolor the base border / override the protected strokes (gpt55).
  assert.ok(/\.flow-row\.node-focus>rect(?:,[^{]+)?\{filter:drop-shadow\([^}]*#ffffff/.test(FLOW_STYLE), "white .node-focus GLOW (dark theme default; may share its rule with question focus)");
  assert.ok(/body\.vscode-light \.flow-row\.node-focus>rect[^{]*\{filter:drop-shadow\([^}]*#000000/.test(FLOW_STYLE), "black .node-focus GLOW on light themes (adaptive)");
  assert.ok(!/\.flow-row\.node-focus>rect[^{]*\{[^}]*stroke:/.test(FLOW_STYLE), ".node-focus never recolors the base rect stroke (independent axis)");
});

check("grab-drag pan affordance: .flow-svg is cursor:grab + user-select:none; rows keep cursor:pointer (clickable)", () => {
  const svg = FLOW_STYLE.match(/\.flow-svg\{([^}]*)\}/)?.[1] ?? "";
  assert.match(svg, /cursor:grab/, "the tree background shows the grab hand");
  assert.match(svg, /user-select:none/, "a pan-drag over node text doesn't select it");
  assert.match(FLOW_STYLE, /\.flow-row\{cursor:pointer\}/, "rows still read as clickable (override grab)");
});

check("#210 verdict painting: .review-pass/-fail/-pending + .error-node overlay CSS exists, is NON-OUTLINE (fill, not stroke/outline)", () => {
  // The verdict overlay must be a fill tint, NOT a stroke/outline — so it coexists with .current (ring) + .failed-criterion
  // (dashed stroke) on independent SVG axes. Assert all four rules exist and set `fill` (and crucially NOT `stroke`/`outline`).
  const rules = {
    pass: FLOW_STYLE.match(/\.flow-row\.review-pass>rect\{([^}]*)\}/),
    fail: FLOW_STYLE.match(/\.flow-row\.review-fail>rect\{([^}]*)\}/),
    pending: FLOW_STYLE.match(/\.flow-row\.review-pending>rect\{([^}]*)\}/),
    error: FLOW_STYLE.match(/\.flow-row\.error-node>rect\{([^}]*)\}/),
  };
  for (const [name, rule] of Object.entries(rules)) {
    assert.ok(rule, `.${name} rule present`);
    assert.match(rule[1], /fill:/, `${name} overlay paints via fill`);
    assert.ok(!/stroke:/.test(rule[1]), `${name} overlay does NOT set stroke (independent axis from .current/.failed-criterion)`);
    assert.ok(!/outline/.test(rule[1]), `${name} overlay is non-outline`);
  }
  // pass / fail / pending must be visually DISTINCT (the three verdict colors — green / red / yellow).
  const fillOf = (r) => r[1].match(/fill:([^;]*)/)[1];
  assert.notEqual(fillOf(rules.pass), fillOf(rules.fail), "pass (green) fill ≠ fail (red) fill");
  assert.notEqual(fillOf(rules.pass), fillOf(rules.pending), "pass (green) fill ≠ pending (yellow) fill");
  assert.notEqual(fillOf(rules.fail), fillOf(rules.pending), "fail (red) fill ≠ pending (yellow) fill");
  // #210: the tree paint uses the SAME color TOKENS as the worklist verdict dropdown (`.cel-review-*`): pass→testing-
  // iconPassed, fail→testing-iconFailed, pending→charts-yellow. Lock the tokens so the two can't drift.
  assert.match(fillOf(rules.pass), /testing-iconPassed/, "pass fill = the dropdown's pass token (testing-iconPassed)");
  assert.match(fillOf(rules.fail), /testing-iconFailed/, "fail fill = the dropdown's fail token (testing-iconFailed)");
  assert.match(fillOf(rules.pending), /charts-orange/, "pending review uses orange, reserving yellow for flags");
});

check("#210: verdict overlay COEXISTS — .failed-criterion/-preempt rules are ALL stroke-only (no fill)", () => {
  // The coexistence guarantee: BOTH failed-criterion channels set ONLY stroke, so adding a verdict fill can never override
  // them. Lock that they remain stroke-based (a future fill on either would silently break the review channel). FIX 3:
  // -preempt is the 2nd #173 stroke class the fill must coexist with. #187 Todo 3: `.current` left the stroke axis (it's now
  // the `.flow-ring` on-path ring), so it's no longer here — the failed-criterion channels remain stroke-only.
  const strokeOnly = [
    [".flow-row.failed-criterion>rect", "failed-criterion (blocker)"],
    [".flow-row.failed-criterion-preempt>rect", "failed-criterion (preempt)"],
  ];
  for (const [sel, name] of strokeOnly) {
    const body = FLOW_STYLE.match(new RegExp(`${sel.replace(/[.>]/g, (c) => "\\" + c)}\\{([^}]*)\\}`))[1];
    assert.match(body, /stroke:/, `${name} is a stroke highlight`);
    assert.ok(!/[^-]fill:/.test(body), `${name} sets no fill — the review fill coexists with it`);
  }
  // FIX 4: verdict fills win the rect fill by SPECIFICITY ((0,2,1) > (0,1,1)), not order — but the EQUAL-specificity
  // error-over-pass tiebreak IS order-dependent, so assert .error-node>rect comes AFTER .review-pass>rect. Also assert the
  // verdict fills sit after EVERY fill-setting kind rule (a defensive lock: if a future kind rule were bumped to (0,2,x)).
  for (const kind of [".flow-row>rect", ".flow-decision>rect", ".flow-when>rect", ".flow-activity>rect"])
    for (const verdict of [".flow-row.review-pass>rect", ".flow-row.review-fail>rect", ".flow-row.review-pending>rect", ".flow-row.error-node>rect"])
      assert.ok(FLOW_STYLE.indexOf(kind) < FLOW_STYLE.indexOf(verdict), `${verdict} sits after the ${kind} kind fill`);
  assert.ok(
    FLOW_STYLE.indexOf(".flow-row.review-pass>rect") < FLOW_STYLE.indexOf(".flow-row.error-node>rect"),
    "error-over-pass: .error-node>rect comes AFTER .review-pass>rect (equal-specificity last-wins tiebreak)",
  );
});

check("#177 slice 4: .this-node marker uses a PROVEN stroke (NOT outline), wins the stroke axis by order, coexists with the done/error fill", () => {
  // FIX 1 (impl review): the tree marker must NOT rely on `outline` on an SVG rect — this repo's evidence is outline does
  // NOT paint here (it's why .current/.failed-criterion switched to stroke). So .this-node>rect paints a `stroke`, NO outline,
  // NO fill. Against the other STROKE channels (.current/.failed-criterion/-preempt) it intentionally WINS by being ordered
  // LAST (equal specificity, later-wins); against the FILL channels (.review-pass/-fail/-pending/.error-node) it COEXISTS (stroke + fill layer).
  const rule = FLOW_STYLE.match(/\.flow-row\.this-node>rect\{([^}]*)\}/);
  assert.ok(rule, ".flow-row.this-node>rect rule present");
  assert.match(rule[1], /stroke:/, "this-node marks via stroke (the PROVEN-painting SVG axis, like .current)");
  assert.ok(!/outline/.test(rule[1]), "this-node does NOT use outline (outline does not paint on the SVG rect here)");
  assert.ok(!/[^-]fill:/.test(rule[1]), "this-node sets NO fill — coexists with the verdict fills (the fill axis)");
  // Ordered AFTER the stroke channels so the focused-question marker wins when a node is also a criterion. (#187 Todo 3:
  // `.current` is no longer a rect-stroke channel — it's the ring — so it's dropped from this ordering list.)
  for (const sel of [".flow-row.failed-criterion>rect", ".flow-row.failed-criterion-preempt>rect"])
    assert.ok(
      FLOW_STYLE.indexOf(sel + "{") < FLOW_STYLE.indexOf(".flow-row.this-node>rect{"),
      `.this-node>rect comes AFTER ${sel} (later-wins, so the marker overrides the transient ${sel} stroke)`,
    );
  // The verdict FILL rules are UNTOUCHED (still fill, no stroke) — stroke + fill layer, so a green+focused node shows both.
  for (const sel of [".flow-row.review-pass>rect", ".flow-row.review-fail>rect", ".flow-row.review-pending>rect", ".flow-row.error-node>rect"]) {
    const b = FLOW_STYLE.match(new RegExp(`${sel.replace(/[.>]/g, (c) => "\\" + c)}\\{([^}]*)\\}`))[1];
    assert.match(b, /fill:/, `${sel} still paints via fill (untouched by the slice-4 stroke)`);
    assert.ok(!/stroke:/.test(b), `${sel} sets no stroke — the this-node stroke layers over its fill`);
  }
});

// ── #210: collectDispositionLeafKeys (the host leaf set for the verdict fold's leaf-red precedence) ──
check("#210 collectDispositionLeafKeys: recommend-activity actions ARE leaves; use-decision + when/otherwise/decision are NOT", () => {
  // `structure` (top of file): w:A→a:X (recommend), w:B→a:D2 (use-decision), a:Y (guarded recommend), otherwise→a:Q (recommend).
  const leaves = collectDispositionLeafKeys(structure);
  assert.deepEqual([...leaves].sort(), ["a:Q", "a:X", "a:Y"], "the three recommend-activity tips (incl the otherwise → recommend)");
  assert.ok(!leaves.has("a:D2"), "a use-decision action is interior delegation glue — NOT a leaf");
  assert.ok(!leaves.has("w:A") && !leaves.has("o") && !leaves.has("d:D"), "when/otherwise/decision are never leaves");
});
check('result order follows rendered vertical positions through first/otherwise projection and multiple decisions',()=>{
 const result=key=>node(key,'action',key,[],[],{actionKind:'recommend-activity'});
 const branch=(key,children,extra={})=>node(key,'when',key,[],children,extra);
 const otherwise=(key,children)=>node(key,'otherwise','otherwise',[],children);
 const decision=(key,children)=>({decision:key,lib:'Pol',nodeKey:key,location:{},childrenQualifier:'first',children});
 const simple=decision('simple',[branch('a',[result('one')]),branch('b',[result('two')]),otherwise('else',[result('three')])]);
 const nested=decision('nested',[branch('outer',[branch('inner',[result('four')]),otherwise('inner-else',[result('five')])],{childrenQualifier:'first'}),otherwise('outer-else',[result('six')])]);
 const bare=decision('bare',[branch('guard',[result('guard-result')]),result('bare-result')]);
 for(const forest of [[simple],[nested],[simple,nested],[bare],[{...bare,childrenQualifier:'all'}],[{...bare,childrenQualifier:'any'}]]){
  const rendered=renderFlowPane(forest),keys=[...collectDispositionLeafKeys(forest)];
  const positions=keys.map(key=>{
   const id=rendered.anchors[key].scrollTo;
   const row=rendered.html.match(new RegExp('<g id="'+id+'"[^>]*>([\\s\\S]*?)</g>'));
   assert.ok(row,key+' renders');
   const y=row[1].match(/<rect[^>]*\sy="([^"]+)"/);
   assert.ok(y,key+' has a visible box');
   return {key,y:Number(y[1])};
  });
  for(let i=1;i<positions.length;i++)assert.ok(positions[i].y>positions[i-1].y,'result rows strictly follow structural order');
 }
});
check("#210 collectDispositionLeafKeys: a branch with MULTIPLE recommends → ALL are leaves; forest-wide; empty → empty", () => {
  const multi = [
    { decision: "M", lib: "Pol", nodeKey: "d:M", location: {}, children: [
      node("mw", "when", "when", ["c:A"], [
        node("m1", "action", "R1", ["act:1"], [], { actionKind: "recommend-activity" }),
        node("m2", "action", "R2", ["act:2"], [], { actionKind: "recommend-activity" }),
      ]),
    ] },
    { decision: "N", lib: "Pol", nodeKey: "d:N", location: {}, children: [
      node("n1", "action", "R3", ["act:3"], [], { actionKind: "recommend-activity" }),
    ] },
  ];
  assert.deepEqual([...collectDispositionLeafKeys(multi)].sort(), ["m1", "m2", "n1"], "all recommends across the whole forest");
  assert.equal(collectDispositionLeafKeys([]).size, 0, "empty forest → empty leaf set");
});

check("disc 164: .diverter overlay uses a stroke (NOT outline/fill), ordered AFTER .current but BEFORE .failed-criterion, and .this-node still wins", () => {
  const rule = FLOW_STYLE.match(/\.flow-row\.diverter>rect\{([^}]*)\}/);
  assert.ok(rule, ".flow-row.diverter>rect rule present");
  assert.match(rule[1], /stroke:/, "diverter marks via stroke (the proven-painting SVG axis; outline does not paint here)");
  assert.ok(!/outline/.test(rule[1]), "diverter does NOT use outline on the SVG rect");
  assert.ok(!/[^-]fill:/.test(rule[1]), "diverter sets NO fill — it is a stroke channel");
  assert.match(rule[1], /stroke-dasharray:1 3/, "dotted (1 3) — distinct from the dashed (4 2) failed-criterion channels");
  // Ordered BEFORE .failed-criterion so a real blocker (red) wins over a diverter on the rare fail-overlap. (#187 Todo 3:
  // the old "after .current" ordering is moot — `.current` is no longer a rect-stroke channel.)
  assert.ok(
    FLOW_STYLE.indexOf(".flow-row.diverter>rect{") < FLOW_STYLE.indexOf(".flow-row.failed-criterion>rect{"),
    ".diverter>rect comes BEFORE .failed-criterion>rect (a blocker stroke wins over a diverter on overlap)",
  );
  // And the focus marker still wins over the diverter (this-node is ordered last among strokes).
  assert.ok(
    FLOW_STYLE.indexOf(".flow-row.diverter>rect{") < FLOW_STYLE.indexOf(".flow-row.this-node>rect{"),
    ".this-node>rect comes AFTER .diverter>rect (focus overrides the diverter overlay)",
  );
});

check("XSS: labels are escaped in <text> and <title>", () => {
  const evil = renderFlowPane([{ decision: 'X"><script>alert(1)</script>', lib: "Pol", nodeKey: "d:x", location: {}, children: [] }]);
  assert.ok(!/<script>/.test(evil.html), "no raw <script>");
  assert.ok(/&lt;script&gt;/.test(evil.html), "escaped");
});

check("deterministic: two renders of the same input are byte-identical", () => {
  assert.equal(renderFlowPane(structure, { concepts, revealPrefix: "g1_" }).html, r.html);
});

check("LAYOUT INVARIANT: no two nodes at the same depth (x) have overlapping y-boxes", () => {
  const rects = [...r.html.matchAll(/<g id="[^"]+"[^>]*><title>[^<]*<\/title><rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)].map((m) => ({
    x: +m[1], y: +m[2], h: +m[4],
  }));
  assert.ok(rects.filter((rc) => rc.h === 44).length === STRUCT_KEYS.length - 1, "one node rect per visible structure node; otherwise is only an identity");
  const byX = new Map();
  for (const rc of rects) (byX.get(rc.x) ?? byX.set(rc.x, []).get(rc.x)).push(rc);
  for (const [, col] of byX) {
    col.sort((a, b) => a.y - b.y);
    for (let i = 1; i < col.length; i++)
      assert.ok(col[i].y >= col[i - 1].y + col[i - 1].h, `overlap at x=${col[i].x}: y=${col[i - 1].y} vs ${col[i].y}`);
  }
});

check("forest: two decisions get disjoint vertical bands (no cross-tree overlap at depth 0)", () => {
  const two = renderFlowPane([
    { decision: "A", lib: "Pol", nodeKey: "d:A", location: {}, children: [node("aw", "when", "when A", ["c:A"], [node("aa", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })])] },
    { decision: "B", lib: "Pol", nodeKey: "d:B", location: {}, children: [node("ba", "action", "Y", ["act:Y"], [], { actionKind: "recommend-activity" })] },
  ], { concepts });
  // decision roots are the two depth-0 rects (x === smallest x); their y must differ by at least the node height
  const rects = [...two.html.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)].map((m) => ({ x: +m[1], y: +m[2], h: +m[4] }));
  const minX = Math.min(...rects.map((rc) => rc.x));
  const roots = rects.filter((rc) => rc.x === minX).sort((a, b) => a.y - b.y);
  assert.equal(roots.length, 2);
  assert.ok(roots[1].y >= roots[0].y + roots[0].h, "decision B's root does not overlap A's");
});

check("INVARIANT: flow anchors cover EVERY structure nodeKey (the cockpit reuses crl anchor-key sets for the tree pane)", () => {
  // The cockpit highlights the tree by reusing the CRL pane's anchor-key sets; if the flow renderer ever dropped a
  // structure node from `anchors`, that node would silently stop highlighting with no failing shell test. Lock it here,
  // fixture-independent (walk the structure rather than a hand-listed set).
  const keys = [];
  const walk = (n) => { keys.push(n.nodeKey); n.children.forEach(walk); };
  for (const d of structure) { keys.push(d.nodeKey); d.children.forEach(walk); }
  for (const k of keys) assert.ok(r.anchors[k], `flow must anchor structure node ${k}`);
});

check("GOLDEN coords pin COL/ROW/midpoint/rounding (a uniform shift/scale would pass relative-only checks)", () => {
  // d:D is the first node (flow0): depth 0 → x=32; its 5 branches occupy slots 0..4 → midpoint y=2 → round(32+2*58)=148 (ROW=58).
  assert.match(r.html, /<g id="g1_flow0"[^>]* class="flow-row flow-decision[^"]*" data-reveal="[^"]*"><title>[^<]*<\/title><rect x="32" y="148"/);
  // a:X is depth 2 (decision→when→action), slot 0 → x=32+2*220=472, y=round(32+0)=32; box height NODE_H=44 (#208).
  assert.ok(r.html.includes('<rect x="472" y="32" width="168" height="44"'), "depth-2 leaf at the expected column/row");
});

check("nested when-children (when → when → action) lay out without same-depth overlap", () => {
  const nested = renderFlowPane([{
    decision: "N", lib: "Pol", nodeKey: "d:N", location: {},
    children: [
      node("nw1", "when", "when A", ["c:A"], [
        node("nw2", "when", "when B", ["c:B"], [node("nx", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
        node("no", "otherwise", "otherwise", [], [node("ny", "action", "Y", ["act:Y"], [], { actionKind: "recommend-activity" })]),
      ]),
      node("nq", "action", "Q", ["act:Q"], [], { actionKind: "recommend-activity" }),
    ],
  }], { concepts });
  const rects = [...nested.html.matchAll(/<g id="[^"]+"[^>]*><title>[^<]*<\/title><rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)].map((m) => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4] })).filter((rc) => rc.w >= 100); // NODE rects only (excl. the start-node count-badge pill, w=44)
  assert.equal(rects.length, 6); // d:N, nw1, nq, nw2, nx, ny; No is a compact connector badge
  const byX = new Map();
  for (const rc of rects) (byX.get(rc.x) ?? byX.set(rc.x, []).get(rc.x)).push(rc);
  for (const [, col] of byX) {
    col.sort((a, b) => a.y - b.y);
    for (let i = 1; i < col.length; i++) assert.ok(col[i].y >= col[i - 1].y + col[i - 1].h, "no same-depth overlap in a nested tree");
  }
});

check("#203 start-node chrome mirror: the FIRST decision root carries a hidden count-badge pill + startNodeGid; ONLY the first root", () => {
  const two = renderFlowPane([
    { decision: "First", lib: "Pol", nodeKey: "d:First", location: {}, children: [node("a1", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })] },
    { decision: "Second", lib: "Pol", nodeKey: "d:Second", location: {}, children: [node("a2", "action", "Y", ["act:Y"], [], { actionKind: "recommend-activity" })] },
  ], { concepts });
  // exactly ONE start-flag badge, and startNodeGid points at the first root's <g>
  assert.equal([...two.html.matchAll(/class="flow-startflag-badge"/g)].length, 1, "only the first/primary root gets the count badge");
  assert.ok(two.startNodeGid, "startNodeGid is set");
  const startG = two.html.match(new RegExp(`<g id="${two.startNodeGid}"[\\s\\S]*?flow-startflag-badge`));
  assert.ok(startG, "the count badge lives INSIDE the start node's <g>");
  // hidden by default; a text slot the host fills; CSS reveals on .has-startflag
  assert.match(two.html, /<g class="flow-startflag-badge" data-mv-flag-badge="1">/); // reuses the flag-list click channel (catch-all)
  assert.match(two.html, /<text class="flow-startflag-text"[^>]*><\/text>/); // empty until the host posts the count
  assert.match(FLOW_STYLE, /\.flow-startflag-badge\{display:none/); // hidden
  assert.match(FLOW_STYLE, /\.flow-row\.has-startflag \.flow-startflag-badge\{display:inline\}/); // shown on the host class
});

check("Todo 2: a use-decision renders flow-use (NEUTRAL grey + dashed, NOT blue); its guard shows via the same 'when …' tab", () => {
  const g = renderFlowPane([{
    decision: "G", lib: "Pol", nodeKey: "d:G", location: {},
    children: [node("guse", "action", "Target", ["d:Target", "c:G"], [], { actionKind: "use-decision" })],
  }], { concepts });
  assert.ok(/class="flow-row flow-use"/.test(g.html), "use-decision renders as a flow-use node");
  assert.match(FLOW_STYLE, /\.flow-use>rect\{[^}]*stroke:var\(--vscode-descriptionForeground/, "flow-use border is NEUTRAL grey (not blue textLink)");
  assert.ok(!/flow-peek/.test(g.html), "no peek DOT glyph");
  assert.match(g.html, /class="flow-guard-tab[^"]*"[^>]*><title>guard: G/, "a guarded use-decision shows its guard via the 'when …' tab too");
  assert.ok(Object.values(g.reveals).some((v) => v.conceptNodeKey === "c:G"), "the guard tab peeks G");
});

// ── #187 Option-C: composite `defined as` → an indented operator OUTLINE (ANY OF / ALL OF / NOT rows + leaf boxes) ──
// DefExpr fixtures: a `ref` edge carries the operand's static flags; a `dentry` is a concept's operator-tree entry.
const dref = (name, nodeKey, { hasCodeIs = true, isInferred = false, hasDefinedAs = false } = {}) => ({
  kind: "ref", ref: { name, lib: "Pol", crossLib: false, nodeKey, hasCodeIs, leafEligible: !hasDefinedAs, isInferred, hasDefinedAs },
});
const dext = (name) => ({ kind: "ref", ref: { name, lib: "Other", crossLib: true, leafEligible: false } });
const dor = (...operands) => ({ kind: "or", operands });
const dand = (...operands) => ({ kind: "and", operands });
const dnot = (operand) => ({ kind: "not", operand });
const dentry = (nodeKey, name, body, { hasCodeIs = false, isInferred = true } = {}) => ({ nodeKey, lib: "Pol", name, hasCodeIs, leafEligible: false, isInferred, hasDefinedAs: true, body });
const defExprOf = (map) => (_lib, name) => map[name];
const leafRowsOf = (html) => [...html.matchAll(/<g id="[^"]*"[^>]* class="(flow-row flow-leaf[^"]*)"[^>]*>.*?<text[^>]*>([^<]*)<\/text>/g)].map((m) => ({ cls: m[1], label: m[2] }));

check("Option-C: an INFERRED composite when renders an ANY OF outline of leaf rows (def-edge, non-Source grey, select-owning-when, path-keyed anchor, NO top OR)", () => {
  // when B (c:B, inferred — no code is) `defined as` (L1 or L2); L2 has no code is.
  const map = { B: dentry("c:B", "B", dor(dref("L1", "c:L1"), dref("L2", "c:L2", { hasCodeIs: false }))) };
  const rr = renderFlowPane(structure, { concepts, revealPrefix: "g2_", defExpr: defExprOf(map) });
  const leafRows = leafRowsOf(rr.html);
  assert.deepEqual(leafRows.map((l) => l.label).sort(), ["L1", "L2"], "two leaf rows (L1, L2)");
  assert.ok(/class="flow-outline flow-op flow-logic-label"><text[^>]*>ANY OF</.test(rr.html), "an ANY OF operator label row (or → any of)");
  assert.ok(!/flow-topor/.test(rr.html), "an INFERRED composite (no code is) has NO top-OR row");
  assert.ok(/class="flow-def-edge"/.test(rr.html), "outline connectors use the distinct flow-def-edge, not flow-edge");
  assert.ok(leafRows.find((l) => l.label === "L2").cls.includes("flow-inferred"), "L2 (no code-is) → inferred (purple solid border)");
  assert.ok(!leafRows.find((l) => l.label === "L1").cls.includes("flow-inferred"), "L1 (code-is) → NOT inferred (grey solid border — like a main question)");
  // #216: each leaf reveals a SUB-QUESTION hit carrying its OWN stable `leaf::` key (resolved host-side to the cases where
  // the operand is TRUE on-path), NOT a concept peek and NOT a static {nodeKey}.
  const leafKeys = [...rr.html.matchAll(/<g id="[^"]*"[^>]* class="flow-row flow-leaf[^"]*"[^>]*data-reveal="([^"]*)"/g)].map((m) => m[1]);
  assert.equal(leafKeys.length, 2, "two leaf rows carry a reveal");
  for (const k of leafKeys) {
    assert.ok(rr.reveals[k].subQuestionLeafKey && rr.reveals[k].subQuestionLeafKey.startsWith("leaf::"), "a leaf's reveal is a {subQuestionLeafKey} carrying its own leaf:: key");
    assert.ok(!rr.reveals[k].nodeKey && !rr.reveals[k].conceptNodeKey, "a leaf reveal is NEITHER a static {nodeKey} nor a {conceptNodeKey} peek");
  }
  assert.ok(!Object.values(rr.reveals).some((v) => v.conceptNodeKey === "c:L1" || v.conceptNodeKey === "c:L2"), "leaves no longer PEEK their own concept");
  assert.equal(Object.keys(rr.anchors).filter((k) => k.startsWith("leaf::")).length, 2, "ONLY the 2 leaf rows anchor (op rows are render-only)");
});

check("Option-C: a level with more than the cap collapses the remainder into a '+N more' render-only stub", () => {
  const ops = Array.from({ length: 13 }, (_, i) => dref(`K${i}`, `c:K${i}`));
  const map = { B: dentry("c:B", "B", { kind: "or", operands: ops }) };
  const rr = renderFlowPane(structure, { concepts, revealPrefix: "g3_", defExpr: defExprOf(map) });
  const leafLabels = leafRowsOf(rr.html).map((l) => l.label);
  assert.equal(leafLabels.filter((l) => l.startsWith("K")).length, 10, "at most DEF_EXPR_CAP (10) leaves shown");
  assert.match(rr.html, /<g id="[^"]*"[^>]* class="flow-outline flow-more"><title>[^<]*<\/title><rect[^>]*\/><text[^>]*>\+3 more<\/text><\/g>/, "the remaining 3 → a '+3 more' render-only stub (no data-reveal)");
  assert.ok(!Object.keys(rr.leafConcepts).some((k) => k.endsWith('"more"]')), "the '+N more' stub gets NO leafConcepts entry");
  assert.equal(Object.keys(rr.leafConcepts).length, 10, "exactly the 10 shown leaves have leafConcepts entries");
});

check("Option-C: a nested composite operand indents DEEPER + rows never overlap in a column", () => {
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:C", "when", "when C", ["c:C"], [node("a:C", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
    node("w:C2", "when", "when C2", ["c:C2"], [node("a:C2", "action", "Y", ["act:Y"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const cs = [concept("c:C", "C", { definitionKind: "defined-as" }), concept("c:C2", "C2")];
  // C `defined as` L; L is ITSELF a composite `defined as` La → La nests one indent under L.
  const map = {
    C: dentry("c:C", "C", dref("L", "c:L", { hasCodeIs: false, isInferred: true, hasDefinedAs: true })),
    L: dentry("c:L", "L", dref("La", "c:La")),
  };
  const rr = renderFlowPane(struct, { concepts: cs, revealPrefix: "g4_", defExpr: defExprOf(map) });
  const leafX = (name) => +rr.html.match(new RegExp(`<rect x="(\\d+)"[^>]*/><text[^>]*>${name}</text>`))[1];
  assert.ok(leafX("La") > leafX("L"), "the nested operand La indents DEEPER than its parent leaf L");
  const rects = [...rr.html.matchAll(/<g id="[^"]+"[^>]*><title>[^<]*<\/title><rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)].map((m) => ({ x: +m[1], y: +m[2], h: +m[4] }));
  assert.ok(rects.filter(r=>r.h<44).length>=2,"nested outline bodies participate in overlap check");
  const byX = new Map();
  for (const rc of rects) (byX.get(rc.x) ?? byX.set(rc.x, []).get(rc.x)).push(rc);
  for (const [, col] of byX) { col.sort((a, b) => a.y - b.y); for (let i = 1; i < col.length; i++) assert.ok(col[i].y >= col[i - 1].y + col[i - 1].h, `overlap at x=${col[i].x}`); }
});

check("Option-C: leafConcepts join — path-keyed, nested leaves inherit the TOP when, external operand omitted, keys match anchors", () => {
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:C", "when", "when C", ["c:C"], [node("a:C", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const cs = [concept("c:C", "C", { definitionKind: "defined-as" })];
  const map = {
    C: dentry("c:C", "C", dor(dref("L", "c:L", { hasCodeIs: false, isInferred: true, hasDefinedAs: true }), dext("X"))),
    L: dentry("c:L", "L", dref("La", "c:La")),
  };
  const rr = renderFlowPane(struct, { concepts: cs, defExpr: defExprOf(map) });
  const entries = Object.entries(rr.leafConcepts);
  assert.ok(!entries.some(([, v]) => v.name === "X"), "a cross-lib operand is an external stub → NO leafConcepts entry");
  assert.ok(/class="flow-outline flow-ext"/.test(rr.html), "the cross-lib operand renders as an external stub row");
  const L = entries.find(([, v]) => v.name === "L");
  const La = entries.find(([, v]) => v.name === "La");
  assert.ok(L && La, "L and La both have leafConcepts entries");
  assert.equal(L[1].lib, "Pol");
  assert.equal(L[1].topWhenKey, "w:C", "L's owning composite when is w:C");
  assert.equal(La[1].topWhenKey, "w:C", "the NESTED leaf La inherits the SAME top when (w:C), not its parent leaf");
  for (const [k] of entries) assert.ok(rr.anchors[k], `leafConcepts key ${k} has a matching anchor`);
});

check("Option-C: the SAME concept at two positions gets DISTINCT path-keyed anchors + leafConcepts (no collision)", () => {
  // when B `defined as` ((A or Bx) and (A or D)) — concept A appears at TWO positions.
  const map = { B: dentry("c:B", "B", dand(dor(dref("A", "c:A"), dref("Bx", "c:Bx")), dor(dref("A", "c:A"), dref("D", "c:D")))) };
  const rr = renderFlowPane(structure, { concepts, revealPrefix: "g5_", defExpr: defExprOf(map) });
  const aAnchors = Object.keys(rr.anchors).filter((k) => k.startsWith("leaf::") && k.endsWith('"c:A"]'));
  assert.equal(aAnchors.length, 2, "concept A at two positions → TWO distinct anchors (positional key, not one overwritten)");
  assert.ok(new Set(aAnchors).size === 2, "the two A anchors are DISTINCT keys (JSON-structured, collision-proof)");
  assert.equal(Object.entries(rr.leafConcepts).filter(([, v]) => v.name === "A").length, 2, "A gets TWO leafConcepts entries (the Todo-5 verdict join is not corrupted)");
});

check("Option-C: an inferred alias does not invent an ANY OF operator", () => {
  const cs = [concept("c:C", "C", { definitionKind: "defined-as" })];
  const struct2 = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:C", "when", "when C", ["c:C"], [node("a:C", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const map = { C: dentry("c:C", "C", dref("L", "c:L")) }; // C `defined as` L — a single bare ref
  const rr = renderFlowPane(struct2, { concepts: cs, defExpr: defExprOf(map) });
  assert.ok(!rr.html.includes("flow-logic-label"), "a bare alias has no authored ANY OF");
  assert.ok(leafRowsOf(rr.html).some((l) => l.label === "L"), "the wrapped leaf L renders under it");
  assert.ok(!/flow-topor/.test(rr.html), "still no top-OR (it's inferred)");
});

check("Option-C: a body-less composite when (no branch body) sits ATOP its outline, no overlap", () => {
  const cs = [concept("c:C", "C", { definitionKind: "defined-as" })];
  const struct2 = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:C", "when", "when C", ["c:C"], []), // NO branch body (unreachable in practice, but the layout must not overlap)
  ] }];
  const map = { C: dentry("c:C", "C", dor(dref("L1", "c:L1"), dref("L2", "c:L2"))) };
  const rr = renderFlowPane(struct2, { concepts: cs, defExpr: defExprOf(map) });
  assert.equal(leafRowsOf(rr.html).map((l) => l.label).sort().join(), "L1,L2", "the outline leaves still render");
  const whenY = +rr.html.match(/<rect x="\d+" y="(\d+)" width="168"/)[1]; // the when box (NODE_W=168)
  const leafYs = [...rr.html.matchAll(/<rect x="\d+" y="(\d+)" width="150"/g)].map((m) => +m[1]); // outline leaf boxes
  assert.ok(whenY < Math.min(...leafYs), "the body-less composite sits ABOVE its outline rows (not centered within them)");
});

check("Option-C: the outline is TOP-aligned to its when (just below it), NOT sunk to the bottom of a tall branch body", () => {
  // when C has a TALL branch body (6 sibling whens → a deep band) AND a composite `defined as` outline. Before the
  // top-align fix the outline was appended AFTER the band (sunk to the bottom); now it hangs just below the node.
  const kids = Array.from({ length: 6 }, (_, i) => node(`w:C${i}`, "when", `when C${i}`, [`c:C${i}`], [node(`a:${i}`, "action", `X${i}`, [`act:${i}`], [], { actionKind: "recommend-activity" })]));
  const struct2 = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [node("w:C", "when", "when C", ["c:C"], kids)] }];
  const cs = [concept("c:C", "C", { definitionKind: "defined-as" }), ...Array.from({ length: 6 }, (_, i) => concept(`c:C${i}`, `C${i}`))];
  const map = { C: dentry("c:C", "C", dor(dref("L1", "c:L1"), dref("L2", "c:L2"))) };
  const rr = renderFlowPane(struct2, { concepts: cs, defExpr: defExprOf(map) });
  const cY = +rr.html.match(/<rect x="\d+" y="(\d+)" width="168"[^>]*\/><text[^>]*>C<\/text>/)[1];
  const l1Y = +rr.html.match(/<rect x="\d+" y="(\d+)" width="150"[^>]*\/><text[^>]*>L1<\/text>/)[1];
  const maxBranchY = Math.max(...[...rr.html.matchAll(/<rect x="\d+" y="(\d+)" width="168"/g)].map((m) => +m[1]));
  assert.ok(l1Y > cY, "the outline hangs BELOW the when");
  assert.ok(l1Y < maxBranchY, "the outline is TOP-aligned — it starts before the branch body's bottom, not sunk beneath it");
  assert.ok(l1Y - cY < 4 * (34 + 14), "the first outline leaf is within a few rows of the when (top-aligned), not the full branch-body height below");
});

check("Option-C: a SOURCE composite (has code is) gets a top-OR row; a NOT renders a NOT row + its operand", () => {
  const cs = [concept("c:S", "S", { definitionKind: "defined-as", hasLocalCode: true })];
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:S", "when", "when S", ["c:S"], [node("a:S", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const map = { S: { nodeKey: "c:S", lib: "Pol", name: "S", hasCodeIs: true, leafEligible: false, isInferred: false, hasDefinedAs: true, body: dor(dref("L1", "c:L1"), dnot(dref("L2", "c:L2"))) } };
  const rr = renderFlowPane(struct, { concepts: cs, defExpr: defExprOf(map) });
  assert.ok(/class="flow-outline flow-topor"><text[^>]*>OR</.test(rr.html), "a SOURCE (both-rep) composite shows a top-OR row");
  assert.ok(/class="flow-outline flow-op flow-logic-label"><text[^>]*>ANY OF</.test(rr.html), "with the ANY OF body below it");
  assert.ok(/class="flow-outline flow-op"><text[^>]*>NOT</.test(rr.html), "a NOT operator row");
  assert.ok(leafRowsOf(rr.html).some((l) => l.label === "L2"), "the NOT's operand L2 is still rendered (never dropped)");
});

// ── #187 Todo 2: border semantics (inferred purple / source grey, determinations green+gold, dots gone) ──
check("Todo 2: `when` border — inferred (no code is) → flow-inferred (purple); Source (has code is) → neutral grey", () => {
  const cs = [concept("c:S", "S", { hasLocalCode: true }), concept("c:I", "I", { definitionKind: "defined-as" })];
  const st = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:S", "when", "when S", ["c:S"], [node("a:s", "action", "certify.Approve", ["act:s"], [], { actionKind: "recommend-activity" })]),
    node("w:I", "when", "when I", ["c:I"], [node("a:i", "action", "certify.Approve", ["act:i"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const rr = renderFlowPane(st, { concepts: cs });
  const whenCls = (name) => rr.html.match(new RegExp(`class="(flow-row flow-when[^"]*)"[^>]*><title>[^<]*</title><rect[^>]*/><text[^>]*>${name}</text>`))[1];
  assert.ok(!whenCls("S").includes("flow-inferred"), "a Source when (has code is) → neutral grey (no flow-inferred)");
  assert.ok(whenCls("I").includes("flow-inferred"), "an inferred when (no code is) → flow-inferred (purple)");
});

check("#210: EVERY recommend leaf (incl. determinations) is neutral flow-activity — no PA-specific certify/not-certify border", () => {
  const st = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w1", "when", "when A", ["c:A"], [node("aC", "action", "certify.Approve", ["act:c"], [], { actionKind: "recommend-activity" })]),
    node("w2", "when", "when B", ["c:B"], [node("aN", "action", "not-certify.Deny", ["act:n"], [], { actionKind: "recommend-activity" })]),
    node("w3", "when", "when G", ["c:G"], [node("aP", "action", "pended.Info", ["act:p"], [], { actionKind: "recommend-activity" })]),
    node("o", "otherwise", "otherwise", [], [node("aO", "action", "Order MRI", ["act:o"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const rr = renderFlowPane(st, { concepts });
  const actCls = (label) => rr.html.match(new RegExp(`class="(flow-row flow-[a-z]+)[^"]*"[^>]*><title>[^<]*</title><rect[^>]*/><text[^>]*>${label}</text>`))[1];
  // ALL four (certify / not-certify / pended / ordinary) are now the SAME neutral flow-activity grey (#210: de-PA-specific).
  assert.equal(actCls("Approve"), "flow-row flow-activity", "certify.* → neutral (no green border)");
  assert.equal(actCls("Deny"), "flow-row flow-activity", "not-certify.* → neutral (no gold border)");
  assert.equal(actCls("Info"), "flow-row flow-activity", "pended.* → neutral (no gold border)");
  assert.equal(actCls("Order MRI"), "flow-row flow-activity", "an ordinary activity → neutral flow-activity");
  assert.ok(!/flow-certify|flow-notcertify/.test(rr.html), "no flow-certify/flow-notcertify class is emitted at all");
  // a neutral recommend leaf must ALSO get flow-greyborder so its grey border HIDES under the on-path ring (like other
  // neutral nodes) — the actCls regex above discards trailing classes, so assert the FULL class string here.
  const fullCls = (label) => rr.html.match(new RegExp(`class="(flow-row flow-activity[^"]*)"[^>]*><title>[^<]*</title><rect[^>]*/><text[^>]*>${label}</text>`))[1];
  for (const label of ["Approve", "Deny", "Info", "Order MRI"])
    assert.ok(fullCls(label).includes("flow-greyborder"), `${label} leaf is flow-greyborder (grey border hides under the ring, like every neutral node)`);
});

check("Todo 2 / #210: FLOW_STYLE — decision grey, NO certify/not-certify rules, inferred purple; NO peek / non-source / textLink-blue", () => {
  assert.match(FLOW_STYLE, /\.flow-decision>rect\{[^}]*stroke:var\(--vscode-descriptionForeground/, "decision border is neutral grey (not focusBorder blue)");
  assert.ok(!/flow-certify|flow-notcertify/.test(FLOW_STYLE), "#210: the certify/not-certify leaf-border rules are REMOVED (de-PA-specific)");
  assert.match(FLOW_STYLE, /\.flow-when\.flow-inferred>rect\{[^}]*charts-purple/, "inferred when → purple");
  assert.match(FLOW_STYLE, /\.flow-leaf\.flow-inferred>rect\{[^}]*charts-purple/, "inferred outline leaf → purple (still dashed via .flow-leaf)");
  // #210: the inferred (purple) OFF-PATH border is slightly heavier (1.4) than the grey Source border (operator ask). The
  // on-path thicken (.current/.flow-leaf-yes>rect 2.5/2) is equal-specificity but later in the sheet, so a ringed node still wins.
  assert.match(FLOW_STYLE, /\.flow-when\.flow-inferred>rect\{[^}]*stroke-width:1\.4/, "inferred when off-path border thickened to 1.4");
  assert.match(FLOW_STYLE, /\.flow-leaf\.flow-inferred>rect\{[^}]*stroke-width:1\.4/, "inferred leaf off-path border thickened to 1.4");
  assert.ok(!/flow-peek/.test(FLOW_STYLE), "no peek-dot CSS");
  assert.ok(!/flow-nonsource/.test(FLOW_STYLE), "no non-source FILL CSS (border carries the signal now)");
  assert.ok(!/textLink-foreground/.test(FLOW_STYLE), "use-decision is no longer blue (textLink)");
  // #218: blue (focusBorder) is reserved for the ring AND the legend swatch that DECODES the ring (.fc-sw-ring) — nowhere else.
  assert.match(FLOW_STYLE, /\.flow-pin/, "leaf pin uses selection chrome");
  assert.match(FLOW_STYLE, /\.fc-sw-ring\{border:[^}]*var\(--vscode-focusBorder/, "the legend ring swatch uses the SAME focusBorder token as the ring");
});

check("#210 flowchart shape: the decision ROOT (start) + a recommend LEAF (end) are STADIUMS (rx=NODE_H/2); when/use-decision are rects (rx=6)", () => {
  const st = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w1", "when", "when A", ["c:A"], [node("aR", "action", "Approve", ["act:r"], [], { actionKind: "recommend-activity" })]),
    node("aU", "action", "Sub", ["d:Sub", "c:A"], [], { actionKind: "use-decision" }),
  ] }];
  const rr = renderFlowPane(st, { concepts });
  // rx of each node's BODY rect (the first <rect> right after its <title>), keyed by the node's identity CLASS.
  const rxOfKind = (kindCls) => rr.html.match(new RegExp(`<g id="[^"]*"[^>]* class="flow-row ${kindCls}[^"]*"[^>]*><title>[^<]*</title><rect[^>]*rx="([^"]*)"`))[1];
  assert.equal(rxOfKind("flow-decision"), String(44 / 2), "the decision ROOT is a stadium (rx = NODE_H/2 = 22)");
  assert.equal(rxOfKind("flow-activity"), String(44 / 2), "a recommend-activity LEAF is a stadium (rx = 22)");
  assert.equal(rxOfKind("flow-when"), "6", "a `when` is a rounded RECT (rx 6), not a stadium");
  assert.equal(rxOfKind("flow-use"), "6", "a use-decision is a rounded RECT (rx 6) — interior delegation glue, not a terminal");
  // the on-path ring of a stadium node is ALSO a pill (rx = (NODE_H + 2*2.5)/2 = 24.5).
  assert.match(rr.html, /rx="24\.5"/, "a stadium node's on-path ring is a pill (rx 24.5)");
});

check("#210 all-pass ✓ badge: a HIDDEN green+white ✓ grandchild on every disposition LEAF only; .leaf-allpass reveals it", () => {
  const st = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w1", "when", "when A", ["c:A"], [node("aR", "action", "Approve", ["act:r"], [], { actionKind: "recommend-activity" })]),
    node("aU", "action", "Sub", ["d:Sub", "c:A"], [], { actionKind: "use-decision" }),
  ] }];
  const rr = renderFlowPane(st, { concepts });
  // exactly ONE badge — the single recommend leaf (NOT the decision root, the when, or the use-decision).
  assert.equal((rr.html.match(/flow-allpass-badge/g) || []).length, 1, "exactly one badge (only the recommend-activity leaf)");
  assert.match(rr.html, /<g class="flow-allpass-badge"><circle [^>]*\/><path [^>]*\/><\/g>/, "badge = a circle + check-path grandchild");
  // the badge <g> sits INSIDE the recommend leaf's row group, NOT the decision/when/use rows.
  const leafGroup = rr.html.match(/<g id="[^"]*"[^>]* class="flow-row flow-activity[^"]*"[^>]*>[\s\S]*?<\/g>\s*<\/g>/);
  assert.ok(leafGroup && /flow-allpass-badge/.test(leafGroup[0]), "the badge is nested in the recommend leaf's <g>");
  // hidden + non-interactive by default; .leaf-allpass reveals it; green circle + separation ring + white check.
  assert.match(FLOW_STYLE, /\.flow-allpass-badge\{display:none;pointer-events:none\}/, "hidden + pointer-events:none by default");
  assert.match(FLOW_STYLE, /\.flow-row\.leaf-allpass \.flow-allpass-badge\{display:inline\}/, ".leaf-allpass reveals the badge");
  assert.match(FLOW_STYLE, /\.flow-allpass-badge>circle\{[^}]*testing-iconPassed[^}]*stroke:var\(--vscode-editorWidget-background/, "green circle + a separation ring (reads over the green fill)");
  assert.match(FLOW_STYLE, /\.flow-allpass-badge>path\{[^}]*stroke:#ffffff/, "white check (theme-aware: green + white on any bg)");
});

// ── #187 Todo 3: the on-path RING (a deterministic hidden <rect>, revealed by .current / .flow-leaf-yes) replaces ✓/✗ ──
check("Todo 3: a hidden .flow-ring <rect> on every structure node + outline leaf (none on op/ext/more rows); NO tick paths", () => {
  const cs = [concept("c:C", "C", { definitionKind: "defined-as" })];
  const st = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:C", "when", "when C", ["c:C"], [node("a:C", "action", "certify.Approve", ["act:c"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const map = { C: dentry("c:C", "C", dor(dref("L1", "c:L1"), dref("L2", "c:L2"))) };
  const rr = renderFlowPane(st, { concepts: cs, defExpr: defExprOf(map) });
  assert.ok(!/leaf-tick/.test(rr.html), "the ✓/✗ tick paths are gone from the render");
  assert.ok(!/leaf-tick/.test(FLOW_STYLE), "the .leaf-tick CSS is gone");
  // rings: d:D (decision) + w:C (when) + a:C (activity) = 3 structure nodes, + L1 + L2 = 2 leaves → 5. The ANY OF op row: none.
  assert.equal((rr.html.match(/<g class="flow-ring">/g) || []).length, 5, "a ring on every structure node + outline leaf, none on op/topor/ext/more rows");
  assert.match(FLOW_STYLE, /\.flow-ring\{display:none\}/, "the ring is hidden by default");
  assert.match(FLOW_STYLE, /\.flow-ring>rect\{[^}]*fill:none[^}]*stroke:var\(--vscode-focusBorder/, "the ring is a blue rect stroke, no fill (deterministic — not a CSS outline)");
  assert.match(FLOW_STYLE, /\.flow-row\.current \.flow-ring,\.flow-row\.flow-leaf-yes \.flow-ring\{display:inline\}/, "revealed by .current (main path) OR .flow-leaf-yes (true operand)");
  assert.match(FLOW_STYLE, /\.flow-leaf \.flow-ring>rect\{stroke-width:1\.5\}/, "the leaf ring is thinner (clears the compact outline row pitch)");
  assert.match(FLOW_STYLE, /\.flow-row\.current,[^{]*\{outline:none\}/, "the shell's outline overlays (current + diverter/failed-criterion/-preempt) are neutralized on flow nodes (no double ring)");
});

check("Todo 3b: a sub-question looks like a main question — SOLID grey (source) / purple (inferred); native border thickens under the ring; connectors thicker", () => {
  // outline leaves match main `when` questions → SOLID borders (no dashed operand-chip look).
  assert.match(FLOW_STYLE, /\.flow-leaf>rect\{[^}]*stroke:var\(--vscode-descriptionForeground[^}]*\}/, "a source sub-question → grey border, like a main question");
  assert.ok(!/\.flow-leaf>rect\{[^}]*stroke-dasharray/.test(FLOW_STYLE), "the sub-question border is SOLID (no dashed operand-chip)");
  assert.match(FLOW_STYLE, /\.flow-leaf\.flow-inferred>rect\{stroke:var\(--vscode-charts-purple/, "an inferred sub-question → purple border (recurses into its own subs)");
  // a COLOURED border thickens when the ring is shown; a plain GREY SOLID border (flow-greyborder) HIDES under the ring.
  assert.match(FLOW_STYLE, /\.flow-row\.current>rect\{stroke-width:2\.5\}/, "a node's border thickens when on-path (colour reads inside the ring)");
  assert.match(FLOW_STYLE, /\.flow-greyborder\.current>rect,\.flow-greyborder\.flow-leaf-yes>rect\{stroke:transparent\}/, "a plain grey solid border hides under the ring");
  // a plain grey structure node + a source leaf get flow-greyborder; a coloured/inferred one does NOT.
  assert.match(r.html, /class="flow-row flow-when flow-greyborder"/, "a non-inferred when is grey → flow-greyborder");
  assert.ok(!/flow-inferred[^"]*flow-greyborder|flow-greyborder[^"]*flow-inferred/.test(r.html), "an inferred (purple) node is NOT flow-greyborder");
  // the grey-hide + thicken sit BEFORE the overlay stroke channels (so this-node/failed-criterion still win the stroke).
  assert.ok(FLOW_STYLE.indexOf(".flow-greyborder.current>rect") < FLOW_STYLE.indexOf(".flow-row.this-node>rect{"), "the grey-hide is ordered before .this-node (overlay wins on a grey on-path node that's also the focused question)");
  // connectors thicker (hard to see on Mac).
  assert.match(FLOW_STYLE, /\.flow-edge\{[^}]*stroke-width:1.75;vector-effect:non-scaling-stroke\}/, "control-flow edge remains legible when zoomed");
  assert.match(FLOW_STYLE, /\.flow-def-edge\{[^}]*stroke-width:1.25;stroke-dasharray:4 4;vector-effect:non-scaling-stroke\}/, "explanation connectors are lighter than solid routes");
});

// ── #208: 2-line label wrapping (fixes truncation collisions) ──
check("wrapLabel: fits → 1 line; wraps → 2 lines (line-1 = longest fitting prefix ≤ maxChars); overflow → … on line 2; the screenshot's outline leaves de-collide at OUTLINE_LABEL_MAX=20", () => {
  assert.deepEqual(wrapLabel("Short", 20), ["Short"], "≤ maxChars → one line unchanged");
  // REFACTOR:grounded. Keep the outbound arrow with the ID on the first line.
  assert.deepEqual(wrapLabel("↗ RX-104-abcdefgh", 10), ["↗ RX-104-a", "bcdefgh"]);
  assert.deepEqual(wrapLabel("x".repeat(20), 20), ["x".repeat(20)], "exactly maxChars → one line");
  const w = wrapLabel("Realistic Understanding Of Alternatives", 20);
  assert.equal(w.length, 2, "long label → two lines");
  assert.equal(w[0], "Realistic", "line 1 = the longest whitespace-bounded prefix ≤ 20 ('Understanding' would push it to 23)");
  assert.ok(w.every((l) => l.length <= 20), "no line exceeds maxChars (no horizontal overflow)");
  // the two colliding outline leaves from the operator's screenshot now render DISTINCT text — the whole point.
  const a = wrapLabel("Realistic Understanding Of Alternatives", 20);
  const b = wrapLabel("Realistic Understanding Of Post-Surgical Life Change", 20);
  assert.notDeepEqual(a, b, "two 'Realistic Understanding Of …' concepts no longer collide (line 2: '…Of Al…' vs '…Of Po…')");
  assert.ok(b[1].endsWith("…"), "the longer remainder is …-truncated on line 2");
});

check("wrapLabel: whitespace hygiene — trim, no empty second line, char-split doesn't lead with a space", () => {
  assert.deepEqual(wrapLabel("  Padded Name  ", 22), ["Padded Name"], "leading/trailing spaces trimmed → one line");
  assert.deepEqual(wrapLabel(`${"x".repeat(20)}   `, 20), ["x".repeat(20)], "a label that fits after trim → one line, NOT ['xxx','']");
  assert.deepEqual(wrapLabel("word " + "y".repeat(30), 20), ["word", `${"y".repeat(19)}…`], "word-break then …-truncate the long remainder");
  const c = wrapLabel("y".repeat(34), 20); // single word > maxChars → char-split, keeps 2× chars
  assert.equal(c.length, 2);
  assert.ok(!c[0].startsWith(" ") && c[0].length === 20 && !c[0].endsWith("…"), "char-split line 1 = first 20 real chars");
  assert.deepEqual(wrapLabel("   ", 20), [""], "all-space → a single (empty) line, never a stray tspan");
});

check("wrapLabel: a single word longer than maxChars is CHAR-split across both lines (keeps 2× the chars), not 1-line ellipsized", () => {
  const w = wrapLabel("Supercalifragilisticexpialidocious", 18); // 34 chars, no spaces
  assert.equal(w.length, 2, "char-split into two lines");
  assert.equal(w[0], "Supercalifragilist", "line 1 = the first maxChars (18) characters of the word");
  assert.ok(!w[0].endsWith("…"), "line 1 is real characters, not an ellipsis");
  assert.ok(w.join("").replace("…", "").length >= 30, "keeps ~2× the distinguishing characters");
});

check("#208 render: a long label emits two <tspan>s in a NODE_H=44 box; a short one stays one <text>; the ring rect matches", () => {
  const cs = [concept("c:LongName", "Realistic Understanding Of Alternatives", { definitionKind: "defined-as" })];
  const st = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:L", "when", "when L", ["c:LongName"], [node("a:s", "action", "Unmet", ["act:s"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const rr = renderFlowPane(st, { concepts: cs });
  // the long when concept (INTERIOR) wraps → two tspans, LEFT-anchored (no text-anchor). The short "Unmet" is a disposition
  // LEAF → one <text>, CENTERED (text-anchor="middle") per #210.
  assert.match(rr.html, /<text x="\d+" data-flow-label="[^"]*"><tspan x="\d+" y="\d+">[^<]+<\/tspan><tspan x="\d+" y="\d+">[^<]+<\/tspan><\/text>/, "a wrapped INTERIOR label renders two left-anchored tspans");
  assert.match(rr.html, /<text x="\d+" y="\d+" data-flow-label="Unmet" text-anchor="middle">Unmet<\/text>/, "a disposition LEAF label is CENTERED (text-anchor=middle)");
  // every structure box is NODE_H=44 and its on-path ring rect is 44+2*2.5=49 tall (box height + 2*off).
  assert.ok(rr.html.includes('height="44"'), "structure boxes are NODE_H=44");
  assert.ok(rr.html.includes('height="49"'), "the on-path ring rect = box height + 2*off (44 + 5)");
});

// ── #218 the MV flow-pane color KEY (flowLegendChrome + shared-const drift-proofing) ──
check("MV legend groups review, conditions, navigation and flags; cockpit stays empty", () => {
  const mv = flowLegendChrome("medical-validation");
  assert.equal(flowLegendChrome("cockpit"), "", "cockpit mode → no legend (MV-only, mirrors progress/diverterToggle gating)");
  for (const [cls, label] of [["fc-sw-pass", "Pass"], ["fc-sw-fail", "Fail"], ["fc-sw-pending", "Pending"], ["fc-sw-inferred", "Inferred"], ["fc-sw-ring", "Selected path"]])
    assert.ok(mv.includes(`class="fc-sw ${cls}" aria-hidden="true"></i>${label}`), `${label} chip present + swatch aria-hidden`);
  assert.ok(!/grey|disposition|badge|✓|stadium|certify/i.test(mv), "no out-of-scope rows (operator scoped to exactly 3 concepts)");
  assert.equal((mv.match(/class="fc-legend-group"/g) || []).length, 4, "review, conditions, navigation and flags each have a labeled section");
  assert.doesNotMatch(mv, /<b>Groups<\/b>|ANY OF|ALL OF/, 'operator-specific color key is omitted');
  assert.match(mv,/>KE<\/text>[\s\S]*KE flags/);assert.doesNotMatch(mv,/KE Authoring/);
  assert.ok(/role="group" aria-label="Tree color key/.test(mv), "the legend is an aria-labelled group");
});
check("#218 legend: swatch tokens are the SAME shared consts as the paint — key can't drift from the tree (extracted-equality)", () => {
  // extract the token out of BOTH the paint rule and the swatch rule; assert identical (hue lock — intentionally NOT alpha).
  const tokenIn = (re) => { const m = FLOW_STYLE.match(re); return m && m[1]; };
  const pairs = [
    [/\.flow-row\.review-pass>rect\{fill:(var\(--[^)]*\))/, /\.fc-sw-pass\{background:(var\(--[^)]*\))\}/, "pass"],
    [/\.flow-row\.review-fail>rect\{fill:(var\(--[^)]*\))/, /\.fc-sw-fail\{background:(var\(--[^)]*\))\}/, "fail"],
    [/\.flow-row\.review-pending>rect\{fill:(var\(--[^)]*\))/, /\.fc-sw-pending\{background:(var\(--[^)]*\))\}/, "pending"],
    [/\.flow-when\.flow-inferred>rect\{stroke:(var\(--[^)]*\))/, /\.fc-sw-inferred\{border:[^}]*solid (var\(--[^)]*\))\}/, "inferred"],
    [/\.flow-ring>rect\{fill:none;stroke:(var\(--[^)]*\))/, /\.fc-sw-ring\{border:[^}]*solid (var\(--[^)]*\))/, "ring"],
  ];
  for (const [paintRe, swRe, name] of pairs) {
    const paint = tokenIn(paintRe), sw = tokenIn(swRe);
    assert.ok(paint, `${name}: paint token extracted`);
    assert.equal(sw, paint, `${name}: legend swatch token EQUALS the paint token (shared TOK_* const — no drift)`);
  }
});

// ── #203 Todo 4b Slice A: per-node flag badges + the concept-occurrence map ──
check("#203 Slice A: conceptOccurrences covers RESOLVED-concept `when` nodes (by lib,name); unresolved when excluded", () => {
  assert.deepEqual(r.conceptOccurrences.map((o) => `${o.lib}|${o.name}`).sort(), ["Pol|A", "Pol|B"]);
  for (const o of r.conceptOccurrences) assert.ok(typeof o.gid === "string" && o.gid.length, "occurrence carries a gid");
});
check("#203 Slice A + GAP 3: flaggableGids = decision root + resolved `when`s + recommend-activity LEAVES; NOT use-decision/otherwise/unresolved-when", () => {
  const gidOf = (k) => r.anchors[k].scrollTo;
  const flaggable = new Set(r.flaggableGids);
  for (const k of ["d:D", "w:A", "w:B", "a:X", "a:Y", "a:Q"]) assert.ok(flaggable.has(gidOf(k)), `${k} should be flaggable`); // + GAP 3 leaves
  for (const k of ["a:D2", "o", "w:Z"]) assert.ok(!flaggable.has(gidOf(k)), `${k} should NOT be flaggable (use-decision / otherwise / unresolved)`);
  assert.equal(r.flaggableGids.length, 6);
});
check("#203 Slice A + GAP 3: renders a grey creation flag on flaggable nodes; open flags turn yellow", () => {
  assert.equal((r.html.match(/class="flow-flag-badge flow-flag-create"/g) || []).length, 6); // d:D, w:A, w:B, a:X, a:Y, a:Q
  assert.match(r.html, /data-mv-flag-badge="1"/);
  assert.match(r.html, /class="flow-flag-glyph"[^>]*>⚑</);
  assert.match(FLOW_STYLE, /\.flow-flag-badge\{display:none;/); // hidden by default
  assert.match(FLOW_STYLE, /\.flow-row\.has-flag \.flow-flag-badge\{display:inline\}/); // shown on host toggle
});
check("Todo 2 (disc 356): each per-node ⚑ carries data-node-flag-gid == its enclosing row id (the node-filter token); the START pill has none", () => {
  // every per-node badge's gid is a REAL row id (so the host's flagsByGid lookup can resolve it)
  const badges = [...r.html.matchAll(/<circle class="flow-flag-control" data-mv-flag-badge="1" data-flag-category="validation" data-node-flag-gid="([^"]+)"[^>]*>/g)].map((m) => m[1]);
  assert.equal(badges.length, 6, "all six per-node badges carry a node-flag gid");
  for (const gid of badges) assert.ok(r.html.includes(`<g id="${gid}"`), `badge gid ${gid} matches a rendered row id`);
  // the per-node gids ARE the flaggable row gids
  assert.deepEqual([...badges].sort(), [...r.flaggableGids].sort());
  // the start-count pill is a DIFFERENT channel (whole-policy list) — it must NOT carry a node gid
  assert.doesNotMatch(r.html, /flow-startflag-badge[^>]*data-node-flag-gid/);
});

check("tree zoom: renders a floating − / reset / + control (the % is filled in by the webview's applyZoom)", () => {
  assert.match(r.html, /class="flow-zoom" data-flow-zoom/);
  assert.match(r.html, /data-zoom="out"[\s\S]*?data-zoom="reset"[\s\S]*?data-zoom="in"/); // in DOM order
  assert.match(r.html, /class="flow-zoom-pct"[^>]*>100%</); // stateless default; applyZoom updates it
});


// REFACTOR:grounded: component labels hide criterion names but preserve technical identity and behavior.
// ── #224 ii.3 Todo 3: a criterion-bearing `when` hangs its GUARD OUTLINE (criterion body), keyed by nodeKey ──
// #233 Todo 2b: the guardOutlines map VALUE is just `{ expr }` (`soleCriterion` RETIRED). A SOLE-criterion `when` has
// `expr` = a `criterion` node (`gout(expr, name)` wraps it); the sole identity is DERIVED via `topCriterion(expr)`.
// `gout(expr)` (no name) = a compound-with-criterion. A sole criterion defaults to COLLAPSED — pass `expandedGuardWhens`.
const gleaf = (name, nodeKey, { isSource = true, isInferred = false, composite } = {}) => ({ kind: "leaf", name, lib: "Pol", nodeKey, isSource, isInferred, ...(composite ? { composite } : {}) });
const gand = (...operands) => ({ kind: "and", operands });
// #233: `branchConditionToDefStruct` WRAPS every criterion ref in a `criterion` node; `gcrit` builds one. #233 Todo 2b:
// `soleCriterion` was RETIRED — a `GuardOutline` is just `{ expr }`, and the sole identity is DERIVED via `topCriterion(expr)`.
// So a SOLE criterion `when` (`gout(expr, name)`) WRAPS `expr` in a criterion node (the shape `buildGuardOutlines` emits);
// `goutC` wraps an already-built criterion expr; a nameless `gout(expr)` is a plain compound guard.
const CRIT_HASH = "sha256:0000000000000000";
const gcrit = (name, operand, { elided = false } = {}) => ({ kind: "criterion", name, lib: "Pol", bodyHash: CRIT_HASH, operand, ...(elided ? { elided: true } : {}) });
const goutC = (critExpr) => ({ expr: critExpr });
const gout = (expr, name) => (name ? goutC(gcrit(name, expr)) : { expr });

check('terminal reveal opens all on-route criterion ancestors but not INPUT or answers',()=>{
 const cs=[concept('h','Helper',{definitionKind:'definition-is',definitionRefs:['q','r']}),concept('q','Question',{hasLocalCode:true}),concept('r','OtherQuestion',{hasLocalCode:true})];
 const tree=[{lib:'Pol',decision:'D',nodeKey:'root',children:[node('w','when','Criterion',[],[]),node('off','when','Off route',[],[])]}];
 const expr=gcrit('Outer',gand(gcrit('Middle',gcrit('Inner',gleaf('Helper','h',{isSource:false,isInferred:true}))),gcrit('Inactive',gleaf('Question','q'))));
 const opts={concepts:cs,guardOutlines:new Map([['w',goutC(expr)],['off',gout(gleaf('Question','q'),'Off')]]),answerOptionsByConcept:new Map([['q',[{code:'yes',display:'Yes'}]]])};
 const all=toggleCriterionExpansion(new Set(),'w',tree,opts),full=renderFlowPane(tree,{...opts,expandedGuardWhens:all});
 const boundaries=Object.entries(full.focusNodes).filter(([,n])=>n.criterion&&n.outline);
 const inner=boundaries.find(([,n])=>n.path==='0.0.b');assert.ok(inner,'nested occurrence available for discovery');
 const traversal={route:{nodeKeys:['root','w','end']}};
 const expanded=expandTraversalCriteria(new Set(),traversal,tree,opts);
 assert.ok(expanded.has('w'));assert.ok(expanded.has(inner[0]));assert.ok(expanded.has(boundaries.find(([,n])=>n.path==='0.0')[0]));
 assert.ok(!expanded.has('off'));assert.ok(expanded.has(boundaries.find(([,n])=>n.path==='0.1')[0]));
 const rendered=renderFlowPane(tree,{...opts,expandedGuardWhens:expanded});
 assert.match(rendered.html,/data-flow-input="collapsed"/);assert.ok(!Object.values(rendered.focusNodes).some(n=>n.choice));
 const manual=new Set(['manual-input','manual-answer']);const retained=expandTraversalCriteria(manual,traversal,tree,opts);
 assert.ok(retained.has('manual-input')&&retained.has('manual-answer'),'user-opened disclosures retained');assert.deepEqual([...manual],['manual-input','manual-answer'],'does not mutate caller state');
});

check('pinned reveal follows actual question owner/library/criterion context through nested INPUT only',()=>{
 const cs=[concept('h','Helper',{definitionKind:'definition-is',definitionRefs:['h2','nq']}),concept('h2','NestedHelper',{definitionKind:'definition-is',definitionRefs:['q','foreign']}),
   concept('nq','NoQuestion',{definitionKind:'definition-is',definitionRefs:['plain']}),concept('plain','Plain'),concept('q','Question',{hasLocalCode:true}),concept('foreign','Question',{lib:'Other',hasLocalCode:true})];
 const tree=[{lib:'Pol',decision:'D',nodeKey:'root',children:[node('w','when','Criterion',[],[]),node('other','when','Other',[],[])]}];
 const opts={concepts:cs,guardOutlines:new Map([['w',goutC(gcrit('Outer',gcrit('Inner',gleaf('Helper','h',{isSource:false,isInferred:true}))))],
   ['other',gout(gleaf('Helper','h',{isSource:false,isInferred:true}),'Other')]]),answerOptionsByConcept:new Map([['q',[{code:'yes',display:'Yes'}]]])};
 const cards=[{library:'Pol',concept:'Question',occurrences:[{ownerKey:'w',criterionPaths:[[{lib:'Pol',name:'Outer'},{lib:'Pol',name:'Inner'}]]}]}];
 const expanded=expandQuestionInputs(new Set(),cards,tree,opts),rendered=renderFlowPane(tree,{...opts,expandedGuardWhens:expanded});
 assert.ok(expanded.has('w')&&!expanded.has('other'),'only question owner opens');
 assert.equal(Object.entries(rendered.focusNodes).filter(([key,n])=>n.path?.endsWith('.inputs')&&expanded.has(key)).length,2,'both enclosing INPUT disclosures open');
 assert.match(rendered.html,/data-flow-input="collapsed"/,'no-question INPUT remains folded');
 assert.ok(Object.values(rendered.focusNodes).some(n=>n.concept?.[0]==='Pol'&&n.concept?.[1]==='Question'));
 assert.ok(!Object.values(rendered.focusNodes).some(n=>n.choice),'answer choices remain folded');
 const wrongOwner=cards.map(c=>({...c,occurrences:[{ownerKey:'missing',criterionPaths:c.occurrences[0].criterionPaths}]}));
 assert.equal(expandQuestionInputs(new Set(),wrongOwner,tree,opts).size,0);
 const wrongLibrary=cards.map(c=>({...c,library:'Missing'}));assert.equal(expandQuestionInputs(new Set(),wrongLibrary,tree,opts).size,0);
 const wrongPath=cards.map(c=>({...c,occurrences:[{ownerKey:'w',criterionPaths:[[{lib:'Other',name:'Outer'},{lib:'Pol',name:'Inner'}]]}]}));
 assert.equal(expandQuestionInputs(new Set(),wrongPath,tree,opts).size,0);
 const manual=new Set(['manual-input','manual-answer']);const retained=expandQuestionInputs(manual,cards,tree,opts);
 assert.ok(retained.has('manual-input')&&retained.has('manual-answer'));assert.equal(manual.size,2);
 assert.deepEqual([...expandQuestionInputs(expanded,cards,tree,opts)],[...expanded],'idempotent');
});

// REFACTOR:grounded: descriptions have an accessible owner surface, stay escaped,
// and do not alter the graph's geometry or create question/criterion occurrences.
// @kit criterion:description-navigation
check("criterion descriptions are selectable, deduplicated and geometry-neutral", () => {
  const tree = [{decision:"D",lib:"Pol",nodeKey:"d:D",location:{},children:[
    node("w:root","when","Group",[],[]), node("w:other","when","not Group",[],[]),
  ]}];
  const nested = gcrit("Child",gleaf("A","c:A"));
  const group = gcrit("Group",gand(nested,nested));
  const descriptions = (enabled) => {
    const child = {...nested,...(enabled ? {description:'Child <script>alert(1)</script> & text'} : {})};
    const root = {...group,operand:gand(child,child),...(enabled ? {description:'Group explanation\nSecond line'} : {})};
    return new Map([["w:root",goutC(root)],["w:other",gout({kind:"not",operand:root})]]);
  };
  for (const expandAllCriteria of [false,true]) {
    const opts = {concepts:[],revealPrefix:"description_",expandedGuardWhens:new Set()};
    if (expandAllCriteria) for (let i=0;i<3;i++) {
      const rendered = renderFlowPane(tree,{...opts,guardOutlines:descriptions(false)});
      for (const reveal of Object.values(rendered.reveals)) if (reveal.criterionToggle) opts.expandedGuardWhens.add(reveal.criterionToggle);
    }
    const plain = renderFlowPane(tree,{...opts,guardOutlines:descriptions(false)});
    const rich = renderFlowPane(tree,{...opts,guardOutlines:descriptions(true)});
    assert.deepEqual(rich.criterionOccurrences,plain.criterionOccurrences);
    assert.deepEqual(rich.conceptOccurrences,plain.conceptOccurrences);
    assert.equal(rich.html.match(/viewBox="[^"]+"/)[0],plain.html.match(/viewBox="[^"]+"/)[0]);
    const geometry = html => [...html.matchAll(/<(?:rect|path|line)\b[^>]*>/g)].map(m=>m[0]);
    assert.deepEqual(geometry(rich.html),geometry(plain.html));
    const disclosure = rich.html.slice(rich.html.indexOf('<details class="flow-criterion-descriptions"'));
    assert.match(disclosure, /^<details class="flow-criterion-descriptions" hidden>/);
    assert.match(disclosure, /<summary>Criterion descriptions<\/summary>/);
    assert.equal((disclosure.match(/<dt>Group — Pol<\/dt>/g)||[]).length,1);
    assert.equal((disclosure.match(/<dt>Child — Pol<\/dt>/g)||[]).length,expandAllCriteria ? 1 : 0);
    assert.equal((rich.html.match(/data-criterion-info=/g)||[]).length,rich.criterionOccurrences.length);
    assert.equal((plain.html.match(/data-criterion-info=/g)||[]).length,0);
    assert.equal((disclosure.match(/data-criterion-return=/g)||[]).length,0);
    assert.equal((rich.html.match(/aria-expanded="false"/g)||[]).length >= rich.criterionOccurrences.length,true);
    assert.equal((rich.html.match(/aria-describedby="criterion-description-/g)||[]).length,rich.criterionOccurrences.length);
    assert.match(rich.html,/aria-controls="criterion-description-%5B%22/);
    assert.match(disclosure,/Decision D/);
    assert.match(disclosure,/Branch not Group — Pol · Decision/);
    if (expandAllCriteria) assert.match(disclosure,/Inside criterion Group — Pol · Branch/);
    assert.ok(!rich.html.includes('<script>'));
    if (expandAllCriteria) assert.ok(disclosure.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; text'));
    assert.ok(!plain.html.includes('flow-criterion-descriptions'));
    assert.match(rich.html, /<title>[^<]*Group explanation\nSecond line<\/title>/);
  }
});

check("criterion description context does not treat a preceding branch as the parent", () => {
  const tree=[{decision:"D",lib:"Pol",nodeKey:"d:D",location:{},children:[
    node("w:a","when","First",[],[]),node("w:b","when","Second",[],[]),
  ]}];
  const guardOutlines=new Map([
    ["w:a",goutC({...gcrit("A",gleaf("X","c:X")),description:"A text"})],
    ["w:b",goutC({...gcrit("B",gleaf("Y","c:Y")),description:"B text"})],
  ]);
  const html=renderFlowPane(tree,{concepts:[],guardOutlines}).html;
  const b=html.match(/<div[^>]*class="flow-criterion-description"[^>]*><dt>B — Pol<\/dt>[\s\S]*?<\/div>/)?.[0]??"";
  assert.match(b,/Branch Second — Pol · Decision D/);
  assert.ok(!b.includes("Inside criterion A"));
});

// REFACTOR:grounded: actual renderer uses slot coordinates; component padding must remain pixel-sized.
check('component closing padding is compact and deeply nested frames fit the canvas',()=>{
  const structure=[{decision:'D',lib:'Pol',nodeKey:'d:D',location:{},children:[node('w:deep','when','Rule',[],[])]}];
  const siblingExpr=gand(gcrit('One',gleaf('A','c:A')),gcrit('Two',gleaf('B','c:B')));
  const siblingOpts={concepts:[],revealPrefix:'pad_',guardOutlines:new Map([['w:deep',gout(siblingExpr)]])};
  const folded=renderFlowPane(structure,siblingOpts);
  const expandedGuardWhens=new Set(Object.values(folded.reveals).filter(r=>r.criterionToggle).map(r=>r.criterionToggle));
  const siblings=renderFlowPane(structure,{...siblingOpts,expandedGuardWhens});
  const y=gid=>Number(siblings.html.match(new RegExp('<g id="'+gid+'"[^>]*>[\\s\\S]*?<rect[^>]* y="([0-9.]+)"'))[1]);
  const gap=y(siblings.criterionOccurrences[1].gid)-y(siblings.criterionOccurrences[0].gid);
  assert.ok(gap>60&&gap<160,'12px closing padding, not 12 whole rows: '+gap);
  let expr=gleaf('A','c:A');for(let i=0;i<5;i++)expr=gcrit('Level'+i,expr);
  const opts={concepts:[],revealPrefix:'deep_',guardOutlines:new Map([['w:deep',goutC(expr)]]),expandedGuardWhens:new Set(['w:deep'])};
  let rendered;for(let i=0;i<6;i++){rendered=renderFlowPane(structure,opts);for(const r of Object.values(rendered.reveals))if(r.criterionToggle)opts.expandedGuardWhens.add(r.criterionToggle);}
  const height=Number(rendered.html.match(/viewBox="0 0 [0-9.]+ ([0-9.]+)"/)[1]);
  const bottom=Math.max(...[...rendered.html.matchAll(/<rect\b([^>]*)>/g)].map(m=>Number(m[1].match(/ y="([0-9.]+)"/)?.[1]??0)+Number(m[1].match(/ height="([0-9.]+)"/)?.[1]??0)));
  assert.ok(height-bottom>=60,'canvas reserves five nested closing borders');
  assert.equal((rendered.html.match(/data-flow-component="expanded"/g)||[]).length,5);
});

check("Todo 3: an EXPANDED single-criterion when hangs its body outline; the component hides the name and keeps a ▾ chevron", () => {
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:crit", "when", "when Elig", ["c:A", "c:B"], [node("a:X", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const cs = [concept("c:A", "A"), concept("c:B", "B")];
  const guardOutlines = new Map([["w:crit", gout(gand(gleaf("A", "c:A"), gleaf("B", "c:B")), "Elig")]]);
  const rr = renderFlowPane(struct, { concepts: cs, revealPrefix: "g6_", guardOutlines, expandedGuardWhens: new Set(["w:crit"]) });
  // Expanded → the body is visible: an ALL OF row over two leaf rows.
  assert.ok(/class="flow-outline flow-op flow-logic-label"><text[^>]*>ALL OF</.test(rr.html), "an ALL OF operator row for the `and` guard body");
  assert.deepEqual(leafRowsOf(rr.html).map((l) => l.label).sort(), ["A", "B"], "the two criterion-body leaves render when expanded");
  // Criterion tab hides the name; its technical title and collapse control remain.
  assert.match(rr.html, /<g id="[^"]*"[^>]* class="flow-row flow-when flow-greyborder"[^>]*><title>Elig[^<]*<\/title>/, "neutral grey when box, titled with the criterion name");
  assert.ok(/<text[^>]*>Criterion<\/text>/.test(rr.html), "visible tab says Criterion");
  assert.ok(/class="flow-crit-toggle" data-toggle-crit="[^"]*"[^>]*><title>collapse criterion body</.test(rr.html), "an expanded criterion carries a ▾ collapse chevron");
  assert.ok(Object.entries(rr.leafConcepts).every(([, v]) => v.topWhenKey === "w:crit"), "body leaves inherit topWhenKey = the criterion when");
});

check("Todo 3 Slice 2: a single-criterion when defaults to COLLAPSED — a ▸ chevron, NO body leaves, a toggle key", () => {
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:crit", "when", "when Elig", ["c:A", "c:B"], [node("a:X", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const cs = [concept("c:A", "A"), concept("c:B", "B")];
  const guardOutlines = new Map([["w:crit", gout(gand(gleaf("A", "c:A"), gleaf("B", "c:B")), "Elig")]]);
  const rr = renderFlowPane(struct, { concepts: cs, revealPrefix: "g6c_", guardOutlines }); // no expandedGuardWhens ⇒ collapsed
  assert.equal(leafRowsOf(rr.html).length, 0, "collapsed ⇒ NO body leaves rendered");
  assert.ok(!/ALL OF/.test(rr.html), "collapsed ⇒ no operator rows");
  assert.ok(/class="flow-crit-toggle" data-toggle-crit="[^"]*"[^>]*><title>expand criterion body</.test(rr.html), "a collapsed criterion carries a ▸ expand chevron with a toggle key");
  assert.ok(/<text[^>]*>Criterion<\/text>/.test(rr.html), "collapsed tab says Criterion");
});

check("Todo 3 Slice 2: a compound-with-criterion guard (no soleCriterion) is NOT collapsible — always expanded, no chevron", () => {
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:cmp", "when", "when A and Meets", ["c:A", "c:B"], [node("a:X", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const cs = [concept("c:A", "A"), concept("c:B", "B")];
  const guardOutlines = new Map([["w:cmp", gout(gand(gleaf("A", "c:A"), gleaf("B", "c:B")))]]); // no name ⇒ no soleCriterion
  const rr = renderFlowPane(struct, { concepts: cs, revealPrefix: "g6x_", guardOutlines }); // collapsed set empty, yet body shows
  assert.deepEqual(leafRowsOf(rr.html).map((l) => l.label).sort(), ["A", "B"], "a compound-with-criterion guard stays expanded (nothing hidden)");
  assert.ok(!/flow-crit-toggle/.test(rr.html), "no collapse chevron on a non-single-criterion guard");
});

check("Todo 3 [critical 1]: a SOLE-REF criterion does NOT masquerade as its body concept, and does NOT double-hang", () => {
  // `criterion Elig: when B` flattens to refKeys=[c:B]; B is `defined as` (would normally hang its OWN outline + purple border).
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:crit1", "when", "when Elig", ["c:B"], [node("a:X", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const cs = [concept("c:B", "B", { definitionKind: "defined-as" })];
  const map = { B: dentry("c:B", "B", dor(dref("L1", "c:L1"), dref("L2", "c:L2"))) }; // B's defined-as outline (must NOT appear)
  const guardOutlines = new Map([["w:crit1", gout(gand(gleaf("P", "c:P"), gleaf("Q", "c:Q")), "Elig")]]);
  const rr = renderFlowPane(struct, { concepts: cs, revealPrefix: "g7_", defExpr: defExprOf(map), guardOutlines, expandedGuardWhens: new Set(["w:crit1"]) });
  // Only the GUARD outline's leaves — B's defined-as leaves (L1/L2) are suppressed (no double-hang).
  assert.deepEqual(leafRowsOf(rr.html).map((l) => l.label).sort(), ["P", "Q"], "only the guard-body leaves render; B's own composite is suppressed");
  assert.ok(!/>L1<|>L2</.test(rr.html), "B's defined-as leaves do NOT appear (precedence: guard outline wins)");
  // Criterion retains its technical title without masquerading as body concept B.
  assert.ok(/<text[^>]*>Criterion<\/text>/.test(rr.html), "component does not impersonate body concept B");
  assert.ok(!/flow-when flow-inferred/.test(rr.html), "the criterion when is NOT painted purple-inferred from concept B");
});

check("Todo 3 scope: a single-concept when NOT in guardOutlines still hangs its defined-as outline (no regression)", () => {
  const cs = [concept("c:C", "C", { definitionKind: "defined-as" })];
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:C", "when", "when C", ["c:C"], [node("a:C", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const map = { C: dentry("c:C", "C", dor(dref("L1", "c:L1"), dref("L2", "c:L2"))) };
  const rr = renderFlowPane(struct, { concepts: cs, revealPrefix: "g8_", defExpr: defExprOf(map), guardOutlines: new Map() });
  assert.deepEqual(leafRowsOf(rr.html).map((l) => l.label).sort(), ["L1", "L2"], "the single-concept defined-as outline is unchanged");
});

check("#242: a plain compound guard (now IN guardOutlines) hangs an ALL OF outline over its operands — no masquerade, no dead-end", () => {
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:cmp", "when", "when A and B", ["c:A", "c:B"], [node("a:X", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const cs = [concept("c:A", "A"), concept("c:B", "B")];
  // #242: buildGuardOutlines now emits an outline for a plain compound guard (a bare `and`, NO criterion wrapper).
  const guardOutlines = new Map([["w:cmp", gout(gand(gleaf("A", "c:A"), gleaf("B", "c:B")))]]);
  const rr = renderFlowPane(struct, { concepts: cs, revealPrefix: "g9_", guardOutlines });
  // The compound decomposes: an ALL OF operator row over two distinct leaf rows (was: a single dead-end box).
  assert.ok(/class="flow-outline flow-op flow-logic-label"><text[^>]*>ALL OF</.test(rr.html), "an ALL OF operator row for the `and` guard");
  assert.deepEqual(leafRowsOf(rr.html).map((l) => l.label).sort(), ["A", "B"], "both operands render as leaf rows");
  // The when box RETAINS its structure anchor (cross-pane join intact).
  assert.ok(rr.anchors["w:cmp"], "the compound when keeps its structure anchor");
  // Two distinct leaf:: anchors + leafConcepts entries, each OWNED by the compound when (topWhenKey).
  assert.equal(Object.keys(rr.anchors).filter((k) => k.startsWith("leaf::")).length, 2, "two distinct leaf:: anchors");
  const lc = Object.entries(rr.leafConcepts);
  assert.equal(lc.length, 2, "two leafConcepts entries (the Todo-5 verdict join surfaces both operands)");
  assert.ok(lc.every(([, v]) => v.topWhenKey === "w:cmp"), "both leaves are owned by the compound when");
  assert.deepEqual(lc.map(([, v]) => v.name).sort(), ["A", "B"], "leafConcepts name the two operands");
  for (const [k] of lc) assert.ok(rr.anchors[k], `leafConcepts key ${k} has a matching anchor`);
  // No masquerade: the when box gid is NOT registered as a concept occurrence (a compound has no single gating concept).
  assert.ok(!rr.conceptOccurrences.some((o) => o.gid === rr.anchors["w:cmp"].scrollTo), "the compound when box does not masquerade as concept A");
});

check("#242: a `not X` single-ref guard hangs a NOT outline; the box no longer masquerades as the positive concept X", () => {
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:not", "when", "when not A", ["c:A"], [node("a:X", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const cs = [concept("c:A", "A")];
  // #242: buildGuardOutlines now emits an outline for a `not` guard (was: refKeys=[A] length 1 → masqueraded as concept A).
  const guardOutlines = new Map([["w:not", gout({ kind: "not", operand: gleaf("A", "c:A") })]]);
  const rr = renderFlowPane(struct, { concepts: cs, revealPrefix: "gn_", guardOutlines });
  assert.ok(/class="flow-outline flow-op"><text[^>]*>NOT</.test(rr.html), "a NOT operator row");
  assert.deepEqual(leafRowsOf(rr.html).map((l) => l.label), ["A"], "the negated operand A renders as a leaf (never dropped)");
  // conceptRef is SUPPRESSED (guardOutline present) → the box is NOT concept A; A migrates to its outline leaf.
  assert.ok(!rr.conceptOccurrences.some((o) => o.gid === rr.anchors["w:not"].scrollTo), "the `not` when box is NOT concept A (masquerade removed)");
  // A is reachable at its new leaf row (a leaf:: anchor + leafConcepts entry owned by the not-when).
  const lc = Object.entries(rr.leafConcepts);
  assert.equal(lc.length, 1, "one leafConcepts entry for the negated operand");
  assert.equal(lc[0][1].name, "A", "the operand leaf names concept A");
  assert.equal(lc[0][1].topWhenKey, "w:not", "owned by the not-when");
  // The POSITIVE half of the migration: A IS a rendered concept occurrence (so a concept-object flag can target it) —
  // now at its outline LEAF gid, NOT the when box. (Its left-click case-select is inert under `not` — pinned in Todo 2.)
  const aOcc = rr.conceptOccurrences.find((o) => o.name === "A");
  assert.ok(aOcc, "concept A is a flaggable occurrence at its new leaf");
  assert.notEqual(aOcc.gid, rr.anchors["w:not"].scrollTo, "A's occurrence is the leaf, not the when box (flag target migrated)");
});

// ── Slice 2b: model-level criterion verdict chip + criterionOccurrences ──────────────────────────
const critStruct = () => [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
  node("w:crit", "when", "when Elig", ["c:A", "c:B"], [node("a:X", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
] }];
const critCs = () => [concept("c:A", "A"), concept("c:B", "B")];

check("Todo 3 Slice 2b: a single-criterion when records ONE criterionOccurrence (identity {lib,name}, collapsed) + a verdict control on the SAME gid", () => {
  const guardOutlines = new Map([["w:crit", gout(gand(gleaf("A", "c:A"), gleaf("B", "c:B")), "Elig")]]);
  const rr = renderFlowPane(critStruct(), { concepts: critCs(), revealPrefix: "gv_", guardOutlines }); // collapsed by default
  assert.equal(rr.criterionOccurrences.length, 1, "exactly one occurrence for the single criterion when");
  const occ = rr.criterionOccurrences[0];
  assert.deepEqual({ lib: occ.lib, name: occ.name, collapsed: occ.collapsed }, { lib: "Pol", name: "Elig", collapsed: true }, "identity + collapsed state");
  assert.ok(rr.html.includes(`id="${occ.gid}"`), "the occurrence gid is the criterion when's <g> id");
  // The chip is pre-rendered but HIDDEN (no crit-* class yet); the host reveals it per-occurrence without a re-render.
  assert.ok(/<g class="flow-crit-verdict review-verdict-icon"/.test(rr.html), "a criterion when carries a pre-rendered verdict chip");
  assert.ok(!/class="flow-row[^"]*\bcrit-(pass|fail|pending|stale)\b/.test(rr.html), "no verdict state class is baked into the render (host-driven)");
});

check("Todo 3 Slice 2b-2: the occurrence carries bodyConcepts (leaf identities from the expr) + a criterion when renders a rollup ⚑ badge", () => {
  const guardOutlines = new Map([["w:crit", gout(gand(gleaf("A", "c:A"), gleaf("B", "c:B")), "Elig")]]);
  const rr = renderFlowPane(critStruct(), { concepts: critCs(), revealPrefix: "gvb_", guardOutlines }); // collapsed
  const occ = rr.criterionOccurrences[0];
  assert.deepEqual(occ.bodyConcepts.map((c) => `${c.lib}:${c.name}`).sort(), ["Pol:A", "Pol:B"], "body leaf identities collected from the expr");
  // A rollup ⚑ badge (hidden; the host lights it when collapsed + a body concept has an open flag) is present, and the
  // criterion when gid is flaggable (so the host's bulk-clear covers it).
  assert.ok(/flow-flag-badge/.test(rr.html), "a hidden rollup ⚑ badge is rendered on the criterion when");
  assert.ok(rr.flaggableGids.includes(occ.gid), "the criterion when gid is flaggable (rollup target)");
});

check("Todo 3 Slice 2b: an EXPANDED criterion reports collapsed:false in its occurrence (step C rolls flags up only on collapsed)", () => {
  const guardOutlines = new Map([["w:crit", gout(gand(gleaf("A", "c:A"), gleaf("B", "c:B")), "Elig")]]);
  const rr = renderFlowPane(critStruct(), { concepts: critCs(), revealPrefix: "gv2_", guardOutlines, expandedGuardWhens: new Set(["w:crit"]) });
  assert.equal(rr.criterionOccurrences.length, 1);
  assert.equal(rr.criterionOccurrences[0].collapsed, false, "expanded ⇒ collapsed:false");
});

check("Todo 3 Slice 2b: a compound-with-criterion guard (no soleCriterion) records NO occurrence + NO verdict chip (single-ref scope only)", () => {
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:cmp", "when", "when A and Meets", ["c:A", "c:B"], [node("a:X", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const guardOutlines = new Map([["w:cmp", gout(gand(gleaf("A", "c:A"), gleaf("B", "c:B")))]]); // no name ⇒ no soleCriterion
  const rr = renderFlowPane(struct, { concepts: critCs(), revealPrefix: "gv3_", guardOutlines });
  assert.equal(rr.criterionOccurrences.length, 0, "no occurrence for a compound-with-criterion guard");
  assert.ok(!/flow-crit-verdict/.test(rr.html), "no verdict chip on a non-single-criterion guard");
});

check("criterion verdict uses the shared, always-visible MV review control", () => {
  assert.ok(FLOW_STYLE.includes('body[data-mode="medical-validation"] .flow-crit-verdict{display:inline}'));
  for (const state of ['pass','fail','pending']) assert.ok(FLOW_STYLE.includes(`.review-verdict-icon[data-verdict=${state}]>circle`));
  const rr=renderFlowPane(critStruct(),{concepts:critCs(),guardOutlines:new Map([['w:crit',gout(gand(gleaf('A','c:A'),gleaf('B','c:B')),'Elig')]])});
  assert.match(rr.html,/data-criterion-verdict="[^"]+" data-verdict="unreviewed" role="button"/);
});

// ── #233 Todo 2a/2b: criterion-everywhere — a criterion renders as a NAMED collapsible box at EVERY guard position ──
// (`gcrit`/`goutC`/`gout` are defined at the top of the file — a SOLE criterion `when` wraps its body in a `criterion`
//  node; a NON-ROOT criterion node draws its OWN named `flow-crit-row` box with an independent, position-keyed chevron.)

check("#233 Todo 2a ROOT-ABSORPTION: a SOLE criterion is absorbed into the `when` box (chevron + name + body), NOT a redundant crit-row", () => {
  const gouts = new Map([["w:crit", gout(gand(gleaf("A", "c:A"), gleaf("B", "c:B")), "Elig")]]); // sole → expr is a criterion node
  // EXPANDED: the when box carries the criterion name + a ▾ chevron; the body leaves hang; NO separate crit-row for the root.
  const e = renderFlowPane(critStruct(), { concepts: critCs(), revealPrefix: "z_", guardOutlines: gouts, expandedGuardWhens: new Set(["w:crit"]) });
  assert.match(e.html, /class="flow-row flow-when flow-greyborder"[^>]*><title>Elig/, "the root criterion is the when box (named Elig), not a crit-row");
  assert.ok(/<text[^>]*>Criterion<\/text>/.test(e.html) && /data-toggle-crit="[^"]*"[^>]*><title>collapse criterion body</.test(e.html), "when box named Elig + a ▾ chevron");
  assert.deepEqual(leafRowsOf(e.html).map((l) => l.label).sort(), ["A", "B"], "the body leaves hang below the when box");
  assert.ok(!/flow-crit-row/.test(e.html), "the ROOT criterion draws NO crit-row (absorbed into the when box)");
  // COLLAPSED (default): the when box keeps the name + a ▸ chevron; no body, no crit-row.
  const c = renderFlowPane(critStruct(), { concepts: critCs(), revealPrefix: "z_", guardOutlines: gouts });
  assert.ok(/data-toggle-crit="[^"]*"[^>]*><title>expand criterion body</.test(c.html) && /<text[^>]*>Criterion<\/text>/.test(c.html), "collapsed: named ▸ when box");
  assert.equal(leafRowsOf(c.html).length, 0, "collapsed: no body leaves");
  assert.ok(!/flow-crit-row/.test(c.html), "collapsed root criterion draws no crit-row");
});

check("#233 Todo 2a: a WRAPPED root criterion's occurrence still collects bodyConcepts — collectLeafIdentities RECURSES the criterion node (else the rollup silently empties)", () => {
  const gouts = new Map([["w:crit", goutC(gcrit("Elig", gand(gleaf("A", "c:A"), gleaf("B", "c:B"))))]]);
  const rr = renderFlowPane(critStruct(), { concepts: critCs(), revealPrefix: "wc_", guardOutlines: gouts });
  assert.equal(rr.criterionOccurrences.length, 1);
  assert.deepEqual(rr.criterionOccurrences[0].bodyConcepts.map((c) => `${c.lib}:${c.name}`).sort(), ["Pol:A", "Pol:B"], "recursing the criterion node's .operand collects the body leaves");
});

// A COMPOUND guard whose conjunct is a criterion node: `when A and CritC` → expr = and(leaf A, criterion CritC{body: B}).
const cmpStruct = () => [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
  node("w:cmp", "when", "when A and CritC", ["c:A", "c:B"], [node("a:X", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
] }];
const cmpExpr = () => gand(gleaf("A", "c:A"), gcrit("CritC", gand(gleaf("B", "c:B"))));

check("#233 Todo 2a: a NON-ROOT criterion conjunct (`when A and CritC`) draws CritC as a NAMED collapsible crit-row, default COLLAPSED, one occurrence", () => {
  const gouts = new Map([["w:cmp", { expr: cmpExpr() }]]); // compound root → NO soleCriterion → CritC is non-root
  const rr = renderFlowPane(cmpStruct(), { concepts: critCs(), revealPrefix: "nr_", guardOutlines: gouts });
  assert.ok(/class="flow-outline flow-crit-row"/.test(rr.html), "CritC draws a named crit-row box");
  assert.ok(/<text[^>]*>Criterion<\/text>/.test(rr.html), "component name is hidden from visible text");
  assert.ok(/data-toggle-crit="[^"]*"[^>]*><title>expand criterion body</.test(rr.html), "collapsed by default → a ▸ expand chevron");
  assert.deepEqual(leafRowsOf(rr.html).map((l) => l.label).sort(), ["A"], "the criterion body leaf B is HIDDEN while collapsed; only the plain conjunct A renders as a leaf");
  assert.equal(rr.criterionOccurrences.length, 1, "one occurrence for the non-root criterion");
  assert.deepEqual({ lib: rr.criterionOccurrences[0].lib, name: rr.criterionOccurrences[0].name, collapsed: rr.criterionOccurrences[0].collapsed }, { lib: "Pol", name: "CritC", collapsed: true });
  assert.deepEqual(rr.criterionOccurrences[0].bodyConcepts.map((c) => `${c.lib}:${c.name}`), ["Pol:B"], "bodyConcepts = the criterion body leaves (rollup substrate)");
});

check("#233 Todo 2a/2b: a non-root criterion has TWO channels — a {criterionToggle} chevron + a {criterionOccurrence} box (identity + canonical bodyHash); the crit-row is flaggable", () => {
  const gouts = new Map([["w:cmp", { expr: cmpExpr() }]]);
  const rr = renderFlowPane(cmpStruct(), { concepts: critCs(), revealPrefix: "nrt_", guardOutlines: gouts });
  const togs = Object.values(rr.reveals).filter((h) => "criterionToggle" in h);
  assert.equal(togs.length, 1, "exactly one {criterionToggle} reveal (the chevron)");
  assert.ok(togs[0].criterionToggle.startsWith("leaf::"), "the criterionToggle carries the position (leaf::) key, not a structure nodeKey");
  const occs = Object.values(rr.reveals).filter((h) => "criterionOccurrence" in h);
  assert.equal(occs.length, 1, "exactly one {criterionOccurrence} reveal (the box body, for right-click encoding)");
  assert.deepEqual(occs[0].criterionOccurrence, { lib: "Pol", name: "CritC", bodyHash: CRIT_HASH, elided: false }, "the occurrence carries identity + CANONICAL bodyHash (staleness key) + in-situ elided (false here)");
  assert.ok(rr.flaggableGids.includes(rr.criterionOccurrences[0].gid), "the crit-row gid is flaggable (collapsed-body rollup target)");
});

check("#233 Todo 2b: a NON-ROOT criterion whose in-situ body is ELIDED carries elided:true in its {criterionOccurrence} (drives the pass-refusal)", () => {
  // A criterion node with an elided body (e.g. a breaching guard converted at hop budget 0) renders a named box + a `…` body.
  const gouts = new Map([["w:cmp", { expr: gand(gleaf("A", "c:A"), gcrit("CritC", { kind: "more", count: 0 }, { elided: true })) }]]);
  const rr = renderFlowPane(cmpStruct(), { concepts: critCs(), revealPrefix: "elc_", guardOutlines: gouts });
  const occ = Object.values(rr.reveals).find((h) => "criterionOccurrence" in h).criterionOccurrence;
  assert.equal(occ.elided, true, "the reveal carries the occurrence's in-situ elided so the host refuses a sight-unseen pass");
});

check("#233 Todo 2a: EXPANDING a non-root criterion (its posKey in expandedGuardWhens) reveals its body + flips to a ▾ chevron; collapse is POSITION-keyed", () => {
  const gouts = new Map([["w:cmp", { expr: cmpExpr() }]]);
  const collapsed = renderFlowPane(cmpStruct(), { concepts: critCs(), revealPrefix: "ex_", guardOutlines: gouts });
  const posKey = Object.values(collapsed.reveals).find((h) => "criterionToggle" in h).criterionToggle;
  const rr = renderFlowPane(cmpStruct(), { concepts: critCs(), revealPrefix: "ex_", guardOutlines: gouts, expandedGuardWhens: new Set([posKey]) });
  assert.ok(/data-toggle-crit="[^"]*"[^>]*><title>collapse criterion body</.test(rr.html), "expanded → a ▾ collapse chevron");
  assert.deepEqual(leafRowsOf(rr.html).map((l) => l.label).sort(), ["A", "B"], "the criterion body leaf B now renders below the crit-row");
  assert.equal(rr.criterionOccurrences[0].collapsed, false, "the occurrence reports collapsed:false when expanded");
});

check("#233 Todo 2a: the crit-row has its OWN CSS (box + a has-flag rollup rule distinct from .flow-row)", () => {
  assert.match(FLOW_STYLE, /\.flow-crit-row>rect\{/, "the crit-row box has its own fill/stroke rule");
  assert.match(FLOW_STYLE, /\.flow-crit-row\.has-flag \.flow-flag-badge\{display:inline\}/, "the crit-row rollup ⚑ shows on host .has-flag (its own rule — .flow-row wouldn't match)");
});

check("#233 Todo 2b: the crit-row box carries a {criterionOccurrence} data-reveal (RIGHT-click → encoding menu; LEFT-click inert) + a verdict control", () => {
  const gouts = new Map([["w:cmp", { expr: cmpExpr() }]]);
  const rr = renderFlowPane(cmpStruct(), { concepts: critCs(), revealPrefix: "ir_", guardOutlines: gouts });
  // The crit-row GROUP now carries a data-reveal (its {criterionOccurrence} key) for the right-click encoding menu; the
  // chevron has its OWN data-toggle-crit key. A hidden `.flow-crit-verdict` chip is pre-rendered (host reveals per verdict).
  assert.ok(/<g id="[^"]*"[^>]* class="flow-outline flow-crit-row" data-reveal="[^"]*">/.test(rr.html), "the crit-row group carries a data-reveal (right-click encoding)");
  assert.ok(/class="flow-crit-toggle" data-toggle-crit=/.test(rr.html), "the chevron has its own data-toggle-crit (a DISTINCT key)");
  assert.ok(/<g class="flow-crit-verdict review-verdict-icon"/.test(rr.html), "a non-root crit-row carries a pre-rendered verdict control");
  assert.ok(!/class="flow-row[^"]*flow-crit-row/.test(rr.html), "the crit-row is NOT a .flow-row (verdict-fill/ring channels don't touch it)");
});

check("#233 Todo 2a: nested criterion independence — a criterion INSIDE another criterion's body renders its OWN collapsed row only when the parent is expanded; rollup flows through while folded", () => {
  // expr = and(leaf A, Parent{ body: and(leaf P, Child{ body: and(leaf B) }) }) — Child is nested inside Parent's body.
  const nestedExpr = () => gand(gleaf("A", "c:A"), gcrit("Parent", gand(gleaf("P", "c:P"), gcrit("Child", gand(gleaf("B", "c:B"))))));
  const struct = [{ decision: "D", lib: "Pol", nodeKey: "d:D", location: {}, children: [
    node("w:n", "when", "when A and Parent", ["c:A", "c:B"], [node("a:X", "action", "X", ["act:X"], [], { actionKind: "recommend-activity" })]),
  ] }];
  const cs = [concept("c:A", "A"), concept("c:P", "P"), concept("c:B", "B")];
  const gouts = new Map([["w:n", { expr: nestedExpr() }]]);
  // 1) All collapsed (default): only Parent draws a row; Child + all body leaves hidden. Parent's bodyConcepts roll up P + B
  //    (recursing THROUGH Child while folded) so a flag on B is visible on the collapsed Parent box.
  const c0 = renderFlowPane(struct, { concepts: cs, revealPrefix: "n0_", guardOutlines: gouts });
  assert.equal((c0.html.match(/flow-crit-row/g) || []).length, 1, "collapsed: exactly ONE crit-row (Parent); Child is hidden inside the folded body");
  assert.ok(/<title>Parent[^<]*<\/title>/.test(c0.html) && !/<text[^>]*>Child<\/text>/.test(c0.html), "Parent technical identity retained, Child not rendered");
  assert.deepEqual(c0.criterionOccurrences.map((o) => o.name), ["Parent"], "one occurrence: Parent");
  assert.deepEqual(c0.criterionOccurrences[0].bodyConcepts.map((c) => `${c.lib}:${c.name}`).sort(), ["Pol:B", "Pol:P"], "Parent's rollup recurses THROUGH the folded Child → P + B");
  assert.deepEqual(leafRowsOf(c0.html).map((l) => l.label).sort(), ["A"], "no body leaves rendered while all folded (only the plain conjunct A)");
  // 2) Expand Parent only: Child appears as its OWN collapsed row (independent — NOT auto-expanded); leaf B still hidden.
  const parentKey = Object.values(c0.reveals).find((h) => "criterionToggle" in h).criterionToggle;
  const c1 = renderFlowPane(struct, { concepts: cs, revealPrefix: "n1_", guardOutlines: gouts, expandedGuardWhens: new Set([parentKey]) });
  assert.equal((c1.html.match(/flow-crit-row/g) || []).length, 2, "Parent expanded → Parent + Child rows");
  assert.ok(/<title>Child[^<]*<\/title>/.test(c1.html), "Child technical identity now renders");
  assert.ok(/data-toggle-crit="[^"]*"[^>]*><title>expand criterion body</.test(c1.html), "Child defaults to COLLAPSED (▸) inside the just-expanded Parent — independent, position-keyed");
  assert.deepEqual(leafRowsOf(c1.html).map((l) => l.label).sort(), ["A", "P"], "Parent's own leaf P shows; Child's leaf B stays hidden (Child folded)");
  assert.deepEqual(c1.criterionOccurrences.map((o) => o.name).sort(), ["Child", "Parent"], "two occurrences now: Parent + Child");
  // 3) Expand Child too (its distinct posKey): leaf B finally renders. Parent + Child posKeys are distinct (independent).
  const childKey = Object.values(c1.reveals).find((h) => "criterionToggle" in h && h.criterionToggle !== parentKey).criterionToggle;
  assert.notEqual(childKey, parentKey, "Parent and Child carry DISTINCT position keys");
  const c2 = renderFlowPane(struct, { concepts: cs, revealPrefix: "n2_", guardOutlines: gouts, expandedGuardWhens: new Set([parentKey, childKey]) });
  assert.deepEqual(leafRowsOf(c2.html).map((l) => l.label).sort(), ["A", "B", "P"], "both expanded → Child's leaf B now renders");
});

// ─────────────────────────────────────────────────────────────────────────────────────────────────
// #189: a CODED QUESTION's answer options, expandable under the question that offers them.
//
// ⚠ THE CONCEPT THAT OWNS `value from:` IS USUALLY NOT THE ONE ON SCREEN. A decision tree shows the
// BOOLEAN defined over the coded question, because that is what a `when` guards on — so the options
// reach the rendered node through `answerOptionsForDisplay`'s one-hop resolution. Measured on a real
// policy: 4 coded questions, 26 options, every one reached only via its wrapper.
// ─────────────────────────────────────────────────────────────────────────────────────────────────
const codedStructure = [{
  decision: "D", lib: "Pol", nodeKey: "d:D", location: {},
  children: [node("w:Q", "when", "when Q", ["c:Q"], [node("a:X", "action", "ActX", ["act:X"], [], { actionKind: "recommend-activity" })])],
}];
const codedConcepts = [concept("c:Q", "Q", { definitionKind: "defined-as" })];
const ANSWERS = [
  { code: "a", display: "Answer A" },
  { code: "b", display: "Answer B" },
  { code: "none", display: "None of the listed" },
];
// A compound guard whose one operand is the coded question — the shape a `when` gets when its guard is
// hung as an outline. `guardOutlines` takes a built DefStructExpr directly, so this needs no AST.
const codedGuards = new Map([
  ["w:Q", { expr: { kind: "and", operands: [{ kind: "leaf", nodeKey: "c:Q", name: "Q", lib: "Pol", isSource: false }] } }],
]);
const codedOpts = { concepts: codedConcepts, guardOutlines: codedGuards, answerOptionsByConcept: new Map([["c:Q", ANSWERS]]) };
const optRows = (html) => (html.match(/class="flow-outline flow-opt"/g) ?? []).length;

check("#189: a coded question renders NO option rows until it is expanded", () => {
  const rr = renderFlowPane(codedStructure, { ...codedOpts, expandedGuardWhens: new Set() });
  assert.equal(optRows(rr.html), 0, "options must not bloat the tree before anyone asks");
  // …but the chevron IS offered, so a reviewer can see there are answers to see.
  const toggles = Object.values(rr.reveals).filter((v) => v && "criterionToggle" in v);
  assert.ok(toggles.length >= 1, "a coded question must offer a ▸ disclosure");
});

check("#189: expanding a coded question shows every answer a clinician is offered", () => {
  const collapsed = renderFlowPane(codedStructure, { ...codedOpts, expandedGuardWhens: new Set() });
  const key = Object.values(collapsed.reveals).find((v) => v && "criterionToggle" in v).criterionToggle;
  const rr = renderFlowPane(codedStructure, { ...codedOpts, expandedGuardWhens: new Set([key]) });
  assert.equal(optRows(rr.html), ANSWERS.length);
  for (const a of ANSWERS) assert.ok(rr.html.includes(a.display), `missing answer "${a.display}"`);
});

check("#189: a concept with no options gets no chevron and no rows", () => {
  const rr = renderFlowPane(codedStructure, { concepts: codedConcepts, guardOutlines: codedGuards, expandedGuardWhens: new Set() });
  assert.equal(optRows(rr.html), 0);
  assert.equal(Object.values(rr.reveals).filter((v) => v && "criterionToggle" in v).length, 0);
});

// ⚠⚠ THE CANONICAL #189 SHAPE — a bare single-ref `when` over a `definition is … in …` wrapper.
// This is `coded-question.crl:59` and `example-direct.crl:12`: the SIMPLEST policy that has a coded
// question. It has NO `guardOutlines` entry (a bare `BranchConditionRef` is skipped by
// `buildGuardOutlines`) and its wrapper is a REDUCTION, so `hasDefinedAs` is false. Both outline
// paths therefore decline it, and the options never reach a leaf.
//
// Every earlier test here hung the question inside a COMPOUND guard, which is why the hole survived a
// 15-concept measurement against a real policy: that policy happened to use compound guards only.
check("#189: the CANONICAL bare-ref `when` over a reduction wrapper still offers its answers", () => {
  const bareStructure = [{
    decision: "D", lib: "Pol", nodeKey: "d:D", location: {},
    children: [node("w:Q", "when", "when Q", ["c:Q"], [node("a:X", "action", "ActX", ["act:X"], [], { actionKind: "recommend-activity" })])],
  }];
  const bareConcepts = [concept("c:Q", "Q", { definitionKind: "definition-is" })];
  const bareOpts = { concepts: bareConcepts, answerOptionsByConcept: new Map([["c:Q", ANSWERS]]) };

  const collapsed = renderFlowPane(bareStructure, { ...bareOpts, expandedGuardWhens: new Set() });
  assert.equal(optRows(collapsed.html), 0, "still collapsed by default");
  const toggles = Object.values(collapsed.reveals).filter((v) => v && "criterionToggle" in v);
  assert.equal(toggles.length, 1, "the canonical shape must offer exactly one ▸ disclosure");

  const rr = renderFlowPane(bareStructure, { ...bareOpts, expandedGuardWhens: new Set([toggles[0].criterionToggle]) });
  assert.equal(optRows(rr.html), ANSWERS.length, "expanding must show every answer");
  for (const a of ANSWERS) assert.ok(rr.html.includes(a.display), `missing answer "${a.display}"`);
});

// A question whose answers live in a pure-REFERENCE terminology: ONE plain row, NO chevron. A chevron
// promises content, and we hold no member list — only a synthetic stub code that is not an answer.
check("#189: a reference-terminology question points at its value set and offers NO disclosure", () => {
  const bareStructure = [{
    decision: "D", lib: "Pol", nodeKey: "d:D", location: {},
    children: [node("w:Q", "when", "when Q", ["c:Q"], [node("a:X", "action", "ActX", ["act:X"], [], { actionKind: "recommend-activity" })])],
  }];
  const rr = renderFlowPane(bareStructure, {
    concepts: [concept("c:Q", "Q", { definitionKind: "definition-is" })],
    answersFromByConcept: new Map([["c:Q", "Requestable Services"]]),
    expandedGuardWhens: new Set(),
  });
  // ⚠ Assert on the <title>, not the visible label: a 29-char label WRAPS into two tspans, so a
  // substring check against the rendered text fails on a row that is rendering perfectly.
  assert.ok(
    rr.html.includes('answers come from the value set &quot;Requestable Services&quot;'),
    "the row must name the value set and say why it cannot be expanded",
  );
  assert.ok(rr.html.includes("answers: Requestable"), "the visible label names it too");
  assert.equal(
    Object.values(rr.reveals).filter((v) => v && "criterionToggle" in v).length, 0,
    "a chevron would promise a list we do not have",
  );
});

check("supporting coded inputs get their own question occurrence under direct and collapsed guards",()=>{
  const concepts=[concept('c:H','Helper',{definitionKind:'definition-is',definitionRefs:['c:Q']}),concept('c:Q','Question',{hasLocalCode:true})];
  const tree=[{decision:'D',lib:'Pol',nodeKey:'d:D',location:{},children:[node('w:H','when','when Helper',['c:H'],[])]}];
  const direct=renderFlowPane(tree,{concepts});
  assert.ok(!direct.html.includes('data-flow-question='));
  assert.match(direct.html,/>INPUT \(1\)</);
  const inputKey=Object.values(direct.reveals).find(h=>h.criterionToggle).criterionToggle;
  const directOpen=renderFlowPane(tree,{concepts,expandedGuardWhens:new Set([inputKey])});
  assert.match(directOpen.html,/data-flow-question="\[&quot;Pol&quot;,&quot;Question&quot;\]"/);
  const body={kind:'criterion',name:'Check',lib:'Pol',bodyHash:'hash',operand:{kind:'leaf',nodeKey:'c:H',lib:'Pol',name:'Helper',isSource:false}};
  const opts={concepts,guardOutlines:new Map([['w:H',{expr:body}]])};
  const collapsed=renderFlowPane(tree,opts);
  assert.match(collapsed.html,/data-flow-hidden-criterion="\[&quot;Pol&quot;,&quot;Check&quot;\]"/);
  assert.ok(!collapsed.html.includes('data-flow-question='));
  const retained=renderFlowPane(tree,{...opts,expandedGuardWhens:new Set(['w:H'])});
  assert.ok(!retained.html.includes('data-flow-elided'),'uninterpreted helper remains explicit');
  const nestedInput=Object.values(retained.reveals).find(h=>h.criterionToggle?.endsWith('"inputs"]')).criterionToggle;
  const expanded=renderFlowPane(tree,{...opts,expandedGuardWhens:new Set(['w:H',nestedInput])});
  assert.match(expanded.html,/data-flow-question="\[&quot;Pol&quot;,&quot;Question&quot;\]"/);
  const options=renderFlowPane(tree,{...opts,expandedGuardWhens:new Set(['w:H',nestedInput]),answerOptionsByConcept:new Map([['c:Q',ANSWERS]])});
  assert.match(options.html,/data-flow-question="\[&quot;Pol&quot;,&quot;Question&quot;\]"/);
  assert.equal(optRows(options.html),0,'collapsed answer options do not hide the question');
});

check('tree leaves Tab navigation to the browser',()=>{
 const r=renderFlowPane(structure,{concepts});
 assert.doesNotMatch(r.html,/data-flow-navigation-node|data-flow-outcome-leaf|Tab moves/);
 assert.match(r.html,/class="flow-svg" aria-label="Decision tree"/);
});
check('per-node flags sit bottom-right and clear an outcome all-pass badge',()=>{
 for(const gid of r.flaggableGids){
  const start=r.html.indexOf(`<g id="${gid}"`),next=r.html.indexOf('<g id="',start+1),chunk=r.html.slice(start,next<0?undefined:next);
  const rect=chunk.match(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)"/);
  const flag=chunk.match(/class="flow-flag-badge[^>]*>[\s\S]*?<circle[^>]* cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/);
  assert.ok(rect&&flag);const [,x,y,w,h,rx]=rect.map(Number),[,fx,fy,fr]=flag.map(Number);
  assert.equal(fy,y+h-10);assert.equal(fx,x+w-(rx>10?22:13));
  const pass=chunk.match(/class="flow-allpass-badge"><circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/);
  if(pass){const [,px,py,pr]=pass.map(Number);assert.equal(fx,px,'flag and verdict centers align vertically');assert.ok(Math.hypot(fx-px,fy-py)>fr+pr+1,'flag and pass badge do not overlap');}
 }
});
check('ALL OF and ANY OF operator captions use prominent text',()=>{
 assert.match(FLOW_STYLE,/\.flow-logic-label>text\{fill:var\(--vscode-foreground,#ddd\);font-size:13px/);
});

check("expanding a criterion opens nested criteria but not answers, preserving manually opened choices",()=>{
 const tree=critStruct();const cs=[concept('c:A','A',{hasLocalCode:true}),concept('c:B','B',{hasLocalCode:true})];
 const guardOutlines=new Map([['w:crit',{expr:gcrit('Outer',gand(gcrit('Inner',gleaf('A','c:A')),gcrit('Sibling',gleaf('B','c:B'))))}]]);
 const opts={concepts:cs,guardOutlines,answerOptionsByConcept:new Map([['c:A',[{code:'x',display:'X'}]]])};
 const opened=toggleCriterionExpansion(new Set(),'w:crit',tree,opts);
 const render=()=>renderFlowPane(tree,{...opts,expandedGuardWhens:opened});
 const rr=render();assert.equal(rr.criterionOccurrences.length,3);assert.ok(rr.criterionOccurrences.every(o=>!o.collapsed));assert.equal(optRows(rr.html),0,'criterion expansion leaves answers folded');
 const toggles=Object.values(rr.reveals).filter(h=>'criterionToggle' in h).map(h=>h.criterionToggle);
 const inner=toggles.filter(k=>!k.endsWith('"opts"]'));
 assert.ok(inner.every(k=>opened.has(k)),'full-model keys match actual rendered toggle keys');
 const collapsed=toggleCriterionExpansion(opened,'w:crit',tree,opts);assert.equal(collapsed.has('w:crit'),false);assert.ok(inner.every(k=>collapsed.has(k)));
 const reopened=toggleCriterionExpansion(collapsed,'w:crit',tree,opts);assert.deepEqual(reopened,opened);
 const sibling=rr.criterionOccurrences.find(o=>o.name==='Sibling');assert.ok(sibling);
 const innerKey=inner.find(k=>k.endsWith('"crit"]')&&k.includes('0.0'));
 assert.ok(innerKey,'nested criterion toggle found');{const one=toggleCriterionExpansion(opened,innerKey,tree,opts);assert.equal(one.has('w:crit'),true);assert.equal(one.size,opened.size-1);}
 const choicesKey=toggles.find(k=>k.endsWith('"opts"]'));assert.ok(choicesKey&&!opened.has(choicesKey));
 const manual=toggleCriterionExpansion(opened,choicesKey,tree,opts);assert.equal(optRows(renderFlowPane(tree,{...opts,expandedGuardWhens:manual}).html),1,'explicit answer toggle still opens choices');
 const foldedParent=toggleCriterionExpansion(manual,'w:crit',tree,opts);assert.ok(foldedParent.has(choicesKey));
 const openParent=toggleCriterionExpansion(foldedParent,'w:crit',tree,opts);assert.equal(optRows(renderFlowPane(tree,{...opts,expandedGuardWhens:openParent}).html),1,'previously opened answers stay open');
 const closeChoices=toggleCriterionExpansion(openParent,choicesKey,tree,opts);assert.ok(closeChoices.has('w:crit'));assert.equal(optRows(renderFlowPane(tree,{...opts,expandedGuardWhens:closeChoices}).html),0);
});
// REFACTOR:grounded: helper suppression requires its predicate to survive on connector disclosures.
const projectedCheck={id:'helper',label:'Qualifies',expression:'Question in A',status:'simple',subjects:[{key:'c:Q',label:'Question',matches:[{system:'urn:test',code:'a',display:'A'}],nonmatches:[]}]};
check("helper projection retains distinct truth anchors, actual input, original flag identity and one choice list",()=>{
 const helper=concept('c:H','Qualifies',{definitionKind:'definition-is',definitionRefs:['c:Q'],conditionAnswers:projectedCheck});
 const question=concept('c:Q','Question',{hasLocalCode:true});
 const opts={concepts:[helper,question],guardOutlines:new Map([['w:crit',{expr:gcrit('Outer',gleaf('Qualifies','c:H',{isSource:false,isInferred:true}))}]]),answerOptionsByConcept:new Map([['c:H',[{code:'a',display:'A'}]],['c:Q',[{code:'a',display:'A'}]]])};
 const expandedGuardWhens=toggleCriterionExpansion(new Set(),'w:crit',critStruct(),opts);
 const rr=renderFlowPane(critStruct(),{...opts,expandedGuardWhens});
 const helperKey=Object.keys(rr.leafConcepts).find(k=>rr.leafConcepts[k].name==='Qualifies');
 const questionKey=Object.keys(rr.leafConcepts).find(k=>rr.leafConcepts[k].name==='Question');
 assert.ok(helperKey&&questionKey);assert.notEqual(helperKey,questionKey);assert.notEqual(rr.anchors[helperKey].scrollTo,rr.anchors[questionKey].scrollTo);
 assert.equal(rr.conceptOccurrences.find(o=>o.name==='Qualifies').flagGid,rr.criterionOccurrences[0].gid);
 assert.equal(rr.conceptOccurrences.find(o=>o.name==='Qualifies').gid,rr.anchors[helperKey].scrollTo);
 assert.equal((rr.html.match(/data-flow-choices-toggle/g)||[]).length,1);
 assert.match(rr.html,/data-flow-elided="1"/);assert.match(rr.html,/data-flow-question="\[&quot;Pol&quot;,&quot;Question&quot;\]"/);
 const outside=renderFlowPane(critStruct(),{...opts,guardOutlines:new Map([['w:crit',{expr:gleaf('Qualifies','c:H',{isSource:false,isInferred:true})}]])});
 assert.ok(!outside.html.includes('data-flow-elided'),'no silent removal without a visible review owner');
 const unresolved={...helper,definitionRefs:['c:Q','missing']};
 const partial=renderFlowPane(critStruct(),{...opts,concepts:[unresolved,question],expandedGuardWhens});assert.ok(!partial.html.includes('data-flow-elided'),'partial dependencies retain helper');
});

check("defined-as wrapper is retained when its nested value helper has an unresolved dependency",()=>{
 const outer=concept('c:Outer','Outer helper',{definitionKind:'defined-as'});
 const inner=concept('c:Inner','Inner helper',{definitionKind:'definition-is',definitionRefs:['c:Q','missing']});
 const q=concept('c:Q','Q',{hasLocalCode:true});
 const expr=gleaf('Outer helper','c:Outer',{isSource:false,isInferred:true,composite:gleaf('Inner helper','c:Inner',{isSource:false,isInferred:true})});
 const rr=renderFlowPane(critStruct(),{concepts:[outer,inner,q],guardOutlines:new Map([['w:crit',{expr:gcrit('Container',expr)}]]),expandedGuardWhens:new Set(['w:crit'])});
 assert.ok(!rr.html.includes('data-flow-elided'));
 const inputKey=Object.values(rr.reveals).find(h=>h.criterionToggle?.endsWith('"inputs"]')).criterionToggle;
 const opened=renderFlowPane(critStruct(),{concepts:[outer,inner,q],guardOutlines:new Map([['w:crit',{expr:gcrit('Container',expr)}]]),expandedGuardWhens:new Set(['w:crit',inputKey])});
 assert.ok(Object.values(opened.leafConcepts).some(v=>v.name==='Q'),'known input remains accessible by disclosure');
});

check("resolved imported input is preserved when its local helper header is suppressed",()=>{
 const helper=concept('c:H','Qualifies',{definitionKind:'definition-is',definitionRefs:['Imported:Q'],conditionAnswers:{...projectedCheck,subjects:[{...projectedCheck.subjects[0],key:'Imported:Q'}]}});
 const question={...concept('Imported:Q','Imported question',{hasLocalCode:true}),lib:'Imported'};
 const opts={concepts:[helper,question],guardOutlines:new Map([['w:crit',{expr:gcrit('Outer',gleaf('Qualifies','c:H',{isSource:false,isInferred:true}))}]])};
 const expandedGuardWhens=toggleCriterionExpansion(new Set(),'w:crit',critStruct(),opts);
 const rr=renderFlowPane(critStruct(),{...opts,expandedGuardWhens});
 assert.match(rr.html,/data-flow-elided="1"/);
 assert.ok(Object.values(rr.leafConcepts).some(v=>v.lib==='Imported'&&v.name==='Imported question'));
 const missing=renderFlowPane(critStruct(),{...opts,concepts:[helper],expandedGuardWhens});
 assert.ok(!missing.html.includes('data-flow-elided'),'unresolved import retains the helper');
});

check("defined-as completeness accepts a resolved imported leaf and retains an unresolved one",()=>{
 const helper=concept('c:H','Qualifies',{definitionKind:'defined-as',definitionRefs:['Imported:Q']});
 const question={...concept('Imported:Q','Imported question',{hasLocalCode:true}),lib:'Imported'};
 const expr=gleaf('Qualifies','c:H',{isSource:false,isInferred:true,composite:gleaf('Imported question','Imported:Q',{lib:'Imported'})});
 const opts={concepts:[helper,question],guardOutlines:new Map([['w:crit',{expr:gcrit('Outer',expr)}]])};
 const expandedGuardWhens=toggleCriterionExpansion(new Set(),'w:crit',critStruct(),opts);
 const rr=renderFlowPane(critStruct(),{...opts,expandedGuardWhens});
 assert.match(rr.html,/data-flow-elided="1"/);
 const missing=renderFlowPane(critStruct(),{...opts,concepts:[helper],expandedGuardWhens});
 assert.ok(!missing.html.includes('data-flow-elided'));
});

check("full display labels are escaped and retained for wider question layouts",()=>{
 const name='Individual Blepharoplasty Documentation & <complete> "wording"';
 const rr=renderFlowPane([{decision:'D',lib:'Pol',nodeKey:'d:D',location:{},children:[node('w:long','when','when Long',['c:Long'],[])]}],{concepts:[concept('c:Long',name)]});
 assert.match(rr.html,/data-flow-label="Individual Blepharoplasty Documentation &amp; &lt;complete&gt; &quot;wording&quot;"/);
});

check('direct question owns one box, one flag target and independently expandable choices',()=>{
 const opts={concepts:[concept('c:Q','Q',{hasLocalCode:true})],answerOptionsByConcept:new Map([['c:Q',ANSWERS]])};
 const folded=renderFlowPane(codedStructure,opts);
 assert.equal(folded.conceptOccurrences.filter(o=>o.name==='Q').length,1);
 assert.equal(Object.values(folded.leafConcepts).length,0);
 assert.deepEqual(folded.reveals[Object.keys(folded.reveals).find(k=>folded.reveals[k].nodeKey==='w:Q')],{nodeKey:'w:Q'});
 assert.equal((folded.html.match(/data-flow-question=/g)||[]).length,1);
 const key=Object.values(folded.reveals).find(h=>h.criterionToggle).criterionToggle;
 const state=toggleCriterionExpansion(new Set(),key,codedStructure,opts);
 const open=renderFlowPane(codedStructure,{...opts,expandedGuardWhens:state});
 assert.equal(optRows(open.html),ANSWERS.length);
 assert.equal(open.conceptOccurrences.filter(o=>o.name==='Q').length,1);
 assert.equal(optRows(renderFlowPane(codedStructure,{...opts,expandedGuardWhens:toggleCriterionExpansion(state,key,codedStructure,opts)}).html),0);
 const negated=renderFlowPane(codedStructure,{...opts,guardOutlines:new Map([['w:Q',{expr:{kind:'not',operand:gleaf('Q','c:Q')}}]])});
 assert.match(negated.html,/>NOT</);
 assert.equal(Object.values(negated.leafConcepts).filter(o=>o.name==='Q').length,1,'NOT keeps its operand');
});

check('INPUT defaults collapsed, rolls up imported flags, and preserves nested state per occurrence',()=>{
 const h=concept('c:H','Helper',{definitionKind:'definition-is',definitionRefs:['c:Nested','Imported:Q']});
 const nested=concept('c:Nested','Nested',{definitionKind:'definition-is',definitionRefs:['Imported:Q','c:H']});
 const q={...concept('Imported:Q','Question',{hasLocalCode:true}),lib:'Imported'};
 const tree=[{decision:'D',lib:'Pol',nodeKey:'d:D',location:{},children:[node('w:1','when','Helper',['c:H']),node('w:2','when','Helper',['c:H'])]}];
 const opts={concepts:[h,nested,q],answerOptionsByConcept:new Map([['Imported:Q',ANSWERS]])};
 const folded=renderFlowPane(tree,opts);
 const keys=Object.values(folded.reveals).filter(h=>h.criterionToggle).map(h=>h.criterionToggle);
 assert.equal(keys.length,2);assert.notEqual(keys[0],keys[1]);
 assert.equal(Object.values(folded.leafConcepts).length,0);
 assert.equal((folded.html.match(/data-flow-input="collapsed"/g)||[]).length,2);
 const rollup=folded.conceptOccurrences.find(o=>o.lib==='Imported');
 assert.ok(rollup && folded.flaggableGids.includes(rollup.gid));
 let state=toggleCriterionExpansion(new Set(),keys[0],tree,opts);
 let open=renderFlowPane(tree,{...opts,expandedGuardWhens:state});
 assert.equal((open.html.match(/data-flow-input="expanded"/g)||[]).length,1);
 assert.equal((open.html.match(/data-flow-input="collapsed"/g)||[]).length,2,'nested and second occurrence remain folded');
 assert.equal(optRows(open.html),0,'opening inputs does not open choices');
 const choice=Object.values(open.reveals).find(h=>h.criterionToggle?.endsWith('"opts"]')).criterionToggle;
 state=toggleCriterionExpansion(state,choice,tree,opts);
 state=toggleCriterionExpansion(state,keys[0],tree,opts);
 assert.ok(state.has(choice));
 state=toggleCriterionExpansion(state,keys[0],tree,opts);
 open=renderFlowPane(tree,{...opts,expandedGuardWhens:state});
 assert.equal(optRows(open.html),ANSWERS.length);
 assert.ok(!state.has(keys[1]));
});

check('opening a criterion leaves visible INPUT groups folded',()=>{
 const helper=concept('c:H','Aggregate',{definitionKind:'definition-is',definitionRefs:['c:A','c:B']});
 const opts={concepts:[helper,...critCs()],guardOutlines:new Map([['w:crit',{expr:gcrit('Outer',gleaf('Aggregate','c:H',{isSource:false,isInferred:true}))}]])};
 const state=toggleCriterionExpansion(new Set(),'w:crit',critStruct(),opts);
 const rr=renderFlowPane(critStruct(),{...opts,expandedGuardWhens:state});
 assert.match(rr.html,/data-flow-input="collapsed"/);
 assert.ok(!Object.values(rr.leafConcepts).some(x=>x.name==='A'));
});

check('INPUT rollup excludes dependencies that its expanded outline cannot display',()=>{
 const h=concept('c:H','Helper',{definitionKind:'definition-is',definitionRefs:['c:Q','c:P','c:D']});
 const q=concept('c:Q','Coded',{hasLocalCode:true,definitionKind:'definition-is',definitionRefs:['c:Hidden']});
 const p=concept('c:P','Projected',{definitionKind:'definition-is',hasValueProjection:true,definitionRefs:['c:Hidden']});
 const d=concept('c:D','Defined',{definitionKind:'defined-as',definitionRefs:['c:Hidden']});
 const tree=[{decision:'D',lib:'Pol',nodeKey:'d:D',location:{},children:[node('w:H','when','Helper',['c:H'])]}];
 const opts={concepts:[h,q,p,d,concept('c:Hidden','Hidden')]};
 const folded=renderFlowPane(tree,opts);
 assert.deepEqual(folded.conceptOccurrences.map(c=>c.name).sort(),['Coded','Defined','Helper','Projected']);
 assert.match(folded.html,/data-flow-hidden-inputs=/);
 assert.ok(!folded.html.includes('&quot;Hidden&quot;'));
 const key=Object.values(folded.reveals).find(h=>h.criterionToggle).criterionToggle;
 const open=renderFlowPane(tree,{...opts,expandedGuardWhens:toggleCriterionExpansion(new Set(),key,tree,opts)});
 assert.deepEqual(Object.values(open.leafConcepts).map(c=>c.name).sort(),['Coded','Defined','Projected']);
});

check('INPUT includes transitive-only questions and cannot create flags',()=>{
 const concepts=[concept('c:H','Helper',{definitionKind:'definition-is',definitionRefs:['c:Mid']}),concept('c:Mid','Mid',{definitionKind:'definition-is',definitionRefs:['c:Deep']}),concept('c:Deep','Deep',{hasLocalCode:true})];
 const tree=[{decision:'D',lib:'Pol',nodeKey:'d:D',location:{},children:[node('w:H','when','Helper',['c:H'])]}];
 const opts={concepts},folded=renderFlowPane(tree,opts);
 assert.ok(!/ style=|<style\b/.test(folded.html),'INPUT geometry is CSP-safe');
 const deep=folded.conceptOccurrences.find(c=>c.name==='Deep');assert.ok(deep);
 const inputMarkup=folded.html.slice(folded.html.indexOf(`id="${deep.gid}"`),folded.html.indexOf('</svg>'));
 assert.match(inputMarkup,/data-flow-hidden-inputs="[^\"]*&quot;Deep&quot;/);
 assert.ok(!inputMarkup.includes('flow-flag-create'),'INPUT offers review only');
 const key=Object.values(folded.reveals).find(h=>h.criterionToggle).criterionToggle;
 const open=renderFlowPane(tree,{...opts,expandedGuardWhens:toggleCriterionExpansion(new Set(),key,tree,opts)});
 assert.equal((open.html.match(/data-flow-input="collapsed"/g)||[]).length,1);
 assert.ok(open.conceptOccurrences.some(c=>c.name==='Deep'));
 assert.match(open.html,/data-flow-hidden-inputs="[^\"]*&quot;Deep&quot;/);
});

check("shared target navigation exists only for a rendered definition", () => {
  assert.ok(!r.html.includes('data-flow-open-decision='), "unresolved target has no dead link");
  const target = { lib: "T", decision: "D2", nodeKey: "d:D2", children: [] };
  const linked = renderFlowPane([...structure, target]);
  assert.match(linked.html, /data-flow-open-decision="d:D2"/);
  assert.match(linked.html, /aria-label="Go to shared decision"/);
});
