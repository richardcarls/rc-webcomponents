# @rcarls/rc-disclosure

## 0.8.0

### Minor Changes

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

- 59c7389: `rc-disclosure` now extends Lit's `ReactiveElement` with a light-DOM render root instead of
  `HTMLElement`, so the package can be imported where no DOM exists, such as during a server
  render. Behavior, attributes, and events are unchanged; the element now also exposes Lit's
  `updateComplete` promise.
- 5dd4869: Enable accordion keyboard navigation inside shadow roots and keep disclosure
  fragment navigation scoped to the target in its own tree. Handle malformed
  fragment escapes without interrupting disclosure setup.
- ccdf1cf: `rc-common` adds `defineLightDomBaseStyles(name, css)`, which registers a component's
  structural light-DOM stylesheet and returns the function that installs it once per document
  or shadow root, plus `registeredLightDomBaseStyles()` for build tooling. Every component
  that injects light-DOM base styles now uses it.

  A root that already holds a stylesheet whose `data-rc-light-dom-base` attribute lists the
  component's tag, or `all`, no longer receives a second runtime copy. A server-rendered page
  can mark a linked base stylesheet that way to skip the injection.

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

- 4b9bfe6: Give `rc-disclosure` and `rc-accordion` a public styling contract.

  Both were styled by targeting the native `<details>` element directly, so neither exposed a
  single `--rc-*` property and no theme could change them without rewriting theme CSS. They now
  follow the light-DOM base pattern `rc-button` and `rc-listbox` already use: `rc-disclosure`
  installs one structural stylesheet per containing `Document` or `ShadowRoot`, in `@layer rc-base`
  behind a `data-rc-light-dom-base` sentinel, reading documented properties with UA-like defaults.

  One recipe covers both supported child forms, a bare `<details>` inside `rc-accordion` and one
  wrapped in `rc-disclosure`, so neither theme repeats the panel rules. `rc-accordion` owns only
  `--rc-accordion-gap`.

  Motion is opt-in. `--rc-disclosure-duration` defaults to `0ms`, so a disclosure with no theme keeps
  the platform's snap-open behavior, and the height animation runs on `::details-content` behind a
  `@supports selector()` check. This replaces Material's `60rem` `max-block-size` ceiling, which
  clipped content taller than the guess and made every non-summary child its own animation unit.

  **Fixes a missing expand affordance in the Material theme.** It set `display: grid` on the
  `<summary>` and then styled `summary::marker`. Any `display` other than `list-item` drops the
  marker box, so that rule styled nothing and the theme drew no replacement: a Material disclosure
  had no disclosure triangle at all. The base layer never sets `display` on a summary, so the
  marker survives. A theme may still change it, as Substrate does, but only alongside a
  replacement affordance.

- 6e548d9: Several components handle `prefers-reduced-motion: reduce` in their own
  shadow styles, outside a theme's reach, and refine it the same way the theme
  layer already does: spatial motion (`translate`, `scale`, `transform`,
  `inline-size`, `block-size`) goes fully to zero, while effects motion (color,
  opacity) shortens instead of disappearing.

  `rc-app-bar` zeros its host's hide/show `translate` but shortens the
  expanded title's fade-in. `rc-disclosure` keeps its panel's expand/collapse
  zeroed, but its summary/content backstop for a theme-added transition now
  shortens instead of zeroing it outright. `rc-list-item`'s row and
  state-layer transition only color and opacity, so the whole sweep shortens.
  `rc-fab-menu`'s popup mixes `scale` with opacity/overlay/display under one
  shared duration; reduced motion now zeros the scale and shortens the rest.
  `rc-switch`'s thumb mixes background-color with inline-size/block-size/
  transform the same way; the icons and track, which each transition only one
  kind of property, needed only the zero-or-shorten call. `rc-fab`'s
  scroll-reveal is opacity/visibility only with no time-based duration to
  shorten in its scroll-linked path, so reduced motion narrows the scroll
  window instead of collapsing it to zero; its JS-transition fallback path
  shortens the same fade rather than removing it. `rc-progress`'s determinate
  fill transition, previously unguarded under reduced motion, is now zeroed;
  its indeterminate loop, a continuous sweep with no meaningful shortened
  form, stays fully stopped rather than shortened.

### Patch Changes

- 5c006de: Ship component CSS minified. Package builds now run the CSS in Lit `css` styles
  and light-DOM structural styles through Lightning CSS, removing comments and
  whitespace while keeping source maps that resolve to each template. Rendered
  styles are unchanged.

  `@rcarls/rc-common` adds `cssText`, an identity tag that marks a plain CSS
  string for minification. `rc-chip`, `rc-disclosure`, and `rc-accordion` now
  depend on `@rcarls/rc-common` for it.

- 3f19f57: Disclosure summaries draw their hover layer only for a pointer that can hover, so a tapped
  summary no longer stays highlighted on touch screens. The Material theme also spaces disclosure
  content from its summary.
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

- 57370e4: Add `defaultOpen` and `default-open` for uncontrolled disclosure state. Host writes to `open`
  now establish controlled mode, user toggles report the requested state without overriding the
  host value, and assigning `undefined` releases control.

## 0.5.0

### Minor Changes

- 689340c: Remove pre-1.0 deprecated APIs: the boolean `keyNavigation` option, `rc-disclosure.fragment`,
  `rc-textarea.listNumbers`, `rc-textarea.label`, and `decorationsFromHtml`.

## 0.4.2

### Patch Changes

- b12bf1b: Fix `rc-disclosure` silently discarding an initial `<details open>` on connect.
  `_setupDetails()` always synced the wrapped `<details>`'s open state from the host's own
  `open` attribute, defaulting to closed whenever the host had no explicit `open` of its
  own, even if the `<details>` markup said otherwise. Plain `<details open>` inside
  `<rc-disclosure>` (no `open` on the host) now opens as expected, and the host adopts that
  state instead of defaulting to closed. The host's own `open` attribute still wins whenever
  it's set explicitly.

## 0.4.1

## 0.4.0

### Patch Changes

- 1161caa: Document the `open` and deprecated `fragment` attributes, and give the
  deprecated `fragment` accessor a real summary line instead of only
  `@deprecated` text, so the generated API reference shows a description
  instead of a blank one.

## 0.3.2

## 0.3.1

## 0.3.0

### Changed

- Open and scroll automatically when the URL hash targets content inside the disclosure.
- Deprecate the `fragment` attribute; fragment targeting is now always enabled.
- Update package metadata, README intro, and docs links.

### Migration

- Remove `fragment`; it no longer changes behavior.

## 0.2.0
