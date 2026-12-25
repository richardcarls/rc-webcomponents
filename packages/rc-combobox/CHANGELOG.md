# @rcarls/rc-combobox

## 0.8.0

### Minor Changes

- 6c1fcf5: `rc-combobox` now announces how many options match when typing pauses, such
  as “2 results” or “No results”. Translate it with the new `results` message.
  The option list in `rc-combobox`, and in the `rc-select` popover, now has
  the field's name.
- e233d25: Chips for new values stand apart from existing ones. A selectable option takes
  `created: true`, and `rc-combobox` sets it on the options its Create action
  adds. Their chips get the `chip-created` part beside `chip`, a leading plus
  icon (`chip-created-icon`), an accent dashed outline, and the accessible name
  from the new `removeCreated` message ("Remove new item X"). Style them with
  `--rc-select-chip-created-*` and `--rc-combobox-chip-created-*` (`border`,
  `background`, `text`). `rc-theme-material` fills them with the tertiary
  container color.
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

- 6585098: **Breaking:** picking an option in a single `rc-select` or `rc-combobox`
  dialog commits it and closes the dialog, as the native picker does. Tap,
  click, and Enter pick an option. Space also picks in the focused select
  listbox. In the editable combobox filter, Space enters text. Arrow keys in
  the `rc-select` list only
  move the choice, and Escape or the cancel button discards it. Creating an
  option in a single `rc-combobox` dialog also commits it. A multiple dialog
  still stages its options until Done.

  Migration: a single dialog has no Done button, so its `dialog-actions` and
  `dialog-confirm` parts are gone. Remove any test step or script that clicks
  `dialog-confirm` after a single choice.

- 67af090: Screen readers now say when a `required` select or combobox is required in
  dialog mode. The trigger is a button there, which can't have `aria-required`,
  so it gets a description. Translate it with the new `required` message.

  Consumers implementing the full `RCSelectMessages` or `RCComboboxMessages`
  interface must supply `required`. Partial catalog entries remain valid.

- 927b39c: **Breaking:** `popup-mode` defaults to the new `auto`, which picks the
  popover for a mouse or touchpad. On a touch screen, matched by the exported
  `TOUCH_POINTER_QUERY` (`(pointer: coarse), (hover: none)`), it picks the
  native select for a single `rc-select`, and the dialog for a multiple
  `rc-select` and for `rc-combobox`. The hover test covers Firefox for
  Android, which reports a fine pointer when the touch screen also lists a
  stylus. The new `native` mode on `rc-select` leaves the slotted
  select visible and in charge, with its own picker, and mirrors its changes
  to `value` and `rc-select-change`. `rc-combobox` has no `native` mode and
  uses `dialog` instead.

  An explicit `popup-mode="popover"` on `rc-select` logs a development
  warning: its select-only combobox trigger is skipped by TalkBack in Firefox
  for Android. `rc-combobox`'s popover keeps an editable input, so it doesn't
  warn.

  Migration: to keep the popover on touch devices, set
  `popup-mode="popover"`. Code that assumed a shadow trigger on touch should
  handle `native` mode, where `focus()` targets the native select.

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

### Patch Changes

- 7efb2b2: A single-choice select dialog no longer says "Banana, selected" after an arrow
  key already moved to and spoke the selected option. Status messages now leave
  the page after five seconds, so screen reader users don't come across an old
  one when they move past the component.
- 0adff44: TalkBack now announces the new text after a tap picks an option in `rc-combobox`,
  instead of only its last few letters. When a pick changes the input's text, its
  `blur` and `focus` pair comes a quarter of a second later.
- aa60edb: Clicking or tapping a combobox input that already has focus opens its closed popover list. The
  list used to open only when the input gained focus, so a tap after a selection showed only the
  keyboard.
- 925ff3e: The full-screen dialog's cancel icon in `rc-combobox` draws at 24px inside its 44px target, as in
  `rc-select`, instead of stretching to fill the button.
