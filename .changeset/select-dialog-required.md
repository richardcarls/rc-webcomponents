---
'@rcarls/rc-select': minor
'@rcarls/rc-combobox': minor
---

Screen readers now say when a `required` select or combobox is required in
dialog mode. The trigger is a button there, which can't have `aria-required`,
so it gets a description. Translate it with the new `required` message.

Consumers implementing the full `RCSelectMessages` or `RCComboboxMessages`
interface must supply `required`. Partial catalog entries remain valid.
