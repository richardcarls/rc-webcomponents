# @rcarls/rc-meter

Native `<meter>` enhancer with severity styling from `low`, `high`, and
`optimum`, labeled threshold marks, and a formatted value display.

Docs: [https://richardcarls.github.io/rc-webcomponents/components/rc-meter](https://richardcarls.github.io/rc-webcomponents/components/rc-meter).

## Usage

`rc-meter` enhances a direct child `<meter>`. The element stays consumer-owned
light DOM, keeps its native `meter` role, and owns `min`, `max`, `low`, `high`,
and `optimum`. Add a direct-child `<datalist>` to draw threshold marks; option
values are in the meter's own units.

```html
<rc-meter display="inline-end" value-text="1,240 of 2,000">
  <meter
    value="1240"
    max="2000"
    low="1000"
    high="1600"
    optimum="0"
    aria-label="Requests today"
    aria-valuetext="1,240 of 2,000"
    aria-describedby="requests-status"
  ></meter>
  <datalist>
    <option value="1000" label="50%"></option>
    <option value="1600" label="80%"></option>
  </datalist>
</rc-meter>
<p id="requests-status">Above the warning threshold.</p>
```

## Regions

The fill takes its color from the region the value falls in, following the
native element's rules: `optimum`, `suboptimal`, or `poor`. Themes set
`--rc-meter-fill-background`, `--rc-meter-suboptimal-fill-background`, and
`--rc-meter-poor-fill-background`; where custom states are supported, the host
also matches `:state(optimum)`, `:state(suboptimal)`, or `:state(poor)`. The
unfilled track defaults to the region's fill color at
`--rc-meter-track-opacity`.

Pair color with visible status text and associate it with the meter using
`aria-describedby`. Marks are presentational. Labels wrap into a key when
they would otherwise overlap or overflow.

## Value ownership

Update the native meter or set the host's `value` to control it. Clear the host
value to resume following the native child. `default-value` seeds the first
native meter once. Use the same value on the child for the pre-upgrade fallback.
`value-text` overrides the native `aria-valuetext` while set.

## Localization

Without `value-text`, the value display and unlabeled marks show the rounded
percentage of the range, formatted with `Intl.NumberFormat` for the element's
own `lang`, else `<html lang>`.
