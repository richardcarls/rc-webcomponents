# @rcarls/rc-accordion

Accordion coordinator for child native `<details>` panels with single- or multiple-open
behavior, following the [WAI-ARIA Accordion pattern][readme-reference-1].

## Usage

```js
import '@rcarls/rc-accordion/define';
```

```html
<rc-accordion>
  <details>
    <summary>Ingredients</summary>
    <p>Flour and salt.</p>
  </details>
  <details>
    <summary>Method</summary>
    <p>Mix and bake.</p>
  </details>
</rc-accordion>
```

Docs: [rc-accordion documentation][readme-reference-2].

Wrap a panel in [`rc-disclosure`][disclosure] to open it from a fragment link.

[disclosure]: https://richardcarls.github.io/rc-webcomponents/components/rc-disclosure
[readme-reference-1]: https://www.w3.org/WAI/ARIA/apg/patterns/accordion/
[readme-reference-2]: https://richardcarls.github.io/rc-webcomponents/components/rc-accordion
