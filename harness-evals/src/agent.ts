import { spawnSync } from 'node:child_process';

import type { Task } from './types';

export type AgentRun = { costUsd: number; turns: number; sessionId?: string; error?: string };

export interface Agent {
  run(opts: { dir: string; task: Task; setup: string }): AgentRun;
}

/**
 * Runs Claude Code non-interactively in the trial directory. Run this only
 * inside a sandbox: without --bare, `claude -p` loads the project's hooks and
 * MCP servers without asking.
 */
export class ClaudeCodeAgent implements Agent {
  constructor(private opts: { model?: string; maxTurns?: number; maxBudgetUsd?: number; allowedTools?: string } = {}) {}

  run({ dir, task }: { dir: string; task: Task }): AgentRun {
    const args = ['-p', task.prompt, '--output-format', 'json', '--allowedTools', this.opts.allowedTools ?? 'Read,Edit,Bash'];
    if (this.opts.model) args.push('--model', this.opts.model);
    if (this.opts.maxTurns) args.push('--max-turns', String(this.opts.maxTurns));
    if (this.opts.maxBudgetUsd) args.push('--max-budget-usd', String(this.opts.maxBudgetUsd));
    const out = spawnSync('claude', args, { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    if (out.error) return { costUsd: 0, turns: 0, error: String(out.error) };
    try {
      const json = JSON.parse(out.stdout);
      return {
        costUsd: Number(json.total_cost_usd ?? 0),
        turns: Number(json.num_turns ?? 0),
        sessionId: json.session_id,
        error: json.is_error ? String(json.result ?? 'error') : undefined,
      };
    } catch {
      return { costUsd: 0, turns: 0, error: (out.stderr || out.stdout || 'unparseable output').slice(0, 500) };
    }
  }
}
