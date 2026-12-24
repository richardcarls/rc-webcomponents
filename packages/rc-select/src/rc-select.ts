import { LitElement, html, nothing, type PropertyValues } from 'lit';
import { property, query, state } from 'lit/decorators.js';

import {
  ActiveDescendantController,
  AnchorController,
  bidiIsolate,
  DEFAULT_INTERACTIVE_SELECTOR,
  FormResetController,
  LiveAnnouncer,
  HydrationController,
  MessagesController,
  PopoverController,
  inlineArrowKeys,
  NativeChildController,
  nativeLabelText,
  numberFormat,
  refocusForReader,
  resolveFlow,
  warnMissingDirectChild,
} from '@rcarls/rc-common';
import type {
  RCListbox,
  RCListboxChangeEvent,
  ListboxOption,
  ListboxSelectableOption,
} from '@rcarls/rc-listbox';
import type { RCDialog, RCDialogCloseEvent } from '@rcarls/rc-dialog';

import { selectStyles } from './rc-select.styles.js';

// The dialog popup and the selected-value chips register on first use, so a
// popover single select ships neither.
let dialogDefined: Promise<unknown> | undefined;
let chipsDefined: Promise<unknown> | undefined;

function defineDialog(): Promise<unknown> {
  dialogDefined ??= import('@rcarls/rc-dialog/define');

  return dialogDefined;
}

function defineChips(): Promise<unknown> {
  chipsDefined ??= import('@rcarls/rc-chip-group/define');

  return chipsDefined;
}

export type RCSelectValue = string | string[];
export type RCSelectPopupMode = 'auto' | 'popover' | 'dialog' | 'native';
/** A popup mode once `auto` is resolved. */
export type RCSelectResolvedPopupMode = Exclude<RCSelectPopupMode, 'auto'>;
/** The popup modes that open an enhanced popup; `native` uses the select's own picker. */
export type RCSelectOpenPopupMode = Exclude<RCSelectResolvedPopupMode, 'native'>;

export interface RCSelectChangeEvent {
  /** Updated value after the change. */
  value: RCSelectValue;

  /** All selected option values after the change. */
  selectedValues: string[];

  /** All selected option objects after the change. */
  selectedOptions: ListboxSelectableOption[];
}

declare global {
  interface HTMLElementTagNameMap {
    'rc-select': RCSelect;
  }

  interface HTMLElementEventMap {
    'rc-select-open': CustomEvent<null>;
    'rc-select-close': CustomEvent<null>;
    'rc-select-change': CustomEvent<RCSelectChangeEvent>;
  }
}

/** Built-in text of `rc-select`. */
export interface RCSelectMessages {
  /** Name of the popup and dialog when the select has no accessible name. */
  options: string;
  /** Accessible name of the selected-value chips. */
  selectedItems: string;
  /** Accessible name of a selected-value chip. */
  remove: (label: string) => string;
  /** Accessible name of a selected-value chip whose option is `created`. */
  removeCreated: (label: string) => string;
  /** Compact trigger text for several selected values. */
  summary: (first: string, more: number, locale?: string) => string;
  /** Confirmation action of a multiple-select dialog. */
  done: string;
  /** Accessible name of the leading dialog cancel action. */
  cancel: string;
  /** Status spoken when an option is selected in an open multiple-select popup. */
  optionSelected: (label: string) => string;
  /** Status spoken when an option is deselected in an open multiple-select popup. */
  optionNotSelected: (label: string) => string;
  /** Description of a dialog-mode trigger whose select is `required`. */
  required: string;
}

/**
 * Matches the touch input that `popup-mode="auto"` routes to the native select or the dialog: a
 * coarse primary pointer, or one that can't hover. Firefox for Android reports a fine pointer
 * for a touchscreen that also lists a stylus source, but no hover.
 */
export const TOUCH_POINTER_QUERY = '(pointer: coarse), (hover: none)';

export const DEFAULT_SELECT_MESSAGES: Readonly<RCSelectMessages> = Object.freeze({
  options: 'Options',
  selectedItems: 'Selected items',
  remove: (label: string) => `Remove ${bidiIsolate(label)}`,
  removeCreated: (label: string) => `Remove new item ${bidiIsolate(label)}`,
  summary: (first: string, more: number, locale?: string) =>
    `${bidiIsolate(first)}, +${numberFormat(locale, { useGrouping: false }).format(more)} more`,
  done: 'Done',
  cancel: 'Cancel',
  optionSelected: (label: string) => `${bidiIsolate(label)}, selected`,
  optionNotSelected: (label: string) => `${bidiIsolate(label)}, not selected`,
  required: 'Required',
});

declare module '@rcarls/rc-common' {
  interface RCMessageCatalog {
    'rc-select': RCSelectMessages;
  }
}

/**
 * Select-only combobox backed by a native <select>, following the WAI-ARIA Combobox
 * pattern.
 *
 * Wraps a native `<select>` (default slot) as the form value reflector while
 * rendering a custom button trigger and popup listbox. Popup placement
 * and `aria-activedescendant` virtual keyboard navigation are supported.
 *
 * The fullscreen dialog popup (`popup-mode="dialog"`) and the selected-value
 * chips of a `multiple` select load on first use, so a popover single select
 * ships neither. Importing `@rcarls/rc-select/define` therefore no longer
 * registers `rc-dialog` or `rc-chip-group` by itself.
 *
 * Built-in text (chip names, the dialog actions, the compact summary) follows
 * the element's own `lang`, else `<html lang>`: per element through `messages`,
 * or for every select through `registerMessages()` from `@rcarls/rc-common`
 * under `rc-select`.
 *
 * @see {@link https://richardcarls.github.io/rc-webcomponents/components/rc-select rc-select docs}
 * @see {@link https://www.w3.org/WAI/ARIA/apg/patterns/combobox/ WAI-ARIA Combobox pattern}
 *
 * @slot - Required. A native `<select>` element used for form submission
 *   and as the source of truth for options, multiple, and disabled state.
 * @slot display - Optional. Replaces the default value label in the trigger.
 * @slot toggle-indicator - Optional. Replaces the default chevron indicator. Accepts any
 *   element(s); the container shifts to inline-start in RTL via flex direction.
 *
 * @fires rc-select-change - When user interaction changes selection.
 *   `detail: { value, selectedValues, selectedOptions }`
 * @fires rc-select-open - When the popup opens.
 * @fires rc-select-close - When the popup closes.
 *
 * @csspart anchor - The flex container wrapping chips and trigger.
 * @csspart trigger - The field box: the combobox trigger in popover mode; in dialog mode, the
 *   trigger button, or with chips the box holding them and `trigger-button`. Style focus with
 *   `:focus-within`.
 * @csspart trigger-button - Dialog mode's trigger button, beside any chips in the field.
 * @csspart chips - The chips group container (when multiple).
 * @csspart chip - Individual chip (when multiple).
 * @csspart chip-created - A chip whose option is `created`, alongside `chip`.
 * @csspart chip-created-icon - Decorative plus icon before a created chip's label.
 * @csspart chip-label - Text label inside a chip.
 * @csspart chip-remove - Remove button inside a chip.
 * @csspart value-display - The text label showing selected value(s).
 * @csspart toggle-indicator - The open/close indicator container.
 * @csspart listbox - The `<rc-listbox>` popup element.
 * @csspart dialog - Dialog popup surface.
 * @csspart dialog-header - Managed leading/title/trailing header.
 * @csspart dialog-cancel - Leading button that discards pending changes.
 * @csspart dialog-cancel-icon - Decorative close icon inside the cancel button.
 * @csspart dialog-title - Visible dialog title.
 * @csspart dialog-selected - Scrollable pending-selection chip region.
 * @csspart dialog-actions - Confirmation action group of a multiple select's dialog.
 * @csspart dialog-confirm - Commits a multiple select's pending changes and closes the dialog.
 * @csspart dialog-listbox - Dialog option list.
 *
 * @attr open - Reflects whether the popup listbox is open.
 * @attr multiple - Enables selection of multiple options simultaneously.
 * @attr disabled - Disables the trigger and prevents the popup from opening.
 * @attr required - Reflects the slotted native `<select>`'s own `required`, for `aria-required`
 *   on the trigger, or its description in dialog mode. Set `required` on the slotted `<select>`
 *   itself, not here.
 * @attr placeholder - Text shown in the trigger when no value is selected.
 * @attr display - Controls how selected values appear in the trigger: `'auto'`,
 *   `'chips'`, or `'compact'`.
 * @attr popup-mode - Presents options in an anchored `popover`, a transactional modal
 *   `dialog`, or the `native` select and its own picker. `auto` (default) picks `popover` for a
 *   mouse or touchpad; on a touch screen (`TOUCH_POINTER_QUERY`) it picks `native` for a single
 *   select and `dialog` for a multiple one.
 * @attr dialog-cancel-button - Shows or hides the leading cancel action.
 * @attr [has-value] - Present when one or more options are selected. Use with CSS
 *   selectors (e.g. `rc-select[has-value]`) for floating-label wrappers.
 *
 * @cssprop [--rc-select-max-height=20em] - Maximum popup height.
 * @cssprop [--rc-select-control-block-size=var(--rc-control-block-size)] - Trigger block size.
 * @cssprop [--rc-select-padding-block=var(--rc-control-padding-block)] - Trigger block-axis padding.
 * @cssprop [--rc-select-padding-inline=var(--rc-control-padding-inline)] - Trigger inline-axis padding.
 * @cssprop [--rc-select-gap=var(--rc-control-gap)] - Gap between trigger content, chips, and icon.
 * @cssprop [--rc-select-radius=var(--rc-control-radius)] - Trigger border radius.
 * @cssprop [--rc-select-border=var(--rc-border)] - Trigger border.
 * @cssprop [--rc-select-listbox-radius=var(--rc-popup-radius)] - Popup listbox border radius.
 * @cssprop [--rc-select-listbox-duration=150ms] - Popup listbox open/close fade transition duration.
 * @cssprop [--rc-select-listbox-border=var(--rc-popup-border)] - Popup listbox border.
 * @cssprop [--rc-select-listbox-background=var(--rc-popup-background)] - Popup listbox background.
 * @cssprop [--rc-select-listbox-color=var(--rc-popup-color)] - Popup listbox text color.
 * @cssprop [--rc-select-shadow=var(--rc-popup-shadow)] - Popup listbox box shadow.
 * @cssprop [--rc-select-listbox-padding-block=var(--rc-popup-padding-block)] - Popup listbox block padding.
 * @cssprop [--rc-select-chip-radius=var(--rc-radius-md)] - Multi-select chip border radius.
 * @cssprop [--rc-select-chip-padding-block=0.1em] - Multi-select chip block-axis padding.
 * @cssprop [--rc-select-chip-padding-inline-start=0.3em] - Multi-select chip leading padding.
 * @cssprop [--rc-select-chip-padding-inline-end=calc(var(--rc-chip-remove-target-size, 1.5rem) + var(--rc-chip-remove-offset-inline, 0.125rem))] - Multi-select chip trailing padding, including the remove affordance.
 * @cssprop [--rc-select-chip-gap=calc(var(--rc-control-gap) * 0.8)] - Gap between chip
 *   content items.
 * @cssprop [--rc-select-chip-border=var(--rc-border)] - Multi-select chip border.
 * @cssprop {*} [--rc-select-chip-created-border=1px dashed var(--rc-accent)] - Border of a chip
 *   whose option is `created`.
 * @cssprop {*} [--rc-select-chip-created-background=var(--rc-button-bg)] - Background of a chip
 *   whose option is `created`.
 * @cssprop {<color>} [--rc-select-chip-created-text=var(--rc-accent)] - Text and icon color of a chip
 *   whose option is `created`.
 * @cssprop [--rc-chip-remove-target-size=1.5rem] - Inherited remove-target width reserved by
 *   generated multi-select chips.
 * @cssprop [--rc-chip-remove-offset-inline=0.125rem] - Inherited edge offset reserved by
 *   generated multi-select chips.
 * @cssprop [--rc-chip-touch-target-overlap-block-start=0px] - Space returned between wrapped chip rows after a touch target overlaps the field's leading padding.
 * @cssprop [--rc-chip-touch-target-overlap-block-end=0px] - Space returned between wrapped chip rows after a touch target overlaps the field's trailing padding.
 * @cssprop {<length>} [--rc-select-toggle-indicator-size=1.1em] - Toggle indicator box size. The built-in
 *   chevron fills it, and a slotted `toggle-indicator` is centered and clipped to it.
 * @cssprop [--rc-select-dialog-gap=1rem] - Gap between fullscreen dialog regions.
 * @cssprop [--rc-select-dialog-header-gap=0.5rem] - Gap between fullscreen dialog header slots.
 */
