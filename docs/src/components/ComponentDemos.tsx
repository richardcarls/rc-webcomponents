import type { CSSProperties } from 'react';
import type * as React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import hljs from 'highlight.js/lib/core';
import rust from 'highlight.js/lib/languages/rust';

import type { RCAppBar } from '@rcarls/rc-webcomponents/rc-app-bar';
import type {
  RCBottomSheet,
  RCBottomSheetSnapDetail,
} from '@rcarls/rc-webcomponents/rc-bottom-sheet';
import type { RCButton, RCButtonToggleDetail } from '@rcarls/rc-webcomponents/rc-button';
import type { RCDialog } from '@rcarls/rc-webcomponents/rc-dialog';
import type { RCDisclosure } from '@rcarls/rc-webcomponents/rc-disclosure';
import type { RCField } from '@rcarls/rc-webcomponents/rc-field';
import type { RCListbox } from '@rcarls/rc-webcomponents/rc-listbox';
import type { RCMenu, RCMenuActivateEvent } from '@rcarls/rc-webcomponents/rc-menu';
import { meterRegion } from '@rcarls/rc-webcomponents/rc-meter';
import type {
  RCNavigationRail,
  RCNavigationRailToggleDetail,
} from '@rcarls/rc-webcomponents/rc-navigation-rail';
import type { RCProgress } from '@rcarls/rc-webcomponents/rc-progress';
import type { RCRangeSlider } from '@rcarls/rc-webcomponents/rc-range-slider';
import type { RCSearchBar } from '@rcarls/rc-webcomponents/rc-search-bar';
import type { RCSegmentedButtonChangeDetail } from '@rcarls/rc-webcomponents/rc-segmented-button';
import type { RCSlider } from '@rcarls/rc-webcomponents/rc-slider';
import type {
  RCSnackbar,
  RCSnackbarActionDetail,
  RCSnackbarCloseDetail,
} from '@rcarls/rc-webcomponents/rc-snackbar';
import type { RCSwitchChangeDetail } from '@rcarls/rc-webcomponents/rc-switch';
import type { RCTextarea } from '@rcarls/rc-webcomponents/rc-textarea';
import type {
  RCTransferList,
  RCTransferListChangeEvent,
} from '@rcarls/rc-webcomponents/rc-transfer-list';
import type {
  RCVirtualCanvas,
  RCVirtualCanvasPointerInit,
  RCVirtualCanvasRenderInit,
} from '@rcarls/rc-webcomponents/rc-virtual-canvas';
import type {
  RCVirtualScroller,
  RCVirtualScrollerRangeDetail,
} from '@rcarls/rc-webcomponents/rc-virtual-scroller';
import type { RCTextareaPluginAPI } from '@rcarls/rc-textarea';
import { FoldingActionController } from '@rcarls/rc-textarea/folding';

hljs.registerLanguage('rust', rust);

import { createMarkdownPlugin } from '@rcarls/rc-textarea-plugin-markdown';
import { DemoFrame } from './DemoFrame';

type DetailEvent<T> = CustomEvent<T>;
type EventLogTarget = HTMLElement | null;

function useEventLog<T>(target: EventLogTarget, eventName: string, format: (detail: T) => string) {
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    const $element = target;

    if (!$element) {
      return;
    }

    const handleEvent = (event: Event) => {
      setLog((current) => [format((event as DetailEvent<T>).detail), ...current].slice(0, 8));
    };

    $element.addEventListener(eventName, handleEvent);

    return () => {
      $element.removeEventListener(eventName, handleEvent);
    };
  }, [eventName, format, target]);

  return log;
}

function EventLog({
  entries,
  placeholder = 'Events will appear here...',
}: {
  entries: string[];
  placeholder?: string;
}) {
  return (
    <div className="demo-event-log">
      {entries.length ? (
        entries.map((entry, i) => <p key={i}>{entry}</p>)
      ) : (
        <p className="demo-placeholder">{placeholder}</p>
      )}
    </div>
  );
}

export function BottomSheetDemo() {
  const [sheetEl, setSheetEl] = useState<RCBottomSheet | null>(null);
  const log = useEventLog<RCBottomSheetSnapDetail>(
    sheetEl,
    'rc-bottom-sheet-snap',
    ({ index, height, trigger }) =>
      `rc-bottom-sheet-snap -> ${index} (${Math.round(height)}px, ${trigger})`,
  );

  return (
    <DemoFrame>
      <rc-button>
        <button type="button" onClick={() => sheetEl?.showModal()}>
          Open filter sheet
        </button>
      </rc-button>
      <rc-bottom-sheet ref={setSheetEl} snap-points="240px 360px 480px" swipe-dismiss={false}>
        <dialog aria-label="Filter projects">
          <button
            type="button"
            data-rc-bottom-sheet-handle
            data-rc-dialog-resize-axis="y"
            data-rc-dialog-resize-origin="top"
            aria-label="Resize filter sheet"
          ></button>
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            <strong>Filter projects</strong>
            <label>
              <input type="checkbox" /> Open assignments
            </label>
            <label>
              <input type="checkbox" /> Due this week
            </label>
            <div>
              <rc-button>
                <button type="button" onClick={() => sheetEl?.snapTo(0)}>
                  Compact
                </button>
              </rc-button>{' '}
              <rc-button>
                <button type="button" onClick={() => sheetEl?.snapTo(2)}>
                  Expand
                </button>
              </rc-button>{' '}
              <rc-button>
                <button type="button" onClick={() => sheetEl?.close()}>
                  Done
                </button>
              </rc-button>
            </div>
          </div>
        </dialog>
      </rc-bottom-sheet>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function ButtonDemo() {
  const [buttonEl, setButtonEl] = useState<RCButton | null>(null);
  const [selected, setSelected] = useState(false);
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState(false);
  const [progressValue, setProgressValue] = useState(0);
  const setButtonRef = useCallback(
    (element: HTMLElement | null) => setButtonEl(element as RCButton | null),
    [],
  );

  useEffect(() => {
    if (!buttonEl) {
      return;
    }

    const handleToggle = (event: Event) => {
      setSelected((event as CustomEvent<RCButtonToggleDetail>).detail.selected);
    };

    buttonEl.addEventListener('rc-button-toggle', handleToggle);

    return () => buttonEl.removeEventListener('rc-button-toggle', handleToggle);
  }, [buttonEl]);

  useEffect(() => {
    if (!progress) {
      setProgressValue(0);

      return;
    }

    let value = 0;
    const timer = window.setInterval(() => {
      value = Math.min(100, value + 5);
      setProgressValue(value);

      if (value === 100) {
        window.clearInterval(timer);
      }
    }, 125);

    return () => window.clearInterval(timer);
  }, [progress]);

  return (
    <DemoFrame>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
        <rc-button
          ref={setButtonRef}
          toggle
          selected={selected}
          pending={pending}
          progress={progress}
          progress-value={progress ? progressValue : undefined}
        >
          <button type="button">
            <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
              favorite_border
            </span>
            <span
              data-rc-icon="selected"
              className="material-symbols-outlined material-symbols-filled"
              aria-hidden="true"
            >
              favorite
            </span>
            <span data-rc-label>Save recipe</span>
          </button>
        </rc-button>
        <rc-button icon-only>
          <button type="button" aria-label="Share recipe">
            <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
              share
            </span>
          </button>
        </rc-button>
      </div>
      <fieldset style={{ marginBlockStart: '1rem' }}>
        <legend>Button state</legend>
        <label>
          <input
            type="checkbox"
            checked={selected}
            onChange={(event) => setSelected(event.currentTarget.checked)}
          />{' '}
          Selected
        </label>{' '}
        <label>
          <input
            type="checkbox"
            checked={pending}
            onChange={(event) => {
              setPending(event.currentTarget.checked);

              if (event.currentTarget.checked) {
                setProgress(false);
              }
            }}
          />{' '}
          Pending
        </label>{' '}
        <label>
          <input
            type="checkbox"
            checked={progress}
            onChange={(event) => {
              setProgress(event.currentTarget.checked);

              if (event.currentTarget.checked) {
                setPending(false);
              }
            }}
          />{' '}
          Progress (0–100%)
        </label>
      </fieldset>
    </DemoFrame>
  );
}

const CARD_DEMO_CSS = `
.card-demo-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(12rem, 1fr));
  grid-template-rows: auto auto 1fr auto;
  gap: 1rem;
  overflow-x: auto;
  padding: 0.25rem;
}

.card-demo-grid rc-card {
  grid-row: 1 / -1;
  grid-template-rows: subgrid;
  --rc-card-grid-template-rows: subgrid;
  --rc-card-media-grid-row: 1;
  --rc-card-title-grid-row: 2;
  --rc-card-body-grid-row: 3;
  --rc-card-actions-grid-row: 4;
}

.card-demo-media {
  position: relative;
  display: grid;
  min-block-size: 8rem;
  place-items: center;
  background: color-mix(in srgb, Highlight 18%, Canvas);
}

.card-demo-media > .material-symbols-outlined {
  font-size: 3rem;
}

.card-demo-favorite {
  position: absolute;
  inset-block-start: 0.5rem;
  inset-inline-end: 0.5rem;
}

.card-demo-favorite[selected] .material-symbols-outlined {
  font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24;
}

.card-demo-grid .card-demo-minimal {
  --rc-card-title-grid-row: 1 / 3;
  --rc-card-body-grid-row: 3 / 5;
}

.card-demo-grid :is(h2, h3)[slot='title'] {
  margin: 0;
}

.card-demo-status {
  margin-block-end: 0;
}

.card-demo-horizontal {
  max-inline-size: 32rem;
  margin-block-start: 1rem;
}

.card-demo-horizontal [slot='media'] {
  block-size: 100%;
}
`;

const SCROLLER_DEMO_CSS = `
.scroller-demo {
  block-size: 20rem;
  border: 1px solid color-mix(in srgb, CanvasText 24%, transparent);
}

.scroller-demo > * {
  padding-block: 1rem;
}

.scroller-demo > .fullbleed {
  grid-column: fullbleed;
  padding-inline: 1rem;
  background: color-mix(in srgb, Highlight 12%, Canvas);
}

.scroller-demo article + article {
  border-block-start: 1px dotted color-mix(in srgb, CanvasText 35%, transparent);
}
`;

export function ScrollerDemo() {
  return (
    <DemoFrame defaultTheme="material">
      <style>{SCROLLER_DEMO_CSS}</style>
      <rc-scroller
        className="scroller-demo"
        layout="content"
        role="region"
        aria-label="Recipe collection"
      >
        <header className="fullbleed">
          <strong>Recipes</strong>
        </header>
        {['Apple pie', 'Mushroom risotto', 'Lentil soup', 'Lemon tart', 'Tomato galette'].map(
          (name) => (
            <article key={name}>
              <h3>{name}</h3>
              <p>Content stays centered while the header spans the full scrollport.</p>
            </article>
          ),
        )}
      </rc-scroller>
    </DemoFrame>
  );
}

const VIRTUAL_SCROLLER_DEMO_CSS = `
.virtual-scroller-demo-port {
  block-size: 16rem;
  overflow: auto;
  border: 1px solid color-mix(in srgb, CanvasText 20%, transparent);
  border-radius: 0.5rem;
}

.virtual-scroller-demo-list {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}

.virtual-scroller-demo-list li {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  block-size: 3rem;
  padding-inline: 1rem;
  border-block-end: 1px solid color-mix(in srgb, CanvasText 10%, transparent);
}

.virtual-scroller-demo-status {
  margin-block-start: 0.5rem;
  font-size: 0.85rem;
  color: color-mix(in srgb, CanvasText 65%, transparent);
}
`;

const VIRTUAL_SCROLLER_DEMO_COUNT = 2000;

export function VirtualScrollerDemo() {
  const [$host, setHost] = useState<RCVirtualScroller | null>(null);
  const [range, setRange] = useState({ start: 0, end: 0 });
  const [layout, setLayout] = useState('list');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!$host) {
      return;
    }

    const onRange = (event: Event) => {
      setRange((event as CustomEvent<RCVirtualScrollerRangeDetail>).detail);
    };

    $host.addEventListener('rc-virtual-scroller-range', onRange);

    if ($host.range) {
      setRange($host.range);
    }

    return () => $host.removeEventListener('rc-virtual-scroller-range', onRange);
  }, [$host]);

  useEffect(() => {
    $host?.measure();
  }, [$host, layout]);

  return (
    <DemoFrame defaultTheme="material">
      <style>{VIRTUAL_SCROLLER_DEMO_CSS}</style>
      <label>
        Layout{' '}
        <select value={layout} onChange={(event) => setLayout(event.target.value)}>
          <option value="list">List</option>
          <option value="grid">Auto-fill grid</option>
          <option value="span">Named spans (explicit capacity)</option>
        </select>
      </label>{' '}
      <label>
        <input
          type="checkbox"
          checked={expanded}
          onChange={(event) => setExpanded(event.target.checked)}
        />{' '}
        Taller scroll container
      </label>
      <div
        className="virtual-scroller-demo-port"
        style={{ blockSize: expanded ? '24rem' : '16rem' }}
      >
        <rc-virtual-scroller
          ref={setHost}
          count={VIRTUAL_SCROLLER_DEMO_COUNT}
          item-size={48}
          items-per-line={layout === 'span' ? 1 : undefined}
        >
          <ul
            className="virtual-scroller-demo-list"
            aria-label="Recipes"
            style={{
              gridTemplateColumns:
                layout === 'grid'
                  ? 'repeat(auto-fill, minmax(10rem, 1fr))'
                  : layout === 'span'
                    ? '[card-start] 1fr 1fr [card-end]'
                    : '1fr',
            }}
          >
            {Array.from({ length: range.end - range.start }, (_, offset) => {
              const index = range.start + offset;

              return (
                <li
                  key={index}
                  aria-setsize={VIRTUAL_SCROLLER_DEMO_COUNT}
                  aria-posinset={index + 1}
                  style={{ gridColumn: layout === 'span' ? 'card-start / card-end' : undefined }}
                >
                  Recipe #{index + 1}
                </li>
              );
            })}
          </ul>
        </rc-virtual-scroller>
      </div>
      <p className="virtual-scroller-demo-status" aria-live="polite">
        Rendering items {range.start + 1}–{range.end} of {VIRTUAL_SCROLLER_DEMO_COUNT}.
      </p>
    </DemoFrame>
  );
}

