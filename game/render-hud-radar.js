// 2D HUD: giant speed/altitude/heading, radar scope with blips, RWR,
// lock-on diamond, weapon stations, fuel/hull, score + CHAIN, boss bar,
// blackout/redout vignettes and the cockpit frame.
import { project, W, H } from './render-3d-jet.js';
import { clamp, knots, feet, headingDeg } from './sim-flight-physics-lift-drag.js';
import { windLabel } from './sim-weather-conditions.js';
import { fmt } from './sim-scoring-grades.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7,22,38,0.72)';
  ctx.strokeStyle = 'rgba(120,200,255,0.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}

export function drawHUD(ctx, G, cam, t) {
  const f = G.f;
  // top bar: sortie + objective + score/chain
  panel(ctx, 16, 12, 560, 58);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 21px system-ui';
  ctx.fillText(G.sortie.name, 32, 40);
  ctx.fillStyle = '#e8f2fa'; ctx.font = '700 16px system-ui';
  ctx.fillText('🎯 ' + G.objectiveText, 32, 62);
  panel(ctx, 952, 12, 312, 58);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 30px system-ui';
  ctx.fillText(fmt(G.score.total), 1248, 44);
  ctx.fillStyle = G.score.chain > 1 ? '#ff9f43' : '#8fb8d8'; ctx.font = '900 17px system-ui';
  ctx.fillText(G.score.chain > 1 ? `🔥 CHAIN ×${G.score.chain}` : 'SCORE', 1248, 64);

  drawHeadingTape(ctx, f);
  drawGiantReadouts(ctx, G);
  drawRadar(ctx, G, t);
  drawRWR(ctx, G, t);
  drawWeapons(ctx, G);
  drawLockDiamond(ctx, G, cam, t);
  if (G.boss && !G.boss.dead) drawBossBar(ctx, G.boss, t);
  // wind + weather chip
  panel(ctx, 16, 84, 300, 36);
  ctx.textAlign = 'left'; ctx.fillStyle = '#bfe9ff'; ctx.font = '800 16px system-ui';
  ctx.fillText(`${G.weather.icon} ${G.weather.name.split(' ')[0]} · ${windLabel(G.weather)}`, 30, 107);
  // reticle
  ctx.strokeStyle = G.weapons.locked ? '#ff4040' : 'rgba(140,255,190,0.9)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(W / 2, H / 2, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 44, H / 2); ctx.lineTo(W / 2 - 30, H / 2);
  ctx.moveTo(W / 2 + 30, H / 2); ctx.lineTo(W / 2 + 44, H / 2);
  ctx.moveTo(W / 2, H / 2 - 44); ctx.lineTo(W / 2, H / 2 - 30);
  ctx.moveTo(W / 2, H / 2 + 30); ctx.lineTo(W / 2, H / 2 + 44);
  ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(W / 2, H / 2, 2.6, 0, Math.PI * 2); ctx.fill();
  // artificial horizon ladder (small, centre)
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-f.roll);
  ctx.strokeStyle = 'rgba(140,255,190,0.75)'; ctx.lineWidth = 2.2;
  for (const [dy, wdt, lab] of [[-90, 60, '20'], [-45, 84, '10'], [45, 84, '-10'], [90, 60, '-20']]) {
    const yy = dy + f.pitch * 260;
    ctx.beginPath(); ctx.moveTo(-wdt, yy); ctx.lineTo(-26, yy); ctx.moveTo(26, yy); ctx.lineTo(wdt, yy); ctx.stroke();
    ctx.fillStyle = 'rgba(180,255,210,0.85)'; ctx.font = '700 12px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(lab, -wdt - 16, yy + 4); ctx.fillText(lab, wdt + 16, yy + 4);
  }
  ctx.restore();
  drawVignettes(ctx, f);
  if (G.cockpit) drawCockpit(ctx, G, t);
}

