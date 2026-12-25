import { css } from 'lit';

import { rcToken } from '@rcarls/rc-common';

export const barChartStyles = css`
  /*
   * The chart lays out horizontally in every writing mode; RTL runs it right to
   * left. Inside vertical text the host is an orthogonal flow that shrinks to its
   * content, so give it an inline size there.
   */
  :host {
    display: block;
    min-inline-size: 0;
    writing-mode: horizontal-tb;
  }

  :host([hidden]) {
    display: none;
  }

  .root {
    position: relative;
    display: grid;
    min-inline-size: 0;
  }

  /*
   * The SVG fills a box sized by CSS, and its viewBox follows the measured size,
   * so the drawing never sets the container's width. Label sizes live here, not on
   * the root, so the slotted table keeps the host's font.
   */
  .chart {
    position: relative;
    min-inline-size: 0;
    font-family: ${rcToken('--rc-font-family', 'inherit')};
    font-size: var(--rc-bar-chart-font-size, 0.75em);
    font-variant-numeric: tabular-nums;
    block-size: var(--rc-bar-chart-block-size, 15rem);
    border-radius: ${rcToken('--rc-radius-sm')};
  }

  .chart:focus-visible {
    outline: ${rcToken('--rc-focus-ring')};
    outline-offset: ${rcToken('--rc-focus-ring-offset')};
  }

  svg {
    position: absolute;
    inset: 0;
    display: block;
    inline-size: 100%;
    block-size: 100%;
    overflow: visible;
  }

  .grid {
    stroke: var(--rc-bar-chart-grid-color, color-mix(in srgb, currentColor 20%, transparent));
    stroke-width: 1;
    shape-rendering: crispEdges;
  }

  .baseline {
    stroke: var(--rc-bar-chart-baseline-color, color-mix(in srgb, currentColor 60%, transparent));
    stroke-width: 1;
    shape-rendering: crispEdges;
  }

  .tick {
    fill: var(--rc-bar-chart-label-color, currentColor);
  }

  .reference {
    stroke: var(--rc-bar-chart-reference-color, currentColor);
    stroke-width: 1;
    stroke-dasharray: var(--rc-bar-chart-reference-dasharray, none);
    shape-rendering: crispEdges;
  }

  .reference-label {
    fill: var(--rc-bar-chart-reference-label-color, currentColor);
  }

  .bar {
    fill: var(--rc-bar-chart-bar-color, ${rcToken('--rc-accent')});
  }

  /* A value that is still growing: a faint fill with a full-strength edge. */
  .bar.partial {
    fill-opacity: var(--rc-bar-chart-partial-opacity, 0.35);
    stroke: var(--rc-bar-chart-bar-color, ${rcToken('--rc-accent')});
    stroke-width: 1.5;
  }

  .bar.active {
    fill: var(
      --rc-bar-chart-active-bar-color,
      color-mix(in srgb, var(--rc-bar-chart-bar-color, ${rcToken('--rc-accent')}) 80%, Canvas)
    );
  }

  .hit {
    fill: transparent;
  }

  .crosshair {
    stroke: var(--rc-bar-chart-crosshair-color, color-mix(in srgb, currentColor 60%, transparent));
    stroke-width: 1;
    pointer-events: none;
  }

  /* A zero-width anchor at the bar's center keeps the tooltip centered over it. */
  .tooltip-anchor {
    position: absolute;
    inset-block-start: 0;
    display: flex;
    justify-content: center;
    inline-size: 0;
    pointer-events: none;
  }

  /* Wraps at its cap, which never exceeds the chart; the element shifts it inside. */
  .tooltip {
    display: grid;
    flex: none;
    gap: 0.125em;
    inline-size: max-content;
    max-inline-size: min(
      var(--rc-bar-chart-tooltip-max-inline-size, 16em),
      var(--_rc-bar-chart-width, 100vw)
    );
    box-sizing: border-box;
    padding-block: var(--rc-bar-chart-tooltip-padding-block, 0.5em);
    padding-inline: var(--rc-bar-chart-tooltip-padding-inline, 0.75em);
    border: var(--rc-bar-chart-tooltip-border, ${rcToken('--rc-popup-border')});
    border-radius: var(--rc-bar-chart-tooltip-radius, ${rcToken('--rc-popup-radius')});
    background: var(--rc-bar-chart-tooltip-background, ${rcToken('--rc-popup-background')});
    color: var(--rc-bar-chart-tooltip-color, ${rcToken('--rc-popup-color')});
    box-shadow: var(--rc-bar-chart-tooltip-shadow, ${rcToken('--rc-popup-shadow')});
    font-size: var(--rc-bar-chart-tooltip-font-size, 1.125em);
    overflow-wrap: anywhere;
  }

  .tooltip-value {
    font-weight: 600;
  }

  .tooltip-detail {
    color: var(--rc-bar-chart-tooltip-detail-color, inherit);
  }

  /*
   * The table stays in the accessibility tree as the chart's data, out of sight. It
   * shows below the chart while focus is inside it, such as on a link in a cell.
   */
  .table {
    margin-block-start: 0.5em;
  }

  .fallback {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (forced-colors: active) {
    .bar,
    .bar.active {
      fill: CanvasText;
    }

    .bar.partial {
      fill: Canvas;
      stroke: CanvasText;
    }

    .bar.active {
      fill: Highlight;
    }

    .grid,
    .baseline,
    .reference,
    .crosshair {
      stroke: CanvasText;
    }

    .tick,
    .reference-label {
      fill: CanvasText;
    }

    .tooltip {
      border: 1px solid CanvasText;
    }
  }
`;

export default barChartStyles;
