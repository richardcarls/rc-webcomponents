---
'@rcarls/rc-markdown-editor': patch
---

Fix losing the last rich text edit when a form is submitted within 150 ms of it.
The native textarea now updates when focus leaves the editor and before the form's
data is read.
