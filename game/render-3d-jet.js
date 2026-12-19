// Own 3D renderer on canvas 2D: perspective projection of polygon models.
// Camera sits behind/above the player jet (chase) or in the cockpit.
// World axes: x east, z south, alt up. Heading 0 = north (-z).
import { clamp } from './sim-flight-physics-lift-drag.js';

export const W = 1280, H = 720;

export function makeCamera(f, cockpit, t) {
  const back = cockpit ? 0 : 33, up = cockpit ? 3 : 11.5;
  const shake = f.buffet * 2.4 + f.turbulence * 1.6;
  return {
    x: f.x - Math.sin(f.heading) * back,
    z: f.z + Math.cos(f.heading) * back,
    alt: f.alt + up,
    heading: f.heading,
    pitch: f.pitch * (cockpit ? 1 : 0.55),
    roll: f.roll * (cockpit ? 1 : 0.5),
    focal: 620,
    shakeX: Math.sin(t * 47) * shake, shakeY: Math.cos(t * 53) * shake,
  };
}

// Project a world point. Returns {x,y,depth,scale} or null behind camera.
export function project(cam, x, alt, z) {
  const dx = x - cam.x, dz = z - cam.z, dy = alt - cam.alt;
  const s = Math.sin(-cam.heading), c = Math.cos(-cam.heading);
  // forward = along heading, right = starboard
  const fwd = dx * Math.sin(cam.heading) + dz * -Math.cos(cam.heading);
  const right = dx * Math.cos(cam.heading) + dz * Math.sin(cam.heading);
  if (fwd < 6) return null;
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const up2 = dy * cp - fwd * sp;
  const fwd2 = dy * sp + fwd * cp;
  if (fwd2 < 6) return null;
  let sx = (right / fwd2) * cam.focal;
  let sy = -(up2 / fwd2) * cam.focal;
  // horizon roll
  const cr = Math.cos(cam.roll), sr = Math.sin(cam.roll);
  const rx = sx * cr - sy * sr, ry = sx * sr + sy * cr;
  return { x: W / 2 + rx + cam.shakeX, y: H / 2 + ry + cam.shakeY, depth: fwd2, scale: cam.focal / fwd2 };
}

export function poly(ctx, pts, fill, stroke) {
  if (pts.length < 3 || pts.some(p => !p)) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.4; ctx.stroke(); }
}

export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) * f, 0, 255) | 0;
  const g = clamp(((n >> 8) & 255) * f, 0, 255) | 0;
  const b = clamp((n & 255) * f, 0, 255) | 0;
  return `rgb(${r},${g},${b})`;
}

// Jet model vertices per geometry class, local axes: [right, up, forward] metres.
function jetModel(geo) {
  const wing = geo === 'delta' ? [[0, 0, 7], [8.5, -0.4, -6.5], [2.2, -0.2, -6.5]]
    : geo === 'transport' ? [[0, 0.6, 3], [15, 0.2, -1], [3, 0.4, -3.4]]
    : geo === 'prop' ? [[0, 0.2, 1.5], [7.5, 0, 0.6], [1.6, 0.1, -0.8]]
    : geo === 'heli' ? [[0, 1.6, 1], [9, 1.7, 0.6], [1.4, 1.6, -0.4]]
    : [[0, 0, 4.5], [8, -0.5, -3.6], [2.0, -0.2, -5.2]]; // swept / twin
  const len = geo === 'transport' ? 17 : geo === 'prop' || geo === 'heli' ? 8 : 11;
  return {
    nose: [0, 0.2, len], tail: [0, 0.5, -len * 0.85],
    canopy: [0, 1.15, len * 0.38], spine: [0, 0.95, -len * 0.3],
    wingR: wing, wingL: wing.map(([x, y, z]) => [-x, y, z]),
    finR: [[1.1, 0.4, -len * 0.55], [1.5, 3.4, -len * 0.82], [1.1, 0.4, -len * 0.85]],
    finL: [[-1.1, 0.4, -len * 0.55], [-1.5, 3.4, -len * 0.82], [-1.1, 0.4, -len * 0.85]],
    bodyR: [1.5, -0.5, len * 0.2], bodyL: [-1.5, -0.5, len * 0.2],
    len,
  };
}

