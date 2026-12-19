// Between-sortie draft: pick 1 of 3 refits. 14 named upgrades that stack
// across the 6-sortie campaign.
export const REFITS = [
  { id: 'burner',   name: 'VECTOR THRUST NOZZLES', icon: '🔥', desc: '+18% thrust. Climb like you mean it.', apply: m => m.thrustMul *= 1.18 },
  { id: 'tank',     name: 'CONFORMAL FUEL TANKS',  icon: '⛽', desc: 'Burn 30% less fuel, afterburner included.', apply: m => m.fuelMul *= 0.7 },
  { id: 'missiles', name: 'EXTRA MISSILE RAILS',   icon: '🚀', desc: '+4 missiles on the wing stations.', apply: m => m.extraMissiles += 4 },
  { id: 'flares',   name: 'FLARE DISPENSER XL',    icon: '✨', desc: '+6 flares. Missile bait for days.', apply: m => m.extraFlares += 6 },
  { id: 'radar',    name: 'PHASED-ARRAY RADAR',    icon: '📡', desc: 'Lock-on 40% faster, wider reticle cone.', apply: m => m.lockMul *= 0.6 },
  { id: 'armor',    name: 'TITANIUM BATH TUB',     icon: '🔩', desc: '+45 hull. The jet shrugs off cannon fire.', apply: m => m.hullBonus += 45 },
  { id: 'gsuit',    name: 'ANTI-G SUIT MK.II',     icon: '🦺', desc: 'Blackout threshold +2G. Pull harder.', apply: m => m.gSuit += 2 },
  { id: 'wing',     name: 'LEADING-EDGE SLATS',    icon: '🪽', desc: 'Stall speed −15%. Slow is safe now.', apply: m => m.stallMul *= 0.85 },
  { id: 'gun',      name: 'ROTARY CANNON UPGRADE', icon: '💥', desc: 'Cannon damage +60%, less overheating.', apply: m => m.gunMul *= 1.6 },
  { id: 'repair',   name: 'FULL DEPOT REPAIR',     icon: '🔧', desc: 'Hull restored to 100% right now.', apply: m => m.repairNow = true },
  { id: 'hook',     name: 'ARRESTOR HOOK MK.III',  icon: '⚓', desc: 'Carrier traps score +50%. Wire 3 loves you.', apply: m => m.landingMul *= 1.5 },
  { id: 'chain',    name: 'ACE INSTINCT',          icon: '⭐', desc: 'CHAIN combo window +60% longer.', apply: m => m.chainMul *= 1.6 },
  { id: 'weather',  name: 'STORM RIGGING',         icon: '🌪', desc: 'Turbulence shakes you 50% less.', apply: m => m.turbMul *= 0.5 },
  { id: 'score',    name: 'SHOWBOAT PAINT',        icon: '🎨', desc: 'All score +25%. The crowd goes wild.', apply: m => m.scoreMul *= 1.25 },
];

export function freshMods() {
  return {
    thrustMul: 1, fuelMul: 1, extraMissiles: 0, extraFlares: 0, lockMul: 1,
    hullBonus: 0, gSuit: 0, stallMul: 1, gunMul: 1, repairNow: false,
    landingMul: 1, chainMul: 1, turbMul: 1, scoreMul: 1, taken: [],
  };
}

// Offer 3 distinct refits not yet taken (repair can repeat).
export function draftOffer(mods, rng) {
  const pool = REFITS.filter(r => r.id === 'repair' || !mods.taken.includes(r.id));
  const offer = [];
  while (offer.length < 3 && pool.length) {
    const i = Math.floor(rng() * pool.length);
    offer.push(pool.splice(i, 1)[0]);
  }
  return offer;
}

export function takeRefit(mods, refit) {
  refit.apply(mods);
  mods.taken.push(refit.id);
  return mods;
}
