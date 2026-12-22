---
'@rcarls/rc-textarea': patch
'@rcarls/rc-webcomponents': patch
---

Preserve existing plain editor text nodes when native input already matches the
committed value. This avoids redundant text deletion and insertion announcements
from assistive technology when an input method commits composition.
