// Victory debrief (grade S/A/B/C + full stats) and defeat screen.
import { accuracy, finalGrade, fmt } from './sim-scoring-grades.js';
import { drawMiniJet } from './render-hangar.js';
import { ROSTER } from './sim-aircraft-roster-60.js';

export function victoryButtons() {
  return {
    retry: { x: 330, y: 612, w: 290, h: 66 },
    hangar: { x: 660, y: 612, w: 290, h: 66 },
  };
}

export function drawVictory(ctx, G, t) {
  const win = G.result.win;
  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  if (win) { bg.addColorStop(0, '#17456e'); bg.addColorStop(0.6, '#2b7d9e'); bg.addColorStop(1, '#ffd9a0'); }
  else { bg.addColorStop(0, '#2b1420'); bg.addColorStop(0.6, '#4a1f2a'); bg.addColorStop(1, '#1a0d14'); }
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1280, 720);
  if (win) {
    // confetti + sunburst
    for (let i = 0; i < 110; i++) {
      const x = (i * 137 + Math.sin(t * 1.3 + i) * 22) % 1280;
      const y = ((i * 89 + t * (46 + (i % 5) * 13)) % 760) - 20;
      ctx.fillStyle = ['#ffd23f', '#2ee66b', '#4db8ff', '#ff6b9d', '#ffffff'][i % 5];
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i);
      ctx.fillRect(-5, -2.4, 10, 4.8); ctx.restore();
    }
    const sun = ctx.createRadialGradient(640, 210, 10, 640, 210, 340);
    sun.addColorStop(0, 'rgba(255,246,216,0.85)'); sun.addColorStop(1, 'rgba(255,246,216,0)');
    ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(640, 210, 340, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,90,60,0.16)';
    ctx.beginPath(); ctx.ellipse(640, 700, 560, 130, 0, 0, Math.PI * 2); ctx.fill();
  }
  drawMiniJet(ctx, 170, 190, 84, G.selectedGeo || 'twin', G.selectedLivery || ROSTER[10].livery, -Math.PI / 2 + 0.4);
  drawMiniJet(ctx, 1110, 190, 84, 'delta', ROSTER[20].livery, -Math.PI / 2 - 0.4);

  ctx.textAlign = 'center';
  ctx.font = '900 76px system-ui';
  ctx.lineWidth = 11; ctx.strokeStyle = 'rgba(8,24,42,0.9)';
  const headline = win ? '🏆 VICTORY!' : '💀 AIRCRAFT LOST';
  ctx.strokeText(headline, 640, 108);
  ctx.fillStyle = win ? '#ffd23f' : '#ff6b6b';
  ctx.fillText(headline, 640, 108);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 24px system-ui';
  ctx.fillText(G.result.reason, 640, 148);

  const hullFrac = Math.max(0, G.f.hull / G.f.hullMax);
  const graded = finalGrade(G.score, hullFrac);
  if (win) {
    // giant grade medallion
    const cx = 330, cy = 330, r = 118;
    const mg = ctx.createRadialGradient(cx - 30, cy - 40, 12, cx, cy, r);
    mg.addColorStop(0, '#fff3c4'); mg.addColorStop(0.6, '#ffd23f'); mg.addColorStop(1, '#e08a1e');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = '#7a4a08'; ctx.font = '900 150px system-ui';
    ctx.fillText(graded.grade, cx, cy + 54);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 26px system-ui';
    ctx.fillText(graded.title, cx, cy + r + 42);
    ctx.fillStyle = '#eaf6ff'; ctx.font = '700 18px system-ui';
    ctx.fillText('GRADE ' + graded.grade + ' · ' + fmt(graded.points) + ' merit points', cx, cy + r + 70);
  } else {
    ctx.font = '120px system-ui';
    ctx.fillText('🪂', 330, 380);
    ctx.fillStyle = '#ffd9d9'; ctx.font = '900 26px system-ui';
    ctx.fillText('EJECTED — LIVE TO FLY AGAIN', 330, 452);
    ctx.fillStyle = '#e8c9c9'; ctx.font = '700 18px system-ui';
    ctx.fillText('The academy debriefs every loss. So will you.', 330, 482);
  }

  // stats table
  const s = G.score;
  const rows = [
    ['FINAL SCORE', fmt(s.total)],
    ['SORTIES CLEARED', `${s.sortiesCleared} / 6`],
    ['BANDITS SPLASHED', String(s.kills)],
    ['TRAINING GATES', String(s.gates)],
    ['CARRIER TRAPS', s.landings + (s.bestWire ? ` (best ${s.bestWire}-wire)` : '')],
    ['BEST CHAIN', '×' + Math.max(1, s.bestChain)],
    ['WEAPON ACCURACY', accuracy(s) + '%'],
    ['HULL REMAINING', Math.round(hullFrac * 100) + '%'],
    ['FLIGHT TIME', Math.floor(s.timeAlive / 60) + ':' + String(Math.floor(s.timeAlive % 60)).padStart(2, '0')],
    ['REFITS INSTALLED', String(G.mods.taken.length)],
  ];
  const tx = 540, ty = 196, tw = 560;
  ctx.fillStyle = 'rgba(7,26,44,0.86)';
  ctx.strokeStyle = win ? '#ffd23f' : '#ff8a8a'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(tx, ty, tw, rows.length * 38 + 26, 16); ctx.fill(); ctx.stroke();
  rows.forEach(([k, v], i) => {
    const y = ty + 40 + i * 38;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(tx + 12, y - 26, tw - 24, 34); }
    ctx.textAlign = 'left'; ctx.fillStyle = '#9fc6de'; ctx.font = '800 18px system-ui';
    ctx.fillText(k, tx + 30, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff'; ctx.font = '900 21px system-ui';
    ctx.fillText(v, tx + tw - 30, y);
  });

  const b = victoryButtons();
  ctx.fillStyle = '#e4572e';
  ctx.strokeStyle = 'rgba(255,225,170,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(b.retry.x, b.retry.y, b.retry.w, b.retry.h, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 27px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(win ? '↻ FLY AGAIN' : '↻ RETRY CAMPAIGN', b.retry.x + b.retry.w / 2, b.retry.y + 44);
  ctx.fillStyle = 'rgba(13,50,80,0.94)';
  ctx.strokeStyle = 'rgba(140,200,255,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(b.hangar.x, b.hangar.y, b.hangar.w, b.hangar.h, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#dcebf5';
  ctx.fillText('✈ HANGAR', b.hangar.x + b.hangar.w / 2, b.hangar.y + 44);
}
