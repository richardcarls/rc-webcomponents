---
'@rcarls/rc-select': minor
'@rcarls/rc-combobox': patch
---

**Breaking:** a single `rc-select` with no option marked `selected` now keeps
the browser's fallback first option, as a native select does, so `value`
matches the submitted form data. It used to start empty and show the
placeholder while the form still submitted the first option. Clearing the
value now leaves the native select with no selection, or selects its
`<option value="">`. `rc-combobox` still starts empty and no longer submits
the first option.

Migration: to start a single select empty and show the placeholder, put an
`<option value="">` first, or set `value` or `defaultValue` to `''`.
