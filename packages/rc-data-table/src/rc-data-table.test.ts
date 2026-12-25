import { html } from 'lit';
import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-lit';

import { registerMessages } from '@rcarls/rc-common';
import { expectNoA11yViolations } from '../../../test-helpers/a11y.js';
import './define.js';
import type { RCDataTable } from './rc-data-table.js';

const table = html`
  <table>
    <caption>
      Products. Column headers with buttons are sortable.
    </caption>
    <thead>
      <tr>
        <th scope="col" data-rc-sort-key="name"><button type="button">Name</button></th>
        <th scope="col" data-rc-sort-key="price" data-rc-sort-first="descending">
          <button type="button">Price</button>
        </th>
        <th scope="col">Notes</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Alpha</td>
        <td>3</td>
        <td>—</td>
      </tr>
      <tr>
        <td>Beta</td>
        <td>1</td>
        <td>—</td>
      </tr>
    </tbody>
  </table>
`;

async function host(screen: ReturnType<typeof render>): Promise<RCDataTable> {
  const $host = screen.container.querySelector('rc-data-table')!;

  await $host.updateComplete;

  return $host;
}

const header = ($host: Element, key: string) =>
  $host.querySelector<HTMLTableCellElement>(`th[data-rc-sort-key="${key}"]`)!;
const sortButton = ($host: Element, key: string) =>
  header($host, key).querySelector<HTMLButtonElement>('button')!;
const sorted = ($host: Element) =>
  [...$host.querySelectorAll('th[aria-sort]')].map(
    ($th) => `${($th as HTMLElement).dataset.rcSortKey}:${$th.getAttribute('aria-sort')}`,
  );

test('keeps the authored table, header buttons, and rows intact', async () => {
  const screen = render(html`<rc-data-table>${table}</rc-data-table>`);
  const $host = await host(screen);

  expect($host.querySelector(':scope > table')?.isConnected).toBe(true);
  expect($host.querySelectorAll('tbody tr')).toHaveLength(2);
  expect(sortButton($host, 'name').textContent).toBe('Name');
  expect(sorted($host)).toEqual([]);
});

test('reflects the default sort as aria-sort on the active header only', async () => {
  const screen = render(html`
    <rc-data-table default-sort-key="price" default-sort-direction="descending"
      >${table}</rc-data-table
    >
  `);
  const $host = await host(screen);

  await vi.waitFor(() => expect(sorted($host)).toEqual(['price:descending']));
  expect(header($host, 'name').hasAttribute('aria-sort')).toBe(false);
});

test('uncontrolled: activating a header sorts by it, then toggles its direction', async () => {
  const onSort = vi.fn();
  const screen = render(html`
    <rc-data-table @rc-data-table-sort=${onSort}>${table}</rc-data-table>
  `);
  const $host = await host(screen);

  sortButton($host, 'name').click();
  await vi.waitFor(() => expect(sorted($host)).toEqual(['name:ascending']));

  sortButton($host, 'name').click();
  await vi.waitFor(() => expect(sorted($host)).toEqual(['name:descending']));

  expect(onSort.mock.calls.map(([event]) => event.detail)).toEqual([
    { key: 'name', direction: 'ascending', previousKey: undefined, previousDirection: undefined },
    { key: 'name', direction: 'descending', previousKey: 'name', previousDirection: 'ascending' },
  ]);
});

test('a column can start descending', async () => {
  const screen = render(html`<rc-data-table default-sort-key="name">${table}</rc-data-table>`);
  const $host = await host(screen);

  sortButton($host, 'price').click();

  await vi.waitFor(() => expect(sorted($host)).toEqual(['price:descending']));
});

test('controlled: a request is reported and the host decides', async () => {
  const onSort = vi.fn();
  const screen = render(html`
    <rc-data-table sort-key="name" sort-direction="ascending" @rc-data-table-sort=${onSort}>
      ${table}
    </rc-data-table>
  `);
  const $host = await host(screen);

  sortButton($host, 'price').click();
  await $host.updateComplete;

  expect(onSort.mock.calls[0]?.[0].detail.key).toBe('price');
  expect(sorted($host)).toEqual(['name:ascending']);

  $host.sortKey = 'price';
  $host.sortDirection = 'descending';

  await vi.waitFor(() => expect(sorted($host)).toEqual(['price:descending']));
});

