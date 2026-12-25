# Screen-reader checks

The component project owns [interaction scenarios](scenarios.json), [manual evaluations](manual.json)
and reviewed transcripts under `goldens/<browser>/`. The `at-baselines` tool
drives the emulator. It isn't published yet, so run it from a local clone. Keep unreviewed
evidence in its private cache.

## Running the checks

From the workspace root, build the packages with `yarn build` after changes. Run these in order.

1. Run `yarn at:coverage` to regenerate the custom-element manifest and print the inventory.
   Use `node test/assistive/coverage.mjs --json` for structured output.
1. Run `yarn test:assistive` for the pinned Docker Chromium check. It builds the static pages,
   exercises keyboard interactions and checks observable state. It cannot verify speech.
1. After Docker exits, run `yarn at:serve`. Leave this loopback server running for the emulator.
   Each generated HTML page loads a bundle built from the aggregate package's dist entry.
   The page records its SHA-256 in `data-build`. The runner records it with each case.
1. Follow the tool's README to install the command, then its Android guide to provision the image.
   With the emulator stopped, run the scenarios from `test/assistive` in another terminal.

```bash
at-baselines matrix chrome
```

[The configuration](at-baselines.config.json) names the scenarios and fixture server and pins
the tool version. Use `firefox` for the other profile. For iteration, run `at-baselines start`,
`at-baselines talkback on` and `at-baselines run save live-save`, then `at-baselines stop`.
Compare with `at-baselines summary` and the three local JSON paths from a single profile.
Inspect actual speech, focus, action results, timings and any differences before running
`at-baselines approve <report.json>` to add the reviewed transcript. Use `--update` on that
command to replace approved variants. Missing transcripts fail comparison until explicitly
approved. Never commit raw logs.

To repeat a few tasks on three independent restores, pass the same names to both
commands. Substitute the three evidence paths
printed by the matrix.

```bash
at-baselines matrix firefox live-save required-name
at-baselines summary first.json second.json third.json live-save required-name
```

The summary checks the selected tasks in fixture order on each boot. A successful
subset leaves full-suite readiness open. Omitting the names requires every task.
Report elapsed time for all attempts, including aborted boots, separately from
the time spent running individual cases.

## Adding coverage

Add the tag, a unique name, a coverage level, minimal native markup, actions and assertions to
`scenarios.json`. Steps are numbered from one. A key followed by `~pattern` seeks spoken text.
`type:Hello` enters synthetic text. Use `Escape` for browser dismissal. The textarea
uses `AndroidBack` to dismiss the Android keyboard before checking its value. The desktop
smoke test uses Escape so the textarea releases the next Tab for focus navigation.
Use `speech` and `forbid` for reader patterns, `focus` for
reader focus text when available, and `state` for exact values from the page observation.
The DOM smoke test only exercises the keyboard equivalent of supported actions. Expand it when
adding new gestures. The page publishes observations after component upgrades and Lit updates.
Keep test data synthetic and labels stable. Changing a scenario requires no Android driver change.

Touch steps such as `swipe:right`, `double-tap`, `touch:save` and `keyboard:h` need
the at-baselines version with touch support. The desktop smoke test clicks the control
that the last swipe or touch announced. Write each `keyboard:` letter as its own step.

Put questions that need a listener in the scenario's `manual` list. Print the tasks
with their steps, required speech and approved transcripts for an assisted check.

```bash
at-baselines script price-range save-hint
```

For a `Tab~pattern` step with a `state.focus` assertion, the runner saves
page state in each attempt. Compare the new events with the preceding
attempt. Navigation stops on the first matching announcement or DOM
target. Both must match on that press to continue. A missing announcement
is a speech failure even if focus is correct. A missing focus target
blocks the next action even if TalkBack named it.

Strings in `speech` and `forbid` are case-insensitive regular expressions.
Use `"speech": { "words": ["Fruit", ["box", "field"]] }` to require Fruit
and either box or field in any order in one utterance. Each entry matches
a whole word. Only required speech can use `"scope": "step"` to combine
utterances from one press. Missing `optional` words warn and turn a matching
approved transcript into `REVIEW`. They cannot excuse a missing required word.

Check typed values in `state`. TalkBack can echo different portions of the
same word, so avoid requiring an echo on a `type:` step. Verify focus before
activation and check both the spoken feedback and the resulting page state.
For example, `required-name` checks that focus moves from the input to the
submit button and returns to the input on validation failure.

Every public tag needs an entry. Foundation covers name, role, reading order and content.
Interaction adds operation, state changes and focus. Extended adds recovery, boundaries,
validation or dismissal. For tasks that still require a person, describe what to evaluate and
why in `manual.json`. A listed task says what needs testing. It makes no claim that the task passed.
CI runs the inventory check when building the smoke fixtures.

## Comparing diagnostic fixtures

The build also generates plain editing controls and keyboard variants.
Keep these comparisons separate from the main suite. Use the same
`--cases` option and task names when summarizing the three reports.

```bash
at-baselines matrix --cases=dist/diagnostics.json firefox message message-plain
at-baselines summary --cases=dist/diagnostics.json first.json second.json third.json message message-plain
```

## Reviewing results

Require three independent snapshot restores per browser, every supported task successful,
at least 95% behavioral consistency, no false success in injected failures, and detection of
missing labels, state, focus and announcements. Review runtime, retry rate and maintenance cost
before scheduling wider runs. Keep platform limitations and missing baselines visible.
Check `known` entries in `scenarios.json` against their exact browser signatures.
Use the tool's Android guide for phone setup and assisted listening checks.
