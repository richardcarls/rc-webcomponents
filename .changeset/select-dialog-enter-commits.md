---
'@rcarls/rc-select': minor
'@rcarls/rc-combobox': minor
---

**Breaking:** picking an option in a single `rc-select` or `rc-combobox`
dialog commits it and closes the dialog, as the native picker does. Tap,
click, and Enter pick an option. Space also picks in the focused select
listbox. In the editable combobox filter, Space enters text. Arrow keys in
the `rc-select` list only
move the choice, and Escape or the cancel button discards it. Creating an
option in a single `rc-combobox` dialog also commits it. A multiple dialog
still stages its options until Done.

Migration: a single dialog has no Done button, so its `dialog-actions` and
`dialog-confirm` parts are gone. Remove any test step or script that clicks
`dialog-confirm` after a single choice.
