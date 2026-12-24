# `@rcarls/rc-select`

Select-only combobox backed by a native `<select>`, following the
[WAI-ARIA Combobox pattern][readme-reference-1].

Docs: [rc-select documentation][readme-reference-2].

## Installation

PowerShell:

```powershell
yarn.cmd add @rcarls/rc-select
```

Bash/zsh:

```bash
yarn add @rcarls/rc-select
```

## Import

```ts
import '@rcarls/rc-select/define';
```

## Basic Usage

```html
<label>
  Fruit
  <rc-select placeholder="Choose fruit">
    <select name="fruit">
      <option value="">Choose fruit</option>
      <option value="apple">Apple</option>
      <option value="banana">Banana</option>
      <option value="cherry" disabled>Cherry</option>
    </select>
  </rc-select>
</label>
```

## Dialog popup

Set `popup-mode="dialog"` when an anchored listbox would leave too little usable viewport. The
component manages a fullscreen native dialog with a leading close action, title, and
option list.

In a single select, picking an option commits it and closes the dialog, like the native picker.
Arrow keys move the choice without committing it. A multiple select adds the current chips and a
Done action, and stages option and chip changes until Done. Committing updates the native
`<select>` and fires one `rc-select-change`; the leading close action, Escape, and imperative
close discard the draft.

```html
<rc-select popup-mode="dialog" placeholder="Choose categories" multiple>
  <select name="categories" multiple>
    <option value="quick">Quick meal</option>
    <option value="vegetarian">Vegetarian</option>
  </select>
</rc-select>
```

## API

| Property / method          | Type                             | Description                                               |
| -------------------------- | -------------------------------- | --------------------------------------------------------- |
| `open`                     | `boolean`                        | Current popup state.                                      |
| `multiple`                 | `boolean`                        | Mirrors the slotted `<select multiple>` state.            |
| `disabled`                 | `boolean`                        | Mirrors the slotted `<select disabled>` state.            |
| `placeholder`              | `string`                         | Text shown when no value is selected.                     |
| `display`                  | `'auto' \| 'chips' \| 'compact'` | Controls multi-select display.                            |
| `popupMode`                | `'popover' \| 'dialog'`          | Chooses anchored or transactional dialog presentation.    |
| `messages`                 | `Partial<RCSelectMessages>`      | Built-in text overrides; see Localization.                |
| `dialogCancelButton`       | `'visible' \| 'hidden'`          | Shows or hides the leading close action.                  |
| `value`                    | `string \| string[]`             | Controlled selection. Programmatic writes apply silently. |
| `openPopup()`              | `void`                           | Opens the listbox popover.                                |
| `closePopup(returnFocus?)` | `void`                           | Closes the listbox and optionally restores focus.         |

## Localization

Built-in text follows the element's own `lang`, else `<html lang>`, and never an
ancestor's `lang`, which usually marks content. Override it per element with the
`messages` property, or for every instance with `registerMessages()` from
`@rcarls/rc-common` under `rc-select`. Keys: `options`, `selectedItems`, `remove`,
`removeCreated`, `summary`, `done`, `cancel`. See the
[rc-common Localization section](https://github.com/richardcarls/rc-webcomponents/tree/develop/packages/rc-common#localization).

See the [component message catalog][readme-reference-3] for the complete list.

## Events

| Event              | Detail                                       | Description                     |
| ------------------ | -------------------------------------------- | ------------------------------- |
| `rc-select-change` | `{ value, selectedValues, selectedOptions }` | Reports user selection changes. |
| `rc-select-open`   | none                                         | Fires when the popup opens.     |
| `rc-select-close`  | none                                         | Fires when the popup closes.    |

Use `event.detail.selectedOptions` when you need the labels alongside the submitted values.

## Accessibility

- Trigger uses `role="combobox"`, `aria-haspopup="listbox"`, and
  `aria-activedescendant`.
- The popup uses `rc-listbox` for `role="listbox"` and option state.
- Accessible name is copied from the slotted select label or `aria-label` unless
  the trigger has an explicit label.

[readme-reference-1]: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
[readme-reference-2]: https://richardcarls.github.io/rc-webcomponents/components/rc-select
[readme-reference-3]: https://richardcarls.github.io/rc-webcomponents/components/rc-select#localization
