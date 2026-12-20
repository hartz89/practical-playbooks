import { cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

/**
 * Grade the agent's first attempt. The hidden tests are copied in only now,
 * after the run, so the agent never saw them. Every command must exit 0.
 */
export function grade(opts: { dir: string; taskDir: string; testCommand: string; checks?: string[] }): { accepted: boolean; failed?: string } {
  const hidden = join(opts.taskDir, 'hidden-tests');
  if (existsSync(hidden)) cpSync(hidden, opts.dir, { recursive: true });
  for (const cmd of [opts.testCommand, ...(opts.checks ?? [])]) {
    const r = spawnSync('sh', ['-c', cmd], { cwd: opts.dir, encoding: 'utf8', timeout: 10 * 60_000 });
    if (r.status !== 0) return { accepted: false, failed: cmd };
  }
  return { accepted: true };
}
