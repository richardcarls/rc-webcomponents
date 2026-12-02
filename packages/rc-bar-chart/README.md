# @rcarls/rc-bar-chart

Native `<table>` enhancer that draws one series as a column chart with value
ticks, labeled reference lines, partial values, and a keyboard-readable
tooltip.

Docs: [https://richardcarls.github.io/rc-webcomponents/components/rc-bar-chart](https://richardcarls.github.io/rc-webcomponents/components/rc-bar-chart).

## Usage

`rc-bar-chart` draws a direct-child `<table>`. Each body row is one bar: the
first cell names the category, the second holds the value, and further cells
are details shown with the bar. Put formatted values in a `<data>` element so
the chart reads the number and shows your text. A row with `data-rc-partial`
draws as a partial value, and a row without a value leaves a gap. A
direct-child `<datalist>` adds labeled reference lines.

```html
<rc-bar-chart max="2000">
  <table>
    <caption>
      Daily requests
    </caption>
    <thead>
      <tr>
        <th>Day</th>
        <th>Requests</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">Nov 30</th>
        <td><data value="1669">1,669</data></td>
        <td>Normal</td>
      </tr>
      <tr>
        <th scope="row">Dec 1</th>
        <td><data value="2165">2,165</data></td>
        <td>Over limit</td>
      </tr>
      <tr data-rc-partial>
        <th scope="row">Dec 2</th>
        <td><data value="869">869</data></td>
        <td>Normal</td>
      </tr>
    </tbody>
  </table>
  <datalist>
    <option value="1500" label="Limit"></option>
  </datalist>
</rc-bar-chart>
```

The table is the data and stays the accessible version of the chart: it
renders as a table before upgrade and on the server, and stays in the
accessibility tree, visually hidden, after. The chart takes focus; the arrow
keys read each bar aloud, Home and End jump to the ends, and Escape clears the
reading.

See the docs page for the full attribute, custom property, and part reference.
