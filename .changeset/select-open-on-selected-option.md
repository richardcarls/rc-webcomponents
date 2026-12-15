---
'@rcarls/rc-select': patch
---

`rc-select` opens its popover with the selected option active, or the
first option when nothing is selected, whether a click, a tap, Enter,
Space, or Down Arrow opened it. Previously a click left no active option,
so the first Down Arrow landed on the first option, and Down Arrow skipped
past the selected one.
