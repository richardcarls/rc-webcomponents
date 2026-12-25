import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ANIMATED_LAYOUT_PROPERTY_BUDGETS,
  CROSS_COMPONENT_TOKEN_CONTRACTS,
  CSS_PROPERTY_SYNTAX_BASELINE,
  PRIVATE_THEME_TOKEN_CONTRACTS,
  REMOVED_TOKEN_CONTRACTS,
  THEME_PACKAGES,
  countIdSelectors,
  cssPropertySyntaxCoverage,
  extractMarkers,
  extractThemeSelectorMetrics,
  extractTokenDefinitions,
  extractTokenReferences,
  extractPhysicalCss,
  extractTransitionAnalysis,
  findAllowlistErrors,
  findMarkerContractErrors,
  findRawSharedTokenReads,
  inspectTheme,
  readSharedTokens,
  readsDirection,
  runAudit,
} from './audit-component-architecture.mjs';

test('finds physical CSS in stylesheets and template literals but not object keys', () => {
  const css = `a { margin-left: 1rem; inset-inline-start: 0; border-right-color: red; text-align: left; }`;

  assert.deepEqual([...extractPhysicalCss(css, true)].sort(), [
    'border-right-color',
    'margin-left',
    'text-align:left',
  ]);

  const source = [
    "const FLIP = { left: 'right', right: 'left' };",
    'const styles = css`:host { padding-inline-start: 0; left: 50%; }`;',
    'el.style.marginRight = `${x}px`;',
  ].join('\n');

  assert.deepEqual([...extractPhysicalCss(source, false)].sort(), ['left', 'style.marginRight']);
});

test('finds physical scrolling axes unless a logical fallback sits beside them', () => {
  assert.deepEqual(
    [...extractPhysicalCss('a { overflow-x: auto; scroll-snap-type: x mandatory; }', true)].sort(),
    ['overflow-x', 'scroll-snap-type:x'],
  );

  assert.deepEqual(
    [...extractPhysicalCss('a { overflow-x: auto; overflow-inline: auto; }', true)],
    [],
  );

  assert.deepEqual(
    [
      ...extractPhysicalCss('a { border-top-left-radius: 4px; scroll-padding-left: 1rem; }', true),
    ].sort(),
    ['border-top-left-radius', 'scroll-padding-left'],
  );
});

test('finds direction reads without matching option names that share the word', () => {
  assert.ok(readsDirection("getComputedStyle(el).direction === 'rtl'"));
  assert.ok(readsDirection('const styles = getComputedStyle(el); styles.writingMode;'));
  assert.ok(!readsDirection("if (this._opts.direction === 'none') {}"));
});

test('reports unlisted files and allowlist entries that are no longer needed', () => {
  const hits = new Map([['a.ts', 'left']]);

  assert.deepEqual(findAllowlistErrors(hits, { 'a.ts': 'why' }, 'physical CSS'), []);
  assert.equal(findAllowlistErrors(hits, {}, 'physical CSS').length, 1);

  assert.match(
    findAllowlistErrors(new Map(), { 'b.ts': 'why' }, 'physical CSS')[0],
    /no longer needs it/,
  );
});

test('extracts marker and token contracts without confusing references and definitions', () => {
  const css = `
    :root { --rc-accent: Highlight; --_rc-private: none; }
    [data-rc-icon] { color: var(--rc-accent, var(--rc-markdown-editor-color)); }
    getPropertyValue('--rc-imperative-duration');
  `;

  assert.deepEqual([...extractMarkers(css)], ['data-rc-icon']);
  assert.deepEqual([...extractTokenDefinitions(css)], ['--rc-accent', '--_rc-private']);

  // A declaration explained by a comment, or sitting first in its block behind
  // indentation, is still a definition.
  assert.deepEqual(
    [
      ...extractTokenDefinitions(`
        .theme {
          --rc-first: 0;
          /* Why this one is what it is. */
          --rc-commented: 1;
        }
      `),
    ],
    ['--rc-first', '--rc-commented'],
  );

  assert.deepEqual(
    [...extractTokenReferences(css)],
    ['--rc-accent', '--rc-markdown-editor-color', '--rc-imperative-duration'],
  );

  // A style query tests a token instead of substituting it, so it is a
  // reference even though there is no var() anywhere.
  assert.deepEqual(
    [...extractTokenReferences('@container style(--rc-segmented-button-appearance: segmented) {}')],
    ['--rc-segmented-button-appearance'],
  );
});

test('recognizes only the canonical 0.7 token namespace', () => {
  assert.deepEqual(
    [...extractTokenReferences('var(--rme-color) var(--rc-markdown-editor-color)')],
    ['--rc-markdown-editor-color'],
  );

  assert.ok(REMOVED_TOKEN_CONTRACTS.has('--rc-text'));

  assert.deepEqual(CROSS_COMPONENT_TOKEN_CONTRACTS['--rc-thumb-radius'], [
    'rc-range-slider',
    'rc-slider',
  ]);

  assert.ok(PRIVATE_THEME_TOKEN_CONTRACTS['rc-theme-material'].has('--_rc-button-ripple-color'));

  // The segmented button stopped parameterizing its structure through private
  // tokens, so no theme overrides any of them now.
  for (const theme of THEME_PACKAGES) {
    assert.ok(
      ![...PRIVATE_THEME_TOKEN_CONTRACTS[theme]].some((token) =>
        token.startsWith('--_rc-segmented-button-'),
      ),
    );
  }
});

