# @rcarls/rc-virtual-scroller

## 0.8.0

### Minor Changes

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

- e71a948: `rc-virtual-scroller` keeps its current window while an ancestor skips its contents with
  `content-visibility: hidden`, as it already does for `display: none`. Firefox reports grid rows
  that were never laid out as `0px` tracks, which the scroller read as an irregular layout and
  answered by rendering the whole collection, freezing the page while a hidden list pane changed.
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

- aed2034: Add `rc-virtual-scroller`, a headless virtualization wrapper.

  Mounting a large collection as custom elements costs real time regardless of
  `content-visibility: auto`: upgrade happens at parse and insertion, before
  style resolves, so containment cannot prevent element construction. This
  package stops the count of mounted elements from scaling with collection
  size, without taking over rendering.

  The element measures geometry against a slotted container and dispatches
  `rc-virtual-scroller-range` with the visible `[start, end)` index range; the
  consumer renders that slice into its own container with whatever it already
  uses, and two spacer parts reserve the off-range scroll space. Items per line
  and line pitch are measured from the container's own grid tracks rather than
  configured, so `auto-fill` and container queries stay authoritative. The
  focused item is never dropped from the reported range, so scrolling never
  silently resets keyboard focus to `<body>`.

  `axis="block|inline"` is logical: `block` windows stacked lines, `inline`
  windows a row of items such as a horizontal shelf. Direction and writing mode
  are read from computed style, so RTL pages and vertical text work without
  configuration.

- 11ef1ad: Harden virtual scrolling for document and element scroll containers, viewport resizing,
  shadow-root focus, hidden panes, and uniform spanning grids. Separate layout
  sampling from range calculation and avoid repeating item measurements during
  unchanged scroll frames. Scroll ancestor discovery now follows slots and shadow hosts.

  Breaking: `first` and `last` are read-only computed outputs. Use `scrollToIndex()`
  for navigation and read `range` for rendering instead of assigning output values.
  Virtualization requires uniform line pitch and capacity in sequential DOM order;
  detected unsupported layouts render the full collection. Set `items-per-line`
  for ambiguous uniform grid capacity, or remove it to restore automatic inference.
  Numeric inputs now normalize invalid values and floor integer configuration.

### Patch Changes

- 5c006de: Ship component CSS minified. Package builds now run the CSS in Lit `css` styles
  and light-DOM structural styles through Lightning CSS, removing comments and
  whitespace while keeping source maps that resolve to each template. Rendered
  styles are unchanged.

  `@rcarls/rc-common` adds `cssText`, an identity tag that marks a plain CSS
  string for minification. `rc-chip`, `rc-disclosure`, and `rc-accordion` now
  depend on `@rcarls/rc-common` for it.

- 0c9d563: Re-resolve the writing direction when a `dir` attribute changes, and at the
  start of every `scrollToIndex` call, so an inline-axis scroller keeps the
  right range and scrolls to the right item after a page switches direction.
- 16420f9: Count items per line from where items render instead of from the grid's
  track count, so a collection whose items span several tracks, such as a
  shelf of cards aligned through subgrid across its rows, windows one item per
  line instead of one per track.
- 7c1c7c4: Keep the rendered window on screen under CSS `zoom`, such as an app-wide
  interface size set on the root. The view position, scrollport size, and line
  pitch were read in viewport pixels but the spacers were written in the host's
  own CSS pixels, so the window drifted off screen by the zoom error as the list
  scrolled, leaving a growing blank gap. All geometry is now converted to host
  pixels, and `scrollToIndex()` scrolls in the scroll container's own pixels.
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
