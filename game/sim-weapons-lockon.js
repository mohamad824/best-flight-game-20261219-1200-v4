// Weapons: radar lock-on (hold the target in the reticle cone),
// homing missiles, cannon, and flares that seduce incoming missiles.
import { clamp } from './sim-flight-physics-lift-drag.js';

export function createWeapons(ac, nums, mods = {}) {
  return {
    missiles: nums.missiles + (mods.extraMissiles || 0),
    missilesMax: nums.missiles + (mods.extraMissiles || 0),
    flares: 6 + (mods.extraFlares || 0),
    gunHeat: 0, lockTarget: null, lockProgress: 0, locked: false,
    flying: [],      // missiles in the air (both sides)
    tracers: [],     // cannon rounds
    flareFx: [],     // burning flares in the world
    shots: 0, hits: 0,
  };
}

// Angle between the player's nose and a world point.
export function noseAngle(f, x, alt, z) {
  const want = Math.atan2(x - f.x, -(z - f.z));
  let d = want - f.heading;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  const elev = Math.atan2(alt - f.alt, Math.hypot(x - f.x, z - f.z));
  return Math.hypot(d, elev - f.pitch);
}

export function updateLock(w, f, enemies, dt, mods = {}) {
  let best = null, bestAng = 0.42; // reticle cone half-angle (rad)
  for (const e of enemies) {
    if (e.dead) continue;
    const dist = Math.hypot(e.x - f.x, e.z - f.z);
    if (dist > 4200) continue;
    const ang = noseAngle(f, e.x, e.alt, e.z);
    if (ang < bestAng) { bestAng = ang; best = e; }
  }
  const lockTime = 1.15 * (mods.lockMul || 1);
  if (best && best === w.lockTarget) {
    w.lockProgress = clamp(w.lockProgress + dt / lockTime, 0, 1);
  } else if (best) {
    w.lockTarget = best; w.lockProgress = Math.max(0, w.lockProgress - dt * 2);
  } else {
    w.lockProgress = Math.max(0, w.lockProgress - dt * 1.4);
    if (w.lockProgress === 0) w.lockTarget = null;
  }
  w.locked = w.lockProgress >= 1 && !!w.lockTarget;
  for (const e of enemies) { e.locked = w.locked && e === w.lockTarget; e.lockT = e === w.lockTarget ? w.lockProgress : 0; }
  return w.locked;
}

export function fireMissile(w, f, target, friendly = true) {
  if (friendly) {
    if (w.missiles <= 0 || !target) return null;
    w.missiles--; w.shots++;
  }
  const m = {
    x: f.x, z: f.z, alt: f.alt - 4, heading: f.heading, pitch: f.pitch,
    speed: f.speed + 60, target, friendly, life: 14, trail: [],
    dmg: friendly ? 46 : 13,
  };
  w.flying.push(m);
  return m;
}

export function fireGun(w, f, enemies, mods = {}) {
  if (w.gunHeat > 0.92) return null;
  w.gunHeat = clamp(w.gunHeat + 0.045, 0, 1);
  w.shots++;
  const t = {
    x: f.x, z: f.z, alt: f.alt, heading: f.heading + (Math.random() - 0.5) * 0.012,
    pitch: f.pitch + (Math.random() - 0.5) * 0.012, speed: 900, life: 1.6, friendly: true,
  };
  w.tracers.push(t);
  return t;
}

export function dropFlare(w, f) {
  if (w.flares <= 0) return false;
  w.flares--;
  w.flareFx.push({ x: f.x, z: f.z, alt: f.alt, vx: -Math.sin(f.heading) * 30, vz: Math.cos(f.heading) * 30, life: 3.2 });
  // seduce the nearest incoming missile
  let best = null, bd = 2600;
  for (const m of w.flying) {
    if (m.friendly) continue;
    const d = Math.hypot(m.x - f.x, m.z - f.z);
    if (d < bd) { bd = d; best = m; }
  }
  if (best && Math.random() < 0.82) best.target = { x: f.x + 220, z: f.z + 180, alt: f.alt - 90, decoy: true };
  return true;
}

// Step missiles/tracers/flares. onHit(target, dmg, friendly) callback.
export function stepWeapons(w, f, enemies, dt, onHit) {
  w.gunHeat = clamp(w.gunHeat - dt * 0.35, 0, 1);
  for (const m of w.flying) {
    m.life -= dt;
    const tgt = m.target;
    if (tgt && m.life > 0) {
      const want = Math.atan2(tgt.x - m.x, -(tgt.z - m.z));
      let d = want - m.heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      m.heading += clamp(d, -1, 1) * 1.9 * dt;
      const wantPitch = Math.atan2(tgt.alt - m.alt, Math.hypot(tgt.x - m.x, tgt.z - m.z));
      m.pitch += clamp(wantPitch - m.pitch, -1.4 * dt, 1.4 * dt);
    }
    m.speed = Math.min(680, m.speed + 260 * dt);
    m.x += Math.sin(m.heading) * Math.cos(m.pitch) * m.speed * dt;
    m.z += -Math.cos(m.heading) * Math.cos(m.pitch) * m.speed * dt;
    m.alt += Math.sin(m.pitch) * m.speed * dt;
    m.trail.push([m.x, m.alt, m.z]);
    if (m.trail.length > 18) m.trail.shift();
    if (tgt && Math.hypot(tgt.x - m.x, tgt.z - m.z) < 55 && Math.abs(tgt.alt - m.alt) < 55) {
      m.life = 0;
      if (!tgt.decoy) onHit(tgt, m.dmg, m.friendly);
    }
    if (m.alt < 2) m.life = 0;
  }
  w.flying = w.flying.filter(m => m.life > 0);
  for (const t of w.tracers) {
    t.life -= dt;
    t.x += Math.sin(t.heading) * t.speed * dt;
    t.z += -Math.cos(t.heading) * t.speed * dt;
    t.alt += Math.sin(t.pitch) * t.speed * dt;
    if (t.friendly) {
      for (const e of enemies) {
        if (!e.dead && Math.hypot(e.x - t.x, e.z - t.z) < 60 && Math.abs(e.alt - t.alt) < 60) {
          t.life = 0; onHit(e, 9, true); break;
        }
      }
    } else if (Math.hypot(f.x - t.x, f.z - t.z) < 46 && Math.abs(f.alt - t.alt) < 46) {
      t.life = 0; onHit(f, t.dmg || 5, false);
    }
  }
  w.tracers = w.tracers.filter(t => t.life > 0);
  for (const fl of w.flareFx) {
    fl.life -= dt; fl.x += fl.vx * dt; fl.z += fl.vz * dt; fl.alt -= 26 * dt;
  }
  w.flareFx = w.flareFx.filter(fl => fl.life > 0);
}
