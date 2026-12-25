import { LitElement, html, nothing } from 'lit';
import { property, state, query, queryAssignedElements } from 'lit/decorators.js';

import {
  cssZoom,
  bidiIsolate,
  MessagesController,
  numberFormat,
  DragGestureController,
  FlowController,
  findNearestSnapIndex,
  findNextSnapIndex,
  HydrationController,
  isReversed,
  keyNavigation,
  logicalDelta,
  parseCssTime,
  physicalAxis,
  renderedOrientation,
  resolveFlow,
  type DragGestureDetail,
  type Flow,
  type KeyboardNavigationAction,
  type LogicalAxis,
} from '@rcarls/rc-common';

import splitterStyles from './rc-splitter.styles.js';

type SplitterOrientation = 'horizontal' | 'vertical';

type ChevronSide = 'left' | 'right' | 'up' | 'down';

const CHEVRON_PATHS: Record<ChevronSide, string> = {
  left: 'M 7 1 L 3 5 L 7 9',
  right: 'M 3 1 L 7 5 L 3 9',
  up: 'M 1 7 L 5 3 L 9 7',
  down: 'M 1 3 L 5 7 L 9 3',
};

const OPPOSITE_SIDE: Record<ChevronSide, ChevronSide> = {
  left: 'right',
  right: 'left',
  up: 'down',
  down: 'up',
};

/** The physical side the start of `axis` sits on. */
function paneStartSide(axis: LogicalAxis, flow: Flow): ChevronSide {
  const reversed = isReversed(axis, flow);

  if (physicalAxis(axis, flow) === 'x') {
    return reversed ? 'right' : 'left';
  }

  return reversed ? 'down' : 'up';
}

type SplitterMode = 'length' | 'percent' | 'fixed';

const MIN_SWIPE_DISTANCE = 24;
const DEFAULT_SNAP_DURATION_MS = 200;
const SNAP_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)';

/** Detail of `rc-splitter-change`. */
export interface RCSplitterChangeEvent {
  /** The new separator value. */
  value: number;
  /** The value as a CSS length, such as `40%` or `240px`. */
  valueText: string;
}

declare global {
  interface HTMLElementTagNameMap {
    'rc-splitter': RCSplitter;
  }

  interface HTMLElementEventMap {
    'rc-splitter-change': CustomEvent<RCSplitterChangeEvent>;
  }
}

/** Built-in text of `rc-splitter`. */
export interface RCSplitterMessages {
  /** Default name of the primary pane, when `label` is unset. */
  label: string;
  expand: (label: string) => string;
  collapse: (label: string) => string;
}

export const DEFAULT_SPLITTER_MESSAGES: Readonly<RCSplitterMessages> = Object.freeze({
  label: 'Splitter',
  expand: (label: string) => `Expand ${bidiIsolate(label)}`,
  collapse: (label: string) => `Collapse ${bidiIsolate(label)}`,
});

declare module '@rcarls/rc-common' {
  interface RCMessageCatalog {
    'rc-splitter': RCSplitterMessages;
  }
}

