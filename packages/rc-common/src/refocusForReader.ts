/** Options for {@link refocusForReader}. */
export interface RefocusForReaderOptions {
  /** Read just before focus returns; `false` leaves it alone, such as after a reopen. */
  allowed?: () => boolean;
  /** Called once focus has returned or been left alone. */
  settled?: () => void;
}

/**
 * Brings a touch screen reader back to `$target`, which already has focus.
 *
 * TalkBack keeps its own position, and moves it when focus changes. When the content it was
 * reading disappears while focus stays put, it falls to an unnamed container. A blur, then focus
 * two frames later, gives it a change to follow; a refocus in the same task is merged away.
 *
 * Does nothing, and returns `false`, when `$target` isn't focused. Listeners see the `blur` and
 * `focus` pair, so ignore them until `settled` where they would open or close something.
 */
export function refocusForReader(
  $target: HTMLElement,
  options: RefocusForReaderOptions = {},
): boolean {
  if (($target.getRootNode() as Document | ShadowRoot).activeElement !== $target) {
    return false;
  }

  $target.blur();

  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      // Leave focus alone if the user moved it meanwhile.
      const { activeElement, body } = $target.ownerDocument;

      if (
        $target.isConnected &&
        (!activeElement || activeElement === body) &&
        options.allowed?.() !== false
      ) {
        $target.focus({ preventScroll: true });
      }

      options.settled?.();
    }),
  );

  return true;
}
