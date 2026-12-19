// SKYFORGE ACADEMY — main game orchestration.
// Screens: title -> hangar (64 jets, mode, weather) -> sortie -> draft -> ...
// Campaign = 6 sorties ending with the ACE OF THE STORM boss.
import { ROSTER, RANKS } from './sim-aircraft-roster-60.js';
import { createFlight, stepFlight, clamp } from './sim-flight-physics-lift-drag.js';
import { stallWarningText } from './sim-stall-gforce.js';
import { WEATHERS, weatherById } from './sim-weather-conditions.js';
import { LESSONS, throughGate } from './sim-training-lessons.js';
import { CARRIER, stepCarrier, gradeLanding, approachHints } from './sim-carrier-landing.js';
import { spawnEnemy, stepEnemy, ACE_NAMES, BOSS_NAME } from './sim-enemy-ai-aces.js';
import { createWeapons, updateLock, fireMissile, fireGun, dropFlare, stepWeapons } from './sim-weapons-lockon.js';
import { REFITS, freshMods, draftOffer, takeRefit } from './sim-draft-refits.js';
import { createScore, addScore, stepChain } from './sim-scoring-grades.js';
import { SORTIES, evaluate, terrainCrash } from './sim-win-lose.js';
import { makeCamera, drawJet3D, drawPlayerJet, drawContrail, drawMissilesAndTracers, drawExplosion, drawGate, W, H } from './render-3d-jet.js';
import { drawCarrier, drawRunway } from './render-3d-carrier.js';
import { drawSky, drawTerrain, drawClouds, drawPrecip, drawFogVeil } from './render-3d-terrain.js';
import { drawHUD } from './render-hud-radar.js';
import { drawPhysicsPanel } from './render-physics-panel.js';
import { createPopups, popup, banner, stepPopups, drawPopups, drawWarning } from './render-popups.js';
import { drawHangar, hangarLayout, filteredRoster } from './render-hangar.js';
import { drawTitle, drawDraft, titleButtons, draftCards } from './render-screens-title-draft.js';
import { drawVictory, victoryButtons } from './render-victory.js';
import { createInput, takePressed, endFrame, flightControls } from './input-controls.js';
import { createAudio } from './audio-sfx.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry(20261219);

const G = {
  screen: 'title', t: 0, rank: 1, selectedId: 8, filter: 'all',
  mode: 'campaign', weatherId: 'typhoon', weather: weatherById('typhoon'),
  f: null, enemies: [], weapons: null, score: createScore(), mods: freshMods(),
  sortie: SORTIES[0], sortieIndex: 0, gates: [], gateIdx: 0,
  objectiveText: '', instructor: '', boss: null, carrier: CARRIER,
  pop: createPopups(), cockpit: false, paused: false, result: null,
  draftOffer: [], hoverCard: -1, explosions: [], lessonIdx: 0,
  landing: null, lastSortieName: '', nextSortieName: '',
  selectedGeo: 'swept', selectedLivery: ROSTER[8].livery, selectedName: '',
  warnCd: 0, lockWas: false, freeRespawn: 0,
};

function selectedAircraft() { return ROSTER[G.selectedId]; }

function resetRun() {
  G.score = createScore();
  G.mods = freshMods();
  G.sortieIndex = 0;
  G.lessonIdx = 0;
  rng = mulberry(20261219 + G.selectedId * 77);
}

function setupFlight(start) {
  const ac = selectedAircraft();
  G.f = createFlight(ac, start);
  G.f.hullMax += G.mods.hullBonus;
  G.f.hull = G.f.hullMax;
  G.f.nums.stallSpeed *= G.mods.stallMul;
  G.weapons = createWeapons(ac, G.f.nums, G.mods);
  G.enemies = []; G.explosions = []; G.boss = null; G.landing = null;
  G.pop = createPopups(); G.paused = false; G.lockWas = false;
  G.selectedGeo = ac.geo; G.selectedLivery = ac.livery;
  G.selectedName = `${ac.code} ${ac.name}`;
}

