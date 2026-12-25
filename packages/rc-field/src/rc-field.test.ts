import { html } from 'lit';
import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-lit';

import { expectNoA11yViolations } from '../../../test-helpers/a11y.js';
import './define.js';
import type { RCField } from './rc-field.js';

function tick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve));
}

async function fieldFixture(template: ReturnType<typeof html>): Promise<RCField> {
  const screen = render(template);
  const $field = (await screen.getByTestId('field').element()) as RCField;

  await tick();
  await $field.updateComplete;

  return $field;
}

test('shared semantic tokens flow into the field and component tokens remain the final override', async () => {
  const $field = await fieldFixture(html`
    <div
      style="
        --rc-control-block-size: 64px;
        --rc-control-padding-block: 8px;
        --rc-control-padding-inline: 12px;
        --rc-control-radius: 14px;
        --rc-border: 3px solid rgb(1 2 3);
        --rc-field: rgb(10 20 30);
        --rc-field-text: rgb(240 241 242);
        --rc-font-size: 18px;
      "
    >
      <rc-field data-testid="field"><input aria-label="Name" /></rc-field>
    </div>
  `);
  const $surface = $field.shadowRoot!.querySelector<HTMLElement>('#field')!;
  let styles = getComputedStyle($surface);

  expect(styles.minBlockSize).toBe('64px');
  expect(styles.paddingBlockStart).toBe('8px');
  expect(styles.paddingInlineStart).toBe('12px');
  expect(styles.borderTopWidth).toBe('3px');
  expect(styles.borderRadius).toBe('14px');
  expect(styles.backgroundColor).toBe('rgb(10, 20, 30)');
  expect(styles.color).toBe('rgb(240, 241, 242)');
  expect(styles.fontSize).toBe('18px');

  $field.style.setProperty('--rc-field-radius', '6px');
  $field.style.setProperty('--rc-field-background', 'rgb(30 40 50)');
  styles = getComputedStyle($surface);

  expect(styles.borderRadius).toBe('6px');
  expect(styles.backgroundColor).toBe('rgb(30, 40, 50)');
});

test('keeps a focus outline for engines without :state()', async () => {
  // A browser can't be made to drop :state() here, so check the fallback rule
  // that @supports applies there.
  const { fieldStyles } = await import('./rc-field.styles.js');
  const sheet = new CSSStyleSheet();

  sheet.replaceSync(fieldStyles.cssText);

  const fallbacks = [...sheet.cssRules].filter(
    (rule): rule is CSSSupportsRule =>
      rule instanceof CSSSupportsRule && rule.conditionText === 'not selector(:state(x))',
  );
  const selectors = fallbacks.flatMap((rule) =>
    [...rule.cssRules].flatMap((inner) =>
      inner instanceof CSSStyleRule
        ? [inner.selectorText]
        : [...(inner as CSSGroupingRule).cssRules].map((r) => (r as CSSStyleRule).selectorText),
    ),
  );

  expect(selectors).toEqual([
    ':host(:focus-within) :where(#field)',
    ':host(:focus-within) :where(#field)',
  ]);
});

test('keeps the native control connected with author form attributes intact', async () => {
  const $field = await fieldFixture(html`
    <form>
      <rc-field data-testid="field">
        <label slot="label">Recipe name</label>
        <input name="name" value="Pasta" autocomplete="name" required />
      </rc-field>
    </form>
  `);
  const $input = $field.querySelector<HTMLInputElement>('input')!;

  expect($field.control).toBe($input);
  expect($input.isConnected).toBe(true);
  expect($input.name).toBe('name');
  expect($input.value).toBe('Pasta');
  expect($input.getAttribute('autocomplete')).toBe('name');
  expect($input.required).toBe(true);
  expect(new FormData($input.form!).get('name')).toBe('Pasta');
});

