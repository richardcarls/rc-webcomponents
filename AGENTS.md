# AGENTS.md

This is the concise project context for AI coding agents working in this repository.
Read `README.md` first for the public overview, design principles, package catalog,
and contributor-facing development summary. This file supplements it with the
critical implementation rules and workflow gotchas that agents most often need
while changing code.

`rc-webcomponents` is a WAI-ARIA-oriented web component library built with Lit
3.x and TypeScript in a Yarn 4.x Berry monorepo. Packages live in `packages/`;
the Docusaurus docs workspace lives in `docs/`.

Core components, `rc-common`, and aggregate component entries share the browser
tiers in `docs/docs/guide/compatibility.mdx`. Their build target is ES2021 to
match Lit 3. Theme, plugin, adapter, and framework packages may document a
different opt-in floor; do not make core behavior depend on one of them.

## Agent Context

Keep shared AI-agent instructions in `AGENTS.md`. Tool-specific files are shallow
adapters and must point back here rather than duplicating package lists, commands,
architecture rules, or testing notes.

| File or directory                                                                  | Purpose                                                                             |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `README.md`                                                                        | Human-facing overview, design principles, package table, and public usage guidance. |
| `AGENTS.md`                                                                        | Agent-facing implementation invariants, workflow rules, and repo gotchas.           |
| `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.cursor/rules/*.mdc` | Tool adapters only.                                                                 |
| `.agents/`                                                                         | Project-local reusable agent assets; load only on demand.                           |

When adding support for another AI coding tool, make its native context file point
back to `AGENTS.md` where possible. If imports are not supported, keep the adapter
short and tell the tool to read `AGENTS.md` before project work.

## Architecture Invariants

- Build on native HTML and browser behavior. Components wrap or enhance native
  elements; they do not replace browser semantics with custom-only behavior.
- Feature-detect newer browser APIs and degrade gracefully. Missing enhancement
  support must not leave a component broken or throwing during normal use.
- Components that wrap form controls require the consumer-provided native element
  as a direct child. Keep that element connected permanently so form submission,
  label association, author attributes, and pre-upgrade usability remain intact.
- Use light DOM when slotted consumer markup must remain directly available to
  forms, labels, or assistive technology. Use shadow DOM only when it does not
  break those associations.
- Implement the WAI-ARIA Authoring Practices Guide pattern where one exists:
  correct roles and states, full keyboard support, expected focus management, and
  screen-reader behavior.
- Components are design-system neutral. Ship only structural styling needed for
  correct layout or behavior; avoid decorative visual opinions. Prefer UA-like
  defaults, CSS system colors, and forced-colors-safe state indicators.
- Keep styling contracts in distinct layers. Shared `--rc-*` semantic tokens
  describe system-wide meaning, `--rc-<component>-*` tokens expose intentional
  component adaptation points, and `--_rc-*` tokens are private implementation
  details. Theme packages map their design-system tokens into the public RC
  layers; components must not depend directly on Material or Substrate tokens.
- Shared tokens are defined in one place: `packages/rc-webcomponents/themes/token-contract.mjs`
  owns each `--rc-*` token's default and syntax. `yarn codegen:tokens` writes
  `themes/base.css`, `rc-common`'s `tokenFallbacks.ts`, and the styling guide's
  token table from it; never edit those by hand (`codegen:tokens:check` runs in
  CI). Component styles read a shared token with `rcToken('--rc-name')` from
  `@rcarls/rc-common`, never a hand-written `var(--rc-name, …)`, so the
  fallback always equals the contract default and a component renders the same
  with or without `base.css`. Pass a CSS-wide keyword
  (`rcToken('--rc-button-bg', 'revert')`) only to defer to native or inherited
  styling. A component that needs a different value defines a component token
  (`var(--rc-menu-radius, …)`) instead of changing the shared fallback. The
  build inlines each call as literal `var()` text, so CSS templates still reach
  the minifier without interpolation. `yarn audit:component-architecture`
  rejects raw `var()` reads of shared tokens.
- Never register a public token with `@property` or `CSS.registerProperty()`.
  An unset token must stay guaranteed-invalid so `var()` fallback chains work,
  relative units and system colors must resolve where they are used, themes are
  scoped while registrations are document-global, and browsers ignore
  `@property` inside shadow roots. Registration is only for private `--_rc-*`
  animated state: prefer a unitless `<number>` with `inherits: false`, derive
  lengths in an unregistered `calc()`, and ship the rule in document-level CSS.
