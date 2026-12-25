# @rcarls/rc-page-turner

## 0.8.0

### Minor Changes

- 82872b9: Add `@rcarls/rc-page-turner`, a page-turn view for a stack of light-DOM pages
  (`<rc-page-turner>` with `<rc-page-turner-page>` children) that follows the
  WAI-ARIA APG carousel pattern without automatic rotation.

  One page shows at a time. Every page stays connected, so a turn never
  rebuilds content, and pages that aren't shown skip their own rendering through
  `content-visibility: hidden`. A turn animates only the moving page's
  `transform`, through the Web Animations API: forward, the current page swings
  away around the inline-start spine and uncovers the next; back, the previous
  page swings in over it. The spine follows `dir` and the writing mode. Reduced
  motion and forced colors get a short fade instead, and an instant change or an
  engine without `Element.animate()` gets none.

  `activeIndex`/`defaultActiveIndex` work controlled or uncontrolled, with
  `next()`, `previous()`, `goToIndex(index, instant)`, an `rc-page-turner-change`
  event, optional previous/next buttons (`navigation`), and inline-axis arrow
  keys plus Home/End on the focused viewport. Keys pressed inside page content
  are left to the content. Touch and pen drags turn pages with the page
  following the pointer, completing past halfway or on a swipe; mouse drags
  join in with `mouse-dragging`. Accessibility state changes when a turn starts: the
  departing page becomes `inert` and `aria-hidden`, and focus inside it moves to
  the arriving page. Built-in text goes through the messages API under
  `rc-page-turner`.

  `@rcarls/rc-webcomponents` re-exports and registers the new package, with an
  `./rc-page-turner` subpath and React and Solid typings.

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

### Patch Changes

- 7bef893: Slides and pages that are out of view now get `aria-hidden="true"` instead of
  an empty `aria-hidden`, which ARIA treats as undefined rather than hidden.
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

- 62bfe0a: `rc-carousel` and `rc-page-turner` center their previous and next icons in
  the navigation buttons. The icons sat on the text baseline and rendered
  about 1.5px above center, and slotted `previous-icon` and `next-icon`
  replacements are centered the same way.
- d6c82d2: Wait for page children to be defined without repeatedly queuing microtasks, and upgrade children
  whose definition already exists before assigning their accessible names.
- 429a0c1: Share the controlled and uncontrolled active-index behavior of the carousel
  and page turner through `ControlledIndexController`. Their public component
  APIs and distinct scrolling and page-turning behavior stay the same.
- 3f21c58: Server-rendered elements now hydrate to the same shadow DOM a client render produces. The
  elements that read native children, slotted content, or slot-derived state while rendering
  use `HydrationController`: their first client update matches the server markup, and a
  second update applies the real state. Every element except `rc-textarea` and the internal
  `rc-editor-toolbar` is verified by a per-package server-render fixture.

  `@rcarls/rc-webcomponents/hydrate-support` loads Lit's hydration support; import it before
  any element definition on a server-rendered page.

  `rc-page-turner` no longer throws when inserted markup connects it before its pages upgrade.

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
