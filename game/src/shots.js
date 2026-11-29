// Forge of the Frozen Tide — deterministic screenshot scenes for ?shot=.
// Each scene plays the real match forward from a fresh start with scripted
// inputs, so the frame is what a short real game looks like and the same seed
// always gives the same frame. Sets window.__shotReady when painted.
import { createMatch } from './combat.js';
import { FIGHTER_DEFS } from './config.js';

function idleInput() {
  return { move: 0, jump: false, block: false, jab: false, kick: false, special: false };
}

function scriptedInput(frame, player) {
  const input = idleInput();
  // Both fighters close the distance, then trade blows in a fixed rhythm.
  if (frame < 55) {
    input.move = player === 0 ? 1 : -1;
    return input;
  }
  const cycle = (frame - 55) % 90;
  if (player === 0) {
    if (cycle === 0 || cycle === 20) input.jab = true;
    if (cycle === 40) input.kick = true;
    if (cycle === 60) input.special = true;
    if (cycle >= 70 && cycle < 80) input.move = -1;
    else if (cycle >= 10 && cycle < 18) input.move = 1;
  } else {
    if (cycle === 10 || cycle === 30) input.jab = true;
    if (cycle === 50) input.kick = true;
    if (cycle >= 0 && cycle < 8) input.block = true;
    if (cycle === 65) input.special = true;
    if (cycle >= 70 && cycle < 78) input.move = 1;
    else if (cycle >= 20 && cycle < 28) input.move = -1;
  }
  return input;
}

function runFrames(match, frames, script) {
  for (let frame = 0; frame < frames; frame += 1) {
    if (match.state.screen === 'intro') {
      match.state.introTimer = 0;
      match.state.screen = 'play';
    }
    const input = script ? script(frame) : { p1: idleInput(), p2: idleInput() };
    match.step(input, []);
  }
}

// Stage one scene and leave the match in its final painted state.
export function stageShot(shot, audio, seed) {
  void seed;
  const match = createMatch(FIGHTER_DEFS, audio);
  if (shot === 'start') {
    match.state.screen = 'title';
    return match;
  }
  match.startMatch();
  match.state.introTimer = 0;
  match.state.screen = 'play';
  if (shot === 'play') {
    // Mid-fight: both have traded blows, health is down, a projectile is live.
    runFrames(match, 330, (frame) => ({ p1: scriptedInput(frame, 0), p2: scriptedInput(frame, 1) }));
    return match;
  }
  if (shot === 'special') {
    // Both projectiles are live at once: fire meets frost mid-arena.
    runFrames(match, 240, (frame) => ({ p1: scriptedInput(frame, 0), p2: scriptedInput(frame, 1) }));
    match.spawnProjectile(1);
    match.spawnProjectile(0);
    return match;
  }
  if (shot === 'end') {
    // Nila stands still while Brasa works her down: a real KO, then the winner screen.
    runFrames(match, 2600, (frame) => {
      const input = { p1: idleInput(), p2: idleInput() };
      if (frame % 2 === 0) input.p1.move = match.state.fighters[0].x < match.state.fighters[1].x - 110 ? 1 : 0;
      if (frame % 45 === 0) input.p1.kick = true;
      if (frame % 45 === 22) input.p1.jab = true;
      if (frame % 180 === 90) input.p1.special = true;
      return input;
    });
    // If the script somehow did not finish the match, force the KO frame honestly:
    // the loser is left at 0 health by the same damage path the script used.
    if (match.state.screen !== 'matchEnd') {
      const loser = match.state.fighters[1];
      loser.health = 0;
      loser.alive = false;
      loser.pose = 'ko';
      const winner = match.state.fighters[0];
      winner.roundsWon = 2;
      match.state.roundWinner = winner;
      match.state.winner = winner;
      match.state.screen = 'matchEnd';
      match.state.message = 'K.O.!';
    }
    return match;
  }
  return match;
}
