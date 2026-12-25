# rc-webcomponents

A collection of themeable web components that enhance native HTML controls and implement
[WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) patterns where they
apply.

Components are fully typed and developed primarily with [Lit](https://lit.dev).

**[Stable documentation and demos](https://richardcarls.github.io/rc-webcomponents/)** ·
**[`@next` preview documentation and demos](https://richardcarls.github.io/rc-webcomponents/next/)**

> The npm `next` channel contains in-development snapshots. Install it with
> `npm install @rcarls/rc-webcomponents@next` and use the preview documentation, which may cover
> APIs that are not available in the latest stable release.

Target runtime support covers the current and previous stable Chromium, Firefox, and Safari releases,
plus current Chrome on Android and Safari on iOS. The core packages are being validated for a
minimum of Chrome 100, Firefox 100, and Safari/iPadOS 15.4; optional themes and plugins can
declare higher requirements. Packages are browser modules: render native
fallback markup on the server and register components from a client-only entry point. See the
[compatibility](https://richardcarls.github.io/rc-webcomponents/guide/compatibility),
[accessibility testing](https://richardcarls.github.io/rc-webcomponents/guide/accessibility-testing),
and [performance](https://richardcarls.github.io/rc-webcomponents/guide/performance) guides for
the complete contracts and current baselines.

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/E4P62596QR)

## Quick start

Install the aggregate package:

```sh
npm install @rcarls/rc-webcomponents
```

Register only the components your application uses through their aggregate-package subpaths:

```js
import '@rcarls/rc-webcomponents/rc-button/define';
import '@rcarls/rc-webcomponents/rc-select/define';
```

The matching class-only subpaths omit registration:

```js
import { RCButton } from '@rcarls/rc-webcomponents/rc-button';
```

Use `@rcarls/rc-webcomponents/define` only when you want to register the entire collection.
See the [installation guide](https://richardcarls.github.io/rc-webcomponents/guide/installation)
for standalone-package and CDN alternatives.

## Design principles

These principles guide every component in the collection. Web applications need fundamental
elements that complement the native HTML set. The Custom Elements specification and other
modern web APIs clarify how to architect those elements, while exposing the complexity of
building components that work across platforms, remain usable by everyone, and work well with
existing elements.

### Progressive enhancement

Components build on native HTML elements and browser-provided behavior. For example, a
`<dialog>` remains a `<dialog>`; an `<rc-dialog>` adds common affordances such as dragging and
resizing, plus developer conveniences such as event forwarding. When JavaScript is absent,
blocked, or slow, the underlying markup remains semantically meaningful and operable.

Feature detection gates enhanced behavior so components degrade gracefully without throwing
errors or becoming unusable.

Form controls associate with forms and labels through their wrapped native elements to preserve
operability and accessibility.

### Accessible by default

Every component implements the corresponding
[WAI-ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) pattern where one exists.

- Components manage ARIA state (`role`, `aria-*`) and extra semantic parts
- Keyboard navigation is fully managed
- Focus management behaves as defined / expected
- A11y testing is part of acceptance, not an afterthought

### Direction and writing-mode aware

Components work in right-to-left languages and in vertical writing modes, not only in
left-to-right horizontal text.

- Styles use logical CSS properties (`inset-inline-start`, `margin-block-end`), so layout
  follows the page's `dir` and `writing-mode`
- Scrolling, pointer dragging, and anchored popups measure in logical terms: a menu aligned to
  its trigger's start edge aligns to the right edge in RTL
- Arrow keys follow reading direction, as the APG describes for RTL: in a horizontal toolbar,
  ArrowLeft moves to the next item in RTL
- `orientation="horizontal|vertical"` names inline- and block-axis layouts; components expose the
  physical orientation they actually render through `aria-orientation`, while scrolling regions
  take a logical `axis="block|inline"`

### Design-system neutral

Components do not impose a particular visual system. They ship the structural styling needed
for correct layout and behavior, plus sensible user-agent-like defaults that fit alongside native
HTML elements.

- Components use
  [CSS system colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/system-color)
  where supported, adapting automatically to user color preferences and accessibility settings
- Components encapsulate any default styling
- Components expose public CSS custom properties and CSS parts for granular control of their
  appearance
- Components support broad theme tokens for quick adoption into existing design systems

### Responsive and touch-friendly

- Components use pointer events rather than mouse-only events for touch and stylus support
- Components are fluid, with conservative minimum constraints and sensible sizing analogous to
  native elements
- Larger components have declarative compact variants for smaller screens

### Performance

Efficiency matters on the client, where hardware constraints and power use directly affect
people.

- Components have minimal bundled size and are available as individual packages to support tree-shaking
- Components avoid heavy synchronous work and event churn on the main thread, using asynchronous
  and off-thread work where it keeps the experience smooth
- Lit's lightweight reactive update system avoids unnecessary update cycles

### Interoperable and well-typed

Custom elements are framework-agnostic by definition. Components follow [web component best-practices](https://web.dev/articles/custom-elements-best-practices)
so they behave well with React, Vue, Solid, Angular, or no framework at all.

---

## Packages

| Package                                                                | Description                                                                                                                                                                                                     | Depends on                                      |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| [`rc-common`](packages/rc-common/)                                     | Shared controllers, directives, mixins, and utilities: drag, resize, anchor positioning, scroll observation, keyboard interaction/navigation, active descendant, roving tabindex, focusability, and slider math | None                                            |
| [`rc-listbox`](packages/rc-listbox/)                                   | Listbox that keeps option DOM in light DOM for `aria-activedescendant` navigation                                                                                                                               | rc-common                                       |
| [`rc-menu`](packages/rc-menu/)                                         | Menu popup for command surfaces with keyboard navigation and typed activation events                                                                                                                            | rc-common                                       |
| [`rc-select`](packages/rc-select/)                                     | Select-only combobox backed by a native `<select>`, with popover or transactional dialog presentation                                                                                                           | rc-common, rc-dialog, rc-listbox                |
| [`rc-combobox`](packages/rc-combobox/)                                 | Editable combobox with filtering, allow-create, and popover or transactional dialog presentation                                                                                                                | rc-chip-group, rc-common, rc-listbox, rc-select |
| [`rc-menu-button`](packages/rc-menu-button/)                           | Trigger button that opens an `rc-menu` popup                                                                                                                                                                    | rc-common, rc-menu                              |
| [`rc-menubar`](packages/rc-menubar/)                                   | Menubar coordinator for `rc-menu-button` children with roving tabindex and submenu handoff                                                                                                                      | rc-common, rc-menu, rc-menu-button              |
| [`rc-toolbar`](packages/rc-toolbar/)                                   | Toolbar that groups consumer-supplied controls into one tab stop with arrow-key navigation                                                                                                                      | rc-common                                       |
| [`rc-adaptive-menu`](packages/rc-adaptive-menu/)                       | Priority-aware action toolbar that preserves authored controls while moving lower-priority actions into an overflow menu                                                                                        | rc-common                                       |
| [`rc-app-bar`](packages/rc-app-bar/)                                   | App bar modeled after Material 3 Top app bar, with slots and optional scroll behavior                                                                                                                           | rc-common                                       |
| [`rc-breadcrumbs`](packages/rc-breadcrumbs/)                           | Breadcrumb trail enhancer for a native `<nav>` and ordered list of links, following the WAI-ARIA Breadcrumb pattern                                                                                             | rc-common                                       |
| [`rc-pagination`](packages/rc-pagination/)                             | Pagination enhancer for a native `<nav>` holding page links or buttons, with a server-safe page range helper                                                                                                    | rc-common                                       |
| [`rc-data-table`](packages/rc-data-table/)                             | Sortable-header enhancer for a native `<table>`, following the WAI-ARIA sortable table example                                                                                                                  | rc-common                                       |
| [`rc-button`](packages/rc-button/)                                     | Progressive-enhancement action wrapper for a direct native `<button>` or `<a href>`, with structural state affordances for buttons                                                                              | None                                            |
| [`rc-card`](packages/rc-card/)                                         | Design-system-neutral vertical and horizontal card shell with slots, parts, grid coordination, and optional action-target click forwarding                                                                      | rc-common                                       |
| [`rc-scroller`](packages/rc-scroller/)                                 | Native scroll region with optional centered content and fullbleed layout tracks                                                                                                                                 | rc-common                                       |
| [`rc-virtual-scroller`](packages/rc-virtual-scroller/)                 | Headless virtualization wrapper reporting the visible index range for a consumer-owned list or grid                                                                                                             | rc-common                                       |
| [`rc-carousel`](packages/rc-carousel/)                                 | WAI-ARIA APG carousel pattern built on native CSS scroll-snap and consumer-controlled slide sizing                                                                                                              | rc-common                                       |
| [`rc-page-turner`](packages/rc-page-turner/)                           | One page at a time from a stack of light-DOM pages, turned with a compositor-only page flip (WAI-ARIA APG carousel pattern)                                                                                     | rc-common                                       |
| [`rc-list`](packages/rc-list/)                                         | Shared-column list rows with standard/segmented appearances and native-backed selection                                                                                                                         | None                                            |
| [`rc-chip`](packages/rc-chip/)                                         | Chip wrapper for native actions, links, filters, and inputs                                                                                                                                                     | None                                            |
| [`rc-chip-group`](packages/rc-chip-group/)                             | Adaptive wrapping and scrolling layout for native-backed chips and arbitrary elements                                                                                                                           | rc-chip, rc-common                              |
| [`rc-splitter`](packages/rc-splitter/)                                 | Resizable pane splitter with pointer, keyboard, and collapse/restore controls                                                                                                                                   | rc-common                                       |
| [`rc-textarea`](packages/rc-textarea/)                                 | Textarea wrapper with line decorations, gutter rendering, folding actions, and plugin hooks                                                                                                                     | rc-common                                       |
| [`rc-textarea-adapters`](packages/rc-textarea-adapters/)               | Adapter factories that connect Lezer, unified, and Shiki tokenizers to `rc-textarea`                                                                                                                            | rc-textarea                                     |
| [`rc-textarea-plugin-markdown`](packages/rc-textarea-plugin-markdown/) | Markdown decoration and folding plugin for `rc-textarea`                                                                                                                                                        | rc-textarea                                     |
| [`rc-markdown-editor`](packages/rc-markdown-editor/)                   | Rich/source Markdown editor with a formatting toolbar, backed by `rc-textarea`                                                                                                                                  | rc-textarea                                     |
| [`rc-disclosure`](packages/rc-disclosure/)                             | Disclosure wrapper for a native `<details>`/`<summary>` pair with controlled or uncontrolled open state                                                                                                         | None                                            |
| [`rc-accordion`](packages/rc-accordion/)                               | Accordion coordinator for child native `<details>` panels with single- or multiple-open behavior                                                                                                                | rc-disclosure                                   |
| [`rc-dialog`](packages/rc-dialog/)                                     | Draggable, resizable wrapper for a native `<dialog>`                                                                                                                                                            | rc-common                                       |
| [`rc-bottom-sheet`](packages/rc-bottom-sheet/)                         | Modal bottom-sheet wrapper for a native `<dialog>`                                                                                                                                                              | rc-dialog                                       |
| [`rc-fab`](packages/rc-fab/)                                           | Sticky floating action button modeled after Material 3 Floating action button                                                                                                                                   | rc-common                                       |
| [`rc-fab-menu`](packages/rc-fab-menu/)                                 | Floating action button menu wrapper for an `rc-menu` action surface                                                                                                                                             | rc-common, rc-menu, rc-menu-button              |
| [`rc-field`](packages/rc-field/)                                       | Accessible field wrapper for a native input or textarea with labels and supporting text                                                                                                                         | rc-common                                       |
| [`rc-navigation-bar`](packages/rc-navigation-bar/)                     | Bottom navigation layout that styles consumer-authored links                                                                                                                                                    | rc-common                                       |
| [`rc-navigation-rail`](packages/rc-navigation-rail/)                   | Navigation rail layout that styles consumer-authored links                                                                                                                                                      | rc-common                                       |
| [`rc-segmented-button`](packages/rc-segmented-button/)                 | Segmented button group backed by native radio inputs                                                                                                                                                            | None                                            |
| [`rc-snackbar`](packages/rc-snackbar/)                                 | Live-region host for brief status messages and optional actions                                                                                                                                                 | None                                            |
| [`rc-popover`](packages/rc-popover/)                                   | Anchored non-modal surface around a native trigger and consumer-owned content                                                                                                                                   | rc-common                                       |
| [`rc-tooltip`](packages/rc-tooltip/)                                   | Tooltip wrapper for a consumer-owned trigger and descriptive content                                                                                                                                            | rc-common                                       |
| [`rc-switch`](packages/rc-switch/)                                     | Switch wrapper that enhances a native `<input type="checkbox">`                                                                                                                                                 | None                                            |
| [`rc-slider`](packages/rc-slider/)                                     | Single-thumb slider backed by a native `<input type="range">`                                                                                                                                                   | rc-common                                       |
| [`rc-progress`](packages/rc-progress/)                                 | Native `<progress>` enhancer with a formatted value display, a styleable track and fill, and an indeterminate state                                                                                             | rc-common                                       |
| [`rc-meter`](packages/rc-meter/)                                       | Native `<meter>` enhancer with severity colors from `low`, `high`, and `optimum`, and labeled threshold marks                                                                                                   | rc-common                                       |
| [`rc-bar-chart`](packages/rc-bar-chart/)                               | Column chart drawn from a native `<table>`, with reference lines, partial values, and a keyboard reading                                                                                                        | rc-common                                       |
| [`rc-range-slider`](packages/rc-range-slider/)                         | Two-thumb range slider backed by native range inputs for min/max values                                                                                                                                         | rc-common                                       |
| [`rc-transfer-list`](packages/rc-transfer-list/)                       | Transfer list that enhances a native `<select multiple>` into available and selected panes                                                                                                                      | rc-common, rc-listbox, rc-toolbar               |
| [`rc-virtual-canvas`](packages/rc-virtual-canvas/)                     | Scrollable virtual canvas for rendering large coordinate-space content                                                                                                                                          | None                                            |
| [`rc-theme-material`](packages/rc-theme-material/)                     | Material 3 CSS theme and token bridge for rc-webcomponents                                                                                                                                                      | None                                            |
| [`rc-theme-substrate`](packages/rc-theme-substrate/)                   | Lightweight CSS reference theme for app-oriented rc-webcomponents layouts                                                                                                                                       | None                                            |
| [`rc-theme-tailwind`](packages/rc-theme-tailwind/)                     | Tailwind CSS v4 token bridge and calm SaaS CSS theme for rc-webcomponents                                                                                                                                       | None                                            |
| [`rc-theme-win31`](packages/rc-theme-win31/)                           | Windows 3.1 era CSS theme and token bridge for rc-webcomponents                                                                                                                                                 | None                                            |
| [`rc-webcomponents`](packages/rc-webcomponents/)                       | Aggregate package that re-exports and defines the rc-webcomponents collection                                                                                                                                   | all component packages                          |
| [`rc-react`](packages/rc-react/)                                       | React wrappers for every rc-webcomponents element, with typed props, events, and refs, plus `RCRegister` for server-rendered tags                                                                               | rc-webcomponents                                |
| [`rc-search-bar`](packages/rc-search-bar/)                             | Search field/view wrapper for a native `<input type="search">` with clear, suggestions, and debounced events                                                                                                    | rc-common                                       |

## Development

This project uses Yarn 4.x (Berry) workspaces with the `node-modules` linker.

Vite builds ESM and UMD output plus type declarations. Tests run with Vitest Browser Mode and
Playwright inside the Playwright Docker image matching the locked Playwright version, locally and
in CI, so screenshots and benchmarks render the same everywhere; Docker is required. The default
local suite uses Chromium; `yarn test:full` runs Chromium, Firefox, and WebKit sequentially to
bound browser-session resource use. CI always runs the full browser matrix.
The documentation site uses Docusaurus.

The [screen-reader checks](test/assistive/README.md) maps every public element to an automated
scenario or a manual evaluation. Run `yarn at:coverage` for the inventory and `yarn test:assistive`
for the fixture checks in Docker. Run TalkBack separately on the Android emulator.

After `yarn build`, `yarn audit:performance` checks package and theme size budgets and
`yarn benchmark:browser` checks frame-count budgets for theme and component motion.
`yarn benchmark:compare` times the runtime scenarios against a base commit with
[Tachometer](https://github.com/google/tachometer): the merge base with `origin/develop`, or
`HEAD^` on `develop` (export another base with `node scripts/benchmark-compare.mjs prepare <ref>`).
It fails only when a scenario's 95% interval is entirely above +10%. The Benchmarks workflow runs
it for pushes to `develop` and for pull requests. Reports are written to the ignored
`.performance/` directory.

Maintainers should follow the [tag-driven npm release guide](RELEASING.md) when versioning or
publishing the synchronized workspace packages.

See [CONTRIBUTING.md](CONTRIBUTING.md) for component architecture, API updates,
documentation, and browser testing.

> **Note:** Use the root `build` script to build all workspace packages in topological order.
> Rebuild package dependencies before running tests.

### Host setup

Docker is the supported test environment, and `yarn test`, `yarn test:full`, `yarn ci`, and the
screenshot and benchmark scripts always run in it. The host needs only:

- Node.js 24, the version in `.nvmrc` that CI and the Playwright image use. A version manager
  such as `fnm`, `nvm`, or `mise` picks it up from that file.
- Yarn through Corepack: `corepack enable`. Without write access to Node's install directory, pass
  `--install-directory` a directory on your `PATH`, such as `~/.local/bin`.
- Docker, running and reachable from your shell. On WSL 2, enable Docker Desktop's WSL
  integration for the distro.

Then run `yarn install` and `yarn build`.

The `:host` script variants (`yarn test:host`, `yarn test:full:host`, ...) and per-package
`test:browser` scripts run on host browsers for quick single-file iteration. They are not
authoritative: screenshot comparisons fail on the host by design. Install the browsers that match
the locked Playwright version once with `yarn test:host:install`, or pass names to install only some,
as in `yarn test:host:install chromium`. On Debian or Ubuntu, `sudo yarn playwright install-deps`
adds the system libraries the browsers need; on other distributions, install them through the
system package manager.

### AI Agents

Agent guidance is in `AGENTS.md`. Other agent configuration files are shallow adapters that
point to this canonical source of project context.

## Attributions

The `rc-markdown-editor` toolbar uses
[Bootstrap Icons](https://icons.getbootstrap.com/) by the Bootstrap Authors under the
[MIT License](https://github.com/twbs/icons/blob/main/LICENSE).

## License

MIT
