import type { ReactiveElement } from 'lit';
import { afterEach, expect, test } from 'vitest';

import type { SsrFixtures } from '../../../test-helpers/ssr-fixtures.js';

/*
 * The host stacking audit. A shadow root makes no stacking context, so a
 * z-index on a shadow part, a pseudo-element, or a light-DOM child stacks
 * against the page: a navigation item at `z-index: 1` paints over a sticky
 * header at the same level. Each element renders unthemed and in every
 * packaged theme, and two things must hold.
 *
 * - Every positive or negative z-index an element or its theme sets on its
 *   own nodes stays inside a stacking context within the host.
 * - No slot sits inside a stacking context within the host. A popup in
 *   author content falls back to a fixed, z-indexed surface where the top
 *   layer isn't available, and a stacking context around it would keep it
 *   under later page content, where it can't be clicked.
 *
 * Page-level layers are exempt from both. Elements whose slots may sit in a
 * stacking context are listed with the reason that content can't hold a
 * popup or must stay inside.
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

/** Keyed by tag for every slot, or by tag and slot for one. */
const CONTAINED_SLOTS: Record<string, string> = {
  'rc-adaptive-menu slot[name=overflow]': 'its overflow items sit in its own popup surface',
  'rc-app-bar': 'the expanded variant stacks its title under the actions inside the bar',
  'rc-button': 'its slots hold the label and icons of one control',
  'rc-carousel slot[name=next-icon]': 'it holds the icon of a navigation button',
  'rc-carousel slot[name=previous-icon]': 'it holds the icon of a navigation button',
  'rc-chip': 'its slots hold the label and icons of one control',
  'rc-field slot[name=label]': 'it holds the floating label text, not controls',
  'rc-list-item':
    'known gap: the item isolates so a lifted item paints over its neighbors, which also ' +
    'keeps a fallback popup in a row under later rows',
  'rc-menu-button slot': 'its items sit in its own popup surface',
  'rc-menu-button slot[name=indicator]': 'it holds the open indicator icon',
  'rc-meter': 'its slots hold the label and reading of one control',
  'rc-page-turner': 'its pages stack over each other while one turns',
  'rc-progress': 'its slots hold the label of one control',
  'rc-range-slider': 'its slots hold the labels of one control',
  'rc-slider': 'its slots hold the labels of one control',
  'rc-switch slot[name=deselected-icon]': 'it holds an icon in the moving thumb',
  'rc-switch slot[name=selected-icon]': 'it holds an icon in the moving thumb',
  'rc-virtual-canvas slot[name=overlay]': 'the overlay sticks to the scroll viewport',
};

const fixtureModules = import.meta.glob<{ default: SsrFixtures }>('../../*/ssr-fixtures.ts', {
  eager: true,
});

const themeSheets = import.meta.glob<string>('../../rc-theme-*/theme.css', {
  query: '?inline',
  import: 'default',
  eager: true,
});

const themes: [string, string][] = [
  ['', ''],
  ...Object.entries(themeSheets).map(([path, css]): [string, string] => [
    /(rc-theme-[a-z0-9]+)\//.exec(path)![1]!,
    css,
  ]),
];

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
let $theme: HTMLStyleElement | undefined;

afterEach(() => {
  $container?.remove();
  $theme?.remove();
  $container = undefined;
  $theme = undefined;
});

/** The composed-tree parent: into the assigned slot, or from a shadow root to its host. */
function composedParent($el: Element): Element | null {
  return (
    $el.assignedSlot ?? $el.parentElement ?? ($el.parentNode as ShadowRoot | null)?.host ?? null
  );
}

function isFlexOrGrid($el: Element | null): boolean {
  return !!$el && /flex|grid/.test(getComputedStyle($el).display);
}

