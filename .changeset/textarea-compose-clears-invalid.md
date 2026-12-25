---
'@rcarls/rc-textarea': patch
---

After a failed submit, `rc-textarea` clears its error at the first letter typed
on a phone keyboard. The error used to stay until the whole word was finished,
and screen readers repeated it. If composition is canceled or an input listener
sets a custom error, the editor reflects the final validity of the native textarea.
