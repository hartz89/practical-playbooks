import { appendFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createSnapshot, applySetup } from './snapshot';
import { grade } from './grade';
import { rng } from './fakeAgent';
import type { Agent } from './agent';
import type { EvalConfig, Task, TrialResult } from './types';

/** Fisher–Yates shuffle, so every setup order is equally likely. */
function shuffle<T>(xs: T[], random: () => number): T[] {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function loadTasks(tasksDir: string): Task[] {
  return readdirSync(tasksDir)
    .filter((d) => existsSync(join(tasksDir, d, 'task.json')))
    .map((d) => JSON.parse(readFileSync(join(tasksDir, d, 'task.json'), 'utf8')) as Task);
}

/**
 * Run every task under every setup, `trials` times. Setups are interleaved
 * task by task in a shuffled order, so drift over time (API latency, load)
 * hits every setup equally instead of piling up on whichever ran last.
 */
export function runEval(config: EvalConfig, agent: Agent, opts: { seed?: number; log?: (r: TrialResult) => void } = {}): TrialResult[] {
  const tasks = loadTasks(config.tasksDir);
  const setups = Object.keys(config.setups);
  const random = rng(opts.seed ?? Date.now());
  const results: TrialResult[] = [];

  for (let trial = 1; trial <= config.trials; trial++) {
    for (const task of tasks) {
      const order = shuffle(setups, random);
      for (const setup of order) {
        const dir = mkdtempSync(join(tmpdir(), 'trial-'));
        let result: TrialResult;
        try {
          createSnapshot(config.repo, task.parentSha, dir);
          applySetup(dir, config.setups[setup]);
          const run = agent.run({ dir, task, setup });
          const g = run.error
            ? { accepted: false }
            : grade({ dir, taskDir: join(config.tasksDir, task.id), testCommand: config.testCommand, checks: config.checks });
          result = { taskId: task.id, setup, trial, accepted: g.accepted, costUsd: run.costUsd, turns: run.turns, sessionId: run.sessionId, error: run.error };
        } catch (e) {
          result = { taskId: task.id, setup, trial, accepted: false, costUsd: 0, turns: 0, error: String(e).slice(0, 500) };
        } finally {
          rmSync(dir, { recursive: true, force: true });
        }
        appendFileSync(config.resultsFile, JSON.stringify(result) + '\n');
        results.push(result);
        opts.log?.(result);
      }
    }
  }
  return results;
}
