import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-lit';
import { html, nothing } from 'lit';

import { registerMessages } from '@rcarls/rc-common';
import './define.js';
import type { RCListbox } from '@rcarls/rc-listbox';
import type { RCSelect, RCSelectPopupMode } from './rc-select.js';
import { expectNoA11yViolations } from '../../../test-helpers/a11y.js';
import { withFakeCloseWatcher } from '../../../test-helpers/close-watcher.js';
import { expectIconBoxContract } from '../../../test-helpers/icon-slot.js';
import { stubMediaFeatures } from '../../../test-helpers/media.js';
import { expectFieldColorsToSwitchTogether } from '../../../test-helpers/transitions.js';

function makeSelect(opts?: {
  multiple?: boolean;
  disabled?: boolean;
  placeholder?: string;
  popupMode?: RCSelectPopupMode;
}) {
  return html`
    <rc-select
      placeholder=${opts?.placeholder ?? 'Choose...'}
      popup-mode=${opts?.popupMode ?? nothing}
    >
      <select
        aria-label="Fruit"
        ?multiple=${opts?.multiple ?? false}
        ?disabled=${opts?.disabled ?? false}
      >
        ${html`
          <option value="">Choose...</option>
          <option value="apple">Apple</option>
          <option value="banana">Banana</option>
          <option value="cherry" disabled>Cherry</option>
        `}
      </select>
    </rc-select>
  `;
}

function makeSelectedSelect() {
  return html`
    <rc-select placeholder="Choose...">
      <select aria-label="Fruit" multiple>
        <option value="apple">Apple</option>
        <option value="banana" selected>Banana</option>
        <option value="cherry" selected>Cherry</option>
      </select>
    </rc-select>
  `;
}

// getByRole('combobox') times out in Firefox when rc-listbox[popover="manual"] is
// a sibling in the same shadow root — access the shadow DOM directly instead.
async function getHost(screen: ReturnType<typeof render>): Promise<RCSelect> {
  const host = screen.container.querySelector('rc-select') as RCSelect;

  await host.updateComplete;

  // Flush the queueMicrotask inside _handleSelectSlotChange so options are
  // populated before any test interaction begins.
  await new Promise((r) => setTimeout(r, 0));

  return host;
}

function getTrigger(host: RCSelect): HTMLElement {
  return host.renderRoot.querySelector<HTMLElement>('#trigger')!;
}

test('listbox fades in and out through CSS alone, with no JavaScript gating the timing', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const listbox = host.renderRoot.querySelector<HTMLElement>('[part="listbox"]')!;

  expect(getComputedStyle(listbox).opacity).toBe('0');
  expect(getComputedStyle(listbox).transitionDuration).not.toBe('0s');

  // openPopup()/closePopup() are synchronous; nothing waits on a transition.
  host.openPopup();

  await Promise.all(
    listbox.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
  );

  await new Promise((resolve) => requestAnimationFrame(resolve));

  await Promise.all(
    listbox.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
  );

  expect(getComputedStyle(listbox).opacity).toBe('1');

  host.closePopup(false);

  await new Promise((resolve) => requestAnimationFrame(resolve));

  await Promise.all(
    listbox.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
  );

  // The exit fade must actually be visible, not skipped by an instant
  // display: none racing ahead of it: closing relies on allow-discrete
  // keeping display: block for the fade's duration rather than the
  // popover's own display toggle winning immediately.
  expect(getComputedStyle(listbox).opacity).toBe('0');
});

test('trigger has role="combobox", aria-haspopup="listbox", aria-expanded="false"', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $el = getTrigger(host);

  expect($el.getAttribute('role')).toBe('combobox');
  expect($el.getAttribute('aria-haspopup')).toBe('listbox');
  expect($el.getAttribute('aria-expanded')).toBe('false');
  expect($el.getAttribute('aria-controls')).toBe('listbox');
});

test('dialog mode stages multiple selection until Done', async () => {
  const screen = render(makeSelect({ multiple: true, popupMode: 'dialog' }));
  const host = await getHost(screen);
  const changeSpy = vi.fn();
  const nativeInputSpy = vi.fn();
  const nativeChangeSpy = vi.fn();
  const $select = host.querySelector('select')!;

  host.addEventListener('rc-select-change', changeSpy);
  $select.addEventListener('input', nativeInputSpy);
  $select.addEventListener('change', nativeChangeSpy);
  host.openPopup();

  await vi.waitFor(() => {
    expect(host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $listbox = host.renderRoot.querySelector('#dialog-listbox')!;

  $listbox
    .querySelector<HTMLElement>('[data-value="apple"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await host.updateComplete;

  expect(host.selectedValues).toEqual([]);
  expect(Array.from($select.selectedOptions)).toEqual([]);
  expect(changeSpy).not.toHaveBeenCalled();

  host.renderRoot.querySelector<HTMLButtonElement>('[part~="dialog-confirm"]')!.click();
  await host.updateComplete;

  expect(host.selectedValues).toEqual(['apple']);
  expect(Array.from($select.selectedOptions, (option) => option.value)).toEqual(['apple']);
  expect(nativeInputSpy).toHaveBeenCalledOnce();
  expect(nativeChangeSpy).toHaveBeenCalledOnce();
  expect(changeSpy).toHaveBeenCalledOnce();
});

async function openDialog(host: RCSelect): Promise<HTMLElement> {
  host.openPopup();

  await vi.waitFor(() => {
    expect(host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  return host.renderRoot.querySelector<HTMLElement>('#dialog-listbox')!;
}

test('picking an option in a single dialog commits it and closes, with no Done button', async () => {
  const host = await getHost(render(makeSelect({ popupMode: 'dialog' })));
  const $select = host.querySelector('select')!;
  const events: string[] = [];

  // Axe must sample the resting colors, not a frame of the dialog's entrance fade.
  host.style.setProperty('--rc-motion-effects-duration-default', '0ms');

  for (const type of ['input', 'change']) {
    $select.addEventListener(type, () => events.push(type));
  }

  host.addEventListener('rc-select-change', () => events.push('rc-select-change'));

  const $listbox = await openDialog(host);

  expect(host.renderRoot.querySelector('[part~="dialog-confirm"]')).toBeNull();
  expect(host.renderRoot.querySelector('[part~="dialog-actions"]')).toBeNull();
  await expectNoA11yViolations(host);

  await userEvent.click($listbox.querySelector('[data-value="banana"]')!);
  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(host.value).toBe('banana');
  expect($select.value).toBe('banana');
  expect(events).toEqual(['input', 'change', 'rc-select-change']);
  expect((host.renderRoot as ShadowRoot).activeElement).toBe(getTrigger(host));
});

test('a click that picks an option does not reach the page under the dialog', async () => {
  const pressed = vi.fn();
  const screen = render(html`
    ${makeSelect({ popupMode: 'dialog' })}
    <button
      style="position: fixed; inset: 0; opacity: 0.01"
      @pointerup=${pressed}
      @mousedown=${pressed}
      @click=${pressed}
    >
      Under
    </button>
  `);
  const host = await getHost(screen);
  const $listbox = await openDialog(host);

  await userEvent.click($listbox.querySelector('[data-value="banana"]')!);
  await host.updateComplete;
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(host.value).toBe('banana');
  expect(pressed.mock.calls.map(([event]) => event.type)).not.toContain('mousedown');
  expect(pressed.mock.calls.map(([event]) => event.type)).not.toContain('click');
  expect((host.renderRoot as ShadowRoot).activeElement).toBe(getTrigger(host));
});

test.for(['dialog', 'popover'] as const)(
  'a finger tap that picks an option in %s mode sends no click to the page under it',
  async (popupMode) => {
    const host = await getHost(render(makeSelect({ popupMode })));

    host.openPopup();

    await vi.waitFor(() => {
      expect(host.renderRoot.querySelector('rc-listbox [data-value="banana"]')).not.toBeNull();
    });

    const $option = host.renderRoot.querySelector('rc-listbox [data-value="banana"]')!;
    const init = { bubbles: true, composed: true, cancelable: true };
    const touch = { ...init, pointerType: 'touch', pointerId: 1 };

    // A touch that picks nothing, such as a scroll, keeps its default.
    const scroll = new Event('touchend', init);

    $option.dispatchEvent(scroll);
    expect(scroll.defaultPrevented).toBe(false);

    $option.dispatchEvent(new PointerEvent('pointerdown', touch));
    $option.dispatchEvent(new PointerEvent('pointerup', touch));
    // The browser sends touchend after the closed popup has rendered.
    await host.updateComplete;
    expect(host.value).toBe('banana');

    const tap = new Event('touchend', init);

    $option.dispatchEvent(tap);
    expect(tap.defaultPrevented).toBe(true);
  },
);

test.for([
  ['Enter', '{Enter}'],
  ['Space', ' '],
])('%s in a single dialog list picks the active option', async ([, key]) => {
  const host = await getHost(render(makeSelect({ popupMode: 'dialog' })));
  const changeSpy = vi.fn();

  host.value = '';
  await host.updateComplete;
  host.addEventListener('rc-select-change', changeSpy);

  // No option is selected yet, so the list reports the pick itself.
  const $listbox = await openDialog(host);

  $listbox.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
  await host.updateComplete;
  expect(host.open).toBe(true);
  expect(changeSpy).not.toHaveBeenCalled();

  // Now the arrow has selected it, so the list has nothing left to report.
  await userEvent.keyboard(key!);
  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(host.value).toBe('banana');
  expect(changeSpy).toHaveBeenCalledOnce();

  // Picking the current option again closes without a change.
  await openDialog(host);
  await userEvent.keyboard(key!);
  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(changeSpy).toHaveBeenCalledOnce();
});

test('Enter picks the first option of a single dialog with nothing selected', async () => {
  const screen = render(html`
    <rc-select popup-mode="dialog" placeholder="Choose...">
      <select aria-label="Fruit">
        <option value="" hidden selected>Choose...</option>
        <option value="apple">Apple</option>
        <option value="banana">Banana</option>
      </select>
    </rc-select>
  `);
  const host = await getHost(screen);
  const $listbox = await openDialog(host);

  // A key held since it opened the dialog must not pick anything.
  $listbox.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true }),
  );

  await host.updateComplete;

  expect(host.open).toBe(true);
  expect(host.value).toBe('');

  host.closePopup();
  await host.updateComplete;
  await openDialog(host);
  await userEvent.keyboard('{Enter}');
  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(host.value).toBe('apple');
});

test('arrow keys stage a single dialog choice that the leading cancel action discards', async () => {
  const screen = render(makeSelect({ popupMode: 'dialog' }));
  const host = await getHost(screen);
  const changeSpy = vi.fn();

  host.addEventListener('rc-select-change', changeSpy);
  host.openPopup();

  await vi.waitFor(() => {
    expect(host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  await userEvent.keyboard('{ArrowDown}');
  await host.updateComplete;

  expect(host['_dialogSelectedValues']).toEqual(['apple']);
  expect(host.open).toBe(true);
  expect(host.selectedValues).toEqual([]);

  host.renderRoot.querySelector<HTMLButtonElement>('[part~="dialog-cancel"]')!.click();
  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(host.selectedValues).toEqual([]);
  expect(changeSpy).not.toHaveBeenCalled();
});

test('rc-select has no automated accessibility violations', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);

  await expectNoA11yViolations(host);
});

test('popup is initially closed', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);

  expect(host.open).toBe(false);
});

test('slotted <select> options appear in listbox, the empty option first', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);

  // Open popup to force listbox render sync
  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;
  const $options = $listbox.querySelectorAll('[role="option"]');

  expect($options).toHaveLength(4);
  expect($options[0].textContent).toContain('Choose...');
  expect($options[0].getAttribute('aria-selected')).toBe('true');
  expect($options[1].textContent).toContain('Apple');
  expect($options[2].textContent).toContain('Banana');
  expect($options[3].textContent).toContain('Cherry');
});

test('choosing the empty option clears a single select and closes the popup', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $select = screen.container.querySelector('select')!;
  const changeHandler = vi.fn();

  host.value = 'banana';
  host.addEventListener('rc-select-change', changeHandler);
  host.openPopup();
  await host.updateComplete;

  host.renderRoot
    .querySelector<HTMLElement>('rc-listbox [data-value=""]')!
    .dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));

  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(host.value).toBe('');
  expect(host.selectedValues).toEqual([]);
  expect($select.selectedIndex).toBe(0);
  expect(changeHandler.mock.calls[0][0].detail.value).toBe('');
  expect(getTrigger(host).textContent).toContain('Choose...');

  // Choosing it again keeps it chosen.
  host.openPopup();
  await host.updateComplete;

  host.renderRoot
    .querySelector<HTMLElement>('rc-listbox [data-value=""]')!
    .dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));

  await host.updateComplete;

  expect(host.open).toBe(false);

  expect(
    host.renderRoot.querySelector('rc-listbox [data-value=""]')!.getAttribute('aria-selected'),
  ).toBe('true');
});

