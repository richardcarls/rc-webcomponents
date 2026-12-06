import { test, expect, vi } from 'vitest';
import { render } from 'vitest-browser-lit';
import { html } from 'lit';

import { expectNoA11yViolations } from '../../../test-helpers/a11y.js';
import { FLOW_FIXTURES, flowLabel, inFlow } from '../../../test-helpers/flow.js';
import './define.js';
import type { RCSlider } from './rc-slider.js';

test('rc-slider renders progress fill', async () => {
  const screen = render(html`
    <rc-slider data-testid="host" display="float">
      <input type="range" min="0" max="100" value="25" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  expect(host.shadowRoot?.querySelector('[part="progress"]')).toBeTruthy();
});

test('rc-slider renders float value display using value-text', async () => {
  const screen = render(html`
    <rc-slider data-testid="host" display="float" value-text="25 of 100">
      <input type="range" min="0" max="100" value="25" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  await expect.element(screen.getByText('25 of 100')).toBeInTheDocument();
});

test('rc-slider keeps the native input in the DOM after upgrade', async () => {
  const screen = render(html`
    <rc-slider data-testid="host">
      <input type="range" name="fuel" min="0" max="100" value="40" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector<HTMLInputElement>('input[type="range"]');

  expect(input).toBeTruthy();
  expect(input?.isConnected).toBe(true);
  expect(input?.getAttribute('name')).toBe('fuel');
});

test('rc-slider leaves the consumer native input in light DOM', async () => {
  const screen = render(html`
    <rc-slider data-testid="host">
      <input
        type="range"
        class="consumer-input"
        part="consumer-part"
        value="40"
        aria-label="Fuel"
      />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector<HTMLInputElement>('input[type="range"]');

  expect(input?.className).toBe('consumer-input');
  expect(input?.getAttribute('part')).toBe('consumer-part');
});

test('rc-slider renders track-background slot before progress', async () => {
  const screen = render(html`
    <rc-slider data-testid="host">
      <span slot="track-background" data-testid="background"></span>
      <input type="range" min="0" max="100" value="40" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const track = host.shadowRoot?.querySelector('[part="track"]');
  const slot = track?.querySelector('slot[name="track-background"]');
  const progress = track?.querySelector('[part="progress"]');

  expect(slot).toBeTruthy();
  expect(progress).toBeTruthy();
  expect(slot?.compareDocumentPosition(progress!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

  expect((slot as HTMLSlotElement).assignedElements()[0]).toBe(
    host.querySelector('[data-testid="background"]'),
  );
});

test('rc-slider reflects styling state on the host for ::part(root) selectors', async () => {
  const screen = render(html`
    <rc-slider data-testid="host" readonly disabled value-text="25 of 100">
      <input type="range" min="0" max="100" value="25" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  expect(host.matches('[readonly][disabled][value-text]')).toBe(true);
});

test('rc-slider fires input and change events', async () => {
  const inputSpy = vi.fn();
  const changeSpy = vi.fn();
  const screen = render(html`
    <rc-slider data-testid="host" @rc-slider-input=${inputSpy} @rc-slider-change=${changeSpy}>
      <input type="range" value="5" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector('input') as HTMLInputElement;

  input.value = '7';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));

  expect(inputSpy).toHaveBeenCalledOnce();
  expect(changeSpy).toHaveBeenCalledOnce();
});

test('rc-slider input event updates rendered progress and value display', async () => {
  const screen = render(html`
    <rc-slider data-testid="host" display="inline-end">
      <input type="range" min="0" max="100" value="5" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector('input') as HTMLInputElement;

  input.value = '45';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await host.updateComplete;

  const progress = host.shadowRoot?.querySelector<HTMLElement>('[part="progress"]');

  expect(progress?.getAttribute('style')).toContain('inline-size:45');
  await expect.element(screen.getByText('45')).toBeInTheDocument();
});

test('rc-slider readonly suppresses value updates', async () => {
  const screen = render(html`
    <rc-slider data-testid="host" readonly>
      <input type="range" value="5" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector('input') as HTMLInputElement;

  input.value = '9';
  input.dispatchEvent(new Event('input', { bubbles: true }));

  expect(host.value).toBe(5);
  expect(input.value).toBe('5');
});

test('rc-slider exposes aria-valuetext and aria-orientation via updated()', async () => {
  const screen = render(html`
    <rc-slider data-testid="host" value-text="Low" orientation="vertical">
      <input type="range" value="25" aria-label="Volume" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector('input') as HTMLInputElement;

  expect(input.getAttribute('aria-valuetext')).toBe('Low');
  expect(input.getAttribute('aria-orientation')).toBe('vertical');
});

test('rc-slider native for/id label association survives component upgrade', async () => {
  const screen = render(html`
    <div data-testid="wrapper">
      <label for="test-slider-input">Volume</label>
      <rc-slider data-testid="host">
        <input id="test-slider-input" type="range" value="50" />
      </rc-slider>
    </div>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector<HTMLInputElement>('input');

  expect(input?.isConnected).toBe(true);
  expect(input?.id).toBe('test-slider-input');

  // The label element resolves to the input via the document label registry.
  const wrapper = screen.getByTestId('wrapper').element();
  const labelEl = wrapper.querySelector<HTMLLabelElement>('label[for="test-slider-input"]');

  expect(labelEl?.control).toBe(input);
});

test('rc-slider Page Down adjusts value by 10 and fires rc-slider-input', async () => {
  const inputSpy = vi.fn();
  const screen = render(html`
    <rc-slider data-testid="host" @rc-slider-input=${inputSpy}>
      <input type="range" min="0" max="100" value="50" aria-label="Volume" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector('input') as HTMLInputElement;

  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));

  expect(host.value).toBe(40);
  expect(inputSpy).toHaveBeenCalledOnce();
});

test('rc-slider progress fill reflects initial value at first render', async () => {
  const screen = render(html`
    <rc-slider data-testid="host">
      <input type="range" min="0" max="100" value="25" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const progress = host.shadowRoot?.querySelector<HTMLElement>('[part="progress"]');

  expect(progress?.getAttribute('style')).toContain('inline-size:25');
});

test('rc-slider disabled syncs to native input', async () => {
  const screen = render(html`
    <rc-slider data-testid="host" .disabled=${true}>
      <input type="range" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector('input') as HTMLInputElement;

  expect(input.disabled).toBe(true);
});

test('rc-slider Page Up adjusts value by 10 and fires rc-slider-input', async () => {
  const inputSpy = vi.fn();
  const screen = render(html`
    <rc-slider data-testid="host" @rc-slider-input=${inputSpy}>
      <input type="range" min="0" max="100" value="50" aria-label="Volume" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector('input') as HTMLInputElement;

  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));

  expect(host.value).toBe(60);
  expect(inputSpy).toHaveBeenCalledOnce();
});

test('rc-slider display="inline-end" renders value display', async () => {
  const screen = render(html`
    <rc-slider data-testid="host" display="inline-end">
      <input type="range" min="0" max="100" value="75" aria-label="Volume" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const display = host.shadowRoot?.querySelector('[part="value-display"]');

  expect(display).toBeTruthy();
  await expect.element(screen.getByText('75')).toBeInTheDocument();
});

test('rc-slider has no automated accessibility violations', async () => {
  const screen = render(html`
    <rc-slider data-testid="host">
      <input type="range" value="5" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;
  await expectNoA11yViolations(host);
});

test('rc-slider defaultValue sets initial value without controlling', async () => {
  const screen = render(html`
    <rc-slider data-testid="host" default-value="30">
      <input type="range" min="0" max="100" value="5" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector('input') as HTMLInputElement;

  expect(host.value).toBe(30);
  expect(input.valueAsNumber).toBe(30);
});

test('rc-slider controlled value overrides defaultValue', async () => {
  const screen = render(html`
    <rc-slider data-testid="host" default-value="30">
      <input type="range" min="0" max="100" value="5" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  host.value = 60;
  await host.updateComplete;

  expect(host.value).toBe(60);
  expect((host.querySelector('input') as HTMLInputElement).valueAsNumber).toBe(60);
});

test('rc-slider user input in uncontrolled mode updates value and fires rc-slider-change', async () => {
  const changeSpy = vi.fn();
  const screen = render(html`
    <rc-slider data-testid="host" default-value="10" @rc-slider-change=${changeSpy}>
      <input type="range" min="0" max="100" value="5" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  const input = host.querySelector('input') as HTMLInputElement;

  input.value = '20';
  input.dispatchEvent(new Event('change', { bubbles: true }));

  expect(host.value).toBe(20);
  expect(changeSpy).toHaveBeenCalledOnce();
  expect(changeSpy.mock.calls[0][0].detail.value).toBe(20);
});

test('rc-slider without defaultValue falls back to 0', async () => {
  const screen = render(html`
    <rc-slider data-testid="host">
      <input type="range" min="0" max="100" value="0" aria-label="Fuel" />
    </rc-slider>
  `);
  const host = screen.getByTestId('host').element() as RCSlider;

  await host.updateComplete;

  expect(host.value).toBe(0);
});

test.each(['ltr', 'rtl'] as const)(
  'rc-slider fills from the same edge as the native input in %s',
  async (dir) => {
    const screen = render(html`
      <div dir=${dir} style="inline-size: 200px;">
        <rc-slider data-testid="host">
          <input type="range" min="0" max="100" value="25" aria-label="Fuel" />
        </rc-slider>
      </div>
    `);
    const host = screen.getByTestId('host').element() as RCSlider;

    await host.updateComplete;

    const progress = host.shadowRoot?.querySelector<HTMLElement>('[part="progress"]');
    const track = host.getBoundingClientRect();

    await vi.waitFor(() => {
      const fill = progress?.getBoundingClientRect();

      expect(fill?.width).toBeGreaterThan(0);

      // The native range input starts from the right edge in RTL.
      if (dir === 'rtl') {
        expect(fill?.right).toBeCloseTo(track.right, 0);
      } else {
        expect(fill?.left).toBeCloseTo(track.left, 0);
      }
    });
  },
);

test('applies explicit constraints and reports the native sanitized value', async () => {
  const screen = render(html`
    <form>
      <rc-slider display="inline-end" max="80">
        <input type="range" name="volume" max="90" step="5" value="25" aria-label="Volume" />
      </rc-slider>
    </form>
  `);
  const $form = screen.container.querySelector('form')!;
  const $slider = $form.querySelector('rc-slider')!;
  const $input = $slider.querySelector('input')!;

  await $slider.updateComplete;
  expect($input.max).toBe('80');

  $slider.value = 150;
  await $slider.updateComplete;
  expect($slider.value).toBe(80);
  expect(new FormData($form).get('volume')).toBe('80');

  expect($slider.shadowRoot?.querySelector('[part="value-display"]')?.textContent?.trim()).toBe(
    '80',
  );

  $slider.removeAttribute('max');
  expect($input.max).toBe('90');
  $slider.min = 10;
  $slider.step = 2;
  $slider.value = 13;
  await $slider.updateComplete;
  expect($input.min).toBe('10');
  expect($slider.value).toBe(14);
  expect(new FormData($form).get('volume')).toBe('14');
  $slider.step = undefined;
  expect($input.step).toBe('5');
});

test('follows an uncanceled reset after a host write without emitting change', async () => {
  const screen = render(html`
    <form id="range-owner"></form>
    <rc-slider display="inline-end">
      <input type="range" name="volume" form="range-owner" value="20" aria-label="Volume" />
    </rc-slider>
  `);
  const $form = screen.container.querySelector('form')!;
  const $slider = screen.container.querySelector('rc-slider')!;
  const change = vi.fn();

  $slider.addEventListener('rc-slider-change', change);
  await $slider.updateComplete;
  $slider.value = 60;
  await $slider.updateComplete;

  $form.addEventListener('reset', (event) => event.preventDefault(), { once: true });
  $form.reset();
  expect(new FormData($form).get('volume')).toBe('60');

  $form.reset();
  expect(new FormData($form).get('volume')).toBe('20');
  expect($slider.value).toBe(20);

  await vi.waitFor(() => {
    expect($slider.shadowRoot?.querySelector('[part="value-display"]')?.textContent?.trim()).toBe(
      '20',
    );

    expect(
      ($slider.shadowRoot?.querySelector('[part="progress"]') as HTMLElement).style.inlineSize,
    ).toBe('20%');
  });

  expect(change).not.toHaveBeenCalled();
});

test('updates the display after resetting a replacement external form', async () => {
  const screen = render(html`
    <form id="replaceable-range-owner"></form>
    <rc-slider display="inline-end">
      <input type="range" form="replaceable-range-owner" value="20" aria-label="Volume" />
    </rc-slider>
  `);
  const $form = screen.container.querySelector('form')!;
  const $slider = screen.container.querySelector('rc-slider')!;
  const $input = $slider.querySelector('input')!;
  const $replacement = document.createElement('form');

  await $slider.updateComplete;
  $slider.value = 70;
  await $slider.updateComplete;
  $replacement.id = $form.id;
  $form.replaceWith($replacement);

  expect($input.form).toBe($replacement);

  $replacement.reset();

  expect($slider.value).toBe(20);

  await vi.waitFor(() => {
    expect($slider.shadowRoot?.querySelector('[part="value-display"]')?.textContent?.trim()).toBe(
      '20',
    );
  });
});

test('Page Up and Page Down respect continuous and fractional steps', async () => {
  const screen = render(html`
    <rc-slider><input type="range" step="any" value="20" aria-label="Volume" /></rc-slider>
  `);
  const $slider = screen.container.querySelector('rc-slider')!;
  const $input = $slider.querySelector('input')!;
  const changed = vi.fn();

  $slider.addEventListener('rc-slider-input', changed);
  await $slider.updateComplete;

  // A continuous range moves a tenth of the range, clamped by the browser.
  $input.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));
  expect($slider.value).toBe(30);
  $input.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
  expect($slider.value).toBe(20);

  $input.value = '95';
  $input.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));
  expect($slider.value).toBe(100);
  $input.value = '20';
  expect(changed).toHaveBeenCalledTimes(3);

  $input.step = '0.25';
  $input.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true }));
  expect($slider.value).toBe(22.5);
  $input.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
  expect($slider.value).toBe(20);
  expect(changed).toHaveBeenCalledTimes(5);
});

test('the value display shows digits without group separators', async () => {
  const screen = render(html`
    <rc-slider display="inline-end">
      <input type="range" min="1900" max="2100" value="2024" aria-label="Year" />
    </rc-slider>
  `);
  const $slider = screen.container.querySelector('rc-slider')!;

  await $slider.updateComplete;

  expect($slider.shadowRoot?.textContent).toContain('2024');
  expect($slider.shadowRoot?.textContent).not.toContain('2,024');
});

test('restores each native value text after a host override', async () => {
  const screen = render(html`
    <rc-slider><input type="range" aria-label="Temperature" aria-valuetext="Warm" /></rc-slider>
  `);
  const $slider = screen.container.querySelector('rc-slider')!;
  const $first = $slider.querySelector('input')!;

  await $slider.updateComplete;
  expect($first.getAttribute('aria-valuetext')).toBe('Warm');

  $slider.setAttribute('value-text', 'Host value');
  await $slider.updateComplete;
  expect($first.getAttribute('aria-valuetext')).toBe('Host value');

  $first.setAttribute('aria-valuetext', 'Warm');
  await vi.waitFor(() => expect($first.getAttribute('aria-valuetext')).toBe('Host value'));

  const $next = document.createElement('input');

  $next.type = 'range';
  $next.setAttribute('aria-valuetext', 'Cold');
  $first.replaceWith($next);
  await vi.waitFor(() => expect($next.getAttribute('aria-valuetext')).toBe('Host value'));
  expect($first.getAttribute('aria-valuetext')).toBe('Warm');

  $slider.removeAttribute('value-text');
  await $slider.updateComplete;
  expect($next.getAttribute('aria-valuetext')).toBe('Cold');
});

test.each(FLOW_FIXTURES.map((flow) => [flowLabel(flow), flow] as const))(
  'reports the rendered input axis in %s',
  async (_label, flow) => {
    const screen = render(
      inFlow(
        html`
          <rc-slider display="float" lang="de">
            <input type="range" step="any" value="2.5" aria-label="Volume" />
          </rc-slider>
        `,
        flow,
      ),
    );
    const $ancestor = screen.container.querySelector<HTMLElement>('[data-testid="flow"]')!;
    const $slider = $ancestor.querySelector('rc-slider')!;
    const $input = $slider.querySelector('input')!;
    const inlineIsHorizontal = flow.writingMode === 'horizontal-tb';

    await vi.waitFor(() => {
      expect($input.getAttribute('aria-orientation')).toBe(
        inlineIsHorizontal ? 'horizontal' : 'vertical',
      );

      expect($slider.shadowRoot?.querySelector('[part="value-display"]')?.textContent?.trim()).toBe(
        '2,5',
      );
    });

    $ancestor.dir = flow.dir === 'ltr' ? 'rtl' : 'ltr';
    $slider.lang = 'en';

    const rtl = $ancestor.dir === 'rtl';

    await vi.waitFor(() => {
      expect(
        $slider.shadowRoot?.querySelector('[part="root"]')?.hasAttribute('data-reversed'),
      ).toBe(rtl);

      expect($slider.shadowRoot?.querySelector('[part="value-display"]')?.textContent?.trim()).toBe(
        '2.5',
      );
    });

    $slider.orientation = 'vertical';
    await $slider.updateComplete;

    expect($input.getAttribute('aria-orientation')).toBe(
      inlineIsHorizontal ? 'vertical' : 'horizontal',
    );

    expect(getComputedStyle($input).writingMode).toBe(
      inlineIsHorizontal ? 'vertical-lr' : 'horizontal-tb',
    );
  },
);

test('restores the current value when a native constraint morph clamps it', async () => {
  const screen = render(html`
    <rc-slider max="80">
      <input type="range" max="30" value="20" aria-label="Volume" />
    </rc-slider>
  `);
  const $slider = screen.container.querySelector('rc-slider')!;
  const $input = $slider.querySelector('input')!;

  await $slider.updateComplete;
  $slider.value = 60;
  await $slider.updateComplete;
  $input.max = '30';
  expect($input.valueAsNumber).toBe(30);

  await vi.waitFor(() => {
    expect($input.max).toBe('80');
    expect($slider.value).toBe(60);
  });
});
