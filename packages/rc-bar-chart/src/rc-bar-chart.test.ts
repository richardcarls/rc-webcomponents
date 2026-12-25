import { html } from 'lit';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-lit';

import { expectNoA11yViolations } from '../../../test-helpers/a11y.js';
import { FLOW_FIXTURES, flowLabel, inFlow } from '../../../test-helpers/flow.js';
import './define.js';
import { axisTicks, cellValue, labelStep, niceMax, type RCBarChart } from './rc-bar-chart.js';

/** Renders a chart from plain markup, so tables parse the way an HTML page's would. */
async function setup(markup: string, width = 480): Promise<RCBarChart> {
  const screen = render(html`<div data-testid="wrap" style="inline-size: ${width}px"></div>`);
  const $wrap = screen.getByTestId('wrap').element() as HTMLElement;

  $wrap.innerHTML = markup;

  const host = $wrap.querySelector('rc-bar-chart') as RCBarChart;

  await settle(host);

  return host;
}

async function settle(host: RCBarChart): Promise<void> {
  await host.updateComplete;
  await vi.waitFor(() => expect(host.shadowRoot?.querySelector('svg')).not.toBeNull());
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  await host.updateComplete;
}

/**
 * Moves the test pointer to a far corner. A pointer resting over a bar reads it, and
 * the browser re-checks what's under the pointer after a layout change.
 */
async function movePointerAway(): Promise<void> {
  const $away = document.createElement('div');

  $away.style.cssText =
    'position: fixed; inset-block-end: 0; inset-inline-end: 0; inline-size: 4px; block-size: 4px';

  document.body.append($away);
  await userEvent.hover($away);
  $away.remove();
}

const TABLE = `
  <table>
    <caption>Daily requests</caption>
    <thead><tr><th>Day</th><th>Requests</th><th>Status</th></tr></thead>
    <tbody>
      <tr><th scope="row">Mon</th><td><data value="1200">1,200</data></td><td>Normal</td></tr>
      <tr><th scope="row">Tue</th><td></td><td></td></tr>
      <tr><th scope="row">Wed</th><td>450</td><td>Normal</td></tr>
      <tr data-rc-partial><th scope="row">Thu</th><td><data value="800">800</data></td><td>Busy</td></tr>
    </tbody>
  </table>
`;

const bars = (host: RCBarChart) => [...host.shadowRoot!.querySelectorAll<SVGPathElement>('.bar')];
const chartPart = (host: RCBarChart) =>
  host.shadowRoot!.querySelector<HTMLElement>('[part="chart"]')!;
const tooltip = (host: RCBarChart) =>
  host.shadowRoot!.querySelector<HTMLElement>('[part="tooltip"]');
const hits = (host: RCBarChart) => [...host.shadowRoot!.querySelectorAll<SVGRectElement>('.hit')];

describe('scale helpers', () => {
  test.each([
    [1952, 2000],
    [2001, 2500],
    [2165, 2500],
    [1100, 1200],
    [61_000, 80_000],
    [100_000, 100_000],
    [0.3, 0.3],
    [0, 1],
  ])('niceMax rounds %d up to %d', (value, expected) => {
    expect(niceMax(value)).toBeCloseTo(expected, 9);
  });

  test('axis ticks split into clean intervals', () => {
    expect(axisTicks(100_000)).toEqual([0, 20_000, 40_000, 60_000, 80_000, 100_000]);
    expect(axisTicks(2000)).toEqual([0, 500, 1000, 1500, 2000]);
    expect(axisTicks(2500)).toEqual([0, 500, 1000, 1500, 2000, 2500]);
    expect(axisTicks(1200)).toEqual([0, 200, 400, 600, 800, 1000, 1200]);
    expect(axisTicks(3000)).toEqual([0, 500, 1000, 1500, 2000, 2500, 3000]);
    expect(axisTicks(1750)).toHaveLength(5);
  });

  test('every rounded axis top splits into three to six clean ticks', () => {
    for (const step of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8]) {
      const max = step * 1000;
      const ticks = axisTicks(max);
      const interval = ticks[1]!;

      expect(ticks.length - 1, String(max)).toBeGreaterThanOrEqual(3);
      expect(ticks.length - 1, String(max)).toBeLessThanOrEqual(6);
      expect([100, 200, 250, 500, 1000, 2000], String(max)).toContain(interval);
    }
  });

  test('label step skips labels that would overlap', () => {
    expect(labelStep(30, 10, 45)).toBe(5);
    expect(labelStep(5, 80, 40)).toBe(1);
  });

  test('cell values come from <data> or plain numbers only', () => {
    const $row = document.createElement('tr');

    $row.innerHTML =
      '<td><data value="1240">1,240</data></td><td>1,240</td><td> 12.5 </td><td></td>';

    expect([...$row.cells].map(($cell) => cellValue($cell))).toEqual([1240, null, 12.5, null]);
  });
});

