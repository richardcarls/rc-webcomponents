import './components.js';

const { document, customElements, requestAnimationFrame, FormData } = globalThis;
const { body } = document;
const tags = body.dataset.tags.split(' ');
const find = (selector) => document.querySelector(selector);
const form = find('form');
const host = find(tags[0]);
const native = find('select,textarea,input');
const output = find('output');
const error = find('#error');
let submitted;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  submitted = Object.fromEntries(new FormData(form));
});

form.addEventListener(
  'invalid',
  (event) => {
    if (error) {
      event.preventDefault();
      error.textContent = 'Name required';
      event.target.focus();
    }
  },
  true,
);

form.addEventListener('input', () => {
  if (error) {
    error.textContent = '';
  }
});

find('#launch')?.addEventListener('click', () => host.showModal());
find('#close')?.addEventListener('click', () => host.close());
find('#notify')?.addEventListener('click', () => host.show('Draft saved'));

find('[data-result]')?.addEventListener('click', (event) => {
  output.value = event.currentTarget.dataset.result;
});

await Promise.all(tags.map((tag) => customElements.whenDefined(tag)));
await Promise.all(tags.map((tag) => find(tag).updateComplete));

// Keep the observation available in the page DOM for isolated WebDriver realms.
// Never synthesize speech from these fields.
function observe() {
  const root = host.matches('rc-listbox') ? document : (host.shadowRoot ?? document);
  const owner = root.querySelector('[aria-activedescendant]') ?? host;
  const id = owner.getAttribute('aria-activedescendant');
  const options = [...root.querySelectorAll('[role=option]')].filter(
    (node) => node.getClientRects().length,
  );
  const text = (node) => node.innerText.trim();
  const focused = document.activeElement;
  // Read the message from the live region itself. Reader speech is checked separately.
  const feedback = host.matches('rc-snackbar')
    ? root.querySelector('[role="status"] [part~="message"]')
    : find('#error[role="alert"]');
  const observation = JSON.stringify({
    focus: focused.id || focused.localName,
    feedback: feedback?.textContent.trim(),
    trigger:
      focused === host && host.shadowRoot?.activeElement?.getAttribute('aria-expanded') === 'false',
    open: find('dialog,details')?.open ?? host.open,
    inputText: root.querySelector('input[role="combobox"]')?.value,
    value: native?.value ?? host.value,
    checked: native?.checked,
    valid: native?.validity.valid,
    active: id ? root.getElementById(id)?.innerText.trim() : undefined,
    options: options.map(text),
    selected: options.filter((node) => node.getAttribute('aria-selected') === 'true').map(text),
    outcome: output?.value,
    submitted,
  });

  if (body.dataset.observation !== observation) {
    body.dataset.observation = observation;
  }

  requestAnimationFrame(observe);
}

observe();
body.dataset.ready = body.dataset.case;
