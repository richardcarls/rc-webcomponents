---
'@rcarls/rc-common': patch
'@rcarls/rc-dialog': patch
'@rcarls/rc-bottom-sheet': patch
---

The resize grip added when there is no handle now sits on the edge or corner
set by `resize-origin`, so an `rc-bottom-sheet` has it at the top instead of
the bottom corner. The sheet shows the grip while it has keyboard focus. It
stays last in the tab order when content is added later.
