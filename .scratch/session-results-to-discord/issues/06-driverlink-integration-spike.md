# 06: Spike — confirm DriverLink's integration surface

**What to build:** A written, confirmed contract for how this app talks to DriverLink. No public API
documentation exists, so the specifics of authentication, notification and payload shape have to be
established directly with DriverLink before any adapter can be built. This ticket produces
documentation and a decision record, not production code.

This runs in parallel with tickets 01–05: the pure formatter is defined against this project's own
`SessionResults` type, so formatter work is not gated on the outcome here.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The authentication mechanism for reading Session results is confirmed and documented
- [ ] Whether DriverLink can push a session-finalized notification is confirmed
- [ ] If push is available: the mechanism, payload, and how the app verifies the notification is genuine are documented
- [ ] If push is unavailable: a polling strategy is documented, including DriverLink's rate limits and how a newly finalized Session is detected
- [ ] A real example results payload is captured and sanitized for use as a test fixture
- [ ] What "finalized" means in DriverLink is confirmed, and how amendments after a penalty or protest surface to consumers
- [ ] The mapping from DriverLink's payload to this project's `SessionResults` is documented, explicitly naming any field we have no source for
- [ ] An ADR records the ingestion decision (push or poll) and the reasoning
- [ ] `GLOSSARY.md` is created or updated with any domain terms confirmed during the spike
- [ ] No production code ships from this ticket
