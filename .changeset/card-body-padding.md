---
'@rcarls/rc-card': minor
'@rcarls/rc-theme-material': minor
'@rcarls/rc-theme-substrate': minor
'@rcarls/rc-theme-tailwind': minor
'@rcarls/rc-theme-win31': minor
---

**Breaking:** `rc-card` pads its body once instead of padding each body child.
`[part='body']` is now a grid with `--rc-card-body-padding-*` around all body
content and a new `--rc-card-body-gap` (default `1em`) between children, so
loose children no longer stack two paddings and text nodes are padded. Body
children keep their own boxes and lose their UA block margins; author margins
add to the gap. An empty body takes no space, and the card matches
`:state(empty-body)`. The themes' CSS-only `.rc-card` spaces its children with
`--rc-card-body-gap` instead of `--rc-card-actions-gap`.

Migration: a body child that relied on the card's padding inside its own
background or border needs its own padding. Drop wrappers added only to avoid
the doubled spacing, and set `--rc-card-body-gap` where `1em` doesn't fit.
