# Questions for DriverLink: Discord results bot integration

We're building a Discord bot that posts a session's results to a club's Discord channel as soon as
DriverLink finalizes them. The bot only reads finalized results. It never writes anything to
DriverLink.

The Discord side is built and tested against a stand-in data model. These questions cover what we
need to connect it to real DriverLink data. The ones marked **Needed to start** block the first
build; the rest can wait. Please write your answers on the `Answer:` lines. Short answers are fine,
and "don't know yet" is a useful answer too.

## Access and authentication

**1. Needed to start.** How should an outside app authenticate to read results: an API key, OAuth,
or something else? Is there an API we can use today, or would this need something new on your side?

Answer:

**2. Needed to start.** Is access granted per organization? Can one key read any organization's
finalized results, or does each club have to grant access?

Answer:

**3.** Are finalized results already public on driverlink.io? Is it fine for the bot to repost them
in Discord, and are there terms we should follow?

Answer:

**4.** Is there a test organization or sandbox we can use, so development never touches a live
event?

Answer:

## Finding organizations, events and sessions

A club admin will connect a Discord channel to an organization, an event or a run group, so the bot
needs a stable way to refer to each.

**5. Needed to start.** What identifiers exist for organizations, events, run groups and sessions?
Do they stay the same over time?

Answer:

**6.** How would a club admin find those identifiers? For example, are they in the URL of an event
or session page?

Answer:

**7.** Can we list an organization's events, and an event's sessions?

Answer:

**8.** What is the URL of a session's public results page? We'd like each Discord post to link back
to DriverLink.

Answer:

## Knowing when a session is finalized

The bot should post only official results, never provisional timing. Ideally DriverLink tells us
when a session is finalized. Otherwise, we'd check for new ones on a schedule.

**9. Needed to start.** Does DriverLink distinguish provisional from finalized results? Who
finalizes a session, and roughly how long after the flag?

Answer:

**10. Needed to start.** Can DriverLink notify us when a session is finalized, for example with a
webhook?

Answer:

**11.** If so: what does a notification contain, and how do we check it really came from DriverLink
(for example, a request signed with a shared secret)? Are failed deliveries retried if we're
briefly offline?

Answer:

**12.** If not: can we ask for "sessions finalized since a given time"? How often may we check?

Answer:

## Changes after finalization

Grassroots results often change after the flag. When they do, the bot should edit its original post
and mark it amended rather than post a second, contradictory set.

**13. Needed to start.** Can results change after finalization, for example after a penalty, a
protest or post-race tech? How would we find out: a second notification, a version number, an
updated timestamp?

Answer:

**14.** Can a session go back from finalized to provisional?

Answer:

**15.** Is a reason or note attached to an amendment that we could show, such as "5-second penalty
to #14"?

Answer:

## The results data

These are the fields the bot uses today. We'd like to know where each one lives in DriverLink's
data, and whether any are missing. Notes can go in the last column.

| Field | What the bot uses it for | What we'd like to confirm | Notes |
| --- | --- | --- | --- |
| Event name, track | Post title and footer | Where each comes from | |
| Session name | Post title, for example "Saturday Qualifying" | | |
| Session type | Which columns the post shows | Which types exist besides race, qualifying and practice | |
| Class | Splitting results into one section per class | Is class set per entry, so one run group can hold several classes? | |
| Position | Race finishing order | Is it the official position, after penalties? | |
| Status | Listing non-finishers after the finishers | Which statuses exist: DNF, DNS, DQ, any others? | |
| Car number | Shown on every row | Is it text, keeping leading zeros like "07"? | |
| Driver name | Shown on every row | How are cars with more than one driver shown? | |
| Laps completed | Laps column, and "+2 laps" gaps | | |
| Total elapsed time | Gaps between cars in a race | Units and precision | |
| Best lap time | Best-lap column and qualifying order | Units and precision | |

**16.** Are times given as numbers (milliseconds, say) or as formatted text?

Answer:

**17.** Does DriverLink work out class positions and gaps itself? We calculate our own, and want
them to match what you publish as official.

Answer:

**18.** Is there anything on an official results sheet that this table misses and clubs would
expect to see?

Answer:

## Practicalities

**19.** Are there rate limits or usage guidelines for automated access?

Answer:

**20.** How are changes to the API announced, and is it versioned?

Answer:

**21.** On a busy weekend, how many sessions might finalize within a few minutes of each other,
across all organizations?

Answer:

**22.** The bot currently appears in Discord as "DriverLink Feed". Are you happy for us to use the
DriverLink name, or would you prefer something else?

Answer:

**23.** Who should we contact with technical questions as we build?

Answer:

## Sample data that would help most

Real examples would answer many of these questions at once. Driver names can be changed or removed.

- The results of a finalized race with several classes and at least one DNF
- The results of a finalized qualifying session
- An amended session, before and after the change, if one is available
- A sample notification, if DriverLink can send one
