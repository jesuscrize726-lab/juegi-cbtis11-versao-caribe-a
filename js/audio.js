// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/AUDIO.JS (EDICIÓN UNIFICADA v8) — PARTE 1 DE 4
// =================================================================================================
// Incluye:
//  [1] Motor CaosAudio v8 con buses Web Audio (master/music/sfx/ambient/voice + DynamicsCompressor)
//  [2] Propiedades reactivas masterScale / musicScale / sfxScale / muted sincronizadas con index.html v8
//  [3] Cola/throttle anti-saturación de SFX + Buffers de ruido cacheados (cero churn de memoria)
//  [4] 15 pistas musicales procedurales con crossfade suave + 9 ambientes por dimensión y clima
//  [5] Sintetizador vocal anime por formantes + voces de los 8 jefes + foley completo de juego
// =================================================================================================

class CaosAudio {
  constructor() {
    this.ctx = null;
    this.compressor = null;
    this.masterGain = null;
    this.musicGain = null;
    this.musicFadeGain = null;
    this.sfxGain = null;
    this.ambientGain = null;
    this.voiceGain = null;

    this._muted = false;
    this._masterScale = 1.0;
    this._musicScale = 0.85;
    this._sfxScale = 1.0;
    this._ambientScale = 0.65;

    this.mode = 'chill';
    this.autoMusic = true;
    this.step = 0;
    this.timer = null;
    this._crossfadeTimer = null;
    this._thunderTimer = null;
    this._ambientFadeTimer = null;
    this.ambientKey = null;
    this.ambientNodes = null;
    this.flowRank = 0;

    this.maxVoices = 24;
    this.activeVoices = 0;
    this._sfxCooldowns = Object.create(null);
    this._noiseCache = Object.create(null);
    this._dripTimer = 0;
    this._crackleTimer = 0;
    this._lastAutoEnvCheck = 0;

    this.labels = {
      chill: 'Exploración Chill (Lo-Fi Sonora)',
      stealth: 'Operación Mochila / Sigilo',
      alert: '¡PERSECUCIÓN DE MOTO MOTO!',
      chase: '🏁 FUGA V8: ALFREDO EGUIARTE',
      boss: 'COMBATE ÉPICO (QTE)',
      titan: '⚡🔥 FASE FINAL: DESPERTAR TITÁN',
      fire: '¡ALARMA DE INCENDIO EN LAB 102!',
      hell: '🔥 EL INFRAMUNDO DEL 011',
      moon: '🌕 BASE LUNAR: BAJA GRAVEDAD',
      tunnel: '⛏️ TÚNEL DE LOS HOMBRES TOPO',
      centro: '🏛️ EL CENTRO: PLAZA ZARAGOZA',
      ufo: '🛸 INVASIÓN / RITUAL CÓSMICO',
      sans: '💀 SALA DEL JUICIO (EL CALACA)',
      psycho: '🧠 SERVIDOR CORRUPTO (999 MS)',
      victory: '🏆 Leyendas del CBTIS 011'
    };

    this._ambientPresets = {
      campus_day: { type: 'pink', filter: 'lowpass', freq: 420, q: 0.7, vol: 0.042, lfoHz: 0.14, lfoDepth: 110 },
      heatwave: { type: 'pink', filter: 'bandpass', freq: 640, q: 1.4, vol: 0.048, lfoHz: 0.22, lfoDepth: 180, cicada: true },
      rain: { type: 'white', filter: 'bandpass', freq: 1450, q: 0.65, vol: 0.075, lfoHz: 0.18, lfoDepth: 240, subRain: true },
      storm: { type: 'white', filter: 'bandpass', freq: 1200, q: 0.55, vol: 0.105, lfoHz: 0.28, lfoDepth: 340, subRain: true, thunder: true },
      night: { type: 'pink', filter: 'lowpass', freq: 290, q: 0.8, vol: 0.032, lfoHz: 0.09, lfoDepth: 65, crickets: true },
      hell: { type: 'brown', filter: 'lowpass', freq: 155, q: 1.2, vol: 0.11, lfoHz: 0.16, lfoDepth: 48, lava: true },
      moon: { type: 'brown', filter: 'lowpass', freq: 110, q: 1.8, vol: 0.055, lfoHz: 0.07, lfoDepth: 35, cosmicHum: true },
      tunnel: { type: 'brown', filter: 'lowpass', freq: 195, q: 1.4, vol: 0.078, lfoHz: 0.11, lfoDepth: 55, drips: true },
      centro: { type: 'pink', filter: 'bandpass', freq: 380, q: 0.8, vol: 0.04, lfoHz: 0.13, lfoDepth: 95 }
    };
  }

  get muted() { return this._muted; }
  set muted(v) {
    const next = Boolean(v);
    this._muted = next;
    if (document && document.body) {
      document.body.classList.toggle('audio-muted', next);
    }
    this.applyMixGains(0.03);
  }

  get masterScale() { return this._masterScale; }
  set masterScale(v) {
    this._masterScale = this._clampScale(v, 1.0);
    this.applyMixGains(0.04);
  }

  get musicScale() { return this._musicScale; }
  set musicScale(v) {
    this._musicScale = this._clampScale(v, 0.85);
    this.applyMixGains(0.04);
  }

  get sfxScale() { return this._sfxScale; }
  set sfxScale(v) {
    this._sfxScale = this._clampScale(v, 1.0);
    this.applyMixGains(0.04);
  }

  get ambientScale() { return this._ambientScale; }
  set ambientScale(v) {
    this._ambientScale = this._clampScale(v, 0.65);
    this.applyMixGains(0.05);
  }

  _clampScale(val, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(0, Math.min(1.5, n));
  }

