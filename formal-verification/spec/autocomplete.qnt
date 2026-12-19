// A Quint model of the search box. Same logic as src/autocomplete, written
// as a spec a model checker can explore. Run:
//   npx quint run spec/autocomplete.qnt --invariant=settledResultsMatchInput
module autocomplete {
  // Abstraction: three queries are enough to expose every ordering bug.
  pure val QUERIES = Set("c", "ca", "cat")

  var input: str       // what's typed in the box ("" = empty)
  var inFlight: Set[str] // requests still waiting on a response
  var shown: str       // whose results are on screen ("" = none)

  action init = all {
    input' = "",
    inFlight' = Set(),
    shown' = "",
  }

  action typeText(q: str): bool = all {
    q != input,
    input' = q,
    inFlight' = inFlight.union(Set(q)),
    shown' = shown,
  }

  // Fixed behaviour: a stale response is dropped.
  action respond(q: str): bool = all {
    inFlight.contains(q),
    inFlight' = inFlight.exclude(Set(q)),
    input' = input,
    shown' = if (q == input) q else shown,
  }

  // Original behaviour: whichever response arrives last wins.
  action respondBuggy(q: str): bool = all {
    inFlight.contains(q),
    inFlight' = inFlight.exclude(Set(q)),
    input' = input,
    shown' = q,
  }

  action step = {
    nondet q = QUERIES.oneOf()
    any { typeText(q), respond(q) }
  }

  action stepBuggy = {
    nondet q = QUERIES.oneOf()
    any { typeText(q), respondBuggy(q) }
  }

  // The invariant: when nothing is loading, results match the input.
  val settledResultsMatchInput =
    (input != "" and inFlight == Set()) implies shown == input
}
