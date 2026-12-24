import { html } from 'lit';
import { expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-lit';

import { expectNoA11yViolations } from '../../../test-helpers/a11y.js';
import { waitForTransitionTo } from '../../../test-helpers/transitions.js';
import './define.js';
import type { RCBottomSheet } from './rc-bottom-sheet.js';

function firePointerEvent(target: Element, type: string, init: PointerEventInit = {}) {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      ...init,
    }),
  );
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function renderSheet() {
  return render(html`
    <rc-bottom-sheet data-testid="host">
      <dialog aria-labelledby="sheet-title">
        <h2 id="sheet-title">Filter recipes</h2>
        <button value="done" formmethod="dialog">Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
}

test('rc-bottom-sheet fades in and out through CSS alone, with no JavaScript gating the timing', async () => {
  const screen = renderSheet();
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;

  expect(getComputedStyle($dialog).opacity).toBe('0');
  expect(getComputedStyle($dialog).transitionDuration).not.toBe('0s');

  $host.showModal();
  expect($host.open).toBe(true);

  await waitForTransitionTo($dialog, 'opacity', '1');

  $host.close();
  expect($host.open).toBe(false);

  await waitForTransitionTo($dialog, 'opacity', '0');
});

test('rc-bottom-sheet entrance does not shift measured geometry, unlike a slide transform would', async () => {
  const screen = renderSheet();
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;

  $host.showModal();

  const immediately = $dialog.getBoundingClientRect();

  await wait(250);

  const settled = $dialog.getBoundingClientRect();

  expect(Math.round(immediately.top)).toBe(Math.round(settled.top));
  expect(Math.round(immediately.height)).toBe(Math.round(settled.height));

  $host.close();
});

test('rc-bottom-sheet defaults and inherited dialog lifecycle integrate through the native child', async () => {
  const screen = renderSheet();
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;
  const toggleSpy = vi.fn();

  await $host.updateComplete;
  $host.addEventListener('rc-dialog-toggle', toggleSpy);

  expect($host.closedBy).toBe('any');
  expect($host.querySelector('dialog')?.getAttribute('closedby')).toBe('any');
  expect($host.resize).toBe('vertical');
  expect($host.resizeOrigin).toBe('top');
  expect($host.resizeHandle).toBe('[data-rc-bottom-sheet-handle]');
  expect($host.swipeDismiss).toBe(true);
  expect($host.swipeVelocity).toBe(500);
  expect($host.querySelector('dialog')).toBeInstanceOf(HTMLDialogElement);

  $host.showModal();
  expect($host.open).toBe(true);
  expect(toggleSpy).toHaveBeenCalledTimes(1);
  expect(toggleSpy.mock.calls[0][0].detail).toEqual({ open: true, returnValue: '' });

  $host.close('done');
  await vi.waitFor(() => expect(toggleSpy).toHaveBeenCalledTimes(2));

  expect($host.open).toBe(false);
  expect($host.returnValue).toBe('done');
  expect(toggleSpy.mock.calls[1][0].detail).toEqual({ open: false, returnValue: 'done' });
});

test('un-themed sheets dock to the viewport block-end by default', async () => {
  const screen = renderSheet();
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.showModal();

  const $dialog = $host.querySelector('dialog')!;
  const styles = getComputedStyle($dialog);
  const rect = $dialog.getBoundingClientRect();

  expect(styles.position).toBe('fixed');
  expect(styles.insetBlockEnd).toBe('0px');
  expect(styles.insetInlineStart).toBe('0px');
  expect(styles.insetInlineEnd).toBe('0px');
  expect(Math.round(rect.bottom)).toBe(window.innerHeight);

  $host.close();
});

test('absolute non-modal sheets can dock to a positioned parent', async () => {
  const screen = render(html`
    <div data-testid="container" style="position: relative; inline-size: 24rem; block-size: 20rem;">
      <rc-bottom-sheet data-testid="host" style="--rc-bottom-sheet-position: absolute">
        <dialog aria-label="Filters">Filters</dialog>
      </rc-bottom-sheet>
    </div>
  `);
  const $container = await screen.getByTestId('container').element();
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog')!;

  expect(getComputedStyle($dialog).position).toBe('absolute');

  expect(Math.round($dialog.getBoundingClientRect().bottom)).toBe(
    Math.round($container.getBoundingClientRect().bottom),
  );

  $host.close();
});

test('resolves var() and calc() snap points in the sheet context at snap time', async () => {
  const screen = render(html`
    <div data-testid="context" style="--peek: 90px;">
      <rc-bottom-sheet
        data-testid="host"
        snap-points="var(--peek, 40px) calc(100px + 2rem) nonsense 300px"
      >
        <dialog aria-label="Details">Details</dialog>
      </rc-bottom-sheet>
    </div>
  `);
  const $context = (await screen.getByTestId('context').element()) as HTMLElement;
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;
  const $dialog = $host.querySelector('dialog');

  if (!$dialog) {
    throw new Error('Expected the sheet dialog to render.');
  }

  const height = () => Math.round($dialog.getBoundingClientRect().height);

  await $host.updateComplete;
  $host.show();

  $host.snapTo(0, 'instant');
  expect(height()).toBe(90);

  $host.snapTo(1, 'instant');
  expect(height()).toBe(132);

  // The invalid entry is dropped, so the last point is index 2.
  $host.snapTo(2, 'instant');
  expect(height()).toBe(300);

  // The inherited custom property is read again at its current value.
  $context.style.setProperty('--peek', '110px');
  $host.snapTo(0, 'instant');
  expect(height()).toBe(110);

  expect([...$host.children]).toEqual([$dialog]);

  $host.close();
});

test('resolves functional snap-point heights in vertical writing modes', async () => {
  const screen = render(html`
    <div style="writing-mode: vertical-rl; --peek: 90px;">
      <rc-bottom-sheet data-testid="host" snap-points="var(--peek) calc(100px + 2rem)">
        <dialog aria-label="Details">Details</dialog>
      </rc-bottom-sheet>
    </div>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;
  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;

  await $host.updateComplete;
  $host.show();

  $host.snapTo(0, 'instant');
  expect(Math.round($dialog.getBoundingClientRect().height)).toBe(90);

  $host.snapTo(1, 'instant');
  expect(Math.round($dialog.getBoundingClientRect().height)).toBe(132);

  $host.close();
});

