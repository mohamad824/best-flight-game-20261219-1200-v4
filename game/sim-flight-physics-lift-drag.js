// Deep-ish flight physics: thrust vs drag vs gravity along the flight path,
// lift from angle of attack, flap/gear drag, afterburner fuel burn,
// energy height (altitude + kinetic), turn rate from bank angle.
import { flightNumbers } from './sim-aircraft-roster-60.js';
import { stallAndG } from './sim-stall-gforce.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const GRAV = 9.81;

export function createFlight(ac, start = {}) {
  const n = flightNumbers(ac);
  return {
    ac, nums: n,
    x: start.x ?? 0, z: start.z ?? 2600, alt: start.alt ?? 900,
    heading: start.heading ?? Math.PI, // facing -z..+z convention: dx=sin, dz=-cos
    pitch: 0, roll: 0,
    speed: start.speed ?? 150,
    throttle: 0.72, afterburner: false,
    gear: false, flap: 0, // flap 0, 0.5, 1
    fuel: n.fuel, hull: n.hull, hullMax: n.hull,
    aoa: 2, gForce: 1, vspeed: 0, turnRateDeg: 0,
    lift: 1, drag: 0, thrustNow: 0, weight: 1,
    energy: 0, energyHist: [],
    stalled: false, buffet: 0, blackout: 0, redout: 0, gTime: 0,
    onGround: false, crashed: false, landed: false,
    windDriftX: 0, windDriftZ: 0, turbulence: 0,
    time: 0,
  };
}

// input: {pitch:-1..1 (1=climb), roll:-1..1, throttleDelta, burner:bool}
export function stepFlight(f, input, dt, weather, mods = {}) {
  f.time += dt;
  const n = f.nums;
  // --- controls -----------------------------------------------------------
  f.throttle = clamp(f.throttle + (input.throttleDelta || 0) * dt, 0, 1);
  f.afterburner = !!input.burner && f.fuel > 0 && f.throttle > 0.55;
  const rollTarget = (input.roll || 0) * 1.25;               // max ~72 deg bank
  f.roll = lerp(f.roll, rollTarget, 1 - Math.exp(-dt * (2.2 + f.ac.turn / 40)));
  const pitchAuthority = clamp(f.speed / 130, 0.25, 1.15);   // sluggish when slow
  const pitchTarget = (input.pitch || 0) * 0.62 * pitchAuthority;
  const pitchRate = (pitchTarget - f.pitch) * (1 - Math.exp(-dt * 2.4));
  f.pitch += pitchRate;

  // --- angle of attack & lift --------------------------------------------
  // AoA grows when pulling hard at low speed; flaps add lift at low AoA.
  const pull = Math.max(0, (input.pitch || 0)) * clamp(150 / Math.max(40, f.speed), 0.4, 2.4);
  f.aoa = lerp(f.aoa, 2 + pull * 9 - f.flap * 3 + Math.max(0, -f.pitch) * 4, 1 - Math.exp(-dt * 3));
  const stall = stallAndG(f, dt, pitchRate / Math.max(dt, 0.001));
  const liftCoeff = clamp(f.aoa / 10, 0, 1.6) * (stall.stalled ? 0.35 : 1) + f.flap * 0.35;
  f.lift = liftCoeff * (f.speed * f.speed) / (n.stallSpeed * n.stallSpeed * 1.9);

  // --- thrust / drag / gravity along flight path --------------------------
  const burnerBoost = f.afterburner ? 1.75 : 1;
  f.thrustNow = f.throttle * n.thrust * burnerBoost * (mods.thrustMul || 1);
  const dragCoeff = 0.012
    + Math.pow(Math.max(0, f.aoa - 6), 2) * 0.0016   // induced drag in hard turns
    + (f.gear ? 0.030 : 0)                            // gear drag
    + f.flap * 0.022                                  // flap drag
    + Math.abs(Math.sin(f.roll)) * 0.010;             // bank drag
  f.drag = dragCoeff * f.speed * f.speed / 220;
  const gravityAlongPath = Math.sin(f.pitch) * GRAV;  // climbing bleeds speed
  const accel = f.thrustNow * GRAV * 0.62 - f.drag * GRAV * 0.55 - gravityAlongPath * 0.85;
  f.speed = clamp(f.speed + accel * dt, 18, n.maxSpeed * (f.afterburner ? 1.12 : 1));

  // --- fuel: burner drinks ~4x -------------------------------------------
  f.fuel = Math.max(0, f.fuel - dt * (0.25 + f.throttle * f.throttle * 0.9) * (f.afterburner ? 4.2 : 1) * (mods.fuelMul || 1));
  if (f.fuel <= 0) f.throttle = Math.min(f.throttle, 0.12); // flameout glide

  // --- turn: heading rate from bank, faster when slow & banked ------------
  const turnRad = Math.tan(clamp(f.roll, -1.2, 1.2)) * GRAV / Math.max(45, f.speed) * (0.7 + f.ac.turn / 130);
  f.heading += turnRad * dt;
  f.turnRateDeg = turnRad * 57.3;

  // --- integrate position with weather wind + turbulence ------------------
  const gust = weather ? weather.turbulence * Math.sin(f.time * 2.7) * Math.sin(f.time * 0.9 + 1.7) : 0;
  f.turbulence = Math.abs(gust);
  f.windDriftX = weather ? Math.sin(weather.windDir) * weather.windSpeed : 0;
  f.windDriftZ = weather ? -Math.cos(weather.windDir) * weather.windSpeed : 0;
  const horiz = Math.cos(f.pitch) * f.speed;
  f.x += (Math.sin(f.heading) * horiz + f.windDriftX) * dt;
  f.z += (-Math.cos(f.heading) * horiz + f.windDriftZ) * dt;
  f.vspeed = Math.sin(f.pitch) * f.speed
    - (stall.stalled ? 26 : 0)                       // stall sink
    - clamp(1 - f.lift, 0, 1) * 14                   // insufficient lift sink
    + gust * 6;
  f.alt += f.vspeed * dt;

  // --- energy height: the pilot's bank account ----------------------------
  f.energy = f.alt + (f.speed * f.speed) / (2 * GRAV);
  f.energyHist.push(f.energy);
  if (f.energyHist.length > 90) f.energyHist.shift();

  // soft world bounds: turn the jet back toward the arena
  const R = 6500;
  if (Math.hypot(f.x, f.z) > R) {
    const home = Math.atan2(-f.x, f.z);
    let d = home - f.heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    f.heading += clamp(d, -0.5, 0.5) * dt;
  }
  return stall;
}

export function knots(ms) { return Math.round(ms * 1.944); }
export function feet(m) { return Math.round(m * 3.281); }
export function headingDeg(h) { return ((Math.round(h * 57.3) % 360) + 360) % 360; }
