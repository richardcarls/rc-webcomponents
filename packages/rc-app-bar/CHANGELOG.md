# @rcarls/rc-app-bar

## 0.8.0

### Minor Changes

- d068aa5: **Breaking:** `rc-app-bar` no longer writes `data-scrolled`, `data-collapsed`, or
  `data-hidden`. Select the existing `:state(scrolled)`, `:state(collapsed)`, and
  `:state(hidden)` custom states instead.

  Migration: replace `rc-app-bar[data-collapsed]` with
  `rc-app-bar:state(collapsed)`, and likewise for the other two states.

- 6fef402: Reflected properties no longer write their default values to the host. An
  element without an `orientation`, `variant`, `placement`, or similar attribute
  now carries none until the property changes, and removing the attribute
  restores the default instead of leaving the property `null`. Pages updated by
  DOM morphing, such as Turbo, Livewire, htmx, or Blazor enhanced navigation, no
  longer lose those properties when the server markup omits them.

  `rc-common` adds `includeDefaults()`, which puts `useDefault` properties back
  into the first update's changed map.

  Breaking changes:

  - CSS that selected a default value, such as `rc-toolbar[orientation='horizontal']`,
    no longer matches an element that omits the attribute. Select the
    non-default value instead, or use `:not([orientation='vertical'])`.
  - `rc-segmented-button` no longer reflects `value`, and `rc-menu-button` and
    `rc-fab-menu` no longer reflect `placement`. Both attributes still set the
    property.
  - `rc-markdown-editor` replaces the `toolbar` property, which defaulted to
    `true`, with `hideToolbar` (`hide-toolbar`). Replace `.toolbar=${false}`
    with the `hide-toolbar` attribute.

### Patch Changes

- bca754a: An expanded `rc-app-bar` sizes its title row to the title while fully expanded and uses the
  measured size only to animate a collapse. Expanding from collapsed, or switching to `expanded`
  before the title could be measured, no longer paints the bar at its compact height for a frame,
  which pushed the content below it down.
- ed06a45: While an expanded `rc-app-bar` collapses, its title row slides up under the leading and trailing
  actions instead of over them, so a back button or action stays tappable partway through the
  collapse.
- 9fa2d35: Components no longer let their internal `z-index` layers stack against the page, so a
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
- 3c0b1f6: Elements write their attributes again after a DOM morph removes them. Turbo
  page refreshes, Livewire, htmx, and Blazor enhanced navigation diff the live DOM
  against server markup, which removed each element's default `role`,
  `tabindex`, ARIA state on native children, state attributes such as
  `has-label`, and the styles that hide a wrapped native control.

  `rc-common` adds `MorphRecoveryController`, which watches an element's host and
  light DOM for those attributes being removed and re-runs the element's sync.

- 3f21c58: Server-rendered elements now hydrate to the same shadow DOM a client render produces. The
  elements that read native children, slotted content, or slot-derived state while rendering
  use `HydrationController`: their first client update matches the server markup, and a
  second update applies the real state. Every element except `rc-textarea` and the internal
  `rc-editor-toolbar` is verified by a per-package server-render fixture.

  `@rcarls/rc-webcomponents/hydrate-support` loads Lit's hydration support; import it before
  any element definition on a server-rendered page.

  `rc-page-turner` no longer throws when inserted markup connects it before its pages upgrade.

- e00df90: Every element now renders with Lit's server renderer (`@lit-labs/ssr`), and shadow-DOM
  elements render a declarative shadow root. Elements no longer create observers in
  constructors or read the DOM, inline styles, or ancestors while rendering on a server.

  `rc-common` adds `setServerLocale()`, the UI language elements use while rendering on a
  server, and `HydrationController`, which lets an element that reads its light DOM while
  rendering hydrate a server-rendered shadow root to the same result a client render gives.
  `rc-progress` uses it.

- aca4b5b: Every custom event these elements dispatch is now declared in `HTMLElementEventMap`, so
  `addEventListener('rc-select-change', ...)` and similar calls receive a typed `CustomEvent`.
  `rc-menu`, `rc-splitter`, and `rc-textarea` export the detail types they were missing:
  `RCMenuCloseEvent`, `RCSplitterChangeEvent`, `RCTextareaChangeEvent`, and
  `RCTextareaSelectEvent`.
- Updated dependencies [7efb2b2]
- Updated dependencies [e233d25]
- Updated dependencies [38f5100]
- Updated dependencies [f42051e]
- Updated dependencies [7663825]
- Updated dependencies [8aa7299]
- Updated dependencies [aebaedd]
- Updated dependencies [2a499c0]
- Updated dependencies [a7e0741]
- Updated dependencies [e9b9af4]
- Updated dependencies [362f44f]
- Updated dependencies [37f6f2e]
- Updated dependencies [b9fd59d]
- Updated dependencies [6c3a2d1]
- Updated dependencies [3c0b1f6]
- Updated dependencies [b88d260]
- Updated dependencies [9723b63]
- Updated dependencies [f13e8db]
- Updated dependencies [f8bc3ec]
- Updated dependencies [de4a86e]
- Updated dependencies [0722bd9]
- Updated dependencies [6fef402]
- Updated dependencies [55f3ab3]
- Updated dependencies [d6bc571]
- Updated dependencies [45785ec]
- Updated dependencies [429a0c1]
- Updated dependencies [ea64bd7]
- Updated dependencies [ccdf1cf]
- Updated dependencies [2aedabf]
- Updated dependencies [3f21c58]
- Updated dependencies [e00df90]
- Updated dependencies [9a05625]
  - @rcarls/rc-common@0.8.0

