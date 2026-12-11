import type { ReactiveController, ReactiveControllerHost } from 'lit';

/** Private visibility marker used only when the native Popover API cannot open a surface. */
const POPOVER_FALLBACK_OPEN = 'data-rc-popover-fallback-open';

/** The parts of the HTML `CloseWatcher` this controller uses; TypeScript's DOM lib lacks it. */
interface CloseWatcherLike {
  onclose: (() => void) | null;
  destroy(): void;
}

type CloseWatcherConstructor = new () => CloseWatcherLike;

export interface PopoverControllerOptions {
  /** The authored or rendered element with `popover="manual"`. */
  element: HTMLElement | (() => HTMLElement | null);
  /**
   * Called when the user asks to close the open popup, such as with Android's Back button.
   * A manual popover gets no close requests of its own; this watches for them while it is open.
   */
  onCloseRequest?: () => void;
}

/**
 * Keeps a manual popover visible through the native API or a CSS fallback.
 * The caller owns open state, dismissal, focus, semantics, and positioning.
 * Its CSS must show `[data-rc-popover-fallback-open]` when native opening fails.
 */
export class PopoverController implements ReactiveController {
  private readonly _element: PopoverControllerOptions['element'];
  private readonly _onCloseRequest: PopoverControllerOptions['onCloseRequest'];
  private _current: HTMLElement | null = null;
  private _connected = false;
  private _watcher: CloseWatcherLike | null = null;

  constructor(host: ReactiveControllerHost, options: PopoverControllerOptions) {
    this._element = options.element;
    this._onCloseRequest = options.onCloseRequest;
    host.addController(this);
  }

  hostConnected(): void {
    this._connected = true;
  }

  hostDisconnected(): void {
    this._connected = false;
    this._close(this._current);
    this._current = null;
  }

  /** Synchronize visibility after the popup exists in the DOM. */
  sync(open: boolean): void {
    const element = typeof this._element === 'function' ? this._element() : this._element;

    if (element !== this._current) {
      this._close(this._current);
      this._current = element;
    }

    if (!this._connected || !element?.isConnected) {
      return;
    }

    if (!open) {
      this._close(element);

      return;
    }

    this._watch();

    if (element.hasAttribute(POPOVER_FALLBACK_OPEN)) {
      return;
    }

    try {
      if (typeof element.showPopover === 'function') {
        if (!element.matches(':popover-open')) {
          element.showPopover();
        }

        return;
      }
    } catch {
      // Missing or partially implemented Popover API: use caller's fallback CSS.
    }

    element.setAttribute(POPOVER_FALLBACK_OPEN, '');
  }

  private _watch(): void {
    const Watcher = (globalThis as { CloseWatcher?: CloseWatcherConstructor }).CloseWatcher;

    if (!this._onCloseRequest || this._watcher || !Watcher) {
      return;
    }

    try {
      const watcher = new Watcher();

      watcher.onclose = () => {
        // A close request destroys the watcher; a later open needs a new one.
        if (this._watcher === watcher) {
          this._watcher = null;
        }

        this._onCloseRequest?.();
      };

      this._watcher = watcher;
    } catch {
      // Opened outside an active document: callers keep their own Escape handling.
    }
  }

  private _close(element: HTMLElement | null): void {
    const watcher = this._watcher;

    this._watcher = null;
    watcher?.destroy();

    if (!element) {
      return;
    }

    element.removeAttribute(POPOVER_FALLBACK_OPEN);

    try {
      if (typeof element.hidePopover === 'function' && element.matches(':popover-open')) {
        element.hidePopover();
      }
    } catch {
      // Disconnected, already closed, or partially implemented native popover.
    }
  }
}
