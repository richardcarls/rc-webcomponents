import { afterEach, beforeEach, expect, test } from 'vitest';

import materialTheme from '../../rc-theme-material/theme.css?inline';

/*
 * Where the top layer isn't available, a popup falls back to a fixed surface
 * with a z-index. Nothing between it and the page may start a stacking
 * context, or later page content paints over the popup and takes its clicks.
 * These cases put a fallback popover in author content of an element and
 * overlap it with the element's next sibling, in the Material theme, whose
 * positioned field parts are the kind of later content that would cover it.
 */
const ROOT = new URL(import.meta.url).pathname.replace(/packages\/rc-webcomponents\/src\/.*$/, '');
const define = (pkg: string) =>
  import(/* @vite-ignore */ `/@fs${ROOT}packages/rc-webcomponents/dist/${pkg}/define.js`);

const popover = (id: string) => `
  <rc-popover slot="%SLOT%" placement="block-end">
    <button slot="trigger" type="button">Info</button>
    <section slot="content" id="${id}" role="dialog" aria-label="Info"
      style="--rc-popover-z-index: 1000; inline-size: 12rem; block-size: 8rem">
      <button type="button">Inside</button>
    </section>
  </rc-popover>
`;

const cases = {
  'a card footer': `
    <rc-card>
      <p>First</p>
      ${popover('card-tip').replace('%SLOT%', 'footer')}
    </rc-card>
    <rc-card><p>Second</p><p>More</p><p>More</p></rc-card>
  `,
  'a field trailing slot': `
    <rc-field>
      <label slot="label" for="first">First</label>
      <input id="first">
      ${popover('field-tip').replace('%SLOT%', 'trailing')}
    </rc-field>
    <rc-field style="display: block">
      <label slot="label" for="second">Second</label>
      <textarea id="second" rows="6"></textarea>
    </rc-field>
  `,
  'a list item trailing slot': `
    <rc-list aria-label="Items" style="inline-size: 24rem">
      <rc-list-item>
        First
        ${popover('list-tip').replace('%SLOT%', 'trailing')}
      </rc-list-item>
      <rc-list-item style="--rc-list-item-min-block-size: 6rem; --rc-list-item-background: Canvas">
        Second
      </rc-list-item>
    </rc-list>
  `,
  'a splitter secondary pane': `
    <rc-splitter style="inline-size: 24rem; block-size: 3rem">
      <div>Primary</div>
      <div slot="secondary">
        ${popover('splitter-tip').replace(' slot="%SLOT%"', '')}
      </div>
    </rc-splitter>
    <div style="inline-size: 24rem; block-size: 6rem; background: Canvas">Next</div>
  `,
};

const showPopover = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'showPopover');
let $container: HTMLElement | undefined;
let $theme: HTMLStyleElement | undefined;

beforeEach(async () => {
  await Promise.all(['rc-popover', 'rc-card', 'rc-field', 'rc-list', 'rc-splitter'].map(define));

  $theme = document.createElement('style');
  $theme.textContent = materialTheme;
  document.head.append($theme);

  // Without the Popover API, rc-popover opens its fallback surface.
  Object.defineProperty(HTMLElement.prototype, 'showPopover', {
    configurable: true,
    value: undefined,
  });
});

afterEach(() => {
  $container?.remove();
  $theme?.remove();
  $container = undefined;
  $theme = undefined;

  if (showPopover) {
    Object.defineProperty(HTMLElement.prototype, 'showPopover', showPopover);
  }
});

for (const [where, markup] of Object.entries(cases)) {
  test(`a fallback popover in ${where} stays over the next sibling`, async () => {
    $container = document.createElement('div');
    $container.className = 'rc-theme-material';
    $container.style.cssText = 'display: grid; justify-items: start; inline-size: 24rem';
    $container.innerHTML = markup;
    document.body.append($container);

    const $popover = $container.querySelector('rc-popover') as HTMLElement & {
      open: boolean;
      updateComplete: Promise<boolean>;
    };

    await $popover.updateComplete;
    $popover.open = true;
    await $popover.updateComplete;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const $content = $popover.querySelector<HTMLElement>('[slot="content"]')!;
    const $next =
      $popover.closest('rc-card, rc-field, rc-list-item, rc-splitter')!.nextElementSibling!;
    const content = $content.getBoundingClientRect();
    const next = $next.getBoundingClientRect();

    expect($content.hasAttribute('data-rc-popover-fallback-open')).toBe(true);

    // The case only proves something when the popup overlaps the sibling.
    const top = Math.max(content.top, next.top);
    const bottom = Math.min(content.bottom, next.bottom);
    const left = Math.max(content.left, next.left);
    const right = Math.min(content.right, next.right);

    expect(bottom - top, 'the popup overlaps the next sibling').toBeGreaterThan(4);
    expect(right - left, 'the popup overlaps the next sibling').toBeGreaterThan(4);

    const $hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);

    expect($content.contains($hit)).toBe(true);
  });
}
