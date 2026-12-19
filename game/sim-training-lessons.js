// Instructor-led training syllabus. Each lesson is a sequence of gates /
// manoeuvres with a spoken-style instructor line shown on the HUD.
export const LESSONS = [
  {
    id: 'takeoff', name: 'LESSON 1 · TAKEOFF & CLIMB', weather: 'dawn',
    instructor: 'INSTRUCTOR REYES: "Full power, rotate at 140 knots, climb through the gates."',
    gates: [[0, 300, -900], [0, 520, -1900], [-500, 780, -2900], [-1100, 1050, -3800]],
    start: { x: 0, z: 300, alt: 26, speed: 62, heading: 0 },
    pass: 'Airborne and climbing. Textbook.',
  },
  {
    id: 'turns', name: 'LESSON 2 · BANKED TURNS & ENERGY', weather: 'dawn',
    instructor: 'INSTRUCTOR REYES: "Bank is lift tilted sideways. Trade altitude for speed, never both."',
    gates: [[900, 900, -1400], [1900, 800, -600], [2100, 950, 700], [900, 1100, 1500], [-400, 1000, 900]],
    start: { x: 0, z: 600, alt: 950, speed: 170, heading: 0 },
    pass: 'Smooth energy management. The graph never lied.',
  },
  {
    id: 'stall', name: 'LESSON 3 · STALL RECOVERY', weather: 'fog',
    instructor: 'INSTRUCTOR REYES: "Feel the buffet. When she stalls: nose down, power up, wings level."',
    gates: [[0, 700, -1600], [600, 620, -2600], [1400, 760, -3300]],
    start: { x: 0, z: 400, alt: 1250, speed: 78, heading: 0 },
    pass: 'Recovered without a spin. That saves lives.',
  },
  {
    id: 'formation', name: 'LESSON 4 · FORMATION FLYING', weather: 'snow',
    instructor: 'INSTRUCTOR REYES: "Stay on my wing through the squall. Small inputs, big patience."',
    gates: [[-700, 1000, -1200], [-1500, 1080, -2200], [-2100, 980, -800], [-1400, 1120, 600]],
    start: { x: 0, z: 500, alt: 1000, speed: 165, heading: 0 },
    pass: 'Formation held. The squadron trusts you now.',
  },
  {
    id: 'range', name: 'LESSON 5 · WEAPONS RANGE', weather: 'rain',
    instructor: 'INSTRUCTOR REYES: "Lock the drones, ripple the missiles, mind the rain on the canopy."',
    gates: [], drones: 3,
    start: { x: 0, z: 1400, alt: 900, speed: 190, heading: 0 },
    pass: 'Range cleared. You are cleared for combat sorties.',
  },
];

// Gate check: returns true when the jet passes through the ring.
export function throughGate(f, gate) {
  const [gx, galt, gz] = gate;
  return Math.hypot(f.x - gx, f.z - gz) < 190 && Math.abs(f.alt - galt) < 170;
}