- Prefer tokens for bounded value substitution and CSS parts for selectors or
  declarations that must reach a shadow-owned element. Use contextual light-DOM
  selectors only when the consumer-authored structure is itself part of the
  component contract. A theme must not change semantics or interaction behavior.
- Treat optional theme `native.css` as a site-wide convenience layer. Component
  theme recipes may style native children when their presentation belongs to a
  menu, toolbar, or other documented component context; native styles fill in
  other controls, including consumer content inside RC hosts. Protect specific
  controls through later theme layers or narrow ownership selectors rather
  than treating every RC host as a native-styling boundary. Keep
  `data-rc-native="off"` as a documented subtree opt-out.
- Treat every styling hook as an owned contract, and add one only when markup,
  an existing attribute, `:has()`, DOM order, or a grid line name can't express
  it. Author-provided `data-rc-*` markers are public API and must be
  documented. Classify new markers in `scripts/audit-component-architecture.mjs`;
  the prefix alone does not make a marker public. Name markers by these rules:
  - Use the `data-rc-` prefix exactly when the attribute lands in light DOM.
    Shadow-internal markers stay unprefixed and undocumented, as do controller
    IDs, measurement reflectors, and injected-style sentinels.
  - Expose state a custom element computes as a custom state (`:state(name)`
    through `setCustomState`), not a host attribute. State a component writes
    on a native child uses `data-rc-<component>-<state>`. A `data-*` on a shadow
    part is unreachable from page CSS; add a part name instead.
  - Share role names across components and let the context scope them:
    `data-rc-icon` (`="selected"` for an icon shown in the on state) and
    `data-rc-label`.
  - Express a theme variant as a class (`.rc-<component>--<variant>`); keep an
    attribute only for an orthogonal axis such as `data-rc-tone`.
- Shadow styles rely on shadow-tree scoping rather than document cascade layers.
  Injected light-DOM structural CSS belongs in the `rc-base` layer and uses one
  `data-rc-light-dom-base` sentinel per root. Theme styles declare their complete
  layer order, starting with `rc-base` so injected structural CSS stays below the theme
  whenever it loads, and keep component rules in the theme's `.components` layer. The
  `.overrides` layer is only for contextual rules that must beat every component variant,
  such as `rc-adaptive-menu` overflow rows.
  Remember that normal author rules outside a layer outrank layered rules, while
  `!important` reverses layer precedence.
- A shadow root makes no stacking context, so a component's or theme's
  nonzero `z-index` on the component's own nodes stacks against the page.
  Contain it without trapping author content: an element that holds author
  content layers its parts in tree order instead of with `z-index`, because
  any stacking context around a slot keeps a fallback popup in that content
  under later page content. Only a single control whose slots hold its own
  label and icons isolates its host. An element may isolate only while a
  transient state needs it, as `rc-list` does while a row is lifted for
  reordering. Page-level layers and popups stack
  against the page on purpose. `packages/rc-webcomponents/src/host-stacking.test.ts`
  renders every element unthemed and in each theme, fails on an uncontained
  layer or a slot inside a stacking context, and lists the exceptions with
  their reasons.
- Runtime measurement may write inline geometry styles, such as splitter sizes.
  Decorative styles belong in static CSS, CSS custom properties, or CSS parts.
- Expose CSS custom properties for responsive changes that only alter geometry,
  tracks, or placement while preserving regions, source order, semantics, and
  interaction. Keep modes declarative when they change ARIA, keyboard behavior,
  pointer math, focus, popup placement, rendered controls, or light-DOM
  re-slotting, except a mode that follows measured layout fit, such as
  overflow or static, which the component exposes as a custom state. Do not
  parse a custom property's value as a mode switch; reading one as a numeric
  or timing parameter is fine. Otherwise consumers write the public property
  or attribute from their own responsive state.
- Use Pointer Events for pointer interaction. Avoid mouse-only logic and
  hardcoded responsive breakpoints inside component behavior.
