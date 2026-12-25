# @rcarls/rc-theme-tailwind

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
- 0f3f55e: Add `@rcarls/rc-theme-tailwind`, a CSS-only Tailwind CSS v4 token bridge and
  calm SaaS reference theme. It maps Tailwind color, typography, spacing,
  radius, shadow, and easing variables to the public `--rc-*` semantic contract,
  with optional native controls and CSS-only component recipes.
- d068aa5: **Breaking:** `rc-app-bar` no longer writes `data-scrolled`, `data-collapsed`, or
  `data-hidden`. Select the existing `:state(scrolled)`, `:state(collapsed)`, and
  `:state(hidden)` custom states instead.

  Migration: replace `rc-app-bar[data-collapsed]` with
  `rc-app-bar:state(collapsed)`, and likewise for the other two states.

- 469f98f: **Breaking:** `rc-card` pads its body once instead of padding each body child.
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

- 32d4ec3: **Breaking:** `rc-field` no longer writes `data-*` state attributes on its host.
  Computed state is now a custom state: `:state(focused)`, `:state(populated)`,
  `:state(disabled)`, `:state(readonly)`, `:state(invalid)`, and
  `:state(multiline)`. `data-required` and `data-validation-attempted` are removed.
  `rc-textarea` exposes `:state(readonly)` in place of `data-readonly`.

  Migration:

  - Replace `rc-field[data-focused]` with `rc-field:state(focused)`, and likewise
    for the other computed states.
  - Replace `[data-has-label]` with `:has(> [slot='label'])`, `[data-group]` with
    `:has(> fieldset)`, and `[data-control-provider]` with
    `:has(> :is([data-rc-field-control], rc-select, rc-combobox, rc-textarea))`.
  - Select a required control with `rc-field:has(:required)`, and an attempted
    invalid control with `:user-invalid`.

- 32d4ec3: `rc-field` recognizes a direct `rc-select`, `rc-combobox`, or `rc-textarea` child
  as the owner of its native control without `data-rc-field-control`. Keep the
  marker for other enhancing controls.
- aebaedd: **Breaking:** component icon areas share one icon box contract
  (`iconBoxStyles()`, new in `@rcarls/rc-common`). Each box is a square sized
  by one custom property. Built-in icons are SVGs that fill it and scale with
  text, slotted `svg` and `img` icons are centered and kept inside it, an SVG
  without a size fills it, slotted text takes its font size, and the box clips
  overflow and keeps its size while an icon element renders late.

  - `rc-carousel` and `rc-page-turner` add `--rc-carousel-navigation-icon-size`
    and `--rc-page-turner-navigation-icon-size` (default `1.5rem`).
  - `rc-combobox` renames `--rc-combobox-toggle-size` to
    `--rc-combobox-toggle-icon-size`, which also sizes the toggle icon box.
  - `rc-select` sizes the `toggle-indicator` part as a square box from
    `--rc-select-toggle-indicator-size`, and the dialog cancel icon is
    `1.5rem`.
  - `rc-adaptive-menu` renames `--rc-adaptive-menu-icon-size` to
    `--rc-adaptive-menu-overflow-icon-size`.
  - `rc-chip` draws its remove icon as an SVG, and `--rc-chip-remove-icon-size`
    is now the box length (default `1.125rem`) instead of a font size (default
    `smaller`).
  - `rc-search-bar` draws its clear icon as an SVG and adds
    `--rc-search-bar-clear-icon-size` (default `1.25em`).
  - `rc-menu-button` centers a slotted `indicator` in the
    `--rc-menu-button-indicator-size` box instead of stretching it.

  Migration: rename `--rc-combobox-toggle-size` to
  `--rc-combobox-toggle-icon-size` and `--rc-adaptive-menu-icon-size` to
  `--rc-adaptive-menu-overflow-icon-size`. Replace a font-size value of
  `--rc-chip-remove-icon-size`, such as `smaller`, with a length.

- cda9ebe: **Breaking:** the `data-rc-list-leading` and `data-rc-list-supporting` markers
  are removed. Themes style a direct `<small>` as supporting text, and give
  standard icon geometry to an `<svg>` or `[data-rc-icon]` element in the
  `leading` slot.

  Migration: write supporting text as `<small>`, and replace
  `data-rc-list-leading` on an icon-font element with `data-rc-icon`.

- 0722bd9: **Breaking:** markers that land in light DOM carry the `data-rc-` prefix.
  `rc-adaptive-menu` reads `data-rc-action-priority` instead of `data-priority`.
  Active menu, listbox, and option rows carry `data-rc-active` instead of
  `data-active`. Carousel loop clones carry `data-rc-clone` instead of
  `data-clone`.

  Migration: rename `data-priority` on adaptive menu actions to
  `data-rc-action-priority`, and update selectors for `[data-active]` and
  `[data-clone]`.