/**
 * Resizable pane splitter with pointer, keyboard, anchored settling, and
 * collapse/restore controls, following the WAI-ARIA Window Splitter pattern.
 *
 * Set `orientation="vertical"` for a vertical splitter
 *
 * Built-in text (the collapse button name and default pane name; the separator value text is formatted for the same locale) follows the element's own `lang`, else
 * `<html lang>`: per element through `messages`, or for every instance
 * through `registerMessages()` from `@rcarls/rc-common` under `rc-splitter`.
 *
 * @see {@link https://richardcarls.github.io/rc-webcomponents/components/rc-splitter rc-splitter docs}
 * @see {@link https://www.w3.org/WAI/ARIA/apg/patterns/windowsplitter/ WAI-ARIA Window Splitter pattern}
 *
 * @slot - Primary pane contents
 * @slot secondary - Secondary pane contents (optional)
 *
 * @fires rc-splitter-change - Fired when the separator position changes; `detail: { value, valueText }`
 *
 * @attr label - Accessible label applied to the primary pane and referenced by the separator
 *   handle's `aria-labelledby`. Defaults to the `label` message.
 * @attr orientation - Layout: `horizontal` places the panes side by side along the inline axis
 *   (left/right in LTR, right/left in RTL), `vertical` stacks them along the block axis. Both turn
 *   over in vertical writing modes; the separator's `aria-orientation`, arrow keys, and dragging
 *   follow the layout actually rendered.
 * @attr mode - Value units and pane sizing behavior: `length`, `percent`, or `fixed`.
 * @attr step - Keyboard resize step size, in the current mode's units.
 * @attr min - Minimum primary pane size, in the current mode's units.
 * @attr max - Maximum primary pane size, in the current mode's units. Defaults to the full
 *   container size.
 * @attr value - Current primary pane size. Host writes update silently.
 * @attr default-value - Initial uncontrolled primary pane size.
 * @attr fixed - Disables pointer and keyboard resizing without changing pane size.
 * @attr collapsible - Renders a collapse/expand toggle button on the separator.
 * @attr snap-points - Ascending whitespace-separated anchors, in the current mode's units.
 * @attr swipe-velocity - Minimum release velocity, in px/s, that qualifies as a swipe.
 *
 * @cssprop [--rc-splitter-separator-size=6px] - Thickness of the separator bar
 * @cssprop [--rc-splitter-separator-handle-size=100%] - Length of the drag handle area within the separator (also the length of the visible indicator)
 * @cssprop [--rc-splitter-separator-color=color-mix(in srgb, ButtonBorder 35%, Canvas 65%)] - Separator background color
 * @cssprop [--rc-splitter-keyline=1px solid ButtonBorder] - Shared separator keyline border
 * @cssprop [--rc-splitter-handle-color=ButtonBorder] - Color of the dot grip indicators (default visual)
 * @cssprop [--rc-splitter-handle-thickness=4px] - Cross-axis size of the visual indicator (dot column width or pill/line thickness)
 * @cssprop [--rc-splitter-handle-border-radius=0] - Border-radius of the visual indicator; set to a large value (e.g. 999px) for a pill shape
 * @cssprop [--rc-splitter-handle-pattern=<3-dot radial-gradient>] - background-image for the visual indicator; set to `none` to use a solid fill via --rc-splitter-handle-fill instead
 * @cssprop [--rc-splitter-handle-fill=transparent] - background-color of the visual indicator; effective when --rc-splitter-handle-pattern is none (e.g. for a solid pill)
 * @cssprop [--rc-splitter-handle-hover-fill=transparent] - background-color of the visual indicator on hover; scoped to the indicator element only, not the full separator strip
 * @cssprop [--rc-splitter-handle-transition=0ms] - CSS transition duration/easing for the visual indicator's background-color changes
 * @cssprop [--rc-splitter-snap-duration=200ms] - Duration of anchored settling after pointer release or `snapTo()`
 * @cssprop [--rc-splitter-collapse-button-size=20px] - Diameter of the collapse/expand toggle button
 * @cssprop [--rc-splitter-collapse-button-offset=8px] - Distance from the start edge of the separator to the collapse button center
 * @cssprop [--rc-splitter-collapse-button-bg=Canvas] - Collapse button background color
 * @cssprop [--rc-splitter-collapse-button-hover-bg=ButtonFace] - Collapse button background color on hover
 * @cssprop [--rc-splitter-collapse-button-border=ButtonBorder] - Collapse button border color
 * @cssprop [--rc-splitter-collapse-button-color=ButtonText] - Collapse button icon color
 * @cssprop {*} [--rc-splitter-separator-border-inline-start=var(--rc-splitter-keyline, 1px solid ButtonBorder)] - Inline-start border
 * @cssprop {*} [--rc-splitter-separator-border-inline-end=var(--rc-splitter-keyline, 1px solid ButtonBorder)] - Inline-end border
 * @cssprop {*} [--rc-splitter-separator-border-block-start=var(--rc-splitter-keyline, 1px solid ButtonBorder)] - Block-start border (vertical orientation)
 * @cssprop {*} [--rc-splitter-separator-border-block-end=var(--rc-splitter-keyline, 1px solid ButtonBorder)] - Block-end border (vertical orientation)
 * @csspart primary - Primary pane container
 * @csspart secondary - Secondary pane container
 * @csspart separator - The separator bar
 * @csspart separator-handle - The focusable drag handle
 * @csspart collapse-button - The collapse/expand toggle button (only rendered when `collapsible` is set)
 */
