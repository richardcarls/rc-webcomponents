import { isServer, type ReactiveController, type ReactiveControllerHost } from 'lit';

export interface ItemsCollectionBaseOption {
  value: string;
  label: string;
  disabled?: boolean;
  data?: unknown;
}

export interface ItemsCollectionSelectableOption extends ItemsCollectionBaseOption {
  kind?: 'option';
  /**
   * The value is new: it isn't among the values the consumer already had. A
   * combobox marks the options its Create action adds, and its chips show it.
   */
  created?: boolean;
}

export interface ItemsCollectionActionOption extends ItemsCollectionBaseOption {
  kind: 'action';
  action: string;
}

export type ItemsCollectionOption = ItemsCollectionSelectableOption | ItemsCollectionActionOption;

export type ItemsCollectionFilterStrategy =
  | 'prefix'
  | 'contains'
  | ((label: string, query: string) => boolean);

export interface ItemsCollectionControllerOptions {
  /** Stable ID prefix for rendered option elements, e.g. `'rc-lb-1'`. */
  idPrefix: string;
  /**
   * Called once on first connect when pre-rendered `<li>` children are found
   * and `setOptions()` has not yet been called. Use to sync selection state
   * after bootstrap.
   */
  onInitFromDom?: (options: ItemsCollectionOption[]) => void;
  /** Called when the user activates an option by pointer. */
  onActivate: (option: ItemsCollectionOption) => void;
}

/**
 * Manages a `<ul role="presentation">` + `<li role="option">` DOM subtree
 * inside the host element's light DOM.
 *
 * Options and selection state are driven imperatively; the controller syncs
 * changes directly to the DOM without triggering Lit re-renders.
 *
 * On first connect the controller can bootstrap from pre-rendered `<li>`
 * elements, enabling progressive enhancement. Once `setOptions()` is called
 * at any point the DOM is fully controlled and bootstrap will not run again.
 */
export class ItemsCollectionController implements ReactiveController {
  private readonly _host: ReactiveControllerHost & Element;
  private readonly _idPrefix: string;
  private readonly _onInitFromDom?: (options: ItemsCollectionOption[]) => void;
  private readonly _onActivate: (option: ItemsCollectionOption) => void;

  private _ul: HTMLUListElement | null = null;
  private _options: ItemsCollectionOption[] = [];
  private _liElements: HTMLLIElement[] = [];
  private _nextOptionId = 0;
  private _createLi: HTMLLIElement | null = null;
  private _createOption: ItemsCollectionActionOption | null = null;
  private _selectedValues = new Set<string>();
  private _filterText = '';
  private _filterStrategy: ItemsCollectionFilterStrategy = 'contains';
  private _checkmark = false;
  private _optionsInitialized = false;

  /**
   * Movement (in CSS pixels) beyond which a pending touch activation is
   * treated as a scroll gesture instead of a tap.
   */
  private static readonly _TOUCH_TAP_THRESHOLD = 10;

  /** Touch pointerdown awaiting pointerup to confirm a tap versus a scroll. */
  private _pendingTouchActivation: {
    pointerId: number;
    li: HTMLLIElement;
    startX: number;
    startY: number;
  } | null = null;

  /**
   * Time (in ms) after a canceled touch ends during which the browser's
   * follow-up `click` still confirms it as a tap. Covers the tap-to-click
   * delay browsers add while waiting for a possible double tap.
   */
  private static readonly _CANCELED_TAP_CLICK_WINDOW = 500;

  /**
   * Time (in ms) after a pointer event during which a `click` belongs to that
   * pointer gesture. Later clicks with no pointer events, as Firefox for
   * Android sends for a TalkBack double-tap, are activations.
   */
  private static readonly _POINTER_CLICK_WINDOW = 1000;

  /** `timeStamp` of the last `pointerdown`, `pointerup`, or `pointercancel` on the host. */
  private _lastPointerAt = Number.NEGATIVE_INFINITY;

  /**
   * Touch the browser canceled before it moved past the tap threshold.
   * Firefox Android fires `pointercancel` instead of `pointerup` as soon as
   * its scroller claims a touch, even for a stationary tap, yet still follows
   * a real tap with `click`. That `click` confirms the tap. The record is
   * dropped once the touch moves past the threshold (a scroll), and a click
   * only counts while the touch is down or within
   * `_CANCELED_TAP_CLICK_WINDOW` of `touchend`, so an unrelated later click
   * (a screen reader activation, a script) cannot resurrect it.
   */
  private _canceledTouch: {
    li: HTMLLIElement;
    startX: number;
    startY: number;
    /** `timeStamp` after which a click no longer confirms; set on `touchend`. */
    expiresAt: number;
  } | null = null;