test('a single select lists no hidden option and no blank empty option', async () => {
  const screen = render(html`
    <rc-select placeholder="Pick">
      <select aria-label="Fruit">
        <option value=""></option>
        <option value="apple">Apple</option>
        <option value="banana" hidden>Banana</option>
      </select>
    </rc-select>
  `);
  const host = await getHost(screen);

  host.openPopup();
  await host.updateComplete;

  const labels = Array.from(
    host.renderRoot.querySelectorAll('rc-listbox [role="option"]'),
    ($option) => $option.textContent?.replace('✓', '').trim(),
  );

  expect(labels).toEqual(['Apple']);
  expect(getTrigger(host).textContent).toContain('Pick');
});

test('a multiple select lists no empty option and drops its selection', async () => {
  const screen = render(html`
    <form>
      <rc-select popup-mode="popover">
        <select aria-label="Fruit" name="fruit" multiple>
          <option value="" selected>None</option>
          <option value="apple" selected>Apple</option>
        </select>
      </rc-select>
    </form>
  `);
  const host = await getHost(screen);
  const $form = screen.container.querySelector('form')!;

  host.openPopup();
  await host.updateComplete;

  expect(host.selectedValues).toEqual(['apple']);
  expect(host.renderRoot.querySelector('rc-listbox [data-value=""]')).toBeNull();
  expect(new FormData($form).getAll('fruit')).toEqual(['apple']);

  $form.reset();
  await new Promise((r) => setTimeout(r, 0));

  expect(host.selectedValues).toEqual(['apple']);
  expect(new FormData($form).getAll('fruit')).toEqual(['apple']);
});

test('shared item tokens flow into the internal listbox option rows', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);

  host.style.setProperty('--rc-item-gap', '9px');
  host.style.setProperty('--rc-item-padding-block', '5px');
  host.style.setProperty('--rc-item-padding-inline', '7px');
  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;
  const $option = $listbox.querySelector('[role="option"]') as HTMLElement;
  const styles = getComputedStyle($option);

  expect(styles.gap).toBe('9px');
  expect(styles.paddingBlockStart).toBe('5px');
  expect(styles.paddingInlineStart).toBe('7px');
});

test('clicking trigger opens popup', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $trigger = getTrigger(host);

  $trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await host.updateComplete;

  expect(host.open).toBe(true);
  expect($trigger.getAttribute('aria-expanded')).toBe('true');
});

test('clicking trigger again closes popup', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $trigger = getTrigger(host);

  $trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await host.updateComplete;
  $trigger.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await host.updateComplete;

  expect(host.open).toBe(false);
});

test('rc-select-open fires when popup opens', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const handler = vi.fn();

  host.addEventListener('rc-select-open', handler);
  host.openPopup();
  await host.updateComplete;

  expect(handler).toHaveBeenCalledOnce();
});

test('rc-select-close fires when popup closes', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const handler = vi.fn();

  host.addEventListener('rc-select-close', handler);
  host.openPopup();
  await host.updateComplete;

  host.closePopup();
  await host.updateComplete;

  expect(handler).toHaveBeenCalledOnce();
});

test('ArrowDown opens popup and sets aria-activedescendant to first option', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $trigger = getTrigger(host);

  $trigger.focus();

  $trigger.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
  );

  await host.updateComplete;

  expect(host.open).toBe(true);
  expect($trigger.getAttribute('aria-activedescendant')).toBeTruthy();
});

test('ArrowDown twice moves virtual cursor to second option', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $trigger = getTrigger(host);

  $trigger.focus();
  host.openPopup();
  await host.updateComplete;

  $trigger.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
  );

  await host.updateComplete;

  const firstId = $trigger.getAttribute('aria-activedescendant');

  $trigger.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
  );

  await host.updateComplete;

  const secondId = $trigger.getAttribute('aria-activedescendant');

  expect(firstId).not.toBe(secondId);
});

test('Enter selects active option, closes popup, fires rc-select-change', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $trigger = getTrigger(host);
  const changeHandler = vi.fn();

  host.addEventListener('rc-select-change', changeHandler);
  $trigger.focus();
  host.openPopup();
  await host.updateComplete;

  // Opening activates the selected empty option; ArrowDown moves to the first fruit.
  $trigger.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
  );

  await host.updateComplete;

  // Press Enter
  $trigger.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
  );

  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(changeHandler).toHaveBeenCalledOnce();
  expect(changeHandler.mock.calls[0][0].detail.value).toBe('apple');
  expect(changeHandler.mock.calls[0][0].detail.selectedValues).toEqual(['apple']);

  expect(changeHandler.mock.calls[0][0].detail.selectedOptions).toEqual([
    { value: 'apple', label: 'Apple', disabled: false },
  ]);
});

test('Escape closes popup without changing selection', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);

  host.openPopup();
  await host.updateComplete;

  // Simulate Escape via document keydown (which our listener handles)
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
  );

  await host.updateComplete;

  expect(host.open).toBe(false);

  // No selection was made
  expect(host['_selectedValues'].size).toBe(0);
});

test('clicking an option selects it and closes popup', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;
  const $appleOpt = $listbox.querySelector('[data-value="apple"]') as HTMLElement;

  $appleOpt.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  await host.updateComplete;

  expect(host['_selectedValues'].has('apple')).toBe(true);
  expect(host.open).toBe(false);
});

test('initial value property wins over defaultValue and light-DOM selection', async () => {
  const screen = render(makeSelectedSelect());
  const host = screen.container.querySelector('rc-select') as RCSelect;

  host.defaultValue = ['apple'];
  host.value = ['banana'];

  await getHost(screen);

  expect(host.selectedValues).toEqual(['banana']);
});

test('defaultValue initializes uncontrolled selection', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = screen.container.querySelector('rc-select') as RCSelect;

  host.defaultValue = ['apple', 'banana'];

  await getHost(screen);

  expect(host.selectedValues).toEqual(['apple', 'banana']);
});

test('light-DOM selected options initialize selection', async () => {
  const screen = render(makeSelectedSelect());
  const host = await getHost(screen);

  expect(host.selectedValues).toEqual(['banana', 'cherry']);
});

test('controlled value updates after initialization', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);

  host.value = ['apple', 'banana'];
  await host.updateComplete;

  expect(host.selectedValues).toEqual(['apple', 'banana']);
});

test('host value writes do not dispatch rc-select-change', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);
  const handler = vi.fn();

  host.addEventListener('rc-select-change', handler);
  host.value = ['apple'];
  await host.updateComplete;

  expect(handler).not.toHaveBeenCalled();
});

test('options property populates listbox and native select', async () => {
  const screen = render(html`
    <rc-select>
      <select multiple></select>
    </rc-select>
  `);
  const host = screen.container.querySelector('rc-select') as RCSelect;

  host.options = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
  ];

  host.value = ['banana'];

  await getHost(screen);

  const $nativeSel = host.querySelector('select')!;

  expect(Array.from($nativeSel.options).map((opt) => opt.value)).toEqual(['apple', 'banana']);
  expect(host.selectedValues).toEqual(['banana']);
});

test('native <select> value syncs after selection', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;

  $listbox
    .querySelector<HTMLElement>('[data-value="banana"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await host.updateComplete;

  expect($nativeSel.value).toBe('banana');
});

test('user selection dispatches native input and change on the slotted select', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;
  const onInput = vi.fn();
  const onChange = vi.fn();

  $nativeSel.addEventListener('input', onInput);
  $nativeSel.addEventListener('change', onChange);

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;

  $listbox
    .querySelector<HTMLElement>('[data-value="banana"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await host.updateComplete;

  expect(onInput).toHaveBeenCalledOnce();
  expect(onChange).toHaveBeenCalledOnce();
});

test('host value writes do not dispatch native input or change on the slotted select', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;
  const onInput = vi.fn();
  const onChange = vi.fn();

  $nativeSel.addEventListener('input', onInput);
  $nativeSel.addEventListener('change', onChange);

  host.value = ['apple'];
  await host.updateComplete;

  expect(onInput).not.toHaveBeenCalled();
  expect(onChange).not.toHaveBeenCalled();
});

test('focus() and blur() forward to the trigger', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $trigger = getTrigger(host);

  host.focus();
  expect(host.shadowRoot!.activeElement).toBe($trigger);

  host.blur();
  expect(host.shadowRoot!.activeElement).toBe(null);
});

test('required on the slotted select reflects as aria-required on the trigger', async () => {
  const screen = render(html`
    <rc-select>
      <select required>
        <option value="apple">Apple</option>
      </select>
    </rc-select>
  `);
  const host = await getHost(screen);

  expect(getTrigger(host).getAttribute('aria-required')).toBe('true');
});

