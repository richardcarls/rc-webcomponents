import { LitElement, css, html, nothing } from 'lit';
import type { ComplexAttributeConverter } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';

import {
  FlowController,
  FormResetController,
  HydrationController,
  LocaleController,
  MorphRecoveryController,
  NativeChildController,
  numberFormat,
  renderedOrientation,
  syncDefaultAttribute,
  valueToPercent,
  warnMissingDirectChild,
  rcToken,
} from '@rcarls/rc-common';

declare global {
  interface HTMLElementTagNameMap {
    'rc-slider': RCSlider;
  }

  interface HTMLElementEventMap {
    'rc-slider-input': CustomEvent<RCSliderValueEvent>;
    'rc-slider-change': CustomEvent<RCSliderValueEvent>;
  }
}

export interface RCSliderValueEvent {
  /** Current numeric slider value. */
  value: number;
}

type RangeConstraint = 'min' | 'max' | 'step';

type DisplayValue = 'float' | 'inline-start' | 'inline-end' | null;

/**
 * Normalises the `display` attribute.
 * A bare boolean attribute (`display` with no value) maps to `'float'` so
 * the reflected attribute is always an explicit string, never an empty string.
 */
const displayConverter: ComplexAttributeConverter<DisplayValue> = {
  fromAttribute(v: string | null): DisplayValue {
    if (v === null) {
      return null;
    }

    if (v === '' || v === 'float') {
      return 'float';
    }

    if (v === 'inline-start') {
      return 'inline-start';
    }

    if (v === 'inline-end') {
      return 'inline-end';
    }

    return null;
  },
  toAttribute(v: DisplayValue): string | null {
    return v;
  },
};

/**
 * Returns the numeric value of a range input's `min`, `max`, or `step`
 * attribute string, falling back to `defaultVal` when the attribute is absent
 * (empty string) or not a valid number.
 */
function parseAttr(s: string, defaultVal: number): number {
  if (s === '') {
    return defaultVal;
  }

  const n = parseFloat(s);

  return isNaN(n) ? defaultVal : n;
}

/**
 * Single-thumb slider backed by a native <input type="range"> with custom track and value
 * display hooks, following the WAI-ARIA Slider pattern.
 *
 * Label association:
 * - Explicit `for`/`id`: `<label for="vol">Volume</label><rc-slider><input id="vol" …></rc-slider>`
 * - Direct `aria-label` on the input: `<input aria-label="Volume" …>`
 *
 * These patterns all work without JavaScript. The component does not render a
 * label element itself — the consumer is responsible for accessible naming.
 *
 * Form participation is handled natively by the consumer-provided input's `name`
 * attribute; no `ElementInternals` setup is required.
 *
 * @see {@link https://richardcarls.github.io/rc-webcomponents/components/rc-slider rc-slider docs}
 * @see {@link https://www.w3.org/WAI/ARIA/apg/patterns/slider/ WAI-ARIA Slider pattern}
 *
 * @slot track-background - Optional decorative content rendered inside the track before the progress fill.
 * @slot value-display - Optional replacement for the rendered value text.
 *
 * @fires rc-slider-input  - Fires continuously while the value changes. Detail: `{ value }`.
 * @fires rc-slider-change - Fires when the committed value changes (on release). Detail: `{ value }`.
 *
 * @attr min - Overrides the native range minimum. Omit to use the input's own minimum.
 * @attr max - Overrides the native range maximum. Omit to use the input's own maximum.
 * @attr step - Overrides the native range step. Omit to use the input's own step.
 * @attr value - Current slider value. Host writes are silent.
 * @attr default-value - Initial uncontrolled slider value. Has no effect after the first user
 *   interaction or `value` write.
 * @attr disabled - Disables the underlying input.
 * @attr readonly - Prevents edits while preserving normal display. Not a native range attribute.
 * @attr display - Controls the live value display: absent (none), `float`, `inline-start`, or
 *   `inline-end`.
 * @attr value-text - Screen-reader value text, forwarded as `aria-valuetext` on the native input.
 * @attr orientation - `horizontal` follows the inline axis. `vertical` follows the block axis.
 *   The input reports the physical orientation.
 *
 * @cssprop {<length-percentage>} [--rc-thumb-radius=9px] - Half the thumb width; used to position the float value display.
 * @cssprop [--rc-slider-gap=var(--rc-control-gap)] - Gap between track and inline value display.
 * @cssprop [--rc-slider-control-size=var(--rc-control-block-size)] - Track hit-area block size.
 * @cssprop [--rc-slider-vertical-size=12.5rem] - Track length when `orientation="vertical"`.
 * @cssprop [--rc-slider-track-size=0.1875rem] - Visual track thickness.
 * @cssprop [--rc-slider-track-background=CanvasText] - Unfilled track color.
 * @cssprop [--rc-slider-track-opacity=0.25] - Unfilled track opacity.
 * @cssprop [--rc-slider-track-radius=var(--rc-control-radius)] - Track border radius.
 * @cssprop [--rc-slider-progress-background=var(--rc-accent)] - Filled track color.
 * @cssprop [--rc-slider-value-color=var(--rc-text-disabled)] - Value display text color.
 * @cssprop [--rc-slider-float-value-block-offset=-1.4em] - Block-axis offset for horizontal float value display.
 * @cssprop [--rc-slider-float-value-inline-offset=calc(100% + 0.5rem)] - Inline-axis offset for vertical float value display.
 *
 * @csspart root - Root layout wrapper.
 * @csspart control - Track/input positioning wrapper.
 * @csspart track - Visual slider track.
 * @csspart progress - Filled progress segment.
 * @csspart value-display - Rendered value text.
 */
