import './components.js';

const { document, customElements, requestAnimationFrame, FormData } = globalThis;
const { body } = document;
const tags = body.dataset.tags.split(' ').filter(Boolean);
const find = (selector) => document.querySelector(selector);
const form = find('form');
const plain = body.dataset.case === 'message-plain';
const plainFilter = body.dataset.case.startsWith('filter-plain');
const host = plain ? find('#editor') : plainFilter ? find('#trigger') : find(tags[0]);
const native = plainFilter ? find('input[type=hidden]') : find('select,textarea,input');
const output = find('output');
const error = find('#error');
let submitted;

// Confirm a submission the way a page would, so a person can hear it too.
const sent = document.createElement('p');

sent.setAttribute('role', 'status');
form.after(sent);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  submitted = Object.fromEntries(new FormData(form));
  sent.textContent = 'Form sent';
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
  if (plain) {
    // Mirror the plain editing surface for the same form submission check.
    native.value = host.textContent;
  }

  if (error) {
    error.textContent = '';
  }
});

if (body.dataset.case === 'filter-plain-typed') {
  // Submit what the keyboard entered without writing to the visible field.
  host.addEventListener('input', () => {
    native.value = host.value.toLowerCase();
  });
}

if (plainFilter) {
  host.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter') {
      event.preventDefault();
    }

    if (
      event.key === 'Enter' &&
      !event.altKey &&
      !event.repeat &&
      host.value.toLowerCase() === 'ban'
    ) {
      host.value = 'Banana';
      native.value = 'banana';
    }
  });
}

find('#launch')?.addEventListener('click', () => host.showModal());
find('#close')?.addEventListener('click', () => host.close());
find('#notify')?.addEventListener('click', () => host.show('Draft saved'));

// The component reports the sort and leaves the rows to its consumer.
host.addEventListener('rc-data-table-sort', ({ detail }) => {
  const table = host.querySelector('table');
  const column = table.querySelector(`th[data-rc-sort-key="${detail.key}"]`).cellIndex;
  const sign = detail.direction === 'ascending' ? 1 : -1;
  const text = (row) => row.cells[column].textContent;

  table.tBodies[0].append(
    ...[...table.tBodies[0].rows].sort(
      (a, b) => sign * text(a).localeCompare(text(b), 'en', { numeric: true }),
    ),
  );
});

find('[data-result]')?.addEventListener('click', (event) => {
  // Following a link would change the address that identifies the fixture.
  event.preventDefault();
  output.value = event.currentTarget.dataset.result;
});

await Promise.all(tags.map((tag) => customElements.whenDefined(tag)));
await Promise.all(tags.map((tag) => find(tag).updateComplete));

// Keep a cumulative trace so the runner can compare consecutive observations
// without clearing the page or issuing another command between presses.
const traceFocus = [
  'list-choice',
  'live-save',
  'fruit-dialog',
  'dialog-return',
  'message',
  'message-plain',
  'pickup',
].includes(body.dataset.case);
const filter = body.dataset.case.startsWith('filter-fruit')
  ? host.shadowRoot.querySelector('input[role="combobox"]')
  : plainFilter
    ? host
    : null;

const editField = filter ?? find('#message');
const editor = plain ? host : host.shadowRoot?.querySelector('#editor[contenteditable]');
const disclosure = find('details');
const events = editField || traceFocus || body.dataset.case === 'file-menu' ? [] : undefined;
const identify = (node) => node?.id || node?.localName;

// The synthetic editor uses one line. Measure UTF-16 offsets in the
// captured text, including when the range starts on an element boundary.
function offsets(range) {
  if (!range || !editor.contains(range.startContainer) || !editor.contains(range.endContainer)) {
    return null;
  }

  const prefix = document.createRange();

  prefix.selectNodeContents(editor);
  prefix.setEnd(range.startContainer, range.startOffset);

  const start = prefix.toString().length;

  prefix.setEnd(range.endContainer, range.endOffset);

  return [start, prefix.toString().length];
}

function editorState(event) {
  const root = editor.getRootNode();
  const selection = root.getSelection?.() ?? document.getSelection();
  const current = selection?.rangeCount ? selection.getRangeAt(0) : null;
  const selected =
    offsets(current) ??
    offsets(document.getSelection()?.getComposedRanges?.({ shadowRoots: plain ? [] : [root] })[0]);

  return {
    text: editor.textContent,
    selected,
    targets: event?.getTargetRanges?.().map(offsets),
  };
}

function cursor() {
  let focus = document.activeElement;

  while (focus?.shadowRoot?.activeElement) {
    focus = focus.shadowRoot.activeElement;
  }

  const id = focus?.getAttribute('aria-activedescendant');

  return {
    pageFocused: document.hasFocus(),
    focus: identify(focus),
    active: id ? focus.getRootNode().getElementById(id)?.textContent.trim() : undefined,
    open: disclosure?.open ?? host.open,
  };
}

