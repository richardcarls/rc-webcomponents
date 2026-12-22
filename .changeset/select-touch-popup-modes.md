---
'@rcarls/rc-select': minor
'@rcarls/rc-combobox': minor
---

**Breaking:** `popup-mode` defaults to the new `auto`, which picks the
popover for a mouse or touchpad. On a touch screen, matched by the exported
`TOUCH_POINTER_QUERY` (`(pointer: coarse), (hover: none)`), it picks the
native select for a single `rc-select`, and the dialog for a multiple
`rc-select` and for `rc-combobox`. The hover test covers Firefox for
Android, which reports a fine pointer when the touch screen also lists a
stylus. The new `native` mode on `rc-select` leaves the slotted
select visible and in charge, with its own picker, and mirrors its changes
to `value` and `rc-select-change`. `rc-combobox` has no `native` mode and
uses `dialog` instead.

An explicit `popup-mode="popover"` on `rc-select` logs a development
warning: its select-only combobox trigger is skipped by TalkBack in Firefox
for Android. `rc-combobox`'s popover keeps an editable input, so it doesn't
warn.

Migration: to keep the popover on touch devices, set
`popup-mode="popover"`. Code that assumed a shadow trigger on touch should
handle `native` mode, where `focus()` targets the native select.
