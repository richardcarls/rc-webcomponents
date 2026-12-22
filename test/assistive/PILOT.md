# Android pilot observations

The pilot used an API 36 Google Play x86_64 emulator, Chrome `133.0.6943.137`, Firefox `162.0`,
TalkBack `16.0.0.738667889`, en-US and font scale 1.3. Run the instructions in the
[pilot guide](README.md) to reproduce. These observations apply to this configuration.

## Chrome baselines on December 22

All 14 tasks have reviewed Chrome transcripts in `goldens/chrome/`. Three
more restores with bundle `b59b15372db8` passed 42/42 with no retries, and
approved wording that recurred was saved for 13 tasks. A final comparison
restore gave 13 `PASS`. Chrome has passed all 98 runs on this bundle.

The `filter-fruit` baseline is the approved transcript from the first three
restores. Its speech on Enter was the same on the first six restores but the
echo of `ban` varied between “ban”, “an” and “n”. Typing echoes never fail a
run. Replaying all seven restores against the baselines gave no failures.
`message` echoes also vary. One of its three approved variants recurred, so
other echoes report `REVIEW`.

## Firefox pilot with known issues on December 22

`scenarios.json` now documents three Firefox issues as `KNOWN`. The full
series repeated on three restores with bundle `b59b15372db8`.

| Result                          | Runs |
| ------------------------------- | ---: |
| Passed the behavior checks      |   35 |
| `KNOWN`, silent live region     |    6 |
| `KNOWN`, old query on the field |    1 |
| `FAIL` or `ERROR`               |    0 |

Consistency was 97.6% with 3 cases retried. Cases took 14:31 and restores
18:45. `live-save` and `required-name` requested no speech for the visible
message on every restore. On the second restore `filter-fruit` spoke Banana
and submitted it but described the field as `b`. That makes three of 21
Windows runs of the combobox, now including the current bundle.

`KNOWN` does not count toward behavioral readiness, so Firefox stays advisory.

## Full pilot on Windows on December 21

All 14 tasks ran on three restores per browser on the Windows emulator with
scenarios `327670fc300c`. Chrome ran after `rc-combobox` turned off automatic
capitalization. The full Firefox series ran before that change, so its last
row repeats only the filter, with injected text and with hardware keys.

| Browser and tasks | Bundle         | Passed | Consistency | Cases retried | Case time | Restore time |
| ----------------- | -------------- | -----: | ----------: | ------------: | --------: | -----------: |
| Chrome, all       | `b59b15372db8` |  42/42 |        100% |             1 |     14:11 |        22:58 |
| Firefox, all      | `25204cb1134b` |  36/42 |        100% |             0 |     14:15 |        17:44 |
| Firefox, filter   | `b59b15372db8` |    6/6 |        100% |             0 |      5:29 |         8:55 |

No restore was interrupted. Firefox failed only Save draft and Name required,
three times each. The page showed both messages and TalkBack requested no
speech for them. Chrome kept the query as `ban` through Enter and requested
“Banana replaced ban, Banana” on every restore.

The six Firefox filter runs described the field as Banana. Across 18 Windows
runs of the combobox, two described it with an old query. The attribute does
not explain the difference, since Firefox never capitalized the query. All
passes still need reviewed transcripts.

## Automatic capitalization in Chrome on December 21

`filter-fruit-lower` and `filter-plain-lower` repeat the hardware-key cases
with `autocapitalize="none"` on the input. The fixture set the attribute on
the combobox input. The component has since adopted it. Three Chrome restores used bundle `25204cb1134b`,
diagnostics `ddddefea3c15` and keyboard `541c6024a41f`.

| Input        | Default, injected text | Default, hardware keys | `autocapitalize="none"` |
| ------------ | ---------------------: | ---------------------: | ----------------------: |
| Combobox     |                    2/3 |                    1/3 |                     3/3 |
| Native input |                    0/3 |                    1/3 |                     3/3 |

All six executions kept `ban` through Enter and requested “Banana replaced
ban, Banana”. Consistency was 100% with no retries. Cases took 5:45 and
restores 14:31. By default the keyboard replaces `ban` with `Ban` just
before Enter. TalkBack then announces either both edits together or only
the last one as “ana”. The attribute was not tested in Firefox, where the
query already stays lowercase.

## Filter input from hardware keys on December 21

`type:ban` injects text through ADB in one burst. Three further controls
press each letter on the emulator's hardware keyboard and wait for speech
to settle between presses. Both `keys` cases still set Banana from script
on Enter. In `filter-plain-typed` the keyboard enters the whole word and no
script writes to the field. Each ran on three restores per browser with
bundle `25204cb1134b`, diagnostics `2f6532955693` and keyboard `541c6024a41f`.

| Browser | Combobox, `ban` keys | Native input, `ban` keys | Native input, whole word | Consistency | Case time | Restore time |
| ------- | -------------------: | -----------------------: | -----------------------: | ----------: | --------: | -----------: |
| Chrome  |                  1/3 |                      1/3 |                      3/3 |       77.8% |      8:45 |        17:28 |
| Firefox |                  2/3 |                      0/3 |                      3/3 |       88.9% |      9:05 |        12:32 |

- Hardware keys still pass through the Android keyboard. Both browsers
  reported composition, and Chrome still changed `ban` to `Ban` just
  before each Enter.
- In Chrome the native input and the combobox failed with the same two
  requests, “B replaced b” and “ana”. Each also passed once with
  “Banana replaced ban, Banana”. The native input varies in the same way.
- In Firefox the native input requested only “b deleted”. The combobox
  described its field as `ba` on one restore after the page showed Banana.
- For the whole word TalkBack announced each letter and never the word.
  Enter added “B replaced b” in Chrome and no speech in Firefox. That case
  requires no speech on Enter, so its passes cover the value only.

The injected text did not cause the intermittent failure. All 18
executions submitted `banana`.

## Filter completion and a native input on December 21

`filter-fruit` and the `filter-plain` control ran on three independent
restores per browser. The Windows emulator used driver `5df908c`, component
bundle `25204cb1134b`, diagnostics `7e32ee0220c4` and keyboard `df632fe35e67`.

| Browser | Combobox | Native input | Consistency | Case time | Completed restores | Including interruptions |
| ------- | -------: | -----------: | ----------: | --------: | -----------------: | ----------------------: |
| Chrome  |      2/3 |          0/3 |       83.3% |      5:15 |              13:21 |                   16:13 |
| Firefox |      2/3 |          0/3 |       83.3% |      5:09 |               8:47 |                    8:47 |

All twelve executions received one Enter keydown without a repeat, showed
Banana and submitted `banana`. Every failure was a speech check on Enter.

- In Chrome the keyboard changed `ban` to `Ban` just before Enter in both
  fixtures. The native input requested “B replaced b” and “ana” each time.
  The combobox made the same two requests on its failed run. It requested
  “Banana replaced ban, Banana” on the other two.
- In Firefox the native input requested only “b deleted”. The combobox
  made that request too, then described the field as it closed. Two
  descriptions gave Banana as the value. The third still gave `ban`.

An earlier Firefox series on the same build gave 3/3 for the combobox and
0/3 for the native input. Neither series produced the full label from the
native input. A later Chrome run with hardware keys did so once.

A script that replaces the value of a native input is enough to lose the
label. The combobox needs no change for this result. The native input
never describes the field on Enter, so it cannot show whether the stale
Firefox description also occurs outside the component. Keep both speech
checks and report these failures as browser and TalkBack behavior.

One further Chrome restore stopped before any case because an ADB port
forward failed. The next restore replaced it. The cause is unknown.

## Firefox focus and keyboard input on December 20

Driver `5a59b5e` and fixtures `ad908ae` recorded page state after each
Tab in four tasks. The runner stopped on the first matching announcement
or focus target and required both before continuing. Pickup recorded
native clicks and toggles. The component bundle, keyboard driver, snapshot,
speech deadline and quiet interval were unchanged.

| Case          | Passed | Observation                                                  |
| ------------- | -----: | ------------------------------------------------------------ |
| List choice   |    2/3 | One repeat moved focus off the listbox.                      |
| Dialog return |    2/3 | One repeat activated Cancel changes.                         |
| Pickup        |    3/3 | Each activation clicked the summary once and opened it once. |
| Save draft    |    0/3 | The message appeared without a speech request.               |
| Message       |    0/3 | Each run announced “Cleared text” after keyboard dismissal.  |

The subset passed 7/15 behavioral checks with 86.7% consistency. All
seven passes remain unbaselined. Three cases had setup retries. The
cases took 7:22, with 13:01 from restore through shutdown across
three complete boots. No run aborted.

Pickup produced one request for “expanded” on the first restore and two
on each subsequent restore. Each activation had one trusted summary
click and one native toggle to open. The earlier 25-request timeout
did not recur. Two requests alone do not establish two activations.
Each Save draft activation delivered Enter and one trusted click on
the button. All three showed “Draft saved” with no raw requests.

### Repeated keys moved focus

On the second restore a single Tab request produced two trusted keydowns.
The first moved focus from the heading to the listbox. A repeat there
moved focus off the page. Keyup reached the body and the page no longer
had focus. TalkBack named Apple. The runner failed the step and sent no
ArrowDown.

On the same restore Tab reached Edit settings. Enter clicked the opener
and focused Cancel changes. A repeated Enter clicked Cancel before keyup.
Escape then reached the opener with the dialog already closed. The two
Tab keydowns had event timestamps 401 ms apart and the Enter pair
400 ms apart. Both keyups carried the original keydown timestamp even
though the page received them last. Use the recorded dispatch order.
These events show how a single requested press can cause more than one
action. They cannot establish the number of keydowns in the earlier
12-press run.

