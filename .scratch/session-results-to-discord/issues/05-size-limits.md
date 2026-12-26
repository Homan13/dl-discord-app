# 05: Size limits — split by Class rather than truncate

**What to build:** A large field still posts correctly. A club race can have forty or more entries,
which exceeds what a single Discord embed can hold. The formatter splits across messages rather than
cutting the list short, because a truncated results post silently omits drivers — which is worse than
two posts.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] The formatter never emits a payload exceeding Discord's documented embed limits (4096 characters of description, 1024 per field, 25 fields, 6000 total)
- [ ] A fixture with 40+ entries splits by Class across multiple messages rather than truncating
- [ ] Every entry in the fixture appears exactly once across the resulting messages
- [ ] A single Class too large to fit on its own truncates with an explicit marker and a link to the full results on DriverLink
- [ ] Entries are never silently dropped under any input size
- [ ] Limit compliance is asserted as a property across a range of fixture sizes, not just one large example
- [ ] Message ordering is deterministic so split posts arrive in a sensible sequence