test('keeps percentages inside calc() viewport-relative under transformed ancestors', async () => {
  const screen = render(html`
    <div style="width: 400px; height: 300px; transform: translateZ(0);">
      <rc-bottom-sheet data-testid="host" snap-points="calc(50% - 10px)">
        <dialog aria-label="Details">Details</dialog>
      </rc-bottom-sheet>
    </div>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;
  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;

  await $host.updateComplete;
  $host.show();
  $host.snapTo(0, 'instant');

  expect(Math.round($dialog.getBoundingClientRect().height)).toBe(
    Math.round(window.innerHeight / 2 - 10),
  );

  $host.close();
});

test('reads a snap duration expressed in seconds as milliseconds', async () => {
  const screen = render(html`
    <rc-bottom-sheet data-testid="host" snap-points="120px 320px">
      <dialog aria-label="Details" style="--rc-bottom-sheet-snap-duration: .25s;">Details</dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();
  $host.snapTo(0, 'instant');
  $host.snapTo(1);

  // The snap animation, not rc-dialog's own entrance animation.
  const animation = $host
    .querySelector('dialog')
    ?.getAnimations()
    .find((candidate) =>
      (candidate.effect as KeyframeEffect | null)
        ?.getKeyframes()
        .some((keyframe) => 'height' in keyframe),
    );

  expect(animation?.effect?.getTiming().duration).toBe(250);

  $host.close();
});

test('snapTo keeps a fixed sheet docked inside a layout-containing ancestor', async () => {
  const resizeStartSpy = vi.fn();
  const screen = render(html`
    <div data-testid="container" style="position: fixed; inset: 6rem 1rem 2rem; contain: layout;">
      <rc-bottom-sheet
        data-testid="host"
        snap-points="132px 320px"
        @rc-bottom-sheet-resize-start=${resizeStartSpy}
      >
        <dialog
          aria-label="Nutrition"
          style="inset-block-end: 0; margin: 0; --rc-bottom-sheet-snap-duration: 50ms;"
        >
          Nutrition
          <button type="button" data-rc-bottom-sheet-handle>Resize sheet</button>
        </dialog>
      </rc-bottom-sheet>
    </div>
  `);
  const $container = await screen.getByTestId('container').element();
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  $host.snapTo(0, 'instant');

  const $dialog = $host.querySelector('dialog');
  const $handle = $host.querySelector('[data-rc-bottom-sheet-handle]');

  expect($dialog).not.toBeNull();
  expect($handle).not.toBeNull();

  if (!$dialog || !$handle) {
    throw new Error('Expected the nutrition dialog and resize handle to render.');
  }

  expect(Math.round($dialog.getBoundingClientRect().height)).toBe(132);

  expect(Math.round($dialog.getBoundingClientRect().bottom)).toBe(
    Math.round($container.getBoundingClientRect().bottom),
  );

  const peek = $dialog.getBoundingClientRect();

  firePointerEvent($handle, 'pointerdown', { clientY: peek.top });

  expect(resizeStartSpy).not.toHaveBeenCalled();

  expect(Math.round($dialog.getBoundingClientRect().top)).toBe(Math.round(peek.top));

  expect(Math.round($dialog.getBoundingClientRect().bottom)).toBe(Math.round(peek.bottom));

  firePointerEvent($handle, 'pointermove', { clientY: peek.top + 1 });

  expect(resizeStartSpy).not.toHaveBeenCalled();

  expect(Math.round($dialog.getBoundingClientRect().bottom)).toBe(Math.round(peek.bottom));

  firePointerEvent($handle, 'pointermove', { clientY: peek.top - 12 });

  expect(resizeStartSpy).toHaveBeenCalledTimes(1);

  expect(resizeStartSpy.mock.calls[0][0].detail).toEqual({
    height: 132,
    inputType: 'pointer',
  });

  expect(Math.round($dialog.getBoundingClientRect().bottom)).toBe(Math.round(peek.bottom));

  firePointerEvent($handle, 'pointerup', { clientY: peek.top - 12 });
  $host.snapTo(1);

  await vi.waitFor(() => {
    expect(Math.round($dialog.getBoundingClientRect().height)).toBe(320);
  });

  expect(Math.round($dialog.getBoundingClientRect().height)).toBe(320);

  expect(Math.round($dialog.getBoundingClientRect().bottom)).toBe(
    Math.round($container.getBoundingClientRect().bottom),
  );

  const expanded = $dialog.getBoundingClientRect();

  firePointerEvent($handle, 'pointerdown', { clientY: expanded.top });

  expect(Math.round($dialog.getBoundingClientRect().top)).toBe(Math.round(expanded.top));

  expect(Math.round($dialog.getBoundingClientRect().bottom)).toBe(Math.round(expanded.bottom));

  firePointerEvent($handle, 'pointermove', { clientY: expanded.top + 12 });

  expect(Math.round($dialog.getBoundingClientRect().bottom)).toBe(Math.round(expanded.bottom));

  firePointerEvent($handle, 'pointerup', { clientY: expanded.top + 12 });
  $host.snapTo(0);

  await vi.waitFor(() => {
    expect(Math.round($dialog.getBoundingClientRect().height)).toBe(132);
  });

  expect(Math.round($dialog.getBoundingClientRect().bottom)).toBe(
    Math.round($container.getBoundingClientRect().bottom),
  );

  $host.close();
});

test('gives an un-themed drag handle a large target around the centered visual indicator', async () => {
  const screen = render(html`
    <rc-bottom-sheet data-testid="host">
      <dialog aria-label="Filters">
        <button type="button" data-rc-bottom-sheet-handle aria-label="Resize sheet"></button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.showModal();

  const $dialog = $host.querySelector('dialog')!;
  const $handle = $host.querySelector<HTMLElement>('[data-rc-bottom-sheet-handle]')!;
  const dialogRect = $dialog.getBoundingClientRect();
  const handleRect = $handle.getBoundingClientRect();
  const styles = getComputedStyle($handle);
  const indicatorStyles = getComputedStyle($handle, '::before');

  expect(handleRect.width).toBeGreaterThanOrEqual(44);
  expect(handleRect.height).toBe(48);

  expect(Math.round(handleRect.left + handleRect.width / 2)).toBe(
    Math.round(dialogRect.left + dialogRect.width / 2),
  );

  expect(indicatorStyles.width).toBe('32px');
  expect(indicatorStyles.height).toBe('4px');
  expect(indicatorStyles.borderRadius).toBe('999px');
  expect(styles.cursor).toBe('n-resize');
  expect(styles.touchAction).toBe('none');

  $host.close();
});

test('a sheet without a handle shows a keyboard grip at its top edge, last in tab order', async () => {
  const screen = renderSheet();
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;
  const $dialog = $host.querySelector('dialog')!;

  $host.showModal();
  await waitForTransitionTo($dialog, 'opacity', '1');
  await vi.waitFor(() => expect($dialog.querySelector('[data-rc-resize-corner]')).not.toBeNull());

  const $grip = $dialog.querySelector<HTMLElement>('[data-rc-resize-corner]')!;
  const indicator = () => getComputedStyle($grip, '::before').content;

  expect(indicator()).toBe('none');
  $dialog.querySelector<HTMLElement>('button[value="done"]')!.focus();
  await userEvent.tab();
  expect(document.activeElement).toBe($grip);
  expect(indicator()).toBe('""');

  const box = $dialog.getBoundingClientRect();
  const grip = $grip.getBoundingClientRect();

  expect(grip.top - box.top).toBeLessThan(4);
  expect(grip.left + grip.width / 2).toBeCloseTo(box.left + box.width / 2, 0);

  await userEvent.keyboard('{ArrowUp}');
  expect($dialog.getBoundingClientRect().height).toBeGreaterThan(box.height);
  expect($dialog.getBoundingClientRect().bottom).toBeCloseTo(box.bottom, 0);
  await expectNoA11yViolations($host);
});

test('Enter, Space and a tap on the grip step through the snap points', async () => {
  const snapSpy = vi.fn();
  const screen = render(html`
    <rc-bottom-sheet
      data-testid="host"
      snap-points="150px 250px 350px"
      @rc-bottom-sheet-snap=${snapSpy}
    >
      <dialog aria-label="Filters"><p>Filters</p></dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;
  const $dialog = $host.querySelector('dialog')!;

  await $host.updateComplete;
  $host.show();
  $host.snapTo(0, 'instant');
  await vi.waitFor(() => expect($dialog.querySelector('[data-rc-resize-corner]')).not.toBeNull());

  const $grip = $dialog.querySelector<HTMLElement>('[data-rc-resize-corner]')!;

  $grip.focus();
  await userEvent.keyboard('{Enter}');
  await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(250));

  await vi.waitFor(() =>
    expect(snapSpy.mock.calls.at(-1)?.[0].detail).toEqual({
      index: 1,
      height: 250,
      trigger: 'activate',
    }),
  );

  await userEvent.keyboard(' ');
  await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(350));

  await userEvent.click($grip);
  await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(250));

  $host.close();
});

