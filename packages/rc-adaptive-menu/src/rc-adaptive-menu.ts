import { LitElement, html, type PropertyValues } from 'lit';
import { property, query } from 'lit/decorators.js';

import {
  AnchorController,
  MessagesController,
  cssText,
  FlowController,
  isFocusable,
  type KeyboardNavigationAction,
  keyNavigation,
  PopoverController,
  renderedOrientation,
  defineLightDomBaseStyles,
  includeDefaults,
  setCustomState,
  rcToken,
  optionalInternals,
} from '@rcarls/rc-common';

import adaptiveMenuStyles from './rc-adaptive-menu.styles.js';

/** Detail payload for the `rc-adaptive-menu-toggle` event. */
export interface RCAdaptiveMenuToggleEvent {
  /** The open state requested by the user. */
  open: boolean;
}

declare global {
  interface HTMLElementTagNameMap {
    'rc-adaptive-menu': RCAdaptiveMenu;
  }

  interface HTMLElementEventMap {
    'rc-adaptive-menu-toggle': CustomEvent<RCAdaptiveMenuToggleEvent>;
  }
}

type AuthoredState = {
  slot: string;
  focusTarget: HTMLElement;
  orientation: string | null;
  role: string | null;
  tabindex: string | null;
  forcedOverflow: boolean;
};

const ACTION_WRAPPERS = 'rc-button, rc-chip, rc-menu-button';

const LIGHT_DOM_CSS = cssText`
@layer rc-base {
  rc-adaptive-menu > [data-rc-action-promoted],
  rc-adaptive-menu > [data-rc-action-overflowed] {
    box-sizing: border-box;
    min-inline-size: 0;
  }

  rc-adaptive-menu > [data-rc-action-overflowed] {
    display: flex;
    inline-size: 100%;
  }

  rc-adaptive-menu > [data-rc-action-overflowed] > :is(button, a[href]),
  rc-adaptive-menu > :is(button, a[href])[data-rc-action-overflowed] {
    display: flex;
    align-items: center;
    gap: var(--rc-adaptive-menu-item-gap, ${rcToken('--rc-item-gap')});
    box-sizing: border-box;
    inline-size: 100%;
    min-block-size: var(--rc-adaptive-menu-item-min-block-size, 2.5em);
    padding: var(--rc-adaptive-menu-item-padding-block, ${rcToken('--rc-item-padding-block')})
      var(--rc-adaptive-menu-item-padding-inline, ${rcToken('--rc-item-padding-inline')});
    border: none;
    border-radius: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    text-decoration: none;
  }

  /*
   * Overflowed rc-button and rc-menu-button wrappers render as menu rows.
   * Their own tokens map onto the item tokens so a theme sizes every row
   * from one place.
   */
  rc-adaptive-menu > rc-button[data-rc-action-overflowed] {
    display: block;
    min-inline-size: 100%;
    min-block-size: 0;
    --rc-button-block-size: var(--rc-adaptive-menu-item-min-block-size, 2.5em);
    --rc-button-icon-size: 100%;
    --rc-button-touch-target-inline-size: 100%;
    --rc-button-touch-target-block-size: var(--rc-adaptive-menu-item-min-block-size, 2.5em);
    --rc-button-padding-inline: var(--rc-adaptive-menu-item-padding-inline, ${rcToken('--rc-item-padding-inline')});
    --rc-button-padding-block: var(--rc-adaptive-menu-item-padding-block, ${rcToken('--rc-item-padding-block')});
    --rc-button-radius: 0;
    --rc-button-bg: transparent;
    --rc-button-color: currentColor;
    --rc-button-border: 0;
    --rc-button-state-layer-bg: currentColor;
    --rc-button-progress-color: currentColor;
  }

  rc-adaptive-menu > rc-menu-button[data-rc-action-overflowed] {
    display: block;
    min-inline-size: 100%;
    min-block-size: 0;
    --rc-menu-button-trigger-block-size: var(--rc-adaptive-menu-item-min-block-size, 2.5em);
    --rc-menu-button-icon-size: 100%;
    --rc-menu-button-touch-target-inline-size: 100%;
    --rc-menu-button-touch-target-block-size: var(--rc-adaptive-menu-item-min-block-size, 2.5em);
    --rc-menu-button-trigger-padding-block: var(--rc-adaptive-menu-item-padding-block, ${rcToken('--rc-item-padding-block')});
    --rc-menu-button-trigger-padding-inline: var(--rc-adaptive-menu-item-padding-inline, ${rcToken('--rc-item-padding-inline')});
    --rc-menu-button-trigger-gap: var(--rc-adaptive-menu-item-gap, ${rcToken('--rc-item-gap')});
    --rc-menu-button-trigger-radius: 0;
    --rc-menu-button-trigger-border: 0;
    --rc-menu-button-trigger-background: transparent;
    --rc-menu-button-trigger-color: currentColor;
    --rc-menu-button-trigger-hover-color: currentColor;
    --rc-menu-button-trigger-open-color: currentColor;
  }

  rc-adaptive-menu > rc-menu-button[data-rc-action-overflowed] > [slot='trigger'] {
    justify-content: flex-start;
    inline-size: 100%;
    min-inline-size: 100%;
  }

  rc-adaptive-menu [data-rc-icon],
  rc-adaptive-menu [data-rc-label] ~ * {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  rc-adaptive-menu > [data-rc-action-overflowed] [data-rc-icon] {
    font-size: ${rcToken('--rc-item-icon-size', 'inherit')};
    line-height: ${rcToken('--rc-item-icon-size', 'inherit')};
  }

  rc-adaptive-menu [data-rc-label] {
    flex: 1 1 auto;
    min-inline-size: 0;
  }

  rc-adaptive-menu > [data-rc-action-overflowed] [data-rc-label] {
    font-family: ${rcToken('--rc-item-font-family')};
    font-size: ${rcToken('--rc-item-font-size')};
    font-weight: ${rcToken('--rc-item-font-weight', 'inherit')};
    line-height: ${rcToken('--rc-item-line-height')};
    letter-spacing: ${rcToken('--rc-item-letter-spacing', 'inherit')};
  }

  rc-adaptive-menu kbd {
    margin-inline-start: auto;
  }
}
`;

