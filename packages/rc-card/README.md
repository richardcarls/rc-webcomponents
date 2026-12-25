# @rcarls/rc-card

Design-system-neutral vertical and horizontal card shell with structural slots and parts.

```html
<rc-card interactive action-target="recipe-link">
  <img slot="media" src="recipe.jpg" alt="" />
  <a id="recipe-link" slot="title" href="/recipes/pie">Apple pie</a>
  <p>Flaky crust, bright apples.</p>
</rc-card>
```

The host owns structure and layout, including one `rem` of default body padding
around all body content and a `1em` gap between body children
(`--rc-card-body-gap`). Body children keep their own boxes, so a child's
background or border sits inside the padding. An empty body takes no space.
Authors provide native anchors or buttons for semantics and keyboard access.

Set `orientation="horizontal"` for a two-column card with a two-fifths media
column. Every structural row and column remains configurable through the
component's public grid custom properties.