- 37fd3a4: In dialog mode with chips, the dialog opener button now holds the toggle
  icon, so it keeps a tap target and a visible focus outline when its text
  is empty.
- 37f7deb: In dialog mode the whole combobox field is the focusable control, as in `rc-select`, so a screen
  reader's focus outline covers the field rather than only its text. The field keeps its `anchor`
  part, so theme styles still apply.
- d48a306: The filter input sets `autocapitalize="none"` unless `allow-create` is on. Android keyboards could
  capitalize the query as Enter committed an option, and TalkBack in Chrome then read only the end of
  the selected label.
- 73bdd04: Keep the combobox open when TalkBack forwards Alt+Enter after focusing
  the filter. The filter now passes Alt+Enter, Control+Enter and Meta+Enter
  through to shortcut handlers. Plain Enter still selects a match.
- 64d283f: The combobox input is padded into half the field's block padding, with a matching negative
  margin, so focus outlines clear its text without moving anything. The Win31 theme keeps its own
  input padding and layout.
- 435dfc8: Keep the combobox popup closed when an Android keyboard repeats the
  selected label as you navigate away. Editing the text still opens the
  list and filters the options.
- c46c4d4: The combobox input shows a preselected option's label when the page loads. Opening the
  combobox while it shows that label lists every option until the user types.
- 6585098: `rc-combobox` keeps the active option when an `input` event repeats the
  current text, as an Android keyboard does when it re-composes the word
  before an arrow key. Typing the selected option's label again no longer
  narrows the list to that option.
- 4f4adf8: `rc-combobox` clears the native button padding on its popover-mode toggle,
  so the toggle icon renders at its own size in every browser instead of
  shrinking by a browser-specific amount.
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
- f8bc3ec: Android's Back button closes an open select or combobox popover list instead of leaving the
  page. `PopoverController` takes an `onCloseRequest` callback and watches for close requests with
  `CloseWatcher` while the popup is open.
- d5c33fd: In Firefox, every failed submit now moves focus to an invalid `rc-select`,
  `rc-combobox` or `rc-textarea`, and the browser's message closes when focus
  leaves. The native control gets a `blur` event at that point.
- d42dab4: Removing a selected value's chip by click or tap keeps focus in the control. Focus moves to the
  nearest remaining chip, or to the field when no chips remain, instead of falling to the page,
  where a screen reader followed it.
- a7e011a: A server-rendered `rc-select` or `rc-combobox` hydrates correctly on a touch
  device. The first client update resolves `popup-mode="auto"` and
  `display="auto"` as the server did, then the next update applies the
  device's touch screen.
- 472b781: Removing a chip from the field in dialog mode no longer throws while the
  dialog is closed, so the value is removed cleanly and focus moves to the
  nearest remaining chip or the trigger.
- 85df9b7: Toggling an option with the keyboard in a dialog's listbox now announces
  its new state. TalkBack in Chrome didn't speak the change on the active
  option.
- 08cf651: A failed submit now moves focus to a required `rc-select` or `rc-combobox` with
  nothing chosen, and the browser shows its message there. Before, the form
  stayed put with no explanation.
- 40d1f67: Activating the `<label>` of the hidden native select, by a tap or a screen reader, focuses the
  enhanced control as a native label would.
- e12103f: Preserve native form eligibility and selection when the multiple-select picker
  guard is active. Disabled controls stay out of submissions, reset synchronizes
  selection without emitting a change event, and wrapping labels supply their text
  without including option names, slotted indicators, or hidden content. An
  unlabeled trigger's name follows later placeholder and language changes.
- 45776dd: Fix `rc-select` after a switch out of `native` mode, when the popover listbox
  had no options. Switching into or out of `native` mode keeps focus on the
  control, and `disabled` on the host now disables the native select in
  `native` mode. A dialog-mode opener with no label, placeholder, or selection
  is named "Options" again.
