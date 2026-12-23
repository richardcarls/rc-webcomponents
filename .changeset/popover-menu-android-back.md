---
'@rcarls/rc-popover': patch
'@rcarls/rc-menu-button': patch
'@rcarls/rc-adaptive-menu': patch
---

Android's Back button closes an open popover panel, menu button menu or adaptive menu overflow and
returns focus to the trigger instead of leaving the page. This uses `CloseWatcher` where the
browser has it.
