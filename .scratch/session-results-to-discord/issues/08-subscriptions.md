# 08: Subscriptions — connect a channel to a DriverLink scope

**What to build:** A server admin connects a Discord channel to a DriverLink scope (an organization,
an Event, or a Run Group) with a slash command, can see what their server is subscribed to, and can
remove a subscription when a season ends. Setup takes a minute and never requires editing a config
file.

**Blocked by:** 07

**Status:** ready-for-agent

- [ ] A slash command subscribes the current channel to a DriverLink scope
- [ ] A slash command lists the active subscriptions in the guild
- [ ] A slash command removes a subscription
- [ ] Changing subscriptions requires a Discord permission such as Manage Server; a user without it is refused with a clear message
- [ ] Subscriptions persist across restarts
- [ ] A guild can only see and modify its own subscriptions
- [ ] Several channels in one guild can hold different subscriptions, so a club can route Run Groups to separate channels
- [ ] Subscribing to a scope that does not exist in DriverLink fails with a clear message rather than silently succeeding
- [ ] Handler-boundary tests cover permission gating and the resulting subscription store changes
