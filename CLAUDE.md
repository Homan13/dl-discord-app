# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A Discord bot that posts **session results** from [DriverLink](https://driverlink.io) into Discord channels when a session is finalized.

DriverLink is a free live timing, results, and championship scoring platform for grassroots motorsports (NASA, SCCA, EMRA, and independent organizations). Its **TrackLink** capture component ingests from Orbits and RMonitor timing hardware at the track and syncs to the cloud.

The repository is currently an **investigation into an idea** — there is no implementation yet. The
first spec lives at `.scratch/session-results-to-discord/spec.md`, broken into tickets under
`.scratch/session-results-to-discord/issues/`.

**Stack:** TypeScript with discord.js, as a full bot application (slash commands, multi-guild) rather
than an incoming webhook.

## Commands

```bash
npm test               # run tests once
npm run test:watch     # tests in watch mode
npm run typecheck      # tsc --noEmit
npm run lint           # eslint
npm start              # run the bot
npm run dev            # run the bot, restarting on change
npm run register-commands   # push slash command definitions to Discord
```

Run a single test file with `npx vitest run src/format-session-post.test.ts`, or a single case with
`npx vitest run -t "lists entries in finishing order"`.

There is no build step. Node runs the TypeScript directly via native type stripping, so relative
imports must carry their real `.ts` extension. `tsc` is used only for typechecking.

## Local setup

1. Create an application at https://discord.com/developers/applications, add a Bot user, and copy
   its token and application id.
2. `cp .env.example .env` and fill in the values. `.env` is gitignored; secrets never get committed.
3. Set `DISCORD_DEV_GUILD_ID` to a test server's id — guild-scoped commands register instantly,
   global ones take up to an hour.
4. Invite the bot to the test server **before registering commands**, or registration fails with
   `DiscordAPIError[50001]: Missing Access`. Use both scopes and the permissions the publisher needs
   (View Channel, Send Messages, Embed Links = `19456`):
   `https://discord.com/oauth2/authorize?client_id=<APPLICATION_ID>&scope=bot+applications.commands&permissions=19456`
5. `npm run register-commands`, then `npm run dev`.
6. Run `/post-fixture` in a channel to post the hardcoded example session. Optional choices:
   `type` (race, qualifying, practice) and `field` (`standard`, or `large` for a 150-car field that
   splits across messages).

## Testing

Tests live at **one seam**: `formatSessionPost()`. Drive it with a fixture `SessionResults` and
assert on the payload a reader would see. Do not assert on internal helper calls — a test that
breaks under refactoring when behavior has not changed is the failure mode to avoid here.

No test may touch the network. The Discord and DriverLink adapters are thin translation layers and
are not unit tested; pipeline behavior is tested through fakes.

## Architecture (intended)

The app is a single pipeline with one real test seam and two thin ports:

```
[DriverLink] → ResultsSource ─┐
                              ├→  formatSessionPost()  →  DiscordPublisher → [Discord]
                              ┘        ★ the seam
```

- **`formatSessionPost()`** is a pure function: `SessionResults` in, the Discord messages to post out (usually one; a field too large for one message is split, never truncated). All behavior worth testing lives here. It never touches the network.
- **`ResultsSource`** (port) supplies finalized sessions from DriverLink.
- **`DiscordPublisher`** (port) delivers payloads to Discord.

Both ports are faked in tests. Add new behavior to the pure formatter, not the adapters — if a feature seems to need a new seam, that is a signal to reconsider.

## Domain vocabulary

Use DriverLink's own terms, not synonyms. See `GLOSSARY.md` when it exists.

| Term | Meaning |
|---|---|
| **Event** | A race weekend run by a sanctioning body; contains sessions and run groups |
| **Session** | One timed activity: practice, qualifying, or race |
| **Run Group** | A template-based grouping of drivers within an event, for scheduling |
| **Class** | A competitive category; one run group commonly contains several |
| **Championship** | Season-long points competition with drop rounds and tiebreakers |
| **Driver Profile** | A driver's aggregated history, personal bests, and lap progression |
| **TrackLink** | The capture component reading Orbits/RMonitor timing hardware |

Say "session," not "race," unless the session type is specifically a race.

## Agent skills

### Issue tracker

Issues live as markdown files under `.scratch/<feature-slug>/` in this repo. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical roles, each label string equal to its name. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
