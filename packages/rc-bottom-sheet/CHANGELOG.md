# @rcarls/rc-bottom-sheet

## 0.8.0

### Minor Changes

- 1fb491b: A swipe on `rc-bottom-sheet` now settles at the next snap point beyond the
  release in its direction instead of the first or last point. A short swipe can
  settle at the middle point of a three-point sheet, while a longer swipe released
  beyond it can reach the final point. Sheets with two snap points behave as before.
- 7127f26: Activating an `rc-bottom-sheet` resize handle without dragging it, with a click,
  tap, Enter, or Space, now moves the sheet to the next snap point. It continues in
  the direction the sheet last moved and turns back at the first or last point, as
  Material's drag handle does. `rc-bottom-sheet-snap` reports these moves with the
  new `trigger: 'activate'`.

  **Migration:** a consumer that already steps the sheet from its own handle click
  handler should either drop that handler and react to `rc-bottom-sheet-snap`
  instead, or call `preventDefault()` in a click listener on the handle itself so
  the sheet leaves the click alone. Without one of those, each click steps twice.

- 1edc005: Add `persistent` to `rc-bottom-sheet` for a standard sheet that stays on screen. At its lowest snap point the sheet is collapsed and shown while its inner `<dialog>` stays closed, so it never captures Escape or the system back button. Above that point its `<dialog>` is open and non-modal, and a close request allowed by `closed-by` collapses the sheet instead of closing it, firing `rc-bottom-sheet-snap` with the new `close-request` trigger. `requestClose()` and a swipe dismiss collapse it too, after a cancelable `rc-dialog-request-close`; `close()` or `open = false` hides it, as does a close request on a sheet without `snap-points`.

  `rc-dialog` now moves an open dialog to the mode its settings call for when `modal` or `closed-by` changes, including between modal and non-modal, without firing close or toggle events.

- fae4194: An `rc-bottom-sheet` with a single snap point now pairs it with the sheet's
  natural height, its content height capped by its CSS block-size limits, as a
  second stop at index 1, so a peek can expand to fit. Drags settle at, and handle
  activation toggles between, the two. A sheet without snap points still resizes
  freely, and activating its handle does nothing.

  The new read-only `nextActivationIndex` reports the snap index that activating
  the handle moves to next, or `null`, so a consumer can label the handle with the
  direction it moves, such as "Expand" or "Collapse".

  **Migration:** a single-point sheet whose content is taller than that point now
  expands to its natural height on a drag or tap. Set `resize="none"` to keep it
  fixed at the point.

- d77e2e2: **Breaking:** `<rc-dialog>` and `<rc-bottom-sheet>` hosts are `display: contents`
  by default, set in their `@layer rc-base` styles. The host only wraps the native
  `<dialog>`, so it no longer takes a flex gap or grid cell where it is placed.
  Migration: move any margin, padding, or border set on the host to the inner
  `<dialog>`, and remove `display: contents` rules written to work around the gap.
- 2a499c0: `rc-dialog` and `rc-bottom-sheet` now extend Lit's `ReactiveElement` instead of
  `LitElement`. They rendered nothing, but Lit still kept a marker comment in the
  author's markup, and a DOM morph that removed it made the next update throw.
  `rc-editor-toolbar` now renders into a shadow root instead of its light DOM, so
  it hydrates from server-rendered markup and survives a morph.

  `rc-bottom-sheet` keeps its `closed-by="any"` and `resize="vertical"` defaults
  off the host like other reflected defaults, and `ResizeController` from
  `rc-common` puts its injected resize grip back after a morph removes it. The
  toolbar's heading select now renders the active level with the `selected`
  attribute, which a server render serializes correctly.

  Breaking changes:

  - A subclass of `RCDialog` or `RCBottomSheet` can no longer return a template
    from `render()`. Render inside the author's `<dialog>` instead.
  - Selectors that reached into `rc-editor-toolbar`, such as
    `rc-editor-toolbar rc-button`, no longer match. Use the
    `--rc-markdown-editor-toolbar-*` custom properties, which inherit into the
    toolbar.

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

- c250dcd: Enter, Space or a tap on the resize grip of an `rc-bottom-sheet` without a
  handle now moves the sheet to its next snap point, as it does on a handle.
