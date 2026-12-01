---
'@rcarls/rc-theme-material': minor
'@rcarls/rc-theme-substrate': minor
'@rcarls/rc-theme-tailwind': minor
'@rcarls/rc-theme-win31': minor
---

Adds a `.rc-description-list` CSS-only recipe for a native `<dl>` to every theme's
`css-components.css`, also importable as `css-components/description-list.css`. Terms sit
above their values, and items grouped in a `<div>` tile into columns.
`.rc-description-list--inline` sets terms and values side by side in two aligned columns,
and `.rc-description-list--dense` tightens the rows and type. Long terms and values wrap
within their columns. The `--rc-description-list-row-gap`, `--rc-description-list-column-gap`,
`--rc-description-list-item-min-inline-size`, and
`--rc-description-list-term-max-inline-size` tokens adjust the spacing and columns.