export class RCSplitter extends LitElement {
  protected readonly _hydration = new HydrationController(this);

  static styles = [splitterStyles];

  /** Built-in text overrides; unset keys fall back to registered text, then English. */
  @property({ attribute: false })
  messages: Partial<RCSplitterMessages> | undefined;

  private readonly _messages = new MessagesController(
    this,
    'rc-splitter',
    DEFAULT_SPLITTER_MESSAGES,
    {
      overrides: () => this.messages,
    },
  );

  /** Accessible label for this splitter. Defaults to the `label` message. */
  @property({ type: String })
  label: string | undefined;

  /** Splitter orientation, for keyboard navigation and initial sizing. */
  @property({ type: String, reflect: true, useDefault: true })
  orientation: SplitterOrientation = 'horizontal';

  /**
   * Determines value units and pane sizing behavior.
   *
   * - `length` uses px for the primary pane size.
   * - `percent` uses percentage points.
   * - `fixed` uses px for a clampable fixed primary pane while the secondary pane flexes.
   */
  @property({ type: String, reflect: true, useDefault: true })
  mode: SplitterMode = 'length';

  /** The step size for resizing, in either pixels or percentage points depending on `mode`. */
  @property({ type: Number })
  step: number = 1;

  /** Minimum size of the primary pane in current mode units. Defaults to 0. */
  @property({ type: Number })
  min: number = 0;

  /** Maximum size of the primary pane in current mode units. Defaults to the full container size. */
  @property({ type: Number })
  max: number | undefined = undefined;

  private _defaultValue: number | undefined;
  private _hostValue: number | undefined;
  private _valueInitialized = false;

  /** The current splitter value. Host writes update silently. */
  @property({ type: Number })
  set value(val: number) {
    const oldValue = this._hostValue;

    this._hostValue = val;

    if (this._initialMax) {
      this._setValue(val, false);
    }

    this.requestUpdate('value', oldValue);
  }

  /** The current splitter value, corresponding to the separator position, in either pixels or percentage points depending on `mode`. */
  get value() {
    return this._value;
  }

  /** Initial uncontrolled splitter value. */
  @property({ type: Number, attribute: 'default-value' })
  set defaultValue(val: number | undefined) {
    const oldValue = this._defaultValue;

    this._defaultValue = val;

    if (!this._initialMax && this._hostValue === undefined && val !== undefined) {
      this._setValue(val, false);
    }

    this.requestUpdate('defaultValue', oldValue);
  }

  /** Initial uncontrolled splitter value. */
  get defaultValue() {
    return this._defaultValue;
  }

  protected get _effectiveMin(): number {
    return Math.max(this._minValue, this.min);
  }

  protected get _effectiveMax(): number {
    return Math.min(this._maxValue, this.max ?? this._maxValue);
  }

  /** True once initialized and the primary pane is at its effective minimum. */
  protected get _isCollapsed(): boolean {
    return this._initialMax > 0 && this.value <= this._effectiveMin;
  }

  protected _toggleCollapse(): void {
    this._setUserValue(this._isCollapsed ? this._lastValue : this._effectiveMin);
  }

  protected _onCollapseButtonClick(): void {
    this._toggleCollapse();
  }

  protected _onCollapseKeydown(e: KeyboardEvent): void {
    if (!this.collapsible || this.fixed) {
      return;
    }

    if (!e.ctrlKey && !e.metaKey) {
      return;
    }

    const isRelevantKey =
      renderedOrientation(this.orientation, resolveFlow(this)) === 'horizontal'
        ? e.key === 'ArrowLeft' || e.key === 'ArrowRight'
        : e.key === 'ArrowUp' || e.key === 'ArrowDown';

    if (isRelevantKey) {
      e.preventDefault();
      e.stopImmediatePropagation();
      this._toggleCollapse();
    }
  }

