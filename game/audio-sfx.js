// Tiny WebAudio synth: engine hum, lock tone, missile whoosh, explosions,
// stall warning beeper. No audio files, everything generated.
export function createAudio() {
  let ctx = null, master = null, engineOsc = null, engineGain = null;
  const audio = { muted: false, started: false };
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55;
      const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engineOsc.connect(filt).connect(engineGain).connect(master);
      engineOsc.start();
      audio.started = true;
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type = 'square', vol = 0.16, slideTo = null) {
    if (audio.muted || !ensure()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(master); o.start(); o.stop(ctx.currentTime + dur);
  }
  function noise(dur, vol = 0.3, freq = 800) {
    if (audio.muted || !ensure()) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(master); src.start();
  }
  audio.unlock = () => ensure();
  audio.setEngine = (throttle, burner, flying) => {
    if (!ctx || !engineGain) return;
    engineGain.gain.value = audio.muted || !flying ? 0 : 0.03 + throttle * 0.05;
    engineOsc.frequency.value = 48 + throttle * 70 + (burner ? 45 : 0);
  };
  audio.lockBeep = locked => tone(locked ? 1560 : 880, locked ? 0.22 : 0.07, 'square', 0.1);
  audio.missile = () => { noise(0.7, 0.22, 2400); tone(320, 0.6, 'sawtooth', 0.06, 90); };
  audio.gun = () => noise(0.08, 0.12, 3200);
  audio.explosion = big => { noise(big ? 1.1 : 0.55, big ? 0.5 : 0.32, 500); tone(70, 0.7, 'sine', 0.3, 34); };
  audio.hit = () => { noise(0.18, 0.25, 900); tone(140, 0.2, 'square', 0.14, 70); };
  audio.flare = () => noise(0.3, 0.1, 4000);
  audio.warning = () => tone(1180, 0.12, 'square', 0.08);
  audio.gate = () => { tone(880, 0.12, 'sine', 0.16); setTimeout(() => tone(1320, 0.18, 'sine', 0.16), 90); };
  audio.fanfare = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.2), i * 140));
  audio.toggleMute = () => { audio.muted = !audio.muted; if (master) master.gain.value = audio.muted ? 0 : 0.5; return audio.muted; };
  return audio;
}
