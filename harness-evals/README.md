# Evals for your repo harness

**Read the explainer:** [Evals for your repo harness](https://claude.ai/artifact/JbDSA5KCGCurBjL59zc5nk) (made with Claude). It covers why your CLAUDE.md, skills and hooks need evals, how an eval runs, and a seven-step playbook.

**Questions or feedback:** [GitHub Discussions](https://github.com/hartz89/practical-playbooks/discussions)

This directory is a small, working eval harness for the agent setup in a repository. It turns merged PRs into tasks, runs each trial in a history-free snapshot, grades the agent's first attempt with the PR's own tests, and compares two setups task by task with a confidence interval.

## Try it without an API key

```bash
cd harness-evals
npm install
npm run demo                 # sample repo, 8 tasks, 10 trials per setup
npm run demo -- --trials 40  # watch the interval narrow
```

The demo builds a sample repository with eight real bugs, each fixed in its own commit with a test. It harvests those commits into tasks, runs every trial in a fresh snapshot, and grades with the hidden tests for real. Only the agent is simulated: a stand-in that applies the real fix 50% of the time in setup A and 70% in setup B. With 10 trials per task, the interval usually still includes zero, which is the noise lesson from the explainer.

## Run it on your repository

1. **Harvest tasks** from the merge or squash commits of PRs that added or changed tests:
   ```bash
   npx tsx src/cli.ts harvest --repo ../my-repo --commits <sha>,<sha>,<sha> --out tasks
   ```
   Each task gets the commit message as its prompt. Replace `tasks/<id>/prompt.md` with the original issue or PR description where that's better. The changed test files go into `tasks/<id>/hidden-tests/`.
2. **Describe the setups** in a config. See [`examples/eval.config.json`](examples/eval.config.json) for with and without CLAUDE.md, and [`examples/revision.config.json`](examples/revision.config.json) for current versus rewritten.
3. **Run the eval** inside a sandbox, with Claude Code installed and `ANTHROPIC_API_KEY` set:
   ```bash
   npx tsx src/cli.ts run --config eval.config.json
   ```
4. **Read the report**, then read some transcripts. Each result line keeps the Claude Code session id.
   ```bash
   npx tsx src/cli.ts report --results results.jsonl --baseline A --variant B
   ```

> **Run trials in a sandbox.** `claude -p` loads a project's hooks and MCP servers without asking, and the agent gets `Read,Edit,Bash`. Use a container or VM with an empty home directory, limit network access to the model API, and set a budget with `maxBudgetUsd`.

## How the repo maps to the playbook

| Playbook step | Where it lives | What it shows |
| --- | --- | --- |
| 2. Build tasks from your own history | [`src/harvest.ts`](src/harvest.ts) | Merged changes become tasks: the parent commit to start from, a prompt, and the change's tests as a hidden grader. Commits without tests are skipped. |
| 3. Grade the outcome, not the path | [`src/grade.ts`](src/grade.ts) | Hidden tests are copied in only after the run. The tests and any extra checks, such as lint or convention checks, must all pass. |
| 4. Run every trial in a clean sandbox | [`src/snapshot.ts`](src/snapshot.ts), [`src/agent.ts`](src/agent.ts) | Each trial starts from `git archive` of the parent commit with a fresh one-commit history, so the real fix can't be found. Setups remove or replace harness files. |
| 5. Repeat trials and compare in pairs | [`src/run.ts`](src/run.ts), [`src/stats.ts`](src/stats.ts), [`src/report.ts`](src/report.ts) | Setups are interleaved in shuffled order so drift affects both equally. The report gives the paired difference with a 95% interval, pass^k, turns and cost. |
| 7. Make re-running automatic | [`examples/harness-eval.yml`](examples/harness-eval.yml) | A label-triggered workflow for PRs that change harness files, writing the report to the job summary. |

The tests in [`test/`](test) check the parts that are easy to get wrong: that snapshots contain no later history, that harvesting picks up the right tests, the statistics, and that grading separates solved from unsolved trials.

## License

MIT, see [LICENSE](../LICENSE).
