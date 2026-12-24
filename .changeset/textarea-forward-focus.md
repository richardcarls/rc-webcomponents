---
'@rcarls/rc-textarea': patch
---

Focus that reaches the native textarea inside `rc-textarea`, such as after a
failed submit, now moves to the editor. Before, text typed there was lost.
