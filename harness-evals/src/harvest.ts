import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { git } from './git';
import type { Task } from './types';

const DEFAULT_TEST_PATTERN = /(^|\/)(test|tests|__tests__)\/|\.(test|spec)\.[cm]?[jt]sx?$/;

/**
 * Turn merged changes into eval tasks. For each commit (use the merge or
 * squash commit of a PR), the agent starts from its parent, gets the commit
 * message or a PR description as the prompt, and the test files the change
 * touched become the hidden grader. Commits that touched no tests are skipped,
 * since there would be nothing to grade them with.
 */
export function harvestTasks(opts: {
  repo: string;
  commits: string[];
  outDir: string;
  /** Optional PR descriptions keyed by commit SHA, used instead of commit messages. */
  prompts?: Record<string, string>;
  testPattern?: RegExp;
}): Task[] {
  const pattern = opts.testPattern ?? DEFAULT_TEST_PATTERN;
  const tasks: Task[] = [];
  for (const ref of opts.commits) {
    const sha = git(opts.repo, ['rev-parse', ref]);
    const parentSha = git(opts.repo, ['rev-parse', `${sha}^`]);
    const changed = git(opts.repo, ['diff', '--name-only', '--diff-filter=AM', parentSha, sha])
      .split('\n')
      .filter((f) => f && pattern.test(f));
    if (!changed.length) continue;

    const id = sha.slice(0, 10);
    const dir = join(opts.outDir, id);
    for (const file of changed) {
      const target = join(dir, 'hidden-tests', file);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, git(opts.repo, ['show', `${sha}:${file}`]) + '\n');
    }
    const prompt = opts.prompts?.[sha] ?? git(opts.repo, ['log', '-1', '--format=%B', sha]);
    const task: Task = { id, sha, parentSha, prompt, hiddenTests: changed };
    writeFileSync(join(dir, 'prompt.md'), prompt + '\n');
    writeFileSync(join(dir, 'task.json'), JSON.stringify(task, null, 2) + '\n');
    tasks.push(task);
  }
  return tasks;
}
