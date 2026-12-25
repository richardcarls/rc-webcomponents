import { html, type TemplateResult } from 'lit';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-lit';

import { logicalRect, resolveFlow } from '@rcarls/rc-common';
import { expectNoA11yViolations } from '../../../test-helpers/a11y.js';
import { FLOW_FIXTURES, flowLabel, inFlow } from '../../../test-helpers/flow.js';
import type { RCTextarea } from './rc-textarea.js';
import type { RCTextareaPluginAPI } from './types.js';
import {
  getEditor,
  getGutterCells,
  simulatePaste,
  getSlottedTextarea,
  waitRender,
} from './test-helpers.js';
import './define.js';

async function renderTextarea(
  template: TemplateResult = html`
    <rc-textarea data-testid="host">
      <textarea name="notes" aria-label="Notes"></textarea>
    </rc-textarea>
  `,
): Promise<RCTextarea> {
  const screen = render(template);
  const host = screen.getByTestId('host').element() as RCTextarea;

  await host.updateComplete;

  return host;
}

function placeCaretAtEnd($editor: HTMLElement): void {
  const selection = window.getSelection()!;
  const $lastLine = $editor.querySelector<HTMLElement>('.line:last-child')!;

  // Selection.collapse() sets the caret directly; WebKit does not reliably
  // register a Range built with selectNodeContents()/addRange() on an editor
  // that was not already the focused element (rangeCount stays 0), which
  // silently falls back to the "no selection" insertion path.
  $editor.focus();
  selection.collapse($lastLine, $lastLine.childNodes.length);
}

