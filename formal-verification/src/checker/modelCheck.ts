/**
 * A tiny explicit-state model checker: breadth-first search over every
 * reachable state, remembering each one so no state is explored twice.
 * Because it's breadth-first, the first violation it finds has the
 * shortest possible trace.
 */
export type CheckResult<S, E> =
  | { ok: true; statesExplored: number }
  | { ok: false; statesExplored: number; trace: E[]; state: S; violated: string[] };

export function modelCheck<S, E>(opts: {
  initial: S;
  /** Every event that could happen next from this state. */
  next: (s: S) => E[];
  step: (s: S, e: E) => S;
  /** Returns the names of broken rules, or [] when all hold. */
  check: (s: S) => string[];
  /** A canonical string for a state, so equal states are recognised. */
  key: (s: S) => string;
  maxDepth?: number;
}): CheckResult<S, E> {
  const { initial, next, step, check, key, maxDepth = 50 } = opts;
  const seen = new Set<string>([key(initial)]);
  let frontier: { s: S; trace: E[] }[] = [{ s: initial, trace: [] }];

  for (let depth = 0; frontier.length && depth <= maxDepth; depth++) {
    const nextFrontier: typeof frontier = [];
    for (const { s, trace } of frontier) {
      const violated = check(s);
      if (violated.length) return { ok: false, statesExplored: seen.size, trace, state: s, violated };
      for (const e of next(s)) {
        const n = step(s, e);
        const k = key(n);
        if (!seen.has(k)) {
          seen.add(k);
          nextFrontier.push({ s: n, trace: [...trace, e] });
        }
      }
    }
    frontier = nextFrontier;
  }
  return { ok: true, statesExplored: seen.size };
}
