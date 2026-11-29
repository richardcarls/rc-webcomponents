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
<rc-meter display="inline-end" value-text="1,240 of 2,000 requests">
  <meter
    value="1240"
    max="2000"
    low="1000"
    high="1600"
    optimum="0"
    aria-label="Requests today"
  ></meter>
  <datalist>
    <option value="1000" label="50%"></option>
    <option value="1600" label="80%"></option>
  </datalist>
</rc-meter>
```

## Regions

The fill takes its color from the region the value falls in, following the
native element's rules: `optimum`, `suboptimal`, or `poor`. Themes set
`--rc-meter-fill-background`, `--rc-meter-suboptimal-fill-background`, and
`--rc-meter-poor-fill-background`; where custom states are supported, the host
also matches `:state(optimum)`, `:state(suboptimal)`, or `:state(poor)`. The
unfilled track defaults to the region's fill color at
`--rc-meter-track-opacity`.

Color is not the only signal: describe the value and what a threshold means in
`value-text` or with `aria-describedby`. Marks are presentational.

## Localization

Without `value-text`, the value display and unlabeled marks show the rounded
percentage of the range, formatted with `Intl.NumberFormat` for the element's
own `lang`, else `<html lang>`.
