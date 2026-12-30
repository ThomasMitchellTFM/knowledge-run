// Run with node --test tests/game.test.cjs. Playwright is only used here.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const http = require('node:http');
const { chromium } = require('playwright');

let browser, server, url;
before(async () => {
  const html = readFileSync('index.html');
  server = http.createServer((req, res) => {
    if (req.url === '/knowledge-run/') res.writeHead(200, { 'Content-Type': 'text/html' }).end(html);
    else res.writeHead(404).end();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  url = 'http://127.0.0.1:' + server.address().port + '/knowledge-run/';
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function game(t, { live = false, setup } = {}) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on('pageerror', (err) => errors.push(err.message));
  p.setDefaultTimeout(5000);
  t.after(async () => {
    await p.close();
    assert.deepEqual(errors, []);
  });
  // Keep browser layout and events real. Drive only the game's clock by hand.
  if (!live)
    await p.addInitScript(() => {
      const raf = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) => (f.name === 'animate' ? 0 : raf(f));
    });
  if (setup) await p.addInitScript(setup);
  await p.goto(url);
  return p;
}
test('real frames, toolbar keyboard focus, repeat suppression, pause and idle rendering', async (t) => {
  const p = await game(t, { live: true });
  await p.click('#heroStart');
  await p.waitForFunction(() => worldZ > 1);
  await p.click('#skipBtn');
  await p.keyboard.press('Space');
  assert.deepEqual(await p.evaluate(() => [phase, paused]), ['think', true]);
  await p.evaluate(() => {
    window.draws = 0;
    const draw = render;
    render = () => {
      draws++;
      draw();
    };
  });
  await p.waitForTimeout(250);
  assert.ok(await p.evaluate(() => draws <= 1));
  await p.keyboard.down('n');
  await p.keyboard.down('n');
  await p.keyboard.up('n');
  assert.equal(await p.evaluate(() => phase), 'act');
  await p.click('#settingsBtn');
  await p.keyboard.press('Shift+Tab');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'cancelBtn');
  await p.keyboard.press('Escape');
  await p.keyboard.press('Space');
  await p.waitForFunction(() => phase === 'challenge');
  assert.ok(
    await p.evaluate(() => obstacle.move === correctMove && options[correctMove] === current.correct),
  );
  await p.waitForFunction(() => phase === 'reveal');
  assert.equal(await p.locator('.outcome.safe').count(), 1);
  await p.keyboard.press('n');
  assert.equal(await p.evaluate(() => qIndex), 1);
});
test('clock carries fractional frames, distance agrees at finish, obstacles stay hidden', async (t) => {
  const p = await game(t);
  for (const rate of [10, 30, 60, 120]) {
    const result = await p.evaluate((rate) => {
      reset();
      start();
      let frames = 0;
      while (phase !== 'finish' && frames < rate * 150) {
        if (['think', 'act'].includes(phase) && obstacle) throw Error('early obstacle');
        simulate(1 / rate);
        frames++;
      }
      return [phase, frames / rate, $('distance').textContent, $('finishText').textContent];
    }, rate);
    assert.deepEqual(result, ['finish', 148, '1496 m', '10 checkpoints completed · 1496 m travelled']);
  }
});
test('reflex changes preserve cue time, clear disabled obstacles and avoid late spawns', async (t) => {
  const p = await game(t);
  assert.deepEqual(
    await p.evaluate(() => {
      config.reflex = true;
      start();
      simulate(0.5);
      openSettings();
      $('speed').value = '8';
      apply();
      const until = (obstacle.z - worldZ) / 8;
      simulate(until - 0.3);
      const cue = $('bottomcue').textContent;
      openSettings();
      $('reflex').value = 'off';
      apply();
      const cleared = obstacle === null && $('bottomcue').textContent === 'RUN IN PLACE';
      simulate(1);
      openSettings();
      $('reflex').value = 'on';
      apply();
      return [until.toFixed(2), cue !== 'RUN IN PLACE', cleared, obstacle === null];
    }),
    ['1.98', true, true, true],
  );
});
test('both question banks import and persist, bad rows rejected, header is exact', async (t) => {
  const p = await game(t);
  for (const file of readdirSync('datasets').filter((f) => f.endsWith('.tsv'))) {
    await p.click('#settingsBtn');
    await p.setInputFiles('#file', 'datasets/' + file);
    await p.waitForFunction(() => $('feedback').textContent.startsWith('32 '));
    await p.selectOption('#cameraMode', 'auto');
    await p.click('#applyTop');
    await p.reload();
    assert.deepEqual(await p.evaluate(() => [bank.length, config.cameraMode, raw.trim()]), [
      32,
      'auto',
      readFileSync('datasets/' + file, 'utf8').trim(),
    ]);
  }
  await p.click('#settingsBtn');
  await p.fill('#tsv', 'Test\tA\ta\tC\tD');
  await p.click('#applyTop');
  assert.match(await p.textContent('#feedback'), /different/);
  assert.deepEqual(
    await p.evaluate(() =>
      parseTSV(
        '\uFEFFQuestion\tCorrect Answer\tB\tC\tD\r\nQuestion\tUnanswered\tX\tY\tZ\nQ\tA\tB\tC\tD\tWhy',
      ).map((r) => r.correct),
    ),
    ['Unanswered', 'A'],
  );
});
test('damaged settings, older banks, unavailable storage and movement modes', async (t) => {
  const p = await game(t);
  await p.evaluate(() => {
    localStorage.setItem(STORAGE_KEY, '{');
    localStorage.setItem(
      'knowledge-run-v2',
      JSON.stringify({ raw: 'Q\tA\tB\tC\tD', config: { speed: 8, theme: 'bad', reflex: 'false' } }),
    );
  });
  await p.reload();
  assert.deepEqual(await p.evaluate(() => [config.speed, config.theme, config.reflex, bank.length]), [
    8,
    'sky',
    false,
    1,
  ]);
  assert.deepEqual(
    await p.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw Error('blocked');
      };
      openSettings();
      apply();
      start();
      advance();
      const moves = movementOrder(12, 'balanced');
      return [
        !$('notices').hidden,
        [0, 4, 8].every((i) => new Set(moves.slice(i, i + 4)).size === 4),
        movementOrder(2, 'weighted', () => 0),
      ];
    }),
    [true, true, [0, 0]],
  );
});

