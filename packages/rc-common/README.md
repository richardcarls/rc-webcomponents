# `@rcarls/rc-common`

Shared controllers, directives, and DOM utilities for `rc-webcomponents`.

Docs: [https://richardcarls.github.io/rc-webcomponents/](https://richardcarls.github.io/rc-webcomponents/).

---

## Installation

```bash
npm install @rcarls/rc-common
```

## Import

```js
import {
  AnchorController,
  ControlledIndexController,
  DragController,
  DragGestureController,
  ItemsCollectionController,
  NavigationIndicatorController,
  ResizeController,
} from '@rcarls/rc-common';
import {
  ActiveDescendantController,
  ClickDelegateController,
  MutationObserverController,
  RafScheduler,
  ScrollObserverController,
  TypeaheadController,
} from '@rcarls/rc-common';
import { RovingTabIndexMixin, keyNavigation } from '@rcarls/rc-common';
import {
  findExtremeSnapIndex,
  findNearestScrollAncestor,
  findNearestSnapIndex,
  findNextSnapIndex,
  getDirectChildren,
  isFocusable,
  nativeLabelText,
  pinElementBox,
  snapToStep,
  valueToPercent,
  warnMissingDirectChild,
} from '@rcarls/rc-common';
```

All exports are tree-shakeable (`sideEffects: false`).

## Export inventory

Check this inventory before adding package-local interaction or DOM utility code.

| Export                                                                 | Use for                                                                                                                     |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `ActiveDescendantController`                                           | Managing `aria-activedescendant` virtual focus in listbox / combobox patterns                                               |
| `AnchorController`                                                     | Positioning floating UI relative to an anchor with native CSS anchor positioning and a script fallback                      |
| `ClickDelegateController`                                              | Extending plain pointer clicks on a host to a same-root native anchor or button target                                      |
| `ControlledIndexController`                                            | Managing silent controlled writes and user-request events for an `activeIndex`/`defaultActiveIndex` pair                    |
| `DragController`                                                       | Pointer and keyboard drag-to-move behavior                                                                                  |
| `DragGestureController`                                                | Single-pointer activation, capture, deltas, duration, and recent velocity                                                   |
| `FormResetController`                                                  | Reading a native control's restored value after an uncanceled form reset                                                    |
| `ItemsCollectionController`                                            | Filtering selectable and action items while preserving their distinct option kinds                                          |
| `KeyboardNavigationDirective` / `keyNavigation`                        | Mapping APG arrow-key models to navigation actions                                                                          |
| `LocaleController`                                                     | Re-rendering on a host's UI locale change, for `Intl` formatting in render                                                  |
| `MessagesController`, `registerMessages`, `resolveMessages`            | Built-in component text: per-element overrides, registered translations, English defaults                                   |
| `messagesLocale`, `observeLocale`                                      | Resolving a host's UI locale and reacting to any `dir` or `lang` change in the document                                     |
| `numberFormat`, `collator`                                             | Shared, cached `Intl.NumberFormat` and `Intl.Collator` instances that tolerate an invalid locale                            |
| `syncDefaultAttribute`                                                 | Writing a localized default attribute without overwriting an authored one                                                   |
| `MutationObserverController`                                           | Lifecycle-safe `MutationObserver` wiring for light-DOM or shadow-DOM changes                                                |
| `NavigationIndicatorController`                                        | Positioning a shared visual indicator against the current navigation item                                                   |
| `NativeChildController`, `getDirectChildren`, `warnMissingDirectChild` | Finding, validating, and tracking consumer-provided native light-DOM children                                               |
| `RafScheduler`                                                         | Coalescing repeated work into one animation frame and canceling on disconnect                                               |
| `ResizeController`                                                     | Pointer and keyboard resize behavior                                                                                        |
| `RovingTabIndexMixin`                                                  | Roving tabindex for components whose child controls receive real DOM focus                                                  |
| `ScrollObserverController`                                             | Scroll threshold and delta observation for scroll-driven component state                                                    |
| `TypeaheadController`                                                  | Printable-key buffering for composite widget typeahead                                                                      |
| `findNearestScrollAncestor`                                            | Locating the nearest scrolling ancestor through assigned slots and shadow hosts; falls back to the element's owner document |
| `findNearestSnapIndex`, `findNextSnapIndex`, `findExtremeSnapIndex`    | Choosing numeric anchor indices without assigning component meaning                                                         |
| `parseCssTime`                                                         | Reading a CSS `<time>` custom property (`300ms`, `.3s`) as milliseconds for Web Animations                                  |
| `cssText`                                                              | Tagging light-DOM structural CSS strings so package builds minify them                                                      |
| `setCustomState`                                                       | Adding or removing a `:state()` custom state, where the browser supports `CustomStateSet`                                   |
| `isFocusable`                                                          | Filtering focusable items for keyboard navigation                                                                           |
| `nativeLabelText`                                                      | Copying a native control's label text onto a shadow-DOM surface that stands in for it                                       |
| `pinElementBox`                                                        | Converting an element's rendered box into explicit inline geometry for resize interactions                                  |
| `snapToStep`, `valueToPercent`                                         | Slider and range-slider numeric helpers                                                                                     |

---

## Localization

Components ship English text only. Each one resolves its built-in strings (button names, role
descriptions, announcements) per key, in this order:

1. The element's `messages` property (`reorderMessages` on `rc-list`).
1. Text registered with `registerMessages()` for the element's locale: the exact tag, then its
   base language (`de-CH`, then `de`). A component that extends another can also read the base
   component's scope, below its own within each locale: `rc-combobox` takes any `rc-select`
   text it has a key for. Pass `inherit` to `resolveMessages()` or `MessagesController` for the
   same in your own components.
1. The English default.

```ts
import { registerMessages } from '@rcarls/rc-common';

registerMessages('de', {
  'rc-carousel': { previous: 'Vorherige Folie', next: 'Nächste Folie' },
  'rc-search-bar': { clear: 'Suche löschen' },
});
```

The locale is the element's own `lang` attribute, else `<html lang>`. An explicit `lang=""`
means the language is unknown. An ancestor's `lang` usually marks content, such as a German
recipe on an English page, so component chrome skips it. Interpolating entries are functions,
such as `goToSlide: (position, count, locale?) => string`. Positions stay numeric for custom
translations; built-in messages format them with `Intl.NumberFormat` for the interface locale.
Custom translations can use `numberFormat(locale)` from this package. Use `bidiIsolate(text)`
when inserting consumer text of unknown direction into a plain-text message.

Each package declares its entry in the `RCMessageCatalog` interface, so `registerMessages()`
type-checks scope names and keys for the packages you import. Registering text, or changing a
`lang` or `dir` attribute, re-renders the affected components through `observeLocale()`, so a
language switch needs no reload. Register before components connect to avoid a flash of
English.

## API

### `FormResetController`

Pass a `control` getter and an `onReset(control)` callback. Call
`controller.observeRoot(control.getRootNode())` when binding the native control
to follow its current form owner, including when an external form is replaced.
Use `controller.setForm(form)` to listen to a specific form, or
`controller.setForm(null)` to detach. The controller detaches on host disconnect.

### `ControlledIndexController`

Keeps an `activeIndex`/`defaultActiveIndex` pair controlled or uncontrolled.
The component supplies its own index normalization and change-event name,
and retains its decorated public accessors. Host writes are silent;
`request(index, trigger)` updates uncontrolled state and emits a composed,
bubbling event, or only reports the request when the host controls the index.
The controller does not move or render items.

### `DragGestureController`

A low-level `ReactiveController` for one primary pointer. Dedicated handles can
activate immediately, while scrollable surfaces can wait for axis intent and
reject movement dominated by the other axis. Lifecycle details include
coordinates, cumulative deltas, duration, pointer metadata, and velocity from a
100 ms recent-sample window.

The controller owns pointer capture and cleanup, but leaves state changes,
thresholds, logical direction, snapping, and action confirmation to its
consumer.

Changing options or detaching the host cancels an active gesture. Call
`dispose()` when removing the controller permanently; it releases pointer
capture and reports cancellation before removing itself from the host.

### `DragController`

A `ReactiveController` that adds pointer-driven drag-to-move to any `LitElement` host. It binds
to a configurable handle and constrains movement to the viewport, parent, or a custom bounding
element.

```ts
import { LitElement } from 'lit';
import { DragController } from '@rcarls/rc-common';

class MyPanel extends LitElement {
  private _drag = new DragController(this, {
    handle: () => this.shadowRoot!.querySelector('.titlebar')!,
    bounds: 'viewport', // 'viewport' | 'parent' | HTMLElement
    step: 4, // px per arrow-key press; Shift = 10×
  });
}
```

The controller pins explicit `top` and `left` values on the host the first time the user drags,
clearing centering transforms that would fight manual positioning. Pointer capture provides
reliable drag-end detection across shadow boundaries.

Use `setOptions()` to reconfigure an attached controller. Call `dispose()`
when removing it permanently; owned handle focusability is restored without
overwriting later author changes.

**Keyboard:** Arrow keys move by `step` px; Shift multiplies by 10.

**Options:**

| Option   | Type                                    | Default      | Description                   |
| -------- | --------------------------------------- | ------------ | ----------------------------- |
| `handle` | `() => HTMLElement \| null`             | host element | Drag handle element or getter |
| `bounds` | `'viewport' \| 'parent' \| HTMLElement` | `'viewport'` | Movement constraint boundary  |
| `step`   | `number`                                | `4`          | Arrow-key step in px          |

---

### `ResizeController`

A `ReactiveController` that adds pointer- and keyboard-driven resizing to any `LitElement` host.
It detects the cursor relative to all eight edges and corners with a configurable threshold band.
It also injects a small keyboard-accessible handle in the bottom-right corner.

```ts
import { LitElement } from 'lit';
import { ResizeController } from '@rcarls/rc-common';

class MyPanel extends LitElement {
  private _resize = new ResizeController(this, {
    threshold: 8, // edge hit-test band in px (half inside, half outside)
    step: 4, // px per arrow-key press; Shift = 10×
  });
}
```

It works alongside `DragController`: `ResizeController` registers a capture-phase listener that
intercepts pointer events before the drag handler.

`dispose()` removes the injected grip, listeners, and temporary handle styles.
Author styles and later author changes are preserved. Completed resize geometry
remains on the target.

**Options:**

| Option      | Type     | Default | Description               |
| ----------- | -------- | ------- | ------------------------- |
| `threshold` | `number` | `8`     | Edge detection band in px |
| `step`      | `number` | `4`     | Arrow-key step in px      |

---

### `AnchorController`

A `ReactiveController` that positions a floating element relative to an anchor using
[CSS Anchor Positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_anchor_positioning)
where the browser supports it fully, and script positioning with the same placement and flip
rules elsewhere.

```ts
import { LitElement } from 'lit';
import { AnchorController } from '@rcarls/rc-common';

class MyTooltip extends LitElement {
  private _anchor = new AnchorController(this, {
    anchor: () => document.querySelector('#trigger')!,
    floating: () => this.shadowRoot!.querySelector('#popup')!,
    disabled: () => !this.hasAttribute('open'),
  });
}
```

It injects a `<style>` block into `<head>` for the `anchor-name` and `position-anchor`
declarations. It supports `@position-try` fallback blocks for automatic flip behavior in native
browsers. The script fallback flips on its own and re-positions when the page scrolls or the
viewport, anchor, or floating element resizes.

**Options:**

| Option       | Type                                       | Default             | Description                                   |
| ------------ | ------------------------------------------ | ------------------- | --------------------------------------------- |
| `anchor`     | `Element \| () => Element \| null`         | required            | Anchor element or live getter                 |
| `floating`   | `Element \| () => Element \| null`         | required            | Floating element or live getter               |
| `placement`  | `AnchorPlacement`                          | `block-end-start`   | Logical side and cross-axis alignment         |
| `offset`     | `number`                                   | `4`                 | Gap from the anchor in pixels                 |
| `flip`       | `boolean`                                  | `true`              | Allow viewport fallback placements            |
| `disabled`   | `boolean \| () => boolean`                 | `false`             | Skip all positioning while inactive or closed |
| `shadowHost` | `HTMLElement \| () => HTMLElement \| null` | document stylesheet | Shadow host that owns the floating element    |

Use a live `disabled` getter for popups that stay mounted while closed. The
controller checks it before resolving writing mode or reading geometry, so a
closed popup does not pay placement cost during route mount.

---

### `RafScheduler`

`schedule(callback)` coalesces ordinary work to one animation frame.
`schedulePhased(sample, apply)` additionally coordinates every scheduler
instance in the module: all `sample` callbacks run before any `apply`
callback. Repeated schedules keep only the latest task, and disconnecting a
host cancels pending work.

Use `schedulePhased` when a component must read layout and then write reactive
state or inline geometry. Return a compact snapshot from `sample`; keep
calculation that does not need the DOM pure; perform mutations in `apply`.

---

### `FlowController`

Lifecycle-driven flow resolution is frame-settled. Connection, ancestor
direction changes, and resize signals sample writing mode and direction
in the shared frame read phase, then request the host update before paint. The
controller starts with horizontal left-to-right flow, so await the next frame
before reading derived rendered orientation or other flow-dependent state.

Call `refresh()` when an explicit operation requires the current flow
synchronously, including after a stylesheet-only writing-mode change. Pointer,
keyboard, and geometry interactions should continue to resolve flow at the
time of the interaction rather than relying on cached lifecycle state.

---

### `ScrollObserverController`

Scroll events are evaluated synchronously. Initial attachment is synchronous
by default so restored scroll state is immediately observable. Set
`initialEvaluation: 'frame'` when mounting many scroll-driven components: the
controller resolves the target and samples its initial offset in the shared
frame read phase, then attaches and applies state before paint.

Call `dispose()` when removing the observer permanently; it also cancels a
pending frame evaluation.

---

### `keyNavigation` directive

An `AsyncDirective` that adds WAI-ARIA keyboard navigation to any element part. It detects the
element's `role` to choose the navigation axis and delegates action names to a callback.

```ts
import { keyNavigation } from '@rcarls/rc-common';
import type { KeyboardNavigationAction } from '@rcarls/rc-common';

// Inside a Lit render() method:
html`
  <div role="menu" ${keyNavigation(this._onNavigate, {
    handleEscape: true,
    handleActivate: true,
  })}>
    <slot></slot>
  </div>
`;

private _onNavigate(action: KeyboardNavigationAction) {
  switch (action) {
    case 'next':    this.focusNext();   break;
    case 'prev':    this.focusPrev();   break;
    case 'start':   this.focusFirst();  break;
    case 'end':     this.focusLast();   break;
    case 'escape':  this.close();       break;
    case 'activate': this.activate();  break;
    case 'open-to-first': this.open('first'); break;
    case 'open-to-last':  this.open('last');  break;
  }
}
```

Navigation axis is inferred automatically from the element's `role`:

| Role                            | Default axis            |
| ------------------------------- | ----------------------- |
| `menu`, `listbox`, `tree`       | Vertical (Up/Down)      |
| `menubar`, `toolbar`, `tablist` | Horizontal (Left/Right) |
| `grid`, `treegrid`              | Both                    |

**Options:**

| Option           | Type                         | Default        | Description                                                  |
| ---------------- | ---------------------------- | -------------- | ------------------------------------------------------------ |
| `navigationAxis` | `'horizontal' \| 'vertical'` | auto from role | Override the navigation axis                                 |
| `handleNavAxis`  | `boolean`                    | `true`         | Respond to arrow keys on the nav axis                        |
| `handleOpenAxis` | `boolean`                    | `false`        | Respond to arrow keys on the perpendicular (open/close) axis |
| `handleEscape`   | `boolean`                    | `false`        | Fire `'escape'` action on Escape key                         |
| `handleActivate` | `boolean`                    | `false`        | Fire `'activate'` action on Enter/Space                      |

---

### Click delegation

`ClickDelegateController` extends plain primary clicks on a host surface to an
author-provided native anchor or button. It leaves clicks on nested interactive
content alone and rejects modifier-qualified or non-primary clicks because a
synthetic `.click()` cannot preserve alternate browser activation behavior.

```ts
import { LitElement } from 'lit';

import { ClickDelegateController } from '@rcarls/rc-common';

class ActionRow extends LitElement {
  constructor() {
    super();
    new ClickDelegateController(this, {
      target: () => this.querySelector<HTMLElement>(':scope > a[href], :scope > button'),
      disabled: () => this.hasAttribute('disabled'),
    });
  }
}
```

The target remains its own keyboard tab stop; delegation extends pointer reach
only. Pass `interactiveSelector` to change which descendants count as already
interactive.

---

### `isFocusable`

A utility function that returns `true` if an element should participate in keyboard navigation.
It checks native element types, including `<button>`, `<input>`, and `<a href>`, plus the presence
of a `tabindex` attribute. Disabled elements are always excluded.

```ts
import { isFocusable, type FocusableElement } from '@rcarls/rc-common';

const items = [...slot.assignedElements()].filter(isFocusable);
```

It does **not** check whether `tabindex` is at least zero because rc-common components mutate
tabindex values during roving-tabindex management. Any `tabindex` attribute is the correct signal.

---

### `nativeLabelText`

Returns the text that names a native control: its `aria-label`, else the joined text of its
`<label>` elements, excluding the control's own subtree, else `undefined`. A wrapping label
therefore omits a textarea's initial content or a select's options. The authored DOM stays
unchanged. An ID reference cannot cross into a shadow root, so a
component whose shadow-DOM surface stands in for a light-DOM control copies this text as the
surface's `aria-label`.

```ts
import { nativeLabelText } from '@rcarls/rc-common';

const label = nativeLabelText($textarea);

if (label) {
  $editor.setAttribute('aria-label', label);
} else {
  $editor.removeAttribute('aria-label');
}
```

## Browser support

The shared runtime follows the [core compatibility tiers](https://richardcarls.github.io/rc-webcomponents/guide/compatibility).
The feature notes below describe optional native paths within those tiers.

| Feature                     | Requirement                                       |
| --------------------------- | ------------------------------------------------- |
| Controllers and directives  | Core minimum tier                                 |
| `AnchorController` (native) | Chrome 125+, Safari 18+, Firefox (in development) |
| `AnchorController` (script) | Any browser supporting Web Components             |
