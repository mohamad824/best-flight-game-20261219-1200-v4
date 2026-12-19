// Hangar: 64-aircraft roster grid with category filters, stat bars,
// training-rank unlocks, mode + weather selection.
import { ROSTER, CATEGORIES, RANKS } from './sim-aircraft-roster-60.js';
import { WEATHERS } from './sim-weather-conditions.js';
import { clamp } from './sim-flight-physics-lift-drag.js';

export const MODES = [
  { id: 'campaign', name: '★ CAMPAIGN', desc: '6 sorties to the Ace' },
  { id: 'training', name: '🎓 TRAINING', desc: 'Instructor lessons' },
  { id: 'landing', name: '⚓ LANDING', desc: 'Carrier qualification' },
  { id: 'free', name: '🌤 FREE FLIGHT', desc: 'Weather sandbox' },
];

export function hangarLayout() {
  return {
    gridX: 16, gridY: 122, cellW: 101, cellH: 57, cols: 8,
    filters: CATEGORIES.map((c, i) => ({ id: c, x: 16 + i * 102, y: 80, w: 96, h: 32 })),
    modes: MODES.map((m, i) => ({ id: m.id, x: 16 + i * 206, y: 592, w: 198, h: 48 })),
    weathers: WEATHERS.map((w, i) => ({ id: w.id, x: 16 + i * 138, y: 652, w: 132, h: 48 })),
    start: { x: 856, y: 592, w: 408, h: 108 },
  };
}
export function filteredRoster(filter) {
  return filter === 'all' ? ROSTER : ROSTER.filter(a => a.category === filter);
}

// Top-down jet silhouette used in hangar cells, title and draft cards.
export function drawMiniJet(ctx, x, y, s, geo, livery, angle = -Math.PI / 2) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle + Math.PI / 2);
  const [main, light, accent] = livery;
  ctx.fillStyle = main;
  ctx.beginPath();
  if (geo === 'delta') {
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.16, -s * 0.3); ctx.lineTo(s * 1.05, s * 0.72);
    ctx.lineTo(s * 0.3, s * 0.72); ctx.lineTo(s * 0.18, s * 0.92); ctx.lineTo(-s * 0.18, s * 0.92);
    ctx.lineTo(-s * 0.3, s * 0.72); ctx.lineTo(-s * 1.05, s * 0.72); ctx.lineTo(-s * 0.16, -s * 0.3);
  } else if (geo === 'transport') {
    ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.34, -s * 0.5, s * 0.3, s * 0.85);
    ctx.lineTo(-s * 0.3, s * 0.85); ctx.quadraticCurveTo(-s * 0.34, -s * 0.5, 0, -s);
    ctx.fill();
    ctx.fillRect(-s * 1.25, -s * 0.12, s * 2.5, s * 0.3);
    ctx.fillRect(-s * 0.62, s * 0.66, s * 1.24, s * 0.2);
    ctx.restore(); return;
  } else if (geo === 'heli') {
    ctx.ellipse(0, -s * 0.25, s * 0.34, s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-s * 0.09, s * 0.2, s * 0.18, s * 0.85);
    ctx.strokeStyle = light; ctx.lineWidth = Math.max(1.4, s * 0.07);
    ctx.beginPath(); ctx.moveTo(-s * 1.15, -s * 0.3); ctx.lineTo(s * 1.15, -s * 0.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -s * 1.4); ctx.lineTo(0, s * 0.8); ctx.stroke();
    ctx.restore(); return;
  } else if (geo === 'prop') {
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.22, s * 0.8); ctx.lineTo(-s * 0.22, s * 0.8);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(-s * 1.05, -s * 0.18, s * 2.1, s * 0.26);
    ctx.fillRect(-s * 0.5, s * 0.62, s, s * 0.18);
    ctx.strokeStyle = accent; ctx.lineWidth = Math.max(1.6, s * 0.09);
    ctx.beginPath(); ctx.moveTo(-s * 0.55, -s * 1.02); ctx.lineTo(s * 0.55, -s * 1.02); ctx.stroke();
    ctx.restore(); return;
  } else { // swept / twin
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.17, -s * 0.42); ctx.lineTo(s * 0.24, -s * 0.05);
    ctx.lineTo(s * 1.08, s * 0.38); ctx.lineTo(s * 1.08, s * 0.58); ctx.lineTo(s * 0.3, s * 0.52);
    ctx.lineTo(s * 0.46, s * 0.9); ctx.lineTo(s * 0.15, s * 0.82); ctx.lineTo(-s * 0.15, s * 0.82);
    ctx.lineTo(-s * 0.46, s * 0.9); ctx.lineTo(-s * 0.3, s * 0.52); ctx.lineTo(-s * 1.08, s * 0.58);
    ctx.lineTo(-s * 1.08, s * 0.38); ctx.lineTo(-s * 0.24, -s * 0.05); ctx.lineTo(-s * 0.17, -s * 0.42);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.42, s * 0.13, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(-s * 0.3, s * 0.55, s * 0.6, s * 0.13);
  ctx.restore();
}

