---
'@rcarls/rc-chip': patch
'@rcarls/rc-combobox': patch
'@rcarls/rc-common': patch
'@rcarls/rc-select': patch
'@rcarls/rc-slider': patch
---

Preserve native select choices made before enhancement, without adopting the
browser's fallback first option when no option is marked selected. Keep chip state synchronized
after moving between forms, and refresh a slider when its replacement external form
resets. FormResetController can follow a control's current form owner within its tree.
Clarify when the combobox dialog emits a selection change.
