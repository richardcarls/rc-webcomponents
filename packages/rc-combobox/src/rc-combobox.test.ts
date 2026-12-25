import { html } from 'lit';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-lit';

import { registerMessages } from '@rcarls/rc-common';
import './define.js';
import type { RCListbox } from '@rcarls/rc-listbox';
import type { RCCombobox, RCComboboxPopupMode } from './rc-combobox.js';
import { expectNoA11yViolations } from '../../../test-helpers/a11y.js';
import { expectIconBoxContract } from '../../../test-helpers/icon-slot.js';
import { stubMediaFeatures } from '../../../test-helpers/media.js';
import { expectFieldColorsToSwitchTogether } from '../../../test-helpers/transitions.js';

function makeCombobox(opts?: {
  multiple?: boolean;
  allowCreate?: boolean;
  placeholder?: string;
  popupMode?: RCComboboxPopupMode;
  required?: boolean;
}) {
  return html`
    <rc-combobox
      ?multiple=${opts?.multiple ?? false}
      ?allow-create=${opts?.allowCreate ?? false}
      placeholder=${opts?.placeholder ?? 'Search...'}
      popup-mode=${opts?.popupMode ?? 'popover'}
    >
      <select
        aria-label="Fruit"
        ?multiple=${opts?.multiple ?? false}
        ?required=${opts?.required ?? false}
      >
        <option value="apple">Apple</option>
        <option value="banana">Banana</option>
        <option value="cherry" disabled>Cherry</option>
      </select>
    </rc-combobox>
  `;
}

// getByRole('combobox') times out in Firefox when rc-listbox[popover="manual"] is
// a sibling in the same shadow root, access the shadow DOM directly instead.
async function getHost(screen: ReturnType<typeof render>): Promise<RCCombobox> {
  const $host = screen.container.querySelector('rc-combobox') as RCCombobox;

  await $host.updateComplete;

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelectorAll('rc-listbox [role="option"]')).toHaveLength(3);
  });

  return $host;
}

test('listbox fades in and out through CSS alone, with no JavaScript gating the timing', async () => {
  const screen = render(makeCombobox());
  const host = await getHost(screen);
  const listbox = host.renderRoot.querySelector<HTMLElement>('[part="listbox"]')!;

  expect(getComputedStyle(listbox).opacity).toBe('0');
  expect(getComputedStyle(listbox).transitionDuration).not.toBe('0s');

  // openPopup()/closePopup() are synchronous; nothing waits on a transition.
  host.openPopup();

  await new Promise((resolve) => requestAnimationFrame(resolve));

  await Promise.all(
    listbox.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
  );

  // WebKit can expose the transition after the first animation snapshot and
  // resolve its finished promise just before computed style reaches rest.
  await vi.waitFor(() => expect(getComputedStyle(listbox).opacity).toBe('1'));

  host.closePopup(false);

  await new Promise((resolve) => requestAnimationFrame(resolve));

  await Promise.all(
    listbox.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
  );

  expect(getComputedStyle(listbox).opacity).toBe('0');
});

test('input has role="combobox", aria-haspopup="listbox", aria-autocomplete="list"', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  expect($input.tagName).toBe('INPUT');
  expect($input.getAttribute('role')).toBe('combobox');
  expect($input.getAttribute('aria-haspopup')).toBe('listbox');
  expect($input.getAttribute('aria-autocomplete')).toBe('list');
  expect($input.getAttribute('aria-controls')).toBe('listbox');
  expect($input.getAttribute('aria-expanded')).toBe('false');
  expect($input.parentElement).toHaveClass('value');
  expect($host.renderRoot.querySelector('#toggle')?.parentElement?.id).toBe('anchor');
});

test('dialog mode stages selection until Done and restores trigger focus', async () => {
  const screen = render(makeCombobox({ multiple: true, popupMode: 'dialog' }));
  const $host = await getHost(screen);
  const $trigger = $host.renderRoot.querySelector<HTMLElement>('#trigger')!;
  const changeHandler = vi.fn();

  // Axe must sample the resting colors, not the transparent first frame of
  // rc-dialog's entrance fade. Zeroing the shared effect duration preserves
  // the open-state accessibility audit without making it refresh-driver bound.
  $host.style.setProperty('--rc-motion-effects-duration-default', '0ms');
  $host.addEventListener('rc-select-change', changeHandler);
  $trigger.focus();
  $trigger.click();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  await expectNoA11yViolations($host);

  const $dialogInput = $host.renderRoot.querySelector<HTMLInputElement>('#dialog-input')!;
  const $listbox = $host.renderRoot.querySelector('#dialog-listbox')!;

  expect($trigger.getAttribute('aria-haspopup')).toBe('dialog');
  expect($host.shadowRoot!.activeElement).toBe($dialogInput);

  $listbox
    .querySelector<HTMLElement>('[data-value="apple"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await $host.updateComplete;

  expect($host.open).toBe(true);
  expect($host.selectedValues).toEqual([]);
  expect(changeHandler).not.toHaveBeenCalled();

  expect($host.renderRoot.querySelector('[part~="dialog-selected"]')?.textContent).toContain(
    'Apple',
  );

  $host.renderRoot.querySelector<HTMLButtonElement>('[part~="dialog-confirm"]')!.click();

  await $host.updateComplete;

  expect($host.open).toBe(false);
  expect($host.selectedValues).toEqual(['apple']);
  expect(changeHandler).toHaveBeenCalledOnce();

  // The first chip moves the trigger beside the chips, so focus follows it to the new button.
  expect($host.shadowRoot!.activeElement).toBe($host.renderRoot.querySelector('#trigger'));
});

test('dialog options remain readable on hover, keyboard navigation and selection', async () => {
  const $host = await getHost(render(makeCombobox({ multiple: true, popupMode: 'dialog' })));

  $host.style.setProperty('--rc-motion-effects-duration-default', '0ms');
  $host.openPopup();
  await $host.updateComplete;

  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#dialog-input')!;
  const $apple = $host.renderRoot.querySelector<HTMLElement>(
    '#dialog-listbox [data-value="apple"]',
  )!;

  await vi.waitFor(() => expect($host.shadowRoot!.activeElement).toBe($input));
  await userEvent.hover($apple);
  expect($apple.matches(':hover')).toBe(true);
  await expectNoA11yViolations($host);

  await userEvent.hover($input);
  await userEvent.keyboard('{ArrowDown}');
  await $host.updateComplete;
  expect(activeValue($host, $input)).toBe('apple');
  expect($apple.matches(':hover')).toBe(false);
  await expectNoA11yViolations($host);

  await userEvent.keyboard('{Enter}{ArrowDown}');
  await $host.updateComplete;
  expect($apple.getAttribute('aria-selected')).toBe('true');
  expect(activeValue($host, $input)).toBe('banana');
  await expectNoA11yViolations($host);

  $host.closePopup(false);
  await $host.updateComplete;
});

test('dialog mode draws the cancel icon at 24px inside its 44px target', async () => {
  const screen = render(makeCombobox({ popupMode: 'dialog' }));
  const $host = await getHost(screen);

  $host.openPopup();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $cancel = $host.renderRoot.querySelector<HTMLElement>('[part~="dialog-cancel"]')!;
  const $icon = $host.renderRoot.querySelector<SVGElement>('[part~="dialog-cancel-icon"]')!;
  const cancelBox = $cancel.getBoundingClientRect();
  const iconBox = $icon.getBoundingClientRect();

  expect(cancelBox.width).toBeGreaterThanOrEqual(44);
  expect(iconBox.width).toBeCloseTo(24, 0);
  expect(iconBox.height).toBeCloseTo(24, 0);
  // Centered in the target.
  expect(iconBox.left - cancelBox.left).toBeCloseTo(cancelBox.right - iconBox.right, 0);
});

test('dialog mode follows a native close request such as Android Back', async () => {
  const screen = render(makeCombobox({ multiple: true, popupMode: 'dialog' }));
  const $host = await getHost(screen);
  const closeHandler = vi.fn();

  $host.addEventListener('rc-select-close', closeHandler);
  $host.openPopup();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  $host.renderRoot
    .querySelector('#dialog-listbox')!
    .querySelector<HTMLElement>('[data-value="apple"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  $host.renderRoot.querySelector<HTMLDialogElement>('#dialog')!.close();

  await vi.waitFor(() => {
    expect($host.open).toBe(false);
  });

  expect(closeHandler).toHaveBeenCalledOnce();
  expect($host.selectedValues).toEqual([]);
});

test('dialog mode defers unmatched value creation and selection until Done', async () => {
  const screen = render(makeCombobox({ allowCreate: true, multiple: true, popupMode: 'dialog' }));
  const $host = await getHost(screen);
  const createHandler = vi.fn();
  const changeHandler = vi.fn();

  $host.addEventListener('rc-combobox-create', createHandler);
  $host.addEventListener('rc-select-change', changeHandler);

  $host.openPopup();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#dialog-input')!;

  $input.value = 'Mango';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await $host.updateComplete;

  $host.renderRoot
    .querySelector('#dialog-listbox')!
    .querySelector<HTMLElement>('[data-action="create"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await $host.updateComplete;

  expect($host.open).toBe(true);
  expect($host.selectedValues).toEqual([]);
  expect(createHandler).not.toHaveBeenCalled();
  expect(changeHandler).not.toHaveBeenCalled();

  expect(
    Array.from($host.querySelector('select')!.options, (option) => option.value),
  ).not.toContain('Mango');

  $host.renderRoot.querySelector<HTMLButtonElement>('[part~="dialog-confirm"]')!.click();
  await $host.updateComplete;

  expect($host.selectedValues).toEqual(['Mango']);
  expect(createHandler).toHaveBeenCalledOnce();
  expect(changeHandler).toHaveBeenCalledOnce();

  expect(Array.from($host.querySelector('select')!.options, (option) => option.value)).toContain(
    'Mango',
  );
});

test('dialog mode discards provisional creations when it closes without Done', async () => {
  const screen = render(makeCombobox({ allowCreate: true, multiple: true, popupMode: 'dialog' }));
  const $host = await getHost(screen);
  const createHandler = vi.fn();

  $host.addEventListener('rc-combobox-create', createHandler);
  $host.openPopup();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#dialog-input')!;

  $input.value = 'Mango';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await $host.updateComplete;

  $host.renderRoot
    .querySelector('#dialog-listbox')!
    .querySelector<HTMLElement>('[data-action="create"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await $host.updateComplete;
  $host.closePopup();

  expect(createHandler).not.toHaveBeenCalled();
  expect($host.selectedValues).toEqual([]);

  expect(
    Array.from($host.querySelector('select')!.options, (option) => option.value),
  ).not.toContain('Mango');
});

test('dialog mode omits a provisional selection when creation is prevented on Done', async () => {
  const screen = render(makeCombobox({ allowCreate: true, multiple: true, popupMode: 'dialog' }));
  const $host = await getHost(screen);
  const changeHandler = vi.fn();

  $host.addEventListener('rc-combobox-create', (event) => event.preventDefault());
  $host.addEventListener('rc-select-change', changeHandler);
  $host.openPopup();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#dialog-input')!;

  $input.value = 'Mango';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await $host.updateComplete;

  $host.renderRoot
    .querySelector('#dialog-listbox')!
    .querySelector<HTMLElement>('[data-action="create"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await $host.updateComplete;
  $host.renderRoot.querySelector<HTMLButtonElement>('[part~="dialog-confirm"]')!.click();
  await $host.updateComplete;

  expect(changeHandler).not.toHaveBeenCalled();
  expect($host.selectedValues).toEqual([]);

  expect(
    Array.from($host.querySelector('select')!.options, (option) => option.value),
  ).not.toContain('Mango');
});

test('rc-combobox has no automated accessibility violations', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);

  await expectNoA11yViolations($host);

  $host.openPopup();
  await $host.updateComplete;
  await expectNoA11yViolations($host);
});

test('the toggle icon keeps its own size inside the toggle button', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $icon = $host.renderRoot.querySelector('#toggle svg')!;
  const box = $icon.getBoundingClientRect();

  // The 1.1em box at the default 16px font, drawn so the chevron is 10 by 6.
  expect(box.width).toBeCloseTo(17.6, 1);
  expect(box.height).toBeCloseTo(17.6, 1);
});

test('options appear in listbox from slotted <select>', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);

  $host.openPopup();
  await $host.updateComplete;

  const $listbox = $host.renderRoot.querySelector('rc-listbox')!;
  const $opts = $listbox.querySelectorAll('[role="option"]');

  expect($opts).toHaveLength(3);
});

