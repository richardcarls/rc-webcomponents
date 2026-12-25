# @rcarls/rc-data-table

## 0.8.0

### Minor Changes

- 4db22ea: Adds `rc-data-table`, a sortable-header enhancer for a native `<table>` that follows the
  WAI-ARIA sortable table example. Authored `<button>` or link controls in
  `<th data-rc-sort-key>` headers request a sort; the element reflects it as `aria-sort` on the
  active header, draws a distinct indicator for each sort state, and fires a cancelable
  `rc-data-table-sort` for the consumer to re-render the rows. It never sorts data itself. The
  host becomes a focusable group named by the caption while the table overflows. The aggregate,
  the React wrappers, and all four themes cover it.

  `rc-pagination` now places its live region on the document body instead of inside the
  element, so it never joins the consumer's markup.

### Patch Changes

- 7efb2b2: A single-choice select dialog no longer says "Banana, selected" after an arrow
  key already moved to and spoke the selected option. Status messages now leave
  the page after five seconds, so screen reader users don't come across an old
  one when they move past the component.
- b8caf97: Restrict sort behavior to headers in the component's own table. Sorting a nested
  table leaves the outer table's sort state unchanged.
- 620e179: Preserve author-provided `role`, `tabindex`, and `aria-labelledby` when table overflow changes.
  Remove only the attributes and caption ID the table itself added.
- f507e13: Header buttons sort again for TalkBack users in Firefox for Android, where a
  double-tap on a sortable header did nothing. The element now listens for clicks
  on the header controls and no longer on itself. A click handler of your own on
  an element around the table still has the same effect in Firefox.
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

- 3c0b1f6: Elements write their attributes again after a DOM morph removes them. Turbo
  page refreshes, Livewire, htmx, and Blazor enhanced navigation diff the live DOM
  against server markup, which removed each element's default `role`,
  `tabindex`, ARIA state on native children, state attributes such as
  `has-label`, and the styles that hide a wrapped native control.

  `rc-common` adds `MorphRecoveryController`, which watches an element's host and
  light DOM for those attributes being removed and re-runs the element's sync.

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
