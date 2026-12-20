import { execSync } from 'node:child_process';
import type { Agent, AgentRun } from './agent';
import type { Task } from './types';

/** Small seeded random generator, so demo runs are reproducible. */
export function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * DEMO ONLY. Stands in for a real agent so the pipeline can run without an
 * API key. With the given probability per setup it applies the real fix
 * (which a real agent must never be able to see), otherwise it changes nothing.
 * Grading then runs for real against the hidden tests.
 */
export class FakeAgent implements Agent {
  private random: () => number;
  constructor(private opts: { repo: string; solveRate: Record<string, number>; turns: Record<string, number>; seed?: number }) {
    this.random = rng(opts.seed ?? 1);
  }

  run({ dir, task, setup }: { dir: string; task: Task; setup: string }): AgentRun {
    const turns = Math.max(1, Math.round(this.opts.turns[setup] * (0.6 + this.random() * 0.8)));
    if (this.random() < (this.opts.solveRate[setup] ?? 0)) {
      const excludes = task.hiddenTests.map((f) => `':(exclude)${f}'`).join(' ');
      execSync(`git -C "${this.opts.repo}" diff ${task.parentSha} ${task.sha} -- . ${excludes} | git apply`, { cwd: dir, stdio: 'pipe' });
    }
    return { costUsd: turns * 0.09, turns };
  }
}
