---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

Enter in a single `rc-select` or `rc-combobox` dialog commits the active
option and closes the dialog, as Done does. A multiple dialog still stages
the option and stays open.
