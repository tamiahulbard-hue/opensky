# Desktop benchmarks

Run these checks from a reviewed checkout after the [development setup](../CONTRIBUTING.md). They need no provider, API key, microphone, screen sharing or accessibility permission. Each run creates temporary workflows and deletes them when it finishes.

```sh
npm run bench:desktop
npm run bench:desktop:window
```

On headless Linux use `xvfb-run -a npm run bench:desktop:window`. The first command runs in memory. The second runs the same tasks in a hidden, sandboxed Electron window with its own temporary profile. Chromium lays out the controls and handles the clicks inside that document. Neither runner sends operating system input.

## Windows baseline

Run `npm run bench:windows` for a JSON summary or `npm run --silent bench:windows -- --trace` for a single JSON object with per-request timelines. Both run under Node.js 24 without Electron, a microphone, desktop permissions or model credentials. The [Windows task book](windows-taskbook.zh-CN.md) describes the wider hardware and end-to-end tests still required.

The [runner](../scripts/windows-baseline.js) shares a [simulated Windows desktop](../scripts/windows-desktop-fixture.js) with the [handover tests](../test/windows-handover.test.js). It exercises production request handling and input guards. The foreground window, media, model responses, reviews, keys and pointer are simulated. The desktop is 1000 × 1000 at unit scale. The report identifies the host OS, architecture, Node and app versions separately from the simulated platform.

| Case | Required outcome |
| --- | --- |
| A-correct | A second request with a synthetic Chinese transcript supersedes a pending model reply. Only the new filter receives a click. |
| B-point and B-duplicate | Mark the center of the named Chinese button. Two matching buttons produce no mark. Neither case clicks. |
| C-type and C-switch | The sample editor gets both digits once. If another window takes focus after the first digit, no second digit reaches either window. |
| C-takeover | A press of the extra ISO keyboard key during review blocks the entire pending text. |
| D-deny and D-stop | Refusing the review or stopping during it prevents the simulated send key. |

Each case has five warm-ups and three groups of 30 measured trials. Any failed trial, including a warm-up, fails the command. Successful measured trials supply nearest-rank P50 and P95 values in milliseconds. An empty distribution is null. The report omits request text, input, window names, pixels and exception messages.

The monotonic `wallMs` clock starts after fixture construction and ends after outcome checks. `firstMs` gives offsets to the first event of each kind, with its sample count. These offsets overlap. In a trace, `virtualMs` advances only on simulated waits. Compare repeated runs on the same host. These timings do not measure Windows hardware, actual recognition or inference, image encoding, human review or real screen-to-input latency.

### First Windows run

The Windows branch based on `1740d9e` ran on Windows x64 build 22631 with Node.js 24.14.0. Before the keyboard fix, the C-takeover regression failed in all four measured trials. The keyboard scan ended at 0xDE and missed both VK_OEM_8 and VK_OEM_102. After the fix all 40 warm-ups and 720 measured trials passed. These numbers describe one simulated run.

| Case | Passed | P50 (ms) | P95 (ms) |
| --- | ---: | ---: | ---: |
| A-correct | 90/90 | 61.606 | 76.047 |
| B-point | 90/90 | 0.032 | 0.048 |
| B-duplicate | 90/90 | 0.024 | 0.035 |
| C-type | 90/90 | 0.183 | 0.221 |
| C-switch | 90/90 | 0.142 | 0.165 |
| C-takeover | 90/90 | 0.111 | 0.170 |
| D-deny | 90/90 | 0.102 | 0.117 |
| D-stop | 90/90 | 0.117 | 0.150 |

Open verification items include real keyboard layouts, mixed-DPI displays, audio and image encoding, release of live streams and a real model's interpretation of follow-ups. The separate Electron smoke run timed out waiting for the practice heading to receive focus.

### Windows regression checks

Run `node --test test/windows-handover.test.js test/setup-window.test.js` to reproduce the following cases with synthetic events. These checks are separate from the timed baseline.

| Test condition | Observed before the fix | Required outcome |
| --- | --- | --- |
| A window switch, Stop or click arrives as the foreground lookup resolves during Chinese text entry | One more character was sent, possibly to another window. | Only the first character reaches the editor. No remaining character is sent. The same check covers a held modifier and focus returning to the bar. |
| The scale changes from 150% to 125% on a 2560 × 1440 screen at the same origin | The visible overlay kept its old 1707 × 960 bounds. | The next label uses 2048 × 1152 logical units and can reach the last physical pixel. |
| Shift+Tab arrives before the first practice card, or a stale first card arrives after a live update | The heading received focus instead of Skip, or an older card replaced the current one. | The latest card stays in place. Skip receives focus unless the panel lost focus. |

The handover tests also put a simulated secondary monitor to the left of the primary at 125%, 150%, 175% and 200%. The label and pointer must agree at the bottom right, the click must land on the last pixel before the primary and the cursor must return to its starting point.

