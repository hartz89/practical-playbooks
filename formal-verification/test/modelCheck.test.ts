import { checkReducer } from '../src/autocomplete/model';
import { reducer } from '../src/autocomplete/reducer';
import { buggyReducer } from '../src/autocomplete/reducer.buggy';

describe('model checking the reducer (every reachable state)', () => {
  it('finds the shortest counterexample in the original code', () => {
    const result = checkReducer(buggyReducer);
    expect(result.ok).toBe(false);
    if (result.ok) return;

    // The checker hands back the exact race, step by step.
    expect(result.violated).toEqual(['settledResultsMatchInput']);
    expect(result.trace).toEqual([
      { type: 'type', text: 'c' },
      { type: 'type', text: 'ca' },
      { type: 'respond', query: 'ca' },
      { type: 'respond', query: 'c' },
    ]);
    expect(result.state).toMatchObject({ input: 'ca', shown: 'c', inFlight: [] });
  });

  it('proves the fixed code holds every invariant in every reachable state', () => {
    const result = checkReducer(reducer);
    expect(result).toMatchObject({ ok: true });
    console.info(`fixed reducer: ${result.statesExplored} states explored, no violations`);
  });
});