  protected get _collapseButtonIcon() {
    // The chevron points toward the primary pane to collapse (the separator
    // moves toward it) and away from it to expand. The primary pane sits at
    // the start of the pane axis, which the flow places on a physical side.
    const startSide = paneStartSide(this._paneAxis, this._flow.flow);
    const points = this._isCollapsed ? OPPOSITE_SIDE[startSide] : startSide;
    const d = CHEVRON_PATHS[points];

    return html`<svg
      aria-hidden="true"
      viewBox="0 0 10 10"
      width="10"
      height="10"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path d=${d} />
    </svg>`;
  }

  protected _setValue(val: number, dispatch: boolean): void {
    const oldValue = this._value;

    this._value = Math.min(
      Math.max(Math.round(val / this.step) * this.step, this._effectiveMin),
      this._effectiveMax,
    );

    if (dispatch && this._value !== oldValue) {
      this.dispatchEvent(
        new CustomEvent<RCSplitterChangeEvent>('rc-splitter-change', {
          bubbles: true,
          composed: true,
          detail: { value: this._value, valueText: this.valueText },
        }),
      );
    }
  }

  protected _setUserValue(val: number): void {
    this._valueInitialized = true;
    this._hostValue = undefined;

    // Capture the last position above the effective minimum before a user-driven
    // change so toggle-collapse can restore it. Internal resize callbacks use
    // _setValue directly and must not overwrite this.
    if (this._value > this._effectiveMin) {
      this._lastValue = this._value;
    }

    this._setValue(val, true);
  }

  @state()
  private _value: number = 0;

  /** Disables pointer and keyboard resizing without changing pane size. */
  @property({ type: Boolean })
  fixed: boolean = false;

  /** Renders a collapse/expand toggle button on the separator. */
  @property({ type: Boolean })
  collapsible: boolean = false;

  /**
   * Ascending whitespace-separated snap points in the current mode's units.
   * An empty value keeps pointer resizing continuous.
   */
  @property({ type: String, attribute: 'snap-points' })
  snapPoints = '';

  /** Minimum release velocity, in px/s, that qualifies as a swipe. */
  @property({ type: Number, attribute: 'swipe-velocity' })
  swipeVelocity = 500;

  /** The value as a CSS length, such as `40%` or `240px`. */
  get valueText() {
    return `${this.value}${this.mode === 'percent' ? '%' : 'px'}`;
  }

  /** The value for `aria-valuetext`, with digits in the splitter's locale. */
  protected get _accessibleValueText(): string {
    const locale = this._messages.locale;

    return this.mode === 'percent'
      ? numberFormat(locale, { style: 'percent', maximumFractionDigits: 2 }).format(
          this.value / 100,
        )
      : `${numberFormat(locale, { maximumFractionDigits: 2 }).format(this.value)}px`;
  }

  @state()
  protected _minValue: number = 0;

  @state()
  protected _maxValue: number = 0;

  /** Last valid value, for collapse functionality. */
  @state()
  protected _lastValue: number = 0;

  @query('#primary', true)
  protected _$primary!: HTMLDivElement;

  @query('#separator-handle')
  protected _$separatorHandle!: HTMLDivElement;

  @queryAssignedElements()
  protected _$primaryElements!: Array<HTMLElement>;

  @queryAssignedElements({ slot: 'secondary' })
  protected _$secondaryElements!: Array<HTMLElement>;

  protected _initialMax: number = 0;

  protected _gestureStartValue = 0;
  protected _gestureRestoreValue = 0;
  protected _activeSnapAnimation: Animation | null = null;
  protected readonly _reducedMotion =
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  protected readonly _gesture = new DragGestureController(this, {
    target: () => this._$separatorHandle,
    axis: this.orientation === 'horizontal' ? 'x' : 'y',
    focusOnStart: true,
    onStart: (detail) => this._onGestureStart(detail),
    onMove: (detail) => this._onGestureMove(detail),
    onEnd: (detail) => this._onGestureEnd(detail),
    onCancel: () => this._onGestureCancel(),
  });

  protected _resizeObserverInstance: ResizeObserver | undefined;

  // Created on first use, so constructing the element without a DOM (a
  // server render) cannot throw.
  protected get _resizeObserver(): ResizeObserver {
    return (this._resizeObserverInstance ??= new ResizeObserver(() => this._onResize()));
  }

  /** Keeps the separator's aria-orientation and drag axis on the rendered layout. */
  protected readonly _flow = new FlowController(this);