- 2aedabf: **Breaking:** shared token defaults now have one owner, the token contract in
  `themes/token-contract.mjs`. `base.css`, component fallbacks, and the styling
  guide are generated from it.

  - Components fall back to the same defaults `base.css` declares, so a page
    without `base.css` now renders like one with it. Fallbacks that differed
    before change without `base.css`: for example, `rc-button`, `rc-field`, and
    `rc-search-bar` use a `2.25em` control block size instead of `2.5rem`,
    popups use a `0.125em` radius, and dialogs, sheets, and snackbars fade over
    `120ms`. Fallbacks that defer to native or inherited styling, such as
    `rc-button`'s `revert` background, are unchanged.
  - `base.css` no longer declares derived tokens (`--rc-border`,
    `--rc-control-radius`, the `--rc-popup-*` tokens, `--rc-motion-duration`,
    and the item type tokens). Components resolve them where they read them, so
    a theme scoped to a class or shadow host that sets only `--rc-surface` now
    reaches popups too. Migration: if your own CSS reads one of these tokens
    without a fallback, add the fallback or declare the token yourself.
  - `base.css` no longer declares `--rc-font-family: inherit`, which left the
    token unset anyway. Components still inherit the page font.
  - `--rc-item-font-family`, `--rc-item-font-size`, and `--rc-item-line-height`
    default to the shared type tokens, so menu, listbox, and adaptive-menu items
    follow a theme's `--rc-font-*` tokens unless it sets an item type scale.
  - `--rc-shadow` defaults to `0 2px 8px color-mix(in srgb, CanvasText 15%, transparent)`,
    the value components already used, which follows dark color schemes.
  - `@rcarls/rc-common` adds `rcToken()`, which reads a shared token with its
    contract default as the fallback.

- 984e712: Every component that injects light-DOM base styles now also ships them as a static
  stylesheet at `@rcarls/<package>/base.css`, and `@rcarls/rc-webcomponents` adds
  `themes/components-base.css`, which imports all of them. Linking these from a
  server-rendered page applies the structural layout before the elements upgrade. A
  `<link>` or `<style>` marked `data-rc-light-dom-base="<tag>"` (or `"all"`) also stops the
  element from injecting its runtime copy.

### Patch Changes

- 2c908e3: A handle drag that ends at its starting height no longer steps the sheet
  on the click that follows it. The tap threshold now uses the largest
  pointer displacement during the gesture, not the net height change.
- 89356e4: Correct package registration examples, native-control requirements, keyboard
  guidance, event descriptions, and CSS property defaults in the component
  documentation.
- 5467aa0: Show a detached dialog (non-modal with `closed-by="none"`, or a collapsed
  `persistent` sheet) through a new `:state(detached)` host state instead of
  inline styles, so a `display` the consumer sets on the inner `<dialog>`, such
  as `grid`, still applies.

  Browsers without `:state()` support fall back to the inline styles.

- 9a47284: `rc-dialog` keeps focus where it was when a non-modal open moves focus
  into the dialog. An expanding persistent `rc-bottom-sheet`, which reopens
  its `<dialog>` natively, no longer drops focus from its handle to the page,
  so the next key press keeps stepping through the snap points.
- 2fb11a8: `move-bounds="parent"` now keeps a dialog inside the element that contains `<rc-dialog>`. It
  measured the inline `<rc-dialog>` element itself, whose box is empty, so moving or resizing
  pushed the dialog outside its container. The bounds apply to both moving and resizing.
- 019446e: Open a non-modal `closed-by="none"` dialog or sheet without the native `<dialog>` open state. The component shows the closed `<dialog>` with inline styles instead, so the inner `<dialog>` has no `[open]` attribute; style the open surface through the host's `[open]`. Firefox for Android sends the system back button to any open `<dialog>`, even one that cannot close, which left the page unable to go back while a persistent sheet was showing.
- 55f3ab3: The resize grip added when there is no handle now sits on the edge or corner
  set by `resize-origin`, so an `rc-bottom-sheet` has it at the top instead of
  the bottom corner. The sheet shows the grip while it has keyboard focus. It
  stays last in the tab order when content is added later.
- ccdf1cf: `rc-common` adds `defineLightDomBaseStyles(name, css)`, which registers a component's
  structural light-DOM stylesheet and returns the function that installs it once per document
  or shadow root, plus `registeredLightDomBaseStyles()` for build tooling. Every component
  that injects light-DOM base styles now uses it.

  A root that already holds a stylesheet whose `data-rc-light-dom-base` attribute lists the
  component's tag, or `all`, no longer receives a second runtime copy. A server-rendered page
  can mark a linked base stylesheet that way to skip the injection.

