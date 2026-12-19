// Physics readout panel: lift/drag/thrust/weight bars, AoA, G-meter,
// energy-height graph, turn rate, flap/gear state, fuel burn rate.
import { clamp } from './sim-flight-physics-lift-drag.js';

function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, y, w, 9);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), 9);
  ctx.fillStyle = '#dcebf5'; ctx.font = '700 11px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 3);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w, y - 3);
}

export function drawPhysicsPanel(ctx, f, x, y) {
  const w = 252, h = 196;
  ctx.fillStyle = 'rgba(7,22,38,0.78)';
  ctx.strokeStyle = 'rgba(120,200,255,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8fd8ff'; ctx.font = '900 15px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('✈ FLIGHT PHYSICS', x + 14, y + 24);
  ctx.fillStyle = f.stalled ? '#ff5d5d' : '#2ee66b';
  ctx.textAlign = 'right';
  ctx.fillText(f.stalled ? 'STALL!' : 'FLYING', x + w - 14, y + 24);

  const bx = x + 14, bw = w - 28;
  bar(ctx, bx, y + 48, bw, f.lift / 2.2, '#2ee66b', 'LIFT', f.lift.toFixed(2) + 'g');
  bar(ctx, bx, y + 76, bw, f.drag / 1.4, '#ff9f43', 'DRAG', f.drag.toFixed(2));
  bar(ctx, bx, y + 104, bw, f.thrustNow / 1.6, f.afterburner ? '#ff5d5d' : '#ffd23f',
    f.afterburner ? 'THRUST 🔥 BURNER' : 'THRUST', f.thrustNow.toFixed(2));
  bar(ctx, bx, y + 132, bw, 0.5, '#a8c8e8', 'WEIGHT', '1.00g');

  // AoA + turn rate + config readouts
  ctx.font = '800 14px system-ui'; ctx.textAlign = 'left';
  ctx.fillStyle = f.aoa > 13 ? '#ff5d5d' : '#e8f2fa';
  ctx.fillText(`AoA ${f.aoa.toFixed(1)}°`, bx, y + 162);
  ctx.fillStyle = '#e8f2fa';
  ctx.fillText(`TURN ${Math.abs(f.turnRateDeg).toFixed(0)}°/s`, bx + 86, y + 162);
  ctx.fillStyle = f.gear ? '#2ee66b' : '#7d93a8';
  ctx.fillText(f.gear ? 'GEAR▼' : 'GEAR▲', bx + 176, y + 162);
  ctx.fillStyle = f.flap > 0 ? '#2ee66b' : '#7d93a8';
  ctx.fillText(`FLAP ${Math.round(f.flap * 100)}%`, bx, y + 184);
  ctx.fillStyle = '#e8f2fa';
  ctx.fillText(`V/S ${f.vspeed >= 0 ? '+' : ''}${Math.round(f.vspeed * 196.85)} fpm`, bx + 86, y + 184);

  drawEnergyGraph(ctx, f, x, y + h + 10, w);
  drawGMeter(ctx, f, x - 72, y + 62);
}

// Energy height history: altitude + speed²/2g. Climbing the graph = winning.
function drawEnergyGraph(ctx, f, x, y, w) {
  const h = 64;
  ctx.fillStyle = 'rgba(7,22,38,0.78)';
  ctx.strokeStyle = 'rgba(120,200,255,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8fd8ff'; ctx.font = '800 11px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`ENERGY HEIGHT ${Math.round(f.energy)} m  (alt + v²/2g)`, x + 10, y + 16);
  const hist = f.energyHist;
  if (hist.length > 2) {
    const min = Math.min(...hist) - 40, max = Math.max(...hist) + 40;
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.6; ctx.beginPath();
    hist.forEach((e, i) => {
      const px = x + 10 + (i / 89) * (w - 20);
      const py = y + h - 8 - ((e - min) / (max - min)) * (h - 30);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    });
    ctx.stroke();
    const last = hist[hist.length - 1];
    const ly = y + h - 8 - ((last - min) / (max - min)) * (h - 30);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x + 10 + ((hist.length - 1) / 89) * (w - 20), ly, 3.6, 0, Math.PI * 2); ctx.fill();
  }
}

// Analogue-style G meter with green/amber/red arcs.
function drawGMeter(ctx, f, cx, cy) {
  const r = 46;
  ctx.fillStyle = 'rgba(7,22,38,0.82)';
  ctx.strokeStyle = 'rgba(120,200,255,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25; // -3G .. +11G sweep
  const gToA = g => a0 + ((clamp(g, -3, 11) + 3) / 14) * (a1 - a0);
  for (const [g1, g2, col] of [[-3, 0, '#ff5d5d'], [0, 6, '#2ee66b'], [6, 8.5, '#ffd23f'], [8.5, 11, '#ff5d5d']]) {
    ctx.strokeStyle = col; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, r - 4, gToA(g1), gToA(g2)); ctx.stroke();
  }
  const na = gToA(f.gForce);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r - 12), cy + Math.sin(na) * (r - 12)); ctx.stroke();
  ctx.fillStyle = f.gForce > 7 ? '#ff5d5d' : '#ffffff';
  ctx.font = '900 19px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(f.gForce.toFixed(1) + 'G', cx, cy + 26);
}