test('shared item tokens flow into the internal listbox option rows', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);

  $host.style.setProperty('--rc-item-gap', '9px');
  $host.style.setProperty('--rc-item-padding-block', '5px');
  $host.style.setProperty('--rc-item-padding-inline', '7px');
  $host.openPopup();
  await $host.updateComplete;

  const $listbox = $host.renderRoot.querySelector('rc-listbox')!;
  const $option = $listbox.querySelector('[role="option"]') as HTMLElement;
  const styles = getComputedStyle($option);

  expect(styles.gap).toBe('9px');
  expect(styles.paddingBlockStart).toBe('5px');
  expect(styles.paddingInlineStart).toBe('7px');
});

test('typing opens the popup and filters listbox options', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  $input.value = 'ban';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await $host.updateComplete;

  const $listbox = $host.renderRoot.querySelector('rc-listbox')!;
  const $apple = $listbox.querySelector<HTMLElement>('[data-value="apple"]')!;
  const $banana = $listbox.querySelector<HTMLElement>('[data-value="banana"]')!;

  expect($host.open).toBe(true);
  expect($apple.hidden).toBe(true);
  expect($banana.hidden).toBe(false);
});

test('ArrowDown opens to the first option and Enter selects it', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;
  const changeHandler = vi.fn();

  $host.addEventListener('rc-select-change', changeHandler);

  // Open popup via real focus so hidePopover() restores focus correctly
  $input.focus();
  await $host.updateComplete;

  $input.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
  );

  await $host.updateComplete;

  expect($host.open).toBe(true);
  expect($input.getAttribute('aria-activedescendant')).toBeTruthy();

  $input.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
  );

  await $host.updateComplete;

  expect(changeHandler).toHaveBeenCalledOnce();
  expect($host.open).toBe(false);
  expect($input.value).toBe('Apple');
  expect(changeHandler.mock.calls[0][0].detail.selectedValues).toEqual(['apple']);

  expect(changeHandler.mock.calls[0][0].detail.selectedOptions).toEqual([
    { value: 'apple', label: 'Apple', disabled: false },
  ]);
});

test('selecting an option dispatches native input and change on the slotted select', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;
  const $nativeSel = $host.querySelector('select')!;
  const onInput = vi.fn();
  const onChange = vi.fn();

  $nativeSel.addEventListener('input', onInput);
  $nativeSel.addEventListener('change', onChange);

  $input.focus();
  await $host.updateComplete;

  $input.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
  );

  await $host.updateComplete;

  $input.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
  );

  await $host.updateComplete;

  expect(onInput).toHaveBeenCalledOnce();
  expect(onChange).toHaveBeenCalledOnce();
});

test('focus() and blur() forward to the input trigger, inherited from rc-select', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  $host.focus();
  expect($host.shadowRoot!.activeElement).toBe($input);

  $host.blur();
  expect($host.shadowRoot!.activeElement).toBe(null);
});

test('required on the slotted select reflects as aria-required on the input trigger', async () => {
  const screen = render(makeCombobox({ required: true }));
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  expect($input.getAttribute('aria-required')).toBe('true');
});

test('Escape clears filter and closes popup', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  $input.value = 'ban';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await $host.updateComplete;

  $input.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
  );

  await $host.updateComplete;

  expect($host.open).toBe(false);
  expect($input.value).toBe('');
});

test('the filter turns off automatic capitalization unless typed text can become a label', async () => {
  for (const popupMode of ['popover', 'dialog'] as const) {
    const screen = render(makeCombobox({ popupMode }));
    const $host = await getHost(screen);

    if (popupMode === 'dialog') {
      $host.openPopup();
      await $host.updateComplete;
    }

    const $input = $host.renderRoot.querySelector<HTMLInputElement>(
      popupMode === 'dialog' ? '#dialog-input' : '#trigger',
    )!;

    expect($input.getAttribute('autocapitalize')).toBe('none');

    $host.allowCreate = true;
    await $host.updateComplete;
    expect($input.hasAttribute('autocapitalize')).toBe(false);

    $host.allowCreate = false;
    await $host.updateComplete;
    expect($input.getAttribute('autocapitalize')).toBe('none');

    screen.unmount();
  }
});

