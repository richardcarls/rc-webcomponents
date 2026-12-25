---
'@rcarls/rc-combobox': patch
---

TalkBack now announces the new text after a tap picks an option in `rc-combobox`,
instead of only its last few letters. When a pick changes the input's text, its
`blur` and `focus` pair comes a quarter of a second later.
