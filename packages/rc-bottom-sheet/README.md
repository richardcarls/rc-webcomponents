# `@rcarls/rc-bottom-sheet`

Modal bottom-sheet wrapper for a native `<dialog>`.

Docs: [https://richardcarls.github.io/rc-webcomponents/components/rc-bottom-sheet](https://richardcarls.github.io/rc-webcomponents/components/rc-bottom-sheet).

## Installation

```bash
npm install @rcarls/rc-bottom-sheet
```

```bash
yarn add @rcarls/rc-bottom-sheet
```

```js
import '@rcarls/rc-bottom-sheet/define';
```

## Usage

Place a `<dialog>` element directly inside `<rc-bottom-sheet>`. The inner dialog
must have `aria-labelledby` or `aria-label`.

```html
<button id="open-filters" type="button" aria-haspopup="dialog">Filters</button>
<rc-bottom-sheet id="filters" snap-points="40dvh 70dvh 100dvh">
  <dialog aria-label="Filter recipes">
    <button type="button" data-rc-bottom-sheet-handle aria-label="Resize sheet"></button>
    <form method="dialog">
      <button value="close">Done</button>
    </form>
  </dialog>
</rc-bottom-sheet>

<script type="module">
  document.querySelector('#open-filters').onclick = () =>
    document.querySelector('#filters').showModal();
</script>
```

`rc-bottom-sheet` inherits `rc-dialog` methods and events, including
`showModal()`, `show()`, `close()`, `requestClose()`, `rc-dialog-toggle`, and
`rc-dialog-request-close`. It defaults to `closed-by="any"` light dismiss, vertical top-origin
resize, downward swipe-dismiss, and fixed positioning at the viewport's bottom
edge. Add an optional
`[data-rc-bottom-sheet-handle]` element inside the dialog for an authored
handle. Handles without a theme use the same centered 32 by 4 pixel pill
geometry as the splitter-style drag indicator inside a full-width, 48 pixel-high pointer
target. Keep a direct-child handle at the top of the dialog so that target
starts at the sheet's draggable edge; when authoring custom dialog padding,
leave its block-start padding at zero.

A handle can also hold the sheet's title, which widens the drag target to the
whole header. Set `--rc-bottom-sheet-handle-offset` to a length, such as
`0.75rem`, to keep the indicator in its own row at the top of the handle, and
pad the title below it.

For an embedded non-modal sheet, place the component in a positioned container,
set `--rc-bottom-sheet-position: absolute`, and open it with `show()`. The sheet
then docks to that container's block-end edge instead of the viewport.

Add `persistent` for a standard bottom sheet that stays on screen, such as a
peek that expands into details. Its lowest snap point is the collapsed state:
the sheet shows there while its inner `<dialog>` stays closed, so it never
captures Escape or the system back button. Above that point the sheet is
expanded, its `<dialog>` is open (always non-modal), and a close request that
`closed-by` allows collapses it instead of closing it, firing
`rc-bottom-sheet-snap` with the `close-request` trigger. `requestClose()` and a
swipe dismiss collapse it too. Each fires the cancelable
`rc-dialog-request-close` first, and a canceled swipe returns the sheet to its
snap point. `close()` or `open = false` hides the sheet; without `snap-points`
there is nothing to collapse to, so close requests close it as usual.

```html
<rc-bottom-sheet persistent closed-by="closerequest" snap-points="144px 62dvh">
  <dialog aria-label="Nutrition">
    <button type="button" data-rc-bottom-sheet-handle aria-label="Resize sheet"></button>
  </dialog>
</rc-bottom-sheet>

<script type="module">
  const sheet = document.querySelector('rc-bottom-sheet');

  sheet.open = true;
  sheet.snapTo(0, 'instant');
</script>
```

Set `resize="none"` to hold the sheet at its current snap point, for example
while it has nothing more to reveal. The option is reactive, so restoring
`resize="vertical"` re-enables dragging between snap points.

The sheet stays docked at its block-end edge: snapping sets only its height,
and its position is left to CSS. A software keyboard that resizes the viewport
(`interactive-widget=resizes-content`) re-applies the current snap point above
the keyboard. When a field inside the sheet takes focus, the sheet scrolls it
into view within its own scroll containers, and grows past its snap height and
maximum block size only when scrolling cannot reveal it, returning to its snap
point once focus leaves the sheet.

List `snap-points` as CSS heights in ascending order. Any length works,
including `calc()`, `var()`, and container query units; each is resolved inside
the sheet when a snap applies, so a custom property the page animates is read at
its current value. Percentages are of the viewport height. Slow drag releases
settle at the nearest point; a swipe at `swipe-velocity` or faster settles at
the next point beyond the release in its direction. A short swipe from collapsed
can stop at half-expanded; a longer swipe released past that point can reach
expanded. Settling animates unless the user prefers reduced motion.
`rc-bottom-sheet-resize-start` fires as an interactive resize begins,
before the sheet geometry changes, so consumers can prepare content that the
drag will reveal.

Call `snapTo(index)` to move programmatically. The
`rc-bottom-sheet-snap` event fires after the sheet has settled and reports the
selected `index`, effective target `height` after CSS size constraints, and
whether the trigger was a drag, handle activation, or API call.

Activating the handle without dragging it (a click, tap, Enter, or Space) moves
the sheet to the next snap point, continuing in the direction it last moved and
turning back at the first or last point. Call `preventDefault()` in a click
listener on the handle to step the sheet yourself instead. `nextActivationIndex`
reports where the next activation goes, for labeling the handle.

A single snap point pairs with the sheet's natural height (content height capped
by its CSS block-size limits) as a second stop, so a peek can expand to fit.
Without snap points, a drag resizes freely. Interrupted animations do not emit
a stale event. Constrained targets remain docked to the same block-end edge.

Set `--rc-bottom-sheet-snap-duration` and
`--rc-bottom-sheet-snap-easing` on the dialog to customize its settle motion.
Themes can map these to their own spatial motion tokens; reduced motion still
settles instantly.