test('removes nested native select chrome so the field surface owns it', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Difficulty</label>
      <select>
        <option>Easy</option>
      </select>
    </rc-field>
  `);
  const $select = $field.querySelector('select')!;
  const styles = getComputedStyle($select);

  expect(styles.borderTopWidth).toBe('0px');
  expect(styles.backgroundColor).toBe('rgba(0, 0, 0, 0)');
  expect(styles.boxShadow).toBe('none');
});

/** Replaces `showPicker()` on one select, including where the browser lacks it. */
function stubShowPicker($select: HTMLSelectElement) {
  const showPicker = vi.fn();

  Object.defineProperty($select, 'showPicker', { configurable: true, value: showPicker });

  return showPicker;
}

test('a tap on the field surface opens a native select picker', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Difficulty</label>
      <select>
        <option>Easy</option>
        <option>Hard</option>
      </select>
    </rc-field>
  `);
  const $select = $field.querySelector('select')!;
  const showPicker = stubShowPicker($select);

  $field.shadowRoot!.querySelector<HTMLElement>('#field')!.click();

  expect(document.activeElement).toBe($select);
  expect(showPicker).toHaveBeenCalledOnce();
});

test('a tap on the field surface leaves a select hidden by its provider closed', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Difficulty</label>
      <div data-rc-field-control tabindex="0">
        <select hidden>
          <option>Easy</option>
        </select>
      </div>
    </rc-field>
  `);
  const $select = $field.querySelector('select')!;
  const showPicker = stubShowPicker($select);

  $field.shadowRoot!.querySelector<HTMLElement>('#field')!.click();

  expect(document.activeElement).toBe($field.querySelector('[data-rc-field-control]'));
  expect(showPicker).not.toHaveBeenCalled();
});

test('a tap on the field surface only focuses a select without picker support', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Difficulty</label>
      <select>
        <option>Easy</option>
      </select>
    </rc-field>
  `);
  const $select = $field.querySelector('select')!;

  Object.defineProperty($select, 'showPicker', { configurable: true, value: undefined });
  Object.defineProperty($select, 'checkVisibility', { configurable: true, value: undefined });

  expect(() => $field.shadowRoot!.querySelector<HTMLElement>('#field')!.click()).not.toThrow();
  expect(document.activeElement).toBe($select);
});

test('supports an enhancing control provider without replacing the native control', async () => {
  const $field = await fieldFixture(html`
    <form>
      <rc-field data-testid="field">
        <label slot="label" for="notes">Notes</label>
        <div data-rc-field-control tabindex="0">
          <textarea id="notes" name="notes">Remember the salt.</textarea>
        </div>
      </rc-field>
    </form>
  `);
  const $provider = $field.querySelector<HTMLElement>('[data-rc-field-control]')!;
  const $textarea = $provider.querySelector('textarea')!;

  expect($field.control).toBe($textarea);
  expect(new FormData($textarea.form!).get('notes')).toBe('Remember the salt.');
  expect($field.matches(':state(multiline)')).toBe(true);
  expect($field.matches(':has(> [data-rc-field-control])')).toBe(true);

  $field.focus();

  expect(document.activeElement).toBe($provider);
  expect($field.matches(':state(focused)')).toBe(true);
});

test("prefers a control provider's own disabled over the raw control it wraps", async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label" for="notes">Notes</label>
      <div data-rc-field-control tabindex="0">
        <textarea id="notes" disabled></textarea>
      </div>
    </rc-field>
  `);
  const $provider = $field.querySelector<HTMLElement & { disabled?: boolean }>(
    '[data-rc-field-control]',
  )!;

  // A provider disabling its own native control for an internal reason unrelated to
  // the field's real enabled/disabled intent (rc-select's picker guard is exactly this)
  // must not leak into rc-field's own disabled state when the provider itself
  // reports it is not disabled.
  $provider.disabled = false;
  $field.sync();
  await $field.updateComplete;

  expect($field.matches(':state(disabled)')).toBe(false);

  $provider.disabled = true;
  $field.sync();
  await $field.updateComplete;

  expect($field.matches(':state(disabled)')).toBe(true);
});

test('wires a sibling slotted native label without replacing author ids', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Email</label>
      <input type="email" name="email" />
    </rc-field>
  `);
  const $label = $field.querySelector<HTMLLabelElement>('label')!;
  const $input = $field.querySelector<HTMLInputElement>('input')!;

  expect($input.id).not.toBe('');
  expect($label.htmlFor).toBe($input.id);
  expect($label.control).toBe($input);

  const generatedId = $input.id;

  $field.sync();
  await $field.updateComplete;

  expect($input.id).toBe(generatedId);
  expect($label.htmlFor).toBe(generatedId);
});

