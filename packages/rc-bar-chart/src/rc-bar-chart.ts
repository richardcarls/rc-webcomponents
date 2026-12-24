import { LitElement, html, nothing, svg } from 'lit';
import type { PropertyValues } from 'lit';
import { property, state } from 'lit/decorators.js';

import {
  FlowController,
  HydrationController,
  LiveAnnouncer,
  LocaleController,
  MessagesController,
  NativeChildController,
  numberFormat,
  warnMissingDirectChild,
} from '@rcarls/rc-common';
import { axisTicks, labelStep, niceMax } from './chartScale.js';
import { readTable } from './readTable.js';
import type { RCBarChartBar, RCBarChartData } from './readTable.js';

import barChartStyles from './rc-bar-chart.styles.js';

export { axisTicks, labelStep, niceMax } from './chartScale.js';
export { cellValue, readTable } from './readTable.js';
export type { RCBarChartBar, RCBarChartData, RCBarChartDetail } from './readTable.js';

declare global {
  interface HTMLElementTagNameMap {
    'rc-bar-chart': RCBarChart;
  }
}

/** A reference line read from an `<option>` in the chart's `<datalist>`. */
export interface RCBarChartReference {
  /** The line's position, in the chart's value units. */
  value: number;
  /** The option's `label` or text; empty draws an unlabeled line. */
  label: string;
}

/** Built-in text of `rc-bar-chart`. */
export interface RCBarChartMessages {
  /** Role description of the chart region. */
  roleDescription: string;
  /** How to read the chart with the keyboard, announced after the first bar on keyboard focus. */
  instructions: string;
  /** Text for a bar whose row has no value. */
  noValue: string;
  /** Suffix for a partial value, such as today's running total. */
  partial: string;
}

export const DEFAULT_BAR_CHART_MESSAGES: Readonly<RCBarChartMessages> = Object.freeze({
  roleDescription: 'bar chart',
  instructions: 'Use the arrow keys to read each bar.',
  noValue: 'No value',
  partial: 'partial',
});

declare module '@rcarls/rc-common' {
  interface RCMessageCatalog {
    'rc-bar-chart': RCBarChartMessages;
  }
}

const MARK_NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/** Average glyph width in tabular figures, as a share of the font size. */
const GLYPH = 0.6;

interface Geometry {
  width: number;
  height: number;
  /** Chart font size in px, for label room and bar limits. */
  font: number;
}

interface Column {
  bar: RCBarChartBar;
  index: number;
  /** Slot start, in LTR order; mirrored when drawn in RTL. */
  slot: number;
  path: string | null;
}

/** Fraction digits that show `interval` exactly, so adjacent ticks read differently. */
function fractionDigits(interval: number): number {
  for (let digits = 0; digits < 20; digits++) {
    const scaled = interval * 10 ** digits;

    if (Math.abs(scaled - Math.round(scaled)) < 1e-6 * Math.max(1, scaled)) {
      return digits;
    }
  }

  return 20;
}

/** Path for a bar with rounded ends at the data end and square corners at the baseline. */
function barPath(x: number, top: number, width: number, base: number, corner: number): string {
  const radius = Math.max(0, Math.min(corner, width / 2, base - top));

  return [
    `M${x},${base}`,
    `V${top + radius}`,
    `Q${x},${top} ${x + radius},${top}`,
    `H${x + width - radius}`,
    `Q${x + width},${top} ${x + width},${top + radius}`,
    `V${base}`,
    'Z',
  ].join(' ');
}