  _syncInitialSettingsFromUI() {
    try {
      if (window.UIController && typeof window.UIController.getSettings === 'function') {
        const s = window.UIController.getSettings();
        if (s) {
          if (typeof s.masterVol === 'number') this._masterScale = this._clampScale(s.masterVol > 1 ? s.masterVol / 100 : s.masterVol, this._masterScale);
          if (typeof s.musicVol === 'number') this._musicScale = this._clampScale(s.musicVol > 1 ? s.musicVol / 100 : s.musicVol, this._musicScale);
          if (typeof s.sfxVol === 'number') this._sfxScale = this._clampScale(s.sfxVol > 1 ? s.sfxVol / 100 : s.sfxVol, this._sfxScale);
          if (typeof s.muted === 'boolean') this._muted = s.muted;
        }
      }
    } catch (_) {}
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        this.ctx = new AC();
      } catch (_) {
        return false;
      }
      this._syncInitialSettingsFromUI();
      this._buildAudioGraph();
      this._buildNoiseCache();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.timer) this.loop();
    this.applyMixGains(0.02);
    return true;
  }

  _buildAudioGraph() {
    const ctx = this.ctx;
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.setValueAtTime(-12, ctx.currentTime);
    this.compressor.knee.setValueAtTime(18, ctx.currentTime);
    this.compressor.ratio.setValueAtTime(6, ctx.currentTime);
    this.compressor.attack.setValueAtTime(0.005, ctx.currentTime);
    this.compressor.release.setValueAtTime(0.16, ctx.currentTime);

    this.masterGain = ctx.createGain();
    this.musicGain = ctx.createGain();
    this.musicFadeGain = ctx.createGain();
    this.sfxGain = ctx.createGain();
    this.ambientGain = ctx.createGain();
    this.voiceGain = ctx.createGain();

    this.musicFadeGain.gain.setValueAtTime(1.0, ctx.currentTime);
    this.musicFadeGain.connect(this.musicGain);
    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.ambientGain.connect(this.masterGain);
    this.voiceGain.connect(this.masterGain);
    this.masterGain.connect(this.compressor);
    this.compressor.connect(ctx.destination);
  }

  _buildNoiseCache() {
    const ctx = this.ctx;
    const len = Math.max(4096, Math.floor(ctx.sampleRate * 2.0));

    // Ruido blanco
    const white = ctx.createBuffer(1, len, ctx.sampleRate);
    const wd = white.getChannelData(0);
    for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
    this._noiseCache.white = white;

    // Ruido rosa (Paul Kellet)
    const pink = ctx.createBuffer(1, len, ctx.sampleRate);
    const pd = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
    this._noiseCache.pink = pink;

    // Ruido café / grave para viento seco, lava y túneles
    const brown = ctx.createBuffer(1, len, ctx.sampleRate);
    const bd = brown.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      bd[i] = last * 3.1;
    }
    this._noiseCache.brown = brown;
  }

  _getBus(channel = 'sfx') {
    if (!this.ctx) return null;
    if (channel === 'music') return this.musicFadeGain || this.musicGain || this.ctx.destination;
    if (channel === 'ambient') return this.ambientGain || this.ctx.destination;
    if (channel === 'voice') return this.voiceGain || this.sfxGain || this.ctx.destination;
    return this.sfxGain || this.ctx.destination;
  }

  _isChannelSilent(channel = 'sfx') {
    if (this._muted || this._masterScale <= 0.001) return true;
    if (channel === 'music') return this._musicScale <= 0.001;
    if (channel === 'ambient') return (this._musicScale * this._ambientScale) <= 0.001;
    return this._sfxScale <= 0.001;
  }

  applyMixGains(rampSec = 0.04) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const tEnd = now + Math.max(0.01, rampSec);
    const masterTarget = this._muted ? 0.0001 : Math.max(0.0001, this._masterScale);
    const musicTarget = Math.max(0.0001, this._musicScale);
    const sfxTarget = Math.max(0.0001, this._sfxScale);
    const ambTarget = Math.max(0.0001, this._ambientScale * Math.max(0.2, this._musicScale));

    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.cancelScheduledValues(now);
      this.voiceGain.gain.cancelScheduledValues(now);

      this.masterGain.gain.setTargetAtTime(masterTarget, now, Math.max(0.008, rampSec * 0.45));
      this.musicGain.gain.setTargetAtTime(musicTarget, now, Math.max(0.008, rampSec * 0.45));
      this.sfxGain.gain.setTargetAtTime(sfxTarget, now, Math.max(0.008, rampSec * 0.45));
      this.voiceGain.gain.setTargetAtTime(sfxTarget, now, Math.max(0.008, rampSec * 0.45));
      this.ambientGain.gain.setTargetAtTime(ambTarget, now, Math.max(0.015, rampSec * 0.6));
      void tEnd;
    } catch (_) {}
  }

  toggleMute() {
    this.muted = !this._muted;
    return this._muted;
  }

  setMix({ master, music, sfx, ambient, muted } = {}) {
    if (typeof master === 'number') this._masterScale = this._clampScale(master, this._masterScale);
    if (typeof music === 'number') this._musicScale = this._clampScale(music, this._musicScale);
    if (typeof sfx === 'number') this._sfxScale = this._clampScale(sfx, this._sfxScale);
    if (typeof ambient === 'number') this._ambientScale = this._clampScale(ambient, this._ambientScale);
    if (typeof muted === 'boolean') this.muted = muted;
    else this.applyMixGains(0.04);
  }

  _canPlay(key, minGapMs = 55) {
    const now = performance.now ? performance.now() : Date.now();
    const prev = this._sfxCooldowns[key] || 0;
    if (now - prev < minGapMs) return false;
    this._sfxCooldowns[key] = now;
    return true;
  }

  setMode(m, immediate = false) {
    const next = this.labels[m] ? m : 'chill';
    const el = document.getElementById('hud-track');
    if (this.mode === next) {
      if (el) el.textContent = this.labels[next];
      return;
    }

    if (this._crossfadeTimer) {
      clearTimeout(this._crossfadeTimer);
      this._crossfadeTimer = null;
    }

    const applySwitch = () => {
      this.mode = next;
      this.step = 0;
      if (el) el.textContent = this.labels[next] || next;
      if (this.ctx && this.musicFadeGain) {
        const now = this.ctx.currentTime;
        this.musicFadeGain.gain.cancelScheduledValues(now);
        this.musicFadeGain.gain.setTargetAtTime(1.0, now, 0.14);
      }
    };

    if (immediate || !this.ctx || !this.musicFadeGain || this.ctx.state !== 'running') {
      applySwitch();
      return;
    }

    const now = this.ctx.currentTime;
    this.musicFadeGain.gain.cancelScheduledValues(now);
    this.musicFadeGain.gain.setTargetAtTime(0.0001, now, 0.08);
    this._crossfadeTimer = setTimeout(applySwitch, 240);
  }

  // ==================== AMBIENTES PROCEDURALES POR DIMENSIÓN Y CLIMA ====================
  setAmbient(envKey) {
    if (!envKey || !this._ambientPresets[envKey]) return;
    if (this.ambientKey === envKey && this.ambientNodes) return;
    this.ambientKey = envKey;
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._rebuildAmbientBed(envKey);
  }

  _stopAmbientBed() {
    if (this._ambientFadeTimer) {
      clearTimeout(this._ambientFadeTimer);
      this._ambientFadeTimer = null;
    }
    const old = this.ambientNodes;
    this.ambientNodes = null;
    if (!old || !this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      old.bedGain.gain.cancelScheduledValues(now);
      old.bedGain.gain.setTargetAtTime(0.0001, now, 0.15);
    } catch (_) {}
    this._ambientFadeTimer = setTimeout(() => {
      old.sources.forEach(s => { try { s.stop(); s.disconnect(); } catch (_) {} });
      old.extras.forEach(n => { try { n.disconnect(); } catch (_) {} });
    }, 600);
  }

  _rebuildAmbientBed(envKey) {
    this._stopAmbientBed();
    const preset = this._ambientPresets[envKey];
    if (!preset || !this.ctx || !this._noiseCache[preset.type]) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, now);
    bedGain.gain.setTargetAtTime(preset.vol, now, 0.45);
    bedGain.connect(this._getBus('ambient'));

    const src = ctx.createBufferSource();
    src.buffer = this._noiseCache[preset.type];
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = preset.filter;
    filter.frequency.setValueAtTime(preset.freq, now);
    filter.Q.setValueAtTime(preset.q, now);

    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.setValueAtTime(preset.lfoHz, now);
    lfoG.gain.setValueAtTime(preset.lfoDepth, now);
    lfo.connect(lfoG);
    lfoG.connect(filter.frequency);

    src.connect(filter);
    filter.connect(bedGain);

    const sources = [src, lfo];
    const extras = [filter, lfoG, bedGain];

    if (preset.subRain) {
      const lowSrc = ctx.createBufferSource();
      lowSrc.buffer = this._noiseCache.brown;
      lowSrc.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(320, now);
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0.45, now);
      lowSrc.connect(lp);
      lp.connect(lg);
      lg.connect(bedGain);
      lowSrc.start(now);
      sources.push(lowSrc);
      extras.push(lp, lg);
    }

    if (preset.cosmicHum) {
      [55, 82.41].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const og = ctx.createGain();
        o.type = idx === 0 ? 'sine' : 'triangle';
        o.frequency.setValueAtTime(f, now);
        og.gain.setValueAtTime(idx === 0 ? 0.24 : 0.12, now);
        o.connect(og);
        og.connect(bedGain);
        o.start(now);
        sources.push(o);
        extras.push(og);
      });
    }

    src.start(now);
    lfo.start(now);
    this.ambientNodes = { envKey, bedGain, sources, extras, preset };
  }

  tickAmbientDetails(dt) {
    if (!this.ambientNodes || this._isChannelSilent('ambient') || !this.ctx || this.ctx.state !== 'running') return;
    const p = this.ambientNodes.preset;
    this._dripTimer -= dt;
    this._crackleTimer -= dt;

    if (p.thunder && this._dripTimer <= 0) {
      this._dripTimer = 6 + Math.random() * 10;
      if (Math.random() < 0.7) this.playThunder(0.4 + Math.random() * 0.5);
    } else if (p.drips && this._dripTimer <= 0) {
      this._dripTimer = 1.4 + Math.random() * 3.1;
      this.playDrip();
    } else if (p.crickets && this._dripTimer <= 0) {
      this._dripTimer = 0.9 + Math.random() * 1.4;
      const base = 3650 + Math.random() * 320;
      this.tone(base, base + 90, 0.045, 'sine', 0.011, 0, 'ambient');
      this.tone(base, base + 90, 0.045, 'sine', 0.010, 0.075, 'ambient');
    } else if (p.cicada && this._dripTimer <= 0) {
      this._dripTimer = 2.6 + Math.random() * 2.5;
      this.noiseBurst(0.65, 4400 + Math.random() * 400, 6.0, 0.014, 0, 'ambient', 'bandpass', 4100, 'white');
    }

    if (p.lava && this._crackleTimer <= 0) {
      this._crackleTimer = 0.8 + Math.random() * 2.0;
      this.noiseBurst(0.14, 900 + Math.random() * 900, 2.5, 0.032, 0, 'ambient', 'bandpass', 420, 'white');
      this.tone(92 + Math.random() * 28, 38, 0.24, 'triangle', 0.03, 0, 'ambient');
    }
  }

  resolveEnvironmentFromState() {
    if (typeof state === 'undefined') return { music: 'chill', ambient: 'campus_day' };
    if (state.inHell) return { music: 'hell', ambient: 'hell' };
    if (state.inMoon) return { music: 'moon', ambient: 'moon' };
    if (state.inTunnel) return { music: 'tunnel', ambient: 'tunnel' };

    const activeBossMusic = this._detectActiveBossMusic();
    if (activeBossMusic) {
      const w = (state.currentWeather || 'day');
      const amb = w === 'storm' ? 'storm' : (w === 'rain' ? 'rain' : (w === 'heatwave' ? 'heatwave' : (w === 'night' ? 'night' : 'campus_day')));
      return { music: activeBossMusic, ambient: amb };
    }

    if (state.explosionActive) return { music: 'fire', ambient: 'hell' };
    if (state.carChaseActive) return { music: 'chase', ambient: 'campus_day' };
    if (typeof prefecto !== 'undefined' && prefecto && prefecto.susp > 65) return { music: 'alert', ambient: 'campus_day' };
    if (state.backpackOpActive || (typeof prefecto !== 'undefined' && prefecto && prefecto.susp > 28)) return { music: 'stealth', ambient: 'campus_day' };
    if (state.inCentro) return { music: 'centro', ambient: 'centro' };

    const w = state.currentWeather || (document.body.className.match(/weather-(\w+)/) || [])[1] || 'day';
    if (w === 'storm') return { music: 'chill', ambient: 'storm' };
    if (w === 'rain') return { music: 'chill', ambient: 'rain' };
    if (w === 'heatwave') return { music: 'chill', ambient: 'heatwave' };
    if (w === 'night') return { music: 'chill', ambient: 'night' };
    return { music: 'chill', ambient: 'campus_day' };
  }

  _detectActiveBossMusic() {
    if (document.body && document.body.classList.contains('boss-titan')) return 'titan';
    if (typeof sansBoss !== 'undefined' && sansBoss && sansBoss.active) return 'sans';
    if (typeof psychoAlonso !== 'undefined' && psychoAlonso && psychoAlonso.active) return 'psycho';
    if (typeof state !== 'undefined' && state.ufoActive) return 'ufo';
    if ((typeof bully !== 'undefined' && bully && bully.active) ||
        (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.active) ||
        (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) ||
        (typeof moleBoss !== 'undefined' && moleBoss && moleBoss.active) ||
        (typeof lunarBoss !== 'undefined' && lunarBoss && lunarBoss.active)) return 'boss';
    return null;
  }

  syncEnvironment(dt = 0.016) {
    this.tickAmbientDetails(dt);
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._lastAutoEnvCheck += dt;
    if (this._lastAutoEnvCheck < 0.75) return;
    this._lastAutoEnvCheck = 0;

    const target = this.resolveEnvironmentFromState();
    this.setAmbient(target.ambient);
    if (this.autoMusic && !(typeof cine !== 'undefined' && cine.active)) {
      this.setMode(target.music);
    }
  }

  // ==================== PRIMITIVAS SINTÉTICAS (CON CONTROL DE BUSES Y ANTI-SATURACIÓN) ====================
  tone(f1, f2, dur, type = 'sine', vol = 0.06, delay = 0, channel = 'sfx', opts = null) {
    if (!this.ctx || this.ctx.state !== 'running' || this._isChannelSilent(channel)) return;
    const priority = Boolean(opts && opts.priority);
    if (channel === 'sfx' && !priority && this.activeVoices >= this.maxVoices) return;

    const safeDur = Math.max(0.018, Number(dur) || 0.1);
    const safeVol = Math.max(0.0002, Math.min(0.45, Number(vol) || 0.05));
    const startF = Math.max(20, Number(f1) || 220);
    const endF = Math.max(20, Number(f2) || startF);
    const now = this.ctx.currentTime + Math.max(0, Number(delay) || 0);

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startF, now);
    if (Math.abs(endF - startF) > 0.5) {
      osc.frequency.exponentialRampToValueAtTime(endF, now + safeDur);
    }

    const attack = Math.min(0.04, (opts && opts.attack) || 0.014);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(safeVol, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

    osc.connect(g);
    g.connect(this._getBus(channel));

    this.activeVoices++;
    osc.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try { osc.disconnect(); g.disconnect(); } catch (_) {}
    };

    try {
      osc.start(now);
      osc.stop(now + safeDur + 0.03);
    } catch (_) {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }
  }

  noiseBurst(dur = 0.6, freq = 600, q = 1.2, vol = 0.12, delay = 0, channel = 'sfx', filterType = 'bandpass', freqEnd = null, noiseType = 'white') {
    if (!this.ctx || this.ctx.state !== 'running' || this._isChannelSilent(channel)) return;
    if (channel === 'sfx' && this.activeVoices >= this.maxVoices + 4) return;
    const buf = this._noiseCache[noiseType] || this._noiseCache.white;
    if (!buf) return;

    const safeDur = Math.max(0.02, Number(dur) || 0.3);
    const safeVol = Math.max(0.0002, Math.min(0.5, Number(vol) || 0.1));
    const startFreq = Math.max(40, Number(freq) || 600);
    const endFreq = Math.max(40, Number(freqEnd != null ? freqEnd : startFreq * 0.35));
    const now = this.ctx.currentTime + Math.max(0, Number(delay) || 0);

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = safeDur > 1.75;

    const filt = this.ctx.createBiquadFilter();
    filt.type = filterType;
    filt.frequency.setValueAtTime(startFreq, now);
    filt.frequency.exponentialRampToValueAtTime(endFreq, now + safeDur);
    filt.Q.setValueAtTime(Math.max(0.2, Number(q) || 1.2), now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(safeVol, now + Math.min(0.04, safeDur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

    src.connect(filt);
    filt.connect(g);
    g.connect(this._getBus(channel));

    const offset = Math.random() * Math.max(0.05, buf.duration - Math.min(buf.duration - 0.05, safeDur));
    this.activeVoices++;
    src.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try { src.disconnect(); filt.disconnect(); g.disconnect(); } catch (_) {}
    };

    try {
      src.start(now, src.loop ? 0 : offset);
      src.stop(now + safeDur + 0.03);
    } catch (_) {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }
  }

  // ==================== SINTETIZADOR VOCAL ANIME POR FORMANTES ====================
  playAnimeVowel(vowel, pitchHz, dur, delay = 0, vol = 0.13, opts = null) {
    if (!this.ctx || this.ctx.state !== 'running' || this._isChannelSilent('voice')) return;
    const table = {
      A: [730, 1180, 2550],
      E: [530, 1840, 2480],
      I: [310, 2280, 2960],
      O: [570, 840, 2410],
      U: [340, 720, 2250]
    };
    const fStart = table[vowel] || table.A;
    const fEnd = (opts && opts.vowelEnd && table[opts.vowelEnd]) ? table[opts.vowelEnd] : fStart;

    const safeDur = Math.max(0.08, Number(dur) || 0.35);
    const p0 = Math.max(60, Number(pitchHz) || 220);
    const p1 = Math.max(55, Number((opts && opts.pitchEnd) || p0 * 1.08));
    const vibHz = (opts && opts.vibHz) || 6.4;
    const vibAmt = (opts && opts.vibAmt) || p0 * 0.028;
    const safeVol = Math.max(0.0005, Math.min(0.35, Number(vol) || 0.13));
    const now = this.ctx.currentTime + Math.max(0, Number(delay) || 0);

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(p0, now);
    osc2.frequency.setValueAtTime(p0 * 1.007, now);
    osc1.frequency.exponentialRampToValueAtTime(p1, now + safeDur * 0.78);
    osc2.frequency.exponentialRampToValueAtTime(p1 * 1.009, now + safeDur * 0.78);

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.setValueAtTime(vibHz, now);
    lfoGain.gain.setValueAtTime(vibAmt, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    const vGain = this.ctx.createGain();
    vGain.gain.setValueAtTime(0.0001, now);
    vGain.gain.linearRampToValueAtTime(safeVol, now + 0.04);
    vGain.gain.setValueAtTime(safeVol * 0.92, now + safeDur * 0.78);
    vGain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

    const filters = [];
    fStart.forEach((fHz, idx) => {
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(fHz, now);
      if (fEnd[idx] !== fHz) bp.frequency.linearRampToValueAtTime(fEnd[idx], now + safeDur * 0.7);
      bp.Q.setValueAtTime(idx === 0 ? 5.0 : (idx === 1 ? 6.5 : 8.0), now);
      const fg = this.ctx.createGain();
      fg.gain.setValueAtTime(idx === 0 ? 1.0 : (idx === 1 ? 0.65 : 0.35), now);
      osc1.connect(bp);
      osc2.connect(bp);
      bp.connect(fg);
      fg.connect(vGain);
      filters.push(bp, fg);
    });

    vGain.connect(this._getBus('voice'));
    this.activeVoices++;
    osc1.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        osc1.disconnect(); osc2.disconnect(); lfo.disconnect(); lfoGain.disconnect();
        filters.forEach(n => n.disconnect());
        vGain.disconnect();
      } catch (_) {}
    };

    try {
      osc1.start(now); osc2.start(now); lfo.start(now);
      osc1.stop(now + safeDur + 0.05); osc2.stop(now + safeDur + 0.05); lfo.stop(now + safeDur + 0.05);
    } catch (_) {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }
  }

  playKamehamehaVocalCharge() {
    this.init();
    this.playAnimeVowel('A', 210, 0.42, 0.12, 0.14);
    this.playAnimeVowel('E', 232, 0.45, 0.72, 0.15);
    this.playAnimeVowel('A', 262, 0.48, 1.35, 0.16);
    this.playAnimeVowel('E', 298, 0.54, 1.98, 0.18);
    this.tone(130, 520, 2.6, 'sine', 0.065, 0.05, 'sfx', { priority: true });
    this.tone(260, 1040, 2.5, 'triangle', 0.045, 0.15, 'sfx', { priority: true });
    this.noiseBurst(2.5, 900, 2.4, 0.055, 0.1, 'sfx', 'bandpass', 2200, 'pink');
  }

  playKamehamehaVocalBlast() {
    this.init();
    this.playAnimeVowel('A', 355, 1.75, 0.02, 0.22, { pitchEnd: 315 });
    this.playAnimeVowel('A', 178, 1.65, 0.04, 0.14, { pitchEnd: 156 });
    this.tone(110, 38, 2.4, 'sawtooth', 0.16, 0, 'sfx', { priority: true });
    this.tone(220, 72, 2.2, 'square', 0.10, 0.03, 'sfx', { priority: true });
    this.tone(920, 240, 1.9, 'sawtooth', 0.08, 0.06, 'sfx', { priority: true });
    this.noiseBurst(2.4, 1200, 0.85, 0.18, 0, 'sfx', 'bandpass', 320, 'white');
  }

  playGenkidamaCharge() {
    this.init();
    [220, 277.2, 329.6, 440, 554.4, 659.2].forEach((f, i) => {
      this.tone(f, f * 1.12, 2.6, 'sine', 0.04, i * 0.18, 'sfx', { priority: true });
      this.tone(f * 0.5, f * 0.55, 2.4, 'triangle', 0.035, i * 0.18, 'sfx', { priority: true });
    });
    this.playAnimeVowel('E', 220, 0.5, 0.55, 0.12);
    this.playAnimeVowel('I', 255, 0.5, 1.35, 0.13);
    this.playAnimeVowel('A', 295, 0.7, 2.15, 0.15, { vowelEnd: 'O' });
    this.noiseBurst(3.2, 520, 1.8, 0.065, 0.1, 'sfx', 'bandpass', 1500, 'pink');
  }

  playGenkidamaImpact() {
    this.init();
    this.playAnimeVowel('A', 385, 1.65, 0.02, 0.22, { pitchEnd: 330 });
    this.tone(82, 20, 2.8, 'sawtooth', 0.18, 0, 'sfx', { priority: true });
    this.tone(164, 34, 2.5, 'square', 0.12, 0.04, 'sfx', { priority: true });
    this.tone(48, 18, 3.0, 'sine', 0.20, 0.02, 'sfx', { priority: true });
    this.noiseBurst(2.9, 850, 0.65, 0.22, 0, 'sfx', 'lowpass', 140, 'brown');
    [523, 659, 784, 1046, 1568].forEach((f, i) => {
      this.tone(f, f * 0.7, 1.1, 'triangle', 0.06, 0.15 + i * 0.06, 'sfx', { priority: true });
    });
  }

  playTitanTransform() {
    this.init();
    this.tone(72, 26, 1.4, 'sawtooth', 0.16, 0, 'sfx', { priority: true });
    this.tone(144, 52, 1.3, 'square', 0.11, 0.05, 'sfx', { priority: true });
    this.tone(360, 960, 0.9, 'sawtooth', 0.08, 0.22, 'sfx', { priority: true });
    this.noiseBurst(1.35, 720, 1.1, 0.15, 0.1, 'sfx', 'bandpass', 240, 'pink');
  }

  playFerCry() {
    this.init();
    [420, 390, 350, 370, 310, 280].forEach((f, i) => {
      this.tone(f, f * 0.84, 0.22, 'triangle', 0.07, i * 0.28, 'voice', { priority: true });
      this.tone(f * 0.5, f * 0.44, 0.20, 'sine', 0.045, i * 0.28 + 0.04, 'voice', { priority: true });
    });
  }

  playGammaRoar() {
    this.init();
    this.playAnimeVowel('O', 96, 1.1, 0.0, 0.22, { vowelEnd: 'A', pitchEnd: 68, vibHz: 14, vibAmt: 8 });
    this.tone(82, 34, 1.2, 'sawtooth', 0.16, 0, 'sfx', { priority: true });
    this.noiseBurst(1.1, 480, 0.8, 0.18, 0, 'sfx', 'lowpass', 120, 'brown');
  }

  playBossVoice(bossKey) {
    if (!this._canPlay('bv_' + bossKey, 280)) return;
    switch (bossKey) {
      case 'fer': this.playAnimeVowel('E', 175, 0.28, 0, 0.11, { vowelEnd: 'A', pitchEnd: 148 }); break;
      case 'hulk': this.playAnimeVowel('O', 86, 0.55, 0, 0.15, { vowelEnd: 'A', pitchEnd: 64, vibHz: 13, vibAmt: 7 }); break;
      case 'electro': this.playTeslaZap(); this.playAnimeVowel('I', 280, 0.24, 0.04, 0.10, { pitchEnd: 390 }); break;
      case 'demon': this.playAnimeVowel('U', 72, 0.6, 0, 0.16, { vowelEnd: 'O', pitchEnd: 56, vibHz: 9, vibAmt: 6 }); break;
      case 'sans': this.tone(240 + Math.random() * 80, 180, 0.06, 'square', 0.055, 0, 'voice'); this.tone(190, 260, 0.06, 'square', 0.05, 0.07, 'voice'); break;
      case 'psycho': this.playGlitch(0.24); this.playAnimeVowel('E', 320, 0.22, 0.02, 0.10, { pitchEnd: 190 }); break;
      case 'ovni': this.tone(680, 420, 0.25, 'sine', 0.08, 0, 'voice'); this.tone(1020, 620, 0.22, 'triangle', 0.05, 0.05, 'voice'); break;
      case 'mole': this.playAnimeVowel('U', 110, 0.36, 0, 0.13, { pitchEnd: 88 }); break;
      default: this.playVoice(340); break;
    }
  }

  // ==================== BUCLE MUSICAL DINÁMICO (15 PISTAS PROCEDURALES) ====================
  loop() {
    const tick = () => {
      let ms = 440;
      const hidden = typeof document !== 'undefined' && document.hidden;
      if (!hidden && this.ctx && this.ctx.state === 'running' && !this._isChannelSilent('music')) {
        const s = this.step;
        const m = this.mode;
        if (m === 'chill') {
          ms = 460;
          const chords = [[174.6, 220, 261.6], [164.8, 196, 246.9], [146.8, 174.6, 220], [130.8, 164.8, 196]];
          if (s % 4 === 0) {
            const c = chords[Math.floor(s / 4) % 4];
            c.forEach((f, i) => this.tone(f, f, 1.4, 'triangle', 0.017, i * 0.04, 'music'));
            this.tone(c[0] * 0.5, c[0] * 0.5, 1.2, 'sine', 0.026, 0, 'music');
          }
          const mel = [523.2, 0, 659.2, 587.3, 440, 0, 392, 523.2];
          if (mel[s % 8]) this.tone(mel[s % 8], mel[s % 8], 0.34, 'sine', 0.018, 0, 'music');
        } else if (m === 'centro') {
          ms = 390;
          const chords = [[261.6, 329.6, 392], [293.7, 349.2, 440], [196, 246.9, 293.7], [261.6, 329.6, 392]];
          const c = chords[Math.floor(s / 4) % 4];
          if (s % 2 === 0) this.tone(c[0] * 0.5, c[0] * 0.5, 0.28, 'triangle', 0.032, 0, 'music');
          const mar = [523.2, 659.2, 587.3, 784, 659.2, 523.2, 440, 587.3];
          this.tone(mar[s % 8], mar[s % 8], 0.22, 'sine', 0.025, 0, 'music');
          if (s % 4 === 2) c.forEach((f, i) => this.tone(f, f, 0.16, 'triangle', 0.016, i * 0.02, 'music'));
        } else if (m === 'stealth' || m === 'alert') {
          ms = m === 'alert' ? 172 : 290;
          const b = [110, 110, 130.8, 123.5, 110, 98, 103.8, 123.5];
          this.tone(b[s % 8], b[s % 8] * 0.96, 0.16, 'triangle', 0.048, 0, 'music');
          if (m === 'alert' && s % 2 === 0) this.tone(780, 960, 0.12, 'sawtooth', 0.028, 0, 'music');
        } else if (m === 'chase') {
          ms = 148;
          const bass = [82.4, 82.4, 98, 82.4, 110, 98, 87.3, 98];
          this.tone(bass[s % 8], bass[s % 8], 0.13, 'sawtooth', 0.048, 0, 'music');
          if (s % 4 === 0) this.tone(110, 42, 0.11, 'sine', 0.075, 0, 'music');
          const lead = [329.6, 0, 392, 440, 0, 523.2, 440, 392];
          if (lead[s % 8]) this.tone(lead[s % 8], lead[s % 8] * 1.01, 0.11, 'square', 0.022, 0, 'music');
        } else if (m === 'boss' || m === 'titan') {
          ms = m === 'titan' ? 158 : 188;
          const r = m === 'titan'
            ? [110, 130.8, 146.8, 164.8, 146.8, 130.8, 123.5, 98]
            : [110, 110, 146.8, 110, 164.8, 146.8, 130.8, 98];
          this.tone(r[s % 8], r[s % 8], 0.16, 'sawtooth', m === 'titan' ? 0.052 : 0.042, 0, 'music');
          if (s % 2 === 0) this.tone(85, 36, 0.09, 'sine', 0.068, 0, 'music');
          if (m === 'titan' && s % 4 === 0) this.tone(r[s % 8] * 2, r[s % 8] * 2, 0.22, 'square', 0.024, 0, 'music');
        } else if (m === 'sans') {
          ms = 142;
          const riff = [293.7, 293.7, 587.3, 440, 0, 415.3, 392, 349.2];
          if (riff[s % 8]) this.tone(riff[s % 8], riff[s % 8], 0.11, 'square', 0.028, 0, 'music');
          this.tone(s % 2 === 0 ? 146.8 : 130.8, s % 2 === 0 ? 146.8 : 130.8, 0.12, 'triangle', 0.045, 0, 'music');
          if (s % 4 === 0) this.tone(110, 38, 0.08, 'sine', 0.06, 0, 'music');
        } else if (m === 'psycho') {
          ms = 152 + (s % 3 === 0 ? -18 : 20);
          const detune = (s % 5 === 0) ? 1.07 : 1.0;
          const pNotes = [123.5, 164.8, 116.5, 220, 123.5, 246.9, 130.8, 98];
          this.tone(pNotes[s % 8] * detune, pNotes[s % 8] * 0.9, 0.12, 'sawtooth', 0.042, 0, 'music');
          if (s % 3 === 0) this.noiseBurst(0.05, 2600, 3.0, 0.026, 0, 'music', 'highpass', 1200, 'white');
        } else if (m === 'hell') {
          ms = 215;
          const hNotes = [82.4, 87.3, 110, 82.4, 73.4, 82.4, 98, 65.4];
          this.tone(hNotes[s % 8], hNotes[s % 8] * 0.92, 0.2, 'sawtooth', 0.048, 0, 'music');
          if (s % 4 === 0) this.tone(55, 36, 0.35, 'triangle', 0.072, 0, 'music');
        } else if (m === 'moon') {
          ms = 490;
          const mChords = [[196, 246.9, 293.7], [164.8, 220, 261.6], [146.8, 220, 293.7], [130.8, 196, 246.9]];
          if (s % 4 === 0) {
            const c = mChords[Math.floor(s / 4) % 4];
            c.forEach((f, i) => this.tone(f, f * 1.005, 1.9, 'sine', 0.02, i * 0.1, 'music'));
          }
          if (s % 2 === 1) this.tone(659.2 + Math.sin(s * 0.8) * 190, 680, 0.45, 'sine', 0.015, 0, 'music');
        } else if (m === 'tunnel') {
          ms = 340;
          const tNotes = [73.4, 0, 82.4, 0, 65.4, 73.4, 0, 92.5];
          if (tNotes[s % 8]) this.tone(tNotes[s % 8], tNotes[s % 8] * 0.94, 0.3, 'triangle', 0.055, 0, 'music');
          if (s % 8 === 0) this.tone(110, 48, 0.45, 'sine', 0.055, 0, 'music');
        } else if (m === 'fire') {
          ms = 240;
          if (s % 2 === 0) this.tone(920, 640, 0.2, 'square', 0.032, 0, 'music');
          this.tone(130.8, 110, 0.2, 'sawtooth', 0.032, 0, 'music');
        } else if (m === 'ufo') {
          ms = 330;
          const th = 560 + Math.sin(s * 0.9) * 210;
          this.tone(th, th + 70, 0.3, 'sine', 0.028, 0, 'music');
          if (s % 2 === 0) this.tone(110, 146.8, 0.25, 'sawtooth', 0.032, 0, 'music');
        } else if (m === 'victory') {
          ms = 310;
          const fan = [523.2, 659.2, 784, 1046.5, 784, 1046.5, 1318.5, 1046.5];
          this.tone(fan[s % 8], fan[s % 8], 0.26, 'triangle', 0.032, 0, 'music');
        }
        this.step++;
      }
      this.timer = setTimeout(tick, ms);
    };
    tick();
  }

  // ==================== FOLEY, COMBATE, VEHÍCULO, PATINETA, BILLAR Y UI ====================
  setFlowRank(rank = 0) { this.flowRank = Math.max(0, Math.min(6, Number(rank) || 0)); }
  flowPitch() { return 1 + this.flowRank * 0.055; }

  playStep() { this.playSurfaceStep('concrete'); }
  playSurfaceStep(surface = 'concrete') {
    if (!this._canPlay('step', 135)) return;
    const r = Math.random();
    if (surface === 'grass') {
      this.noiseBurst(0.06, 1500 + r * 400, 1.4, 0.026, 0, 'sfx', 'bandpass', 900, 'pink');
    } else if (surface === 'metal') {
      this.tone(240 + r * 40, 160, 0.07, 'square', 0.024);
      this.noiseBurst(0.045, 2200, 2.5, 0.025);
    } else if (surface === 'lava') {
      this.noiseBurst(0.09, 820, 1.8, 0.045, 0, 'sfx', 'bandpass', 300, 'white');
      this.tone(110, 52, 0.08, 'triangle', 0.032);
    } else if (surface === 'moon') {
      this.tone(72 + r * 14, 34, 0.09, 'sine', 0.032);
      this.noiseBurst(0.07, 650, 1.2, 0.022, 0, 'sfx', 'lowpass', 240, 'brown');
    } else if (surface === 'wood') {
      this.tone(135 + r * 20, 72, 0.05, 'triangle', 0.032);
    } else {
      this.tone(95 + r * 20, 42, 0.048, 'triangle', 0.028);
    }
  }

  playJump(dbl = false) {
    if (!this._canPlay('jump', 80)) return;
    this.tone(dbl ? 320 : 210, dbl ? 680 : 440, 0.14, 'sine', 0.065);
    if (dbl) this.noiseBurst(0.11, 1100, 1.6, 0.032, 0, 'sfx', 'highpass', 2200, 'pink');
  }
  playDash() {
    if (!this._canPlay('dash', 90)) return;
    this.tone(240, 580, 0.11, 'triangle', 0.055);
    this.noiseBurst(0.12, 1600, 1.2, 0.048, 0, 'sfx', 'bandpass', 420, 'pink');
  }
  playHit(heavy = false) {
    if (!this._canPlay(heavy ? 'hit_h' : 'hit', 42)) return;
    const pitch = this.flowPitch();
    this.tone((heavy ? 135 : 190) * pitch, 45 * pitch, heavy ? 0.18 : 0.1, 'sawtooth', heavy ? 0.095 : 0.068, 0, 'sfx', { priority: heavy });
    if (heavy) this.noiseBurst(0.14, 520, 1.0, 0.07, 0, 'sfx', 'lowpass', 180, 'brown');
  }
  playCrit() {
    if (!this._canPlay('crit', 60)) return;
    [440, 880, 1320, 1760].forEach((f, i) => this.tone(f, f * 1.1, 0.22, 'sawtooth', 0.08, i * 0.03, 'sfx', { priority: true }));
  }
  playParry() {
    this.tone(1180, 1760, 0.12, 'triangle', 0.09, 0, 'sfx', { priority: true });
    this.tone(590, 295, 0.24, 'sine', 0.08, 0.02, 'sfx', { priority: true });
    this.noiseBurst(0.08, 3200, 3.0, 0.06);
  }
  playPerfectDodge() {
    this.tone(520, 1040, 0.18, 'sine', 0.08, 0, 'sfx', { priority: true });
    this.tone(780, 1560, 0.22, 'triangle', 0.055, 0.05, 'sfx', { priority: true });
  }
  playNearMiss() {
    if (!this._canPlay('near', 180)) return;
    this.noiseBurst(0.14, 1800, 2.2, 0.045, 0, 'sfx', 'bandpass', 520, 'white');
    this.tone(420, 260, 0.1, 'sine', 0.03);
  }
  playPostureBreak() {
    this.init();
    this.tone(920, 180, 0.36, 'sawtooth', 0.13, 0, 'sfx', { priority: true });
    this.tone(140, 36, 0.42, 'square', 0.1, 0.03, 'sfx', { priority: true });
    this.noiseBurst(0.32, 2400, 1.4, 0.11, 0, 'sfx', 'highpass', 300, 'white');
  }
  playShieldHit() {
    if (!this._canPlay('shld', 75)) return;
    this.tone(740, 420, 0.13, 'sine', 0.065);
    this.tone(1480, 880, 0.09, 'triangle', 0.035);
  }
  playShieldReflect() {
    this.tone(660, 1320, 0.15, 'triangle', 0.085);
    this.tone(990, 1980, 0.12, 'sine', 0.055, 0.03);
  }
  playRockSmash() {
    this.tone(110, 30, 0.42, 'sawtooth', 0.13, 0, 'sfx', { priority: true });
    this.noiseBurst(0.45, 420, 0.85, 0.14, 0, 'sfx', 'lowpass', 95, 'brown');
  }
  playHeartbeat() {
    if (!this._canPlay('hb', 450)) return;
    this.tone(62, 42, 0.12, 'sine', 0.12, 0, 'sfx', { priority: true });
    this.tone(54, 38, 0.14, 'sine', 0.09, 0.18, 'sfx', { priority: true });
  }
  playSlingshot() { this.tone(620, 280, 0.11, 'triangle', 0.065); }
  playBlaster() {
    if (!this._canPlay('blaster', 50)) return;
    const pitch = this.flowPitch();
    this.tone(1180 * pitch, 220 * pitch, 0.16, 'sawtooth', 0.075);
  }
  playLaserBeam() {
    this.tone(320, 960, 0.45, 'sawtooth', 0.08, 0, 'sfx', { priority: true });
    this.tone(160, 480, 0.45, 'sine', 0.07, 0, 'sfx', { priority: true });
  }
  playTeslaZap() {
    if (!this._canPlay('zap', 90)) return;
    this.tone(1680, 320, 0.14, 'sawtooth', 0.06);
    this.noiseBurst(0.11, 3200, 3.8, 0.055, 0, 'sfx', 'highpass', 900, 'white');
  }
  playBoneRattle() {
    if (!this._canPlay('bone', 90)) return;
    [980, 1240, 860].forEach((f, i) => this.tone(f, f * 0.75, 0.04, 'triangle', 0.045, i * 0.04));
  }
  playGlitch(dur = 0.25) {
    if (!this._canPlay('glitch', 120)) return;
    const steps = Math.max(2, Math.floor(dur / 0.05));
    for (let i = 0; i < steps; i++) {
      this.tone(180 + Math.random() * 1400, 120 + Math.random() * 900, 0.04, 'square', 0.045, i * 0.045);
    }
    this.noiseBurst(dur, 2800, 2.0, 0.04);
  }
  playBlueScreen() {
    this.tone(880, 110, 0.9, 'sawtooth', 0.1, 0, 'sfx', { priority: true });
    this.tone(440, 55, 0.95, 'square', 0.07, 0.05, 'sfx', { priority: true });
  }
  playExplosion() {
    this.tone(140, 32, 0.55, 'sawtooth', 0.12, 0, 'sfx', { priority: true });
    this.tone(90, 28, 0.6, 'square', 0.09, 0, 'sfx', { priority: true });
    this.noiseBurst(0.55, 380, 0.9, 0.12, 0, 'sfx', 'lowpass', 90, 'brown');
  }
  playThunder(intensity = 0.7) {
    this.tone(68, 26, 1.4, 'triangle', 0.075 * intensity, 0, 'ambient');
    this.noiseBurst(1.65, 360, 0.7, 0.11 * intensity, 0.05, 'ambient', 'lowpass', 85, 'brown');
  }
  playDrip() {
    this.tone(1280 + Math.random() * 320, 740, 0.08, 'sine', 0.028, 0, 'ambient');
  }
  playMeteorFall() {
    this.tone(680, 120, 0.65, 'sawtooth', 0.07);
    this.noiseBurst(0.6, 1100, 1.5, 0.07, 0, 'sfx', 'bandpass', 240, 'pink');
  }
  playUFOHover() {
    if (!this._canPlay('ufoh', 350)) return;
    this.tone(180, 240, 0.3, 'sine', 0.045);
    this.tone(360, 290, 0.3, 'triangle', 0.03);
  }

  // Vehículo y Patineta
  playCarStart() {
    this.tone(72, 160, 0.36, 'sawtooth', 0.08);
    this.noiseBurst(0.32, 420, 1.1, 0.07, 0.05, 'sfx', 'lowpass', 180, 'brown');
  }
  playCarNitro() {
    if (!this._canPlay('nitro', 220)) return;
    this.tone(190, 620, 0.48, 'sawtooth', 0.09);
    this.noiseBurst(0.55, 1400, 0.9, 0.09, 0, 'sfx', 'bandpass', 480, 'pink');
  }
  playCarBrake() {
    if (!this._canPlay('brake', 240)) return;
    this.noiseBurst(0.28, 2400, 4.0, 0.055, 0, 'sfx', 'bandpass', 1500, 'white');
  }
  playCarCrash(intensity = 0.7) {
    if (!this._canPlay('crash', 160)) return;
    const k = Math.max(0.25, Math.min(1.2, intensity));
    this.tone(130, 38, 0.32, 'sawtooth', 0.1 * k);
    this.noiseBurst(0.35, 920, 0.9, 0.12 * k, 0, 'sfx', 'lowpass', 180, 'white');
  }
  playCarHonk() {
    if (!this._canPlay('honk', 280)) return;
    this.tone(392, 392, 0.18, 'sawtooth', 0.055);
    this.tone(493.9, 493.9, 0.18, 'sawtooth', 0.05);
  }
  playCarSirenPulse() {
    if (!this._canPlay('siren', 520)) return;
    this.tone(720, 980, 0.24, 'sawtooth', 0.032);
  }
  playSkateOllie() {
    if (!this._canPlay('ollie', 120)) return;
    this.tone(180, 90, 0.06, 'triangle', 0.055);
    this.noiseBurst(0.08, 1800, 1.8, 0.04);
  }
  playSkateLand() {
    if (!this._canPlay('skland', 120)) return;
    this.tone(140, 56, 0.09, 'triangle', 0.06);
    this.noiseBurst(0.07, 900, 1.6, 0.035);
  }
  playSkateGrind() {
    if (!this._canPlay('grind', 160)) return;
    this.noiseBurst(0.18, 2600, 3.2, 0.045, 0, 'sfx', 'bandpass', 1800, 'white');
  }

  // Minijuegos (Billar Bola 8 Pro, Básquetbol, Voleibol)
  playPoolCue() { this.tone(320, 140, 0.06, 'triangle', 0.065); this.noiseBurst(0.04, 1800, 2.5, 0.035); }
  playPoolBallClack(strength = 0.7) {
    if (!this._canPlay('poolc', 45)) return;
    const k = Math.max(0.2, Math.min(1.0, strength));
    this.tone(1950 + Math.random() * 240, 1280, 0.045, 'sine', 0.065 * k);
  }
  playSwish() { this.noiseBurst(0.26, 2200, 1.5, 0.065, 0, 'sfx', 'bandpass', 1100, 'pink'); this.tone(587.3, 880, 0.14, 'triangle', 0.055, 0.05); }
  playRimBounce() { this.tone(420, 220, 0.09, 'square', 0.045); }
  playVolley() { this.tone(240, 420, 0.12, 'triangle', 0.065); }

  // Economía, progresión, UI y eventos
  playMoney() { [784, 1046.5].forEach((f, i) => this.tone(f, f, 0.15, 'triangle', 0.075, i * 0.06)); }
  playHeal() { [523.2, 659.2, 784].forEach((f, i) => this.tone(f, f * 1.04, 0.2, 'sine', 0.06, i * 0.07)); }
  playPowerReady() { this.tone(660, 990, 0.12, 'sine', 0.05); this.tone(990, 1320, 0.15, 'triangle', 0.04, 0.06); }
  playVoice(p = 400, t = 'triangle') {
    if (!this._canPlay('vox', 48)) return;
    const f = p * (0.93 + Math.random() * 0.14);
    this.tone(f, f * 1.04, 0.05, t, 0.04, 0, 'voice');
  }
  playClick() { if (this._canPlay('clk', 35)) this.tone(540, 720, 0.06, 'sine', 0.045); }
  playUIHover() { if (this._canPlay('hov', 40)) this.tone(680, 760, 0.03, 'sine', 0.02); }
  playUIConfirm() { this.tone(523.2, 784, 0.1, 'triangle', 0.055); }
  playUICancel() { this.tone(360, 220, 0.11, 'sine', 0.045); }
  playUITab() { this.tone(480, 660, 0.055, 'triangle', 0.038); }
  playMenuOpen() { this.tone(330, 523.2, 0.12, 'sine', 0.045); }
  playMenuClose() { this.tone(440, 260, 0.11, 'sine', 0.04); }
  playSave() { [523.2, 659.2, 1046.5].forEach((f, i) => this.tone(f, f, 0.14, 'triangle', 0.055, i * 0.055)); }
  playLoad() { [392, 523.2, 659.2].forEach((f, i) => this.tone(f, f, 0.16, 'sine', 0.055, i * 0.05)); }
  playLevelUp() { [523.2, 659.2, 784, 1046.5, 1318.5].forEach((f, i) => this.tone(f, f * 1.02, 0.28, 'triangle', 0.075, i * 0.065, 'sfx', { priority: true })); }
  playTrophy() { [659.2, 784, 987.8, 1318.5].forEach((f, i) => this.tone(f, f, 0.25, 'triangle', 0.075, i * 0.07, 'sfx', { priority: true })); }
  playBell() { [880, 1320, 1760].forEach((f, i) => this.tone(f, f * 0.995, 0.85 - i * 0.16, 'sine', 0.055, i * 0.01)); }
  playFanfare() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, f, 0.25, 'triangle', 0.08, i * 0.07, 'sfx', { priority: true })); }
  playVictorySting() { [523.2, 659.2, 784, 1046.5, 1318.5, 1568].forEach((f, i) => this.tone(f, f, 0.36, 'triangle', 0.075, i * 0.08, 'sfx', { priority: true })); }
  playDefeatSting() { [329.6, 293.7, 261.6, 196].forEach((f, i) => this.tone(f, f * 0.95, 0.38, 'sawtooth', 0.055, i * 0.14, 'sfx', { priority: true })); }
  playRooster() { this.tone(620, 880, 0.15, 'sawtooth', 0.055); this.tone(880, 740, 0.16, 'sawtooth', 0.055, 0.17); this.tone(740, 1100, 0.34, 'sawtooth', 0.06, 0.35); }
  playPrank() { this.tone(180, 920, 0.22, 'sine', 0.06); this.tone(920, 140, 0.26, 'triangle', 0.05, 0.08); }
  playWrong() { this.tone(260, 140, 0.22, 'sawtooth', 0.055); }
  playCorrect() { [392, 523.2, 659.2].forEach((f, i) => this.tone(f, f, 0.18, 'triangle', 0.06, i * 0.08)); }
  playBark() { if (this._canPlay('bark', 220)) { this.tone(360, 520, 0.09, 'sawtooth', 0.05); this.tone(380, 480, 0.1, 'sawtooth', 0.05, 0.13); } }
  playPortal() { [220, 330, 495, 660].forEach((f, i) => this.tone(f, f * 1.25, 0.25, 'sine', 0.06, i * 0.05)); }
  playChrono() { [880, 660, 440, 330].forEach((f, i) => this.tone(f, f * 0.85, 0.24, 'sine', 0.06, i * 0.06)); }
  playShockwave() {
    this.tone(160, 45, 0.45, 'sawtooth', 0.1, 0, 'sfx', { priority: true });
    this.tone(320, 90, 0.35, 'triangle', 0.08, 0, 'sfx', { priority: true });
    this.noiseBurst(0.42, 420, 1.0, 0.09, 0, 'sfx', 'lowpass', 120, 'brown');
  }
  playCheckpoint() { [587.3, 880].forEach((f, i) => this.tone(f, f * 1.05, 0.14, 'triangle', 0.07, i * 0.05)); }
}

