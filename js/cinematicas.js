// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/CINEMATICAS.JS (EDICIÓN UNIFICADA v8) — PARTE 1 DE 5
// =================================================================================================
// Incluye:
//  [1] Audio cinematográfico v8 (buses de audio.js v8 + Cíclope X-Men + dificultad hardcore)
//  [2] Parches CSS quirúrgicos (arregla #pa-banner oval gigante, #boss-hud cortado y contraste HUD)
//  [3] patchRuntimeVisualBugsV8() (arregla [object Object], bocinas sobre letrero, tags chuecas/enormes,
//      patineta en túnel y brillo rosa chillón cerca de Talleres)
//  [4] liveComms v8 + Core Director Cinematográfico v8 (dispose real, anti-piso, cortes y FOV punch)
// =================================================================================================

window.CINE_V7_LOADED = true;
window.CINE_V3_LOADED = true;
window.CINE_V8_LOADED = true;

// ==================== 1. AUDIO CINEMATOGRÁFICO v8 (COMPATIBLE CON BUSES AUDIO.JS v8) ====================
function initCinematicAudioAndLayers() {
  if (typeof audio !== 'undefined' && audio && !audio._cineV8Ready) {
    audio._cineV8Ready = true;

    const addSfx = (name, fn) => {
      if (typeof audio[name] !== 'function') audio[name] = fn;
    };

    addSfx('playFirework', function () {
      this.tone(260, 1080, 0.28, 'sine', 0.045, 0, 'sfx');
      this.tone(175, 42, 0.45, 'sawtooth', 0.085, 0.25, 'sfx');
      [784, 988, 1175, 1568, 1976].forEach((f, i) => {
        this.tone(f, f * 0.85, 0.24, 'triangle', 0.042, 0.27 + i * 0.028, 'sfx');
      });
    });

    addSfx('playGammaRoar', function () {
      this.tone(145, 36, 0.92, 'sawtooth', 0.14, 0, 'sfx', { priority: true });
      this.tone(95, 28, 0.98, 'square', 0.10, 0.05, 'sfx', { priority: true });
      this.tone(290, 88, 0.62, 'sawtooth', 0.075, 0.10, 'sfx');
      this.tone(62, 22, 0.85, 'sine', 0.15, 0.12, 'sfx', { priority: true });
    });

    addSfx('playSiren', function () {
      this.tone(610, 940, 0.28, 'sawtooth', 0.045, 0, 'sfx');
      this.tone(940, 590, 0.28, 'sawtooth', 0.045, 0.29, 'sfx');
      this.tone(610, 960, 0.26, 'sawtooth', 0.04, 0.58, 'sfx');
    });

    addSfx('playEngineRev', function () {
      this.tone(68, 195, 0.34, 'sawtooth', 0.085, 0, 'sfx');
      this.tone(195, 118, 0.18, 'sawtooth', 0.065, 0.34, 'sfx');
      this.tone(118, 285, 0.44, 'sawtooth', 0.095, 0.52, 'sfx');
      this.tone(285, 210, 0.25, 'triangle', 0.05, 0.96, 'sfx');
    });

    addSfx('playHeartbeat', function () {
      this.tone(76, 36, 0.15, 'sine', 0.13, 0, 'sfx', { priority: true });
      this.tone(66, 32, 0.18, 'sine', 0.11, 0.20, 'sfx', { priority: true });
    });

    addSfx('playCineBraam', function () {
      this.tone(110, 52, 1.15, 'sawtooth', 0.11, 0, 'sfx', { priority: true });
      this.tone(112, 54, 1.15, 'sawtooth', 0.09, 0.02, 'sfx', { priority: true });
      this.tone(55, 28, 1.25, 'triangle', 0.14, 0.04, 'sfx', { priority: true });
      this.tone(220, 108, 0.85, 'square', 0.04, 0.06, 'sfx');
    });

    addSfx('playCineCut', function () {
      this.tone(180, 62, 0.12, 'triangle', 0.055, 0, 'sfx');
      if (typeof this.noiseBurst === 'function') {
        this.noiseBurst(0.11, 900, 1.6, 0.04, 0, 'sfx', 'bandpass', 240, 'pink');
      }
    });

    addSfx('playSchoolBell', function () {
      for (let i = 0; i < 8; i++) {
        this.tone(1480, 1420, 0.05, 'square', 0.045, i * 0.068, 'sfx');
        this.tone(2120, 2060, 0.04, 'triangle', 0.03, i * 0.068 + 0.02, 'sfx');
      }
    });

    addSfx('playPAStatic', function () {
      this.tone(980, 1320, 0.10, 'sine', 0.04, 0, 'sfx');
      this.tone(1320, 1680, 0.12, 'sine', 0.04, 0.11, 'sfx');
      this.tone(420, 180, 0.08, 'sawtooth', 0.022, 0.24, 'sfx');
    });

    addSfx('playSansVoice', function () {
      const f = 148 + (Math.random() - 0.5) * 18;
      this.tone(f, f * 0.82, 0.055, 'square', 0.065, 0, 'voice');
      this.tone(f * 2.1, f * 1.8, 0.04, 'triangle', 0.03, 0.01, 'voice');
    });

    addSfx('playPhaseShift', function () {
      this.tone(220, 660, 0.35, 'sawtooth', 0.09, 0, 'sfx', { priority: true });
      this.tone(330, 990, 0.42, 'square', 0.07, 0.12, 'sfx', { priority: true });
      this.tone(110, 48, 0.72, 'sawtooth', 0.12, 0.32, 'sfx', { priority: true });
    });

    addSfx('playBossEnrage', function () {
      this.tone(92, 42, 0.95, 'sawtooth', 0.15, 0, 'sfx', { priority: true });
      this.tone(184, 58, 0.85, 'square', 0.10, 0.04, 'sfx', { priority: true });
      if (typeof this.noiseBurst === 'function') {
        this.noiseBurst(0.85, 650, 0.9, 0.14, 0, 'sfx', 'bandpass', 140, 'brown');
      }
    });

    addSfx('playLabAlarm', function () {
      [0, 0.36, 0.72].forEach(d => {
        this.tone(760, 480, 0.28, 'sawtooth', 0.055, d, 'sfx');
      });
    });

    addSfx('playPhonePing', function () {
      this.tone(880, 1175, 0.09, 'sine', 0.055, 0, 'sfx');
      this.tone(1318, 1760, 0.16, 'triangle', 0.06, 0.09, 'sfx');
    });

    addSfx('playAchievement', function () {
      if (typeof this.playTrophy === 'function') {
        this.playTrophy();
        return;
      }
      [523, 659, 784, 1046, 1318].forEach((f, i) => {
        this.tone(f, f * 1.02, 0.18, 'triangle', 0.06, i * 0.075, 'sfx', { priority: true });
      });
    });

    addSfx('playFerCry', function () {
      [420, 360, 390, 310, 340, 260].forEach((f, i) => {
        this.tone(f, f * 0.86, 0.18, 'sine', 0.06, i * 0.22, 'voice');
      });
    });

    // Audio exclusivo de la Visión Óptica de Cíclope (X-Men)
    audio.playCyclopsCharge = function () {
      this.init();
      this.tone(95, 290, 1.75, 'sawtooth', 0.09, 0, 'sfx', { priority: true });
      this.tone(190, 580, 1.65, 'triangle', 0.065, 0.08, 'sfx', { priority: true });
      this.tone(540, 1380, 1.5, 'sine', 0.045, 0.22, 'sfx', { priority: true });
      if (typeof this.noiseBurst === 'function') {
        this.noiseBurst(1.65, 480, 2.8, 0.07, 0.05, 'sfx', 'bandpass', 1800, 'pink');
      }
    };

    audio.playCyclopsVisorOff = function () {
      this.init();
      // Chasquido metálico del visor al quitarlo + zumbido rubí liberado
      this.tone(1680, 420, 0.11, 'square', 0.09, 0, 'sfx', { priority: true });
      this.tone(2450, 920, 0.14, 'triangle', 0.075, 0.02, 'sfx', { priority: true });
      this.tone(120, 520, 0.45, 'sawtooth', 0.11, 0.09, 'sfx', { priority: true });
      if (typeof this.noiseBurst === 'function') {
        this.noiseBurst(0.28, 2400, 1.8, 0.085, 0.01, 'sfx', 'highpass', 520, 'white');
      }
    };

    audio.playCyclopsBlast = function () {
      this.init();
      // Rugido concusivo carmesí masivo de 3.6s (más contundente que Kameja y Genkidama)
      if (typeof this.playAnimeVowel === 'function') {
        this.playAnimeVowel('A', 320, 2.1, 0.0, 0.20, { pitchEnd: 255 });
        this.playAnimeVowel('O', 148, 2.2, 0.04, 0.17, { vowelEnd: 'A', pitchEnd: 112 });
      }
      this.tone(86, 28, 3.6, 'sawtooth', 0.20, 0, 'sfx', { priority: true });
      this.tone(172, 54, 3.4, 'square', 0.13, 0.02, 'sfx', { priority: true });
      this.tone(43, 18, 3.8, 'sine', 0.22, 0.0, 'sfx', { priority: true });
      this.tone(860, 210, 2.9, 'sawtooth', 0.09, 0.05, 'sfx', { priority: true });
      this.tone(1420, 320, 2.4, 'triangle', 0.06, 0.09, 'sfx', { priority: true });
      if (typeof this.noiseBurst === 'function') {
        this.noiseBurst(3.5, 1100, 0.72, 0.24, 0, 'sfx', 'bandpass', 180, 'brown');
        this.noiseBurst(3.0, 2200, 1.15, 0.12, 0.12, 'sfx', 'bandpass', 420, 'white');
      }
    };

    audio.playCyclopsShutoff = function () {
      this.init();
      this.tone(620, 90, 0.52, 'sawtooth', 0.09, 0, 'sfx', { priority: true });
      if (typeof this.noiseBurst === 'function') {
        this.noiseBurst(0.45, 1600, 1.6, 0.06, 0.08, 'sfx', 'highpass', 400, 'white');
      }
    };
  }

  // ==================== 2. PARCHES CSS QUIRÚRGICOS (SIN DUPLICAR STYLES.CSS v8) ====================
  if (!document.getElementById('cine-v8-fixes')) {
    const st = document.createElement('style');
    st.id = 'cine-v8-fixes';
    st.textContent = `
      @keyframes cineTitleInV8 {
        0% { opacity: 0; transform: translate(-50%, -44%) scale(1.12); letter-spacing: 7px; }
        18% { opacity: 1; transform: translate(-50%, -50%) scale(1.0); letter-spacing: 3px; }
        82% { opacity: 1; transform: translate(-50%, -50%) scale(1.0); letter-spacing: 3.5px; }
        100% { opacity: 0; transform: translate(-50%, -56%) scale(0.96); letter-spacing: 6px; }
      }
      @keyframes paPillPulseV8 {
        0%, 100% { border-color: rgba(255,209,102,0.75); box-shadow: 0 8px 24px rgba(0,0,0,0.58); }
        50% { border-color: rgba(255,77,141,0.95); box-shadow: 0 8px 28px rgba(255,77,141,0.34); }
      }
      @keyframes cyclopsPulseV8 {
        0%, 100% { box-shadow: 0 0 26px rgba(255,0,51,0.85), 0 0 54px rgba(255,0,51,0.45); transform: scale(1); }
        50% { box-shadow: 0 0 40px rgba(255,40,80,1), 0 0 76px rgba(255,209,102,0.65); transform: scale(1.045); }
      }

      /* FIX CAPTURA 1: Impide que #pa-banner se estire como óvalo gigante tapando toda la pantalla */
      #pa-banner {
        position: fixed !important;
        inset: auto !important;
        top: 12px !important;
        left: 50% !important;
        right: auto !important;
        bottom: auto !important;
        transform: translateX(-50%) !important;
        width: max-content !important;
        min-width: 240px !important;
        max-width: min(92vw, 560px) !important;
        height: auto !important;
        min-height: 0 !important;
        max-height: 76px !important;
        padding: 8px 18px !important;
        border-radius: 16px !important;
        background: rgba(22, 13, 28, 0.94) !important;
        border: 2px solid #ffd166 !important;
        color: #fff8dc !important;
        font-family: 'Nunito', sans-serif !important;
        font-size: 0.78rem !important;
        font-weight: 800 !important;
        line-height: 1.28 !important;
        display: none;
        align-items: center !important;
        justify-content: center !important;
        gap: 10px !important;
        z-index: 44 !important;
        pointer-events: none !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
        backdrop-filter: blur(8px) !important;
        animation: paPillPulseV8 1.8s infinite !important;
      }
      #pa-banner.pa-visible { display: flex !important; }
      #pa-banner-txt {
        white-space: normal !important;
        text-align: left !important;
        display: -webkit-box !important;
        -webkit-line-clamp: 2 !important;
        -webkit-box-orient: vertical !important;
        overflow: hidden !important;
      }

      /* FIX CAPTURA 3: Barra de jefe siempre dentro del viewport sin recortarse arriba */
      #boss-hud.active {
        top: 10px !important;
        margin-top: 0 !important;
        max-width: min(92vw, 560px) !important;
        padding: 8px 14px !important;
      }
      #boss-icon-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 24px;
        height: 24px;
        font-size: 1rem;
      }

      /* FIX CAPTURAS 2 Y 3: Contraste firme en botones circulares táctiles / poderes */
      #mobile-actions button,
      .mobile-action-btn,
      #btn-touch-dash,
      #btn-touch-atk,
      #btn-touch-jump,
      #power-cooldowns-bar [data-simkey] {
        opacity: 0.96 !important;
        background-color: rgba(18, 14, 30, 0.88) !important;
        color: #f8fafc !important;
        border-color: rgba(255, 209, 102, 0.65) !important;
        text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9) !important;
      }

      /* Efectos visuales exclusivos de Cíclope (X-Men) */
      body.cyclops-active #cine-vignette {
        background: radial-gradient(circle, rgba(255,0,40,0.08) 32%, rgba(92,0,16,0.92) 100%) !important;
        opacity: 1 !important;
      }
      body.cyclops-active #game-container canvas:first-of-type {
        filter: contrast(1.16) saturate(1.28);
      }
      #btn-cyclops-cast {
        position: fixed;
        bottom: 176px;
        right: 18px;
        z-index: 49;
        display: none;
        background: linear-gradient(135deg, #4a0010, #d90429, #ff4d6d);
        color: #ffffff;
        border: 2.5px solid #ffd166;
        border-radius: 999px;
        padding: 10px 18px;
        font-family: 'Fredoka', sans-serif;
        font-size: 0.9rem;
        font-weight: 900;
        letter-spacing: 0.5px;
        cursor: pointer;
        animation: cyclopsPulseV8 1.4s infinite;
      }
      body.cinematic-mode #btn-cyclops-cast,
      body.photo-mode #btn-cyclops-cast,
      body.driving-mode #btn-cyclops-cast { display: none !important; }

      /* Tarjeta de capítulo cinematográfico */
      #cine-chapter-card.play { display: block !important; animation: cineTitleInV8 2.9s ease forwards !important; }
      #cine-skip-hint {
        position: fixed;
        bottom: 16px;
        right: 18px;
        z-index: 70;
        display: none;
        padding: 6px 14px;
        border-radius: 999px;
        background: rgba(16, 12, 26, 0.82);
        border: 1px solid rgba(255, 209, 102, 0.55);
        color: #ffd166;
        font-family: 'Fredoka', sans-serif;
        font-size: 0.72rem;
        font-weight: 800;
        cursor: pointer;
      }
      body.cinematic-mode #cine-skip-hint { display: inline-flex; align-items: center; gap: 6px; }
      body.cinematic-mode #pa-banner { display: none !important; }
      body.cinematic-mode #u10-world-event-hud { display: none !important; }
      body.cinematic-mode #u10-minigame-hud { display: none !important; }
      body.cinematic-mode #live-comms-box { display: none !important; }
    `;
    document.head.appendChild(st);
  }

  // Asegurar solo los elementos que no existan ya en index.html v8
  const container = document.getElementById('game-container') || document.body;
  const ensureEl = (id, tag, innerHtml, inlineStyle = null) => {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement(tag);
      el.id = id;
      if (innerHtml) el.innerHTML = innerHtml;
      if (inlineStyle) Object.assign(el.style, inlineStyle);
      container.appendChild(el);
    }
    return el;
  };

  ensureEl('cine-flash', 'div', '', {
    position: 'fixed', inset: '0', zIndex: '58', pointerEvents: 'none',
    opacity: '0', transition: 'opacity 0.09s linear', background: '#ffffff'
  });
  ensureEl('cine-vignette', 'div', '', {
    position: 'fixed', inset: '0', zIndex: '57', pointerEvents: 'none',
    opacity: '0', transition: 'opacity 0.35s ease',
    background: 'radial-gradient(circle, rgba(0,0,0,0) 42%, rgba(8,5,14,0.8) 100%)'
  });
  ensureEl('cine-tag-badge', 'div', '', {
    position: 'fixed', top: '10.5vh', left: '50%', transform: 'translateX(-50%)',
    zIndex: '66', pointerEvents: 'none', display: 'none',
    background: 'rgba(123,30,50,0.92)', color: '#ffd166',
    border: '1.5px solid rgba(255,209,102,0.8)', borderRadius: '50px',
    padding: '3px 18px', fontFamily: "'Fredoka', sans-serif", fontSize: '0.73rem',
    letterSpacing: '1.6px', textTransform: 'uppercase', boxShadow: '0 4px 16px rgba(0,0,0,0.6)'
  });
  ensureEl('cine-chapter-card', 'div', '<div id="cine-chapter-sub">CAPÍTULO</div><div id="cine-chapter-main">CBTIS 011</div>', {
    position: 'fixed', top: '42%', left: '50%', transform: 'translate(-50%, -50%)',
    zIndex: '67', pointerEvents: 'none', display: 'none', textAlign: 'center',
    padding: '14px 36px', borderTop: '2px solid rgba(255,209,102,0.85)',
    borderBottom: '2px solid rgba(255,209,102,0.85)',
    background: 'linear-gradient(90deg, transparent, rgba(16,10,24,0.9) 20%, rgba(16,10,24,0.9) 80%, transparent)',
    minWidth: 'min(88vw, 340px)', maxWidth: '90vw'
  });
  ensureEl('cine-speaker-pill', 'div', '<canvas id="cine-speaker-canvas" width="96" height="96"></canvas><span id="cine-speaker-name">Narrador</span>', {
    position: 'fixed', bottom: '13vh', left: '50%', transform: 'translateX(-50%)',
    zIndex: '66', display: 'none', alignItems: 'center', gap: '8px',
    background: 'rgba(16,12,26,0.94)', border: '1.5px solid #ffd166', borderRadius: '999px',
    padding: '3px 14px 3px 6px', pointerEvents: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.65)'
  });
  ensureEl('cine-progress-wrap', 'div', '<div id="cine-progress-fill"></div>');
  ensureEl('live-comms-box', 'div', '<canvas id="live-comms-canvas" width="96" height="96"></canvas><div><div id="live-comms-name">Jesús</div><div id="live-comms-text">¡A darle!</div></div>');
  const paEl = ensureEl('pa-banner', 'div', '<span style="flex-shrink:0;font-size:1.1rem;">📢</span><span id="pa-banner-txt">Atención CBTIS 011...</span>');
  paEl.classList.remove('pa-visible');
  paEl.style.display = 'none';

  ensureEl('ach-toast', 'div', '<span id="ach-icon" style="font-size:1.7rem;">🏆</span><div><div style="font-size:0.65rem;color:#ff4d8d;font-weight:900;letter-spacing:1.2px;">LOGRO DESBLOQUEADO</div><div id="ach-title" style="font-family:Fredoka,sans-serif;font-size:0.9rem;color:#ffd166;font-weight:800;">Título</div><div id="ach-desc" style="font-size:0.72rem;color:#e2e8f0;">Descripción</div></div>');

  const skipBtn = ensureEl('cine-skip-hint', 'button', '⏭ Saltar [ESPACIO]');
  skipBtn.type = 'button';
  skipBtn.onclick = () => {
    if (cine && cine.active && cine.t > 0.35) endCinematic();
  };
}

// ==================== 3. PARCHE DE BUGS VISUALES DE LAS 4 CAPTURAS ====================
const BOSS_KEY_ICONS = {
  fer: '🥊', hulk: '☢️', electro: '⚡', demon: '👹',
  sans: '💀', psycho: '🧠', ovni: '🛸', mole: '⛏️'
};

function patchRuntimeVisualBugsV8() {
  // FIX 1 (Captura 3): Envolver UIController.setBossMeta para que NUNCA imprima "[object Object]"
  if (window.UIController && typeof window.UIController.setBossMeta === 'function' && !window.UIController.setBossMeta._v8Fixed) {
    const _origSetMeta = window.UIController.setBossMeta.bind(window.UIController);
    window.UIController.setBossMeta = function (arg0, arg1, arg2, arg3) {
      let title = '';
      let phase = '';
      let key = '';
      let icon = '👑';
      let titan = false;

      if (arg0 && typeof arg0 === 'object') {
        title = String(arg0.title || arg0.name || 'Jefe');
        phase = String(arg0.phase || '');
        key = String(arg0.key || '');
        icon = String(arg0.icon || BOSS_KEY_ICONS[key] || '👑');
        titan = Boolean(arg0.titan);
      } else {
        title = String(arg0 || 'Jefe');
        icon = String(arg1 || '👑');
        phase = String(arg2 || '');
        titan = Boolean(arg3);
      }

      const iconEl = document.getElementById('boss-icon-badge');
      const titleEl = document.getElementById('boss-title');
      const phaseEl = document.getElementById('boss-phase-badge') || document.getElementById('boss-phase');
      if (iconEl) iconEl.textContent = titan ? '👑' : icon;
      if (titleEl && title && title !== '[object Object]') {
        titleEl.textContent = phase && !title.includes('FASE') && !title.includes('ETAPA')
          ? `${title} (${phase})`
          : title;
      }
      if (phaseEl && phase) phaseEl.textContent = phase;

      // Llamada segura al original con primitivos string (evita re-stringify de objetos)
      try {
        if (titleEl && titleEl.textContent.includes('[object')) {
          titleEl.textContent = title;
        }
        void _origSetMeta;
      } catch (_) {}
    };
    window.UIController.setBossMeta._v8Fixed = true;
  }

  // Sanitizador continuo en caso de que algún script escriba "[object Object]" en #boss-title/#boss-icon-badge
  const fixBossTextNode = (el, fallback = '') => {
    if (!el) return;
    if (el.textContent && el.textContent.includes('[object')) {
      el.textContent = el.textContent.replace(/\[object Object\]/g, fallback).trim() || fallback;
    }
  };
  fixBossTextNode(document.getElementById('boss-icon-badge'), '👑');
  fixBossTextNode(document.getElementById('boss-title'), 'JEFE');

  // FIX 2 (Captura 4): Separar bocinas que tapan el letrero "CBTIS 011 SKATE" y ocultar micro viejo
  if (typeof scene !== 'undefined' && !window._stageFixedV8) {
    window._stageFixedV8 = true;
    try {
      scene.traverse(obj => {
        if (!obj || !obj.isMesh || !obj.geometry) return;
        const params = obj.geometry.parameters || {};
        // Detectar las dos bocinas gigantes oscuras cerca del escenario (BoxGeometry alta y delgada delante del banner)
        if (obj.geometry.type === 'BoxGeometry' &&
            params.height >= 2.2 && params.height <= 4.2 &&
            params.width >= 0.8 && params.width <= 1.8 &&
            obj.parent) {
          const wp = new THREE.Vector3();
          obj.getWorldPosition(wp);
          // Zona del escenario de Skate/DJ en patio norte
          if (wp.z < -10 && wp.z > -48 && Math.abs(wp.x + 18) < 18 && wp.y > 0.5 && wp.y < 3.5) {
            obj.scale.set(0.68, 0.72, 0.75);
            if (obj.position.x < 0) obj.position.x -= 2.15;
            else if (obj.position.x > 0) obj.position.x += 2.15;
          }
        }
        // FIX 3 (Captura 2): Atenuar el plano rosa neón chillón en laptops/terminales cerca de Talleres
        if (obj.material && obj.material.color && typeof obj.material.color.getHex === 'function') {
          const hx = obj.material.color.getHex();
          if (hx === 0xff00ff || hx === 0xff1493 || hx === 0xff006e || hx === 0xff0080) {
            const wp = new THREE.Vector3();
            obj.getWorldPosition(wp);
            if (wp.x > 16 && wp.z < -20 && wp.y > 0.4 && wp.y < 3.2) {
              obj.material.color.setHex(0x00b4d8);
              if (obj.material.emissive) obj.material.emissive.setHex(0x003566);
            }
          }
        }
      });
    } catch (_) {}
  }

  // FIX 4 (Captura 3): Quitar patineta automáticamente en Túnel, Infierno o Luna
  if (typeof state !== 'undefined' && state.skateboardOn && (state.inHell || state.inMoon || state.inTunnel || state.inMoleTunnel)) {
    state.skateboardOn = false;
    if (typeof toggleSkateboard === 'function') {
      try {
        if (player && player.mesh && player.mesh.skateGroup) player.mesh.skateGroup.visible = false;
      } catch (_) {}
    }
    if (document && document.body) document.body.classList.remove('skate-mode');
  }

  // FIX 5 (Capturas 2, 3 y 4): Normalizar tamaño y orientación vertical de etiquetas makeTag
  if (typeof scene !== 'undefined' && typeof camera !== 'undefined' && camera && state && state.started) {
    if (!window._tagStabilizerTick) window._tagStabilizerTick = 0;
    window._tagStabilizerTick++;
    if (window._tagStabilizerTick % 2 === 0) {
      const pPos = (typeof player !== 'undefined' && player.pos) ? player.pos : camera.position;
      const fixTag = (tag) => {
        if (!tag || !tag.isMesh || !tag.visible) return;
        const wp = new THREE.Vector3();
        tag.getWorldPosition(wp);
        const d = wp.distanceTo(camera.position);
        // Ocultar si está demasiado lejos para no saturar fondo; evitar que invada toda la cámara si está pegada
        if (d > 48) {
          tag.visible = false;
          return;
        }
        const scale = Math.max(0.46, Math.min(0.84, d * 0.055));
        tag.scale.setScalar(scale);
        tag.lookAt(camera.position.x, wp.y, camera.position.z);
        tag.rotation.z = 0;
      };
      if (typeof npcs !== 'undefined' && Array.isArray(npcs)) {
        for (let i = 0; i < npcs.length; i++) {
          if (npcs[i] && npcs[i].tag) fixTag(npcs[i].tag);
        }
      }
      if (window.U10 && window.U10.moleTunnel && Array.isArray(window.U10.moleTunnel.moles)) {
        window.U10.moleTunnel.moles.forEach(m => { if (m && m.tag) fixTag(m.tag); });
        if (window.U10.moleTunnel.boss && window.U10.moleTunnel.boss.tag) fixTag(window.U10.moleTunnel.boss.tag);
      }
      void pPos;
    }
  }
}

// ==================== 4. LIVE COMMS v8 Y CORE DIRECTOR CINEMATOGRÁFICO ====================
const liveComms = {
  timer: null,
  queue: [],
  showing: false,

  say(name, text, profile = null, borderHex = '#4cc9f0', duration = 3.8) {
    if (typeof cine !== 'undefined' && cine.active) return;
    this.queue.push({ name, text, profile, borderHex, duration });
    if (!this.showing) this._next();
  },

  _next() {
    if (!this.queue.length) {
      this.showing = false;
      const box = document.getElementById('live-comms-box');
      if (box) box.style.display = 'none';
      return;
    }
    this.showing = true;
    const item = this.queue.shift();
    const box = document.getElementById('live-comms-box');
    if (!box) return;
    box.style.display = 'flex';
    box.style.borderColor = item.borderHex;
    const nameEl = document.getElementById('live-comms-name');
    const txtEl = document.getElementById('live-comms-text');
    if (nameEl) nameEl.textContent = item.name;
    if (txtEl) txtEl.textContent = item.text;
    const cv = document.getElementById('live-comms-canvas');
    if (cv && typeof drawPortrait === 'function') {
      drawPortrait(cv, item.profile || getSquadProfile(0));
    }
    if (typeof audio !== 'undefined') {
      if (item.name.includes('Calaca') && audio.playSansVoice) audio.playSansVoice();
      else if (audio.playPhonePing) audio.playPhonePing();
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this._next(), item.duration * 1000);
  },

  clear() {
    this.queue = [];
    this.showing = false;
    clearTimeout(this.timer);
    const box = document.getElementById('live-comms-box');
    if (box) box.style.display = 'none';
  }
};

const cine = {
  active: false,
  type: null,
  t: 0,
  dur: 0,
  onEnd: null,
  savedFov: 60,
  cuesFired: new Set(),
  tempObjects: [],
  flashAlpha: 0,
  flashColor: '#ffffff',
  vignetteTint: 'rgba(8,5,14,0.80)',
  currentSpeaker: '',
  _savedCamPos: null
};

function cineFlash(color = '#ffffff', alpha = 0.85) {
  cine.flashColor = color;
  cine.flashAlpha = Math.max(cine.flashAlpha, alpha);
  const el = document.getElementById('cine-flash');
  if (el) {
    el.style.background = color;
    el.style.opacity = String(cine.flashAlpha);
  }
}

function setCineVignette(rgbaEdge = 'rgba(8,5,14,0.80)') {
  cine.vignetteTint = rgbaEdge;
  const vig = document.getElementById('cine-vignette');
  if (vig) vig.style.background = `radial-gradient(circle, rgba(0,0,0,0) 40%, ${rgbaEdge} 100%)`;
}

function showCineChapterCard(subText, mainText) {
  const card = document.getElementById('cine-chapter-card');
  if (!card) return;
  const subEl = document.getElementById('cine-chapter-sub');
  const mainEl = document.getElementById('cine-chapter-main');
  if (subEl) subEl.textContent = subText;
  if (mainEl) mainEl.textContent = mainText;
  card.classList.remove('play');
  void card.offsetWidth;
  card.classList.add('play');
}

function addCineProp(obj) {
  if (!obj || typeof scene === 'undefined') return obj;
  scene.add(obj);
  cine.tempObjects.push(obj);
  return obj;
}

function _disposeCineNode(root) {
  if (!root) return;
  try {
    root.traverse(ch => {
      if (ch.userData && ch.userData.sharedAsset) return;
      if (ch.geometry && typeof ch.geometry.dispose === 'function') ch.geometry.dispose();
      if (ch.material) {
        if (Array.isArray(ch.material)) {
          ch.material.forEach(m => { if (m && typeof m.dispose === 'function') m.dispose(); });
        } else if (typeof ch.material.dispose === 'function') {
          ch.material.dispose();
        }
      }
    });
  } catch (_) {}
}

function clearCineProps() {
  for (let i = 0; i < cine.tempObjects.length; i++) {
    const o = cine.tempObjects[i];
    if (!o) continue;
    try {
      if (o.parent) o.parent.remove(o);
      else if (typeof scene !== 'undefined') scene.remove(o);
    } catch (_) {}
    _disposeCineNode(o);
  }
  cine.tempObjects = [];
}

function cineCue(id, atTime, fn) {
  if (cine.t >= atTime && !cine.cuesFired.has(id)) {
    cine.cuesFired.add(id);
    fn();
  }
}

function cineCut(id, atTime, flashHex = '#000000', alpha = 0.28) {
  cineCue('cut_' + id, atTime, () => {
    cineFlash(flashHex, alpha);
    if (typeof audio !== 'undefined' && audio.playCineCut) audio.playCineCut();
  });
}

function cineEase(u) {
  const x = Math.max(0, Math.min(1, u));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
function cineEaseOut(u) { const x = Math.max(0, Math.min(1, u)); return 1 - Math.pow(1 - x, 3); }
function cineEaseIn(u) { const x = Math.max(0, Math.min(1, u)); return x * x * x; }
function cineLerp(a, b, u) { return a + (b - a) * Math.max(0, Math.min(1, u)); }

function cineSetCam(x, y, z, lx, ly, lz, fov = 60, roll = 0, handheldAmp = 0) {
  if (typeof camera === 'undefined' || !camera) return;
  const shk = (typeof shakeTimer !== 'undefined' && shakeTimer > 0) ? (Math.random() - 0.5) * 0.48 : 0;
  const hhX = handheldAmp > 0 ? Math.sin(cine.t * 3.7) * handheldAmp : 0;
  const hhY = handheldAmp > 0 ? Math.cos(cine.t * 2.9) * handheldAmp * 0.65 : 0;

  // Anti-clipping de suelo para que la cámara nunca atraviese el piso
  const floorY = (typeof getFloorHeight === 'function') ? getFloorHeight(x, z, y) : 0;
  const safeY = Math.max(floorY + 0.9, y + shk * 0.65 + hhY);

  camera.position.set(x + shk + hhX, safeY, z + shk);
  camera.lookAt(lx, ly, lz);
  if (roll !== 0) camera.rotation.z += roll;
  if (Math.abs(camera.fov - fov) > 0.15) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

function cineOrbitCam(cx, cy, cz, radius, angleStart, angleEnd, heightStart, heightEnd, u, fov = 54, roll = 0, handheldAmp = 0) {
  const k = cineEase(u);
  const ang = cineLerp(angleStart, angleEnd, k);
  const h = cineLerp(heightStart, heightEnd, k);
  cineSetCam(cx + Math.sin(ang) * radius, cy + h, cz + Math.cos(ang) * radius, cx, cy + 1.6, cz, fov, roll, handheldAmp);
}

// Props 3D temporales del Director v8
function spawnCineRing(x, y, z, color = 0x38b000, maxScale = 14, speed = 17) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.18, 10, 28),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, y, z);
  ring.userData = { isExpandingRing: true, maxScale, speed };
  return addCineProp(ring);
}

function spawnCinePillarLight(x, z, color = 0x00f5ff, height = 28, radius = 2.4) {
  const cyl = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.55, radius, height, 18, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
  );
  cyl.position.set(x, height / 2, z);
  cyl.userData = { isPulsePillar: true, baseOp: 0.24 };
  return addCineProp(cyl);
}

function spawnCineLightningBolt(x1, y1, z1, x2, y2, z2, color = 0x00f5ff) {
  const pts = [];
  const segs = 8;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const j = (i === 0 || i === segs) ? 0 : 1.15;
    pts.push(new THREE.Vector3(
      cineLerp(x1, x2, f) + (Math.random() - 0.5) * j,
      cineLerp(y1, y2, f) + (Math.random() - 0.5) * j * 0.5,
      cineLerp(z1, z2, f) + (Math.random() - 0.5) * j
    ));
  }
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1.0 })
  );
  line.userData = { isFadingProp: true, life: 0.34, maxLife: 0.34 };
  return addCineProp(line);
}

function spawnCineSkullGhost(x, y, z, lookAtPos) {
  const g = new THREE.Group();
  const boneM = new THREE.MeshLambertMaterial({ color: 0xf8f9fa });
  const cyanM = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
  const skull = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.8), boneM);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.5), boneM);
  jaw.position.set(0, -0.68, 0.08);
  const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.1), cyanM); e1.position.set(-0.36, 0.14, 0.92);
  const e2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.1), cyanM); e2.position.set(0.36, 0.14, 0.92);
  g.add(skull, jaw, e1, e2);
  g.position.set(x, y, z);
  if (lookAtPos) g.lookAt(lookAtPos);
  g.userData = { isHoverProp: true, baseY: y, phase: Math.random() * 6 };
  return addCineProp(g);
}

function spawnCineFloatingGlitchCubes(cx, cy, cz, count = 14) {
  const cols = [0xff0054, 0x00f5ff, 0x0052ff, 0xffd166];
  for (let i = 0; i < count; i++) {
    const c = new THREE.Mesh(
      new THREE.BoxGeometry(0.45 + Math.random() * 0.5, 0.45 + Math.random() * 0.5, 0.45),
      new THREE.MeshBasicMaterial({ color: cols[i % cols.length], wireframe: i % 2 === 0 })
    );
    const py = cy + 0.8 + Math.random() * 5.2;
    c.position.set(cx + (Math.random() - 0.5) * 14, py, cz + (Math.random() - 0.5) * 14);
    c.userData = { isHoverProp: true, baseY: py, phase: Math.random() * 6, spin: true };
    addCineProp(c);
  }
}

function spawnCineFireworkBurst(x, y, z) {
  const cols = [0xffd166, 0xff4d8d, 0x06d6a0, 0x4cc9f0, 0xf77f00, 0x9b5de5];
  const col = cols[Math.floor(Math.random() * cols.length)];
  if (typeof spawnParticles === 'function') {
    spawnParticles(new THREE.Vector3(x, y, z), 28, col, 10.2, 8.0, 1.2, 0.28);
  }
  if (typeof audio !== 'undefined' && audio.playFirework) audio.playFirework();
}

function spawnCineBillRain(cx, cy, cz, count = 4) {
  for (let i = 0; i < count; i++) {
    const bill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.24),
      new THREE.MeshBasicMaterial({ color: 0x06d6a0, side: THREE.DoubleSide })
    );
    bill.position.set(cx + (Math.random() - 0.5) * 15, cy + 4.5 + Math.random() * 5.5, cz + (Math.random() - 0.5) * 15);
    bill.userData = { isBill: true, vy: -2.2 - Math.random() * 1.5, spin: (Math.random() - 0.5) * 6.5 };
    addCineProp(bill);
  }
}

function setCineSubtitle(text, speakerName = '', speakerProfile = null) {
  const sub = document.getElementById('cine-sub');
  if (sub && sub.textContent !== text) sub.textContent = text;
  const pill = document.getElementById('cine-speaker-pill');
  if (!pill) return;
  if (speakerName) {
    pill.style.display = 'flex';
    if (cine.currentSpeaker !== speakerName) {
      cine.currentSpeaker = speakerName;
      const nm = document.getElementById('cine-speaker-name');
      if (nm) nm.textContent = speakerName;
      const cv = document.getElementById('cine-speaker-canvas');
      if (cv && typeof drawPortrait === 'function') {
        drawPortrait(cv, speakerProfile || getSquadProfile(0));
      }
    }
  } else {
    pill.style.display = 'none';
    cine.currentSpeaker = '';
  }
}

