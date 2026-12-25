import { LitElement, html, nothing } from 'lit';
import type { PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';

import { MessagesController } from '@rcarls/rc-common';

import snackbarStyles from './rc-snackbar.styles.js';

declare global {
  interface HTMLElementTagNameMap {
    'rc-snackbar': RCSnackbar;
  }

  interface HTMLElementEventMap {
    'rc-snackbar-action': CustomEvent<RCSnackbarActionDetail>;
    'rc-snackbar-close': CustomEvent<RCSnackbarCloseDetail>;
  }
}

/** Built-in text of `rc-snackbar`. */
export interface RCSnackbarMessages {
  /** Accessible name of the dismiss button. */
  dismiss: string;
}

export const DEFAULT_SNACKBAR_MESSAGES: Readonly<RCSnackbarMessages> = Object.freeze({
  dismiss: 'Dismiss',
});

declare module '@rcarls/rc-common' {
  interface RCMessageCatalog {
    'rc-snackbar': RCSnackbarMessages;
  }
}

/** Snackbar queue behavior when `show()` is called while open. */
export type RCSnackbarQueuePolicy = 'queue' | 'replace';

/** Close reasons surfaced by `rc-snackbar-close`. */
export type RCSnackbarCloseReason = 'action' | 'dismiss' | 'api' | 'timeout' | 'replace' | 'clear';

/** Options accepted by `show()`. */
export interface RCSnackbarShowOptions {
  /** Message text to announce. */
  message: string;
  /** Optional action button label. */
  actionLabel?: string;
  /** Auto-close duration in milliseconds. */
  duration?: number;
}

/** Detail payload for `rc-snackbar-action`. */
export interface RCSnackbarActionDetail {
  /** Message that was visible when the action was activated. */
  message: string;
}

/** Detail payload for `rc-snackbar-close`. */
export interface RCSnackbarCloseDetail {
  /** Close reason. */
  reason: RCSnackbarCloseReason;
  /** Message that closed. */
  message: string;
}

/**
 * Snackbar live-region host for brief status messages and optional actions. Every message has a
 * dismiss button.
 *
 * The dismiss button's name follows the element's own `lang`, else `<html lang>`: per element
 * through `messages`, or for every snackbar through `registerMessages()` from
 * `@rcarls/rc-common` under `rc-snackbar`.
 *
 * Fades and slides in from the block-end edge it's anchored to through CSS
 * alone (`@starting-style` plus a discrete `display` transition), using the
 * shared `--rc-motion-effects-*`/`--rc-motion-spatial-*` tokens.
 * `show()`/`close()` stay synchronous; nothing waits on the transition
 * finishing.
 *
 * @see {@link https://richardcarls.github.io/rc-webcomponents/components/rc-snackbar rc-snackbar docs}
 *
 * @fires rc-snackbar-action - Fired when the action button is activated.
 * @fires rc-snackbar-close - Fired after a visible snackbar closes.
 *
 * @csspart surface - Snackbar surface.
 * @csspart status - Live region around the message and action.
 * @csspart message - Message text.
 * @csspart action - Optional action button.
 * @csspart dismiss - Button that closes the message.
 * @csspart dismiss-icon - Decorative close icon inside the dismiss button.
 *
 * @attr open - Whether a snackbar is currently visible. Host writes are silent.
 * @attr default-open - Initial visible state for uncontrolled usage.
 * @attr message - Visible snackbar message.
 * @attr action-label - Optional action button label.
 * @attr duration - Auto-close duration in milliseconds. The timer stops while the pointer is
 *   over the snackbar or focus is inside it, and starts over when they leave.
 * @attr queue-policy - `queue` appends while open; `replace` closes the current message.
 *
 * @cssprop [--rc-snackbar-inset-inline=1rem] - Inline-axis inset from the viewport edge.
 * @cssprop [--rc-snackbar-inset-block-end=1rem] - Block-end inset from the viewport edge, before
 *   the safe-area inset.
 * @cssprop [--rc-snackbar-z-index=1000] - Stacking order.
 * @cssprop [--rc-snackbar-gap=0.5rem] - Gap between the message and buttons.
 * @cssprop [--rc-snackbar-min-block-size=3rem] - Minimum surface block size.
 * @cssprop [--rc-snackbar-max-inline-size=30rem] - Maximum surface inline size.
 * @cssprop [--rc-snackbar-padding-block=0.5rem] - Surface block-axis padding.
 * @cssprop [--rc-snackbar-padding-inline=1rem] - Surface inline-axis padding.
 * @cssprop [--rc-snackbar-border=1px solid CanvasText] - Surface border.
 * @cssprop [--rc-snackbar-radius=0] - Surface border radius.
 * @cssprop [--rc-snackbar-bg=Canvas] - Surface background.
 * @cssprop [--rc-snackbar-color=CanvasText] - Surface text color.
 * @cssprop [--rc-snackbar-shadow=none] - Surface box shadow.
 * @cssprop [--rc-snackbar-action-border] - Action button border; defers to native button
 *   border when unset.
 * @cssprop [--rc-snackbar-action-radius] - Action button border radius; defers to native button
 *   radius when unset.
 * @cssprop [--rc-snackbar-action-padding-block] - Action button block-axis padding; defers to
 *   native button padding when unset.
 * @cssprop [--rc-snackbar-action-padding-inline] - Action button inline-axis padding; defers to
 *   native button padding when unset.
 * @cssprop [--rc-snackbar-action-bg] - Action button background; defers to native button
 *   background when unset.
 * @cssprop [--rc-snackbar-action-color] - Action button text color; defers to native button
 *   color when unset.
 * @cssprop [--rc-snackbar-action-font] - Action button font shorthand; defers to native button
 *   font when unset.
 * @cssprop {<length>} [--rc-snackbar-dismiss-icon-size=1.25rem] - Dismiss icon size.
 * @cssprop [--rc-snackbar-focus-ring] - Button focus outline; defers to native focus
 *   styling when unset.
 * @cssprop [--rc-snackbar-focus-ring-offset] - Button focus outline offset; defers to
 *   native focus styling when unset.
 */
export class RCSnackbar extends LitElement {
  static override styles = snackbarStyles;

  private _queue: RCSnackbarShowOptions[] = [];
  private _timer: number | undefined;
  private _lastMessage = '';

  // The auto-close timer only runs while the pointer and focus are both outside the snackbar, and
  // starts over when they leave, so nobody loses a message they are using (WCAG 2.2.1).
  private _currentDuration = 0;
  private _pointerInside = false;
  private _focusInside = false;

  /** Where focus was before it entered the snackbar, or when the message appeared. */
  private _$returnTarget: HTMLElement | null = null;
  /** Whether the message closed with focus on one of its buttons, which hides or removes it. */
  private _restoreFocus = false;

  private _open: boolean | undefined;
  private _defaultOpen = false;
  private _openInitialized = false;

  private readonly _messages = new MessagesController(
    this,
    'rc-snackbar',
    DEFAULT_SNACKBAR_MESSAGES,
    {
      overrides: () => this.messages,
    },
  );

  /** Built-in text overrides; unset keys fall back to registered text, then English. */
  @property({ attribute: false })
  messages: Partial<RCSnackbarMessages> | undefined;

  /** Whether the snackbar is currently visible. Host writes are silent. */
  @property({ type: Boolean, reflect: true })
  get open(): boolean {
    return this._open ?? this._defaultOpen;
  }

  set open(value: boolean | undefined) {
    const oldValue = this.open;

    this._open = value;
    this._openInitialized = true;
    this.requestUpdate('open', oldValue);
  }

  /** Initial visible state for uncontrolled usage, such as an already-queued
   * message shown on first render. */
  @property({ type: Boolean, attribute: 'default-open' })
  get defaultOpen(): boolean {
    return this._defaultOpen;
  }

  set defaultOpen(value: boolean) {
    const oldValue = this._defaultOpen;

    this._defaultOpen = value;

    if (!this._openInitialized && this._open === undefined) {
      this.requestUpdate('open', oldValue);
    }

    this.requestUpdate('defaultOpen', oldValue);
  }

  /** Visible message text. */
  @property({ type: String, reflect: true, useDefault: true })
  message = '';

  /** Optional action button label. */
  @property({ type: String, attribute: 'action-label', reflect: true, useDefault: true })
  actionLabel = '';

  /**
   * Auto-close duration in milliseconds. Set to 0 to keep open. The timer stops while the
   * pointer is over the snackbar or focus is inside it, and starts over when they leave.
   */
  @property({ type: Number })
  duration = 4000;

  /** Queue behavior for show calls while open. */
  @property({ type: String, attribute: 'queue-policy' })
  queuePolicy: RCSnackbarQueuePolicy = 'queue';

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('pointerenter', this._onPointerEnter);
    this.addEventListener('pointerleave', this._onPointerLeave);
    this.addEventListener('focusin', this._onFocusIn);
    this.addEventListener('focusout', this._onFocusOut);
  }

  override disconnectedCallback(): void {
    this._clearTimer();
    this._pointerInside = false;
    this._focusInside = false;
    this.removeEventListener('pointerenter', this._onPointerEnter);
    this.removeEventListener('pointerleave', this._onPointerLeave);
    this.removeEventListener('focusin', this._onFocusIn);
    this.removeEventListener('focusout', this._onFocusOut);
    super.disconnectedCallback();
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('open') && !this.open) {
      this._clearTimer();
    }

    if (this._restoreFocus) {
      this._restoreFocus = false;
      this._returnFocus();
    }
  }

  protected override render() {
    return html`
      <div part="surface">
        <!-- The dismiss button stays outside, so it isn't read with every message. -->
        <div part="status" role="status" aria-live="polite" aria-atomic="true">
          <span part="message">${this.message}</span>
          ${this.actionLabel
            ? html`<button part="action" type="button" @click=${this._handleAction}>
                ${this.actionLabel}
              </button>`
            : nothing}
        </div>
        <button
          part="dismiss"
          type="button"
          aria-label=${this._messages.value.dismiss}
          @click=${() => this.close('dismiss')}
        >
          <svg part="dismiss-icon" aria-hidden="true" viewBox="0 0 24 24">
            <path
              d="M6.4 5 5 6.4l5.6 5.6L5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6Z"
            />
          </svg>
        </button>
      </div>
    `;
  }

  /**
   * Shows a message or queues it according to `queuePolicy`.
   *
   * @example
   * snackbar.show({
   *   message: 'Recipe saved',
   *   actionLabel: 'Undo',
   *   duration: 6000,
   * });
   */
  show(message: string | RCSnackbarShowOptions): void {
    const next = typeof message === 'string' ? { message } : message;

    if (this.open) {
      if (this.queuePolicy === 'replace') {
        this._closeCurrent('replace', false);
        this._showNow(next);
      } else {
        this._queue.push(next);
      }

      return;
    }

    this._showNow(next);
  }

  /** Closes the current snackbar. */
  close(reason: RCSnackbarCloseReason = 'api'): void {
    this._closeCurrent(reason, true);
  }

  /** Clears the current snackbar and all queued messages. */
  clear(): void {
    this._queue = [];
    this._closeCurrent('clear', false);
  }

  private _showNow(next: RCSnackbarShowOptions): void {
    const duration = next.duration ?? this.duration;

    this._clearTimer();
    this.message = next.message;
    this.actionLabel = next.actionLabel ?? '';
    this._lastMessage = next.message;
    this.open = true;

    if (!this._focusInside) {
      this._rememberFocus(this.ownerDocument.activeElement);
    }

    if (duration > 0) {
      this._currentDuration = duration;
      this._startTimer();
    }
  }

  private _startTimer(): void {
    if (
      !this.open ||
      this._currentDuration <= 0 ||
      this._timer !== undefined ||
      this._pointerInside ||
      this._focusInside
    ) {
      return;
    }

    this._timer = window.setTimeout(
      () => this._closeCurrent('timeout', true),
      this._currentDuration,
    );
  }

  private _stopTimer(): void {
    window.clearTimeout(this._timer);
    this._timer = undefined;
  }

  private readonly _onPointerEnter = (): void => {
    this._pointerInside = true;
    this._stopTimer();
  };

  private readonly _onPointerLeave = (): void => {
    this._pointerInside = false;
    this._startTimer();
  };

  private readonly _onFocusIn = (event: FocusEvent): void => {
    if (!this._focusInside) {
      this._rememberFocus(event.relatedTarget);
    }

    this._focusInside = true;
    this._stopTimer();
  };

  private readonly _onFocusOut = (event: FocusEvent): void => {
    const $next = event.relatedTarget as Node | null;

    if ($next && (this.contains($next) || this.shadowRoot?.contains($next))) {
      return;
    }

    // Switching to another window keeps the element focused.
    if (this.shadowRoot?.activeElement) {
      return;
    }

    this._focusInside = false;
    this._startTimer();
  };

  private _rememberFocus($from: EventTarget | null): void {
    if ($from instanceof HTMLElement && $from !== this.ownerDocument.body && $from !== this) {
      this._$returnTarget = $from;
    }
  }

  /**
   * Moves focus off a closed message's button: to the next message's dismiss button, or
   * back to where it was. Otherwise focus is lost and TalkBack jumps to the top of the page.
   */
  private _returnFocus(): void {
    // An event listener may have moved focus already.
    if (this._focusIsElsewhere()) {
      return;
    }

    if (this.open) {
      // The button the next message shares with this one keeps focus.
      if (!this.shadowRoot?.activeElement) {
        this.shadowRoot?.querySelector<HTMLElement>('[part="dismiss"]')?.focus();
      }

      return;
    }

    this._focusInside = false;

    const $target = this._$returnTarget;
    // The pressed button can keep focus while the message fades out.
    const $pressed = this.shadowRoot?.activeElement;

    this._$returnTarget = null;

    // A TalkBack double-tap focuses the button and activates it at once. Focus that returns
    // straight away never appears to have moved, and TalkBack falls to an unnamed container.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!this.isConnected || this._focusIsElsewhere()) {
          return;
        }

        const $focused = this.shadowRoot?.activeElement;

        // Someone moved to a button in a message that opened meanwhile. A move between two
        // buttons here fires no focusin on the host, so record it for the timer and next return.
        if (this.open && $focused && $focused !== $pressed) {
          this._$returnTarget ??= $target;
          this._focusInside = true;
          this._stopTimer();

          return;
        }

        if ($target?.isConnected) {
          $target.focus({ preventScroll: true });
        }
      }),
    );
  }

  private _focusIsElsewhere(): boolean {
    const { activeElement, body } = this.ownerDocument;

    return !!activeElement && activeElement !== body && activeElement !== this;
  }

  private _closeCurrent(reason: RCSnackbarCloseReason, showNext: boolean): void {
    if (!this.open) {
      return;
    }

    const message = this.message;
    const hadFocus = this._focusInside;

    if (!hadFocus) {
      this._$returnTarget = null;
    }

    this._clearTimer();
    this.open = false;
    this.message = '';
    this.actionLabel = '';

    this.dispatchEvent(
      new CustomEvent<RCSnackbarCloseDetail>('rc-snackbar-close', {
        bubbles: true,
        composed: true,
        detail: { reason, message },
      }),
    );

    // Read after the event, whose listeners can clear the queue.
    const next = showNext ? this._queue.shift() : undefined;

    // A waiting message opens a moment later, so focus waits for it too.
    this._restoreFocus = hadFocus && !next;

    if (next) {
      queueMicrotask(() => {
        this._showNow(next);
        this._restoreFocus = hadFocus;
      });
    }
  }

  private _handleAction(): void {
    if (!this.open) {
      return;
    }

    this.dispatchEvent(
      new CustomEvent<RCSnackbarActionDetail>('rc-snackbar-action', {
        bubbles: true,
        composed: true,
        detail: { message: this._lastMessage },
      }),
    );

    this._closeCurrent('action', true);
  }

  private _clearTimer(): void {
    this._stopTimer();
    this._currentDuration = 0;
  }
}

export default RCSnackbar;
