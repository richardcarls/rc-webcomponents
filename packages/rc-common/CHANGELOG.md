# @rcarls/rc-common

## 0.8.0

### Minor Changes

- e233d25: Chips for new values stand apart from existing ones. A selectable option takes
  `created: true`, and `rc-combobox` sets it on the options its Create action
  adds. Their chips get the `chip-created` part beside `chip`, a leading plus
  icon (`chip-created-icon`), an accent dashed outline, and the accessible name
  from the new `removeCreated` message ("Remove new item X"). Style them with
  `--rc-select-chip-created-*` and `--rc-combobox-chip-created-*` (`border`,
  `background`, `text`). `rc-theme-material` fills them with the tertiary
  container color.
- 38f5100: Add `FormResetController`, which calls back after an uncanceled form reset has
  restored a wrapped native control. `nativeLabelText()` skips `aria-hidden`
  content and accepts a subtree to exclude, such as the wrapper host.
- f42051e: **Breaking:** the message catalog types `RcMessageCatalog` and `RcMessageCatalogInput` are
  renamed `RCMessageCatalog` and `RCMessageCatalogInput`, matching the `RC` prefix of every
  other exported type.

  Migration: rename imports and module augmentations, for example
  `declare module '@rcarls/rc-common' { interface RCMessageCatalog { ... } }`.

- 7663825: Add `setCustomState()`, which adds or removes a `:state()` custom state on an
  element's `ElementInternals` where the browser supports `CustomStateSet`.
- 8aa7299: **Breaking:** the `keyInteraction` directive and the `data-interaction-mode`
  attribute are removed. The `rc-toolbar` and `rc-search-bar` focus rings, and
  the `rc-theme-material` search bar elevation, now follow `:focus-visible`, so a
  search bar also shows them when its input is focused by tap or click, as browsers
  do for text inputs. `rc-toolbar` now ships `base.css`.

  Migration: replace `[data-interaction-mode='keyboard']` selectors with
  `:has(:focus-visible)` on the host, for example
  `rc-search-bar:has(:focus-visible)::part(root)`.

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

- b9fd59d: `LiveAnnouncer` mounts its region before each announcement in the open dialog or
  popover around its host, else the document's current body, and creates it on
  first use. An announcement after Turbo replaces `document.body` around a
  permanent element, or after a DOM morph removes the region, now reaches
  assistive technology instead of a detached node. `rc-pagination` and
  `rc-data-table` with `announce` also announce from inside an open modal dialog,
  where the body was inert. `announcerRootFor()` is exported for custom roots.

  Breaking changes:

  - `LiveAnnouncer` takes the host element and an optional `{ root }` resolver
    instead of a mount node. Replace `new LiveAnnouncer($root)` with
    `new LiveAnnouncer($host, { root: () => $root })`, or drop `root` to use the
    dialog-aware default.

- 6c3a2d1: `rc-markdown-editor` now names its rich editing surface from every label of its native
  textarea, or the textarea's `aria-label`. It previously found only a `<label for>` placed
  inside the element, so a label outside it, a wrapping label, or an `aria-label` left the
  editor unnamed. Clicks on any of those labels now focus the active editing surface.

  `rc-common` exports `nativeLabelText()`, which returns the text that names a native control
  for copying onto a shadow-DOM surface that stands in for it. `rc-textarea` uses it too, and
  now treats a whitespace-only `aria-label` as no label.

- 3c0b1f6: Elements write their attributes again after a DOM morph removes them. Turbo
  page refreshes, Livewire, htmx, and Blazor enhanced navigation diff the live DOM
  against server markup, which removed each element's default `role`,
  `tabindex`, ARIA state on native children, state attributes such as
  `has-label`, and the styles that hide a wrapped native control.

  `rc-common` adds `MorphRecoveryController`, which watches an element's host and
  light DOM for those attributes being removed and re-runs the element's sync.

- de4a86e: An `interactive` `rc-list-item` no longer forwards clicks inside its `details` region to its
  action target, so a row whose action toggles its details stays open when its expanded text, or
  the region's own padding, is tapped. `@rcarls/rc-common` exports `DEFAULT_INTERACTIVE_SELECTOR` for click delegates that extend
  the default list of self-handling descendants.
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

- 429a0c1: Share the controlled and uncontrolled active-index behavior of the carousel
  and page turner through `ControlledIndexController`. Their public component
  APIs and distinct scrolling and page-turning behavior stay the same.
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

