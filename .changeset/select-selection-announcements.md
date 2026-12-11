---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

A screen reader announces "Banana, selected" or "Banana, not selected" when Space toggles an
option in a multiple-select popup, when Enter stages one from a dialog's search field, and
"Banana, not selected" when a chip removes it. In dialog mode the announcement comes from inside
the dialog, so it isn't silenced behind the modal. Translate the new `rc-select` messages
`optionSelected` and `optionNotSelected`; until then they are spoken in English.