describe('RCTextarea — basic rendering', () => {
  test('renders the accessible editor defaults', async () => {
    const host = await renderTextarea();
    const editor = getEditor(host);

    expect(editor).not.toBeNull();
    expect(editor.getAttribute('role')).toBe('textbox');
    expect(editor.getAttribute('aria-multiline')).toBe('true');
    expect(editor.contentEditable).toBe('true');
    expect(editor.spellcheck).toBe(false);
    expect(editor.getAttribute('autocorrect')).toBe('off');

    // Firefox normalizes autocapitalize="off" to "none".
    expect(['off', 'none']).toContain(editor.getAttribute('autocapitalize'));
  });

  test('has no automated accessibility violations', async () => {
    const host = await renderTextarea();

    await expectNoA11yViolations(host);
  });

  test('highlights the line containing the browser caret', async () => {
    const host = await renderTextarea();

    host.value = 'First line\nSecond line';

    await waitRender();

    const $editor = getEditor(host);
    const $lines = $editor.querySelectorAll<HTMLElement>('.line');
    const $secondLine = $lines.item(1);

    if (!$secondLine) {
      throw new Error('Expected a second editor line');
    }

    await userEvent.click($secondLine);

    await expect.poll(() => $editor.querySelector('.line--active')).toBe($secondLine);
  });

  test('extends the active line highlight edge to edge through the gutter', async () => {
    const host = await renderTextarea();

    host.lineNumbers = true;
    host.style.setProperty('--rc-textarea-active-line-bg', 'rgb(1, 2, 3)');
    host.value = 'First line\nSecond line';

    await waitRender();

    const $editor = getEditor(host);
    const $secondLine = $editor.querySelectorAll<HTMLElement>('.line').item(1);

    if (!$secondLine) {
      throw new Error('Expected a second editor line');
    }

    await userEvent.click($secondLine);

    await expect
      .poll(() => getGutterCells(host).children[1]?.classList.contains('gutter-cell--active'))
      .toBe(true);

    const $gutterCell = getGutterCells(host).children[1]!;
    const editorPadding = getComputedStyle($editor).paddingInlineStart;
    const gutterPadding = getComputedStyle(getGutterCells(host)).paddingInlineStart;

    for (const [$row, padding] of [
      [$secondLine, editorPadding],
      [$gutterCell, gutterPadding],
    ] as const) {
      const style = getComputedStyle($row);
      const highlight = getComputedStyle($row, '::before');

      // The row itself stays clear so a translucent color is not doubled.
      expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
      expect(style.clipPath).toBe('none');
      expect(highlight.backgroundColor).toBe('rgb(1, 2, 3)');
      expect(parseFloat(highlight.insetInlineStart)).toBe(-parseFloat(padding));
      expect(highlight.insetBlockStart).toBe('0px');
      expect(highlight.insetBlockEnd).toBe('0px');
    }
  });

  test.each(FLOW_FIXTURES)('keeps the highlight within its row in %s', async (flow) => {
    const host = await renderTextarea(
      inFlow(
        html`
          <rc-textarea data-testid="host" line-numbers style="inline-size: 16rem; block-size: 8rem">
            <textarea aria-label="Notes"></textarea>
          </rc-textarea>
        `,
        flow,
      ),
    );

    host.style.setProperty('--rc-textarea-active-line-bg', 'rgb(1, 2, 3)');
    host.value = 'First line\nSecond line';

    await waitRender();

    const $editor = getEditor(host);
    const $secondLine = $editor.querySelectorAll<HTMLElement>('.line').item(1);

    await userEvent.click($secondLine);

    await expect.poll(() => $secondLine.classList.contains('line--active')).toBe(true);

    await expect
      .poll(() => getGutterCells(host).children[1]?.classList.contains('gutter-cell--active'))
      .toBe(true);

    const highlight = getComputedStyle($secondLine, '::before');
    const padding = getComputedStyle($editor).paddingInlineStart;
    const $gutterCells = getGutterCells(host);
    const $gutterCell = $gutterCells.children[1] as HTMLElement;
    const resolvedFlow = resolveFlow($editor);
    const lineRect = logicalRect(
      $secondLine.getBoundingClientRect(),
      $editor.getBoundingClientRect(),
      resolvedFlow,
    );
    const gutterRect = logicalRect(
      $gutterCell.getBoundingClientRect(),
      $gutterCells.getBoundingClientRect(),
      resolvedFlow,
    );

    expect(highlight.insetBlockStart, flowLabel(flow)).toBe('0px');
    expect(highlight.insetBlockEnd, flowLabel(flow)).toBe('0px');
    expect(parseFloat(highlight.insetInlineStart), flowLabel(flow)).toBe(-parseFloat(padding));
    expect(getComputedStyle($secondLine).clipPath, flowLabel(flow)).toBe('none');
    expect(Math.abs(gutterRect.blockStart - lineRect.blockStart), flowLabel(flow)).toBeLessThan(1);
    expect(Math.abs(gutterRect.blockSize - lineRect.blockSize), flowLabel(flow)).toBeLessThan(1);

    host.parentElement!.dir = flow.dir === 'ltr' ? 'rtl' : 'ltr';

    await new Promise(requestAnimationFrame);

    const flippedFlow = resolveFlow($editor);
    const flippedLine = logicalRect(
      $secondLine.getBoundingClientRect(),
      $editor.getBoundingClientRect(),
      flippedFlow,
    );
    const flippedGutter = logicalRect(
      $gutterCell.getBoundingClientRect(),
      $gutterCells.getBoundingClientRect(),
      flippedFlow,
    );

    expect(
      Math.abs(flippedGutter.blockStart - flippedLine.blockStart),
      flowLabel(flow),
    ).toBeLessThan(1);

    expect(Math.abs(flippedGutter.blockSize - flippedLine.blockSize), flowLabel(flow)).toBeLessThan(
      1,
    );
  });

  test('aligns wrapped gutter cells in vertical writing', async () => {
    const host = await renderTextarea(
      inFlow(
        html`
          <rc-textarea
            data-testid="host"
            line-numbers
            word-wrap
            style="inline-size: 6rem; block-size: 12rem"
          >
            <textarea aria-label="Notes"></textarea>
          </rc-textarea>
        `,
        { dir: 'ltr', writingMode: 'vertical-rl' },
      ),
    );

    host.value = 'A long sentence that wraps across multiple columns\nShort';

    await waitRender();

    const $editor = getEditor(host);
    const $gutterCells = getGutterCells(host);
    const flow = resolveFlow($editor);
    const lineRect = logicalRect(
      $editor.querySelector<HTMLElement>('.line')!.getBoundingClientRect(),
      $editor.getBoundingClientRect(),
      flow,
    );
    const gutterRect = logicalRect(
      ($gutterCells.children[0] as HTMLElement).getBoundingClientRect(),
      $gutterCells.getBoundingClientRect(),
      flow,
    );

    expect(lineRect.blockSize).toBeGreaterThan(20);
    expect(Math.abs(gutterRect.blockSize - lineRect.blockSize)).toBeLessThan(1);
  });

  test.each([false, true])('aligns gutter rows under CSS zoom with word wrap %s', async (wrap) => {
    const host = await renderTextarea(html`
      <rc-textarea
        data-testid="host"
        line-numbers
        ?word-wrap=${wrap}
        style="inline-size: 8rem; block-size: 10rem; zoom: 0.8;"
      >
        <textarea aria-label="Notes"></textarea>
      </rc-textarea>
    `);

    host.value = 'A long sentence that wraps across multiple rows\nShort';

    await waitRender();

    const editor = getEditor(host);
    const gutter = getGutterCells(host);
    const flow = resolveFlow(editor);

    await vi.waitFor(() => {
      const lines = editor.querySelectorAll<HTMLElement>('.line');
      const cells = gutter.querySelectorAll<HTMLElement>('.gutter-cell');

      expect(cells.length).toBe(2);

      for (let index = 0; index < lines.length; index += 1) {
        const line = logicalRect(
          lines[index].getBoundingClientRect(),
          editor.getBoundingClientRect(),
          flow,
        );
        const cell = logicalRect(
          cells[index].getBoundingClientRect(),
          gutter.getBoundingClientRect(),
          flow,
        );

        expect(Math.abs(cell.blockSize - line.blockSize)).toBeLessThan(1);
        expect(Math.abs(cell.blockStart - line.blockStart)).toBeLessThan(1);
      }
    });
  });

  test('realigns gutter cells after an ancestor writing-mode change', async () => {
    const host = await renderTextarea(
      inFlow(
        html`
          <rc-textarea data-testid="host" line-numbers style="inline-size: 16rem; block-size: 8rem">
            <textarea aria-label="Notes"></textarea>
          </rc-textarea>
        `,
        { dir: 'ltr', writingMode: 'horizontal-tb' },
      ),
    );

    host.value = 'First line\nSecond line';

    await waitRender();

    host.parentElement!.style.writingMode = 'vertical-rl';

    await vi.waitFor(() => {
      const $editor = getEditor(host);
      const $gutterCells = getGutterCells(host);
      const flow = resolveFlow($editor);
      const lineRect = logicalRect(
        $editor.querySelector<HTMLElement>('.line')!.getBoundingClientRect(),
        $editor.getBoundingClientRect(),
        flow,
      );
      const gutterRect = logicalRect(
        ($gutterCells.children[0] as HTMLElement).getBoundingClientRect(),
        $gutterCells.getBoundingClientRect(),
        flow,
      );

      expect(flow.block).toBe('x');
      expect(Math.abs(gutterRect.blockStart - lineRect.blockStart)).toBeLessThan(1);
      expect(Math.abs(gutterRect.blockSize - lineRect.blockSize)).toBeLessThan(1);
    });
  });

  test.each(FLOW_FIXTURES)(
    'bleeds the highlight through inline padding when block padding is asymmetric in %s',
    async (flow) => {
      // A field-composed editor: no block-start padding under the floating label.
      const host = await renderTextarea(
        inFlow(
          html`
            <rc-textarea
              data-testid="host"
              gutter
              style="inline-size: 16rem; block-size: 8rem; --rc-textarea-padding-block: 0 8px; --rc-textarea-padding-inline: 16px"
            >
              <textarea aria-label="Notes"></textarea>
            </rc-textarea>
          `,
          flow,
        ),
      );

      host.style.setProperty('--rc-textarea-active-line-bg', 'rgb(1, 2, 3)');
      host.value = 'First line\nSecond line';

      await waitRender();

      const $editor = getEditor(host);
      const $secondLine = $editor.querySelectorAll<HTMLElement>('.line').item(1);

      await userEvent.click($secondLine);

      await expect.poll(() => $secondLine.classList.contains('line--active')).toBe(true);

      await expect
        .poll(() => getGutterCells(host).children[1]?.classList.contains('gutter-cell--active'))
        .toBe(true);

      const line = getComputedStyle($secondLine, '::before');
      const gutter = getComputedStyle(getGutterCells(host).children[1]!, '::before');

      expect(getComputedStyle($editor).paddingBlockStart, flowLabel(flow)).toBe('0px');
      expect(line.insetInlineStart, flowLabel(flow)).toBe('-16px');
      expect(line.insetInlineEnd, flowLabel(flow)).toBe('-16px');
      expect(gutter.insetInlineStart, flowLabel(flow)).toBe('-16px');
    },
  );

  test('keeps a long active line hittable after horizontal scrolling', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" style="inline-size: 16rem">
        <textarea aria-label="Notes"></textarea>
      </rc-textarea>
    `);

    host.value = `First line\n${'Long line '.repeat(300)}`;

    await waitRender();

    const $editor = getEditor(host);
    const $line = $editor.querySelectorAll<HTMLElement>('.line').item(1);

    await userEvent.click($line, { position: { x: 10, y: 10 } });

    await expect.poll(() => $line.classList.contains('line--active')).toBe(true);

    $editor.scrollLeft = $editor.scrollWidth;

    const editorRect = $editor.getBoundingClientRect();
    const lineRect = $line.getBoundingClientRect();
    const $hit = host.shadowRoot!.elementFromPoint(
      editorRect.right - 16,
      lineRect.top + lineRect.height / 2,
    );

    expect($editor.scrollLeft).toBeGreaterThan(window.innerWidth);
    expect($line.contains($hit) || $hit === $line).toBe(true);
  });

  test('falls back when shadow selection access has no local range', async () => {
    const host = await renderTextarea();

    host.value = 'First line\nSecond line';

    await waitRender();

    const $editor = getEditor(host);
    const $secondLine = $editor.querySelectorAll<HTMLElement>('.line').item(1);
    const $root = host.shadowRoot as ShadowRoot & {
      getSelection?: () => Selection | null;
    };
    const ownGetSelection = Object.getOwnPropertyDescriptor($root, 'getSelection');

    if (!$secondLine) {
      throw new Error('Expected a second editor line');
    }

    Object.defineProperty($root, 'getSelection', {
      configurable: true,
      value: () => null,
    });

    try {
      await userEvent.click($secondLine);

      await expect.poll(() => $editor.querySelector('.line--active')).toBe($secondLine);
    } finally {
      if (ownGetSelection) {
        Object.defineProperty($root, 'getSelection', ownGetSelection);
      } else {
        delete $root.getSelection;
      }
    }
  });

  test('word-wrap lets the host shrink inside a narrow grid', async () => {
    const host = await renderTextarea(html`
      <div style="display: grid; grid-template-columns: minmax(0, 1fr); inline-size: 16rem">
        <rc-textarea data-testid="host" word-wrap>
          <textarea aria-label="Notes"></textarea>
        </rc-textarea>
      </div>
    `);

    host.value = `https://example.com/${'unbroken-path-segment-'.repeat(20)}`;

    await waitRender();

    const $grid = host.parentElement;
    const $editor = getEditor(host);

    if (!$grid) {
      throw new Error('Expected the textarea grid fixture');
    }

    expect(host.clientWidth).toBe($grid.clientWidth);
    expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth);
    expect($editor.scrollWidth).toBeLessThanOrEqual($editor.clientWidth);
    expect(getComputedStyle($editor).whiteSpace).toBe('pre-wrap');
  });

  test('non-wrapping content scrolls inside a constrained host', async () => {
    const host = await renderTextarea(html`
      <div style="display: grid; grid-template-columns: minmax(0, 1fr); inline-size: 16rem">
        <rc-textarea data-testid="host">
          <textarea aria-label="Notes"></textarea>
        </rc-textarea>
      </div>
    `);

    host.value = `https://example.com/${'unbroken-path-segment-'.repeat(20)}`;

    await waitRender();

    const $grid = host.parentElement;
    const $editor = getEditor(host);

    if (!$grid) {
      throw new Error('Expected the textarea grid fixture');
    }

    expect(host.clientWidth).toBe($grid.clientWidth);
    expect(host.scrollWidth).toBeLessThanOrEqual(host.clientWidth);
    expect($editor.scrollWidth).toBeGreaterThan($editor.clientWidth);
    expect(getComputedStyle($editor).whiteSpace).toBe('pre');
  });
});

