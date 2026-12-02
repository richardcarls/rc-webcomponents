---
'@rcarls/rc-app-bar': patch
'@rcarls/rc-button': patch
'@rcarls/rc-card': patch
'@rcarls/rc-chip': patch
'@rcarls/rc-list': patch
'@rcarls/rc-meter': patch
'@rcarls/rc-navigation-bar': patch
'@rcarls/rc-navigation-rail': patch
'@rcarls/rc-page-turner': patch
'@rcarls/rc-progress': patch
'@rcarls/rc-range-slider': patch
'@rcarls/rc-slider': patch
'@rcarls/rc-splitter': patch
'@rcarls/rc-theme-material': patch
'@rcarls/rc-virtual-canvas': patch
'@rcarls/rc-webcomponents': patch
---

Components no longer let their internal `z-index` layers stack against the page, so a
navigation rail's links, a card's footer, or a slider's thumb no longer cover a sticky header
at the same `z-index`. Single controls (`rc-button`, `rc-chip`, `rc-meter`, `rc-progress`,
`rc-slider`, `rc-range-slider`) and `rc-page-turner` isolate their host. Cards, navigation,
splitters, and `rc-virtual-canvas` layer their parts in tree order instead, so author content
stays outside any stacking context and a popup there that falls back to fixed positioning,
without the top layer, still opens over later page content. `rc-card` renders its state layer
before the footer. The expanded `rc-app-bar` keeps its title under its actions inside the bar.
The Material field draws its active indicator as `::part(field)::before`, so the label and
group legend no longer need a `z-index`.
`rc-list` contains the lifted row's layer only during reordering, so fallback popups
can open over neighboring rows at rest.
