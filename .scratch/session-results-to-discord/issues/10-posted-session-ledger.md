# 10: Posted-session ledger — idempotency and amendments

**What to build:** A Session is posted exactly once, no matter how many times the app is told about
it or how often it restarts. When results are amended after a penalty, a protest or post-race tech,
the existing post is edited and marked amended rather than a second, contradicting post appearing
below it.

This is not a theoretical concern: grassroots results change after the flag, and two contradictory
results posts in a club's channel erodes trust in the bot immediately.

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] Each posted Session records the identifier of the Discord message it produced
- [ ] The same Session finalized twice produces one post and one edit, never two posts
- [ ] A restart between fetching results and posting them does not produce a duplicate — the ledger is consulted, not in-memory state
- [ ] An amended Session edits the existing message rather than posting again
- [ ] An amended post is visibly marked as amended, so readers know the numbers changed
- [ ] The ledger is tracked per subscription, so the same Session posted to two channels is handled independently
- [ ] A Session that split into several messages in ticket 05 is edited correctly as a set
- [ ] Tests cover the duplicate notification, the restart, and the amendment cases
