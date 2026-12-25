import { RCMeter } from './index.js';

customElements.get('rc-meter') || customElements.define('rc-meter', RCMeter);

export * from './index.js';
