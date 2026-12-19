import { execSync } from 'node:child_process';
import { mkdirSync, rmSync, existsSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { commitEnv } from './git';
import type { Setup } from './types';

/**
 * Create a trial directory holding the repository exactly as it was at `sha`,
 * with a brand-new git history of one commit. Unlike a clone or a worktree,
 * nothing after `sha` exists here: no later commits, no other branches, no
 * remote to fetch from. The agent can't find the real fix.
 */
export function createSnapshot(repo: string, sha: string, dir: string): void {
  mkdirSync(dir, { recursive: true });
  execSync(`git -C "${repo}" archive "${sha}" | tar -x -C "${dir}"`, { stdio: 'pipe' });
  execSync('git init -q && git add -A && git commit -q --allow-empty -m "Snapshot"', {
    cwd: dir,
    stdio: 'pipe',
    env: { ...process.env, ...commitEnv },
  });
}

/** Apply one setup: delete or replace the harness files under test. */
export function applySetup(dir: string, setup: Setup): void {
  for (const file of setup.remove ?? []) rmSync(join(dir, file), { force: true, recursive: true });
  for (const [target, source] of Object.entries(setup.replace ?? {})) {
    if (!existsSync(source)) throw new Error(`Replacement file not found: ${source}`);
    mkdirSync(dirname(join(dir, target)), { recursive: true });
    copyFileSync(source, join(dir, target));
  }
}
