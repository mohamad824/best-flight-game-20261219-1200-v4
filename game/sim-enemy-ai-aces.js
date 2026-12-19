// Enemy AI: drones fly circuits, fighters dogfight, aces hunt with
// energy tactics. The boss — the ACE OF THE STORM — fights in 3 phases.
import { clamp } from './sim-flight-physics-lift-drag.js';

let nextId = 1;
export function spawnEnemy(kind, x, z, alt, rng, name = '') {
  const table = {
    drone:   { hp: 30,  speed: 120, turn: 0.5,  dmg: 0,  score: 300,  geo: 'delta', color: '#8a94a6' },
    fighter: { hp: 70,  speed: 185, turn: 0.85, dmg: 5,  score: 800,  geo: 'swept', color: '#b03a2e' },
    ace:     { hp: 130, speed: 215, turn: 1.05, dmg: 8,  score: 1800, geo: 'twin',  color: '#6c3483' },
    boss:    { hp: 520, speed: 235, turn: 1.15, dmg: 11, score: 6000, geo: 'twin',  color: '#1a1a2e' },
  }[kind];
  return {
    id: nextId++, kind, name: name || kind.toUpperCase(),
    x, z, alt, heading: rng() * Math.PI * 2, pitch: 0, roll: 0,
    speed: table.speed, hp: table.hp, hpMax: table.hp,
    turn: table.turn, dmg: table.dmg, score: table.score,
    geo: table.geo, color: table.color,
    phase: 1, fireCd: 1 + rng() * 2, missileCd: 6 + rng() * 6,
    evadeT: 0, evadeDir: 1, trail: [], dead: false, lockT: 0, locked: false,
    wobble: rng() * 10,
  };
}

function angleTo(e, tx, tz) {
  const want = Math.atan2(tx - e.x, -(tz - e.z));
  let d = want - e.heading;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Returns events: {shoot:true} tracer burst, {missile:true} launch.
export function stepEnemy(e, player, dt, t, rng) {
  if (e.dead) return {};
  const events = {};
  const distP = Math.hypot(player.x - e.x, player.z - e.z);
  let targetAlt = player.alt + Math.sin(t * 0.7 + e.wobble) * 60;

  if (e.kind === 'drone') {
    // lazy circuit around its spawn anchor
    e.heading += 0.28 * dt;
    targetAlt = e.alt + Math.sin(t * 0.5 + e.wobble) * 8;
  } else {
    // dogfight: pursue, but break off and extend when too close & slow
    const d = angleTo(e, player.x, player.z);
    const evading = e.evadeT > 0;
    if (evading) {
      e.evadeT -= dt;
      e.heading += e.evadeDir * e.turn * 1.5 * dt;
      targetAlt = e.alt + e.evadeDir * 40 * dt * 10;
    } else {
      e.heading += clamp(d, -1, 1) * e.turn * dt * (e.kind === 'boss' ? 0.8 + e.phase * 0.22 : 1);
      if (rng() < dt * 0.06 && distP < 900) { e.evadeT = 1.1; e.evadeDir = rng() < 0.5 ? -1 : 1; }
    }
    e.roll = clamp((evading ? e.evadeDir : clamp(d, -1, 1)) * 1.1, -1.2, 1.2);
    // shooting: only with nose roughly on the player, in range
    e.fireCd -= dt;
    if (e.dmg > 0 && Math.abs(d) < 0.22 && distP > 260 && distP < 1500 && e.fireCd <= 0) {
      events.shoot = true;
      e.fireCd = e.kind === 'boss' ? 0.9 : 1.6 + rng() * 1.4;
    }
    // missile launches at range; boss launches more as phases advance
    e.missileCd -= dt;
    if (e.kind !== 'drone' && distP > 1100 && distP < 3400 && e.missileCd <= 0) {
      events.missile = true;
      e.missileCd = (e.kind === 'boss' ? 9 - e.phase * 2 : 11) + rng() * 5;
    }
  }
  const climbRate = clamp((targetAlt - e.alt) * 0.25, -38, 38);
  e.alt = clamp(e.alt + climbRate * dt, 90, 3200);
  e.pitch = clamp(climbRate / Math.max(60, e.speed), -0.5, 0.5);
  const spd = e.speed * (e.kind === 'boss' ? 0.9 + e.phase * 0.12 : 1);
  e.x += Math.sin(e.heading) * spd * dt;
  e.z += -Math.cos(e.heading) * spd * dt;
  // contrail history
  e.trail.push([e.x, e.alt, e.z]);
  if (e.trail.length > 26) e.trail.shift();
  // boss phase transitions
  if (e.kind === 'boss') {
    const frac = e.hp / e.hpMax;
    const newPhase = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
    if (newPhase !== e.phase) { e.phase = newPhase; events.phaseChange = newPhase; }
  }
  return events;
}

export const ACE_NAMES = ['VIPER-1 "HAVOC"', 'VIPER-2 "TEMPEST"', 'VIPER-3 "JACKAL"', 'VIPER-4 "MIRAGE"'];
export const BOSS_NAME = 'ACE OF THE STORM — "THE CYCLONE"';