- 0040599: Choosing the selected option again in a single `rc-select` keeps it, as a
  native select does, instead of clearing the value. When the value doesn't
  change, no `input`, `change`, or `rc-select-change` event fires. Switching
  a multiple select to `native` mode now keeps focus on the control.
- 627b23e: A screen reader announces "Banana, selected" or "Banana, not selected" when Space toggles an
  option in a multiple-select popup, when Enter stages one from a dialog's search field, and
  "Banana, not selected" when a chip removes it. In dialog mode the announcement comes from inside
  the dialog, so it isn't silenced behind the modal. Translate the new `rc-select` messages
  `optionSelected` and `optionNotSelected`; until then they are spoken in English.
- 9805587: `rc-select` renders on the server again; it no longer reads the pointer
  media query there. A server-rendered select now shows its selection after
  hydration. Pages that morph the DOM should give a single `rc-combobox` an
  `<option value="">` so an empty selection stays empty after a morph.
- 42e9949: **Breaking:** a single `rc-select` with no option marked `selected` now keeps
  the browser's fallback first option, as a native select does, so `value`
  matches the submitted form data. It used to start empty and show the
  placeholder while the form still submitted the first option. Clearing the
  value now leaves the native select with no selection, or selects its
  `<option value="">`. `rc-combobox` still starts empty and no longer submits
  the first option.

  Migration: to start a single select empty and show the placeholder, put an
  `<option value="">` first, or set `value` or `defaultValue` to `''`.

- 254e8c0: Picking an option with a finger no longer also presses the button or link
  under the popup.
- 50cb2f8: After a tap selects an option and closes a popover list, the control is blurred and focused again
  two frames later, so TalkBack's focus returns to it instead of falling to a container. Code
  listening for `focus` and `blur` on the control sees this pair after a pointer selection.
  Keyboard selection is unchanged.
- aeba8b1: Switch the field background and text colors together when the color
  scheme or theme changes. This keeps the selected label and filter text
  readable during the switch. Border, shadow and popup transitions remain
  unchanged.
- d6bc571: Improve the contrast of highlighted options in unthemed selection controls.
  The default highlight uses CanvasText for the background and Canvas for
  the label. Standalone listbox selections now use the same shared tokens.
  Set `--rc-highlight` and `--rc-highlight-text` together to customize the pair.
  Listbox-specific selection colors still take precedence.
- 45785ec: Preserve a combobox's selection when tabbing through without typing and restore its label when
  dismissing the popup. Preserve the keyboard target when options reorder, focus multiple selects
  from their native labels, and keep ignored pointer gestures from changing subsequent keyboard focus.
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
- Updated dependencies [3f7d469]
- Updated dependencies [6c1fcf5]
- Updated dependencies [e233d25]
- Updated dependencies [38f5100]
- Updated dependencies [f42051e]
- Updated dependencies [7663825]
- Updated dependencies [89356e4]
- Updated dependencies [8aa7299]
- Updated dependencies [0c21956]
- Updated dependencies [aebaedd]
- Updated dependencies [2a499c0]
- Updated dependencies [a7e0741]
- Updated dependencies [e9b9af4]
- Updated dependencies [362f44f]
- Updated dependencies [954d46f]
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
- Updated dependencies [d5c33fd]
- Updated dependencies [55f3ab3]
- Updated dependencies [d1e2526]
- Updated dependencies [d42dab4]
- Updated dependencies [a7e011a]
- Updated dependencies [c67b527]
- Updated dependencies [472b781]
- Updated dependencies [6585098]
- Updated dependencies [1f4c6f7]
- Updated dependencies [85df9b7]
- Updated dependencies [67af090]
- Updated dependencies [bbac69f]
- Updated dependencies [6aae6c9]
- Updated dependencies [08cf651]
- Updated dependencies [40d1f67]
- Updated dependencies [e12103f]
- Updated dependencies [6585098]
- Updated dependencies [45776dd]
- Updated dependencies [0040599]
- Updated dependencies [627b23e]
- Updated dependencies [9805587]
- Updated dependencies [42e9949]
- Updated dependencies [254e8c0]
- Updated dependencies [50cb2f8]
- Updated dependencies [927b39c]
- Updated dependencies [aeba8b1]
- Updated dependencies [d6bc571]
- Updated dependencies [45785ec]
- Updated dependencies [429a0c1]
- Updated dependencies [ea64bd7]
- Updated dependencies [ccdf1cf]
- Updated dependencies [2aedabf]
- Updated dependencies [3f21c58]
- Updated dependencies [e00df90]
- Updated dependencies [984e712]
- Updated dependencies [9a05625]
- Updated dependencies [aca4b5b]
  - @rcarls/rc-common@0.8.0
  - @rcarls/rc-select@0.8.0
  - @rcarls/rc-chip-group@0.8.0
  - @rcarls/rc-listbox@0.8.0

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

