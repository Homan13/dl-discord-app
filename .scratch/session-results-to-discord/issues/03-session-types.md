# 03: Qualifying and practice session types

**What to build:** Qualifying and practice Sessions lead with best lap rather than finishing position.
Posting a practice session ordered by "finishing position" is meaningless, so the session type drives
which columns appear and how entries are ordered.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] The Session's type determines the columns shown and the ordering
- [ ] Qualifying orders by best lap and shows best lap plus gap to pole
- [ ] Practice orders by best lap and shows best lap plus lap count
- [ ] A race still renders as it did in ticket 02 — no regression
- [ ] An unknown or unexpected session type falls back to a sensible default rather than crashing
- [ ] The post header names the Session (for example "Saturday Qualifying")
- [ ] The post identifies the Event and the track
- [ ] Tests cover each session type, including the unknown-type fallback
