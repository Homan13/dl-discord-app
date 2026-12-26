# 05: Size limits — split by Class rather than truncate

**What to build:** A large field still posts correctly. A club race can have forty or more entries,
which exceeds what a single Discord embed can hold. The formatter splits across messages rather than
cutting the list short, because a truncated results post silently omits drivers — which is worse than
two posts.

**Blocked by:** 04

**Status:** resolved

- [x] The formatter never emits a payload exceeding Discord's documented embed limits (4096 characters of description, 1024 per field, 25 fields, 6000 total)
- [x] A fixture with 40+ entries splits by Class across multiple messages rather than truncating
- [x] Every entry in the fixture appears exactly once across the resulting messages
- [x] ~~A single Class too large to fit on its own truncates with an explicit marker and a link to the full results on DriverLink~~ *Changed: it continues into the next message instead (see comments)*
- [x] Entries are never silently dropped under any input size
- [x] Limit compliance is asserted as a property across a range of fixture sizes, not just one large example
- [x] Message ordering is deterministic so split posts arrive in a sensible sequence

## Comments

**Implemented test-first (2026-12-26). Status moved to `ready-for-human`** pending a look at a split post in Discord. 23 tests passing on
`formatSessionPost()`; typecheck and lint clean.

**Departure from the spec, decided with the user:** a single Class too large for one message
**continues into the next message** under a "GT2 (continued)" heading, rather than truncating with
a link to DriverLink. Truncating would leave drivers visible only on DriverLink, against the spec's
own principle that omitting drivers is worse than an extra post. It also removes any need for a
DriverLink results URL before ticket 06 confirms its format. The spec's Size limits section still
describes truncation and should be updated to match.

**Correction to the ticket's premise:** the two-line layout takes about 65 characters per entry, so
a 40-car field fits comfortably in one 4096-character description; splitting begins at roughly
55–60 entries. The split tests use a 120-car field so that a split is actually needed.

What was built:
- `formatSessionPost()` now returns a list of messages, one embed each. `/post-fixture` sends the
  first as the reply and the rest as follow-ups.
- Class sections are packed into messages in order; a new message starts at a Class boundary when
  the next Class will not fit. Split posts are titled "… (1/3)", "… (2/3)"; the part number is never
  what gets cut.
- An oversized Class is cut between entries (an entry's two lines stay together); every part
  repeats the column headers so it reads on its own.
- The `★ Fastest lap` key appears in whichever message shows the `★`.
- A property test sweeps 0–250 entries, 1–7 Classes and names up to 5,000 characters, asserting
  every Discord limit (title 256, description 4096, footer 2048, 6000 total, 10 embeds) and that
  every entry appears exactly once. It found that oversized labels could break limits, including
  a single entry too large for any message. Fixed by capping supplied text with a visible "…":
  driver names 48 characters, Class names 32, car numbers 6, title and footer 256. These caps are
  far above real data; no entry is ever dropped.

`/post-fixture` gained a `field` choice (`standard`, `large`). `field:large` posts a generated 150-car,
three-Class field: as a race it splits into 4 messages, including `SM (continued)`; as qualifying or
practice, 3. Re-run `npm run register-commands` to pick it up. Until that is looked at, splitting has not
been seen in a real channel.

The spec's Implementation Decisions (Shape, Size limits) and Testing Decisions were updated to describe
continuation and the list-of-messages output.


**Split posts verified in Discord by the user with `/post-fixture field:large` (2026-12-26). Status moved to `resolved`.**