/** Whether an element starts a stacking context. */
function startsStackingContext(style: CSSStyleDeclaration, $parent: Element | null): boolean {
  return (
    style.isolation === 'isolate' ||
    (style.zIndex !== 'auto' && (style.position !== 'static' || isFlexOrGrid($parent))) ||
    style.position === 'fixed' ||
    style.position === 'sticky' ||
    Number(style.opacity) < 1 ||
    [style.transform, style.translate, style.scale, style.rotate, style.filter].some(
      (value) => !!value && value !== 'none',
    ) ||
    (!!style.backdropFilter && style.backdropFilter !== 'none') ||
    style.mixBlendMode !== 'normal' ||
    (!!style.clipPath && style.clipPath !== 'none') ||
    /paint|layout|strict|content/.test(style.contain) ||
    /transform|opacity|filter|isolation|z-index|translate|scale|rotate/.test(style.willChange)
  );
}

/** Whether a stacking context from `$el` up to `$host`, both inclusive, contains what's inside `$el`. */
function containedWithin($el: Element | null, $host: Element): boolean {
  for (let $node = $el; $node; $node = composedParent($node)) {
    if (startsStackingContext(getComputedStyle($node), composedParent($node))) {
      return true;
    }

    if ($node === $host) {
      return false;
    }
  }

  return false;
}

/**
 * The element's own nodes: its shadow tree and its light DOM, without the
 * insides of nested custom elements, which are audited as their own fixtures.
 */
function ownNodes($host: Element): Element[] {
  const nodes: Element[] = [];

  const walk = (root: Element | ShadowRoot) => {
    for (const $child of root.children) {
      nodes.push($child);

      if (!$child.localName.includes('-')) {
        walk($child);
      }
    }
  };

  if ($host.shadowRoot) {
    walk($host.shadowRoot);
  }

  walk($host);

  return nodes;
}

const describeNode = ($el: Element, pseudo: string) =>
  [
    $el.localName,
    $el.id ? `#${$el.id}` : '',
    $el.getAttribute('part') ? `[part=${$el.getAttribute('part')}]` : '',
    pseudo,
  ].join('');

/** Nodes whose nonzero z-index stacks against the page. */
function leakingLayers($host: Element): string[] {
  return ownNodes($host).flatMap(($el) =>
    (['', '::before', '::after'] as const).flatMap((pseudo) => {
      const style = getComputedStyle($el, pseudo || null);
      const $parent = pseudo ? $el : composedParent($el);

      const layered =
        !(pseudo && style.content === 'none') &&
        style.zIndex !== 'auto' &&
        style.zIndex !== '0' &&
        (style.position !== 'static' || isFlexOrGrid($parent));

      return layered && !containedWithin($parent, $host)
        ? [`${describeNode($el, pseudo)} z-index ${style.zIndex}`]
        : [];
    }),
  );
}

/** Slots inside a stacking context within the host. */
function containedSlots($host: Element): string[] {
  return [...($host.shadowRoot?.querySelectorAll('slot') ?? [])]
    .filter(($slot) => containedWithin($slot, $host))
    .map(($slot) => `slot${$slot.name ? `[name=${$slot.name}]` : ''}`);
}

for (const { tag, pkg, markup } of fixtures) {
  if (tag in PAGE_LEVEL) {
    continue;
  }

  for (const [theme, css] of themes) {
    test(`${tag}${theme ? ` in ${theme}` : ''} keeps its layers in and author content out of a stacking context`, async () => {
      await import(/* @vite-ignore */ defineUrl(pkg));

      if (css) {
        $theme = document.createElement('style');
        $theme.textContent = css;
        document.head.append($theme);
      }

      $container = document.createElement('div');
      $container.className = theme;
      $container.innerHTML = markup;
      document.body.append($container);

      const $host = $container.querySelector<ReactiveElement>(tag);

      expect($host, tag).not.toBeNull();
      await $host!.updateComplete;

      expect(leakingLayers($host!), `${tag} layers that stack against the page`).toEqual([]);

      const trapped = containedSlots($host!).filter(
        (slot) => !(tag in CONTAINED_SLOTS) && !(`${tag} ${slot}` in CONTAINED_SLOTS),
      );

      expect(trapped, `${tag} slots inside a stacking context`).toEqual([]);
    });
  }
}