  /**
   * The logical axis the panes sit along: `horizontal` places them side by
   * side along the inline axis, `vertical` stacks them along the block axis.
   */
  protected get _paneAxis(): LogicalAxis {
    return this.orientation === 'horizontal' ? 'inline' : 'block';
  }

  protected _onKeyboardResize(action: KeyboardNavigationAction) {
    if (this.fixed) {
      return;
    }

    switch (action) {
      case 'next':
        this._setUserValue(this.value + this.step);
        break;
      case 'prev':
        this._setUserValue(this.value - this.step);
        break;
      case 'next-large':
        this._setUserValue(this.value + this.step * 10);
        break;
      case 'prev-large':
        this._setUserValue(this.value - this.step * 10);
        break;
      case 'start':
        this._setUserValue(this._effectiveMin);
        break;
      case 'end':
        this._setUserValue(this._effectiveMax);
        break;
      case 'toggle':
        this._setUserValue(
          this.value === this._effectiveMin ? this._lastValue : this._effectiveMin,
        );
        break;
    }
  }

  protected _onPointerResize(e: Pick<PointerEvent, 'clientX' | 'clientY'>) {
    if (this.fixed) {
      return;
    }

    // Measured from the primary pane's logical start edge, which is the
    // right edge in RTL and the top or right edge in vertical text.
    const flow = resolveFlow(this);
    const axis = this._paneAxis;
    const clientRect = this.getBoundingClientRect();
    const alongX = physicalAxis(axis, flow) === 'x';
    const size = alongX ? clientRect.width : clientRect.height;
    const fromPhysicalStart = alongX ? e.clientX - clientRect.left : e.clientY - clientRect.top;
    const offset = isReversed(axis, flow) ? size - fromPhysicalStart : fromPhysicalStart;

    this._setUserValue((offset / size) * this._maxValue);
  }

  /**
   * Settles at a declared snap point by zero-based index.
   *
   * Finite fractional indices are truncated and clamped. Calls without valid
   * snap points or with a non-finite index have no effect.
   *
   * @param index - zero-based index into `snapPoints`
   * @param behavior - whether to animate the movement
   */
  snapTo(index: number, behavior: 'animated' | 'instant' = 'animated'): void {
    const points = this._resolvedSnapPoints();

    if (!Number.isFinite(index) || points.length === 0) {
      return;
    }

    const clampedIndex = Math.max(0, Math.min(Math.trunc(index), points.length - 1));

    void this._settleToValue(points[clampedIndex], behavior);
  }

  protected _onGestureStart(_detail: DragGestureDetail): void {
    this._activeSnapAnimation?.cancel();
    this._activeSnapAnimation = null;
    this._gestureStartValue = this.value;
    this._gestureRestoreValue = this._lastValue;
  }

  protected _onGestureMove(detail: DragGestureDetail): void {
    this._onPointerResize({ clientX: detail.x, clientY: detail.y });
  }

  protected _onGestureEnd(detail: DragGestureDetail): void {
    // Positive toward the pane axis's logical end, i.e. away from the primary pane.
    const flow = resolveFlow(this);
    const delta = logicalDelta({ dx: detail.deltaX, dy: detail.deltaY }, this._paneAxis, flow);
    const velocity = logicalDelta(
      { dx: detail.velocityX, dy: detail.velocityY },
      this._paneAxis,
      flow,
    );
    const decisive =
      Math.abs(delta) >= MIN_SWIPE_DISTANCE && Math.abs(velocity) >= this.swipeVelocity;

    if (decisive && this.collapsible) {
      if (velocity < 0) {
        const restoreValue =
          this._gestureRestoreValue > this._effectiveMin
            ? this._gestureRestoreValue
            : this._gestureStartValue;

        void this._settleToValue(this._effectiveMin, 'animated');
        this._lastValue = restoreValue;

        return;
      }

      if (this._gestureStartValue <= this._effectiveMin) {
        void this._settleToValue(
          Math.max(this._gestureRestoreValue, this._effectiveMin),
          'animated',
        );

        return;
      }
    }

    const points = this._resolvedSnapPoints();

    if (points.length === 0) {
      return;
    }

    const index = decisive
      ? findNextSnapIndex(points, this._gestureStartValue, velocity > 0 ? 1 : -1)
      : findNearestSnapIndex(points, this.value);

    if (index >= 0) {
      void this._settleToValue(points[index], 'animated');
    }
  }