- Support RTL and vertical writing modes. Use logical CSS properties
  (`inset-inline-start`, `padding-block-end`) in component and theme styles;
  physical ones need an allowlist entry in
  `scripts/audit-component-architecture.mjs` with a reason. Resolve scroll
  offsets, pointer deltas, element positions, and arrow keys through
  `rc-common`'s `flow` helpers (`resolveFlow`, `getScrollOffset`,
  `logicalRect`, `logicalDelta`, `arrowKeys`) rather than reading
  `direction`, `writing-mode`, `scrollLeft`, or `clientX` directly. Resolve the
  flow at interaction or measure time, since a `dir` change on an ancestor
  fires no event. Anything cached from the flow (rendered attributes,
  measured offsets) must also subscribe through `FlowController` or
  `observeLocale`, and its test should flip `dir` at runtime after layout
  settles, not only render in RTL. Test new geometry or keyboard behavior
  with the `FLOW_FIXTURES`/`inFlow` helpers in `test-helpers/flow.ts`.
- Never hard-code user-facing text (an `aria-label`, `title`, placeholder,
  role description, announcement, or visible button text) in a component.
  Declare a `<Component>Messages` interface with English defaults, add it to
  `RCMessageCatalog` by module augmentation, expose a `messages` property, and
  read the text through `MessagesController` so it follows the element's own
  `lang`, else `<html lang>`, and re-renders when either changes. An ancestor's
  `lang` marks content and must not change component text. A per-instance name
  a consumer usually sets (`label`, `low-label`) stays an attribute whose
  default comes from the messages. Format numbers shown as text with
  `numberFormat()` for the same locale. See `rc-common/README.md`
  § Localization.
- Shared interaction behavior belongs in `rc-common` as Lit directives or
  `ReactiveController` classes.
- Before adding new interaction, focus, positioning, scrolling, pointer, resize,
  keyboard, slider math, or DOM utility logic, inspect
  `packages/rc-common/src/index.ts` and existing consumers. Prefer reusing an
  existing controller, directive, or utility; if two or more components need the
  same behavior, treat extraction to `rc-common` as part of the change instead of
  leaving a package-local copy.
- Each package builds ESM, UMD, and declarations. Keep package exports and
  `sideEffects: false` tree-shaking behavior intact.
- Every package entry point must import in Node without a DOM
  (`yarn check:node-import`, part of `ci`). Extend `LitElement` or
  `ReactiveElement`, never `HTMLElement` directly, so Lit's server shim
  applies. Keep `document`, `window`, `CSSStyleSheet`, and observers out of
  module scope and constructors; create them on connect or first use. Server
  output contains the native fallback markup and registration belongs in a
  client entry. Every element must also render under `@lit-labs/ssr`
  (`yarn test:ssr`): guard render-path DOM reads, such as `closest()`, inline
  styles, or ancestors, with `isServer` from `lit`.
- Every element needs a fixture in its package's `ssr-fixtures.ts`.
  `packages/rc-webcomponents/src/ssr-hydration.test.ts` renders each on the
  server, hydrates it in an iframe, and requires the same shadow DOM as a
  client render. An element whose render reads its light DOM, such as a
  native child, slotted content, or slot-derived state, uses `rc-common`'s
  `HydrationController`: render as if the light DOM were absent while
  `serverView` is true. Mark an element that cannot yet pass with a `pending`
  reason; its test then runs as an expected failure.
- The same fixtures drive `packages/rc-webcomponents/src/ssr-morph.test.ts`,
  which morphs each upgraded fixture with idiomorph against its own markup,
  the way Turbo, Livewire, htmx, and Blazor's enhanced navigation update a
  page, and requires the light DOM to keep every attribute it had. Mark an
  element that cannot yet recover with a `morphPending` reason. To recover:
  - Declare reflected properties that have a default with `useDefault: true`,
    and call `includeDefaults(this, changed)` from `willUpdate()` when
    first-render logic checks `changed.has()` on one of them.
  - An element that writes attributes on its host or light DOM (a default
    `role`, `tabindex`, ARIA state on native children, state attributes, or
    hiding styles on a native child) uses `rc-common`'s
    `MorphRecoveryController`. List the non-default attribute names it writes
    and give it a `resync` that re-runs the connect-time and setup writes.
  - A light-DOM element that renders nothing extends `ReactiveElement`, not
    `LitElement`, so no Lit marker comments sit in the author's markup.
- Register light-DOM base styles through `rc-common`'s
  `defineLightDomBaseStyles(tag, css)` at module scope. The package build
  emits the registered CSS as `dist/base.css`, exported as `./base.css`, so
  new light-DOM packages need the `emit-light-dom-base-css.mjs` build step,
  that export, and the matching `sideEffects` entry.
