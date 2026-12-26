// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAIN.JS (EDICIÓN UNIFICADA v8)
// PARTE 1 DE 4: ESTADO COMPARTIDO, DIAGNOSTICO/UI BRIDGE, POSTURA DE JEFES, BUFFS,
//               ESTILO DMC (D→SSS), LOCK-ON 3D + PILL, ESCOMBROS, 5 ACTOS, HUD,
//               TIENDA CON RAREZAS, BITÁCORA 5 ACTOS, RESET GLOBAL Y SKATE PRO
// =================================================================================================
// Compatibilidad directa con:
//   - index.html v8 (window.UIController, #school-clock-pill, #boss-stagger-fill, #btn-help)
//   - styles.css v8 (boss-shielded, boss-staggered, calaca-blue-rule, counter-ready, etc.)
//   - audio.js (V7), mapa.js (v4), personajes.js (v7), cinematicas.js (v7), mejoras_y_pulimiento.js
// =================================================================================================

window.MAIN_V7_LOADED = true;
window.MAIN_V8_LOADED = true;

// ==================== 1. VARIABLES GLOBALES DE CONTROL, CÁMARA Y REFERENCIAS ====================
const keys = {};
let camYaw = 0;
let camPitch = 0.26;
let camDist = 7.4;
let dragCam = false;
let lMX = 0;
let lMY = 0;
let camTouchId = null;
let jumpBuffer = 0;
let dashBuffer = 0;
let atkBuffer = 0;
let nearest = null;
let toastT = null;
let glitchTimer = 0;
let raceRingMesh = null;
let lastMoneyShown = 150;
let lastLevelShown = 1;
let lastToastUrgency = 0;

// Variables de entidades y arenas (preservadas para compatibilidad entre módulos)
let playerCar = null;
let patrolCars = [];
let chaseRingMesh = null;
let chaseBeamMesh = null;
let carGpsArrow = null;
let carPickups = [];
let skateboardMesh = null;
let shieldSphereMesh = null;
let carHudEl = null;
let teacherChaseHudEl = null;
let gammaMinions = [];
let hulkSlamZone = null;
let hulkArenaProps = [];
let hulkBoulders = [];
let hulkCraters = [];
let hulkHeldBoulder = null;
let hulkAuraRing = null;
let cafeZombies = [];
let sansBoss = null;
let sansGasterBlasters = [];
let sansBones = [];
let sansAltarMesh = null;
let psychoAlonso = null;
let psychoClones = [];
let psychoZones = [];
let cursedPcMesh = null;

const benavidesChase = {
  active: false,
  timer: 35.0,
  throwCD: 1.2,
  mesh: null,
  pos: new THREE.Vector3(-32, 0, -30)
};

const cafeMission = {
  active: false,
  wave: 1,
  defeated: 0,
  targetTotal: 9
};

// Constantes de rutas y progresión
const CHASE_POINTS = [
  new THREE.Vector3(38, 0, 107),
  new THREE.Vector3(72, 0, 111),
  new THREE.Vector3(52, 0, 117),
  new THREE.Vector3(0, 0, 117),
  new THREE.Vector3(-56, 0, 117),
  new THREE.Vector3(-76, 0, 108),
  new THREE.Vector3(-24, 0, 106),
  new THREE.Vector3(18, 0, 107)
];

const RACE_COORDS = [
  [-32, 14], [-12, 14], [14, 14], [26, 32], [18, 56],
  [-8, 62], [-28, 48], [-32, -8], [-12, -32], [2, 14]
];

// Helper seguro para enlazar eventos DOM sin romper el arranque si falta un elemento
function safeBind(id, eventName, handler, options) {
  const el = document.getElementById(id);
  if (!el || typeof handler !== 'function') return null;
  el.addEventListener(eventName, handler, options);
  return el;
}

function getUI() {
  return window.UIController || null;
}

// ==================== 2. CAPAS FX, GLITCH, BSOD Y RECOMIENDA DE RECOMPENSAS ====================
function initMainScreenFX() {
  if (typeof initSeniorAudioFX === 'function') initSeniorAudioFX();

  const container = document.getElementById('game-container') || document.body;
  if (!document.getElementById('fx-glitch-overlay')) {
    const gl = document.createElement('div');
    gl.id = 'fx-glitch-overlay';
    container.appendChild(gl);
  }
  if (!document.getElementById('fx-bsod-banner')) {
    const bs = document.createElement('div');
    bs.id = 'fx-bsod-banner';
    bs.innerHTML = ':( ERROR CRÍTICO: ALONSO_CORDURA_NOT_FOUND — 0x0000072H';
    container.appendChild(bs);
  }

  // Reemplazar duplicado #u10-clock-pill si existe el nativo #school-clock-pill de index.html v8
  const nativeClock = document.getElementById('school-clock-pill');
  if (nativeClock && !nativeClock.dataset.v8Bound) {
    nativeClock.dataset.v8Bound = 'true';
    nativeClock.addEventListener('click', () => {
      state.autoDayNight = !state.autoDayNight;
      if (typeof audio !== 'undefined' && audio.playClick) audio.playClick();
      nativeClock.classList.toggle('auto-on', !!state.autoDayNight);
      syncSchoolClockUI();
      showToast(
        state.autoDayNight
          ? '🕒 Ciclo Día/Noche automático de Hermosillo ACTIVADO.'
          : '🕒 Ciclo Día/Noche en modo Manual (usa tecla T para cambiar clima).',
        '#ffd166'
      );
    });
  }
}

function triggerScreenGlitch(dur = 0.35, showBsod = false) {
  const ui = getUI();
  const reduceFlash = ui && typeof ui.getSettings === 'function' && ui.getSettings().reduceFlash;
  glitchTimer = Math.max(glitchTimer, dur);
  const el = document.getElementById('fx-glitch-overlay');
  if (el && !reduceFlash) {
    el.style.opacity = '0.85';
    document.body.classList.add('screen-glitch');
  }
  const bs = document.getElementById('fx-bsod-banner');
  if (bs && showBsod) {
    bs.classList.add('active');
    bs.style.display = 'flex';
  }
  if (typeof audio !== 'undefined' && audio.playGlitch) audio.playGlitch();
}

function hideBsodBanner() {
  const bs = document.getElementById('fx-bsod-banner');
  if (!bs) return;
  bs.classList.remove('active');
  bs.style.display = 'none';
}

function notifyRewardBurst(text) {
  const ui = getUI();
  if (ui && typeof ui.spawnRewardBurst === 'function') {
    ui.spawnRewardBurst(text);
  }
}

function notifyDamageDirection(attackerWorldPos) {
  const ui = getUI();
  if (!ui || typeof ui.triggerDamageDir !== 'function') return;
  if (!attackerWorldPos || !player || !player.pos) {
    ui.triggerDamageDir('bottom');
    return;
  }
  const dx = attackerWorldPos.x - player.pos.x;
  const dz = attackerWorldPos.z - player.pos.z;
  if (Math.hypot(dx, dz) < 0.25) {
    ui.triggerDamageDir('bottom');
    return;
  }
  // Ángulo relativo respecto a hacia dónde mira la cámara (0 = frente/arriba)
  const worldAng = Math.atan2(dx, dz);
  const camFwdX = -Math.sin(camYaw);
  const camFwdZ = -Math.cos(camYaw);
  const camAng = Math.atan2(camFwdX, camFwdZ);
  let rel = worldAng - camAng;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const absRel = Math.abs(rel);
  if (absRel <= Math.PI * 0.25) ui.triggerDamageDir('top');
  else if (absRel >= Math.PI * 0.75) ui.triggerDamageDir('bottom');
  else if (rel > 0) ui.triggerDamageDir('left');
  else ui.triggerDamageDir('right');
}

function markWeaponSlotRecoil(wepIdx) {
  const slot = document.querySelector(`.wep-slot[data-wep="${wepIdx}"]`);
  if (!slot) return;
  slot.classList.remove('firing');
  void slot.offsetWidth;
  slot.classList.add('firing');
  clearTimeout(slot._recoilT);
  slot._recoilT = setTimeout(() => slot.classList.remove('firing'), 180);
}

// ==================== 3. PUENTE DE GUARDADO Y RELOJ ESCOLAR NATIVO ====================
const saveBridge = {
  dirty: false,
  lastHash: '',
  checkTimer: 0,

  markDirty() {
    this.dirty = true;
    const pill = document.getElementById('autosave-status-pill');
    if (pill && !pill.classList.contains('is-unsaved')) {
      pill.classList.add('is-unsaved');
      pill.textContent = 'Cambios sin guardar';
    }
  },

  markClean(labelText) {
    this.dirty = false;
    const pill = document.getElementById('autosave-status-pill');
    if (pill) {
      pill.classList.remove('is-unsaved', 'is-error');
      pill.textContent = labelText || 'Guardado al día';
    }
    const qsBtn = document.getElementById('btn-pause-quicksave');
    if (qsBtn) {
      qsBtn.classList.add('is-saved');
      clearTimeout(qsBtn._svT);
      qsBtn._svT = setTimeout(() => qsBtn.classList.remove('is-saved'), 1400);
    }
  },

  snapshotHash() {
    return `${state.money}|${state.level}|${state.rep}|${state.storyClues ? state.storyClues.size : 0}|${state.bullyDefeated}|${state.hulkDefeated}|${state.electroDefeated}|${state.carChaseDone}|${state.hellQuestDone}|${state.psychoAlonsoDefeated}|${state.sansDefeated}|${state.eggs ? state.eggs.size : 0}`;
  },

  update(dt) {
    this.checkTimer += dt;
    if (this.checkTimer < 2.0) return;
    this.checkTimer = 0;
    const h = this.snapshotHash();
    if (this.lastHash && h !== this.lastHash) {
      this.markDirty();
    }
    this.lastHash = h;
  }
};

// Compatibilidad directa para llamadas desde index.html v8 si U10 aún no carga
window.saveGameToSlot = function (slot) {
  const num = Number(slot) || 1;
  if (window.U10 && window.U10.saveSystem && typeof window.U10.saveSystem.saveSlot === 'function') {
    const ok = window.U10.saveSystem.saveSlot(num, false);
    if (ok) saveBridge.markClean(`Ranura ${num} guardada`);
    return ok;
  }
  try {
    localStorage.setItem(`cbtis011_save_v2_slot_${num}`, JSON.stringify({
      version: 3,
      savedAt: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
      data: {
        charId: state.charId,
        level: state.level,
        xp: state.xp,
        money: state.money,
        rep: state.rep,
        hp: state.hp,
        maxHp: state.maxHp,
        bullyDefeated: !!state.bullyDefeated,
        hulkDefeated: !!state.hulkDefeated,
        electroDefeated: !!state.electroDefeated,
        carChaseDone: !!state.carChaseDone,
        hellQuestDone: !!state.hellQuestDone,
        psychoAlonsoDefeated: !!state.psychoAlonsoDefeated,
        sansDefeated: !!state.sansDefeated,
        storyClues: [...(state.storyClues || [])],
        eggs: [...(state.eggs || [])]
      }
    }));
    saveBridge.markClean(`Ranura ${num} guardada`);
    return true;
  } catch (e) {
    return false;
  }
};

window.loadGameFromSlot = function (slot) {
  const num = Number(slot) || 1;
  if (window.U10 && window.U10.saveSystem && typeof window.U10.saveSystem.loadSlot === 'function') {
    const ok = window.U10.saveSystem.loadSlot(num);
    if (ok) saveBridge.markClean(`Ranura ${num} cargada`);
    return ok;
  }
  try {
    const raw = localStorage.getItem(`cbtis011_save_v2_slot_${num}`);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    const d = parsed.data || parsed;
    Object.assign(state, {
      charId: d.charId || 0,
      level: d.level || 1,
      xp: d.xp || 0,
      money: d.money || 150,
      rep: d.rep || 0,
      hp: d.hp || 100,
      maxHp: d.maxHp || 100,
      bullyDefeated: !!d.bullyDefeated,
      hulkDefeated: !!d.hulkDefeated,
      electroDefeated: !!d.electroDefeated,
      carChaseDone: !!d.carChaseDone,
      hellQuestDone: !!d.hellQuestDone,
      psychoAlonsoDefeated: !!d.psychoAlonsoDefeated,
      sansDefeated: !!d.sansDefeated
    });
    if (Array.isArray(d.storyClues)) state.storyClues = new Set(d.storyClues);
    if (Array.isArray(d.eggs)) state.eggs = new Set(d.eggs);
    saveBridge.markClean(`Ranura ${num} cargada`);
    updateHUD();
    return true;
  } catch (e) {
    return false;
  }
};

function syncSchoolClockUI() {
  const pill = document.getElementById('school-clock-pill');
  const tEl = document.getElementById('clock-time-txt');
  const mEl = document.getElementById('clock-mode-txt');
  if (!pill || !tEl || !mEl) return;

  // Ocultar píldora duplicada que U10 inyecta si ya está la nativa de index.html v8
  const dup = document.getElementById('u10-clock-pill');
  if (dup) dup.style.display = 'none';

  const hFloat = typeof state.schoolHour === 'number' ? state.schoolHour : 9.5;
  const h24 = Math.floor(hFloat) % 24;
  const mins = Math.floor((hFloat - Math.floor(hFloat)) * 60);
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const timeStr = `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
  const tempC = typeof state.hermosilloTempC === 'number' ? state.hermosilloTempC : 39;

  if (state.inMoon) tEl.textContent = '🌕 LUNA • -120°C';
  else if (state.inHell) tEl.textContent = '🔥 INFRAMUNDO • 666°C';
  else if (state.inMoleTunnel) tEl.textContent = '⛏️ SUBSUELO • 29°C';
  else tEl.textContent = `🕒 ${timeStr} • ${tempC}°C`;

  pill.classList.toggle('auto-on', !!state.autoDayNight);
  mEl.textContent = state.autoDayNight ? 'AUTO' : 'MANUAL';
}

// ==================== 4. SISTEMA DE POSTURA / ATURDIMIENTO DE JEFES (postureSys) ====================
const postureSys = {
  bossKey: null,
  value: 0,
  broken: false,
  brokenTimer: 0,
  decayDelay: 0,

  reset(key = null) {
    this.bossKey = key;
    this.value = 0;
    this.broken = false;
    this.brokenTimer = 0;
    this.decayDelay = 0;
    this.syncUI();
  },

  add(amount, bossKey) {
    if (!bossKey) return;
    if (this.bossKey !== bossKey) this.reset(bossKey);
    if (this.broken) return;
    this.value = Math.min(100, this.value + amount);
    this.decayDelay = 2.6;
    if (this.value >= 100) {
      this.breakPosture(bossKey);
    }
    this.syncUI();
  },

  breakPosture(bossKey) {
    this.broken = true;
    this.brokenTimer = 3.6;
    this.value = 100;
    slowMo = Math.max(slowMo, 0.34);
    shakeTimer = Math.max(shakeTimer, 0.36);
    if (typeof audio !== 'undefined' && audio.playParry) audio.playParry();
    else if (typeof audio !== 'undefined' && audio.playCrit) audio.playCrit();

    const active = getActiveCombatTarget();
    if (active && active.pos) {
      spawnShockwave3D(active.pos, 0xffd166, 9.5, 0.45);
      spawnParticles(active.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), 24, 0xffd166, 8, 6, 0.65, 0.22);
      spawnFloatingNum(active.pos.clone().add(new THREE.Vector3(0, 3.6, 0)), '💫 ¡POSTURA ROTA! (x1.65)', '#ffd166');
    }

    if (bossKey === 'electro' && typeof electroBoss !== 'undefined' && electroBoss) {
      electroBoss.stunTimer = Math.max(electroBoss.stunTimer || 0, 3.6);
    }
    if (bossKey === 'hulk' && hulkBoss) {
      hulkBoss.action = 'stunned';
      hulkBoss.actionTimer = Math.max(hulkBoss.actionTimer || 0, 3.4);
    }
    styleSys.add(115, '💫 ¡POSTURA ROTA!');
    notifyRewardBurst('💫 ¡POSTURA ROTA! x1.65 Daño');
    showToast('💫 ¡POSTURA DEL JEFE ROTA! Aprovecha para conectar tu combo o QTE (Q).', '#ffd166');
  },

  getBonusMult(bossKey) {
    return (this.bossKey === bossKey && this.broken) ? 1.65 : 1.0;
  },

  update(dt) {
    if (!this.bossKey) return;
    if (this.broken) {
      this.brokenTimer -= dt;
      if (this.brokenTimer <= 0) {
        this.broken = false;
        this.value = 0;
      }
      this.syncUI();
      return;
    }
    if (this.decayDelay > 0) this.decayDelay -= dt;
    else if (this.value > 0) {
      this.value = Math.max(0, this.value - 9.5 * dt);
    }
    this.syncUI();
  },

  syncUI() {
    const ui = getUI();
    if (!ui || typeof ui.setBossStagger !== 'function') return;
    const lbl = this.broken ? `¡ROTA! ${this.brokenTimer.toFixed(1)}s` : 'POSTURA';
    ui.setBossStagger(this.value, this.broken, lbl);
  }
};

// ==================== 5. TIRA DE BUFFS / DEBUFFS ACTIVOS (buffSys) ====================
const buffSys = {
  container: null,
  _acc: 0,

  ensure() {
    if (this.container) return this.container;
    const card = document.getElementById('status-card');
    if (!card) return null;
    const el = document.createElement('div');
    el.id = 'hud-buff-strip';
    el.className = 'buff-strip';
    el.setAttribute('aria-live', 'polite');
    card.appendChild(el);
    this.container = el;
    return el;
  },

  update(dt) {
    this._acc += dt;
    if (this._acc < 0.2) return;
    this._acc = 0;
    const el = this.ensure();
    if (!el) return;

    const list = [];
    if (state.perfectDodgeTimer > 0.05) {
      list.push({ cls: 'buff-electro', icon: '⚡', txt: `+65% ${state.perfectDodgeTimer.toFixed(1)}s`, exp: state.perfectDodgeTimer < 1.2 });
    }
    if (state.shieldAuraTimer > 0.05) {
      list.push({ cls: 'buff-shield', icon: '🛡️', txt: `Refl ${state.shieldAuraTimer.toFixed(1)}s`, exp: state.shieldAuraTimer < 2.2 });
    }
    if (player.energyDrinkTimer > 0.05) {
      list.push({ cls: 'buff-speed', icon: '🥤', txt: `Vel ${Math.ceil(player.energyDrinkTimer)}s`, exp: player.energyDrinkTimer < 5 });
    }
    if (state.chronoTimer > 0.05) {
      list.push({ cls: 'buff-chrono', icon: '⏳', txt: `Crono ${state.chronoTimer.toFixed(1)}s`, exp: state.chronoTimer < 2.0 });
    }
    if (player.panicTimer > 0.05) {
      list.push({ cls: 'buff-hell', icon: '😱', txt: `Pánico ${player.panicTimer.toFixed(1)}s`, exp: false });
    }
    if (state.doubleBag) {
      list.push({ cls: 'buff-stealth', icon: '🎒', txt: 'Sigilo+', exp: false });
    }

    el.innerHTML = list.map(b =>
      `<span class="buff-badge ${b.cls}${b.exp ? ' expiring' : ''}">${b.icon} ${b.txt}</span>`
    ).join('');
  }
};

// ==================== 6. SISTEMA DE ESTILO DE COMBATE (D → C → B → A → S → SS → SSS) ====================
const styleSys = {
  pts: 0,
  timer: 0,
  rankIdx: 0,
  hudEl: null,
  ranks: [
    { code: 'D', label: 'DESPIERTO', color: '#94a3b8', min: 0, mult: 1.0 },
    { code: 'C', label: 'CHIDO', color: '#38bdf8', min: 80, mult: 1.08 },
    { code: 'B', label: 'BRUTAL', color: '#22c55e', min: 200, mult: 1.15 },
    { code: 'A', label: 'ARRASADOR', color: '#facc15', min: 380, mult: 1.24 },
    { code: 'S', label: 'SALVAJE', color: '#fb923c', min: 620, mult: 1.35 },
    { code: 'SS', label: 'SUPREMO', color: '#f43f5e', min: 920, mult: 1.48 },
    { code: 'SSS', label: '¡LEYENDA 011!', color: '#e879f9', min: 1300, mult: 1.65 }
  ],

  init() {
    if (this.hudEl) return;
    const container = document.getElementById('game-container') || document.body;
    const existing = document.getElementById('style-rank-hud');
    if (existing) {
      this.hudEl = existing;
      return;
    }
    const el = document.createElement('div');
    el.id = 'style-rank-hud';
    Object.assign(el.style, {
      position: 'absolute', right: '18px', top: '120px', zIndex: '36', pointerEvents: 'none',
      display: 'none', flexDirection: 'column', alignItems: 'flex-end',
      background: 'rgba(14,12,24,0.84)', border: '2px solid #fb923c', borderRadius: '14px',
      padding: '8px 14px', minWidth: '134px', boxShadow: '0 8px 24px rgba(0,0,0,0.52)'
    });
    el.innerHTML = `
      <div id="style-letter" style="font-family:'Fredoka',sans-serif;font-size:2.1rem;line-height:1;font-weight:900;color:#fb923c;text-shadow:0 0 14px rgba(251,146,60,0.6);">D</div>
      <div id="style-word" style="font-size:0.68rem;font-weight:800;letter-spacing:1.2px;color:#fff;">DESPIERTO</div>
      <div style="width:100%;height:5px;background:rgba(255,255,255,0.16);border-radius:4px;margin-top:4px;overflow:hidden;">
        <div id="style-bar" style="width:50%;height:100%;background:#fb923c;transition:width 0.1s linear;"></div>
      </div>
      <div id="style-action" style="font-size:0.65rem;color:#cbd5e1;margin-top:3px;">x1.00 Daño</div>
    `;
    container.appendChild(el);
    this.hudEl = el;
  },

  add(amount, actionTxt = '') {
    this.pts = Math.min(1650, this.pts + amount);
    this.timer = 4.8;
    let r = 0;
    for (let i = this.ranks.length - 1; i >= 0; i--) {
      if (this.pts >= this.ranks[i].min) { r = i; break; }
    }
    const leveledUp = r > this.rankIdx;
    this.rankIdx = r;
    if (typeof audio !== 'undefined' && typeof audio.setFlowRank === 'function') audio.setFlowRank(r);
    const rk = this.ranks[r];

    const badge = document.getElementById('style-rank-badge');
    if (badge) badge.textContent = rk.code;

    if (this.hudEl) {
      this.hudEl.style.display = 'flex';
      this.hudEl.style.borderColor = rk.color;
      const lt = document.getElementById('style-letter');
      if (lt) {
        lt.textContent = rk.code;
        lt.style.color = rk.color;
        if (leveledUp) {
          lt.style.transform = 'scale(1.38)';
          setTimeout(() => { if (lt) lt.style.transform = 'scale(1)'; }, 180);
          if (r >= 4) notifyRewardBurst(`🔥 ¡ESTILO ${rk.code} — ${rk.label}!`);
        }
      }
      const sw = document.getElementById('style-word');
      const sb = document.getElementById('style-bar');
      const sa = document.getElementById('style-action');
      if (sw) sw.textContent = rk.label;
      if (sb) sb.style.background = rk.color;
      if (sa) sa.textContent = actionTxt ? `${actionTxt} (x${rk.mult.toFixed(2)})` : `x${rk.mult.toFixed(2)} Daño`;
    }
  },

  onPlayerHit() {
    this.pts = Math.max(0, this.pts * 0.45);
    this.timer = Math.min(this.timer, 2.0);
    let r = 0;
    for (let i = this.ranks.length - 1; i >= 0; i--) {
      if (this.pts >= this.ranks[i].min) { r = i; break; }
    }
    this.rankIdx = r;
    if (typeof audio !== 'undefined' && typeof audio.setFlowRank === 'function') audio.setFlowRank(r);
  },

  getMult() {
    return this.pts > 20 ? this.ranks[this.rankIdx].mult : 1.0;
  },

  update(dt) {
    if (this.pts <= 0) {
      this.rankIdx = 0;
      if (typeof audio !== 'undefined' && typeof audio.setFlowRank === 'function') audio.setFlowRank(0);
      return;
    }
    this.timer -= dt;
    if (this.timer <= 0) this.pts = Math.max(0, this.pts - 180 * dt);
    let r = 0;
    for (let i = this.ranks.length - 1; i >= 0; i--) {
      if (this.pts >= this.ranks[i].min) { r = i; break; }
    }
    this.rankIdx = r;
    if (typeof audio !== 'undefined' && typeof audio.setFlowRank === 'function') audio.setFlowRank(r);

    const badge = document.getElementById('style-rank-badge');
    if (badge) badge.textContent = this.ranks[r].code;

    if (this.hudEl) {
      if (this.pts <= 5) {
        this.pts = 0;
        this.hudEl.style.display = 'none';
      } else {
        const rk = this.ranks[r];
        const nextMin = this.ranks[r + 1] ? this.ranks[r + 1].min : 1650;
        const pct = Math.min(100, Math.max(5, ((this.pts - rk.min) / Math.max(1, nextMin - rk.min)) * 100));
        const sb = document.getElementById('style-bar');
        const lt = document.getElementById('style-letter');
        const sw = document.getElementById('style-word');
        if (sb) sb.style.width = `${pct}%`;
        if (lt) { lt.textContent = rk.code; lt.style.color = rk.color; }
        if (sw) sw.textContent = rk.label;
      }
    }
  }
};

// ==================== 7. LOCK-ON 3D TOTAL (TAB) — INCLUYE GENERADORES, LUNA, TOPO Y DRONES ====================
const lockSys = {
  enabled: false,
  target: null,
  ringMesh: null,
  pillEl: null,

  init() {
    if (!this.ringMesh) {
      const g = new THREE.Group();
      const outer = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.24, 24),
        new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.94 })
      );
      outer.rotation.x = -Math.PI / 2;
      const arrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.72, 4),
        new THREE.MeshBasicMaterial({ color: 0xff4d8d })
      );
      arrow.rotation.x = Math.PI;
      arrow.position.y = 3.2;
      g.add(outer, arrow);
      g.visible = false;
      scene.add(g);
      this.ringMesh = g;
    }

    if (!this.pillEl) {
      const hud = document.getElementById('hud') || document.body;
      const pill = document.createElement('div');
      pill.id = 'lockon-pill';
      pill.className = 'lockon-pill';
      pill.setAttribute('aria-hidden', 'true');
      pill.textContent = '🎯 Sin objetivo';
      hud.appendChild(pill);
      this.pillEl = pill;
    }
  },

  getCandidates() {
    const list = [];
    if (bully && bully.active) list.push({ id: 'bully', name: 'Fer', pos: bully.pos, yOff: 1.5, alive: () => bully.active, info: () => `${Math.max(0, Math.ceil(bully.hp))} HP` });
    if (hulkBoss && hulkBoss.active) list.push({ id: 'hulk', name: 'Hulk Rudolf', pos: hulkBoss.pos, yOff: 2.4, alive: () => hulkBoss.active, info: () => `${Math.max(0, Math.ceil(hulkBoss.hp))} HP` });
    if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
      electroGenerators.forEach((g, idx) => {
        if (g.alive) list.push({ id: 'egen_' + idx, name: `Generador #${idx + 1}`, pos: g.pos, yOff: 2.6, alive: () => g.alive, info: () => `${Math.max(0, Math.ceil(g.hp))} HP` });
      });
      electroOrbs.forEach((o, idx) => {
        if (o.hp > 0) list.push({ id: 'eorb_' + idx, name: 'Orbe Eléctrico', pos: o.pos, yOff: 0.4, alive: () => o.hp > 0, info: () => `${Math.max(0, Math.ceil(o.hp))} HP` });
      });
      list.push({ id: 'electro', name: 'Electro Mateo', pos: electroBoss.pos, yOff: 1.8, alive: () => electroBoss.active, info: () => `${Math.max(0, Math.ceil(electroBoss.hp))} HP` });
    }
    if (sansBoss && sansBoss.active) list.push({ id: 'sans', name: 'El Calaca', pos: sansBoss.pos, yOff: 1.5, alive: () => sansBoss.active, info: () => `${Math.max(0, sansBoss.dodgesLeft)} esq.` });
    if (psychoAlonso && psychoAlonso.active) list.push({ id: 'psycho', name: 'Alonso Psicópata', pos: psychoAlonso.pos, yOff: 1.5, alive: () => psychoAlonso.active, info: () => `${Math.max(0, Math.ceil(psychoAlonso.hp))} HP` });
    psychoClones.forEach((c, idx) => list.push({ id: 'pclone_' + idx, name: `Clon Glitch #${idx + 1}`, pos: c.pos, yOff: 1.4, alive: () => c.hp > 0, info: () => `${Math.max(0, Math.ceil(c.hp))} HP` }));
    gammaMinions.forEach((m, idx) => list.push({ id: 'gm_' + idx, name: 'Slime Gamma', pos: m.pos, yOff: 0.8, alive: () => m.hp > 0, info: () => `${Math.max(0, Math.ceil(m.hp))} HP` }));
    if (state.inHell) {
      hellImps.forEach((imp, idx) => { if (imp.alive) list.push({ id: 'imp_' + idx, name: `Demonio #${idx + 1}`, pos: imp.pos, yOff: 1.4, alive: () => imp.alive, info: () => `${Math.max(0, Math.ceil(imp.hp))} HP` }); });
      if (hellDemon && hellDemon.alive) list.push({ id: 'demon', name: 'Señor Demonio', pos: hellDemon.pos, yOff: 2.8, alive: () => hellDemon.alive, info: () => `${Math.max(0, Math.ceil(hellDemon.hp))} HP` });
    }
    if (state.inMoon && window.U10 && window.U10.moon) {
      const mSys = window.U10.moon;
      if (mSys.shieldCrystals) {
        mSys.shieldCrystals.forEach((c, idx) => {
          if (c.alive) list.push({ id: 'mcry_' + idx, name: `Cristal Lunar #${idx + 1}`, pos: c.pos, yOff: 2.8, alive: () => c.alive, info: () => `${Math.max(0, Math.ceil(c.hp))} HP` });
        });
      }
      if (mSys.lunarDrones) {
        mSys.lunarDrones.forEach((d, idx) => {
          list.push({ id: 'mdr_' + idx, name: `Dron Lunar #${idx + 1}`, pos: d.mesh.position, yOff: 0, alive: () => d.hp > 0, info: () => `${Math.max(0, Math.ceil(d.hp))} HP` });
        });
      }
      if (mSys.boss && mSys.boss.active) {
        list.push({ id: 'moonboss', name: 'Emperador OVNI', pos: mSys.boss.pos, yOff: 0.5, alive: () => mSys.boss.active, info: () => `${Math.max(0, Math.ceil(mSys.boss.hp))} HP` });
      }
    }
    if (state.inMoleTunnel && window.U10 && window.U10.moleTunnel) {
      const tSys = window.U10.moleTunnel;
      tSys.moles.forEach((m, idx) => {
        if (m.alive) list.push({ id: 'mole_' + idx, name: `Hombre Topo #${idx + 1}`, pos: m.pos, yOff: 1.2, alive: () => m.alive, info: () => `${Math.max(0, Math.ceil(m.hp))} HP` });
      });
      if (tSys.boss && tSys.boss.active && !tSys.boss.burrowed) {
        list.push({ id: 'moleking', name: 'El Rey Topo', pos: tSys.boss.pos, yOff: 2.0, alive: () => tSys.boss.active && !tSys.boss.burrowed, info: () => `${Math.max(0, Math.ceil(tSys.boss.hp))} HP` });
      }
    }
    if (window.U10 && window.U10.worldEvents && window.U10.worldEvents.activeEvent && window.U10.worldEvents.activeEvent.type === 'drone_patrol') {
      window.U10.worldEvents.entities.forEach((ent, idx) => {
        if (ent.kind === 'spy_drone' && ent.alive) {
          list.push({ id: 'spy_' + idx, name: 'Dron Espía', pos: ent.mesh.position, yOff: 0, alive: () => ent.alive, info: () => `${Math.max(0, Math.ceil(ent.hp))} HP` });
        }
      });
    }
    if (state.ufoActive) {
      ufoDrones.forEach((d, idx) => list.push({ id: 'drone_' + idx, name: `Dron Alien #${idx + 1}`, pos: d.mesh.position, yOff: 0, alive: () => d.hp > 0, info: () => `${Math.max(0, Math.ceil(d.hp))} HP` }));
      list.push({ id: 'ufo', name: 'Platillo Jefe', pos: ufoBoss.position, yOff: 0, alive: () => state.ufoActive, info: () => `${Math.max(0, Math.ceil(state.ufoHp))} HP` });
    }
    cafeZombies.forEach((z, idx) => { if (z.hp > 0) list.push({ id: 'cz_' + idx, name: 'Alumno Cafeinado', pos: z.pos, yOff: 1.4, alive: () => z.hp > 0, info: () => `${Math.max(0, Math.ceil(z.hp))} HP` }); });
    return list;
  },

  toggle() {
    const cands = this.getCandidates().filter(c => player.pos.distanceTo(c.pos) < 48);
    if (!cands.length) {
      this.clear();
      showToast('🎯 No hay enemigos cerca para fijar objetivo.', '#94a3b8');
      return;
    }
    if (!this.enabled || !this.target) {
      // Priorizar generadores/cristales si el jefe tiene escudo
      cands.sort((a, b) => {
        const prioA = /^(egen_|mcry_)/.test(a.id) ? -10 : 0;
        const prioB = /^(egen_|mcry_)/.test(b.id) ? -10 : 0;
        return (player.pos.distanceTo(a.pos) + prioA) - (player.pos.distanceTo(b.pos) + prioB);
      });
      this.target = cands[0];
      this.enabled = true;
      audio.playClick();
      showToast(`🎯 Objetivo fijado: ${this.target.name} (Tab cambiar/soltar).`, '#ffd166');
    } else {
      const idx = cands.findIndex(c => c.id === this.target.id);
      if (idx >= 0 && idx + 1 < cands.length) {
        this.target = cands[idx + 1];
        audio.playClick();
      } else {
        this.clear();
      }
    }
  },

  clear() {
    this.enabled = false;
    this.target = null;
    if (this.ringMesh) this.ringMesh.visible = false;
    document.body.classList.remove('lockon-active');
  },

  update(dt, elapsed) {
    if (!this.enabled || !this.target || !this.target.alive() || player.pos.distanceTo(this.target.pos) > 54) {
      this.clear();
      return;
    }
    document.body.classList.add('lockon-active');
    if (this.ringMesh) {
      this.ringMesh.visible = true;
      this.ringMesh.position.set(this.target.pos.x, this.target.pos.y + 0.14, this.target.pos.z);
      this.ringMesh.rotation.y += dt * 4.2;
      this.ringMesh.children[1].position.y = (this.target.yOff + 1.5) + Math.sin(elapsed * 8) * 0.22;
    }
    if (this.pillEl) {
      const dist = Math.round(player.pos.distanceTo(this.target.pos));
      const stat = typeof this.target.info === 'function' ? this.target.info() : '';
      this.pillEl.textContent = `🎯 ${this.target.name} • ${stat} • ${dist}m`;
    }
  }
};

// ==================== 8. ESCOMBROS FÍSICOS 3D, PROGRESIÓN, LEALTAD Y 5 ACTOS ====================
const physicalDebris = [];
function spawnPhysicalDebris(origin, count, colorHex, speed = 8, up = 7, size = 0.35, life = 1.6) {
  const geo = new THREE.DodecahedronGeometry(size, 0);
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 });
  const resources = { geo, mat, remaining: count };
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(origin).add(new THREE.Vector3((Math.random() - 0.5) * 0.8, Math.random() * 0.8, (Math.random() - 0.5) * 0.8));
    m.castShadow = true;
    scene.add(m);
    const ang = Math.random() * Math.PI * 2;
    const sp = (0.35 + Math.random() * 0.85) * speed;
    physicalDebris.push({
      mesh: m,
      vel: new THREE.Vector3(Math.cos(ang) * sp, (0.45 + Math.random() * 0.8) * up, Math.sin(ang) * sp),
      rot: new THREE.Vector3((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10),
      resources,
      life, maxLife: life
    });
  }
}

function updatePhysicalDebris(dt) {
  for (let i = physicalDebris.length - 1; i >= 0; i--) {
    const d = physicalDebris[i];
    d.life -= dt;
    d.vel.y -= 21 * dt;
    d.mesh.position.addScaledVector(d.vel, dt);
    d.mesh.rotation.x += d.rot.x * dt;
    d.mesh.rotation.y += d.rot.y * dt;
    d.mesh.rotation.z += d.rot.z * dt;
    if (d.mesh.position.y < 0.18) {
      d.mesh.position.y = 0.18;
      d.vel.y *= -0.42; d.vel.x *= 0.72; d.vel.z *= 0.72;
    }
    if (d.life < 0.45) d.mesh.scale.setScalar(Math.max(0.01, d.life / 0.45));
    if (d.life <= 0) {
      scene.remove(d.mesh);
      physicalDebris.splice(i, 1);
      if (d.resources && --d.resources.remaining === 0) {
        d.resources.geo.dispose();
        d.resources.mat.dispose();
      }
    }
  }
}

function getDmgMult() {
  return (1 + (state.level - 1) * 0.12)
    * (state.hellAura ? 1.25 : 1.0)
    * (state.derekBugFixed ? 1.15 : 1.0)
    * (state.psychoPower ? 1.20 : 1.0)
    * (state.perfectDodgeTimer > 0 ? 1.65 : 1.0)
    * styleSys.getMult();
}

function gainXP(amount) {
  const boosted = Math.round(amount * (1 + (styleSys.rankIdx * 0.08)));
  state.xp += boosted;
  let leveled = false;
  while (state.xp >= state.level * 100) {
    state.xp -= state.level * 100;
    state.level++;
    state.maxHp += 15;
    state.hp = state.maxHp;
    leveled = true;
  }
  if (leveled) {
    player.celebrateTimer = 0.9;
    audio.playFanfare();
    spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 24, 0xffd166, 6, 6, 0.85, 0.22);
    const lvlEl = document.getElementById('hud-lvl');
    if (lvlEl) {
      lvlEl.classList.remove('level-up-flash');
      void lvlEl.offsetWidth;
      lvlEl.classList.add('level-up-flash');
    }
    notifyRewardBurst(`🌟 ¡NIVEL ${state.level}! +15 HP Máx`);
    showToast(`🌟 ¡SUBISTE A NIVEL ${state.level}! +15 Vida Máx y +12% Daño`, '#ffd166');
  }
  updateHUD();
}

function addCombo(stylePts = 38, styleLabel = '') {
  state.combo++;
  state.comboTimer = 3.5;
  const cv = document.getElementById('combo-val');
  const cp = document.getElementById('combo-pill');
  if (cv) cv.textContent = state.combo;
  if (cp) cp.classList.add('active');
  styleSys.add(stylePts, styleLabel || `Combo x${state.combo}`);
}

function addStoryClue(id, label) {
  if (state.storyClues.has(id)) return;
  state.storyClues.add(id);
  const repGain = state.charId === 0 ? Math.round(12 * 1.2) : 12;
  state.rep += repGain;
  gainXP(35);
  audio.playCorrect();
  if (typeof achSys !== 'undefined') achSys.scanState();
  notifyRewardBurst(`🔎 Pista ${state.storyClues.size}/4`);
  showToast(`🔎 Pista del Expediente Guinda (${state.storyClues.size}/4): ${label}`, '#4cc9f0');
  updateHUD();
}

function getLoyaltyScore() {
  const reputation = Math.max(0, Number(state.rep) || 0);
  const rescues = Math.max(0, Number(state.rescuedCount) || 0);
  const pranks = Math.max(0, Number(state.pranksDone) || 0);
  const cargo = Math.max(0, Number(state.cargoSoldTotal) || 0);
  const score = 50 + Math.min(24, Math.floor(reputation / 5)) + Math.min(15, rescues * 5)
    + (state.hellQuestDone ? 8 : 0) - Math.min(50, pranks * 10) - Math.min(24, cargo * 4) - (state.pyroKit ? 15 : 0);
  state.loyaltyScore = Math.max(0, Math.min(100, Math.round(score)));
  return state.loyaltyScore;
}
window.getLoyaltyScore = getLoyaltyScore;

function getCurrentStoryAct() {
  if (state.hellQuestDone || state.carChaseDone) return 5;
  if (state.electroDefeated) return 4;
  if (state.hulkDefeated) return 3;
  if (state.bullyDefeated || state.explosionDone) return 2;
  return 1;
}

function detectZone(x, y, z) {
  if (state.inMoon) return '🌕 La Luna — Base del Emperador OVNI';
  if (state.inMoleTunnel) return '⛏️ Túnel de los Hombres Topo';
  if (state.inHell || x > 160) return '🔥 El Inframundo del 011';
  if (z > 172) return '🏛️ El Centro • Plaza Zaragoza y Catedral';
  if (x > 36 && z > 126) return '🎱 Billar El 011 (Pool Club)';
  if (z > 118) return '🛍️ Plaza Dila Hermosillo';
  if (z > 100) return '🚗 Calle Alfredo Eguiarte';
  if (z > 84) return 'Entrada Alfredo Eguiarte';
  if (z > 64 && Math.abs(x) < 54) return 'Pasillos Guindas';
  if (x > 24 && x < 54 && z > 24 && z < 44) return y > 7 ? 'Azotea Edificio 2 Pisos' : 'Edificio de 2 Pisos';
  if (x < -30 && x > -50 && z < -15 && z > -29) return 'Aula 101';
  if (x < -30 && x > -50 && z < -31 && z > -45) return 'Laboratorio 102';
  if (x < -38 && x > -64 && z > 43 && z < 61) return 'Cancha de Voleibol';
  if (x < -32 && z > 6 && z < 42) return 'Canchas de Básquetbol';
  if (x < -62 && z < -5 && z > -35) return '🛹 Skatepark 011';
  if (x < -60 && z < -76) return '⚽ Cancha Fut 7';
  if (x > -31 && x < -13 && z > 42 && z < 53) return '🍔 Cafetería CBTIS 011';
  if (x > -14 && x < 24 && z > -36 && z < -12) return 'Jardín Central CBTIS 011';
  if (x > 46 && z < 16 && z > -30) return 'Dirección y Biblioteca';
  if (x > 64 && z > 36 && z < 56) return 'Expo de Filosofía';
  if (z < -42 && x > 10 && x < 42) return '⚡ Zona Talleres (Alto Voltaje)';
  if (x > 62 && z < -68) return '🚀 Plataforma Espacial Cuvontes';
  if (z < -68) return 'Zona Norte (Mercado Negro)';
  if (Math.abs(x - 2) < 22 && Math.abs(z - 14) < 18) return 'Gran Domo Central';
  return 'Patio CBTIS 011';
}

// Guía unificada de los 5 Actos + Rutas Secretas
const seniorGuide = {
  getMissions() {
    const clues = state.storyClues ? state.storyClues.size : 0;
    const list = [];

    if (clues < 4) {
      const next = [
        { id: 'andrea', who: 'Andrés (Domo)', pos: new THREE.Vector3(12, 0, 22) },
        { id: 'karen', who: 'Kike (Domo)', pos: new THREE.Vector3(-8, 0, 22) },
        { id: 'izak', who: 'Izak (Biblioteca)', pos: new THREE.Vector3(38, 0, 6) },
        { id: 'roque', who: 'Roque Enroque (Patio)', pos: new THREE.Vector3(20, 0, -4) }
      ].find(t => !state.storyClues.has(t.id));
      if (next) {
        list.push({ title: `Acto I: Lunes en el 011 (${clues}/4)`, step: `Habla con ${next.who} (E) para registrar su pista.`, pos: next.pos, color: 0xffd166 });
      }
    } else if (!state.bullyDefeated) {
      list.push({ title: 'Acto I: Duelo en las Canchas', step: 'Reta a Fer en las Canchas de Básquetbol para recuperar la Llave Maestra.', pos: ARENA_COORDS.fer.clone(), color: 0xe63946 });
    } else if (!state.explosionDone) {
      list.push({ title: 'Acto II: Sabotaje en Lab 102', step: 'Acércate al Laboratorio 102 y evacúa a los atrapados hacia el Domo.', pos: new THREE.Vector3(-40, 0, -38), color: 0xff5400 });
    } else if (!state.hulkDefeated) {
      list.push({ title: 'Acto II: Rescata a Rudolf', step: 'Detrás del Lab 102, estampa a Hulk Rudolf contra los pilares para curarlo.', pos: ARENA_COORDS.hulk.clone(), color: 0x70e000 });
    } else if (!state.electroDefeated) {
      list.push({ title: 'Acto III: Cortocircuito en Talleres', step: 'Destruye los 4 generadores Tesla con Tab cuando Electro Mateo active su escudo.', pos: ARENA_COORDS.electro.clone(), color: 0x00f5ff });
    } else if (!state.carChaseDone) {
      list.push({ title: 'Acto IV: Fuga por Alfredo Eguiarte', step: 'Sube al Auto Deportivo V8 (E) y completa la persecución contra Moto Moto.', pos: ARENA_COORDS.carSpawn.clone(), color: 0x4cc9f0 });
    } else if (!state.hellQuestDone) {
      list.push({
        title: 'Acto IV: El Inframundo del 011',
        step: state.inHell ? `Recupera las boletas (${state.hellSoulsFound}/3) y vence al Señor Demonio.` : 'Entra al portal junto al Lab 102 (-28, -45).',
        pos: state.inHell ? (hellDemon && hellDemon.alive ? hellDemon.pos.clone() : new THREE.Vector3(240, 0.34, 25)) : ARENA_COORDS.hellPortal.clone(),
        color: 0xff5400
      });
    } else if (!state.psychoAlonsoDefeated) {
      list.push({ title: 'Acto V: La Verdad del Servidor', step: 'Investiga la PC Maldita (32, -46) y calma a Alonso Psicópata.', pos: ARENA_COORDS.psycho.clone(), color: 0xff0054 });
    } else {
      list.push({ title: 'Epílogo: Leyendas del CBTIS 011', step: 'Abre el Celular 011 (L) para ver desenlaces, La Luna y rutas secretas.', pos: new THREE.Vector3(2, 0, 22), color: 0xffd166 });
      if (!state.sansDefeated) {
        list.push({ title: 'Secreto: El Calaca (Juicio)', step: 'Busca el Altar del Juicio en el Patio Norte (0, -56).', pos: ARENA_COORDS.sans.clone(), color: 0x00f5ff });
      }
    }
    return list;
  }
};

function getActiveObjective() {
  if (state.inMoon && window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active) {
    return { pos: window.U10.moon.boss.pos, color: 0x9b5de5 };
  }
  if (state.inMoleTunnel && window.U10 && window.U10.moleTunnel && window.U10.moleTunnel.boss && window.U10.moleTunnel.boss.active) {
    return { pos: window.U10.moleTunnel.boss.pos, color: 0xffb703 };
  }
  if (sansBoss && sansBoss.active) return { pos: sansBoss.pos, color: 0x00f5ff };
  if (psychoAlonso && psychoAlonso.active) return { pos: psychoAlonso.pos, color: 0xff0054 };
  if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) return { pos: electroBoss.pos, color: 0x00f5ff };
  if (state.inHell) {
    const soul = hellSouls.find(s => !s.collected);
    if (soul) return { pos: soul.pos, color: 0x06d6a0 };
    const imp = hellImps.find(i => i.alive);
    if (imp) return { pos: imp.pos, color: 0xff5400 };
    if (hellDemon && hellDemon.alive) return { pos: hellDemon.pos, color: 0xef476f };
    return { pos: new THREE.Vector3(240, 0.34, 25), color: 0x4cc9f0 };
  }
  if (state.carChaseActive && chaseRingMesh) return { pos: chaseRingMesh.position, color: 0x4cc9f0 };
  if (state.explosionActive) {
    const v = victims.find(x => !x.rescued && !x.following);
    if (v) return { pos: v.pos, color: 0xff5400 };
    return { pos: new THREE.Vector3(2, 0, 14), color: 0x06d6a0 };
  }
  const missions = seniorGuide.getMissions();
  if (missions.length) return { pos: missions[0].pos, color: missions[0].color };
  return { pos: new THREE.Vector3(2, 0.86, 30), color: 0xffd166 };
}

// ==================== 9. ARMAS, HUD UNIFICADO, SECRETOS, TIENDA Y BITÁCORA 5 ACTOS ====================
function equipWeapon(idx) {
  if (!state.weapons[idx]) {
    showToast('🔒 Arma bloqueada. Cómprala en la Tienda (B)!', '#ef476f');
    return;
  }
  state.curWeapon = idx;
  document.querySelectorAll('.wep-slot').forEach((s, i) => s.classList.toggle('selected', i === idx));
  if (player.mesh) {
    player.mesh.batMesh.visible = (idx === 1);
    player.mesh.gunMesh.visible = (idx >= 2);
    if (idx === 2) player.mesh.gunMesh.material.color.setHex(0xf4a261);
    if (idx === 3) player.mesh.gunMesh.material.color.setHex(0xe63946);
    if (idx === 4) player.mesh.gunMesh.material.color.setHex(0x4cc9f0);
  }
}

function unlockWeapon(idx, name) {
  state.weapons[idx] = true;
  const slot = document.querySelector(`.wep-slot[data-wep="${idx}"]`);
  if (slot) slot.classList.remove('locked');
  equipWeapon(idx);
  notifyRewardBurst(`⚔️ ${name}`);
  showToast(`⚔️ ¡Arma desbloqueada: ${name}!`, '#ffd166');
}

function syncRudolfInfectedUI() {
  const infected = !!(state.rudolfInfected && !state.hulkDefeated);
  const swBtn = document.querySelector('.hud-btn[data-switch="3"]');
  const chCard = document.querySelector('.char-card[data-char="3"]');
  if (swBtn) swBtn.classList.toggle('is-infected', infected);
  if (chCard) {
    chCard.classList.toggle('is-infected', infected);
    chCard.setAttribute('aria-disabled', infected ? 'true' : 'false');
  }
}

function updateHUD() {
  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('hud-money', state.money);
  setTxt('hud-lvl', `Nv.${state.level}`);
  setTxt('hud-cargo', state.cargo);
  setTxt('hud-eggs', `${state.eggs.size}/28`);
  setTxt('hud-baskets', state.baskets);
  setTxt('hud-volley', state.volleyHits);

  const moneyChip = document.querySelector('.chip.gold');
  if (moneyChip) {
    moneyChip.classList.toggle('is-low-cash', state.money < 45);
    if (state.money > lastMoneyShown) {
      moneyChip.classList.remove('is-gain');
      void moneyChip.offsetWidth;
      moneyChip.classList.add('is-gain');
    }
  }
  lastMoneyShown = state.money;
  lastLevelShown = state.level;

  const pc = document.getElementById('hud-pranks-chip');
  if (pc) pc.style.display = state.travesurasUnlocked ? 'inline-flex' : 'none';
  setTxt('hud-pranks', `${state.pranksDone}/${state.pranksTotal}`);
  setTxt('hud-rep', `Rep: ${state.rep}`);

  const hf = document.getElementById('hp-fill');
  const sf = document.getElementById('shield-fill');
  const df = document.getElementById('dash-fill');
  const xf = document.getElementById('xp-fill');
  if (hf) hf.style.width = `${Math.max(0, Math.min(100, (state.hp / Math.max(1, state.maxHp)) * 100))}%`;
  if (sf) sf.style.width = `${Math.max(0, Math.min(100, state.shield))}%`;
  if (df) df.style.width = `${Math.max(0, Math.min(100, player.dashEnergy))}%`;
  if (xf) xf.style.width = `${Math.max(0, Math.min(100, (state.xp / Math.max(1, state.level * 100)) * 100))}%`;

  const pb = document.getElementById('hud-power-badge');
  const hb = document.getElementById('hud-hell-badge');
  const cb = document.getElementById('hud-chrono-badge');
  if (pb) pb.style.display = state.superPower ? 'inline-flex' : 'none';
  if (hb) hb.style.display = state.hellAura ? 'inline-flex' : 'none';
  if (cb) cb.style.display = state.chronoUnlocked ? 'inline-flex' : 'none';

  syncRudolfInfectedUI();
  syncSchoolClockUI();

  const act = getCurrentStoryAct();
  state.storyAct = act;
  document.body.setAttribute('data-act', String(act));

  const qChap = document.getElementById('quest-chapter');
  const qt = document.getElementById('quest-title');
  const qd = document.getElementById('quest-desc');
  if (!qChap || !qt || !qd) return;

  if (state.inMoon && window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active) {
    qChap.textContent = `RUTA SECRETA • LA LUNA (FASE ${window.U10.moon.boss.phase}/5)`;
    qt.textContent = '👑🛸 EMPERADOR OVNI LUNAR';
    qd.textContent = 'Usa la baja gravedad para saltar ondas y rompe los 4 cristales antes de rematar.';
  } else if (state.inMoleTunnel && window.U10 && window.U10.moleTunnel && window.U10.moleTunnel.boss && window.U10.moleTunnel.boss.active) {
    qChap.textContent = `RUTA SECRETA • TÚNEL TOPO (FASE ${window.U10.moleTunnel.boss.phase}/3)`;
    qt.textContent = '⛏️👑 EL REY TOPO';
    qd.textContent = 'No dejes de moverte cuando se entierre y esquiva los picos de roca señalados.';
  } else if (sansBoss && sansBoss.active) {
    qChap.textContent = `RUTA SECRETA • SALA DEL JUICIO (ETAPA ${sansBoss.stage || 1}/5)`;
    qt.textContent = '💀 EL CALACA';
    qd.textContent = `Esquives restantes: ${Math.max(0, sansBoss.dodgesLeft)} • ¡Quédate QUIETO en los huesos azules!`;
  } else if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
    qChap.textContent = `ACTO III • CORTOCIRCUITO (FASE ${electroBoss.phase}/4)`;
    qt.textContent = '⚡ ELECTRO MATEO (Talleres)';
    qd.textContent = electroBoss.phase === 2 ? '¡Destruye los 4 generadores Tesla (Tab) para romper su escudo!' : '¡Esquiva relámpagos en cruz y usa Kameja (O) o Escudo (N)!';
  } else if (psychoAlonso && psychoAlonso.active) {
    qChap.textContent = `ACTO V • SERVIDOR CORRUPTO (ETAPA ${psychoAlonso.stage || 1}/5)`;
    qt.textContent = '🧠💥 ALONSO PSICÓPATA (72h Sin Dormir)';
    qd.textContent = '¡Elimina sus clones glitch en Pantallazo Azul y rompe su postura con QTE (Q)!';
  } else if (state.inHell) {
    qChap.textContent = 'ACTO IV • EL INFRAMUNDO DEL 011';
    qt.textContent = '🔥 Misión: Boletas Perdidas';
    qd.textContent = `Boletas: ${state.hellSoulsFound}/3 • Demonios: ${state.hellImpsDefeated}/3 • Señor Demonio: ${hellDemon && hellDemon.alive ? 'Vivo' : 'Derrotado'}`;
  } else if (state.carChaseActive) {
    qChap.textContent = 'ACTO IV • FUGA EN AUTO V8';
    qt.textContent = '🚨 ¡Escapa por Alfredo Eguiarte y Plaza Dila!';
    qd.textContent = `Puntos: ${state.carCheckpoint}/${CHASE_POINTS.length} • Tiempo: ${Math.max(0, state.carTimer).toFixed(1)}s • Q = EMP`;
  } else if (skateSys.challengeActive) {
    qChap.textContent = "MINIJUEGO • MATI'S PRO SKATER 011";
    qt.textContent = '🛹 ¡Consigue 2,500 pts en trucos!';
    qd.textContent = `Puntos: ${skateSys.challengeScore}/2500 • Tiempo: ${Math.max(0, skateSys.challengeTimer).toFixed(1)}s`;
  } else if (cafeMission.active) {
    qChap.textContent = 'MISIÓN EXTRA • CAFETERÍA EN CAOS';
    qt.textContent = '☕ ¡Detén la Oleada del Café Caducado!';
    qd.textContent = `Calmados: ${cafeMission.defeated}/${cafeMission.targetTotal} • ¡Tu banda te respalda!`;
  } else if (state.raceActive) {
    qChap.textContent = 'MINIJUEGO • CARRERA POR LA PAZ';
    qt.textContent = '🏁 ¡Cruza los 10 Aros Rosas!';
    qd.textContent = `Progreso: ${state.raceIdx}/10 aros • Tiempo: ${Math.max(0, state.raceTimer).toFixed(1)}s`;
  } else if (state.explosionActive) {
    qChap.textContent = 'ACTO II • EMERGENCIA EN LAB 102';
    qt.textContent = '🔥 ¡RESCATA A LOS ATRAPADOS!';
    qd.textContent = `Rescatados: ${state.rescuedCount}/3 — Llévalos bajo el Gran Domo.`;
  } else if (state.storyClues.size < 4) {
    qChap.textContent = `ACTO I • LUNES EN EL 011 (${state.storyClues.size}/4 PISTAS)`;
    qt.textContent = '🔎 Reúne el Expediente Guinda';
    qd.textContent = 'Habla con Andrés, Kike, Izak y Roque Enroque (Celular L para mapa/detalles).';
  } else if (!state.bullyDefeated) {
    qChap.textContent = 'ACTO I • CONFRONTACIÓN EN LAS CANCHAS';
    qt.textContent = '🥊 Derrota a Fer (El Bully)';
    qd.textContent = 'Fer guarda la Llave Maestra. ¡Esquiva con Shift y remata con QTE (Q)!';
  } else if (!state.explosionDone) {
    qChap.textContent = 'ACTO II • SABOTAJE EN EL LAB 102';
    qt.textContent = '🔥 Investiga el Lab 102';
    qd.textContent = 'Acércate al laboratorio para ayudar a evacuar a los alumnos.';
  } else if (!state.hulkDefeated) {
    qChap.textContent = 'ACTO II • SABOTAJE EN EL LAB 102';
    qt.textContent = '☢️ Detén y cura a Hulk Rudolf';
    qd.textContent = 'Hazlo chocar contra los pilares al embestir para aturdirlo (x1.6 daño).';
  } else if (!state.electroDefeated) {
    qChap.textContent = 'ACTO III • CORTOCIRCUITO EN TALLERES';
    qt.textContent = '⚡ Derrota a Electro Mateo (4 Fases)';
    qd.textContent = 'Ve a Talleres (24, -56) y rompe los 4 generadores cuando saque escudo.';
  } else if (!state.carChaseDone) {
    qChap.textContent = 'ACTO IV • FUGA POR HERMOSILLO';
    qt.textContent = '🏎️ Fuga en Auto Deportivo V8';
    qd.textContent = 'Sube al auto (E). Torretas Click/F • Nitro Shift • EMP Q.';
  } else if (!state.hellQuestDone) {
    qChap.textContent = 'ACTO IV • EL INFRAMUNDO DEL 011';
    qt.textContent = '🔥 Conquista el Inframundo';
    qd.textContent = 'Cruza el Portal junto al Lab 102, junta 3 Boletas y vence al Señor Demonio.';
  } else if (!state.psychoAlonsoDefeated) {
    qChap.textContent = 'ACTO V • LA VERDAD DEL SERVIDOR';
    qt.textContent = '🧠 Calma a Alonso Psicópata';
    qd.textContent = 'Investiga la PC Maldita (32, -46) tras 72h en ranked y decide el desenlace.';
  } else {
    qChap.textContent = 'EPÍLOGO • LEYENDAS DEL 011';
    qt.textContent = '🎬 Explora los Finales y Secretos';
    qd.textContent = 'Revisa el Celular 011 (L): El Calaca, La Luna, Túnel Topo y 8 Desenlaces.';
  }
}

function unlockEgg(id, title, desc) {
  if (state.eggs.has(id)) return false;
  state.eggs.add(id);
  audio.playFanfare();
  notifyRewardBurst(`🥚 Secreto ${state.eggs.size}/28: ${title}`);
  showToast(`🥚 SECRETO ${state.eggs.size}/28: ${title} — ${desc}`, '#ff4d8d');
  if (typeof achSys !== 'undefined') achSys.scanState();
  updateHUD();
  return true;
}

// ==================== 10. TIENDA UNIFICADA CON RAREZAS Y BITÁCORA 5 ACTOS ====================
const SHOP_CATALOG = [
  { id: 'bat', cat: 'weapons', rarity: 'rare', name: '🏏 Bat de Aluminio (Arma 2)', desc: 'Golpes pesados cuerpo a cuerpo con estela dorada + Air Slam sísmico.', price: 120, isWep: 1 },
  { id: 'sling', cat: 'weapons', rarity: 'rare', name: '🪃 Resortera Táctica (Arma 3)', desc: 'Canicas rápidas con auto-apuntado Lock-On (Tab).', price: 180, isWep: 2 },
  { id: 'soda', cat: 'weapons', rarity: 'epic', name: '🥤 Cañón SodaBoom (Arma 4)', desc: 'Proyectiles explosivos de soda agitada con daño en área.', price: 280, isWep: 3 },
  { id: 'blaster', cat: 'weapons', rarity: 'legendary', name: '🔫 Blaster Alienígena (Arma 5)', desc: 'Tecnología OVNI de plasma devastador de alta cadencia.', price: 460, isWep: 4 },
  { id: 'skate', cat: 'items', rarity: 'rare', name: '🛹 Patineta Pro Urbana (Tecla K)', desc: 'Trucos aéreos (Kickflip/360), Manual con Shift y combos por dinero.', price: 140 },
  { id: 'pizza', cat: 'items', rarity: 'common', name: '🍕 Pizza Hot-N-Ready', desc: 'Cura el 100% de tu vida al instante.', price: 85 },
  { id: 'shield', cat: 'items', rarity: 'rare', name: '🛡️ Chaleco Escudo Titán', desc: 'Otorga +100 puntos de escudo protector.', price: 115 },
  { id: 'energy', cat: 'items', rarity: 'common', name: '⚡ Bebida Energética Sonora', desc: 'Velocidad x1.5 durante 30 segundos.', price: 90 },
  { id: 'pyro', cat: 'items', rarity: 'epic', name: '🧨 Pirotecnia Clandestina', desc: 'Requisito del Final 3 (junto con 5 Travesuras + Fuga Auto).', price: 300 },
  { id: 'kameja', cat: 'powers', rarity: 'kameja', name: '🔥 KAMEJA v2 (Tecla O • 1 Uso)', desc: 'Rayo colosal de doble hélice con voz anime. Se consume al usarlo; puedes volver a comprarlo.', price: 1200, fixedPrice: true },
  { id: 'genkidama', cat: 'powers', rarity: 'divine', name: '🌌 La Genkidama (Tecla I • 1 Uso)', desc: 'Reúne energía de todo el plantel para desatar una Supernova. Se consume al usarla.', price: 2200, fixedPrice: true }
];

function openShop() {
  const disc = state.charId === 2 ? 0.75 : 1.0;
  const sm = document.getElementById('shop-money');
  const sd = document.getElementById('shop-discount');
  const list = document.getElementById('shop-list');
  const modal = document.getElementById('shop-modal');
  if (!list || !modal) return;

  if (sm) sm.textContent = state.money;
  if (sd) sd.textContent = disc < 1 ? '✨ -25% por Frank (F3)' : '';
  list.innerHTML = '';

  SHOP_CATALOG.forEach(it => {
    const isFullHp = (it.id === 'pizza' && state.hp >= state.maxHp);
    const isFullShield = (it.id === 'shield' && state.shield >= 100);
    const isKamejaReady = (it.id === 'kameja' && state.kamejaOwned);
    const isGenkiReady = (it.id === 'genkidama' && state.genkidamaOwned);
    const owned = (it.isWep && state.weapons[it.isWep]) || (it.id === 'pyro' && state.pyroKit) || (it.id === 'skate' && state.skateboardOwned);
    const blocked = owned || isFullHp || isFullShield || isKamejaReady || isGenkiReady;
    const isUltimate = it.id === 'kameja' || it.id === 'genkidama';
    const price = (it.fixedPrice || isUltimate) ? it.price : Math.round(it.price * disc);
    const canAfford = !blocked && state.money >= price;

    const row = document.createElement('div');
    const rarityCls = it.rarity ? ` rarity-${it.rarity}` : '';
    const stateCls = `${owned || isKamejaReady || isGenkiReady ? ' owned is-equipped' : ''}${canAfford ? ' can-afford' : (!blocked ? ' cant-afford' : '')}${isUltimate ? ' is-ultimate' : ''}`;
    row.className = `shop-item${rarityCls}${stateCls}`;

    const badgePrice = (!it.fixedPrice && disc < 1 && !owned && !isUltimate)
      ? `<span class="shop-price-tag discounted"><s>$${it.price}</s> $${price}</span>`
      : '';
    row.innerHTML = `<div><b>${it.name}${badgePrice}</b><p>${it.desc}</p></div>`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn' + (canAfford ? ' accent' : '');
    btn.textContent = isKamejaReady ? 'LISTO [O]' : (isGenkiReady ? 'LISTO [I]' : (owned ? 'COMPRADO' : (isFullHp ? 'VIDA LLENA' : (isFullShield ? 'ESCUDO LLENO' : `$${price}`))));
    btn.disabled = blocked || state.money < price;
    btn.onclick = () => {
      state.money -= price;
      if (window.U10 && window.U10.stats) window.U10.stats.data.totalMoneySpent += price;
      audio.playMoney();

      if (it.isWep) unlockWeapon(it.isWep, it.name);
      else if (it.id === 'kameja') {
        state.kamejaOwned = true;
        if (typeof kamejaSys !== 'undefined') kamejaSys.refreshBtn();
        if (window.V7 && window.V7.kameja) window.V7.kameja.refreshBtn();
        audio.playFanfare();
        notifyRewardBurst('🔵 ¡KAMEJA LISTO [O]!');
        showToast('🔥 ¡KAMEJA LISTO! Presiona O para desatar el rayo.', '#00f5ff');
      } else if (it.id === 'genkidama') {
        state.genkidamaOwned = true;
        if (window.V7 && window.V7.genkidama) window.V7.genkidama.refreshBtn();
        audio.playFanfare();
        notifyRewardBurst('🌌 ¡GENKIDAMA LISTA [I]!');
        showToast('🌌 ¡GENKIDAMA LISTA! Presiona I para la supernova.', '#ffd166');
      } else if (it.id === 'skate') {
        state.skateboardOwned = true;
        toggleSkateboard();
        showToast('🛹 ¡Patineta Pro desbloqueada! K montar • Espacio/F trucos • Shift Manual.', '#00f5d4');
      } else if (it.id === 'pizza') {
        state.hp = state.maxHp;
        showToast('🍕 ¡Vida al 100%!', '#06d6a0');
      } else if (it.id === 'shield') {
        state.shield = 100;
        showToast('🛡️ ¡Escudo al 100%!', '#4cc9f0');
      } else if (it.id === 'energy') {
        player.energyDrinkTimer = 30;
        showToast('⚡ ¡Turbo de velocidad x1.5 durante 30s!', '#ffd166');
      } else if (it.id === 'pyro') {
        state.pyroKit = true;
        showToast('🧨 ¡Pirotecnia clandestina lista!', '#ef476f');
      }
      saveBridge.markDirty();
      updateHUD();
      openShop();
    };
    row.appendChild(btn);
    list.appendChild(row);
  });

  if (getUI() && typeof getUI().openModal === 'function') getUI().openModal('shop-modal');
  else modal.classList.add('open');
}

function openJournal() {
  const list = document.getElementById('journal-list');
  const modal = document.getElementById('journal-modal');
  if (!list || !modal) return;
  const clues = state.storyClues ? state.storyClues.size : 0;
  const curAct = getCurrentStoryAct();

  const entries = [
    {
      cls: state.bullyDefeated ? 'done' : (curAct === 1 ? 'active' : ''),
      title: `${state.bullyDefeated ? '✅' : '⭐'} Acto I • Lunes en el 011`,
      desc: `Pistas del Expediente Guinda: ${clues}/4 (Andrés, Kike, Izak y Roque Enroque). Jefe: Fer en las Canchas (${state.bullyDefeated ? 'Derrotado' : 'Pendiente'}).`
    },
    {
      cls: state.hulkDefeated ? 'done' : (curAct === 2 ? 'active' : ''),
      title: `${state.hulkDefeated ? '✅' : '☢️'} Acto II • Sabotaje en el Lab 102`,
      desc: `Rescate del incendio (${state.explosionDone ? 'Completado' : 'Pendiente'}) y curación de Hulk Rudolf (${state.hulkDefeated ? 'Curado' : 'Pendiente'}).`
    },
    {
      cls: state.electroDefeated ? 'done' : (curAct === 3 ? 'active' : ''),
      title: `${state.electroDefeated ? '✅' : '⚡'} Acto III • Cortocircuito en Talleres`,
      desc: `Enfrenta a Electro Mateo afuera de Talleres (24, -56). Destruye sus 4 generadores Tesla en Fase 2.`
    },
    {
      cls: (state.carChaseDone && state.hellQuestDone) ? 'done' : (curAct === 4 ? 'active' : ''),
      title: `${(state.carChaseDone && state.hellQuestDone) ? '✅' : '🔥'} Acto IV • Fuga por Hermosillo e Inframundo`,
      desc: `Auto V8: ${state.carChaseDone ? '✅' : '⏳'} • Boletas Infierno: ${state.hellSoulsFound || 0}/3 • Señor Demonio: ${state.hellQuestDone ? '✅' : '⏳'}.`
    },
    {
      cls: state.psychoAlonsoDefeated ? 'done' : (curAct === 5 ? 'active' : ''),
      title: `${state.psychoAlonsoDefeated ? '✅' : '🧠'} Acto V • La Verdad del Servidor`,
      desc: `Investiga la PC Maldita (32, -46) tras 72h en ranked y enfrenta a Alonso Psicópata. Lealtad actual: ${getLoyaltyScore()}%.`
    },
    {
      cls: 'secret' + (state.sansDefeated ? ' done' : ''),
      title: `${state.sansDefeated ? '✅' : '💀'} Ruta Secreta • El Calaca (Sala del Juicio)`,
      desc: 'Patio Norte (0, -56). Esquiva los Gaster Blasters y quédate quieto ante huesos AZULES.'
    },
    {
      cls: 'secret' + (state.moonBossDefeated ? ' done' : ''),
      title: `${state.moonBossDefeated ? '✅' : '🌕'} Ruta Secreta • Proyecto Lunar de Cuvontes`,
      desc: `Piezas del cohete: ${state.moonPartsSet ? state.moonPartsSet.size : 0}/3 • Emperador OVNI Lunar: ${state.moonBossDefeated ? 'Derrotado' : 'Pendiente'}.`
    },
    {
      cls: 'optional' + (state.moleBossDefeated ? ' done' : ''),
      title: `${state.moleBossDefeated ? '✅' : '⛏️'} Opcional • Túnel de los Hombres Topo & El Centro`,
      desc: `Alcantarilla (-8, -48): Rey Topo ${state.moleBossDefeated ? '✅' : '⏳'} • Catedral Plaza Zaragoza: ${state.catedralEggFound ? '✅' : '⏳'}.`
    }
  ];

  list.innerHTML = entries.map(e => `
    <div class="journal-item ${e.cls}">
      <b style="color:#ffd166;font-family:'Fredoka',sans-serif;font-size:0.92rem;">${e.title}</b>
      <p style="font-size:0.75rem;color:#cbd5e1;margin-top:3px;line-height:1.4;">${e.desc}</p>
    </div>
  `).join('');

  if (getUI() && typeof getUI().openModal === 'function') getUI().openModal('journal-modal');
  else modal.classList.add('open');
}

// ==================== 11. LIMPIEZA TOTAL CENTRALIZADA DE JEFES (ANTI-BUGS AL MORIR) ====================
function resetAllBossesSafely() {
  if (typeof resolveQTE === 'function') resolveQTE(false);
  postureSys.reset(null);
  lockSys.clear();
  hideBsodBanner();

  const ui = getUI();
  if (ui && typeof ui.setBossTelegraph === 'function') ui.setBossTelegraph('');

  if (bully && bully.active) {
    bully.active = false;
    bully.enraged = false;
    if (bully.mesh) bully.mesh.bodyWrap.scale.setScalar(1.22);
  }

  if (hulkBoss && hulkBoss.active) {
    hulkBoss.active = false;
    hulkBoss.enraged = false;
    hulkBoss.action = 'idle';
    if (hulkSlamZone) { scene.remove(hulkSlamZone); hulkSlamZone = null; }
    if (hulkHeldBoulder) hulkHeldBoulder.visible = false;
    if (hulkAuraRing) hulkAuraRing.visible = false;
    gammaMinions.forEach(m => scene.remove(m.mesh));
    gammaMinions = [];
    hulkBoulders.forEach(b => scene.remove(b.mesh));
    hulkBoulders = [];
  }

  if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
    if (typeof resetElectroMateo === 'function') resetElectroMateo();
    else electroBoss.active = false;
    setWeather(0);
  }

  if (sansBoss && sansBoss.active) {
    sansBoss.active = false;
    if (sansBoss.mesh) sansBoss.mesh.root.visible = false;
    sansGasterBlasters.forEach(b => scene.remove(b.mesh));
    sansGasterBlasters = [];
    sansBones.forEach(b => scene.remove(b.mesh));
    sansBones = [];
  }

  if (psychoAlonso && psychoAlonso.active) {
    psychoAlonso.active = false;
    if (psychoAlonso.mesh) psychoAlonso.mesh.root.visible = false;
    psychoClones.forEach(c => scene.remove(c.mesh.root));
    psychoClones = [];
    psychoZones.forEach(z => scene.remove(z.mesh));
    psychoZones = [];
  }

  if (state.ufoActive) {
    state.ufoActive = false;
    if (ufoBoss) ufoBoss.visible = false;
    if (ufoShieldMesh) ufoShieldMesh.visible = false;
    ufoDrones.forEach(d => scene.remove(d.mesh));
    ufoDrones = [];
  }

  if (window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active) {
    window.U10.moon.cleanupBossHazards();
    window.U10.moon.boss.active = false;
  }

  if (window.U10 && window.U10.moleTunnel && window.U10.moleTunnel.boss && window.U10.moleTunnel.boss.active) {
    window.U10.moleTunnel.boss.active = false;
    window.U10.moleTunnel.rockPillars.forEach(p => { scene.remove(p.warn); scene.remove(p.mesh); });
    window.U10.moleTunnel.rockPillars = [];
  }

  if (cafeMission.active) {
    cafeMission.active = false;
    cafeZombies.forEach(z => scene.remove(z.mesh.root));
    cafeZombies = [];
  }

  if (benavidesChase.active) {
    benavidesChase.active = false;
    if (teacherChaseHudEl) teacherChaseHudEl.style.display = 'none';
  }

  if (window.V7 && typeof window.V7.purgeAllFX === 'function') window.V7.purgeAllFX();
  const bh = document.getElementById('boss-hud');
  if (bh) bh.classList.remove('active');
  document.body.classList.remove(
    'boss-fer', 'boss-hulk', 'boss-electro', 'boss-demon',
    'boss-sans', 'boss-psycho', 'boss-ovni', 'boss-mole',
    'boss-shielded', 'boss-staggered', 'boss-dodging',
    'boss-titan', 'calaca-blue-rule'
  );
}

// ==================== 12. SISTEMA DE PATINETA PRO URBANA (TONY HAWK) ====================
const skateSys = {
  group: null,
  deckPivot: null,
  wheels: [],
  spinX: 0,
  spinY: 0,
  spinZ: 0,
  leanZ: 0,
  trickCount: 0,
  comboPts: 0,
  comboTimer: 0,
  lastTrickName: '',
  manualTimer: 0,
  challengeActive: false,
  challengeTimer: 45,
  challengeScore: 0,
  hudEl: null,

  build() {
    if (this.group) return this.group;
    const root = new THREE.Group();
    const pivot = new THREE.Group();
    root.add(pivot);

    const gripMat = new THREE.MeshLambertMaterial({ color: 0x16161d });
    const artMat = new THREE.MeshStandardMaterial({ color: 0xff0054, metalness: 0.35, roughness: 0.35 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 1.24), [artMat, artMat, gripMat, artMat, artMat, artMat]);
    deck.position.y = 0.14; deck.castShadow = true; pivot.add(deck);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.055, 0.24), artMat);
    nose.position.set(0, 0.18, 0.68); nose.rotation.x = -0.35; pivot.add(nose);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.055, 0.24), artMat);
    tail.position.set(0, 0.18, -0.68); tail.rotation.x = 0.35; pivot.add(tail);

    const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.025, 1.18), new THREE.MeshBasicMaterial({ color: 0x00f5d4 }));
    neonStrip.position.y = 0.135; pivot.add(neonStrip);

    const truckMat = new THREE.MeshStandardMaterial({ color: 0xd9e2ec, metalness: 0.85, roughness: 0.2 });
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0xffd166 });
    this.wheels = [];
    [0.42, -0.42].forEach(tz => {
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 8), truckMat);
      axle.rotation.z = Math.PI / 2; axle.position.set(0, 0.075, tz); pivot.add(axle);
      [-0.22, 0.22].forEach(wx => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 10), wheelMat);
        w.rotation.z = Math.PI / 2; w.position.set(wx, 0.065, tz); pivot.add(w);
        this.wheels.push(w);
      });
    });

    root.visible = false;
    scene.add(root);
    this.group = root;
    this.deckPivot = pivot;
    skateboardMesh = root;

    const container = document.getElementById('game-container') || document.body;
    const el = document.createElement('div');
    el.id = 'skate-combo-hud';
    Object.assign(el.style, {
      position: 'absolute', bottom: '126px', left: '50%', transform: 'translateX(-50%)',
      zIndex: '39', pointerEvents: 'none', display: 'none', flexDirection: 'column', alignItems: 'center',
      background: 'rgba(18,14,32,0.88)', border: '2px solid #00f5d4', borderRadius: '14px',
      padding: '6px 18px', boxShadow: '0 6px 22px rgba(0,245,212,0.35)'
    });
    el.innerHTML = `
      <div id="skate-trick-title" style="font-family:'Fredoka',sans-serif;font-size:0.95rem;color:#ffd166;font-weight:800;">🛹 KICKFLIP!</div>
      <div id="skate-trick-pts" style="font-size:0.78rem;color:#00f5d4;font-weight:800;">0 pts x1</div>
    `;
    container.appendChild(el);
    this.hudEl = el;
    return root;
  },

  doTrick(kind = 'auto') {
    if (!state.skateboardOn || player.onGround) return false;
    const tricks = [
      { name: '🛹 ¡KICKFLIP!', pts: 180, rx: 0, ry: 0, rz: Math.PI * 2 },
      { name: '🔥 ¡360 HEELFLIP!', pts: 280, rx: 0, ry: Math.PI * 2, rz: Math.PI * 2 },
      { name: '⚡ ¡IMPOSSIBLE 011!', pts: 340, rx: Math.PI * 2, ry: 0, rz: 0 },
      { name: '🌟 ¡SONORA SHUVIT!', pts: 240, rx: 0, ry: Math.PI * 3, rz: 0 }
    ];
    const t = kind === 'ollie'
      ? { name: '🛹 ¡OLLIE ALTO!', pts: 90, rx: -0.4, ry: 0, rz: 0 }
      : tricks[Math.floor(Math.random() * tricks.length)];

    this.spinX += t.rx;
    this.spinY += t.ry;
    this.spinZ += t.rz;
    this.trickCount++;
    this.comboPts += t.pts;
    this.comboTimer = 2.6;
    this.lastTrickName = t.name;

    if (audio.playSkateOllie) audio.playSkateOllie();
    spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 10, 0x00f5d4, 4, 2.5, 0.4, 0.14);
    spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), `${t.name} +${t.pts}`, '#00f5d4');
    styleSys.add(32, t.name);
    this.refreshHud();
    return true;
  },

  refreshHud() {
    if (!this.hudEl) return;
    const mainSkateHud = document.getElementById('skate-hud');
    if (this.comboPts > 0) {
      this.hudEl.style.display = 'flex';
      const tt = document.getElementById('skate-trick-title');
      const tp = document.getElementById('skate-trick-pts');
      if (tt) tt.textContent = this.lastTrickName || '🛹 COMBO SKATE';
      if (tp) tp.textContent = `${this.comboPts} pts × ${Math.max(1, this.trickCount)} = ${this.comboPts * Math.max(1, this.trickCount)} PTS`;
      if (mainSkateHud) {
        mainSkateHud.classList.add('active');
        const sv = document.getElementById('skate-score-val');
        if (sv) sv.textContent = `${this.comboPts * Math.max(1, this.trickCount)} PTS`;
      }
    } else {
      this.hudEl.style.display = 'none';
      if (mainSkateHud && !this.challengeActive) mainSkateHud.classList.remove('active');
    }
  },

  bankCombo() {
    if (this.comboPts <= 0) return;
    const total = this.comboPts * Math.max(1, this.trickCount);
    const cash = Math.min(180, Math.round(total / 25));
    const mainSkateHud = document.getElementById('skate-hud');
    if (cash >= 5) {
      state.money += cash;
      state.rep += Math.max(1, Math.floor(cash / 25));
      gainXP(Math.min(60, Math.round(total / 30)));
      audio.playMoney();
      spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.6, 0)), `🛹 ¡COMBO LIMPIO! +$${cash}`, '#ffd166');
      if (mainSkateHud) {
        mainSkateHud.classList.add('trick-perfect');
        setTimeout(() => mainSkateHud.classList.remove('trick-perfect'), 650);
      }
    }
    if (this.challengeActive) {
      this.challengeScore += total;
      if (this.challengeScore >= 2500) {
        this.challengeActive = false;
        state.skateChallengeDone = true;
        state.money += 320;
        state.rep += 35;
        gainXP(130);
        audio.playFanfare();
        notifyRewardBurst('🛹 ¡RETO SKATE SUPERADO!');
        unlockEgg('proskater', 'Pro Skater del CBTIS 011', '¡Superaste los 2,500 pts en el Reto de Mati! +$320 y +35 Rep.');
      }
      updateHUD();
    }
    this.comboPts = 0;
    this.trickCount = 0;
    this.comboTimer = 0;
    this.refreshHud();
  },

  startChallenge() {
    if (!state.skateboardOwned) {
      state.skateboardOwned = true;
      showToast('🛹 ¡Mati te prestó una Patineta Pro para el reto!', '#00f5d4');
    }
    if (!state.skateboardOn) toggleSkateboard();
    this.challengeActive = true;
    this.challengeTimer = 45.0;
    this.challengeScore = 0;
    this.comboPts = 0;
    this.trickCount = 0;
    updateHUD();
    showToast("🛹 ¡RETO MATI'S PRO SKATER! Salta (Espacio) y haz trucos en el aire con F o Espacio x2 (Meta: 2,500 pts).", '#00f5d4');
  },

  update(dt, speed2d, steerInput) {
    if (!this.group) return;
    this.group.visible = state.skateboardOn && !state.inCar;
    if (this.challengeActive) {
      this.challengeTimer -= dt;
      updateHUD();
      if (this.challengeTimer <= 0) {
        this.challengeActive = false;
        showToast(`⏱️ Fin del Reto Skate (${this.challengeScore}/2500 pts). ¡Vuelve a intentarlo con Mati!`, '#ef476f');
        updateHUD();
      }
    }
    if (!state.skateboardOn || state.inCar) {
      if (this.comboPts > 0) { this.comboPts = 0; this.trickCount = 0; this.refreshHud(); }
      return;
    }

    this.group.position.set(player.pos.x, player.pos.y, player.pos.z);
    this.group.rotation.y = player.rotY;
    const targetLean = -steerInput * 0.28 * Math.min(1, speed2d / 8);
    this.leanZ += (targetLean - this.leanZ) * Math.min(1, 12 * dt);

    const spinSpd = 15.5 * dt;
    if (Math.abs(this.spinX) > 0.01) this.spinX = Math.sign(this.spinX) * Math.max(0, Math.abs(this.spinX) - spinSpd);
    if (Math.abs(this.spinY) > 0.01) this.spinY = Math.sign(this.spinY) * Math.max(0, Math.abs(this.spinY) - spinSpd);
    if (Math.abs(this.spinZ) > 0.01) this.spinZ = Math.sign(this.spinZ) * Math.max(0, Math.abs(this.spinZ) - spinSpd);

    const doingManual = player.onGround && (keys['ShiftLeft'] || keys['ShiftRight']) && speed2d > 5.0;
    const manualPitch = doingManual ? -0.32 : 0;
    if (doingManual) {
      this.manualTimer += dt;
      if (this.manualTimer > 0.45) {
        this.manualTimer = 0;
        this.comboPts += 65;
        this.comboTimer = 1.6;
        this.lastTrickName = '⚡ MANUAL / GRIND!';
        spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 0.1, 0)), 3, 0xffd166, 3, 1.5, 0.25, 0.09);
        this.refreshHud();
      }
    }
    this.deckPivot.rotation.set(this.spinX + manualPitch, this.spinY, this.spinZ + this.leanZ);
    this.wheels.forEach(w => { w.rotation.x += speed2d * dt * 2.8; });

    if (this.comboPts > 0) {
      if (player.onGround && !doingManual) {
        this.comboTimer -= dt * 1.4;
        if (this.comboTimer <= 0) this.bankCombo();
      } else {
        this.comboTimer = Math.max(this.comboTimer, 1.5);
      }
    }
    if (speed2d > 9 && player.onGround && Math.random() < 0.32) {
      spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 0.08, 0)), 1, 0x00f5d4, 2, 1.2, 0.26, 0.09);
    }
  }
};
// === FIN DE PARTE 1 DE 4 DE JS/MAIN.JS — PEGA LA PARTE 2 JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAIN.JS (EDICIÓN UNIFICADA v8)
// PARTE 2 DE 6: INFRAMUNDO VOLCÁNICO, SEÑOR DEMONIO (5 FASES + POSTURA),
//               AUTO DEPORTIVO V8 (DRIFT, NITRO, PERSECUCIÓN POLICIAL, URGENCIA),
//               VOLEIBOL 2v2, OPERACIÓN MOCHILA, BENAVIDES Y CAFETERÍA EN CAOS
// =================================================================================================

// ==================== 13. INFRAMUNDO VOLCÁNICO AVANZADO Y DEMONIOS ALADOS ====================
const hellSys = {
  enhanced: false,
  embers: null,
  emberGeo: null,
  emberCount: 320,
  lightningLight: null,
  lavaLight: null,
  lightningTimer: 3.5,
  floatingRocks: [],
  lavaPillars: [],
  meteors: [],
  bossExtraCD: 3.2,

  upgradeDemonMesh(m, isBoss = false) {
    if (!m || m._demonUpgraded) return;
    m._demonUpgraded = true;
    const sc = isBoss ? 2.15 : 0.94;
    const darkHornM = new THREE.MeshStandardMaterial({ color: 0x16070c, roughness: 0.45, metalness: 0.35 });
    const glowEyeM = new THREE.MeshBasicMaterial({ color: isBoss ? 0xffd166 : 0xff5400 });
    const wingMembraneM = new THREE.MeshBasicMaterial({ color: isBoss ? 0x6a040f : 0x370617, side: THREE.DoubleSide });
    const wingBoneM = new THREE.MeshLambertMaterial({ color: 0x1c050a });
    const fireM = new THREE.MeshBasicMaterial({ color: 0xff6d00 });

    [-1, 1].forEach(side => {
      const h1 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.46, 7), darkHornM);
      h1.position.set(side * 0.24, 0.38, 0.04); h1.rotation.z = -side * 0.55; h1.rotation.x = -0.25; m.headG.add(h1);
      const h2 = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 7), darkHornM);
      h2.position.set(side * 0.38, 0.62, -0.06); h2.rotation.z = -side * 0.15; h2.rotation.x = -0.45; m.headG.add(h2);
    });
    [-0.12, 0.12].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.06), glowEyeM);
      eye.position.set(ex, 0.03, 0.29); m.headG.add(eye);
    });

    const wings = [];
    [-1, 1].forEach(side => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.24, 0.56, -0.24);
      const bone = new THREE.Mesh(new THREE.BoxGeometry(isBoss ? 1.55 : 0.95, 0.09, 0.09), wingBoneM);
      bone.position.set(side * (isBoss ? 0.78 : 0.48), 0.25, -0.08); bone.rotation.z = side * 0.28; pivot.add(bone);
      const flap = new THREE.Mesh(new THREE.PlaneGeometry(isBoss ? 1.65 : 1.0, isBoss ? 1.15 : 0.72), wingMembraneM);
      flap.position.set(side * (isBoss ? 0.85 : 0.52), -0.08, -0.1); flap.rotation.y = side * 0.25; pivot.add(flap);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 5), darkHornM);
      claw.position.set(side * (isBoss ? 1.55 : 0.95), 0.45, -0.08); claw.rotation.z = -side * 0.6; pivot.add(claw);
      m.upper.add(pivot);
      wings.push({ pivot, side });
    });
    m.demonWings = wings;

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.08, -0.24);
    const tailStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 1.05, 6), darkHornM);
    tailStem.rotation.x = -1.1; tailStem.position.set(0, -0.1, -0.45);
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 4), fireM);
    tailTip.rotation.x = -Math.PI / 2; tailTip.position.set(0, -0.28, -0.98);
    tailPivot.add(tailStem, tailTip);
    m.upper.add(tailPivot);
    m.demonTail = tailPivot;

    if (isBoss) {
      const trident = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.7, 8), darkHornM);
      shaft.position.y = -0.3; trident.add(shaft);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.1), fireM);
      cross.position.y = 1.02; trident.add(cross);
      [-0.32, 0, 0.32].forEach((px, idx) => {
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.07, idx === 1 ? 0.85 : 0.62, 6), fireM);
        prong.position.set(px, idx === 1 ? 1.48 : 1.35, 0); trident.add(prong);
      });
      trident.position.set(0, -0.55, 0.36); trident.rotation.x = Math.PI / 2.6;
      m.rightArm.add(trident); m.trident = trident;

      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 8, 16), fireM);
      crown.rotation.x = Math.PI / 2; crown.position.y = 0.56;
      m.headG.add(crown); m.demonCrown = crown;
      m.bodyWrap.scale.setScalar(sc);
      m.baseScale = sc;
    }
  },

  enhance() {
    if (this.enhanced) return;
    this.enhanced = true;

    if (typeof hellImps !== 'undefined') hellImps.forEach(imp => this.upgradeDemonMesh(imp.mesh, false));
    if (typeof hellDemon !== 'undefined' && hellDemon) {
      this.upgradeDemonMesh(hellDemon.mesh, true);
      hellDemon.maxHp = 1850;
      hellDemon.hp = 1850;
      hellDemon.phase = 1;
    }

    const posArr = new Float32Array(this.emberCount * 3);
    for (let i = 0; i < this.emberCount; i++) {
      posArr[i * 3] = 240 + (Math.random() - 0.5) * 110;
      posArr[i * 3 + 1] = Math.random() * 28;
      posArr[i * 3 + 2] = -12 + (Math.random() - 0.5) * 110;
    }
    this.emberGeo = new THREE.BufferGeometry();
    this.emberGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    this.embers = new THREE.Points(
      this.emberGeo,
      new THREE.PointsMaterial({ color: 0xff7b00, size: 0.42, transparent: true, opacity: 0.88 })
    );
    scene.add(this.embers);

    this.lavaLight = new THREE.PointLight(0xff4800, 2.5, 110);
    this.lavaLight.position.set(240, 3.2, -16);
    scene.add(this.lavaLight);
    this.lightningLight = new THREE.PointLight(0xffccd5, 0, 150);
    this.lightningLight.position.set(240, 34, -20);
    scene.add(this.lightningLight);

    const obsM = new THREE.MeshStandardMaterial({ color: 0x1a0b14, roughness: 0.8 });
    const magmaM = new THREE.MeshBasicMaterial({ color: 0xff4800 });
    [[212, 16], [268, 16], [210, -18], [270, -18], [218, -44], [262, -44]].forEach(([vx, vz], idx) => {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(4.5 + (idx % 2) * 2, 18 + idx * 1.5, 6), obsM);
      spire.position.set(vx, 8, vz); scene.add(spire);
      const crater = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 1.4, 8), magmaM);
      crater.position.set(vx, 16.5 + idx * 0.7, vz); scene.add(crater);
    });

    for (let i = 0; i < 10; i++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4 + Math.random() * 1.6, 0), obsM);
      const basePos = new THREE.Vector3(240 + (Math.random() - 0.5) * 75, 8 + Math.random() * 12, -14 + (Math.random() - 0.5) * 75);
      rock.position.copy(basePos);
      scene.add(rock);
      this.floatingRocks.push({ mesh: rock, baseY: basePos.y, phase: Math.random() * Math.PI * 2 });
    }
  },

  spawnLavaPillar(x, z) {
    const warn = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 2.6, 20),
      new THREE.MeshBasicMaterial({ color: 0xff5400, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    warn.rotation.x = -Math.PI / 2; warn.position.set(x, 0.42, z); scene.add(warn);
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 2.2, 14, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff6d00, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    col.position.set(x, 7, z); col.visible = false; scene.add(col);
    this.lavaPillars.push({ warn, col, pos: new THREE.Vector3(x, 0.4, z), timer: 1.05, erupted: false, life: 1.9, hitDone: false });
  },

  spawnMeteor(targetPos) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), new THREE.MeshBasicMaterial({ color: 0xff3b00 }));
    m.position.set(targetPos.x + (Math.random() - 0.5) * 10, 26, targetPos.z + (Math.random() - 0.5) * 10);
    scene.add(m);
    const vel = targetPos.clone().sub(m.position).normalize().multiplyScalar(22);
    this.meteors.push({ mesh: m, vel, life: 2.6 });
  },

  update(dt, enemyDt, elapsed) {
    if (!this.enhanced) this.enhance();
    if (!state.inHell) return;

    if (this.emberGeo) {
      const arr = this.emberGeo.attributes.position.array;
      for (let i = 0; i < this.emberCount; i++) {
        arr[i * 3 + 1] += (3.2 + (i % 5) * 0.6) * dt;
        arr[i * 3] += Math.sin(elapsed * 2 + i) * 1.1 * dt;
        if (arr[i * 3 + 1] > 28) arr[i * 3 + 1] = 0.2;
      }
      this.emberGeo.attributes.position.needsUpdate = true;
    }

    this.floatingRocks.forEach(r => {
      r.mesh.position.y = r.baseY + Math.sin(elapsed * 1.4 + r.phase) * 1.2;
      r.mesh.rotation.y += dt * 0.35;
    });
    if (this.lavaLight) this.lavaLight.intensity = 2.2 + Math.sin(elapsed * 7) * 0.5;

    this.lightningTimer -= dt;
    if (this.lightningTimer <= 0) {
      this.lightningTimer = 4.5 + Math.random() * 5.0;
      if (this.lightningLight) this.lightningLight.intensity = 9.0;
      if (audio.playHellThunder) audio.playHellThunder();
    } else if (this.lightningLight && this.lightningLight.intensity > 0) {
      this.lightningLight.intensity = Math.max(0, this.lightningLight.intensity - 24 * dt);
    }

    hellImps.forEach((imp, idx) => {
      if (!imp.alive || !imp.mesh) return;
      if (imp.mesh.demonWings) imp.mesh.demonWings.forEach(w => { w.pivot.rotation.y = w.side * (0.35 + Math.sin(elapsed * 11 + idx) * 0.55); });
      if (imp.mesh.demonTail) imp.mesh.demonTail.rotation.y = Math.sin(elapsed * 7 + idx) * 0.45;
      imp.mesh.bodyWrap.position.y = Math.abs(Math.sin(elapsed * 5 + idx)) * 0.25;
    });

    if (hellDemon && hellDemon.alive && hellDemon.mesh) {
      const dm = hellDemon.mesh;
      const enraged = (hellDemon.phase || 1) >= 3;
      if (dm.demonWings) dm.demonWings.forEach(w => { w.pivot.rotation.y = w.side * (0.4 + Math.sin(elapsed * (enraged ? 13 : 8)) * 0.65); });
      if (dm.demonTail) dm.demonTail.rotation.y = Math.sin(elapsed * 6) * 0.5;
      if (dm.demonCrown) dm.demonCrown.rotation.z += dt * 3.5;
      dm.bodyWrap.position.y = 0.25 + Math.sin(elapsed * 3.4) * 0.22;

      if (player.pos.distanceTo(hellDemon.pos) < 30) {
        this.bossExtraCD -= enemyDt;
        if (this.bossExtraCD <= 0) {
          this.bossExtraCD = enraged ? 2.4 : 3.8;
          dm.rightArm.rotation.x = -2.6;
          this.spawnLavaPillar(player.pos.x, player.pos.z);
          if (enraged) {
            this.spawnMeteor(player.pos.clone());
            this.spawnLavaPillar(player.pos.x + (Math.random() - 0.5) * 7, player.pos.z + (Math.random() - 0.5) * 7);
          }
          if (audio.playHellThunder) audio.playHellThunder();
          const ui = getUI();
          if (ui && typeof ui.setBossTelegraph === 'function') {
            ui.setBossTelegraph('🔥 ¡PILARES DE MAGMA! SAL DEL CÍRCULO NARANJA', false);
            setTimeout(() => { if (getUI()) getUI().setBossTelegraph(''); }, 1200);
          }
        } else {
          dm.rightArm.rotation.x *= 0.9;
        }
      }
    }

    for (let i = this.lavaPillars.length - 1; i >= 0; i--) {
      const lp = this.lavaPillars[i];
      lp.timer -= enemyDt;
      if (!lp.erupted) {
        lp.warn.scale.setScalar(0.85 + Math.sin(elapsed * 24) * 0.15);
        if (lp.timer <= 0) {
          lp.erupted = true; lp.col.visible = true; lp.warn.visible = false;
          audio.playExplosion(); shakeTimer = 0.28;
          spawnShockwave3D(lp.pos, 0xff5400, 4.5, 0.4);
          spawnParticles(lp.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 18, 0xff6d00, 7, 10, 0.65, 0.28);
        }
      } else {
        lp.life -= enemyDt;
        lp.col.rotation.y += dt * 8;
        if (!lp.hitDone && player.pos.distanceTo(lp.pos) < 2.7 && player.dashTimer <= 0) {
          lp.hitDone = true;
          damagePlayer(22, lp.pos);
        }
        if (lp.life <= 0) {
          scene.remove(lp.warn);
          scene.remove(lp.col);
          this.lavaPillars.splice(i, 1);
        }
      }
    }

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const mt = this.meteors[i];
      mt.life -= enemyDt;
      mt.mesh.position.addScaledVector(mt.vel, enemyDt);
      mt.mesh.rotation.x += dt * 6;
      mt.mesh.rotation.z += dt * 5;
      if (Math.random() < 0.4) spawnParticles(mt.mesh.position.clone(), 1, 0xff5400, 2, 1, 0.3, 0.2);
      if (mt.mesh.position.y <= 0.6 || mt.life <= 0) {
        audio.playRockSmash(); shakeTimer = 0.3;
        spawnShockwave3D(mt.mesh.position, 0xff4800, 4.8, 0.42);
        spawnPhysicalDebris(mt.mesh.position.clone(), 7, 0xff4800, 7, 6, 0.26, 1.1);
        if (player.pos.distanceTo(mt.mesh.position) < 3.6 && player.dashTimer <= 0) {
          damagePlayer(24, mt.mesh.position);
        }
        scene.remove(mt.mesh);
        this.meteors.splice(i, 1);
      }
    }
  }
};

function enterHell() {
  if (state.inCar) exitCar();
  state.inHell = true;
  state.hellQuestStarted = true;
  player.pos.set(240, 0.5, 22);
  player.velX = 0; player.velZ = 0; player.velY = 0; player.rotY = Math.PI;

  squadAI.forEach((ai, idx) => {
    ai.pos.set(237 + idx * 3, 0.5, 23);
    ai.target.copy(ai.pos);
    ai.mesh.root.position.copy(ai.pos);
    sayBubble(ai, '¡No te dejamos solo en el Infierno, bro!', 3.5);
  });

  skyUniforms.topColor.value.setHex(0x140004);
  skyUniforms.bottomColor.value.setHex(0x9d0208);
  scene.fog = new THREE.FogExp2(0x28040a, 0.0078);
  sunLight.color.setHex(0xff4800); sunLight.intensity = 1.15;
  hemiLight.color.setHex(0xff758f); hemiLight.groundColor.setHex(0x1f0306);
  weatherMat.opacity = 0;
  hellSys.enhance();
  if (typeof expandHellDimension === 'function') expandHellDimension();
  audio.setMode('hell');
  updateHUD();

  if (typeof playHellEnterCinematic === 'function') {
    playHellEnterCinematic(() => showToast('🔥 ¡INFRAMUNDO EXPANDIDO! Recoge las 3 Boletas y vence al Señor Demonio (5 Fases).', '#ff5400'));
  } else {
    audio.playPortal();
    showToast('🔥 ¡Entraste al Inframundo del 011!', '#ff5400');
  }
}

function exitHell() {
  state.inHell = false;
  player.pos.set(-25, 0, -45);
  player.velX = 0; player.velZ = 0; player.velY = 0;
  squadAI.forEach((ai, idx) => {
    ai.pos.set(-22 + idx * 2.5, 0, -43);
    ai.target.copy(ai.pos);
    ai.mesh.root.position.copy(ai.pos);
  });
  hellSys.lavaPillars.forEach(lp => { scene.remove(lp.warn); scene.remove(lp.col); });
  hellSys.lavaPillars = [];
  hellSys.meteors.forEach(mt => scene.remove(mt.mesh));
  hellSys.meteors = [];
  const bh = document.getElementById('boss-hud');
  if (bh) bh.classList.remove('active');
  postureSys.reset(null);
  setWeather(weatherMode);
  audio.playPortal();
  audio.setMode('chill');
  updateHUD();
  showToast('🌀 Regresaste sano y salvo al CBTIS 011.', '#4cc9f0');
}

function checkHellCompletion() {
  if (!state.hellQuestDone && state.hellSoulsFound >= 3 && hellDemon && !hellDemon.alive) {
    state.hellQuestDone = true;
    state.hellAura = true;
    state.money += 620;
    state.rep += 60;
    gainXP(260);
    if (typeof achSys !== 'undefined') achSys.scanState();
    notifyRewardBurst('🔥 ¡AURA INFERNAL [V]!');
    unlockEgg('hell', 'Conquistador del Inframundo', '¡Recuperaste las 3 boletas y venciste al Señor Demonio (5 Fases)! +$620 y Aura Infernal (Tecla V).');
    saveBridge.markDirty();
    updateHUD();
  }
}

function damageHellImp(idx, dmg) {
  const imp = hellImps[idx];
  if (!imp || !imp.alive) return;
  imp.hp -= dmg;
  spawnFloatingNum(imp.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), `-${dmg}`, '#ff9f1c');
  if (imp.hp <= 0) {
    imp.alive = false;
    imp.mesh.root.visible = false;
    state.hellImpsDefeated++;
    state.money += 65;
    gainXP(45);
    audio.playExplosion();
    spawnPhysicalDebris(imp.pos.clone().add(new THREE.Vector3(0, 1, 0)), 8, 0x6a040f, 7, 6, 0.25, 1.0);
    spawnParticles(imp.pos.clone().add(new THREE.Vector3(0, 1, 0)), 18, 0xff5400, 6, 5, 0.65, 0.22);
    showToast(`👿 ¡Demonio derrotado (${state.hellImpsDefeated}/3)! +$65`, '#ff9f1c');
    updateHUD();
  }
}

function damageHellDemon(dmg) {
  if (!hellDemon || !hellDemon.alive) return;
  if (!hellDemon.maxHp || hellDemon.maxHp < 1850) {
    hellDemon.maxHp = 1850;
    hellDemon.hp = Math.min(hellDemon.hp || 1850, 1850);
  }
  if (!hellDemon.phase) hellDemon.phase = 1;

  const finalDmg = Math.round(dmg * postureSys.getBonusMult('demon'));
  hellDemon.hp -= finalDmg;
  postureSys.add(7.5, 'demon');
  spawnFloatingNum(hellDemon.pos.clone().add(new THREE.Vector3(0, 3.6, 0)), `-${finalDmg}`, '#ff4d8d');

  const bh = document.getElementById('boss-hud');
  if (bh) bh.classList.add('active');
  const ui = getUI();
  if (ui && typeof ui.setBossMeta === 'function') ui.setBossMeta('👹', `SEÑOR DEMONIO (FASE ${hellDemon.phase}/5)`);
  if (ui && typeof ui.setBossPhase === 'function') ui.setBossPhase(hellDemon.phase, 5);
  updateBossBar(hellDemon.hp, hellDemon.maxHp);

  const pct = hellDemon.hp / hellDemon.maxHp;
  const phases = [
    { th: 0.80, ph: 2, title: '👹 SEÑOR DEMONIO (FASE 2/5 — PILARES DE MAGMA)', msg: '¡FASE 2! ¡El piso del Inframundo arderá bajo tus tenis!' },
    { th: 0.60, ph: 3, title: '👹🔥 SEÑOR DEMONIO (FASE 3/5 — LLUVIA DE METEORITOS)', msg: '¡FASE 3! ¡Caen rocas volcánicas del techo del Infierno!' },
    { th: 0.40, ph: 4, title: '👹💥 SEÑOR DEMONIO (FASE 4/5 — FURIA DEL EXTRAORDINARIO)', msg: '¡FASE 4! ¡Ningún reprobado sale vivo de mi fortaleza!' },
    { th: 0.20, ph: 5, title: '👹👑 SEÑOR DEMONIO (FASE 5/5 — APOCALIPSIS FINAL)', msg: '¡FASE 5! ¡EL INFRAMUNDO ENTERO ARDERÁ CONTIGO! ¡USA EL KAMEJA!' }
  ];
  for (const pc of phases) {
    if (pct <= pc.th && hellDemon.phase < pc.ph) {
      hellDemon.phase = pc.ph;
      if (audio.playPhaseShift) audio.playPhaseShift();
      if (audio.playHellThunder) audio.playHellThunder();
      shakeTimer = 0.65;
      const bt = document.getElementById('boss-title');
      if (bt) bt.textContent = pc.title;
      if (ui && typeof ui.setBossPhase === 'function') ui.setBossPhase(pc.ph, 5);
      if (pc.ph >= 5) document.body.classList.add('boss-titan');
      spawnShockwave3D(hellDemon.pos, 0xff4800, 14, 0.55);
      if (typeof liveComms !== 'undefined') liveComms.say('Señor Demonio', pc.msg, CINE_PROFILES.demon, '#ff4800', 4.5);
      const waveCount = pc.ph >= 5 ? 5 : 3;
      for (let k = 0; k < waveCount; k++) {
        hellSys.spawnLavaPillar(player.pos.x + (k - Math.floor(waveCount / 2)) * 4.2, player.pos.z + (k % 2 ? 3.5 : -3.5));
        if (pc.ph >= 3) hellSys.spawnMeteor(player.pos.clone().add(new THREE.Vector3((k - 1) * 4, 0, (k % 2 ? -3 : 3))));
      }
    }
  }

  if (hellDemon.hp <= 0) {
    hellDemon.alive = false;
    hellDemon.mesh.root.visible = false;
    resolveQTE(false);
    postureSys.reset(null);
    document.body.classList.remove('boss-demon', 'boss-titan', 'boss-staggered');
    if (bh) bh.classList.remove('active');
    shakeTimer = 0.65;
    audio.playFanfare();
    spawnShockwave3D(hellDemon.pos, 0xffd166, 18, 0.7);
    spawnPhysicalDebris(hellDemon.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 16, 0xff4800, 9, 8, 0.32, 1.4);
    spawnParticles(hellDemon.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 38, 0xffd166, 8, 7, 0.95, 0.28);
    showToast('👹🏆 ¡DERROTASTE AL COLOSAL SEÑOR DEMONIO (5 FASES)!', '#ffd166');
    updateHUD();
    checkHellCompletion();
    if (typeof playHellVictoryCinematic === 'function') {
      playHellVictoryCinematic(() => {
        if (typeof liveComms !== 'undefined') liveComms.say('Don Satán de Cálculo', '¡Malditos reprobados! Me vencieron al Señor Demonio... tomen sus boletas y lárguense.', CINE_PROFILES.satan, '#ff5400', 4.8);
      });
    }
  }
}

// ==================== 14. AUTO DEPORTIVO ARCADE V8 Y PERSECUCIÓN POLICIAL ====================
function buildSportCar3D(bodyHex, isPolice = false) {
  const g = new THREE.Group();
  const bodyPivot = new THREE.Group();
  g.add(bodyPivot);

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, metalness: 0.65, roughness: 0.22 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.78, 4.85), bodyMat);
  body.position.y = 0.66; body.castShadow = true; bodyPivot.add(body);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.80, 4.87), new THREE.MeshBasicMaterial({ color: isPolice ? 0xffffff : 0xffd166 }));
  stripe.position.y = 0.66; bodyPivot.add(stripe);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.64, 2.35), new THREE.MeshStandardMaterial({ color: 0x161822, metalness: 0.5, roughness: 0.2 }));
  cabin.position.set(0, 1.30, -0.18); bodyPivot.add(cabin);

  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.45), new THREE.MeshLambertMaterial({ color: isPolice ? 0x111111 : 0xffd166 }));
  spoiler.position.set(0, 1.28, -2.25); bodyPivot.add(spoiler);

  const headM = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });
  const brakeM = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
  const brakeLights = [];
  [-0.78, 0.78].forEach(lx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.08), headM); hl.position.set(lx, 0.68, 2.44); bodyPivot.add(hl);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.20, 0.08), brakeM); bl.position.set(lx, 0.68, -2.44); bodyPivot.add(bl);
    brakeLights.push(bl);
  });

  const wheels = [];
  const wheelMat = new THREE.MeshLambertMaterial({ color: 0x111115 });
  const rimMat = new THREE.MeshStandardMaterial({ color: isPolice ? 0xd9e2ec : 0xffd166, metalness: 0.85, roughness: 0.18 });
  [[-1.18, 1.5], [1.18, 1.5], [-1.18, -1.5], [1.18, -1.5]].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.30, 12), wheelMat); w.rotation.z = Math.PI / 2; wg.add(w);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.32, 8), rimMat); rim.rotation.z = Math.PI / 2; wg.add(rim);
    wg.position.set(wx, 0.44, wz); g.add(wg); wheels.push(wg);
  });

  const nitroFlame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.6, 8), new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.85 }));
  nitroFlame.rotation.x = -Math.PI / 2; nitroFlame.position.set(0, 0.42, -3.15); nitroFlame.visible = false; bodyPivot.add(nitroFlame);

  let redBar = null, blueBar = null;
  if (isPolice) {
    redBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.3), new THREE.MeshBasicMaterial({ color: 0xff0033 }));
    redBar.position.set(-0.46, 1.75, -0.18); bodyPivot.add(redBar);
    blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.3), new THREE.MeshBasicMaterial({ color: 0x0088ff }));
    blueBar.position.set(0.46, 1.75, -0.18); bodyPivot.add(blueBar);
  }
  return { group: g, bodyPivot, wheels, redBar, blueBar, nitroFlame, brakeLights };
}

function spawnCarRoadPickups() {
  carPickups.forEach(p => scene.remove(p.mesh));
  carPickups = [];
  [
    { pos: new THREE.Vector3(24, 0.9, 111), kind: 'nitro' },
    { pos: new THREE.Vector3(-34, 0.9, 112), kind: 'repair' },
    { pos: new THREE.Vector3(58, 0.9, 115), kind: 'repair' },
    { pos: new THREE.Vector3(-64, 0.9, 114), kind: 'nitro' }
  ].forEach(s => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), new THREE.MeshBasicMaterial({ color: s.kind === 'repair' ? 0x06d6a0 : 0x00f5ff }));
    m.position.copy(s.pos);
    scene.add(m);
    carPickups.push({ mesh: m, pos: s.pos.clone(), kind: s.kind, active: true, respawn: 0 });
  });
}

function enterCar() {
  if (!playerCar || state.inHell || state.inMoon) return;
  state.inCar = true;
  state.skateboardOn = false;
  document.body.classList.add('driving-mode');
  if (skateboardMesh) skateboardMesh.visible = false;
  if (player.mesh) player.mesh.root.visible = false;
  player.pos.copy(playerCar.pos);
  if (carHudEl) carHudEl.style.display = 'flex';
  const newCarHud = document.getElementById('car-hud');
  if (newCarHud) newCarHud.classList.add('active');
  if (audio.playEngineRev) audio.playEngineRev();
  showToast('🏎️ ¡Al volante! WASD conducir • Shift Nitro • Espacio Derrapar • Click/F Torretas • Q EMP • E Bajar.', '#4cc9f0');
}

function exitCar() {
  if (!state.inCar) return;
  state.inCar = false;
  document.body.classList.remove('driving-mode');
  playerCar.speed = 0;
  if (playerCar.nitroFlame) playerCar.nitroFlame.visible = false;
  if (carGpsArrow) carGpsArrow.visible = false;
  if (player.mesh) player.mesh.root.visible = !state.firstPerson;
  const safeZ = Math.min(114, Math.max(96, playerCar.pos.z - 2.8));
  const safeX = Math.max(-80, Math.min(80, playerCar.pos.x));
  player.pos.set(safeX, 0, safeZ);
  player.velX = 0; player.velZ = 0; player.velY = 0;
  if (carHudEl) carHudEl.style.display = 'none';
  const newCarHud = document.getElementById('car-hud');
  if (newCarHud) newCarHud.classList.remove('active', 'nitro-boosting', 'drift-active', 'is-critical-hp', 'is-top-speed');
  if (state.carChaseActive) failCarChase('Abandonaste el auto en medio de la persecución.');
}

function startCarChaseMission() {
  if (state.inHell) exitHell();
  playerCar.pos.copy(ARENA_COORDS.carSpawn);
  playerCar.rotY = Math.PI / 2;
  playerCar.speed = 0;
  playerCar.mesh.position.copy(playerCar.pos);
  playerCar.mesh.rotation.y = playerCar.rotY;
  state.carHp = 100;
  state.carNitro = 100;
  state.carCheckpoint = 0;
  state.carTimer = 85.0;

  const launchChase = () => {
    enterCar();
    state.carChaseActive = true;
    patrolCars[0].pos.set(-42, 0, 112); patrolCars[0].mesh.visible = true; patrolCars[0].ramCD = 2.0; patrolCars[0].stunTimer = 0;
    patrolCars[1].pos.set(55, 0, 114); patrolCars[1].mesh.visible = true; patrolCars[1].ramCD = 2.0; patrolCars[1].stunTimer = 0;
    chaseRingMesh.position.copy(CHASE_POINTS[0]).add(new THREE.Vector3(0, 2.8, 0));
    chaseRingMesh.visible = true;
    if (chaseBeamMesh) { chaseBeamMesh.position.set(CHASE_POINTS[0].x, 16, CHASE_POINTS[0].z); chaseBeamMesh.visible = true; }
    if (carGpsArrow) carGpsArrow.visible = true;
    spawnCarRoadPickups();
    const ci = document.getElementById('car-chase-info');
    if (ci) { ci.style.display = 'block'; ci.textContent = `🚨 Puntos: 0/${CHASE_POINTS.length} • Tiempo: 85.0s • ¡Choca patrullas con Nitro!`; }
    audio.setMode('alert');
    updateHUD();
    showToast('🚨 ¡A FONDO! Sigue la flecha dorada sobre tu auto. Espacio derrapar • Shift Nitro • Q EMP.', '#00f5ff');
  };
  if (typeof playCarChaseIntroCinematic === 'function') playCarChaseIntroCinematic(launchChase);
  else launchChase();
}

function failCarChase(reason) {
  state.carChaseActive = false;
  if (chaseRingMesh) chaseRingMesh.visible = false;
  if (chaseBeamMesh) chaseBeamMesh.visible = false;
  if (carGpsArrow) carGpsArrow.visible = false;
  patrolCars.forEach(p => { p.mesh.visible = false; });
  carPickups.forEach(p => scene.remove(p.mesh));
  carPickups = [];
  const ci = document.getElementById('car-chase-info');
  if (ci) ci.style.display = 'none';
  audio.setMode('chill');
  showToast(`🚨 Persecución fallida: ${reason} ¡Presiona E en el auto para reintentar!`, '#ef476f');
  updateHUD();
}

function winCarChase() {
  state.carChaseActive = false;
  state.carChaseDone = true;
  if (chaseRingMesh) chaseRingMesh.visible = false;
  if (chaseBeamMesh) chaseBeamMesh.visible = false;
  if (carGpsArrow) carGpsArrow.visible = false;
  patrolCars.forEach(p => { p.mesh.visible = false; });
  carPickups.forEach(p => scene.remove(p.mesh));
  carPickups = [];
  const ci = document.getElementById('car-chase-info');
  if (ci) ci.style.display = 'none';
  state.money += 520;
  state.rep += 55;
  gainXP(210);
  notifyRewardBurst('🏁 ¡FUGA COMPLETADA! +$520');
  unlockEgg('drift_king', 'Piloto de Hermosillo', '¡Completaste la Persecución en Auto sin rasguños! +$520 y +55 Rep.');
  saveBridge.markDirty();
  updateHUD();
  if (typeof playCarChaseWinCinematic === 'function') {
    playCarChaseWinCinematic(() => {
      audio.setMode('chill');
      showToast('🏆 ¡Persecución completada! Ahora cruza el Portal al Inframundo junto al Lab 102.', '#06d6a0');
    });
  } else audio.setMode('chill');
}

function updateCarPhysics(dt, mx, mz, elapsed) {
  if (!playerCar) return;
  const accel = -mz;
  const steer = -mx;
  const handbrake = !!keys['Space'];
  const usingNitro = (keys['ShiftLeft'] || keys['ShiftRight']) && state.carNitro > 4 && accel > 0.05;
  const maxSpd = usingNitro ? 42 : 28;
  const isDrifting = handbrake && Math.abs(playerCar.speed) > 10 && Math.abs(steer) > 0.1;

  if (playerCar.nitroFlame) playerCar.nitroFlame.visible = usingNitro;
  if (usingNitro) {
    state.carNitro = Math.max(0, state.carNitro - 28 * dt);
    const back = new THREE.Vector3(-Math.sin(playerCar.rotY), 0, -Math.cos(playerCar.rotY));
    spawnParticles(playerCar.pos.clone().add(new THREE.Vector3(0, 0.45, 0)).addScaledVector(back, 2.5), 2, 0x00f5ff, 4, 1.4, 0.28, 0.22);
  } else {
    state.carNitro = Math.min(100, state.carNitro + (handbrake ? 26 : 14) * dt);
  }

  if (Math.abs(accel) > 0.05) playerCar.speed += accel * (usingNitro ? 54 : 32) * dt;
  else playerCar.speed *= Math.pow(handbrake ? 0.14 : 0.30, dt);
  playerCar.speed = Math.max(-14, Math.min(maxSpd, playerCar.speed));

  const turnRate = handbrake ? 3.45 : 2.55;
  if (Math.abs(playerCar.speed) > 0.5) {
    const dirSign = playerCar.speed >= 0 ? 1 : -1;
    playerCar.rotY += steer * turnRate * dirSign * Math.min(1, Math.abs(playerCar.speed) / 6) * dt;
  }
  if (isDrifting) {
    if (Math.random() < 0.35 && audio.playDrift) audio.playDrift();
    const back = new THREE.Vector3(-Math.sin(playerCar.rotY), 0, -Math.cos(playerCar.rotY));
    spawnParticles(playerCar.pos.clone().add(new THREE.Vector3(0, 0.2, 0)).addScaledVector(back, 1.8), 2, 0xe2e8f0, 3, 2, 0.4, 0.24);
    styleSys.add(6, '🔥 DRIFT 011');
  }

  playerCar.pos.x += Math.sin(playerCar.rotY) * playerCar.speed * dt;
  playerCar.pos.z += Math.cos(playerCar.rotY) * playerCar.speed * dt;
  playerCar.pos.y = 0;

  const minX = -86, maxX = 86, minZ = 101.5, maxZ = 123.5;
  if (playerCar.pos.x < minX) { playerCar.pos.x = minX; playerCar.speed *= 0.72; }
  if (playerCar.pos.x > maxX) { playerCar.pos.x = maxX; playerCar.speed *= 0.72; }
  if (playerCar.pos.z < minZ) { playerCar.pos.z = minZ; playerCar.speed *= 0.72; }
  if (playerCar.pos.z > maxZ) { playerCar.pos.z = maxZ; playerCar.speed *= 0.72; }

  if (playerCar.bodyPivot) {
    const targetRoll = steer * Math.min(1, Math.abs(playerCar.speed) / 22) * (handbrake ? 0.16 : 0.09);
    const targetPitch = usingNitro ? -0.08 : (accel < -0.1 ? 0.07 : 0);
    playerCar.bodyPivot.rotation.z += (targetRoll - playerCar.bodyPivot.rotation.z) * Math.min(1, 10 * dt);
    playerCar.bodyPivot.rotation.x += (targetPitch - playerCar.bodyPivot.rotation.x) * Math.min(1, 10 * dt);
  }
  if (playerCar.brakeLights) {
    const braking = accel < -0.1 || handbrake;
    playerCar.brakeLights.forEach(bl => bl.material.color.setHex(braking ? 0xff002b : 0x590d22));
  }

  playerCar.mesh.position.copy(playerCar.pos);
  playerCar.mesh.rotation.y = playerCar.rotY;
  playerCar.wheels.forEach(w => { w.rotation.x += playerCar.speed * dt * 1.6; });
  player.pos.copy(playerCar.pos);
  player.rotY = playerCar.rotY;

  const kmh = Math.round(Math.abs(playerCar.speed) * 4.5);
  const spEl = document.getElementById('car-speed');
  const hpEl = document.getElementById('car-hp-fill');
  const ntEl = document.getElementById('car-nitro-fill');
  if (spEl) spEl.textContent = `${kmh} km/h`;
  if (hpEl) hpEl.style.width = `${state.carHp}%`;
  if (ntEl) ntEl.style.width = `${state.carNitro}%`;

  // Clases tácticas del HUD unificado del Auto V8 (#car-hud)
  const newCarHud = document.getElementById('car-hud');
  if (newCarHud) {
    newCarHud.classList.toggle('nitro-boosting', usingNitro);
    newCarHud.classList.toggle('drift-active', isDrifting);
    newCarHud.classList.toggle('is-critical-hp', state.carHp <= 30);
    newCarHud.classList.toggle('is-top-speed', kmh >= 150);
    const empCD = state.carEmpCD || 0;
    newCarHud.classList.toggle('is-emp-cooling', empCD > 0.1);
    newCarHud.classList.toggle('is-emp-ready', empCD <= 0.1);
  }
  const mobGas = document.getElementById('mob-gas');
  const mobBrake = document.getElementById('mob-brake');
  const mobNitro = document.getElementById('mob-car-nitro');
  const mobEmp = document.getElementById('mob-car-emp');
  if (mobGas) mobGas.classList.toggle('is-accelerating', accel > 0.05);
  if (mobBrake) mobBrake.classList.toggle('is-braking', accel < -0.05 || handbrake);
  if (mobNitro) mobNitro.classList.toggle('is-nitro-active', usingNitro);
  if (mobEmp) mobEmp.classList.toggle('emp-cooling', (state.carEmpCD || 0) > 0.1);

  if (state.carChaseActive) {
    state.carTimer -= dt;
    chaseRingMesh.rotation.y += dt * 3.2;
    const tgtPt = CHASE_POINTS[state.carCheckpoint];
    if (carGpsArrow && tgtPt) {
      carGpsArrow.visible = true;
      carGpsArrow.position.set(playerCar.pos.x, 3.1 + Math.sin(elapsed * 6) * 0.15, playerCar.pos.z);
      carGpsArrow.rotation.y = Math.atan2(tgtPt.x - playerCar.pos.x, tgtPt.z - playerCar.pos.z);
    }
    const ci = document.getElementById('car-chase-info');
    if (ci) ci.textContent = `🚨 Puntos: ${state.carCheckpoint}/${CHASE_POINTS.length} • Tiempo: ${Math.max(0, state.carTimer).toFixed(1)}s`;

    if (tgtPt && Math.hypot(playerCar.pos.x - tgtPt.x, playerCar.pos.z - tgtPt.z) < 7.6) {
      state.carCheckpoint++;
      state.carNitro = Math.min(100, state.carNitro + 30);
      audio.playCheckpoint();
      styleSys.add(65, '🏁 CHECKPOINT');
      spawnParticles(chaseRingMesh.position.clone(), 24, 0x00f5ff, 8, 5, 0.55, 0.25);
      if (state.carCheckpoint >= CHASE_POINTS.length) { winCarChase(); return; }
      const nextPt = CHASE_POINTS[state.carCheckpoint];
      chaseRingMesh.position.copy(nextPt).add(new THREE.Vector3(0, 2.8, 0));
      if (chaseBeamMesh) chaseBeamMesh.position.set(nextPt.x, 16, nextPt.z);
    }

    carPickups.forEach(pk => {
      if (!pk.active) { pk.respawn -= dt; if (pk.respawn <= 0) { pk.active = true; pk.mesh.visible = true; } return; }
      pk.mesh.rotation.y += dt * 3.5; pk.mesh.position.y = 1.0 + Math.sin(elapsed * 5) * 0.22;
      if (Math.hypot(playerCar.pos.x - pk.pos.x, playerCar.pos.z - pk.pos.z) < 3.8) {
        pk.active = false; pk.mesh.visible = false; pk.respawn = 12; audio.playMoney();
        if (pk.kind === 'repair') { state.carHp = Math.min(100, state.carHp + 35); showToast('🔧 ¡Auto Reparado +35%!', '#06d6a0'); }
        else { state.carNitro = 100; showToast('⚡ ¡NITRO AL 100%!', '#00f5ff'); }
      }
    });

    patrolCars.forEach((p, idx) => {
      if (p.ramCD > 0) p.ramCD -= dt;
      if (p.stunTimer > 0) { p.stunTimer -= dt; p.mesh.rotation.y += dt * 7; return; }
      const toC = new THREE.Vector3(playerCar.pos.x - p.pos.x, 0, playerCar.pos.z - p.pos.z);
      const dist = toC.length();
      if (dist > 0.5) {
        p.rotY = Math.atan2(toC.x, toC.z);
        const pSpd = (18.5 + idx * 1.8) * (state.chronoTimer > 0 ? 0.35 : 1);
        p.pos.x = Math.max(minX, Math.min(maxX, p.pos.x + (toC.x / dist) * pSpd * dt));
        p.pos.z = Math.max(minZ, Math.min(maxZ, p.pos.z + (toC.z / dist) * pSpd * dt));
        p.mesh.position.copy(p.pos);
        p.mesh.rotation.y = p.rotY;
        p.wheels.forEach(w => { w.rotation.x += pSpd * dt * 1.4; });
      }
      if (p.redBar && p.blueBar) {
        const fl = Math.sin(elapsed * 20 + idx) > 0;
        p.redBar.visible = fl;
        p.blueBar.visible = !fl;
      }
      if (dist < 3.4 && p.ramCD <= 0) {
        p.ramCD = 1.9;
        if (usingNitro && Math.abs(playerCar.speed) > 26) {
          p.stunTimer = 2.6;
          p.pos.x -= (toC.x / Math.max(0.5, dist)) * 7;
          p.pos.z -= (toC.z / Math.max(0.5, dist)) * 5;
          shakeTimer = 0.25;
          audio.playRockSmash();
          spawnPhysicalDebris(p.pos.clone().add(new THREE.Vector3(0, 1, 0)), 8, 0x3a86ff, 8, 7, 0.25, 1.0);
          styleSys.add(110, '💥 ¡PATRULLA DERRIBADA!');
          notifyRewardBurst('💥 ¡PATRULLA DERRIBADA! +$40');
          showToast('💥 ¡EMBESTISTE A LA PATRULLA CON NITRO! +$40', '#ffd166');
          state.money += 40;
          updateHUD();
        } else {
          state.carHp = Math.max(0, state.carHp - 14);
          shakeTimer = 0.28;
          audio.playHit(true);
          notifyDamageDirection(p.pos);
          spawnParticles(playerCar.pos.clone().add(new THREE.Vector3(0, 1, 0)), 12, 0xff9f1c, 6, 4, 0.45, 0.2);
          showToast('🚨 ¡Choque con patrulla de Moto Moto! (-14% HP • ¡Usa Nitro para devolver el golpe!)', '#ef476f');
          if (state.carHp <= 0) failCarChase('Las patrullas destrozaron el auto deportivo.');
        }
      }
    });
    if (state.carTimer <= 0 && state.carChaseActive) failCarChase('Se agotó el tiempo de fuga.');
  }
}

// ==================== 15. VOLEIBOL 2v2, OPERACIÓN MOCHILA, BENAVIDES Y CAFETERÍA ====================
function spikeVolleyball() {
  if (!volleyState || volleyCooldown > 0) {
    showToast('🏐 Espera un instante para volver a rematar.', '#f4a261');
    return;
  }
  volleyCooldown = 1.8;
  player.velY = 7.4; player.onGround = false; player.atkTimer = 0.24;
  audio.playVolley();
  state.volleyHits++;
  state.money += 20;
  state.rep += 3;
  gainXP(20);
  volleyState.fromIdx = 0;
  volleyState.toIdx = 2 + Math.floor(Math.random() * 2);
  volleyState.t = 0;
  volleyState.arcH = 4.2;
  spawnParticles(volleyState.ball.position.clone(), 14, 0xffd166, 5, 4, 0.55, 0.18);
  spawnFloatingNum(volleyState.ball.position.clone().add(new THREE.Vector3(0, 1.2, 0)), '¡REMATE PRO! +$20', '#ffd166');
  showToast(`🏐 ¡Remate de voleibol! Van ${state.volleyHits} remates (+$20)`, '#f4a261');
  updateHUD();
}

function startBackpackOp(mode) {
  state.backpackOpActive = true;
  state.backpackOpMode = mode;
  state.backpackOpTimer = 45.0;
  state.backpackInspected = 0;
  suspectQueue.forEach(s => scene.remove(s.mesh.root));
  suspectQueue = [];

  if (mode === 'inspect') {
    for (let i = 0; i < 4; i++) {
      const sp = buildCharMesh({ poloColor: i % 2 ? '#d62828' : '#1d3557', backpackColor: i % 2 ? 0xff4d8d : 0x4cc9f0 });
      const pos = new THREE.Vector3(-4 + i * 2.6, 0, 76);
      sp.root.position.copy(pos);
      const tag = makeTag(sp.root, `Mochila #${i + 1}`, '🎒');
      scene.add(sp.root);
      suspectQueue.push({ mesh: sp, tag, pos, checked: false, hasContraband: i === 1 || i === 3 });
    }
    const bt = document.getElementById('bp-op-title');
    const bd = document.getElementById('bp-op-desc');
    if (bt) bt.textContent = '🎒 OPERACIÓN MOCHILA — COMITÉ ESTUDIANTIL';
    if (bd) bd.textContent = 'Acércate a las 4 mochilas en fila y presiona E para revisarlas (0/4).';
  } else {
    const bt = document.getElementById('bp-op-title');
    const bd = document.getElementById('bp-op-desc');
    if (bt) bt.textContent = '🕶️ OPERACIÓN MOCHILA — EVASIÓN SIGILOSA';
    if (bd) bd.textContent = 'Cruza el arco detector con tu mercancía sin que Moto Moto te atrape (45s).';
    audio.setMode('stealth');
  }
  const hud = document.getElementById('backpack-op-hud');
  if (hud) { hud.classList.add('active'); hud.classList.remove('is-urgent'); }
}

function startTeacherChaseMission() {
  if (state.inHell) exitHell();
  if (state.inCar) exitCar();
  benavidesChase.active = true;
  benavidesChase.timer = 35.0;
  benavidesChase.throwCD = 1.2;
  const bNpc = npcs.find(n => n.name === 'Profe Benavides');
  benavidesChase.mesh = bNpc ? bNpc.mesh : null;
  benavidesChase.pos.set(-32, 0, -30);
  if (teacherChaseHudEl) teacherChaseHudEl.style.display = 'flex';
  audio.setMode('alert');
  showToast('📚 ¡PROFE BENAVIDES SACA EXAMEN SORPRESA! ¡Corre y esquiva sus exámenes 35 segundos!', '#ffd166');
}

function spawnCafeWave(count) {
  for (let i = 0; i < count; i++) {
    const zm = buildCharMesh({
      poloColor: i % 2 ? '#7b1e32' : '#3a0ca3',
      skinColor: '#a7c957', isBully: true, hunch: 0.28, scale: 1.05
    });
    const ang = (i / count) * Math.PI * 2;
    const pos = new THREE.Vector3(-22 + Math.cos(ang) * 10, 0, 48 + Math.sin(ang) * 8);
    zm.root.position.copy(pos);
    const tag = makeTag(zm.root, 'Alumno Hipercafeinado', '☕');
    scene.add(zm.root);
    cafeZombies.push({ mesh: zm, tag, pos, hp: 108, atkCD: 1.1 });
  }
}

function startCafeDefenseMission() {
  if (state.inHell) exitHell();
  if (state.inCar) exitCar();
  const launch = () => {
    cafeZombies.forEach(z => scene.remove(z.mesh.root));
    cafeZombies = [];
    cafeMission.active = true;
    cafeMission.wave = 1;
    cafeMission.defeated = 0;
    cafeMission.targetTotal = 9;
    spawnCafeWave(3);
    audio.setMode('boss');
    updateHUD();
    showToast('☕🔥 ¡EMERGENCIA EN LA CAFETERÍA! 3 oleadas de alumnos pasados de café. ¡Tu banda viene a cubrirte!', '#f77f00');
  };
  if (typeof playCafeChaosCinematic === 'function') playCafeChaosCinematic(launch);
  else launch();
}

function damageCafeZombie(idx, dmg) {
  const z = cafeZombies[idx];
  if (!z || z.hp <= 0) return;
  z.hp -= dmg;
  spawnFloatingNum(z.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), `-${dmg}`, '#ffd166');
  if (z.hp <= 0) {
    scene.remove(z.mesh.root);
    cafeZombies.splice(idx, 1);
    cafeMission.defeated++;
    state.money += 35;
    gainXP(25);
    audio.playHit(true);
    spawnParticles(z.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 14, 0x06d6a0, 5, 4, 0.55, 0.18);
    if (cafeZombies.length === 0 && cafeMission.active) {
      if (cafeMission.defeated < cafeMission.targetTotal) {
        cafeMission.wave++;
        spawnCafeWave(3);
        showToast(`☕ ¡OLEADA ${cafeMission.wave}/3 EN LA CAFETERÍA!`, '#ff9f1c');
      } else {
        cafeMission.active = false;
        state.cafeDefenseDone = true;
        state.money += 320;
        state.rep += 35;
        gainXP(135);
        audio.setMode('chill');
        audio.playFanfare();
        if (typeof achSys !== 'undefined') achSys.scanState();
        notifyRewardBurst('☕ ¡CAFETERÍA SALVADA! +$320');
        unlockEgg('cafe_hero', 'Héroe de la Cafetería', '¡Calmaste a los 9 alumnos hipercafeinados junto con tu banda! +$320 y +35 Rep.');
      }
    }
    updateHUD();
  }
}
// === FIN DE PARTE 2 DE 6 DE JS/MAIN.JS — PEGA LA PARTE 3 JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAIN.JS (EDICIÓN UNIFICADA v8)
// PARTE 3 DE 6: HULK RUDOLF DESTRUCTOR (ACTO II), EL CALACA / SANS (RUTA SECRETA)
//               Y ALONSO PSICÓPATA (ACTO V) — POSTURA, TELEGRAPHS Y ESTADOS TÁCTILES
// =================================================================================================

// Props auxiliares locales de arena (se limpian automáticamente al salir o derrotar al jefe)
let hulkChargeTelegraph = null;
let hulkClapWarnRing = null;
let sansGroundSoulRing = null;
let sansKarmicCalmCD = 0;
let psychoShieldMesh = null;
let psychoLagRings = [];
let psychoSlamWarn = null;

function setBossHudVisuals(bodyCls, icon, title, phaseCur, phaseTotal) {
  document.body.classList.remove(
    'boss-fer', 'boss-hulk', 'boss-electro', 'boss-demon',
    'boss-sans', 'boss-psycho', 'boss-ovni', 'boss-mole'
  );
  if (bodyCls) document.body.classList.add(bodyCls);

  const bh = document.getElementById('boss-hud');
  if (bh) bh.classList.add('active');
  const ui = getUI();
  if (ui && typeof ui.setBossMeta === 'function') ui.setBossMeta(icon, title);
  else {
    const bt = document.getElementById('boss-title');
    if (bt && title) bt.textContent = title;
  }
  if (ui && typeof ui.setBossPhase === 'function' && phaseTotal) {
    ui.setBossPhase(phaseCur, phaseTotal);
  }
}

function setTelegraphText(text, isBlueRule = false, autoClearMs = 0) {
  const ui = getUI();
  if (ui && typeof ui.setBossTelegraph === 'function') {
    ui.setBossTelegraph(text, isBlueRule);
  }
  if (autoClearMs > 0) {
    clearTimeout(setTelegraphText._clearT);
    setTelegraphText._clearT = setTimeout(() => {
      const curUI = getUI();
      if (curUI && typeof curUI.setBossTelegraph === 'function') curUI.setBossTelegraph('');
    }, autoClearMs);
  }
}

function cleanupHulkExtras() {
  if (hulkSlamZone) { scene.remove(hulkSlamZone); hulkSlamZone = null; }
  if (hulkChargeTelegraph) { scene.remove(hulkChargeTelegraph); hulkChargeTelegraph = null; }
  if (hulkClapWarnRing) { scene.remove(hulkClapWarnRing); hulkClapWarnRing = null; }
  if (hulkHeldBoulder) hulkHeldBoulder.visible = false;
  if (hulkAuraRing) hulkAuraRing.visible = false;
  gammaMinions.forEach(m => scene.remove(m.mesh));
  gammaMinions = [];
  hulkBoulders.forEach(b => scene.remove(b.mesh));
  hulkBoulders = [];
  hulkArenaProps.forEach(p => { if (p.intact) scene.remove(p.mesh); });
  hulkArenaProps = [];
}

function cleanupSansExtras() {
  sansGasterBlasters.forEach(b => scene.remove(b.mesh));
  sansGasterBlasters = [];
  sansBones.forEach(b => scene.remove(b.mesh));
  sansBones = [];
  if (sansGroundSoulRing) { scene.remove(sansGroundSoulRing); sansGroundSoulRing = null; }
  document.body.classList.remove('calaca-blue-rule', 'boss-dodging');
}

function cleanupPsychoExtras() {
  psychoClones.forEach(c => scene.remove(c.mesh.root));
  psychoClones = [];
  psychoZones.forEach(z => scene.remove(z.mesh));
  psychoZones = [];
  psychoLagRings.forEach(r => scene.remove(r.mesh));
  psychoLagRings = [];
  if (psychoSlamWarn) { scene.remove(psychoSlamWarn); psychoSlamWarn = null; }
  if (psychoShieldMesh) psychoShieldMesh.visible = false;
  document.body.classList.remove('boss-shielded');
  hideBsodBanner();
}

// ==================== 16. JEFE ACTO II: HULK RUDOLF DESTRUCTOR (4 FASES + PILARES + BARRILES) ====================
function spawnHulkArenaProps() {
  hulkArenaProps.forEach(p => { if (p.intact) scene.remove(p.mesh); });
  hulkArenaProps = [];
  const specs = [
    { x: -64, z: -34, type: 'pillar', color: 0x6c757d },
    { x: -48, z: -34, type: 'pillar', color: 0x6c757d },
    { x: -64, z: -50, type: 'pillar', color: 0x6c757d },
    { x: -48, z: -50, type: 'pillar', color: 0x6c757d },
    { x: -56, z: -31, type: 'barrel', color: 0x38b000 },
    { x: -62, z: -42, type: 'crate', color: 0x8d5b3e },
    { x: -50, z: -44, type: 'crate', color: 0x8d5b3e },
    { x: -56, z: -53, type: 'barrel', color: 0x38b000 },
    { x: -60, z: -38, type: 'barrel', color: 0x70e000 }
  ];
  specs.forEach(s => {
    let mesh;
    if (s.type === 'pillar') {
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 3.8, 1.75),
        new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.85 })
      );
      mesh.position.set(s.x, 1.9, s.z);
    } else if (s.type === 'barrel') {
      const grp = new THREE.Group();
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 1.5, 10),
        new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.45, emissive: 0x1b4332 })
      );
      cyl.position.y = 0.75;
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.06, 6, 16),
        new THREE.MeshBasicMaterial({ color: 0xd9ed92 })
      );
      band.rotation.x = Math.PI / 2;
      band.position.y = 1.08;
      grp.add(cyl, band);
      grp.position.set(s.x, 0, s.z);
      mesh = grp;
    } else {
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.3, 1.5),
        new THREE.MeshLambertMaterial({ color: s.color })
      );
      mesh.position.set(s.x, 0.65, s.z);
    }
    mesh.castShadow = true;
    scene.add(mesh);
    hulkArenaProps.push({
      mesh,
      pos: new THREE.Vector3(s.x, 0, s.z),
      type: s.type,
      color: s.color,
      intact: true
    });
  });
}

function shatterArenaProp(prop, triggeredByPlayer = false) {
  if (!prop || !prop.intact) return;
  prop.intact = false;
  scene.remove(prop.mesh);
  if (audio.playRockSmash) audio.playRockSmash();
  shakeTimer = Math.max(shakeTimer, prop.type === 'barrel' ? 0.44 : 0.34);
  spawnPhysicalDebris(prop.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 12, prop.color, 10, 9, 0.38, 1.7);

  if (prop.type === 'barrel') {
    spawnShockwave3D(prop.pos, 0xb5ff00, 7.6, 0.45);
    spawnParticles(prop.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 26, 0x70e000, 9, 7, 0.8, 0.26);
    if (hulkBoss && hulkBoss.active && hulkBoss.pos.distanceTo(prop.pos) < 7.8) {
      const blastDmg = triggeredByPlayer ? 115 : 85;
      hulkBoss.hp = Math.max(1, hulkBoss.hp - blastDmg);
      postureSys.add(38, 'hulk');
      spawnFloatingNum(prop.pos.clone().add(new THREE.Vector3(0, 2.8, 0)), `💥 BARRIL GAMMA -${blastDmg}!`, '#b5ff00');
      updateBossBar(hulkBoss.hp, hulkBoss.maxHp);
    }
    // Reacción en cadena si hay otro barril cerca
    hulkArenaProps.forEach(other => {
      if (other.intact && other.type === 'barrel' && other.pos.distanceTo(prop.pos) < 6.4) {
        setTimeout(() => shatterArenaProp(other, triggeredByPlayer), 160);
      }
    });
  }
}

function spawnHulkCrater(x, z, radius = 4.2) {
  const cr = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.32, radius, 20),
    new THREE.MeshBasicMaterial({ color: 0x38b000, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  cr.rotation.x = -Math.PI / 2;
  cr.position.set(x, 0.08, z);
  scene.add(cr);
  hulkCraters.push({ mesh: cr, pos: new THREE.Vector3(x, 0, z), radius, life: 6.5, tickCD: 0.8 });
}

function showHulkChargeLine(origin, dir, length = 18) {
  if (hulkChargeTelegraph) { scene.remove(hulkChargeTelegraph); hulkChargeTelegraph = null; }
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd166, transparent: true, opacity: 0.42, side: THREE.DoubleSide
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.6, length), mat);
  plane.rotation.x = -Math.PI / 2;
  const grp = new THREE.Group();
  grp.position.set(origin.x, 0.14, origin.z);
  grp.rotation.y = Math.atan2(dir.x, dir.z);
  plane.position.set(0, 0, length * 0.5);
  grp.add(plane);
  scene.add(grp);
  hulkChargeTelegraph = grp;
}

function startHulkFight() {
  if (state.inCar) exitCar();
  if (!hulkBoss) return;
  cleanupHulkExtras();
  postureSys.reset('hulk');

  player.pos.set(-56, 0, -25);
  player.rotY = Math.PI;
  hulkBoss.pos.copy(ARENA_COORDS.hulk);
  hulkBoss.mesh.root.position.copy(hulkBoss.pos);
  hulkBoss.mesh.root.visible = true;
  hulkBoss.hp = hulkBoss.maxHp = 1280;
  hulkBoss.phase = 1;
  hulkBoss.enraged = false;
  hulkBoss._p2CineDone = false;
  hulkBoss._p4Done = false;
  hulkBoss.action = 'idle';
  hulkBoss.actionTimer = 0;
  hulkBoss.stepShakeCD = 0;
  hulkBoss.chargeDir = new THREE.Vector3();
  hulkBoss._clapped = false;
  hulkCraters.forEach(c => scene.remove(c.mesh));
  hulkCraters = [];
  spawnHulkArenaProps();

  if (!hulkAuraRing) {
    hulkAuraRing = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.55, 24),
      new THREE.MeshBasicMaterial({ color: 0x70e000, transparent: true, opacity: 0.58, side: THREE.DoubleSide })
    );
    hulkAuraRing.rotation.x = -Math.PI / 2;
    scene.add(hulkAuraRing);
  }
  hulkAuraRing.visible = true;

  if (!hulkHeldBoulder) {
    hulkHeldBoulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.25, 0),
      new THREE.MeshStandardMaterial({ color: 0x5c677d, roughness: 0.9, emissive: 0x1b4332 })
    );
    hulkHeldBoulder.visible = false;
    scene.add(hulkHeldBoulder);
  }

  const beginBattle = () => {
    hulkBoss.active = true;
    hulkBoss.timer = 1.1;
    qte.cooldown = 3.2;
    setBossHudVisuals('boss-hulk', '☢️', 'HULK RUDOLF (FASE 1/4 — LAB 102)', 1, 4);
    updateBossBar(hulkBoss.hp, hulkBoss.maxHp);
    setTelegraphText('💡 TIP: HAZLO CHOCAR CON LOS PILARES O REVIENTA LOS BARRILES VERDES', false, 3200);
    audio.setMode('boss');
    updateHUD();
    showToast('☢️ ¡HULK RUDOLF DESATADO! Guíalo a los pilares o revienta barriles gamma para aturdirlo.', '#70e000');
  };
  if (typeof playHulkAccidentCinematic === 'function') playHulkAccidentCinematic(beginBattle);
  else beginBattle();
}

function spawnGammaMinions(count = 2) {
  for (let i = 0; i < count; i++) {
    const g = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 1), new THREE.MeshBasicMaterial({ color: 0x70e000 }));
    const ang = (i / Math.max(1, count)) * Math.PI * 2;
    const pos = new THREE.Vector3(-56 + Math.cos(ang) * 5.2, 0.7, -42 + Math.sin(ang) * 3.5);
    g.position.copy(pos);
    scene.add(g);
    gammaMinions.push({ mesh: g, pos, hp: 105, atkCD: 1.2 + i * 0.2 });
  }
  showToast('☢️ ¡Hulk Rudolf liberó Slimes Gamma! Al vencerlos recuperas +18 HP.', '#70e000');
}

function damageGammaMinion(idx, dmg) {
  const m = gammaMinions[idx];
  if (!m) return;
  m.hp -= dmg;
  spawnFloatingNum(m.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), `-${dmg}`, '#70e000');
  if (m.hp <= 0) {
    audio.playExplosion();
    spawnParticles(m.pos.clone(), 16, 0x70e000, 5, 4, 0.55, 0.2);
    scene.remove(m.mesh);
    gammaMinions.splice(idx, 1);
    state.hp = Math.min(state.maxHp, state.hp + 18);
    spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '+18 HP', '#06d6a0');
    updateHUD();
  }
}

function damageHulk(dmg) {
  if (!hulkBoss || !hulkBoss.active) return;
  const isStunned = hulkBoss.action === 'stunned' || (postureSys.bossKey === 'hulk' && postureSys.broken);
  const finalDmg = Math.round(dmg * (isStunned ? 1.65 : 1.0));
  hulkBoss.hp -= finalDmg;
  if (!isStunned) postureSys.add(7.2, 'hulk');
  if (window.U10 && window.U10.stats) window.U10.stats.data.totalDamageDealt += finalDmg;

  spawnFloatingNum(
    hulkBoss.pos.clone().add(new THREE.Vector3(0, 3.2, 0)),
    isStunned ? `💥 ATURDIDO -${finalDmg}` : `-${finalDmg}`,
    isStunned ? '#ffd166' : '#70e000'
  );
  updateBossBar(hulkBoss.hp, hulkBoss.maxHp);

  const pct = hulkBoss.hp / hulkBoss.maxHp;
  if (pct <= 0.72 && hulkBoss.phase === 1) {
    hulkBoss.phase = 2;
    hulkBoss.action = 'roar';
    hulkBoss.actionTimer = 1.0;
    setBossHudVisuals('boss-hulk', '☢️', 'HULK RUDOLF (FASE 2/4 — APLASTADOR SÍSMICO)', 2, 4);
    if (!hulkBoss._p2CineDone && typeof playHulkPhase2Cinematic === 'function') {
      hulkBoss._p2CineDone = true;
      playHulkPhase2Cinematic(() => {
        if (typeof liveComms !== 'undefined') liveComms.say('Hulk Rudolf', '¡HULK RUDOLF ROMPER TODO! ¡ABRAZO ATÓMICO ACTIVADO!', CINE_PROFILES.hulk, '#70e000', 4.2);
      });
    } else {
      if (audio.playGammaRoar) audio.playGammaRoar();
      if (audio.playThunderclap) audio.playThunderclap();
      shakeTimer = 0.55;
    }
  } else if (pct <= 0.44 && hulkBoss.phase === 2) {
    hulkBoss.phase = 3;
    hulkBoss.enraged = true;
    hulkBoss.action = 'roar';
    hulkBoss.actionTimer = 1.1;
    setBossHudVisuals('boss-hulk', '☢️', 'HULK RUDOLF (FASE 3/4 — FURIA GAMMA TOTAL)', 3, 4);
    if (audio.playGammaRoar) audio.playGammaRoar();
    spawnGammaMinions(2);
  } else if (pct <= 0.22 && !hulkBoss._p4Done) {
    hulkBoss._p4Done = true;
    hulkBoss.phase = 4;
    hulkBoss.timer = 0.45;
    document.body.classList.add('boss-titan');
    setBossHudVisuals('boss-hulk', '☢️', 'HULK RUDOLF (FASE 4/4 — COLAPSO NUCLEAR)', 4, 4);
    if (audio.playPhaseShift) audio.playPhaseShift();
    if (audio.playGammaRoar) audio.playGammaRoar();
    spawnShockwave3D(hulkBoss.pos, 0xb5ff00, 18, 0.6);
    shakeTimer = 0.7;
    if (typeof liveComms !== 'undefined') liveComms.say('Hulk Rudolf', '¡COLAPSO NUCLEAR GAMMA! ¡NADIE DETIENE MI ÚLTIMO APLASTÓN!', CINE_PROFILES.hulk, '#b5ff00', 4.4);
  }

  if (hulkBoss.hp <= 0) {
    hulkBoss.active = false;
    hulkBoss.enraged = false;
    hulkBoss.action = 'idle';
    resolveQTE(false);
    cleanupHulkExtras();
    postureSys.reset(null);
    document.body.classList.remove('boss-hulk', 'boss-titan', 'boss-staggered');
    const bh = document.getElementById('boss-hud');
    if (bh) bh.classList.remove('active');
    setTelegraphText('');

    state.hulkDefeated = true;
    state.rudolfInfected = false;
    state.gammaPower = true;
    state.carQuestUnlocked = true;
    const cash = Math.round(580 * (window.U10 && window.U10.talents ? window.U10.talents.getMoneyMultiplier() : 1));
    state.money += cash;
    state.rep += 65;
    if (window.U10 && window.U10.stats) {
      window.U10.stats.data.bossesDefeatedCount++;
      window.U10.stats.data.totalMoneyEarned += cash;
    }
    gainXP(240);
    if (typeof achSys !== 'undefined') achSys.scanState();
    saveBridge.markDirty();
    notifyRewardBurst('☢️ ¡SALTO GAMMA [Y] + RUDOLF [F4]!');

    const afterCure = () => {
      hulkBoss.mesh.root.visible = false;
      spawnSquad(state.charId);
      audio.setMode('chill');
      updateHUD();
      showToast('💚☢️ ¡Rudolf curado y de vuelta (F4)! Ganaste Salto Sísmico Gamma (Tecla Y).', '#06d6a0');
    };
    if (typeof playHulkCuredCinematic === 'function') playHulkCuredCinematic(afterCure);
    else afterCure();
  }
}

function updateHulkEpicBoss(dt, enemyDt, elapsed) {
  // Cráteres radiactivos: se disipan con el tiempo y dañan si te quedas parado dentro
  for (let i = hulkCraters.length - 1; i >= 0; i--) {
    const c = hulkCraters[i];
    c.life -= dt;
    c.tickCD -= dt;
    c.mesh.material.opacity = Math.min(0.68, c.life * 0.22);
    if (hulkBoss && hulkBoss.active && c.pos && c.tickCD <= 0 && player.onGround && player.dashTimer <= 0) {
      if (Math.hypot(player.pos.x - c.pos.x, player.pos.z - c.pos.z) < c.radius * 0.72) {
        c.tickCD = 0.85;
        damagePlayer(7, c.pos);
        spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.1, 0)), '☢️ RADIACIÓN', '#b5ff00');
      }
    }
    if (c.life <= 0) {
      scene.remove(c.mesh);
      hulkCraters.splice(i, 1);
    }
  }

  // Rocas gigantes lanzadas por Hulk
  for (let i = hulkBoulders.length - 1; i >= 0; i--) {
    const b = hulkBoulders[i];
    b.life -= enemyDt;
    b.vel.y -= 17.5 * enemyDt;
    b.mesh.position.addScaledVector(b.vel, enemyDt);
    b.mesh.rotation.x += dt * 7;
    b.mesh.rotation.z += dt * 5;
    hulkArenaProps.forEach(p => { if (p.intact && b.mesh.position.distanceTo(p.pos) < 2.2) shatterArenaProp(p, false); });
    const hitPlayer = b.mesh.position.distanceTo(player.pos.clone().add(new THREE.Vector3(0, 1.1, 0))) < 2.1;
    if (hitPlayer || b.mesh.position.y <= 0.9 || b.life <= 0) {
      if (audio.playRockSmash) audio.playRockSmash();
      shakeTimer = 0.36;
      spawnPhysicalDebris(b.mesh.position.clone(), 10, 0x5c677d, 9, 8, 0.34, 1.4);
      spawnHulkCrater(b.mesh.position.x, b.mesh.position.z, 3.2);
      if (b.mesh.position.distanceTo(player.pos) < 3.4 && player.dashTimer <= 0) {
        damagePlayer(26, b.mesh.position);
      }
      scene.remove(b.mesh);
      hulkBoulders.splice(i, 1);
    }
  }

  if (!hulkBoss || !hulkBoss.active) {
    document.body.classList.remove('boss-staggered');
    return;
  }

  const hm = hulkBoss.mesh;
  const toP = new THREE.Vector3(player.pos.x - hulkBoss.pos.x, 0, player.pos.z - hulkBoss.pos.z);
  const d = toP.length();
  const isStunned = hulkBoss.action === 'stunned' || (postureSys.bossKey === 'hulk' && postureSys.broken);
  document.body.classList.toggle('boss-staggered', isStunned);

  if (hulkAuraRing) {
    hulkAuraRing.position.set(hulkBoss.pos.x, 0.12, hulkBoss.pos.z);
    hulkAuraRing.scale.setScalar(1.0 + Math.sin(elapsed * 8) * 0.12 + (hulkBoss.phase - 1) * 0.18);
  }
  if (Math.random() < 0.25) {
    spawnParticles(hulkBoss.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.8, 1.6 + Math.random(), (Math.random() - 0.5) * 1.8)), 1, 0x70e000, 1.5, 2.5, 0.45, 0.16);
  }

  if (hulkBoss.action === 'roar') {
    hulkBoss.actionTimer -= enemyDt;
    hm.leftArm.rotation.x = -2.4; hm.rightArm.rotation.x = -2.4;
    hm.leftArm.rotation.z = 0.65; hm.rightArm.rotation.z = -0.65; hm.upper.rotation.x = -0.28;
    hm.bodyWrap.scale.setScalar((hm.baseScale || 1.74) + Math.sin(elapsed * 26) * 0.08);
    if (hulkBoss.actionTimer <= 0) {
      hulkBoss.action = 'idle';
      hm.leftArm.rotation.z = 0; hm.rightArm.rotation.z = 0;
      hm.bodyWrap.scale.setScalar(hm.baseScale || 1.74);
    }
  } else if (hulkBoss.action === 'stunned') {
    hulkBoss.actionTimer -= enemyDt;
    hm.upper.rotation.x = 0.52;
    hm.headG.rotation.z = Math.sin(elapsed * 16) * 0.35;
    hm.leftArm.rotation.x = 0.2; hm.rightArm.rotation.x = 0.2;
    if (hulkChargeTelegraph) { scene.remove(hulkChargeTelegraph); hulkChargeTelegraph = null; }
    if (hulkClapWarnRing) { scene.remove(hulkClapWarnRing); hulkClapWarnRing = null; }
    if (hulkBoss.actionTimer <= 0) {
      hulkBoss.action = 'idle';
      hm.headG.rotation.z = 0;
    }
  } else if (hulkBoss.action === 'rip_rock') {
    hulkBoss.actionTimer -= enemyDt;
    hm.root.rotation.y = Math.atan2(toP.x, toP.z);
    const prog = 1 - Math.max(0, hulkBoss.actionTimer / 1.15);
    if (prog < 0.45) {
      hm.upper.rotation.x = 0.65; hm.leftArm.rotation.x = -0.9; hm.rightArm.rotation.x = -0.9;
      if (Math.random() < 0.3) spawnPhysicalDebris(hulkBoss.pos.clone(), 1, 0x6c757d, 4, 4, 0.18, 0.6);
    } else {
      hm.upper.rotation.x = -0.2; hm.leftArm.rotation.x = -2.95; hm.rightArm.rotation.x = -2.95;
      if (hulkHeldBoulder) { hulkHeldBoulder.visible = true; hulkHeldBoulder.position.set(hulkBoss.pos.x, hulkBoss.pos.y + 4.8, hulkBoss.pos.z); }
    }
    if (hulkBoss.actionTimer <= 0) {
      hulkBoss.action = 'idle';
      if (hulkHeldBoulder) hulkHeldBoulder.visible = false;
      const bMesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.25, 0),
        new THREE.MeshStandardMaterial({ color: 0x5c677d, roughness: 0.85, emissive: 0x1b4332 })
      );
      const startP = hulkBoss.pos.clone().add(new THREE.Vector3(0, 4.4, 0));
      bMesh.position.copy(startP); bMesh.castShadow = true; scene.add(bMesh);
      const flightT = Math.max(0.55, Math.min(1.1, d / 24));
      const vel = new THREE.Vector3(
        (player.pos.x - startP.x) / flightT,
        ((player.pos.y + 0.8 - startP.y) + 0.5 * 17.5 * flightT * flightT) / flightT,
        (player.pos.z - startP.z) / flightT
      );
      hulkBoulders.push({ mesh: bMesh, vel, life: 3.0 });
      hm.leftArm.rotation.x = -0.4; hm.rightArm.rotation.x = -0.4;
      if (audio.playRockSmash) audio.playRockSmash();
      setTelegraphText('🪨 ¡ROCA GIGANTE EN CAMINO — ESQUIVA CON SHIFT!', false, 1400);
    }
  } else if (hulkBoss.action === 'thunderclap') {
    hulkBoss.actionTimer -= enemyDt;
    hm.root.rotation.y = Math.atan2(toP.x, toP.z);
    const prog = 1 - Math.max(0, hulkBoss.actionTimer / 0.95);
    if (!hulkClapWarnRing) {
      hulkClapWarnRing = new THREE.Mesh(
        new THREE.RingGeometry(11.8, 13.5, 32),
        new THREE.MeshBasicMaterial({ color: 0xb5ff00, transparent: true, opacity: 0.58, side: THREE.DoubleSide })
      );
      hulkClapWarnRing.rotation.x = -Math.PI / 2;
      hulkClapWarnRing.position.set(hulkBoss.pos.x, 0.14, hulkBoss.pos.z);
      scene.add(hulkClapWarnRing);
    } else {
      hulkClapWarnRing.position.set(hulkBoss.pos.x, 0.14, hulkBoss.pos.z);
      hulkClapWarnRing.scale.setScalar(0.95 + Math.sin(elapsed * 22) * 0.08);
    }

    if (prog < 0.72) {
      hm.leftArm.rotation.z = 1.45; hm.rightArm.rotation.z = -1.45; hm.leftArm.rotation.x = -1.2; hm.rightArm.rotation.x = -1.2; hm.upper.rotation.x = -0.15;
    } else {
      hm.leftArm.rotation.z = -0.35; hm.rightArm.rotation.z = 0.35; hm.leftArm.rotation.x = -1.6; hm.rightArm.rotation.x = -1.6;
      if (!hulkBoss._clapped) {
        hulkBoss._clapped = true;
        if (hulkClapWarnRing) { scene.remove(hulkClapWarnRing); hulkClapWarnRing = null; }
        if (audio.playThunderclap) audio.playThunderclap();
        shakeTimer = 0.52;
        spawnShockwave3D(hulkBoss.pos, 0xd9ed92, 16, 0.5);
        spawnParticles(hulkBoss.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), 32, 0x70e000, 12, 5, 0.65, 0.25);
        hulkArenaProps.forEach(p => { if (p.intact && hulkBoss.pos.distanceTo(p.pos) < 12) shatterArenaProp(p, false); });
        if (d < 13.5 && player.dashTimer <= 0) {
          damagePlayer(25, hulkBoss.pos);
          const push = toP.clone().normalize();
          player.velX += push.x * 20;
          player.velZ += push.z * 20;
          player.velY = 6.5;
        }
      }
    }
    if (hulkBoss.actionTimer <= 0) {
      hulkBoss.action = 'idle';
      hulkBoss._clapped = false;
      if (hulkClapWarnRing) { scene.remove(hulkClapWarnRing); hulkClapWarnRing = null; }
      hm.leftArm.rotation.z = 0; hm.rightArm.rotation.z = 0;
    }
  } else if (hulkBoss.action === 'charge_windup') {
    hulkBoss.actionTimer -= enemyDt;
    hm.upper.rotation.x = 0.45;
    hm.leftArm.rotation.x = -0.6; hm.rightArm.rotation.x = -0.6;
    if (hulkBoss.actionTimer <= 0) {
      hulkBoss.action = 'charge';
      hulkBoss.actionTimer = 1.35;
      if (hulkChargeTelegraph) { scene.remove(hulkChargeTelegraph); hulkChargeTelegraph = null; }
    }
  } else if (hulkBoss.action === 'charge') {
    hulkBoss.actionTimer -= enemyDt;
    hm.upper.rotation.x = 0.42; hm.leftArm.rotation.x = -1.7; hm.rightArm.rotation.x = -1.7;
    hm.walkPhase += enemyDt * 18;
    const sw = Math.sin(hm.walkPhase) * 0.85;
    hm.leftLeg.rotation.x = sw; hm.rightLeg.rotation.x = -sw;
    const cSpd = 17.5 * DIFFICULTY.enemySpdMult;
    moveWithSlide(hulkBoss.pos, hulkBoss.chargeDir.x * cSpd * enemyDt, hulkBoss.chargeDir.z * cSpd * enemyDt, 1.0);
    if (Math.random() < 0.45) spawnParticles(hulkBoss.pos.clone(), 2, 0x70e000, 4, 2, 0.35, 0.2);

    for (const p of hulkArenaProps) {
      if (p.intact && hulkBoss.pos.distanceTo(p.pos) < 2.45) {
        shatterArenaProp(p, false);
        if (p.type === 'pillar') {
          hulkBoss.action = 'stunned';
          hulkBoss.actionTimer = 2.8;
          postureSys.breakPosture('hulk');
          setTelegraphText('💫 ¡ATURDIDO CONTRA EL PILAR! ATACA AHORA (x1.65 DAÑO)', false, 2600);
          break;
        }
      }
    }
    if (hulkBoss.action === 'charge' && d < 3.1 && player.dashTimer <= 0) {
      damagePlayer(28, hulkBoss.pos);
      hulkBoss.action = 'idle';
    }
    if (hulkBoss.action === 'charge' && hulkBoss.actionTimer <= 0) hulkBoss.action = 'idle';
  } else if (hulkBoss.action === 'leap') {
    hulkBoss.actionTimer -= enemyDt;
    const progress = 1 - Math.max(0, hulkBoss.actionTimer / 1.25);
    hulkBoss.pos.lerp(hulkBoss.slamTarget, enemyDt * 3.1);
    hulkBoss.pos.y = Math.sin(progress * Math.PI) * 13.5;
    hm.leftArm.rotation.x = -2.8; hm.rightArm.rotation.x = -2.8;
    hm.upper.rotation.x = progress > 0.5 ? 0.5 : -0.25;
    if (hulkSlamZone) hulkSlamZone.scale.setScalar(0.88 + Math.sin(elapsed * 20) * 0.14);
    if (hulkBoss.actionTimer <= 0) {
      hulkBoss.action = 'idle';
      hulkBoss.pos.y = 0;
      if (hulkSlamZone) { scene.remove(hulkSlamZone); hulkSlamZone = null; }
      shakeTimer = 0.65;
      if (audio.playRockSmash) audio.playRockSmash();
      audio.playShockwave();
      spawnHulkCrater(hulkBoss.pos.x, hulkBoss.pos.z, 5.8);
      spawnShockwave3D(hulkBoss.pos, 0x70e000, 15, 0.55);
      spawnPhysicalDebris(hulkBoss.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 14, 0x5c677d, 11, 10, 0.38, 1.6);
      hulkArenaProps.forEach(p => { if (p.intact && hulkBoss.pos.distanceTo(p.pos) < 7.5) shatterArenaProp(p, false); });
      if (player.pos.distanceTo(hulkBoss.pos) < 7.6 && player.pos.y < 1.5 && player.dashTimer <= 0) {
        damagePlayer(30, hulkBoss.pos);
      }
    }
  } else {
    hm.root.rotation.y = Math.atan2(toP.x, toP.z);
    hm.upper.rotation.x = 0.18 + Math.sin(elapsed * 4) * 0.04;
    const hSpd = (hulkBoss.phase >= 4 ? 7.4 : (hulkBoss.phase === 3 ? 6.9 : (hulkBoss.phase === 2 ? 6.0 : 5.2))) * DIFFICULTY.enemySpdMult;
    if (d > 3.0) {
      moveWithSlide(hulkBoss.pos, (toP.x / d) * hSpd * enemyDt, (toP.z / d) * hSpd * enemyDt, 0.95);
      hm.walkPhase += enemyDt * 6.5;
      const sw = Math.sin(hm.walkPhase) * 0.65;
      hm.leftLeg.rotation.x = sw; hm.rightLeg.rotation.x = -sw;
      hm.leftArm.rotation.x = -sw * 0.75; hm.rightArm.rotation.x = sw * 0.75;
      hulkBoss.stepShakeCD -= enemyDt;
      if (hulkBoss.stepShakeCD <= 0 && d < 22) {
        hulkBoss.stepShakeCD = 0.55;
        shakeTimer = Math.max(shakeTimer, 0.08);
        spawnParticles(hulkBoss.pos.clone(), 4, 0x70e000, 3, 1.5, 0.35, 0.16);
      }
    }
    hulkArenaProps.forEach(p => { if (p.intact && p.type === 'crate' && hulkBoss.pos.distanceTo(p.pos) < 2.2) shatterArenaProp(p, false); });

    hulkBoss.timer -= enemyDt;
    if (hulkBoss.timer <= 0) {
      hulkBoss.timer = hulkBoss.phase >= 4 ? 1.32 : (hulkBoss.phase === 3 ? 1.55 : (hulkBoss.phase === 2 ? 1.85 : 2.15));
      const roll = Math.random();
      if (d < 3.8) {
        hm.rightArm.rotation.x = -2.2;
        shakeTimer = 0.35;
        if (audio.playRockSmash) audio.playRockSmash();
        damagePlayer(hulkBoss.phase >= 3 ? 28 : 22, hulkBoss.pos);
      } else if (roll < 0.28) {
        hulkBoss.action = 'rip_rock';
        hulkBoss.actionTimer = 1.15;
        if (audio.playGammaRoar) audio.playGammaRoar();
        setTelegraphText('🪨 ¡HULK ARRANCA UNA ROCA GIGANTE!', false, 1400);
      } else if (roll < 0.56) {
        hulkBoss.action = 'charge_windup';
        hulkBoss.actionTimer = 0.58;
        hulkBoss.chargeDir.copy(toP).normalize();
        hm.root.rotation.y = Math.atan2(toP.x, toP.z);
        showHulkChargeLine(hulkBoss.pos, hulkBoss.chargeDir, 20);
        if (audio.playGammaRoar) audio.playGammaRoar();
        setTelegraphText('💨 ¡EMBESTIDA EN LÍNEA! PONTE DETRÁS DE UN PILAR', false, 1800);
      } else if (hulkBoss.phase >= 2 && roll < 0.78) {
        hulkBoss.action = 'thunderclap';
        hulkBoss.actionTimer = 0.95;
        hulkBoss._clapped = false;
        setTelegraphText('👏 ¡APLAUSO SÓNICO! SAL DEL ANILLO VERDE O HAZ DASH', false, 1400);
      } else {
        hulkBoss.action = 'leap';
        hulkBoss.actionTimer = 1.25;
        hulkBoss.slamTarget = player.pos.clone();
        hulkBoss.slamTarget.y = 0;
        if (hulkSlamZone) scene.remove(hulkSlamZone);
        hulkSlamZone = new THREE.Mesh(
          new THREE.RingGeometry(1.4, 7.2, 24),
          new THREE.MeshBasicMaterial({ color: 0xff4d8d, transparent: true, opacity: 0.54, side: THREE.DoubleSide })
        );
        hulkSlamZone.rotation.x = -Math.PI / 2;
        hulkSlamZone.position.set(hulkBoss.slamTarget.x, 0.14, hulkBoss.slamTarget.z);
        scene.add(hulkSlamZone);
        if (audio.playGammaRoar) audio.playGammaRoar();
        setTelegraphText('☄️ ¡SALTO METEORO! SAL DEL CÍRCULO ROSA', false, 1500);
      }
    }
  }
  hm.root.position.copy(hulkBoss.pos);
}

// ==================== 17. RUTA SECRETA: EL CALACA / SANS (5 ETAPAS + REGLA AZUL) ====================
function buildSansMesh() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  const boneM = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.5 });
  const hoodieM = new THREE.MeshStandardMaterial({ color: 0x1d70f2, roughness: 0.75 });
  const furM = new THREE.MeshLambertMaterial({ color: 0xe9ecef });
  const shirtM = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const shortsM = new THREE.MeshLambertMaterial({ color: 0x111116 });
  const slipperM = new THREE.MeshLambertMaterial({ color: 0xff8fab });
  const darkM = new THREE.MeshBasicMaterial({ color: 0x09090d });
  const cyanGlowM = new THREE.MeshBasicMaterial({ color: 0x00f5ff });

  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.55, 14), new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.32 }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);

  [-0.18, 0.18].forEach(lx => {
    const shortLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.28), shortsM); shortLeg.position.set(lx, 0.56, 0); body.add(shortLeg);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 8), boneM); shin.position.set(lx, 0.24, 0); body.add(shin);
    const slip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.38), slipperM); slip.position.set(lx, 0.07, 0.07); body.add(slip);
  });

  const upper = new THREE.Group(); upper.position.y = 0.74; body.add(upper);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.44), hoodieM); torso.position.y = 0.39; torso.castShadow = true; upper.add(torso);
  const whiteShirt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.76, 0.46), shirtM); whiteShirt.position.y = 0.39; upper.add(whiteShirt);
  for (let r = 0; r < 3; r++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.48), darkM);
    rib.position.set(0, 0.24 + r * 0.14, 0);
    upper.add(rib);
  }
  const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.12, 8, 16), furM);
  furCollar.rotation.x = Math.PI / 2; furCollar.position.set(0, 0.80, -0.02); upper.add(furCollar);

  const mkArm = (side) => {
    const p = new THREE.Group();
    p.position.set(side * 0.48, 0.68, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.22), hoodieM); arm.position.y = -0.25; p.add(arm);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), boneM); hand.position.y = -0.55; p.add(hand);
    upper.add(p);
    return p;
  };
  const leftArm = mkArm(-1);
  const rightArm = mkArm(1);

  const headG = new THREE.Group(); headG.position.y = 1.18; upper.add(headG);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.58, 0.58), boneM); skull.castShadow = true; headG.add(skull);
  const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.24, 0.50), boneM); cheek.position.set(0, -0.14, 0.04); headG.add(cheek);

  const rSocket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.06), darkM); rSocket.position.set(-0.15, 0.05, 0.28); headG.add(rSocket);
  const lSocket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.06), darkM); lSocket.position.set(0.15, 0.05, 0.28); headG.add(lSocket);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.09, 3), darkM); nose.position.set(0, -0.06, 0.30); headG.add(nose);

  const blueEye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), cyanGlowM); blueEye.position.set(0.15, 0.05, 0.31); headG.add(blueEye);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 6), cyanGlowM); flame.position.set(0.15, 0.14, 0.33); flame.rotation.z = -0.35; headG.add(flame);
  const smile = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.06), darkM); smile.position.set(0, -0.18, 0.29); headG.add(smile);

  const eyeLight = new THREE.PointLight(0x00f5ff, 2.0, 14); eyeLight.position.set(0.15, 0.05, 0.6); headG.add(eyeLight);

  const orbitG = new THREE.Group();
  for (let k = 0; k < 6; k++) {
    const ang = (k / 6) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.65, 6), boneM);
    b.position.set(Math.cos(ang) * 1.45, 1.3, Math.sin(ang) * 1.45);
    orbitG.add(b);
  }
  g.add(orbitG);

  return { root: g, bodyWrap: body, upper, headG, leftArm, rightArm, blueEye, eyeLight, boneOrbit: orbitG };
}

function spawnGasterBlaster(spawnPos, targetPos) {
  const g = new THREE.Group();
  const boneM = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.45 });
  const darkM = new THREE.MeshBasicMaterial({ color: 0x05050a });
  const cyanM = new THREE.MeshBasicMaterial({ color: 0x00f5ff });

  const skull = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.25, 2.0), boneM);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 1.7), boneM); jaw.position.set(0, -0.65, 0.1);
  const e1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.1), cyanM); e1.position.set(-0.4, 0.15, 1.02);
  const e2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.1), cyanM); e2.position.set(0.4, 0.15, 1.02);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.4, 0.1), darkM); mouth.position.set(0, -0.3, 1.01);
  g.add(skull, jaw, e1, e2, mouth);
  g.position.copy(spawnPos);
  g.lookAt(targetPos);
  scene.add(g);

  const guide = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 38, 6),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.45 })
  );
  guide.rotation.x = Math.PI / 2; guide.position.z = 19; g.add(guide);

  const beamGroup = new THREE.Group();
  const coreB = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 42, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  coreB.rotation.x = Math.PI / 2; coreB.position.z = 21;
  const sheathB = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.48, 42, 14, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sheathB.rotation.x = Math.PI / 2; sheathB.position.z = 21;
  beamGroup.add(coreB, sheathB);
  beamGroup.visible = false;
  g.add(beamGroup);

  if (audio.playGasterCharge) audio.playGasterCharge();
  sansGasterBlasters.push({
    mesh: g, jaw, guide, beam: beamGroup,
    origin: spawnPos.clone(), dir: targetPos.clone().sub(spawnPos).normalize(),
    chargeTimer: 0.85, fired: false, fireLife: 0.55, hitPlayer: false
  });
}

function spawnSansBoneWall(isBlue = false, angleOffset = 0) {
  if (!sansBoss) return;
  const count = 6;
  const dir = player.pos.clone().sub(sansBoss.pos);
  dir.y = 0;
  if (dir.length() < 0.1) dir.set(0, 0, 1);
  dir.normalize();
  if (angleOffset !== 0) dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleOffset);
  const perp = new THREE.Vector3(-dir.z, 0, dir.x);
  const mat = new THREE.MeshBasicMaterial({ color: isBlue ? 0x00b4ff : 0xf8f9fa });

  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * 1.55;
    const bg = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.3, 8), mat); shaft.position.y = 1.15; bg.add(shaft);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat); top.position.y = 2.3; bg.add(top);
    const bot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat); bot.position.y = 0.1; bg.add(bot);
    const p = sansBoss.pos.clone().addScaledVector(dir, 2.2).addScaledVector(perp, offset);
    p.y = 0;
    bg.position.copy(p);
    scene.add(bg);
    sansBones.push({ mesh: bg, vel: dir.clone().multiplyScalar(isBlue ? 14.5 : 16.5), isBlue, life: 2.8, hit: false });
  }
  if (isBlue) {
    document.body.classList.add('calaca-blue-rule');
    setTelegraphText('💙 ¡HUESOS AZULES! QUÉDATE COMPLETAMENTE QUIETO', true, 2400);
    showToast('💙 ¡HUESOS AZULES! ¡QUÉDATE COMPLETAMENTE QUIETO PARA NO RECIBIR DAÑO!', '#00b4ff');
  }
}

function startSansFight() {
  if (state.inCar) exitCar();
  if (state.inHell) exitHell();
  cleanupSansExtras();
  postureSys.reset('sans');

  const arena = ARENA_COORDS.sans;
  if (!sansBoss) {
    const sm = buildSansMesh();
    scene.add(sm.root);
    sansBoss = {
      mesh: sm, pos: arena.clone(), homePos: arena.clone(),
      active: false, dodgesLeft: 35, maxDodges: 35, stage: 1, timer: 1.4,
      dodgeCD: 0, tauntIdx: 0, tired: false, circleCD: 5.5
    };
  }
  player.pos.set(arena.x, 0, arena.z + 11.5);
  player.rotY = Math.PI;
  player.velX = 0; player.velY = 0; player.velZ = 0;
  sansBoss.pos.copy(arena);
  sansBoss.homePos = arena.clone();
  sansBoss.mesh.root.visible = true;
  sansBoss.mesh.root.position.copy(sansBoss.pos);
  sansBoss.dodgesLeft = sansBoss.maxDodges = 35;
  sansBoss.stage = 1;
  sansBoss.dodgeCD = 0;
  sansBoss.tired = false;
  sansBoss.timer = 1.35;
  sansBoss.circleCD = 5.5;

  const begin = () => {
    sansBoss.active = true;
    qte.cooldown = 6.5;
    setBossHudVisuals('boss-sans', '💀', 'EL CALACA (ETAPA 1/5 • 35 ESQUIVES)', 1, 5);
    updateBossBar(sansBoss.dodgesLeft, sansBoss.maxDodges);
    setTelegraphText('💙 REGLA DEL JUICIO: HUESOS AZULES = QUIETO • BLANCOS = SALTA', true, 3600);
    audio.setMode('boss');
    updateHUD();
    if (typeof liveComms !== 'undefined') liveComms.say('El Calaca', 'jeje... atácame cuantas veces quieras. recuerda: huesos AZULES = ¡quédate quieto!', CINE_PROFILES.calaca, '#00f5ff', 5.0);
  };
  if (typeof playSansIntroCinematic === 'function') playSansIntroCinematic(begin);
  else begin();
}

function tryHitSans(dmg) {
  if (!sansBoss || !sansBoss.active) return;
  if (sansBoss.dodgeCD > 0 && !sansBoss.tired) return;
  const arena = ARENA_COORDS.sans;

  if (sansBoss.dodgesLeft > 0) {
    sansBoss.dodgesLeft--;
    sansBoss.dodgeCD = 0.42;
    const side = (sansBoss.dodgesLeft % 2 === 0 ? 1 : -1);
    sansBoss.pos.x = Math.max(arena.x - 11, Math.min(arena.x + 11, sansBoss.pos.x + side * 3.4));
    sansBoss.pos.z = Math.max(arena.z - 7, Math.min(arena.z + 7, sansBoss.pos.z + (Math.random() - 0.5) * 3.0));
    if (audio.playSansDodge) audio.playSansDodge();
    spawnFloatingNum(sansBoss.pos.clone().add(new THREE.Vector3(0, 2.5, 0)), 'MISS 😎', '#00f5ff');
    updateBossBar(sansBoss.dodgesLeft, sansBoss.maxDodges);
    postureSys.add(3.2, 'sans');
    const bt = document.getElementById('boss-title');
    if (bt) bt.textContent = `💀 EL CALACA (ETAPA ${sansBoss.stage}/5 • ${sansBoss.dodgesLeft} ESQUIVES)`;

    const stages = [
      { at: 28, st: 2, title: '💀 EL CALACA (ETAPA 2/5 — HUESOS AZULES)', msg: 'jeje... buen calentamiento. ¡recuerda quedarte quieto en el azul!' },
      { at: 21, st: 3, title: '💀 EL CALACA (ETAPA 3/5 — GRAVEDAD AZUL)', msg: '¿sigues aquí? ¡toma un paseo por los aires con gravedad azul!' },
      { at: 13, st: 4, title: '💀 EL CALACA (ETAPA 4/5 — ANILLO DE 8 BLASTERS)', msg: 'ok... ya me hartaste. ¡ANILLO DE 8 GASTER BLASTERS!' },
      { at: 6, st: 5, title: '💀 EL CALACA (ETAPA 5/5 — ATAQUE ESPECIAL FINAL)', msg: '*respira pesado*... si sobrevives a mi último ataque... tú ganas.' }
    ];
    for (const sc of stages) {
      if (sansBoss.dodgesLeft <= sc.at && sansBoss.stage < sc.st) {
        sansBoss.stage = sc.st;
        if (audio.playPhaseShift) audio.playPhaseShift();
        setBossHudVisuals('boss-sans', '💀', sc.title, sc.st, 5);
        if (sc.st === 4 && typeof playSansPhase2Cinematic === 'function') {
          playSansPhase2Cinematic(() => {
            for (let k = 0; k < 8; k++) {
              const ang = (k / 8) * Math.PI * 2;
              spawnGasterBlaster(new THREE.Vector3(player.pos.x + Math.cos(ang) * 14, 2.2, player.pos.z + Math.sin(ang) * 14), player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)));
            }
          });
        } else {
          if (typeof liveComms !== 'undefined') liveComms.say('El Calaca', sc.msg, CINE_PROFILES.calaca, '#00f5ff', 4.2);
          for (let k = 0; k < 4; k++) {
            const ang = (k / 4) * Math.PI * 2;
            spawnGasterBlaster(new THREE.Vector3(player.pos.x + Math.cos(ang) * 14, 2.2, player.pos.z + Math.sin(ang) * 14), player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)));
          }
          spawnSansBoneWall(sc.st % 2 === 0);
          if (sc.st >= 3) spawnSansBoneWall(false, Math.PI * 0.25);
        }
      }
    }

    if (sansBoss.dodgesLeft === 0) {
      sansBoss.tired = true;
      sansBoss.dodgeCD = 0;
      postureSys.breakPosture('sans');
      setBossHudVisuals('boss-sans', '💀', 'EL CALACA CANSADO — ¡GOLPE FINAL!', 5, 5);
      setTelegraphText('⚡ ¡SIN ESQUIVES! CONECTA UN GOLPE O PULSA Q', false, 5000);
      if (typeof liveComms !== 'undefined') liveComms.say('El Calaca', '*jadea*... uf... dame un segundo pa respirar... no me pegues ahorita...', CINE_PROFILES.calaca, '#ffd166', 4.5);
      triggerQTE(sansBoss);
    }
  } else {
    hitstop = 0.24;
    shakeTimer = 0.65;
    audio.playCrit();
    spawnFloatingNum(sansBoss.pos.clone().add(new THREE.Vector3(0, 2.6, 0)), '-999999 💀', '#ff004c');
    spawnParticles(sansBoss.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 42, 0x00f5ff, 10, 7, 1.15, 0.26);
    sansBoss.active = false;
    sansBoss.mesh.root.visible = false;
    cleanupSansExtras();
    postureSys.reset(null);
    resolveQTE(false);
    document.body.classList.remove('boss-sans', 'boss-titan', 'boss-staggered');
    const bh = document.getElementById('boss-hud');
    if (bh) bh.classList.remove('active');
    setTelegraphText('');

    state.sansDefeated = true;
    state.boneBlasterPower = true;
    const cash = Math.round(900 * (window.U10 && window.U10.talents ? window.U10.talents.getMoneyMultiplier() : 1));
    state.money += cash;
    state.rep += 95;
    if (window.U10 && window.U10.stats) {
      window.U10.stats.data.bossesDefeatedCount++;
      window.U10.stats.data.totalMoneyEarned += cash;
    }
    gainXP(380);
    if (typeof achSys !== 'undefined') achSys.scanState();
    saveBridge.markDirty();
    notifyRewardBurst('💀 ¡BLASTER ÓSEO [U]!');

    const afterWin = () => {
      audio.setMode('chill');
      unlockEgg('mal_rato', 'Sobreviviente del Mal Rato', `¡Venciste a EL CALACA! +$${cash} y Blaster Óseo (Tecla U).`);
      if (state.psychoAlonsoDefeated) showToast('💀🧠 ¡FINAL SECRETO 6 DESBLOQUEADO! Ábrelo en Celular (L → Finales).', '#00f5ff');
      updateHUD();
    };
    if (typeof playSansVictoryCinematic === 'function') playSansVictoryCinematic(afterWin);
    else afterWin();
  }
}

function updateSansBoss(dt, enemyDt, elapsed) {
  if (sansKarmicCalmCD > 0) sansKarmicCalmCD -= dt;

  // Gaster Blasters
  for (let i = sansGasterBlasters.length - 1; i >= 0; i--) {
    const gb = sansGasterBlasters[i];
    if (!gb.fired) {
      gb.chargeTimer -= enemyDt;
      gb.mesh.scale.setScalar(0.95 + Math.sin(elapsed * 30) * 0.08);
      gb.jaw.position.y = -0.65 - (1 - Math.max(0, gb.chargeTimer / 0.85)) * 0.35;
      if (gb.chargeTimer <= 0) {
        gb.fired = true;
        gb.guide.visible = false;
        gb.beam.visible = true;
        if (audio.playGasterFire) audio.playGasterFire();
        shakeTimer = 0.32;
      }
    } else {
      gb.fireLife -= enemyDt;
      gb.beam.scale.x = gb.beam.scale.y = Math.max(0.1, gb.fireLife / 0.55);
      if (!gb.hitPlayer && player.dashTimer <= 0) {
        const pMid = player.pos.clone().add(new THREE.Vector3(0, 1.0, 0));
        const toPlayer = pMid.clone().sub(gb.origin);
        const proj = toPlayer.dot(gb.dir);
        if (proj > 0 && proj < 40) {
          const closest = gb.origin.clone().addScaledVector(gb.dir, proj);
          if (closest.distanceTo(pMid) < 1.65) {
            gb.hitPlayer = true;
            damagePlayer(24, gb.origin);
          }
        }
      }
      if (gb.fireLife <= 0) {
        scene.remove(gb.mesh);
        sansGasterBlasters.splice(i, 1);
      }
    }
  }

  // Muros de huesos (blancos y azules)
  let anyBlueAlive = false;
  for (let i = sansBones.length - 1; i >= 0; i--) {
    const bn = sansBones[i];
    bn.life -= enemyDt;
    bn.mesh.position.addScaledVector(bn.vel, enemyDt);
    if (bn.isBlue) anyBlueAlive = true;

    if (!bn.hit && bn.mesh.position.distanceTo(player.pos) < 1.48 && player.pos.y < 2.2) {
      const playerMoving = Math.hypot(player.velX, player.velZ) > 1.2 || !player.onGround;
      if (!bn.isBlue || playerMoving) {
        bn.hit = true;
        damagePlayer(bn.isBlue ? 18 : 16, bn.mesh.position);
      } else {
        bn.hit = true;
        if (sansKarmicCalmCD <= 0) {
          sansKarmicCalmCD = 0.5;
          player.dashEnergy = Math.min(100, player.dashEnergy + 18);
          styleSys.add(35, '💙 ¡CALMA AZUL!');
          spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.4, 0)), '💙 QUIETO = +DASH', '#00f5ff');
        }
      }
    }
    if (bn.life <= 0) {
      scene.remove(bn.mesh);
      sansBones.splice(i, 1);
    }
  }

  document.body.classList.toggle('calaca-blue-rule', !!(sansBoss && sansBoss.active && anyBlueAlive));
  if (sansBoss && sansBoss.active && anyBlueAlive) {
    if (!sansGroundSoulRing) {
      sansGroundSoulRing = new THREE.Mesh(
        new THREE.RingGeometry(1.15, 1.42, 24),
        new THREE.MeshBasicMaterial({ color: 0x00b4ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
      );
      sansGroundSoulRing.rotation.x = -Math.PI / 2;
      scene.add(sansGroundSoulRing);
    }
    sansGroundSoulRing.visible = true;
    sansGroundSoulRing.position.set(player.pos.x, player.pos.y + 0.14, player.pos.z);
  } else if (sansGroundSoulRing) {
    sansGroundSoulRing.visible = false;
  }

  if (!sansBoss || !sansBoss.active) {
    document.body.classList.remove('boss-dodging', 'calaca-blue-rule');
    return;
  }

  if (sansBoss.dodgeCD > 0) sansBoss.dodgeCD = Math.max(0, sansBoss.dodgeCD - dt);
  document.body.classList.toggle('boss-dodging', sansBoss.dodgeCD > 0 && !sansBoss.tired);

  const sm = sansBoss.mesh;
  const toP = new THREE.Vector3(player.pos.x - sansBoss.pos.x, 0, player.pos.z - sansBoss.pos.z);
  sm.root.rotation.y = Math.atan2(toP.x, toP.z);
  sm.root.position.copy(sansBoss.pos);
  sm.upper.position.y = 0.74 + Math.sin(elapsed * 4.5) * 0.05;
  sm.blueEye.scale.setScalar(1 + Math.sin(elapsed * 18) * 0.25);
  if (sm.boneOrbit) sm.boneOrbit.rotation.y += dt * 2.8;
  if (Math.random() < 0.32) spawnParticles(sansBoss.pos.clone().add(new THREE.Vector3(0.15, 2.0, 0)), 1, 0x00f5ff, 1.5, 2.5, 0.35, 0.1);
  if (sansBoss.tired) { sm.upper.rotation.x = 0.38; return; }

  if (sansBoss.stage >= 4) {
    sansBoss.circleCD -= enemyDt;
    if (sansBoss.circleCD <= 0) {
      sansBoss.circleCD = 5.0;
      for (let k = 0; k < 4; k++) {
        const ang = elapsed + (k * Math.PI) / 2;
        spawnGasterBlaster(new THREE.Vector3(player.pos.x + Math.cos(ang) * 13.5, 2.2, player.pos.z + Math.sin(ang) * 13.5), player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)));
      }
    }
  }

  sansBoss.timer -= enemyDt;
  if (sansBoss.timer <= 0) {
    sansBoss.timer = sansBoss.stage >= 3 ? 1.45 : 1.95;
    const roll = Math.random();
    if (roll < 0.42) {
      sm.leftArm.rotation.x = -2.4;
      const num = sansBoss.stage >= 3 ? 3 : 2;
      for (let k = 0; k < num; k++) {
        const ang = elapsed + (k * Math.PI * 2) / num;
        spawnGasterBlaster(new THREE.Vector3(player.pos.x + Math.cos(ang) * 13, 2.2, player.pos.z + Math.sin(ang) * 13), player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)));
      }
    } else if (roll < 0.78) {
      sm.rightArm.rotation.x = -2.1;
      spawnSansBoneWall(Math.random() < 0.45);
    } else {
      sm.leftArm.rotation.x = -2.8;
      player.velY = 12.5;
      player.onGround = false;
      spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1, 0)), 18, 0x00b4ff, 6, 4, 0.55, 0.18);
      setTelegraphText('💙 ¡GRAVEDAD AZUL! TE LANZÓ AL AIRE', true, 1200);
      setTimeout(() => {
        if (sansBoss && sansBoss.active) {
          player.velY = -18;
          spawnGasterBlaster(new THREE.Vector3(player.pos.x + 11, 2.0, player.pos.z), player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)));
        }
      }, 480);
    }
  } else {
    sm.leftArm.rotation.x *= 0.9;
    sm.rightArm.rotation.x *= 0.9;
  }
}

// ==================== 18. JEFE ACTO V: ALONSO PSICÓPATA (ESCUDOS CLON + LAG WAVE + BSOD) ====================
function buildPsychoAlonsoMesh() {
  const p = {
    name: 'Alonso Psicópata', isBully: true, hoodieColor: '#12061c', hoodUp: true, hasHoodie: true,
    hasGlasses: true, skinColor: '#d8b4a0', pantsColor: 0x0b0914, hunch: 0.34, scale: 1.24, buildW: 1.08
  };
  const m = buildCharMesh(p);
  const redGlow = new THREE.MeshBasicMaterial({ color: 0xff004c });
  [-0.12, 0.12].forEach(ex => {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.08), redGlow);
    e.position.set(ex, 0.04, 0.29);
    m.headG.add(e);
  });
  const kb = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 1.55), new THREE.MeshStandardMaterial({ color: 0x161622, metalness: 0.6, roughness: 0.3 }));
  const rgb = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 1.58), new THREE.MeshBasicMaterial({ color: 0xff0054 }));
  rgb.position.y = 0.05;
  kb.add(base, rgb);
  kb.position.set(0, -0.58, 0.62);
  kb.rotation.x = Math.PI / 3;
  m.rightArm.add(kb);
  m.rgbStrip = rgb;

  const wingCols = [0xff0054, 0x00f5ff, 0x0052ff, 0xffd166];
  [[-0.85, 0.95], [0.85, 0.95], [-1.25, 0.42], [1.25, 0.42]].forEach(([wx, wy], i) => {
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.06), new THREE.MeshBasicMaterial({ color: wingCols[i], transparent: true, opacity: 0.78 }));
    scr.position.set(wx, wy, -0.42);
    scr.rotation.y = wx < 0 ? 0.35 : -0.35;
    m.upper.add(scr);
  });
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 6, 16), new THREE.MeshBasicMaterial({ color: 0xff0054 }));
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 0.52;
  m.headG.add(crown);
  return m;
}

function startPsychoAlonsoFight() {
  if (state.inCar) exitCar();
  if (state.inHell) exitHell();
  cleanupPsychoExtras();
  postureSys.reset('psycho');

  const arena = ARENA_COORDS.psycho;
  if (!psychoAlonso) {
    const pm = buildPsychoAlonsoMesh();
    scene.add(pm.root);
    psychoAlonso = {
      mesh: pm, pos: arena.clone(), active: false, hp: 1650, maxHp: 1650,
      phase: 1, stage: 1, timer: 1.15, teleportCD: 3.0, lagWaveCD: 5.5
    };
  }
  if (!psychoShieldMesh) {
    psychoShieldMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.15, 1),
      new THREE.MeshBasicMaterial({ color: 0x00f5ff, wireframe: true, transparent: true, opacity: 0.42 })
    );
    psychoShieldMesh.position.y = 1.6;
    psychoShieldMesh.visible = false;
    psychoAlonso.mesh.root.add(psychoShieldMesh);
  }

  player.pos.set(arena.x - 10, 0, arena.z);
  player.rotY = Math.PI / 2;
  psychoAlonso.pos.copy(arena);
  psychoAlonso.mesh.root.visible = true;
  psychoAlonso.mesh.root.position.copy(psychoAlonso.pos);
  psychoAlonso.hp = psychoAlonso.maxHp = 1650;
  psychoAlonso.phase = 1;
  psychoAlonso.stage = 1;
  psychoAlonso.timer = 1.1;
  psychoAlonso.teleportCD = 2.9;
  psychoAlonso.lagWaveCD = 5.5;

  const begin = () => {
    psychoAlonso.active = true;
    qte.cooldown = 3.2;
    setBossHudVisuals('boss-psycho', '🧠', 'ALONSO PSICÓPATA (ACTO V • 1/5)', 1, 5);
    updateBossBar(psychoAlonso.hp, psychoAlonso.maxHp);
    audio.setMode('boss');
    if (audio.playPsychoLaugh) audio.playPsychoLaugh();
    triggerScreenGlitch(0.45, false);
    updateHUD();
    if (typeof liveComms !== 'undefined') liveComms.say('Alonso Psicópata', '¡ME DESCONECTARON EN PROMO! ¡LOS VOY A BORRAR DEL SERVIDOR CON MI TECLADO RGB!', CINE_PROFILES.psycho, '#ff0054', 4.6);
  };
  if (typeof playPsychoAlonsoCinematic === 'function') playPsychoAlonsoCinematic(begin);
  else begin();
}

function spawnPsychoLagWave() {
  if (!psychoAlonso) return;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.24, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0x0052ff, transparent: true, opacity: 0.85 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.set(psychoAlonso.pos.x, 0.45, psychoAlonso.pos.z);
  scene.add(ring);
  psychoLagRings.push({ mesh: ring, radius: 1.5, maxR: 20, speed: 12.5, hit: false });
}

function damagePsychoAlonso(dmg) {
  if (!psychoAlonso || !psychoAlonso.active) return;

  // Escudo Glitch activo mientras queden clones vivos
  const hasClones = psychoClones.length > 0;
  let actual = hasClones ? Math.max(8, Math.round(dmg * 0.28)) : Math.round(dmg * postureSys.getBonusMult('psycho'));
  if (!hasClones) postureSys.add(7.0, 'psycho');
  if (window.U10 && window.U10.stats) window.U10.stats.data.totalDamageDealt += actual;

  psychoAlonso.hp -= actual;
  spawnFloatingNum(
    psychoAlonso.pos.clone().add(new THREE.Vector3(0, 2.5, 0)),
    hasClones ? `🛡️ CLONES -${actual}` : `-${actual}`,
    hasClones ? '#00f5ff' : '#ff0054'
  );
  updateBossBar(psychoAlonso.hp, psychoAlonso.maxHp);

  const pct = psychoAlonso.hp / psychoAlonso.maxHp;
  const stages = [
    { th: 0.80, st: 2, title: '🧠 ALONSO PSICÓPATA (ETAPA 2/5 — PACKET LOSS)', msg: '¡ETAPA 2! ¡Cuidado con los pulsos de LAG!' },
    { th: 0.60, st: 3, title: '💻 ALONSO PSICÓPATA (ETAPA 3/5 — PANTALLAZO AZUL BSOD)', msg: '¡ETAPA 3! ¡PANTALLAZO AZUL Y CLONES GLITCH!' },
    { th: 0.40, st: 4, title: '🔥 ALONSO PSICÓPATA (ETAPA 4/5 — FIREWALL CORRUPTO)', msg: '¡ETAPA 4! ¡Ráfagas RGB de 360 grados!' },
    { th: 0.20, st: 5, title: '👑💀 ALONSO PSICÓPATA (ETAPA 5/5 — 999MS OVERCLOCK)', msg: '¡ETAPA FINAL! ¡0% CORDURA! ¡USA KAMEJA O ROMPE SU POSTURA!' }
  ];

  for (const sc of stages) {
    if (pct <= sc.th && psychoAlonso.stage < sc.st) {
      psychoAlonso.stage = sc.st;
      if (audio.playPhaseShift) audio.playPhaseShift();
      triggerScreenGlitch(0.95, sc.st >= 3);
      if (sc.st >= 5) document.body.classList.add('boss-titan');
      setBossHudVisuals('boss-psycho', '🧠', sc.title, sc.st, 5);

      if (sc.st === 3) {
        psychoAlonso.phase = 2;
        const spawnClones = () => {
          for (let i = 0; i < 2; i++) {
            const cm = buildPsychoAlonsoMesh();
            const cpos = psychoAlonso.pos.clone().add(new THREE.Vector3(i === 0 ? -4.5 : 4.5, 0, i === 0 ? 4.5 : -4.5));
            cm.root.position.copy(cpos);
            scene.add(cm.root);
            psychoClones.push({ mesh: cm, pos: cpos, hp: 145, timer: 1.3 });
          }
          setTelegraphText('💻 ¡CLONES GLITCH ACTIVOS! DESTRÚYELOS (TAB) PARA ROMPER SU ESCUDO', true, 4000);
          if (typeof liveComms !== 'undefined') liveComms.say('Derek', '¡Alonso entró en bucle BSOD! Usa Tab para eliminar sus 2 clones glitch primero.', CINE_PROFILES.izak, '#00b4ff', 4.5);
        };
        if (typeof playPsychoPhase2Cinematic === 'function') playPsychoPhase2Cinematic(spawnClones);
        else spawnClones();
      } else {
        if (typeof liveComms !== 'undefined') liveComms.say('Alonso Psicópata', sc.msg, CINE_PROFILES.psycho, '#ff0054', 4.2);
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          const color = k % 2 ? 0xff0054 : 0x00f5ff;
          const m = acquireProjectileMesh(`psycho-box:${color}`, () => new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 0.42, 0.42),
            new THREE.MeshBasicMaterial({ color })
          ));
          m.position.copy(psychoAlonso.pos).add(new THREE.Vector3(0, 1.5, 0));
          scene.add(m);
          enemyProjectiles.push({ mesh: m, vel: new THREE.Vector3(Math.cos(ang) * 19, 0, Math.sin(ang) * 19), dmg: 16, life: 3.0 });
        }
      }
    }
  }

  if (psychoAlonso.hp <= 0) {
    psychoAlonso.active = false;
    psychoAlonso.mesh.root.visible = false;
    cleanupPsychoExtras();
    postureSys.reset(null);
    resolveQTE(false);
    document.body.classList.remove('boss-psycho', 'boss-titan', 'boss-staggered');
    const bh = document.getElementById('boss-hud');
    if (bh) bh.classList.remove('active');
    setTelegraphText('');

    state.psychoAlonsoDefeated = true;
    state.psychoPower = true;
    state.storyResolved = true;
    const cash = Math.round(720 * (window.U10 && window.U10.talents ? window.U10.talents.getMoneyMultiplier() : 1));
    state.money += cash;
    state.rep += 75;
    if (window.U10 && window.U10.stats) {
      window.U10.stats.data.bossesDefeatedCount++;
      window.U10.stats.data.totalMoneyEarned += cash;
    }
    gainXP(300);
    if (typeof achSys !== 'undefined') achSys.scanState();
    saveBridge.markDirty();
    notifyRewardBurst('🎬 ¡ACTO V COMPLETADO! +20% DAÑO');

    const afterWin = () => {
      audio.setMode('chill');
      unlockEgg('psycho_alonso', 'Reinicio del Sistema', `¡Calmaste a Alonso Psicópata! +$${cash} y Overclock (+20% Daño).`);
      const loy = getLoyaltyScore();
      if (loy >= 65) showToast('🏆 Acto V cerrado con LEALTAD ALTA. ¡Final 5 listo en Celular (L)!', '#06d6a0');
      else if (loy <= 40) showToast('🔥 Acto V cerrado con CIZAÑA ALTA. ¡Revisa Finales 3 y 4 en Celular (L)!', '#ff9f1c');
      if (state.sansDefeated) showToast('💀🧠 ¡FINAL SECRETO 6 DESBLOQUEADO! Ábrelo en Celular (L → Finales).', '#00f5ff');
      updateHUD();
    };
    if (typeof playPsychoVictoryCinematic === 'function') playPsychoVictoryCinematic(afterWin);
    else afterWin();
  }
}

function updatePsychoAlonso(dt, enemyDt, elapsed) {
  // Zonas corruptas BSOD en el suelo
  for (let i = psychoZones.length - 1; i >= 0; i--) {
    const z = psychoZones[i];
    z.timer -= enemyDt;
    if (!z.erupted) {
      z.mesh.scale.setScalar(0.85 + Math.sin(elapsed * 26) * 0.15);
      if (z.timer <= 0) {
        z.erupted = true;
        z.life = 0.6;
        z.mesh.material.color.setHex(0xff0054);
        if (audio.playGlitch) audio.playGlitch();
        spawnParticles(z.pos.clone().add(new THREE.Vector3(0, 1, 0)), 16, 0xff0054, 6, 7, 0.5, 0.22);
        if (player.pos.distanceTo(z.pos) < 3.1 && player.dashTimer <= 0) damagePlayer(22, z.pos);
      }
    } else {
      z.life -= enemyDt;
      if (z.life <= 0) { scene.remove(z.mesh); psychoZones.splice(i, 1); }
    }
  }

  // Ondas de LAG (saltables)
  for (let i = psychoLagRings.length - 1; i >= 0; i--) {
    const r = psychoLagRings[i];
    r.radius += r.speed * enemyDt;
    r.mesh.scale.setScalar(r.radius / 1.5);
    r.mesh.material.opacity = Math.max(0, 1 - r.radius / r.maxR);
    const d2d = Math.hypot(player.pos.x - r.mesh.position.x, player.pos.z - r.mesh.position.z);
    if (!r.hit && Math.abs(d2d - r.radius) < 1.2 && player.pos.y < 1.1 && player.dashTimer <= 0) {
      r.hit = true;
      player.velX *= 0.25;
      player.velZ *= 0.25;
      player.dashEnergy = Math.max(0, player.dashEnergy - 22);
      triggerScreenGlitch(0.28, false);
      spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '999ms LAG', '#00f5ff');
      damagePlayer(12, r.mesh.position);
    }
    if (r.radius >= r.maxR) {
      scene.remove(r.mesh);
      psychoLagRings.splice(i, 1);
    }
  }

  // Clones Glitch
  for (let i = psychoClones.length - 1; i >= 0; i--) {
    const c = psychoClones[i];
    if (c.hp <= 0) {
      scene.remove(c.mesh.root);
      psychoClones.splice(i, 1);
      spawnParticles(c.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 18, 0x00f5ff, 6, 5, 0.55, 0.2);
      if (psychoAlonso && psychoAlonso.active) {
        postureSys.add(28, 'psycho');
        if (psychoClones.length === 0) {
          showToast('💥💻 ¡TODOS LOS CLONES ELIMINADOS! Escudo de Alonso destruido.', '#ffd166');
        }
      }
      continue;
    }
    const toP = new THREE.Vector3(player.pos.x - c.pos.x, 0, player.pos.z - c.pos.z);
    const d = toP.length();
    c.mesh.root.rotation.y = Math.atan2(toP.x, toP.z);
    if (d > 2.2) moveWithSlide(c.pos, (toP.x / d) * 6.4 * enemyDt, (toP.z / d) * 6.4 * enemyDt, 0.5);
    c.mesh.root.position.copy(c.pos);
    c.timer -= enemyDt;
    if (c.timer <= 0 && d < 2.8) {
      c.timer = 1.4;
      damagePlayer(15, c.pos);
    }
  }

  if (!psychoAlonso || !psychoAlonso.active) {
    document.body.classList.remove('boss-shielded');
    return;
  }

  // Sincronizar escudo visual mientras queden clones vivos
  const shieldUp = psychoClones.length > 0;
  document.body.classList.toggle('boss-shielded', shieldUp);
  if (psychoShieldMesh) {
    psychoShieldMesh.visible = shieldUp;
    if (shieldUp) psychoShieldMesh.rotation.y += dt * 3.0;
  }

  const pm = psychoAlonso.mesh;
  const toP = new THREE.Vector3(player.pos.x - psychoAlonso.pos.x, 0, player.pos.z - psychoAlonso.pos.z);
  const d = toP.length();
  pm.root.rotation.y = Math.atan2(toP.x, toP.z);
  if (pm.rgbStrip) pm.rgbStrip.material.color.setHSL((elapsed * 2.5) % 1, 1.0, 0.52);
  pm.headG.rotation.z = Math.sin(elapsed * 28) * 0.22;

  if (d > 2.5) {
    const spd = (psychoAlonso.phase === 2 ? 7.6 : 6.4) * DIFFICULTY.enemySpdMult;
    moveWithSlide(psychoAlonso.pos, (toP.x / d) * spd * enemyDt, (toP.z / d) * spd * enemyDt, 0.55);
    pm.walkPhase += enemyDt * 12;
    const sw = Math.sin(pm.walkPhase) * 0.65;
    pm.leftLeg.rotation.x = sw; pm.rightLeg.rotation.x = -sw;
  }

  psychoAlonso.teleportCD -= enemyDt;
  if (psychoAlonso.teleportCD <= 0) {
    psychoAlonso.teleportCD = psychoAlonso.phase === 2 ? 3.2 : 4.5;
    spawnParticles(psychoAlonso.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 16, 0x00f5ff, 6, 4, 0.45, 0.18);
    const ang = Math.random() * Math.PI * 2;
    psychoAlonso.pos.set(player.pos.x + Math.cos(ang) * 5.2, 0, player.pos.z + Math.sin(ang) * 5.2);
    triggerScreenGlitch(0.22, false);
    if (audio.playPsychoLaugh) audio.playPsychoLaugh();
    spawnFloatingNum(psychoAlonso.pos.clone().add(new THREE.Vector3(0, 2.5, 0)), '[TELEPORT.EXE]', '#00f5ff');
  }

  if (psychoAlonso.stage >= 2) {
    psychoAlonso.lagWaveCD -= enemyDt;
    if (psychoAlonso.lagWaveCD <= 0) {
      psychoAlonso.lagWaveCD = psychoAlonso.stage >= 4 ? 4.4 : 6.0;
      spawnPsychoLagWave();
      setTelegraphText('📶 ¡ONDA DE LAG 999ms! SALTA CON ESPACIO', true, 1200);
    }
  }

  psychoAlonso.timer -= enemyDt;
  if (psychoAlonso.timer <= 0) {
    psychoAlonso.timer = psychoAlonso.phase === 2 ? 1.15 : 1.48;
    if (d < 3.4) {
      pm.rightArm.rotation.x = -2.4;
      damagePlayer(22, psychoAlonso.pos);
    } else if (Math.random() < 0.5) {
      const orig = psychoAlonso.pos.clone().add(new THREE.Vector3(0, 1.7, 0));
      spawnEnemyProjectile(orig, 23, 0xff0054, 15, 0.36, 0);
      spawnEnemyProjectile(orig, 22, 0x00f5ff, 14, 0.32, 0.25);
      spawnEnemyProjectile(orig, 22, 0xffd166, 14, 0.32, -0.25);
    } else {
      const zm = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 3.0, 18),
        new THREE.MeshBasicMaterial({ color: 0x00b4ff, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
      );
      zm.rotation.x = -Math.PI / 2;
      zm.position.set(player.pos.x, 0.12, player.pos.z);
      scene.add(zm);
      psychoZones.push({ mesh: zm, pos: player.pos.clone(), timer: 0.9, erupted: false, life: 0.6 });
    }
  } else {
    pm.rightArm.rotation.x *= 0.88;
  }
  pm.root.position.copy(psychoAlonso.pos);
}
// === FIN DE PARTE 3 DE 6 DE JS/MAIN.JS — PEGA LA PARTE 4 JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAIN.JS (EDICIÓN UNIFICADA v8)
// PARTE 4 DE 6: initExtraSystems(), QTE + POSTURA, POOL DE PROYECTILES, COMBATE
//               Y ARMAS 1–5, 8 SÚPER PODERES, JEFE FER, OVNI, damagePlayer() CON
//               DIRECCIÓN DE DAÑO Y RESET TOTAL, getActiveCombatTarget()
// =================================================================================================

// ==================== 19. INICIALIZADOR MAESTRO DE SISTEMAS EXTRA ====================
function initExtraSystems() {
  initMainScreenFX();
  if (typeof initCinematicsSystem === 'function') initCinematicsSystem();
  styleSys.init();
  lockSys.init();
  skateSys.build();
  if (typeof kamejaSys !== 'undefined' && typeof kamejaSys.initUI === 'function') kamejaSys.initUI();
  hellSys.enhance();
  if (typeof expandHellDimension === 'function') expandHellDimension();

  // Ampliar límites caminables del Inframundo sin duplicar envolturas
  if (typeof moveWithSlide === 'function' && !moveWithSlide._v7HellWrapped) {
    const _baseSlide = moveWithSlide;
    window.moveWithSlide = function (pos, dx, dz, r = 0.48) {
      if (state.inHell) {
        pos.x = Math.max(178, Math.min(302, pos.x + dx));
        pos.z = Math.max(-76, Math.min(54, pos.z + dz));
        return;
      }
      _baseSlide(pos, dx, dz, r);
    };
    window.moveWithSlide._v7HellWrapped = true;
  }

  // 1. Auto Deportivo V8 en Calle Alfredo Eguiarte + 2 Patrullas + GPS 3D
  if (!playerCar) {
    const c3d = buildSportCar3D(0x8a1538, false);
    c3d.group.position.copy(ARENA_COORDS.carSpawn);
    c3d.group.rotation.y = Math.PI / 2;
    scene.add(c3d.group);
    const cTag = makeTag(c3d.group, 'Auto Deportivo 011', '🏎️');
    cTag.position.y = 2.5;
    playerCar = {
      mesh: c3d.group,
      bodyPivot: c3d.bodyPivot,
      pos: ARENA_COORDS.carSpawn.clone(),
      rotY: Math.PI / 2,
      speed: 0,
      wheels: c3d.wheels,
      nitroFlame: c3d.nitroFlame,
      brakeLights: c3d.brakeLights,
      tag: cTag
    };
  }

  if (!patrolCars.length) {
    for (let i = 0; i < 2; i++) {
      const p3d = buildSportCar3D(0x1d3557, true);
      p3d.group.visible = false;
      scene.add(p3d.group);
      patrolCars.push({
        mesh: p3d.group,
        pos: new THREE.Vector3(0, 0, 113),
        rotY: 0,
        wheels: p3d.wheels,
        redBar: p3d.redBar,
        blueBar: p3d.blueBar,
        ramCD: 0,
        stunTimer: 0,
        hp: 120
      });
    }
  }

  if (!chaseRingMesh) {
    chaseRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(3.8, 0.34, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0x00f5ff })
    );
    chaseRingMesh.visible = false;
    scene.add(chaseRingMesh);
  }

  if (!chaseBeamMesh) {
    chaseBeamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.8, 32, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
    );
    chaseBeamMesh.visible = false;
    scene.add(chaseBeamMesh);
  }

  if (!carGpsArrow) {
    carGpsArrow = new THREE.Group();
    const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 1.15), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.95, 4), new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
    arrowHead.rotation.x = Math.PI / 2;
    arrowHead.position.z = 0.88;
    carGpsArrow.add(arrowShaft, arrowHead);
    carGpsArrow.visible = false;
    scene.add(carGpsArrow);
  }

  if (!shieldSphereMesh) {
    shieldSphereMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0x4cc9f0, transparent: true, opacity: 0.26, wireframe: true })
    );
    shieldSphereMesh.visible = false;
    scene.add(shieldSphereMesh);
  }

  // 2. Altar del Juicio (El Calaca) en Arena Abierta del Patio Norte
  if (!sansAltarMesh) {
    const sPos = ARENA_COORDS.sans;
    const altarG = new THREE.Group();
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.5, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x161622, roughness: 0.5 })
    );
    ped.position.y = 0.45;
    altarG.add(ped);
    const skullOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
    skullOrb.position.y = 1.65;
    altarG.add(skullOrb);
    const auraRing = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.09, 8, 22), new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
    auraRing.rotation.x = Math.PI / 2;
    auraRing.position.y = 0.12;
    altarG.add(auraRing);
    altarG.position.copy(sPos);
    scene.add(altarG);
    const sansTag = makeTag(altarG, 'Altar del Juicio (El Calaca)', '💀');
    sansAltarMesh = { group: altarG, orb: skullOrb, ring: auraRing, tag: sansTag, pos: sPos.clone() };

    const pMat = new THREE.MeshStandardMaterial({ color: 0x161626, roughness: 0.4, metalness: 0.5 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
    [[-14, -10], [14, -10], [-14, 10], [14, 10]].forEach(([ox, oz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 5.2, 8), pMat);
      col.position.set(sPos.x + ox, 2.6, sPos.z + oz);
      scene.add(col);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
      orb.position.set(sPos.x + ox, 5.6, sPos.z + oz);
      scene.add(orb);
    });
    const floorRing = new THREE.Mesh(
      new THREE.RingGeometry(13.5, 14.3, 40),
      new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.set(sPos.x, 0.06, sPos.z);
    scene.add(floorRing);
  }

  // 3. PC Maldita de Alonso (Acto V — Alonso Psicópata)
  if (!cursedPcMesh) {
    const pPos = ARENA_COORDS.psycho;
    const pcG = new THREE.Group();
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.85, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x222230, roughness: 0.6 })
    );
    desk.position.y = 0.42;
    pcG.add(desk);
    const mon = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.1), new THREE.MeshBasicMaterial({ color: 0x0052ff }));
    mon.position.set(0, 1.25, 0);
    pcG.add(mon);
    const kbMesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.35), new THREE.MeshBasicMaterial({ color: 0xff0054 }));
    kbMesh.position.set(0, 0.89, 0.25);
    pcG.add(kbMesh);
    pcG.position.copy(pPos);
    scene.add(pcG);
    const pcTag = makeTag(pcG, 'PC Maldita (Acto V)', '💻');
    cursedPcMesh = { group: pcG, monitor: mon, kb: kbMesh, tag: pcTag, pos: pPos.clone() };
  }

  // 4. HUD auxiliar de persecución (solo aparece cuando no se usa #car-hud o para el aviso de Benavides)
  const container = document.getElementById('game-container') || document.body;
  if (!carHudEl) {
    const hasUnifiedCarHud = !!document.getElementById('car-hud');
    carHudEl = document.createElement('div');
    carHudEl.id = 'car-hud-hint-legacy-guard';
    Object.assign(carHudEl.style, {
      position: 'absolute',
      bottom: hasUnifiedCarHud ? '156px' : '76px',
      left: '50%',
      transform: 'translateX(-50%)',
      background: 'rgba(18,15,27,0.92)',
      border: '2px solid #00f5ff',
      borderRadius: '16px',
      padding: '8px 16px',
      display: 'none',
      flexDirection: 'column',
      gap: '4px',
      zIndex: '40',
      minWidth: '300px'
    });
    carHudEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-family:'Fredoka',sans-serif;font-size:0.86rem;color:#ffd166;">
        <span>🏎️ AUTO DEPORTIVO 011</span><span id="car-speed">0 km/h</span>
      </div>
      <div style="display:flex;gap:8px;align-items:center;font-size:0.7rem;">
        <span>❤️</span><div class="bar-bg"><div id="car-hp-fill" class="bar-fill" style="background:#ef476f;width:100%;"></div></div>
      </div>
      <div id="car-chase-info" style="display:none;font-size:0.75rem;font-weight:800;color:#ff4d8d;text-align:center;"></div>
    `;
    container.appendChild(carHudEl);

    // Mostrar indicador de persecución dentro del #car-hud unificado si existe
    if (hasUnifiedCarHud && !document.getElementById('car-chase-info-unified')) {
      const chaseBar = document.createElement('div');
      chaseBar.id = 'car-chase-info-unified';
      chaseBar.style.cssText = 'display:none;font-size:0.68rem;font-weight:800;color:#ff4d8d;text-align:center;font-family:"JetBrains Mono",monospace;border-top:1px solid rgba(255,255,255,0.1);padding-top:4px;';
      document.getElementById('car-hud').appendChild(chaseBar);
    }
  }

  if (!teacherChaseHudEl) {
    teacherChaseHudEl = document.createElement('div');
    teacherChaseHudEl.id = 'teacher-chase-hud';
    Object.assign(teacherChaseHudEl.style, {
      position: 'absolute', top: '62px', left: '50%', transform: 'translateX(-50%)',
      background: 'rgba(65,10,14,0.94)', border: '2px solid #ffd166', borderRadius: '14px',
      padding: '7px 16px', display: 'none', gap: '12px', alignItems: 'center', zIndex: '38', fontWeight: '800', fontSize: '0.82rem'
    });
    teacherChaseHudEl.innerHTML = `<span>📚 ¡ESCAPA DEL EXAMEN DE BENAVIDES!</span><span id="tc-timer" style="color:#ffd166;">35.0s</span>`;
    container.appendChild(teacherChaseHudEl);
  }

  syncRudolfInfectedUI();
  updateHUD();
}

// ==================== 20. SISTEMA QTE CRÍTICO INTEGRADO CON POSTURA Y TODOS LOS JEFES ====================
function getActiveBossPostureKey() {
  if (state.inMoon && window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active) return 'moon';
  if (state.inMoleTunnel && window.U10 && window.U10.moleTunnel && window.U10.moleTunnel.boss && window.U10.moleTunnel.boss.active) return 'mole';
  if (bully && bully.active) return 'fer';
  if (hulkBoss && hulkBoss.active) return 'hulk';
  if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) return 'electro';
  if (sansBoss && sansBoss.active) return 'sans';
  if (psychoAlonso && psychoAlonso.active) return 'psycho';
  if (state.inHell && hellDemon && hellDemon.alive && player.pos.distanceTo(hellDemon.pos) < 28) return 'demon';
  if (state.ufoActive) return 'ufo';
  return null;
}

function triggerQTE(targetObj) {
  if (qte.active || !targetObj) return;
  qte.active = true;
  qte.maxTime = (typeof DIFFICULTY !== 'undefined' ? DIFFICULTY.qteWindow : 0.85) + 0.18;
  qte.timer = qte.maxTime;
  qte.targetEntity = targetObj;
  const el = document.getElementById('qte-overlay');
  if (el) {
    el.classList.remove('qte-hit', 'qte-miss');
    el.classList.add('active');
    el.style.display = 'flex';
  }
}

function resolveQTE(success) {
  if (!qte.active) return;
  qte.active = false;
  const el = document.getElementById('qte-overlay');
  const targetRef = qte.targetEntity;
  qte.targetEntity = null;

  if (el) {
    el.classList.add(success ? 'qte-hit' : 'qte-miss');
    setTimeout(() => {
      el.classList.remove('active', 'qte-hit', 'qte-miss');
      el.style.display = 'none';
    }, success ? 180 : 120);
  }

  if (success && targetRef) {
    if (window.U10 && window.U10.stats) window.U10.stats.data.qteCritsLanded++;
    slowMo = 0.42;
    shakeTimer = 0.38;
    audio.playCrit();
    const ui = getUI();
    if (ui && typeof ui.triggerHitMarker === 'function') ui.triggerHitMarker(true);
    addCombo(120, '💥 ¡CRÍTICO QTE!');

    const bossKey = getActiveBossPostureKey();
    if (bossKey) postureSys.add(36, bossKey);
    const critDmg = Math.round(145 * getDmgMult() * (bossKey ? postureSys.getBonusMult(bossKey) : 1));
    const tPos = targetRef.pos || targetRef.position;
    if (tPos) {
      spawnShockwave3D(tPos, 0xffd166, 8.2, 0.42);
      spawnParticles(tPos.clone().add(new THREE.Vector3(0, 1.8, 0)), 28, 0xffd166, 7, 6, 0.75, 0.24);
      spawnFloatingNum(tPos.clone().add(new THREE.Vector3(0, 2.9, 0)), `💥 ¡CRÍTICO -${critDmg}!`, '#ffd166');
    }

    if (bully && bully.active) damageBully(critDmg);
    if (hulkBoss && hulkBoss.active) damageHulk(critDmg);
    if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) damageElectroMateo(critDmg);
    if (sansBoss && sansBoss.active) tryHitSans(critDmg);
    if (psychoAlonso && psychoAlonso.active) damagePsychoAlonso(critDmg);
    if (state.ufoActive) damageUfo(critDmg);
    if (state.inHell && hellDemon && hellDemon.alive) damageHellDemon(critDmg);
    if (state.inMoon && window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active) {
      window.U10.moon.damageLunarBoss(critDmg);
    }
    if (state.inMoleTunnel && window.U10 && window.U10.moleTunnel && window.U10.moleTunnel.boss && window.U10.moleTunnel.boss.active) {
      window.U10.moleTunnel.damageMoleKing(critDmg);
    }
    notifyRewardBurst(`💥 ¡QTE CRÍTICO -${critDmg}!`);
  }
}
// Marcar compatibilidad para que U10 no vuelva a envolver y duplique daño QTE
resolveQTE._u10Moon = true;
resolveQTE._u10Hmo = true;
resolveQTE._u10Wrapped = true;

safeBind('qte-overlay', 'pointerdown', e => {
  e.stopPropagation();
  resolveQTE(true);
});
safeBind('qte-overlay', 'keydown', e => {
  if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    resolveQTE(true);
  }
});

// ==================== 21. POOL DE PROYECTILES Y PROYECTILES ENEMIGOS ====================
const projectileMeshPools = new Map();

function acquireProjectileMesh(key, factory) {
  const pool = projectileMeshPools.get(key);
  const mesh = pool && pool.length ? pool.pop() : factory();
  mesh.userData.projectilePoolKey = key;
  mesh.visible = true;
  mesh.position.set(0, 0, 0);
  mesh.rotation.set(0, 0, 0);
  mesh.scale.set(1, 1, 1);
  return mesh;
}

function releaseProjectileMesh(mesh) {
  if (!mesh) return;
  scene.remove(mesh);
  const key = mesh.userData && mesh.userData.projectilePoolKey;
  if (!key) return;
  mesh.visible = false;
  mesh.position.set(0, 0, 0);
  mesh.rotation.set(0, 0, 0);
  mesh.scale.set(1, 1, 1);
  let pool = projectileMeshPools.get(key);
  if (!pool) projectileMeshPools.set(key, pool = []);
  if (pool.length < 64) {
    pool.push(mesh);
    return;
  }
  mesh.traverse(object => {
    if (object.geometry && object.geometry.dispose) object.geometry.dispose();
    if (object.material) {
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(material => material && material.dispose && material.dispose());
    }
  });
}

function spawnEnemyProjectile(origin, speed = 18, color = 0xff4d8d, dmg = 14, size = 0.38, spreadAng = 0) {
  const dir = player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(origin).normalize();
  if (spreadAng !== 0) dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), spreadAng);
  const poolKey = `enemy-sphere:${size}:${color}`;
  const m = acquireProjectileMesh(poolKey, () => new THREE.Mesh(
    new THREE.SphereGeometry(size, 8, 8),
    new THREE.MeshBasicMaterial({ color })
  ));
  m.position.copy(origin);
  scene.add(m);
  enemyProjectiles.push({
    mesh: m,
    origin: origin.clone(),
    vel: dir.multiplyScalar(speed),
    dmg: Math.round(dmg * (typeof DIFFICULTY !== 'undefined' ? DIFFICULTY.enemyDmgMult : 1.35)),
    life: 3.6,
    nearMissAwarded: false
  });
}

// ==================== 22. DAÑO EN ÁREA UNIFICADO (INCLUYE BARRILES, LUNA, TOPOS Y DRONES) ====================
function hitNearbyEnemiesAoE(center, radius, dmg, label = '💥 IMPACTO') {
  let hits = 0;

  if (bully && bully.active && center.distanceTo(bully.pos) < radius) {
    damageBully(dmg);
    hits++;
  }

  if (hulkBoss && hulkBoss.active) {
    hulkArenaProps.forEach(p => {
      if (p.intact && p.type === 'barrel' && center.distanceTo(p.pos) < radius + 1.2) {
        shatterArenaProp(p, true);
        hits++;
      }
    });
    if (center.distanceTo(hulkBoss.pos) < radius + 1.0) {
      damageHulk(dmg);
      hits++;
    }
  }

  if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
    electroGenerators.forEach((g, idx) => {
      if (g.alive && center.distanceTo(g.pos) < radius + 1.8) {
        damageElectroGenerator(idx, dmg);
        hits++;
      }
    });
    electroOrbs.forEach(o => {
      if (center.distanceTo(o.pos) < radius + 1.5) {
        o.hp -= dmg;
        hits++;
      }
    });
    if (center.distanceTo(electroBoss.pos) < radius + 2.4) {
      damageElectroMateo(dmg);
      hits++;
    }
  }

  if (sansBoss && sansBoss.active && center.distanceTo(sansBoss.pos) < radius + 0.6) {
    tryHitSans(dmg);
    hits++;
  }

  if (psychoAlonso && psychoAlonso.active && center.distanceTo(psychoAlonso.pos) < radius + 0.6) {
    damagePsychoAlonso(dmg);
    hits++;
  }

  for (let i = psychoClones.length - 1; i >= 0; i--) {
    if (center.distanceTo(psychoClones[i].pos) < radius) {
      psychoClones[i].hp -= dmg;
      spawnFloatingNum(psychoClones[i].pos.clone().add(new THREE.Vector3(0, 2, 0)), `-${dmg}`, '#00f5ff');
      hits++;
    }
  }

  for (let mi = gammaMinions.length - 1; mi >= 0; mi--) {
    if (center.distanceTo(gammaMinions[mi].pos) < radius) {
      damageGammaMinion(mi, dmg);
      hits++;
    }
  }

  for (let zi = cafeZombies.length - 1; zi >= 0; zi--) {
    if (center.distanceTo(cafeZombies[zi].pos) < radius) {
      damageCafeZombie(zi, dmg);
      hits++;
    }
  }

  if (state.inHell) {
    hellImps.forEach((imp, idx) => {
      if (imp.alive && center.distanceTo(imp.pos) < radius) {
        damageHellImp(idx, dmg);
        hits++;
      }
    });
    if (hellDemon && hellDemon.alive && center.distanceTo(hellDemon.pos) < radius + 1.4) {
      damageHellDemon(dmg);
      hits++;
    }
  }

  if (state.inMoon && window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active) {
    const mSys = window.U10.moon;
    mSys.shieldCrystals.forEach((c, ci) => {
      if (c.alive && center.distanceTo(c.pos) < radius + 2.4) {
        mSys.damageCrystal(ci, dmg);
        hits++;
      }
    });
    for (let di = mSys.lunarDrones.length - 1; di >= 0; di--) {
      if (center.distanceTo(mSys.lunarDrones[di].mesh.position) < radius + 3.0) {
        mSys.damageLunarDrone(di, dmg);
        hits++;
      }
    }
    if (Math.hypot(center.x - mSys.boss.pos.x, center.z - mSys.boss.pos.z) < radius + 9.0) {
      mSys.damageLunarBoss(dmg);
      hits++;
    }
  }

  if (state.inMoleTunnel && window.U10 && window.U10.moleTunnel) {
    const tSys = window.U10.moleTunnel;
    tSys.moles.forEach((m, i) => {
      if (m.alive && center.distanceTo(m.pos) < radius + 1.5) {
        tSys.damageMole(i, dmg);
        hits++;
      }
    });
    if (tSys.boss && tSys.boss.active && !tSys.boss.burrowed && center.distanceTo(tSys.boss.pos) < radius + 2.8) {
      tSys.damageMoleKing(dmg);
      hits++;
    }
  }

  if (window.U10 && window.U10.worldEvents && window.U10.worldEvents.activeEvent && window.U10.worldEvents.activeEvent.type === 'drone_patrol') {
    window.U10.worldEvents.entities.forEach(ent => {
      if (ent.kind === 'spy_drone' && ent.alive && center.distanceTo(ent.mesh.position) < radius + 2.8) {
        window.U10.worldEvents.damageSpyDrone(ent, dmg);
        hits++;
      }
    });
  }

  if (hits > 0) {
    addCombo(42 * hits, label);
    const ui = getUI();
    if (ui && typeof ui.triggerHitMarker === 'function') ui.triggerHitMarker(label.includes('REMATE') || label.includes('SLAM'));
  }
  return hits;
}
// Banderas para evitar que mejoras_y_pulimiento.js vuelva a envolver y duplique el daño
hitNearbyEnemiesAoE._u10Moon = true;
hitNearbyEnemiesAoE._u10Hmo = true;
hitNearbyEnemiesAoE._u10Events = true;

// ==================== 23. COMBATE Y ARSENAL (1–5) + AIR SLAM + TORRETAS EN AUTO ====================
function fireWeapon() {
  if (cine.active || isDialogueOpen || pool.open || (typeof phone011 !== 'undefined' && phone011.open)) return;

  if (state.inCar) {
    if (window.U10 && window.U10.carCombat && typeof window.U10.carCombat.fireTurrets === 'function') {
      window.U10.carCombat.fireTurrets();
    }
    return;
  }

  if (state.skateboardOn && !player.onGround && !lockSys.enabled) {
    skateSys.doTrick();
    return;
  }

  const w = state.curWeapon;
  if ((w === 0 || w === 1) && !player.onGround && player.pos.y > 1.8 && !state.skateboardOn) {
    player.velY = -19.5;
    player._pendingAirSlam = true;
    audio.playDash();
    return;
  }

  if (lockSys.enabled && lockSys.target && lockSys.target.alive()) {
    const toT = lockSys.target.pos.clone().sub(player.pos);
    player.rotY = Math.atan2(toT.x, toT.z);
  }

  markWeaponSlotRecoil(w);
  const mult = getDmgMult();
  const fwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
  const origin = player.pos.clone().add(new THREE.Vector3(0, 1.35, 0)).addScaledVector(fwd, 0.8);

  if (w === 0 || w === 1) {
    player.atkComboStep = (player.atkComboStep % 3) + 1;
    player.atkTimer = 0.24;
    player.atkResetTimer = 1.15;
    const isFinisher = player.atkComboStep === 3;
    const comboBonus = isFinisher ? 1.55 : (player.atkComboStep === 2 ? 1.20 : 1.0);
    const dmg = Math.round((w === 1 ? 46 : 25) * mult * comboBonus);
    const range = isFinisher ? 4.5 : (w === 1 ? 3.9 : 3.3);
    audio.playHit(w === 1 || isFinisher);

    const slashCol = isFinisher ? 0xff4d8d : (w === 1 ? 0xffd166 : (SQUAD[state.charId].accentColor || 0x4cc9f0));
    spawnSlashArc3D(player.pos, player.rotY, slashCol, isFinisher ? 3.1 : (w === 1 ? 2.5 : 2.0), isFinisher);
    spawnParticles(origin, isFinisher ? 16 : 7, slashCol, 4.8, 3.0, 0.35, 0.16);

    const hits = hitNearbyEnemiesAoE(player.pos, range, dmg, isFinisher ? '🔥 REMATE COMBO' : '🥊 GOLPE');
    if (hits > 0 && isFinisher) {
      hitstop = 0.048;
      shakeTimer = 0.16;
    }
  } else {
    player.atkTimer = 0.20;
    player.shootRecoil = 1.0;
    const speed = w === 2 ? 36 : (w === 3 ? 28 : 50);
    const col = w === 2 ? 0xf4a261 : (w === 3 ? 0xe63946 : 0x4cc9f0);
    const dmg = Math.round((w === 2 ? 29 : (w === 3 ? 49 : 72)) * mult);
    if (w === 4) audio.playBlaster();
    else audio.playSlingshot();

    const dir = fwd.clone();
    if (lockSys.enabled && lockSys.target && lockSys.target.alive()) {
      const aimPos = lockSys.target.pos.clone().add(new THREE.Vector3(0, lockSys.target.yOff, 0));
      dir.copy(aimPos.sub(origin).normalize());
    } else if (state.inMoon && window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active) {
      const cry = window.U10.moon.shieldCrystals.find(c => c.alive);
      const aimTarget = cry ? cry.pos.clone().add(new THREE.Vector3(0, 2.8, 0)) : window.U10.moon.boss.pos;
      dir.lerp(aimTarget.clone().sub(origin).normalize(), 0.72).normalize();
    } else if (state.ufoActive) {
      const aimTarget = ufoDrones.length > 0 ? ufoDrones[0].mesh.position : ufoBoss.position;
      dir.lerp(aimTarget.clone().sub(origin).normalize(), 0.78).normalize();
    } else if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
      const gen = electroGenerators.find(g => g.alive);
      const aimTarget = gen ? gen.pos.clone().add(new THREE.Vector3(0, 2.4, 0)) : electroBoss.pos.clone().add(new THREE.Vector3(0, 1.8, 0));
      dir.lerp(aimTarget.sub(origin).normalize(), 0.62).normalize();
    } else if (hulkBoss && hulkBoss.active) {
      dir.lerp(hulkBoss.pos.clone().add(new THREE.Vector3(0, 2.0, 0)).sub(origin).normalize(), 0.55).normalize();
    }

    const heavyOrb = w === 3;
    const poolKey = `player-orb:${heavyOrb ? 'heavy' : 'regular'}:${col}`;
    const projG = acquireProjectileMesh(poolKey, () => {
      const group = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(heavyOrb ? 0.28 : 0.17, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(heavyOrb ? 0.42 : 0.28, 10, 8),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      group.add(core, halo);
      return group;
    });
    projG.position.copy(origin);
    scene.add(projG);
    projectiles.push({ mesh: projG, vel: dir.multiplyScalar(speed), dmg, explosive: heavyOrb, life: 2.2, color: col });
  }
}

// ==================== 24. LOS 8 SÚPER PODERES (X, V, Z, Y, N, M, U, O/I) Y PATINETA (K) ====================
function getPowerCdScale() {
  return (window.U10 && window.U10.talents && typeof window.U10.talents.getCooldownMultiplier === 'function')
    ? window.U10.talents.getCooldownMultiplier()
    : 1.0;
}

function fireSuperLaser() {
  if (!state.superPower || cine.active || isDialogueOpen || state.inCar) {
    showToast('🔒 Absorbe el Núcleo Cósmico en la azotea del edificio amarillo para el Rayo Cósmico (X).', '#4cc9f0');
    return;
  }
  audio.playLaserBeam();
  shakeTimer = 0.28;
  player.shootRecoil = 1.25;

  const start = player.pos.clone().add(new THREE.Vector3(0, 1.45, 0));
  let end = start.clone().add(new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)).multiplyScalar(32));
  if (lockSys.enabled && lockSys.target && lockSys.target.alive()) {
    end = lockSys.target.pos.clone().add(new THREE.Vector3(0, lockSys.target.yOff, 0));
    player.rotY = Math.atan2(end.x - player.pos.x, end.z - player.pos.z);
  }

  spawnVolumetricBeam3D(start, end, { coreColor: 0xffffff, outerColor: 0x00f5ff, radius: 0.44, duration: 0.36, rings: 6 });
  const beamDir = end.clone().sub(start).normalize();
  const beamSide = new THREE.Vector3(beamDir.z, 0, -beamDir.x).normalize();
  const beamLength = start.distanceTo(end);
  for (let i = 0; i < 3; i++) {
    const along = 0.24 + i * 0.22;
    const branchStart = start.clone().addScaledVector(beamDir, beamLength * along);
    const branchEnd = branchStart.clone()
      .addScaledVector(beamDir, 2.2 + Math.random() * 2.8)
      .addScaledVector(beamSide, (Math.random() < 0.5 ? -1 : 1) * (1.1 + Math.random() * 1.9))
      .add(new THREE.Vector3(0, (Math.random() - 0.5) * 2.8, 0));
    spawnLightningArc3D(branchStart, branchEnd, 0x65f7ff, 0.24, 0.72);
  }
  spawnParticles(end.clone(), 22, 0xffd166, 7, 5, 0.55, 0.22);

  const dmg = Math.round(96 * getDmgMult());
  hitNearbyEnemiesAoE(player.pos, 28, dmg, '⚡ RAYO CÓSMICO');
  if (state.ufoActive) {
    if (ufoDrones.length > 0) damageDrone(0, dmg);
    else { addCombo(60, '⚡ RAYO'); damageUfo(dmg); }
  }
}

function fireBoneBlasterPower() {
  if (!state.boneBlasterPower || cine.active || isDialogueOpen || state.inCar) {
    showToast('🔒 Derrota al jefe secreto EL CALACA (Altar del Juicio 0, -56) para el Blaster Óseo (U).', '#00f5ff');
    return;
  }
  if (state.boneBlasterCD > 0) {
    showToast(`💀 Blaster Óseo recargando (${state.boneBlasterCD.toFixed(1)}s)...`, '#00f5ff');
    return;
  }
  state.boneBlasterCD = 7.5 * getPowerCdScale();
  const fwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
  const sp = player.pos.clone().add(new THREE.Vector3(0, 2.25, 0)).addScaledVector(fwd, 1.5);
  let tgt = sp.clone().addScaledVector(fwd, 34);
  if (lockSys.enabled && lockSys.target && lockSys.target.alive()) {
    tgt = lockSys.target.pos.clone().add(new THREE.Vector3(0, lockSys.target.yOff, 0));
    player.rotY = Math.atan2(tgt.x - player.pos.x, tgt.z - player.pos.z);
  }

  if (audio.playGasterFire) audio.playGasterFire();
  shakeTimer = 0.36;

  const skull = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.9, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.4 })
  );
  skull.position.copy(sp);
  skull.lookAt(tgt);
  scene.add(skull);
  setTimeout(() => scene.remove(skull), 420);

  spawnVolumetricBeam3D(sp, tgt, { coreColor: 0xffffff, outerColor: 0x00d9ff, radius: 0.85, duration: 0.45, rings: 8 });
  spawnShockwave3D(player.pos, 0x00f5ff, 6.5, 0.4);

  const dmg = Math.round(150 * getDmgMult());
  hitNearbyEnemiesAoE(player.pos, 32, dmg, '💀 BLASTER ÓSEO');
  if (state.ufoActive) {
    if (ufoDrones.length > 0) damageDrone(0, dmg);
    else damageUfo(dmg);
  }
  showToast('💀⚡ ¡GASTER BLASTER ÓSEO DISPARADO!', '#00f5ff');
}

function fireInfernalNova() {
  if (!state.hellAura || cine.active || isDialogueOpen || state.inCar) {
    showToast('🔒 Necesitas el Aura Infernal (completa el Inframundo) para usar Onda V.', '#ff5400');
    return;
  }
  audio.playShockwave();
  shakeTimer = 0.34;
  player.celebrateTimer = 0.4;
  spawnShockwave3D(player.pos, 0xff5400, 14, 0.5);
  spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 34, 0xff5400, 9, 4, 0.65, 0.24);
  const dmg = Math.round(104 * getDmgMult());
  hitNearbyEnemiesAoE(player.pos, 14, dmg, '🔥 NOVA INFERNAL');
  if (state.ufoActive && ufoDrones.length > 0) damageDrone(0, dmg);
  showToast('🔥 ¡ONDA EXPANSIVA INFERNAL!', '#ff5400');
}

function triggerChronoFreeze() {
  if (!state.chronoUnlocked || cine.active || isDialogueOpen) {
    showToast('🔒 Compra el Poder Crono-Z con El Alquimista del Patio (52, 36).', '#4cc9f0');
    return;
  }
  if (state.chronoTimer > 0) return;
  state.chronoTimer = 6.5;
  audio.playChrono();
  spawnShockwave3D(player.pos, 0x4cc9f0, 16, 0.55);
  spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 24, 0x4cc9f0, 7, 4, 0.7, 0.2);
  showToast('⏳ ¡CRONO-CONGELACIÓN ACTIVADA (6.5s)!', '#4cc9f0');
}

function fireGammaSmash() {
  if (!state.gammaPower || cine.active || isDialogueOpen || state.inCar) {
    showToast('🔒 Derrota y cura a Hulk Rudolf (Lab 102) para el Salto Sísmico Gamma (Y).', '#70e000');
    return;
  }
  if (state.gammaCD > 0) {
    showToast(`☢️ Salto Gamma recargando (${state.gammaCD.toFixed(1)}s)...`, '#70e000');
    return;
  }
  state.gammaCD = 8.5 * getPowerCdScale();
  player.velY = 11.4;
  player.onGround = false;
  player.invuln = 0.9;
  audio.playJump(true);
  setTimeout(() => {
    shakeTimer = 0.48;
    if (audio.playRockSmash) audio.playRockSmash();
    audio.playShockwave();
    spawnShockwave3D(player.pos, 0x70e000, 15, 0.55);
    spawnPhysicalDebris(player.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 10, 0x70e000, 9, 8, 0.28, 1.1);
    const dmg = Math.round(140 * getDmgMult());
    hitNearbyEnemiesAoE(player.pos, 15, dmg, '☢️ SALTO GAMMA');
    showToast('☢️ ¡SALTO SÍSMICO GAMMA!', '#70e000');
  }, 340);
}

function activateElectroShield() {
  if (!state.shieldPower || cine.active || isDialogueOpen) {
    showToast('🔒 Habla con Izak junto a Biblioteca (38, 6) para el Escudo Electromagnético (N).', '#4cc9f0');
    return;
  }
  if (state.shieldCD > 0) {
    showToast(`🛡️ Escudo recargando (${state.shieldCD.toFixed(1)}s)...`, '#4cc9f0');
    return;
  }
  state.shieldCD = 14.0 * getPowerCdScale();
  state.shieldAuraTimer = 7.5;
  state.shield = Math.min(100, state.shield + 55);
  audio.playPortal();
  updateHUD();
  showToast('🛡️ ¡ESCUDO ELECTROMAGNÉTICO ACTIVO (7.5s)! Absorbe daño y refleja proyectiles.', '#4cc9f0');
}

function fireChainLightning() {
  if (!state.chainPower || cine.active || isDialogueOpen || state.inCar) {
    showToast('🔒 Completa la trama de Alonso (F2) con Las Chavas de 4to para Relámpago (M).', '#ffd166');
    return;
  }
  if (state.chainCD > 0) {
    showToast(`⚡ Relámpago recargando (${state.chainCD.toFixed(1)}s)...`, '#ffd166');
    return;
  }
  state.chainCD = 7.5 * getPowerCdScale();
  if (audio.playElectroZap) audio.playElectroZap();
  else audio.playBlaster();
  shakeTimer = 0.26;
  const dmg = Math.round(112 * getDmgMult());
  const targets = [];

  if (bully && bully.active && player.pos.distanceTo(bully.pos) < 28) targets.push({ pos: bully.pos, hit: () => damageBully(dmg) });
  if (hulkBoss && hulkBoss.active && player.pos.distanceTo(hulkBoss.pos) < 28) targets.push({ pos: hulkBoss.pos, hit: () => damageHulk(dmg) });
  if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
    electroGenerators.forEach((g, idx) => { if (g.alive && player.pos.distanceTo(g.pos) < 28) targets.push({ pos: g.pos, hit: () => damageElectroGenerator(idx, dmg) }); });
    if (player.pos.distanceTo(electroBoss.pos) < 28) targets.push({ pos: electroBoss.pos, hit: () => damageElectroMateo(dmg) });
  }
  if (sansBoss && sansBoss.active && player.pos.distanceTo(sansBoss.pos) < 28) targets.push({ pos: sansBoss.pos, hit: () => tryHitSans(dmg) });
  if (psychoAlonso && psychoAlonso.active && player.pos.distanceTo(psychoAlonso.pos) < 28) targets.push({ pos: psychoAlonso.pos, hit: () => damagePsychoAlonso(dmg) });
  psychoClones.forEach(c => { if (player.pos.distanceTo(c.pos) < 28) targets.push({ pos: c.pos, hit: () => { c.hp -= dmg; } }); });
  gammaMinions.forEach((m, i) => { if (player.pos.distanceTo(m.pos) < 28) targets.push({ pos: m.pos, hit: () => damageGammaMinion(i, dmg) }); });
  cafeZombies.forEach((z, i) => { if (player.pos.distanceTo(z.pos) < 28) targets.push({ pos: z.pos, hit: () => damageCafeZombie(i, dmg) }); });
  ufoDrones.forEach((d, i) => targets.push({ pos: d.mesh.position, hit: () => damageDrone(i, dmg) }));
  if (state.ufoActive && ufoDrones.length === 0) targets.push({ pos: ufoBoss.position, hit: () => damageUfo(dmg) });
  if (state.inHell) {
    hellImps.forEach((imp, i) => { if (imp.alive && player.pos.distanceTo(imp.pos) < 28) targets.push({ pos: imp.pos, hit: () => damageHellImp(i, dmg) }); });
    if (hellDemon && hellDemon.alive && player.pos.distanceTo(hellDemon.pos) < 28) targets.push({ pos: hellDemon.pos, hit: () => damageHellDemon(dmg) });
  }
  if (state.inMoon && window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active) {
    window.U10.moon.shieldCrystals.forEach((c, ci) => {
      if (c.alive && player.pos.distanceTo(c.pos) < 32) targets.push({ pos: c.pos, hit: () => window.U10.moon.damageCrystal(ci, dmg) });
    });
    if (player.pos.distanceTo(window.U10.moon.boss.pos) < 36) targets.push({ pos: window.U10.moon.boss.pos, hit: () => window.U10.moon.damageLunarBoss(dmg) });
  }

  let prev = player.pos.clone().add(new THREE.Vector3(0, 1.5, 0));
  targets.slice(0, 6).forEach(t => {
    const dest = t.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
    spawnLightningArc3D(prev, dest, 0xffd166, 0.34, 0.95);
    spawnParticles(dest, 14, 0x00f5ff, 5, 4, 0.45, 0.18);
    addCombo(45, '⚡ RELÁMPAGO');
    t.hit();
    prev = dest;
  });
  showToast(targets.length ? `⚡ ¡RELÁMPAGO EN CADENA (${Math.min(6, targets.length)} objetivos)!` : '⚡ ¡Chispazo descargado! Acércate a un enemigo.', '#ffd166');
}

function toggleSkateboard() {
  if (!state.skateboardOwned) {
    showToast('🔒 Compra la Patineta Pro Urbana ($140) en la Tienda (B) o habla con Mati.', '#00f5d4');
    return;
  }
  if (state.inCar) return;
  state.skateboardOn = !state.skateboardOn;
  if (skateSys.group) skateSys.group.visible = state.skateboardOn;
  audio.playClick();
  showToast(state.skateboardOn ? '🛹 ¡Patineta Pro lista! Salta (Espacio) + trucos (F/Espacio) • Shift = Manual.' : '👟 Bajaste de la patineta.', '#00f5d4');
}

// ==================== 25. JEFE ACTO I: FER, PLATILLO JEFE OVNI Y DAÑO AL JUGADOR ====================
function updateBossBar(hp, max) {
  const fill = document.getElementById('boss-hp-fill');
  const txt = document.getElementById('boss-hp-txt');
  if (fill) fill.style.width = `${Math.max(0, (hp / Math.max(1, max)) * 100)}%`;
  if (txt) txt.textContent = `${Math.max(0, Math.ceil(hp))} / ${max}`;
}

function startBullyFight() {
  if (state.inCar) exitCar();
  postureSys.reset('fer');
  player.pos.set(-42, 0, 34);
  player.rotY = Math.PI;
  bully.pos.set(-42, 0, 20);
  bully.mesh.root.position.copy(bully.pos);
  bully.hp = bully.maxHp = 840;
  bully.phase = 1;
  bully.enraged = false;
  bully.mesh.bodyWrap.scale.setScalar(1.22);

  startCinematic('boss', 5.5, '🥊 JEFE: FER (EL BULLY DE 6TO)', () => {
    bully.active = true;
    bully.timer = 1.1;
    qte.cooldown = 3.2;
    setBossHudVisuals('boss-fer', '🥊', 'FER (ACTO I • FASE 1/3)', 1, 3);
    updateBossBar(bully.hp, bully.maxHp);
    setTelegraphText('💡 TIP: ESQUIVA CON SHIFT PARA ACTIVAR CONTRAATAQUE (+65%)', false, 3200);
    audio.setMode('boss');
    if (typeof liveComms !== 'undefined') liveComms.say('Fer', '¡No importa si trajiste a toda tu banda, hoy no salen vivos de las canchas!', CINE_PROFILES.fer, '#ef476f', 4.2);
    showToast('🥊 ¡A darle a Fer! Tu banda ya viene corriendo a respaldarte.', '#d62828');
  }, 'ACTO I • DUELO EN LAS CANCHAS');
}

function damageBully(dmg) {
  if (!bully || !bully.active) return;
  const finalDmg = Math.round(dmg * postureSys.getBonusMult('fer'));
  bully.hp -= finalDmg;
  postureSys.add(9.0, 'fer');
  if (window.U10 && window.U10.stats) window.U10.stats.data.totalDamageDealt += finalDmg;
  spawnFloatingNum(bully.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), `-${finalDmg}`, '#ff4d8d');
  updateBossBar(bully.hp, bully.maxHp);

  if (bully.hp <= bully.maxHp * 0.62 && !bully.enraged) {
    bully.enraged = true;
    bully.phase = 2;
    bully.mesh.bodyWrap.scale.setScalar(1.38);
    audio.playShockwave();
    if (audio.playPhaseShift) audio.playPhaseShift();
    setBossHudVisuals('boss-fer', '🥊', 'FER (FASE 2/3 — FURIA GUINDA)', 2, 3);
    spawnShockwave3D(bully.pos, 0xff5400, 12, 0.5);
    spawnParticles(bully.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 26, 0xff5400, 6, 5, 0.65, 0.22);
    for (let k = 0; k < 5; k++) {
      spawnEnemyProjectile(bully.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 22, 0xff5400, 16, 0.4, (k - 2) * 0.35);
    }
    if (typeof liveComms !== 'undefined') liveComms.say('Fer', '¡YA ME HICIERON ENOJAR! ¡Ahora van a probar mi furia guinda de 6to!', CINE_PROFILES.fer, '#ff4d8d', 4.2);
    setTelegraphText('💢 ¡FURIA GUINDA! SALTA SUS ONDAS SÍSMICAS', false, 2000);
  } else if (bully.hp <= bully.maxHp * 0.30 && (bully.phase || 1) < 3) {
    bully.phase = 3;
    document.body.classList.add('boss-titan');
    bully.mesh.bodyWrap.scale.setScalar(1.52);
    if (audio.playPhaseShift) audio.playPhaseShift();
    setBossHudVisuals('boss-fer', '🥊', 'FER (FASE 3/3 — CAMPEÓN DE 6TO)', 3, 3);
    for (let k = 0; k < 8; k++) {
      spawnEnemyProjectile(bully.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 20, 0xff003c, 16, 0.38, (k / 8) * Math.PI * 2);
    }
  }

  if (bully.hp <= 0) {
    bully.active = false;
    bully.enraged = false;
    resolveQTE(false);
    postureSys.reset(null);
    document.body.classList.remove('boss-fer', 'boss-titan', 'boss-staggered');
    const bh = document.getElementById('boss-hud');
    if (bh) bh.classList.remove('active');
    setTelegraphText('');

    state.bullyDefeated = true;
    state.labKey = true;
    const cash = Math.round(380 * (window.U10 && window.U10.talents ? window.U10.talents.getMoneyMultiplier() : 1));
    state.money += cash;
    state.rep += state.charId === 0 ? 42 : 35;
    if (window.U10 && window.U10.stats) {
      window.U10.stats.data.bossesDefeatedCount++;
      window.U10.stats.data.totalMoneyEarned += cash;
    }
    audio.setMode('chill');
    gainXP(160);
    if (typeof achSys !== 'undefined') achSys.scanState();
    saveBridge.markDirty();
    notifyRewardBurst('🔑 ¡LLAVE MAESTRA OBTENIDA!');
    updateHUD();
    if (typeof playFerVictoryCinematic === 'function') playFerVictoryCinematic();
    checkCapoEnding();
  }
}

function spawnUfoDrones() {
  if (state.ufoDronesSpawned) return;
  state.ufoDronesSpawned = true;
  state.ufoPhase = 2;
  if (ufoShieldMesh) ufoShieldMesh.visible = true;
  document.body.classList.add('boss-shielded');
  setBossHudVisuals('boss-ovni', '🛸', 'PLATILLO JEFE ALIEN (FASE 2/2 — ESCUDO)', 2, 2);
  setTelegraphText('🛸 ¡DERRIBA LOS 3 DRONES (TAB) PARA ROMPER SU ESCUDO!', true, 3600);
  showToast('🛸 ¡FASE 2! El OVNI activó su escudo e invocó 3 Drones. ¡Derríbalos primero!', '#4cc9f0');
  for (let i = 0; i < 3; i++) {
    const dg = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 1),
      new THREE.MeshStandardMaterial({ color: 0x4cc9f0, metalness: 0.6, roughness: 0.25 })
    );
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4d8d }));
    eye.position.z = 0.85;
    dg.add(core, eye);
    scene.add(dg);
    ufoDrones.push({ mesh: dg, hp: 95, angle: (i * Math.PI * 2) / 3, fireTimer: 1.3 + i * 0.5 });
  }
}

function damageDrone(idx, dmg) {
  const d = ufoDrones[idx];
  if (!d) return;
  d.hp -= dmg;
  addCombo(40, '🛸 DRON');
  spawnFloatingNum(d.mesh.position.clone(), `-${dmg}`, '#4cc9f0');
  if (d.hp <= 0) {
    audio.playExplosion();
    spawnParticles(d.mesh.position.clone(), 16, 0x4cc9f0, 6, 5, 0.6, 0.22);
    scene.remove(d.mesh);
    ufoDrones.splice(idx, 1);
    gainXP(40);
    if (ufoDrones.length === 0) {
      if (ufoShieldMesh) ufoShieldMesh.visible = false;
      document.body.classList.remove('boss-shielded');
      postureSys.breakPosture('ufo');
      showToast('💥 ¡Todos los drones destruidos! ¡El escudo del OVNI cayó, remátalo!', '#06d6a0');
    }
  }
}

function damageUfo(dmg) {
  if (!state.ufoActive) return;
  const shielded = ufoDrones.length > 0;
  let actual = shielded ? Math.max(5, Math.round(dmg * 0.2)) : Math.round(dmg * postureSys.getBonusMult('ufo'));
  if (shielded) {
    showToast('🛡️ ¡Escudo activo! Derriba los drones primero.', '#4cc9f0');
  } else {
    postureSys.add(6.5, 'ufo');
  }
  state.ufoHp -= actual;
  if (window.U10 && window.U10.stats) window.U10.stats.data.totalDamageDealt += actual;
  spawnFloatingNum(ufoBoss.position.clone(), `-${actual}`, '#4cc9f0');
  updateBossBar(state.ufoHp, state.ufoMaxHp);
  if (state.ufoHp <= state.ufoMaxHp * 0.5 && state.ufoPhase === 1) spawnUfoDrones();
  if (state.ufoHp <= 0) {
    state.ufoActive = false;
    ufoBoss.visible = false;
    resolveQTE(false);
    postureSys.reset(null);
    ufoDrones.forEach(d => scene.remove(d.mesh));
    ufoDrones = [];
    if (ufoShieldMesh) ufoShieldMesh.visible = false;
    document.body.classList.remove('boss-ovni', 'boss-shielded', 'boss-staggered');
    const bh = document.getElementById('boss-hud');
    if (bh) bh.classList.remove('active');
    gainXP(200);
    unlockWeapon(4, 'Blaster Alienígena');
    showEnding(2);
  }
}

function damagePlayer(dmg, attackerWorldPos = null) {
  if (player.invuln > 0) return;
  if (state.shieldAuraTimer > 0) {
    dmg = Math.round(dmg * 0.35);
    spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), '🛡️ BLOQUEADO', '#4cc9f0');
  }
  if (window.U10 && window.U10.stats) window.U10.stats.data.totalDamageTaken += Number(dmg) || 0;
  notifyDamageDirection(attackerWorldPos);
  document.body.classList.add('damage-flash');
  setTimeout(() => document.body.classList.remove('damage-flash'), 170);

  styleSys.onPlayerHit();
  player.invuln = 0.65;
  player.hurtTimer = 0.28;
  shakeTimer = 0.24;
  audio.playHit(true);

  if (state.shield > 0) {
    const abs = Math.min(state.shield, dmg);
    state.shield -= abs;
    dmg -= abs;
  }
  state.hp = Math.max(0, state.hp - dmg);
  spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.1, 0)), `-${dmg}`, '#ef476f');
  updateHUD();

  if (state.hp <= 0) {
    state.hp = state.maxHp;
    resetAllBossesSafely();
    audio.setMode(state.inMoon ? 'moon' : (state.inMoleTunnel ? 'tunnel' : (state.inHell ? 'hell' : 'chill')));

    if (state.inMoon) {
      const mc = (window.U10 && window.U10.CONFIG) ? window.U10.CONFIG.MOON_CENTER : { x: 0, y: 210, z: -260 };
      player.pos.set(mc.x, mc.y + 0.5, mc.z + 20);
      showToast('🌕 Reanimado junto al módulo Apollo Sonora en La Luna.', '#9b5de5');
    } else if (state.inMoleTunnel) {
      const tc = (window.U10 && window.U10.CONFIG) ? window.U10.CONFIG.MOLE_TUNNEL_CENTER : { x: -240, y: 0, z: -120 };
      player.pos.set(tc.x, 0, tc.z + 22);
      showToast('⛏️ Reanimado en la entrada del Túnel Subterráneo.', '#ffb703');
    } else if (state.inHell) {
      player.pos.set(240, 0.5, 22);
      showToast('🔥 Don Satán te revivió en la entrada del Inframundo.', '#ff5400');
    } else {
      player.pos.set(0, 0, 86);
      showToast('🏥 Te llevaron a la enfermería. Compra escudo/armas y vuelve más fuerte.', '#ef476f');
    }
    updateHUD();
  }
}
damagePlayer._u10Wrapped = true;

function checkCapoEnding() {
  if (!state.capoShown && state.money >= 1500 && state.cargoSoldTotal >= 6 && state.bullyDefeated && state.poolWins >= 1) {
    triggerCapoEnding();
  }
}

function getActiveCombatTarget() {
  if (state.inMoon && window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active) {
    const cry = window.U10.moon.shieldCrystals.find(c => c.alive);
    if (cry) return { pos: cry.pos, hit: d => window.U10.moon.damageCrystal(cry.idx, d), name: 'Cristal Lunar' };
    return { pos: window.U10.moon.boss.pos, hit: d => window.U10.moon.damageLunarBoss(d), name: 'Emperador OVNI Lunar' };
  }
  if (state.inMoleTunnel && window.U10 && window.U10.moleTunnel) {
    const tSys = window.U10.moleTunnel;
    const mole = tSys.moles.find(m => m.alive);
    if (mole) return { pos: mole.pos, hit: d => tSys.damageMole(mole.idx, d), name: 'Hombre Topo' };
    if (tSys.boss && tSys.boss.active && !tSys.boss.burrowed) {
      return { pos: tSys.boss.pos, hit: d => tSys.damageMoleKing(d), name: 'El Rey Topo' };
    }
  }
  if (bully && bully.active) return { pos: bully.pos, hit: d => damageBully(d), name: 'Fer' };
  if (hulkBoss && hulkBoss.active) return { pos: hulkBoss.pos, hit: d => damageHulk(d), name: 'Hulk Rudolf' };
  if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
    const gen = electroGenerators.find(g => g.alive);
    if (gen) return { pos: gen.pos, hit: d => damageElectroGenerator(gen.idx, d), name: 'Generador Tesla' };
    return { pos: electroBoss.pos, hit: d => damageElectroMateo(d), name: 'Electro Mateo' };
  }
  if (sansBoss && sansBoss.active) return { pos: sansBoss.pos, hit: d => tryHitSans(d), name: 'El Calaca' };
  if (psychoAlonso && psychoAlonso.active) {
    if (psychoClones.length > 0) return { pos: psychoClones[0].pos, hit: d => { psychoClones[0].hp -= d; }, name: 'Clon Glitch' };
    return { pos: psychoAlonso.pos, hit: d => damagePsychoAlonso(d), name: 'Alonso Psicópata' };
  }
  if (gammaMinions.length > 0) return { pos: gammaMinions[0].pos, hit: d => damageGammaMinion(0, d), name: 'Slime Gamma' };
  if (cafeZombies.length > 0) return { pos: cafeZombies[0].pos, hit: d => damageCafeZombie(0, d), name: 'Alumno Cafeinado' };
  if (state.inHell) {
    const imp = hellImps.find(i => i.alive && player.pos.distanceTo(i.pos) < 24);
    if (imp) {
      const idx = hellImps.indexOf(imp);
      return { pos: imp.pos, hit: d => damageHellImp(idx, d), name: 'Demonio' };
    }
    if (hellDemon && hellDemon.alive && player.pos.distanceTo(hellDemon.pos) < 28) {
      return { pos: hellDemon.pos, hit: d => damageHellDemon(d), name: 'Señor Demonio' };
    }
  }
  if (state.ufoActive) {
    if (ufoDrones.length > 0) return { pos: ufoDrones[0].mesh.position, hit: d => damageDrone(0, d), name: 'Dron Alien' };
    return { pos: ufoBoss.position, hit: d => damageUfo(d), name: 'Platillo Jefe' };
  }
  return null;
}
getActiveCombatTarget._u10Moon = true;
// === FIN DE PARTE 4 DE 6 DE JS/MAIN.JS — PEGA LA PARTE 5 JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAIN.JS (EDICIÓN UNIFICADA v8)
// PARTE 5 DE 6: CARRERA POR LA PAZ, IA COOPERATIVA DE LA BANDA, CÁMARA PC (CTRL
//               POINTER LOCK) Y TÁCTIL, CONTROLES, ESQUIVE PERFECTO AMPLIADO,
//               INTERACCIONES COMPLETAS Y MINIMAPA RADAR MULTI-DIMENSIONAL
// =================================================================================================

// Estado local de interacción, emote y joystick virtual (sin redeclarar variables de Parte 1)
const joyZone = document.getElementById('joystick-zone');
const joyKnob = document.getElementById('joystick-knob');
const mCanvas = document.getElementById('minimap-canvas');
const mCtx = mCanvas ? mCanvas.getContext('2d') : null;
let joyVec = { x: 0, y: 0 };
let joyId = null;
let interactCooldown = 0;
let emoteCooldown = 0;
let lastPointerLockHint = 0;

// ==================== 26. CARRERA POR LA PAZ (AJOLOTE ROSA) ====================
function stopPeaceRace(completed = false) {
  state.raceActive = false;
  if (raceRingMesh) raceRingMesh.visible = false;
  const rHud = document.getElementById('race-hud');
  if (rHud) rHud.classList.remove('active', 'is-urgent');

  if (completed) {
    state.raceDone = true;
    const cash = Math.round(350 * (window.U10 && window.U10.talents ? window.U10.talents.getMoneyMultiplier() : 1));
    state.money += cash;
    state.rep += state.charId === 0 ? 48 : 40;
    if (window.U10 && window.U10.stats) window.U10.stats.data.totalMoneyEarned += cash;
    audio.setMode('chill');
    audio.playFanfare();
    gainXP(130);
    notifyRewardBurst(`🏁 ¡CARRERA GANADA! +$${cash}`);
    unlockEgg('peacerace', 'Campeón Carrera por la Paz', `¡Completaste los 10 aros del Ajolote Rosa! +$${cash} y +40 Rep.`);
    saveBridge.markDirty();
    updateHUD();
  } else {
    audio.setMode('chill');
    showToast('⏱️ Se acabó el tiempo de la Carrera por la Paz.', '#ef476f');
  }
}

function startPeaceRace() {
  if (state.inHell) exitHell();
  if (state.inMoon && window.U10 && window.U10.moon) window.U10.moon.exitMoon();
  if (state.inMoleTunnel && window.U10 && window.U10.moleTunnel) window.U10.moleTunnel.exitTunnel();
  if (state.inCar) exitCar();

  state.raceActive = true;
  state.raceTimer = 55.0;
  state.raceIdx = 0;
  if (!raceRingMesh) {
    raceRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.22, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0xff4d8d })
    );
    scene.add(raceRingMesh);
  }
  const [rx, rz] = RACE_COORDS[0];
  raceRingMesh.position.set(rx, 2.2, rz);
  raceRingMesh.visible = true;

  const rHud = document.getElementById('race-hud');
  const rStatus = document.getElementById('race-status');
  const rTimer = document.getElementById('race-timer');
  if (rHud) { rHud.classList.add('active'); rHud.classList.remove('is-urgent'); }
  if (rTimer) rTimer.textContent = '55.0s';
  if (rStatus) rStatus.textContent = 'Aros cruzados: 0 / 10 — ¡Corre y salta por los aros rosas!';
  audio.setMode('boss');
  updateHUD();
  showToast('🏁 ¡Arranca la Carrera por la Paz! Cruza los 10 aros rosas.', '#ff4d8d');
}

// ==================== 27. IA COOPERATIVA DE LA BANDA (F1–F4) ====================
const _bubbleProjVec = new THREE.Vector3();

function projectBubbleForAI(ai, dt) {
  if (!ai.bubbleEl || ai.bubbleTimer <= 0) return;
  ai.bubbleTimer -= dt;
  _bubbleProjVec.set(ai.pos.x, ai.pos.y + 2.6, ai.pos.z).project(camera);
  const onScreen = _bubbleProjVec.z >= -1 && _bubbleProjVec.z <= 1 && Math.abs(_bubbleProjVec.x) <= 1.15 && Math.abs(_bubbleProjVec.y) <= 1.15;
  if (onScreen && ai.bubbleTimer > 0 && !state.photoMode && !(typeof cine !== 'undefined' && cine.active)) {
    ai.bubbleEl.style.display = 'block';
    ai.bubbleEl.style.left = `${(_bubbleProjVec.x * 0.5 + 0.5) * window.innerWidth}px`;
    ai.bubbleEl.style.top = `${(-_bubbleProjVec.y * 0.5 + 0.5) * window.innerHeight}px`;
  } else {
    ai.bubbleEl.style.display = 'none';
  }
}

function pickAllyCombatTarget(defaultTarget) {
  if (lockSys.enabled && lockSys.target && lockSys.target.alive()) {
    // Apoyar el objetivo que el jugador fijó con Tab
    if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active && lockSys.target.id.startsWith('egen_')) {
      const idx = parseInt(lockSys.target.id.split('_')[1], 10);
      const gen = electroGenerators[idx];
      if (gen && gen.alive) return { pos: gen.pos, hit: d => damageElectroGenerator(idx, d), name: 'Generador Tesla' };
    }
    if (state.inMoon && window.U10 && window.U10.moon && lockSys.target.id.startsWith('mcry_')) {
      const idx = parseInt(lockSys.target.id.split('_')[1], 10);
      const cry = window.U10.moon.shieldCrystals[idx];
      if (cry && cry.alive) return { pos: cry.pos, hit: d => window.U10.moon.damageCrystal(idx, d), name: 'Cristal Lunar' };
    }
  }
  return defaultTarget;
}

function updateCooperativeSquadAI(dt, elapsed) {
  const baseTarget = !state.inCar ? getActiveCombatTarget() : null;
  const combatTarget = baseTarget ? pickAllyCombatTarget(baseTarget) : null;
  const specialDim = !!(state.inHell || state.inMoon || state.inMoleTunnel);

  squadAI.forEach((ai, idx) => {
    ai.timer -= dt;
    if (ai.atkCD === undefined) ai.atkCD = 0.8 + idx * 0.3;
    if (ai.healCD === undefined) ai.healCD = 9.0;
    if (ai.atkCD > 0) ai.atkCD -= dt;
    if (ai.healCD > 0) ai.healCD -= dt;

    projectBubbleForAI(ai, dt);

    // Asegurar que la banda nunca se quede atrás en otra dimensión
    if (specialDim && ai.pos.distanceTo(player.pos) > 38) {
      ai.pos.set(player.pos.x + (idx - 1) * 3.0, player.pos.y, player.pos.z + 2.8);
      ai.target.copy(ai.pos);
    }

    if (combatTarget) {
      const distToEnemy = ai.pos.distanceTo(combatTarget.pos);
      if (distToEnemy > 38 && !state.inHell) {
        ai.pos.set(player.pos.x + (idx - 1) * 3.2, player.pos.y, player.pos.z + 3.2);
        sayBubble(ai, '¡Aguanta bro, ya llegamos al tiro!', 3.2);
      }

      const toE = new THREE.Vector3(combatTarget.pos.x - ai.pos.x, 0, combatTarget.pos.z - ai.pos.z);
      const d = toE.length();
      ai.mesh.root.rotation.y = Math.atan2(toE.x, toE.z);

      const idealDist = ai.profile.id === 1 ? 8.8 : (ai.profile.id === 3 ? 2.8 : 3.6);
      if (d > idealDist) {
        const allySpd = ai.profile.id === 3 ? 8.6 : 7.8;
        moveWithSlide(ai.pos, (toE.x / Math.max(0.1, d)) * allySpd * dt, (toE.z / Math.max(0.1, d)) * allySpd * dt, 0.45);
        ai.pos.y = getFloorHeight(ai.pos.x, ai.pos.z, ai.pos.y);
        ai.mesh.walkPhase += dt * 11;
        const sw = Math.sin(ai.mesh.walkPhase) * 0.62;
        ai.mesh.leftLeg.rotation.x = sw;
        ai.mesh.rightLeg.rotation.x = -sw;
      } else {
        ai.mesh.leftLeg.rotation.x *= 0.8;
        ai.mesh.rightLeg.rotation.x *= 0.8;
      }

      if (ai.atkCD <= 0 && d < idealDist + 3.8) {
        ai.atkCD = (ai.profile.id === 1 ? 1.5 : 1.7) + Math.random() * 0.5;
        ai.mesh.rightArm.rotation.x = -2.2;
        const allyDmg = Math.round((ai.profile.id === 3 ? 20 : 16) + state.level * 2.2);

        if (ai.profile.id === 1 || state.inMoon) {
          const orig = ai.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
          const dir = combatTarget.pos.clone().add(new THREE.Vector3(0, 1.4, 0)).sub(orig).normalize();
          const pMesh = acquireProjectileMesh('ally-sphere:06d6a0', () => new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 8, 8),
            new THREE.MeshBasicMaterial({ color: 0x06d6a0 })
          ));
          pMesh.position.copy(orig);
          scene.add(pMesh);
          projectiles.push({ mesh: pMesh, vel: dir.multiplyScalar(32), dmg: allyDmg, explosive: false, life: 1.5 });
        } else {
          combatTarget.hit(allyDmg);
          spawnParticles(combatTarget.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 8, 0x4cc9f0, 4, 3, 0.4, 0.14);
          spawnFloatingNum(ai.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), `⭐ ${ai.name} +${allyDmg}`, '#4cc9f0');
        }

        if (Math.random() < 0.22) {
          const cries = {
            0: ['¡Puro liderazgo del 011!', '¡Esquiva con Shift y yo lo entretengo!'],
            1: ['¡Chupate este lagazo!', '¡Fijado con Tab, va el combo!'],
            2: ['¡Aguas que traigo descuento y madrazos!', '¡Dale con todo carnal!'],
            3: ['¡Abrazo de oso sin radiación! 👀', '¡Nadie toca a la banda!']
          }[ai.profile.id] || ['¡Puro poder del CBTIS 011!'];
          sayBubble(ai, cries[Math.floor(Math.random() * cries.length)], 2.6);
        }
      } else {
        ai.mesh.rightArm.rotation.x *= 0.86;
      }

      if (ai.healCD <= 0 && state.hp < state.maxHp * 0.55 && player.pos.distanceTo(ai.pos) < 20) {
        ai.healCD = ai.profile.id === 0 ? 12.0 : 14.5;
        const healAmt = ai.profile.id === 2 ? 22 : 18;
        state.hp = Math.min(state.maxHp, state.hp + healAmt);
        updateHUD();
        spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 14, 0x06d6a0, 4, 4, 0.6, 0.16);
        sayBubble(ai, `¡Toma esta soda bro, levántate! (+${healAmt} HP)`, 3.0);
      }

      ai.mesh.root.position.copy(ai.pos);
      if (ai.tag) ai.tag.lookAt(camera.position);
      return;
    }

    // Modo exploración tranquila
    if (specialDim) {
      // Formación suelta alrededor del jugador en La Luna / Túnel / Inframundo
      const slotOffsetX = (idx - 1) * 3.4;
      const slotOffsetZ = 3.2;
      ai.target.set(player.pos.x + slotOffsetX, player.pos.y, player.pos.z + slotOffsetZ);
    } else if (ai.profile.id === 1 && !state.alonsoGalantBuff && ai.pos.distanceTo(new THREE.Vector3(6, 0.16, -24)) < 7.0) {
      ai.target.set(-36, 0, -34);
      sayBubble(ai, '¡Ayyy Las Chavas de 4to, fuga al Lab!', 2.5);
    } else if (ai.timer <= 0) {
      if (Math.random() < 0.5) {
        ai.target.set(2 + (Math.random() - 0.5) * 14, 0, 14 + (Math.random() - 0.5) * 14);
        ai.timer = 5 + Math.random() * 4;
        const lines = {
          0: ['¿Ya enfrentaste a Electro Mateo en Talleres?', 'Puro buen rollo en el CBTIS 011.', 'Cuando pelees, ahí le caemos todos.'],
          1: ['No toquen mi PC si se va el Wi-Fi...', 'Derek y yo tenemos la misma escoliosis jaja.', 'Tengo que hablar con Katia y Las Chavas de 4to.'],
          2: ['¿Quién jala al Billar El 011 en Plaza Dila?', 'Ahorra $1,200 para el KAMEJA en la tienda.', 'Se antoja una pizza de Little Caesar\'s.'],
          3: ['¡Qué alivio ya no ser Hulk! 👀', 'Juan Carlos Bodoque anda en el Huerto.', '¡Qué onda compas! *abrazo raro*']
        }[ai.profile.id];
        if (lines) sayBubble(ai, lines[Math.floor(Math.random() * lines.length)], 3.8);
      } else {
        ai.target.set((Math.random() - 0.5) * 56, 0, (Math.random() - 0.5) * 64);
        ai.timer = 4 + Math.random() * 4;
      }
    }

    const dx = ai.target.x - ai.pos.x;
    const dz = ai.target.z - ai.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.9) {
      const spd = specialDim ? 6.4 : (ai.profile.id === 1 && dist > 15 ? 6.2 : 3.4);
      moveWithSlide(ai.pos, (dx / dist) * spd * dt, (dz / dist) * spd * dt, 0.45);
      ai.pos.y = getFloorHeight(ai.pos.x, ai.pos.z, ai.pos.y);
      ai.mesh.root.rotation.y = Math.atan2(dx, dz);
      ai.mesh.walkPhase += dt * (specialDim ? 9 : 7);
      const sw = Math.sin(ai.mesh.walkPhase) * 0.45;
      ai.mesh.leftLeg.rotation.x = sw;
      ai.mesh.rightLeg.rotation.x = -sw;
    } else {
      ai.mesh.leftLeg.rotation.x *= 0.8;
      ai.mesh.rightLeg.rotation.x *= 0.8;
    }
    ai.mesh.root.position.copy(ai.pos);
    if (ai.tag) ai.tag.lookAt(camera.position);
  });
}

// ==================== 28. CÁMARA (CTRL POINTER LOCK, RATÓN, RUEDA Y TÁCTIL) ====================
function getCameraSensMult() {
  const ui = getUI();
  const s = ui && typeof ui.getSettings === 'function' ? ui.getSettings() : null;
  return s && s.camSens ? (s.camSens / 100) : 1.0;
}

function getCameraInvertY() {
  const ui = getUI();
  const s = ui && typeof ui.getSettings === 'function' ? ui.getSettings() : null;
  return (s && s.invertY) ? -1 : 1;
}

function applyCameraDelta(deltaYaw, deltaPitch) {
  if (!state.started || isDialogueOpen || (typeof cine !== 'undefined' && cine.active)) return;
  if (document.body.classList.contains('modal-open')) return;
  camYaw -= deltaYaw;
  camPitch = Math.max(-0.22, Math.min(1.16, camPitch + deltaPitch));
}
window.applyCameraDelta = applyCameraDelta;

if (window.UIController) {
  window.UIController.onPointerLook = (dx, dy) => applyCameraDelta(dx, dy);
}

function resetGameplayCamera() {
  if (typeof player === 'undefined' || !player || !player.pos) return;
  const target = new THREE.Vector3(player.pos.x, player.pos.y + 1.55, player.pos.z);
  const pitch = Math.max(-0.22, Math.min(1.16, camPitch));
  const x = target.x + Math.sin(camYaw) * Math.cos(pitch) * camDist;
  const y = target.y + Math.sin(pitch) * camDist;
  const z = target.z + Math.cos(camYaw) * Math.cos(pitch) * camDist;
  camera.position.set(x, Math.max(player.pos.y + 0.85, y), z);
  camera.rotation.z = 0;
  camera.lookAt(target);
}

function isAnyOverlayOpen() {
  if (pool && pool.open) return true;
  if (typeof phone011 !== 'undefined' && phone011.open) return true;
  if (window.U10 && window.U10.commandCenter && window.U10.commandCenter.open) return true;
  if (window.U10 && window.U10.minigames && window.U10.minigames.serverHack && window.U10.minigames.serverHack.open) return true;
  const modalIds = ['phone-modal', 'shop-modal', 'journal-modal', 'help-modal', 'settings-modal', 'ending-modal', 'pause-modal', 'confirm-modal'];
  return modalIds.some(id => {
    const el = document.getElementById(id);
    return el && el.classList.contains('open');
  });
}

if (canvas) {
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('mousedown', e => {
    if (!state.started || isDialogueOpen || isAnyOverlayOpen()) return;
    if (e.button === 0) {
      atkBuffer = 0.14;
      fireWeapon();
    } else if (e.button === 2) {
      dragCam = true;
      lMX = e.clientX;
      lMY = e.clientY;
    }
  });
}

window.addEventListener('mousemove', e => {
  if (!dragCam || document.pointerLockElement === canvas) return;
  const sens = getCameraSensMult();
  const invY = getCameraInvertY();
  applyCameraDelta((e.clientX - lMX) * 0.006 * sens, (e.clientY - lMY) * 0.005 * sens * invY);
  lMX = e.clientX;
  lMY = e.clientY;
});
window.addEventListener('mouseup', () => { dragCam = false; });

window.addEventListener('wheel', e => {
  if (!state.started || isAnyOverlayOpen() || isDialogueOpen) return;
  if (e.shiftKey) {
    camDist = Math.max(3.6, Math.min(17.5, camDist + e.deltaY * 0.006));
  } else if (!state.inCar) {
    const next = (state.curWeapon + (e.deltaY > 0 ? 1 : 4)) % 5;
    if (state.weapons[next]) equipWeapon(next);
  }
}, { passive: true });

// Soporte de rotación de cámara en #mobile-cam-zone y canvas derecho
function bindTouchCameraElement(el) {
  if (!el) return;
  el.addEventListener('touchstart', e => {
    for (const t of e.changedTouches) {
      const allowZone = el.id === 'mobile-cam-zone' || t.clientX > window.innerWidth * 0.35;
      if (allowZone && camTouchId === null) {
        camTouchId = t.identifier;
        lMX = t.clientX;
        lMY = t.clientY;
      }
    }
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (t.identifier === camTouchId) {
        const sens = getCameraSensMult();
        const invY = getCameraInvertY();
        applyCameraDelta((t.clientX - lMX) * 0.0075 * sens, (t.clientY - lMY) * 0.006 * sens * invY);
        lMX = t.clientX;
        lMY = t.clientY;
      }
    }
  }, { passive: true });
  const endTouch = e => {
    for (const t of e.changedTouches) {
      if (t.identifier === camTouchId) camTouchId = null;
    }
  };
  el.addEventListener('touchend', endTouch, { passive: true });
  el.addEventListener('touchcancel', endTouch, { passive: true });
}
bindTouchCameraElement(canvas);
bindTouchCameraElement(document.getElementById('mobile-cam-zone'));

// ==================== 29. TECLADO UNIFICADO Y JOYSTICK TÁCTIL ====================
window.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (!state.started) return;

  // Escape respeta el orden lógico: confirm -> pool/hack/hub -> modales -> diálogo -> pointer lock -> pausa
  if (e.code === 'Escape') {
    const ui = getUI();
    if (document.pointerLockElement === canvas) {
      try { document.exitPointerLock(); } catch (err) {}
      return;
    }
    if (window.U10 && window.U10.minigames && window.U10.minigames.serverHack && window.U10.minigames.serverHack.open) {
      window.U10.minigames.serverHack.close();
      e.stopImmediatePropagation();
      return;
    }
    if (window.U10 && window.U10.commandCenter && window.U10.commandCenter.open) {
      window.U10.commandCenter.close();
      e.stopImmediatePropagation();
      return;
    }
    if (pool && pool.open) {
      pool.open = false;
      if (pool.modal) pool.modal.classList.remove('open');
      e.stopImmediatePropagation();
      return;
    }
    const conf = document.getElementById('confirm-modal');
    if (conf && conf.classList.contains('open')) return;

    const modalIds = ['phone-modal', 'shop-modal', 'journal-modal', 'help-modal', 'settings-modal', 'ending-modal', 'pause-modal'];
    const openId = modalIds.find(id => {
      const el = document.getElementById(id);
      return el && el.classList.contains('open');
    });
    if (openId) {
      if (ui && typeof ui.closeModal === 'function') ui.closeModal(openId);
      else document.getElementById(openId).classList.remove('open');
      e.stopImmediatePropagation();
      return;
    }
    if (isDialogueOpen) {
      closeDialogue();
      e.stopImmediatePropagation();
      return;
    }
    if (ui && typeof ui.openModal === 'function') ui.openModal('pause-modal');
    e.stopImmediatePropagation();
    return;
  }

  // No bloquear Ctrl para que index.html v8 gestione Pointer Lock
  if (e.code === 'ControlLeft' || e.code === 'ControlRight') {
    if (Date.now() - lastPointerLockHint > 6000) {
      lastPointerLockHint = Date.now();
    }
    return;
  }

  if (pool && pool.open) return;

  if (isDialogueOpen) {
    if (e.code === 'Digit1') selectChoice(0, currentSpeakerName, currentSpeakerRole, currentSpeakerProfile);
    if (e.code === 'Digit2') selectChoice(1, currentSpeakerName, currentSpeakerRole, currentSpeakerProfile);
    if (e.code === 'Digit3') selectChoice(2, currentSpeakerName, currentSpeakerRole, currentSpeakerProfile);
    if (e.code === 'Digit4') selectChoice(3, currentSpeakerName, currentSpeakerRole, currentSpeakerProfile);
    if (e.code === 'KeyE' || e.code === 'Space') {
      if (e.code === 'Space') e.preventDefault();
      if (typeof isTypingDialogue !== 'undefined' && isTypingDialogue) finishTypingDialogue();
      else closeDialogue();
    }
    return;
  }

  if (e.code === 'KeyL' && !(typeof cine !== 'undefined' && cine.active) && typeof phone011 !== 'undefined') {
    phone011.toggle();
    e.stopImmediatePropagation();
    return;
  }
  if (typeof phone011 !== 'undefined' && phone011.open) return;

  if (e.code === 'F9') {
    e.preventDefault();
    if (window.U10 && window.U10.commandCenter) window.U10.commandCenter.toggle();
    return;
  }

  if (e.code === 'Tab') {
    e.preventDefault();
    lockSys.toggle();
    return;
  }

  if (e.code === 'Space') {
    e.preventDefault();
    if (cine.active) endCinematic();
    else if (!state.inCar) { jumpBuffer = 0.14; triggerJump(); }
    return;
  }

  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
    if (!state.inCar && !e.repeat) { dashBuffer = 0.12; triggerDash(); }
    return;
  }

  if (e.code === 'KeyF') { atkBuffer = 0.12; fireWeapon(); return; }
  if (e.code === 'KeyQ') {
    if (state.inCar) {
      if (window.U10 && window.U10.carCombat && typeof window.U10.carCombat.triggerCarEMP === 'function') {
        window.U10.carCombat.triggerCarEMP();
      }
    } else {
      resolveQTE(true);
    }
    return;
  }
  if (e.code === 'KeyX') fireSuperLaser();
  if (e.code === 'KeyV') fireInfernalNova();
  if (e.code === 'KeyZ') triggerChronoFreeze();
  if (e.code === 'KeyY') fireGammaSmash();
  if (e.code === 'KeyN') activateElectroShield();
  if (e.code === 'KeyM') fireChainLightning();
  if (e.code === 'KeyU') fireBoneBlasterPower();
  if (e.code === 'KeyO' && typeof triggerKamejaPower === 'function') triggerKamejaPower();
  if (e.code === 'KeyI' && typeof triggerGenkidamaPower === 'function') triggerGenkidamaPower();
  if (e.code === 'KeyK') toggleSkateboard();
  if (e.code === 'KeyE' && !e.repeat) triggerInteract();
  if (e.code === 'KeyG' && !e.repeat) triggerEmote();
  if (e.code === 'KeyR' && !e.repeat) unstuckPlayer();
  if (e.code === 'KeyB') {
    const sm = document.getElementById('shop-modal');
    if (sm && sm.classList.contains('open')) {
      if (getUI()) getUI().closeModal('shop-modal'); else sm.classList.remove('open');
    } else openShop();
  }
  if (e.code === 'KeyJ') {
    const jm = document.getElementById('journal-modal');
    if (jm && jm.classList.contains('open')) {
      if (getUI()) getUI().closeModal('journal-modal'); else jm.classList.remove('open');
    } else openJournal();
  }
  if (e.code === 'KeyT') setWeather(weatherMode + 1);
  if (e.code === 'KeyC') toggleCamMode();
  if (e.code === 'KeyP') togglePhotoMode();
  if (e.code === 'KeyH') {
    const hm = document.getElementById('help-modal');
    if (hm && hm.classList.contains('open')) {
      if (getUI()) getUI().closeModal('help-modal'); else hm.classList.remove('open');
    } else if (getUI()) {
      getUI().openModal('help-modal');
    } else if (hm) {
      hm.classList.add('open');
    }
  }
  if (e.code === 'Digit1') equipWeapon(0);
  if (e.code === 'Digit2') equipWeapon(1);
  if (e.code === 'Digit3') equipWeapon(2);
  if (e.code === 'Digit4') equipWeapon(3);
  if (e.code === 'Digit5') equipWeapon(4);
  if (e.code === 'F1') { e.preventDefault(); spawnSquad(0); }
  if (e.code === 'F2') { e.preventDefault(); spawnSquad(1); }
  if (e.code === 'F3') { e.preventDefault(); spawnSquad(2); }
  if (e.code === 'F4') { e.preventDefault(); spawnSquad(3); }
});

window.addEventListener('keyup', e => {
  keys[e.code] = false;
});

window.addEventListener('blur', () => {
  Object.keys(keys).forEach(k => { keys[k] = false; });
  dragCam = false;
  camTouchId = null;
  joyId = null;
  joyVec.x = 0;
  joyVec.y = 0;
  if (joyKnob) joyKnob.style.transform = 'translate(0,0)';
  if (joyZone) joyZone.classList.remove('dragging');
});

// Joystick táctil virtual (#joystick-zone)
function moveJoy(cx, cy) {
  if (!joyZone || !joyKnob) return;
  const r = joyZone.getBoundingClientRect();
  const maxR = r.width * 0.38;
  let dx = cx - (r.left + r.width / 2);
  let dy = cy - (r.top + r.height / 2);
  const d = Math.hypot(dx, dy);
  if (d > maxR) {
    dx = (dx / d) * maxR;
    dy = (dy / d) * maxR;
  }
  joyKnob.style.transform = `translate(${dx}px,${dy}px)`;
  joyVec.x = dx / maxR;
  joyVec.y = dy / maxR;
}

if (joyZone) {
  joyZone.addEventListener('touchstart', e => {
    e.stopPropagation();
    audio.init();
    joyId = e.changedTouches[0].identifier;
    joyZone.classList.add('dragging');
    moveJoy(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
  }, { passive: true });
  joyZone.addEventListener('touchmove', e => {
    e.stopPropagation();
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) moveJoy(t.clientX, t.clientY);
    }
  }, { passive: true });
  const endJoy = e => {
    e.stopPropagation();
    for (const t of e.changedTouches) {
      if (t.identifier === joyId) {
        joyId = null;
        joyVec = { x: 0, y: 0 };
        joyZone.classList.remove('dragging');
        if (joyKnob) joyKnob.style.transform = 'translate(0,0)';
      }
    }
  };
  joyZone.addEventListener('touchend', endJoy, { passive: true });
  joyZone.addEventListener('touchcancel', endJoy, { passive: true });
}

// ==================== 30. MOVIMIENTO, ESQUIVE PERFECTO, EMOTE, TOAST Y CÁMARA ====================
function triggerJump() {
  if (state.inCar || (typeof cine !== 'undefined' && cine.active) || isDialogueOpen) return;
  const maxJ = state.superPower ? 3 : 2;
  const moonBoost = state.inMoon ? 1.24 : 1.0;
  const jumpForce = (state.skateboardOn ? 10.8 : 9.1) * moonBoost;

  if (player.onGround || player.coyote > 0) {
    player.velY = jumpForce;
    player.onGround = false;
    player.coyote = 0;
    player.jumpsUsed = 1;
    player.squashY = 1.24;
    jumpBuffer = 0;
    if (window.U10 && window.U10.stats) window.U10.stats.data.jumpsPerformed++;
    if (state.skateboardOn) {
      if (audio.playSkateOllie) audio.playSkateOllie();
      skateSys.doTrick('ollie');
    } else audio.playJump(false);
  } else if (player.jumpsUsed < maxJ) {
    player.velY = 8.9 * moonBoost;
    player.jumpsUsed++;
    player.squashY = 1.2;
    jumpBuffer = 0;
    if (window.U10 && window.U10.stats) window.U10.stats.data.jumpsPerformed++;
    if (state.skateboardOn) skateSys.doTrick();
    else {
      player.flipAngle = Math.PI * 2;
      audio.playJump(true);
      spawnParticles(player.pos, 8, state.superPower ? 0xffd166 : 0x4cc9f0, 4, 2.5, 0.4, 0.16);
    }
  }
}
triggerJump._u10Wrapped = true;

function triggerDash() {
  if ((typeof cine !== 'undefined' && cine.active) || isDialogueOpen || player.dashEnergy < 24 || player.dashTimer > 0) return;
  dashBuffer = 0;
  const dodgeTalent = (window.U10 && window.U10.talents) ? window.U10.talents.getRank('agility') : 0;
  const cost = Math.max(18, 28 - dodgeTalent * 1.5);
  player.dashEnergy = Math.max(0, player.dashEnergy - cost);
  player.dashTimer = 0.24;
  player.invuln = 0.36 + dodgeTalent * 0.03;
  audio.playDash();
  if (window.U10 && window.U10.stats) window.U10.stats.data.dashesPerformed++;
  spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 10, 0x4cc9f0, 4, 2, 0.4, 0.16);

  // Detección integral de Esquive Perfecto contra todos los ataques del juego
  const windowPad = dodgeTalent * 0.25;
  let perfect = enemyProjectiles.some(ep => ep.mesh.position.distanceTo(player.pos) < 4.6 + windowPad);
  if (!perfect) perfect = hulkBoulders.some(b => b.mesh.position.distanceTo(player.pos) < 5.6 + windowPad);
  if (!perfect) perfect = sansBones.some(b => !b.isBlue && b.mesh.position.distanceTo(player.pos) < 4.3 + windowPad);
  if (!perfect && typeof electroOrbs !== 'undefined') perfect = electroOrbs.some(o => o.pos.distanceTo(player.pos) < 4.4 + windowPad);
  if (!perfect && typeof electroStrikes !== 'undefined') perfect = electroStrikes.some(s => !s.struck && s.timer < 0.38 && s.pos.distanceTo(player.pos) < s.radius + 1.2);
  if (!perfect && psychoLagRings.length) perfect = psychoLagRings.some(r => Math.abs(Math.hypot(player.pos.x - r.mesh.position.x, player.pos.z - r.mesh.position.z) - r.radius) < 2.8);
  if (!perfect && state.inMoon && window.U10 && window.U10.moon) {
    const mSys = window.U10.moon;
    perfect = mSys.orbitalBeams.some(ob => !ob.fired && ob.timer < 0.42 && Math.hypot(player.pos.x - ob.pos.x, player.pos.z - ob.pos.z) < ob.radius + 1.2)
      || mSys.lunarWaves.some(w => Math.abs(Math.hypot(player.pos.x - w.mesh.position.x, player.pos.z - w.mesh.position.z) - w.radius) < 2.8);
  }
  if (!perfect && state.inMoleTunnel && window.U10 && window.U10.moleTunnel) {
    perfect = window.U10.moleTunnel.rockPillars.some(rp => !rp.erupted && rp.timer < 0.4 && player.pos.distanceTo(rp.pos) < 3.4);
  }

  if (perfect && state.perfectDodgeTimer <= 0) {
    state.perfectDodgeTimer = 3.6;
    slowMo = 0.48;
    player.dashEnergy = Math.min(100, player.dashEnergy + 24);
    if (window.U10 && window.U10.stats) window.U10.stats.data.perfectDodges++;
    if (audio.playParry) audio.playParry();
    const ui = getUI();
    if (ui && typeof ui.triggerPerfectDodge === 'function') ui.triggerPerfectDodge();
    const bossKey = getActiveBossPostureKey();
    if (bossKey) postureSys.add(18, bossKey);
    styleSys.add(130, '⚡ ESQUIVE PERFECTO!');
    spawnShockwave3D(player.pos, 0x00f5ff, 5.5, 0.35);
    spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 22, 0x00f5ff, 7, 5, 0.55, 0.18);
    spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.5, 0)), '⚡ ¡ESQUIVE PERFECTO! (+65% DAÑO)', '#00f5ff');
  }
}
triggerDash._u10Wrapped = true;

function triggerEmote() {
  if ((typeof cine !== 'undefined' && cine.active) || isDialogueOpen || state.inCar || emoteCooldown > 0) return;
  emoteCooldown = 1.2;
  player.emoteTimer = 1.5;
  player.celebrateTimer = 0.85;
  audio.playMoney();
  const rud = squadAI.find(a => a.profile.id === 3);
  if (rud && player.pos.distanceTo(rud.pos) < 4.5) {
    sayBubble(rud, '¡Ufff bro qué abrazo tan pegado! 👀', 3.5);
    openDialogue(
      'Rudolf', 'Momento Raro', rud.profile,
      '¡Ufff compa qué pasotes prohibidos! *te abraza súper pegado* jaja no homo ¿o sí? 👀',
      [{ label: 'Ya párale Rudolf jajaja', close: true }]
    );
  } else {
    showToast(`👋 ${SQUAD[state.charId].name}: "¡Puro CBTIS 011!"`, '#7b1e32');
  }
}

function unstuckPlayer() {
  if (state.inCar && playerCar) {
    playerCar.pos.set(0, 0, 111);
    playerCar.rotY = Math.PI / 2;
    playerCar.speed = 0;
    showToast('🧭 Auto re-centrado en Calle Alfredo Eguiarte.', '#00f5ff');
    return;
  }
  if (state.inMoon && window.U10 && window.U10.CONFIG) {
    const mc = window.U10.CONFIG.MOON_CENTER;
    player.pos.set(mc.x, mc.y + 0.5, mc.z + 20);
  } else if (state.inMoleTunnel && window.U10 && window.U10.CONFIG) {
    const tc = window.U10.CONFIG.MOLE_TUNNEL_CENTER;
    player.pos.set(tc.x, 0, tc.z + 22);
  } else if (state.inHell) {
    player.pos.set(240, 0.5, 22);
  } else if (player.pos.z > 170) {
    player.pos.set(0, 0.25, 204);
  } else {
    player.pos.set(2, 0, 14);
  }
  player.velX = 0;
  player.velZ = 0;
  player.velY = 0;
  showToast('🧭 Posición restablecida en zona segura.', '#4cc9f0');
}

function showToast(msg, bg = '#2b9348') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.style.background = bg;
  el.classList.remove('toast-danger', 'toast-gold', 'toast-info', 'toast-kameja', 'toast-hell', 'toast-success');
  const bLow = String(bg || '').toLowerCase();
  if (bLow.includes('ef476f') || bLow.includes('e63946') || bLow.includes('d62828')) el.classList.add('toast-danger');
  else if (bLow.includes('ffd166') || bLow.includes('fca311') || bLow.includes('f77f00')) el.classList.add('toast-gold');
  else if (bLow.includes('ff5400')) el.classList.add('toast-hell');
  else if (bLow.includes('38bdf8') || bLow.includes('00f5ff')) el.classList.add('toast-kameja');
  else if (bLow.includes('4cc9f0') || bLow.includes('00b4d8') || bLow.includes('3a86ff')) el.classList.add('toast-info');
  else if (bLow.includes('06d6a0') || bLow.includes('2b9348')) el.classList.add('toast-success');

  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), 3600);
}

function toggleCamMode() {
  state.firstPerson = !state.firstPerson;
  const btn = document.getElementById('btn-cam');
  if (btn) btn.textContent = state.firstPerson ? '🎥 1ra' : '🎥 3ra';
  if (player.mesh && !state.inCar) player.mesh.root.visible = !state.firstPerson;
  showToast(state.firstPerson ? '🎥 Cámara en 1ra Persona' : '🎥 Cámara en 3ra Persona', '#3a86ff');
}

function togglePhotoMode() {
  state.photoMode = !state.photoMode;
  document.body.classList.toggle('photo-mode', state.photoMode);
  if (state.photoMode && document.pointerLockElement === canvas) {
    try { document.exitPointerLock(); } catch (e) {}
  }
}

function launchBasketball(hoopBase) {
  if (activeBall) { scene.remove(activeBall.mesh); activeBall = null; }
  const start = player.pos.clone().add(new THREE.Vector3(0, 1.8, 0));
  const targetZ = player.pos.z < hoopBase.z ? hoopBase.z - 11.46 : hoopBase.z + 11.46;
  const target = new THREE.Vector3(hoopBase.x, 3.15, targetZ);
  const scored = Math.random() < 0.62;
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 12, 10),
    new THREE.MeshLambertMaterial({ color: 0xff6b2b })
  );
  mesh.position.copy(start);
  mesh.castShadow = true;
  scene.add(mesh);
  activeBall = { mesh, start, target, t: 0, dur: 0.78, scored, resolved: false };
}

function pProfObj() {
  return { name: 'Prefecto Moto Moto', poloColor: '#1d3557', shirtText: 'MOTO MOTO' };
}

// ==================== 31. INTERACCIONES DEL MUNDO (TECLA E) ====================
function triggerInteract() {
  if ((typeof cine !== 'undefined' && cine.active) || isDialogueOpen || isAnyOverlayOpen() || interactCooldown > 0) return;
  interactCooldown = 0.22;
  audio.init();
  if (state.inCar) { exitCar(); return; }
  if (!nearest) return;

  if (nearest.type === 'npc') {
    const n = nearest.ref;
    const d = n.getDialogue();
    openDialogue(n.name, n.role, n.profile, d.text, d.choices);
  } else if (nearest.type === 'sans_altar') {
    openDialogue(
      'Altar del Juicio', 'Ruta Secreta • Patio Norte', CINE_PROFILES.calaca,
      state.sansDefeated
        ? 'El aire vuelve a enfriarse... El Calaca está comiendo tacos cerca, pero puede volver a darte un MAL RATO si quieres revancha.'
        : 'Un cráneo con flama azul brilla sobre el pedestal. Escuchas una melodía extraña en tu cabeza... ¿Invocas al Jefe Escondido (5 Etapas)?',
      [
        { label: '💀 ¡INVOCAR A EL CALACA! (Ruta Secreta • 5 Etapas)', action: () => startSansFight() },
        { label: 'Mejor me preparo más', close: true }
      ]
    );
  } else if (nearest.type === 'cursed_pc') {
    openDialogue(
      'PC Gamer Maldita', 'Acto V • 72 Horas en Ranked • 999ms', CINE_PROFILES.psycho,
      state.psychoAlonsoDefeated
        ? "El monitor ya muestra el escritorio normal... aunque el botón de 'Jugar Otra Ranked' sigue parpadeando peligrosamente."
        : "La pantalla parpadea en rojo y azul: 'DERROTA EN PROMO #47 — WI-FI DESCONECTADO'. Si tocas el teclado, despertarás a ALONSO PSICÓPATA (Acto V • 5 Etapas).",
      [
        { label: '🧠💥 ¡ENFRENTAR A ALONSO PSICÓPATA! (Acto V • 5 Etapas)', action: () => startPsychoAlonsoFight() },
        { label: 'Alejarse lentamente del router', close: true }
      ]
    );
  } else if (nearest.type === 'cafe_chaos') {
    openDialogue(
      'Cafetería del CBTIS 011', 'Alerta de Café Caducado', { bgTop: '#7f4f24', bgBot: '#16131f', poloColor: '#f77f00' },
      '¡Oye compa! Alguien mezcló 10 sobres de café con bebida energética en la cafetera y los alumnos se volvieron locos. ¡Tu banda y tú tienen que calmar 3 oleadas!',
      [
        { label: '☕ ¡Defender la Cafetería en Equipo! (+$320 y +35 Rep)', action: () => startCafeDefenseMission() },
        { label: 'Ahorita vuelvo', close: true }
      ]
    );
  } else if (nearest.type === 'car') {
    openDialogue(
      'Auto Deportivo V8 del 011', 'Calle Alfredo Eguiarte • Torretas + EMP', { bgTop: '#450b18', bgBot: '#13111c', skinColor: '#ffd166' },
      'Motor V8 con torretas de plasma y pulso EMP. WASD conducir • Shift Nitro • Espacio derrapar • Click/F torretas • Q EMP • R re-centrar.',
      [
        { label: '🚨 ¡Iniciar Persecución Policial! (Acto IV)', action: () => startCarChaseMission() },
        { label: '🏁 Contrarreloj Circuito Perimetral (12 Aros • +$480)', action: () => { if (window.U10 && window.U10.carCombat) window.U10.carCombat.startPerimeterTimeTrial(); else enterCar(); } },
        { label: '🏎️ Subirme a conducir libremente', action: () => enterCar() },
        { label: 'Ahora no', close: true }
      ]
    );
  } else if (nearest.type === 'lala_ring') {
    state.alonsoRingFound = true;
    state.alonsoStage = 2;
    if (lalaRingItem) lalaRingItem.mesh.visible = false;
    audio.playFanfare();
    gainXP(50);
    updateHUD();
    showToast('💡 ¡Encontraste el Aro de Luz! Regrésaselo a Las Chavas de 4to en el Jardín Central (6, -24).', '#ffd166');
  } else if (nearest.type === 'antenna') {
    if (!state.antennaDecoded) {
      state.antennaDecoded = true;
      state.money += 220;
      state.rep += 30;
      gainXP(120);
      skyUniforms.aurora.value = 0.85;
      audio.playFanfare();
      updateHUD();
      unlockEgg('antenna', 'Señal Parabólica Decodificada', '¡Hackeaste la frecuencia espacial sobre Dirección! +$220 y +30 Rep.');
    } else showToast('📡 La Antena Parabólica ya está transmitiendo hacia el Gran Domo.', '#4cc9f0');
  } else if (nearest.type === 'buyer') {
    if (state.cargo > 0) {
      state.cargo--;
      state.cargoSoldTotal++;
      const alonsoMult = state.charId === 1 ? (state.alonsoGalantBuff ? 1.45 : 1.3) : 1.0;
      const greedMult = (window.U10 && window.U10.talents) ? window.U10.talents.getMoneyMultiplier() : 1.0;
      const gain = Math.round(145 * alonsoMult * greedMult);
      state.money += gain;
      state.rep += 8;
      if (window.U10 && window.U10.stats) window.U10.stats.data.totalMoneyEarned += gain;
      audio.playMoney();
      gainXP(35);
      spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 12, 0xffd166, 4, 4, 0.6, 0.16);
      notifyRewardBurst(`💵 Venta +$${gain}`);
      showToast(`💵 ¡Mercancía vendida! +$${gain} (Total vendidas: ${state.cargoSoldTotal})`, '#2b9348');
      saveBridge.markDirty();
      updateHUD();
      checkCapoEnding();
    } else showToast('📦 No traes mercancía. Ve con El Contacto al Norte.', '#ef476f');
  } else if (nearest.type === 'hell_enter') {
    enterHell();
  } else if (nearest.type === 'hell_exit') {
    exitHell();
  } else if (nearest.type === 'hell_soul') {
    const s = nearest.ref;
    s.collected = true;
    s.mesh.visible = false;
    state.hellSoulsFound++;
    gainXP(45);
    audio.playFanfare();
    spawnParticles(s.pos.clone().add(new THREE.Vector3(0, 1, 0)), 18, 0x06d6a0, 5, 4, 0.6, 0.2);
    showToast(`📜 ¡Boleta Perdida recuperada (${state.hellSoulsFound}/3)!`, '#06d6a0');
    updateHUD();
    checkHellCompletion();
  } else if (nearest.type === 'volley') {
    spikeVolleyball();
  } else if (nearest.type === 'plaza_pizza') {
    if (state.pizzaBoxCarried) showToast('🍕 Ya llevas una caja Hot-N-Ready. ¡Entrégala bajo el Gran Domo!', '#ffd166');
    else if (state.money >= 70) {
      state.money -= 70;
      state.hp = state.maxHp;
      state.pizzaBoxCarried = true;
      audio.playMoney();
      updateHUD();
      showToast('🍕 ¡Compraste Hot-N-Ready en Plaza Dila! Vida 100% — Llévala al Gran Domo.', '#ff6b2b');
    } else showToast('❌ Te faltan $70 para la Pizza Hot-N-Ready.', '#ef476f');
  } else if (nearest.type === 'plaza_mandadito') {
    if (state.money >= 65) {
      state.money -= 65;
      player.energyDrinkTimer = 35;
      state.shield = Math.min(100, state.shield + 50);
      audio.playMoney();
      updateHUD();
      showToast('⚡ ¡Combo El Mandadito! +50 Escudo y Turbo 35s.', '#4cc9f0');
    } else showToast('❌ Te faltan $65 para el combo de El Mandadito.', '#ef476f');
  } else if (nearest.type === 'deliver_pizza') {
    state.pizzaBoxCarried = false;
    state.frankQuestDone = true;
    state.money += 250;
    state.rep += 35;
    gainXP(100);
    audio.playFanfare();
    updateHUD();
    spawnParticles(new THREE.Vector3(2, 2.2, 14), 24, 0xffd166, 6, 5, 0.75, 0.22);
    showToast('🎉 ¡Convivio de Pizza y PS5 bajo el Domo! +$250 y +35 Reputación', '#06d6a0');
  } else if (nearest.type === 'backpack_arch') {
    openDialogue(
      'Operación Mochila', 'Filtro Preventivo del CBTIS 011', pProfObj(),
      'El Prefecto Moto Moto ha instalado el arco detector en el pasillo guinda. ¿Cómo quieres participar?',
      [
        { label: '🎒 Ayudar a revisar mochilas en fila (+$160)', action: () => startBackpackOp('inspect') },
        { label: '🕶️ Cruzar en sigilo con mercancía (+$200)', action: () => startBackpackOp('sneak') },
        { label: 'Ahora no', close: true }
      ]
    );
  } else if (nearest.type === 'suspect_bag') {
    const sb = nearest.ref;
    sb.checked = true;
    sb.mesh.root.visible = false;
    state.backpackInspected++;
    audio.playClick();
    showToast(sb.hasContraband ? `🚨 ¡Contrabando detectado! (${state.backpackInspected}/4)` : `✅ Mochila limpia (${state.backpackInspected}/4)`, sb.hasContraband ? '#ffd166' : '#06d6a0');
    const bd = document.getElementById('bp-op-desc');
    if (bd) bd.textContent = `Acércate a las 4 mochilas en fila y presiona E para revisarlas (${state.backpackInspected}/4).`;
    if (state.backpackInspected >= 4) {
      state.backpackOpActive = false;
      const bHud = document.getElementById('backpack-op-hud');
      if (bHud) bHud.classList.remove('active', 'is-urgent');
      state.money += 160;
      state.rep += 20;
      gainXP(75);
      updateHUD();
      audio.playFanfare();
      showToast('🏆 ¡Operación Mochila completada! +$160 y +20 Reputación', '#06d6a0');
    }
  } else if (nearest.type === 'core') {
    state.superPower = true;
    unlockEgg('core', 'Núcleo Cósmico del Papi God', '¡Vuelo (mantén Espacio) y Rayo Volumétrico (tecla X) desbloqueados!');
    notifyRewardBurst('⚡ ¡RAYO CÓSMICO [X] + VUELO!');
    updateHUD();
  } else if (nearest.type === 'throne') {
    unlockEgg('throne', 'Sillón Reclinable Místico', '¡Descanso legendario! +$200 y Vida al 100%.');
    state.money += 200;
    state.hp = state.maxHp;
    updateHUD();
  } else if (nearest.type === 'rooster') {
    state.roosterClicks++;
    audio.playRooster();
    if (state.roosterClicks >= 3) {
      unlockEgg('rooster', 'El Gallito Supremo', '¡KIKIRIKÍ! Lluvia de pizzas desde el cielo (+100 HP y +$250).');
      state.hp = state.maxHp;
      state.money += 250;
      updateHUD();
      for (let i = 0; i < 8; i++) {
        spawnParticles(new THREE.Vector3(6 + (Math.random() - 0.5) * 10, 12, -24 + (Math.random() - 0.5) * 10), 6, 0xff6b2b, 3, -5, 1.2, 0.35);
      }
    } else showToast(`🐓 Gallito Supremo (${state.roosterClicks}/3): ¡Kikirikí!`, '#f77f00');
  } else if (nearest.type === 'portal') {
    player.pos.set(2, 0, 14);
    audio.playBlaster();
    if (unlockEgg('portal', 'Portal Dimensional del Mural', '¡Teletransporte al Gran Domo + $200!')) {
      state.money += 200;
      updateHUD();
    }
  } else if (nearest.type === 'kaiju') {
    kaijuAxolotl.visible = true;
    audio.playFanfare();
    unlockEgg('kaiju', 'Ajolote Kaiju Gigante', '¡Una botarga colosal apareció bailando en las canchas!');
  } else if (nearest.type === 'victim') {
    nearest.ref.following = true;
    showToast('🆘 ¡Atrapado rescatado! Llévalo rápido bajo el Gran Domo.', '#06d6a0');
  } else if (nearest.type === 'prank') {
    const pr = nearest.ref;
    const info = PRANK_REWARDS[pr.id] || { money: 40, rep: 6, msg: '🎭 ¡Travesura completada!' };
    pr.done = true;
    pr.mesh.visible = false;
    state.money += info.money;
    state.rep += info.rep;
    state.pranksDone++;
    audio.playPrank();
    gainXP(40);
    spawnParticles(pr.pos.clone().add(new THREE.Vector3(0, 1, 0)), 16, 0xff4d8d, 4, 4, 0.6, 0.2);
    showToast(info.msg, '#2b9348');
    saveBridge.markDirty();
    updateHUD();
    if (info.risky && prefecto) prefecto.susp = Math.min(100, prefecto.susp + 38);
    if (state.pranksDone >= state.pranksTotal) {
      startCinematic('travesura_master', 5.5, '🎭 LOS TRAVIESOS LEGENDARIOS', () => {
        unlockEgg('prankmaster', 'Maestro de Travesuras', '¡Completaste las 5 travesuras! +$300 y +35 Reputación.');
        state.money += 300;
        state.rep += 35;
        updateHUD();
      }, 'CLUB LOS TRAVIESOS');
    }
  } else if (nearest.type === 'hoop') {
    if (hoopCooldown > 0) { showToast('🏀 Espera un segundo antes del siguiente tiro.', '#f77f00'); return; }
    hoopCooldown = 1.6;
    audio.playJump(false);
    launchBasketball(nearest.ref);
  } else if (nearest.type === 'firulais') {
    if (firulais.petCooldown <= 0) {
      firulais.petCooldown = 5.0;
      firulais.following = true;
      state.rep += 5;
      gainXP(20);
      audio.playBark();
      spawnParticles(firulais.pos.clone().add(new THREE.Vector3(0, 1, 0)), 10, 0xff4d8d, 3, 3, 0.6, 0.14);
      showToast("🐶 Firulais: '¡Guau guau!' (+5 Reputación y ahora te sigue)", '#f4a261');
      updateHUD();
    } else {
      audio.playBark();
      showToast('🐶 Firulais mueve la colita feliz.', '#f4a261');
    }
  }
}

// ==================== 32. MINIMAPA RADAR MULTI-DIMENSIONAL ====================
function drawPlayerArrowOnMap(x, y, yaw) {
  if (!mCtx) return;
  mCtx.save();
  mCtx.translate(x, y);
  mCtx.rotate(-yaw + Math.PI);
  mCtx.fillStyle = '#ffd166';
  mCtx.beginPath();
  mCtx.moveTo(0, -7);
  mCtx.lineTo(5, 5);
  mCtx.lineTo(0, 2.5);
  mCtx.lineTo(-5, 5);
  mCtx.closePath();
  mCtx.fill();
  mCtx.restore();
}

function drawMinimap() {
  if (!mCanvas || !mCtx) return;
  const w = mCanvas.width;
  const h = mCanvas.height;

  // 1) LA LUNA
  if (state.inMoon && window.U10 && window.U10.CONFIG) {
    const mc = window.U10.CONFIG.MOON_CENTER;
    const rad = 72;
    const tx = wx => ((wx - (mc.x - rad)) / (rad * 2)) * w;
    const tz = wz => ((wz - (mc.z - rad)) / (rad * 2)) * h;
    mCtx.fillStyle = '#070917';
    mCtx.fillRect(0, 0, w, h);
    mCtx.fillStyle = '#26293a';
    mCtx.beginPath(); mCtx.arc(w / 2, h / 2, Math.min(w, h) * 0.46, 0, Math.PI * 2); mCtx.fill();

    if (window.U10.moon) {
      mCtx.strokeStyle = 'rgba(155,93,229,0.38)';
      mCtx.lineWidth = 1.2;
      window.U10.moon.lunarCratersMeta.forEach(c => {
        mCtx.beginPath(); mCtx.arc(tx(c.x), tz(c.z), (c.r / (rad * 2)) * w, 0, Math.PI * 2); mCtx.stroke();
      });
      mCtx.fillStyle = '#06d6a0';
      mCtx.beginPath(); mCtx.arc(tx(mc.x), tz(mc.z + 28), 5, 0, Math.PI * 2); mCtx.fill();
      window.U10.moon.shieldCrystals.forEach(c => {
        if (!c.alive) return;
        mCtx.fillStyle = '#00f5ff';
        mCtx.beginPath(); mCtx.arc(tx(c.pos.x), tz(c.pos.z), 4.2, 0, Math.PI * 2); mCtx.fill();
      });
      if (window.U10.moon.boss && (window.U10.moon.boss.active || !state.moonBossDefeated)) {
        mCtx.fillStyle = '#ff0054';
        mCtx.beginPath(); mCtx.arc(tx(window.U10.moon.boss.pos.x), tz(window.U10.moon.boss.pos.z), 6.5, 0, Math.PI * 2); mCtx.fill();
      }
    }
    drawPlayerArrowOnMap(tx(player.pos.x), tz(player.pos.z), player.rotY);
    return;
  }

  // 2) TÚNEL DE LOS HOMBRES TOPO
  if (state.inMoleTunnel && window.U10 && window.U10.CONFIG) {
    const tc = window.U10.CONFIG.MOLE_TUNNEL_CENTER;
    const tx = wx => ((wx - (tc.x - 48)) / 96) * w;
    const tz = wz => ((wz - (tc.z - 48)) / 96) * h;
    mCtx.fillStyle = '#18100a';
    mCtx.fillRect(0, 0, w, h);
    mCtx.fillStyle = '#332014';
    mCtx.beginPath(); mCtx.arc(w / 2, h / 2, Math.min(w, h) * 0.45, 0, Math.PI * 2); mCtx.fill();
    mCtx.fillStyle = '#06d6a0';
    mCtx.beginPath(); mCtx.arc(tx(tc.x), tz(tc.z + 28), 5, 0, Math.PI * 2); mCtx.fill();
    if (window.U10.moleTunnel) {
      window.U10.moleTunnel.moles.forEach(m => {
        if (!m.alive) return;
        mCtx.fillStyle = '#ffb703';
        mCtx.beginPath(); mCtx.arc(tx(m.pos.x), tz(m.pos.z), 4, 0, Math.PI * 2); mCtx.fill();
      });
      if (window.U10.moleTunnel.boss && window.U10.moleTunnel.boss.active) {
        mCtx.fillStyle = '#ff003c';
        mCtx.beginPath(); mCtx.arc(tx(window.U10.moleTunnel.boss.pos.x), tz(window.U10.moleTunnel.boss.pos.z), 6.5, 0, Math.PI * 2); mCtx.fill();
      }
    }
    drawPlayerArrowOnMap(tx(player.pos.x), tz(player.pos.z), player.rotY);
    return;
  }

  // 3) INFRAMUNDO DEL 011
  if (state.inHell) {
    mCtx.fillStyle = '#240308';
    mCtx.fillRect(0, 0, w, h);
    const htx = wx => ((wx - 175) / 130) * w;
    const htz = wz => ((wz + 76) / 128) * h;
    mCtx.fillStyle = '#1e1624';
    mCtx.fillRect(htx(223), htz(-5), (34 / 130) * w, (34 / 128) * h);
    mCtx.fillRect(htx(221), htz(-69), (38 / 130) * w, (48 / 128) * h);
    mCtx.fillRect(htx(190), htz(-44), (100 / 130) * w, (18 / 128) * h);
    hellSouls.forEach(s => {
      if (!s.collected) {
        mCtx.fillStyle = '#06d6a0';
        mCtx.beginPath(); mCtx.arc(htx(s.pos.x), htz(s.pos.z), 4.5, 0, Math.PI * 2); mCtx.fill();
      }
    });
    if (hellDemon && hellDemon.alive) {
      mCtx.fillStyle = '#ff003c';
      mCtx.beginPath(); mCtx.arc(htx(hellDemon.pos.x), htz(hellDemon.pos.z), 6.5, 0, Math.PI * 2); mCtx.fill();
    }
    mCtx.fillStyle = '#4cc9f0';
    mCtx.beginPath(); mCtx.arc(htx(240), htz(25), 4.5, 0, Math.PI * 2); mCtx.fill();
    drawPlayerArrowOnMap(htx(player.pos.x), htz(player.pos.z), player.rotY);
    return;
  }

  // 4) HERMOSILLO (CAMPUS + PLAZA DILA + EL CENTRO)
  mCtx.fillStyle = '#cfc2ad';
  mCtx.fillRect(0, 0, w, h);
  const tx = wx => ((wx + 114) / 228) * w;
  const tz = wz => ((wz + 122) / 382) * h;

  // Calles y plazas principales
  mCtx.fillStyle = '#334155';
  mCtx.fillRect(tx(-114), tz(105), w, (15 / 382) * h);
  mCtx.fillStyle = '#d8cbb8';
  mCtx.fillRect(tx(-46), tz(182), (92 / 228) * w, (74 / 382) * h);

  mapFeatures.forEach(f => {
    mCtx.fillStyle = f.color;
    mCtx.fillRect(tx(f.x - f.w / 2), tz(f.z - f.d / 2), (f.w / 228) * w, (f.d / 382) * h);
  });

  // Puntos de interés y dimensiones
  buyers.forEach(b => { mCtx.fillStyle = '#06d6a0'; mCtx.beginPath(); mCtx.arc(tx(b.pos.x), tz(b.pos.z), 2.8, 0, Math.PI * 2); mCtx.fill(); });
  mCtx.fillStyle = '#9b5de5'; mCtx.beginPath(); mCtx.arc(tx(contactoPos.x), tz(contactoPos.z), 3.8, 0, Math.PI * 2); mCtx.fill();
  mCtx.fillStyle = '#ff5400'; mCtx.beginPath(); mCtx.arc(tx(-28), tz(-45), 4.0, 0, Math.PI * 2); mCtx.fill();
  mCtx.fillStyle = '#c98a4b'; mCtx.beginPath(); mCtx.arc(tx(-8), tz(-48), 3.6, 0, Math.PI * 2); mCtx.fill(); // Alcantarilla Topo
  mCtx.fillStyle = '#9b5de5'; mCtx.beginPath(); mCtx.arc(tx(76), tz(-88), 4.6, 0, Math.PI * 2); mCtx.fill(); // Cohete Lunar
  mCtx.fillStyle = '#f4d35e'; mCtx.beginPath(); mCtx.arc(tx(0), tz(220), 4.4, 0, Math.PI * 2); mCtx.fill();   // Kiosko Plaza Zaragoza

  if (!state.electroDefeated) { mCtx.fillStyle = '#ffd166'; mCtx.beginPath(); mCtx.arc(tx(ARENA_COORDS.electro.x), tz(ARENA_COORDS.electro.z), 5.0, 0, Math.PI * 2); mCtx.fill(); }
  if (!state.sansDefeated) { mCtx.fillStyle = '#00f5ff'; mCtx.beginPath(); mCtx.arc(tx(ARENA_COORDS.sans.x), tz(ARENA_COORDS.sans.z), 4.6, 0, Math.PI * 2); mCtx.fill(); }
  if (!state.psychoAlonsoDefeated) { mCtx.fillStyle = '#ff0054'; mCtx.beginPath(); mCtx.arc(tx(ARENA_COORDS.psycho.x), tz(ARENA_COORDS.psycho.z), 4.4, 0, Math.PI * 2); mCtx.fill(); }

  if (playerCar) { mCtx.fillStyle = '#00f5ff'; mCtx.fillRect(tx(playerCar.pos.x) - 3.5, tz(playerCar.pos.z) - 3.5, 7, 7); }
  if (hulkBoss && !state.hulkDefeated) { mCtx.fillStyle = '#70e000'; mCtx.beginPath(); mCtx.arc(tx(hulkBoss.pos.x), tz(hulkBoss.pos.z), 5.2, 0, Math.PI * 2); mCtx.fill(); }
  if (state.carChaseActive && chaseRingMesh) {
    mCtx.fillStyle = '#ffd166';
    mCtx.beginPath(); mCtx.arc(tx(chaseRingMesh.position.x), tz(chaseRingMesh.position.z), 5.8, 0, Math.PI * 2); mCtx.fill();
    patrolCars.forEach(p => { mCtx.fillStyle = '#e63946'; mCtx.beginPath(); mCtx.arc(tx(p.pos.x), tz(p.pos.z), 4.2, 0, Math.PI * 2); mCtx.fill(); });
  }
  if (state.travesurasUnlocked || state.charId === 3) {
    pranks.forEach(p => { if (!p.done) { mCtx.fillStyle = '#ff4d8d'; mCtx.beginPath(); mCtx.arc(tx(p.pos.x), tz(p.pos.z), 3.2, 0, Math.PI * 2); mCtx.fill(); } });
  }
  if (bully && bully.active) { mCtx.fillStyle = '#d62828'; mCtx.beginPath(); mCtx.arc(tx(bully.pos.x), tz(bully.pos.z), 5.6, 0, Math.PI * 2); mCtx.fill(); }
  if (state.ufoActive) { mCtx.fillStyle = '#ff006e'; mCtx.beginPath(); mCtx.arc(tx(ufoBoss.position.x), tz(ufoBoss.position.z), 6.2, 0, Math.PI * 2); mCtx.fill(); }
  if (prefecto) { mCtx.fillStyle = 'rgba(239,71,111,0.5)'; mCtx.beginPath(); mCtx.arc(tx(prefecto.pos.x), tz(prefecto.pos.z), 6.2, 0, Math.PI * 2); mCtx.fill(); }
  squadAI.forEach(ai => { mCtx.fillStyle = '#4cc9f0'; mCtx.beginPath(); mCtx.arc(tx(ai.pos.x), tz(ai.pos.z), 3.2, 0, Math.PI * 2); mCtx.fill(); });

  const pYaw = state.inCar && playerCar ? playerCar.rotY : player.rotY;
  drawPlayerArrowOnMap(tx(player.pos.x), tz(player.pos.z), pYaw);
}
drawMinimap._u10Moon = true;
drawMinimap._u10Hmo = true;
// === FIN DE PARTE 5 DE 6 DE JS/MAIN.JS — PEGA LA PARTE 6 (FINAL) JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAIN.JS (EDICIÓN UNIFICADA v8)
// PARTE 6 DE 8: BOTÍN DINÁMICO, CLIMA JUGABLE DE HERMOSILLO, TRÁFICO EN VIVO,
//               ESTADOS TÁCTILES DE LOS 8 JEFES, RÉCORDS SIN DAÑO, DUMMY DPS,
//               INDICADOR DE ATERRIZAJE, ESTELAS DE DASH Y BECA DE RACHAS
// =================================================================================================

// ==================== 33. UTILIDADES DE COBERTURA Y SOMBRA DEL CAMPUS ====================
function isPlayerInShadeOrIndoors(x, y, z) {
  if (state.inHell || state.inMoon || state.inMoleTunnel) return true;
  // Gran Domo Central
  if (Math.abs(x - 2) < 20 && Math.abs(z - 14) < 16) return true;
  // Pasillos Guindas
  if (Math.abs(x) < 50 && z > 66 && z < 77) return true;
  // Interiores escolares principales
  if (x < -32 && x > -48 && z < -16 && z > -28) return true; // Aula 101
  if (x < -32 && x > -48 && z < -32 && z > -44) return true; // Lab 102
  if (x > -30 && x < -14 && z > 42 && z < 52) return true;   // Cafetería
  if (x > 46 && x < 74 && z > -24 && z < -12) return true;   // Dirección
  if (x > 46 && x < 74 && z > 0 && z < 12) return true;      // Biblioteca
  if (x > 40 && x < 72 && z > -69 && z < -51) return true;   // Talleres
  if (x > 2 && x < 42 && z > -95 && z < -81) return true;    // Bloque B
  if (x > -30 && x < -2 && z > -68 && z > -56) return true;  // Sala Maestros
  if (x > -76 && x < -52 && z > -72 && z < -60) return true; // Auditorio
  if (x > 26 && x < 50 && z > 29 && z < 40 && y < 4.2) return true; // Edificio 2 Pisos PB
  if (x > -19 && x < -14 && z > 91 && z < 97) return true;   // Caseta Don Chema
  // Plaza Dila (locales techados)
  if (z > 130 && z < 145 && x > -90 && x < 94) return true;
  // Kiosko Plaza Zaragoza y Catedral en El Centro
  if (z > 213 && z < 227 && Math.abs(x) < 7) return true;
  if (z > 206 && z < 234 && x < -32 && x > -49) return true;
  // Fuente del Jardín Central (zona fresca)
  if (Math.hypot(x + 2, z + 24) < 6.5) return true;
  return false;
}

function isOutdoorCampusActive() {
  if (!state.started || state.inHell || state.inMoon || state.inMoleTunnel) return false;
  if (typeof cine !== 'undefined' && cine.active) return false;
  if (typeof isDialogueOpen !== 'undefined' && isDialogueOpen) return false;
  return true;
}

// ==================== 34. BOTÍN DINÁMICO DEL CAMPUS (campusPickupsSys) ====================
const campusPickupsSys = {
  built: false,
  items: [],
  group: null,
  lootBurstCount: 0,

  build() {
    if (this.built || typeof scene === 'undefined') return;
    this.built = true;
    this.group = new THREE.Group();
    scene.add(this.group);

    const spots = [
      { pos: new THREE.Vector3(-12, 0.75, 82), kind: 'coin' },
      { pos: new THREE.Vector3(12, 0.75, 82), kind: 'coin' },
      { pos: new THREE.Vector3(2, 0.75, 52), kind: 'dash' },
      { pos: new THREE.Vector3(-28, 0.75, 22), kind: 'heal' },
      { pos: new THREE.Vector3(28, 0.75, 22), kind: 'shield' },
      { pos: new THREE.Vector3(-51, 0.75, 38), kind: 'coin' },
      { pos: new THREE.Vector3(-51, 0.75, -8), kind: 'dash' },
      { pos: new THREE.Vector3(-76, 1.85, -20), kind: 'bonus' }, // Centro funbox Skatepark
      { pos: new THREE.Vector3(-74, 0.75, -88), kind: 'coin' },  // Fut 7
      { pos: new THREE.Vector3(10, 0.75, -26), kind: 'heal' },   // Jardín Central
      { pos: new THREE.Vector3(44, 0.75, -38), kind: 'coin' },   // Huerto
      { pos: new THREE.Vector3(38, 4.95, 34), kind: 'bonus' },   // Balcón 2do Piso
      { pos: new THREE.Vector3(64, 0.75, 56), kind: 'shield' },  // Estacionamiento
      { pos: new THREE.Vector3(-22, 0.75, 126), kind: 'coin' },  // Plaza Dila
      { pos: new THREE.Vector3(52, 0.75, 126), kind: 'dash' },   // Frente al Billar
      { pos: new THREE.Vector3(0, 1.95, 220), kind: 'bonus' }    // Kiosko El Centro
    ];

    spots.forEach((sp, idx) => {
      this._addItem(sp.pos, sp.kind, 22 + (idx % 4) * 5, false);
    });
  },

  _makeMesh(kind) {
    const g = new THREE.Group();
    if (kind === 'coin') {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.1, 12),
        new THREE.MeshBasicMaterial({ color: 0xffd166 })
      );
      m.rotation.z = Math.PI / 2;
      g.add(m);
    } else if (kind === 'heal') {
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.18), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
      g.add(c1, c2);
    } else if (kind === 'shield') {
      const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: 0x4cc9f0 }));
      g.add(sh);
    } else if (kind === 'dash') {
      const bt = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.62, 5), new THREE.MeshBasicMaterial({ color: 0x00f5d4 }));
      g.add(bt);
    } else {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 1), new THREE.MeshBasicMaterial({ color: 0xff4d8d }));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 6, 18), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      g.add(orb, ring);
    }
    return g;
  },

  _addItem(pos, kind, respawnTime = 24, temporary = false) {
    const mesh = this._makeMesh(kind);
    mesh.position.copy(pos);
    if (this.group) this.group.add(mesh);
    else scene.add(mesh);

    const entry = {
      mesh,
      basePos: pos.clone(),
      pos: pos.clone(),
      kind,
      active: true,
      respawnTimer: 0,
      respawnTime,
      temporary,
      life: temporary ? 16.0 : 999999,
      phase: Math.random() * Math.PI * 2
    };
    this.items.push(entry);
    return entry;
  },

  spawnTempLoot(worldPos, count = 3) {
    if (this.lootBurstCount > 24) return;
    const kinds = ['coin', 'coin', 'heal', 'shield', 'dash'];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 1.4 + Math.random() * 2.2;
      const p = new THREE.Vector3(worldPos.x + Math.cos(ang) * dist, Math.max(0.75, worldPos.y + 0.75), worldPos.z + Math.sin(ang) * dist);
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      this._addItem(p, kind, 0, true);
      this.lootBurstCount++;
    }
  },

  _collect(it) {
    const moneyMult = (window.U10 && window.U10.talents && typeof window.U10.talents.getMoneyMultiplier === 'function')
      ? window.U10.talents.getMoneyMultiplier()
      : 1.0;

    if (it.kind === 'coin') {
      const amt = Math.round((18 + Math.floor(Math.random() * 22)) * moneyMult);
      state.money += amt;
      if (window.U10 && window.U10.stats) window.U10.stats.data.totalMoneyEarned += amt;
      audio.playMoney();
      spawnFloatingNum(it.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), `+$${amt}`, '#ffd166');
    } else if (it.kind === 'heal') {
      state.hp = Math.min(state.maxHp, state.hp + 26);
      audio.playCorrect();
      spawnFloatingNum(it.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), '+26 HP', '#06d6a0');
    } else if (it.kind === 'shield') {
      state.shield = Math.min(100, state.shield + 22);
      audio.playCheckpoint();
      spawnFloatingNum(it.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), '+22 Escudo', '#4cc9f0');
    } else if (it.kind === 'dash') {
      player.dashEnergy = 100;
      audio.playDash();
      spawnFloatingNum(it.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), '⚡ Dash 100%', '#00f5d4');
    } else {
      // Bono relámpago variable (sorpresa positiva)
      const roll = Math.random();
      if (roll < 0.45) {
        const amt = Math.round((55 + Math.floor(Math.random() * 45)) * moneyMult);
        state.money += amt;
        if (window.U10 && window.U10.stats) window.U10.stats.data.totalMoneyEarned += amt;
        notifyRewardBurst(`💎 ¡BONO RELÁMPAGO +$${amt}!`);
        spawnFloatingNum(it.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), `💎 +$${amt}`, '#ffd166');
      } else if (roll < 0.8) {
        gainXP(45);
        state.shield = Math.min(100, state.shield + 35);
        notifyRewardBurst('⭐ ¡BONUS +45 XP & +35 Escudo!');
      } else {
        player.energyDrinkTimer = Math.max(player.energyDrinkTimer || 0, 14);
        state.hp = state.maxHp;
        notifyRewardBurst('🔥 ¡FULL HP + TURBO 14s!');
      }
      audio.playFanfare();
    }

    spawnParticles(it.pos.clone(), 8, it.kind === 'heal' ? 0x06d6a0 : 0xffd166, 3.6, 3.0, 0.4, 0.14);
    updateHUD();
  },

  update(dt, elapsed) {
    if (!this.built) this.build();
    const show = !(state.inHell || state.inMoon || state.inMoleTunnel);
    if (this.group) this.group.visible = show;
    if (!show || !state.started) return;

    const magnetRange = state.charId === 3 ? 5.6 : 3.8; // Rudolf atrae botín desde más lejos
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (!it.active) {
        it.respawnTimer -= dt;
        if (it.respawnTimer <= 0) {
          it.active = true;
          it.pos.copy(it.basePos);
          it.mesh.position.copy(it.basePos);
          it.mesh.visible = true;
        }
        continue;
      }

      if (it.temporary) {
        it.life -= dt;
        if (it.life <= 0) {
          if (it.mesh.parent) it.mesh.parent.remove(it.mesh);
          this.items.splice(i, 1);
          this.lootBurstCount = Math.max(0, this.lootBurstCount - 1);
          continue;
        }
      }

      it.mesh.rotation.y += dt * (it.kind === 'bonus' ? 3.4 : 2.1);
      const bobY = it.basePos.y + Math.sin(elapsed * 3.4 + it.phase) * 0.2;

      const d2d = Math.hypot(player.pos.x - it.pos.x, player.pos.z - it.pos.z);
      const dy = Math.abs((player.pos.y + 0.9) - it.pos.y);

      // Atracción magnética sutil al acercarse
      if (d2d < magnetRange && dy < 3.0 && !state.inCar) {
        const pull = (1 - d2d / magnetRange) * 11.5 + 3.5;
        const toP = new THREE.Vector3(player.pos.x - it.pos.x, 0, player.pos.z - it.pos.z).normalize();
        it.pos.x += toP.x * pull * dt;
        it.pos.z += toP.z * pull * dt;
        it.pos.y = bobY;
      } else {
        it.pos.y = bobY;
      }
      it.mesh.position.copy(it.pos);

      if (d2d < (state.inCar ? 3.2 : 1.5) && dy < 2.6) {
        this._collect(it);
        if (it.temporary) {
          if (it.mesh.parent) it.mesh.parent.remove(it.mesh);
          this.items.splice(i, 1);
          this.lootBurstCount = Math.max(0, this.lootBurstCount - 1);
        } else {
          it.active = false;
          it.respawnTimer = it.respawnTime;
          it.mesh.visible = false;
        }
      }
    }
  }
};

// ==================== 35. CLIMA JUGABLE REAL DE HERMOSILLO (weatherHazardsSys) ====================
const weatherHazardsSys = {
  heatTimer: 0,
  heatWarned: false,
  stormStrikeCD: 5.5,
  strikes: [],
  coolFxCD: 0,

  spawnCampusStormBolt(x, z) {
    const warn = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 2.7, 22),
      new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    warn.rotation.x = -Math.PI / 2;
    warn.position.set(x, 0.12, z);
    scene.add(warn);

    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.85, 28, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xd9f6ff, transparent: true, opacity: 0.94, side: THREE.DoubleSide })
    );
    bolt.position.set(x, 14, z);
    bolt.visible = false;
    scene.add(bolt);

    this.strikes.push({ warn, bolt, pos: new THREE.Vector3(x, 0, z), timer: 1.05, struck: false, life: 0.36, hit: false });
  },

  clearStrikes() {
    this.strikes.forEach(s => { scene.remove(s.warn); scene.remove(s.bolt); });
    this.strikes = [];
  },

  update(dt, elapsed) {
    // Actualizar rayos ambientales aunque haya cambiado el clima
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const s = this.strikes[i];
      if (!s.struck) {
        s.timer -= dt;
        s.warn.scale.setScalar(0.86 + Math.sin(elapsed * 26) * 0.15);
        if (s.timer <= 0) {
          s.struck = true;
          s.warn.visible = false;
          s.bolt.visible = true;
          if (audio.playElectroZap) audio.playElectroZap();
          shakeTimer = Math.max(shakeTimer, 0.18);
          spawnShockwave3D(s.pos, 0x00f5ff, 4.2, 0.32);
          spawnParticles(s.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 14, 0x00f5ff, 6, 7, 0.45, 0.18);
        }
      } else {
        s.life -= dt;
        s.bolt.scale.x = s.bolt.scale.z = Math.max(0.08, s.life / 0.36);
        const dist = Math.hypot(player.pos.x - s.pos.x, player.pos.z - s.pos.z);
        if (!s.hit && dist < 2.65 && !state.inCar) {
          if (player.dashTimer > 0) {
            s.hit = true;
            styleSys.add(65, '⚡ ¡RAYO ESQUIVADO!');
            spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.3, 0)), '⚡ ¡ESQUIVASTE EL RAYO!', '#00f5ff');
          } else if (player.invuln <= 0) {
            s.hit = true;
            damagePlayer(14, s.pos);
          }
        }
        if (s.life <= 0) {
          scene.remove(s.warn);
          scene.remove(s.bolt);
          this.strikes.splice(i, 1);
        }
      }
    }

    if (!isOutdoorCampusActive() || state.inCar) return;
    if (typeof weatherMode === 'undefined') return;

    const inShade = isPlayerInShadeOrIndoors(player.pos.x, player.pos.y, player.pos.z);

    // 1) Calor Extremo 48°C (weatherMode === 5): agota Dash al sol, recarga rápido en sombra/interiores
    if (weatherMode === 5) {
      if (!inShade) {
        this.heatTimer += dt;
        player.dashEnergy = Math.max(0, player.dashEnergy - 7.5 * dt);
        if (this.heatTimer > 6.0 && !this.heatWarned) {
          this.heatWarned = true;
          showToast('🔥 48°C en Hermosillo: busca sombra bajo el Gran Domo, aulas o la fuente.', '#ffb703');
        }
      } else {
        this.heatTimer = Math.max(0, this.heatTimer - dt * 2.5);
        this.heatWarned = false;
        player.dashEnergy = Math.min(100, player.dashEnergy + 14 * dt);
        this.coolFxCD -= dt;
        if (this.coolFxCD <= 0 && Math.hypot(player.pos.x + 2, player.pos.z + 24) < 6.5) {
          this.coolFxCD = 1.6;
          spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), 5, 0x90e0ef, 2.2, 2.8, 0.45, 0.11);
        }
      }
    } else {
      this.heatTimer = 0;
      this.heatWarned = false;
    }

    // 2) Tormenta Eléctrica (weatherMode === 3): rayos aleatorios telegrafiados en patio abierto
    if (weatherMode === 3 && !inShade && !(typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active)) {
      this.stormStrikeCD -= dt;
      if (this.stormStrikeCD <= 0) {
        this.stormStrikeCD = 6.0 + Math.random() * 5.0;
        const ox = (Math.random() - 0.5) * 12;
        const oz = (Math.random() - 0.5) * 12;
        this.spawnCampusStormBolt(player.pos.x + ox, player.pos.z + oz);
      }
    }

    // 3) Tormenta de Arena Sonora (weatherMode === 4): ráfaga suave lateral al exterior
    if (weatherMode === 4 && !inShade) {
      const gust = (0.7 + Math.sin(elapsed * 1.4) * 0.55) * (state.skateboardOn ? 2.1 : 1.05);
      moveWithSlide(player.pos, gust * dt, 0, 0.46);
    }

    // 4) Noche Estrellada / Atardecer (weatherMode === 1 o 2): sigilo ligero ante Moto Moto
    if ((weatherMode === 1 || weatherMode === 2) && prefecto && prefecto.susp > 0) {
      prefecto.susp = Math.max(0, prefecto.susp - 6.0 * dt);
    }
  }
};

// ==================== 36. INTERACCIÓN SEGURA CON TRÁFICO DE HERMOSILLO ====================
const streetTrafficHazardSys = {
  bumpCD: 0,
  jumpBonusCD: 0,

  update(dt) {
    if (this.bumpCD > 0) this.bumpCD -= dt;
    if (this.jumpBonusCD > 0) this.jumpBonusCD -= dt;
    if (!isOutdoorCampusActive() || state.inCar || typeof trafficCars === 'undefined') return;
    if (player.pos.z < 98 || player.pos.x > 125 || player.pos.x < -125) return;

    for (let i = 0; i < trafficCars.length; i++) {
      const c = trafficCars[i];
      if (!c || !c.mesh) continue;
      const cx = c.mesh.position.x;
      const cz = c.mesh.position.z;
      const dx = player.pos.x - cx;
      const dz = player.pos.z - cz;
      const d = Math.hypot(dx, dz);

      if (d < 2.6) {
        // Si saltas por encima de un auto en marcha: bono de estilo acrobático
        if (player.pos.y > 1.45 && this.jumpBonusCD <= 0) {
          this.jumpBonusCD = 1.5;
          styleSys.add(70, '🤸 ¡SALTÓ EL TRÁFICO!');
          spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '🔥 ¡PARKOUREO!', '#ffd166');
          notifyRewardBurst('🤸 ¡SALTO DE TRÁFICO! +Estilo');
          continue;
        }
        // Si cruzas frente a un auto a nivel de piso: empujón lateral seguro y aviso
        if (player.pos.y < 1.35 && this.bumpCD <= 0 && player.dashTimer <= 0) {
          this.bumpCD = 1.4;
          const pushDir = new THREE.Vector3(dx, 0, dz);
          if (pushDir.lengthSq() < 0.01) pushDir.set(0, 0, -1);
          pushDir.normalize();
          player.velX += pushDir.x * 16;
          player.velZ += pushDir.z * 16;
          player.velY = 5.4;
          damagePlayer(10, c.mesh.position);
          showToast('🚗 ¡Cuidado en Alfredo Eguiarte! Usa los pasos peatonales o el puente.', '#ff9f1c');
          break;
        }
      }
    }
  }
};

// ==================== 37. SINCRONIZADOR DE ESTADOS TÁCTICOS Y ARENAS DE JEFE ====================
const bossArenaSys = {
  _ringEl: null,

  ensureArenaRing() {
    if (this._ringEl || typeof scene === 'undefined') return;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(19.2, 20.0, 48), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    scene.add(ring);
    this._ringEl = ring;
  },

  keepInsideArena(center, maxRadius) {
    if (!center || !player || !player.pos || state.inCar) return;
    const dx = player.pos.x - center.x;
    const dz = player.pos.z - center.z;
    const dist = Math.hypot(dx, dz);
    if (dist > maxRadius) {
      const pull = maxRadius / Math.max(0.01, dist);
      player.pos.x = center.x + dx * pull;
      player.pos.z = center.z + dz * pull;
    }
  },

  update(dt, elapsed) {
    this.ensureArenaRing();

    // 1) Estados de combate en <body> para activar todos los estilos tácticos de styles.css v8
    document.body.classList.toggle('counter-ready', (state.perfectDodgeTimer || 0) > 0.05);
    document.body.classList.toggle('shield-aura-on', (state.shieldAuraTimer || 0) > 0.05);
    document.body.classList.toggle('speed-buff-on', (player.energyDrinkTimer || 0) > 0.05);
    const isFlyingNow = !!(state.superPower && keys['Space'] && !player.onGround && !state.skateboardOn && !state.inCar);
    document.body.classList.toggle('flying-active', isFlyingNow);

    // 2) Escudo y aturdimiento por jefe activo
    let shieldUp = false;
    let staggered = false;
    let arenaCenter = null;
    let arenaRadius = 21;
    let ringColor = 0xffd166;

    if (bully && bully.active) {
      staggered = postureSys.bossKey === 'fer' && postureSys.broken;
      arenaCenter = ARENA_COORDS.fer;
      arenaRadius = 19.5;
      ringColor = 0xe63946;
    } else if (hulkBoss && hulkBoss.active) {
      staggered = hulkBoss.action === 'stunned' || (postureSys.bossKey === 'hulk' && postureSys.broken);
      arenaCenter = ARENA_COORDS.hulk;
      arenaRadius = 20.5;
      ringColor = 0x70e000;
    } else if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
      shieldUp = electroGenerators.some(g => g.alive);
      staggered = electroBoss.stunTimer > 0 || (postureSys.bossKey === 'electro' && postureSys.broken);
      arenaCenter = ARENA_COORDS.electro;
      arenaRadius = 19.5;
      ringColor = 0x00f5ff;
    } else if (sansBoss && sansBoss.active) {
      staggered = !!sansBoss.tired || (postureSys.bossKey === 'sans' && postureSys.broken);
      arenaCenter = ARENA_COORDS.sans;
      arenaRadius = 16.5;
      ringColor = 0x00f5ff;
    } else if (psychoAlonso && psychoAlonso.active) {
      shieldUp = psychoClones.length > 0;
      staggered = postureSys.bossKey === 'psycho' && postureSys.broken;
      arenaCenter = ARENA_COORDS.psycho;
      arenaRadius = 20.0;
      ringColor = 0xff0054;
    } else if (state.inMoon && window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active) {
      shieldUp = window.U10.moon.shieldCrystals.some(c => c.alive);
      staggered = window.U10.moon.boss.stunTimer > 0 || (postureSys.bossKey === 'moon' && postureSys.broken);
      arenaCenter = new THREE.Vector3(window.U10.CONFIG.MOON_CENTER.x, window.U10.CONFIG.MOON_CENTER.y, window.U10.CONFIG.MOON_CENTER.z - 22);
      arenaRadius = 36;
      ringColor = 0x9b5de5;
    } else if (state.ufoActive) {
      shieldUp = ufoDrones.length > 0;
      staggered = postureSys.bossKey === 'ufo' && postureSys.broken;
    }

    document.body.classList.toggle('boss-shielded', shieldUp);
    document.body.classList.toggle('boss-staggered', staggered);

    // Anillo perimetral sutil de arena para no salirte ni perder al jefe
    if (this._ringEl) {
      if (arenaCenter && !state.inMoon && !(typeof cine !== 'undefined' && cine.active)) {
        this._ringEl.visible = true;
        this._ringEl.position.set(arenaCenter.x, 0.1, arenaCenter.z);
        this._ringEl.scale.setScalar(arenaRadius / 19.6);
        this._ringEl.material.color.setHex(ringColor);
        this._ringEl.material.opacity = 0.2 + Math.sin(elapsed * 4) * 0.08;
        this.keepInsideArena(arenaCenter, arenaRadius);
      } else {
        this._ringEl.visible = false;
      }
    }
  }
};

// ==================== 38. RASTREADOR DE RÉCORDS, TIEMPO Y BONO SIN DAÑO (bossFightTracker) ====================
const bossFightTracker = {
  storageKey: 'cbtis011_boss_records_v8',
  records: {},
  activeKey: null,
  elapsed: 0,
  hitsTaken: 0,
  prevHp: 100,

  load() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      this.records = raw ? JSON.parse(raw) : {};
    } catch (e) {
      this.records = {};
    }
  },

  save() {
    try { localStorage.setItem(this.storageKey, JSON.stringify(this.records)); } catch (e) {}
  },

  onBossEnded(key) {
    const won =
      (key === 'fer' && !!state.bullyDefeated) ||
      (key === 'hulk' && !!state.hulkDefeated) ||
      (key === 'electro' && !!state.electroDefeated) ||
      (key === 'demon' && hellDemon && !hellDemon.alive) ||
      (key === 'sans' && !!state.sansDefeated) ||
      (key === 'psycho' && !!state.psychoAlonsoDefeated) ||
      (key === 'moon' && !!state.moonBossDefeated) ||
      (key === 'mole' && !!state.moleBossDefeated);

    if (!won || this.elapsed < 2.0) return;

    const sec = Math.round(this.elapsed * 10) / 10;
    const prev = this.records[key];
    const isNewBest = !prev || sec < prev.bestSec;
    const noHit = this.hitsTaken === 0;

    this.records[key] = {
      bestSec: isNewBest ? sec : prev.bestSec,
      noHit: noHit || !!(prev && prev.noHit),
      clears: (prev ? (prev.clears || 0) : 0) + 1
    };
    this.save();

    // Soltar botín variable al ganar la pelea
    if (player && player.pos && !state.inMoon && !state.inMoleTunnel && !state.inHell) {
      campusPickupsSys.spawnTempLoot(player.pos, noHit ? 5 : 3);
    }

    if (noHit) {
      state.money += 250;
      state.rep += 30;
      gainXP(120);
      notifyRewardBurst(`👑 ¡SIN DAÑO EN ${sec}s! +$250`);
      showToast(`👑 ¡VICTORIA PERFECTA (0 golpes, ${sec}s)! Bono extra +$250 y +30 Rep.`, '#ffd166');
    } else if (isNewBest) {
      notifyRewardBurst(`⏱️ ¡NUEVO RÉCORD: ${sec}s!`);
    }
    updateHUD();
  },

  update(dt) {
    const key = getActiveBossPostureKey();
    if (key && !this.activeKey) {
      this.activeKey = key;
      this.elapsed = 0;
      this.hitsTaken = 0;
      this.prevHp = state.hp;
    } else if (!key && this.activeKey) {
      const finished = this.activeKey;
      this.activeKey = null;
      this.onBossEnded(finished);
      this.elapsed = 0;
      this.hitsTaken = 0;
    } else if (key && !(typeof cine !== 'undefined' && cine.active)) {
      this.elapsed += dt;
      if (state.hp < this.prevHp - 0.5) {
        this.hitsTaken++;
      }
      this.prevHp = state.hp;
    }
  }
};
bossFightTracker.load();

// ==================== 39. DUMMY / SACO DE PRÁCTICA DPS (trainingDummySys) ====================
const trainingDummySys = {
  built: false,
  mesh: null,
  bodyPivot: null,
  pos: new THREE.Vector3(-33.5, 0, 24),
  tag: null,
  wobble: 0,
  hitCooldown: 0,
  dmgLog: [],

  build() {
    if (this.built || typeof scene === 'undefined') return;
    this.built = true;

    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.15, 0.34, 14),
      new THREE.MeshStandardMaterial({ color: 0x2b2d42, metalness: 0.5, roughness: 0.45 })
    );
    base.position.y = 0.17;
    g.add(base);

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.13, 1.35, 8),
      new THREE.MeshStandardMaterial({ color: 0x9aa5b1, metalness: 0.7, roughness: 0.3 })
    );
    post.position.y = 0.9;
    g.add(post);

    const pivot = new THREE.Group();
    pivot.position.y = 0.38;
    const bag = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.48, 1.65, 12),
      new THREE.MeshStandardMaterial({ color: 0x7b1e32, roughness: 0.65 })
    );
    bag.position.y = 1.25;
    bag.castShadow = true;
    pivot.add(bag);

    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.49, 0.24, 12),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    band.position.y = 1.35;
    pivot.add(band);

    g.add(pivot);
    g.position.copy(this.pos);
    scene.add(g);

    this.mesh = g;
    this.bodyPivot = pivot;
    this.tag = typeof makeTag === 'function' ? makeTag(g, 'Saco DPS (Prueba Combos)', '🥊') : null;
    if (this.tag) this.tag.position.y = 2.85;
  },

  registerHit(dmg) {
    this.wobble = 0.55;
    const now = performance.now();
    this.dmgLog.push({ t: now, d: dmg });
    const cutoff = now - 3000;
    while (this.dmgLog.length && this.dmgLog[0].t < cutoff) this.dmgLog.shift();
    const total = this.dmgLog.reduce((s, e) => s + e.d, 0);
    const dps = Math.round(total / 3);
    audio.playHit(dmg >= 40);
    spawnParticles(this.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 7, 0xffd166, 3.8, 2.8, 0.35, 0.14);
    spawnFloatingNum(this.pos.clone().add(new THREE.Vector3(0, 2.6, 0)), `-${dmg} (${dps} DPS)`, '#ffd166');
    styleSys.add(18, `Práctica ${dps} DPS`);
  },

  update(dt, elapsed) {
    if (!this.built) this.build();
    const visible = !(state.inHell || state.inMoon || state.inMoleTunnel);
    if (this.mesh) this.mesh.visible = visible;
    if (!visible || !state.started) return;

    if (this.tag && typeof camera !== 'undefined') this.tag.lookAt(camera.position);
    if (this.hitCooldown > 0) this.hitCooldown -= dt;

    if (this.bodyPivot && this.wobble > 0.005) {
      this.wobble *= Math.pow(0.08, dt);
      this.bodyPivot.rotation.x = Math.sin(elapsed * 28) * this.wobble;
    }

    // Impacto cuerpo a cuerpo del jugador
    if (player.atkTimer > 0.16 && this.hitCooldown <= 0 && (state.curWeapon === 0 || state.curWeapon === 1)) {
      if (player.pos.distanceTo(this.pos) < 3.6) {
        this.hitCooldown = 0.24;
        const dmg = Math.round((state.curWeapon === 1 ? 46 : 25) * getDmgMult());
        this.registerHit(dmg);
      }
    }

    // Impacto de proyectiles de armas 3–5
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      if (pr.mesh.position.distanceTo(this.pos.clone().add(new THREE.Vector3(0, 1.5, 0))) < 1.35) {
        this.registerHit(pr.dmg);
        releaseProjectileMesh(pr.mesh);
        projectiles.splice(i, 1);
      }
    }
  }
};

// ==================== 40. INDICADOR DE ATERRIZAJE, ESTELAS DE DASH Y BECA DE RACHAS ====================
const landingIndicatorSys = {
  ring: null,

  init() {
    if (this.ring || typeof scene === 'undefined') return;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 22), mat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.visible = false;
    scene.add(this.ring);
  },

  update(dt, floorH) {
    if (!this.ring) this.init();
    if (!this.ring || !state.started || state.inCar || player.onGround) {
      if (this.ring) this.ring.visible = false;
      return;
    }
    const height = Math.max(0, player.pos.y - floorH);
    this.ring.visible = height > 0.35;
    if (this.ring.visible) {
      this.ring.position.set(player.pos.x, floorH + 0.08, player.pos.z);
      const scale = Math.max(0.5, 1.28 - Math.min(0.65, height * 0.045));
      this.ring.scale.setScalar(scale);
      this.ring.material.color.setHex(player._pendingAirSlam ? 0xff4d8d : (state.inMoon ? 0x9b5de5 : 0xffd166));
      this.ring.material.opacity = Math.max(0.24, 0.85 - height * 0.035);
    }
  }
};

const playerTrailSys = {
  dots: [],
  spawnCD: 0,

  spawnRing(pos, colorHex) {
    if (this.dots.length > 18) return;
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.07, 6, 16),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.65 })
    );
    m.rotation.x = Math.PI / 2;
    m.position.set(pos.x, pos.y + 0.85, pos.z);
    scene.add(m);
    this.dots.push({ mesh: m, life: 0.28, maxLife: 0.28 });
  },

  update(dt) {
    if (this.spawnCD > 0) this.spawnCD -= dt;
    const shouldEmit = state.started && !state.inCar && (
      player.dashTimer > 0 ||
      state.perfectDodgeTimer > 0 ||
      player.energyDrinkTimer > 0
    );
    if (shouldEmit && this.spawnCD <= 0) {
      this.spawnCD = player.dashTimer > 0 ? 0.045 : 0.14;
      const col = state.perfectDodgeTimer > 0 ? 0x00f5ff : (player.dashTimer > 0 ? 0x4cc9f0 : 0xffd166);
      this.spawnRing(player.pos, col);
    }

    for (let i = this.dots.length - 1; i >= 0; i--) {
      const d = this.dots[i];
      d.life -= dt;
      const ratio = Math.max(0, d.life / d.maxLife);
      d.mesh.material.opacity = ratio * 0.62;
      d.mesh.scale.setScalar(1 + (1 - ratio) * 0.65);
      if (d.life <= 0) {
        scene.remove(d.mesh);
        if (d.mesh.geometry) d.mesh.geometry.dispose();
        if (d.mesh.material) d.mesh.material.dispose();
        this.dots.splice(i, 1);
      }
    }
  }
};

const dailyStipendSys = {
  timer: 120.0,
  payouts: 0,

  update(dt) {
    if (!state.started || (typeof cine !== 'undefined' && cine.active)) return;
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 150.0;
      this.payouts++;
      const moneyMult = (window.U10 && window.U10.talents && typeof window.U10.talents.getMoneyMultiplier === 'function')
        ? window.U10.talents.getMoneyMultiplier()
        : 1.0;
      const base = state.rep >= 60 ? 60 : 35;
      const bonus = Math.round(base * moneyMult);
      state.money += bonus;
      if (window.U10 && window.U10.stats) window.U10.stats.data.totalMoneyEarned += bonus;
      notifyRewardBurst(`🎓 ¡Beca Estudiantil +$${bonus}!`);
      showToast(`🎓 ¡Beca CBTIS 011 #${this.payouts}! Recibiste +$${bonus} por seguir activo en Hermosillo.`, '#06d6a0');
      updateHUD();
    }
  }
};

// ==================== 41. ORQUESTADOR DE SISTEMAS DE PULIDO (LLAMADO EN ANIMATE) ====================
function updateGameplayPolishModules(dt, enemyDt, elapsed, floorH) {
  campusPickupsSys.update(dt, elapsed);
  weatherHazardsSys.update(dt, elapsed);
  streetTrafficHazardSys.update(dt);
  bossArenaSys.update(dt, elapsed);
  bossFightTracker.update(dt);
  trainingDummySys.update(dt, elapsed);
  landingIndicatorSys.update(dt, floorH);
  playerTrailSys.update(dt);
  dailyStipendSys.update(dt);
  postureSys.update(dt);
  buffSys.update(dt);
  saveBridge.update(dt);
}
// === FIN DE PARTE 6 DE 8 DE JS/MAIN.JS — PEGA LA PARTE 7 JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAIN.JS (EDICIÓN UNIFICADA v8)
// PARTE 7 DE 8: BLOQUES MODULARES DEL BUCLE (MUNDO, MISIONES Y JEFES, PROYECTILES,
//               LOCOMOCIÓN Y BUFFERS, ZONA/OBJETIVO, CÁMARA Y PROXIMIDAD E)
// =================================================================================================

// Scratch vectors reutilizables para evitar asignaciones por frame (mejor rendimiento en móvil)
const _stepTmpA = new THREE.Vector3();
const _stepTmpB = new THREE.Vector3();
const _stepTmpC = new THREE.Vector3();

// ==================== 42. ACTUALIZACIÓN DEL MUNDO, PROPS, INFRAMUNDO, VOLEY Y FIRULAIS ====================
function updateWorldPropsStep(dt, enemyDt, elapsed) {
  const inOtherDim = !!(state.inHell || state.inMoon || state.inMoleTunnel);

  // 1) Fuegos volumétricos
  if (typeof volumetricFires !== 'undefined') {
    for (let i = 0; i < volumetricFires.length; i++) {
      const vf = volumetricFires[i];
      if (!vf || !vf.group) continue;
      if (inOtherDim && !state.inHell && vf.group.position.x < 160) continue;
      const f1 = 0.85 + Math.sin(elapsed * 14 + vf.phase) * 0.22;
      const f2 = 0.9 + Math.cos(elapsed * 18 + vf.phase) * 0.25;
      vf.cOuter.scale.set(f2, f1, f2);
      vf.cMid.scale.set(f1, f2, f1);
      vf.cCore.scale.set(f2, f1 * 1.1, f2);
      vf.light.intensity = (1.2 + Math.sin(elapsed * 20 + vf.phase) * 0.4) * vf.scale;
      if (Math.random() < 0.14) {
        _stepTmpA.copy(vf.group.position);
        _stepTmpA.y += 1.4 * vf.scale;
        spawnParticles(_stepTmpA, 1, 0xff9f1c, 1.8, 3.2, 0.55, 0.12 * vf.scale);
      }
    }
  }

  // 2) Altares secretos (El Calaca & PC Maldita) y objetos de misión
  if (!inOtherDim) {
    if (sansAltarMesh) {
      sansAltarMesh.orb.rotation.y += dt * 2.4;
      sansAltarMesh.orb.position.y = 1.65 + Math.sin(elapsed * 3.5) * 0.22;
      sansAltarMesh.ring.rotation.z += dt * 1.8;
      if (sansAltarMesh.tag) sansAltarMesh.tag.lookAt(camera.position);
    }
    if (cursedPcMesh) {
      cursedPcMesh.monitor.material.color.setHex(Math.sin(elapsed * 12) > 0 ? 0x0052ff : 0xff0054);
      cursedPcMesh.kb.material.color.setHSL((elapsed * 1.8) % 1, 1.0, 0.5);
      if (cursedPcMesh.tag) cursedPcMesh.tag.lookAt(camera.position);
    }
    if (typeof bodoqueTrashItems !== 'undefined') {
      for (let i = 0; i < bodoqueTrashItems.length; i++) {
        const tr = bodoqueTrashItems[i];
        if (!tr || tr.collected) continue;
        if (tr.halo) tr.halo.rotation.z += dt * 2.6;
        if (tr.tag) tr.tag.lookAt(camera.position);
      }
    }
    if (lalaRingItem && lalaRingItem.mesh.visible) {
      lalaRingItem.mesh.rotation.y += dt * 2.5;
      if (lalaRingItem.tag) lalaRingItem.tag.lookAt(camera.position);
    }
    if (radioactiveBarrel) {
      radioactiveBarrel.mesh.rotation.y += dt * 1.4;
      if (Math.random() < 0.12 && !state.hulkDefeated) {
        _stepTmpA.set(radioactiveBarrel.pos.x, radioactiveBarrel.pos.y + 1.2, radioactiveBarrel.pos.z);
        spawnParticles(_stepTmpA, 1, 0x70e000, 1.5, 2.5, 0.5, 0.12);
      }
    }
  }

  // 3) Tráfico de Hermosillo (Alfredo Eguiarte y Benito Juárez)
  if (typeof trafficCars !== 'undefined') {
    for (let i = 0; i < trafficCars.length; i++) {
      const c = trafficCars[i];
      c.pos += c.dir * c.spd * dt;
      if (c.pos > 115) c.pos = -115;
      if (c.pos < -115) c.pos = 115;
      if (c.isSouth) {
        c.mesh.position.set(c.pos, 0, c.lane);
        c.mesh.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        c.mesh.position.set(c.lane, 0, c.pos);
        c.mesh.rotation.y = c.dir > 0 ? 0 : Math.PI;
      }
    }
  }

  // 4) Perritos de la entrada (Chilaquil, Mazapán, Solovino y Canela)
  if (!inOtherDim && typeof entranceDogs !== 'undefined') {
    for (let i = 0; i < entranceDogs.length; i++) {
      const d = entranceDogs[i];
      if (!d) continue;
      d.tail.rotation.z = Math.sin(elapsed * 10 + d.phase) * 0.5;
      d.mesh.position.y = Math.abs(Math.sin(elapsed * 3 + d.phase)) * 0.08;
      if (d.tag) d.tag.lookAt(camera.position);
    }
  }

  // 5) Partículas climáticas (Lluvia / Tormenta Eléctrica / Arena Sonora)
  if (!inOtherDim && typeof weatherMode !== 'undefined' && typeof weatherGeo !== 'undefined' && (weatherMode === 3 || weatherMode === 4)) {
    const arr = weatherGeo.attributes.position.array;
    for (let i = 0; i < weatherCount; i++) {
      if (weatherMode === 3) {
        arr[i * 3 + 1] -= 32 * dt;
        if (arr[i * 3 + 1] < 0) arr[i * 3 + 1] = 45;
      } else {
        arr[i * 3] += 24 * dt;
        if (arr[i * 3] > 90) arr[i * 3] = -90;
      }
    }
    weatherGeo.attributes.position.needsUpdate = true;
  }

  // 6) Bandera ondeante, Núcleo Cósmico, portales, antena, nubes y Kaiju
  if (typeof flagMesh !== 'undefined' && flagMesh) {
    const pa = flagMesh.geometry.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      pa.setZ(i, Math.sin(pa.getX(i) * 2.2 - elapsed * 5) * 0.16 * ((pa.getX(i) + 1.75) / 3.5));
    }
    pa.needsUpdate = true;
  }
  if (typeof cosmicCore !== 'undefined' && cosmicCore) {
    cosmicCore.rotation.y += dt * 2.5;
    cosmicCore.position.y = 10.2 + Math.sin(elapsed * 3) * 0.25;
  }
  if (typeof portalRing !== 'undefined' && portalRing) portalRing.rotation.z += dt * 3;
  if (typeof hellPortalCampus !== 'undefined' && hellPortalCampus) hellPortalCampus.rotation.z += dt * 2.4;
  if (typeof hellPortalReturn !== 'undefined' && hellPortalReturn) hellPortalReturn.rotation.z -= dt * 2.4;
  if (typeof dishAntenna !== 'undefined' && dishAntenna) dishAntenna.rotation.y += dt * 0.9;
  if (typeof clouds !== 'undefined') {
    for (let i = 0; i < clouds.length; i++) {
      clouds[i].position.x += 1.4 * dt;
      if (clouds[i].position.x > 165) clouds[i].position.x = -165;
    }
  }
  if (typeof kaijuAxolotl !== 'undefined' && kaijuAxolotl && kaijuAxolotl.visible) {
    kaijuAxolotl.rotation.y = Math.sin(elapsed * 2) * 0.5;
    kaijuAxolotl.position.y = Math.abs(Math.sin(elapsed * 4)) * 1.5;
  }

  // 7) Inframundo: lava viva, boletas, demonios alados y Señor Demonio
  if (typeof hellLavaMesh !== 'undefined' && hellLavaMesh) {
    hellLavaMesh.material.color.setHSL(0.035 + Math.sin(elapsed * 3.2) * 0.018, 1.0, 0.45);
  }
  if (typeof hellSouls !== 'undefined') {
    for (let i = 0; i < hellSouls.length; i++) {
      const s = hellSouls[i];
      if (!s.collected) {
        s.mesh.rotation.y += dt * 2.2;
        s.mesh.position.y = 1.5 + Math.sin(elapsed * 3.2) * 0.22;
        if (s.tag) s.tag.lookAt(camera.position);
      }
    }
  }
  hellSys.update(dt, enemyDt, elapsed);
  if (state.inHell) {
    hellImps.forEach(imp => {
      if (!imp.alive) return;
      if (imp.tag) imp.tag.lookAt(camera.position);
      const dx = player.pos.x - imp.pos.x;
      const dz = player.pos.z - imp.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 18) {
        imp.mesh.root.rotation.y = Math.atan2(dx, dz);
        if (d > 2.2) {
          imp.pos.x += (dx / d) * 4.6 * enemyDt;
          imp.pos.z += (dz / d) * 4.6 * enemyDt;
          imp.mesh.walkPhase += enemyDt * 8;
          const sw = Math.sin(imp.mesh.walkPhase) * 0.5;
          imp.mesh.leftLeg.rotation.x = sw;
          imp.mesh.rightLeg.rotation.x = -sw;
        }
        imp.atkCD -= enemyDt;
        if (imp.atkCD <= 0 && d < 2.7) {
          imp.atkCD = 1.45;
          damagePlayer(Math.round(14 * (typeof DIFFICULTY !== 'undefined' ? DIFFICULTY.enemyDmgMult : 1.35)), imp.pos);
        }
      }
      imp.mesh.root.position.copy(imp.pos);
    });

    if (hellDemon && hellDemon.alive) {
      if (hellDemon.tag) hellDemon.tag.lookAt(camera.position);
      const dx = player.pos.x - hellDemon.pos.x;
      const dz = player.pos.z - hellDemon.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 28) {
        hellDemon.mesh.root.rotation.y = Math.atan2(dx, dz);
        if (d > 3.2) {
          hellDemon.pos.x += (dx / d) * 5.6 * enemyDt;
          hellDemon.pos.z += (dz / d) * 5.6 * enemyDt;
          hellDemon.mesh.walkPhase += enemyDt * 7;
          const sw = Math.sin(hellDemon.mesh.walkPhase) * 0.5;
          hellDemon.mesh.leftLeg.rotation.x = sw;
          hellDemon.mesh.rightLeg.rotation.x = -sw;
        }
        hellDemon.timer -= enemyDt;
        if (hellDemon.timer <= 0) {
          hellDemon.timer = (hellDemon.phase || 1) >= 4 ? 1.15 : 1.42;
          if (d < 3.8) {
            damagePlayer(Math.round(24 * (typeof DIFFICULTY !== 'undefined' ? DIFFICULTY.enemyDmgMult : 1.35)), hellDemon.pos);
          } else {
            _stepTmpA.set(hellDemon.pos.x, hellDemon.pos.y + 2.5, hellDemon.pos.z);
            spawnEnemyProjectile(_stepTmpA, 19, 0xff5400, 16, 0.44, 0);
            spawnEnemyProjectile(_stepTmpA, 18, 0xff9f1c, 12, 0.34, 0.28);
            spawnEnemyProjectile(_stepTmpA, 18, 0xff9f1c, 12, 0.34, -0.28);
          }
        }
      }
      hellDemon.mesh.root.position.copy(hellDemon.pos);
    }
  }

  // 8) Cafetería en Caos (alumnos hipercafeinados)
  cafeZombies.forEach(z => {
    if (z.tag) z.tag.lookAt(camera.position);
    const dx = player.pos.x - z.pos.x;
    const dz = player.pos.z - z.pos.z;
    const d = Math.hypot(dx, dz);
    z.mesh.root.rotation.y = Math.atan2(dx, dz);
    if (d > 2.1) {
      moveWithSlide(z.pos, (dx / d) * 5.8 * enemyDt, (dz / d) * 5.8 * enemyDt, 0.45);
      z.mesh.walkPhase += enemyDt * 12;
      const sw = Math.sin(z.mesh.walkPhase) * 0.65;
      z.mesh.leftLeg.rotation.x = sw;
      z.mesh.rightLeg.rotation.x = -sw;
      z.mesh.leftArm.rotation.x = -1.6;
      z.mesh.rightArm.rotation.x = -1.6;
    }
    z.atkCD -= enemyDt;
    if (d < 2.5 && z.atkCD <= 0) {
      z.atkCD = 1.3;
      damagePlayer(13, z.pos);
    }
    z.mesh.root.position.copy(z.pos);
  });

  // 9) Voleibol 2v2 en vivo
  if (typeof volleyState !== 'undefined' && volleyState && !inOtherDim) {
    if (volleyCooldown > 0) volleyCooldown -= dt;
    volleyState.t += dt;
    const fromP = volleyState.players[volleyState.fromIdx];
    const toP = volleyState.players[volleyState.toIdx];
    const u = Math.min(1, volleyState.t / volleyState.dur);
    _stepTmpA.set(fromP.pos.x, fromP.pos.y + 1.7, fromP.pos.z);
    _stepTmpB.set(toP.pos.x, toP.pos.y + 1.7, toP.pos.z);
    volleyState.ball.position.lerpVectors(_stepTmpA, _stepTmpB, u);
    volleyState.ball.position.y += Math.sin(u * Math.PI) * volleyState.arcH;
    volleyState.ball.rotation.x += dt * 7;
    if (u >= 1) {
      toP.velY = 5.6;
      toP.bumpTimer = 0.28;
      volleyState.fromIdx = volleyState.toIdx;
      volleyState.toIdx = (toP.side < 0 ? [2, 3] : [0, 1])[Math.floor(Math.random() * 2)];
      volleyState.t = 0;
      volleyState.arcH = 2.7 + Math.random() * 1.1;
    }
    volleyState.players.forEach((vp, idx) => {
      vp.pos.y += vp.velY * dt;
      vp.velY -= 18 * dt;
      if (vp.pos.y <= 0) { vp.pos.y = 0; vp.velY = 0; }
      vp.pos.z = vp.baseZ + Math.sin(elapsed * 2.2 + idx) * 1.3;
      vp.mesh.root.position.copy(vp.pos);
      if (vp.bumpTimer > 0) {
        vp.bumpTimer -= dt;
        vp.mesh.leftArm.rotation.x = -2.1;
        vp.mesh.rightArm.rotation.x = -2.1;
      } else {
        vp.mesh.leftArm.rotation.x = Math.sin(elapsed * 4 + idx) * 0.2;
        vp.mesh.rightArm.rotation.x = -Math.sin(elapsed * 4 + idx) * 0.2;
      }
    });
  }

  // 10) Firulais (solo sigue en exteriores de Hermosillo)
  if (typeof firulais !== 'undefined' && firulais) {
    if (firulais.petCooldown > 0) firulais.petCooldown -= dt;
    firulais.tail.rotation.z = Math.sin(elapsed * (firulais.following ? 14 : 7)) * 0.45;
    if (firulais.tag) firulais.tag.lookAt(camera.position);
    firulais.mesh.visible = !inOtherDim;
    if (firulais.following && !inOtherDim && !state.inCar) {
      const dx = player.pos.x - firulais.pos.x;
      const dz = player.pos.z - firulais.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 2.6) {
        moveWithSlide(firulais.pos, (dx / d) * 6.4 * dt, (dz / d) * 6.4 * dt, 0.35);
        firulais.pos.y = getFloorHeight(firulais.pos.x, firulais.pos.z, firulais.pos.y);
        firulais.mesh.rotation.y = Math.atan2(dx, dz);
      }
      firulais.mesh.position.copy(firulais.pos);
    }
  }
}

// ==================== 43. MISIONES, URGENCIAS, PREFECTO, QTE Y ACTUALIZACIÓN DE JEFES ====================
function updateMissionTimersStep(dt, enemyDt, elapsed) {
  const inOtherDim = !!(state.inHell || state.inMoon || state.inMoleTunnel);

  // 1) Operación Mochila
  if (state.backpackOpActive) {
    state.backpackOpTimer -= dt;
    const bpTimer = document.getElementById('bp-op-timer');
    const bpHud = document.getElementById('backpack-op-hud');
    if (bpTimer) bpTimer.textContent = `${Math.max(0, state.backpackOpTimer).toFixed(1)}s`;
    if (bpHud) bpHud.classList.toggle('is-urgent', state.backpackOpTimer <= 12);
    suspectQueue.forEach(s => { if (s.tag && !s.checked) s.tag.lookAt(camera.position); });

    if (state.backpackOpMode === 'sneak' && player.pos.z < 64 && player.pos.distanceTo(backpackArchPos) < 16) {
      state.backpackOpActive = false;
      if (bpHud) bpHud.classList.remove('active', 'is-urgent');
      const cash = Math.round(200 * (window.U10 && window.U10.talents ? window.U10.talents.getMoneyMultiplier() : 1));
      state.money += cash;
      state.rep += 25;
      gainXP(85);
      updateHUD();
      audio.setMode('chill');
      audio.playFanfare();
      showToast(`🕶️ ¡Cruzaste el filtro de Moto Moto sin ser detectado! +$${cash} y +25 Rep`, '#06d6a0');
    } else if (state.backpackOpTimer <= 0) {
      state.backpackOpActive = false;
      if (bpHud) bpHud.classList.remove('active', 'is-urgent');
      suspectQueue.forEach(s => scene.remove(s.mesh.root));
      suspectQueue = [];
      audio.setMode('chill');
      showToast('⏱️ Terminó el turno de Operación Mochila.', '#f77f00');
    }
  }

  // 2) Persecución Examen Sorpresa (Profe Benavides)
  if (benavidesChase.active) {
    benavidesChase.timer -= dt;
    const tcEl = document.getElementById('tc-timer');
    if (tcEl) tcEl.textContent = `${Math.max(0, benavidesChase.timer).toFixed(1)}s`;
    const dx = player.pos.x - benavidesChase.pos.x;
    const dz = player.pos.z - benavidesChase.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > 2.2) {
      moveWithSlide(benavidesChase.pos, (dx / d) * 6.8 * enemyDt, (dz / d) * 6.8 * enemyDt, 0.5);
      if (benavidesChase.mesh) {
        benavidesChase.mesh.root.position.copy(benavidesChase.pos);
        benavidesChase.mesh.root.rotation.y = Math.atan2(dx, dz);
      }
    }
    benavidesChase.throwCD -= enemyDt;
    if (benavidesChase.throwCD <= 0) {
      benavidesChase.throwCD = 1.45;
      _stepTmpA.set(benavidesChase.pos.x, benavidesChase.pos.y + 1.6, benavidesChase.pos.z);
      spawnEnemyProjectile(_stepTmpA, 19, 0xfff8ec, 14, 0.42);
    }
    if (d < 2.2) damagePlayer(18, benavidesChase.pos);
    if (benavidesChase.timer <= 0) {
      benavidesChase.active = false;
      state.benavidesEscapeDone = true;
      if (teacherChaseHudEl) teacherChaseHudEl.style.display = 'none';
      if (benavidesChase.mesh) benavidesChase.mesh.root.position.set(-32, 0, -30);
      const cash = Math.round(240 * (window.U10 && window.U10.talents ? window.U10.talents.getMoneyMultiplier() : 1));
      state.money += cash;
      state.rep += 25;
      gainXP(95);
      audio.setMode('chill');
      audio.playFanfare();
      updateHUD();
      showToast(`🏆 ¡ESCAPASTE DEL EXAMEN SORPRESA DE BENAVIDES! +$${cash} y +25 Rep`, '#06d6a0');
    }
  }

  // 3) Decay del combo arcade
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      const cp = document.getElementById('combo-pill');
      if (cp) cp.classList.remove('active');
    }
  }

  // 4) Carrera por la Paz (Ajolote Rosa)
  if (state.raceActive && raceRingMesh) {
    state.raceTimer -= dt;
    raceRingMesh.rotation.y += dt * 3.2;
    const rt = document.getElementById('race-timer');
    const rHud = document.getElementById('race-hud');
    if (rt) rt.textContent = `${Math.max(0, state.raceTimer).toFixed(1)}s`;
    if (rHud) rHud.classList.toggle('is-urgent', state.raceTimer <= 10);
    if (player.pos.distanceTo(raceRingMesh.position) < 3.0) {
      state.raceIdx++;
      audio.playCheckpoint();
      spawnParticles(raceRingMesh.position.clone(), 16, 0xff4d8d, 5, 4, 0.5, 0.18);
      if (state.raceIdx >= RACE_COORDS.length) {
        stopPeaceRace(true);
      } else {
        const [nx, nz] = RACE_COORDS[state.raceIdx];
        raceRingMesh.position.set(nx, 2.2, nz);
        const rs = document.getElementById('race-status');
        if (rs) rs.textContent = `Aros cruzados: ${state.raceIdx} / 10 — ¡Sigue así!`;
      }
    } else if (state.raceTimer <= 0) {
      stopPeaceRace(false);
    }
  }

  // 5) Emergencia Sabotaje en Lab 102 (Acto II)
  if (state.explosionActive) {
    state.explosionTimer -= dt;
    const emT = document.getElementById('em-timer');
    const emHud = document.getElementById('emergency-hud');
    if (emT) emT.textContent = `${Math.max(0, state.explosionTimer).toFixed(1)}s`;
    if (emHud) emHud.classList.toggle('is-urgent', state.explosionTimer <= 15);
    victims.forEach(v => {
      if (v.tag) v.tag.lookAt(camera.position);
      if (v.following && !v.rescued) {
        const dx = player.pos.x - v.pos.x;
        const dz = player.pos.z - v.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 2.0) {
          v.pos.x += (dx / d) * 7.2 * dt;
          v.pos.z += (dz / d) * 7.2 * dt;
          v.mesh.root.position.copy(v.pos);
        }
        if (Math.hypot(v.pos.x - 2, v.pos.z - 14) < 8.0) {
          v.rescued = true;
          v.following = false;
          state.rescuedCount++;
          const es = document.getElementById('em-status');
          if (es) es.textContent = `Rescatados: ${state.rescuedCount} / 3 — Llévalos bajo el Gran Domo`;
          audio.playFanfare();
          showToast(`✅ ¡Rescatado (${state.rescuedCount}/3)!`, '#06d6a0');
        }
      }
    });
    if (state.rescuedCount >= 3 || state.explosionTimer <= 0) {
      state.explosionActive = false;
      state.explosionDone = true;
      if (emHud) emHud.classList.remove('active', 'is-urgent');
      audio.setMode('chill');
      if (state.rescuedCount >= 3) {
        const cash = Math.round(350 * (window.U10 && window.U10.talents ? window.U10.talents.getMoneyMultiplier() : 1));
        state.money += cash;
        state.rep += 40;
        gainXP(120);
        saveBridge.markDirty();
        updateHUD();
        notifyRewardBurst(`🆘 ¡RESCATE LAB 102! +$${cash}`);
        showToast(`🏆 ¡RESCATE COMPLETADO! +$${cash} y +40 Rep`, '#06d6a0');
      } else {
        showToast('⏱️ Los bomberos terminaron de apagar el incendio.', '#f77f00');
      }
    }
  }

  // 6) Prefecto Moto Moto (patrulla, sospecha y estado crítico > 70%)
  if (prefecto && !inOtherDim) {
    prefecto.mesh.root.visible = true;
    const wp = prefecto.wps[prefecto.wpIdx];
    const dx = wp.x - prefecto.pos.x;
    const dz = wp.z - prefecto.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.2) prefecto.wpIdx = (prefecto.wpIdx + 1) % prefecto.wps.length;
    else {
      prefecto.pos.x += (dx / d) * 4.8 * enemyDt;
      prefecto.pos.z += (dz / d) * 4.8 * enemyDt;
      prefecto.rotY = Math.atan2(dx, dz);
    }
    prefecto.mesh.root.position.copy(prefecto.pos);
    prefecto.mesh.root.rotation.y = prefecto.rotY;

    const toPx = player.pos.x - prefecto.pos.x;
    const toPz = player.pos.z - prefecto.pos.z;
    const toPLen = Math.hypot(toPx, toPz);
    const fwdX = Math.sin(prefecto.rotY);
    const fwdZ = Math.cos(prefecto.rotY);
    const dot = toPLen > 0.01 ? ((toPx / toPLen) * fwdX + (toPz / toPLen) * fwdZ) : 0;
    const sightRange = (typeof weatherMode !== 'undefined' && (weatherMode === 1 || weatherMode === 2)) ? 10.6 : 12.8;
    const inCone = !state.inCar
      && (state.cargo > 0 || (state.backpackOpActive && state.backpackOpMode === 'sneak'))
      && toPLen < sightRange
      && dot > 0.68;

    if (inCone) {
      const mult = (state.charId === 2 ? 0.68 : 1.0)
        * (state.doubleBag ? 0.55 : 1.0)
        * (typeof DIFFICULTY !== 'undefined' ? DIFFICULTY.prefectoSuspRate : 1.25);
      prefecto.susp = Math.min(100, prefecto.susp + 58 * mult * enemyDt);
      audio.setMode('alert');
    } else {
      prefecto.susp = Math.max(0, prefecto.susp - 25 * dt);
      if (prefecto.susp === 0 && audio.mode === 'alert' && !state.carChaseActive && !benavidesChase.active) {
        audio.setMode('chill');
      }
    }

    const sw = document.getElementById('suspicion-bar-wrap');
    const sf = document.getElementById('susp-fill');
    const sp = document.getElementById('susp-pct');
    if (sw) {
      sw.classList.toggle('active', prefecto.susp > 1);
      sw.classList.toggle('is-critical', prefecto.susp >= 70);
    }
    if (sf) sf.style.width = `${prefecto.susp}%`;
    if (sp) sp.textContent = `${Math.round(prefecto.susp)}%`;

    if (prefecto.susp >= 100) {
      prefecto.susp = 0;
      state.cargo = 0;
      state.money = Math.max(0, state.money - 90);
      audio.setMode('chill');
      updateHUD();
      showToast('🚨 ¡Moto Moto te decomisó la mercancía y te multó con -$90!', '#ef476f');
    }
  } else if (prefecto) {
    prefecto.mesh.root.visible = false;
  }

  // 7) Proyección 3D del Círculo Crítico QTE sobre los 8 jefes
  const activeDemon = state.inHell && hellDemon && hellDemon.alive && player.pos.distanceTo(hellDemon.pos) < 22;
  const activeElectro = typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active;
  const activeMoon = state.inMoon && window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active;
  const activeMole = state.inMoleTunnel && window.U10 && window.U10.moleTunnel && window.U10.moleTunnel.boss && window.U10.moleTunnel.boss.active && !window.U10.moleTunnel.boss.burrowed;

  if ((bully && bully.active) || (hulkBoss && hulkBoss.active) || activeElectro || (psychoAlonso && psychoAlonso.active) || state.ufoActive || activeDemon || activeMoon || activeMole) {
    qte.cooldown -= dt;
    if (qte.cooldown <= 0 && !qte.active) {
      qte.cooldown = 4.6;
      const tgt = activeMoon ? window.U10.moon.boss
        : (activeMole ? window.U10.moleTunnel.boss
          : ((bully && bully.active) ? bully
            : ((hulkBoss && hulkBoss.active) ? hulkBoss
              : (activeElectro ? electroBoss
                : ((psychoAlonso && psychoAlonso.active) ? psychoAlonso
                  : (state.ufoActive ? ufoBoss : hellDemon))))));
      triggerQTE(tgt);
    }
  }

  if (qte.active && qte.targetEntity) {
    qte.timer -= dt;
    const baseP = qte.targetEntity.pos || qte.targetEntity.position;
    const yOff = state.ufoActive || activeMoon ? 0.5 : (hulkBoss && hulkBoss.active ? 3.2 : (activeDemon ? 3.5 : 2.1));
    _stepTmpA.set(baseP.x, baseP.y + yOff, baseP.z).project(camera);
    const qEl = document.getElementById('qte-overlay');
    const qRing = document.getElementById('qte-ring');
    if (qEl) {
      if (_stepTmpA.z > 1 || _stepTmpA.z < -1) qEl.style.display = 'none';
      else {
        qEl.style.display = 'flex';
        qEl.style.left = `${(_stepTmpA.x * 0.5 + 0.5) * window.innerWidth}px`;
        qEl.style.top = `${(-_stepTmpA.y * 0.5 + 0.5) * window.innerHeight}px`;
        if (qRing) qRing.style.transform = `scale(${0.52 + (qte.timer / Math.max(0.05, qte.maxTime)) * 0.68})`;
      }
    }
    if (qte.timer <= 0) resolveQTE(false);
  }

  // 8) IA de Fer (Acto I)
  if (bully && bully.active) {
    const dx = player.pos.x - bully.pos.x;
    const dz = player.pos.z - bully.pos.z;
    const d = Math.hypot(dx, dz);
    bully.mesh.root.rotation.y = Math.atan2(dx, dz);
    const bSpd = (bully.enraged ? 7.0 : 5.8) * (typeof DIFFICULTY !== 'undefined' ? DIFFICULTY.enemySpdMult : 1.15);
    if (d > 2.3) {
      moveWithSlide(bully.pos, (dx / d) * bSpd * enemyDt, (dz / d) * bSpd * enemyDt, 0.6);
      bully.mesh.walkPhase += enemyDt * 9;
      const sw = Math.sin(bully.mesh.walkPhase) * 0.55;
      bully.mesh.leftLeg.rotation.x = sw;
      bully.mesh.rightLeg.rotation.x = -sw;
    }
    bully.timer -= enemyDt;
    if (bully.timer <= 0) {
      bully.timer = bully.enraged ? 1.12 : 1.44;
      if (d < 3.0) {
        damagePlayer(Math.round((bully.enraged ? 24 : 18) * (typeof DIFFICULTY !== 'undefined' ? DIFFICULTY.enemyDmgMult : 1.35)), bully.pos);
      } else if (bully.enraged && d < 12) {
        audio.playShockwave();
        spawnShockwave3D(bully.pos, 0xff5400, 11, 0.45);
        setTelegraphText('💥 ¡ONDA DE FER! SALTA CON ESPACIO', false, 900);
        if (player.pos.y < 0.8 && player.dashTimer <= 0) {
          damagePlayer(Math.round(18 * (typeof DIFFICULTY !== 'undefined' ? DIFFICULTY.enemyDmgMult : 1.35)), bully.pos);
        }
      } else {
        _stepTmpA.set(bully.pos.x, bully.pos.y + 1.8, bully.pos.z);
        spawnEnemyProjectile(_stepTmpA, 21, 0xff6b2b, 14, 0.36);
      }
    }
    bully.mesh.root.position.copy(bully.pos);
  }

  // 9) Resto de Jefes (Hulk, Electro Mateo, El Calaca, Alonso Psicópata, Slimes, OVNI)
  updateHulkEpicBoss(dt, enemyDt, elapsed);
  if (typeof updateElectroMateoBoss === 'function') updateElectroMateoBoss(dt, enemyDt, elapsed);
  updateSansBoss(dt, enemyDt, elapsed);
  updatePsychoAlonso(dt, enemyDt, elapsed);

  gammaMinions.forEach(m => {
    const dx = player.pos.x - m.pos.x;
    const dz = player.pos.z - m.pos.z;
    const d = Math.hypot(dx, dz);
    m.mesh.rotation.y += dt * 3;
    if (d > 1.5) {
      m.pos.x += (dx / d) * 5.0 * enemyDt;
      m.pos.z += (dz / d) * 5.0 * enemyDt;
    }
    m.mesh.position.set(m.pos.x, 0.65 + Math.abs(Math.sin(elapsed * 6)) * 0.45, m.pos.z);
    m.atkCD -= enemyDt;
    if (d < 1.9 && m.atkCD <= 0) {
      m.atkCD = 1.4;
      damagePlayer(14, m.pos);
    }
  });

  if (state.ufoActive && ufoBoss) {
    ufoBoss.position.x = 2 + Math.sin(elapsed * 0.95) * 18;
    ufoBoss.position.z = 14 + Math.cos(elapsed * 0.75) * 14;
    ufoBoss.rotation.y += enemyDt * 2.5;
    if (ufoShieldMesh && ufoShieldMesh.visible) ufoShieldMesh.rotation.y -= enemyDt * 1.8;
    if (Math.random() < (state.ufoPhase === 2 ? 0.042 : 0.028)) {
      _stepTmpA.set(ufoBoss.position.x, ufoBoss.position.y - 1.5, ufoBoss.position.z);
      spawnEnemyProjectile(_stepTmpA, 20, 0xff4d8d, 15);
    }
    ufoDrones.forEach(d => {
      d.angle += enemyDt * 1.5;
      d.mesh.position.set(
        ufoBoss.position.x + Math.cos(d.angle) * 12,
        ufoBoss.position.y - 4 + Math.sin(elapsed * 3 + d.angle) * 1.5,
        ufoBoss.position.z + Math.sin(d.angle) * 12
      );
      d.mesh.lookAt(player.pos);
      d.fireTimer -= enemyDt;
      if (d.fireTimer <= 0) {
        d.fireTimer = 2.0;
        spawnEnemyProjectile(d.mesh.position.clone(), 18, 0x4cc9f0, 12);
      }
    });
  }
}

// ==================== 44. BALÓN BÁSQUETBOL, PROYECTILES, NEAR-MISS Y PARTÍCULAS ====================
function updateProjectilesStep(dt, enemyDt, projDt = enemyDt) {
  // 1) Balón 3D de Básquetbol
  if (activeBall) {
    activeBall.t += dt;
    const u = Math.min(1, activeBall.t / activeBall.dur);
    activeBall.mesh.position.lerpVectors(activeBall.start, activeBall.target, u);
    activeBall.mesh.position.y += Math.sin(u * Math.PI) * 3.8;
    activeBall.mesh.rotation.x += dt * 9;
    if (u >= 1 && !activeBall.resolved) {
      activeBall.resolved = true;
      if (activeBall.scored) {
        state.baskets++;
        const cash = Math.round(15 * (window.U10 && window.U10.talents ? window.U10.talents.getMoneyMultiplier() : 1));
        state.money += cash;
        state.rep += 2;
        gainXP(18);
        audio.playMoney();
        spawnParticles(activeBall.target, 14, 0xffd166, 4, 3, 0.55, 0.16);
        spawnFloatingNum(activeBall.target.clone(), '¡CANASTA! 🏀', '#f77f00');
        showToast(`🏀 ¡Canasta! Van ${state.baskets}. +$${cash}`, '#f77f00');
        if (state.baskets === 10) {
          state.money += 150;
          updateHUD();
          unlockEgg('hoops', 'As de las Canchas', '¡10 canastas de triple! +$150.');
        }
      } else {
        audio.playWrong();
        spawnParticles(activeBall.target, 6, 0xadb5bd, 3, 2, 0.35, 0.12);
        spawnFloatingNum(activeBall.target.clone(), 'Rebote...', '#cbd5e1');
      }
      setTimeout(() => {
        if (activeBall) { scene.remove(activeBall.mesh); activeBall = null; }
      }, 260);
    }
  }

  // 2) Proyectiles del jugador y aliados (incluye disparo a barriles gamma de Hulk)
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    pr.life -= dt;
    pr.mesh.position.addScaledVector(pr.vel, dt);
    const pPos = pr.mesh.position;
    let hit = false;
    let isCritHit = false;

    if (bully && bully.active && Math.hypot(pPos.x - bully.pos.x, pPos.z - bully.pos.z) < 2.1 && Math.abs(pPos.y - (bully.pos.y + 1.3)) < 2.1) {
      addCombo();
      damageBully(pr.dmg);
      hit = true;
    }

    if (!hit && hulkBoss && hulkBoss.active) {
      for (let bi = 0; bi < hulkArenaProps.length; bi++) {
        const bp = hulkArenaProps[bi];
        if (bp.intact && bp.type === 'barrel' && pPos.distanceTo(_stepTmpA.set(bp.pos.x, bp.pos.y + 0.9, bp.pos.z)) < 1.5) {
          shatterArenaProp(bp, true);
          isCritHit = true;
          hit = true;
          break;
        }
      }
      if (!hit && pPos.distanceTo(_stepTmpA.set(hulkBoss.pos.x, hulkBoss.pos.y + 2.0, hulkBoss.pos.z)) < 2.8) {
        addCombo();
        damageHulk(pr.dmg);
        hit = true;
      }
    }

    if (!hit && typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
      for (let gi = 0; gi < electroGenerators.length; gi++) {
        const g = electroGenerators[gi];
        if (g.alive && pPos.distanceTo(_stepTmpA.set(g.pos.x, g.pos.y + 2.5, g.pos.z)) < 2.3) {
          addCombo(44, '⚡ GENERADOR');
          damageElectroGenerator(gi, pr.dmg);
          hit = true;
          isCritHit = true;
          break;
        }
      }
      if (!hit) {
        for (let oi = electroOrbs.length - 1; oi >= 0; oi--) {
          if (pPos.distanceTo(electroOrbs[oi].pos) < 1.6) {
            electroOrbs[oi].hp -= pr.dmg;
            hit = true;
            break;
          }
        }
      }
      if (!hit && pPos.distanceTo(_stepTmpA.set(electroBoss.pos.x, electroBoss.pos.y + 1.6, electroBoss.pos.z)) < 2.5) {
        addCombo(42, '⚡ IMPACTO');
        damageElectroMateo(pr.dmg);
        hit = true;
      }
    }

    if (!hit && sansBoss && sansBoss.active && pPos.distanceTo(_stepTmpA.set(sansBoss.pos.x, sansBoss.pos.y + 1.3, sansBoss.pos.z)) < 2.2) {
      addCombo();
      tryHitSans(pr.dmg);
      hit = true;
    }

    if (!hit && psychoAlonso && psychoAlonso.active && pPos.distanceTo(_stepTmpA.set(psychoAlonso.pos.x, psychoAlonso.pos.y + 1.3, psychoAlonso.pos.z)) < 2.2) {
      addCombo();
      damagePsychoAlonso(pr.dmg);
      hit = true;
    }

    if (!hit) {
      for (let ci = psychoClones.length - 1; ci >= 0; ci--) {
        if (pPos.distanceTo(_stepTmpA.set(psychoClones[ci].pos.x, psychoClones[ci].pos.y + 1.2, psychoClones[ci].pos.z)) < 1.8) {
          psychoClones[ci].hp -= pr.dmg;
          spawnFloatingNum(psychoClones[ci].pos.clone().add(new THREE.Vector3(0, 2, 0)), `-${pr.dmg}`, '#00f5ff');
          hit = true;
          break;
        }
      }
    }

    if (!hit) {
      for (let mi = gammaMinions.length - 1; mi >= 0; mi--) {
        if (pPos.distanceTo(gammaMinions[mi].pos) < 1.6) {
          addCombo();
          damageGammaMinion(mi, pr.dmg);
          hit = true;
          break;
        }
      }
    }

    if (!hit) {
      for (let zi = cafeZombies.length - 1; zi >= 0; zi--) {
        if (pPos.distanceTo(_stepTmpA.set(cafeZombies[zi].pos.x, cafeZombies[zi].pos.y + 1.2, cafeZombies[zi].pos.z)) < 1.8) {
          addCombo();
          damageCafeZombie(zi, pr.dmg);
          hit = true;
          break;
        }
      }
    }

    if (!hit && state.inHell) {
      for (let ii = 0; ii < hellImps.length; ii++) {
        if (hellImps[ii].alive && pPos.distanceTo(_stepTmpA.set(hellImps[ii].pos.x, hellImps[ii].pos.y + 1.2, hellImps[ii].pos.z)) < 1.9) {
          addCombo();
          damageHellImp(ii, pr.dmg);
          hit = true;
          break;
        }
      }
      if (!hit && hellDemon && hellDemon.alive && pPos.distanceTo(_stepTmpA.set(hellDemon.pos.x, hellDemon.pos.y + 2.2, hellDemon.pos.z)) < 3.0) {
        addCombo();
        damageHellDemon(pr.dmg);
        hit = true;
      }
    }

    if (!hit && state.ufoActive) {
      for (let di = ufoDrones.length - 1; di >= 0; di--) {
        if (pPos.distanceTo(ufoDrones[di].mesh.position) < 2.2) {
          damageDrone(di, pr.dmg);
          hit = true;
          break;
        }
      }
      if (!hit && pPos.distanceTo(ufoBoss.position) < 8.5) {
        addCombo();
        damageUfo(pr.dmg);
        hit = true;
      }
    }

    if (hit || pr.life <= 0) {
      if (hit) {
        const ui = getUI();
        if (ui && typeof ui.triggerHitMarker === 'function') ui.triggerHitMarker(isCritHit || pr.explosive);
        if (pr.explosive) {
          audio.playExplosion();
          spawnShockwave3D(pPos, 0xe63946, 5.2, 0.35);
          spawnParticles(pPos, 18, 0xe63946, 6, 5, 0.6, 0.25);
        }
      }
      releaseProjectileMesh(pr.mesh);
      projectiles.splice(i, 1);
    }
  }

  // 3) Proyectiles enemigos (reflejo Escudo N, near-miss y dirección exacta de daño)
  const ui = getUI();
  for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
    const ep = enemyProjectiles[i];
    ep.life -= projDt;
    const playerTarget = _stepTmpA.set(player.pos.x, player.pos.y + 1.0, player.pos.z);
    _stepTmpB.copy(ep.mesh.position); // posición previa
    ep.mesh.position.addScaledVector(ep.vel, projDt);

    const playerDistance = ep.mesh.position.distanceTo(playerTarget);
    if (playerDistance < 1.5) {
      if (state.shieldAuraTimer > 0) {
        ep.vel.negate().multiplyScalar(1.35);
        projectiles.push({ mesh: ep.mesh, vel: ep.vel, dmg: 78, explosive: false, life: 2.0 });
        enemyProjectiles.splice(i, 1);
        audio.playBlaster();
        styleSys.add(75, '🛡️ REFLEJADO');
        const bossKey = getActiveBossPostureKey();
        if (bossKey) postureSys.add(16, bossKey);
        spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), '🛡️ ¡REFLEJADO!', '#4cc9f0');
        continue;
      }
      damagePlayer(ep.dmg, ep.origin || _stepTmpB);
      spawnParticles(ep.mesh.position, 10, 0xff4d8d, 4, 3, 0.4, 0.16);
      releaseProjectileMesh(ep.mesh);
      enemyProjectiles.splice(i, 1);
      continue;
    }

    // Near-Miss (adrenalina + estilo cuando un disparo pasa rozándote)
    _stepTmpC.copy(ep.mesh.position).sub(_stepTmpB);
    const segLenSq = _stepTmpC.lengthSq();
    if (!ep.nearMissAwarded && player.invuln <= 0 && state.shieldAuraTimer <= 0 && segLenSq > 0.000001) {
      const along = THREE.MathUtils.clamp(_stepTmpA.clone().sub(_stepTmpB).dot(_stepTmpC) / segLenSq, 0, 1);
      const closestDist = _stepTmpB.addScaledVector(_stepTmpC, along).distanceTo(playerTarget);
      if (closestDist >= 1.5 && closestDist < 3.2) {
        ep.nearMissAwarded = true;
        if (ui && typeof ui.triggerNearMiss === 'function') ui.triggerNearMiss();
        styleSys.add(24, '⚡ CASI IMPACTO');
        spawnFloatingNum(player.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), '⚡ ¡POR POCO!', '#4cc9f0');
      }
    }

    if (ep.life <= 0 || ep.mesh.position.y < 0.15) {
      releaseProjectileMesh(ep.mesh);
      enemyProjectiles.splice(i, 1);
    }
  }

  // 4) Pool de partículas 3D
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.vel.y -= 9.5 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.scale.setScalar(Math.max(0.01, p.size * (p.life / p.maxLife)));
    if (p.life <= 0) {
      scene.remove(p.mesh);
      p.mesh.visible = false;
      particles.splice(i, 1);
      if (particlePool.length < 520) particlePool.push(p.mesh);
      else if (p.mesh.material && p.mesh.material.dispose) p.mesh.material.dispose();
    }
  }
}

// ==================== 45. LOCOMOCIÓN DEL JUGADOR, BUFFERS, ANIMACIONES Y ZONA ====================
function updatePlayerLocomotion(dt, elapsed, floorH) {
  let mx = 0;
  let mz = 0;
  if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
  if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
  if (Math.abs(joyVec.x) > 0.05 || Math.abs(joyVec.y) > 0.05) {
    mx = joyVec.x;
    mz = joyVec.y;
  }

  if (state.inCar && playerCar) {
    updateCarPhysics(dt, mx, mz, elapsed);
    return;
  }

  if (jumpBuffer > 0) jumpBuffer -= dt;
  if (dashBuffer > 0) dashBuffer -= dt;
  if (atkBuffer > 0) atkBuffer -= dt;
  if (player.invuln > 0) player.invuln -= dt;
  if (player.panicTimer > 0) player.panicTimer -= dt;
  if (player.energyDrinkTimer > 0) player.energyDrinkTimer -= dt;
  if (player.hurtTimer > 0) player.hurtTimer -= dt;
  if (player.shootRecoil > 0) player.shootRecoil = Math.max(0, player.shootRecoil - dt * 5);
  if (player.celebrateTimer > 0) player.celebrateTimer -= dt;
  if (player.atkResetTimer > 0) {
    player.atkResetTimer -= dt;
    if (player.atkResetTimer <= 0) player.atkComboStep = 0;
  }
  if (shimuurTauntCooldown > 0) shimuurTauntCooldown -= dt;

  if (state.charId === 1 && !state.inHell && !state.inMoon && !state.inMoleTunnel && shimuurTauntCooldown <= 0 && player.pos.distanceTo(new THREE.Vector3(-46, 0, 58)) < 6.0) {
    shimuurTauntCooldown = 9.0;
    showToast("😤 Shimuur: '¡Ahí va el lonchero de Alonso! ¡Rétame si te atreves!'", '#ff4d8d');
  }

  const agiRank = (window.U10 && window.U10.talents) ? window.U10.talents.getRank('agility') : 0;
  player.dashEnergy = Math.min(100, player.dashEnergy + (state.derekBugFixed ? 34 : 26) * (1 + agiRank * 0.08) * dt);

  const blockedInput = isDialogueOpen || isAnyOverlayOpen();
  if (!blockedInput) {
    if (dashBuffer > 0 && player.dashEnergy >= 24 && player.dashTimer <= 0) triggerDash();
    if (atkBuffer > 0 && player.atkTimer <= 0) { atkBuffer = 0; fireWeapon(); }
  }

  const spdMult = (player.energyDrinkTimer > 0 ? 1.5 : 1)
    * (player.panicTimer > 0 ? 1.45 : 1)
    * (state.superPower ? 1.25 : 1)
    * (state.skateboardOn ? 1.72 : 1)
    * (1 + agiRank * 0.07);
  const baseSpd = 9.0 * spdMult;
  let tVX = 0;
  let tVZ = 0;
  const moving = !blockedInput && Math.hypot(mx, mz) > 0.05;

  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    tVX = Math.sin(player.rotY) * baseSpd * 2.35;
    tVZ = Math.cos(player.rotY) * baseSpd * 2.35;
  } else if (moving) {
    const l = Math.hypot(mx, mz);
    const nx = mx / Math.max(1, l);
    const nz = mz / Math.max(1, l);
    const sY = Math.sin(camYaw);
    const cY = Math.cos(camYaw);
    const wdx = nx * cY + nz * sY;
    const wdz = -nx * sY + nz * cY;
    tVX = wdx * baseSpd;
    tVZ = wdz * baseSpd;
    const tRot = Math.atan2(wdx, wdz);
    let diff = tRot - player.rotY;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    player.rotY += diff * Math.min(1, (state.skateboardOn ? 12 : 18) * dt);
  }

  const accelLerp = state.skateboardOn ? (moving ? 9.5 : 2.8) : 20;
  player.velX += (tVX - player.velX) * Math.min(1, accelLerp * dt);
  player.velZ += (tVZ - player.velZ) * Math.min(1, accelLerp * dt);
  moveWithSlide(player.pos, player.velX * dt * 0.5, player.velZ * dt * 0.5, 0.46);
  moveWithSlide(player.pos, player.velX * dt * 0.5, player.velZ * dt * 0.5, 0.46);

  const isFlying = state.superPower && keys['Space'] && !player.onGround && !state.skateboardOn && !blockedInput;
  if (isFlying) {
    player.velY = Math.min(6.5, player.velY + 34 * dt);
    if (Math.random() < 0.4) spawnParticles(player.pos, 1, 0xffd166, 2, -1, 0.35, 0.16);
  }

  const fallSpeedBeforeLanding = player.velY;
  player.velY -= 22 * dt;
  player.pos.y += player.velY * dt;

  if (state.inHell && player.pos.y <= -0.15) {
    damagePlayer(25);
    player.pos.set(240, 0.5, 22);
    player.velY = 0;
    showToast('🌋 ¡Caíste en la lava del Inframundo! -25 HP', '#ff5400');
  } else if (player.pos.y <= floorH) {
    if (!player.onGround && fallSpeedBeforeLanding < -3) {
      player.squashY = Math.max(0.68, 1 - Math.min(0.32, -fallSpeedBeforeLanding * 0.03));
      spawnParticles(player.pos.clone(), 5, 0xffffff, 2.5, 1.2, 0.3, 0.1);
      if (player._pendingAirSlam) {
        player._pendingAirSlam = false;
        shakeTimer = 0.34;
        audio.playShockwave();
        spawnShockwave3D(player.pos, 0xffd166, 8.2, 0.42);
        spawnPhysicalDebris(player.pos.clone(), 7, 0xffd166, 7, 6, 0.22, 0.9);
        hitNearbyEnemiesAoE(player.pos, 8.0, Math.round(82 * getDmgMult()), '☄️ ¡AIR SLAM!');
      }
    }
    player.pos.y = floorH;
    player.velY = 0;
    player.onGround = true;
    player.coyote = 0.15;
    player.jumpsUsed = 0;
    player.flipAngle = 0;
    if (jumpBuffer > 0 && !blockedInput) triggerJump();
  } else {
    player.onGround = false;
    player.coyote = Math.max(0, player.coyote - dt);
  }

  if (!state.inHell && !state.inMoon && !state.inMoleTunnel && typeof jumpPads !== 'undefined') {
    for (let i = 0; i < jumpPads.length; i++) {
      const jp = jumpPads[i];
      if (player.pos.distanceTo(jp.pos) < 1.45 && player.velY <= 1) {
        player.velY = jp.power;
        player.onGround = false;
        audio.playJump(true);
      }
    }
  }

  if (player.atkTimer > 0) player.atkTimer -= dt;
  if (player.emoteTimer > 0) player.emoteTimer -= dt;
  if (player.flipAngle > 0) player.flipAngle = Math.max(0, player.flipAngle - dt * 14);
  player.squashY += (1 - player.squashY) * Math.min(1, 10 * dt);

  const s2d = Math.hypot(player.velX, player.velZ);
  skateSys.update(dt, s2d, mx);

  if (player.mesh) {
    const baseHunch = SQUAD[state.charId].hunch || 0;
    if (state.skateboardOn) {
      player.mesh.upper.rotation.y += (0.85 - player.mesh.upper.rotation.y) * Math.min(1, 10 * dt);
      player.mesh.leftLeg.rotation.x = 0.22;
      player.mesh.rightLeg.rotation.x = -0.22;
      if (player.atkTimer <= 0 && player.emoteTimer <= 0) {
        player.mesh.leftArm.rotation.z = 0.65 + Math.sin(elapsed * 5) * 0.12;
        player.mesh.rightArm.rotation.z = -0.65 - Math.sin(elapsed * 5) * 0.12;
        player.mesh.leftArm.rotation.x = -0.2;
        player.mesh.rightArm.rotation.x = -0.2;
      }
    } else {
      player.mesh.leftArm.rotation.z *= 0.82;
      player.mesh.rightArm.rotation.z *= 0.82;
      if (s2d > 0.6) {
        player.mesh.walkPhase += dt * s2d * 1.45;
        const sw = Math.sin(player.mesh.walkPhase) * 0.68;
        player.mesh.leftLeg.rotation.x = sw;
        player.mesh.rightLeg.rotation.x = -sw;
        player.mesh.leftArm.rotation.x = -sw * 0.85;
        player.mesh.rightArm.rotation.x = sw * 0.85;
        player.mesh.headG.rotation.z = Math.sin(player.mesh.walkPhase) * 0.05;
        player.stepTimer -= dt;
        if (player.stepTimer <= 0 && player.onGround) {
          audio.playStep();
          player.stepTimer = 0.28;
        }
      } else {
        player.mesh.leftLeg.rotation.x *= 0.8;
        player.mesh.rightLeg.rotation.x *= 0.8;
        player.mesh.headG.rotation.z *= 0.85;
        player.mesh.upper.position.y = 0.80 + Math.sin(elapsed * 2.1) * 0.035;
        if (player.atkTimer <= 0 && player.emoteTimer <= 0) {
          player.mesh.leftArm.rotation.x *= 0.85;
          player.mesh.rightArm.rotation.x *= 0.85;
        }
      }
    }

    if (player.atkTimer > 0) {
      const tAtk = Math.sin((1 - player.atkTimer / 0.24) * Math.PI);
      if (state.curWeapon >= 2) player.mesh.rightArm.rotation.x = -1.55 + player.shootRecoil * 0.35;
      else if (player.atkComboStep === 1) { player.mesh.rightArm.rotation.x = -2.1 * tAtk; player.mesh.upper.rotation.y = -0.25 * tAtk; }
      else if (player.atkComboStep === 2) { player.mesh.leftArm.rotation.x = -2.1 * tAtk; player.mesh.upper.rotation.y = 0.28 * tAtk; }
      else { player.mesh.rightArm.rotation.x = -2.2 * tAtk; player.mesh.leftArm.rotation.x = -1.6 * tAtk; player.mesh.bodyWrap.rotation.y = tAtk * Math.PI * 2; }
    } else {
      if (!state.skateboardOn) player.mesh.upper.rotation.y *= 0.8;
      if (player.celebrateTimer <= 0) player.mesh.bodyWrap.rotation.y *= 0.8;
    }

    if (isFlying) { player.mesh.bodyWrap.rotation.x = 0.55; player.mesh.rightArm.rotation.x = -2.6; player.mesh.leftArm.rotation.x = -0.4; }
    else if (player.dashTimer > 0) player.mesh.bodyWrap.rotation.x = 0.38;
    else if (player.flipAngle > 0) player.mesh.bodyWrap.rotation.x = player.flipAngle;
    else player.mesh.bodyWrap.rotation.x = baseHunch;
    if (player.celebrateTimer > 0) player.mesh.bodyWrap.rotation.y += dt * 11;
    if (player.emoteTimer > 0) {
      const wave = Math.sin(elapsed * 14) * 0.5;
      player.mesh.leftArm.rotation.x = -2.3 + wave * 0.3;
      player.mesh.rightArm.rotation.x = -2.3 - wave * 0.3;
    }
    const bs = player.mesh.baseScale || 1;
    player.mesh.bodyWrap.scale.set(bs * (2 - player.squashY), bs * player.squashY, bs * (2 - player.squashY));
    player.mesh.root.position.set(player.pos.x, player.pos.y + (state.skateboardOn ? 0.18 : 0), player.pos.z);
    player.mesh.root.rotation.y = player.rotY;
  }

  if (state.charId === 1 && !state.alonsoGalantBuff && !state.inHell && !state.inMoon && !state.inMoleTunnel && player.pos.distanceTo(new THREE.Vector3(6, 0.16, -24)) < 5.5 && player.panicTimer <= 0) {
    player.panicTimer = 4.0;
    showToast("😱 ALONSO: '¡AYYY LAS CHAVAS DE 4TO! ¡FUGA A LA PC!' (Habla con ellas para quitarte el miedo)", '#ff4d8d');
  }
}

function updateZoneAndObjectiveStep() {
  const zName = detectZone(player.pos.x, player.pos.y, player.pos.z);
  if (zName !== state.currentZone) {
    state.currentZone = zName;
    const hz = document.getElementById('hud-zone');
    if (hz) hz.textContent = zName;
    const zb = document.getElementById('zone-banner');
    if (zb) {
      zb.textContent = zName;
      zb.classList.add('show');
      clearTimeout(zb._t);
      zb._t = setTimeout(() => zb.classList.remove('show'), 2200);
    }
  }
  const obj = getActiveObjective();
  if (obj && typeof objectiveBeacon !== 'undefined' && objectiveBeacon) {
    objectiveBeacon.position.set(obj.pos.x, state.inMoon ? obj.pos.y + 14 : 14, obj.pos.z);
    objectiveBeacon.material.color.setHex(obj.color);
    const qdEl = document.getElementById('quest-dist');
    if (qdEl) qdEl.textContent = `Objetivo a ${Math.round(player.pos.distanceTo(obj.pos))}m`;
  }
}

// ==================== 46. CÁMARA DINÁMICA (AUTO, 1RA PERSONA Y 3RA PERSONA) ====================
function updateCameraStep(dt, floorH) {
  if (shakeTimer > 0) shakeTimer -= dt;
  const shk = shakeTimer > 0 ? (Math.random() - 0.5) * 0.3 : 0;

  if (state.inCar && playerCar) {
    const behindX = -Math.sin(playerCar.rotY);
    const behindZ = -Math.cos(playerCar.rotY);
    _stepTmpA.set(playerCar.pos.x + behindX * 10.2 + shk, playerCar.pos.y + 4.7 + shk, playerCar.pos.z + behindZ * 10.2);
    camera.position.lerp(_stepTmpA, Math.min(1, 9.5 * dt));
    camera.lookAt(playerCar.pos.x, playerCar.pos.y + 1.5, playerCar.pos.z);
    const targetFov = 60 + Math.min(16, Math.abs(playerCar.speed) * 0.38);
    if (Math.abs(camera.fov - targetFov) > 0.2) {
      camera.fov += (targetFov - camera.fov) * 6 * dt;
      camera.updateProjectionMatrix();
    }
    return;
  }

  const targetFov = state.skateboardOn ? 65 : (state.perfectDodgeTimer > 0 ? 55 : 60);
  if (Math.abs(camera.fov - targetFov) > 0.2) {
    camera.fov += (targetFov - camera.fov) * 6 * dt;
    camera.updateProjectionMatrix();
  }

  if (state.firstPerson) {
    const eyeX = player.pos.x + shk;
    const eyeY = player.pos.y + 1.65 + shk;
    const eyeZ = player.pos.z;
    camera.position.set(eyeX, eyeY, eyeZ);
    camera.lookAt(
      eyeX - Math.sin(camYaw) * Math.cos(camPitch) * 8,
      eyeY - Math.sin(camPitch) * 8,
      eyeZ - Math.cos(camYaw) * Math.cos(camPitch) * 8
    );
    return;
  }

  const isIndoors = floorH > 0.1 && floorH < 0.25 && player.pos.y < 1.0 && !state.inHell && !state.inMoon && !state.inMoleTunnel;
  const effDist = isIndoors ? Math.min(camDist, 4.4) : camDist;
  const effPitch = isIndoors ? Math.min(camPitch, 0.24) : camPitch;
  _stepTmpA.set(player.pos.x + shk, player.pos.y + 1.55 + shk, player.pos.z);
  if (lockSys.enabled && lockSys.target && lockSys.target.alive()) {
    _stepTmpB.set(lockSys.target.pos.x, lockSys.target.pos.y + 1.4, lockSys.target.pos.z);
    _stepTmpA.lerp(_stepTmpB, 0.28);
  }
  const cx = _stepTmpA.x + Math.sin(camYaw) * Math.cos(effPitch) * effDist;
  const cy = Math.max(floorH + 0.85, _stepTmpA.y + Math.sin(effPitch) * effDist);
  const cz = _stepTmpA.z + Math.cos(camYaw) * Math.cos(effPitch) * effDist;
  _stepTmpC.set(cx, cy, cz);
  camera.position.lerp(_stepTmpC, Math.min(1, 14 * dt));
  camera.lookAt(_stepTmpA);
}

// ==================== 47. DETECCIÓN DE PROXIMIDAD (TECLA E) ====================
function updateProximityStep(dt, elapsed) {
  nearest = null;
  let minD = 4.4;
  function offerNear(d, radius, data) {
    if (d < radius && d < minD) {
      minD = d;
      nearest = data;
    }
  }

  if (!state.inCar) {
    // NPCs e interactivos registrados con registerInteractiveProp (incluye Luna, Túnel Topo y El Centro)
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (!n) continue;
      if (n.tag) n.tag.lookAt(camera.position);
      if (n.isBullyNpc && bully && bully.active) continue;
      if (n.isHulkNpc && ((hulkBoss && hulkBoss.active) || state.hulkDefeated)) continue;
      if (n.isElectroNpc && typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) continue;
      const d = player.pos.distanceTo(n.pos);
      if (!n.isSquadAI && n.mesh) {
        n.mesh.upper.position.y = 0.80 + Math.sin(elapsed * 2.3 + n.pos.x) * 0.03;
        if (d < 6.5) {
          const ang = Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z);
          n.mesh.root.rotation.y += (ang - n.mesh.root.rotation.y) * Math.min(1, 6 * dt);
          n.mesh.rightArm.rotation.x = -2.2 + Math.sin(elapsed * 10) * 0.25;
        } else {
          n.mesh.rightArm.rotation.x *= 0.85;
        }
      }
      offerNear(d, 3.85, { type: 'npc', ref: n, label: `💬 ${n.name}` });
    }

    if (state.inHell) {
      hellSouls.forEach(s => { if (!s.collected) offerNear(player.pos.distanceTo(s.pos), 2.8, { type: 'hell_soul', ref: s, label: '📜 Recoger Boleta Perdida (E)' }); });
      if (typeof hellPortalReturn !== 'undefined' && hellPortalReturn) offerNear(player.pos.distanceTo(hellPortalReturn.position), 3.2, { type: 'hell_exit', label: '🌀 Volver al CBTIS 011 (E)' });
    } else if (!state.inMoon && !state.inMoleTunnel) {
      if (sansAltarMesh && !(sansBoss && sansBoss.active)) offerNear(player.pos.distanceTo(sansAltarMesh.pos), 3.8, { type: 'sans_altar', label: '💀 Examinar Altar del Juicio (El Calaca)' });
      if (cursedPcMesh && !(psychoAlonso && psychoAlonso.active)) offerNear(player.pos.distanceTo(cursedPcMesh.pos), 3.8, { type: 'cursed_pc', label: '💻 Tocar PC Maldita (Acto V)' });
      if (!cafeMission.active) offerNear(player.pos.distanceTo(ARENA_COORDS.cafe), 4.2, { type: 'cafe_chaos', label: '☕ Defender la Cafetería (E)' });
      if (playerCar) {
        if (playerCar.tag) playerCar.tag.lookAt(camera.position);
        offerNear(player.pos.distanceTo(playerCar.pos), 4.2, { type: 'car', label: '🏎️ Subir al Auto V8 / Persecución (E)' });
      }
      if (lalaRingItem && lalaRingItem.mesh.visible && !state.alonsoRingFound) offerNear(player.pos.distanceTo(lalaRingItem.pos), 3.0, { type: 'lala_ring', label: '💡 Recoger Aro de Luz (E)' });
      if (typeof dishAntenna !== 'undefined' && dishAntenna) offerNear(player.pos.distanceTo(dishAntenna.position), 3.6, { type: 'antenna', label: '📡 Decodificar Antena Parabólica (E)' });
      buyers.forEach(b => { if (b.tag) b.tag.lookAt(camera.position); offerNear(player.pos.distanceTo(b.pos), 2.8, { type: 'buyer', label: '💵 Vender Mercancía Clandestina' }); });
      victims.forEach(v => { if (!v.rescued && !v.following) offerNear(player.pos.distanceTo(v.pos), 2.8, { type: 'victim', ref: v, label: '🆘 Rescatar Atrapado' }); });
      suspectQueue.forEach(sb => { if (!sb.checked) offerNear(player.pos.distanceTo(sb.pos), 2.6, { type: 'suspect_bag', ref: sb, label: '🎒 Revisar Mochila en Fila (E)' }); });
      pranks.forEach(pr => {
        if (pr.tag) pr.tag.lookAt(camera.position);
        if (!state.travesurasUnlocked || pr.done || !pr.mesh.visible) return;
        offerNear(player.pos.distanceTo(pr.pos), 2.6, { type: 'prank', ref: pr, label: `🎭 Travesura: ${pr.label}` });
      });
      if (typeof hoopSpots !== 'undefined') hoopSpots.forEach(hp => offerNear(player.pos.distanceTo(hp), 3.2, { type: 'hoop', ref: hp, label: '🏀 Tirar a Canasta (E)' }));
      if (typeof volleyState !== 'undefined' && volleyState) offerNear(player.pos.distanceTo(volleyState.center), 6.2, { type: 'volley', label: '🏐 Rematar en Voleibol (E)' });
      offerNear(player.pos.distanceTo(_stepTmpA.set(19, 0, 129)), 4.6, { type: 'plaza_pizza', label: "🍕 Comprar Hot-N-Ready en Little Caesar's ($70)" });
      offerNear(player.pos.distanceTo(_stepTmpA.set(-28, 0, 129)), 4.6, { type: 'plaza_mandadito', label: '⚡ Comprar Combo en El Mandadito ($65)' });
      if (state.pizzaBoxCarried) offerNear(player.pos.distanceTo(_stepTmpA.set(2, 0, 14)), 6.5, { type: 'deliver_pizza', label: '🎉 Entregar Pizza al Convivio bajo el Domo (E)' });
      if (!state.backpackOpActive && typeof backpackArchPos !== 'undefined') offerNear(player.pos.distanceTo(backpackArchPos), 3.6, { type: 'backpack_arch', label: '🎒 Iniciar Operación Mochila (E)' });
      if (typeof hellPortalCampus !== 'undefined' && hellPortalCampus) offerNear(player.pos.distanceTo(hellPortalCampus.position), 3.2, { type: 'hell_enter', label: '🔥 Entrar al Portal del Infierno (E)' });
      if (typeof firulais !== 'undefined' && firulais) offerNear(player.pos.distanceTo(firulais.pos), 2.8, { type: 'firulais', label: '🐶 Acariciar a Firulais (E)' });
      if (typeof cosmicCore !== 'undefined' && cosmicCore) offerNear(player.pos.distanceTo(cosmicCore.position), 2.8, { type: 'core', label: '⚡ Absorber Núcleo Cósmico (Superpoder)' });
      if (typeof throneGroup !== 'undefined' && throneGroup) offerNear(player.pos.distanceTo(throneGroup.position), 2.8, { type: 'throne', label: '👑 Sentarse en Sillón Reclinable Místico' });
      if (typeof roosterMesh !== 'undefined' && roosterMesh) offerNear(player.pos.distanceTo(roosterMesh.position), 2.8, { type: 'rooster', label: '🐓 Acariciar al Gallito Supremo' });
      if (typeof portalRing !== 'undefined' && portalRing) offerNear(player.pos.distanceTo(portalRing.position), 2.8, { type: 'portal', label: '🌀 Cruzar Portal Dimensional' });
      if (typeof kaijuAxolotl !== 'undefined' && kaijuAxolotl && !kaijuAxolotl.visible) offerNear(player.pos.distanceTo(_stepTmpA.set(-51, 0, 24)), 3.5, { type: 'kaiju', label: '🦎 Invocar Ajolote Kaiju Gigante' });
    }
  }

  const pr = document.getElementById('interact-prompt');
  const prTxt = document.getElementById('prompt-text');
  if (!pr || !prTxt) return;
  if (state.inCar && !isDialogueOpen && !isAnyOverlayOpen()) {
    prTxt.textContent = 'Bajar del Auto Deportivo V8';
    pr.style.display = 'flex';
  } else if (nearest && !isDialogueOpen && !isAnyOverlayOpen()) {
    prTxt.textContent = nearest.label;
    pr.style.display = 'flex';
  } else {
    pr.style.display = 'none';
  }
}
// === FIN DE PARTE 7 DE 8 DE JS/MAIN.JS — PEGA LA PARTE 8 (FINAL) JUSTO DEBAJO ===
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MAIN.JS (EDICIÓN UNIFICADA v8)
// PARTE 8 DE 8 (FINAL): PAUSA REAL, SALUD RUNTIME / WEBGL, AUTO-PERF, TELEMETRÍA
//                       Y BUCLE MAESTRO ÚNICO (animate), EVENTOS BLINDADOS
//                       (safeBind), CBTIS_DEBUG Y ARRANQUE ORDENADO
// =================================================================================================

// ==================== 48. ESTADO DEL RELOJ PRINCIPAL Y MÉTRICAS DE RENDIMIENTO ====================
const clock = new THREE.Clock();
let elapsed = 0;
let mainLoopStarted = false;
let fpsSmooth = 60;
let fpsSampleFrames = 0;
let fpsSampleTime = 0;
let clockSyncTimer = 0;
let uiSyncTimer = 0;
let webglContextLost = false;
let bootCompleted = false;
let uiEventsBound = false;

// ==================== 49. PAUSA REAL EN MENÚS Y SEGURIDAD RUNTIME / WEBGL ====================
const pauseStateSys = {
  isSimulationPaused() {
    if (!state || !state.started) return false;
    if (webglContextLost) return true;
    const blockingModals = ['pause-modal', 'settings-modal', 'help-modal', 'shop-modal', 'journal-modal', 'phone-modal', 'confirm-modal'];
    for (let i = 0; i < blockingModals.length; i++) {
      const el = document.getElementById(blockingModals[i]);
      if (el && el.classList.contains('open')) return true;
    }
    if (typeof pool !== 'undefined' && pool && pool.open) return true;
    if (window.U10 && window.U10.commandCenter && window.U10.commandCenter.open) return true;
    if (window.U10 && window.U10.minigames && window.U10.minigames.serverHack && window.U10.minigames.serverHack.open) return true;
    return false;
  },

  syncBodyClass(paused) {
    document.body.classList.toggle('paused', !!paused);
  }
};

const runtimeHealthSys = {
  recoveries: 0,
  checkTimer: 0,

  isVecValid(v) {
    return !!(v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z));
  },

  sanitizeSceneState() {
    if (!player || !player.pos) return;
    if (!this.isVecValid(player.pos) || Math.abs(player.pos.y) > 480) {
      this.recoveries++;
      player.velX = 0;
      player.velY = 0;
      player.velZ = 0;
      if (state.inMoon && window.U10 && window.U10.CONFIG) {
        const mc = window.U10.CONFIG.MOON_CENTER;
        player.pos.set(mc.x, mc.y + 0.6, mc.z + 20);
      } else if (state.inMoleTunnel && window.U10 && window.U10.CONFIG) {
        const tc = window.U10.CONFIG.MOLE_TUNNEL_CENTER;
        player.pos.set(tc.x, 0, tc.z + 22);
      } else if (state.inHell) {
        player.pos.set(240, 0.5, 22);
      } else {
        player.pos.set(2, 0.2, 14);
      }
      showToast('🧭 Posición corregida automáticamente por seguridad.', '#4cc9f0');
    }

    if (!Number.isFinite(player.velX)) player.velX = 0;
    if (!Number.isFinite(player.velY)) player.velY = 0;
    if (!Number.isFinite(player.velZ)) player.velZ = 0;
    if (!Number.isFinite(player.rotY)) player.rotY = 0;
    if (!Number.isFinite(camYaw)) camYaw = 0;
    if (!Number.isFinite(camPitch)) camPitch = 0.26;
    if (!Number.isFinite(camDist)) camDist = 7.4;

    if (camera && !this.isVecValid(camera.position)) {
      resetGameplayCamera();
    }

    if (state.inCar && playerCar && !this.isVecValid(playerCar.pos)) {
      playerCar.pos.set(0, 0, 111);
      playerCar.speed = 0;
    }

    // Limitar energía/HP/escudo ante valores corruptos
    if (!Number.isFinite(state.hp)) state.hp = state.maxHp || 100;
    if (!Number.isFinite(state.shield)) state.shield = 0;
    if (!Number.isFinite(player.dashEnergy)) player.dashEnergy = 100;
  },

  update(dt) {
    this.checkTimer += dt;
    if (this.checkTimer < 0.75) return;
    this.checkTimer = 0;
    this.sanitizeSceneState();
  },

  attachWebGLGuards() {
    if (!canvas || canvas._v8WebGLGuarded) return;
    canvas._v8WebGLGuarded = true;

    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      webglContextLost = true;
      showToast('⚠️ Se perdió temporalmente el contexto 3D. Recuperando...', '#ffd166');
    }, false);

    canvas.addEventListener('webglcontextrestored', () => {
      webglContextLost = false;
      const ui = getUI();
      const s = ui && typeof ui.getSettings === 'function' ? ui.getSettings() : null;
      if (typeof window.applyGraphicsQuality === 'function') {
        window.applyGraphicsQuality(s && s.gfx ? s.gfx : 'medium');
      }
      resetGameplayCamera();
      showToast('✅ Gráficos 3D restaurados correctamente.', '#06d6a0');
    }, false);
  }
};

const autoPerfGuard = {
  lowStreakSec: 0,
  suggested: false,

  update(dt, fps) {
    if (this.suggested || !state.started || document.hidden) return;
    const ui = getUI();
    const s = ui && typeof ui.getSettings === 'function' ? ui.getSettings() : null;
    if (!s || s.gfx === 'low') return;

    if (fps < 24) {
      this.lowStreakSec += dt;
      if (this.lowStreakSec >= 5.5) {
        this.suggested = true;
        showToast('📊 FPS bajos detectados: prueba calidad "Rápido" en Pausa (Esc) → Ajustes.', '#ffd166');
      }
    } else {
      this.lowStreakSec = Math.max(0, this.lowStreakSec - dt * 1.5);
    }
  }
};

// ==================== 50. COOLDOWNS, GLITCH, DISPARADORES DE HISTORIA Y TELEMETRÍA ====================
const worldTriggerSys = {
  tickCooldowns(dt) {
    if (state.gammaCD > 0) state.gammaCD = Math.max(0, state.gammaCD - dt);
    if (state.shieldCD > 0) state.shieldCD = Math.max(0, state.shieldCD - dt);
    if (state.chainCD > 0) state.chainCD = Math.max(0, state.chainCD - dt);
    if (state.boneBlasterCD > 0) state.boneBlasterCD = Math.max(0, state.boneBlasterCD - dt);
    if (state.shieldAuraTimer > 0) state.shieldAuraTimer = Math.max(0, state.shieldAuraTimer - dt);
    if (state.perfectDodgeTimer > 0) state.perfectDodgeTimer = Math.max(0, state.perfectDodgeTimer - dt);
    if (state.leslyBuffCD > 0) state.leslyBuffCD = Math.max(0, state.leslyBuffCD - dt);
    if (hoopCooldown > 0) hoopCooldown = Math.max(0, hoopCooldown - dt);
    if (interactCooldown > 0) interactCooldown = Math.max(0, interactCooldown - dt);
    if (emoteCooldown > 0) emoteCooldown = Math.max(0, emoteCooldown - dt);

    if (glitchTimer > 0) {
      glitchTimer -= dt;
      if (glitchTimer <= 0) {
        const gl = document.getElementById('fx-glitch-overlay');
        if (gl) gl.style.opacity = '0';
        document.body.classList.remove('screen-glitch');
      }
    }
  },

  isAnyBossEngaged() {
    const activeMoon = state.inMoon && window.U10 && window.U10.moon && window.U10.moon.boss && window.U10.moon.boss.active;
    const activeMole = state.inMoleTunnel && window.U10 && window.U10.moleTunnel && window.U10.moleTunnel.boss && window.U10.moleTunnel.boss.active;
    return !!(
      (bully && bully.active) ||
      (hulkBoss && hulkBoss.active) ||
      (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) ||
      (sansBoss && sansBoss.active) ||
      (psychoAlonso && psychoAlonso.active) ||
      state.ufoActive ||
      activeMoon ||
      activeMole
    );
  },

  checkStoryTriggers() {
    if (typeof cine !== 'undefined' && cine.active) return;
    if (isDialogueOpen || isAnyOverlayOpen()) return;

    // Cinemática de evolución de Alonso al completar trama con Las Chavas de 4to
    if (state.alonsoGalantBuff && !state.alonsoCineShown) {
      state.alonsoCineShown = true;
      if (typeof playAlonsoHeroCinematic === 'function') playAlonsoHeroCinematic();
    }

    // Disparador de Emergencia en Lab 102 (Acto II)
    const inOtherDim = !!(state.inHell || state.inMoon || state.inMoleTunnel);
    if (!inOtherDim && !state.inCar && !state.explosionDone && !state.explosionActive && !this.isAnyBossEngaged()) {
      const nearLab = Math.hypot(player.pos.x + 40, player.pos.z + 38) < 11.5;
      if (state.playTime > 85 || (state.bullyDefeated && nearLab)) {
        if (typeof triggerLabExplosion === 'function') triggerLabExplosion();
      }
    }
  }
};

function updateTelemetryAndUI(rawDt) {
  fpsSampleFrames++;
  fpsSampleTime += rawDt;
  if (fpsSampleTime >= 0.35) {
    const instantFps = fpsSampleFrames / Math.max(0.001, fpsSampleTime);
    fpsSmooth = Math.max(1, Math.min(240, fpsSmooth * 0.65 + instantFps * 0.35));
    fpsSampleFrames = 0;
    fpsSampleTime = 0;
    autoPerfGuard.update(0.35, fpsSmooth);
  }

  uiSyncTimer += rawDt;
  if (uiSyncTimer >= 0.12) {
    uiSyncTimer = 0;
    const ui = getUI();
    if (ui && typeof ui.syncFromMainLoop === 'function') {
      ui.syncFromMainLoop(fpsSmooth);
    }
  }

  clockSyncTimer += rawDt;
  if (clockSyncTimer >= 0.5) {
    clockSyncTimer = 0;
    syncSchoolClockUI();
  }
}

function handleActiveCinematicFrame(dt) {
  try {
    updateCinematic(dt);
  } catch (error) {
    console.error('[CBTIS 011] Falló una cinemática; omitiendo para continuar.', error);
    try {
      if (typeof endCinematic === 'function') endCinematic();
    } catch (endError) {
      console.error('[CBTIS 011] No se pudo cerrar la cinemática con normalidad.', endError);
      cine.active = false;
      cine.type = null;
      document.body.classList.remove('cinematic-mode');
    }
    showToast('⚠️ La cinemática se omitió para que puedas seguir jugando.', '#ffd166');
  }
}

// ==================== 51. ÚNICO BUCLE PRINCIPAL MAESTRO (startMainLoop / animate) ====================
function startMainLoop() {
  if (mainLoopStarted) return;
  mainLoopStarted = true;
  clock.getDelta();
  animate();
}

function animate() {
  requestAnimationFrame(animate);
  window._masterLoopPatched = true;
  window._neonMasterLoopHooked = true;

  let rawDt = clock.getDelta();
  if (!Number.isFinite(rawDt) || rawDt < 0) rawDt = 0.016;
  rawDt = Math.min(0.05, Math.max(0.0001, rawDt));

  // Hitstop breve en remates y QTE
  if (hitstop > 0) {
    hitstop -= rawDt;
    if (window.DIO_INTEGRATION) window.DIO_INTEGRATION.tickFrame(rawDt);
    if (window.KAMEHAMEHA_FP) window.KAMEHAMEHA_FP.update(rawDt);
    if (window.NEON_VFX) window.NEON_VFX.updateAndRender(rawDt);
    renderer.render(scene, camera);
    return;
  }

  // Vista orbital antes de entrar al campus
  if (!state.started) {
    elapsed += rawDt;
    if (typeof skyUniforms !== 'undefined' && skyUniforms.time) skyUniforms.time.value = elapsed;
    if (typeof updateMapExtras === 'function') updateMapExtras(rawDt, elapsed);
    camera.position.set(2 + Math.sin(elapsed * 0.2) * 58, 24, 14 + Math.cos(elapsed * 0.2) * 58);
    camera.lookAt(2, 5, 14);
    if (window.DIO_INTEGRATION) window.DIO_INTEGRATION.tickFrame(rawDt);
    if (window.KAMEHAMEHA_FP) window.KAMEHAMEHA_FP.update(rawDt);
    if (window.NEON_VFX) window.NEON_VFX.updateAndRender(rawDt);
    renderer.render(scene, camera);
    return;
  }

  // Pausa real si hay un modal/menú bloqueante abierto
  const simPaused = pauseStateSys.isSimulationPaused();
  pauseStateSys.syncBodyClass(simPaused);
  if (simPaused) {
    updateTelemetryAndUI(rawDt);
    if (window.DIO_INTEGRATION) window.DIO_INTEGRATION.tickFrame(rawDt);
    if (window.KAMEHAMEHA_FP) window.KAMEHAMEHA_FP.update(rawDt);
    if (window.NEON_VFX) window.NEON_VFX.updateAndRender(rawDt);
    renderer.render(scene, camera);
    return;
  }

  if (slowMo > 0) slowMo = Math.max(0, slowMo - rawDt);
  if (state.chronoTimer > 0) state.chronoTimer = Math.max(0, state.chronoTimer - rawDt);
  if (window.TIME_MGR) window.TIME_MGR.step(rawDt);

  // Escala de cámara lenta tras Esquive Perfecto o QTE crítico
  const dt = window.TIME_MGR ? window.TIME_MGR.getDelta('player', rawDt) : (slowMo > 0 ? rawDt * 0.35 : rawDt);
  const worldDt = window.TIME_MGR ? window.TIME_MGR.getDelta('world', rawDt) : rawDt;
  const enemyDt = window.TIME_MGR ? window.TIME_MGR.getDelta('enemy', rawDt) : (state.chronoTimer > 0 ? dt * 0.25 : dt);
  const projDt = window.TIME_MGR ? window.TIME_MGR.getDelta('projectile', rawDt) : enemyDt;

  elapsed += dt;
  state.playTime += dt;
  if (typeof skyUniforms !== 'undefined' && skyUniforms.time) skyUniforms.time.value = elapsed;

  // Actualizaciones maestras sincronizadas en un solo frame
  if (typeof updateMapExtras === 'function') updateMapExtras(worldDt, elapsed);
  if (window.V7 && typeof window.V7.updateFrame === 'function') window.V7.updateFrame(dt, elapsed);
  if (window.U10 && typeof window.U10.updateFrame === 'function') window.U10.updateFrame(dt, elapsed);

  worldTriggerSys.tickCooldowns(dt);
  styleSys.update(dt);
  lockSys.update(dt, elapsed);
  updatePhysicalDebris(dt);
  if (typeof updateVFXEffects === 'function') updateVFXEffects(dt);
  if (typeof kamejaSys !== 'undefined' && typeof kamejaSys.refreshBtn === 'function') kamejaSys.refreshBtn();

  worldTriggerSys.checkStoryTriggers();
  // Durante cinemática activa: mantener mundo vivo y proyectiles limpiándose, ceder cámara al Director
  if (typeof cine !== 'undefined' && cine.active) {
    updateWorldPropsStep(dt, enemyDt, elapsed);
    updateProjectilesStep(dt, enemyDt, projDt);
    // Las cinemáticas usan tiempo real para que ZA WARUDO no congele su avance.
    handleActiveCinematicFrame(rawDt);
    updateTelemetryAndUI(rawDt);
    if (window.DIO_INTEGRATION) window.DIO_INTEGRATION.tickFrame(rawDt);
    if (window.KAMEHAMEHA_FP) window.KAMEHAMEHA_FP.update(rawDt);
    if (window.NEON_VFX) window.NEON_VFX.updateAndRender(rawDt);
    renderer.render(scene, camera);
    return;
  }

  const floorH = getFloorHeight(player.pos.x, player.pos.z, player.pos.y);

  // Pasos modulares principales (Partes 6 y 7)
  updateWorldPropsStep(dt, enemyDt, elapsed);
  updateMissionTimersStep(dt, enemyDt, elapsed);
  updateProjectilesStep(dt, enemyDt, projDt);
  updatePlayerLocomotion(dt, elapsed, floorH);
  updateCooperativeSquadAI(dt, elapsed);
  updateGameplayPolishModules(dt, enemyDt, elapsed, floorH);
  updateZoneAndObjectiveStep();
  updateCameraStep(dt, floorH);
  updateProximityStep(dt, elapsed);
  runtimeHealthSys.update(dt);

  drawMinimap();
  updateTelemetryAndUI(rawDt);
  if (window.DIO_INTEGRATION) window.DIO_INTEGRATION.tickFrame(rawDt);
  if (window.KAMEHAMEHA_FP) window.KAMEHAMEHA_FP.update(rawDt);
  if (window.NEON_VFX) window.NEON_VFX.updateAndRender(rawDt);
  renderer.render(scene, camera);
}

// ==================== 52. UTILIDADES DE PRUEBA Y DIAGNÓSTICO (window.CBTIS_DEBUG) ====================
window.CBTIS_DEBUG = {
  version: '8.0.0',

  zones: {
    domo: [2, 0, 14],
    entrada: [0, 0, 88],
    canchas: [-42, 0, 34],
    lab102: [-36, 0, -36],
    hulk: [-56, 0, -25],
    talleres: [24, 0, -44],
    auto: [-6, 0, 104],
    dila: [19, 0, 125],
    billar: [52, 0, 124],
    oxxo: [-80, 0, 124],
    skate: [-76, 0, -20],
    fut7: [-74, 0, -80],
    cohete: [76, 0, -75],
    centro: [0, 0.22, 204],
    altar: [0, 0, -44],
    pc: [26, 0, -42]
  },

  status() {
    return {
      version: this.version,
      started: !!state.started,
      act: getCurrentStoryAct(),
      zone: state.currentZone,
      hero: (typeof SQUAD !== 'undefined' && SQUAD[state.charId]) ? SQUAD[state.charId].name : state.charId,
      level: state.level,
      hp: `${Math.round(state.hp)}/${state.maxHp}`,
      shield: Math.round(state.shield),
      money: state.money,
      rep: state.rep,
      loyalty: getLoyaltyScore(),
      fps: Math.round(fpsSmooth),
      activeBoss: getActiveBossPostureKey(),
      posture: `${Math.round(postureSys.value)}%${postureSys.broken ? ' (ROTA)' : ''}`,
      pos: { x: +player.pos.x.toFixed(2), y: +player.pos.y.toFixed(2), z: +player.pos.z.toFixed(2) },
      recoveries: runtimeHealthSys.recoveries,
      mapErrors: window.CBTIS_MAP_BUILD_ERRORS || []
    };
  },

  tp(zoneKey) {
    const coords = this.zones[String(zoneKey || '').toLowerCase()];
    if (zoneKey === 'infierno') { enterHell(); return true; }
    if (zoneKey === 'luna' && window.U10 && window.U10.moon) { window.U10.moon.enterMoonSurface(); return true; }
    if (zoneKey === 'topo' && window.U10 && window.U10.moleTunnel) { window.U10.moleTunnel.enterTunnel(); return true; }
    if (!coords) return false;
    if (state.inCar) exitCar();
    if (state.inHell) exitHell();
    if (state.inMoon && window.U10 && window.U10.moon) window.U10.moon.exitMoon();
    if (state.inMoleTunnel && window.U10 && window.U10.moleTunnel) window.U10.moleTunnel.exitTunnel();
    player.pos.set(coords[0], coords[1], coords[2]);
    player.velX = 0; player.velY = 0; player.velZ = 0;
    return true;
  },

  heal() {
    state.hp = state.maxHp;
    state.shield = 100;
    player.dashEnergy = 100;
    updateHUD();
  },

  giveCash(amount = 500) {
    state.money += Number(amount) || 0;
    updateHUD();
  },

  grantAllPowers() {
    state.superPower = true;
    state.hellAura = true;
    state.chronoUnlocked = true;
    state.gammaPower = true;
    state.shieldPower = true;
    state.chainPower = true;
    state.boneBlasterPower = true;
    state.kamejaOwned = true;
    state.genkidamaOwned = true;
    state.skateboardOwned = true;
    [0, 1, 2, 3, 4].forEach(i => { state.weapons[i] = true; const s = document.querySelector(`.wep-slot[data-wep="${i}"]`); if (s) s.classList.remove('locked'); });
    if (typeof kamejaSys !== 'undefined' && kamejaSys.refreshBtn) kamejaSys.refreshBtn();
    if (window.V7 && window.V7.kameja) window.V7.kameja.refreshBtn();
    if (window.V7 && window.V7.genkidama) window.V7.genkidama.refreshBtn();
    updateHUD();
  },

  clearBosses() {
    resetAllBossesSafely();
  },

  records() {
    return Object.assign({}, bossFightTracker.records);
  },

  repairPos() {
    runtimeHealthSys.sanitizeSceneState();
  }
};

// ==================== 53. ENLACES DOM 100% BLINDADOS (safeBind) Y CICLO DE VIDA ====================
function bindTactilePressFeedback(btnId, handler) {
  const el = safeBind(btnId, 'click', handler);
  if (!el) return;
  el.addEventListener('pointerdown', () => el.classList.add('is-pressing'));
  const off = () => el.classList.remove('is-pressing');
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('pointerleave', off);
}

function bindAllUIEvents() {
  if (uiEventsBound) return;
  uiEventsBound = true;

  // Selector inicial de protagonista (F1–F4) con soporte ARIA
  document.querySelectorAll('.char-card').forEach(card => {
    card.addEventListener('click', () => {
      const cid = parseInt(card.dataset.char, 10);
      if (cid === 3 && state.rudolfInfected && !state.hulkDefeated) {
        showToast('☢️ Rudolf está mutado en Hulk en el Lab 102. Elige a Jesús, Alonso o Frank para rescatarlo.', '#70e000');
        return;
      }
      document.querySelectorAll('.char-card').forEach(x => {
        x.classList.remove('selected');
        x.setAttribute('aria-checked', 'false');
      });
      card.classList.add('selected');
      card.setAttribute('aria-checked', 'true');
      state.charId = cid;
    });
  });

  // Botón principal de entrada al campus
  safeBind('btn-start-game', 'click', () => {
    audio.init();
    state.started = true;
    spawnSquad(state.charId);
    resetGameplayCamera();
    saveBridge.lastHash = saveBridge.snapshotHash();
    startMainLoop();
    const sm = document.getElementById('start-modal');
    if (sm) sm.classList.add('hidden');
    if (typeof playIntroCinematic === 'function') playIntroCinematic();
    updateHUD();
  });

  // Cambio rápido de banda en HUD derecho
  document.querySelectorAll('[data-switch]').forEach(btn => {
    btn.addEventListener('click', () => {
      audio.init();
      spawnSquad(parseInt(btn.dataset.switch, 10));
    });
  });

  // Selector de armas 1–5
  document.querySelectorAll('.wep-slot').forEach(slot => {
    slot.addEventListener('click', () => equipWeapon(parseInt(slot.dataset.wep, 10)));
  });

  // Botonera de HUD derecho (incluye #btn-help y #btn-journal blindados con safeBind)
  safeBind('btn-shop', 'click', openShop);
  safeBind('btn-close-shop', 'click', () => {
    if (getUI()) getUI().closeModal('shop-modal');
    else { const sm = document.getElementById('shop-modal'); if (sm) sm.classList.remove('open'); }
  });
  safeBind('btn-journal', 'click', openJournal);
  safeBind('btn-close-journal', 'click', () => {
    if (getUI()) getUI().closeModal('journal-modal');
    else { const jm = document.getElementById('journal-modal'); if (jm) jm.classList.remove('open'); }
  });
  safeBind('btn-weather', 'click', () => setWeather(weatherMode + 1));
  safeBind('btn-cam', 'click', toggleCamMode);
  safeBind('btn-photo', 'click', togglePhotoMode);
  safeBind('btn-unstuck', 'click', unstuckPlayer);
  safeBind('quest-toggle', 'click', () => {
    const qc = document.getElementById('quest-card');
    const qa = document.getElementById('quest-arrow');
    const qt = document.getElementById('quest-toggle');
    if (!qc) return;
    const collapsed = qc.classList.toggle('collapsed');
    if (qa) qa.textContent = collapsed ? '▸' : '▾';
    if (qt) qt.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  });
  safeBind('quest-toggle', 'keydown', e => {
    if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      const qt = document.getElementById('quest-toggle');
      if (qt) qt.click();
    }
  });
  safeBind('btn-music', 'click', e => {
    audio.init();
    audio.muted = !audio.muted;
    e.currentTarget.textContent = audio.muted ? '🔇' : '🔊';
    document.body.classList.toggle('audio-muted', !!audio.muted);
  });
  safeBind('btn-help', 'click', () => {
    if (getUI()) getUI().openModal('help-modal');
    else { const hm = document.getElementById('help-modal'); if (hm) hm.classList.add('open'); }
  });
  safeBind('btn-close-help', 'click', () => {
    if (getUI()) getUI().closeModal('help-modal');
    else { const hm = document.getElementById('help-modal'); if (hm) hm.classList.remove('open'); }
  });
  safeBind('btn-skip-cine', 'click', endCinematic);
  safeBind('btn-end-continue', 'click', () => {
    if (getUI()) getUI().closeModal('ending-modal');
    else { const em = document.getElementById('ending-modal'); if (em) em.classList.remove('open'); }
  });
  safeBind('btn-end-replay', 'click', () => location.reload());
  safeBind('minimap-box', 'click', () => {
    const mb = document.getElementById('minimap-box');
    if (mb) mb.classList.toggle('expanded');
  });

  // Botones táctiles móviles a pie con respuesta visual inmediata
  bindTactilePressFeedback('mob-jump', triggerJump);
  bindTactilePressFeedback('mob-act', triggerInteract);
  bindTactilePressFeedback('mob-dash', triggerDash);
  bindTactilePressFeedback('mob-atk', fireWeapon);
  bindTactilePressFeedback('mob-ray', fireSuperLaser);
  bindTactilePressFeedback('mob-emote', triggerEmote);

  // Redimensionamiento seguro de WebGL
  window.addEventListener('resize', () => {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Ciclo de vida: autoguardado silencioso al ocultar pestaña + liberación de teclas
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      Object.keys(keys).forEach(k => { keys[k] = false; });
      if (state.started && window.U10 && window.U10.saveSystem) {
        window.U10.saveSystem.saveSlot(0, true);
      }
    } else {
      clock.getDelta(); // evitar salto brusco de dt al volver
    }
  });

  // Protección ante cierre accidental si hay cambios sin guardar en ranura manual
  window.addEventListener('beforeunload', e => {
    if (state && state.started && saveBridge.dirty) {
      if (window.U10 && window.U10.saveSystem) window.U10.saveSystem.saveSlot(0, true);
      e.preventDefault();
      e.returnValue = '';
    }
  });
}

// ==================== 54. VERIFICADOR Y ARRANQUE MAESTRO ORDENADO ====================
function runBootIntegrityCheck() {
  const missing = [];
  if (typeof buildCampus !== 'function') missing.push('mapa.js');
  if (typeof buildCharMesh !== 'function') missing.push('personajes.js');
  if (typeof startCinematic !== 'function') missing.push('cinematicas.js');
  if (typeof audio === 'undefined') missing.push('audio.js');
  if (missing.length && typeof showToast === 'function') {
    showToast(`⚠️ Faltan módulos por cargar: ${missing.join(', ')}`, '#ef476f');
  }
}

function bootGameSystems() {
  if (bootCompleted) return;
  bootCompleted = true;

  runtimeHealthSys.attachWebGLGuards();
  bindAllUIEvents();

  const bootStep = (label, action) => {
    try {
      action();
    } catch (error) {
      console.error(`[CBTIS 011] Falló el arranque de ${label}.`, error);
    }
  };

  bootStep('campus', buildCampus);
  bootStep('clima', () => setWeather(0));
  bootStep('NPCs', initWorldNPCs);
  bootStep('sistemas de juego', initExtraSystems);
  bootStep('escuadrón inicial', () => spawnSquad(0));
  bootStep('audio V7', () => { if (window.V7 && typeof window.V7.boot === 'function') window.V7.boot(); });
  bootStep('expansiones U10', () => { if (window.U10 && typeof window.U10.bootAll === 'function') window.U10.bootAll(); });
  bootStep('botín y práctica', () => {
    campusPickupsSys.build();
    trainingDummySys.build();
    landingIndicatorSys.init();
  });

  runBootIntegrityCheck();
  startMainLoop();

  if (window.CBTIS_MAP_BUILD_ERRORS && window.CBTIS_MAP_BUILD_ERRORS.length) {
    showToast(`⚠️ El mapa arrancó con zonas de respaldo: ${window.CBTIS_MAP_BUILD_ERRORS.join(', ')}.`, '#ffd166');
  }
}

window.addEventListener('load', bootGameSystems);
if (document.readyState === 'complete') {
  bootGameSystems();
}
// =================================================================================================
// FIN DE JS/MAIN.JS — EDICIÓN UNIFICADA v8 (PARTES 1 A 8 COMPLETAS)
// =================================================================================================
