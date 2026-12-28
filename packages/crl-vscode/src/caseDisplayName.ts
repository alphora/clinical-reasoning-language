// A scenario/case name authored in CEL often carries the EXPECTED disposition as a suffix, e.g.
// `Contraindication present (absence-of-contraindications criterion fails) -> Unmet`. The `-> <outcome>` is
// redundant with the computed result the panes already show (the questionnaire's `Outcome:` line, the worklist's
// `→ produced` badge), so strip it for DISPLAY only — NEVER from the identity name (caseIdByName lookups key on the
// raw name). Shared by the questionnaire header + the worklist row so the two can't drift.
//
// Conservative match: an arrow (`->` or `→`) FLANKED BY WHITESPACE, then the trailing text to end — so a mid-token
// `a->b` is left alone and only the authored trailing annotation is removed. A name with no such suffix is unchanged.
export function caseDisplayName(name: string): string {
  return name.replace(/\s+(?:->|→)\s+.*$/, "").trimEnd();
}

/** Match Case Reviewer. Only expose a case ID when two cases have the same display title. */
export function casePickerNames(cases: readonly { id: string; title: string }[]) {
  const titles = new Map(cases.map(row => [row.id, row.title]));
  const seen = new Set<string>(), repeated = new Set<string>();
  for (const title of titles.values()) {
    if (seen.has(title)) repeated.add(title);
    seen.add(title);
  }
  return (id: string, fallback = id) => {
    const label = titles.get(id) ?? fallback;
    return { label, qualifier: repeated.has(label) ? id : undefined };
  };
}

/** Route IDs and node paths are addresses. Keep the original entry as the selection payload. */
export function caseRouteChoices<T extends { caseId: string; route: { activity?: string; displayActivity?: string; terminalKind: string; terminalId: string } }>(
  entries: readonly T[], nameOf: (id: string) => string | undefined, current?: { caseId?: string; routeId?: string },
) {
  const counts = new Map<string, number>(), positions = new Map<string, number>();
  for (const {caseId} of entries) counts.set(caseId, (counts.get(caseId) ?? 0) + 1);
  const names = casePickerNames(Array.from(counts.keys(), id => ({ id, title: caseDisplayName(nameOf(id) ?? id) || id })));
  return entries.map(entry => {
    const { caseId, route } = entry;
    const { label, qualifier } = names(caseId);
    const position = (positions.get(caseId) ?? 0) + 1;
    positions.set(caseId, position);
    const selected = caseId === current?.caseId && route.terminalId === current.routeId;
    const description = [qualifier, route.displayActivity ?? route.activity ?? route.terminalKind, counts.get(caseId)! > 1 && `Route ${position}`,
      selected && "Current"].filter(Boolean).join(" · ");
    return { entry, label, description };
  });
}