// No speech engine or network voices are required on a CI machine.
function fakeSpeech() {
  window.spoken = [];
  Object.defineProperty(window, 'speechSynthesis', {
    value: {
      getVoices: () => [{ voiceURI: 'local', localService: true, lang: 'en-US', name: 'Local' }],
      speak: (job) => spoken.push(job),
      cancel: () => {},
    },
  });
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
}
test('question speech gates the timer, resumes at the interrupted part, and rejects stale callbacks', async (t) => {
  const p = await game(t, { setup: fakeSpeech });
  assert.deepEqual(
    await p.evaluate(() => {
      config.speakQ = 'all';
      start();
      simulate(4.5);
      spoken.at(-1).onend();
      const interrupted = spoken.at(-1);
      togglePause();
      togglePause();
      interrupted.onend();
      const resumed = spoken.at(-1).text === interrupted.text;
      simulate(1);
      const held = phaseTime;
      for (let i = 0; i < 30 && narration; i++) spoken.at(-1).onend();
      simulate(1.5);
      const elapsedThink = phaseTime;
      replayVoice();
      spoken.at(-1).onerror();
      simulate(1);
      return [resumed, held, elapsedThink, phaseTime, $('timerLabel').textContent, !$('notices').hidden];
    }),
    [true, 0, 1.5, 1, 'THINK', true],
  );
});
test('answer policies keep moving, interrupt safely and handle previews and paused finish', async (t) => {
  const p = await game(t, { setup: fakeSpeech });
  assert.deepEqual(
    await p.evaluate(() => {
      const checks = [];
      config.speakA = 'all';
      start();
      setPhase('reveal');
      simulate(3.5);
      checks.push(phase === 'run' && narration.kind === 'answer' && worldZ > 59);
      const old = spoken.at(-1);
      advance();
      old.onend();
      checks.push(!narration);
      config.review = 'complete';
      setPhase('reveal');
      simulate(4);
      checks.push(phase === 'reveal' && worldZ > 127);
      for (let i = 0; i < 30 && narration; i++) spoken.at(-1).onend();
      simulate(0.1);
      checks.push(phase === 'run');
      config.review = 'manual';
      setPhase('reveal');
      simulate(5);
      checks.push(phase === 'reveal');
      qIndex = queue.length - 1;
      advance();
      openSettings();
      previewVoice(true);
      closeSettings();
      checks.push(phase === 'finish' && narration.started && spoken.at(-1).text !== spoken.at(-2).text);
      start();
      qIndex = queue.length - 1;
      setPhase('reveal');
      togglePause();
      advance();
      checks.push(!paused && !narration && phase === 'finish');
      start();
      config.review = 'complete';
      setPhase('reveal');
      for (let i = 0; i < 20; i++) simulate(1);
      checks.push(!narration && phase === 'run' && voiceWarning.includes('timed out'));
      return checks;
    }),
    Array(8).fill(true),
  );
});
test('short answers grow, long cards fit or scroll without hiding prompts or covering outcomes', async (t) => {
  const p = await game(t);
  for (const width of [1280, 1024, 800, 390]) {
    await p.setViewportSize({ width, height: width === 390 ? 844 : width === 800 ? 600 : 720 });
    const result = await p.evaluate(() => {
      const rect = (id) => $(id).getBoundingClientRect();
      const font = () => parseFloat(getComputedStyle(document.querySelector('.answer')).fontSize);
      const out = [];
      for (const n of [0, 3, 12]) {
        reset();
        bank = n
          ? parseTSV(
              [
                'Question text about a force. '.repeat(4),
                ...Array.from(
                  { length: 4 },
                  (_, i) => 'The object starts moving in a different direction. '.repeat(n) + i,
                ),
                'An explanation for the whole class. '.repeat(n * 6),
              ].join('\t'),
            )
          : parseTSV(SAMPLE);
        start();
        advance();
        advance();
        const scroll = $('reading').scrollHeight > $('reading').clientHeight + 1;
        const visible =
          rect('prompt').bottom <= rect('stage').bottom &&
          rect('qnumber').top >= rect('stage').top &&
          (!scroll || !$('notices').hidden);
        const size = font();
        advance();
        advance();
        out.push({ size, scroll, visible, separate: rect('banner').bottom <= rect('outcomes').top });
      }
      return out;
    });
    assert.ok(
      result.every((r) => r.visible && r.separate && r.size >= 17),
      JSON.stringify(result),
    );
    if (width === 1280) {
      assert.ok(result[0].size > result[1].size);
      assert.ok(!result[1].scroll);
    }
  }
});
test('camera modes, trap crossing and mid-challenge timing changes', async (t) => {
  const p = await game(t);
  const cases = await p.evaluate(() => {
    let count = 0;
    start();
    for (const mode of ['auto', 'fixed'])
      for (const speed of [8, 12, 17])
        for (const approach of [0.75, 1, 1.25, 1.65, 2])
          for (let m = 0; m < 4; m++) {
            Object.assign(config, { speed, approach, cameraMode: mode });
            cameraX = 0;
            cameraY = 2.05;
            correctMove = m;
            setPhase('challenge');
            simulate(approach);
            if (Math.abs(obstacle.z - worldZ) > 0.0001) throw Error('crossing');
            if (
              mode === 'fixed'
                ? cameraX !== 0 || cameraY !== 2.05
                : ![cameraY > 3, cameraY < 1.36, cameraX < -1.42, cameraX > 1.42][m]
            )
              throw Error('camera ' + m);
            simulate(0.8);
            if (phase !== 'reveal') throw Error('clearance');
            count++;
          }
    setPhase('challenge');
    simulate(1);
    openSettings();
    $('speed').value = '8';
    $('approach').value = '1';
    apply();
    if (Math.abs(obstacle.z - worldZ - 4) > 0.0001) throw Error('retime');
    return count;
  });
  assert.equal(cases, 120);
});

