---
'@rcarls/rc-snackbar': patch
---

Closing an `rc-snackbar` message while focus is on one of its buttons now
returns focus to where it was, or moves it to the next queued message.
