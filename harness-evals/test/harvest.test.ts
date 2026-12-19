import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { commitEnv } from '../src/git';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildSampleRepo } from '../src/sampleRepo';
import { harvestTasks } from '../src/harvest';

describe('harvesting tasks from history', () => {
  it('turns each fix with a test into a task with a hidden grader', () => {
    const work = mkdtempSync(join(tmpdir(), 'harvest-'));
    const repo = join(work, 'repo');
    const commits = buildSampleRepo(repo);
    const tasks = harvestTasks({ repo, commits, outDir: join(work, 'tasks') });

    expect(tasks).toHaveLength(8);
    const sum = tasks[0];
    expect(sum.prompt).toMatch(/^sum\(\) skips the first element/);
    expect(sum.hiddenTests).toEqual(['test/sum.test.js']);
    expect(readFileSync(join(work, 'tasks', sum.id, 'hidden-tests/test/sum.test.js'), 'utf8')).toContain('sums every element');
  });

  it('skips commits that touched no tests', () => {
    const work = mkdtempSync(join(tmpdir(), 'harvest-'));
    const repo = join(work, 'repo');
    buildSampleRepo(repo);
    writeFileSync(join(repo, 'README.md'), '# sample-utils\n');
    execSync('git add -A && git commit -q -m "Add a README"', { cwd: repo, env: { ...process.env, ...commitEnv } });
    expect(harvestTasks({ repo, commits: ['HEAD'], outDir: join(work, 'tasks') })).toEqual([]);
  });
});