### Message input and speech

All three restores reached the empty editor with one Tab. On the first
and third restores a trusted `insertText` inserted H and the native
textarea received H. Composition then started with H already present.
The keyboard composed Hello. On Android Back the composition ended and
the native value changed to HHello. The form submitted HHello. On the
second restore composition started with an empty value and the form
submitted Hello. TalkBack requested “Cleared text” for both submitted values.
The trace records the native value and the editor's events. It does
not show the range replaced in the shadow editor.

### Separate stop controls

A separate restore took 2:30 and was excluded from scoring. The dialog
control deliberately expected focus on Cancel before the dialog opened.
TalkBack named Edit settings while focus stayed on the opener. The
runner stopped before Enter. The editor control first reached the empty
editor, then sent one deliberate Tab with an impossible speech target.
One trusted keydown inserted one tab. TalkBack requested “New line
deleted”. The guard stopped before another Tab or any typing.

## Full pilot on December 19–20

Each browser ran all 14 cases on three independent restores with bundle
`6e7d417a782a`, scenarios `17b97013e66c` and the standard keyboard.
Chrome used driver `8cb17a5`. Firefox used `a5800ee`, which also handles
the Firefox startup prompt described below.

| Browser | Behavioral passes | Consistency | Cases retried | Case time | Completed restores | Including interruptions |
| ------- | ----------------: | ----------: | ------------: | --------: | -----------------: | ----------------------: |
| Chrome  |             39/42 |        100% |             1 |     21:04 |              30:01 |                   37:10 |
| Firefox |             29/42 |       97.6% |             3 |     23:09 |              28:28 |                   40:04 |

Consistency counts repeated outcomes, including failures. All 68 passes
remain unbaselined. Neither browser met the readiness criteria.

### Selection and feedback

The fruit dialog, listbox and file menu passed on all six restores.
Each dialog recorded a Submit click and submitted Banana. The filter
also submitted Banana every time but failed the speech check on Enter.

- Chrome delivered one Enter keydown at `Ban` and one keyup at `Banana`
  each time. All three raw captures included “ana” without the full label.
- Firefox twice named Banana while describing the field as `ban`.
  The other restore requested only “b deleted”. The field stayed closed
  and retained Banana through navigation to Submit in all three cases.
- In Firefox, Enter clicked Save draft and the status showed “Draft saved”
  three times. The form alert showed “Name required” three times. Neither
  message appeared in the corresponding raw speech requests. All six
  Chrome feedback checks passed.

### Firefox focus and keyboard input

On one restore, TalkBack named Edit settings on the first Tab while DOM
focus was on the body. Enter left the dialog closed. The other two
restores moved focus to the launch button, opened the dialog and restored
focus after Escape.

On that same restore the runner pressed Tab 12 times seeking Message.
The textarea ended focused with 13 tab characters and the runner stopped
the case before typing Hello. The editor inserts a tab when already
focused. The fixture only recorded the final observation for that group
of presses. It cannot establish when focus first entered the editor.
On the other two restores TalkBack said “Cleared text” on keyboard
dismissal and the form still submitted Hello.

### Interruptions and setup

One Chrome restore lost the tab before the sheet case. In the previous
case Tab reached browser suggestions and DOM focus ended on the body.
One Firefox restore exhausted startup window checks. Two others stopped
on unsettled speech. During Pickup, 25 requests included both “collapsed”
and “expanded”. The last said “expanded” and a later page read found
the disclosure closed. During Control+A the keyboard layout request left
1.081 s of measured quiet. The later read found the filter open and empty.

The following earlier attempts are outside the table.

- Twelve Chrome restores on `27cc314` took 88:05. Only one completed.
  Six stopped on unrecognized speech records. A redacted inspection
  identified an uninterruptible queued request with a pitch bundle,
  both null hints and no flags field. Driver `8cb17a5` retains that
  complete format for speech checks. Truncated requests still stop capture.
- Five Firefox startup failures and one diagnostic restore took 17:47.
  A crash report prompt appeared behind Android's default-browser chooser.
  Driver `a5800ee` checks the native Firefox controls and foreground
  activity before tapping CLOSE once during setup. All three completed
  restores recorded both dismissals and verified the page. No report
  was sent. The prompt alone cannot establish when a crash occurred.

## Firefox activation and input on December 19

Three restores paired the dialog with a plain button and the combobox
with a plain field. The two component cases passed 5/6 checks and the
controls passed 6/6. All passes remain unbaselined. This diagnostic
used driver `5dfc83c`, bundle `9604c9202010`, script `0ce041cc861c`
and a separate four-case file. Each dialog needed one setup retry.
The cases took 9:59 and the completed restores took 14:51. Total time
was 18:03 including a restore interrupted at Control+A. Its keyboard
announcement arrived 9.91 s into capture and speech did not settle.

### Submit after reader navigation

TalkBack named Submit fruit while DOM focus stayed on the preceding
control in all six comparisons. Activation then moved focus, clicked
Submit and submitted Banana every time. Android recorded no click target
for those steps. The page recorded the button as the submitter.

In pinned Chromium, Firefox and WebKit, clicking Submit or pressing Tab
then Enter submitted Banana from both starting points. Alt+Enter delivered
to the preceding control never submitted. It reopened the select in all
three engines. Desktop Firefox also clicked the preceding plain button.
This reproduces the effect of the earlier missed activation. It leaves
open why the shortcut reached the trigger on that restore.

### Composition and the selection range

All six fields reached `ban`. The viewport shrank before typing in every
case. Five recorded a keyboard announcement before typing. On one
combobox the announcement preceded typing by 6.55 s, yet the browser
still delivered both an ordinary `b` and composition. The first edit left
the caret at 1. When composition began, the selection covered the first
character, so the next `b` replaced it. The other five began composition
with an empty field.

Pinned Chromium produced the same result in the combobox and a plain
input. Composition alone and composition over a selected `b` produced
`ban`. Starting at the caret after `b` gave `bban`. Keep both offsets in
the trace. These observations give no reliable signal for delaying input.

### Selection before typing

On the restore with both kinds of input, focus opened the filter and
Alt+Enter selected Apple. Control+A and typing replaced it. The form
submitted Banana, but TalkBack described the field as `ban` on Enter.
The original assertions caught the stale description and missed the
early selection.

One Alt+Enter after focus selected Apple in each pinned desktop engine.
The filter now leaves Alt+Enter, Control+Enter and Meta+Enter to shortcut
handlers. All 18 comparisons preserved the empty field until deliberate
selection and submitted Banana. They covered focus alone, the three
shortcuts, repeated Alt+Enter and Alt+Enter after moving to Banana.
The scenario now checks the open popup, text and native value before
Control+A. Rechecking nine earlier reports flagged only the unintended
Apple selection at that step.

### Firefox rerun after the fix

With commit `b406436`, bundle `3bdea2d59f60` and scenarios `17b97013e66c`,
`filter-fruit` passed on three independent restores. All three opened
an empty filter, typed `ban`, announced Banana as the field value and
submitted Banana. One also announced “b deleted”. Activation delivered
focus alone each time. The desktop comparisons exercised the forwarded
shortcut directly.

Case time was 3:42 and elapsed time was 8:27 with no aborts. Setup
needed one, two and two retries respectively. All three transcripts
differed and remain unbaselined. This result covers only the filter.

### Chrome rerun after the fix

Chrome ran the same filter case, bundle and scenario revision as Firefox.
All three completed restores opened the empty filter, typed `ban` and
submitted Banana. Activation delivered focus alone. The input and native
select retained Banana during navigation to Submit. All three failed the
speech requirement on Enter. The raw requests contained “ana” without
the full option name, even before interruption filtering.

The cases took 4:59 with no retries. Completed restores took 13:52.
Total time was 17:55 including a restore that stopped during activation.
The keyboard announcement arrived 10.44 s into capture and speech
did not settle. The interrupted restore is excluded from the results.

### Enter delivery and speech in Chrome

In the three Chrome restores above and the three on December 18,
composition changed `ban` to `Ban` before Enter keydown every time.
The last six input traces show two delivery orders.

| Order at the field        | Value at keyup | Full Banana request |
| ------------------------- | -------------- | ------------------: |
| Keydown followed by keyup | `Banana`       |                 2/2 |
| Keyup followed by keydown | `ban` or `Ban` |                 0/4 |

Use the order of events in the trace. Two events can share a rounded
timestamp. Both full announcements came from the earlier series, which
also ran the dialog before the filter. These data cannot establish that
key order causes the speech difference.

### Controlled Chrome Enter comparison

On December 19, six fresh restores ran `filter-fruit` with driver
`5dfc83c`, bundle `587e25f03a26` and scenarios `17b97013e66c`. Each
opened and dismissed the keyboard on the Message fixture first. Only
plain Enter varied. The split version waited 120 ms after the keydown
request returned before sending keyup. Alt+Enter and the capture
deadlines stayed the same.

| Enter delivery | Keyup first | One keydown then keyup | Multiple keydowns then keyup | Full Banana request |
| -------------- | ----------: | ---------------------: | ---------------------------: | ------------------: |
| Single request |           2 |                      1 |                            0 |                 0/3 |
| Split requests |           1 |                      1 |                            1 |                 0/3 |

Composition changed `ban` to `Ban` before the first Enter keydown in
all six cases. Each selected Banana, stayed closed and submitted
`banana` only on Submit. All six failed only the required speech check.
Raw TalkBack requests included “ana” without the full label.

In two cases the field received one keydown at `Ban` and one keyup
at `Banana`, 174 ms and 618 ms later. Both still produced the suffix.
One split press produced nine trusted keydowns, all with `repeat=false`.
The delay did not reliably order the events. Keep the single request
and the full-label check.

