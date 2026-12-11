---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

After a tap selects an option and closes a popover list, the control is blurred and focused again
two frames later, so TalkBack's focus returns to it instead of falling to a container. Code
listening for `focus` and `blur` on the control sees this pair after a pointer selection.
Keyboard selection is unchanged.