test('draws one bar per row with a value and leaves a gap for a missing one', async () => {
  const host = await setup(`<rc-bar-chart>${TABLE}</rc-bar-chart>`);

  expect(host.data.bars.map((bar) => bar.value)).toEqual([1200, null, 450, 800]);
  expect(bars(host)).toHaveLength(3);
  expect(hits(host)).toHaveLength(4);

  // The partial row draws faint with an edge.
  expect(bars(host).at(-1)!.classList.contains('partial')).toBe(true);
  expect(bars(host)[0]!.classList.contains('partial')).toBe(false);
});

test('scales bars to a rounded axis, or to max when set', async () => {
  const host = await setup(`<rc-bar-chart>${TABLE}</rc-bar-chart>`);
  const height = (path: SVGPathElement) => path.getBBox().height;
  const [mon, wed] = bars(host);

  // The largest value, 1,200, is already a clean top: six ticks of 200.
  expect(height(wed!) / height(mon!)).toBeCloseTo(450 / 1200, 1);
  expect(host.shadowRoot!.querySelectorAll('.grid')).toHaveLength(7);

  const tallest = height(mon!);

  host.max = 5000;
  await host.updateComplete;

  expect(height(bars(host)[0]!)).toBeCloseTo((tallest * 1200) / 5000, 0);
});

test('draws reference lines from the datalist and leaves out lines above the axis', async () => {
  const host = await setup(`
    <rc-bar-chart>${TABLE}
      <datalist>
        <option value="1000" label="Limit"></option>
        <option value="1100"></option>
        <option value="9000" label="Cap"></option>
        <option value="nope" label="Bad"></option>
      </datalist>
    </rc-bar-chart>
  `);

  expect(host.references.map((line) => line.value)).toEqual([1000, 1100, 9000]);
  expect(host.shadowRoot!.querySelectorAll('.reference')).toHaveLength(2);

  expect(
    [...host.shadowRoot!.querySelectorAll('.reference-label')].map(($label) => $label.textContent),
  ).toEqual(['Limit']);
});

