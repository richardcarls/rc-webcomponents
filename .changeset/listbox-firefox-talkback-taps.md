---
'@rcarls/rc-common': patch
'@rcarls/rc-listbox': patch
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

A TalkBack double-tap on a listbox option in Firefox for Android now selects it and keeps focus in
the control. Firefox sends that tap as a mouse click with no pointer events. A click that doesn't
end a pointer gesture activates an option, and a `mousedown` on an option in a list that can't
take focus no longer moves focus to the page.
