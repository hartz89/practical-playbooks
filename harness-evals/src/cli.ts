import { readFileSync, writeFileSync, mkdtempSync, existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { harvestTasks } from './harvest';
import { runEval } from './run';
import { report, readResults } from './report';
import { ClaudeCodeAgent } from './agent';
import { FakeAgent } from './fakeAgent';
import { buildSampleRepo } from './sampleRepo';
import type { EvalConfig } from './types';

const [cmd, ...rest] = process.argv.slice(2);
const flag = (name: string, fallback?: string) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : fallback;
};

if (cmd === 'harvest') {
  const tasks = harvestTasks({ repo: flag('repo')!, commits: flag('commits')!.split(','), outDir: flag('out', 'tasks')! });
  console.log(`Harvested ${tasks.length} task(s) into ${flag('out', 'tasks')}.`);
} else if (cmd === 'run') {
  const config: EvalConfig = JSON.parse(readFileSync(flag('config', 'eval.config.json')!, 'utf8'));
  const agent = new ClaudeCodeAgent({ model: config.model, maxTurns: config.maxTurns, maxBudgetUsd: config.maxBudgetUsd });
  runEval(config, agent, { log: (r) => console.log(`${r.taskId} ${r.setup} #${r.trial}: ${r.accepted ? 'accepted' : 'not accepted'}${r.error ? ` (${r.error.slice(0, 80)})` : ''}`) });
  console.log(`Results appended to ${config.resultsFile}.`);
} else if (cmd === 'report') {
  console.log(report(readResults(flag('results', 'results.jsonl')!), flag('baseline', 'A')!, flag('variant', 'B')!));
} else if (cmd === 'demo') {
  // End-to-end demo with no API key: a sample repo, real harvesting, real
  // snapshots and real grading, with a stand-in agent.
  const work = mkdtempSync(join(tmpdir(), 'harness-evals-demo-'));
  const repo = join(work, 'sample-utils');
  const commits = buildSampleRepo(repo);
  const tasksDir = join(work, 'tasks');
  harvestTasks({ repo, commits, outDir: tasksDir });
  const config: EvalConfig = {
    repo, tasksDir, trials: Number(flag('trials', '10')), testCommand: 'node --test',
    setups: { A: { remove: ['CLAUDE.md'] }, B: {} }, resultsFile: join(work, 'results.jsonl'),
  };
  const agent = new FakeAgent({ repo, solveRate: { A: 0.5, B: 0.7 }, turns: { A: 12, B: 15 }, seed: Number(flag('seed', '7')) });
  runEval(config, agent, { seed: 3 });
  console.log(report(readResults(config.resultsFile), 'A', 'B'));
  console.log(`\nSimulated agent: setup A solves 50% of trials, setup B 70%. Work files: ${work}`);
  if (flag('keep') !== 'true') rmSync(work, { recursive: true, force: true });
} else {
  console.log('Usage: harvest --repo <path> --commits <sha,sha> [--out tasks] | run [--config eval.config.json] | report [--results results.jsonl] [--baseline A] [--variant B] | demo [--trials 10]');
  process.exitCode = cmd ? 1 : 0;
}