const ensureLightDomBaseStyles = defineLightDomBaseStyles('rc-adaptive-menu', LIGHT_DOM_CSS);

/** Built-in text of `rc-adaptive-menu`. */
export interface RCAdaptiveMenuMessages {
  /** Default accessible name of the toolbar, when `label` is unset. */
  label: string;
  /** Accessible name of the overflow trigger and popup. */
  overflow: string;
}

export const DEFAULT_ADAPTIVE_MENU_MESSAGES: Readonly<RCAdaptiveMenuMessages> = Object.freeze({
  label: 'Actions',
  overflow: 'More actions',
});

declare module '@rcarls/rc-common' {
  interface RCMessageCatalog {
    'rc-adaptive-menu': RCAdaptiveMenuMessages;
  }
}

/**
 * Priority-aware action toolbar that preserves authored light-DOM controls while moving
 * lower-priority actions into an overflow menu.
 *
 * Actions remain the same connected nodes in the same parent. The component
 * changes only their slot assignment and component-owned ARIA/focus state, so
 * framework listeners, native form behavior, dialog invokers, and references
 * continue to work after an action moves.
 *
 * Direct native buttons and links are supported. `rc-button`, `rc-chip`, and
 * `rc-menu-button` wrappers participate through their direct native trigger.
 * An action's `[data-rc-icon]` icon and `[data-rc-label]` text
 * lay out as an overflow menu item; a theme may show a promoted action with
 * an icon as icon-only. Author the boolean `data-rc-action-show-label` on an
 * action to keep its label visible while promoted, such as a pane's primary
 * action on a wide screen. It has no effect once the action overflows.
 * DOM order is the default priority; a numeric `data-rc-action-priority` promotes larger
 * values first. Authoring `slot="overflow"` keeps an action overflow-only. A
 * negative `data-rc-action-priority` has the same effect: the action always overflows,
 * regardless of `max-shown`. The overflow menu itself renders in authored DOM
 * order (native slot distribution, not JS-ordered), so author negative-priority
 * actions after normal-priority ones to have them appear last.
 *
 * This is a purely declarative computation from authored state (`max-shown`,
 * `data-rc-action-priority`, and authored `slot`) re-evaluated whenever that authored
 * state changes. The component performs no runtime size measurement: it does
 * not observe its own or its children's rendered size, and `max-shown`
 * actions are promoted regardless of whether they visually fit the available
 * space. A consumer that needs the promoted count to react to available
 * space — a responsive breakpoint, a container query, a window size class —
 * owns that decision itself and writes the resulting `max-shown` value down.
 *
 * Built-in text (the toolbar and overflow names) follows the element's own `lang`, else
 * `<html lang>`: per element through `messages`, or for every instance
 * through `registerMessages()` from `@rcarls/rc-common` under `rc-adaptive-menu`.
 *
 * @see {@link https://richardcarls.github.io/rc-webcomponents/components/rc-adaptive-menu rc-adaptive-menu docs}
 * @see {@link https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/ WAI-ARIA Toolbar pattern}
 * @see {@link https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/ WAI-ARIA Menu Button pattern}
 *
 * @slot default - Direct native actions or supported rc action wrappers.
 * @slot overflow - Overflow-only actions and actions re-slotted by the component.
 * @slot overflow-icon - Optional decorative icon for the overflow trigger.
 *
 * @fires rc-adaptive-menu-toggle - Fired when user interaction requests a change to `open`.
 *
 * @attr label - Accessible label for the toolbar. Defaults to the `label` message, `Actions`.
 * @attr max-shown - Maximum number of authored actions promoted ahead of the overflow trigger.
 *   A static declarative cap, not a measurement of available space — actions beyond it move to
 *   the overflow menu regardless of whether they'd visually fit. Defaults to 3.
 * @attr open - Whether the overflow menu is visible. Host writes are silent.
 * @attr default-open - Initial open state for uncontrolled usage.
 * @attr orientation - Toolbar layout along the inline (`horizontal`) or block (`vertical`) axis.
 *   `aria-orientation` and the arrow keys follow the orientation actually rendered, which turns
 *   over in vertical writing modes.
 *
 * @cssstate overflow - While at least one action is in the overflow menu.
 *
 * @csspart root - Toolbar container.
 * @csspart overflow-trigger - Button that opens the overflow menu.
 * @csspart popup - Overflow menu popover.
 *
 * @cssprop [--rc-adaptive-menu-gap=var(--rc-control-gap)] - Gap between promoted actions and the overflow trigger.
 * @cssprop [--rc-adaptive-menu-trigger-inline-size=2.5em] - Overflow trigger minimum inline size.
 * @cssprop [--rc-adaptive-menu-trigger-block-size=2.5em] - Overflow trigger minimum block size.
 * @cssprop [--rc-adaptive-menu-touch-target-inline-size] - Minimum overflow trigger activation-area inline size. Defers to `--rc-adaptive-menu-touch-target-block-size` when unset.
 * @cssprop [--rc-adaptive-menu-touch-target-block-size=3rem] - Minimum overflow trigger activation-area block size.
 * @cssprop [--rc-adaptive-menu-touch-target-overlap-inline-start=0px] - Zero by default. A theme
 *   or consumer sets this when the overflow trigger sits at a real leading edge (no neighbor on
 *   that side) to let its touch-target inflation overlap into whatever sits just outside the
 *   host, such as a container's own edge padding, instead of also reserving layout space there.
 * @cssprop [--rc-adaptive-menu-touch-target-overlap-inline-end=0px] - The trailing-edge
 *   counterpart to `--rc-adaptive-menu-touch-target-overlap-inline-start` — the overflow trigger
 *   is conventionally the trailing-most control in a toolbar, so this is the one commonly set.
 * @cssprop [--rc-adaptive-menu-trigger-padding=0.5em] - Overflow trigger padding.
 * @cssprop [--rc-adaptive-menu-trigger-border=1px solid ButtonBorder] - Overflow trigger border.
 * @cssprop [--rc-adaptive-menu-trigger-radius=var(--rc-control-radius)] - Overflow trigger radius.
 * @cssprop [--rc-adaptive-menu-trigger-background=ButtonFace] - Overflow trigger background.
 * @cssprop [--rc-adaptive-menu-trigger-color=ButtonText] - Overflow trigger color.
 * @cssprop [--rc-adaptive-menu-trigger-hover-background=var(--rc-adaptive-menu-trigger-background)] - Overflow trigger background under the pointer.
 * @cssprop [--rc-adaptive-menu-trigger-shadow=none] - Overflow trigger box shadow.
 * @cssprop [--rc-adaptive-menu-trigger-active-shadow=var(--rc-adaptive-menu-trigger-shadow)] - Overflow trigger box shadow while pressed.
 * @cssprop [--rc-item-font-family=inherit] - Overflow action label font family; shared with menu and listbox items.
 * @cssprop [--rc-item-font-size=inherit] - Overflow action label font size; shared with menu and listbox items.
 * @cssprop [--rc-item-font-weight=inherit] - Overflow action label font weight; shared with menu and listbox items.
 * @cssprop [--rc-item-line-height=inherit] - Overflow action label line height; shared with menu and listbox items.
 * @cssprop [--rc-item-letter-spacing=inherit] - Overflow action label letter spacing; shared with menu and listbox items.
 * @cssprop [--rc-item-icon-size=inherit] - Overflow action leading icon size; shared with menu items.
 * @cssprop {<length>} [--rc-adaptive-menu-overflow-icon-size=1.5em] - Overflow icon box size. The built-in
 *   icon fills it, and a slotted `overflow-icon` is centered and clipped to it.
 * @cssprop [--rc-adaptive-menu-popup-min-inline-size=10em] - Overflow popup minimum inline size.
 * @cssprop [--rc-adaptive-menu-popup-max-inline-size=calc(100dvi - 0.5rem)] - Overflow popup viewport-aware inline limit.
 * @cssprop [--rc-adaptive-menu-popup-max-block-size=calc(100dvb - 0.5rem)] - Overflow popup viewport-aware block limit.
 * @cssprop [--rc-adaptive-menu-popup-padding-block=var(--rc-popup-padding-block)] - Overflow popup block padding.
 * @cssprop [--rc-adaptive-menu-popup-border=var(--rc-popup-border)] - Overflow popup border.
 * @cssprop [--rc-adaptive-menu-popup-radius=var(--rc-popup-radius)] - Overflow popup radius.
 * @cssprop [--rc-adaptive-menu-popup-background=var(--rc-popup-background)] - Overflow popup background.
 * @cssprop [--rc-adaptive-menu-popup-shadow=var(--rc-popup-shadow)] - Overflow popup shadow.
 * @cssprop [--rc-adaptive-menu-popup-color=var(--rc-popup-color)] - Overflow popup foreground.
 * @cssprop [--rc-adaptive-menu-item-min-block-size=2.5em] - Overflow action minimum block size.
 * @cssprop [--rc-adaptive-menu-item-padding-block=var(--rc-item-padding-block)] - Overflow action block padding.
 * @cssprop [--rc-adaptive-menu-item-padding-inline=var(--rc-item-padding-inline)] - Overflow action inline padding.
 * @cssprop [--rc-adaptive-menu-item-gap=var(--rc-item-gap)] - Overflow action content gap.
 */
