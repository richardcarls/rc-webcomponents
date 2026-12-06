---
'@rcarls/rc-slider': patch
---

Apply explicit slider constraints to the native range input and report its
sanitized value. Preserve native values and labels through form reset, support
continuous steps without throwing, and follow writing mode and language in the
enhanced slider. Page Up and Page Down move a tenth of the range when `step` is
`any`, and the value display no longer groups digits, so years read `2024`.