The six cases took 7:12 with no retries. Completed restores took
30:47. Total time was 46:31 including four interruptions. Three
restores without the Message setup stopped at activation. The keyboard
layout request first appeared in the final poll, leaving no measured quiet
interval. Another restore stopped before setup when TalkBack failed to
rebind. Keep these diagnostics separate from the regular matrix.

### Keyboard startup and activation in Chrome

Six fresh restores alternated two setups on Message. One left focus
on the heading. The other pressed Tab into the editor and dismissed
the keyboard with Android Back. The viewport stayed at 784 CSS pixels
in the first setup and went from 784 to 472 and back in the second.
Both used driver `5dfc83c`, bundle `6e7d417a782a`, the standard Enter
request and the same target time for filter activation. Actual input
started 95.355–96.657 s after the case runner started.

| Message setup    | Completed | Activation timeouts | Time to 424 px on completed runs | Full Banana request |
| ---------------- | --------: | ------------------: | -------------------------------- | ------------------: |
| Wait on heading  |       2/3 |                   1 | 7.89 s and 15.12 s               |                 0/2 |
| Open and dismiss |       2/3 |                   1 | 4.04 s and 5.13 s                |                 0/2 |

Times to 424 px use the device clock sample before Alt+Enter. On one
wait-only run the keyboard layout request arrived 18.53 s later, during
Control+A. On the other, no captured step contained a layout request.
The earlier viewport change on the two completed runs with keyboard
preparation does not establish that preparation prevents timeouts.

In the interrupted wait-only run, the final poll first saw the layout
request. With keyboard preparation, the final two polls showed 1.255 s
of quiet, short of the required 1.5 s. The original driver saved no
page observation for either failed step.

All four completed cases stayed closed after Enter, submitted Banana
only on Submit and failed only the full-label speech check. Case time
was 5:36 including the scheduled wait before activation. Completed
restores took 21:39 and all six took 31:03 without retries. Neither
setup produced three completed restores. Keep the normal startup
sequence and capture limits.

### Page state after a speech timeout

Driver `27cc314` reads the page once after speech fails to settle.
The private JSON keeps this later observation in
`failedStep.stateAfterTimeout`. Its read time cannot supply any of
the required quiet interval.

On a separate Chrome restore without Message setup, activation timed
out again. The trace showed focus reached the filter 193 ms after the
device clock sample. The viewport reached 424 px at 7.15 s and TalkBack
requested the keyboard layout at 8.42 s. The final two host polls
showed only 1.165 s of quiet. The later read took 483 ms and found the
filter focused, open and empty. Activation reached the page. Capture
remained incomplete and the runner stopped before typing. This restore
took 3:55 and stays outside the comparison.

## Dialog shortcuts and combobox edits on December 18

Commit `02a8672` leaves Alt+Enter, Control+Enter and Meta+Enter to
shortcut handlers in the single-select dialog list. A click followed by
one Alt+Enter used to commit Apple immediately, before any repeated
keydown. With the fix, all 15 pinned Chromium, Firefox and WebKit
comparisons kept the list open until a fresh Enter committed Banana.
They covered a click alone, Alt+Enter on the trigger, a click followed
by Alt+Enter with and without a repeat, and Alt+Enter after navigation.

Driver `5dfc83c` ran `fruit-dialog` and `filter-fruit` in order with
bundle `9604c9202010`, fixture script `506c4e43c466` and unchanged
scenarios. Eight behavioral passes remain unbaselined.

| Browser | Passed | Consistency | Cases retried | Case time | Completed boots | With aborts |
| ------- | -----: | ----------: | ------------: | --------: | --------------: | ----------: |
| Chrome  |    5/6 |       83.3% |           0/6 |      7:22 |           16:18 |       16:18 |
| Firefox |    3/6 |       66.7% |           3/6 |      8:04 |           13:21 |       15:41 |

All six dialogs stayed open on activation and committed Banana. One
Firefox restore delivered both the trigger click and a trusted Alt+Enter
on the listbox. On this same restore, TalkBack later named Submit fruit
while DOM focus remained on the trigger. The next Alt+Enter reached the
trigger and reopened the dialog. No click or submission reached the
button. A separate Firefox restore stopped before input when navigation
timed out after 15,005 ms. Its elapsed time is included only in the last
column.

### Where the extra character appeared

One Firefox `type:ban` action took 6.97 s. Native `insertText` inserted
`b` and left the caret at position 1. Composition started there with
`b`, then `ba`, then `ban`. The field already contained `bb`, `bba`
and `bban` at input capture, before the combobox handled those edits.
The form submitted an empty value. The other five runs began with
composition and reached `ban`.

Replaying both edit sequences in pinned Chromium gave the same results
in a plain input and the combobox. Composition alone produced `ban`.
Inserting `b` first produced `bban`. This explains the observed field
value but leaves open why Android delivered both input paths. Preserve
the native edits and the query assertion.

The remaining failures were speech differences after successful selection.
Firefox once described the field as `ban` and Chrome once requested only
“ana”. Chrome's two full Banana requests lacked the optional “collapsed”.

## Firefox capture timing on December 18

The previous full matrix lost two `filter-fruit` captures. After typing,
the two requests were 182 ms apart. After ArrowDown, the only request
was “keyboard hidden”. Neither report recorded when the host first saw
the requests. A separate Marionette command timed out 15.24 s into
setup, before the first key. The old error omitted the command name.

With timing diagnostics on driver `8fb12fb`, the same bundle
(`99b358f401c6`) ran `fruit-dialog` followed by `filter-fruit`. On the
first restore, Control+A produced a keyboard layout request 9,966 ms
after the Android clock sample. The host poll at 9,015 ms after input
returned saw no requests. The next poll took 750 ms and finished at
10,117 ms. The layout request was filtered from the transcript but
reset the quiet interval. This run stopped before typing. The measured
delay cannot establish why the earlier captures timed out.

Three more restores completed. Four of six executions passed without
baselines, with 66.7% consistency and three cases retried during setup.
Case time was 8:49. Completed restores took 14:43 and the interrupted
attempt added 4:57. Firefox navigation took 3.57–11.91 s across all
eight pages. No Marionette timeout recurred.

Both behavior failures occurred on the same restore. Alt+Enter produced
a click on the trigger, then an Enter keydown with Alt held on the open
listbox. The dialog closed on Apple before the repeated keydown reached
the trigger. The form submitted Apple. In the combobox, one `type:ban`
action left the field at `bban` with no match or submission. The input
call took 5.44 s and one log read took 3.90 s. The page did not yet
record the individual text edits.

Driver `5dfc83c` also fixes a separate issue reproduced offline. Waiting
for the TalkBack service check could count as quiet after the final log
read. Replaying 375 polls through the fix preserved all 67 completed
presses and the one capture error. The 10 s deadline, 1.5 s quiet
interval and required speech remain unchanged.

## Listbox and Save draft focus on December 18

Driver `8fb12fb` ran `list-choice` and `live-save` on three fresh
restores per browser with bundle `99b358f401c6`, fixture script
`7c0d08c0d58d` and scenarios `fdb52bd5c8f5`. Both browsers repeated
each outcome on all three restores. No run aborted. All nine behavioral
passes remain `UNBASELINED`.

| Browser | Passed | Cases retried | Case time | Elapsed |
| ------- | -----: | ------------: | --------: | ------: |
| Chrome  |    6/6 |           0/6 |      3:16 |   12:13 |
| Firefox |    3/6 |           3/6 |      2:42 |    7:56 |

- Each ArrowDown produced one keydown on Apple and one keyup on Banana.
  The listbox retained focus and selected Banana all six times. Chrome
  requested the Banana announcement twice during one of those presses.
- Enter reached Save draft and produced one trusted click in all six
  runs. The button kept focus and the open snackbar contained “Draft
  saved”. Chrome requested the message three times in three runs.
  Firefox recorded no speech requests after Enter on any restore.
- All three Firefox listbox cases recorded setup retries. Once, the page
  reported heading focus while TalkBack named “Site information”. The
  page saw a Tab release on the heading with no preceding Tab keydown.
  The second Tab reached Apple. Preserve the individual seek attempts.

Replaying the additional state checks against the preceding 84 executions
preserved every outcome. One of 42 new checks failed. Firefox had already
reported body focus at the end of Tab despite naming Save draft.

In pinned desktop Chromium, Firefox and WebKit, a single ArrowDown
selected Banana. Sending a second keydown before release wrapped to
Apple. Enter clicked the focused button and opened the snackbar.
Blurring the button before Enter sent the key to the body without a
click or message. These controls reproduce the two earlier end states.
The original reports lack the events needed to establish their causes.

## Full component matrix after the held Enter fix on December 18

Driver `8fb12fb` used commit `7f8526c` and bundle `99b358f401c6` for
all 14 tasks on three completed restores per browser. All 12 menu and
dialog executions passed. Neither fixture recorded a repeated keydown
in these full runs. The focused Firefox series below did capture one.

| Browser | Passed | Consistency | Cases retried | Case time | Completed boots | With aborts |
| ------- | -----: | ----------: | ------------: | --------: | --------------: | ----------: |
| Chrome  |  39/42 |        100% |          1/42 |     20:58 |           29:53 |       29:53 |
| Firefox |  32/42 |       97.6% |          3/42 |     21:26 |           26:29 |       36:28 |

- Chrome never requested the full Banana label on Enter in `filter-fruit`.
  All six comboboxes stayed closed after commit and submitted `banana`.
  Firefox described the full field value on all three completed runs.
