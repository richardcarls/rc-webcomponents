import { expect, vi } from 'vitest';

/** Check the first computed colors after a theme change, before any transition can finish. */
export function expectFieldColorsToSwitchTogether(
  host: HTMLElement,
  field: Element,
  label: Element,
): void {
  const light = 'rgb(248, 249, 250)';
  const dark = 'rgb(22, 23, 24)';

  for (const scheme of ['light', 'dark', 'light']) {
    const [background, color] = scheme === 'light' ? [light, dark] : [dark, light];

    host.style.colorScheme = scheme;
    host.style.setProperty('--rc-field', background);
    host.style.setProperty('--rc-field-text', color);
    expect(getComputedStyle(label).color).toBe(color);
    expect(getComputedStyle(field).backgroundColor).toBe(background);
  }
}

/**
 * Wait until a CSS transition on `property` reaches `value`.
 *
 * Headless WebKit can report a transition `finished` while
 * `getComputedStyle()` keeps an in-between sample, so a finished
 * `CSSTransition` whose last keyframe is `value` also counts as settled.
 */
export async function waitForTransitionTo(
  target: Element,
  property: string,
  value: string,
): Promise<void> {
  await vi.waitFor(() => {
    if (getComputedStyle(target).getPropertyValue(property) === value) {
      return;
    }

    // `CSSTransition` isn't in every DOM lib this repo compiles against.
    const transition = target
      .getAnimations()
      .find(
        (animation) =>
          (animation as Animation & { transitionProperty?: string }).transitionProperty ===
          property,
      );
    const keyframes = (transition?.effect as KeyframeEffect | null)?.getKeyframes() ?? [];

    expect(transition?.playState, `${property} transition`).toBe('finished');
    expect(keyframes[keyframes.length - 1]?.[property]).toBe(value);
  });
}
