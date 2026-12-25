import { html, nothing } from 'lit';
import { property, query, state } from 'lit/decorators.js';

import {
  bidiIsolate,
  inlineArrowKeys,
  messagesLocale,
  numberFormat,
  resolveFlow,
  resolveMessages,
} from '@rcarls/rc-common';
import {
  DEFAULT_SELECT_MESSAGES,
  RCSelect,
  type RCSelectMessages,
  type RCSelectPopupMode,
  type RCSelectResolvedPopupMode,
} from '@rcarls/rc-select';
import type { FilterStrategy, RCListboxChangeEvent } from '@rcarls/rc-listbox';

import { comboboxStyles } from './rc-combobox.styles.js';

export interface RCComboboxCreateEvent {
  /** The text typed by the user that didn't match any existing option. */
  text: string;
}

/** `rc-combobox` has no native mode: a native select cannot filter or create options. */
export type RCComboboxPopupMode = Exclude<RCSelectPopupMode, 'native'>;

declare global {
  interface HTMLElementTagNameMap {
    'rc-combobox': RCCombobox;
  }

  interface HTMLElementEventMap {
    'rc-combobox-create': CustomEvent<RCComboboxCreateEvent>;
  }
}

/**
 * Built-in text of `rc-combobox`: everything `rc-select` has, plus the
 * dialog search label and the filter status. The "Create" option's text belongs to `rc-listbox`.
 */
export interface RCComboboxMessages extends RCSelectMessages {
  /** Visible label of the dialog search input. */
  search: (name: string) => string;
  /** Status spoken when typing changes how many options match. */
  results: (count: number, locale?: string) => string;
}

/** Wait after the last keystroke, so the status follows the screen reader's typing echo. */
const RESULTS_DELAY = 500;
// How long TalkBack needs to pick up new input text before focus can move.
const REFOCUS_DELAY = 250;

export const DEFAULT_COMBOBOX_MESSAGES: Readonly<RCComboboxMessages> = Object.freeze({
  ...DEFAULT_SELECT_MESSAGES,
  search: (name: string) => `Search ${bidiIsolate(name)}`,
  results: (count: number, locale?: string) =>
    count === 0
      ? 'No results'
      : `${numberFormat(locale).format(count)} ${count === 1 ? 'result' : 'results'}`,
});

declare module '@rcarls/rc-common' {
  interface RCMessageCatalog {
    'rc-combobox': RCComboboxMessages;
  }
}