- Updated dependencies [7efb2b2]
- Updated dependencies [1edc005]
- Updated dependencies [e233d25]
- Updated dependencies [38f5100]
- Updated dependencies [f42051e]
- Updated dependencies [7663825]
- Updated dependencies [89356e4]
- Updated dependencies [5467aa0]
- Updated dependencies [d77e2e2]
- Updated dependencies [9a47284]
- Updated dependencies [2fb11a8]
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
- Updated dependencies [019446e]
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
- Updated dependencies [984e712]
- Updated dependencies [9a05625]
  - @rcarls/rc-common@0.8.0
  - @rcarls/rc-dialog@0.8.0

## 0.7.0

### Minor Changes

- f31cca3: Add `--rc-bottom-sheet-handle-offset` to position the handle indicator within its target. It
  defaults to `50%`, which keeps the indicator centered. Set a length to keep the indicator in its
  own row at the top of a handle that also holds the sheet's title.
- ec6ebc6: Load dialog move and resize behavior on demand. `rc-dialog` now imports its
  drag and resize controllers only the first time `movable`, `move-handle`, or
  `resize` enables them, so dialogs that never move or resize, including the
  popups inside `rc-select`, `rc-combobox`, and `rc-markdown-editor`, no longer
  ship that code. The new `@rcarls/rc-dialog/geometry` entry exports
  `DialogGeometry` for subclasses that always resize; `rc-bottom-sheet` uses it,
  so its resize stays available immediately.

  Breaking changes and migration:

  - `rc-dialog` and `rc-bottom-sheet` remove `light-dismiss` / `lightDismiss`.
    Use `closed-by="any"`, which closes on Escape or a backdrop click and now
    falls back to a backdrop click listener where the browser has no native
    `closedby`.
  - `rc-bottom-sheet` now defaults `closed-by` to `any` instead of defaulting
    `light-dismiss` to true. Set `closed-by="closerequest"` to keep backdrop
    clicks from closing a sheet, or `closed-by="none"` to allow only explicit
    actions.

