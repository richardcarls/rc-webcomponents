---
'@rcarls/rc-combobox': patch
---

In dialog mode the whole combobox field is the focusable control, as in `rc-select`, so a screen
reader's focus outline covers the field rather than only its text. The field keeps its `anchor`
part, so theme styles still apply.
