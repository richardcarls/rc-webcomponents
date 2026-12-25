# @rcarls/rc-field

## 0.8.0

### Minor Changes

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

- b568b76: A focused text input in `rc-field` now sets `touch-action: pan-x pinch-zoom`, so a long press can
  select its value in Firefox for Android. Firefox skips long-press word selection wherever the touch
  could pan vertically, which inside a scrolling page includes every text field. While the input is
  focused, a drag that starts on it no longer scrolls the page. Textareas, checkboxes, radios, and
  range inputs keep their default panning.
- e53942f: A tap on the field's label or padding opens a visible native select's
  picker, as a tap on the select does. This covers a select placed directly
  in the field and `rc-select` in native mode; focus alone left the select
  closed.
- 3c0b1f6: Elements write their attributes again after a DOM morph removes them. Turbo
  page refreshes, Livewire, htmx, and Blazor enhanced navigation diff the live DOM
  against server markup, which removed each element's default `role`,
  `tabindex`, ARIA state on native children, state attributes such as
  `has-label`, and the styles that hide a wrapped native control.

  `rc-common` adds `MorphRecoveryController`, which watches an element's host and
  light DOM for those attributes being removed and re-runs the element's sync.

- ccdf1cf: `rc-common` adds `defineLightDomBaseStyles(name, css)`, which registers a component's
  structural light-DOM stylesheet and returns the function that installs it once per document
  or shadow root, plus `registeredLightDomBaseStyles()` for build tooling. Every component
  that injects light-DOM base styles now uses it.

  A root that already holds a stylesheet whose `data-rc-light-dom-base` attribute lists the
  component's tag, or `all`, no longer receives a second runtime copy. A server-rendered page
  can mark a linked base stylesheet that way to skip the injection.

- 3f21c58: Server-rendered elements now hydrate to the same shadow DOM a client render produces. The
  elements that read native children, slotted content, or slot-derived state while rendering
  use `HydrationController`: their first client update matches the server markup, and a
  second update applies the real state. Every element except `rc-textarea` and the internal
  `rc-editor-toolbar` is verified by a per-package server-render fixture.

  `@rcarls/rc-webcomponents/hydrate-support` loads Lit's hydration support; import it before
  any element definition on a server-rendered page.

  `rc-page-turner` no longer throws when inserted markup connects it before its pages upgrade.

- e00df90: Every element now renders with Lit's server renderer (`@lit-labs/ssr`), and shadow-DOM
  elements render a declarative shadow root. Elements no longer create observers in
  constructors or read the DOM, inline styles, or ancestors while rendering on a server.

  `rc-common` adds `setServerLocale()`, the UI language elements use while rendering on a
  server, and `HydrationController`, which lets an element that reads its light DOM while
  rendering hydrate a server-rendered shadow root to the same result a client render gives.
  `rc-progress` uses it.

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

- 079e025: Standardize component styling contracts for the breaking 0.7 release.

  BREAKING CHANGE: Rename the Markdown editor's `--rme-*` properties to
  `--rc-markdown-editor-*`, `--rc-app-bar-background` to `--rc-app-bar-bg`,
  `--rc-textarea-radius` to `--rc-textarea-border-radius`, the transfer-list
  `--rc-transfer-list-panel-*` properties to `--rc-transfer-list-listbox-*`,
  `--rc-chip-group-webkit-scrollbar-display` to
  `--rc-chip-group-scrollbar-display`, and `--rc-text` to `--rc-field-text`.
  Compatibility aliases are intentionally not provided.

  BREAKING CHANGE: Replace `--rc-select-chip-padding-inline` and
  `--rc-combobox-chip-padding-inline` with explicit `*-padding-inline-start` and
  `*-padding-inline-end` tokens. Generated removable chips now reserve the full
  remove target and its edge offset, so their indicator cannot overlap label text.

  Add canonical app-bar elevation, transfer-list listbox radius, and textarea
  line-action tokens. Add logical `rc-chip` inline-padding properties so themes
  can implement Material's icon-aware spacing without overriding authored child
  styles. Make `rc-field` consume the shared semantic token layer,
  and place the `rc-chip` and `rc-search-bar` light-DOM structural styles in the
  `rc-base` cascade layer so normal consumer rules override them.

  Prevent decorative, `aria-hidden` trailing list content from intercepting a
  whole-row action target, and keep segmented-list item geometry from leaking
  into nested standard lists.

  Remove unused Material navigation-rail toggle tokens and obsolete list-item
  theme tokens. Register the segmented-button private theme seam and enforce
  token ownership, documentation, removed-name, selector-budget, and cascade
  layer contracts through the component architecture audit.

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

- 9ab269c: Support `<select>` as a field control, both as a plain direct child and wrapped by an
  enhancing control provider (the same contract `rc-textarea` already uses). Populated state for
  a multiple select comes from `selectedOptions` rather than `.value`, which only reflects the
  first selected option in tree order and can read empty even with a real selection.
- e23a39c: Add an accessible native input and textarea field wrapper with Material 3 filled and outlined
  theme treatments, including an explicit provider contract for enhanced native controls.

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
- c5b62c9: Fix an empty `leading`/`trailing`/`prefix`/`suffix` slot silently keeping its layout box (and any
  margin meant for the non-empty case), eating into the control's available width. The `.empty-slot`
  class could never win against the id-selector rule setting its `display`, regardless of source
  order.
- f4c0244: Prefer a control provider's own `disabled` property over its raw native control when both are
  present. A provider disabling its control for an internal reason unrelated to the field's real
  enabled/disabled intent (confirmed with `rc-select`'s GeckoView picker guard) no longer leaks
  into `data-disabled` and the field's dimmed styling.
- f6eea6f: Suppress Chromium's tap-highlight flash on the native control. Firefox has no
  equivalent behavior, so an unstyled control only flashed on Chrome despite the
  existing focus-outline reset.
- 77f9c63: Fix three theme gaps where a token fell through to a system color.

  **Substrate had no error color.** `--rc-field-error-color` fell through to `rc-field`'s own
  default of `Mark`, the system color for the background of highlighted text, which renders as
  pure yellow and measured 1.07:1 against the field. Validation worked, the message was in the
  accessibility tree, and it could not be read. Substrate now ships `--substrate-error`, held
  at hue 25 so it reads as red rather than as a darker shade of the orange primary at hue 48,
  and the bridge maps it. Both modes clear 7:1.

  Every remaining error fallback of `Mark`, in `rc-field` and in the Material field styles, now
  falls back to the validation red a user agent uses for an invalid control. The `Mark` usages
  inside `forced-colors` blocks are unchanged, where a system color is correct.

  **Material never set `--rc-button-text`.** `rc-select`, `rc-combobox`, and `rc-menu-button`
  read it directly for text drawn over `--rc-button-bg`, which Material sets to the primary
  fill, so the `ButtonText` fallback gave 3.26:1 in light and 1.70:1 in dark. It now follows
  `--md-sys-color-on-primary` alongside `--rc-button-color`, giving 6.44:1 and 7.71:1.

  **Substrate referenced three tokens it never declared.** `--substrate-inverse-surface`,
  `--substrate-inverse-on-surface`, and `--substrate-radius-pill` were used by the bridge and
  component styles but missing from `defaults.css`, leaving `rc-snackbar` on system colors and
  the bottom sheet handle on a literal. All three are declared, and a `defaults` test now
  asserts that every referenced token exists.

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
