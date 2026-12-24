---
'@rcarls/rc-snackbar': minor
---

**Breaking:** every message now has a dismiss button, so a message with
`duration: 0` can always be closed. It reports the new `dismiss` reason in
`rc-snackbar-close`. Translate its name, “Dismiss”, with `messages` or under
`rc-snackbar` in `registerMessages()`. Style it with the `dismiss` and
`dismiss-icon` parts and `--rc-snackbar-dismiss-icon-size`.

Migration: the live region moved from the `surface` part to a new `status`
part inside it. Update selectors that look for `role="status"` on `surface`.