export class RCSlider extends LitElement {
  protected readonly _hydration = new HydrationController(this);

  static override styles = css`
    :host {
      /* Keep internal z-index layers from stacking against the page. */
      isolation: isolate;
      display: block;
    }

    .rc-slider-root {
      display: grid;
      gap: var(--rc-slider-gap, ${rcToken('--rc-control-gap')});
      align-items: center;
      font-family: ${rcToken('--rc-font-family', 'inherit')};
      font-size: ${rcToken('--rc-font-size', 'inherit')};
      line-height: ${rcToken('--rc-line-height')};
    }

    .rc-slider-root[data-display='inline-start'] {
      grid-template-columns: auto minmax(0, 1fr);
    }

    .rc-slider-root[data-display='inline-end'] {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .rc-slider-control {
      position: relative;
      display: block;
      min-width: 0;
      min-height: var(--rc-slider-control-size, ${rcToken('--rc-control-block-size')});
    }

    .rc-slider-track,
    .rc-slider-progress {
      position: absolute;
      pointer-events: none;
    }

    .rc-slider-track {
      inset-inline: 0;
      inset-block: calc(50% - var(--rc-slider-track-size, 0.1875rem) / 2);
      block-size: var(--rc-slider-track-size, 0.1875rem);
      background: var(--rc-slider-track-background, CanvasText);
      opacity: var(--rc-slider-track-opacity, 0.25);
      border-radius: var(--rc-slider-track-radius, ${rcToken('--rc-control-radius')});
      overflow: hidden;
      z-index: 0;
    }

    ::slotted([slot='track-background']) {
      position: absolute;
      inset: 0;
      pointer-events: none;
    }

    .rc-slider-progress {
      inset-block: 0;
      background: var(--rc-slider-progress-background, ${rcToken('--rc-accent')});
      border-radius: inherit;
      z-index: 1;
    }

    ::slotted(input[type='range']) {
      position: absolute;
      inset: 0;
      inline-size: 100%;
      block-size: 100%;
      margin: 0;
      background: transparent;
      z-index: 2;
    }

    .rc-slider-value {
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      color: var(--rc-slider-value-color, ${rcToken('--rc-text-disabled')});
    }

    .rc-slider-root[data-display='float'] .rc-slider-value {
      position: absolute;
      inset-block-start: var(--rc-slider-float-value-block-offset, -1.4em);
      transform: translateX(-50%);
      pointer-events: none;
      z-index: 3;
    }

    .rc-slider-root[data-axis='x'][data-reversed][data-display='float'] .rc-slider-value {
      transform: translateX(50%);
    }

    .rc-slider-root[data-axis='y'][data-display='float'] .rc-slider-value {
      transform: translateY(-50%);
    }

    .rc-slider-root[data-axis='y'][data-reversed][data-display='float'] .rc-slider-value {
      transform: translateY(50%);
    }

    :host([orientation='vertical']) {
      display: inline-block;
    }

    :host([orientation='vertical']) .rc-slider-control {
      inline-size: var(--rc-slider-control-size, ${rcToken('--rc-control-block-size')});
      block-size: var(--rc-slider-vertical-size, 12.5rem);
    }

    :host([orientation='vertical']) .rc-slider-track {
      inset-block: 0;
      inset-inline: calc(50% - var(--rc-slider-track-size, 0.1875rem) / 2);
      inline-size: var(--rc-slider-track-size, 0.1875rem);
      block-size: auto;
    }

    :host([orientation='vertical']) .rc-slider-progress {
      inset-inline: 0;
      inset-block: auto;
    }

    :host([orientation='vertical']) ::slotted(input[type='range']) {
      writing-mode: vertical-lr;
      direction: rtl;
    }

    :host([orientation='vertical']) .rc-slider-root[data-axis='x'] ::slotted(input[type='range']) {
      writing-mode: horizontal-tb;
      direction: ltr;
    }

    :host([orientation='vertical'])
      .rc-slider-root[data-axis='x'][data-reversed]
      ::slotted(input[type='range']) {
      direction: rtl;
    }

    :host([orientation='vertical']) .rc-slider-root[data-display='float'] .rc-slider-value {
      inset-block-start: auto;
      inset-inline-start: var(--rc-slider-float-value-inline-offset, calc(100% + 0.5rem));
    }
  `;

