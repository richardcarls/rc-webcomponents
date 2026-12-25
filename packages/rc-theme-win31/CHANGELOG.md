# @rcarls/rc-theme-win31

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

- 5738a19: **Breaking:** a menu item's keyboard shortcut is now a `<kbd>` element. The
  `data-rc-menu-shortcut` marker, its legacy `data-menu-shortcut` alias, and the
  `data-rc-menu-icon` synonym of `data-rc-icon` are removed.

  Migration: write `<kbd>Ctrl+N</kbd>` in place of
  `<span data-rc-menu-shortcut>Ctrl+N</span>`, and mark menu icons with
  `data-rc-icon` or `data-rc-menu-leading`.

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
- 07d0a4a: **Breaking:** theme variants are classes, and the Material error tone uses the
  Material role name.

  | Removed                         | Use                          |
  | ------------------------------- | ---------------------------- |
  | `data-rc-material-rich-tooltip` | `class="rc-popover--rich"`   |
  | `data-rc-win31-default`         | `class="rc-button--default"` |
  | `data-rc-win31-toggle`          | `class="rc-switch--toggle"`  |
  | `data-tone="danger"`            | `data-rc-tone="error"`       |

  Migration: replace the attributes as the table shows.

### Patch Changes

- 64d283f: The combobox input is padded into half the field's block padding, with a matching negative
  margin, so focus outlines clear its text without moving anything. The Win31 theme keeps its own
  input padding and layout.
- 2d2b4c7: Native styles no longer restyle `rc-data-table` sort header buttons as filled buttons. The
  data-table recipe owns those controls, so each theme's `native.css` now leaves them alone, the
  same as other controls an RC component presents.

## 0.7.0

### Minor Changes

- 19278d4: Group several native controls into one `rc-field` with a direct `<fieldset>`. Its `<legend>` names
  the group and shows as the field label, each control keeps its own accessible name, and supporting
  text describes the fieldset. The first text-like input or textarea is the primary control behind
  `control`, `focus()`, and `data-populated`; focus moving between grouped controls keeps the field
  focused; and `data-disabled`, `data-required`, and `data-invalid` reflect the whole group. New
  read-only `group` and `controls` properties and a `data-group` host attribute support the mode.

  The primary control grows and other controls attach before or after it. In Material, the legend uses
  the floating label mechanics: it rests on the input line while the group is idle and its primary
  input empty, and floats on focus or once that input has a value; a group with a control before its
  primary input keeps it floated. Grouped placeholders wait for focus. Substrate colors an invalid
  group's legend, and Win31 spaces it like a single field's label.

- 873592e: Add four directional motion tokens to the shared base contract:
  `--rc-motion-effects-easing-enter`/`-exit` and
  `--rc-motion-spatial-easing-enter`/`-exit`. An opening element decelerates
  into place; a closing one accelerates out. There are no matching enter/exit
  duration tokens; pair `-easing-exit` with an existing `-duration-fast` token
  instead.

  All three themes map the new tokens: Material pairs them with its
  standard/emphasized decelerate and accelerate curves, Substrate keeps its one
  curve as the enter curve and adds a generic accelerate shape for exit
  (refined further once Substrate gets its own full spatial/effects scale), and
  `rc-theme-win31` declares all four as `step-end`, matching its zero-motion
  contract, so an application that loads the shared base tokens alongside
  `rc-theme-win31` does not inherit the base defaults' real easing curves for
  these two directions.

- c62d107: Let opt-in native theme styles reach consumer controls inside RC containers while
  component recipes retain their themed presentation. Apply the same presentation
  boundary and `data-rc-native="off"` subtree opt-out in Material, Substrate, and
  Windows 3.1.

  Native controls inside an RC host may now gain theme styling when that host does
  not provide their appearance. Add `data-rc-native="off"` to content that should
  keep its own styles, such as a third-party widget.

