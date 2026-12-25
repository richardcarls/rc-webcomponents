# @rcarls/rc-pagination

## 0.8.0

### Minor Changes

- 34fa00a: Adds `rc-pagination`, a pagination enhancer for a native `<nav>` holding page links or
  buttons tagged with `data-rc-page`. It keeps `aria-current="page"` on the current page, names
  the landmark and numbered controls, disables steps past either end, and fires a cancelable
  `rc-pagination-change` that can hand link navigation to a client-side router. Links that
  request a download or open in another browsing context keep their native behavior.
  `mode="cursor"`
  supports cursor (keyset) paging with only step controls and no page count; the event detail
  is a union discriminated by `mode`, so narrow on it before reading `page`. The DOM-free
  `paginationRange()` helper, also at `@rcarls/rc-pagination/range`, builds the page list on a
  server. The aggregate, the React wrappers, and all four themes cover it.

### Patch Changes

- 4db22ea: Adds `rc-data-table`, a sortable-header enhancer for a native `<table>` that follows the
  WAI-ARIA sortable table example. Authored `<button>` or link controls in
  `<th data-rc-sort-key>` headers request a sort; the element reflects it as `aria-sort` on the
  active header, draws a distinct indicator for each sort state, and fires a cancelable
  `rc-data-table-sort` for the consumer to re-render the rows. It never sorts data itself. The
  host becomes a focusable group named by the caption while the table overflows. The aggregate,
  the React wrappers, and all four themes cover it.

  `rc-pagination` now places its live region on the document body instead of inside the
  element, so it never joins the consumer's markup.

- 7efb2b2: A single-choice select dialog no longer says "Banana, selected" after an arrow
  key already moved to and spoke the selected option. Status messages now leave
  the page after five seconds, so screen reader users don't come across an old
  one when they move past the component.
- b9fd59d: `LiveAnnouncer` mounts its region before each announcement in the open dialog or
  popover around its host, else the document's current body, and creates it on
  first use. An announcement after Turbo replaces `document.body` around a
  permanent element, or after a DOM morph removes the region, now reaches
  assistive technology instead of a detached node. `rc-pagination` and
  `rc-data-table` with `announce` also announce from inside an open modal dialog,
  where the body was inert. `announcerRootFor()` is exported for custom roots.

  Breaking changes:

  - `LiveAnnouncer` takes the host element and an optional `{ root }` resolver
    instead of a mount node. Replace `new LiveAnnouncer($root)` with
    `new LiveAnnouncer($host, { root: () => $root })`, or drop `root` to use the
    dialog-aware default.

- 760742b: Preserve authored disabled states when pagination controls leave an edge. Numbered targets beyond
  the page total now request the last page, and stale links do not navigate to an out-of-range URL.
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