function drawHeadingTape(ctx, f) {
  const cx = W / 2, y = 30;
  panel(ctx, cx - 190, 10, 380, 42);
  ctx.save();
  ctx.beginPath(); ctx.rect(cx - 182, 12, 364, 38); ctx.clip();
  const hdg = headingDeg(f.heading);
  ctx.textAlign = 'center';
  for (let raw = Math.floor((hdg - 60) / 10) * 10; raw <= hdg + 60; raw += 10) {
    const d = raw - hdg;
    const x = cx + d * 3;
    const val = ((raw % 360) + 360) % 360;
    ctx.strokeStyle = '#8fd8ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x, val % 30 === 0 ? 30 : 35); ctx.stroke();
    if (val % 30 === 0) {
      ctx.fillStyle = '#e8f2fa'; ctx.font = '800 15px system-ui';
      const lab = val === 0 ? 'N' : val === 90 ? 'E' : val === 180 ? 'S' : val === 270 ? 'W' : String(val / 10).padStart(2, '0');
      ctx.fillText(lab, x, 27);
    }
  }
  ctx.restore();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.moveTo(cx - 8, 52); ctx.lineTo(cx + 8, 52); ctx.lineTo(cx, 42); ctx.closePath(); ctx.fill();
  ctx.font = '900 17px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(String(hdg).padStart(3, '0') + '°', cx, 70);
}

function drawGiantReadouts(ctx, G) {
  const f = G.f;
  // SPEED left, ALTITUDE right — huge numerals
  panel(ctx, 16, 250, 196, 128);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fd8ff'; ctx.font = '900 16px system-ui';
  ctx.fillText('SPEED', 32, 278);
  ctx.fillStyle = f.stalled ? '#ff5d5d' : '#ffffff'; ctx.font = '900 58px system-ui';
  ctx.fillText(String(knots(f.speed)), 30, 336);
  ctx.fillStyle = '#bfe9ff'; ctx.font = '800 16px system-ui';
  ctx.fillText(`KT · M${(f.speed / 343).toFixed(2)}`, 32, 362);
  panel(ctx, W - 212, 250, 196, 128);
  ctx.fillStyle = '#8fd8ff'; ctx.font = '900 16px system-ui';
  ctx.fillText('ALTITUDE', W - 196, 278);
  ctx.fillStyle = f.alt < 120 ? '#ff9f43' : '#ffffff'; ctx.font = '900 50px system-ui';
  ctx.fillText(fmt(feet(f.alt)), W - 198, 336);
  ctx.fillStyle = '#bfe9ff'; ctx.font = '800 16px system-ui';
  ctx.fillText('FT AGL ' + Math.round(f.alt) + 'm', W - 196, 362);
  // throttle arc under speed
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(32, 392, 164, 12);
  ctx.fillStyle = f.afterburner ? '#ff5d5d' : '#ffd23f';
  ctx.fillRect(32, 392, 164 * f.throttle, 12);
  ctx.fillStyle = '#e8f2fa'; ctx.font = '800 13px system-ui';
  ctx.fillText(f.afterburner ? '🔥 AFTERBURNER' : 'THROTTLE ' + Math.round(f.throttle * 100) + '%', 32, 422);
}

