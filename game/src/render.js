// Forge of the Frozen Tide — every pixel: the frozen-tide dock stage, both
// fighters drawn as code (no image files), health bars, timer, round pips,
// meters, particles, projectiles and every screen. Built to read at 300px wide.
import { ARENA, PHYSICS, ROUND_TIME } from './config.js';
import { POSES, fighterCentre } from './fighter.js';

const W = ARENA.width;
const H = ARENA.height;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, frame) {
  // Dusk sky: ember orange bleeding into frost blue over a frozen harbour.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1b1440');
  sky.addColorStop(0.45, '#4a2a5e');
  sky.addColorStop(0.72, '#c65a2e');
  sky.addColorStop(1, '#0e1a2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Low sun, half drowned in the tide.
  const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 190);
  sun.addColorStop(0, 'rgba(255,190,80,0.95)');
  sun.addColorStop(0.5, 'rgba(255,110,40,0.45)');
  sun.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(380, 240, 520, 420);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(640, 470, 52, 0, Math.PI * 2);
  ctx.fill();
  // Distant cliffs and the frozen sea.
  ctx.fillStyle = '#241a3d';
  ctx.beginPath();
  ctx.moveTo(0, 520); ctx.lineTo(180, 400); ctx.lineTo(330, 510); ctx.lineTo(470, 430);
  ctx.lineTo(640, 520); ctx.lineTo(820, 420); ctx.lineTo(990, 510); ctx.lineTo(1140, 410);
  ctx.lineTo(1280, 500); ctx.lineTo(1280, 620); ctx.lineTo(0, 620); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#16283f';
  ctx.fillRect(0, 520, W, 84);
  ctx.strokeStyle = 'rgba(180,230,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const y = 532 + i * 12;
    ctx.beginPath();
    ctx.moveTo(((frame * (1 + i * 0.3) + i * 173) % 1400) - 60, y);
    ctx.lineTo(((frame * (1 + i * 0.3) + i * 173) % 1400) + 60, y);
    ctx.stroke();
  }
  // Wooden dock planks and the lava crack down its middle.
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(0, ARENA.groundY, W, H - ARENA.groundY);
  ctx.fillStyle = '#6d4729';
  for (let x = 0; x < W; x += 80) ctx.fillRect(x, ARENA.groundY, 4, H - ARENA.groundY);
  ctx.strokeStyle = '#2e1c0e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, ARENA.groundY); ctx.lineTo(W, ARENA.groundY); ctx.stroke();
  const crack = ctx.createLinearGradient(600, 0, 680, 0);
  crack.addColorStop(0, 'rgba(255,90,20,0)');
  crack.addColorStop(0.5, 'rgba(255,120,30,0.9)');
  crack.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = crack;
  ctx.fillRect(600, ARENA.groundY, 80, H - ARENA.groundY);
  // Falling snow and drifting embers, ambient only — they never touch gameplay.
  for (let i = 0; i < 26; i += 1) {
    const sx = (i * 173 + frame * (1 + (i % 3))) % W;
    const sy = (i * 97 + frame * 2) % 620;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,170,60,0.8)' : 'rgba(220,240,255,0.75)';
    ctx.fillRect(sx, sy, 3, 3);
  }
}