export class RCAdaptiveMenu extends LitElement {
  static override styles = adaptiveMenuStyles;

  private readonly _internals = optionalInternals(this);

  /** Whether at least one action is in the overflow menu; mirrored as `:state(overflow)`. */
  private _hasOverflow = false;

  /** Built-in text overrides; unset keys fall back to registered text, then English. */
  @property({ attribute: false })
  messages: Partial<RCAdaptiveMenuMessages> | undefined;

  private readonly _messages = new MessagesController(
    this,
    'rc-adaptive-menu',
    DEFAULT_ADAPTIVE_MENU_MESSAGES,
    {
      overrides: () => this.messages,
    },
  );

  /** Accessible label for the toolbar. Defaults to the `label` message. */
  @property({ type: String })
  label: string | undefined;

  /**
   * Maximum authored actions promoted ahead of the overflow trigger. A
   * static declarative cap, re-evaluated whenever it changes — not a
   * measurement of available space.
   */
  @property({ type: Number, attribute: 'max-shown' })
  maxShown = 3;

  private _open: boolean | undefined;
  private _defaultOpen = false;
  private _uncontrolledOpen: boolean | undefined;
  private _openInitialized = false;

  /** Whether the overflow menu is visible. Host writes are silent. */
  @property({ type: Boolean, reflect: true })
  get open(): boolean {
    return this._open ?? this._uncontrolledOpen ?? this._defaultOpen;
  }

