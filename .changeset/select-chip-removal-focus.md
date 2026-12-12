---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

Removing a selected value's chip by click or tap keeps focus in the control. Focus moves to the
nearest remaining chip, or to the field when no chips remain, instead of falling to the page,
where a screen reader followed it.
