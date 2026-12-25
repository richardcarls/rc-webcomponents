import { ReactiveElement } from 'lit';
import { property } from 'lit/decorators.js';

import {
  LiveAnnouncer,
  MessagesController,
  MorphRecoveryController,
  randomId,
  syncDefaultAttribute,
} from '@rcarls/rc-common';
import { ensureDataTableBaseStyles } from './dataTableBaseStyles.js';

const TABLE_SELECTOR = ':scope > table';
const SORTABLE_HEADER_SELECTOR = 'th[data-rc-sort-key]';
const SORT_CONTROL_SELECTOR = ':scope > :is(button, a)';

/** The direction a column is sorted in. */
export type RCDataTableSortDirection = 'ascending' | 'descending';

/** Built-in text of `rc-data-table`. */
export interface RCDataTableMessages {
  /** Announcement after a sort, when `announce` is set. */
  sorted: (column: string, direction: RCDataTableSortDirection) => string;
}

export const DEFAULT_DATA_TABLE_MESSAGES: Readonly<RCDataTableMessages> = Object.freeze({
  sorted: (column: string, direction: RCDataTableSortDirection) =>
    `Sorted by ${column}, ${direction}`,
});

declare module '@rcarls/rc-common' {
  interface RCMessageCatalog {
    'rc-data-table': RCDataTableMessages;
  }
}

/** Detail of `rc-data-table-sort`. */
export interface RCDataTableSortEvent {
  /** The `data-rc-sort-key` of the column the user asked to sort by. */
  key: string;
  /** The requested direction. */
  direction: RCDataTableSortDirection;
  /** The sort column before the request, if any. */
  previousKey: string | undefined;
  /** The sort direction before the request, if any. */
  previousDirection: RCDataTableSortDirection | undefined;
}

declare global {
  interface HTMLElementTagNameMap {
    'rc-data-table': RCDataTable;
  }

  interface HTMLElementEventMap {
    'rc-data-table-sort': CustomEvent<RCDataTableSortEvent>;
  }
}

const isDirection = (value: unknown): value is RCDataTableSortDirection =>
  value === 'ascending' || value === 'descending';

/**
 * Sortable-header enhancer for a native `<table>`, following the WAI-ARIA
 * sortable table example.
 *
 * The consumer authors the table, and in each sortable column header a native
 * `<button>`, or a link to a server-sorted URL, inside a
 * `<th data-rc-sort-key="...">`. The element never sorts rows: it reflects the
 * sort state as `aria-sort` on the active header, draws a sort indicator for
 * every sortable column, and reports each request as `rc-data-table-sort` for
 * the consumer to re-render the rows. Headers that are links still navigate
 * unless a listener cancels the event.
 *
 * The host is the table's inline scroll container. While the table overflows,
 * the host becomes a focusable group named by the table's `<caption>`, so
 * keyboard users can scroll it.
 *
 * Built-in text follows the element's own `lang`, else `<html lang>`: per
 * element through `messages`, or for every instance through
 * `registerMessages()` from `@rcarls/rc-common` under `rc-data-table`.
 *
 * @see {@link https://richardcarls.github.io/rc-webcomponents/components/rc-data-table rc-data-table docs}
 * @see {@link https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/ WAI-ARIA sortable table example}
 *
 * @fires rc-data-table-sort - Fired when the user activates a sortable column header.
 *   Cancelable; canceling it also cancels the click, so a header link does not navigate.
 *
 * @attr sort-key - Controlled sort column, matching a header's `data-rc-sort-key`. Host writes
 *   are silent.
 * @attr sort-direction - Controlled sort direction: `ascending` or `descending`.
 * @attr default-sort-key - Initial sort column for uncontrolled use.
 * @attr default-sort-direction - Initial sort direction for uncontrolled use.
 * @attr announce - Announces each user sort through a polite live region.
 *
 * @cssprop [--rc-data-table-cell-padding-block] - Cell block padding. Defers to the user agent
 *   when unset.
 * @cssprop [--rc-data-table-cell-padding-inline] - Cell inline padding. Defers to the user
 *   agent when unset.
 * @cssprop [--rc-data-table-sort-indicator-gap=0.25em] - Space between a header label and its
 *   sort indicator.
 * @cssprop [--rc-data-table-sort-none='\25C7'] - Indicator for a sortable column that is not
 *   sorted.
 * @cssprop [--rc-data-table-sort-ascending='\25B2'] - Indicator for an ascending column.
 * @cssprop [--rc-data-table-sort-descending='\25BC'] - Indicator for a descending column.
 */
export class RCDataTable extends ReactiveElement {
  /** Writes the element's attributes again after a DOM morph removes them. */
  protected readonly _morphRecovery = new MorphRecoveryController(this);

  /** Announces each user sort through a polite live region. */
  @property({ type: Boolean })
  announce = false;

  /** Built-in text overrides; unset keys fall back to registered text, then English. */
  @property({ attribute: false })
  messages: Partial<RCDataTableMessages> | undefined;