  set open(value: boolean | undefined) {
    const oldValue = this.open;

    this._open = value;
    this._openInitialized = true;
    this.requestUpdate('open', oldValue);
  }

  /** Initial open state for uncontrolled usage. */
  @property({ type: Boolean, attribute: 'default-open' })
  get defaultOpen(): boolean {
    return this._defaultOpen;
  }

  set defaultOpen(value: boolean) {
    const oldValue = this._defaultOpen;

    this._defaultOpen = value;

    if (
      !this._openInitialized &&
      this._open === undefined &&
      this._uncontrolledOpen === undefined
    ) {
      this.requestUpdate('open', oldValue);
    }

    this.requestUpdate('defaultOpen', oldValue);
  }

  /** Toolbar layout and arrow-key navigation axis. */
  @property({ type: String, reflect: true, useDefault: true })
  orientation: 'horizontal' | 'vertical' = 'horizontal';

  /** Keeps the exposed aria-orientation on the orientation actually rendered. */
  protected readonly _flow = new FlowController(this);

  @query('#overflow-trigger')
  private _$trigger!: HTMLButtonElement;

  @query('#popup')
  private _$popup!: HTMLDivElement;

  private readonly _authored = new Map<HTMLElement, AuthoredState>();
  private _mutationObserver?: MutationObserver;
  private _applyingSlots = false;
  private _restoreFocusWhenClosed = false;
  private _focusWhenOpened: 'first' | 'last' | 'none' | null = null;

  private readonly _anchor = new AnchorController(this, {
    anchor: () => this._$trigger,
    floating: () => this._$popup,
    placement: 'block-end-end',
    offset: 4,
    shadowHost: () => this,
    disabled: () => !this.open || !this._hasOverflow,
  });

  private readonly _popover = new PopoverController(this, {
    element: () => this._$popup,
    onCloseRequest: () => this._requestUserOpen(false, true),
  });

