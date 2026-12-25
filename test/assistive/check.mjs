import { strict as assert } from 'node:assert';
import { once } from 'node:events';
import { chromium } from 'playwright';

import { fixtures, serve } from './build.mjs';

const { identity, scenarios } = await fixtures();
const browser = await chromium.launch();
const server = serve(scenarios, 0);
const failures = [];

// The desktop equivalent establishes that capture sees the actual key
// target and virtual cursor before the component handles the key.
const traced = {
  'dialog-return': {
    step: 2,
    key: 'Enter',
    target: 'launch',
    initiallyOpen: false,
    fromTab: true,
    focus: 'close',
  },
  'file-menu': {
    step: 2,
    key: 'Enter',
    target: 'file',
    initiallyOpen: false,
    focus: 'rc-menu',
    active: 'New',
  },
  'fruit-dialog': {
    step: 3,
    key: 'ArrowDown',
    target: 'dialog-listbox',
    before: 'Apple',
    initiallyOpen: true,
    focus: 'dialog-listbox',
    active: 'Banana',
  },
  'list-choice': {
    step: 2,
    key: 'ArrowDown',
    target: 'rc-listbox',
    before: 'Apple',
    fromTab: true,
    focus: 'rc-listbox',
    active: 'Banana',
  },
  'live-save': {
    step: 2,
    key: 'Enter',
    target: 'notify',
    initiallyOpen: false,
    fromTab: true,
    focus: 'notify',
  },
};

function checkTab(events, target) {
  const traversal = events.filter((e) => e.key === 'Tab' || e.type.startsWith('focus'));

  assert.ok(traversal.every((e) => e.trusted && e.pageFocused));

  assert.deepEqual(
    traversal.map((e) => [e.type, e.target, e.related]),
    [
      ['keydown', 'h1', undefined],
      ['focusout', 'h1', target],
      ['focusin', target, 'h1'],
      ['keyup', target, undefined],
    ],
  );
}

function checkEditor({ events }, text, plain) {
  const edits = events.filter((e) => e.type === 'beforeinput' && e.target === 'editor');

  assert.equal(edits.length, text.length);

  for (const [index, event] of edits.entries()) {
    assert.ok(event.trusted);
    assert.equal(event.data, text[index]);
    assert.equal(event.editor.text, text.slice(0, index));
    assert.deepEqual(event.editor.selected, [index, index]);

    // Chromium can omit the target ranges in the shadow editor. Never
    // substitute the current selection for an unreported edit range.
    if (plain || event.editor.targets.length) {
      assert.deepEqual(event.editor.targets, [[index, index]]);
    }
  }
}

function checkEdits({ events, heights }, text, started) {
  // Desktop typing inserts individual characters. An Android keyboard
  // can instead replace the whole composition on each edit.
  const edits = events.filter((e) => e.type === 'beforeinput' || e.type === 'input');

  assert.equal(edits.length, text.length * 2);
  assert.ok(heights[0].height > 0 && heights[0].epochMs >= started);
  assert.ok(edits.every((e) => e.epochMs >= heights[0].epochMs));
  assert.ok(events.some((e) => e.type === 'focus' && e.target === 'trigger'));
  assert.ok(events.some((e) => e.type === 'keydown' && e.key === 'a' && e.ctrl));

  for (const event of edits) {
    assert.ok(event.trusted && event.pageFocused);
    assert.equal(event.target, 'trigger');
    assert.equal(event.inputType, 'insertText');
    assert.equal(event.composing, false);
  }

  for (let i = 0; i < text.length; i++) {
    const before = edits[2 * i];
    const after = edits[2 * i + 1];

    // Control+A can leave the previous label selected for replacement.
    assert.equal(before.type, 'beforeinput');
    assert.equal(before.data, text[i]);
    assert.equal(before.selectionStart, i);
    assert.equal(before.selectionEnd, before.value.length);
    assert.equal(before.value.slice(0, i), text.slice(0, i));
    assert.equal(after.type, 'input');
    assert.equal(after.data, text[i]);
    assert.equal(after.value, text.slice(0, i + 1));
    assert.equal(after.selectionStart, i + 1);
    assert.equal(after.selectionEnd, i + 1);
  }
}

// Find the control that a swipe or touch announced.
async function announced(page, target) {
  assert.ok(target, 'The step needs an announced control');

  for (const role of ['button', 'link', 'radio', 'slider', 'textbox']) {
    const control = page.getByRole(role, { name: target }).first();

    if (await control.count()) {
      return { role, control };
    }
  }

  assert.fail('No control named ' + target);
}