## 0.7.0

### Minor Changes

- 8d6edf2: With `scroll-behavior="hide"`, `rc-app-bar` now publishes read-only geometry onto its scroll
  target: `--rc-app-bar-block-size`, its measured block size, and
  `--rc-app-bar-visible-block-size`, the same value or `0px` while hidden. Hiding only translates
  the bar, so a layout can now give its space back: stack the bar over the scroll container,
  reserve the block size as the container's block-start padding and scroll padding, and pin
  sticky content at the visible size minus the block size, since sticky offsets are measured
  inside that padding. The bar removes both values when it stops hiding, changes
  target, or disconnects.

  The Material design guide documents this recipe and the compact-height patterns for landscape
  phones: app bars that hide on scroll, side sheets instead of modal bottom sheets, full-screen
  task dialogs, media capped by the pane's height, and single-row sticky chips.

- 079e025: Standardize component styling contracts for the breaking 0.7 release.

  BREAKING CHANGE: Rename the Markdown editor's `--rme-*` properties to
  `--rc-markdown-editor-*`, `--rc-app-bar-background` to `--rc-app-bar-bg`,
  `--rc-textarea-radius` to `--rc-textarea-border-radius`, the transfer-list
  `--rc-transfer-list-panel-*` properties to `--rc-transfer-list-listbox-*`,
  `--rc-chip-group-webkit-scrollbar-display` to
  `--rc-chip-group-scrollbar-display`, and `--rc-text` to `--rc-field-text`.
  Compatibility aliases are intentionally not provided.

  BREAKING CHANGE: Replace `--rc-select-chip-padding-inline` and
  `--rc-combobox-chip-padding-inline` with explicit `*-padding-inline-start` and
  `*-padding-inline-end` tokens. Generated removable chips now reserve the full
  remove target and its edge offset, so their indicator cannot overlap label text.

  Add canonical app-bar elevation, transfer-list listbox radius, and textarea
  line-action tokens. Add logical `rc-chip` inline-padding properties so themes
  can implement Material's icon-aware spacing without overriding authored child
  styles. Make `rc-field` consume the shared semantic token layer,
  and place the `rc-chip` and `rc-search-bar` light-DOM structural styles in the
  `rc-base` cascade layer so normal consumer rules override them.

  Prevent decorative, `aria-hidden` trailing list content from intercepting a
  whole-row action target, and keep segmented-list item geometry from leaking
  into nested standard lists.

  Remove unused Material navigation-rail toggle tokens and obsolete list-item
  theme tokens. Register the segmented-button private theme seam and enforce
  token ownership, documentation, removed-name, selector-budget, and cascade
  layer contracts through the component architecture audit.

- 6e548d9: Several components handle `prefers-reduced-motion: reduce` in their own
  shadow styles, outside a theme's reach, and refine it the same way the theme
  layer already does: spatial motion (`translate`, `scale`, `transform`,
  `inline-size`, `block-size`) goes fully to zero, while effects motion (color,
  opacity) shortens instead of disappearing.

  `rc-app-bar` zeros its host's hide/show `translate` but shortens the
  expanded title's fade-in. `rc-disclosure` keeps its panel's expand/collapse
  zeroed, but its summary/content backstop for a theme-added transition now
  shortens instead of zeroing it outright. `rc-list-item`'s row and
  state-layer transition only color and opacity, so the whole sweep shortens.
  `rc-fab-menu`'s popup mixes `scale` with opacity/overlay/display under one
  shared duration; reduced motion now zeros the scale and shortens the rest.
  `rc-switch`'s thumb mixes background-color with inline-size/block-size/
  transform the same way; the icons and track, which each transition only one
  kind of property, needed only the zero-or-shorten call. `rc-fab`'s
  scroll-reveal is opacity/visibility only with no time-based duration to
  shorten in its scroll-linked path, so reduced motion narrows the scroll
  window instead of collapsing it to zero; its JS-transition fallback path
  shortens the same fade rather than removing it. `rc-progress`'s determinate
  fill transition, previously unguarded under reduced motion, is now zeroed;
  its indeterminate loop, a continuous sweep with no meaningful shortened
  form, stays fully stopped rather than shortened.

### Patch Changes

- 6f1df83: A bar with `scroll-behavior="hide"` now hides or reveals only after its scroll target travels
  `hide-distance` (32px by default) in one direction. It used to reveal on any upward scroll, so a
  1px reversal while reading or as a fling settled brought it back. Near the top it still always
  shows. A hidden bar reveals itself when focus moves into it and stays visible until focus leaves.