  private readonly _constraints: Partial<Record<RangeConstraint, number>> = {};
  private readonly _nativeAttributes = new Map<
    string,
    { original: string | null; written: string }
  >();

  private readonly _flow = new FlowController(this);
  private readonly _locale = new LocaleController(this);
  private _writtenOrientation: string | null = null;
  private _inputObserver: MutationObserver | undefined;

  /** Minimum slider value. Assign `undefined` to restore the native setting. */
  @property({ type: Number })
  get min(): number {
    return this._constraints.min ?? parseAttr(this._$nativeInput?.min ?? '', 0);
  }

  set min(value: number | null | undefined) {
    this._setConstraint('min', value);
  }

  /** Maximum slider value. Assign `undefined` to restore the native setting. */
  @property({ type: Number })
  get max(): number {
    return this._constraints.max ?? parseAttr(this._$nativeInput?.max ?? '', 100);
  }

  set max(value: number | null | undefined) {
    this._setConstraint('max', value);
  }

  /** Slider step. The getter returns 1 when the native range permits any step. Assign `undefined` to restore the native setting. */
  @property({ type: Number })
  get step(): number {
    return this._constraints.step ?? parseAttr(this._$nativeInput?.step ?? '', 1);
  }

  set step(value: number | null | undefined) {
    this._setConstraint('step', value);
  }

  private _value: number | undefined;
  private _lastNativeValue = 0;
  private _defaultValue: number | undefined;
  private _valueInitialized = false;

  /**
   * Current slider value. While a native input is connected it is the source of truth,
   * so this reads its sanitized value; otherwise it falls back to the last written value.
   */
  @property({ type: Number })
  get value(): number {
    return this._$nativeInput ? this._nativeInputValue : (this._value ?? this._defaultValue ?? 0);
  }

  set value(v: number) {
    const old = this.value;

    this._valueInitialized = true;
    this._applyValueToInput(v);
    this._value = this._$nativeInput ? this._nativeInputValue : v;
    this.requestUpdate('value', old);
  }

  /** Initial uncontrolled slider value. Has no effect after the first user interaction or `value` write. */
  @property({ type: Number, attribute: 'default-value' })
  get defaultValue(): number | undefined {
    return this._defaultValue;
  }

  set defaultValue(v: number | undefined) {
    const old = this._defaultValue;

    this._defaultValue = v;

    if (!this._valueInitialized && this._value === undefined && v !== undefined) {
      this._applyValueToInput(v);
      this.requestUpdate('value', undefined);
    }

    this.requestUpdate('defaultValue', old);
  }

  /** Disable the underlying input. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /** Prevents edits while preserving normal display. Not a native range attribute. */
  @property({ type: Boolean, reflect: true })
  readonly = false;

