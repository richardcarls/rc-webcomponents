---
'@rcarls/rc-common': patch
'@rcarls/rc-select': patch
'@rcarls/rc-combobox': patch
---

Android's Back button closes an open select or combobox popover list instead of leaving the
page. `PopoverController` takes an `onCloseRequest` callback and watches for close requests with
`CloseWatcher` while the popup is open.
