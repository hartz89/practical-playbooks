/** Everything the search box's logic needs to know, and nothing about the DOM. */
export type State = {
  /** What's typed in the box right now. */
  input: string;
  /** Queries we've sent and are still waiting on. */
  inFlight: string[];
  /** The query whose results are on screen, or null for none. */
  shown: string | null;
};

/** Side effects come in as events, so the logic runs without a browser or network. */
export type Event =
  | { type: 'type'; text: string }
  | { type: 'respond'; query: string };

export type Reducer = (state: State, event: Event) => State;

export const initial: State = { input: '', inFlight: [], shown: null };
