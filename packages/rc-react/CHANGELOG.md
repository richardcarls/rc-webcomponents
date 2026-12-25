# @rcarls/rc-react

## 0.8.0

### Minor Changes

- 7899778: Adds `rc-bar-chart`, which draws a native `<table>` as a single-series column chart. Each body
  row is one bar: a row header for the category, a value as a `<data>` element or plain number,
  and further cells shown as details. `data-rc-partial` marks a growing value, an empty value
  leaves a gap, and a direct-child `<datalist>` draws labeled reference lines. The axis rounds
  to clean ticks unless `max` is set, and tick labels follow the element's locale. The table
  stays in the accessibility tree as the chart's data, and the chart region reads each bar
  aloud with the arrow keys, Home, and End. The aggregate, the React wrappers, and all four
  themes cover it.
- 81d4824: Adds `rc-breadcrumbs`, a breadcrumb trail enhancer for a native `<nav>` and ordered list of
  links that follows the WAI-ARIA Breadcrumb pattern. It names an unlabeled landmark in the
  element's language, draws separators that assistive technology skips, and moves
  `aria-current="page"` to the link matching `current-href` after client-side navigation.
  The aggregate, the React wrappers, and all four themes cover it.
- 4db22ea: Adds `rc-data-table`, a sortable-header enhancer for a native `<table>` that follows the
  WAI-ARIA sortable table example. Authored `<button>` or link controls in
  `<th data-rc-sort-key>` headers request a sort; the element reflects it as `aria-sort` on the
  active header, draws a distinct indicator for each sort state, and fires a cancelable
  `rc-data-table-sort` for the consumer to re-render the rows. It never sorts data itself. The
  host becomes a focusable group named by the caption while the table overflows. The aggregate,
  the React wrappers, and all four themes cover it.

  `rc-pagination` now places its live region on the document body instead of inside the
  element, so it never joins the consumer's markup.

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
- 81ceee8: Add `rc-meter`, which enhances a native `<meter>`. The fill takes its color
  from the region the value falls in (`optimum`, `suboptimal`, or `poor`, derived
  from `low`, `high`, and `optimum` the way browsers derive it), and the track is
  a dimmed step of that color. The gauge follows the native meter's reading
  unless the host sets `value`, and `value-text` overrides the native
  `aria-valuetext` only while set. A direct-child `<datalist>` draws labeled
  threshold marks, which wrap into a key when they would overlap. Where custom
  states are supported, the host also matches `:state(optimum)`,
  `:state(suboptimal)`, or `:state(poor)`.
- fef5168: Adds `@rcarls/rc-react`: generated `@lit/react` wrappers for every element, one subpath per
  component package (such as `@rcarls/rc-react/rc-select`). Each wrapper has the name of the
  element class it wraps (such as `RCSelect`), registers its element,
  sets element properties from props, maps custom events to `on` props in camel case (such as
  `onRcSelectChange`), and types its ref as the element class. The root export adds
  `RCRegister`, which loads the definitions for plain tags a server component renders.

### Patch Changes

- 192788e: The wrappers now use React's default export, so `@lit-labs/ssr-react`'s server patch reaches
  them: with it, a server render outputs each wrapper's declarative shadow root and its element
  properties, such as `popupMode`. The React guide documents the setup for Next.js.
- Updated dependencies [7899778]
- Updated dependencies [81d4824]
- Updated dependencies [4db22ea]
- Updated dependencies [82872b9]
- Updated dependencies [34fa00a]
- Updated dependencies [0f3f55e]
- Updated dependencies [2ff138a]
- Updated dependencies [2c908e3]
- Updated dependencies [3d6b960]
- Updated dependencies [2fb11a8]
- Updated dependencies [25e00b9]
- Updated dependencies [6572c41]
- Updated dependencies [9fa2d35]
- Updated dependencies [37f6cff]
- Updated dependencies [6c3a2d1]
- Updated dependencies [1a35860]
- Updated dependencies [9723b63]
- Updated dependencies [f13e8db]
- Updated dependencies [3617003]
- Updated dependencies [81ceee8]
- Updated dependencies [d6bc571]
- Updated dependencies [2aedabf]
- Updated dependencies [f4e94c5]
- Updated dependencies [3f21c58]
- Updated dependencies [984e712]
- Updated dependencies [7ce0198]
- Updated dependencies [422a91a]
  - @rcarls/rc-webcomponents@0.8.0