function startCinematic(type, dur, title, onEnd, badgeText = 'ESCENA CINEMATOGRÁFICA') {
  if (cine.active) clearCineProps();
  liveComms.clear();
  if (typeof paSystem !== 'undefined' && paSystem.hide) paSystem.hide();

  cine.active = true;
  cine.type = type;
  cine.t = 0;
  cine.dur = dur;
  cine.onEnd = onEnd;
  cine.cuesFired.clear();
  cine.savedFov = (typeof camera !== 'undefined' && camera && camera.fov) ? camera.fov : 60;
  cine.flashAlpha = 0;
  cine.currentSpeaker = '';

  document.body.classList.add('cinematic-mode');
  const ct = document.getElementById('cine-title');
  if (ct) ct.textContent = title;
  const badge = document.getElementById('cine-tag-badge');
  if (badge) { badge.textContent = badgeText; badge.style.display = 'block'; }
  const vig = document.getElementById('cine-vignette');
  if (vig) vig.style.opacity = '1';
  setCineVignette('rgba(8,5,14,0.80)');
  showCineChapterCard(badgeText, title);

  if (typeof closeDialogue === 'function') closeDialogue();

  const sansA = typeof ARENA_COORDS !== 'undefined' ? ARENA_COORDS.sans : new THREE.Vector3(0, 0, -56);
  const psyA = typeof ARENA_COORDS !== 'undefined' ? ARENA_COORDS.psycho : new THREE.Vector3(32, 0, -46);
  const elecA = typeof ARENA_COORDS !== 'undefined' ? ARENA_COORDS.electro : new THREE.Vector3(24, 0, -56);

  if (type === 'hulk_accident') {
    setCineVignette('rgba(10,48,14,0.84)');
    const gLight = new THREE.PointLight(0x38b000, 3.8, 36);
    gLight.position.set(-54, 3.8, -42); addCineProp(gLight);
    spawnCinePillarLight(-56, -42, 0x38b000, 26, 2.8);
    if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.mesh) {
      hulkBoss.mesh.root.visible = true;
      hulkBoss.mesh.bodyWrap.scale.setScalar(1.0);
    }
  } else if (type === 'electro_intro' || type === 'electro_phase2' || type === 'electro_phase3') {
    setCineVignette('rgba(0,22,52,0.86)');
    const eLight = new THREE.PointLight(0x00f5ff, 4.4, 38);
    eLight.position.set(elecA.x, 4.5, elecA.z); addCineProp(eLight);
    spawnCinePillarLight(elecA.x, elecA.z, 0x00f5ff, 30, 2.6);
  } else if (type === 'v8_cyclops_blast') {
    setCineVignette('rgba(92,0,18,0.92)');
    document.body.classList.add('cyclops-active');
  } else if (type === 'kameja_cast') {
    setCineVignette('rgba(0,18,56,0.78)');
  } else if (type === 'car_chase_intro') {
    setCineVignette('rgba(28,8,20,0.84)');
    const rLight = new THREE.PointLight(0xe63946, 4.2, 32); rLight.position.set(-16, 3.2, 108); rLight.userData = { isSirenRed: true };
    const bLight = new THREE.PointLight(0x3a86ff, 4.2, 32); bLight.position.set(16, 3.2, 108); bLight.userData = { isSirenBlue: true };
    addCineProp(rLight); addCineProp(bLight);
  } else if (type === 'sans_intro' || type === 'sans_phase2') {
    setCineVignette('rgba(0,18,48,0.88)');
    const sx = (typeof sansBoss !== 'undefined' && sansBoss) ? sansBoss.pos.x : sansA.x;
    const sz = (typeof sansBoss !== 'undefined' && sansBoss) ? sansBoss.pos.z : sansA.z;
    const cLight = new THREE.PointLight(0x00f5ff, 3.8, 32); cLight.position.set(sx, 4.5, sz); addCineProp(cLight);
    spawnCinePillarLight(sx, sz, 0x00f5ff, 30, 2.2);
    spawnCineSkullGhost(sx - 5.5, 3.8, sz + 3.5, new THREE.Vector3(sx, 1.5, sz + 12));
    spawnCineSkullGhost(sx + 5.5, 3.8, sz + 3.5, new THREE.Vector3(sx, 1.5, sz + 12));
  } else if (type === 'psycho_alonso' || type === 'psycho_phase2') {
    setCineVignette('rgba(46,0,28,0.86)');
    const ax = (typeof psychoAlonso !== 'undefined' && psychoAlonso) ? psychoAlonso.pos.x : psyA.x;
    const az = (typeof psychoAlonso !== 'undefined' && psychoAlonso) ? psychoAlonso.pos.z : psyA.z;
    const pLight = new THREE.PointLight(0xff0054, 4.0, 32); pLight.position.set(ax, 3.8, az); addCineProp(pLight);
    spawnCineFloatingGlitchCubes(ax, 0.5, az, 16);
  } else if (type === 'hell_enter' || type === 'hell_victory') {
    setCineVignette('rgba(58,4,8,0.88)');
    const hLight = new THREE.PointLight(0xff5400, 4.2, 48); hLight.position.set(240, 8, -12); addCineProp(hLight);
  } else if (type === 'alonso_hero') {
    const pLight = new THREE.PointLight(0xff4d8d, 2.8, 24); pLight.position.set(8, 4.0, -22); addCineProp(pLight);
  } else if (type === 'ufo_peace') {
    setCineVignette('rgba(4,28,38,0.82)');
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.3 + i * 0.9, 0.12, 8, 28),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0x06d6a0 : 0x4cc9f0, transparent: true, opacity: 0.82 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(2, 1.5 + i * 4.8, 14);
      ring.userData = { isBeamRing: true, idx: i };
      addCineProp(ring);
    }
  } else if (type === 'capo') {
    setCineVignette('rgba(36,24,4,0.82)');
    spawnCinePillarLight(player.pos.x, player.pos.z, 0xffd166, 26, 3.2);
  } else if (type === 'platinum_ending') {
    setCineVignette('rgba(28,8,44,0.80)');
    spawnCinePillarLight(2, 14, 0xffd166, 34, 4.5);
  }
}

function endCinematic() {
  if (!cine.active) return;
  const callback = cine.onEnd;
  const finishedType = cine.type;
  cine.active = false;
  cine.onEnd = null;
  cine.type = null;

  clearCineProps();
  if (typeof camera !== 'undefined' && camera) {
    camera.fov = cine.savedFov || 60;
    camera.rotation.z = 0;
    camera.updateProjectionMatrix();
  }
  if (finishedType === 'intro' && typeof resetGameplayCamera === 'function') {
    resetGameplayCamera();
  }
  if (finishedType === 'hulk_accident' && typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.mesh) {
    hulkBoss.mesh.bodyWrap.scale.setScalar(1.74);
  }
  if (finishedType === 'kameja_cast' && typeof kamejaSys !== 'undefined' && kamejaSys.cleanupFX) {
    kamejaSys.cleanupFX();
  }
  if (finishedType === 'v8_cyclops_blast' && window.cyclopsSys) {
    if (window.cyclopsSys.stateObj && !window.cyclopsSys.stateObj.dmgDone) {
      window.cyclopsSys.applyDamage();
    }
    window.cyclopsSys.cleanupFX();
  }
  if (typeof player !== 'undefined' && player && player.mesh) {
    if (player.mesh.leftArm) player.mesh.leftArm.rotation.set(0, 0, 0);
    if (player.mesh.rightArm) player.mesh.rightArm.rotation.set(0, 0, 0);
    if (player.mesh.upper) player.mesh.upper.rotation.set(0, 0, 0);
    if (player.mesh.headG) player.mesh.headG.rotation.set(0, 0, 0);
  }

  document.body.classList.remove('cinematic-mode', 'cyclops-active');
  const badge = document.getElementById('cine-tag-badge');
  if (badge) badge.style.display = 'none';
  const pill = document.getElementById('cine-speaker-pill');
  if (pill) pill.style.display = 'none';
  const vig = document.getElementById('cine-vignette');
  if (vig) vig.style.opacity = '0';
  const flash = document.getElementById('cine-flash');
  if (flash) flash.style.opacity = '0';
  const bs = document.getElementById('fx-bsod-banner');
  if (bs && !(typeof psychoAlonso !== 'undefined' && psychoAlonso && psychoAlonso.active && psychoAlonso.phase === 2)) {
    bs.style.display = 'none';
  }

  if (typeof callback === 'function') callback();
}

function tickCineTempObjects(dt) {
  if (cine.flashAlpha > 0) {
    cine.flashAlpha = Math.max(0, cine.flashAlpha - dt * 1.9);
    const fl = document.getElementById('cine-flash');
    if (fl) fl.style.opacity = String(cine.flashAlpha);
  }
  const pFill = document.getElementById('cine-progress-fill');
  if (pFill) pFill.style.width = `${Math.min(100, (cine.t / Math.max(0.1, cine.dur)) * 100)}%`;

  for (let i = cine.tempObjects.length - 1; i >= 0; i--) {
    const obj = cine.tempObjects[i];
    if (!obj) { cine.tempObjects.splice(i, 1); continue; }
    const ud = obj.userData || {};
    if (ud.isExpandingRing) {
      obj.scale.addScalar(ud.speed * dt);
      if (obj.material) obj.material.opacity = Math.max(0, 1 - obj.scale.x / ud.maxScale);
      if (obj.scale.x >= ud.maxScale) {
        if (obj.parent) obj.parent.remove(obj);
        _disposeCineNode(obj);
        cine.tempObjects.splice(i, 1);
      }
    } else if (ud.isBill) {
      obj.position.y += ud.vy * dt;
      obj.rotation.x += ud.spin * dt;
      obj.rotation.y += ud.spin * 0.7 * dt;
      if (obj.position.y < 0.2) {
        if (obj.parent) obj.parent.remove(obj);
        _disposeCineNode(obj);
        cine.tempObjects.splice(i, 1);
      }
    } else if (ud.isBeamRing) {
      obj.position.y += dt * 4.6;
      if (obj.position.y > 24) obj.position.y = 1.2;
      obj.rotation.z += dt * 2.5;
    } else if (ud.isSirenRed) {
      obj.intensity = Math.sin(cine.t * 18) > 0 ? 4.8 : 0.15;
    } else if (ud.isSirenBlue) {
      obj.intensity = Math.sin(cine.t * 18) <= 0 ? 4.8 : 0.15;
    } else if (ud.isPulsePillar) {
      if (obj.material) obj.material.opacity = ud.baseOp + Math.sin(cine.t * 6) * 0.09;
      obj.rotation.y += dt * 0.8;
    } else if (ud.isHoverProp) {
      obj.position.y = ud.baseY + Math.sin(cine.t * 3.2 + ud.phase) * 0.45;
      if (ud.spin) { obj.rotation.x += dt * 2.2; obj.rotation.y += dt * 2.8; }
    } else if (ud.isFadingProp) {
      ud.life -= dt;
      if (obj.material) obj.material.opacity = Math.max(0, ud.life / ud.maxLife);
      if (ud.life <= 0) {
        if (obj.parent) obj.parent.remove(obj);
        _disposeCineNode(obj);
        cine.tempObjects.splice(i, 1);
      }
    }
  }
}
// ==================== FIN PARTE 1 DE 5 DE JS/CINEMATICAS.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/CINEMATICAS.JS (EDICIÓN UNIFICADA v8) — PARTE 2 DE 5
// =================================================================================================
// Incluye:
//  [5] Nuevo Poder Supremo: Visión Óptica de Cíclope X-Men (cyclopsSys — Tecla H • $3,500 • 1 Uso)
//      (Visor rubí 3D en el rostro -> se quita y lanza girando -> rayo óptico carmesí de 95 m)
//  [6] Dificultad Hardcore Real + Jefes Sin Delimitación de Área (bossHardcoreSys)
//      (Persecución libre por el mapa abierto, anti-cheese, anti-oneshot y fases más agresivas)
//  [7] Motor Anti-Tirones Real (perfSmoothSys — Light Budget, DPR/Shadow Adaptativo,
//      pausa de zonas ocultas y autoguardado diferido fuera de combate)
// =================================================================================================

// ==================== 5. VISIÓN ÓPTICA DE CÍCLOPE (X-MEN — MÁS FUERTE QUE GENKIDAMA) ====================
const cyclopsSys = {
  btnEl: null,
  stateObj: null,
  _keyBound: false,
  BASE_PRICE: 3500,
  BASE_DAMAGE: 2800,
  BEAM_LENGTH: 95,
  BEAM_RADIUS: 7.4,

  ensureState() {
    if (typeof state === 'undefined') return;
    if (state.cyclopsOwned === undefined) state.cyclopsOwned = false;
    if (state.cyclopsActive === undefined) state.cyclopsActive = false;
    if (state.cyclopsUses === undefined) state.cyclopsUses = 0;
  },

  initUI() {
    this.ensureState();
    const container = document.getElementById('game-container') || document.body;
    let b = document.getElementById('btn-cyclops-cast');
    if (!b) {
      b = document.createElement('button');
      b.id = 'btn-cyclops-cast';
      b.type = 'button';
      b.innerHTML = '🔴 ÓPTICO [H]';
      b.onclick = () => this.cast();
      container.appendChild(b);
    }
    this.btnEl = b;

    // Registrar en SHOP_CATALOG sin sobrescribir openShop() ni duplicar artículo
    if (typeof SHOP_CATALOG !== 'undefined' && Array.isArray(SHOP_CATALOG)) {
      if (!SHOP_CATALOG.some(it => it && it.id === 'cyclops')) {
        SHOP_CATALOG.push({
          id: 'cyclops',
          cat: 'powers',
          category: 'powers',
          rarity: 'mythic',
          name: '🔴 Visión Óptica Cíclope (Tecla H • 1 Uso)',
          desc: 'MÁS FUERTE QUE LA GENKIDAMA. Se quita el visor rubí y suelta un rayo rojo de 95 m que rompe escudos, clones y cristales (-2,800 base). 1 uso por compra.',
          price: this.BASE_PRICE,
          fixedPrice: true
        });
      }
    }

    // Envolver buyShopItem si existe para garantizar compra limpia de Cíclope
    if (typeof window.buyShopItem === 'function' && !window.buyShopItem._v8Cyclops) {
      const _origBuy = window.buyShopItem;
      window.buyShopItem = function (id) {
        if (id === 'cyclops') {
          cyclopsSys.ensureState();
          if (state.cyclopsOwned) {
            if (typeof showToast === 'function') showToast('🔴 Ya tienes la Visión Óptica lista. ¡Pulsa H para lanzarla!', '#ff4d6d');
            return;
          }
          if (state.money < cyclopsSys.BASE_PRICE) {
            if (typeof showToast === 'function') showToast(`❌ Necesitas $${cyclopsSys.BASE_PRICE.toLocaleString()} para la Visión Óptica.`, '#ef476f');
            return;
          }
          state.money -= cyclopsSys.BASE_PRICE;
          if (window.U10 && window.U10.stats) window.U10.stats.data.totalMoneySpent += cyclopsSys.BASE_PRICE;
          state.cyclopsOwned = true;
          cyclopsSys.refreshBtn();
          if (typeof audio !== 'undefined' && audio.playPowerReady) audio.playPowerReady();
          if (typeof updateHUD === 'function') updateHUD();
          if (typeof showToast === 'function') showToast('🔴😎 ¡VISIÓN ÓPTICA DE CÍCLOPE LISTA! Pulsa H o el botón rojo.', '#ff0033');
          return;
        }
        return _origBuy(id);
      };
      window.buyShopItem._v8Cyclops = true;
    }

    // Atajo H (evita chocar con Diario [J])
    if (!this._keyBound) {
      this._keyBound = true;
      window.addEventListener('keydown', (e) => {
        if (typeof state === 'undefined' || !state.started) return;
        if (typeof isDialogueOpen !== 'undefined' && isDialogueOpen) return;
        if (typeof cine !== 'undefined' && cine && cine.active) return;
        const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        if (e.code === 'KeyH') this.cast();
      });
    }
  },

  refreshBtn() {
    this.ensureState();
    if (!this.btnEl) this.btnEl = document.getElementById('btn-cyclops-cast');
    if (!this.btnEl) return;
    const show = Boolean(
      typeof state !== 'undefined' &&
      state.started &&
      state.cyclopsOwned &&
      !state.inCar &&
      !(typeof cine !== 'undefined' && cine && cine.active)
    );
    this.btnEl.style.display = show ? 'block' : 'none';
  },

  _buildVisorGroup() {
    const visorG = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.9, roughness: 0.18 });
    const quartzMat = new THREE.MeshBasicMaterial({ color: 0xff0033 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x161922, metalness: 0.72, roughness: 0.28 });

    // Cuerpo principal estilo visor táctico de cuarzo rubí
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.17, 0.14), frameMat);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.16), quartzMat);
    lens.position.z = 0.02;
    const bandL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.10, 0.44), darkMat);
    bandL.position.set(-0.30, 0, -0.22);
    const bandR = bandL.clone();
    bandR.position.x = 0.30;
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 8), darkMat);
    dial.rotation.z = Math.PI / 2;
    dial.position.set(0.32, 0, 0.02);

    visorG.add(bar, lens, bandL, bandR, dial);
    return visorG;
  },

  buildVisuals(dirVec) {
    this.cleanupFX(true);
    if (typeof scene === 'undefined' || typeof player === 'undefined' || !player.mesh) return;

    // 1) Visor rubí inicialmente acoplado a la cabeza (luego se desprende al aire)
    const visorG = this._buildVisorGroup();
    visorG.position.set(0, 0.05, 0.29);
    if (player.mesh.headG) player.mesh.headG.add(visorG);

    // 2) Dos ojos carmesí incandescentes que se encienden al quitarse los lentes
    const eyesG = new THREE.Group();
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0022 });
    const eyeCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe5ec });
    [-0.12, 0.12].forEach(ex => {
      const eOut = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), eyeMat);
      eOut.scale.set(1.3, 0.72, 0.65);
      eOut.position.set(ex, 0.05, 0.295);
      const eCore = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), eyeCoreMat);
      eCore.position.set(ex, 0.05, 0.335);
      eyesG.add(eOut, eCore);
    });
    const eyeLight = new THREE.PointLight(0xff0033, 0.0, 28);
    eyeLight.position.set(0, 0.1, 0.85);
    eyesG.add(eyeLight);
    eyesG.visible = false;
    if (player.mesh.headG) player.mesh.headG.add(eyesG);

    // 3) Rayo Óptico Carmesí Gigantesco de 95 m (núcleo blanco-rosado + manto rubí + aura exterior + 12 anillos concusivos)
    const beamG = new THREE.Group();
    const len = this.BEAM_LENGTH;

    const bCore = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 2.85, len, 18),
      new THREE.MeshBasicMaterial({ color: 0xfff0f3 })
    );
    bCore.rotation.x = Math.PI / 2;
    bCore.position.z = len * 0.5 + 0.35;

    const bInner = new THREE.Mesh(
      new THREE.CylinderGeometry(2.05, 4.9, len, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xff0033, transparent: true, opacity: 0.82,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    bInner.rotation.x = Math.PI / 2;
    bInner.position.z = len * 0.5 + 0.35;

    const bOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(2.95, 7.1, len, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x9d0208, transparent: true, opacity: 0.44,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    bOuter.rotation.x = Math.PI / 2;
    bOuter.position.z = len * 0.5 + 0.35;

    const eyeFlare = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 16, 14),
      new THREE.MeshBasicMaterial({
        color: 0xff1e4d, transparent: true, opacity: 0.92,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    eyeFlare.position.z = 0.65;

    const beamLight = new THREE.PointLight(0xff0033, 8.0, 62);
    beamLight.position.set(0, 0.5, 16);

    // 12 Anillos de fuerza concusiva corriendo a lo largo del haz óptico
    const shockRings = [];
    for (let i = 0; i < 12; i++) {
      const sr = new THREE.Mesh(
        new THREE.TorusGeometry(2.6 + (i / 11) * 3.8, 0.24, 8, 26),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xffffff : 0xff2a55,
          transparent: true, opacity: 0.9
        })
      );
      sr.position.z = 2.5 + i * 7.6;
      beamG.add(sr);
      shockRings.push(sr);
    }

    // Rayos secundarios espirales carmesí envolviendo el cañón óptico
    const helixG = new THREE.Group();
    const hMat = new THREE.MeshBasicMaterial({ color: 0xffb3c1 });
    const hGeo = new THREE.OctahedronGeometry(0.45, 0);
    for (let k = 0; k < 26; k++) {
      const z = 3.0 + k * 3.2;
      const a = k * 0.62;
      const rad = 2.4 + (k / 26) * 3.2;
      const s1 = new THREE.Mesh(hGeo, hMat);
      s1.position.set(Math.cos(a) * rad, Math.sin(a) * rad, z);
      const s2 = new THREE.Mesh(hGeo, hMat);
      s2.position.set(Math.cos(a + Math.PI) * rad, Math.sin(a + Math.PI) * rad, z);
      helixG.add(s1, s2);
    }

    beamG.add(bCore, bInner, bOuter, eyeFlare, beamLight, helixG);
    beamG.visible = false;
    scene.add(beamG);

    // 4) Aura roja vertical en el suelo (carga previa)
    const auraG = new THREE.Group();
    const aRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 3.8, 32),
      new THREE.MeshBasicMaterial({ color: 0xff0033, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    aRing.rotation.x = -Math.PI / 2;
    aRing.position.y = 0.14;
    auraG.add(aRing);
    auraG.position.copy(player.pos);
    scene.add(auraG);

    this.stateObj = {
      visorG,
      visorDetached: false,
      visorVel: new THREE.Vector3(),
      visorStartWorld: new THREE.Vector3(),
      eyesG,
      eyeLight,
      beamG,
      beamLight,
      shockRings,
      helixG,
      auraG,
      dir: dirVec.clone().normalize(),
      origin: player.pos.clone(),
      dmgDone: false
    };
  },

  detachVisorIntoAir(rightVec) {
    const so = this.stateObj;
    if (!so || so.visorDetached || !so.visorG) return;
    so.visorDetached = true;

    const wp = new THREE.Vector3();
    so.visorG.getWorldPosition(wp);
    if (so.visorG.parent) so.visorG.parent.remove(so.visorG);
    so.visorG.position.copy(wp);
    so.visorStartWorld.copy(wp);
    so.visorVel.set(rightVec.x * 4.8 - so.dir.x * 2.2, 5.8, rightVec.z * 4.8 - so.dir.z * 2.2);
    scene.add(so.visorG);
  },

  _hitsBeam(targetPos, extraRad = 1.6) {
    const so = this.stateObj;
    if (!so || !targetPos) return false;
    const dx = targetPos.x - so.origin.x;
    const dz = targetPos.z - so.origin.z;
    const proj = dx * so.dir.x + dz * so.dir.z;
    if (proj < -2.0 || proj > this.BEAM_LENGTH) return false;
    const perpX = dx - so.dir.x * proj;
    const perpZ = dz - so.dir.z * proj;
    const coneRadius = this.BEAM_RADIUS + Math.max(0, proj / this.BEAM_LENGTH) * 4.2 + extraRad;
    return Math.hypot(perpX, perpZ) <= coneRadius;
  },

  applyDamage() {
    const so = this.stateObj;
    if (!so || so.dmgDone) return;
    so.dmgDone = true;

    const mult = (typeof getDmgMult === 'function') ? getDmgMult() : 1;
    const rawDmg = Math.round(this.BASE_DAMAGE * mult);
    let hits = 0;

    // Bandera temporal para que bossHardcoreSys permita un cap más alto (55%) en Visión Óptica
    window._cyclopsDamageWindow = true;
    try {
      // 1) Destruye todos los escudos/generadores/cristales/clones en la trayectoria (y barre enemigos menores)
      if (typeof bully !== 'undefined' && bully && bully.active && this._hitsBeam(bully.pos, 2.5)) {
        if (typeof damageBully === 'function') damageBully(rawDmg);
        hits++;
      }
      if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.active && this._hitsBeam(hulkBoss.pos, 3.2)) {
        if (typeof hulkArenaProps !== 'undefined' && Array.isArray(hulkArenaProps)) {
          hulkArenaProps.forEach(p => { if (p && p.intact && p.type === 'barrel' && typeof shatterArenaProp === 'function') shatterArenaProp(p, true); });
        }
        if (typeof damageHulk === 'function') damageHulk(rawDmg);
        hits++;
      }
      if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
        if (typeof electroGenerators !== 'undefined' && Array.isArray(electroGenerators)) {
          electroGenerators.forEach((g, idx) => {
            if (g && g.alive && typeof damageElectroGenerator === 'function') damageElectroGenerator(idx, 9999);
          });
        }
        if (this._hitsBeam(electroBoss.pos, 3.5) && typeof damageElectroMateo === 'function') {
          damageElectroMateo(rawDmg);
          hits++;
        }
      }
      if (typeof psychoAlonso !== 'undefined' && psychoAlonso && psychoAlonso.active) {
        if (typeof psychoClones !== 'undefined' && Array.isArray(psychoClones)) {
          psychoClones.forEach(c => { if (c) c.hp = 0; });
        }
        if (this._hitsBeam(psychoAlonso.pos, 3.0) && typeof damagePsychoAlonso === 'function') {
          damagePsychoAlonso(rawDmg);
          hits++;
        }
      }
      if (typeof sansBoss !== 'undefined' && sansBoss && sansBoss.active && this._hitsBeam(sansBoss.pos, 3.5)) {
        // Quita 6 esquives de golpe (respetando la regla de El Calaca sin bucle infinito)
        if (sansBoss.dodgesLeft > 0) {
          sansBoss.dodgesLeft = Math.max(1, sansBoss.dodgesLeft - 5);
          sansBoss.dodgeCD = 0;
        }
        if (typeof tryHitSans === 'function') tryHitSans(rawDmg);
        hits++;
      }
      if (state.inHell) {
        if (typeof hellImps !== 'undefined' && Array.isArray(hellImps)) {
          hellImps.forEach((imp, i) => {
            if (imp && imp.alive && typeof damageHellImp === 'function') { damageHellImp(i, rawDmg); hits++; }
          });
        }
        if (typeof hellDemon !== 'undefined' && hellDemon && hellDemon.alive && this._hitsBeam(hellDemon.pos, 4.5)) {
          if (typeof damageHellDemon === 'function') damageHellDemon(rawDmg);
          hits++;
        }
      }
      if (state.ufoActive && typeof ufoBoss !== 'undefined' && ufoBoss) {
        if (typeof ufoDrones !== 'undefined' && Array.isArray(ufoDrones)) {
          for (let i = ufoDrones.length - 1; i >= 0; i--) {
            if (typeof damageDrone === 'function') damageDrone(i, rawDmg);
            hits++;
          }
        }
        if (typeof damageUfo === 'function') { damageUfo(rawDmg); hits++; }
      }
      if (window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active) {
        window.U10.moon.shieldCrystals.forEach((c, i) => {
          if (c && c.alive) window.U10.moon.damageCrystal(i, 9999);
        });
        if (this._hitsBeam(window.U10.moon.boss.pos, 6.5)) {
          window.U10.moon.damageLunarBoss(rawDmg);
          hits++;
        }
      }
      if (window.U10 && window.U10.moleTunnel && (state.inTunnel || state.inMoleTunnel)) {
        window.U10.moleTunnel.moles.forEach((m, i) => {
          if (m && m.alive && this._hitsBeam(m.pos, 3.0)) { window.U10.moleTunnel.damageMole(i, rawDmg); hits++; }
        });
        const mb = window.U10.moleTunnel.boss;
        if (mb && mb.active && this._hitsBeam(mb.pos, 4.0)) {
          mb.burrowed = false;
          window.U10.moleTunnel.damageMoleKing(rawDmg);
          hits++;
        }
      }
      if (typeof cafeZombies !== 'undefined' && Array.isArray(cafeZombies)) {
        for (let i = cafeZombies.length - 1; i >= 0; i--) {
          if (cafeZombies[i] && typeof damageCafeZombie === 'function') { damageCafeZombie(i, rawDmg); hits++; }
        }
      }
    } finally {
      window._cyclopsDamageWindow = false;
    }

    if (window.UIController && window.UIController.triggerHitMarker && hits > 0) {
      window.UIController.triggerHitMarker(true);
    }
    if (hits > 0 && typeof styleSys !== 'undefined' && styleSys.add) {
      styleSys.add(750, '🔴 ¡RAYO ÓPTICO CÍCLOPE!');
    }
    if (typeof spawnFloatingNum === 'function') {
      spawnFloatingNum(
        player.pos.clone().add(new THREE.Vector3(0, 4.2, 0)),
        hits > 0 ? `🔴 ¡ÓPTICO -${rawDmg}!` : '🔴 ¡BARRIDO CARMESÍ!',
        '#ff0033'
      );
    }
  },

  cleanupFX(keepStateFlag = false) {
    const so = this.stateObj;
    if (so) {
      const kill = (obj) => {
        if (!obj) return;
        try {
          if (obj.parent) obj.parent.remove(obj);
          else if (typeof scene !== 'undefined') scene.remove(obj);
        } catch (_) {}
        _disposeCineNode(obj);
      };
      kill(so.visorG);
      kill(so.eyesG);
      kill(so.beamG);
      kill(so.auraG);
    }
    this.stateObj = null;
    if (!keepStateFlag && typeof state !== 'undefined') {
      state.cyclopsActive = false;
    }
  },

  cast() {
    this.ensureState();
    if (typeof state === 'undefined' || !state.started || state.inCar) return;
    if ((typeof isDialogueOpen !== 'undefined' && isDialogueOpen) || (typeof cine !== 'undefined' && cine && cine.active)) return;
    if (!state.cyclopsOwned) {
      if (typeof showToast === 'function') {
        showToast(`🔒 Compra la Visión Óptica de Cíclope en la Tienda (B) por $${this.BASE_PRICE.toLocaleString()}.`, '#ff4d6d');
      }
      return;
    }

    // Apuntar automáticamente al jefe activo más cercano si existe
    const tgt = (typeof getActiveCombatTarget === 'function') ? getActiveCombatTarget() : null;
    if (tgt && tgt.pos) {
      const toT = tgt.pos.clone().sub(player.pos);
      if (Math.hypot(toT.x, toT.z) > 0.2) player.rotY = Math.atan2(toT.x, toT.z);
    }
    const dirVec = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();

    state.cyclopsOwned = false;
    state.cyclopsActive = true;
    state.cyclopsUses = (state.cyclopsUses || 0) + 1;
    this.refreshBtn();
    this.buildVisuals(dirVec);

    const onFinish = () => {
      if (this.stateObj && !this.stateObj.dmgDone) this.applyDamage();
      this.cleanupFX(false);
      document.body.classList.remove('cyclops-active');
      if (typeof showToast === 'function') {
        showToast('🔴 Visión Óptica consumida. Puedes volver a comprarla en la Tienda (B) por $3,500.', '#ffd166');
      }
      if (typeof updateHUD === 'function') updateHUD();
    };

    if (typeof startCinematic === 'function') {
      startCinematic('v8_cyclops_blast', 7.8, '🔴 VISIÓN ÓPTICA: ¡DESATAR!', onFinish, 'X-MEN SUPREMO • 1 SOLO USO');
    } else {
      this.applyDamage();
      onFinish();
    }
  },

  update() {
    this.refreshBtn();
  }
};
window.cyclopsSys = cyclopsSys;
window.triggerCyclopsPower = () => cyclopsSys.cast();

// ==================== 6. DIFICULTAD HARDCORE + JEFES SIN DELIMITACIÓN DE ÁREA ====================
const bossHardcoreSys = {
  installed: false,
  _chaseToastCD: 0,
  _tmpToP: new THREE.Vector3(),

  // Valores hardcore (pelea más larga, más peligrosa y sin one-shots)
  HP: {
    fer: 1350,
    hulk: 2150,
    electro: 2350,
    demon: 3100,
    sansDodges: 48,
    psycho: 2750,
    ovni: 1250,
    lunar: 3800,
    mole: 2950
  },

  // Aplica tope anti-oneshot para que ningún ataque mate a un jefe de un solo clic
  clampSingleHit(dmg, maxHp, isHardcoreCap = true) {
    if (!isHardcoreCap || !maxHp || maxHp <= 0) return dmg;
    const isCyclops = Boolean(window._cyclopsDamageWindow);
    const maxPct = isCyclops ? 0.55 : 0.34;
    const cap = Math.max(180, Math.round(maxHp * maxPct));
    return Math.min(Math.round(dmg), cap);
  },

  // Mantiene al jefe dentro del borde exterior del mundo (sin muros invisibles pequeños)
  clampToOpenWorld(pos) {
    if (state.inMoon && window.U10) {
      const mc = window.U10.CONFIG.MOON_CENTER;
      const dx = pos.x - mc.x, dz = pos.z - mc.z;
      const d = Math.hypot(dx, dz);
      if (d > 68) { pos.x = mc.x + (dx / d) * 68; pos.z = mc.z + (dz / d) * 68; }
      return;
    }
    if ((state.inTunnel || state.inMoleTunnel) && window.U10) {
      const tc = window.U10.CONFIG.MOLE_TUNNEL_CENTER;
      const dx = pos.x - tc.x, dz = pos.z - tc.z;
      const d = Math.hypot(dx, dz);
      if (d > 41) { pos.x = tc.x + (dx / d) * 41; pos.z = tc.z + (dz / d) * 41; }
      return;
    }
    if (state.inHell) {
      pos.x = Math.max(196, Math.min(284, pos.x));
      pos.z = Math.max(-72, Math.min(40, pos.z));
      return;
    }
    // Campus completo + Plaza Dila + El Centro (libertad total de movimiento)
    pos.x = Math.max(-108, Math.min(108, pos.x));
    pos.z = Math.max(-118, Math.min(254, pos.z));
  },

  notifyRelentless(bossName) {
    if (this._chaseToastCD > 0) return;
    this._chaseToastCD = 11.0;
    if (typeof showToast === 'function') {
      showToast(`⚔️ ¡${bossName} no suelta la pelea! Te persigue por todo el mapa.`, '#ff4d6d');
    }
    if (typeof audio !== 'undefined' && audio.playBossEnrage) audio.playBossEnrage();
  },

  install() {
    if (this.installed) return;
    this.installed = true;

    // Elevar multiplicadores globales de dificultad real
    if (typeof DIFFICULTY !== 'undefined' && DIFFICULTY) {
      DIFFICULTY.enemyDmgMult = Math.max(DIFFICULTY.enemyDmgMult || 1.5, 1.72);
      DIFFICULTY.enemySpdMult = Math.max(DIFFICULTY.enemySpdMult || 1.2, 1.32);
      DIFFICULTY.qteWindow = Math.min(DIFFICULTY.qteWindow || 0.8, 0.72);
    }

    const wrapStart = (fnName, applyFn) => {
      if (typeof window[fnName] === 'function' && !window[fnName]._v8Hardcore) {
        const orig = window[fnName];
        window[fnName] = function (...args) {
          const ret = orig.apply(this, args);
          applyFn();
          return ret;
        };
        window[fnName]._v8Hardcore = true;
      }
    };

    const wrapDamage = (fnName, getMaxHp, allowAntiOneShot = true) => {
      if (typeof window[fnName] === 'function' && !window[fnName]._v8Hardcore) {
        const orig = window[fnName];
        window[fnName] = function (dmg, ...rest) {
          const safe = allowAntiOneShot
            ? bossHardcoreSys.clampSingleHit(dmg, getMaxHp(), true)
            : dmg;
          return orig.call(this, safe, ...rest);
        };
        window[fnName]._v8Hardcore = true;
      }
    };

    // 1) HP Hardcore al iniciar cada jefe
    wrapStart('startBullyFight', () => {
      if (typeof bully !== 'undefined' && bully) {
        bully.hp = bully.maxHp = this.HP.fer;
        if (typeof updateBossBar === 'function') updateBossBar(bully.hp, bully.maxHp);
      }
    });
    wrapStart('startHulkFight', () => {
      if (typeof hulkBoss !== 'undefined' && hulkBoss) {
        hulkBoss.hp = hulkBoss.maxHp = this.HP.hulk;
        if (typeof updateBossBar === 'function') updateBossBar(hulkBoss.hp, hulkBoss.maxHp);
      }
    });
    wrapStart('startElectroMateoFight', () => {
      if (typeof electroBoss !== 'undefined' && electroBoss) {
        electroBoss.hp = electroBoss.maxHp = this.HP.electro;
        if (typeof updateBossBar === 'function') updateBossBar(electroBoss.hp, electroBoss.maxHp);
      }
    });
    wrapStart('startSansFight', () => {
      if (typeof sansBoss !== 'undefined' && sansBoss) {
        sansBoss.dodgesLeft = sansBoss.maxDodges = this.HP.sansDodges;
        if (typeof updateBossBar === 'function') updateBossBar(sansBoss.dodgesLeft, sansBoss.maxDodges);
      }
    });
    wrapStart('startPsychoAlonsoFight', () => {
      if (typeof psychoAlonso !== 'undefined' && psychoAlonso) {
        psychoAlonso.hp = psychoAlonso.maxHp = this.HP.psycho;
        if (typeof updateBossBar === 'function') updateBossBar(psychoAlonso.hp, psychoAlonso.maxHp);
      }
    });

    if (typeof hellDemon !== 'undefined' && hellDemon) {
      hellDemon.maxHp = this.HP.demon;
      if (!hellDemon.hp || hellDemon.hp < this.HP.demon) hellDemon.hp = this.HP.demon;
    }

    if (window.U10 && window.U10.moon && typeof window.U10.moon.startLunarBossFight === 'function' && !window.U10.moon.startLunarBossFight._v8Hardcore) {
      const _origMoonStart = window.U10.moon.startLunarBossFight.bind(window.U10.moon);
      window.U10.moon.startLunarBossFight = function () {
        _origMoonStart();
        const b = window.U10.moon.boss;
        b.hp = b.maxHp = bossHardcoreSys.HP.lunar;
        if (typeof updateBossBar === 'function') updateBossBar(b.hp, b.maxHp);
      };
      window.U10.moon.startLunarBossFight._v8Hardcore = true;
    }

    if (window.U10 && window.U10.moleTunnel && typeof window.U10.moleTunnel.startBossFight === 'function' && !window.U10.moleTunnel.startBossFight._v8Hardcore) {
      const _origMoleStart = window.U10.moleTunnel.startBossFight.bind(window.U10.moleTunnel);
      window.U10.moleTunnel.startBossFight = function () {
        _origMoleStart();
        const b = window.U10.moleTunnel.boss;
        b.hp = b.maxHp = bossHardcoreSys.HP.mole;
        if (typeof updateBossBar === 'function') updateBossBar(b.hp, b.maxHp);
      };
      window.U10.moleTunnel.startBossFight._v8Hardcore = true;
    }

    // 2) Tope anti-oneshot en todas las funciones de daño a jefe
    wrapDamage('damageBully', () => (typeof bully !== 'undefined' && bully) ? bully.maxHp : 0);
    wrapDamage('damageHulk', () => (typeof hulkBoss !== 'undefined' && hulkBoss) ? hulkBoss.maxHp : 0);
    wrapDamage('damageElectroMateo', () => (typeof electroBoss !== 'undefined' && electroBoss) ? electroBoss.maxHp : 0);
    wrapDamage('damageHellDemon', () => (typeof hellDemon !== 'undefined' && hellDemon) ? hellDemon.maxHp : 0);
    wrapDamage('damagePsychoAlonso', () => (typeof psychoAlonso !== 'undefined' && psychoAlonso) ? psychoAlonso.maxHp : 0);
    wrapDamage('damageUfo', () => (typeof state !== 'undefined' && state.ufoMaxHp) ? state.ufoMaxHp : this.HP.ovni);
    wrapDamage('damageLunarBoss', () => (window.U10 && window.U10.moon && window.U10.moon.boss) ? window.U10.moon.boss.maxHp : 0);
    wrapDamage('damageMoleBoss', () => (window.U10 && window.U10.moleTunnel && window.U10.moleTunnel.boss) ? window.U10.moleTunnel.boss.maxHp : 0);

    // 3) Quitar la delimitación invisible de Electro Mateo (persecución libre por todo el mapa)
    if (typeof window.updateElectroMateoBoss === 'function' && !window.updateElectroMateoBoss._v8FreeArena) {
      const _origUpdateElectro = window.updateElectroMateoBoss;
      window.updateElectroMateoBoss = function (dt, enemyDt, elapsed) {
        _origUpdateElectro(dt, enemyDt, elapsed);
        if (typeof electroBoss === 'undefined' || !electroBoss || !electroBoss.active || electroBoss.stunTimer > 0) return;
        if (typeof player === 'undefined' || !player.pos) return;
        if (state.inHell || state.inMoon || state.inTunnel || state.inMoleTunnel) return;

        const dx = player.pos.x - electroBoss.pos.x;
        const dz = player.pos.z - electroBoss.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 10.5) {
          const chaseSpd = (d > 26 ? 13.5 : 8.2) * (DIFFICULTY.enemySpdMult || 1.25);
          electroBoss.pos.x += (dx / d) * chaseSpd * enemyDt;
          electroBoss.pos.z += (dz / d) * chaseSpd * enemyDt;
          bossHardcoreSys.clampToOpenWorld(electroBoss.pos);
          if (electroBoss.mesh && electroBoss.mesh.root) electroBoss.mesh.root.position.copy(electroBoss.pos);
        }
        // Si el jugador corre demasiado lejos, hace un Volt Blink directo cerca de él
        if (d > 30) {
          const ang = Math.random() * Math.PI * 2;
          const oldP = electroBoss.pos.clone().add(new THREE.Vector3(0, 1.6, 0));
          electroBoss.pos.x = player.pos.x + Math.cos(ang) * 9.5;
          electroBoss.pos.z = player.pos.z + Math.sin(ang) * 9.5;
          bossHardcoreSys.clampToOpenWorld(electroBoss.pos);
          if (typeof spawnLightningArc3D === 'function') {
            spawnLightningArc3D(oldP, electroBoss.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 0xffd166, 0.32, 1.4);
          }
          bossHardcoreSys.notifyRelentless('Electro Mateo');
        }
      };
      window.updateElectroMateoBoss._v8FreeArena = true;
    }

    // 4) Quitar la delimitación invisible de El Calaca (esquiva alrededor del jugador en cualquier zona)
    if (typeof window.updateSansBoss === 'function' && !window.updateSansBoss._v8FreeArena) {
      const _origUpdateSans = window.updateSansBoss;
      window.updateSansBoss = function (dt, enemyDt, elapsed) {
        _origUpdateSans(dt, enemyDt, elapsed);
        if (typeof sansBoss === 'undefined' || !sansBoss || !sansBoss.active || sansBoss.tired) return;
        if (typeof player === 'undefined' || !player.pos) return;
        if (state.inHell || state.inMoon || state.inTunnel || state.inMoleTunnel) return;

        const dx = player.pos.x - sansBoss.pos.x;
        const dz = player.pos.z - sansBoss.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 14) {
          const spd = (d > 28 ? 14.5 : 8.5);
          sansBoss.pos.x += (dx / d) * spd * enemyDt;
          sansBoss.pos.z += (dz / d) * spd * enemyDt;
          bossHardcoreSys.clampToOpenWorld(sansBoss.pos);
          if (sansBoss.mesh && sansBoss.mesh.root) sansBoss.mesh.root.position.copy(sansBoss.pos);
        }
        if (d > 34) {
          const ang = Math.random() * Math.PI * 2;
          sansBoss.pos.x = player.pos.x + Math.cos(ang) * 9.0;
          sansBoss.pos.z = player.pos.z + Math.sin(ang) * 9.0;
          bossHardcoreSys.clampToOpenWorld(sansBoss.pos);
          bossHardcoreSys.notifyRelentless('El Calaca');
        }
      };
      window.updateSansBoss._v8FreeArena = true;
    }

    // 5) Quitar anclaje fijo al centro de la Luna para el Emperador OVNI Lunar
    if (window.U10 && window.U10.moon && !window.U10.moon._v8FreeOrbit) {
      const _origMoonUpdate = window.U10.moon.update.bind(window.U10.moon);
      window.U10.moon.update = function (dt, elapsed) {
        _origMoonUpdate(dt, elapsed);
        const b = window.U10.moon.boss;
        if (!state.inMoon || !b || !b.active || b.stunTimer > 0 || !b.group || !player || !player.pos) return;
        const mc = window.U10.CONFIG.MOON_CENTER;
        const orbSpd = 0.55 + b.phase * 0.16;
        const tx = player.pos.x + Math.sin(elapsed * orbSpd) * 16;
        const tz = player.pos.z + Math.cos(elapsed * orbSpd * 0.85) * 14;
        b.pos.x += (tx - b.pos.x) * Math.min(1, dt * 1.4);
        b.pos.z += (tz - b.pos.z) * Math.min(1, dt * 1.4);
        bossHardcoreSys.clampToOpenWorld(b.pos);
        b.group.position.set(b.pos.x - mc.x, b.pos.y - mc.y, b.pos.z - mc.z);
      };
      window.U10.moon._v8FreeOrbit = true;
    }
  },

  update(dt) {
    if (this._chaseToastCD > 0) this._chaseToastCD = Math.max(0, this._chaseToastCD - dt);
    if (typeof state === 'undefined' || !state.started || typeof player === 'undefined' || !player.pos) return;
    if (typeof cine !== 'undefined' && cine && cine.active) return;

    // Presión extra si intentas escapar demasiado lejos de Fer o Hulk Rudolf
    if (typeof bully !== 'undefined' && bully && bully.active) {
      const d = Math.hypot(player.pos.x - bully.pos.x, player.pos.z - bully.pos.z);
      if (d > 26) {
        const dx = player.pos.x - bully.pos.x, dz = player.pos.z - bully.pos.z;
        bully.pos.x += (dx / d) * 12.5 * dt;
        bully.pos.z += (dz / d) * 12.5 * dt;
        this.clampToOpenWorld(bully.pos);
        if (bully.mesh && bully.mesh.root) bully.mesh.root.position.copy(bully.pos);
        this.notifyRelentless('Fer');
      }
    }
    if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.active && hulkBoss.action !== 'stunned') {
      const d = Math.hypot(player.pos.x - hulkBoss.pos.x, player.pos.z - hulkBoss.pos.z);
      if (d > 30) {
        const dx = player.pos.x - hulkBoss.pos.x, dz = player.pos.z - hulkBoss.pos.z;
        hulkBoss.pos.x += (dx / d) * 14.0 * dt;
        hulkBoss.pos.z += (dz / d) * 14.0 * dt;
        this.clampToOpenWorld(hulkBoss.pos);
        if (hulkBoss.mesh && hulkBoss.mesh.root) hulkBoss.mesh.root.position.copy(hulkBoss.pos);
        this.notifyRelentless('Hulk Rudolf');
      }
    }
  }
};
window.bossHardcoreSys = bossHardcoreSys;

