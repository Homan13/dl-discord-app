# 01: Walking skeleton — fixture session to a real Discord post

**What to build:** A developer can clone the repo, follow the documented setup, start the bot, invite
it to a Discord server, and run a slash command that posts a hardcoded fixture Session's results into
the channel as a real embed. Nothing talks to DriverLink yet — the point of this slice is to prove the
entire right-hand side of the pipeline (bot registration, auth, embed rendering, deployment) works
end to end before any domain logic is built on top of it.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] TypeScript project scaffolded with discord.js, a test runner, lint, and typecheck, all runnable from documented commands
- [x] A Discord application is registered and the bot can be invited to a server; setup is documented well enough for a fresh contributor to repeat it
- [x] A development slash command posts a hardcoded fixture Session's results to the invoking channel
- [x] The posted message is an embed, not plain text
- [x] A `SessionResults` type exists, defined by this project rather than derived from DriverLink's wire format
- [x] `formatSessionPost()` exists as a pure function, performs no I/O, and is what the command calls
- [x] At least one test drives `formatSessionPost()` with the fixture and asserts on the resulting payload
- [x] No test touches the network
- [x] The bot token and any other secrets are read from the environment, never committed
- [x] The commands to build, test, lint and run are recorded in CLAUDE.md

## Comments

**Status moved to `ready-for-human`.** Everything codeable is done, lint/typecheck/tests green. What
remains cannot be done by an agent: registering the Discord application, creating the bot user,
and inviting it to a server are manual steps in Discord's developer portal, and only they can
verify the three things the test seam structurally cannot reach — that Discord accepts the payload,
that the slash command round-trips, and that the embed is legible on a phone.

Setup steps are documented in CLAUDE.md. Once `/post-fixture` has been run successfully in a real
channel, check the remaining box and this ticket is done.

**Verified against real Discord (2026-12-26). Status moved to `resolved`.** Application registered,
bot invited, `npm run register-commands` succeeded against the dev guild, and `/post-fixture` posted
the fixture embed in a real channel. Embed checked on desktop and mobile; legible on both.

One setup gotcha found and fixed in CLAUDE.md: the bot must be invited (with the
`applications.commands` scope) *before* `register-commands`, otherwise guild registration fails with
`DiscordAPIError[50001]: Missing Access`. The invite now also requests View Channel, Send Messages
and Embed Links (permissions `19456`), which the real publisher will need for posts made without a
slash command.
