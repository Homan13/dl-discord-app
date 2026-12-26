# 12: Display options and on-demand backfill

**What to build:** A server admin can make the post format match how their club reads results, preview
it before going live, and backfill a Session the bot missed.

**Blocked by:** 08, 04

**Status:** ready-for-agent

- [ ] A subscription can be configured to split results by Class or to show one combined list
- [ ] The chosen option persists and is applied to automatic posts
- [ ] A command previews what a post will look like without posting it publicly to the channel
- [ ] A command posts a specific past Session on demand, so an admin can backfill one the bot missed
- [ ] Backfilling a Session that was already posted edits the existing message rather than duplicating it, or is refused with a clear message
- [ ] The default display option matches the default established in ticket 04
- [ ] Changing display options is gated on the same Discord permission as subscription changes in ticket 08