function spawnBandits(kinds) {
  const f = G.f;
  kinds.forEach((kind, i) => {
    const ahead = 1500 + i * 650, side = (i % 2 ? 1 : -1) * (260 + i * 190);
    const x = f.x + Math.sin(f.heading) * ahead + Math.cos(f.heading) * side;
    const z = f.z - Math.cos(f.heading) * ahead + Math.sin(f.heading) * side;
    const name = kind === 'boss' ? BOSS_NAME : kind === 'ace' ? ACE_NAMES[i % ACE_NAMES.length]
      : kind === 'fighter' ? 'BANDIT-' + (i + 1) : 'DRONE-' + (i + 1);
    const e = spawnEnemy(kind, x, z, f.alt + (i % 3 - 1) * 130, rng, name);
    e.heading = f.heading + Math.PI + (rng() - 0.5); // head-on merge
    G.enemies.push(e);
    if (kind === 'boss') G.boss = e;
  });
}

function startSortie() {
  const mode = G.mode;
  if (mode === 'campaign') {
    const s = SORTIES[G.sortieIndex];
    G.sortie = s;
    G.weather = weatherById(s.weather);
    G.objectiveText = s.objective;
    if (s.kind === 'training') {
      setupFlight({ x: 0, z: 700, alt: 950, speed: 178, heading: 0 });
      G.gates = LESSONS[1].gates; G.gateIdx = 0;
      G.instructor = LESSONS[1].instructor;
    } else if (s.kind === 'landing') {
      setupApproach();
      G.instructor = 'LSO: "Skyforge 101, call the ball. Gear down, hook down, on speed."';
    } else {
      setupFlight({ x: 0, z: 1900, alt: 980, speed: 205, heading: 0 });
      G.gates = []; spawnBandits(s.enemies);
      G.instructor = s.kind === 'boss'
        ? 'AWACS: "The Cyclone is airborne. Three phases — watch for his wingmen!"'
        : 'AWACS: "Bandits ahead. Lock, fire, flare if they shoot back."';
    }
    banner(G.pop, s.name, s.brief, '#ffd23f', 3.2);
  } else if (mode === 'training') {
    const lesson = LESSONS[G.lessonIdx];
    G.sortie = { name: lesson.name, kind: lesson.drones ? 'combat' : 'training', objective: lesson.drones ? 'Splash the range drones' : 'Fly every gate' };
    G.weather = weatherById(lesson.weather);
    G.objectiveText = G.sortie.objective;
    G.instructor = lesson.instructor;
    setupFlight({ ...lesson.start });
    if (lesson.id === 'takeoff') { G.f.gear = true; G.f.flap = 0.5; G.f.throttle = 0.25; }
    G.gates = lesson.gates; G.gateIdx = 0;
    if (lesson.drones) spawnBandits(['drone', 'drone', 'drone']);
    banner(G.pop, lesson.name, lesson.instructor.replace(/^[^:]+: /, ''), '#2ee66b', 3.4);
  } else if (mode === 'landing') {
    G.sortie = { name: '⚓ CARRIER QUALIFICATION', kind: 'landing', objective: 'Trap aboard — aim for the 3-wire' };
    G.weather = weatherById(G.weatherId);
    G.objectiveText = G.sortie.objective;
    setupApproach();
    G.instructor = 'LSO: "Paddles contact. You are on glideslope — small corrections."';
    banner(G.pop, 'CARRIER LANDING', G.weather.brief, '#4db8ff', 3.2);
  } else { // free flight sandbox
    G.sortie = { name: '🌤 FREE FLIGHT — ' + weatherById(G.weatherId).name, kind: 'free', objective: 'Sandbox: gates, drones, carrier — ESC to hangar' };
    G.weather = weatherById(G.weatherId);
    G.objectiveText = G.sortie.objective;
    G.instructor = 'INSTRUCTOR REYES: "Your sky, your weather. Practise stalls, traps, anything."';
    setupFlight({ x: 0, z: 1600, alt: 1050, speed: 190, heading: 0 });
    G.gates = LESSONS[1].gates; G.gateIdx = 0;
    spawnBandits(['drone', 'drone']);
    banner(G.pop, 'FREE FLIGHT', G.weather.brief, '#7dffc4', 3);
  }
  G.screen = 'play';
  audio.unlock();
}

function setupApproach() {
  const back = 2500;
  setupFlight({
    x: CARRIER.x - Math.sin(CARRIER.heading) * back,
    z: CARRIER.z + Math.cos(CARRIER.heading) * back,
    alt: CARRIER.deckAlt + back * 0.055 + 26,
    speed: 76, heading: CARRIER.heading,
  });
  G.f.gear = true; G.f.flap = 0.5; G.f.throttle = 0.52;
  G.gates = [];
}