  protected _onGestureCancel(): void {
    this._activeSnapAnimation?.cancel();
    this._activeSnapAnimation = null;
  }

  protected _resolvedSnapPoints(): number[] {
    if (!this.snapPoints.trim()) {
      return [];
    }

    return this.snapPoints
      .trim()
      .split(/\s+/)
      .map(Number)
      .filter(Number.isFinite)
      .map((point) => Math.min(Math.max(point, this._effectiveMin), this._effectiveMax))
      .filter((point, index, points) => index === 0 || point !== points[index - 1]);
  }

  protected async _settleToValue(value: number, behavior: 'animated' | 'instant'): Promise<void> {
    const $primary = this._$primary;
    const fromSizeCssPx =
      this._sizeAlong($primary.getBoundingClientRect(), this._paneAxis) / cssZoom($primary);

    this._activeSnapAnimation?.cancel();
    this._activeSnapAnimation = null;
    this._setUserValue(value);
    await this.updateComplete;

    if (behavior === 'instant' || this._reducedMotion?.matches) {
      return;
    }

    const toSizeCssPx =
      this._sizeAlong($primary.getBoundingClientRect(), this._paneAxis) / cssZoom($primary);

    if (fromSizeCssPx === toSizeCssPx) {
      return;
    }

    const property = this._paneAxis === 'inline' ? 'inlineSize' : 'blockSize';
    const animation = $primary.animate(
      [{ [property]: `${fromSizeCssPx}px` }, { [property]: `${toSizeCssPx}px` }],
      {
        duration: this._snapDuration(),
        easing: SNAP_EASING,
      },
    );

    this._activeSnapAnimation = animation;

    try {
      await animation.finished;
    } catch {
      // A newer gesture or snap call owns the final visual state.
    } finally {
      if (this._activeSnapAnimation === animation) {
        this._activeSnapAnimation = null;
      }
    }
  }

  protected _snapDuration(): number {
    const raw = getComputedStyle(this).getPropertyValue('--rc-splitter-snap-duration');

    // Themes may resolve motion tokens in seconds (`.3s`); Web Animations
    // durations are milliseconds.
    return parseCssTime(raw) ?? DEFAULT_SNAP_DURATION_MS;
  }

  protected _onPrimaryChange(_e: Event) {
    queueMicrotask(() => {
      if (this._$primaryElements.length < 2) {
        return;
      }

      this._$primaryElements.slice(1).forEach(($el) => $el.setAttribute('slot', 'secondary'));
    });
  }

  protected _onSecondaryChange(_e: Event) {
    queueMicrotask(() => {
      if (!this._$secondaryElements.length || this._$primaryElements.length) {
        return;
      }

      this._$secondaryElements.at(0)?.removeAttribute('slot');
    });
  }

  /**
   * The extent of `rect` along a logical axis. The pane axis is vertical on
   * screen in vertical text, so a physical width would measure the wrong one.
   */
  protected _sizeAlong(rect: DOMRect, axis: LogicalAxis): number {
    return physicalAxis(axis, resolveFlow(this)) === 'x' ? rect.width : rect.height;
  }

  protected _measureHostSize(axis: 'inline' | 'block'): number {
    const measuredSize = this._sizeAlong(this.getBoundingClientRect(), axis) / cssZoom(this);

    if (measuredSize > 0) {
      return Math.ceil(measuredSize);
    }

    const computedStyle = getComputedStyle(this);
    const fallbackSize = axis === 'inline' ? computedStyle.inlineSize : computedStyle.blockSize;
    const parsedFallbackSize = Number.parseFloat(fallbackSize);

    return Number.isFinite(parsedFallbackSize) ? Math.ceil(parsedFallbackSize) : 0;
  }

