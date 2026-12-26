# 09: Session-finalized trigger — automatic posting

**What to build:** The feature itself. When a Session is finalized in DriverLink, results appear in
every subscribed channel without anyone at the track doing anything. No manual command, no screenshot,
no one remembering to post.

**Blocked by:** 08, 06

**Status:** ready-for-agent

- [ ] The app accepts a session-finalized notification using the mechanism confirmed in ticket 06
- [ ] Notifications are authenticated; an unverifiable notification is rejected and logged, so that arbitrary callers cannot inject fake results into a club's Discord
- [ ] On a valid notification, the Session's results are fetched and posted to every channel subscribed to that scope
- [ ] A Session matching no subscription is ignored quietly, without logging an error
- [ ] A Session matching several subscriptions posts to each of them
- [ ] The trigger is session *finalized*, not session ended — provisional timing is never posted
- [ ] An end-to-end test drives a notification through a fake `ResultsSource` and a fake publisher and asserts on the posts produced
- [ ] If ticket 06 concluded that push is unavailable, the polling adapter delivers the same behaviour behind the same port, and the tests above are unchanged
