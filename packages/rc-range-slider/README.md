# @rcarls/rc-range-slider

Two-thumb range slider backed by native range inputs for min/max values, following the [WAI-ARIA Multi-Thumb Slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/).

Docs: [https://richardcarls.github.io/rc-webcomponents/components/rc-range-slider](https://richardcarls.github.io/rc-webcomponents/components/rc-range-slider).

`rc-range-slider` progressively enhances two direct child
`<input type="range">` elements. Before upgrade, those inputs are the usable
no-JavaScript fallback. After upgrade they stay the focusable, accessible
sliders. Each one is transparent and fills the visual thumb that shows its value,
so screen reader gestures that adjust a native range input work here too.

```html
<rc-range-slider aria-label="Price range">
  <input type="range" name="price-min" min="0" max="100" value="20" aria-label="Minimum" />
  <input type="range" name="price-max" min="0" max="100" value="80" aria-label="Maximum" />
</rc-range-slider>
```

The inputs keep their `name`, `min`, `max`, labels and place in the tab order.
Each thumb stops at the other one. `low-value-text` and `high-value-text` set
`aria-valuetext`. The component sets each input's `slot` attribute, so don't set
your own.

## Styling Hooks

The component exposes `root`, `group`, `track`, `range`, `thumb`, `low-thumb`,
`high-thumb`, `value-display`, `low-value-display`, and `high-value-display`
CSS parts.

The selected range, thumb border, focus ring, hover, and active states use
`--rc-range-slider-accent`, which defaults to `var(--rc-accent, Highlight)`.
Set `--rc-accent` at the app or theme boundary to share one accent color across
components; without that token, the slider falls back to the system
`Highlight` color.

Consumers can decorate the track with a real named slot:

```html
<rc-range-slider aria-label="Price range">
  <span slot="track-background" class="threshold-bands"></span>
  <input type="range" name="price-min" min="0" max="100" value="20" aria-label="Minimum" />
  <input type="range" name="price-max" min="0" max="100" value="80" aria-label="Maximum" />
</rc-range-slider>
```

Style the thumbs with CSS parts, not native input pseudo-elements, because the
upgraded inputs are transparent. `:hover` and `:active` work on `::part(thumb)`.
Focus is on the input, so use `rc-range-slider::part(thumb):focus-within` in place
of `:focus`. The inputs are ordinary range controls before the component upgrades.

## Localization

Built-in text follows the element's own `lang`, else `<html lang>`, and never an
ancestor's `lang`, which usually marks content. Override it per element with the
`messages` property, or for every instance with `registerMessages()` from
`@rcarls/rc-common` under `rc-range-slider`. Keys: `low`, `high`. They name a thumb only when neither its input nor `low-label`/`high-label` does. See the
[rc-common Localization section](https://github.com/richardcarls/rc-webcomponents/tree/develop/packages/rc-common#localization).