function statBar(ctx, x, y, w, label, val, color) {
  ctx.fillStyle = '#9fc6de'; ctx.font = '800 13px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x + 74, y - 8, w - 118, 13);
  ctx.fillStyle = color; ctx.fillRect(x + 74, y - 8, (w - 118) * clamp(val / 100, 0, 1), 13);
  ctx.fillStyle = '#fff'; ctx.font = '900 14px system-ui'; ctx.textAlign = 'right';
  ctx.fillText(String(val), x + w, y + 4);
}

export function drawHangar(ctx, G, t) {
  const L = hangarLayout();
  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, '#0d2b45'); bg.addColorStop(0.6, '#14405f'); bg.addColorStop(1, '#0a2036');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1280, 720);
  // hangar floor stripes
  ctx.strokeStyle = 'rgba(255,210,63,0.14)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 160, 720); ctx.lineTo(640 + (i - 4) * 90, 470); ctx.stroke(); }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 36px system-ui';
  ctx.fillText('✈ SKYFORGE HANGAR — 64 AIRCRAFT', 16, 46);
  ctx.fillStyle = '#bfe9ff'; ctx.font = '800 17px system-ui';
  ctx.fillText(`Rank: ${RANKS[G.rank - 1]} (Lv.${G.rank}) · unlocked ${ROSTER.filter(a => a.unlockRank <= G.rank).length}/64 · clear sorties to unlock more`, 16, 70);
  ctx.textAlign = 'right'; ctx.fillStyle = '#8fd8ff'; ctx.font = '700 14px system-ui';
  ctx.fillText('Click a jet · filters · mode · weather · START', 1264, 46);

  // category filters
  for (const f of L.filters) {
    const active = G.filter === f.id;
    ctx.fillStyle = active ? '#ffd23f' : 'rgba(20,55,85,0.9)';
    ctx.strokeStyle = 'rgba(140,200,255,0.6)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(f.x, f.y, f.w, f.h, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = active ? '#17324d' : '#dcebf5';
    ctx.font = '900 14px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(f.id.toUpperCase(), f.x + f.w / 2, f.y + 21);
  }

  // roster grid
  const list = filteredRoster(G.filter);
  list.forEach((ac, i) => {
    const col = i % L.cols, row = Math.floor(i / L.cols);
    const x = L.gridX + col * L.cellW, y = L.gridY + row * L.cellH;
    const locked = ac.unlockRank > G.rank;
    const selected = G.selectedId === ac.id;
    ctx.fillStyle = selected ? 'rgba(255,210,63,0.28)' : 'rgba(13,38,60,0.88)';
    ctx.strokeStyle = selected ? '#ffd23f' : 'rgba(110,170,220,0.45)';
    ctx.lineWidth = selected ? 3 : 1.2;
    ctx.beginPath(); ctx.roundRect(x + 2, y + 2, L.cellW - 4, L.cellH - 4, 9); ctx.fill(); ctx.stroke();
    drawMiniJet(ctx, x + 27, y + 28, 17, ac.geo, locked ? ['#44586c', '#66788c', '#8899aa'] : ac.livery);
    ctx.textAlign = 'left';
    ctx.fillStyle = locked ? '#7d93a8' : '#ffffff'; ctx.font = '900 13.5px system-ui';
    ctx.fillText(ac.code, x + 48, y + 24);
    ctx.fillStyle = locked ? '#63798e' : '#a8cfe8'; ctx.font = '700 11px system-ui';
    ctx.fillText(ac.name.slice(0, 9), x + 48, y + 40);
    if (locked) {
      ctx.fillStyle = '#ffb340'; ctx.font = '900 12px system-ui';
      ctx.fillText('🔒 Lv.' + ac.unlockRank, x + 48, y + 53);
    } else {
      ctx.fillStyle = '#2ee66b'; ctx.font = '800 9.5px system-ui';
      ctx.fillText({interceptor:'INTERCEPT',helicopter:'HELI',transport:'TRANSPORT'}[ac.category] || ac.category.toUpperCase(), x + 48, y + 53);
    }
  });

  // selected aircraft detail panel
  const ac = ROSTER[G.selectedId];
  const px = 856, py = 80, pw = 408, ph = 496;
  ctx.fillStyle = 'rgba(8,28,48,0.92)';
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 16); ctx.fill(); ctx.stroke();
  // big jet on a spotlight disc
  const disc = ctx.createRadialGradient(px + pw / 2, py + 128, 10, px + pw / 2, py + 128, 150);
  disc.addColorStop(0, 'rgba(140,210,255,0.5)'); disc.addColorStop(1, 'rgba(140,210,255,0)');
  ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(px + pw / 2, py + 128, 150, 0, Math.PI * 2); ctx.fill();
  drawMiniJet(ctx, px + pw / 2, py + 128, 92, ac.geo, ac.livery, -Math.PI / 2 + Math.sin(t * 0.8) * 0.05);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 34px system-ui';
  ctx.fillText(`${ac.code} ${ac.name.toUpperCase()}`, px + pw / 2, py + 262);
  ctx.fillStyle = '#ffd23f'; ctx.font = '800 16px system-ui';
  ctx.fillText(`${ac.category.toUpperCase()} · ${ac.era.toUpperCase()} ERA`, px + pw / 2, py + 288);
  const stats = [
    ['SPEED', ac.speed, '#4db8ff'], ['TURN', ac.turn, '#2ee66b'], ['CLIMB', ac.climb, '#ffd23f'],
    ['ARMOR', ac.armor, '#ff9f43'], ['PAYLOAD', ac.payload, '#ff6b9d'],
  ];
  stats.forEach(([lab, val, col], i) => statBar(ctx, px + 26, py + 322 + i * 30, pw - 52, lab, val, col));
  ctx.textAlign = 'center'; ctx.fillStyle = '#c4dcee'; ctx.font = '600 15px system-ui';
  wrapText(ctx, ac.blurb, px + pw / 2, py + 466, pw - 56, 18);

  // mode buttons
  for (const m of L.modes) {
    const active = G.mode === m.id;
    const def = MODES.find(d => d.id === m.id);
    ctx.fillStyle = active ? '#2e9e5b' : 'rgba(16,48,76,0.92)';
    ctx.strokeStyle = active ? '#7dffb0' : 'rgba(120,190,240,0.55)'; ctx.lineWidth = active ? 2.6 : 1.4;
    ctx.beginPath(); ctx.roundRect(m.x, m.y, m.w, m.h, 11); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff'; ctx.font = '900 17px system-ui';
    ctx.fillText(def.name, m.x + m.w / 2, m.y + 22);
    ctx.fillStyle = active ? '#d8ffe4' : '#9fc6de'; ctx.font = '700 12.5px system-ui';
    ctx.fillText(def.desc, m.x + m.w / 2, m.y + 40);
  }
  // weather chips
  for (const wchip of L.weathers) {
    const w = WEATHERS.find(v => v.id === wchip.id);
    const active = G.weatherId === w.id;
    ctx.fillStyle = active ? '#3a86ff' : 'rgba(16,48,76,0.92)';
    ctx.strokeStyle = active ? '#bfe0ff' : 'rgba(120,190,240,0.5)'; ctx.lineWidth = active ? 2.6 : 1.3;
    ctx.beginPath(); ctx.roundRect(wchip.x, wchip.y, wchip.w, wchip.h, 11); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.font = '900 15px system-ui';
    ctx.fillText(`${w.icon} ${w.name.split(' ')[0]}`, wchip.x + wchip.w / 2, wchip.y + 21);
    ctx.font = '700 11px system-ui'; ctx.fillStyle = active ? '#e3f0ff' : '#9fc6de';
    ctx.fillText(w.name.split(' ').slice(1).join(' ') || 'SKIES', wchip.x + wchip.w / 2, wchip.y + 38);
  }
  // START button
  const s = L.start;
  const pulse = 0.5 + Math.sin(t * 4) * 0.5;
  ctx.fillStyle = '#e4572e';
  ctx.strokeStyle = `rgba(255,220,160,${0.55 + pulse * 0.45})`; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.roundRect(s.x, s.y, s.w, s.h, 16); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = '900 40px system-ui';
  ctx.fillText('▶ START SORTIE', s.x + s.w / 2, s.y + 52);
  ctx.font = '800 14.5px system-ui'; ctx.fillStyle = '#ffe3d3';
  ctx.fillText(`${ac.code} ${ac.name} · ${MODES.find(m => m.id === G.mode).name} · ${WEATHERS.find(w => w.id === G.weatherId).name}`, s.x + s.w / 2, s.y + 84);
}

export function wrapText(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), cx, yy); line = ''; yy += lh;
    }
    line += word + ' ';
  }
  if (line.trim()) ctx.fillText(line.trim(), cx, yy);
  return yy;
}