  constructor(host: ReactiveControllerHost & Element, options: ItemsCollectionControllerOptions) {
    this._host = host;
    this._idPrefix = options.idPrefix;
    this._onInitFromDom = options.onInitFromDom;
    this._onActivate = options.onActivate;
    host.addController(this);
  }

  hostConnected(): void {
    this._host.addEventListener('pointerdown', this._onPointerDown);
    this._host.addEventListener('pointermove', this._onPointerMove);
    this._host.addEventListener('pointerup', this._onPointerUp);
    this._host.addEventListener('pointercancel', this._onPointerCancel);
    this._host.addEventListener('touchmove', this._onTouchMove, { passive: true });
    this._host.addEventListener('touchend', this._onTouchEnd, { passive: true });
    this._host.addEventListener('mousedown', this._onMouseDown);
    this._host.addEventListener('click', this._onClick);

    if (!this._optionsInitialized) {
      this._bootstrapFromDom();
    }
  }

  hostDisconnected(): void {
    this._host.removeEventListener('pointerdown', this._onPointerDown);
    this._host.removeEventListener('pointermove', this._onPointerMove);
    this._host.removeEventListener('pointerup', this._onPointerUp);
    this._host.removeEventListener('pointercancel', this._onPointerCancel);
    this._host.removeEventListener('touchmove', this._onTouchMove);
    this._host.removeEventListener('touchend', this._onTouchEnd);
    this._host.removeEventListener('mousedown', this._onMouseDown);
    this._host.removeEventListener('click', this._onClick);
    this._pendingTouchActivation = null;
    this._canceledTouch = null;
  }

  // -- Accessors --

  get allOptions(): readonly ItemsCollectionOption[] {
    return this._options;
  }

  get selectedValues(): string[] {
    return [...this._selectedValues];
  }

  get filterText(): string {
    return this._filterText;
  }

  isSelected(value: string): boolean {
    return this._selectedValues.has(value);
  }

  optionForElement(element: Element): ItemsCollectionOption | null {
    if (element === this._createLi) {
      return this._createOption;
    }

    const index = this._liElements.indexOf(element as HTMLLIElement);

    return index === -1 ? null : (this._options[index] ?? null);
  }

  /**
   * Navigable option elements: visible (not `[hidden]`) and not `aria-disabled`.
   * Includes the create option when set. Consumed by `ActiveDescendantController`.
   */
  get navigableItems(): Element[] {
    const results: Element[] = [];

    for (let i = 0; i < this._liElements.length; i++) {
      const li = this._liElements[i];
      const opt = this._options[i];

      if (opt?.disabled || li.hidden) {
        continue;
      }

      results.push(li);
    }

    if (this._createLi !== null) {
      results.push(this._createLi);
    }

    return results;
  }

  set checkmark(value: boolean) {
    if (this._checkmark === value) {
      return;
    }

    this._checkmark = value;
    this._syncCheckmarks();
  }

  // -- Mutation methods --

  /** Replace the full option list. Sets the controller as authoritative, preventing DOM bootstrap. */
  setOptions(options: ItemsCollectionOption[]): void {
    this._optionsInitialized = true;
    this._options = [...options];

    // A server render has no light DOM to build; the client builds it when the
    // element hydrates and the options are set again.
    if (isServer) {
      return;
    }

    this._ensureContainer();
    this._syncOptionsToDom();
  }

  /** Append a single option without replacing the list. */
  appendOption(opt: ItemsCollectionOption): void {
    this._optionsInitialized = true;
    this._options = [...this._options, opt];

    const ul = this._ensureContainer();
    const li = this._createLiElement(opt);

    this._liElements.push(li);

    if (this._createLi) {
      ul.insertBefore(li, this._createLi);
    } else {
      ul.appendChild(li);
    }

    this._applyFilterToLi(li, opt);
  }

  /** Update `aria-selected` on all option elements to match `values`. */
  setSelectedValues(values: string[]): void {
    const actionValues = new Set(
      this._options.filter((opt) => opt.kind === 'action').map((opt) => opt.value),
    );

    if (this._createOption) {
      actionValues.add(this._createOption.value);
    }

    this._selectedValues = new Set(values.filter((value) => !actionValues.has(value)));
    this._syncSelectedToDom();
  }

