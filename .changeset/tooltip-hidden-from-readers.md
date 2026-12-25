---
'@rcarls/rc-tooltip': patch
---

Open `rc-tooltip` content is no longer a separate stop for screen readers. They
still read it as the trigger's description. The content now has `aria-hidden="true"`
while open, so tests that find it with `getByRole('tooltip')` need
`{ includeHidden: true }` or the equivalent option.
