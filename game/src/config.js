// Forge of the Frozen Tide — shared constants: arena, fighters, moves, rounds.
// One place for every number the combat, rendering and shot-staging code agrees on.
export const ARENA = { width: 1280, height: 720, groundY: 600, leftWall: 60, rightWall: 1220 };
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const STEP = 1 / 60;

export const FIGHTER_DEFS = [
  {
    id: 'brasa',
    name: 'BRASA',
    title: 'the Ember Blacksmith',
    color: '#ff7a1a',
    dark: '#a83208',
    accent: '#ffd23e',
    skin: '#e8a06a',
    weapon: 'hammer',
    startX: 380,
    facing: 1,
  },
  {
    id: 'nila',
    name: 'NILA',
    title: 'the Frost Fisher',
    color: '#37c8ff',
    dark: '#0b5e8a',
    accent: '#b8f1ff',
    skin: '#f0c8a0',
    weapon: 'harpoon',
    startX: 900,
    facing: -1,
  },
];

// Jab is fast and short, kick reaches further and hits harder, special fires a
// projectile across the arena. Recovery grows with reach, so every move is a read.
export const MOVES = {
  jab: { damage: 5, range: 92, startup: 4, active: 4, recovery: 10, stun: 14, knockback: 4, meter: 8 },
  kick: { damage: 9, range: 128, startup: 8, active: 5, recovery: 16, stun: 20, knockback: 9, meter: 12 },
  special: { damage: 12, range: 9999, startup: 12, active: 2, recovery: 24, stun: 24, knockback: 12, meter: -30, cost: 30, cooldown: 150 },
};

export const PHYSICS = {
  walkSpeed: 260,
  jumpSpeed: 760,
  gravity: 2100,
  fighterWidth: 74,
  fighterHeight: 148,
  blockDamage: 1,
};

export const SCREENS = {
  TITLE: 'title',
  INTRO: 'intro',
  PLAY: 'play',
  PAUSED: 'paused',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};

// One keyboard, two fighters: P1 on the left hand, P2 on the arrows.
export const KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', kick: 'Period', special: 'Slash' },
};