  /**
   * Apply a filter — sets `[hidden]` on non-matching `<li>` elements.
   * The strategy is stored and re-used when options change.
   */
  filterOptions(text: string, strategy: ItemsCollectionFilterStrategy = 'contains'): void {
    this._filterText = text;
    this._filterStrategy = strategy;
    this._syncFilterToDom();
  }

  /** Remove `[hidden]` from all option elements. */
  clearFilter(): void {
    this._filterText = '';
    this._syncFilterToDom();
  }

  /**
   * Show or hide the synthetic "Create" option at the end of the list.
   * Pass `null` to remove it. `label` is the option's visible text, such as
   * `Create "pears"`; it defaults to the text itself.
   */
  setCreateOption(text: string | null, label?: string): void {
    if (text === null) {
      this._createLi?.remove();
      this._createLi = null;
      this._createOption = null;

      return;
    }

    const trimmed = text.trim();

    this._createOption = {
      kind: 'action',
      action: 'create',
      value: `create:${trimmed}`,
      label: label ?? trimmed,
      data: { text: trimmed },
    };

    if (!this._createLi) {
      const ul = this._ensureContainer();
      const li = document.createElement('li');

      li.setAttribute('id', `${this._idPrefix}-create`);
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.setAttribute('part', 'option create-option');

      if (this._checkmark) {
        this._ensureCheckmark(li);
      }

      ul.appendChild(li);
      this._createLi = li;
    }

    this._createLi.setAttribute('data-value', this._createOption.value);
    this._createLi.setAttribute('data-action', this._createOption.action);
    this._setLabelText(this._createLi, this._createOption.label);
  }

  // -- Private: DOM management --

  private _ensureContainer(): HTMLUListElement {
    if (this._ul) {
      return this._ul;
    }

    let ul = this._host.querySelector<HTMLUListElement>(':scope > ul');

    if (!ul) {
      ul = document.createElement('ul');
      this._host.appendChild(ul);
    }

    ul.setAttribute('role', 'presentation');
    this._ul = ul;

    return ul;
  }

  private _bootstrapFromDom(): void {
    const ul = this._host.querySelector<HTMLUListElement>(':scope > ul');

    if (!ul) {
      return;
    }

    this._ul = ul;
    ul.setAttribute('role', 'presentation');

    const liElements = Array.from(ul.querySelectorAll<HTMLLIElement>(':scope > li'));

    if (liElements.length === 0) {
      return;
    }

    const options: ItemsCollectionOption[] = [];

    for (let i = 0; i < liElements.length; i++) {
      const li = liElements[i];
      const value =
        li.getAttribute('data-value') ?? li.getAttribute('value') ?? li.textContent?.trim() ?? '';
      const label = li.textContent?.trim() ?? '';
      const disabled = li.hasAttribute('disabled') || li.getAttribute('aria-disabled') === 'true';

      options.push({ value, label, disabled });

      li.setAttribute('role', 'option');
      li.setAttribute('id', `${this._idPrefix}-${this._nextOptionId++}`);
      li.setAttribute('part', 'option');
      li.setAttribute('data-value', value);
      li.setAttribute('aria-selected', this._selectedValues.has(value) ? 'true' : 'false');
      li.setAttribute('aria-disabled', disabled ? 'true' : 'false');

      if (this._checkmark) {
        this._ensureCheckmark(li);
      }
    }

    this._options = options;
    this._liElements = liElements;
    this._onInitFromDom?.(options);
  }

  private _syncOptionsToDom(): void {
    const ul = this._ensureContainer();
    const previousIds = new Map<string, string[]>();

    // Match duplicate values in occurrence order. A removed option's ID is never
    // assigned to a different value, even across multiple replacements.
    for (const li of [...this._liElements].reverse()) {
      const key = JSON.stringify([li.getAttribute('data-value'), li.getAttribute('data-action')]);
      const ids = previousIds.get(key) ?? [];

      ids.push(li.id);
      previousIds.set(key, ids);
      li.remove();
    }

    this._liElements = [];

    for (const option of this._options) {
      const key = JSON.stringify([option.value, option.kind === 'action' ? option.action : null]);
      const li = this._createLiElement(option, previousIds.get(key)?.pop());

      this._liElements.push(li);
      ul.appendChild(li);
    }

    if (this._createLi) {
      ul.appendChild(this._createLi);
    }

    this._syncFilterToDom();
  }