  override connectedCallback(): void {
    super.connectedCallback();
    RCAdaptiveMenu._ensureBaseStyles(this.getRootNode() as Document | ShadowRoot);
    this.addEventListener('focusin', this._onFocusIn);
    this.ownerDocument.addEventListener('pointerdown', this._onDocumentPointerDown);
    this.ownerDocument.addEventListener('keydown', this._onDocumentKeydown);

    if (typeof MutationObserver === 'function') {
      this._mutationObserver = new MutationObserver(this._onMutation);

      this._mutationObserver.observe(this, {
        attributeFilter: ['aria-disabled', 'data-rc-action-priority', 'disabled', 'slot'],
        childList: true,
        subtree: true,
      });
    }

    if (this.hasUpdated) {
      queueMicrotask(() => {
        if (!this.isConnected) {
          return;
        }

        this._syncActions();
        this._syncOpenState();
      });
    }
  }

  override disconnectedCallback(): void {
    this.removeEventListener('focusin', this._onFocusIn);
    this.ownerDocument.removeEventListener('pointerdown', this._onDocumentPointerDown);
    this.ownerDocument.removeEventListener('keydown', this._onDocumentKeydown);
    this._mutationObserver?.disconnect();
    this._mutationObserver = undefined;

    for (const [action, state] of this._authored) {
      this._restoreAction(action, state);
    }

    this._authored.clear();
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    includeDefaults(this, changed);
  }

  protected override firstUpdated(): void {
    this._syncActions();
    this._syncOpenState();

    if (import.meta.env.DEV && this.children.length === 0) {
      console.warn(
        '[rc-adaptive-menu] No direct actions found. Place native buttons, links, or supported rc action wrappers directly inside the component.',
        this,
      );
    }
  }