// ==================== 7. MOTOR ANTI-TIRONES (LIGHT BUDGET, DPR/SOMBRAS E IDLE AUTOSAVE) ====================
const perfSmoothSys = {
  installed: false,
  avgDt: 0.016,
  _lightCache: [],
  _lightRefreshTimer: 0,
  _shadowTick: 0,
  _lowQualityActive: false,
  _origPixelRatio: 1,
  _tmpPos: new THREE.Vector3(),
  _tmpPlayerPos: new THREE.Vector3(),
  MAX_ACTIVE_LIGHTS: 6,

  install() {
    if (this.installed) return;
    this.installed = true;

    if (typeof renderer !== 'undefined' && renderer && typeof renderer.getPixelRatio === 'function') {
      this._origPixelRatio = Math.min(2, renderer.getPixelRatio() || 1);
    }

    // 1) Diferir el autoguardado silencioso para evitar micro-trabones en pleno combate o cinemática
    if (window.U10 && window.U10.saveSystem && typeof window.U10.saveSystem.saveSlot === 'function' && !window.U10.saveSystem._v8IdleSave) {
      const _origSave = window.U10.saveSystem.saveSlot.bind(window.U10.saveSystem);
      window.U10.saveSystem.saveSlot = function (slotIdx = 1, silent = false) {
        if (!silent) return _origSave(slotIdx, false);
        const busy = Boolean(
          (typeof cine !== 'undefined' && cine && cine.active) ||
          (typeof bully !== 'undefined' && bully && bully.active) ||
          (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.active) ||
          (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) ||
          (typeof sansBoss !== 'undefined' && sansBoss && sansBoss.active) ||
          (typeof psychoAlonso !== 'undefined' && psychoAlonso && psychoAlonso.active) ||
          (typeof state !== 'undefined' && (state.ufoActive || state.carChaseActive))
        );
        if (busy) return false;
        if (typeof window.requestIdleCallback === 'function') {
          window.requestIdleCallback(() => { try { _origSave(slotIdx, true); } catch (_) {} }, { timeout: 1800 });
          return true;
        }
        setTimeout(() => { try { _origSave(slotIdx, true); } catch (_) {} }, 120);
        return true;
      };
      window.U10.saveSystem._v8IdleSave = true;
    }

    // 2) Pausar animación de lava si el jugador está en el campus (reduce trabajo innecesario por frame)
    this._refreshLightCache();
  },

  _refreshLightCache() {
    if (typeof scene === 'undefined' || !scene) return;
    this._lightCache.length = 0;
    scene.traverse(obj => {
      if (obj && obj.isPointLight) {
        this._lightCache.push({
          light: obj,
          baseIntensity: obj.intensity > 0 ? obj.intensity : 1.0,
          isPriority: Boolean(obj.intensity >= 3.2 || obj.distance >= 40)
        });
      }
    });
  },

  update(dt) {
    if (typeof scene === 'undefined' || typeof renderer === 'undefined' || !renderer) return;
    const clampedDt = Math.min(0.12, Math.max(0.001, dt || 0.016));
    this.avgDt = this.avgDt * 0.92 + clampedDt * 0.08;

    // 1) Escalado adaptativo de PixelRatio y cadencia de sombras si hay tirones
    if (this.avgDt > 0.028 && !this._lowQualityActive) {
      this._lowQualityActive = true;
      try {
        renderer.setPixelRatio(Math.min(1.0, this._origPixelRatio));
        if (renderer.shadowMap) renderer.shadowMap.autoUpdate = false;
      } catch (_) {}
    } else if (this.avgDt < 0.019 && this._lowQualityActive) {
      this._lowQualityActive = false;
      try {
        renderer.setPixelRatio(Math.min(1.5, this._origPixelRatio));
        if (renderer.shadowMap) renderer.shadowMap.autoUpdate = true;
      } catch (_) {}
    }

    if (this._lowQualityActive && renderer.shadowMap && !renderer.shadowMap.autoUpdate) {
      this._shadowTick = (this._shadowTick + 1) % 3;
      if (this._shadowTick === 0) renderer.shadowMap.needsUpdate = true;
    }

    // 2) Recorte suave de exceso de partículas cuando bajan los FPS
    if (this._lowQualityActive && typeof particles !== 'undefined' && Array.isArray(particles) && particles.length > 340) {
      const trim = Math.min(20, particles.length - 300);
      for (let i = 0; i < trim; i++) {
        const p = particles.shift();
        if (p && p.mesh) {
          p.mesh.visible = false;
          if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
          if (typeof particlePool !== 'undefined') particlePool.push(p.mesh);
        }
      }
    }

    // 3) Presupuesto estricto de PointLights (mantiene solo las ~6 más cercanas/prioritarias)
    this._lightRefreshTimer -= clampedDt;
    if (this._lightRefreshTimer <= 0) {
      this._lightRefreshTimer = 1.6;
      if (this._lightCache.length === 0 || (typeof cine !== 'undefined' && cine && cine.active)) {
        this._refreshLightCache();
      }
      if (this._lightCache.length > this.MAX_ACTIVE_LIGHTS && typeof player !== 'undefined' && player.pos) {
        this._tmpPlayerPos.copy(player.pos);
        const scored = [];
        for (let i = 0; i < this._lightCache.length; i++) {
          const entry = this._lightCache[i];
          if (!entry.light || !entry.light.parent) continue;
          entry.light.getWorldPosition(this._tmpPos);
          const dSq = this._tmpPos.distanceToSquared(this._tmpPlayerPos);
          const score = entry.isPriority ? dSq * 0.25 : dSq;
          scored.push({ entry, score });
        }
        scored.sort((a, b) => a.score - b.score);
        for (let i = 0; i < scored.length; i++) {
          const allow = i < this.MAX_ACTIVE_LIGHTS;
          scored[i].entry.light.visible = allow;
        }
      }
    }
  }
};
window.perfSmoothSys = perfSmoothSys;

function installV8PowerAndBalanceHooks() {
  cyclopsSys.initUI();
  bossHardcoreSys.install();
  perfSmoothSys.install();
}
// ==================== FIN PARTE 2 DE 5 DE JS/CINEMATICAS.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/CINEMATICAS.JS (EDICIÓN UNIFICADA v8) — PARTE 3 DE 5
// =================================================================================================
// Incluye:
//  [8] Perfiles de retratos cinematográficos unificados (CINE_PROFILES v8)
//  [9] Disparadores de campaña, transiciones de fase y sistema persistente de los 7 (+1) finales
// [10] Director Cinematográfico v8 — Bloque 1:
//      - v8_cyclops_blast (4 actos: carga -> se quita lentes rubí al aire -> rayo de 95m -> cierre)
//      - intro, boss (Fer), fer_victory, explosion (Lab 102), hulk_accident, hulk_phase2, hulk_cured
// =================================================================================================

// ==================== 8. PERFILES DE RETRATOS CINEMATOGRÁFICOS UNIFICADOS ====================
const CINE_PROFILES = {
  narrador: { bgTop: '#241432', bgBot: '#0f0c18', poloColor: '#7b1e32', skinColor: '#ffd166', isPapiGod: true },
  fer: { name: 'Fer', isBully: true, hasHoodie: true, hoodieColor: '#3b0d11', skinColor: '#d9a482', bgTop: '#4a0814', bgBot: '#12080d' },
  hulk: { name: 'Hulk Rudolf', isHulk: true, hairColor: '#1b4332', bgTop: '#1b4332', bgBot: '#081c15' },
  electro: { name: 'Electro Mateo', isElectro: true, bgTop: '#003566', bgBot: '#040814' },
  motomoto: { name: 'Prefecto Moto Moto', poloColor: '#1d3557', isBully: true, skinColor: '#c98f66', bgTop: '#14213d', bgBot: '#0a0f1d' },
  donchema: { name: 'Don Chema', poloColor: '#2b9348', hasCap: true, capColor: '#1b4332', skinColor: '#d49a74', bgTop: '#1b4332', bgBot: '#101916' },
  andres: { name: 'Andrés', poloColor: '#7b1e32', hairStyle: 'messy', skinColor: '#d9a482', bgTop: '#590d22', bgBot: '#16131f' },
  kike: { name: 'Kike', hasHoodie: true, hoodieColor: '#3a0ca3', hasGlasses: true, skinColor: '#dfab87', bgTop: '#3a0ca3', bgBot: '#120f1c' },
  izak: { name: 'Izak', hasHoodie: true, hoodieColor: '#1d3557', hasCap: true, capColor: '#e63946', skinColor: '#d9a482', bgTop: '#1d3557', bgBot: '#111626' },
  roque: { name: 'Roque Enroque', poloColor: '#2a9d8f', hasGlasses: true, hairStyle: 'bangs', skinColor: '#e2b08d', bgTop: '#1b4332', bgBot: '#0f1c18' },
  chavas4to: { name: 'Las Chavas de 4to', poloColor: '#d62828', longHair: true, hairColor: '#3d1e10', skinColor: '#e2b08d', bgTop: '#6a1b4d', bgBot: '#1b1024' },
  katia: { name: 'Katia (Ex de Alonso)', hasHoodie: true, hoodieColor: '#7209b7', longHair: true, hairColor: '#1b1412', skinColor: '#dfab87', bgTop: '#5a189a', bgBot: '#12091c' },
  bodoque: { name: 'Juan Carlos Bodoque', isRabbit: true, bgTop: '#6a040f', bgBot: '#12060a' },
  calaca: { name: 'El Calaca', isSans: true, bgTop: '#03045e', bgBot: '#000814' },
  psycho: { name: 'Alonso Psicópata', isBully: true, hasHoodie: true, hoodieColor: '#12061c', hoodUp: true, hasGlasses: true, skinColor: '#d8b4a0', bgTop: '#590d22', bgBot: '#0b0314' },
  demon: { name: 'Señor Demonio', isBully: true, hasHoodie: true, hoodieColor: '#370617', skinColor: '#d00000', hairColor: '#111111', bgTop: '#6a040f', bgBot: '#140205' },
  satan: { name: 'Don Satán de Cálculo', isBully: true, hasHoodie: true, hoodieColor: '#3b0008', skinColor: '#e63946', hasGlasses: true, bgTop: '#4a040c', bgBot: '#120306' },
  ufo: { name: 'Comandante OVNI', isUfo: true, bgTop: '#023047', bgBot: '#001219' },
  lunar: { name: 'Emperador OVNI Lunar', isUfo: true, bgTop: '#240046', bgBot: '#040614' },
  mole: { name: 'El Rey Topo', isBully: true, hasHoodie: true, hoodieColor: '#5c3a21', skinColor: '#8d5b3e', bgTop: '#3d1e0a', bgBot: '#120804' },
  roman: { name: 'Román', hasHoodie: true, hoodieColor: '#2b9348', hoodUp: true, skinColor: '#c98f66', bgTop: '#1b4332', bgBot: '#121a16' },
  cyclops: { name: 'Visión Óptica', hasHoodie: true, hoodieColor: '#1d3557', hasGlasses: true, skinColor: '#d9a482', bgTop: '#6a040f', bgBot: '#140207' }
};

function getSquadProfile(idx) {
  if (typeof SQUAD !== 'undefined' && SQUAD[idx]) return SQUAD[idx];
  return CINE_PROFILES.narrador;
}

// Helper interno para salir de dimensiones alternas antes de eventos/finales de campus
function _leaveAltDimensionsForCampusEvent() {
  if (typeof state === 'undefined') return;
  if (state.inCar && typeof exitCar === 'function') exitCar();
  if (state.inHell && typeof exitHell === 'function') exitHell();
  if (state.inMoon && window.U10 && window.U10.moon && typeof window.U10.moon.exitMoon === 'function') {
    window.U10.moon.exitMoon();
  }
  if ((state.inTunnel || state.inMoleTunnel) && window.U10 && window.U10.moleTunnel && typeof window.U10.moleTunnel.exitTunnel === 'function') {
    window.U10.moleTunnel.exitTunnel();
  }
}

// ==================== 9. DISPARADORES DE EVENTOS Y SISTEMA PERSISTENTE DE FINALES ====================
function triggerLabExplosion() {
  if (state.explosionDone || state.explosionActive || state.inHell || state.inMoon || state.inTunnel || state.inMoleTunnel) return;
  state.explosionActive = true;
  state.explosionTimer = 65;
  state.rescuedCount = 0;

  if (typeof audio !== 'undefined') {
    if (audio.playExplosion) audio.playExplosion();
    if (audio.playLabAlarm) audio.playLabAlarm();
    if (audio.setMode) audio.setMode('fire');
  }
  if (typeof spawnVolumetricFire === 'function') {
    [[-38, -36], [-42, -40], [-37, -41]].forEach(([fx, fz]) => spawnVolumetricFire(fx, 0.16, fz, 1.22));
  }
  if (typeof buildCharMesh === 'function' && typeof victims !== 'undefined') {
    [[-43, -35], [-43, -41], [-36, -42]].forEach(([vx, vz], idx) => {
      const vm = buildCharMesh({ poloColor: idx === 2 ? '#1d3557' : '#d62828' });
      vm.root.position.set(vx, 0.16, vz);
      const tag = (typeof makeTag === 'function') ? makeTag(vm.root, idx === 2 ? 'Profe Atrapado' : `Alumno #${idx + 1}`, '🆘') : null;
      scene.add(vm.root);
      victims.push({ mesh: vm, tag, pos: new THREE.Vector3(vx, 0.16, vz), rescued: false, following: false });
    });
  }

  startCinematic('explosion', 6.8, '💥 ¡SABOTAJE EN EL LAB 102!', () => {
    const eh = document.getElementById('emergency-hud');
    if (eh) eh.classList.add('active');
    if (typeof updateHUD === 'function') updateHUD();
    liveComms.say('Andrés', '¡Rápido! Entra al Lab 102, presiona E junto a los 3 atrapados y sácalos hacia el Gran Domo.', CINE_PROFILES.andres, '#ff5400', 5.0);
    if (typeof showToast === 'function') showToast('🔥 ¡EMERGENCIA! Rescata a los 3 atrapados del Lab 102 (E) y llévalos al Gran Domo.', '#ff5400');
  }, 'ACTO II • EMERGENCIA EN VIVO');
}

function playIntroCinematic() {
  startCinematic('intro', 11.6, 'CBTIS 011: CAOS Y LEYENDAS', () => {
    if (typeof audio !== 'undefined' && audio.playSchoolBell) audio.playSchoolBell();
    liveComms.say('Andrés', '¡Qué onda! Abre tu Celular 011 (tecla L) para seguir los 5 Actos, historias opcionales y desenlaces.', CINE_PROFILES.andres, '#ffd166', 5.8);
    if (typeof showToast === 'function') showToast('⭐ Empieza con las 4 pistas: Andrés, Kike, Izak y Roque Enroque (Celular con L).', '#7b1e32');
  }, 'HERMOSILLO, SONORA • PRÓLOGO');
}

function playFerVictoryCinematic() {
  if (typeof audio !== 'undefined' && audio.playFerCry) audio.playFerCry();
  startCinematic('fer_victory', 7.2, '😭🔑 FER SE QUIEBRA — LLAVE RECUPERADA', () => {
    liveComms.say('Jesús', '¡Bien peleado banda! Siguen el Lab 102 y Talleres: Hulk Rudolf y Electro Mateo andan desatados.', getSquadProfile(0), '#70e000', 5.2);
    if (typeof showToast === 'function') showToast('☢️ ¡Acto II abierto! Ve al Lab 102 para rescatar a Rudolf.', '#55a630');
  }, 'ACTO I • COMPLETADO');
}

function playHulkAccidentCinematic(onAfter) {
  if (typeof audio !== 'undefined' && audio.setMode) audio.setMode('boss');
  startCinematic('hulk_accident', 8.6, '☢️ ACCIDENTE GAMMA: ¡HULK RUDOLF!', onAfter, 'ACTO II • LAB 102');
}

function playHulkPhase2Cinematic(onAfter) {
  startCinematic('hulk_phase2', 3.6, '💢 ¡HULK RUDOLF EN FURIA TOTAL!', onAfter, 'CAMBIO DE FASE • PELIGRO');
}

function playHulkCuredCinematic(onAfter) {
  if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
  startCinematic('hulk_cured', 6.4, '💚 ¡RUDOLF HA VUELTO A LA NORMALIDAD!', onAfter, 'ACTO II • LAB 102');
}

function playCarChaseIntroCinematic(onAfter) {
  if (typeof audio !== 'undefined' && audio.setMode) audio.setMode(audio.labels && audio.labels.chase ? 'chase' : 'alert');
  startCinematic('car_chase_intro', 7.4, '🚗 ¡FUGA POR ALFREDO EGUIARTE!', onAfter, 'ACTO IV • PERSECUCIÓN ARCADE');
}

function playCarChaseWinCinematic(onAfter) {
  if (typeof audio !== 'undefined') {
    if (audio.setMode) audio.setMode('victory');
    if (audio.playFanfare) audio.playFanfare();
  }
  startCinematic('car_chase_win', 6.0, '🏁 ¡PATRULLAS HUMILLADAS EN HERMOSILLO!', onAfter, 'ACTO IV • COMPLETADO');
}

function playAlonsoHeroCinematic(onAfter) {
  if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
  startCinematic('alonso_hero', 6.2, '💘⚡ ALONSO: MODO GALÁN GAMER', onAfter, 'TRAMA PERSONAL • ALONSO');
}

function playHellEnterCinematic(onAfter) {
  if (typeof audio !== 'undefined' && audio.playPortal) audio.playPortal();
  startCinematic('hell_enter', 7.0, '🔥 EL INFRAMUNDO DEL CBTIS 011', onAfter, 'ACTO IV • DIMENSIÓN VOLCÁNICA');
}

function playHellVictoryCinematic(onAfter) {
  if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
  startCinematic('hell_victory', 5.8, '👹🔥 ¡SEÑOR DEMONIO DERROTADO!', onAfter, 'ACTO IV • CONQUISTADO');
}

function playLeslyMomentCinematic(onAfter) {
  if (typeof onAfter === 'function') onAfter();
}

function playSansIntroCinematic(onAfter) {
  if (typeof audio !== 'undefined' && audio.setMode) audio.setMode(audio.labels && audio.labels.sans ? 'sans' : 'boss');
  startCinematic('sans_intro', 8.8, '💀 SALA DEL JUICIO: EL CALACA', onAfter, 'JEFE ESCONDIDO • MODO HARDCORE');
}

function playSansPhase2Cinematic(onAfter) {
  startCinematic('sans_phase2', 4.0, '💙💀 ¡AHORA SÍ VA EN SERIO!', onAfter, 'EL CALACA • ANILLO DE BLASTERS');
}

function playSansVictoryCinematic(onAfter) {
  if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
  startCinematic('sans_victory', 6.4, '💀🌮 ¡SOBREVIVISTE AL MAL RATO!', onAfter, 'JEFE ESCONDIDO SUPERADO');
}

function playPsychoAlonsoCinematic(onAfter) {
  if (typeof audio !== 'undefined' && audio.setMode) audio.setMode(audio.labels && audio.labels.psycho ? 'psycho' : 'boss');
  startCinematic('psycho_alonso', 8.4, '🧠💥 ALONSO PSICÓPATA (72H SIN DORMIR)', onAfter, 'ACTO V • SERVIDOR CORRUPTO');
}

function playPsychoPhase2Cinematic(onAfter) {
  startCinematic('psycho_phase2', 4.0, '💻💀 PANTALLAZO AZUL: OVERCLOCK', onAfter, 'ALONSO PSICÓPATA • BSOD');
}

function playPsychoVictoryCinematic(onAfter) {
  if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
  startCinematic('psycho_victory', 5.6, '😴🔌 ¡SISTEMA REINICIADO!', onAfter, 'ACTO V • SUPERADO');
}

function playCafeChaosCinematic(onAfter) {
  if (typeof audio !== 'undefined' && audio.setMode) audio.setMode('boss');
  startCinematic('cafe_chaos', 4.4, '☕🔥 ¡ALERTA DE CAFÉ CADUCADO!', onAfter, 'MISIÓN COOPERATIVA • CAFETERÍA');
}

// Disparadores de los 7 Finales Principales (+ soporte del Final 8 Lunar)
function triggerUfoEnding(peaceful) {
  _leaveAltDimensionsForCampusEvent();
  if (typeof setWeather === 'function') setWeather(2);
  if (typeof skyUniforms !== 'undefined' && skyUniforms.aurora) skyUniforms.aurora.value = 1.0;
  if (typeof ufoBoss !== 'undefined' && ufoBoss) {
    ufoBoss.visible = true;
    ufoBoss.position.set(2, 26, 14);
  }
  if (peaceful) {
    if (typeof ufoBeam !== 'undefined' && ufoBeam) ufoBeam.visible = true;
    if (typeof audio !== 'undefined') {
      if (audio.setMode) audio.setMode('victory');
      if (audio.playFanfare) audio.playFanfare();
    }
    startCinematic('ufo_peace', 9.2, '🛸 FINAL 1: AMIGOS DE LOS OVNIS', () => showEnding(1), 'FINAL 1 / 8 • PACÍFICO');
  } else {
    if (typeof ufoBeam !== 'undefined' && ufoBeam) ufoBeam.visible = false;
    if (typeof audio !== 'undefined' && audio.setMode) audio.setMode('ufo');
    state.ufoPhase = 1;
    state.ufoDronesSpawned = false;
    if (typeof ufoDrones !== 'undefined') {
      ufoDrones.forEach(d => { if (d && d.mesh) scene.remove(d.mesh); });
      ufoDrones = [];
    }
    if (typeof ufoShieldMesh !== 'undefined' && ufoShieldMesh) ufoShieldMesh.visible = false;
    const ovniHp = (window.bossHardcoreSys && window.bossHardcoreSys.HP) ? window.bossHardcoreSys.HP.ovni : 1250;

    startCinematic('ufo_war', 6.4, '👽 ¡GUERRA INTERGALÁCTICA EN EL 011!', () => {
      state.ufoActive = true;
      state.ufoHp = state.ufoMaxHp = ovniHp;
      if (typeof qte !== 'undefined') qte.cooldown = 2.4;
      document.body.classList.add('boss-ovni');
      const bh = document.getElementById('boss-hud');
      if (bh) bh.classList.add('active');
      const bt = document.getElementById('boss-title');
      if (bt) bt.textContent = `🛸 PLATILLO JEFE ALIENÍGENA (${ovniHp} HP • HARDCORE)`;
      if (window.UIController && typeof window.UIController.setBossMeta === 'function') {
        window.UIController.setBossMeta({ title: 'Platillo Jefe Alienígena', phase: '1/2', key: 'ovni', titan: false });
      }
      if (typeof updateBossBar === 'function') updateBossBar(state.ufoHp, state.ufoMaxHp);
      liveComms.say('Izak', '¡Usa Tab para drones, armas 3–5, Rayo X, Kameja (O), Genkidama (I) o Cíclope (H)!', CINE_PROFILES.izak, '#00f5ff', 5.5);
      if (typeof showToast === 'function') showToast('🔫 ¡BATALLA FINAL HARDCORE! Derriba drones al activarse el escudo.', '#4cc9f0');
    }, 'FINAL 2 / 8 • INVASIÓN ALIEN');
  }
}

function triggerArsonEnding() {
  if (!state.pyroKit) {
    if (typeof showToast === 'function') showToast('🧨 ¡Necesitas comprar Pirotecnia Clandestina ($300) en la Tienda (B)!', '#ef476f');
    return;
  }
  _leaveAltDimensionsForCampusEvent();
  if (typeof setWeather === 'function') setWeather(1);
  if (typeof audio !== 'undefined') {
    if (audio.playExplosion) audio.playExplosion();
    if (audio.setMode) audio.setMode('fire');
  }
  if (typeof spawnVolumetricFire === 'function') {
    [[-40, -22], [38, 34], [2, 14], [60, 6], [-22, 47], [22, -88]].forEach(([fx, fz]) => spawnVolumetricFire(fx, 2.5, fz, 3.8));
  }
  startCinematic('arson', 9.0, '🔥 FINAL 3: ¡SE QUEMA EL CBTIS 011!', () => showEnding(3), 'FINAL 3 / 8 • CAOS TOTAL');
}

function triggerCapoEnding() {
  if (state.capoShown) return;
  state.capoShown = true;
  if (typeof audio !== 'undefined') {
    if (audio.setMode) audio.setMode('victory');
    if (audio.playFanfare) audio.playFanfare();
  }
  startCinematic('capo', 7.4, '💵 FINAL 4: REYES DEL CONTRABANDO', () => showEnding(4), 'FINAL 4 / 8 • IMPERIO');
}

function triggerFestivalEnding() {
  _leaveAltDimensionsForCampusEvent();
  if (typeof setWeather === 'function') setWeather(2);
  if (typeof skyUniforms !== 'undefined' && skyUniforms.aurora) skyUniforms.aurora.value = 1.0;
  if (typeof audio !== 'undefined') {
    if (audio.setMode) audio.setMode('victory');
    if (audio.playFanfare) audio.playFanfare();
  }
  startCinematic('festival', 9.6, '🎉 FINAL 5: LEYENDAS ETERNAS DEL 011', () => showEnding(5), 'FINAL VERDADERO • 5 / 8');
}

function triggerJudgementEnding() {
  _leaveAltDimensionsForCampusEvent();
  if (typeof setWeather === 'function') setWeather(2);
  if (typeof skyUniforms !== 'undefined' && skyUniforms.aurora) skyUniforms.aurora.value = 0.72;
  if (typeof audio !== 'undefined') {
    if (audio.setMode) audio.setMode('victory');
    if (audio.playAchievement) audio.playAchievement();
  }
  startCinematic('judgement_ending', 9.0, '💀🧠 FINAL 6: SEÑORES DEL JUICIO Y DEL GLITCH', () => showEnding(6), 'FINAL SECRETO • 6 / 8');
}

function triggerPlatinumEnding() {
  _leaveAltDimensionsForCampusEvent();
  if (typeof setWeather === 'function') setWeather(2);
  if (typeof skyUniforms !== 'undefined' && skyUniforms.aurora) skyUniforms.aurora.value = 1.0;
  if (typeof audio !== 'undefined') {
    if (audio.setMode) audio.setMode('victory');
    if (audio.playAchievement) audio.playAchievement();
  }
  startCinematic('platinum_ending', 10.6, '👑 FINAL 7: LEYENDA PLATINO DE HERMOSILLO', () => showEnding(7), 'FINAL DEFINITIVO 100% • 7 / 8');
}

function getUnlockedEndings() {
  try {
    const raw = localStorage.getItem('cbtis011_endings_v8') ||
      localStorage.getItem('cbtis011_endings_v7') ||
      localStorage.getItem('cbtis011_endings_v3') ||
      localStorage.getItem('cbtis011_endings_v2');
    return raw ? JSON.parse(raw) : [];
  } catch (_) { return []; }
}

function saveUnlockedEnding(id) {
  try {
    const arr = getUnlockedEndings();
    if (!arr.includes(id)) {
      arr.push(id);
      localStorage.setItem('cbtis011_endings_v8', JSON.stringify(arr));
      localStorage.setItem('cbtis011_endings_v7', JSON.stringify(arr));
    }
    return arr;
  } catch (_) { return [id]; }
}

function showEnding(id) {
  const unlockedList = saveUnlockedEnding(id);
  const totalEndings = (window.U10 && window.U10.lunarEnding) ? 8 : 7;
  const data = {
    1: {
      badge: `FINAL 1 / ${totalEndings} — PACÍFICO (${unlockedList.length}/${totalEndings} DESBLOQUEADOS)`,
      title: '🛸 Amigos de los OVNIs',
      desc: 'Tras reunir el Expediente Guinda, vencer a Fer y absorber el Núcleo Cósmico, Jesús, Alonso, Frank y Rudolf hicieron alianza con la flota galáctica sobre el Gran Domo. Ahora viajan por el cosmos con burritos de machaca y dogos infinitos.'
    },
    2: {
      badge: `FINAL 2 / ${totalEndings} — GUERRA ALIEN (${unlockedList.length}/${totalEndings} DESBLOQUEADOS)`,
      title: '👽 Defensores de Hermosillo',
      desc: '¡Sobrevivieron a Hulk Rudolf y derribaron al Platillo Jefe Alienígena en dificultad hardcore! Desde Plaza Dila hasta el Billar El 011 los ovacionan.'
    },
    3: {
      badge: `FINAL 3 / ${totalEndings} — CAOS TOTAL (${unlockedList.length}/${totalEndings} DESBLOQUEADOS)`,
      title: '🔥 ¡Se Quemó la Escuela!',
      desc: 'Tras completar las 5 travesuras de Román, humillar a las patrullas de Moto Moto y detonar la pirotecnia clandestina, el CBTIS 011 arde en llamas épicas mientras la banda camina en cámara lenta hacia Alfredo Eguiarte.'
    },
    4: {
      badge: `FINAL 4 / ${totalEndings} — IMPERIO (${unlockedList.length}/${totalEndings} DESBLOQUEADOS)`,
      title: '💵 Reyes del Contrabando del 011',
      desc: 'Con más de $1,500 en la bolsa, 6 ventas clandestinas, Fer derrotado y victorias en el Billar El 011, controlan todo el comercio estudiantil sin que el Prefecto Moto Moto pueda tocarlos.'
    },
    5: {
      badge: `FINAL VERDADERO 5 / ${totalEndings} — SAGA COMPLETA (${unlockedList.length}/${totalEndings} DESBLOQUEADOS)`,
      title: '🎉 Leyendas Eternas del CBTIS 011',
      desc: 'Completaron los 5 Actos de la historia: las 4 pistas, Fer, el rescate del Lab 102, la curación de Hulk Rudolf, la fuga en auto y la conquista del Inframundo. Bajo la aurora boreal, toda la escuela celebra con fuegos artificiales.'
    },
    6: {
      badge: `FINAL SECRETO 6 / ${totalEndings} — RUTA DEL JUICIO (${unlockedList.length}/${totalEndings} DESBLOQUEADOS)`,
      title: '💀🧠 Señores del Juicio y del Glitch',
      desc: 'Superaron lo imposible: derrotaron a Alonso Psicópata en pleno Pantallazo Azul y sobrevivieron al Mal Rato de El Calaca esquivando sus Gaster Blasters y huesos azules.'
    },
    7: {
      badge: `FINAL DEFINITIVO 7 / ${totalEndings} — PLATINO 100% (${unlockedList.length}/${totalEndings} DESBLOQUEADOS)`,
      title: '👑 Leyenda Platino del CBTIS 011',
      desc: '¡Dominio completo! Campaña, Fer, Hulk, Electro Mateo, Fuga Arcade, Inframundo, El Calaca, Alonso Psicópata, Skate y Cafetería. El CBTIS 011 te levanta una estatua dorada bajo el Gran Domo.'
    }
  }[id] || {
    badge: `FINAL ${id}`, title: '🏆 Final Desbloqueado', desc: '¡Completaste una ruta épica del CBTIS 011!'
  };

  const badgeEl = document.getElementById('end-badge');
  const titleEl = document.getElementById('end-title');
  const descEl = document.getElementById('end-desc');
  const statsEl = document.getElementById('end-stats');
  if (badgeEl) badgeEl.textContent = data.badge;
  if (titleEl) titleEl.textContent = data.title;
  if (descEl) descEl.textContent = data.desc;

  const missingHints = [];
  if (!unlockedList.includes(1)) missingHints.push('<b>F1 OVNI Paz:</b> 4 Pistas + Fer + Núcleo Cósmico + 90 Rep + Lealtad ≥ 60');
  if (!unlockedList.includes(2)) missingHints.push('<b>F2 Guerra OVNI:</b> Curar a Hulk + 3 Armas');
  if (!unlockedList.includes(3)) missingHints.push('<b>F3 Incendio:</b> Pirotecnia ($300) + 5 Travesuras + Fuga Auto + Lealtad ≤ 40');
  if (!unlockedList.includes(4)) missingHints.push('<b>F4 Contrabando:</b> $1,500 + 6 Ventas + Fer + 1 Billar + Lealtad ≤ 55');
  if (!unlockedList.includes(5)) missingHints.push('<b>F5 Festival:</b> Actos I–IV completos + Lealtad ≥ 65');
  if (!unlockedList.includes(6)) missingHints.push('<b>F6 Secreto Juicio:</b> Vencer a El Calaca + Alonso Psicópata');
  if (!unlockedList.includes(7)) missingHints.push('<b>F7 Platino:</b> Actos I–IV + Electro + Ocultos + Skate + Cafetería');
  if (totalEndings === 8 && !unlockedList.includes(8)) missingHints.push('<b>F8 Lunar:</b> Cohete de Cuvontes + Emperador OVNI Lunar');

  if (statsEl) {
    statsEl.innerHTML = `
      💵 Dinero: <b>$${state.money}</b> • Nivel: <b>Nv.${state.level}</b> • Rep: <b>${state.rep}</b> • Secretos: <b>${state.eggs ? state.eggs.size : 0}/28</b><br>
      📖 Saga: Pistas <b>${state.storyClues ? state.storyClues.size : 0}/4</b> • Fer: <b>${state.bullyDefeated ? '✅' : '❌'}</b> • Hulk: <b>${state.hulkDefeated ? '✅' : '❌'}</b> • Electro: <b>${state.electroDefeated ? '✅' : '❌'}</b> • Auto: <b>${state.carChaseDone ? '✅' : '❌'}</b> • Infierno: <b>${state.hellQuestDone ? '✅' : '❌'}</b><br>
      💀 Ocultos: El Calaca: <b>${state.sansDefeated ? '✅' : '❌'}</b> • Alonso Psicópata: <b>${state.psychoAlonsoDefeated ? '✅' : '❌'}</b> • Finales: <b>${unlockedList.sort((a, b) => a - b).join(', ')}</b><br>
      <div style="margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.16);font-size:0.72rem;text-align:left;color:#cbd5e1;">
        ${missingHints.length ? '<b>🔓 Finales pendientes (lanzables desde Celular tecla L):</b><br>' + missingHints.join('<br>') : '👑 <b>¡Desbloqueaste todos los finales disponibles del CBTIS 011!</b>'}
      </div>
    `;
  }
  const modal = document.getElementById('ending-modal');
  if (modal) {
    if (window.UIController && typeof window.UIController.openModal === 'function') window.UIController.openModal('ending-modal');
    else modal.classList.add('open');
  }
}