describe('RCTextarea — value', () => {
  test('value defaults to empty string', async () => {
    const host = await renderTextarea();

    expect(host.value).toBe('');
  });

  test('default-value attribute seeds the initial value', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" default-value="attribute seeded text">
        <textarea aria-label="Notes"></textarea>
      </rc-textarea>
    `);

    expect(host.value).toBe('attribute seeded text');
  });

  test('value renders single, multiline, and empty-line content', async () => {
    const host = await renderTextarea();

    host.value = 'hello world';

    await waitRender();

    const editor = getEditor(host);
    const lines = editor.querySelectorAll('.line');

    expect(lines).toHaveLength(1);
    expect(lines[0].textContent).toBe('hello world');

    host.value = 'line one\n\nline three';

    await waitRender();

    const multiline = getEditor(host).querySelectorAll('.line');

    expect(multiline).toHaveLength(3);
    expect(multiline[0].textContent).toBe('line one');
    expect(multiline[1].querySelector('br')).not.toBeNull();
    expect(multiline[2].textContent).toBe('line three');
  });

  test('normalizes CRLF and CR line endings to LF like a native textarea', async () => {
    const host = await renderTextarea();

    host.lineNumbers = true;
    host.value = 'one\r\n\r\ntwo\rthree';

    await waitRender();

    expect(host.value).toBe('one\n\ntwo\nthree');
    expect(getEditor(host).querySelectorAll('.line')).toHaveLength(4);
    expect(getGutterCells(host).children).toHaveLength(4);

    // The empty line keeps a row, so the gutter stays aligned with the text.
    const blank = getEditor(host).querySelectorAll<HTMLElement>('.line')[1];

    expect(blank.getBoundingClientRect().height).toBeGreaterThan(0);

    host.replaceSelection('\r\n');

    expect(host.value).not.toContain('\r');

    const screen = render(html`
      <rc-textarea data-testid="seeded" .defaultValue=${'a\r\nb'}>
        <textarea aria-label="Seeded"></textarea>
      </rc-textarea>
    `);
    const seeded = screen.getByTestId('seeded').element() as RCTextarea;

    await seeded.updateComplete;

    expect(seeded.value).toBe('a\nb');
    expect(seeded.defaultValue).toBe('a\nb');
  });

  test('reads a removed value or default-value attribute as empty', async () => {
    const screen = render(html`
      <rc-textarea data-testid="valued" value="kept">
        <textarea aria-label="Valued"></textarea>
      </rc-textarea>
      <rc-textarea data-testid="defaulted" default-value="seed">
        <textarea aria-label="Defaulted"></textarea>
      </rc-textarea>
    `);
    const valued = screen.getByTestId('valued').element() as RCTextarea;
    const defaulted = screen.getByTestId('defaulted').element() as RCTextarea;

    await valued.updateComplete;
    await defaulted.updateComplete;

    valued.removeAttribute('value');
    defaulted.removeAttribute('default-value');

    await valued.updateComplete;
    await defaulted.updateComplete;

    expect(valued.value).toBe('');
    expect(defaulted.defaultValue).toBeUndefined();
    expect(defaulted.value).toBe('seed');
  });

  test('Tab inserts a tab, while Escape then Tab and Shift+Tab move focus', async () => {
    const screen = render(html`
      <button type="button">Before</button>
      <rc-textarea data-testid="host">
        <textarea name="notes" aria-label="Notes"></textarea>
      </rc-textarea>
      <button type="button">After</button>
    `);
    const host = screen.getByTestId('host').element() as RCTextarea;

    await host.updateComplete;

    host.value = 'Mix';

    await waitRender();

    const editor = getEditor(host);

    placeCaretAtEnd(editor);

    await userEvent.keyboard('{Tab}');

    await waitRender();

    expect(host.value).toBe('Mix\t');

    await userEvent.keyboard('{Escape}{Tab}');

    expect(document.activeElement?.textContent).toBe('After');
    expect(host.value).toBe('Mix\t');

    placeCaretAtEnd(editor);

    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

    expect(document.activeElement?.textContent).toBe('Before');
    expect(host.value).toBe('Mix\t');
  });

  test('Enter at the end of a line immediately renders a trailing empty line', async () => {
    const host = await renderTextarea();

    host.value = '2 cups paprika';

    await waitRender();

    const editor = getEditor(host);

    placeCaretAtEnd(editor);

    await userEvent.keyboard('{Enter}');

    await waitRender();

    const lines = editor.querySelectorAll('.line');

    expect(host.value).toBe('2 cups paprika\n');
    expect(lines).toHaveLength(2);
    expect(lines[1].querySelector('br')).not.toBeNull();
  });

  test('typing after Enter at the end of a line starts in the new line', async () => {
    const host = await renderTextarea();

    host.value = 'Mix well.';

    await waitRender();

    const editor = getEditor(host);

    placeCaretAtEnd(editor);

    await userEvent.keyboard('{Enter}');
    document.dispatchEvent(new Event('selectionchange'));
    await waitRender();

    expect(host.shadowRoot?.activeElement).toBe(editor);

    await userEvent.keyboard('Add salt');
    await waitRender();

    expect(host.value).toBe('Mix well.\nAdd salt');
  });

  test('Backspace immediately after Enter removes the new line', async () => {
    const host = await renderTextarea();

    host.value = 'Mix well.';

    await waitRender();

    const editor = getEditor(host);

    placeCaretAtEnd(editor);

    await userEvent.keyboard('{Enter}');
    document.dispatchEvent(new Event('selectionchange'));
    await waitRender();

    expect(host.shadowRoot?.activeElement).toBe(editor);

    await userEvent.keyboard('{Backspace}');
    await waitRender();

    expect(host.value).toBe('Mix well.');
  });

  test('Backspace at the start of a populated line joins the previous line', async () => {
    const host = await renderTextarea();

    host.value = 'Mix well.\nAdd salt';

    await waitRender();

    const editor = getEditor(host);
    const secondLine = editor.querySelectorAll('.line')[1];
    const selection = window.getSelection()!;

    editor.focus();
    selection.collapse(secondLine, 0);

    await userEvent.keyboard('{Backspace}');
    await waitRender();

    expect(host.value).toBe('Mix well.Add salt');
  });

  test('consecutive Enter presses immediately render consecutive empty lines', async () => {
    const host = await renderTextarea();

    host.value = 'Mix well.';

    await waitRender();

    const editor = getEditor(host);

    for (let i = 0; i < 2; i++) {
      placeCaretAtEnd(editor);

      await userEvent.keyboard('{Enter}');

      await waitRender();
    }

    expect(host.value).toBe('Mix well.\n\n');
    expect(editor.querySelectorAll('.line')).toHaveLength(3);
  });

  test('insertParagraph beforeinput creates a line without a keydown event', async () => {
    const host = await renderTextarea();

    host.value = 'Virtual keyboard';

    await waitRender();

    const editor = getEditor(host);
    const selection = window.getSelection()!;

    // See placeCaretAtEnd(): collapse() (not a manually addRange()'d Range)
    // is what reliably registers in WebKit for a focused contenteditable.
    editor.focus();
    selection.collapse(editor, editor.childNodes.length);

    const event = new InputEvent('beforeinput', {
      inputType: 'insertParagraph',
      bubbles: true,
      cancelable: true,
      composed: true,
    });

    editor.dispatchEvent(event);

    await waitRender();

    expect(event.defaultPrevented).toBe(true);
    expect(host.value).toBe('Virtual keyboard\n');
    expect(editor.querySelectorAll('.line')).toHaveLength(2);
  });
});

describe('RCTextarea — readOnly', () => {
  test('does not add inline overflow for a highlighted short line', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" style="inline-size: 16rem; --rc-textarea-active-line-bg: red">
        <textarea aria-label="Notes" readonly></textarea>
      </rc-textarea>
    `);

    host.value = 'First line\nSecond line';

    await waitRender();

    const $editor = getEditor(host);
    const $secondLine = $editor.querySelectorAll<HTMLElement>('.line').item(1);

    expect($editor.scrollWidth).toBe($editor.clientWidth);

    $secondLine.classList.add('line--active');

    expect($editor.scrollWidth).toBe($editor.clientWidth);
  });

  test('follows the native textarea readonly attribute in both directions', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host">
        <textarea aria-label="Notes" readonly>First line</textarea>
      </rc-textarea>
    `);
    const $textarea = host.querySelector('textarea')!;
    const $editor = getEditor(host);

    expect(host.readOnly).toBe(true);
    expect(host.matches(':state(readonly)')).toBe(true);
    expect($editor.contentEditable).toBe('false');
    expect($editor).toHaveAttribute('aria-readonly', 'true');

    $textarea.readOnly = false;

    await expect.poll(() => $editor.contentEditable).toBe('true');
    expect(host.readOnly).toBe(false);
    expect(host.matches(':state(readonly)')).toBe(false);
    expect($editor).not.toHaveAttribute('aria-readonly');

    $textarea.readOnly = true;

    await expect.poll(() => $editor.contentEditable).toBe('false');
    expect($editor).toHaveAttribute('aria-readonly', 'true');
  });

  test('stays a named, focusable, selectable textbox that rejects edits', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host">
        <textarea aria-label="Notes" readonly>Keep this</textarea>
      </rc-textarea>
    `);
    const $editor = getEditor(host);
    const changes = vi.fn();

    // Lit's update completes before the editor's frame-scheduled content render.
    await vi.waitFor(() => expect($editor.textContent).toContain('Keep this'));

    host.addEventListener('rc-textarea-change', changes);

    expect($editor).toHaveAttribute('role', 'textbox');
    expect($editor).toHaveAccessibleName('Notes');
    expect($editor.tabIndex).toBe(0);

    $editor.focus();
    expect(host.shadowRoot!.activeElement).toBe($editor);

    await userEvent.keyboard('typed');

    expect(host.value).toBe('Keep this');
    expect(changes).not.toHaveBeenCalled();

    const selection =
      (host.shadowRoot as ShadowRoot & { getSelection?: () => Selection }).getSelection?.() ??
      document.getSelection()!;

    selection.selectAllChildren($editor);
    expect(selection.toString()).toContain('Keep this');
    await expectNoA11yViolations(host);
  });

  test('keeps the enabled field appearance', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" style="--rc-textarea-padding-inline: 16px">
        <textarea aria-label="Notes" readonly>Text</textarea>
      </rc-textarea>
    `);

    expect(getComputedStyle(getEditor(host)).paddingInlineStart).toBe('16px');

    expect(getComputedStyle(host.shadowRoot!.querySelector('#root')!).borderTopStyle).not.toBe(
      'none',
    );
  });
});

describe('RCTextarea — accessible name', () => {
  test('copies aria-label from the native textarea', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host">
        <textarea aria-label="Code editor"></textarea>
      </rc-textarea>
    `);

    expect(getEditor(host).getAttribute('aria-label')).toBe('Code editor');
  });

  test('copies an associated native label while preserving the label relationship', async () => {
    const host = await renderTextarea(html`
      <label for="code-editor">Code editor</label>
      <rc-textarea data-testid="host">
        <textarea id="code-editor" name="source"></textarea>
      </rc-textarea>
    `);
    const $textarea = getSlottedTextarea(host);

    expect($textarea.labels?.[0]?.textContent).toBe('Code editor');
    expect(getEditor(host).getAttribute('aria-label')).toBe('Code editor');
  });
});

