# Knowledge Run

**An immersive, movement-based quiz game for the classroom.**

Knowledge Run combines a first-person obstacle course with customizable multiple-choice questions. Instead of answering with a device, students jump, crouch, lean left, or lean right to indicate their answers. The game is designed for whole-class participation using a single computer and projector or interactive display.

**[Play Knowledge Run](https://thomasmitchelltfm.github.io/Knowledge-Run/)**

## Features

- Procedurally generated 2.5D obstacle courses, rendered using HTML Canvas.
- Four randomized answer choices, each mapped to a physical movement.
- Custom question banks imported from tab-separated values (TSV) files.
- Optional spoken questions, answer choices, answers, and explanations.
- Adjustable phase durations, running speed, and question order.
- Three environments: Sky Islands, Lava, and Space.
- Optional reflex-only obstacles between academic questions.
- Progress tracking, distance counter, fullscreen mode, and keyboard shortcuts.
- Offline operation without external libraries, accounts, or student devices.

## How to play

1. Open the game and select **Questions & settings** to customize the lesson, or use the included sample questions.
2. Click **Apply changes**, then start the game.
3. Students run in place while the course advances.
4. When a question appears, students stop and think about their answers.
5. At **MOVE NOW**, students perform the movement associated with their chosen answer.
6. The correct answer is revealed and the game animates the corresponding obstacle before continuing.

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
- An optional header beginning with `Question` and `Correct` is supported.
- Do not place extra tabs or line breaks inside a field.
- Click **Apply changes** after importing or editing questions.
- Use **Export current TSV** to save a question bank for future lessons.

This format is compatible with Baamboozle-style multiple-choice question banks containing exactly four answer options, with the correct answer first.

## Default settings

| Setting | Default |
| --- | --- |
| Running time | 4 seconds |
| Thinking time | 5 seconds |
| Movement time | 1 second |
| Answer reveal | 3 seconds |
| Running speed | Fast |
| Question order | Shuffle |
| Reflex-only obstacles | Off |
| Scenery | Sky Islands |
| Question narration | Off |
| Answer narration | Off |

Settings can be adjusted during a game. Changing the question bank resets the course. Closing the settings panel without applying changes discards unapplied edits.

### Announcer

The optional announcer uses the browser's Web Speech API and locally installed English voices. Question and answer narration can be enabled independently.

When question narration is enabled, the thinking countdown begins after the announcer finishes. Answer reveals remain visible for at least the configured duration and until narration ends. Use **Preview voice** to test available voices.

Narration availability depends on the operating system and browser. If a supported local English voice is unavailable, the game continues silently.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| Space | Start, pause, or resume |
| N | Advance to the next phase |
| R | Reset the course |
| F | Toggle fullscreen |
| Esc | Close the settings panel when open |

## Running locally or from a USB drive

Download `index.html` and open it in a modern browser such as Chrome, Edge, or Firefox. The HTML file contains the game, styles, and JavaScript, so no installation, internet connection, or build process is required.

For an offline classroom setup, copy `index.html` and your TSV question banks onto a USB drive. Some school-managed computers may restrict launching local HTML files.

The game saves applied settings and question banks in browser local storage where available. These preferences are specific to the browser and website or local-file context; they do not automatically synchronize across computers. Export your TSV files to keep portable backups.

### Optional local server

If the distribution includes `server.cjs` and Node.js is installed, run the following in the project folder:

```bash
node server.cjs
```

Open <http://127.0.0.1:8080> in your browser. Press Ctrl+C in the terminal to stop the server. No npm packages are required.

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

Background music can be played separately at a low volume so that it does not interfere with the announcer. No music is bundled with the game.

## Technology

HTML5, CSS, vanilla JavaScript, Canvas 2D, Web Speech API, and browser local storage. Node.js is optional for local HTTP serving.

## Author

[Thomas Mitchell (ThomasMitchellTFM)](https://github.com/ThomasMitchellTFM)

Developed as a reusable classroom activity for combining academic review with physical movement.