test('allowcreate: unmatched input dispatches and creates public native/listbox state', async () => {
  const screen = render(makeCombobox({ allowCreate: true }));
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;
  const $nativeSelect = $host.querySelector('select')!;
  const createHandler = vi.fn();

  $host.addEventListener('rc-combobox-create', createHandler);

  $input.value = 'mango';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await $host.updateComplete;

  const $createOption = $host.renderRoot.querySelector<HTMLElement>('[data-action="create"]')!;

  expect($createOption.textContent).toContain('mango');

  $createOption.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  await $host.updateComplete;

  expect(createHandler).toHaveBeenCalledOnce();
  expect(createHandler.mock.calls[0][0].detail.text).toBe('mango');
  expect($host.selectedValues).toEqual(['mango']);
  expect(Array.from($nativeSelect.options, (option) => option.value)).toContain('mango');

  $host.openPopup();
  await $host.updateComplete;

  const values = Array.from(
    $host.renderRoot.querySelector('rc-listbox')!.querySelectorAll('[role="option"]'),
    (option) => option.getAttribute('data-value'),
  );

  expect(values).toContain('mango');
});

test('allowcreate: "Create X" does not appear for exact match', async () => {
  const screen = render(makeCombobox({ allowCreate: true }));
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  $input.value = 'Apple';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await $host.updateComplete;

  const $createOpt = $host.renderRoot.querySelector('[data-action="create"]');

  expect($createOpt).toBeNull();
});

test('allowcreate: preventDefault on rc-combobox-create cancels insertion', async () => {
  const screen = render(makeCombobox({ allowCreate: true }));
  const $host = await getHost(screen);

  $host.addEventListener('rc-combobox-create', (e: Event) => e.preventDefault());

  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  $input.value = 'mango';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await $host.updateComplete;

  const $createEl = $host.renderRoot.querySelector<HTMLElement>('[data-action="create"]')!;

  $createEl.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await $host.updateComplete;

  expect($host.selectedValues).not.toContain('mango');

  expect(
    Array.from($host.querySelector('select')!.options, (option) => option.value),
  ).not.toContain('mango');
});

test('multiple: selection stays open, renders chips, clears input, and emits array detail', async () => {
  const screen = render(makeCombobox({ multiple: true }));
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;
  const handler = vi.fn();

  $host.addEventListener('rc-select-change', handler);

  $input.value = 'app';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await $host.updateComplete;

  $host.renderRoot
    .querySelector('rc-listbox')!
    .querySelector<HTMLElement>('[data-value="apple"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await $host.updateComplete;

  expect($host.open).toBe(true);
  expect($host.multiple).toBe(true);
  expect($host.selectedValues).toEqual(['apple']);
  expect($input.value).toBe('');

  const $chips = $host.renderRoot.querySelectorAll('[part~="chip"]');

  expect($chips).toHaveLength(1);
  expect($chips[0].textContent).toContain('Apple');
  expect(Array.isArray(handler.mock.calls[0][0].detail.value)).toBe(true);
  expect(handler.mock.calls[0][0].detail.selectedValues).toEqual(['apple']);
});

test('multiple: chips render from value property', async () => {
  const screen = render(makeCombobox({ multiple: true }));
  const $host = screen.container.querySelector('rc-combobox') as RCCombobox;

  $host.value = ['apple', 'banana'];

  await getHost(screen);

  const $chips = $host.renderRoot.querySelectorAll('[part~="chip"]');

  expect($host.selectedValues).toEqual(['apple', 'banana']);
  expect($chips).toHaveLength(2);

  const $chip = $chips[0].closest('rc-chip')!;
  const $label = $chips[0].querySelector<HTMLElement>('[part~="chip-label"]')!;
  const $remove = $chip.shadowRoot!.querySelector<HTMLElement>('[part="remove"]')!;

  expect($label.getBoundingClientRect().right).toBeLessThanOrEqual(
    $remove.getBoundingClientRect().left,
  );
});

test('multiple: chip touch-target overlap is returned between wrapped rows', async () => {
  const screen = render(makeCombobox({ multiple: true }));
  const $host = screen.container.querySelector('rc-combobox') as RCCombobox;

  $host.style.cssText =
    'inline-size: 9rem; --rc-chip-block-size: 32px; --rc-chip-touch-target-block-size: 48px; ' +
    '--rc-chip-touch-target-overlap-block-start: 8px; --rc-chip-touch-target-overlap-block-end: 8px; ' +
    '--rc-combobox-chip-padding-block: 0;';

  $host.value = ['apple', 'banana'];

  await getHost(screen);

  const [first, second] = [...$host.renderRoot.querySelectorAll('[part~="chip"]')].map(($chip) =>
    $chip.getBoundingClientRect(),
  );

  expect(second.top).toBeGreaterThan(first.top);
  expect(second.top - first.bottom).toBeCloseTo(16, 0);
});

test('--rc-combobox-toggle-icon-size controls the toggle inline size and icon box', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);

  $host.style.setProperty('--rc-combobox-toggle-icon-size', '37px');
  await $host.updateComplete;

  const $toggle = $host.renderRoot.querySelector<HTMLButtonElement>('#toggle')!;
  const $box = $host.renderRoot.querySelector<HTMLElement>('#toggle-icon')!;

  expect(getComputedStyle($toggle).inlineSize).toBe('37px');
  expect(getComputedStyle($box).blockSize).toBe('37px');
});

test('toggle button click opens and closes the popup', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $toggle = $host.renderRoot.querySelector<HTMLButtonElement>('#toggle')!;

  $toggle.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await $host.updateComplete;

  expect($host.open).toBe(true);

  $toggle.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await $host.updateComplete;

  expect($host.open).toBe(false);
});

test('touch tap (pointerdown + pointerup) selects active option, closes popup, sets input value', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  $host.openPopup();
  await $host.updateComplete;

  const $listbox = $host.renderRoot.querySelector('rc-listbox')!;
  const $option = $listbox.querySelector<HTMLElement>('[data-value="apple"]')!;

  $option.dispatchEvent(
    new PointerEvent('pointerdown', {
      pointerType: 'touch',
      pointerId: 0,
      bubbles: true,
      cancelable: true,
    }),
  );

  $option.dispatchEvent(
    new PointerEvent('pointerup', {
      pointerType: 'touch',
      pointerId: 0,
      bubbles: true,
      cancelable: true,
    }),
  );

  await $host.updateComplete;

  expect($host.open).toBe(false);
  expect($input.value).toBe('Apple');
  expect($host.selectedValues).toEqual(['apple']);
});

test('touch pointerdown alone (no pointerup) does not select, so scrolling is not intercepted', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  $host.openPopup();
  await $host.updateComplete;

  const $listbox = $host.renderRoot.querySelector('rc-listbox')!;

  $listbox.querySelector<HTMLElement>('[data-value="apple"]')!.dispatchEvent(
    new PointerEvent('pointerdown', {
      pointerType: 'touch',
      pointerId: 0,
      bubbles: true,
      cancelable: true,
    }),
  );

  await $host.updateComplete;

  expect($host.open).toBe(true);
  expect($input.value).not.toBe('Apple');
  expect($host.selectedValues).toEqual([]);
});

const touchPointer = (type: string, clientX = 0, clientY = 0) =>
  new PointerEvent(type, {
    pointerType: 'touch',
    pointerId: 0,
    clientX,
    clientY,
    bubbles: true,
    cancelable: true,
  });

// Desktop Firefox ships with touch events off, so it has no Touch or
// TouchEvent constructor; a plain Event carrying the fields the controller
// reads stands in on every engine.
const touchEvent = ($target: Element, type: string, clientX = 0, clientY = 0) => {
  const touch = { identifier: 0, target: $target, clientX, clientY };
  const event = new Event(type, { bubbles: true, composed: true });

  return Object.assign(event, {
    touches: type === 'touchend' ? [] : [touch],
    changedTouches: [touch],
  });
};

const touchClick = () => new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 });

async function openWithOptions(opts?: Parameters<typeof makeCombobox>[0]) {
  const screen = render(makeCombobox(opts));
  const $host = await getHost(screen);

  $host.openPopup();
  await $host.updateComplete;

  const $listbox = $host.renderRoot.querySelector('rc-listbox')!;

  return {
    $host,
    $apple: $listbox.querySelector<HTMLElement>('[data-value="apple"]')!,
    $banana: $listbox.querySelector<HTMLElement>('[data-value="banana"]')!,
  };
}

