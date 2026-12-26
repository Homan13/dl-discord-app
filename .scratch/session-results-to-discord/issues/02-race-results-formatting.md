# 02: Race results formatting

**What to build:** A finalized race Session renders as results a driver can actually read on a phone
in the paddock: finishing order, laps completed, gap, lap times in aligned columns, the session's best
lap marked, and non-finishers present rather than quietly dropped.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] A race Session renders finishing position, car number, driver name, Class, laps completed and gap
- [ ] Results render in a monospace block so that time columns align
- [ ] Lap times render as `M:SS.mmm`; times under a minute render as `SS.mmm`
- [ ] Gaps render relative to the leader with an explicit sign (`+1.234`)
- [ ] Drivers a lap or more down render as a lap count (`+2 laps`), not a time
- [ ] The session's best lap is visually marked
- [ ] DNF, DNS and DQ entries appear after classified finishers with their status shown, never omitted
- [ ] Driver names containing characters that would break markdown or the monospace block are escaped
- [ ] A one-entry Session and a zero-entry Session both render without crashing
- [ ] Tests drive the formatter with fixtures and assert on the reader-visible payload, not on internal helper calls
