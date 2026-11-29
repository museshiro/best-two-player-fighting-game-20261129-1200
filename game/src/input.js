// Forge of the Frozen Tide — keyboard + mouse input for both players.
// Held keys are a live set; pressed keys are edge-triggered once per keydown so a
// held attack button never auto-fires. Mouse clicks hit the on-screen buttons.
import { KEYS } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clickQueue = [];
  let anyKeyHandler = null;

  function isGameKey(code) {
    const all = [...Object.values(KEYS.p1), ...Object.values(KEYS.p2)];
    return all.includes(code) || code === 'Enter' || code === 'Escape' || code === 'KeyM' || code === 'KeyP' || code === 'KeyR';
  }

  window.addEventListener('keydown', (event) => {
    if (!isGameKey(event.code)) return;
    event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
    if (anyKeyHandler) anyKeyHandler(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    clickQueue.push({
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    });
    if (anyKeyHandler) anyKeyHandler('Click');
  });

  // Per-player view: -1/0/1 movement, jump/block held, attack edges.
  // Edges are consumed by read(), so a held button never auto-fires.
  function playerState(map) {
    return {
      move: (held.has(map.left) ? -1 : 0) + (held.has(map.right) ? 1 : 0),
      jump: pressed.has(map.jump),
      block: held.has(map.block),
      jab: pressed.has(map.jab),
      kick: pressed.has(map.kick),
      special: pressed.has(map.special),
    };
  }

  function read() {
    const state = { p1: playerState(KEYS.p1), p2: playerState(KEYS.p2) };
    pressed.clear();
    return state;
  }

  function consumeClicks() {
    return clickQueue.splice(0, clickQueue.length);
  }

  function wasPressed(code) {
    const hit = pressed.has(code);
    if (hit) pressed.delete(code);
    return hit;
  }

  function onAnyKey(handler) { anyKeyHandler = handler; }

  return { read, consumeClicks, wasPressed, onAnyKey, held };
}
