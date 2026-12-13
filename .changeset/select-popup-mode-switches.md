---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

Fix `rc-select` after a switch out of `native` mode, when the popover listbox
had no options. Switching into or out of `native` mode keeps focus on the
control, and `disabled` on the host now disables the native select in
`native` mode. A dialog-mode opener with no label, placeholder, or selection
is named "Options" again.
