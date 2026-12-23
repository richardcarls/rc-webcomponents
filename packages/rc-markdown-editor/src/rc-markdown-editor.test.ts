import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { html } from 'lit';
import { render } from 'vitest-browser-lit';

import './define.js';
import type { RCMarkdownEditor } from './rc-markdown-editor.js';

test.each(['ltr', 'rtl'] as const)(
  'positions the link popover at a selection under CSS zoom in %s',
  async (direction) => {
    const screen = render(html`
      <rc-markdown-editor
        data-testid="host"
        dir=${direction}
        style="display: block; inline-size: 400px; zoom: 0.8;"
      ></rc-markdown-editor>
    `);
    const host = screen.getByTestId('host').element() as RCMarkdownEditor;

    await host.updateComplete;

    const richView = host.shadowRoot!.querySelector<HTMLElement>('#rich-view')!;
    const selectionText = document.createElement('span');

    selectionText.textContent = 'Selected words';
    richView.append(selectionText);

    const range = document.createRange();

    range.selectNodeContents(selectionText);

    const popover = document.createElement('div');

    popover.className = 'link-popover';
    popover.style.cssText = 'position: absolute; width: 100px; height: 20px;';
    host.shadowRoot!.append(popover);

    const geometry = host as unknown as {
      _$savedRange: Range;
      _positionLinkPopover(): void;
    };

    geometry._$savedRange = range;
    geometry._positionLinkPopover();

    const selectionRect = range.getBoundingClientRect();
    const popoverRect = popover.getBoundingClientRect();

    expect(popoverRect.top).toBeCloseTo(selectionRect.bottom + 4 * 0.8, 0);

    if (direction === 'rtl') {
      expect(popoverRect.right).toBeCloseTo(selectionRect.right, 0);
    } else {
      expect(popoverRect.left).toBeCloseTo(selectionRect.left, 0);
    }
  },
);

describe('RCMarkdownEditor value ownership', () => {
  test('value attribute seeds the initial value declaratively', async () => {
    const screen = render(html`
      <rc-markdown-editor value="## Attribute Seeded" data-testid="host"></rc-markdown-editor>
    `);
    const host = screen.getByTestId('host').element() as RCMarkdownEditor;

    await host.updateComplete;

    expect(host.value).toBe('## Attribute Seeded');
  });

  test('ignores initialization changes from the hidden source editor', async () => {
    const initialValue = '## Storage\nKeep chilled.';
    const screen = render(html`
      <rc-markdown-editor .value=${initialValue} data-testid="host">
        <label for="notes">Recipe Notes</label>
        <textarea id="notes" name="notes"></textarea>
      </rc-markdown-editor>
    `);
    const host = screen.getByTestId('host').element() as RCMarkdownEditor;

    await host.updateComplete;

    const source = host.shadowRoot!.querySelector<HTMLElement & { value: string }>(
      '#source-editor',
    )!;

    expect(host.sourceMode).toBe(false);
    expect(host.value).toBe(initialValue);

    source.value = '';

    source.dispatchEvent(
      new CustomEvent('rc-change', {
        bubbles: true,
        composed: true,
        detail: { value: '' },
      }),
    );

    expect(host.value).toBe(initialValue);
    expect(host.shadowRoot!.querySelector('#rich-view')?.textContent).toContain('Storage');
  });

  test('preserves supported inline Markdown HTML without rendering unsafe markup', async () => {
    const screen = render(html`
      <rc-markdown-editor
        .value=${'<u>Family</u><img src=x onerror=alert(1)>'}
        read-only
        data-testid="host"
      ></rc-markdown-editor>
    `);
    const host = screen.getByTestId('host').element() as RCMarkdownEditor;

    await host.updateComplete;

    const richView = host.shadowRoot!.querySelector('#rich-view')!;

    expect(richView.querySelector('u')?.textContent).toBe('Family');
    expect(richView.querySelector('img')).toBeNull();
    expect(richView.innerHTML).not.toContain('onerror');
  });

  test('focuses and protects the source surface when source mode is active', async () => {
    const screen = render(html`
      <rc-markdown-editor .value=${'## Notes'} source-mode data-testid="host">
        <label for="notes">Recipe Notes</label>
        <textarea id="notes" name="notes"></textarea>
      </rc-markdown-editor>
    `);
    const host = screen.getByTestId('host').element() as RCMarkdownEditor;

    await host.updateComplete;

    const source = host.shadowRoot!.querySelector<HTMLElement>('#source-editor')!;
    const label = host.querySelector('label')!;

    label.click();

    expect(host.shadowRoot!.activeElement).toBe(source);

    host.readOnly = true;
    await host.updateComplete;

    expect(source.querySelector('textarea')).toHaveAttribute('readonly');
    await expect.poll(() => source.matches(':state(readonly)')).toBe(true);
  });
});

