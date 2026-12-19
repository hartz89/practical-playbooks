# Formal verification for client engineers

**Read the interactive explainer:** [Formal verification for client engineers](https://claude.ai/artifact/DX5wT2EjWA83ksyFZV8b5g) (made with Claude). It covers what formal verification is, a live demo of a model checker finding a race condition, and a practical playbook.

**Questions or feedback:** [GitHub Discussions](https://github.com/hartz89/practical-playbooks/discussions)

This directory is the companion code. It takes one real client-side race condition, a search box that shows stale results, and runs it through every step of the playbook with working TypeScript.

```bash
cd formal-verification
npm install
npm run ci        # typecheck, tests, Quint model, mutation gate
npm run spec:bug  # watch Quint find the race in the original logic
```

## The bug

Each keystroke sends a search request. Responses can come back in any order. The original code shows whichever response arrives last, so a slow response for `c` can overwrite results for `ca`.

**The invariant:** when nothing is loading, the results on screen match what's typed in the box.

## How the repo maps to the playbook

| Playbook step | Where it lives | What it shows |
| --- | --- | --- |
| 2. Pull the logic out of the component | [`src/autocomplete/reducer.ts`](src/autocomplete/reducer.ts), [`types.ts`](src/autocomplete/types.ts) | A pure reducer. Fetch results and keystrokes arrive as events, so no browser or network is needed. The original logic is kept in [`reducer.buggy.ts`](src/autocomplete/reducer.buggy.ts) so there's a real bug to find. |
| 3. Write the invariants | [`src/autocomplete/invariants.ts`](src/autocomplete/invariants.ts) | One module, phrased in user-observable terms, imported by every test and checker. |
| 4. Property-test the real reducer | [`test/reducer.property.test.ts`](test/reducer.property.test.ts) | fast-check fires 5,000 random event sequences and checks every invariant after every step. Against the original code it fails and shrinks to a four-event case. |
| 5. Model-check the critical parts | [`src/checker/modelCheck.ts`](src/checker/modelCheck.ts), [`test/modelCheck.test.ts`](test/modelCheck.test.ts), [`spec/autocomplete.qnt`](spec/autocomplete.qnt) | A ~40-line breadth-first model checker that explores every reachable state of the actual reducer (61 states) and returns the shortest counterexample. The same logic is also written as a Quint spec. |
| 6. Counterexample → regression test | [`test/regression.test.ts`](test/regression.test.ts) | The checker's four-step trace, replayed against the real code. |
| 7. Make drift fail the build | [`test/conformance.test.ts`](test/conformance.test.ts), [CI workflow](../.github/workflows/formal-verification.yml), [CODEOWNERS](../.github/CODEOWNERS), [`stryker.config.json`](stryker.config.json) | A conformance check that the XState machine and the reducer agree on 2,000 random event sequences. Ownership rules on the spec files. A Stryker mutation gate at 80%. |
| XState paths | [`src/autocomplete/machine.ts`](src/autocomplete/machine.ts), [`test/machine.paths.test.ts`](test/machine.paths.test.ts) | `@xstate/graph` generates the shortest path to every reachable machine state. Each path could also drive a UI test. |

## Things worth noticing

- **The reducer is its own model.** Because it's pure, the tiny checker in `src/checker` explores the real code, not a copy. That removes one source of drift entirely.
- **Abstraction keeps it small.** Three queries (`c`, `ca`, `cat`) are enough to expose every ordering bug, and keep the state space at 61 states.
- **Mutation testing teaches you things.** Stryker reports one surviving mutant: deleting the "is this response still in flight?" guard. It survives because the guard is redundant, so no observable behaviour changes. That's either dead code to remove or a sign you want a stricter invariant.
- **`quint run` samples; `quint verify` checks every execution up to a bound.** The `spec` script uses Quint's random simulator, which needs only Node. For bounded model checking of the Quint spec, install Java and run `npx quint verify spec/autocomplete.qnt --invariant=settledResultsMatchInput --max-steps=12`, which uses the Apalache model checker.

## Repo layout

```
src/
  autocomplete/   types, reducer (fixed + original), invariants, model, XState machine
  checker/        a small, generic breadth-first model checker
spec/             the same logic as a Quint spec
test/             property, model-check, regression, XState path and conformance tests
```

## License

MIT, see [LICENSE](../LICENSE).
