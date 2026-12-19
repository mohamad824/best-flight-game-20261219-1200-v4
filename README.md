[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/mohamad824/best-flight-game-20261219-1200-v4/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/mohamad824/best-flight-game-20261219-1200-v4/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

# SKYFORGE — Combat Academy

A military flight game with **64 selectable aircraft** (fighters, interceptors,
strike jets, trainers, transports, helicopters and recon planes — all original
designations like VF-23 Peregrine and A-10 Badger), deep visible flight
physics, instructor training, carrier landings and storm dogfights.

## The game

- **Hangar:** 64-aircraft roster grid with category filters, stat bars
  (speed / turn / climb / armor / payload) and training-rank unlocks.
- **Flight physics you can see:** lift / drag / thrust / weight bars, angle of
  attack, stall buffet + nose-drop, G-meter with blackout/redout vignettes,
  energy-height graph (altitude + v²/2g), turn rate, flap & gear drag,
  afterburner fuel burn.
- **Modes:** 6-sortie **Campaign** (training gates → carrier trap in the rain →
  dogfights → the 3-phase **ACE OF THE STORM** boss), **Training** lessons
  (takeoff, energy turns, stall recovery, formation, weapons range),
  **Carrier Landing** graded by arrestor wire, and **Free Flight** sandbox.
- **Weather:** clear dawn, rain storm, snow squall, sea fog, typhoon
  crosswind and night ops — wind gauge, turbulence, precipitation.
- **Combat:** radar lock-on missiles, cannon, flares vs incoming missiles,
  RWR, radar scope, CHAIN combo scoring, 14 draft refits between sorties,
  explicit WIN/LOSE and an S/A/B/C victory grade with full stats.
- Own canvas 3D renderer: carrier deck + ocean, airbase runway, island coast,
  city, mountains, clouds, contrails, tracers and explosions. Chase and
  cockpit cameras.

## How to play

Open `game/index.html` in a browser (or serve the `game/` folder).

- **W/S or ↑/↓** pitch · **A/D or ←/→** bank & turn · **+/−** throttle
- **SHIFT** afterburner · **SPACE / click** cannon · **F** fire locked missile
- **X** flares · **G** gear · **V** flaps · **C** camera · **P** pause · **M** mute
- Mouse steers when held still; menus are clickable. **ENTER** starts.

**Goal:** clear all 6 sorties and defeat the Ace of the Storm.
**Win:** splash every bandit and trap aboard the carrier — grade S awaits.
**Lose:** hull destroyed, a fatal crash, or flameout over the sea.

Deterministic screenshot states: `index.html?shot=cover|hangar|draft|victory`.
Logic self-test: `index.html?test=1`.