function onHit(target, dmg, friendly) {
  if (friendly) {
    const realDmg = dmg <= 12 ? dmg * G.mods.gunMul : dmg;
    target.hp -= realDmg;
    G.score.hits++;
    G.explosions.push({ x: target.x, z: target.z, alt: target.alt, age: 0, seed: rng() * 9 });
    if (target.hp <= 0 && !target.dead) killEnemy(target);
    else popup(G.pop, 'HIT!', W / 2 + (rng() - 0.5) * 220, H / 2 - 90, '#ffe66d', 24);
  } else {
    G.f.hull -= dmg;
    popup(G.pop, '⚠ HULL HIT −' + dmg, W / 2, H / 2 + 130, '#ff6b6b', 28);
    audio.hit();
  }
}

function killEnemy(e) {
  e.dead = true;
  G.score.kills++;
  G.explosions.push({ x: e.x, z: e.z, alt: e.alt, age: 0, seed: rng() * 9, big: e.kind === 'boss' || e.kind === 'ace' });
  const pts = addScore(G.score, e.score, G.mods);
  popup(G.pop, `💥 SPLASH ${e.name} +${pts.toLocaleString('en-US')}`, W / 2, H / 2 - 150,
    e.kind === 'boss' ? '#ff2e88' : '#ffd23f', e.kind === 'boss' ? 44 : 32);
  if (G.score.chain > 2) popup(G.pop, `🔥 CHAIN ×${G.score.chain}`, W / 2, H / 2 - 104, '#ff9f43', 28);
  audio.explosion(e.kind === 'boss');
}

function finishSortie(result) {
  G.result = result;
  if (result.win) {
    G.score.sortiesCleared = G.mode === 'campaign' ? G.sortieIndex + 1 : G.score.sortiesCleared + 1;
    G.rank = Math.min(6, Math.max(G.rank, 1 + G.score.sortiesCleared));
    audio.fanfare();
    if (G.mode === 'campaign' && G.sortieIndex < SORTIES.length - 1) {
      G.lastSortieName = G.sortie.name;
      G.nextSortieName = SORTIES[G.sortieIndex + 1].name;
      G.sortieIndex++;
      G.draftOffer = draftOffer(G.mods, rng);
      G.screen = 'draft';
      return;
    }
    if (G.mode === 'training' && G.lessonIdx < LESSONS.length - 1) {
      banner(G.pop, '✔ LESSON COMPLETE', LESSONS[G.lessonIdx].pass, '#2ee66b', 2.6);
      G.lessonIdx++;
      startSortie();
      return;
    }
  }
  G.screen = 'victory';
}

