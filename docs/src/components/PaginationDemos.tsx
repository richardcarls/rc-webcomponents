import { useState } from 'react';

import { paginationRange } from '@rcarls/rc-webcomponents/rc-pagination';
import { DemoFrame } from './DemoFrame';

const TOTAL = 12;

/** Client-side pagination: buttons rendered from paginationRange, page owned by React state. */
export function PaginationDemo() {
  const [page, setPage] = useState(6);

  return (
    <DemoFrame>
      <rc-pagination
        total={TOTAL}
        page={page}
        announce
        onrc-pagination-change={(event) => {
          if (event.detail.mode === 'pages') {
            setPage(event.detail.page);
          }
        }}
      >
        <nav>
          <ul>
            <li>
              <button type="button" data-rc-page="previous">
                Previous
              </button>
            </li>
            {paginationRange({ page, total: TOTAL }).map((item, index) =>
              item === 'ellipsis' ? (
                <li key={`gap-${index}`} aria-hidden="true">
                  …
                </li>
              ) : (
                <li key={item}>
                  <button type="button" data-rc-page={item}>
                    {item}
                  </button>
                </li>
              ),
            )}
            <li>
              <button type="button" data-rc-page="next">
                Next
              </button>
            </li>
          </ul>
        </nav>
      </rc-pagination>
      <p>
        Showing page <strong>{page}</strong> of {TOTAL}.
      </p>
    </DemoFrame>
  );
}

const EVENTS = Array.from({ length: 23 }, (_, index) => `Event ${23 - index}`);
const PAGE_SIZE = 5;

/** Cursor paging: only Newest, Newer, and Older steps, each omitted at an end. */
export function CursorPaginationDemo() {
  const [start, setStart] = useState(0);
  const rows = EVENTS.slice(start, start + PAGE_SIZE);
  const hasNewer = start > 0;
  const hasOlder = start + PAGE_SIZE < EVENTS.length;

  return (
    <DemoFrame>
      <ul>
        {rows.map((row) => (
          <li key={row}>{row}</li>
        ))}
      </ul>
      <rc-pagination
        mode="cursor"
        announce
        onrc-pagination-change={(event) => {
          const { step } = event.detail;

          setStart((current) =>
            step === 'first'
              ? 0
              : step === 'previous'
                ? Math.max(0, current - PAGE_SIZE)
                : step === 'next'
                  ? current + PAGE_SIZE
                  : current,
          );
        }}
      >
        <nav aria-label="Event pages">
          <ul>
            {hasNewer && (
              <li>
                <button type="button" data-rc-page="first">
                  Newest
                </button>
              </li>
            )}
            {hasNewer && (
              <li>
                <button type="button" data-rc-page="previous">
                  Newer
                </button>
              </li>
            )}
            {hasOlder && (
              <li>
                <button type="button" data-rc-page="next">
                  Older
                </button>
              </li>
            )}
          </ul>
        </nav>
      </rc-pagination>
    </DemoFrame>
  );
}