- 622c5c9: Add independent opt-in `native.css` and CSS-only `css-components.css` entrypoints to the
  Material, Substrate, and Windows 3.1 themes. Native controls can use the theme presentation
  without registration, while documented class recipes style common HTML controls and static
  card, list, chip-group, and disclosure markup without changing behavior.

  Native styles stop at RC controls that own their native children. Add
  `data-rc-native="off"` to an element to keep native styles off it and its subtree.

- 687a9be: Add shared popup surface tokens: `--rc-popup-background`, `--rc-popup-color`,
  `--rc-popup-border`, `--rc-popup-radius`, `--rc-popup-shadow`, and
  `--rc-popup-padding-block`. Menus, adaptive-menu popups, and select and
  combobox listboxes read them before their own fallbacks. Themes set them at the
  theme root, so popups rendered inside other shadow roots keep the theme's
  surface. Select and combobox add `--rc-*-listbox-background` and
  `--rc-*-listbox-color`.

  Breaking: popup surfaces no longer fall back to `--rc-control-radius`. Set
  `--rc-popup-radius` (or the per-component radius token) to change popup
  corners. The Material, Substrate, and Win31 themes no longer set per-component
  popup surface tokens such as `--rc-menu-radius` or
  `--rc-adaptive-menu-popup-background`; override the `--rc-popup-*` tokens
  instead. Material select and combobox listboxes now use the menu container
  color, Material forced-colors popups gain a border, and Substrate listboxes use
  the menu shadow and padding. Material retains its two-layer adaptive-menu popup
  shadow through a component token while other popups continue using the shared
  shadow.

- 6d126fd: Add shared item type tokens: `--rc-item-font-family`, `--rc-item-font-size`,
  `--rc-item-font-weight`, `--rc-item-line-height`, `--rc-item-letter-spacing`,
  and `--rc-item-icon-size`. Menu, listbox, and adaptive-menu items read them.
  Adaptive menu adds `--rc-adaptive-menu-trigger-hover-background`,
  `--rc-adaptive-menu-trigger-shadow`, and
  `--rc-adaptive-menu-trigger-active-shadow`, and styles overflowed `rc-button`
  and `rc-menu-button` rows from its item tokens. Themes declare their menu,
  adaptive-menu, and item tokens on the theme root, so menus inside other shadow
  roots match menus in the document. Substrate's adaptive-menu trigger now shows
  its hover background.

  Breaking: theme menu and adaptive-menu tokens are inherited from the theme root
  instead of set on each element, so a value set on an ancestor now reaches
  nested menus. Material sets menu, listbox, and adaptive-menu item type through
  `--rc-item-*` instead of per-component rules; override those tokens to change
  item type. Themes no longer style the adaptive-menu trigger through
  `::part(overflow-trigger)` hover and pressed rules; use the new trigger tokens.

- fb747f6: Declare `rc-base` before each theme's own layers. Components inject their structural
  light-DOM CSS into `rc-base` at runtime, after the theme has loaded, which made it the last
  and strongest layer on pages that don't declare their own order, so it could override theme
  rules. Theme rules now win either way. Apps that declare their own layer order should list
  `rc-base` before the theme layers.

  Add a fourth theme layer, `rc-theme-*.overrides`, after `.components`. Each theme uses it to
  keep `rc-adaptive-menu` overflow rows on the menu's item tokens. Theme button and menu-button
  variants, such as Material's icon-only sizing and filled colors or Win31's bevelled native
  buttons, no longer restyle an overflowed action as a standalone control. A demoted
  icon-only `rc-menu-button` keeps its row padding and indicator inset.