function updatePlay(dt) {
  const f = G.f;
  if (takePressed(input, 'KeyP') || takePressed(input, 'Escape')) G.paused = !G.paused;
  if (G.paused) {
    if (takePressed(input, 'KeyQ')) { G.screen = 'hangar'; G.paused = false; }
    audio.setEngine(0, false, false);
    return;
  }
  if (takePressed(input, 'KeyM')) audio.toggleMute();
  if (takePressed(input, 'KeyC')) G.cockpit = !G.cockpit;
  if (takePressed(input, 'KeyG')) { f.gear = !f.gear; popup(G.pop, f.gear ? 'GEAR DOWN ▼' : 'GEAR UP ▲', W / 2, H - 150, '#bfe9ff', 24); }
  if (takePressed(input, 'KeyV')) {
    f.flap = f.flap >= 1 ? 0 : f.flap + 0.5;
    popup(G.pop, 'FLAPS ' + Math.round(f.flap * 100) + '%', W / 2, H - 150, '#bfe9ff', 24);
  }
  const ctrl = flightControls(input);
  const weather = { ...G.weather, turbulence: G.weather.turbulence * G.mods.turbMul };
  stepFlight(f, ctrl, dt, weather, G.mods);
  stepCarrier(dt, G.weather, G.t);
  G.score.timeAlive += dt;
  stepChain(G.score, dt);
  stepPopups(G.pop, dt);
  for (const ex of G.explosions) ex.age += dt;
  G.explosions = G.explosions.filter(ex => ex.age < 1.7);
  audio.setEngine(f.throttle, f.afterburner, true);

  // weapons
  const wasLocked = G.weapons.locked;
  updateLock(G.weapons, f, G.enemies, dt, G.mods);
  if (G.weapons.locked && !wasLocked) audio.lockBeep(true);
  else if (G.weapons.lockProgress > 0.15 && !G.weapons.locked && Math.sin(G.t * 14) > 0.92) audio.lockBeep(false);
  if (takePressed(input, 'KeyF')) {
    if (G.weapons.locked && fireMissile(G.weapons, f, G.weapons.lockTarget, true)) {
      audio.missile();
      popup(G.pop, '🚀 FOX-2 AWAY!', W / 2, H / 2 + 96, '#ffd23f', 26);
    } else popup(G.pop, G.weapons.missiles <= 0 ? 'NO MISSILES LEFT' : 'NO LOCK — HOLD TARGET IN RETICLE', W / 2, H / 2 + 96, '#ff9f43', 22);
  }
  if (takePressed(input, 'KeyX')) {
    if (dropFlare(G.weapons, f)) { audio.flare(); popup(G.pop, '✨ FLARES!', W / 2, H / 2 + 96, '#ffe66d', 24); }
  }
  if (ctrl.gun && fireGun(G.weapons, f, G.enemies, G.mods)) audio.gun();
  stepWeapons(G.weapons, f, G.enemies, dt, onHit);

  // enemies
  for (const e of G.enemies) {
    const ev = stepEnemy(e, f, dt, G.t, rng);
    if (ev.shoot) {
      const lead = 0.55;
      const tx = f.x + Math.sin(f.heading) * f.speed * lead, tz = f.z - Math.cos(f.heading) * f.speed * lead;
      G.weapons.tracers.push({
        x: e.x, z: e.z, alt: e.alt,
        heading: Math.atan2(tx - e.x, -(tz - e.z)) + (rng() - 0.5) * 0.05,
        pitch: Math.atan2(f.alt - e.alt, Math.hypot(tx - e.x, tz - e.z)),
        speed: 860, life: 1.7, friendly: false, dmg: e.dmg,
      });
    }
    if (ev.missile) {
      fireMissile(G.weapons, e, f, false);
      popup(G.pop, '⚠ MISSILE LAUNCH — FLARES [X]!', W / 2, 300, '#ff5d5d', 28);
      audio.warning();
    }
    if (ev.phaseChange) {
      banner(G.pop, `☠ PHASE ${ev.phaseChange} — THE CYCLONE ENRAGES`,
        ev.phaseChange === 2 ? 'He calls his wingmen!' : 'Final phase — he flies like the storm itself.', '#ff2e88', 3);
      spawnBandits(ev.phaseChange === 2 ? ['fighter', 'fighter'] : ['ace']);
      audio.warning();
    }
  }
  // free-flight drone respawn keeps the sandbox alive
  if (G.mode === 'free' && G.enemies.every(e => e.dead)) {
    G.freeRespawn += dt;
    if (G.freeRespawn > 2.5) { G.freeRespawn = 0; spawnBandits(['drone', 'fighter']); }
  }

  // gates
  if (G.gateIdx < G.gates.length && throughGate(f, G.gates[G.gateIdx])) {
    G.gateIdx++;
    G.score.gates++;
    const pts = addScore(G.score, 350, G.mods);
    popup(G.pop, `✔ GATE ${G.gateIdx}/${G.gates.length} +${pts}`, W / 2, H / 2 - 140, '#2ee66b', 32);
    audio.gate();
  }

  // carrier landing judgement
  const nearDeck = Math.hypot(f.x - CARRIER.x, f.z - CARRIER.z) < 420;
  if (nearDeck && f.alt < CARRIER.deckAlt + 8) {
    const verdict = gradeLanding(f);
    if (verdict && !G.landing) {
      G.landing = verdict;
      if (verdict.bolter) {
        banner(G.pop, 'BOLTER! GO AROUND', 'Too fast for the wires — climb, circle, try again.', '#ff9f43', 3);
        G.landing = null;
        f.pitch = 0.24; f.throttle = 1;
        setTimeout(() => { if (G.screen === 'play') setupApproachKeepScore(); }, 2600);
      } else if (!verdict.fatal && verdict.wire > 0) {
        G.score.landings++;
        G.score.bestWire = Math.max(G.score.bestWire, verdict.wire);
        const pts = addScore(G.score, Math.round(verdict.score * G.mods.landingMul), G.mods);
        popup(G.pop, `⚓ ${verdict.verdict} +${pts}`, W / 2, H / 2 - 150, '#2ee66b', 36);
        f.speed = 30; f.alt = CARRIER.deckAlt + 3;
      }
    }
  }

  // terrain / crash
  const crash = terrainCrash(f);
  if (crash && !f.crashed) { f.crashed = true; f.crashReason = crash; }

  // warnings
  G.warnCd -= dt;
  const warn = stallWarningText(f);
  if (warn && G.warnCd <= 0) { audio.warning(); G.warnCd = 0.9; }

  // win / lose
  if (G.mode === 'free') {
    if (f.hull <= 0 || f.crashed) finishSortie({ over: true, win: false, reason: f.crashReason || 'AIRCRAFT DESTROYED' });
    return;
  }
  const result = evaluate({
    f, enemies: G.enemies, sortie: G.sortie,
    gatesLeft: G.gates.length - G.gateIdx, landing: G.landing,
  });
  if (result.over) finishSortie(result);
}