test('missing voices, fullscreen notices, restart confirmation and tab suspension', async (t) => {
  const p = await game(t);
  const voiceCount = await p.evaluate(() => voices().length);
  t.diagnostic('Local English voices in Chromium: ' + voiceCount);
  await p.evaluate(() => {
    config.confirmReset = 'on';
    if (!voices().length) config.speakQ = 'all';
    start();
    advance();
  });
  await p.keyboard.press('f');
  await p.waitForFunction(() => document.fullscreenElement === $('shell'));
  if (!voiceCount) {
    assert.equal(await p.locator('#notices').isVisible(), true);
    assert.equal(await p.evaluate(() => narration), null);
    assert.equal(
      await p.evaluate(() => {
        simulate(1);
        return phaseTime;
      }),
      1,
    );
  }
  p.once('dialog', (dialog) => dialog.dismiss());
  await p.keyboard.press('r');
  assert.deepEqual(await p.evaluate(() => [phase, paused]), ['think', false]);
  assert.equal(
    await p.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
      return paused;
    }),
    true,
  );
  p.once('dialog', (dialog) => dialog.accept());
  await p.keyboard.press('r');
  assert.equal(await p.evaluate(() => phase), 'intro');
});

test('continuous running moves through speech and both choice phases, without an early obstacle', async (t) => {
  const p = await game(t, { setup: fakeSpeech });
  await p.click('#settingsBtn');
  await p.selectOption('#pace', 'continuous');
  await p.selectOption('#speakQ', 'all');
  await p.click('#applyTop');
  await p.reload();
  assert.match(await p.textContent('#instructions'), /Keep running/);
  await p.click('#heroStart');
  const states = await p.evaluate(() => {
    const points = [];
    const sample = () =>
      points.push([phase, Math.round(worldZ * 10) / 10, Math.round(phaseTime * 10) / 10, !!obstacle]);
    simulate(4.5);
    sample();
    togglePause();
    simulate(1);
    sample();
    togglePause();
    for (let i = 0; i < 30 && narration; i++) spoken.at(-1).onend();
    simulate(5.5);
    sample();
    simulate(0.5);
    sample();
    return points;
  });
  assert.deepEqual(states, [
    ['think', 76.5, 0, false],
    ['think', 76.5, 0, false],
    ['act', 170, 0.5, false],
    ['challenge', 178.5, 0, true],
  ]);
  await p.keyboard.press('r');
  await p.click('#heroStart');
  await p.keyboard.press('n');
  assert.match(await p.textContent('#prompt'), /Keep running/);
  await p.click('#settingsBtn');
  await p.selectOption('#pace', 'stop');
  await p.click('#applyTop');
  assert.match(await p.textContent('#prompt'), /Stay still/);
  assert.equal(
    await p.evaluate(() => {
      const z = worldZ;
      simulate(2);
      return worldZ === z;
    }),
    true,
  );
});