  /**
   * Controls the live value display.
   *
   * - Absent (default) — no value shown.
   * - `display` or `display="float"` — floats above the thumb.
   * - `display="inline-start"` — rendered before the track, inline in the grid.
   * - `display="inline-end"` — rendered after the track, inline in the grid.
   */
  @property({ reflect: true, converter: displayConverter })
  display: DisplayValue = null;

  /** Screen-reader value text. When set, forwarded as `aria-valuetext` on the native input. */
  @property({ attribute: 'value-text' })
  valueText = '';

  /** Orientation; reflected as an attribute and forwarded to `aria-orientation`. */
  @property({ reflect: true, useDefault: true })
  orientation: 'horizontal' | 'vertical' = 'horizontal';

  private _$nativeInput: HTMLInputElement | null = null;

  private readonly _nativeInputController = new NativeChildController<HTMLInputElement>(this, {
    selector: ':scope > input[type="range"]',
    observe: true,
    onChange: ($input, $previous) => this._setupInput($input, $previous),
    onMissing: () => {
      if (import.meta.env.DEV) {
        warnMissingDirectChild(this, {
          selector: ':scope > input[type="range"]',
          message: '[rc-slider] Requires a child <input type="range"> element.',
        });
      }
    },
  });

  private readonly _formReset = new FormResetController(this, {
    control: () => this._$nativeInput,
    onReset: ($input) => this._commitInputValue($input),
  });

  protected readonly _morphRecovery = new MorphRecoveryController(this, {
    attributes: ['min', 'max', 'step', 'aria-valuetext', 'aria-readonly'],
    resync: () => {
      const $input = this._$nativeInput;

      if ($input) {
        if (this._syncConstraints($input) && this._value !== undefined) {
          // A transient native constraint from a morph can clamp the live value.
          this._applyValueToInput(this._value);
          this._value = this._nativeInputValue;
        }

        this._syncAriaAttributes($input);
      }
    },
  });

  override disconnectedCallback(): void {
    this._unwireInput();
    this._$nativeInput = null;
    super.disconnectedCallback();
  }

  override updated(): void {
    const $input = this._$nativeInput;

    if (!$input) {
      return;
    }

    $input.disabled = this.disabled;
    this._syncAriaAttributes($input);
  }

  override render() {
    // The server cannot see the native input, so hydrate without it first.
    const $input = this._hydration.serverView ? null : this._$nativeInput;

    if (!$input) {
      return nothing;
    }

    const vertical = this.orientation === 'vertical';
    const flow = this._flow.flow;
    const axis = vertical ? flow.block : flow.inline;
    const reversed = vertical ? !flow.blockReversed : flow.inlineReversed;
    const valueDisplay = html`
      <span
        part="value-display"
        class="rc-slider-value"
        style=${ifDefined(this.display === 'float' ? this._floatStyle() : undefined)}
        aria-hidden="true"
      >
        <slot name="value-display">${this._displayText}</slot>
      </span>
    `;

    return html`
      <div
        part="root"
        class="rc-slider-root"
        data-display=${this.display ?? nothing}
        data-axis=${axis}
        ?data-reversed=${reversed}
      >
        ${this.display === 'inline-start' ? valueDisplay : nothing}

        <span part="control" class="rc-slider-control">
          <span part="track" class="rc-slider-track" aria-hidden="true">
            <slot name="track-background"></slot>
            <span part="progress" class="rc-slider-progress" style=${this._progressStyle()}></span>
          </span>

          <slot @slotchange=${this._onDefaultSlotChange}></slot>
          ${this.display === 'float' ? valueDisplay : nothing}
        </span>

        ${this.display === 'inline-end' ? valueDisplay : nothing}
      </div>
    `;
  }

  private get _displayText(): string {
    return (
      this.valueText ||
      numberFormat(this._locale.locale, {
        maximumSignificantDigits: 21,
        useGrouping: false,
      }).format(this.value)
    );
  }

  private get _nativeInputValue(): number {
    const value = this._$nativeInput?.valueAsNumber;

    return value === undefined || isNaN(value) ? 0 : value;
  }

