import type { ReactiveController, ReactiveControllerHost } from 'lit';

import { ControllerEffects } from './ControllerEffects.js';
import { cssZoom } from './cssZoom.js';
import { DragGestureController, type DragGestureDetail } from './DragGestureController.js';
import { isPhysicalReversed, resolveFlow } from './flow.js';
import { resolveMessages } from './messages.js';
import { observeLocale } from './observeLocale.js';

export type ResizeDirection = 'none' | 'both' | 'horizontal' | 'vertical';

type ResizeEdge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export type ResizeOrigin =
  | ''
  | 'top'
  | 'right'
  | 'bottom'
  | 'left'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

export interface ResizeLifecycleDetail {
  edge: ResizeEdge;
  inputType: 'pointer' | 'keyboard';
  startWidth: number;
  startHeight: number;
  width: number;
  height: number;
  deltaX: number;
  deltaY: number;
  /** Recent horizontal pointer velocity in pixels per second. */
  velocityX: number;
  /** Recent vertical pointer velocity in pixels per second. */
  velocityY: number;
}

export interface ResizeOptions {
  /** The element to resize. Its `width` / `height` (and `left` / `top` for opposite edges) styles are updated. */
  target: Element;
  /** Which edges are resizable, mirroring CSS `resize` values. Defaults to `'none'`. */
  direction?: ResizeDirection;
  /** Custom resize handle element. If omitted, edge detection on `target` is used. */
  handle?: Element | null;
  /** Origin used for an explicit handle, or to constrain edge hit-testing. Empty preserves free edge detection. */
  origin?: ResizeOrigin;
  /** Edge hit-test thickness in px (straddles the edge, inside + outside). Defaults to `8`. */
  threshold?: number;
  /** Bounds constraint. Defaults to `'viewport'`. */
  bounds?: 'viewport' | 'parent' | Element;
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
  /** Keyboard arrow-key step in px. Shift multiplies by 10. Defaults to `4`. */
  step?: number;
  disabled?: boolean;
  onResizeStart?: (detail: ResizeLifecycleDetail) => void;
  onResize?: (detail: ResizeLifecycleDetail) => void;
  onResizeEnd?: (detail: ResizeLifecycleDetail) => void;
  /** Text overrides for the injected resize grip. */
  messages?: Partial<ResizeMessages>;
}

/** Text of the resize grip injected when no `handle` is given. */
export interface ResizeMessages {
  /** Accessible name of the resize grip. */
  grip: string;
}

export const DEFAULT_RESIZE_MESSAGES: Readonly<ResizeMessages> = Object.freeze({
  grip: 'Resize',
});

/**
 * Pins position and size as explicit border-box pixel values.
 *
 * Useful before any programmatic or drag-driven layout change so that:
 * - UA centering styles (`inset:0; margin:auto` on `<dialog>`) don't fight
 *   explicit left/top changes.
 * - Changing width/height alone doesn't redistribute auto-margins and shift
 *   the element.
 * - box-sizing is known, so a subsequent `style.width = rect.width` is a
 *   no-op visually.
 *
 * `ResizeController` calls this once per gesture; callers that mutate an
 * element's position/size outside of an active resize gesture (e.g. a
 * bottom sheet snapping to a point before the user has ever dragged it)
 * should call it too, so the same box-model assumptions hold either way.
 */
export function pinElementBox(target: HTMLElement): DOMRect {
  const rect = target.getBoundingClientRect();
  const offsetParent = target.offsetParent as HTMLElement | null;
  const zoom = cssZoom(target);

  // Viewport coordinates need conversion to local CSS pixels. Client borders
  // and scroll offsets are already local CSS pixels and must stay unscaled.
  const localLeft = offsetParent
    ? (rect.left - offsetParent.getBoundingClientRect().left) / zoom -
      offsetParent.clientLeft +
      offsetParent.scrollLeft
    : rect.left / zoom;
  const localTop = offsetParent
    ? (rect.top - offsetParent.getBoundingClientRect().top) / zoom -
      offsetParent.clientTop +
      offsetParent.scrollTop
    : rect.top / zoom;

  if (getComputedStyle(target).position === 'static') {
    target.style.position = 'fixed';
  }

  target.style.translate = 'none';
  target.style.inset = 'auto';
  target.style.margin = '0';
  target.style.boxSizing = 'border-box';
  target.style.left = `${localLeft}px`;
  target.style.top = `${localTop}px`;
  target.style.width = `${rect.width / zoom}px`;
  target.style.height = `${rect.height / zoom}px`;

  return rect;
}

