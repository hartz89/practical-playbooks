import { violations } from './invariants';
import type { Event, Reducer, State } from './types';
import { initial } from './types';
import { modelCheck } from '../checker/modelCheck';

/** Abstraction: three queries are enough to expose every ordering bug here. */
export const QUERIES = ['c', 'ca', 'cat'] as const;

/** Everything that could happen next: the user types, or any pending response lands. */
export function possibleEvents(s: State): Event[] {
  return [
    ...QUERIES.map((text): Event => ({ type: 'type', text })),
    ...s.inFlight.map((query): Event => ({ type: 'respond', query })),
  ];
}

export const stateKey = (s: State) =>
  JSON.stringify([s.input, [...s.inFlight].sort(), s.shown]);

/** Model-check a reducer directly: it's pure, so it can be its own model. */
export function checkReducer(reducer: Reducer) {
  return modelCheck({
    initial,
    next: possibleEvents,
    step: reducer,
    check: violations,
    key: stateKey,
  });
}