const audio = new CaosAudio();
// ==================== FIN DE PARTE 1 DE 4 DE JS/AUDIO.JS — PEGA PARTE 2/4 JUSTO DEBAJO ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/AUDIO.JS (EDICIÓN UNIFICADA v8) — PARTE 2 DE 4
// =================================================================================================
// Incluye:
//  [6] Estado Global Compartido v8 (ufoHp 760 + flags de dimensiones, climas y poderes)
//  [7] Gestor Anti-Bugs V7 (purgeAllFX con preserveActiveState + validación geométrica de haz 3D)
//  [8] Detalles ligeros del campus (sin duplicar texturas 1024px) + Supercar + Bulevar Sonora
//  [9] KAMEJA v2 (puntería/alcance real, cero bug de estado) y LA GENKIDAMA v8 (respeta escudos)
// =================================================================================================

// ==================== 6. ESTADO GLOBAL COMPARTIDO (BLINDADO v8) ====================
const state = {
  started: false,
  charId: 0,
  money: 150,
  xp: 0,
  level: 1,
  rep: 0,
  hp: 100,
  maxHp: 100,
  shield: 0,
  cargo: 0,
  cargoSoldTotal: 0,
  baskets: 0,
  volleyHits: 0,
  eggs: new Set(),
  roosterClicks: 0,
  superPower: false,
  pyroKit: false,
  doubleBag: false,
  chronoUnlocked: false,
  chronoTimer: 0,
  hellAura: false,
  inHell: false,
  inMoon: false,
  inTunnel: false,
  inCentro: false,
  inCar: false,
  carChaseActive: false,
  currentWeather: 'day',
  hellQuestStarted: false,
  hellQuestDone: false,
  hellSoulsFound: 0,
  hellImpsDefeated: 0,
  weapons: [true, false, false, false, false],
  curWeapon: 0,
  bullyDefeated: false,
  ufoActive: false,
  ufoHp: 760,
  ufoMaxHp: 760,
  ufoPhase: 1,
  ufoDronesSpawned: false,
  explosionDone: false,
  explosionActive: false,
  explosionTimer: 60,
  rescuedCount: 0,
  playTime: 0,
  travesurasUnlocked: false,
  pranksDone: 0,
  pranksTotal: 5,
  philoStep: 0,
  philoDone: false,
  combo: 0,
  comboTimer: 0,
  firstPerson: false,
  photoMode: false,
  currentZone: '',
  backpackOpActive: false,
  backpackOpMode: 'inspect',
  backpackOpTimer: 45,
  backpackInspected: 0,
  pizzaBoxCarried: false,
  frankQuestDone: false,
  alonsoQuestDone: false,
  raceActive: false,
  raceTimer: 55,
  raceIdx: 0,
  raceDone: false,
  storyClues: new Set(),
  loyaltyScore: 50,
  roqueChessSolved: false,
  storyResolved: false,
  // Técnicas Supremas v8
  kamejaOwned: false,
  kamejaActive: false,
  genkidamaOwned: false,
  genkidamaActive: false,
  genkidamaUses: 0,
  ferCrySeen: false
};

const player = {
  mesh: null, pos: new THREE.Vector3(0, 0, 88), velX: 0, velZ: 0, velY: 0,
  onGround: true, coyote: 0, jumpsUsed: 0, rotY: Math.PI,
  dashTimer: 0, dashEnergy: 100, invuln: 0, atkTimer: 0, atkComboStep: 0, atkResetTimer: 0,
  shootRecoil: 0, celebrateTimer: 0, hurtTimer: 0, flipAngle: 0,
  emoteTimer: 0, panicTimer: 0, energyDrinkTimer: 0, squashY: 1, stepTimer: 0
};

const qte = { active: false, timer: 0, maxTime: 1.05, cooldown: 3.5, targetEntity: null };
let npcs = [], squadAI = [], buyers = [], victims = [], prefecto = null, bully = null;
let pranks = [], ufoDrones = [], enemyProjectiles = [], activeBall = null, suspectQueue = [];
let hitstop = 0, slowMo = 0, shakeTimer = 0;

