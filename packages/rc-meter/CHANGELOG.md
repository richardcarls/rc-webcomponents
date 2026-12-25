# @rcarls/rc-meter

## 0.8.0

### Minor Changes

- 5d9b822: `rc-meter` no longer shows its level by color alone. A meter with `low` or
  `high` shows “Good”, “Fair” or “Poor” after its reading and announces the same
  word, unless you described the meter yourself. The default middle color is now
  `#d97706`, easier to tell from the poor red.

  **Migration:** meters with `low` or `high` and a `display` gain visible text.
  Set your own words with `messages`, or empty strings to keep the old display:
  `meter.messages = { optimum: '', suboptimal: '', poor: '' }`. Restore the old
  color with `--rc-meter-suboptimal-fill-background: #b45309`.

- 81ceee8: Add `rc-meter`, which enhances a native `<meter>`. The fill takes its color
  from the region the value falls in (`optimum`, `suboptimal`, or `poor`, derived
  from `low`, `high`, and `optimum` the way browsers derive it), and the track is
  a dimmed step of that color. The gauge follows the native meter's reading
  unless the host sets `value`, and `value-text` overrides the native
  `aria-valuetext` only while set. A direct-child `<datalist>` draws labeled
  threshold marks, which wrap into a key when they would overlap. Where custom
  states are supported, the host also matches `:state(optimum)`,
  `:state(suboptimal)`, or `:state(poor)`.

### Patch Changes

- 9fa2d35: Components no longer let their internal `z-index` layers stack against the page, so a
  navigation rail's links, a card's footer, or a slider's thumb no longer cover a sticky header
  at the same `z-index`. Single controls (`rc-button`, `rc-chip`, `rc-meter`, `rc-progress`,
  `rc-slider`, `rc-range-slider`) and `rc-page-turner` isolate their host. Cards, navigation,
  splitters, and `rc-virtual-canvas` layer their parts in tree order instead, so author content
  stays outside any stacking context and a popup there that falls back to fixed positioning,
  without the top layer, still opens over later page content. `rc-card` renders its state layer
  before the footer. The expanded `rc-app-bar` keeps its title under its actions inside the bar.
  The Material field draws its active indicator as `::part(field)::before`, so the label and
  group legend no longer need a `z-index`.
  `rc-list` contains the lifted row's layer only during reordering, so fallback popups
  can open over neighboring rows at rest.
- Updated dependencies [7efb2b2]
- Updated dependencies [e233d25]
- Updated dependencies [38f5100]
- Updated dependencies [f42051e]
- Updated dependencies [7663825]
- Updated dependencies [8aa7299]
- Updated dependencies [aebaedd]
- Updated dependencies [2a499c0]
- Updated dependencies [a7e0741]
- Updated dependencies [e9b9af4]
- Updated dependencies [362f44f]
- Updated dependencies [37f6f2e]
- Updated dependencies [b9fd59d]
- Updated dependencies [6c3a2d1]
- Updated dependencies [3c0b1f6]
- Updated dependencies [b88d260]
- Updated dependencies [9723b63]
- Updated dependencies [f13e8db]
- Updated dependencies [f8bc3ec]
- Updated dependencies [de4a86e]
- Updated dependencies [0722bd9]
- Updated dependencies [6fef402]
- Updated dependencies [55f3ab3]
- Updated dependencies [d6bc571]
- Updated dependencies [45785ec]
- Updated dependencies [429a0c1]
- Updated dependencies [ea64bd7]
- Updated dependencies [ccdf1cf]
- Updated dependencies [2aedabf]
- Updated dependencies [3f21c58]
- Updated dependencies [e00df90]
- Updated dependencies [9a05625]
  - @rcarls/rc-common@0.8.0