/**
 * Editable combobox with filtering and optional allow-create behavior, configured from
 * native option data and following the WAI-ARIA Combobox pattern.
 *
 * Extends `rc-select` by replacing the trigger `<div>` with a text `<input>`
 * and adding: live filtering of the listbox, keyboard navigation from input,
 * and an optional "Create '{text}'" option for new entries.
 *
 * Built-in text follows the element's own `lang`, else `<html lang>`: per
 * element through `messages`, or for every combobox through
 * `registerMessages()` from `@rcarls/rc-common` under `rc-combobox`. Text
 * registered under `rc-select` applies too, below the combobox's own. The
 * "Create" option reads `rc-listbox`.
 *
 * @see {@link https://richardcarls.github.io/rc-webcomponents/components/rc-combobox rc-combobox docs}
 * @see {@link https://www.w3.org/WAI/ARIA/apg/patterns/combobox/ WAI-ARIA Combobox pattern}
 *
 * @slot - Required. A native `<select>` element for form submission.
 * @slot toggle-icon - Optional. Replaces the default chevron icon.
 *
 * @fires rc-select-change - Inherited selection change event.
 * @fires rc-combobox-create - Reports trimmed text in `detail.text` before insertion.
 *   The popover and a single dialog dispatch on activation. A multiple dialog stages the option
 *   until Done and discards the draft on dismissal. Call `preventDefault()` to stop insertion.
 *
 * @csspart anchor - Outer container (includes chips + input + toggle). Style focus with
 *   `:focus-within`.
 * @csspart chips - The chip group container (multiple mode).
 * @csspart chip - Individual chip (multiple mode).
 * @csspart chip-created - A chip for a new value, alongside `chip`: one the Create action
 *   added, or an option marked `created`.
 * @csspart chip-created-icon - Decorative plus icon before a created chip's label.
 * @csspart chip-label - Text label inside a chip.
 * @csspart chip-remove - Remove button inside a chip.
 * @csspart input - The text input element; in dialog mode, the button that opens the dialog
 *   and shows the selected value's text.
 * @csspart toggle - The chevron toggle button.
 * @csspart listbox - The `<rc-listbox>` popup element.
 * @csspart dialog - Dialog popup surface.
 * @csspart dialog-header - Dialog title and action row.
 * @csspart dialog-title - Visible dialog title.
 * @csspart dialog-selected - Scrollable selected-chip region.
 * @csspart dialog-search - Dialog search field wrapper.
 * @csspart dialog-input - Dialog search input.
 * @csspart dialog-listbox - Dialog option list.
 * @csspart dialog-actions - Confirmation action group of a multiple combobox's dialog.
 * @csspart dialog-confirm - Commits a multiple combobox's pending selection and closes the dialog.
 * @csspart dialog-cancel - Discards pending dialog selection and closes the dialog.
 *
 * @attr allow-create - When present, shows a "Create 'X'" option for unmatched input.
 * @attr required - Inherited from `rc-select`; mirrors the slotted native `<select>`'s own
 *   `required`, for `aria-required` on the input trigger, or the trigger's description in
 *   dialog mode.
 * @attr filter-strategy - How option labels are matched against typed input: `'contains'`
 *   (default), `'prefix'`, or a custom predicate set via the `filterStrategy` JS property.
 * @attr popup-mode - Presents options in an anchored `popover` (default) or modal `dialog`.
 *
 * @cssprop [--rc-combobox-max-height=20em] - Maximum popup height.
 * @cssprop [--rc-combobox-control-block-size=var(--rc-control-block-size)] - Anchor block size.
 * @cssprop [--rc-combobox-padding-block=calc(var(--rc-control-padding-block) / 2)] - Anchor block-axis padding.
 * @cssprop [--rc-combobox-padding-inline=calc(var(--rc-control-padding-inline) / 2)] - Anchor inline-axis padding.
 * @cssprop [--rc-combobox-gap=var(--rc-control-gap)] - Gap between chips, input, and toggle.
 * @cssprop [--rc-combobox-radius=var(--rc-control-radius)] - Anchor border radius.
 * @cssprop [--rc-combobox-border=var(--rc-border)] - Anchor border.
 * @cssprop [--rc-combobox-listbox-radius=var(--rc-popup-radius)] - Popup listbox border radius.
 * @cssprop [--rc-combobox-listbox-duration=150ms] - Popup listbox open/close fade transition duration.
 * @cssprop [--rc-combobox-listbox-border=var(--rc-popup-border)] - Popup listbox border.
 * @cssprop [--rc-combobox-listbox-background=var(--rc-popup-background)] - Popup listbox background.
 * @cssprop [--rc-combobox-listbox-color=var(--rc-popup-color)] - Popup listbox text color.
 * @cssprop [--rc-combobox-shadow=var(--rc-popup-shadow)] - Popup listbox box shadow.
 * @cssprop [--rc-combobox-listbox-padding-block=var(--rc-popup-padding-block)] - Popup listbox block padding.
 * @cssprop [--rc-combobox-dialog-input-border=var(--rc-border)] - Dialog search input border.
 * @cssprop [--rc-combobox-dialog-input-radius=var(--rc-control-radius)] - Dialog search input radius.
 * @cssprop [--rc-combobox-dialog-input-background=var(--rc-field)] - Dialog search input background.
 * @cssprop [--rc-combobox-dialog-gap=1rem] - Gap between fullscreen dialog regions.
 * @cssprop [--rc-combobox-dialog-header-gap=0.5rem] - Gap between fullscreen dialog header slots.
 * @cssprop [--rc-combobox-dialog-search-gap=0.25rem] - Gap between the dialog search label and input.
 * @cssprop [--rc-anchor-viewport-inline-size] - Visual-viewport inline space supplied by the anchor controller.
 * @cssprop [--rc-anchor-viewport-block-size] - Visual-viewport block space supplied by the anchor controller.
 * @cssprop [--rc-combobox-chip-radius=var(--rc-radius-md)] - Multi-select chip border radius.
 * @cssprop [--rc-combobox-chip-padding-block=0.1em] - Multi-select chip block-axis padding.
 * @cssprop [--rc-combobox-chip-padding-inline-start=0.3em] - Multi-select chip leading padding.
 * @cssprop [--rc-combobox-chip-padding-inline-end=calc(var(--rc-chip-remove-target-size, 1.5rem) + var(--rc-chip-remove-offset-inline, 0.125rem))] - Multi-select chip trailing padding, including the remove affordance.
 * @cssprop [--rc-combobox-chip-gap=calc(var(--rc-control-gap) * 0.8)] - Gap between chip
 *   content items.
 * @cssprop [--rc-combobox-chip-border=var(--rc-border)] - Multi-select chip border.
 * @cssprop {*} [--rc-combobox-chip-created-border=1px dashed var(--rc-accent)] - Border of a chip
 *   for a new value.
 * @cssprop {*} [--rc-combobox-chip-created-background=var(--rc-button-bg)] - Background of a chip
 *   for a new value.
 * @cssprop {<color>} [--rc-combobox-chip-created-text=var(--rc-accent)] - Text and icon color of a chip
 *   for a new value.
 * @cssprop [--rc-chip-remove-target-size=1.5rem] - Inherited remove-target width reserved by
 *   generated multi-select chips.
 * @cssprop [--rc-chip-remove-offset-inline=0.125rem] - Inherited edge offset reserved by
 *   generated multi-select chips.
 * @cssprop [--rc-chip-touch-target-overlap-block-start=0px] - Space returned between wrapped chip rows after a touch target overlaps the field's leading padding.
 * @cssprop [--rc-chip-touch-target-overlap-block-end=0px] - Space returned between wrapped chip rows after a touch target overlaps the field's trailing padding.
 * @cssprop {<length>} [--rc-combobox-toggle-icon-size=1.1em] - Toggle icon box size, and the toggle's
 *   inline size. The built-in chevron fills it, and a slotted `toggle-icon` is
 *   centered and clipped to it.
 */
