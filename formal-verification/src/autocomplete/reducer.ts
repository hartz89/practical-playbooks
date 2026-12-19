import type { Event, State } from './types';

/**
 * The fixed reducer. A response only updates the screen if it matches
 * what's currently in the box; stale responses are dropped.
 */
export function reducer(s: State, e: Event): State {
  switch (e.type) {
    case 'type': {
      if (e.text === s.input) return s;
      const inFlight = s.inFlight.includes(e.text) ? s.inFlight : [...s.inFlight, e.text];
      return { ...s, input: e.text, inFlight };
    }
    case 'respond': {
      if (!s.inFlight.includes(e.query)) return s;
      const inFlight = s.inFlight.filter((q) => q !== e.query);
      if (e.query !== s.input) return { ...s, inFlight }; // stale: ignore it
      return { ...s, inFlight, shown: e.query };
    }
  }
}
