# Knowledge Run

**An immersive, movement-based quiz game for the classroom.**

Knowledge Run combines a first-person obstacle course with customizable multiple-choice questions. Instead of answering with a device, students jump, crouch, lean left, or lean right to indicate their answers. The game is designed for whole-class participation using a single computer and projector or interactive display.

**[Play Knowledge Run](https://thomasmitchelltfm.github.io/Knowledge-Run/)**

## Features

- Procedurally generated 2.5D obstacle courses, rendered using HTML Canvas.
- Four randomized answer choices, each mapped to a physical movement.
- Custom question banks imported from tab-separated values (TSV) files.
- Optional spoken questions, answer choices, answers, and explanations.
- Reusable ElevenLabs recordings and an original background music loop with adjustable volume.
- Adjustable phase durations, running speed, and question order.
- Three environments: Sky Islands, Lava, and Space.
- Optional reflex-only obstacles between academic questions.
- Progress tracking, distance counter, fullscreen mode, and keyboard shortcuts.
- Offline operation without external libraries, accounts, or student devices.

## How to play

1. Open the game and select **Questions & settings** to customize the lesson, or use the included sample questions.
2. Click **Apply changes**, then start the game.
3. Students run in place while the course advances.
4. When a question appears, students stop and think or keep running, depending on **During questions**. They wait for the movement cue even when the announcer reads the choices.
5. At **MOVE NOW**, students perform the movement associated with their chosen answer.
6. The trap course shows which movement works. The answer and explanation appear after the obstacle.
7. The course continues moving through review and into the next run. After the final review, the finish screen shows the checkpoint count and distance.

| Movement | Student response |
| --- | --- |
| Up | Jump |
| Down | Duck or crouch |
| Left | Lean or step left |
| Right | Lean or step right |

Academic obstacles are concealed until the answer-selection period ends, preventing the scenery from giving away the correct answer. Students can use smaller movements, hand gestures, or seated alternatives where appropriate.

## Creating question banks

Open **Questions & settings** to paste questions or import a `.tsv` file. Each line contains a question followed by four distinct answer choices and an optional explanation, separated by tabs.

The **first answer must always be correct**. Knowledge Run shuffles the answer positions automatically.

```tsv
What is a push or pull?	Force	Light	Heat	Sound	A force can change an object's motion.
Which planet is our home?	Earth	Mars	Venus	Jupiter	Earth is the third planet from the Sun.
Which animal is a mammal?	Dolphin	Shark	Frog	Crocodile	Dolphins breathe air and feed their young milk.
```

- Five columns are required; a sixth explanation column is optional.
- Use one question per line and UTF-8 encoding.
- An optional five- or six-column header starts with `Question` followed by `Correct`, `Correct Answer`, `Answer`, or `Answer 1` (case insensitive).
- Do not place extra tabs or line breaks inside a field.
- Click **Apply changes** after importing or editing questions.
- Use **Export current TSV** to save a question bank for future lessons.

This format is compatible with Baamboozle-style multiple-choice question banks containing exactly four answer options, with the correct answer first.

Short answers use larger type. Longer questions and reviews scale down to a minimum size. For very long cards, watch for the warning, pause and scroll inside the card. The movement prompt stays visible. Check your bank at the classroom display size before the lesson.

## Default settings

| Setting | Default |
| --- | --- |
| Running time | 4 seconds |
| Thinking time | 5 seconds |
| Movement time | 1 second |
| Answer reveal | 3 seconds |
| Running speed | Fast |
| During questions | Stop and think |
| Background music | Off |
| Question order | Shuffle |
| Correct movements | Varied |
| Camera | Fixed |
| Time to obstacle centre | 1 second |
| Answer review ends | On timer |
| Confirm restarting | Off |
| Reflex-only obstacles | Off |
| Scenery | Sky Islands |
| Question narration | Off |
| Answer narration | Off |

Settings can be adjusted during a game. Changing the question bank resets the course. Closing the settings panel without applying changes discards unapplied edits.

- **Keep running** keeps the road, camera animation and distance moving through spoken questions, choices, thinking and MOVE NOW. The thinking countdown still waits for speech to finish. Pause and settings still stop the course.
- **Background music** plays a 16-second instrumental loop at 120 BPM. Choose Quiet, Medium or Loud. It lowers automatically under narration, pauses with the game and stops when the course ends. The browser synthesizes it offline.
- **Varied** favours less-used movements and permits occasional repeats. **Balanced** uses each movement once per block of four. Movement distribution and question order apply on the next run through the bank.
- **Fixed** travels straight ahead. **Automatic** demonstrates the safe movement. Each challenge adds 0.8 seconds of clearance after the obstacle centre.
- Speed changes preserve the timing of a pending reflex cue. Disabling reflex obstacles removes the current one. A late change can skip an obstacle if there is too little time for warning and clearance.
- Switching tabs or a frame interruption longer than two seconds pauses active play. Press Space or Resume when ready.

### Announcer

The announcer uses the browser's Web Speech API. English voices installed locally are the default. **All English voices** can include network services that need internet access and may send the spoken text to the voice provider. Use the question and answer preview buttons to check the classroom computer. If speech is unavailable or times out, a notice appears and play continues silently.

Question and answer speech are independent. The thinking countdown waits for the question and any spoken choices to finish. Use **Replay question** during thinking or **Replay answer** during review to restart the corresponding timer and narration. Pausing resumes speech from the interrupted sentence or recording where supported. The announcer names movements when reading the four choices. During review, the movement stays on screen and the announcer reads only the answer and optional explanation.

| Answer review ends | What happens while the course keeps moving |
| --- | --- |
| On timer | The answer disappears when the timer ends. Unfinished speech continues into the next run or finish screen. The next question interrupts it. |
| After timer and speech | The answer stays visible until both have finished. |
| On Next phase | The answer stays visible until the teacher presses N or clicks Next phase. |

### Use your ElevenLabs account directly

On the teacher computer, run `python3 tools/elevenlabs_game.py` from this checkout. The server reads `ELEVENLABS_API_KEY` or prompts privately. Use a key with **Voices read** and **Text to speech** access. Run with `--list-voices` to check voice names without generating audio.

1. Open `http://127.0.0.1:8765/` on the same computer. Keep the terminal open.
2. In **Questions & settings**, load the questions, choose what to read, click **Load account voices**, and select a voice.
3. Click **Prepare narration**. Review the line and character counts before confirming. Each uncached line goes to ElevenLabs and uses credits. Closing settings stops further requests after the current one.
4. Preview the voice and click **Apply changes**. Use **Save offline copy** before closing settings if you want a portable pack for GitHub Pages or another computer.

The local server keeps the key outside the page. It caches clips privately under `.kr-clips`. Stop it with Ctrl+C. The public GitHub Pages version and standalone HTML support saved packs and browser voices. They cannot access a secret in your cloud development environment.

### ElevenLabs voice packs

With ElevenLabs API access, you can prepare narration before class. This is optional. The browser never needs a key or an ElevenLabs connection. The same pack works from GitHub Pages and from a local copy of the game.

1. Load your questions. Under **Announcer**, choose **Read questions**, **Read answers** and a delivery style. Start with one question to try your chosen voice. Click **Export voice script**.
2. Save [elevenlabs_pack.py](tools/elevenlabs_pack.py) beside the downloaded `lesson.kr-script.json`. You need Python 3.9 or newer only for this preparation step. No additional Python packages are required.
3. From that folder, run `python3 elevenlabs_pack.py lesson.kr-script.json` (on Windows, use `py` in place of `python3`). Copy the voice ID from your ElevenLabs voice library. Review the number of new clips and characters before confirming. Enter an [ElevenLabs API key](https://elevenlabs.io/app/settings/api-keys) with text-to-speech access at the hidden terminal prompt. The helper can also read `ELEVENLABS_API_KEY` from your environment. **Keep the key out of the game, chat and Git.**
4. Choose **Open voice pack**, select `lesson.kr-voice.json`, preview the voice and click **Apply changes**. The pack includes the questions and reading settings. Bring it to class and reopen it after each page reload. The browser remembers the questions and settings, but keeps audio only in memory.

Generating clips sends the selected lines to ElevenLabs and consumes API credits. A ChatGPT extension does not supply the helper's credentials. Add `--dry-run` to count lines without contacting ElevenLabs. The helper reuses matching clips in the adjacent `.kr-clips` folder, including after an interrupted run with the same voice ID. It asks before generating any new audio. Playbacks, shuffles and replays use no credits.

Keep the script, clips and finished pack private. Both JSON files include the full question bank. Only prepare materials you have permission to send to ElevenLabs. The game accepts packs up to 100 MB. If you change the bank, export a fresh script. Missing or damaged recordings fall back to a local browser voice where available. **Use browser voices** removes a pack without deleting the questions.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| Space | Start, pause, or resume |
| N | Advance to the next phase |
| R | Reset the course |
| F | Toggle fullscreen |
| Esc | Close the settings panel when open |
| Enter | Activate a focused button |

Outside settings, Space always controls play, even after clicking a toolbar button. Holding a shortcut does not repeat the action. Enable **Confirm restarting** to ask before resetting an active course.

## Running locally or from a USB drive

Download `index.html` and open it in a modern browser such as Chrome, Edge, or Firefox. The HTML file contains the game, styles, and JavaScript, so no installation, internet connection, or build process is required.

For an offline classroom setup, copy `index.html` and your TSV question banks onto a USB drive. Some school-managed computers may restrict launching local HTML files.

The game saves applied settings and question banks in browser local storage where available. These preferences are specific to the browser and website or local-file context; they do not automatically synchronize across computers. Export your TSV files to keep portable backups.

V3.3 reads older V3.2, V3.1, V3 and V2 saves when needed. It checks each setting separately and tries to recover valid questions even if preferences are damaged. If a storage warning appears, check the loaded content and export the TSV before closing the page.

### Optional local server

With Python 3 installed, run this command in the project folder.

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000> in your browser. Press Ctrl+C in the terminal to stop the server. No npm packages are required.

## Hosting on GitHub Pages

Knowledge Run is a static website. To deploy a copy, place `index.html` in the root of a GitHub repository, then enable GitHub Pages under **Settings → Pages → Deploy from a branch**, selecting the `main` branch and `/ (root)`.

To clone this repository:

```bash
git clone https://github.com/ThomasMitchellTFM/Knowledge-Run.git
cd Knowledge-Run
```

To publish subsequent changes:

```bash
git pull
# Edit the project files.
git add .
git commit -m "Update Knowledge Run"
git push
```

## Design and limitations

Knowledge Run is an early classroom-oriented prototype. It generates the running environment in real time rather than playing prerecorded footage. It does not use a webcam, detect students' movements, or score individuals; the teacher observes the responses, and the course follows the correct answer. Questions are currently text-only.

## Technology

HTML5, CSS, vanilla JavaScript, Canvas 2D, Web Speech API, Web Audio and browser local storage. The game has no build step or runtime dependencies.

## Developer checks

The [roadmap](ROADMAP.md) records the current scope and ideas for later phases. Browser tests use Node.js 22+ and Playwright. Run from the repository root with Playwright available to Node.

```bash
node --test tests/game.test.cjs
```

To install the test tools separately on a Unix-like machine, run the following commands.

```bash
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" playwright
"$tools_dir/node_modules/.bin/playwright" install chromium
NODE_PATH="$tools_dir/node_modules" node --test tests/game.test.cjs
```

Set `CHROMIUM_PATH` to use an existing Chromium executable. The tests serve the page at a temporary project subpath on loopback. They use simulated speech callbacks for timing checks and silent MP3 frames to test playback. Run `python3 -m unittest discover -s tests` to check the voice-pack helper with mocked ElevenLabs requests. Neither suite uses subscription credits. Check actual pronunciation and volume with the teacher's chosen voices before class.

## Author

[Thomas Mitchell (ThomasMitchellTFM)](https://github.com/ThomasMitchellTFM)

Developed as a reusable classroom activity for combining academic review with physical movement.
