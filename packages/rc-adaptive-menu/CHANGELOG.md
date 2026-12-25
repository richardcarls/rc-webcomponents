# @rcarls/rc-adaptive-menu

## 0.8.0

### Minor Changes

- e2a44ef: **Breaking:** `rc-adaptive-menu` replaces the `data-overflow` attribute with the
  `:state(overflow)` custom state, set while at least one action is in the
  overflow menu.

  Migration: replace `rc-adaptive-menu[data-overflow]` with
  `rc-adaptive-menu:state(overflow)`, and in scripts read
  `menu.matches(':state(overflow)')`.

- 3f2f9b8: An `rc-adaptive-menu` action marked with the boolean `data-rc-action-show-label`
  keeps its `[data-rc-menu-label]` text visible while promoted, in a theme that
  otherwise shows promoted actions with an icon as icon-only, such as
  `rc-theme-material`. Use it for a pane's primary action on a wide screen. The
  marker has no effect once the action moves to the overflow menu.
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

- 1f37aa7: `rc-adaptive-menu` now closes its overflow menu when a promoted action is
  pressed, so opening a promoted menu button no longer leaves both menus open.
- 7b3db98: Android's Back button closes an open popover panel, menu button menu or adaptive menu overflow and
  returns focus to the trigger instead of leaving the page. This uses `CloseWatcher` where the
  browser has it.
- ccdf1cf: `rc-common` adds `defineLightDomBaseStyles(name, css)`, which registers a component's
  structural light-DOM stylesheet and returns the function that installs it once per document
  or shadow root, plus `registeredLightDomBaseStyles()` for build tooling. Every component
  that injects light-DOM base styles now uses it.

  A root that already holds a stylesheet whose `data-rc-light-dom-base` attribute lists the
  component's tag, or `all`, no longer receives a second runtime copy. A server-rendered page
  can mark a linked base stylesheet that way to skip the injection.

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

### Patch Changes

- 51aac05: `rc-adaptive-menu` no longer throws when actions are added while its first render is still
  pending. The action observer tried to give the overflow trigger a tab stop before the shadow
  tree existed; changes before the first render are now left to the initial sync.
- 9ee769c: Anchor popups in logical terms only. A placement is now `block-start`,
  `block-end`, `inline-start`, or `inline-end`, each with an optional
  `-start`/`-end` edge alignment, and all of them follow the writing mode and
  direction. Block sides open above or below a row in horizontal text and
  beside it in vertical text; inline sides open along the reading direction,
  so `inline-end` opens to the left in RTL. `resolveAnchorPlacement` exposes
  the resolution for other consumers.

  **Breaking:** the physical placements `top*`, `bottom*`, `left*`, and
  `right*` are removed from `AnchorPlacement`, `rc-menu-button`'s and
  `rc-fab-menu`'s `placement`, and the React and Solid typings. Migrate:

  - `bottom*` → `block-end*`
  - `top*` → `block-start*`
  - `right*` → `inline-end*` (in LTR)
  - `left*` → `inline-start*` (in LTR)

  Defaults move with them and render the same in horizontal LTR text:
  `rc-menu-button`, `rc-select`, and `rc-combobox` open at `block-end-start`,
  `rc-adaptive-menu`'s overflow menu at `block-end-end`, and `rc-fab-menu` at
  `block-start-end`. In vertical text these popups now open beside their
  trigger instead of over the next item. Vertical menubars and vertical
  adaptive menus open submenus at `inline-end-start`. Open popups also
  re-resolve their physical side and alignment when an ancestor's `dir`
  changes, and `rc-fab-menu` keeps its corner-aware default even when nested in
  a vertical menubar.

- 1179f24: Drop the `@oddbird/css-anchor-positioning` polyfill. Browsers without full
  native anchor positioning now use `AnchorController`'s script positioning,
  which applies the same placement and flip rules and re-positions when the page
  scrolls or the viewport, anchor, or floating element resizes. Those browsers no
  longer download the 41 kB polyfill the first time a popup opens.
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

- f1ca82d: Add an anchored, non-modal popover package with a Material rich-tooltip recipe. Share native Popover API visibility and fallback behavior across existing popup components.
- 11680b6: Expose and navigate the orientation a widget actually renders in. An
  `orientation` attribute names a layout: `horizontal` runs along the inline
  axis and `vertical` along the block axis, so both turn over in vertical
  writing modes, the way a native `<input type="range">` does. Toolbar,
  menubar, and adaptive menu now report the rendered orientation as
  `aria-orientation`, and their arrow keys follow it, so a horizontal toolbar
  in vertical text navigates with ArrowDown.

  `keyNavigation` treats an explicit `navigationAxis` and role defaults as
  layout orientations and converts them the same way; an explicit
  `aria-orientation` attribute is still used as is. Add `renderedOrientation`
  and a `FlowController` that keeps a host's writing mode and direction current
  for rendering.

  `rc-toolbar` now reflects `orientation` to its host attribute, and its
  vertical layout is keyed off that attribute rather than `aria-orientation`.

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

- 7382c71: Add a priority-aware action toolbar that moves original controls into an
  overflow menu. Which actions are promoted is a purely declarative computation
  from `max-shown` and each action's `data-priority`/authored `slot`, with no
  runtime measurement of the toolbar's or its children's rendered size: a
  consumer whose promoted count needs to react to available space owns that
  decision and writes the resulting `max-shown` value down. Include controlled
  and uncontrolled open state, keyboard navigation, light dismissal, and a
  non-Popover fallback.

  Fix `--rc-adaptive-menu-touch-target-overlap-inline-start`/`-end`: the host's
  own `max-inline-size: 100%` self-referenced a shrink-to-fit ancestor's
  already-margin-reduced auto size (an app bar's own trailing group, for
  example), quietly clamping the host back down and canceling the overlap out
  from under it. The cap now grows by the overlap amount so it only ever bounds
  the host's real content.

- 7382c71: Add `--rc-adaptive-menu-touch-target-overlap-inline-start` and
  `-inline-end`, zero by default. A theme or consumer sets one to let the
  overflow trigger's accessible touch-target inflation on that side overlap
  into whatever sits just outside the host, such as a toolbar's own edge
  padding, instead of also reserving layout space there (the overflow
  trigger is conventionally the trailing-most control in a toolbar, so
  `-inline-end` is the one commonly set). Mirrors `@rcarls/rc-button`'s and
  `@rcarls/rc-menu-button`'s own touch-target overlap tokens.

### Patch Changes

- Updated dependencies [6683eb9]
- Updated dependencies [ee7ba6c]
- Updated dependencies [30eb232]
  - @rcarls/rc-common@0.6.0
