import { readFileSync } from 'node:fs';
import { pairedDiff, passHatK, verdict } from './stats';
import type { TrialResult } from './types';

export function readResults(file: string): TrialResult[] {
  return readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

const pct = (x: number) => `${(x * 100).toFixed(0)}%`;
const pts = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(1)}`;

/** Build a Markdown report comparing `variant` against `baseline`. */
export function report(results: TrialResult[], baseline: string, variant: string, k = 3): string {
  const tasks = [...new Set(results.map((r) => r.taskId))].sort();
  const rows = tasks.map((t) => {
    const of = (s: string) => results.filter((r) => r.taskId === t && r.setup === s);
    const ra = of(baseline), rb = of(variant);
    const acc = (rs: TrialResult[]) => rs.filter((r) => r.accepted).length;
    return { t, a: acc(ra) / ra.length, b: acc(rb) / rb.length, na: ra.length, nb: rb.length, ca: acc(ra), cb: acc(rb) };
  }).filter((r) => r.na && r.nb);
  if (rows.length < 2) return 'Not enough tasks with results for both setups.';

  const ci = pairedDiff(rows.map((r) => r.a), rows.map((r) => r.b));
  const sum = (s: string, f: (r: TrialResult) => number) => {
    const rs = results.filter((r) => r.setup === s);
    return rs.reduce((x, r) => x + f(r), 0) / rs.length;
  };
  const hat = (side: 'a' | 'b') => rows.reduce((s, r) => s + passHatK(side === 'a' ? r.na : r.nb, side === 'a' ? r.ca : r.cb, Math.min(k, side === 'a' ? r.na : r.nb)), 0) / rows.length;
  const errors = results.filter((r) => r.error).length;

  return [
    `## ${variant} vs ${baseline}`,
    '',
    `**Verdict: ${verdict(ci)}.** Accepted on the first try: ${baseline} ${pct(sum(baseline, (r) => +r.accepted))}, ${variant} ${pct(sum(variant, (r) => +r.accepted))}. ` +
      `Difference ${pts(ci.mean)} points, 95% CI ${pts(ci.low)} to ${pts(ci.high)}, over ${ci.n} tasks.`,
    '',
    '| Setup | Accepted | pass^' + k + ' | Avg turns | Avg cost |',
    '| --- | --- | --- | --- | --- |',
    ...[baseline, variant].map((s, i) => `| ${s} | ${pct(sum(s, (r) => +r.accepted))} | ${pct(hat(i ? 'b' : 'a'))} | ${sum(s, (r) => r.turns).toFixed(1)} | $${sum(s, (r) => r.costUsd).toFixed(2)} |`),
    '',
    '<details><summary>Per task</summary>',
    '',
    `| Task | ${baseline} | ${variant} |`,
    '| --- | --- | --- |',
    ...rows.map((r) => `| ${r.t} | ${r.ca}/${r.na} | ${r.cb}/${r.nb} |`),
    '',
    '</details>',
    errors ? `\n${errors} trial(s) ended with an agent error and count as not accepted.` : '',
  ].join('\n');
}