- ccdf1cf: `rc-common` adds `defineLightDomBaseStyles(name, css)`, which registers a component's
  structural light-DOM stylesheet and returns the function that installs it once per document
  or shadow root, plus `registeredLightDomBaseStyles()` for build tooling. Every component
  that injects light-DOM base styles now uses it.

  A root that already holds a stylesheet whose `data-rc-light-dom-base` attribute lists the
  component's tag, or `all`, no longer receives a second runtime copy. A server-rendered page
  can mark a linked base stylesheet that way to skip the injection.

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

- e00df90: Every element now renders with Lit's server renderer (`@lit-labs/ssr`), and shadow-DOM
  elements render a declarative shadow root. Elements no longer create observers in
  constructors or read the DOM, inline styles, or ancestors while rendering on a server.

  `rc-common` adds `setServerLocale()`, the UI language elements use while rendering on a
  server, and `HydrationController`, which lets an element that reads its light DOM while
  rendering hydrate a server-rendered shadow root to the same result a client render gives.
  `rc-progress` uses it.

- 9a05625: `rc-tooltip` now opens above its trigger on a touch screen and below it
  elsewhere. `placement` defaults to `auto`, a new value. Set
  `placement="block-end"` to keep it below everywhere.

  The tooltip is centered on its trigger again in browsers where it was centered
  on the page. Centered popups placed above or to the left also land correctly in
  browsers without anchor positioning, where the gap to the trigger is no longer
  doubled. `rc-common` exports `TOUCH_POINTER_QUERY`,
  which `rc-select` still exports.

### Patch Changes

- 7efb2b2: A single-choice select dialog no longer says "Banana, selected" after an arrow
  key already moved to and spoke the selected option. Status messages now leave
  the page after five seconds, so screen reader users don't come across an old
  one when they move past the component.
- 2a499c0: `rc-dialog` and `rc-bottom-sheet` now extend Lit's `ReactiveElement` instead of
  `LitElement`. They rendered nothing, but Lit still kept a marker comment in the
  author's markup, and a DOM morph that removed it made the next update throw.
  `rc-editor-toolbar` now renders into a shadow root instead of its light DOM, so
  it hydrates from server-rendered markup and survives a morph.

  `rc-bottom-sheet` keeps its `closed-by="any"` and `resize="vertical"` defaults
  off the host like other reflected defaults, and `ResizeController` from
  `rc-common` puts its injected resize grip back after a morph removes it. The
  toolbar's heading select now renders the active level with the `selected`
  attribute, which a server render serializes correctly.

  Breaking changes:

  - A subclass of `RCDialog` or `RCBottomSheet` can no longer return a template
    from `render()`. Render inside the author's `<dialog>` instead.
  - Selectors that reached into `rc-editor-toolbar`, such as
    `rc-editor-toolbar rc-button`, no longer match. Use the
    `--rc-markdown-editor-toolbar-*` custom properties, which inherit into the
    toolbar.

- a7e0741: Expose listbox options to screen readers in listboxes, selects, and comboboxes, and support
  activating options with an assistive technology click.
- e9b9af4: Tapping an option in `rc-listbox`, `rc-select`, or `rc-combobox` now selects it in Firefox
  for Android. Inside a scrollable list, Firefox can cancel a still tap (`pointercancel`)
  instead of ending it (`pointerup`), so most taps only focused the option. A canceled touch
  that the browser follows with `click` now counts as a tap. A scroll gets no `click`, so it
  still selects nothing.
- 362f44f: A TalkBack double-tap on a listbox option in Firefox for Android now selects it and keeps focus in
  the control. Firefox sends that tap as a mouse click with no pointer events. A click that doesn't
  end a pointer gesture activates an option, and a `mousedown` on an option in a list that can't
  take focus no longer moves focus to the page.
- 37f6f2e: Enter now selects the highlighted combobox option after typing a filter. Assigning the same
  array to `rc-listbox`'s `options` again no longer rebuilds the option elements; to change the
  list, assign a new array.
- b88d260: Preserve native select choices made before enhancement, without adopting the
  browser's fallback first option when no option is marked selected. Keep chip state synchronized
  after moving between forms, and refresh a slider when its replacement external form
  resets. FormResetController can follow a control's current form owner within its tree.
  Clarify when the combobox dialog emits a selection change.
- 9723b63: Exclude a native control's own subtree when copying its wrapping label text to a shadow-DOM
  surface. Initial textarea content and select option text no longer become part of that label.
