---
'@rcarls/rc-popover': patch
---

TalkBack no longer loses its place when `rc-popover` closes with Android's
Back button. Focus returns to the trigger unless it is elsewhere on the page.
A trigger that kept focus gets a `blur` and `focus` pair.