function setupApproachKeepScore() {
  const keepScore = G.score, keepMods = G.mods;
  setupApproach();
  G.score = keepScore; G.mods = keepMods;
  banner(G.pop, 'ON APPROACH AGAIN', 'Gear down, on speed, aim for the 3-wire.', '#4db8ff', 2.6);
}

function renderPlay() {
  const f = G.f;
  const cam = makeCamera(f, G.cockpit, G.t);
  drawSky(ctx, cam, G.weather, G.t);
  drawTerrain(ctx, cam, G.weather, G.t);
  drawRunway(ctx, cam, G.t, G.weather.dark > 0.2);
  drawCarrier(ctx, cam, G.t, G.weather.dark > 0.12);
  drawClouds(ctx, cam, G.weather, G.t);
  G.gates.forEach((g, i) => { if (i >= G.gateIdx) drawGate(ctx, cam, g, i === G.gateIdx, G.t); });
  // enemies far-to-near
  const sorted = [...G.enemies].filter(e => !e.dead)
    .sort((a, b) => Math.hypot(b.x - f.x, b.z - f.z) - Math.hypot(a.x - f.x, a.z - f.z));
  for (const e of sorted) {
    drawContrail(ctx, cam, e.trail);
    const livery = [e.color, '#d8e6ee', e.kind === 'boss' ? '#ff2e88' : '#ffd23f'];
    drawJet3D(ctx, cam, e, livery, { burner: e.kind !== 'drone' && Math.hypot(e.x - f.x, e.z - f.z) < 1600 });
  }
  for (const ex of G.explosions) drawExplosion(ctx, cam, ex, G.t);
  drawMissilesAndTracers(ctx, cam, G.weapons, G.t);
  if (!G.cockpit) drawPlayerJet(ctx, cam, f, G.t);
  drawPrecip(ctx, G.weather, f.speed, G.t);
  drawFogVeil(ctx, G.weather);
  drawHUD(ctx, G, cam, G.t);
  drawPhysicsPanel(ctx, f, 1004, 382);
  // instructor line + approach hints
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(7,26,44,0.78)';
  ctx.beginPath(); ctx.roundRect(16, 128, Math.min(760, 30 + G.instructor.length * 8.4), 34, 9); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.font = '700 15.5px system-ui';
  ctx.fillText(G.instructor, 30, 150);
  if (G.sortie.kind === 'landing') {
    const h = approachHints(f);
    ctx.fillStyle = 'rgba(7,26,44,0.82)';
    ctx.beginPath(); ctx.roundRect(430, 168, 420, 40, 10); ctx.fill();
    ctx.textAlign = 'center'; ctx.font = '900 18px system-ui';
    ctx.fillStyle = h.glide === 'ON GLIDESLOPE' ? '#2ee66b' : '#ff9f43';
    ctx.fillText(`⚓ ${h.dist > 1000 ? (h.dist / 1000).toFixed(1) + 'km' : Math.round(h.dist) + 'm'} · ${h.glide} · ${h.speedCall}`, 640, 194);
  }
  drawPopups(ctx, G.pop);
  const warn = stallWarningText(f) || (f.alt < 90 && f.vspeed < -16 ? 'PULL UP! PULL UP!' : '')
    || (f.fuel < 12 ? 'LOW FUEL' : '');
  drawWarning(ctx, warn, G.t, warn.startsWith('STALL') || warn.startsWith('PULL') ? '#ff4040' : '#ffb340');
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(220,238,250,0.75)'; ctx.font = '700 13.5px system-ui';
  ctx.fillText('W/S pitch · A/D bank · +/− throttle · SHIFT burner · SPACE gun · F missile · X flares · G gear · V flaps · C camera · P pause · M mute',
    640, 716 - 4);
  if (G.paused) {
    ctx.fillStyle = 'rgba(5,16,30,0.72)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '900 64px system-ui';
    ctx.fillText('⏸ PAUSED', 640, 320);
    ctx.font = '800 24px system-ui'; ctx.fillStyle = '#bfe9ff';
    ctx.fillText('P / ESC resume · Q quit to hangar · M mute', 640, 372);
  }
}

