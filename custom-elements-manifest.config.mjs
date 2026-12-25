import { computedAttributesPlugin } from './scripts/cem-attributes.mjs';
import { cssPropertiesPlugin } from './scripts/cem-css-properties.mjs';

export default {
  globs: ['packages/*/src/*.ts'],
  exclude: [
    '**/*.test.ts',
    '**/*.styles.ts',
    'packages/rc-textarea/src/blots.ts',
    'packages/rc-common/src/*.ts',
    'packages/rc-webcomponents/src/*.ts',
  ],
  litelement: true,
  outdir: 'dist',
  plugins: [cssPropertiesPlugin(), computedAttributesPlugin()],
};
