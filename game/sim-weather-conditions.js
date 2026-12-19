// Six selectable weather conditions. Each drives wind drift, turbulence,
// visibility/fog, precipitation rendering and the sky/sea palette.
export const WEATHERS = [
  {
    id: 'dawn', name: 'CLEAR DAWN', icon: '☀',
    windDir: 0.6, windSpeed: 3, turbulence: 0.05, visibility: 1, precip: 'none',
    skyTop: '#2b6cb0', skyMid: '#7ec8e3', skyLow: '#ffd9a0', sea: '#1b6a8a', seaHi: '#3fa7c4',
    sun: '#fff3c4', fog: 'rgba(255,217,160,', cloud: 'rgba(255,255,255,0.85)', dark: 0,
    brief: 'Glass-calm morning. Perfect for first solo.',
  },
  {
    id: 'rain', name: 'RAIN STORM', icon: '☂',
    windDir: 2.4, windSpeed: 14, turbulence: 0.55, visibility: 0.55, precip: 'rain',
    skyTop: '#274b63', skyMid: '#4a7d9c', skyLow: '#9fc3d4', sea: '#14506b', seaHi: '#2b7d9e',
    sun: '#dfe9ee', fog: 'rgba(140,175,195,', cloud: 'rgba(90,115,135,0.9)', dark: 0.15,
    brief: 'Driving rain, gusting crosswind, slick deck.',
  },
  {
    id: 'snow', name: 'SNOW SQUALL', icon: '❄',
    windDir: 4.2, windSpeed: 10, turbulence: 0.4, visibility: 0.45, precip: 'snow',
    skyTop: '#5a7d9e', skyMid: '#a8c4dc', skyLow: '#eef4fa', sea: '#2a5a78', seaHi: '#5b93b5',
    sun: '#ffffff', fog: 'rgba(230,240,248,', cloud: 'rgba(240,246,252,0.92)', dark: 0.05,
    brief: 'White-out squalls. Trust the instruments.',
  },
  {
    id: 'fog', name: 'SEA FOG', icon: '≋',
    windDir: 1.2, windSpeed: 5, turbulence: 0.12, visibility: 0.28, precip: 'none',
    skyTop: '#7d97a8', skyMid: '#b6c8d2', skyLow: '#e2ebef', sea: '#3d6a80', seaHi: '#6b97ab',
    sun: '#f4f8f9', fog: 'rgba(205,220,228,', cloud: 'rgba(225,235,240,0.95)', dark: 0.08,
    brief: 'The carrier vanishes. Radar and RWR only.',
  },
  {
    id: 'typhoon', name: 'TYPHOON CROSSWIND', icon: '🌪',
    windDir: 5.5, windSpeed: 26, turbulence: 1, visibility: 0.5, precip: 'rain',
    skyTop: '#24506e', skyMid: '#4a84a8', skyLow: '#ffb37a', sea: '#17607e', seaHi: '#35a3c4',
    sun: '#ffd9a0', fog: 'rgba(120,160,185,', cloud: 'rgba(120,150,175,0.92)', dark: 0.22,
    brief: '26 m/s crosswind. The deck pitches, the sky fights back.',
  },
  {
    id: 'night', name: 'NIGHT OPS', icon: '☾',
    windDir: 3.3, windSpeed: 6, turbulence: 0.18, visibility: 0.6, precip: 'none',
    skyTop: '#0a1633', skyMid: '#1d3461', skyLow: '#4a5f8a', sea: '#0c2c47', seaHi: '#1d4f73',
    sun: '#f4f6ff', fog: 'rgba(40,60,100,', cloud: 'rgba(50,70,110,0.8)', dark: 0.45,
    brief: 'Moonlight, deck lights, tracer fire.',
  },
];
export const weatherById = id => WEATHERS.find(w => w.id === id) || WEATHERS[0];

// Wind readout for the HUD gauge, e.g. "WIND 240°/28KT →"
export function windLabel(w) {
  const deg = Math.round(((w.windDir * 57.3) % 360 + 360) % 360);
  const kt = Math.round(w.windSpeed * 1.944);
  const arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  return `WIND ${String(deg).padStart(3, '0')}°/${kt}KT ${arrows[Math.round(deg / 45) % 8]}`;
}
