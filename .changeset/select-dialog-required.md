---
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

Screen readers now say when a `required` select or combobox is required in
dialog mode. The trigger is a button there, which can't have `aria-required`,
so it gets a description. Translate it with the new `required` message.
