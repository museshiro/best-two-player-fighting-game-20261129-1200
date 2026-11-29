// Forge of the Frozen Tide — the match: rounds, timer, projectiles, particles,
// hit detection, hitstop and KO slow-motion. Owns the whole play state; the
// renderer only paints what this module reports.
import { ARENA, MOVES, PHYSICS, ROUND_TIME, ROUNDS_TO_WIN, STEP } from './config.js';
import { applyHit, createFighter, fighterCentre, resetFighterForRound, stepFighter, POSES } from './fighter.js';

export function createMatch(defs, audio) {
  const state = {
    screen: 'title',
    fighters: [createFighter(defs[0], 0), createFighter(defs[1], 1)],
    projectiles: [],
    particles: [],
    round: 1,
    timer: ROUND_TIME,
    timerAcc: 0,
    introTimer: 0,
    endTimer: 0,
    koSlowmo: 0,
    hitstop: 0,
    shake: 0,
    message: '',
    messageTimer: 0,
    winner: null,
    roundWinner: null,
    flash: 0,
    frame: 0,
  };

  function startMatch() {
    state.fighters[0].roundsWon = 0;
    state.fighters[1].roundsWon = 0;
    state.round = 1;
    startRound();
  }

  function startRound() {
    state.fighters.forEach((f, i) => resetFighterForRound(f, defs[i]));
    state.projectiles = [];
    state.particles = [];
    state.timer = ROUND_TIME;
    state.timerAcc = 0;
    state.screen = 'intro';
    state.introTimer = 110;
    state.message = `ROUND ${state.round}`;
    state.messageTimer = 110;
    state.roundWinner = null;
    state.winner = null;
    state.koSlowmo = 0;
    state.hitstop = 0;
    state.shake = 0;
  }

  function spawnParticles(x, y, color, count, speed, life, size, gravity) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - speed * 0.3,
        life: life * (0.6 + Math.random() * 0.7),
        maxLife: life,
        size: size * (0.6 + Math.random() * 0.8),
        color,
        gravity: gravity ?? 300,
      });
    }
  }

  function spawnProjectile(owner) {
    const f = state.fighters[owner];
    const c = fighterCentre(f);
    const isFire = owner === 0;
    state.projectiles.push({
      owner,
      x: c.x + f.facing * 60,
      y: c.y - 10,
      vx: f.facing * 620,
      radius: 20,
      color: isFire ? '#ff8c1a' : '#59d8ff',
      trail: isFire ? '#ffd23e' : '#b8f1ff',
      life: 130,
    });
    audio.play('special');
  }

  // Melee hit test for an attack in its active frames: reach in front of the
  // attacker, a band around the defender's chest height.
  function meleeHit(attacker, defender) {
    if (!attacker.alive || !defender.alive) return null;
    if (!attacker.attack || attacker.attack.phase !== 'active' || attacker.attack.hasHit) return null;
    if (attacker.attack.kind === 'special') return null; // special hits via its projectile, never by touch
    const move = MOVES[attacker.attack.kind];
    const ax = attacker.x + PHYSICS.fighterWidth / 2;
    const dx = defender.x + PHYSICS.fighterWidth / 2;
    const forward = (dx - ax) * attacker.facing;
    const vertical = Math.abs((attacker.y + 70) - (defender.y + 70));
    if (forward > -20 && forward < move.range + PHYSICS.fighterWidth / 2 && vertical < 110) {
      attacker.attack.hasHit = true;
      return move;
    }
    return null;
  }

  function resolveHit(attacker, defender, move, kind) {
    // A block only works when the defender is guarding, grounded, free to act,
    // and facing the attacker.
    const facingAttacker = ((attacker.x + PHYSICS.fighterWidth / 2) - (defender.x + PHYSICS.fighterWidth / 2)) * defender.facing > 0;
    const blocked = defender.blocking && defender.onGround && defender.stun <= 0 && facingAttacker;
    const hit = applyHit(attacker, defender, move, blocked);
    const c = fighterCentre(defender);
    if (blocked) {
      audio.play('block');
      spawnParticles(c.x, c.y - 20, '#cfe8ff', 10, 220, 0.35, 4, 100);
      state.hitstop = 3;
    } else {
      audio.play(kind === 'special' ? 'special' : move.damage >= 9 ? 'kick' : 'jab');
      const color = attacker.index === 0 ? '#ffb347' : '#8fe3ff';
      spawnParticles(c.x, c.y - 10, color, kind === 'special' ? 26 : 16, 380, 0.5, 5, 420);
      spawnParticles(c.x, c.y - 10, '#ffffff', 6, 260, 0.25, 3, 200);
      state.hitstop = kind === 'special' ? 7 : move.damage >= 9 ? 6 : 4;
      state.shake = kind === 'special' ? 12 : move.damage >= 9 ? 9 : 5;
      state.flash = 4;
    }
    if (hit.ko) onKnockout(attacker, defender);
    return hit;
  }

  function onKnockout(attacker, defender) {
    state.roundWinner = attacker;
    attacker.roundsWon += 1;
    attacker.pose = POSES.WIN;
    attacker.poseTime = 0;
    state.koSlowmo = 70;
    state.shake = 16;
    audio.play('ko');
    const c = fighterCentre(defender);
    spawnParticles(c.x, c.y - 40, attacker.def.color, 40, 520, 0.9, 6, 500);
    spawnParticles(c.x, c.y - 40, '#ffffff', 18, 380, 0.6, 4, 300);
    state.message = 'K.O.!';
    state.messageTimer = 90;
  }

  function endRound() {
    if (state.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
      state.winner = state.roundWinner;
      state.screen = 'matchEnd';
      state.endTimer = 0;
      audio.play('win');
    } else {
      state.round += 1;
      state.screen = 'roundEnd';
      state.endTimer = 90;
      state.message = `${state.roundWinner.name} TAKES ROUND ${state.round - 1}`;
      state.messageTimer = 90;
    }
  }

  function stepProjectiles() {
    for (const p of state.projectiles) {
      p.x += p.vx * STEP;
      p.life -= 1;
      state.particles.push({
        x: p.x, y: p.y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
        life: 0.3, maxLife: 0.3, size: 5, color: p.trail, gravity: 0,
      });
      const target = state.fighters[1 - p.owner];
      const tc = fighterCentre(target);
      if (Math.abs(p.x - tc.x) < 46 && Math.abs(p.y - tc.y) < 80 && target.alive) {
        resolveHit(state.fighters[p.owner], target, MOVES.special, 'special');
        p.life = 0;
      }
    }
    state.projectiles = state.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < ARENA.width + 40);
  }

  function stepParticles() {
    for (const pt of state.particles) {
      pt.life -= STEP;
      pt.x += pt.vx * STEP;
      pt.y += pt.vy * STEP;
      pt.vy += pt.gravity * STEP;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0 && pt.y < ARENA.height + 40);
  }

  function stepPlay(input) {
    state.frame += 1;
    if (state.hitstop > 0) { state.hitstop -= 1; return; }
    if (state.shake > 0) state.shake -= 1;
    if (state.flash > 0) state.flash -= 1;
    if (state.messageTimer > 0) state.messageTimer -= 1;

    // Timer counts down; a timeout goes to the healthier fighter.
    state.timerAcc += STEP;
    if (state.timerAcc >= 1) {
      state.timerAcc -= 1;
      state.timer -= 1;
      if (state.timer <= 0) {
        state.timer = 0;
        const [a, b] = state.fighters;
        const winner = a.health === b.health ? null : (a.health > b.health ? a : b);
        if (winner) {
          const loser = winner === a ? b : a;
          loser.health = 0;
          loser.alive = false;
          loser.pose = POSES.KO;
          onKnockout(winner, loser);
        } else {
          state.roundWinner = null;
          state.screen = 'roundEnd';
          state.endTimer = 90;
          state.message = 'TIME UP — DRAW ROUND';
          state.messageTimer = 90;
          return;
        }
      }
    }

    const [a, b] = state.fighters;
    const firedA = stepFighter(a, input.p1, b);
    const firedB = stepFighter(b, input.p2, a);
    if (firedA === 'specialFired') spawnProjectile(0);
    if (firedB === 'specialFired') spawnProjectile(1);

    const hitA = meleeHit(a, b);
    if (hitA) resolveHit(a, b, hitA, 'melee');
    const hitB = meleeHit(b, a);
    if (hitB) resolveHit(b, a, hitB, 'melee');

    stepProjectiles();
    stepParticles();

    // KO slow-motion: the world crawls, then the round closes.
    if (state.koSlowmo > 0) {
      state.koSlowmo -= 1;
      if (state.koSlowmo === 0) endRound();
    }
  }

  function step(input, clicks) {
    if (state.screen === 'intro') {
      state.introTimer -= 1;
      if (state.messageTimer > 0) state.messageTimer -= 1;
      if (state.introTimer <= 0) {
        state.screen = 'play';
        state.message = 'FIGHT!';
        state.messageTimer = 45;
        audio.play('round');
      }
      stepParticles();
      return;
    }
    if (state.screen === 'roundEnd') {
      state.endTimer -= 1;
      stepParticles();
      if (state.endTimer <= 0) startRound();
      return;
    }
    if (state.screen === 'play') stepPlay(input);
    if (state.screen === 'matchEnd') {
      state.endTimer += 1;
      stepParticles();
    }
  }

  return {
    state,
    startMatch,
    startRound,
    step,
    spawnParticles,
    spawnProjectile,
    resolveHit,
  };
}