describe('RCTextarea — lineNumbers', () => {
  test('lineNumbers creates and updates one gutter cell per line', async () => {
    const host = await renderTextarea();

    host.value = 'a\nb\nc';

    await waitRender();

    expect(getGutterCells(host).children.length).toBe(0);

    host.lineNumbers = true;
    host.value = 'line1\nline2\nline3';

    await waitRender();

    const lineNumbers = getGutterCells(host);

    expect(lineNumbers.children.length).toBe(3);
    expect(lineNumbers.children[0].textContent).toBe('1');
    expect(lineNumbers.children[1].textContent).toBe('2');
    expect(lineNumbers.children[2].textContent).toBe('3');

    host.value = 'line1\nline2\nline3\nline4';

    await waitRender();

    expect(getGutterCells(host).children.length).toBe(4);
  });

  test('supports gutter typography independently from editor typography', async () => {
    const host = await renderTextarea(html`
      <rc-textarea
        data-testid="host"
        line-numbers
        style="--rc-textarea-font-family: serif; --rc-textarea-gutter-font-family: monospace"
      >
        <textarea aria-label="Notes"></textarea>
      </rc-textarea>
    `);

    host.value = 'line1\nline2';

    await waitRender();

    expect(getComputedStyle(getEditor(host)).fontFamily).toBe('serif');
    expect(getComputedStyle(getGutterCells(host)).fontFamily).toBe('monospace');
  });
});

describe('RCTextarea — slotted textarea', () => {
  test('slotted textarea is visually hidden', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host">
        <textarea></textarea>
      </rc-textarea>
    `);
    const textarea = getSlottedTextarea(host);

    expect(textarea.style.position).toBe('absolute');
    expect(textarea.getAttribute('aria-hidden')).toBe('true');
    expect(textarea.tabIndex).toBe(-1);
  });

  test('slotted textarea initial value seeds the editor', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host">
        <textarea>preset text</textarea>
      </rc-textarea>
    `);

    await waitRender();

    expect(host.value).toBe('preset text');
    expect(getEditor(host).querySelector('.line')?.textContent).toBe('preset text');
  });

  test('slotted textarea defaultValue property seeds the visible editor', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host">
        <textarea .defaultValue=${'property seeded text'}></textarea>
      </rc-textarea>
    `);

    await waitRender();

    expect(host.value).toBe('property seeded text');
    expect(getSlottedTextarea(host).value).toBe('property seeded text');
    expect(getEditor(host).querySelector('.line')?.textContent).toBe('property seeded text');
  });

  test('value setter syncs to the slotted textarea', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host">
        <textarea></textarea>
      </rc-textarea>
    `);

    host.value = 'synced value';

    await waitRender();

    expect(getSlottedTextarea(host).value).toBe('synced value');
  });
});

describe('RCTextarea — plugin API', () => {
  test('plugin.mount() is called with the plugin API', async () => {
    const host = await renderTextarea();

    let mountedApi: RCTextareaPluginAPI | null = null;

    host.usePlugin({
      mount(api) {
        mountedApi = api;
      },
    });

    expect(mountedApi).not.toBeNull();
    expect(typeof mountedApi!.addDecoration).toBe('function');
    expect(typeof mountedApi!.setDecorations).toBe('function');
    expect(mountedApi!.host).toBe(host);
  });

  test('plugin.update() receives value and api on each render', async () => {
    const host = await renderTextarea();
    const calls: string[] = [];

    host.usePlugin({
      update(value) {
        calls.push(value);
      },
    });

    host.value = 'hello';

    await waitRender();

    expect(calls).toContain('hello');
  });

  test('plugin mark and line decorations render their public attributes', async () => {
    const host = await renderTextarea();

    host.usePlugin({
      update(_value, api) {
        api.setDecorations([
          { type: 'mark', from: 0, to: 5, className: 'plugin-mark' },
          {
            type: 'line',
            line: 2,
            className: 'error-line',
            message: 'Unused variable',
          },
        ]);
      },
    });

    host.value = 'hello\nsecond';

    await waitRender();

    const mark = getEditor(host).querySelector('.plugin-mark');
    const lines = getEditor(host).querySelectorAll<HTMLElement>('.line');

    expect(mark).not.toBeNull();
    expect(mark!.textContent).toBe('hello');
    expect(lines[1].classList.contains('error-line')).toBe(true);
    expect(lines[0].classList.contains('error-line')).toBe(false);
    expect(lines[1].dataset.message).toContain('Unused variable');
  });

  test('removePlugin() destroys the plugin and cleans up decorations and stylesheets', async () => {
    const host = await renderTextarea();
    let destroyed = false;
    let sheet: CSSStyleSheet | null = null;

    host.usePlugin({
      mount(api) {
        sheet = api.adoptStyleSheet('.to-remove { color: blue; }');
      },
      update(_value, api) {
        api.setDecorations([{ type: 'mark', from: 0, to: 5, className: 'to-remove' }]);
      },
      destroy() {
        destroyed = true;
      },
    });

    host.value = 'hello world';

    await waitRender();

    expect(getEditor(host).querySelector('.to-remove')).not.toBeNull();
    expect(host.shadowRoot!.adoptedStyleSheets).toContain(sheet);

    host.removePlugin();
    host.value = 'hello world';

    await waitRender();

    expect(getEditor(host).querySelector('.to-remove')).toBeNull();
    expect(destroyed).toBe(true);
    expect(host.shadowRoot!.adoptedStyleSheets).not.toContain(sheet);
  });

  test('string plugin styles work without constructable stylesheets', async () => {
    const host = await renderTextarea();
    const replaceSync = CSSStyleSheet.prototype.replaceSync;

    Object.defineProperty(CSSStyleSheet.prototype, 'replaceSync', {
      configurable: true,
      value: undefined,
    });

    try {
      host.usePlugin({
        mount(api) {
          api.adoptStyleSheet('.legacy-style { color: red; }');
        },
      });

      expect(host.shadowRoot?.querySelector('style')?.textContent).toContain('.legacy-style');

      host.removePlugin();

      expect(host.shadowRoot?.querySelector('style')).toBeNull();
    } finally {
      Object.defineProperty(CSSStyleSheet.prototype, 'replaceSync', {
        configurable: true,
        value: replaceSync,
      });
    }
  });

  test('replacing a plugin calls destroy() on the old one', async () => {
    const host = await renderTextarea();

    let oldDestroyed = false;

    host.usePlugin({
      destroy() {
        oldDestroyed = true;
      },
    });

    host.usePlugin({});

    expect(oldDestroyed).toBe(true);
  });

  test('a declarative plugin assigned before connection mounts with its stylesheet', async () => {
    const host = document.createElement('rc-textarea') as RCTextarea;
    const $textarea = document.createElement('textarea');
    let mountCount = 0;
    let sheet: CSSStyleSheet | null = null;

    $textarea.setAttribute('aria-label', 'Notes');
    host.append($textarea);

    host.plugin = {
      mount(api) {
        mountCount++;
        sheet = api.adoptStyleSheet('.preconnected-plugin { display: block; }');
      },
    };

    expect(mountCount).toBe(0);

    document.body.append(host);
    await host.updateComplete;

    expect(mountCount).toBe(1);
    expect(host.shadowRoot!.adoptedStyleSheets).toContain(sheet);

    host.remove();
  });

  test('reconnect remounts a declarative plugin and restores its stylesheet', async () => {
    const host = await renderTextarea();
    let mountCount = 0;
    const sheets: CSSStyleSheet[] = [];

    host.plugin = {
      mount(api) {
        mountCount++;
        sheets.push(api.adoptStyleSheet('.reconnected-plugin { display: block; }'));
      },
    };

    const parent = host.parentElement!;

    host.remove();
    parent.append(host);
    await host.updateComplete;

    expect(mountCount).toBe(2);
    expect(host.shadowRoot!.adoptedStyleSheets).toContain(sheets[1]);
    expect(host.shadowRoot!.adoptedStyleSheets).not.toContain(sheets[0]);
  });

  test('api.parseDecorationsFromHtml() parses highlight.js-style spans', async () => {
    const host = await renderTextarea();

    let parsedDecorations: ReturnType<RCTextareaPluginAPI['parseDecorationsFromHtml']> = [];

    host.usePlugin({
      mount(api) {
        parsedDecorations = api.parseDecorationsFromHtml(
          '<span class="hljs-keyword">function</span> foo',
        );
      },
    });

    expect(parsedDecorations).toHaveLength(1);
    expect(parsedDecorations[0].className).toBe('hljs-keyword');
    expect(parsedDecorations[0].from).toBe(0);
    expect(parsedDecorations[0].to).toBe('function'.length);
  });

  test('highlight() return value is parsed and applied as decorations', async () => {
    const host = await renderTextarea();

    host.usePlugin({
      highlight(_value) {
        return '<span class="kw">hello</span> world';
      },
    });

    host.value = 'hello world';

    await waitRender();

    const mark = getEditor(host).querySelector('.kw');

    expect(mark).not.toBeNull();
    expect(mark!.textContent).toBe('hello');
  });
});

