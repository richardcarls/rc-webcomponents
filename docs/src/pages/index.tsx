import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';

import styles from './index.module.css';

const packages = [
  [
    'rc-button',
    'Progressive-enhancement wrapper for native buttons or anchors',
    '/components/rc-button',
  ],
  ['rc-card', 'Vertical and horizontal structural card shell', '/components/rc-card'],
  [
    'rc-carousel',
    'Native scroll-snap carousel with optional navigation and pagination',
    '/components/rc-carousel',
  ],
  [
    'rc-page-turner',
    'One page at a time from a stack of light-DOM pages, turned with a compositor-only page flip',
    '/components/rc-page-turner',
  ],
  [
    'rc-scroller',
    'Native scroll region with optional content and fullbleed layout',
    '/components/rc-scroller',
  ],
  [
    'rc-virtual-scroller',
    'Headless virtualization wrapper reporting the visible index range for a consumer-owned list or grid',
    '/components/rc-virtual-scroller',
  ],
  ['rc-list', 'Shared-column list rows with native-backed selection', '/components/rc-list'],
  ['rc-chip', 'Chip wrapper for native actions, links, filters, and inputs', '/components/rc-chip'],
  [
    'rc-chip-group',
    'Adaptive wrapping and scrolling layout for chip collections',
    '/components/rc-chip-group',
  ],
  ['rc-select', 'Select-only combobox backed by native <select>', '/components/rc-select'],
  [
    'rc-listbox',
    'Listbox with light-DOM options and active-descendant navigation',
    '/components/rc-listbox',
  ],
  [
    'rc-combobox',
    'Editable combobox with filtering and optional allow-create behavior',
    '/components/rc-combobox',
  ],
  ['rc-switch', 'Switch wrapper for native <input type="checkbox">', '/components/rc-switch'],
  [
    'rc-segmented-button',
    'Segmented button group backed by native radio inputs',
    '/components/rc-segmented-button',
  ],
  [
    'rc-search-bar',
    'Search field/view wrapper for native <input type="search">',
    '/components/rc-search-bar',
  ],
  [
    'rc-field',
    'Accessible field wrapper for a native input or textarea with labels and supporting text',
    '/components/rc-field',
  ],
  ['rc-app-bar', 'App bar modeled after Material 3 Top app bar', '/components/rc-app-bar'],
  [
    'rc-navigation-bar',
    'Bottom navigation layout for native links',
    '/components/rc-navigation-bar',
  ],
  [
    'rc-navigation-rail',
    'Navigation rail layout for native links',
    '/components/rc-navigation-rail',
  ],
  ['rc-fab', 'Sticky floating action button modeled after Material 3 FAB', '/components/rc-fab'],
  ['rc-fab-menu', 'Floating action button menu for rc-menu actions', '/components/rc-fab-menu'],
  [
    'rc-slider',
    'Single-thumb slider backed by native <input type="range">',
    '/components/rc-slider',
  ],
  [
    'rc-range-slider',
    'Two-thumb range slider backed by native range inputs',
    '/components/rc-range-slider',
  ],
  [
    'rc-breadcrumbs',
    'Breadcrumb trail enhancer for a native <nav> and ordered list of links',
    '/components/rc-breadcrumbs',
  ],
  ['rc-data-table', 'Sortable-header enhancer for a native <table>', '/components/rc-data-table'],
  [
    'rc-bar-chart',
    'Column chart drawn from a native <table>, with reference lines and a keyboard reading',
    '/components/rc-bar-chart',
  ],
  [
    'rc-meter',
    'Native <meter> enhancement with severity colors and threshold marks',
    '/components/rc-meter',
  ],
  [
    'rc-pagination',
    'Pagination enhancer for a native <nav> holding page links or buttons',
    '/components/rc-pagination',
  ],
  [
    'rc-progress',
    'Native <progress> enhancer with a formatted value display, a styleable track and fill, and an indeterminate state',
    '/components/rc-progress',
  ],
  [
    'rc-textarea',
    'Textarea wrapper with line decorations, folding actions, and plugin hooks',
    '/components/rc-textarea',
  ],
  [
    'rc-transfer-list',
    'Transfer list enhancing native <select multiple>',
    '/components/rc-transfer-list',
  ],
  ['rc-menu', 'Menu popup for command surfaces', '/components/rc-menu'],
  [
    'rc-adaptive-menu',
    'Priority-aware action toolbar that preserves authored controls while moving lower-priority actions into an overflow menu',
    '/components/rc-adaptive-menu',
  ],
  ['rc-menu-button', 'Trigger button that opens an rc-menu popup', '/components/rc-menu-button'],
  ['rc-menubar', 'Menubar coordinator for rc-menu-button children', '/components/rc-menubar'],
  ['rc-toolbar', 'Toolbar that groups controls into one tab stop', '/components/rc-toolbar'],
  [
    'rc-splitter',
    'Resizable pane splitter with pointer and keyboard controls',
    '/components/rc-splitter',
  ],
  ['rc-dialog', 'Draggable, resizable wrapper for native <dialog>', '/components/rc-dialog'],
  [
    'rc-bottom-sheet',
    'Modal bottom-sheet wrapper for native <dialog>',
    '/components/rc-bottom-sheet',
  ],
  ['rc-snackbar', 'Snackbar live-region host for brief status messages', '/components/rc-snackbar'],
  [
    'rc-popover',
    'Anchored non-modal surface around a native trigger and consumer-owned content',
    '/components/rc-popover',
  ],
  [
    'rc-tooltip',
    'Tooltip wrapper for a consumer-owned trigger and descriptive content',
    '/components/rc-tooltip',
  ],
  [
    'rc-disclosure',
    'Disclosure wrapper for native <details>/<summary>',
    '/components/rc-disclosure',
  ],
  ['rc-accordion', 'Accordion coordinator for native <details> panels', '/components/rc-accordion'],
  [
    'rc-virtual-canvas',
    'Scrollable virtual canvas for large coordinate spaces',
    '/components/rc-virtual-canvas',
  ],
  [
    'rc-markdown-editor',
    'Rich/source Markdown editor backed by rc-textarea',
    '/components/rc-markdown-editor',
  ],
  ['rc-theme-material', 'Material 3 CSS theme and token bridge', '/guide/theme-previews'],
  [
    'rc-theme-substrate',
    'Lightweight CSS reference theme for app layouts',
    '/guide/theme-previews',
  ],
  [
    'rc-theme-tailwind',
    'Tailwind CSS v4 token bridge and calm SaaS theme',
    '/guide/theme-previews',
  ],
  ['rc-theme-win31', 'Windows 3.1 era CSS theme and token bridge', '/guide/theme-previews'],
];

