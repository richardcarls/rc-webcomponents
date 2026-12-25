---
'@rcarls/rc-common': patch
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
'@rcarls/rc-pagination': patch
'@rcarls/rc-bar-chart': patch
'@rcarls/rc-data-table': patch
---

A single-choice select dialog no longer says "Banana, selected" after an arrow
key already moved to and spoke the selected option. Status messages now leave
the page after five seconds, so screen reader users don't come across an old
one when they move past the component.
