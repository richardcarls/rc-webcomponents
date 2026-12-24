---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

A failed submit now moves focus to a required `rc-select` or `rc-combobox` with
nothing chosen, and the browser shows its message there. Before, the form
stayed put with no explanation.
