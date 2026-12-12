---
'@rcarls/rc-select': minor
'@rcarls/rc-combobox': minor
'@rcarls/rc-theme-material': minor
'@rcarls/rc-theme-substrate': minor
'@rcarls/rc-theme-tailwind': minor
'@rcarls/rc-theme-win31': minor
---

**Breaking:** in dialog mode, `rc-select` and `rc-combobox` open the dialog
from a `<button aria-haspopup="dialog">` named by the field label and the
selection summary, instead of a select-only `role="combobox"` that
TalkBack in Firefox for Android skips. Without chips, the button is the whole field
and carries the `trigger` part (`anchor` in `rc-combobox`). With chips, they
sit beside the button in the field: `rc-select`'s `trigger` part is that
field box and the new `trigger-button` part is the button, and
`rc-combobox`'s `input` part is the button. `rc-combobox` now honors `display` in dialog mode, so `auto` shows
the compact summary on touch devices. The field box shows focus with
`:focus-within`, in the base styles and in the themes.

Migration: replace `rc-select::part(trigger):focus-visible` with
`rc-select::part(trigger):focus-within`. Rules that targeted dialog mode's
`rc-combobox::part(anchor)` as the focused control should use
`::part(input)` for the button.
