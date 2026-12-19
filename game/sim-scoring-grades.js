// Scoring: CHAIN combo multiplier, popup feed, final grade S/A/B/C.
export function createScore() {
  return {
    total: 0, chain: 0, chainTimer: 0, bestChain: 0,
    kills: 0, gates: 0, landings: 0, bestWire: 0, shots: 0, hits: 0,
    timeAlive: 0, sortiesCleared: 0,
  };
}

// Add score through the chain multiplier. Returns the points actually banked.
export function addScore(s, base, mods = {}) {
  s.chain = Math.min(12, s.chain + 1);
  s.chainTimer = 6 * (mods.chainMul || 1);
  s.bestChain = Math.max(s.bestChain, s.chain);
  const pts = Math.round(base * (1 + (s.chain - 1) * 0.25) * (mods.scoreMul || 1));
  s.total += pts;
  return pts;
}

export function stepChain(s, dt) {
  if (s.chainTimer > 0) {
    s.chainTimer -= dt;
    if (s.chainTimer <= 0) s.chain = 0;
  }
}

export function accuracy(s) {
  return s.shots > 0 ? Math.round((s.hits / s.shots) * 100) : 0;
}

// Final victory grade from score, accuracy, hull remaining and chain.
export function finalGrade(s, hullFrac) {
  const points = s.total / 100 + accuracy(s) * 1.6 + hullFrac * 220 + s.bestChain * 18 + s.sortiesCleared * 120;
  if (points >= 1150) return { grade: 'S', title: 'ACE OF ACES', points: Math.round(points) };
  if (points >= 850) return { grade: 'A', title: 'SKYFORGE INSTRUCTOR', points: Math.round(points) };
  if (points >= 560) return { grade: 'B', title: 'COMBAT PILOT', points: Math.round(points) };
  return { grade: 'C', title: 'QUALIFIED WINGMAN', points: Math.round(points) };
}

export function fmt(n) { return n.toLocaleString('en-US'); }
