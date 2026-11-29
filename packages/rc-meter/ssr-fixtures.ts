import type { SsrFixtures } from '../../test-helpers/ssr-fixtures.js';

/** Server-render hydration fixtures; see test-helpers/ssr-fixtures.ts. */
export default {
  'rc-meter': {
    markup:
      '<rc-meter><meter value="70" max="100" high="80" optimum="0" aria-label="Quota"></meter>' +
      '<datalist><option value="50" label="50%"></option><option value="80" label="80%"></option></datalist></rc-meter>',
  },
} satisfies SsrFixtures;
