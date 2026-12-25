import { html } from 'lit';
import { describe, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-lit';

import { expectNoA11yViolations } from '../../../test-helpers/a11y.js';
import { FLOW_FIXTURES, flowLabel, inFlow } from '../../../test-helpers/flow.js';
import type { FlowFixture } from '../../../test-helpers/flow.js';
import './define.js';
import { meterRegion } from './meterRegion.js';
import { RCMeter } from './rc-meter.js';

const part = (host: RCMeter, name: string) =>
  host.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`) ?? null;

const parts = (host: RCMeter, name: string) =>
  Array.from(host.shadowRoot?.querySelectorAll<HTMLElement>(`[part="${name}"]`) ?? []);

/** Distance from the track's inline-start edge to the center of `el`, in its flow. */
function inlineOffset(track: HTMLElement, el: HTMLElement, flow: FlowFixture): number {
  const t = track.getBoundingClientRect();
  const r = el.getBoundingClientRect();

  if (flow.writingMode === 'horizontal-tb') {
    const center = r.left + r.width / 2;

    return flow.dir === 'rtl' ? t.right - center : center - t.left;
  }

  const center = r.top + r.height / 2;

  return flow.dir === 'rtl' ? t.bottom - center : center - t.top;
}

function inlineLength(track: HTMLElement, flow: FlowFixture): number {
  const t = track.getBoundingClientRect();

  return flow.writingMode === 'horizontal-tb' ? t.width : t.height;
}

describe('meterRegion', () => {
  test('treats low to high as optimum when optimum lies between them', () => {
    const bounds = { min: 0, max: 100, low: 20, high: 80, optimum: 50 };

    expect(meterRegion({ ...bounds, value: 10 })).toBe('suboptimal');
    expect(meterRegion({ ...bounds, value: 20 })).toBe('optimum');
    expect(meterRegion({ ...bounds, value: 80 })).toBe('optimum');
    expect(meterRegion({ ...bounds, value: 90 })).toBe('suboptimal');
  });

  test('ranks the high band poor when optimum lies below low', () => {
    const bounds = { min: 0, max: 100, low: 50, high: 80, optimum: 0 };

    expect(meterRegion({ ...bounds, value: 50 })).toBe('optimum');
    expect(meterRegion({ ...bounds, value: 60 })).toBe('suboptimal');
    expect(meterRegion({ ...bounds, value: 80 })).toBe('suboptimal');
    expect(meterRegion({ ...bounds, value: 81 })).toBe('poor');
  });

  test('ranks the low band poor when optimum lies above high', () => {
    const bounds = { min: 0, max: 100, low: 20, high: 50, optimum: 100 };

    expect(meterRegion({ ...bounds, value: 50 })).toBe('optimum');
    expect(meterRegion({ ...bounds, value: 30 })).toBe('suboptimal');
    expect(meterRegion({ ...bounds, value: 20 })).toBe('suboptimal');
    expect(meterRegion({ ...bounds, value: 10 })).toBe('poor');
  });

  test('clamps boundaries the way the native element does', () => {
    // high below low clamps up to low; value past max clamps to max.
    expect(meterRegion({ value: 500, min: 0, max: 100, low: 60, high: 10, optimum: 0 })).toBe(
      'poor',
    );

    // Missing boundaries default to min, max, and the midpoint.
    expect(meterRegion({ value: 0.3 })).toBe('optimum');
  });

  test('agrees with the native element on every region', () => {
    const meter = document.createElement('meter');

    Object.assign(meter, { min: 0, max: 100, low: 30, high: 70, optimum: 90 });

    for (const value of [0, 29, 30, 50, 70, 71, 100]) {
      meter.value = value;

      const region = meterRegion({
        value: meter.value,
        min: meter.min,
        max: meter.max,
        low: meter.low,
        high: meter.high,
        optimum: meter.optimum,
      });

      expect(region, `value ${value}`).toBe(
        value >= 70 ? 'optimum' : value >= 30 ? 'suboptimal' : 'poor',
      );
    }
  });
});

test('rc-meter keeps the consumer native meter in light DOM with its attributes', async () => {
  const screen = render(html`
    <rc-meter data-testid="host">
      <meter id="quota" value="40" max="100" aria-label="Quota"></meter>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;

  const meter = host.querySelector(':scope > meter') as HTMLMeterElement;

  expect(meter.isConnected).toBe(true);
  expect(meter.id).toBe('quota');
  expect(meter.getAttribute('value')).toBe('40');
  expect(part(host, 'fill')?.style.inlineSize).toBe('40%');
});