test('the answer and replay speak only the answer and optional explanation for every style', async (t) => {
  const p = await game(t, { setup: fakeSpeech });
  const lines = await p.evaluate(() => {
    bank = parseTSV('Name a colour.\tBlue\tPear\tCat\tChair\tLike the sky.');
    start();
    const lines = [];
    for (const style of Object.keys(STYLES)) {
      config.style = style;
      for (const mode of ['answer', 'all']) {
        config.speakA = mode;
        setPhase('reveal');
        replayVoice();
        const words = narration.parts.join(' ');
        if (!words.includes('Blue') || words.includes('Like the sky') !== (mode === 'all'))
          throw Error(words);
        lines.push(words);
      }
    }
    return lines;
  });
  assert.doesNotMatch(lines.join(' '), /\b(jump|duck|left|right)\b/i);
});

test('music is opt-in, loops, lowers under speech, pauses and stops with the lesson', async (t) => {
  const p = await game(t, { setup: fakeSpeech });
  assert.equal(await p.evaluate(() => !!audioContext), false);
  await p.click('#settingsBtn');
  await p.selectOption('#music', 'medium');
  await p.selectOption('#speakQ', 'question');
  await p.click('#applyTop');
  await p.reload();
  await p.click('#heroStart');
  await p.waitForFunction(() => audioContext.state === 'running' && musicGain.gain.value > 0.25);
  const track = await p.evaluate(() => {
    const samples = backingTrack.getChannelData(0);
    let peak = 0;
    for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
    window.originalTrack = musicSource;
    return [musicSource.loop, peak > 0.1 && peak <= 1, backingTrack.duration];
  });
  assert.deepEqual(track, [true, true, 16]);
  await p.keyboard.press('n');
  await p.waitForFunction(() => musicGain.gain.value < 0.1);
  await p.evaluate(() => {
    for (let i = 0; i < 10 && narration; i++) spoken.at(-1).onend();
  });
  await p.waitForFunction(() => musicGain.gain.value > 0.25);
  assert.equal(await p.evaluate(() => musicSource === originalTrack), true);
  await p.click('#settingsBtn');
  assert.equal(await p.evaluate(() => !musicSource && musicOffset > 0), true);
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => !!musicSource), true);
  await p.keyboard.press('Space');
  assert.equal(await p.evaluate(() => !!musicSource), false);
  await p.keyboard.press('Space');
  assert.equal(await p.evaluate(() => !!musicSource), true);
  await p.keyboard.press('r');
  assert.equal(await p.evaluate(() => !musicSource && musicOffset === 0), true);
});

