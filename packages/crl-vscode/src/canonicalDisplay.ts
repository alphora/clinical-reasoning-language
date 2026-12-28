// REFACTOR:grounded. Only typed canonical actions get this display. The full
// identity stays in the model for matching, verdicts and case selection.
import { displayDetermination, type ScenarioViewModel } from '@smile-digital-health/crl';

export interface CanonicalDisplay { label: string; title: string }

export function canonicalDisplay(target: string): CanonicalDisplay {
  const url = target.split(/[|?#]/, 1)[0].replace(/\/+$/, '');
  const id = url.slice(url.lastIndexOf('/') + 1);
  return { label: '↗ ' + id, title: 'Continues in another artifact.' };
}

// Only the generated leaf portion of a flag signature carries this marker.
// Preserve its guard path and leave the stored signature and key untouched.
export function displayFlagOccurrence(text: string, library?: string): string {
  if (!library) return text;
  const marker = '→' + library + ':canonical:';
  const at = text.lastIndexOf(marker);
  if (at < 0) return text;
  return text.slice(0, at) + ' ' + canonicalDisplay(text.slice(at + marker.length)).label;
}

// A saved case has one verdict row, even when it produced several outcomes.
export function savedCanonicalDisplay(scenario: ScenarioViewModel): CanonicalDisplay | undefined {
  if (scenario.status === 'error') return;
  const targets = new Set(scenario.produced.filter(p => p.actionKind === 'use-canonical-decision')
    .map(p => p.recommendation));
  const labels = [...new Set(scenario.produced.map(p => p.recommendation))];
  const handoffs = labels.filter(label => targets.has(label));
  if (handoffs.length) return {
    label: labels.map(value => targets.has(value) ? canonicalDisplay(value).label : displayDetermination(value)).join(', '),
    title: canonicalDisplay(handoffs[0]).title,
  };
}