describe('RCMarkdownEditor source mode', () => {
  test('setting sourceMode programmatically is silent (no rc-mode-change)', async () => {
    const screen = render(html`
      <rc-markdown-editor data-testid="host">
        <label for="notes">Recipe Notes</label>
        <textarea id="notes" name="notes"></textarea>
      </rc-markdown-editor>
    `);
    const host = screen.getByTestId('host').element() as RCMarkdownEditor;

    await host.updateComplete;

    const onModeChange = vi.fn();

    host.addEventListener('rc-mode-change', onModeChange);
    host.sourceMode = true;

    await host.updateComplete;

    expect(host.sourceMode).toBe(true);
    expect(onModeChange).not.toHaveBeenCalled();
  });

  test('toggling source mode via keyboard shortcut dispatches rc-mode-change', async () => {
    const screen = render(html`
      <rc-markdown-editor data-testid="host">
        <label for="notes">Recipe Notes</label>
        <textarea id="notes" name="notes"></textarea>
      </rc-markdown-editor>
    `);
    const host = screen.getByTestId('host').element() as RCMarkdownEditor;

    await host.updateComplete;

    const received: string[] = [];

    host.addEventListener('rc-mode-change', (e) => {
      received.push((e as CustomEvent<{ mode: string }>).detail.mode);
    });

    const richView = host.shadowRoot!.querySelector<HTMLElement>('#rich-view')!;

    richView.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'S',
        ctrlKey: true,
        shiftKey: true,
        bubbles: true,
        composed: true,
        cancelable: true,
      }),
    );

    expect(host.sourceMode).toBe(true);
    expect(received).toEqual(['source']);
  });
});

test('names the rich view from a label outside the element and forwards its clicks', async () => {
  const screen = render(html`
    <label for="outside-notes">Recipe Notes</label>
    <rc-markdown-editor data-testid="host">
      <textarea id="outside-notes" name="notes"></textarea>
    </rc-markdown-editor>
  `);
  const host = screen.getByTestId('host').element() as RCMarkdownEditor;

  await host.updateComplete;

  const richView = host.shadowRoot!.querySelector<HTMLElement>('#rich-view')!;

  expect(richView).toHaveAttribute('aria-label', 'Recipe Notes');

  document.querySelector<HTMLLabelElement>('label[for="outside-notes"]')!.click();

  expect(host.shadowRoot!.activeElement).toBe(richView);
});

test('names the rich view from the textarea aria-label', async () => {
  const screen = render(html`
    <rc-markdown-editor data-testid="host">
      <textarea name="notes" aria-label="Shopping list"></textarea>
    </rc-markdown-editor>
  `);
  const host = screen.getByTestId('host').element() as RCMarkdownEditor;

  await host.updateComplete;

  expect(host.shadowRoot!.querySelector('#rich-view')).toHaveAttribute(
    'aria-label',
    'Shopping list',
  );
});

test('releases external label listeners on disconnect and reconnects to the current labels', async () => {
  const screen = render(html`
    <label for="retained-notes">Notes</label>
    <rc-markdown-editor data-testid="host">
      <textarea id="retained-notes"></textarea>
    </rc-markdown-editor>
  `);
  const $host = screen.getByTestId('host').element() as RCMarkdownEditor;

  await $host.updateComplete;

  const $richView = $host.shadowRoot!.querySelector<HTMLElement>('#rich-view')!;
  const $label = document.querySelector<HTMLLabelElement>('label[for="retained-notes"]')!;
  const $parent = $host.parentElement!;
  const focus = vi.spyOn($richView, 'focus');

  $host.remove();
  $label.click();
  expect(focus).not.toHaveBeenCalled();

  $parent.append($host);
  await $host.updateComplete;
  $label.click();
  expect(focus).toHaveBeenCalledTimes(1);

  $host.remove();
  $label.htmlFor = 'another-control';

  const $newLabel = document.createElement('label');

  $newLabel.htmlFor = 'retained-notes';
  $newLabel.textContent = 'Updated notes';
  $parent.append($newLabel, $host);
  await $host.updateComplete;
  focus.mockClear();
  $label.click();
  expect(focus).not.toHaveBeenCalled();
  $newLabel.click();
  expect(focus).toHaveBeenCalledTimes(1);
  expect($richView).toHaveAttribute('aria-label', 'Updated notes');
});

