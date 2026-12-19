import fc from 'fast-check';
import { reducer } from '../src/autocomplete/reducer';
import { buggyReducer } from '../src/autocomplete/reducer.buggy';
import { violations } from '../src/autocomplete/invariants';
import { initial, type Event, type Reducer, type State } from '../src/autocomplete/types';

const query = fc.constantFrom('c', 'ca', 'cat', 'cats');
const event: fc.Arbitrary<Event> = fc.oneof(
  query.map((text) => ({ type: 'type' as const, text })),
  query.map((q) => ({ type: 'respond' as const, query: q })),
);

/** Check every invariant after every single step, not just at the end. */
function holdsThroughout(r: Reducer, events: Event[]) {
  let s: State = initial;
  for (const e of events) {
    s = r(s, e);
    if (violations(s).length) return false;
  }
  return true;
}

describe('property-based tests (thousands of random event sequences)', () => {
  it('the fixed reducer keeps every invariant', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 30 }), (events) => holdsThroughout(reducer, events)),
      { numRuns: 5000 },
    );
  });

  it('the original reducer fails, and shrinking finds a tiny failing case', () => {
    const details = fc.check(
      fc.property(fc.array(event, { maxLength: 30 }), (events) => holdsThroughout(buggyReducer, events)),
      { numRuns: 5000, seed: 42 },
    );
    expect(details.failed).toBe(true);
    const [shrunk] = details.counterexample!;
    expect(shrunk.length).toBeLessThanOrEqual(4);
  });
});