describe('RCTextarea — pattern API', () => {
  test('addPattern() returns an id and renders mark formatting and line decorations', async () => {
    const host = await renderTextarea();

    const id = host.addPattern({
      pattern: /ERROR/g,
      className: 'error-mark',
      bold: true,
      color: '#ff0000',
      createLineDecoration: () => ({ className: 'error-line' }),
    });

    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(0);

    host.value = 'ok\nERROR here\nok';

    await waitRender();

    const mark = getEditor(host).querySelector('.error-mark') as HTMLElement | null;
    const lines = getEditor(host).querySelectorAll('.line');

    expect(mark).not.toBeNull();
    expect(mark!.textContent).toBe('ERROR');
    expect(mark!.style.fontWeight).toBe('bold');
    expect(mark!.style.color).toBe('rgb(255, 0, 0)');
    expect(lines[1].classList.contains('error-line')).toBe(true);
    expect(lines[0].classList.contains('error-line')).toBe(false);
  });

  test('removePattern() removes its decorations from subsequent renders', async () => {
    const host = await renderTextarea();

    const id = host.addPattern({ pattern: /hello/g, className: 'bye-mark' });

    host.value = 'hello world';

    await waitRender();

    expect(getEditor(host).querySelector('.bye-mark')).not.toBeNull();

    host.removePattern(id);
    host.value = 'hello world';

    await waitRender();

    expect(getEditor(host).querySelector('.bye-mark')).toBeNull();
  });

  test('clearPatterns() removes all pattern decorations', async () => {
    const host = await renderTextarea();

    host.addPattern({ pattern: /foo/g, className: 'foo-mark' });
    host.addPattern({ pattern: /bar/g, className: 'bar-mark' });
    host.value = 'foo and bar';

    await waitRender();

    expect(getEditor(host).querySelector('.foo-mark')).not.toBeNull();
    expect(getEditor(host).querySelector('.bar-mark')).not.toBeNull();

    host.clearPatterns();
    host.value = 'foo and bar';

    await waitRender();

    expect(getEditor(host).querySelector('.foo-mark')).toBeNull();
    expect(getEditor(host).querySelector('.bar-mark')).toBeNull();
  });
});

describe('RCTextarea — events', () => {
  test('rc-textarea-change does not fire on value setter', async () => {
    const host = await renderTextarea();

    const events: CustomEvent[] = [];

    host.addEventListener('rc-textarea-change', (e) => events.push(e as CustomEvent));
    host.value = 'new content';

    expect(events).toHaveLength(0);
    expect(host.value).toBe('new content');
  });

  test('rc-textarea-change bubbles and is composed for user edits', async () => {
    const host = await renderTextarea();

    const events: CustomEvent[] = [];
    const listener = (event: Event) => events.push(event as CustomEvent);

    document.addEventListener('rc-textarea-change', listener);

    const editor = getEditor(host);

    editor.textContent = 'bubbling';
    editor.dispatchEvent(new InputEvent('input', { bubbles: true }));

    document.removeEventListener('rc-textarea-change', listener);

    expect(events.length).toBeGreaterThanOrEqual(1);
  });
});

describe('RCTextarea — decoration edge cases', () => {
  test('mark spanning a newline decorates text on both sides', async () => {
    const host = await renderTextarea();

    host.addPattern({ pattern: /ne\ntw/g, className: 'cross-line' });
    host.value = 'one\ntwo';

    await waitRender();

    expect(getEditor(host).querySelector('.cross-line')).not.toBeNull();
  });

  test('mark decoration with custom attributes renders them on the span', async () => {
    const host = await renderTextarea();

    host.usePlugin({
      update(_value, api) {
        api.setDecorations([
          {
            type: 'mark',
            from: 0,
            to: 5,
            className: 'attr-mark',
            attributes: { 'data-kind': 'keyword', title: 'built-in' },
          },
        ]);
      },
    });

    host.value = 'hello world';

    await waitRender();

    const mark = getEditor(host).querySelector('.attr-mark');

    expect(mark).not.toBeNull();
    expect(mark!.getAttribute('data-kind')).toBe('keyword');
    expect(mark!.getAttribute('title')).toBe('built-in');
  });

  test('out-of-range decorations are ignored', async () => {
    const host = await renderTextarea();

    host.usePlugin({
      update(_value, api) {
        api.setDecorations([
          { type: 'mark', from: 100, to: 200, className: 'oob' },
          { type: 'line', line: 99, className: 'ghost' },
        ]);
      },
    });

    host.value = 'short';

    await waitRender();

    expect(getEditor(host).querySelector('.oob')).toBeNull();
    expect(getEditor(host).querySelector('.ghost')).toBeNull();
  });
});