function drawRadar(ctx, G, t) {
  const cx = 118, cy = 598, r = 88;
  ctx.fillStyle = 'rgba(4,26,20,0.82)';
  ctx.strokeStyle = 'rgba(70,255,170,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(70,255,170,0.3)'; ctx.lineWidth = 1.2;
  for (const rr of [r / 3, (2 * r) / 3]) { ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
  // sweep
  const sa = (t * 1.6) % (Math.PI * 2);
  const grad = ctx.createConicGradient ? null : null;
  ctx.strokeStyle = 'rgba(120,255,190,0.9)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sa) * r, cy + Math.sin(sa) * r); ctx.stroke();
  // blips: enemies red, carrier blue square, gates green, missiles orange
  const RANGE = 5200;
  const blip = (x, z, color, size, square) => {
    const dx = x - G.f.x, dz = z - G.f.z;
    const fwd = dx * Math.sin(G.f.heading) - dz * Math.cos(G.f.heading);
    const right = dx * Math.cos(G.f.heading) + dz * Math.sin(G.f.heading);
    const px = cx + clamp(right / RANGE, -1, 1) * (r - 6);
    const py = cy - clamp(fwd / RANGE, -1, 1) * (r - 6);
    ctx.fillStyle = color;
    if (square) ctx.fillRect(px - size / 2, py - size / 2, size, size);
    else { ctx.beginPath(); ctx.arc(px, py, size / 2, 0, Math.PI * 2); ctx.fill(); }
  };
  blip(G.carrier.x, G.carrier.z, '#4db8ff', 11, true);
  for (const g of G.gates || []) blip(g[0], g[2], '#2ee66b', 8, false);
  for (const e of G.enemies) if (!e.dead) blip(e.x, e.z, e.kind === 'boss' ? '#ff2e88' : '#ff4040', e.kind === 'boss' ? 13 : 9, false);
  for (const m of G.weapons.flying) if (!m.friendly) blip(m.x, m.z, '#ff9f43', 7, false);
  // own ship triangle
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(cx, cy - 8); ctx.lineTo(cx - 6, cy + 7); ctx.lineTo(cx + 6, cy + 7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7dffc4'; ctx.font = '900 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('RADAR', cx, cy - r + 17);
}

function drawRWR(ctx, G, t) {
  const cx = 252, cy = 598, r = 44;
  const incoming = G.weapons.flying.some(m => !m.friendly);
  ctx.fillStyle = 'rgba(30,8,8,0.8)';
  ctx.strokeStyle = incoming && Math.sin(t * 10) > 0 ? '#ff4040' : 'rgba(255,140,140,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffb3b3'; ctx.font = '900 12px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('RWR', cx, cy - r - 7);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(cx, cy - 6); ctx.lineTo(cx - 5, cy + 6); ctx.lineTo(cx + 5, cy + 6); ctx.closePath(); ctx.fill();
  for (const m of G.weapons.flying) {
    if (m.friendly) continue;
    const ang = Math.atan2(m.x - G.f.x, -(m.z - G.f.z)) - G.f.heading;
    const px = cx + Math.sin(ang) * (r - 9), py = cy - Math.cos(ang) * (r - 9);
    ctx.fillStyle = '#ff4040'; ctx.font = '900 15px system-ui';
    ctx.fillText('▲', px, py + 5);
  }
  if (incoming) {
    ctx.fillStyle = '#ff5d5d'; ctx.font = '900 14px system-ui';
    ctx.fillText('MISSILE!', cx, cy + r + 18);
  }
}

function drawWeapons(ctx, G) {
  const w = G.weapons, f = G.f;
  panel(ctx, 430, 636, 420, 72);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fd8ff'; ctx.font = '900 13px system-ui';
  ctx.fillText('WEAPON STATIONS', 448, 658);
  for (let i = 0; i < w.missilesMax; i++) {
    const x = 452 + i * 34, y = 682;
    ctx.fillStyle = i < w.missiles ? (w.locked ? '#ff5d5d' : '#ffd23f') : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(x, y - 12); ctx.lineTo(x + 6, y + 8); ctx.lineTo(x + 2, y + 4);
    ctx.lineTo(x - 2, y + 4); ctx.lineTo(x - 6, y + 8); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e8f2fa'; ctx.font = '800 15px system-ui';
  ctx.fillText(`🚀×${w.missiles}  ✨FLARE×${w.flares}`, 452 + w.missilesMax * 34 + 8, 688);
  // gun heat
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(448, 694, 150, 7);
  ctx.fillStyle = w.gunHeat > 0.8 ? '#ff4040' : '#ff9f43';
  ctx.fillRect(448, 694, 150 * w.gunHeat, 7);
  // fuel + hull, left column under the throttle bar
  panel(ctx, 16, 432, 196, 66);
  const fuelFrac = clamp(f.fuel / f.nums.fuel, 0, 1);
  const hullFrac = clamp(f.hull / f.hullMax, 0, 1);
  ctx.fillStyle = '#8fd8ff'; ctx.font = '900 13px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('FUEL', 30, 454);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(78, 444, 118, 11);
  ctx.fillStyle = fuelFrac < 0.22 ? '#ff4040' : '#4db8ff';
  ctx.fillRect(78, 444, 118 * fuelFrac, 11);
  ctx.fillStyle = '#8fd8ff'; ctx.fillText('HULL', 30, 484);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(78, 474, 118, 11);
  ctx.fillStyle = hullFrac < 0.3 ? '#ff4040' : '#2ee66b';
  ctx.fillRect(78, 474, 118 * hullFrac, 11);
}

function drawLockDiamond(ctx, G, cam, t) {
  for (const e of G.enemies) {
    if (e.dead) continue;
    const p = project(cam, e.x, e.alt, e.z);
    if (!p) continue;
    const dist = Math.round(Math.hypot(e.x - G.f.x, e.z - G.f.z));
    const isTarget = G.weapons.lockTarget === e;
    const s = isTarget ? 30 : 17;
    ctx.strokeStyle = e.locked ? '#ff2e2e' : isTarget ? '#ffd23f' : 'rgba(255,120,120,0.8)';
    ctx.lineWidth = e.locked ? 3.6 : 2.2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x + s, p.y); ctx.lineTo(p.x, p.y + s); ctx.lineTo(p.x - s, p.y);
    ctx.closePath(); ctx.stroke();
    if (isTarget && !e.locked) { // lock progress arc
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, s + 9, -Math.PI / 2, -Math.PI / 2 + G.weapons.lockProgress * Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff'; ctx.font = '800 14px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(`${e.name} ${dist}m`, p.x, p.y - s - 10);
    if (e.locked) {
      ctx.fillStyle = '#ff4040'; ctx.font = '900 17px system-ui';
      ctx.fillText('🔒 LOCK — FIRE [F]', p.x, p.y + s + 24);
    }
    // enemy hp bar
    if (e.hp < e.hpMax) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(p.x - 30, p.y + s + 6, 60, 7);
      ctx.fillStyle = '#ff5d5d'; ctx.fillRect(p.x - 30, p.y + s + 6, 60 * clamp(e.hp / e.hpMax, 0, 1), 7);
    }
  }
}

function drawBossBar(ctx, boss, t) {
  const w = 620, x = (W - w) / 2, y = 84;
  ctx.fillStyle = 'rgba(30,4,18,0.8)';
  ctx.strokeStyle = '#ff2e88'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, 46, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffb3d1'; ctx.font = '900 18px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(`☠ ${boss.name} · PHASE ${boss.phase}/3`, W / 2, y + 21);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 14, y + 29, w - 28, 11);
  const frac = clamp(boss.hp / boss.hpMax, 0, 1);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#ff2e88'); g.addColorStop(1, '#ff9f43');
  ctx.fillStyle = g; ctx.fillRect(x + 14, y + 29, (w - 28) * frac, 11);
  for (const mark of [1 / 3, 2 / 3]) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + 14 + (w - 28) * mark - 1.5, y + 27, 3, 15);
  }
}