test('extracts animated layout properties from multi-line transitions and @keyframes, ignoring composite-only ones', () => {
  const css = `
    /* transform var(--x) should not count as layout even though it's near block-size text in a comment */
    .rail {
      transition:
        inline-size var(--rc-navigation-rail-duration, 200ms) var(--rc-navigation-rail-easing, ease),
        padding var(--rc-navigation-rail-duration, 200ms) var(--rc-navigation-rail-easing, ease);
    }
    .chip {
      transition: background-color 150ms ease, transform 150ms cubic-bezier(0.2, 0, 0, 1);
    }
    @keyframes rc-progress-indeterminate {
      0% { inset-inline-start: -40%; }
      100% { inset-inline-start: 100%; }
    }
  `;

  const { layoutProperties, transitionsAll } = extractTransitionAnalysis(css);

  assert.deepEqual([...layoutProperties].sort(), ['inline-size', 'inset-inline-start', 'padding']);
  assert.equal(transitionsAll, false);
});

test('flags transition: all regardless of case or accompanying layout properties', () => {
  const { transitionsAll } = extractTransitionAnalysis('.x { transition: all 150ms ease; }');

  assert.equal(transitionsAll, true);
});

test('every animated-layout-property budget entry is still animated, and every found property is budgeted', () => {
  const result = runAudit(process.cwd());

  assert.deepEqual(
    result.errors.filter(
      (error) => error.includes('layout property') || error.includes('is stale'),
    ),
    [],
  );

  assert.ok(ANIMATED_LAYOUT_PROPERTY_BUDGETS['rc-disclosure'].has('block-size'));
});

test('reports an actionable error for a marker without an ownership contract', () => {
  assert.deepEqual(findMarkerContractErrors(new Set(['data-rc-new-hook']), {}), [
    'Unclassified marker data-rc-new-hook; add its ownership category to MARKER_CONTRACTS.',
  ]);
});

test('selector metrics ignore prose mentioning !important, ::part(), or a marker in a comment', () => {
  const css = `
    /*
     * This comment explains why a declaration needs !important, mentions
     * ::part(trigger), [data-rc-icon], and a .rc-button--variant modifier
     * class, and an #anchor-style-looking id, none of which are real CSS.
     */
    .real { color: red !important; }
  `;

  assert.deepEqual(extractThemeSelectorMetrics(css), {
    parts: 0,
    markerHooks: 0,
    importantDeclarations: 1,
    idSelectors: 0,
    modifierHooks: 0,
  });
});

test('selector metrics count ID selectors but not hex color fallbacks', () => {
  const css = `
    .theme { --surface: var(--color-white, #fff); --line: var(--slate, #e2e8f0); }
    #main, .shell > #nav { color: red; }
  `;

  assert.equal(extractThemeSelectorMetrics(css).idSelectors, 2);
});

test('component source ID-selector counts skip hex color fallbacks', () => {
  const source = `
    .fill { background: var(--rc-meter-poor-fill-background, #b91c1c); }
    .mark { color: #fff; border-color: #e2e8f0; }
    #popup, :host > #panel { display: block; }
  `;

  assert.equal(countIdSelectors(source), 2);
});

test('theme entrypoints import and layer every component stylesheet', () => {
  for (const themeName of ['rc-theme-material', 'rc-theme-substrate']) {
    const theme = inspectTheme(process.cwd(), themeName);

    assert.deepEqual(theme.missingImports, []);
    assert.deepEqual(theme.unlayeredFiles, []);
  }
});

test('the current component architecture satisfies hard guardrails', () => {
  const result = runAudit(process.cwd());

  assert.deepEqual(result.errors, []);
  assert.equal(result.summary.componentPackages, 46);
  assert.equal(result.summary.customElements, 50);
  // Substrate coverage is selective; rc-page-turner has no recipe there yet.
  assert.deepEqual(result.themeCoverage['rc-theme-substrate'].missing, ['rc-page-turner']);

  assert.deepEqual(result.familyTokens['--rc-thumb-radius'], ['rc-range-slider', 'rc-slider']);

  assert.ok(
    result.themes
      .find((theme) => theme.name === 'rc-theme-material')
      .privateTokenOverrides.some((token) => token.startsWith('--_rc-button-ripple-')),
  );
});

test('counts rcToken() calls as token references', () => {
  assert.deepEqual(
    [
      ...extractTokenReferences(
        'gap: ${rcToken(\'--rc-control-gap\')}; color: ${rcToken("--rc-accent")};',
      ),
    ],
    ['--rc-control-gap', '--rc-accent'],
  );
});

test('reads shared tokens from the token contract, including unset ones', () => {
  const tokens = readSharedTokens(process.cwd());

  assert.ok(tokens.has('--rc-control-block-size'));
  assert.ok(tokens.has('--rc-font-family'));
  assert.ok(tokens.has('--rc-popup-background'));
});

test('reports hand-written var() reads of shared tokens outside comments', () => {
  const shared = new Set(['--rc-control-gap', '--rc-border']);
  const source = `
    /** @cssprop [--rc-example-gap=var(--rc-control-gap)] - Documented default. */
    // var(--rc-border) in a line comment
    const styles = css\`a { gap: var(--rc-example-gap, var( --rc-control-gap, 4px)); }\`;
    const ok = css\`a { border: var(--rc-example-border); }\`;
  `;

  assert.deepEqual(findRawSharedTokenReads(source, shared), ['--rc-control-gap']);
});

test('counts documented CSS properties that state a syntax', () => {
  assert.deepEqual(
    cssPropertySyntaxCoverage([
      { cssProperties: [{ name: '--rc-a', syntax: '<length>' }, { name: '--rc-b' }] },
      { cssProperties: [{ name: '--rc-c' }] },
      {},
    ]),
    { total: 3, withSyntax: 1, missing: 2 },
  );

  assert.ok(Number.isInteger(CSS_PROPERTY_SYNTAX_BASELINE));
});