- b0a63ef: Calculate expanded app-bar collapse progress in the bar's CSS coordinate space
  when its scroll target and the bar have different effective CSS zoom.
- 5c006de: Ship component CSS minified. Package builds now run the CSS in Lit `css` styles
  and light-DOM structural styles through Lightning CSS, removing comments and
  whitespace while keeping source maps that resolve to each template. Rendered
  styles are unchanged.

  `@rcarls/rc-common` adds `cssText`, an identity tag that marks a plain CSS
  string for minification. `rc-chip`, `rc-disclosure`, and `rc-accordion` now
  depend on `@rcarls/rc-common` for it.

- a6553ff: Batch layout sampling into a shared animation-frame read phase so mounting a
  large component route no longer alternates forced layout reads with component
  writes. Closed anchored popups now skip placement work until they open, while
  scroller boundaries, carousel positioning, flow state, and opted-in initial
  scroll observation settle before the next paint.

  Add `RafScheduler.schedulePhased()`, live `AnchorController.disabled` getters,
  and the `ScrollObserverController.initialEvaluation` timing option.

- Updated dependencies [e3dfa59]
- Updated dependencies [50d5610]
- Updated dependencies [9ee769c]
- Updated dependencies [1179f24]
- Updated dependencies [595fe37]
- Updated dependencies [38cd00c]
- Updated dependencies [5c006de]
- Updated dependencies [a6553ff]
- Updated dependencies [2205478]
- Updated dependencies [4341311]
- Updated dependencies [899bb5e]
- Updated dependencies [25fcfe0]
- Updated dependencies [51f6403]
- Updated dependencies [9caca6b]
- Updated dependencies [b764a3c]
- Updated dependencies [54d9ead]
- Updated dependencies [b9175e9]
- Updated dependencies [c8b762b]
- Updated dependencies [55e1e7f]
- Updated dependencies [f1ca82d]
- Updated dependencies [b87f27b]
- Updated dependencies [32ebead]
- Updated dependencies [bfefedd]
- Updated dependencies [c130173]
- Updated dependencies [11680b6]
- Updated dependencies [223d36c]
- Updated dependencies [7b91a44]
- Updated dependencies [aa04ead]
- Updated dependencies [ac65b5b]
- Updated dependencies [afcfef8]
- Updated dependencies [11ef1ad]
  - @rcarls/rc-common@0.7.0

## 0.6.0

### Minor Changes

- b6f52a2: Change the default `slot="center"` layout: it now fills the flexible space
  between leading and trailing, capped by the new
  `--rc-app-bar-center-max-inline-size` before it centers within available
  space instead of continuing to stretch, rather than always mirroring the
  leading/trailing edges to stay exactly viewport-centered. Add the new
  `center-symmetric` attribute to keep the previous behavior (exact
  viewport-centering regardless of asymmetric leading/trailing widths).

### Patch Changes

- b6f52a2: Defer app-bar layout measurements to animation frames, group geometry reads
  before style writes, and remeasure when symmetric centering changes live.
- Updated dependencies [6683eb9]
- Updated dependencies [ee7ba6c]
- Updated dependencies [30eb232]
  - @rcarls/rc-common@0.6.0

## 0.5.0

### Minor Changes

- d440edc: Add `--rc-app-bar-title-start-padding`, applied only when the leading slot is
  empty. Per the M3 Top App Bar spec, a headline with no navigation icon should
  align with the start margin of the content below the bar, not the bar's own
  edge padding (which is calibrated for the leading icon button's touch
  target). Defaults to `0px` (no behavior change for existing consumers).

### Patch Changes

- Updated dependencies [4ae2ef0]
- Updated dependencies [689340c]
  - @rcarls/rc-common@0.5.0

## 0.4.2

### Patch Changes

- @rcarls/rc-common@0.4.2

## 0.4.1

### Patch Changes

- @rcarls/rc-common@0.4.1

## 0.4.0

### Patch Changes

- 468e009: Document `variant`, `scroll-behavior`, `scroll-target`, and `scroll-threshold`
  attributes, and note the `data-scrolled`/`data-collapsed`/`data-hidden` and
  `:state()` environment-driven output convention in the class JSDoc.
- Updated dependencies [e57277f]
- Updated dependencies [ccca8e2]
- Updated dependencies [037b1b3]
  - @rcarls/rc-common@0.4.0

## 0.3.2

### Patch Changes

- Updated dependencies [88b4086]
  - @rcarls/rc-common@0.3.2

## 0.3.1

### Patch Changes

- @rcarls/rc-common@0.3.1

## 0.3.0

### Changed

- Update package metadata, README intro, and docs links.

### Fixed

- Defer layout measurements to the next animation frame to avoid measurement loops.

### Dependencies

- Sync internal dependencies to 0.3.0.

## 0.2.0

### Minor Changes

- Add rc-app-bar with headless grid layout, dual-mode scrolled state, and pinned/collapse/hide scroll behavior. Align strict TypeScript configuration, add dialog feature detection, and prepare all packages for public npm release with provenance publishing.

### Patch Changes

- @rcarls/rc-common@0.2.0
