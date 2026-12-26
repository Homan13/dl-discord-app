# Spec: Session results to Discord

Status: ready-for-agent

## Problem Statement

Grassroots road racing communities live on Discord. A club's server is where drivers, crew,
friends and family gather during a race weekend — but the results do not live there.

When a session ends at the track, the people who care about the outcome are scattered. Drivers are
in the paddock with their helmets off and their phones in a bag. Crew are working on the car.
Family and friends are at home, following along remotely. The results exist in DriverLink within
moments of the checkered flag, but getting them in front of everyone is a manual chore someone has
to remember to do: open DriverLink, find the session, screenshot the timing sheet, crop it, post it
to the right channel, and type out who won. On a weekend with eight run groups across three days,
that is dozens of manual posts, and it reliably stops happening by Sunday afternoon when everyone is
tired and packing up.

The result is that the Discord server — the community's actual gathering place — is the last place
to learn what happened. Conversation about a session happens hours later, if at all, and remote
followers get nothing. Meanwhile the data was sitting in DriverLink the entire time.

## Solution

A Discord bot that watches for finalized sessions in DriverLink and automatically posts the results
to a configured channel, within moments of the session being finalized.

A server admin installs the bot, runs a slash command to connect a Discord channel to a DriverLink
organization or event, and from then on the results appear on their own. Each post shows the
session's finishing order and lap times, formatted to be readable on a phone in the paddock.

The first release does one thing well: when a session is finalized, post its times. Championship
standings, driver profiles, personal-best callouts and live updates are deliberately left for later
releases — but the shape of the first release is chosen so they can be added without rework.

## User Stories

### Drivers

1. As a driver, I want session results posted to my club's Discord automatically, so that I can see how I finished without digging through a timing site with my gloves still on.
2. As a driver, I want to see my own lap times in the post, so that I can compare my pace to the session without opening another app.
3. As a driver, I want to see the gap between me and the driver ahead, so that I know how much time I need to find.
4. As a driver, I want my best lap of the session identified, so that I know whether I improved on my previous pace.
5. As a driver, I want to see results for my class specifically, so that I am not scrolling past twenty cars I am not racing against.
6. As a driver, I want results to show my car number and class alongside my name, so that I can find myself quickly in a long list.
7. As a driver in a multi-class run group, I want both my class position and my overall position shown, so that I understand my result in both contexts.
8. As a driver who did not finish, I want my status shown honestly as DNF rather than being omitted, so that the record of the session is complete.
9. As a driver, I want the post to say which session it is (Saturday Qualifying, Race 2), so that I am not confused between sessions on a busy weekend.
10. As a driver, I want to react to and discuss the results post in Discord, so that the conversation about the session happens where the community already is.

### Spectators, crew, family and friends

11. As a friend following remotely, I want results to appear in Discord without anyone at the track having to post them, so that I can follow the weekend even when the people I know are too busy to update me.
12. As a crew member, I want the results post to arrive promptly after the session, so that I can brief the driver when they get back to the paddock.
13. As a spectator, I want the post to be readable on a phone, so that I can follow along without a desktop.
14. As a spectator, I want to know the session type and the track, so that I have context without asking.
15. As a community member, I want a consistent post format every time, so that I learn where to look for the information I care about.

### Server admins and race organizers

16. As a server admin, I want to connect a Discord channel to a DriverLink organization with a slash command, so that setup takes a minute and does not require editing config files.
17. As a server admin, I want to connect a channel to a specific event rather than a whole organization, so that a one-off weekend does not permanently subscribe my server.
18. As a server admin, I want to see which subscriptions are currently active in my server, so that I can audit what the bot is doing.
19. As a server admin, I want to remove a subscription, so that I can stop posts when a season ends.
20. As a server admin, I want to route different run groups to different channels, so that a multi-group club can give each group its own space.
21. As a server admin, I want only users with a specific Discord permission to change subscriptions, so that a regular member cannot redirect or disable results posting.
22. As a race organizer, I want the bot to work across multiple Discord servers at once, so that several clubs can use the same bot without interfering with each other.
23. As a server admin, I want a command to post a specific past session on demand, so that I can backfill a session the bot missed.
24. As a server admin, I want to choose whether posts are split by class or shown as one combined list, so that the format matches how my club thinks about results.
25. As a server admin, I want to preview what a post will look like before going live, so that I can confirm the format suits my server.

