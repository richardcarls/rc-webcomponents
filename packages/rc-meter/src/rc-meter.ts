import { LitElement, css, html, nothing } from 'lit';
import type { ComplexAttributeConverter } from 'lit';
import { property, state } from 'lit/decorators.js';

import {
  HydrationController,
  LocaleController,
  MessagesController,
  MorphRecoveryController,
  NativeChildController,
  logicalRect,
  numberFormat,
  optionalInternals,
  rcToken,
  resolveFlow,
  setCustomState,
  syncDefaultAttribute,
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

/** Built-in text of `rc-meter`: the word for each region. An empty word is neither shown nor announced. */
export interface RCMeterMessages {
  /** Word for the optimum region. */
  optimum: string;
  /** Word for the suboptimal region. */
  suboptimal: string;
  /** Word for the poor region. */
  poor: string;
}

export const DEFAULT_METER_MESSAGES: Readonly<RCMeterMessages> = Object.freeze({
  optimum: 'Good',
  suboptimal: 'Fair',
  poor: 'Poor',
});

declare module '@rcarls/rc-common' {
  interface RCMessageCatalog {
    'rc-meter': RCMeterMessages;
  }
}

const REGIONS: readonly RCMeterRegion[] = ['optimum', 'suboptimal', 'poor'];
const MARK_NUMBER = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/** The locale's separator between short list items, `', '` in English. */
function listSeparator(locale: string | undefined): string {
  return (
    new Intl.ListFormat(locale, { type: 'unit', style: 'short' })
      .formatToParts(['a', 'b'])
      .find((part) => part.type === 'literal')?.value ?? ', '
  );
}

/**
 * Normalizes the `display` attribute. A bare `display` maps to `'overlay'`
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
 * A meter with `low` or `high` also says its level in a word, from `messages`:
 * after the reading in the value display, and as the native meter's
 * `aria-description`. An authored `aria-describedby` or `aria-description`
 * replaces the announced word.
 *
 * Marks draw thresholds the native element can't, such as 50% and 80% of a
 * budget. Add a direct-child `<datalist>` of `<option value label>`, the same
 * convention `<input type="range" list>` uses; values are in the meter's own
 * units. A datalist renders nothing before upgrade. Marks are presentational
 * (`aria-hidden`).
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
 * @attr value - Current meter value. Host writes are silent. Remove the attribute to
 *   release control and keep the native reading.
 * @attr default-value - Initial uncontrolled value, applied once when the first
 *   native meter is attached.
 * @attr display - Controls the value display: absent (none), `overlay` (centered on
 *   the bar), `inline-start`, or `inline-end`. Without `value-text` it shows the rounded
 *   percentage of the range, formatted for the element's own `lang`, else `<html lang>`.
 * @attr value-text - Overrides the native meter's `aria-valuetext` while set.
 *   Also used as the default display text.
 *
 * @cssprop {<length>} [--rc-meter-control-size=0.5rem] - Track block size.
 * @cssprop {<length-percentage>} [--rc-meter-gap=var(--rc-control-gap)] - Gap between the
 *   track, the mark labels, and an inline value display.
 * @cssprop {<length-percentage>} [--rc-meter-track-radius=var(--rc-control-radius)] - Track
 *   and fill border radius.
 * @cssprop {<color>} [--rc-meter-fill-background=var(--rc-accent)] - Fill color in the
 *   optimum region.
 * @cssprop {<color>} [--rc-meter-suboptimal-fill-background=#d97706] - Fill color in the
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
 *   inherited text color in inline displays and CanvasText in the overlay.
 *
 * @csspart root - Root layout wrapper.
 * @csspart control - Track positioning wrapper.
 * @csspart track - Unfilled track.
 * @csspart fill - Filled segment.
 * @csspart mark - A threshold mark tick.
 * @csspart mark-labels - Row holding the mark labels.
 * @csspart mark-label - A threshold mark label.
 * @csspart value-display - Rendered value text.
 * @csspart level - Word for the current region, inside `value-display`.
 */
export class RCMeter extends LitElement {
  static override styles = css`
    :host {
      /* Keep internal z-index layers from stacking against the page. */
      isolation: isolate;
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
      --_rc-meter-fill: var(--rc-meter-suboptimal-fill-background, #d97706);
    }

    .rc-meter-root[data-region='poor'] {
      --_rc-meter-fill: var(--rc-meter-poor-fill-background, #b91c1c);
    }

    .rc-meter-root[data-display='inline-start'] {
      grid-template-columns: fit-content(50%) minmax(0, 1fr);
    }

    .rc-meter-root[data-display='inline-end'] {
      grid-template-columns: minmax(0, 1fr) fit-content(50%);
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
      min-inline-size: 0;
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

    .rc-meter-control > slot::slotted(meter) {
      position: absolute;
      inset: 0;
      inline-size: 100%;
      block-size: 100%;
      margin: 0;
      opacity: 0;
    }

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
      margin-inline-start: var(--_rc-meter-mark-position);
    }

    .rc-meter-mark-label[data-edge='start'] {
      justify-content: flex-start;
    }

    .rc-meter-mark-label[data-edge='end'] {
      justify-content: flex-end;
    }

    .rc-meter-mark-text {
      white-space: nowrap;
    }

    .rc-meter-key-text {
      display: none;
      overflow-wrap: anywhere;
    }

    .rc-meter-mark-labels[data-compact] {
      position: relative;
      display: flex;
      flex-wrap: wrap;
      gap: 0.25em 1em;
      min-inline-size: 0;
      overflow: hidden;
      overflow: clip;
    }

    [data-compact] .rc-meter-mark-label {
      display: block;
      inline-size: auto;
      max-inline-size: 100%;
      margin-inline-start: 0;
    }

    [data-compact] .rc-meter-mark-text {
      position: absolute;
      inset-inline-start: 0;
      inline-size: max-content;
      visibility: hidden;
    }

    [data-compact] .rc-meter-key-text {
      display: inline;
    }

    .rc-meter-value {
      font-variant-numeric: tabular-nums;
      overflow-wrap: anywhere;
      color: var(--rc-meter-value-color, inherit);
    }

    .rc-meter-root[data-display='overlay'] .rc-meter-control {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      align-items: center;
      box-sizing: border-box;
      block-size: auto;
      min-block-size: var(--rc-meter-control-size, 0.5rem);
      padding-block: 0.125em;
    }

    .rc-meter-root[data-display='overlay'] .rc-meter-value {
      z-index: 0;
      justify-self: center;
      padding-inline: 0.25em;
      background: Canvas;
      color: var(--rc-meter-value-color, CanvasText);
      text-align: center;
      pointer-events: none;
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
  protected readonly _morphRecovery = new MorphRecoveryController(this, { attributes: ['value'] });

  protected readonly _internals = optionalInternals(this);

  /** Formats percentages in the element's own `lang`, else `<html lang>`. */
  protected readonly _locale = new LocaleController(this);
  protected readonly _hydration = new HydrationController(this);

  private readonly _messages = new MessagesController(this, 'rc-meter', DEFAULT_METER_MESSAGES, {
    overrides: () => this.messages,
  });

  private _value: number | undefined;
  private _defaultValue: number | undefined;
  private _valueInitialized = false;

  /** Current native value. Host writes are silent. Clear to release control. */
  @property({ type: Number })
  get value(): number {
    return this._$meter?.value ?? this._value ?? this._defaultValue ?? 0;
  }

  set value(value: number | undefined) {
    if (value != null && !Number.isFinite(value)) {
      return;
    }

    const oldValue = this.value;

    this._value = value ?? undefined;
    this._applyValueToNative(this._value);
    this.requestUpdate('value', oldValue);
  }

  /** Initial uncontrolled value, applied once when the first native meter attaches. */
  @property({ type: Number, attribute: 'default-value' })
  get defaultValue(): number | undefined {
    return this._defaultValue;
  }

  set defaultValue(value: number | undefined) {
    if (value != null && !Number.isFinite(value)) {
      return;
    }

    const oldValue = this._defaultValue;

    this._defaultValue = value ?? undefined;
    this.requestUpdate('defaultValue', oldValue);
  }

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
   * Overrides the native meter's `aria-valuetext` while set and supplies the
   * default display text. Clearing it restores the native description.
   */
  @property({ attribute: 'value-text' }) valueText = '';

  /** Built-in text overrides; unset keys fall back to registered text, then English. */
  @property({ attribute: false })
  messages: Partial<RCMeterMessages> | undefined;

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

    const marks = new Map<number, RCMeterMark>();

    for (const $option of $datalist.options) {
      const token = $option.value.trim();
      const value = Number(token);

      if (
        $option.disabled ||
        !MARK_NUMBER.test(token) ||
        !Number.isFinite(value) ||
        value < this.min ||
        value > this.max ||
        marks.has(value)
      ) {
        continue;
      }

      const label =
        $option.label.trim() || $option.text.trim() || this._formatPercent(this._ratio(value));

      marks.set(value, { value, label });
    }

    return [...marks.values()];
  }

  private _$meter: HTMLMeterElement | null = null;
  private _observer: MutationObserver | null = null;
  private _authoredValueText: string | null = null;
  private _appliedValueText: string | null = null;
  private _writtenDescription: string | null = null;
  private _markObserver: ResizeObserver | undefined;
  private _markTargets = new Set<Element>();
  private _markPositions = '';

  @state()
  private _compactMarks = true;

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

    // Watch authored readings, bounds, value text, and marks.
    if (typeof MutationObserver === 'function') {
      this._observer ??= new MutationObserver((records) => {
        if (
          records.some(
            ({ attributeName, target }) =>
              (attributeName !== 'aria-valuetext' && attributeName !== 'aria-description') ||
              (target === this._$meter &&
                this._$meter.getAttribute(attributeName) !==
                  (attributeName === 'aria-valuetext'
                    ? this._appliedValueText
                    : this._writtenDescription)),
          )
        ) {
          this.requestUpdate();
        }
      });

      this._observer.observe(this, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: [
          'value',
          'min',
          'max',
          'low',
          'high',
          'optimum',
          'label',
          'disabled',
          'aria-valuetext',
          'aria-describedby',
          'aria-description',
        ],
      });
    }
  }

  override disconnectedCallback(): void {
    this._observer?.disconnect();
    this._markObserver?.disconnect();
    this._markTargets.clear();
    this._markPositions = '';

    super.disconnectedCallback();
  }

  protected override willUpdate(): void {
    if (this._$meter) {
      this._applyValueToNative(
        this._value ?? (this._valueInitialized ? undefined : this._defaultValue),
      );

      this._valueInitialized = true;
      this._syncValueText(this._$meter, this.valueText || null);
      this._syncDescription(this._$meter, this._levelText);
    }
  }

  protected override updated(): void {
    const region = this._$meter ? this.region : null;

    for (const name of REGIONS) {
      setCustomState(this._internals, name, name === region);
    }

    this._observeMarkLabels();
  }

  override render() {
    // A plain slot keeps the native fallback visible before hydration.
    const $meter = this._hydration.serverView ? null : this._$meter;

    if (!$meter) {
      return html`<slot></slot>`;
    }

    const marks = this.marks.map(({ label, value }) => {
      const ratio = this._ratio(value);

      return { label, position: this._percent(ratio), percentLabel: this._formatPercent(ratio) };
    });
    const level = this._levelText;
    const valueDisplay = html`
      <span part="value-display" class="rc-meter-value" aria-hidden="true">
        <slot name="value-display">${this._displayText}</slot>${level
          ? html`${listSeparator(this._messages.locale)}<bdi part="level">${level}</bdi>`
          : nothing}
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
            style=${`inline-size:${this._percent(this._ratio(this.value))}`}
          ></span>
          ${marks.map(
            (mark) => html`
              <span
                part="mark"
                class="rc-meter-mark"
                aria-hidden="true"
                style=${`inset-inline-start:${mark.position}`}
              ></span>
            `,
          )}
          <slot @slotchange=${this._onDefaultSlotChange}></slot>
          ${this.display === 'overlay' ? valueDisplay : nothing}
        </span>

        ${this.display === 'inline-end' ? valueDisplay : nothing}
        ${marks.length
          ? html`
              <span
                part="mark-labels"
                class="rc-meter-mark-labels"
                ?data-compact=${this._compactMarks}
                aria-hidden="true"
              >
                ${marks.map(
                  (mark) => html`
                    <span
                      part="mark-label"
                      class="rc-meter-mark-label"
                      data-edge=${mark.position === '0%'
                        ? 'start'
                        : mark.position === '100%'
                          ? 'end'
                          : nothing}
                      style=${`--_rc-meter-mark-position:${mark.position}`}
                    >
                      <span class="rc-meter-mark-text">${mark.label}</span>
                      <span class="rc-meter-key-text"
                        >${mark.label === mark.percentLabel
                          ? mark.label
                          : html`<bdi>${mark.percentLabel}</bdi> <bdi>${mark.label}</bdi>`}</span
                      >
                    </span>
                  `,
                )}
              </span>
            `
          : nothing}
      </div>
    `;
  }

  /** The word for the current region, or `''` when the meter declares no levels. */
  private get _levelText(): string {
    const hasLevels = this._$meter?.hasAttribute('low') || this._$meter?.hasAttribute('high');

    return hasLevels ? this._messages.value[this.region] : '';
  }

  private get _displayText(): string {
    return this.valueText || this._formatPercent(this._ratio(this.value));
  }

  /** Position of `value` along the range, clamped to `[0, 1]`. */
  private _ratio(value: number): number {
    const span = this.max - this.min;

    return span > 0 ? Math.min(1, Math.max(0, (value - this.min) / span)) : 0;
  }

  private _percent(ratio: number): string {
    return `${Number((ratio * 100).toFixed(3))}%`;
  }

  private _formatPercent(ratio: number): string {
    return numberFormat(this._locale.locale, {
      style: 'percent',
      maximumFractionDigits: 0,
    }).format(ratio);
  }

  private _setupMeter($meter: HTMLMeterElement | null): void {
    if (this._$meter && this._$meter !== $meter) {
      this._syncValueText(this._$meter, null);
      this._syncDescription(this._$meter, '');
    }

    this._$meter = $meter;

    this.requestUpdate();
  }

  private _onDefaultSlotChange = (): void => {
    this._nativeMeterController.sync();
    this.requestUpdate();
  };

  private _syncValueText($meter: HTMLMeterElement, override: string | null): void {
    const current = $meter.getAttribute('aria-valuetext');

    if (this._appliedValueText === null || current !== this._appliedValueText) {
      this._authoredValueText = current;
    }

    if (override === null && this._appliedValueText === null) {
      return;
    }

    this._appliedValueText = override;

    const value = override ?? this._authoredValueText;

    if (value !== current) {
      if (value === null) {
        $meter.removeAttribute('aria-valuetext');
      } else {
        $meter.setAttribute('aria-valuetext', value);
      }
    }
  }

  /** Describes the meter with its level, unless the author described it. */
  private _syncDescription($meter: HTMLMeterElement, level: string): void {
    if (level && !$meter.hasAttribute('aria-describedby')) {
      this._writtenDescription = syncDefaultAttribute(
        $meter,
        'aria-description',
        level,
        this._writtenDescription,
      );

      return;
    }

    if (
      this._writtenDescription !== null &&
      $meter.getAttribute('aria-description') === this._writtenDescription
    ) {
      $meter.removeAttribute('aria-description');
    }

    this._writtenDescription = null;
  }

  private _applyValueToNative(value: number | undefined): void {
    if (
      value !== undefined &&
      this._$meter &&
      this._$meter.getAttribute('value') !== String(value)
    ) {
      this._$meter.value = value;
    }
  }

  private _observeMarkLabels(): void {
    if (typeof ResizeObserver !== 'function' || !this.isConnected) {
      return;
    }

    const $track = this.renderRoot.querySelector('.rc-meter-track');
    const labels = [...this.renderRoot.querySelectorAll<HTMLElement>('.rc-meter-mark-label')];
    const targets = new Set(
      $track && labels.length
        ? [$track, ...labels.flatMap(($label) => $label.querySelector('.rc-meter-mark-text') ?? [])]
        : [],
    );

    this._markObserver ??= new ResizeObserver(() => this._measureMarkLabels());

    for (const $target of this._markTargets) {
      if (!targets.has($target)) {
        this._markObserver.unobserve($target);
      }
    }

    for (const $target of targets) {
      if (!this._markTargets.has($target)) {
        this._markObserver.observe($target);
      }
    }

    this._markTargets = targets;

    const positions = labels
      .map(($label) => $label.style.getPropertyValue('--_rc-meter-mark-position'))
      .join(',');

    if (positions !== this._markPositions) {
      this._markPositions = positions;
      queueMicrotask(() => this._measureMarkLabels());
    }
  }

  private _measureMarkLabels(): void {
    const $track = this.renderRoot.querySelector('.rc-meter-track');

    if (!$track || !this._markPositions) {
      return;
    }

    const flow = resolveFlow($track);
    const track = $track.getBoundingClientRect();
    const span = logicalRect(track, track, flow).inlineSize;
    const intervals = [...this.renderRoot.querySelectorAll<HTMLElement>('.rc-meter-mark-label')]
      .flatMap(($label) => {
        const $text = $label.querySelector('.rc-meter-mark-text');

        if (!$text) {
          return [];
        }

        const width = logicalRect($text.getBoundingClientRect(), track, flow).inlineSize;
        const position =
          (parseFloat($label.style.getPropertyValue('--_rc-meter-mark-position')) / 100) * span;
        const start =
          $label.dataset.edge === 'start'
            ? position
            : $label.dataset.edge === 'end'
              ? position - width
              : position - width / 2;

        return [{ start, end: start + width }];
      })
      .sort((a, b) => a.start - b.start);

    // The same logical intervals apply in either direction and in vertical writing modes.
    this._compactMarks = intervals.some(
      ({ start, end }, index) =>
        start < 0 || end > span || (index > 0 && start < intervals[index - 1].end + 4),
    );
  }
}

export default RCMeter;