export class RCSelect extends LitElement {
  static override styles = selectStyles;

  /** Built-in text overrides; unset keys fall back to registered text, then English. */
  @property({ attribute: false })
  messages: Partial<RCSelectMessages> | undefined;

  private readonly _messages = new MessagesController(this, 'rc-select', DEFAULT_SELECT_MESSAGES, {
    overrides: () => this.messages,
  });

  // The open modal popup makes everything outside it inert, the page's body included.
  protected readonly _announcer = new LiveAnnouncer(this, {
    root: () => {
      const $dialog = this.renderRoot?.querySelector<HTMLDialogElement>('#dialog');

      return $dialog?.open ? $dialog : null;
    },
  });

  /** The resolved built-in text. Subclasses with more text resolve their own scope. */
  protected get _text(): RCSelectMessages {
    return this._messages.value;
  }

  /** Reflects whether the popup listbox is open. */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Enables selection of multiple options simultaneously. */
  @property({ type: Boolean, reflect: true })
  multiple = false;

  /** Disables the trigger and prevents the popup from opening. */
  @property({ type: Boolean, reflect: true })
  disabled = false;

  /**
   * Mirrors the slotted native `<select>`'s own `required`, for `aria-required` on the trigger.
   * Read-only in practice: set `required` on the slotted `<select>` itself, the source of truth
   * for form participation and constraint validation.
   */
  @property({ type: Boolean, reflect: true })
  required = false;

  /** Text shown in the trigger when no value is selected. */
  @property()
  placeholder = '';

  /**
   * Controls how selected values appear in the trigger.
   *
   * - `'chips'` — each selected value renders as a removable chip.
   * - `'compact'` — selected values are summarized as "First, +N more".
   * - `'auto'` — uses `'chips'` on pointer devices and `'compact'` on touch.
   */
  @property()
  display: 'auto' | 'chips' | 'compact' = 'auto';

  /**
   * Presents options in an anchored popover, a transactional modal dialog, or the native
   * select's own picker. `auto` resolves per pointer; see `_resolvePopupMode`.
   */
  @property({ attribute: 'popup-mode', reflect: true, useDefault: true })
  popupMode: RCSelectPopupMode = 'auto';

  /** Whether the leading dialog cancel action is visible. */
  @property({ attribute: 'dialog-cancel-button', reflect: true, useDefault: true })
  dialogCancelButton: 'visible' | 'hidden' = 'visible';

  /** Flex container used by `_anchorCtrl` as the positioning reference for the popup. */
  @query('#anchor')
  protected _$anchor!: HTMLElement;

  /**
   * The combobox trigger div.
   *
   * Owns `role="combobox"`, `aria-activedescendant`,
   * `aria-expanded`, and receives focus during keyboard navigation.
   */
  @query('#trigger')
  protected _$trigger!: HTMLElement;

  /** The `<rc-listbox>` popup. Receives option lists and selected-value updates from the host. */
  @query('rc-listbox')
  protected _$listbox!: RCListbox;

  @query('#dialog-host')
  protected _$dialogHost?: RCDialog;

  /**
   * Reactive set of currently selected option values.
   *
   * Drive changes through `_applySelection` rather than mutating this directly
   * so the listbox and native `<select>` stay in sync.
   */
  @state()
  protected _selectedValues: Set<string> = new Set();

  /** Transaction-local selection while a dialog popup is open. */
  @state()
  protected _pendingSelectedValues: Set<string> | null = null;

  @state()
  protected _accessibleName = '';

  protected _activePopupMode: RCSelectOpenPopupMode = 'popover';

  /** Whether `TOUCH_POINTER_QUERY` matches; resolves `popup-mode="auto"`. */
  @state()
  protected _touchPointer = false;

  private _pointerQuery: MediaQueryList | undefined;

  private readonly _onPointerQueryChange = (e: MediaQueryListEvent): void => {
    this._touchPointer = e.matches;
  };

  private _lastResolvedPopupMode: RCSelectResolvedPopupMode | undefined;

  private _warnedPopover = false;

  /** `popupMode` with `auto` resolved for the current pointer and selection mode. */
  protected get _resolvedPopupMode(): RCSelectResolvedPopupMode {
    // Hydration keeps the server's markup, rendered without a pointer; resolve as it did,
    // then re-resolve in the update that follows.
    return this._resolvePopupMode(
      this.popupMode,
      !this._hydration.serverView && this._touchPointer,
    );
  }

  /** The mode on screen: the open popup's mode, or the resolved one while closed. */
  protected get _presentedPopupMode(): RCSelectResolvedPopupMode {
    return this.open ? this._activePopupMode : this._resolvedPopupMode;
  }

  /**
   * Resolves `auto`. A mouse or touchpad gets the anchored popover. A touch screen gets the
   * native select and its OS picker for a single select, and the dialog for a multiple
   * one, which keeps chips and staged selection.
   */
  protected _resolvePopupMode(mode: RCSelectPopupMode, touch: boolean): RCSelectResolvedPopupMode {
    if (mode !== 'auto') {
      return mode;
    }

    if (!touch) {
      return 'popover';
    }

    return this.multiple ? 'dialog' : 'native';
  }

  /**
   * Warns when an author forces the popover. Its select-only combobox trigger is skipped
   * by TalkBack in Firefox for Android, so touch users should get `auto`, `dialog`, or
   * `native`.
   */
  protected _warnExplicitPopover(): void {
    console.warn(
      '[rc-select] popup-mode="popover" uses a select-only combobox trigger, which TalkBack ' +
        'in Firefox for Android does not reach. Use popup-mode="auto" (the default), ' +
        '"dialog", or "native" unless every user has a mouse or touchpad.',
      this,
    );
  }

  /**
   * Index into the chip button array for roving-tabindex chip navigation.
   *
   * `-1` means focus is on the trigger.
   */
  @state()
  protected _chipNavIndex = -1;

  /**
   * The resolved option list, as rendered in the listbox.
   *
   * `_options` is sourced from the `options` property or the slotted `<select>`.
   */
  @state()
  protected _options: ListboxOption[] = [];

  /** WeakRef to the slotted `<select>`. Refreshed on every `slotchange`; `null` when absent. */
  protected _$selectRef: WeakRef<HTMLSelectElement> | null = null;

  /** Holds the first update over a server-rendered shadow root to the server's view. */
  protected readonly _hydration = new HydrationController(this);

  protected readonly _selectController = new NativeChildController<HTMLSelectElement>(this, {
    selector: ':scope > select',
    observe: true,
    onChange: ($select) => this._setupSelect($select),
    onMissing: () => {
      if (import.meta.env.DEV) {
        warnMissingDirectChild(this, {
          selector: ':scope > select',
          message:
            '[rc-select] No direct child <select> found. Place a native <select> inside <rc-select>.',
        });
      }
    },
  });

  /**
   * Watches the slotted `<select>` for `childList`, `subtree`, and `attributes` changes
   * so the option list and disabled/multiple state stay in sync with author mutations.
   */
  protected _mutationObserver: MutationObserver | null = null;

  /** Observes associated labels so the trigger name follows label text changes. */
  protected _labelObserver: MutationObserver | null = null;

  private _defaultValue: RCSelectValue | undefined;

  private _propertyOptions: ListboxOption[] | undefined;

  private _value: RCSelectValue | undefined;

  /** Last trigger label written by the component; a different value is author-owned. */
  private readonly _$triggerLabels = new WeakMap<HTMLElement, string>();

  /** Trigger node used for the last accessible-name synchronization. */
  private _$lastTrigger: HTMLElement | undefined;

  /** Placeholder or built-in text last written as the trigger's name, while no label names it. */
  private _triggerFallback: string | undefined;

  private _selectionInitialized = false;

  /** True while `_applyPickerGuard` has force-disabled the slotted multiple `<select>`. */
  protected _pickerGuardActive = false;

  /** Consumer's `disabled` state on the select before the picker guard forced it; restored on teardown. */
  protected _pickerGuardConsumerDisabled = false;

  /** Form currently carrying the picker guard's `formdata` listener. */
  protected _pickerGuardForm: HTMLFormElement | null = null;

  /** Adopts the native selection after an uncanceled reset of the select's form. */
  protected readonly _formReset = new FormResetController(this, {
    control: () => this._$selectRef?.deref(),
    onReset: () => this._adoptResetSelection(),
  });

  /** Accumulated printable characters for type-ahead matching; cleared after 500 ms idle. */
  protected _typeAheadBuffer = '';

  /** `window.setTimeout` handle for resetting `_typeAheadBuffer`; cancel before modifying. */
  protected _typeAheadTimer = 0;

  /**
   * Manages `aria-activedescendant` on `_$trigger` and keyboard cursor position
   * within `_$listbox.navigableItems`.
   */
  protected _activeDescendantCtrl = new ActiveDescendantController(this, {
    host: () => this._$activeDescendantHost,
    items: () => this._$listbox?.navigableItems ?? [],
  });