test('touch tap the browser cancels (pointercancel + touchend + click) still selects', async () => {
  // Firefox Android cancels a stationary tap inside a scrollable listbox,
  // then confirms it with click.
  const { $host, $apple } = await openWithOptions();

  $apple.dispatchEvent(touchPointer('pointerdown'));
  $apple.dispatchEvent(touchPointer('pointercancel'));
  $apple.dispatchEvent(touchEvent($apple, 'touchend'));
  $apple.dispatchEvent(touchClick());
  await $host.updateComplete;

  expect($host.selectedValues).toEqual(['apple']);
});

test('touch scroll the browser cancels (no click) does not select', async () => {
  const { $host, $apple, $banana } = await openWithOptions();

  $apple.dispatchEvent(touchPointer('pointerdown'));
  $apple.dispatchEvent(touchPointer('pointercancel'));
  $apple.dispatchEvent(touchEvent($apple, 'touchend'));
  await $host.updateComplete;

  expect($host.open).toBe(true);
  expect($host.selectedValues).toEqual([]);

  // A later click elsewhere must not resurrect the canceled touch.
  $banana.dispatchEvent(touchClick());
  await $host.updateComplete;

  expect($host.selectedValues).toEqual([]);
});

test('canceled touch that then scrolls past the tap threshold ignores a click on the same option', async () => {
  const { $host, $apple } = await openWithOptions();

  $apple.dispatchEvent(touchPointer('pointerdown', 10, 10));
  $apple.dispatchEvent(touchPointer('pointercancel', 10, 10));
  $apple.dispatchEvent(touchEvent($apple, 'touchmove', 10, 40));
  $apple.dispatchEvent(touchClick());
  await $host.updateComplete;

  expect($host.selectedValues).toEqual([]);
});

test('delayed click on the same option after a canceled touch ends does not select', async () => {
  const { $host, $apple } = await openWithOptions();

  $apple.dispatchEvent(touchPointer('pointerdown'));
  $apple.dispatchEvent(touchPointer('pointercancel'));
  $apple.dispatchEvent(touchEvent($apple, 'touchend'));
  await new Promise((resolve) => setTimeout(resolve, 650));
  $apple.dispatchEvent(touchClick());
  await $host.updateComplete;

  expect($host.selectedValues).toEqual([]);
});

test('touch tap with pointerup is not activated twice by the follow-up click', async () => {
  const screen = render(makeCombobox({ multiple: true }));
  const $host = await getHost(screen);

  $host.openPopup();
  await $host.updateComplete;

  const $option = $host.renderRoot
    .querySelector('rc-listbox')!
    .querySelector<HTMLElement>('[data-value="apple"]')!;

  $option.dispatchEvent(touchPointer('pointerdown'));
  $option.dispatchEvent(touchPointer('pointerup'));
  $option.dispatchEvent(touchClick());
  await $host.updateComplete;

  expect($host.selectedValues).toEqual(['apple']);
});

test('composition input events (mobile IME) still filter the listbox', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  // Simulate an intermediate composition update from a mobile IME keyboard
  // (e.g. Gboard predictive text) — _handleInput doesn't special-case
  // isComposing, so composition and committed input are handled identically.
  $input.value = 'ba';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true, data: 'ba' }));
  await $host.updateComplete;

  const $listbox = $host.renderRoot.querySelector('rc-listbox')!;
  const $apple = $listbox.querySelector<HTMLElement>('[data-value="apple"]')!;
  const $banana = $listbox.querySelector<HTMLElement>('[data-value="banana"]')!;

  expect($apple.hidden).toBe(true);
  expect($banana.hidden).toBe(false);
});

test('autofill-style input event (inputType: insertReplacementText) is handled without error', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  // Mobile autofill/contact-suggestion services can replace the whole field
  // value in one InputEvent instead of a typed sequence.
  $input.value = '123 Autofilled Ave';

  $input.dispatchEvent(
    new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText' }),
  );

  await $host.updateComplete;

  const $listbox = $host.renderRoot.querySelector('rc-listbox')!;
  const $options = Array.from($listbox.querySelectorAll<HTMLElement>('[role="option"]'));

  expect($host.open).toBe(true);
  expect($options.every(($opt) => $opt.hidden)).toBe(true);
});

test.each([
  ['ltr', 'ArrowLeft'],
  ['rtl', 'ArrowRight'],
] as const)(
  'multiple: the arrow toward the inline start moves from an empty input to the chips (%s)',
  async (dir, key) => {
    const screen = render(html`<div dir=${dir}>${makeCombobox({ multiple: true })}</div>`);
    const $host = screen.container.querySelector('rc-combobox') as RCCombobox;

    $host.value = ['apple'];
    await getHost(screen);

    const focusLastChip = vi.spyOn(
      $host as unknown as { _focusLastChipRemove(): void },
      '_focusLastChipRemove',
    );
    const $input = $host.renderRoot.querySelector<HTMLInputElement>('input')!;

    $input.setSelectionRange(0, 0);
    $input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

    expect(focusLastChip).toHaveBeenCalledTimes(1);
  },
);

test('prefers its own rc-combobox text over text registered for rc-select', async () => {
  registerMessages('ar', {
    'rc-select': { selectedItems: 'select scope' },
    'rc-combobox': { selectedItems: 'العناصر المحددة' },
  });

  const screen = render(html`
    <rc-combobox lang="ar" dir="rtl" multiple>
      <select multiple aria-label="الفواكه">
        <option value="a" selected>Apple</option>
        <option value="b">Banana</option>
      </select>
    </rc-combobox>
  `);
  const host = screen.container.querySelector('rc-combobox') as RCCombobox;

  await vi.waitFor(() =>
    expect(host.shadowRoot?.querySelector('[part~="chips"]')?.getAttribute('aria-label')).toBe(
      'العناصر المحددة',
    ),
  );

  expect(host.shadowRoot?.querySelector('rc-listbox')?.getAttribute('lang')).toBe('ar');
});

test('falls back to text registered for rc-select', async () => {
  registerMessages('he', { 'rc-select': { selectedItems: 'פריטים שנבחרו' } });

  const screen = render(html`
    <rc-combobox lang="he" dir="rtl" multiple>
      <select multiple aria-label="פירות">
        <option value="a" selected>Apple</option>
        <option value="b">Banana</option>
      </select>
    </rc-combobox>
  `);
  const host = screen.container.querySelector('rc-combobox') as RCCombobox;

  await vi.waitFor(() =>
    expect(host.shadowRoot?.querySelector('[part~="chips"]')?.getAttribute('aria-label')).toBe(
      'פריטים שנבחרו',
    ),
  );
});

test('the toggle-icon slot follows the icon box contract', async () => {
  await expectIconBoxContract({
    markup: (icon) =>
      `<rc-combobox placeholder="Search">${icon}<select aria-label="Fruit"><option>Apple</option></select></rc-combobox>`,
    box: (host) => host.shadowRoot!.querySelector('#toggle-icon'),
    slot: 'toggle-icon',
    sizeProperty: '--rc-combobox-toggle-icon-size',
  });
});

test('created: a chip for a value the Create action added is marked new', async () => {
  const screen = render(makeCombobox({ allowCreate: true, multiple: true }));
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  // A controlled consumer, like a framework wrapper: it writes back each change.
  $host.value = ['apple'];

  $host.addEventListener('rc-select-change', (event) => {
    $host.value = event.detail.selectedValues;
  });

  $input.value = 'mango';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await $host.updateComplete;

  $host.renderRoot
    .querySelector<HTMLElement>('[data-action="create"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelectorAll('[part~="chip"]')).toHaveLength(2);
  });

  const [$existing, $created] = $host.renderRoot.querySelectorAll<HTMLElement>('[part~="chip"]');

  expect($existing.part.contains('chip-created')).toBe(false);
  expect($existing.querySelector('[part="chip-created-icon"]')).toBeNull();
  expect($existing.getAttribute('aria-label')).toBe('Remove ⁨Apple⁩');
  expect($created.part.contains('chip-created')).toBe(true);
  expect($created.querySelector('[part="chip-created-icon"]')).not.toBeNull();
  expect($created.getAttribute('aria-label')).toBe('Remove new item ⁨mango⁩');
  expect(getComputedStyle($created).borderStyle).toBe('dashed');
});

