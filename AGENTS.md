# rc-webcomponents agent guidance

Build and maintain Lit 3 and TypeScript web components in Yarn 4 workspaces.
Keep this as the shared agent entry point. Tool-specific files point here.
Use [README.md](README.md) for the package map and local setup.

## Verification and release

- Use the pinned Playwright Docker wrapper for final results, screenshots,
  and benchmarks. Run `yarn test` for Chromium, `yarn test:full` for the
  sequential Chromium, Firefox, and WebKit matrix, and `yarn ci` for CI checks.
  Host commands are only for local iteration on one file or package.
- Run browser suites serially across repositories. If a browser disconnects
  or Docker exits 137, check `journalctl -k | grep -i oom`, then narrow the
  run or adjust `TEST_DOCKER_MEMORY` (default `4g`) if memory was exhausted.
  Rebuild changed workspace dependencies before testing consumers.
- Wait for Lit updates before DOM assertions. Test the real native child,
  form and label associations, keyboard and focus behavior, and the widget's
  open or active state with the shared accessibility helper.
- Use Conventional Commits, one coherent branch at a time, and `--no-ff`
  feature merges. Add a descriptive Changeset for meaningful package changes.
  Before 1.0, remove superseded APIs, mark the break in a minor Changeset,
  and document the migration. Follow [RELEASING.md](RELEASING.md) for exact
  tags, the fixed version group, and npm Trusted Publishing via OIDC.

## Component contracts

- Enhance native HTML. Keep consumer-provided native form controls connected
  as direct children and preserve their attributes, labels, validation and form
  submission. Keep author markup available where forms, labels, or assistive
  technology depend on it. Use APG roles, states, keyboard behavior and focus
  management. Feature-detect platform APIs and keep core tasks working without them.
- Keep core builds at ES2021 and within the [browser tiers][compatibility].
  Theme, plugin, adapter, and framework packages can document higher floors.
  Core behavior must work independently of optional packages.
- Use `rc-common` controllers, directives, and utilities for shared behavior.
  Support both controlled and uncontrolled state. Programmatic selection or
  value changes stay quiet. User changes emit events. Preserve initialized
  state across reconnects and honor author-supplied native state.
- Use Pointer Events and logical CSS. Resolve RTL and vertical writing modes
  with the `rc-common` flow helpers. Keep cached geometry or attributes in
  sync with direction changes. Use the shared flow fixtures for new geometry
  or key behavior.
- Keep component CSS structural and theme-independent. Shared tokens come
  from `packages/rc-webcomponents/themes/token-contract.mjs` and are consumed
  through `rcToken()`. Leave generated token output to codegen. Public tokens
  stay unregistered. Use CSS parts, tokens, and established light-DOM markers
  as public contracts. Use declarative modes for changes in behavior or semantics.
- Use `MessagesController`, `RCMessageCatalog`, and English defaults for
  component text. Resolve locale from the element or document and keep author
  labels and localized numbers intact.
- Keep package entry points importable in Node without a DOM. Extend
  `LitElement` or `ReactiveElement`, defer DOM access, and provide an
  `ssr-fixtures.ts` case for each element. Preserve author markup through
  server rendering, hydration, and DOM morphs.
- For public changes, update source JSDoc, types and event maps, tests,
  the manifest, docs and demos, and generated framework bindings together.
  Public `rc-*` events bubble and are composed. Generate files from their
  source contracts. New public components go in the package catalog,
  component docs, and sidebar.

## Read for the task

| Work                                                      | Reference                                                          |
| --------------------------------------------------------- | ------------------------------------------------------------------ |
| Native children, progressive enhancement, and ARIA        | [Component architecture][architecture]                             |
| Styling, theme tokens, and responsive hooks               | [Styling and theme contracts][styling]                             |
| Pointer, keyboard, writing mode, or localization          | [Interaction and localization][interaction]                        |
| SSR, hydration, or morphing                               | [Server rendering, hydration, and morphing][ssr]                   |
| Value, selection, or expanded state                       | [Stateful APIs][state]                                             |
| Public APIs, new packages, or code generation             | [Public API changes][api]                                          |
| Docusaurus pages and demos                                | [Documentation and demos][demos]                                   |
| Build, browser tests, screenshots, or benchmarks          | [Commands][commands] and [Testing][tests]                          |
| Changesets, branch and commit conventions, and publishing | [Versioning and commits][commits] and [RELEASING.md](RELEASING.md) |

[compatibility]: docs/docs/guide/compatibility.mdx
[architecture]: CONTRIBUTING.md#architecture-invariants
[styling]: CONTRIBUTING.md#styling-and-theme-contracts
[interaction]: CONTRIBUTING.md#interaction-and-localization
[ssr]: CONTRIBUTING.md#server-rendering-hydration-and-morphing
[state]: CONTRIBUTING.md#stateful-apis
[api]: CONTRIBUTING.md#public-api-changes
[demos]: CONTRIBUTING.md#documentation-and-demos
[commands]: CONTRIBUTING.md#commands
[tests]: CONTRIBUTING.md#testing
[commits]: CONTRIBUTING.md#versioning-and-commits
