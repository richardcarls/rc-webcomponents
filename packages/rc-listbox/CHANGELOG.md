# @rcarls/rc-listbox

## 0.8.0

### Minor Changes

- 0722bd9: **Breaking:** markers that land in light DOM carry the `data-rc-` prefix.
  `rc-adaptive-menu` reads `data-rc-action-priority` instead of `data-priority`.
  Active menu, listbox, and option rows carry `data-rc-active` instead of
  `data-active`. Carousel loop clones carry `data-rc-clone` instead of
  `data-clone`.

  Migration: rename `data-priority` on adaptive menu actions to
  `data-rc-action-priority`, and update selectors for `[data-active]` and
  `[data-clone]`.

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

- 89356e4: Correct package registration examples, native-control requirements, keyboard
  guidance, event descriptions, and CSS property defaults in the component
  documentation.
- 362f44f: A TalkBack double-tap on a listbox option in Firefox for Android now selects it and keeps focus in
  the control. Firefox sends that tap as a mouse click with no pointer events. A click that doesn't
  end a pointer gesture activates an option, and a `mousedown` on an option in a list that can't
  take focus no longer moves focus to the page.
- 954d46f: A listbox that gains focus with no active option makes its first selected option active, or its
  first option when nothing is selected, so a screen reader reads the selection on arrival.
- 37f6f2e: Enter now selects the highlighted combobox option after typing a filter. Assigning the same
  array to `rc-listbox`'s `options` again no longer rebuilds the option elements; to change the
  list, assign a new array.
- 3c0b1f6: Elements write their attributes again after a DOM morph removes them. Turbo
  page refreshes, Livewire, htmx, and Blazor enhanced navigation diff the live DOM
  against server markup, which removed each element's default `role`,
  `tabindex`, ARIA state on native children, state attributes such as
  `has-label`, and the styles that hide a wrapped native control.

  `rc-common` adds `MorphRecoveryController`, which watches an element's host and
  light DOM for those attributes being removed and re-runs the element's sync.

- d6bc571: Improve the contrast of highlighted options in unthemed selection controls.
  The default highlight uses CanvasText for the background and Canvas for
  the label. Standalone listbox selections now use the same shared tokens.
  Set `--rc-highlight` and `--rc-highlight-text` together to customize the pair.
  Listbox-specific selection colors still take precedence.
- 45785ec: Preserve a combobox's selection when tabbing through without typing and restore its label when
  dismissing the popup. Preserve the keyboard target when options reorder, focus multiple selects
  from their native labels, and keep ignored pointer gestures from changing subsequent keyboard focus.
- ccdf1cf: `rc-common` adds `defineLightDomBaseStyles(name, css)`, which registers a component's
  structural light-DOM stylesheet and returns the function that installs it once per document
  or shadow root, plus `registeredLightDomBaseStyles()` for build tooling. Every component
  that injects light-DOM base styles now uses it.

  A root that already holds a stylesheet whose `data-rc-light-dom-base` attribute lists the
  component's tag, or `all`, no longer receives a second runtime copy. A server-rendered page
  can mark a linked base stylesheet that way to skip the injection.

- e00df90: Every element now renders with Lit's server renderer (`@lit-labs/ssr`), and shadow-DOM
  elements render a declarative shadow root. Elements no longer create observers in
  constructors or read the DOM, inline styles, or ancestors while rendering on a server.

  `rc-common` adds `setServerLocale()`, the UI language elements use while rendering on a
  server, and `HydrationController`, which lets an element that reads its light DOM while
  rendering hydrate a server-rendered shadow root to the same result a client render gives.
  `rc-progress` uses it.

- aca4b5b: Every custom event these elements dispatch is now declared in `HTMLElementEventMap`, so
  `addEventListener('rc-select-change', ...)` and similar calls receive a typed `CustomEvent`.
  `rc-menu`, `rc-splitter`, and `rc-textarea` export the detail types they were missing:
  `RCMenuCloseEvent`, `RCSplitterChangeEvent`, `RCTextareaChangeEvent`, and
  `RCTextareaSelectEvent`.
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

- 5c006de: Ship component CSS minified. Package builds now run the CSS in Lit `css` styles
  and light-DOM structural styles through Lightning CSS, removing comments and
  whitespace while keeping source maps that resolve to each template. Rendered
  styles are unchanged.

  `@rcarls/rc-common` adds `cssText`, an identity tag that marks a plain CSS
  string for minification. `rc-chip`, `rc-disclosure`, and `rc-accordion` now
  depend on `@rcarls/rc-common` for it.

- b764a3c: Observe interface locale changes through containing shadow roots and the host's own document.
  An explicit empty `lang` now means an unknown locale rather than falling back to `<html lang>`.
  Typeahead compares complete grapheme prefixes, including decomposed accents and collation
  expansions. Default interpolating messages format numeric positions in the interface locale
  while translation callbacks continue to receive numbers and can accept an optional locale.
  Default messages isolate consumer text whose direction is unknown. Textarea content direction
  uses the native LTR fallback for neutral `dir="auto"` content, recognizes Arabic Letter Mark and
  isolate controls, and reruns plugins when the native textarea's `lang` or `dir` changes.
- cc0205d: Use logical CSS properties so layout follows the reading direction and
  writing mode: the textarea gutter border and alignment, line-action and
  diagnostic-message spacing, the markdown editor's block quote and list
  indents, and block-axis scrolling for listbox, select, combobox, and markdown
  panes, each keeping its physical declaration as a fallback.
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

### Patch Changes

- Updated dependencies [6683eb9]
- Updated dependencies [ee7ba6c]
- Updated dependencies [30eb232]
  - @rcarls/rc-common@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [4ae2ef0]
- Updated dependencies [689340c]
  - @rcarls/rc-common@0.5.0

## 0.4.2

### Patch Changes

- @rcarls/rc-common@0.4.2

## 0.4.1

### Patch Changes

- @rcarls/rc-common@0.4.1

## 0.4.0

### Patch Changes

- 8944083: Document the `multiple`, `checkmark`, and `filter-strategy` attributes, add
  real defaults to the eight `--rc-listbox-*` option-styling custom properties
  that already had one in code but not in the JSDoc, add `@example` blocks to
  the `options` setter and `appendOption()`, and add the missing `checkmark`,
  `value`, and `defaultValue` rows to the README's API table.
- Updated dependencies [e57277f]
- Updated dependencies [ccca8e2]
- Updated dependencies [037b1b3]
  - @rcarls/rc-common@0.4.0

## 0.3.2

### Patch Changes

- Updated dependencies [88b4086]
  - @rcarls/rc-common@0.3.2

## 0.3.1

### Patch Changes

- @rcarls/rc-common@0.3.1

## 0.3.0

### Breaking

- Render options as `<li role="option">` instead of `<div role="option">`.
- Remove `part="option-label"`.
- Move the component-owned structure into shadow DOM.

### Added

- Add typed action option rows and discriminated `rc-listbox-change` details.
- Add progressive enhancement from a pre-rendered `<ul>` with `<li>` options.

### Changed

- Normalize option styling around `--rc-listbox-*` custom properties.
- Inject base listbox styles into the component root.
- Update package metadata, README intro, and docs links.

### Migration

- Update CSS selectors from `div[role="option"]` to `li[role="option"]`.
- Replace `part="option-label"` styling with selectors for the option text structure now exposed by the component.
- Query light-DOM option data from the host; do not query the component shadow root for consumer option DOM.

### Dependencies

- Sync internal dependencies to 0.3.0.

## 0.2.0

### Patch Changes

- @rcarls/rc-common@0.2.0