// ==================== 7. ESPACIO DE NOMBRES TITAN v8 Y GESTOR ANTI-BUGS ====================
window.V7 = {
  booted: false,
  fxTracked: new Set(),
  titanBadges: new Set(),
  hulkBannerEl: null,
  trailDots: [],
  highwayV7Built: false,
  campusAccentsBuilt: false,
  _activeTitanCine: null,
  _ferTearsGroup: null,
  _f1Aliens: null,

  // Registra un objeto 3D temporal en el pool anti-bugs
  trackFX(obj) {
    if (!obj || typeof scene === 'undefined') return obj;
    scene.add(obj);
    this.fxTracked.add(obj);
    return obj;
  },

  // Limpia geometrías/materiales temporales sin apagar accidentalmente el estado de la técnica en curso
  purgeAllFX(opts = {}) {
    const preserveActiveState = Boolean(opts && opts.preserveActiveState);
    const prevKameja = state.kamejaActive;
    const prevGenki = state.genkidamaActive;

    this.fxTracked.forEach(obj => {
      try {
        if (obj.parent) obj.parent.remove(obj);
        else if (typeof scene !== 'undefined') scene.remove(obj);
        obj.traverse(ch => {
          if (ch.geometry && ch.geometry.dispose) ch.geometry.dispose();
          if (ch.material) {
            if (Array.isArray(ch.material)) ch.material.forEach(m => m && m.dispose && m.dispose());
            else if (ch.material.dispose) ch.material.dispose();
          }
        });
      } catch (_) {}
    });
    this.fxTracked.clear();
    this._f1Aliens = null;

    // Failsafe sobre kamejaSys previo de personajes.js respetando el estado activo si se solicita
    try {
      if (typeof kamejaSys !== 'undefined' && kamejaSys && typeof kamejaSys.cleanupFX === 'function') {
        kamejaSys.cleanupFX();
      }
    } catch (_) {}

    if (preserveActiveState) {
      state.kamejaActive = prevKameja;
      state.genkidamaActive = prevGenki;
    }
  },

  // Valida si un objetivo cae dentro del cilindro/cono del haz 3D de KAMEJA
  isTargetHitByBeam(origin, dirVec, targetPos, maxLen = 68, beamRadius = 5.4) {
    if (!origin || !dirVec || !targetPos) return false;
    const dx = targetPos.x - origin.x;
    const dz = targetPos.z - origin.z;
    const proj = dx * dirVec.x + dz * dirVec.z;
    if (proj < -1.5 || proj > maxLen) return false;
    const perpX = dx - dirVec.x * proj;
    const perpZ = dz - dirVec.z * proj;
    const perpDist = Math.hypot(perpX, perpZ);
    const dy = Math.abs((targetPos.y || 0) - (origin.y || 0));
    return perpDist <= beamRadius && dy <= 14.0;
  },

  // Verifica si el escudo de drones OVNI sigue activo
  isUfoShielded() {
    if (typeof ufoDrones !== 'undefined' && Array.isArray(ufoDrones) && ufoDrones.length > 0) return true;
    return Boolean(document.body && document.body.classList.contains('boss-shielded') && state.ufoActive);
  }
};

// ==================== 8. DETALLES LIGEROS DE CAMPUS, SUPERCAR Y BULEVAR ====================
// Nota: Las texturas PBR 1024px ya se construyen una sola vez en mapa.js v8.
// Esta función conserva compatibilidad si algún script la invoca y solo añade acentos visuales ligeros.
window.V7.upgradeSchoolTexturesHD = function () {
  if (this.campusAccentsBuilt || typeof scene === 'undefined' || typeof signTex !== 'function') return;
  this.campusAccentsBuilt = true;

  const clockSign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.8),
    new THREE.MeshBasicMaterial({ map: signTex('CBTIS 011 • HERMOSILLO', 'EXCELENCIA DGETI • 42°C', '#7b1e32', '#ffffff', '#ffd166') })
  );
  clockSign.position.set(2, 8.6, 27.1);
  scene.add(clockSign);

  const flagCols = [0x7b1e32, 0xffd166, 0xffffff, 0x00f5d4];
  for (let i = -14; i <= 14; i += 2.8) {
    const f = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.72, 3),
      new THREE.MeshBasicMaterial({ color: flagCols[Math.abs(Math.round(i)) % flagCols.length] })
    );
    f.rotation.x = Math.PI;
    f.position.set(2 + i, 7.6, 26.8);
    scene.add(f);
  }
};

// Rediseño Superdeportivo del Auto (Lamborghini / GTR 011)
window.V7.upgradePlayerSupercar = function () {
  if (typeof playerCar === 'undefined' || !playerCar || !playerCar.bodyPivot || playerCar._supercarV7) return;
  playerCar._supercarV7 = true;

  while (playerCar.bodyPivot.children.length > 0) {
    playerCar.bodyPivot.remove(playerCar.bodyPivot.children[0]);
  }

  const bp = playerCar.bodyPivot;
  const paintM = new THREE.MeshStandardMaterial({ color: 0xa4161a, metalness: 0.78, roughness: 0.18 });
  const carbonM = new THREE.MeshStandardMaterial({ color: 0x15171e, metalness: 0.55, roughness: 0.35 });
  const glassM = new THREE.MeshStandardMaterial({ color: 0x0b132b, metalness: 0.9, roughness: 0.08 });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.85, roughness: 0.2 });
  const cyanLedM = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
  const headLedM = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
  const brakeLedM = new THREE.MeshBasicMaterial({ color: 0xff002b });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.52, 5.2), paintM);
  lower.position.y = 0.54; lower.castShadow = true; bp.add(lower);
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.10, 5.42), carbonM);
  splitter.position.y = 0.26; bp.add(splitter);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.32, 2.15), paintM);
  hood.position.set(0, 0.82, 1.38); hood.rotation.x = 0.14; bp.add(hood);
  [-0.26, 0.26].forEach(sx => {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 5.18), goldM);
    st.position.set(sx, 0.68, 0); bp.add(st);
  });

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.56, 2.35), glassM);
  cabin.position.set(0, 1.18, -0.25); bp.add(cabin);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.12, 1.55), carbonM);
  roof.position.set(0, 1.48, -0.35); bp.add(roof);

  [-1.31, 1.31].forEach(sx => {
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 1.35), carbonM);
    intake.position.set(sx, 0.62, -0.55); bp.add(intake);
  });

  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.10, 0.56), carbonM);
  wing.position.set(0, 1.48, -2.38); wing.rotation.x = 0.12; bp.add(wing);
  [-0.85, 0.85].forEach(wx => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.68, 0.34), goldM);
    strut.position.set(wx, 1.14, -2.35); bp.add(strut);
  });
  [-1.31, 1.31].forEach(ex => {
    const endp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.62), paintM);
    endp.position.set(ex, 1.48, -2.38); bp.add(endp);
  });

  playerCar.brakeLights = [];
  [-0.85, 0.85].forEach(lx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.10), headLedM);
    hl.position.set(lx, 0.72, 2.62); bp.add(hl);
  });
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.16, 0.10), brakeLedM);
  tailBar.position.set(0, 0.74, -2.62); bp.add(tailBar);
  playerCar.brakeLights.push(tailBar);

  const underglow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 4.9),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  underglow.rotation.x = -Math.PI / 2; underglow.position.y = 0.14; bp.add(underglow);

  const nitroGroup = new THREE.Group();
  [-0.58, 0.58].forEach(ex => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.36, 8), goldM);
    pipe.rotation.x = Math.PI / 2; pipe.position.set(ex, 0.38, -2.68); bp.add(pipe);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.9, 8), cyanLedM);
    fl.rotation.x = -Math.PI / 2; fl.position.set(ex, 0.38, -3.55); nitroGroup.add(fl);
  });
  nitroGroup.visible = false;
  bp.add(nitroGroup);
  playerCar.nitroFlame = nitroGroup;
};

// Ampliación Vial: Bulevar Sonora Este, Bulevar Morelos Norte, Glorieta 011 y Puente Peatonal
window.V7.expandMapBoulevard = function () {
  if (this.highwayV7Built || typeof scene === 'undefined' || typeof MAP_MATS === 'undefined') return;
  this.highwayV7Built = true;

  const mAsph = MAP_MATS.asphalt || new THREE.MeshLambertMaterial({ color: 0x22262e });
  const eastBlvd = new THREE.Mesh(new THREE.PlaneGeometry(18, 275), mAsph);
  eastBlvd.rotation.x = -Math.PI / 2; eastBlvd.position.set(114, 0.024, -4); eastBlvd.receiveShadow = true; scene.add(eastBlvd);

  const northBlvd = new THREE.Mesh(new THREE.PlaneGeometry(265, 18), mAsph);
  northBlvd.rotation.x = -Math.PI / 2; northBlvd.position.set(0, 0.024, -124); northBlvd.receiveShadow = true; scene.add(northBlvd);

  const rotG = new THREE.Group();
  const island = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.4, 0.55, 24), MAP_MATS.grass || new THREE.MeshLambertMaterial({ color: 0x2d8246 }));
  island.position.y = 0.27; rotG.add(island);
  const monBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 2.2, 12), MAP_MATS.stone || new THREE.MeshLambertMaterial({ color: 0x8d7765 }));
  monBase.position.y = 1.4; rotG.add(monBase);
  const monRing = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.32, 10, 24), MAP_MATS.gold || new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  monRing.position.y = 4.6; rotG.add(monRing);
  const monOrb = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 1), new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
  monOrb.position.y = 4.6; rotG.add(monOrb);
  rotG.position.set(114, 0, 111);
  scene.add(rotG);
  if (typeof mapAnimProps !== 'undefined') mapAnimProps.push({ orb: monOrb, ring: monRing, baseY: 4.6, phase: 1.2 });

  const brG = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 22), MAP_MATS.steel || new THREE.MeshLambertMaterial({ color: 0x9aa5b1 }));
  deck.position.set(0, 5.8, 0); deck.castShadow = true; brG.add(deck);
  [-1.8, 1.8].forEach(rx => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.25, 22), MAP_MATS.guinda || new THREE.MeshLambertMaterial({ color: 0x7b1e32 }));
    rail.position.set(rx, 6.5, 0); brG.add(rail);
  });
  [-10.2, 10.2].forEach(pz => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.0, 1.1), MAP_MATS.guinda || new THREE.MeshLambertMaterial({ color: 0x7b1e32 }));
    pillar.position.set(0, 3.0, pz); brG.add(pillar);
  });
  if (typeof signTex === 'function') {
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 1.6),
      new THREE.MeshBasicMaterial({ map: signTex('BIENVENIDOS AL CBTIS 011', 'BULEVAR ALFREDO EGUIARTE • HERMOSILLO', '#7b1e32', '#ffffff', '#ffd166') })
    );
    banner.position.set(2.0, 6.6, 0); banner.rotation.y = Math.PI / 2; brG.add(banner);
    const b2 = banner.clone(); b2.position.x = -2.0; b2.rotation.y = -Math.PI / 2; brG.add(b2);
  }
  brG.position.set(-36, 0, 111.2);
  scene.add(brG);
};

// ==================== 9. KAMEJA v2 (VALIDACIÓN GEOMÉTRICA + CERO BUG DE ESTADO) ====================
window.V7.kameja = {
  btnEl: null,
  stateObj: null,

  initUI() {
    if (this.btnEl) return;
    const container = document.getElementById('game-container') || document.body;
    const oldBtn = document.getElementById('btn-kameja-cast');
    if (oldBtn) oldBtn.remove();

    const b = document.createElement('button');
    b.id = 'btn-kameja-cast';
    Object.assign(b.style, {
      position: 'fixed', bottom: '72px', right: '18px', zIndex: '48', display: 'none',
      background: 'linear-gradient(135deg, #00509d, #00b4ff, #90f1ef)', color: '#050814',
      border: '2.5px solid #ffffff', borderRadius: '999px', padding: '10px 18px',
      fontFamily: "'Fredoka', sans-serif", fontSize: '0.9rem', fontWeight: '900',
      cursor: 'pointer', boxShadow: '0 0 28px rgba(0,220,255,0.9)'
    });
    b.innerHTML = '🔥 KAMEJA [O]';
    b.onclick = () => window.V7.kameja.cast();
    container.appendChild(b);
    this.btnEl = b;
  },

  refreshBtn() {
    if (!this.btnEl) this.initUI();
    const ok = !!(state.started && state.kamejaOwned && !state.inCar && !(typeof cine !== 'undefined' && cine.active));
    this.btnEl.style.display = ok ? 'block' : 'none';
  },

  buildVisuals(dirVec) {
    // Preserva state.kamejaActive = true al limpiar FX previos
    window.V7.purgeAllFX({ preserveActiveState: true });

    const auraG = new THREE.Group();
    const auraCone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.85, 4.4, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x00d9ff, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
    );
    auraCone.position.y = 2.1;
    const auraInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 1.25, 3.6, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    auraInner.position.y = 1.8;
    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(1.6, 3.6, 32),
      new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    groundRing.rotation.x = -Math.PI / 2; groundRing.position.y = 0.12;
    const kiLight = new THREE.PointLight(0x00e5ff, 6.5, 48);
    kiLight.position.set(0, 2.2, 0);
    auraG.add(auraCone, auraInner, groundRing, kiLight);
    window.V7.trackFX(auraG);

    const orbG = new THREE.Group();
    const oCore = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const oMid = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 14), new THREE.MeshBasicMaterial({ color: 0x00d9ff, transparent: true, opacity: 0.75 }));
    const oShell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.96, 1), new THREE.MeshBasicMaterial({ color: 0x90f1ef, wireframe: true, transparent: true, opacity: 0.65 }));
    orbG.add(oCore, oMid, oShell);
    window.V7.trackFX(orbG);

    const beamG = new THREE.Group();
    const len = 68;
    const bCore = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 2.15, len, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    bCore.rotation.x = Math.PI / 2; bCore.position.z = len / 2 + 1.3;

    const bMid = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 3.65, len, 22, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.68, side: THREE.DoubleSide })
    );
    bMid.rotation.x = Math.PI / 2; bMid.position.z = len / 2 + 1.3;

    const bOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 4.9, len, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x00509d, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
    );
    bOuter.rotation.x = Math.PI / 2; bOuter.position.z = len / 2 + 1.3;

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(3.1, 18, 16), new THREE.MeshBasicMaterial({ color: 0xe0fbff, transparent: true, opacity: 0.94 }));
    muzzle.position.z = 1.6;

    const shockRings = [];
    for (let k = 0; k < 10; k++) {
      const sr = new THREE.Mesh(
        new THREE.TorusGeometry(3.3 + (k % 2) * 0.85, 0.22, 8, 26),
        new THREE.MeshBasicMaterial({ color: k % 2 ? 0xffffff : 0x00f5ff, transparent: true, opacity: 0.86 })
      );
      sr.position.z = 3 + k * 6.4;
      beamG.add(sr);
      shockRings.push(sr);
    }

    const helixG = new THREE.Group();
    const hMat = new THREE.MeshBasicMaterial({ color: 0xb8f8ff });
    for (let k = 0; k < 28; k++) {
      const z = 2.5 + k * 2.2;
      const a = k * 0.55;
      const s1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), hMat);
      s1.position.set(Math.cos(a) * 3.1, Math.sin(a) * 3.1, z);
      const s2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), hMat);
      s2.position.set(Math.cos(a + Math.PI) * 3.1, Math.sin(a + Math.PI) * 3.1, z);
      helixG.add(s1, s2);
    }
    beamG.add(bCore, bMid, bOuter, muzzle, helixG);
    beamG.visible = false;
    window.V7.trackFX(beamG);

    this.stateObj = { auraG, orbG, beamG, shockRings, helixG, dir: dirVec.clone(), origin: player.pos.clone(), dmgDone: false };
  },

  applyDamage() {
    if (!this.stateObj || this.stateObj.dmgDone) return;
    this.stateObj.dmgDone = true;

    const origin = this.stateObj.origin || player.pos;
    const dirVec = this.stateObj.dir;
    const dmg = Math.round(780 * (typeof getDmgMult === 'function' ? getDmgMult() : 1));
    const inBeam = (pos, radius = 6.2) => window.V7.isTargetHitByBeam(origin, dirVec, pos, 68, radius);
    let hits = 0;

    if (typeof bully !== 'undefined' && bully && bully.active && inBeam(bully.pos)) {
      damageBully(dmg); hits++;
    }
    if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.active && inBeam(hulkBoss.pos, 7.2)) {
      damageHulk(dmg); hits++;
    }
    if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
      if (typeof electroGenerators !== 'undefined') {
        electroGenerators.forEach((g, i) => {
          if (g && g.alive && g.pos && inBeam(g.pos, 6.5)) damageElectroGenerator(i, 450);
        });
      }
      if (inBeam(electroBoss.pos, 6.8)) { damageElectroMateo(dmg); hits++; }
    }
    if (typeof psychoAlonso !== 'undefined' && psychoAlonso && psychoAlonso.active) {
      if (typeof psychoClones !== 'undefined') {
        psychoClones.forEach(c => { if (c && c.pos && inBeam(c.pos, 6.5)) c.hp = 0; });
      }
      if (inBeam(psychoAlonso.pos, 6.8)) { damagePsychoAlonso(dmg); hits++; }
    }
    // Un solo impacto real a El Calaca (sin bucle síncrono abusivo)
    if (typeof sansBoss !== 'undefined' && sansBoss && sansBoss.active && inBeam(sansBoss.pos, 6.8)) {
      sansBoss.dodgeCD = 0;
      tryHitSans(dmg);
      hits++;
    }
    if (state.inHell) {
      if (typeof hellImps !== 'undefined') {
        hellImps.forEach((imp, i) => {
          if (imp && imp.alive && imp.pos && inBeam(imp.pos, 6.0)) { damageHellImp(i, dmg); hits++; }
        });
      }
      if (typeof hellDemon !== 'undefined' && hellDemon && hellDemon.alive && inBeam(hellDemon.pos, 8.2)) {
        damageHellDemon(dmg); hits++;
      }
    }
    if (state.ufoActive && typeof ufoBoss !== 'undefined' && ufoBoss) {
      for (let i = ufoDrones.length - 1; i >= 0; i--) {
        const dPos = ufoDrones[i] && ufoDrones[i].mesh ? ufoDrones[i].mesh.position : null;
        if (dPos && inBeam(dPos, 8.0)) { damageDrone(i, dmg); hits++; }
      }
      // Respeta escudo de drones activos
      if (!window.V7.isUfoShielded() && inBeam(ufoBoss.position, 10.5)) {
        damageUfo(dmg); hits++;
      } else if (window.V7.isUfoShielded() && typeof spawnFloatingNum === 'function') {
        spawnFloatingNum(ufoBoss.position.clone().add(new THREE.Vector3(0, 3.2, 0)), '🛡️ ¡ESCUDO ACTIVO!', '#00f5ff');
      }
    }
    if (typeof moleBoss !== 'undefined' && moleBoss && moleBoss.active && inBeam(moleBoss.pos, 7.2) && typeof damageMoleBoss === 'function') {
      damageMoleBoss(dmg); hits++;
    }
    if (typeof lunarBoss !== 'undefined' && lunarBoss && lunarBoss.active && inBeam(lunarBoss.pos, 9.0) && typeof damageLunarBoss === 'function') {
      damageLunarBoss(dmg); hits++;
    }
    if (typeof cafeZombies !== 'undefined') {
      for (let i = cafeZombies.length - 1; i >= 0; i--) {
        if (cafeZombies[i] && cafeZombies[i].pos && inBeam(cafeZombies[i].pos, 6.0)) {
          damageCafeZombie(i, dmg); hits++;
        }
      }
    }

    if (hits > 0) {
      if (typeof styleSys !== 'undefined') styleSys.add(380, '🔥 ¡KAMEHAMEHA!');
      if (window.UIController && window.UIController.triggerHitMarker) window.UIController.triggerHitMarker(true);
      if (typeof spawnFloatingNum === 'function') spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 3.6, 0)), `🔥 ¡KAMEJA -${dmg}!`, '#00f5ff');
    } else if (typeof spawnFloatingNum === 'function') {
      spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 3.4, 0)), '💨 ¡SIN OBJETIVO EN LÍNEA!', '#cbd5e1');
    }
  },

  cast() {
    if (!state.started || state.inCar || isDialogueOpen || (typeof cine !== 'undefined' && cine.active)) return;
    if (!state.kamejaOwned) {
      showToast("🔒 Ya usaste tu KAMEJA. ¡Vuelve a comprarlo en la Tienda (B) por $1,200!", "#ff4d8d");
      return;
    }

    const activeTgt = (typeof getActiveCombatTarget === 'function') ? getActiveCombatTarget() : null;
    if (activeTgt && activeTgt.pos) {
      const toT = activeTgt.pos.clone().sub(player.pos);
      player.rotY = Math.atan2(toT.x, toT.z);
    }
    const dirVec = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();

    state.kamejaOwned = false;
    state.kamejaActive = true;
    document.body.classList.add('kameja-active');
    this.refreshBtn();
    this.buildVisuals(dirVec);

    const onCleanup = () => {
      state.kamejaActive = false;
      document.body.classList.remove('kameja-active');
      window.V7.purgeAllFX();
      this.stateObj = null;
      if (player.mesh) {
        player.mesh.leftArm.rotation.set(0, 0, 0);
        player.mesh.rightArm.rotation.set(0, 0, 0);
        player.mesh.upper.rotation.set(0, 0, 0);
      }
      showToast("⚡ ¡KAMEJA CONSUMIDO! Cómpralo otra vez en la Tienda (B) para volver a usarlo.", "#ffd166");
      updateHUD();
    };

    if (typeof startCinematic === 'function') {
      startCinematic('v7_kameja', 6.4, '🔥 ¡KA... ME... HA... ME... HAAAAA!', onCleanup, 'TÉCNICA SUPREMA • KAMEJA v2');
    } else {
      this.applyDamage();
      onCleanup();
    }
  }
};

