---
'@rcarls/rc-tooltip': minor
'@rcarls/rc-common': minor
'@rcarls/rc-select': patch
---

`rc-tooltip` now opens above its trigger on a touch screen and below it
elsewhere. `placement` defaults to `auto`, a new value. Set
`placement="block-end"` to keep it below everywhere.

The tooltip is centered on its trigger again in browsers where it was centered
on the page. Centered popups placed above or to the left also land correctly in
browsers without anchor positioning, where the gap to the trigger is no longer
doubled. `rc-common` exports `TOUCH_POINTER_QUERY`,
which `rc-select` still exports.
