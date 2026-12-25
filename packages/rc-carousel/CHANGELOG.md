# @rcarls/rc-carousel

## 0.8.0

### Minor Changes

- af61d21: `rc-carousel` sizes slides by count: `--rc-carousel-slides-per-view` whole
  slides share the track after `--rc-carousel-peek`. The defaults (`1` and
  `4rem`) keep the previous `calc(100% - 4rem)` slide size, and an explicit
  `--rc-carousel-slide-size` still replaces the derived size. The host matches
  `:state(static)` while every slide fits and fires `rc-carousel-static-change`
  when that changes.
- 76633d5: `rc-carousel` now lays out fitting slides as equal shares of the track and
  suppresses navigation, pagination, loop clones, and advancement. It returns
  to scrollable behavior when the slide count or consumer slide size overflows.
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

- 0722bd9: **Breaking:** markers that land in light DOM carry the `data-rc-` prefix.
  `rc-adaptive-menu` reads `data-rc-action-priority` instead of `data-priority`.
  Active menu, listbox, and option rows carry `data-rc-active` instead of
  `data-active`. Carousel loop clones carry `data-rc-clone` instead of
  `data-clone`.

  Migration: rename `data-priority` on adaptive menu actions to
  `data-rc-action-priority`, and update selectors for `[data-active]` and
  `[data-clone]`.

### Patch Changes

- a6f30ff: `rc-carousel` pagination dots keep their 8px look but get a 24px hit area, the WCAG minimum target
  size, and wrap onto centered rows so neighboring targets stay separate on narrow carousels. The new
  `--rc-carousel-pagination-target-size` sets the hit area.
- 6514a25: Leave static mode in WebKit when a slide-size token changes while the row is static.
- 7bef893: Slides and pages that are out of view now get `aria-hidden="true"` instead of
  an empty `aria-hidden`, which ARIA treats as undefined rather than hidden.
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

## 0.7.0

### Minor Changes

- 54d9ead: Localize every component's built-in text. Button names, role
  descriptions, announcements, and default labels now resolve per key from
  the element's `messages` property, then from text registered with
  `registerMessages(locale, catalog)` in `@rcarls/rc-common`, then from the
  English defaults. The locale is the element's own `lang`, else
  `<html lang>`; an ancestor's `lang` is ignored, because it usually marks
  content rather than the interface. Components re-render when that locale
  changes or new text is registered. `RcMessageCatalog` types the catalog,
  and each package adds its scope to it.

  Numbers a component formats as text follow the same locale:
  `rc-progress`'s default percentage and `rc-splitter`'s `aria-valuetext`
  use `Intl.NumberFormat`. `TypeaheadController` matches prefixes with an
  `Intl.Collator`, so case and accents are ignored the way the locale
  ignores them, and takes a `locale` option. `ItemsCollectionController`'s
  `setCreateOption(text, label?)` takes the option's visible text from its
  caller.

  `rc-transfer-list`'s direction arrows are now decorative: screen readers
  read only the action name, and the arrows turn over in RTL.

  **Breaking:** chrome-text properties are replaced by `messages`. Migrate:

  - `rc-search-bar` `clear-label` / `clearLabel` → `messages.clear`
  - `rc-adaptive-menu` `overflow-label` / `overflowLabel` → `messages.overflow`
  - `rc-chip-group` `show-all-label` / `showAllLabel` and `show-less-label` /
    `showLessLabel` → `messages.showAll` and `messages.showLess`
  - `rc-select` and `rc-combobox` `dialog-confirm-label` /
    `dialogConfirmLabel` and `dialog-cancel-label` / `dialogCancelLabel` →
    `messages.done` and `messages.cancel`
  - `rc-editor-toolbar` `label` → `messages.toolbar`

  Per-instance names stay attributes, but now default to `undefined` and fall
  back to a message: `label` on `rc-adaptive-menu`, `rc-chip-group`,
  `rc-menubar`, and `rc-splitter`; `available-label` and `selected-label`
  on `rc-transfer-list`; `low-label` and `high-label` on `rc-range-slider`.
  Read the resolved name from the rendered `aria-label` instead of the
  property.