  private _sortKey: string | undefined;
  private _sortDirection: RCDataTableSortDirection | undefined;
  private _defaultSortKey: string | undefined;
  private _defaultSortDirection: RCDataTableSortDirection = 'ascending';
  private _uncontrolledKey: string | undefined;
  private _uncontrolledDirection: RCDataTableSortDirection | undefined;

  private readonly _messages = new MessagesController(
    this,
    'rc-data-table',
    DEFAULT_DATA_TABLE_MESSAGES,
    { overrides: () => this.messages },
  );

  // Created on connect or first use, so constructing the element without a
  // DOM (a server render) cannot throw.
  private _mutationObserver: MutationObserver | undefined;
  private _resizeObserver: ResizeObserver | undefined;
  private _announcer: LiveAnnouncer | undefined;
  private readonly _$managedSort = new Set<Element>();
  private readonly _$controls = new Set<HTMLElement>();
  private _scrollableWritten = false;
  private _writtenCaptionId: string | null = null;
  private _writtenTabIndex: string | null = null;
  private _writtenRole: string | null = null;
  private _writtenLabelledBy: string | null = null;

  /** Current sort column. Host writes are silent; assign `undefined` to release control. */
  @property({ attribute: 'sort-key' })
  get sortKey(): string | undefined {
    return this._sortKey ?? this._uncontrolledKey ?? this._defaultSortKey;
  }

  set sortKey(value: string | undefined) {
    const oldValue = this.sortKey;

    this._sortKey = value ?? undefined;
    this.requestUpdate('sortKey', oldValue);
  }

  /** Current sort direction. Host writes are silent. */
  @property({ attribute: 'sort-direction' })
  get sortDirection(): RCDataTableSortDirection {
    const value = this._sortDirection ?? this._uncontrolledDirection ?? this._defaultSortDirection;

    return isDirection(value) ? value : 'ascending';
  }

  set sortDirection(value: RCDataTableSortDirection | undefined) {
    const oldValue = this.sortDirection;

    this._sortDirection = isDirection(value) ? value : undefined;
    this.requestUpdate('sortDirection', oldValue);
  }

  /** Initial sort column for uncontrolled use. */
  @property({ attribute: 'default-sort-key' })
  get defaultSortKey(): string | undefined {
    return this._defaultSortKey;
  }

  set defaultSortKey(value: string | undefined) {
    const oldValue = this._defaultSortKey;

    this._defaultSortKey = value ?? undefined;
    this.requestUpdate('defaultSortKey', oldValue);
  }

  /** Initial sort direction for uncontrolled use. */
  @property({ attribute: 'default-sort-direction' })
  get defaultSortDirection(): RCDataTableSortDirection {
    return this._defaultSortDirection;
  }

  set defaultSortDirection(value: RCDataTableSortDirection) {
    const oldValue = this._defaultSortDirection;

    this._defaultSortDirection = isDirection(value) ? value : 'ascending';
    this.requestUpdate('defaultSortDirection', oldValue);
  }

