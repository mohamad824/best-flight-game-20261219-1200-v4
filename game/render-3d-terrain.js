// Sky, ocean, island coast, mountains, city, clouds, precipitation, fog.
// Everything is projected polygons — no images, no network.
import { project, poly, W, H } from './render-3d-jet.js';
import { clamp } from './sim-flight-physics-lift-drag.js';

export function drawSky(ctx, cam, weather, t) {
  const horizonY = H / 2 + Math.tan(cam.pitch) * cam.focal * 0.9 + cam.shakeY;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, weather.skyTop);
  g.addColorStop(0.52, weather.skyMid);
  g.addColorStop(0.72, weather.skyLow);
  g.addColorStop(1, weather.sea);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // sun / moon, placed by heading so it sweeps as you turn
  const sunAng = 2.2 - cam.heading;
  const sx = W / 2 + Math.sin(sunAng) * 760;
  const sy = horizonY - 250 + Math.cos(sunAng) * 40;
  if (sx > -160 && sx < W + 160) {
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
    glow.addColorStop(0, weather.sun);
    glow.addColorStop(0.22, 'rgba(255,240,200,0.55)');
    glow.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, sy, 190, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = weather.sun;
    ctx.beginPath(); ctx.arc(sx, sy, weather.id === 'night' ? 30 : 44, 0, Math.PI * 2); ctx.fill();
    if (weather.id === 'night') { // stars + moon shadow
      ctx.fillStyle = weather.skyTop;
      ctx.beginPath(); ctx.arc(sx + 13, sy - 7, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 90; i++) {
        const x = ((i * 173 + 41) % W), y = ((i * 97 + 13) % 340);
        ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
      }
    }
  }
  return horizonY;
}

// Distant mountain ring + nearer island coast with city blocks.
export function drawTerrain(ctx, cam, weather, t) {
  // mountain silhouettes on the horizon (parallax by heading)
  for (const [dist, hBase, col, seed] of [[8200, 620, 'rgba(70,100,130,0.75)', 3], [5600, 430, 'rgba(52,84,104,0.9)', 7]]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 40; i++) {
      const ang = cam.heading - 1.25 + (i / 40) * 2.5;
      const peak = hBase * (0.45 + 0.55 * Math.abs(Math.sin(i * seed * 1.7) * Math.cos(i * 0.63 + seed)));
      const x = cam.x + Math.sin(ang) * dist, z = cam.z - Math.cos(ang) * dist;
      const p = project(cam, x, peak, z);
      const base = project(cam, x, 0, z);
      if (!p || !base) continue;
      if (!started) { ctx.moveTo(base.x, base.y); started = true; }
      ctx.lineTo(p.x, p.y);
      if (i === 40) ctx.lineTo(base.x, base.y);
    }
    ctx.closePath(); ctx.fill();
    // snow caps
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 2; i < 40; i += 5) {
      const ang = cam.heading - 1.25 + (i / 40) * 2.5;
      const peak = hBase * (0.45 + 0.55 * Math.abs(Math.sin(i * seed * 1.7) * Math.cos(i * 0.63 + seed)));
      const p = project(cam, cam.x + Math.sin(ang) * dist, peak, cam.z - Math.cos(ang) * dist);
      if (p && peak > hBase * 0.8) {
        ctx.beginPath();
        ctx.moveTo(p.x - 16, p.y + 22); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + 16, p.y + 22);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  drawOcean(ctx, cam, weather, t);
  drawIsland(ctx, cam, weather, t);
}

function drawOcean(ctx, cam, weather, t) {
  // sea plane as a projected grid of quads, brighter near the sun glitter path
  const step = 700, range = 4;
  const cx = Math.round(cam.x / step), cz = Math.round(cam.z / step);
  const quads = [];
  for (let i = -range; i < range; i++) for (let j = -range; j < range; j++) {
    const x0 = (cx + i) * step, z0 = (cz + j) * step;
    const pts = [
      project(cam, x0, 0, z0), project(cam, x0 + step, 0, z0),
      project(cam, x0 + step, 0, z0 + step), project(cam, x0, 0, z0 + step),
    ];
    if (pts.some(p => !p)) continue;
    const depth = pts.reduce((a, p) => a + p.depth, 0) / 4;
    quads.push({ pts, depth, checker: (i + j) % 2 === 0 });
  }
  quads.sort((a, b) => b.depth - a.depth);
  for (const q of quads) {
    const fogMix = clamp(1 - weather.visibility, 0, 0.75) * clamp(q.depth / 5200, 0, 1);
    poly(ctx, q.pts, q.checker ? weather.sea : weather.seaHi);
    if (fogMix > 0.03) poly(ctx, q.pts, weather.fog + fogMix.toFixed(2) + ')');
  }
  // whitecaps in wind
  if (weather.windSpeed > 8) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 46; i++) {
      const wx = cam.x + Math.sin(i * 12.9) * 2600 + Math.sin(t * 0.7 + i) * 60;
      const wz = cam.z + Math.cos(i * 7.7) * 2600;
      const p = project(cam, wx, 1, wz);
      if (p && p.depth < 3400) {
        const s = Math.max(3, p.scale * 16);
        ctx.beginPath(); ctx.moveTo(p.x - s, p.y); ctx.quadraticCurveTo(p.x, p.y - s * 0.24, p.x + s, p.y); ctx.stroke();
      }
    }
  }
}