### Patch Changes

- 5c006de: Ship component CSS minified. Package builds now run the CSS in Lit `css` styles
  and light-DOM structural styles through Lightning CSS, removing comments and
  whitespace while keeping source maps that resolve to each template. Rendered
  styles are unchanged.

  `@rcarls/rc-common` adds `cssText`, an identity tag that marks a plain CSS
  string for minification. `rc-chip`, `rc-disclosure`, and `rc-accordion` now
  depend on `@rcarls/rc-common` for it.

- 011f3c6: Keep combobox chips clear of their trailing toggle, reset native selects inside
  `rc-field`, keep controlled carousel accessibility state synchronized, and align
  Material chips, menus, lists, disclosures, nested editors, and bottom-sheet
  motion with their MD3 defaults.
- a6553ff: Batch layout sampling into a shared animation-frame read phase so mounting a
  large component route no longer alternates forced layout reads with component
  writes. Closed anchored popups now skip placement work until they open, while
  scroller boundaries, carousel positioning, flow state, and opted-in initial
  scroll observation settle before the next paint.

  Add `RafScheduler.schedulePhased()`, live `AnchorController.disabled` getters,
  and the `ScrollObserverController.initialEvaluation` timing option.

- b764a3c: Observe interface locale changes through containing shadow roots and the host's own document.
  An explicit empty `lang` now means an unknown locale rather than falling back to `<html lang>`.
  Typeahead compares complete grapheme prefixes, including decomposed accents and collation
  expansions. Default interpolating messages format numeric positions in the interface locale
  while translation callbacks continue to receive numbers and can accept an optional locale.
  Default messages isolate consumer text whose direction is unknown. Textarea content direction
  uses the native LTR fallback for neutral `dir="auto"` content, recognizes Arabic Letter Mark and
  isolate controls, and reruns plugins when the native textarea's `lang` or `dir` changes.
- 98628f7: Resolve the writing direction when a mouse drag starts, before the drag
  axis is chosen, so a carousel whose writing mode changed since its last
  scroll drags along its new inline axis on the first try. Touch and pen
  input keep native scrolling.
- ca309b6: Scroll, snap, and drag the track along the inline axis in logical terms, so
  navigation, swipe settling, and mouse dragging work in RTL and in vertical
  writing modes. Previously every slide index mapped to the wrong scroll
  position in RTL, where the track's scroll offset runs negative. The
  built-in previous and next chevrons also mirror in RTL.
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

- b639e04: Add coordinated list and list-item layout tokens so container queries can
  stack unchanged content regions while preserving shared subgrid alignment.

  Breaking for the pre-1.0 carousel API: remove the redundant
  `variant="hero|multi-browse"` attribute and property. The variant only
  changed slide geometry, which is already controlled by
  `--rc-carousel-slide-size`. Remove `variant="hero"` without replacement;
  replace `variant="multi-browse"` with
  `--rc-carousel-slide-size: min(75%, 300px)`.

- 40f9776: Add an APG carousel built on native CSS scroll snap, with optional navigation,
  pagination, mouse dragging, looping, and consumer-controlled slide sizing.
  Preserve controlled active-index behavior after rejected swipes, keep visual
  loop clones inert and out of forms, and degrade safely without intersection
  observation.

### Patch Changes

- e0de31d: Avoid scheduling a redundant carousel update during the initial Lit lifecycle
  while retaining initial pagination and dynamic slide synchronization.
- 7adbd76: Keep development diagnostics concise and prevent expected test fixtures from emitting noisy warnings.
- Updated dependencies [6683eb9]
- Updated dependencies [ee7ba6c]
- Updated dependencies [30eb232]
  - @rcarls/rc-common@0.6.0
