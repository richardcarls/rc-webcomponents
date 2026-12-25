---
'@rcarls/rc-snackbar': patch
---

Dismissing an `rc-snackbar` message with TalkBack returns to the control used before
it, instead of an unnamed container. Focus now returns two frames after the
message closes, even if a new message opens first. Focus stays on the new
message if someone has already moved to one of its buttons.
