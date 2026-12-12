---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

Removing a chip from the field in dialog mode no longer throws while the
dialog is closed, so the value is removed cleanly and focus moves to the
nearest remaining chip or the trigger.
