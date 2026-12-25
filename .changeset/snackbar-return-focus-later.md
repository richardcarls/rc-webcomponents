---
'@rcarls/rc-snackbar': patch
---

Dismissing an `rc-snackbar` message with TalkBack returns to the control used before
it, instead of an unnamed container. Focus now returns two frames after the
message closes.