test('rc-meter native for/id label association survives upgrade', async () => {
  const screen = render(html`
    <label for="disk">Disk</label>
    <rc-meter data-testid="host">
      <meter id="disk" value="0.6"></meter>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;

  const label = screen.container.querySelector('label') as HTMLLabelElement;

  expect(label.control).toBe(host.querySelector('meter'));
});

test('rc-meter reads its range and boundaries from the native meter', async () => {
  const screen = render(html`
    <rc-meter data-testid="host">
      <meter value="5" min="0" max="10" low="3" high="7" optimum="9" aria-label="Score"></meter>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;

  expect([host.min, host.max, host.low, host.high, host.optimum]).toEqual([0, 10, 3, 7, 9]);
  expect(host.region).toBe('suboptimal');
});

test('rc-meter colors the fill by region and follows live native changes', async () => {
  const screen = render(html`
    <rc-meter
      data-testid="host"
      style="--rc-meter-fill-background: rgb(0, 128, 0); --rc-meter-suboptimal-fill-background: rgb(200, 150, 0); --rc-meter-poor-fill-background: rgb(200, 0, 0)"
    >
      <meter value="20" max="100" low="50" high="80" optimum="0" aria-label="Requests"></meter>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;
  const meter = host.querySelector('meter') as HTMLMeterElement;
  const fillColor = () => getComputedStyle(part(host, 'fill')!).backgroundColor;

  await host.updateComplete;
  expect(fillColor()).toBe('rgb(0, 128, 0)');

  meter.setAttribute('value', '60');
  await vi.waitFor(() => expect(fillColor()).toBe('rgb(200, 150, 0)'));

  meter.setAttribute('value', '90');
  await vi.waitFor(() => expect(fillColor()).toBe('rgb(200, 0, 0)'));
  expect(part(host, 'fill')?.style.inlineSize).toBe('90%');

  meter.setAttribute('high', '95');
  await vi.waitFor(() => expect(fillColor()).toBe('rgb(200, 150, 0)'));
});

test('rc-meter tints the track from the region fill unless a theme sets it', async () => {
  const screen = render(html`
    <rc-meter data-testid="host" style="--rc-meter-poor-fill-background: rgb(200, 0, 0)">
      <meter value="90" max="100" low="50" high="80" optimum="0" aria-label="Requests"></meter>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;

  const track = part(host, 'track')!;

  expect(getComputedStyle(track).backgroundColor).toBe('rgb(200, 0, 0)');
  expect(getComputedStyle(track).opacity).toBe('0.25');
  // The fill is not inside the dimmed track.
  expect(getComputedStyle(part(host, 'fill')!).opacity).toBe('1');

  host.style.setProperty('--rc-meter-track-background', 'rgb(1, 2, 3)');
  expect(getComputedStyle(track).backgroundColor).toBe('rgb(1, 2, 3)');
});

test('rc-meter exposes the region as a custom state where supported', async () => {
  const screen = render(html`
    <rc-meter data-testid="host">
      <meter value="90" max="100" low="50" high="80" optimum="0" aria-label="Requests"></meter>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;

  if (!CSS.supports('selector(:state(x))')) {
    return;
  }

  expect(host.matches(':state(poor)')).toBe(true);
  expect(host.matches(':state(optimum)')).toBe(false);

  host.value = 10;
  await host.updateComplete;

  expect(host.matches(':state(optimum)')).toBe(true);
  expect(host.matches(':state(poor)')).toBe(false);
});

test('rc-meter forwards value-text as aria-valuetext and display text', async () => {
  const screen = render(html`
    <rc-meter data-testid="host" display="inline-end" value-text="1,240 of 2,000">
      <meter value="1240" max="2000" aria-label="Requests today"></meter>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;

  const meter = host.querySelector('meter') as HTMLMeterElement;

  expect(meter.getAttribute('aria-valuetext')).toBe('1,240 of 2,000');
  expect(part(host, 'value-display')?.textContent?.trim()).toBe('1,240 of 2,000');

  host.valueText = '';
  await host.updateComplete;

  expect(meter.hasAttribute('aria-valuetext')).toBe(false);
  expect(part(host, 'value-display')?.textContent?.trim()).toBe('62%');
});

test('rc-meter preserves authored value text and restores it after an override', async () => {
  const { container } = render(html`
    <rc-meter>
      <meter value="0.5" aria-label="Fuel" aria-valuetext="20 liters remaining"></meter>
    </rc-meter>
  `);
  const host = container.querySelector('rc-meter') as RCMeter;
  const meter = host.querySelector('meter') as HTMLMeterElement;

  await host.updateComplete;
  expect(meter.getAttribute('aria-valuetext')).toBe('20 liters remaining');

  host.valueText = 'Half full';
  await host.updateComplete;
  expect(meter.getAttribute('aria-valuetext')).toBe('Half full');

  meter.setAttribute('aria-valuetext', '20 liters of 40');
  await vi.waitFor(() => expect(meter.getAttribute('aria-valuetext')).toBe('Half full'));

  host.valueText = '';
  await host.updateComplete;
  expect(meter.getAttribute('aria-valuetext')).toBe('20 liters of 40');

  host.valueText = 'Half full';
  await host.updateComplete;

  const replacement = document.createElement('meter');

  meter.replaceWith(replacement);
  await vi.waitFor(() => expect(replacement.getAttribute('aria-valuetext')).toBe('Half full'));
  expect(meter.getAttribute('aria-valuetext')).toBe('20 liters of 40');

  host.valueText = '';
  await host.updateComplete;
  expect(replacement.hasAttribute('aria-valuetext')).toBe(false);
});

test('rc-meter default display shows the percentage of the range, not of max', async () => {
  const screen = render(html`
    <rc-meter data-testid="host" display>
      <meter value="15" min="10" max="20" aria-label="Temperature"></meter>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;

  expect(host.getAttribute('display')).toBe('overlay');
  expect(part(host, 'value-display')?.textContent?.trim()).toBe('50%');
  expect(part(host, 'fill')?.style.inlineSize).toBe('50%');
});

test('rc-meter defaultValue sets the initial value without controlling', async () => {
  const screen = render(html`
    <rc-meter data-testid="host" default-value="30">
      <meter max="100" aria-label="Quota"></meter>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;

  const meter = host.querySelector('meter') as HTMLMeterElement;

  expect(meter.value).toBe(30);
  expect(host.value).toBe(30);

  host.defaultValue = 40;
  meter.value = 75;
  await vi.waitFor(() => expect(part(host, 'fill')?.style.inlineSize).toBe('75%'));
  expect(host.value).toBe(75);

  const parent = host.parentElement as Element;

  host.remove();
  parent.append(host);
  await host.updateComplete;
  expect(meter.value).toBe(75);

  const replacement = document.createElement('meter');

  replacement.value = 0.5;
  meter.replaceWith(replacement);
  await vi.waitFor(() => expect(part(host, 'fill')?.style.inlineSize).toBe('50%'));
  expect(host.value).toBe(0.5);
});

test('rc-meter controlled value overrides defaultValue and writes the native meter', async () => {
  const screen = render(html`
    <rc-meter data-testid="host" default-value="30" .value=${70}>
      <meter max="100" aria-label="Quota"></meter>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;

  expect((host.querySelector('meter') as HTMLMeterElement).value).toBe(70);

  host.defaultValue = 10;
  await host.updateComplete;

  expect(host.value).toBe(70);
});

test('rc-meter without a host value follows the native meter', async () => {
  const screen = render(html`
    <rc-meter data-testid="host">
      <meter value="0.25" aria-label="Quota"></meter>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;
  expect(host.value).toBe(0.25);

  (host.querySelector('meter') as HTMLMeterElement).value = 0.75;
  await vi.waitFor(() => expect(part(host, 'fill')?.style.inlineSize).toBe('75%'));
  expect(host.value).toBe(0.75);
});

test('rc-meter normalizes controlled values and follows the child again when released', async () => {
  const { container } = render(html`
    <rc-meter value="125" default-value="30" display="inline-end">
      <meter value="40" max="100" aria-label="Quota"></meter>
    </rc-meter>
  `);
  const host = container.querySelector('rc-meter') as RCMeter;
  const meter = host.querySelector('meter') as HTMLMeterElement;
  const onChange = vi.fn();

  host.addEventListener('change', onChange);
  await host.updateComplete;
  expect(host.value).toBe(100);
  expect(part(host, 'fill')?.style.inlineSize).toBe('100%');

  meter.value = 45;
  await vi.waitFor(() => expect(meter.value).toBe(100));

  meter.max = 200;
  await vi.waitFor(() => expect(part(host, 'fill')?.style.inlineSize).toBe('62.5%'));
  expect(host.value).toBe(125);

  host.value = NaN;
  host.setAttribute('default-value', 'Infinity');
  host.setAttribute('value', 'invalid');
  expect(host.defaultValue).toBe(30);
  expect(host.value).toBe(125);

  host.removeAttribute('value');
  expect(meter.value).toBe(125);

  meter.value = 60;
  await vi.waitFor(() => expect(part(host, 'fill')?.style.inlineSize).toBe('30%'));
  expect(host.value).toBe(60);

  host.value = 80;
  host.value = undefined;
  meter.value = 50;
  await vi.waitFor(() => expect(part(host, 'fill')?.style.inlineSize).toBe('25%'));
  expect(host.value).toBe(50);
  expect(onChange).not.toHaveBeenCalled();
});

test('rc-meter draws marks from a direct-child datalist', async () => {
  const screen = render(html`
    <rc-meter data-testid="host">
      <meter value="70" max="200" aria-label="Budget"></meter>
      <datalist>
        <option value="100" label="Half"></option>
        <option value="160">Eighty</option>
        <option value="40"></option>
        <option value="not a number"></option>
        <option value="100GB"></option>
        <option value="-1"></option>
        <option value="201"></option>
        <option value="1e2" label="Duplicate"></option>
        <option value="60" disabled></option>
      </datalist>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;

  expect(host.marks).toEqual([
    { value: 100, label: 'Half' },
    { value: 160, label: 'Eighty' },
    { value: 40, label: '20%' },
  ]);

  expect(parts(host, 'mark').map((el) => el.style.insetInlineStart)).toEqual(['50%', '80%', '20%']);

  await vi.waitFor(() => {
    expect(parts(host, 'mark-label').map((el) => el.innerText.trim())).toEqual([
      'Half',
      'Eighty',
      '20%',
    ]);
  });

  expect(part(host, 'mark-labels')?.getAttribute('aria-hidden')).toBe('true');

  const option = host.querySelector('option') as HTMLOptionElement;

  option.value = '50';
  await vi.waitFor(() => expect(parts(host, 'mark')[0]?.style.insetInlineStart).toBe('25%'));

  host.querySelector('datalist')?.remove();
  await vi.waitFor(() => expect(parts(host, 'mark')).toHaveLength(0));
  expect(part(host, 'mark-labels')).toBeNull();
});

test('rc-meter aligns endpoint labels inward and wraps crowded labels into a key', async () => {
  const { container } = render(html`
    <rc-meter style="inline-size: 640px; font-family: sans-serif; font-size: 16px">
      <meter value="63" max="100" aria-label="Quota"></meter>
      <datalist>
        <option value="0" label="Minimum"></option>
        <option value="50" label="Warning threshold"></option>
        <option value="75" label="Action threshold"></option>
        <option value="100" label="Maximum"></option>
      </datalist>
    </rc-meter>
  `);
  const host = container.querySelector('rc-meter') as RCMeter;

  await host.updateComplete;

  const track = part(host, 'track') as HTMLElement;
  const row = part(host, 'mark-labels') as HTMLElement;
  const labels = parts(host, 'mark-label');
  const first = labels[0].firstElementChild as HTMLElement;
  const last = labels[3].firstElementChild as HTMLElement;

  await vi.waitFor(() => {
    expect(labels.map((label) => label.innerText.trim())).toEqual([
      'Minimum',
      'Warning threshold',
      'Action threshold',
      'Maximum',
    ]);
  });

  expect(first.getBoundingClientRect().left).toBeCloseTo(track.getBoundingClientRect().left, 0);
  expect(last.getBoundingClientRect().right).toBeCloseTo(track.getBoundingClientRect().right, 0);

  host.style.inlineSize = '160px';
  await vi.waitFor(() => expect(labels[1].innerText.trim()).toBe('50% Warning threshold'));
  expect(row.scrollWidth).toBe(row.clientWidth);

  expect(parts(host, 'mark').map((mark) => mark.style.insetInlineStart)).toEqual([
    '0%',
    '50%',
    '75%',
    '100%',
  ]);

  host.style.inlineSize = '640px';
  await vi.waitFor(() => expect(labels[1].innerText.trim()).toBe('Warning threshold'));
});

test('rc-meter reserves block space for overlay text on a narrow track', async () => {
  const { container } = render(html`
    <rc-meter style="inline-size: 72px" display="overlay" value-text="1,240 of 2,000 requests">
      <meter value="1240" max="2000" aria-label="Quota"></meter>
    </rc-meter>
  `);
  const host = container.querySelector('rc-meter') as RCMeter;

  await host.updateComplete;

  const track = (part(host, 'track') as HTMLElement).getBoundingClientRect();
  const display = (part(host, 'value-display') as HTMLElement).getBoundingClientRect();

  expect(display.height).toBeGreaterThan(8);
  expect(display.height).toBeLessThan(track.height);
  expect(display.width).toBeLessThanOrEqual(track.width);
});

test('rc-meter default mark labels follow the element locale', async () => {
  const screen = render(html`
    <rc-meter data-testid="host" lang="ar">
      <meter value="1" max="4" aria-label="الحصة"></meter>
      <datalist><option value="1"></option></datalist>
    </rc-meter>
  `);
  const host = screen.getByTestId('host').element() as RCMeter;

  await host.updateComplete;

  const expected = new Intl.NumberFormat('ar', { style: 'percent' }).format(0.25);

  const labelText = () => part(host, 'mark-label')?.firstElementChild?.textContent?.trim();

  await vi.waitFor(() => expect(labelText()).toBe(expected));

  host.lang = 'en';
  await vi.waitFor(() => expect(labelText()).toBe('25%'));
});

describe('rc-meter marks and fill follow the flow', () => {
  for (const flow of FLOW_FIXTURES) {
    test(flowLabel(flow), async () => {
      const screen = render(
        inFlow(
          html`
            <rc-meter data-testid="host" style="inline-size: 200px">
              <meter value="50" max="100" aria-label="Budget"></meter>
              <datalist>
                <option value="0" label="Start"></option>
                <option value="25" label="25%"></option>
                <option value="100" label="End"></option>
              </datalist>
            </rc-meter>
          `,
          flow,
        ),
      );
      const host = screen.getByTestId('host').element() as RCMeter;

      await host.updateComplete;

      const track = part(host, 'track')!;
      const length = inlineLength(track, flow);
      const marks = parts(host, 'mark');
      const labels = parts(host, 'mark-label');

      expect(length).toBeGreaterThan(0);
      expect(inlineOffset(track, marks[1], flow)).toBeCloseTo(length * 0.25, 0);

      await vi.waitFor(() => {
        expect(inlineOffset(track, labels[1], flow)).toBeCloseTo(length * 0.25, 0);
      });

      const first = labels[0].firstElementChild as HTMLElement;
      const last = labels[2].firstElementChild as HTMLElement;

      expect(inlineOffset(track, first, flow)).toBeCloseTo(inlineLength(first, flow) / 2, 0);
      expect(inlineOffset(track, last, flow)).toBeCloseTo(length - inlineLength(last, flow) / 2, 0);

      // The fill starts at the inline-start edge and covers half the track.
      expect(inlineOffset(track, part(host, 'fill')!, flow)).toBeCloseTo(length * 0.25, 0);
    });
  }

  test('after a runtime dir flip', async () => {
    const screen = render(
      inFlow(
        html`
          <rc-meter data-testid="host" style="inline-size: 200px">
            <meter value="50" max="100" aria-label="Budget"></meter>
            <datalist><option value="25" label="25%"></option></datalist>
          </rc-meter>
        `,
        FLOW_FIXTURES[0],
      ),
    );
    const host = screen.getByTestId('host').element() as RCMeter;

    await host.updateComplete;

    const flowEl = screen.getByTestId('flow').element() as HTMLElement;
    const track = part(host, 'track')!;

    flowEl.dir = 'rtl';

    await vi.waitFor(() => {
      expect(inlineOffset(track, part(host, 'mark')!, FLOW_FIXTURES[1])).toBeCloseTo(50, 0);
    });
  });
});

test('rc-meter uses forced-colors-safe system colors', () => {
  const cssText = String(RCMeter.styles);
  const block = cssText.slice(cssText.indexOf('@media (forced-colors: active)'));

  expect(block).toContain('forced-color-adjust: none');
  expect(block).toContain('Highlight');
  expect(block).toContain('CanvasText');
});

for (const [region, value] of [
  ['optimum', 10],
  ['suboptimal', 60],
  ['poor', 90],
] as const) {
  test(`rc-meter has no automated accessibility violations in the ${region} region`, async () => {
    const screen = render(html`
      <label for="budget-${region}">Budget</label>
      <rc-meter data-testid="host" display="inline-end">
        <meter
          id="budget-${region}"
          value=${value}
          max="100"
          low="50"
          high="80"
          optimum="0"
        ></meter>
        <datalist>
          <option value="50"></option>
          <option value="80"></option>
        </datalist>
      </rc-meter>
    `);
    const host = screen.getByTestId('host').element() as RCMeter;

    await host.updateComplete;
    expect(host.region).toBe(region);

    await expectNoA11yViolations(screen.container);
  });
}

describe('level words', () => {
  async function setup(meter: string, host = 'display="inline-end" value-text="60 of 100"') {
    const screen = render(html`<div data-testid="root"></div>`);

    screen.getByTestId('root').element().innerHTML =
      `<p id="status">Close to the cap</p><rc-meter ${host}>` +
      `<meter aria-label="Quota" max="100" optimum="0" ${meter}></meter></rc-meter>`;

    const $host = screen.container.querySelector('rc-meter')!;

    await $host.updateComplete;

    return { $host, $meter: $host.querySelector('meter')! };
  }

  test('shows and announces the region, and follows the value', async () => {
    const { $host, $meter } = await setup('value="60" low="50" high="80"');

    expect(part($host, 'value-display')?.innerText.trim()).toBe('60 of 100, Fair');
    expect($meter).toHaveAccessibleDescription('Fair');
    expect($meter.getAttribute('aria-valuetext')).toBe('60 of 100');

    $meter.value = 90;
    await vi.waitFor(() => expect($meter).toHaveAccessibleDescription('Poor'));
    expect(part($host, 'level')?.textContent).toBe('Poor');

    $host.messages = { poor: 'Over limit', optimum: '' };
    await $host.updateComplete;
    expect($meter).toHaveAccessibleDescription('Over limit');
    expect(part($host, 'level')?.textContent).toBe('Over limit');

    $meter.value = 10;
    await vi.waitFor(() => expect($meter.hasAttribute('aria-description')).toBe(false));
    expect(part($host, 'level')).toBeNull();
    expect(part($host, 'value-display')?.innerText.trim()).toBe('60 of 100');
  });

  test('announces the region without a value display', async () => {
    const { $host, $meter } = await setup('value="60" low="50"', '');

    expect(part($host, 'level')).toBeNull();
    expect($meter).toHaveAccessibleDescription('Fair');
  });

  test('says nothing when the meter declares no levels', async () => {
    const { $host, $meter } = await setup('value="60"');

    expect(part($host, 'level')).toBeNull();
    expect($meter.hasAttribute('aria-description')).toBe(false);

    $meter.setAttribute('high', '50');
    await vi.waitFor(() => expect($meter).toHaveAccessibleDescription('Fair'));
  });

  test('leaves the description to the author', async () => {
    const { $host, $meter } = await setup('value="60" low="50" high="80" aria-description="Mine"');

    expect($meter.getAttribute('aria-description')).toBe('Mine');
    expect(part($host, 'level')?.textContent).toBe('Fair');

    $meter.removeAttribute('aria-description');
    await vi.waitFor(() => expect($meter).toHaveAccessibleDescription('Fair'));

    $meter.setAttribute('aria-describedby', 'status');
    await vi.waitFor(() => expect($meter.hasAttribute('aria-description')).toBe(false));
    expect($meter).toHaveAccessibleDescription('Close to the cap');
  });

  test('takes its description back from a replaced meter', async () => {
    const { $host, $meter } = await setup('value="60" low="50" high="80"');
    const $next = $meter.cloneNode() as HTMLMeterElement;

    $next.removeAttribute('aria-description');
    $next.value = 90;
    $meter.replaceWith($next);

    await vi.waitFor(() => expect($next).toHaveAccessibleDescription('Poor'));
    expect($meter.hasAttribute('aria-description')).toBe(false);
    expect($host.region).toBe('poor');
  });
});