// ==================== 10. LA GENKIDAMA v8 ($2,200 • 1 USO • TECLA I) ====================
window.V7.genkidama = {
  btnEl: null,
  stateObj: null,

  initUI() {
    if (this.btnEl) return;
    const container = document.getElementById('game-container') || document.body;
    const oldBtn = document.getElementById('btn-genkidama-cast');
    if (oldBtn) oldBtn.remove();

    const b = document.createElement('button');
    b.id = 'btn-genkidama-cast';
    Object.assign(b.style, {
      position: 'fixed', bottom: '124px', right: '18px', zIndex: '48', display: 'none',
      background: 'linear-gradient(135deg, #3a0ca3, #4cc9f0, #ffffff)', color: '#050814',
      border: '2.5px solid #ffd166', borderRadius: '999px', padding: '10px 18px',
      fontFamily: "'Fredoka', sans-serif", fontSize: '0.9rem', fontWeight: '900',
      cursor: 'pointer', boxShadow: '0 0 32px rgba(76,201,240,0.95)'
    });
    b.innerHTML = '🌌 GENKIDAMA [I]';
    b.onclick = () => window.V7.genkidama.cast();
    container.appendChild(b);
    this.btnEl = b;
  },

  refreshBtn() {
    if (!this.btnEl) this.initUI();
    const ok = !!(state.started && state.genkidamaOwned && !state.inCar && !(typeof cine !== 'undefined' && cine.active));
    this.btnEl.style.display = ok ? 'block' : 'none';
  },

  buildVisuals(targetPos) {
    window.V7.purgeAllFX({ preserveActiveState: true });

    const bombG = new THREE.Group();
    const bCore = new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const bMid = new THREE.Mesh(new THREE.SphereGeometry(3.6, 24, 20), new THREE.MeshBasicMaterial({ color: 0x4cc9f0, transparent: true, opacity: 0.72 }));
    const bShell = new THREE.Mesh(new THREE.IcosahedronGeometry(4.4, 2), new THREE.MeshBasicMaterial({ color: 0x90f1ef, wireframe: true, transparent: true, opacity: 0.55 }));
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(5.0, 0.16, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 }));
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.14, 8, 36), new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.72 }));
    ring2.rotation.x = Math.PI / 2;
    const bLight = new THREE.PointLight(0x4cc9f0, 9.0, 120);
    bombG.add(bCore, bMid, bShell, ring1, ring2, bLight);
    bombG.position.set(player.pos.x, player.pos.y + 11.5, player.pos.z);
    bombG.scale.setScalar(0.08);
    window.V7.trackFX(bombG);

    const spiritOrbs = [];
    const orbGeo = new THREE.SphereGeometry(0.42, 8, 8);
    const orbCols = [0xffffff, 0x00f5ff, 0x90f1ef, 0xffd166];
    for (let i = 0; i < 45; i++) {
      const ang = (i / 45) * Math.PI * 2 + Math.random() * 0.3;
      const dist = 16 + Math.random() * 58;
      const m = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: orbCols[i % orbCols.length] }));
      const startP = new THREE.Vector3(player.pos.x + Math.cos(ang) * dist, 1.5 + Math.random() * 6, player.pos.z + Math.sin(ang) * dist);
      m.position.copy(startP);
      window.V7.trackFX(m);
      spiritOrbs.push({ mesh: m, start: startP, speed: 0.32 + Math.random() * 0.45, offset: Math.random() * 0.35 });
    }

    const novaG = new THREE.Group();
    const nCore = new THREE.Mesh(new THREE.SphereGeometry(2.2, 24, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }));
    const nShell = new THREE.Mesh(new THREE.SphereGeometry(3.2, 24, 20), new THREE.MeshBasicMaterial({ color: 0x00d9ff, transparent: true, opacity: 0.58 }));
    const nRing = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.35, 10, 36), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9 }));
    nRing.rotation.x = Math.PI / 2;
    novaG.add(nCore, nShell, nRing);
    novaG.position.copy(targetPos);
    novaG.visible = false;
    window.V7.trackFX(novaG);

    this.stateObj = {
      bombG, ring1, ring2, bShell, spiritOrbs, novaG, nCore, nShell, nRing,
      startBombPos: bombG.position.clone(),
      impactPos: targetPos.clone(),
      dmgDone: false
    };
  },

  applySupernovaDamage() {
    if (!this.stateObj || this.stateObj.dmgDone) return;
    this.stateObj.dmgDone = true;

    const dmg = Math.round(1450 * (typeof getDmgMult === 'function' ? getDmgMult() : 1));
    const impactPos = this.stateObj.impactPos;
    const inNova = (pos, radius = 38) => !!(pos && pos.distanceTo(impactPos) <= radius);
    let hits = 0;

    if (typeof bully !== 'undefined' && bully && bully.active && inNova(bully.pos)) { damageBully(dmg); hits++; }
    if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.active && inNova(hulkBoss.pos)) { damageHulk(dmg); hits++; }
    if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
      if (typeof electroGenerators !== 'undefined') {
        electroGenerators.forEach((g, i) => { if (g && g.alive) damageElectroGenerator(i, 999); });
      }
      if (inNova(electroBoss.pos)) { damageElectroMateo(dmg); hits++; }
    }
    if (typeof psychoAlonso !== 'undefined' && psychoAlonso && psychoAlonso.active) {
      if (typeof psychoClones !== 'undefined') psychoClones.forEach(c => { if (c) c.hp = 0; });
      if (inNova(psychoAlonso.pos)) { damagePsychoAlonso(dmg); hits++; }
    }
    // Un solo golpe masivo real contra El Calaca (sin bucle síncrono)
    if (typeof sansBoss !== 'undefined' && sansBoss && sansBoss.active && inNova(sansBoss.pos)) {
      sansBoss.dodgeCD = 0;
      tryHitSans(dmg);
      hits++;
    }
    if (state.inHell) {
      if (typeof hellImps !== 'undefined') hellImps.forEach((imp, i) => { if (imp && imp.alive) { damageHellImp(i, dmg); hits++; } });
      if (typeof hellDemon !== 'undefined' && hellDemon && hellDemon.alive) { damageHellDemon(dmg); hits++; }
    }
    if (state.ufoActive && typeof ufoBoss !== 'undefined' && ufoBoss) {
      for (let i = ufoDrones.length - 1; i >= 0; i--) { damageDrone(i, dmg); hits++; }
      if (!window.V7.isUfoShielded()) { damageUfo(dmg); hits++; }
    }
    if (typeof moleBoss !== 'undefined' && moleBoss && moleBoss.active && inNova(moleBoss.pos) && typeof damageMoleBoss === 'function') {
      damageMoleBoss(dmg); hits++;
    }
    if (typeof lunarBoss !== 'undefined' && lunarBoss && lunarBoss.active && inNova(lunarBoss.pos, 46) && typeof damageLunarBoss === 'function') {
      damageLunarBoss(dmg); hits++;
    }
    if (typeof cafeZombies !== 'undefined') {
      for (let i = cafeZombies.length - 1; i >= 0; i--) {
        if (cafeZombies[i] && inNova(cafeZombies[i].pos)) { damageCafeZombie(i, dmg); hits++; }
      }
    }

    if (typeof styleSys !== 'undefined' && hits > 0) styleSys.add(600, '🌌 ¡GENKIDAMA SUPERNOVA!');
    if (window.UIController && window.UIController.triggerHitMarker && hits > 0) window.UIController.triggerHitMarker(true);
    if (typeof spawnFloatingNum === 'function') {
      spawnFloatingNum(impactPos.clone().add(new THREE.Vector3(0, 4.5, 0)), `🌌 ¡GENKIDAMA -${dmg}!`, '#ffffff');
    }
  },

  cast() {
    if (!state.started || state.inCar || isDialogueOpen || (typeof cine !== 'undefined' && cine.active)) return;
    if (!state.genkidamaOwned) {
      showToast("🔒 No tienes la GENKIDAMA cargada. ¡Cómprala en la Tienda (B) por $2,200!", "#4cc9f0");
      return;
    }

    const activeTgt = (typeof getActiveCombatTarget === 'function') ? getActiveCombatTarget() : null;
    const impactPos = activeTgt && activeTgt.pos
      ? activeTgt.pos.clone()
      : player.pos.clone().add(new THREE.Vector3(Math.sin(player.rotY) * 18, 0.5, Math.cos(player.rotY) * 18));
    if (activeTgt && activeTgt.pos) {
      const toT = activeTgt.pos.clone().sub(player.pos);
      player.rotY = Math.atan2(toT.x, toT.z);
    }

    state.genkidamaOwned = false;
    state.genkidamaActive = true;
    document.body.classList.add('genkidama-active');
    state.genkidamaUses++;
    this.refreshBtn();
    this.buildVisuals(impactPos);

    squadAI.forEach(ai => {
      if (ai.mesh) { ai.mesh.leftArm.rotation.x = -3.05; ai.mesh.rightArm.rotation.x = -3.05; }
      if (typeof sayBubble === 'function') sayBubble(ai, "¡Toma toda mi energía, bro! 🙌✨", 5.5);
    });

    const onCleanup = () => {
      state.genkidamaActive = false;
      document.body.classList.remove('genkidama-active');
      window.V7.purgeAllFX();
      this.stateObj = null;
      if (player.mesh) {
        player.mesh.leftArm.rotation.set(0, 0, 0);
        player.mesh.rightArm.rotation.set(0, 0, 0);
        player.mesh.upper.rotation.set(0, 0, 0);
      }
      squadAI.forEach(ai => { if (ai.mesh) { ai.mesh.leftArm.rotation.x = 0; ai.mesh.rightArm.rotation.x = 0; } });
      showToast("🌌 ¡GENKIDAMA CONSUMIDA! Si quieres lanzar otra, vuelve a comprarla en la Tienda (B) por $2,200.", "#4cc9f0");
      updateHUD();
    };

    if (typeof startCinematic === 'function') {
      startCinematic('v7_genkidama', 9.2, '🌌 ¡LA GENKIDAMA DE HERMOSILLO!', onCleanup, 'TÉCNICA DIVINA • GENKIDAMA');
    } else {
      this.applySupernovaDamage();
      onCleanup();
    }
  }
};
// ==================== FIN DE PARTE 2 DE 4 DE JS/AUDIO.JS — PEGA PARTE 3/4 JUSTO DEBAJO ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/AUDIO.JS (EDICIÓN UNIFICADA v8) — PARTE 3 DE 4
// =================================================================================================
// Incluye:
// [11] Tienda alineada con SHOP_CATALOG v8 (Kameja + Genkidama con rareza y sin duplicados)
// [12] Transformación Titán conectada a body.boss-titan + UIController (Fase Final Gigante)
// [13] Escena de Fer Llorando + Banners tácticos de combate (Hulk y jefes)
// [14] installTitanPhasesForAllBosses() armonizado con los HP / esquives de main.js y mapa.js v8
// =================================================================================================

// ==================== 11. TIENDA DEFINITIVA (ALINEADA CON SHOP_CATALOG v8) ====================
window.V7.installShopUpgrades = function () {
  if (typeof SHOP_CATALOG === 'undefined' || !Array.isArray(SHOP_CATALOG)) return;
  if (!SHOP_CATALOG.some(item => item.id === 'kameja')) {
    SHOP_CATALOG.push({
      id: 'kameja',
      name: '🔥 Kameja (Tecla O • 1 Uso)',
      desc: 'Rayo de plasma doble hélice con alcance frontal real. Se consume al usarlo.',
      price: 1200,
      rarity: 'kameja',
      category: 'poderes'
    });
  }
  if (!SHOP_CATALOG.some(item => item.id === 'genkidama')) {
    SHOP_CATALOG.push({
      id: 'genkidama',
      name: '🌌 Genkidama (Tecla I • 1 Uso)',
      desc: 'Reúne energía del escuadrón y desata una supernova en área. Se consume al usarla.',
      price: 2200,
      rarity: 'legendary',
      category: 'poderes'
    });
  }
};

// ==================== 12. TRANSFORMACIÓN TITÁN v8 (CONECTADA A UICONTROLLER Y BODY.BOSS-TITAN) ====================
window.V7.triggerBossTitanForm = function (bossKey, bossObj, targetScale, auraHex, titleText, subtitleText, profileObj) {
  if (!bossObj || !bossObj.mesh || this.titanBadges.has(bossKey)) return;
  this.titanBadges.add(bossKey);

  const m = bossObj.mesh;
  const g = new THREE.Group();
  const glowMat = new THREE.MeshBasicMaterial({ color: auraHex });
  const darkArm = new THREE.MeshStandardMaterial({ color: 0x120d1a, metalness: 0.8, roughness: 0.2 });

  if (m.headG) {
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 8, 18), glowMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 0.54;
    m.headG.add(crown);
  }

  if (m.upper) {
    [-1, 1].forEach(side => {
      [0.95, 0.55].forEach((py, idx) => {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.95 - idx * 0.2, 5), idx === 0 ? glowMat : darkArm);
        spike.position.set(side * (0.58 + idx * 0.25), py, -0.35);
        spike.rotation.z = -side * (0.65 + idx * 0.35);
        spike.rotation.x = -0.35;
        m.upper.add(spike);
      });
    });
  }

  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.09, 8, 28), glowMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.22;
  const light = new THREE.PointLight(auraHex, 4.5, 28);
  light.position.y = 2.4;
  g.add(halo, light);
  if (m.root) m.root.add(g);

  if (document && document.body) document.body.classList.add('boss-titan');
  audio.setMode('titan', true);
  audio.playTitanTransform();
  audio.playBossVoice(bossKey);

  if (window.UIController) {
    if (typeof window.UIController.setBossPhase === 'function') window.UIController.setBossPhase('TITÁN');
    if (typeof window.UIController.setBossTelegraph === 'function') window.UIController.setBossTelegraph('⚡ ¡FASE FINAL GIGANTE!');
    if (typeof window.UIController.setBossMeta === 'function') {
      window.UIController.setBossMeta({ title: titleText, phase: 'FASE FINAL', key: bossKey, titan: true });
    }
  }

  const bPos = (bossObj.pos ? bossObj.pos.clone() : new THREE.Vector3());
  const startSc = (m.bodyWrap && m.bodyWrap.scale && m.bodyWrap.scale.x) || 1.2;
  this._activeTitanCine = {
    bossKey, bossObj, pos: bPos, startSc, targetScale, auraHex, titleText, subtitleText, profileObj
  };

  const applyFinalScale = () => {
    if (m.bodyWrap) m.bodyWrap.scale.setScalar(targetScale);
    m.baseScale = targetScale;
    const bt = document.getElementById('boss-title');
    if (bt) bt.textContent = titleText;
    if (typeof liveComms !== 'undefined' && liveComms && typeof liveComms.say === 'function') {
      liveComms.say(
        String(bossKey).toUpperCase(),
        subtitleText,
        profileObj,
        '#' + auraHex.toString(16).padStart(6, '0'),
        5.0
      );
    }
  };

  if (typeof startCinematic === 'function') {
    startCinematic('v7_titan_awakening', 4.6, titleText, applyFinalScale, '⚡ FASE FINAL • FORMA TITÁN GIGANTE');
  } else {
    applyFinalScale();
  }
};

// Limpia el estado visual Titán al terminar o reiniciar un jefe
window.V7.clearTitanState = function (bossKey = null) {
  if (bossKey) this.titanBadges.delete(bossKey);
  else this.titanBadges.clear();
  if (document && document.body) document.body.classList.remove('boss-titan');
  this._activeTitanCine = null;
};

// ==================== 13. FER LLORANDO Y BANNERS TÁCTICOS DE JEFES ====================
window.V7.playFerCryingCinematic = function () {
  if (state.ferCrySeen) return;
  state.ferCrySeen = true;
  audio.playFerCry();

  if (typeof bully !== 'undefined' && bully && bully.mesh) {
    const tearG = new THREE.Group();
    const tearM = new THREE.MeshBasicMaterial({ color: 0x4cc9f0 });
    [-0.14, 0.14].forEach(tx => {
      for (let k = 0; k < 4; k++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), tearM);
        drop.position.set(tx, -0.02 - k * 0.14, 0.31);
        tearG.add(drop);
      }
    });
    if (bully.mesh.headG) bully.mesh.headG.add(tearG);
    this._ferTearsGroup = tearG;
    if (bully.mesh.bodyWrap) bully.mesh.bodyWrap.scale.setScalar(1.22);
    if (bully.mesh.upper) bully.mesh.upper.rotation.x = 0.55;
    if (bully.mesh.leftArm) bully.mesh.leftArm.rotation.x = -1.75;
    if (bully.mesh.rightArm) bully.mesh.rightArm.rotation.x = -1.75;
  }

  const cleanupTears = () => {
    if (this._ferTearsGroup && typeof bully !== 'undefined' && bully && bully.mesh && bully.mesh.headG) {
      bully.mesh.headG.remove(this._ferTearsGroup);
    }
    this._ferTearsGroup = null;
    if (typeof bully !== 'undefined' && bully && bully.mesh) {
      if (bully.mesh.upper) bully.mesh.upper.rotation.x = 0;
      if (bully.mesh.leftArm) bully.mesh.leftArm.rotation.x = 0;
      if (bully.mesh.rightArm) bully.mesh.rightArm.rotation.x = 0;
    }
    if (typeof openDialogue === 'function') {
      openDialogue(
        "Fer (Llorando)", "Ex-Bully de 6to • Arrepentido 😭",
        (typeof CINE_PROFILES !== 'undefined' && CINE_PROFILES.fer) ? CINE_PROFILES.fer : null,
        "*snif... snif...* 😭 ¿Por qué me derrotaste?... Yo nomás quería ser respetado en las canchas... Dime la verdad compa: ¿es porque te está manipulando el Alonso? ¡Todo el mundo sabe que ese bato mueve los hilos desde su PC!",
        [
          { label: "🤝 'Nadie me manipula Fer, solo devuelve la Llave Maestra'", reply: "*se seca las lágrimas* Está bien bro... toma la llave. Pero ten mucho ojo con Alonso cuando se quede sin Wi-Fi..." },
          { label: "😅 'Jaja chance un poquito, pero ya calma bro'", reply: "*llora más fuerte* 😭 ¡Lo sabía! ¡El Alonso los trae a todos controlados!" }
        ]
      );
    }
  };

  if (typeof startCinematic === 'function') {
    startCinematic('v7_fer_cry', 7.2, '😭 FER SE QUIEBRA EN LLANTO', cleanupTears, 'ACTO I • LA CONFESIÓN DE FER');
  } else {
    cleanupTears();
  }
};