- 4341311: Add reusable fullscreen dialogs and declarative dialog popup mode to `rc-select` and
  `rc-combobox`. Dialog selection and creation are staged until Done, while close and Escape
  discard the draft. Fullscreen surfaces follow the visual viewport under browser zoom and
  software keyboards, and anchored popups now clamp to the visual viewport.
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

- 94dc987: `rc-menu-button`'s, `rc-select`'s, and `rc-combobox`'s popup/listbox now fade
  in and out through CSS alone, using `@starting-style` and a discrete
  `display`/`overlay` transition, driven by new `--rc-menu-button-popup-duration`,
  `--rc-select-listbox-duration`, and `--rc-combobox-listbox-duration`
  properties. `showPopover()`/`hidePopover()` (via `openPopup()`/`closePopup()`)
  stay synchronous, and nothing waits on the transition finishing.

  These animate opacity only, not a scale or slide transform: all three
  position their popup with the shared `AnchorController`, which applies its
  own viewport-clamping `translate` and reads `getBoundingClientRect()` to
  compute the next correction. A second, CSS-driven transform on the same
  element and property would fight that positioning math on every open, not
  only during an edge case.

  `rc-fab-menu` already had a scale-based entrance for its popup (verified safe
  here: unlike the general `AnchorController` case, this popup isn't
  collision-clamped), but no exit animation at all and no directional easing.
  Both are added: the popup now fades and scales back out on close, and enter
  uses a decelerating curve while exit uses an accelerating one.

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

- f0d0fba: Load the select dialog popup and selected-value chips on first use.
  `rc-select` and `rc-combobox` now import `rc-dialog` only for
  `popup-mode="dialog"` and `rc-chip-group` only for `multiple`, so a popover
  single select ships neither. The markdown editor toolbar picks the heading level
  with a native `<select>`, styled by the existing
  `--rc-markdown-editor-toolbar-select-*` properties, and no longer depends on
  `rc-select`.

  Breaking change and migration:

  - Importing `@rcarls/rc-select/define` or `@rcarls/rc-combobox/define` no
    longer registers `rc-dialog`, `rc-chip-group`, or `rc-chip`. Import their own
    `define` entries where the page uses those elements directly.

### Patch Changes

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
- 3d050f1: Keep wrapped chip rows evenly spaced. Readonly chips in an `rc-chip-group`
  keep the touch-target block size, so expanded rows share the disclosure
  toggle's pitch. `rc-combobox` and `rc-select` return the chip touch-target
  overlap tokens as row gap, so interior chip rows no longer collapse onto each
  other inside a field. Material combobox and select input chips drop their
  extra block padding to render at the 2rem chip height.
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

- 011f3c6: Keep combobox chips clear of their trailing toggle, reset native selects inside
  `rc-field`, keep controlled carousel accessibility state synchronized, and align
  Material chips, menus, lists, disclosures, nested editors, and bottom-sheet
  motion with their MD3 defaults.