test('preserves an explicit label association', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label" for="servings">Servings</label>
      <input id="servings" type="number" />
    </rc-field>
  `);
  const $label = $field.querySelector<HTMLLabelElement>('label')!;
  const $input = $field.querySelector<HTMLInputElement>('input')!;

  expect($label.htmlFor).toBe('servings');
  expect($input.id).toBe('servings');
  expect($label.control).toBe($input);
});

test('supports an ancestor native label', async () => {
  const screen = render(html`
    <label data-testid="label">
      Notes
      <rc-field data-testid="field"><textarea></textarea></rc-field>
    </label>
  `);
  const $label = (await screen.getByTestId('label').element()) as HTMLLabelElement;
  const $field = (await screen.getByTestId('field').element()) as RCField;

  await tick();

  expect($label.control).toBe($field.control);
  expect($field.matches(':state(multiline)')).toBe(true);
});

test('merges and restores hint and error descriptions', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Title</label>
      <input required aria-describedby="author-note" />
      <small slot="hint">Use a descriptive title.</small>
      <small slot="error">A title is required.</small>
    </rc-field>
  `);
  const $input = $field.querySelector<HTMLInputElement>('input')!;
  const $hint = $field.querySelector<HTMLElement>('[slot="hint"]')!;
  const $error = $field.querySelector<HTMLElement>('[slot="error"]')!;

  expect($input.getAttribute('aria-describedby')?.split(/\s+/)).toEqual(['author-note', $hint.id]);

  expect($input.checkValidity()).toBe(false);
  await $field.updateComplete;

  expect($field.matches(':state(invalid)')).toBe(true);
  expect($input.getAttribute('aria-describedby')?.split(/\s+/)).toEqual(['author-note', $error.id]);

  $error.remove();
  await tick();

  expect($input.getAttribute('aria-describedby')).toBe('author-note');
});

test('keeps required fields visually quiet until validation is attempted', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Name</label>
      <input required />
      <small slot="error">Enter a name.</small>
    </rc-field>
  `);
  const $input = $field.querySelector<HTMLInputElement>('input')!;

  expect($input.validity.valid).toBe(false);
  expect($field.matches(':state(invalid)')).toBe(false);

  $input.dispatchEvent(new Event('invalid'));
  await $field.updateComplete;

  expect($field.matches(':state(invalid)')).toBe(true);
  expect($input.getAttribute('aria-invalid')).toBe('true');

  $input.value = 'Soup';
  $input.dispatchEvent(new Event('input', { bubbles: true }));
  await $field.updateComplete;

  expect($field.matches(':state(invalid)')).toBe(false);
  expect($input.hasAttribute('aria-invalid')).toBe(false);
});

test('reflects native state and supports explicit invalid state', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <input aria-label="Quantity" disabled readonly required />
    </rc-field>
  `);

  expect($field.matches(':state(disabled)')).toBe(true);
  expect($field.matches(':state(readonly)')).toBe(true);

  $field.invalid = true;
  await $field.updateComplete;

  expect($field.matches(':state(invalid)')).toBe(true);
  expect($field.control?.getAttribute('aria-invalid')).toBe('true');

  $field.invalid = false;
  await $field.updateComplete;

  expect($field.control?.hasAttribute('aria-invalid')).toBe(false);
});

test('updates populated and counter state from native input and sync()', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field" counter>
      <label slot="label">Summary</label>
      <input maxlength="10" />
    </rc-field>
  `);
  const $input = $field.querySelector<HTMLInputElement>('input')!;
  const $counter = $field.shadowRoot!.querySelector<HTMLElement>('[part="counter"]')!;

  expect($counter.textContent).toBe('0 / 10');

  $input.value = 'Stock';
  $input.dispatchEvent(new Event('input', { bubbles: true }));
  await $field.updateComplete;

  expect($field.matches(':state(populated)')).toBe(true);
  expect($counter.textContent).toBe('5 / 10');

  $input.value = 'Broth';
  $field.sync();
  await $field.updateComplete;

  expect($counter.textContent).toBe('5 / 10');
});

test('an empty leading/trailing/prefix/suffix slot takes up no width', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Name</label>
      <input />
    </rc-field>
  `);

  for (const part of ['leading', 'trailing', 'prefix', 'suffix']) {
    const $slot = $field.shadowRoot!.querySelector<HTMLElement>(`[part="${part}"]`)!;

    expect($slot.className).toContain('empty-slot');
    expect(getComputedStyle($slot).display).toBe('none');
    expect($slot.getBoundingClientRect().width).toBe(0);
  }
});