window.V7.showBossBanner = function (txt, col = '#70e000', durationMs = 2200) {
  if (!this.hulkBannerEl) {
    const container = document.getElementById('game-container') || document.body;
    const el = document.createElement('div');
    el.id = 'v7-hulk-banner';
    Object.assign(el.style, {
      position: 'absolute', top: '108px', left: '50%', transform: 'translateX(-50%)',
      zIndex: '46', display: 'none', padding: '7px 18px', borderRadius: '999px',
      background: 'rgba(10,24,12,0.92)', border: '2px solid #70e000', color: '#ffffff',
      fontFamily: "'Fredoka', sans-serif", fontSize: '0.84rem', fontWeight: '900',
      boxShadow: '0 6px 24px rgba(0,0,0,0.6)', pointerEvents: 'none',
      textAlign: 'center', maxWidth: 'min(92vw, 620px)'
    });
    container.appendChild(el);
    this.hulkBannerEl = el;
  }
  this.hulkBannerEl.style.borderColor = col;
  this.hulkBannerEl.textContent = txt;
  this.hulkBannerEl.style.display = 'block';
  if (window.UIController && typeof window.UIController.setBossTelegraph === 'function') {
    window.UIController.setBossTelegraph(txt);
  }
  clearTimeout(this.hulkBannerEl._t);
  this.hulkBannerEl._t = setTimeout(() => { this.hulkBannerEl.style.display = 'none'; }, durationMs);
};

window.V7.showHulkActionBanner = function (txt, col = '#70e000') {
  this.showBossBanner(txt, col, 2200);
};

// ==================== 14. FASES TITÁN ARMONIZADAS CON MAIN.JS / MAPA.JS v8 ====================
// Valores oficiales v8 (no se sobreescriben al alza):
//  - Fer: 840 HP (3F)           - Hulk Rudolf: 1280 HP (4F)
//  - Electro Mateo: 1420 HP (4F) - Señor Demonio: 1850 HP (5F)
//  - El Calaca: 35 esquives (5 etapas) - Alonso Psicópata: 1650 HP (5 etapas)
window.V7.installTitanPhasesForAllBosses = function () {
  // 1) FER (840 HP • Fase Titán al 22% HP + Escena de llanto al derrotarlo)
  if (typeof window.startBullyFight === 'function' && !window.startBullyFight._v8Wrapped) {
    const _sB = window.startBullyFight;
    window.startBullyFight = function () {
      window.V7.clearTitanState('fer');
      state.ferCrySeen = false;
      _sB();
      if (bully && (!bully.maxHp || bully.maxHp > 900)) { bully.hp = bully.maxHp = 840; }
    };
    window.startBullyFight._v8Wrapped = true;
  }
  if (typeof window.damageBully === 'function' && !window.damageBully._v8Wrapped) {
    const _dB = window.damageBully;
    window.damageBully = function (dmg) {
      if (!bully || !bully.active) return;
      const wasActive = bully.active;
      _dB(dmg);
      if (bully.active && bully.hp <= bully.maxHp * 0.22) {
        window.V7.triggerBossTitanForm(
          'fer', bully, 1.92, 0xff003c,
          '🥊👑 FER TITÁN GUINDA (FASE FINAL GIGANTE)',
          '¡NO VOY A PERDER FRENTE A TODA LA ESCUELA! ¡SÉ QUE EL ALONSO TE MANDÓ!',
          typeof CINE_PROFILES !== 'undefined' ? CINE_PROFILES.fer : null
        );
      }
      if (wasActive && !bully.active && state.bullyDefeated) {
        window.V7.clearTitanState('fer');
        setTimeout(() => {
          if (typeof endCinematic === 'function' && typeof cine !== 'undefined' && cine.active && cine.type === 'fer_victory') {
            endCinematic();
          }
          window.V7.playFerCryingCinematic();
        }, 120);
      }
    };
    window.damageBully._v8Wrapped = true;
  }

  // 2) HULK RUDOLF (1280 HP • Fase Titán al 20% HP)
  if (typeof window.startHulkFight === 'function' && !window.startHulkFight._v8Wrapped) {
    const _sH = window.startHulkFight;
    window.startHulkFight = function () {
      window.V7.clearTitanState('hulk');
      _sH();
      if (hulkBoss && (!hulkBoss.maxHp || hulkBoss.maxHp > 1350)) { hulkBoss.hp = hulkBoss.maxHp = 1280; }
    };
    window.startHulkFight._v8Wrapped = true;
  }
  if (typeof window.damageHulk === 'function' && !window.damageHulk._v8Wrapped) {
    const _dH = window.damageHulk;
    window.damageHulk = function (dmg) {
      if (!hulkBoss || !hulkBoss.active) return;
      _dH(dmg);
      if (hulkBoss.active && hulkBoss.hp <= hulkBoss.maxHp * 0.20) {
        window.V7.triggerBossTitanForm(
          'hulk', hulkBoss, 2.48, 0xb5ff00,
          '☢️👑 TITAN HULK RUDOLF SUPREMO (FASE FINAL)',
          '¡¡HULK RUDOLF CRECER MÁS QUE EL EDIFICIO!! ¡¡NADA DETENER MI FURIA GAMMA!!',
          typeof CINE_PROFILES !== 'undefined' ? CINE_PROFILES.hulk : null
        );
      } else if (!hulkBoss.active) {
        window.V7.clearTitanState('hulk');
      }
    };
    window.damageHulk._v8Wrapped = true;
  }

  // 3) ELECTRO MATEO (1420 HP • Fase Titán al 18% HP)
  if (typeof window.startElectroMateoFight === 'function' && !window.startElectroMateoFight._v8Wrapped) {
    const _sE = window.startElectroMateoFight;
    window.startElectroMateoFight = function () {
      window.V7.clearTitanState('electro');
      _sE();
      if (electroBoss && (!electroBoss.maxHp || electroBoss.maxHp > 1500)) { electroBoss.hp = electroBoss.maxHp = 1420; }
    };
    window.startElectroMateoFight._v8Wrapped = true;
  }
  if (typeof window.damageElectroMateo === 'function' && !window.damageElectroMateo._v8Wrapped) {
    const _dE = window.damageElectroMateo;
    window.damageElectroMateo = function (dmg) {
      if (!electroBoss || !electroBoss.active) return;
      _dE(dmg);
      if (electroBoss.active && electroBoss.hp <= electroBoss.maxHp * 0.18) {
        window.V7.triggerBossTitanForm(
          'electro', electroBoss, 2.15, 0x00f5ff,
          '⚡👑 ELECTRO MATEO DIOS DEL RAYO (FASE FINAL)',
          '¡¡ABSORBÍ TODA LA SUBESTACIÓN DE HERMOSILLO!! ¡¡SOY UN TITÁN ELÉCTRICO!!',
          electroBoss.profile || null
        );
      } else if (!electroBoss.active) {
        window.V7.clearTitanState('electro');
      }
    };
    window.damageElectroMateo._v8Wrapped = true;
  }

  // 4) SEÑOR DEMONIO (1850 HP • Fase Titán al 16% HP)
  if (typeof hellDemon !== 'undefined' && hellDemon) {
    hellDemon.maxHp = 1850;
    hellDemon.hp = Math.min(hellDemon.hp || 1850, 1850);
  }
  if (typeof window.damageHellDemon === 'function' && !window.damageHellDemon._v8Wrapped) {
    const _dD = window.damageHellDemon;
    window.damageHellDemon = function (dmg) {
      if (!hellDemon || !hellDemon.alive) return;
      _dD(dmg);
      if (hellDemon.alive && hellDemon.hp <= hellDemon.maxHp * 0.16) {
        window.V7.triggerBossTitanForm(
          'demon', hellDemon, 2.75, 0xff4800,
          '👹🔥 EMPERADOR DEMONIO COLOSAL (FASE FINAL)',
          '¡¡EL INFRAMUNDO SE ALZA CONMIGO!! ¡¡SERÉ EL ÚLTIMO EXTRAORDINARIO DE TU VIDA!!',
          typeof CINE_PROFILES !== 'undefined' ? CINE_PROFILES.demon : null
        );
      } else if (!hellDemon.alive) {
        window.V7.clearTitanState('demon');
      }
    };
    window.damageHellDemon._v8Wrapped = true;
  }

  // 5) EL CALACA (35 esquives • 5 etapas unificadas en v8 + Forma Titán al quedar 5 esquives)
  if (typeof window.startSansFight === 'function' && !window.startSansFight._v8Wrapped) {
    const _sS = window.startSansFight;
    window.startSansFight = function () {
      window.V7.clearTitanState('sans');
      _sS();
      if (sansBoss) {
        sansBoss.dodgesLeft = sansBoss.maxDodges = 35;
        sansBoss.v7Stage = 1;
        if (typeof updateBossBar === 'function') updateBossBar(35, 35);
      }
    };
    window.startSansFight._v8Wrapped = true;
  }
  if (typeof window.tryHitSans === 'function' && !window.tryHitSans._v8Wrapped) {
    const _tS = window.tryHitSans;
    window.tryHitSans = function (dmg) {
      _tS(dmg);
      if (!sansBoss || !sansBoss.active) {
        window.V7.clearTitanState('sans');
        return;
      }
      if (sansBoss.dodgesLeft <= 10 && sansBoss.dodgesLeft > 5 && (sansBoss.v7Stage || 1) < 4) {
        sansBoss.v7Stage = 4;
        const bt = document.getElementById('boss-title');
        if (bt) bt.textContent = '💀 EL CALACA (ETAPA 4/5 — TORMENTA DE HUESOS)';
        if (typeof spawnSansBoneWall === 'function') {
          spawnSansBoneWall(false);
          setTimeout(() => { if (sansBoss && sansBoss.active) spawnSansBoneWall(true); }, 650);
        }
      }
      if (sansBoss.dodgesLeft <= 5 && sansBoss.dodgesLeft > 0) {
        window.V7.triggerBossTitanForm(
          'sans', sansBoss, 2.05, 0x00f5ff,
          '💀👑 EL CALACA OMEGA (ETAPA 5/5 — JUICIO FINAL)',
          'jeje... querías ver mi forma real de jefe final? ¡PREPÁRATE PARA EL PEOR RATO DE TU VIDA!',
          typeof CINE_PROFILES !== 'undefined' ? CINE_PROFILES.calaca : null
        );
      }
    };
    window.tryHitSans._v8Wrapped = true;
  }

  // 6) ALONSO PSICÓPATA (1650 HP • 5 etapas unificadas en v8 + Forma Titán al 16% HP)
  if (typeof window.startPsychoAlonsoFight === 'function' && !window.startPsychoAlonsoFight._v8Wrapped) {
    const _sP = window.startPsychoAlonsoFight;
    window.startPsychoAlonsoFight = function () {
      window.V7.clearTitanState('psycho');
      _sP();
      if (psychoAlonso && (!psychoAlonso.maxHp || psychoAlonso.maxHp > 1750)) {
        psychoAlonso.hp = psychoAlonso.maxHp = 1650;
      }
    };
    window.startPsychoAlonsoFight._v8Wrapped = true;
  }
  if (typeof window.damagePsychoAlonso === 'function' && !window.damagePsychoAlonso._v8Wrapped) {
    const _dP = window.damagePsychoAlonso;
    window.damagePsychoAlonso = function (dmg) {
      if (!psychoAlonso || !psychoAlonso.active) return;
      _dP(dmg);
      if (psychoAlonso.active && psychoAlonso.hp <= psychoAlonso.maxHp * 0.16) {
        window.V7.triggerBossTitanForm(
          'psycho', psychoAlonso, 2.15, 0xff0054,
          '🧠👑 ALONSO OVERLORD 999MS (ETAPA 5/5 — TITÁN GLITCH)',
          '¡¡SOY EL ADMINISTRADOR DEL SERVIDOR!! ¡¡VOY A BORRAR TU PARTIDA DE LA EXISTENCIA!!',
          typeof CINE_PROFILES !== 'undefined' ? CINE_PROFILES.psycho : null
        );
      } else if (!psychoAlonso.active) {
        window.V7.clearTitanState('psycho');
      }
    };
    window.damagePsychoAlonso._v8Wrapped = true;
  }
};
// ==================== FIN DE PARTE 3 DE 4 DE JS/AUDIO.JS — PEGA PARTE 4/4 JUSTO DEBAJO ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/AUDIO.JS (EDICIÓN UNIFICADA v8) — PARTE 4 DE 5
// =================================================================================================
// Incluye:
// [15] Failsafe global en endCinematic() + Wrapper de damageUfo() que respeta el escudo de drones
// [16] Director Cinematográfico v8 (Bloque 1):
//      - v7_kameja (doble hélice de plasma, anillos de choque y voz anime por formantes)
//      - v7_genkidama (45 orbes, esfera colosal, audio.tone corregido y supernova)
//      - v7_titan_awakening (crecimiento a escala Titán y relámpago)
//      - v7_fer_cry (confesión y llanto 3D de Fer)
// =================================================================================================