- Firefox omitted “Name required” and requested “Cleared text” on Android
  Back three times each. The form submitted Ada and the textarea submitted
  Hello in all three runs.
- Firefox never requested “Draft saved” automatically. Twice, the snackbar
  opened with the correct text. Once, TalkBack requested “Save draft,
  Button” but DOM focus stayed on the body before and after Enter. The
  snackbar was closed and the feedback was empty at observation time.
- On one Firefox `list-choice` run, ArrowDown selected Apple instead of
  Banana. Apple was active before and after the key. The value went from
  empty to `apple`. Neither this task nor `live-save` captured key events.

Three extra Firefox attempts stopped in `filter-fruit`. One Marionette
command timed out before any input (2:43). Speech failed to settle
after typing the query (3:38) and on ArrowDown (3:39). Together they
added 9:59 before rounding individual times. No partial attempt counts
toward behavior. All 71 passes remain `UNBASELINED`.

## Held Enter fix on December 18

Commit `7f8526c` consumes repeated Enter events when focus moves between
the trigger and popup. The desktop comparison below now leaves the
popup closed in all six held-key cases and all six single-press controls
in Chromium, Firefox and WebKit. The dialog kept Banana and the menu
recorded `opened`. A fresh press still works and ArrowDown still repeats.

Driver `8fb12fb` ran `fruit-dialog file-menu` on three fresh restores per
browser with bundle `99b358f401c6`. Both tasks passed on all six restores.
The input driver, snapshot and speech checks stayed unchanged.

| Browser | Passed | Cases retried | Case time | Completed boots | Aborts |
| ------- | -----: | ------------: | --------: | --------------: | -----: |
| Firefox |    6/6 |           3/6 |      4:43 |           10:09 |      0 |
| Chrome  |    6/6 |           0/6 |      5:34 |           14:37 |      0 |

Firefox retried startup twice, once and once to dismiss the default
browser prompt. On the third restore, Enter opened the menu and a
trusted keydown with `repeat=true` reached the focused menu before
keyup. New remained active. ArrowDown moved to Open file and the next
Enter activated it once. No other repeat flag was set.

These focused results remain `UNBASELINED`. They do not establish
full-suite readiness or resolve extra keydowns without a repeat flag,
missed TalkBack clicks or the reported speech failures.

## Menu and selection keyboard traces on December 17–18

Driver `8fb12fb` ran `fruit-dialog file-menu` in that order on three
independent restores per browser in each series. The component bundle
(`6912f790402c`), keyboard driver, snapshot and timing stayed fixed.
Pass counts cover behavior. All passes remain `UNBASELINED`.

| Fixture   | Browser | Passed | Cases retried | Case time | Completed boots | With aborts |
| --------- | ------- | -----: | ------------: | --------: | --------------: | ----------: |
| `16e3120` | Chrome  |    6/6 |           0/6 |      5:13 |           14:14 |       14:14 |
| `16e3120` | Firefox |    5/6 |           3/6 |      4:22 |            9:23 |        9:23 |
| `1ab211f` | Firefox |    4/6 |           3/6 |      6:45 |           12:10 |       12:10 |
| `1ab211f` | Chrome  |    6/6 |           0/6 |      5:08 |           14:05 |       17:49 |

Firefox retried startup on the first case of each restore. One extra
Chrome attempt stopped during heading navigation before any scenario
input, adding 3:43. Neither original missed action recurred. On every
completed restore, Enter reached the File actions button and opened
the menu on New. ArrowDown reached the dialog listbox with Apple active
and moved to Banana by keyup.

### Multiple keydowns during one action

In the first Firefox series a single ArrowDown action in the menu
produced four keydowns before keyup. TalkBack requested Open file, then
New. The cursor had returned to New. Enter activated New and a second
keydown reached the trigger, reopening the menu. The trace did not yet
include the repeat flag. Replaying the six menu cases using the settled
active item from each trace caught the wrong item at step 3. The original
checks first failed at step 4.

The second series checked the focused menu and its active item after
both Enter and ArrowDown. All six menus passed. Two Firefox dialog runs
failed at different points.

- Enter committed Banana, closed the dialog and returned focus to the
  trigger. A second Enter keydown with `repeat=true` reached that trigger
  before keyup. The dialog reopened. Navigation exhausted all 36 attempts
  to reach Submit.
- After TalkBack requested Submit fruit, Alt+Enter reached the select
  trigger. A repeated Alt+Enter reached the listbox and closed it again.
  No click reached Submit and the form did not submit.

On one passing Chrome run the initial Alt+Enter produced a trigger click
and two Enter keydowns with Alt held before keyup. Both keydowns had
`repeat=false`. The dialog closed and reopened on Apple. Preserve delivery
order and inspect targets even when the final state passes.

### Desktop comparison without TalkBack

Using the same fixtures in pinned Docker Chromium, Firefox and WebKit,
Tab to the trigger, press Enter and press ArrowDown. Call
`page.keyboard.down('Enter')` and wait for closure and trigger focus.
For the control, release Enter. For the held-key comparison, call
`page.keyboard.down('Enter')` a second time before releasing it.

All six controls stayed closed. All six held-key comparisons reopened
on the repeated keydown at the trigger. The dialog kept Banana and the
menu recorded `opened` in both conditions. This isolates the effect of
repeated activation after focus returns. It does not explain why the
emulator delivered extra events or why Firefox missed the submit click.

## Unordered word replay on December 17

Driver `8fb12fb` replayed the two completed matrices below using the
same strict field checks on both. Only the required speech patterns
for `filter-fruit` changed. They require the whole word Fruit on arrival
and Banana on Enter. “Collapsed” is optional in the same utterance.

The latest 84 executions kept all 600 assertion outcomes, transcript
text and case statuses. Chrome passed 38/42 and Firefox passed 31/42.
All qualifying utterances included “collapsed”. The four missing
Banana announcements on Enter still failed.

On the earlier 84 executions the stricter field checks gave 41/42 in
Chrome and 31/42 in Firefox with either required speech format. Two
Chrome runs requested “Banana replaced ban, Banana” without “collapsed”.
Both gained an optional word warning and remained `UNBASELINED`. The
field pattern already permits replacement feedback. No exclusion was
needed. These were offline comparisons of existing captures.

## Component rerun with stricter speech checks on December 17

Driver `63988ee` checked forbidden speech on every navigation press and
required destination speech on the final press. Scenarios at `a5a016c`
required the complete field value in descriptions on steps 6 and 7.
Replaying the previous matrix with both changes gave 41/42 in Chrome and
31/42 in Firefox. The new runs used the same bundle (`6912f790402c`),
keyboard driver and snapshot.

| Browser | Passed | Consistency | Cases retried | Case time | Completed boots | With aborts |
| ------- | -----: | ----------: | ------------: | --------: | --------------: | ----------: |
| Chrome  |  38/42 |       97.6% |          0/42 |     21:24 |           30:23 |       35:10 |
| Firefox |  31/42 |       95.2% |          3/42 |     23:46 |           28:51 |       38:01 |

Each browser completed three restores. Only Chrome's first case waited
for reader binding. Firefox retried startup once per restore to dismiss
the default browser prompt. All 69 behavioral passes remain `UNBASELINED`.

- In all six `filter-fruit` runs the popup stayed closed on Enter and
  through navigation to Submit. The field showed Banana and the form
  submitted `banana`. Chrome never requested the full label on Enter.
  Firefox requested only “b deleted” once. Its next press produced
  “Banana” and the second reached Submit. Neither press contained a
  stale field description. Later speech cannot satisfy the Enter check.
- In one Chrome `file-menu` run Enter left the menu closed with no speech
  request. ArrowDown opened it on New. The final Enter produced no outcome.
  In one Firefox `fruit-dialog` run ArrowDown left Apple active without
  a speech request and the form submitted `apple`. The evidence does not
  establish whether either initial key reached the page.
- Firefox missed both automatic feedback messages and requested “Cleared
  text” on Android Back in all three runs. Chrome passed all three tasks
  each time.

Two interrupted restores count only toward wall time. Chrome stopped
after 4:47 on `filter-fruit` step 2 (Alt+Enter). The private timeout
record contained only autofill, keyboard and window requests. Firefox
stopped after 9:10 on an incomplete speech record while opening `message`,
before its first key. Earlier in that attempt, Enter produced “Banana,
Edit box, ban, Fruit” despite the form submitting `banana`.
No golden or snapshot changed.

## Full component matrix after the startup fix on December 17

Driver `790386c` ran all 14 tasks on three Chrome restores and then three
Firefox restores. The bundle SHA-256 prefix was `6912f790402c`. The scenarios
matched `d458cc5` plus a step 7 copy of the stale-query `forbid`. All six
restores completed on the first attempt.

| Browser | Passed | Consistency | Cases retried | Case time | Completed boots | Aborted |
| ------- | -----: | ----------: | ------------: | --------: | --------------: | ------: |
| Chrome  |  41/42 |       97.6% |          0/42 |     14:10 |           22:49 |       0 |
| Firefox |  32/42 |       97.6% |          3/42 |     17:02 |           21:54 |       0 |

Only Chrome's first case recorded reader binding checks (4, 2 and 6 checks
over 3.0, 1.2 and 4.2 seconds). Firefox retried startup once, once and
twice to cancel the default browser prompt. No completed case replayed input.

- `filter-fruit` stayed closed at step 7, kept Banana in the field and
  submitted `banana` on all six restores. Firefox did not reopen the popup.
- Chrome requested only “ana” on Enter on one restore. The other two added
  “Banana replaced ban, Banana” and passed.