// ==================== 10. DIRECTOR CINEMATOGRÁFICO v8 (BLOQUE 1) ====================
function updateCinematic(dt) {
  if (!cine.active) return;
  cine.t += dt;
  const u = Math.min(1, cine.t / Math.max(0.1, cine.dur));
  tickCineTempObjects(dt);

  const heroProf = getSquadProfile(state.charId || 0);
  const heroName = (typeof SQUAD !== 'undefined' && SQUAD[state.charId]) ? SQUAD[state.charId].name : 'Héroe';

  // ---------- 0. VISIÓN ÓPTICA DE CÍCLOPE (X-MEN — 4 ACTOS • 7.8s • RAYO DE 95M) ----------
  if (cine.type === 'v8_cyclops_blast') {
    const so = window.cyclopsSys ? window.cyclopsSys.stateObj : null;
    if (!so) { endCinematic(); return; }

    const px = player.pos.x, py = player.pos.y, pz = player.pos.z;
    const fwd = so.dir;
    const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
    so.auraG.position.set(px, py, pz);
    so.auraG.rotation.y += dt * 5.5;

    // ACTO 1 (0.0s – 1.85s): Tensión, carga del visor de cuarzo rubí y mano al dial lateral
    if (cine.t < 1.85) {
      const k = cineEase(cine.t / 1.85);
      cineCue('cyc_charge', 0.06, () => {
        if (typeof audio !== 'undefined' && audio.playCyclopsCharge) audio.playCyclopsCharge();
        if (typeof audio !== 'undefined' && audio.playHeartbeat) audio.playHeartbeat();
      });
      cineCue('cyc_ring1', 0.95, () => {
        shakeTimer = 0.25;
        spawnCineRing(px, py + 0.35, pz, 0xff0033, 14, 18);
      });

      if (player.mesh) {
        player.mesh.root.rotation.y = player.rotY;
        player.mesh.upper.rotation.set(0.08, -0.18 * k, 0);
        if (player.mesh.headG) player.mesh.headG.rotation.set(-0.04, 0.14 * k, 0);
        // Mano derecha sube al costado del visor rubí
        player.mesh.rightArm.rotation.set(-1.95 * k, 0.2 * k, -0.22 * k);
        player.mesh.leftArm.rotation.set(-0.35 * k, 0, -0.25 * k);
      }

      so.auraG.scale.setScalar(0.85 + k * 0.65 + Math.sin(cine.t * 28) * 0.09);
      if (typeof spawnParticles === 'function' && Math.random() < 0.72) {
        spawnParticles(player.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3.8, 0.5, (Math.random() - 0.5) * 3.8)), 3, 0xff0033, 4.2, 7.5, 0.45, 0.17);
      }

      // Acercamiento frontal al visor rubí
      const camPos = player.pos.clone()
        .addScaledVector(fwd, cineLerp(6.2, 2.9, k))
        .addScaledVector(right, cineLerp(3.2, 1.3, k))
        .add(new THREE.Vector3(0, cineLerp(2.4, 1.95, k), 0));
      cineSetCam(camPos.x, camPos.y, camPos.z, px, py + 1.85, pz, cineLerp(54, 34, k), -0.04, 0.02);
      setCineSubtitle('"' + heroName + ' ajusta el visor de cuarzo rubí... la presión óptica está al límite."', `${heroName} • Visor Rubí`, CINE_PROFILES.cyclops);
    }
    // ACTO 2 (1.85s – 3.15s): ¡SE QUITA Y LANZA LOS LENTES GIRANDO AL AIRE! + OJOS CARMESÍ
    else if (cine.t < 3.15) {
      const k = cineEase((cine.t - 1.85) / 1.3);
      cineCut('cyc_visor', 1.86, '#ff0033', 0.42);
      cineCue('cyc_visor_off', 1.92, () => {
        if (typeof audio !== 'undefined' && audio.playCyclopsVisorOff) audio.playCyclopsVisorOff();
        window.cyclopsSys.detachVisorIntoAir(right);
        so.eyesG.visible = true;
        shakeTimer = 0.45;
        spawnCineRing(px, py + 1.9, pz, 0xff4d6d, 10, 16);
      });

      if (player.mesh) {
        player.mesh.upper.rotation.set(-0.08 * k, 0, 0);
        if (player.mesh.headG) player.mesh.headG.rotation.set(-0.08, 0, 0);
        // Mano derecha barre hacia afuera tras arrojar el visor
        player.mesh.rightArm.rotation.set(-1.35 + k * 0.9, -0.5 * k, 0.85 * k);
        player.mesh.leftArm.rotation.set(-0.6, 0, -0.45);
      }

      // Física cámara lenta del visor girando por el aire
      if (so.visorDetached && so.visorG) {
        const sDt = dt * 0.45;
        so.visorVel.y -= 7.2 * sDt;
        so.visorG.position.addScaledVector(so.visorVel, sDt);
        so.visorG.rotation.x += dt * 7.5;
        so.visorG.rotation.y += dt * 9.8;
        so.visorG.rotation.z += dt * 5.2;
      }

      if (so.eyeLight) so.eyeLight.intensity = 2.5 + k * 6.0;
      if (typeof spawnParticles === 'function') {
        spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.95, 0)).addScaledVector(fwd, 0.35), 4, 0xff0033, 5, 4, 0.38, 0.14);
      }

      // Primerísimo plano dramático a los ojos carmesí antes de desatar el rayo
      const eyeCam = player.pos.clone()
        .addScaledVector(fwd, cineLerp(2.8, 2.05, k))
        .addScaledVector(right, cineLerp(1.1, -0.55, k))
        .add(new THREE.Vector3(0, 1.92, 0));
      cineSetCam(eyeCam.x, eyeCam.y, eyeCam.z, px, py + 1.92, pz, cineLerp(34, 27, k), 0.05, 0.03);
      setCineSubtitle(`🔴 "${heroName} se quita los lentes... ¡APÁRTENSE DE LA LÍNEA DE TIRO!"`, `${heroName} • ¡Sin Lentes!`, CINE_PROFILES.cyclops);
    }
    // ACTO 3 (3.15s – 6.65s): ¡RAYO ÓPTICO ROJO GIGANTESCO DE 95M!
    else if (cine.t < 6.65) {
      const k = cineEase((cine.t - 3.15) / 3.5);
      cineCue('cyc_fire', 3.18, () => {
        cineFlash('#ff2a55', 1.0);
        shakeTimer = 3.2;
        if (typeof audio !== 'undefined' && audio.playCyclopsBlast) audio.playCyclopsBlast();
        spawnCineRing(px, py + 1.85, pz, 0xffffff, 34, 38);
        spawnCineRing(px, py + 1.85, pz, 0xff0033, 42, 34);
        window.cyclopsSys.applyDamage();
      });

      if (player.mesh) {
        // Postura de retroceso masivo con brazos abiertos absorbiendo la fuerza óptica
        player.mesh.upper.rotation.set(-0.22, 0, 0);
        if (player.mesh.headG) player.mesh.headG.rotation.set(0.06, 0, 0);
        player.mesh.leftArm.rotation.set(-0.45, 0, -0.92);
        player.mesh.rightArm.rotation.set(-0.45, 0, 0.92);
      }

      if (so.visorDetached && so.visorG) {
        so.visorVel.y -= 9.5 * dt;
        so.visorG.position.addScaledVector(so.visorVel, dt * 0.5);
        so.visorG.rotation.x += dt * 6;
        so.visorG.rotation.y += dt * 8;
        if (so.visorG.position.y < py + 0.15) so.visorG.visible = false;
      }

      so.beamG.visible = true;
      so.beamG.position.set(px, py + 1.92, pz);
      so.beamG.rotation.y = player.rotY;
      const pulse = 1.0 + Math.sin(cine.t * 58) * 0.15;
      so.beamG.scale.set(pulse, pulse, 1.0);
      so.helixG.rotation.z += dt * 16;
      so.shockRings.forEach((sr, idx) => {
        sr.rotation.z += dt * (10 + idx);
        sr.position.z += dt * 48;
        if (sr.position.z > 90) sr.position.z = 2.5;
      });
      if (so.beamLight) so.beamLight.intensity = 7.5 + Math.sin(cine.t * 40) * 1.8;

      if (typeof spawnParticles === 'function') {
        spawnParticles(
          player.pos.clone().addScaledVector(fwd, 10 + Math.random() * 58).add(new THREE.Vector3(0, 1.8, 0)),
          7, Math.random() < 0.35 ? 0xffffff : 0xff0033, 16, 11, 0.65, 0.42
        );
      }

      // 3 planos dentro del disparo para máximo impacto visual
      if (k < 0.32) {
        const uk = k / 0.32;
        const cp = player.pos.clone().addScaledVector(fwd, -4.6).addScaledVector(right, 3.2).add(new THREE.Vector3(0, 3.6 + uk * 1.2, 0));
        const lp = player.pos.clone().addScaledVector(fwd, 32).add(new THREE.Vector3(0, 1.9, 0));
        cineSetCam(cp.x, cp.y, cp.z, lp.x, lp.y, lp.z, 72, -0.05, 0.16);
      } else if (k < 0.72) {
        const uk = (k - 0.32) / 0.40;
        const cp = player.pos.clone().addScaledVector(fwd, cineLerp(10, 44, uk)).addScaledVector(right, cineLerp(15, 22, uk)).add(new THREE.Vector3(0, cineLerp(5.5, 9.5, uk), 0));
        const lp = player.pos.clone().addScaledVector(fwd, cineLerp(22, 56, uk)).add(new THREE.Vector3(0, 2.0, 0));
        cineSetCam(cp.x, cp.y, cp.z, lp.x, lp.y, lp.z, 68, 0.05, 0.14);
      } else {
        const uk = (k - 0.72) / 0.28;
        const cp = player.pos.clone().addScaledVector(fwd, 14).addScaledVector(right, -9.5).add(new THREE.Vector3(0, cineLerp(1.8, 3.4, uk), 0));
        const lp = player.pos.clone().addScaledVector(fwd, 2).add(new THREE.Vector3(0, 1.9, 0));
        cineSetCam(cp.x, cp.y, cp.z, lp.x, lp.y, lp.z, 60, -0.04, 0.12);
      }

      setCineSubtitle('🔴💥 ¡¡¡VISIÓN ÓPTICA MÁXIMA — FUERA DE MI CAMINO!!! (95 m de energía concusiva carmesí)', `${heroName} • CÍCLOPE`, CINE_PROFILES.cyclops);
    }
    // ACTO 4 (6.65s – 7.80s): Apagado suave y regreso al juego
    else {
      const k = cineEase((cine.t - 6.65) / Math.max(0.1, cine.dur - 6.65));
      cineCue('cyc_end_sfx', 6.68, () => {
        if (typeof audio !== 'undefined' && audio.playCyclopsShutoff) audio.playCyclopsShutoff();
      });
      const shrink = Math.max(0.02, 1 - k * 1.15);
      so.beamG.scale.set(shrink, shrink, 1.0);
      if (so.eyeLight) so.eyeLight.intensity = 6 * (1 - k);
      if (so.beamLight) so.beamLight.intensity = 6 * (1 - k);
      if (player.mesh) {
        player.mesh.upper.rotation.set(-0.22 * (1 - k), 0, 0);
        player.mesh.leftArm.rotation.set(-0.45 * (1 - k), 0, -0.92 * (1 - k));
        player.mesh.rightArm.rotation.set(-0.45 * (1 - k), 0, 0.92 * (1 - k));
      }
      if (typeof spawnParticles === 'function' && Math.random() < 0.55) {
        spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.95, 0)).addScaledVector(fwd, 0.8), 2, 0xff4d6d, 3, 5, 0.55, 0.16);
      }
      const cp = player.pos.clone().addScaledVector(fwd, -cineLerp(5.5, 8.2, k)).addScaledVector(right, cineLerp(2.4, 0, k)).add(new THREE.Vector3(0, cineLerp(3.2, 4.2, k), 0));
      cineSetCam(cp.x, cp.y, cp.z, px, py + 1.5, pz, cineLerp(54, 60, k), 0);
      setCineSubtitle('Un silencio abrasador queda sobre Hermosillo... el suelo aún humea al rojo vivo.', `${heroName} • Enfriamiento`, heroProf);
    }

    if (cine.t >= cine.dur) endCinematic();
    return;
  }

  // ---------- 1. INTRO MULTICÁMARA (5 PLANOS DE HERMOSILLO Y EL CBTIS 011) ----------
  if (cine.type === 'intro') {
    if (cine.t < 2.4) {
      const k = cineEase(cine.t / 2.4);
      cineCue('intro_braam', 0.15, () => { if (audio.playCineBraam) audio.playCineBraam(); });
      cineSetCam(cineLerp(-38, 28, k), cineLerp(13.5, 6.6, k), cineLerp(144, 112, k), 2, 3.0, 102, cineLerp(64, 52, k), 0.02);
      setCineSubtitle('Hermosillo, Sonora... 42 grados a la sombra. Plaza Dila, el Billar El 011 y Calle Alfredo Eguiarte despiertan frente a nuestra prepa.', 'Prólogo • Hermosillo', CINE_PROFILES.narrador);
    } else if (cine.t < 4.5) {
      cineCut('intro_1', 2.4, '#000000', 0.25);
      const k = cineEase((cine.t - 2.4) / 2.1);
      cineSetCam(cineLerp(18, -15, k), cineLerp(4.2, 5.2, k), cineLerp(97, 86, k), -5, 1.5, 93, 48, -0.02, 0.02);
      setCineSubtitle('Don Chema y sus 4 perritos custodian la puerta bien chill... pero hoy el Prefecto Moto Moto viene más estricto que nunca.', 'Guardia Don Chema', CINE_PROFILES.donchema);
    } else if (cine.t < 6.7) {
      cineCut('intro_2', 4.5, '#e63946', 0.22);
      const k = cineEase((cine.t - 4.5) / 2.2);
      cineCue('intro_fer', 4.7, () => { spawnCineRing(-42, 0.3, 24, 0xe63946, 12, 14); });
      cineSetCam(cineLerp(-22, -48, k), cineLerp(7.5, 3.8, k), cineLerp(42, 31, k), -42, 2.0, 24, 48, -0.04, 0.03);
      setCineSubtitle('Alguien robó el Expediente Guinda de Dirección y Fer tomó las canchas con la Llave Maestra... ¡nadie pasa sin pelear!', 'Fer (El Bully)', CINE_PROFILES.fer);
    } else if (cine.t < 9.2) {
      cineCut('intro_3', 6.7, '#38b000', 0.32);
      const k = cineEase((cine.t - 6.7) / 2.5);
      cineCue('intro_gamma', 7.0, () => {
        shakeTimer = 0.45; cineFlash('#38b000', 0.45);
        spawnCineRing(-56, 0.4, -42, 0x38b000, 14, 15);
        if (audio.playGammaRoar) audio.playGammaRoar();
      });
      cineSetCam(cineLerp(-26, -46, k), cineLerp(9.5, 5.2, k), cineLerp(-14, -35, k), -54, 2.5, -42, 54, 0.05, 0.03);
      if (typeof spawnParticles === 'function') spawnParticles(new THREE.Vector3(-56, 2.2, -42), 3, 0x70e000, 5, 6, 0.7, 0.24);
      setCineSubtitle('Rudolf mezcló químicos prohibidos en el Lab 102... ¡y en Talleres Mateo acaba de absorber 100,000 voltios!', 'Alerta Total 011', CINE_PROFILES.hulk);
    } else {
      cineCut('intro_4', 9.2, '#ffd166', 0.20);
      const k = cineEase((cine.t - 9.2) / Math.max(0.1, cine.dur - 9.2));
      cineSetCam(cineLerp(24, 2, k), cineLerp(15, 4.8, k), cineLerp(46, 33, k), 2, 2.2, 18, cineLerp(62, 50, k));
      setCineSubtitle('Jesús, Alonso, Frank y toda la banda del CBTIS 011: hoy nadie pelea solo. ¡A salvar la escuela y descubrir sus secretos!', 'Jesús • El Papi God', getSquadProfile(0));
    }
  }

  // ---------- 2. JEFE FER (EL BULLY DE 6TO) ----------
  else if (cine.type === 'boss') {
    if (cine.t < 2.0) {
      cineOrbitCam(-42, 0, 20, 10.5, 0.2, 1.9, 6.2, 2.6, cine.t / 2.0, 52, 0.04, 0.02);
      setCineSubtitle('Fer bloquea las canchas de básquetbol haciendo girar la Llave Maestra del Expediente Guinda...', 'Canchas CBTIS 011', CINE_PROFILES.fer);
    } else if (cine.t < 4.0) {
      cineCut('fer_c1', 2.0, '#e63946', 0.30);
      const k = cineEase((cine.t - 2.0) / 2.0);
      cineCue('fer_roar', 2.15, () => {
        shakeTimer = 0.55; cineFlash('#e63946', 0.55); audio.playShockwave();
        if (audio.playCineBraam) audio.playCineBraam();
        spawnCineRing(-42, 0.3, 20, 0xe63946, 14, 16);
        if (typeof spawnParticles === 'function') spawnParticles(new THREE.Vector3(-42, 1.5, 20), 26, 0xff5400, 8, 5, 0.85, 0.24);
      });
      cineSetCam(-42 + Math.sin(cine.t * 3) * 3.6, 1.9, 20 + 6.4 - k * 2.0, -42, 2.0, 20, 38, -0.05, 0.07);
      setCineSubtitle("'¡Aquí mando yo en 6to! Si quieren la llave van a correr por toda la escuela antes de tumbarme.'", 'Fer (El Bully)', CINE_PROFILES.fer);
    } else {
      const k = cineEase((cine.t - 4.0) / Math.max(0.1, cine.dur - 4.0));
      cineSetCam(cineLerp(-42, -36, k), cineLerp(2.4, 4.2, k), cineLerp(38, 34, k), -42, 1.8, 26, 52);
      setCineSubtitle('TIP HARDCORE: Fer te persigue sin límites. Fija objetivo con Tab, usa Esquive Perfecto (Shift) y Círculo Crítico (Q).', 'Jesús • Combate', getSquadProfile(0));
    }
  }

  // ---------- 3. VICTORIA CONTRA FER ----------
  else if (cine.type === 'fer_victory') {
    const fx = (typeof bully !== 'undefined' && bully) ? bully.pos.x : -42;
    const fz = (typeof bully !== 'undefined' && bully) ? bully.pos.z : 20;
    if (cine.t < 3.6) {
      cineCue('fer_key_flash', 0.25, () => { cineFlash('#ffd166', 0.55); audio.playFanfare(); });
      if (typeof bully !== 'undefined' && bully && bully.mesh) {
        bully.mesh.upper.rotation.x = 0.55;
        bully.mesh.leftArm.rotation.x = -1.6;
        bully.mesh.rightArm.rotation.x = -1.6;
      }
      if (Math.random() < 0.42 && typeof spawnParticles === 'function') {
        spawnParticles(new THREE.Vector3(fx, 1.9, fz), 1, 0x4cc9f0, 2.5, 1.5, 0.5, 0.11);
      }
      cineOrbitCam(fx, 0, fz, 6.8, 0, 2.6, 2.8, 1.9, cine.t / 3.6, 42, -0.02);
      setCineSubtitle("'¡Buááá ya párale! *se sienta a llorar en la cancha*... tomen la Llave Maestra... ¡pero corran al Lab 102!'", 'Fer (Llorando)', CINE_PROFILES.fer);
    } else {
      cineCut('ferv_cut', 3.6, '#70e000', 0.30);
      const k = cineEase((cine.t - 3.6) / Math.max(0.1, cine.dur - 3.6));
      cineCue('fer_v_roar', 3.8, () => {
        if (audio.playGammaRoar) audio.playGammaRoar();
        spawnCineRing(-56, 0.5, -42, 0x70e000, 16, 15);
      });
      cineSetCam(cineLerp(-42, -38, k), cineLerp(5.5, 12.5, k), cineLerp(10, -24, k), -56, 3.2, -42, 54, 0.04);
      if (typeof spawnParticles === 'function') spawnParticles(new THREE.Vector3(-56, 2.8, -42), 4, 0x38b000, 6, 8, 0.85, 0.30);
      setCineSubtitle('Una columna de energía gamma sacude todo el sector oeste... ¡Hulk Rudolf está rompiendo el Lab 102!', 'Alerta Lab 102', CINE_PROFILES.hulk);
    }
  }

  // ---------- 4. SABOTAJE Y EXPLOSIÓN LAB 102 ----------
  else if (cine.type === 'explosion') {
    cineCue('exp_boom1', 0.2, () => {
      shakeTimer = 0.78; cineFlash('#ff9f1c', 0.88); audio.playExplosion();
      spawnCineRing(-40, 0.6, -38, 0xff5400, 18, 19);
    });
    cineCue('exp_boom2', 2.6, () => {
      shakeTimer = 0.55; cineFlash('#ff5400', 0.58); audio.playExplosion();
      if (audio.playLabAlarm) audio.playLabAlarm();
      spawnCineRing(-40, 1.4, -38, 0xffd166, 16, 16);
    });
    if (cine.t < 3.2) {
      cineOrbitCam(-40, 0, -38, 15, 0.4, 2.2, 9.5, 6.2, cine.t / 3.2, 58, 0.07, 0.04);
      setCineSubtitle('¡BOOOOM! ¡Las calderas y matraces del Laboratorio 102 acaban de detonar por el sabotaje al plantel!', 'Emergencia CBTIS 011', CINE_PROFILES.narrador);
    } else {
      cineCut('exp_cut', 3.2, '#ff5400', 0.25);
      const k = cineEase((cine.t - 3.2) / Math.max(0.1, cine.dur - 3.2));
      cineSetCam(cineLerp(-30, -34, k), cineLerp(4.4, 2.6, k), cineLerp(-38, -35, k), -41, 1.5, -39, 44, -0.04, 0.08);
      setCineSubtitle('¡Hay 3 personas atrapadas entre las llamas! Acércate con E para sacarlas y llévalas bajo el Gran Domo.', 'Andrés • Resistencia', CINE_PROFILES.andres);
    }
    if (typeof spawnParticles === 'function') {
      spawnParticles(new THREE.Vector3(-40 + (Math.random() - 0.5) * 7, 2.8, -38 + (Math.random() - 0.5) * 6), 5, 0xff5400, 7.5, 8.5, 0.9, 0.34);
    }
  }

  // ---------- 5. HULK RUDOLF (ACCIDENTE, FASE 2 Y CURACIÓN) ----------
  else if (cine.type === 'hulk_accident') {
    const bx = -56, bz = -42;
    if (cine.t < 2.2) {
      const k = cineEase(cine.t / 2.2);
      cineCue('hulk_hb', 0.3, () => { if (audio.playHeartbeat) audio.playHeartbeat(); });
      cineCue('hulk_hb2', 1.25, () => { if (audio.playHeartbeat) audio.playHeartbeat(); });
      cineSetCam(cineLerp(-42, -46, k), cineLerp(3.2, 1.9, k), cineLerp(-36, -39, k), -48, 1.1, -40, cineLerp(56, 36, k));
      if (typeof spawnParticles === 'function') spawnParticles(new THREE.Vector3(-48, 1.2, -40), 4, 0x38b000, 3, 5, 0.65, 0.18);
      setCineSubtitle("'Nomás le echo un chorrito de este líquido verde brillante a mi soda... ¿qué podría salir mal?'", 'Rudolf', getSquadProfile(3));
    } else if (cine.t < 5.0) {
      cineCut('hulk_cut1', 2.2, '#38b000', 0.45);
      const k = cineEase((cine.t - 2.2) / 2.8);
      cineCue('hulk_burst', 2.25, () => {
        shakeTimer = 0.95; cineFlash('#38b000', 0.92);
        if (audio.playGammaRoar) audio.playGammaRoar();
        spawnCineRing(bx, 0.5, bz, 0x38b000, 20, 18);
        spawnCineRing(bx, 2.2, bz, 0xd9ed92, 16, 15);
        spawnCineLightningBolt(bx, 22, bz, bx, 1.5, bz, 0x70e000);
      });
      if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.mesh) {
        hulkBoss.mesh.bodyWrap.scale.setScalar(cineLerp(1.0, 1.82, k));
        hulkBoss.mesh.leftArm.rotation.x = -2.6 * Math.sin(k * Math.PI);
        hulkBoss.mesh.rightArm.rotation.x = -2.6 * Math.sin(k * Math.PI);
        hulkBoss.mesh.leftArm.rotation.z = 0.65 * Math.sin(k * Math.PI);
        hulkBoss.mesh.rightArm.rotation.z = -0.65 * Math.sin(k * Math.PI);
      }
      cineOrbitCam(bx, 0, bz, 9.5, 0.2, 3.4, 2.2, 5.4, k, cineLerp(42, 62, k), -0.07, 0.04);
      if (typeof spawnParticles === 'function') spawnParticles(new THREE.Vector3(bx, 2.4, bz), 6, 0x70e000, 9, 8, 0.9, 0.30);
      setCineSubtitle('¡SOBRECARGA GAMMA! Los músculos de Rudolf destrozan su sudadera... ¡NACE EL COLOSAL HULK RUDOLF!', 'Mutación en Curso', CINE_PROFILES.hulk);
    } else if (cine.t < 6.8) {
      cineCut('hulk_cut2', 5.0, '#d9ed92', 0.30);
      const k = cineEase((cine.t - 5.0) / 1.8);
      cineCue('hulk_smash_ground', 5.15, () => {
        shakeTimer = 0.85; cineFlash('#d9ed92', 0.65);
        if (audio.playRockSmash) audio.playRockSmash();
        audio.playShockwave();
        spawnCineRing(bx, 0.35, bz, 0x70e000, 24, 24);
        if (typeof spawnPhysicalDebris === 'function') spawnPhysicalDebris(new THREE.Vector3(bx, 1.2, bz), 18, 0x5c677d, 12, 10, 0.38, 1.8);
        if (typeof spawnHulkCrater === 'function') spawnHulkCrater(bx, bz, 5.5);
      });
      cineSetCam(bx + 7.2 - k * 2.2, 1.7 + k * 1.4, bz + 8.8, bx, 3.2, bz, 42, 0.04, 0.10);
      setCineSubtitle("'¡HULK RUDOLF APLASTAR TODO EL PLANTEL... Y DAR ABRAZO RADIOACTIVO!'", 'Hulk Rudolf', CINE_PROFILES.hulk);
    } else {
      const k = cineEase((cine.t - 6.8) / Math.max(0.1, cine.dur - 6.8));
      cineSetCam(cineLerp(bx + 6, bx, k), cineLerp(5.0, 4.2, k), cineLerp(bz + 12, bz + 19, k), bx, 2.6, bz, 56);
      setCineSubtitle('TÁCTICA: Cuando embista, haz que choque contra pilares o barriles gamma para aturdirlo (x1.65 daño).', 'Izak • Táctica', CINE_PROFILES.izak);
    }
  } else if (cine.type === 'hulk_phase2') {
    const bx = (typeof hulkBoss !== 'undefined' && hulkBoss) ? hulkBoss.pos.x : -56;
    const bz = (typeof hulkBoss !== 'undefined' && hulkBoss) ? hulkBoss.pos.z : -42;
    cineCue('hp2_roar', 0.25, () => {
      shakeTimer = 0.7; cineFlash('#70e000', 0.65);
      if (audio.playPhaseShift) audio.playPhaseShift();
      if (audio.playGammaRoar) audio.playGammaRoar();
      spawnCineRing(bx, 0.5, bz, 0xd9ed92, 20, 22);
    });
    cineOrbitCam(bx, 0, bz, 8.5, 0.4, 2.4, 2.2, 4.4, u, 46, -0.06, 0.05);
    if (typeof spawnParticles === 'function') spawnParticles(new THREE.Vector3(bx, 2.5, bz), 6, 0x70e000, 9, 7, 0.75, 0.26);
    setCineSubtitle('¡HULK RUDOLF ROMPE EL SUELO! Prepárate para rocas gigantes, saltos meteoro y aplausos sónicos dobles.', 'Hulk Rudolf • Furia', CINE_PROFILES.hulk);
  } else if (cine.type === 'hulk_cured') {
    const bx = (typeof hulkBoss !== 'undefined' && hulkBoss) ? hulkBoss.pos.x : -56;
    const bz = (typeof hulkBoss !== 'undefined' && hulkBoss) ? hulkBoss.pos.z : -42;
    cineCue('hulk_cure_flash', 0.3, () => {
      cineFlash('#06d6a0', 0.88); audio.playPortal();
      spawnCineRing(bx, 1.0, bz, 0x4cc9f0, 17, 14);
    });
    const k = cineEase(u);
    if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.mesh && k < 0.6) {
      hulkBoss.mesh.bodyWrap.scale.setScalar(cineLerp(1.82, 0.98, k / 0.6));
    }
    cineOrbitCam(bx, 0, bz, 9.2, 0, 3.2, 3.8, 2.4, k, 48);
    if (typeof spawnParticles === 'function') spawnParticles(new THREE.Vector3(bx, 1.8, bz), 5, k < 0.5 ? 0x38b000 : 0x4cc9f0, 6, 6, 0.8, 0.2);
    if (u < 0.52) setCineSubtitle('La radiación gamma se evapora en un remolino esmeralda... ¡Rudolf recupera su tamaño normal!', 'Curación Exitosa', CINE_PROFILES.narrador);
    else setCineSubtitle("'¡Ufff gracias compas! Ya vuelvo a la banda (F4) y les paso mi Salto Sísmico Gamma (Tecla Y).'", 'Rudolf', getSquadProfile(3));
  }

  // Delegar el resto de secuencias cinematográficas al Bloque 2 (Parte 4 de 5)
  else if (typeof window._updateCinematicV8Part2 === 'function') {
    window._updateCinematicV8Part2(dt, u);
  }

  if (cine.t >= cine.dur) endCinematic();
}

window.updateCinematicV3 = updateCinematic;
// ==================== FIN PARTE 3 DE 5 DE JS/CINEMATICAS.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/CINEMATICAS.JS (EDICIÓN UNIFICADA v8) — PARTE 4 DE 5
// =================================================================================================
// Incluye:
// [11] Director Cinematográfico v8 — Bloque 2 (window._updateCinematicV8Part2):
//      - Electro Mateo (intro + fases 2, 3 y 4) y Kameja (compatibilidad V7.kameja + kamejaSys)
//      - Fuga V8 (intro + victoria), Alonso Hero, Inframundo (entrada + victoria)
//      - El Calaca (intro hardcore + fase 2 + victoria) y Alonso Psicópata (intro + BSOD + victoria)
//      - Cafetería, Travesuras y los 7 Finales con dirección multicámara y nulabilidad segura
// =================================================================================================

