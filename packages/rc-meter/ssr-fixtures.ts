import type { SsrFixtures } from '../../test-helpers/ssr-fixtures.js';

/** Server-render hydration fixtures; see test-helpers/ssr-fixtures.ts. */
export default {
  'rc-meter': {
    // Deliberately distinct values exercise host control after an HTML morph.
    markup:
      '<rc-meter value="70" value-text="70 units used"><meter value="60" max="100" high="80" optimum="0" aria-label="Quota" aria-valuetext="60 units used"></meter>' +
      '<datalist><option value="50" label="50%"></option><option value="80" label="80%"></option></datalist></rc-meter>',
  },
} satisfies SsrFixtures;