window.V7.installCinematicEngine = function () {
  const _prevUpdateCine = window.updateCinematicV3 || window.updateCinematic;

  // Failsafe definitivo: al terminar o saltar cualquier cinemática, purga FX y restaura flags/clases
  if (typeof window.endCinematic === 'function' && !window.endCinematic._v8Wrapped) {
    const _origEnd = window.endCinematic;
    window.endCinematic = function () {
      const activeType = (typeof cine !== 'undefined' && cine.active) ? cine.type : null;
      if (activeType === 'v7_kameja' && window.V7.kameja.stateObj && !window.V7.kameja.stateObj.dmgDone) {
        window.V7.kameja.applyDamage();
      }
      if (activeType === 'v7_genkidama' && window.V7.genkidama.stateObj && !window.V7.genkidama.stateObj.dmgDone) {
        window.V7.genkidama.applySupernovaDamage();
      }
      if (activeType === 'ufo_peace' && typeof player !== 'undefined' && player && player.mesh) {
        player.mesh.root.position.set(player.pos.x, player.pos.y, player.pos.z);
        player.mesh.root.visible = !state.firstPerson;
      }
      window.V7.purgeAllFX();
      window.V7.kameja.stateObj = null;
      window.V7.genkidama.stateObj = null;
      state.kamejaActive = false;
      state.genkidamaActive = false;
      if (document && document.body) {
        document.body.classList.remove('kameja-active', 'genkidama-active');
      }
      _origEnd();
    };
    window.endCinematic._v8Wrapped = true;
  }

  // Wrapper de damageUfo que respeta el escudo de drones (boss-shielded) antes del derribo final
  if (typeof window.damageUfo === 'function' && !window.damageUfo._v8Wrapped) {
    const _origDmgUfo = window.damageUfo;
    window.damageUfo = function (dmg) {
      if (!state.ufoActive) return;

      // Respetar estrictamente el escudo de drones activos
      if (window.V7.isUfoShielded()) {
        if (typeof audio !== 'undefined' && audio.playShieldHit) audio.playShieldHit();
        if (typeof spawnFloatingNum === 'function' && typeof ufoBoss !== 'undefined' && ufoBoss) {
          spawnFloatingNum(
            ufoBoss.position.clone().add(new THREE.Vector3(0, 3.4, 0)),
            '🛡️ ¡DESTRUYE LOS DRONES PRIMERO!',
            '#00f5ff'
          );
        }
        return;
      }

      const beforeHp = state.ufoHp;
      if (beforeHp - dmg <= 0) {
        state.ufoActive = false;
        state.ufoHp = 0;
        if (typeof resolveQTE === 'function') resolveQTE(false);
        if (typeof ufoDrones !== 'undefined') {
          ufoDrones.forEach(d => { if (d && d.mesh && typeof scene !== 'undefined') scene.remove(d.mesh); });
          ufoDrones = [];
        }
        if (typeof ufoShieldMesh !== 'undefined' && ufoShieldMesh) ufoShieldMesh.visible = false;
        if (document && document.body) document.body.classList.remove('boss-shielded', 'boss-titan');
        const bh = document.getElementById('boss-hud');
        if (bh) bh.classList.remove('active');
        if (typeof gainXP === 'function') gainXP(240);
        if (typeof unlockWeapon === 'function') unlockWeapon(4, 'Blaster Alienígena');
        if (typeof startCinematic === 'function') {
          startCinematic('v7_ufo_war_win', 7.2, '👽💥 ¡PLATILLO JEFE DERRIBADO!', () => {
            if (typeof ufoBoss !== 'undefined' && ufoBoss) ufoBoss.visible = false;
            if (typeof showEnding === 'function') showEnding(2);
          }, 'FINAL 2 / 7 • VICTORIA EN HERMOSILLO');
        } else if (typeof showEnding === 'function') {
          showEnding(2);
        }
        return;
      }
      _origDmgUfo(dmg);
    };
    window.damageUfo._v8Wrapped = true;
  }

  // Director de cinemáticas v8
  window.updateCinematicV3 = window.updateCinematic = function (dt) {
    if (typeof cine === 'undefined' || !cine || !cine.active) return;

    // ---------------------------------------------------------------------------------------------
    // A) KAMEJA v2 (DOBLE HÉLICE, ANILLOS DE CHOQUE, VOZ ANIME REAL Y LIMPIEZA SEGURA)
    // ---------------------------------------------------------------------------------------------
    if (cine.type === 'v7_kameja') {
      cine.t += dt;
      if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
      const ks = window.V7.kameja.stateObj;
      if (!ks) { endCinematic(); return; }

      const px = player.pos.x, py = player.pos.y, pz = player.pos.z;
      const fwd = ks.dir;
      const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
      const hero = (typeof SQUAD !== 'undefined' && SQUAD[state.charId]) ? SQUAD[state.charId] : { name: 'Héroe' };

      ks.auraG.position.set(px, py, pz);
      ks.auraG.rotation.y += dt * 7.5;

      // TIEMPO 1 (0.0s – 3.0s): Carga de Ki ("KA... ME... HA... ME...")
      if (cine.t < 3.0) {
        const k = cineEase(cine.t / 3.0);
        cineCue('v7_km_voice', 0.08, () => audio.playKamehamehaVocalCharge());
        cineCue('v7_km_r1', 0.72, () => { shakeTimer = 0.25; spawnCineRing(px, py + 0.35, pz, 0x00f5ff, 12, 18); });
        cineCue('v7_km_r2', 1.40, () => { shakeTimer = 0.35; spawnCineRing(px, py + 0.35, pz, 0xffffff, 15, 22); });
        cineCue('v7_km_r3', 2.15, () => { shakeTimer = 0.55; cineFlash('#00d9ff', 0.35); spawnCineRing(px, py + 0.35, pz, 0x00f5ff, 19, 26); });

        if (player.mesh) {
          player.mesh.root.rotation.y = player.rotY;
          player.mesh.upper.rotation.y = -0.82;
          player.mesh.upper.rotation.x = 0.16;
          player.mesh.leftArm.rotation.set(-0.98, 0, -0.48);
          player.mesh.rightArm.rotation.set(-0.98, 0, 0.48);
        }

        const handPos = player.pos.clone().add(new THREE.Vector3(0, 1.12, 0)).addScaledVector(right, 0.56);
        ks.orbG.visible = true;
        ks.orbG.position.copy(handPos);
        ks.orbG.scale.setScalar(0.45 + k * 1.65 + Math.sin(cine.t * 42) * 0.16);
        ks.orbG.rotation.y += dt * 12;
        ks.orbG.rotation.x += dt * 8;
        ks.auraG.scale.setScalar(0.85 + k * 0.6 + Math.sin(cine.t * 28) * 0.1);

        if (typeof spawnParticles === 'function') {
          spawnParticles(
            player.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 0.4, (Math.random() - 0.5) * 4)),
            5, 0x00e5ff, 3.5, 10, 0.55, 0.20
          );
        }

        const ang = player.rotY + cineLerp(-1.25, 0.92, k);
        const rad = cineLerp(8.4, 3.9, k);
        cineSetCam(
          px + Math.sin(ang) * rad, py + cineLerp(3.6, 1.55, k), pz + Math.cos(ang) * rad,
          px, py + 1.32, pz, cineLerp(58, 36, k), -0.06
        );

        const words = cine.t < 0.72
          ? '🔥 ¡KAAA...'
          : (cine.t < 1.35 ? '🔥 ¡KAAA... MEEE...' : (cine.t < 2.0 ? '🔥⚡ ¡KAAA... MEEE... HAAA...' : '🔥⚡ ¡KAAA... MEEE... HAAA... MEEE...!!'));
        setCineSubtitle(words, `${hero.name} • KAMEJA`, hero);
      }
      // TIEMPO 2 (3.0s – 6.4s): Disparo de plasma colosal
      else {
        const k = cineEase((cine.t - 3.0) / 3.4);
        cineCue('v7_km_fire', 3.02, () => {
          cineFlash('#ffffff', 0.96);
          shakeTimer = 2.8;
          audio.playKamehamehaVocalBlast();
          spawnCineRing(px, py + 1.3, pz, 0xffffff, 30, 34);
          spawnCineRing(px, py + 1.3, pz, 0x00d9ff, 24, 28);
          window.V7.kameja.applyDamage();
        });

        if (player.mesh) {
          player.mesh.upper.rotation.set(0.24, 0, 0);
          player.mesh.leftArm.rotation.set(-1.62, 0, -0.18);
          player.mesh.rightArm.rotation.set(-1.62, 0, 0.18);
        }
        ks.orbG.visible = false;
        ks.beamG.visible = true;
        ks.beamG.position.set(px, py + 1.35, pz);
        ks.beamG.rotation.y = player.rotY;

        const fade = k > 0.74 ? Math.max(0.02, 1 - (k - 0.74) / 0.26) : 1.0;
        const pulse = fade * (1.0 + Math.sin(cine.t * 48) * 0.14);
        ks.beamG.scale.set(pulse, pulse, 1.0);
        ks.helixG.rotation.z += dt * 14;
        ks.shockRings.forEach((sr, idx) => {
          sr.rotation.z += dt * (8 + idx);
          sr.position.z += dt * 36;
          if (sr.position.z > 64) sr.position.z = 3;
        });

        if (typeof spawnParticles === 'function') {
          spawnParticles(
            player.pos.clone().addScaledVector(fwd, 8 + Math.random() * 34).add(new THREE.Vector3(0, 1.5, 0)),
            7, 0x00f5ff, 14, 9, 0.65, 0.36
          );
        }

        const camPos = player.pos.clone()
          .addScaledVector(fwd, cineLerp(3.5, 24, k))
          .addScaledVector(right, cineLerp(10, 15, k))
          .add(new THREE.Vector3(0, cineLerp(4.2, 6.2, k), 0));
        const lookAt = player.pos.clone().addScaledVector(fwd, cineLerp(10, 34, k)).add(new THREE.Vector3(0, 1.8, 0));
        cineSetCam(camPos.x, camPos.y, camPos.z, lookAt.x, lookAt.y, lookAt.z, 66, 0.06, 0.16);
        setCineSubtitle('🔥⚡ ¡¡¡HAAAAAMEEEEKAAAAMEEEEHAAAAAAAAAAAAA!!!', `${hero.name} • KAMEJA`, hero);
      }

      if (cine.t >= cine.dur) endCinematic();
      return;
    }

    // ---------------------------------------------------------------------------------------------
    // B) LA GENKIDAMA v8 (45 ORBES + ESFERA COLOSAL + audio.tone CORREGIDO + SUPERNOVA)
    // ---------------------------------------------------------------------------------------------
    if (cine.type === 'v7_genkidama') {
      cine.t += dt;
      if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
      const gs = window.V7.genkidama.stateObj;
      if (!gs) { endCinematic(); return; }

      const px = player.pos.x, py = player.pos.y, pz = player.pos.z;
      const hero = (typeof SQUAD !== 'undefined' && SQUAD[state.charId]) ? SQUAD[state.charId] : { name: 'Héroe' };

      // FASE 1 (0.0s – 4.8s): Recolección de energía
      if (cine.t < 4.8) {
        const k = cineEase(cine.t / 4.8);
        cineCue('v7_gk_start', 0.1, () => {
          audio.playGenkidamaCharge();
          if (typeof setCineVignette === 'function') setCineVignette('rgba(4,16,46,0.88)');
        });
        cineCue('v7_gk_pulse', 2.4, () => {
          shakeTimer = 0.5;
          spawnCineRing(px, py + 0.4, pz, 0x4cc9f0, 24, 22);
        });

        if (player.mesh) {
          player.mesh.root.rotation.y = player.rotY;
          player.mesh.leftArm.rotation.set(-3.08, 0, -0.22);
          player.mesh.rightArm.rotation.set(-3.08, 0, 0.22);
          player.mesh.upper.rotation.set(-0.18, 0, 0);
        }

        const s = 0.12 + k * 2.25 + Math.sin(cine.t * 18) * 0.08;
        gs.bombG.position.set(px, py + 6.5 + k * 9.5, pz);
        gs.bombG.scale.setScalar(s);
        gs.ring1.rotation.z += dt * 4.5;
        gs.ring2.rotation.y += dt * 5.2;
        gs.bShell.rotation.x += dt * 3.0;

        gs.spiritOrbs.forEach(o => {
          const prog = Math.min(1, Math.max(0, (cine.t * o.speed) - o.offset));
          const u = cineEase(prog);
          o.mesh.position.lerpVectors(o.start, gs.bombG.position, u);
          o.mesh.position.y += Math.sin(u * Math.PI) * 5.5;
          o.mesh.visible = prog < 0.98;
        });

        const ang = player.rotY + cineLerp(-0.7, 2.5, k);
        const rad = cineLerp(11, 24, k);
        cineSetCam(
          px + Math.sin(ang) * rad, py + cineLerp(2.2, 7.5, k), pz + Math.cos(ang) * rad,
          px, py + 6 + k * 7, pz, cineLerp(54, 68, k), -0.04
        );

        const subTxt = cine.t < 2.2
          ? "🙌 '¡Gente del CBTIS 011, perros de la entrada y todo Hermosillo... LEVANTEN LAS MANOS Y DENME SU ENERGÍA!'"
          : '🌌 ¡Decenas de corrientes de energía pura se concentran en una GENKIDAMA COLOSAL sobre el campus!';
        setCineSubtitle(subTxt, `${hero.name} • GENKIDAMA`, hero);
      }
      // FASE 2 (4.8s – 6.6s): Lanzamiento hacia el objetivo
      else if (cine.t < 6.6) {
        const k = cineEaseIn((cine.t - 4.8) / 1.8);
        cineCue('v7_gk_throw', 4.85, () => {
          cineFlash('#90f1ef', 0.55);
          shakeTimer = 0.8;
          // Corregido: usa audio.tone() real con prioridad SFX
          audio.tone(360, 120, 0.8, 'sawtooth', 0.12, 0, 'sfx', { priority: true });
          gs.startBombPos.copy(gs.bombG.position);
          gs.spiritOrbs.forEach(o => { o.mesh.visible = false; });
        });
        if (player.mesh) {
          player.mesh.leftArm.rotation.set(-1.5, 0, 0);
          player.mesh.rightArm.rotation.set(-1.5, 0, 0);
          player.mesh.upper.rotation.set(0.28, 0, 0);
        }
        gs.bombG.position.lerpVectors(gs.startBombPos, gs.impactPos, k);
        gs.ring1.rotation.z += dt * 9;
        gs.ring2.rotation.y += dt * 9;
        if (typeof spawnParticles === 'function') {
          spawnParticles(gs.bombG.position.clone(), 6, 0x4cc9f0, 10, 6, 0.55, 0.42);
        }

        cineSetCam(
          gs.impactPos.x + 20, 14 - k * 5, gs.impactPos.z + 22,
          gs.bombG.position.x, gs.bombG.position.y, gs.bombG.position.z, 64, 0.05
        );
        setCineSubtitle("🌌🔥 '¡¡TOMA TODA LA FUERZA DEL CBTIS 011!! ¡¡HAAAAAAAA!!'", `${hero.name} • GENKIDAMA`, hero);
      }
      // FASE 3 (6.6s – 9.2s): Explosión Supernova
      else {
        const k = cineEaseOut((cine.t - 6.6) / 2.6);
        cineCue('v7_gk_boom', 6.62, () => {
          cineFlash('#ffffff', 1.0);
          shakeTimer = 2.6;
          audio.playGenkidamaImpact();
          gs.bombG.visible = false;
          gs.novaG.visible = true;
          spawnCineRing(gs.impactPos.x, 1.0, gs.impactPos.z, 0xffffff, 38, 36);
          spawnCineRing(gs.impactPos.x, 2.2, gs.impactPos.z, 0x00f5ff, 34, 30);
          window.V7.genkidama.applySupernovaDamage();
        });

        const expScale = 1.0 + k * 7.5;
        gs.novaG.scale.setScalar(expScale);
        gs.nCore.material.opacity = Math.max(0, 1 - k * 1.1);
        gs.nShell.material.opacity = Math.max(0, 0.65 - k * 0.65);
        gs.nRing.rotation.z += dt * 8;
        if (typeof spawnParticles === 'function') {
          spawnParticles(
            gs.impactPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 14, 3, (Math.random() - 0.5) * 14)),
            8, 0x00f5ff, 16, 14, 0.9, 0.45
          );
        }

        cineOrbitCam(gs.impactPos.x, 3, gs.impactPos.z, 34, 0.4, 2.2, 12, 18, k, 68, -0.05);
        setCineSubtitle(
          '💥🌌 ¡EXPLOSIÓN SUPERNOVA! ¡La luz de la Genkidama se ve desde el Cerro de la Campana!',
          'Impacto Divino',
          typeof CINE_PROFILES !== 'undefined' ? CINE_PROFILES.narrador : null
        );
      }

      if (cine.t >= cine.dur) endCinematic();
      return;
    }

    // ---------------------------------------------------------------------------------------------
    // C) TRANSFORMACIÓN TITÁN (FASE FINAL GIGANTE)
    // ---------------------------------------------------------------------------------------------
    if (cine.type === 'v7_titan_awakening') {
      cine.t += dt;
      if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
      const tc = window.V7._activeTitanCine;
      if (!tc || !tc.bossObj) { endCinematic(); return; }
      const u = Math.min(1, cine.t / cine.dur);
      const k = cineEase(u);

      cineCue('v7_tit_flash', 0.2, () => {
        cineFlash('#' + tc.auraHex.toString(16).padStart(6, '0'), 0.82);
        shakeTimer = 1.4;
        spawnCineRing(tc.pos.x, 0.5, tc.pos.z, tc.auraHex, 24, 22);
        if (typeof spawnCineLightningBolt === 'function') {
          spawnCineLightningBolt(tc.pos.x, 28, tc.pos.z, tc.pos.x, 2.0, tc.pos.z, tc.auraHex);
        }
      });
      cineCue('v7_tit_boom', 2.4, () => {
        cineFlash('#ffffff', 0.72);
        shakeTimer = 1.0;
        audio.playShockwave();
        spawnCineRing(tc.pos.x, 1.5, tc.pos.z, 0xffffff, 26, 26);
      });

      const curSc = cineLerp(tc.startSc, tc.targetScale, k);
      if (tc.bossObj.mesh && tc.bossObj.mesh.bodyWrap) tc.bossObj.mesh.bodyWrap.scale.setScalar(curSc);
      if (tc.bossObj.mesh && tc.bossObj.mesh.leftArm) tc.bossObj.mesh.leftArm.rotation.x = -2.6 * Math.sin(k * Math.PI);
      if (tc.bossObj.mesh && tc.bossObj.mesh.rightArm) tc.bossObj.mesh.rightArm.rotation.x = -2.6 * Math.sin(k * Math.PI);

      if (typeof spawnParticles === 'function') {
        spawnParticles(
          tc.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 3)),
          6, tc.auraHex, 9, 9, 0.8, 0.28
        );
      }
      cineOrbitCam(
        tc.pos.x, 1.5, tc.pos.z,
        cineLerp(9.5, 14.5, k), 0.1, 3.0, 2.0, 6.2, k, cineLerp(44, 58, k), -0.06
      );
      setCineSubtitle(tc.subtitleText, tc.titleText, tc.profileObj);

      if (cine.t >= cine.dur) endCinematic();
      return;
    }

    // ---------------------------------------------------------------------------------------------
    // D) FER DERROTADO LLORANDO
    // ---------------------------------------------------------------------------------------------
    if (cine.type === 'v7_fer_cry') {
      cine.t += dt;
      if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
      const fx = (typeof bully !== 'undefined' && bully) ? bully.pos.x : -42;
      const fz = (typeof bully !== 'undefined' && bully) ? bully.pos.z : 20;

      cineCue('fer_cry_sfx', 0.3, () => audio.playFerCry());
      cineCue('fer_cry_sfx2', 3.4, () => audio.playFerCry());

      if (Math.random() < 0.45 && typeof spawnParticles === 'function') {
        spawnParticles(new THREE.Vector3(fx, 1.65, fz), 2, 0x4cc9f0, 2.4, 2.2, 0.65, 0.12);
      }
      if (typeof bully !== 'undefined' && bully && bully.mesh && bully.mesh.headG) {
        bully.mesh.headG.rotation.z = Math.sin(cine.t * 14) * 0.18;
      }

      const ferProf = typeof CINE_PROFILES !== 'undefined' ? CINE_PROFILES.fer : null;
      if (cine.t < 3.6) {
        cineOrbitCam(fx, 0.6, fz, 6.4, 0.2, 1.6, 2.4, 1.7, cine.t / 3.6, 44);
        setCineSubtitle("😭 Fer cae de rodillas llorando a mares: '*snif... snif...* ¡No puede ser... me humillaron en mis propias canchas!'", 'Fer (Llorando)', ferProf);
      } else {
        cineSetCam(fx + Math.sin(cine.t * 1.1) * 4.4, 1.8, fz + Math.cos(cine.t * 1.1) * 4.4, fx, 1.45, fz, 38);
        setCineSubtitle("😭 Fer: '¿Por qué me derrotaste?... *snif*... Dime la verdad: ¿es porque te está manipulando el Alonso?'", 'Fer (Confesión)', ferProf);
      }

      if (cine.t >= cine.dur) endCinematic();
      return;
    }

    // Delega el resto de cinemáticas v8 al bloque 2 (definido en la Parte 5 de 5)
    if (typeof window.V7._updateCinematicPart2 === 'function') {
      if (window.V7._updateCinematicPart2(dt)) return;
    }

    if (_prevUpdateCine) _prevUpdateCine(dt);
  };
};
// ==================== FIN DE PARTE 4 DE 5 DE JS/AUDIO.JS — PEGA PARTE 5/5 JUSTO DEBAJO ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/AUDIO.JS (EDICIÓN UNIFICADA v8) — PARTE 5 DE 6
// =================================================================================================
// Incluye:
// [17] Director Cinematográfico v8 (Bloque 2):
//      - hulk_accident (origen + transformación + guía táctica clara)
//      - ufo_peace (Final 1: 3 aliens 3D, rayo tractor y salto hiperespacial)
//      - v7_ufo_war_win (Final 2: caída en espiral y explosión del Platillo Jefe)
// [18] Sendero 3D Luminoso Multi-Dimensión (initMissionTrail3D / updateMissionTrail3D)
// =================================================================================================