window._updateCinematicV8Part2 = function (dt, u) {
  if (typeof cine === 'undefined' || !cine || !cine.active) return;

  const sansA = (typeof ARENA_COORDS !== 'undefined' && ARENA_COORDS.sans)
    ? ARENA_COORDS.sans
    : new THREE.Vector3(0, 0, -56);
  const psyA = (typeof ARENA_COORDS !== 'undefined' && ARENA_COORDS.psycho)
    ? ARENA_COORDS.psycho
    : new THREE.Vector3(32, 0, -46);
  const elecA = (typeof ARENA_COORDS !== 'undefined' && ARENA_COORDS.electro)
    ? ARENA_COORDS.electro
    : new THREE.Vector3(24, 0, -56);

  const heroId = (typeof state !== 'undefined' && state.charId) ? state.charId : 0;
  const heroProf = getSquadProfile(heroId);
  const heroName = (typeof SQUAD !== 'undefined' && SQUAD[heroId]) ? SQUAD[heroId].name : 'Héroe';
  const safeParticles = (pos, count, col, sp, up, life, sz) => {
    if (typeof spawnParticles === 'function') spawnParticles(pos, count, col, sp, up, life, sz);
  };
  const playIf = (name, ...args) => {
    if (typeof audio !== 'undefined' && audio && typeof audio[name] === 'function') {
      audio[name](...args);
    }
  };
  const setShake = (val) => {
    if (typeof shakeTimer !== 'undefined') shakeTimer = Math.max(shakeTimer, val);
  };

  // ---------- 8. ELECTRO MATEO (INTRO + FASES 2, 3 Y 4) ----------
  if (cine.type === 'electro_intro') {
    const ex = elecA.x, ez = elecA.z;
    if (cine.t < 2.4) {
      const k = cineEase(cine.t / 2.4);
      cineCue('el_hb', 0.2, () => { playIf('playElectroZap'); playIf('playCineBraam'); });
      cineCue('el_arc_pre', 1.15, () => {
        spawnCineLightningBolt(ex - 11, 4.2, ez - 9, ex, 2.0, ez, 0x00f5ff);
        setShake(0.28);
      });
      cineSetCam(
        cineLerp(ex - 17, ex - 6.5, k),
        cineLerp(8.0, 2.6, k),
        cineLerp(ez + 19, ez + 10.5, k),
        ex, 1.8, ez,
        cineLerp(56, 46, k),
        -0.02, 0.02
      );
      setCineSubtitle(
        'Un cortocircuito masivo estalla en los transformadores de Talleres... ¡Mateo absorbe toda la red eléctrica del plantel!',
        'Alerta Talleres',
        CINE_PROFILES.electro
      );
    } else if (cine.t < 5.5) {
      cineCut('el_cut1', 2.4, '#00f5ff', 0.42);
      const k = cineEase((cine.t - 2.4) / 3.1);
      cineCue('el_trans', 2.5, () => {
        cineFlash('#00f5ff', 0.92);
        setShake(0.85);
        playIf('playElectroStorm');
        spawnCineRing(ex, 0.5, ez, 0x00f5ff, 22, 24);
        spawnCineRing(ex, 1.6, ez, 0xffd166, 16, 18);
        spawnCineLightningBolt(ex - 11, 4, ez - 9, ex, 2.2, ez, 0x00f5ff);
        spawnCineLightningBolt(ex + 11, 4, ez - 9, ex, 2.2, ez, 0xffd166);
        spawnCineLightningBolt(ex, 28, ez, ex, 2.2, ez, 0xffffff);
      });
      if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.mesh && electroBoss.mesh.root) {
        electroBoss.mesh.root.position.y = cineLerp(0, 2.5, k);
      }
      cineOrbitCam(ex, 1.0, ez, cineLerp(10.5, 8.2, k), 0.2, 3.4, 1.9, 5.1, k, cineLerp(48, 38, k), -0.06, 0.04);
      safeParticles(new THREE.Vector3(ex, 2.4, ez), 6, 0x00f5ff, 8.5, 7.5, 0.72, 0.22);
      setCineSubtitle(
        "'⚡ ¡NO MÁS VOLEIBOL, NO MÁS EXÁMENES! ¡AHORA SOY ELECTRO MATEO, DIOS DEL ALTO VOLTAJE!'",
        'Electro Mateo',
        CINE_PROFILES.electro
      );
    } else {
      cineCut('el_cut2', 5.5, '#ffd166', 0.24);
      const k = cineEase((cine.t - 5.5) / Math.max(0.1, cine.dur - 5.5));
      cineSetCam(
        cineLerp(ex + 11, ex + 2, k),
        cineLerp(5.8, 4.4, k),
        cineLerp(ez + 14, ez + 19, k),
        ex, 2.2, ez,
        cineLerp(48, 58, k)
      );
      setCineSubtitle(
        'HARDCORE SIN LÍMITES: Te perseguirá por todo el plantel. En Fase 2 rompe sus 4 generadores Tesla (Tab) para tumbar su escudo.',
        'Táctica Eléctrica',
        CINE_PROFILES.izak
      );
    }
    return;
  }

  if (cine.type === 'electro_phase2' || cine.type === 'electro_phase3' || cine.type === 'electro_phase4') {
    const ex = (typeof electroBoss !== 'undefined' && electroBoss) ? electroBoss.pos.x : elecA.x;
    const ez = (typeof electroBoss !== 'undefined' && electroBoss) ? electroBoss.pos.z : elecA.z;
    const isP2 = cine.type === 'electro_phase2';
    const isP4 = cine.type === 'electro_phase4';
    cineCue('el_p_fl', 0.16, () => {
      cineFlash(isP4 ? '#ffffff' : (isP2 ? '#00f5ff' : '#ffd166'), isP4 ? 0.92 : 0.80);
      setShake(isP4 ? 0.95 : 0.65);
      playIf('playPhaseShift');
      playIf('playElectroStorm');
      spawnCineRing(ex, 0.5, ez, isP4 ? 0xffffff : 0x00f5ff, isP4 ? 26 : 19, 24);
      spawnCineLightningBolt(ex, 26, ez, ex, 2.0, ez, isP4 ? 0xffd166 : 0x00f5ff);
    });
    cineOrbitCam(ex, 1.4, ez, isP4 ? 13 : 10.5, 0, 2.9, 2.6, 5.4, u, isP4 ? 54 : 46, isP4 ? -0.07 : 0.05, 0.05);
    safeParticles(new THREE.Vector3(ex, 2.4, ez), isP4 ? 7 : 4, isP4 ? 0xffd166 : 0x00f5ff, 9, 7, 0.65, 0.22);
    setCineSubtitle(
      isP4
        ? '⚡👑 ¡TORMENTA VIVIENTE! Electro Mateo absorbió la subestación entera de Hermosillo. ¡No te detengas!'
        : (isP2
            ? '⚡ ¡SOBRECARGA! Electro Mateo enlazó su escudo a los 4 generadores Tesla — ¡Destrúyelos primero!'
            : '🌩️ ¡APAGÓN TOTAL EN HERMOSILLO! Orbes perseguidores y rayos en cruz iluminan Talleres.'),
      'Electro Mateo',
      CINE_PROFILES.electro
    );
    return;
  }

  // ---------- 9. KAMEJA (COMPATIBLE CON V7.kameja.stateObj Y kamejaSys) ----------
  if (cine.type === 'kameja_cast') {
    const px = player.pos.x, py = player.pos.y, pz = player.pos.z;
    const v7State = (window.V7 && window.V7.kameja) ? window.V7.kameja.stateObj : null;
    const fwd = (v7State && v7State.dir)
      ? v7State.dir
      : ((typeof kamejaSys !== 'undefined' && kamejaSys.targetDir)
          ? kamejaSys.targetDir
          : new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY))).clone().normalize();
    const right = new THREE.Vector3(fwd.z, 0, -fwd.x);

    const auraObj = (v7State && v7State.auraG) || (typeof kamejaSys !== 'undefined' ? kamejaSys.auraGroup : null);
    const orbObj = (v7State && v7State.orbG) || (typeof kamejaSys !== 'undefined' ? kamejaSys.sphereMesh : null);
    const beamObj = (v7State && v7State.beamG) || (typeof kamejaSys !== 'undefined' ? kamejaSys.beamGroup : null);
    const helixObj = (v7State && v7State.helixG) || (typeof kamejaSys !== 'undefined' ? kamejaSys.helixGroup : null);
    const shockArr = (v7State && v7State.shockRings) || [];

    if (cine.t < 2.95) {
      const k = cineEase(cine.t / 2.95);
      cineCue('km_v1', 0.1, () => {
        if (typeof audio !== 'undefined' && typeof audio.playKamehamehaVocalCharge === 'function') {
          audio.playKamehamehaVocalCharge();
        } else {
          playIf('playKiCharge');
        }
      });
      cineCue('km_ring', 1.4, () => {
        setShake(0.65);
        spawnCineRing(px, py + 0.4, pz, 0x00f5ff, 15, 19);
      });

      if (player.mesh) {
        player.mesh.root.rotation.y = player.rotY;
        player.mesh.upper.rotation.y = -0.75;
        player.mesh.upper.rotation.x = 0.14;
        player.mesh.leftArm.rotation.set(-0.95, 0, -0.45);
        player.mesh.rightArm.rotation.set(-0.95, 0, 0.45);
      }
      if (auraObj) {
        auraObj.position.set(px, py, pz);
        auraObj.rotation.y += dt * 7;
        auraObj.scale.setScalar(0.8 + k * 0.65 + Math.sin(cine.t * 28) * 0.08);
      }
      if (orbObj) {
        const handPos = player.pos.clone().add(new THREE.Vector3(0, 1.18, 0)).addScaledVector(right, 0.56);
        orbObj.visible = true;
        orbObj.position.copy(handPos);
        orbObj.scale.setScalar(0.45 + k * 1.4 + Math.sin(cine.t * 36) * 0.12);
        orbObj.rotation.y += dt * 11;
      }
      safeParticles(player.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3.2, 0.4, (Math.random() - 0.5) * 3.2)), 5, 0x00f5ff, 3, 10, 0.55, 0.18);

      const ang = player.rotY + cineLerp(-1.1, 0.85, k);
      const rad = cineLerp(7.8, 4.1, k);
      cineSetCam(px + Math.sin(ang) * rad, py + cineLerp(3.2, 1.65, k), pz + Math.cos(ang) * rad, px, py + 1.35, pz, cineLerp(58, 38, k), -0.05);
      const subLine = cine.t < 0.8 ? '¡KAAA...' : (cine.t < 1.5 ? '¡KAAA... MEEE...' : (cine.t < 2.2 ? '¡KAAA... MEEE... HAAA...' : '¡KAAA... MEEE... HAAA... MEEE...!!'));
      setCineSubtitle(subLine, `${heroName} (Modo Ki)`, heroProf);
    } else {
      cineCut('km_cut', 2.95, '#00f5ff', 0.55);
      const k = cineEase((cine.t - 2.95) / Math.max(0.1, cine.dur - 2.95));
      cineCue('km_blast', 2.98, () => {
        cineFlash('#ffffff', 0.95);
        setShake(2.5);
        if (typeof audio !== 'undefined' && typeof audio.playKamehamehaVocalBlast === 'function') {
          audio.playKamehamehaVocalBlast();
        } else {
          playIf('playKamehamehaBlast');
        }
        spawnCineRing(px, py + 1.2, pz, 0xffffff, 28, 32);
        if (window.V7 && window.V7.kameja && typeof window.V7.kameja.applyDamage === 'function' && v7State) {
          window.V7.kameja.applyDamage();
        } else if (typeof kamejaSys !== 'undefined' && typeof kamejaSys.applyMassiveDamage === 'function') {
          kamejaSys.applyMassiveDamage();
        }
      });

      if (player.mesh) {
        player.mesh.upper.rotation.set(0.22, 0, 0);
        player.mesh.leftArm.rotation.set(-1.62, 0, -0.18);
        player.mesh.rightArm.rotation.set(-1.62, 0, 0.18);
      }
      if (orbObj) orbObj.visible = false;
      if (auraObj) auraObj.rotation.y += dt * 12;
      if (beamObj) {
        beamObj.visible = true;
        beamObj.position.set(px, py + 1.35, pz);
        beamObj.rotation.y = player.rotY;
        const pulse = (1.0 - Math.max(0, (k - 0.74) / 0.26)) * (1.0 + Math.sin(cine.t * 45) * 0.14);
        beamObj.scale.set(Math.max(0.05, pulse), Math.max(0.05, pulse), 1.0);
        if (helixObj) helixObj.rotation.z += dt * 14;
        shockArr.forEach((sr, idx) => {
          sr.rotation.z += dt * (8 + idx);
          sr.position.z += dt * 36;
          if (sr.position.z > 64) sr.position.z = 3;
        });
      }
      safeParticles(player.pos.clone().addScaledVector(fwd, 10 + Math.random() * 26).add(new THREE.Vector3(0, 1.5, 0)), 6, 0x00f5ff, 12, 8, 0.65, 0.34);

      const camPos = player.pos.clone().addScaledVector(fwd, cineLerp(4, 22, k)).addScaledVector(right, 11.8).add(new THREE.Vector3(0, 4.9, 0));
      const lookAt = player.pos.clone().addScaledVector(fwd, cineLerp(10, 30, k)).add(new THREE.Vector3(0, 1.8, 0));
      cineSetCam(camPos.x, camPos.y, camPos.z, lookAt.x, lookAt.y, lookAt.z, 64, 0.06, 0.14);
      setCineSubtitle('🔥⚡ ¡¡¡HAMEKAMEHAAAAAAAAA!!! ¡El rayo colosal perfora la línea frontal!', `${heroName} • KAMEJA`, heroProf);
    }
    return;
  }

  // ---------- 10. PERSECUCIÓN EN AUTO V8 (INTRO + VICTORIA) ----------
  if (cine.type === 'car_chase_intro') {
    cineCue('car_rev1', 0.25, () => playIf('playEngineRev'));
    cineCue('car_siren1', 2.1, () => { playIf('playSiren'); cineFlash('#e63946', 0.38); });
    cineCue('car_siren2', 4.3, () => { playIf('playSiren'); cineFlash('#3a86ff', 0.38); });
    cineCue('car_rev2', 5.8, () => { playIf('playEngineRev'); setShake(0.42); });

    if (cine.t < 2.2) {
      const k = cineEase(cine.t / 2.2);
      cineSetCam(cineLerp(-17, 4.5, k), cineLerp(1.6, 1.25, k), cineLerp(113.5, 111.2, k), -6, 1.0, 107, cineLerp(46, 38, k), 0.04, 0.02);
      setCineSubtitle("'¡Listo el respaldo del Expediente Guinda en el tablero del V8! En cuanto arranques, se sube directo a la nube.'", 'Izak', CINE_PROFILES.izak);
    } else if (cine.t < 4.4) {
      cineCut('car_c1', 2.2, '#e63946', 0.30);
      const k = cineEase((cine.t - 2.2) / 2.2);
      cineSetCam(cineLerp(38, -32, k), 6.5, 121, 0, 1.4, 110, 56, -0.02);
      setCineSubtitle("'¡ATENCIÓN UNIDADES! ¡Cierren Alfredo Eguiarte y Plaza Dila! ¡Nadie se escapa de Moto Moto!'", 'Prefecto Moto Moto', CINE_PROFILES.motomoto);
    } else if (cine.t < 6.0) {
      cineCut('car_c2', 4.4, '#3a86ff', 0.26);
      const k = cineEase((cine.t - 4.4) / 1.6);
      cineSetCam(cineLerp(-18, -13, k), cineLerp(2.1, 3.6, k), cineLerp(110, 112, k), 14, 1.2, 107, 58, -0.03, 0.04);
      setCineSubtitle("'¡Písale a fondo compa! Usa ESPACIO para derrapar (recarga Nitro), SHIFT turbo y F/Q para torretas y EMP.'", 'Frank', getSquadProfile(2));
    } else {
      const k = cineEase((cine.t - 6.0) / Math.max(0.1, cine.dur - 6.0));
      cineSetCam(cineLerp(-14, -16.5, k), cineLerp(3.6, 4.9, k), 107, 18, 1.5, 107, 66);
      setCineSubtitle('Sigue la flecha dorada sobre el toldo y cruza los 8 aros cian. ¡Cuidado con los choques!', 'Fuga en Vivo', CINE_PROFILES.narrador);
    }
    return;
  }

  if (cine.type === 'car_chase_win') {
    const cx = (typeof playerCar !== 'undefined' && playerCar && playerCar.pos) ? playerCar.pos.x : player.pos.x;
    const cy = (typeof playerCar !== 'undefined' && playerCar && playerCar.pos) ? playerCar.pos.y : player.pos.y;
    const cz = (typeof playerCar !== 'undefined' && playerCar && playerCar.pos) ? playerCar.pos.z : player.pos.z;
    cineCue('car_win_fw', 0.45, () => spawnCineFireworkBurst(20, 16, 124));
    cineCue('car_win_fw2', 2.2, () => spawnCineFireworkBurst(54, 18, 128));
    cineCue('car_win_fw3', 4.0, () => spawnCineFireworkBurst(-18, 17, 124));
    cineOrbitCam(cx, cy, cz, 12.5, 0.2, 3.8, 4.5, 3.0, u, 50, 0.02);
    setCineSubtitle('¡DRIFT PERFECTO FRENTE A PLAZA DILA! Moto Moto se quedó viendo polvo y el Expediente Guinda quedó respaldado.', 'Izak • Acto IV', CINE_PROFILES.izak);
    return;
  }

  // ---------- 11. ALONSO VALIENTE (TRAMA PERSONAL) ----------
  if (cine.type === 'alonso_hero') {
    cineCue('alonso_spark', 0.35, () => { cineFlash('#ff4d8d', 0.45); spawnCineRing(8, 0.4, -22, 0xff4d8d, 11, 11); });
    cineCut('alonso_c1', 3.0, '#4cc9f0', 0.35);
    cineCue('alonso_bolt', 3.05, () => {
      cineFlash('#4cc9f0', 0.58);
      playIf('playBlaster');
      spawnCineRing(8, 1.2, -22, 0x4cc9f0, 14, 14);
      spawnCineLightningBolt(8, 18, -22, 8, 1.5, -22, 0xffd166);
    });
    cineOrbitCam(8, 0, -22, cineLerp(9.8, 7.6, u), 0.2, 3.5, 3.4, 2.2, u, cineLerp(52, 42, u));
    safeParticles(new THREE.Vector3(8, 2.2, -22), 4, cine.t < 3.0 ? 0xff4d8d : 0x4cc9f0, 5, 4, 0.75, 0.18);
    if (cine.t < 3.0) {
      setCineSubtitle("'¡Qué detallazo Alonso! Recuperaste nuestro Aro de Luz sin salir corriendo, ya nos caes súper bien.'", 'Las Chavas de 4to', CINE_PROFILES.chavas4to);
    } else {
      setCineSubtitle('⚡ ¡ALONSO EVOLUCIONA! Ganó Galán Gamer (+ventas) y desbloqueó Relámpago en Cadena (Tecla M).', 'Alonso', getSquadProfile(1));
    }
    return;
  }

  // ---------- 12. INFRAMUNDO (ENTRADA + VICTORIA) ----------
  if (cine.type === 'hell_enter') {
    cineCue('hell_boom', 0.2, () => { cineFlash('#ff5400', 0.80); setShake(0.6); playIf('playHellThunder'); });
    cineCue('hell_thunder2', 4.4, () => {
      cineFlash('#ffd166', 0.62);
      setShake(0.7);
      playIf('playHellThunder');
      spawnCineLightningBolt(240, 28, -31, 240, 2.5, -31, 0xff5400);
      spawnCineRing(240, 1.2, -31, 0xff4800, 20, 20);
    });
    if (cine.t < 2.3) {
      const k = cineEase(cine.t / 2.3);
      cineSetCam(240 + Math.sin(k * 2.2) * 28, cineLerp(22, 8.5, k), 16 + Math.cos(k * 2.2) * 26, 240, 1.4, 2, 64, 0.03);
      setCineSubtitle('¡CRUZARON EL PORTAL! Un océano de magma, cenizas volcánicas e islas de obsidiana rodean el Inframundo del 011...', 'Dimensión Infernal', CINE_PROFILES.satan);
    } else if (cine.t < 4.4) {
      cineCut('hell_c1', 2.3, '#ff5400', 0.28);
      const k = cineEase((cine.t - 2.3) / 2.1);
      cineSetCam(cineLerp(256, 224, k), cineLerp(9.5, 6.2, k), cineLerp(8, -14, k), 240, 2.2, -16, 54, -0.04, 0.04);
      setCineSubtitle("'¡MUAJAJA! Recuperen las 3 Boletas Perdidas sobre los puentes... si sobreviven a mis demonios alados.'", 'Don Satán de Cálculo', CINE_PROFILES.satan);
    } else {
      cineCut('hell_c2', 4.4, '#ff0033', 0.35);
      const k = cineEase((cine.t - 4.4) / Math.max(0.1, cine.dur - 4.4));
      cineSetCam(cineLerp(248, 232, k), cineLerp(6.2, 3.6, k), cineLerp(-14, -21, k), 240, 3.0, -31, cineLerp(48, 39, k), -0.05, 0.05);
      safeParticles(new THREE.Vector3(240, 2.8, -31), 5, 0xff5400, 7, 6, 0.8, 0.26);
      setCineSubtitle('Al fondo se alza el COLOSAL SEÑOR DEMONIO (5 Fases Hardcore). ¡Esquiva pilares de fuego y meteoritos!', 'Señor Demonio', CINE_PROFILES.demon);
    }
    return;
  }

  if (cine.type === 'hell_victory') {
    cineCue('hv_boom', 0.25, () => { cineFlash('#ffd166', 0.85); setShake(0.65); spawnCineRing(240, 1.5, -31, 0xffd166, 22, 20); });
    cineOrbitCam(240, 0.5, -31, 13, 0, 3.3, 5.5, 3.0, u, 52);
    safeParticles(new THREE.Vector3(240, 3.0, -31), 6, 0xff9f1c, 8, 9, 0.9, 0.25);
    setCineSubtitle('¡EL SEÑOR DEMONIO SE DESINTEGRA EN CENIZAS! Las boletas del CBTIS 011 están a salvo y desbloqueaste el Aura Infernal (Tecla V).', 'Victoria Infernal', CINE_PROFILES.narrador);
    return;
  }

  // ---------- 13. EL CALACA (SANS) — INTRO HARDCORE, FASE 2 Y DERROTA ----------
  if (cine.type === 'sans_intro') {
    const sx = (typeof sansBoss !== 'undefined' && sansBoss) ? sansBoss.pos.x : sansA.x;
    const sz = (typeof sansBoss !== 'undefined' && sansBoss) ? sansBoss.pos.z : sansA.z;
    const dodgeGoal = (window.bossHardcoreSys && window.bossHardcoreSys.HP) ? window.bossHardcoreSys.HP.sansDodges : 48;

    if (cine.t < 2.2) {
      const k = cineEase(cine.t / 2.2);
      cineCue('sans_bell', 0.2, () => playIf('playHeartbeat'));
      cineSetCam(cineLerp(sx - 12, sx, k), cineLerp(6.5, 2.3, k), cineLerp(sz + 20, sz + 11, k), sx, 1.5, sz, cineLerp(62, 46, k));
      setCineSubtitle('De pronto el viento del patio norte se congela... Una figura bajita con sudadera azul te espera inmóvil.', 'Sala del Juicio', CINE_PROFILES.calaca);
    } else if (cine.t < 4.8) {
      cineCut('sans_c1', 2.2, '#00f5ff', 0.40);
      const k = cineEase((cine.t - 2.2) / 2.6);
      cineCue('sans_eye_flare', 2.32, () => {
        cineFlash('#00f5ff', 0.85);
        setShake(0.55);
        playIf('playGasterCharge');
        playIf('playSansVoice');
        setTimeout(() => playIf('playSansVoice'), 110);
        setTimeout(() => playIf('playSansVoice'), 220);
        spawnCineRing(sx, 0.35, sz, 0x00f5ff, 16, 17);
        spawnCineLightningBolt(sx, 22, sz, sx, 2.0, sz, 0x00f5ff);
      });
      cineSetCam(sx + Math.sin(k * 2.6) * 4.8, 1.95, sz + Math.cos(k * 2.6) * 4.8, sx, 1.95, sz, 34, -0.05, 0.02);
      safeParticles(new THREE.Vector3(sx, 2.0, sz), 5, 0x00f5ff, 4.5, 4.5, 0.55, 0.14);
      setCineSubtitle("'Jeje... qué hermoso día hace en Hermosillo. Los perritos ladran, el sol quema a 45 grados...'", 'El Calaca', CINE_PROFILES.calaca);
    } else if (cine.t < 6.9) {
      cineCut('sans_c2', 4.8, '#ffffff', 0.32);
      const k = cineEase((cine.t - 4.8) / 2.1);
      cineCue('sans_blaster_roar', 4.95, () => {
        cineFlash('#ffffff', 0.72);
        setShake(0.65);
        playIf('playGasterFire');
        spawnCineRing(sx, 2.0, sz, 0xffffff, 20, 22);
      });
      cineSetCam(sx + cineLerp(4.5, 11.5, k), cineLerp(2.0, 5.2, k), sz + cineLerp(5.5, 13.5, k), sx, 1.9, sz, 52, 0.04, 0.05);
      setCineSubtitle("'...y en días como hoy, estudiantes rebeldes como tú... DEBERÍAN PASAR UN MAL RATO.'", 'El Calaca', CINE_PROFILES.calaca);
    } else {
      const k = cineEase((cine.t - 6.9) / Math.max(0.1, cine.dur - 6.9));
      cineSetCam(cineLerp(sx + 10, sx, k), cineLerp(5.2, 4.5, k), cineLerp(sz + 14, sz + 18, k), sx, 1.6, sz, 56);
      setCineSubtitle(`HARDCORE (${dodgeGoal} ESQUIVES): Te persigue sin límites. ¡Quédate QUIETO en HUESOS AZULES y salta los blancos!`, 'Táctica Secreta', CINE_PROFILES.izak);
    }
    return;
  }

  if (cine.type === 'sans_phase2') {
    const sx = (typeof sansBoss !== 'undefined' && sansBoss) ? sansBoss.pos.x : sansA.x;
    const sz = (typeof sansBoss !== 'undefined' && sansBoss) ? sansBoss.pos.z : sansA.z;
    cineCue('sp2_ch', 0.2, () => {
      cineFlash('#00f5ff', 0.75); setShake(0.55); playIf('playPhaseShift');
      spawnCineRing(sx, 0.5, sz, 0x00f5ff, 18, 20);
    });
    cineOrbitCam(sx, 0, sz, 8.5, 0.3, 2.8, 2.4, 4.8, u, 44, 0.06, 0.04);
    setCineSubtitle("'¿Todavía sigues de pie? Va... me cansaste. ¡Prepárate para mi anillo de Gaster Blasters!'", 'El Calaca • En Serio', CINE_PROFILES.calaca);
    return;
  }

  if (cine.type === 'sans_victory') {
    const sx = (typeof sansBoss !== 'undefined' && sansBoss) ? sansBoss.pos.x : sansA.x;
    const sz = (typeof sansBoss !== 'undefined' && sansBoss) ? sansBoss.pos.z : sansA.z;
    cineCue('sv_hit', 0.2, () => { cineFlash('#ff004c', 0.85); setShake(0.6); playIf('playCrit'); });
    cineOrbitCam(sx, 0, sz, 8.2, 0.1, 2.9, 2.8, 4.2, u, 48);
    safeParticles(new THREE.Vector3(sx, 1.8, sz), 5, 0x00f5ff, 5, 5, 0.8, 0.16);
    if (u < 0.52) setCineSubtitle("'...jeje... me diste... *se limpia el polvo de la sudadera azul*... ok compa, tú ganas.'", 'El Calaca', CINE_PROFILES.calaca);
    else setCineSubtitle("'Me voy por unos tacos de asada aquí a la vuelta. Quédate mi Blaster Óseo (Tecla U).'", 'El Calaca • Respeto', CINE_PROFILES.calaca);
    return;
  }

  // ---------- 14. ALONSO PSICÓPATA (INTRO, BSOD Y VICTORIA) ----------
  if (cine.type === 'psycho_alonso') {
    const ax = (typeof psychoAlonso !== 'undefined' && psychoAlonso) ? psychoAlonso.pos.x : psyA.x;
    const az = (typeof psychoAlonso !== 'undefined' && psychoAlonso) ? psychoAlonso.pos.z : psyA.z;
    if (cine.t < 2.2) {
      const k = cineEase(cine.t / 2.2);
      cineCue('psy_gl1', 0.35, () => { if (typeof triggerScreenGlitch === 'function') triggerScreenGlitch(0.45, false); });
      cineSetCam(cineLerp(ax - 12, ax - 5, k), cineLerp(4.6, 2.1, k), cineLerp(az + 8, az + 5, k), ax, 1.5, az, 46, 0.06, 0.03);
      setCineSubtitle('72 horas seguidas en clasificatoria sin dormir... y justo en la partida de ascenso, alguien pateó el módem del CBTIS 011.', 'Error 404 • Cordura', CINE_PROFILES.psycho);
    } else if (cine.t < 4.8) {
      cineCut('psy_c1', 2.2, '#ff0054', 0.42);
      cineCue('psy_laugh', 2.3, () => {
        cineFlash('#ff0054', 0.82); setShake(0.65);
        if (typeof triggerScreenGlitch === 'function') triggerScreenGlitch(0.95, true);
        playIf('playPsychoLaugh');
        spawnCineRing(ax, 0.4, az, 0xff0054, 16, 19);
        spawnCineLightningBolt(ax, 20, az, ax, 1.6, az, 0xff0054);
      });
      cineSetCam(ax + Math.sin(cine.t * 4.8) * 5.0, 2.05, az + Math.cos(cine.t * 4.8) * 5.0, ax, 1.75, az, 36, -0.09, 0.08);
      safeParticles(new THREE.Vector3(ax, 1.8, az), 6, 0xff0054, 6.5, 5.5, 0.55, 0.16);
      setCineSubtitle("'JAJAJAJA... ¿999ms DE PING? ¡VOY A BANEAR A TODA LA ESCUELA DE LA VIDA REAL!'", 'Alonso Psicópata', CINE_PROFILES.psycho);
    } else if (cine.t < 6.8) {
      cineCut('psy_c2', 4.8, '#00f5ff', 0.30);
      const k = cineEase((cine.t - 4.8) / 2.0);
      cineCue('psy_slam', 4.95, () => {
        cineFlash('#00f5ff', 0.58); setShake(0.5); playIf('playRockSmash');
        spawnCineRing(ax, 0.4, az, 0x00f5ff, 15, 18);
      });
      cineSetCam(ax - cineLerp(5, 11.5, k), cineLerp(2.0, 4.8, k), az + cineLerp(5, 9, k), ax, 1.6, az, 54);
      setCineSubtitle('¡Empuña su Teclado Mecánico RGB maldito! Crea clones glitch, corrompe el suelo y no suelta la persecución.', 'Alonso Psicópata', CINE_PROFILES.psycho);
    } else {
      cineSetCam(ax - 12, 4.5, az + 10, ax, 1.6, az, 58);
      setCineSubtitle('¡Derrótalo junto con la banda para reiniciarle el sistema y quitarle el modo psicópata!', 'Frank • Apoyo', getSquadProfile(2));
    }
    return;
  }

  if (cine.type === 'psycho_phase2') {
    const ax = (typeof psychoAlonso !== 'undefined' && psychoAlonso) ? psychoAlonso.pos.x : psyA.x;
    const az = (typeof psychoAlonso !== 'undefined' && psychoAlonso) ? psychoAlonso.pos.z : psyA.z;
    cineCue('pp2_bsod', 0.18, () => {
      cineFlash('#0052ff', 0.85); setShake(0.6);
      if (typeof triggerScreenGlitch === 'function') triggerScreenGlitch(1.2, true);
      playIf('playPhaseShift'); playIf('playPsychoLaugh');
    });
    cineOrbitCam(ax, 0, az, 9.0, 0.2, 3.0, 2.5, 4.8, u, 46, -0.08, 0.06);
    setCineSubtitle('💻💀 ¡PANTALLAZO AZUL TOTAL! Alonso multiplicó su lag en clones glitch y ataca al doble de velocidad.', 'ERROR 0x0000072H', CINE_PROFILES.psycho);
    return;
  }

  if (cine.type === 'psycho_victory') {
    const ax = (typeof psychoAlonso !== 'undefined' && psychoAlonso) ? psychoAlonso.pos.x : psyA.x;
    const az = (typeof psychoAlonso !== 'undefined' && psychoAlonso) ? psychoAlonso.pos.z : psyA.z;
    cineCue('pv_reboot', 0.25, () => { cineFlash('#06d6a0', 0.78); playIf('playFanfare'); });
    cineOrbitCam(ax, 0, az, 8.0, 0, 2.6, 3.2, 2.2, u, 48);
    setCineSubtitle("'¿Bro... qué pasó? ¿Gané mi promo?' ¡Alonso volvió en sí y te dejó su Overclock (+20% Daño)! ", 'Alonso (Recuperado)', getSquadProfile(1));
    return;
  }

  // ---------- 15. CAFETERÍA & TRAVESURAS ----------
  if (cine.type === 'cafe_chaos') {
    cineCue('cafe_alarm', 0.25, () => playIf('playSchoolBell'));
    cineOrbitCam(-22, 0, 47, 13, 0.4, 2.4, 5.5, 3.5, u, 54);
    setCineSubtitle('¡ALERTA EN LA CAFETERÍA! 9 alumnos tomaron café caducado con bebida energética. ¡Cálmalos junto a tu banda!', 'Cafetería CBTIS 011', CINE_PROFILES.narrador);
    return;
  }

  if (cine.type === 'travesura_master') {
    cineCue('trav_fw', 1.0, () => spawnCineFireworkBurst(player.pos.x, player.pos.y + 9, player.pos.z));
    cineCue('trav_fw2', 3.0, () => spawnCineFireworkBurst(player.pos.x + 6, player.pos.y + 10, player.pos.z - 4));
    cineOrbitCam(player.pos.x, player.pos.y, player.pos.z, 9.0, 0, 4.2, 4.4, 3.0, u, 52);
    const cols = [0xff4d8d, 0xffd166, 0x06d6a0, 0x4cc9f0];
    safeParticles(player.pos.clone().add(new THREE.Vector3(0, 2.5, 0)), 6, cols[Math.floor(cine.t * 10) % cols.length], 6.5, 6.5, 0.9, 0.22);
    setCineSubtitle('🎭 ¡CAOS LEGENDARIO! Completaron las 5 travesuras de Los Traviesos y Moto Moto echó humo por las orejas.', 'Román • Los Traviesos', CINE_PROFILES.roman);
    return;
  }

  // ---------- 16. LOS 7 FINALES CINEMATOGRÁFICOS PRINCIPALES ----------
  if (cine.type === 'ufo_peace') {
    if (typeof ufoBoss !== 'undefined' && ufoBoss) {
      ufoBoss.rotation.y += dt * 2.2;
      ufoBoss.position.y = cineLerp(28, 19.5, cineEase(Math.min(1, cine.t / 3.2)));
    }
    if (cine.t < 4.4) {
      cineOrbitCam(2, 14, 14, 30, 0.2, 2.4, -5, 4, cine.t / 4.4, 58);
      setCineSubtitle('La nave nodriza desciende bajo la aurora boreal sobre el Gran Domo del CBTIS 011...', 'Contacto Cósmico', CINE_PROFILES.ufo);
    } else {
      cineCut('ufop_c', 4.4, '#06d6a0', 0.35);
      cineCue('ufo_p_beam', 4.5, () => { cineFlash('#06d6a0', 0.65); playIf('playPortal'); });
      cineOrbitCam(2, 10, 14, 21, 2.4, 5.2, 2, 8, (cine.t - 4.4) / Math.max(0.1, cine.dur - 4.4), 50);
      safeParticles(new THREE.Vector3(2, 6, 14), 6, 0x06d6a0, 5.5, 9.5, 0.9, 0.22);
      setCineSubtitle('El rayo tractor envuelve a Jesús, Alonso, Frank y Rudolf... ¡Rumbo a las estrellas con burritos de machaca infinitos!', 'Final 1 • Amigos de los OVNIs', getSquadProfile(0));
    }
    return;
  }

  if (cine.type === 'ufo_war') {
    if (typeof ufoBoss !== 'undefined' && ufoBoss) {
      ufoBoss.rotation.y += dt * 4.2;
      ufoBoss.position.y = cineLerp(32, 22, cineEase(u));
    }
    cineCue('ufo_w_fl1', 0.4, () => { cineFlash('#ff4d8d', 0.6); setShake(0.55); playIf('playBlaster'); playIf('playCineBraam'); });
    cineCue('ufo_w_fl2', 3.1, () => { cineFlash('#4cc9f0', 0.55); setShake(0.6); playIf('playExplosion'); spawnCineRing(2, 0.5, 14, 0xff4d8d, 20, 20); });
    cineOrbitCam(2, 18, 14, 26, 0.1, 3.6, -6, -1.5, u, 56, 0.05, 0.04);
    setCineSubtitle('¡CÓDIGO ROJO EN HERMOSILLO! El Platillo Jefe carga sus cañones sobre el Gran Domo. ¡A derribarlo!', 'Comandante OVNI', CINE_PROFILES.ufo);
    return;
  }

  if (cine.type === 'arson') {
    setShake(0.22);
    cineCue('ars_b1', 0.3, () => { cineFlash('#ff5400', 0.78); playIf('playExplosion'); });
    cineCue('ars_b2', 3.1, () => { cineFlash('#ffd166', 0.58); playIf('playExplosion'); });
    cineCue('ars_b3', 6.0, () => { cineFlash('#ff5400', 0.55); playIf('playExplosion'); });
    if (cine.t < 4.4) {
      const k = cineEase(cine.t / 4.4);
      cineSetCam(cineLerp(-26, 26, k), cineLerp(17, 10, k), cineLerp(48, 74, k), 0, 6, 12, 62, 0.03, 0.04);
      setCineSubtitle('¡La pirotecnia clandestina estalla en cadena por todo el campus iluminando el cielo de Sonora!', 'Caos Total', CINE_PROFILES.roman);
    } else {
      cineCut('ars_c', 4.4, '#ff5400', 0.25);
      const k = cineEase((cine.t - 4.4) / Math.max(0.1, cine.dur - 4.4));
      cineSetCam(Math.sin(cine.t * 0.65) * 14, 4.0, 90 + k * 18, 0, 6, 24, 48, -0.03);
      setCineSubtitle('La banda camina en cámara lenta hacia Alfredo Eguiarte sin voltear atrás.', 'Final 3 • Leyendas del Caos', getSquadProfile(0));
    }
    safeParticles(new THREE.Vector3((Math.random() - 0.5) * 48, 6, 16 + (Math.random() - 0.5) * 32), 6, 0xff5400, 8.5, 9.5, 0.95, 0.44);
    return;
  }

  if (cine.type === 'capo') {
    cineCue('capo_fl', 0.3, () => { cineFlash('#ffd166', 0.62); playIf('playAchievement'); });
    if (Math.random() < 0.5) spawnCineBillRain(player.pos.x, player.pos.y, player.pos.z, 4);
    cineOrbitCam(player.pos.x, player.pos.y, player.pos.z, 8.5, 0, 4.4, 3.8, 2.8, u, 48);
    safeParticles(player.pos.clone().add(new THREE.Vector3(0, 3.2, 0)), 4, 0xffd166, 5, 4, 0.8, 0.22);
    setCineSubtitle('💵 ¡LLUVIA DE BILLETES EN EL CBTIS 011! Dominan todo el mercado estudiantil desde Zona Norte hasta el Billar El 011.', 'Final 4 • Imperio', getSquadProfile(1));
    return;
  }

  if (cine.type === 'festival') {
    if (Math.random() < 0.18) {
      spawnCineFireworkBurst(2 + (Math.random() - 0.5) * 36, 15 + Math.random() * 11, 14 + (Math.random() - 0.5) * 32);
    }
    if (cine.t < 4.8) {
      cineOrbitCam(2, 6, 14, 28, 0.2, 2.8, 9, 4, cine.t / 4.8, 58);
      setCineSubtitle('🎆 ¡EL EXPEDIENTE GUINDA ESTÁ A SALVO! Fuegos artificiales iluminan todo Hermosillo bajo la aurora boreal.', 'Final Verdadero', CINE_PROFILES.andres);
    } else {
      cineCut('fest_c', 4.8, '#ffd166', 0.22);
      cineOrbitCam(2, 3, 14, 19, 2.8, 5.6, 5, 14, (cine.t - 4.8) / Math.max(0.1, cine.dur - 4.8), 52);
      setCineSubtitle('🎉 Jesús, Alonso, Frank, Rudolf, Andrés, Kike, Izak, Roque Enroque y todo el plantel: ¡LEYENDAS DEL 011!', 'La Banda del 011', getSquadProfile(0));
    }
    return;
  }

  if (cine.type === 'judgement_ending') {
    cineCue('je_1', 0.28, () => { cineFlash('#00f5ff', 0.72); playIf('playCineBraam'); });
    cineCut('je_cut', 4.5, '#ff0054', 0.35);
    cineCue('je_2', 4.55, () => { cineFlash('#ff0054', 0.65); spawnCineFireworkBurst(2, 18, 14); });
    if (cine.t < 4.5) {
      cineOrbitCam(2, 1, 14, 15, 0, 2.8, 4.5, 2.5, cine.t / 4.5, 48);
      safeParticles(new THREE.Vector3(2, 2.5, 14), 5, 0x00f5ff, 6, 5, 0.8, 0.2);
      setCineSubtitle('Sobrevivieron al Mal Rato de El Calaca y reiniciaron la locura de Alonso Psicópata en pleno Pantallazo Azul...', 'Final Secreto 6', CINE_PROFILES.calaca);
    } else {
      cineOrbitCam(2, 2, 14, 18, 2.8, 5.4, 3.0, 9.5, (cine.t - 4.5) / Math.max(0.1, cine.dur - 4.5), 52);
      safeParticles(new THREE.Vector3(2, 3.5, 14), 5, 0xff0054, 7, 6, 0.9, 0.22);
      setCineSubtitle("💀🌮 'La neta sí rifaron compas... vamos todos por unos tacos de asada a Plaza Dila, hoy invito yo.'", 'El Calaca • Paz', CINE_PROFILES.calaca);
    }
    return;
  }

  if (cine.type === 'platinum_ending') {
    if (Math.random() < 0.24) {
      spawnCineFireworkBurst(2 + (Math.random() - 0.5) * 42, 16 + Math.random() * 12, 14 + (Math.random() - 0.5) * 38);
    }
    cineCue('plat_1', 0.28, () => { cineFlash('#ffd166', 0.85); playIf('playAchievement'); });
    cineCut('plat_cut', 5.2, '#ffffff', 0.35);
    cineCue('plat_2', 5.25, () => { cineFlash('#ffffff', 0.65); spawnCineRing(2, 1.0, 14, 0xffd166, 26, 20); });
    if (cine.t < 5.2) {
      cineOrbitCam(2, 2, 14, 24, 0, 3.2, 6, 12, cine.t / 5.2, 56);
      setCineSubtitle('👑 ¡100% COMPLETADO! Campaña entera, jefes hardcore, El Calaca, Alonso Psicópata, Skate y Cafetería.', 'Final Platino 7/8', CINE_PROFILES.narrador);
    } else {
      cineOrbitCam(2, 4, 14, 34, 3.2, 6.28, 12, 24, (cine.t - 5.2) / Math.max(0.1, cine.dur - 5.2), 62);
      setCineSubtitle('🌟 El CBTIS 011 y todo Hermosillo jamás olvidarán este día. ¡Gracias por jugar!', 'Leyenda Absoluta', getSquadProfile(0));
    }
  }
};
// ==================== FIN PARTE 4 DE 5 DE JS/CINEMATICAS.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/CINEMATICAS.JS (EDICIÓN UNIFICADA v8) — PARTE 5 DE 6
// =================================================================================================
// Incluye:
// [12] Sistema de Diálogos v8 (isDialogueOpen, openDialogue, closeDialogue, voces y Escape)
// [13] Sistema de Logros Persistentes v8 (14 Trofeos sincronizados con index.html v8)
// [14] Celular Estudiantil 011 v8 (respeta .aaa-tab-bar • 5 Actos • 7+1 Finales • Red 011)
// [15] Altavoz Escolar PA v8 (pastilla compacta .pa-visible) + Interceptor limpio de KeyH
// =================================================================================================

