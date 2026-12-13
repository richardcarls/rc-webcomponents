---
'@rcarls/rc-select': minor
---

**Breaking:** a single `rc-select` now lists an `<option value="">` as a
choice, as the native picker does. Choosing it clears `value` to `''`, and
the trigger shows the option's text, falling back to `placeholder` when the
option has none. A `disabled` empty option is shown but can't be chosen. A
`hidden` option, or an empty option without text, isn't listed.

A multiple select no longer counts an empty-value option marked `selected`.
It used to keep it in `selectedValues` and submit it while the list hid it.
Now it drops the selection, so the form no longer submits `''`.

Migration: to keep an empty option as a placeholder only, mark it `hidden`
or leave its text empty and set `placeholder`. Remove any `''` handling a
multiple select's form data relied on.