const LIST_DEMO_CSS = `
.list-demo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 1.5rem;
}

.list-demo-grid h3 {
  margin-block-start: 0;
}

.list-demo-leading {
  display: grid;
  place-items: center;
  inline-size: 2.5rem;
  block-size: 2.5rem;
  border-radius: 50%;
  background: color-mix(in srgb, Highlight 16%, Canvas);
}

.list-demo-copy {
  display: block;
  min-inline-size: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.list-demo-copy small {
  display: block;
}
`;

export function ListDemo() {
  return (
    <DemoFrame defaultTheme="material">
      <style>{LIST_DEMO_CSS}</style>
      <div className="list-demo-grid">
        <section>
          <h3>Standard</h3>
          <rc-list aria-label="Recent recipes">
            <rc-list-item>
              <span slot="leading" className="list-demo-leading" aria-hidden="true">
                A
              </span>
              <span className="list-demo-copy">
                Apple pie
                <small>Updated yesterday</small>
              </span>
              <span slot="trailing">42 min</span>
            </rc-list-item>
            <rc-list-item>
              <span slot="leading" className="list-demo-leading" aria-hidden="true">
                M
              </span>
              <span className="list-demo-copy">
                Mushroom risotto with roasted garlic
                <small>Updated Friday</small>
              </span>
              <span slot="trailing">35 min</span>
            </rc-list-item>
          </rc-list>
        </section>
        <section>
          <h3>Reorderable</h3>
          <rc-list reorderable aria-label="Course order">
            {['Starter', 'Main', 'Dessert'].map((course) => (
              <rc-list-item key={course}>
                {course}
                <button
                  slot="trailing"
                  type="button"
                  data-rc-reorder-handle=""
                  aria-label={`Reorder ${course}`}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    drag_indicator
                  </span>
                </button>
              </rc-list-item>
            ))}
          </rc-list>
        </section>
        <section>
          <h3>Segmented selection</h3>
          <rc-list variant="segmented" selection="single" aria-label="Delivery speed">
            <rc-list-item>
              <input slot="leading" type="radio" name="delivery" defaultChecked />
              Standard
              <span slot="trailing">Free</span>
            </rc-list-item>
            <rc-list-item>
              <input slot="leading" type="radio" name="delivery" />
              Express
              <span slot="trailing">$12</span>
            </rc-list-item>
          </rc-list>
        </section>
      </div>
    </DemoFrame>
  );
}

export function CardDemo() {
  const [message, setMessage] = useState('Activate the card surface or save an article.');
  const [favorite, setFavorite] = useState(false);

  return (
    <DemoFrame defaultTheme="substrate">
      <style>{CARD_DEMO_CSS}</style>
      <div className="card-demo-grid">
        <rc-card interactive action-target="demo-article-link">
          <div slot="media" className="card-demo-media" aria-hidden="true">
            <span className="material-symbols-outlined">article</span>
          </div>
          <h2 slot="title">
            <a
              id="demo-article-link"
              href="#resilient-interfaces"
              onClick={(event) => {
                event.preventDefault();
                setMessage('Opened Designing resilient interfaces.');
              }}
            >
              Designing resilient interfaces
            </a>
          </h2>
          <p>Practical patterns for preserving native behavior while adding richer interactions.</p>
          <rc-button slot="actions">
            <button
              type="button"
              onClick={() => setMessage('Saved Designing resilient interfaces.')}
            >
              Save
            </button>
          </rc-button>
        </rc-card>

        <rc-card>
          <div slot="media" className="card-demo-media">
            <span className="material-symbols-outlined" aria-hidden="true">
              motion_photos_on
            </span>
            <rc-button className="card-demo-favorite" icon-only selected={favorite}>
              <button
                type="button"
                aria-label={
                  favorite
                    ? 'Remove A field guide to accessible motion from favorites'
                    : 'Favorite A field guide to accessible motion'
                }
                aria-pressed={favorite}
                onClick={() => {
                  setFavorite((current) => !current);

                  setMessage(
                    `${favorite ? 'Removed' : 'Added'} A field guide to accessible motion ${
                      favorite ? 'from' : 'to'
                    } favorites.`,
                  );
                }}
              >
                <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
                  favorite_border
                </span>
                <span
                  data-rc-icon="selected"
                  className="material-symbols-outlined material-symbols-filled"
                  aria-hidden="true"
                >
                  favorite
                </span>
              </button>
            </rc-button>
          </div>
          <h3 slot="title">
            <a
              href="#accessible-motion"
              onClick={(event) => {
                event.preventDefault();
                setMessage('Opened A field guide to accessible motion.');
              }}
            >
              A field guide to accessible motion
            </a>
          </h3>
          <p>An article card whose link and favorite button remain independent targets.</p>
        </rc-card>

        <rc-card className="card-demo-minimal">
          <h3 slot="title">Reading list</h3>
          <p>A minimal card can omit media and actions while sharing the same parent grid.</p>
        </rc-card>
      </div>
      <rc-card className="card-demo-horizontal" orientation="horizontal">
        <div slot="media" className="card-demo-media" aria-hidden="true">
          <span className="material-symbols-outlined">restaurant</span>
        </div>
        <h3 slot="title">Horizontal card</h3>
        <p>Media spans a two-fifths leading column while content uses the remaining space.</p>
      </rc-card>
      <p className="card-demo-status" aria-live="polite">
        {message}
      </p>
    </DemoFrame>
  );
}

const CAROUSEL_DEMO_CSS = `
.carousel-demo {
  inline-size: 100%;
  max-inline-size: 24rem;
  block-size: 12rem;
  margin-inline: auto;
}

.carousel-demo-slide {
  display: grid;
  place-items: center;
  block-size: 100%;
  border-radius: var(--rc-carousel-item-border-radius, 12px);
  color: white;
  font: 600 1.125rem/1 sans-serif;
}
`;

const CAROUSEL_DEMO_SLIDES = [
  { name: 'Apple pie', color: '#6750a4' },
  { name: 'Mushroom risotto', color: '#7d5260' },
  { name: 'Lentil soup', color: '#386a20' },
  { name: 'Lemon tart', color: '#b3261e' },
];

