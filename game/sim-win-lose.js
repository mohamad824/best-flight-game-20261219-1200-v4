// Explicit WIN / LOSE evaluation for every mode.
// Campaign: clear all 6 sorties (final = boss) to WIN.
// Lose: hull destroyed, fatal crash/ditch, or fuel exhaustion over the sea.
import { CARRIER, RUNWAY } from './sim-carrier-landing.js';

export const SORTIES = [
  { n: 1, name: 'SORTIE 1 · FIRST SOLO', kind: 'training', weather: 'dawn',
    objective: 'Fly the instructor gates', brief: 'Takeoff, climb, energy turns.' },
  { n: 2, name: 'SORTIE 2 · CARRIER QUALIFICATION', kind: 'landing', weather: 'rain',
    objective: 'Trap aboard the carrier', brief: 'Rain, crosswind, one moving deck. Gear down, hook down.' },
  { n: 3, name: 'SORTIE 3 · WEAPONS RANGE', kind: 'combat', weather: 'dawn', enemies: ['drone', 'drone', 'fighter'],
    objective: 'Splash all 3 bandits', brief: 'Drones first, then a live fighter.' },
  { n: 4, name: 'SORTIE 4 · STORM PATROL', kind: 'combat', weather: 'typhoon', enemies: ['fighter', 'fighter', 'ace'],
    objective: 'Splash the storm patrol', brief: 'Typhoon crosswind. An ace leads them.' },
  { n: 5, name: 'SORTIE 5 · NIGHT INTERCEPT', kind: 'combat', weather: 'night', enemies: ['ace', 'ace', 'fighter', 'fighter'],
    objective: 'Splash the night raiders', brief: 'Fog-dark sky, RWR screaming. Flares ready.' },
  { n: 6, name: 'SORTIE 6 · ACE OF THE STORM', kind: 'boss', weather: 'typhoon', enemies: ['boss'],
    objective: 'Defeat THE CYCLONE', brief: 'Three phases. He calls wingmen. End the storm.' },
];

export function evaluate(state) {
  const { f, enemies, sortie, gatesLeft, landing } = state;
  if (f.hull <= 0) return { over: true, win: false, reason: 'AIRCRAFT DESTROYED' };
  if (f.crashed) return { over: true, win: false, reason: f.crashReason || 'CRASHED' };
  if (landing && landing.fatal) return { over: true, win: false, reason: landing.verdict };
  if (f.fuel <= 0 && f.alt < 60) return { over: true, win: false, reason: 'FUEL EXHAUSTION — DITCHED' };

  if (sortie.kind === 'training' && gatesLeft <= 0)
    return { over: true, win: true, reason: 'LESSON COMPLETE' };
  if (sortie.kind === 'landing' && landing && !landing.bolter && landing.wire > 0)
    return { over: true, win: true, reason: landing.verdict };
  if ((sortie.kind === 'combat' || sortie.kind === 'boss') && enemies.every(e => e.dead))
    return { over: true, win: true, reason: sortie.kind === 'boss' ? 'THE CYCLONE HAS FALLEN' : 'ALL BANDITS SPLASHED' };
  return { over: false, win: false, reason: '' };
}

// Terrain collision: sea level, island, runway strip, carrier deck handled
// by the landing grader. Returns a crash reason or ''.
export function terrainCrash(f) {
  if (f.alt > 30) return '';
  const onRunway = Math.hypot(f.x - RUNWAY.x, f.z - RUNWAY.z) < RUNWAY.len / 2 && f.gear && f.vspeed > -9;
  const nearCarrier = Math.hypot(f.x - CARRIER.x, f.z - CARRIER.z) < 260;
  if (f.alt <= 3 && !onRunway && !nearCarrier)
    return f.gear ? 'DITCHED IN THE SEA' : 'CRASHED INTO THE SEA';
  const island = Math.hypot(f.x + 1700, f.z - 900) < 1500;
  if (island && f.alt <= RUNWAY.alt && !onRunway) return 'CRASHED INTO THE AIRBASE';
  if (onRunway && f.alt <= RUNWAY.alt + 2) { f.alt = RUNWAY.alt + 2; f.onGround = true; }
  return '';
}
