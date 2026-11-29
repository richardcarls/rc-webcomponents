import { LitElement, css, html, nothing } from 'lit';
import type { ComplexAttributeConverter, PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';

import {
  HydrationController,
  LocaleController,
  MorphRecoveryController,
  NativeChildController,
  numberFormat,
  optionalInternals,
  rcToken,
  setCustomState,
  warnMissingDirectChild,
} from '@rcarls/rc-common';
import { meterRegion } from './meterRegion.js';
import type { RCMeterRegion } from './meterRegion.js';

export { meterRegion } from './meterRegion.js';
export type { RCMeterBounds, RCMeterRegion } from './meterRegion.js';

declare global {
  interface HTMLElementTagNameMap {
    'rc-meter': RCMeter;
  }
}

/** Where the value display renders, or `null` for none. */
export type RCMeterDisplay = 'inline-start' | 'inline-end' | 'overlay' | null;

/** A threshold mark read from an `<option>` in the meter's `<datalist>`. */
export interface RCMeterMark {
  /** The mark's position, in the meter's own units. */
  value: number;
  /** Visible label: the option's `label` or text, else the formatted percentage. */
  label: string;
}

const REGIONS: readonly RCMeterRegion[] = ['optimum', 'suboptimal', 'poor'];

/**
 * Normalises the `display` attribute. A bare `display` maps to `'overlay'`
 * so the reflected attribute is always an explicit string.
 */
const displayConverter: ComplexAttributeConverter<RCMeterDisplay> = {
  fromAttribute(v: string | null): RCMeterDisplay {
    if (v === null) {
      return null;
    }

    if (v === '' || v === 'overlay') {
      return 'overlay';
    }

    if (v === 'inline-start' || v === 'inline-end') {
      return v;
    }

    return null;
  },
  toAttribute(v: RCMeterDisplay): string | null {
    return v;
  },
};

/**
 * Enhances a native `<meter>` with a restyleable track and fill colored by
 * its gauge region, labeled threshold marks, and an optional formatted
 * value display.
 *
 * The native `<meter>` keeps its `meter` role and stays the accessible
 * element. It owns `min`, `max`, `low`, `high`, and `optimum`; the component
 * reads them and colors the fill by the region the value falls in: `optimum`,
 * `suboptimal`, or `poor` (the HTML "even less good" region). The region is
 * also exposed as a custom state, `:state(optimum)`, `:state(suboptimal)`, or
 * `:state(poor)`, where the browser supports custom states. The region
 * colors themselves are component tokens, so a theme colors every tier
 * without relying on `:state()`.
 *
 * Marks draw thresholds the native element can't, such as 50% and 80% of a
 * budget. Add a direct-child `<datalist>` of `<option value label>`, the same
 * convention `<input type="range" list>` uses; values are in the meter's own
 * units. A datalist renders nothing before upgrade. Marks are presentational
 * (`aria-hidden`): state what a threshold means in `value-text` or with
 * `aria-describedby` on the `<meter>`.
 *
 * Label association:
 * - Explicit `for`/`id`: `<label for="quota">Quota</label><rc-meter><meter id="quota" …></rc-meter>`
 * - Direct `aria-label` on the `<meter>`: `<meter aria-label="Quota" …>`
 *
 * The component does not render a label itself.
 *
 * @see {@link https://richardcarls.github.io/rc-webcomponents/components/rc-meter rc-meter docs}
 * @see {@link https://www.w3.org/WAI/ARIA/apg/patterns/meter/ WAI-ARIA APG Meter pattern}
 *
 * @slot - Place a `<meter>` element here, optionally followed by a `<datalist>` of marks.
 * @slot value-display - Optional replacement for the rendered value text.
 *
 * @attr value - Current meter value. Host writes are silent.
 * @attr default-value - Initial uncontrolled value. Has no effect after the first
 *   host write.
 * @attr display - Controls the value display: absent (none), `overlay` (centered on
 *   the bar), `inline-start`, or `inline-end`. Without `value-text` it shows the rounded
 *   percentage of the range, formatted for the element's own `lang`, else `<html lang>`.
 * @attr value-text - Screen-reader value text, forwarded as `aria-valuetext` on the
 *   native `<meter>`. Also used as the default display text when set.
 * @attr disabled - Visual-only dimming; native `<meter>` has no disabled state.
 *
 * @cssprop {<length>} [--rc-meter-control-size=0.5rem] - Track block size.
 * @cssprop {<length-percentage>} [--rc-meter-gap=var(--rc-control-gap)] - Gap between the
 *   track, the mark labels, and an inline value display.
 * @cssprop {<length-percentage>} [--rc-meter-track-radius=var(--rc-control-radius)] - Track
 *   and fill border radius.
 * @cssprop {<color>} [--rc-meter-fill-background=var(--rc-accent)] - Fill color in the
 *   optimum region.
 * @cssprop {<color>} [--rc-meter-suboptimal-fill-background=#b45309] - Fill color in the
 *   suboptimal region.
 * @cssprop {<color>} [--rc-meter-poor-fill-background=#b91c1c] - Fill color in the poor
 *   region.
 * @cssprop {<color>} [--rc-meter-track-background] - Unfilled track color. Defaults to
 *   the current region's fill color, dimmed by `--rc-meter-track-opacity`.
 * @cssprop {<number>} [--rc-meter-track-opacity=0.25] - Unfilled track opacity.
 * @cssprop {<color>} [--rc-meter-mark-color=CanvasText] - Mark tick color.
 * @cssprop {<length>} [--rc-meter-mark-size=2px] - Mark tick thickness.
 * @cssprop {<length>} [--rc-meter-mark-overhang=0.25rem] - How far a mark tick extends past
 *   each edge of the track.
 * @cssprop {<color>} [--rc-meter-mark-label-color] - Mark label text color. Defaults to
 *   the inherited text color.
 * @cssprop {<length-percentage>} [--rc-meter-mark-label-font-size=0.75em] - Mark label
 *   font size.
 * @cssprop {<color>} [--rc-meter-value-color] - Value display text color. Defaults to the
 *   inherited text color.
 *
 * @csspart root - Root layout wrapper.
 * @csspart control - Track positioning wrapper.
 * @csspart track - Unfilled track.
 * @csspart fill - Filled segment.
 * @csspart mark - A threshold mark tick.
 * @csspart mark-labels - Row holding the mark labels.
 * @csspart mark-label - A threshold mark label.
 * @csspart value-display - Rendered value text.
 */
export class RCMeter extends LitElement {
  static override styles = css`
    :host {
      display: block;
    }

    .rc-meter-root {
      --_rc-meter-fill: var(--rc-meter-fill-background, ${rcToken('--rc-accent')});

      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--rc-meter-gap, ${rcToken('--rc-control-gap')});
      align-items: center;
      font-family: ${rcToken('--rc-font-family', 'inherit')};
      font-size: ${rcToken('--rc-font-size', 'inherit')};
      line-height: ${rcToken('--rc-line-height')};
    }

    .rc-meter-root[data-region='suboptimal'] {
      --_rc-meter-fill: var(--rc-meter-suboptimal-fill-background, #b45309);
    }

    .rc-meter-root[data-region='poor'] {
      --_rc-meter-fill: var(--rc-meter-poor-fill-background, #b91c1c);
    }

    .rc-meter-root[data-display='inline-start'] {
      grid-template-columns: auto minmax(0, 1fr);
    }

    .rc-meter-root[data-display='inline-end'] {
      grid-template-columns: minmax(0, 1fr) auto;
    }

    .rc-meter-control,
    .rc-meter-mark-labels {
      grid-column: 1;
    }

    .rc-meter-control {
      grid-row: 1;
    }

    .rc-meter-mark-labels {
      grid-row: 2;
    }

    .rc-meter-root[data-display='inline-start'] .rc-meter-control,
    .rc-meter-root[data-display='inline-start'] .rc-meter-mark-labels {
      grid-column: 2;
    }

    .rc-meter-root[data-display='inline-start'] .rc-meter-value {
      grid-column: 1;
      grid-row: 1;
    }

    .rc-meter-root[data-display='inline-end'] .rc-meter-value {
      grid-column: 2;
      grid-row: 1;
    }

    .rc-meter-control {
      position: relative;
      display: block;
      min-width: 0;
      /* Everything inside is absolutely positioned, so the row needs a size. */
      block-size: var(--rc-meter-control-size, 0.5rem);
    }

    .rc-meter-track,
    .rc-meter-fill,
    .rc-meter-mark {
      position: absolute;
      pointer-events: none;
    }

    .rc-meter-track,
    .rc-meter-fill {
      inset-block: 0;
      border-radius: var(--rc-meter-track-radius, ${rcToken('--rc-control-radius')});
    }

    /*
     * The track is a sibling of the fill, not its parent, so its opacity
     * dims only the unfilled color.
     */
    .rc-meter-track {
      inset-inline: 0;
      background: var(--rc-meter-track-background, var(--_rc-meter-fill));
      opacity: var(--rc-meter-track-opacity, 0.25);
    }

    .rc-meter-fill {
      inset-inline-start: 0;
      background: var(--_rc-meter-fill);
    }

    .rc-meter-mark {
      inset-block: calc(-1 * var(--rc-meter-mark-overhang, 0.25rem));
      inline-size: var(--rc-meter-mark-size, 2px);
      margin-inline-start: calc(var(--rc-meter-mark-size, 2px) / -2);
      background: var(--rc-meter-mark-color, CanvasText);
    }

    ::slotted(meter) {
      position: absolute;
      inset: 0;
      inline-size: 100%;
      block-size: 100%;
      margin: 0;
      opacity: 0;
    }

    /*
     * Every label shares one grid cell and is offset by a percentage margin,
     * so the row takes its height from the text. A zero-width box with
     * centered content centers each label on its mark in either direction.
     */
    .rc-meter-mark-labels {
      display: grid;
      color: var(--rc-meter-mark-label-color, inherit);
      font-size: var(--rc-meter-mark-label-font-size, 0.75em);
      font-variant-numeric: tabular-nums;
    }

    .rc-meter-mark-label {
      grid-area: 1 / 1;
      display: flex;
      justify-content: center;
      inline-size: 0;
      white-space: nowrap;
    }

    .rc-meter-value {
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      color: var(--rc-meter-value-color, inherit);
    }

    .rc-meter-root[data-display='overlay'] .rc-meter-value {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }

    :host([disabled]) {
      opacity: ${rcToken('--rc-disabled-opacity')};
    }

    @media (forced-colors: active) {
      .rc-meter-track,
      .rc-meter-fill,
      .rc-meter-mark {
        forced-color-adjust: none;
      }

      .rc-meter-track {
        background: Canvas;
        border: 1px solid CanvasText;
        opacity: 1;
      }

      .rc-meter-fill {
        background: Highlight;
      }

      .rc-meter-mark {
        background: CanvasText;
      }
    }
  `;

  /** Writes the native `<meter>` state again after a DOM morph removes it. */
  protected readonly _morphRecovery = new MorphRecoveryController(this, {
    resync: () => {
      this._applyInitialValueToNative();
      this.requestUpdate();
    },
  });

  protected readonly _internals = optionalInternals(this);

  /** Formats percentages in the element's own `lang`, else `<html lang>`. */
  protected readonly _locale = new LocaleController(this);
  protected readonly _hydration = new HydrationController(this);

  private _value: number | undefined;
  private _defaultValue: number | undefined;
  private _valueInitialized = false;

  /** Current meter value. Host writes are silent. */
  @property({ type: Number })
  get value(): number {
    return this._value ?? this._defaultValue ?? this._nativeValue;
  }

  set value(value: number | undefined) {
    const oldValue = this.value;

    this._value = value ?? undefined;
    this._valueInitialized = true;
    this._applyValueToNative(this.value);
    this.requestUpdate('value', oldValue);
  }

  /** Initial uncontrolled value. Has no effect after the first host write. */
  @property({ type: Number, attribute: 'default-value' })
  get defaultValue(): number | undefined {
    return this._defaultValue;
  }

  set defaultValue(value: number | undefined) {
    const oldValue = this._defaultValue;

    this._defaultValue = value;

    if (!this._valueInitialized && this._value === undefined && value !== undefined) {
      this._applyValueToNative(value);
      this.requestUpdate('value', undefined);
    }

    this.requestUpdate('defaultValue', oldValue);
  }

  /** Visual-only dimming; native `<meter>` has no disabled state. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /**
   * Controls the value display.
   *
   * - Absent (default) — no value shown.
   * - `overlay` (or bare `display`) — centered on the bar.
   * - `display="inline-start"` — rendered before the track.
   * - `display="inline-end"` — rendered after the track.
   */
  @property({ reflect: true, converter: displayConverter })
  display: RCMeterDisplay = null;

  /**
   * Screen-reader value text. When set, forwarded as `aria-valuetext` on the
   * native `<meter>` and used as the default display text.
   */
  @property({ attribute: 'value-text' }) valueText = '';

  /** Range minimum, read from the native `<meter>` (native default `0`). */
  get min(): number {
    return this._$meter?.min ?? 0;
  }

  /** Range maximum, read from the native `<meter>` (native default `1`). */
  get max(): number {
    return this._$meter?.max ?? 1;
  }

  /** Low boundary, read from the native `<meter>` (defaults to `min`). */
  get low(): number {
    return this._$meter?.low ?? this.min;
  }

  /** High boundary, read from the native `<meter>` (defaults to `max`). */
  get high(): number {
    return this._$meter?.high ?? this.max;
  }

  /** Optimum point, read from the native `<meter>` (defaults to the midpoint). */
  get optimum(): number {
    return this._$meter?.optimum ?? (this.min + this.max) / 2;
  }

  /** The gauge region the current value falls in. */
  get region(): RCMeterRegion {
    return meterRegion({
      value: this.value,
      min: this.min,
      max: this.max,
      low: this.low,
      high: this.high,
      optimum: this.optimum,
    });
  }

  /** Threshold marks read from the direct-child `<datalist>`, in document order. */
  get marks(): RCMeterMark[] {
    const $datalist = this.querySelector<HTMLDataListElement>(':scope > datalist');

    if (!$datalist) {
      return [];
    }

    return Array.from($datalist.options).flatMap(($option) => {
      const value = parseFloat($option.value);

      if (!Number.isFinite(value)) {
        return [];
      }

      return [{ value, label: $option.label.trim() || this._formatPercent(this._ratio(value)) }];
    });
  }

  private _$meter: HTMLMeterElement | null = null;
  private _observer: MutationObserver | null = null;

  private readonly _nativeMeterController = new NativeChildController<HTMLMeterElement>(this, {
    selector: ':scope > meter',
    observe: true,
    onChange: ($meter) => this._setupMeter($meter),
    onMissing: () => {
      if (import.meta.env.DEV) {
        warnMissingDirectChild(this, {
          selector: ':scope > meter',
          message: '[rc-meter] Requires a child <meter> element.',
        });
      }
    },
  });

  override connectedCallback(): void {
    super.connectedCallback();

    // One observer covers the meter's boundaries and the datalist's marks.
    if (typeof MutationObserver === 'function') {
      this._observer ??= new MutationObserver(() => this.requestUpdate());

      this._observer.observe(this, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ['value', 'min', 'max', 'low', 'high', 'optimum', 'label'],
      });
    }
  }

  override disconnectedCallback(): void {
    this._observer?.disconnect();

    super.disconnectedCallback();
  }

  override updated(changed: PropertyValues): void {
    void changed;

    const $meter = this._$meter;

    if ($meter) {
      if (this.valueText) {
        $meter.setAttribute('aria-valuetext', this.valueText);
      } else {
        $meter.removeAttribute('aria-valuetext');
      }
    }

    const region = $meter ? this.region : null;

    for (const name of REGIONS) {
      setCustomState(this._internals, name, name === region);
    }
  }

  override render() {
    // The server cannot see the native child, so hydrate without it first.
    const $meter = this._hydration.serverView ? null : this._$meter;

    if (!$meter) {
      return nothing;
    }

    const marks = this.marks;
    const valueDisplay = html`
      <span part="value-display" class="rc-meter-value" aria-hidden="true">
        <slot name="value-display">${this._displayText}</slot>
      </span>
    `;

    return html`
      <div
        part="root"
        class="rc-meter-root"
        data-display=${this.display ?? nothing}
        data-region=${this.region}
      >
        ${this.display === 'inline-start' ? valueDisplay : nothing}

        <span part="control" class="rc-meter-control">
          <span part="track" class="rc-meter-track" aria-hidden="true"></span>
          <span
            part="fill"
            class="rc-meter-fill"
            aria-hidden="true"
            style=${`inline-size:${this._percent(this.value)}%`}
          ></span>
          ${marks.map(
            (mark) => html`
              <span
                part="mark"
                class="rc-meter-mark"
                aria-hidden="true"
                style=${`inset-inline-start:${this._percent(mark.value)}%`}
              ></span>
            `,
          )}
          <slot @slotchange=${this._onDefaultSlotChange}></slot>
          ${this.display === 'overlay' ? valueDisplay : nothing}
        </span>

        ${this.display === 'inline-end' ? valueDisplay : nothing}
        ${marks.length
          ? html`
              <span part="mark-labels" class="rc-meter-mark-labels" aria-hidden="true">
                ${marks.map(
                  (mark) => html`
                    <span
                      part="mark-label"
                      class="rc-meter-mark-label"
                      style=${`margin-inline-start:${this._percent(mark.value)}%`}
                      >${mark.label}</span
                    >
                  `,
                )}
              </span>
            `
          : nothing}
      </div>
    `;
  }

  private get _displayText(): string {
    return this.valueText || this._formatPercent(this._ratio(this.value));
  }

  private get _nativeValue(): number {
    const value = this._$meter?.value;

    return value === undefined || isNaN(value) ? 0 : value;
  }

  /** Position of `value` along the range, clamped to `[0, 1]`. */
  private _ratio(value: number): number {
    const span = this.max - this.min;

    return span > 0 ? Math.min(1, Math.max(0, (value - this.min) / span)) : 0;
  }

  private _percent(value: number): string {
    return (this._ratio(value) * 100).toFixed(3);
  }

  private _formatPercent(ratio: number): string {
    return numberFormat(this._locale.locale, {
      style: 'percent',
      maximumFractionDigits: 0,
    }).format(ratio);
  }

  private _setupMeter($meter: HTMLMeterElement | null): void {
    this._$meter = $meter;

    if ($meter) {
      this._applyInitialValueToNative();
    }

    this.requestUpdate();
  }

  private _onDefaultSlotChange = (): void => {
    this._nativeMeterController.sync();
    this.requestUpdate();
  };

  private _applyInitialValueToNative(): void {
    // With no host-owned value, the native `<meter>` stays the source of truth.
    const value = this._value ?? this._defaultValue;

    if (value !== undefined) {
      this._applyValueToNative(value);
    }
  }

  private _applyValueToNative(value: number): void {
    if (this._$meter) {
      this._$meter.value = value;
    }
  }
}

export default RCMeter;