function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

function updateMenus() {
  const clicks = input.clicks;
  if (G.screen === 'title') {
    const b = titleButtons();
    if (takePressed(input, 'Enter') || clicks.some(c => inRect(c.x, c.y, b.start) || inRect(c.x, c.y, b.hangar))) {
      G.screen = 'hangar'; audio.unlock();
    }
  } else if (G.screen === 'hangar') {
    const L = hangarLayout();
    for (const c of clicks) {
      for (const f of L.filters) if (inRect(c.x, c.y, f)) G.filter = f.id;
      const list = filteredRoster(G.filter);
      list.forEach((ac, i) => {
        const x = L.gridX + (i % L.cols) * L.cellW, y = L.gridY + Math.floor(i / L.cols) * L.cellH;
        if (c.x >= x && c.x <= x + L.cellW && c.y >= y && c.y <= y + L.cellH) {
          if (ac.unlockRank <= G.rank) G.selectedId = ac.id;
          else G.selectedId = ac.id; // preview locked jets too; START checks rank
        }
      });
      for (const m of L.modes) if (inRect(c.x, c.y, m)) G.mode = m.id;
      for (const w of L.weathers) if (inRect(c.x, c.y, w)) G.weatherId = w.id;
      if (inRect(c.x, c.y, L.start)) tryStart();
    }
    if (takePressed(input, 'Enter')) tryStart();
    if (takePressed(input, 'ArrowRight')) G.selectedId = Math.min(ROSTER.length - 1, G.selectedId + 1);
    if (takePressed(input, 'ArrowLeft')) G.selectedId = Math.max(0, G.selectedId - 1);
    if (takePressed(input, 'ArrowDown')) G.selectedId = Math.min(ROSTER.length - 1, G.selectedId + 8);
    if (takePressed(input, 'ArrowUp')) G.selectedId = Math.max(0, G.selectedId - 8);
  } else if (G.screen === 'draft') {
    const cards = draftCards();
    G.hoverCard = cards.findIndex(c => inRect(input.mouseX, input.mouseY, c));
    let pick = -1;
    cards.forEach((c, i) => { if (clicks.some(cl => inRect(cl.x, cl.y, c))) pick = i; });
    if (takePressed(input, 'Digit1')) pick = 0;
    if (takePressed(input, 'Digit2')) pick = 1;
    if (takePressed(input, 'Digit3')) pick = 2;
    if (pick >= 0 && G.draftOffer[pick]) {
      takeRefit(G.mods, G.draftOffer[pick]);
      if (G.mods.repairNow) { G.mods.repairNow = false; }
      audio.gate();
      startSortie();
    }
  } else if (G.screen === 'victory') {
    const b = victoryButtons();
    if (takePressed(input, 'Enter') || clicks.some(c => inRect(c.x, c.y, b.retry))) {
      resetRun(); startSortie();
    } else if (takePressed(input, 'KeyH') || clicks.some(c => inRect(c.x, c.y, b.hangar))) {
      G.screen = 'hangar';
    }
  }
}

function tryStart() {
  const ac = selectedAircraft();
  if (ac.unlockRank > G.rank) {
    // locked jet: snap to the best unlocked in its category, still start
    const fallback = [...ROSTER].reverse().find(a => a.category === ac.category && a.unlockRank <= G.rank)
      || ROSTER.find(a => a.unlockRank <= G.rank);
    G.selectedId = fallback.id;
  }
  resetRun();
  startSortie();
}

