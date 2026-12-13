---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

`rc-select` renders on the server again; it no longer reads the pointer
media query there. A server-rendered select now shows its selection after
hydration. Pages that morph the DOM should give a single `rc-combobox` an
`<option value="">` so an empty selection stays empty after a morph.