test('created: options marked created render new chips, and the marker follows the options', async () => {
  const screen = render(makeCombobox({ multiple: true }));
  const $host = await getHost(screen);

  $host.options = [
    { value: 'apple', label: 'Apple' },
    { value: 'kiwi', label: 'Kiwi', created: true },
  ];

  $host.value = ['apple', 'kiwi'];
  await $host.updateComplete;

  const created = () =>
    Array.from($host.renderRoot.querySelectorAll<HTMLElement>('[part~="chip-created"]'), ($chip) =>
      $chip.textContent?.trim(),
    );

  expect(created()).toEqual(['Kiwi']);

  $host.options = [
    { value: 'apple', label: 'Apple' },
    { value: 'kiwi', label: 'Kiwi' },
  ];

  await $host.updateComplete;

  expect(created()).toEqual([]);
});

test('created: a provisional creation shows as new in the dialog and after Done', async () => {
  const screen = render(makeCombobox({ allowCreate: true, multiple: true, popupMode: 'dialog' }));
  const $host = await getHost(screen);

  $host.openPopup();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#dialog-input')!;

  $input.value = 'Mango';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  await $host.updateComplete;

  $host.renderRoot
    .querySelector('#dialog-listbox')!
    .querySelector<HTMLElement>('[data-action="create"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await vi.waitFor(() => {
    expect(
      $host.renderRoot.querySelector('[part~="dialog-selected"] [part~="chip-created"]'),
    ).not.toBeNull();
  });

  $host.renderRoot.querySelector<HTMLButtonElement>('[part~="dialog-confirm"]')!.click();

  await vi.waitFor(() => {
    expect($host.selectedValues).toEqual(['Mango']);

    expect(
      $host.renderRoot.querySelector('[part~="anchor"] [part~="chip-created"]'),
    ).not.toBeNull();
  });
});

test('a native reset restores the selected label and preserves the wrapping name', async () => {
  const screen = render(html`
    <form>
      <label>
        Fruit
        <rc-combobox>
          <select name="fruit">
            <option value="apple" selected>Apple</option>
            <option value="banana">Banana</option>
            <option value="cherry">Cherry</option>
          </select>
        </rc-combobox>
      </label>
    </form>
  `);
  const $host = await getHost(screen);
  const $form = screen.container.querySelector('form')!;
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  expect($input.getAttribute('aria-label')).toBe('Fruit');
  $host.value = 'banana';
  expect($input.value).toBe('Banana');

  $form.reset();
  expect(new FormData($form).get('fruit')).toBe('apple');

  await vi.waitFor(() => expect($input.value).toBe('Apple'));
  expect($input.getAttribute('aria-label')).toBe('Fruit');
});

test('the input shows a native default selection on first render', async () => {
  const screen = render(html`
    <rc-combobox allow-create>
      <select aria-label="Fruit" name="fruit">
        <option value="apple" selected>Apple</option>
        <option value="banana">Banana</option>
        <option value="cherry" disabled>Cherry</option>
      </select>
    </rc-combobox>
  `);
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  await vi.waitFor(() => expect($input.value).toBe('Apple'));
});

test('Tab preserves a prefilled value and commits a match for a typed filter', async () => {
  const screen = render(html`${makeCombobox()}<button>Next</button>`);
  const host = await getHost(screen);
  const input = host.shadowRoot!.querySelector<HTMLInputElement>('#trigger')!;
  const next = screen.container.querySelector('button')!;
  const change = vi.fn();

  host.value = 'banana';
  host.addEventListener('rc-select-change', change);
  input.focus();
  await userEvent.keyboard('{Tab}');

  expect(document.activeElement).toBe(next);
  expect(host.value).toBe('banana');
  expect(change).not.toHaveBeenCalled();

  input.focus();
  input.select();
  await userEvent.keyboard('App{Tab}');

  expect(document.activeElement).toBe(next);
  expect(host.value).toBe('apple');
  expect(change).toHaveBeenCalledOnce();
});

test('Escape discards a typed filter and restores the committed option label', async () => {
  const host = await getHost(render(makeCombobox()));
  const input = host.shadowRoot!.querySelector<HTMLInputElement>('#trigger')!;
  const change = vi.fn();

  host.value = 'banana';
  host.addEventListener('rc-select-change', change);
  input.focus();
  input.select();
  await userEvent.keyboard('App{Escape}');

  expect(host.open).toBe(false);
  expect(host.querySelector('select')!.value).toBe('banana');
  expect(input.value).toBe('Banana');
  expect(change).not.toHaveBeenCalled();
});

test('Enter follows the highlighted value after the options reorder', async () => {
  const host = await getHost(render(makeCombobox()));
  const input = host.shadowRoot!.querySelector<HTMLInputElement>('#trigger')!;
  const apple = () => host.shadowRoot!.querySelector('[data-value="apple"]')!;

  host.value = 'banana';
  input.focus();
  await userEvent.keyboard('{ArrowDown}');

  expect(input.getAttribute('aria-activedescendant')).toBe(apple().id);

  host.options = [
    { value: 'banana', label: 'Banana' },
    { value: 'apple', label: 'Apple' },
  ];

  await host.updateComplete;

  expect(input.getAttribute('aria-activedescendant')).toBe(apple().id);
  expect(apple().hasAttribute('data-rc-active')).toBe(true);

  await userEvent.keyboard('{Enter}');

  expect(host.value).toBe('apple');
});

test('Enter selects the active option after a filtered render rebuilds nothing', async () => {
  const screen = render(makeCombobox({ allowCreate: true }));
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;
  const $listbox = $host.renderRoot.querySelector('rc-listbox')!;
  const $banana = $listbox.querySelector<HTMLElement>('[data-value="banana"]')!;

  $input.focus();
  $input.value = 'Ban';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
  await $host.updateComplete;
  await $listbox.updateComplete;

  // The host re-render re-assigns the same options array to the listbox.
  expect($listbox.querySelector('[data-value="banana"]')).toBe($banana);
  expect($input.getAttribute('aria-activedescendant')).toBe($banana.id);

  $input.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
  );

  await $host.updateComplete;

  expect($host.value).toBe('banana');
  expect($host.open).toBe(false);
  expect($input.value).toBe('Banana');
});

test('picking an option in a single dialog commits it and closes, with no Done button', async () => {
  const $host = await getHost(render(makeCombobox({ popupMode: 'dialog' })));
  const changeHandler = vi.fn();

  $host.addEventListener('rc-select-change', changeHandler);
  $host.openPopup();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  expect($host.renderRoot.querySelector('[part~="dialog-confirm"]')).toBeNull();

  await userEvent.click($host.renderRoot.querySelector('#dialog-listbox [data-value="banana"]')!);
  await $host.updateComplete;

  expect($host.open).toBe(false);
  expect($host.value).toBe('banana');
  expect($host.querySelector('select')!.value).toBe('banana');
  expect(changeHandler).toHaveBeenCalledOnce();

  const $trigger = $host.renderRoot.querySelector('#trigger')!;

  expect(($host.renderRoot as ShadowRoot).activeElement).toBe($trigger);
  expect($trigger.textContent).toContain('Banana');

  // The popover's input shows the pick after a switch of mode.
  $host.popupMode = 'popover';
  await $host.updateComplete;

  expect($host.renderRoot.querySelector<HTMLInputElement>('input#trigger')?.value).toBe('Banana');
});

test.for(['dialog', 'popover'] as const)(
  'a finger tap on a filtered option in %s mode sends no click to the page under it',
  async (popupMode) => {
    const $host = await getHost(render(makeCombobox({ popupMode })));

    $host.openPopup();

    const input = popupMode === 'dialog' ? '#dialog-input' : '#trigger';

    await vi.waitFor(() => expect($host.renderRoot.querySelector(input)).not.toBeNull());

    const $input = $host.renderRoot.querySelector<HTMLInputElement>(input)!;

    $input.value = 'ban';
    $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
    await $host.updateComplete;

    const $option = $host.renderRoot.querySelector('rc-listbox [data-value="banana"]')!;
    const init = { bubbles: true, composed: true, cancelable: true };
    const touch = { ...init, pointerType: 'touch', pointerId: 1 };

    $option.dispatchEvent(new PointerEvent('pointerdown', touch));
    $option.dispatchEvent(new PointerEvent('pointerup', touch));
    // The browser sends touchend to the option after it leaves the list.
    await $host.updateComplete;
    $option.remove();
    expect($host.value).toBe('banana');

    const tap = new Event('touchend', init);

    $option.dispatchEvent(tap);
    expect(tap.defaultPrevented).toBe(true);
  },
);