- f13e8db: Build core component packages for ES2021 and add optional browser API fallbacks
  for ElementInternals, generated IDs, plugin stylesheets, and viewport sizing.
  Document the minimum browser validation target separately from the tested
  current-browser tier. Themes and plugins may declare their own requirements.

  `setCustomState` now skips browsers whose CSS can't match `:state()`, including
  Chromium 90–124, where the old `CustomStateSet` throws for names without `--`.
  It returns whether the state was applied, and the new `supportsCustomStates`
  exposes the same check. Where `:state()` doesn't match, `rc-page-turner` uses
  classes and inline styles for its turn layers, and `rc-field` keys its focus
  outline on `:focus-within`.

- f8bc3ec: Android's Back button closes an open select or combobox popover list instead of leaving the
  page. `PopoverController` takes an `onCloseRequest` callback and watches for close requests with
  `CloseWatcher` while the popup is open.
- 55f3ab3: The resize grip added when there is no handle now sits on the edge or corner
  set by `resize-origin`, so an `rc-bottom-sheet` has it at the top instead of
  the bottom corner. The sheet shows the grip while it has keyboard focus. It
  stays last in the tab order when content is added later.
- d6bc571: Improve the contrast of highlighted options in unthemed selection controls.
  The default highlight uses CanvasText for the background and Canvas for
  the label. Standalone listbox selections now use the same shared tokens.
  Set `--rc-highlight` and `--rc-highlight-text` together to customize the pair.
  Listbox-specific selection colors still take precedence.
- 45785ec: Preserve a combobox's selection when tabbing through without typing and restore its label when
  dismissing the popup. Preserve the keyboard target when options reorder, focus multiple selects
  from their native labels, and keep ignored pointer gestures from changing subsequent keyboard focus.
- 3f21c58: Server-rendered elements now hydrate to the same shadow DOM a client render produces. The
  elements that read native children, slotted content, or slot-derived state while rendering
  use `HydrationController`: their first client update matches the server markup, and a
  second update applies the real state. Every element except `rc-textarea` and the internal
  `rc-editor-toolbar` is verified by a per-package server-render fixture.

  `@rcarls/rc-webcomponents/hydrate-support` loads Lit's hydration support; import it before
  any element definition on a server-rendered page.

  `rc-page-turner` no longer throws when inserted markup connects it before its pages upgrade.

## 0.7.0

### Minor Changes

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

- 595fe37: `rc-combobox` now falls back to text registered under `rc-select`, below
  its own `rc-combobox` text, so an app no longer registers the shared keys
  twice. `resolveMessages()` and `MessagesController` take an `inherit` scope
  for the same layering in other components: within each locale the
  component's own scope wins, a more specific locale wins over its base
  language, and only keys the component has defaults for are taken.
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

- 2205478: Keep a fullscreen `rc-dialog` from shrinking for a moment when a software
  keyboard closes. Firefox for Android reports a viewport shorter than the
  keyboard-open one for a few frames on the way back to full height; while the
  keyboard closes, the surface now takes only growth until the full height
  returns, a text field takes focus again, the width changes, or a one-second
  backstop passes.

  `rc-common` adds `SoftKeyboardViewport`, which applies that filtering to any
  viewport measurement and can instead hold the keyboard-free height for window
  size classes, along with the `deepActiveElement`, `isTextEntryElement`, and
  `isTextEntryFocused` helpers it uses.

- 4341311: Add reusable fullscreen dialogs and declarative dialog popup mode to `rc-select` and
  `rc-combobox`. Dialog selection and creation are staged until Done, while close and Escape
  discard the draft. Fullscreen surfaces follow the visual viewport under browser zoom and
  software keyboards, and anchored popups now clamp to the visual viewport.
- 51f6403: Arrow keys follow the reading direction everywhere. `keyNavigation` now also
  flips the cross axis in RTL, so a vertical menu opens its submenu with
  ArrowLeft, as the APG describes. A horizontal menubar and segmented button
  advance with ArrowLeft in RTL, Alt+ArrowLeft moves items toward the selected
  list of a transfer list in RTL, and the arrow toward the inline start reaches
  the chips of a multiple select or combobox (ArrowRight in RTL).

  Add `inlineArrowKeys(flow)` for content that runs along the inline axis, such
  as chips or text.

- 9caca6b: Add `layoutOrientation(rendered, flow)`, the inverse of
  `renderedOrientation`, for code that can only read `aria-orientation` and
  needs the layout behind it.
