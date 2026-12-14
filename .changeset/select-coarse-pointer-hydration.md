---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

A server-rendered `rc-select` or `rc-combobox` hydrates correctly on a touch
device. The first client update resolves `popup-mode="auto"` and
`display="auto"` as the server did, then the next update applies the
device's coarse pointer.
