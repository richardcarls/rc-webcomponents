---
'@rcarls/rc-combobox': patch
'@rcarls/rc-theme-win31': patch
---

The combobox input is padded into half the field's block padding, with a matching negative
margin, so focus outlines clear its text without moving anything. The Win31 theme keeps its own
input padding and layout.
