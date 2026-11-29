// Forge of the Frozen Tide — one fighter: body, state machine and animation clock.
// A fighter is idle, walking, jumping, blocking, attacking, hit or KO'd; the pose
// the renderer draws comes straight from this state, so every state reads on screen.
import { ARENA, MOVES, PHYSICS, STEP } from './config.js';

export const POSES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', BLOCK: 'block',
  ATTACK: 'attack', HIT: 'hit', KO: 'ko', WIN: 'win',
};

export function createFighter(def, index) {
  return {
    index,
    def,
    name: def.name,
    title: def.title,
    x: def.startX,
    y: ARENA.groundY - PHYSICS.fighterHeight,
    vx: 0,
    vy: 0,
    facing: def.facing,
    health: 100,
    meter: 40,
    roundsWon: 0,
    pose: POSES.IDLE,
    poseTime: 0,
    attack: null, // { kind, phase, timer, hasHit }
    attackCooldown: 0,
    specialCooldown: 0,
    stun: 0,
    blocking: false,
    onGround: true,
    walkCycle: 0,
    alive: true,
  };
}

export function resetFighterForRound(f, def) {
  f.x = def.startX;
  f.y = ARENA.groundY - PHYSICS.fighterHeight;
  f.vx = 0;
  f.vy = 0;
  f.facing = def.facing;
  f.health = 100;
  f.meter = 40;
  f.pose = POSES.IDLE;
  f.poseTime = 0;
  f.attack = null;
  f.attackCooldown = 0;
  f.specialCooldown = 0;
  f.stun = 0;
  f.blocking = false;
  f.onGround = true;
  f.alive = true;
}

export function fighterCentre(f) {
  return { x: f.x + PHYSICS.fighterWidth / 2, y: f.y + PHYSICS.fighterHeight / 2 };
}

export function fighterFeet(f) {
  return { x: f.x + PHYSICS.fighterWidth / 2, y: f.y + PHYSICS.fighterHeight };
}

// Start an attack if the fighter is free to act; returns true when it started.
export function startAttack(f, kind) {
  if (!f.alive || f.stun > 0 || f.attack || f.attackCooldown > 0) return false;
  const move = MOVES[kind];
  if (kind === 'special') {
    if (f.meter < move.cost || f.specialCooldown > 0) return false;
    f.meter -= move.cost;
    f.specialCooldown = move.cooldown;
  }
  f.attack = { kind, phase: 'startup', timer: move.startup, hasHit: false };
  f.pose = POSES.ATTACK;
  f.poseTime = 0;
  return true;
}

