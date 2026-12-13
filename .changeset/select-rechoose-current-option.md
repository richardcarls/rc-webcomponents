---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

Choosing the selected option again in a single `rc-select` keeps it, as a
native select does, instead of clearing the value. When the value doesn't
change, no `input`, `change`, or `rc-select-change` event fires. Switching
a multiple select to `native` mode now keeps focus on the control.
