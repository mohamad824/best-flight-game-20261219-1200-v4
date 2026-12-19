// SKYFORGE ACADEMY — roster of 64 original military aircraft.
// Every designation and callsign below is invented for this game.
// Categories: fighter, interceptor, strike, trainer, transport, helicopter, recon.
// Stats are 0..100 bars; flight model derives real numbers from them.

const NAMES = {
  fighter: [
    ['VF-2', 'Sparrowhawk'], ['VF-5', 'Kestrel'], ['VF-9', 'Dartwing'], ['VF-11', 'Lancer'],
    ['VF-14', 'Longcat'], ['VF-17', 'Stinger'], ['VF-19', 'Adder'], ['VF-21', 'Skyraptor'],
    ['VF-23', 'Peregrine'], ['VF-27', 'Talon'], ['VF-31', 'Cutlass'], ['VF-35', 'Thunderbolt'],
    ['VF-41', 'Spectre'], ['VF-47', 'Wraith'],
  ],
  interceptor: [
    ['IF-3', 'Arrow'], ['IF-6', 'Nightbat'], ['IF-8', 'Starlance'], ['IF-12', 'Delta Pike'],
    ['IF-15', 'War Eagle'], ['IF-18', 'Wolfhound'], ['IF-22', 'Skyguard'], ['IF-26', 'Comet'],
    ['IF-33', 'Vigilant'], ['IF-40', 'Sentinel'],
  ],
  strike: [
    ['A-4', 'Seahawk'], ['A-7', 'Buccaneer'], ['A-10', 'Badger'], ['A-12', 'Vindicator'],
    ['A-17', 'Prowler'], ['A-21', 'Marauder'], ['A-25', 'Frogfoot'], ['A-29', 'Kestrel VTOL'],
    ['A-34', 'Linebacker'], ['A-38', 'Tempest'], ['A-44', 'Revenant'], ['A-52', 'Basilisk'],
  ],
  trainer: [
    ['T-2', 'Cadet'], ['T-6', 'Prairie'], ['T-28', 'Spartan'], ['T-33', 'Comet Trainer'],
    ['T-37', 'Sparrow'], ['T-38', 'Claw Trainer'], ['T-45', 'Sea Kestrel'], ['T-50', 'Sun Eagle'],
  ],
  transport: [
    ['C-17', 'Worldhauler'], ['C-47', 'Skyfreighter'], ['C-97', 'Stratohauler'], ['C-119', 'Freightcar'],
    ['C-123', 'Supplier'], ['C-130', 'Titan'], ['C-141', 'Starhauler'], ['C-5', 'Nebula'],
  ],
  helicopter: [
    ['H-1', 'Dustoff'], ['H-6', 'Hummingbird'], ['H-47', 'Twinrotor'], ['H-53', 'Sea Stallion X'],
    ['H-60', 'Night Hawk'], ['H-64', 'War Chief'],
  ],
  recon: [
    ['R-2', 'Dragonfly'], ['R-7', 'Nightbird'], ['R-11', 'Signal Jammer'], ['R-19', 'Sentinel Eye'],
    ['R-24', 'Night Owl'], ['R-30', 'Stormwatcher'],
  ],
};

const CATEGORY_BASE = {
  fighter:     { speed: 78, turn: 80, climb: 76, armor: 55, payload: 60, geo: 'swept',   era: 'Modern' },
  interceptor: { speed: 92, turn: 58, climb: 90, armor: 48, payload: 44, geo: 'delta',   era: 'Cold Steel' },
  strike:      { speed: 66, turn: 62, climb: 58, armor: 78, payload: 90, geo: 'twin',    era: 'Modern' },
  trainer:     { speed: 42, turn: 84, climb: 44, armor: 34, payload: 22, geo: 'prop',    era: 'Prop Era' },
  transport:   { speed: 48, turn: 34, climb: 38, armor: 70, payload: 98, geo: 'transport', era: 'Cold Steel' },
  helicopter:  { speed: 30, turn: 92, climb: 52, armor: 62, payload: 55, geo: 'heli',    era: 'Modern' },
  recon:       { speed: 88, turn: 50, climb: 84, armor: 40, payload: 30, geo: 'delta',   era: 'Stealth' },
};

