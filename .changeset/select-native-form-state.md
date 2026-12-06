---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

Preserve native form eligibility and selection when the multiple-select picker
guard is active. Disabled controls stay out of submissions, reset synchronizes
selection without emitting a change event, and wrapping labels supply their text
without including option names, slotted indicators, or hidden content. An
unlabeled trigger's name follows later placeholder and language changes.