/**
 * Draws a native `<table>` as a column chart: one bar per body row, with
 * value ticks, labeled reference lines, gaps for missing values, a partial
 * style for values that are still growing, and a tooltip with crosshair.
 *
 * The table is the data and stays the accessible version of the chart. It
 * renders as a plain table before upgrade and on the server; after upgrade
 * it stays in the accessibility tree, visually hidden. Each body row is one
 * bar: its first cell names the category, its second cell holds the value,
 * as the `value` of a `<data>` element or as a plain number, and any further
 * cells are details shown with the bar under their column headers. A row with
 * `data-rc-partial` draws as a partial value; a row with no value leaves a
 * gap. Negative values draw no bar.
 *
 * Reference lines come from a direct-child `<datalist>` of `<option value
 * label>`, the same convention as `rc-meter` marks, in the chart's value
 * units. Lines above the value axis are left out.
 *
 * The chart region takes focus. The arrow keys move through the bars, Home
 * and End jump to the first and last, and Escape clears the reading; each
 * move announces the bar's category, value, and details. Keyboard focus also
 * announces how to use the keys. The chart lays out
 * horizontally in every writing mode and runs right to left in RTL; inside
 * vertical text, give it an inline size, since it shrinks to its content there.
 *
 * @see {@link https://richardcarls.github.io/rc-webcomponents/components/rc-bar-chart rc-bar-chart docs}
 *
 * @slot - Place a `<table>` here, optionally followed by a `<datalist>` of reference lines.
 *
 * @attr max - Value at the top of the axis. Without it, the axis rounds the largest
 *   value up to a clean top such as 2,500 or 3,000.
 *
 * @cssprop {<length>} [--rc-bar-chart-block-size=15rem] - Height of the plot.
 * @cssprop {<length-percentage>} [--rc-bar-chart-font-size=0.75em] - Size of the axis and
 *   reference labels.
 * @cssprop {<color>} [--rc-bar-chart-bar-color=var(--rc-accent)] - Bar color.
 * @cssprop {<color>} [--rc-bar-chart-active-bar-color] - Color of the bar being read.
 *   Defaults to the bar color mixed 20% toward Canvas.
 * @cssprop {<number>} [--rc-bar-chart-partial-opacity=0.35] - Fill opacity of a partial
 *   bar, which keeps a full-strength edge.
 * @cssprop {<color>} [--rc-bar-chart-grid-color] - Tick line color. Defaults to the text
 *   color at 20%.
 * @cssprop {<color>} [--rc-bar-chart-baseline-color] - Baseline color. Defaults to the text
 *   color at 60%.
 * @cssprop {<color>} [--rc-bar-chart-label-color] - Tick and category label color.
 *   Defaults to the text color.
 * @cssprop {<color>} [--rc-bar-chart-reference-color] - Reference line color. Defaults to
 *   the text color.
 * @cssprop {none | <length-percentage>#} [--rc-bar-chart-reference-dasharray=none] -
 *   Reference line dash pattern.
 * @cssprop {<color>} [--rc-bar-chart-reference-label-color] - Reference label color.
 *   Defaults to the text color.
 * @cssprop {<color>} [--rc-bar-chart-crosshair-color] - Crosshair color. Defaults to the
 *   text color at 60%.
 * @cssprop {<color>} [--rc-bar-chart-tooltip-background=var(--rc-popup-background)] -
 *   Tooltip surface.
 * @cssprop {<color>} [--rc-bar-chart-tooltip-color=var(--rc-popup-color)] - Tooltip text.
 * @cssprop {<color>} [--rc-bar-chart-tooltip-detail-color] - Tooltip detail text. Defaults
 *   to the tooltip text color.
 * @cssprop {*} [--rc-bar-chart-tooltip-border=var(--rc-popup-border)] -
 *   Tooltip border.
 * @cssprop {<length-percentage>} [--rc-bar-chart-tooltip-radius=var(--rc-popup-radius)] -
 *   Tooltip corner radius.
 * @cssprop {*} [--rc-bar-chart-tooltip-shadow=var(--rc-popup-shadow)] -
 *   Tooltip shadow.
 * @cssprop {<length-percentage>} [--rc-bar-chart-tooltip-max-inline-size=16em] - Widest
 *   the tooltip grows before it wraps; it never exceeds the chart.
 * @cssprop {<length-percentage>} [--rc-bar-chart-tooltip-padding-block=0.5em] - Tooltip
 *   block padding.
 * @cssprop {<length-percentage>} [--rc-bar-chart-tooltip-padding-inline=0.75em] - Tooltip
 *   inline padding.
 * @cssprop {<length-percentage>} [--rc-bar-chart-tooltip-font-size=1.125em] - Tooltip text
 *   size, relative to the label size.
 *
 * @csspart root - Layout wrapper.
 * @csspart chart - The focusable chart region.
 * @csspart plot - The SVG drawing.
 * @csspart tooltip - The tooltip for the bar being read.
 */
