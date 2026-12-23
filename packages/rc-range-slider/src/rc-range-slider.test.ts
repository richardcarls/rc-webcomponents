import { test, expect, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-lit';
import { html } from 'lit';

import { registerMessages } from '@rcarls/rc-common';
import { expectNoA11yViolations } from '../../../test-helpers/a11y.js';
import { FLOW_FIXTURES, flowLabel, inFlow, type FlowFixture } from '../../../test-helpers/flow.js';
import './define.js';
import type { RCRangeSlider } from './rc-range-slider.js';

function getInputs(host: RCRangeSlider): [HTMLInputElement, HTMLInputElement] {
  const inputs = Array.from(host.querySelectorAll<HTMLInputElement>('input[type="range"]'));

  if (inputs.length !== 2) {
    throw new Error(`Expected 2 range inputs, got ${inputs.length}`);
  }

  return [inputs[0], inputs[1]];
}

function getThumb(host: RCRangeSlider, name: 'low' | 'high'): HTMLElement {
  return host.shadowRoot!.querySelector<HTMLElement>(`[data-thumb="${name}"]`)!;
}

test('rc-range-slider keeps its native inputs as the accessible sliders', async () => {
  const screen = render(html`
    <form data-testid="form">
      <rc-range-slider data-testid="host" aria-label="Price range">
        <input type="range" name="price-min" min="10" max="500" value="50" aria-label="From" />
        <input type="range" name="price-max" min="10" max="500" value="400" aria-label="To" />
      </rc-range-slider>
    </form>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const inputs = getInputs(host);
  const data = new FormData(screen.getByTestId('form').element() as HTMLFormElement);

  expect(host.shadowRoot!.querySelector('[role="slider"], [tabindex]')).toBeNull();
  expect(inputs.map((input) => input.parentElement)).toEqual([host, host]);
  expect(inputs.map((input) => input.tabIndex)).toEqual([0, 0]);
  expect(inputs.map((input) => input.getAttribute('aria-hidden'))).toEqual([null, null]);
  expect(inputs.map((input) => input.max)).toEqual(['500', '500']);
  expect([data.get('price-min'), data.get('price-max')]).toEqual(['50', '400']);

  await expect.element(screen.getByRole('slider', { name: 'From' })).toHaveValue('50');
  await expect.element(screen.getByRole('slider', { name: 'To' })).toHaveValue('400');
});

test('rc-range-slider places each native input over its visual thumb', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  getInputs(host).forEach((input, index) => {
    const inputRect = input.getBoundingClientRect();
    const thumbRect = getThumb(host, index === 0 ? 'low' : 'high').getBoundingClientRect();
    const x = thumbRect.x + thumbRect.width / 2;
    const y = thumbRect.y + thumbRect.height / 2;

    expect(inputRect.x + inputRect.width / 2).toBeCloseTo(x, 0);
    expect(inputRect.y + inputRect.height / 2).toBeCloseTo(y, 0);
    expect(document.elementFromPoint(x, y)).toBe(input);
    // Firefox for Android hides fully transparent elements from TalkBack.
    expect(Number(getComputedStyle(input).opacity)).toBeGreaterThan(0);
  });
});

test('rc-range-slider stops a native edit at the other thumb', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [low, high] = getInputs(host);

  low.value = '95';
  low.dispatchEvent(new Event('input', { bubbles: true }));
  expect(host.value).toEqual([80, 80]);
  expect(low.valueAsNumber).toBe(80);

  low.value = '30';
  low.dispatchEvent(new Event('input', { bubbles: true }));
  high.value = '10';
  high.dispatchEvent(new Event('input', { bubbles: true }));
  expect(host.value).toEqual([30, 30]);
});

test('rc-range-slider shows keyboard focus on the visual thumb', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;
  await userEvent.tab();
  await host.updateComplete;

  expect(document.activeElement).toBe(getInputs(host)[0]);
  expect(getComputedStyle(getThumb(host, 'low')).outlineStyle).not.toBe('none');
  expect(getComputedStyle(getThumb(host, 'high')).outlineStyle).toBe('none');

  getInputs(host)[0].blur();
  await host.updateComplete;
  expect(getComputedStyle(getThumb(host, 'low')).outlineStyle).toBe('none');
});

test('rc-range-slider thumb parts match hover and focus on the input inside', async () => {
  const screen = render(html`
    <style>
      rc-range-slider::part(thumb):hover {
        letter-spacing: 3px;
      }
      rc-range-slider::part(thumb):focus-within {
        word-spacing: 5px;
      }
    </style>
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;
  await userEvent.hover(getInputs(host)[0]);
  getInputs(host)[1].focus();

  const low = getComputedStyle(getThumb(host, 'low'));
  const high = getComputedStyle(getThumb(host, 'high'));

  expect([low.letterSpacing, high.letterSpacing]).toEqual(['3px', 'normal']);
  expect([low.wordSpacing, high.wordSpacing]).toEqual(['0px', '5px']);
});

test('rc-range-slider moves once per drag step with a real pointer', async () => {
  const inputSpy = vi.fn();
  const changeSpy = vi.fn();
  const screen = render(html`
    <rc-range-slider
      data-testid="host"
      style="inline-size: 300px"
      @rc-range-slider-input=${inputSpy}
      @rc-range-slider-change=${changeSpy}
    >
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;
  await userEvent.click(getInputs(host)[1]);
  await host.updateComplete;

  expect(Math.abs(host.value[1] - 80)).toBeLessThanOrEqual(2);
  expect(host.value[0]).toBe(20);
  expect(inputSpy).toHaveBeenCalledOnce();
  expect(changeSpy).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(getInputs(host)[1]);
});

test('rc-range-slider restores the inputs on disconnect and enhances them on reconnect', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host" low-value-text="$20">
      <input type="range" min="0" max="100" value="20" />
      <input type="range" min="0" max="100" value="80" aria-label="To" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const parent = host.parentElement!;
  const [low, high] = getInputs(host);

  host.remove();
  expect(low.getAttributeNames().sort()).toEqual(['max', 'min', 'type', 'value']);
  expect(high.getAttribute('aria-label')).toBe('To');

  parent.append(host);
  await host.updateComplete;
  expect(low.getAttribute('aria-label')).toBe('Minimum');
  expect(low.getAttribute('aria-valuetext')).toBe('$20');
  low.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  expect(host.value).toEqual([21, 80]);
});

test('rc-range-slider enhances a replaced high input', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [, high] = getInputs(host);
  const next = high.cloneNode() as HTMLInputElement;

  next.removeAttribute('slot');
  high.replaceWith(next);

  await vi.waitFor(() => expect(next.slot).toBe('high'));
  expect(high.hasAttribute('slot')).toBe(false);
  next.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  expect(host.value).toEqual([20, 79]);
});

test('rc-range-slider low thumb ArrowRight increments low value', async () => {
  const inputSpy = vi.fn();
  const screen = render(html`
    <rc-range-slider data-testid="host" @rc-range-slider-input=${inputSpy}>
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [lowThumb] = getInputs(host);

  lowThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  await host.updateComplete;

  expect(host.value[0]).toBe(21);
  expect(lowThumb.valueAsNumber).toBe(21);
  expect(inputSpy).toHaveBeenCalledOnce();
});

test('rc-range-slider high thumb ArrowLeft decrements high value', async () => {
  const inputSpy = vi.fn();
  const screen = render(html`
    <rc-range-slider data-testid="host" @rc-range-slider-input=${inputSpy}>
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [, highThumb] = getInputs(host);

  highThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  await host.updateComplete;

  expect(host.value[0]).toBe(20);
  expect(host.value[1]).toBe(79);
  expect(inputSpy).toHaveBeenCalledOnce();
});

test('rc-range-slider keyboard clamps low and high thumbs at each other', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" value="79" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [lowThumb, highThumb] = getInputs(host);

  lowThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  await host.updateComplete;
  lowThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  await host.updateComplete;

  expect(host.value[0]).toBe(80);

  highThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  await host.updateComplete;

  expect(host.value[1]).toBe(80);
});

test('rc-range-slider Page and Home/End keys follow the APG bounds', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" step="5" value="30" aria-label="Minimum" />
      <input type="range" min="0" max="100" step="5" value="70" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [lowThumb, highThumb] = getInputs(host);

  lowThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
  expect(host.value[0]).toBe(0);

  highThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));
  expect(host.value[1]).toBe(100);

  lowThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
  expect(host.value[0]).toBe(100);

  highThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
  expect(host.value[1]).toBe(100);
});

test('rc-range-slider pointer drag updates nearest thumb without swapping tab order', async () => {
  const inputSpy = vi.fn();
  const changeSpy = vi.fn();
  const screen = render(html`
    <rc-range-slider
      data-testid="host"
      @rc-range-slider-input=${inputSpy}
      @rc-range-slider-change=${changeSpy}
    >
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const group = host.shadowRoot?.querySelector<HTMLElement>('.rc-range-slider-group');
  const [lowThumb, highThumb] = getInputs(host);

  if (!group) {
    throw new Error('Expected slider group');
  }

  group.getBoundingClientRect = () => new DOMRect(0, 0, 100, 20);

  group.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      button: 0,
      clientX: 25,
      clientY: 10,
      pointerId: 1,
    }),
  );

  group.dispatchEvent(
    new PointerEvent('pointermove', {
      bubbles: true,
      clientX: 40,
      clientY: 10,
      pointerId: 1,
    }),
  );

  group.dispatchEvent(
    new PointerEvent('pointerup', {
      bubbles: true,
      clientX: 40,
      clientY: 10,
      pointerId: 1,
    }),
  );

  await host.updateComplete;

  expect(host.value).toEqual([40, 80]);
  expect(getInputs(host)[0].valueAsNumber).toBe(40);
  expect(lowThumb.compareDocumentPosition(highThumb)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(inputSpy).toHaveBeenCalled();
  expect(changeSpy).toHaveBeenCalledOnce();
});

test('rc-range-slider fires input and change events from native input edits', async () => {
  const inputSpy = vi.fn();
  const changeSpy = vi.fn();
  const screen = render(html`
    <rc-range-slider
      data-testid="host"
      @rc-range-slider-input=${inputSpy}
      @rc-range-slider-change=${changeSpy}
    >
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [lowInput] = getInputs(host);

  lowInput.value = '25';
  lowInput.dispatchEvent(new Event('input', { bubbles: true }));
  lowInput.dispatchEvent(new Event('change', { bubbles: true }));

  expect(host.value[0]).toBe(25);
  expect(inputSpy).toHaveBeenCalledOnce();
  expect(changeSpy).toHaveBeenCalledOnce();
});

test('rc-range-slider exposes aria-valuetext on each native input', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host" low-value-text="$20" high-value-text="$80">
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [lowThumb, highThumb] = getInputs(host);

  expect(lowThumb.getAttribute('aria-valuetext')).toBe('$20');
  expect(highThumb.getAttribute('aria-valuetext')).toBe('$80');
});

test('rc-range-slider range fill style reflects current values', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" value="25" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="75" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const rangeEl = host.shadowRoot?.querySelector<HTMLElement>('[part~="range"]');

  expect(rangeEl?.getAttribute('style')).toContain('inset-inline-start:calc(25.000%');
  expect(rangeEl?.getAttribute('style')).toContain('inline-size:max(0px');
  expect(rangeEl?.getAttribute('style')).toContain('calc(75.000%');
});

test('rc-range-slider vertical range fill spans between thumb centers', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host" orientation="vertical">
      <input type="range" min="0" max="100" value="25" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="75" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const rangeEl = host.shadowRoot?.querySelector<HTMLElement>('[part~="range"]');

  expect(rangeEl?.getAttribute('style')).toContain('inset-block-start:calc(25.000%');
  expect(rangeEl?.getAttribute('style')).toContain('block-size:max(0px');
  expect(rangeEl?.getAttribute('style')).toContain('calc(75.000%');

  const trackEl = host.shadowRoot?.querySelector<HTMLElement>('[part~="track"]');
  const rangeRect = rangeEl!.getBoundingClientRect();
  const trackRect = trackEl!.getBoundingClientRect();

  expect(rangeRect.top).toBeGreaterThan(trackRect.top);
  expect(rangeRect.bottom).toBeLessThan(trackRect.bottom);
});

test('rc-range-slider selected range and thumbs use the accent token with Highlight fallback', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host" style="--rc-accent: rgb(1, 2, 3);">
      <input type="range" min="0" max="100" value="25" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="75" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const rangeEl = host.shadowRoot?.querySelector<HTMLElement>('[part~="range"]');
  const thumbEl = host.shadowRoot?.querySelector<HTMLElement>('[part~="thumb"]');

  expect(getComputedStyle(rangeEl!).backgroundColor).toBe('rgb(1, 2, 3)');

  expect(getComputedStyle(rangeEl!).backgroundColor).not.toBe(
    getComputedStyle(host.shadowRoot!.querySelector<HTMLElement>('[part~="track"]')!)
      .backgroundColor,
  );

  expect(getComputedStyle(thumbEl!).borderTopColor).toBe(
    getComputedStyle(rangeEl!).backgroundColor,
  );
});

test('rc-range-slider renders track-background slot before range', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <span slot="track-background" data-testid="background"></span>
      <input type="range" min="0" max="100" value="25" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="75" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const track = host.shadowRoot?.querySelector('[part="track"]');
  const slot = track?.querySelector('slot[name="track-background"]') as HTMLSlotElement | null;
  const range = track?.querySelector('[part="range"]');

  expect(slot).toBeTruthy();
  expect(range).toBeTruthy();
  expect(slot?.compareDocumentPosition(range!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  expect(slot?.assignedElements()[0]).toBe(host.querySelector('[data-testid="background"]'));
});

test('rc-range-slider consumer-provided aria-label is not overwritten by low-label/high-label', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host" low-label="Minimum budget" high-label="Maximum budget">
      <input type="range" min="0" max="1000" value="100" aria-label="From" />
      <input type="range" min="0" max="1000" value="900" aria-label="To" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [lowThumb, highThumb] = getInputs(host);

  expect(lowThumb.getAttribute('aria-label')).toBe('From');
  expect(highThumb.getAttribute('aria-label')).toBe('To');
});

test('rc-range-slider disabled syncs to both native inputs', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host" .disabled=${true}>
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [lowInput, highInput] = getInputs(host);

  expect(lowInput.disabled).toBe(true);
  expect(highInput.disabled).toBe(true);
});

test('rc-range-slider readonly suppresses value updates on low thumb', async () => {
  const inputSpy = vi.fn();
  const screen = render(html`
    <rc-range-slider data-testid="host" readonly @rc-range-slider-input=${inputSpy}>
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [lowThumb] = getInputs(host);

  lowThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

  expect(host.value[0]).toBe(20);
  expect(inputSpy).not.toHaveBeenCalled();
});

test('rc-range-slider applies default low-label and high-label when no label source is present', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" value="20" />
      <input type="range" min="0" max="100" value="80" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [lowThumb, highThumb] = getInputs(host);

  expect(lowThumb.getAttribute('aria-label')).toBe('Minimum');
  expect(highThumb.getAttribute('aria-label')).toBe('Maximum');
});

test('rc-range-slider display="float" renders value displays for both thumbs', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host" display="float">
      <input type="range" min="0" max="100" value="25" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="75" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const displays = host.shadowRoot?.querySelectorAll('[part~="value-display"]');

  expect(displays?.length).toBe(2);
  await expect.element(screen.getByText('25')).toBeInTheDocument();
  await expect.element(screen.getByText('75')).toBeInTheDocument();
});

test('rc-range-slider has no automated accessibility violations', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host" aria-label="Price range">
      <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
    </rc-range-slider>
  `);

  await expectNoA11yViolations(screen.getByTestId('host').element());
});

test('rc-range-slider defaultValue sets initial [low, high] without controlling', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" value="0" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="100" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  host.defaultValue = [15, 75];
  await host.updateComplete;

  expect(host.value).toEqual([15, 75]);

  const [lowInput, highInput] = getInputs(host);

  expect(lowInput.valueAsNumber).toBe(15);
  expect(highInput.valueAsNumber).toBe(75);
});

test('rc-range-slider controlled value overrides defaultValue', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" value="0" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="100" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  host.defaultValue = [15, 75];
  host.value = [25, 85];
  await host.updateComplete;

  expect(host.value).toEqual([25, 85]);
});

test('rc-range-slider setting defaultValue does not fire rc-range-slider-input', async () => {
  const inputSpy = vi.fn();
  const screen = render(html`
    <rc-range-slider data-testid="host" @rc-range-slider-input=${inputSpy}>
      <input type="range" min="0" max="100" value="0" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="100" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  host.defaultValue = [10, 90];
  await host.updateComplete;

  expect(inputSpy).not.toHaveBeenCalled();
});

