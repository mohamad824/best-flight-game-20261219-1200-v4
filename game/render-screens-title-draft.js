// Title screen (GOAL / WIN / LOSE / controls) and the between-sortie
// refit draft screen.
import { drawMiniJet, wrapText } from './render-hangar.js';
import { ROSTER } from './sim-aircraft-roster-60.js';

export function titleButtons() {
  return {
    start: { x: 440, y: 596, w: 400, h: 76 },
    hangar: { x: 880, y: 596, w: 300, h: 76 },
  };
}
export function draftCards() {
  return [0, 1, 2].map(i => ({ x: 90 + i * 390, y: 210, w: 350, h: 330 }));
}

export function drawTitle(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#1d4e7e'); sky.addColorStop(0.55, '#4a9ec9'); sky.addColorStop(0.78, '#ffd9a0'); sky.addColorStop(1, '#1b6a8a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);
  // sun + clouds
  const sun = ctx.createRadialGradient(1060, 130, 6, 1060, 130, 210);
  sun.addColorStop(0, '#fff6d8'); sun.addColorStop(0.25, 'rgba(255,240,200,0.6)'); sun.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(1060, 130, 210, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  for (const [x, y, s] of [[180, 110, 90], [430, 70, 64], [760, 150, 110], [1120, 260, 80], [90, 300, 70]]) {
    for (const [ox, oy, r] of [[0, 0, 1], [-0.6, 0.16, 0.7], [0.6, 0.14, 0.76]]) {
      ctx.beginPath(); ctx.ellipse(x + ox * s, y + oy * s, s * r, s * r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // sea + carrier silhouette
  ctx.fillStyle = '#155e80'; ctx.fillRect(0, 556, 1280, 164);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 22; i++) {
    const y = 580 + (i % 6) * 22, x = ((i * 211 + t * 26) % 1340) - 30;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 26, y - 6, x + 52, y); ctx.stroke();
  }
  ctx.fillStyle = '#2c3e50';
  ctx.beginPath();
  ctx.moveTo(120, 612); ctx.lineTo(560, 588); ctx.lineTo(640, 600); ctx.lineTo(600, 640); ctx.lineTo(190, 646);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(470, 540, 44, 54);
  ctx.fillStyle = '#ffd23f'; ctx.font = '900 17px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('CVN SKYFORGE', 330, 626);
  // hero jets banking across
  drawMiniJet(ctx, 250 + Math.sin(t * 0.6) * 14, 330, 120, 'twin', ROSTER[10].livery, -Math.PI / 2 + 0.5);
  drawMiniJet(ctx, 1030, 400 + Math.cos(t * 0.8) * 10, 84, 'delta', ROSTER[20].livery, -Math.PI / 2 - 0.42);
  drawMiniJet(ctx, 850, 250, 52, 'swept', ROSTER[4].livery, -Math.PI / 2 + 0.3);
  // contrails
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(180, 430); ctx.quadraticCurveTo(120, 510, 60, 580); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1090, 470); ctx.quadraticCurveTo(1150, 540, 1220, 600); ctx.stroke();

  // title block
  ctx.textAlign = 'center';
  ctx.font = '900 92px system-ui';
  ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(10,35,60,0.9)';
  ctx.strokeText('SKYFORGE', 640, 138);
  const tg = ctx.createLinearGradient(0, 60, 0, 150);
  tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.55, '#ffe9a8'); tg.addColorStop(1, '#ffb340');
  ctx.fillStyle = tg; ctx.fillText('SKYFORGE', 640, 138);
  ctx.font = '900 40px system-ui'; ctx.lineWidth = 7;
  ctx.strokeText('★ COMBAT ACADEMY ★', 640, 192);
  ctx.fillStyle = '#ffffff'; ctx.fillText('★ COMBAT ACADEMY ★', 640, 192);
  ctx.font = '800 20px system-ui'; ctx.fillStyle = '#eaf6ff';
  ctx.fillText('64 military aircraft · deep flight physics · training, carrier landings & storm combat', 640, 226);

  // GOAL / WIN / LOSE panels
  const panels = [
    ['🎯 GOAL', 'Clear 6 sorties: training gates, a carrier trap in the rain, dogfights — then defeat the ACE OF THE STORM.', '#2ee66b'],
    ['🏆 WIN', 'Splash every bandit and trap the 3-wire. Draft refits between sorties and earn grade S.', '#ffd23f'],
    ['💀 LOSE', 'Hull destroyed, a fatal crash, or flameout over the sea ends the campaign. Watch AoA, G and fuel!', '#ff6b6b'],
  ];
  panels.forEach(([head, body, col], i) => {
    const x = 70 + i * 400, y = 252, w = 370, h = 118;
    ctx.fillStyle = 'rgba(7,26,44,0.84)';
    ctx.strokeStyle = col; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.font = '900 24px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(head, x + w / 2, y + 36);
    ctx.fillStyle = '#e8f2fa'; ctx.font = '600 16.5px system-ui';
    wrapText(ctx, body, x + w / 2, y + 64, w - 36, 21);
  });
  // controls strip
  ctx.fillStyle = 'rgba(7,26,44,0.84)';
  ctx.beginPath(); ctx.roundRect(170, 392, 940, 168, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(140,200,255,0.6)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#8fd8ff'; ctx.font = '900 20px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('⌨ CONTROLS — keyboard + mouse', 640, 424);
  ctx.fillStyle = '#e8f2fa'; ctx.font = '700 17.5px system-ui';
  const lines = [
    'W/S or ↑/↓ pitch · A/D or ←/→ bank & turn · +/− throttle · SHIFT afterburner',
    'SPACE / click cannon · F fire locked missile · X flares · G gear · V flaps',
    'C cockpit/chase camera · P pause · M mute · mouse steers when held still',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 640, 456 + i * 30));
  ctx.fillStyle = '#ffd23f'; ctx.font = '800 16px system-ui';
  ctx.fillText('Modes: CAMPAIGN · TRAINING lessons · CARRIER LANDING · FREE FLIGHT in 6 weathers', 640, 546);

  const b = titleButtons();
  const pulse = 0.5 + Math.sin(t * 4) * 0.5;
  ctx.fillStyle = '#e4572e';
  ctx.strokeStyle = `rgba(255,225,170,${0.6 + pulse * 0.4})`; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.roundRect(b.start.x, b.start.y, b.start.w, b.start.h, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 34px system-ui';
  ctx.fillText('▶ ENTER THE ACADEMY', b.start.x + b.start.w / 2, b.start.y + 50);
  ctx.fillStyle = 'rgba(13,50,80,0.92)';
  ctx.strokeStyle = 'rgba(140,200,255,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(b.hangar.x, b.hangar.y, b.hangar.w, b.hangar.h, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#dcebf5'; ctx.font = '900 26px system-ui';
  ctx.fillText('✈ 64-JET HANGAR', b.hangar.x + b.hangar.w / 2, b.hangar.y + 49);
  ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.font = '700 15px system-ui';
  ctx.fillText('ENTER = start', 96, 644);
}

export function drawDraft(ctx, G, t) {
  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, '#102a44'); bg.addColorStop(1, '#0a1c30');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = 'rgba(255,210,63,0.13)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 160, 720); ctx.lineTo(640 + (i - 4) * 90, 480); ctx.stroke(); }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2ee66b'; ctx.font = '900 30px system-ui';
  ctx.fillText(`✔ ${G.lastSortieName || 'SORTIE'} COMPLETE`, 640, 62);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 52px system-ui';
  ctx.fillText('🔧 CHOOSE A REFIT', 640, 122);
  ctx.fillStyle = '#bfe9ff'; ctx.font = '800 20px system-ui';
  ctx.fillText(`Next: ${G.nextSortieName || ''} · Score ${G.score.total.toLocaleString('en-US')} · refits stack for the whole campaign`, 640, 158);
  // progress pips
  for (let i = 0; i < 6; i++) {
    const x = 640 + (i - 2.5) * 56;
    ctx.fillStyle = i < G.sortieIndex ? '#2ee66b' : i === G.sortieIndex ? '#ffd23f' : 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(x, 186, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d2438'; ctx.font = '900 14px system-ui';
    ctx.fillText(String(i + 1), x, 191);
  }
  const cards = draftCards();
  G.draftOffer.forEach((r, i) => {
    const c = cards[i];
    const hover = G.hoverCard === i;
    const lift = hover ? -10 : Math.sin(t * 2 + i * 1.4) * 3;
    ctx.fillStyle = hover ? 'rgba(38,80,120,0.97)' : 'rgba(16,48,76,0.95)';
    ctx.strokeStyle = hover ? '#ffd23f' : 'rgba(130,200,255,0.65)';
    ctx.lineWidth = hover ? 3.6 : 2;
    ctx.beginPath(); ctx.roundRect(c.x, c.y + lift, c.w, c.h, 18); ctx.fill(); ctx.stroke();
    ctx.font = '84px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(r.icon, c.x + c.w / 2, c.y + lift + 118);
    ctx.fillStyle = '#ffd23f'; ctx.font = '900 25px system-ui';
    wrapText(ctx, r.name, c.x + c.w / 2, c.y + lift + 168, c.w - 40, 30);
    ctx.fillStyle = '#e8f2fa'; ctx.font = '600 19px system-ui';
    wrapText(ctx, r.desc, c.x + c.w / 2, c.y + lift + 238, c.w - 48, 25);
    ctx.fillStyle = '#8fd8ff'; ctx.font = '900 17px system-ui';
    ctx.fillText(`Press ${i + 1} or click`, c.x + c.w / 2, c.y + lift + c.h - 24);
  });
  ctx.fillStyle = '#9fc6de'; ctx.font = '800 17px system-ui';
  const taken = G.mods.taken.length ? 'Installed: ' + G.mods.taken.join(' · ') : 'No refits installed yet — pick your first edge.';
  ctx.fillText(taken, 640, 606);
  drawMiniJet(ctx, 120, 648, 40, G.selectedGeo || 'swept', G.selectedLivery || ROSTER[4].livery);
  ctx.fillStyle = '#dcebf5'; ctx.font = '800 17px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`${G.selectedName || ''} — the ground crew works fast. One refit, then back into the storm.`, 176, 656);
}