- 57338f5: `rc-dialog`, `rc-bottom-sheet`, and `rc-snackbar` now fade in and out through
  CSS alone, using `@starting-style` and a discrete `display`/`overlay`
  transition, driven by the shared `--rc-motion-effects-*` tokens (and
  `--rc-motion-spatial-*` for `rc-snackbar`'s slide). `showModal()`/`show()`/
  `close()` all stay synchronous, and nothing in any of the three components
  waits on the transition finishing, so a zero-duration theme or a browser
  without support for the CSS involved both degrade to an instant, fully
  correct open and close.

  `rc-dialog` and `rc-bottom-sheet` animate opacity only, not a scale or slide
  transform: both support pointer resize and read `getBoundingClientRect()` to
  compute drag deltas, and a transform is a visual effect that
  `getBoundingClientRect()` reports for as long as it's still animating,
  corrupting that measurement if a resize or drag starts during the entrance.
  `rc-snackbar` has no such feature, so it fades and slides up from the
  block-end edge it's anchored to.

### Patch Changes

- 06f195f: Resolve `snap-points` inside the sheet when each snap applies. Entries may use `calc()` and
  `var()`, including values with inner spaces, and custom properties inherited by the sheet are
  read at their current value, so a page can drive a snap point from an animated property such
  as a scroll-linked peek height.
- 12f443f: Keep `rc-bottom-sheet` docked at its block-end edge. Snapping now sets only
  the sheet's height and leaves its position to CSS, releasing the edge pins a
  drag gesture leaves inline. A viewport resize, such as a software keyboard
  opening under `interactive-widget=resizes-content`, or a containing block that
  moves after a snap no longer strands the sheet off-screen. A field that takes
  focus inside the sheet is scrolled into view within the sheet, and the sheet
  grows past its snap height and maximum block size only when scrolling cannot
  reveal the field, returning to its snap point when focus leaves. A drag now
  interrupts a running snap animation instead of being overridden by it.
- e232e9d: A `snapTo()` call made before the sheet's inner `<dialog>` is attached, as
  from a framework ref callback, now applies when the sheet opens instead of
  being dropped, so a sheet rendered open starts at the requested snap point.
- d3a91dc: Convert focus reveal distances into nested scroll container CSS pixels under
  CSS zoom so focused fields remain visible without growing the sheet.
- 5c006de: Ship component CSS minified. Package builds now run the CSS in Lit `css` styles
  and light-DOM structural styles through Lightning CSS, removing comments and
  whitespace while keeping source maps that resolve to each template. Rendered
  styles are unchanged.

  `@rcarls/rc-common` adds `cssText`, an identity tag that marks a plain CSS
  string for minification. `rc-chip`, `rc-disclosure`, and `rc-accordion` now
  depend on `@rcarls/rc-common` for it.

- 8cbc627: A non-modal dialog or sheet that is already open when it connects, through `open` or
  `default-open`, no longer takes focus from the page: native `show()` focuses the first control,
  so a standard bottom sheet rendered open with a page stole focus as soon as its content existed.
  Opening one later with `show()` still moves focus into it.
- 899bb5e: Make `rc-dialog` move and resize options reactive. Toggling `movable`,
  changing `resize`, or changing any other `move-*` or `resize-*` option after
  setup now rebuilds that behavior, so `resize="none"` turns resizing off on a
  mounted `rc-dialog` or `rc-bottom-sheet` and a later value turns it back on.
  Re-wiring the inner `<dialog>` no longer leaves stale move or resize
  controllers attached. `DragController`, `ResizeController`, and
  `DragGestureController` gain `dispose()`. Detaching a handle restores its
  focusability and inline resize styles when they still have controller-written
  values, while preserving later author edits. Active gestures cancel
  and release pointer capture when their controller is removed. `rc-fab` uses
  the new `ScrollObserverController.dispose()` for its optional scroll fallback.
- 25fcfe0: Dialogs, sheets, and their drag and resize gestures now keep their geometry under an
  ancestor's CSS `zoom`, such as an app-wide interface size set on the root. Measured boxes and
  pointer positions are viewport pixels, while a length written to an element's style is zoomed
  again, so a full-screen dialog fell short of or overflowed the viewport, a dragged bottom sheet
  lifted off its docked edge, and each snap shrank or grew the sheet. Positions and sizes are now
  converted to the element's own pixels through a new `cssZoom()` helper in `@rcarls/rc-common`.
  `rc-bottom-sheet-snap` reports `height` in the sheet's own pixels, the unit of its snap points.
- 75f1dbd: Read an ancestor CSS zoom from the inner `<dialog>` rather than the host, so a
  host styled `display: contents`, which reports no zoom, still covers the
  viewport as a fullscreen dialog and resolves percentage snap points
  correctly under an app-wide interface size.
- ac65b5b: A pointer resize now starts only after the pointer moves 8 pixels, like Android's touch slop.
  A tap on a resize handle that is also a button, such as a bottom sheet's drag handle, stays a
  click: it no longer starts a resize, settles the sheet to its nearest snap point, and fires
  resize events before the click runs.
- afcfef8: Read snap duration custom properties as CSS times. `--rc-bottom-sheet-snap-duration` and
  `--rc-splitter-snap-duration` now accept seconds as well as milliseconds, so a theme motion
  token such as `.3s` animates for 300 ms instead of finishing in a fraction of a millisecond.
  `rc-common` exports the shared `parseCssTime` helper.
- Updated dependencies [e3dfa59]
- Updated dependencies [50d5610]
- Updated dependencies [9ee769c]
- Updated dependencies [1179f24]
- Updated dependencies [595fe37]
- Updated dependencies [38cd00c]
- Updated dependencies [5c006de]
- Updated dependencies [a6553ff]
- Updated dependencies [8300209]
- Updated dependencies [2205478]
- Updated dependencies [8cbc627]
- Updated dependencies [ec6ebc6]
- Updated dependencies [4341311]
- Updated dependencies [899bb5e]
- Updated dependencies [5a7a1dd]
- Updated dependencies [2c7c80a]
- Updated dependencies [25fcfe0]
- Updated dependencies [75f1dbd]
- Updated dependencies [0de2332]
- Updated dependencies [51f6403]
- Updated dependencies [9caca6b]
- Updated dependencies [b764a3c]
- Updated dependencies [54d9ead]
- Updated dependencies [57338f5]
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
  - @rcarls/rc-dialog@0.7.0

## 0.6.0

### Patch Changes

- ee7ba6c: Keep resize pinning, drag origins, and snapped bottom sheets correctly
  positioned when a layout-containing ancestor establishes a non-viewport
  containing block. Report animated snap changes only after the sheet settles so
  consumers can defer discrete content and accessibility state changes until the
  surface motion completes. Expose resize-start timing so content can be prepared
  before an interactive expansion reveals it.
- Updated dependencies [6683eb9]
- Updated dependencies [ee7ba6c]
- Updated dependencies [30eb232]
- Updated dependencies [57370e4]
  - @rcarls/rc-common@0.6.0
  - @rcarls/rc-dialog@0.6.0

## 0.5.0

### Patch Changes

- ba65db7: Fix an edge case left in the 0.4.2 resize-repin fix: the window-resize re-pin re-measured
  via `getBoundingClientRect()` on the box that was still carrying its _previous_ inline pin,
  so a fixed (non-`dvh`) snap point (for example a `132px` peek height, common for a
  persistent summary sheet) computed the exact same, now-stale target, since neither the
  requested height nor the stale box's edges had changed. Only `dvh`-based snap points were
  actually re-deriving correctly. Now clears the previous `top`/`height` pin before
  re-measuring on resize, so the dialog reverts to its CSS-driven (`inset-block-end`-anchored)
  position first, the same as a sheet that has never been pinned. Added a regression test
  covering this specific case (confirmed it fails without the fix).
- Updated dependencies [4ae2ef0]
- Updated dependencies [689340c]
  - @rcarls/rc-common@0.5.0
  - @rcarls/rc-dialog@0.5.0

## 0.4.2

### Patch Changes

- 5178dcc: Fix `rc-bottom-sheet` snapping to stale geometry after a viewport resize (for example a
  browser window maximize/restore) while open. Snap-point heights are resolved against the
  current viewport at the moment a snap is applied, then frozen as inline `top`/`height`
  styles; nothing re-derived them after that, so a resize with no drag or `snapTo()` call
  in between left the sheet pinned to pre-resize pixel geometry. Now listens for `resize`
  while open and re-applies the last-snapped index against fresh geometry.

  Also stops pinning the inline axis (`left`/`width`) at all: only `top`/`height` are ever
  read again after the initial pin, and freezing the inline axis as an inline style
  permanently overrides any external stylesheet's `inset-inline`/`inline-size` confinement
  (for example a host page confining a sheet to a layout pane narrower than the viewport)
  regardless of specificity, since inline styles always win that cascade. `rc-bottom-sheet`'s
  own `LIGHT_DOM_CSS` already deliberately leaves the inline axis CSS-owned; the pin just
  wasn't honoring that.
  - @rcarls/rc-common@0.4.2
  - @rcarls/rc-dialog@0.4.2

## 0.4.1

### Patch Changes

- @rcarls/rc-common@0.4.1
- @rcarls/rc-dialog@0.4.1

## 0.4.0

### Minor Changes

- 48cf73f: Add the rc-bottom-sheet package as a dialog-backed modal bottom-sheet surface.
- 037b1b3: Add shared drag gesture measurement and numeric snap helpers, migrate bottom
  sheet settling to the shared velocity lifecycle, and add anchored settling and
  swipe-to-collapse behavior to splitters.
- c40a1be: Add theme-neutral fast, default, and slow effects and spatial motion token
  pairs. Expose bottom-sheet settle easing through
  `--rc-bottom-sheet-snap-easing` and map sheet settling to the Material spatial
  motion scheme.

  Give direct-child bottom-sheet handles a full-width 48px interaction target
  while preserving the 32 by 4 pixel visual indicator. Replace rectangular
  mobile browser tap highlights on chips with themeable, shape-clipped state
  layers. Keep bottom-sheet snap targets docked to the block-end edge when CSS
  minimum or maximum sizing constrains their requested heights.

  Mount declaratively assigned textarea plugins at connection time and remount
  them after reconnection, preserving plugin effects and adopted styles in
  framework render lifecycles.

### Patch Changes

- ebec800: Dock bottom sheets without a theme to the viewport block-end by default and
  support absolute positioning for non-modal sheets contained by a positioned ancestor.
  Center authored drag handles with a splitter-aligned pill treatment. Align the
  Material theme with its surface, elevation, scrim, drag-handle, and contextual
  button treatment.
- Updated dependencies [e57277f]
- Updated dependencies [ccca8e2]
- Updated dependencies [037b1b3]
  - @rcarls/rc-dialog@0.4.0
  - @rcarls/rc-common@0.4.0
