import assert from 'node:assert/strict';
import { test } from 'node:test';

import { coverage, read } from './coverage.mjs';

const manifest = read('../../dist/custom-elements.json');
const scenarios = read('scenarios.json');
const manual = read('manual.json');

test('public declarations have either executable scenarios or explicit manual tasks', () => {
  const rows = coverage(manifest, scenarios, manual);

  assert.ok(rows.some((row) => row.tag === 'rc-menu' && row.scenario === 'file-menu'));
  assert.ok(rows.every((row) => row.scenario !== 'manual' || row.reason));
});

test('a newly exported element needs its own coverage decision', () => {
  const extra = { declarations: [{ tagName: 'rc-new-element' }] };

  assert.throws(
    () => coverage({ modules: [...manifest.modules, extra] }, scenarios, manual),
    /rc-new-element/,
  );
});

test('file-menu checks the settled cursor even if speech names an intermediate item', () => {
  const item = scenarios.find(({ name }) => name === 'file-menu');

  for (const [key, active] of [
    ['Enter', 'New'],
    ['ArrowDown', 'Open file'],
  ]) {
    const step = item.steps.indexOf(key) + 1;
    const check = item.assertions.find((a) => a.step === step);

    assert.equal(check.speech, active);
    assert.deepEqual(check.state, { open: true, focus: 'rc-menu', active });
  }
});

test('list-choice distinguishes an active option from a committed selection', () => {
  const { assertions } = scenarios.find(({ name }) => name === 'list-choice');
  const tab = assertions.find((a) => a.step === 1);
  const arrow = assertions.find((a) => a.step === 2);

  assert.equal(tab.speech, 'Apple');
  assert.deepEqual(tab.state, { focus: 'rc-listbox', active: 'Apple', selected: [], value: '' });
  assert.equal(arrow.speech, 'Banana');

  assert.deepEqual(arrow.state, {
    focus: 'rc-listbox',
    active: 'Banana',
    selected: ['Banana'],
    value: 'banana',
  });
});

test('live-save requires button focus before activation and both feedback and speech after', () => {
  const { assertions } = scenarios.find(({ name }) => name === 'live-save');
  const tab = assertions.find((a) => a.step === 1);
  const enter = assertions.find((a) => a.step === 2);

  assert.equal(tab.speech, 'Save draft');
  assert.deepEqual(tab.state, { focus: 'notify', open: false, feedback: '' });
  assert.equal(enter.speech, 'Draft saved');
  assert.deepEqual(enter.state, { focus: 'notify', open: true, feedback: 'Draft saved' });
});

test('required-name moves from the field to submit and back on failed validation', () => {
  const { assertions, steps } = scenarios.find(({ name }) => name === 'required-name');

  assert.deepEqual(steps.slice(0, 3), ['Tab~Guest name', 'Tab~Send form', 'Enter']);

  assert.deepEqual(
    assertions.slice(0, 3).map(({ step, speech, state }) => [step, speech, state.focus]),
    [
      [1, 'Guest name', 'name'],
      [2, 'Send form', 'send'],
      [3, 'Name required', 'name'],
    ],
  );
});

test('filter-fruit checks for an unintended selection before Control+A can mask it', () => {
  const item = scenarios.find(({ name }) => name === 'filter-fruit');
  const activation = item.steps.indexOf('Alt+Enter') + 1;

  assert.equal(item.steps[activation], 'Control+a');

  assert.deepEqual(item.assertions.find((a) => a.step === activation)?.state, {
    open: true,
    inputText: '',
    value: '',
  });
});

test('filter-fruit requires the label and committed option even when collapse feedback varies', () => {
  const item = scenarios.find(({ name }) => name === 'filter-fruit');
  const speech = (step) => item.assertions.find((a) => a.step === step)?.speech;

  assert.deepEqual(speech(1), { words: ['Fruit'], optional: ['collapsed'] });

  assert.deepEqual(speech(item.steps.indexOf('Enter') + 1), {
    words: ['Banana'],
    optional: ['collapsed'],
  });
});

test('filter-fruit rejects any field value except Banana on Enter', () => {
  const item = scenarios.find(({ name }) => name === 'filter-fruit');
  const commit = item.assertions.find(({ step }) => item.steps[step - 1] === 'Enter');
  const stale = new RegExp(commit.forbid, 'i');

  assert.match('collapsed, Editing, Banana, Edit box, ban, Fruit', stale);
  assert.match('collapsed, Editing, Banana, Edit box, b, Fruit', stale);
  assert.match('Banana. Edit box. Ban. Fruit', stale);
  assert.match('Edit box, Apple, Fruit', stale);
  assert.match('Edit box, Banana split, Fruit', stale);
  assert.match('Edit box. Banana-b. Fruit', stale);
  assert.doesNotMatch('collapsed, Editing, Banana, Edit box, Banana, Fruit', stale);
  assert.doesNotMatch('Edit box. BANANA . Fruit', stale);
  assert.doesNotMatch('Banana replaced ban, Banana', stale);
  assert.doesNotMatch('collapsed, Edit box, Fruit', stale);
});

test('filter-fruit applies the same check to late speech after Enter', () => {
  const item = scenarios.find(({ name }) => name === 'filter-fruit');
  const enter = item.steps.indexOf('Enter') + 1;
  const forbid = (step) => item.assertions.find((a) => a.step === step)?.forbid;

  // Speech settles after 1.5 s of quiet, so a delayed description can
  // land in the next step's window.
  assert.ok(forbid(enter));
  assert.equal(forbid(enter + 1), forbid(enter));
});

test('steps can differ per browser, but every list needs each asserted step', () => {
  const { steps } = scenarios[0];
  const withSteps = (value) =>
    coverage(manifest, [{ ...scenarios[0], steps: value }, ...scenarios.slice(1)], manual);

  withSteps({ default: steps, firefox: steps });
  assert.throws(() => withSteps({}), /Invalid/);
  assert.throws(() => withSteps({ default: steps, firefox: [] }), /Invalid/);
  assert.throws(() => withSteps({ default: steps, firefox: steps.slice(0, 1) }), /Unknown step/);
});

test('reject stale tags, unreasoned manual tasks, duplicate cases and missing speech', () => {
  const invalid = (overrides) =>
    coverage(manifest, [{ ...scenarios[0], ...overrides }, ...scenarios.slice(1)], manual);

  assert.throws(() => invalid({ tags: ['rc-obsolete'] }), /Unmatched/);
  assert.throws(() => invalid({ name: scenarios[1].name }), /Invalid/);
  assert.throws(() => invalid({ assertions: [{ step: 1, state: { open: true } }] }), /Invalid/);
  assert.throws(() => coverage(manifest, scenarios, [{ ...manual[0], reason: '' }]), /reason/);
});