try {
  if (!server.listening) {
    await once(server, 'listening');
  }

  for (const item of scenarios) {
    const steps = Array.isArray(item.steps)
      ? item.steps
      : (item.steps.chrome ?? item.steps.default);
    const page = await browser.newPage();
    const started = Date.now();
    const errors = [];

    page.on('pageerror', (error) => errors.push(error.message));

    try {
      await page.goto('http://127.0.0.1:' + server.address().port + '/?scenario=' + item.name);
      await page.waitForSelector('body[data-ready="' + item.name + '"]', { timeout: 3500 });
      assert.equal(await page.locator('body').getAttribute('data-build'), identity);
      await page.locator('h1').focus();

      let target;

      for (const [i, step] of steps.entries()) {
        // Only exercise the DOM half of each contract here. Browser keyboard
        // events cannot establish TalkBack focus or produce reader evidence.
        const [key, pattern] = step.split('~');

        if (key === 'swipe:up' || key === 'swipe:down') {
          const { control } = await announced(page, target);

          await control.press(key === 'swipe:up' ? 'ArrowUp' : 'ArrowDown');
        } else if (/^(swipe|scroll):/.test(key)) {
          // Reading has no keyboard equivalent. Remember where the reader stopped.
          target = pattern && new RegExp(pattern, 'i');
        } else if (key.startsWith('touch:')) {
          target = new RegExp(await page.locator('#' + key.slice(6)).innerText(), 'i');
        } else if (key === 'double-tap') {
          const { role, control } = await announced(page, target);

          // TalkBack sends a click to the control under its own focus.
          await control.evaluate(
            (node, edit) => (edit ? node.focus() : node.click()),
            role === 'textbox',
          );
        } else if (key.startsWith('keyboard:')) {
          // The Android keyboard capitalizes the first letter of a note.
          const letter = key.slice(9);

          await page.keyboard.press(
            steps[i - 1].startsWith('keyboard:') ? letter : letter.toUpperCase(),
          );
        } else if (key === 'Alt+ArrowRight') {
          if (i === 0 || step.includes('~')) {
            await page.keyboard.press('Tab');
          }
        } else if (item.name.startsWith('filter-') && key === 'Alt+Enter' && i === 1) {
          // Focus already opened the filter. TalkBack can also pass the shortcut through.
          await page.keyboard.press(key);
        } else if (key === 'Alt+Enter') {
          await page.keyboard.press(item.name === 'notifications' ? 'Space' : 'Enter');
        } else if (key.startsWith('type:')) {
          await page.keyboard.type(key.slice(5));
        } else if (key === 'AndroidBack') {
          // The desktop textarea needs Escape to release the next Tab for navigation.
          await page.keyboard.press('Escape');
        } else {
          await page.keyboard.press(key);
        }

        const expected = item.assertions.find((a) => a.step === i + 1)?.state;
        const trace = traced[item.name]?.step === i + 1 ? traced[item.name] : undefined;

        if (expected || trace) {
          await page
            .waitForFunction(
              ({ want, trace }) => {
                const actual = JSON.parse(globalThis.document.body.dataset.observation);

                if (
                  trace &&
                  (!actual.trace?.events.some((e) => e.type === 'keyup' && e.key === trace.key) ||
                    actual.trace.active?.replace(/^✓\s*/, '') !== trace.active)
                ) {
                  return false;
                }

                return Object.entries(want ?? {}).every(
                  ([k, v]) => JSON.stringify(actual[k]) === JSON.stringify(v),
                );
              },
              { want: expected, trace },
              { timeout: 1800 },
            )
            .catch(async (error) => {
              const actual = await page.locator('body').getAttribute('data-observation');

              throw new Error(
                'Step ' +
                  (i + 1) +
                  ' expected ' +
                  JSON.stringify({ expected, trace }) +
                  ' observed ' +
                  actual,
                { cause: error },
              );
            });
        }

        if (['filter-fruit', 'filter-plain'].includes(item.name) && key.startsWith('type:')) {
          const state = JSON.parse(await page.locator('body').getAttribute('data-observation'));

          checkEdits(state.trace, key.slice(5), started);
        }

        const message = item.name === 'message' || item.name === 'message-plain';

        if (message && key === 'Tab') {
          await page.waitForFunction(
            () =>
              JSON.parse(globalThis.document.body.dataset.observation).trace.events.some(
                (e) => e.type === 'keyup' && e.key === 'Tab',
              ),
            null,
            { timeout: 1800 },
          );

          const { trace } = JSON.parse(await page.locator('body').getAttribute('data-observation'));
          const tabs = trace.events.filter((e) => e.key === 'Tab');

          assert.equal(trace.focus, 'editor');
          assert.ok(tabs.every((e) => e.trusted && !e.repeat && e.value === ''));

          assert.deepEqual(
            tabs.map((e) => [e.type, e.target]),
            [
              ['keydown', 'h1'],
              ['keyup', 'editor'],
            ],
          );

          assert.ok(trace.events.some((e) => e.type === 'focusin' && e.target === 'editor'));
        }

        if (message && expected?.submitted) {
          const { trace } = JSON.parse(await page.locator('body').getAttribute('data-observation'));

          checkEditor(trace, expected.submitted.note, item.name === 'message-plain');
          assert.equal(trace.editor.text, expected.submitted.note);
          assert.ok(trace.mutations.some((batch) => batch.editor.text === expected.submitted.note));

          assert.ok(
            trace.events.some((e) => e.type === 'input' && e.target === 'editor' && e.trusted),
          );

          assert.ok(trace.events.some((e) => e.type === 'submit' && e.value === 'Hello'));
        }

        if (item.name === 'dialog-return' && key === 'Escape') {
          const { trace } = JSON.parse(await page.locator('body').getAttribute('data-observation'));

          assert.ok(
            trace.events.some(
              (e) =>
                e.key === 'Escape' && e.type === 'keydown' && e.target === 'close' && e.trusted,
            ),
          );

          assert.equal(trace.events.filter((e) => e.type === 'focusin').at(-1).target, 'launch');
        }

        if (item.name === 'pickup' && key === 'Alt+Enter') {
          await page.waitForFunction(
            () =>
              JSON.parse(globalThis.document.body.dataset.observation).trace.events.some(
                (e) => e.type === 'toggle',
              ),
            null,
            { timeout: 1800 },
          );

          const { trace } = JSON.parse(await page.locator('body').getAttribute('data-observation'));
          const actions = trace.events.filter(
            (e) => ['keydown', 'click', 'toggle'].includes(e.type) && e.key !== 'Tab',
          );

          assert.ok(actions.every((e) => e.trusted));

          assert.deepEqual(
            actions.map((e) => [e.type, e.target, e.open]),
            [
              ['keydown', 'summary', false],
              ['click', 'summary', false],
              ['toggle', 'pickup', true],
            ],
          );
        }

        if (item.name === 'fruit-dialog' && expected?.submitted) {
          const { trace } = JSON.parse(await page.locator('body').getAttribute('data-observation'));
          const actions = trace.events.filter((e) => e.type === 'click' || e.type === 'submit');

          assert.deepEqual(
            actions.slice(-2).map((e) => [e.type, e.target, e.submitter]),
            [
              ['click', 'button', undefined],
              ['submit', 'form', 'button'],
            ],
          );

          assert.ok(trace.events.some((e) => e.type === 'focusin' && e.target === 'button'));
          assert.ok(actions.every((e) => e.trusted && e.epochMs >= started));
        }

        if (trace) {
          const { trace: after } = JSON.parse(
            await page.locator('body').getAttribute('data-observation'),
          );
          const presses = after.events.filter((e) => e.key === trace.key);

          assert.deepEqual(
            presses.map((e) => e.type),
            ['keydown', 'keyup'],
          );

          assert.ok(presses.every((e) => e.trusted && e.pageFocused));
          assert.ok(presses[0].received <= presses[1].received);
          assert.equal(presses[0].repeat, false);
          assert.equal(presses[0].target, trace.target);
          assert.equal(presses[0].focus, trace.target);
          assert.equal(presses[0].active?.replace(/^✓\s*/, ''), trace.before);
          assert.equal(after.focus, trace.focus);

          if (trace.initiallyOpen !== undefined) {
            assert.equal(presses[0].open, trace.initiallyOpen);
            assert.equal(after.open, true);
          }

          if (trace.fromTab) {
            const start = after.events.findIndex((e) => e.key === 'Tab');

            assert.ok(start >= 0);
            checkTab(after.events.slice(start, after.events.indexOf(presses[0])), trace.target);
          }

          if (item.name === 'live-save' || item.name === 'dialog-return') {
            const clicks = after.events.filter(
              (e) => e.type === 'click' && e.target === trace.target,
            );

            assert.equal(clicks.length, 1);
            assert.ok(clicks[0].trusted);
            assert.ok(after.events.indexOf(clicks[0]) > after.events.indexOf(presses[0]));
          }
        }
      }

      assert.deepEqual(errors, []);
      console.log('DOM', item.name);
    } catch (error) {
      failures.push([item.name, error.message, ...errors]);
    } finally {
      await page.close();
    }
  }
} finally {
  server.close();
  await browser.close();
}

assert.deepEqual(failures, []);
