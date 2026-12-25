# Screen-reader pilot

The component project owns [interaction scenarios](scenarios.json), [manual evaluations](manual.json)
and reviewed transcripts under `goldens/<browser>/`. The `at-baselines` tool
drives the emulator. It isn't published yet, so run it from a local clone. Keep unreviewed
evidence in its private cache.
See [pilot observations](PILOT.md) for the measured results and unresolved issues.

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
   With the emulator stopped, run the pilot from `test/assistive` in another terminal.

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

For `message`, check the page focus on `rc-textarea`, the shadow focus
on `editor` and the native textarea value. A Tab after entry can insert
a tab character. The trace records the native value at event capture,
before the editor may have synchronized it. Check the settled value
after keyboard dismissal and the submitted note separately.

The build also generates a `message-plain` control with a light DOM
`contenteditable`. It mirrors text to a hidden textarea for the same
required value and submission checks. The regular pilot still uses
`scenarios.json`. To include the control, start the server as above
and use the generated diagnostic list for both the matrix and its review.

```bash
at-baselines matrix --cases=dist/diagnostics.json firefox \
  list-choice dialog-return message message-plain
```

Keep these results separate from the pilot. For both editors,
`state.trace.editor.text` is the settled text on the editing surface.
Each editing event records the text and current `selected` range in
`event.editor`. Check `beforeinput` for `targets`, the ranges the browser
reported for replacement. An empty list means no reported ranges. A
null range is unavailable or outside the editor. Offsets count UTF-16
code units in the single line of synthetic text. Compare direct input,
composition and native synchronization in dispatch order. For example,
a composition starting at offset 1 after H can append Hello to that H.

For `dialog-return`, follow Tab to `launch`, the Enter key and click,
then Escape from `close` back to `launch`. For `pickup`, compare key
repeats, clicks on the summary and native `toggle` events on the details
element with the final open state. Count speech requests separately.

For `live-save` and `required-name`, `state.feedback` records the text inside
the snackbar status or the field's error. Both start empty. Check the message on
the same step as the required speech and check that the error clears when
the input is corrected. A matching DOM message alone cannot pass a speech check.

After a submission the page shows “Form sent” in a status message. TalkBack
speaks it in Chrome. Firefox skips it, like other live regions. The `submitted`
state is what proves the values.

For `plant-sort`, `state.sorted` and `state.rows` record the sorted column and
the row order. Firefox skips the live region message, so step 2 also accepts
its exact button wording. Chrome adds the row there and must announce the sort.

For `file-menu`, check the focused menu and its active item after Enter
and ArrowDown. TalkBack can name Open file while the cursor moves past
it and settles back on New. Check the final outcome separately.

The `file-menu`, `fruit-dialog`, `list-choice` and `live-save` fixtures
record `state.trace` in the private report. Compare each step with its predecessor. New entries
in `events` show Tab, Enter, ArrowDown and clicks in delivery order.
Each entry records the target, page focus, deepest focused element, open
state and active item at capture time. The enclosing trace gives the
settled state. A TalkBack shortcut may arrive as a click alone.

`fruit-dialog`, `list-choice` and `live-save` also record `focusout` and `focusin`.
Use `target` and `related` to follow focus during Tab, then check the
settled focus before the next key. Apple starts active with no selection.
ArrowDown should select Banana. For Save draft, check that Enter reaches
the button and produces a click before diagnosing missing feedback.
TalkBack can name a button even when DOM focus is on the body.

For `fruit-dialog`, check the events added by the activation after
TalkBack names Submit fruit. A click on the button and a `submit` event
with that button as `submitter` confirm where the action landed. Check
the submitted value separately. Android can omit a click target even
when the page receives the click. If Alt+Enter reaches the trigger,
check whether it reopened the dialog.

For `filter-fruit`, `state.trace.events` follows the synthetic text
field inside the shadow root. Compare the key, composition, `beforeinput`
and `input` records with the settled `state.inputText`. The capture
listener records the native value and selection before the component
handles the edit. A keyboard can replace the whole composition with
`b`, `ba` and `ban` in turn. Use the observed values and selection
ranges instead of concatenating the event data. If the field already
contains `b` at `compositionstart`, check both offsets. A selection
from 0 to 1 lets the composition replace it. A caret at 1 can leave
the first `b` in place.

Compare `epochMs` at capture with the Android device timestamps in
`timing.deviceSinceMs` and raw speech. The field trace includes focus,
blur and `heights` samples of the visual viewport at setup and resize.
A smaller viewport can indicate a visible keyboard. Neither the resize
nor a keyboard announcement guarantees that composition is ready.

Keep the array order. `at` is the browser event timestamp and `received`
is the capture time in milliseconds on the page clock. A `keyup` event can have
an earlier timestamp than an intervening `keydown` event. Check `repeat` and
count the `keydown` events between releases before diagnosing a missed action.
These diagnostics never supply expected speech.