test('single select populated state follows visible option text rather than its submitted value', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Unit</label>
      <select>
        <option value="">Choose a unit</option>
        <option value="oz">oz</option>
        <option value="mL">mL</option>
      </select>
    </rc-field>
  `);
  const $select = $field.querySelector<HTMLSelectElement>('select')!;

  expect($field.control).toBe($select);
  expect($select.value).toBe('');
  expect($field.matches(':state(populated)')).toBe(true);
  expect($field.matches(':state(multiline)')).toBe(false);

  $select.value = 'oz';
  $select.dispatchEvent(new Event('change', { bubbles: true }));
  await $field.updateComplete;

  expect($field.matches(':state(populated)')).toBe(true);
});

test('single select with a blank sentinel option remains unpopulated', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Unit</label>
      <select>
        <option value=""></option>
        <option value="oz">oz</option>
      </select>
    </rc-field>
  `);

  expect($field.querySelector('select')?.value).toBe('');
  expect($field.matches(':state(populated)')).toBe(false);
});

test('reflects populated state for a multiple select from selectedOptions, not value', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Categories</label>
      <select multiple>
        <option value="">Choose categories</option>
        <option value="braiser">Braiser</option>
        <option value="chicken">Chicken</option>
      </select>
    </rc-field>
  `);
  const $select = $field.querySelector<HTMLSelectElement>('select')!;

  expect($field.matches(':state(populated)')).toBe(false);

  // A multiple select's own .value is the first *selected* option's value in
  // tree order, not "the first option overall" — so selecting a blank
  // placeholder alongside a real choice leaves .value === '' (the blank
  // option comes first) even though the field genuinely has a selection.
  // Populated state must come from selectedOptions instead.
  $select.options[0]!.selected = true;
  $select.options[2]!.selected = true;
  $select.dispatchEvent(new Event('change', { bubbles: true }));
  await $field.updateComplete;

  expect($select.value).toBe('');
  expect($field.matches(':state(populated)')).toBe(true);
});

test('supports a select-owning control provider', async () => {
  const $field = await fieldFixture(html`
    <form>
      <rc-field data-testid="field">
        <label slot="label" for="unit">Unit</label>
        <div data-rc-field-control tabindex="0">
          <select id="unit" name="unit">
            <option value="">Choose a unit</option>
            <option value="oz">oz</option>
          </select>
        </div>
      </rc-field>
    </form>
  `);
  const $provider = $field.querySelector<HTMLElement>('[data-rc-field-control]')!;
  const $select = $provider.querySelector('select')!;

  expect($field.control).toBe($select);
  expect($field.matches(':has(> [data-rc-field-control])')).toBe(true);
  expect($field.matches(':state(multiline)')).toBe(false);
  expect(new FormData($select.form!).get('unit')).toBe('');

  $field.focus();

  expect(document.activeElement).toBe($provider);
  expect($field.matches(':state(focused)')).toBe(true);
});

test('delegates focus and does not steal trailing action clicks', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Password</label>
      <input type="password" />
      <button slot="trailing" type="button">Show</button>
    </rc-field>
  `);
  const $input = $field.querySelector<HTMLInputElement>('input')!;
  const $button = $field.querySelector<HTMLButtonElement>('button')!;
  const clicked = vi.fn();

  $button.addEventListener('click', clicked);
  $field.focus();

  expect(document.activeElement).toBe($input);

  $button.click();

  expect(clicked).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe($input);
});