### Correctness and operations

26. As a server admin, I want a session posted exactly once even if the bot restarts, so that my channel is not spammed with duplicates.
27. As a race organizer, I want amended results (after a penalty or a protest) to update the existing post rather than add a second conflicting one, so that the channel does not contain two contradictory sets of results.
28. As a server admin, I want the post to indicate when results have been amended, so that readers know the numbers changed.
29. As a server admin, I want the bot to stay quiet rather than post a broken message when DriverLink is unreachable, so that my channel is not filled with error noise.
30. As a bot operator, I want failures to be logged with enough context to diagnose them, so that I can tell whether a missing post was DriverLink's fault or mine.
31. As a bot operator, I want the bot to recover and post sessions it missed while offline, so that a brief outage does not create a permanent gap.
32. As a bot operator, I want to respect Discord's rate limits, so that a weekend with many simultaneous sessions does not get the bot throttled or banned.
33. As a bot operator, I want results with an unusually large field to still post successfully, so that a 40-car run group does not silently fail Discord's message size limits.
34. As a bot operator, I want to know when a subscription points at a channel the bot can no longer write to, so that I can tell the admin instead of failing silently forever.

### Future-facing (not built in the first release, but shaping its design)

35. As a driver, I want championship standings posted after the final session of an event, so that I can see where I sit in the season.
36. As a driver, I want a callout when someone sets a new track record or personal best, so that notable achievements are celebrated.
37. As a spectator, I want live position updates during a session, so that I can follow a race in progress.
38. As a driver, I want my Discord account linked to my DriverLink Driver Profile, so that posts can @-mention me when I am in the results.

## Implementation Decisions

### Shape

The app is a single pipeline with one pure core and two adapters at the edges:

```
[DriverLink] → ResultsSource ─┐
                              ├→  formatSessionPost()  →  DiscordPublisher → [Discord]
                              ┘
```

- **`formatSessionPost()`** is a pure function: a `SessionResults` domain object and a
  `PostOptions` in, the Discord messages to post out (usually one; several when a field is too
  large for one). It performs no I/O and holds no state. Every formatting, ordering, grouping and
  splitting behavior lives here.
- **`ResultsSource`** is a port that yields finalized sessions.
- **`DiscordPublisher`** is a port that delivers a payload to a channel and returns the resulting
  message identifier.

New behavior is added to the pure core wherever possible. A feature that appears to require a new
seam is a signal to reconsider the design before adding one.

### DriverLink ingestion

DriverLink access is available to this project, so ingestion is designed around **push** rather than
polling: DriverLink notifies the app when a session is finalized, and the app fetches that session's
results. This keeps the app stateless with respect to "what is new" and avoids hammering DriverLink
on a timer.

- A **polling fallback** is retained behind the same `ResultsSource` port, for development and for
  the case where push is unavailable at a given venue. The pure core cannot tell the difference.
- The trigger is **session finalized**, not session ended. Provisional timing is not posted;
  results appear once DriverLink considers them final. This is what makes the amendment case
  (story 27) the exception rather than the norm.
- Inbound notifications must be **authenticated** — a shared secret or signature verifiable by the
  app — so that arbitrary callers cannot inject fake results into a club's Discord.

### Discord integration

A **full bot application** (not an incoming webhook), registered with Discord, so that slash
commands and multi-guild configuration are available from the first release.

- Configuration is done in Discord via slash commands, not a config file or web dashboard.
  Commands cover subscribing a channel, listing subscriptions, unsubscribing, and posting a past
  session on demand.
- Subscription changes are gated on a Discord permission (Manage Server or equivalent), satisfying
  story 21.
- The bot is **multi-tenant**: one deployment serves many guilds, and a guild can only ever see and
  modify its own subscriptions.
- Posts use **embeds** rather than plain text, for structure and a consistent visual identity.

### Persistence

The app stores two things, and no more than it needs:

1. **Subscriptions** — the mapping from a DriverLink scope (organization, event, or run group) to a
   Discord guild and channel, plus that subscription's display options.
2. **A posted-session ledger** — for each session already posted, the Discord message identifier.

The ledger is what makes stories 26 and 27 work. On a session-finalized notification, the app looks
up the session; if there is no ledger entry it posts and records the message id; if there is one it
**edits the existing message** and marks the post as amended. This makes the pipeline idempotent,
so a retry or a restart cannot produce a duplicate.

DriverLink results themselves are **not** cached beyond what a single post needs. DriverLink is the
source of truth; this app is a view onto it.

### Formatting

- Results are rendered as a **monospace block** so that columns of lap times align. Discord's
  proportional font makes column alignment impossible otherwise, and misaligned times are the single
  most common way a results post becomes unreadable.
- **Lap times** render as `M:SS.mmm` (`1:23.456`); times under a minute as `SS.mmm`. **Gaps**
  render relative to the class or overall leader with an explicit sign (`+1.234`), and laps-down as
  a lap count (`+2 laps`) rather than a time.
- **Session type drives the columns.** A race leads with finishing position, laps completed and gap;
  qualifying and practice lead with best lap. Posting a practice session ordered by "finishing
  position" would be meaningless.
- **Multi-class run groups** default to splitting results by class, with each class in its own
  section, since this is how grassroots clubs read results. A combined view is available per
  subscription (story 24).
- **Non-finishers** (DNF, DNS, DQ) are listed after classified finishers with their status shown,
  never silently dropped.
- The **session's best lap** is marked.

### Size limits

Discord's limits are a real constraint, not an edge case: a club race can have 40+ entries, and
embeds cap at 4096 characters of description, 25 fields, 1024 characters per field, and 6000
characters total. The compact two-line layout takes about 65 characters per entry, so a 40-car
field fits in one message; splitting begins at roughly 55–60 entries. The formatter must produce a
valid payload for any field size:

- The formatter is responsible for staying within limits — it is a property of the pure core, so it
  is testable without Discord.
- When results do not fit in one message, the formatter **splits by class into multiple messages**
  rather than truncating, because a truncated results post omits drivers, which is worse than two
  posts. Split posts are numbered in their titles ("(1/3)", "(2/3)").
- If a single class still does not fit, it **continues into the next message** under a
  "(continued)" heading, each part repeating the column headers. Drivers are never dropped, and no
  driver is left visible only on DriverLink. (An earlier draft truncated here with a link to
  DriverLink; that was changed in ticket 05 because it contradicted the rule above.)
- Supplied text is capped (driver names, class names, car numbers, title and footer) and cut with a
  visible "…", far above real values, so that no single entry can ever outgrow a message.

### Failure handling

- DriverLink unreachable: do not post a partial or placeholder message (story 29). Retry with
  backoff; the ledger makes the eventual retry safe.
- Channel no longer writable: mark the subscription as broken and surface it rather than retrying
  forever (story 34).
- Discord rate limits: respect them, queue rather than drop. A weekend where six run groups finalize
  at once is a normal Saturday, not an exceptional load.

### Vocabulary

The code uses DriverLink's domain terms — Event, Session, Run Group, Class, Championship, Driver
Profile. "Session" is the unit this app posts; "race" is only used for sessions whose type is
actually a race.

## Testing Decisions

### What makes a good test here

A good test in this codebase drives the **pure formatter** with a fixture `SessionResults` and
asserts on the message payload a reader would actually see. It does not assert on internal helper
calls, intermediate data structures, or the order in which private functions run.

Concretely: assert that a multi-class race too large for one message is split at the class boundary
and that every driver appears exactly once. Do not assert that `splitByClass()` was called twice.
The first survives a rewrite of the internals; the second does not, and it is the reason formatter
test suites rot.

Tests must not reach the network. No test may call DriverLink or Discord.

### Where the tests go

**`formatSessionPost()` carries the real test suite.** It is pure, so every case is a fixture in and
a payload out:

- A race, a qualifying session and a practice session each produce the right columns for their type.
- A single-class run group and a multi-class run group.
- Lap time formatting at boundaries: sub-minute, over a minute, over ten minutes.
- Gap formatting: to the leader, between cars, and laps-down.
- DNF, DNS and DQ entries are present and ordered after classified finishers.
- Best lap of the session is marked.
- Class-split and combined display options both render correctly.
- A one-entry session and an empty session — neither should crash or produce an empty post.
- Size limits: a field large enough to exceed the embed limits splits by class; a single oversized
  class continues into the next message; the payload is always within Discord's documented limits,
  asserted as a property across a range of field sizes.
- Driver names containing characters that would break markdown or the monospace block are escaped.

**Ports are tested thinly, with fakes.** A `FakeResultsSource` emits fixture sessions; a
`FakeDiscordPublisher` records payloads instead of sending them. These support the pipeline tests
below, and are not themselves the subject of detailed tests.

**Pipeline behavior is tested through the fakes**, because idempotency is the part most likely to
break in production:

- A session finalized once produces exactly one post.
- The same session finalized twice produces one post and one edit, never two posts.
- A restart between fetch and post does not duplicate (the ledger is consulted, not in-memory state).
- An amended session edits the existing message and marks it amended.
- DriverLink failing produces no post at all, not a partial one.

**Slash commands are tested at the handler boundary** — a command interaction in, a response and a
subscription-store change out. Permission gating is tested here: a user without the required
permission cannot change a subscription.

**Adapters are not unit tested.** The DriverLink client and the Discord publisher are thin
translation layers over external services; unit tests of them would assert that mocks were called.
One optional live smoke test may post to a throwaway channel, kept out of the default test run.

### Prior art

There is none — this is a greenfield repository. The first implementation ticket establishes the
test setup, and subsequent work follows the pattern it sets. When that pattern exists, this section
should be updated to point at it.

## Out of Scope

Out of scope for this spec, deliberately:

- **Championship standings** (story 35). Requires scoring rules, drop rounds and tiebreakers — a
  substantial feature in its own right.
- **Personal best and track record callouts** (story 36). Requires historical comparison against
  Driver Profiles.
- **Live timing relay during a session** (story 37). A fundamentally different delivery model —
  continuous updates rather than one post at a conclusion — and a much heavier load profile.
- **Linking Discord accounts to DriverLink Driver Profiles** (story 38), and therefore @-mentioning
  drivers in results.
- **Telemetry, session logs and setup data.** DriverLink holds these; posting them to Discord is a
  separate problem with a different audience.
- **A web dashboard.** Configuration is slash commands only.
- **Images or rendered timing-sheet graphics.** Text and embeds only. A rendered image would solve
  alignment elegantly but adds a rendering pipeline and breaks copy-paste and screen readers.
- **Posting to platforms other than Discord.**
- **Localization.** English only.
- **Driver-initiated subscriptions.** Only server admins configure the bot; individual drivers
  cannot subscribe themselves to DMs.

## Further Notes

- **The amendment case is real, not theoretical.** Grassroots results change after the session:
  protests, penalties, post-race tech. A system that assumes results are immutable once finalized
  will put two contradictory posts in a club's channel and erode trust in the bot immediately. This
  is why the ledger stores the message id from the first release rather than being deferred.

- **Prefer push, but keep the port honest.** Because DriverLink access is available, the design
  assumes a session-finalized notification. The polling adapter is retained behind the same port so
  that neither the pure core nor its tests encode the assumption.

- **"Start small" is about features, not architecture.** The first release posts session times and
  nothing else. The seam, the ports and the ledger are all present from the start, because they are
  what make the later features (standings, callouts, live updates) additive rather than a rewrite.

- **Readability on a phone is a requirement, not a polish item.** The primary reader is standing in
  a paddock looking at a phone in sunlight. This is the reason for monospace alignment, class
  splitting and leading with the information a driver actually wants.

- **Open question — DriverLink's exact integration surface.** The specifics of authentication, the
  session-finalized notification, and the results payload shape need to be confirmed against
  DriverLink directly; no public API documentation exists. This does not block work on the pure
  core, which is defined against this project's own `SessionResults` type. Confirming it is the
  first thing to settle before the adapter is built.
