# 11: Failure handling and resilience

**What to build:** The bot stays quiet and correct when things go wrong, rather than filling a club's
channel with error noise or leaving a permanent gap in the weekend's results. A race weekend where six
Run Groups finalize at once is a normal Saturday, not an exceptional load.

**Blocked by:** 09, 10

**Status:** ready-for-agent

- [ ] DriverLink being unreachable produces no post at all — never a partial or placeholder message
- [ ] A failed fetch is retried with backoff, and the retry is safe because of the ledger from ticket 10
- [ ] A channel the bot can no longer write to marks that subscription as broken and surfaces it, rather than retrying forever in silence
- [ ] Discord rate limits are respected; posts queue rather than being dropped
- [ ] Sessions finalized while the bot was offline are posted once it recovers, so a brief outage does not leave a permanent gap
- [ ] Failures are logged with enough context to tell whether a missing post was DriverLink's fault or ours
- [ ] Tests cover a failing `ResultsSource`, a failing publisher, and recovery after downtime
