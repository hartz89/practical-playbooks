import { reducer } from '../src/autocomplete/reducer';
import { violations } from '../src/autocomplete/invariants';
import { initial, type Event } from '../src/autocomplete/types';

/**
 * The counterexample the model checker found, replayed against the real
 * code. Fast, runs on every save, and catches the bug again if the code
 * ever drifts from the model.
 */
it('regression: a slow response for "c" must not overwrite results for "ca"', () => {
  const trace: Event[] = [
    { type: 'type', text: 'c' },
    { type: 'type', text: 'ca' },
    { type: 'respond', query: 'ca' },
    { type: 'respond', query: 'c' },
  ];
  const final = trace.reduce(reducer, initial);
  expect(final.shown).toBe('ca');
  expect(violations(final)).toEqual([]);
});