test('disabled option cannot be selected', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;
  const $cherryOpt = $listbox.querySelector<HTMLElement>('[data-value="cherry"]')!;

  $cherryOpt.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  await host.updateComplete;

  expect(host['_selectedValues'].has('cherry')).toBe(false);
});

test('disabled rc-select: trigger has aria-disabled and does not open', async () => {
  const screen = render(makeSelect({ disabled: true }));
  const host = await getHost(screen);

  host.openPopup();
  await host.updateComplete;

  expect(host.open).toBe(false);
});

test('type-ahead: pressing "b" selects Banana in single-select closed mode', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $trigger = getTrigger(host);
  const changeHandler = vi.fn();

  host.addEventListener('rc-select-change', changeHandler);
  $trigger.focus();

  $trigger.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'b', bubbles: true, cancelable: true }),
  );

  await host.updateComplete;

  expect(host['_selectedValues'].has('banana')).toBe(true);
  expect(changeHandler).toHaveBeenCalledOnce();
});

test('multiple: popup stays open after selecting an option', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;

  $listbox
    .querySelector<HTMLElement>('[data-value="apple"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await host.updateComplete;

  expect(host.open).toBe(true);
});

test('multiple: Space announces the toggled state of the active option', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);
  const $trigger = getTrigger(host);
  const $listbox = host.renderRoot.querySelector('rc-listbox')!;
  const $banana = $listbox.querySelector<HTMLElement>('[data-value="banana"]')!;
  const press = (key: string) =>
    $trigger.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

  $trigger.focus();
  host.openPopup();
  await host.updateComplete;

  while ($trigger.getAttribute('aria-activedescendant') !== $banana.id) {
    press('ArrowDown');
    await host.updateComplete;
  }

  const status = () => document.querySelector('[data-rc-live-announcer]')?.textContent;

  press(' ');
  await host.updateComplete;

  expect(host.open).toBe(true);
  expect($banana.getAttribute('aria-selected')).toBe('true');
  await vi.waitFor(() => expect(status()).toBe('⁨Banana⁩, selected'));

  press(' ');
  await host.updateComplete;

  expect($banana.getAttribute('aria-selected')).toBe('false');
  await vi.waitFor(() => expect(status()).toBe('⁨Banana⁩, not selected'));
  expect($trigger.getAttribute('aria-activedescendant')).toBe($banana.id);
});

test('multiple: rc-select-change detail.value is an array', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);
  const handler = vi.fn();

  host.addEventListener('rc-select-change', handler);
  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;

  $listbox
    .querySelector<HTMLElement>('[data-value="apple"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await host.updateComplete;

  expect(Array.isArray(handler.mock.calls[0][0].detail.value)).toBe(true);
  expect(handler.mock.calls[0][0].detail.value).toContain('apple');
});

test('multiple: chips render for selected values', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;

  $listbox
    .querySelector<HTMLElement>('[data-value="apple"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await host.updateComplete;

  const $chips = host.renderRoot.querySelectorAll('[part~="chip"]');

  expect($chips).toHaveLength(1);
  expect($chips[0].textContent).toContain('Apple');

  const $chip = $chips[0].closest('rc-chip')!;
  const $label = $chips[0].querySelector<HTMLElement>('[part~="chip-label"]')!;
  const $remove = $chip.shadowRoot!.querySelector<HTMLElement>('[part="remove"]')!;

  expect($label.getBoundingClientRect().right).toBeLessThanOrEqual(
    $remove.getBoundingClientRect().left,
  );
});

test('multiple: a chip whose option is created is marked new, with its own name', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);

  host.options = [
    { value: 'apple', label: 'Apple' },
    { value: 'kiwi', label: 'Kiwi', created: true },
  ];

  host.value = ['apple', 'kiwi'];
  await host.updateComplete;

  const [$existing, $created] = host.renderRoot.querySelectorAll<HTMLElement>('[part~="chip"]');

  expect($existing.part.contains('chip-created')).toBe(false);
  expect($created.part.contains('chip-created')).toBe(true);
  expect($created.querySelector('[part="chip-created-icon"]')).not.toBeNull();
  expect($created.getAttribute('aria-label')).toBe('Remove new item \u2068Kiwi\u2069');
  expect(getComputedStyle($created).borderStyle).toBe('dashed');

  // The icon sits before the label, inside the chip's own padding.
  const $icon = $created.querySelector<SVGElement>('[part="chip-created-icon"]')!;
  const $label = $created.querySelector<HTMLElement>('[part~="chip-label"]')!;

  expect($icon.getBoundingClientRect().right).toBeLessThanOrEqual(
    $label.getBoundingClientRect().left,
  );
});

test('multiple: chip touch-target overlap is returned between wrapped rows', async () => {
  const screen = render(makeSelectedSelect());
  const host = screen.container.querySelector('rc-select') as RCSelect;

  host.style.cssText =
    'inline-size: 9rem; --rc-chip-block-size: 32px; --rc-chip-touch-target-block-size: 48px; ' +
    '--rc-chip-touch-target-overlap-block-start: 8px; --rc-chip-touch-target-overlap-block-end: 8px; ' +
    '--rc-select-chip-padding-block: 0;';

  await getHost(screen);

  await vi.waitFor(() =>
    expect(host.renderRoot.querySelectorAll('[part~="chip"]')).toHaveLength(2),
  );

  const [first, second] = [...host.renderRoot.querySelectorAll('[part~="chip"]')].map(($chip) =>
    $chip.getBoundingClientRect(),
  );

  expect(second.top).toBeGreaterThan(first.top);
  expect(second.top - first.bottom).toBeCloseTo(16, 0);
});

test('multiple: chip remove button click removes the value', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;

  $listbox
    .querySelector<HTMLElement>('[data-value="apple"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await host.updateComplete;

  const $removeBtn = host.renderRoot.querySelector<HTMLElement>('button[part~="chip"]')!;

  $removeBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await host.updateComplete;

  expect(host['_selectedValues'].has('apple')).toBe(false);
  expect(host.renderRoot.querySelectorAll('[part~="chip"]')).toHaveLength(0);

  await vi.waitFor(() =>
    expect(document.querySelector('[data-rc-live-announcer]')?.textContent).toBe(
      '⁨Apple⁩, not selected',
    ),
  );
});

test('multiple: removing the focused last chip by click keeps focus in the control', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;

  for (const value of ['apple', 'banana']) {
    $listbox
      .querySelector<HTMLElement>(`[data-value="${value}"]`)!
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

    await host.updateComplete;
  }

  host.closePopup();
  await host.updateComplete;

  const root = host.renderRoot as ShadowRoot;
  const chipButtons = () => [...root.querySelectorAll<HTMLElement>('button[part~="chip"]')];

  const clickFocused = async ($button: HTMLElement) => {
    $button.focus();
    $button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await host.updateComplete;
  };

  expect(chipButtons()).toHaveLength(2);

  // The last chip's button goes away, so focus moves to the chip before it.
  await clickFocused(chipButtons()[1]);

  expect(host.selectedValues).toEqual(['apple']);
  expect(root.activeElement).toBe(chipButtons()[0]);

  // With no chips left, focus returns to the trigger, which stays closed.
  await clickFocused(chipButtons()[0]);

  expect(host.selectedValues).toEqual([]);
  expect(root.activeElement).toBe(getTrigger(host));
  expect(host.open).toBe(false);
});

test('display="compact" shows summary text instead of chips', async () => {
  const screen = render(html`
    <rc-select display="compact" placeholder="Choose...">
      <select multiple>
        <option value="apple">Apple</option>
        <option value="banana">Banana</option>
      </select>
    </rc-select>
  `);
  const host = await getHost(screen);

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;

  $listbox
    .querySelector<HTMLElement>('[data-value="apple"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  $listbox
    .querySelector<HTMLElement>('[data-value="banana"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await host.updateComplete;

  // No chips in compact mode
  expect(host.renderRoot.querySelectorAll('[part~="chip"]')).toHaveLength(0);

  // Value display shows compact text
  const $display = host.renderRoot.querySelector('[part="value-display"]')!;

  expect($display.textContent).toContain('+');
});

test('adding <option> to slotted <select> updates listbox', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;
  const $newOpt = document.createElement('option');

  $newOpt.value = 'date';
  $newOpt.text = 'Date';
  $nativeSel.add($newOpt);

  // MutationObserver fires async
  await new Promise((r) => setTimeout(r, 10));
  await host.updateComplete;

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;
  const $opts = $listbox.querySelectorAll('[role="option"]');

  // Choose..., apple, banana, cherry, date
  expect($opts).toHaveLength(5);
});

test('adding <option> preserves current selection', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;

  host.value = 'banana';

  const $newOpt = document.createElement('option');

  $newOpt.value = 'date';
  $newOpt.text = 'Date';
  $nativeSel.add($newOpt);

  await new Promise((r) => setTimeout(r, 10));
  await host.updateComplete;

  expect(host.selectedValues).toEqual(['banana']);
});

/** Dispatches a tap (pointerdown followed by pointerup) at a fixed point for touch input. */
function dispatchTouchTap(
  $el: HTMLElement,
  { pointerId = 0, x = 0, y = 0 }: { pointerId?: number; x?: number; y?: number } = {},
): void {
  $el.dispatchEvent(
    new PointerEvent('pointerdown', {
      pointerType: 'touch',
      pointerId,
      clientX: x,
      clientY: y,
      bubbles: true,
      cancelable: true,
    }),
  );

  $el.dispatchEvent(
    new PointerEvent('pointerup', {
      pointerType: 'touch',
      pointerId,
      clientX: x,
      clientY: y,
      bubbles: true,
      cancelable: true,
    }),
  );
}

test('touch tap (pointerdown + pointerup) selects an option and syncs native <select>', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;

  dispatchTouchTap($listbox.querySelector<HTMLElement>('[data-value="banana"]')!);
  await host.updateComplete;

  expect(host['_selectedValues'].has('banana')).toBe(true);
  expect($nativeSel.value).toBe('banana');
  expect(host.open).toBe(false);
});

test('touch pointerdown alone (no pointerup) does not select, so scrolling is not intercepted', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;

  $listbox.querySelector<HTMLElement>('[data-value="banana"]')!.dispatchEvent(
    new PointerEvent('pointerdown', {
      pointerType: 'touch',
      pointerId: 0,
      bubbles: true,
      cancelable: true,
    }),
  );

  await host.updateComplete;

  expect(host['_selectedValues'].has('banana')).toBe(false);
  expect($nativeSel.value).not.toBe('banana');
  expect(host.open).toBe(true);
});