test('rc-bottom-sheet has no automated accessibility violations while open', async () => {
  const screen = renderSheet();
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;

  $host.showModal();
  await $host.updateComplete;

  await expectNoA11yViolations($host);

  $host.close();
});

test('authored bottom-sheet handle resizes vertically from the top edge', async () => {
  const screen = render(html`
    <rc-bottom-sheet data-testid="host">
      <dialog
        aria-labelledby="sheet-title"
        style="position: fixed; left: 100px; top: 240px; width: 360px; height: 320px; margin: 0;"
      >
        <h2 id="sheet-title">Filter recipes</h2>
        <button
          type="button"
          data-rc-bottom-sheet-handle
          data-rc-dialog-resize-axis="y"
          data-rc-dialog-resize-origin="top"
        >
          Resize sheet
        </button>
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;
  const $handle = $host.querySelector('[data-rc-bottom-sheet-handle]') as HTMLButtonElement;
  const start = $dialog.getBoundingClientRect();

  firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top });
  firePointerEvent($handle, 'pointermove', { clientX: start.left + 20, clientY: start.top - 48 });
  firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top - 48 });

  const resized = $dialog.getBoundingClientRect();

  expect(Math.round(resized.height)).toBe(Math.round(start.height + 48));
  expect(Math.round(resized.bottom)).toBe(Math.round(start.bottom));

  $host.close();
});

test('snap-points resolves once and snaps to the nearest height on resize release', async () => {
  const screen = render(html`
    <rc-bottom-sheet data-testid="host" snap-points="calc(200px) calc(320px) calc(460px)">
      <dialog
        aria-labelledby="sheet-title"
        style="position: fixed; left: 100px; top: 240px; width: 360px; height: 280px; margin: 0;"
      >
        <h2 id="sheet-title">Filter recipes</h2>
        <button type="button" data-rc-bottom-sheet-handle>Resize sheet</button>
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;
  const $handle = $host.querySelector('[data-rc-bottom-sheet-handle]') as HTMLButtonElement;
  const appendSpy = vi.spyOn($host, 'append');
  const start = $dialog.getBoundingClientRect();

  firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top });
  firePointerEvent($handle, 'pointermove', { clientX: start.left + 20, clientY: start.top - 52 });
  firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top - 52 });

  expect(appendSpy).toHaveBeenCalledTimes(1);

  // The settle now animates rather than applying instantly.
  await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(320));

  $host.close();
});

test('downward swipe past the threshold requests sheet close by default', async () => {
  const screen = render(html`
    <rc-bottom-sheet data-testid="host">
      <dialog
        aria-labelledby="sheet-title"
        style="position: fixed; left: 100px; top: 180px; width: 360px; height: 360px; margin: 0;"
      >
        <h2 id="sheet-title">Filter recipes</h2>
        <button type="button" data-rc-bottom-sheet-handle>Resize sheet</button>
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.showModal();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;
  const $handle = $host.querySelector('[data-rc-bottom-sheet-handle]') as HTMLButtonElement;
  const start = $dialog.getBoundingClientRect();

  firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top });
  firePointerEvent($handle, 'pointermove', { clientX: start.left + 20, clientY: start.top + 120 });
  firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top + 120 });

  await vi.waitFor(() => expect($host.open).toBe(false));
});

test('swipe-dismiss=false prevents downward resize release from closing', async () => {
  const screen = render(html`
    <rc-bottom-sheet data-testid="host" .swipeDismiss=${false}>
      <dialog
        aria-labelledby="sheet-title"
        style="position: fixed; left: 100px; top: 180px; width: 360px; height: 360px; margin: 0;"
      >
        <h2 id="sheet-title">Filter recipes</h2>
        <button type="button" data-rc-bottom-sheet-handle>Resize sheet</button>
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.showModal();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;
  const $handle = $host.querySelector('[data-rc-bottom-sheet-handle]') as HTMLButtonElement;
  const start = $dialog.getBoundingClientRect();

  firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top });
  firePointerEvent($handle, 'pointermove', { clientX: start.left + 20, clientY: start.top + 120 });
  firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top + 120 });

  expect($host.open).toBe(true);

  $host.close();
});

test('a slow drag release settles to the nearest point gradually, not instantly', async () => {
  const screen = render(html`
    <rc-bottom-sheet data-testid="host" snap-points="200px 320px 460px">
      <dialog
        aria-labelledby="sheet-title"
        style="position: fixed; left: 100px; top: 240px; width: 360px; height: 280px; margin: 0;"
      >
        <h2 id="sheet-title">Filter recipes</h2>
        <button type="button" data-rc-bottom-sheet-handle>Resize sheet</button>
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;
  const $handle = $host.querySelector('[data-rc-bottom-sheet-handle]') as HTMLButtonElement;
  const start = $dialog.getBoundingClientRect();

  firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top });
  await wait(500);
  // Slow: 80px over ~500ms is ~160px/s, far below the default 500px/s swipe threshold.
  // Releasing at 360px keeps the sheet between the 320px and 460px snap points.
  firePointerEvent($handle, 'pointermove', { clientX: start.left + 20, clientY: start.top - 80 });
  firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top - 80 });

  // Sampled mid-animation: neither the pre-drag start nor the settled target,
  // proving the settle is an animated transition rather than an instant jump.
  await wait(60);

  const midHeight = $dialog.getBoundingClientRect().height;

  expect(midHeight).toBeGreaterThan(320);
  expect(midHeight).toBeLessThan(360);

  await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(320));

  $host.close();
});

test('a fast upward swipe steps to the next snap point above the release height', async () => {
  const screen = render(html`
    <rc-bottom-sheet data-testid="host" snap-points="200px 320px 460px">
      <dialog
        aria-labelledby="sheet-title"
        style="position: fixed; left: 100px; top: 320px; width: 360px; height: 200px; margin: 0;"
      >
        <h2 id="sheet-title">Filter recipes</h2>
        <button type="button" data-rc-bottom-sheet-handle>Resize sheet</button>
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;
  const $handle = $host.querySelector('[data-rc-bottom-sheet-handle]') as HTMLButtonElement;
  const start = $dialog.getBoundingClientRect();

  firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top });
  await wait(20);
  // Fast: 40px in ~20ms is ~2000px/s, well past the 500px/s threshold. The
  // release at 240px lands nearest the 200px point it started from; the
  // swipe overrides that and steps to the next point up, as Material's
  // Android sheet steps from collapsed to half-expanded, not to the top.
  firePointerEvent($handle, 'pointermove', { clientX: start.left + 20, clientY: start.top - 40 });
  firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top - 40 });

  await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(320));

  $host.close();
});