/**
 * Makes an element resizable via pointer (edge detection) and keyboard.
 *
 * Supports all 8 resize handles (n, s, e, w, ne, nw, se, sw) depending on
 * the configured `direction`. Opposite-edge resizes (w / n / nw / ne / sw)
 * anchor the far corner and mutate `left` / `top` accordingly, mirroring
 * OS-windowed resize semantics.
 *
 * On resize start the element's position and size are pinned as explicit
 * `border-box` pixel values so UA centering styles (e.g. `inset:0; margin:auto`
 * on `<dialog>`) cannot fight the resize calculations.
 */
export class ResizeController implements ReactiveController {
  private _opts: Required<
    Omit<
      ResizeOptions,
      | 'handle'
      | 'bounds'
      | 'maxWidth'
      | 'maxHeight'
      | 'onResizeStart'
      | 'onResize'
      | 'onResizeEnd'
      | 'messages'
    >
  > &
    Pick<
      ResizeOptions,
      | 'handle'
      | 'bounds'
      | 'maxWidth'
      | 'maxHeight'
      | 'onResizeStart'
      | 'onResize'
      | 'onResizeEnd'
      | 'messages'
    >;

  private _resizing: ResizeEdge | null = null;
  /**
   * The gesture's start size and position, in the target's own CSS pixels:
   * what its style lengths take, before its effective zoom.
   */
  private _startW = 0;
  private _startH = 0;
  private _startLeft = 0;
  private _startTop = 0;
  /** The target's effective CSS zoom for the current gesture. */
  private _zoom = 1;
  private _lastDeltaX = 0;
  private _lastDeltaY = 0;
  private _velocityX = 0;
  private _velocityY = 0;
  private _pendingEdge: ResizeEdge | null = null;

  // Effective minimums for the current resize gesture — the larger of the JS
  // option and the element's computed CSS min-width/min-height. Computed once
  // at pointer-down so the browser's enforcement of CSS min-width doesn't
  // cause the opposite edge (left/top) to drift when the JS minimum is smaller.
  private _effectiveMinW = 0;
  private _effectiveMinH = 0;

  // Effective maximums for the current resize gesture — the smaller of the JS
  // option and the element's computed CSS max-width/max-height (e.g. a themed
  // `max-block-size`). Without this, dragging past a CSS-only max clips the
  // rendered box while the JS math keeps moving the pinned edge, making the
  // whole element appear to slide rather than clamp.
  private _effectiveMaxW = Infinity;
  private _effectiveMaxH = Infinity;

  private _cornerBtn: HTMLButtonElement | null = null;
  private _cornerObserver: MutationObserver | null = null;
  private readonly _handleEffects = new Map<Element, ControllerEffects>();
  private _targetEffects: ControllerEffects | null = null;
  private _positionEffects: ControllerEffects | null = null;
  private _flowEffects: ControllerEffects | null = null;
  private _connected = false;
  private _disposed = false;

  // The grip's corner and cursors are physical, derived from the flow. A dir
  // flip fires no event, so it is observed. A writing-mode change is not
  // observable at all (ResizeObserver compares logical sizes, which a
  // logically sized target keeps), so the styles are also re-derived when a
  // pointer enters or the grip takes focus, before either can be used.
  private readonly _onFlowInteraction = (): void => this._syncFlowStyles();

  private readonly _onPointerMove: (e: PointerEvent) => void;
  private readonly _gesture: DragGestureController;
  private readonly _onPointerLeave: (e: PointerEvent) => void;
  private readonly _onKeyDown: (e: KeyboardEvent) => void;
  private readonly _host: ReactiveControllerHost;