test('host writes are silent', async () => {
  const onSort = vi.fn();
  const screen = render(html`
    <rc-data-table @rc-data-table-sort=${onSort}>${table}</rc-data-table>
  `);
  const $host = await host(screen);

  $host.sortKey = 'name';
  $host.defaultSortDirection = 'descending';
  await $host.updateComplete;

  expect(onSort).not.toHaveBeenCalled();
  expect(sorted($host)).toEqual(['name:descending']);
});

test('canceling the sort event leaves the state and cancels a header link', async () => {
  const screen = render(html`
    <rc-data-table @rc-data-table-sort=${(event: Event) => event.preventDefault()}>
      <table>
        <caption>
          Products
        </caption>
        <thead>
          <tr>
            <th scope="col" data-rc-sort-key="name"><a href="?sort=name">Name</a></th>
          </tr>
        </thead>
      </table>
    </rc-data-table>
  `);
  const $host = await host(screen);
  const clicks: boolean[] = [];

  // An ancestor sees the click after the element's own listener has run.
  screen.container.addEventListener('click', (event) => clicks.push(event.defaultPrevented));
  $host.querySelector('a')!.click();

  expect(clicks).toEqual([true]);
  expect(sorted($host)).toEqual([]);
});

test('shows a distinct indicator for unsorted, ascending, and descending columns', async () => {
  const screen = render(html`<rc-data-table default-sort-key="name">${table}</rc-data-table>`);
  const $host = await host(screen);
  const indicator = (key: string) => getComputedStyle(sortButton($host, key), '::after').content;

  await vi.waitFor(() => expect(sorted($host)).toEqual(['name:ascending']));
  expect(indicator('name')).toContain('▲');
  expect(indicator('price')).toContain('◇');

  sortButton($host, 'name').click();

  await vi.waitFor(() => expect(indicator('name')).toContain('▼'));
  // The indicator is not part of the button's name.
  expect(sortButton($host, 'name').textContent).toBe('Name');
});

test('announces the sort when announce is set, in the element language', async () => {
  registerMessages('fr', {
    'rc-data-table': {
      sorted: (column, direction) =>
        `Trié par ${column}, ${direction === 'ascending' ? 'croissant' : 'décroissant'}`,
    },
  });

  const screen = render(html`<rc-data-table lang="fr" announce>${table}</rc-data-table>`);
  const $host = await host(screen);

  sortButton($host, 'name').click();

  await vi.waitFor(() =>
    expect(
      [...document.querySelectorAll('[data-rc-live-announcer]')].map(($el) => $el.textContent),
    ).toContain('Trié par Name, croissant'),
  );
});

test('becomes a focusable group named by the caption only while the table overflows', async () => {
  const screen = render(html`
    <div style="inline-size: 120px">
      <rc-data-table>${table}</rc-data-table>
    </div>
  `);
  const $host = await host(screen);

  await vi.waitFor(() => expect($host.getAttribute('role')).toBe('group'));
  expect($host.tabIndex).toBe(0);
  expect($host.getAttribute('aria-labelledby')).toBe($host.querySelector('caption')?.id);

  ($host.parentElement as HTMLElement).style.inlineSize = '2000px';

  await vi.waitFor(() => expect($host.hasAttribute('role')).toBe(false));
  expect($host.hasAttribute('tabindex')).toBe(false);
});

test('keeps author role, focus order, and name when overflow ends', async () => {
  const screen = render(html`
    <div style="inline-size: 120px">
      <span id="table-name">Inventory</span>
      <rc-data-table role="region" tabindex="-1" aria-labelledby="table-name"
        >${table}</rc-data-table
      >
    </div>
  `);
  const $host = await host(screen);

  await vi.waitFor(() => expect($host.scrollWidth).toBeGreaterThan($host.clientWidth + 1));
  expect($host.getAttribute('role')).toBe('region');
  expect($host.getAttribute('tabindex')).toBe('-1');
  expect($host.getAttribute('aria-labelledby')).toBe('table-name');
  expect($host.querySelector('caption')?.hasAttribute('id')).toBe(false);

  ($host.parentElement as HTMLElement).style.inlineSize = '2000px';

  await vi.waitFor(() => expect($host.scrollWidth).toBeLessThanOrEqual($host.clientWidth + 1));
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  expect($host.getAttribute('role')).toBe('region');
  expect($host.getAttribute('tabindex')).toBe('-1');
  expect($host.getAttribute('aria-labelledby')).toBe('table-name');
});

