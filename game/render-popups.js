// Score popups, objective banner, warning flashes, boss phase banner.
import { W } from './render-3d-jet.js';
import { clamp } from './sim-flight-physics-lift-drag.js';

export function createPopups() { return { list: [], banner: null }; }

export function popup(pop, text, x, y, color = '#ffd23f', size = 30) {
  pop.list.push({ text, x, y, color, size, age: 0 });
  if (pop.list.length > 14) pop.list.shift();
}
export function banner(pop, title, sub = '', color = '#ffd23f', dur = 2.6) {
  pop.banner = { title, sub, color, age: 0, dur };
}

export function stepPopups(pop, dt) {
  for (const p of pop.list) { p.age += dt; p.y -= 44 * dt; }
  pop.list = pop.list.filter(p => p.age < 1.7);
  if (pop.banner) {
    pop.banner.age += dt;
    if (pop.banner.age > pop.banner.dur) pop.banner = null;
  }
}

export function drawPopups(ctx, pop) {
  ctx.textAlign = 'center';
  for (const p of pop.list) {
    const a = clamp(1 - p.age / 1.7, 0, 1);
    const scale = 1 + Math.max(0, 0.35 - p.age) * 1.1;
    ctx.font = `900 ${Math.round(p.size * scale)}px system-ui`;
    ctx.globalAlpha = a;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,18,32,0.85)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  if (pop.banner) {
    const b = pop.banner;
    const a = clamp(Math.min(b.age * 3, (b.dur - b.age) * 2), 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8,20,38,0.72)';
    ctx.fillRect(0, 118, W, b.sub ? 96 : 68);
    ctx.fillStyle = b.color;
    ctx.font = '900 44px system-ui';
    ctx.fillText(b.title, W / 2, 166);
    if (b.sub) {
      ctx.fillStyle = '#e8f2fa'; ctx.font = '600 21px system-ui';
      ctx.fillText(b.sub, W / 2, 198);
    }
    ctx.globalAlpha = 1;
  }
}

// Big centre warning (STALL / MISSILE / PULL UP) with flashing frame.
export function drawWarning(ctx, text, t, color = '#ff4040') {
  if (!text) return;
  if (Math.sin(t * 9) < -0.35) return; // flash
  ctx.textAlign = 'center';
  ctx.font = '900 40px system-ui';
  ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(30,0,0,0.85)';
  ctx.strokeText('⚠ ' + text, W / 2, 262);
  ctx.fillStyle = color;
  ctx.fillText('⚠ ' + text, W / 2, 262);
}