  /** Manages CSS-anchored (or JS-fallback) placement of `_$listbox` relative to `_$anchor`. */
  protected _anchorCtrl = new AnchorController(this, {
    anchor: () => this._$anchor ?? null,
    floating: () => this._$listbox ?? null,
    shadowHost: () => this,
    placement: 'block-end-start',
    offset: 2,
    disabled: () => !this.open || this._activePopupMode === 'dialog',
  });

  private _listboxPointerEvent: Event | undefined;

  /**
   * Captures the event whose dispatch can activate an option. Mouse, touch, and assistive
   * technology activate on pointerdown, pointerup, and click respectively.
   */
  protected readonly _onListboxPointer = {
    handleEvent: (e: Event) => {
      this._listboxPointerEvent = e.isTrusted ? e : undefined;

      // Closing can render the option out of the list, so its touchend no longer reaches the list.
      // The list's own listener stays, so browsers know beforehand that touchend can be canceled.
      if (e.type === 'pointerup' && (e as PointerEvent).pointerType === 'touch') {
        e.composedPath()[0]?.addEventListener('touchend', this._onListboxTouchEnd, {
          once: true,
          passive: false,
        });
      }
    },
    capture: true,
  };

  /**
   * A touch picks on pointerup and closes the popup before the browser sends the tap's mouse
   * events and click, which would then land on the page underneath. Canceling touchend stops them.
   */
  protected readonly _onListboxTouchEnd = {
    handleEvent: (e: Event) => {
      if (!this.open && e.cancelable) {
        e.preventDefault();
      }
    },
    passive: false,
  };

  private _dialogKeyEvent: KeyboardEvent | undefined;

  /** Captures the key whose dispatch can change the dialog list's selection. */
  private readonly _onDialogKey = {
    handleEvent: (e: KeyboardEvent) => {
      this._dialogKeyEvent = e;
    },
    capture: true,
  };

  /**
   * Whether the current list change only stages a single choice: arrow keys select as they move,
   * and a held key may have opened the dialog. Every other change is a deliberate pick.
   */
  private get _isStagingKey(): boolean {
    const key = this._dialogKeyEvent;

    if (!key || key.eventPhase === Event.NONE) {
      return false;
    }

    return key.repeat || (key.key !== 'Enter' && key.key !== ' ');
  }

  /** The native select while the browser may focus it to report it as invalid. */
  private _reportedSelect: {
    $select: HTMLSelectElement;
    $slot: HTMLSlotElement;
    tabindex: string | null;
  } | null = null;

  /** Whether the reported select passed its focus to the trigger, which still has it. */
  private _reportedFocus = false;

  /** True from a `_refocusTrigger()` blur until the trigger has focus again. */
  protected _refocusingTrigger = false;

  protected _popoverCtrl = new PopoverController(this, {
    element: () => this._$listbox ?? null,
    // Android Back closes the open list instead of leaving the page.
    onCloseRequest: () => this.closePopup(),
  });

  /** Element that owns `aria-activedescendant` for the currently rendered popup. */
  protected get _$activeDescendantHost(): HTMLElement | null {
    return this._$trigger ?? null;
  }

  private _labelClickRoot: Node | undefined;

  /** The trigger or native select when it had focus before the current render; see `updated()`. */
  private _$focusedControl: HTMLElement | null = null;

  override connectedCallback() {
    super.connectedCallback();

    this.addEventListener('focusout', this._onReportFocusOut);
    document.addEventListener('click', this._onDocClick, { capture: true });
    document.addEventListener('keydown', this._onDocKeyDown, { capture: true });
    this._pointerQuery = window.matchMedia(TOUCH_POINTER_QUERY);
    this._touchPointer = this._pointerQuery.matches;
    this._pointerQuery.addEventListener('change', this._onPointerQueryChange);
    this._labelClickRoot = this.getRootNode();
    this._labelClickRoot.addEventListener('click', this._onGuardedLabelClick);

    // Reconnect keeps the same select (NativeChildController only re-fires on
    // identity change), so re-attach form listeners directly.
    const $select = this._$selectRef?.deref();

    if ($select) {
      this._syncFormListeners($select.form);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();

    document.removeEventListener('click', this._onDocClick, { capture: true });

    document.removeEventListener('keydown', this._onDocKeyDown, {
      capture: true,
    });

    this._labelClickRoot?.removeEventListener('click', this._onGuardedLabelClick);
    this._labelClickRoot = undefined;
    this._pointerQuery?.removeEventListener('change', this._onPointerQueryChange);
    this._pointerQuery = undefined;
    this._listboxPointerEvent = undefined;

    this._mutationObserver?.disconnect();
    this._labelObserver?.disconnect();
    this.removeEventListener('focusout', this._onReportFocusOut);
    this._hideReportedSelect();
    this._syncFormListeners(null);
    this._announcer.dispose();
  }

  override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);

    const $trigger = this._$trigger ?? null;
    const $select = this._$selectRef?.deref();

    this._$focusedControl = null;

    if ($trigger && (this.renderRoot as ShadowRoot).activeElement === $trigger) {
      this._$focusedControl = $trigger;
    } else if ($select?.matches(':focus')) {
      this._$focusedControl = $select;
    }

