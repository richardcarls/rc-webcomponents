---
'@rcarls/rc-combobox': patch
---

`rc-combobox` keeps the active option when an `input` event repeats the
current text, as an Android keyboard does when it re-composes the word
before an arrow key. Typing the selected option's label again no longer
narrows the list to that option.
