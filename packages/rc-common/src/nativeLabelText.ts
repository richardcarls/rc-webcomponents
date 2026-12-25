/** A native control that `<label>` elements can name. */
export type LabelableControl =
  | HTMLInputElement
  | HTMLSelectElement
  | HTMLTextAreaElement
  | HTMLButtonElement
  | HTMLOutputElement
  | HTMLMeterElement
  | HTMLProgressElement;

/**
 * Returns the text that names a native control, for copying onto a shadow-DOM
 * surface that stands in for it: the control's `aria-label`, else the joined
 * text of its `<label>` elements. The label text leaves out the control's own
 * subtree, `aria-hidden="true"` content, and `$exclude`'s subtree when given, such
 * as a wrapper host whose other light-DOM children are not part of the label.
 * Returns `undefined` when neither names it.
 *
 * An ID reference cannot cross into a shadow root, so a stand-in surface copies
 * the text as its own `aria-label` instead of pointing `aria-labelledby` at the
 * light-DOM label.
 */
export function nativeLabelText(
  $control?: LabelableControl | null,
  $exclude?: Node | null,
): string | undefined {
  if (!$control) {
    return undefined;
  }

  const ariaLabel = $control.getAttribute('aria-label')?.trim();

  if (ariaLabel) {
    return ariaLabel;
  }

  const labelText = Array.from($control.labels ?? [])
    .map(($label) => textOutside($label, [$control, $exclude]).trim())
    .filter(Boolean)
    .join(' ');

  return labelText || undefined;
}

/** Omits excluded subtrees and hidden content without modifying the author's DOM. */
function textOutside($node: Node, $excluded: readonly (Node | null | undefined)[]): string {
  if ($excluded.includes($node)) {
    return '';
  }

  if ($node.nodeType === 3) {
    return $node.textContent ?? '';
  }

  if ($node instanceof Element && $node.getAttribute('aria-hidden') === 'true') {
    return '';
  }

  return Array.from($node.childNodes, ($child) => textOutside($child, $excluded)).join('');
}
