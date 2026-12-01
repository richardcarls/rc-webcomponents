import type { ReactiveElement } from 'lit';
import { afterEach, expect, test } from 'vitest';

import type { SsrFixtures } from '../../../test-helpers/ssr-fixtures.js';

/*
 * The host stacking audit. A shadow root makes no stacking context, so a
 * z-index on a shadow or light-DOM part stacks against the page: a navigation
 * item at `z-index: 1` paints over a sticky header at the same level. An
 * element whose layers are internal isolates its host. An element that is a
 * page-level layer, or renders a popup that must escape its host when the
 * top layer isn't available, stays unisolated and is listed here with why.
 */
const PAGE_LEVEL: Record<string, string> = {
  'rc-fab': 'a fixed page-level layer with its own z-index',
  'rc-fab-menu': 'a fixed page-level layer whose popup falls back to absolute positioning',
  'rc-markdown-editor': 'its link popover is positioned absolutely over the page',
  'rc-popover': 'a popup that falls back to absolute positioning',
  'rc-search-bar': 'its search view is positioned absolutely over the page',
  'rc-snackbar': 'a fixed page-level layer with its own z-index',
  'rc-textarea': 'its line actions popover is fixed over the page',
  'rc-tooltip': 'a popup that falls back to absolute positioning',
};

const fixtureModules = import.meta.glob<{ default: SsrFixtures }>('../../*/ssr-fixtures.ts', {
  eager: true,
});

const packageOf = (path: string) => /\/(rc-[^/]+)\//.exec(path)?.[1] ?? '';

const fixtures = Object.entries(fixtureModules).flatMap(([path, module]) =>
  Object.entries(module.default).map(([tag, fixture]) => ({
    tag,
    pkg: packageOf(path),
    markup: fixture.markup,
  })),
);

const ROOT = new URL(import.meta.url).pathname.replace(/packages\/rc-webcomponents\/src\/.*$/, '');
const defineUrl = (pkg: string) => `/@fs${ROOT}packages/rc-webcomponents/dist/${pkg}/define.js`;

let $container: HTMLElement | undefined;

afterEach(() => {
  $container?.remove();
  $container = undefined;
});

/** A selector on the host itself or on another rc-* element. */
const OTHER_LAYER = /^(:host(\([^\s>+~]*\))?|rc-[a-z-]+\b.*)$/;

/** Splits a selector list at its top-level commas. */
function topLevelSelectors(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';

  for (const char of list) {
    depth += char === '(' ? 1 : char === ')' ? -1 : 0;

    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  return [...parts, current.trim()];
}

/**
 * The selectors of a host's shadow rules that set a z-index on one of its
 * own parts. A rule on the host itself, such as a page turned above its
 * siblings, stacks the host, and a rule on another rc-* element, such as
 * light-DOM base styles shared into the root, belongs to that element.
 */
function layeredSelectors($host: Element): string[] {
  const root = $host.shadowRoot;

  if (!root) {
    return [];
  }

  const sheets = [
    ...root.adoptedStyleSheets,
    ...[...root.querySelectorAll('style')].flatMap(($style) =>
      $style.sheet ? [$style.sheet] : [],
    ),
  ];

  const rules = (list: CSSRuleList): CSSRule[] =>
    [...list].flatMap((rule) => (rule instanceof CSSGroupingRule ? rules(rule.cssRules) : [rule]));

  return sheets
    .flatMap((sheet) => rules(sheet.cssRules))
    .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule && !!rule.style.zIndex)
    .map((rule) => rule.selectorText)
    .filter((selector) => !topLevelSelectors(selector).every((part) => OTHER_LAYER.test(part)));
}

for (const { tag, pkg, markup } of fixtures) {
  test(`${tag} isolates its internal layers or is a listed page-level layer`, async () => {
    await import(/* @vite-ignore */ defineUrl(pkg));

    $container = document.createElement('div');
    $container.innerHTML = markup;
    document.body.append($container);

    const $host = $container.querySelector<ReactiveElement>(tag);

    expect($host, tag).not.toBeNull();
    await $host!.updateComplete;

    const isolated = getComputedStyle($host!).isolation === 'isolate';

    if (tag in PAGE_LEVEL) {
      expect(isolated, `${tag} is ${PAGE_LEVEL[tag]}`).toBe(false);
    } else {
      const layered = layeredSelectors($host!);

      expect(isolated || !layered.length, `${tag} stacks ${layered.join(', ')}`).toBe(true);
    }
  });
}