test('tracks a replaced direct native control', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <label slot="label">Value</label>
      <input value="one" />
    </rc-field>
  `);
  const $previous = $field.control!;
  const $textarea = document.createElement('textarea');

  $textarea.value = 'two';
  $previous.replaceWith($textarea);
  await tick();

  expect($field.control).toBe($textarea);
  expect($previous.isConnected).toBe(false);
  expect($field.matches(':state(multiline)')).toBe(true);
  expect($field.matches(':state(populated)')).toBe(true);
});

test('resynchronizes after native form reset', async () => {
  const $field = await fieldFixture(html`
    <form>
      <rc-field data-testid="field" counter>
        <label slot="label">Name</label>
        <input name="name" value="Initial" />
      </rc-field>
    </form>
  `);
  const $input = $field.querySelector<HTMLInputElement>('input')!;

  $input.value = 'Changed';
  $input.dispatchEvent(new Event('input', { bubbles: true }));
  $input.setCustomValidity('Not available');
  $input.dispatchEvent(new Event('invalid'));
  await $field.updateComplete;

  $input.setCustomValidity('');
  $input.form!.reset();
  await tick();

  expect($input.value).toBe('Initial');
  expect($field.shadowRoot?.querySelector('[part="counter"]')?.textContent).toBe('7');
});

test('preserves author-provided aria-invalid state', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field" invalid>
      <input aria-label="Quantity" aria-invalid="grammar" />
    </rc-field>
  `);

  expect($field.control?.getAttribute('aria-invalid')).toBe('grammar');

  $field.invalid = false;
  await $field.updateComplete;

  expect($field.control?.getAttribute('aria-invalid')).toBe('grammar');
});

test('has no automated accessibility violations', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field" counter>
      <label slot="label">Recipe title</label>
      <input maxlength="80" required />
      <small slot="hint">Use the title shown on the recipe.</small>
    </rc-field>
  `);

  await expectNoA11yViolations($field);
});

function groupFixture(attributes = '') {
  return fieldFixture(html`
    <form>
      <rc-field data-testid="field">
        <fieldset ?disabled=${attributes.includes('disabled')}>
          <legend>Serving size</legend>
          <input
            type="number"
            name="amount"
            aria-label="Amount"
            min="1"
            ?required=${attributes.includes('required')}
          />
          <select name="unit" aria-label="Unit">
            <option value="g">g</option>
            <option value="cup">cups</option>
          </select>
        </fieldset>
        <small slot="hint">Optional</small>
        <span slot="error">Enter an amount</span>
      </rc-field>
    </form>
  `);
}

test('groups fieldset controls into one field named by its legend', async () => {
  const $field = await groupFixture();
  const $group = $field.querySelector('fieldset')!;
  const $amount = $field.querySelector<HTMLInputElement>('input')!;
  const $unit = $field.querySelector<HTMLSelectElement>('select')!;

  expect($field.matches(':has(> fieldset)')).toBe(true);
  expect($field.group).toBe($group);
  expect($field.control).toBe($amount);
  expect($field.controls).toEqual([$amount, $unit]);
  expect($group).toHaveAccessibleName('Serving size');
  expect($amount).toHaveAccessibleName('Amount');
  expect($unit).toHaveAccessibleName('Unit');
  expect($group).toHaveAccessibleDescription('Optional');
  expect($amount).not.toHaveAttribute('aria-describedby');
});

test('the primary control is the first text-like input, wherever it sits in the group', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field">
      <fieldset>
        <legend>Price</legend>
        <select aria-label="Currency">
          <option>USD</option>
        </select>
        <input type="text" aria-label="Amount" />
      </fieldset>
    </rc-field>
  `);
  const $amount = $field.querySelector('input')!;

  expect($field.control).toBe($amount);

  $field.focus();
  expect(document.activeElement).toBe($amount);
});

test('a group stays focused while focus moves between its controls', async () => {
  const $field = await groupFixture();
  const $amount = $field.querySelector('input')!;
  const $unit = $field.querySelector('select')!;
  const samples: boolean[] = [];
  // Custom states fire no mutation records, so sample after each focus event.
  const sample = (): void => queueMicrotask(() => samples.push($field.matches(':state(focused)')));

  $amount.focus();
  await vi.waitFor(() => expect($field.matches(':state(focused)')).toBe(true));
  $field.addEventListener('focusout', sample);
  $field.addEventListener('focusin', sample);

  $unit.focus();
  await tick();
  expect($field.matches(':state(focused)')).toBe(true);
  expect(samples).toEqual([true, true]);

  $field.removeEventListener('focusout', sample);
  $field.removeEventListener('focusin', sample);
  $unit.blur();
  await vi.waitFor(() => expect($field.matches(':state(focused)')).toBe(false));
});