// Transform local jet vertices into world space given heading/pitch/roll.
function toWorld(e, v) {
  const [lx, ly, lz] = v;
  const ch = Math.cos(e.heading), sh = Math.sin(e.heading);
  const cp = Math.cos(e.pitch || 0), sp = Math.sin(e.pitch || 0);
  const cr = Math.cos(e.roll || 0), sr = Math.sin(e.roll || 0);
  // roll around forward axis, then pitch, then heading
  const x1 = lx * cr - ly * sr, y1 = lx * sr + ly * cr, z1 = lz;
  const y2 = y1 * cp + z1 * sp, z2 = -y1 * sp + z1 * cp;
  return {
    x: e.x + x1 * ch + z2 * sh,
    alt: e.alt + y2,
    z: e.z + x1 * sh - z2 * ch,
  };
}

export function drawJet3D(ctx, cam, e, livery, opts = {}) {
  const m = jetModel(e.geo || 'swept');
  const P = v => { const w = toWorld(e, v); return project(cam, w.x, w.alt, w.z); };
  const [main, light, accent] = livery;
  const faces = [
    [m.wingL, shade(main, 0.82)], [m.wingR, shade(main, 1.02)],
    [[m.nose, m.bodyR, m.tail], shade(main, 0.95)],
    [[m.nose, m.tail, m.bodyL], shade(main, 0.72)],
    [[m.nose, m.canopy, m.spine], '#bfe9ff'],
    [m.finL, shade(accent, 0.9)], [m.finR, accent],
    [[m.bodyL, m.tail, m.bodyR], shade(light, 0.8)],
  ];
  // painter: far faces first by average depth
  const drawn = faces.map(([verts, fill]) => {
    const pts = verts.map(P);
    const depth = pts.every(Boolean) ? pts.reduce((a, p) => a + p.depth, 0) / pts.length : -1;
    return { pts, fill, depth };
  }).filter(d => d.depth > 0).sort((a, b) => b.depth - a.depth);
  for (const d of drawn) poly(ctx, d.pts, d.fill, 'rgba(10,20,35,0.55)');
  if (opts.burner) {
    const tail = P([0, 0.3, -m.len * 0.9]);
    const tip = P([0, 0.3, -m.len * (1.7 + Math.random() * 0.5)]);
    if (tail && tip) {
      const g = ctx.createRadialGradient(tail.x, tail.y, 1, tail.x, tail.y, Math.max(8, tail.scale * 7));
      g.addColorStop(0, 'rgba(255,255,220,0.95)');
      g.addColorStop(0.35, 'rgba(255,160,40,0.85)');
      g.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(tail.x - tail.scale * 1.6, tail.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.lineTo(tail.x + tail.scale * 1.6, tail.y);
      ctx.closePath(); ctx.fill();
    }
  }
  if ((e.geo === 'prop' || e.geo === 'heli') && opts.propSpin !== false) {
    const hub = P(e.geo === 'heli' ? [0, 1.9, 0.6] : [0, 0.2, m.len + 0.4]);
    if (hub) {
      ctx.strokeStyle = 'rgba(230,240,250,0.5)'; ctx.lineWidth = 2;
      const r = hub.scale * (e.geo === 'heli' ? 9 : 3.4);
      ctx.beginPath(); ctx.ellipse(hub.x, hub.y, r, r * (e.geo === 'heli' ? 0.16 : 1), 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  return P(m.nose);
}

// Player jet in chase view: big, centred low, banking with the horizon.
export function drawPlayerJet(ctx, cam, f, t) {
  const e = { x: f.x, z: f.z, alt: f.alt, heading: f.heading, pitch: f.pitch, roll: f.roll, geo: f.ac.geo };
  drawJet3D(ctx, cam, e, f.ac.livery, { burner: f.afterburner });
  // wingtip vapour trails in hard turns / humid storm air
  if (Math.abs(f.gForce) > 3.2 || f.buffet > 0.4) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      const tip = project(cam, f.x + Math.cos(f.heading) * side * 8, f.alt, f.z + Math.sin(f.heading) * side * 8);
      if (tip) {
        ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
        ctx.quadraticCurveTo(tip.x - side * 30, tip.y + 46, tip.x - side * 66, tip.y + 130);
        ctx.stroke();
      }
    }
  }
}

export function drawContrail(ctx, cam, trail, color = 'rgba(255,255,255,0.5)') {
  if (!trail || trail.length < 2) return;
  ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.beginPath();
  let started = false;
  for (const [x, alt, z] of trail) {
    const p = project(cam, x, alt, z);
    if (!p) { started = false; continue; }
    if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
}

export function drawMissilesAndTracers(ctx, cam, w, t) {
  for (const m of w.flying) {
    drawContrail(ctx, cam, m.trail, m.friendly ? 'rgba(255,220,150,0.8)' : 'rgba(255,120,120,0.85)');
    const p = project(cam, m.x, m.alt, m.z);
    if (p) {
      const r = Math.max(2.5, p.scale * 1.1);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3.2);
      g.addColorStop(0, '#fffbe8'); g.addColorStop(0.4, '#ffb340'); g.addColorStop(1, 'rgba(255,90,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.lineCap = 'round';
  for (const tr of w.tracers) {
    const p = project(cam, tr.x, tr.alt, tr.z);
    const q = project(cam, tr.x - Math.sin(tr.heading) * 60, tr.alt - Math.sin(tr.pitch) * 60, tr.z + Math.cos(tr.heading) * 60);
    if (p && q) {
      ctx.strokeStyle = tr.friendly ? '#ffe66d' : '#ff5d5d';
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
  }
  for (const fl of w.flareFx) {
    const p = project(cam, fl.x, fl.alt, fl.z);
    if (p) {
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, p.scale * 0.9), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,160,40,0.45)';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(5, p.scale * 2.6), 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawExplosion(ctx, cam, ex, t) {
  const p = project(cam, ex.x, ex.alt, ex.z);
  if (!p) return;
  const age = ex.age, r = Math.max(6, p.scale * (6 + age * 26));
  const alpha = clamp(1 - age / 1.6, 0, 1);
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
  g.addColorStop(0, `rgba(255,250,220,${alpha})`);
  g.addColorStop(0.35, `rgba(255,160,40,${alpha * 0.9})`);
  g.addColorStop(0.7, `rgba(220,70,20,${alpha * 0.55})`);
  g.addColorStop(1, 'rgba(60,50,50,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  // debris sparks
  ctx.fillStyle = `rgba(255,210,90,${alpha})`;
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4 + ex.seed, d = r * (0.4 + ((i * 37) % 10) / 12) * (0.4 + age);
    ctx.fillRect(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d + age * age * 30, 3, 3);
  }
  // smoke column
  ctx.fillStyle = `rgba(70,75,85,${alpha * 0.4})`;
  ctx.beginPath(); ctx.arc(p.x, p.y - r * 0.55, r * 0.55, 0, Math.PI * 2); ctx.fill();
}

export function drawGate(ctx, cam, gate, active, t) {
  const [gx, galt, gz] = gate;
  const p = project(cam, gx, galt, gz);
  if (!p) return;
  const r = Math.max(10, p.scale * 85);
  ctx.strokeStyle = active ? '#2ee66b' : 'rgba(120,200,255,0.55)';
  ctx.lineWidth = active ? 6 : 3;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = active ? 'rgba(46,230,107,0.35)' : 'rgba(120,200,255,0.2)';
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
  if (active) {
    ctx.fillStyle = '#2ee66b'; ctx.font = 'bold 20px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('▼ GATE', p.x, p.y - r - 12 + Math.sin(t * 4) * 4);
  }
}