- In `firstUpdated()`, guard required native child checks behind
  `import.meta.env.DEV` and emit a `console.warn` when the expected child is
  absent. Use `:scope > <tagname>` to scope the query to direct children only.
  This warns authors at development time without shipping any check in production.

  ```ts
  protected override firstUpdated(): void {
    if (import.meta.env.DEV && !this.querySelector(':scope > button')) {
      console.warn(
        '[rc-fab] No direct child <button> found. Place a native <button> inside <rc-fab>.',
        this,
      );
    }
  }
  ```

## Stateful APIs

Any value-like state (`value`, `open`, `selected`, etc.) must support controlled
and uncontrolled modes.

- Controlled mode: host writes the property and owns the value. Programmatic
  writes are silent and must not dispatch user events.
- Uncontrolled mode: host may provide `defaultValue`, `defaultOpen`,
  `defaultSelected`, etc.; after initialization the component owns state.
- Use private backing fields such as `_value`, `_defaultValue`, and
  `_valueInitialized`. Back a boolean controlled property with `boolean | undefined`
  (or an equivalent explicit `_xInitialized` flag), never a bare non-nullable
  `boolean`. A non-nullable backing field can't distinguish "host explicitly wrote
  the current value" from "never written," so a later `defaultX` write can silently
  fail to release control back to the uncontrolled default. A confirmed instance of
  this bug shipped in `rc-menu-button`'s `defaultOpen`/`open` pair.
- The main property setter sets the backing value, marks initialized, applies
  state silently, and calls `requestUpdate`. Dispatch the corresponding user
  event only from genuinely user-driven call sites (a click handler, a keydown
  handler), never from inside the property setter itself (a setter-level dispatch
  fires even on programmatic writes, which breaks the controlled contract above).
  Confirmed instance: `rc-markdown-editor`'s `sourceMode` setter dispatched
  `rc-mode-change` unconditionally until fixed.

  ```ts
  // Wrong: fires on every write, including host-driven ones.
  set sourceMode(value: boolean) {
    this._sourceMode = value;
    this.dispatchEvent(new CustomEvent('rc-mode-change', { detail: { value } }));
  }

  // Right: the setter stays silent; only the user-driven call site dispatches.
  private _onToolbarAction(action: string): void {
    if (action === 'toggle-source') {
      this.sourceMode = !this.sourceMode;
      this.dispatchEvent(new CustomEvent('rc-mode-change', { detail: { value: this.sourceMode } }));
    }
  }
  ```

- The default property setter applies only before initialization and only when
  the controlled value is `undefined`.
- Initialization flags do not reset on reconnect.
- Getters return a typed fallback: `_value ?? _defaultValue ?? <sensible fallback>`.
  A wrapper whose connected native control is the value's source of truth, such as
  `rc-slider`, reads the native value while that control is connected and uses the
  fallback chain only without one. Say so in the getter's JSDoc.