test('populated state follows the primary control, not the always-filled addon', async () => {
  const $field = await groupFixture();
  const $amount = $field.querySelector('input')!;

  expect($field.matches(':state(populated)')).toBe(false);

  $amount.value = '2';
  $amount.dispatchEvent(new Event('input', { bubbles: true }));
  await vi.waitFor(() => expect($field.matches(':state(populated)')).toBe(true));
});

test('a disabled fieldset disables the field', async () => {
  const $field = await groupFixture('disabled');

  expect($field.matches(':state(disabled)')).toBe(true);
});

test('validation marks the failing grouped control and describes the group with the error', async () => {
  const $field = await groupFixture('required');
  const $group = $field.querySelector('fieldset')!;
  const $amount = $field.querySelector('input')!;
  const $unit = $field.querySelector('select')!;

  expect($field.matches(':state(invalid)')).toBe(false);

  $field.closest('form')!.checkValidity();
  await vi.waitFor(() => expect($field.matches(':state(invalid)')).toBe(true));

  expect($amount).toHaveAttribute('aria-invalid', 'true');
  expect($unit).not.toHaveAttribute('aria-invalid');
  expect($group).toHaveAccessibleDescription('Enter an amount');

  $amount.value = '3';
  $amount.dispatchEvent(new Event('input', { bubbles: true }));
  await vi.waitFor(() => expect($field.matches(':state(invalid)')).toBe(false));

  expect($amount).not.toHaveAttribute('aria-invalid');
  expect($group).toHaveAccessibleDescription('Optional');
});

test('lays out the legend above the controls and grows the text input', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field" style="inline-size: 20rem;">
      <fieldset>
        <legend>Serving size</legend>
        <input type="number" aria-label="Amount" />
        <select aria-label="Unit">
          <option>cups</option>
        </select>
      </fieldset>
    </rc-field>
  `);
  const legend = $field.querySelector('legend')!.getBoundingClientRect();
  const amount = $field.querySelector('input')!.getBoundingClientRect();
  const unit = $field.querySelector('select')!.getBoundingClientRect();

  expect(legend.bottom).toBeLessThanOrEqual(amount.top + 0.5);
  expect(amount.right).toBeLessThanOrEqual(unit.left + 0.5);
  expect(amount.width).toBeGreaterThan(unit.width);
  expect(getComputedStyle($field.querySelector('fieldset')!).borderTopWidth).toBe('0px');
});

test('warns when a grouped control has no accessible name', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  await fieldFixture(html`
    <rc-field data-testid="field">
      <fieldset>
        <legend>Serving size</legend>
        <input type="number" aria-label="Amount" />
        <select>
          <option>cups</option>
        </select>
      </fieldset>
    </rc-field>
  `);

  expect(warn).toHaveBeenCalledWith(
    expect.stringContaining('Each grouped control needs its own accessible name'),
    expect.any(HTMLSelectElement),
  );

  warn.mockRestore();
});

test('a grouped field has no automated accessibility violations', async () => {
  const $field = await groupFixture('required');

  await expectNoA11yViolations($field.closest('form')!);
});

test('a focused text input refuses vertical panning so long press can select its text', async () => {
  const $field = await fieldFixture(html`
    <rc-field data-testid="field"><input aria-label="Name" value="Black bean tacos" /></rc-field>
  `);
  const $input = $field.querySelector('input')!;

  expect(getComputedStyle($input).touchAction).toBe('auto');

  $input.focus();

  expect(getComputedStyle($input).touchAction).toBe('pan-x pinch-zoom');
});

test('focused textareas and checkboxes keep their default panning', async () => {
  const $textField = await fieldFixture(html`
    <rc-field data-testid="field"><textarea aria-label="Notes">Brown the beef</textarea></rc-field>
  `);
  const $textarea = $textField.querySelector('textarea')!;

  $textarea.focus();

  expect(getComputedStyle($textarea).touchAction).toBe('auto');

  document.body.replaceChildren();

  const $checkField = await fieldFixture(html`
    <rc-field data-testid="field"><input type="checkbox" aria-label="Done" /></rc-field>
  `);
  const $checkbox = $checkField.querySelector('input')!;

  $checkbox.focus();

  expect(getComputedStyle($checkbox).touchAction).toBe('auto');
});