test('touch drag past the tap threshold cancels the pending activation (scroll, not select)', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;
  const $option = $listbox.querySelector<HTMLElement>('[data-value="banana"]')!;

  $option.dispatchEvent(
    new PointerEvent('pointerdown', {
      pointerType: 'touch',
      pointerId: 0,
      clientX: 0,
      clientY: 0,
      bubbles: true,
      cancelable: true,
    }),
  );

  $option.dispatchEvent(
    new PointerEvent('pointermove', {
      pointerType: 'touch',
      pointerId: 0,
      clientX: 0,
      clientY: 40,
      bubbles: true,
      cancelable: true,
    }),
  );

  $option.dispatchEvent(
    new PointerEvent('pointerup', {
      pointerType: 'touch',
      pointerId: 0,
      clientX: 0,
      clientY: 40,
      bubbles: true,
      cancelable: true,
    }),
  );

  await host.updateComplete;

  expect(host['_selectedValues'].has('banana')).toBe(false);
  expect($nativeSel.value).not.toBe('banana');
  expect(host.open).toBe(true);
});

test('touch tap selects multiple options and syncs native <select>', async () => {
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;

  host.openPopup();
  await host.updateComplete;

  const $listbox = host.renderRoot.querySelector('rc-listbox')!;

  for (const value of ['apple', 'banana']) {
    dispatchTouchTap($listbox.querySelector<HTMLElement>(`[data-value="${value}"]`)!);
  }

  await host.updateComplete;

  expect(host.selectedValues).toEqual(['apple', 'banana']);

  expect(Array.from($nativeSel.selectedOptions).map((opt) => opt.value)).toEqual([
    'apple',
    'banana',
  ]);
});

test('display="auto" resolves to compact on coarse-pointer (touch) devices', async () => {
  const matchMediaSpy = stubPointer(true);

  try {
    const screen = render(makeSelect({ multiple: true, popupMode: 'popover' }));
    const host = await getHost(screen);

    host.openPopup();
    await host.updateComplete;

    const $listbox = host.renderRoot.querySelector('rc-listbox')!;

    for (const value of ['apple', 'banana']) {
      $listbox
        .querySelector<HTMLElement>(`[data-value="${value}"]`)!
        .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    }

    await host.updateComplete;

    expect(host.renderRoot.querySelectorAll('[part~="chip"]')).toHaveLength(0);

    const $display = host.renderRoot.querySelector('[part="value-display"]')!;

    expect($display.textContent).toContain('+');
  } finally {
    matchMediaSpy.mockRestore();
  }
});

test('display="auto" resolves to chips on fine-pointer (mouse) devices', async () => {
  const matchMediaSpy = stubPointer(false);

  try {
    const screen = render(makeSelect({ multiple: true, popupMode: 'popover' }));
    const host = await getHost(screen);

    host.openPopup();
    await host.updateComplete;

    const $listbox = host.renderRoot.querySelector('rc-listbox')!;

    $listbox
      .querySelector<HTMLElement>('[data-value="apple"]')!
      .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

    await host.updateComplete;

    expect(host.renderRoot.querySelectorAll('[part~="chip"]')).toHaveLength(1);
  } finally {
    matchMediaSpy.mockRestore();
  }
});

test('picker guard: multiple slotted <select> is force-disabled without disabling the host', async () => {
  // GeckoView (Firefox Android) opens a wrapped <select multiple>'s native picker
  // for taps inside the ancestor <label>'s bounds (Mozilla bug 1475723); label
  // activation on a disabled control is a spec no-op, so the guard disables it.
  const screen = render(makeSelect({ multiple: true }));
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;
  const $trigger = getTrigger(host);

  expect($nativeSel.disabled).toBe(true);
  expect(host.disabled).toBe(false);
  expect($trigger.getAttribute('aria-disabled')).toBe('false');
});

test('picker guard: single-select slotted <select> is left enabled', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);

  expect(host.querySelector('select')!.disabled).toBe(false);
});

test('picker guard: author-disabled multiple select still disables the host', async () => {
  const screen = render(makeSelect({ multiple: true, disabled: true }));
  const host = await getHost(screen);

  expect(host.disabled).toBe(true);
  expect(host.querySelector('select')!.disabled).toBe(true);
});

test('picker guard: multiple selection submits via formdata despite disabled select', async () => {
  const screen = render(html`
    <form>
      <rc-select placeholder="Choose...">
        <select aria-label="Tags" name="tags" multiple>
          <option value="apple">Apple</option>
          <option value="banana">Banana</option>
          <option value="cherry">Cherry</option>
        </select>
      </rc-select>
    </form>
  `);
  const host = screen.container.querySelector('rc-select') as RCSelect;

  await host.updateComplete;
  await new Promise((r) => setTimeout(r, 0));

  host.value = ['apple', 'cherry'];
  await host.updateComplete;

  const $form = screen.container.querySelector('form')!;
  const data = new FormData($form);

  expect(data.getAll('tags')).toEqual(['apple', 'cherry']);
});

test.each(['', 'multiple'])(
  'enhancement preserves the live native choice (%s)',
  async (multiple) => {
    const $container = document.createElement('div');

    $container.innerHTML = `
    <form>
      <rc-select>
        <select name="choice" aria-label="Choice" ${multiple}>
          <option value="a" selected>A</option>
          <option value="b">B</option>
        </select>
      </rc-select>
    </form>
  `;

    const $host = $container.querySelector('rc-select')!;
    const $select = $container.querySelector('select')!;
    const $form = $container.querySelector('form')!;

    $select.value = 'b';
    document.body.append($container);

    try {
      await vi.waitFor(() => expect($host.selectedValues).toEqual(['b']));
      expect(new FormData($form).getAll('choice')).toEqual(['b']);

      $form.reset();

      await vi.waitFor(() => expect($host.selectedValues).toEqual(['a']));
      expect(new FormData($form).getAll('choice')).toEqual(['a']);
    } finally {
      $container.remove();
    }
  },
);

test.each([
  ['single', false, '', ['a']],
  ['single, chosen before upgrade', false, 'b', ['b']],
  ['made multiple after its options', true, '', []],
  ['made multiple after its options, chosen before upgrade', true, 'b', ['b']],
])(
  "enhancement keeps a single select's fallback choice, as a native select does (%s)",
  async (_name, multiple, chosen, expected) => {
    const $form = document.createElement('form');
    const $host = document.createElement('rc-select');
    const $select = document.createElement('select');

    $select.ariaLabel = 'Choice';
    $select.name = 'choice';
    $select.append(new Option('A', 'a'), new Option('B', 'b'));
    // A select made multiple after its options were added keeps the implicit choice.
    $select.multiple = multiple;

    if (chosen) {
      $select.value = chosen;
    }

    $host.append($select);
    $form.append($host);
    document.body.append($form);

    try {
      await $host.updateComplete;
      await vi.waitFor(() => expect($host.selectedValues).toEqual(expected));
      expect(Array.from($select.selectedOptions, ($option) => $option.value)).toEqual(expected);

      if (!multiple) {
        expect(new FormData($form).getAll('choice')).toEqual(expected);
      }
    } finally {
      $form.remove();
    }
  },
);

test('clearing a single select without an empty option leaves no native selection', async () => {
  const $form = document.createElement('form');
  const $host = document.createElement('rc-select');
  const $select = document.createElement('select');

  $select.ariaLabel = 'Choice';
  $select.name = 'choice';
  $select.append(new Option('A', 'a'), new Option('B', 'b'));
  $host.append($select);
  $form.append($host);
  document.body.append($form);

  try {
    await $host.updateComplete;
    await vi.waitFor(() => expect($host.value).toBe('a'));

    $host.value = '';

    expect($select.selectedIndex).toBe(-1);
    expect(new FormData($form).getAll('choice')).toEqual([]);
  } finally {
    $form.remove();
  }
});

test('picker guard: serializes eligible native options without disturbing same-name controls', async () => {
  const screen = render(html`
    <form>
      <input name="tags" value="outside" />
      <rc-select>
        <select aria-label="Tags" name="tags" multiple>
          <option value="" selected></option>
          <option value="same" selected>First same</option>
          <option value="same">Second same</option>
          <option value="disabled" selected disabled>Disabled option</option>
          <optgroup label="Unavailable" disabled>
            <option value="group" selected>Disabled group</option>
          </optgroup>
          <option value="last" selected>Last</option>
        </select>
      </rc-select>
    </form>
  `);
  const host = await getHost(screen);
  const $form = screen.container.querySelector('form')!;

  // A multiple select can't list the empty option, so it drops that selection.
  expect(new FormData($form).getAll('tags')).toEqual(['outside', 'same', 'last']);
  expect(host.selectedValues).toEqual(['same', 'disabled', 'group', 'last']);

  host.querySelectorAll<HTMLOptionElement>('option[value="same"]')[1]!.selected = true;
  expect(new FormData($form).getAll('tags')).toEqual(['outside', 'same', 'same', 'last']);

  $form.reset();
  // The reset restores the authored empty option until the component adopts the result.
  expect(new FormData($form).getAll('tags')).toEqual(['outside', '', 'same', 'last']);

  await vi.waitFor(() =>
    expect(new FormData($form).getAll('tags')).toEqual(['outside', 'same', 'last']),
  );

  expect(host.selectedValues).toEqual(['same', 'disabled', 'group', 'last']);
});

test('picker guard: honors direct disabled and disabled-fieldset eligibility', async () => {
  const screen = render(html`
    <form>
      <fieldset disabled>
        <legend>
          <rc-select>
            <select name="legend-tags" aria-label="Legend tags" multiple>
              <option value="legend" selected>Legend</option>
            </select>
          </rc-select>
        </legend>
        <rc-select>
          <select name="fieldset-tags" aria-label="Fieldset tags" multiple>
            <option value="fieldset" selected>Fieldset</option>
          </select>
        </rc-select>
      </fieldset>
      <fieldset disabled>
        <legend>Other</legend>
        <fieldset>
          <rc-select>
            <select name="nested-tags" aria-label="Nested tags" multiple>
              <option value="nested" selected>Nested</option>
            </select>
          </rc-select>
        </fieldset>
      </fieldset>
      <rc-select>
        <select name="direct-tags" aria-label="Direct tags" multiple disabled>
          <option value="direct" selected>Direct</option>
        </select>
      </rc-select>
    </form>
  `);

  await new Promise((resolve) => setTimeout(resolve, 0));

  const $form = screen.container.querySelector('form')!;

  expect(new FormData($form).getAll('legend-tags')).toEqual(['legend']);
  expect(new FormData($form).getAll('fieldset-tags')).toEqual([]);
  expect(new FormData($form).getAll('nested-tags')).toEqual([]);
  expect(new FormData($form).getAll('direct-tags')).toEqual([]);
});

