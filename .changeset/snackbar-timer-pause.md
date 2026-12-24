---
'@rcarls/rc-snackbar': patch
'@rcarls/rc-webcomponents': patch
---

`rc-snackbar`'s auto-close timer now runs only while the pointer and focus are outside the
snackbar. It starts over with the full duration when they leave, so a message doesn't close while
someone is using it.