test('warns in development about a sortable header without a button', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const screen = render(html`
    <rc-data-table>
      <table>
        <caption>
          Products
        </caption>
        <thead>
          <tr>
            <th scope="col" data-rc-sort-key="name">Name</th>
          </tr>
        </thead>
      </table>
    </rc-data-table>
  `);

  await host(screen);

  expect(warn).toHaveBeenCalledWith(
    expect.stringContaining('no direct child <button>'),
    expect.anything(),
  );

  warn.mockRestore();
});

test('has no accessibility violations while sorted', async () => {
  const screen = render(html`
    <div style="inline-size: 120px">
      <rc-data-table default-sort-key="name">${table}</rc-data-table>
    </div>
  `);
  const $host = await host(screen);

  await vi.waitFor(() => expect(sorted($host)).toEqual(['name:ascending']));
  await expectNoA11yViolations(screen.container);
});

test('keeps the host free of click listeners, which hide header buttons from TalkBack', async () => {
  const listen = vi.spyOn(HTMLElement.prototype, 'addEventListener');

  try {
    const $host = await host(render(html`<rc-data-table>${table}</rc-data-table>`));

    const targets = listen.mock.calls.flatMap(([type], i) =>
      type === 'click' ? [listen.mock.contexts[i]] : [],
    );

    expect(new Set(targets)).toEqual(
      new Set([sortButton($host, 'name'), sortButton($host, 'price')]),
    );
  } finally {
    listen.mockRestore();
  }
});

test('sorts by header buttons added after the first render or while detached', async () => {
  const $host = await host(render(html`<rc-data-table>${table}</rc-data-table>`));
  const sort = vi.fn();
  const replace = () => header($host, 'name').replaceChildren(document.createElement('button'));

  $host.addEventListener('rc-data-table-sort', sort);

  const $old = sortButton($host, 'name');

  replace();
  await Promise.resolve();
  sortButton($host, 'name').click();
  $old.click();
  expect(sort).toHaveBeenCalledTimes(1);

  const $parent = $host.parentElement!;

  $host.remove();
  replace();
  $parent.append($host);
  sortButton($host, 'name').click();
  expect(sort).toHaveBeenCalledTimes(2);
});

test('only the inner data table sorts when its header is activated', async () => {
  const screen = render(html`
    <rc-data-table data-testid="outer">
      <table>
        <caption>
          Products
        </caption>
        <thead>
          <tr>
            <th data-rc-sort-key="name"><button>Name</button></th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <rc-data-table data-testid="inner">
                <table>
                  <caption>
                    Variants
                  </caption>
                  <thead>
                    <tr>
                      <th data-rc-sort-key="name"><button>Name</button></th>
                    </tr>
                  </thead>
                </table>
              </rc-data-table>
            </td>
          </tr>
        </tbody>
      </table>
    </rc-data-table>
  `);
  const $outer = (await screen.getByTestId('outer').element()) as RCDataTable;
  const $inner = (await screen.getByTestId('inner').element()) as RCDataTable;
  const sort = vi.fn();

  $outer.addEventListener('rc-data-table-sort', sort);
  await $outer.updateComplete;
  await $inner.updateComplete;
  $inner.querySelector('button')?.click();
  await $inner.updateComplete;

  expect(sort).toHaveBeenCalledTimes(1);
  expect(sort.mock.calls[0]?.[0].target).toBe($inner);
  expect($inner.sortKey).toBe('name');
  expect($outer.sortKey).toBeUndefined();
  expect($outer.querySelector('th')?.hasAttribute('aria-sort')).toBe(false);
});
