---
'@rcarls/rc-combobox': patch
'@rcarls/rc-common': patch
'@rcarls/rc-listbox': patch
'@rcarls/rc-select': patch
---

Preserve a combobox's selection when tabbing through without typing and restore its label when
dismissing the popup. Preserve the keyboard target when options reorder, focus multiple selects
from their native labels, and keep ignored pointer gestures from changing subsequent keyboard focus.