export class RCCombobox extends RCSelect {
  static override styles = comboboxStyles;

  /** Built-in text overrides; unset keys fall back to registered text, then English. */
  declare messages: Partial<RCComboboxMessages> | undefined;

  protected override get _text(): RCComboboxMessages {
    return resolveMessages(this, 'rc-combobox', DEFAULT_COMBOBOX_MESSAGES, this.messages, {
      inherit: 'rc-select',
    });
  }

  /** When set, shows a "Create '{text}'" option for text that has no exact match. */
  @property({ type: Boolean, attribute: 'allow-create' })
  allowCreate = false;

  /**
   * How option labels are matched against typed input.
   *
   * - Forwarded to the internal `rc-listbox`.
   * - Defaults to `'contains'` (substring).
   * - Set to `'prefix'` for starts-with matching, or
   * - Pass a custom `(label, query) => boolean` predicate.
   *
   * Function values are JS-only; string values may be set via the `filter-strategy` attribute.
   */
  @property({ attribute: 'filter-strategy', reflect: false })
  filterStrategy: FilterStrategy = 'contains';

  @query('#trigger')
  protected override _$trigger!: HTMLElement;

  @query('#dialog-input')
  private _$dialogInput?: HTMLInputElement;

  @state()
  private _filterText = '';

  // Guard against _handleInputFocus re-opening the popup immediately after close.
  private _closingPopup = false;

  private _provisionalOptions = new Map<string, { value: string; label: string; created: true }>();
  private _preDialogOptions: typeof this._options | null = null;

