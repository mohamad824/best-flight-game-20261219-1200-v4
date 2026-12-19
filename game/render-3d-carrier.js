// The aircraft carrier: hull, angled flight deck, island tower, arrestor
// wires, deck lights, wake, and a parked jet. Also the airbase runway.
import { project, poly, shade } from './render-3d-jet.js';
import { CARRIER, RUNWAY } from './sim-carrier-landing.js';

// Local deck point -> world. along: stern(-) to bow(+), across: port(-) to starboard(+)
function deckPoint(along, across, alt) {
  const ch = Math.cos(CARRIER.heading), sh = Math.sin(CARRIER.heading);
  return {
    x: CARRIER.x + across * ch + along * sh,
    z: CARRIER.z + across * sh - along * ch,
    alt,
  };
}
const P = (cam, along, across, alt) => {
  const w = deckPoint(along, across, alt);
  return project(cam, w.x, w.alt, w.z);
};

export function drawCarrier(ctx, cam, t, night) {
  const L = CARRIER.deckLen / 2, Wd = CARRIER.deckWid / 2, deck = CARRIER.deckAlt;
  const centre = project(cam, CARRIER.x, deck, CARRIER.z);
  if (!centre || centre.depth > 9000) return;
  // wake
  poly(ctx, [P(cam, -L - 30, -16, 1), P(cam, -L - 30, 16, 1), P(cam, -L - 620, 60, 1), P(cam, -L - 620, -60, 1)],
    'rgba(230,245,250,0.5)');
  // hull sides
  poly(ctx, [P(cam, -L - 24, -Wd * 0.72, deck), P(cam, L + 30, 0, deck), P(cam, L + 6, 0, 0), P(cam, -L - 24, -Wd * 0.55, 0)], '#33414f');
  poly(ctx, [P(cam, L + 30, 0, deck), P(cam, -L - 24, Wd * 0.72, deck), P(cam, -L - 24, Wd * 0.55, 0), P(cam, L + 6, 0, 0)], '#3f5064');
  // flight deck
  poly(ctx, [P(cam, -L, -Wd, deck), P(cam, L, -Wd * 0.55, deck), P(cam, L + 34, 0, deck), P(cam, L, Wd * 0.55, deck), P(cam, -L, Wd, deck)],
    '#4b5a6a', '#dfe9f2');
  // angled landing strip + centreline
  poly(ctx, [P(cam, -L + 8, -Wd * 0.72, deck + 0.4), P(cam, L * 0.35, -Wd * 0.1, deck + 0.4),
             P(cam, L * 0.35, Wd * 0.28, deck + 0.4), P(cam, -L + 8, -Wd * 0.2, deck + 0.4)], '#5b6d80');
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = Math.max(1.5, centre.scale * 1.1);
  ctx.setLineDash([14, 10]); ctx.beginPath();
  const a = P(cam, -L + 6, -Wd * 0.46, deck + 0.6), b = P(cam, L * 0.35, Wd * 0.09, deck + 0.6);
  if (a && b) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.setLineDash([]);
  // arrestor wires 1-4
  for (let i = 0; i < 4; i++) {
    const along = -L + 42 + i * 26;
    const p1 = P(cam, along, -Wd * 0.62, deck + 0.7), p2 = P(cam, along, Wd * 0.05, deck + 0.7);
    if (p1 && p2) {
      ctx.strokeStyle = i === 2 ? '#2ee66b' : '#e8f2f8';
      ctx.lineWidth = Math.max(1.5, centre.scale * 0.9);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
  }
  // island tower + mast + radar
  const ix = L * 0.32, iz = Wd * 0.78;
  poly(ctx, [P(cam, ix - 26, iz - 9, deck), P(cam, ix + 26, iz - 9, deck), P(cam, ix + 26, iz - 9, deck + 34), P(cam, ix - 26, iz - 9, deck + 34)], '#54687c');
  poly(ctx, [P(cam, ix - 26, iz + 9, deck), P(cam, ix - 26, iz - 9, deck), P(cam, ix - 26, iz - 9, deck + 34), P(cam, ix - 26, iz + 9, deck + 34)], '#42536a');
  poly(ctx, [P(cam, ix - 26, iz - 9, deck + 34), P(cam, ix + 26, iz - 9, deck + 34), P(cam, ix + 26, iz + 9, deck + 34), P(cam, ix - 26, iz + 9, deck + 34)], '#64798e');
  const mastTop = P(cam, ix, iz, deck + 62), mastBase = P(cam, ix, iz, deck + 34);
  if (mastTop && mastBase) {
    ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(mastBase.x, mastBase.y); ctx.lineTo(mastTop.x, mastTop.y); ctx.stroke();
    // rotating radar bar
    const rr = Math.max(4, centre.scale * 9);
    ctx.beginPath();
    ctx.moveTo(mastTop.x - Math.cos(t * 1.8) * rr, mastTop.y);
    ctx.lineTo(mastTop.x + Math.cos(t * 1.8) * rr, mastTop.y);
    ctx.stroke();
    ctx.fillStyle = Math.sin(t * 5) > 0 ? '#ff4040' : '#7a1f1f';
    ctx.beginPath(); ctx.arc(mastTop.x, mastTop.y - 4, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // deck edge lights (glow at night / storm)
  for (let i = 0; i <= 10; i++) {
    const along = -L + (i / 10) * CARRIER.deckLen;
    for (const side of [-1, 1]) {
      const p = P(cam, along, side * Wd * 0.96, deck + 1);
      if (p) {
        ctx.fillStyle = night ? '#ffe9a8' : '#fff6d8';
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, centre.scale * 0.8), 0, Math.PI * 2); ctx.fill();
        if (night) {
          ctx.fillStyle = 'rgba(255,220,140,0.3)';
          ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(4, centre.scale * 2.4), 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }
  // parked jet silhouette on deck
  const pj = P(cam, L * 0.55, Wd * 0.45, deck + 3);
  if (pj && centre.depth < 2600) {
    const s = Math.max(3, centre.scale * 6);
    ctx.fillStyle = '#2c3a48';
    ctx.beginPath();
    ctx.moveTo(pj.x, pj.y - s * 0.4); ctx.lineTo(pj.x + s, pj.y + s * 0.35);
    ctx.lineTo(pj.x + s * 0.25, pj.y + s * 0.2); ctx.lineTo(pj.x - s * 0.25, pj.y + s * 0.2);
    ctx.lineTo(pj.x - s, pj.y + s * 0.35); ctx.closePath(); ctx.fill();
  }
  // name board
  if (centre.depth < 3200) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `bold ${Math.max(11, centre.scale * 7)}px system-ui`;
    ctx.textAlign = 'center';
    ctx.fillText('CVN SKYFORGE', centre.x, centre.y + Math.max(14, centre.scale * 8));
  }
}

export function drawRunway(ctx, cam, t, night) {
  const c = project(cam, RUNWAY.x, RUNWAY.alt, RUNWAY.z);
  if (!c || c.depth > 9000) return;
  const ch = Math.cos(RUNWAY.heading), sh = Math.sin(RUNWAY.heading);
  const pt = (along, across, alt = RUNWAY.alt) => project(cam,
    RUNWAY.x + across * ch + along * sh, alt, RUNWAY.z + across * sh - along * ch);
  const L = RUNWAY.len / 2, Wd = RUNWAY.wid / 2;
  poly(ctx, [pt(-L, -Wd), pt(L, -Wd), pt(L, Wd), pt(-L, Wd)], '#3d4754', '#e8f2f8');
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.4, c.scale);
  ctx.setLineDash([18, 14]); ctx.beginPath();
  const a = pt(-L, 0, RUNWAY.alt + 0.5), b = pt(L, 0, RUNWAY.alt + 0.5);
  if (a && b) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  ctx.setLineDash([]);
  // threshold stripes + approach lights
  for (let i = -3; i <= 3; i++) {
    poly(ctx, [pt(-L + 12, i * 7 - 2), pt(-L + 52, i * 7 - 2), pt(-L + 52, i * 7 + 2), pt(-L + 12, i * 7 + 2)], '#f2f6fa');
  }
  for (let i = 1; i <= 6; i++) {
    const p = pt(-L - i * 70, 0, RUNWAY.alt + 1);
    if (p) {
      ctx.fillStyle = Math.sin(t * 6 - i) > 0 ? '#7CFC9A' : '#2e7d4f';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.8, c.scale * 0.9), 0, Math.PI * 2); ctx.fill();
    }
  }
  // control tower + hangars
  const tower = pt(120, Wd + 90, RUNWAY.alt + 55), towerBase = pt(120, Wd + 90);
  if (tower && towerBase) {
    ctx.strokeStyle = '#cfdce8'; ctx.lineWidth = Math.max(3, c.scale * 3);
    ctx.beginPath(); ctx.moveTo(towerBase.x, towerBase.y); ctx.lineTo(tower.x, tower.y); ctx.stroke();
    ctx.fillStyle = night ? '#ffe9a8' : '#bfe9ff';
    const s = Math.max(5, c.scale * 9);
    ctx.fillRect(tower.x - s / 2, tower.y - s / 3, s, s * 0.66);
  }
  for (let i = 0; i < 4; i++) {
    const hx = -260 + i * 150;
    poly(ctx, [pt(hx, Wd + 60), pt(hx + 90, Wd + 60), pt(hx + 90, Wd + 60, RUNWAY.alt + 26), pt(hx, Wd + 60, RUNWAY.alt + 26)],
      shade('#5d7186', 0.9 + i * 0.05));
  }
}
