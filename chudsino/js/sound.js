/* ChudBet sound effects — synthesized with the Web Audio API.
   Background music is a real audio file (assets/music.mp3), played via the #bg-music <audio> element. */
const Sound = (() => {
  let ctx = null;
  let muted = false;
  let musicMuted = false;
  let musicEl = null;

  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function getMusicEl() {
    if (!musicEl) {
      musicEl = document.getElementById("bg-music");
      musicEl.volume = 0.35;
      musicEl.muted = musicMuted;
    }
    return musicEl;
  }

  function tone(freq, start, dur, type = "sine", gain = 0.2, freqEnd = null) {
    if (muted) return;
    const c = getCtx();
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + start);
    if (freqEnd !== null) {
      osc.frequency.linearRampToValueAtTime(freqEnd, c.currentTime + start + dur);
    }
    g.gain.setValueAtTime(0, c.currentTime + start);
    g.gain.linearRampToValueAtTime(gain, c.currentTime + start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + start + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(c.currentTime + start);
    osc.stop(c.currentTime + start + dur + 0.05);
  }

  function noiseBurst(start, dur, gain = 0.15) {
    if (muted) return;
    const c = getCtx();
    const bufferSize = c.sampleRate * dur;
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, c.currentTime + start);
    src.connect(g);
    g.connect(c.destination);
    src.start(c.currentTime + start);
  }

  // short metallic "clink" used to build coin cascades
  function coinClink(start, gain = 0.12) {
    tone(1800 + Math.random() * 800, start, 0.09, "square", gain, 900);
    tone(3200 + Math.random() * 600, start + 0.01, 0.05, "sine", gain * 0.6);
  }

  return {
    setMuted(v) { muted = v; },
    setMusicMuted(v) {
      musicMuted = v;
      if (musicEl) musicEl.muted = v;
    },
    isMusicPlaying() { return !!musicEl && !musicEl.paused; },

    startMusic() {
      const el = getMusicEl();
      el.play().catch(() => {});
    },
    stopMusic() {
      if (musicEl) musicEl.pause();
    },

    tick() { tone(1200, 0, 0.06, "square", 0.06); },
    reelLand() {
      tone(180, 0, 0.09, "square", 0.09, 90);
      tone(90, 0, 0.12, "sine", 0.07);
    },
    click() { tone(900, 0, 0.04, "square", 0.05); },
    spinStart() {
      tone(220, 0, 0.25, "sawtooth", 0.1, 440);
      noiseBurst(0, 0.15, 0.05);
    },
    coinDrop(count = 5) {
      for (let i = 0; i < count; i++) coinClink(i * 0.07 + Math.random() * 0.02);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.22, "triangle", 0.18));
    },
    lose() {
      tone(300, 0, 0.35, "sawtooth", 0.15, 120);
      tone(150, 0.1, 0.4, "sawtooth", 0.1, 80);
    },
    jackpot() {
      // airhorn-ish blast
      for (let i = 0; i < 3; i++) {
        tone(440, i * 0.22, 0.5, "sawtooth", 0.22, 460);
        tone(220, i * 0.22, 0.5, "square", 0.12, 230);
      }
      // fanfare arpeggio on top
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.7 + i * 0.1, 0.35, "triangle", 0.2));
      noiseBurst(0, 0.6, 0.08);
    },
  };
})();
