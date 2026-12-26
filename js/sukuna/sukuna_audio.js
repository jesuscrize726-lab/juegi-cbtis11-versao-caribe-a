// =================================================================================================
// CBTIS 011 — MÓDULO SUKUNA [1/5]: AUDIO PROCEDURAL MALDITO (sukuna_audio.js)
// =================================================================================================
window.SUKUNA_AUDIO = (() => {
  let ctx = null;

  function ensureCtx() {
    if (typeof audio !== 'undefined' && audio && audio.ctx) {
      ctx = audio.ctx;
    } else if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  // Golpe sub-grave cinematográfico cuando todo se apaga a negro
  function playBlackoutDrop() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;

    const osc = c.createOscillator();
    const sub = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sawtooth';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 1.8);
    sub.frequency.setValueAtTime(68, now);
    sub.frequency.exponentialRampToValueAtTime(20, now + 2.2);

    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, now);
    lp.frequency.exponentialRampToValueAtTime(55, now + 1.9);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.55, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);

    osc.connect(lp);
    sub.connect(lp);
    lp.connect(gain);
    gain.connect(c.destination);

    osc.start(now); sub.start(now);
    osc.stop(now + 2.5); sub.stop(now + 2.5);
  }

  // Campana fúnebre japonesa / gong metálico al emerger el Relicario Maldito
  function playShrineBell() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const partials = [110, 218.5, 342, 517, 790];

    partials.forEach((freq, idx) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.965, now + 3.4);

      const amp = 0.24 / (idx + 1);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 3.6 - idx * 0.35);

      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + 3.7);
    });
  }

  // Sonido de corte afilado (Dismantle / Cleave) con barrido metálico y ruido
  function playSlashCut(intensity = 1.0) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;

    // 1. Estallido de aire cortado (ruido filtrado)
    const bufLen = Math.floor(c.sampleRate * 0.16);
    const buf = c.createBuffer(1, bufLen, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.28));
    }
    const noise = c.createBufferSource();
    noise.buffer = buf;

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600 + Math.random() * 2400, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    bp.Q.value = 3.2;

    const nGain = c.createGain();
    nGain.gain.setValueAtTime(0.28 * intensity, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    noise.connect(bp); bp.connect(nGain); nGain.connect(c.destination);
    noise.start(now);

    // 2. Filo metálico agudo
    const blade = c.createOscillator();
    const bGain = c.createGain();
    blade.type = 'sawtooth';
    blade.frequency.setValueAtTime(1900 + Math.random() * 900, now);
    blade.frequency.exponentialRampToValueAtTime(180, now + 0.11);
    bGain.gain.setValueAtTime(0.11 * intensity, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    blade.connect(bGain); bGain.connect(c.destination);
    blade.start(now); blade.stop(now + 0.13);
  }

  // Ráfaga continua de cortes demoníacos
  function playSlashBarrage(count = 14, intervalMs = 85) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        playSlashCut(0.65 + Math.random() * 0.55);
      }, i * intervalMs);
    }
  }

  // Zumbido maldito de fondo durante todo el Dominio
  let droneNodes = null;
  function startCursedDrone() {
    stopCursedDrone();
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const o1 = c.createOscillator();
    const o2 = c.createOscillator();
    const g = c.createGain();
    const lp = c.createBiquadFilter();

    o1.type = 'sawtooth'; o1.frequency.value = 46;
    o2.type = 'sine'; o2.frequency.value = 49.2; // Batimiento siniestro
    lp.type = 'lowpass'; lp.frequency.value = 140;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 1.0);

    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(c.destination);
    o1.start(now); o2.start(now);
    droneNodes = { o1, o2, g };
  }

  function stopCursedDrone() {
    if (!droneNodes || !ctx) return;
    const now = ctx.currentTime;
    try {
      droneNodes.g.gain.cancelScheduledValues(now);
      droneNodes.g.gain.linearRampToValueAtTime(0.0001, now + 0.6);
      droneNodes.o1.stop(now + 0.65);
      droneNodes.o2.stop(now + 0.65);
    } catch (_) {}
    droneNodes = null;
  }

  // Voz grave estilo Sukuna usando Web Speech API
  function speakSukuna(text, pitch = 0.35, rate = 0.72) {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'es-MX';
      u.pitch = pitch;
      u.rate = rate;
      u.volume = 1.0;
      const voices = window.speechSynthesis.getVoices() || [];
      const deepEs = voices.find(v => /es/i.test(v.lang) && /(male|jorge|diego|raul|pablo|google español)/i.test(v.name))
                  || voices.find(v => /es/i.test(v.lang));
      if (deepEs) u.voice = deepEs;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  return {
    playBlackoutDrop,
    playShrineBell,
    playSlashCut,
    playSlashBarrage,
    startCursedDrone,
    stopCursedDrone,
    speakSukuna
  };
})();