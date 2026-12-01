import { afterEach, expect, test } from 'vitest';

import './defaults.css';
import './bridge.css';
import './native.css';
import './css-components.css';

afterEach(() => {
  document.body.replaceChildren();
});

test('opt-in native layer styles controls without taking over RC-owned children', () => {
  const scope = document.createElement('div');

  scope.className = 'rc-theme-win31';

  scope.style.cssText =
    '--rc-button-bg: rgb(1 2 3); --rc-button-color: rgb(4 5 6); --rc-font-family: monospace; --rc-font-size: 19px; --rc-font-weight: 600; --rc-line-height: 1.4;';

  scope.innerHTML = `
    <button type="button">Native action</button>
    <input type="text" aria-label="Native text">
    <select aria-label="Native select"><option>One</option></select>
    <textarea aria-label="Native textarea"></textarea>
    <input type="checkbox" aria-label="Native checkbox">
    <input type="range" aria-label="Native range">
    <progress value="2" max="5"></progress>
    <input aria-label="Omitted type">
    <rc-button><button type="button">Owned action</button></rc-button>
    <rc-button><div><button type="button">Nested owned action</button></div></rc-button>
    <rc-card><button slot="actions" type="button">Card action</button></rc-card>
    <rc-toolbar><input id="toolbar-input" aria-label="Toolbar input"><select id="toolbar-select"><option>One</option></select></rc-toolbar>
    <rc-menu><button id="menu-row" role="menuitem" type="button">Menu row</button></rc-menu>
    <div data-rc-native="off"><button id="opted-out" type="button">Opted out</button></div>
  `;

  document.body.append(scope);

  const nativeButton = scope.querySelector('button:not(rc-button > button)')!;
  const nativeInput = scope.querySelector('input[type="text"]')!;
  const nativeSelect = scope.querySelector('select')!;
  const nativeTextarea = scope.querySelector('textarea')!;
  const omittedInput = scope.querySelector('input:not([type])')!;
  const ownedButton = scope.querySelector('rc-button > button')!;
  const nestedOwnedButton = scope.querySelector('rc-button > div > button')!;
  const cardAction = scope.querySelector('rc-card > button')!;

  expect(getComputedStyle(nativeButton).minBlockSize).not.toBe('0px');
  expect(getComputedStyle(nativeButton).backgroundColor).toBe('rgb(1, 2, 3)');
  expect(getComputedStyle(nativeButton).color).toBe('rgb(4, 5, 6)');
  expect(getComputedStyle(nativeButton).fontFamily).toContain('monospace');
  expect(getComputedStyle(nativeInput).fontSize).toBe('19px');
  expect(getComputedStyle(nativeInput).minBlockSize).not.toBe('0px');
  expect(getComputedStyle(nativeSelect).minBlockSize).not.toBe('0px');
  expect(getComputedStyle(nativeTextarea).minBlockSize).not.toBe('0px');
  expect(getComputedStyle(omittedInput).minBlockSize).not.toBe('0px');
  expect(getComputedStyle(cardAction).minBlockSize).not.toBe('0px');
  expect(getComputedStyle(scope.querySelector('#toolbar-input')!).minBlockSize).not.toBe('0px');
  expect(getComputedStyle(scope.querySelector('#toolbar-select')!).minBlockSize).not.toBe('0px');
  expect(getComputedStyle(scope.querySelector('#menu-row')!).minBlockSize).toBe('0px');
  expect(getComputedStyle(scope.querySelector('#opted-out')!).minBlockSize).toBe('0px');
  expect(getComputedStyle(scope.querySelector('input[type="range"]')!).accentColor).not.toBe('');
  expect(getComputedStyle(scope.querySelector('progress')!).accentColor).not.toBe('');
  expect(getComputedStyle(ownedButton).minBlockSize).toBe('0px');
  expect(getComputedStyle(nestedOwnedButton).minBlockSize).not.toBe('0px');
});