test.for([
  ['a tap', false],
  ['Enter', true],
] as const)('creating an option by %s in a single dialog commits it', async ([, keyboard]) => {
  const $host = await getHost(
    render(html`
      <rc-combobox popup-mode="dialog" allow-create>
        <select aria-label="Fruit">
          <option value="apple" selected>Apple</option>
          <option value="banana">Banana</option>
          <option value="cherry">Cherry</option>
        </select>
      </rc-combobox>
    `),
  );
  const createHandler = vi.fn((event: Event) => event.preventDefault());
  const changeHandler = vi.fn();

  $host.addEventListener('rc-combobox-create', createHandler, { once: true });
  $host.addEventListener('rc-select-change', changeHandler);
  $host.openPopup();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#dialog-input')!;

  const create = async () => {
    if (keyboard) {
      await userEvent.keyboard('{Enter}');
    } else {
      await userEvent.click(
        $host.renderRoot.querySelector('#dialog-listbox [data-action="create"]')!,
      );
    }

    await $host.updateComplete;
  };

  await userEvent.fill($input, 'Mango');
  await $host.updateComplete;

  // Preventing creation keeps the dialog and the earlier choice.
  await create();
  expect(createHandler).toHaveBeenCalledOnce();
  expect($host.open).toBe(true);
  expect($host.value).toBe('apple');
  expect(changeHandler).not.toHaveBeenCalled();

  await create();
  expect($host.open).toBe(false);
  expect($host.value).toBe('Mango');
  expect($host.querySelector('select')!.value).toBe('Mango');
  expect(changeHandler).toHaveBeenCalledOnce();
});

for (const popupMode of ['popover', 'dialog'] as const) {
  test(`${popupMode} mode announces how many options match once typing pauses`, async () => {
    const screen = render(html`
      <rc-combobox popup-mode=${popupMode} allow-create>
        <select aria-label="Fruit">
          <option value="" hidden></option>
          <option value="apple">Apple</option>
          <option value="apricot">Apricot</option>
          <option value="banana">Banana</option>
        </select>
      </rc-combobox>
    `);
    const $host = await getHost(screen);
    const spoken: string[] = [];

    vi.spyOn($host['_announcer'], 'announce').mockImplementation((text) => void spoken.push(text));
    $host.openPopup();

    const selector = popupMode === 'dialog' ? '#dialog-input' : '#trigger';

    await vi.waitFor(() => expect($host.renderRoot.querySelector(selector)).not.toBeNull());

    const $input = $host.renderRoot.querySelector<HTMLInputElement>(selector)!;

    const type = (text: string) => {
      $input.value = text;
      $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
    };

    const settle = () => new Promise((resolve) => setTimeout(resolve, 600));

    expect($host.renderRoot.querySelector('rc-listbox')!.getAttribute('aria-label')).toBe('Fruit');

    // Only the text at the pause counts.
    type('a');
    type('ap');
    expect(spoken).toEqual([]);
    await settle();
    expect(spoken).toEqual(['2 results. Create "⁨ap⁩"']);

    type('banana');
    await settle();
    expect(spoken.at(-1)).toBe('1 result');

    // The same count again says nothing new.
    type('Banana');
    await settle();
    expect(spoken).toHaveLength(2);

    type('kiwi');
    await settle();
    expect(spoken.at(-1)).toBe('No results. Create "⁨kiwi⁩"');

    // A list that closes before the pause stays quiet.
    type('apple');
    $host.closePopup();
    await settle();
    expect(spoken).toHaveLength(3);
  });
}

test('picking an option replaces the pending match count', async () => {
  const $host = await getHost(render(makeCombobox({ multiple: true, popupMode: 'dialog' })));
  const spoken: string[] = [];

  vi.spyOn($host['_announcer'], 'announce').mockImplementation((text) => void spoken.push(text));
  $host.openPopup();

  await vi.waitFor(() => expect($host.renderRoot.querySelector('#dialog-input')).not.toBeNull());

  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#dialog-input')!;

  $input.value = 'ban';
  $input.dispatchEvent(new InputEvent('input', { bubbles: true }));
  $input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 600));

  expect(spoken).toEqual(['⁨Banana⁩, selected']);
});

test('dialog mode announces a staged option chosen from the search field', async () => {
  const screen = render(makeCombobox({ multiple: true, popupMode: 'dialog' }));
  const $host = await getHost(screen);

  $host.openPopup();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#dialog-input')!;

  $input.focus();

  $host.renderRoot
    .querySelector('#dialog-listbox')!
    .querySelector<HTMLElement>('[data-value="banana"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await $host.updateComplete;

  expect($host.selectedValues).toEqual([]);

  // Outside the open modal dialog, the region would be inert and never spoken.
  await vi.waitFor(() =>
    expect($host.renderRoot.querySelector('#dialog [data-rc-live-announcer]')?.textContent).toBe(
      '⁨Banana⁩, selected',
    ),
  );
});

for (const popupMode of ['popover', 'dialog'] as const) {
  test(`${popupMode} mode opens with every option while the input shows the selection`, async () => {
    const screen = render(html`
      <rc-combobox popup-mode=${popupMode}>
        <select aria-label="Fruit" name="fruit">
          <option value="apple" selected>Apple</option>
          <option value="banana">Banana</option>
          <option value="cherry" disabled>Cherry</option>
        </select>
      </rc-combobox>
    `);
    const $host = await getHost(screen);

    await vi.waitFor(() => expect($host.value).toBe('apple'));

    $host.openPopup();
    await $host.updateComplete;

    const dialog = popupMode === 'dialog';
    const $input = $host.renderRoot.querySelector<HTMLInputElement>(
      dialog ? '#dialog-input' : '#trigger',
    )!;
    const $listbox = $host.renderRoot.querySelector(dialog ? '#dialog-listbox' : 'rc-listbox')!;

    await vi.waitFor(() => {
      expect($input.value).toBe('Apple');
      expect($listbox.querySelector<HTMLElement>('[data-value="banana"]')!.hidden).toBe(false);
    });

    expect($listbox.querySelector<HTMLElement>('[data-value="cherry"]')!.hidden).toBe(false);
  });
}

/**
 * A button's name from its content: its text outside `hidden` and `aria-hidden` subtrees.
 * Dialog openers carry no `aria-label` or `aria-labelledby`, which would replace it.
 */
test('a combobox starts empty and submits nothing without a marked option', async () => {
  const screen = render(html`
    <form>
      <rc-combobox>
        <select aria-label="Fruit" name="fruit">
          <option value="apple">Apple</option>
          <option value="banana">Banana</option>
        </select>
      </rc-combobox>
    </form>
  `);
  const host = screen.container.querySelector('rc-combobox')!;
  const $form = screen.container.querySelector('form')!;

  await host.updateComplete;
  await new Promise((r) => setTimeout(r, 0));

  expect(host.value).toBe('');
  expect(new FormData($form).getAll('fruit')).toEqual([]);

  $form.reset();
  await new Promise((r) => setTimeout(r, 0));

  expect(host.value).toBe('');
  expect(new FormData($form).getAll('fruit')).toEqual([]);
});

function contentName($el: Element): string {
  expect($el.hasAttribute('aria-label')).toBe(false);
  expect($el.hasAttribute('aria-labelledby')).toBe(false);

  const parts: string[] = [];
  const walker = document.createTreeWalker($el, NodeFilter.SHOW_TEXT);

  while (walker.nextNode()) {
    const $parent = walker.currentNode.parentElement;

    if (!$parent?.closest('[hidden], [aria-hidden="true"]')) {
      parts.push(walker.currentNode.textContent ?? '');
    }
  }

  return parts
    .join('')
    .replace(/[\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

test('dialog mode opens from a button named by the label and the value', async () => {
  const screen = render(makeCombobox({ popupMode: 'dialog' }));
  const $host = await getHost(screen);
  const $trigger = $host.renderRoot.querySelector<HTMLElement>('#trigger')!;

  expect($trigger.localName).toBe('button');
  expect($trigger.getAttribute('aria-haspopup')).toBe('dialog');
  expect($trigger.closest('[part="anchor"]')).not.toBeNull();
  expect(contentName($trigger)).toBe('Fruit, Search...');

  $host.value = 'apple';
  await $host.updateComplete;

  expect(contentName($trigger)).toBe('Fruit, Apple');

  $trigger.focus();

  expect(($host.renderRoot as ShadowRoot).activeElement).toBe($trigger);
});

test.for(['chips', 'compact'] as const)(
  'dialog mode keeps chips beside the trigger button with display=%s',
  async (display) => {
    const screen = render(makeCombobox({ popupMode: 'dialog', multiple: true }));
    const $host = await getHost(screen);

    $host.display = display;
    $host.value = ['apple', 'banana'];
    await $host.updateComplete;

    const $trigger = $host.renderRoot.querySelector<HTMLElement>('#trigger')!;
    const $chips = $host.renderRoot
      .querySelector('[part="anchor"]')!
      .querySelectorAll('[part~="chip"]');

    expect($chips).toHaveLength(display === 'chips' ? 2 : 0);
    expect([...$chips].some(($chip) => $trigger.contains($chip))).toBe(false);
    expect(contentName($trigger)).toBe('Fruit, Apple, +1 more');

    // The opener keeps the toggle, so it stays a tap target with no visible text.
    const $toggle = $trigger.querySelector<HTMLElement>('#toggle')!;

    expect($toggle).not.toBeNull();

    expect($trigger.getBoundingClientRect().width).toBeGreaterThanOrEqual(
      $toggle.getBoundingClientRect().width,
    );
  },
);

test.for([
  { pick: 'the current option', value: 'banana', early: 1 },
  // The new text is announced only if the input keeps focus for a moment.
  { pick: 'another option', value: 'apple', early: 0 },
])('tapping $pick refocuses the input without reopening the list', async ({ value, early }) => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;
  const onBlur = vi.fn();

  $host.value = value;
  $input.focus();
  await $host.updateComplete;
  $input.addEventListener('blur', onBlur);

  expect($host.open).toBe(true);

  const $banana = $host.renderRoot
    .querySelector('rc-listbox')!
    .querySelector<HTMLElement>('[data-value="banana"]')!;

  await userEvent.click($banana);
  await $host.updateComplete;

  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 50))),
  );

  expect($host.value).toBe('banana');
  expect($input.value).toBe('Banana');
  expect(onBlur).toHaveBeenCalledTimes(early);

  await vi.waitFor(() => {
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(($host.renderRoot as ShadowRoot).activeElement).toBe($input);
  });

  expect(($host.renderRoot as ShadowRoot).activeElement).toBe($input);
  expect($host.open).toBe(false);
});

