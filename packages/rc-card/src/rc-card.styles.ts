import { css } from 'lit';

export const cardStyles = css`
  :host {
    --_rc-card-grid-template-rows: auto auto auto 1fr auto auto;
    --_rc-card-grid-template-columns: minmax(0, 1fr);
    --_rc-card-media-grid-row: auto;
    --_rc-card-media-grid-column: auto;
    --_rc-card-header-grid-row: auto;
    --_rc-card-header-grid-column: auto;
    --_rc-card-title-grid-row: auto;
    --_rc-card-title-grid-column: auto;
    --_rc-card-subtitle-grid-row: auto;
    --_rc-card-subtitle-grid-column: auto;
    --_rc-card-body-grid-row: auto;
    --_rc-card-body-grid-column: auto;
    --_rc-card-actions-grid-row: auto;
    --_rc-card-actions-grid-column: auto;
    --_rc-card-footer-grid-row: auto;
    --_rc-card-footer-grid-column: auto;

    position: relative;
    display: grid;
    grid-template-rows: var(--rc-card-grid-template-rows, var(--_rc-card-grid-template-rows));
    grid-template-columns: var(
      --rc-card-grid-template-columns,
      var(--_rc-card-grid-template-columns)
    );
    min-inline-size: 0;
    border: var(--rc-card-border, 0);
    border-radius: var(--rc-card-radius, 0);
    background: var(--rc-card-bg, Canvas);
    color: var(--rc-card-color, CanvasText);
    box-shadow: var(--rc-card-shadow, none);
    overflow: clip;
    box-sizing: border-box;
  }

  :host([orientation='horizontal']) {
    --_rc-card-grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    --_rc-card-media-grid-row: 1 / -1;
    --_rc-card-media-grid-column: 1;
    --_rc-card-header-grid-row: 1;
    --_rc-card-header-grid-column: 2;
    --_rc-card-title-grid-row: 2;
    --_rc-card-title-grid-column: 2;
    --_rc-card-subtitle-grid-row: 3;
    --_rc-card-subtitle-grid-column: 2;
    --_rc-card-body-grid-row: 4;
    --_rc-card-body-grid-column: 2;
    --_rc-card-actions-grid-row: 5;
    --_rc-card-actions-grid-column: 2;
    --_rc-card-footer-grid-row: 6;
    --_rc-card-footer-grid-column: 2;
  }

  :host([orientation='horizontal']:not([has-media])) {
    --_rc-card-grid-template-columns: minmax(0, 1fr);
    --_rc-card-header-grid-column: 1;
    --_rc-card-title-grid-column: 1;
    --_rc-card-subtitle-grid-column: 1;
    --_rc-card-body-grid-column: 1;
    --_rc-card-actions-grid-column: 1;
    --_rc-card-footer-grid-column: 1;
  }

  :host([hidden]) {
    display: none;
  }

  :host([interactive]:not([disabled])) {
    cursor: pointer;
  }

  [part='container'],
  [part='state-layer'] {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
  }

  [part='container'] {
    background: var(--rc-card-container-bg, transparent);
  }

  [part='state-layer'] {
    background: var(--rc-card-state-layer-bg, currentColor);
    opacity: 0;
    transition: opacity var(--rc-card-state-layer-duration, 150ms)
      var(--rc-card-state-layer-easing, ease);
  }

  :host([interactive]:not([disabled]):hover) [part='state-layer'] {
    opacity: var(--rc-card-hover-state-layer-opacity, 0);
  }

  :host([interactive]:not([disabled]):active) [part='state-layer'] {
    opacity: var(--rc-card-pressed-state-layer-opacity, 0);
  }

  [part='media'],
  [part='header'],
  [part='title'],
  [part='subtitle'],
  [part='body'],
  [part='actions'],
  /* The overlays and the footer stack in tree order without a z-index: the
   * container, then the state layer, then the footer above both, all over the
   * in-flow content and never above a page layer. */
  [part='footer'] {
    position: relative;
    min-inline-size: 0;
    box-sizing: border-box;
  }

  [part='media'] {
    grid-row: var(--rc-card-media-grid-row, var(--_rc-card-media-grid-row));
    grid-column: var(--rc-card-media-grid-column, var(--_rc-card-media-grid-column));
  }

  [part='header'] {
    grid-row: var(--rc-card-header-grid-row, var(--_rc-card-header-grid-row));
    grid-column: var(--rc-card-header-grid-column, var(--_rc-card-header-grid-column));
    padding-block: var(--rc-card-header-padding-block, var(--rc-card-padding-block, 0) 0);
    padding-inline: var(--rc-card-header-padding-inline, var(--rc-card-padding-inline, 0));
  }

  [part='title'] {
    grid-row: var(--rc-card-title-grid-row, var(--_rc-card-title-grid-row));
    grid-column: var(--rc-card-title-grid-column, var(--_rc-card-title-grid-column));
    padding-block: var(--rc-card-title-padding-block, var(--rc-card-padding-block, 0) 0);
    padding-inline: var(--rc-card-title-padding-inline, var(--rc-card-padding-inline, 0));
    color: var(--rc-card-title-color, inherit);
    font: var(--rc-card-title-font, inherit);
  }

  [part='subtitle'] {
    grid-row: var(--rc-card-subtitle-grid-row, var(--_rc-card-subtitle-grid-row));
    grid-column: var(--rc-card-subtitle-grid-column, var(--_rc-card-subtitle-grid-column));
    padding-block: var(--rc-card-subtitle-padding-block, 0);
    padding-inline: var(--rc-card-subtitle-padding-inline, var(--rc-card-padding-inline, 0));
    color: var(--rc-card-subtitle-color, inherit);
    font: var(--rc-card-subtitle-font, inherit);
  }

  /* The body pads its content once and spaces its children with a gap. The default slot
   * is display: contents, so each child is a grid item that keeps its own box, and text
   * nodes are padded too. */
  [part='body'] {
    grid-row: var(--rc-card-body-grid-row, var(--_rc-card-body-grid-row));
    grid-column: var(--rc-card-body-grid-column, var(--_rc-card-body-grid-column));
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: var(--rc-card-body-gap, 1em);
    min-block-size: 0;
    padding-block: var(--rc-card-body-padding-block, var(--rc-card-padding-block, 1rem));
    padding-inline: var(--rc-card-body-padding-inline, var(--rc-card-padding-inline, 1rem));
  }

  /* Set by the element while the default slot holds no elements or text. */
  [part='body'][empty] {
    display: none;
  }

  [part='actions'] {
    grid-row: var(--rc-card-actions-grid-row, var(--_rc-card-actions-grid-row));
    grid-column: var(--rc-card-actions-grid-column, var(--_rc-card-actions-grid-column));
    display: flex;
    align-items: center;
    justify-content: var(--rc-card-actions-justify, flex-end);
    gap: var(--rc-card-actions-gap, 0);
    padding-block: var(--rc-card-actions-padding-block, 0 var(--rc-card-padding-block, 0));
    padding-inline: var(--rc-card-actions-padding-inline, var(--rc-card-padding-inline, 0));
  }

  [part='footer'] {
    grid-row: var(--rc-card-footer-grid-row, var(--_rc-card-footer-grid-row));
    grid-column: var(--rc-card-footer-grid-column, var(--_rc-card-footer-grid-column));
    padding-block: var(--rc-card-footer-padding-block, 0 var(--rc-card-padding-block, 0));
    padding-inline: var(--rc-card-footer-padding-inline, var(--rc-card-padding-inline, 0));
  }

  :host(:not([has-media])) [part='media'],
  :host(:not([has-header])) [part='header'],
  :host(:not([has-title])) [part='title'],
  :host(:not([has-subtitle])) [part='subtitle'],
  :host(:not([has-actions])) [part='actions'],
  :host(:not([has-footer])) [part='footer'] {
    display: none;
  }

  ::slotted([slot='media']) {
    display: block;
    inline-size: 100%;
  }

  /* The gap spaces body children, so their UA block margins (a paragraph's 1em) don't add
   * to it. Author margins still apply. Selected through the default slot, which also takes
   * children with an explicit empty slot attribute. */
  slot:not([name])::slotted(*) {
    margin-block: 0;
  }

  @media (forced-colors: active) {
    :host {
      border-color: CanvasText;
      background: Canvas;
      color: CanvasText;
    }

    [part='state-layer'] {
      background: Highlight;
    }
  }
`;

export default cardStyles;
