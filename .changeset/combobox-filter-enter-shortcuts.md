---
'@rcarls/rc-combobox': patch
---

Keep the combobox open when TalkBack forwards Alt+Enter after focusing
the filter. The filter now passes Alt+Enter, Control+Enter and Meta+Enter
through to shortcut handlers. Plain Enter still selects a match.
