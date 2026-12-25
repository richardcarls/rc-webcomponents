---
'@rcarls/rc-data-table': patch
---

Header buttons sort again for TalkBack users in Firefox for Android, where a
double-tap on a sortable header did nothing. The element now listens for clicks
on the header controls and no longer on itself. A click handler of your own on
an element around the table still has the same effect in Firefox.
