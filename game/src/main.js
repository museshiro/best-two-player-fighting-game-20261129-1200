// Forge of the Frozen Tide — boot and the one loop.
// Input is read every frame, the match advances in fixed 1/60 s steps, and the
// renderer paints what is there. Screens: title, intro, play, paused, round
// end, match end. ?shot=start|play|end|special stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady.
import { FIGHTER_DEFS, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createMatch } from './combat.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const input = createInput(canvas);
const renderer = createRenderer(canvas);

function announce(text) {
  if (status) status.textContent = text;
}

let match;
let frame = 0;

if (shot) {
  // Screenshot mode: stage the scene, paint it twice (fonts settle on the
  // second pass), then signal the screenshot tool the frame is ready.
  match = stageShot(shot, audio, seed);
  renderer.render(match.state, frame);
  renderer.render(match.state, frame + 1);
  window.__shotReady = true;
} else {
  match = createMatch(FIGHTER_DEFS, audio);
  match.state.screen = 'title';
  announce('Forge of the Frozen Tide. Press Enter to fight.');

  let last = performance.now();
  let accumulator = 0;

  function frameLoop(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += dt;
    const clicks = input.consumeClicks();
    const screen = match.state.screen;

    // Global keys, handled before the match sees them.
    if (input.wasPressed('KeyM')) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      if (screen === 'play') { match.state.screen = 'paused'; announce('Paused.'); }
      else if (screen === 'paused') { match.state.screen = 'play'; announce('Fighting.'); }
    }
    if (input.wasPressed('KeyR') && (screen === 'matchEnd' || screen === 'paused' || screen === 'roundEnd')) {
      match.startMatch();
      announce('New match. Brasa versus Nila.');
    }

    if (screen === 'title') {
      const startPressed = input.wasPressed('Enter') || clicks.length > 0;
      if (startPressed) {
        audio.unlock();
        audio.startMusic();
        audio.play('ui');
        match.startMatch();
        announce('Round 1. Brasa versus Nila. Fight!');
      }
    } else if (screen === 'matchEnd') {
      if (input.wasPressed('Enter') || clicks.length > 0) {
        match.startMatch();
        announce('New match. Brasa versus Nila.');
      }
    }

    if (match.state.screen === 'play' || match.state.screen === 'intro' || match.state.screen === 'roundEnd' || match.state.screen === 'matchEnd') {
      let steps = 0;
      while (accumulator >= STEP && steps < 5) {
        match.step(input.read(), []);
        accumulator -= STEP;
        steps += 1;
      }
      if (steps === 5) accumulator = 0;
    } else {
      input.read();
    }

    frame += 1;
    renderer.render(match.state, frame);
    requestAnimationFrame(frameLoop);
  }

  // First click or key unlocks audio (browsers block sound before a gesture).
  input.onAnyKey(() => {
    audio.unlock();
    audio.startMusic();
  });
  requestAnimationFrame(frameLoop);
}
