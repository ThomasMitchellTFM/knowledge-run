# Knowledge Run

## Development

Use the existing checkout. Each cloud task is isolated, so create a Git worktree only when explicitly requested.

- Read `README.md` for classroom controls and lesson setup.
- `index.html` contains the markup, styles, game logic, and Canvas 2D renderer. Keep changes focused and preserve offline play without external dependencies.
- No installation or build is required. From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1` if the server is not already running.
- In another terminal, run `curl -fsS http://127.0.0.1:8000/ | grep -o '<title>Knowledge Run'` to confirm the server returns the game page.

## Question banks

Use the files in `datasets/` as examples. Each TSV row contains a question, four distinct nonempty answers, and an optional explanation. Put the correct answer first. The game shuffles the choices and assigns each one a movement.

## Verification

Run the Playwright regression suite with `CHROMIUM_PATH=/usr/bin/chromium node --test tests/game.test.cjs` in this environment. Choose checks that exercise the change and report what you ran.

- For gameplay changes, start a sample round and follow one question through MOVE NOW, the obstacle, and the answer reveal. Verify the obstacle stays hidden during answer selection and matches the movement shown in the reveal.
- For import changes, load a bundled TSV through **Questions & settings**, apply changes, and check the question count. Verify a row with duplicate answers triggers a validation error.
- For layout or controls, check projector-sized and narrow windows, keyboard shortcuts, and pause/resume. Keep questions and all four choices legible.
- For narration changes, verify play still works with speech turned off.
- For the optional ElevenLabs helper, run `python3 -m unittest discover -s tests`. Keep credentials and generated lesson audio out of the repository.
