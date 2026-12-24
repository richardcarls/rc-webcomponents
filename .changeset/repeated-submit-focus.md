---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
'@rcarls/rc-textarea': patch
---

In Firefox, every failed submit now moves focus to an invalid `rc-select`,
`rc-combobox` or `rc-textarea`, and the browser's message closes when focus
leaves. The native control gets a `blur` event at that point.