  constructor(host: ReactiveControllerHost, options: ResizeOptions) {
    this._host = host;

    this._opts = {
      direction: 'none',
      threshold: 8,
      step: 4,
      disabled: false,
      minWidth: 100,
      minHeight: 60,
      handle: null,
      origin: '',
      bounds: 'viewport',
      ...options,
    };

    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerLeave = this._handlePointerLeave.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);

    this._gesture = new DragGestureController(host, {
      target: () => this._handle() ?? this._target(),
      // A resize starts only after the pointer moves past the activation
      // distance, like Android's touch slop, so a tap on a handle that is
      // also a button stays a click and doesn't resize and settle first.
      activation: 'axis',
      capture: true,
      stopPropagation: true,
      canStart: (event) => this._canStartGesture(event),
      onStart: (detail) => this._startGestureResize(detail),
      onMove: (detail) => this._moveGestureResize(detail),
      onEnd: (detail) => this._endGestureResize(detail),
      onCancel: () => this._cancelResize(),
    });

    host.addController(this);
  }

  /** Reconfigures resize behavior, replacing bindings when the handle or target changes. */
  setOptions(next: Partial<ResizeOptions>): void {
    if (this._disposed) {
      return;
    }

    const previousTarget = this._opts.target;
    const previousHandle = this._opts.handle;
    const wasEnabled = this._opts.direction !== 'none';
    const wasConnected = this._connected;
    const bindingChanges =
      (next.target !== undefined && next.target !== previousTarget) ||
      (next.handle !== undefined && next.handle !== previousHandle) ||
      (next.direction !== undefined && (next.direction !== 'none') !== wasEnabled);

    if (wasConnected && bindingChanges) {
      this.hostDisconnected();
    }

    Object.assign(this._opts, next);
    this._gesture.setOptions({ target: () => this._handle() ?? this._target() });

    if (wasConnected && bindingChanges) {
      this.hostConnected();
    } else if (wasConnected) {
      this._syncFlowStyles();
    }
  }

  hostConnected(): void {
    if (this._disposed || this._connected) {
      return;
    }

    this._connected = true;

    if (this._opts.direction === 'none') {
      return;
    }

    this._observeFlow();

    if (this._opts.handle) {
      this._attachToHandle(this._opts.handle);

      return;
    }

    const target = this._target();

    this._targetEffects = new ControllerEffects();
    this._targetEffects.listen(target, 'pointermove', this._onPointerMove as EventListener);
    this._targetEffects.listen(target, 'pointerleave', this._onPointerLeave as EventListener);
    this._injectCornerButton();
  }

  hostDisconnected(): void {
    this._connected = false;
    this._unobserveFlow();

    if (this._opts.handle) {
      this._detachFromHandle(this._opts.handle);
    }

    this._removeCornerButton();
    this._targetEffects?.dispose();
    this._targetEffects = null;
    this._positionEffects?.dispose();
    this._positionEffects = null;
  }

  /**
   * Detaches every listener, injected grip, and handle style, then removes
   * the controller (and its gesture) from the host for good. Use it to
   * replace a controller when resize options change after setup.
   */
  dispose(): void {
    if (this._disposed) {
      return;
    }

    this._disposed = true;
    this._gesture.dispose();
    this._cancelResize();
    this.hostDisconnected();
    this._host.removeController(this);
  }

  private _target(): HTMLElement {
    return this._opts.target as HTMLElement;
  }

  private _handle(): HTMLElement | null {
    return this._opts.handle as HTMLElement | null;
  }

  private _attachToHandle(handle: Element | null | undefined): void {
    if (!handle || this._opts.direction === 'none' || this._handleEffects.has(handle)) {
      return;
    }

    const effects = new ControllerEffects();

    effects.listen(handle, 'keydown', this._onKeyDown as EventListener);
    effects.setStyle(handle as HTMLElement, 'cursor', this._edgeCursor(this._handleEdge()));
    effects.setStyle(handle as HTMLElement, 'touch-action', 'none');

    if (!handle.hasAttribute('tabindex')) {
      effects.setAttribute(handle, 'tabindex', '0');
    }

    this._handleEffects.set(handle, effects);
  }

  private _observeFlow(): void {
    if (this._flowEffects) {
      return;
    }

    const effects = new ControllerEffects();

    effects.add(observeLocale(this._onFlowInteraction, this._target()));
    effects.listen(this._handle() ?? this._target(), 'pointerenter', this._onFlowInteraction);
    this._flowEffects = effects;
  }

  private _unobserveFlow(): void {
    this._flowEffects?.dispose();
    this._flowEffects = null;
  }

  /** Re-places the resize grip and re-derives handle cursors from the current flow. */
  private _syncFlowStyles(): void {
    // Mid-gesture the edge is fixed; the next gesture picks the new flow up.
    if (this._resizing) {
      return;
    }

    const handle = this._handle();

    if (handle) {
      this._handleEffects
        .get(handle)
        ?.setStyle(handle, 'cursor', this._edgeCursor(this._handleEdge()));
    }

    if (this._cornerBtn) {
      this._placeCornerButton(this._cornerBtn);
      this._labelCornerButton(this._cornerBtn);
    }
  }

  private _detachFromHandle(handle: Element | null | undefined): void {
    if (!handle) {
      return;
    }

    this._handleEffects.get(handle)?.dispose();
    this._handleEffects.delete(handle);
  }

  private _injectCornerButton(): void {
    if (this._opts.handle) {
      return;
    }

    const target = this._target();

    if (getComputedStyle(target).position === 'static') {
      this._positionEffects = new ControllerEffects();
      this._positionEffects.setStyle(target, 'position', 'relative');
    }

    const btn = document.createElement('button');

    btn.setAttribute('data-rc-resize-corner', '');
    btn.type = 'button';

    Object.assign(btn.style, {
      position: 'absolute',
      padding: '0',
      border: 'none',
      background: 'transparent',
      // Drawn inside, so a target that clips its overflow still shows the focus ring.
      outlineOffset: '-2px',
      zIndex: '1',
    });

    this._placeCornerButton(btn);
    this._labelCornerButton(btn);

    btn.addEventListener('keydown', this._onKeyDown as EventListener);
    btn.addEventListener('focus', this._onFlowInteraction);
    this._targetEffects?.append(target, btn);
    this._cornerBtn = btn;

    // A DOM morph against the author's markup removes the injected grip, and content added
    // later would follow it. Keep it last in the tab order, but never move it while focused.
    this._cornerObserver ??= new MutationObserver(() => {
      const grip = this._cornerBtn;

      if (!grip || !this._connected) {
        return;
      }

      const $target = this._target();

      if (!grip.isConnected || ($target.lastElementChild !== grip && !grip.matches(':focus'))) {
        $target.append(grip);
      }
    });

    this._cornerObserver.observe(target, { childList: true });
  }

  /**
   * Puts the grip on the edge or corner that `origin` resizes from. Without an origin it goes
   * to the end corner, where browsers put the native resize grip: bottom-left in RTL and in
   * vertical-rl.
   */
  private _placeCornerButton(btn: HTMLButtonElement): void {
    const { x, y } = this._endEdges();
    const edge = this._edgeForOrigin(this._opts.origin) ?? `${y}${x}`;
    const onBlockEdge = edge === 'n' || edge === 's';
    const onInlineEdge = edge === 'e' || edge === 'w';

    // Along a single edge, zero insets on both sides and auto margins center it.
    Object.assign(btn.style, {
      width: onBlockEdge ? '48px' : '12px',
      height: onInlineEdge ? '48px' : '12px',
      top: edge.includes('n') || onInlineEdge ? '0' : '',
      bottom: edge.includes('s') || onInlineEdge ? '0' : '',
      left: edge.includes('w') || onBlockEdge ? '0' : '',
      right: edge.includes('e') || onBlockEdge ? '0' : '',
      margin: onBlockEdge ? '0 auto' : onInlineEdge ? 'auto 0' : '0',
      cursor: this._cornerCursor(),
    });
  }

  /** Names the grip in the target's locale; the flow observer re-runs it when `lang` changes. */
  private _labelCornerButton(btn: HTMLButtonElement): void {
    const { grip } = resolveMessages(
      this._target(),
      'resize',
      DEFAULT_RESIZE_MESSAGES,
      this._opts.messages,
    );

    if (btn.getAttribute('aria-label') !== grip) {
      btn.setAttribute('aria-label', grip);
    }
  }

  private _removeCornerButton(): void {
    this._cornerObserver?.disconnect();

    if (!this._cornerBtn) {
      return;
    }

    this._cornerBtn.removeEventListener('keydown', this._onKeyDown as EventListener);
    this._cornerBtn.removeEventListener('focus', this._onFlowInteraction);
    this._cornerBtn.remove();
    this._cornerBtn = null;
  }

  private _cornerCursor(): string {
    switch (this._opts.direction) {
      case 'both':
        return this._edgeCursor(this._handleEdge());
      case 'horizontal':
        return 'ew-resize';
      case 'vertical':
        return 'ns-resize';
      default:
        return 'default';
    }
  }

  private _edgeCursor(edge: ResizeEdge): string {
    const map: Record<ResizeEdge, string> = {
      n: 'n-resize',
      s: 's-resize',
      e: 'e-resize',
      w: 'w-resize',
      ne: 'ne-resize',
      nw: 'nw-resize',
      se: 'se-resize',
      sw: 'sw-resize',
    };

    return map[edge];
  }

  private _handleEdge(): ResizeEdge {
    return this._edgeForOrigin(this._opts.origin) ?? this._defaultHandleEdge();
  }

  /**
   * The physical edges at the target's end corner, where a resize grip and
   * keyboard resizing act by default: right and bottom in LTR, left in RTL
   * and in vertical-rl, top where the inline axis runs bottom to top.
   */
  private _endEdges(): { x: 'e' | 'w'; y: 's' | 'n' } {
    const flow = resolveFlow(this._target());

    return {
      x: isPhysicalReversed('x', flow) ? 'w' : 'e',
      y: isPhysicalReversed('y', flow) ? 'n' : 's',
    };
  }

  private _defaultHandleEdge(): ResizeEdge {
    const { x, y } = this._endEdges();

    switch (this._opts.direction) {
      case 'horizontal':
        return x;
      case 'vertical':
        return y;
      default:
        return `${y}${x}`;
    }
  }

  private _edgeForOrigin(origin: ResizeOrigin): ResizeEdge | null {
    if (!origin) {
      return null;
    }

    const hasTop = origin.includes('top');
    const hasBottom = origin.includes('bottom');
    const hasLeft = origin.includes('left');
    const hasRight = origin.includes('right');

    if (this._opts.direction === 'vertical') {
      if (hasTop) {
        return 'n';
      }

      if (hasBottom) {
        return 's';
      }

      return null;
    }

    if (this._opts.direction === 'horizontal') {
      if (hasLeft) {
        return 'w';
      }

      if (hasRight) {
        return 'e';
      }

      return null;
    }

    if (this._opts.direction === 'both') {
      if (hasTop && hasLeft) {
        return 'nw';
      }

      if (hasTop && hasRight) {
        return 'ne';
      }

      if (hasBottom && hasLeft) {
        return 'sw';
      }

      if (hasBottom && hasRight) {
        return 'se';
      }

      if (hasTop) {
        return 'n';
      }

      if (hasBottom) {
        return 's';
      }

      if (hasLeft) {
        return 'w';
      }

      if (hasRight) {
        return 'e';
      }
    }

    return null;
  }

  private _edgeAllowsPointer(edge: ResizeEdge, e: PointerEvent): boolean {
    const { threshold } = this._opts;
    const rect = this._target().getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    const nearRight = x >= rect.right - threshold && x <= rect.right + threshold;
    const nearLeft = x >= rect.left - threshold && x <= rect.left + threshold;
    const nearBottom = y >= rect.bottom - threshold && y <= rect.bottom + threshold;
    const nearTop = y >= rect.top - threshold && y <= rect.top + threshold;
    const inHoriz = x >= rect.left && x <= rect.right;
    const inVert = y >= rect.top && y <= rect.bottom;

    switch (edge) {
      case 'n':
        return nearTop && inHoriz;
      case 's':
        return nearBottom && inHoriz;
      case 'e':
        return nearRight && inVert;
      case 'w':
        return nearLeft && inVert;
      case 'ne':
        return nearTop && nearRight;
      case 'nw':
        return nearTop && nearLeft;
      case 'se':
        return nearBottom && nearRight;
      case 'sw':
        return nearBottom && nearLeft;
    }
  }

  private _detectEdge(e: PointerEvent): ResizeEdge | null {
    const { direction, threshold } = this._opts;

    if (direction === 'none') {
      return null;
    }

    const originEdge = this._edgeForOrigin(this._opts.origin);

    if (originEdge) {
      return this._edgeAllowsPointer(originEdge, e) ? originEdge : null;
    }

    const rect = this._target().getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;

    // Each "near" flag straddles the edge: threshold px inside AND outside.
    // Perpendicular extent guards prevent the modal <dialog> backdrop (which
    // routes all pointermove events to the dialog) from triggering resize
    // anywhere in the viewport below/right/above/left of the dialog.
    const nearRight = x >= rect.right - threshold && x <= rect.right + threshold;
    const nearLeft = x >= rect.left - threshold && x <= rect.left + threshold;
    const nearBottom = y >= rect.bottom - threshold && y <= rect.bottom + threshold;
    const nearTop = y >= rect.top - threshold && y <= rect.top + threshold;
    const inHoriz = x >= rect.left && x <= rect.right;
    const inVert = y >= rect.top && y <= rect.bottom;

    if (direction === 'both') {
      // Corners take priority; their two-axis proximity is self-constraining.
      if (nearRight && nearBottom) {
        return 'se';
      }

      if (nearLeft && nearBottom) {
        return 'sw';
      }

      if (nearRight && nearTop) {
        return 'ne';
      }

      if (nearLeft && nearTop) {
        return 'nw';
      }

      if (nearRight && inVert) {
        return 'e';
      }

      if (nearLeft && inVert) {
        return 'w';
      }

      if (nearBottom && inHoriz) {
        return 's';
      }

      if (nearTop && inHoriz) {
        return 'n';
      }
    }

    if (direction === 'horizontal') {
      if (nearRight && inVert) {
        return 'e';
      }

      if (nearLeft && inVert) {
        return 'w';
      }
    }

    if (direction === 'vertical') {
      if (nearBottom && inHoriz) {
        return 's';
      }

      if (nearTop && inHoriz) {
        return 'n';
      }
    }

    return null;
  }

  private _pinPosition(target: HTMLElement): DOMRect {
    return pinElementBox(target);
  }

  private _canStartGesture(event: PointerEvent): boolean {
    if (this._opts.disabled || this._opts.direction === 'none') {
      return false;
    }

    const handle = this._handle();
    const edge = handle ? this._handleEdge() : this._detectEdge(event);

    this._pendingEdge = edge;

    return edge !== null;
  }

  private _startGestureResize(_detail: DragGestureDetail): void {
    if (!this._pendingEdge) {
      return;
    }

    this._velocityX = 0;
    this._velocityY = 0;
    this._startResize(this._pendingEdge);
  }

  private _moveGestureResize(detail: DragGestureDetail): void {
    if (!this._resizing) {
      return;
    }

    this._lastDeltaX = detail.deltaX;
    this._lastDeltaY = detail.deltaY;
    this._velocityX = detail.velocityX;
    this._velocityY = detail.velocityY;
    this._applyDelta(this._resizing, detail.deltaX / this._zoom, detail.deltaY / this._zoom);
    this._opts.onResize?.(this._lifecycleDetail('pointer'));
  }

  private _endGestureResize(detail: DragGestureDetail): void {
    this._velocityX = detail.velocityX;
    this._velocityY = detail.velocityY;
    this._finishResize('pointer');
  }

  private _startResize(edge: ResizeEdge): void {
    this._positionEffects?.abandon();
    this._positionEffects = null;

    const target = this._target();

    this._pinPosition(target);
    this._zoom = cssZoom(target);
    this._startW = Number.parseFloat(target.style.width);
    this._startH = Number.parseFloat(target.style.height);
    // pinElementBox writes coordinates in the target's actual containing
    // block. Keep subsequent pointer deltas in that same coordinate space;
    // DOMRect left/top are viewport-relative and would reintroduce the
    // ancestor offset on the first move.
    this._startLeft = Number.parseFloat(target.style.left);
    this._startTop = Number.parseFloat(target.style.top);
    this._lastDeltaX = 0;
    this._lastDeltaY = 0;
    this._resizing = edge;

    this._computeEffectiveExtents(target);
    this._opts.onResizeStart?.(this._lifecycleDetail('pointer'));
  }

  /**
   * Computed once per resize gesture (pointer-down or keyboard step) so the
   * browser's enforcement of CSS min/max-width/height doesn't fight the JS
   * math — otherwise a CSS-only max (e.g. a themed `max-block-size`) clips
   * the rendered box while the pinned edge keeps moving, making the whole
   * element appear to slide once dragged past its extent.
   */
  private _computeEffectiveExtents(target: HTMLElement): void {
    const cs = getComputedStyle(target);

    this._effectiveMinW = Math.max(this._opts.minWidth, parseFloat(cs.minWidth) || 0);
    this._effectiveMinH = Math.max(this._opts.minHeight, parseFloat(cs.minHeight) || 0);

    this._effectiveMaxW = Math.min(
      this._opts.maxWidth ?? Infinity,
      parseFloat(cs.maxWidth) || Infinity,
    );

    this._effectiveMaxH = Math.min(
      this._opts.maxHeight ?? Infinity,
      parseFloat(cs.maxHeight) || Infinity,
    );
  }

  private _lifecycleDetail(inputType: 'pointer' | 'keyboard'): ResizeLifecycleDetail {
    const target = this._target();

    return {
      edge: this._resizing ?? this._handleEdge(),
      inputType,
      startWidth: this._startW * this._zoom,
      startHeight: this._startH * this._zoom,
      width: target.getBoundingClientRect().width,
      height: target.getBoundingClientRect().height,
      deltaX: this._lastDeltaX,
      deltaY: this._lastDeltaY,
      velocityX: inputType === 'pointer' ? this._velocityX : 0,
      velocityY: inputType === 'pointer' ? this._velocityY : 0,
    };
  }

  private _handlePointerMove(e: PointerEvent): void {
    if (this._resizing) {
      return;
    }

    // Cursor hint when not actively resizing.
    if (this._opts.handle) {
      return;
    }

    const edge = this._detectEdge(e);
    const target = this._target();

    this._targetEffects?.setStyle(target, 'cursor', edge ? this._edgeCursor(edge) : '');
  }

  private _finishResize(inputType: 'pointer' | 'keyboard'): void {
    if (!this._resizing) {
      return;
    }

    const detail = this._lifecycleDetail(inputType);

    this._resizing = null;
    this._pendingEdge = null;
    this._opts.onResizeEnd?.(detail);
  }

  private _cancelResize(): void {
    this._resizing = null;
    this._pendingEdge = null;
  }

  private _handlePointerLeave(_e: PointerEvent): void {
    if (!this._resizing) {
      this._targetEffects?.setStyle(this._target(), 'cursor', '');
    }
  }

  private _handleKeyDown(e: KeyboardEvent): void {
    if (this._opts.disabled || this._opts.direction === 'none') {
      return;
    }

    const { direction } = this._opts;
    const isHoriz = e.key === 'ArrowRight' || e.key === 'ArrowLeft';
    const isVert = e.key === 'ArrowDown' || e.key === 'ArrowUp';

    if (isHoriz && direction === 'vertical') {
      return;
    }

    if (isVert && direction === 'horizontal') {
      return;
    }

    if (!isHoriz && !isVert) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const target = this._target();

    // Pin on first keyboard resize so auto-margins don't fight explicit sizes.
    this._positionEffects?.abandon();
    this._positionEffects = null;

    this._pinPosition(target);

    const edge = this._keyboardEdge(e.key);

    if (!edge) {
      return;
    }

    this._resizing = edge;
    this._zoom = cssZoom(target);
    this._startW = Number.parseFloat(target.style.width);
    this._startH = Number.parseFloat(target.style.height);
    this._startLeft = Number.parseFloat(target.style.left);
    this._startTop = Number.parseFloat(target.style.top);

    const step = e.shiftKey ? this._opts.step * 10 : this._opts.step;

    this._computeEffectiveExtents(target);

    const dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0;
    const dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0;

    this._lastDeltaX = dx;
    this._lastDeltaY = dy;
    this._applyDelta(edge, dx, dy);
    this._opts.onResize?.(this._lifecycleDetail('keyboard'));
    this._finishResize('keyboard');
  }

  private _keyboardEdge(key: string): ResizeEdge | null {
    const originEdge = this._edgeForOrigin(this._opts.origin);

    if (originEdge) {
      return originEdge;
    }

    const { x, y } = this._endEdges();

    if (key === 'ArrowRight' || key === 'ArrowLeft') {
      return this._opts.direction === 'both' || this._opts.direction === 'horizontal' ? x : null;
    }

    if (key === 'ArrowDown' || key === 'ArrowUp') {
      return this._opts.direction === 'both' || this._opts.direction === 'vertical' ? y : null;
    }

    return null;
  }

  private _applyDelta(edge: ResizeEdge, dx: number, dy: number): void {
    const target = this._target();
    const [minL, minT, maxR, maxB] = this._boundsRect().map((value) => value / this._zoom);
    const minW = this._effectiveMinW;
    const minH = this._effectiveMinH;
    const maxW = this._effectiveMaxW;
    const maxH = this._effectiveMaxH;

    if (edge === 'e' || edge === 'se' || edge === 'ne') {
      const boundedMaxW = Math.min(maxW, maxR - this._startLeft);

      target.style.width = `${Math.min(Math.max(this._startW + dx, minW), boundedMaxW)}px`;
    }

    if (edge === 'w' || edge === 'sw' || edge === 'nw') {
      const rightFixed = this._startLeft + this._startW;
      const newLeft = Math.min(
        Math.max(this._startLeft + dx, minL, rightFixed - maxW),
        rightFixed - minW,
      );

      target.style.left = `${newLeft}px`;
      target.style.width = `${rightFixed - newLeft}px`;
    }

    if (edge === 's' || edge === 'se' || edge === 'sw') {
      const boundedMaxH = Math.min(maxH, maxB - this._startTop);

      target.style.height = `${Math.min(Math.max(this._startH + dy, minH), boundedMaxH)}px`;
    }

    if (edge === 'n' || edge === 'ne' || edge === 'nw') {
      const bottomFixed = this._startTop + this._startH;
      const newTop = Math.min(
        Math.max(this._startTop + dy, minT, bottomFixed - maxH),
        bottomFixed - minH,
      );

      target.style.top = `${newTop}px`;
      target.style.height = `${bottomFixed - newTop}px`;
    }
  }

  private _boundsRect(): [number, number, number, number] {
    const { bounds } = this._opts;

    if (!bounds || bounds === 'viewport') {
      return [0, 0, window.innerWidth, window.innerHeight];
    }

    if (bounds === 'parent') {
      const parent = (this._opts.target as HTMLElement).parentElement;

      if (!parent) {
        return [0, 0, window.innerWidth, window.innerHeight];
      }

      const r = parent.getBoundingClientRect();

      return [r.left, r.top, r.right, r.bottom];
    }

    const r = (bounds as Element).getBoundingClientRect();

    return [r.left, r.top, r.right, r.bottom];
  }
}