// ==================== 12. SISTEMA DE DIÁLOGOS v8 ====================
const dlgBox = document.getElementById('dialogue-box');
let isDialogueOpen = false;
let typeTimer = null;
let currentChoices = [];
let currentSpeakerName = '';
let currentSpeakerRole = '';
let currentSpeakerProfile = null;
let currentFullText = '';
let isTypingDialogue = false;

function renderDialogueChoices(choices, name, role, profile) {
  const chEl = document.getElementById('dlg-choices');
  if (!chEl) return;
  chEl.innerHTML = '';
  const list = choices && choices.length ? choices : [{ label: 'Cerrar (E)', close: true }];
  currentChoices = list;
  list.forEach((c, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'choice-btn' + (idx === 0 ? ' accent' : '');
    b.textContent = `${idx + 1}. ${c.label}`;
    b.onclick = () => selectChoice(idx, name, role, profile);
    chEl.appendChild(b);
  });
}

function finishTypingDialogue() {
  if (!isTypingDialogue) return false;
  clearInterval(typeTimer);
  typeTimer = null;
  isTypingDialogue = false;
  const dtEl = document.getElementById('dlg-text');
  if (dtEl) dtEl.textContent = currentFullText;
  renderDialogueChoices(dlgBox ? dlgBox._pendingChoices : [], currentSpeakerName, currentSpeakerRole, currentSpeakerProfile);
  return true;
}

function openDialogue(name, role, profile, text, choices = []) {
  if (!dlgBox) return;
  if (typeof paSystem !== 'undefined' && paSystem.hide) paSystem.hide();
  isDialogueOpen = true;
  dlgBox.style.display = 'flex';
  if (document && document.body) document.body.classList.add('dialogue-open');

  currentSpeakerName = name || 'CBTIS 011';
  currentSpeakerRole = role || 'Hermosillo, Sonora';
  currentSpeakerProfile = profile || currentSpeakerProfile || getSquadProfile(0);
  currentFullText = String(text || '');
  dlgBox._pendingChoices = choices;

  const dn = document.getElementById('dlg-name');
  const dr = document.getElementById('dlg-role');
  if (dn) dn.textContent = currentSpeakerName;
  if (dr) dr.textContent = currentSpeakerRole;

  const pCv = document.getElementById('dlg-portrait-canvas');
  if (pCv && typeof drawPortrait === 'function') drawPortrait(pCv, currentSpeakerProfile);

  const dtEl = document.getElementById('dlg-text');
  const chEl = document.getElementById('dlg-choices');
  clearInterval(typeTimer);
  if (dtEl) dtEl.textContent = '';
  if (chEl) chEl.innerHTML = '';
  currentChoices = [];
  isTypingDialogue = true;

  const isSansSpeaker = currentSpeakerName.includes('Calaca') || currentSpeakerName.includes('Juicio');
  const isBodoqueSpeaker = currentSpeakerName.includes('Bodoque');
  let i = 0;

  typeTimer = setInterval(() => {
    if (i < currentFullText.length) {
      if (dtEl) dtEl.textContent += currentFullText[i];
      if (i % 3 === 0 && currentFullText[i] !== ' ' && typeof audio !== 'undefined') {
        if (isSansSpeaker && audio.playSansVoice) audio.playSansVoice();
        else if (isBodoqueSpeaker && audio.playBodoqueVoice) audio.playBodoqueVoice();
        else if (audio.playVoice) {
          audio.playVoice(currentSpeakerProfile?.voicePitch || 380, currentSpeakerProfile?.voiceType || 'triangle');
        }
      }
      i++;
    } else {
      finishTypingDialogue();
    }
  }, 11);
}

const _dlgTextEl = document.getElementById('dlg-text');
if (_dlgTextEl && !_dlgTextEl._v8ClickBound) {
  _dlgTextEl._v8ClickBound = true;
  _dlgTextEl.addEventListener('click', () => finishTypingDialogue());
}

function selectChoice(idx, name, role, profile) {
  if (isTypingDialogue) {
    finishTypingDialogue();
    return;
  }
  const c = currentChoices[idx];
  if (!c) return;
  const prof = profile || currentSpeakerProfile;
  const spName = name || currentSpeakerName;
  const spRole = role || currentSpeakerRole;
  if (typeof audio !== 'undefined' && audio.playClick) audio.playClick();
  if (typeof c.action === 'function') {
    closeDialogue();
    c.action();
  } else if (c.reply) {
    openDialogue(spName, spRole, prof, c.reply, [{ label: '¡Sale! (E)', close: true }]);
  } else {
    closeDialogue();
  }
}

function closeDialogue() {
  clearInterval(typeTimer);
  typeTimer = null;
  isTypingDialogue = false;
  isDialogueOpen = false;
  if (dlgBox) dlgBox.style.display = 'none';
  if (document && document.body) document.body.classList.remove('dialogue-open');
}

// ==================== 13. SISTEMA DE LOGROS PERSISTENTES v8 (14 TROFEOS) ====================
const ACH_CATALOG = [
  { id: 'clues_4', icon: '🔎', title: 'Detective Guinda', desc: 'Reúne las 4 pistas del Expediente Guinda (Andrés, Kike, Izak, Roque).' },
  { id: 'fer_down', icon: '🥊', title: 'Rey de las Canchas', desc: 'Derrota a Fer (El Bully) en dificultad hardcore.' },
  { id: 'hulk_cured', icon: '☢️', title: 'Antídoto Gamma', desc: 'Cura a Hulk Rudolf en el Lab 102.' },
  { id: 'electro_down', icon: '⚡', title: 'Pararrayos del 011', desc: 'Supera las 4 Fases de Electro Mateo afuera de Talleres.' },
  { id: 'drift_king', icon: '🏎️', title: 'Rápido y Sonorense', desc: 'Completa la fuga V8 por Alfredo Eguiarte contra Moto Moto.' },
  { id: 'hell_lord', icon: '🔥', title: 'Azote del Inframundo', desc: 'Recupera las 3 boletas y vence al Señor Demonio.' },
  { id: 'sans_slayer', icon: '💀', title: 'Sobreviviente del Mal Rato', desc: 'Derrota al jefe escondido EL CALACA.' },
  { id: 'psycho_reboot', icon: '🧠', title: 'Ctrl+Alt+Supr', desc: 'Reinicia a Alonso Psicópata en pleno Pantallazo Azul.' },
  { id: 'bodoque_green', icon: '🐰', title: 'Reportero Nota Verde', desc: 'Recicla los 4 focos contaminantes con Juan Carlos Bodoque.' },
  { id: 'skater_pro', icon: '🛹', title: 'Tony Hawk del 011', desc: 'Completa el Reto Pro Skater de Mati (2,500 pts).' },
  { id: 'cafe_savior', icon: '☕', title: 'Barista de Emergencia', desc: 'Defiende la Cafetería de las 3 oleadas.' },
  { id: 'dog_lover', icon: '🐶', title: 'Amigo de la Jauría', desc: 'Acaricia a los 4 perritos de la entrada del plantel.' },
  { id: 'mole_king', icon: '⛏️', title: 'Conquistador del Subsuelo', desc: 'Baja por la alcantarilla y vence al Rey Topo.' },
  { id: 'moon_emperor', icon: '🌕', title: 'Apollo Sonora 011', desc: 'Construye el Cohete de Cuvontes y vence al Emperador OVNI Lunar.' }
];

const achSys = {
  unlocked: new Set(),
  toastTimer: null,

  load() {
    try {
      const raw = localStorage.getItem('cbtis011_ach_v8') ||
        localStorage.getItem('cbtis011_ach_v7') ||
        localStorage.getItem('cbtis011_ach_v3');
      if (raw) JSON.parse(raw).forEach(id => this.unlocked.add(id));
    } catch (_) {}
  },

  save() {
    try {
      const data = JSON.stringify([...this.unlocked]);
      localStorage.setItem('cbtis011_ach_v8', data);
      localStorage.setItem('cbtis011_ach_v7', data);
    } catch (_) {}
  },

  unlock(id) {
    if (this.unlocked.has(id)) return;
    const item = ACH_CATALOG.find(a => a.id === id);
    if (!item) return;
    this.unlocked.add(id);
    this.save();
    if (typeof audio !== 'undefined' && audio.playAchievement) audio.playAchievement();
    const el = document.getElementById('ach-toast');
    if (el) {
      const ic = document.getElementById('ach-icon');
      const ti = document.getElementById('ach-title');
      const ds = document.getElementById('ach-desc');
      if (ic) ic.textContent = item.icon;
      if (ti) ti.textContent = item.title;
      if (ds) ds.textContent = item.desc;
      el.classList.remove('show');
      void el.offsetWidth;
      el.classList.add('show');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => el.classList.remove('show'), 4300);
    }
    this.syncPhoneTrophiesBadge();
  },

  syncPhoneTrophiesBadge() {
    const trophiesEl = document.getElementById('phone-trophies-list') || document.getElementById('phone-trophies');
    if (trophiesEl && trophiesEl.dataset && trophiesEl.dataset.v8Auto === '1') {
      phone011.renderAchievements(trophiesEl);
    }
  },

  scanState() {
    if (typeof state === 'undefined') return;
    if (state.storyClues && state.storyClues.size >= 4) this.unlock('clues_4');
    if (state.bullyDefeated) this.unlock('fer_down');
    if (state.hulkDefeated) this.unlock('hulk_cured');
    if (state.electroDefeated) this.unlock('electro_down');
    if (state.carChaseDone) this.unlock('drift_king');
    if (state.hellQuestDone) this.unlock('hell_lord');
    if (state.sansDefeated) this.unlock('sans_slayer');
    if (state.psychoAlonsoDefeated) this.unlock('psycho_reboot');
    if (state.bodoqueDone) this.unlock('bodoque_green');
    if (state.skateChallengeDone) this.unlock('skater_pro');
    if (state.cafeDefenseDone) this.unlock('cafe_savior');
    if (state.dogsPetted && state.dogsPetted.size >= 4) this.unlock('dog_lover');
    if (state.moleBossDefeated) this.unlock('mole_king');
    if (state.moonBossDefeated) this.unlock('moon_emperor');
  }
};
achSys.load();

