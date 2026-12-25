/** One cell after the value cell, shown with the bar's details. */
export interface RCBarChartDetail {
  /** Text of the column's header cell, or an empty string when there is none. */
  header: string;
  /** Text of the cell. */
  text: string;
}

/** One bar, read from a table body row. */
export interface RCBarChartBar {
  /** The row header's text: the bar's category. */
  label: string;
  /** The bar's value, or `null` when the row has none, which leaves a gap. */
  value: number | null;
  /** The value cell's text, as the author wrote it. */
  valueText: string;
  /** The row has `data-rc-partial`: a value that is still growing, such as today's total. */
  partial: boolean;
  /** The row's remaining cells, in column order. */
  details: RCBarChartDetail[];
}

/** What a chart reads from its `<table>`. */
export interface RCBarChartData {
  /** The caption's text, or an empty string. */
  caption: string;
  /** The value column's header text, or an empty string. */
  valueHeader: string;
  bars: RCBarChartBar[];
}

const NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

const text = ($el: Element | null | undefined) =>
  ($el?.textContent ?? '').replace(/\s+/g, ' ').trim();

/**
 * A cell's numeric value: the `value` of a `<data>` element in it, else its
 * text when that is a plain number. Formatted text such as `1,240` has no
 * value without a `<data>` element, since its separators depend on the locale.
 */
export function cellValue($cell: Element | undefined): number | null {
  if (!$cell) {
    return null;
  }

  const $data = $cell.querySelector('data');
  const token = ($data ? $data.value : ($cell.textContent ?? '')).trim();

  if (!NUMBER.test(token)) {
    return null;
  }

  const value = Number(token);

  return Number.isFinite(value) ? value : null;
}

/** The header row's cells: the last row of `<thead>`, else none. */
function headerCells($table: HTMLTableElement): Element[] {
  const rows = $table.tHead?.rows;
  const $last = rows?.[rows.length - 1];

  return $last ? [...$last.cells] : [];
}

/** Body rows: every row outside `<thead>` and `<tfoot>`. */
function bodyRows($table: HTMLTableElement): HTMLTableRowElement[] {
  return [...$table.tBodies].flatMap(($body) => [...$body.rows]);
}

/**
 * Reads a chart from a table: each body row is one bar, its first cell the
 * category, its second cell the value, and any further cells its details.
 */
export function readTable($table: HTMLTableElement): RCBarChartData {
  const headers = headerCells($table);

  return {
    caption: text($table.caption),
    valueHeader: text(headers[1]),
    bars: bodyRows($table)
      .filter(($row) => $row.cells.length > 0)
      .map(($row) => {
        const cells = [...$row.cells];

        return {
          label: text(cells[0]),
          value: cellValue(cells[1]),
          valueText: text(cells[1]),
          partial: $row.hasAttribute('data-rc-partial'),
          details: cells
            .slice(2)
            .map(($cell, index) => ({ header: text(headers[index + 2]), text: text($cell) }))
            .filter((detail) => detail.text),
        };
      }),
  };
}