- b764a3c: Observe interface locale changes through containing shadow roots and the host's own document.
  An explicit empty `lang` now means an unknown locale rather than falling back to `<html lang>`.
  Typeahead compares complete grapheme prefixes, including decomposed accents and collation
  expansions. Default interpolating messages format numeric positions in the interface locale
  while translation callbacks continue to receive numbers and can accept an optional locale.
  Default messages isolate consumer text whose direction is unknown. Textarea content direction
  uses the native LTR fallback for neutral `dir="auto"` content, recognizes Arabic Letter Mark and
  isolate controls, and reruns plugins when the native textarea's `lang` or `dir` changes.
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

- b9175e9: Position the navigation indicator in logical coordinates, so it lands on the
  current link in RTL and in vertical writing modes instead of mirroring to
  the opposite side or swapping its width and height.

  Add `physicalOffset`, the inverse of `logicalRect`: it turns a logical
  offset from the start corner into the physical `translate` an element
  anchored at `inset-inline-start`/`inset-block-start` needs.

- 55e1e7f: Add `observeLocale(listener, host?)`, shared observers that report a `dir` or
  `lang` attribute change in the host's document and containing shadow roots,
  since the platform fires no event for either. `FlowController` and `NavigationIndicatorController`
  follow it, so the navigation bar and rail indicator stay on the current
  link when a page switches direction at runtime, and localized component
  text re-renders when a page switches language.
- f1ca82d: Add an anchored, non-modal popover package with a Material rich-tooltip recipe. Share native Popover API visibility and fallback behavior across existing popup components.
- b87f27b: Remove exports that no component uses.

  Breaking changes and migration:

  - `mouseMove` and `MouseMoveDirective` are removed. Use
    `DragGestureController`, which captures the pointer and reports deltas.
  - `delegateClickTo`, `isEventFromInteractiveDescendant`, and
    `DEFAULT_INTERACTIVE_SELECTOR` are removed. Use `ClickDelegateController`,
    which now takes the `interactiveSelector` option directly. The
    `DelegateClickOptions` and `InteractiveDescendantOptions` types are removed
    with them.
  - `getDirectChild(host, selector)` is removed. Use
    `host.querySelector(selector)`.
  - `resolveAnchorPlacement`, `PhysicalAnchorPlacement`, `isTextEntryElement`,
    and `POPOVER_FALLBACK_OPEN` are no longer exported. They remain internal to
    `AnchorController`, `SoftKeyboardViewport`, and `PopoverController`.
  - Modules no longer carry default exports, which the package entry never
    re-exported.

- 32ebead: Add writing-mode and direction aware geometry helpers.

  `resolveFlow(el)` reads an element's computed `writing-mode` and `direction`
  and reports which physical axis the inline and block axes run along, and on
  which side each starts. The other helpers translate through it:
  `getScrollOffset`/`setScrollOffset` measure scroll distance from the logical
  start (absorbing the negative `scrollLeft` of RTL and `vertical-rl` scroll
  containers), `clientSize`/`scrollSize` read sizes along a logical axis,
  `logicalRect` expresses a rect as logical offsets from its container,
  `logicalDelta` projects a pointer delta onto a logical axis, and
  `arrowKeys(orientation, flow)` maps an ARIA orientation to its next,
  previous, and cross-axis arrow keys, flipped for RTL.

  Components use these instead of comparing `direction` by hand, so RTL and
  vertical writing modes are handled the same way everywhere.

- c130173: Add pointer and keyboard reordering to `rc-list`.

  Set `reorderable` and give each item a native `<button data-rc-reorder-handle>`. People can drag
  a handle, and the items it passes shift out of the way while the nearest scroll container
  scrolls near its edges. On touch and pen, a long press on an item also starts a drag, while
  movement before activation remains available for scrolling. Or they can focus a handle and use
  Space, the block-axis arrow keys, Home, End, and Escape. Each step is announced, focus stays on
  the moved item's handle, and geometry and keys follow the writing mode. `reorderable` implies
  `ordered`.

  Each committed move fires a cancelable `rc-list-reorder` event with `{ item, from, to }`. Left
  alone, the list moves the node itself; a framework that renders the items cancels the event and
  reorders its own data. `reorderMessages` overrides the announcements and the handle hint.

  `rc-common` gains the `ReorderController` behind it and a `LiveAnnouncer` live-region helper.
  `rc-theme-material` styles the lifted item with the dragged elevation, surface, and state layer,
  animates the shifting items with standard motion, and presents plain handles as standard icon
  buttons.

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

