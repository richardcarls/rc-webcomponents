import { readFileSync } from 'node:fs';

export const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url)));

export function coverage(manifest, scenarios, manual) {
  const tags = new Set(
    manifest.modules
      .flatMap((module) => module.declarations ?? [])
      .map((d) => d.tagName)
      .filter(Boolean),
  );
  const rows = [];
  const seen = new Set();

  if (!tags.size) {
    throw new Error('No public elements in the manifest');
  }

  for (const entry of [...scenarios, ...manual]) {
    const { tags: covered, level, name, reason, markup } = entry;

    if (!['Foundation', 'Interaction', 'Extended'].includes(level) || !covered?.length) {
      throw new Error('Missing coverage level or tags');
    }

    if (scenarios.includes(entry)) {
      // A scenario can list its steps once or per browser.
      const lists = Array.isArray(entry.steps) ? [entry.steps] : Object.values(entry.steps ?? {});

      if (
        !/^[a-z][a-z0-9-]*$/.test(name ?? '') ||
        seen.has(name) ||
        !lists.length ||
        !lists.every((steps) => steps.length) ||
        !entry.assertions?.some((a) => a.speech) ||
        !entry.assertions.some((a) => a.state)
      ) {
        throw new Error('Invalid scenario ' + name);
      }

      seen.add(name);

      for (const assertion of entry.assertions) {
        if (
          !Number.isInteger(assertion.step) ||
          !lists.every((steps) => steps[assertion.step - 1])
        ) {
          throw new Error('Unknown step in ' + name);
        }
      }
    } else if (!reason?.trim()) {
      throw new Error('Manual evaluation needs a reason');
    }

    for (const tag of covered) {
      if (!tags.has(tag) || (name && !new RegExp('<' + tag + '[\\s>]').test(markup))) {
        throw new Error('Unmatched coverage tag ' + tag);
      }

      rows.push({ tag, level, scenario: name ?? 'manual', reason: reason ?? '' });
    }
  }

  const missing = [...tags].filter((tag) => !rows.some((row) => row.tag === tag));

  if (missing.length) {
    throw new Error('Missing reader coverage: ' + missing.join(', '));
  }

  return rows.sort((a, b) => a.tag.localeCompare(b.tag));
}

if (import.meta.main) {
  const rows = coverage(
    read('../../dist/custom-elements.json'),
    read('scenarios.json'),
    read('manual.json'),
  );

  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(rows, null, 2));
  } else {
    for (const row of rows) {
      console.log(row.tag.padEnd(24), row.level.padEnd(12), row.scenario, row.reason);
    }
  }
}
