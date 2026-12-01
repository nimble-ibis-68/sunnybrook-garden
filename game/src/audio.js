// Small WebAudio bleeps, synthesised in code: no sound files, no network. M toggles mute.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = false;
      }
    }
    return context || null;
  }

  function tone(frequency, seconds, type, volume, delay) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const start = ctx.currentTime + (delay || 0);
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  return {
    plant() { tone(520, 0.09, 'triangle', 0.12); tone(660, 0.1, 'triangle', 0.1, 0.06); },
    water() { tone(880, 0.06, 'sine', 0.08); tone(740, 0.08, 'sine', 0.07, 0.05); tone(620, 0.1, 'sine', 0.06, 0.1); },
    harvest() { tone(660, 0.08, 'triangle', 0.12); tone(880, 0.08, 'triangle', 0.12, 0.07); tone(1170, 0.14, 'triangle', 0.12, 0.14); },
    coin() { tone(990, 0.07, 'square', 0.05); tone(1320, 0.12, 'square', 0.05, 0.06); },
    buy() { tone(440, 0.08, 'triangle', 0.1); tone(550, 0.1, 'triangle', 0.1, 0.06); },
    weed() { tone(300, 0.08, 'sawtooth', 0.06); },
    error() { tone(180, 0.14, 'sawtooth', 0.08); },
    dawn() { tone(523, 0.12, 'sine', 0.09); tone(659, 0.12, 'sine', 0.09, 0.1); tone(784, 0.2, 'sine', 0.09, 0.2); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
  };
}