test('a click on the focused input opens the closed popover list', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  $input.focus();
  await $host.updateComplete;
  $host.closePopup();
  await $host.updateComplete;
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect($host.open).toBe(false);
  expect(($host.renderRoot as ShadowRoot).activeElement).toBe($input);

  await userEvent.click($input);
  await $host.updateComplete;

  expect($host.open).toBe(true);
});

test('the popover input box clears its text but stays inside the field', async () => {
  const screen = render(makeCombobox());
  const $host = await getHost(screen);
  const $anchor = $host.renderRoot.querySelector<HTMLElement>('#anchor')!;
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;
  const style = getComputedStyle($input);
  const anchor = $anchor.getBoundingClientRect();
  const input = $input.getBoundingClientRect();

  expect(parseFloat(style.paddingBlockStart)).toBeGreaterThan(0);
  expect(parseFloat(style.marginBlockStart)).toBeCloseTo(-parseFloat(style.paddingBlockStart), 3);
  expect(input.top).toBeGreaterThan(anchor.top);
  expect(input.bottom).toBeLessThan(anchor.bottom);
});

test.for([
  ['auto', 'dialog'],
  ['native', 'dialog'],
] as const)('popup-mode=%s resolves to %s on a coarse pointer', async ([mode, expected]) => {
  const pointer = stubMediaFeatures({ pointer: 'coarse', hover: 'none' });
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  try {
    const screen = render(makeCombobox({ popupMode: mode as RCComboboxPopupMode }));
    const $host = screen.container.querySelector('rc-combobox') as RCCombobox;

    await $host.updateComplete;

    const $trigger = $host.renderRoot.querySelector('#trigger')!;

    expect($trigger.getAttribute('aria-haspopup')).toBe(expected);

    expect(warn.mock.calls.some(([message]) => String(message).includes('native'))).toBe(
      mode === 'native',
    );
  } finally {
    pointer.mockRestore();
    warn.mockRestore();
  }
});

test('an explicit popover does not warn: its editable input stays reachable', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  try {
    await getHost(render(makeCombobox({ popupMode: 'popover' })));

    expect(warn.mock.calls.some(([message]) => String(message).includes('popup-mode'))).toBe(false);
  } finally {
    warn.mockRestore();
  }
});

function makeAppleCombobox(popupMode: RCComboboxPopupMode, multiple = false) {
  return html`
    <rc-combobox popup-mode=${popupMode} ?multiple=${multiple}>
      <select aria-label="Fruit" ?multiple=${multiple}>
        <option value="apple" selected>Apple</option>
        <option value="banana">Banana</option>
        <option value="cherry" disabled>Cherry</option>
      </select>
    </rc-combobox>
  `;
}

function activeValue($host: RCCombobox, $input: HTMLElement) {
  const id = $input.getAttribute('aria-activedescendant');

  return id ? $host.renderRoot.querySelector(`#${id}`)?.getAttribute('data-value') : undefined;
}

test.each(['popover', 'dialog'] as const)(
  '%s field switches text and background together on a theme change',
  async (mode) => {
    const host = await getHost(render(makeAppleCombobox(mode)));
    const field = host.renderRoot.querySelector('[part="anchor"]')!;
    const label = host.renderRoot.querySelector('[part="input"]')!;

    expectFieldColorsToSwitchTogether(host, field, label);
  },
);

test('Alt+Enter after focus leaves the filter ready for typing without picking a match', async () => {
  const $host = await getHost(
    render(html`
      <form>
        ${makeCombobox()}
        <button type="submit">Submit fruit</button>
      </form>
    `),
  );
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;
  const $select = $host.querySelector('select')!;
  const change = vi.fn();
  const submit = vi.fn((event: Event) => event.preventDefault());

  $host.addEventListener('rc-select-change', change);
  $select.form!.addEventListener('submit', submit);
  $input.focus();
  await $host.updateComplete;
  expect($host.open).toBe(true);

  await userEvent.keyboard('{Alt>}{Enter}{/Alt}');
  await $host.updateComplete;
  expect($host.open).toBe(true);
  expect($host.shadowRoot!.activeElement).toBe($input);
  expect($input.value).toBe('');
  expect($select.value).toBe('');
  expect(change).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();

  await userEvent.keyboard('ban{Enter}');
  await $host.updateComplete;
  expect($host.open).toBe(false);
  expect($select.value).toBe('banana');
  expect(change).toHaveBeenCalledOnce();
  expect(submit).not.toHaveBeenCalled();
});

test('an input event that repeats the text keeps the active option', async () => {
  const $host = await getHost(render(makeAppleCombobox('popover')));
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;

  $input.focus();
  await $host.updateComplete;

  expect($input.value).toBe('Apple');

  await userEvent.keyboard('{ArrowDown}');
  await userEvent.keyboard('{ArrowDown}');

  expect(activeValue($host, $input)).toBe('banana');

  // An Android keyboard re-composes the word at the caret before each arrow key.
  $input.dispatchEvent(
    new InputEvent('input', {
      inputType: 'insertCompositionText',
      data: 'Apple',
      bubbles: true,
      composed: true,
    }),
  );

  await $host.updateComplete;

  expect(activeValue($host, $input)).toBe('banana');

  await userEvent.keyboard('{Enter}');
  await $host.updateComplete;

  expect($host.selectedValues).toEqual(['banana']);
});

