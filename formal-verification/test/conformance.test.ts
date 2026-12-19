import fc from 'fast-check';
import { createActor } from 'xstate';
import { autocompleteMachine } from '../src/autocomplete/machine';
import { reducer } from '../src/autocomplete/reducer';
import { initial, type Event } from '../src/autocomplete/types';

const query = fc.constantFrom('c', 'ca', 'cat', 'cats');
const event: fc.Arbitrary<Event> = fc.oneof(
  query.map((text) => ({ type: 'type' as const, text })),
  query.map((q) => ({ type: 'respond' as const, query: q })),
);

/**
 * Drift guard: if two descriptions of the same logic exist (here a reducer
 * and an XState machine), CI proves they agree on every generated trace.
 * Any disagreement fails the build.
 */
it('the XState machine and the reducer agree on every event sequence', () => {
  fc.assert(
    fc.property(fc.array(event, { maxLength: 25 }), (events) => {
      const actor = createActor(autocompleteMachine).start();
      let s = initial;
      for (const e of events) {
        actor.send(e);
        s = reducer(s, e);
        expect(actor.getSnapshot().context).toEqual(s);
      }
      actor.stop();
    }),
    { numRuns: 2000 },
  );
});