### Patch Changes

- e3dfa59: Convert anchor fallback positions, popup measurements, and viewport spacing
  between viewport and local CSS pixels under zoom.
- 50d5610: Stop anchor-positioned popups from polling layout on every animation frame while idle. Geometry
  is now checked during a bounded settling window and restarted by resize, scroll, visibility, or
  relevant element changes.
- 1179f24: Drop the `@oddbird/css-anchor-positioning` polyfill. Browsers without full
  native anchor positioning now use `AnchorController`'s script positioning,
  which applies the same placement and flip rules and re-positions when the page
  scrolls or the viewport, anchor, or floating element resizes. Those browsers no
  longer download the 41 kB polyfill the first time a popup opens.
- 38cd00c: Convert viewport measurements to local CSS pixels when reordering items,
  positioning navigation indicators, and clamping anchored popups under CSS zoom.
  Reorder previews now account for the scroll container's zoom, while anchor
  corrections settle without repeated overshoot.
- 899bb5e: Make `rc-dialog` move and resize options reactive. Toggling `movable`,
  changing `resize`, or changing any other `move-*` or `resize-*` option after
  setup now rebuilds that behavior, so `resize="none"` turns resizing off on a
  mounted `rc-dialog` or `rc-bottom-sheet` and a later value turns it back on.
  Re-wiring the inner `<dialog>` no longer leaves stale move or resize
  controllers attached. `DragController`, `ResizeController`, and
  `DragGestureController` gain `dispose()`. Detaching a handle restores its
  focusability and inline resize styles when they still have controller-written
  values, while preserving later author edits. Active gestures cancel
  and release pointer capture when their controller is removed. `rc-fab` uses
  the new `ScrollObserverController.dispose()` for its optional scroll fallback.
- 25fcfe0: Dialogs, sheets, and their drag and resize gestures now keep their geometry under an
  ancestor's CSS `zoom`, such as an app-wide interface size set on the root. Measured boxes and
  pointer positions are viewport pixels, while a length written to an element's style is zoomed
  again, so a full-screen dialog fell short of or overflowed the viewport, a dragged bottom sheet
  lifted off its docked edge, and each snap shrank or grew the sheet. Positions and sizes are now
  converted to the element's own pixels through a new `cssZoom()` helper in `@rcarls/rc-common`.
  `rc-bottom-sheet-snap` reports `height` in the sheet's own pixels, the unit of its snap points.
- c8b762b: `observeLocale(listener, host)` notifies only for a `dir` or `lang` change on the host, one of its
  ancestors across shadow roots, or inside its subtree. A `lang` on unrelated content no longer
  makes every component on the page re-read its writing direction, a forced layout each, including
  components inside a `content-visibility: hidden` subtree. An optional `scope` names extra elements
  whose locale matters; `AnchorController` passes the popup and its anchor. Subscribers without a host
  still hear every change. Scoped anchors inside shadow roots are observed as well.
- bfefedd: Ship the ES module build as one file per source module behind the same
  `rc-common.js` entry, so application bundlers can place shared code in lazily
  loaded chunks instead of keeping every used export in the initial load. The
  package exports and the UMD build are unchanged.
- 223d36c: Put the default resize grip at the target's end corner, where browsers put
  the native resize grip: bottom-right in LTR, bottom-left in RTL and in
  `vertical-rl`. Keyboard resizing and the grip cursor act on the same corner,
  so ArrowLeft widens a box from its left edge in RTL. An explicit `origin`
  still selects the edge as before.
- 7b91a44: Keep `ResizeController`'s resize grip at the end corner after the page
  direction changes at runtime, and re-derive an author handle's resize
  cursor too. A writing-mode change is picked up the next time a pointer
  enters the element or the grip takes focus, since no event reports it.
- aa04ead: Preserve an element's rendered position when pinning its box inside a scrolled,
  zoomed containing block. Scroll offsets and border widths are already local CSS
  pixels, so only viewport measurements need zoom conversion.
  On browsers without `currentCSSZoom`, derive the effective zoom from computed
  styles so resize and placement stay aligned.
- ac65b5b: A pointer resize now starts only after the pointer moves 8 pixels, like Android's touch slop.
  A tap on a resize handle that is also a button, such as a bottom sheet's drag handle, stays a
  click: it no longer starts a resize, settles the sheet to its nearest snap point, and fires
  resize events before the click runs.