  private _setupInput($input: HTMLInputElement | null, $previous?: HTMLInputElement | null): void {
    if ($previous && $previous !== $input) {
      this._unwireInput($previous);
    }

    if (!$input) {
      this._$nativeInput = null;

      return;
    }

    // Mirror disabled state from the native input if not explicitly set on the host.
    // Pre-upgrade markup may carry <input disabled> before the component upgrades.
    if (!this.hasAttribute('disabled') && $input.disabled) {
      this.disabled = true;
    }

    this._$nativeInput = $input;

    this._syncConstraints($input);
    this._applyInitialValueToInput($input);
    this._lastNativeValue = this._nativeInputValue;
    this._wireInput($input);
    this.requestUpdate();
  }

  private _onDefaultSlotChange = (): void => {
    this._nativeInputController.sync();
    this.requestUpdate();
  };

  private _syncConstraints($input: HTMLInputElement): boolean {
    let restored = false;

    for (const name of ['min', 'max', 'step'] as const) {
      const constraint = this._constraints[name]?.toString();

      if (constraint !== undefined && $input.getAttribute(name) !== constraint) {
        restored = true;
      }

      this._syncNativeAttribute($input, name, constraint);
    }

    return restored;
  }

  private _setConstraint(name: RangeConstraint, value: number | null | undefined): void {
    const old = this[name];
    const $input = this._$nativeInput;
    const previousValue = this.value;

    this._constraints[name] = value != null && Number.isFinite(value) ? value : undefined;

    if ($input) {
      // Leave the native value in place so the browser applies its new bounds and step.
      this._syncNativeAttribute($input, name, this._constraints[name]?.toString());
      this._lastNativeValue = this._nativeInputValue;

      if (this._value !== undefined) {
        this._value = this._nativeInputValue;
      }

      this.requestUpdate('value', previousValue);
    }

    this.requestUpdate(name, old);
  }

  /** Temporarily overrides a native attribute and remembers the author's latest value. */
  private _syncNativeAttribute($input: HTMLInputElement, name: string, value?: string): void {
    const current = $input.getAttribute(name);
    const owned = this._nativeAttributes.get(name);

    if (value === undefined) {
      if (owned && current === owned.written) {
        if (owned.original === null) {
          $input.removeAttribute(name);
        } else {
          $input.setAttribute(name, owned.original);
        }
      }

      this._nativeAttributes.delete(name);

      return;
    }

    this._nativeAttributes.set(name, {
      original: owned && current === owned.written ? owned.original : current,
      written: value,
    });

    if (current !== value) {
      $input.setAttribute(name, value);
    }
  }

  private _applyInitialValueToInput($input: HTMLInputElement): void {
    if (this._value !== undefined) {
      this._applyValueToInput(this._value);
      this._value = this._nativeInputValue;

      return;
    }

    if (this._defaultValue !== undefined) {
      this._applyValueToInput(this._defaultValue);

      return;
    }

    const value = $input.valueAsNumber;

    if (!isNaN(value)) {
      this._defaultValue = value;
    }
  }

  private _applyValueToInput(value: number): void {
    if (!this._$nativeInput) {
      return;
    }

    this._$nativeInput.value = String(value);
    this._lastNativeValue = this._nativeInputValue;
  }

  private _wireInput($input: HTMLInputElement): void {
    $input.addEventListener('input', this._onInput);
    $input.addEventListener('change', this._onChange);
    $input.addEventListener('keydown', this._onKeydown);
    this._formReset.setForm($input.form);

    this._inputObserver ??= new MutationObserver(() => {
      this._formReset.setForm($input.form);
      this._lastNativeValue = this._nativeInputValue;
      this.requestUpdate();
    });

    this._inputObserver.observe($input, { attributeFilter: ['form', 'min', 'max', 'step'] });
  }

  private _unwireInput($input = this._$nativeInput): void {
    this._formReset.setForm(null);
    this._inputObserver?.disconnect();
    this._inputObserver = undefined;

    if (!$input) {
      return;
    }

    $input.removeEventListener('input', this._onInput);
    $input.removeEventListener('change', this._onChange);
    $input.removeEventListener('keydown', this._onKeydown);

    for (const name of this._nativeAttributes.keys()) {
      this._syncNativeAttribute($input, name);
    }

    if (
      this._writtenOrientation &&
      $input.getAttribute('aria-orientation') === this._writtenOrientation
    ) {
      $input.removeAttribute('aria-orientation');
    }

    this._writtenOrientation = null;
  }