function drawIsland(ctx, cam, weather, t) {
  // island landmass under the airbase (centred -1700, 900)
  const pts = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const r = 1650 + Math.sin(a * 3 + 1.2) * 330;
    pts.push(project(cam, -1700 + Math.cos(a) * r, 14, 900 + Math.sin(a) * r * 0.82));
  }
  if (pts.every(Boolean)) {
    poly(ctx, pts, '#4e7d4a');
    const inner = pts.map((p, i) => {
      const a = (i / 18) * Math.PI * 2;
      const r = 1250 + Math.sin(a * 3 + 1.2) * 260;
      return project(cam, -1700 + Math.cos(a) * r, 20, 900 + Math.sin(a) * r * 0.82);
    });
    if (inner.every(Boolean)) poly(ctx, inner, '#63975a');
    // beach ring hint
    ctx.strokeStyle = 'rgba(240,220,170,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
    ctx.closePath(); ctx.stroke();
  }
  // city blocks near the coast
  const cityC = project(cam, -2600, 0, 300);
  if (cityC && cityC.depth < 7000) {
    for (let i = 0; i < 26; i++) {
      const bx = -2600 + ((i * 211) % 900) - 450;
      const bz = 300 + ((i * 157) % 700) - 350;
      const bh = 40 + ((i * 53) % 130);
      const base = project(cam, bx, 16, bz), top = project(cam, bx, 16 + bh, bz);
      if (!base || !top) continue;
      const wdt = Math.max(2, base.scale * 26);
      ctx.fillStyle = i % 3 ? '#7d8fa3' : '#93a7ba';
      ctx.fillRect(top.x - wdt / 2, top.y, wdt, base.y - top.y);
      ctx.fillStyle = weather.dark > 0.2 ? 'rgba(255,225,150,0.95)' : 'rgba(220,240,255,0.8)';
      for (let wy = 0; wy < 4; wy++) for (let wx = 0; wx < 3; wx++) {
        if ((i + wy + wx) % 2) ctx.fillRect(top.x - wdt / 2 + 2 + wx * wdt / 3, top.y + 3 + wy * (base.y - top.y) / 4.4, Math.max(1.4, wdt / 7), Math.max(1.4, wdt / 7));
      }
    }
  }
  // second rocky islet
  const islet = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    islet.push(project(cam, 3200 + Math.cos(a) * 620, 60 + Math.sin(a * 2) * 40, 1800 + Math.sin(a) * 480));
  }
  if (islet.every(Boolean)) poly(ctx, islet, '#5d7263');
}

// Billboard clouds drifting with the wind; darker & lower in storms.
export function drawClouds(ctx, cam, weather, t) {
  const n = weather.id === 'dawn' ? 14 : 26;
  const clouds = [];
  for (let i = 0; i < n; i++) {
    const ang = i * 2.399 + t * 0.004 * (1 + weather.windSpeed / 8);
    const dist = 1800 + ((i * 733) % 4200);
    const alt = 780 + ((i * 389) % 900) - weather.turbulence * 260;
    const p = project(cam, cam.x + Math.sin(ang) * dist, alt, cam.z - Math.cos(ang) * dist);
    if (p) clouds.push({ p, i });
  }
  clouds.sort((a, b) => b.p.depth - a.p.depth);
  for (const { p, i } of clouds) {
    const s = Math.max(24, p.scale * (190 + (i % 5) * 60));
    ctx.fillStyle = weather.cloud;
    for (const [ox, oy, r] of [[0, 0, 1], [-0.62, 0.14, 0.72], [0.62, 0.12, 0.78], [0.1, -0.3, 0.66]]) {
      ctx.beginPath();
      ctx.ellipse(p.x + ox * s, p.y + oy * s * 0.4, s * r, s * r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Rain streaks / snowflakes in screen space, angled by wind + speed.
export function drawPrecip(ctx, weather, speed, t, rngState) {
  if (weather.precip === 'none') return;
  if (weather.precip === 'rain') {
    ctx.strokeStyle = 'rgba(200,228,245,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((i * 167 + t * (300 + speed * 2.2)) % (W + 120)) - 60;
      const y = ((i * 251 + t * 1150) % (H + 80)) - 40;
      ctx.moveTo(x, y); ctx.lineTo(x - 9 - weather.windSpeed * 0.5, y + 26);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 170; i++) {
      const x = ((i * 149 + Math.sin(t * 1.4 + i) * 34 + t * weather.windSpeed * 7) % (W + 40)) - 20;
      const y = ((i * 223 + t * 130) % (H + 30)) - 15;
      ctx.beginPath(); ctx.arc(x, y, 1.4 + (i % 4) * 0.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  // lightning flash in heavy storm
  if (weather.id === 'typhoon' && Math.sin(t * 0.9) > 0.996) {
    ctx.fillStyle = 'rgba(240,248,255,0.5)'; ctx.fillRect(0, 0, W, H);
  }
}

export function drawFogVeil(ctx, weather) {
  const a = clamp(1 - weather.visibility, 0, 0.72) * 0.55;
  if (a > 0.02) {
    ctx.fillStyle = weather.fog + a.toFixed(2) + ')';
    ctx.fillRect(0, 0, W, H);
  }
  if (weather.dark > 0) {
    ctx.fillStyle = `rgba(6,12,30,${(weather.dark * 0.35).toFixed(2)})`;
    ctx.fillRect(0, 0, W, H);
  }
}