  /**
   * Resolves `auto` to the popover for a mouse or touchpad and to the dialog on a touch screen,
   * where the full-screen search field leaves room for the keyboard. The editable input
   * keeps the popover reachable everywhere, so forcing it doesn't warn.
   */
  private _warnedNative = false;

  protected override _resolvePopupMode(
    mode: RCSelectPopupMode,
    touch: boolean,
  ): RCSelectResolvedPopupMode {
    if (mode === 'native') {
      if (import.meta.env.DEV && !this._warnedNative) {
        this._warnedNative = true;
        console.warn('[rc-combobox] popup-mode="native" is not supported; using "dialog".', this);
      }

      return 'dialog';
    }

    if (mode === 'auto') {
      return touch ? 'dialog' : 'popover';
    }

    return mode;
  }

  protected override _warnExplicitPopover(): void {}

  private get _$filterInput(): HTMLInputElement | null {
    if (this._activePopupMode === 'dialog') {
      return this._$dialogInput ?? null;
    }

    return this._$trigger instanceof HTMLInputElement ? this._$trigger : null;
  }

  protected override get _$activeDescendantHost(): HTMLElement | null {
    return this._$filterInput;
  }

  private _resultsTimer: ReturnType<typeof setTimeout> | undefined;

  /** The status last spoken, or implied by the list a person opened. */
  private _spokenResults = '';
  /** Input text when an option was picked, before the selection replaced it. */
  private _textBeforePick?: string;
  private _refocusTimer?: ReturnType<typeof setTimeout>;

  /** Matching options, with the "Create" option's text when it is offered. */
  private get _resultsStatus(): string {
    const items = this._$listbox?.navigableItems ?? [];
    const $create = items.find((el) => el.matches('[data-action="create"]'));
    const count = items.length - ($create ? 1 : 0);
    const status = this._text.results(count, messagesLocale(this));

    if (!$create) {
      return status;
    }

    // The option's checkmark is decorative.
    const label = Array.from($create.childNodes, (node) =>
      (node as Partial<Element>).getAttribute?.('aria-hidden') === 'true' ? '' : node.textContent,
    );

    return `${status}. ${label.join('').trim()}`;
  }