- On one Firefox restore Enter produced “Banana, Edit box, b, Fruit”.
  The step 6 pattern only rejected `ban`, so the case passed. Typing speech
  on that restore was “an”. Commit `158fa39` broadened the check to catch
  shorter queries. Replaying 34 earlier `filter-fruit` runs flagged only the
  three known `ban` descriptions and two with `b`. Under the new rule this
  Firefox series passes 31/42.
- On one Firefox restore `fruit-dialog` ArrowDown produced no speech and
  left Apple active. Enter committed Apple and the form submitted `apple`.
  The key followed the dialog announcement by at least 1.5 seconds with
  focus already in `rc-select`. Three fresh restores passed the task with
  1, 2 and 2 startup retries in 6:22. This is the only such failure in
  17 recorded Firefox runs. The evidence cannot show whether the key
  reached the page.
- Firefox live regions stayed silent and the textarea announced “Cleared
  text” on all three restores. Chrome announced both messages each time.

All passing results remain `UNBASELINED`. No golden or snapshot changed.

### Clean rerun attempts

A clean series at `158fa39` used the same driver, bundle and snapshot.
Only one of five restores completed. Four attempts stopped and took
23:47 from boot to shutdown.

| Browser | Boot       | Stopped at             | Reason                     | Time |
| ------- | ---------- | ---------------------- | -------------------------- | ---: |
| Chrome  | `e19145bb` | `filter-fruit` step 2  | Speech did not settle      | 4:32 |
| Firefox | `872fb0cb` | `required-name` step 2 | Speech did not settle      | 7:18 |
| Chrome  | `0b05efb4` | `file-menu` step 2     | Incomplete TalkBack record | 7:55 |
| Firefox | `8a2b8d05` | `filter-fruit` step 3  | Speech did not settle      | 2:32 |

Three stops came on the second step. On Firefox `8a2b8d05`, step 2
completed with “expanded” and the popup open. Speech failed to settle
on Control+A at step 3. Before stopping, the first Firefox attempt failed
`file-menu`. The menu opened one step late and the action did not run.
The second Chrome attempt recorded only system speech when `filter-fruit` opened.
That runner did not keep speech from a stopped step, so these records
cannot show what TalkBack was saying. The host had free memory and no
out-of-memory events.

Firefox `b637f3b0` completed all 14 tasks in 8:25 with one startup
retry. It failed only the three known feedback tasks. `filter-fruit`
named Banana as the field value and stayed closed. Chrome `0b05efb4`
again requested only “B replaced b” and “ana” on Enter.

## Chrome startup after window inspection on December 16

An attempt stopped before input on a TalkBack request without queue
information. A separate startup probe found that UI Automator had returned
while TalkBack was still reconnecting. A request with missing options
appeared 2.68 seconds after inspection. The reader was still unbound at
3.98 seconds and bound by 5.10 seconds.

The driver now waits for binding before it starts the first heading
capture. It still rejects incomplete speech during capture. Three fresh
restores waited 4.71, 1.88 and 3.15 seconds. Each reached the fixture
heading without a retry and ran the first two component tasks.

- `fruit-dialog` passed all three times and remains `UNBASELINED`.
- `filter-fruit` stayed closed through navigation and submitted `banana`
  each time. All three Enter steps failed the required speech check.
  The raw requests were “B replaced b” and “ana”.

The six tasks took 5:03. The completed restores took 13:45 including
startup and shutdown. The earlier aborted attempt took 3:25 and the
diagnostic probe took 3:36. Keep these costs separate from a full matrix.

## Firefox composition after selection on December 16

One Firefox restore exposed a popup reopening between Enter and submission.
Gboard repeated the unchanged label Banana as the reader moved to Submit
fruit. The list reopened with Apple active while Banana stayed selected.
Submitting the form closed the list and sent `banana`. The earlier checks
at Enter and submission both passed.

The combobox now ignores unchanged composition input after selection.
The scenario checks that the popup stays closed, the field still shows
Banana and the native value remains `banana` when navigation reaches Submit.
Replaying this check against the original three traces caught the reopening.

| Firefox observation                                | Original build | Updated build |
| -------------------------------------------------- | -------------: | ------------: |
| Unchanged composition during navigation            |            1/3 |           1/3 |
| Popup open at Submit                               |            1/3 |           0/3 |
| Correct submission                                 |            3/3 |           3/3 |
| Old query in the spoken field description on Enter |            0/3 |           1/3 |

Both composition sequences contained three `insertCompositionText` events.
The last had `isComposing` false. The updated list stayed closed through
all three. A browser regression test reproduced the reopening on the old
code and verified that changing the text still opens and filters the list.

The stale description occurred on a different restore without repeated
input. The Enter keydown began with `ban`. Within 16 ms the field showed
Banana, the select held `banana` and the popup reported closed. Firefox
focus events in TalkBack's log included Banana. At 1,561 ms the raw speech
request included “Banana, Edit box, ban, Fruit”. The logs establish the
order of observations. They cannot identify which layer supplied the old
query or establish what a listener heard. Keep the speech failure open.

Each restore also exercised a labeled plain input that replaced `ban` with
Banana on Enter. All six plain inputs requested only “b deleted” on Enter,
submitted Banana and named Banana on backward navigation. All six comboboxes
also produced “b deleted” before the longer announcement.

These paired diagnostics used temporary event listeners and extra backward
navigation after submission. They are separate from the full matrix.
The original three restores took 12:30 and the updated three took 12:15.

## Full component comparison on December 16