// ==================== 17. DIRECTOR CINEMATOGRÁFICO v8 (BLOQUE 2) ====================
window.V7._updateCinematicPart2 = function (dt) {
  if (typeof cine === 'undefined' || !cine || !cine.active) return false;

  const getProf = (key, fallback = null) => {
    try {
      if (typeof CINE_PROFILES !== 'undefined' && CINE_PROFILES && CINE_PROFILES[key]) {
        return CINE_PROFILES[key];
      }
    } catch (_) {}
    return fallback;
  };

  const getSqProf = (idx) => {
    try {
      if (typeof getSquadProfile === 'function') return getSquadProfile(idx);
      if (typeof SQUAD !== 'undefined' && SQUAD[idx]) return SQUAD[idx];
    } catch (_) {}
    return null;
  };

  // -----------------------------------------------------------------------------------------------
  // E) CINEMÁTICA DE HULK RUDOLF (PASO 1: ORIGEN -> PASO 2: MUTACIÓN -> PASO 3: GUÍA TÁCTICA)
  // -----------------------------------------------------------------------------------------------
  if (cine.type === 'hulk_accident') {
    cine.t += dt;
    if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
    const bx = (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.pos) ? hulkBoss.pos.x : -56;
    const bz = (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.pos) ? hulkBoss.pos.z : -42;

    if (cine.t < 2.6) {
      const k = cineEase(cine.t / 2.6);
      cineCue('hk_s1', 0.2, () => {
        if (typeof audio !== 'undefined' && audio.playHeartbeat) audio.playHeartbeat();
      });
      cineSetCam(
        cineLerp(bx + 15, bx + 10, k),
        cineLerp(3.2, 2.1, k),
        cineLerp(bz + 7, bz + 3, k),
        bx + 8, 1.1, bz + 2, 46
      );
      if (typeof spawnParticles === 'function') {
        spawnParticles(new THREE.Vector3(bx + 8, 1.3, bz + 2), 4, 0x70e000, 3, 5, 0.6, 0.18);
      }
      setCineSubtitle(
        'PASO 1: Rudolf se tomó por accidente una soda mezclada con el barril verde radiactivo del Lab 102...',
        'Origen del Accidente',
        getSqProf(3)
      );
    } else if (cine.t < 5.4) {
      const k = cineEase((cine.t - 2.6) / 2.8);
      cineCue('hk_s2', 2.65, () => {
        shakeTimer = 0.9;
        cineFlash('#38b000', 0.85);
        if (typeof audio !== 'undefined' && audio.playGammaRoar) audio.playGammaRoar();
        if (typeof spawnCineRing === 'function') spawnCineRing(bx, 0.5, bz, 0x70e000, 18, 18);
        if (typeof spawnCineLightningBolt === 'function') {
          spawnCineLightningBolt(bx, 24, bz, bx, 2.0, bz, 0xb5ff00);
        }
      });
      if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.mesh) {
        if (hulkBoss.mesh.bodyWrap) hulkBoss.mesh.bodyWrap.scale.setScalar(cineLerp(1.0, 1.85, k));
        if (hulkBoss.mesh.leftArm) hulkBoss.mesh.leftArm.rotation.x = -2.5 * Math.sin(k * Math.PI);
        if (hulkBoss.mesh.rightArm) hulkBoss.mesh.rightArm.rotation.x = -2.5 * Math.sin(k * Math.PI);
      }
      cineOrbitCam(bx, 1.0, bz, 10.5, 0.3, 2.8, 2.2, 5.2, k, 50, -0.05);
      if (typeof spawnParticles === 'function') {
        spawnParticles(new THREE.Vector3(bx, 2.5, bz), 6, 0x70e000, 9, 8, 0.85, 0.28);
      }
      setCineSubtitle(
        'PASO 2: ¡La radiación gamma hace crecer a Rudolf al doble y lo vuelve el colosal HULK RUDOLF!',
        'Mutación Gamma',
        getProf('hulk')
      );
    } else {
      const k = cineEase((cine.t - 5.4) / Math.max(0.1, cine.dur - 5.4));
      cineCue('hk_s3', 5.6, () => {
        shakeTimer = 0.8;
        cineFlash('#d9ed92', 0.55);
        if (typeof audio !== 'undefined' && audio.playRockSmash) audio.playRockSmash();
        if (typeof spawnCineRing === 'function') spawnCineRing(bx, 0.4, bz, 0xb5ff00, 22, 22);
      });
      cineSetCam(
        cineLerp(bx + 9, bx, k),
        cineLerp(3.2, 5.2, k),
        cineLerp(bz + 11, bz + 19, k),
        bx, 2.8, bz, 54
      );
      setCineSubtitle(
        'CÓMO CURARLO: 1) Cuando embista, ponte detrás de un pilar o barril gamma para aturdirlo. 2) Esquiva rocas y saltos con Shift.',
        'Guía de Combate',
        getProf('izak')
      );
    }

    if (cine.t >= cine.dur) endCinematic();
    return true;
  }

  // -----------------------------------------------------------------------------------------------
  // F) FINAL 1: AMIGOS DE LOS OVNIS (3 ALIENS 3D + ABDUCCIÓN EN RAYO TRACTOR + SALTO HIPERESPACIAL)
  // -----------------------------------------------------------------------------------------------
  if (cine.type === 'ufo_peace') {
    cine.t += dt;
    if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
    const hasUfo = typeof ufoBoss !== 'undefined' && ufoBoss;

    cineCue('v7_f1_aliens', 2.0, () => {
      cineFlash('#06d6a0', 0.65);
      if (typeof audio !== 'undefined' && audio.playPortal) audio.playPortal();
      window.V7._f1Aliens = [];
      [-3.2, 0, 3.2].forEach((ox, idx) => {
        const ag = new THREE.Group();
        const aMat = new THREE.MeshLambertMaterial({ color: 0x06d6a0 });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.0, 10), aMat);
        body.position.y = 0.85;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), aMat);
        head.scale.set(1, 1.25, 0.9);
        head.position.y = 1.65;
        const eyeM = new THREE.MeshBasicMaterial({ color: 0x09090d });
        const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeM);
        e1.position.set(-0.16, 1.68, 0.34);
        const e2 = e1.clone();
        e2.position.x = 0.16;
        const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 6), aMat);
        armL.position.set(-0.44, 1.15, 0);
        armL.rotation.z = 2.4;
        const armR = armL.clone();
        armR.position.x = 0.44;
        armR.rotation.z = -2.4;
        ag.add(body, head, e1, e2, armL, armR);
        ag.position.set(2 + ox, 16, 14 + (idx === 1 ? 2.4 : 0.8));
        window.V7.trackFX(ag);
        window.V7._f1Aliens.push(ag);
      });
    });

    if (hasUfo) ufoBoss.rotation.y += dt * 2.8;

    if (cine.t < 2.2) {
      const k = cineEase(cine.t / 2.2);
      if (hasUfo) ufoBoss.position.set(2, cineLerp(32, 18.5, k), 14);
      cineOrbitCam(2, 14, 14, 30, 0.1, 1.4, -4, 4, k, 58);
      setCineSubtitle(
        '🛸 La Nave Nodriza desciende sobre el Gran Domo del CBTIS 011 encendiendo la aurora boreal...',
        'Final 1 • Contacto',
        getProf('ufo')
      );
    } else if (cine.t < 5.2) {
      const k = cineEase((cine.t - 2.2) / 3.0);
      if (window.V7._f1Aliens) {
        window.V7._f1Aliens.forEach((al, idx) => {
          al.position.y = cineLerp(16, 0.2, Math.min(1, k * 1.4));
          al.rotation.y = Math.sin(cine.t * 4 + idx) * 0.4;
        });
      }
      cineOrbitCam(2, 1.5, 14, 11.5, 0.2, 2.2, 2.2, 3.8, k, 46);
      if (typeof spawnParticles === 'function') {
        spawnParticles(new THREE.Vector3(2, 2.0, 14), 5, 0x06d6a0, 5, 6, 0.75, 0.2);
      }
      setCineSubtitle(
        "👽 Los Comandantes Alienígenas bajan al patio y declaran a la banda del 011 'Embajadores Galácticos de Sonora'!",
        'Alianza Cósmica',
        getProf('ufo')
      );
    } else if (cine.t < 7.4) {
      const k = cineEase((cine.t - 5.2) / 2.2);
      cineCue('v7_f1_lift', 5.25, () => {
        cineFlash('#00f5d4', 0.65);
        if (typeof audio !== 'undefined' && audio.playPortal) audio.playPortal();
      });
      if (typeof player !== 'undefined' && player && player.mesh) {
        player.mesh.root.visible = true;
        player.mesh.root.position.set(2, cineLerp(0.2, 17.5, k), 14);
        player.mesh.root.rotation.y += dt * 4.5;
      }
      if (window.V7._f1Aliens) {
        window.V7._f1Aliens.forEach(al => { al.position.y = cineLerp(0.2, 17.5, k); });
      }
      cineSetCam(2 + Math.sin(cine.t) * 18, 8 + k * 9, 14 + Math.cos(cine.t) * 18, 2, 8 + k * 10, 14, 54);
      setCineSubtitle(
        '✨ ¡EL RAYO TRACTOR SUBE A LA BANDA DEL 011 A BORDO DE LA NAVE!',
        'Abordando Nave',
        getSqProf(0)
      );
    } else {
      const k = cineEaseIn((cine.t - 7.4) / Math.max(0.1, cine.dur - 7.4));
      cineCue('v7_f1_warp', 7.45, () => {
        cineFlash('#ffffff', 0.9);
        if (typeof audio !== 'undefined' && audio.playLaserBeam) audio.playLaserBeam();
        if (typeof spawnCineFireworkBurst === 'function') spawnCineFireworkBurst(2, 22, 14);
        if (typeof player !== 'undefined' && player && player.mesh) player.mesh.root.visible = false;
      });
      if (hasUfo) ufoBoss.position.set(2, 18.5 + k * 140, 14 - k * 90);
      if (typeof ufoBeam !== 'undefined' && ufoBeam) ufoBeam.visible = false;
      const lx = hasUfo ? ufoBoss.position.x : 2;
      const ly = hasUfo ? ufoBoss.position.y : 40;
      const lz = hasUfo ? ufoBoss.position.z : 14;
      cineSetCam(2, 12, 42, lx, ly, lz, 68);
      setCineSubtitle(
        '🚀🌌 ¡SALTO HIPERESPACIAL! Rumbo a la galaxia con burritos de machaca y dogos infinitos.',
        'Final 1 • Completado',
        getProf('ufo')
      );
    }

    if (cine.t >= cine.dur) endCinematic();
    return true;
  }

  // -----------------------------------------------------------------------------------------------
  // G) FINAL 2 VICTORIA: DERRIBO EN ESPIRAL Y EXPLOSIÓN DEL PLATILLO JEFE
  // -----------------------------------------------------------------------------------------------
  if (cine.type === 'v7_ufo_war_win') {
    cine.t += dt;
    if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
    const hasUfo = typeof ufoBoss !== 'undefined' && ufoBoss;

    if (cine.t < 4.2) {
      const k = cineEaseIn(cine.t / 4.2);
      if (hasUfo) {
        ufoBoss.rotation.y += dt * 11;
        ufoBoss.rotation.z = Math.sin(cine.t * 14) * 0.45;
        ufoBoss.position.set(2 + Math.sin(cine.t * 5) * 8, cineLerp(22, 3.5, k), 14 + Math.cos(cine.t * 5) * 8);
        if (Math.random() < 0.65 && typeof spawnParticles === 'function') {
          spawnParticles(ufoBoss.position.clone(), 5, 0xff5400, 9, 7, 0.75, 0.35);
        }
      }
      cineCue('uw_b1', 1.2, () => {
        if (typeof audio !== 'undefined' && audio.playExplosion) audio.playExplosion();
        shakeTimer = 0.5;
      });
      cineCue('uw_b2', 2.8, () => {
        if (typeof audio !== 'undefined' && audio.playExplosion) audio.playExplosion();
        shakeTimer = 0.6;
      });
      const lx = hasUfo ? ufoBoss.position.x : 2;
      const ly = hasUfo ? ufoBoss.position.y : 10;
      const lz = hasUfo ? ufoBoss.position.z : 14;
      cineSetCam(30, 12, 42, lx, ly, lz, 56);
      setCineSubtitle(
        '🔥🛸 ¡EL PLATILLO JEFE PERDIÓ LOS MOTORES Y CAE EN ESPIRAL SOBRE HERMOSILLO!',
        'Derribo Alien',
        getProf('ufo')
      );
    } else {
      const k = cineEase((cine.t - 4.2) / Math.max(0.1, cine.dur - 4.2));
      cineCue('uw_final_boom', 4.25, () => {
        cineFlash('#ffffff', 1.0);
        shakeTimer = 1.6;
        if (typeof audio !== 'undefined' && audio.playGenkidamaImpact) audio.playGenkidamaImpact();
        if (hasUfo) ufoBoss.visible = false;
        if (typeof spawnCineRing === 'function') spawnCineRing(2, 2.0, 14, 0xff5400, 34, 30);
        if (typeof spawnCineFireworkBurst === 'function') {
          spawnCineFireworkBurst(2, 16, 14);
          spawnCineFireworkBurst(16, 20, 8);
          spawnCineFireworkBurst(-14, 20, 20);
        }
      });
      cineOrbitCam(2, 4, 14, 32, 0.5, 2.5, 10, 16, k, 60);
      setCineSubtitle(
        '🎆👽 ¡BOOOOOM! ¡HERMOSILLO Y EL CBTIS 011 SE SALVAN DE LA INVASIÓN ALIENÍGENA!',
        'Final 2 • Defensores',
        getSqProf(0)
      );
    }

    if (cine.t >= cine.dur) endCinematic();
    return true;
  }

  return false;
};

// ==================== 18. SENDERO 3D LUMINOSO MULTI-DIMENSIÓN ====================
window.V7.initMissionTrail3D = function () {
  if (this.trailDots.length || typeof scene === 'undefined') return;
  const geo = new THREE.SphereGeometry(0.24, 8, 8);
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.8 })
    );
    m.visible = false;
    m.frustumCulled = false;
    scene.add(m);
    this.trailDots.push(m);
  }
};

window.V7.hideMissionTrail3D = function () {
  for (let i = 0; i < this.trailDots.length; i++) {
    this.trailDots[i].visible = false;
  }
};

window.V7.updateMissionTrail3D = function (t) {
  if (!this.trailDots.length || typeof state === 'undefined' || !state.started) return;

  const hide = (typeof cine !== 'undefined' && cine.active) || state.photoMode || state.inCar;
  if (hide || typeof seniorGuide === 'undefined' || typeof seniorGuide.getMissions !== 'function') {
    this.hideMissionTrail3D();
    return;
  }

  const list = seniorGuide.getMissions();
  if (!Array.isArray(list) || !list.length) {
    this.hideMissionTrail3D();
    return;
  }

  const idx = (state.trackedMissionIdx >= 0 && state.trackedMissionIdx < list.length) ? state.trackedMissionIdx : 0;
  const m = list[idx];
  if (!m || !m.pos || typeof player === 'undefined' || !player.pos) {
    this.hideMissionTrail3D();
    return;
  }

  // Evitar trazar líneas absurdamente largas entre dimensiones diferentes
  const totalDist = player.pos.distanceTo(m.pos);
  if (totalDist < 4.5 || totalDist > 420) {
    this.hideMissionTrail3D();
    return;
  }

  const dir = m.pos.clone().sub(player.pos).normalize();
  const maxStepDist = Math.min(totalDist - 1.5, 28);
  const count = this.trailDots.length;

  // Color por dimensión si la misión no trae uno específico
  let dimHex = 0x00f5d4;
  if (state.inHell) dimHex = 0xff5400;
  else if (state.inMoon) dimHex = 0x90e0ef;
  else if (state.inTunnel) dimHex = 0xffd166;
  else if (state.inCentro) dimHex = 0xff4d8d;
  const finalHex = m.color || dimHex;

  for (let i = 0; i < count; i++) {
    const dot = this.trailDots[i];
    const frac = (i / count) + ((t * 0.45) % (1 / count));
    const d = Math.min(maxStepDist, 2.2 + frac * maxStepDist);
    const wave = Math.sin(t * 6 - i * 0.55) * (state.inMoon ? 0.24 : 0.14);
    dot.visible = true;
    dot.position.set(
      player.pos.x + dir.x * d,
      Math.max(0.28, player.pos.y + 0.36 + wave),
      player.pos.z + dir.z * d
    );
    dot.material.color.setHex(finalHex);
    dot.material.opacity = Math.max(0.28, 0.85 - (i / count) * 0.45);
    dot.scale.setScalar(0.68 + (1 - i / count) * 0.55);
  }
};
// ==================== FIN DE PARTE 5 DE 6 DE JS/AUDIO.JS — PEGA PARTE 6/6 JUSTO DEBAJO ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/AUDIO.JS (EDICIÓN UNIFICADA v8) — PARTE 6 DE 6 (FINAL)
// =================================================================================================
// Incluye:
// [19] Alertas tácticas en vivo (Hulk Rudolf y estado Titán) + Sincronización de audio ambiental
// [20] Atajos globales O / I + V7.boot() (cero bucles rAF duplicados; lo llama animate() de main.js)
// =================================================================================================

// ==================== 19. BUCLE DE ACTUALIZACIÓN V7 (LLAMADO DESDE MAIN.JS) ====================
window.V7._lastHulkAction = 'idle';
window.V7._lastPowerReady = { kameja: false, genki: false };

window.V7.updateFrame = function (dt = 0.016, t = 0) {
  const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0.016));

  // Actualizar ambientes y crossfade musical incluso durante exploración o combates
  if (typeof audio !== 'undefined' && typeof audio.syncEnvironment === 'function') {
    audio.syncEnvironment(safeDt);
  }

  if (typeof state === 'undefined' || !state.started) return;

  // Botones flotantes de técnicas consumibles (Kameja / Genkidama)
  if (this.kameja && typeof this.kameja.refreshBtn === 'function') this.kameja.refreshBtn();
  if (this.genkidama && typeof this.genkidama.refreshBtn === 'function') this.genkidama.refreshBtn();

  // Aviso sonoro sutil la primera vez que se compra / habilita un poder supremo
  if (state.kamejaOwned && !this._lastPowerReady.kameja) {
    if (typeof audio !== 'undefined' && audio.playPowerReady) audio.playPowerReady();
  }
  if (state.genkidamaOwned && !this._lastPowerReady.genki) {
    if (typeof audio !== 'undefined' && audio.playPowerReady) audio.playPowerReady();
  }
  this._lastPowerReady.kameja = Boolean(state.kamejaOwned);
  this._lastPowerReady.genki = Boolean(state.genkidamaOwned);

  // Sendero 3D luminoso hacia la misión activa
  if (typeof this.updateMissionTrail3D === 'function') {
    this.updateMissionTrail3D(t);
  }

  // Banners tácticos claros para Hulk Rudolf
  if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.active) {
    if (hulkBoss.action !== this._lastHulkAction) {
      this._lastHulkAction = hulkBoss.action;
      if (hulkBoss.action === 'rip_rock') {
        this.showHulkActionBanner('🪨 HULK ARRANCÓ UNA ROCA GIGANTE — ¡ESQUIVA CON SHIFT!', '#ffd166');
        if (typeof audio !== 'undefined' && audio.playBossVoice) audio.playBossVoice('hulk');
      } else if (hulkBoss.action === 'charge') {
        this.showHulkActionBanner('💨 ¡HULK EMBISTE! — ¡PONTE DETRÁS DE UN PILAR PARA ATURDIRLO!', '#00f5d4');
      } else if (hulkBoss.action === 'thunderclap') {
        this.showHulkActionBanner('👏 ¡APLAUSO SÓNICO! — ¡ALÉJATE O USA ESCUDO (N)!', '#b5ff00');
      } else if (hulkBoss.action === 'leap') {
        this.showHulkActionBanner('☄️ ¡SALTO METEORO! — ¡SAL DEL CÍRCULO ROSA DEL SUELO!', '#ff4d8d');
      } else if (hulkBoss.action === 'stunned') {
        this.showHulkActionBanner('💫 ¡HULK ATURDIDO! — ¡GOLPÉALO AHORA (x1.65 DAÑO)!', '#ffd166');
        if (typeof audio !== 'undefined' && audio.playPostureBreak) audio.playPostureBreak();
      }
    }
  } else {
    this._lastHulkAction = 'idle';
  }
};

// ==================== 20. ARRANQUE UNIFICADO V7.BOOT() ====================
window.V7.boot = function () {
  if (this.booted) return;
  this.booted = true;

  // 1) Acentos ligeros del campus (sin regenerar texturas 1024px que ya viven en mapa.js v8)
  if (typeof this.upgradeSchoolTexturesHD === 'function') this.upgradeSchoolTexturesHD();
  if (typeof this.upgradePlayerSupercar === 'function') this.upgradePlayerSupercar();
  if (typeof this.expandMapBoulevard === 'function') this.expandMapBoulevard();

  // 2) Sistemas de técnicas consumibles y catálogo unificado de tienda
  if (this.kameja && typeof this.kameja.initUI === 'function') this.kameja.initUI();
  if (this.genkidama && typeof this.genkidama.initUI === 'function') this.genkidama.initUI();
  if (typeof this.installShopUpgrades === 'function') this.installShopUpgrades();

  // Alias globales unificados
  window.triggerKamejaPower = () => this.kameja && this.kameja.cast();
  window.triggerGenkidamaPower = () => this.genkidama && this.genkidama.cast();

  // 3) Fases Titán armonizadas con v8, Director Cinematográfico v8 y Sendero 3D
  if (typeof this.installTitanPhasesForAllBosses === 'function') this.installTitanPhasesForAllBosses();
  if (typeof this.installCinematicEngine === 'function') this.installCinematicEngine();
  if (typeof this.initMissionTrail3D === 'function') this.initMissionTrail3D();

  // 4) Atajo de teclado I para LA GENKIDAMA (evita registrar el listener más de una vez)
  if (!this._keyListenerAttached) {
    this._keyListenerAttached = true;
    window.addEventListener('keydown', (e) => {
      if (typeof state === 'undefined' || !state.started) return;
      if (typeof isDialogueOpen !== 'undefined' && isDialogueOpen) return;
      if (typeof cine !== 'undefined' && cine.active) return;
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'KeyI' && this.genkidama) {
        this.genkidama.cast();
      }
    });
  }

  // 5) Exponer bandera de verificación para #boot-splash y utilidades de depuración
  window.AUDIO_V8_LOADED = true;
  if (typeof document !== 'undefined') {
    const chk = document.getElementById('chk-audio');
    if (chk) chk.classList.add('ready');
  }
};

// Inicialización segura de audio al primer gesto del usuario (compatible con navegadores modernos)
(function attachAudioUnlock() {
  if (typeof window === 'undefined' || window._cbtisAudioUnlockBound) return;
  window._cbtisAudioUnlockBound = true;
  const unlock = () => {
    try {
      if (typeof audio !== 'undefined' && audio && typeof audio.init === 'function') {
        audio.init();
      }
    } catch (_) {}
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
})();
// ==================== FIN DE JS/AUDIO.JS (EDICIÓN UNIFICADA v8 — 6/6 ARCHIVO COMPLETO) ====================