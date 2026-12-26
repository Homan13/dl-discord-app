# 04: Multi-class splitting

**What to build:** A Run Group containing several Classes renders split by Class, because that is how
grassroots clubs read results — a driver wants to see the five cars they were actually racing, not
twenty they were not.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] A multi-Class Run Group renders one section per Class by default
- [ ] Each entry shows both its Class position and its overall position
- [ ] Within a Class section, gaps are computed relative to the Class leader
- [ ] A single-Class Run Group renders as one list with no redundant Class header
- [ ] Class ordering is stable and deterministic, so the same Session always renders Classes in the same order
- [ ] Non-finishers are handled per Class, following the ordering established in ticket 02
- [ ] Tests cover single-Class and multi-Class fixtures, including a Class with exactly one entry