export default function Home() {
  return (
    <Layout
      title="Themeable web components for app interfaces"
      description="Themeable web components that enhance native HTML controls and implement APG patterns where they apply"
    >
      <header className={styles.hero}>
        <div className={styles.inner}>
          <h1>rc-webcomponents</h1>
          <p>
            Themeable web components that enhance native HTML controls and implement APG patterns
            where they apply.
          </p>
          <div className={styles.actions}>
            <Link className="button button--primary" to="/components">
              Browse components
            </Link>
            <Link className="button button--secondary" to="/guide/progressive-enhancement">
              Progressive enhancement
            </Link>
            <a
              className="button button--secondary"
              href="https://github.com/richardcarls/rc-webcomponents"
            >
              GitHub
            </a>
          </div>
        </div>
      </header>
      <main className={styles.main}>
        <section className={styles.features} aria-label="Design principles">
          <article>
            <h2>Accessible by default</h2>
            <p>
              Components implement relevant WAI-ARIA patterns with keyboard support, focus
              management, and screen reader behavior.
            </p>
          </article>
          <article>
            <h2>Design-system neutral</h2>
            <p>
              No imposed colors, fonts, or spacing. Components fit plain HTML pages and design
              systems.
            </p>
          </article>
          <article>
            <h2>Progressive enhancement</h2>
            <p>
              Native controls remain in the DOM so forms, labels, and assistive technology keep
              working before upgrade.
            </p>
          </article>
        </section>
        <section>
          <h2>Packages</h2>
          <table>
            <thead>
              <tr>
                <th>Package</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {packages.map(([name, description, href]) => (
                <tr key={name}>
                  <td>{href ? <Link to={href}>{name}</Link> : <span>{name}</span>}</td>
                  <td>{description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </Layout>
  );
}
