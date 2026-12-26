# 04: Multi-class splitting

**What to build:** A Run Group containing several Classes renders split by Class, because that is how
grassroots clubs read results — a driver wants to see the five cars they were actually racing, not
twenty they were not.

**Blocked by:** 02

**Status:** resolved

- [x] A multi-Class Run Group renders one section per Class by default
- [x] Each entry shows both its Class position and its overall position
- [x] Within a Class section, gaps are computed relative to the Class leader
- [x] A single-Class Run Group renders as one list with no redundant Class header
- [x] Class ordering is stable and deterministic, so the same Session always renders Classes in the same order
- [x] Non-finishers are handled per Class, following the ordering established in ticket 02
- [x] Tests cover single-Class and multi-Class fixtures, including a Class with exactly one entry

## Comments

**Implemented test-first; status moved to `ready-for-human` for a visual check (2026-12-26).** 18
tests passing on `formatSessionPost()`; typecheck and lint clean. Earlier tests whose inputs mixed
Classes incidentally were made single-Class first, so they keep testing what they were written for.

Decisions made with the user:
- **Sections are a bold Class heading followed by that Class's table**, all in the embed
  description (not embed fields, whose 1024-character limit would overflow an ordinary club Class).
- **Within a section, `Pos` is the Class position, and the Class column becomes `Ovr`** (overall
  position), keeping rows the same width.
- **Classes are ordered by their best overall result** (the class holding P1 overall comes first).

Other choices:
- Splitting applies to every session type. In qualifying and practice, `Ovr` is the overall best-lap
  rank and gaps are to the Class pole.
- The `★` still marks the session's overall best lap, wherever it falls.
- Equal best laps are tie-broken by the timing system's position, not arrival order. Without this
  the Class order could flip between renderings of the same Session (found and fixed here).
- Class headings sit outside the monospace block, so they are markdown-escaped.
- Non-finishers sit at the bottom of their own Class, with a blank `Ovr`.

Open cosmetic point: column widths are computed per section, so sections do not line up with each
other. Left as is pending the visual check.

Remaining: `/post-fixture` (race, qualifying, practice) on a phone, then mark `resolved`.

**Reviewed and visually verified by the user (2026-12-26). Status moved to `resolved`.** Per-section column widths accepted as is.