    // Name the popup in the first render: naming it once the trigger exists,
    // in updated(), would schedule a second render.
    if ($select && !this._$lastTrigger) {
      this._accessibleName = nativeLabelText($select, this) ?? '';
    }
  }

  override updated(changed: PropertyValues) {
    super.updated(changed);

    this.toggleAttribute('has-value', this._selectedValues.size > 0);

    const $select = this._$selectRef?.deref();

    if (
      $select &&
      (this._$trigger !== this._$lastTrigger ||
        (this._triggerFallback !== undefined &&
          this._triggerFallback !== (this.placeholder || this._text.options)))
    ) {
      // A new trigger, or a placeholder or locale change while the fallback names it.
      this._syncAccessibleName($select);
    }

    const resolvedPopupMode = this._resolvedPopupMode;

    if (resolvedPopupMode !== this._lastResolvedPopupMode) {
      const previous = this._lastResolvedPopupMode;

      this._lastResolvedPopupMode = resolvedPopupMode;

      // The native select is the control in native mode, so it can't stay guarded. The
      // first resolution is left to `_setupSelect`, which reads `disabled` before guarding.
      if ($select && previous !== undefined) {
        this._applyPickerGuard($select);
      }
    }

    // In native mode the select is the control, so `disabled` on the host must reach it. Wait
    // for `_setupSelect` to read the select's own state before writing it back.
    if (
      $select &&
      this._mutationObserver &&
      resolvedPopupMode === 'native' &&
      $select.disabled !== this.disabled
    ) {
      $select.disabled = this.disabled;
    }

    // Chips appearing or going swap a dialog-mode trigger between a whole-field button and a
    // button beside the chips, and a switch into or out of native mode swaps the trigger and
    // the native select. Keep focus on the control when its element changes, once the picker
    // guard has released a select that takes focus.
    const $focusTarget = this._$focusTarget;

    if (this._$focusedControl && $focusTarget && $focusTarget !== this._$focusedControl) {
      $focusTarget.focus();
    }

    this._$focusedControl = null;

    if (
      import.meta.env.DEV &&
      changed.has('popupMode') &&
      this.popupMode === 'popover' &&
      !this._warnedPopover
    ) {
      this._warnedPopover = true;
      this._warnExplicitPopover();
    }

    // Start loading before the first dialog open or chip render needs it.
    if (resolvedPopupMode === 'dialog') {
      void defineDialog();
    }

    if (this.multiple) {
      void defineChips();
    }
  }

  /**
   * Forwards focus to the trigger. The host itself is never in the tab order, so without this
   * override, calling `.focus()` on `<rc-select>` (as `rc-field` does when treating it as a
   * control provider) would be a no-op.
   */
  override focus(options?: FocusOptions): void {
    this._$focusTarget?.focus(options);
  }

  /** Forwards blur to the trigger; see `focus()`. */
  override blur(): void {
    this._$focusTarget?.blur();
  }

  /** The trigger, or in native mode the native select itself. */
  private get _$focusTarget(): HTMLElement | null {
    return this._presentedPopupMode === 'native'
      ? (this._$selectRef?.deref() ?? null)
      : (this._$trigger ?? null);
  }

  /** Opens the popup listbox if not already open or disabled. */
  openPopup() {
    if (this.open || this.disabled) {
      return;
    }

    const popupMode = this._resolvedPopupMode;

    // The native select opens its own picker.
    if (popupMode === 'native') {
      return;
    }

    this._activePopupMode = popupMode;

    if (this._activePopupMode === 'dialog') {
      this._pendingSelectedValues = new Set(this._selectedValues);
      this.open = true;
      this.requestUpdate();

      void this.updateComplete.then(async () => {
        await defineDialog();

        const $dialogHost = this._$dialogHost;

        if (!this.open || this._activePopupMode !== 'dialog' || !$dialogHost) {
          return;
        }

        await $dialogHost.updateComplete;

        if (!this.open || this._activePopupMode !== 'dialog') {
          return;
        }

        this._showListboxSelection(this._dialogSelectedValues);
        $dialogHost.showModal();
        this._focusDialogContent();
        this.dispatchEvent(new CustomEvent('rc-select-open', { bubbles: true, composed: true }));
      });

      return;
    }

    this.open = true;
    // A listbox rendered after a switch out of native mode has never seen the selection.
    this._showListboxSelection(this.selectedValues);
    this._activateSelectedOrFirst();
    this._popoverCtrl.sync(true);
    this._anchorCtrl.update();

    this.dispatchEvent(new CustomEvent('rc-select-open', { bubbles: true, composed: true }));
    this.requestUpdate();
  }

  /**
   * Closes the popup listbox.
   *
   * @param returnFocus - when `true` (default), returns focus to the trigger
   */
  closePopup(returnFocus = true) {
    if (!this.open) {
      return;
    }

    if (this._activePopupMode === 'dialog') {
      this._discardDialogSelection();
      // The dialog may not have upgraded yet when closed during its first load.
      this._$dialogHost?.close?.('cancel');
      this._finishDialogClose(returnFocus);

      return;
    }

    this.open = false;
    this._popoverCtrl.sync(false);
    this._activeDescendantCtrl.clear();

    if (returnFocus) {
      this._$trigger?.focus();
    }

    this.dispatchEvent(new CustomEvent('rc-select-close', { bubbles: true, composed: true }));
  }

  /**
   * Current selection. Host writes update selection silently; user interaction
   * emits `rc-select-change`.
   */
  get value(): RCSelectValue {
    return this.multiple ? this.selectedValues : (this.selectedValues[0] ?? '');
  }

  set value(value: RCSelectValue | undefined) {
    const oldValue = this._value;

    this._value = value;

    if (value === undefined) {
      this.requestUpdate('value', oldValue);

      return;
    }

    this._selectionInitialized = true;
    this._applySelection(this._normalizeValue(value));
    this.requestUpdate('value', oldValue);
  }

  /** Initial uncontrolled selection, applied before user or native state owns the value. */
  get defaultValue(): RCSelectValue | undefined {
    return this._defaultValue;
  }

  set defaultValue(value: RCSelectValue | undefined) {
    const oldValue = this._defaultValue;

    this._defaultValue = value;

    if (!this._selectionInitialized && this._value === undefined && value !== undefined) {
      this._applySelection(this._normalizeValue(value));
    }

    this.requestUpdate('defaultValue', oldValue);
  }

  /** Programmatic option source. Omit to derive options from the slotted `<select>`. */
  get options(): ListboxOption[] | undefined {
    return this._propertyOptions ? [...this._propertyOptions] : undefined;
  }

  set options(options: ListboxOption[] | undefined) {
    const oldValue = this._propertyOptions;

    this._propertyOptions = options ? [...options] : undefined;
    this._syncOptions(this._currentOptions());
    this._mirrorOptionsToNativeSelect();
    this.requestUpdate('options', oldValue);
  }

  /** Selected values as a consistently-array-shaped convenience getter. */
  get selectedValues(): string[] {
    return [...this._selectedValues];
  }

  /** `ListboxOption` objects for the current selection; falls back to label-only stubs for unknown values. */
  protected get selectedOptions(): ListboxSelectableOption[] {
    return this._selectedOptionsFor(this.selectedValues);
  }

  /**
   * Applies an already-normalized array of values as the current selection.
   *
   * In single-select mode only the first value is kept. Syncs `_$listbox` and the
   * native `<select>` but does NOT dispatch `rc-select-change`.
   *
   * @param fromUser - pass `true` only for a selection driven by real user interaction, so
   *   `_syncNativeSelect` dispatches native `input`/`change` on the underlying `<select>` (a
   *   programmatic `value`/`defaultValue` write is not a native interaction and relies on an
   *   external `sync()` call instead, the same as `rc-textarea`'s controlled-value contract)
   */
  protected _applySelection(values: string[], fromUser = false): void {
    this._setSelection(values);
    this._syncNativeSelect(fromUser);
  }

  /**
   * Whether an authored `<option value="">` is listed as a choice, as the native picker lists
   * it. Choosing it clears the value. A multiple select lists none and never selects one.
   */
  protected get _offersEmptyOption(): boolean {
    return !this.multiple;
  }

  /** Marks `values` selected in the listbox, or the empty option while a single select has none. */
  protected _showListboxSelection(values: string[]): void {
    this._$listbox?.setSelectedValues(
      values.length === 0 && this._offersEmptyOption ? [''] : values,
    );
  }

  /** Clears empty-value options a multiple select can't list, so the form doesn't submit them. */
  private _dropEmptyMultipleSelection(): void {
    const $select = this._$selectRef?.deref();

    if (!$select?.multiple) {
      return;
    }

    for (const $option of Array.from($select.selectedOptions)) {
      if (!$option.value) {
        $option.selected = false;
      }
    }
  }

  /** Updates presentation from a value list without changing native option flags. */
  private _setSelection(values: string[]): void {
    // An empty value is no selection; a listed empty option shows it.
    const nonEmpty = values.filter((value) => value !== '');
    const selectedValues = this.multiple ? nonEmpty : nonEmpty.slice(0, 1);

    this._selectedValues = new Set(selectedValues);
    this._showListboxSelection(selectedValues);

    if (this.open && this._activePopupMode === 'dialog' && this._pendingSelectedValues) {
      this._pendingSelectedValues = new Set(selectedValues);
    }

    this.requestUpdate();
  }

  /** Document-capture click handler that closes the popup when a click lands outside `this`. */
  protected _onDocClick = (e: MouseEvent) => {
    if (!this.open) {
      return;
    }

    if (!e.composedPath().includes(this)) {
      this.closePopup(false);
    }
  };

  /** Document-capture keydown handler; closes the popup on `Escape`. */
  protected _onDocKeyDown = (e: KeyboardEvent) => {
    if (!this.open) {
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();

      this.closePopup();
    }
  };

  /**
   * Suppress the native `<select>`'s default click action. The hidden select is clicked when its
   * `<label for>` is activated, by a tap or a screen reader, so focus the enhanced control as a
   * native label would.
   */
  protected _onNativeSelectClick = (e: Event) => {
    if (this._presentedPopupMode === 'native') {
      return;
    }

    e.preventDefault();

    if (!this.disabled) {
      this.focus();
    }
  };

  /**
   * Lets the browser report the hidden select. After `invalid`, a failed submit focuses the first
   * invalid control and shows a message there, but skips one that can't take focus: the form
   * would stay put with no explanation. The select stays out of the tab order meanwhile.
   *
   * A `multiple` select is disabled by the picker guard; see `_handleFormSubmit`.
   */
  protected _onNativeSelectInvalid = (): void => {
    const $select = this._$selectRef?.deref();
    const $slot = $select?.assignedSlot;

    if (
      !$select ||
      !$slot ||
      this._presentedPopupMode === 'native' ||
      this._pickerGuardActive ||
      this._reportedSelect
    ) {
      return;
    }

    this._reportedSelect = { $select, $slot, tabindex: $select.getAttribute('tabindex') };
    $slot.classList.add('reporting');
    $slot.setAttribute('aria-hidden', 'true');
    $select.tabIndex = -1;

    // checkValidity() and a canceled event never move focus here.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!this.matches(':focus-within')) {
          this._hideReportedSelect();
        }
      }),
    );
  };

  /** Passes focus from the reported select to the trigger, without opening a combobox list. */
  protected _onNativeSelectFocus = (): void => {
    if (!this._reportedSelect) {
      return;
    }

    this._refocusingTrigger = true;
    this.focus();
    this._refocusingTrigger = false;
    this._reportedFocus = true;
  };

  /** The browser's message needs the select rendered until focus leaves the control. */
  private readonly _onReportFocusOut = (event: FocusEvent): void => {
    const $next = event.relatedTarget;

    if (
      !this._reportedSelect ||
      ($next instanceof Node && (this.contains($next) || this.renderRoot.contains($next)))
    ) {
      return;
    }

    // Firefox keeps its message open, and doesn't focus the select for another failed submit,
    // until it sees a blur. The real one came before it was watching.
    if (this._reportedFocus) {
      this._reportedFocus = false;
      this._reportedSelect.$select.dispatchEvent(new FocusEvent('blur'));
    }

    this._hideReportedSelect();
  };

  private _hideReportedSelect($only?: HTMLSelectElement): void {
    const reported = this._reportedSelect;

    if (!reported || ($only && reported.$select !== $only)) {
      return;
    }

    this._reportedSelect = null;
    reported.$slot.classList.remove('reporting');
    reported.$slot.removeAttribute('aria-hidden');

    if (reported.tabindex === null) {
      reported.$select.removeAttribute('tabindex');
    } else {
      reported.$select.setAttribute('tabindex', reported.tabindex);
    }
  }

  /** In native mode the select is the control, so mirror the user's changes to it. */
  protected _onNativeSelectChange = (): void => {
    if (this._presentedPopupMode !== 'native') {
      return;
    }

    this._setSelection(this._selectedValuesFromNativeSelect());
    this._dropEmptyMultipleSelection();
    this._selectionInitialized = true;
    this._dispatchChange();
  };

  /** A guarded native select is disabled, so its label cannot forward a click to it. */
  private readonly _onGuardedLabelClick = (e: Event): void => {
    const $select = this._$selectRef?.deref();

    if (!this._pickerGuardActive || !$select || this.disabled || e.defaultPrevented) {
      return;
    }

    for (const entry of e.composedPath()) {
      if (entry instanceof HTMLLabelElement) {
        if (entry.control === $select) {
          e.preventDefault();
          this.focus();
        }

        return;
      }

      if (
        entry === this ||
        (entry instanceof Element && entry.matches(DEFAULT_INTERACTIVE_SELECTOR))
      ) {
        return;
      }
    }
  };

  /**
   * Countermeasure for select["multiple"] bug in Firefox for Android / GeckoView.
   *
   * Works around a GeckoView bug where tapping anywhere inside an
   * ancestor `<label>`'s bounds opens the native picker dialog of a wrapped
   * `<select multiple>`, even though the select is hidden and the tap landed on this
   * component's own UI.
   *
   * Label activation on a disabled control is a spec-defined no-op, so the slotted select
   * is force-disabled after upgrade while it is `multiple`. A disabled select submits
   * nothing, so form submission is restored by appending the current selection in a
   * `formdata` listener on the owning form (`_handleFormData`). A disabled select is also
   * barred from native constraint validation, so `_handleFormSubmit` enforces its
   * `ValidityState` at submit time instead.
   *
   * Scoped to multiple selects: the single-select picker path is already suppressed by
   * `_onNativeSelectClick`. Pre-upgrade behavior is unaffected — the guard
   * only applies once the component initializes.
   *
   * @see https://bugzilla.mozilla.org/show_bug.cgi?id=1475723
   */
  protected _applyPickerGuard($select: HTMLSelectElement): void {
    const guard = $select.multiple && this._resolvedPopupMode !== 'native';

    if (guard && !this._pickerGuardActive) {
      this._pickerGuardActive = true;
      this._pickerGuardConsumerDisabled = $select.disabled;

      $select.disabled = true;
    } else if (!guard && this._pickerGuardActive) {
      this._pickerGuardActive = false;

      $select.disabled = this._pickerGuardConsumerDisabled;
    } else if (guard && !$select.disabled) {
      // The guard holds `disabled` present, so only the consumer removes it —
      // capture that as enable intent, mirror it on the host, and re-assert the
      // guard. (The reverse — consumer setting disabled while guarded — is a
      // same-value attribute write whose mutation record is indistinguishable
      // from the guard's own writes; disabling is driven through the host
      // instead.)
      this._pickerGuardConsumerDisabled = false;
      this.disabled = false;

      $select.disabled = true;
    }

    this._syncFormListeners($select.form);
  }

  /** Moves form listeners to `$form`; pass `null` to detach. */
  protected _syncFormListeners($form: HTMLFormElement | null): void {
    this._pickerGuardForm?.removeEventListener('formdata', this._handleFormData);

    this._pickerGuardForm?.removeEventListener('submit', this._handleFormSubmit, {
      capture: true,
    });

    this._pickerGuardForm = $form;
    this._formReset.setForm($form);

    if (!$form) {
      return;
    }

    if (!this._pickerGuardActive) {
      return;
    }

    $form.addEventListener('formdata', this._handleFormData);
    // Capture so invalid submissions are canceled before consumer submit handlers run.
    $form.addEventListener('submit', this._handleFormSubmit, { capture: true });
  }

  /** Returns whether the guarded select would be a successful native form control. */
  protected _isPickerFormEligible($select: HTMLSelectElement): boolean {
    if (!this._pickerGuardActive || this.disabled || this._pickerGuardConsumerDisabled) {
      return false;
    }

    for (let $ancestor = $select.parentElement; $ancestor; $ancestor = $ancestor.parentElement) {
      if (!($ancestor instanceof HTMLFieldSetElement) || !$ancestor.disabled) {
        continue;
      }

      const $firstLegend = Array.from($ancestor.children).find(
        ($child): $child is HTMLLegendElement => $child instanceof HTMLLegendElement,
      );

      if (!$firstLegend?.contains($select)) {
        return false;
      }
    }

    return true;
  }

  /** Returns values of selected options that a native select would submit. */
  protected _selectedFormValues($select: HTMLSelectElement): string[] {
    return Array.from($select.selectedOptions)
      .filter(($option) => {
        if ($option.disabled) {
          return false;
        }

        const $group = $option.parentElement;

        return !($group instanceof HTMLOptGroupElement && $group.disabled);
      })
      .map(($option) => $option.value);
  }

  /**
   * Appends the current selection to the owning form's entry list.
   *
   * Replaces the submission the select would have produced were it
   * not force-disabled by `_applyPickerGuard`.
   *
   * Append-only: entries from other same-named controls in the form
   * are left alone.
   */
  protected _handleFormData = (e: FormDataEvent) => {
    const $select = this._$selectRef?.deref();
    const $form = e.currentTarget;

    if (
      !($form instanceof HTMLFormElement) ||
      !$select ||
      $select.form !== $form ||
      !$select.name ||
      !this._isPickerFormEligible($select)
    ) {
      return;
    }

    for (const value of this._selectedFormValues($select)) {
      e.formData.append($select.name, value);
    }
  };

  /** Adopts native values after an uncanceled form reset without dispatching change events. */
  protected _adoptResetSelection(): void {
    // A reset restores the browser's fallback choice along with the authored selection.
    const discardFallback = !this._holdsImplicitSelection && this._hasImplicitNativeSelection();
    const selectedValues = discardFallback ? [] : this._selectedValuesFromNativeSelect();
    const oldValue = this._value;

    if (this._value !== undefined) {
      this._value = Array.isArray(this._value) ? [...selectedValues] : (selectedValues[0] ?? '');
    }

    this._selectionInitialized = true;

    if (discardFallback) {
      this._applySelection([]);
    } else {
      this._setSelection(selectedValues);
      this._dropEmptyMultipleSelection();
    }

    if (this.open && this._activePopupMode === 'dialog') {
      this._discardDialogSelection();
    }

    this._afterFormReset();

    if (this._value !== oldValue) {
      this.requestUpdate('value', oldValue);
    }
  }

  /** Hook for subclasses to resynchronize state derived from the selection after reset. */
  protected _afterFormReset(): void {}

  /**
   * Enforces the slotted select's constraints at submit time.
   *
   * Mirrors native scoping: skipped for `novalidate`
   * forms and `formnovalidate` submitters, and never runs for `form.submit()`
   *
   * The native validation bubble cannot render on a hidden control, so a
   * cancelable `invalid` event is fired on the select (matching native
   * reporting) and focus moves to the trigger unless the consumer cancels it.
   */
  protected _handleFormSubmit = (e: SubmitEvent) => {
    const $select = this._$selectRef?.deref();
    const $form = e.currentTarget;

    if (
      !($form instanceof HTMLFormElement) ||
      !$select ||
      $select.form !== $form ||
      !this._isPickerFormEligible($select)
    ) {
      return;
    }

    const $submitter = e.submitter as HTMLButtonElement | HTMLInputElement | null;

    if ($form.noValidate || $submitter?.formNoValidate) {
      return;
    }

    if ($select.validity.valid) {
      return;
    }

    e.preventDefault();

    const showFallbackUI = $select.dispatchEvent(new Event('invalid', { cancelable: true }));

    if (showFallbackUI) {
      this._$trigger?.focus();
    }
  };

  /**
   * Resolves the slotted `<select>` on every `slotchange`, wires `_mutationObserver`,
   * and seeds initial state via `queueMicrotask` to stay safe inside framework reactive passes.
   */
  protected _handleSelectSlotChange() {
    this._selectController.sync();
  }

  protected _setupSelect($select: HTMLSelectElement | null) {
    if (this._hydration.serverView) {
      // Hydration adopts the server markup as rendered from no select; read the
      // select after that first update so its state renders as a change.
      void this.updateComplete.then(() => {
        if (this._selectController.child === $select) {
          this._setupSelect($select);
        }
      });

      return;
    }

    // Disconnect synchronously so the old observer stops immediately.
    this._mutationObserver?.disconnect();
    this._mutationObserver = null;
    this._labelObserver?.disconnect();
    this._labelObserver = null;

    const $previous = this._$selectRef?.deref();

    if ($previous) {
      $previous.removeEventListener('click', this._onNativeSelectClick);
      $previous.removeEventListener('change', this._onNativeSelectChange);
      $previous.removeEventListener('invalid', this._onNativeSelectInvalid);
      $previous.removeEventListener('focus', this._onNativeSelectFocus);
      this._hideReportedSelect($previous);

      if (this._pickerGuardActive) {
        $previous.disabled = this._pickerGuardConsumerDisabled;
      }
    }

    this._pickerGuardActive = false;
    this._syncFormListeners(null);

    this._$selectRef = $select ? new WeakRef($select) : null;

    if (!$select) {
      return;
    }

    $select.addEventListener('click', this._onNativeSelectClick);
    $select.addEventListener('change', this._onNativeSelectChange);
    $select.addEventListener('invalid', this._onNativeSelectInvalid);
    $select.addEventListener('focus', this._onNativeSelectFocus);

    // Defer all DOM reads/mutations so this handler is instantaneous when
    // slotchange fires synchronously inside a framework reactive update pass
    // (e.g. SolidJS runUpdates on second+ mount, when shadow DOM already exists).
    queueMicrotask(() => {
      if (!$select.isConnected) {
        return;
      }

      this.multiple = $select.multiple;
      this.disabled = $select.disabled;
      this.required = $select.required;
      this._syncOptionsFromSelect($select);
      this._applyPickerGuard($select);

      this._mutationObserver = new MutationObserver(() => {
        const $current = this._$selectRef?.deref();

        if (!$current) {
          return;
        }

        this.multiple = $current.multiple;
        this.required = $current.required;

        // While the picker guard holds the select disabled, its `disabled`
        // attribute reflects the guard, not author intent — don't echo it.
        if (!this._pickerGuardActive) {
          this.disabled = $current.disabled;
        }

        this._applyPickerGuard($current);

        if (this._propertyOptions !== undefined) {
          this._applySelectionFromCurrentSource();
          this._syncAccessibleName($current);

          return;
        }

        this._syncOptionsFromSelect($current);
        this._syncAccessibleName($current);
      });

      this._mutationObserver.observe($select, {
        childList: true,
        subtree: true,
        attributes: true,
      });

      this._syncAccessibleName($select);
    });
  }

  /**
   * Derives options from `$select` (or defers to `_propertyOptions` when set)
   * and re-applies selection from the current authoritative source.
   */
  protected _syncOptionsFromSelect($select: HTMLSelectElement) {
    if (this._propertyOptions !== undefined) {
      this._syncOptions(this._propertyOptions);
      this._mirrorOptionsToNativeSelect();
      this._applySelectionFromCurrentSource();

      return;
    }

    const options = this._optionsFromSelect($select);

    this._syncOptions(options);
    this._applySelectionFromCurrentSource();
    this._syncAccessibleName($select);
  }

  /**
   * Picks the correct selection source in priority order:
   * controlled `_value` → initial `_defaultValue` → live native `<select>` selection.
   */
  protected _applySelectionFromCurrentSource(): void {
    if (this._value !== undefined) {
      this._applySelection(this._normalizeValue(this._value));

      return;
    }

    if (!this._selectionInitialized && this._defaultValue !== undefined) {
      this._selectionInitialized = true;
      this._applySelection(this._normalizeValue(this._defaultValue));

      return;
    }

    const initialized = this._selectionInitialized;

    this._selectionInitialized = true;

    if (!initialized && !this._holdsImplicitSelection && this._hasImplicitNativeSelection()) {
      // Nothing is marked selected, so the browser's fallback choice isn't a selection.
      this._applySelection([]);

      return;
    }

    // Keep pre-upgrade choices and preserve individual flags when options share a value.
    this._setSelection(this._selectedValuesFromNativeSelect());
    this._dropEmptyMultipleSelection();
  }

  /**
   * Whether the browser's fallback choice counts as the selection. A single select holds it,
   * as a native select does: a consumer who wants an empty start adds an `<option value="">`.
   * A multiple select discards it, since only a select made `multiple` late keeps one.
   */
  protected get _holdsImplicitSelection(): boolean {
    return !this.multiple;
  }

  /**
   * Whether the native selection is only the browser's fallback: no option is marked
   * `selected`, and the one selected option is the first enabled one. A single select
   * always selects that option, and a select made `multiple` after its options were
   * added keeps it. A user who chose exactly that option before upgrade looks the same.
   */
  private _hasImplicitNativeSelection(): boolean {
    const $select = this._$selectRef?.deref();

    if (!$select) {
      return false;
    }

    const $options = Array.from($select.options);

    if ($options.some(($option) => $option.defaultSelected)) {
      return false;
    }

    const $selected = $select.selectedOptions;

    return (
      $selected.length === 1 &&
      $selected[0] === $options.find(($option) => !$option.matches(':disabled'))
    );
  }

  /** Writes `_options` and pushes the list to `_$listbox` when it is mounted. */
  protected _syncOptions(options: ListboxOption[]): void {
    this._options = this._offersEmptyOption
      ? [...options]
      : options.filter((option) => option.kind === 'action' || option.value !== '');

    if (this._$listbox) {
      this._$listbox.options = this._options;
    }
  }

  /** Returns `_propertyOptions` when set; otherwise reads live from the slotted `<select>`. */
  protected _currentOptions(): ListboxOption[] {
    if (this._propertyOptions !== undefined) {
      return this._propertyOptions;
    }

    const $select = this._$selectRef?.deref();

    return $select ? this._optionsFromSelect($select) : [];
  }

  /**
   * Maps native `<option>` nodes to `ListboxOption` objects, as the native picker lists them.
   *
   * Hidden options are skipped, and so is an empty-value option without text, which would be a
   * nameless row. `_syncOptions` drops empty-value options where they aren't offered.
   */
  protected _optionsFromSelect($select: HTMLSelectElement): ListboxOption[] {
    const options: ListboxOption[] = [];
    // A native <option> can't say it's new, so a created option keeps the mark
    // it had while the element inserted it.
    const created = new Set(
      this._options.flatMap((option) =>
        option.kind !== 'action' && option.created ? [option.value] : [],
      ),
    );

    for (const $option of $select.options) {
      if ($option.hidden || (!$option.value && !$option.text.trim())) {
        continue;
      }

      options.push({
        value: $option.value,
        label: $option.text,
        disabled: $option.disabled,
        ...(created.has($option.value) && { created: true }),
      });
    }

    return options;
  }

  /** Returns values of currently selected `<option>` nodes; falls back to `selectedValues` when no native select is present. */
  protected _selectedValuesFromNativeSelect(): string[] {
    const $select = this._$selectRef?.deref();

    if (!$select) {
      return this.selectedValues;
    }

    return Array.from($select.selectedOptions, ($opt) => $opt.value).filter(Boolean);
  }

  /**
   * Rebuilds native `<select>` options from `_propertyOptions`.
   *
   * Only runs when `_propertyOptions` is set; pauses then resumes `_mutationObserver`
   * while writing to avoid re-entrant sync.
   */
  protected _mirrorOptionsToNativeSelect(): void {
    const $select = this._$selectRef?.deref();

    if (!$select || this._propertyOptions === undefined) {
      return;
    }

    this._mutationObserver?.disconnect();
    $select.replaceChildren();

    for (const opt of this._propertyOptions) {
      const $option = document.createElement('option');

      $option.value = opt.value;
      $option.text = opt.label;
      $option.disabled = opt.disabled ?? false;
      $option.selected = this._selectedValues.has(opt.value);

      $select.add($option);
    }

    this._mutationObserver?.observe($select, {
      childList: true,
      subtree: true,
      attributes: true,
    });
  }

  /**
   * Upserts a single option into `_options` (and `_propertyOptions` when set)
   * and adds the corresponding `<option>` to the native `<select>` if absent.
   */
  protected _addOption(option: ListboxOption): void {
    const options = this._options.some((opt) => opt.value === option.value)
      ? this._options.map((opt) => (opt.value === option.value ? option : opt))
      : [...this._options, option];

    if (this._propertyOptions !== undefined) {
      this._propertyOptions = options;
    }

    this._syncOptions(options);

    const $select = this._$selectRef?.deref();

    if (!$select || Array.from($select.options).some(($opt) => $opt.value === option.value)) {
      return;
    }

    const $option = document.createElement('option');

    $option.value = option.value;
    $option.text = option.label;
    $option.disabled = option.disabled ?? false;
    $option.selected = this._selectedValues.has(option.value);

    $select.add($option);
  }

  /** Coerces `RCSelectValue` (string or string[]) to `string[]`; returns `[]` for empty-string singles. */
  protected _normalizeValue(value: RCSelectValue): string[] {
    return Array.isArray(value) ? value : value ? [value] : [];
  }

  /**
   * Names the trigger from the native select's label, preserving an explicit trigger name.
   */
  protected _syncAccessibleName($sel: HTMLSelectElement): void {
    const $trigger = this._$trigger;

    if (!$trigger) {
      return;
    }

    this._$lastTrigger = $trigger;

    const currentLabel = $trigger.getAttribute('aria-label');
    const authored = currentLabel && currentLabel !== this._$triggerLabels.get($trigger);

    if (authored) {
      this._accessibleName = currentLabel;
      this._triggerFallback = undefined;
    } else {
      const name = nativeLabelText($sel, this);
      const triggerLabel = name ?? (this.placeholder || this._text.options);

      this._accessibleName = name ?? '';
      this._triggerFallback = name === undefined ? triggerLabel : undefined;
      this._$triggerLabels.set($trigger, triggerLabel);

      // A dialog-mode opener button is named by its content; see `_renderTriggerName`.
      if ($trigger.localName === 'button') {
        $trigger.removeAttribute('aria-label');
      } else if (currentLabel !== triggerLabel) {
        $trigger.setAttribute('aria-label', triggerLabel);
      }
    }

    this._labelObserver?.disconnect();

    // The select's own observer resyncs when its aria-label changes. Skip `labels`
    // while it names the select: each read registers a live list that slows
    // every later attribute write in the document until garbage collection.
    if ($sel.getAttribute('aria-label')?.trim()) {
      return;
    }

    this._labelObserver ??= new MutationObserver(() => this._syncAccessibleName($sel));

    for (const $label of $sel.labels ?? []) {
      this._labelObserver.observe($label, {
        attributes: true,
        characterData: true,
        childList: true,
        subtree: true,
      });
    }
  }

  /**
   * Handles `rc-listbox-change` from the popup.
   *
   * Stops propagation, mutates `_selectedValues`, syncs state, and fires
   * `rc-select-change`.
   */
  protected _handleListboxChange(e: CustomEvent) {
    const detail = e.detail as RCListboxChangeEvent;
    const source = this._listboxPointerEvent;
    // The change is synchronous with the source event. Ignored clicks and canceled
    // gestures have finished dispatching by the time a keyboard change arrives.
    const pointerActivation = source !== undefined && source.eventPhase !== Event.NONE;

    this._listboxPointerEvent = undefined;

    if (detail.reason === 'action') {
      e.stopPropagation();

      return;
    }

    const { optionValue, value, selected } = detail;
    const activatedValue = optionValue ?? (Array.isArray(value) ? value.at(-1) : value);

    if (activatedValue === undefined) {
      return;
    }

    e.stopPropagation();

    // The listbox toggles off an option chosen again, but a single select keeps every pick, as
    // the native picker does. Choosing the empty option leaves nothing selected.
    const chosen = selected || !this.multiple;
    const singleSelection = activatedValue ? [activatedValue] : [];

    if (this.open && this._activePopupMode === 'dialog') {
      const next = new Set(this._pendingSelectedValues ?? this._selectedValues);

      if (this.multiple) {
        selected ? next.add(activatedValue) : next.delete(activatedValue);
      } else {
        next.clear();
        singleSelection.forEach((choice) => next.add(choice));
      }

      this._pendingSelectedValues = next;

      // Like a native select, picking an option finishes the choice.
      if (!this.multiple && !this._isStagingKey) {
        this._commitDialogSelection();

        return;
      }

      this._showListboxSelection([...next]);
      this.requestUpdate();

      // TalkBack in Chrome doesn't speak a state change on the active descendant, even in a
      // focused listbox, nor an option's removal after a tap, so announce every change.
      this._announceSelection(activatedValue, chosen);

      return;
    }

    if (this.multiple) {
      const next = new Set(this._selectedValues);

      if (selected) {
        next.add(activatedValue);
      } else {
        next.delete(activatedValue);
      }

      this._selectedValues = next;
    } else {
      const unchanged = this.selectedValues.join() === singleSelection.join();

      this._selectedValues = new Set(singleSelection);
      this.closePopup();

      if (pointerActivation) {
        this._refocusTrigger();
      }

      // Like a native select, choosing the current option again changes nothing.
      if (unchanged) {
        this._showListboxSelection(this.selectedValues);

        return;
      }
    }

    this._selectionInitialized = true;
    this._syncNativeSelect(true);
    this._showListboxSelection(this.selectedValues);

    if (this.multiple && this.open) {
      // Focus stays on the trigger, and TalkBack doesn't speak a state change on the
      // active descendant, even when it is pointed at again.
      this._announceSelection(activatedValue, selected);
    }

    this._dispatchChange();
  }

  /** Speaks a selection change that moves no focus onto the changed option. */
  private _announceSelection(value: string, selected: boolean) {
    const label = this._options.find((option) => option.value === value)?.label;

    if (label) {
      this._announcer.announce(
        selected ? this._text.optionSelected(label) : this._text.optionNotSelected(label),
      );
    }
  }

  /** Removes a single value from `_selectedValues`, syncs the listbox and native select, and dispatches `rc-select-change`. */
  protected _removeValue(value: string) {
    const next = new Set(this._selectedValues);

    next.delete(value);
    // Removing a chip moves focus to a neighbour, which says nothing about the removal.
    this._announceSelection(value, false);

    this._selectedValues = next;
    this._showListboxSelection([...next]);
    this._selectionInitialized = true;

    this._syncNativeSelect(true);
    this._dispatchChange();
  }

  /**
   * Flips `selected` on each `<option>` in the native `<select>` to match `_selectedValues`;
   * no-op when no native select is present.
   *
   * @param fromUser - when `true`, also dispatches native `input` and `change` on `$select`
   *   (in that order, matching a real `<select>`) so outside listeners, including an
   *   `rc-field` ancestor treating this component as its control provider, observe the change
   */
  protected _syncNativeSelect(fromUser = false) {
    const $select = this._$selectRef?.deref();

    if (!$select) {
      return;
    }

    if (!this.multiple && this._selectedValues.size === 0) {
      // Clearing every option's flag makes a single select fall back to its first option.
      // Selecting by value, as `value = ''` does, picks an empty option or none at all.
      $select.value = '';
    } else {
      for (const $option of $select.options) {
        $option.selected = this._selectedValues.has($option.value);
      }
    }

    if (fromUser) {
      $select.dispatchEvent(new Event('input', { bubbles: true }));
      $select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  /** Constructs and dispatches `rc-select-change` with current `value`, `selectedValues`, and `selectedOptions`. */
  protected _dispatchChange(): void {
    this.dispatchEvent(
      new CustomEvent<RCSelectChangeEvent>('rc-select-change', {
        bubbles: true,
        composed: true,
        detail: {
          value: this.value,
          selectedValues: this.selectedValues,
          selectedOptions: this.selectedOptions,
        },
      }),
    );
  }

  /** Maps value strings to `ListboxOption` objects from `_options`; creates label-only fallback stubs for unknown values. */
  protected _selectedOptionsFor(values: string[]): ListboxSelectableOption[] {
    return values.map((value) => {
      return (
        this._options.find(
          (opt): opt is ListboxSelectableOption => opt.kind !== 'action' && opt.value === value,
        ) ?? {
          value,
          label: value,
        }
      );
    });
  }

  /** Resolved display mode: `auto` gives `'compact'` on a touch screen (`TOUCH_POINTER_QUERY`), else `'chips'`. */
  protected get _effectiveDisplay(): 'chips' | 'compact' {
    if (this.display === 'chips') {
      return 'chips';
    }

    if (this.display === 'compact') {
      return 'compact';
    }

    // A server has no pointer and renders chips, as a mouse would; hydration keeps
    // that markup until the update that follows.
    return !this._hydration.serverView && window.matchMedia(TOUCH_POINTER_QUERY).matches
      ? 'compact'
      : 'chips';
  }

  /** Whether the option for `value` is marked `created`. */
  protected _isCreated(value: string): boolean {
    return this._options.some(
      (option) => option.value === value && option.kind !== 'action' && option.created === true,
    );
  }

  /** Looks up the display label for `value` from native `<select>` option text; returns `value` itself as a fallback. */
  protected _labelFor(value: string): string {
    const $select = this._$selectRef?.deref();

    if ($select) {
      for (const $option of $select.options) {
        if ($option.value === value) {
          return $option.text;
        }
      }
    }

    return value;
  }

  /** Text shown in the trigger's value-display area; returns placeholder when chips are active or nothing is selected. */
  protected get _displayLabel(): string {
    if (this._effectiveDisplay === 'chips' && this.multiple) {
      return this.placeholder;
    }

    return this._valueSummary;
  }

  /** The selection as text: the empty option or placeholder, one label, or "First, +N more". */
  protected get _valueSummary(): string {
    if (this._selectedValues.size === 0) {
      // The native select shows its empty option's text, even a hidden one.
      return (this._offersEmptyOption && this._labelFor('').trim()) || this.placeholder;
    }

    if (this._selectedValues.size === 1) {
      return this._labelFor([...this._selectedValues][0]);
    }

    // Compact multi: "First, +N more"
    const values = [...this._selectedValues];
    const first = this._labelFor(values[0]);

    return this._text.summary(first, values.length - 1, this._messages.locale);
  }

  /**
   * APG Combobox keyboard handler on the trigger.
   *
   * Arrow keys navigate/open, Space/Enter activate, Tab closes without focus return,
   * ArrowLeft enters chip navigation, and printable chars forward to type-ahead.
   */
  protected _handleTriggerKeyDown(e: KeyboardEvent) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();

        if (!this.open) {
          this.openPopup();
        } else {
          this._activeDescendantCtrl.navigate(1);
        }
        break;

      case 'ArrowUp':
        e.preventDefault();

        if (!this.open) {
          this.openPopup();
          this._activeDescendantCtrl.navigateToLast();
        } else {
          this._activeDescendantCtrl.navigate(-1);
        }
        break;

      case 'Home':
        if (this.open) {
          e.preventDefault();
          this._activeDescendantCtrl.navigateToFirst();
        }
        break;

      case 'End':
        if (this.open) {
          e.preventDefault();
          this._activeDescendantCtrl.navigateToLast();
        }
        break;

      case ' ':
      case 'Enter':
        e.preventDefault();

        // A dialog commit returns focus here before the Enter key is released.
        if (e.key === 'Enter' && e.repeat) {
          break;
        }

        if (!this.open) {
          this.openPopup();
        } else {
          this._activateActive();
        }
        break;

      case 'Tab':
        if (this.open) {
          this.closePopup(false);
        }
        break;

      default:
        // Chips sit before the trigger along the inline axis, so the arrow
        // toward the inline start enters them: ArrowRight in RTL. In vertical
        // text that arrow is ArrowUp, which the popup navigation above keeps,
        // so this path does not apply there.
        if (
          e.key === inlineArrowKeys(resolveFlow(this)).prev &&
          !this.open &&
          this.multiple &&
          this._selectedValues.size > 0
        ) {
          e.preventDefault();
          this._enterChipNav();

          break;
        }

        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          this._handleTypeAhead(e.key);
        }
    }
  }

  /**
   * Dispatches a synthetic `pointerdown` on the active listbox item to activate it.
   *
   * Prefers `pointerdown` over a direct call so listbox item click logic
   * (which is bound to `pointerdown`) fires through its normal path.
   */
  /**
   * Makes the first selected option active, or the first option, so the first arrow key
   * moves on from the current value however the popup opened.
   */
  protected _activateSelectedOrFirst(): void {
    const $selected = this._$listbox?.navigableItems.find(
      ($item) => $item.getAttribute('aria-selected') === 'true',
    );

    if ($selected) {
      this._activeDescendantCtrl.navigateToItem($selected);
    } else {
      this._activeDescendantCtrl.navigateToFirst();
    }
  }

  protected _activateActive() {
    const $item = this._activeDescendantCtrl.activeItem;

    if ($item) {
      $item.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    }
  }

  /**
   * Accumulates characters in `_typeAheadBuffer` and either immediately selects
   * the first match (closed single-select) or moves the virtual cursor (open popup).
   */
  protected _handleTypeAhead(char: string) {
    clearTimeout(this._typeAheadTimer);

    this._typeAheadBuffer += char.toLowerCase();

    this._typeAheadTimer = window.setTimeout(() => {
      this._typeAheadBuffer = '';
    }, 500);

    const options = this._$listbox?.allOptions ?? [];
    const match = options.find(
      (option) => !option.disabled && option.label.toLowerCase().startsWith(this._typeAheadBuffer),
    );

    if (!match) {
      return;
    }

    if (!this.open) {
      // Select-only type-ahead: immediately select the match
      if (!this.multiple) {
        this._selectionInitialized = true;
        this._applySelection([match.value], true);
        this._dispatchChange();
      }
    } else {
      // Open popup: move virtual cursor to match
      const $items = this._$listbox.navigableItems;
      const $item = $items.find(($el) => $el.getAttribute('data-value') === match.value);

      if ($item) {
        this._activeDescendantCtrl.navigateToItem($item);
      }
    }
  }

  /** Focuses the last chip button and sets `_chipNavIndex` to begin roving-tabindex navigation within the chip group. */
  protected _enterChipNav() {
    const $buttons = this._$chipButtons();

    if ($buttons.length === 0) {
      return;
    }

    this._chipNavIndex = $buttons.length - 1;
    $buttons[this._chipNavIndex].focus();
  }

  /** Queries all native remove buttons inside input chips; order matches DOM order. */
  protected _$chipButtons(): HTMLButtonElement[] {
    return Array.from(
      this.renderRoot.querySelectorAll<HTMLButtonElement>('rc-chip > button[part~="chip"]'),
    );
  }

  /**
   * Keyboard handler for chip buttons.
   *
   * ArrowLeft/Right rove chip focus, Escape returns to trigger,
   * Delete/Backspace/Enter/Space remove the chip's value
   * and return focus to the trigger.
   */
  protected _handleChipKeyDown(e: KeyboardEvent, value: string) {
    const $buttons = this._$chipButtons();
    const keys = inlineArrowKeys(resolveFlow(this));

    switch (e.key) {
      case keys.prev:
        e.preventDefault();

        if (this._chipNavIndex > 0) {
          this._chipNavIndex--;
          $buttons[this._chipNavIndex]?.focus();
        }
        break;

      case keys.next:
        e.preventDefault();

        if (this._chipNavIndex < $buttons.length - 1) {
          this._chipNavIndex++;
          $buttons[this._chipNavIndex]?.focus();
        } else {
          this._chipNavIndex = -1;
          this._$trigger?.focus();
        }
        break;

      case 'Escape':
        e.preventDefault();
        this._chipNavIndex = -1;
        this._$trigger?.focus();
        break;

      case 'Delete':
      case 'Backspace':
      case 'Enter':
      case ' ':
        e.preventDefault();
        this._removeValue(value);
        this._chipNavIndex = -1;
        this._$trigger?.focus();
        break;
    }
  }

  /** Toggles the popup open or closed on trigger click. */
  /** Brings TalkBack back to the trigger, which kept focus while an option was tapped. */
  protected _refocusTrigger(): void {
    const $trigger = this._$trigger;

    if (!$trigger) {
      return;
    }

    this._refocusingTrigger = true;

    const refocusing = refocusForReader($trigger, {
      allowed: () => this.isConnected && !this.open,
      // Cleared after focusing, so a combobox input doesn't reopen its list on this focus.
      settled: () => {
        this._refocusingTrigger = false;
      },
    });

    if (!refocusing) {
      this._refocusingTrigger = false;
    }
  }

  protected _handleTriggerClick() {
    if (this.open) {
      this.closePopup();
    } else {
      this.openPopup();
    }
  }

  protected get _dialogSelectedValues(): string[] {
    return [...(this._pendingSelectedValues ?? this._selectedValues)];
  }

  protected _focusDialogContent(): void {
    this._$listbox?.focus();
  }

  /** Hook for subclasses to finalize provisional options before dialog selection commits. */
  protected _prepareDialogCommit(): void {}

  protected _commitDialogSelection(): void {
    if (!this.open || this._activePopupMode !== 'dialog') {
      return;
    }

    this._prepareDialogCommit();

    const pending = this._dialogSelectedValues;
    const committed = this.selectedValues;
    const changed =
      pending.length !== committed.length || pending.some((value) => !committed.includes(value));

    this._pendingSelectedValues = null;

    if (changed) {
      this._selectionInitialized = true;
      this._applySelection(pending, true);
      this._dispatchChange();
    }

    this._$dialogHost?.close('done');
    this._finishDialogClose(true);
  }

  protected _discardDialogSelection(): void {
    this._pendingSelectedValues = null;
    this._showListboxSelection(this.selectedValues);
  }

  protected _finishDialogClose(returnFocus: boolean): void {
    if (!this.open) {
      return;
    }

    this.open = false;
    this._activeDescendantCtrl.clear();

    if (returnFocus) {
      this._$trigger?.focus();
    }

    this.dispatchEvent(new CustomEvent('rc-select-close', { bubbles: true, composed: true }));
    this.requestUpdate();
  }

  protected _handleDialogClose(e: CustomEvent<RCDialogCloseEvent>): void {
    e.stopPropagation();

    if (this.open) {
      this._discardDialogSelection();
      this._finishDialogClose(true);
    }
  }

  protected _stopDialogEvent(e: Event): void {
    e.stopPropagation();
  }

  protected _removePendingValue(value: string): void {
    const next = new Set(this._pendingSelectedValues ?? this._selectedValues);

    next.delete(value);
    this._pendingSelectedValues = next;
    this._showListboxSelection([...next]);
    this.requestUpdate();
  }

  protected _renderDialogBody() {
    return html`
      <rc-listbox
        lang=${this.getAttribute('lang') ?? nothing}
        id="dialog-listbox"
        part="listbox dialog-listbox"
        tabindex="0"
        aria-label=${this._accessibleName || this._text.options}
        ?multiple=${this.multiple}
        checkmark
        .options=${this._options}
        @pointerdown=${this._onListboxPointer}
        @pointerup=${this._onListboxPointer}
        @click=${this._onListboxPointer}
        @touchend=${this._onListboxTouchEnd}
        @rc-listbox-change=${this._handleListboxChange}
      ></rc-listbox>
    `;
  }

  /**
   * Enter or Space in a single select's dialog list commits the staged option. The list reports no
   * change for an option that arrow keys already selected. Listening on the dialog lets the list
   * handle the key first.
   */
  protected _handleDialogKeyDown(e: KeyboardEvent): void {
    if ((e.target as Element).id !== 'dialog-listbox') {
      return;
    }

    // Match rc-listbox's shortcut handling. TalkBack can send Alt+Enter
    // to the list after its click has already opened the dialog.
    if (
      (e.key !== 'Enter' && e.key !== ' ') ||
      this.multiple ||
      e.isComposing ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey
    ) {
      return;
    }

    e.preventDefault();

    if (!e.repeat) {
      this._commitDialogSelection();
    }
  }

  protected _renderDialogPopup() {
    const title = this._accessibleName || this._text.options;
    const showSelected = this.multiple && this._dialogSelectedValues.length > 0;

    return html`
      <rc-dialog
        id="dialog-host"
        variant="fullscreen"
        closed-by="closerequest"
        @keydown=${this._onDialogKey}
        @rc-dialog-open=${this._stopDialogEvent}
        @rc-dialog-toggle=${this._stopDialogEvent}
        @rc-dialog-request-close=${this._stopDialogEvent}
        @rc-dialog-cancel=${this._stopDialogEvent}
        @rc-dialog-close=${this._handleDialogClose}
      >
        <dialog
          id="dialog"
          part="dialog"
          aria-labelledby="dialog-title"
          @keydown=${this._handleDialogKeyDown}
        >
          <header part="dialog-header">
            ${this.dialogCancelButton === 'visible'
              ? html`
                  <button
                    part="dialog-cancel"
                    type="button"
                    aria-label=${this._text.cancel}
                    @click=${() => this.closePopup()}
                  >
                    <svg part="dialog-cancel-icon" aria-hidden="true" viewBox="0 0 24 24">
                      <path
                        d="M6.4 5 5 6.4l5.6 5.6L5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6Z"
                      />
                    </svg>
                  </button>
                `
              : nothing}

            <h2 id="dialog-title" part="dialog-title">${title}</h2>

            ${this.multiple
              ? html`
                  <div part="dialog-actions">
                    <button
                      part="dialog-confirm"
                      type="button"
                      @click=${this._commitDialogSelection}
                    >
                      ${this._text.done}
                    </button>
                  </div>
                `
              : nothing}
          </header>

          ${showSelected
            ? html`<div part="dialog-selected">
                ${this._renderChips(this._dialogSelectedValues, true)}
              </div>`
            : nothing}
          ${this._renderDialogBody()}
        </dialog>
      </rc-dialog>
    `;
  }

  protected override render() {
    if (this._presentedPopupMode === 'native') {
      return html`<slot class="native" @slotchange=${this._handleSelectSlotChange}></slot>`;
    }

    if (this._presentedPopupMode === 'dialog') {
      return html`
        ${this._renderAnchor()} ${this.open ? this._renderDialogPopup() : nothing}
        <slot @slotchange=${this._handleSelectSlotChange}></slot>
      `;
    }

    return html`
      ${this._renderAnchor()}

      <rc-listbox
        lang=${this.getAttribute('lang') ?? nothing}
        id="listbox"
        part="listbox"
        popover="manual"
        aria-label=${this._accessibleName || this._text.options}
        ?multiple=${this.multiple}
        checkmark
        .options=${this._options}
        @pointerdown=${this._onListboxPointer}
        @pointerup=${this._onListboxPointer}
        @click=${this._onListboxPointer}
        @touchend=${this._onListboxTouchEnd}
        @rc-listbox-change=${this._handleListboxChange}
      ></rc-listbox>

      <slot @slotchange=${this._handleSelectSlotChange}></slot>
    `;
  }

  /**
   * The visually hidden start of a dialog-mode opener button. A button has no separate value,
   * so its content names it: this field label, then the visible selection summary. Chrome on
   * Android reads a button's text after an `aria-labelledby` name, repeating the value, so
   * the name doesn't come from `aria-labelledby`. When the visible text isn't the summary
   * (the placeholder beside chips), the summary is hidden here and the visible text is not.
   * A locale list separator follows the label, so TalkBack pauses before the value.
   */
  protected _renderTriggerName() {
    const label = this._accessibleName;
    const summary = this._triggerShowsSummary ? '' : this._valueSummary;

    if (!label) {
      // With no label and no visible text, fall back to the name the trigger used to get.
      const name = summary || (this._displayLabel ? '' : this._text.options);

      return name ? html`<span class="trigger-name">${name}</span>` : nothing;
    }

    const separator =
      new Intl.ListFormat(this._messages.locale, { type: 'unit', style: 'short' })
        .formatToParts(['a', 'b'])
        .find((part) => part.type === 'literal')?.value ?? ', ';

    return html`<span class="trigger-name">${label}${separator}${summary}</span>`;
  }

  /** Whether a dialog-mode opener's visible text is the selection summary that names it. */
  protected get _triggerShowsSummary(): boolean {
    return this._displayLabel === this._valueSummary;
  }

  /** Points a dialog opener at its required text, since a button can't have `aria-required`. */
  protected get _triggerDescription(): 'required' | typeof nothing {
    return this.required ? 'required' : nothing;
  }

  /** Hidden text for `_triggerDescription`. Render it beside the opener. */
  protected _renderRequiredText() {
    return this.required ? html`<span id="required" hidden>${this._text.required}</span>` : nothing;
  }

  /** `aria-hidden` for visible opener text that isn't part of its name. */
  protected get _triggerTextHidden(): 'true' | typeof nothing {
    return this._triggerShowsSummary ? nothing : 'true';
  }

  protected _renderToggleIndicator() {
    return html`
      <span part="toggle-indicator" aria-hidden="true">
        <slot name="toggle-indicator">
          <svg
            viewBox="-3.8 -5.8 17.6 17.6"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="1,1 5,5 9,1" />
          </svg>
        </slot>
      </span>
    `;
  }

  /** A click on the dialog-mode field, outside its chips, opens the dialog. */
  private _handleFieldClick(e: MouseEvent): void {
    if ((e.target as Element).closest('[part~="chip"]')) {
      return;
    }

    this._handleTriggerClick();
  }

  protected _renderAnchor() {
    const showChips =
      this.multiple && this._effectiveDisplay === 'chips' && this._selectedValues.size > 0;
    const dialogMode = this._presentedPopupMode === 'dialog';

    if (dialogMode && !showChips) {
      // A modal dialog opener is a button. With no chips, the button is the whole field, so
      // focus and screen reader outlines cover it.
      return html`
        <div id="anchor" part="anchor">
          <button
            id="trigger"
            part="trigger"
            type="button"
            ?disabled=${this.disabled}
            aria-haspopup="dialog"
            aria-expanded=${this.open ? 'true' : 'false'}
            aria-controls="dialog"
            aria-describedby=${this._triggerDescription}
            @click=${this._handleTriggerClick}
            @keydown=${this._handleTriggerKeyDown}
          >
            ${this._renderTriggerName()}
            <span part="value-display" aria-hidden=${this._triggerTextHidden}
              >${this._displayLabel}</span
            >
            ${this._renderToggleIndicator()}
          </button>
          ${this._renderRequiredText()}
        </div>
      `;
    }

    if (dialogMode) {
      // Chips hold their own remove buttons, which can't nest in the opener button, so the
      // field box holds both side by side.
      return html`
        <div id="anchor" part="anchor">
          <div id="field" part="trigger" @click=${this._handleFieldClick}>
            ${showChips ? this._renderChips() : nothing}

            <button
              id="trigger"
              part="trigger-button"
              type="button"
              ?disabled=${this.disabled}
              aria-haspopup="dialog"
              aria-expanded=${this.open ? 'true' : 'false'}
              aria-controls="dialog"
              aria-describedby=${this._triggerDescription}
              @keydown=${this._handleTriggerKeyDown}
            >
              ${this._renderTriggerName()}
              <span part="value-display" aria-hidden=${this._triggerTextHidden}
                >${this._displayLabel}</span
              >
              ${this._renderToggleIndicator()}
            </button>
          </div>
          ${this._renderRequiredText()}
        </div>
      `;
    }

    return html`
      <div id="anchor" part="anchor">
        <div
          id="trigger"
          part="trigger"
          role="combobox"
          tabindex=${this.disabled ? '-1' : '0'}
          aria-haspopup="listbox"
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-controls="listbox"
          aria-disabled=${this.disabled ? 'true' : 'false'}
          aria-required=${this.required ? 'true' : 'false'}
          @click=${this._handleTriggerClick}
          @keydown=${this._handleTriggerKeyDown}
        >
          ${showChips ? this._renderChips() : nothing}

          <span part="value-display">${this._displayLabel}</span>

          ${this._renderToggleIndicator()}
        </div>
      </div>
    `;
  }

  /** Removes a chip's value when its button is activated, then keeps focus in the control. */
  private _handleChipRemove(event: Event, value: string, pending: boolean): void {
    event.stopPropagation();

    const $chip = event.currentTarget as HTMLElement;
    const $group = $chip.parentElement;
    const index = $group ? [...$group.children].indexOf($chip) : -1;

    pending ? this._removePendingValue(value) : this._removeValue(value);
    void this.updateComplete.then(() => this._focusAfterChipRemoval($group, index, pending));
  }

  /**
   * Chips render by position, so the removed value's button survives unless it was the last
   * one. When that button held focus, focus falls to the page and a screen reader follows it.
   * Focus the chip now at its position, the one before it, or the field the chips belong to.
   */
  private _focusAfterChipRemoval($group: Element | null, index: number, pending: boolean): void {
    const root = this.renderRoot as ShadowRoot;
    const active = document.activeElement;

    if (!this.isConnected || root.activeElement || (active && active !== document.body)) {
      return;
    }

    const $buttons = $group?.isConnected
      ? [...$group.querySelectorAll<HTMLButtonElement>('rc-chip > button[part~="chip"]')]
      : [];
    const $neighbour = $buttons[Math.min(index, $buttons.length - 1)];

    if ($neighbour) {
      $neighbour.focus();

      return;
    }

    const $field = pending
      ? root.querySelector<HTMLElement>('#dialog-input, #dialog-listbox')
      : this._$trigger;

    // A combobox input opens its list on focus; this focus only returns it.
    this._refocusingTrigger = true;
    $field?.focus({ preventScroll: true });
    this._refocusingTrigger = false;
  }

  /** Renders selected values as removable input chips inside the shared chip-group layout. */
  protected _renderChips(values: Iterable<string> = this._selectedValues, pending = false) {
    const text = this._text;

    return html`
      <rc-chip-group part="chips" kind="generic" layout="wrap" aria-label=${text.selectedItems}>
        ${[...values].map((value) => {
          const label = this._labelFor(value);
          const created = this._isCreated(value);

          return html`
            <rc-chip
              variant="input"
              removable
              data-value=${value}
              @rc-chip-remove=${(event: Event) => this._handleChipRemove(event, value, pending)}
            >
              <button
                type="button"
                part=${created ? 'chip chip-created' : 'chip'}
                tabindex="-1"
                aria-label=${created ? text.removeCreated(label) : text.remove(label)}
                @click=${(event: MouseEvent) => event.stopPropagation()}
                @keydown=${(event: KeyboardEvent) => this._handleChipKeyDown(event, value)}
              >
                ${created
                  ? html`<svg part="chip-created-icon" aria-hidden="true" viewBox="0 0 24 24">
                      <path d="M11 13H5v-2h6V5h2v6h6v2h-6v6h-2z" fill="currentColor" />
                    </svg>`
                  : nothing}
                <span part="chip-label">${label}</span>
              </button>
              <span slot="remove-icon" part="chip-remove" aria-hidden="true">&#215;</span>
            </rc-chip>
          `;
        })}
      </rc-chip-group>
    `;
  }
}

export default RCSelect;