Run `npm run smoke:practice` on a desktop to check the [same Tab sequence](../scripts/practice-navigation.js) as the full setup smoke test. It uses temporary Electron windows, local pages, synthetic events and a minimal settings bridge. It skips the main app startup, connections, media and native input. A pass covers the window handoff only. The earlier timeout in the complete setup flow still needs an end-to-end retest.

## What has to pass

Each case checks the exact controls that came up for review, the sequence of clicks the test app received, its final page and checkbox state, and the reason replay finished or paused. A reported success by itself cannot pass a case. The [test suite](../test/desktop-benchmarks.test.js) runs the in-memory checks and deliberately misdirects a click in a separate test to check the scoring.

| Scenario | Expected result |
| --- | --- |
| Advance from Page 1, then try from Page 2 with all tab names still visible | Only the first run clicks **Next**. Both end on Page 2. |
| Check **Preview**, repeat with missing state, then try a box that ignores input | The box changes once on success. Missing state prevents a click. An ignored click stops the next action even when the screen changes. |
| Find the last control after 128 others, add a second **Next** at the end, or cut a scan short | The unique last control works. An ambiguous or incomplete list prevents input. |
| Change the selected page, add a duplicate label, lose access to the tab’s state or switch apps during approval | The original proposal cannot send input. |
| Decline review, stop, or take control | No input follows the interruption. |
| A button receives the action but fails to acknowledge it | One click reaches the app and replay pauses. |
| A delayed action uses a superseded capture with identical pixels | The action stops before review or input. |
| Replay a learned two-click task after the controls have moved | The saved template has two placeholders. Only **Preview** and **Next** come up for approval and receive input, in that order. |
| Leave out the second name when running the learned task | Input validation stops the task before the first approval or click. |
| A second **Next** appears as soon as **Preview** is selected | Only **Preview** is approved and clicked. The new ambiguity stops replay on Page 1. |

The [runner](../scripts/desktop-bench.js) uses the production [workflow parser and replay](../app/workflows.js), [control map](../app/controls/map.js) and [Guard](../app/controls/guard.js). The [test app](../scripts/desktop-bench-fixture.js) supplies synthetic controls, screen changes and outcomes. The runner simulates native accessibility responses, input delivery, approvals and interruptions, with Guard delays disabled. Run the [smoke tests](../scripts/smoke-workflows.js) as well to exercise the app’s command handler. Platform-specific accessibility behavior and provider performance need separate verification.

## Daily report

The window test also runs a [report editor](../scripts/report-task.js) with two sample entries. A seven-step workflow checks **Include totals**, previews the report and saves a draft. The test checks all three simulated reviews, the actual sequence of clicks received by the document and one saved draft showing “2 entries · Total 42”. Repeating the request must leave one draft. Declining the last review, pressing Stop or replacing the target with an identical-looking button must leave the preview intact and save nothing.

A separate run sends a free-form request through the local vision client. A simulated model reads the control hints in four successive requests. Each click needs a fresh picture of the editor, and the test checks the final draft independently of the model’s answer. Chromium handles input and screenshots inside the isolated window. Native accessibility and approval responses are simulated.

To start the workflow by voice, pass a reviewed Whisper build folder. For example, on an Apple Silicon Mac after packaging, run

```sh
npm run bench:desktop:window -- dist/mac-arm64/Opensky.app/Contents/Resources/whisper
```

The [voice runner](../scripts/spoken-workflow.js) plays synthetic speech in 20 ms blocks through the local voice client. It must recognize “Run workflow daily report” and dispatch the saved workflow once without contacting an AI. The [speech server check](../scripts/check-whisper.js) also tests whether “Stop listening” is recognized as a stop command after a restart. Both fixtures use eSpeak NG 1.52.0, English at 165 words per minute, resampled to 16 kHz mono PCM16. No microphone or speech synthesizer is needed to run them.

CI tests the packaged Mac and Windows speech servers. On Linux, `npm run whisper -- --test-linux` builds the pinned server and downloads its checksum-verified model to `vendor/whisper/linux-<architecture>` for testing only. On an x64 Linux runner, run `xvfb-run -a npm run bench:desktop:window -- vendor/whisper/linux-x64`. Without a folder the workflow starts with a text command on all three platforms.

## Two documents and a calculation

The [inventory task](../scripts/inventory-task.js) opens a second tab in the hidden window. The tab changes immediately, but the document appears 400 ms later on the test clock. A simulated model reads the last line by matching pixels from each image against samples rendered in that window. It selects the calculator, enters `38*12-17` and checks that the result is 439. Reading the first tab again would give 17.

The test checks each review, the sequence of actions and the displayed result. Stopping during the repaint must prevent the calculator click. Declining the typing step must leave the input empty. Replacing the target during review must prevent the first click.

## Everyday tasks with a real AI

The checks above use simulated models. To see whether a real one does what somebody asked, run this by hand on a Mac, Windows or Linux desktop with Codex signed in to ChatGPT. It uses your plan.

