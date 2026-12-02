---
'@rcarls/rc-bar-chart': minor
'@rcarls/rc-webcomponents': minor
'@rcarls/rc-react': minor
'@rcarls/rc-theme-material': minor
'@rcarls/rc-theme-substrate': minor
'@rcarls/rc-theme-tailwind': minor
'@rcarls/rc-theme-win31': minor
---

Adds `rc-bar-chart`, which draws a native `<table>` as a single-series column chart. Each body
row is one bar: a row header for the category, a value as a `<data>` element or plain number,
and further cells shown as details. `data-rc-partial` marks a growing value, an empty value
leaves a gap, and a direct-child `<datalist>` draws labeled reference lines. The axis rounds
to clean ticks unless `max` is set, and tick labels follow the element's locale. The table
stays in the accessibility tree as the chart's data, and the chart region reads each bar
aloud with the arrow keys, Home, and End. The aggregate, the React wrappers, and all four
themes cover it.