// A quarter second of blank MPEG-1 Layer III frames. Exercise Chromium's
// actual decoder, without paid calls, a microphone or checked-in recordings.
function blankMp3() {
  const frame = Buffer.alloc(417);
  frame.writeUInt32BE(0xfffb9000);
  return Buffer.concat(Array(10).fill(frame)).toString('base64');
}
test('offline pack export, import, shuffled playback, pause, replay, finish and cancellation', async (t) => {
  const p = await game(t, { setup: fakeSpeech });
  const row = 'Pick a colour.\tPurple\tOak\tGlass\tCat\tPurple is a colour.';
  await p.click('#settingsBtn');
  await p.fill('#tsv', row);
  await p.selectOption('#speakQ', 'all');
  await p.selectOption('#speakA', 'all');
  const download = p.waitForEvent('download');
  await p.click('#scriptBtn');
  const script = JSON.parse(readFileSync(await (await download).path(), 'utf8'));
  assert.equal(script.format, 'kr-script-v1');
  assert.equal(script.lines.length, 11);
  const mp3 = blankMp3();
  const pack = {
    format: 'kr-voice-v1',
    tsv: script.tsv,
    settings: script.settings,
    clips: Object.fromEntries(script.lines.map((line) => [line, mp3])),
  };
  const load = async (data) =>
    p.setInputFiles('#packFile', {
      name: 'test.kr-voice.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    });
  await load(script);
  await p.waitForSelector('#packInfo.error');
  assert.equal(await p.evaluate(() => draftPack), null);
  await load(pack);
  await p.waitForFunction(() => draftPack !== null);
  await p.click('#voiceTest');
  await p.waitForFunction(() => !previewing);
  assert.equal(await p.textContent('#voiceInfo'), 'Voice preview complete.');
  await p.click('#applyBtn');
  assert.equal(
    await p.evaluate(() => localStorage.getItem(STORAGE_KEY)).then((s) => s.includes(mp3)),
    false,
  );
  await p.click('#heroStart');
  await p.keyboard.press('n');
  await p.waitForFunction(() => !!recordedSource);
  assert.deepEqual(
    await p.evaluate(() => narration.parts.slice(1)),
    await p.evaluate(() => options.flatMap((a, i) => [MOVES[i].name + '.', a])),
  );
  await p.keyboard.press('Space');
  assert.equal(await p.evaluate(() => !recordedSource && paused), true);
  await p.keyboard.press('Space');
  await p.waitForFunction(() => !narration);
  assert.equal(await p.evaluate(() => spoken.length), 0);
  await p.evaluate(() => {
    simulate(7.8);
    replayVoice();
  });
  assert.deepEqual(await p.evaluate(() => narration.parts), [
    'And the correct answer is... Purple!',
    'Purple is a colour.',
  ]);
  await p.waitForFunction(() => !narration);
  assert.equal(await p.evaluate(() => spoken.length), 0);
  await p.keyboard.press('n');
  assert.equal(await p.evaluate(() => phase), 'finish');
  await p.click('#settingsBtn');
  await p.click('#clearPackBtn');
  await p.keyboard.press('Escape');
  assert.equal(await p.evaluate(() => !!voicePack), true);
  await p.click('#settingsBtn');
  await p.click('#clearPackBtn');
  await p.click('#applyTop');
  assert.equal(await p.evaluate(() => !!voicePack), false);
});

test('cancelled decode stays silent and damaged recordings fall back to browser speech', async (t) => {
  const p = await game(t, { setup: fakeSpeech });
  await p.evaluate(() => {
    config.speakQ = 'question';
    const line = questionParts(bank[0], [], false, config.style)[0];
    voicePack = { recordings: new Map([[line, 'AAAA']]) };
    config.order = 'original';
    start();
    advance();
    advance();
  });
  await p.waitForTimeout(120);
  assert.equal(await p.evaluate(() => spoken.length), 0);
  await p.evaluate(() => setPhase('think'));
  await p.waitForFunction(() => spoken.length > 0);
  assert.match(await p.evaluate(() => voiceWarning), /Recording unavailable/);
  await p.evaluate(() => {
    for (let i = 0; i < 4 && narration; i++) spoken.at(-1).onend();
    simulate(1);
  });
  assert.equal(await p.evaluate(() => phaseTime), 1);
});

test('account voice picker requires confirmation and prepares shuffled narration', async (t) => {
  const p = await game(t);
  assert.equal(await p.isVisible('#accountPanel'), false);
  await p.evaluate(() => ($('accountPanel').hidden = false));
  await p.route('**/voices', (r) => r.fulfill({ json: [{ name: 'Classroom', id: 'testVoice' }] }));
  const requests = [];
  await p.route('**/clip', (r) => {
    requests.push(r.request().postDataJSON());
    return r.fulfill({ body: Buffer.from(blankMp3(), 'base64'), contentType: 'audio/mpeg' });
  });
  await p.click('#settingsBtn');
  await p.fill('#tsv', 'Colour?\tRed\tCat\tSky\tGrass');
  await p.selectOption('#speakQ', 'all');
  await p.selectOption('#speakA', 'answer');
  await p.click('#listVoices');
  await p.waitForSelector('#generateVoice:enabled');
  p.once('dialog', (d) => d.dismiss());
  await p.click('#generateVoice');
  assert.equal(requests.length, 0);
  p.once('dialog', (d) => d.accept());
  await p.click('#generateVoice');
  await p.waitForFunction(() => draftPack !== null);
  assert.equal(requests.length, 10);
  assert.ok(requests.every((r) => r.voice === 'testVoice'));
  await p.click('#applyBtn');
  assert.equal(await p.evaluate(() => voicePack.name), 'Classroom');
});