test('rc-range-slider without defaultValue falls back to [0, 100]', async () => {
  const screen = render(html`
    <rc-range-slider data-testid="host">
      <input type="range" min="0" max="100" value="0" aria-label="Minimum" />
      <input type="range" min="0" max="100" value="100" aria-label="Maximum" />
    </rc-range-slider>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  expect(host.value).toEqual([0, 100]);
});

test('rc-range-slider raises the low thumb with ArrowLeft in RTL', async () => {
  const screen = render(html`
    <div dir="rtl">
      <rc-range-slider data-testid="host">
        <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
        <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
      </rc-range-slider>
    </div>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const [lowThumb] = getInputs(host);

  lowThumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
  await host.updateComplete;

  expect(host.value[0]).toBe(21);
});

test('rc-range-slider measures pointer positions from the right edge in RTL', async () => {
  const screen = render(html`
    <div dir="rtl">
      <rc-range-slider data-testid="host">
        <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
        <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
      </rc-range-slider>
    </div>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const group = host.shadowRoot?.querySelector<HTMLElement>('.rc-range-slider-group');

  if (!group) {
    throw new Error('Expected slider group');
  }

  group.getBoundingClientRect = () => new DOMRect(0, 0, 100, 20);

  const pointer = (type: string, clientX: number) =>
    group.dispatchEvent(
      new PointerEvent(type, { bubbles: true, button: 0, clientX, clientY: 10, pointerId: 1 }),
    );

  // 75px from the left is 25 from the right: nearest the low thumb at 20.
  pointer('pointerdown', 75);
  pointer('pointermove', 60);
  pointer('pointerup', 60);
  await host.updateComplete;

  expect(host.value).toEqual([40, 80]);
});

test('rc-range-slider vertical layout measures pointer positions from the block start', async () => {
  const screen = render(html`
    <div style="writing-mode: vertical-rl;">
      <rc-range-slider data-testid="host" orientation="vertical">
        <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
        <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
      </rc-range-slider>
    </div>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const group = host.shadowRoot?.querySelector<HTMLElement>('.rc-range-slider-group');

  if (!group) {
    throw new Error('Expected slider group');
  }

  group.getBoundingClientRect = () => new DOMRect(0, 0, 100, 20);

  const pointer = (type: string, clientX: number) =>
    group.dispatchEvent(
      new PointerEvent(type, { bubbles: true, button: 0, clientX, clientY: 10, pointerId: 1 }),
    );

  // vertical-rl's block start is the right edge: 75px from the left is 25%
  // along the block axis, nearest the low thumb at 20.
  pointer('pointerdown', 75);
  pointer('pointermove', 60);
  pointer('pointerup', 60);
  await host.updateComplete;

  expect(host.value).toEqual([40, 80]);
});

test('rc-range-slider draws the fill from the right in RTL', async () => {
  const screen = render(html`
    <div dir="rtl" style="inline-size: 300px;">
      <rc-range-slider data-testid="host">
        <input type="range" min="0" max="100" value="0" aria-label="Minimum" />
        <input type="range" min="0" max="100" value="25" aria-label="Maximum" />
      </rc-range-slider>
    </div>
  `);
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;

  const group = host.shadowRoot?.querySelector<HTMLElement>('.rc-range-slider-group');
  const range = host.shadowRoot?.querySelector<HTMLElement>('[part="range"]');

  await vi.waitFor(() => {
    const track = group?.getBoundingClientRect();
    const fill = range?.getBoundingClientRect();

    expect(fill?.width).toBeGreaterThan(0);
    // A 0..25 range sits in the rightmost quarter, the inline start.
    expect(fill!.left).toBeGreaterThan(track!.left + track!.width / 2);
  });
});

/**
 * Value change per arrow key, matching a native range input in Chromium:
 * the keys along the rendered track move the thumb the way it moves on
 * screen, and the cross-axis keys raise with Up or Right. Written out rather
 * than derived, so the expectation cannot share a bug with the helpers.
 */
const KEY_DELTAS: Record<string, Record<string, number>> = {
  'horizontal-tb ltr': { ArrowUp: 1, ArrowDown: -1, ArrowLeft: -1, ArrowRight: 1 },
  'horizontal-tb rtl': { ArrowUp: 1, ArrowDown: -1, ArrowLeft: 1, ArrowRight: -1 },
  'vertical-rl ltr': { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 },
  'vertical-rl rtl': { ArrowUp: 1, ArrowDown: -1, ArrowLeft: -1, ArrowRight: 1 },
  'vertical-lr ltr': { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 },
};

const VERTICAL_KEY_DELTAS: Record<string, Record<string, number>> = {
  'horizontal-tb ltr': { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 },
  'horizontal-tb rtl': { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 },
  'vertical-rl ltr': { ArrowUp: 1, ArrowDown: -1, ArrowLeft: 1, ArrowRight: -1 },
  'vertical-rl rtl': { ArrowUp: 1, ArrowDown: -1, ArrowLeft: 1, ArrowRight: -1 },
  'vertical-lr ltr': { ArrowUp: 1, ArrowDown: -1, ArrowLeft: -1, ArrowRight: 1 },
};

async function renderRangeInFlow(
  flow: FlowFixture,
  orientation: 'horizontal' | 'vertical' = 'horizontal',
) {
  const screen = render(
    inFlow(
      html`
        <rc-range-slider data-testid="host" orientation=${orientation} style="inline-size: 200px;">
          <input type="range" min="0" max="100" value="20" aria-label="Minimum" />
          <input type="range" min="0" max="100" value="80" aria-label="Maximum" />
        </rc-range-slider>
      `,
      flow,
    ),
  );
  const host = screen.getByTestId('host').element() as RCRangeSlider;

  await host.updateComplete;
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  await host.updateComplete;

  return host;
}

async function deltaFor(host: RCRangeSlider, thumb: 0 | 1, key: string): Promise<number> {
  host.value = [20, 80];
  await host.updateComplete;

  const before = host.value[thumb];

  getInputs(host)[thumb].dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  await host.updateComplete;

  return host.value[thumb] - before;
}

test.each(
  FLOW_FIXTURES.flatMap((flow) =>
    ([0, 1] as const).map((thumb) => [flowLabel(flow), thumb, flow] as const),
  ),
)(
  'rc-range-slider moves with the arrow keys as rendered in %s (thumb %i)',
  async (label, thumb, flow) => {
    const host = await renderRangeInFlow(flow);

    for (const [key, delta] of Object.entries(KEY_DELTAS[label])) {
      expect(await deltaFor(host, thumb, key), key).toBe(delta);
    }
  },
);

test.each(
  FLOW_FIXTURES.flatMap((flow) =>
    ([0, 1] as const).map((thumb) => [flowLabel(flow), thumb, flow] as const),
  ),
)(
  'rc-range-slider vertical layout moves with the block-axis keys in %s (thumb %i)',
  async (label, thumb, flow) => {
    const host = await renderRangeInFlow(flow, 'vertical');
    const rendered = flow.writingMode === 'horizontal-tb' ? 'vertical' : 'horizontal';
    const track = host.shadowRoot?.querySelector<HTMLElement>('[part~="track"]');
    const trackRect = track?.getBoundingClientRect();

    if (!trackRect) {
      throw new Error('Expected slider track');
    }

    expect(getInputs(host)[thumb].getAttribute('aria-orientation')).toBe(rendered);
    expect(trackRect.width).toBeGreaterThan(0);
    expect(trackRect.height).toBeGreaterThan(0);

    if (rendered === 'vertical') {
      expect(trackRect.height).toBeGreaterThan(trackRect.width);
    } else {
      expect(trackRect.width).toBeGreaterThan(trackRect.height);
    }

    for (const [key, delta] of Object.entries(VERTICAL_KEY_DELTAS[label])) {
      expect(await deltaFor(host, thumb, key), key).toBe(delta);
    }
  },
);

test('rc-range-slider follows a direction flip at runtime in vertical text', async () => {
  const host = await renderRangeInFlow({ dir: 'ltr', writingMode: 'vertical-rl' });
  const wrapper = host.parentElement as HTMLElement;

  expect(await deltaFor(host, 0, 'ArrowDown')).toBe(1);

  // Let layout settle so only the key-time lookup can pick up the flip.
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await new Promise((resolve) => requestAnimationFrame(resolve));
  wrapper.dir = 'rtl';

  expect(await deltaFor(host, 0, 'ArrowDown')).toBe(-1);
  expect(await deltaFor(host, 0, 'ArrowUp')).toBe(1);
});

test('names unnamed thumbs in its own locale; low-label wins', async () => {
  registerMessages('ar', { 'rc-range-slider': { low: 'الحد الأدنى', high: 'الحد الأقصى' } });

  const screen = render(html`
    <rc-range-slider lang="ar" dir="rtl" aria-label="السعر" low-label="أقل سعر">
      <input type="range" min="0" max="100" value="20" />
      <input type="range" min="0" max="100" value="80" />
    </rc-range-slider>
  `);
  const host = screen.container.querySelector('rc-range-slider') as RCRangeSlider;

  await host.updateComplete;

  const [low, high] = getInputs(host);

  await vi.waitFor(() => expect(high.getAttribute('aria-label')).toBe('الحد الأقصى'));
  expect(low.getAttribute('aria-label')).toBe('أقل سعر');
});
