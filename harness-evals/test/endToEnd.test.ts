import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildSampleRepo } from '../src/sampleRepo';
import { harvestTasks } from '../src/harvest';
import { runEval } from '../src/run';
import { FakeAgent } from '../src/fakeAgent';
import { report, readResults } from '../src/report';

describe('the whole pipeline with a stand-in agent', () => {
  it('grades real code: solved trials pass, unsolved ones fail', () => {
    const work = mkdtempSync(join(tmpdir(), 'e2e-'));
    const repo = join(work, 'repo');
    const commits = buildSampleRepo(repo);
    const tasksDir = join(work, 'tasks');
    harvestTasks({ repo, commits: commits.slice(0, 3), outDir: tasksDir });
    const resultsFile = join(work, 'results.jsonl');

    // A never solves, B always solves: grading alone must separate them.
    const agent = new FakeAgent({ repo, solveRate: { A: 0, B: 1 }, turns: { A: 10, B: 10 } });
    const results = runEval(
      { repo, tasksDir, trials: 2, testCommand: 'node --test', setups: { A: { remove: ['CLAUDE.md'] }, B: {} }, resultsFile },
      agent,
      { seed: 1 },
    );

    expect(results).toHaveLength(3 * 2 * 2);
    expect(results.filter((r) => r.setup === 'A').every((r) => !r.accepted)).toBe(true);
    expect(results.filter((r) => r.setup === 'B').every((r) => r.accepted)).toBe(true);
    expect(report(readResults(resultsFile), 'A', 'B')).toContain('**Verdict: better.**');
  });
});
