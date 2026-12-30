import { describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { getAuthoringKit } from "../index";
import * as kitSource from "../index";
import { assertAuditedKit, renderAuthoringKitMarkdown } from "../export";
import { queryAuthoringKit } from "../query";
import { buildKitIndex, kitEntryContent } from "../navigation";

const kit = getAuthoringKit();
const query = (input?: unknown): any => queryAuthoringKit(input);

describe("one authoring kit: discovery and complete guidance", () => {
  // @kit named-answer-options:system-limit
  it("finds the complete System limit and the public answer formatter", () => {
    for (const term of ["systemMaxLength", "System URI length", "answerCodeSystemIdentity"]) {
      expect(query({ view: "search", query: term }).results[0].id).toBe("rule:named-answer-options");
    }
    const entry = query({ view: "entry", id: "rule:named-answer-options" });
    expect(entry.entries.some((e: any) => e.id === "rule:terminology-forms")).toBe(true);
  });

  // @kit mv-case-authoring:list-discovery
  it("finds both review lists, the upgrade command and the native qualification path",()=>{
    for(const [term,id] of [["src/medical-validation/case-examples/selected.json","mv-case-authoring"],["selected.json","mv-case-authoring"],["default.json","mv-case-authoring"],
      ["crl-upgrade-case-lists","mv-case-authoring"],["editSelectedCases","mv-case-authoring"],["evidenceBatchMiB","produce-results"],["verifyRegressionResults","produce-results"],
      ["crl.date","produce-results"],["publication date","produce-results"],["crl-run-regression","produce-results"],
      ["test-only","mv-case-authoring"],["src/cel/regression/tests/","mv-case-authoring"],
      ["isTestOnly","mv-case-authoring"],["--dtr","produce-results"],["--native","produce-results"],["produceRegressionResults","produce-results"]]){
      expect(query({view:"search",query:term}).results[0].id).toBe("rule:"+id);
    }
    const rule=(id:string)=>{
      const item=query({view:"entry",id:"rule:"+id});
      expect(item.fullContentHash).toBe(kit.contentHash);
      return item.entries.find((e:any)=>e.id==="rule:"+id).content.rule;
    };
    const selection=rule("mv-case-authoring");
    expect(selection).toContain("src/cel/mv/default.json (authored baseline)");
    expect(selection).toContain("src/medical-validation/case-examples/selected.json (active review)");
    expect(selection).toContain("expectedDefaultCaseIds");
    expect(selection).toContain("reviewable.has(caseId)");
    expect(rule("produce-results")).toContain("--native --dtr");
    // REFACTOR:grounded. Ordinary determinations must still complete.
    expect(rule("produce-results")).toContain("Final determinations with a form require QuestionnaireResponse.status completed");
    expect(rule("produce-results")).toContain("Only a verified definitionCanonical handoff may stay in-progress at a terminal");
    expect(selection).toContain("An in-progress form qualifies only for a verified definitionCanonical handoff");
    expect(rule("interactive-questionnaire")).toContain("$next-question");
    const interactive=kit.rules.find(r=>r.id==="interactive-questionnaire")!;
    const guidance=JSON.stringify(interactive.clauses);
    expect(guidance).toContain("complete retained Questionnaire and QuestionnaireResponse");
    expect(guidance).toContain("For direct $apply only");
    expect(guidance).toContain("For DTR, verify each retained pair with independent and unseen facts");
    expect(guidance).toContain("For direct $apply, verify unchanged initial source data and retained successful native singleton contributions");
    for(const part of [kit.verifyLoop.steps, kit.verifyLoop.methodologyRequirements]) {
      const text=JSON.stringify(part);
      expect(text).toContain("every root guard in order");
      expect(text).toContain("no direct question input");
      expect(text).toContain("its complementary otherwise");
    }
    expect(selection).toContain("even after the flag is resolved");
    expect(selection).toContain("If the flag records cannot be verified, removal is blocked");
    for(const id of ["mv-case-authoring","cel-cases","verify-loop"]) {
      expect(rule(id)).toContain(id==="mv-case-authoring" ? "partial list pair blocks selection" : "single list file is an error");
    }
    for(const id of ["interface-concept-naming","emit-output-root","canonical-decision-terminal","produce-results"]) {
      expect(rule(id)).toMatch(/full native regression/i);
      expect(rule(id)).toMatch(/legacy/i);
    }
    expect(rule("mv-wording-patches")).toContain("KE Updates blocks Run");
    expect(rule("interactive-questionnaire")).toContain("without an evaluation");
    const production=rule("produce-results");
    for(const phrase of ["cannot accept expectedRuntimeContext","inspectNativeRuntime","produceRegressionResults","index.runtimeVerified","Before dispatch compare its runtimeSha256","2048 MiB","512 MiB","1 through 4096"])
      expect(production).toContain(phrase);
    expect(query({view:"full"}).verifyLoop.note).toContain("For case lists use full native regression");
  });
  // @kit canonical-decision-terminal:retrieval
  it('discovers canonical handoffs and supplies their complete prerequisite guidance',()=>{
    for(const term of ['definitionCanonical','external handoff','use decision canonical']){
      expect(JSON.stringify(query({view:'search',query:term}))).toContain('rule:canonical-decision-terminal');
    }
    const entry=query({view:'entry',id:'rule:canonical-decision-terminal'});
    const bytes=JSON.stringify(entry);
    for(const id of ['branch-guards','cel-cases','verify-loop','produce-results'])expect(bytes).toContain('rule:'+id);
    expect(bytes).toContain('not the parent');
    expect(query({view:'full'}).fullContentHash).toBe(kit.contentHash);
  });
  // @kit verify-loop:kit-markdown
  it("advertises and returns the same complete Markdown as the audited file export", () => {
    const args = query().exports.markdown;
    expect(args).toEqual({ view: "full", format: "markdown" });
    const result = query(args);
    expect(result).toMatchObject({ view: "full", complete: true, format: "markdown",
      contentHash: kit.contentHash, fullContentHash: kit.contentHash, audit: kit.audit });
    expect(result.markdown).toBe(renderAuthoringKitMarkdown(kit));
    expect(result.markdown).toMatch(/^# CRL authoring kit\n/);
  });

  it.each([{}, { view: "full" }, { view: "search", query: "dropdown" }, { view: "entry", id: "rule:named-answer-options" }])(
    "explicit JSON preserves the default response for %j", args => {
      expect(query({ ...args, format: "json" })).toEqual(query(args));
    });

  it.each([{ format: "markdown" }, { view: "overview", format: "markdown" },
    { view: "search", query: "dropdown", format: "markdown" },
    { view: "entry", id: "rule:named-answer-options", format: "markdown" },
    { view: "full", format: "html" }, { view: "full", format: null }])(
    "rejects unsupported format/view combinations %j", args => {
      expect(() => query(args)).toThrow(/format|Markdown requires/);
    });

  it("retains visible stale audit metadata in both Markdown and JSON retrieval", () => {
    const stale = { ...kit, audit: { ...kit.audit, contentMatchesAudit: false } };
    const spy = vi.spyOn(kitSource, "getAuthoringKit").mockReturnValue(stale);
    try {
      expect(query({ view: "full" }).audit.contentMatchesAudit).toBe(false);
      const markdown = query({ view: "full", format: "markdown" }).markdown;
      expect(markdown).toBe(renderAuthoringKitMarkdown(stale));
      expect(markdown).toMatch(/Content Matches Audit\n\nfalse/);
      expect(() => assertAuditedKit(stale)).toThrow(/completed audit/);
    } finally { spy.mockRestore(); }
  });

  it("defaults to a bounded introduction and untruncated, complete index", () => {
    const overview = query();
    expect(overview).toMatchObject({ view: "overview", complete: false, fullContentHash: kit.contentHash });
    expect(overview).not.toHaveProperty("contentHash");
    expect(overview).not.toHaveProperty("rules");
    expect(overview.index).toEqual(kit.navigation);
    expect(JSON.stringify(overview.introduction).length).toBeLessThan(7000);
    // Two shared numeric-threshold examples and their unit aliases extend the complete index by <1KB.
    // Canonical handoff guidance and two complete examples retain the untruncated index below 42 KB.
    expect(JSON.stringify(overview).length).toBeLessThan(42000);
    const fullSize = JSON.stringify(query({ view: "full" })).length;
    for (const id of ["rule:criterion", "rule:decision-composition"]) {
      expect(JSON.stringify(query({ view: "entry", id })).length, id).toBeLessThan(fullSize / 2);
    }
  });

  it("every content section and unit is reachable once; navigation cannot hide a new rule", () => {
    const ids = kit.navigation.map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const key of Object.keys(kit).filter(k => !["contentHash", "navigation", "audit"].includes(k))) expect(ids).toContain(`section:${key}`);
    for (const rule of kit.rules) expect(ids).toContain(`rule:${rule.id}`);
    for (const rule of kit.rules) {
      for (const id of rule.ref?.match(/artifact:[A-Za-z0-9.-]+/g) ?? []) expect(ids, rule.id).toContain(id);
    }
    for (const example of kit.examples) expect(ids).toContain(`example:${example.id}`);
    for (const artifact of kit.referenceArtifacts) expect(ids).toContain(`artifact:${artifact.name}`);
    for (const entry of kit.navigation) {
      expect(kitEntryContent(kit, entry.id), entry.id).toBeDefined();
      for (const id of entry.requires) expect(ids, entry.id).toContain(id);
      const focused = query({ view: "entry", id: entry.id });
      if (entry.members) expect(focused.entries[0].content.memberIds).toEqual(entry.members);
      else expect(focused.entries[0].content).toEqual(kitEntryContent(kit, entry.id));
    }
    expect(buildKitIndex({ ...kit, rules: [...kit.rules, { id: "new-rule", category: "process", applicability: "All authoring", rule: "New rule" }] }).some(e => e.id === "rule:new-rule")).toBe(true);
  });

  // @kit verify-loop:kit-discovery
  it.each([
    ["LVEF", "rule:text-answers"],
    ["milliseconds", "rule:text-answers"],
    ["at most", "rule:text-answers"],
    ["--serve", "rule:native-apply-session"],
    ["reusable JVM", "rule:native-apply-session"],
    ["createNativeWorkerPool", "rule:native-apply-session"],
    ["parallel native cases", "rule:produce-results"],
    ["NDJSON", "rule:native-apply-session"],
    ["uncertainty check", "rule:selected-answer-aggregate"],
    ["computed guard", "rule:selected-answer-aggregate"],
    ["dropdown with a none answer", "rule:named-answer-options"],
    ["internal helper", "rule:chaining-necessity"],
    ["shared continuation", "rule:chaining-necessity"],
    ["multiple results", "rule:cel-cases"],
    ["vertical AND", "rule:decision-composition"],
    ["MV CEL", "rule:mv-case-authoring"],
    ["off path data", "rule:mv-case-authoring"],
    ["edit question", "rule:mv-wording-patches"],
    ["Question Edit", "rule:mv-wording-patches"],
    ["Answer CRUD", "rule:mv-wording-patches"],
    ["KE Updates", "rule:mv-wording-patches"],
    ["Knowledge Engineer", "rule:mv-wording-patches"],
    ["crl.knowledgeEngineering.show", "rule:mv-wording-patches"],
    ["preview_presentation_edit", "rule:shared-wording-editing"],
    ["KE handoff", "rule:mv-wording-patches"],
    ["coded answers", "rule:named-answer-options"],
    ["age today", "rule:patient-age-projection"],
    ["Scalar", "rule:concept-form"],
    ["sem-or", "rule:decision-composition"],
    ["question wording", "rule:concept-presentation"],
    ["multi-select", "rule:concept-presentation"],
    ["select all that apply", "rule:concept-presentation"],
    ["checkbox", "rule:concept-presentation"],
    ["choice group", "rule:concept-presentation"],
    ["PA without configuration", "rule:pa-disposition-set"],
    ["unknown", "rule:branch-guards"],
    ["pause", "rule:branch-guards"],
    ["missing answer", "rule:branch-guards"],
    ["explicit false", "rule:branch-guards"],
    ["completeness", "rule:concept-form"],
    ["narrative completeness", "rule:review-flags"],
    ["KE flags", "rule:review-flags"],
    ["MV change report", "rule:review-flags"],
    ["Before After", "rule:review-flags"],
  ])("%s discovers %s, not an isolated warning or old template", (text, id) => {
    const result = query({ view: "search", query: text });
    expect(result.results[0]).toMatchObject({ id, status: "current" });
    expect(result.complete).toBe(false);
    expect(result).not.toHaveProperty("contentHash");
    expect(result.results.length).toBeLessThanOrEqual(8);
    expect(result.results.every((e: any) => e.summary.length <= 240)).toBe(true);
  });

  it("no hits is explicit and counterexamples identify themselves", () => {
    expect(query({ view: "search", query: "zzzznotakitword" })).toMatchObject({ total: 0, results: [], truncated: false });
    const result = query({ view: "entry", id: "example:vacuity-trap" });
    expect(result.entries[0]).toMatchObject({ status: "counterexample", content: { valid: false } });
  });

  it("discovery exposes applicability before an agent selects guidance", () => {
    const overview = query();
    expect(overview.index.find((e: any) => e.id === "rule:pa-disposition-set").applicability)
      .toContain("before project configuration exists");
    const result = query({ view: "search", query: "authorization determination" });
    expect(result.results[0].applicability).toContain("authorization or coverage determinations");
    expect(overview.index.find((e: any) => e.id === "example:criterion-reuse").applicability)
      .toContain("authorization or coverage determinations");
  });

  it("one canonical entry can appear under several authoring topics", () => {
    const entry = kit.navigation.find(e => e.id === "rule:named-answer-options")!;
    expect(entry.topics).toEqual(["answers", "terminology"]);
    expect(kit.navigation.filter(e => e.id === entry.id)).toHaveLength(1);
    expect(kit.navigation.find(e => e.id === "artifact:named-answer-reference.crl")!.topics)
      .toEqual(entry.topics);
  });

  it("a mechanical counterexample is discoverable by its diagnostic identifier", () => {
    const example = kit.examples.find(e => e.expectRule)!;
    expect(query({ view: "search", query: example.expectRule }).results.some((e: any) => e.id === `example:${example.id}`)).toBe(true);
  });

  it.each(["rules", "examples", "referenceArtifacts"])("%s collection lists members without duplicating their content", section => {
    const result = query({ view: "entry", id: `section:${section}` });
    expect(result.entries).toHaveLength(1);
    const members = result.entries[0].content.memberIds;
    expect(members.length).toBe((kit as any)[section].length);
    expect(JSON.stringify(result).length).toBeLessThan(JSON.stringify(query({ view: "full" })).length / 2);
    for (const id of members) expect(query({ view: "entry", id }).entries[0].id).toBe(id);
  });

  it("a removed navigation owner fails visibly instead of silently dropping its aliases", () => {
    expect(() => buildKitIndex({ ...kit, rules: kit.rules.filter(r => r.id !== "guards") }))
      .toThrow('missing rule "guards"');
  });

  it("named-answer entry contains selected-answer semantics and the complete import/CEL/config closure", () => {
    const result = query({ view: "entry", id: "rule:named-answer-options" });
    const byId = new Map(result.entries.map((e: any) => [e.id, e.content]));
    for (const id of ["rule:publication-selection", "rule:concept-form", "rule:terminology-forms", "rule:concept-presentation",
      "artifact:named-answer-reference.crl", "artifact:named-answer-reference.cel", "artifact:named-answer-terms.crl"]) expect(byId.has(id), id).toBe(true);
    const artifact: any = byId.get("artifact:named-answer-reference.crl");
    expect(artifact.requires.crl).toMatchObject({ canonicalBase: "https://example.org/answers", date: "2026-01-01T00:00:00.000Z" });
    expect(artifact.source).toBe(kit.referenceArtifacts.find(a => a.name === "named-answer-reference.crl")!.source);
  });

  // @kit selected-answer-aggregate:worked-example-discovery
  it("terminal uncertainty guidance retrieves the complete executable pair and its configuration", () => {
    const result = query({ view: "entry", id: "rule:selected-answer-aggregate" });
    for (const name of ["uncertainty-reference.crl", "uncertainty-reference.cel"]) {
      const artifact = result.entries.find((e: any) => e.id === `artifact:${name}`)?.content;
      expect(artifact).toEqual(kit.referenceArtifacts.find(a => a.name === name));
      expect(artifact.requires.crl.dispositions).toMatchObject({ version: 1, mode: "embedded" });
    }
  });

  it("determination guidance applies before configuration exists and carries all completion checks", () => {
    const result = query({ view: "entry", id: "rule:pa-disposition-set" });
    expect(result.entries[0].content.applicability).toContain("before project configuration exists");
    for (const id of ["rule:configure-dispositions", "rule:disposition-mode", "rule:dispositions", "section:dispositionModel"]) expect(result.entries.some((e: any) => e.id === id)).toBe(true);
    const config = result.entries.find((e: any) => e.id === "rule:configure-dispositions");
    expect(JSON.stringify(config.content)).toMatch(/empty-vocabulary/);
    for (const id of ["communicated-not-ordered", "configured-membership", "finality-by-mode", "mutual-exclusivity-spans-closure"]) expect(result.context.verifyLoop.methodologyRequirements.some((m: any) => m.id === id)).toBe(true);
  });

  it.each([
    ["artifact:named-answer-reference.crl", ["rule:named-answer-options", "rule:publication-selection"]],
    ["artifact:patient-age-both-rep-reference.crl", ["rule:patient-age-projection", "rule:publication-selection"]],
    ["artifact:source-delegated-decision-reference.crl", ["rule:chaining-necessity", "rule:configure-dispositions", "rule:pa-disposition-set"]],
    ["artifact:disposition-arbitration-reference.cel", ["rule:decision-composition", "rule:disposition-mode"]],
    ["example:quantity-answer", ["rule:cel-cases", "rule:cel-quantity"]],
    ["example:vacuity-trap", ["rule:decision-composition"]],
    ["example:criterion-reuse", ["rule:criterion", "rule:configure-dispositions", "rule:disposition-mode"]],
    ["example:menu-less-guard", ["rule:branch-guards", "rule:decision-composition"]],
    ["rule:branch-guards", ["rule:publication-selection", "rule:cel-cases"]],
    ["section:conceptLayerModel", ["rule:concept-form", "rule:value-type", "rule:publication-selection"]],
    ["section:dispositionModel", ["rule:configure-dispositions", "rule:pa-disposition-set"]],
  ])("direct %s retrieval includes its semantic prerequisites", (id, required) => {
    const result = query({ view: "entry", id });
    for (const dependency of required) expect(result.entries.some((e: any) => e.id === dependency), dependency).toBe(true);
  });

  it("every shipped artifact and excerpt has reviewed owning-rule links", () => {
    for (const e of kit.navigation.filter(e => /^(artifact|example):/.test(e.id)))
      expect(e.requires.some(id => id.startsWith("rule:")), e.id).toBe(true);
  });

  it("every excerpt using configured disposition names carries the configuration contract", () => {
    const examples = kit.examples.filter(e => /(?:certify|not-certify|pended)\./.test(e.snippet));
    expect(examples.length).toBeGreaterThan(0);
    for (const example of examples) {
      const result = query({ view: "entry", id: `example:${example.id}` });
      for (const id of ["rule:configure-dispositions", "rule:disposition-mode"])
        expect(result.entries.some((e: any) => e.id === id), example.id).toBe(true);
    }
  });

  it("every focused invariant anchor resolves in the delivered context, with force and proof definitions", () => {
    for (const rule of kit.rules) {
      const result = query({ view: "entry", id: `rule:${rule.id}` });
      expect(result.context.forceModel).toEqual(kit.forceModel);
      expect(result.context.verificationLegend).toEqual(kit.verificationLegend);
      expect(rule.clauses.length, rule.id).toBeGreaterThan(0);
      const entry = result.entries.find((e: any) => e.id === `rule:${rule.id}`);
      expect(entry, `missing focused entry for ${rule.id}`).toBeDefined();
      expect(entry.content.clauses).toEqual(rule.clauses);
      for (const clause of rule.clauses) {
        if (clause.force !== "invariant") continue;
        const [kind, name] = clause.test!.split(":");
        if (kind === "verifyLoop") expect(result.context.verifyLoop.methodologyRequirements.some((m: any) => m.id === name)).toBe(true);
        else expect(result.context.judgeLens.composition.some((c: any) => c.check === name)).toBe(true);
      }
    }
  });

  it.each([{ view: "bad" }, { view: null }, { stage: "local-decision-support" }, { useCase: "prior-auth" }, { view: "full", query: "x" }, { view: "search" }, { view: "entry" }, { id: "x" }, null, []])("rejects invalid or obsolete calls %j", input => {
    expect(() => query(input)).toThrow(/one kit|requires|Only/);
  });
  it("unknown IDs fail without falling back to unrelated guidance", () => {
    expect(() => query({ view: "entry", id: "rule:unknown" })).toThrow(/Unknown kit entry/);
  });

  it("content identity includes navigation but excludes audit metadata; only full is complete", () => {
    const { contentHash, audit, ...content } = kit;
    const hash = (x: unknown) => createHash("sha256").update(JSON.stringify(x)).digest("hex");
    expect(hash(content)).toBe(contentHash);
    expect(hash({ ...content, navigation: content.navigation.slice(1) })).not.toBe(contentHash);
    const full = query({ view: "full" });
    expect(full).toMatchObject({ contentHash, fullContentHash: contentHash, complete: true });
    expect(full.audit).toEqual(audit);
    expect(audit.auditedRevision).toMatch(/^[0-9a-f]{40}$/);
    expect(audit.contentMatchesAudit).toBe(audit.auditedContentHash === contentHash && audit.auditedSchemaVersion === kit.schemaVersion);
    // There is deliberately no runtime Git/current-repository audit assertion:
    // an implementation-only commit can change behavior without changing kit bytes.
    expect(audit).not.toHaveProperty("currentRevision");
    expect(audit).not.toHaveProperty("repositoryAudited");
  });
});

// @kit review-flags:reporting-discovery
it('an agent entering through KE Updates gets complete flag reporting instructions and examples',()=>{
 const entry:any=query({view:'entry',id:'rule:mv-wording-patches'});
 const report=entry.entries.find((e:any)=>e.id==='rule:review-flags');
 expect(report).toBeDefined();
 expect(report.content.rule).toContain('deliver a change report linked to their actual flagIds');
 expect(report.content.rule).toContain('notImplementedReason');
 expect(report.content.rule).toContain('```json');
 expect(report.content.rule).toContain('never mark human flags Fixed or Approved');
});

// REFACTOR:grounded: a new agent can retrieve the display contract without peer instructions.
// @kit uncertainty-guard-display:discovery
it('uncertainty guard discovery carries the optional marker, polarity and original shared example',()=>{
 const search:any=query({view:'search',query:'hide uncertainty guard'});
 expect(JSON.stringify(search)).toContain('rule:uncertainty-guard-display');
 const entry:any=query({view:'entry',id:'rule:uncertainty-guard-display'});
 const rule=entry.entries.find((e:any)=>e.id==='rule:uncertainty-guard-display');
 expect(rule.content.rule).toContain('uncertainty guard passes when');
 expect(rule.content.rule).toContain('passes when false');
 expect(rule.content.rule).toContain('passes when true');
 expect(rule.content.rule.toLowerCase()).toContain('optional');
 expect(entry.entries.some((e:any)=>e.id==='artifact:uncertainty-reference.crl')).toBe(true);
 const artifact=entry.entries.find((e:any)=>e.id==='artifact:uncertainty-reference.crl');
 expect(JSON.stringify(artifact.content)).toContain('uncertainty guard passes when');
});
