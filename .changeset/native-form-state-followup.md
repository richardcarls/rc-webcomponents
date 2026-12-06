---
'@rcarls/rc-chip': patch
'@rcarls/rc-combobox': patch
'@rcarls/rc-common': patch
'@rcarls/rc-select': patch
'@rcarls/rc-slider': patch
---

Preserve live native select choices during enhancement. Keep chip state synchronized
after moving between forms, and refresh a slider when its replacement external form
resets. FormResetController can follow a control's current form owner within its tree.
Clarify when the combobox dialog emits a selection change.