test('a fast downward swipe steps to the next snap point below the release height', async () => {
  const snapSpy = vi.fn();
  const screen = render(html`
    <rc-bottom-sheet
      data-testid="host"
      snap-points="200px 320px 460px"
      .swipeDismiss=${false}
      @rc-bottom-sheet-snap=${snapSpy}
    >
      <dialog
        aria-labelledby="sheet-title"
        style="position: fixed; left: 100px; top: 100px; width: 360px; height: 420px; margin: 0;"
      >
        <h2 id="sheet-title">Filter recipes</h2>
        <button type="button" data-rc-bottom-sheet-handle>Resize sheet</button>
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;
  const $handle = $host.querySelector('[data-rc-bottom-sheet-handle]') as HTMLButtonElement;
  const start = $dialog.getBoundingClientRect();

  firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top });
  await wait(20);
  // The release at 380px lands nearest the 460px point; the fast downward
  // swipe overrides that and steps to the next point down, not the lowest.
  firePointerEvent($handle, 'pointermove', { clientX: start.left + 20, clientY: start.top + 40 });
  firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top + 40 });

  expect(snapSpy).not.toHaveBeenCalled();

  await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(320));
  await vi.waitFor(() => expect(snapSpy).toHaveBeenCalledTimes(1));
  expect(snapSpy.mock.calls[0][0].detail).toEqual({ index: 1, height: 320, trigger: 'drag' });

  $host.close();
});

test.runIf('currentCSSZoom' in Element.prototype)(
  'percentage snap points resolve under a zoom when the host has no box',
  async () => {
    const screen = render(html`
      <div style="zoom: 0.7">
        <rc-bottom-sheet data-testid="host" snap-points="40%" style="display: contents">
          <dialog aria-label="Zoomed sheet"><button>Done</button></dialog>
        </rc-bottom-sheet>
      </div>
    `);
    const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

    await $host.updateComplete;
    $host.show();
    $host.snapTo(0, 'instant');

    const $dialog = $host.querySelector('dialog') as HTMLDialogElement;

    // A percentage is of the viewport on screen, whatever the ancestor zoom;
    // a display: contents host reports no zoom, so it is read from the dialog.
    // (40% stays under the default 70dvh cap, which the zoom scales.)
    expect($dialog.getBoundingClientRect().height).toBeCloseTo(window.innerHeight * 0.4, 0);

    $host.close();
  },
);

test('snapTo() before the inner dialog is attached applies when the sheet opens', async () => {
  const snapSpy = vi.fn();
  const $host = document.createElement('rc-bottom-sheet') as RCBottomSheet;

  // A framework ref runs once the host exists, before its children are added.
  $host.setAttribute('snap-points', '120px 320px');
  $host.addEventListener('rc-bottom-sheet-snap', snapSpy);
  document.body.append($host);
  $host.snapTo(0, 'instant');

  const $dialog = document.createElement('dialog');

  $dialog.setAttribute('aria-label', 'Ingredients');
  $dialog.innerHTML = '<button>Done</button><p style="block-size: 480px">Long content</p>';
  $host.append($dialog);
  $host.modal = false;
  $host.open = true;

  try {
    await vi.waitFor(() => expect($dialog.open).toBe(true));
    await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(120));
    expect(snapSpy.mock.calls.at(-1)?.[0].detail).toMatchObject({ index: 0, trigger: 'api' });
  } finally {
    $host.remove();
  }
});

test('a non-modal closed-by="none" sheet stays visible and snaps without the native open state', async () => {
  const $host = document.createElement('rc-bottom-sheet') as RCBottomSheet;

  $host.setAttribute('snap-points', '120px 320px');
  $host.setAttribute('closed-by', 'none');

  const $dialog = document.createElement('dialog');

  $dialog.setAttribute('aria-label', 'Nutrition');
  $dialog.innerHTML = '<button>Details</button><p style="block-size: 480px">Long content</p>';
  $host.append($dialog);
  $host.modal = false;
  $host.open = true;
  document.body.append($host);

  try {
    await $host.updateComplete;
    expect($host.open).toBe(true);
    expect($dialog.open).toBe(false);

    $host.snapTo(0, 'instant');
    await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(120));

    $host.snapTo(1, 'instant');
    await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(320));

    $host.open = false;
    expect($host.open).toBe(false);
  } finally {
    $host.remove();
  }
});

function createPersistentSheet(closedBy = 'closerequest', snapPoints = '120px 320px') {
  const $host = document.createElement('rc-bottom-sheet') as RCBottomSheet;

  if (snapPoints) {
    $host.setAttribute('snap-points', snapPoints);
  }

  $host.setAttribute('closed-by', closedBy);
  $host.persistent = true;

  const $dialog = document.createElement('dialog');

  $dialog.setAttribute('aria-label', 'Nutrition');

  $dialog.innerHTML =
    '<button type="button" data-rc-bottom-sheet-handle>Resize</button>' +
    '<button>Details</button><p style="block-size: 480px">Long content</p>';

  $host.append($dialog);
  $host.open = true;
  document.body.append($host);

  return { $host, $dialog };
}

test('a persistent sheet is an open <dialog> only while expanded, and a close request collapses it', async () => {
  const { $host, $dialog } = createPersistentSheet();
  const snapSpy = vi.fn();
  const toggleSpy = vi.fn();
  const closeSpy = vi.fn();

  $host.addEventListener('rc-bottom-sheet-snap', snapSpy);
  $host.addEventListener('rc-dialog-toggle', toggleSpy);
  $host.addEventListener('rc-dialog-close', closeSpy);

  try {
    await $host.updateComplete;
    $host.snapTo(0, 'instant');
    await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(120));

    // Collapsed: on screen, but no open <dialog> to capture back or Escape.
    expect($host.open).toBe(true);
    expect($dialog.open).toBe(false);

    $host.snapTo(1, 'instant');
    await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(320));
    expect($dialog.open).toBe(true);
    expect($dialog.matches(':modal')).toBe(false);

    // A native close request, as from the back button, collapses the sheet.
    $dialog.close();
    await vi.waitFor(() =>
      expect(snapSpy.mock.calls.at(-1)?.[0].detail.trigger).toBe('close-request'),
    );
    await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(120));

    expect($host.open).toBe(true);
    expect($dialog.open).toBe(false);
    expect(getComputedStyle($dialog).display).toBe('block');
    expect(toggleSpy).not.toHaveBeenCalled();
    expect(closeSpy).not.toHaveBeenCalled();
  } finally {
    $host.remove();
  }
});

test('expanding a persistent sheet keeps focus on its handle so it keeps stepping', async () => {
  const { $host, $dialog } = createPersistentSheet('closerequest', '120px 320px 460px');
  const snapSpy = vi.fn();

  $host.addEventListener('rc-bottom-sheet-snap', snapSpy);

  try {
    await $host.updateComplete;
    $host.snapTo(0, 'instant');
    await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(120));

    const $handle = $dialog.querySelector<HTMLButtonElement>('[data-rc-bottom-sheet-handle]')!;

    $handle.focus();

    // The first step opens the <dialog> natively; show() must not take focus.
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect(snapSpy.mock.calls.at(-1)?.[0].detail.index).toBe(1));
    expect($dialog.open).toBe(true);
    expect(document.activeElement).toBe($handle);

    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect(snapSpy.mock.calls.at(-1)?.[0].detail.index).toBe(2));
    expect(document.activeElement).toBe($handle);
  } finally {
    $host.remove();
  }
});

test('requestClose() collapses a persistent sheet, while close() hides it', async () => {
  const { $host, $dialog } = createPersistentSheet();
  const snapSpy = vi.fn();
  const closeSpy = vi.fn();

  $host.addEventListener('rc-bottom-sheet-snap', snapSpy);
  $host.addEventListener('rc-dialog-close', closeSpy);

  try {
    await $host.updateComplete;
    $host.snapTo(1, 'instant');
    await vi.waitFor(() => expect($dialog.open).toBe(true));

    $host.requestClose();

    await vi.waitFor(() =>
      expect(snapSpy.mock.calls.at(-1)?.[0].detail).toMatchObject({
        index: 0,
        trigger: 'close-request',
      }),
    );

    expect($host.open).toBe(true);
    expect($dialog.open).toBe(false);
    expect($host.matches(':state(detached)')).toBe(true);

    $host.close();
    await $host.updateComplete;
    expect($host.open).toBe(false);
    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect($host.matches(':state(detached)')).toBe(false);
  } finally {
    $host.remove();
  }
});

test('a canceled rc-dialog-request-close keeps a persistent sheet expanded', async () => {
  const { $host, $dialog } = createPersistentSheet();
  const requestSpy = vi.fn();
  const keepOpen = (event: Event) => event.preventDefault();

  $host.addEventListener('rc-dialog-request-close', requestSpy);

  try {
    await $host.updateComplete;
    $host.snapTo(1, 'instant');
    await vi.waitFor(() => expect($dialog.open).toBe(true));

    $host.addEventListener('rc-dialog-request-close', keepOpen);
    $host.requestClose();
    expect(requestSpy).toHaveBeenCalledTimes(1);
    expect($dialog.open).toBe(true);

    $host.removeEventListener('rc-dialog-request-close', keepOpen);
    $host.requestClose();
    expect(requestSpy).toHaveBeenCalledTimes(2);
    await vi.waitFor(() => expect($dialog.open).toBe(false));
    expect($host.open).toBe(true);
  } finally {
    $host.remove();
  }
});

test('a canceled swipe dismiss returns a persistent sheet to its snap point', async () => {
  const { $host, $dialog } = createPersistentSheet();

  $host.addEventListener('rc-dialog-request-close', (event) => event.preventDefault());

  try {
    await $host.updateComplete;
    $host.snapTo(1, 'instant');
    await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(320));

    const $handle = $dialog.querySelector('[data-rc-bottom-sheet-handle]') as HTMLButtonElement;
    const start = $dialog.getBoundingClientRect();

    firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top });
    firePointerEvent($handle, 'pointermove', {
      clientX: start.left + 20,
      clientY: start.top + 120,
    });
    firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top + 120 });

    await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(320));
    expect($dialog.open).toBe(true);
  } finally {
    $host.remove();
  }
});

test('making an open modal sheet persistent leaves it non-modal and collapsed', async () => {
  const { $host, $dialog } = createPersistentSheet();
  const toggleSpy = vi.fn();

  $host.persistent = false;
  $host.addEventListener('rc-dialog-toggle', toggleSpy);

  try {
    await $host.updateComplete;
    expect($dialog.matches(':modal')).toBe(true);

    $host.persistent = true;
    await $host.updateComplete;

    expect($host.open).toBe(true);
    expect($dialog.open).toBe(false);
    expect(getComputedStyle($dialog).display).toBe('block');

    $host.snapTo(1, 'instant');
    await vi.waitFor(() => expect($dialog.open).toBe(true));
    expect($dialog.matches(':modal')).toBe(false);

    // Let any queued native close event run; mode switches report none.
    await wait(50);
    expect(toggleSpy).not.toHaveBeenCalled();
  } finally {
    $host.remove();
  }
});

test('a persistent sheet without snap points closes on a close request', async () => {
  const { $host } = createPersistentSheet('closerequest', '');
  const closeSpy = vi.fn();

  $host.addEventListener('rc-dialog-close', closeSpy);

  try {
    await $host.updateComplete;
    expect($host.open).toBe(true);

    $host.requestClose();
    await $host.updateComplete;

    expect($host.open).toBe(false);
    expect(closeSpy).toHaveBeenCalledTimes(1);
  } finally {
    $host.remove();
  }
});

test('an expanded persistent sheet with closed-by="none" keeps its <dialog> closed', async () => {
  const { $host, $dialog } = createPersistentSheet('none');

  try {
    await $host.updateComplete;
    $host.snapTo(1, 'instant');
    await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(320));

    expect($host.open).toBe(true);
    expect($dialog.open).toBe(false);
  } finally {
    $host.remove();
  }
});

test('snapTo() settles to a specific index and fires rc-bottom-sheet-snap with an api trigger', async () => {
  const snapSpy = vi.fn();
  const screen = render(html`
    <rc-bottom-sheet
      data-testid="host"
      snap-points="200px 320px 460px"
      @rc-bottom-sheet-snap=${snapSpy}
    >
      <dialog
        aria-labelledby="sheet-title"
        style="position: fixed; left: 100px; top: 240px; width: 360px; height: 280px; margin: 0;"
      >
        <h2 id="sheet-title">Filter recipes</h2>
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;

  $host.snapTo(2, 'instant');

  expect(Math.round($dialog.getBoundingClientRect().height)).toBe(460);
  expect(snapSpy).toHaveBeenCalledTimes(1);
  expect(snapSpy.mock.calls[0][0].detail).toEqual({ index: 2, height: 460, trigger: 'api' });

  $host.snapTo(0);

  // Animated snaps report settled state, not the target selected at the
  // beginning of the transition.
  expect(snapSpy).toHaveBeenCalledTimes(1);

  await vi.waitFor(() => expect(Math.round($dialog.getBoundingClientRect().height)).toBe(200));
  await vi.waitFor(() => expect(snapSpy).toHaveBeenCalledTimes(2));
  expect(snapSpy.mock.calls[1][0].detail).toEqual({ index: 0, height: 200, trigger: 'api' });

  $host.close();
});

test('an interrupted snap animation does not report a stale settled target', async () => {
  const snapSpy = vi.fn();
  const screen = render(html`
    <rc-bottom-sheet
      data-testid="host"
      snap-points="200px 320px 460px"
      @rc-bottom-sheet-snap=${snapSpy}
    >
      <dialog aria-label="Filter recipes" style="height: 460px">
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;
  const animateSpy = vi.spyOn($dialog, 'animate');

  $host.snapTo(0);
  $host.snapTo(1);

  expect(animateSpy).toHaveBeenCalledTimes(2);
  expect(snapSpy).not.toHaveBeenCalled();

  animateSpy.mock.results[1].value.finish();

  await vi.waitFor(() => expect(snapSpy).toHaveBeenCalledTimes(1));
  expect(snapSpy.mock.calls[0][0].detail).toEqual({ index: 1, height: 320, trigger: 'api' });

  $host.close();
});

test('snap settling stays block-end anchored when CSS constrains the requested height', async () => {
  const snapSpy = vi.fn();
  const screen = render(html`
    <rc-bottom-sheet data-testid="host" snap-points="200px 500px" @rc-bottom-sheet-snap=${snapSpy}>
      <dialog aria-label="Filter recipes" style="height: 200px; max-block-size: 300px">
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.showModal();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;
  const anchoredBottom = $dialog.getBoundingClientRect().bottom;

  $host.snapTo(1, 'instant');

  const settled = $dialog.getBoundingClientRect();

  expect(Math.round(settled.height)).toBe(300);
  expect(Math.round(settled.bottom)).toBe(Math.round(anchoredBottom));
  expect(snapSpy.mock.calls[0][0].detail).toEqual({ index: 1, height: 300, trigger: 'api' });

  $host.close();
});

test('window resize re-derives a pinned snap from the current CSS-driven position, not the stale pinned box', async () => {
  const snapSpy = vi.fn();
  const screen = render(html`
    <rc-bottom-sheet data-testid="host" snap-points="132px 400px" @rc-bottom-sheet-snap=${snapSpy}>
      <dialog
        aria-label="Nutrition"
        style="position: fixed; inset-block-end: 0px; left: 0; right: 0; margin: 0;"
      >
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;

  $host.snapTo(0, 'instant');
  expect(snapSpy).toHaveBeenCalledTimes(1);

  // Simulate a viewport shrink that a stale pin wouldn't reflect: pretend
  // the sheet is still pinned somewhere higher up (as if a since-resized
  // viewport used to be much taller). A correct re-derivation on resize
  // must not simply trust this stale inline top — it should fall back to
  // the dialog's own CSS-driven (inset-block-end: 0) position first.
  $dialog.style.top = '50px';

  window.dispatchEvent(new Event('resize'));

  await vi.waitFor(() => expect(snapSpy).toHaveBeenCalledTimes(2));
  expect(snapSpy.mock.calls[1][0].detail).toEqual({ index: 0, height: 132, trigger: 'api' });

  const resettled = $dialog.getBoundingClientRect();

  // Re-anchored to the viewport block-end, not left dangling at the
  // corrupted stale top.
  expect(Math.round(resettled.bottom)).toBe(Math.round(window.innerHeight));
  expect(Math.round(resettled.height)).toBe(132);

  $host.close();
});

test('snap settling consumes the authored easing token', async () => {
  const screen = render(html`
    <rc-bottom-sheet data-testid="host" snap-points="200px 320px">
      <dialog
        aria-label="Filter recipes"
        style="height: 240px; --rc-bottom-sheet-snap-easing: linear"
      >
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;
  const animateSpy = vi.spyOn($dialog, 'animate');

  $host.snapTo(1);

  expect(animateSpy).toHaveBeenCalledTimes(1);
  expect((animateSpy.mock.calls[0][1] as KeyframeAnimationOptions).easing).toBe('linear');

  animateSpy.mock.results[0].value.finish();
  $host.close();
});

test('snapTo() clamps finite indices and ignores non-finite indices', async () => {
  const snapSpy = vi.fn();
  const screen = render(html`
    <rc-bottom-sheet
      data-testid="host"
      snap-points="200px 320px 460px"
      @rc-bottom-sheet-snap=${snapSpy}
    >
      <dialog aria-label="Filter recipes" style="height: 280px">
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  $host.snapTo(8.9, 'instant');
  expect(snapSpy.mock.calls[0][0].detail).toEqual({ index: 2, height: 460, trigger: 'api' });

  $host.snapTo(Number.NaN, 'instant');
  $host.snapTo(Number.POSITIVE_INFINITY, 'instant');
  expect(snapSpy).toHaveBeenCalledTimes(1);

  $host.close();
});

test('window resize re-docks a sheet a drag gesture left pinned away from its edge', async () => {
  const screen = render(html`
    <rc-bottom-sheet data-testid="host" snap-points="132px 400px">
      <dialog aria-label="Nutrition"><button>Done</button></dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;

  $host.snapTo(1, 'instant');

  // What ResizeController's pinElementBox leaves behind after a drag: every
  // edge pinned, including `bottom: auto`, against the pre-resize viewport.
  Object.assign($dialog.style, {
    inset: 'auto',
    top: `${window.innerHeight + 400}px`,
    left: '0px',
    width: '300px',
    margin: '0px',
  });

  window.dispatchEvent(new Event('resize'));

  const docked = $dialog.getBoundingClientRect();

  expect(Math.round(docked.bottom)).toBe(Math.round(window.innerHeight));
  expect(Math.round(docked.height)).toBe(400);
  expect($dialog.style.top).toBe('');
  expect($dialog.style.width).toBe('');

  $host.close();
});

test('snaps stay docked when the containing block moves afterward', async () => {
  const screen = render(html`
    <div data-testid="frame" style="position: fixed; inset: 100px 0 0; contain: layout;">
      <rc-bottom-sheet data-testid="host" snap-points="132px 300px">
        <dialog aria-label="Nutrition"><button>Done</button></dialog>
      </rc-bottom-sheet>
    </div>
  `);
  const $frame = (await screen.getByTestId('frame').element()) as HTMLElement;
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;

  $host.snapTo(1, 'instant');

  // A collapsing app bar moves the containing block's top edge, not its
  // bottom edge.
  $frame.style.top = '40px';

  const after = $dialog.getBoundingClientRect();

  expect(Math.round(after.bottom)).toBe(Math.round(window.innerHeight));
  expect(Math.round(after.height)).toBe(300);

  $host.close();
});

test.each([1, 0.8])(
  'a focused field scrolls into view within the sheet at zoom %s',
  async (zoom) => {
    const screen = render(html`
      <div style="zoom: ${zoom}">
        <rc-bottom-sheet data-testid="host" snap-points="200px">
          <dialog aria-label="Nutrition" style="display: flex; flex-direction: column; padding: 0;">
            <button>Done</button>
            <div data-testid="body" style="flex: 1; min-block-size: 0; overflow: auto;">
              <div style="block-size: 600px;"></div>
              <input data-testid="field" aria-label="Quantity" />
            </div>
          </dialog>
        </rc-bottom-sheet>
      </div>
    `);
    const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;
    const $field = (await screen.getByTestId('field').element()) as HTMLInputElement;

    await $host.updateComplete;
    $host.show();
    $host.snapTo(0, 'instant');

    const $dialog = $host.querySelector('dialog') as HTMLDialogElement;

    $field.focus({ preventScroll: true });
    // A software keyboard resizing the viewport re-runs the reveal as well.
    window.dispatchEvent(new Event('resize'));

    const sheet = $dialog.getBoundingClientRect();
    const field = $field.getBoundingClientRect();

    expect(field.top).toBeGreaterThanOrEqual(sheet.top);
    expect(field.bottom).toBeLessThanOrEqual(sheet.bottom);
    // Scrolling sufficed, so the sheet keeps its snap height.
    expect(Math.round(sheet.height)).toBe(Math.round(200 * zoom));

    $host.close();
  },
);

test('a focused field the sheet cannot scroll to grows the sheet past its maximum until focus leaves', async () => {
  const screen = render(html`
    <button data-testid="outside">Outside</button>
    <rc-bottom-sheet data-testid="host" snap-points="132px">
      <dialog aria-label="Nutrition" style="max-block-size: 150px; overflow: hidden; padding: 0;">
        <button>Done</button>
        <div style="block-size: 220px;"></div>
        <input data-testid="field" aria-label="Quantity" />
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;
  const $field = (await screen.getByTestId('field').element()) as HTMLInputElement;
  const $outside = (await screen.getByTestId('outside').element()) as HTMLButtonElement;

  await $host.updateComplete;
  $host.show();
  $host.snapTo(0, 'instant');

  const $dialog = $host.querySelector('dialog') as HTMLDialogElement;

  $field.focus({ preventScroll: true });

  const sheet = $dialog.getBoundingClientRect();
  const field = $field.getBoundingClientRect();

  expect(field.bottom).toBeLessThanOrEqual(sheet.bottom);
  expect(sheet.height).toBeGreaterThan(150);
  expect(Math.round(sheet.bottom)).toBe(Math.round(window.innerHeight));

  $outside.focus();

  await vi.waitFor(() => {
    expect(Math.round($dialog.getBoundingClientRect().height)).toBe(132);
  });

  expect($dialog.style.maxBlockSize).toBe('');

  $host.close();
});

test.runIf('currentCSSZoom' in Element.prototype)(
  'snaps and drags in the sheet’s own pixels under an ancestor zoom',
  async () => {
    const snapSpy = vi.fn();
    const screen = render(html`
      <div style="zoom: 0.8">
        <rc-bottom-sheet
          data-testid="host"
          snap-points="100px 300px"
          @rc-bottom-sheet-snap=${snapSpy}
        >
          <dialog aria-labelledby="sheet-title">
            <h2 id="sheet-title">Filter recipes</h2>
            <button type="button" data-rc-bottom-sheet-handle>Resize sheet</button>
          </dialog>
        </rc-bottom-sheet>
      </div>
    `);
    const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

    await $host.updateComplete;
    $host.show();

    const $dialog = $host.querySelector('dialog') as HTMLDialogElement;
    const $handle = $host.querySelector('[data-rc-bottom-sheet-handle]') as HTMLButtonElement;

    // Snapping again to the same point keeps its height rather than zooming
    // the measured height a second time.
    $host.snapTo(0, 'instant');
    $host.snapTo(0, 'instant');

    expect($dialog.getBoundingClientRect().height).toBeCloseTo(80, 0);
    expect(snapSpy.mock.calls.at(-1)?.[0].detail.height).toBeCloseTo(100, 0);

    const start = $dialog.getBoundingClientRect();

    firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top });

    firePointerEvent($handle, 'pointermove', {
      clientX: start.left + 20,
      clientY: start.top - 120,
    });

    // The dragged edge follows the pointer and the sheet stays docked.
    const dragged = $dialog.getBoundingClientRect();

    expect(dragged.top).toBeCloseTo(start.top - 120, 0);
    expect(dragged.bottom).toBeCloseTo(window.innerHeight, 0);

    firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top - 120 });

    await vi.waitFor(() => expect($dialog.getBoundingClientRect().height).toBeCloseTo(240, 0));
    expect($dialog.getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0);

    $host.close();
  },
);

function renderHandleSheet(snapSpy = vi.fn()) {
  return render(html`
    <rc-bottom-sheet
      data-testid="host"
      snap-points="200px 320px 460px"
      @rc-bottom-sheet-snap=${snapSpy}
    >
      <dialog
        aria-labelledby="sheet-title"
        style="position: fixed; left: 100px; top: 240px; width: 360px; height: 280px; margin: 0;"
      >
        <h2 id="sheet-title">Filter recipes</h2>
        <button
          type="button"
          data-rc-bottom-sheet-handle
          data-rc-dialog-resize-axis="y"
          data-rc-dialog-resize-origin="top"
        >
          Resize sheet
        </button>
        <button>Done</button>
      </dialog>
    </rc-bottom-sheet>
  `);
}

function clickHandle($handle: HTMLElement, detail = 1): MouseEvent {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, detail });

  $handle.dispatchEvent(event);

  return event;
}

async function openHandleSheet(snapSpy = vi.fn()) {
  const screen = renderHandleSheet(snapSpy);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();
  $host.snapTo(0, 'instant');

  return {
    $host,
    $dialog: $host.querySelector('dialog') as HTMLDialogElement,
    $handle: $host.querySelector('[data-rc-bottom-sheet-handle]') as HTMLButtonElement,
  };
}

const sheetHeight = ($dialog: HTMLElement) => Math.round($dialog.getBoundingClientRect().height);

test('activating the handle steps up through the snap points, then back down', async () => {
  const { $host, $dialog, $handle } = await openHandleSheet();

  for (const expected of [320, 460, 320, 200, 320]) {
    clickHandle($handle);
    await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(expected));
  }

  $host.close();
});

test('Enter and Space on the handle step like a click', async () => {
  const snapSpy = vi.fn();
  const { $host, $dialog, $handle } = await openHandleSheet(snapSpy);

  $handle.focus();
  await userEvent.keyboard('{Enter}');
  await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(320));

  await vi.waitFor(() =>
    expect(snapSpy.mock.calls.at(-1)?.[0].detail).toEqual({
      index: 1,
      height: 320,
      trigger: 'activate',
    }),
  );

  await userEvent.keyboard(' ');
  await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(460));

  $host.close();
});

test('the click that ends a handle drag does not also step', async () => {
  const { $host, $dialog, $handle } = await openHandleSheet();
  const start = $dialog.getBoundingClientRect();

  firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top });
  firePointerEvent($handle, 'pointermove', { clientX: start.left + 20, clientY: start.top - 110 });
  firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top - 110 });
  clickHandle($handle);

  // A slow drag of 110px from 200px settles at the nearest point, 320px.
  await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(320));
  await wait(400);
  expect(sheetHeight($dialog)).toBe(320);

  // The next tap continues upward, the direction the drag moved.
  firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top - 120 });
  firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top - 120 });
  clickHandle($handle);
  await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(460));

  $host.close();
});

test('a handle drag that returns to its starting height does not step on click', async () => {
  const snapSpy = vi.fn();
  const { $host, $dialog, $handle } = await openHandleSheet(snapSpy);
  const start = $dialog.getBoundingClientRect();
  const x = start.left + 20;
  const y = start.top;

  firePointerEvent($handle, 'pointerdown', { clientX: x, clientY: y });
  firePointerEvent($handle, 'pointermove', { clientX: x, clientY: y - 80 });
  firePointerEvent($handle, 'pointermove', { clientX: x, clientY: y });
  firePointerEvent($handle, 'pointerup', { clientX: x, clientY: y });
  clickHandle($handle);

  await wait(400);
  expect(sheetHeight($dialog)).toBe(200);
  expect(snapSpy.mock.calls.some(([event]) => event.detail.trigger === 'activate')).toBe(false);

  clickHandle($handle);
  await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(320));

  $host.close();
});

test('a handle click the consumer prevents leaves the sheet where it is', async () => {
  const { $host, $dialog, $handle } = await openHandleSheet();

  $handle.addEventListener('click', (event) => event.preventDefault(), { once: true });
  clickHandle($handle);
  await wait(400);

  expect(sheetHeight($dialog)).toBe(200);

  $host.close();
});

async function openSheetWith(snapPoints: string, contentBlockSize: string) {
  const screen = render(html`
    <rc-bottom-sheet data-testid="host" snap-points=${snapPoints}>
      <dialog
        aria-labelledby="sheet-title"
        style="position: fixed; left: 100px; top: auto; bottom: 0; width: 360px; margin: 0; padding: 0; max-height: 600px; box-sizing: border-box;"
      >
        <button
          type="button"
          data-rc-bottom-sheet-handle
          data-rc-dialog-resize-axis="y"
          data-rc-dialog-resize-origin="top"
          style="display: block; block-size: 40px; inline-size: 100%;"
        >
          Resize sheet
        </button>
        <h2 id="sheet-title" style="margin: 0; block-size: ${contentBlockSize};">Filter recipes</h2>
      </dialog>
    </rc-bottom-sheet>
  `);
  const $host = (await screen.getByTestId('host').element()) as RCBottomSheet;

  await $host.updateComplete;
  $host.show();

  return {
    $host,
    $dialog: $host.querySelector('dialog') as HTMLDialogElement,
    $handle: $host.querySelector('[data-rc-bottom-sheet-handle]') as HTMLButtonElement,
  };
}

test('a single snap point toggles with the natural height', async () => {
  const { $host, $dialog, $handle } = await openSheetWith('120px', '360px');
  // Opened without a snap, the sheet sits at its natural height.
  const natural = sheetHeight($dialog);

  expect(natural).toBeGreaterThan(400);
  $host.snapTo(0, 'instant');
  expect(sheetHeight($dialog)).toBe(120);
  expect($host.nextActivationIndex).toBe(1);

  clickHandle($handle);
  await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(natural));
  await vi.waitFor(() => expect($host.nextActivationIndex).toBe(0));

  clickHandle($handle);
  await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(120));

  $host.close();
});

test('the natural height of a single snap point respects the CSS maximum', async () => {
  const { $host, $dialog, $handle } = await openSheetWith('120px', '900px');

  $host.snapTo(0, 'instant');
  clickHandle($handle);
  await vi.waitFor(() => expect(sheetHeight($dialog)).toBe(600));

  $host.close();
});

test('a single snap point at or above the natural height has nowhere to step', async () => {
  const { $host, $dialog, $handle } = await openSheetWith('300px', '100px');

  $host.snapTo(0, 'instant');
  expect($host.nextActivationIndex).toBeNull();
  clickHandle($handle);
  await wait(400);
  expect(sheetHeight($dialog)).toBe(300);

  $host.close();
});

test('without snap points a tap does nothing and a drag stays where released', async () => {
  const { $host, $dialog, $handle } = await openSheetWith('', '200px');
  const start = $dialog.getBoundingClientRect();

  expect($host.nextActivationIndex).toBeNull();
  clickHandle($handle);
  await wait(100);
  expect(sheetHeight($dialog)).toBe(Math.round(start.height));

  firePointerEvent($handle, 'pointerdown', { clientX: start.left + 20, clientY: start.top });
  firePointerEvent($handle, 'pointermove', { clientX: start.left + 20, clientY: start.top - 37 });
  firePointerEvent($handle, 'pointerup', { clientX: start.left + 20, clientY: start.top - 37 });
  clickHandle($handle);
  await wait(400);

  expect(sheetHeight($dialog)).toBe(Math.round(start.height + 37));

  $host.close();
});

test('nextActivationIndex follows the stepping order and is null while closed', async () => {
  const { $host, $handle } = await openHandleSheet();

  expect($host.nextActivationIndex).toBe(1);
  clickHandle($handle);
  await vi.waitFor(() => expect($host.nextActivationIndex).toBe(2));
  clickHandle($handle);
  await vi.waitFor(() => expect($host.nextActivationIndex).toBe(1));

  $host.close();
  expect($host.nextActivationIndex).toBeNull();
});

test('rc-bottom-sheet takes no grid cell while its sheet is closed', async () => {
  const screen = render(html`
    <div
      data-testid="grid"
      style="display: grid; grid-template-columns: repeat(2, 50px); gap: 10px"
    >
      <span>A</span>
      <rc-bottom-sheet data-testid="host">
        <dialog aria-label="Layout test sheet"><p>Content</p></dialog>
      </rc-bottom-sheet>
      <span data-testid="b">B</span>
    </div>
  `);
  const host = (await screen.getByTestId('host').element()) as HTMLElement & {
    updateComplete: Promise<boolean>;
  };

  await host.updateComplete;

  const first = screen.container.querySelector('[data-testid="grid"] > span')!;
  const second = (await screen.getByTestId('b').element()) as HTMLElement;

  expect(getComputedStyle(host).display).toBe('contents');
  // B fills the second column of the first row instead of wrapping below.
  expect(second.getBoundingClientRect().top).toBeCloseTo(first.getBoundingClientRect().top, 0);
});