  private _syncAriaAttributes($input: HTMLInputElement): void {
    this._syncNativeAttribute($input, 'aria-valuetext', this.valueText || undefined);
    this._syncNativeAttribute($input, 'aria-readonly', this.readonly ? 'true' : undefined);

    this._writtenOrientation = syncDefaultAttribute(
      $input,
      'aria-orientation',
      renderedOrientation(this.orientation, this._flow.flow),
      this._writtenOrientation,
    );
  }

  private readonly _onInput = (e: Event): void => {
    this._handleRangeEvent(e, 'rc-slider-input');
  };

  private readonly _onChange = (e: Event): void => {
    this._handleRangeEvent(e, 'rc-slider-change');
  };

  private _handleRangeEvent(e: Event, type: 'rc-slider-input' | 'rc-slider-change'): void {
    const $input = e.currentTarget as HTMLInputElement;

    if (this.readonly) {
      $input.value = String(this._lastNativeValue);

      return;
    }

    this._commitInputValue($input);

    const init: CustomEventInit<RCSliderValueEvent> = {
      bubbles: true,
      composed: true,
      detail: { value: this.value },
    };

    if (type === 'rc-slider-input') {
      this.dispatchEvent(new CustomEvent<RCSliderValueEvent>('rc-slider-input', init));
    } else {
      this.dispatchEvent(new CustomEvent<RCSliderValueEvent>('rc-slider-change', init));
    }
  }

  private readonly _onKeydown = (e: KeyboardEvent): void => {
    if (this.disabled || this.readonly) {
      return;
    }

    if (e.key !== 'PageUp' && e.key !== 'PageDown') {
      return;
    }

    e.preventDefault();

    const $input = e.currentTarget as HTMLInputElement;
    const direction = e.key === 'PageUp' ? 1 : -1;

    if ($input.step.toLowerCase() === 'any') {
      // A continuous range has no step to multiply, so move a tenth of the range,
      // which is larger than the arrow keys' native change. The browser clamps it.
      const min = parseAttr($input.min, 0);
      const max = parseAttr($input.max, 100);

      $input.value = String(this._nativeInputValue + (direction * (max - min)) / 10);
    } else if (direction > 0) {
      $input.stepUp(10);
    } else {
      $input.stepDown(10);
    }

    this._commitInputValue($input);

    this.dispatchEvent(
      new CustomEvent<RCSliderValueEvent>('rc-slider-input', {
        bubbles: true,
        composed: true,
        detail: { value: this.value },
      }),
    );
  };

  private _commitInputValue($input: HTMLInputElement): void {
    const old = this._lastNativeValue;

    this._value = $input.valueAsNumber;
    this._lastNativeValue = this._value;
    this._valueInitialized = true;

    this.requestUpdate('value', old);
  }

  private _progressStyle(): string {
    const $input = this._$nativeInput;

    if (!$input) {
      return '';
    }

    const min = parseAttr($input.min, 0);
    const max = parseAttr($input.max, 100);
    const pct = valueToPercent($input.valueAsNumber, min, max) * 100;

    if (this.orientation === 'vertical') {
      return `inset-block-end:0%;block-size:${pct.toFixed(3)}%`;
    }

    // Logical, like the native input it overlays: it fills from the right in
    // RTL and from the top in vertical text.
    return `inset-inline-start:0%;inline-size:${pct.toFixed(3)}%`;
  }

  private _floatStyle(): string {
    const $input = this._$nativeInput;

    if (!$input) {
      return '';
    }

    const min = parseAttr($input.min, 0);
    const max = parseAttr($input.max, 100);
    const pct = valueToPercent($input.valueAsNumber, min, max);
    const k = (1 - pct * 2).toFixed(4);

    if (this.orientation === 'vertical') {
      return `inset-block-end:calc(${(pct * 100).toFixed(3)}% + ${k} * var(--rc-thumb-radius, 9px))`;
    }

    return `inset-inline-start:calc(${(pct * 100).toFixed(3)}% + ${k} * var(--rc-thumb-radius, 9px))`;
  }
}

export default RCSlider;