- afcfef8: Read snap duration custom properties as CSS times. `--rc-bottom-sheet-snap-duration` and
  `--rc-splitter-snap-duration` now accept seconds as well as milliseconds, so a theme motion
  token such as `.3s` animates for 300 ms instead of finishing in a fraction of a millisecond.
  `rc-common` exports the shared `parseCssTime` helper.
- 11ef1ad: Harden virtual scrolling for document and element scroll containers, viewport resizing,
  shadow-root focus, hidden panes, and uniform spanning grids. Separate layout
  sampling from range calculation and avoid repeating item measurements during
  unchanged scroll frames. Scroll ancestor discovery now follows slots and shadow hosts.

  Breaking: `first` and `last` are read-only computed outputs. Use `scrollToIndex()`
  for navigation and read `range` for rendering instead of assigning output values.
  Virtualization requires uniform line pitch and capacity in sequential DOM order;
  detected unsupported layouts render the full collection. Set `items-per-line`
  for ambiguous uniform grid capacity, or remove it to restore automatic inference.
  Numeric inputs now normalize invalid values and floor integer configuration.

## 0.6.0

### Minor Changes

- 6683eb9: Add shared, lifecycle-safe click delegation and let interactive list items
  forward plain surface clicks to same-root native action targets while
  preserving nested and modified clicks.

### Patch Changes

- ee7ba6c: Keep resize pinning, drag origins, and snapped bottom sheets correctly
  positioned when a layout-containing ancestor establishes a non-viewport
  containing block. Report animated snap changes only after the sheet settles so
  consumers can defer discrete content and accessibility state changes until the
  surface motion completes. Expose resize-start timing so content can be prepared
  before an interactive expansion reveals it.
- 30eb232: Add icon-only activation-area sizing and Material icon-button variants. Align menu
  selection and submenu affordances, and keep anchored popups within the viewport
  across native and fallback positioning.

## 0.5.0

### Minor Changes

- 689340c: Remove pre-1.0 deprecated APIs: the boolean `keyNavigation` option, `rc-disclosure.fragment`,
  `rc-textarea.listNumbers`, `rc-textarea.label`, and `decorationsFromHtml`.

### Patch Changes

- 4ae2ef0: Fix `ItemsCollectionController` (used by `rc-listbox`, and transitively by
  `rc-select` and `rc-combobox`) toggling an option on the first touch contact
  instead of letting a scrollable options list scroll. Touch activation now
  waits for `pointerup` within a 10px tap threshold; a larger move cancels the
  pending activation. Mouse and pen still activate on `pointerdown`.

## 0.4.2

## 0.4.1

## 0.4.0

### Minor Changes

- ccca8e2: Add navigation bar and rail packages with shared active-indicator positioning.
- 037b1b3: Add shared drag gesture measurement and numeric snap helpers, migrate bottom
  sheet settling to the shared velocity lifecycle, and add anchored settling and
  swipe-to-collapse behavior to splitters.

### Patch Changes

- e57277f: Add Material 3 search-view, fixed-pane splitter, dialog scrim, and resize enhancements.

  `rc-search-bar` now supports `variant="view"`, controlled/default open state, search-view methods, a rich `suggestions` slot, and datalist-derived text suggestions. `rc-splitter` adds `mode="fixed"` for clampable pixel primary panes. `rc-common` now honors CSS max-size constraints during resize gestures, and `rc-dialog` exposes a scrim token plus resize handle/origin hooks used by themed surfaces.

## 0.3.2

### Patch Changes

- 88b4086: Fix Firefox for Android bug: `<label>`-wrapped multiple selects [Bugzilla 1475723](https://bugzilla.mozilla.org/show_bug.cgi?id=1475723)

## 0.3.1

## 0.3.0

### Breaking

- Remove `useInteractionModeAttr` from `KeyNavigationOptions`; use `keyInteraction` with `keyNavigation` when keyboard interaction state is needed.

### Added

- Add native-child, observer, animation-frame, typeahead, and scroll-ancestor utilities.
- Add typed listbox action option helpers and `ItemsCollectionController`.
- Add `KeyboardInteractionDirective` with `keyInteraction` and `KeyInteractionOptions` exports.

### Changed

- Add separator-role keyboard support and large-step arrow actions to keyboard navigation.
- Update package metadata, README intro, and docs links.

### Migration

- Pair `keyInteraction` with `keyNavigation` anywhere downstream code previously relied on `useInteractionModeAttr`.

## 0.2.0
