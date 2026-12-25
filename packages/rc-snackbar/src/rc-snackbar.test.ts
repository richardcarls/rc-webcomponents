import { expect, test, vi, onTestFinished } from 'vitest';
import { render } from 'vitest-browser-lit';
import { html } from 'lit';

import { expectNoA11yViolations } from '../../../test-helpers/a11y.js';
import './define.js';
import type { RCSnackbar } from './rc-snackbar.js';

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

test('fades and slides in through CSS alone, with no JavaScript gating the timing', async () => {
  const screen = render(html`<rc-snackbar data-testid="host"></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  await host.updateComplete;

  const closedStyles = getComputedStyle(host);

  expect(closedStyles.opacity).toBe('0');
  expect(closedStyles.transitionDuration).not.toBe('0s');

  // show()/close() are synchronous; open state does not wait on a transition.
  host.show('Saved');
  expect(host.open).toBe(true);

  await nextFrame();

  await Promise.all(
    host.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
  );

  const openStyles = getComputedStyle(host);

  expect(openStyles.opacity).toBe('1');
  expect(openStyles.translate).toBe('none');

  host.close();
  expect(host.open).toBe(false);

  await nextFrame();

  await Promise.all(
    host.getAnimations().map((animation) => animation.finished.catch(() => undefined)),
  );

  expect(getComputedStyle(host).opacity).toBe('0');
});

test('show opens a polite status message', async () => {
  const screen = render(html`<rc-snackbar data-testid="host"></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  host.show('Saved');
  await host.updateComplete;

  const surface = host.shadowRoot?.querySelector('[part="status"]');

  expect(host.open).toBe(true);
  expect(host.message).toBe('Saved');
  expect(surface?.getAttribute('role')).toBe('status');
  expect(surface?.getAttribute('aria-live')).toBe('polite');
});

test('default-open seeds the initial visible state', async () => {
  const screen = render(
    html`<rc-snackbar data-testid="host" default-open message="Welcome back"></rc-snackbar>`,
  );
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  await host.updateComplete;

  expect(host.open).toBe(true);
  expect(host.hasAttribute('open')).toBe(true);
});

test('assigning open to undefined releases control back to default-open', async () => {
  const screen = render(html`<rc-snackbar data-testid="host" default-open></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  await host.updateComplete;
  expect(host.open).toBe(true);

  host.open = false;
  await host.updateComplete;
  expect(host.open).toBe(false);

  host.open = undefined;
  await host.updateComplete;
  expect(host.open).toBe(true);
});

test('host writes to open are silent', async () => {
  const listener = vi.fn();
  const screen = render(html`<rc-snackbar data-testid="host"></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  host.addEventListener('rc-snackbar-close', listener);

  host.show({ message: 'Saved', duration: 0 });
  await host.updateComplete;

  host.open = false;
  await host.updateComplete;

  expect(host.open).toBe(false);
  expect(listener).not.toHaveBeenCalled();
});

test('action emits an event and closes', async () => {
  const listener = vi.fn();
  const screen = render(html`<rc-snackbar data-testid="host"></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  host.addEventListener('rc-snackbar-action', listener);

  host.show({ message: 'Saved', actionLabel: 'Undo', duration: 0 });
  await host.updateComplete;
  (host.shadowRoot?.querySelector('[part="action"]') as HTMLButtonElement).click();

  expect(listener).toHaveBeenCalledWith(expect.objectContaining({ detail: { message: 'Saved' } }));
  expect(host.open).toBe(false);
});

test('every message has a named dismiss button outside the live region', async () => {
  const listener = vi.fn();
  const screen = render(html`<rc-snackbar data-testid="host"></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  host.addEventListener('rc-snackbar-close', listener);

  for (const duration of [0, 60_000]) {
    host.show({ message: 'Saved', duration });
    await host.updateComplete;

    const $dismiss = host.shadowRoot!.querySelector<HTMLButtonElement>('[part="dismiss"]')!;

    await expect.element(screen.getByRole('button', { name: 'Dismiss' })).toBeVisible();
    expect($dismiss.closest('[role="status"]')).toBeNull();
    // A one-line message keeps the surface at its minimum size.
    expect(host.shadowRoot!.querySelector('[part="surface"]')!.clientHeight).toBeLessThan(50);

    $dismiss.click();
    expect(host.open).toBe(false);
    expect(listener.mock.lastCall![0].detail).toEqual({ reason: 'dismiss', message: 'Saved' });
  }

  expect(listener).toHaveBeenCalledTimes(2);
});

test('dismissing shows the next queued message', async () => {
  const screen = render(html`<rc-snackbar data-testid="host"></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  host.show({ message: 'One', duration: 0 });
  host.show({ message: 'Two', duration: 0 });
  await host.updateComplete;
  host.shadowRoot!.querySelector<HTMLButtonElement>('[part="dismiss"]')!.click();

  await vi.waitFor(() => expect(host.message).toBe('Two'));
  expect(host.open).toBe(true);
});

test.for(['action', 'dismiss'])('closing from the %s button returns focus', async (part) => {
  const screen = render(html`
    <button data-testid="before">Archive</button>
    <rc-snackbar data-testid="host" duration="0"></rc-snackbar>
  `);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;
  const $before = (await screen.getByTestId('before').element()) as HTMLButtonElement;
  const button = (name: string) =>
    host.shadowRoot!.querySelector<HTMLButtonElement>(`[part="${name}"]`)!;

  $before.focus();
  host.show({ message: 'One', actionLabel: 'Undo' });
  host.show('Two');
  await host.updateComplete;

  // With another message waiting, focus stays in the snackbar.
  button(part).focus();
  button(part).click();
  await vi.waitFor(() => expect(host.message).toBe('Two'));
  await host.updateComplete;
  expect(document.activeElement).toBe(host);
  expect(host.shadowRoot!.activeElement).toBe(button('dismiss'));

  button('dismiss').click();
  await host.updateComplete;
  expect(host.open).toBe(false);
  await vi.waitFor(() => expect(document.activeElement).toBe($before));
});

test('focus gained and returned by one activation goes back in a later frame', async () => {
  const screen = render(html`
    <button data-testid="before">Archive</button>
    <rc-snackbar data-testid="host" duration="0"></rc-snackbar>
  `);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;
  const $before = (await screen.getByTestId('before').element()) as HTMLButtonElement;

  $before.focus();
  host.show('One');
  await host.updateComplete;

  const $dismiss = host.shadowRoot!.querySelector<HTMLButtonElement>('[part="dismiss"]')!;

  // TalkBack's double-tap focuses the button and activates it in the same task.
  $dismiss.focus();
  $dismiss.click();
  await host.updateComplete;
  expect(document.activeElement).not.toBe($before);
  await vi.waitFor(() => expect(document.activeElement).toBe($before));
});

test('a new message keeps focus when the previous message was just dismissed', async () => {
  const screen = render(html`
    <button data-testid="before">Archive</button>
    <rc-snackbar data-testid="host" duration="0"></rc-snackbar>
  `);
  const host = screen.getByTestId('host').element() as RCSnackbar;
  const before = screen.getByTestId('before').element() as HTMLButtonElement;

  before.focus();
  host.show('One');
  await host.updateComplete;

  const dismiss = host.shadowRoot!.querySelector<HTMLButtonElement>('[part="dismiss"]')!;

  dismiss.focus();
  dismiss.click();
  await host.updateComplete;
  await nextFrame();

  host.show({ message: 'Two', actionLabel: 'Undo', duration: 100 });
  await host.updateComplete;

  const action = host.shadowRoot!.querySelector<HTMLButtonElement>('[part="action"]')!;

  action.focus();
  await nextFrame();
  await nextFrame();
  expect(host.shadowRoot!.activeElement).toBe(action);

  // The message stays while its button has focus, then returns to the original control.
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(host.open).toBe(true);
  action.click();
  await vi.waitFor(() => expect(document.activeElement).toBe(before));
});

test.for(['action', 'dismiss'])(
  'focus returns from the %s button when a new message opens unfocused',
  async (part) => {
    const screen = render(html`
      <button data-testid="before">Archive</button>
      <rc-snackbar data-testid="host" duration="0"></rc-snackbar>
    `);
    const host = screen.getByTestId('host').element() as RCSnackbar;
    const before = screen.getByTestId('before').element() as HTMLButtonElement;

    before.focus();
    host.show({ message: 'One', actionLabel: 'Undo' });
    await host.updateComplete;

    const button = host.shadowRoot!.querySelector<HTMLButtonElement>(`[part="${part}"]`)!;

    button.focus();
    button.click();
    await host.updateComplete;
    host.show({ message: 'Two', duration: 100 });

    await vi.waitFor(() => expect(document.activeElement).toBe(before));
    expect(host.open).toBe(true);
    await vi.waitFor(() => expect(host.open).toBe(false));
    expect(document.activeElement).toBe(before);
  },
);

test('focus that moves before it returns stays where it went', async () => {
  const screen = render(html`
    <button data-testid="before">Archive</button>
    <input data-testid="name" aria-label="Name" />
    <rc-snackbar data-testid="host" duration="0"></rc-snackbar>
  `);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;
  const $name = (await screen.getByTestId('name').element()) as HTMLInputElement;

  ((await screen.getByTestId('before').element()) as HTMLButtonElement).focus();
  host.show('One');
  await host.updateComplete;

  const $dismiss = host.shadowRoot!.querySelector<HTMLButtonElement>('[part="dismiss"]')!;

  $dismiss.focus();
  $dismiss.click();
  await host.updateComplete;
  $name.focus();

  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0))),
  );

  expect(document.activeElement).toBe($name);
});

test('a listener that moves focus on the action keeps it there', async () => {
  const screen = render(html`
    <button data-testid="before">Archive</button>
    <input data-testid="name" aria-label="Name" />
    <rc-snackbar data-testid="host" duration="0"></rc-snackbar>
  `);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;
  const $name = (await screen.getByTestId('name').element()) as HTMLInputElement;

  ((await screen.getByTestId('before').element()) as HTMLButtonElement).focus();
  host.addEventListener('rc-snackbar-action', () => $name.focus());
  host.show({ message: 'Archived', actionLabel: 'Rename' });
  await host.updateComplete;

  const $action = host.shadowRoot!.querySelector<HTMLButtonElement>('[part="action"]')!;

  $action.focus();
  $action.click();
  await host.updateComplete;
  expect(document.activeElement).toBe($name);
});

test('a close listener can clear the queued messages', async () => {
  const screen = render(html`<rc-snackbar data-testid="host" duration="0"></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  host.addEventListener('rc-snackbar-close', () => host.clear());
  host.show('One');
  host.show('Two');
  host.close();
  await host.updateComplete;

  expect(host.open).toBe(false);
});

test('messages translate the dismiss button', async () => {
  const screen = render(
    html`<rc-snackbar data-testid="host" .messages=${{ dismiss: 'Schließen' }}></rc-snackbar>`,
  );
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  host.show({ message: 'Gespeichert', duration: 0 });
  await expect.element(screen.getByRole('button', { name: 'Schließen' })).toBeVisible();
});

test('offers an action button only for messages with an action label', async () => {
  const screen = render(html`<rc-snackbar data-testid="host"></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;
  const buttons = () => host.shadowRoot!.querySelectorAll('[part="action"]').length;

  host.show({ message: 'Saved', duration: 0 });
  await host.updateComplete;
  expect(buttons()).toBe(0);
  await expectNoA11yViolations(host);

  host.close();
  host.show({ message: 'Archived', actionLabel: 'Undo', duration: 0 });
  await host.updateComplete;
  await expect.element(screen.getByRole('button', { name: 'Undo' })).toBeVisible();

  host.close();
  host.show({ message: 'Saved', duration: 0 });
  await host.updateComplete;
  expect(buttons()).toBe(0);
});

test('queues messages by default', async () => {
  vi.useFakeTimers();

  const screen = render(html`<rc-snackbar data-testid="host" duration="10"></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  host.show('One');
  host.show('Two');
  await host.updateComplete;
  expect(host.message).toBe('One');

  vi.advanceTimersByTime(10);
  await new Promise<void>((resolve) => queueMicrotask(resolve));
  await host.updateComplete;

  expect(host.message).toBe('Two');
  vi.useRealTimers();
});

test('replace policy closes current message immediately', async () => {
  const listener = vi.fn();
  const screen = render(
    html`<rc-snackbar data-testid="host" queue-policy="replace"></rc-snackbar>`,
  );
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  host.addEventListener('rc-snackbar-close', listener);

  host.show({ message: 'One', duration: 0 });
  host.show({ message: 'Two', duration: 0 });
  await host.updateComplete;

  expect(host.message).toBe('Two');

  expect(listener).toHaveBeenCalledWith(
    expect.objectContaining({ detail: { reason: 'replace', message: 'One' } }),
  );
});

test('has no automated accessibility violations while open', async () => {
  const screen = render(html`<rc-snackbar data-testid="host"></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  host.show({ message: 'Saved', actionLabel: 'Undo', duration: 0 });
  await host.updateComplete;
  await expectNoA11yViolations(host);
});

async function setupTimed() {
  vi.useFakeTimers();

  onTestFinished(() => {
    vi.useRealTimers();
  });

  const screen = render(html`<rc-snackbar data-testid="host" duration="100"></rc-snackbar>`);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;

  host.show({ message: 'Archived', actionLabel: 'Undo' });
  await host.updateComplete;

  const part = (name: string) => host.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;

  const expectFullTimer = () => {
    vi.advanceTimersByTime(99);
    expect(host.open).toBe(true);
    vi.advanceTimersByTime(1);
    expect(host.open).toBe(false);
  };

  return { host, part, expectFullTimer };
}

test('the auto-close timer stops under the pointer and starts over when it leaves', async () => {
  const { host, expectFullTimer } = await setupTimed();

  vi.advanceTimersByTime(60);
  host.dispatchEvent(new PointerEvent('pointerenter'));
  vi.advanceTimersByTime(500);
  expect(host.open).toBe(true);

  host.dispatchEvent(new PointerEvent('pointerleave'));
  expectFullTimer();
});

test.for(['action', 'dismiss'])(
  'the auto-close timer stops with focus on the %s and starts over when it leaves',
  async (name) => {
    const { host, part, expectFullTimer } = await setupTimed();

    vi.advanceTimersByTime(60);
    part(name).focus();
    expect(host.shadowRoot!.activeElement).toBe(part(name));
    vi.advanceTimersByTime(500);
    expect(host.open).toBe(true);

    part(name).blur();
    expectFullTimer();
  },
);

test('the auto-close timer waits for both the pointer and focus to leave', async () => {
  const { host, part, expectFullTimer } = await setupTimed();

  host.dispatchEvent(new PointerEvent('pointerenter'));
  part('action').focus();
  host.dispatchEvent(new PointerEvent('pointerleave'));
  vi.advanceTimersByTime(500);
  expect(host.open).toBe(true);

  part('action').blur();
  expectFullTimer();
});

test('switching windows with focus inside keeps the timer stopped', async () => {
  const { host, part } = await setupTimed();

  part('action').focus();
  // The browser sends this while the button stays the active element.
  part('action').dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
  vi.advanceTimersByTime(500);
  expect(host.open).toBe(true);
});

test('showing a message leaves focus alone', async () => {
  const screen = render(html`
    <button data-testid="before">Archive</button>
    <rc-snackbar data-testid="host" duration="0"></rc-snackbar>
  `);
  const host = (await screen.getByTestId('host').element()) as RCSnackbar;
  const $before = (await screen.getByTestId('before').element()) as HTMLButtonElement;

  $before.focus();
  host.show('Archived');
  await host.updateComplete;

  expect(document.activeElement).toBe($before);
});
