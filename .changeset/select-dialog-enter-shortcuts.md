---
'@rcarls/rc-select': patch
---

Keep the single-select dialog open when TalkBack sends Alt+Enter after
clicking the trigger. The dialog list now passes Alt+Enter, Control+Enter
and Meta+Enter through to shortcut handlers. Enter still commits the
staged option and returns focus to the trigger.