test('keeps the table in the accessibility tree, out of sight', async () => {
  const host = await setup(`<rc-bar-chart>${TABLE}</rc-bar-chart>`);
  const $table = host.querySelector('table')!;
  const rect = $table.getBoundingClientRect();

  expect($table.isConnected).toBe(true);
  expect(host.shadowRoot!.querySelector('slot')!.assignedElements()).toContain($table);
  expect(getComputedStyle($table).display).not.toBe('none');
  expect(document.elementFromPoint(rect.left + 1, rect.top + 1)).not.toBe($table);

  const $chart = chartPart(host);

  expect($chart.getAttribute('role')).toBe('group');

  expect($chart.getAttribute('aria-label')).toBe('Daily requests');

  expect(host.shadowRoot!.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
});

test('the arrow keys read each bar aloud, and Escape clears the reading', async () => {
  const host = await setup(`<rc-bar-chart>${TABLE}</rc-bar-chart>`);
  const $chart = chartPart(host);

  await movePointerAway();

  $chart.focus();
  await host.updateComplete;

  // Focus starts on the latest bar.
  await vi.waitFor(() => expect(tooltip(host)?.textContent).toContain('Thu, partial'));

  await vi.waitFor(() =>
    expect(document.body.textContent).toContain('Thu, partial. Requests: 800. Status: Busy'),
  );

  await userEvent.keyboard('{ArrowLeft}');
  await host.updateComplete;
  expect(tooltip(host)?.textContent).toContain('450');

  await userEvent.keyboard('{ArrowLeft}');
  await host.updateComplete;
  expect(tooltip(host)?.textContent).toContain('No value');
  await vi.waitFor(() => expect(document.body.textContent).toContain('Tue. Requests: No value'));

  await userEvent.keyboard('{Home}');
  await host.updateComplete;
  expect(tooltip(host)?.textContent).toContain('1,200');
  expect(host.shadowRoot!.querySelector('.bar.active')).toBe(bars(host)[0]);
  expect(host.shadowRoot!.querySelector('.crosshair')).not.toBeNull();

  await userEvent.keyboard('{End}');
  await host.updateComplete;
  expect(tooltip(host)?.textContent).toContain('800');

  await userEvent.keyboard('{Escape}');
  await host.updateComplete;
  expect(tooltip(host)).toBeNull();
  expect(host.shadowRoot!.querySelector('.crosshair')).toBeNull();
});

test('a pointer over a bar shows its tooltip until it leaves', async () => {
  const host = await setup(`<rc-bar-chart>${TABLE}</rc-bar-chart>`);
  const $hit = hits(host)[0]!;

  $hit.dispatchEvent(new PointerEvent('pointerenter'));
  await host.updateComplete;

  expect(tooltip(host)?.textContent).toContain('Mon');
  expect(tooltip(host)?.textContent).toContain('Status: Normal');

  chartPart(host).dispatchEvent(new PointerEvent('pointerleave'));
  await host.updateComplete;

  expect(tooltip(host)).toBeNull();
});

test('redraws when the table changes in place', async () => {
  const host = await setup(`<rc-bar-chart>${TABLE}</rc-bar-chart>`);
  const $cell = host.querySelector('tbody tr:nth-child(2) td')!;

  $cell.innerHTML = '<data value="600">600</data>';
  await vi.waitFor(() => expect(bars(host)).toHaveLength(4));

  host.querySelector('tbody tr:last-child')!.removeAttribute('data-rc-partial');
  await vi.waitFor(() => expect(host.shadowRoot!.querySelector('.bar.partial')).toBeNull());

  host.querySelector('caption')!.textContent = 'Weekly requests';

  await vi.waitFor(() =>
    expect(chartPart(host).getAttribute('aria-label')).toContain('Weekly requests'),
  );
});

test('formats ticks in the element locale, compact on a large axis', async () => {
  const host = await setup(`
    <rc-bar-chart lang="de" max="100000">
      <table><tbody><tr><th>A</th><td>61000</td></tr></tbody></table>
    </rc-bar-chart>
  `);
  const labels = [...host.shadowRoot!.querySelectorAll('.tick')].map(($tick) => $tick.textContent);

  expect(labels).toContain(new Intl.NumberFormat('de', { notation: 'compact' }).format(20_000));
});

test('takes its text from messages', async () => {
  const host = await setup(`<rc-bar-chart>${TABLE}</rc-bar-chart>`);

  host.messages = { instructions: 'Read with arrows.', noValue: 'Empty' };
  await host.updateComplete;

  await userEvent.tab();
  await vi.waitFor(() => expect(document.body.textContent).toContain('Busy. Read with arrows.'));
});

test('renders the plain table before a table arrives, and warns in development', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const host = await (async () => {
    const screen = render(html`<rc-bar-chart data-testid="host"></rc-bar-chart>`);
    const $host = screen.getByTestId('host').element() as RCBarChart;

    await $host.updateComplete;

    return $host;
  })();

  expect(host.shadowRoot!.querySelector('svg')).toBeNull();

  expect(warn).toHaveBeenCalledWith(
    expect.stringContaining('[rc-bar-chart] Requires a child <table> element.'),
    host,
  );

  warn.mockRestore();
});