  protected override updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('orientation')) {
      this._anchor.setOptions({
        placement: this.orientation === 'vertical' ? 'inline-end-start' : 'block-end-end',
      });
    }

    if (changed.has('maxShown') || changed.has('orientation')) {
      this._applySlots();
    }

    if (changed.has('open')) {
      this._syncOpenState();
    }
  }

  /** Original authored action elements in DOM order. */
  get $actions(): HTMLElement[] {
    return this._entriesInDomOrder().map(([action]) => action);
  }

  /** Actions currently shown in the toolbar, in authored DOM order. */
  get $promotedActions(): HTMLElement[] {
    return this.$actions.filter((action) => action.hasAttribute('data-rc-action-promoted'));
  }

  /** Actions currently assigned to the overflow menu, in authored DOM order. */
  get $overflowedActions(): HTMLElement[] {
    return this.$actions.filter((action) => action.hasAttribute('data-rc-action-overflowed'));
  }

  /** Opens the overflow popup silently and optionally focuses an edge action. */
  openMenu(focus: 'first' | 'last' | 'none' = 'first'): void {
    if (!this._hasOverflow) {
      return;
    }

    this._setProgrammaticOpen(true, false, focus);
  }

  /** Closes the overflow popup silently. */
  closeMenu(returnFocus = false): void {
    this._setProgrammaticOpen(false, returnFocus);
  }

  /** Toggles the overflow popup silently. */
  toggleMenu(focus: 'first' | 'last' | 'none' = 'first'): void {
    if (!this.open && !this._hasOverflow) {
      return;
    }

    this._setProgrammaticOpen(!this.open, this.open, focus);
  }

  protected override render() {
    return html`
      <div
        id="root"
        part="root"
        role="toolbar"
        aria-label=${this.label ?? this._messages.value.label}
        aria-orientation=${renderedOrientation(this.orientation, this._flow.flow)}
        ${keyNavigation(this._onToolbarNavigate, {
          navigationAxis: this.orientation,
        })}
      >
        <slot id="actions" @slotchange=${this._onSlotChange}></slot>
        <span id="overflow-trigger-target">
          <button
            id="overflow-trigger"
            part="overflow-trigger"
            type="button"
            aria-haspopup="menu"
            aria-expanded="false"
            aria-controls="popup"
            aria-label=${this._messages.value.overflow}
            title=${this._messages.value.overflow}
            ${keyNavigation(this._onTriggerNavigate, {
              navigationAxis: this.orientation,
              handleNavAxis: false,
              handleOpenAxis: true,
              handleEscape: this.open,
            })}
            @click=${this._onTriggerClick}
          >
            <span id="overflow-icon-box">
              <slot name="overflow-icon">
                <svg id="overflow-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="5" r="2"></circle>
                  <circle cx="12" cy="12" r="2"></circle>
                  <circle cx="12" cy="19" r="2"></circle>
                </svg>
              </slot>
            </span>
          </button>
        </span>
      </div>
      <div
        id="popup"
        part="popup"
        popover="manual"
        role="menu"
        aria-label=${this._messages.value.overflow}
        ${keyNavigation(this._onOverflowNavigate, {
          navigationAxis: 'vertical',
          handleEscape: true,
        })}
        @click=${this._onPopupClick}
      >
        <slot id="overflow" name="overflow" @slotchange=${this._onSlotChange}></slot>
      </div>
    `;
  }

  private static _ensureBaseStyles(root: Document | ShadowRoot): void {
    ensureLightDomBaseStyles(root);
  }

  private _onSlotChange = (): void => {
    if (this._applyingSlots) {
      return;
    }

    queueMicrotask(() => {
      if (this.isConnected && !this._applyingSlots) {
        this._syncActions();
      }
    });
  };

  private _onMutation = (records: MutationRecord[]): void => {
    // Before the first render the shadow trigger doesn't exist yet, and
    // firstUpdated() syncs every action anyway.
    if (this._applyingSlots || !this.hasUpdated) {
      return;
    }

    if (records.some((record) => record.type === 'childList' || record.attributeName === 'slot')) {
      this._syncActions();

      return;
    }

    // A data-rc-action-priority change reorders which actions are promoted; other
    // watched attributes (aria-disabled, disabled) don't affect slotting.
    if (records.some((record) => record.attributeName === 'data-rc-action-priority')) {
      this._applySlots();

      return;
    }

    this._syncToolbarTabStops();
  };

  private _syncActions(): void {
    const current = new Set<HTMLElement>();

    for (const $child of Array.from(this.children)) {
      if (!($child instanceof HTMLElement) || $child.slot === 'overflow-icon') {
        continue;
      }

      const existing = this._authored.get($child);
      const authoredSlot = existing?.slot ?? $child.slot;

      if (authoredSlot && authoredSlot !== 'overflow') {
        if (import.meta.env.DEV && !existing) {
          console.warn(
            `[rc-adaptive-menu] Ignoring a child with the incompatible authored slot "${authoredSlot}". Actions may use only the default or overflow slot.`,
            $child,
          );
        }

        continue;
      }

      const $focusTarget = existing?.focusTarget ?? this._focusTarget($child);

      if (!$focusTarget) {
        if (import.meta.env.DEV && !existing) {
          console.warn(
            '[rc-adaptive-menu] Ignoring a direct child without a supported focusable action.',
            $child,
          );
        }

        continue;
      }

      current.add($child);

      if (!existing) {
        this._authored.set($child, {
          slot: authoredSlot,
          focusTarget: $focusTarget,
          orientation: $child.getAttribute('orientation'),
          role: $focusTarget.getAttribute('role'),
          tabindex: $focusTarget.getAttribute('tabindex'),
          forcedOverflow: authoredSlot === 'overflow',
        });
      }
    }

    for (const [$action, state] of this._authored) {
      if (!current.has($action)) {
        this._restoreAction($action, state);
        this._authored.delete($action);
      }
    }

    this._applySlots();
  }

  private _entriesInDomOrder(): [HTMLElement, AuthoredState][] {
    return Array.from(this.children).flatMap(($child) => {
      if (!($child instanceof HTMLElement)) {
        return [];
      }

      const state = this._authored.get($child);

      return state ? [[$child, state] as [HTMLElement, AuthoredState]] : [];
    });
  }

  /**
   * Assigns each authored action to the default (promoted) or overflow slot.
   * A purely declarative computation from `max-shown`, `data-rc-action-priority`, and
   * authored `slot` — no size measurement of any kind.
   */
  private _applySlots(): void {
    const entries = this._entriesInDomOrder();

    const priorityOf = (action: HTMLElement): number => {
      const parsedPriority = Number(action.dataset.rcActionPriority ?? 0);

      return Number.isFinite(parsedPriority) ? parsedPriority : 0;
    };

    // A negative data-rc-action-priority forces overflow, the same as an authored
    // `slot="overflow"`, regardless of max-shown.
    const isForcedOverflow = ([action, state]: [HTMLElement, AuthoredState]): boolean =>
      state.forcedOverflow || priorityOf(action) < 0;
    const candidates = entries.filter((entry) => !isForcedOverflow(entry));

    const ranked = candidates
      .map(([action], index) => ({
        action,
        index,
        priority: priorityOf(action),
      }))
      .sort((a, b) => b.priority - a.priority || a.index - b.index);

    const requestedCap = Number.isFinite(this.maxShown)
      ? Math.max(0, Math.trunc(this.maxShown))
      : candidates.length;
    const cap = Math.min(candidates.length, requestedCap);
    const promotedSet = new Set(ranked.slice(0, cap).map(({ action }) => action));
    const overflowed = entries
      .map(([action]) => action)
      .filter((action) => !promotedSet.has(action));
    const focusedAction = entries.find(
      ([, state]) => state.focusTarget === this.ownerDocument.activeElement,
    )?.[0];

    this._hasOverflow = overflowed.length > 0;
    setCustomState(this._internals, 'overflow', this._hasOverflow);

    if (focusedAction && overflowed.includes(focusedAction)) {
      this._$trigger.focus();
    }

    this._applyingSlots = true;

    for (const [action, state] of entries) {
      if (promotedSet.has(action)) {
        action.slot = '';
        action.setAttribute('data-rc-action-promoted', '');
        action.removeAttribute('data-rc-action-overflowed');
        this._restoreOrientation(action, state);
        this._restoreRole(state);
      } else {
        action.slot = 'overflow';
        action.removeAttribute('data-rc-action-promoted');
        action.setAttribute('data-rc-action-overflowed', '');

        if (action.matches('rc-menu-button')) {
          action.setAttribute('orientation', 'vertical');
        }

        state.focusTarget.setAttribute('role', 'menuitem');
        state.focusTarget.setAttribute('tabindex', '-1');
      }
    }

    this._syncToolbarTabStops();

    queueMicrotask(() => {
      this._applyingSlots = false;
    });

    this._syncOpenState();
  }

  private _focusTarget($action: HTMLElement): HTMLElement | null {
    if ($action.matches(ACTION_WRAPPERS)) {
      return $action.querySelector<HTMLElement>(
        ':scope > button, :scope > a[href], :scope > [slot="trigger"]',
      );
    }

    return $action.matches('button, a[href]') ? $action : null;
  }

  private _promotedFocusTargets(): HTMLElement[] {
    const targets = Array.from(this._authored.entries())
      .filter(([action]) => action.hasAttribute('data-rc-action-promoted'))
      .map(([, state]) => state.focusTarget)
      .filter(($target) => isFocusable($target));

    if (this._hasOverflow) {
      targets.push(this._$trigger);
    }

    return targets;
  }

  private _overflowFocusTargets(): HTMLElement[] {
    return Array.from(this._authored.entries())
      .filter(([action]) => action.hasAttribute('data-rc-action-overflowed'))
      .map(([, state]) => state.focusTarget)
      .filter(($target) => isFocusable($target));
  }

  private _syncToolbarTabStops(active?: HTMLElement): void {
    const targets = this._promotedFocusTargets();
    const selected = active && targets.includes(active) ? active : targets[0];

    for (const target of targets) {
      target.setAttribute('tabindex', target === selected ? '0' : '-1');
    }
  }

  private _onFocusIn = (event: FocusEvent): void => {
    const $target = event.composedPath()[0];

    if ($target instanceof HTMLElement && this._promotedFocusTargets().includes($target)) {
      this._syncToolbarTabStops($target);
    }
  };

  private _onToolbarNavigate = (action: KeyboardNavigationAction): void => {
    this._focusByNavigationAction(action, this._promotedFocusTargets());
  };

  private _onTriggerNavigate = (action: KeyboardNavigationAction): void => {
    switch (action) {
      case 'open-to-first':
        this._requestUserOpen(true, false, 'first');
        break;
      case 'open-to-last':
        this._requestUserOpen(true, false, 'last');
        break;
      case 'escape':
        this._requestUserOpen(false, true);
        break;
    }
  };

  private _onOverflowNavigate = (action: KeyboardNavigationAction): void => {
    if (action === 'escape') {
      this._requestUserOpen(false, true);

      return;
    }

    this._focusByNavigationAction(action, this._overflowFocusTargets());
  };

  private _focusByNavigationAction(
    action: KeyboardNavigationAction,
    $targets: HTMLElement[],
  ): void {
    const $active = this.ownerDocument.activeElement;
    const index = $active instanceof HTMLElement ? $targets.indexOf($active) : -1;
    let $target: HTMLElement | undefined;

    switch (action) {
      case 'next':
        $target = $targets[(index + 1) % $targets.length];
        break;
      case 'prev':
        $target = $targets[(index - 1 + $targets.length) % $targets.length];
        break;
      case 'start':
        $target = $targets[0];
        break;
      case 'end':
        $target = $targets.at(-1);
        break;
    }

    $target?.focus();
  }

  private _onTriggerClick = (): void => {
    this._requestUserOpen(!this.open, false, 'none');
  };

  private _onDocumentPointerDown = (event: PointerEvent): void => {
    if (!this.open) {
      return;
    }

    // A promoted action is the host's own child, so test against the popup
    // and its trigger: pressing a promoted action, such as another menu
    // button, must dismiss the overflow menu like any outside press.
    const path = event.composedPath();

    if (!path.includes(this._$popup) && !path.includes(this._$trigger)) {
      this._requestUserOpen(false, false);
    }
  };

  private _onDocumentKeydown = (event: KeyboardEvent): void => {
    if (this.open && event.key === 'Escape' && !event.composedPath().includes(this)) {
      this._requestUserOpen(false, false);
    }
  };

  private _onPopupClick = (event: MouseEvent): void => {
    const path = event.composedPath();
    const entry = Array.from(this._authored.entries()).find(
      ([action, state]) =>
        action.hasAttribute('data-rc-action-overflowed') &&
        (path.includes(action) || path.includes(state.focusTarget)),
    );

    if (!entry || this._isDisabled(entry[1].focusTarget)) {
      return;
    }

    const $focusTarget = entry[1].focusTarget;

    // A menu-button trigger must keep the containing overflow menu open while
    // its submenu is shown. Leaf selections still dismiss the outer menu.
    if (path.includes($focusTarget) && $focusTarget.getAttribute('aria-haspopup') === 'menu') {
      return;
    }

    this._requestUserOpen(false, true);
  };

  private _setProgrammaticOpen(
    open: boolean,
    returnFocus: boolean,
    focus: 'first' | 'last' | 'none' = 'none',
  ): void {
    const oldValue = this.open;

    if (oldValue === open) {
      if (open) {
        this._focusOverflowEdge(focus);
      }

      return;
    }

    if (this._openInitialized) {
      this._open = open;
    } else {
      this._uncontrolledOpen = open;
    }

    this._restoreFocusWhenClosed = !open && returnFocus;
    this._focusWhenOpened = open ? focus : null;
    this.requestUpdate('open', oldValue);
    this._syncOpenState();
  }

  private _requestUserOpen(
    open: boolean,
    returnFocus: boolean,
    focus: 'first' | 'last' | 'none' = 'none',
  ): void {
    if (this.open === open) {
      return;
    }

    this._restoreFocusWhenClosed = !open && returnFocus;
    this._focusWhenOpened = open ? focus : null;

    if (this._open === undefined) {
      const oldValue = this.open;

      this._uncontrolledOpen = open;
      this.requestUpdate('open', oldValue);
      this._syncOpenState();
    }

    this.dispatchEvent(
      new CustomEvent<RCAdaptiveMenuToggleEvent>('rc-adaptive-menu-toggle', {
        bubbles: true,
        composed: true,
        detail: { open },
      }),
    );
  }

  private _syncOpenState(): void {
    const $popup = this._$popup;

    if (!$popup?.isConnected) {
      return;
    }

    if (this.open && this._hasOverflow) {
      this._popover.sync(true);
      this._$trigger.setAttribute('aria-expanded', 'true');
      this._anchor.update();

      if (this._focusWhenOpened !== null) {
        const focus = this._focusWhenOpened;

        this._focusWhenOpened = null;
        requestAnimationFrame(() => this._focusOverflowEdge(focus));
      }

      return;
    }

    this._popover.sync(false);
    this._$trigger.setAttribute('aria-expanded', 'false');

    if (this._restoreFocusWhenClosed) {
      this._restoreFocusWhenClosed = false;
      this._$trigger.focus();
    }
  }

  private _focusOverflowEdge(focus: 'first' | 'last' | 'none'): void {
    if (!this.open || focus === 'none') {
      return;
    }

    const $items = this._overflowFocusTargets();
    const $target = focus === 'last' ? $items.at(-1) : $items[0];

    $target?.focus();
  }

  private _restoreAction(action: HTMLElement, state: AuthoredState): void {
    action.slot = state.slot;
    action.removeAttribute('data-rc-action-promoted');
    action.removeAttribute('data-rc-action-overflowed');
    this._restoreOrientation(action, state);
    this._restoreRole(state);

    if (state.tabindex === null) {
      state.focusTarget.removeAttribute('tabindex');
    } else {
      state.focusTarget.setAttribute('tabindex', state.tabindex);
    }
  }

  private _restoreOrientation(action: HTMLElement, state: AuthoredState): void {
    if (!action.matches('rc-menu-button')) {
      return;
    }

    if (state.orientation === null) {
      action.removeAttribute('orientation');
    } else {
      action.setAttribute('orientation', state.orientation);
    }
  }

  private _restoreRole(state: AuthoredState): void {
    if (state.role === null) {
      state.focusTarget.removeAttribute('role');
    } else {
      state.focusTarget.setAttribute('role', state.role);
    }
  }

  private _isDisabled(target: HTMLElement): boolean {
    return (
      (target instanceof HTMLButtonElement && target.disabled) ||
      target.getAttribute('aria-disabled') === 'true'
    );
  }
}

export default RCAdaptiveMenu;
