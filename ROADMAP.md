# Knowledge Run development roadmap

Keep the teacher in control on a single classroom display. Students respond physically. Keep the game self-contained for GitHub Pages and offline use, preserve existing TSV files, and support both fixed and automatic camera modes.

## Phase 1 · V3.2 classroom reliability

| Audit items | Changes |
| --- | --- |
| F02, F05 | Reliable keyboard commands, dialog focus, optional restart confirmation and reflex scheduling during live edits |
| F07, F08, F14 | Frame-independent phase timing, continuous movement during review, fewer redundant draws and one distance calculation |
| F06, F09 | Updated directions, sentence-level speech recovery, replay, review timing choices and visible speech failures |
| F04, F13 | Responsive question and review cards, scroll fallback and stricter TSV header detection |
| F10, F11 | Varied or balanced movement order, field-level preference validation and recovery from older saves |
| F12 | Readable single-file source, shared definitions and browser regression tests |

The teacher chose to keep the existing settings editor visibility (F01) and fixed-camera barrier visuals (F03). Both are intentional.

## V3.3 · Classroom audio and continuous running

- Add optional continuous movement during questions, choices, thinking and commitment.
- Keep movement cues in the choices and omit them from spoken reviews.
- Support offline ElevenLabs voice packs prepared privately by the teacher.
- Add original background music that lowers during speech and pauses with the game.

## Phase 2 · Lesson preparation and teacher controls

Deferred ideas, subject to classroom feedback.

- Estimate lesson duration from phase timings, obstacle clearance and question count. Explain how narration and manual review affect the estimate.
- Choose a random subset, a question range or a target session length.
- Save named lesson presets and import or export portable settings.
- Preview a question bank, report several row errors together and flag possible encoding or delimiter mistakes.
- Explore a presentation toolbar, extra thinking time, previous-question navigation and marking questions for review.

## Phase 3 · Participation and accessibility

- Offer a practice round, movement rehearsal and optional audible countdowns.
- Support seated and low-impact instructions consistently across cards, prompts and speech.
- Explore reduced motion, adjustable head bob, high contrast, larger type and audience-specific presets.
- Check projector readability, offline operation and voice quality on school computers.

## Phase 4 · Engagement and course variety

- Explore scenery, new obstacle types, slow-motion replays and alternate-route demonstrations.
- Consider class distance milestones, movement breaks and a teacher-led recap. Celebrate participation without inferring student accuracy.
- Explore optional subject and difficulty metadata while preserving five- and six-column banks.

## Continuing engineering work

Extend the browser suite as features change. Consider automated CI, visual regression checks and profiling on older hardware before adding rendering quality controls. Preserve the standalone HTML distribution.