- c67b527: **Breaking:** in dialog mode, `rc-select` and `rc-combobox` open the dialog
  from a `<button aria-haspopup="dialog">` named by the field label and the
  selection summary, instead of a select-only `role="combobox"` that
  TalkBack in Firefox for Android skips. Without chips, the button is the whole field
  and carries the `trigger` part (`anchor` in `rc-combobox`). With chips, they
  sit beside the button in the field: `rc-select`'s `trigger` part is that
  field box and the new `trigger-button` part is the button, and
  `rc-combobox`'s `input` part is the button. `rc-combobox` now honors `display` in dialog mode, so `auto` shows
  the compact summary on touch devices. The field box shows focus with
  `:focus-within`, in the base styles and in the themes.

  Migration: replace `rc-select::part(trigger):focus-visible` with
  `rc-select::part(trigger):focus-within`. Rules that targeted dialog mode's
  `rc-combobox::part(anchor)` as the focused control should use
  `::part(input)` for the button.

- ea64bd7: **Breaking:** components share one icon marker and one label marker. The
  component a marker sits in sets its role and size.

  | Removed                                                                                                            | Use                                       |
  | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
  | `data-rc-button-icon`, `data-rc-chip-icon`, `data-rc-menu-leading`, `data-rc-navigation-icon`                      | `data-rc-icon`                            |
  | `data-rc-button-selected-icon`, `data-rc-segmented-button-selected-icon`, `data-rc-navigation-collapse-icon`       | `data-rc-icon="selected"`                 |
  | `data-rc-navigation-expand-icon`                                                                                   | `data-rc-icon`                            |
  | `data-rc-button-label`, `data-rc-chip-label`, `data-rc-menu-label`, `data-rc-navigation-label`, `data-group-label` | `data-rc-label`                           |
  | `data-rc-menu-trailing`                                                                                            | content after the `data-rc-label` element |

  A navigation rail toggle shows its `selected` icon while the rail is expanded,
  as a toggle `rc-button` does. Theme icon geometry now covers `selected` icons
  and menu item icons. A menu group's heading is the `[data-rc-label]` that is
  the group's direct child.

  Migration: rename the markers as the table shows. In CSS, scope a role by its
  component context, for example `rc-chip [data-rc-icon]`.

- 6cd07c7: Adds a `.rc-description-list` CSS-only recipe for a native `<dl>` to every theme's
  `css-components.css`, also importable as `css-components/description-list.css`. Terms sit
  above their values, and items grouped in a `<div>` tile into columns.
  `.rc-description-list--inline` sets terms and values side by side in two aligned columns,
  and `.rc-description-list--dense` tightens the rows and type. Long terms and values wrap
  within their columns. The `--rc-description-list-row-gap`, `--rc-description-list-column-gap`,
  `--rc-description-list-item-min-inline-size`, and
  `--rc-description-list-term-max-inline-size` tokens adjust the spacing and columns.
- a49b5d8: **Breaking:** every theme gives `[data-rc-icon]` the same geometry: a marked
  icon is a `1em` square at the theme's icon size. It holds that square before
  an icon element renders (Material already reserved it), and a marked `svg` or
  `img` takes the theme size whatever its own `width` and `height` say (Win31
  already sized marked icons). `rc-theme-material` also sizes every direct
  child of an icon-only `rc-button`'s native button to that square.

  Migration: an icon that must keep its own size drops `data-rc-icon` or sets
  `--rc-icon-font-size` on itself.

- 4305a73: Style `rc-meter` in every theme. Each theme maps the optimum, suboptimal, and
  poor fill colors, mark colors, and value text. Material gives each region's
  track its container tone where custom states are supported, and Win31 draws
  the track as a sunken well.
- f20279f: Adds `@rcarls/rc-theme-tailwind/layers.css`, a cascade layer order to import before Tailwind
  and the theme. It keeps every `rc-*` layer above Tailwind's `base` layer, so Preflight resets
  no longer override component structure (such as a modal dialog's centering), and below
  `components` and `utilities`, so app classes still win.
- ef17b1d: **Breaking:** the `data-rc-view-transition` hook and its
  `--rc-view-transition-name` token are removed.

  Migration: set `view-transition-name` on the element directly.

### Patch Changes

- d1e2526: Theme dialog styles now apply when `popup-mode="auto"` picks the dialog on a
  touch device; they had required the `popup-mode="dialog"` attribute. In
  native mode, the select takes the trigger's border, padding, background,
  color and font tokens, so it matches the field it sits in.
- 2d2b4c7: Native styles no longer restyle `rc-data-table` sort header buttons as filled buttons. The
  data-table recipe owns those controls, so each theme's `native.css` now leaves them alone, the
  same as other controls an RC component presents.