function drawVignettes(ctx, f) {
  if (f.blackout > 0.02) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * (0.52 - f.blackout * 0.4), W / 2, H / 2, H * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${(f.blackout * 0.96).toFixed(2)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (f.redout > 0.02) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
    g.addColorStop(0, 'rgba(180,0,0,0)');
    g.addColorStop(1, `rgba(190,10,10,${(f.redout * 0.75).toFixed(2)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (f.hull < f.hullMax * 0.3) {
    const a = 0.16 + Math.sin(performance.now() / 240) * 0.07;
    ctx.strokeStyle = `rgba(255,40,40,${a.toFixed(2)})`; ctx.lineWidth = 26;
    ctx.strokeRect(0, 0, W, H);
  }
}

function drawCockpit(ctx, G, t) {
  // canopy frame + glareshield
  ctx.fillStyle = 'rgba(16,26,38,0.92)';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, 560); ctx.quadraticCurveTo(W / 2, 640, W, 560);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(30,45,62,0.95)'; ctx.lineWidth = 34;
  ctx.beginPath(); ctx.moveTo(60, H); ctx.quadraticCurveTo(120, 300, 330, 60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W - 60, H); ctx.quadraticCurveTo(W - 120, 300, W - 330, 60); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(330, 60); ctx.quadraticCurveTo(W / 2, 6, W - 330, 60); ctx.stroke();
  // MFD screens on the glareshield
  for (const [x, label, val] of [
    [300, 'ENG', Math.round(G.f.throttle * 100) + '%'],
    [560, 'FUEL', Math.round(G.f.fuel) + ' kg'],
    [820, 'HULL', Math.round(G.f.hull / G.f.hullMax * 100) + '%'],
  ]) {
    ctx.fillStyle = '#06281c'; ctx.fillRect(x, 626, 160, 76);
    ctx.strokeStyle = '#2ee66b'; ctx.lineWidth = 1.6; ctx.strokeRect(x, 626, 160, 76);
    ctx.fillStyle = '#2ee66b'; ctx.font = '800 14px monospace'; ctx.textAlign = 'left';
    ctx.fillText(label, x + 12, 650);
    ctx.font = '900 30px monospace'; ctx.fillText(val, x + 12, 688);
  }
}