export class RCBarChart extends LitElement {
  static override styles = barChartStyles;

  /** Value at the top of the axis; unset rounds the largest value up. */
  @property({ type: Number })
  max: number | undefined;

  /** Built-in text overrides; unset keys fall back to registered text, then English. */
  @property({ attribute: false })
  messages: Partial<RCBarChartMessages> | undefined;

  /** What the chart read from its table on the last render. */
  get data(): RCBarChartData {
    return this._$table ? readTable(this._$table) : { caption: '', valueHeader: '', bars: [] };
  }

  /** Reference lines from the direct-child `<datalist>`, in document order. */
  get references(): RCBarChartReference[] {
    const $datalist = this.querySelector<HTMLDataListElement>(':scope > datalist');
    const lines = new Map<number, RCBarChartReference>();

    for (const $option of $datalist?.options ?? []) {
      const token = $option.value.trim();
      const value = Number(token);

      if (
        $option.disabled ||
        !MARK_NUMBER.test(token) ||
        !Number.isFinite(value) ||
        lines.has(value)
      ) {
        continue;
      }

      lines.set(value, { value, label: $option.label.trim() || $option.text.trim() });
    }

    return [...lines.values()];
  }

  protected readonly _hydration = new HydrationController(this);
  protected readonly _locale = new LocaleController(this);
  protected readonly _flow = new FlowController(this);

  private readonly _messages = new MessagesController(
    this,
    'rc-bar-chart',
    DEFAULT_BAR_CHART_MESSAGES,
    { overrides: () => this.messages },
  );

  private _$table: HTMLTableElement | null = null;
  private _observer: MutationObserver | undefined;
  private _resizeObserver: ResizeObserver | undefined;
  private _announcer: LiveAnnouncer | undefined;

  @state()
  private _geometry: Geometry = { width: 0, height: 0, font: 12 };

  /** Index of the bar being read, by pointer or keyboard. */
  @state()
  private _active: number | null = null;

  /** Focus is inside the table, such as on a link in a detail cell, so it shows. */
  @state()
  private _tableFocused = false;

  protected readonly _nativeTable = new NativeChildController<HTMLTableElement>(this, {
    selector: ':scope > table',
    observe: true,
    onChange: ($table) => {
      this._$table = $table;
      this.requestUpdate();
    },
    onMissing: () => {
      if (import.meta.env.DEV) {
        warnMissingDirectChild(this, {
          selector: ':scope > table',
          message: '[rc-bar-chart] Requires a child <table> element.',
        });
      }
    },
  });