describe('layout follows the flow', () => {
  for (const flow of FLOW_FIXTURES) {
    test(flowLabel(flow), async () => {
      const screen = render(
        inFlow(
          html`<div data-testid="wrap" style="inline-size: 480px; block-size: 480px"></div>`,
          flow,
        ),
      );
      const $wrap = screen.getByTestId('wrap').element() as HTMLElement;

      // Inside vertical text the chart is an orthogonal flow and needs a size.
      $wrap.innerHTML = `<rc-bar-chart style="inline-size: 100%">${TABLE}</rc-bar-chart>`;

      const host = $wrap.querySelector('rc-bar-chart') as RCBarChart;

      await settle(host);

      const [first, , last] = bars(host).map((path) => path.getBoundingClientRect());
      const rtl = flow.dir === 'rtl';

      // The first row runs from the inline start: left in LTR, right in RTL.
      expect(rtl ? first!.left > last!.left : first!.left < last!.left).toBe(true);
    });
  }

  test('after a runtime dir flip', async () => {
    const screen = render(
      inFlow(html`<div data-testid="wrap" style="inline-size: 480px"></div>`, FLOW_FIXTURES[0]!),
    );
    const $wrap = screen.getByTestId('wrap').element() as HTMLElement;

    $wrap.innerHTML = `<rc-bar-chart>${TABLE}</rc-bar-chart>`;

    const host = $wrap.querySelector('rc-bar-chart') as RCBarChart;

    await settle(host);

    (screen.getByTestId('flow').element() as HTMLElement).dir = 'rtl';

    await vi.waitFor(() => {
      const [first, , last] = bars(host).map((path) => path.getBoundingClientRect());

      expect(first!.left).toBeGreaterThan(last!.left);
    });

    // ArrowLeft moves toward the end in RTL.
    await movePointerAway();
    chartPart(host).focus();
    await host.updateComplete;
    await userEvent.keyboard('{Home}');
    await userEvent.keyboard('{ArrowLeft}');
    await host.updateComplete;

    expect(tooltip(host)?.textContent).toContain('Tue');
  });
});

test('shows the table while focus is inside it, such as on a link in a detail cell', async () => {
  const host = await setup(`
    <rc-bar-chart>
      <table>
        <caption>Requests</caption>
        <tbody>
          <tr><th scope="row">Mon</th><td>5</td><td><a href="#mon">Details</a></td></tr>
        </tbody>
      </table>
    </rc-bar-chart>
  `);
  const $link = host.querySelector('a')!;

  $link.focus();
  await host.updateComplete;

  const rect = $link.getBoundingClientRect();

  expect(rect.width).toBeGreaterThan(10);
  expect(document.elementFromPoint(rect.left + 2, rect.top + 2)).toBe($link);

  $link.blur();
  await host.updateComplete;

  const hidden = $link.getBoundingClientRect();

  expect(document.elementFromPoint(hidden.left + 1, hidden.top + 1)).not.toBe($link);
});

test('a long tooltip wraps and stays inside a narrow chart', async () => {
  const long = 'A detail line long enough to run well past the edge of a narrow chart';
  const host = await setup(
    `<rc-bar-chart>
      <table><tbody>
        <tr><th scope="row">Mon</th><td>5</td><td>${long}</td></tr>
        <tr><th scope="row">Tue</th><td>8</td><td>${long}</td></tr>
      </tbody></table>
    </rc-bar-chart>`,
    300,
  );
  const chart = chartPart(host).getBoundingClientRect();

  for (const $hit of hits(host)) {
    $hit.dispatchEvent(new PointerEvent('pointerenter'));
    await host.updateComplete;

    const tip = tooltip(host)!.getBoundingClientRect();

    expect(tip.left).toBeGreaterThanOrEqual(chart.left - 0.5);
    expect(tip.right).toBeLessThanOrEqual(chart.right + 0.5);
  }
});

test('small fractional axes keep adjacent tick labels distinct', async () => {
  const host = await setup(`
    <rc-bar-chart max="0.0001">
      <table><tbody><tr><th scope="row">A</th><td>0.00005</td></tr></tbody></table>
    </rc-bar-chart>
  `);
  const labels = [...host.shadowRoot!.querySelectorAll('.tick')]
    .slice(0, 6)
    .map(($tick) => $tick.textContent);

  expect(new Set(labels).size).toBe(labels.length);
  expect(labels.at(-1)).toBe('0.0001');
});

test('in RTL, value and reference labels stay outside the plot', async () => {
  const host = await setup(`
    <div dir="rtl">
      <rc-bar-chart>${TABLE}
        <datalist><option value="1000" label="Limit"></option></datalist>
      </rc-bar-chart>
    </div>
  `);
  const $grid = host.shadowRoot!.querySelector<SVGLineElement>('.grid')!;
  const plot = $grid.getBoundingClientRect();

  for (const $tick of host.shadowRoot!.querySelectorAll<SVGTextElement>('.tick')) {
    if ($tick.getAttribute('text-anchor') === 'end') {
      expect($tick.getBoundingClientRect().left).toBeGreaterThanOrEqual(plot.right);
    }
  }

  const $limit = host.shadowRoot!.querySelector<SVGTextElement>('.reference-label')!;

  expect($limit.getBoundingClientRect().right).toBeLessThanOrEqual(plot.left);
});