Strings in `speech` and `forbid` are case-insensitive regular expressions.
Use `"speech": { "words": ["Fruit", ["box", "field"]] }` to require Fruit
and either box or field in any order in one utterance. Each entry matches
a whole word. Only required speech can use `"scope": "step"` to combine
utterances from one press. Missing `optional` words warn and turn a matching
approved transcript into `REVIEW`. They cannot excuse a missing required word.

For `filter-fruit`, verify that activation leaves the popup open with
an empty field and native value. Control+A and typing can hide a
selection made during activation. Require Fruit on arrival and Banana on Enter. Treat
“collapsed” as optional speech on both steps. Check the popup state
independently. “Banana, Edit box, ban, Fruit” names the option but leaves the
old query in the field description. “Banana replaced ban, Banana” describes
the change correctly. Keep the forbidden pattern specific to the field
description so it allows the latter. Require the complete field value
between delimiters. “Banana split” would be incorrect. Check each
utterance on Enter and on every press while seeking Submit fruit.

The generated `filter-plain` diagnostic uses a native text input with the
same label and key sequence. ArrowDown leaves the query unchanged and
Enter replaces a case-insensitive ban query with Banana, retaining focus.
A hidden input mirrors the committed fruit for the same submission check.
The diagnostic retains the full spoken Banana requirement and the stale
field-description prohibition. The popup-specific state checks apply only
to the actual combobox.

Compare the two cases on independent restores with the generated diagnostic
list. Use the same browser and fixture build for the whole series.

```bash
at-baselines matrix --cases=dist/diagnostics.json firefox filter-fruit filter-plain
```

`type:` injects text through ADB. To press each letter on the emulator's
hardware keyboard, run `filter-fruit-keys` and `filter-plain-keys`. In
`filter-plain-typed` the keyboard enters the whole word and Enter changes
nothing. It records how TalkBack echoes typing without a scripted value.

TalkBack echoes typed text differently between identical runs, such as
“ban”, “an” or “n”. Never require an echo in `speech` on a `type:` step.
With a baseline in place a new echo reports `REVIEW` and exits 0. Check
the typed value in `state` instead. `filter-fruit` reports `REVIEW` in
Chrome even with the approved echo, because the optional “collapsed” is
not spoken.

Six scenarios list a Firefox issue under `known`. `usage-meter` matches only when swiping
passes the meter, reaches Done and leaves the page unchanged. `sync-progress` matches only when
Firefox reads the raw value instead of the value text. Plain `<meter>` and `<progress>`
elements behave the same way. `live-save` matches only when the message is on
the page and TalkBack requests no speech for it. `filter-fruit` matches only the exact old-query
wording on Enter, and is `intermittent` because most runs pass. Every other
check in the case must pass. If Firefox starts announcing the message, the
run reports `FIXED` and the entry should be removed.

Check that the popup stays closed and the selection survives the move to
Submit fruit. An Android keyboard can repeat the committed label as a
composition input during navigation. Activating Submit can close a reopened
popup, hiding the problem if you check only Enter and the final form.

Every public tag needs an entry. Foundation covers name, role, reading order and content.
Interaction adds operation, state changes and focus. Extended adds recovery, boundaries,
validation or dismissal. For tasks that still require a person, describe what to evaluate and
why in `manual.json`. A listed task says what needs testing. It makes no claim that the task passed.
CI runs the inventory check when building the smoke fixtures.

## Reviewing the pilot

Require three independent snapshot restores per browser, every supported task successful,
at least 95% behavioral consistency, no false success in injected failures, and detection of
missing labels, state, focus and announcements. Review runtime, retry rate and maintenance cost
before scheduling wider runs. Keep platform limitations and missing baselines visible.
Leave cross-project extraction and hosted desktop and Apple experiments gated on these results.

For physical verification, repeat tasks by exploring with touch, swiping both directions,
double-tapping and using a real keyboard. Check focus outlines after dismissal, editing with
the device IME, verbosity changes, OEM browser and reader differences, and whether each task
is understandable without seeing the screen. Record the platform versions, unexpected speech
and subjective difficulty alongside each manual result.

For authorized speech capture on a phone with TalkBack initially off, use the
phone helper in the sibling checkout's `test/device/phone-talkback.mjs`.
Configure logging before enabling TalkBack, run the whole batch with it on,
then stop it and wait for it to detach before restoring the saved log level.
Android's [UI automation](https://developer.android.com/reference/android/app/UiAutomation#FLAG_DONT_SUPPRESS_ACCESSIBILITY_SERVICES)
can suspend the reader on every settings scan. Keep those scans outside the
listening session. Leave any existing accessibility services running.