// ---- deterministic screenshot states (?shot=cover|hangar|draft|victory) ----
function setupShot(name) {
  G.t = 7.3;
  if (name === 'hangar') {
    G.screen = 'hangar'; G.rank = 4; G.selectedId = 8; G.filter = 'all';
    G.mode = 'campaign'; G.weatherId = 'typhoon';
  } else if (name === 'draft') {
    G.screen = 'draft'; G.sortieIndex = 3;
    G.lastSortieName = 'SORTIE 3 · WEAPONS RANGE';
    G.nextSortieName = 'SORTIE 4 · STORM PATROL';
    G.score = createScore(); G.score.total = 12480; G.score.sortiesCleared = 3;
    G.mods = freshMods(); G.mods.taken = ['radar', 'missiles'];
    G.draftOffer = [REFITS[0], REFITS[5], REFITS[11]];
    G.hoverCard = 1;
    G.selectedGeo = ROSTER[8].geo; G.selectedLivery = ROSTER[8].livery;
    G.selectedName = ROSTER[8].code + ' ' + ROSTER[8].name;
  } else if (name === 'victory') {
    G.screen = 'victory';
    G.result = { win: true, reason: 'THE CYCLONE HAS FALLEN — ACE OF THE STORM DEFEATED' };
    G.score = createScore();
    Object.assign(G.score, { total: 31450, kills: 15, gates: 5, landings: 1, bestWire: 3, bestChain: 9, shots: 42, hits: 33, timeAlive: 754, sortiesCleared: 6 });
    G.mods = freshMods(); G.mods.taken = ['radar', 'missiles', 'armor', 'chain', 'burner'];
    setupFlight({ x: 0, z: 0, alt: 900, speed: 200, heading: 0 });
    G.f.hull = G.f.hullMax * 0.74;
  } else { // cover: boss fight over the carrier in a typhoon
    G.mode = 'campaign'; G.sortieIndex = 5; G.sortie = SORTIES[5];
    G.weather = weatherById('typhoon'); G.weatherId = 'typhoon';
    G.objectiveText = SORTIES[5].objective;
    G.instructor = 'AWACS: "The Cyclone is on your nose — lock him and fire!"';
    G.selectedId = 8;
    setupFlight({ x: 930, z: -1380, alt: 430, speed: 238, heading: 0.45 });
    const f = G.f;
    f.roll = -0.66; f.pitch = 0.02; f.throttle = 1; f.afterburner = true;
    f.gForce = 5.8; f.aoa = 10.6; f.lift = 1.62; f.drag = 0.74; f.thrustNow = 1.31;
    f.turnRateDeg = -24; f.vspeed = 24; f.fuel = f.nums.fuel * 0.62;
    f.hull = f.hullMax * 0.78;
    f.energy = f.alt + (f.speed * f.speed) / 19.62;
    f.energyHist = Array.from({ length: 90 }, (_, i) => f.energy - 420 + i * 5.4 + Math.sin(i * 0.32) * 90);
    G.score = createScore();
    Object.assign(G.score, { total: 21480, chain: 6, bestChain: 8, kills: 11, sortiesCleared: 5 });
    spawnBandits(['boss', 'ace', 'fighter']);
    // place boss ahead-right, locked; wingmen flanking
    const boss = G.enemies[0];
    boss.x = f.x + Math.sin(f.heading) * 450 + Math.cos(f.heading) * 150;
    boss.z = f.z - Math.cos(f.heading) * 450 + Math.sin(f.heading) * 150;
    boss.alt = f.alt + 70; boss.heading = f.heading + 1.45; boss.roll = 0.9;
    boss.hp = boss.hpMax * 0.58; boss.phase = 2;
    boss.trail = Array.from({ length: 26 }, (_, i) => [boss.x - Math.sin(boss.heading) * i * 34, boss.alt + i * 2, boss.z + Math.cos(boss.heading) * i * 34]);
    const ace = G.enemies[1];
    ace.x = f.x + Math.sin(f.heading) * 1050 - Math.cos(f.heading) * 480;
    ace.z = f.z - Math.cos(f.heading) * 1050 - Math.sin(f.heading) * 480;
    ace.alt = f.alt + 170; ace.heading = f.heading + 2.2; ace.roll = -0.7;
    ace.trail = Array.from({ length: 26 }, (_, i) => [ace.x - Math.sin(ace.heading) * i * 34, ace.alt, ace.z + Math.cos(ace.heading) * i * 34]);
    const ftr = G.enemies[2];
    ftr.x = f.x + Math.sin(f.heading) * 1600 + Math.cos(f.heading) * 760;
    ftr.z = f.z - Math.cos(f.heading) * 1600 + Math.sin(f.heading) * 760;
    ftr.alt = f.alt + 260; ftr.heading = f.heading + 2.8;
    G.weapons.lockTarget = boss; G.weapons.lockProgress = 1; G.weapons.locked = true;
    boss.locked = true;
    G.weapons.missiles = 4;
    // a friendly missile already away + enemy tracers + an explosion
    G.weapons.flying.push({
      x: f.x + Math.sin(f.heading) * 330, z: f.z - Math.cos(f.heading) * 330, alt: f.alt + 22,
      heading: f.heading + 0.16, pitch: 0.06, speed: 560, target: boss, friendly: true, life: 9,
      trail: Array.from({ length: 16 }, (_, i) => [f.x + Math.sin(f.heading) * (330 - i * 24), f.alt + 22 - i * 1.4, f.z - Math.cos(f.heading) * (330 - i * 24)]),
    });
    for (let i = 0; i < 7; i++) {
      G.weapons.tracers.push({
        x: ace.x + Math.sin(ace.heading) * (i * 90), z: ace.z - Math.cos(ace.heading) * (i * 90),
        alt: ace.alt - i * 14, heading: ace.heading, pitch: -0.05, speed: 860, life: 1.4, friendly: false, dmg: 8,
      });
    }
    G.explosions.push({ x: f.x + Math.sin(f.heading) * 880 - Math.cos(f.heading) * 200, z: f.z - Math.cos(f.heading) * 880 - Math.sin(f.heading) * 200, alt: f.alt + 120, age: 0.42, seed: 3.7, big: true });
    G.pop = createPopups();
    popup(G.pop, '💥 SPLASH VIPER-2 +2,400', 500, 262, '#ffd23f', 36);
    popup(G.pop, '🔥 CHAIN ×6', 500, 302, '#ff9f43', 30);
    popup(G.pop, '🚀 FOX-2 AWAY!', 640, 500, '#ffe66d', 26);
    popup(G.pop, '☠ PHASE 2 — WINGMEN INBOUND', 640, 196, '#ff6ba8', 27);
    G.screen = 'play';
  }
}