const LIVERIES = [
  ['#3f6d8e', '#d8e6ee', '#ffb340'], ['#4a5d3a', '#c9d4ae', '#e4572e'],
  ['#5b4a68', '#cfc4de', '#ffd23f'], ['#7a3b2e', '#e8c9a8', '#4ecdc4'],
  ['#2e4a5a', '#a8c8d8', '#ff6b6b'], ['#6b6f4e', '#e3e0c8', '#3a86ff'],
  ['#37474f', '#b0bec5', '#ffbe0b'], ['#58355e', '#d7bde2', '#06d6a0'],
];
const ERAS = ['Prop Era', 'Early Jet', 'Cold Steel', 'Modern', 'Stealth', 'Future'];

function jitter(seed, spread) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return Math.round(((x - Math.floor(x)) - 0.5) * 2 * spread);
}
const clampStat = v => Math.round(Math.max(8, Math.min(99, v)));

export const ROSTER = [];
{
  let idx = 0;
  for (const [category, list] of Object.entries(NAMES)) {
    const base = CATEGORY_BASE[category];
    list.forEach(([code, name], i) => {
      const tier = i / Math.max(1, list.length - 1); // later entries = newer/faster
      ROSTER.push({
        id: idx,
        code, name, category,
        era: ERAS[Math.min(ERAS.length - 1, Math.floor(tier * ERAS.length))],
        geo: category === 'fighter' && i % 3 === 2 ? 'twin' : base.geo,
        speed:   clampStat(base.speed + tier * 16 + jitter(idx + 1, 6)),
        turn:    clampStat(base.turn + jitter(idx + 40, 8)),
        climb:   clampStat(base.climb + tier * 14 + jitter(idx + 80, 6)),
        armor:   clampStat(base.armor + jitter(idx + 120, 8)),
        payload: clampStat(base.payload + jitter(idx + 160, 8)),
        // Training rank needed to unlock: 1 (cadet) .. 6 (ace). First 24 flyable at start.
        unlockRank: idx < 24 ? 1 : 2 + Math.floor((idx - 24) / 10),
        livery: LIVERIES[idx % LIVERIES.length],
        blurb: `${base.era} ${category} of the Skyforge fleet. ` +
          (category === 'trainer' ? 'Forgiving stall, perfect first solo.'
            : category === 'helicopter' ? 'Rotor lift, hover-capable, turns on a coin.'
            : category === 'transport' ? 'Hauls the whole squadron on its back.'
            : category === 'interceptor' ? 'Built to climb fast and end arguments.'
            : category === 'strike' ? 'Heavy stores, heavier armour.'
            : category === 'recon' ? 'Sees the storm before the storm sees it.'
            : 'The backbone of the academy combat syllabus.'),
      });
      idx++;
    });
  }
}

export const CATEGORIES = ['all', ...Object.keys(NAMES)];
export const RANKS = ['CADET', 'WINGMAN', 'PILOT', 'VETERAN', 'INSTRUCTOR', 'ACE'];

// Real flight-model numbers derived from the stat bars.
export function flightNumbers(ac) {
  return {
    maxSpeed: 90 + ac.speed * 4.6,          // m/s  (~ Mach 1.5 at the top)
    stallSpeed: 88 - ac.turn * 0.45,        // m/s, nimble jets stall slower
    thrust: 0.35 + ac.climb / 90,           // thrust/weight
    turnRate: 0.35 + ac.turn / 70,          // rad/s at full bank
    hull: 55 + ac.armor * 1.1,
    missiles: 2 + Math.round(ac.payload / 18),
    fuel: 70 + ac.payload * 0.7,
    gLimit: 6 + ac.turn / 22,
  };
}