test('recomposing a committed label keeps the popover closed until the text changes', async () => {
  const $host = await getHost(render(makeCombobox()));
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;
  const $select = $host.querySelector('select')!;

  const compose = (text: string, isComposing: boolean) => {
    $input.value = text;

    $input.dispatchEvent(
      new InputEvent('input', {
        inputType: 'insertCompositionText',
        data: text,
        isComposing,
        bubbles: true,
        composed: true,
      }),
    );
  };

  $input.focus();
  await $host.updateComplete;
  compose('ban', false);
  await $host.updateComplete;
  await userEvent.keyboard('{Enter}');
  await $host.updateComplete;

  expect($input.value).toBe('Banana');
  expect($host.open).toBe(false);

  // Gboard repeats the word at the caret when navigating away from the field.
  for (const composing of [true, false]) {
    compose('Banana', composing);
    await $host.updateComplete;

    expect($host.open).toBe(false);
    expect($input.getAttribute('aria-expanded')).toBe('false');
    expect($input.hasAttribute('aria-activedescendant')).toBe(false);
    expect($select.value).toBe('banana');
    expect($host.shadowRoot?.activeElement).toBe($input);
  }

  compose('ap', true);
  await $host.updateComplete;
  expect($host.open).toBe(true);
  expect(activeValue($host, $input)).toBe('apple');
});

test("typing the selected option's label keeps every option navigable", async () => {
  const $host = await getHost(render(makeAppleCombobox('popover')));
  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#trigger')!;
  const $listbox = $host.renderRoot.querySelector<RCListbox>('rc-listbox')!;

  $input.focus();
  await $host.updateComplete;

  for (const text of ['', 'Apple']) {
    $input.value = text;
    $input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
    await $host.updateComplete;
  }

  expect($listbox.navigableItems.map(($item) => $item.getAttribute('data-value'))).toEqual([
    'apple',
    'banana',
  ]);
});

test('Enter in a single combobox dialog commits the picked option', async () => {
  const $host = await getHost(render(makeAppleCombobox('dialog')));
  const changeSpy = vi.fn();

  $host.addEventListener('rc-select-change', changeSpy);
  $host.openPopup();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#dialog-input')!;

  await vi.waitFor(() => expect(($host.renderRoot as ShadowRoot).activeElement).toBe($input));
  await userEvent.keyboard('{ArrowDown}');
  await userEvent.keyboard('{ArrowDown}');

  expect(activeValue($host, $input)).toBe('banana');

  for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
    const shortcut = new KeyboardEvent('keydown', {
      key: 'Enter',
      [modifier]: true,
      bubbles: true,
      composed: true,
      cancelable: true,
    });

    $input.dispatchEvent(shortcut);
    await $host.updateComplete;
    expect(shortcut.defaultPrevented).toBe(false);
    expect($host.open).toBe(true);
    expect(activeValue($host, $input)).toBe('banana');
    expect($host.querySelector('select')!.value).toBe('apple');
    expect(changeSpy).not.toHaveBeenCalled();
  }

  await userEvent.keyboard('{Enter}');
  await $host.updateComplete;

  expect($host.open).toBe(false);
  expect($host.selectedValues).toEqual(['banana']);
  expect(changeSpy).toHaveBeenCalledOnce();
});

test('Enter in a multiple combobox dialog stages the option and stays open', async () => {
  const $host = await getHost(render(makeAppleCombobox('dialog', true)));

  $host.openPopup();

  await vi.waitFor(() => {
    expect($host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $input = $host.renderRoot.querySelector<HTMLInputElement>('#dialog-input')!;

  await vi.waitFor(() => expect(($host.renderRoot as ShadowRoot).activeElement).toBe($input));
  await userEvent.keyboard('{ArrowDown}');
  await userEvent.keyboard('{ArrowDown}');
  await userEvent.keyboard('{Enter}');
  await $host.updateComplete;

  expect($host.open).toBe(true);
  expect($host.selectedValues).toEqual(['apple']);
});

describe('a failed submit with a required single select', () => {
  for (const popupMode of ['popover', 'dialog'] as const) {
    test(`focuses the ${popupMode} trigger and leaves the select out of the tab order`, async () => {
      const screen = render(html`
        <form @submit=${(event: Event) => event.preventDefault()}>
          <rc-combobox popup-mode=${popupMode}>
            <select aria-label="Fruit" required>
              <option value="">Pick one</option>
              <option value="apple">Apple</option>
            </select>
          </rc-combobox>
          <button type="submit">Send</button>
        </form>
      `);
      const host = screen.container.querySelector('rc-combobox')!;
      const $select = host.querySelector('select')!;
      const $send = screen.container.querySelector<HTMLElement>('form > button')!;

      await host.updateComplete;
      await new Promise((resolve) => setTimeout(resolve, 50));

      // Checking alone moves nothing and leaves no trace.
      $select.checkValidity();
      await vi.waitFor(() => expect($select.hasAttribute('tabindex')).toBe(false));

      await userEvent.click($send);
      await vi.waitFor(() => expect(document.activeElement).toBe(host));
      expect(host.shadowRoot!.activeElement).not.toBeNull();
      expect(host.open).toBe(false);
      expect($select.checkVisibility()).toBe(true);

      // Tab moves on from the trigger instead of landing on the reported select.
      await userEvent.tab();
      expect(document.activeElement).not.toBe($select);
      expect(document.activeElement).not.toBe(host);
      expect($select.checkVisibility()).toBe(false);
      expect($select.hasAttribute('tabindex')).toBe(false);
    });
  }

  test('leaves focus alone when a listener cancels the invalid event', async () => {
    const screen = render(html`
      <form @submit=${(event: Event) => event.preventDefault()}>
        <rc-combobox>
          <select
            aria-label="Fruit"
            required
            tabindex="0"
            @invalid=${(event: Event) => event.preventDefault()}
          >
            <option value="">Pick one</option>
          </select>
        </rc-combobox>
        <button type="submit">Send</button>
      </form>
    `);
    const host = screen.container.querySelector('rc-combobox')!;
    const $send = screen.container.querySelector<HTMLElement>('form > button')!;

    await host.updateComplete;
    await new Promise((resolve) => setTimeout(resolve, 50));
    $send.focus();
    screen.container.querySelector('form')!.requestSubmit();
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(document.activeElement).toBe($send);
    expect(host.querySelector('select')!.checkVisibility()).toBe(false);
    expect(host.querySelector('select')!.getAttribute('tabindex')).toBe('0');
  });
});

test('every failed submit moves focus, unless an earlier field is invalid', async () => {
  const screen = render(html`
    <form @submit=${(event: Event) => event.preventDefault()}>
      <input aria-label="Name" required value="Ada" />
      <rc-combobox
        ><select aria-label="Fruit" required>
          <option value="">Pick one</option>
        </select></rc-combobox
      >
      <!-- Firefox opens its message below the field, where it would cover the button. -->
      <button type="submit" style="margin-block-start: 200px"><span>Send</span></button>
    </form>
  `);
  const host = screen.container.querySelector('rc-combobox')!;
  const $name = screen.container.querySelector('input')!;
  const $send = screen.container.querySelector<HTMLElement>('form > button')!;

  await host.updateComplete;
  await new Promise((resolve) => setTimeout(resolve, 50));

  const clicked = vi.fn();
  const blurred = vi.fn();

  $send.addEventListener('click', clicked);

  for (let attempt = 1; attempt <= 3; attempt++) {
    await userEvent.click($send);
    await vi.waitFor(() => expect(document.activeElement).toBe(host));
    expect(clicked).toHaveBeenCalledTimes(attempt);
  }

  host.querySelector('select, textarea')!.addEventListener('blur', blurred);

  // The native control blurs with the component.
  $send.focus();
  expect(blurred).toHaveBeenCalledOnce();

  // Checking without submitting leaves focus alone.
  screen.container.querySelector('form')!.checkValidity();
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(document.activeElement).toBe($send);

  $name.value = '';
  await userEvent.click($send);
  await vi.waitFor(() => expect(document.activeElement).toBe($name));
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(document.activeElement).toBe($name);
});

test('a dialog trigger is described as required while its select is', async () => {
  const screen = render(html`
    <rc-combobox popup-mode="dialog">
      <select aria-label="Fruit" required>
        <option value="">Pick one</option>
      </select>
    </rc-combobox>
  `);
  const $host = screen.container.querySelector('rc-combobox')!;

  await $host.updateComplete;

  const $trigger = $host.shadowRoot!.querySelector('#trigger')!;

  await vi.waitFor(() => expect($trigger).toHaveAccessibleDescription('Required'));
  expect($trigger.hasAttribute('aria-required')).toBe(false);

  $host.messages = { required: 'Obligatoire' };
  await $host.updateComplete;
  expect($trigger).toHaveAccessibleDescription('Obligatoire');

  $host.querySelector('select')!.required = false;
  await vi.waitFor(() => expect($trigger.hasAttribute('aria-describedby')).toBe(false));
});
