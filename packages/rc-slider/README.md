# @rcarls/rc-slider

Single-thumb slider backed by a native `<input type="range">` with custom track
and value display hooks, following the [WAI-ARIA Slider pattern][slider-pattern].

Docs: [https://richardcarls.github.io/rc-webcomponents/components/rc-slider](https://richardcarls.github.io/rc-webcomponents/components/rc-slider).

## Styling Hooks

`rc-slider` progressively enhances a direct child `<input type="range">`. The
input remains consumer-owned light DOM for native form participation and direct
consumer styling, while the component renders its track and value display in
shadow DOM.

Consumers can decorate the track with a real named slot:

```html
<rc-slider>
  <span slot="track-background" class="threshold-bands"></span>
  <input type="range" min="0" max="100" value="40" />
</rc-slider>
```

The component exposes `root`, `control`, `track`, `progress`, and
`value-display` CSS parts. Style states through the reflected host attributes,
such as `rc-slider[disabled]::part(root)`.

Native input styling stays with the consumer:

```css
rc-slider > input[type='range'] {
  appearance: auto;
}
```

Set `min`, `max`, and `step` on the native range to preserve its behavior before upgrade.
Explicit host constraints override the native settings after upgrade. An uncanceled
form reset restores the native default silently. Assign the host's `value` again if
your application needs to reassert an application-owned value after reset.

[slider-pattern]: https://www.w3.org/WAI/ARIA/apg/patterns/slider/
