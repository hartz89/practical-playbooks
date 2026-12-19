// Two-sided 95% t quantiles for 1..30 degrees of freedom.
const T975 = [12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042];

export function t975(df: number): number {
  if (df < 1) return NaN;
  return df <= 30 ? T975[df - 1] : 1.96 + 2.4 / df; // close approximation above 30
}

/**
 * Compare two setups task by task. a[i] and b[i] are the share of task i's
 * trials accepted under each setup. Returns the mean difference (b - a) and
 * its 95% confidence interval.
 */
export function pairedDiff(a: number[], b: number[]) {
  if (a.length !== b.length || a.length < 2) throw new Error('need at least two paired tasks');
  const d = b.map((x, i) => x - a[i]);
  const n = d.length;
  const mean = d.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(d.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1));
  const half = (t975(n - 1) * sd) / Math.sqrt(n);
  return { mean, low: mean - half, high: mean + half, n };
}

export function verdict(ci: { low: number; high: number }): 'better' | 'worse' | 'no clear difference' {
  if (ci.low > 0) return 'better';
  if (ci.high < 0) return 'worse';
  return 'no clear difference';
}

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

/** Unbiased estimate of pass@k from c successes in n trials: at least one of k succeeds. */
export const passAtK = (n: number, c: number, k: number) => 1 - choose(n - c, k) / choose(n, k);

/** Unbiased estimate of pass^k from c successes in n trials: all k succeed. */
export const passHatK = (n: number, c: number, k: number) => choose(c, k) / choose(n, k);