  /** Speaks how many options match once typing pauses, if that changed. */
  private _announceResults(): void {
    clearTimeout(this._resultsTimer);

    this._resultsTimer = setTimeout(() => {
      const status = this._resultsStatus;

      if (this.open && status !== this._spokenResults) {
        this._spokenResults = status;
        this._announcer.announce(status);
      }
    }, RESULTS_DELAY);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this._refocusTimer);
    clearTimeout(this._resultsTimer);
  }

  /** Opens the configured popup and applies the current filter in popover mode. */
  override openPopup() {
    super.openPopup();
    this._spokenResults = '';

    if (this._activePopupMode === 'popover') {
      this._$listbox?.filterOptions(this._filterQuery);
    }
  }

  /**
   * An editable combobox opens with no active option, as in the APG pattern; the first
   * ArrowDown moves to the first match.
   */
  protected override _activateSelectedOrFirst(): void {}

  /** The typed filter; the selected option's own label shows every option, as before typing. */
  private get _filterQuery(): string {
    const value = this.multiple ? undefined : this.selectedValues[0];

    return value && this._filterText === this._labelFor(value) ? '' : this._filterText;
  }

  /** Closes the popup, clears the filter, and optionally returns focus. */
  override closePopup(_returnFocus = true) {
    if (!this.open) {
      return;
    }

    this._filterText = '';
    this._$listbox?.clearFilter();
    this._$listbox?.setCreateOption(null);
    this._closingPopup = true;

    if (this._activePopupMode === 'popover') {
      this._syncInputToSelection();
    }

    super.closePopup(_returnFocus);

    // Deferred past any native focus-return from hidePopover() in Firefox
    setTimeout(() => {
      this._closingPopup = false;
    }, 0);
  }

  private _handleInput(e: InputEvent) {
    const text = (e.target as HTMLInputElement).value;

    // Gboard can repeat the word at the caret during navigation, including
    // a final insertCompositionText with isComposing false. Keep the active
    // option while open and leave a committed selection closed.
    const composition = e.isComposing || e.inputType === 'insertCompositionText';

    if (text === this._filterText && (this.open || composition)) {
      return;
    }

    this._filterText = text;

    if (!this.open && this._filterText) {
      this.openPopup();
    }

    this._$listbox?.filterOptions(this._filterQuery);
    this._updateCreateOption();
    this._announceResults();

    if (this._$listbox?.navigableItems.length) {
      this._activeDescendantCtrl.navigateToFirst();
    } else {
      this._activeDescendantCtrl.clear();
    }
  }

  private _handleInputFocus() {
    if (
      this._resolvedPopupMode === 'popover' &&
      !this.open &&
      !this._closingPopup &&
      !this._refocusingTrigger
    ) {
      this.openPopup();
    }
  }

  private _handleToggleClick(e: MouseEvent) {
    e.stopPropagation();

    if (this.open) {
      this.closePopup();
    } else {
      this.openPopup();
      this._$trigger?.focus();
    }
  }

  private _handleAnchorClick(e: MouseEvent) {
    const $target = e.target as HTMLElement;

    if (
      $target.closest('[part~="chip"]') ||
      ($target as HTMLElement & { id?: string }).id === 'toggle'
    ) {
      return;
    }

    this._$filterInput?.focus();

    // Focus opens the list, but an input that already has focus gets no focus event.
    if (this._resolvedPopupMode === 'popover' && !this.open && !this._closingPopup) {
      this.openPopup();
    }
  }

  private _handleDialogAnchorClick(e: MouseEvent): void {
    const $target = e.target as HTMLElement;

    if ($target.closest('[part~="chip"]')) {
      return;
    }

    this.openPopup();
  }

  private _handleDialogTriggerKeyDown(e: KeyboardEvent): void {
    switch (e.key) {
      case ' ':
      case 'Enter':
      case 'ArrowDown':
        e.preventDefault();
        this.openPopup();

        break;

      default:
        // Chips sit before the trigger along the inline axis, so the arrow
        // toward the inline start reaches them: ArrowRight in RTL.
        if (
          e.key === inlineArrowKeys(resolveFlow(this)).prev &&
          this.multiple &&
          this._selectedValues.size > 0
        ) {
          e.preventDefault();
          this._focusLastChipRemove();
        }

        break;
    }
  }

  private _updateCreateOption() {
    if (!this.allowCreate || !this._filterText.trim()) {
      this._$listbox?.setCreateOption(null);

      return;
    }

    const trimmed = this._filterText.trim().toLowerCase();
    const hasExact =
      this._$listbox?.allOptions.some((o) => o.label.toLowerCase() === trimmed) ?? false;

    this._$listbox?.setCreateOption(hasExact ? null : this._filterText.trim());
  }

  protected override _handleListboxChange(e: CustomEvent) {
    const detail = e.detail as RCListboxChangeEvent;

    if (detail.reason === 'action' && detail.action === 'create') {
      e.stopPropagation();
      void this._activateCreate(this._filterText.trim());

      return;
    }

    this._textBeforePick = this._$filterInput?.value;
    super._handleListboxChange(e);
    // The pick says more than how many options matched before it.
    clearTimeout(this._resultsTimer);
    this._spokenResults = '';

    // A single pick has closed the popup.
    if (!this.multiple && !this.open) {
      this._syncInputToSelection();
    } else {
      this._filterText = '';

      if (this._$filterInput) {
        this._$filterInput.value = '';
      }

      this._$listbox?.clearFilter();
      this._updateCreateOption();
    }
  }

  /**
   * A blur right after the text changes drops TalkBack's announcement of the new text and
   * leaves only the letters the caret passed, such as "ana". Let the change go out first.
   */
  protected override _refocusTrigger(): void {
    clearTimeout(this._refocusTimer);

    if (this._textBeforePick === this._selectedLabel) {
      super._refocusTrigger();

      return;
    }

    this._refocusTimer = setTimeout(() => {
      // Leave the input alone if the user has moved on.
      if (this.isConnected && !this.open && this._$filterInput?.value === this._selectedLabel) {
        super._refocusTrigger();
      }
    }, REFOCUS_DELAY);
  }

  private async _activateCreate(text: string) {
    if (!text) {
      return;
    }

    if (this.multiple && this._activePopupMode === 'dialog') {
      const option = { value: text, label: text, created: true as const };

      this._preDialogOptions ??= [...this._options];
      this._provisionalOptions.set(text, option);
      this._syncOptions([...this._preDialogOptions, ...this._provisionalOptions.values()]);

      const next = new Set(this._pendingSelectedValues ?? this._selectedValues);

      next.add(text);
      this._pendingSelectedValues = next;
      this._$listbox?.setSelectedValues([...next]);
      this._filterText = '';

      if (this._$filterInput) {
        this._$filterInput.value = '';
      }

      this._$listbox?.clearFilter();
      this._$listbox?.setCreateOption(null);
      this.requestUpdate();

      return;
    }

    const createEvent = new CustomEvent<RCComboboxCreateEvent>('rc-combobox-create', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { text },
    });

    if (!this.dispatchEvent(createEvent)) {
      return;
    }

    this._addOption({ value: text, label: text, created: true });

    if (this.multiple) {
      this._$listbox?.toggleOption(text);
      this._filterText = '';

      if (this._$filterInput) {
        this._$filterInput.value = '';
      }

      this._$listbox?.clearFilter();
      this._$listbox?.setCreateOption(null);

      return;
    }

    this._applySelection([text], true);
    this.closePopup(true);
    // Closing the dialog clears the filter text, so show the selection afterwards.
    this._syncInputToSelection();
    this._dispatchChange();
  }

  override set value(value: string | string[] | undefined) {
    super.value = value;
    this._syncInputToSelection();
  }

  /** Current selection. Assign a value to update selection and input text silently. */
  override get value(): string | string[] {
    return super.value;
  }

  private get _selectedLabel(): string {
    const value = this.selectedValues[0];

    return value ? this._labelFor(value) : '';
  }

  private _syncInputToSelection(): void {
    if (this.multiple) {
      return;
    }

    const label = this._selectedLabel;

    this._filterText = label;

    if (this._$filterInput) {
      this._$filterInput.value = label;
    }
  }

  private _handleInputKeyDown(e: KeyboardEvent) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();

        if (!this.open) {
          this.openPopup();
          this._activeDescendantCtrl.navigateToFirst();
        } else {
          this._activeDescendantCtrl.navigate(1);
        }

        break;

      case 'ArrowUp':
        e.preventDefault();

        if (this.open) {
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

      case 'Enter': {
        // TalkBack can forward Alt+Enter after focus has already opened the filter.
        if (e.altKey || e.ctrlKey || e.metaKey) {
          return;
        }

        e.preventDefault();

        const $target =
          this._activeDescendantCtrl.activeItem ??
          (this.open ? this._$listbox?.navigableItems[0] : undefined);

        $target?.dispatchEvent(
          new PointerEvent('pointerdown', { bubbles: true, cancelable: true }),
        );

        break;
      }

      case 'Tab':
        if (this.open && this._activePopupMode === 'popover') {
          const $first = this._filterQuery ? this._$listbox?.navigableItems[0] : undefined;

          if ($first && (this.multiple || $first.getAttribute('aria-selected') !== 'true')) {
            $first.dispatchEvent(
              new PointerEvent('pointerdown', { bubbles: true, cancelable: true }),
            );
          }

          this.closePopup(false);
        }

        break;

      case 'Escape':
        e.preventDefault();
        this.closePopup();
        break;

      case 'Backspace':
        if (this._filterText === '' && this.multiple && this._selectedValues.size > 0) {
          e.preventDefault();
          this._focusLastChipRemove();
        }

        break;

      default:
        // With the caret at the text's logical start, the arrow toward the
        // inline start moves on to the chips before the input.
        if (
          e.key === inlineArrowKeys(resolveFlow(this)).prev &&
          (e.target as HTMLInputElement).selectionStart === 0 &&
          this.multiple &&
          this._selectedValues.size > 0
        ) {
          e.preventDefault();
          this._focusLastChipRemove();
        }

        break;
    }
  }

  private _focusLastChipRemove() {
    const $buttons = this._$chipButtons();

    $buttons[$buttons.length - 1]?.focus();
  }

  private get _inputPlaceholder(): string {
    const selectedCount =
      this._activePopupMode === 'dialog'
        ? this._dialogSelectedValues.length
        : this._selectedValues.size;

    if (this.multiple && selectedCount > 0) {
      return '';
    }

    return this.placeholder;
  }

  protected override _afterFormReset(): void {
    this._syncInputToSelection();
  }

  /** A combobox clears by deleting its text, so it lists no empty-value option. */
  protected override get _offersEmptyOption(): boolean {
    return false;
  }

  /** A combobox starts empty, like a text input, so the browser's fallback isn't a choice. */
  protected override get _holdsImplicitSelection(): boolean {
    return false;
  }

  protected override _applySelectionFromCurrentSource(): void {
    super._applySelectionFromCurrentSource();

    // Shows the initial or externally changed selection, but leaves text being typed alone.
    if (!this.open) {
      this._syncInputToSelection();
    }
  }

  protected override _focusDialogContent(): void {
    this._$listbox?.filterOptions(this._filterQuery);
    this._$dialogInput?.focus();
  }

  protected override _prepareDialogCommit(): void {
    const baseOptions = this._preDialogOptions ?? [...this._options];
    const pending = new Set(this._dialogSelectedValues);

    this._syncOptions(baseOptions);

    for (const option of this._provisionalOptions.values()) {
      if (!pending.has(option.value)) {
        continue;
      }

      const createEvent = new CustomEvent<RCComboboxCreateEvent>('rc-combobox-create', {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: { text: option.label },
      });

      if (this.dispatchEvent(createEvent)) {
        this._addOption(option);
      } else {
        pending.delete(option.value);
      }
    }

    this._pendingSelectedValues = pending;
    this._provisionalOptions.clear();
    this._preDialogOptions = null;
  }

  protected override _commitDialogSelection(): void {
    super._commitDialogSelection();
    this._syncInputToSelection();
  }

  protected override _discardDialogSelection(): void {
    if (this._preDialogOptions) {
      this._syncOptions(this._preDialogOptions);
    }

    this._provisionalOptions.clear();
    this._preDialogOptions = null;
    super._discardDialogSelection();
  }

  protected override _finishDialogClose(returnFocus: boolean): void {
    this._filterText = '';
    this._$listbox?.clearFilter();
    this._$listbox?.setCreateOption(null);
    super._finishDialogClose(returnFocus);
  }

  protected override _renderDialogBody() {
    const text = this._text;

    return html`
      <label part="dialog-search">
        <span>${text.search(this._accessibleName || text.options)}</span>
        <input
          id="dialog-input"
          part="dialog-input"
          type="text"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded="true"
          aria-controls="dialog-listbox"
          aria-autocomplete="list"
          aria-required=${this.required ? 'true' : 'false'}
          ?disabled=${this.disabled}
          placeholder=${this._inputPlaceholder}
          .value=${this._filterText}
          autocomplete="off"
          autocapitalize=${this.allowCreate ? nothing : 'none'}
          spellcheck="false"
          @input=${this._handleInput}
          @keydown=${this._handleInputKeyDown}
        />
      </label>

      <rc-listbox
        lang=${this.getAttribute('lang') ?? nothing}
        id="dialog-listbox"
        part="listbox dialog-listbox"
        tabindex="-1"
        aria-label=${this._accessibleName || text.options}
        ?multiple=${this.multiple}
        checkmark
        .options=${this._options}
        .filterStrategy=${this.filterStrategy}
        @pointerdown=${this._onListboxPointer}
        @pointerup=${this._onListboxPointer}
        @click=${this._onListboxPointer}
        @touchend=${this._onListboxTouchEnd}
        @rc-listbox-change=${this._handleListboxChange}
      ></rc-listbox>
    `;
  }

  protected override render() {
    const popupMode = this._presentedPopupMode;
    // The popover's filter input needs the chips to show the selection; the dialog's
    // button can summarize it instead, so `display` applies there.
    const showChips =
      this.multiple &&
      this._selectedValues.size > 0 &&
      (popupMode !== 'dialog' || this._effectiveDisplay === 'chips');

    if (popupMode === 'dialog') {
      const toggle = html`
        <span id="toggle" part="toggle" aria-hidden="true">
          <span id="toggle-icon">
            <slot name="toggle-icon">
              <svg
                viewBox="-3.8 -5.8 17.6 17.6"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <polyline points="1,1 5,5 9,1"></polyline>
              </svg>
            </slot>
          </span>
        </span>
      `;
      const opener = (part: string, content: unknown) => html`
        <button
          id="trigger"
          part=${part}
          class=${part === 'anchor' ? 'dialog-anchor' : ''}
          type="button"
          ?disabled=${this.disabled}
          aria-haspopup="dialog"
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-controls="dialog"
          aria-describedby=${this._triggerDescription}
          @click=${part === 'anchor' ? this._handleDialogAnchorClick : nothing}
          @keydown=${this._handleDialogTriggerKeyDown}
        >
          ${this._renderTriggerName()}${content}
        </button>
      `;

      return html`
        ${showChips
          ? html`
              <!-- Chips keep their remove buttons beside the opener, which can't hold them.
                The opener holds the toggle, so it keeps a tap target when the text is empty. -->
              <div part="anchor" class="dialog-anchor" @click=${this._handleDialogAnchorClick}>
                <div class="value">
                  ${this._renderChips()}
                  ${opener(
                    'input',
                    html`<span class="opener-text" aria-hidden=${this._triggerTextHidden}
                        >${this._displayLabel}</span
                      >${toggle}`,
                  )}
                </div>
              </div>
            `
          : html`
              <!-- With no chips, the opener is the whole field, so outlines cover it. -->
              ${opener(
                'anchor',
                html`<span class="value"
                    ><span part="input" aria-hidden=${this._triggerTextHidden}
                      >${this._displayLabel}</span
                    ></span
                  >
                  ${toggle}`,
              )}
            `}
        ${this._renderRequiredText()} ${this._renderDialogPopup()}
        <slot @slotchange=${this._handleSelectSlotChange}></slot>
      `;
    }

    return html`
      <div id="anchor" part="anchor" @click=${this._handleAnchorClick}>
        <div class="value">
          ${showChips ? this._renderChips() : nothing}

          <input
            id="trigger"
            part="input"
            type="text"
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded=${this.open ? 'true' : 'false'}
            aria-controls="listbox"
            aria-autocomplete="list"
            aria-required=${this.required ? 'true' : 'false'}
            ?disabled=${this.disabled}
            placeholder=${this._inputPlaceholder}
            .value=${this._filterText}
            autocomplete="off"
            autocapitalize=${this.allowCreate ? nothing : 'none'}
            spellcheck="false"
            @input=${this._handleInput}
            @keydown=${this._handleInputKeyDown}
            @focus=${this._handleInputFocus}
          />
        </div>

        <button
          id="toggle"
          type="button"
          part="toggle"
          aria-hidden="true"
          tabindex="-1"
          @click=${this._handleToggleClick}
        >
          <span id="toggle-icon">
            <slot name="toggle-icon">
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
        </button>
      </div>

      <rc-listbox
        lang=${this.getAttribute('lang') ?? nothing}
        id="listbox"
        part="listbox"
        popover="manual"
        aria-label=${this._accessibleName || this._text.options}
        ?multiple=${this.multiple}
        checkmark
        .filterStrategy=${this.filterStrategy}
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
}

export default RCCombobox;