  override connectedCallback(): void {
    super.connectedCallback();

    this.addEventListener('focusin', this._onFocusIn);
    this.addEventListener('focusout', this._onFocusOut);

    // Redraw when the table's rows, cells, or text change, or the reference lines do.
    this._observer ??= new MutationObserver(() => this.requestUpdate());

    this._observer.observe(this, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value', 'label', 'disabled', 'data-rc-partial'],
    });
  }

  override disconnectedCallback(): void {
    this.removeEventListener('focusin', this._onFocusIn);
    this.removeEventListener('focusout', this._onFocusOut);
    this._observer?.disconnect();
    this._resizeObserver?.disconnect();
    this._announcer?.dispose();
    this._announcer = undefined;

    super.disconnectedCallback();
  }

  protected override updated(changed: PropertyValues<this>): void {
    super.updated(changed);

    const $chart = this.renderRoot.querySelector<HTMLElement>('.chart');

    if ($chart) {
      if (typeof ResizeObserver === 'function') {
        this._resizeObserver ??= new ResizeObserver(([entry]) => {
          if (entry) {
            this._measure(entry.target as HTMLElement);
          }
        });

        this._resizeObserver.observe($chart);
      } else {
        // Without ResizeObserver the chart draws at its size now and doesn't follow resizes.
        this._measure($chart);
      }
    }

    this._fitTooltip();
  }

  private _measure($chart: HTMLElement): void {
    const font = parseFloat(getComputedStyle($chart).fontSize) || 12;
    const next = {
      width: Math.round($chart.clientWidth),
      height: Math.round($chart.clientHeight),
      font,
    };

    if (
      next.width !== this._geometry.width ||
      next.height !== this._geometry.height ||
      next.font !== this._geometry.font
    ) {
      this._geometry = next;
    }
  }

  /** Shifts the tooltip back inside the chart when its rendered box crosses an edge. */
  private _fitTooltip(): void {
    const $tooltip = this.renderRoot.querySelector<HTMLElement>('.tooltip');
    const $chart = this.renderRoot.querySelector<HTMLElement>('.chart');

    if (!$tooltip || !$chart) {
      return;
    }

    $tooltip.style.translate = '';

    const tip = $tooltip.getBoundingClientRect();
    const chart = $chart.getBoundingClientRect();
    const shift =
      tip.left < chart.left
        ? chart.left - tip.left
        : tip.right > chart.right
          ? chart.right - tip.right
          : 0;

    if (shift) {
      $tooltip.style.translate = `${shift}px 0`;
    }
  }

  override render() {
    if (this._hydration.serverView || !this._$table) {
      return html`<slot></slot>`;
    }

    const data = this.data;
    const messages = this._messages.value;
    const { width, height } = this._geometry;
    const plotted = width > 0 && height > 0;
    // The table stays visible where nothing measures the chart, and while focus is in it.
    const hideTable = (plotted || typeof ResizeObserver === 'function') && !this._tableFocused;

    return html`
      <div part="root" class="root">
        <div
          part="chart"
          class="chart"
          style="--_rc-bar-chart-width: ${width}px"
          tabindex=${plotted ? '0' : nothing}
          role=${plotted ? 'group' : nothing}
          aria-roledescription=${plotted ? messages.roleDescription : nothing}
          aria-label=${plotted && data.caption ? data.caption : nothing}
          @focus=${this._onFocus}
          @blur=${this._onBlur}
          @keydown=${this._onKeydown}
          @pointerleave=${this._onPointerLeave}
        >
          ${this._renderPlot(data)}
        </div>
        <div class=${hideTable ? 'fallback' : 'table'}><slot></slot></div>
      </div>
    `;
  }

  /**
   * One number style for the axis: compact (20K) once it reaches 10,000, else
   * enough fraction digits that ticks one interval apart never read the same.
   */
  private _formatter(axisMax: number, interval: number): Intl.NumberFormat {
    if (axisMax >= 10_000) {
      return numberFormat(this._locale.locale, { notation: 'compact' });
    }

    return numberFormat(this._locale.locale, { maximumFractionDigits: fractionDigits(interval) });
  }

  private _axisMax(bars: RCBarChartBar[]): number {
    if (this.max !== undefined && Number.isFinite(this.max) && this.max > 0) {
      return this.max;
    }

    return niceMax(Math.max(0, ...bars.map((bar) => bar.value ?? 0)));
  }

  private _renderPlot(data: RCBarChartData) {
    const { width, height, font } = this._geometry;

    if (!width || !height) {
      return nothing;
    }

    const rtl = this._flow.flow.rtl;
    const axisMax = this._axisMax(data.bars);
    const tickValues = axisTicks(axisMax);
    const format = this._formatter(axisMax, tickValues[1] ?? axisMax);
    const ticks = tickValues.map((value) => ({ value, label: format.format(value) }));
    const references = this.references.filter((line) => line.value >= 0 && line.value <= axisMax);

    const tickRoom =
      Math.max(...ticks.map((tick) => tick.label.length)) * font * GLYPH + font * 0.75;
    const referenceRoom = references.some((line) => line.label)
      ? Math.max(...references.map((line) => line.label.length)) * font * GLYPH + font
      : font * 0.5;
    const top = font * 0.75;
    const base = height - font * 2;
    const start = Math.ceil(tickRoom);
    const plotWidth = Math.max(1, width - start - Math.ceil(referenceRoom));
    const count = Math.max(1, data.bars.length);
    const slotWidth = plotWidth / count;
    const barWidth = Math.max(2, Math.min(font * 2, slotWidth * 0.75));
    const y = (value: number) => base - (Math.min(value, axisMax) / axisMax) * (base - top);
    // Lays out in LTR, then mirrors a span starting at `x` of size `size` for RTL.
    const px = (x: number, size = 0) => (rtl ? width - x - size : x);

    const columns: Column[] = data.bars.map((bar, index) => {
      const slot = start + index * slotWidth;
      const barTop = bar.value === null || bar.value <= 0 ? null : y(bar.value);

      return {
        bar,
        index,
        slot,
        path:
          barTop === null || barTop >= base
            ? null
            : barPath(
                px(slot + (slotWidth - barWidth) / 2, barWidth),
                barTop,
                barWidth,
                base,
                font / 3,
              ),
      };
    });

    const longestLabel = Math.max(0, ...data.bars.map((bar) => bar.label.length));
    const step = labelStep(count, slotWidth, longestLabel * font * GLYPH + font);
    const plotStart = px(start, plotWidth);
    const plotEnd = plotStart + plotWidth;
    const tickX = rtl ? plotEnd + font * 0.5 : plotStart - font * 0.5;
    const referenceX = rtl ? plotStart - font * 0.5 : plotEnd + font * 0.5;
    const active = this._active === null ? null : (columns[this._active] ?? null);
    const center = (column: Column) => px(column.slot + slotWidth / 2);

    return html`
      <svg part="plot" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false">
        ${ticks.map(
          (tick) => svg`
            <line class="grid" x1=${plotStart} x2=${plotEnd} y1=${y(tick.value)} y2=${y(tick.value)}></line>
            <text class="tick" x=${tickX} y=${y(tick.value)} dy="0.32em"
              text-anchor="end">${tick.label}</text>
          `,
        )}
        ${references.map(
          (line) => svg`
            <line class="reference" x1=${plotStart} x2=${plotEnd} y1=${y(line.value)} y2=${y(line.value)}></line>
            ${
              line.label
                ? svg`<text class="reference-label" x=${referenceX} y=${y(line.value)} dy="0.32em"
                    text-anchor="start">${line.label}</text>`
                : nothing
            }
          `,
        )}
        ${columns.map(
          (column) => svg`
            ${
              column.path
                ? svg`<path class="bar ${column.bar.partial ? 'partial' : ''} ${
                    this._active === column.index ? 'active' : ''
                  }" d=${column.path}></path>`
                : nothing
            }
            <rect class="hit" x=${px(column.slot, slotWidth)} y=${top} width=${slotWidth}
              height=${base - top} data-index=${column.index}
              @pointerenter=${this._onPointerEnter}
              @pointerdown=${this._onPointerEnter}></rect>
          `,
        )}
        ${active
          ? svg`<line class="crosshair" x1=${center(active)} x2=${center(active)} y1=${top}
                y2=${base}></line>`
          : nothing}
        <line class="baseline" x1=${plotStart} x2=${plotEnd} y1=${base} y2=${base}></line>
        ${columns
          .filter((column) => (count - 1 - column.index) % step === 0)
          .map(
            (column) => svg`
              <text class="tick" x=${center(column)} y=${base + font * 1.4}
                text-anchor="middle">${column.bar.label}</text>
            `,
          )}
      </svg>
      ${active ? this._renderTooltip(active, center(active), width, rtl) : nothing}
    `;
  }

  private _renderTooltip(column: Column, x: number, width: number, rtl: boolean) {
    const { bar } = column;
    const messages = this._messages.value;
    const inlineStart = rtl ? width - x : x;

    return html`
      <div class="tooltip-anchor" style="inset-inline-start: ${inlineStart}px">
        <div part="tooltip" class="tooltip" aria-hidden="true">
          <span>${bar.label}${bar.partial ? `, ${messages.partial}` : ''}</span>
          <span class="tooltip-value"
            >${bar.value === null ? messages.noValue : bar.valueText}</span
          >
          ${bar.details.map(
            (detail) =>
              html`<span class="tooltip-detail"
                >${detail.header ? `${detail.header}: ` : ''}${detail.text}</span
              >`,
          )}
        </div>
      </div>
    `;
  }

  /** The text announced for a bar: category, value, then details. */
  private _describe(bar: RCBarChartBar): string {
    const messages = this._messages.value;
    const label = bar.partial ? `${bar.label}, ${messages.partial}` : bar.label;
    const value = bar.value === null ? messages.noValue : bar.valueText;
    const valueHeader = this.data.valueHeader;

    return [
      label,
      valueHeader ? `${valueHeader}: ${value}` : value,
      ...bar.details.map((detail) =>
        detail.header ? `${detail.header}: ${detail.text}` : detail.text,
      ),
    ].join('. ');
  }

  private _setActive(index: number | null, announce: boolean, hint = ''): void {
    this._active = index;

    if (announce && index !== null) {
      const bar = this.data.bars[index];

      if (bar) {
        this._announcer ??= new LiveAnnouncer(this);
        this._announcer.announce([this._describe(bar), hint].filter(Boolean).join('. '));
      }
    }
  }

  private readonly _onFocusIn = (event: FocusEvent): void => {
    this._tableFocused = !!this._$table?.contains(event.target as Node);
  };

  private readonly _onFocusOut = (event: FocusEvent): void => {
    if (!this._$table?.contains(event.relatedTarget as Node | null)) {
      this._tableFocused = false;
    }
  };

  private readonly _onFocus = (): void => {
    const count = this.data.bars.length;
    // The keys don't apply to touch, and a pointer already shows the bar it is over.
    const byKeyboard = !!this.renderRoot.querySelector('.chart:focus-visible');

    if (count && (this._active === null || byKeyboard)) {
      this._setActive(
        this._active ?? count - 1,
        true,
        byKeyboard ? this._messages.value.instructions : '',
      );
    }
  };

  private readonly _onBlur = (): void => {
    this._active = null;
  };

  private readonly _onPointerEnter = (event: PointerEvent): void => {
    const index = Number((event.currentTarget as Element).getAttribute('data-index'));

    if (Number.isInteger(index)) {
      this._active = index;
    }
  };

  private readonly _onPointerLeave = (): void => {
    if (!this.matches(':focus-within')) {
      this._active = null;
    }
  };

  private readonly _onKeydown = (event: KeyboardEvent): void => {
    const last = this.data.bars.length - 1;

    if (last < 0) {
      return;
    }

    const rtl = this._flow.flow.rtl;
    const current = this._active ?? last;
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight';
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft';
    const next: Record<string, number> = {
      [forward]: Math.min(last, current + 1),
      [backward]: Math.max(0, current - 1),
      Home: 0,
      End: last,
    };

    if (event.key in next) {
      event.preventDefault();
      this._setActive(next[event.key] ?? current, true);
    } else if (event.key === 'Escape' && this._active !== null) {
      event.preventDefault();
      this._active = null;
    }
  };
}

export default RCBarChart;
