import type { State } from './types';

/**
 * The single source of truth for "correct". Unit tests, property tests,
 * the model checker and the XState path tests all import these.
 * Each rule is phrased in terms a user could observe.
 *
 * Changes to this file require CODEOWNERS approval.
 */
export const invariants = {
  /** When nothing is loading, the results on screen match what's typed. */
  settledResultsMatchInput: (s: State) =>
    !(s.input !== '' && s.inFlight.length === 0) || s.shown === s.input,

  /** We never have two identical requests in flight. */
  noDuplicateRequests: (s: State) => new Set(s.inFlight).size === s.inFlight.length,
} satisfies Record<string, (s: State) => boolean>;

export type InvariantName = keyof typeof invariants;

/** Names of every invariant the state breaks (empty when all hold). */
export function violations(s: State): InvariantName[] {
  return (Object.keys(invariants) as InvariantName[]).filter((name) => !invariants[name](s));
}
