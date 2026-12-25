# @rcarls/rc-segmented-button

## 0.8.0

### Minor Changes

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

- 984e712: Every component that injects light-DOM base styles now also ships them as a static
  stylesheet at `@rcarls/<package>/base.css`, and `@rcarls/rc-webcomponents` adds
  `themes/components-base.css`, which imports all of them. Linking these from a
  server-rendered page applies the structural layout before the elements upgrade. A
  `<link>` or `<style>` marked `data-rc-light-dom-base="<tag>"` (or `"all"`) also stops the
  element from injecting its runtime copy.

### Patch Changes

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

### Patch Changes

- 5c006de: Ship component CSS minified. Package builds now run the CSS in Lit `css` styles
  and light-DOM structural styles through Lightning CSS, removing comments and
  whitespace while keeping source maps that resolve to each template. Rendered
  styles are unchanged.

  `@rcarls/rc-common` adds `cssText`, an identity tag that marks a plain CSS
  string for minification. `rc-chip`, `rc-disclosure`, and `rc-accordion` now
  depend on `@rcarls/rc-common` for it.

- 51f6403: Arrow keys follow the reading direction everywhere. `keyNavigation` now also
  flips the cross axis in RTL, so a vertical menu opens its submenu with
  ArrowLeft, as the APG describes. A horizontal menubar and segmented button
  advance with ArrowLeft in RTL, Alt+ArrowLeft moves items toward the selected
  list of a transfer list in RTL, and the arrow toward the inline start reaches
  the chips of a multiple select or combobox (ArrowRight in RTL).

  Add `inlineArrowKeys(flow)` for content that runs along the inline axis, such
  as chips or text.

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

- fb54f77: Keep the selected segment visible in forced-colors mode.

  Forced colors replaces the background a theme selects a segment with, which left
  selection legible only through the optional selected-icon slot. The base styles
  now restate the selected segment in `Highlight` and `HighlightText`, matching the
  `rc-chip` treatment, so selection survives in every theme whether or not the icon
  slot is used.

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

## 0.5.0

### Minor Changes

- 7c68235: Fix two spacing bugs in the optional selected-icon (checkmark) pattern:
  `--rc-segmented-button-segment-gap` had no fallback value, so there was no
  gap at all between the checkmark and the label text; and the checkmark
  slot was `display: none` when unchecked (zero width, zero gap consumed),
  so a segment's width visibly grew when it became selected.

  The selected-icon slot now always reserves its width (new
  `--rc-segmented-button-selected-icon-size`, default `1.25em`), toggling
  only `visibility` between checked/unchecked states, with a matching
  pure-CSS mirror spacer on the opposite side (RTL-safe via logical
  `inline-size`) so the label text stays centered instead of leaning toward
  the now-always-reserved leading icon slot. Segment width is now constant
  regardless of selection state. `--rc-segmented-button-segment-gap`
  defaults to `0.5em`. Both changes are backward compatible for consumers
  not using the selected-icon slot at all.

## 0.4.2

## 0.4.1

## 0.4.0

### Minor Changes

- 193ef66: Add the rc-segmented-button package for native radio group enhancement.

### Patch Changes

- 55e8ab5: Preserve UA-like control and surface styling until an optional theme supplies decorative tokens.
  Restore themed button hover and pressed state layers, including a pointer-origin Material ripple.
- d918392: Document all 14 `rc-segmented-button` CSS custom properties in the generated
  API reference, including which ones defer to native fieldset/label/radio
  styling when unset.