test('picker guard: moves submission and reset ownership when the host moves forms', async () => {
  const screen = render(html`
    <form id="first">
      <rc-select>
        <select name="tags" aria-label="Tags" multiple>
          <option value="first" selected>First</option>
          <option value="second">Second</option>
        </select>
      </rc-select>
    </form>
    <form id="second"></form>
  `);
  const host = await getHost(screen);
  const $first = screen.container.querySelector<HTMLFormElement>('#first')!;
  const $second = screen.container.querySelector<HTMLFormElement>('#second')!;

  expect(new FormData($first).getAll('tags')).toEqual(['first']);

  $second.append(host);
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(new FormData($first).getAll('tags')).toEqual([]);
  expect(new FormData($second).getAll('tags')).toEqual(['first']);
});

test('picker guard: follows a native select form association change', async () => {
  const screen = render(html`
    <form id="first"></form>
    <form id="second"></form>
    <rc-select>
      <select form="first" name="tags" aria-label="Tags" multiple>
        <option value="first" selected>First</option>
        <option value="second">Second</option>
      </select>
    </rc-select>
  `);
  const host = await getHost(screen);
  const $select = host.querySelector('select')!;
  const $first = screen.container.querySelector<HTMLFormElement>('#first')!;
  const $second = screen.container.querySelector<HTMLFormElement>('#second')!;

  expect(new FormData($first).getAll('tags')).toEqual(['first']);

  $select.setAttribute('form', 'second');
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(new FormData($first).getAll('tags')).toEqual([]);
  expect(new FormData($second).getAll('tags')).toEqual(['first']);
});

test('picker guard: removing disabled from the select is captured as enable intent', async () => {
  const screen = render(makeSelect({ multiple: true, disabled: true }));
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;

  expect(host.disabled).toBe(true);

  // Consumer enables the control through the slotted select (property or
  // attribute — both reflect to the same attribute mutation).
  $nativeSel.disabled = false;

  // MutationObserver delivery is async
  await new Promise((r) => setTimeout(r, 10));
  await host.updateComplete;

  expect(host.disabled).toBe(false);
  expect($nativeSel.disabled).toBe(true);
});

test('picker guard: required multiple select blocks form submission when empty', async () => {
  const screen = render(html`
    <form>
      <rc-select placeholder="Choose...">
        <select aria-label="Tags" name="tags" multiple required>
          <option value="apple">Apple</option>
          <option value="banana">Banana</option>
        </select>
      </rc-select>
    </form>
  `);
  const host = screen.container.querySelector('rc-select') as RCSelect;

  await host.updateComplete;
  await new Promise((r) => setTimeout(r, 0));

  const $form = screen.container.querySelector('form')!;
  const $nativeSel = host.querySelector('select')!;
  const invalidHandler = vi.fn();
  let submitPrevented: boolean | null = null;

  $nativeSel.addEventListener('invalid', invalidHandler);

  $form.addEventListener('submit', (e) => {
    submitPrevented = e.defaultPrevented;
    e.preventDefault();
  });

  $form.requestSubmit();
  await host.updateComplete;

  expect(submitPrevented).toBe(true);
  expect(invalidHandler).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(host);
});

test('picker guard: required multiple select submits once a value is selected', async () => {
  const screen = render(html`
    <form>
      <rc-select placeholder="Choose...">
        <select aria-label="Tags" name="tags" multiple required>
          <option value="apple">Apple</option>
          <option value="banana">Banana</option>
        </select>
      </rc-select>
    </form>
  `);
  const host = screen.container.querySelector('rc-select') as RCSelect;

  await host.updateComplete;
  await new Promise((r) => setTimeout(r, 0));

  host.value = ['banana'];
  await host.updateComplete;

  const $form = screen.container.querySelector('form')!;
  let submitPrevented: boolean | null = null;

  $form.addEventListener('submit', (e) => {
    submitPrevented = e.defaultPrevented;
    e.preventDefault();
  });

  $form.requestSubmit();
  await host.updateComplete;

  expect(submitPrevented).toBe(false);
});

test('picker guard: novalidate form skips submit-time constraint enforcement', async () => {
  const screen = render(html`
    <form novalidate>
      <rc-select placeholder="Choose...">
        <select aria-label="Tags" name="tags" multiple required>
          <option value="apple">Apple</option>
          <option value="banana">Banana</option>
        </select>
      </rc-select>
    </form>
  `);
  const host = screen.container.querySelector('rc-select') as RCSelect;

  await host.updateComplete;
  await new Promise((r) => setTimeout(r, 0));

  const $form = screen.container.querySelector('form')!;
  let submitPrevented: boolean | null = null;

  $form.addEventListener('submit', (e) => {
    submitPrevented = e.defaultPrevented;
    e.preventDefault();
  });

  $form.requestSubmit();
  await host.updateComplete;

  expect(submitPrevented).toBe(false);
});

test('picker guard: skips submit validation for disabled native ownership', async () => {
  const screen = render(html`
    <form>
      <fieldset disabled>
        <rc-select>
          <select aria-label="Tags" name="tags" multiple required>
            <option value="apple">Apple</option>
          </select>
        </rc-select>
      </fieldset>
      <rc-select>
        <select aria-label="Direct tags" name="direct-tags" multiple required disabled>
          <option value="apple">Apple</option>
        </select>
      </rc-select>
    </form>
  `);

  await new Promise((resolve) => setTimeout(resolve, 0));

  const $form = screen.container.querySelector('form')!;
  let submitPrevented = false;

  $form.addEventListener('submit', (e) => {
    submitPrevented = e.defaultPrevented;
    e.preventDefault();
  });

  $form.requestSubmit();

  expect(submitPrevented).toBe(false);
});

test('picker guard: validates an unnamed required native select', async () => {
  const screen = render(html`
    <form>
      <rc-select>
        <select aria-label="Tags" multiple required>
          <option value="apple">Apple</option>
        </select>
      </rc-select>
    </form>
  `);

  await new Promise((resolve) => setTimeout(resolve, 0));

  const $form = screen.container.querySelector('form')!;
  let submitPrevented: boolean | null = null;

  $form.addEventListener('submit', (e) => {
    submitPrevented = e.defaultPrevented;
    e.preventDefault();
  });

  $form.requestSubmit();

  expect(submitPrevented).toBe(true);
});

test('native reset updates selection silently and preserves a canceled reset', async () => {
  const screen = render(html`
    <form>
      <rc-select>
        <select aria-label="Fruit" name="fruit">
          <option value="soup" selected>Soup</option>
          <option value="pie">Pie</option>
        </select>
      </rc-select>
    </form>
  `);
  const host = await getHost(screen);
  const $form = screen.container.querySelector('form')!;
  const $select = host.querySelector('select')!;
  const changeSpy = vi.fn();

  host.addEventListener('rc-select-change', changeSpy);
  host.value = 'pie';
  await host.updateComplete;

  $form.reset();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await host.updateComplete;

  expect($select.value).toBe('soup');
  expect(host.value).toBe('soup');
  expect(changeSpy).not.toHaveBeenCalled();
  expect(new FormData($form).getAll('fruit')).toEqual(['soup']);

  host.value = 'pie';
  await host.updateComplete;
  $form.addEventListener('reset', (e) => e.preventDefault(), { once: true });
  $form.reset();
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect($select.value).toBe('pie');
  expect(host.value).toBe('pie');
});

