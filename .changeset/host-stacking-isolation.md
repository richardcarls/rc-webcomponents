---
'@rcarls/rc-app-bar': patch
'@rcarls/rc-button': patch
'@rcarls/rc-card': patch
'@rcarls/rc-chip': patch
'@rcarls/rc-field': patch
'@rcarls/rc-meter': patch
'@rcarls/rc-navigation-bar': patch
'@rcarls/rc-navigation-rail': patch
'@rcarls/rc-page-turner': patch
'@rcarls/rc-progress': patch
'@rcarls/rc-range-slider': patch
'@rcarls/rc-slider': patch
'@rcarls/rc-splitter': patch
'@rcarls/rc-virtual-canvas': patch
'@rcarls/rc-webcomponents': patch
---

Components that stack their own parts with `z-index` now isolate their host, so those
layers stay inside the element instead of painting over page content. A navigation rail's
links, a button's state layer, or a slider's thumb no longer cover a sticky header at the
same `z-index`. Page-level layers (`rc-fab`, `rc-fab-menu`, `rc-snackbar`) and popups keep
stacking against the page.