- For every property with a multi-word name, not only `default*`-prefixed ones,
  give its `@property` decorator an explicit `attribute: 'kebab-case-name'`.
  Lit's derived default is the lower-cased property name with no hyphens inserted
  (`defaultValue` becomes `defaultvalue`, not `default-value`), so relying on the
  default silently breaks the declarative HTML attribute while the JS property
  keeps working (the bug is easy to miss because nothing errors). This has shipped
  confirmed twice: `rc-textarea`'s `defaultValue` had the wrong (default) mapping;
  `rc-virtual-canvas`'s `contentWidth`/`contentHeight` had no `attribute:` option
  at all. Also check for the same-shaped bug one level up: a value-like property
  with no `@property` decorator at all is invisible to both the attribute system
  and CEM (`rc-markdown-editor`'s `value` had this exact gap); every serializable
  value-like property needs `@property`, not just a correctly mapped one.
- Some components expose a value-like accessor that reads live, derived DOM state
  (for example, `rc-listbox`'s `value` deriving from selected `<option>` elements,
  or `rc-transfer-list`'s `available`/`selected` reading the live `<select>`) rather
  than a cached private field. These legitimately omit `@property` (there is no
  reactive value to cache), but must still document "host writes are silent" in
  the accessor's doc comment, and are not exempt from the controlled/uncontrolled
  behavioral contract, only from the private-backing-field mechanics above.

## Public API Changes

Public API includes properties, attributes, methods, events, slots, CSS custom
properties, CSS parts, native child requirements, exported types, and documented
behavior. When changing it, update every affected surface in the same change:

- Component source and TypeDoc/JSDoc, including CEM tags such as `@slot`,
  `@fires`, `@attr`, `@csspart`, and `@cssprop`. `@attr` is easy to skip because
  nothing fails to compile or test when it's missing: a `@property` decorator
  works fully without a matching `@attr` tag, so the class header can silently
  drift out of sync with the real attribute surface. Give every non-`attribute:
false` `@property` a matching `@attr` line; use bracket form (`@attr [name]`)
  only for a computed, reflected-only attribute with no settable `@property`
  behind it (such as `rc-select`'s `[has-value]`), and plain form (`@attr name`)
  for anything a consumer can write. The same bracket convention applies to
  `@cssprop`: `[--name=default]` when the custom property has a concrete literal
  fallback, `[--name]` with no `=` when the CSS fallback is `revert`, `inherit`,
  or absent (describe what it defers to in the text). These bracket rules are a
  human-readability convention only; `cem:analyze` parses either form into the
  same manifest entry.
- Give a new or changed `@cssprop` its accepted grammar as a CSS syntax string:
  `@cssprop {<length-percentage>} [--rc-example-gap=0.5em] - Description.` The
  manifest plugin (`scripts/cem-css-properties.mjs`) stores it as the schema's
  `syntax` field and fails analysis on an invalid string; write the full
  grammar (`<number> | normal | bold`), not a type inferred from the default.
  The audit ratchets `CSS_PROPERTY_SYNTAX_BASELINE` down as coverage grows.
  When a fallback is a shared token, document the default as `var(--rc-name)`
  without repeating the contract's literal.
- When adding a `@cssprop` tag, copy the literal default straight from the
  component's own current `.styles.ts` (or an imperatively injected `<style>`
  string, if the component uses one) at the moment you write the tag, not from
  a theme package's override or an earlier revision. Wrong defaults are a
  distinct, equally common failure mode from missing tags entirely: two sibling
  packages (`rc-navigation-bar`, `rc-navigation-rail`) had `@cssprop` defaults
  copy-pasted from the Material/Substrate theme recipes instead of the base
  component's own fallback, and a broad `revert`-fallback refactor
  (`c73946a`, "preserve UA-like component defaults") touched roughly a dozen
  packages' CSS without any of their `@cssprop` JSDoc being updated to match.
- `custom-elements-manifest`'s analyzer only detects `@cssprop`/`@csspart` from
  a component's own `static styles` (the Lit `css` tagged template) and its own
  render template. It does not scan plain `<style>` text injected imperatively
  (the `LIGHT_DOM_CSS` pattern used for light-DOM base styles) and does not
  attribute a part set by a shared `rc-common` controller back to the consuming
  component. Both need their custom properties and parts documented by hand;
  there is no analyzer safety net for either case.
- Event detail interfaces, exported TypeScript types, and `HTMLElementTagNameMap`
  / `HTMLElementEventMap` declarations.
- Tests for progressive enhancement, labels/forms, ARIA state, keyboard support,
  controlled/uncontrolled behavior, event dispatch, and live accessibility states.
- Custom Elements Manifest data before docs dev/build:
  Windows `yarn.cmd cem:analyze`; Linux/macOS `yarn cem:analyze`.
- Docusaurus docs in `docs/docs/components/<component>.mdx`, including demos,
  snippets, accessibility notes, events, and at-a-glance summaries.
- Package README, root README package summary, and aggregate package exports
  when public usage changes.
- The aggregate React, Solid, Vue, and Svelte typings and the `@rcarls/rc-react`
  wrappers are generated from the manifest, and the Blazor event bindings from
  the built typings: run `yarn codegen:typings`, `yarn codegen:react`, and,
  after `yarn build`, `yarn codegen:blazor`. Never edit them by hand. They read
  element classes and `HTMLElementEventMap`, so every dispatched event needs an
  event map entry with an exported detail type, or `yarn test:typings` fails.
  Every `rc-*` event must bubble and be composed, since Blazor listens at the
  document. `yarn test:blazor` compiles the C# bindings with the .NET SDK.

Until 1.0, replace or remove superseded public API outright. Do not keep old
names or values working as deprecated aliases. Mark the removal as breaking in
its changeset (a minor bump in the fixed group) and list the migration.

Axis and position vocabulary is shared across the collection:

- `orientation="horizontal|vertical"` is only for widgets that expose
  `aria-orientation` (toolbar, menubar, segmented button, splitter separator,
  slider), defaulting as the APG role does. It names a layout, like a native
  range input's default: `horizontal` runs along the inline axis and
  `vertical` along the block axis, so both turn over in vertical writing
  modes. Style from this attribute. `rc-card`'s `orientation` is a layout
  mode only and is documented as such.
- `aria-orientation` reports the orientation actually rendered, which is what
  ARIA defines ("oriented horizontally") and what browsers expose for a native
  `<input type="range">` made vertical by `writing-mode`. Derive it with
  `renderedOrientation(orientation, flow)`, keep it current with
  `FlowController`, and never select styles on it. Arrow keys follow the same
  rendered orientation through `arrowKeys`, and `keyNavigation` converts an
  explicit `navigationAxis` or a role default the same way. An explicit
  `aria-orientation` attribute is already physical and is used as is.
- `axis="block|inline|both"` is for scrolling and geometry (`rc-scroller`,
  `rc-virtual-scroller`) and is logical.
- Position-like values use logical `start`/`end` and `inline-*`/`block-*`
  sides, including popup placements and pinned corners. Physical
  `x`/`y`/`top`/`bottom`/`left`/`right` belong to internal pointer and geometry math,
  and to `DragGestureController` and `ResizeController`, which model raw
  pointer deltas and CSS `resize` and say so in their docs.

Generated API tables come from `dist/custom-elements.json`; do not hand-edit
generated output instead of source comments and types.

Use this public API sync walk before finishing any API-facing change:

```text
source/JSDoc -> event/detail/exported types -> tests -> CEM -> package README
-> docs page/demos -> root README/package catalog -> yarn codegen:typings
-> yarn codegen:react -> yarn build -> yarn codegen:blazor
```

When adding a new component package, add it to the `## Packages` table in
`README.md`, create or update `docs/docs/components/<component>.mdx`, and add it
to a category of the `components` sidebar in `docs/sidebars.ts` in the same change;
the `/components` overview page lists that sidebar automatically. Infrastructure, adapter, plugin, and
aggregate packages do not need docs sidebar entries unless they are documented as
directly usable public packages.

## Documentation And Demos

- `README.md` is the public root overview and package catalog. Keep architecture
  detail and agent workflow here only when it helps future code changes.
- Keep package descriptions aligned across `package.json`, package README first
  paragraph, exported class JSDoc, docs page intro, the root README package
  table, and the docs homepage package table. Each component docs page also
  repeats the `package.json` description verbatim as its `description` front
  matter, which feeds the components overview cards and the meta description;
  `yarn audit:api-surfaces` checks that they match. Descriptions should be concise and
  matter-of-fact, mention the native element a component wraps/enhances, and use
  WAI-ARIA APG links only when a real APG pattern applies. Component class
  JSDoc should include a docs-site `@see {@link ...}` entry and an APG or
  Material component `@see` entry where applicable.
- Do not add `yalc` scripts to package manifests. Keep homepage URLs pointed at
  the most specific docs page for the public package.
- The Docusaurus docs workspace is the canonical home for public component docs,
  examples, and live demos.
- Give every docs page a one-sentence `description` front matter. Category
  cards and meta descriptions use it; without it Docusaurus excerpts the first
  paragraph and drops inline code such as `<select>`. Add a new guide to one of
  the `guide` sidebar categories in `docs/sidebars.ts`.
- Component pages share one outline, which `yarn audit:api-surfaces` enforces:
  `## Installation`, `## Usage` (the native markup), `## Live demo`,
  `## Accessibility` (roles, names, and a keyboard table for any keys the
  component handles, checked against its source), and `## API` last. Other
  sections may sit between Usage and API.
- Component pages render their `## Installation` section with
  `<Install tag="rc-..." />` from `docs/src/components/Install.tsx`, and their API
  reference with `<ApiTable tag="rc-..." />`; change those components instead of
  writing install commands or API tables by hand.
  `Install` reads `customFields.releaseChannel` from Docusaurus config so preview pages install
  `@next` and stable pages use the default npm channel. API subsection headings use
  `@theme/Heading` to keep fragment targets below the fixed navbar.
- `docs/docs/guide/usage-rules.mdx` summarizes the consumer-facing rules every
  component shares and links to their details. Update it in the same change as
  any rule it summarizes.
  Keep the shared controlled/uncontrolled contract in `docs/docs/guide/state.mdx`; framework
  guides link there and describe only their binding syntax and integration details.
- `packages/rc-theme-material/DESIGN.md` is the agent-facing Material 3
  composition guide and ships with the package. Update it in the same change
  as any theme class hook, `data-*` hook, variant, token mapping, or component
  attribute it names, and keep its token-backed front matter values in sync
  with `defaults.css`. `yarn test:design-guide` checks those values and the
  documented hooks; spacing values are composition guidance.
- Package READMEs are npm landing pages and should stay short unless a package
  has usage details that do not fit naturally in the docs site. Do not maintain a
  competing exhaustive API table in a package README when the generated docs API
  table can be the canonical source. A package README that already carries a
  hand-written attribute/cssprop/part table (most do, from before this rule) is
  not exempt from staying accurate: update it in the same change as any source
  JSDoc it duplicates, since nothing else keeps it honest. Several READMEs were
  found with stale getter names, wrong CSS defaults, and missing rows that had
  drifted silently because only the docs site's generated table was ever updated.
- Document `ElementInternals` custom states (`attachInternals()` /
  `:state(...)`) as prose in the class JSDoc, describing the state name and when
  it applies, the same way `rc-app-bar` documents `scrolled`/`collapsed`/`hidden`.
  There is no dedicated CEM tag for custom states, so they will not appear in the
  generated API table; the class-level prose is the only durable source.
- Do not add tracked package-local demo pages or shared demo assets. Files such
  as `packages/<name>/*.html` and `packages/<name>/public/` are ignored scratch
  space for temporary Vite experiments only.
- Component examples must preserve project principles: native children remain in
  the DOM, labels/forms work before upgrade, ARIA is demonstrated on the native
  element where applicable, and interactive demos show keyboard and accessibility
  behavior.
- `docs/src/components/DemoFrame.tsx` renders demo children into an open shadow
  root via `createPortal()`. Effects in the parent demo component can run before
  that portaled custom element ref exists. When a demo needs to set properties,
  attach listeners, or call methods on a web component inside `DemoFrame`, prefer
  a callback ref or state-backed element reference that reacts when the portaled
  element mounts. When browser-smoke-testing demos, query through the DemoFrame
  `surfaceHost` shadow root instead of using document-only selectors.

## Commands

On Windows, always use `yarn.cmd` and `npx.cmd`; the Unix shims in `%APPDATA%\npm`
are broken. On Linux/macOS, use `yarn` and `npx`.

```powershell
yarn.cmd docs
yarn.cmd workspace @rcarls/<package> run build
yarn.cmd workspace @rcarls/<package> run test:browser
yarn.cmd build
yarn.cmd test
yarn.cmd test:full
yarn.cmd validate:packages
yarn.cmd audit:performance
yarn.cmd benchmark:browser
yarn.cmd benchmark:compare
```

```bash
yarn docs
yarn workspace @rcarls/<package> run build
yarn workspace @rcarls/<package> run test:browser
yarn build
yarn test
yarn test:full
yarn validate:packages
yarn audit:performance
yarn benchmark:browser
yarn benchmark:compare
```

`test`, `test:full`, `ci`, `benchmark:browser`, `benchmark:compare`, and
`test:screenshots:update` run inside the Playwright Docker image whose version matches `yarn.lock`,
through
`scripts/playwright-env.mjs`, on every host and in CI. Docker is required. The wrapper bind-mounts
the checkout and keeps every `node_modules` in its own volume, so it works from Windows and
macOS too, and it installs dependencies there only when `yarn.lock` changes. Each script has a
`:host` variant (`test:host`, `test:full:host`, ...) that runs on the host browser, for quick
single-file iteration only: record screenshot baselines and benchmark budgets only through the
wrapper (`yarn test:screenshots:update`, `yarn benchmark:browser:update`), since fonts and system
libraries differ between hosts. Per-package `test:browser` scripts also run on the host.
Host runs need Node.js from `.nvmrc` and browsers from `yarn test:host:install`; see README
§ Host setup.

Agents run every suite, screenshot check, and final result through the wrapper. Host runs
(`:host` scripts and per-package `test:browser`) are for one file or package while iterating;
host screenshot comparisons fail by design. The container's memory is capped at
`TEST_DOCKER_MEMORY` (default `4g`), so an overrun is killed inside it instead of taking down
desktop apps. Never run two browser suites at once, including this repo's and a consuming
app's. A "Browser connection was closed" error or a container exit of 137 usually means memory
ran out: check `journalctl -k | grep -i oom` before treating it as a test failure.

New package `test:browser` scripts must include `--run` (`vitest --run`). Without it
Vitest defaults to watch mode. The root `test` script runs the shared test projects with
Chromium locally; use `test:full` for the full local browser matrix, sequenced one browser at a
time to bound resource use.

The root `build` script runs workspaces topologically. For targeted package work,
rebuild changed dependencies before running tests in packages that consume them.
Vite HMR does not watch dependency `dist/` output through `node_modules`; restart
the docs dev server after rebuilding a dependency.

Performance audits consume built package exports. Run the root build first.
Update tracked size or motion budgets only after reviewing the generated
`.performance/` report and confirming that a change is intentional. Runtime
timings have no tracked budget: `yarn benchmark:compare` builds the runtime
scenarios from HEAD's and a base commit's package sources and compares them
with Tachometer, so its result doesn't depend on the machine's speed.

## Testing

Tests run live DOM in real browsers via Playwright and Vitest browser mode;
there is no jsdom. They run inside the pinned Playwright Docker image (see
_Commands_). Locally, the root suite and package suites default to Chromium.
Use `yarn test:full` for Chromium, Firefox, and WebKit, which runs locally too in the
image; CI always uses that same sequential full matrix. Browser settings are shared via
`vitest.browser.config.ts`, and the root `vitest.config.ts` separates ordinary,
geometry-sensitive, theme, and
browser-independent tests with bounded concurrency.

```ts
import { html } from 'lit';
import { expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-lit';

import { expectNoA11yViolations } from '../../../test-helpers/a11y.ts';
```

- Always `await host.updateComplete` before asserting DOM state. If
  `firstUpdated()` schedules another render, use `vi.waitFor`.
- Fire events on native child elements, not the component host, when testing
  delegated behavior.
- Assert ARIA attributes on the native element unless the host intentionally owns
  that state.
- Test that consumer-provided native elements remain connected with author
  attributes such as `id`, `name`, and `value` intact.
- Test label association, at minimum the native `for`/`id` path with
  `label.control`.
- Every component needs an `expectNoA11yViolations` test. For stateful widgets,
  audit the live open or active state, not only the resting state.
- Playwright locator `.click()` does not reliably reach native click listeners
  registered directly on the same element by a Lit directive. For directive-level
  click handlers, dispatch a bubbling `MouseEvent` on the element.
- Use `(await el.element()).focus()` for programmatic focus. Avoid `.click()`
  when the test only needs focus movement.

## Versioning And Commits

- Commit messages must follow Conventional Commits. Use `!` before the colon for
  breaking changes, such as `feat(rc-slider)!: rename value attribute`.
- Describe the repository outcome and its rationale, not the agent process or a
  personal naming, visibility, or formatting convention. When a source-only
  cleanup needs its own commit, prefer `style(<scope>): apply source formatting`
  with a general no-behavior-change body; keep the individual style rules out of
  the message.
- Organize feature work per component or coherent concern. Do not invent
  component families to batch unrelated work. For a single-developer workflow,
  finish and merge one feature branch before starting the next unless the work
  genuinely overlapped or Rick explicitly approved parallel branches.
- Merge feature branches with `--no-ff` and use
  `chore(<domain>): merge branch feature/<branch>` for the merge commit. Keep
  small isolated fixes and documentation changes directly on `develop` when a
  feature branch would add no useful narrative.
- Meaningful package changes need a Changesets intent file. Use `yarn.cmd
changeset` on Windows or `yarn changeset` on Linux/macOS.
- Before pushing, rename generated Changeset files from random-word sequences to
  short, descriptive kebab-case slugs that identify the package, behavior, or
  concern.
- Published packages are version-locked together through the Changesets fixed
  group. A single release bump moves the package set together.
- Use `yarn.cmd validate:packages` for package metadata, aggregate coverage, and
  dry-run pack export validation.
- Use `yarn.cmd validate:release` only on a release merge commit to verify the
  exact tag, fixed-group versions, and absence of pending changesets.
- Follow `RELEASING.md` for the protected-tag and npm Trusted Publishing flow.
  Yarn must pack the workspaces to rewrite `workspace:*`; the npm CLI must
  publish the resulting tarballs so it can perform the OIDC exchange. Never add
  an npm token fallback to the release workflow.
