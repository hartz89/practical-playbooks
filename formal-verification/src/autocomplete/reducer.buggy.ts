import type { Event, State } from './types';

/**
 * The original reducer, kept so the checker has a real bug to find.
 * It trusts whichever response arrives last.
 */
export function buggyReducer(s: State, e: Event): State {
  switch (e.type) {
    case 'type': {
      if (e.text === s.input) return s;
      const inFlight = s.inFlight.includes(e.text) ? s.inFlight : [...s.inFlight, e.text];
      return { ...s, input: e.text, inFlight };
    }
    case 'respond': {
      if (!s.inFlight.includes(e.query)) return s;
      const inFlight = s.inFlight.filter((q) => q !== e.query);
      return { ...s, inFlight, shown: e.query }; // bug: may be stale
    }
  }
}