test('names a populated editor from its wrapping label without including the Markdown', async () => {
  const screen = render(html`
    <label>
      <span>Recipe notes</span>
      <rc-markdown-editor data-testid="host">
        <textarea name="notes"># Shopping list</textarea>
      </rc-markdown-editor>
    </label>
  `);
  const $host = screen.getByTestId('host').element() as RCMarkdownEditor;

  await $host.updateComplete;

  expect($host.shadowRoot!.querySelector('#rich-view')).toHaveAttribute(
    'aria-label',
    'Recipe notes',
  );

  expect($host.querySelector('textarea')!.value).toBe('# Shopping list');
});

describe('RCMarkdownEditor form submission before the delayed sync', () => {
  async function setup(textarea = html`<textarea name="notes" aria-label="Notes"></textarea>`) {
    const screen = render(html`
      <form data-testid="form" @submit=${(e: Event) => e.preventDefault()}>
        <rc-markdown-editor data-testid="host">${textarea}</rc-markdown-editor>
        <button>Send</button>
      </form>
    `);
    const host = screen.getByTestId('host').element() as RCMarkdownEditor;
    const form = screen.getByTestId('form').element() as HTMLFormElement;

    await host.updateComplete;
    // Let the sync scheduled by the initial render finish.
    await new Promise((resolve) => setTimeout(resolve, 200));

    const changes = vi.fn();

    const edit = (text: string) => {
      host.shadowRoot!.querySelector('#rich-view')!.innerHTML = `<p>${text}</p>`;
    };

    host.addEventListener('rc-change', changes);

    return { host, form, edit, changes, textarea: host.querySelector('textarea')! };
  }

  test('submits an edit made in the same task', async () => {
    const { form, edit, changes } = await setup();
    let submitted: FormDataEntryValue | null = null;

    form.addEventListener('submit', () => (submitted = new FormData(form).get('notes')));
    edit('Hello');
    form.requestSubmit();

    expect(submitted).toBe('Hello');
    expect(changes).toHaveBeenCalledOnce();

    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(changes).toHaveBeenCalledOnce();
  });

  test('updates form data collected without a submit event', async () => {
    const { form, edit } = await setup();
    const other = document.createElement('input');

    other.name = 'notes';
    other.value = 'other';
    form.append(other);
    edit('Hello');

    expect(new FormData(form).getAll('notes')).toEqual(['Hello', 'other']);
  });

  test('leaves a disabled textarea out of the form data', async () => {
    const { form, edit } = await setup(
      html`<textarea name="notes" aria-label="Notes" disabled></textarea>`,
    );

    edit('Hello');
    expect(new FormData(form).has('notes')).toBe(false);
  });

  test('satisfies required validation when focus moves to the submit button', async () => {
    const { host, form, edit, textarea } = await setup(
      html`<textarea name="notes" aria-label="Notes" required></textarea>`,
    );
    const submit = vi.fn();

    form.addEventListener('submit', submit);
    host.shadowRoot!.querySelector<HTMLElement>('#rich-view')!.focus();
    edit('Hello');
    await userEvent.click(form.querySelector('form > button')!);

    expect(textarea.value).toBe('Hello');
    expect(submit).toHaveBeenCalledOnce();
  });

  test('ignores other forms and stops listening after disconnect', async () => {
    const { host, form, edit, textarea } = await setup();
    const otherForm = document.createElement('form');

    // Firefox submits a form for a scripted submit event too.
    otherForm.addEventListener('submit', (e) => e.preventDefault());
    document.body.append(otherForm);
    edit('Hello');
    otherForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(textarea.value).toBe('');

    host.remove();
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(textarea.value).toBe('');
    otherForm.remove();
  });
});
