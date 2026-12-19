import { readFileSync, writeFileSync, mkdtempSync, existsSync, rmSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { harvestTasks } from './harvest';
import { runEval } from './run';
import { report, readResults } from './report';
import { ClaudeCodeAgent } from './agent';
import { FakeAgent } from './fakeAgent';
import { buildSampleRepo } from './sampleRepo';
import type { EvalConfig } from './types';

/** Paths in a config are relative to the config file, not to where you run the command. */
function resolvePaths(c: EvalConfig, base: string): EvalConfig {
  const r = (p: string) => resolve(base, p);
  const setups = Object.fromEntries(Object.entries(c.setups).map(([name, s]) => [name, {
    ...s,
    replace: s.replace && Object.fromEntries(Object.entries(s.replace).map(([target, source]) => [target, r(source)])),
  }]));
  return { ...c, repo: r(c.repo), tasksDir: r(c.tasksDir), resultsFile: r(c.resultsFile), setups };
}

const [cmd, ...rest] = process.argv.slice(2);
const flag = (name: string, fallback?: string) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : fallback;
};

if (cmd === 'harvest') {
  const tasks = harvestTasks({ repo: flag('repo')!, commits: flag('commits')!.split(','), outDir: flag('out', 'tasks')! });
  console.log(`Harvested ${tasks.length} task(s) into ${flag('out', 'tasks')}.`);
} else if (cmd === 'run') {
  const configPath = resolve(flag('config', 'eval.config.json')!);
  const config = resolvePaths(JSON.parse(readFileSync(configPath, 'utf8')), dirname(configPath));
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
  console.log('\nSimulated agent: setup A solves 50% of trials, setup B 70%.');
  if (rest.includes('--keep')) console.log(`Work files kept in ${work}`);
  else rmSync(work, { recursive: true, force: true });
} else {
  console.log('Usage: harvest --repo <path> --commits <sha,sha> [--out tasks] | run [--config eval.config.json] | report [--results results.jsonl] [--baseline A] [--variant B] | demo [--trials 10]');
  process.exitCode = cmd ? 1 : 0;
}
