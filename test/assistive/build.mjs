import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { build } from 'vite';

import { coverage, read } from './coverage.mjs';

const outDir = join(import.meta.dirname, 'dist');

export async function fixtures() {
  const scenarios = read('scenarios.json');

  coverage(read('../../dist/custom-elements.json'), scenarios, read('manual.json'));
  mkdirSync(outDir, { recursive: true });

  await build({
    configFile: false,
    logLevel: 'warn',
    build: {
      outDir,
      emptyOutDir: true,
      target: 'es2021',
      lib: {
        entry: join(
          import.meta.dirname,
          '../../packages/rc-webcomponents/dist/rc-webcomponents-define.js',
        ),
        formats: ['es'],
        fileName: () => 'components.js',
      },
    },
  });

  const bundle = readFileSync(join(outDir, 'components.js'));
  const runtime = readFileSync(new URL('./fixture.mjs', import.meta.url), 'utf8');
  const identity = createHash('sha256').update(bundle).digest('hex');

  writeFileSync(join(outDir, 'fixture.js'), runtime);

  // Keep the plain editing control out of component coverage and the
  // default pilot. Exercise the same keys and speech checks in both.
  const plain = structuredClone(scenarios.find((item) => item.name === 'message'));

  plain.name = 'message-plain';
  plain.tags = [];

  plain.markup =
    '<div id="editor" contenteditable="true" role="textbox" aria-label="Message" ' +
    'aria-multiline="true" spellcheck="false" autocorrect="off" autocapitalize="off"></div>' +
    '<textarea hidden required id="message" name="note"></textarea>' +
    '<button type="submit">Send message</button>';

  plain.assertions.find((a) => a.step === 1).state.focus = 'editor';
  scenarios.push(plain);

  // The native input isolates programmatic completion speech from the popup.
  // Keep the same keys, label, displayed value and submitted value checks.
  const plainFilter = structuredClone(scenarios.find((item) => item.name === 'filter-fruit'));

  plainFilter.name = 'filter-plain';
  plainFilter.tags = [];

  // The known wording was documented for the combobox only.
  delete plainFilter.known;

  plainFilter.markup =
    '<label for="trigger">Fruit</label><input id="trigger" type="text" autocomplete="off" spellcheck="false">' +
    '<input type="hidden" name="fruit" value=""><button type="submit">Submit fruit</button>';

  plainFilter.assertions = plainFilter.assertions.filter((assertion) => assertion.step !== 5);

  for (const assertion of plainFilter.assertions) {
    if (assertion.state) {
      delete assertion.state.open;
      delete assertion.state.options;
    }
  }

  plainFilter.assertions.find((assertion) => assertion.step === 2).state.trigger = true;
  scenarios.push(plainFilter);

  // Press each letter on the hardware keyboard. The standard cases inject
  // the query as text, which the Android keyboard composes and can rewrite.
  const press = (item, name, query) => {
    const keyed = structuredClone(item);
    const at = keyed.steps.findIndex((step) => step.startsWith('type:'));

    keyed.name = name;
    keyed.steps.splice(at, 1, ...query);

    for (const assertion of keyed.assertions) {
      if (assertion.step > at) {
        assertion.step += query.length - 1;
      }
    }

    for (const known of Object.values(keyed.known ?? {})) {
      if (known.step > at) {
        known.step += query.length - 1;
      }
    }

    scenarios.push(keyed);

    return keyed;
  };

  press(
    scenarios.find((item) => item.name === 'filter-fruit'),
    'filter-fruit-keys',
    'ban',
  );

  press(plainFilter, 'filter-plain-keys', 'ban');

  // Match the combobox, which turns off automatic capitalization. The other
  // native controls keep the default and let the keyboard rewrite the query.
  const lower = press(plainFilter, 'filter-plain-lower', 'ban');

  lower.markup = lower.markup.replace('type="text"', 'type="text" autocapitalize="none"');

  // Type the whole label so that no script sets the value. The keyboard
  // may capitalize it. Enter changes nothing and requires no speech.
  const typed = press(plainFilter, 'filter-plain-typed', 'banana');

  typed.assertions = typed.assertions
    .filter((assertion) => assertion.state?.inputText !== 'ban')
    .map(({ speech, ...assertion }) => {
      const state = { ...assertion.state };

      if (state.inputText === 'Banana') {
        delete state.inputText;
      }

      return {
        ...assertion,
        ...(assertion.step === 1 && { speech }),
        ...(assertion.state && { state }),
      };
    });

  writeFileSync(join(outDir, 'diagnostics.json'), JSON.stringify(scenarios, null, 2));

  for (const { name, tags, markup } of scenarios) {
    writeFileSync(
      join(outDir, name + '.html'),
      `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Reader check</title>
<body data-case="${name}" data-tags="${tags.join(' ')}" data-build="${identity}">
<main>
<h1 tabindex="-1">Reader check</h1>
<form>${markup}</form>
</main>
<script type="module" src="./fixture.js"></script>
</body>
</html>\n`,
    );
  }

  return { identity, scenarios };
}

export function serve(scenarios, port = 4319) {
  const pages = new Set(scenarios.map((item) => item.name));
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const name = url.searchParams.get('scenario');
    const asset = ['/components.js', '/fixture.js'].includes(url.pathname);

    if (!asset && (url.pathname !== '/' || !pages.has(name))) {
      res.writeHead(404).end();

      return;
    }

    res.setHeader('Cache-Control', 'no-store');

    res.setHeader(
      'Content-Type',
      asset ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8',
    );

    res.end(readFileSync(join(outDir, asset ? url.pathname.slice(1) : name + '.html')));
  });

  return server.listen(port, '127.0.0.1');
}

if (import.meta.main) {
  const { identity, scenarios } = await fixtures();

  console.log('Built', scenarios.length, 'fixtures from', identity);

  if (process.argv.includes('--serve')) {
    serve(scenarios);
  }
}