// ==================== 14. CELULAR ESTUDIANTIL 011 v8 ====================
const phone011 = {
  tab: 'missions',
  modal: null,
  likedPosts: new Set(),
  _bound: false,

  get open() {
    return Boolean(this.modal && this.modal.classList.contains('open'));
  },

  init() {
    if (this._bound) return;
    this.modal = document.getElementById('phone-modal');
    if (!this.modal) return;
    this._bound = true;

    this.modal.querySelectorAll('[data-tab-target]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tgt = btn.dataset.tabTarget;
        if (tgt === 'phone-finales') { this.tab = 'endings'; this.render(); }
        else if (tgt === 'phone-insta') { this.tab = 'insta'; this.render(); }
        else if (tgt === 'phone-story') { this.tab = 'missions'; this.render(); }
      });
    });
  },

  toggle() {
    if (this.open) this.close();
    else this.show();
  },

  show(tabName = null) {
    this.init();
    if (!this.modal) return;
    if (tabName) {
      this.tab = tabName;
      const target = tabName === 'endings'
        ? 'phone-finales'
        : (tabName === 'insta' ? 'phone-insta' : 'phone-story');
      const tabButton = this.modal.querySelector(`[data-tab-target="${target}"]`);
      if (tabButton) tabButton.click();
    }
    if (window.UIController && typeof window.UIController.openModal === 'function') {
      window.UIController.openModal('phone-modal');
    } else {
      this.modal.classList.add('open');
      document.body.classList.add('modal-open');
    }
    if (typeof audio !== 'undefined' && audio.playPhonePing) audio.playPhonePing();
    achSys.scanState();
    this.render();
  },

  close() {
    if (window.UIController && typeof window.UIController.closeModal === 'function') {
      window.UIController.closeModal('phone-modal');
    } else if (window.UIController && typeof window.UIController.closeAllModals === 'function') {
      window.UIController.closeAllModals();
    } else if (this.modal) {
      this.modal.classList.remove('open');
      document.body.classList.remove('modal-open');
    }
  },

  render() {
    const bodyIds = {
      missions: 'phone-active-missions-list',
      endings: 'phone-finales-content',
      insta: 'phone-insta-content'
    };
    const body = document.getElementById(bodyIds[this.tab]);
    if (!body || typeof state === 'undefined') return;
    body.innerHTML = '';
    if (this.tab === 'missions') this.renderMissions(body);
    else if (this.tab === 'endings') this.renderEndings(body);
    else if (this.tab === 'insta') this.renderInsta(body);
  },

  renderMissions(body) {
    const curAct = (typeof getCurrentStoryAct === 'function') ? getCurrentStoryAct() : (state.storyAct || 1);
    const loyalty = (typeof getLoyaltyScore === 'function') ? getLoyaltyScore() : (state.loyaltyScore || 50);
    const missions = (typeof seniorGuide !== 'undefined' && typeof seniorGuide.getMissions === 'function')
      ? seniorGuide.getMissions()
      : [];
    const mainMission = missions.length ? missions[0] : null;

    const actCard = document.createElement('div');
    actCard.className = 'phone-card';
    actCard.style.borderColor = 'rgba(255,209,102,0.7)';
    actCard.innerHTML = `
      <h4>📖 Acto ${curAct} / 5 • Termómetro: Lealtad ${loyalty}% vs Cizaña ${100 - loyalty}%</h4>
      <p style="margin-top:4px;"><b>${mainMission ? `🎯 ${mainMission.title}` : '🎯 Exploración Libre'}</b></p>
      <p>${mainMission ? mainMission.step : 'Habla con tus compañeros y explora Hermosillo para avanzar la campaña.'}</p>
      <span class="phone-badge" style="background:#ffd166;color:#111;">OBJETIVO PRINCIPAL</span>
    `;
    body.appendChild(actCard);

    const sideMissions = [
      {
        title: `🐰 La Nota Verde de Bodoque (${state.bodoqueTrashFound || 0}/4)`,
        done: Boolean(state.bodoqueDone),
        desc: 'Recoge los 4 barriles contaminantes y repórtalos con Juan Carlos Bodoque en el Huerto.'
      },
      {
        title: '🚀 Proyecto Lunar de Cuvontes & Emperador OVNI',
        done: Boolean(state.moonBossDefeated),
        desc: `Piezas del cohete: ${state.moonPartsSet ? state.moonPartsSet.size : 0}/3. Despega en Noreste (76, -88).`
      },
      {
        title: '⛏️ Túnel Subterráneo de los Hombres Topo',
        done: Boolean(state.moleBossDefeated),
        desc: 'Baja por la alcantarilla del Patio Norte (-8, -48) y vence al Rey Topo.'
      },
      {
        title: '💬 Arco Personal de Alonso (Chavas de 4to + Katia)',
        done: Boolean(state.alonsoGalantBuff && state.katiaConfronted),
        desc: 'Cambia a Alonso (F2), recupera el Aro de Luz y encara a Katia cerca de la Cafetería.'
      },
      {
        title: '🛹 Pro Skater, ☕ Cafetería y 🎱 Billar El 011',
        done: Boolean(state.skateChallengeDone && state.cafeDefenseDone && (state.poolWins || 0) >= 1),
        desc: 'Actividades opcionales para farmear efectivo rumbo a Kameja, Genkidama y Cíclope.'
      }
    ];

    const sideHeader = document.createElement('h4');
    sideHeader.textContent = 'Rutas secretas y actividades opcionales';
    sideHeader.style.cssText = 'margin:12px 2px 6px;color:#cbd5e1;font-size:0.78rem;';
    body.appendChild(sideHeader);

    sideMissions.forEach(mission => {
      const card = document.createElement('div');
      card.className = 'phone-card';
      card.style.borderColor = mission.done ? 'rgba(6,214,160,0.55)' : 'rgba(255,255,255,0.12)';
      card.innerHTML = `
        <h4>${mission.done ? '✅' : '◇'} ${mission.title}</h4>
        <p>${mission.desc}</p>
        <span class="phone-badge" style="background:${mission.done ? '#06d6a0' : '#475569'};color:#111;">${mission.done ? 'COMPLETADA' : 'OPCIONAL'}</span>
      `;
      body.appendChild(card);
    });
  },

  renderEndings(body) {
    const unlocked = getUnlockedEndings();
    const wepCount = state.weapons ? state.weapons.filter(Boolean).length : 1;
    const clues = state.storyClues ? state.storyClues.size : 0;
    const loyalty = (typeof getLoyaltyScore === 'function') ? getLoyaltyScore() : (state.loyaltyScore || 50);

    const endings = [
      {
        id: 1, name: '🛸 Final 1: Amigos de los OVNIs (Pacífico)',
        ready: clues >= 4 && state.bullyDefeated && state.superPower && state.rep >= 90 && loyalty >= 60,
        reqs: [
          ['4 Pistas iniciales', clues >= 4],
          ['Derrotar a Fer', !!state.bullyDefeated],
          ['Núcleo Cósmico (azotea edificio amarillo)', !!state.superPower],
          [`Reputación ≥ 90 (actual: ${state.rep})`, state.rep >= 90],
          [`Lealtad ≥ 60 (actual: ${loyalty})`, loyalty >= 60]
        ],
        launch: () => triggerUfoEnding(true)
      },
      {
        id: 2, name: '👽 Final 2: Guerra contra los OVNIs',
        ready: state.hulkDefeated && wepCount >= 3,
        reqs: [
          ['Curar a Hulk Rudolf', !!state.hulkDefeated],
          [`Desbloquear 3 armas en Tienda B (${wepCount}/3)`, wepCount >= 3]
        ],
        launch: () => triggerUfoEnding(false)
      },
      {
        id: 3, name: '🔥 Final 3: ¡Se Quema la Escuela! (Caos Total)',
        ready: state.pyroKit && state.pranksDone >= 5 && state.carChaseDone && loyalty <= 40,
        reqs: [
          ['Comprar Pirotecnia Clandestina ($300 en Tienda B)', !!state.pyroKit],
          [`5 Travesuras de Román (${state.pranksDone}/5)`, state.pranksDone >= 5],
          ['Completar Fuga en Auto', !!state.carChaseDone],
          [`Cizaña ≥ 60 (lealtad ≤ 40; actual: ${loyalty})`, loyalty <= 40]
        ],
        launch: () => triggerArsonEnding()
      },
      {
        id: 4, name: '💵 Final 4: Reyes del Contrabando',
        ready: state.money >= 1500 && state.cargoSoldTotal >= 6 && state.bullyDefeated && state.poolWins >= 1 && loyalty <= 55,
        reqs: [
          [`Dinero ≥ $1,500 (actual: $${state.money})`, state.money >= 1500],
          [`Vender 6 paquetes clandestinos (${state.cargoSoldTotal}/6)`, state.cargoSoldTotal >= 6],
          ['Derrotar a Fer', !!state.bullyDefeated],
          [`Ganar 1 partida en Billar El 011 (${state.poolWins}/1)`, state.poolWins >= 1],
          [`Lealtad ≤ 55 (actual: ${loyalty})`, loyalty <= 55]
        ],
        launch: () => { state.capoShown = false; triggerCapoEnding(); }
      },
      {
        id: 5, name: '🎉 Final 5: Leyendas Eternas (Verdadero)',
        ready: clues >= 4 && state.bullyDefeated && state.hulkDefeated && state.carChaseDone && state.hellQuestDone && loyalty >= 65,
        reqs: [
          ['4 Pistas iniciales', clues >= 4],
          ['Derrotar a Fer', !!state.bullyDefeated],
          ['Curar a Hulk Rudolf', !!state.hulkDefeated],
          ['Completar Fuga en Auto', !!state.carChaseDone],
          ['Conquistar el Inframundo', !!state.hellQuestDone],
          [`Lealtad ≥ 65 (actual: ${loyalty})`, loyalty >= 65]
        ],
        launch: () => triggerFestivalEnding()
      },
      {
        id: 6, name: '💀 Final 6 (SECRETO): Señores del Juicio y del Glitch',
        ready: state.sansDefeated && state.psychoAlonsoDefeated,
        reqs: [
          ['Derrotar al jefe escondido EL CALACA', !!state.sansDefeated],
          ['Derrotar a ALONSO PSICÓPATA', !!state.psychoAlonsoDefeated]
        ],
        launch: () => triggerJudgementEnding()
      },
      {
        id: 7, name: '👑 Final 7 (PLATINO 100%): Leyenda de Hermosillo',
        ready: clues >= 4 && state.bullyDefeated && state.hulkDefeated && state.electroDefeated && state.carChaseDone && state.hellQuestDone && state.sansDefeated && state.psychoAlonsoDefeated && state.skateChallengeDone && state.cafeDefenseDone,
        reqs: [
          ['Actos I–IV completos', clues >= 4 && state.bullyDefeated && state.hulkDefeated && state.carChaseDone && state.hellQuestDone],
          ['Vencer a Electro Mateo, El Calaca y Alonso Psicópata', state.electroDefeated && state.sansDefeated && state.psychoAlonsoDefeated],
          ['Reto Skate de Mati + Cafetería en Caos', state.skateChallengeDone && state.cafeDefenseDone]
        ],
        launch: () => triggerPlatinumEnding()
      }
    ];

    const hasLunarEnding = Boolean(window.U10 && window.U10.lunarEnding);
    const unlockedCount = unlocked.length + (hasLunarEnding && state.lunarEndingUnlocked && !unlocked.includes(8) ? 1 : 0);

    const header = document.createElement('div');
    header.className = 'phone-card';
    header.style.background = 'rgba(123,30,50,0.42)';
    header.innerHTML = `<h4>🎬 Progreso de Desenlaces: ${unlockedCount} / ${hasLunarEnding ? 8 : 7}</h4><p>Cumple los requisitos de cada ruta y termómetro Lealtad/Cizaña para lanzar su cinemática.</p>`;
    body.appendChild(header);

    endings.forEach(en => {
      const seen = unlocked.includes(en.id);
      const card = document.createElement('div');
      card.className = 'phone-card';
      card.style.borderColor = seen ? '#06d6a0' : (en.ready ? '#ffd166' : 'rgba(255,255,255,0.12)');
      const reqHtml = en.reqs.map(([txt, ok]) => `<div style="font-size:0.72rem;color:${ok ? '#06d6a0' : '#fda4af'};">${ok ? '✅' : '❌'} ${txt}</div>`).join('');
      card.innerHTML = `
        <h4>${seen ? '🏆' : (en.ready ? '✨' : '🔒')} ${en.name}</h4>
        ${reqHtml}
        <div style="margin-top:7px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="phone-badge" style="background:${seen ? '#06d6a0' : (en.ready ? '#ffd166' : '#334155')};color:${seen || en.ready ? '#111' : '#cbd5e1'};">${seen ? 'DESBLOQUEADO' : (en.ready ? 'LISTO PARA VER' : 'BLOQUEADO')}</span>
          ${en.ready ? '<button type="button" class="phone-tp-btn" style="background:linear-gradient(90deg,#ffd166,#ff9f1c);color:#111;">🎬 Lanzar Final</button>' : ''}
        </div>
      `;
      const btn = card.querySelector('.phone-tp-btn');
      if (btn) btn.onclick = () => { this.close(); en.launch(); };
      body.appendChild(card);
    });

    if (hasLunarEnding) {
      const ready = Boolean(state.moonBossDefeated || state.lunarEndingUnlocked);
      const lunarCard = document.createElement('div');
      lunarCard.className = 'phone-card';
      lunarCard.style.borderColor = ready ? '#ffd166' : 'rgba(255,255,255,0.12)';
      lunarCard.innerHTML = `
        <h4>${ready ? '🌕' : '🔒'} Final Secreto 8: Conquistadores Lunares</h4>
        <p>Construye el cohete de Cuvontes, viaja a la Luna y vence al Emperador OVNI Lunar.</p>
        <div style="margin-top:7px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span class="phone-badge" style="background:${ready ? '#ffd166' : '#334155'};color:${ready ? '#111' : '#cbd5e1'};">${ready ? 'LISTO PARA VER' : 'BLOQUEADO'}</span>
          ${ready ? '<button type="button" class="phone-tp-btn" style="background:#ffd166;color:#111;">🎬 Ver Final 8</button>' : ''}
        </div>
      `;
      const btn = lunarCard.querySelector('button');
      if (btn) btn.onclick = () => { this.close(); window.U10.lunarEnding.trigger(); };
      body.appendChild(lunarCard);
    }
  },

  renderInsta(body) {
    const posts = [
      { id: 'p_intro', user: '@guero_sanchez_stream', time: 'Hace 2 min', text: 'Wey qué calor hace hoy en Hermosillo 🥵 y aparte se perdió el Expediente Guinda. ¡Puro chisme rico en el CBTIS 011!' },
      { id: 'p_cyclops', user: '@eugenio_ki_011', time: 'Hace 4 min', text: '🔴 Dicen que en la Tienda (B) metieron unos lentes de cuarzo rubí más destructivos que la Genkidama... te los quitas y borras media cuadra.' },
      { id: 'p_dogs', user: '@don_chema_seguridad', time: 'Hace 5 min', text: 'Aquí bien chill en la caseta con Chilaquil, Mazapán, Solovino y Canela 🐶🐾 pasen a saludarlos.' },
      { id: 'p_bodoque', user: '@jc_bodoque_notaverde', time: 'Hace 7 min', text: '🐰🎥 Grabando La Nota Verde en el CBTIS 011. Necesito ayuda limpiando 4 barriles tóxicos por el plantel.' },
      { id: 'p_cuv', user: '@cuvontes_filosofo', time: 'Hace 9 min', text: 'Me dio flojera subir las piezas de mi cohete lunar... si alguien me ayuda nos lanzamos a la Luna 🚀😴.' }
    ];
    if (state.cyclopsUses > 0) posts.unshift({ id: 'p_cyc_used', user: '@chuy_moreno_news', time: 'AHORA', text: '🔴💥 ¡ALGUIEN SE QUITÓ UNOS LENTES ROJOS EN EL PATIO Y PARTIÓ EL CIELO DE HERMOSILLO EN DOS!!' });
    if (state.moonBossDefeated) posts.unshift({ id: 'p_moon', user: '@cuvontes_filosofo', time: 'AHORA', text: '🌕🚩 Confirmado: ya hay bandera guinda del CBTIS 011 clavada en la Luna.' });
    if (state.moleBossDefeated) posts.unshift({ id: 'p_mole', user: '@octavio_talleres', time: 'AHORA', text: '⛏️ Dejaron de temblar los salones: derrotaron al Rey Topo debajo de la escuela.' });
    if (state.bullyDefeated) posts.unshift({ id: 'p_fer', user: '@chuy_moreno_news', time: 'AHORA', text: '🚨 ÚLTIMA HORA: ¡Acaban de tumbar a Fer en las canchas y terminó llorando frente a toda la prepa! 🥊🔥' });
    if (state.hulkDefeated) posts.unshift({ id: 'p_hulk', user: '@rudolf_oficial', time: 'AHORA', text: 'Banda una disculpa por romper los pilares del Lab 102 convertido en Hulk verde 💚😂 ya regresé normal.' });
    if (state.electroDefeated) posts.unshift({ id: 'p_elec', user: '@octavio_talleres', time: 'AHORA', text: '⚡ ¡REGRESÓ LA LUZ AL CBTIS 011! Acaban de derrotar a Electro Mateo afuera de Talleres.' });
    if (state.carChaseDone) posts.unshift({ id: 'p_car', user: '@mati_skater011', time: 'AHORA', text: '🏎️💨 ACABO DE GRABAR UN V8 GUINDA AVENTANDO VOLANDO A LAS PATRULLAS DE MOTO MOTO FRENTE A PLAZA DILA!!' });
    if (state.hellQuestDone) posts.unshift({ id: 'p_hell', user: '@satan_calculo', time: 'AHORA', text: '🔥 Me dejaron sin chamba en el Inframundo y vencieron al Señor Demonio. Mis respetos.' });
    if (state.psychoAlonsoDefeated) posts.unshift({ id: 'p_psy', user: '@alonso_pcgamer', time: 'AHORA', text: 'Bro perdón por el Pantallazo Azul 💀💻 llevaba 72 horas sin dormir y se cayó el Wi-Fi en mi promo.' });
    if (state.sansDefeated) posts.unshift({ id: 'p_sans', user: '@el_calaca_011', time: 'AHORA', text: '💀 jeje buen tiro compa. me voy por unos tacos de asada. cuida ese blaster óseo (tecla U).' });

    posts.forEach(p => {
      const liked = this.likedPosts.has(p.id);
      const card = document.createElement('div');
      card.className = 'phone-card';
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <b style="color:#ff4d8d;font-size:0.78rem;">${p.user}</b>
          <span style="font-size:0.65rem;color:#94a3b8;">${p.time}</span>
        </div>
        <p style="color:#f1f5f9;">${p.text}</p>
        <button type="button" class="phone-tp-btn" style="background:${liked ? '#ff4d8d' : 'rgba(255,255,255,0.12)'};color:#fff;margin-top:6px;">
          ${liked ? '❤️ Te gusta (142)' : '🤍 Dar Like (141)'}
        </button>
      `;
      card.querySelector('button').onclick = () => {
        if (this.likedPosts.has(p.id)) this.likedPosts.delete(p.id);
        else { this.likedPosts.add(p.id); if (typeof audio !== 'undefined' && audio.playClick) audio.playClick(); }
        this.render();
      };
      body.appendChild(card);
    });
  },

  renderAchievements(body) {
    if (!body) return;
    body.innerHTML = '';
    const top = document.createElement('div');
    top.className = 'phone-card';
    top.style.background = 'rgba(255,209,102,0.14)';
    top.innerHTML = `<h4>🏆 Logros de Hermosillo: ${achSys.unlocked.size} / ${ACH_CATALOG.length}</h4><p>Completa los 14 trofeos del CBTIS 011.</p>`;
    body.appendChild(top);

    ACH_CATALOG.forEach(a => {
      const ok = achSys.unlocked.has(a.id);
      const card = document.createElement('div');
      card.className = 'phone-card';
      card.style.opacity = ok ? '1' : '0.62';
      card.style.borderColor = ok ? '#ffd166' : 'rgba(255,255,255,0.1)';
      card.innerHTML = `<h4>${ok ? a.icon : '🔒'} ${a.title}</h4><p>${a.desc}</p>`;
      body.appendChild(card);
    });
  }
};
window.phone011 = phone011;

// ==================== 15. ALTAVOZ ESCOLAR (PA v8 COMPACTO) + INTERCEPTOR DE KEYH ====================
const paSystem = {
  timer: 42,
  bannerTimer: null,
  idx: 0,
  started: false,
  lines: [
    'DIRECCIÓN CBTIS 011: Se les recuerda no correr en los pasillos guindas... ni hacer Kickflips frente al Profe Elodio.',
    'PREFECTURA MOTO MOTO: Alumno sorprendido traficando tareas de Cálculo será reportado de inmediato.',
    'TALLERES DE ESPECIALIDAD: Precaución de alto voltaje en el patio noreste — Electro Mateo anda suelto.',
    'CLIMA HERMOSILLO: Sensación térmica de 44°C en el patio. Hidrátense en Plaza Dila o en la Cafetería.',
    'RUMOR DEL PLANTEL: En Patio Norte apareció un Altar del Juicio custodiado por un esqueleto con sudadera azul...',
    'AVISO DE CÓMPUTO: Por favor NO desconecten el Wi-Fi mientras Alonso esté en partida de ascenso.',
    'CASETA DE ENTRADA: Don Chema informa que Chilaquil, Mazapán, Solovino y Canela aceptan caricias.'
  ],

  hide() {
    clearTimeout(this.bannerTimer);
    const el = document.getElementById('pa-banner');
    if (el) {
      el.classList.remove('pa-visible');
      el.style.display = 'none';
    }
  },

  announce(msg) {
    if (typeof cine !== 'undefined' && cine && cine.active) return;
    if (typeof isDialogueOpen !== 'undefined' && isDialogueOpen) return;
    const el = document.getElementById('pa-banner');
    const txt = document.getElementById('pa-banner-txt');
    if (!el || !txt) return;
    txt.textContent = String(msg || '');
    el.style.display = 'flex';
    el.classList.add('pa-visible');
    if (typeof audio !== 'undefined' && audio.playPAStatic) audio.playPAStatic();
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => this.hide(), 5600);
  },

  startLoop() {
    if (this.started) return;
    this.started = true;
    setInterval(() => {
      if (typeof state === 'undefined' || !state.started || isDialogueOpen || (typeof cine !== 'undefined' && cine.active)) {
        this.hide();
        return;
      }
      if (state.inHell || state.inMoon || state.inTunnel || state.inMoleTunnel || state.inCar) {
        this.hide();
        return;
      }
      const bossHud = document.getElementById('boss-hud');
      if (bossHud && bossHud.classList.contains('active')) {
        this.hide();
        return;
      }
      achSys.scanState();
      this.timer -= 5;
      if (this.timer <= 0) {
        this.timer = 58 + Math.random() * 26;
        this.announce(this.lines[this.idx % this.lines.length]);
        this.idx++;
      }
    }, 5000);
  }
};

(function bindCyclopsKeyPriority() {
  if (typeof window === 'undefined' || window._v8CyclopsKeyPriorityBound) return;
  window._v8CyclopsKeyPriorityBound = true;
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && isDialogueOpen) {
      closeDialogue();
      return;
    }
    if (e.code !== 'KeyH') return;
    if (typeof state === 'undefined' || !state.started || !state.cyclopsOwned) return;
    if (isDialogueOpen || (typeof cine !== 'undefined' && cine && cine.active) || state.inCar) return;
    const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (window.cyclopsSys) window.cyclopsSys.cast();
  }, true);
})();
// ==================== FIN PARTE 5 DE 6 DE JS/CINEMATICAS.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/CINEMATICAS.JS (EDICIÓN UNIFICADA v8) — PARTE 6A (MENSAJE 1 DE 2)
// =================================================================================================
// Incluye:
// [16] Blindaje Anti-Script-Error (CBTIS_SAFE, auto-protección de bucle y arreglo de tags por distancia)
// [17] Cíclope PEAK v3 (100% ROJO PURO • NO RECTO: 8 chorros + 14 látigos saliéndose a los lados
//      • Referencia musical "California" — Los Vaguens al quitarse los lentes • Trinchera 95m)
// =================================================================================================

(function initCinematicsPart6A() {
  'use strict';

  // ==================== 16. BLINDAJE ANTI-SCRIPT-ERROR Y DIAGNÓSTICO REAL ====================
  const errorLog = (window.CBTIS_ERROR_LOG = window.CBTIS_ERROR_LOG || []);

  function recordRuntimeError(tag, err) {
    const msg = err && err.message ? err.message : String(err || 'Error desconocido');
    const stack = err && err.stack ? String(err.stack).split('\n').slice(0, 4).join(' | ') : '';
    errorLog.unshift({
      ts: new Date().toLocaleTimeString('es-MX', { hour12: false }),
      tag: String(tag || 'runtime'),
      msg,
      stack
    });
    if (errorLog.length > 40) errorLog.pop();
    if (typeof console !== 'undefined' && console.warn) {
      console.warn(`[CBTIS-SAFE:${tag}]`, msg, stack);
    }
  }

  window.CBTIS_SAFE = function (tag, fn, fallback = null) {
    try {
      return fn();
    } catch (err) {
      recordRuntimeError(tag, err);
      return fallback;
    }
  };

  function safeDispose3D(root) {
    if (!root) return;
    try {
      if (typeof _disposeCineNode === 'function') {
        _disposeCineNode(root);
        return;
      }
      root.traverse(ch => {
        if (ch.userData && ch.userData.sharedAsset) return;
        if (ch.geometry && typeof ch.geometry.dispose === 'function') ch.geometry.dispose();
        if (ch.material) {
          if (Array.isArray(ch.material)) {
            ch.material.forEach(m => { if (m && typeof m.dispose === 'function') m.dispose(); });
          } else if (typeof ch.material.dispose === 'function') {
            ch.material.dispose();
          }
        }
      });
    } catch (_) {}
  }

  // Ocultar el toast opaco "Script error." si no trae información útil y registrar la causa real
  (function guardRuntimeToast() {
    if (window._v8ErrorToastGuarded) return;
    window._v8ErrorToastGuarded = true;
    window.addEventListener('error', (ev) => {
      if (!ev) return;
      const msg = String(ev.message || '');
      if (msg === 'Script error.' || msg === 'Script error') {
        recordRuntimeError('window.onerror', 'Script error (cross-file en file://). Revisa la consola F12 o el diagnóstico en la bóveda papaya.');
        setTimeout(() => {
          const toast = document.getElementById('runtime-error-toast');
          if (toast && toast.textContent && toast.textContent.includes('Script error')) {
            toast.style.display = 'none';
            toast.classList.remove('active', 'show', 'open');
          }
        }, 0);
      } else if (msg) {
        recordRuntimeError('window.onerror', msg);
      }
    }, true);
  })();

  // Parche seguro para patchRuntimeVisualBugsV8: evita ocultar etiquetas de forma permanente al alejarte
  if (typeof window.patchRuntimeVisualBugsV8 === 'function' && !window.patchRuntimeVisualBugsV8._v8TagRestore) {
    const _origPatch = window.patchRuntimeVisualBugsV8;
    window.patchRuntimeVisualBugsV8 = function () {
      window.CBTIS_SAFE('patchVisuals', () => {
        // Restaurar tags previamente ocultados solo por distancia antes de reevaluar
        if (typeof camera !== 'undefined' && camera && typeof npcs !== 'undefined' && Array.isArray(npcs)) {
          const wp = new THREE.Vector3();
          for (let i = 0; i < npcs.length; i++) {
            const n = npcs[i];
            if (!n || !n.tag || !n.tag.isMesh) continue;
            if (n.tag.userData && n.tag.userData._v8FarHidden) {
              n.tag.getWorldPosition(wp);
              if (wp.distanceTo(camera.position) < 44) {
                n.tag.visible = true;
                n.tag.userData._v8FarHidden = false;
              }
            }
          }
        }

        _origPatch();

        // Marcar los tags que quedaron ocultos por distancia (>48m) para que reaparezcan al acercarte
        if (typeof camera !== 'undefined' && camera && typeof npcs !== 'undefined' && Array.isArray(npcs)) {
          const wp = new THREE.Vector3();
          for (let i = 0; i < npcs.length; i++) {
            const n = npcs[i];
            if (!n || !n.tag || !n.tag.isMesh) continue;
            if (!n.tag.visible) {
              n.tag.getWorldPosition(wp);
              if (wp.distanceTo(camera.position) > 47.5) {
                n.tag.userData = n.tag.userData || {};
                n.tag.userData._v8FarHidden = true;
              }
            }
          }
        }
      });
    };
    window.patchRuntimeVisualBugsV8._v8TagRestore = true;
  }

  // ==================== 17. CÍCLOPE PEAK v3 (ROJO PURO + DESBORDES LATERALES + "CALIFORNIA") ====================
  const cyclopsPeakUpgrade = {
    installed: false,
    scorchTrails: [],
    _styleInjected: false,

    install() {
      if (this.installed || !window.cyclopsSys) return;
      this.installed = true;

      // 1) CSS rojo carmesí puro (cero rosa/fucsia) + tarjeta musical de "California"
      if (!this._styleInjected && !document.getElementById('cyclops-peak-v3-css')) {
        this._styleInjected = true;
        const st = document.createElement('style');
        st.id = 'cyclops-peak-v3-css';
        st.textContent = `
          @keyframes cyclopsPureRedShake {
            0%, 100% { filter: contrast(1.25) saturate(1.62) drop-shadow(0 0 0 rgba(255,0,0,0)); }
            25% { filter: contrast(1.36) saturate(1.85) drop-shadow(-4px 0 0 rgba(255,0,0,0.82)); }
            75% { filter: contrast(1.32) saturate(1.75) drop-shadow(4px 0 0 rgba(210,0,0,0.82)); }
          }
          body.cyclops-active #cine-vignette {
            background: radial-gradient(circle, rgba(255,0,0,0.08) 28%, rgba(120,0,0,0.93) 100%) !important;
            opacity: 1 !important;
          }
          body.cyclops-blast-peak #game-container canvas:first-of-type {
            animation: cyclopsPureRedShake 0.12s infinite !important;
          }
          #btn-cyclops-cast {
            background: linear-gradient(135deg, #520000, #c40000, #ff1100) !important;
            border-color: #ffd166 !important;
            box-shadow: 0 0 28px rgba(255, 0, 0, 0.94), 0 0 54px rgba(170, 0, 0, 0.58) !important;
          }
          #cyclops-song-badge {
            position: fixed;
            top: 16.5vh;
            left: 50%;
            transform: translateX(-50%);
            z-index: 68;
            display: none;
            align-items: center;
            gap: 9px;
            padding: 7px 18px;
            border-radius: 999px;
            background: rgba(24, 3, 3, 0.94);
            border: 1.5px solid #ff1e00;
            color: #ffd166;
            font-family: 'Fredoka', sans-serif;
            font-size: 0.8rem;
            font-weight: 900;
            letter-spacing: 0.6px;
            box-shadow: 0 0 26px rgba(255, 0, 0, 0.62);
            pointer-events: none;
          }
        `;
        document.head.appendChild(st);
      }

      if (!document.getElementById('cyclops-song-badge')) {
        const sb = document.createElement('div');
        sb.id = 'cyclops-song-badge';
        sb.innerHTML = '<span>🎸</span><span>♪ "California" — Los Vaguens ♪</span>';
        (document.getElementById('game-container') || document.body).appendChild(sb);
      }

      // 2) Audio procedural: riff estilo "California" (Los Vaguens) al quitar los lentes + rugido rojo
      if (typeof audio !== 'undefined' && audio) {
        audio.playCaliforniaVaguensRiff = function () {
          if (typeof this.init === 'function') this.init();
          // Guitarra indie/surf soleada (arpegio melódico estilo "California")
          const lead = [
            [523.25, 0.00, 0.17], // C5
            [659.25, 0.16, 0.17], // E5
            [783.99, 0.32, 0.24], // G5
            [880.00, 0.55, 0.22], // A5
            [783.99, 0.77, 0.25], // G5
            [659.25, 1.01, 0.23], // E5
            [587.33, 1.24, 0.21], // D5
            [659.25, 1.45, 0.45]  // E5 sostenido
          ];
          lead.forEach(([hz, dly, dur]) => {
            this.tone(hz, hz * 1.007, dur, 'triangle', 0.095, dly, 'sfx', { priority: true });
            this.tone(hz * 2, hz * 2.004, dur * 0.65, 'sine', 0.030, dly + 0.012, 'sfx');
          });
          // Bajo cálido marcando el pulso
          const bass = [
            [130.81, 0.00, 0.48],
            [164.81, 0.48, 0.46],
            [174.61, 0.96, 0.46],
            [196.00, 1.44, 0.46]
          ];
          bass.forEach(([hz, dly, dur]) => {
            this.tone(hz, hz, dur, 'sawtooth', 0.058, dly, 'sfx', { priority: true });
          });
          // Percusión ligera
          if (typeof this.noiseBurst === 'function') {
            this.noiseBurst(0.07, 3200, 2.2, 0.038, 0.32, 'sfx', 'highpass', 1800, 'white');
            this.noiseBurst(0.08, 3000, 2.0, 0.042, 0.96, 'sfx', 'highpass', 1600, 'white');
            this.noiseBurst(0.14, 2300, 1.6, 0.060, 1.44, 'sfx', 'bandpass', 900, 'white');
          }
        };

        audio.playCyclopsVisorOff = function () {
          if (typeof this.init === 'function') this.init();
          this.tone(1760, 460, 0.09, 'square', 0.095, 0, 'sfx', { priority: true });
          this.tone(2520, 960, 0.12, 'triangle', 0.075, 0.02, 'sfx', { priority: true });
          if (typeof this.playCaliforniaVaguensRiff === 'function') this.playCaliforniaVaguensRiff();
        };

        audio.playCyclopsBlast = function () {
          if (typeof this.init === 'function') this.init();
          if (typeof this.playAnimeVowel === 'function') {
            this.playAnimeVowel('A', 295, 2.25, 0.0, 0.21, { pitchEnd: 235 });
            this.playAnimeVowel('O', 140, 2.35, 0.04, 0.18, { vowelEnd: 'A', pitchEnd: 102 });
          }
          this.tone(82, 24, 3.8, 'sawtooth', 0.21, 0, 'sfx', { priority: true });
          this.tone(164, 48, 3.6, 'square', 0.14, 0.02, 'sfx', { priority: true });
          this.tone(41, 18, 3.9, 'sine', 0.23, 0.0, 'sfx', { priority: true });
          this.tone(760, 180, 3.1, 'sawtooth', 0.095, 0.05, 'sfx', { priority: true });
          if (typeof this.noiseBurst === 'function') {
            this.noiseBurst(3.7, 940, 0.65, 0.25, 0, 'sfx', 'bandpass', 150, 'brown');
            this.noiseBurst(3.2, 1850, 1.1, 0.13, 0.10, 'sfx', 'bandpass', 360, 'white');
          }
        };
      }

      // 3) Reemplazo total de buildVisuals(): 100% ROJO PURO + ABANICO + 8 CHORROS + 14 LÁTIGOS LATERALES
      window.cyclopsSys.buildVisuals = function (dirVec) {
        this.cleanupFX(true);
        if (typeof scene === 'undefined' || typeof player === 'undefined' || !player || !player.mesh) return;

        // A) Visor de cuarzo rubí con fugas rojas por los costados
        const visorG = this._buildVisorGroup();
        visorG.position.set(0, 0.05, 0.29);
        const glint = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.18, 0),
          new THREE.MeshBasicMaterial({ color: 0xff1e00, transparent: true, opacity: 0.95 })
        );
        glint.position.set(0.32, 0.04, 0.08);
        visorG.add(glint);

        const visorLeaks = [];
        [-1, 1].forEach(side => {
          for (let k = 0; k < 3; k++) {
            const fl = new THREE.Mesh(
              new THREE.ConeGeometry(0.10 + k * 0.045, 0.95 + k * 0.45, 7, 1, true),
              new THREE.MeshBasicMaterial({
                color: k === 0 ? 0xff3b00 : 0xff0000,
                transparent: true, opacity: 0.84 - k * 0.12,
                side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
              })
            );
            fl.rotation.z = side * (Math.PI / 2 - 0.22 + k * 0.22);
            fl.position.set(side * (0.48 + k * 0.15), 0.04 + (k - 1) * 0.11, 0.06);
            visorG.add(fl);
            visorLeaks.push({ mesh: fl, side, idx: k });
          }
        });
        if (player.mesh.headG) player.mesh.headG.add(visorG);

        // B) Ojos rojo puro + plumas laterales de energía saliendo hacia afuera del rostro (X-Men '97)
        const eyesG = new THREE.Group();
        const redEyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const hotEyeMat = new THREE.MeshBasicMaterial({ color: 0xff5500 });
        [-0.12, 0.12].forEach(ex => {
          const eOut = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), redEyeMat);
          eOut.scale.set(1.4, 0.72, 0.72);
          eOut.position.set(ex, 0.05, 0.295);
          const eCore = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 6), hotEyeMat);
          eCore.position.set(ex, 0.05, 0.342);
          eyesG.add(eOut, eCore);
        });

        const faceSideFlares = [];
        [-1, 1].forEach(side => {
          for (let f = 0; f < 4; f++) {
            const plume = new THREE.Mesh(
              new THREE.ConeGeometry(0.20 + f * 0.08, 2.3 + f * 0.7, 8, 1, true),
              new THREE.MeshBasicMaterial({
                color: f === 0 ? 0xff2200 : (f === 1 ? 0xd90000 : 0x990000),
                transparent: true, opacity: 0.80 - f * 0.12,
                side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
              })
            );
            plume.rotation.z = side * (Math.PI / 2 - 0.28 + f * 0.20);
            plume.rotation.y = -side * (0.26 + f * 0.11);
            plume.position.set(side * (1.15 + f * 0.34), 0.06 + (f - 1.5) * 0.16, 0.24);
            eyesG.add(plume);
            faceSideFlares.push({ mesh: plume, side, f });
          }
        });

        const eyeLight = new THREE.PointLight(0xff0000, 0.0, 34);
        eyeLight.position.set(0, 0.1, 0.9);
        eyesG.add(eyeLight);
        eyesG.visible = false;
        if (player.mesh.headG) player.mesh.headG.add(eyesG);

        // C) RAYO ÓPTICO ROJO EN ABANICO CON DESBORDES LATERALES (95 m)
        const beamG = new THREE.Group();
        const len = this.BEAM_LENGTH || 95;

        // 1) Rayos gemelos saliendo directo de cada ojo
        const twinG = new THREE.Group();
        [-0.14, 0.14].forEach(ox => {
          const tCore = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.62, 10.5, 10),
            new THREE.MeshBasicMaterial({ color: 0xff4800 })
          );
          tCore.rotation.x = Math.PI / 2;
          tCore.position.set(ox, 0, 5.2);
          const tRed = new THREE.Mesh(
            new THREE.CylinderGeometry(0.18, 1.18, 10.5, 12, 1, true),
            new THREE.MeshBasicMaterial({
              color: 0xff0000, transparent: true, opacity: 0.90,
              side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
            })
          );
          tRed.rotation.x = Math.PI / 2;
          tRed.position.set(ox, 0, 5.2);
          twinG.add(tCore, tRed);
        });
        beamG.add(twinG);

        // 2) Núcleo central ardiente + manto rojo puro + corona carmesí externa (cono expansivo)
        const bHotCore = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 3.6, len, 18),
          new THREE.MeshBasicMaterial({ color: 0xff3600 })
        );
        bHotCore.rotation.x = Math.PI / 2;
        bHotCore.position.z = len * 0.5 + 0.35;

        const bRedMain = new THREE.Mesh(
          new THREE.CylinderGeometry(0.85, 9.2, len, 22, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0xff0000, transparent: true, opacity: 0.90,
            side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
          })
        );
        bRedMain.rotation.x = Math.PI / 2;
        bRedMain.position.z = len * 0.5 + 0.35;

        const bCrimsonOuter = new THREE.Mesh(
          new THREE.CylinderGeometry(1.5, 14.2, len, 20, 1, true),
          new THREE.MeshBasicMaterial({
            color: 0x990000, transparent: true, opacity: 0.50,
            side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
          })
        );
        bCrimsonOuter.rotation.x = Math.PI / 2;
        bCrimsonOuter.position.z = len * 0.5 + 0.35;

        // 3) 8 CHORROS LATERALES Y DIAGONALES DIVERGENTES (el rayo se sale hacia los lados)
        const sideBeams = [];
        const sideSpecs = [
          { yaw: -0.14, pitch:  0.03, r1: 0.38, r2: 5.2, l: len * 0.85, col: 0xff0000, op: 0.66 },
          { yaw:  0.14, pitch: -0.02, r1: 0.38, r2: 5.2, l: len * 0.85, col: 0xff0000, op: 0.66 },
          { yaw: -0.26, pitch:  0.06, r1: 0.30, r2: 4.5, l: len * 0.60, col: 0xd80000, op: 0.54 },
          { yaw:  0.26, pitch: -0.05, r1: 0.30, r2: 4.5, l: len * 0.60, col: 0xd80000, op: 0.54 },
          { yaw: -0.40, pitch:  0.10, r1: 0.24, r2: 3.4, l: len * 0.36, col: 0xff1e00, op: 0.58 },
          { yaw:  0.40, pitch:  0.09, r1: 0.24, r2: 3.4, l: len * 0.36, col: 0xff1e00, op: 0.58 },
          { yaw: -0.56, pitch: -0.04, r1: 0.18, r2: 2.3, l: len * 0.18, col: 0xff3b00, op: 0.60 },
          { yaw:  0.56, pitch:  0.04, r1: 0.18, r2: 2.3, l: len * 0.18, col: 0xff3b00, op: 0.60 }
        ];
        sideSpecs.forEach((sp, idx) => {
          const pivot = new THREE.Group();
          pivot.position.set(0, 0, 0.45);
          pivot.rotation.set(sp.pitch, sp.yaw, 0);
          const cone = new THREE.Mesh(
            new THREE.CylinderGeometry(sp.r1, sp.r2, sp.l, 12, 1, true),
            new THREE.MeshBasicMaterial({
              color: sp.col, transparent: true, opacity: sp.op,
              side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
            })
          );
          cone.rotation.x = Math.PI / 2;
          cone.position.z = sp.l * 0.5;
          pivot.add(cone);
          beamG.add(pivot);
          sideBeams.push({ pivot, cone, baseYaw: sp.yaw, basePitch: sp.pitch, idx });
        });

        // 4) 14 LÁTIGOS IRREGULARES DE ENERGÍA ROJA DESBORDANDO POR LOS COSTADOS
        const sideTendrils = [];
        for (let tIdx = 0; tIdx < 14; tIdx++) {
          const side = tIdx % 2 === 0 ? -1 : 1;
          const reach = 24 + (tIdx % 6) * 12;
          const pts = [];
          for (let s = 0; s <= 12; s++) {
            const f = s / 12;
            const z = 0.8 + f * reach;
            const flareX = side * (0.45 + Math.pow(f, 1.25) * (6.0 + (tIdx % 5) * 2.5));
            const flareY = Math.sin(f * 8 + tIdx) * (0.4 + f * 2.4);
            pts.push(new THREE.Vector3(flareX, flareY, z));
          }
          const geo = new THREE.BufferGeometry().setFromPoints(pts);
          const line = new THREE.Line(
            geo,
            new THREE.LineBasicMaterial({
              color: tIdx % 3 === 0 ? 0xff4400 : 0xff0000,
              transparent: true, opacity: 0.94
            })
          );
          beamG.add(line);
          sideTendrils.push({ line, geo, side, tIdx, reach });
        }

        // 5) Fogonazo frontal + 12 anillos concusivos rojos + hélice externa + PointLight roja
        const eyeFlare = new THREE.Mesh(
          new THREE.SphereGeometry(2.5, 16, 14),
          new THREE.MeshBasicMaterial({
            color: 0xff0000, transparent: true, opacity: 0.92,
            blending: THREE.AdditiveBlending, depthWrite: false
          })
        );
        eyeFlare.position.z = 0.55;

        const beamLight = new THREE.PointLight(0xff0000, 9.5, 72);
        beamLight.position.set(0, 0.5, 16);

        const shockRings = [];
        for (let i = 0; i < 12; i++) {
          const sr = new THREE.Mesh(
            new THREE.TorusGeometry(2.2 + (i / 11) * 8.4, 0.26, 8, 26),
            new THREE.MeshBasicMaterial({
              color: i % 2 === 0 ? 0xff1e00 : 0xb80000,
              transparent: true, opacity: 0.90
            })
          );
          sr.position.z = 2.4 + i * 7.6;
          beamG.add(sr);
          shockRings.push(sr);
        }

        const helixG = new THREE.Group();
        const hMat = new THREE.MeshBasicMaterial({ color: 0xff1500 });
        const hGeo = new THREE.OctahedronGeometry(0.55, 0);
        for (let k = 0; k < 28; k++) {
          const z = 3.0 + k * 3.1;
          const a = k * 0.65;
          const rad = 1.9 + (k / 28) * 7.6;
          const s1 = new THREE.Mesh(hGeo, hMat);
          s1.position.set(Math.cos(a) * rad, Math.sin(a) * rad, z);
          const s2 = new THREE.Mesh(hGeo, hMat);
          s2.position.set(Math.cos(a + Math.PI) * rad, Math.sin(a + Math.PI) * rad, z);
          helixG.add(s1, s2);
        }

        beamG.add(bHotCore, bRedMain, bCrimsonOuter, eyeFlare, beamLight, helixG);
        beamG.visible = false;
        scene.add(beamG);

        // D) Aura roja en el suelo
        const auraG = new THREE.Group();
        const aRing = new THREE.Mesh(
          new THREE.RingGeometry(1.4, 4.4, 32),
          new THREE.MeshBasicMaterial({ color: 0xff0000, transparent: true, opacity: 0.84, side: THREE.DoubleSide })
        );
        aRing.rotation.x = -Math.PI / 2;
        aRing.position.y = 0.14;
        auraG.add(aRing);
        auraG.position.copy(player.pos);
        scene.add(auraG);

        this.stateObj = {
          visorG,
          visorGlint: glint,
          visorLeaks,
          visorDetached: false,
          visorVel: new THREE.Vector3(),
          visorStartWorld: new THREE.Vector3(),
          eyesG,
          faceSideFlares,
          eyeLight,
          beamG,
          sideBeams,
          sideTendrils,
          beamLight,
          shockRings,
          helixG,
          auraG,
          dir: dirVec.clone().normalize(),
          origin: player.pos.clone(),
          dmgDone: false,
          _scorchSpawned: false,
          _wave2Fired: false,
          _wave3Fired: false
        };
      };

      // 4) Duración 8.4s para dar aire al momento "California" de Los Vaguens al quitarse los lentes
      window.cyclopsSys.cast = function () {
        this.ensureState();
        if (typeof state === 'undefined' || !state.started || state.inCar) return;
        if ((typeof isDialogueOpen !== 'undefined' && isDialogueOpen) || (typeof cine !== 'undefined' && cine && cine.active)) return;
        if (!state.cyclopsOwned) {
          if (typeof showToast === 'function') {
            showToast(`🔒 Compra la Visión Óptica de Cíclope en la Tienda (B) por $${this.BASE_PRICE.toLocaleString()}.`, '#ff1e00');
          }
          return;
        }

        const tgt = (typeof getActiveCombatTarget === 'function') ? getActiveCombatTarget() : null;
        if (tgt && tgt.pos) {
          const toT = tgt.pos.clone().sub(player.pos);
          if (Math.hypot(toT.x, toT.z) > 0.2) player.rotY = Math.atan2(toT.x, toT.z);
        }
        const dirVec = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();

        state.cyclopsOwned = false;
        state.cyclopsActive = true;
        state.cyclopsUses = (state.cyclopsUses || 0) + 1;
        this.refreshBtn();
        this.buildVisuals(dirVec);

        const onFinish = () => {
          if (this.stateObj && !this.stateObj.dmgDone) this.applyDamage();
          this.cleanupFX(false);
          const sb = document.getElementById('cyclops-song-badge');
          if (sb) sb.style.display = 'none';
          if (document && document.body) document.body.classList.remove('cyclops-active', 'cyclops-blast-peak');
          if (typeof showToast === 'function') {
            showToast('🔴 Visión Óptica consumida. Puedes volver a comprarla en la Tienda (B) por $3,500.', '#ffd166');
          }
          if (typeof updateHUD === 'function') updateHUD();
        };

        if (typeof startCinematic === 'function') {
          startCinematic('v8_cyclops_blast', 8.4, '🔴 VISIÓN ÓPTICA: ¡SIN LENTES!', onFinish, 'CÍCLOPE X-MEN • ♪ CALIFORNIA ♪');
        } else {
          this.applyDamage();
          onFinish();
        }
      };

      const _origClean = window.cyclopsSys.cleanupFX.bind(window.cyclopsSys);
      window.cyclopsSys.cleanupFX = function (keepFlag = false) {
        const sb = document.getElementById('cyclops-song-badge');
        if (sb) sb.style.display = 'none';
        if (document && document.body) document.body.classList.remove('cyclops-blast-peak');
        return _origClean(keepFlag);
      };

      // 5) Interceptar updateCinematic para ejecutar la secuencia PEAK v3 en bloque seguro
      const _prevUpdate = window.updateCinematicV3 || window.updateCinematic;
      if (typeof _prevUpdate === 'function' && !_prevUpdate._cyclopsPeakV3) {
        const wrapped = function (dt) {
          if (typeof cine !== 'undefined' && cine && cine.active && cine.type === 'v8_cyclops_blast') {
            window.CBTIS_SAFE('cyclopsCine', () => cyclopsPeakUpgrade.stepCyclopsCinematic(dt));
            return;
          }
          if (document && document.body) document.body.classList.remove('cyclops-blast-peak');
          return window.CBTIS_SAFE('updateCinematic', () => _prevUpdate(dt));
        };
        wrapped._cyclopsPeakV3 = true;
        window.updateCinematicV3 = window.updateCinematic = wrapped;
      }
    },

    stepCyclopsCinematic(dt) {
      cine.t += dt;
      if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
      const so = window.cyclopsSys ? window.cyclopsSys.stateObj : null;
      if (!so) { endCinematic(); return; }

      const px = player.pos.x, py = player.pos.y, pz = player.pos.z;
      const fwd = so.dir;
      const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
      const heroId = (typeof state !== 'undefined' && state.charId) ? state.charId : 0;
      const heroProf = (typeof getSquadProfile === 'function') ? getSquadProfile(heroId) : null;
      const heroName = (typeof SQUAD !== 'undefined' && SQUAD[heroId]) ? SQUAD[heroId].name : 'Héroe';
      const songBadge = document.getElementById('cyclops-song-badge');

      so.auraG.position.set(px, py, pz);
      so.auraG.rotation.y += dt * 6.0;

      // ACTO 1 (0.0s – 1.75s): Fugas rojas por los bordes del visor antes de quitárselo
      if (cine.t < 1.75) {
        const k = cineEase(cine.t / 1.75);
        document.body.classList.remove('cyclops-blast-peak');
        if (songBadge) songBadge.style.display = 'none';

        cineCue('cyc3_charge', 0.06, () => {
          if (typeof audio !== 'undefined' && audio.playCyclopsCharge) audio.playCyclopsCharge();
          if (typeof audio !== 'undefined' && audio.playHeartbeat) audio.playHeartbeat();
        });
        cineCue('cyc3_r1', 0.90, () => {
          if (typeof shakeTimer !== 'undefined') shakeTimer = 0.28;
          spawnCineRing(px, py + 0.35, pz, 0xff0000, 15, 19);
        });

        if (player.mesh) {
          player.mesh.root.rotation.y = player.rotY;
          player.mesh.upper.rotation.set(0.08, -0.18 * k, 0);
          if (player.mesh.headG) player.mesh.headG.rotation.set(-0.04, 0.14 * k, 0);
          player.mesh.rightArm.rotation.set(-1.95 * k, 0.2 * k, -0.22 * k);
          player.mesh.leftArm.rotation.set(-0.35 * k, 0, -0.25 * k);
        }

        if (so.visorLeaks) {
          so.visorLeaks.forEach(l => {
            const s = 0.4 + k * 1.4 + Math.sin(cine.t * 44 + l.idx) * 0.24;
            l.mesh.scale.set(s, s, s);
          });
        }
        if (so.visorGlint) {
          so.visorGlint.rotation.z += dt * 15;
          so.visorGlint.scale.setScalar(0.8 + k * 0.6 + Math.sin(cine.t * 36) * 0.3);
        }
        if (cine.t > 0.55 && Math.random() < 0.32 && typeof spawnLightningArc3D === 'function') {
          const p1 = new THREE.Vector3(px + (Math.random() - 0.5) * 0.7, py + 1.9, pz + (Math.random() - 0.5) * 0.7);
          const p2 = p1.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.6, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 2.6));
          spawnLightningArc3D(p1, p2, 0xff0000, 0.16, 0.35);
        }

        const camPos = player.pos.clone()
          .addScaledVector(fwd, cineLerp(6.2, 2.8, k))
          .addScaledVector(right, cineLerp(3.2, 1.2, k))
          .add(new THREE.Vector3(0, cineLerp(2.4, 1.95, k), 0));
        cineSetCam(camPos.x, camPos.y, camPos.z, px, py + 1.88, pz, cineLerp(54, 34, k), -0.04, 0.02);
        setCineSubtitle(`🔴 La energía roja empieza a salirse por los costados del visor de ${heroName}...`, `${heroName} • Visor Rubí`, CINE_PROFILES.cyclops);
      }

      // ACTO 2 (1.75s – 3.60s): ¡SE QUITA LOS LENTES + REFERENCIA A "CALIFORNIA" DE LOS VAGUENS!
      else if (cine.t < 3.60) {
        const k = cineEase((cine.t - 1.75) / 1.85);
        document.body.classList.remove('cyclops-blast-peak');
        cineCut('cyc3_visor', 1.76, '#ff0000', 0.45);
        cineCue('cyc3_california', 1.80, () => {
          if (typeof audio !== 'undefined' && audio.playCyclopsVisorOff) audio.playCyclopsVisorOff();
          window.cyclopsSys.detachVisorIntoAir(right);
          so.eyesG.visible = true;
          if (songBadge) songBadge.style.display = 'inline-flex';
          if (typeof shakeTimer !== 'undefined') shakeTimer = 0.5;
          spawnCineRing(px, py + 1.9, pz, 0xff0000, 14, 18);
        });

        if (player.mesh) {
          player.mesh.upper.rotation.set(-0.08 * k, 0, 0);
          if (player.mesh.headG) player.mesh.headG.rotation.set(-0.08, 0, 0);
          player.mesh.rightArm.rotation.set(-1.35 + k * 0.95, -0.5 * k, 0.88 * k);
          player.mesh.leftArm.rotation.set(-0.6, 0, -0.45);
        }

        if (so.visorDetached && so.visorG) {
          const sDt = dt * 0.42;
          so.visorVel.y -= 6.8 * sDt;
          so.visorG.position.addScaledVector(so.visorVel, sDt);
          so.visorG.rotation.x += dt * 7.2;
          so.visorG.rotation.y += dt * 9.5;
          so.visorG.rotation.z += dt * 5.0;
        }

        if (so.faceSideFlares) {
          so.faceSideFlares.forEach(f => {
            const fl = 0.55 + k * 1.2 + Math.sin(cine.t * 48 + f.f * 2) * 0.26;
            f.mesh.scale.set(fl, fl * 1.22, fl);
          });
        }
        if (so.eyeLight) so.eyeLight.intensity = 3.2 + k * 6.8;

        if (typeof spawnParticles === 'function') {
          const facePos = player.pos.clone().add(new THREE.Vector3(0, 1.95, 0)).addScaledVector(fwd, 0.35);
          spawnParticles(facePos, 4, 0xff0000, 6.8, 4.5, 0.42, 0.16);
        }

        const eyeCam = player.pos.clone()
          .addScaledVector(fwd, cineLerp(2.9, 2.0, k))
          .addScaledVector(right, cineLerp(1.2, -0.65, k))
          .add(new THREE.Vector3(0, 1.92, 0));
        cineSetCam(eyeCam.x, eyeCam.y, eyeCam.z, px, py + 1.92, pz, cineLerp(34, 26, k), 0.05, 0.03);
        setCineSubtitle(`🕶️🎸 ♪ "California" — Los Vaguens ♪ • ${heroName} avienta los lentes al aire: "¡Quítense todos!"`, `${heroName} • ♪ California ♪`, CINE_PROFILES.cyclops);
      }

      // ACTO 3 (3.60s – 7.25s): ¡RAYO ROJO GIGANTESCO EN ABANICO CON CHORROS Y LÁTIGOS LATERALES!
      else if (cine.t < 7.25) {
        const k = cineEase((cine.t - 3.60) / 3.65);
        document.body.classList.add('cyclops-blast-peak');

        cineCue('cyc3_fire', 3.62, () => {
          cineFlash('#ff0000', 1.0);
          if (typeof shakeTimer !== 'undefined') shakeTimer = 3.5;
          if (typeof audio !== 'undefined' && audio.playCyclopsBlast) audio.playCyclopsBlast();
          spawnCineRing(px, py + 1.85, pz, 0xff1e00, 38, 40);
          spawnCineRing(px, py + 1.85, pz, 0xb00000, 48, 34);
          window.cyclopsSys.applyDamage();
        });

        if (player.mesh) {
          player.mesh.upper.rotation.set(-0.22, 0, 0);
          player.mesh.leftArm.rotation.set(-0.45, 0, -0.95);
          player.mesh.rightArm.rotation.set(-0.45, 0, 0.95);
        }

        if (so.visorDetached && so.visorG) {
          so.visorVel.y -= 9.5 * dt;
          so.visorG.position.addScaledVector(so.visorVel, dt * 0.5);
          so.visorG.rotation.x += dt * 6;
          so.visorG.rotation.y += dt * 8;
          if (so.visorG.position.y < py + 0.15) so.visorG.visible = false;
        }

        const sweepYaw = Math.sin(k * Math.PI * 2) * 0.095;
        if (player.mesh && player.mesh.headG) player.mesh.headG.rotation.set(0.05, sweepYaw * 1.4, 0);

        so.beamG.visible = true;
        so.beamG.position.set(px, py + 1.92, pz);
        so.beamG.rotation.y = player.rotY + sweepYaw;

        const pulseX = 1.06 + Math.sin(cine.t * 54) * 0.18;
        const pulseY = 0.96 + Math.cos(cine.t * 48) * 0.14;
        so.beamG.scale.set(pulseX, pulseY, 1.0);
        so.helixG.rotation.z += dt * 16;

        if (so.sideBeams) {
          so.sideBeams.forEach(sb => {
            const flutter = Math.sin(cine.t * 38 + sb.idx * 1.7) * 0.06;
            sb.pivot.rotation.y = sb.baseYaw + (sb.baseYaw < 0 ? -Math.abs(flutter) : Math.abs(flutter));
            sb.pivot.rotation.x = sb.basePitch + Math.cos(cine.t * 30 + sb.idx) * 0.045;
            const sc = 0.85 + Math.sin(cine.t * 46 + sb.idx) * 0.26;
            sb.cone.scale.set(sc, 1.0, sc);
          });
        }

        if (so.sideTendrils) {
          so.sideTendrils.forEach(td => {
            const posAttr = td.geo.attributes.position;
            for (let s = 1; s <= 12; s++) {
              const f = s / 12;
              const z = 0.8 + f * td.reach;
              const waveX = td.side * (0.55 + Math.pow(f, 1.24) * (6.4 + (td.tIdx % 5) * 2.6)) + Math.sin(cine.t * 44 + s * 1.1 + td.tIdx) * (0.55 + f * 2.0);
              const waveY = Math.cos(cine.t * 40 + s * 0.9 + td.tIdx) * (0.45 + f * 2.4);
              posAttr.setXYZ(s, waveX, waveY, z);
            }
            posAttr.needsUpdate = true;
          });
        }

        so.shockRings.forEach((sr, idx) => {
          sr.rotation.z += dt * (10 + idx);
          sr.position.z += dt * 50;
          if (sr.position.z > 90) sr.position.z = 2.4;
        });
        if (so.beamLight) so.beamLight.intensity = 9.0 + Math.sin(cine.t * 40) * 2.0;

        if (!so._scorchSpawned) {
          so._scorchSpawned = true;
          this.spawnScorchTrench(so.origin, fwd, player.rotY);
        }
        if (k > 0.34 && !so._wave2Fired) {
          so._wave2Fired = true;
          const pMid = so.origin.clone().addScaledVector(fwd, 28);
          spawnCineRing(pMid.x, py + 0.6, pMid.z, 0xff0000, 32, 34);
          cineFlash('#ff0000', 0.50);
        }
        if (k > 0.68 && !so._wave3Fired) {
          so._wave3Fired = true;
          const pFar = so.origin.clone().addScaledVector(fwd, 56);
          spawnCineRing(pFar.x, py + 0.6, pFar.z, 0xff3b00, 38, 38);
          cineFlash('#ff1e00', 0.44);
        }

        if (typeof spawnParticles === 'function') {
          const dRnd = 4 + Math.random() * 64;
          const sideSpread = (Math.random() - 0.5) * (5 + dRnd * 0.32);
          const burstPos = player.pos.clone()
            .addScaledVector(fwd, dRnd)
            .addScaledVector(right, sideSpread)
            .add(new THREE.Vector3(0, 1.8 + (Math.random() - 0.5) * 2.4, 0));
          spawnParticles(burstPos, 7, Math.random() < 0.25 ? 0xff4400 : 0xff0000, 18, 11, 0.65, 0.45);
        }
        if (Math.random() < 0.52 && typeof spawnLightningArc3D === 'function') {
          const dA = 3 + Math.random() * 66;
          const pA = so.origin.clone().addScaledVector(fwd, dA).addScaledVector(right, (Math.random() - 0.5) * 6.5).add(new THREE.Vector3(0, 2.0, 0));
          const pB = pA.clone().addScaledVector(right, (Math.random() < 0.5 ? -1 : 1) * (4.5 + Math.random() * 6.5)).add(new THREE.Vector3(0, -1.2, 0));
          spawnLightningArc3D(pA, pB, 0xff0000, 0.16, 1.0);
        }

        if (k < 0.30) {
          const uk = k / 0.30;
          const cp = player.pos.clone().addScaledVector(fwd, -4.4).addScaledVector(right, 3.6).add(new THREE.Vector3(0, 3.3 + uk * 1.1, 0));
          const lp = player.pos.clone().addScaledVector(fwd, 32).add(new THREE.Vector3(0, 1.9, 0));
          cineSetCam(cp.x, cp.y, cp.z, lp.x, lp.y, lp.z, 72, -0.05, 0.16);
        } else if (k < 0.72) {
          const uk = (k - 0.30) / 0.42;
          const cp = player.pos.clone().addScaledVector(fwd, cineLerp(10, 44, uk)).addScaledVector(right, cineLerp(16, 26, uk)).add(new THREE.Vector3(0, cineLerp(5.5, 9.8, uk), 0));
          const lp = player.pos.clone().addScaledVector(fwd, cineLerp(20, 56, uk)).add(new THREE.Vector3(0, 2.0, 0));
          cineSetCam(cp.x, cp.y, cp.z, lp.x, lp.y, lp.z, 68, 0.05, 0.14);
        } else {
          const uk = (k - 0.72) / 0.28;
          const cp = player.pos.clone().addScaledVector(fwd, 15).addScaledVector(right, -10.5).add(new THREE.Vector3(0, cineLerp(1.8, 3.5, uk), 0));
          const lp = player.pos.clone().addScaledVector(fwd, 2).add(new THREE.Vector3(0, 1.9, 0));
          cineSetCam(cp.x, cp.y, cp.z, lp.x, lp.y, lp.z, 60, -0.04, 0.12);
        }

        setCineSubtitle('🔴🔥 ¡¡¡VISIÓN ÓPTICA MÁXIMA — TORRENTE ROJO CARMESÍ DESBORDADO A LOS LADOS!!!', `${heroName} • CÍCLOPE`, CINE_PROFILES.cyclops);
      }

      // ACTO 4 (7.25s – 8.40s): Apagado suave y suelo ardiendo
      else {
        const k = cineEase((cine.t - 7.25) / Math.max(0.1, cine.dur - 7.25));
        document.body.classList.remove('cyclops-blast-peak');
        if (songBadge) songBadge.style.display = 'none';

        cineCue('cyc3_shut', 7.28, () => {
          if (typeof audio !== 'undefined' && audio.playCyclopsShutoff) audio.playCyclopsShutoff();
        });

        const shrink = Math.max(0.02, 1 - k * 1.15);
        so.beamG.scale.set(shrink, shrink, 1.0);
        if (so.eyeLight) so.eyeLight.intensity = 6 * (1 - k);
        if (so.beamLight) so.beamLight.intensity = 6 * (1 - k);
        if (player.mesh) {
          player.mesh.upper.rotation.set(-0.22 * (1 - k), 0, 0);
          if (player.mesh.headG) player.mesh.headG.rotation.set(0, 0, 0);
          player.mesh.leftArm.rotation.set(-0.45 * (1 - k), 0, -0.95 * (1 - k));
          player.mesh.rightArm.rotation.set(-0.45 * (1 - k), 0, 0.95 * (1 - k));
        }
        if (typeof spawnParticles === 'function' && Math.random() < 0.55) {
          spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.95, 0)).addScaledVector(fwd, 0.8), 2, 0xff1100, 3, 5, 0.55, 0.16);
        }
        const cp = player.pos.clone().addScaledVector(fwd, -cineLerp(5.5, 8.2, k)).addScaledVector(right, cineLerp(2.4, 0, k)).add(new THREE.Vector3(0, cineLerp(3.2, 4.2, k), 0));
        cineSetCam(cp.x, cp.y, cp.z, px, py + 1.5, pz, cineLerp(54, 60, k), 0);
        setCineSubtitle('Un silencio abrasador queda sobre Hermosillo... el suelo arde al rojo vivo.', `${heroName} • Enfriamiento`, heroProf);
      }

      if (cine.t >= cine.dur) endCinematic();
    },

    spawnScorchTrench(origin, dirVec, rotY) {
      if (typeof scene === 'undefined' || !origin || !dirVec) return;
      const len = 88;
      const g = new THREE.Group();

      const scorchMat = new THREE.MeshBasicMaterial({
        color: 0x1c0202, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false
      });
      const scorch = new THREE.Mesh(new THREE.PlaneGeometry(8.2, len), scorchMat);
      scorch.rotation.x = -Math.PI / 2;
      scorch.position.set(0, 0.08, len * 0.5 + 1.8);

      const magmaMat = new THREE.MeshBasicMaterial({
        color: 0xff1100, transparent: true, opacity: 0.92,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
      });
      const magma = new THREE.Mesh(new THREE.PlaneGeometry(3.4, len * 0.96), magmaMat);
      magma.rotation.x = -Math.PI / 2;
      magma.position.set(0, 0.10, len * 0.5 + 1.8);

      g.add(scorch, magma);
      g.position.set(origin.x, origin.y, origin.z);
      g.rotation.y = rotY;
      scene.add(g);

      this.scorchTrails.push({
        group: g, scorchMat, magmaMat,
        origin: origin.clone(), dir: dirVec.clone(),
        life: 10.0, maxLife: 10.0
      });
    },

    update(dt, elapsed) {
      for (let i = this.scorchTrails.length - 1; i >= 0; i--) {
        const tr = this.scorchTrails[i];
        tr.life -= dt;
        const ratio = Math.max(0, tr.life / tr.maxLife);
        tr.scorchMat.opacity = ratio * 0.80;
        tr.magmaMat.opacity = ratio * (0.64 + Math.sin(elapsed * 12 + i) * 0.24);

        if (ratio > 0.2 && Math.random() < 0.38 && typeof spawnParticles === 'function') {
          const d = 2 + Math.random() * 68;
          const ep = tr.origin.clone().addScaledVector(tr.dir, d).add(new THREE.Vector3((Math.random() - 0.5) * 4.8, 0.25, (Math.random() - 0.5) * 4.8));
          spawnParticles(ep, 1, 0xff1100, 1.6, 3.8, 0.55, 0.15);
        }

        if (tr.life <= 0) {
          if (tr.group.parent) tr.group.parent.remove(tr.group);
          safeDispose3D(tr.group);
          this.scorchTrails.splice(i, 1);
        }
      }
    }
  };

  window.cyclopsPeakUpgrade = cyclopsPeakUpgrade;
})();
// ==================== FIN PARTE 6A (MENSAJE 1 DE 2 — PEGA PARTE 6B JUSTO DEBAJO) ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/CINEMATICAS.JS (EDICIÓN UNIFICADA v8) — PARTE 6B (FINAL 2 DE 2)
// =================================================================================================
// Incluye:
// [18] Easter Egg Escondido: Bóveda Secreta "papaya" v2 (Control Absoluto de Poderes + Jefes +
//      Interruptor Sin Tope Anti-OneShot + Panel de Diagnóstico de Errores en Vivo)
// [19] Puente de Frame Único Blindado (CBTIS_SAFE • cero rAF duplicados) e initCinematicsSystem()
// =================================================================================================

(function initCinematicsPart6B() {
  'use strict';

  const safeRun = (tag, fn, fallback = null) => {
    if (typeof window.CBTIS_SAFE === 'function') return window.CBTIS_SAFE(tag, fn, fallback);
    try { return fn(); } catch (_) { return fallback; }
  };

  function leaveAltDimensionsSafe() {
    if (typeof _leaveAltDimensionsForCampusEvent === 'function') {
      _leaveAltDimensionsForCampusEvent();
      return;
    }
    if (typeof state === 'undefined') return;
    if (state.inCar && typeof exitCar === 'function') exitCar();
    if (state.inHell && typeof exitHell === 'function') exitHell();
    if (state.inMoon && window.U10 && window.U10.moon && typeof window.U10.moon.exitMoon === 'function') {
      window.U10.moon.exitMoon();
    }
    if ((state.inTunnel || state.inMoleTunnel) && window.U10 && window.U10.moleTunnel && typeof window.U10.moleTunnel.exitTunnel === 'function') {
      window.U10.moleTunnel.exitTunnel();
    }
  }

  function escapeText(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ==================== 18. EASTER EGG ESCONDIDO: BÓVEDA SECRETA "PAPAYA" v2 ====================
  const papayaVaultSys = {
    SECRET_WORD: 'papaya',
    unlocked: false,
    godMode: false,
    infiniteUltimates: false,
    zeroCooldowns: false,
    bypassOneShotCap: false,
    dmgBoostMult: 1,
    activeTab: 'powers', // 'powers' | 'bosses' | 'diag'
    gateModal: null,
    vaultModal: null,
    _keyBuffer: '',
    _keyResetTimer: null,
    _tapCount: 0,
    _tapTimer: null,
    _bound: false,
    _hooksInstalled: false,

    injectStyles() {
      if (document.getElementById('papaya-vault-v2-css')) return;
      const st = document.createElement('style');
      st.id = 'papaya-vault-v2-css';
      st.textContent = `
        #papaya-gate-modal .modal-box,
        #papaya-god-modal .modal-box {
          background: linear-gradient(180deg, rgba(24,8,14,0.97), rgba(10,7,18,0.98));
          border: 2.5px solid #ff1e00;
          box-shadow: 0 20px 64px rgba(255, 0, 0, 0.36);
        }
        .papaya-tabs {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          margin-bottom: 10px;
          border-bottom: 1px solid rgba(255,255,255,0.12);
          padding-bottom: 8px;
        }
        .papaya-tab {
          padding: 6px 12px;
          border-radius: 999px;
          border: 1px solid rgba(255,255,255,0.16);
          background: rgba(255,255,255,0.06);
          color: #cbd5e1;
          font-family: 'Fredoka', sans-serif;
          font-size: 0.76rem;
          font-weight: 800;
          cursor: pointer;
        }
        .papaya-tab.active {
          background: linear-gradient(135deg, #990000, #ff1e00);
          border-color: #ffd166;
          color: #ffffff;
        }
        .papaya-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(152px, 1fr));
          gap: 8px;
          margin-top: 8px;
        }
        .papaya-chip {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 8px 11px;
          border-radius: 12px;
          background: rgba(255,255,255,0.06);
          border: 1px solid rgba(255,255,255,0.14);
          color: #f8fafc;
          font-size: 0.74rem;
          font-weight: 800;
          cursor: pointer;
          transition: transform 0.12s ease, border-color 0.12s ease, background 0.12s ease;
        }
        .papaya-chip:hover { transform: translateY(-1px); border-color: #ffd166; }
        .papaya-chip.active {
          background: rgba(220, 0, 0, 0.32);
          border-color: #ff2200;
          color: #ffd166;
        }
        .papaya-log-box {
          background: rgba(0, 0, 0, 0.48);
          border: 1px solid rgba(255,255,255,0.12);
          border-radius: 12px;
          padding: 10px 12px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 0.7rem;
          color: #e2e8f0;
          max-height: 240px;
          overflow-y: auto;
          text-align: left;
          line-height: 1.45;
        }
      `;
      document.head.appendChild(st);
    },

    installCombatHooks() {
      if (this._hooksInstalled) return;
      this._hooksInstalled = true;

      // 1) Multiplicador de daño de pruebas
      if (typeof window.getDmgMult === 'function' && !window.getDmgMult._papayaHooked) {
        const _origMult = window.getDmgMult;
        window.getDmgMult = function () {
          return _origMult() * (papayaVaultSys.unlocked ? papayaVaultSys.dmgBoostMult : 1);
        };
        window.getDmgMult._papayaHooked = true;
      }

      // 2) Interruptor opcional para quitar el tope Anti-OneShot durante pruebas
      if (window.bossHardcoreSys && typeof window.bossHardcoreSys.clampSingleHit === 'function' && !window.bossHardcoreSys.clampSingleHit._papayaHooked) {
        const _origClamp = window.bossHardcoreSys.clampSingleHit.bind(window.bossHardcoreSys);
        window.bossHardcoreSys.clampSingleHit = function (dmg, maxHp, isHardcoreCap = true) {
          if (papayaVaultSys.unlocked && papayaVaultSys.bypassOneShotCap) {
            return Math.round(dmg);
          }
          return _origClamp(dmg, maxHp, isHardcoreCap);
        };
        window.bossHardcoreSys.clampSingleHit._papayaHooked = true;
      }
    },

    init() {
      this.injectStyles();
      this.installCombatHooks();
      if (this._bound) return;
      this._bound = true;

      try {
        if (sessionStorage.getItem('cbtis011_papaya_unlocked') === '1') {
          this.unlocked = true;
        }
      } catch (_) {}

      // Atajo Ctrl+Shift+P / Alt+P + escritura secreta "papaya"
      window.addEventListener('keydown', (e) => {
        if (e.code === 'Escape') {
          if (this.gateModal && this.gateModal.classList.contains('open')) this.closeGate();
          if (this.vaultModal && this.vaultModal.classList.contains('open')) this.closeVault();
          return;
        }

        const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

        if ((e.ctrlKey && e.shiftKey && e.code === 'KeyP') || (e.altKey && e.code === 'KeyP')) {
          e.preventDefault();
          this.requestOpen();
          return;
        }

        if (e.key && e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
          this._keyBuffer = (this._keyBuffer + e.key.toLowerCase()).slice(-12);
          clearTimeout(this._keyResetTimer);
          this._keyResetTimer = setTimeout(() => { this._keyBuffer = ''; }, 2400);
          if (this._keyBuffer.endsWith(this.SECRET_WORD)) {
            this._keyBuffer = '';
            this.unlockAndOpen(true);
          }
        }
      });

      // Activador táctil oculto para celular: 5 toques rápidos al reloj o pista musical
      const bindHiddenTaps = (el) => {
        if (!el || el._papayaTapBound) return;
        el._papayaTapBound = true;
        el.addEventListener('click', () => {
          this._tapCount++;
          clearTimeout(this._tapTimer);
          this._tapTimer = setTimeout(() => { this._tapCount = 0; }, 1600);
          if (this._tapCount >= 5) {
            this._tapCount = 0;
            this.requestOpen();
          }
        });
      };
      bindHiddenTaps(document.getElementById('school-clock-pill'));
      bindHiddenTaps(document.getElementById('music-pill'));
      bindHiddenTaps(document.getElementById('u10-clock-pill'));
    },

    requestOpen() {
      if (this.unlocked) this.openVault();
      else this.openGate();
    },

    ensureGateModal() {
      if (this.gateModal) return;
      const container = document.getElementById('game-container') || document.body;
      const old = document.getElementById('papaya-gate-modal');
      if (old) old.remove();

      const ov = document.createElement('div');
      ov.id = 'papaya-gate-modal';
      ov.className = 'modal-overlay';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.innerHTML = `
        <div class="modal-box" style="max-width:400px;text-align:center;">
          <h3 style="color:#ffd166;margin-bottom:6px;">🔐 Acceso Restringido • 011</h3>
          <p style="font-size:0.78rem;color:#cbd5e1;margin-bottom:12px;">Ingresa la clave secreta para abrir el control absoluto de poderes.</p>
          <input id="papaya-pass-input" type="password" autocomplete="off" placeholder="Contraseña..." style="width:100%;padding:10px 12px;border-radius:10px;border:1.5px solid rgba(255,209,102,0.6);background:rgba(0,0,0,0.45);color:#fff;font-family:'JetBrains Mono',monospace;font-size:0.9rem;text-align:center;box-sizing:border-box;">
          <div id="papaya-pass-err" style="min-height:18px;font-size:0.72rem;color:#ff2200;font-weight:800;margin-top:6px;"></div>
          <div style="display:flex;justify-content:center;gap:8px;margin-top:10px;">
            <button type="button" class="choice-btn accent" id="papaya-pass-submit">🔓 Desbloquear</button>
            <button type="button" class="choice-btn" id="papaya-pass-cancel">Cancelar</button>
          </div>
        </div>
      `;
      container.appendChild(ov);
      this.gateModal = ov;

      ov.addEventListener('click', (e) => { if (e.target === ov) this.closeGate(); });
      document.getElementById('papaya-pass-cancel').onclick = () => this.closeGate();

      const trySubmit = () => {
        const inp = document.getElementById('papaya-pass-input');
        const err = document.getElementById('papaya-pass-err');
        const val = (inp ? inp.value : '').trim().toLowerCase();
        if (val === this.SECRET_WORD) {
          if (err) err.textContent = '';
          if (inp) inp.value = '';
          this.closeGate();
          this.unlockAndOpen(false);
        } else {
          if (err) err.textContent = '❌ Clave incorrecta.';
          if (typeof audio !== 'undefined' && audio.playWrong) audio.playWrong();
        }
      };

      document.getElementById('papaya-pass-submit').onclick = trySubmit;
      document.getElementById('papaya-pass-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') trySubmit();
      });
    },

    openGate() {
      this.ensureGateModal();
      if (window.UIController && typeof window.UIController.openModal === 'function') {
        window.UIController.openModal('papaya-gate-modal');
      } else {
        this.gateModal.classList.add('open');
        document.body.classList.add('modal-open');
      }
      setTimeout(() => {
        const inp = document.getElementById('papaya-pass-input');
        if (inp) inp.focus();
      }, 60);
    },

    closeGate() {
      if (!this.gateModal) return;
      if (window.UIController && typeof window.UIController.closeModal === 'function') {
        window.UIController.closeModal('papaya-gate-modal');
      } else {
        this.gateModal.classList.remove('open');
        document.body.classList.remove('modal-open');
      }
    },

    unlockAndOpen(fromKeystroke = false) {
      this.unlocked = true;
      try { sessionStorage.setItem('cbtis011_papaya_unlocked', '1'); } catch (_) {}
      if (typeof audio !== 'undefined' && audio.playAchievement) audio.playAchievement();
      if (typeof showToast === 'function') {
        showToast(
          fromKeystroke ? '🍈🔐 ¡Bóveda Secreta PAPAYA desbloqueada!' : '🍈🔓 Control Absoluto de Poderes activado.',
          '#ff1e00'
        );
      }
      this.openVault();
    },

    ensureVaultModal() {
      if (this.vaultModal) return;
      const container = document.getElementById('game-container') || document.body;
      const old = document.getElementById('papaya-god-modal');
      if (old) old.remove();

      const ov = document.createElement('div');
      ov.id = 'papaya-god-modal';
      ov.className = 'modal-overlay';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.innerHTML = `
        <div class="modal-box aaa-modal-wide" style="max-width:840px;">
          <div class="aaa-modal-header">
            <h3 style="color:#ff2200;">🍈 Bóveda Secreta PAPAYA — Control Absoluto</h3>
            <button type="button" class="aaa-close-x" id="papaya-vault-close" aria-label="Cerrar bóveda">✕</button>
          </div>
          <div class="papaya-tabs" id="papaya-tabs">
            <button type="button" class="papaya-tab active" data-pptab="powers">🔥 Poderes y Trucos</button>
            <button type="button" class="papaya-tab" data-pptab="bosses">👑 Invocar Jefes (9)</button>
            <button type="button" class="papaya-tab" data-pptab="diag">🩺 Diagnóstico & FPS</button>
          </div>
          <div id="papaya-vault-body" style="max-height:64vh;overflow-y:auto;padding-right:4px;"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px;border-top:1px solid rgba(255,255,255,0.12);padding-top:10px;">
            <span style="font-size:0.7rem;color:#94a3b8;font-weight:800;">Atajo: escribe "papaya" • Ctrl+Shift+P • 5 toques al reloj</span>
            <button type="button" class="choice-btn accent" id="papaya-vault-close-2">Cerrar</button>
          </div>
        </div>
      `;
      container.appendChild(ov);
      this.vaultModal = ov;
      ov.addEventListener('click', (e) => { if (e.target === ov) this.closeVault(); });
      document.getElementById('papaya-vault-close').onclick = () => this.closeVault();
      document.getElementById('papaya-vault-close-2').onclick = () => this.closeVault();

      ov.querySelectorAll('[data-pptab]').forEach(btn => {
        btn.onclick = () => {
          this.activeTab = btn.dataset.pptab;
          ov.querySelectorAll('[data-pptab]').forEach(b => b.classList.toggle('active', b === btn));
          if (typeof audio !== 'undefined' && audio.playClick) audio.playClick();
          this.renderVault();
        };
      });
    },

    grantEverything() {
      if (typeof state === 'undefined') return;
      state.money = Math.max(state.money || 0, 50000);
      state.hp = state.maxHp = Math.max(state.maxHp || 100, 300);
      state.shield = 100;
      state.weapons = [true, true, true, true, true];
      state.superPower = true;
      state.hellAura = true;
      state.chronoUnlocked = true;
      state.gammaPower = true;
      state.shieldPower = true;
      state.chainPower = true;
      state.boneBlasterPower = true;
      state.psychoPower = true;
      state.electroPower = true;
      state.lunarGravityPower = true;
      state.skateboardOwned = true;
      state.kamejaOwned = true;
      state.genkidamaOwned = true;
      state.cyclopsOwned = true;
      state.rocketBuilt = true;
      if (state.moonPartsSet instanceof Set) {
        state.moonPartsSet.add('thruster');
        state.moonPartsSet.add('hull');
        state.moonPartsSet.add('navcore');
        state.moonPartsFound = 3;
      }
      if (window.U10 && window.U10.moon && typeof window.U10.moon.refreshCampusRocketVisuals === 'function') {
        window.U10.moon.refreshCampusRocketVisuals();
      }
      document.querySelectorAll('.wep-slot').forEach(el => el.classList.remove('locked'));
      if (window.V7 && window.V7.kameja) window.V7.kameja.refreshBtn();
      if (window.V7 && window.V7.genkidama) window.V7.genkidama.refreshBtn();
      if (window.cyclopsSys) window.cyclopsSys.refreshBtn();
      if (typeof updateHUD === 'function') updateHUD();
      if (typeof showToast === 'function') showToast('🍈⚡ ¡TODOS los poderes, armas 1–5, cohete y $50,000 desbloqueados!', '#ffd166');
    },

    openVault() {
      this.ensureVaultModal();
      this.renderVault();
      if (window.UIController && typeof window.UIController.openModal === 'function') {
        window.UIController.openModal('papaya-god-modal');
      } else {
        this.vaultModal.classList.add('open');
        document.body.classList.add('modal-open');
      }
    },

    closeVault() {
      if (!this.vaultModal) return;
      if (window.UIController && typeof window.UIController.closeModal === 'function') {
        window.UIController.closeModal('papaya-god-modal');
      } else {
        this.vaultModal.classList.remove('open');
        document.body.classList.remove('modal-open');
      }
    },

    renderVault() {
      const body = document.getElementById('papaya-vault-body');
      if (!body) return;
      if (this.activeTab === 'bosses') { this.renderBossesTab(body); return; }
      if (this.activeTab === 'diag') { this.renderDiagTab(body); return; }

      const mults = [1, 2, 5, 10];
      body.innerHTML = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <button type="button" class="choice-btn accent" id="pp-grant-all">⚡ Desbloquear TODO + $50,000</button>
          <button type="button" class="choice-btn cyan" id="pp-refill-ult">🔴🌌🔥 Recargar Cíclope + Genki + Kameja</button>
          <button type="button" class="choice-btn" id="pp-heal-full">❤️ Vida/Escudo/Dash 100%</button>
          <button type="button" class="choice-btn" id="pp-reset-bosses">🧹 Limpiar Jefes</button>
        </div>

        <h4 style="font-family:'Fredoka',sans-serif;color:#ffd166;margin:10px 0 4px;">🎛️ Interruptores en Tiempo Real</h4>
        <div class="papaya-grid">
          <button type="button" class="papaya-chip ${this.infiniteUltimates ? 'active' : ''}" id="pp-tog-inf"><span>♾️ Ultimates Infinitos</span><span>${this.infiniteUltimates ? 'ON' : 'OFF'}</span></button>
          <button type="button" class="papaya-chip ${this.zeroCooldowns ? 'active' : ''}" id="pp-tog-cd"><span>⚡ Sin Cooldowns (0s)</span><span>${this.zeroCooldowns ? 'ON' : 'OFF'}</span></button>
          <button type="button" class="papaya-chip ${this.godMode ? 'active' : ''}" id="pp-tog-god"><span>🛡️ Modo Invencible</span><span>${this.godMode ? 'ON' : 'OFF'}</span></button>
          <button type="button" class="papaya-chip ${this.bypassOneShotCap ? 'active' : ''}" id="pp-tog-cap"><span>💀 Sin Límite OneShot</span><span>${this.bypassOneShotCap ? 'ON' : 'OFF'}</span></button>
          <button type="button" class="papaya-chip ${this.dmgBoostMult > 1 ? 'active' : ''}" id="pp-cycle-dmg"><span>💥 Daño Pruebas</span><span>x${this.dmgBoostMult}</span></button>
        </div>

        <h4 style="font-family:'Fredoka',sans-serif;color:#ff2200;margin:12px 0 4px;">🔥 Disparar Poderes al Instante</h4>
        <div class="papaya-grid">
          <button type="button" class="papaya-chip active" data-pp-cast="cyclops"><span>🔴 Cíclope ROJO [H]</span><span>▶</span></button>
          <button type="button" class="papaya-chip" data-pp-cast="genkidama"><span>🌌 Genkidama [I]</span><span>▶</span></button>
          <button type="button" class="papaya-chip" data-pp-cast="kameja"><span>🔥 Kameja v2 [O]</span><span>▶</span></button>
          <button type="button" class="papaya-chip" data-pp-cast="team"><span>🤝 Combo Banda [G]</span><span>▶</span></button>
          <button type="button" class="papaya-chip" data-pp-cast="lunar"><span>🌕 Pulso Lunar</span><span>▶</span></button>
          <button type="button" class="papaya-chip" data-pp-cast="gamma"><span>☢️ Salto Gamma [Y]</span><span>▶</span></button>
          <button type="button" class="papaya-chip" data-pp-cast="shield"><span>🛡️ Escudo [N]</span><span>▶</span></button>
          <button type="button" class="papaya-chip" data-pp-cast="chain"><span>⚡ Relámpago [M]</span><span>▶</span></button>
          <button type="button" class="papaya-chip" data-pp-cast="bone"><span>💀 Blaster Óseo [U]</span><span>▶</span></button>
          <button type="button" class="papaya-chip" data-pp-cast="nova"><span>🔥 Nova Infernal [V]</span><span>▶</span></button>
          <button type="button" class="papaya-chip" data-pp-cast="chrono"><span>⏳ Crono-Freeze [Z]</span><span>▶</span></button>
          <button type="button" class="papaya-chip" data-pp-cast="laser"><span>✨ Rayo Cósmico [X]</span><span>▶</span></button>
        </div>
      `;

      body.querySelector('#pp-grant-all').onclick = () => { this.grantEverything(); this.renderVault(); };
      body.querySelector('#pp-refill-ult').onclick = () => {
        state.cyclopsOwned = true; state.genkidamaOwned = true; state.kamejaOwned = true;
        if (window.cyclopsSys) window.cyclopsSys.refreshBtn();
        if (window.V7 && window.V7.kameja) window.V7.kameja.refreshBtn();
        if (window.V7 && window.V7.genkidama) window.V7.genkidama.refreshBtn();
        if (typeof updateHUD === 'function') updateHUD();
        if (typeof showToast === 'function') showToast('🔴🌌🔥 ¡Cíclope, Genkidama y Kameja listos!', '#ffd166');
      };
      body.querySelector('#pp-heal-full').onclick = () => {
        state.hp = state.maxHp; state.shield = 100;
        if (typeof player !== 'undefined') player.dashEnergy = 100;
        state.carNitro = 100;
        if (typeof updateHUD === 'function') updateHUD();
        if (typeof showToast === 'function') showToast('❤️ Todo recargado al 100%.', '#06d6a0');
      };
      body.querySelector('#pp-reset-bosses').onclick = () => {
        if (typeof resetAllBossesSafely === 'function') resetAllBossesSafely();
        if (typeof showToast === 'function') showToast('🧹 Jefes activos reiniciados.', '#4cc9f0');
      };

      body.querySelector('#pp-tog-inf').onclick = () => { this.infiniteUltimates = !this.infiniteUltimates; this.renderVault(); };
      body.querySelector('#pp-tog-cd').onclick = () => { this.zeroCooldowns = !this.zeroCooldowns; this.renderVault(); };
      body.querySelector('#pp-tog-god').onclick = () => { this.godMode = !this.godMode; this.renderVault(); };
      body.querySelector('#pp-tog-cap').onclick = () => { this.bypassOneShotCap = !this.bypassOneShotCap; this.renderVault(); };
      body.querySelector('#pp-cycle-dmg').onclick = () => {
        const idx = mults.indexOf(this.dmgBoostMult);
        this.dmgBoostMult = mults[(idx + 1) % mults.length];
        this.renderVault();
      };

      body.querySelectorAll('[data-pp-cast]').forEach(btn => {
        btn.onclick = () => {
          const key = btn.dataset.ppCast;
          this.closeVault();
          setTimeout(() => this.castPowerDirect(key), 60);
        };
      });
    },

    renderBossesTab(body) {
      const hp = (window.bossHardcoreSys && window.bossHardcoreSys.HP) ? window.bossHardcoreSys.HP : {};
      body.innerHTML = `
        <p style="font-size:0.75rem;color:#cbd5e1;margin:0 0 8px;">
          Todos los jefes corren en dificultad Hardcore y te persiguen sin muro invisible por el mapa.
        </p>
        <div class="papaya-grid">
          <button type="button" class="papaya-chip" data-pp-boss="fer"><span>🥊 Fer (${hp.fer || 1350} HP)</span><span>⚔️</span></button>
          <button type="button" class="papaya-chip" data-pp-boss="hulk"><span>☢️ Hulk Rudolf (${hp.hulk || 2150})</span><span>⚔️</span></button>
          <button type="button" class="papaya-chip" data-pp-boss="electro"><span>⚡ Electro (${hp.electro || 2350})</span><span>⚔️</span></button>
          <button type="button" class="papaya-chip" data-pp-boss="sans"><span>💀 El Calaca (${hp.sansDodges || 48} esq.)</span><span>⚔️</span></button>
          <button type="button" class="papaya-chip" data-pp-boss="psycho"><span>🧠 Alonso (${hp.psycho || 2750})</span><span>⚔️</span></button>
          <button type="button" class="papaya-chip" data-pp-boss="demon"><span>👹 Demonio (${hp.demon || 3100})</span><span>⚔️</span></button>
          <button type="button" class="papaya-chip" data-pp-boss="mole"><span>⛏️ Rey Topo (${hp.mole || 2950})</span><span>⚔️</span></button>
          <button type="button" class="papaya-chip" data-pp-boss="lunar"><span>🌕 OVNI Lunar (${hp.lunar || 3800})</span><span>⚔️</span></button>
          <button type="button" class="papaya-chip" data-pp-boss="ovni"><span>🛸 Platillo (${hp.ovni || 1250})</span><span>⚔️</span></button>
        </div>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="choice-btn cyan" id="pp-open-u10">⚡ Abrir Centro de Control F9</button>
          <button type="button" class="choice-btn" id="pp-hide-pa">🔇 Ocultar Aviso PA</button>
        </div>
      `;

      body.querySelectorAll('[data-pp-boss]').forEach(btn => {
        btn.onclick = () => {
          const key = btn.dataset.ppBoss;
          this.closeVault();
          setTimeout(() => this.spawnBossDirect(key), 80);
        };
      });
      body.querySelector('#pp-open-u10').onclick = () => {
        this.closeVault();
        if (window.U10 && window.U10.commandCenter) window.U10.commandCenter.show();
      };
      body.querySelector('#pp-hide-pa').onclick = () => {
        if (typeof paSystem !== 'undefined' && paSystem.hide) paSystem.hide();
      };
    },

    renderDiagTab(body) {
      const logs = Array.isArray(window.CBTIS_ERROR_LOG) ? window.CBTIS_ERROR_LOG : [];
      const fpsEst = (window.perfSmoothSys && window.perfSmoothSys.avgDt > 0)
        ? Math.round(1 / window.perfSmoothSys.avgDt)
        : 60;
      const lowQ = Boolean(window.perfSmoothSys && window.perfSmoothSys._lowQualityActive);
      const pCount = (typeof particles !== 'undefined' && Array.isArray(particles)) ? particles.length : 0;
      const lightTotal = (window.perfSmoothSys && window.perfSmoothSys._lightCache) ? window.perfSmoothSys._lightCache.length : 0;

      const logHtml = logs.length
        ? logs.map(e => `<div><span style="color:#ffd166;">[${escapeText(e.ts)}]</span> <b style="color:#ff4d6d;">${escapeText(e.tag)}:</b> ${escapeText(e.msg)}</div>`).join('')
        : '<div style="color:#06d6a0;">✅ Cero errores capturados en esta sesión.</div>';

      body.innerHTML = `
        <div class="papaya-grid" style="margin-bottom:10px;">
          <div class="papaya-chip"><span>📈 FPS Promedio</span><span style="color:#06d6a0;">~${fpsEst} FPS</span></div>
          <div class="papaya-chip"><span>🎛️ Modo Anti-Tirones</span><span style="color:${lowQ ? '#ffd166' : '#06d6a0'};">${lowQ ? 'ADAPTATIVO' : 'ALTO'}</span></div>
          <div class="papaya-chip"><span>✨ Partículas Activas</span><span>${pCount}</span></div>
          <div class="papaya-chip"><span>💡 PointLights Escena</span><span>${lightTotal} (máx 6)</span></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <b style="font-size:0.76rem;color:#ffd166;">Registro Real de Errores (${logs.length})</b>
          <button type="button" class="choice-btn" id="pp-clear-logs" style="padding:4px 10px;font-size:0.7rem;">🧹 Limpiar</button>
        </div>
        <div class="papaya-log-box">${logHtml}</div>
      `;

      body.querySelector('#pp-clear-logs').onclick = () => {
        if (Array.isArray(window.CBTIS_ERROR_LOG)) window.CBTIS_ERROR_LOG.length = 0;
        this.renderVault();
      };
    },

    castPowerDirect(key) {
      safeRun('papaya.castPower', () => {
        if (typeof state === 'undefined' || !state.started) return;
        if (state.inCar && typeof exitCar === 'function') exitCar();

        if (key === 'cyclops') { state.cyclopsOwned = true; if (window.cyclopsSys) window.cyclopsSys.cast(); }
        else if (key === 'genkidama') { state.genkidamaOwned = true; if (window.V7 && window.V7.genkidama) window.V7.genkidama.cast(); }
        else if (key === 'kameja') { state.kamejaOwned = true; if (window.V7 && window.V7.kameja) window.V7.kameja.cast(); }
        else if (key === 'team') { if (window.teamComboSys) { window.teamComboSys.cooldown = 0; window.teamComboSys.trigger(); } }
        else if (key === 'lunar') { state.lunarGravityPower = true; if (window.U10 && window.U10.moon) { window.U10.moon.lunarPulseCD = 0; window.U10.moon.castLunarPulse(); } }
        else if (key === 'gamma') { state.gammaPower = true; state.gammaCD = 0; if (typeof fireGammaSmash === 'function') fireGammaSmash(); }
        else if (key === 'shield') { state.shieldPower = true; state.shieldCD = 0; if (typeof activateElectroShield === 'function') activateElectroShield(); }
        else if (key === 'chain') { state.chainPower = true; state.chainCD = 0; if (typeof fireChainLightning === 'function') fireChainLightning(); }
        else if (key === 'bone') { state.boneBlasterPower = true; state.boneBlasterCD = 0; if (typeof fireBoneBlaster === 'function') fireBoneBlaster(); }
        else if (key === 'nova') { state.hellAura = true; if (typeof fireInfernalNova === 'function') fireInfernalNova(); }
        else if (key === 'chrono') { state.chronoUnlocked = true; state.chronoTimer = 0; if (typeof triggerChronoFreeze === 'function') triggerChronoFreeze(); }
        else if (key === 'laser') { state.superPower = true; if (typeof fireSuperBeam === 'function') fireSuperBeam(); }
      });
    },

    spawnBossDirect(key) {
      safeRun('papaya.spawnBoss', () => {
        if (typeof state === 'undefined' || !state.started) return;
        if (key === 'fer' && typeof startBullyFight === 'function') { leaveAltDimensionsSafe(); startBullyFight(); }
        else if (key === 'hulk' && typeof startHulkFight === 'function') { leaveAltDimensionsSafe(); startHulkFight(); }
        else if (key === 'electro' && typeof startElectroMateoFight === 'function') { leaveAltDimensionsSafe(); startElectroMateoFight(); }
        else if (key === 'sans' && typeof startSansFight === 'function') { leaveAltDimensionsSafe(); startSansFight(); }
        else if (key === 'psycho' && typeof startPsychoAlonsoFight === 'function') { leaveAltDimensionsSafe(); startPsychoAlonsoFight(); }
        else if (key === 'demon' && typeof enterHell === 'function') { enterHell(); }
        else if (key === 'mole' && window.U10 && window.U10.moleTunnel) {
          window.U10.moleTunnel.enterTunnel();
          if (!window.U10.moleTunnel.boss.active) window.U10.moleTunnel.startBossFight();
        } else if (key === 'lunar' && window.U10 && window.U10.moon) {
          window.U10.moon.enterMoonSurface();
          setTimeout(() => window.U10.moon.startLunarBossFight(), 120);
        } else if (key === 'ovni' && typeof triggerUfoEnding === 'function') {
          triggerUfoEnding(false);
        }
      });
    },

    tick() {
      if (!this.unlocked || typeof state === 'undefined' || !state.started) return;
      if (this.godMode) {
        state.hp = state.maxHp;
        state.shield = 100;
        state.carHp = 100;
        state.carNitro = 100;
        if (typeof player !== 'undefined' && player) player.dashEnergy = 100;
      }
      if (this.infiniteUltimates && !(typeof cine !== 'undefined' && cine && cine.active)) {
        state.cyclopsOwned = true;
        state.genkidamaOwned = true;
        state.kamejaOwned = true;
      }
      if (this.zeroCooldowns) {
        state.gammaCD = 0;
        state.shieldCD = 0;
        state.chainCD = 0;
        state.boneBlasterCD = 0;
        state.carEmpCD = 0;
        if (window.teamComboSys) window.teamComboSys.cooldown = 0;
        if (window.U10 && window.U10.moon) window.U10.moon.lunarPulseCD = 0;
      }
    }
  };
  window.papayaVaultSys = papayaVaultSys;
  window.openPapayaVault = () => papayaVaultSys.requestOpen();

  // ==================== 19. PUENTE DE FRAME ÚNICO BLINDADO E INICIALIZACIÓN v8 ====================
  let lateHookDone = false;
  let lastFrameStamp = -1;

  function updateCinematicsV8Frame(dt = 0.016, elapsed = 0) {
    // Evitar doble ejecución si se enganchó tanto a V7 como a U10 en el mismo frame
    if (elapsed > 0 && elapsed === lastFrameStamp) return;
    lastFrameStamp = elapsed;

    safeRun('cineV8.lateHook', () => {
      if (!lateHookDone && window.U10 && window.U10.booted) {
        lateHookDone = true;
        if (window.bossHardcoreSys) {
          window.bossHardcoreSys.installed = false;
          window.bossHardcoreSys.install();
        }
        if (window.perfSmoothSys) {
          window.perfSmoothSys.installed = false;
          window.perfSmoothSys.install();
        }
        papayaVaultSys._hooksInstalled = false;
        papayaVaultSys.installCombatHooks();
      }
    });

    safeRun('cineV8.patchVisuals', () => {
      if (typeof patchRuntimeVisualBugsV8 === 'function') patchRuntimeVisualBugsV8();
    });
    safeRun('cineV8.cyclopsUI', () => {
      if (window.cyclopsSys && typeof window.cyclopsSys.update === 'function') window.cyclopsSys.update();
    });
    safeRun('cineV8.cyclopsScorch', () => {
      if (window.cyclopsPeakUpgrade && typeof window.cyclopsPeakUpgrade.update === 'function') {
        window.cyclopsPeakUpgrade.update(dt, elapsed);
      }
    });
    safeRun('cineV8.bossHardcore', () => {
      if (window.bossHardcoreSys && typeof window.bossHardcoreSys.update === 'function') {
        window.bossHardcoreSys.update(dt);
      }
    });
    safeRun('cineV8.perfSmooth', () => {
      if (window.perfSmoothSys && typeof window.perfSmoothSys.update === 'function') {
        window.perfSmoothSys.update(dt);
      }
    });
    safeRun('cineV8.papayaTick', () => papayaVaultSys.tick());
  }
  window.updateCinematicsV8Frame = updateCinematicsV8Frame;

  function attachCinematicsFrameBridge() {
    let attached = false;
    if (window.V7 && typeof window.V7.updateFrame === 'function' && !window.V7.updateFrame._cineV8Bridge) {
      const _origV7 = window.V7.updateFrame.bind(window.V7);
      window.V7.updateFrame = function (dt, t) {
        safeRun('V7.updateFrame', () => _origV7(dt, t));
        updateCinematicsV8Frame(dt, t);
      };
      window.V7.updateFrame._cineV8Bridge = true;
      attached = true;
    }
    if (!attached && window.U10 && typeof window.U10.updateFrame === 'function' && !window.U10.updateFrame._cineV8Bridge) {
      const _origU10 = window.U10.updateFrame.bind(window.U10);
      window.U10.updateFrame = function (dt, t) {
        safeRun('U10.updateFrame', () => _origU10(dt, t));
        updateCinematicsV8Frame(dt, t);
      };
      window.U10.updateFrame._cineV8Bridge = true;
      attached = true;
    }
    return attached;
  }

  function initCinematicsSystem() {
    safeRun('init.audioLayers', () => { if (typeof initCinematicAudioAndLayers === 'function') initCinematicAudioAndLayers(); });
    safeRun('init.phone011', () => { if (typeof phone011 !== 'undefined' && phone011.init) phone011.init(); });
    safeRun('init.paSystem', () => { if (typeof paSystem !== 'undefined' && paSystem.startLoop) paSystem.startLoop(); });
    safeRun('init.v8Hooks', () => { if (typeof installV8PowerAndBalanceHooks === 'function') installV8PowerAndBalanceHooks(); });
    safeRun('init.cyclopsPeak', () => { if (window.cyclopsPeakUpgrade) window.cyclopsPeakUpgrade.install(); });
    safeRun('init.papayaVault', () => papayaVaultSys.init());

    if (!attachCinematicsFrameBridge()) {
      setTimeout(() => attachCinematicsFrameBridge(), 500);
      setTimeout(() => attachCinematicsFrameBridge(), 1500);
    }
  }
  window.initCinematicsSystem = initCinematicsSystem;
})();
// ==================== FIN DE JS/CINEMATICAS.JS (EDICIÓN UNIFICADA v8 — ARCHIVO COMPLETO) ====================