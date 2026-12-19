/** One eval task, harvested from a merged change. */
export type Task = {
  id: string;
  /** The commit that introduced the change. Never shown to the agent. */
  sha: string;
  /** The commit the agent starts from. */
  parentSha: string;
  /** The prompt the agent gets: the original issue or PR description. */
  prompt: string;
  /** Test files the change added or edited, kept hidden until grading. */
  hiddenTests: string[];
};

/** How one setup differs from the repository as committed. */
export type Setup = {
  /** Files to delete before the run, e.g. ["CLAUDE.md"] for a no-context baseline. */
  remove?: string[];
  /** Files to overwrite before the run: repo path -> path of the replacement. */
  replace?: Record<string, string>;
};

export type EvalConfig = {
  /** Path to a local clone of the repository under test. */
  repo: string;
  /** Where harvested tasks live. */
  tasksDir: string;
  setups: Record<string, Setup>;
  trials: number;
  model?: string;
  /** Command that runs the hidden tests inside a trial directory. */
  testCommand: string;
  /** Extra code graders, e.g. lint or convention checks. All must pass. */
  checks?: string[];
  maxTurns?: number;
  maxBudgetUsd?: number;
  /** Where to append one JSON line per trial. */
  resultsFile: string;
};

/** One line of results.jsonl. */
export type TrialResult = {
  taskId: string;
  setup: string;
  trial: number;
  accepted: boolean;
  costUsd: number;
  turns: number;
  /** Claude Code session id, for finding the transcript. */
  sessionId?: string;
  error?: string;
};
