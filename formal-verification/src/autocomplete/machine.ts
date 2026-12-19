import { assign, setup } from 'xstate';
import type { Event, State } from './types';
import { reducer } from './reducer';

/**
 * The same logic as an XState machine. In a real app you'd pick ONE of
 * reducer or machine as the source of truth; both live here so the
 * conformance test can show how to keep two in step.
 */
export const autocompleteMachine = setup({
  types: { context: {} as State, events: {} as Event },
}).createMachine({
  id: 'autocomplete',
  context: { input: '', inFlight: [], shown: null },
  on: {
    type: {
      actions: assign(({ context, event }) => {
        if (event.text === context.input) return {};
        const inFlight = context.inFlight.includes(event.text)
          ? context.inFlight
          : [...context.inFlight, event.text];
        return { input: event.text, inFlight };
      }),
    },
    respond: {
      guard: ({ context, event }) => context.inFlight.includes(event.query),
      actions: assign(({ context, event }) => {
        const inFlight = context.inFlight.filter((q) => q !== event.query);
        return event.query === context.input ? { inFlight, shown: event.query } : { inFlight };
      }),
    },
  },
});

// Re-exported so tests can compare the two implementations side by side.
export { reducer };
