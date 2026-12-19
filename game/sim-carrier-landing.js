// Carrier + airbase geometry and landing grading.
// The carrier steams slowly; the deck pitches in heavy weather.
// Arrestor wires 1..4: wire 3 is the "OK pass" every pilot wants.
import { clamp } from './sim-flight-physics-lift-drag.js';

export const CARRIER = {
  x: 1500, z: -2600, heading: 0.5, speed: 8,
  deckAlt: 24, deckLen: 330, deckWid: 76, hullLen: 380,
};
export const RUNWAY = { x: -1700, z: 900, heading: 0.15, alt: 18, len: 900, wid: 60 };

export function stepCarrier(dt, weather, t) {
  CARRIER.x += Math.sin(CARRIER.heading) * CARRIER.speed * dt;
  CARRIER.z += -Math.cos(CARRIER.heading) * CARRIER.speed * dt;
  if (Math.hypot(CARRIER.x, CARRIER.z) > 4200) CARRIER.heading += Math.PI; // turn back to sea room
  CARRIER.pitch = Math.sin(t * 0.5) * (weather ? weather.turbulence : 0) * 0.035;
  CARRIER.roll = Math.sin(t * 0.37 + 1) * (weather ? weather.turbulence : 0) * 0.05;
}

// Position of the jet relative to the deck centre, in deck axes.
export function deckRelative(f) {
  const dx = f.x - CARRIER.x, dz = f.z - CARRIER.z;
  const s = Math.sin(CARRIER.heading), c = Math.cos(CARRIER.heading);
  return {
    along: dx * s - dz * c,   // + = toward the bow, - = toward the stern
    across: dx * c + dz * s,  // + = starboard, - = port
    above: f.alt - CARRIER.deckAlt,
    headingErr: Math.abs(((f.heading - CARRIER.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI),
  };
}

// Grade an arrival. Returns null while still flying the approach.
export function gradeLanding(f) {
  const r = deckRelative(f);
  const onDeck = Math.abs(r.along) < CARRIER.deckLen / 2 && Math.abs(r.across) < CARRIER.deckWid / 2;
  if (f.alt > CARRIER.deckAlt + 6) return null;              // still airborne
  if (!onDeck) {
    if (f.alt <= 4) return { verdict: 'DITCHED IN THE SEA', grade: 'F', score: 0, wire: 0, fatal: true };
    return null;
  }
  if (!f.gear) return { verdict: 'BELLY LANDING — NO GEAR!', grade: 'F', score: 40, wire: 0, fatal: false };
  if (r.headingErr > 0.55) return { verdict: 'CRASHED ACROSS THE DECK', grade: 'F', score: 0, wire: 0, fatal: true };
  if (f.vspeed < -11) return { verdict: 'RAMP STRIKE — TOO HARD', grade: 'F', score: 60, wire: 0, fatal: true };
  if (f.speed > 105) return { verdict: 'BOLTER! TOO FAST — GO AROUND', grade: 'C', score: 120, wire: 0, fatal: false, bolter: true };
  // which wire did the hook catch? stern = wire 1, bow = wire 4
  const wire = clamp(1 + Math.floor((r.along + CARRIER.deckLen / 2) / (CARRIER.deckLen / 4)), 1, 4);
  const centreBonus = 1 - Math.abs(r.across) / (CARRIER.deckWid / 2);
  const softBonus = clamp(1 - Math.abs(f.vspeed + 4) / 8, 0, 1);
  const score = Math.round(400 + centreBonus * 350 + softBonus * 250 + (wire === 3 ? 300 : wire === 2 ? 150 : 0));
  const grade = score >= 1150 ? 'S' : score >= 950 ? 'A' : score >= 750 ? 'B' : 'C';
  return {
    verdict: wire === 3 ? 'OK PASS — 3-WIRE!' : `TRAPPED — ${wire}-WIRE`,
    grade, score, wire, fatal: false,
  };
}

export function approachHints(f) {
  const r = deckRelative(f);
  const dist = Math.hypot(f.x - CARRIER.x, f.z - CARRIER.z);
  const idealAlt = CARRIER.deckAlt + dist * 0.055; // 3.2 degree glideslope
  return {
    dist, idealAlt,
    glide: f.alt > idealAlt + 45 ? 'HIGH — EASE POWER' : f.alt < idealAlt - 45 ? 'LOW — ADD POWER' : 'ON GLIDESLOPE',
    lineup: Math.abs(r.across) < 40 ? 'LINED UP' : r.across > 0 ? 'DRIFTING RIGHT' : 'DRIFTING LEFT',
    speedCall: f.speed > 92 ? 'FAST' : f.speed < 58 ? 'SLOW — STALL RISK' : 'ON SPEED',
  };
}