  protected _onResize() {
    const $el = this._$primaryElements.at(0);
    const prevStyle = this._$primary.style.getPropertyValue('display');

    // Request animation frame to prevent layout paint jank.
    globalThis.requestAnimationFrame(() => {
      // Temporarily display the first light DOM element as a direct child for measurement.
      this._$primary.style.setProperty('display', 'contents');

      const clientRect = $el?.getBoundingClientRect() ?? this.getBoundingClientRect();

      if (this.mode !== 'percent') {
        const measured =
          this.orientation === 'horizontal'
            ? // For horizontal splitters, just take the host width...
              this._measureHostSize('inline')
            : // ...otherwise try to use the first lightDOM element's auto height, and cache it
              this._initialMax ||
              Math.ceil(this._sizeAlong(clientRect, 'block') / cssZoom(this)) ||
              this._measureHostSize('block');

        // After initialization, ignore spurious zero measurements (e.g. during
        // Chromium's layout recalculation triggered by a secondary ResizeObserver
        // callback). A temporarily-zero result would clamp _value to 0 incorrectly.
        if (measured > 0 || !this._initialMax) {
          this._maxValue = measured;
        }
      } else {
        // Percentage max is always just 100%
        this._maxValue = 100.0;
      }

      if (!this._initialMax) {
        this._initialMax = this._maxValue;

        this._setValue(
          this._valueInitialized
            ? this._value
            : (this._hostValue ?? this.defaultValue ?? this._maxValue / 2),
          false,
        );
      } else if (this._hostValue !== undefined) {
        this._setValue(this._hostValue, false);
      } else {
        this._setValue(this.value, false);
      }

      // Restore previous display mode
      prevStyle
        ? this._$primary.style.setProperty('display', prevStyle)
        : this._$primary.style.removeProperty('display');
    });
  }

  connectedCallback() {
    super.connectedCallback();
    this._resizeObserver.observe(this);
  }

  disconnectedCallback(): void {
    this._resizeObserver.disconnect();
    this._activeSnapAnimation?.cancel();
    this._activeSnapAnimation = null;
    super.disconnectedCallback();
  }

  firstUpdated() {
    this._onResize();
  }

  protected updated(): void {
    this._gesture.setOptions({
      axis: physicalAxis(this._paneAxis, this._flow.flow),
      target: () => this._$separatorHandle,
    });
  }

  render() {
    // The server cannot see slotted panes, so hydrate as if there were none first.
    const hasSecondary = !this._hydration.serverView && this._$secondaryElements.length > 0;

    // The separator bar's rendered direction, which turns with the text. The
    // grip dots and resize cursor are physical, so they key off this rather
    // than the orientation attribute, which names a layout.
    const bar = renderedOrientation(
      this.orientation === 'horizontal' ? 'vertical' : 'horizontal',
      this._flow.flow,
    );

    const m = this._messages.value;
    const label = this.label ?? m.label;

    return html`
      <div
        id="primary"
        part="primary"
        aria-label=${label}
        style=${`${this._paneAxis === 'inline' ? 'inline' : 'block'}-size: ${this.valueText}`}
        ?hidden=${this.value === this._minValue}
      >
        <slot @slotchange=${this._onPrimaryChange}></slot>
      </div>

      <div id="separator" part="separator">
        ${this.collapsible && hasSecondary && !this.fixed
          ? html`<button
              id="collapse-button"
              part="collapse-button"
              aria-label=${this._isCollapsed ? m.expand(label) : m.collapse(label)}
              aria-expanded=${String(!this._isCollapsed)}
              aria-controls="primary"
              @click=${this._onCollapseButtonClick}
            >
              ${this._collapseButtonIcon}
            </button>`
          : nothing}
        <div
          id="separator-handle"
          role="separator"
          tabindex="0"
          part="separator-handle"
          aria-labelledby="primary"
          aria-controls="primary"
          aria-orientation=${bar}
          data-bar=${bar}
          aria-valuenow=${this.value}
          aria-valuetext=${this._accessibleValueText}
          aria-valuemin=${this._effectiveMin}
          aria-valuemax=${this._effectiveMax}
          @keydown=${this._onCollapseKeydown}
          ${keyNavigation(this._onKeyboardResize)}
          ?hidden=${!hasSecondary}
        ></div>
      </div>

      <aside
        id="secondary"
        part="secondary"
        ?hidden=${!hasSecondary || this.value === this._maxValue}
      >
        <slot name="secondary" @slotchange=${this._onSecondaryChange}></slot>
      </aside>
    `;
  }
}

export default RCSplitter;
