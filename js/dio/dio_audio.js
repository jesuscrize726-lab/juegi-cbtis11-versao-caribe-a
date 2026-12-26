// =================================================================================================
// CBTIS 011 — JEFE FINAL DIO [1/6]: MOTOR DE AUDIO JOJO PROCEDURAL (js/dio/dio_audio.js)
// =================================================================================================
window.DIO_AUDIO = (() => {
  let ctx = null;
  let themeInterval = null;
  let tickInterval = null;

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

  function volScale(kind = 'sfx') {
    if (typeof audio !== 'undefined' && audio) {
      if (audio.muted) return 0;
      const m = typeof audio.masterScale === 'number' ? audio.masterScale : 1;
      const s = kind === 'music'
        ? (typeof audio.musicScale === 'number' ? audio.musicScale : 0.7)
        : (typeof audio.sfxScale === 'number' ? audio.sfxScale : 1);
      return m * s;
    }
    return 1;
  }

  // 1. EFECTO ICÓNICO: "ZA WARUDO! TOKI WO TOMARE!" (Sub-bass dubstep + reloj desacelerando)
  function playTimeStop() {
    const c = ensureCtx();
    const vs = volScale('sfx');
    if (!c || vs <= 0.001) return;
    const now = c.currentTime;

    // A) Barrido de reloj/engranaje colapsando en frecuencia
    const warp = c.createOscillator();
    const warpSub = c.createOscillator();
    const warpGain = c.createGain();
    const filter = c.createBiquadFilter();

    warp.type = 'sawtooth';
    warpSub.type = 'sine';
    warp.frequency.setValueAtTime(520, now);
    warp.frequency.exponentialRampToValueAtTime(34, now + 1.05);
    warpSub.frequency.setValueAtTime(160, now);
    warpSub.frequency.exponentialRampToValueAtTime(22, now + 1.25);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(85, now + 1.15);
    filter.Q.value = 6.5;

    warpGain.gain.setValueAtTime(0.001, now);
    warpGain.gain.linearRampToValueAtTime(0.55 * vs, now + 0.06);
    warpGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);

    warp.connect(filter);
    warpSub.connect(filter);
    filter.connect(warpGain);
    warpGain.connect(c.destination);
    warp.start(now); warpSub.start(now);
    warp.stop(now + 1.5); warpSub.stop(now + 1.5);

    // B) Golpes de engranajes metálicos desacelerándose (BWWWWW-B-B-B-B...)
    const pulseTimes = [0.05, 0.14, 0.25, 0.39, 0.56, 0.78, 1.04];
    pulseTimes.forEach((pt, idx) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'triangle';
      const f = Math.max(40, 290 - idx * 36);
      o.frequency.setValueAtTime(f, now + pt);
      o.frequency.exponentialRampToValueAtTime(f * 0.45, now + pt + 0.14);
      g.gain.setValueAtTime(0.28 * vs, now + pt);
      g.gain.exponentialRampToValueAtTime(0.001, now + pt + 0.16);
      o.connect(g); g.connect(c.destination);
      o.start(now + pt); o.stop(now + pt + 0.17);
    });

    // C) Reverberación aguda cristalina al cerrarse la burbuja temporal
    const chime = c.createOscillator();
    const cg = c.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(1480, now + 0.02);
    chime.frequency.exponentialRampToValueAtTime(240, now + 0.95);
    cg.gain.setValueAtTime(0.18 * vs, now + 0.02);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    chime.connect(cg); cg.connect(c.destination);
    chime.start(now + 0.02); chime.stop(now + 1.05);
  }

  // 2. REANUDACIÓN DEL TIEMPO: "Toki wa ugokidasu..."
  function playTimeResume() {
    const c = ensureCtx();
    const vs = volScale('sfx');
    if (!c || vs <= 0.001) return;
    const now = c.currentTime;

    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(42, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.42);

    const hp = c.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(180, now);
    hp.frequency.exponentialRampToValueAtTime(2200, now + 0.42);
    hp.Q.value = 2.4;

    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.42 * vs, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

    osc.connect(hp); hp.connect(g); g.connect(c.destination);
    osc.start(now); osc.stop(now + 0.55);

    // Choque metálico final ("¡BING!")
    const snap = c.createOscillator();
    const sg = c.createGain();
    snap.type = 'sine';
    snap.frequency.setValueAtTime(980, now + 0.36);
    snap.frequency.exponentialRampToValueAtTime(420, now + 0.72);
    sg.gain.setValueAtTime(0.24 * vs, now + 0.36);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    snap.connect(sg); sg.connect(c.destination);
    snap.start(now + 0.36); snap.stop(now + 0.78);
  }

  // 3. TIC-TAC DEL RELOJ DURANTE EL TIEMPO DETENIDO
  function startClockTick() {
    stopClockTick();
    let alt = false;
    tickInterval = setInterval(() => {
      const c = ensureCtx();
      const vs = volScale('sfx');
      if (!c || vs <= 0.001) return;
      const now = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'square';
      o.frequency.value = alt ? 1120 : 880;
      alt = !alt;
      g.gain.setValueAtTime(0.11 * vs, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      o.connect(g); g.connect(c.destination);
      o.start(now); o.stop(now + 0.05);
    }, 520);
  }

  function stopClockTick() {
    if (tickInterval) {
      clearInterval(tickInterval);
      tickInterval = null;
    }
  }

  // 4. GOLPE DE PUÑO MUDA (THE WORLD)
  function playMudaPunch(heavy = false) {
    const c = ensureCtx();
    const vs = volScale('sfx');
    if (!c || vs <= 0.001) return;
    const now = c.currentTime;

    const punch = c.createOscillator();
    const pg = c.createGain();
    punch.type = heavy ? 'sawtooth' : 'triangle';
    punch.frequency.setValueAtTime(heavy ? 190 : 240 + Math.random() * 80, now);
    punch.frequency.exponentialRampToValueAtTime(34, now + (heavy ? 0.22 : 0.09));
    pg.gain.setValueAtTime((heavy ? 0.44 : 0.22) * vs, now);
    pg.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.24 : 0.1));
    punch.connect(pg); pg.connect(c.destination);
    punch.start(now); punch.stop(now + (heavy ? 0.26 : 0.11));

    // Estallido de aire
    const bufLen = Math.floor(c.sampleRate * 0.06);
    const buf = c.createBuffer(1, bufLen, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    const n = c.createBufferSource();
    n.buffer = buf;
    const ng = c.createGain();
    ng.gain.setValueAtTime((heavy ? 0.30 : 0.14) * vs, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    n.connect(ng); ng.connect(c.destination);
    n.start(now);
  }

  function playMudaBarrage(count = 16, intervalMs = 68) {
    for (let i = 0; i < count; i++) {
      setTimeout(() => playMudaPunch(i === count - 1), i * intervalMs);
    }
  }

  // 5. LANZAMIENTO DE CUCHILLOS (CHECKMATE)
  function playKnifeThrow(volley = false) {
    const c = ensureCtx();
    const vs = volScale('sfx');
    if (!c || vs <= 0.001) return;
    const reps = volley ? 5 : 1;
    for (let r = 0; r < reps; r++) {
      const t0 = c.currentTime + r * 0.035;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(2400 + Math.random() * 1100, t0);
      o.frequency.exponentialRampToValueAtTime(520, t0 + 0.09);
      g.gain.setValueAtTime(0.11 * vs, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + 0.11);
    }
  }

  // 6. SPACE RIPPER STINGY EYES (RAYOS OCULARES VAMPÍRICOS)
  function playEyeBeam() {
    const c = ensureCtx();
    const vs = volScale('sfx');
    if (!c || vs <= 0.001) return;
    const now = c.currentTime;

    const o1 = c.createOscillator();
    const o2 = c.createOscillator();
    const g = c.createGain();
    o1.type = 'sawtooth';
    o2.type = 'square';
    o1.frequency.setValueAtTime(1240, now);
    o1.frequency.exponentialRampToValueAtTime(340, now + 0.85);
    o2.frequency.setValueAtTime(1252, now);
    o2.frequency.exponentialRampToValueAtTime(310, now + 0.85);

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.Q.value = 1.8;

    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.28 * vs, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

    o1.connect(bp); o2.connect(bp); bp.connect(g); g.connect(c.destination);
    o1.start(now); o2.start(now);
    o1.stop(now + 0.92); o2.stop(now + 0.92);
  }

  // 7. ROADA ROLLA DA!! (IMPACTO COLOSAL DE APLANADORA + EXPLOSIÓN)
  function playRoadRollerImpact(explosion = false) {
    const c = ensureCtx();
    const vs = volScale('sfx');
    if (!c || vs <= 0.001) return;
    const now = c.currentTime;

    // Impacto metálico pesado
    const sub = c.createOscillator();
    const sg = c.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(explosion ? 135 : 95, now);
    sub.frequency.exponentialRampToValueAtTime(18, now + (explosion ? 1.4 : 0.75));
    sg.gain.setValueAtTime((explosion ? 0.65 : 0.5) * vs, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + (explosion ? 1.5 : 0.8));
    sub.connect(sg); sg.connect(c.destination);
    sub.start(now); sub.stop(now + (explosion ? 1.55 : 0.85));

    // Choque metálico disonante
    [142, 211, 319, 467].forEach((freq, idx) => {
      const m = c.createOscillator();
      const mg = c.createGain();
      m.type = 'sawtooth';
      m.frequency.setValueAtTime(freq, now);
      m.frequency.exponentialRampToValueAtTime(freq * 0.52, now + 0.65);
      mg.gain.setValueAtTime((0.14 / (idx + 1)) * vs, now);
      mg.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      m.connect(mg); mg.connect(c.destination);
      m.start(now); m.stop(now + 0.72);
    });
  }

  // 8. ACORDE MENACING ("ゴゴゴゴ") DE ÓRGANO VAMPÍRICO
  function playMenacingChord() {
    const c = ensureCtx();
    const vs = volScale('sfx');
    if (!c || vs <= 0.001) return;
    const now = c.currentTime;
    // Acorde menor tenso con tritono (D2, A2, F3, G#3)
    [73.42, 110.0, 174.61, 207.65].forEach((f, idx) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = idx < 2 ? 'sawtooth' : 'triangle';
      o.frequency.value = f;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 620;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11 * vs, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
      o.connect(lp); lp.connect(g); g.connect(c.destination);
      o.start(now); o.stop(now + 2.3);
    });
  }

  // 9. TEMA DE COMBATE DARK BRASS & SYNTH (ESTILO STARDUST CRUSADERS)
  function startDioTheme(phase = 1) {
    stopDioTheme();
    const riff = [146.83, 146.83, 174.61, 164.81, 146.83, 130.81, 146.83, 207.65,
                  146.83, 146.83, 220.00, 207.65, 174.61, 164.81, 130.81, 110.00];
    let step = 0;
    const stepMs = phase >= 4 ? 175 : (phase >= 2 ? 205 : 230);

    themeInterval = setInterval(() => {
      if (typeof window.DIO_AI !== 'undefined' && window.DIO_AI.isTimeStopped()) return;
      const c = ensureCtx();
      const vs = volScale('music');
      if (!c || vs <= 0.001) return;
      const now = c.currentTime;
      const freq = riff[step % riff.length];
      step++;

      const bass = c.createOscillator();
      const bg = c.createGain();
      const lp = c.createBiquadFilter();
      bass.type = 'sawtooth';
      bass.frequency.value = freq * 0.5;
      lp.type = 'lowpass';
      lp.frequency.value = phase >= 4 ? 950 : 540;
      bg.gain.setValueAtTime(0.09 * vs, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + (stepMs / 1000) * 0.92);
      bass.connect(lp); lp.connect(bg); bg.connect(c.destination);
      bass.start(now); bass.stop(now + (stepMs / 1000));

      // Brass/Lead en tiempos fuertes
      if (step % 2 === 1) {
        const lead = c.createOscillator();
        const lg = c.createGain();
        lead.type = 'square';
        lead.frequency.value = freq * (phase >= 3 ? 2 : 1);
        lg.gain.setValueAtTime(0.045 * vs, now);
        lg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        lead.connect(lp);
        lead.connect(lg); lg.connect(c.destination);
        lead.start(now); lead.stop(now + 0.18);
      }
    }, stepMs);
  }

  function stopDioTheme() {
    if (themeInterval) {
      clearInterval(themeInterval);
      themeInterval = null;
    }
  }

  // 10. VOZ TEATRAL DE DIO (Web Speech API)
  function speakDio(text, pitch = 0.52, rate = 0.92) {
    if (!('speechSynthesis' in window)) return;
    if (typeof audio !== 'undefined' && audio && audio.muted) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'es-MX';
      u.pitch = pitch;
      u.rate = rate;
      u.volume = 1.0;
      const voices = window.speechSynthesis.getVoices() || [];
      const v = voices.find(x => /es/i.test(x.lang) && /(male|jorge|diego|raul|pablo)/i.test(x.name))
             || voices.find(x => /es/i.test(x.lang));
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  return {
    playTimeStop,
    playTimeResume,
    startClockTick,
    stopClockTick,
    playMudaPunch,
    playMudaBarrage,
    playKnifeThrow,
    playEyeBeam,
    playRoadRollerImpact,
    playMenacingChord,
    startDioTheme,
    stopDioTheme,
    speakDio
  };
})();