  /** Renders nothing: the consumer's `<table>` stays the element's only content. */
  protected override createRenderRoot(): HTMLElement {
    return this;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    ensureDataTableBaseStyles(this.getRootNode() as Document | ShadowRoot);
    this._mutationObserver ??= new MutationObserver(() => this._sync());

    this._mutationObserver.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-rc-sort-key'],
    });

    if (typeof ResizeObserver === 'function') {
      this._resizeObserver ??= new ResizeObserver(() => this._syncScrollable());
      this._resizeObserver.observe(this);
    }

    // A reconnected table can have new headers without another render.
    if (this.hasUpdated) {
      this._sync();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this._mutationObserver?.disconnect();
    this._resizeObserver?.disconnect();
    this._syncControls([]);
    this._announcer?.dispose();
    this._announcer = undefined;
  }

  protected override firstUpdated(): void {
    if (!import.meta.env.DEV) {
      return;
    }

    const $table = this.querySelector(TABLE_SELECTOR);

    if (!$table) {
      console.warn(
        '[rc-data-table] No direct child <table> found. Place a native <table> inside <rc-data-table>.',
        this,
      );

      return;
    }

    const $headers = this._$headers();

    for (const $th of $headers) {
      if (!$th.querySelector(SORT_CONTROL_SELECTOR)) {
        console.warn(
          '[rc-data-table] A sortable header has no direct child <button> or <a>. Put the ' +
            'header text in a native <button type="button"> inside the <th>.',
          $th,
        );
      }
    }

    if ($headers.length > 0 && !$table.querySelector(':scope > caption')) {
      console.warn(
        '[rc-data-table] A sortable table has no <caption>. Name the table, and say there that ' +
          'column headers with buttons sort the table.',
        $table,
      );
    }
  }

  protected override updated(): void {
    this._sync();
  }

  private _$headers(): HTMLTableCellElement[] {
    const $table = this.querySelector(TABLE_SELECTOR);

    return $table
      ? [...$table.querySelectorAll<HTMLTableCellElement>(SORTABLE_HEADER_SELECTOR)].filter(
          ($header) => $header.closest('table') === $table,
        )
      : [];
  }

  private _sync(): void {
    const key = this.sortKey;
    const direction = this.sortDirection;
    const $active = new Set<Element>();
    const $headers = this._$headers();

    this._syncControls(
      $headers.flatMap(($th) => [...$th.querySelectorAll<HTMLElement>(SORT_CONTROL_SELECTOR)]),
    );

    for (const $th of $headers) {
      if (key !== undefined && $th.dataset.rcSortKey === key) {
        $active.add($th);

        if ($th.getAttribute('aria-sort') !== direction) {
          $th.setAttribute('aria-sort', direction);
        }
      }
    }

    // Unsorted columns carry no aria-sort, rather than "none".
    for (const $th of this._$managedSort) {
      if (!$active.has($th)) {
        $th.removeAttribute('aria-sort');
      }
    }

    this._$managedSort.clear();
    $active.forEach(($th) => this._$managedSort.add($th));
    this._syncScrollable();
  }

  /**
   * Listens on the controls, not the host. Firefox for Android exposes every
   * descendant of an element with a click listener as clickable, so TalkBack
   * clicks the header cell and never reaches the button inside it.
   */
  private _syncControls($controls: HTMLElement[]): void {
    for (const $control of this._$controls) {
      if (!$controls.includes($control)) {
        $control.removeEventListener('click', this._onClick);
        this._$controls.delete($control);
      }
    }

    for (const $control of $controls) {
      $control.addEventListener('click', this._onClick);
      this._$controls.add($control);
    }
  }

  /** While the table overflows, the host is a focusable group named by the caption. */
  private _syncScrollable(): void {
    const overflowing =
      this.scrollWidth > this.clientWidth + 1 || this.scrollHeight > this.clientHeight + 1;
    const $caption = this.querySelector<HTMLElement>(`${TABLE_SELECTOR} > caption`);

    if (overflowing) {
      this._writtenTabIndex = syncDefaultAttribute(this, 'tabindex', '0', this._writtenTabIndex);

      this._writtenRole = syncDefaultAttribute(this, 'role', 'group', this._writtenRole);

      if ($caption && (!this.hasAttribute('aria-labelledby') || this._writtenLabelledBy)) {
        if (!$caption.id) {
          $caption.id = `rc-data-table-caption-${randomId()}`;
          this._writtenCaptionId = $caption.id;
        }

        this._writtenLabelledBy = syncDefaultAttribute(
          this,
          'aria-labelledby',
          $caption.id,
          this._writtenLabelledBy,
        );
      }

      this._scrollableWritten = true;
    } else if (this._scrollableWritten) {
      for (const [name, written] of [
        ['tabindex', this._writtenTabIndex],
        ['role', this._writtenRole],
        ['aria-labelledby', this._writtenLabelledBy],
      ] as const) {
        if (written !== null && this.getAttribute(name) === written) {
          this.removeAttribute(name);
        }
      }

      this._writtenTabIndex = null;
      this._writtenRole = null;
      this._writtenLabelledBy = null;

      if ($caption && this._writtenCaptionId === $caption.id) {
        $caption.removeAttribute('id');
      }

      this._writtenCaptionId = null;
      this._scrollableWritten = false;
    }
  }

  private _onClick = (event: MouseEvent): void => {
    const $control = event.currentTarget as HTMLElement;
    const $th = $control.parentElement;

    if (
      !($th instanceof HTMLTableCellElement) ||
      !$th.matches(SORTABLE_HEADER_SELECTOR) ||
      !this._$headers().includes($th)
    ) {
      return;
    }

    const key = $th.dataset.rcSortKey ?? '';
    const previousKey = this.sortKey;
    const previousDirection = previousKey === undefined ? undefined : this.sortDirection;
    const first =
      $th.getAttribute('data-rc-sort-first') === 'descending' ? 'descending' : 'ascending';
    const direction: RCDataTableSortDirection =
      key === previousKey
        ? previousDirection === 'ascending'
          ? 'descending'
          : 'ascending'
        : first;

    const sort = new CustomEvent<RCDataTableSortEvent>('rc-data-table-sort', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { key, direction, previousKey, previousDirection },
    });

    if (!this.dispatchEvent(sort)) {
      event.preventDefault();

      return;
    }

    if (this._sortKey === undefined && this._sortDirection === undefined) {
      this._uncontrolledKey = key;
      this._uncontrolledDirection = direction;
      this.requestUpdate('sortKey', previousKey);
      this.requestUpdate('sortDirection', previousDirection);
    }

    if (this.announce) {
      const column = $control.textContent?.replace(/\s+/g, ' ').trim() || key;

      // The live region lives outside the host so it never joins the
      // consumer's table markup, which a framework may own. It mounts in the
      // open dialog around the host, else the current body.
      this._announcer ??= new LiveAnnouncer(this);
      this._announcer.announce(this._messages.value.sorted(column, direction));
    }
  };
}

export default RCDataTable;
