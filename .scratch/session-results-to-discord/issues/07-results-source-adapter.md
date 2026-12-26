# 07: ResultsSource port and DriverLink adapter

**What to build:** A slash command fetches a real Session from DriverLink by identifier and posts its
results to the channel. This is the first time real data flows through the pipeline end to end.

**Blocked by:** 06, 02

**Status:** ready-for-agent

- [ ] A `ResultsSource` port exists, and the pure formatter has no knowledge of DriverLink
- [ ] A DriverLink adapter implements the port, authenticating as documented in ticket 06
- [ ] A slash command fetches a Session by identifier and posts its results
- [ ] A fake `ResultsSource` exists for use in tests
- [ ] No test touches the network
- [ ] A mapping failure (a missing or unexpected field in DriverLink's payload) produces a clear diagnostic rather than a malformed post
- [ ] The adapter is not unit tested in detail; pipeline behaviour is tested through the fake
- [ ] An optional live smoke test may exist but is excluded from the default test run
