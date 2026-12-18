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
  'file-menu': { step: 2, key: 'Enter', target: 'file', focus: 'rc-menu', active: 'New' },
  'fruit-dialog': {
    step: 3,
    key: 'ArrowDown',
    target: 'dialog-listbox',
    before: 'Apple',
    focus: 'dialog-listbox',
    active: 'Banana',
  },
};

try {
  if (!server.listening) {
    await once(server, 'listening');
  }

  for (const item of scenarios) {
    const page = await browser.newPage();
    const errors = [];

    page.on('pageerror', (error) => errors.push(error.message));

    try {
      await page.goto('http://127.0.0.1:' + server.address().port + '/?scenario=' + item.name);
      await page.waitForSelector('body[data-ready="' + item.name + '"]', { timeout: 3500 });
      assert.equal(await page.locator('body').getAttribute('data-build'), identity);
      await page.locator('h1').focus();

      for (const [i, step] of item.steps.entries()) {
        // Only exercise the DOM half of each contract here. Browser keyboard
        // events cannot establish TalkBack focus or produce reader evidence.
        const key = step.split('~')[0];

        if (key === 'Alt+ArrowRight') {
          if (i === 0 || step.includes('~')) {
            await page.keyboard.press('Tab');
          }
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

        if (expected) {
          await page
            .waitForFunction(
              (want) => {
                const actual = JSON.parse(globalThis.document.body.dataset.observation);

                return Object.entries(want).every(
                  ([k, v]) => JSON.stringify(actual[k]) === JSON.stringify(v),
                );
              },
              expected,
              { timeout: 1800 },
            )
            .catch(async (error) => {
              const actual = await page.locator('body').getAttribute('data-observation');

              throw new Error(
                'Step ' + (i + 1) + ' expected ' + JSON.stringify(expected) + ' observed ' + actual,
                { cause: error },
              );
            });
        }

        const trace = traced[item.name];

        if (trace?.step === i + 1) {
          await page
            .waitForFunction(
              ({ key, active }) => {
                const { trace } = JSON.parse(globalThis.document.body.dataset.observation);

                return (
                  trace?.events.some((e) => e.type === 'keyup' && e.key === key) &&
                  trace.active?.endsWith(active)
                );
              },
              trace,
              { timeout: 1800 },
            )
            .catch(async (error) => {
              const actual = await page.locator('body').getAttribute('data-observation');

              throw new Error('Unexpected trace for ' + trace.key + ' in ' + actual, {
                cause: error,
              });
            });

          const { trace: after } = JSON.parse(
            await page.locator('body').getAttribute('data-observation'),
          );
          const presses = after.events.filter((e) => e.key === trace.key);

          assert.deepEqual(
            presses.map((e) => e.type),
            ['keydown', 'keyup'],
          );

          assert.ok(presses.every((e) => e.trusted && e.pageFocused));
          assert.equal(presses[0].target, trace.target);
          assert.equal(presses[0].focus, trace.target);

          if (trace.before) {
            assert.equal(presses[0].open, true);
            assert.ok(presses[0].active?.endsWith(trace.before));
          } else {
            assert.equal(presses[0].open, false);
            assert.equal(presses[0].active, undefined);
          }

          assert.equal(after.focus, trace.focus);
          assert.equal(after.open, true);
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
