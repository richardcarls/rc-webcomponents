# `@rcarls/rc-combobox`

Editable combobox with filtering and optional allow-create behavior, configured
from native option data and following the
[WAI-ARIA Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).

Docs:
[https://richardcarls.github.io/rc-webcomponents/components/rc-combobox](https://richardcarls.github.io/rc-webcomponents/components/rc-combobox).

Extends `rc-select` with a text input and wraps a native slotted `<select>`.

## Installation

PowerShell:

```powershell
yarn.cmd add @rcarls/rc-combobox
```

Bash/zsh:

```bash
yarn add @rcarls/rc-combobox
```

## Import

```ts
import '@rcarls/rc-combobox/define';
```

## Basic Usage

```html
<label>
  Fruit
  <rc-combobox placeholder="Search fruit">
    <select name="fruit">
      <option value="apple">Apple</option>
      <option value="banana">Banana</option>
      <option value="cherry">Cherry</option>
    </select>
  </rc-combobox>
</label>
```

## Create and validate options

Add `allow-create` to show a **"Create 'X'"** option when the typed text has no exact match.
Selecting it inserts the new option into the native `<select>`, selects it, and
fires `rc-combobox-create`.

```html
<rc-combobox allow-create placeholder="Add tag">
  <select name="tags" multiple></select>
</rc-combobox>
```

### Validation

`rc-combobox-create` is cancelable. Call `event.preventDefault()` to block insertion when the
text fails validation. In a multiple dialog the event is deferred until Done, before the
selection commit. The default behavior (insert + select) runs otherwise.

```js
combobox.addEventListener('rc-combobox-create', (event) => {
  if (event.detail.text.trim().length < 2) {
    event.preventDefault();
    showError('Tag must be at least 2 characters.');
  }
});
```

### React: managing options as state

Call `preventDefault()` and add the new item to your React state instead. After React renders
the new `<option>`, set `el.value` in a `useEffect` to select it:

```tsx
import { useEffect, useRef, useState } from 'react';
import type { RCCombobox, RCComboboxCreateEvent } from '@rcarls/rc-combobox';
import '@rcarls/rc-combobox/define';

export function FrameworkPicker() {
  const [options, setOptions] = useState([{ value: 'lit', label: 'Lit' }]);
  const pendingValue = useRef<string | null>(null);
  const comboRef = useRef<RCCombobox>(null);

  useEffect(() => {
    const $combobox = comboRef.current;

    if (!$combobox) {
      return;
    }

    const handleCreate = (event: CustomEvent<RCComboboxCreateEvent>) => {
      event.preventDefault();
      const label = event.detail.text;
      const value = label.toLowerCase().replace(/\s+/g, '-');

      setOptions((current) =>
        current.some((option) => option.value === value)
          ? [...current]
          : [...current, { value, label }],
      );
      pendingValue.current = value;
    };

    $combobox.addEventListener('rc-combobox-create', handleCreate);
    return () => $combobox.removeEventListener('rc-combobox-create', handleCreate);
  }, []);

  useEffect(() => {
    const $combobox = comboRef.current;
    const value = pendingValue.current;

    if (!$combobox || !value) {
      return;
    }

    pendingValue.current = null;

    if (!$combobox.selectedValues.includes(value)) {
      $combobox.value = [...$combobox.selectedValues, value];
    }
  }, [options]);

  return (
    <rc-combobox ref={comboRef} allow-create placeholder="Add a framework…">
      <select name="frameworks" multiple aria-label="Frameworks">
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </rc-combobox>
  );
}
```

### Form usage: ephemeral options until committed

By default, created options are added to the native `<select>` and appear in `FormData` on submit
but are discarded on page reload. To persist them on submit, track them alongside the option list:

```js
const pending = new Set();

combobox.addEventListener('rc-combobox-create', (event) => {
  pending.add(event.detail.text.trim());
  // Default runs, so the option is inserted and selected.
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const selected = data.getAll('tags');
  const newValues = selected.filter((v) => pending.has(v));
  // Save newValues to the server; they become persisted options next load.
});
```

## Dialog Popup

Use `popup-mode="dialog"` when an anchored option list would leave too little usable
viewport, such as on a phone with the software keyboard open. The trigger opens a native modal
dialog with a dedicated search input and the option list. In a single combobox, picking or
creating an option commits it and closes the dialog. A multiple combobox adds the current chips
and a Done action, stages selections and newly created values, and commits them in one selection
change on Done. The leading close action, Escape, and imperative close discard the draft.

```html
<rc-combobox popup-mode="dialog" allow-create placeholder="Add categories">
  <select name="categories" multiple>
    <option value="quick">Quick meal</option>
    <option value="vegetarian">Vegetarian</option>
  </select>
</rc-combobox>
```

Choose the mode declaratively from your application’s viewport policy. The component latches
the mode for an open interaction, so changing `popupMode` does not replace an active popup.

## Controlled vs Uncontrolled

**Uncontrolled (default).** The component preserves the native selection on upgrade. Use
`<option selected>` to set a native default, or set `defaultValue` to supply the initial
selection. Listen to `rc-select-change` to observe changes. The JavaScript property
`defaultValue` accepts `string | string[]`.

**Controlled:** write `el.value` (the property) to drive selection programmatically. Writes are
silent, so no `rc-select-change` is dispatched. Update `el.value` in response to `rc-select-change`
to keep external state in sync.

```js
combobox.value = 'banana'; // single
combobox.value = ['apple', 'cherry']; // multiple
```

For `allow-create`, the same split applies to options:

- **Uncontrolled options:** let the default behavior add the new `<option>` to
  the native `<select>`.
- **Controlled options:** call `event.preventDefault()` on
  `rc-combobox-create` and manage `<option>` elements yourself (for example, in
  React state), then set `el.value` to include the new value.

## Localization

Built-in text follows the element's own `lang`, else `<html lang>`, and never an
ancestor's `lang`, which usually marks content. Override it per element with the
`messages` property, or for every instance with `registerMessages()` from
`@rcarls/rc-common` under `rc-combobox`. Keys: every `rc-select` key plus `search`. Text
registered under `rc-select` applies too, below text registered under `rc-combobox`. The
"Create" option reads `rc-listbox`, and the combobox passes its `lang` to its listbox. See the
[rc-common Localization section](https://github.com/richardcarls/rc-webcomponents/tree/develop/packages/rc-common#localization).

## API

| Property         | Type                                 | Description                                                                |
| ---------------- | ------------------------------------ | -------------------------------------------------------------------------- |
| `allowCreate`    | `boolean`                            | Shows a create option for unmatched input.                                 |
| `filterStrategy` | `'prefix' \| 'contains' \| function` | Controls option filtering.                                                 |
| `popupMode`      | `'popover' \| 'dialog'`              | Chooses an anchored popup or modal dialog. Defaults to `'popover'`.        |
| `open`           | `boolean`                            | Inherited from `rc-select`; reflects whether the popup is open.            |
| `multiple`       | `boolean`                            | Inherited from `rc-select`; enables multiple selection and chip rendering. |
| `disabled`       | `boolean`                            | Inherited from `rc-select`; disables the input and popup trigger.          |
| `placeholder`    | `string`                             | Inherited from `rc-select`; input placeholder when no value is selected.   |
| `display`        | `'auto' \| 'chips' \| 'compact'`     | Inherited from `rc-select`; controls multiple-value presentation.          |
| `value`          | `string \| string[]`                 | Inherited committed selection. Host writes are silent.                     |
| `defaultValue`   | `string \| string[] \| undefined`    | Inherited JS-only initial value for uncontrolled usage.                    |
| `options`        | `ListboxOption[] \| undefined`       | Inherited JS-only option-data override.                                    |
| `selectedValues` | `string[]`                           | Inherited read-only snapshot of selected values.                           |

The inherited `openPopup()` and `closePopup()` methods control the popup
imperatively. Like other host-driven writes, these calls do not dispatch a
selection-change event.

## Events

| Event                | Detail                          | Description                                             |
| -------------------- | ------------------------------- | ------------------------------------------------------- |
| `rc-combobox-create` | `{ text: string }`              | Cancelable event fired before a new option is inserted. |
| `rc-select-change`   | `{ value: string \| string[] }` | Inherited selection-change event.                       |
| `rc-select-open`     | none                            | Inherited event fired when the popup opens.             |
| `rc-select-close`    | none                            | Inherited event fired when the popup closes.            |

## Accessibility

- Input uses `role="combobox"` with `aria-autocomplete="list"`.
- Dialog mode exposes a dialog-valued combobox trigger and moves filtering into the modal.
- Popup navigation uses `aria-activedescendant`.
- The slotted native `<select>` remains the form value source.