test('without ResizeObserver, the chart measures once and keeps the table until it draws', async () => {
  const original = window.ResizeObserver;

  // @ts-expect-error -- simulates an engine without ResizeObserver.
  delete window.ResizeObserver;

  try {
    const host = await setup(`<rc-bar-chart>${TABLE}</rc-bar-chart>`);

    expect(bars(host)).toHaveLength(3);
    expect(host.shadowRoot!.querySelector('.fallback')).not.toBeNull();
  } finally {
    window.ResizeObserver = original;
  }
});

test('keeps the table visible when the chart has no size to draw in', async () => {
  const original = window.ResizeObserver;

  // @ts-expect-error -- simulates an engine without ResizeObserver.
  delete window.ResizeObserver;

  try {
    const screen = render(html`<div data-testid="wrap" style="display: none"></div>`);
    const $wrap = screen.getByTestId('wrap').element() as HTMLElement;

    $wrap.innerHTML = `<rc-bar-chart>${TABLE}</rc-bar-chart>`;

    const host = $wrap.querySelector('rc-bar-chart') as RCBarChart;

    await host.updateComplete;
    await host.updateComplete;

    expect(host.shadowRoot!.querySelector('svg')).toBeNull();
    expect(host.shadowRoot!.querySelector('.fallback')).toBeNull();
    expect(chartPart(host).hasAttribute('tabindex')).toBe(false);
  } finally {
    window.ResizeObserver = original;
  }
});

test('the drawing follows the measured size without setting it', async () => {
  const host = await setup(`<rc-bar-chart>${TABLE}</rc-bar-chart>`, 480);
  const $svg = host.shadowRoot!.querySelector('svg')!;

  expect($svg.getAttribute('viewBox')).toBe(
    `0 0 ${Math.round(chartPart(host).clientWidth)} ${Math.round(chartPart(host).clientHeight)}`,
  );

  (host.parentElement as HTMLElement).style.inlineSize = '300px';

  await vi.waitFor(() => expect($svg.getAttribute('viewBox')).toMatch(/^0 0 300 /));
  expect(host.getBoundingClientRect().width).toBe(300);
});

test('rc-bar-chart uses forced-colors-safe system colors', async () => {
  const { RCBarChart } = await import('./rc-bar-chart.js');
  const cssText = String(RCBarChart.styles);
  const block = cssText.slice(cssText.indexOf('@media (forced-colors: active)'));

  expect(block).toContain('CanvasText');
  expect(block).toContain('Highlight');
});

test('has no automated accessibility violations at rest or while reading a bar', async () => {
  const host = await setup(`<rc-bar-chart>${TABLE}</rc-bar-chart>`);

  await expectNoA11yViolations(host.parentElement as HTMLElement);

  chartPart(host).focus();
  await host.updateComplete;

  await expectNoA11yViolations(host.parentElement as HTMLElement);
});

test('says how to use the keys on keyboard focus, not on a click or a move', async () => {
  const host = await setup(`<rc-bar-chart>${TABLE}</rc-bar-chart>`);
  const $chart = chartPart(host);
  const hint = 'Use the arrow keys to read each bar.';

  await movePointerAway();
  await userEvent.click($chart, { position: { x: 5, y: 5 } });
  await vi.waitFor(() => expect(document.body.textContent).toContain('Thu, partial. Requests'));
  expect(document.body.textContent).not.toContain(hint);

  const $before = document.createElement('button');

  host.before($before);
  $before.focus();
  await userEvent.tab();
  expect(host.shadowRoot!.activeElement).toBe($chart);
  await vi.waitFor(() => expect(document.body.textContent).toContain(`Busy. ${hint}`));

  await userEvent.keyboard('{Home}');
  await vi.waitFor(() => expect(document.body.textContent).toContain('Mon. Requests: 1,200'));
  expect(document.body.textContent).not.toContain(hint);
});