// ---- logic self-test (?test=1) ----
function runTests() {
  const out = [];
  const check = (name, cond) => out.push((cond ? 'PASS' : 'FAIL') + ' ' + name);
  check('roster has 64 aircraft', ROSTER.length === 64);
  check('6 weathers', WEATHERS.length === 6);
  check('14 refits', REFITS.length === 14);
  check('5 lessons', LESSONS.length === 5);
  check('6 sorties', SORTIES.length === 6);
  const f = createFlight(ROSTER[7], { alt: 1000, speed: 40, heading: 0 });
  for (let i = 0; i < 240; i++) stepFlight(f, { pitch: 1, roll: 0 }, 1 / 60, WEATHERS[0], {});
  check('slow + pull = stall', f.stalled === true);
  const g = createFlight(ROSTER[7], { alt: 1500, speed: 260, heading: 0 });
  for (let i = 0; i < 420; i++) stepFlight(g, { pitch: 0.4, roll: 1 }, 1 / 60, WEATHERS[0], {});
  check('hard bank builds G', g.gForce > 2.2);
  check('energy history recorded', g.energyHist.length > 50);
  const lf = createFlight(ROSTER[7], { x: CARRIER.x, z: CARRIER.z, alt: CARRIER.deckAlt + 2, speed: 72, heading: CARRIER.heading });
  lf.gear = true; lf.vspeed = -4;
  const grade = gradeLanding(lf);
  check('carrier trap graded with wire', !!grade && grade.wire >= 1 && grade.score > 400);
  const win = evaluate({ f: createFlight(ROSTER[7], {}), enemies: [{ dead: true }], sortie: SORTIES[2], gatesLeft: 0, landing: null });
  check('combat win when bandits dead', win.over && win.win);
  const dead = createFlight(ROSTER[7], {}); dead.hull = 0;
  const lose = evaluate({ f: dead, enemies: [], sortie: SORTIES[2], gatesLeft: 0, landing: null });
  check('hull zero loses', lose.over && !lose.win);
  check('draft offers 3', draftOffer(freshMods(), mulberry(5)).length === 3);
  const el = document.getElementById('test-results');
  el.textContent = out.join('\n');
  el.style.display = 'block';
  console.log(out.join('\n'));
}

if (SHOT) setupShot(SHOT);
if (params.get('test')) runTests();

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) {
    G.t += dt;
    if (G.screen === 'play') updatePlay(dt);
    else { updateMenus(); audio.setEngine(0, false, false); }
  }
  if (G.screen === 'title') drawTitle(ctx, G.t);
  else if (G.screen === 'hangar') drawHangar(ctx, G, G.t);
  else if (G.screen === 'draft') drawDraft(ctx, G, G.t);
  else if (G.screen === 'victory') drawVictory(ctx, G, G.t);
  else renderPlay();
  endFrame(input);
}
requestAnimationFrame(frame);