export function CarouselDemo() {
  const [status, setStatus] = useState('Showing Apple pie.');

  return (
    <DemoFrame defaultTheme="material">
      <style>{CAROUSEL_DEMO_CSS}</style>
      <rc-carousel
        className="carousel-demo"
        navigation
        pagination
        loop
        aria-label="Recipe photos"
        onrc-carousel-change={(event: CustomEvent<{ index: number; trigger: string }>) => {
          const slide = CAROUSEL_DEMO_SLIDES[event.detail.index];

          if (slide) {
            setStatus(`Showing ${slide.name}.`);
          }
        }}
      >
        {CAROUSEL_DEMO_SLIDES.map((slide) => (
          <rc-carousel-item key={slide.name}>
            <div className="carousel-demo-slide" style={{ background: slide.color }}>
              {slide.name}
            </div>
          </rc-carousel-item>
        ))}
      </rc-carousel>
      <p className="carousel-demo-status" aria-live="polite">
        {status}
      </p>
    </DemoFrame>
  );
}

const PAGE_TURNER_DEMO_CSS = `
.page-turner-demo {
  inline-size: 100%;
  max-inline-size: 24rem;
  block-size: 14rem;
  margin-inline: auto;
}

.page-turner-demo-page {
  display: grid;
  align-content: center;
  gap: 0.75rem;
  block-size: 100%;
  box-sizing: border-box;
  padding: 1.5rem 3.5rem;
  font: 1rem/1.4 sans-serif;
}

.page-turner-demo-page h3 {
  margin: 0;
  font-size: 1.25rem;
}

.page-turner-demo-page p {
  margin: 0;
}
`;

const PAGE_TURNER_DEMO_STEPS = [
  'Heat the oven to 350°F and butter a loaf pan.',
  'Mash the bananas, then stir in the melted butter.',
  'Fold in the flour, sugar, and baking soda until just combined.',
  'Bake for 55 minutes, until a skewer comes out clean.',
];

export function PageTurnerDemo() {
  const [status, setStatus] = useState('Step 1 of 4.');

  return (
    <DemoFrame defaultTheme="material">
      <style>{PAGE_TURNER_DEMO_CSS}</style>
      <rc-page-turner
        className="page-turner-demo"
        navigation
        aria-label="Banana bread steps"
        onrc-page-turner-change={(event: CustomEvent<{ index: number; trigger: string }>) => {
          setStatus(`Step ${event.detail.index + 1} of ${PAGE_TURNER_DEMO_STEPS.length}.`);
        }}
      >
        {PAGE_TURNER_DEMO_STEPS.map((step, index) => (
          <rc-page-turner-page key={step}>
            <div className="page-turner-demo-page">
              <h3>Step {index + 1}</h3>
              <p>{step}</p>
              <label>
                <input type="checkbox" /> Done
              </label>
            </div>
          </rc-page-turner-page>
        ))}
      </rc-page-turner>
      <p aria-hidden="true">{status}</p>
    </DemoFrame>
  );
}

