---
'@rcarls/rc-range-slider': minor
---

**Breaking:** the two native range inputs are now the focusable, accessible
sliders. The shadow thumbs are visual only, so they no longer have
`role="slider"`, `tabindex`, or `aria-*` attributes. Screen reader gestures that
adjust a slider now work.

Migration: query, focus, and label the `<input type="range">` children instead of
the shadow thumbs. Replace `::part(thumb):focus` and `::part(thumb):focus-visible`
with `::part(thumb):focus-within`. The component now sets `slot` on both inputs and
no longer sets `data-rc-range-slider-reflector`. The inputs report the full range,
not the other thumb's value, as their limits.

Keyboard changes now also fire `rc-range-slider-change`.
