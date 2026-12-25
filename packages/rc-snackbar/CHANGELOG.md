# @rcarls/rc-snackbar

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

- 7c21899: **Breaking:** every message now has a dismiss button, so a message with
  `duration: 0` can always be closed. It reports the new `dismiss` reason in
  `rc-snackbar-close`. Translate its name, “Dismiss”, with `messages` or under
  `rc-snackbar` in `registerMessages()`. Style it with the `dismiss` and
  `dismiss-icon` parts and `--rc-snackbar-dismiss-icon-size`.

  Migration: the live region moved from the `surface` part to a new `status`
  part inside it. Update selectors that look for `role="status"` on `surface`.

### Patch Changes

- 953074e: A message shown without an `actionLabel` no longer includes an empty action button, which
  screen readers announced without a name.
- 079cf0e: Dismissing an `rc-snackbar` message with TalkBack returns to the control used before
  it, instead of an unnamed container. Focus now returns two frames after the
  message closes, even if a new message opens first. Focus stays on the new
  message if someone has already moved to one of its buttons.
- 2ecaa6a: Closing an `rc-snackbar` message while focus is on one of its buttons now
  returns focus to where it was, or moves it to the next queued message.
- f4e94c5: `rc-snackbar`'s auto-close timer now runs only while the pointer and focus are outside the
  snackbar. It starts over with the full duration when they leave, so a message doesn't close while
  someone is using it.

## 0.7.0

### Minor Changes

- 57338f5: `rc-dialog`, `rc-bottom-sheet`, and `rc-snackbar` now fade in and out through
  CSS alone, using `@starting-style` and a discrete `display`/`overlay`
  transition, driven by the shared `--rc-motion-effects-*` tokens (and
  `--rc-motion-spatial-*` for `rc-snackbar`'s slide). `showModal()`/`show()`/
  `close()` all stay synchronous, and nothing in any of the three components
  waits on the transition finishing, so a zero-duration theme or a browser
  without support for the CSS involved both degrade to an instant, fully
  correct open and close.

  `rc-dialog` and `rc-bottom-sheet` animate opacity only, not a scale or slide
  transform: both support pointer resize and read `getBoundingClientRect()` to
  compute drag deltas, and a transform is a visual effect that
  `getBoundingClientRect()` reports for as long as it's still animating,
  corrupting that measurement if a resize or drag starts during the entrance.
  `rc-snackbar` has no such feature, so it fades and slides up from the
  block-end edge it's anchored to.

### Patch Changes

- 5c006de: Ship component CSS minified. Package builds now run the CSS in Lit `css` styles
  and light-DOM structural styles through Lightning CSS, removing comments and
  whitespace while keeping source maps that resolve to each template. Rendered
  styles are unchanged.

  `@rcarls/rc-common` adds `cssText`, an identity tag that marks a plain CSS
  string for minification. `rc-chip`, `rc-disclosure`, and `rc-accordion` now
  depend on `@rcarls/rc-common` for it.

## 0.6.0

## 0.5.0

## 0.4.2

## 0.4.1

## 0.4.0

### Minor Changes

- 4171a9d: Give `open` proper controlled/uncontrolled backing (host writes are silent,
  new `default-open` attribute seeds initial visible state), matching every
  other stateful `open`/`value` property in the library. `show()`, `close()`,
  and `clear()` are unaffected.
- 985068e: Add the rc-snackbar package for queued live-region status messages.

### Patch Changes

- 55e8ab5: Preserve UA-like control and surface styling until an optional theme supplies decorative tokens.
  Restore themed button hover and pressed state layers, including a pointer-origin Material ripple.
