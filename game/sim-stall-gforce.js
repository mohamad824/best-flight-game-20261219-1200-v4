// Stall behaviour + G-force physiology: buffet shake, nose-drop,
// blackout vignette under sustained positive G, redout under negative G.
import { clamp, lerp } from './sim-flight-physics-lift-drag.js';

// Called from stepFlight. pitchRateRad is how fast the nose is moving.
export function stallAndG(f, dt, pitchRateRad) {
  const stallSpeed = f.nums.stallSpeed * (1 - f.flap * 0.18); // flaps lower stall speed
  const wasStalled = f.stalled;
  f.stalled = f.speed < stallSpeed || f.aoa > 16.5;
  // buffet: airframe shake grows as you approach the stall
  const margin = clamp((f.speed - stallSpeed) / 40, 0, 1);
  f.buffet = lerp(f.buffet, f.stalled ? 1 : (1 - margin) * clamp(f.aoa / 16, 0, 1), 1 - Math.exp(-dt * 5));
  if (f.stalled) {
    // nose drops, wing rocks — the classic stall break
    f.pitch = lerp(f.pitch, -0.38, 1 - Math.exp(-dt * 1.6));
    f.roll += Math.sin(f.time * 7.3) * 0.35 * dt;
  }

  // G-force: 1/cos(bank) in a level turn, plus pitch pull, minus push-over.
  const bankG = 1 / Math.max(0.28, Math.cos(clamp(f.roll, -1.25, 1.25)));
  const pullG = pitchRateRad * f.speed / 55;
  f.gForce = lerp(f.gForce, clamp(bankG + pullG - (f.stalled ? 0.7 : 0), -3.5, 11), 1 - Math.exp(-dt * 4));

  // physiology: sustained >6.5G greys you out; negative G reddens vision
  if (f.gForce > 6.5) f.gTime += dt; else f.gTime = Math.max(0, f.gTime - dt * 1.6);
  f.blackout = clamp(f.blackout + (f.gTime > 0.55 ? dt * 0.55 : -dt * 0.8), 0, 0.92);
  f.redout = clamp(f.redout + (f.gForce < -1.6 ? dt * 0.7 : -dt * 0.9), 0, 0.8);
  // over-G airframe stress
  if (f.gForce > f.nums.gLimit + 1.5) f.hull = Math.max(1, f.hull - dt * 2.2);

  return { stalled: f.stalled, stallStarted: f.stalled && !wasStalled, stallSpeed };
}

export function stallWarningText(f) {
  if (f.stalled) return 'STALL — NOSE DOWN, ADD POWER';
  if (f.buffet > 0.45) return 'BUFFET — APPROACHING STALL';
  if (f.blackout > 0.25) return 'G-LOC WARNING — EASE THE PULL';
  if (f.redout > 0.25) return 'REDOUT — NEGATIVE G';
  return '';
}