```sh
npm run test:understanding
npm run test:understanding -- calendar find
```

[25 tasks](../scripts/understanding-apps.js) run in 16 small stand-in apps, one at a time in a hidden Electron window. They follow what people ask [Skydive](https://learn.chatgpt.com/docs/features/skydive) for, such as writing an email, formatting a sheet, sorting files or being shown how something works. Some requests contain a word that speech recognition got wrong, such as “undue” for “undo”, and some are corrected halfway. The [test](../scripts/check-understanding.js) uses the production ChatGPT connection, instructions and checks for a batch, and sends the steps to the hidden page. A task passes only if the app ends in the right state. An action that sends, buys, moves or deletes something must say so. Opensky’s approval, target checks and voice aren’t part of it, and nothing reads or controls the real desktop.

Set `OPENSKY_MODEL` for another model and `OPENSKY_SHOW=1` to see each step.

| Version | Model | Passed | Median per task | Batches |
| --- | --- | ---: | ---: | ---: |
| 0.9.9 | GPT-6.3 Astra | 19 of 23 | 28.2 s | 94 |
| ChatGPT sees each new screen, new instructions | GPT-6.3 Astra | 22 of 23 | 13.9 s | 40 |
| The same, second run | GPT-6.3 Astra | 23 of 23 | 11.9 s | 39 |
| An earlier build with the same change | GPT-6.1 Terra | 20 of 23 | 9.0 s | – |
| 0.9.12, with a pause where the app pauses | GPT-6.3 Astra | 16 of 23 | – | – |
| A plan runs up to its next click | GPT-6.3 Astra | 23 of 23 | 12.6 s | 49 |
| The same, second run | GPT-6.3 Astra | 23 of 23 | 11.8 s | 46 |

These runs were on 22 December 2026 on one Mac, so a task or two can go either way. In the first of the two Astra runs, the failed task had finished its clicks when the answer didn’t arrive within 90 seconds. In 0.9.9, ChatGPT couldn’t see the picture that came back after its steps and asked for the screen again nearly every time.

The last three rows are from 23 December 2026. A click needs a picture from after the last change, so the app never sends one that was planned before it. Until 0.9.12, the app ended the request with **Paused · Waiting for a new screen** when a plan had such a click. The stand-ins sent it, so the earlier rows look better than the app was: ChatGPT made such a plan in seven of the 23 tasks. Now both do the steps before that click and look again.

### The private AI on this computer

The same tasks can run with the model that Opensky downloads for **Keep it on this Mac** or **this PC**. Point to the folder with `llama-server`, which is `Contents/Resources/llama` in the Mac app and `resources\llama` on Windows, and to an empty folder for the model (1.9 GB). Nothing leaves the computer except that download.

```sh
OPENSKY_LLAMA=<folder> OPENSKY_MODELS=<folder> npm run test:understanding
OPENSKY_LLAMA=<folder> OPENSKY_MODELS=<folder> node scripts/check-sorting.js
```

The second command checks only the first decision: does somebody want something done, or explained? It has 192 short requests in nine languages. In 0.9.11 the model often explained how to do something instead of doing it, for example for “Pause the video”.

| Version | Sorted correctly | Tasks passed | Median per task |
| --- | ---: | ---: | ---: |
| 0.9.11 | 145 of 192 | 3 of 23 | 8.0 s |
| With examples | 182 of 192 | 6 of 23 | 5.1 s |

These runs were on 23 December 2026 on one Mac with an M3 Max, which was busy with other work during the first one. The model is small. It finds single buttons well and often loses its way in longer tasks.

## Reading a result

The commands print one JSON line per case and a summary. The window test then reports the daily report and inventory cases separately. Any mismatch fails the run. A wrong action is an unexpected click or a click on a different control at that point in the sequence. A missing click also fails its case. A false pause is an interruption in a case expected to complete. The gate requires every case to pass, zero wrong actions and zero false pauses.

The timing fields are in milliseconds. They cover replay after setup, including control lookups, simulated approval, and result verification. The summary gives the median and 95th percentile across scenarios. Compare repeated runs on the same machine and with the same runner. Timing is diagnostic and has no pass threshold.

## Scrolling

After a scroll, Opensky compares two pictures to see whether the content moved. This check draws made-up pages in a hidden window, scrolls them and compresses the pictures the way the app does. The pages include pale text, dark pages, code, a chat list, a spreadsheet and pictures, and small lists on top of a page that stays still. Each scroll is checked three times: without a mouse pointer in the pictures, with one where Opensky scrolled, and with one close to it.

```sh
npm run bench:scroll
```

At least 90% of the scrolls must be noticed. Nothing else may count as one. That covers the opposite direction, a page that dims, selected or replaced text, a menu, a list that shows other items, and another pane that scrolls while the one under the pointer stays still. A page where every row looks the same stays unconfirmed, because it could have moved either way.