// Advance one fixed step: timers, gravity, walking, and the attack phase machine.
// Returns 'specialFired' on the frame the special's projectile leaves the hand.
export function stepFighter(f, input, opponent) {
  f.poseTime += 1;
  if (f.attackCooldown > 0) f.attackCooldown -= 1;
  if (f.specialCooldown > 0) f.specialCooldown -= 1;
  if (f.stun > 0) {
    f.stun -= 1;
    f.pose = POSES.HIT;
    if (f.stun === 0) f.pose = POSES.IDLE;
  }

  let firedSpecial = false;
  if (f.attack) {
    const move = MOVES[f.attack.kind];
    f.attack.timer -= 1;
    if (f.attack.phase === 'startup' && f.attack.timer <= 0) {
      f.attack.phase = 'active';
      f.attack.timer = move.active;
      if (f.attack.kind === 'special') firedSpecial = true;
    } else if (f.attack.phase === 'active' && f.attack.timer <= 0) {
      f.attack.phase = 'recovery';
      f.attack.timer = move.recovery;
    } else if (f.attack.phase === 'recovery' && f.attack.timer <= 0) {
      f.attack = null;
      f.attackCooldown = 3;
      if (f.pose === POSES.ATTACK) f.pose = POSES.IDLE;
    }
    // Attackers plant their feet; knockback still moves them.
    f.vx = 0;
  } else if (f.stun <= 0 && f.alive && f.pose !== POSES.WIN) {
    f.facing = opponent.x + PHYSICS.fighterWidth / 2 > f.x + PHYSICS.fighterWidth / 2 ? 1 : -1;
    f.blocking = input.block && f.onGround;
    if (f.blocking) {
      f.pose = POSES.BLOCK;
      f.vx = 0;
    } else if (input.move !== 0) {
      f.vx = input.move * PHYSICS.walkSpeed;
      f.pose = POSES.WALK;
      f.walkCycle += 1;
    } else {
      f.vx = 0;
      if (f.pose !== POSES.JUMP) f.pose = POSES.IDLE;
    }
    if (input.jump && f.onGround) {
      f.vy = -PHYSICS.jumpSpeed;
      f.onGround = false;
      f.pose = POSES.JUMP;
    }
    if (input.jab) startAttack(f, 'jab');
    else if (input.kick) startAttack(f, 'kick');
    else if (input.special) startAttack(f, 'special');
  }

  // Gravity and floor.
  f.vy += PHYSICS.gravity * STEP;
  f.y += f.vy * STEP;
  if (f.y >= ARENA.groundY - PHYSICS.fighterHeight) {
    f.y = ARENA.groundY - PHYSICS.fighterHeight;
    f.vy = 0;
    f.onGround = true;
    if (f.pose === POSES.JUMP) f.pose = POSES.IDLE;
  }

  // Horizontal movement, clamped to the arena and pushed out of the opponent.
  f.x += f.vx * STEP;
  if (f.x < ARENA.leftWall) f.x = ARENA.leftWall;
  if (f.x > ARENA.rightWall - PHYSICS.fighterWidth) f.x = ARENA.rightWall - PHYSICS.fighterWidth;
  const overlap = PHYSICS.fighterWidth - Math.abs((f.x + PHYSICS.fighterWidth / 2) - (opponent.x + PHYSICS.fighterWidth / 2));
  if (overlap > 0 && Math.abs(f.y - opponent.y) < PHYSICS.fighterHeight * 0.8) {
    const push = overlap / 2 + 0.5;
    f.x += f.x + PHYSICS.fighterWidth / 2 < opponent.x + PHYSICS.fighterWidth / 2 ? -push : push;
    if (f.x < ARENA.leftWall) f.x = ARENA.leftWall;
    if (f.x > ARENA.rightWall - PHYSICS.fighterWidth) f.x = ARENA.rightWall - PHYSICS.fighterWidth;
  }
  return firedSpecial ? 'specialFired' : null;
}

// Apply a landed hit: damage (or chip through block), stun, knockback, meter.
// A KO also drops the loser's pose so the renderer lays them flat.
export function applyHit(attacker, defender, move, blocked) {
  const damage = blocked ? PHYSICS.blockDamage : move.damage;
  defender.health = Math.max(0, defender.health - damage);
  defender.meter = Math.min(100, defender.meter + 4);
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  if (!blocked) {
    defender.stun = move.stun;
    defender.attack = null;
    defender.pose = POSES.HIT;
    defender.poseTime = 0;
    const dir = defender.x + PHYSICS.fighterWidth / 2 >= attacker.x + PHYSICS.fighterWidth / 2 ? 1 : -1;
    defender.x += dir * move.knockback;
    if (defender.x < ARENA.leftWall) defender.x = ARENA.leftWall;
    if (defender.x > ARENA.rightWall - PHYSICS.fighterWidth) defender.x = ARENA.rightWall - PHYSICS.fighterWidth;
  }
  if (defender.health <= 0) {
    defender.alive = false;
    defender.pose = POSES.KO;
    defender.poseTime = 0;
    defender.stun = 0;
    defender.attack = null;
  }
  return { damage, blocked, ko: defender.health <= 0 };
}