Three independent restores per browser ran all 14 tasks in order on the
same build as the [focused feedback tests](#chrome-and-firefox-live-feedback-on-december-16).
All 336 checks of state, focus and outcomes passed. Eleven executions
failed a speech check. All other results were `UNBASELINED`.

| Browser | Behavior passed | Tasks passing all three runs | Consistency | Retried cases |
| ------- | --------------: | ---------------------------: | ----------: | ------------: |
| Chrome  |           40/42 |                        13/14 |       97.6% |          0/42 |
| Firefox |           33/42 |                        11/14 |        100% |          3/42 |

Consistency counts agreement with each task's most frequent outcome.
Firefox repeated the same three failures on every restore. Neither browser
met the requirement that every task pass three times.

- **Live feedback** matched the focused runs. Chrome requested “Draft saved”
  and “Name required” three times each. Neither appeared in Firefox's raw
  or filtered update speech. Both browsers displayed the messages, kept
  focus in the expected place, cleared the error and submitted Ada.
- **Textarea** retained and submitted Hello on all six restores. Firefox
  requested “Cleared text” on all three keyboard dismissals. Chrome's
  typing echoes varied, with no such request.
- **Filtered combobox** committed and submitted Banana on all six restores.
  Twice in Chrome, “B replaced b” was followed by an interrupting “ana”
  after 35 or 211 ms. Neither raw sequence contained the full label.
  The third included “Banana replaced ban, Banana”.

### Stale query on Enter

Firefox named Banana on all three commits. Twice the same request also
said “Edit box, ban, Fruit”. The input already showed Banana when sampled
after Enter. The third request said “Edit box, Banana, Fruit”.

The updated `filter-fruit` check rejects the old query as the edit-box
value on Enter. It allows replacement speech mentioning the query.
Replaying the 84 captures changed only those two Firefox results. With
this check **Firefox passes 31/42 and Chrome passes 40/42**. Both show
97.6% consistency. The table above preserves the original live results.

Two separate live checks used the new rule on fresh restores. Firefox
named Banana in both positions and passed. Chrome requested “B replaced b”
and “ana”, failing only the full-label requirement. Both submitted
`banana`. These checks took 2:55 and 4:03 respectively and are outside
the full-suite totals.

### Runtime and review

| Browser | Case time | Completed restores | Aborted attempts | Total |
| ------- | --------: | -----------------: | ---------------: | ----: |
| Chrome  |     14:35 |              23:17 |            13:42 | 36:59 |
| Firefox |     16:28 |              21:21 |            03:05 | 24:26 |

Times are minutes and seconds. The six completed restores took 44:38
including setup and shutdown. Five aborted attempts brought the total to
61:25. Each replacement started the full suite on a fresh restore.

Four Chrome attempts stopped before the first task. TalkBack missed the
heading after one refocus on one attempt. Three stopped on incomplete
speech records. One diagnostic showed text and null hints without the
queue mode or flags needed to assess interruptions. Firefox stopped once
when speech failed to settle during filtering. Its three completed runs
recorded one, two and one startup retries while handling the default
browser prompt.

Among tasks passing all three original runs, filtered transcripts varied
for Chrome's fruit dialog and textarea and Firefox's filtered combobox.
One Chrome dialog transcript omitted the list name and size while retaining
“Apple, 1 of 2”. Keep this context change visible in review. No speech
baselines were approved.

## Chrome and Firefox live feedback on December 16

TalkBack requested both messages in Chrome on all three restores. Neither
message appeared in the Firefox speech requests. All twelve executions
passed their DOM and focus checks. The browsers used the same emulator
profile, keyboard driver, scenarios and component bundle.

| Task            | Expected message | Chrome raw | Chrome filtered | Firefox raw | Firefox filtered |
| --------------- | ---------------- | ---------: | --------------: | ----------: | ---------------: |
| `live-save`     | Draft saved      |        3/3 |             3/3 |         0/3 |              0/3 |
| `required-name` | Name required    |        3/3 |             3/3 |         0/3 |              0/3 |

Each count measures requests for the message during the update step.
The empty snackbar status changed to “Draft saved” while focus stayed on
Save draft. The empty alert changed to “Name required” while focus stayed
in the invalid field. Typing Ada cleared the alert. Enter submitted Ada.

The Firefox snackbar update produced no speech request. The only request
during validation described the keyboard opening. In Chrome, filtering
removed keyboard and browser announcements while preserving the messages.
This difference was present before filtering. The logs cannot establish
what a listener heard or which layer caused the difference. See the
[plain HTML comparisons](#live-region-comparison).

All six Chrome results are `UNBASELINED`. The snackbar transcript matched
across restores. The filtered typing feedback in `required-name` varied
between “Ada”, “a” and “da” as successive requests interrupted earlier ones.
The validation message and submitted value were consistent. Keep typing
variation separate from the required error announcement.

| Browser | Case time | Completed boots | Including aborted attempts | Cases with retries |
| ------- | --------: | --------------: | -------------------------: | -----------------: |
| Chrome  |     03:18 |           11:58 |                      15:18 |                0/6 |
| Firefox |     03:44 |           08:33 |                      08:33 |                3/6 |

Times are minutes and seconds. Chrome waits two minutes per boot for startup
restarts. One additional Chrome attempt stopped before input when the runner
could not verify an unobscured WebView. It took 3 minutes 20 seconds. A fresh
restore ran both cases. The failed attempt recorded zero retries because the
driver saved the count only on success. A subsequent fix preserves retry
counts on failure. Firefox recorded 1, 1 and 2 startup retries on the first case.

The bundle, scenarios and fixture script had SHA-256 prefixes `294e976843fc`,
`fdd4cf666e44` and `4591544c268f` respectively. All 14 Docker Chromium tasks
passed. In separate in-memory replays, adding the expected speech to copies
of the Firefox captures produced six passing controls. The six Chrome captures
passed unchanged. Each set detected all 21 individual faults, covering
missing speech, absent or premature messages and stale alerts. Substituting
Firefox's filtered update speech into Chrome's successful steps failed only
the speech assertion. The original evidence and goldens remain unchanged.

## Full Firefox selection rerun on December 16

Across three complete restores, 30 of 36 executions passed their behavioral
checks. Of those, 24 matched their transcript and six need speech review.
Every case repeated its behavioral outcome across all three boots.

| Selection mode | Select passes | Combobox passes |
| -------------- | ------------: | --------------: |
| Automatic      |           6/6 |             6/6 |
| Dialog         |           6/6 |             6/6 |
| Forced popover |           0/6 |             6/6 |

Both single and multiple forced select popovers failed on every boot. TalkBack
targeted the Android view named Apple. The popup stayed closed, focus stayed
on the heading and only Apple was submitted. These were activation failures.
The editable single popover passed the stricter stale-value check three times.

Review of the six changed transcripts found three distinct differences.

- The multiple combobox popover announced collapse on Escape on all three
  boots. Focus stayed on the trigger and both values remained selected.
  The silent golden predates the [Escape correction](#keyboard-driver-correction).
  Keep the open-state and focus checks when reviewing its replacement.
- Two single comboboxes omitted a repeated “Banana” on Enter, once each in
  automatic and dialog mode. Both still named the field and the chosen fruit.
  Treat these as differences in repetition.
- One automatic multiple select still named Apple, Banana and Done, but
  omitted the option positions and list context in the raw requests. Keep
  that loss of context separate from the two repetition differences.

Cases took 23 minutes 18 seconds. The three completed boots took 28 minutes
7 seconds including setup and shutdown. Each recorded one startup retry
when Android asked to make Firefox the default. A separate attempt stopped
in the first native picker because speech did not settle. Including that
attempt brings total run time to 30 minutes 24 seconds. The replacement
boot ran all twelve cases with the same capture deadline. The incomplete
attempt was excluded from the behavioral comparison.

## Focused Firefox comparison on December 16

Four single-selection cases ran on three fresh restores. Each case repeated its
behavioral outcome on every boot. Nine of 12 executions passed, including two
speech reviews. The forced select popover failed all three times.

| Case                      | Boot 1 | Boot 2 | Boot 3 | Submitted |
| ------------------------- | ------ | ------ | ------ | --------- |
| `select-auto-single`      | PASS   | PASS   | REVIEW | `banana`  |
| `select-popover-single`   | FAIL   | FAIL   | FAIL   | `apple`   |
| `combobox-auto-single`    | PASS   | PASS   | PASS   | `banana`  |
| `combobox-popover-single` | PASS   | REVIEW | PASS   | `banana`  |

TalkBack found Apple in the forced select popover and requested a click on
an `android.view.View` named Apple. The control stayed closed and DOM focus
stayed on the page heading. Finding Apple rules out the known traversal miss.
In automatic mode the select opened the native picker and committed Banana.

On boot two the editable popover announced “expanded” without repeating the
field description. On boot three the automatic select announced an additional
“Apple” on opening. Neither changed the selected value. No editable popover
repeated the stale description at commit observed in the earlier series.

Case time was 8 minutes 15 seconds. Wall time was 13 minutes 11 seconds.
The first case on each boot recorded startup retries (2, 2 and 1 respectively)
while handling Android's default-browser prompt and checking the window.
The driver tapped Cancel once per boot. No scenario input was replayed.
Five earlier attempts took about 8 minutes 42 seconds through their final
evidence writes, excluding shutdown and separate diagnostics. Three stopped
at the prompt and two stopped on valid keyboard hints.

The selection page SHA-256 started with `8b43fc8dc269` and the scenario file
with `ac4dc5fe94aa`. Both were checked before and after every completed boot.
These results cover four of the twelve selection scenarios.

## Selection evidence review on December 16

The single editable popover now rejects an edit-box description that still
names Apple on Enter after reaching Banana. A deletion or replacement can
legitimately mention Apple. Replaying 192 earlier executions with this
additional check changed one Firefox result from review to failure. TalkBack
requested “Banana, Edit box, Apple, Fruit” while the form submitted `banana`.

These counts apply both the new check and the interruption rule described in
the phone comparison to the most recent **full** selection series for each
browser. Replay uses captured requests and cannot recover missing log lines.

| Browser | Matched | Review | Failed |
| ------- | ------: | -----: | -----: |
| Chrome  |      13 |     23 |      0 |
| Firefox |      25 |      4 |      7 |

Nine Chrome reviews changed only repetition. Fourteen changed context such
as a label, list position or popup description. Three Firefox reviews added
collapse speech on Escape and one dropped a repeated value. The original
measurements below and all speech goldens remain intact.

The capture tests injected seven failures into each of comparison, acceptance
and replacement. All 21 runs stopped with exit code 2 and preserved the
temporary golden. All three intact controls passed. Dropping a truncated
“Cleared text” request after a valid “Banana” had previously let all three
modes succeed. The parser now rejects incomplete requests and recognizes
complete queued keyboard hints that omit a text field.

## Physical phone comparison on December 16

A Moto G Stylus (2025) ran Android 16, Chrome `159.0.8154.58`, TalkBack
`17.2.0.1032531236` and Gboard 18.6.9. The same built combobox and a plain
input each received three trials. Each began with direct field focus, then
typing, ArrowDown and Enter. Each field kept focus and displayed `Banana`.
All six forms submitted the expected value. These were focused keyboard
checks with synthetic input. Touch traversal and physical keys remain open.

- With Android input through Gboard, both `ban` and `Ban` ended in “ana”
  on both fields. On the combobox, TalkBack requested a full label, queued
  “collapsed”, then requested an interrupting “ana” just 2 and 8 ms after
  the full label respectively. Both fail the full-label speech check.
- With Chrome DevTools key events, both fields received `ban` without
  composition and TalkBack requested “Banana replaced ban. Banana”.
  A DevTools pass alone would have missed the Gboard result.

The runner previously checked only the next utterance for interruptions.
The queued “collapsed” let both full labels count as successes. It now
checks all preceding requests within the existing 500 ms window. This
estimates interruptions from TalkBack logs. It cannot verify audible output.
Replaying 836 captured steps across 192 earlier emulator cases changed 36
steps and moved 18 Chrome transcripts from match to review. Every behavioral
result stayed the same. The historical counts below describe the original
runs. No goldens changed.

### Simulated keyboard follow-up

On the same phone and build, 12 further trials began with direct field
focus. After typing and ArrowDown, Enter accepted Banana in ten trials
and Escape canceled the filter in two. Focus stayed in the field. In all
12 trials Tab reached the submit button, TalkBack named it and Enter
submitted the expected value.

The text at the Enter keydown distinguished the ten completions. All
four with `ban` included the full replacement. All six with `Ban` ended
with only “ana” after interruption filtering. The table separates typing
from the keys used for navigation and submission.

| Typing                 | Keys     | Query        | At Enter | Fields   | Full label |
| ---------------------- | -------- | ------------ | -------- | -------- | ---------- |
| Android through Gboard | Android  | `ban`, `Ban` | `Ban`    | Both     | 0/4        |
| DevTools               | DevTools | `ban`        | `ban`    | Both     | 2/2        |
| DevTools               | DevTools | `Ban`        | `Ban`    | Both     | 0/2        |
| Android through Gboard | DevTools | `ban`        | `ban`    | Combobox | 1/1        |
| DevTools               | Android  | `ban`        | `ban`    | Combobox | 1/1        |

In both lowercase Android-only trials Gboard changed `ban` to `Ban`
before Enter reached the field. DevTools reproduced the suffix without
composition when given `Ban` directly. This association on one phone
does not establish which layer chose the speech.

Both Escape trials closed the combobox, cleared the filter, announced
“Cleared text” and submitted an empty value. The input recorded Escape
keyup on both paths and keydown only with DevTools. These checks verify
the outcome without assuming which handler closed the popup.

## Filtered combobox speech on December 15

`filter-fruit` now checks that the editable input contains `ban` after typing.
On Enter it must show `Banana`, retain focus and report the popup closed.
The native select must hold `banana` and the form must submit that value.
TalkBack must still say “Banana” on Enter. Replaying a successful trace from
each browser with one fault at a time caught stale input text, lost focus,
an incorrect native value and speech limited to “ana” independently.

On one restore, temporary listeners recorded composition, input, key and
focus events alongside TalkBack. The plain control was a labeled text input
that suppressed ArrowDown and replaced its value with `Banana` on Enter.
It had no popup or combobox role. The announcement variant used the existing
localized selection message on `rc-select-change`. All 12 trials kept input
focus on Enter and submitted the chosen fruit. The plain form submitted
`Banana` as text. The combobox submitted the option value `banana`.

| Browser | Field and query                          | TalkBack on Enter                                                       |
| ------- | ---------------------------------------- | ----------------------------------------------------------------------- |
| Chrome  | Combobox, `ban` × 3                      | Twice “ana”, once “Banana replaced ban, Banana”                         |
| Chrome  | Plain, `ban`                             | “Banana replaced ban, Banana”                                           |
| Chrome  | Combobox and plain, `Ban`                | Both ended with only “ana”                                              |
| Chrome  | Combobox, `nan`                          | “ana” after the keyboard changed `nan` to `Ban`                         |
| Chrome  | Combobox with status, `ban` × 2          | “Banana, selected” once after “ana” and once after the full replacement |
| Firefox | Combobox, `ban`, with and without status | Both announced Banana and collapse. Neither spoke the added status.     |
| Firefox | Plain, `ban`                             | Only “b deleted”                                                        |

In all three ordinary Chrome trials, composition changed `ban` to `Ban`
before the Enter keydown. Two raw transcripts contained “B replaced b”
followed by an interrupting “ana” 196 and 104 ms later. Neither contained
the full label. The plain `Ban` trial reproduced the suffix without any
custom element or capitalization change. This comparison cannot isolate
which part of the browser, keyboard or reader produced the difference.

Keep the full-label requirement. The extra status can repeat a complete
announcement, so it remains an experiment. Compare both fields on a physical
device with a newer Chrome build, using the device keyboard and a hardware
keyboard separately. Record the query immediately before Enter, the label
afterward, speech in order and the actual submission.

These trials used one boot and the same component bundle as the earlier
pilot. Two prior Chrome starts stopped before any steps, once after two
silent heading checks and once on a debugging socket error. Exclude these
diagnostics from the three-boot totals.

On a fresh restore without diagnostic listeners, both browsers passed all
11 checks with zero retries. Chrome spoke the full replacement and Firefox
announced Banana and collapse. The cases took 74.8 and 61.9 seconds
respectively. Both remain `UNBASELINED`. One successful restore leaves the
intermittent Chrome speech failure open.

## Chrome selection after the startup check

On December 15, all **36 of 36** selection executions passed their behavioral
checks on three independent restores. Consistency was 100% with zero retries.
The scenarios took 22 minutes 56 seconds. Total elapsed time was 31 minutes
34 seconds including startup and shutdown. Twenty-three transcripts matched
their goldens. Thirteen need review for differences such as an extra “Fruit”,
list position, or wording on entering and leaving the popup. No goldens changed.

On one diagnostic restore, TalkBack announced a plain page heading, then a
Chrome zoom tip interrupted navigation before the button. The selection
control was reachable on the same restore. After each of three UI Automator
inspections, TalkBack reached both the selection control and the plain button.
TalkBack was bound before and after each inspection. This comparison did not
establish the cause of the earlier run that stayed in the browser toolbar.

The driver now checks the first Chrome page before sending scenario input.
TalkBack must announce the focused heading. On the selection page it must
also read the case heading on Alt+ArrowRight and return to the page heading
on Alt+ArrowLeft. The check uses fixture headings so a missing component
label or failed interaction still fails its own scenario.

With the previous 2.5-second startup interval, one restore focused the heading
twice without announcing it. The driver stopped with a setup error before
the first case. That attempt cost 3 minutes 20 seconds. A separate diagnostic
also lost its initial debugging connection. The completed series used a
12-second interval before the first browser inspection. All three restores
passed the heading check on the first attempt. Keep these results separate
from the earlier series and monitor startup errors on future runs.

On a separate restore, Chrome and Firefox each passed the behavioral checks
for `fruit-dialog` and `filter-fruit` without retries. Chrome announced the
component fixture's single heading and spoke “Banana replaced ban, Banana”
on commit. Both browsers submitted Banana. These four results remain
`UNBASELINED`. The earlier partial announcements still need investigation.

## December 15 rerun with corrected keys

Each row covers three independent restores of the same snapshot. The component
scenarios were at `6b7cdbd`. Every component run reported the same bundle digest
as the first Chrome pilot. Selection used the same built documentation page.
The runner checked the snapshot manifest on every restore. Speech goldens stayed
unchanged. The earlier observations below explain why the driver changed.

| Workload           | Checks passed | Consistency | Cases retried | Case time (mm:ss) | Wall time (mm:ss) |
| ------------------ | ------------: | ----------: | ------------: | ----------------: | ----------------: |
| Chrome selection   |         24/36 |       66.7% |          1/36 |             41:34 |             50:10 |
| Firefox selection  |         30/36 |        100% |          0/36 |             22:41 |             26:38 |
| Chrome components  |         40/42 |       97.6% |          2/42 |             14:16 |             22:47 |
| Firefox components |         36/42 |        100% |          0/42 |             16:16 |             20:38 |

Consistency measures agreement across boots, including repeated failures.
Wall time includes startup and shutdown for completed runs. Four additional
Chrome selection attempts stopped during the second case and cost 8 minutes 48 seconds.
The four series took 2 hours 9 minutes 1 second including those attempts.
This excludes separate diagnostics, build time and human review.

### Selection

- **Chrome** passed all 12 cases on each of the first two completed boots.
  Twenty-one transcripts matched and three need review. On the third boot
  TalkBack cycled through the browser toolbar and “Web View” on all 432
  traversal attempts. The browser stayed in front, TalkBack was bound, and
  DOM focus stayed on the page heading. All 12 cases failed before reaching
  Fruit. The [startup comparison](#chrome-selection-after-the-startup-check)
  records the follow-up.
- **Firefox** matched 25 transcripts and needs review on five. Escape closed
  the multiple combobox on all three boots and announced the collapse. One
  single combobox commit named both Banana and the previous value, Apple.
  Review that mixed announcement separately from variations in repetition.
  Both forced select popovers failed on every boot as described in the
  [activation trace](#firefox-activation-trace). That trace recorded click
  targets separately. The initial device filter omitted them from the Firefox
  selection reports. The corrected filter captured targets in subsequent runs.

Chrome exited during startup even on a restore with guest radios disabled.
Android logged Chrome sending itself signal 9. On each completed selection
boot the restored Chrome process exited during a two-minute wait after
TalkBack bound. The Chrome matrix now waits before opening its first page.
Mid-run exits still invalidate the run.

### Components

- **Chrome** spoke the full Banana replacement on the first boot. On the other
  two boots, “B replaced b” was interrupted by “ana” after 75 and 103 ms.
  Neither raw commit contained the full value. Keep the required announcement
  even when the selection and submission succeed.
- **Firefox** omitted both live messages on all three boots. It also announced
  “Cleared text” on keyboard dismissal while retaining and submitting Hello.
  The original task checked the label, value, validity and submission. A new
  forbidden-speech assertion rejects that contradiction. Replaying all 84
  component executions changed only those three results, leaving **33/42**
  Firefox passes and **40/42** Chrome passes. The table reports the original
  live assertions. A separate live check of the updated task confirmed both
  results. Chrome passed with two retries. Firefox failed only the speech
  check with no retries. Both forms submitted Hello.
- **Both browsers** announced the slider boundaries and retained the expected
  native values on all six boots. Successful component cases still require
  speech review before baseline approval.

### Deliberate regressions

On a separate Chrome restore, four temporary copies of the built fixtures
passed their behavioral assertions. Each paired change below failed the
intended check. The fixture bundle and expectations stayed the same within
each pair. These eight diagnostic executions are outside the matrix totals.

| Task     | Change to the test page                                                           | Observed failure                                                        |
| -------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Switch   | Remove the input's accessible name. Use Tab and two Space presses in both copies. | TalkBack said “Off, switch” without “Notifications”.                    |
| Listbox  | Add `multiple` to the single-selection task.                                      | ArrowDown reached Banana while selection and value stayed empty.        |
| Dialog   | Focus the heading 100 ms after the native dialog closes.                          | The heading took focus and TalkBack read it instead of Edit settings.   |
| Snackbar | Set `aria-hidden="true"` on the snackbar host.                                    | It opened and focus stayed on the button, but “Draft saved” was silent. |

## Original Chrome selection fixture

Across three completed snapshot boots, 33 of 36 scenarios met their behavioral assertions.
Of those, 24 matched the original transcripts and nine needed speech review. One scenario
needed a startup retry. The runs took 29 minutes 32 seconds in total, excluding boot and
setup. The third completed run used the same scenarios and snapshot with an added foreground
guard and a more direct route from the page heading. Treat these as development measurements.

Every boot reproduced the same failure in `combobox-popover-multiple`. Enter selected Banana
and the step labeled Escape left the popover open. Focus stayed on the trigger. The form
still submitted Apple and Banana, and the legacy transcript could match. See the
[keyboard driver correction](#keyboard-driver-correction) before interpreting these runs.

## Original Chrome component fixture

The pilot bundles the aggregate define entry and serves synthetic tasks on loopback.
The component bundle SHA-256 was
`294e976843fc479ca3354310c6d1d0b3db4799ecdf85b995118b70013b5a630f`.

Across three completed boots, 39 of 42 executions met their behavioral assertions.
These are unapproved observations. No new goldens were written. Total case time was
14 minutes 56 seconds. Three executions needed a retry during startup or transport checks.
All 14 tasks had consistent behavioral outcomes across boots, including one consistent failure.

In `filter-fruit`, typing `ban` reduced the options to Banana. The active option and form
value were correct. At commit, normalized speech was only “ana” on all three boots. TalkBack
spoke the full value in an earlier targeted run. Investigate composition and replacement
announcements on another Chrome version before changing the expectation.

In the first series, the slider's End key left its value unchanged and Chrome lost
foreground twice. That series used ArrowRight to move from 80 to 90 to 100 and
checked that another press could not exceed 100. See the corrected key mapping below.

The textarea can still be composing while TalkBack reads the entered characters.
Check the native value after dismissing the Android keyboard, then use reader navigation
to reach the submit button. Evaluate Escape followed by Tab separately on real hardware.

## Original Firefox selection fixture

The updated snapshot includes completed Firefox 162.0 onboarding. Chrome remains the
default browser. Both browsers passed the TalkBack readiness check after a Chrome
startup retry. The following measurements exclude those setup checks.

Across three independent restores, 27 of 36 executions passed the behavioral checks.
Of those, 21 matched the original transcripts and six needed speech review. Case time
totaled 22 minutes 54 seconds with zero retries. All 12 scenarios repeated their
behavioral outcomes on every boot. All automatic and dialog cases passed. The speech
differences included omitted list positions and a change in how often TalkBack spoke
the selected value. The original speech goldens remain unchanged.

Both `select-popover-single` and `select-popover-multiple` failed on every boot.
TalkBack announced Apple, but Alt+Enter left the control closed. DOM focus stayed on
the page heading and the form submitted only Apple. The documented Firefox traversal
limitation requires the search to miss Apple and reach Submit fruit. Keep these
activation failures separate from that traversal failure.

In `combobox-popover-multiple`, the step labeled Escape left the popover open on every boot, as in
Chrome. The transcript matched and the form submitted both values on all three boots.
The open-state check caught the failure.

### Firefox activation trace

On a fresh restore with TalkBack 16 and Firefox 162, both forced select popovers
gave the same result. After Fruit, TalkBack announced just “Apple”. On Alt+Enter,
TalkBack logged a click request for the accessibility-focused `android.view.View`
with text “Apple” and reported success. Neither the document nor the open shadow
root received pointer, mouse, click or keyboard events for that shortcut.
The trigger stayed collapsed, DOM focus stayed on the heading, and the next
reader stop was “Submit fruit, Button”. Both forms submitted only `apple`.

On the same restore, Tab focused the trigger and announced “collapsed, Fruit”.
Enter opened the list and ArrowDown reached Banana. Enter committed `banana` in
single mode. Space followed by Escape committed `apple` and `banana` in multiple
mode. Both forms submitted the expected values and focus stayed on the trigger.

The reader's click request identifies its target. The page events and form
results establish whether activation worked. Keep both reader cases as `FAIL`
and retain the keyboard comparison as a diagnostic. Use the automatic mode
for touch devices and verify double-tap on physical hardware.

## Keyboard driver correction

On December 15, 2026, an event trace identified a driver error in the earlier
measurements. The emulator mapped keyboard scan code 1 to Android Back. In Firefox,
TalkBack logged `KEYCODE_BACK`, the software keyboard hid, and the page received no
Escape keydown. The multiple combobox remained open.

The driver now sends Android `KEYCODE_ESCAPE` for standalone Escape. On a fresh
restore, both browsers delivered a trusted Escape keydown to the input. The popover
closed, `aria-expanded` became false, focus stayed on the trigger, and the form
submitted Apple and Banana. Two targeted runs without diagnostic listeners passed
the behavioral checks in both browsers. Chrome matched its transcript. Firefox
announced the collapse where the old transcript recorded silence. Keep that
difference for review. The separate Firefox select popover still failed to open.

The driver also sends a tap in one emulator request after a trace showed an extra
repeated ArrowDown during selection. Each report records a keyboard driver digest.
The [December 15 rerun](#december-15-rerun-with-corrected-keys) keeps the
corrected results separate from the original measurements.

Both browsers returned focus to the launcher after Escape in the dialog and bottom
sheet checks. The `message` task uses `AndroidBack` to dismiss the keyboard. Both
browsers submitted Hello in targeted checks. Firefox still announced “Cleared text”
while retaining the value. In a separate test with actual Escape during composition,
Chrome left the native field empty and blocked submission. Retain both observations
for physical keyboard testing.

These were focused checks across separate restores. Some attempts stopped after
navigation, speech or transport errors. The final combobox check needed one retry
in Chrome. Keep these results separate from the original three-boot measurements.

### Slider boundaries

The emulator's built-in keyboard maps scan codes 102 and 107 to system Home
and End Call. The driver now uses `KEYCODE_MOVE_HOME` and `KEYCODE_MOVE_END`.
In both browsers, the native input received trusted Home and End keydowns.
TalkBack announced 0 and 100, the input value matched, and focus stayed on the
input. The first Chrome trace lost its DevTools connection after Tab. A fresh
restore completed the sequence without a retry. The volume task now checks
both keys and their speech after the ArrowRight boundary check. Retain
physical keyboard coverage for modifier shortcuts and device-specific mappings.

## Original Firefox component fixture

Firefox 162.0 completed 42 executions across three independent restores with zero
retries. Case time totaled 15 minutes 56 seconds. All 14 tasks produced the same
behavioral outcome on every boot. Of the 42 executions, 36 met every assertion and
remain `UNBASELINED` pending speech review. Six failed a required speech check.

Both browsers used the same component bundle and scenario definitions. The Chrome
runs preceded the Firefox onboarding snapshot update. Eleven tasks passed every
behavioral check in both browsers. Three tasks differed.

| Task            | Firefox passes | Chrome passes | TalkBack observation                                                                             |
| --------------- | -------------: | ------------: | ------------------------------------------------------------------------------------------------ |
| `filter-fruit`  |            3/3 |           0/3 | On Enter, Firefox announced Banana and Chrome announced only “ana”.                              |
| `live-save`     |            0/3 |           3/3 | The snackbar opened and focus stayed on Save draft. Only Chrome announced “Draft saved”.         |
| `required-name` |            0/3 |           3/3 | The invalid field retained focus and later submitted Ada. Only Chrome announced “Name required”. |

## Live-region comparison

On December 15, 2026, the same two messages went unannounced in plain HTML on
Firefox. The first restore compared six cases in Firefox and Chrome. Each used
Tab to reach the control and Enter to trigger the update. The message was visible
and focus stayed on the control in every case. The runner waited at least 12.5
seconds after Enter before moving on.

| Fixture                                            | Firefox announcements | Chrome announcements |
| -------------------------------------------------- | --------------------: | -------------------: |
| `live-save` and `required-name`                    |                   0/2 |                  2/2 |
| Plain status and required input with an alert      |                   0/2 |                  2/2 |
| Initially hidden status and button-triggered alert |                   0/2 |                  2/2 |

TalkBack logged window content changes in both browsers. Only the Chrome captures
included `TYPE_ANNOUNCEMENT` with the expected text. The raw Firefox speech records
also lacked both messages. Speech filtering cannot explain the difference.

On a second Firefox restore, the two component cases and their plain HTML equivalents
repeated the result. Replacing existing text, reserving space for the status region,
delaying the update by 1.2 seconds and adding explicit `aria-live="assertive"` to an
alert also produced no automatic announcement. After the observation period,
Alt+ArrowRight reached the expected message in all eight cases. For `rc-field`,
TalkBack first read “Please fill out this field.” and then “Name required”.

To reproduce without the library, open each example separately with TalkBack.
Tab to the control, press Enter, and listen before navigating forward. Leave the
required field empty.

```html
<button type="button" id="save">Save draft</button>
<div role="status" aria-live="polite" aria-atomic="true"><span></span></div>
<script>
  document.querySelector('#save').addEventListener('click', () => {
    document.querySelector('[role="status"] span').textContent = 'Draft saved';
  });
</script>
```

```html
<form>
  <label for="name">Guest name</label>
  <input id="name" name="guest" required aria-describedby="error" />
  <p id="error" role="alert"></p>
  <button type="submit">Send form</button>
</form>
<script>
  document.querySelector('form').addEventListener(
    'invalid',
    (event) => {
      event.preventDefault();
      document.querySelector('#error').textContent = 'Name required';
      event.target.focus();
    },
    true,
  );
</script>
```

These results isolate a difference in automatic announcements on the tested
Firefox and TalkBack configuration. They do not identify the responsible layer.
Keep the speech checks and goldens unchanged. Repeat the plain examples on a
physical Android device before choosing a workaround or filing a platform issue.

## Decision

Hold standalone extraction. Keep comparisons read-only until evidence has been reviewed.
Case timings exclude startup, aborted attempts and time spent correcting fixtures
and transport issues. Where available, wall time and interrupted attempts are
reported separately. Include those costs when evaluating scheduled runs.
No CI timing budget or automated release gate follows from this pilot.

[Aloud](https://github.com/IRS-Public/aloud) is worth revisiting for desktop drivers and
evidence provenance. Its Android capture uses a pinned TalkBack build, while this pilot
exercises the Play image's reader and browser keyboard paths. Keep the existing Android
driver for this comparison. Evaluate shared drivers before adding another desktop or
Apple integration. Any computed speech must remain separate from recorded utterances.
