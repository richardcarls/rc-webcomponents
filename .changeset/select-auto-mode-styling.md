---
'@rcarls/rc-select': patch
'@rcarls/rc-theme-material': patch
'@rcarls/rc-theme-substrate': patch
'@rcarls/rc-theme-tailwind': patch
---

Theme dialog styles now apply when `popup-mode="auto"` picks the dialog on a
touch device; they had required the `popup-mode="dialog"` attribute. In
native mode, the select takes the trigger's border, padding, background,
color and font tokens, so it matches the field it sits in.
