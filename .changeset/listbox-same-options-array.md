---
'@rcarls/rc-listbox': patch
'@rcarls/rc-common': patch
'@rcarls/rc-combobox': patch
---

Enter now selects the highlighted combobox option after typing a filter. Assigning the same
array to `rc-listbox`'s `options` again no longer rebuilds the option elements; to change the
list, assign a new array.