export function ChipDemo() {
  const [toolbarEl, setToolbarEl] = useState<HTMLElement | null>(null);
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    if (!toolbarEl) {
      return;
    }

    const handleChange = (event: Event) => {
      const chip = event.target as HTMLElement;
      const { selected } = (event as CustomEvent<{ selected: boolean }>).detail;

      setLog((current) =>
        [
          `${chip.textContent?.trim()} -> ${selected ? 'selected' : 'not selected'}`,
          ...current,
        ].slice(0, 8),
      );
    };

    const handleRemove = (event: Event) => {
      const chip = (event as CustomEvent<{ chip: HTMLElement }>).detail.chip;

      setLog((current) => [`Removed ${chip.textContent?.trim()}`, ...current].slice(0, 8));
    };

    toolbarEl.addEventListener('rc-chip-change', handleChange);
    toolbarEl.addEventListener('rc-chip-remove', handleRemove);

    return () => {
      toolbarEl.removeEventListener('rc-chip-change', handleChange);
      toolbarEl.removeEventListener('rc-chip-remove', handleRemove);
    };
  }, [toolbarEl]);

  return (
    <DemoFrame>
      <rc-toolbar
        ref={setToolbarEl}
        label="Recipe filters"
        style={{ '--rc-toolbar-gap-inline': '0.5rem' } as CSSProperties}
      >
        <rc-chip variant="filter">
          <button type="button">Quick</button>
        </rc-chip>
        <rc-chip variant="filter">
          <button type="button">Vegetarian</button>
        </rc-chip>
        <rc-chip variant="input" removable>
          <button type="button" aria-label="Remove basil">
            Basil
          </button>
          <span slot="remove-icon" className="material-symbols-outlined" aria-hidden="true">
            close
          </span>
        </rc-chip>
      </rc-toolbar>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function ChipGroupDemo() {
  const categories = [
    'Breakfast',
    'Dinner',
    'Quick',
    'Vegetarian',
    'Baking',
    'Dessert',
    'Soup',
    'Pasta',
    'Salad',
  ];

  return (
    <DemoFrame>
      <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
        <legend>Categories</legend>
        <rc-chip-group
          kind="filter"
          selection="multiple"
          style={{ inlineSize: 'min(100%, 20rem)' }}
        >
          {categories.map((category) => (
            <rc-chip key={category}>
              <label>
                <input type="checkbox" name="category" value={category.toLowerCase()} />
                {category}
              </label>
            </rc-chip>
          ))}
        </rc-chip-group>
      </fieldset>
    </DemoFrame>
  );
}

export function FabMenuDemo() {
  const [menuEl, setMenuEl] = useState<HTMLElement | null>(null);
  const log = useEventLog<RCMenuActivateEvent>(
    menuEl,
    'rc-menu-activate',
    ({ value }) => `rc-menu-activate -> ${value}`,
  );

  return (
    <DemoFrame>
      <div
        style={{
          position: 'relative',
          minBlockSize: '16rem',
          border: '1px solid ButtonBorder',
          overflow: 'clip',
        }}
      >
        <rc-fab-menu
          ref={setMenuEl}
          style={{ '--rc-fab-menu-position-css': 'absolute' } as CSSProperties}
        >
          <button slot="trigger" type="button" aria-label="Create">
            <span className="material-symbols-outlined" aria-hidden="true">
              add
            </span>
          </button>
          <rc-menu label="Create">
            <button data-value="recipe">Recipe</button>
            <button data-value="collection">Collection</button>
            <button data-value="meal-plan">Meal plan</button>
          </rc-menu>
        </rc-fab-menu>
      </div>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

const navigationDestinations = [
  { href: '#library', label: 'Library', icon: 'local_library' },
  { href: '#saved', label: 'Saved', icon: 'bookmark' },
  { href: '#settings', label: 'Settings', icon: 'settings' },
];

export function NavigationBarDemo() {
  const [active, setActive] = useState('#library');

  return (
    <DemoFrame>
      <nav aria-label="Demo navigation">
        <rc-navigation-bar>
          {navigationDestinations.map(({ href, label, icon }) => (
            <a
              key={href}
              href={href}
              aria-current={active === href ? 'page' : undefined}
              onClick={(event) => {
                event.preventDefault();
                setActive(href);
              }}
            >
              <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
                {icon}
              </span>
              <span>{label}</span>
            </a>
          ))}
        </rc-navigation-bar>
      </nav>
      <p>
        Current destination: {navigationDestinations.find(({ href }) => href === active)?.label}
      </p>
    </DemoFrame>
  );
}

export function NavigationRailDemo() {
  const [railEl, setRailEl] = useState<RCNavigationRail | null>(null);
  const [active, setActive] = useState('#library');
  const [expanded, setExpanded] = useState(false);
  const log = useEventLog<RCNavigationRailToggleDetail>(
    railEl,
    'rc-navigation-rail-toggle',
    ({ expanded: next }) => `rc-navigation-rail-toggle -> ${next}`,
  );

  useEffect(() => {
    if (!railEl) {
      return;
    }

    const handleToggle = (event: Event) => {
      setExpanded((event as CustomEvent<RCNavigationRailToggleDetail>).detail.expanded);
    };

    railEl.addEventListener('rc-navigation-rail-toggle', handleToggle);

    return () => railEl.removeEventListener('rc-navigation-rail-toggle', handleToggle);
  }, [railEl]);

  return (
    <DemoFrame>
      <nav aria-label="Demo navigation">
        <rc-navigation-rail ref={setRailEl} expanded={expanded} style={{ minBlockSize: '22rem' }}>
          <rc-button slot="toggle" icon-only>
            <button type="button" aria-label="Toggle navigation">
              <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
                menu
              </span>
              <span
                data-rc-icon="selected"
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                menu_open
              </span>
            </button>
          </rc-button>
          {navigationDestinations.map(({ href, label, icon }) => (
            <a
              key={href}
              href={href}
              aria-current={active === href ? 'page' : undefined}
              onClick={(event) => {
                event.preventDefault();
                setActive(href);
              }}
            >
              <span data-rc-navigation-indicator>
                <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
                  {icon}
                </span>
                <span>{label}</span>
              </span>
            </a>
          ))}
        </rc-navigation-rail>
      </nav>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function AdaptiveNavigationDemo() {
  const [active, setActive] = useState('#library');
  const [showRail, setShowRail] = useState(false);

  const switchLayout = () => {
    const update = () => setShowRail((current) => !current);
    const documentWithTransitions = document as Document & {
      startViewTransition?: (callback: () => void) => void;
    };

    if (documentWithTransitions.startViewTransition) {
      documentWithTransitions.startViewTransition(update);
    } else {
      update();
    }
  };

  const renderLinks = (forRail: boolean) =>
    navigationDestinations.map(({ href, label, icon }) => {
      const iconElement = (
        <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
          {icon}
        </span>
      );

      return (
        <a
          key={href}
          href={href}
          aria-current={active === href ? 'page' : undefined}
          onClick={(event) => {
            event.preventDefault();
            setActive(href);
          }}
        >
          {forRail ? (
            <span data-rc-navigation-indicator>
              {iconElement}
              <span>{label}</span>
            </span>
          ) : (
            <>
              {iconElement}
              <span>{label}</span>
            </>
          )}
        </a>
      );
    });

  return (
    <DemoFrame>
      <div
        style={
          {
            display: 'grid',
            gridTemplateColumns: showRail ? 'auto 1fr' : '1fr',
            minBlockSize: '22rem',
            border: '1px solid color-mix(in srgb, currentColor 20%, transparent)',
            borderRadius: '1rem',
            overflow: 'hidden',
          } as CSSProperties
        }
      >
        {showRail ? (
          <nav aria-label="Adaptive demo navigation">
            <rc-navigation-rail style={{ viewTransitionName: 'adaptive-navigation' }}>
              <rc-fab
                slot="header"
                position="block-start-inline-start"
                style={{ '--rc-fab-position': 'static' } as CSSProperties}
              >
                <button type="button" aria-label="New note">
                  <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
                    add
                  </span>
                </button>
              </rc-fab>
              {renderLinks(true)}
            </rc-navigation-rail>
          </nav>
        ) : null}
        <main
          style={{
            position: 'relative',
            display: 'grid',
            alignContent: 'start',
            gap: '1rem',
            minInlineSize: 0,
            padding: '1.5rem',
          }}
        >
          <rc-button>
            <button type="button" onClick={switchLayout}>
              Switch to {showRail ? 'navigation bar' : 'navigation rail'}
            </button>
          </rc-button>
          <h3 style={{ margin: 0 }}>
            {navigationDestinations.find(({ href }) => href === active)?.label}
          </h3>
          <p style={{ margin: 0 }}>
            The app owns the responsive switch while both navigation surfaces reuse the same
            destinations and active state.
          </p>
          {!showRail ? (
            <rc-fab
              position="block-end-inline-end"
              style={
                {
                  '--rc-fab-position': 'absolute',
                  viewTransitionName: 'adaptive-fab',
                } as CSSProperties
              }
            >
              <button type="button" aria-label="New note">
                <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
                  add
                </span>
              </button>
            </rc-fab>
          ) : null}
        </main>
        {!showRail ? (
          <nav aria-label="Adaptive demo navigation" style={{ gridColumn: '1 / -1' }}>
            <rc-navigation-bar style={{ viewTransitionName: 'adaptive-navigation' }}>
              {renderLinks(false)}
            </rc-navigation-bar>
          </nav>
        ) : null}
      </div>
    </DemoFrame>
  );
}

export function SegmentedButtonDemo() {
  const [groupEl, setGroupEl] = useState<HTMLElement | null>(null);
  const [value, setValue] = useState('medium');
  const log = useEventLog<RCSegmentedButtonChangeDetail>(
    groupEl,
    'rc-segmented-button-change',
    ({ value: next }) => `rc-segmented-button-change -> ${next}`,
  );

  useEffect(() => {
    if (!groupEl) {
      return;
    }

    const handleChange = (event: Event) => {
      setValue((event as CustomEvent<RCSegmentedButtonChangeDetail>).detail.value);
    };

    groupEl.addEventListener('rc-segmented-button-change', handleChange);

    return () => groupEl.removeEventListener('rc-segmented-button-change', handleChange);
  }, [groupEl]);

  return (
    <DemoFrame>
      <rc-segmented-button ref={setGroupEl}>
        <fieldset>
          <legend>Text size</legend>
          <label>
            <input type="radio" name="demo-text-size" value="small" /> Small
          </label>
          <label>
            <input type="radio" name="demo-text-size" value="medium" defaultChecked /> Medium
          </label>
          <label>
            <input type="radio" name="demo-text-size" value="large" /> Large
          </label>
        </fieldset>
      </rc-segmented-button>
      <p>Selected size: {value}</p>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function SnackbarDemo() {
  const [snackbarEl, setSnackbarEl] = useState<RCSnackbar | null>(null);
  const actionLog = useEventLog<RCSnackbarActionDetail>(
    snackbarEl,
    'rc-snackbar-action',
    ({ message }) => `rc-snackbar-action -> ${message}`,
  );
  const closeLog = useEventLog<RCSnackbarCloseDetail>(
    snackbarEl,
    'rc-snackbar-close',
    ({ reason, message }) => `rc-snackbar-close -> ${reason}: ${message}`,
  );

  return (
    <DemoFrame>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <rc-button>
          <button
            type="button"
            onClick={() => snackbarEl?.show({ message: 'Draft saved', duration: 2500 })}
          >
            Show message
          </button>
        </rc-button>
        <rc-button>
          <button
            type="button"
            onClick={() =>
              snackbarEl?.show({
                message: 'Document archived',
                actionLabel: 'Undo',
                duration: 5000,
              })
            }
          >
            Show action
          </button>
        </rc-button>
        <rc-button>
          <button
            type="button"
            onClick={() => {
              if (!snackbarEl) {
                return;
              }

              snackbarEl.queuePolicy = 'queue';
              snackbarEl.show({ message: 'First queued message', duration: 1200 });
              snackbarEl.show({ message: 'Second queued message', duration: 1200 });
            }}
          >
            Queue two
          </button>
        </rc-button>
        <rc-button>
          <button
            type="button"
            onClick={() => {
              if (!snackbarEl) {
                return;
              }

              snackbarEl.queuePolicy = 'replace';
              snackbarEl.show({ message: 'Original message', duration: 3000 });
              snackbarEl.show({ message: 'Replacement message', duration: 3000 });
            }}
          >
            Replace
          </button>
        </rc-button>
      </div>
      <rc-snackbar ref={setSnackbarEl}></rc-snackbar>
      <EventLog entries={[...actionLog, ...closeLog]} />
    </DemoFrame>
  );
}

export function SwitchDemo() {
  const [switchEl, setSwitchEl] = useState<HTMLElement | null>(null);
  const [checked, setChecked] = useState(false);
  const log = useEventLog<RCSwitchChangeDetail>(
    switchEl,
    'rc-switch-change',
    ({ checked: next }) => `rc-switch-change -> ${next}`,
  );

  useEffect(() => {
    if (!switchEl) {
      return;
    }

    const handleChange = (event: Event) => {
      setChecked((event as CustomEvent<RCSwitchChangeDetail>).detail.checked);
    };

    switchEl.addEventListener('rc-switch-change', handleChange);

    return () => switchEl.removeEventListener('rc-switch-change', handleChange);
  }, [switchEl]);

  return (
    <DemoFrame>
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <label htmlFor="demo-dark-mode">Dark mode</label>
        <rc-switch ref={setSwitchEl}>
          <input id="demo-dark-mode" name="darkMode" type="checkbox" />
        </rc-switch>
      </div>
      <p>Dark mode is {checked ? 'on' : 'off'}.</p>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function AppBarDemo() {
  const [barEl, setBarEl] = useState<RCAppBar | null>(null);
  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!barEl) {
      return;
    }

    barEl.scrollTarget = scrollEl;
    barEl.scrolled = undefined;

    return () => {
      barEl.scrollTarget = null;
    };
  }, [barEl, scrollEl]);

  return (
    <DemoFrame>
      <div
        ref={setScrollEl}
        style={{
          blockSize: '22rem',
          border: '1px solid ButtonBorder',
          overflowY: 'auto',
        }}
      >
        <rc-app-bar
          ref={setBarEl}
          variant="expanded"
          scroll-behavior="collapse"
          scroll-threshold="1"
          style={{ position: 'sticky', insetBlockStart: 0, zIndex: 1 }}
        >
          <button slot="leading" type="button" aria-label="Back">
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div>
            <strong>Reading list</strong>
            <small style={{ display: 'block' }}>Interface design</small>
          </div>
          <button slot="trailing" type="button" aria-label="Edit">
            <span className="material-symbols-outlined" aria-hidden="true">
              edit
            </span>
          </button>
        </rc-app-bar>
        <div style={{ padding: '1rem', display: 'grid', gap: '0.75rem' }}>
          <p style={{ margin: 0 }}>
            Scroll this panel to watch the expanded app bar collapse into its compact row.
          </p>
          {[
            'Group related articles and notes before starting a focused reading session.',
            'Review saved highlights, annotations, and follow-up ideas in one place.',
            'Let the expanded title collapse while primary actions remain available.',
            'Use the scrolled divider as a quiet boundary between controls and content.',
            'Return to the top to let the expanded title settle back into view.',
            'The app bar observes this container directly, so the page itself stays still.',
          ].map((text) => (
            <section
              key={text}
              style={{
                minBlockSize: '5rem',
                padding: '0.75rem',
                border: '1px solid color-mix(in srgb, CanvasText 16%, transparent)',
                borderRadius: '0.5rem',
              }}
            >
              {text}
            </section>
          ))}
        </div>
      </div>
      <p>
        <button type="button" onClick={() => scrollEl?.scrollTo({ top: 120, behavior: 'smooth' })}>
          Compact endpoint
        </button>{' '}
        <button type="button" onClick={() => scrollEl?.scrollTo({ top: 0, behavior: 'smooth' })}>
          Expanded endpoint
        </button>
      </p>
    </DemoFrame>
  );
}

export function AppBarSearchDemo() {
  return (
    <DemoFrame>
      <rc-app-bar style={{ '--rc-app-bar-center-max-inline-size': '28rem' } as CSSProperties}>
        <button slot="leading" type="button" aria-label="Open navigation">
          <span className="material-symbols-outlined" aria-hidden="true">
            menu
          </span>
        </button>
        <rc-search-bar slot="center" style={{ inlineSize: '100%' }}>
          <input type="search" aria-label="Search library" placeholder="Search library" />
        </rc-search-bar>
        <button slot="trailing" type="button" aria-label="Filter results">
          <span className="material-symbols-outlined" aria-hidden="true">
            tune
          </span>
        </button>
      </rc-app-bar>
    </DemoFrame>
  );
}

export function ComboboxDemo() {
  const [comboEl, setComboEl] = useState<HTMLElement | null>(null);
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    if (!comboEl) {
      return;
    }

    const handleChange = (event: Event) => {
      const { value } = (event as CustomEvent<{ value: string | string[] }>).detail;
      const display = Array.isArray(value) ? value.join(', ') : value;

      setLog((current) => [`rc-select-change -> ${display}`, ...current].slice(0, 8));
    };

    comboEl.addEventListener('rc-select-change', handleChange);

    return () => comboEl.removeEventListener('rc-select-change', handleChange);
  }, [comboEl]);

  return (
    <DemoFrame>
      <div className="demo-row">
        <label className="demo-col">
          <span>Ingredient</span>
          <rc-combobox
            ref={(el) => setComboEl(el as HTMLElement | null)}
            placeholder="Choose an ingredient"
          >
            <select name="ingredient">
              <option value="carrot">Carrot</option>
              <option value="ginger">Ginger</option>
              <option value="garlic">Garlic</option>
              <option value="onion">Onion</option>
            </select>
          </rc-combobox>
        </label>
        <label className="demo-col">
          <span>Multiple</span>
          <rc-combobox placeholder="Add tags" allow-create>
            <select name="tags" multiple>
              <option value="vegetarian">Vegetarian</option>
              <option value="quick">Quick</option>
              <option value="dinner">Dinner</option>
            </select>
          </rc-combobox>
        </label>
      </div>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function DialogDemo() {
  const [dialogEl, setDialogEl] = useState<RCDialog | null>(null);
  const [confirmEl, setConfirmEl] = useState<RCDialog | null>(null);
  const log = useEventLog<{ returnValue: string }>(
    dialogEl,
    'rc-dialog-close',
    ({ returnValue }) => `rc-dialog-close -> ${returnValue || '(empty)'}`,
  );
  const confirmLog = useEventLog<{ returnValue: string }>(
    confirmEl,
    'rc-dialog-close',
    ({ returnValue }) => `rc-dialog-close (confirm) -> ${returnValue || '(empty)'}`,
  );

  return (
    <DemoFrame defaultTheme="substrate">
      <p style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: 0 }}>
        <rc-button>
          <button type="button" onClick={() => dialogEl?.showModal()}>
            Open draggable dialog
          </button>
        </rc-button>
        <rc-button>
          <button type="button" onClick={() => confirmEl?.showModal()}>
            Open confirm dialog
          </button>
        </rc-button>
      </p>
      <rc-dialog
        ref={(el) => setDialogEl(el as RCDialog | null)}
        movable
        move-handle="[data-titlebar]"
        resize="both"
      >
        <dialog aria-labelledby="dialog-demo-title">
          <div data-titlebar style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <strong id="dialog-demo-title" style={{ flex: 1 }}>
              Native dialog
            </strong>
            <rc-button icon-only>
              <button type="button" aria-label="Close" onClick={() => dialogEl?.close('dismiss')}>
                <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
                  close
                </span>
              </button>
            </rc-button>
          </div>
          <p>Drag the titlebar, resize the edges, or press Escape.</p>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <rc-button>
              <button type="button" onClick={() => dialogEl?.close('ok')}>
                OK
              </button>
            </rc-button>
          </div>
        </dialog>
      </rc-dialog>
      <rc-dialog ref={(el) => setConfirmEl(el as RCDialog | null)}>
        <dialog aria-label="Confirm delete" style={{ maxInlineSize: '24rem' }}>
          <p style={{ marginBlockStart: 0 }}>
            This will permanently delete the document. Continue?
          </p>
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <rc-button>
              <button type="button" onClick={() => confirmEl?.close('cancel')}>
                Cancel
              </button>
            </rc-button>
            <rc-button>
              <button type="button" onClick={() => confirmEl?.close('delete')}>
                Delete
              </button>
            </rc-button>
          </div>
        </dialog>
      </rc-dialog>
      <EventLog entries={[...log, ...confirmLog]} />
    </DemoFrame>
  );
}

export function DisclosureDemo() {
  const disclosureRef = useRef<RCDisclosure>(null);

  return (
    <DemoFrame>
      <rc-disclosure ref={disclosureRef}>
        <details>
          <summary>Shipping details</summary>
          <p>Content remains in the native details element.</p>
        </details>
      </rc-disclosure>
      <p>
        <button
          type="button"
          onClick={() => {
            if (disclosureRef.current) {
              disclosureRef.current.open = true;
            }
          }}
        >
          Open
        </button>{' '}
        <button
          type="button"
          onClick={() => {
            if (disclosureRef.current) {
              disclosureRef.current.open = false;
            }
          }}
        >
          Close
        </button>
      </p>
    </DemoFrame>
  );
}

export function FabDemo() {
  const scrollerRef = useRef<HTMLDivElement>(null);

  return (
    <DemoFrame>
      <div
        ref={scrollerRef}
        style={{
          position: 'relative',
          blockSize: '18rem',
          overflowY: 'auto',
          overflowX: 'hidden',
        }}
      >
        {/* Tall inner content to enable scrolling */}
        <div
          style={{
            blockSize: '54rem',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          <p style={{ margin: 0, fontSize: '0.875rem', opacity: 0.7 }}>
            ↓ Scroll down to reveal the back-to-top button
          </p>
        </div>

        {/*
         * Zero-height sticky trap. Sticks at bottom:0 of the scroll viewport so
         * absolutely-positioned FABs inside it stay visually pinned to the
         * container's bottom corner while remaining inside the scroll container
         * (which is required for scroll(nearest block) and _findScrollTarget()).
         */}
        <div style={{ position: 'sticky', bottom: 0, blockSize: 0 }}>
          {/* Back-to-top FAB — hidden until 100 px into the demo scroll */}
          <rc-fab
            scroll-reveal
            style={
              {
                '--rc-fab-position': 'absolute',
                '--rc-fab-scroll-threshold': '100px',
                '--rc-fab-scroll-timeline': 'scroll(nearest block)',
              } as CSSProperties
            }
          >
            <button
              type="button"
              aria-label="Back to top"
              onClick={() => scrollerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                vertical_align_top
              </span>
            </button>
          </rc-fab>

          {/* Extended FAB — always visible */}
          <rc-fab
            position="block-end-inline-start"
            style={{ '--rc-fab-position': 'absolute' } as CSSProperties}
          >
            <button type="button">
              <span className="material-symbols-outlined" aria-hidden="true">
                add
              </span>
              Create
            </button>
          </rc-fab>
        </div>
      </div>
    </DemoFrame>
  );
}

export function ListboxDemo() {
  const [listboxEl, setListboxEl] = useState<RCListbox | null>(null);
  const seedListbox = useCallback((listbox: RCListbox | null) => {
    setListboxEl(listbox);

    if (!listbox) {
      return;
    }

    const applyOptions = async () => {
      if (typeof customElements !== 'undefined') {
        await customElements.whenDefined('rc-listbox');
      }

      if (!listbox.isConnected) {
        return;
      }

      listbox.options = [
        { value: 'apples', label: 'Apples' },
        { value: 'berries', label: 'Berries' },
        { value: 'citrus', label: 'Citrus' },
        { value: 'dates', label: 'Dates', disabled: true },
        { value: 'elderflower', label: 'Elderflower' },
        { value: 'figs', label: 'Figs' },
        { value: 'grapes', label: 'Grapes' },
      ];

      listbox.setSelectedValues(['berries']);
    };

    void applyOptions();
  }, []);
  const log = useEventLog<{
    optionValue: string;
    selected: boolean;
    selectedValues: string[];
  }>(
    listboxEl,
    'rc-listbox-change',
    ({ optionValue, selected, selectedValues }) =>
      `${selected ? 'Selected' : 'Deselected'} ${optionValue}; current: ${selectedValues.join(', ') || '(none)'}`,
  );

  return (
    <DemoFrame>
      <rc-listbox
        ref={seedListbox}
        multiple
        checkmark
        tabIndex={0}
        aria-label="Fruit choices"
        style={{ maxHeight: '12rem', border: '1px solid ButtonBorder' }}
      ></rc-listbox>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

const MARKDOWN_EDITOR_DEMO_CONTENT = `\
# Getting Started

A **rich** and *source* Markdown editor backed by a native \`<textarea>\`. Toggle modes with the toolbar's source button or \`Ctrl+Shift+S\`.

## Inline Formatting

Use **bold**, *italic*, ~~strikethrough~~, and \`inline code\`. Links like [Markdown Guide](https://markdownguide.org) are clickable in rich mode. Underline uses <u>HTML passthrough</u>.

## Lists

- Unordered item
- Another item

1. First step
2. Second step

## Code Block

\`\`\`typescript
function greet(name: string): string {
  return \`Hello, \${name}!\`;
}
\`\`\`

> Switch to source mode to see the markdown highlighted in color.
`;

export function MarkdownEditorDemo() {
  const [editorEl, setEditorEl] = useState<HTMLElement | null>(null);
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    if (!editorEl) {
      return;
    }

    const handleChange = (e: Event) => {
      const { value = '' } = (e as CustomEvent<{ value?: string }>).detail;
      const preview = value.slice(0, 40).replace(/\n/g, '↵');

      setLog((prev) => [`rc-change -> ${preview}`, ...prev].slice(0, 8));
    };

    const handleModeChange = (e: Event) => {
      const { mode } = (e as CustomEvent<{ mode: string }>).detail;

      setLog((prev) => [`rc-mode-change -> ${mode}`, ...prev].slice(0, 8));
    };

    editorEl.addEventListener('rc-change', handleChange);
    editorEl.addEventListener('rc-mode-change', handleModeChange);

    return () => {
      editorEl.removeEventListener('rc-change', handleChange);
      editorEl.removeEventListener('rc-mode-change', handleModeChange);
    };
  }, [editorEl]);

  return (
    <DemoFrame>
      <rc-markdown-editor ref={(el) => setEditorEl(el as HTMLElement | null)}>
        <textarea defaultValue={MARKDOWN_EDITOR_DEMO_CONTENT} />
      </rc-markdown-editor>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function MenuDemo() {
  const [menuEl, setMenuEl] = useState<HTMLElement | null>(null);
  const setMenuRef = useCallback((element: RCMenu | null) => {
    setMenuEl(element as HTMLElement | null);
  }, []);
  const log = useEventLog<{ value?: string }>(
    menuEl,
    'rc-menu-activate',
    ({ value }) => `rc-menu-activate -> ${value ?? '(no value)'}`,
  );

  return (
    <DemoFrame>
      <rc-menu ref={setMenuRef} label="Example menu">
        <button type="button" value="new">
          New recipe
        </button>
        <button type="button" value="duplicate">
          Duplicate
        </button>
        <button type="button" value="delete" disabled>
          Delete
        </button>
      </rc-menu>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function MenuButtonDemo() {
  const [menuButtonEl, setMenuButtonEl] = useState<HTMLElement | null>(null);
  const setMenuButtonRef = useCallback((element: HTMLElement | null) => {
    setMenuButtonEl(element);
  }, []);
  const toggleLog = useEventLog<{ open: boolean }>(
    menuButtonEl,
    'rc-menu-button-toggle',
    ({ open }) => `rc-menu-button-toggle -> ${open ? 'open' : 'closed'}`,
  );
  const activateLog = useEventLog<{ value?: string; checked?: string }>(
    menuButtonEl,
    'rc-menu-activate',
    ({ checked, value }) =>
      `rc-menu-activate -> ${value ?? '(no value)'}${checked ? ` (${checked})` : ''}`,
  );

  return (
    <DemoFrame>
      <rc-menu-button ref={setMenuButtonRef}>
        <button slot="trigger" type="button">
          Actions
        </button>
        <rc-menu label="Actions">
          <button type="button" value="edit">
            <span>Edit</span>
            <kbd>Ctrl+E</kbd>
          </button>
          <button type="button" value="share">
            Share
          </button>
          <hr />
          <button type="button" role="menuitemcheckbox" aria-checked="true" value="show-details">
            Show details
          </button>
          <button type="button" value="more" aria-haspopup="menu">
            More actions
          </button>
          <button type="button" disabled>
            Archive
          </button>
        </rc-menu>
      </rc-menu-button>
      <EventLog entries={[...activateLog, ...toggleLog]} />
    </DemoFrame>
  );
}

export function TooltipDemo() {
  return (
    <DemoFrame>
      <rc-tooltip placement="block-end">
        <button slot="trigger" type="button">
          Hover or focus me
        </button>
        <span slot="content">This text describes the trigger.</span>
      </rc-tooltip>
    </DemoFrame>
  );
}

export function PopoverDemo() {
  return (
    <DemoFrame>
      <rc-popover className="rc-popover--rich" open-on-hover open-on-focus>
        <button
          slot="trigger"
          type="button"
          popoverTarget="rc-popover-demo-content"
          aria-haspopup="dialog"
        >
          About presets
        </button>
        <section
          slot="content"
          id="rc-popover-demo-content"
          popover="auto"
          role="dialog"
          aria-labelledby="rc-popover-demo-title"
        >
          <h2 id="rc-popover-demo-title">Export presets</h2>
          <p>Save your export settings for next time.</p>
          <footer>
            <a href="/guide/styling">Learn more</a>
          </footer>
        </section>
      </rc-popover>
    </DemoFrame>
  );
}

export function MenubarDemo() {
  const [menubarEl, setMenubarEl] = useState<HTMLElement | null>(null);
  const setMenubarRef = useCallback((element: HTMLElement | null) => {
    setMenubarEl(element);
  }, []);
  const log = useEventLog<{ value?: string; checked?: string }>(
    menubarEl,
    'rc-menu-activate',
    ({ checked, value }) =>
      `rc-menu-activate -> ${value ?? '(no value)'}${checked ? ` (${checked})` : ''}`,
  );

  return (
    <DemoFrame>
      <rc-menubar ref={setMenubarRef} label="Recipe menu">
        <rc-menu-button>
          <button slot="trigger" type="button">
            File
          </button>
          <rc-menu label="File">
            <button type="button" value="new">
              <span>New</span>
              <kbd>Ctrl+N</kbd>
            </button>
            <button type="button" value="open">
              <span>Open</span>
              <kbd>Ctrl+O</kbd>
            </button>
            <hr />
            <button type="button" value="close" disabled>
              Close
            </button>
          </rc-menu>
        </rc-menu-button>
        <rc-menu-button>
          <button slot="trigger" type="button">
            Edit
          </button>
          <rc-menu label="Edit">
            <button type="button" value="undo">
              <span>Undo</span>
              <kbd>Ctrl+Z</kbd>
            </button>
            <button type="button" value="redo">
              <span>Redo</span>
              <kbd>Ctrl+Y</kbd>
            </button>
          </rc-menu>
        </rc-menu-button>
        <rc-menu-button>
          <button slot="trigger" type="button">
            View
          </button>
          <rc-menu label="View">
            <button type="button" role="menuitemcheckbox" aria-checked="true" value="show-notes">
              Show notes
            </button>
            <button
              type="button"
              role="menuitemcheckbox"
              aria-checked="false"
              value="compact-layout"
            >
              Compact layout
            </button>
            <div role="group" aria-label="Sort order">
              <div data-rc-label>Sort order</div>
              <button type="button" role="menuitemradio" aria-checked="true" value="sort-recent">
                Recent
              </button>
              <button type="button" role="menuitemradio" aria-checked="false" value="sort-name">
                Name
              </button>
            </div>
          </rc-menu>
        </rc-menu-button>
      </rc-menubar>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function RangeSliderDemo() {
  const [sliderEl, setSliderEl] = useState<RCRangeSlider | null>(null);
  const log = useEventLog<{ value: [number, number] }>(
    sliderEl,
    'rc-range-slider-change',
    ({ value }) => `rc-range-slider-change -> ${value.join(' - ')}`,
  );

  return (
    <DemoFrame>
      <rc-range-slider ref={setSliderEl} display="inline-end">
        <input type="range" min="0" max="100" defaultValue="20" aria-label="Minimum price" />
        <input type="range" min="0" max="100" defaultValue="80" aria-label="Maximum price" />
      </rc-range-slider>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function SearchBarDemo() {
  const [searchEl, setSearchEl] = useState<RCSearchBar | null>(null);
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    if (!searchEl) {
      return;
    }

    const onInput = (e: Event) => {
      const { value } = (e as CustomEvent<{ value: string }>).detail;

      setLog((prev) => [`rc-search-bar-input -> ${value}`, ...prev].slice(0, 8));
    };

    const onClear = () => {
      setLog((prev) => ['rc-search-bar-clear', ...prev].slice(0, 8));
    };

    searchEl.addEventListener('rc-search-bar-input', onInput);
    searchEl.addEventListener('rc-search-bar-clear', onClear);

    return () => {
      searchEl.removeEventListener('rc-search-bar-input', onInput);
      searchEl.removeEventListener('rc-search-bar-clear', onClear);
    };
  }, [searchEl]);

  return (
    <DemoFrame>
      <rc-search-bar ref={setSearchEl}>
        <span slot="leading" aria-hidden="true" className="material-symbols-outlined">
          search
        </span>
        <input type="search" name="q" defaultValue="tomato" aria-label="Search recipes" />
      </rc-search-bar>
      <p>
        <button
          type="button"
          onClick={() => {
            if (searchEl) {
              searchEl.value = 'pasta';
            }
          }}
        >
          Set pasta
        </button>{' '}
        <button
          type="button"
          onClick={() => {
            if (searchEl) {
              searchEl.value = '';
            }
          }}
        >
          Clear
        </button>
      </p>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function FieldDemo() {
  const [titleField, setTitleField] = useState<RCField | null>(null);

  return (
    <DemoFrame>
      <form
        style={{ display: 'grid', gap: '1.5rem', maxInlineSize: '28rem' }}
        onSubmit={(event) => event.preventDefault()}
      >
        <rc-field ref={setTitleField} counter>
          <span slot="leading" aria-hidden="true">
            ✎
          </span>
          <label slot="label" htmlFor="field-demo-title">
            Recipe title
          </label>
          <input
            id="field-demo-title"
            name="title"
            maxLength={80}
            placeholder="Tomato soup"
            required
          />
          <small slot="hint">Use the title printed on the recipe.</small>
          <small slot="error">Enter a recipe title.</small>
        </rc-field>

        <rc-field className="rc-field--outlined">
          <label slot="label" htmlFor="field-demo-notes">
            Preparation notes
          </label>
          <textarea id="field-demo-notes" name="notes" rows={3} placeholder="Optional notes" />
          <span slot="suffix">min</span>
        </rc-field>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="submit">Validate</button>
          <button
            type="button"
            onClick={() => {
              if (titleField?.control) {
                titleField.control.value = 'Tomato soup';
                titleField.sync();
              }
            }}
          >
            Set title with JavaScript
          </button>
          <button type="reset">Reset</button>
        </div>
      </form>
    </DemoFrame>
  );
}

export function SliderDemo() {
  const sliderRef = useRef<RCSlider>(null);
  const [output, setOutput] = useState(
    'Submit or reset to compare the slider value with form data.',
  );

  const report = ($form: HTMLFormElement) => {
    const data = new FormData($form);

    setOutput(
      `Slider value: ${sliderRef.current?.value}\nFormData: ${JSON.stringify(Array.from(data.entries()))}`,
    );
  };

  return (
    <DemoFrame>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          report(event.currentTarget);
        }}
        onReset={(event) => {
          const $form = event.currentTarget;

          setTimeout(() => report($form), 0);
        }}
      >
        <label htmlFor="slider-demo-priority">Priority</label>
        <rc-slider ref={sliderRef} display="inline-end">
          <input
            id="slider-demo-priority"
            type="range"
            name="priority"
            min="0"
            max="100"
            defaultValue="64"
          />
        </rc-slider>
        <button type="submit">Show form data</button>
        <button type="reset">Reset</button>
      </form>
      <pre className="demo-form-output" role="status">
        {output}
      </pre>
    </DemoFrame>
  );
}

export function MeterDemo() {
  const [requests, setRequests] = useState(1240);
  const cap = 2000;
  const warning = 1000;
  const critical = 1600;
  const reading = `${requests.toLocaleString('en')} of ${cap.toLocaleString('en')}`;
  const region = meterRegion({
    value: requests,
    max: cap,
    low: warning,
    high: critical,
    optimum: 0,
  });
  const status = {
    optimum: 'Within the normal range.',
    suboptimal: 'Above the warning threshold.',
    poor: 'Above the critical threshold.',
  }[region];

  return (
    <DemoFrame>
      <label htmlFor="meter-demo-requests">Requests today</label>
      <rc-meter display="inline-end" value-text={reading}>
        <meter
          id="meter-demo-requests"
          value={requests}
          max={cap}
          low={warning}
          high={critical}
          optimum={0}
          aria-valuetext={reading}
          aria-describedby="meter-demo-requests-status"
        ></meter>
        <datalist>
          <option value={warning} label="Warning"></option>
          <option value={critical} label="Critical"></option>
        </datalist>
      </rc-meter>
      <p id="meter-demo-requests-status">{status}</p>
      <p>
        <label>
          Simulate requests{' '}
          <input
            type="range"
            min="0"
            max={cap}
            step="20"
            value={requests}
            onChange={(event) => setRequests(Number(event.currentTarget.value))}
          />
        </label>
      </p>
      <label htmlFor="meter-demo-disk">Disk health</label>
      <rc-meter display="inline-end">
        <meter
          id="meter-demo-disk"
          value={0.35}
          low={0.4}
          high={0.7}
          optimum={1}
          aria-describedby="meter-demo-disk-status"
        ></meter>
      </rc-meter>
      <p id="meter-demo-disk-status">Below the healthy range.</p>
    </DemoFrame>
  );
}

const BAR_CHART_DAYS = [
  ['Nov 19', 1290, 'Normal'],
  ['Nov 20', 1120, 'Normal'],
  ['Nov 21', 980, 'Normal'],
  ['Nov 22', 1410, 'Normal'],
  ['Nov 23', null, ''],
  ['Nov 24', 1735, 'Busy'],
  ['Nov 25', 365, 'Normal'],
  ['Nov 26', 436, 'Normal'],
  ['Nov 27', 1952, 'Busy'],
  ['Nov 28', 992, 'Normal'],
  ['Nov 29', 844, 'Normal'],
  ['Nov 30', 1669, 'Busy'],
  ['Dec 1', 2165, 'Over limit'],
] as const;

export function BarChartDemo() {
  const [today, setToday] = useState(869);
  const [fixed, setFixed] = useState(false);
  const status = (value: number) =>
    value > 2000 ? 'Over limit' : value > 1500 ? 'Busy' : 'Normal';

  return (
    <DemoFrame>
      <rc-bar-chart max={fixed ? 5000 : undefined}>
        <table>
          <caption>Daily requests, last two weeks</caption>
          <thead>
            <tr>
              <th>Day</th>
              <th>Requests</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {BAR_CHART_DAYS.map(([day, requests, label]) => (
              <tr key={day}>
                <th scope="row">{day}</th>
                <td>
                  {requests === null ? null : (
                    <data value={requests}>{requests.toLocaleString('en')}</data>
                  )}
                </td>
                <td>{label}</td>
              </tr>
            ))}
            <tr data-rc-partial="">
              <th scope="row">Dec 2</th>
              <td>
                <data value={today}>{today.toLocaleString('en')}</data>
              </td>
              <td>{status(today)}</td>
            </tr>
          </tbody>
        </table>
        <datalist>
          <option value="1500" label="Busy"></option>
          <option value="2000" label="Limit"></option>
        </datalist>
      </rc-bar-chart>
      <p>
        <label>
          Today so far{' '}
          <input
            type="range"
            min="0"
            max="3000"
            step="25"
            value={today}
            onChange={(event) => setToday(Number(event.currentTarget.value))}
          />
        </label>
      </p>
      <p>
        <label>
          <input
            type="checkbox"
            checked={fixed}
            onChange={(event) => setFixed(event.currentTarget.checked)}
          />{' '}
          Fix the axis at 5,000 with <code>max</code>
        </label>
      </p>
    </DemoFrame>
  );
}

export function ProgressDemo() {
  const [progressEl, setProgressEl] = useState<RCProgress | null>(null);
  const log = useEventLog<Record<string, never>>(
    progressEl,
    'rc-progress-complete',
    () => 'rc-progress-complete',
  );

  const advance = useCallback(() => {
    if (!progressEl) {
      return;
    }

    progressEl.value = (progressEl.value + 20) % 120;
  }, [progressEl]);

  return (
    <DemoFrame>
      <rc-progress ref={setProgressEl} display="inline-end">
        <progress value="40" max="100" aria-label="Sync progress"></progress>
      </rc-progress>
      <p>
        <button type="button" onClick={advance}>
          Advance
        </button>
      </p>
      <rc-progress indeterminate style={{ marginTop: '1rem' }}>
        <progress aria-label="Preparing"></progress>
      </rc-progress>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

export function SplitterDemo() {
  return (
    <DemoFrame>
      <rc-splitter
        label="Preview panes"
        style={{ blockSize: '12rem', border: '1px solid ButtonBorder' }}
      >
        <div style={{ padding: '0.75rem' }}>Outline</div>
        <div slot="secondary" style={{ padding: '0.75rem' }}>
          Preview
        </div>
      </rc-splitter>
    </DemoFrame>
  );
}

export function TextareaDemo() {
  return (
    <DemoFrame>
      <rc-textarea line-numbers>
        <textarea aria-label="Notes" defaultValue={'TODO: test seasoning\nSimmer until tender.'} />
      </rc-textarea>
    </DemoFrame>
  );
}

export function TextareaDisclosureDemo() {
  const [editor, setEditor] = useState<RCTextarea | null>(null);

  useEffect(() => {
    if (!editor) {
      return;
    }

    let folding: FoldingActionController;
    let source: string | undefined;
    const $panel = document.createElement('div');
    const $message = document.createElement('p');

    $message.textContent =
      'This block is presentation only. Editing and copying preserve the source text.';

    $panel.append($message);

    editor.usePlugin({
      mount(api) {
        api.adoptStyleSheet(`
          .fold-action-trigger .material-symbols-outlined {
            font-family: 'Material Symbols Outlined';
            font-weight: normal;
            font-style: normal;
            font-size: 1.5em;
            line-height: 1;
            white-space: nowrap;
            font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
          }
        `);

        folding = new FoldingActionController(api, {
          createTriggerIcon(expanded) {
            const $icon = document.createElement('span');

            $icon.className = 'material-symbols-outlined';
            $icon.textContent = expanded ? 'expand_less' : 'expand_more';

            return $icon;
          },
        });
      },
      update(value, api) {
        if (source !== value) {
          folding.clear();
          source = value;
        }

        const offset = value.split('\n')[0].length;

        api.setDecorations([
          ...folding.getDecorations([
            {
              key: 'explanation',
              gutterLine: 1,
              label: 'First-line information',
              target: $panel,
              initiallyExpanded: false,
            },
          ]),
          {
            type: 'widget',
            offset,
            side: 'after',
            layout: 'block',
            accessible: true,
            key: 'explanation-panel',
            create: () => $panel,
          },
        ]);
      },
      destroy() {
        folding.clear();
      },
    });

    return () => editor.removePlugin();
  }, [editor]);

  return (
    <DemoFrame>
      <rc-textarea ref={setEditor} gutter auto-grow word-wrap>
        <textarea
          aria-label="Disclosure example"
          defaultValue={
            'A line with more information\nThe following line moves down when expanded.'
          }
        />
      </rc-textarea>
    </DemoFrame>
  );
}

// ── rc-textarea feature demos ─────────────────────────────────────────────────

export function TextareaBasicDemo() {
  return (
    <DemoFrame>
      <rc-textarea auto-grow>
        <textarea
          rows={4}
          aria-label="Text editor"
          defaultValue={
            'The woods are lovely, dark and deep,\n' +
            'But I have promises to keep,\n' +
            'And miles to go before I sleep.\n\n' +
            '— Robert Frost'
          }
        />
      </rc-textarea>
    </DemoFrame>
  );
}

export function TextareaContentLanguageDemo() {
  return (
    <DemoFrame>
      <rc-textarea auto-grow line-numbers line-direction="auto">
        <textarea
          rows={6}
          aria-label="Recipe directions"
          lang="ar"
          dir="auto"
          defaultValue={
            'حمّص البصل في زيت الزيتون.\n' +
            'Add 2 cloves garlic, minced.\n' +
            '\n' +
            '350\n' +
            'اطبخ لمدة ١٠ دقائق.'
          }
        />
      </rc-textarea>
    </DemoFrame>
  );
}

const MARKDOWN_SEED =
  '# Shopping list\n\n- **Carrots** — 1 bunch\n- *Ginger* — 2 cm piece\n- Garlic — 4 cloves\n\n> Buy organic where possible.';

export function TextareaMarkdownDemo() {
  const [editor, setEditor] = useState<RCTextarea | null>(null);
  const [preview, setPreview] = useState('');

  useEffect(() => {
    if (!editor) {
      return;
    }

    const plugin = createMarkdownPlugin();

    editor.usePlugin(plugin);
    setPreview(plugin.getPreviewHtml(MARKDOWN_SEED));

    const onchange = (e: Event) => {
      const value = (e as CustomEvent<{ value: string }>).detail.value;

      setPreview(plugin.getPreviewHtml(value));
    };

    editor.addEventListener('rc-textarea-change', onchange);

    return () => editor.removeEventListener('rc-textarea-change', onchange);
  }, [editor]);

  return (
    <DemoFrame>
      <rc-textarea ref={setEditor} line-numbers auto-grow>
        <textarea rows={7} aria-label="Markdown editor" defaultValue={MARKDOWN_SEED} />
      </rc-textarea>
      {preview && (
        <div
          style={{ padding: '0.75em 1em', borderTop: '1px solid ButtonBorder' }}
          dangerouslySetInnerHTML={{ __html: preview }}
        />
      )}
    </DemoFrame>
  );
}

const RUST_SNIPPET = `struct Matrix {
    data: Vec<Vec<f64>>,
    rows: usize,
    cols: usize,
}

impl Matrix {
    fn new(rows: usize, cols: usize) -> Self {
        Matrix {
            data: vec![vec![0.0; cols]; rows],
            rows,
            cols,
        }
    }

    fn get(&self, row: usize, col: usize) -> f64 {
        self.data[row][col]
    }
}

fn main() {
    let m = Matrix::new(3, 3);
    // Access element at (1, 1)
    println!("m[1][1] = {}", m.get(1, 1));
}`;

const HLJS_DEMO_CSS = `
  .hljs-keyword, .hljs-type { color: light-dark(#7c3aed, #cba6f7); }
  .hljs-string { color: light-dark(#0f766e, #a6e3a1); }
  .hljs-number { color: light-dark(#b45309, #fab387); }
  .hljs-comment { color: light-dark(#64748b, #6c7086); font-style: italic; }
  .hljs-title, .hljs-title.function_ { color: light-dark(#2563eb, #89b4fa); font-weight: bold; }
  .hljs-built_in { color: light-dark(#0891b2, #89dceb); }
  .hljs-literal { color: light-dark(#be185d, #f5c2e7); }
  .hljs-variable, .hljs-punctuation { color: light-dark(#334155, #cdd6f4); }
  .hljs-operator { color: light-dark(#0369a1, #89dceb); }

  @media (forced-colors: active) {
    .hljs-keyword,
    .hljs-type,
    .hljs-string,
    .hljs-number,
    .hljs-title,
    .hljs-title.function_,
    .hljs-built_in,
    .hljs-literal,
    .hljs-variable,
    .hljs-punctuation,
    .hljs-operator {
      color: CanvasText;
    }

    .hljs-comment {
      color: GrayText;
    }
  }
`;

export function TextareaHljsDemo() {
  const [editor, setEditor] = useState<RCTextarea | null>(null);

  useEffect(() => {
    if (!editor) {
      return;
    }

    editor.usePlugin({
      mount(api: RCTextareaPluginAPI) {
        api.adoptStyleSheet(HLJS_DEMO_CSS);
      },
      highlight(value: string) {
        return hljs.highlight(value, { language: 'rust' }).value;
      },
    });
  }, [editor]);

  return (
    <DemoFrame>
      <rc-textarea
        ref={setEditor}
        line-numbers
        auto-grow
        style={
          {
            '--rc-textarea-font-family': "'Fira Code', 'Cascadia Code', monospace",
            '--rc-textarea-font-size': '13px',
            '--rc-textarea-background': 'light-dark(#ffffff, #1e1e2e)',
            '--rc-textarea-color': 'light-dark(#1f2937, #cdd6f4)',
            '--rc-textarea-caret-color': 'light-dark(#2563eb, #89b4fa)',
            '--rc-textarea-border': '1px solid light-dark(#cbd5e1, #313244)',
            '--rc-textarea-active-line-bg':
              'light-dark(rgb(37 99 235 / 0.08), rgb(255 255 255 / 0.04))',
            '--rc-textarea-gutter-bg': 'light-dark(#f8fafc, #181825)',
            '--rc-textarea-gutter-color': 'light-dark(#64748b, #6c7086)',
            '--rc-textarea-gutter-border': '1px solid light-dark(#cbd5e1, #313244)',
          } as CSSProperties
        }
      >
        <textarea rows={12} aria-label="Rust code editor" defaultValue={RUST_SNIPPET} />
      </rc-textarea>
    </DemoFrame>
  );
}

export function ToolbarDemo() {
  const [clicked, setClicked] = useState('Nothing clicked yet.');

  return (
    <DemoFrame>
      <rc-toolbar label="Formatting">
        <rc-button icon-only>
          <button type="button" aria-label="Bold" onClick={() => setClicked('Bold')}>
            <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
              format_bold
            </span>
          </button>
        </rc-button>
        <rc-button icon-only>
          <button type="button" aria-label="Italic" onClick={() => setClicked('Italic')}>
            <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
              format_italic
            </span>
          </button>
        </rc-button>
        <hr />
        <rc-button icon-only>
          <button type="button" aria-label="Link" onClick={() => setClicked('Link')}>
            <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
              link
            </span>
          </button>
        </rc-button>
      </rc-toolbar>
      <p>{clicked}</p>
    </DemoFrame>
  );
}

export function AdaptiveMenuDemo() {
  const [clicked, setClicked] = useState('Choose an action.');
  const [maxShown, setMaxShown] = useState(3);

  const action = (label: string, icon: string, priority: number) => (
    <rc-button icon-only className="rc-icon-button--standard" data-rc-action-priority={priority}>
      <button type="button" aria-label={label} onClick={() => setClicked(label)}>
        <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
          {icon}
        </span>
        <span data-rc-label>{label}</span>
      </button>
    </rc-button>
  );

  return (
    <DemoFrame>
      <label>
        Max shown:{' '}
        <select
          value={maxShown}
          onChange={(event) => setMaxShown(Number(event.currentTarget.value))}
        >
          <option value={0}>0</option>
          <option value={1}>1</option>
          <option value={2}>2</option>
          <option value={3}>3</option>
        </select>
      </label>
      <div style={{ inlineSize: '160px' }}>
        <rc-adaptive-menu label="Recipe actions" max-shown={maxShown}>
          {action('Favorite', 'favorite', 30)}
          {action('Edit', 'edit', 20)}
          {action('Share', 'share', 10)}
          <rc-button className="rc-button--text" slot="overflow">
            <button type="button" onClick={() => setClicked('Delete')}>
              <span data-rc-icon className="material-symbols-outlined" aria-hidden="true">
                delete
              </span>
              <span data-rc-label>Delete</span>
            </button>
          </rc-button>
        </rc-adaptive-menu>
      </div>
      <p>{clicked}</p>
    </DemoFrame>
  );
}

export function TransferListDemo() {
  const [transferEl, setTransferEl] = useState<RCTransferList | null>(null);
  const [compact, setCompact] = useState(false);
  const log = useEventLog<RCTransferListChangeEvent>(
    transferEl,
    'rc-transfer-list-change',
    ({ selected }) =>
      `rc-transfer-list-change -> ${selected.map(({ label }) => label).join(', ') || '(none)'}`,
  );

  return (
    <DemoFrame>
      <label>
        <input
          type="checkbox"
          checked={compact}
          onChange={(event) => setCompact(event.currentTarget.checked)}
        />{' '}
        Compact layout
      </label>
      <rc-transfer-list ref={setTransferEl} multiple compact={compact ? true : undefined}>
        <select multiple aria-label="Available sections">
          <option value="breakfast">Breakfast</option>
          <option value="dinner" selected>
            Dinner
          </option>
          <option value="dessert">Dessert</option>
        </select>
      </rc-transfer-list>
      <EventLog entries={log} />
    </DemoFrame>
  );
}

const VC_CONTENT_W = 4000;
const VC_CONTENT_H = 3000;
const VC_MINOR = 100;
const VC_MAJOR = 500;

export function VirtualCanvasDemo() {
  const [vcEl, setVcEl] = useState<Element | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLSpanElement | null>(null);
  const dotsRef = useRef<Array<{ x: number; y: number }>>([]);

  useEffect(() => {
    if (!vcEl) {
      return;
    }

    const vc = vcEl as RCVirtualCanvas;

    vc.contentWidth = VC_CONTENT_W;
    vc.contentHeight = VC_CONTENT_H;

    function drawGrid(e: Event) {
      const { viewRect } = (e as CustomEvent<RCVirtualCanvasRenderInit>).detail;
      const canvas = canvasRef.current;

      if (!canvas) {
        return;
      }

      const ctx = canvas.getContext('2d');

      if (!ctx) {
        return;
      }

      const scaleX = vc.canvasScaleX;
      const scaleY = vc.canvasScaleY;
      const viewW = viewRect.width / scaleX;
      const viewH = viewRect.height / scaleY;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(scaleX, scaleY);

      // Minor grid lines
      ctx.beginPath();
      ctx.strokeStyle = '#dde1e7';
      ctx.lineWidth = 1;

      const minorX0 = Math.floor(viewRect.x / VC_MINOR) * VC_MINOR;
      const minorY0 = Math.floor(viewRect.y / VC_MINOR) * VC_MINOR;

      for (let x = minorX0; x <= viewRect.x + viewW + VC_MINOR; x += VC_MINOR) {
        ctx.moveTo(x - viewRect.x, 0);
        ctx.lineTo(x - viewRect.x, viewH);
      }

      for (let y = minorY0; y <= viewRect.y + viewH + VC_MINOR; y += VC_MINOR) {
        ctx.moveTo(0, y - viewRect.y);
        ctx.lineTo(viewW, y - viewRect.y);
      }

      ctx.stroke();

      // Major grid lines
      ctx.beginPath();
      ctx.strokeStyle = '#a8b0bc';
      ctx.lineWidth = 2;

      const majorX0 = Math.floor(viewRect.x / VC_MAJOR) * VC_MAJOR;
      const majorY0 = Math.floor(viewRect.y / VC_MAJOR) * VC_MAJOR;

      for (let x = majorX0; x <= viewRect.x + viewW + VC_MAJOR; x += VC_MAJOR) {
        ctx.moveTo(x - viewRect.x, 0);
        ctx.lineTo(x - viewRect.x, viewH);
      }

      for (let y = majorY0; y <= viewRect.y + viewH + VC_MAJOR; y += VC_MAJOR) {
        ctx.moveTo(0, y - viewRect.y);
        ctx.lineTo(viewW, y - viewRect.y);
      }

      ctx.stroke();

      // Coordinate labels at major intersections
      ctx.fillStyle = '#6b7280';
      ctx.font = '11px monospace';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';

      for (let x = majorX0; x <= viewRect.x + viewW + VC_MAJOR; x += VC_MAJOR) {
        for (let y = majorY0; y <= viewRect.y + viewH + VC_MAJOR; y += VC_MAJOR) {
          ctx.fillText(`${x},${y}`, x - viewRect.x + 4, y - viewRect.y + 4);
        }
      }

      // Dots placed via clicks
      ctx.fillStyle = '#e53935';

      for (const dot of dotsRef.current) {
        const px = dot.x - viewRect.x;
        const py = dot.y - viewRect.y;

        if (px >= -8 && px <= viewW + 8 && py >= -8 && py <= viewH + 8) {
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    function handlePointer(e: Event) {
      const { type, contentX, contentY } = (e as CustomEvent<RCVirtualCanvasPointerInit>).detail;

      if (overlayRef.current) {
        overlayRef.current.textContent = `${Math.round(contentX)}, ${Math.round(contentY)}`;
      }

      if (type === 'click') {
        dotsRef.current.push({ x: contentX, y: contentY });
        vc.requestRender();
      }
    }

    vcEl.addEventListener('rc-virtual-canvas-render', drawGrid);
    vcEl.addEventListener('rc-virtual-canvas-pointer', handlePointer);

    return () => {
      vcEl.removeEventListener('rc-virtual-canvas-render', drawGrid);
      vcEl.removeEventListener('rc-virtual-canvas-pointer', handlePointer);
    };
  }, [vcEl]);

  return (
    <DemoFrame>
      <rc-virtual-canvas
        ref={(el) => setVcEl(el)}
        render-mode="viewport-change"
        style={{ display: 'block', blockSize: '14rem', inlineSize: '100%' }}
      >
        <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
        <span
          ref={overlayRef}
          slot="overlay"
          style={
            {
              display: 'inline-block',
              margin: '6px',
              padding: '2px 6px',
              background: 'Canvas',
              color: 'CanvasText',
              border: '1px solid ButtonBorder',
              borderRadius: '3px',
              font: '11px/1.4 monospace',
              pointerEvents: 'none',
            } as CSSProperties
          }
        >
          0, 0
        </span>
      </rc-virtual-canvas>
    </DemoFrame>
  );
}

export function FormDataDemo() {
  const [output, setOutput] = useState('Submit to inspect FormData.');

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();

    const data = new FormData(event.currentTarget);
    const lines = Array.from(data.entries()).map(([key, value]) => `${key}: ${value}`);

    setOutput(lines.join('\n') || '(empty)');
  };

  return (
    <DemoFrame>
      <form onSubmit={handleSubmit}>
        <label className="demo-col">
          <span>Status</span>
          <rc-select>
            <select name="status">
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </rc-select>
        </label>
        <button type="submit">Submit</button>
      </form>
      <pre className="demo-form-output">{output}</pre>
    </DemoFrame>
  );
}
