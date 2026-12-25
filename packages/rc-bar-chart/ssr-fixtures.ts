import type { SsrFixtures } from '../../test-helpers/ssr-fixtures.js';

/** Server-render hydration fixtures; see test-helpers/ssr-fixtures.ts. */
export default {
  'rc-bar-chart': {
    markup:
      '<rc-bar-chart><table><caption>Daily requests</caption>' +
      '<thead><tr><th>Day</th><th>Requests</th></tr></thead><tbody>' +
      '<tr><th scope="row">Mon</th><td><data value="1200">1,200</data></td></tr>' +
      '<tr data-rc-partial><th scope="row">Tue</th><td><data value="800">800</data></td></tr>' +
      '</tbody></table><datalist><option value="1000" label="Limit"></option></datalist></rc-bar-chart>',
  },
} satisfies SsrFixtures;
