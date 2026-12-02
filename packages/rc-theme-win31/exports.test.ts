import { expect, test } from 'vitest';

const componentEntries = [
  'accordion',
  'adaptive-menu',
  'app-bar',
  'bar-chart',
  'bottom-sheet',
  'breadcrumbs',
  'button',
  'card',
  'carousel',
  'chip',
  'chip-group',
  'combobox',
  'data-table',
  'dialog',
  'disclosure',
  'fab',
  'fab-menu',
  'field',
  'icons',
  'list-item',
  'listbox',
  'markdown-editor',
  'menu',
  'menu-button',
  'menubar',
  'meter',
  'modes',
  'navigation-bar',
  'navigation-rail',
  'pagination',
  'popover',
  'progress',
  'range-slider',
  'scroller',
  'search-bar',
  'segmented-button',
  'select',
  'slider',
  'snackbar',
  'splitter',
  'switch',
  'textarea',
  'toolbar',
  'tooltip',
  'transfer-list',
  'virtual-canvas',
  'virtual-scroller',
] as const;

const cssComponentEntries = [
  'button',
  'card',
  'chip',
  'chip-group',
  'description-list',
  'disclosure',
  'list',
  'select',
  'textarea',
] as const;

test('all opt-in native CSS component stylesheets can be imported', async () => {
  const imports = import.meta.glob('./css-components/*.css');

  for (const entry of cssComponentEntries) {
    const load = imports[`./css-components/${entry}.css`];

    expect(load, entry).toBeTypeOf('function');
    await load!();
  }

  await import('./css-components.css');
  await import('./native.css');
});

test('every selective component stylesheet can be imported', async () => {
  const imports = import.meta.glob('./components/*.css');

  for (const entry of componentEntries) {
    const path = `./components/${entry}.css`;

    expect(imports[path], `missing ${path}`).toBeTypeOf('function');
    await expect(imports[path]!()).resolves.toBeDefined();
  }
});

test('the component entry list and the component directory agree', () => {
  const found = Object.keys(import.meta.glob('./components/*.css'))
    .map((path) => path.replace('./components/', '').replace('.css', ''))
    .sort();

  expect(found).toEqual([...componentEntries].sort());
});

test('every component stylesheet is reachable from components.css', async () => {
  const entry = Object.values(
    import.meta.glob('./components.css', { query: '?raw', import: 'default', eager: true }),
  )[0] as string;

  for (const name of componentEntries) {
    expect(entry, `components.css does not import ${name}`).toContain(
      `@import './components/${name}.css';`,
    );
  }
});