- 58f4e71: `rc-theme-substrate` and `rc-theme-win31` now map the full shared
  spatial/effects motion scale that `rc-theme-material` already implements,
  closing a gap where each declared only its own single compatibility duration.

  Substrate adds a small, quicker scale of its own: 100/160/240&nbsp;ms for
  effects and 160/240/320&nbsp;ms for spatial, with its existing single easing
  curve as the spatial curve (it is already decelerate-shaped) and `ease-out`
  for effects. The compatibility token now follows the effects default rather
  than its own literal, matching the shared base contract's own convention.
  The one remaining hardcoded duration, `rc-list-item`'s 100&nbsp;ms row
  transition, now reads from the effects-fast token. Substrate's
  `prefers-reduced-motion` override moves from the bridge layer into
  `components/modes.css`, in the components layer, matching where the other
  two themes keep their mode overrides; a cascade layer test now proves the
  later layer's override wins rather than assuming it.

  win31 declares all thirteen shared tokens, plus the four directional ones
  added last release, at zero duration with `step-end` easing. Previously only
  the single compatibility token was set, so an application loading the shared
  base tokens alongside this theme inherited base's real 180/300/450&nbsp;ms
  spatial motion for every other token in the scale, silently contradicting the
  theme's own zero-motion contract. `rc-chip`'s existing zero-duration override
  gets its matching `step-end` easing token.

  Verifying that claim surfaced a limit worth knowing about even after this
  fix: it holds only when the theme class is applied to a container, the
  documented pattern, not to `<html>`. The shared `base.css` declares no cascade
  layer, so its `:root` values outrank any theme layer whenever both target the
  same element, which happens only when the theme class sits on `<html>` itself.
  No theme package can fix this by declaring more tokens; see the styling guide
  for details.

- 0deda8a: Theme `rc-popover` and `rc-tooltip`. Tooltips, which Windows 3.1 did not have,
  borrow its WinHelp definition popup: a white box with a hard one-pixel frame and
  drop shadow. Popovers keep the theme's menu panel with panel spacing. Both sets
  of tokens sit on the theme root, so surfaces inside other shadow roots inherit
  them.
- 322d875: Add a Windows 3.1 era theme package with full component coverage.

  `@rcarls/rc-theme-win31` maps a period `--win31-*` token layer onto the public
  `--rc-*` contract and ships one stylesheet per component, matching the coverage
  of the existing themes. Metrics derive from the MS Sans Serif 8pt cell and scale
  from a single `--win31-unit` token, so the theme can be doubled without any
  proportion changing.

  The theme is light only, has no hover states outside menus, treats disabled as a
  color rather than an opacity, draws focus and selection as separate marks, and
  yields entirely under forced colors.

### Patch Changes

- fef89dc: Move the segmented appearance into the component behind one switch.

  Turning the native fieldset into a segmented control took 27 `--_rc-*`
  declarations that every theme had to restate, 23 of them byte-identical. Two of
  those blocks were accessibility recipes rather than taste: the visually hidden
  legend that keeps the group's accessible name, and the hidden but focusable
  radio. A theme that got either wrong removed the accessible name or made the
  control unreachable by keyboard.

  The component now owns the recipe and a theme sets
  `--rc-segmented-button-appearance: segmented`. Four genuine theme choices become
  public properties: `--rc-segmented-button-cursor`,
  `--rc-segmented-button-disabled-cursor`,
  `--rc-segmented-button-vertical-divider`, and
  `--rc-segmented-button-selected-icon-display`.

  Unset, the fieldset, legend, and radios keep their browser appearance, as
  before. The switch is read with a style container query (Chrome 111, Safari 18,
  Firefox 128); where that is unsupported the recipe does not apply and the
  control falls back to the same native appearance.

  To migrate a theme, replace its `--_rc-segmented-button-*` block with the single
  `--rc-segmented-button-appearance: segmented` declaration, plus any of the four
  public properties whose value differs from the default.

- edfd374: Icon slots keep their square while empty. An SVG icon element such as
  `<iconify-icon>` draws a frame after it mounts, so swapping one in, such as a
  filter chip's check, no longer collapses the slot and shifts the row for a
  frame. Icon-font glyphs already fill 1em and render the same.
- 50687d3: Publish a Windows 3.1 design guide with checked theme values and composition
  guidance. Align the push-button minimum with the documented dialog-unit size,
  let dithered surfaces follow palette overrides, and correct the default-button
  example.
