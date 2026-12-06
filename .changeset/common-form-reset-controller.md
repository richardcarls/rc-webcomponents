---
'@rcarls/rc-common': minor
---

Add `FormResetController`, which calls back after an uncanceled form reset has
restored a wrapped native control. `nativeLabelText()` skips `aria-hidden`
content and accepts a subtree to exclude, such as the wrapper host.