test('native reset discards an open dialog draft without dispatching a change', async () => {
  const screen = render(html`
    <form>
      <rc-select popup-mode="dialog" multiple>
        <select aria-label="Fruit" name="fruit" multiple>
          <option value="soup" selected>Soup</option>
          <option value="pie">Pie</option>
        </select>
      </rc-select>
    </form>
  `);
  const host = await getHost(screen);
  const $form = screen.container.querySelector('form')!;
  const changeSpy = vi.fn();

  host.addEventListener('rc-select-change', changeSpy);
  host.openPopup();

  await vi.waitFor(() => {
    expect(host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  host.renderRoot
    .querySelector('#dialog-listbox')!
    .querySelector<HTMLElement>('[data-value="pie"]')!
    .dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  await host.updateComplete;

  $form.reset();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await host.updateComplete;

  expect(host.open).toBe(true);
  expect(host.selectedValues).toEqual(['soup']);
  expect(host['_pendingSelectedValues']).toBeNull();

  expect(
    host.renderRoot
      .querySelector<HTMLElement>('#dialog-listbox [role="option"][data-value="soup"]')
      ?.getAttribute('aria-selected'),
  ).toBe('true');

  expect(changeSpy).not.toHaveBeenCalled();
});

test('native <select> click has its default action suppressed', async () => {
  // Regression test: some mobile browsers (observed on Firefox Android)
  // still run a <label>'s click-forwarding activation behavior on the
  // hidden native <select> — that algorithm doesn't check focusability or
  // display, so it can reach the select and open its native picker UI
  // unless the select's own click default action is suppressed.
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $nativeSel = host.querySelector('select')!;

  const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });

  $nativeSel.dispatchEvent(clickEvent);

  expect(clickEvent.defaultPrevented).toBe(true);
});

test('trigger copies native wrapped labels and refreshes renamed labels', async () => {
  const screen = render(html`
    <label>
      <span>Lunch</span>
      <rc-select>
        <select>
          <option value="soup">Soup</option>
          <option value="pie">Pie</option>
        </select>
      </rc-select>
    </label>
  `);
  const host = await getHost(screen);
  const $label = screen.container.querySelector('label span')!;
  const $trigger = getTrigger(host);

  expect($trigger.getAttribute('aria-label')).toBe('Lunch');

  $label.textContent = 'Dinner';
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(getTrigger(host).getAttribute('aria-label')).toBe('Dinner');
});

test("a wrapped label names the trigger without the select host's slotted content", async () => {
  const screen = render(html`
    <label>
      Lunch
      <rc-select>
        <select>
          <option value="soup">Soup</option>
        </select>
        <span slot="toggle-indicator">Open</span>
      </rc-select>
    </label>
  `);
  const host = await getHost(screen);

  expect(getTrigger(host).getAttribute('aria-label')).toBe('Lunch');
});

test('an unlabeled trigger follows placeholder and locale changes', async () => {
  registerMessages('fr', { 'rc-select': { options: 'Choix' } });

  const screen = render(html`
    <rc-select placeholder="Pick a role">
      <select>
        <option value="a">A</option>
      </select>
    </rc-select>
  `);
  const host = await getHost(screen);

  expect(getTrigger(host).getAttribute('aria-label')).toBe('Pick a role');

  host.placeholder = 'Choose a team';
  await host.updateComplete;
  await host.updateComplete;
  expect(getTrigger(host).getAttribute('aria-label')).toBe('Choose a team');

  host.placeholder = '';
  host.lang = 'fr';
  await vi.waitFor(() => expect(getTrigger(host).getAttribute('aria-label')).toBe('Choix'));
});

test('trigger copies external labels, follows replacement selects, and preserves an explicit name', async () => {
  const screen = render(html`
    <label id="label" for="food">Lunch</label>
    <rc-select>
      <select id="food">
        <option value="soup">Soup</option>
      </select>
    </rc-select>
  `);
  const host = await getHost(screen);
  const $trigger = getTrigger(host);
  const $label = screen.container.querySelector<HTMLLabelElement>('#label')!;

  expect($trigger.getAttribute('aria-label')).toBe('Lunch');

  host.popupMode = 'dialog';
  await host.updateComplete;

  // The dialog opener button is named by its content instead.
  expect(contentName(getTrigger(host))).toMatch(/^Lunch,/);

  host.popupMode = 'popover';
  await host.updateComplete;

  $label.textContent = 'Dinner';
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(getTrigger(host).getAttribute('aria-label')).toBe('Dinner');

  const $replacement = document.createElement('select');

  $replacement.id = 'food';

  $replacement.innerHTML = '<option value="salad">Salad</option>';
  host.replaceChildren($replacement);
  await getHost(screen);

  expect(getTrigger(host).getAttribute('aria-label')).toBe('Dinner');

  getTrigger(host).setAttribute('aria-label', 'Meal');
  $label.textContent = 'Supper';
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(getTrigger(host).getAttribute('aria-label')).toBe('Meal');
});

test('trigger follows labels once the select loses its aria-label', async () => {
  const screen = render(html`
    <label id="label" for="drink">Drink</label>
    <rc-select>
      <select id="drink" aria-label="Beverage">
        <option value="tea">Tea</option>
      </select>
    </rc-select>
  `);
  const host = await getHost(screen);
  const $select = screen.container.querySelector('select')!;
  const $label = screen.container.querySelector<HTMLLabelElement>('#label')!;

  expect(getTrigger(host).getAttribute('aria-label')).toBe('Beverage');

  $select.removeAttribute('aria-label');

  await vi.waitFor(() => expect(getTrigger(host).getAttribute('aria-label')).toBe('Drink'));

  $label.textContent = 'Juice';

  await vi.waitFor(() => expect(getTrigger(host).getAttribute('aria-label')).toBe('Juice'));
});

test.each([
  ['ltr', 'horizontal-tb', 'ArrowLeft'],
  ['rtl', 'horizontal-tb', 'ArrowRight'],
  // Not vertical text: there the inline-start arrow is ArrowUp, which popup
  // navigation keeps, as the APG listbox pattern specifies.
] as const)(
  'multiple: the arrow toward the inline start enters chip navigation (%s %s)',
  async (dir, writingMode, key) => {
    const screen = render(
      html`<div dir=${dir} style="writing-mode: ${writingMode}">${makeSelectedSelect()}</div>`,
    );
    const host = await getHost(screen);
    const enterChipNav = vi.spyOn(host as unknown as { _enterChipNav(): void }, '_enterChipNav');
    const $trigger = host.renderRoot.querySelector<HTMLElement>('#trigger')!;

    $trigger.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

    expect(enterChipNav).toHaveBeenCalledTimes(1);
  },
);

test('opens the listbox at the block end in vertical text', async () => {
  const screen = render(html`
    <div style="writing-mode: vertical-rl; position: fixed; left: 250px; top: 20px;">
      <rc-select data-testid="host">
        <select aria-label="Fruit">
          <option value="apple">Apple</option>
          <option value="banana">Banana</option>
        </select>
      </rc-select>
    </div>
  `);
  const host = (await screen.getByTestId('host').element()) as RCSelect;

  await host.updateComplete;
  host.openPopup();

  const anchor = host.renderRoot.querySelector('#anchor') as HTMLElement;
  const listbox = host.renderRoot.querySelector('rc-listbox') as HTMLElement;

  // The block end is on the left in vertical-rl.
  await vi.waitFor(() => {
    expect(listbox.getBoundingClientRect().right).toBeLessThanOrEqual(
      anchor.getBoundingClientRect().left,
    );

    expect(listbox.getBoundingClientRect().top).toBeCloseTo(anchor.getBoundingClientRect().top, 0);
  });

  host.closePopup();
});

test('names selected-value chips in its own locale, and an override wins', async () => {
  registerMessages('ar', {
    'rc-select': { selectedItems: 'العناصر المحددة', remove: (label: string) => `إزالة ${label}` },
  });

  const screen = render(html`
    <rc-select lang="ar" dir="rtl" multiple display="chips">
      <select multiple aria-label="الفواكه">
        <option value="a" selected>Apple</option>
        <option value="b" selected>Banana</option>
      </select>
    </rc-select>
  `);
  const host = screen.container.querySelector('rc-select') as RCSelect;

  await vi.waitFor(() =>
    expect(host.shadowRoot?.querySelector('[part~="chips"]')?.getAttribute('aria-label')).toBe(
      'العناصر المحددة',
    ),
  );

  expect(host.shadowRoot?.querySelector('[part~="chip"]')?.getAttribute('aria-label')).toBe(
    'إزالة Apple',
  );

  host.messages = { remove: (label: string) => `Remove ${label} now` };
  await host.updateComplete;

  expect(host.shadowRoot?.querySelector('[part~="chip"]')?.getAttribute('aria-label')).toBe(
    'Remove Apple now',
  );
});

test('the toggle-indicator slot follows the icon box contract', async () => {
  await expectIconBoxContract({
    markup: (icon) =>
      `<rc-select placeholder="Choose">${icon}<select aria-label="Fruit"><option>Apple</option></select></rc-select>`,
    box: (host) => host.shadowRoot!.querySelector("[part='toggle-indicator']"),
    slot: 'toggle-indicator',
    sizeProperty: '--rc-select-toggle-indicator-size',
  });
});

test('a reset button adopts the native selection after the default action', async () => {
  const screen = render(html`
    <form>
      <rc-select>
        <select name="fruit" multiple aria-label="Fruit">
          <option value="apple" selected>Apple</option>
          <option value="banana">Banana</option>
        </select>
      </rc-select>
      <button type="reset">Reset</button>
    </form>
  `);
  const $host = await getHost(screen);
  const $form = screen.container.querySelector('form')!;
  const change = vi.fn();

  $host.addEventListener('rc-select-change', change);
  $host.value = ['banana'];
  await $host.updateComplete;

  await screen.getByRole('button', { name: 'Reset' }).click();
  await vi.waitFor(() => expect($host.value).toEqual(['apple']));
  expect(new FormData($form).getAll('fruit')).toEqual(['apple']);
  expect(change).not.toHaveBeenCalled();
});

test('a close request such as Android Back closes the popover list', async () => {
  await withFakeCloseWatcher(async (watchers) => {
    const screen = render(makeSelect());
    const host = await getHost(screen);
    const $trigger = host.renderRoot.querySelector<HTMLElement>('#trigger')!;

    host.openPopup();

    expect(watchers).toHaveLength(1);

    watchers[0].onclose?.();
    await host.updateComplete;

    expect(host.open).toBe(false);
    expect((host.renderRoot as ShadowRoot).activeElement).toBe($trigger);

    // Closing any other way releases the watcher, so Back can navigate again.
    host.openPopup();
    host.closePopup();

    expect(watchers).toHaveLength(2);
    expect(watchers[1].destroyed).toBe(true);
  });
});

const twoFrames = () =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

test('a tapped option refocuses the trigger so a screen reader follows it back', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $trigger = host.renderRoot.querySelector<HTMLElement>('#trigger')!;
  const focusEvents: string[] = [];

  $trigger.addEventListener('blur', () => focusEvents.push('blur'));
  $trigger.addEventListener('focus', () => focusEvents.push('focus'));
  $trigger.focus();
  focusEvents.length = 0;
  host.openPopup();
  await host.updateComplete;

  const $banana = host.renderRoot
    .querySelector('rc-listbox')!
    .querySelector<HTMLElement>('[data-value="banana"]')!;

  await userEvent.click($banana);
  await host.updateComplete;

  expect(host.open).toBe(false);

  await twoFrames();
  await twoFrames();

  expect(focusEvents).toEqual(['blur', 'focus']);
  expect((host.renderRoot as ShadowRoot).activeElement).toBe($trigger);
});

test('a keyboard selection keeps focus on the trigger without a refocus', async () => {
  const screen = render(makeSelect());
  const host = await getHost(screen);
  const $trigger = host.renderRoot.querySelector<HTMLElement>('#trigger')!;
  const focusEvents: string[] = [];

  $trigger.focus();
  $trigger.addEventListener('blur', () => focusEvents.push('blur'));
  $trigger.addEventListener('focus', () => focusEvents.push('focus'));

  for (const key of ['ArrowDown', 'ArrowDown', 'Enter']) {
    $trigger.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    await host.updateComplete;
  }

  expect(host.open).toBe(false);

  await twoFrames();
  await twoFrames();

  expect(focusEvents).toEqual([]);
});

test('an ignored pointer click leaves the next keyboard selection focused', async () => {
  const host = await getHost(render(makeSelect()));
  const trigger = getTrigger(host);
  const listbox = host.shadowRoot!.querySelector('rc-listbox')!;
  const disabled = listbox.querySelector<HTMLElement>('[data-value="cherry"]')!;
  const blur = vi.fn();

  trigger.focus();
  host.openPopup();
  await host.updateComplete;
  await userEvent.click(disabled, { force: true });

  trigger.focus();
  trigger.addEventListener('blur', blur);
  await userEvent.keyboard('{End}{Enter}');

  expect(host.value).toBe('banana');
  expect(blur).not.toHaveBeenCalled();
  expect(host.shadowRoot!.activeElement).toBe(trigger);
});