describe('RCTextarea — paste', () => {
  test('pasting into an empty editor preserves text and normalizes line endings', async () => {
    const host = await renderTextarea();
    const cases = [
      { pasted: 'hello world', expected: 'hello world', lines: 1 },
      {
        pasted: 'line one\nline two\nline three',
        expected: 'line one\nline two\nline three',
        lines: 3,
      },
      { pasted: 'first\r\nsecond\r\nthird', expected: 'first\nsecond\nthird', lines: 3 },
      { pasted: 'a\rb\rc', expected: 'a\nb\nc', lines: 3 },
    ];

    for (const { pasted, expected, lines } of cases) {
      host.value = '';
      await waitRender();
      window.getSelection()?.removeAllRanges();

      simulatePaste(getEditor(host), pasted);
      await waitRender();

      expect(host.value).toBe(expected);
      expect(getEditor(host).querySelectorAll('.line')).toHaveLength(lines);
    }
  });

  test('pasting multi-line text fires rc-textarea-change with the full value', async () => {
    const host = await renderTextarea();
    const events: CustomEvent[] = [];

    host.addEventListener('rc-textarea-change', (e) => events.push(e as CustomEvent));

    simulatePaste(getEditor(host), 'foo\nbar');

    await waitRender();

    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events[events.length - 1].detail.value).toBe('foo\nbar');
  });

  test('pasting multi-line text syncs to the slotted textarea', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host">
        <textarea></textarea>
      </rc-textarea>
    `);

    simulatePaste(getEditor(host), 'alpha\nbeta');

    await waitRender();

    expect(getSlottedTextarea(host).value).toBe('alpha\nbeta');
  });

  test('pasting into editor with existing content inserts at the start (no selection)', async () => {
    const host = await renderTextarea();

    host.value = 'existing';

    await waitRender();

    simulatePaste(getEditor(host), 'new\nlines\n');

    await waitRender();

    expect(host.value).toBe('new\nlines\nexisting');
  });
});

describe('RCTextarea — content language', () => {
  async function mountPlugin(host: RCTextarea): Promise<RCTextareaPluginAPI> {
    let api: RCTextareaPluginAPI | undefined;

    host.usePlugin({
      mount(pluginApi) {
        api = pluginApi;
      },
    });

    await waitRender();

    return api!;
  }

  function setCursor(host: RCTextarea, offset: number): void {
    (host as unknown as { _savedSelection: unknown })._savedSelection = {
      anchorOffset: offset,
      focusOffset: offset,
    };
  }

  /** Whether a line's text sits nearer the editor's left edge than its right. */
  function textLeansLeft(host: RCTextarea, index: number): boolean {
    const $editor = getEditor(host);
    const $line = $editor.querySelectorAll<HTMLElement>('.line').item(index);
    const range = document.createRange();

    range.selectNodeContents($line);

    const text = range.getBoundingClientRect();
    const editor = $editor.getBoundingClientRect();

    return text.left - editor.left < editor.right - text.right;
  }

  test('mirrors lang and spellcheck from the textarea and keeps them current', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" lang="en">
        <textarea aria-label="Notes" lang="ja" spellcheck="true"></textarea>
      </rc-textarea>
    `);
    const $textarea = getSlottedTextarea(host);
    const $editor = getEditor(host);

    expect($editor).toHaveAttribute('lang', 'ja');
    expect($editor.spellcheck).toBe(true);

    $textarea.lang = 'ar';
    $textarea.spellcheck = false;

    await expect.poll(() => $editor.getAttribute('lang')).toBe('ar');
    expect($editor.spellcheck).toBe(false);

    $textarea.removeAttribute('lang');
    $textarea.setAttribute('spellcheck', '');

    await expect.poll(() => $editor.hasAttribute('lang')).toBe(false);
    expect($editor.spellcheck).toBe(true);

    $textarea.removeAttribute('spellcheck');

    await expect.poll(() => $editor.spellcheck).toBe(false);
  });

  test('never copies the host lang, which is the interface language', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" lang="de">
        <textarea aria-label="Notes"></textarea>
      </rc-textarea>
    `);

    expect(getEditor(host)).not.toHaveAttribute('lang');
  });

  test('reruns plugins after content language or direction changes', async () => {
    const host = await renderTextarea();
    const $textarea = getSlottedTextarea(host);
    const update = vi.fn();

    host.usePlugin({ update });
    await waitRender();

    const initialCalls = update.mock.calls.length;

    $textarea.lang = 'ar';
    await expect.poll(() => update.mock.calls.length).toBeGreaterThan(initialCalls);

    const afterLanguage = update.mock.calls.length;

    $textarea.dir = 'rtl';
    await expect.poll(() => update.mock.calls.length).toBeGreaterThan(afterLanguage);
  });

  test.each([
    { dir: 'ltr', value: 'مرحبا', page: 'rtl', expected: 'ltr' },
    { dir: 'rtl', value: 'Hello', page: 'ltr', expected: 'rtl' },
    { dir: 'auto', value: '12 مرحبا', page: 'ltr', expected: 'rtl' },
    { dir: 'auto', value: '12 Hello', page: 'rtl', expected: 'ltr' },
    { dir: 'auto', value: '123', page: 'rtl', expected: 'ltr' },
    { dir: 'auto', value: '', page: 'ltr', expected: 'ltr' },
  ] as const)(
    'resolves textarea dir="$dir" with $value in an $page page to $expected',
    async ({ dir, value, page, expected }) => {
      const host = await renderTextarea(html`
        <div dir=${page}>
          <rc-textarea data-testid="host">
            <textarea aria-label="Notes" dir=${dir}>${value}</textarea>
          </rc-textarea>
        </div>
      `);

      await waitRender();

      expect(getEditor(host)).toHaveAttribute('dir', expected);
      expect(host.shadowRoot!.querySelector('#editor')!.matches(`:dir(${expected})`)).toBe(true);
    },
  );

  test('inherits the host direction when the textarea sets no dir', async () => {
    const host = await renderTextarea(html`
      <div dir="rtl">
        <rc-textarea data-testid="host">
          <textarea aria-label="Notes">Hello</textarea>
        </rc-textarea>
      </div>
    `);

    await waitRender();

    expect(getEditor(host)).not.toHaveAttribute('dir');
    expect(getComputedStyle(getEditor(host)).direction).toBe('rtl');
  });

  test('re-resolves an auto direction on value and page direction changes', async () => {
    const host = await renderTextarea(html`
      <div data-testid="page" dir="ltr">
        <rc-textarea data-testid="host">
          <textarea aria-label="Notes" dir="auto"></textarea>
        </rc-textarea>
      </div>
    `);
    const $editor = getEditor(host);

    await waitRender();
    expect($editor).toHaveAttribute('dir', 'ltr');

    host.parentElement!.dir = 'rtl';

    await expect.poll(() => $editor.getAttribute('dir')).toBe('ltr');

    host.value = 'Hello';

    await expect.poll(() => $editor.getAttribute('dir')).toBe('ltr');

    getSlottedTextarea(host).dir = 'rtl';

    await expect.poll(() => $editor.getAttribute('dir')).toBe('rtl');

    getSlottedTextarea(host).removeAttribute('dir');

    await expect.poll(() => $editor.hasAttribute('dir')).toBe(false);
  });

  test('keeps every line in the base direction by default', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" style="inline-size: 20rem">
        <textarea aria-label="Notes" dir="rtl"></textarea>
      </rc-textarea>
    `);

    host.value = 'Hello\nمرحبا';

    await waitRender();

    expect(textLeansLeft(host, 0)).toBe(false);
    expect(textLeansLeft(host, 1)).toBe(false);
  });

  test.each(['ltr', 'rtl'] as const)(
    'line-direction="auto" aligns each line by its own text in a %s base',
    async (dir) => {
      const host = await renderTextarea(html`
        <rc-textarea data-testid="host" style="inline-size: 20rem" line-direction="auto">
          <textarea aria-label="Notes" dir=${dir}></textarea>
        </rc-textarea>
      `);

      host.value = 'Hello\nمرحبا\n\n123\n  ';

      await waitRender();

      const $lines = getEditor(host).querySelectorAll<HTMLElement>('.line');

      expect(textLeansLeft(host, 0)).toBe(true);
      expect(textLeansLeft(host, 1)).toBe(false);
      expect(textLeansLeft(host, 3)).toBe(dir === 'ltr');

      // Lines without a strong character keep the base direction, which
      // `unicode-bidi: plaintext` alone would turn LTR.
      for (const index of [2, 3, 4]) {
        expect($lines.item(index).classList.contains('line--neutral')).toBe(true);
        expect(getComputedStyle($lines.item(index)).unicodeBidi).not.toBe('plaintext');
      }

      expect(getComputedStyle($lines.item(0)).unicodeBidi).toBe('plaintext');
    },
  );

  test('recognizes Arabic Letter Mark and ignores isolated text in line direction', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" line-direction="auto">
        <textarea aria-label="Notes" dir="rtl"></textarea>
      </rc-textarea>
    `);

    host.value = '\u2067مرحبا\u2069\n\u061C123';
    await waitRender();

    const lines = getEditor(host).querySelectorAll<HTMLElement>('.line');

    expect(lines.item(0).classList.contains('line--neutral')).toBe(true);
    expect(lines.item(1).classList.contains('line--neutral')).toBe(false);
  });

  test('applies a runtime line-direction change and keeps marks across edits', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" style="inline-size: 20rem">
        <textarea aria-label="Notes" dir="rtl"></textarea>
      </rc-textarea>
    `);

    host.value = 'Hello\n';

    await waitRender();
    expect(textLeansLeft(host, 0)).toBe(false);

    host.lineDirection = 'auto';

    await host.updateComplete;
    await waitRender();
    expect(host).toHaveAttribute('line-direction', 'auto');
    expect(textLeansLeft(host, 0)).toBe(true);

    const $lines = (): NodeListOf<HTMLElement> => getEditor(host).querySelectorAll('.line');

    expect($lines().item(1).classList.contains('line--neutral')).toBe(true);

    host.value = 'Hello\nworld';

    await waitRender();
    expect($lines().item(1).classList.contains('line--neutral')).toBe(false);

    host.lineDirection = 'base';

    await host.updateComplete;
    await waitRender();
    expect(textLeansLeft(host, 0)).toBe(false);
    expect($lines().item(0).classList.contains('line--neutral')).toBe(false);
  });

  test('preserves native plain text when composition commits', async () => {
    const host = await renderTextarea(html`
      <form>
        <rc-textarea data-testid="host">
          <textarea name="note" aria-label="Message"></textarea>
        </rc-textarea>
      </form>
    `);
    const $editor = getEditor(host);

    await waitRender();

    const $line = $editor.querySelector<HTMLElement>('.line')!;
    const $text = document.createTextNode('Hello');

    $editor.focus();
    $editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    $line.replaceChildren($text);
    placeCaretAtEnd($editor);
    $editor.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
    $editor.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'Hello' }));

    await waitRender();
    expect($line.firstChild).toBe($text);
    expect(host.value).toBe('Hello');
    expect(getSlottedTextarea(host).value).toBe('Hello');
    expect(new FormData(host.closest('form')!).get('note')).toBe('Hello');
  });

  test('holds line marks and direction until composition ends', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" line-direction="auto">
        <textarea aria-label="Notes" dir="auto"></textarea>
      </rc-textarea>
    `);
    const $editor = getEditor(host);

    await waitRender();
    expect($editor).toHaveAttribute('dir', 'ltr');

    const $line = $editor.querySelector<HTMLElement>('.line')!;

    expect($line.classList.contains('line--neutral')).toBe(true);

    $editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    $line.replaceChildren(document.createTextNode('مرحبا'));
    $editor.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
    host.requestUpdate();

    await waitRender();
    expect($line.classList.contains('line--neutral')).toBe(true);
    expect($editor).toHaveAttribute('dir', 'ltr');

    $editor.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'مرحبا' }));

    await waitRender();
    expect(host.value).toBe('مرحبا');
    expect($editor.querySelector('.line')!.classList.contains('line--neutral')).toBe(false);
    expect($editor).toHaveAttribute('dir', 'rtl');
  });

  test.each([
    { lang: 'en', expected: ['1', '2', '10'] },
    { lang: 'ar-EG', expected: ['١', '٢', '١٠'] },
    { lang: 'ar-EG-u-nu-latn', expected: ['1', '2', '10'] },
  ])('formats line numbers in the interface locale $lang', async ({ lang, expected }) => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" line-numbers lang=${lang}>
        <textarea aria-label="Notes" lang="ar-EG"></textarea>
      </rc-textarea>
    `);

    host.value = Array.from({ length: 10 }, (_, i) => `line ${i}`).join('\n');

    await waitRender();

    const $cells = getGutterCells(host).children;

    expect([$cells[0], $cells[1], $cells[9]].map(($cell) => $cell?.textContent)).toEqual(expected);
  });

  test('re-formats line numbers when the interface locale changes', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host" line-numbers>
        <textarea aria-label="Notes"></textarea>
      </rc-textarea>
    `);

    host.value = 'a\nb';

    await waitRender();
    expect(getGutterCells(host).children[1]?.textContent).toBe('2');

    host.lang = 'ar-EG';

    await expect.poll(() => getGutterCells(host).children[1]?.textContent).toBe('٢');
  });

  test.each([
    { value: 'une crème brûlée', offset: 6, word: 'crème' },
    { value: 'une crème brûlée', offset: 9, word: 'crème' },
    { value: 'une crème brûlée', offset: 10, word: 'brûlée' },
    { value: "don't stop", offset: 2, word: "don't" },
    { value: 'snake_case x', offset: 3, word: 'snake_case' },
    { value: 'قطع البصل', offset: 1, word: 'قطع' },
    { value: 'first\nsecond line', offset: 8, word: 'second' },
    { value: 'a, b', offset: 2, word: null },
  ])('getWordAtCursor finds $word at $offset in $value', async ({ value, offset, word }) => {
    const host = await renderTextarea();
    const api = await mountPlugin(host);

    host.value = value;
    setCursor(host, offset);

    const result = api.getWordAtCursor();

    expect(result?.word ?? null).toBe(word);

    if (result) {
      expect(value.slice(result.from, result.to)).toBe(word);
    }
  });

  test('getWordAtCursor keeps a word the segmenter reports as not word-like', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host">
        <textarea aria-label="Notes" lang="ja"></textarea>
      </rc-textarea>
    `);
    const api = await mountPlugin(host);
    const segment = vi.spyOn(Intl.Segmenter.prototype, 'segment').mockImplementation(
      (input: string) =>
        ({
          containing: () => ({ segment: '玉ねぎ', index: 0, input, isWordLike: false }),
        }) as unknown as Intl.Segments,
    );

    try {
      host.value = '玉ねぎ。';
      setCursor(host, 1);

      expect(api.getWordAtCursor()).toEqual({ word: '玉ねぎ', from: 0, to: 3 });
    } finally {
      segment.mockRestore();
    }
  });

  test('getWordAtCursor scans letters and digits where Intl.Segmenter is missing', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host">
        <textarea aria-label="Notes" lang="x-no-segmenter"></textarea>
      </rc-textarea>
    `);
    const api = await mountPlugin(host);
    const intl = Intl as { Segmenter?: typeof Intl.Segmenter };
    const { Segmenter } = intl;

    intl.Segmenter = undefined;

    try {
      host.value = 'une crème_brûlée 12';
      setCursor(host, 6);

      expect(api.getWordAtCursor()).toEqual({ word: 'crème_brûlée', from: 4, to: 16 });

      setCursor(host, 18);

      expect(api.getWordAtCursor()?.word).toBe('12');
    } finally {
      intl.Segmenter = Segmenter;
    }
  });

  test('exposes content direction, language and line directions to plugins', async () => {
    const host = await renderTextarea(html`
      <rc-textarea data-testid="host">
        <textarea aria-label="Notes" dir="rtl" lang="ar"></textarea>
      </rc-textarea>
    `);
    const api = await mountPlugin(host);

    host.value = 'Hello\nمرحبا\n123';

    await waitRender();

    expect(api.contentDirection).toBe('rtl');
    expect(api.contentLang).toBe('ar');
    expect([1, 2, 3].map((line) => api.lineDirection(line))).toEqual(['rtl', 'rtl', 'rtl']);

    host.lineDirection = 'auto';

    expect([1, 2, 3, 4].map((line) => api.lineDirection(line))).toEqual([
      'ltr',
      'rtl',
      'rtl',
      'rtl',
    ]);

    getSlottedTextarea(host).removeAttribute('lang');
    getSlottedTextarea(host).removeAttribute('dir');

    await expect.poll(() => api.contentDirection).toBe('ltr');
    expect(api.contentLang).toBe('');
  });

  test('isolates widgets so they cannot reorder the text around them', async () => {
    const host = await renderTextarea();

    host.decorations = [
      {
        type: 'widget',
        offset: 6,
        create: () => Object.assign(document.createElement('span'), { textContent: '🔒' }),
      },
    ];

    host.value = '1 Tbsp olive oil';

    await waitRender();

    expect(getComputedStyle(getEditor(host).querySelector('.widget')!).unicodeBidi).toBe('isolate');
  });
});

test('mirrors the native placeholder as the editor aria-placeholder', async () => {
  const screen = render(html`
    <rc-textarea>
      <textarea aria-label="Message" placeholder="Type a message"></textarea>
    </rc-textarea>
  `);
  const host = screen.container.querySelector('rc-textarea')!;

  await host.updateComplete;

  const $editor = host.shadowRoot!.querySelector('#editor')!;

  expect($editor.getAttribute('aria-placeholder')).toBe('Type a message');
});

test('mirrors the native required state as aria-required', async () => {
  const screen = render(html`
    <rc-textarea><textarea aria-label="Message" required></textarea></rc-textarea>
  `);
  const host = screen.container.querySelector('rc-textarea')!;

  await host.updateComplete;

  const $editor = host.shadowRoot!.querySelector('#editor')!;
  const $textarea = host.querySelector('textarea')!;

  expect($editor.getAttribute('aria-required')).toBe('true');

  $textarea.required = false;
  await vi.waitFor(() => expect($editor.hasAttribute('aria-required')).toBe(false));

  $textarea.required = true;
  await vi.waitFor(() => expect($editor.getAttribute('aria-required')).toBe('true'));
});

test('a failed submit moves focus to the editor, so typing is kept', async () => {
  const screen = render(html`
    <form @submit=${(event: Event) => event.preventDefault()}>
      <label for="note">Note</label>
      <rc-textarea data-testid="host"><textarea id="note" required></textarea></rc-textarea>
      <button>Send</button>
    </form>
  `);
  const host = screen.getByTestId('host').element() as RCTextarea;

  await host.updateComplete;
  await waitRender();
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  await vi.waitFor(() => expect(host.shadowRoot!.activeElement).toBe(getEditor(host)));

  await userEvent.keyboard('Hi');
  await waitRender();
  expect(host.value).toBe('Hi');
  expect(getSlottedTextarea(host).value).toBe('Hi');

  // Moving the element disconnects and reconnects it.
  host.parentElement!.prepend(host);
  await waitRender();
  (document.activeElement as HTMLElement).blur();
  await userEvent.click(screen.getByText('Note', { exact: true }));
  expect(host.shadowRoot!.activeElement).toBe(getEditor(host));
});

test('stays marked invalid after a failed submit only until the value is valid', async () => {
  const host = await renderTextarea(html`
    <rc-textarea data-testid="host">
      <textarea aria-label="Notes" required></textarea>
    </rc-textarea>
  `);
  const $editor = getEditor(host);
  const $textarea = getSlottedTextarea(host);

  await waitRender();
  expect($editor.hasAttribute('aria-invalid')).toBe(false);

  $textarea.checkValidity();
  expect($editor.getAttribute('aria-invalid')).toBe('true');

  await userEvent.click($editor);
  await userEvent.keyboard('a');
  expect($editor.hasAttribute('aria-invalid')).toBe(false);

  // Emptying the field again waits for the next submit, as native controls do.
  await userEvent.keyboard('{Backspace}');
  await waitRender();
  expect($editor.hasAttribute('aria-invalid')).toBe(false);

  $textarea.checkValidity();
  host.value = 'From the app';
  expect($editor.hasAttribute('aria-invalid')).toBe(false);

  host.value = '';
  $textarea.checkValidity();
  $textarea.required = false;
  await vi.waitFor(() => expect($editor.hasAttribute('aria-invalid')).toBe(false));
});

test('composed text clears a failed submit before the composition ends', async () => {
  const host = await renderTextarea(html`
    <rc-textarea data-testid="host">
      <textarea aria-label="Notes" required></textarea>
    </rc-textarea>
  `);
  const $editor = getEditor(host);
  const $textarea = getSlottedTextarea(host);
  const onInput = vi.fn();

  const compose = (text: string) => {
    $editor.querySelector('.line')!.replaceChildren(document.createTextNode(text));
    $editor.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
  };

  await waitRender();
  $textarea.addEventListener('input', onInput);
  $textarea.checkValidity();
  $editor.focus();
  $editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));

  compose('H');
  expect($editor.hasAttribute('aria-invalid')).toBe(false);
  expect($textarea.validity.valid).toBe(true);
  expect(host.value).toBe('');
  expect(onInput).not.toHaveBeenCalled();

  // A canceled composition leaves nothing behind to submit.
  compose('');
  $editor.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '' }));
  expect($textarea.value).toBe('');
  expect($editor.getAttribute('aria-invalid')).toBe('true');
});

test('after a failed submit the committed composition respects custom validity', async () => {
  const host = await renderTextarea(html`
    <rc-textarea data-testid="host">
      <textarea aria-label="Notes" required></textarea>
    </rc-textarea>
  `);
  const $editor = getEditor(host);
  const $textarea = getSlottedTextarea(host);

  await waitRender();
  $textarea.checkValidity();

  $textarea.addEventListener('input', () => {
    $textarea.setCustomValidity($textarea.value.length < 2 ? 'Too short' : '');
  });

  $editor.focus();

  for (const text of ['H', 'Hi']) {
    $editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    $editor.querySelector('.line')!.replaceChildren(document.createTextNode(text));
    $editor.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
    $editor.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: text }));
    await host.updateComplete;
    await waitRender();
    expect(host.value).toBe(text);
    expect($textarea.validity.customError).toBe(text === 'H');
    expect($editor.getAttribute('aria-invalid')).toBe(text === 'H' ? 'true' : null);
  }
});

test('a custom error keeps the invalid mark until an input listener clears it', async () => {
  const host = await renderTextarea();
  const $editor = getEditor(host);
  const $textarea = getSlottedTextarea(host);

  await waitRender();
  $textarea.setCustomValidity('Too short');
  $textarea.checkValidity();

  $textarea.addEventListener('input', () => {
    $textarea.setCustomValidity($textarea.value.length < 2 ? 'Too short' : '');
  });

  await userEvent.click($editor);
  await userEvent.keyboard('a');
  expect($editor.getAttribute('aria-invalid')).toBe('true');

  await userEvent.keyboard('b');
  expect($editor.hasAttribute('aria-invalid')).toBe(false);
});

test('hides the caret line of an empty editor from screen readers until text arrives', async () => {
  const host = await renderTextarea();
  const $editor = getEditor(host);
  const hidden = () => $editor.querySelectorAll('.line[aria-hidden]').length;

  await waitRender();
  expect(hidden()).toBe(1);

  await userEvent.click($editor);
  await userEvent.keyboard('a');
  await waitRender();
  expect(host.value).toBe('a');
  expect(hidden()).toBe(0);

  await userEvent.keyboard('{Backspace}');
  await waitRender();
  expect(host.value).toBe('');
  expect(hidden()).toBe(1);

  // Composed text sits in the line before the editor renders it.
  $editor.dispatchEvent(
    new InputEvent('beforeinput', { bubbles: true, inputType: 'insertCompositionText', data: 'b' }),
  );

  expect(hidden()).toBe(0);

  host.value = '\n';
  await waitRender();
  expect(hidden()).toBe(0);
});

test('mirrors the native textarea typography when no theme sets the font family', async () => {
  const screen = render(html`
    <rc-textarea>
      <textarea
        aria-label="Notes"
        style="font: 600 20px / 30px serif; letter-spacing: 2px"
      ></textarea>
    </rc-textarea>
  `);
  const host = screen.container.querySelector('rc-textarea')!;

  await host.updateComplete;

  const editor = host.shadowRoot!.querySelector<HTMLElement>('#editor')!;

  expect(editor.style.fontFamily).toBe('serif');
  expect(editor.style.fontSize).toBe('20px');
  expect(editor.style.lineHeight).toBe('30px');
  expect(editor.style.letterSpacing).toBe('2px');
});

test('leaves editor typography to the theme when it sets the font family', async () => {
  const screen = render(html`
    <rc-textarea style="--rc-textarea-font-family: monospace">
      <textarea aria-label="Notes" style="font-family: serif"></textarea>
    </rc-textarea>
  `);
  const host = screen.container.querySelector('rc-textarea')!;

  await host.updateComplete;

  expect(host.shadowRoot!.querySelector<HTMLElement>('#editor')!.style.fontFamily).toBe('');
});

test('the caret follows the editor color token when no caret override is set', async () => {
  const screen = render(html`
    <rc-textarea style="--rc-textarea-color: rgb(20, 30, 40)">
      <textarea aria-label="Notes">A note</textarea>
    </rc-textarea>
  `);
  const $textarea = screen.container.querySelector('rc-textarea')!;

  await $textarea.updateComplete;

  const $editor = $textarea.shadowRoot?.querySelector('#editor');

  expect($editor && getComputedStyle($editor).caretColor).toBe('rgb(20, 30, 40)');
});

test('every failed submit moves focus, unless an earlier field is invalid', async () => {
  const screen = render(html`
    <form @submit=${(event: Event) => event.preventDefault()}>
      <input aria-label="Name" required value="Ada" />
      <rc-textarea><textarea aria-label="Note" required></textarea></rc-textarea>
      <!-- Firefox opens its message below the field, where it would cover the button. -->
      <button type="submit" style="margin-block-start: 200px"><span>Send</span></button>
    </form>
  `);
  const host = screen.container.querySelector('rc-textarea')!;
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