- ec6ebc6: Load dialog move and resize behavior on demand. `rc-dialog` now imports its
  drag and resize controllers only the first time `movable`, `move-handle`, or
  `resize` enables them, so dialogs that never move or resize, including the
  popups inside `rc-select`, `rc-combobox`, and `rc-markdown-editor`, no longer
  ship that code. The new `@rcarls/rc-dialog/geometry` entry exports
  `DialogGeometry` for subclasses that always resize; `rc-bottom-sheet` uses it,
  so its resize stays available immediately.

  Breaking changes and migration:

  - `rc-dialog` and `rc-bottom-sheet` remove `light-dismiss` / `lightDismiss`.
    Use `closed-by="any"`, which closes on Escape or a backdrop click and now
    falls back to a backdrop click listener where the browser has no native
    `closedby`.
  - `rc-bottom-sheet` now defaults `closed-by` to `any` instead of defaulting
    `light-dismiss` to true. Set `closed-by="closerequest"` to keep backdrop
    clicks from closing a sheet, or `closed-by="none"` to allow only explicit
    actions.

- 51f6403: Arrow keys follow the reading direction everywhere. `keyNavigation` now also
  flips the cross axis in RTL, so a vertical menu opens its submenu with
  ArrowLeft, as the APG describes. A horizontal menubar and segmented button
  advance with ArrowLeft in RTL, Alt+ArrowLeft moves items toward the selected
  list of a transfer list in RTL, and the arrow toward the inline start reaches
  the chips of a multiple select or combobox (ArrowRight in RTL).

  Add `inlineArrowKeys(flow)` for content that runs along the inline axis, such
  as chips or text.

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
- 8363cb8: Fix a real user-driven "create new option" selection not dispatching native `input`/`change` on
  the slotted `<select>` (`focus()`/`blur()` forwarding and `required` mirroring were already
  correct through inheritance from `rc-select`'s new control-provider support). `aria-required`
  now reflects on the input trigger.
- Updated dependencies [e3dfa59]
- Updated dependencies [50d5610]
- Updated dependencies [9ee769c]
- Updated dependencies [1179f24]
- Updated dependencies [9720b36]
- Updated dependencies [2934328]
- Updated dependencies [9059bce]
- Updated dependencies [3d050f1]
- Updated dependencies [595fe37]
- Updated dependencies [38cd00c]
- Updated dependencies [5c006de]
- Updated dependencies [079e025]
- Updated dependencies [a6553ff]
- Updated dependencies [2205478]
- Updated dependencies [ec6ebc6]
- Updated dependencies [4341311]
- Updated dependencies [899bb5e]
- Updated dependencies [25fcfe0]
- Updated dependencies [51f6403]
- Updated dependencies [9caca6b]
- Updated dependencies [b764a3c]
- Updated dependencies [cc0205d]
- Updated dependencies [54d9ead]
- Updated dependencies [94dc987]
- Updated dependencies [b9175e9]
- Updated dependencies [c8b762b]
- Updated dependencies [55e1e7f]
- Updated dependencies [f1ca82d]
- Updated dependencies [687a9be]
- Updated dependencies [3fe08cb]
- Updated dependencies [a86edce]
- Updated dependencies [b87f27b]
- Updated dependencies [32ebead]
- Updated dependencies [bfefedd]
- Updated dependencies [c130173]
- Updated dependencies [8a30e96]
- Updated dependencies [11680b6]
- Updated dependencies [223d36c]
- Updated dependencies [7b91a44]
- Updated dependencies [aa04ead]
- Updated dependencies [ac65b5b]
- Updated dependencies [f0d0fba]
- Updated dependencies [6d126fd]
- Updated dependencies [afcfef8]
- Updated dependencies [11ef1ad]
  - @rcarls/rc-common@0.7.0
  - @rcarls/rc-select@0.7.0
  - @rcarls/rc-chip-group@0.7.0
  - @rcarls/rc-listbox@0.7.0

## 0.6.0

### Minor Changes

- ffcbf11: Add adaptive chip-group layouts, native-backed filter chips, and shared
  input-chip rendering. Native-backed chips preserve controlled host state,
  follow form resets when uncontrolled, and accept native link actions. Groups
  restore author-owned chip variants when coordination ends. Keep search input
  chrome inside the search surface and align contextual icon sizes with Material 3.

### Patch Changes

- Updated dependencies [ffcbf11]
- Updated dependencies [6683eb9]
- Updated dependencies [ee7ba6c]
- Updated dependencies [30eb232]
  - @rcarls/rc-chip-group@0.6.0
  - @rcarls/rc-select@0.6.0
  - @rcarls/rc-common@0.6.0
  - @rcarls/rc-listbox@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [4ae2ef0]
- Updated dependencies [689340c]
  - @rcarls/rc-common@0.5.0
  - @rcarls/rc-listbox@0.5.0
  - @rcarls/rc-select@0.5.0

## 0.4.2

### Patch Changes

- @rcarls/rc-common@0.4.2
- @rcarls/rc-listbox@0.4.2
- @rcarls/rc-select@0.4.2

## 0.4.1

### Patch Changes

- @rcarls/rc-common@0.4.1
- @rcarls/rc-listbox@0.4.1
- @rcarls/rc-select@0.4.1

## 0.4.0

### Patch Changes

- acc913e: Document the `chips` and `listbox` CSS parts, the `filter-strategy` attribute, and the
  `--rc-combobox-chip-gap`, `--rc-combobox-chip-border`, `--rc-combobox-listbox-border`, and
  `--rc-combobox-shadow` custom properties in the generated API reference. Also correct the
  `allow-create` attribute tag to non-bracket form (it has a real settable `allowCreate`
  property) and fix stale README/docs prose that claimed a `default-value` HTML attribute exists
  for the inherited `defaultValue` property, which has no attribute mapping.
- fa9bed0: Fix the toggle button's size custom property so it is `--rc-combobox-toggle-size`, matching
  every other `--rc-combobox-*` token in the package. It previously reused rc-select's
  `--rc-select-toggle-indicator-size`, so setting `--rc-combobox-toggle-size` on `<rc-combobox>`
  silently did nothing.
- Updated dependencies [e57277f]
- Updated dependencies [8944083]
- Updated dependencies [ccca8e2]
- Updated dependencies [9c3bc6f]
- Updated dependencies [037b1b3]
  - @rcarls/rc-common@0.4.0
  - @rcarls/rc-listbox@0.4.0
  - @rcarls/rc-select@0.4.0

## 0.3.2

### Patch Changes

- Updated dependencies [88b4086]
  - @rcarls/rc-common@0.3.2
  - @rcarls/rc-select@0.3.2
  - @rcarls/rc-listbox@0.3.2

## 0.3.1

### Patch Changes

- @rcarls/rc-common@0.3.1
- @rcarls/rc-listbox@0.3.1
- @rcarls/rc-select@0.3.1

## 0.3.0

### Added

- Add typed action option support for `allow-create` flows.

### Changed

- Change the required native `<select>` child to the default slot.
- Normalize embedded listbox option styling around `--rc-listbox-*` custom properties.
- Replace the text chevron with an inline SVG chevron.
- Update package metadata, README intro, and docs links.

### Fixed

- Reflect `allowCreate` as the `allow-create` attribute instead of `allowcreate`.

### Migration

- Rename the `allowcreate` attribute to `allow-create`.

```diff
- <rc-combobox allowcreate>
+ <rc-combobox allow-create>
```

- Remove `slot="select"` from the native `<select>` child.

```diff
- <rc-combobox><select slot="select" name="tags">...</select></rc-combobox>
+ <rc-combobox><select name="tags">...</select></rc-combobox>
```

### Dependencies

- Sync internal dependencies to 0.3.0.

## 0.2.0

### Patch Changes

- @rcarls/rc-common@0.2.0
- @rcarls/rc-listbox@0.2.0
- @rcarls/rc-select@0.2.0
