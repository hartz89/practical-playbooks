import { getShortestPaths } from '@xstate/graph';
import { autocompleteMachine } from '../src/autocomplete/machine';
import { violations } from '../src/autocomplete/invariants';
import type { Event } from '../src/autocomplete/types';

const QUERIES = ['c', 'ca', 'cat'];

/**
 * @xstate/graph walks the machine and returns the shortest path to every
 * distinct (state, context) pair reachable with these events. Each path
 * is also a ready-made test case you could drive through the real UI.
 */
it('every reachable machine state satisfies every invariant', () => {
  const paths = getShortestPaths(autocompleteMachine, {
    events: (snapshot) =>
      [
        ...QUERIES.map((text) => ({ type: 'type', text })),
        ...snapshot.context.inFlight.map((query) => ({ type: 'respond', query })),
      ] as Event[],
    serializeState: (snapshot) =>
      JSON.stringify([
        snapshot.context.input,
        [...snapshot.context.inFlight].sort(),
        snapshot.context.shown,
      ]),
  });

  expect(paths.length).toBeGreaterThan(10);
  for (const path of paths) {
    expect(violations(path.state.context), JSON.stringify(path.steps.map((s) => s.event))).toEqual([]);
  }
});