  private _createLiElement(
    opt: ItemsCollectionOption,
    id = `${this._idPrefix}-${this._nextOptionId++}`,
  ): HTMLLIElement {
    const $li = document.createElement('li');

    $li.setAttribute('role', 'option');
    $li.setAttribute('id', id);
    $li.setAttribute('part', 'option');
    $li.setAttribute('data-value', opt.value);

    if (opt.kind === 'action') {
      $li.setAttribute('data-action', opt.action);
    } else {
      $li.removeAttribute('data-action');
    }

    $li.setAttribute('aria-selected', this._selectedValues.has(opt.value) ? 'true' : 'false');
    $li.setAttribute('aria-disabled', opt.disabled ? 'true' : 'false');

    if (this._checkmark) {
      this._ensureCheckmark($li);
    }

    this._setLabelText($li, opt.label);

    return $li;
  }

  private _setLabelText($li: HTMLLIElement, text: string): void {
    for (const child of $li.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        child.textContent = text;

        return;
      }
    }

    $li.appendChild(document.createTextNode(text));
  }

  private _ensureCheckmark($li: HTMLLIElement): void {
    if ($li.querySelector('[part="option-checkmark"]')) {
      return;
    }

    const $span = document.createElement('span');

    $span.setAttribute('part', 'option-checkmark');
    $span.setAttribute('aria-hidden', 'true');
    $span.textContent = '✓';
    $li.insertBefore($span, $li.firstChild);
  }

  private _removeCheckmark(li: HTMLLIElement): void {
    li.querySelector('[part="option-checkmark"]')?.remove();
  }

  private _syncCheckmarks(): void {
    const allLis = this._createLi ? [...this._liElements, this._createLi] : [...this._liElements];

    for (const li of allLis) {
      if (this._checkmark) {
        this._ensureCheckmark(li);
      } else {
        this._removeCheckmark(li);
      }
    }
  }

  private _syncSelectedToDom(): void {
    for (let i = 0; i < this._liElements.length; i++) {
      const opt = this._options[i];

      if (!opt) {
        continue;
      }

      this._liElements[i].setAttribute(
        'aria-selected',
        this._selectedValues.has(opt.value) ? 'true' : 'false',
      );
    }
  }

  private _syncFilterToDom(): void {
    for (let i = 0; i < this._liElements.length; i++) {
      const opt = this._options[i];

      if (!opt) {
        continue;
      }

      this._applyFilterToLi(this._liElements[i], opt);
    }
  }

  private _applyFilterToLi(li: HTMLLIElement, opt: ItemsCollectionOption): void {
    li.hidden = !this._isVisible(opt);
  }

  private _isVisible(opt: ItemsCollectionOption): boolean {
    if (!this._filterText) {
      return true;
    }

    const label = opt.label.toLowerCase();
    const query = this._filterText.toLowerCase();

    if (typeof this._filterStrategy === 'function') {
      return this._filterStrategy(label, query);
    }

    if (this._filterStrategy === 'contains') {
      return label.includes(query);
    }

    return label.startsWith(query);
  }

  private _resolveOptionLi(target: Element | null): HTMLLIElement | null {
    if (!target) {
      return null;
    }

    const li = target.closest<HTMLLIElement>('li[data-value]');

    if (!li || li.getAttribute('role') !== 'option') {
      return null;
    }

    if (li.parentElement !== this._ul) {
      return null;
    }

    return li;
  }

  /**
   * Claims an event as an option activation: stops it from continuing
   * to bubble/compose past this point (left unstopped, a composed event can
   * still be observed by ancestors outside this component — e.g. a <label>
   * wrapping an unrelated sibling control — and be reinterpreted as an
   * interaction with something else entirely), then activates the option.
   */
  private _activateLi(li: HTMLLIElement, e: Event): void {
    e.preventDefault();
    e.stopPropagation();

    const option = this.optionForElement(li);

    if (option) {
      this._onActivate(option);
    }
  }

  private _onPointerDown = (e: Event): void => {
    const pointerEvent = e as PointerEvent;
    const li = this._resolveOptionLi(pointerEvent.target as Element | null);

    this._canceledTouch = null;
    this._lastPointerAt = e.timeStamp;

    if (!li) {
      return;
    }

    // Touch input can't distinguish a tap from the start of a scroll drag
    // until the pointer either lifts near where it started (a tap) or moves
    // past a scroll threshold (a drag). Defer activation to pointerup and
    // leave this pointerdown alone so the browser's native scroll can still
    // take over — claiming it here (as we do for mouse/pen below) would
    // preventDefault() the touch's default pan behavior and toggle the
    // option under the finger before any scroll gesture could start.
    if (pointerEvent.pointerType === 'touch') {
      // Only track one pending touch activation at a time; a second
      // simultaneous touch is ignored rather than displacing the first.
      if (this._pendingTouchActivation) {
        return;
      }

      this._pendingTouchActivation = {
        pointerId: pointerEvent.pointerId,
        li,
        startX: pointerEvent.clientX,
        startY: pointerEvent.clientY,
      };

      return;
    }

    // Mouse/pen: claim immediately. Activating on pointerdown (rather than
    // waiting for click) matters here so the option commits before a host
    // blur triggered by the same interaction can close the popup first.
    this._activateLi(li, pointerEvent);
  };

  private _onPointerMove = (e: Event): void => {
    const pending = this._pendingTouchActivation;
    const pointerEvent = e as PointerEvent;

    if (!pending || pointerEvent.pointerId !== pending.pointerId) {
      return;
    }

    const distance = Math.hypot(
      pointerEvent.clientX - pending.startX,
      pointerEvent.clientY - pending.startY,
    );

    if (distance > ItemsCollectionController._TOUCH_TAP_THRESHOLD) {
      // Moved past the tap threshold; this is a scroll, not an activation.
      // Leave it unclaimed so the browser's native scroll keeps running.
      this._pendingTouchActivation = null;
    }
  };

  private _onPointerUp = (e: Event): void => {
    const pending = this._pendingTouchActivation;
    const pointerEvent = e as PointerEvent;

    this._lastPointerAt = e.timeStamp;

    if (!pending || pointerEvent.pointerId !== pending.pointerId) {
      return;
    }

    this._pendingTouchActivation = null;
    this._activateLi(pending.li, pointerEvent);
  };

  private _onPointerCancel = (e: Event): void => {
    const pointerEvent = e as PointerEvent;

    const pending = this._pendingTouchActivation;

    this._lastPointerAt = e.timeStamp;

    if (pending?.pointerId === pointerEvent.pointerId) {
      // Still within the tap threshold: wait for the browser's `click` to
      // tell a canceled tap from the start of a scroll.
      this._canceledTouch = {
        li: pending.li,
        startX: pending.startX,
        startY: pending.startY,
        expiresAt: Number.POSITIVE_INFINITY,
      };

      this._pendingTouchActivation = null;
    }
  };

  // Pointer events stop after `pointercancel`, but touch events keep coming,
  // so they track whether the canceled touch turned into a scroll.
  private _onTouchMove = (e: Event): void => {
    const canceled = this._canceledTouch;
    const touch = (e as TouchEvent).changedTouches[0];

    if (!canceled || !touch) {
      return;
    }

    const distance = Math.hypot(touch.clientX - canceled.startX, touch.clientY - canceled.startY);

    if (distance > ItemsCollectionController._TOUCH_TAP_THRESHOLD) {
      this._canceledTouch = null;
    }
  };

  private _onTouchEnd = (e: Event): void => {
    if (this._canceledTouch) {
      this._canceledTouch.expiresAt =
        e.timeStamp + ItemsCollectionController._CANCELED_TAP_CLICK_WINDOW;
    }
  };

  /**
   * Keeps focus on the control that owns a list that can't take focus itself, such as a popup
   * whose trigger holds focus. An option isn't focusable, so a `mousedown` on it would move focus
   * to the page. Firefox for Android sends one, with no pointer events, for a TalkBack double-tap,
   * and TalkBack follows focus out of the list. A focusable list keeps its default and takes focus.
   */
  private _onMouseDown = (e: Event): void => {
    if (!this._host.hasAttribute('tabindex') && this._resolveOptionLi(e.target as Element | null)) {
      e.preventDefault();
    }
  };

  private _onClick = (e: Event): void => {
    const canceled = this._canceledTouch;

    this._canceledTouch = null;

    const li = this._resolveOptionLi(e.target as Element | null);
    // A click that ends a pointer gesture was already handled, or rejected, by that gesture.
    const followsPointer =
      e.timeStamp - this._lastPointerAt <= ItemsCollectionController._POINTER_CLICK_WINDOW;

    // Assistive technology can activate an option with a click alone.
    if (
      li &&
      ((e as MouseEvent).detail === 0 ||
        !followsPointer ||
        (canceled?.li === li && e.timeStamp <= canceled.expiresAt))
    ) {
      this._activateLi(li, e);
    }
  };
}