test('dialog mode announces an option cleared by a tap on the focused listbox', async () => {
  const screen = render(html`
    <rc-select popup-mode="dialog">
      <select aria-label="Fruit" multiple>
        <option value="apple" selected>Apple</option>
        <option value="banana">Banana</option>
      </select>
    </rc-select>
  `);
  const host = await getHost(screen);

  host.openPopup();

  await vi.waitFor(() => {
    expect(host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $listbox = host.renderRoot.querySelector<HTMLElement>('#dialog-listbox')!;

  expect((host.renderRoot as ShadowRoot).activeElement).toBe($listbox);

  await userEvent.click($listbox.querySelector<HTMLElement>('[data-value="apple"]')!);

  await vi.waitFor(() =>
    expect(host.renderRoot.querySelector('#dialog [data-rc-live-announcer]')?.textContent).toBe(
      '⁨Apple⁩, not selected',
    ),
  );

  expect(host.selectedValues).toEqual(['apple']);
});

test('dialog mode announces an option Space toggles on the focused listbox', async () => {
  const screen = render(html`
    <rc-select popup-mode="dialog">
      <select aria-label="Fruit" multiple>
        <option value="apple" selected>Apple</option>
        <option value="banana">Banana</option>
      </select>
    </rc-select>
  `);
  const host = await getHost(screen);

  host.openPopup();

  await vi.waitFor(() => {
    expect(host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  const $listbox = host.renderRoot.querySelector<HTMLElement>('#dialog-listbox')!;
  const status = () => host.renderRoot.querySelector('#dialog [data-rc-live-announcer]');

  expect((host.renderRoot as ShadowRoot).activeElement).toBe($listbox);

  // Opening activates the selected Apple; ArrowDown moves to Banana.
  await userEvent.keyboard('{ArrowDown}');

  await vi.waitFor(() => {
    const $active = $listbox.querySelector(`#${$listbox.getAttribute('aria-activedescendant')}`);

    expect($active?.getAttribute('data-value')).toBe('banana');
  });

  await userEvent.keyboard(' ');

  await vi.waitFor(() => expect(status()?.textContent).toBe('⁨Banana⁩, selected'));
});

test('dialog mode stays quiet when arrow keys stage a single choice', async () => {
  const host = await getHost(
    render(html`
      <rc-select popup-mode="dialog">
        <select aria-label="Fruit">
          <option value="apple">Apple</option>
          <option value="banana">Banana</option>
        </select>
      </rc-select>
    `),
  );
  const announce = vi.spyOn(host['_announcer'], 'announce');

  host.openPopup();

  await vi.waitFor(() => {
    expect(host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  await userEvent.keyboard('{ArrowDown}');

  // The active option is spoken with its selected state.
  await vi.waitFor(() =>
    expect(
      host.renderRoot
        .querySelector('#dialog-listbox [data-value="banana"]')
        ?.getAttribute('aria-selected'),
    ).toBe('true'),
  );

  expect(announce).not.toHaveBeenCalled();
});

test.for([false, true])(
  'activating the native label focuses the trigger with multiple=%s',
  async (multiple) => {
    const screen = render(html`
      <label for="label-fruit">Fruit</label>
      <rc-select>
        <select id="label-fruit" ?multiple=${multiple}>
          <option value="apple">Apple</option>
          <option value="banana">Banana</option>
        </select>
      </rc-select>
    `);
    const host = await getHost(screen);

    screen.container.querySelector<HTMLLabelElement>('label')!.click();

    expect((host.renderRoot as ShadowRoot).activeElement).toBe(
      host.renderRoot.querySelector('#trigger'),
    );

    expect(host.open).toBe(false);
  },
);

/** Emulates a touch (coarse, no hover) or mouse (fine, hover) device; restore with `mockRestore()`. */
function stubPointer(coarse: boolean) {
  return stubMediaFeatures(
    coarse ? { pointer: 'coarse', hover: 'none' } : { pointer: 'fine', hover: 'hover' },
  );
}

test('auto resolves to the popover combobox on a fine pointer', async () => {
  const pointer = stubPointer(false);

  try {
    const host = await getHost(render(makeSelect()));

    expect(host.popupMode).toBe('auto');
    expect(getTrigger(host).getAttribute('role')).toBe('combobox');
    expect(getTrigger(host).getAttribute('aria-haspopup')).toBe('listbox');
  } finally {
    pointer.mockRestore();
  }
});

test('auto shows the native select for a single select on a coarse pointer', async () => {
  const pointer = stubPointer(true);

  try {
    const screen = render(makeSelect());
    const host = await getHost(screen);
    const select = screen.container.querySelector('select')!;

    expect(getTrigger(host)).toBeNull();
    expect(select.getBoundingClientRect().height).toBeGreaterThan(0);
    expect(select.disabled).toBe(false);

    host.focus();

    expect(document.activeElement).toBe(select);

    host.openPopup();

    expect(host.open).toBe(false);
  } finally {
    pointer.mockRestore();
  }
});

test('auto uses the dialog for a multiple select on a coarse pointer', async () => {
  const pointer = stubPointer(true);

  try {
    const host = await getHost(render(makeSelect({ multiple: true })));

    expect(getTrigger(host).getAttribute('aria-haspopup')).toBe('dialog');
  } finally {
    pointer.mockRestore();
  }
});

test('native mode leaves the select in charge and mirrors its changes', async () => {
  const screen = render(makeSelect({ popupMode: 'native' }));
  const host = await getHost(screen);
  const select = screen.container.querySelector('select')!;
  const onChange = vi.fn();

  host.addEventListener('rc-select-change', onChange);

  const click = new MouseEvent('click', { bubbles: true, cancelable: true });

  select.dispatchEvent(click);

  expect(click.defaultPrevented).toBe(false);

  select.value = 'banana';
  select.dispatchEvent(new Event('change', { bubbles: true }));
  await host.updateComplete;

  expect(host.value).toBe('banana');
  expect(onChange).toHaveBeenCalledOnce();
  expect(onChange.mock.calls[0][0].detail.value).toBe('banana');
});

test('native mode does not guard a multiple select', async () => {
  const screen = render(makeSelect({ popupMode: 'native', multiple: true }));

  await getHost(screen);

  expect(screen.container.querySelector('select')!.disabled).toBe(false);
});

test('switching to native mode while closed releases the multiple select guard', async () => {
  const screen = render(makeSelect({ popupMode: 'dialog', multiple: true }));
  const host = await getHost(screen);
  const select = screen.container.querySelector('select')!;

  expect(select.disabled).toBe(true);

  host.popupMode = 'native';
  await host.updateComplete;

  expect(getTrigger(host)).toBeNull();
  expect(select.disabled).toBe(false);
});

test('switching from native to popover mode fills the new listbox', async () => {
  const screen = render(makeSelect({ popupMode: 'native' }));
  const host = await getHost(screen);

  host.value = 'banana';
  host.popupMode = 'popover';
  await host.updateComplete;
  host.openPopup();
  await host.updateComplete;

  const listbox = host.renderRoot.querySelector<RCListbox>('#listbox')!;

  expect(listbox.options.map((option) => option.label)).toEqual([
    'Choose...',
    'Apple',
    'Banana',
    'Cherry',
  ]);

  expect(listbox.selectedValues).toEqual(['banana']);
});

test('choosing the selected option again keeps it in popover mode', async () => {
  const screen = render(makeSelect({ popupMode: 'popover' }));
  const host = await getHost(screen);
  const $select = screen.container.querySelector('select')!;
  const changeHandler = vi.fn();
  const nativeChange = vi.fn();

  host.value = 'apple';
  host.addEventListener('rc-select-change', changeHandler);
  $select.addEventListener('change', nativeChange);
  host.openPopup();
  await host.updateComplete;

  host.renderRoot
    .querySelector<HTMLElement>('rc-listbox [data-value="apple"]')!
    .dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));

  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(host.value).toBe('apple');
  expect($select.value).toBe('apple');
  expect(changeHandler).not.toHaveBeenCalled();
  expect(nativeChange).not.toHaveBeenCalled();
});

test('choosing the selected option again keeps it in dialog mode', async () => {
  const screen = render(makeSelect({ popupMode: 'dialog' }));
  const host = await getHost(screen);
  const changeHandler = vi.fn();

  host.value = 'apple';
  host.addEventListener('rc-select-change', changeHandler);
  host.openPopup();

  await vi.waitFor(() => {
    expect(host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  host.renderRoot
    .querySelector<HTMLElement>('#dialog-listbox [data-value="apple"]')!
    .dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));

  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(host.value).toBe('apple');
  expect(changeHandler).not.toHaveBeenCalled();
});

test('choosing the selected empty option again emits no change', async () => {
  const screen = render(makeSelect({ popupMode: 'popover' }));
  const host = await getHost(screen);
  const $select = screen.container.querySelector('select')!;
  const changeHandler = vi.fn();
  const nativeInput = vi.fn();
  const nativeChange = vi.fn();

  host.addEventListener('rc-select-change', changeHandler);
  $select.addEventListener('input', nativeInput);
  $select.addEventListener('change', nativeChange);
  host.openPopup();
  await host.updateComplete;

  host.renderRoot
    .querySelector<HTMLElement>('rc-listbox [data-value=""]')!
    .dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));

  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(host.value).toBe('');
  expect(changeHandler).not.toHaveBeenCalled();
  expect(nativeInput).not.toHaveBeenCalled();
  expect(nativeChange).not.toHaveBeenCalled();
});

test('switching a guarded multiple select to native mode keeps focus on the control', async () => {
  const screen = render(makeSelect({ popupMode: 'dialog', multiple: true }));
  const host = await getHost(screen);
  const select = screen.container.querySelector('select')!;

  expect(select.disabled).toBe(true);

  getTrigger(host).focus();
  host.popupMode = 'native';
  await host.updateComplete;

  expect(select.disabled).toBe(false);
  expect(document.activeElement).toBe(select);
});

test('switching into and out of native mode keeps focus on the control', async () => {
  const screen = render(makeSelect({ popupMode: 'popover' }));
  const host = await getHost(screen);
  const select = screen.container.querySelector('select')!;

  getTrigger(host).focus();
  host.popupMode = 'native';
  await host.updateComplete;

  expect(document.activeElement).toBe(select);

  host.popupMode = 'popover';
  await host.updateComplete;

  expect((host.renderRoot as ShadowRoot).activeElement).toBe(getTrigger(host));
});

test('native mode applies the host disabled state to the select', async () => {
  const screen = render(makeSelect({ popupMode: 'native' }));
  const host = await getHost(screen);
  const select = screen.container.querySelector('select')!;

  host.disabled = true;
  await host.updateComplete;

  expect(select.disabled).toBe(true);

  host.disabled = false;
  await host.updateComplete;

  expect(select.disabled).toBe(false);
});

test('native mode keeps a select disabled by its author', async () => {
  const screen = render(makeSelect({ popupMode: 'native', disabled: true }));
  const host = await getHost(screen);

  expect(host.disabled).toBe(true);
  expect(screen.container.querySelector('select')!.disabled).toBe(true);
});

test('an unlabeled dialog opener with no text falls back to a generic name', async () => {
  const screen = render(html`
    <rc-select popup-mode="dialog">
      <select multiple>
        <option value="apple">Apple</option>
      </select>
    </rc-select>
  `);
  const host = await getHost(screen);

  expect(contentName(getTrigger(host))).toBe('Options');
});

test('an explicit popover warns once in development; auto does not', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  try {
    await getHost(render(makeSelect()));

    expect(warn).not.toHaveBeenCalledWith(
      expect.stringContaining('popup-mode="popover"'),
      expect.anything(),
    );

    const host = await getHost(render(makeSelect({ popupMode: 'popover' })));

    host.placeholder = 'Pick one';
    await host.updateComplete;

    const popoverWarnings = warn.mock.calls.filter(([message]) =>
      String(message).includes('popup-mode="popover"'),
    );

    expect(popoverWarnings).toHaveLength(1);
  } finally {
    warn.mockRestore();
  }
});

test('dialog mode opens from a button beside the chips, named by label and value', async () => {
  const screen = render(makeSelect({ popupMode: 'dialog', multiple: true }));
  const host = await getHost(screen);

  host.display = 'chips';
  host.value = ['apple', 'banana'];
  await host.updateComplete;

  const $trigger = getTrigger(host);
  const $field = host.renderRoot.querySelector<HTMLElement>('[part="trigger"]')!;

  expect($trigger.localName).toBe('button');
  expect($trigger.getAttribute('part')).toBe('trigger-button');
  expect($field.contains($trigger)).toBe(true);
  expect(contentName($trigger)).toBe('Fruit, Apple, +1 more');

  const $chips = $field.querySelectorAll('[part~="chip"]');

  expect($chips).toHaveLength(2);
  expect([...$chips].some(($chip) => $trigger.contains($chip))).toBe(false);

  // A click on the field's own padding opens the dialog too.
  $field.click();

  await vi.waitFor(() => expect(host.open).toBe(true));
});

test('dialog mode without chips makes the trigger button the whole field', async () => {
  const screen = render(makeSelect({ popupMode: 'dialog', multiple: true }));
  const host = await getHost(screen);

  host.display = 'compact';
  host.value = ['apple'];
  await host.updateComplete;

  const $trigger = getTrigger(host);

  expect($trigger.localName).toBe('button');
  expect($trigger.getAttribute('part')).toBe('trigger');
  expect(host.renderRoot.querySelector('[part="trigger-button"]')).toBeNull();
  expect(contentName($trigger)).toBe('Fruit, Apple');

  // Chips appearing move the trigger beside them; focus follows to the new button.
  $trigger.focus();
  host.display = 'chips';
  host.value = ['apple'];
  await host.updateComplete;

  expect(getTrigger(host).getAttribute('part')).toBe('trigger-button');
  expect((host.renderRoot as ShadowRoot).activeElement).toBe(getTrigger(host));
});

test('dialog mode: removing the focused last field chip keeps focus in the control', async () => {
  const screen = render(makeSelect({ popupMode: 'dialog', multiple: true }));
  const host = await getHost(screen);

  host.display = 'chips';
  host.value = ['apple', 'banana'];
  await host.updateComplete;

  const field = host.renderRoot.querySelector<HTMLElement>('#field')!;
  const chipButtons = () => [...field.querySelectorAll<HTMLButtonElement>('button[part~="chip"]')];

  chipButtons()[1].focus();
  chipButtons()[1].click();

  await vi.waitFor(() => {
    expect((host.renderRoot as ShadowRoot).activeElement).toBe(chipButtons()[0]);
  });

  expect(host.selectedValues).toEqual(['apple']);
  expect(host.open).toBe(false);
});

/**
 * A button's name from its content: its text outside `hidden` and `aria-hidden` subtrees.
 * Dialog openers carry no `aria-label` or `aria-labelledby`, which would replace it.
 */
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

function makeFruitSelect(popupMode: RCSelectPopupMode, multiple = false) {
  return html`
    <rc-select popup-mode=${popupMode}>
      <select aria-label="Fruit" ?multiple=${multiple}>
        <option value="apple" selected>Apple</option>
        <option value="banana">Banana</option>
        <option value="cherry" disabled>Cherry</option>
      </select>
    </rc-select>
  `;
}

test.each(['popover', 'dialog'] as const)(
  '%s field switches text and background together on a theme change',
  async (mode) => {
    const host = await getHost(render(makeFruitSelect(mode)));
    const field = host.renderRoot.querySelector('[part="trigger"]')!;
    const label = host.renderRoot.querySelector('[part="value-display"]')!;

    expectFieldColorsToSwitchTogether(host, field, label);
  },
);

test.for([false, true])(
  'auto treats a fine pointer that cannot hover as touch with multiple=%s',
  async (multiple) => {
    // Firefox for Android reports a touchscreen that also lists a stylus as a fine pointer.
    const media = stubMediaFeatures({ pointer: 'fine', hover: 'none' });

    try {
      const screen = render(makeFruitSelect('auto', multiple));
      const host = await getHost(screen);

      if (multiple) {
        expect(getTrigger(host).getAttribute('aria-haspopup')).toBe('dialog');
      } else {
        expect(getTrigger(host)).toBeNull();

        expect(
          screen.container.querySelector('select')!.getBoundingClientRect().height,
        ).toBeGreaterThan(0);
      }
    } finally {
      media.mockRestore();
    }
  },
);

test('auto keeps the popover for a fine pointer that can hover', async () => {
  const media = stubMediaFeatures({ pointer: 'fine', hover: 'hover' });

  try {
    const host = await getHost(render(makeFruitSelect('auto')));

    expect(getTrigger(host).getAttribute('role')).toBe('combobox');
  } finally {
    media.mockRestore();
  }
});

test.for(['click', 'Enter', 'ArrowDown'] as const)(
  'opening the popover by %s activates the selected option, so ArrowDown moves past it',
  async (opener) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const host = await getHost(render(makeFruitSelect('popover')));
      const $trigger = getTrigger(host);
      const active = () =>
        host.renderRoot
          .querySelector(`#${$trigger.getAttribute('aria-activedescendant')}`)
          ?.getAttribute('data-value');

      $trigger.focus();

      if (opener === 'click') {
        $trigger.click();
      } else {
        await userEvent.keyboard(`{${opener}}`);
      }

      await host.updateComplete;

      expect(host.open).toBe(true);
      expect(active()).toBe('apple');

      await userEvent.keyboard('{ArrowDown}');

      expect(active()).toBe('banana');
    } finally {
      warn.mockRestore();
    }
  },
);

test('Enter in a single dialog list commits the staged option', async () => {
  const host = await getHost(render(makeFruitSelect('dialog')));
  const changeSpy = vi.fn();

  host.addEventListener('rc-select-change', changeSpy);
  host.openPopup();

  await vi.waitFor(() => {
    expect(host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  await userEvent.keyboard('{ArrowDown}');
  await userEvent.keyboard('{Enter}');
  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(host.selectedValues).toEqual(['banana']);
  expect(changeSpy).toHaveBeenCalledOnce();
});

test('a click followed by Alt+Enter leaves the dialog ready for selection', async () => {
  const host = await getHost(render(makeFruitSelect('dialog')));
  const trigger = getTrigger(host);
  const native = host.querySelector('select')!;
  const change = vi.fn();

  host.addEventListener('rc-select-change', change);
  trigger.click();
  await vi.waitFor(() => expect(host.shadowRoot!.activeElement?.id).toBe('dialog-listbox'));

  const listbox = host.shadowRoot!.activeElement!;

  // TalkBack can deliver both a click and a non-repeating Alt+Enter
  // keydown to the newly focused listbox for one activation.
  await userEvent.keyboard('{Alt>}{Enter}{/Alt}');
  await host.updateComplete;
  expect(host.open).toBe(true);
  expect(host.shadowRoot!.activeElement).toBe(listbox);

  await userEvent.keyboard('{ArrowDown}');
  await host.updateComplete;

  for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      [modifier]: true,
      bubbles: true,
      composed: true,
      cancelable: true,
    });

    listbox.dispatchEvent(event);
    await host.updateComplete;
    expect(event.defaultPrevented).toBe(false);
    expect(host.open).toBe(true);
    expect(host.shadowRoot!.activeElement).toBe(listbox);
    expect(native.value).toBe('apple');
    expect(change).not.toHaveBeenCalled();
  }

  await userEvent.keyboard('{Enter}');
  await host.updateComplete;
  expect(host.open).toBe(false);
  expect(host.shadowRoot!.activeElement).toBe(trigger);
  expect(native.value).toBe('banana');
  expect(change).toHaveBeenCalledOnce();
});

test('holding Enter cannot commit a newly opened dialog or reopen a committed selection', async () => {
  const host = await getHost(render(makeFruitSelect('dialog')));
  const trigger = getTrigger(host);
  const change = vi.fn();

  const repeat = () => {
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      repeat: true,
      bubbles: true,
      composed: true,
      cancelable: true,
    });

    host.shadowRoot!.activeElement!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  };

  host.addEventListener('rc-select-change', change);
  trigger.focus();
  await userEvent.keyboard('{Enter}');
  await vi.waitFor(() => expect(host.shadowRoot!.activeElement?.id).toBe('dialog-listbox'));
  repeat();
  await host.updateComplete;
  expect(host.open).toBe(true);
  expect(change).not.toHaveBeenCalled();

  await userEvent.keyboard('{ArrowDown}{Enter}');
  await host.updateComplete;
  expect(host.shadowRoot!.activeElement).toBe(trigger);
  repeat();
  await host.updateComplete;
  expect(host.open).toBe(false);
  expect(host.shadowRoot!.activeElement).toBe(trigger);
  expect(host.selectedValues).toEqual(['banana']);
  expect(host.querySelector('select')!.value).toBe('banana');
  expect(change).toHaveBeenCalledOnce();

  await userEvent.keyboard('{Enter}');
  await host.updateComplete;
  expect(host.open).toBe(true);
});

test('Enter in a multiple dialog list keeps the dialog open', async () => {
  const host = await getHost(render(makeFruitSelect('dialog', true)));

  host.openPopup();

  await vi.waitFor(() => {
    expect(host.renderRoot.querySelector<HTMLDialogElement>('#dialog')?.open).toBe(true);
  });

  await userEvent.keyboard('{ArrowDown}');
  await userEvent.keyboard('{Enter}');
  await host.updateComplete;

  expect(host.open).toBe(true);
  expect(host.selectedValues).toEqual(['apple']);
});

describe('a failed submit with a required single select', () => {
  for (const popupMode of ['popover', 'dialog'] as const) {
    test(`focuses the ${popupMode} trigger and leaves the select out of the tab order`, async () => {
      const screen = render(html`
        <form @submit=${(event: Event) => event.preventDefault()}>
          <rc-select popup-mode=${popupMode}>
            <select aria-label="Fruit" required>
              <option value="">Pick one</option>
              <option value="apple">Apple</option>
            </select>
          </rc-select>
          <button type="submit">Send</button>
        </form>
      `);
      const host = screen.container.querySelector('rc-select')!;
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
        <rc-select>
          <select
            aria-label="Fruit"
            required
            tabindex="0"
            @invalid=${(event: Event) => event.preventDefault()}
          >
            <option value="">Pick one</option>
          </select>
        </rc-select>
        <button type="submit">Send</button>
      </form>
    `);
    const host = screen.container.querySelector('rc-select')!;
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
      <rc-select
        ><select aria-label="Fruit" required>
          <option value="">Pick one</option>
        </select></rc-select
      >
      <!-- Firefox opens its message below the field, where it would cover the button. -->
      <button type="submit" style="margin-block-start: 200px"><span>Send</span></button>
    </form>
  `);
  const host = screen.container.querySelector('rc-select')!;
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
    <rc-select popup-mode="dialog">
      <select aria-label="Fruit" required>
        <option value="">Pick one</option>
      </select>
    </rc-select>
  `);
  const $host = screen.container.querySelector('rc-select')!;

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
