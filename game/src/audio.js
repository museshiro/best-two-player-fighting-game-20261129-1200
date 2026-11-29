// Forge of the Frozen Tide — all sound is synthesised with WebAudio, no audio files.
// A tiny synth: short oscillator/noise bursts shaped per event, plus a mute toggle.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;

  function ensureContext() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  // Named game events, each with its own voice so hits, blocks and KOs read apart.
  const sounds = {
    jab() { noiseBurst(0.08, 0.35, 1800); tone(180, 0.08, 'square', 0.12, 90); },
    kick() { noiseBurst(0.12, 0.45, 1200); tone(120, 0.12, 'square', 0.16, 55); },
    block() { tone(880, 0.06, 'triangle', 0.18, 660); tone(1320, 0.05, 'sine', 0.08); },
    special() { tone(320, 0.35, 'sawtooth', 0.14, 980); noiseBurst(0.25, 0.2, 3000); },
    jump() { tone(260, 0.12, 'sine', 0.1, 520); },
    ko() { tone(70, 0.7, 'sine', 0.4, 30); noiseBurst(0.5, 0.5, 500); },
    round() { tone(523, 0.12, 'square', 0.14); setTimeout(() => tone(784, 0.18, 'square', 0.14), 120); },
    ui() { tone(660, 0.07, 'sine', 0.12); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.16), i * 130)); },
  };

  function play(name) {
    if (sounds[name]) sounds[name]();
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() { return muted; }

  // A slow two-note tide drone that starts on first interaction (browsers block
  // audio before a gesture); harmless if it never starts. Mute silences it too.
  function startMusic() {
    const ac = ensureContext();
    if (!ac || musicTimer !== null) return;
    const notes = [110, 130.8, 98, 146.8];
    let i = 0;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      tone(notes[i % notes.length], 1.6, 'sine', 0.035);
      tone(notes[i % notes.length] * 2, 1.2, 'triangle', 0.015);
      i += 1;
    }, 1700);
  }

  return { play, toggleMute, isMuted, startMusic, unlock: ensureContext };
}
