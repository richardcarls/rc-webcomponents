# `@rcarls/rc-dialog`

Draggable, resizable wrapper for a native `<dialog>`, following the
[WAI-ARIA Dialog Modal pattern][readme-reference-1].

Docs: [rc-dialog documentation][readme-reference-2].

---

## Installation

```bash
npm install @rcarls/rc-dialog
```

## Import

```js
import '@rcarls/rc-dialog/define'; // side-effect: registers <rc-dialog>
import { RCDialog } from '@rcarls/rc-dialog'; // named class export
```

---

## Basic usage

Place a `<dialog>` element directly inside `<rc-dialog>`. The inner `<dialog>` must have
`aria-labelledby` or `aria-label` to satisfy the
[WAI-ARIA Dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

```html
<rc-dialog id="my-dialog">
  <dialog aria-labelledby="dlg-title">
    <h2 id="dlg-title">Hello</h2>
    <p>Dialog content.</p>
    <button onclick="document.querySelector('#my-dialog').close()">Close</button>
  </dialog>
</rc-dialog>

<button aria-haspopup="dialog" onclick="document.querySelector('#my-dialog').showModal()">
  Open
</button>
```

---

See the [generated API reference][api] for attributes, methods, events, and styling hooks.
Use the [close-guard example][close-guard] to keep the dialog open while it has unsaved changes.

### Theming

Set the `--rc-dialog-min-inline-size`, `--rc-dialog-max-inline-size`, and
`--rc-dialog-max-block-size` surface bounds on `<rc-dialog>` or a theme scope.
The surface fits its content by default; set `--rc-dialog-inline-size: 100%`
for a dialog whose fluid content would otherwise shrink it to its minimum.
The component also exposes surface padding, border, radius, background,
foreground, shadow, and `--rc-dialog-scrim` properties. Theme packages map
their design-system values onto those public properties.

---

## Examples

### Movable dialog with a drag handle

```html
<rc-dialog id="dlg" movable move-handle=".titlebar">
  <dialog aria-labelledby="dlg-title">
    <div class="titlebar">
      <span id="dlg-title">Settings</span>
      <button onclick="document.querySelector('#dlg').close()">✕</button>
    </div>
    <div class="body">…</div>
  </dialog>
</rc-dialog>
```

Drag the `.titlebar` to reposition. Focus the titlebar and use **Arrow keys** to move it
(Shift = 10× step).

### Fullscreen dialog

`variant="fullscreen"` is a separately usable surface variant. It tracks the visual viewport,
including zoom offsets and software-keyboard resizing, while the dialog is open. The consumer
still owns the native dialog content and accessible header/actions.

```html
<rc-dialog id="picker" variant="fullscreen">
  <dialog aria-labelledby="picker-title">
    <header>
      <button aria-label="Close" onclick="picker.close('cancel')">✕</button>
      <h2 id="picker-title">Categories</h2>
      <button onclick="picker.close('done')">Done</button>
    </header>
  </dialog>
</rc-dialog>
```

### Side sheet

`variant="side"` docks the dialog to the inline end at full block size, a modal side sheet. It
pads every edge for the physical safe-area insets, rounds only its start corners, and never moves
or resizes. Theme its inline size, background, start-corner radius, and shadow with
`--rc-dialog-side-inline-size`, `--rc-dialog-side-background`, `--rc-dialog-side-radius`, and
`--rc-dialog-side-shadow`.

```html
<rc-dialog id="filters" variant="side" closed-by="any">
  <dialog aria-labelledby="filters-title">
    <h2 id="filters-title">Filters</h2>
    …
    <form method="dialog"><button value="apply">Apply</button></form>
  </dialog>
</rc-dialog>
```

### Movable + resizable

```html
<rc-dialog id="dlg" movable move-handle=".titlebar" resize="both">
  <dialog aria-labelledby="dlg-title" style="min-width: 20rem; min-height: 10rem;">…</dialog>
</rc-dialog>
```

All eight resize handles are active (top, right, bottom, left, and the four corners).
Opposite-edge handles anchor the far side and move `left` or `top`, mirroring OS-window resize
semantics. A small keyboard-accessible resize button is injected at the bottom-right corner.

### Explicit resize handle

```html
<rc-dialog id="sheet-like" resize="vertical" resize-origin="top" resize-handle=".resize-handle">
  <dialog aria-labelledby="sheet-title">
    <button type="button" class="resize-handle" aria-label="Resize"></button>
    <h2 id="sheet-title">Filters</h2>
  </dialog>
</rc-dialog>
```

Use `data-rc-dialog-resize-axis="x|y|both"` and
`data-rc-dialog-resize-origin="top|right|bottom|left|top-left|..."`
on individual handles to override the host resize direction or origin.

Move and resize code loads on demand the first time `movable`, `move-handle`,
or `resize` enables it, so dialogs that never move or resize do not ship it.
Subclasses that always resize can import `@rcarls/rc-dialog/geometry` and
assign `DialogGeometry` to their static `_geometryClass` to have it available
immediately, as `rc-bottom-sheet` does.

Move and resize options are reactive. Toggling `movable`, setting
`resize="none"`, or changing any other `move-*` or `resize-*` option after
setup rebuilds that behavior and re-queries `move-handle` / `resize-handle`.
Handles that no longer apply regain their prior focusability and inline
styles unless an author changed those values in the meantime.

### Minimal / no-header dialog

No titlebar or footer structure is required. Any layout is valid.

```html
<rc-dialog id="dlg">
  <dialog
    aria-labelledby="dlg-title"
    aria-describedby="dlg-desc"
    style="border-radius: 12px; padding: 2rem; position: relative;"
  >
    <button
      style="position:absolute;top:.5rem;right:.5rem;"
      onclick="document.querySelector('#dlg').close()"
      aria-label="Close"
    >
      ✕
    </button>
    <h3 id="dlg-title">Quick note</h3>
    <p id="dlg-desc">Content here.</p>
  </dialog>
</rc-dialog>
```

### Alert / confirm dialog

Use `role="alertdialog"` with `aria-describedby` pointing to the message text. Assistive
technology treats this with higher urgency.

```html
<rc-dialog id="confirm">
  <dialog role="alertdialog" aria-labelledby="confirm-title" aria-describedby="confirm-msg">
    <div class="titlebar"><span id="confirm-title">Delete item?</span></div>
    <p id="confirm-msg">This action cannot be undone.</p>
    <div class="footer">
      <button onclick="document.querySelector('#confirm').close('cancel')">Cancel</button>
      <button onclick="document.querySelector('#confirm').close('delete')">Delete</button>
    </div>
  </dialog>
</rc-dialog>
```

### Native form integration

`<form method="dialog">` submits to the dialog: the submit button's `value` becomes
`returnValue`, and the dialog closes without JavaScript.

```html
<rc-dialog id="dlg">
  <dialog aria-labelledby="dlg-title">
    <div class="titlebar">
      <span id="dlg-title">New contact</span>
      <button formmethod="dialog" form="contact-form" value="cancel">✕</button>
    </div>
    <form id="contact-form" method="dialog">
      <label>Name <input name="name" type="text" /></label>
      <label>Email <input name="email" type="email" /></label>
    </form>
    <div class="footer">
      <button formmethod="dialog" form="contact-form" value="cancel">Cancel</button>
      <button type="submit" form="contact-form" value="save">Save</button>
    </div>
  </dialog>
</rc-dialog>
```

### Light dismiss (click backdrop to close)

```html
<rc-dialog id="dlg" closed-by="any">
  <dialog aria-labelledby="dlg-title" aria-describedby="dlg-body">
    <div class="header"><span id="dlg-title">Info</span></div>
    <div id="dlg-body">Click the backdrop or press Escape to dismiss.</div>
  </dialog>
</rc-dialog>
```

`closed-by="any"` uses the browser's native light dismiss where `closedby` is supported. Elsewhere
it adds a backdrop-click fallback that routes through `requestClose()`, so close guards still
apply.

---

## Accessibility

`<rc-dialog>` delegates entirely to the native `<dialog>` element:

- **Focus trapping:** Built into `showModal()` (Tab/Shift+Tab stays inside the dialog).
- **Focus restoration:** `rc-dialog` captures the focused element before opening and restores
  focus to it on close. If the opener was removed from the DOM while the dialog was open, focus
  falls back to `document.body`.
- **Escape to close:** Native behavior routes through `rc-dialog-request-close` so guards still
  apply.
- **`aria-modal`:** `showModal()` implies `aria-modal="true"` without an explicit attribute.
- **Opener:** Set `aria-haspopup="dialog"` on a button that opens the dialog.

**Required:** The inner `<dialog>` must have `aria-labelledby` or `aria-label`. In development
mode the component logs a console warning if either is absent.

**Alert dialogs:** When `role="alertdialog"` is set, add `aria-describedby` pointing to the
message text. A dev-mode warning fires if it is missing.

---

## CSS layout for scrollable dialogs

When the dialog needs scrollable body content (especially when resizable), use flex layout so
the body grows and the header/footer stay fixed:

```css
dialog[open] {
  display: flex;
  flex-direction: column;
  overflow: hidden; /* dialog box doesn't scroll; body does */
}

.dlg-header,
.dlg-footer {
  flex-shrink: 0;
}

.dlg-body {
  flex: 1;
  overflow: auto;
  min-height: 0; /* lets flex child shrink below content height */
}
```

> **Note:** `display: flex` must be scoped to `dialog[open]`, not `dialog`. Author styles take
> precedence over the UA `dialog:not([open]) { display: none }` rule. Scoping to `[open]`
> prevents all dialogs from being visible on page load.

---

## Browser support

Core behavior follows the [compatibility guide][readme-reference-3].
The table below identifies native APIs with component fallbacks.

| Feature                              | Requirement                                                                 |
| ------------------------------------ | --------------------------------------------------------------------------- |
| Core (`<dialog>` delegation, events) | See the minimum tier in the compatibility guide                             |
| Drag / resize                        | Any browser supporting Pointer Events                                       |
| `closed-by` attribute proxy          | Chrome 134+, Safari 18.4+, Firefox 139+                                     |
| `requestClose()` native method       | Chrome 134+, Safari 18.4+, Firefox 139+ (fallback active on older browsers) |
| `closed-by="any"` backdrop fallback  | All browsers                                                                |

[api]: https://richardcarls.github.io/rc-webcomponents/components/rc-dialog#api
[close-guard]: https://richardcarls.github.io/rc-webcomponents/components/rc-dialog#guard-unsaved-changes
[readme-reference-1]: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
[readme-reference-2]: https://richardcarls.github.io/rc-webcomponents/components/rc-dialog
[readme-reference-3]: https://richardcarls.github.io/rc-webcomponents/guide/compatibility