test('the description list recipe stacks, tiles, and aligns terms with their values', () => {
  const scope = document.createElement('div');

  scope.className = 'rc-theme-win31';
  scope.style.inlineSize = '40rem';

  scope.innerHTML = `
    <dl class="rc-description-list" id="stacked">
      <div><dt>Kind</dt><dd>Crash</dd></div>
      <div><dt>Status</dt><dd>Open</dd></div>
    </dl>
    <dl class="rc-description-list" id="ungrouped">
      <dt>One</dt><dd>1</dd>
      <dt>Two</dt><dd>2</dd>
    </dl>
    <dl class="rc-description-list rc-description-list--inline" id="inline" style="inline-size: 200px">
      <dt>${'requestId'.repeat(30)}</dt><dd>${'a'.repeat(400)}</dd>
      <div><dt>route</dt><dd>/reports</dd><dd>/logs</dd></div>
    </dl>
  `;

  document.body.append(scope);

  const rect = (selector: string) => scope.querySelector(selector)!.getBoundingClientRect();
  const $inline = scope.querySelector<HTMLElement>('#inline')!;

  expect(getComputedStyle(scope.querySelector('#stacked dd')!).marginInlineStart).toBe('0px');

  expect(rect('#stacked div:first-child dd').top).toBeGreaterThan(
    rect('#stacked div:first-child dt').top,
  );

  expect(rect('#stacked div:last-child').top).toBe(rect('#stacked div:first-child').top);

  expect(rect('#stacked div:last-child').left).toBeGreaterThan(
    rect('#stacked div:first-child').right,
  );

  expect(rect('#ungrouped dt:nth-of-type(2)').top).toBeGreaterThan(
    rect('#ungrouped dd:nth-of-type(1)').bottom,
  );

  expect(rect('#inline > dd').top).toBe(rect('#inline > dt').top);
  expect(rect('#inline > dt').width).toBe($inline.clientWidth / 2);
  expect(rect('#inline > dd').left).toBeGreaterThan(rect('#inline > dt').right);
  expect(rect('#inline div dt').left).toBe(rect('#inline > dt').left);
  expect(rect('#inline div dd:last-child').left).toBe(rect('#inline div dd').left);
  expect(rect('#inline div dd:last-child').top).toBeGreaterThan(rect('#inline div dd').top);
  expect($inline.scrollWidth).toBeLessThanOrEqual($inline.clientWidth);

  scope.remove();
});

test('CSS component recipes use native states and logical layout', () => {
  const scope = document.createElement('div');

  scope.className = 'rc-theme-win31';

  scope.innerHTML = `
    <button class="rc-button" type="button" aria-pressed="true">Save</button>
    <label class="rc-chip"><input type="checkbox" checked>Filter</label>
    <div class="rc-chip-group"><button class="rc-chip">A</button><button class="rc-chip">B</button></div>
    <select class="rc-select"><option>One</option></select>
    <textarea class="rc-textarea"></textarea>
    <a class="rc-button">Dead link</a>
    <a href="#" class="rc-button">Live link</a>
    <article class="rc-card">Card</article>
    <ul class="rc-list"><li aria-selected="true">Selected</li></ul>
    <details class="rc-disclosure"><summary>More</summary><p>Details</p></details>
  `;

  document.body.append(scope);

  expect(getComputedStyle(scope.querySelector('button.rc-button')!).display).toBe('inline-flex');
  expect(getComputedStyle(scope.querySelector('a.rc-button:not([href])')!).display).toBe('inline');
  expect(getComputedStyle(scope.querySelector('a.rc-button[href]')!).display).toBe('inline-flex');
  expect(getComputedStyle(scope.querySelector('.rc-chip-group')!).flexWrap).toBe('wrap');
  expect(getComputedStyle(scope.querySelector('select.rc-select')!).minBlockSize).not.toBe('0px');

  expect(
    getComputedStyle(scope.querySelector('textarea.rc-textarea')!).paddingInlineStart,
  ).not.toBe('0px');

  expect(getComputedStyle(scope.querySelector('.rc-card')!).display).toBe('grid');
  expect(getComputedStyle(scope.querySelector('.rc-list')!).listStyleType).toBe('none');
  expect(getComputedStyle(scope.querySelector('details')!).paddingInlineStart).not.toBe('0px');

  const chipInput = scope.querySelector('label.rc-chip input') as HTMLInputElement;
  const chipLabel = chipInput.closest('label')!;

  expect(getComputedStyle(chipInput).position).toBe('absolute');
  chipInput.focus();
  expect(getComputedStyle(chipLabel).outlineStyle).not.toBe('none');

  chipInput.disabled = true;
  expect(getComputedStyle(chipLabel).cursor).toBe('not-allowed');

  const css = Object.values(
    import.meta.glob('./css-components/*.css', { query: '?raw', import: 'default', eager: true }),
  ).join('\n');

  expect(css).toContain('@media (forced-colors: active)');
  expect(css).toContain('border-color: Highlight');
});

test('Win31 CSS-only controls retain bevels and period state colors', () => {
  const scope = document.createElement('div');

  scope.className = 'rc-theme-win31';

  scope.innerHTML = `
    <button class="rc-button" type="button" aria-pressed="true">Pressed</button>
    <button class="rc-button" type="button" disabled>Disabled</button>
    <label class="rc-chip"><input type="checkbox" checked>Checked</label>
  `;

  document.body.append(scope);

  const pressed = scope.querySelector('button[aria-pressed]')!;
  const disabled = scope.querySelector('button:disabled')!;
  const checkedChip = scope.querySelector('label.rc-chip')!;

  expect(getComputedStyle(pressed).boxShadow).toContain('inset');
  expect(getComputedStyle(pressed).backgroundColor).toBe('rgb(192, 192, 192)');
  expect(getComputedStyle(pressed).color).toBe('rgb(0, 0, 0)');
  expect(getComputedStyle(disabled).textShadow).not.toBe('none');
  expect(getComputedStyle(checkedChip).color).toBe('rgb(0, 0, 0)');
  expect(getComputedStyle(checkedChip).boxShadow).toContain('inset');
});