function drawFighter(ctx, f, frame) {
  const w = PHYSICS.fighterWidth;
  const h = PHYSICS.fighterHeight;
  const x = f.x;
  const y = f.y;
  const dir = f.facing;
  const bob = f.pose === POSES.IDLE ? Math.sin((frame + f.index * 30) * 0.08) * 3 : 0;
  const walkSwing = f.pose === POSES.WALK ? Math.sin(f.walkCycle * 0.35) * 9 : 0;
  ctx.save();
  ctx.translate(x + w / 2, y + h);
  ctx.scale(dir, 1);
  if (f.pose === POSES.KO) {
    // Fallen flat, face up, weapon dropped beside the body.
    ctx.rotate(0);
    ctx.fillStyle = f.def.dark;
    ctx.fillRect(-w / 2 - 18, -16, w + 36, 16);
    ctx.fillStyle = f.def.color;
    ctx.fillRect(-w / 2 - 18, -16, w + 36, 6);
    ctx.fillStyle = f.def.skin;
    ctx.beginPath(); ctx.arc(w / 2 + 22, -8, 13, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  const lean = f.pose === POSES.ATTACK ? 8 : f.pose === POSES.HIT ? -10 : f.pose === POSES.BLOCK ? -4 : 4;
  ctx.rotate((lean * Math.PI) / 180);
  ctx.translate(0, bob);
  // Legs.
  ctx.fillStyle = '#2a2118';
  const legA = walkSwing;
  const legB = -walkSwing;
  ctx.fillRect(-16 + legA, -52, 13, 52);
  ctx.fillRect(4 + legB, -52, 13, 52);
  ctx.fillStyle = '#1c150f';
  ctx.fillRect(-18 + legA, -4, 18, 5);
  ctx.fillRect(2 + legB, -4, 18, 5);
  // Torso: Brasa wears a soot-black apron, Nila a frost-blue parka.
  ctx.fillStyle = f.def.dark;
  roundRect(ctx, -24, -118, 48, 70, 8);
  ctx.fill();
  ctx.fillStyle = f.def.color;
  roundRect(ctx, -24, -118, 48, 18, 8);
  ctx.fill();
  // Belt / sash.
  ctx.fillStyle = f.def.accent;
  ctx.fillRect(-24, -58, 48, 7);
  // Head with fighter-specific silhouette: Brasa's horned forge helm, Nila's hood.
  ctx.fillStyle = f.def.skin;
  ctx.beginPath(); ctx.arc(2, -134, 16, 0, Math.PI * 2); ctx.fill();
  if (f.index === 0) {
    ctx.fillStyle = '#3a3a44';
    ctx.beginPath(); ctx.arc(2, -138, 15, Math.PI, 0); ctx.fill();
    ctx.fillStyle = f.def.accent;
    ctx.beginPath(); ctx.moveTo(-12, -146); ctx.lineTo(-22, -162); ctx.lineTo(-6, -152); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, -146); ctx.lineTo(26, -162); ctx.lineTo(10, -152); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff5a1a';
    ctx.fillRect(-4, -140, 12, 3);
  } else {
    ctx.fillStyle = f.def.color;
    ctx.beginPath(); ctx.arc(2, -136, 19, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(-17, -138, 8, 26);
    ctx.fillStyle = f.def.accent;
    ctx.fillRect(-17, -114, 8, 5);
  }
  // Eyes, narrowed when attacking or blocking.
  ctx.fillStyle = '#14100c';
  const eyeH = f.pose === POSES.ATTACK || f.pose === POSES.BLOCK ? 2 : 4;
  ctx.fillRect(6, -138, 7, eyeH);
  // Arms and weapon, posed per state.
  const armSwing = f.pose === POSES.WALK ? Math.sin(f.walkCycle * 0.35) * 6 : 0;
  ctx.fillStyle = f.def.skin;
  if (f.pose === POSES.BLOCK) {
    // Both forearms crossed in front, guard up.
    ctx.fillStyle = f.def.dark;
    ctx.fillRect(8, -112, 10, 46);
    ctx.fillRect(16, -104, 10, 40);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(6, -116); ctx.lineTo(30, -66); ctx.stroke();
  } else if (f.attack) {
    const move = f.attack.kind;
    const ext = f.attack.phase === 'active' ? 1 : f.attack.phase === 'startup' ? 0.45 : 0.6;
    const reach = move === 'kick' ? 74 : move === 'jab' ? 46 : 40;
    if (move === 'kick') {
      // High roundhouse leg extended.
      ctx.fillStyle = '#2a2118';
      ctx.fillRect(6, -96 + 26, 34 + reach * 0.5, 13);
      ctx.fillStyle = f.def.accent;
      ctx.fillRect(30 + reach * 0.5, -96 + 26, 14, 13);
    } else if (move === 'jab') {
      ctx.fillStyle = f.def.skin;
      ctx.fillRect(8, -104, 22 + reach * ext, 12);
      ctx.fillStyle = f.def.color;
      ctx.fillRect(24 + reach * ext, -106, 12, 16);
    } else {
      // Special: weapon raised, palm forward, projectile leaving.
      ctx.fillStyle = f.def.skin;
      ctx.fillRect(10, -118, 12, 30);
      ctx.fillStyle = f.def.accent;
      ctx.beginPath(); ctx.arc(34, -112, 9, 0, Math.PI * 2); ctx.fill();
    }
    drawWeapon(ctx, f, ext, move);
  } else {
    ctx.fillRect(-30 + armSwing, -110, 11, 44);
    ctx.fillRect(16 - armSwing, -110, 11, 44);
    drawWeapon(ctx, f, 0, null);
  }
  // Hit flash: white silhouette blink on the frame of impact.
  if (f.pose === POSES.HIT && f.poseTime < 4) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -26, -152, 52, 152, 8);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, ARENA.groundY + 8, 46, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawWeapon(ctx, f, ext, move) {
  // Brasa's hammer / Nila's harpoon, carried at the side or swung with the attack.
  ctx.save();
  ctx.translate(20, -70);
  if (f.attack && move !== 'kick') ctx.rotate(-0.9 * ext);
  else ctx.rotate(0.25);
  if (f.index === 0) {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-3, -34, 6, 52);
    ctx.fillStyle = '#9aa2ad';
    ctx.fillRect(-16, -46, 32, 16);
    ctx.fillStyle = f.def.accent;
    ctx.fillRect(-16, -46, 32, 4);
  } else {
    ctx.fillStyle = '#8a6b3f';
    ctx.fillRect(-2, -40, 5, 62);
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath(); ctx.moveTo(-2, -58); ctx.lineTo(10, -40); ctx.lineTo(3, -38); ctx.lineTo(-2, -44); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(3, -58); ctx.lineTo(-9, -40); ctx.lineTo(-2, -38); ctx.lineTo(3, -44); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawHealthBar(ctx, f, isLeft) {
  const barW = 520;
  const barH = 30;
  const x = isLeft ? 40 : W - 40 - barW;
  const y = 26;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 6, y - 6, barW + 12, barH + 12, 8);
  ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, barW, barH);
  const frac = Math.max(0, f.health / 100);
  const grad = ctx.createLinearGradient(x, 0, x + barW, 0);
  if (f.index === 0) { grad.addColorStop(0, '#ffd23e'); grad.addColorStop(1, '#ff5a1a'); }
  else { grad.addColorStop(0, '#59d8ff'); grad.addColorStop(1, '#2a7fff'); }
  ctx.fillStyle = grad;
  if (isLeft) ctx.fillRect(x, y, barW * frac, barH);
  else ctx.fillRect(x + barW * (1 - frac), y, barW * frac, barH);
  // Damage ghost: pale segment where health was just lost.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  if (isLeft) ctx.fillRect(x + barW * frac, y, Math.max(0, barW * 0.06), barH);
  else ctx.fillRect(x + barW * (1 - frac) - Math.max(0, barW * 0.06), y, Math.max(0, barW * 0.06), barH);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, barW, barH);
  // Name plate.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = isLeft ? 'left' : 'right';
  ctx.fillText(f.name, isLeft ? x : x + barW, y + barH + 30);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(f.title, isLeft ? x : x + barW, y + barH + 62);
  // Meter under the bar, clear of the title line above it.
  const meterW = 300;
  const meterX = isLeft ? x : x + barW - meterW;
  const meterY = y + barH + 70;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(meterX - 2, meterY - 2, meterW + 4, 12);
  ctx.fillStyle = '#222';
  ctx.fillRect(meterX, meterY, meterW, 8);
  ctx.fillStyle = f.def.accent;
  ctx.fillRect(meterX, meterY, meterW * (f.meter / 100), 8);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = isLeft ? 'left' : 'right';
  ctx.fillText(f.meter >= 30 ? 'SPECIAL READY' : 'METER', isLeft ? meterX : meterX + meterW, meterY + 24);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    const px = isLeft ? x + 14 + i * 26 : x + barW - 14 - i * 26;
    ctx.arc(px, y + barH + 40, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < f.roundsWon ? f.def.accent : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, p.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.trail;
    ctx.beginPath();
    ctx.arc(p.x - Math.sign(p.vx) * 22, p.y, 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, particles) {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawCenterText(ctx, text, y, size, color, outline) {
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = outline || 'rgba(0,0,0,0.8)';
  ctx.strokeText(text, W / 2, y);
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, y);
}

function drawTitleScreen(ctx, state, frame) {
  drawCenterText(ctx, 'FORGE OF THE', 120, 44, '#b8f1ff');
  drawCenterText(ctx, 'FROZEN TIDE', 180, 84, '#ffd23e');
  ctx.font = '22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText("A blacksmith's hammer meets a fisher's harpoon", W / 2, 236);
  ctx.fillText('where lava kisses the frozen tide.', W / 2, 264);
  // Controls card first, so the fighters stand in front of it, not behind it.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, 240, 300, 800, 150, 12);
  ctx.fill();
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.textAlign = 'center';
  ctx.fillText('P1 — BRASA', 440, 330);
  ctx.fillStyle = '#59d8ff';
  ctx.fillText('P2 — NILA', 840, 330);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A / D move · W jump · S block', 440, 362);
  ctx.fillText('F jab · G kick · H special', 440, 390);
  ctx.fillText('← / → move · ↑ jump · ↓ block', 840, 362);
  ctx.fillText(', jab · . kick · / special', 840, 390);
  // The two fighters face off across the dock, VS between them.
  const [a, b] = state.fighters;
  drawFighter(ctx, a, frame);
  drawFighter(ctx, b, frame);
  drawCenterText(ctx, 'VS', 330, 56, '#ffffff');
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffffff';
  const pulse = 0.6 + 0.4 * Math.sin(frame * 0.12);
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', W / 2, 480);
  ctx.globalAlpha = 1;
  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Best of 3 rounds · 60 seconds · P pause · M mute · R rematch', W / 2, 510);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function render(state, frame) {
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawBackground(ctx, frame);
    const screen = state.screen;

    if (screen === 'title') {
      drawTitleScreen(ctx, state, frame);
      ctx.restore();
      return;
    }

    drawHealthBar(ctx, state.fighters[0], true);
    drawHealthBar(ctx, state.fighters[1], false);
    // Round timer in a medallion between the bars.
    ctx.fillStyle = '#101830';
    ctx.beginPath(); ctx.arc(W / 2, 44, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.max(0, Math.ceil(state.timer))), W / 2, 46);
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(`ROUND ${state.round}`, W / 2, 92);

    drawProjectiles(ctx, state.projectiles);
    const [a, b] = state.fighters;
    // Draw the fighter further back first so overlaps read correctly.
    if (a.y <= b.y) { drawFighter(ctx, a, frame); drawFighter(ctx, b, frame); }
    else { drawFighter(ctx, b, frame); drawFighter(ctx, a, frame); }
    drawParticles(ctx, state.particles);

    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${0.18 * (state.flash / 4)})`;
      ctx.fillRect(0, 0, W, H);
    }

    if (screen === 'intro') {
      drawCenterText(ctx, state.message, 300, 72, '#ffffff');
      drawCenterText(ctx, 'BRASA  vs  NILA', 370, 30, '#ffd23e');
    } else if (screen === 'play' && state.messageTimer > 0) {
      drawCenterText(ctx, state.message, 300, 72, '#ffd23e');
    } else if (screen === 'roundEnd') {
      drawCenterText(ctx, state.message, 300, 56, '#ffd23e');
      drawCenterText(ctx, `${state.fighters[0].roundsWon}  —  ${state.fighters[1].roundsWon}`, 380, 34, '#ffffff');
    } else if (screen === 'matchEnd' && state.winner) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 180, W, 240);
      drawCenterText(ctx, 'K.O.', 250, 96, '#ff4d2e');
      drawCenterText(ctx, `${state.winner.name} WINS!`, 330, 52, state.winner.def.accent);
      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${state.winner.title} takes the frozen tide.`, W / 2, 368);
      ctx.font = 'bold 20px sans-serif';
      const pulse = 0.6 + 0.4 * Math.sin(frame * 0.12);
      ctx.globalAlpha = pulse;
      ctx.fillText('PRESS R OR CLICK FOR REMATCH', W / 2, 404);
      ctx.globalAlpha = 1;
    } else if (screen === 'paused') {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, W, H);
      drawCenterText(ctx, 'PAUSED', 320, 72, '#ffffff');
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('P / ESC to resume · R to restart the match', W / 2, 400);
    }
    ctx.restore();
  }

  return { render };
}