if (events) {
  const record = (event) => {
    if (
      !editField &&
      !disclosure &&
      event.type.startsWith('key') &&
      !['Enter', 'ArrowDown', 'Tab', 'Escape'].includes(event.key)
    ) {
      return;
    }

    events.push({
      // Preserve dispatch order. A delayed keyup can carry a timestamp
      // earlier than the keydowns already seen by this listener.
      at: Math.round(event.timeStamp),
      received: Math.round(globalThis.performance.now()),
      // TalkBack logcat timestamps use the device's epoch clock.
      epochMs: Date.now(),
      type: event.type,
      key: event.key,
      repeat: event.repeat,
      alt: event.altKey,
      ctrl: event.ctrlKey,
      shift: event.shiftKey,
      meta: event.metaKey,
      trusted: event.isTrusted,
      target: identify(event.composedPath()[0]),
      related: identify(event.relatedTarget),
      submitter: identify(event.submitter),
      oldState: event.oldState,
      newState: event.newState,
      editor: editor ? editorState(event) : undefined,
      ...(editField && {
        inputType: event.inputType,
        data: event.data,
        composing: event.isComposing,
        value: editField.value,
        selectionStart: filter?.selectionStart,
        selectionEnd: filter?.selectionEnd,
      }),
      ...cursor(),
    });
  };

  const types = ['keydown', 'keyup', 'click'];

  if (traceFocus) {
    types.push('focusin', 'focusout', 'submit');
  }

  if (disclosure) {
    types.push('toggle');
  }

  if (editField) {
    // Capture the native edit before the component handles it.
    types.push(
      'focus',
      'blur',
      'compositionstart',
      'compositionupdate',
      'compositionend',
      'beforeinput',
      'input',
    );
  }

  for (const type of types) {
    // Listen above the textarea host to see the previous target, the
    // shadow editor's composed events and the light DOM submit button.
    (filter ?? globalThis).addEventListener(type, record, { capture: true, passive: true });
  }
}

// Record text changes in batches to correlate accessibility announcements
// with editor DOM replacement. Text belongs to the synthetic fixture only.
const mutations = editor ? [] : undefined;

if (editor) {
  const observer = new globalThis.MutationObserver((records) => {
    mutations.push({
      epochMs: Date.now(),
      editor: editorState(),
      value: editField.value,
      changes: records.map((record) => ({
        type: record.type,
        oldValue: record.oldValue,
        added: Array.from(record.addedNodes, (node) => node.textContent),
        removed: Array.from(record.removedNodes, (node) => node.textContent),
      })),
    });
  });

  observer.observe(editor, {
    subtree: true,
    childList: true,
    characterData: true,
    characterDataOldValue: true,
  });
}

// A viewport resize is a clue about keyboard visibility, not a readiness check.
const viewport = editField && globalThis.visualViewport;
const heights = viewport ? [] : undefined;

if (viewport) {
  const sample = () => heights.push({ epochMs: Date.now(), height: viewport.height });

  sample();
  viewport.addEventListener('resize', sample, { passive: true });
}

// Keep the observation available in the page DOM for isolated WebDriver realms.
// Never synthesize speech from these fields.
function observe() {
  // The menu and its active descendant both live in the author's light DOM.
  const root = host.matches('rc-listbox, rc-menu-button')
    ? document
    : (host.shadowRoot ?? document);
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
    : find('#error');
  const sortedBy = find('th[aria-sort]') ?? undefined;
  const observation = JSON.stringify({
    focus: focused.id || focused.localName,
    trace: events && {
      ...cursor(),
      events,
      heights,
      mutations,
      editor: editor ? editorState() : undefined,
    },
    feedback: feedback?.textContent.trim(),
    trigger:
      focused === host &&
      (plainFilter || host.shadowRoot?.activeElement?.getAttribute('aria-expanded') === 'false'),
    open: find('dialog,details')?.open ?? host.open,
    inputText: filter?.value ?? root.querySelector('input[role="combobox"]')?.value,
    value: native?.value ?? host.value,
    checked: native?.checked,
    valid: native?.validity.valid,
    active: id ? root.getElementById(id)?.innerText.trim() : undefined,
    options: options.map(text),
    selected: options.filter((node) => node.getAttribute('aria-selected') === 'true').map(text),
    sorted: sortedBy && `${sortedBy.dataset.rcSortKey} ${sortedBy.getAttribute('aria-sort')}`,
    rows: host.matches('rc-data-table')
      ? [...host.querySelectorAll('tbody th')].map(text)
      : undefined,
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
