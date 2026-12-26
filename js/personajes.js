// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/PERSONAJES.JS (EDICIÓN UNIFICADA v8) — PARTE 1 DE 3
// =================================================================================================
// Incluye:
//  [1] Dificultad, ARENA_COORDS, estado inicial defensivo (no pisa campos ya creados en v8)
//  [2] Audio auxiliar con buses de audio.js v8 + Motor de VFX 3D AAA (pool de partículas y dispose)
//  [3] Perfiles del Escuadrón y Retratos 2D HD (Humanos, Bodoque, Electro, Hulk, Calaca, Perros)
//  [4] Fábrica 3D Estilizada v8 + Sistema del Escuadrón Vivo (F1–F4) y Diálogos de 5 Actos
// =================================================================================================

window.PERSONAJES_V7_LOADED = true;
window.PERSONAJES_V8_LOADED = true;

// ==================== 1. DIFICULTAD, ARENA_COORDS Y ESTADO DEFENSIVO ====================
const DIFFICULTY = {
  enemyDmgMult: 1.50,
  enemySpdMult: 1.20,
  qteWindow: 0.80,
  prefectoSuspRate: 1.32,
  bossHealCD: 42
};

// Coordenadas maestras compartidas por main.js, cinematicas.js, minimapa y GPS
const ARENA_COORDS = {
  fer: new THREE.Vector3(-42, 0, 24),
  hulk: new THREE.Vector3(-56, 0, -42),
  electro: new THREE.Vector3(24, 0, -56),
  sans: new THREE.Vector3(0, 0, -56),
  psycho: new THREE.Vector3(32, 0, -46),
  hellPortal: new THREE.Vector3(-28, 0, -45),
  carSpawn: new THREE.Vector3(-6, 0, 107),
  cafe: new THREE.Vector3(-22, 0, 47)
};

// Asignación defensiva: solo inicializa campos que aún no estén definidos
if (typeof state !== 'undefined') {
  const defaultsV8 = {
    storyAct: 1,
    labKey: false,
    rudolfInfected: true,
    hulkUnlocked: true,
    hulkDefeated: false,
    carQuestUnlocked: false,
    carChaseActive: false,
    carChaseDone: false,
    carCheckpoint: 0,
    carTimer: 85,
    inCar: false,
    carHp: 100,
    carNitro: 100,
    skateboardOwned: false,
    skateboardOn: false,
    // Trama de Alonso (Las Chavas de 4to + Katia ex de Alonso)
    alonsoStage: 0,
    alonsoRingFound: false,
    alonsoGalantBuff: false,
    katiaConfronted: false,
    alonsoCineShown: false,
    // Elenco y misiones secundarias
    leslyBuffCD: 0,
    leslyCineShown: true,
    cuvontesStep: 0,
    cuvontesDone: false,
    derekBugFixed: false,
    kevinQuestDone: false,
    bodoqueDone: false,
    bodoqueTrashFound: 0,
    sergioDone: false,
    eugenioDone: false,
    benavidesEscapeDone: false,
    antennaDecoded: false,
    skateChallengeDone: false,
    cafeDefenseDone: false,
    poolWins: 0,
    capoShown: false,
    // Jefes especiales y ocultos
    electroDefeated: false,
    electroPower: false,
    sansDefeated: false,
    psychoAlonsoDefeated: false,
    // Poderes y enfriamientos
    gammaPower: false,
    shieldPower: false,
    chainPower: false,
    boneBlasterPower: false,
    psychoPower: false,
    gammaCD: 0,
    shieldCD: 0,
    chainCD: 0,
    boneBlasterCD: 0,
    shieldAuraTimer: 0,
    perfectDodgeTimer: 0,
    // Técnicas consumibles
    kamejaOwned: false,
    kamejaActive: false,
    kamejaUsesTotal: 0,
    genkidamaOwned: false,
    genkidamaActive: false,
    // Rastreo de misión activa
    trackedMissionIdx: 0
  };

  Object.keys(defaultsV8).forEach(k => {
    if (state[k] === undefined || state[k] === null) state[k] = defaultsV8[k];
  });
  if (!(state.dogsPetted instanceof Set)) state.dogsPetted = new Set();
  if (!(state.storyClues instanceof Set)) state.storyClues = new Set();
  if (!(state.eggs instanceof Set)) state.eggs = new Set();
}

// Audio auxiliar compatible con buses de audio.js v8 (solo define si faltan)
function initSeniorAudioFX() {
  if (typeof audio === 'undefined' || !audio) return;
  const bind = (name, fn) => { if (typeof audio[name] !== 'function') audio[name] = fn; };

  bind('playDrift', function () {
    this.tone(420, 310, 0.14, 'sawtooth', 0.024, 0, 'sfx');
    this.tone(780, 620, 0.12, 'triangle', 0.018, 0.02, 'sfx');
  });
  bind('playRockSmash', function () {
    this.tone(110, 26, 0.48, 'sawtooth', 0.14, 0, 'sfx', { priority: true });
    this.tone(72, 20, 0.56, 'square', 0.10, 0.04, 'sfx');
    this.tone(240, 58, 0.28, 'triangle', 0.08, 0.08, 'sfx');
  });
  bind('playThunderclap', function () {
    this.tone(360, 38, 0.55, 'sawtooth', 0.15, 0, 'sfx', { priority: true });
    this.tone(920, 110, 0.36, 'square', 0.09, 0.02, 'sfx');
    this.tone(60, 18, 0.68, 'sine', 0.14, 0.05, 'sfx');
  });
  bind('playElectroZap', function () {
    this.tone(1480, 240, 0.14, 'sawtooth', 0.08, 0, 'sfx');
    this.tone(2280, 460, 0.10, 'square', 0.05, 0.02, 'sfx');
    this.tone(960, 170, 0.16, 'sawtooth', 0.07, 0.05, 'sfx');
  });
  bind('playElectroStorm', function () {
    this.tone(180, 40, 0.95, 'sawtooth', 0.14, 0, 'sfx', { priority: true });
    this.tone(1720, 310, 0.36, 'square', 0.075, 0.06, 'sfx');
    this.tone(2520, 500, 0.28, 'sawtooth', 0.06, 0.18, 'sfx');
    this.tone(86, 24, 1.10, 'sine', 0.15, 0.22, 'sfx');
  });
  bind('playKiCharge', function () {
    this.tone(140, 520, 1.15, 'sawtooth', 0.08, 0, 'sfx', { priority: true });
    this.tone(210, 780, 1.25, 'sine', 0.07, 0.12, 'sfx');
    this.tone(320, 1280, 1.15, 'triangle', 0.06, 0.35, 'sfx');
    this.tone(70, 165, 1.45, 'square', 0.05, 0.05, 'sfx');
  });
  bind('playKamehamehaBlast', function () {
    this.tone(110, 34, 2.25, 'sawtooth', 0.16, 0, 'sfx', { priority: true });
    this.tone(220, 64, 2.05, 'square', 0.11, 0.04, 'sfx');
    this.tone(900, 200, 1.75, 'sawtooth', 0.09, 0.08, 'sfx');
    this.tone(1600, 360, 1.45, 'triangle', 0.07, 0.14, 'sfx');
    this.tone(56, 20, 2.45, 'sine', 0.16, 0.05, 'sfx');
  });
  bind('playGasterCharge', function () {
    this.tone(215, 900, 0.38, 'sawtooth', 0.055, 0, 'sfx');
    this.tone(325, 1360, 0.34, 'sine', 0.045, 0.06, 'sfx');
  });
  bind('playGasterFire', function () {
    this.tone(940, 92, 0.60, 'sawtooth', 0.13, 0, 'sfx', { priority: true });
    this.tone(138, 46, 0.64, 'square', 0.10, 0.03, 'sfx');
    this.tone(1260, 230, 0.42, 'triangle', 0.065, 0.05, 'sfx');
  });
  bind('playSansDodge', function () {
    this.tone(620, 980, 0.09, 'triangle', 0.06, 0, 'sfx');
    this.tone(980, 420, 0.11, 'sine', 0.05, 0.07, 'sfx');
  });
  bind('playPsychoLaugh', function () {
    [520, 680, 490, 760, 460, 840, 430].forEach((f, i) => {
      this.tone(f, f * 0.76, 0.08, 'sawtooth', 0.06, i * 0.07, 'voice');
    });
  });
  bind('playGlitch', function () {
    [190, 1240, 88, 920, 240, 1520].forEach((f, i) => {
      this.tone(f, f * 1.25, 0.042, 'square', 0.052, i * 0.032, 'sfx');
    });
  });
  bind('playHellThunder', function () {
    this.tone(90, 24, 0.95, 'sawtooth', 0.10, 0, 'sfx', { priority: true });
    this.tone(165, 36, 0.75, 'triangle', 0.07, 0.12, 'sfx');
    this.tone(54, 18, 0.85, 'sine', 0.12, 0.20, 'sfx');
  });
  bind('playSkateOllie', function () {
    this.tone(180, 520, 0.09, 'triangle', 0.06, 0, 'sfx');
    this.tone(920, 440, 0.06, 'square', 0.03, 0.03, 'sfx');
  });
  bind('playParry', function () {
    this.tone(880, 1760, 0.16, 'sine', 0.095, 0, 'sfx', { priority: true });
    this.tone(1320, 2240, 0.22, 'triangle', 0.075, 0.05, 'sfx');
    this.tone(1760, 2640, 0.18, 'sine', 0.05, 0.10, 'sfx');
  });
  bind('playPoolClack', function (pwr = 1) {
    const v = Math.min(0.11, 0.03 + pwr * 0.065);
    this.tone(1380, 700, 0.045, 'triangle', v, 0, 'sfx');
    this.tone(2450, 1080, 0.03, 'sine', v * 0.55, 0.008, 'sfx');
  });
  bind('playPoolPocket', function () {
    this.tone(260, 105, 0.14, 'sine', 0.085, 0, 'sfx');
    this.tone(520, 820, 0.12, 'triangle', 0.05, 0.08, 'sfx');
  });
  bind('playBodoqueVoice', function () {
    this.tone(210, 165, 0.08, 'sawtooth', 0.06, 0, 'voice');
    this.tone(185, 230, 0.07, 'triangle', 0.05, 0.06, 'voice');
  });
}

// ==================== 2. MOTOR DE VFX 3D AAA ====================
const particles = [];
const particlePool = [];
const particleGeometry = new THREE.OctahedronGeometry(1, 0);
const MAX_ACTIVE_PARTICLES = 900;
const projectiles = [];
const vfxEffects = [];

function disposeVFXObject(root) {
  if (!root) return;
  root.traverse(node => {
    if (node.geometry && typeof node.geometry.dispose === 'function') node.geometry.dispose();
    if (!node.material) return;
    if (Array.isArray(node.material)) node.material.forEach(m => m && m.dispose && m.dispose());
    else if (typeof node.material.dispose === 'function') node.material.dispose();
  });
}

function spawnParticles(pos, count, color, speed = 4, up = 3.5, life = 0.65, size = 0.2) {
  const spawnCount = Math.min(Math.max(0, count), MAX_ACTIVE_PARTICLES - particles.length);
  for (let i = 0; i < spawnCount; i++) {
    const m = particlePool.pop() || new THREE.Mesh(
      particleGeometry,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
    );
    m.material.color.set(color);
    m.material.opacity = 0.95;
    m.scale.setScalar(size);
    m.visible = true;
    m.position.copy(pos);
    const a = Math.random() * Math.PI * 2;
    const sp = (0.3 + Math.random() * 0.7) * speed;
    scene.add(m);
    particles.push({
      mesh: m,
      vel: new THREE.Vector3(Math.cos(a) * sp, (0.4 + Math.random() * 0.8) * up, Math.sin(a) * sp),
      life, maxLife: life, size
    });
  }
}

function spawnVolumetricBeam3D(startPos, endPos, opts = {}) {
  const coreCol = opts.coreColor ?? 0xffffff;
  const outerCol = opts.outerColor ?? 0x00f5ff;
  const radius = opts.radius ?? 0.42;
  const duration = opts.duration ?? 0.36;
  const ringCount = opts.rings ?? 5;

  const dir = endPos.clone().sub(startPos);
  const len = Math.max(1.5, dir.length());
  const group = new THREE.Group();
  group.position.copy(startPos);
  group.lookAt(endPos);

  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.42, radius * 0.56, len, 12),
    new THREE.MeshBasicMaterial({ color: coreCol, transparent: true, opacity: 0.98 })
  );
  core.rotation.x = Math.PI / 2;
  core.position.z = len * 0.5;
  group.add(core);

  const sheath = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.95, radius * 1.45, len, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: outerCol, transparent: true, opacity: 0.55,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
    })
  );
  sheath.rotation.x = Math.PI / 2;
  sheath.position.z = len * 0.5;
  group.add(sheath);

  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.65, 12, 10),
    new THREE.MeshBasicMaterial({ color: outerCol, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  muzzle.position.z = 0.25;
  group.add(muzzle);

  const rings = [];
  for (let i = 0; i < ringCount; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(radius * (1.25 + (i % 2) * 0.45), radius * 0.14, 6, 18),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? coreCol : outerCol, transparent: true, opacity: 0.85 })
    );
    r.position.z = (len / (ringCount + 1)) * (i + 1);
    group.add(r);
    rings.push(r);
  }

  const zigPts = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const ang = f * Math.PI * 6;
    const rad = radius * 1.55;
    zigPts.push(new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad, f * len));
  }
  const arcLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(zigPts),
    new THREE.LineBasicMaterial({ color: coreCol, transparent: true, opacity: 0.9 })
  );
  group.add(arcLine);

  const pLight = new THREE.PointLight(outerCol, 3.6, 22);
  pLight.position.z = Math.min(6, len * 0.35);
  group.add(pLight);

  scene.add(group);
  vfxEffects.push({
    kind: 'beam', mesh: group, core, sheath, muzzle, rings, arcLine, pLight,
    life: duration, maxLife: duration
  });
  return group;
}

function spawnLightningArc3D(startPos, endPos, color = 0x00f5ff, duration = 0.26, jitter = 0.85) {
  const segs = 8;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const j = (i === 0 || i === segs) ? 0 : jitter;
    pts.push(new THREE.Vector3(
      startPos.x + (endPos.x - startPos.x) * f + (Math.random() - 0.5) * j,
      startPos.y + (endPos.y - startPos.y) * f + (Math.random() - 0.5) * j * 0.6,
      startPos.z + (endPos.z - startPos.z) * f + (Math.random() - 0.5) * j
    ));
  }
  const g = new THREE.Group();
  const mainBolt = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })
  );
  const glowPts = pts.map(p => p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.16)));
  const outerBolt = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(glowPts),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.88 })
  );
  g.add(mainBolt, outerBolt);
  scene.add(g);
  vfxEffects.push({ kind: 'arc', mesh: g, lines: [mainBolt, outerBolt], life: duration, maxLife: duration });
}

function spawnSlashArc3D(originPos, rotY, color = 0xffd166, radius = 2.4, isFullSpin = false) {
  const arcAngle = isFullSpin ? Math.PI * 1.95 : Math.PI * 0.82;
  const geo = new THREE.RingGeometry(radius * 0.52, radius, 20, 1, -arcAngle / 2, arcAngle);
  const mat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.88, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  const wrap = new THREE.Group();
  wrap.position.set(originPos.x, originPos.y + 1.15, originPos.z);
  wrap.rotation.y = rotY;
  wrap.rotation.z = isFullSpin ? 0 : (Math.random() - 0.5) * 0.45;
  wrap.add(mesh);
  scene.add(wrap);
  vfxEffects.push({ kind: 'slash', mesh: wrap, mat, spinDir: isFullSpin ? 14 : 6.5, life: 0.22, maxLife: 0.22 });
}

function spawnShockwave3D(pos, color = 0x70e000, maxRadius = 10, duration = 0.45) {
  const mat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.88, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.0, 28), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(pos.x, pos.y + 0.18, pos.z);
  scene.add(ring);
  vfxEffects.push({ kind: 'shock', mesh: ring, mat, maxRadius, life: duration, maxLife: duration });
}

function updateVFXEffects(dt) {
  for (let i = vfxEffects.length - 1; i >= 0; i--) {
    const fx = vfxEffects[i];
    fx.life -= dt;
    const ratio = Math.max(0, fx.life / fx.maxLife);
    if (fx.kind === 'beam') {
      const pulse = (0.35 + ratio * 0.65) * (0.92 + Math.sin(fx.life * 65) * 0.12);
      fx.core.scale.set(pulse, 1, pulse);
      fx.sheath.scale.set(pulse * 1.1, 1, pulse * 1.1);
      fx.core.material.opacity = ratio;
      fx.sheath.material.opacity = ratio * 0.55;
      fx.muzzle.scale.setScalar(0.5 + ratio * 0.8);
      fx.muzzle.material.opacity = ratio * 0.85;
      fx.arcLine.rotation.z += dt * 16;
      fx.arcLine.material.opacity = ratio;
      fx.pLight.intensity = 3.6 * ratio;
      fx.rings.forEach((r, idx) => { r.rotation.z += dt * (8 + idx * 2); r.scale.setScalar(0.6 + (1 - ratio) * 0.7); });
    } else if (fx.kind === 'arc') {
      fx.lines.forEach(l => { l.material.opacity = ratio; });
    } else if (fx.kind === 'slash') {
      fx.mesh.rotation.y += fx.spinDir * dt;
      fx.mesh.scale.setScalar(0.85 + (1 - ratio) * 0.45);
      fx.mat.opacity = ratio * 0.9;
    } else if (fx.kind === 'shock') {
      const sc = 1 + (1 - ratio) * fx.maxRadius;
      fx.mesh.scale.setScalar(sc);
      fx.mat.opacity = ratio * 0.85;
    }
    if (fx.life <= 0) {
      scene.remove(fx.mesh);
      disposeVFXObject(fx.mesh);
      vfxEffects.splice(i, 1);
    }
  }
}

function spawnFloatingNum(worldPos, text, color = '#ffd166') {
  const v = worldPos.clone().project(camera);
  if (v.z > 1) return;
  const el = document.createElement('div');
  el.className = 'dmg-num';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${(v.x * 0.5 + 0.5) * window.innerWidth}px`;
  el.style.top = `${(-v.y * 0.5 + 0.5) * window.innerHeight}px`;
  const fl = document.getElementById('floating-layer');
  if (fl) fl.appendChild(el);
  setTimeout(() => el.remove(), 880);
}

// ==================== 3. PERFILES DEL ESCUADRÓN Y RETRATOS 2D HD ====================
const SQUAD = [
  {
    id: 0, name: "Jesús", title: "El Papi God", voicePitch: 300, voiceType: 'sine',
    hoodieColor: "#3a3d45", hoodUp: false, hasHoodie: true, hasGlasses: false,
    hairStyle: "messy", poloColor: "#26282e", pantsColor: 0x1b1d24, skinColor: "#d9a482",
    buildW: 1.04, backpackColor: 0x2b2d42, isPapiGod: true, hunch: 0, accentColor: 0xffd166
  },
  {
    id: 1, name: "Alonso", title: "PC Gamer (Escoliosis)", voicePitch: 375, voiceType: 'triangle',
    hoodieColor: "#171920", hoodUp: true, hasHoodie: true, hasGlasses: true,
    hairStyle: "curly", poloColor: "#7b1e32", pantsColor: 0x16181f, skinColor: "#dfab87",
    buildW: 0.98, backpackColor: 0x06d6a0, hunch: 0.24, accentColor: 0x06d6a0
  },
  {
    id: 2, name: "Frank", title: "Chill & Play 5", voicePitch: 430, voiceType: 'triangle',
    hoodieColor: "#d62828", hoodUp: false, hasHoodie: false, hasGlasses: true,
    hairStyle: "bangs", poloColor: "#d62828", pantsColor: 0x2f3542, skinColor: "#d69e7a",
    buildW: 1.12, backpackColor: 0x1d3557, hunch: 0, accentColor: 0x4cc9f0
  },
  {
    id: 3, name: "Rudolf", title: "Contactos & Abrazos", voicePitch: 395, voiceType: 'square',
    hoodieColor: "#1d1f26", hoodUp: false, hasHoodie: true, hasGlasses: false,
    hairStyle: "bangs", poloColor: "#a4161a", pantsColor: 0x2b3a55, skinColor: "#e2b08d",
    buildW: 1.02, backpackColor: 0x3a86ff, hunch: 0, accentColor: 0x70e000
  }
];

function drawPortrait(cEl, p) {
  if (!cEl || !p) return;
  const ctx = cEl.getContext('2d'), w = cEl.width, h = cEl.height;
  ctx.clearRect(0, 0, w, h);

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, p.bgTop || (p.isElectro ? '#003566' : (p.isRabbit ? '#6a040f' : (p.isSans ? '#03045e' : '#3c2547'))));
  g.addColorStop(1, p.bgBot || '#120f1c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

  const halo = ctx.createRadialGradient(48, 46, 6, 48, 46, 40);
  halo.addColorStop(0, 'rgba(255,255,255,0.16)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h);

  if (p.isDog) {
    ctx.fillStyle = p.furColor || '#d4a373';
    ctx.beginPath(); ctx.arc(48, 54, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.earColor || '#8d5b3e';
    ctx.beginPath(); ctx.ellipse(27, 46, 8, 16, 0.3, 0, Math.PI * 2); ctx.ellipse(69, 46, 8, 16, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1715';
    ctx.beginPath(); ctx.arc(39, 50, 3.5, 0, Math.PI * 2); ctx.arc(57, 50, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(48, 60, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff4d8d';
    ctx.beginPath(); ctx.arc(48, 70, 5, 0, Math.PI); ctx.fill();
    return;
  }

  if (p.isSans) {
    ctx.fillStyle = '#1d70f2'; ctx.beginPath(); ctx.roundRect(14, 68, 68, 34, 16); ctx.fill();
    ctx.fillStyle = '#e9ecef'; ctx.beginPath(); ctx.ellipse(48, 70, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f8f9fa'; ctx.beginPath(); ctx.arc(48, 46, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(30, 52, 36, 14);
    ctx.fillStyle = '#09090d';
    ctx.beginPath(); ctx.arc(39, 46, 5.5, 0, Math.PI * 2); ctx.arc(57, 46, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#00f5ff';
    ctx.beginPath(); ctx.arc(57, 46, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#09090d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(35, 60); ctx.lineTo(61, 60); ctx.stroke();
    return;
  }

  if (p.isRabbit) {
    ctx.fillStyle = '#d00000';
    ctx.beginPath(); ctx.ellipse(34, 20, 7, 22, -0.18, 0, Math.PI * 2); ctx.ellipse(62, 20, 7, 22, 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff758f';
    ctx.beginPath(); ctx.ellipse(34, 22, 3.5, 14, -0.18, 0, Math.PI * 2); ctx.ellipse(62, 22, 3.5, 14, 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1b22'; ctx.beginPath(); ctx.roundRect(18, 68, 60, 30, 14); ctx.fill();
    ctx.fillStyle = '#f8f9fa'; ctx.fillRect(22, 74, 52, 5); ctx.fillRect(22, 84, 52, 5);
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.ellipse(48, 52, 21, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(39, 48, 6, 0, Math.PI * 2); ctx.arc(57, 48, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(40, 49, 2.8, 0, Math.PI * 2); ctx.arc(58, 49, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b51724'; ctx.fillRect(32, 41, 14, 5); ctx.fillRect(50, 41, 14, 5);
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(48, 58, 5.5, 3.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(41, 66); ctx.lineTo(55, 64); ctx.stroke();
    ctx.fillStyle = '#06d6a0'; ctx.beginPath(); ctx.arc(76, 72, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#333'; ctx.fillRect(74, 78, 4, 16);
    return;
  }

  if (p.isElectro) {
    ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 3;
    [[14, 24, 30, 38], [82, 20, 66, 36], [12, 70, 28, 62], [84, 72, 68, 62]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo((x1 + x2) / 2, y1 + 10); ctx.lineTo(x2, y2); ctx.stroke();
    });
    ctx.fillStyle = '#0d1b2a'; ctx.beginPath(); ctx.roundRect(14, 68, 68, 34, 16); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(32, 72); ctx.lineTo(48, 86); ctx.lineTo(64, 72); ctx.stroke();
    const eg = ctx.createRadialGradient(48, 46, 4, 48, 46, 26);
    eg.addColorStop(0, '#a8f9ff'); eg.addColorStop(0.55, '#00b4d8'); eg.addColorStop(1, '#023e8a');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(48, 48, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(24, 44); ctx.lineTo(36, 36); ctx.lineTo(48, 18); ctx.lineTo(60, 36); ctx.lineTo(72, 44);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(39, 48, 5, 3.5, 0.2, 0, Math.PI * 2); ctx.ellipse(57, 48, 5, 3.5, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(48, 63, 7, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    return;
  }

  if (p.isUfo) {
    ctx.fillStyle = '#06d6a0'; ctx.beginPath(); ctx.ellipse(48, 52, 24, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(38, 48, 7, 10, -0.25, 0, Math.PI * 2); ctx.ellipse(58, 48, 7, 10, 0.25, 0, Math.PI * 2); ctx.fill();
    return;
  }

  if (p.longHair) {
    ctx.fillStyle = p.hairColor || '#2b1810';
    ctx.beginPath(); ctx.roundRect(22, 34, 52, 54, 16); ctx.fill();
  }
  ctx.fillStyle = p.isHulk ? '#2b9348' : (p.hasHoodie ? p.hoodieColor : (p.poloColor || '#d62828'));
  ctx.beginPath(); ctx.roundRect(14, 68, 68, 34, 18); ctx.fill();
  if (p.hasHoodie && p.hoodUp) { ctx.fillStyle = p.hoodieColor; ctx.beginPath(); ctx.arc(48, 46, 30, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = p.isHulk ? '#55a630' : (p.skinColor || '#dfab87');
  ctx.beginPath(); ctx.arc(48, 48, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.hairColor || '#1b1715'; ctx.beginPath(); ctx.arc(48, 38, 22, Math.PI, Math.PI * 2); ctx.fill();
  if (p.hairStyle === 'messy' || p.hairStyle === 'curly') {
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(48 + i * 8, 33 + Math.abs(i) * 1.5, 7, 0, Math.PI * 2); ctx.fill(); }
  } else ctx.fillRect(28, 28, 40, 10);
  if (p.hasCap) {
    ctx.fillStyle = p.capColor || '#1d3557';
    ctx.beginPath(); ctx.arc(48, 34, 23, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(46, 31, 30, 6);
  }
  ctx.fillStyle = p.isHulk ? '#d9ed92' : '#1b1715';
  ctx.beginPath(); ctx.arc(39, 49, 3.2, 0, Math.PI * 2); ctx.arc(57, 49, 3.2, 0, Math.PI * 2); ctx.fill();
  if (p.hasGlasses) {
    ctx.strokeStyle = '#111'; ctx.lineWidth = 2.8;
    ctx.strokeRect(30, 42, 16, 12); ctx.strokeRect(50, 42, 16, 12);
    ctx.beginPath(); ctx.moveTo(46, 48); ctx.lineTo(50, 48); ctx.stroke();
  }
  if (p.isBully || p.isHulk) {
    ctx.strokeStyle = '#111'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(31, 41); ctx.lineTo(45, 45); ctx.moveTo(65, 41); ctx.lineTo(51, 45); ctx.stroke();
  }
  ctx.strokeStyle = p.isHulk ? '#1b4332' : '#5c2b29'; ctx.lineWidth = 2.2; ctx.beginPath();
  if (p.isBully || p.isHulk) ctx.arc(48, 63, 7, 1.15 * Math.PI, 1.85 * Math.PI);
  else ctx.arc(48, 56, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  if (p.isPapiGod) { ctx.fillStyle = '#ffd166'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('✦', 72, 24); }
  if (p.isHeart) { ctx.fillStyle = '#ff4d8d'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('❤', 70, 24); }
}

document.querySelectorAll('canvas[data-pchar]').forEach(c => drawPortrait(c, SQUAD[parseInt(c.dataset.pchar, 10)]));

// ==================== 4. FÁBRICA 3D ESTILIZADA v8 ====================
function makeFaceTex(p) {
  return makeTex(256, 256, (ctx) => {
    if (p.isElectro) {
      const g = ctx.createRadialGradient(128, 128, 15, 128, 128, 135);
      g.addColorStop(0, '#a8f9ff'); g.addColorStop(0.6, '#0096c7'); g.addColorStop(1, '#03045e');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(20, 40); ctx.lineTo(70, 90); ctx.lineTo(40, 150); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(236, 40); ctx.lineTo(186, 95); ctx.lineTo(220, 160); ctx.stroke();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(26, 105); ctx.lineTo(86, 86); ctx.lineTo(128, 22); ctx.lineTo(170, 86); ctx.lineTo(230, 105); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(82, 122, 24, 14, 0.2, 0, Math.PI * 2); ctx.ellipse(174, 122, 24, 14, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(128, 198, 28, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      return;
    }
    if (p.isRabbit) {
      ctx.fillStyle = '#e63946'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(82, 118, 26, 0, Math.PI * 2); ctx.arc(174, 118, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111111';
      ctx.beginPath(); ctx.arc(86, 122, 11, 0, Math.PI * 2); ctx.arc(178, 122, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b51724'; ctx.fillRect(52, 88, 60, 22); ctx.fillRect(144, 88, 60, 22);
      ctx.fillStyle = '#111111'; ctx.beginPath(); ctx.ellipse(128, 160, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#111'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(96, 196); ctx.lineTo(160, 190); ctx.stroke();
      return;
    }

    const baseSkin = p.isHulk ? '#55a630' : (p.skinColor || '#dfab87');
    ctx.fillStyle = baseSkin; ctx.fillRect(0, 0, 256, 256);
    const shade = ctx.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, 'rgba(0,0,0,0.08)');
    shade.addColorStop(0.5, 'rgba(255,255,255,0.04)');
    shade.addColorStop(1, 'rgba(0,0,0,0.14)');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#1b1715';
    if (p.isBully || p.isHulk) {
      ctx.beginPath(); ctx.moveTo(48, 82); ctx.lineTo(108, 100); ctx.lineTo(108, 110); ctx.lineTo(48, 92); ctx.fill();
      ctx.beginPath(); ctx.moveTo(208, 82); ctx.lineTo(148, 100); ctx.lineTo(148, 110); ctx.lineTo(208, 92); ctx.fill();
    } else {
      ctx.fillRect(54, 90, 50, 9); ctx.fillRect(152, 90, 50, 9);
    }

    ctx.fillStyle = p.isHulk ? '#d9ed92' : '#ffffff';
    ctx.beginPath(); ctx.ellipse(80, 120, 18, 14, 0, 0, Math.PI * 2); ctx.ellipse(176, 120, 18, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.isHulk ? '#1b4332' : '#1b1715';
    ctx.beginPath(); ctx.arc(80, 120, 9.5, 0, Math.PI * 2); ctx.arc(176, 120, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(84, 115, 3.2, 0, Math.PI * 2); ctx.arc(180, 115, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(76, 124, 1.8, 0, Math.PI * 2); ctx.arc(172, 124, 1.8, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = 'rgba(110,55,35,0.22)';
    ctx.beginPath(); ctx.ellipse(128, 146, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (p.isHeart) {
      ctx.fillStyle = 'rgba(255, 77, 141, 0.34)';
      ctx.beginPath(); ctx.arc(54, 150, 16, 0, Math.PI * 2); ctx.arc(202, 150, 16, 0, Math.PI * 2); ctx.fill();
    }
    if (p.hasGlasses) {
      ctx.strokeStyle = '#101014'; ctx.lineWidth = 8;
      ctx.strokeRect(46, 98, 66, 40); ctx.strokeRect(144, 98, 66, 40);
      ctx.beginPath(); ctx.moveTo(112, 116); ctx.lineTo(144, 116); ctx.stroke();
    }

    ctx.strokeStyle = p.isHulk ? '#1b4332' : '#5c2b29'; ctx.lineWidth = 5.5; ctx.beginPath();
    if (p.isBully || p.isHulk) ctx.arc(128, 194, 24, 1.15 * Math.PI, 1.85 * Math.PI);
    else ctx.arc(128, 174, 22, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();
  });
}

function makeTorsoTex(p) {
  return makeTex(256, 256, (ctx) => {
    if (p.isElectro) {
      ctx.fillStyle = '#0b132b'; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(128, 18); ctx.lineTo(84, 128); ctx.lineTo(144, 128); ctx.lineTo(108, 236); ctx.stroke();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5;
      ctx.strokeRect(26, 26, 204, 204);
      return;
    }
    if (p.isRabbit) {
      for (let y = 0; y < 256; y += 32) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#111116' : '#f8f9fa';
        ctx.fillRect(0, y, 256, 32);
      }
      ctx.fillStyle = '#2b9348'; ctx.fillRect(114, 14, 28, 152);
      return;
    }
    if (p.isHulk) {
      ctx.fillStyle = '#38b000'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#1d1f26';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(75, 0); ctx.lineTo(42, 68); ctx.lineTo(0, 44); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(256, 0); ctx.lineTo(181, 0); ctx.lineTo(214, 68); ctx.lineTo(256, 44); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1b4332'; ctx.lineWidth = 7;
      ctx.strokeRect(30, 32, 84, 58); ctx.strokeRect(142, 32, 84, 58);
      ctx.strokeRect(62, 110, 132, 34); ctx.strokeRect(62, 152, 132, 34);
      ctx.strokeStyle = '#b5e48c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(45, 50); ctx.lineTo(72, 74); ctx.moveTo(210, 50); ctx.lineTo(182, 74); ctx.stroke();
      return;
    }
    if (p.hasHoodie) {
      ctx.fillStyle = p.hoodieColor || '#191b22'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(124, 16, 8, 240);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.roundRect(42, 178, 172, 62, 14); ctx.fill();
      ctx.strokeStyle = '#dee2e6'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(104, 16); ctx.lineTo(102, 108); ctx.moveTo(152, 16); ctx.lineTo(154, 108); ctx.stroke();
      if (p.shirtText) {
        ctx.fillStyle = '#06d6a0'; ctx.font = 'bold 21px monospace'; ctx.fillText(p.shirtText, 24, 158);
      }
    } else {
      ctx.fillStyle = p.poloColor || '#d62828'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(92, 0, 72, 22);
      ctx.fillStyle = '#ffd166'; ctx.fillRect(166, 46, 42, 42);
      ctx.fillStyle = '#7b1e32'; ctx.font = 'bold 14px Fredoka, sans-serif'; ctx.fillText('011', 173, 72);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px Fredoka, sans-serif'; ctx.fillText(p.shirtText || 'CBTIS 011', 26, 128);
    }
  });
}

function buildCharMesh(p) {
  const root = new THREE.Group();
  const bodyWrap = new THREE.Group();
  root.add(bodyWrap);
  const wS = p.buildW || 1.0, sc = p.scale || 1.0;
  bodyWrap.scale.setScalar(sc);

  const shadowBlob = new THREE.Mesh(
    new THREE.CircleGeometry(0.50 * wS, 16),
    new THREE.MeshBasicMaterial({ color: p.isElectro ? 0x00f5ff : (p.isHulk ? 0x38b000 : 0x000000), transparent: true, opacity: p.isElectro ? 0.48 : 0.30 })
  );
  shadowBlob.rotation.x = -Math.PI / 2;
  shadowBlob.position.y = 0.02;
  root.add(shadowBlob);

  const skinM = p.isElectro
    ? new THREE.MeshBasicMaterial({ color: 0x00d9ff })
    : new THREE.MeshStandardMaterial({ color: p.isHulk ? 0x55a630 : (p.isRabbit ? 0xe63946 : (p.skinColor || 0xdfab87)), roughness: 0.72, metalness: 0.05 });
  const hairM = new THREE.MeshStandardMaterial({ color: p.isRabbit ? 0xe63946 : (p.hairColor || 0x1b1715), roughness: 0.78 });
  const pantsM = new THREE.MeshStandardMaterial({ color: p.isHulk ? 0x5a189a : (p.isElectro ? 0x0b132b : (p.pantsColor || 0x1b1d24)), roughness: 0.8 });
  const shoeM = new THREE.MeshStandardMaterial({ color: p.isHulk ? 0x38b000 : (p.isElectro ? 0xffd166 : 0xf8f9fa), roughness: 0.45 });
  const soleM = new THREE.MeshLambertMaterial({ color: 0x16161d });
  const hM = new THREE.MeshStandardMaterial({ color: p.hoodieColor || 0x191b22, roughness: 0.75 });
  const tM = p.isElectro ? new THREE.MeshBasicMaterial({ map: makeTorsoTex(p) }) : new THREE.MeshStandardMaterial({ map: makeTorsoTex(p), roughness: 0.7 });
  const fM = p.isElectro ? new THREE.MeshBasicMaterial({ map: makeFaceTex(p) }) : new THREE.MeshStandardMaterial({ map: makeFaceTex(p), roughness: 0.65 });
  const sideM = p.isElectro
    ? new THREE.MeshStandardMaterial({ color: 0x0d1b2a, roughness: 0.4, metalness: 0.4 })
    : (p.isHulk ? skinM : (p.hasHoodie ? hM : new THREE.MeshStandardMaterial({ color: p.poloColor || 0xd62828, roughness: 0.72 })));

  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.64 * wS, 0.22, 0.36 * wS), pantsM);
  pelvis.position.y = 0.74;
  bodyWrap.add(pelvis);

  const upper = new THREE.Group();
  upper.position.y = 0.80;
  if (p.hunch) upper.rotation.x = p.hunch;
  bodyWrap.add(upper);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68 * wS, 0.80, 0.38 * wS), [sideM, sideM, sideM, sideM, tM, sideM]);
  torso.position.y = 0.40; torso.castShadow = true; upper.add(torso);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 10), skinM);
  neck.position.y = 0.86; upper.add(neck);

  if (p.isHulk) {
    [-0.26, 0.26].forEach(tx => {
      const trap = new THREE.Mesh(new THREE.SphereGeometry(0.28 * wS, 10, 8), skinM);
      trap.position.set(tx * wS, 0.78, -0.02); upper.add(trap);
    });
  } else if (p.hasHoodie && !p.hoodUp) {
    const hoodBack = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 8, 14), hM);
    hoodBack.rotation.x = Math.PI / 2.2; hoodBack.position.set(0, 0.80, -0.10); upper.add(hoodBack);
  }

  if (p.backpackColor) {
    const bpMat = new THREE.MeshStandardMaterial({ color: p.backpackColor, roughness: 0.7 });
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.22), bpMat);
    bp.position.set(0, 0.42, -0.28 * wS); bp.castShadow = true; upper.add(bp);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.08), new THREE.MeshLambertMaterial({ color: 0x16161d }));
    pocket.position.set(0, 0.26, -0.40 * wS); upper.add(pocket);
    [-0.24, 0.24].forEach(sx => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.44 * wS), bpMat);
      strap.position.set(sx * wS, 0.48, -0.02); upper.add(strap);
    });
  }

  const headG = new THREE.Group();
  headG.position.y = 1.18;
  const headB = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), [skinM, skinM, hairM, skinM, fM, hairM]);
  headB.castShadow = true; headG.add(headB);

  if (!p.isRabbit && !p.isElectro) {
    [-0.29, 0.29].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.10), skinM);
      ear.position.set(ex, -0.02, 0.02); headG.add(ear);
    });
    const hTop = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.16, 0.61), hairM);
    hTop.position.set(0, 0.30, -0.02); headG.add(hTop);
    if (p.hairStyle === 'messy' || p.hairStyle === 'curly') {
      for (let i = -2; i <= 2; i++) {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 7), hairM);
        tuft.position.set(i * 0.12, 0.34 + (i % 2 === 0 ? 0.03 : 0), 0.18 - Math.abs(i) * 0.03);
        headG.add(tuft);
      }
    } else {
      const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.13, 0.12), hairM);
      bangs.position.set(0, 0.22, 0.27); headG.add(bangs);
    }
  }

  if (p.longHair) {
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.80, 0.22), hairM);
    backHair.position.set(0, -0.08, -0.25); headG.add(backHair);
    [-0.29, 0.29].forEach(sx => {
      const sideLock = new THREE.BoxGeometry(0.10, 0.56, 0.20);
      const lockMesh = new THREE.Mesh(sideLock, hairM);
      lockMesh.position.set(sx, -0.06, 0.02); headG.add(lockMesh);
    });
  }

  if (p.hasCap) {
    const capM = new THREE.MeshStandardMaterial({ color: p.capColor || 0x1d3557, roughness: 0.6 });
    const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.17, 0.62), capM); capTop.position.set(0, 0.33, 0); headG.add(capTop);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.30), capM); visor.position.set(0, 0.24, 0.37); headG.add(visor);
  }

  if (p.hoodUp) {
    const hT = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.68), hM); hT.position.set(0, 0.34, -0.03); headG.add(hT);
    const hB = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.66, 0.14), hM); hB.position.set(0, 0.04, -0.31); headG.add(hB);
    [-0.33, 0.33].forEach(sx => {
      const hS = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.58), hM); hS.position.set(sx, 0.04, -0.04); headG.add(hS);
    });
  }

  if (p.hasGlasses) {
    const gMat = new THREE.MeshStandardMaterial({ color: 0x111116, metalness: 0.7, roughness: 0.25 });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0x90e0ef, transparent: true, opacity: 0.25 });
    [-0.13, 0.13].forEach(gx => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.13, 0.04), gMat);
      frame.position.set(gx, 0.03, 0.295); headG.add(frame);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.09), lensMat);
      lens.position.set(gx, 0.03, 0.318); headG.add(lens);
    });
  }

  if (p.isPapiGod) {
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    spark.position.set(0, 0.56, 0);
    headG.add(spark);
  }

  if (p.hasBook) {
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.42), new THREE.MeshLambertMaterial({ color: 0x7b1e32 }));
    bk.position.set(-0.46, 0.22, 0.24); upper.add(bk);
  }

  if (p.isRabbit) {
    const earOuterM = new THREE.MeshLambertMaterial({ color: 0xd00000 });
    const earInnerM = new THREE.MeshLambertMaterial({ color: 0xff8fa3 });
    [-0.17, 0.17].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.12), earOuterM);
      ear.position.set(ex, 0.62, -0.04); ear.rotation.z = ex < 0 ? 0.16 : -0.16; headG.add(ear);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.54, 0.04), earInnerM);
      inner.position.set(ex, 0.60, 0.03); inner.rotation.z = ex < 0 ? 0.16 : -0.16; headG.add(inner);
    });
    const rTail = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshLambertMaterial({ color: 0xf8f9fa }));
    rTail.position.set(0, 0.12, -0.28); upper.add(rTail);
  }

  let electroRings = null;
  if (p.isElectro) {
    const boltM = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    const arcM = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
    for (let k = 0; k < 5; k++) {
      const ang = -Math.PI * 0.65 + (k / 4) * Math.PI * 1.3;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.56, 4), boltM);
      spike.position.set(Math.sin(ang) * 0.43, 0.12 + Math.cos(ang) * 0.43, 0.18);
      spike.rotation.z = -ang;
      headG.add(spike);
    }
    [-0.28, 0.28].forEach(bx => {
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.88, 8), new THREE.MeshStandardMaterial({ color: 0x1d3557, metalness: 0.85, roughness: 0.18 }));
      coil.position.set(bx, 0.62, -0.34); upper.add(coil);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), arcM);
      tip.position.set(bx, 1.10, -0.34); upper.add(tip);
    });
    electroRings = new THREE.Group();
    const er1 = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 6, 26), arcM);
    const er2 = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.04, 6, 26), boltM);
    er2.rotation.x = Math.PI / 3;
    electroRings.add(er1, er2);
    electroRings.position.y = 1.25;
    bodyWrap.add(electroRings);

    const eLight = new THREE.PointLight(0x00d9ff, 3.0, 20);
    eLight.position.set(0, 1.5, 0.6);
    bodyWrap.add(eLight);
  }

  upper.add(headG);

  function mkArm(s) {
    const pv = new THREE.Group();
    pv.position.set(s * (0.45 * wS), 0.74, 0);
    pv.add(new THREE.Mesh(new THREE.SphereGeometry(0.13 * (p.isHulk ? 1.45 : 1), 8, 7), sideM));
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.20 * (p.isHulk ? 1.42 : 1), 0.56, 0.20 * (p.isHulk ? 1.42 : 1)), sideM);
    a.position.y = -0.27; a.castShadow = true; pv.add(a);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.18 * (p.isHulk ? 1.5 : 1), 0.17, 0.18 * (p.isHulk ? 1.5 : 1)), skinM);
    hand.position.y = -0.58; pv.add(hand);
    if (p.isElectro) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 8), new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
      orb.position.y = -0.64; pv.add(orb);
    }
    upper.add(pv);
    return pv;
  }

  function mkLeg(s) {
    const pv = new THREE.Group();
    pv.position.set(s * 0.18 * (p.isHulk ? 1.24 : 1), 0.76, 0);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.24 * (p.isHulk ? 1.32 : 1), 0.62, 0.24 * (p.isHulk ? 1.32 : 1)), pantsM);
    l.position.y = -0.31; l.castShadow = true; pv.add(l);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.13, 0.36), shoeM);
    sh.position.set(0, -0.66, 0.05); pv.add(sh);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.38), soleM);
    sole.position.set(0, -0.73, 0.05); pv.add(sole);
    bodyWrap.add(pv);
    return pv;
  }

  const rArm = mkArm(1);
  if (p.isRabbit) {
    const mic = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), new THREE.MeshLambertMaterial({ color: 0x212529 }));
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
    top.position.y = 0.24; mic.add(stick, top);
    mic.position.set(0, -0.56, 0.24); mic.rotation.x = Math.PI / 3;
    rArm.add(mic);
  }

  const batGroup = new THREE.Group();
  const batBody = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.032, 1.12, 10), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 }));
  const batGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.036, 0.34, 8), new THREE.MeshLambertMaterial({ color: 0x16161d }));
  batGrip.position.y = -0.38;
  batGroup.add(batBody, batGrip);
  batGroup.position.set(0, -0.56, 0.38); batGroup.rotation.x = Math.PI / 3; batGroup.visible = false;
  rArm.add(batGroup);

  const gunMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.19, 0.56), new THREE.MeshStandardMaterial({ color: 0x4cc9f0, metalness: 0.55, roughness: 0.25 }));
  const gunTip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  gunTip.position.z = 0.29; gunMesh.add(gunTip);
  gunMesh.position.set(0, -0.52, 0.30); gunMesh.visible = false;
  rArm.add(gunMesh);

  return {
    root, bodyWrap, upper, headG, batMesh: batGroup, gunMesh, electroRings,
    leftArm: mkArm(-1), rightArm: rArm, leftLeg: mkLeg(-1), rightLeg: mkLeg(1),
    walkPhase: 0, baseScale: sc
  };
}

function buildDogMesh(furHex, earHex, scale = 1.0, collarHex = 0xe63946) {
  const g = new THREE.Group();
  const mFur = new THREE.MeshStandardMaterial({ color: furHex, roughness: 0.82 });
  const mEar = new THREE.MeshStandardMaterial({ color: earHex, roughness: 0.85 });
  const mCol = new THREE.MeshStandardMaterial({ color: collarHex, roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.40, 0.88), mFur);
  body.position.y = 0.44; body.castShadow = true; g.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.36, 0.42), mFur);
  head.position.set(0, 0.72, 0.44); g.add(head);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), mEar);
  snout.position.set(0, 0.65, 0.68); g.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: 0x111111 }));
  nose.position.set(0, 0.70, 0.79); g.add(nose);
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.10, 0.14), mCol);
  collar.position.set(0, 0.56, 0.36); g.add(collar);
  [-0.17, 0.17].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.22, 0.12), mEar);
    ear.position.set(ex, 0.82, 0.40); g.add(ear);
  });
  [[-0.15, 0.28], [0.15, 0.28], [-0.15, -0.28], [0.15, -0.28]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.30, 0.12), mEar);
    leg.position.set(lx, 0.15, lz); g.add(leg);
  });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), mFur);
  tail.position.set(0, 0.66, -0.46); tail.rotation.x = -0.6; g.add(tail);
  g.scale.setScalar(scale);
  return { group: g, tail };
}

// ==================== 5. ESCUADRÓN AUTÓNOMO Y DIÁLOGOS DE 5 ACTOS ====================
function makeTag(parent, name, icon = "💬") {
  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(2.65, 0.58),
    new THREE.MeshBasicMaterial({ map: signTex(`${icon} ${name}`, "", "#14111f", "#ffd166", "#7b1e32"), transparent: true })
  );
  tag.position.set(0, 2.95, 0);
  parent.add(tag);
  return tag;
}

function spawnSquad(charId) {
  if (charId === 3 && state.rudolfInfected && !state.hulkDefeated) {
    showToast("☢️ ¡Rudolf sigue mutado en Hulk detrás del Lab 102! Cúralo primero para recuperarlo.", "#70e000");
    return;
  }
  state.charId = charId;
  document.querySelectorAll('[data-switch]').forEach(b => b.classList.toggle('active', parseInt(b.dataset.switch, 10) === charId));
  if (player.mesh) scene.remove(player.mesh.root);
  player.mesh = buildCharMesh(SQUAD[charId]);
  player.mesh.root.position.copy(player.pos);
  scene.add(player.mesh.root);
  if (typeof equipWeapon === 'function') equipWeapon(state.curWeapon);

  squadAI.forEach(ai => { scene.remove(ai.mesh.root); if (ai.bubbleEl) ai.bubbleEl.remove(); });
  npcs = npcs.filter(n => !n.isSquadAI);
  squadAI = [];

  const startSpots = [
    new THREE.Vector3(2, 0.86, 30),
    new THREE.Vector3(-34, 0.16, -34),
    new THREE.Vector3(-28, 0, 24),
    new THREE.Vector3(-8, 0, 44)
  ];

  SQUAD.filter(s => s.id !== charId && !(s.id === 3 && state.rudolfInfected && !state.hulkDefeated)).forEach(p => {
    const m = buildCharMesh(p);
    m.root.position.copy(startSpots[p.id]);
    const tag = makeTag(m.root, p.name, "⭐");
    scene.add(m.root);

    const bEl = document.createElement('div');
    bEl.className = 'npc-bubble'; bEl.style.display = 'none';
    const fl = document.getElementById('floating-layer');
    if (fl) fl.appendChild(bEl);

    const ai = {
      isSquadAI: true, profile: p, name: p.name, role: p.title, mesh: m, tag,
      pos: startSpots[p.id].clone(), target: startSpots[p.id].clone(),
      state: 'wander', timer: 1 + Math.random() * 3, bubbleEl: bEl, bubbleTimer: 0,
      getDialogue: () => getSquadDialogue(p)
    };
    squadAI.push(ai);
    npcs.push(ai);
  });
  if (typeof updateHUD === 'function') updateHUD();
}

function sayBubble(ai, text, dur = 3.5) {
  if (!ai || !ai.bubbleEl) return;
  ai.bubbleEl.textContent = `${ai.name}: "${text}"`;
  ai.bubbleEl.style.display = 'block';
  ai.bubbleTimer = dur;
}

function getSquadDialogue(p) {
  if (p.id === 0) {
    const clues = state.storyClues ? state.storyClues.size : 0;
    const weps = state.weapons ? state.weapons.filter(Boolean).length : 1;
    const readyUfoPeace = clues >= 4 && state.bullyDefeated && state.superPower && state.rep >= 90;
    const readyUfoWar = state.hulkDefeated && weps >= 3;
    const readyArson = state.pyroKit && state.pranksDone >= 5 && state.carChaseDone;
    const readyFestival = clues >= 4 && state.bullyDefeated && state.hulkDefeated && state.carChaseDone && state.hellQuestDone;

    return {
      text: `¡Qué onda compa! Aquí Jesús coordinando a la banda. Revisa los 5 Actos y los 8 Finales en tu 📱 Celular (L) o lanza un desenlace aquí:\nPistas ${clues}/4 • Fer ${state.bullyDefeated ? '✅' : '❌'} • Hulk ${state.hulkDefeated ? '✅' : '❌'} • Electro ${state.electroDefeated ? '✅' : '❌'} • Auto ${state.carChaseDone ? '✅' : '❌'} • Infierno ${state.hellQuestDone ? '✅' : '❌'}.`,
      choices: [
        {
          label: readyUfoPeace ? "🛸 ¡Lanzar Final 1: OVNI en Paz! (LISTO)" : `🔒 Final 1 Paz (Req: 4 Pistas + Fer + Núcleo + 90 Rep [${state.rep}])`,
          action: () => { if (readyUfoPeace) triggerUfoEnding(true); else showToast("🔒 Abre 📱 Celular (L) -> Finales para ver qué te falta.", "#ef476f"); }
        },
        {
          label: readyUfoWar ? "🔫 ¡Lanzar Final 2: Guerra OVNI! (LISTO)" : `🔒 Final 2 Guerra (Req: Curar a Hulk + 3 Armas [${weps}/3])`,
          action: () => { if (readyUfoWar) triggerUfoEnding(false); else showToast("🔒 Derrota a Hulk Rudolf y desbloquea 3 armas en Tienda (B).", "#ef476f"); }
        },
        {
          label: readyArson ? "🔥 ¡Lanzar Final 3: Caos Total! (LISTO)" : `🔒 Final 3 Caos (Req: Pirotecnia + 5 Travesuras [${state.pranksDone}/5] + Fuga Auto)`,
          action: () => { if (readyArson) triggerArsonEnding(); else showToast("🔒 Te falta Pirotecnia ($300), las 5 travesuras de Román o la Fuga en Auto.", "#ef476f"); }
        },
        {
          label: readyFestival ? "🎉 ¡Lanzar Final 5: Festival Verdadero! (LISTO)" : "🔒 Final 5 Verdadero (Req: Actos I al IV completos)",
          action: () => { if (readyFestival) triggerFestivalEnding(); else showToast("🔒 Completa Pistas, Fer, Hulk, Auto e Infierno.", "#ef476f"); }
        }
      ]
    };
  }
  if (p.id === 1) {
    return {
      text: state.alonsoGalantBuff
        ? "¡Qué onda bro! Ya superé mi miedo con Las Chavas de 4to y hasta encaré a mi ex Katia sin temblar. ¡Prueba mi Relámpago (M) o ahorra para el KAMEJA en la tienda!"
        : "Eh... ¡qué onda! Me urge ayudar a Rudolf en el Lab 102, pero también anda mi ex Katia cerca de la Cafetería y quiero demostrarle a Las Chavas de 4to que ya no salgo huyendo. ¡Úsame con F2!",
      choices: [
        { label: "💘 ¿Cómo completo tu historia personal?", reply: "Cambia a mí con F2, habla con Las Chavas de 4to en el Jardín Central (6, -24), recupera su Aro de Luz y luego encara a Katia (-16, 38)." },
        { label: "⚡ ¿Qué pasó con Mateo en Talleres?", reply: "¡Absorbió 100,000 voltios y se volvió ELECTRO MATEO! En Fase 2 tienes que romper sus 4 generadores." }
      ]
    };
  }
  if (p.id === 2) {
    return {
      text: "¡Qué onda carnal! Todo chill, mejoraron la mesa del Billar El 011 con taco real y bola fantasma. Y aguas: en la tienda (B) metieron el KAMEJA ($1,200) y la Genkidama ($2,200).",
      choices: [
        { label: "🎱 ¿Dónde está el Billar El 011?", reply: "Cruzando a Plaza Dila a la derecha. ¡Ganar ahí cuenta para el Final 4!" },
        { label: "⚡ ¿Dónde está Electro Mateo?", reply: "Afuera de los Talleres de Especialidad (24, -56), rodeado de 4 torres de Tesla." }
      ]
    };
  }
  return {
    text: "¡NO MANCHES COMPAAA! Qué alivio volver a la normalidad tras lo de Hulk Rudolf... ahora nos toca detener a Electro Mateo y al Señor Demonio. 👀",
    choices: [
      { label: "🤗 Chocar puño sin radiación", reply: "¡Puro poder del CBTIS 011, bro! 👀" },
      { label: "🐰 ¿Dónde anda Juan Carlos Bodoque?", reply: "Grabando su Nota Verde en el Huerto Escolar (54, -34)." }
    ]
  };
}
// ==================== FIN PARTE 1 DE 3 DE JS/PERSONAJES.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/PERSONAJES.JS (EDICIÓN UNIFICADA v8) — PARTE 2 DE 3
// =================================================================================================
// Incluye:
//  [6] Variables de elenco, travesuras, retos (Jaramillo, Cuvontes, Sergio) y Nota Verde (Bodoque)
//  [7] Inicialización del elenco unificado (5 Actos, 4 perritos, Fer 840 HP, Hulk Rudolf 1,280 HP)
// =================================================================================================

// ==================== 6. ELENCO, TRAVESURAS Y RETOS DE PERSONAJES ====================
let contactoPos = new THREE.Vector3(-24, 0, -84);
const hoopSpots = [new THREE.Vector3(-60, 0, 24), new THREE.Vector3(-42, 0, 24)];
let hoopCooldown = 0, shimuurTauntCooldown = 3.0, volleyCooldown = 0;
let hulkBoss = null, lalaRingItem = null, radioactiveBarrel = null;
const entranceDogs = [];
const bodoqueTrashItems = [];
window.bodoqueTrashItems = bodoqueTrashItems;

function addCastNPC(pos, profile, role, dialogueFn, icon = "💬") {
  const m = buildCharMesh(profile);
  m.root.position.copy(pos);
  const tag = makeTag(m.root, profile.name, icon);
  scene.add(m.root);
  const npcObj = { name: profile.name, role, profile, mesh: m, tag, pos: pos.clone(), getDialogue: dialogueFn };
  npcs.push(npcObj);
  return npcObj;
}

function buildPrankSpot(x, z, id, label, kind, opts = {}) {
  const g = new THREE.Group();
  if (kind === 'cushion') {
    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.18, 10, 16), new THREE.MeshLambertMaterial({ color: 0xff4d8d }));
    cushion.rotation.x = Math.PI / 2; cushion.position.y = 0.55; g.add(cushion);
  } else if (kind === 'bell') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.4), new THREE.MeshLambertMaterial({ color: 0x343a40 }));
    base.position.y = 0.45; g.add(base);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshLambertMaterial({ color: 0xffd166 }));
    bell.position.y = 1.0; g.add(bell);
  } else if (kind === 'balloons') {
    [[-0.25, 0], [0.25, 0], [0, 0.4]].forEach(([ox, oy]) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshLambertMaterial({ color: 0x4cc9f0 }));
      b.position.set(ox, 0.6 + oy, 0); g.add(b);
    });
  } else if (kind === 'locker') {
    const locker = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.3, 0.5), new THREE.MeshLambertMaterial({ color: 0x4895ef }));
    locker.position.y = 0.65; g.add(locker);
    const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    sticker.position.set(0, 0.7, 0.26); g.add(sticker);
  } else {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), new THREE.MeshLambertMaterial({ color: 0x8d5b3e }));
    chair.position.y = 0.3; g.add(chair);
    const glue = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 8), new THREE.MeshBasicMaterial({ color: 0xf1faee }));
    glue.position.y = 0.65; g.add(glue);
  }
  g.position.set(x, 0, z); g.visible = false; scene.add(g);
  const tag = makeTag(g, label, "🎭");
  pranks.push({ id, pos: new THREE.Vector3(x, 0, z), mesh: g, tag, label, done: false, risky: !!opts.risky });
}

const PRANK_REWARDS = {
  cushion: { money: 40, rep: 6, msg: "💨 ¡PRRRT! El profe saltó del coraje. +$40 y +6 Rep" },
  bell: { money: 60, rep: 10, msg: "🔔 ¡El timbre sonó 10 veces seguidas! Salieron en bata del Lab. +$60 y +10 Rep", risky: true },
  balloons: { money: 50, rep: 8, msg: "💦 ¡Globazo directo! Alguien quedó empapado. +$50 y +8 Rep", risky: true },
  locker: { money: 45, rep: 7, msg: "🧻 ¡Confeti explotó del casillero! +$45 y +7 Rep" },
  shimuur_glue: { money: 55, rep: 12, msg: "😂 ¡Shimuur quedó pegado a la silla gritando! Venganza servida. +$55 y +12 Rep" }
};

const jaramilloProfile = {
  name: "Jaramillo", hoodieColor: "#9b5de5", hasHoodie: true, hoodUp: false,
  hairStyle: "bangs", pantsColor: 0x1b1d24, skinColor: "#dfab87", hasGlasses: true
};

const PHILO_RIDDLES = [
  {
    q: "Jaramillo pregunta: 'Si un árbol cae en el Jardín Central y nadie lo graba para redes... ¿hizo ruido?'",
    opts: [
      { t: "No, si no hay video viral, nunca existió", correct: true },
      { t: "Sí, el sonido no depende del Wi-Fi", correct: false },
      { t: "Depende de si el Güero estaba grabando", correct: false }
    ]
  },
  {
    q: "'¿Fer golpea en las canchas porque existe el mal, o existe el mal porque Fer golpea?'",
    opts: [
      { t: "Ninguna, nomás le urge disciplina y bajarle dos rayitas", correct: true },
      { t: "Es el destino manifiesto del 6to semestre", correct: false },
      { t: "Es una ilusión óptica del sol de Sonora", correct: false }
    ]
  },
  {
    q: "'Si me vendo tareas a mí mismo frente al espejo, ¿sigo siendo El Contacto?'",
    opts: [
      { t: "Sí, el emprendimiento empieza por uno mismo", correct: true },
      { t: "No, eso ya es filosofía barata", correct: false },
      { t: "Pregúntale a Kant, yo nomás cobro", correct: false }
    ]
  }
];

function askPhilosophy(idx) {
  state.philoStep = idx;
  if (idx >= PHILO_RIDDLES.length) {
    if (!state.philoDone) {
      state.philoDone = true; state.money += 220; state.rep += 25; gainXP(90); updateHUD();
      unlockEgg('jaramillo', 'Discípulo de Jaramillo', '¡Resolviste los 3 acertijos existenciales! +$220 y +25 Reputación.');
    }
    openDialogue("Jaramillo", "Expo de Filosofía", jaramilloProfile,
      "Ya no tengo más acertijos para ti, discípulo. Ve en paz, y recuerda: todo es relativo, menos Moto Moto viéndote con mercancía encima.",
      [{ label: "Gracias, Jaramillo", close: true }]);
    return;
  }
  const r = PHILO_RIDDLES[idx];
  openDialogue("Jaramillo", "Expo de Filosofía", jaramilloProfile, r.q,
    r.opts.map(o => ({
      label: o.t,
      action: () => {
        if (o.correct) {
          audio.playCorrect(); state.money += 40; state.rep += 6; gainXP(25); updateHUD();
          showToast("🧠 ¡Correcto a su manera! +$40 y +6 Reputación", "#4cc9f0");
          askPhilosophy(idx + 1);
        } else {
          audio.playWrong();
          openDialogue("Jaramillo", "Expo de Filosofía", jaramilloProfile,
            "Mmm, interesante... pero no. La filosofía es sufrimiento. Intenta de nuevo.",
            [{ label: "Otra vez", action: () => askPhilosophy(idx) }]);
        }
      }
    }))
  );
}

const cuvontesProfile = {
  name: "Cuvontes", hoodieColor: "#344e41", hasHoodie: true, hoodUp: false,
  hairStyle: "messy", pantsColor: 0x2b2d42, skinColor: "#dfab87", hasGlasses: true, hasBook: true,
  bgTop: "#1b4332", bgBot: "#13111c"
};

const CUVONTES_QUOTES = [
  {
    q: "Cuvontes bosteza sin soltar su libro: 'Dime algo rápido que me da flojera hablar... ¿qué filósofo dijo que solo sabía que no sabía nada, como uno en examen de Cálculo?'",
    opts: [
      { t: "Sócrates", correct: true },
      { t: "El Profe Benavides", correct: false },
      { t: "Prefecto Moto Moto", correct: false }
    ]
  },
  {
    q: "'Mmm bien... *se acomoda con máxima flojera*. ¿Y cuál es el verdadero súper poder del que lee libros en vez de correr por el patio?'",
    opts: [
      { t: "La mente tranquila vence a la fuerza bruta (como a Hulk Rudolf)", correct: true },
      { t: "Dormirse en la banca sin que lo despierten", correct: false },
      { t: "Conseguir pizza gratis en Plaza Dila", correct: false }
    ]
  }
];

function askCuvontes(idx) {
  state.cuvontesStep = idx;
  if (idx >= CUVONTES_QUOTES.length) {
    if (!state.cuvontesDone) {
      state.cuvontesDone = true; state.money += 180; state.rep += 22; gainXP(85);
      state.maxHp += 20; state.hp = state.maxHp; updateHUD();
      unlockEgg('cuvontes', 'Sabiduría Perezosa de Cuvontes', '¡Cuvontes compartió su calma estoica contigo! +20 Vida Máx, +$180 y +22 Rep.');
    }
    openDialogue("Cuvontes", "El Flojo Filósofo • Lector del 011", cuvontesProfile,
      "Qué buena plática... ahora sí ya me cansé de existir por hoy. Si peleas contra Electro Mateo o contra el Señor Demonio, esquiva con calma.",
      [{ label: "Descansa, Cuvontes", close: true }]);
    return;
  }
  const q = CUVONTES_QUOTES[idx];
  openDialogue("Cuvontes", "El Flojo Filósofo • Lector del 011", cuvontesProfile, q.q,
    q.opts.map(o => ({
      label: o.t,
      action: () => {
        if (o.correct) { audio.playCorrect(); state.rep += 5; updateHUD(); askCuvontes(idx + 1); }
        else {
          audio.playWrong();
          openDialogue("Cuvontes", "El Flojo Filósofo • Lector del 011", cuvontesProfile,
            "Nahhh... qué flojera corregirte, vuelve a leer y dime otra vez.",
            [{ label: "Va de nuevo", action: () => askCuvontes(idx) }]);
        }
      }
    }))
  );
}

const sergioProfile = {
  name: "Sergio", poloColor: "#0077b6", hasHoodie: true, hoodieColor: "#023e8a", hoodUp: false,
  hasCap: true, capColor: "#ffd166", hairStyle: "curly", skinColor: "#d49a74", pantsColor: 0x1b1d24,
  bgTop: "#0077b6", bgBot: "#091526"
};

function startSergioObregonChallenge() {
  openDialogue("Sergio (de Obregón)", "Orgullo de Cajeme • Visitante del 011", sergioProfile,
    "¡Qué tranza plebe! Vengo desde Ciudad Obregón y aquí en Hermosillo presumen mucho sus dogos... ¡pero en Obregón están los Yaquis, la Laguna del Náinari y las mejores caguamantas! A ver si sabes cultura sonorense: ¿cuál es el equipo icónico de béisbol de Obregón?",
    [
      {
        label: "⚾ ¡Los Yaquis de Ciudad Obregón!",
        action: () => {
          audio.playFanfare();
          if (!state.sergioDone) {
            state.sergioDone = true; state.money += 210; state.rep += 24; gainXP(95);
            state.hp = state.maxHp; state.shield = Math.min(100, state.shield + 60);
            updateHUD();
            unlockEgg('sergio_obregon', 'Hermandad Sonora (Hmo-Obregón)', '¡Ganaste el respeto de Sergio de Obregón! +$210, +24 Rep y +60 Escudo.');
          }
          showToast("⚾ ¡A huevo compa! Sergio te invitó unos tacos de cabeza (+$210 y +60 Escudo).", "#00b4d8");
        }
      },
      {
        label: "🏀 Los Naranjeros de Hermosillo (pa picarlo)",
        action: () => {
          audio.playPrank(); state.rep += 6; updateHUD();
          showToast("😂 Sergio: '¡Ey no me provoques carnal, en playoffs nos vemos!' (+6 Rep)", "#ffd166");
        }
      },
      { label: "Luego platicamos Sergio", close: true }
    ]
  );
}

function spawnBodoqueNotaVerdeTrash() {
  bodoqueTrashItems.forEach(t => { if (t.mesh) scene.remove(t.mesh); });
  bodoqueTrashItems.length = 0;
  const spots = [
    { id: 't1', pos: new THREE.Vector3(-48, 0.2, -32), label: 'Batería Tóxica (Lab 102)' },
    { id: 't2', pos: new THREE.Vector3(64, 0.2, 60), label: 'Aceite Quemado (Estacionamiento)' },
    { id: 't3', pos: new THREE.Vector3(-58, 0.2, 42), label: 'Plásticos en Canchas' },
    { id: 't4', pos: new THREE.Vector3(24, 0.2, -74), label: 'Chatarra Electrónica (Norte)' }
  ];
  spots.forEach((sp, idx) => {
    const g = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.40, 0.86, 10), new THREE.MeshStandardMaterial({ color: 0x06d6a0, roughness: 0.45 }));
    barrel.position.y = 0.45; g.add(barrel);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.06, 8, 18), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    halo.rotation.x = Math.PI / 2; halo.position.y = 0.96; g.add(halo);
    g.position.copy(sp.pos); scene.add(g);
    const tag = makeTag(g, `Nota Verde #${idx + 1}`, '♻️');
    tag.position.y = 2.0;
    const obj = { id: sp.id, mesh: g, halo, tag, pos: sp.pos.clone(), collected: false, done: false };
    bodoqueTrashItems.push(obj);

    npcs.push({
      isSquadAI: false, name: sp.label, role: 'Misión Nota Verde • Bodoque',
      profile: { isRabbit: true, bgTop: '#1b4332', bgBot: '#09140e' },
      mesh: null, tag, pos: sp.pos.clone(),
      getDialogue: () => ({
        text: obj.collected
          ? 'Ya limpiaste este foco contaminante para el reportaje de Juan Carlos Bodoque.'
          : `¡Qué desastre ambiental! Encontraste "${sp.label}". ¿Lo recoges para la Nota Verde de Juan Carlos Bodoque?`,
        choices: obj.collected ? [{ label: 'Cerrar', close: true }] : [
          {
            label: `♻️ Recoger y reciclar (${state.bodoqueTrashFound + 1}/4 • +$65)`,
            action: () => {
              obj.collected = true; obj.done = true; g.visible = false;
              state.bodoqueTrashFound++;
              state.money += 65; state.rep += 8; gainXP(35);
              audio.playCorrect(); updateHUD();
              spawnParticles(sp.pos.clone().add(new THREE.Vector3(0, 1, 0)), 18, 0x06d6a0, 5, 4, 0.65, 0.18);
              if (state.bodoqueTrashFound >= 4) {
                state.bodoqueDone = true; state.money += 280; state.rep += 35; gainXP(140);
                audio.playFanfare();
                unlockEgg('nota_verde', 'Reportero de la Nota Verde', '¡Limpiaste todo el CBTIS 011 con Juan Carlos Bodoque! +$280 y +35 Rep.');
                showToast("🐰🎥 ¡NOTA VERDE COMPLETADA! Bodoque te dedicó el reportaje (+$280 y +35 Rep).", "#06d6a0");
              } else {
                showToast(`♻️ ¡Desecho reciclado (${state.bodoqueTrashFound}/4)! Busca el resto para Bodoque.`, "#06d6a0");
              }
            }
          },
          { label: 'Luego', close: true }
        ]
      })
    });
  });
}

function buildPhilosophyKiosk(x, z) {
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.2), new THREE.MeshLambertMaterial({ color: 0x8d5b3e }));
  table.position.set(x, 0.45, z); table.castShadow = true; scene.add(table);
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.08, 1.3), new THREE.MeshLambertMaterial({ color: 0x9b5de5 }));
  cloth.position.set(x, 0.92, z); scene.add(cloth);
  [-0.9, 0.9].forEach(bx => {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.55), new THREE.MeshLambertMaterial({ color: bx > 0 ? 0xef476f : 0x06d6a0 }));
    book.position.set(x + bx, 1.08, z); scene.add(book);
  });
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.2), new THREE.MeshBasicMaterial({ map: signTex("EXPO DE FILOSOFÍA", "Jaramillo • Acertijos Existenciales", "#9b5de5") }));
  banner.position.set(x, 2.4, z - 1.05); scene.add(banner);
  [-2.0, 2.0].forEach(ox => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), new THREE.MeshLambertMaterial({ color: 0x343a40 }));
    pole.position.set(x + ox, 1.3, z - 1.05); scene.add(pole);
  });
}

// ==================== 7. INICIALIZACIÓN DEL ELENCO UNIFICADO ====================
function initWorldNPCs() {
  initSeniorAudioFX();

  // 1. LESLY NOVIA DE JESÚS
  const leslyProf = {
    name: "Lesly novia de Jesús", poloColor: "#ff4d8d", hasHoodie: true, hoodieColor: "#c9184a", hoodUp: false,
    longHair: true, hairColor: "#24130c", skinColor: "#e2b08d", pantsColor: 0x1b1d24,
    isHeart: true, bgTop: "#590d22", bgBot: "#1b1727"
  };
  addCastNPC(new THREE.Vector3(8, 0, 26), leslyProf, "Estudiante • CBTIS 011", () => ({
    text: "¡Qué onda! Aquí ando bajo el Gran Domo pasando el rato. Oye, dicen que Mateo se electrocutó en los Talleres y se volvió igualito a Electro de Spider-Man, ¡y que en la tienda venden el KAMEJA!",
    choices: [
      {
        label: "💬 Platicar un rato (+35 HP)",
        action: () => {
          if (state.leslyBuffCD > 0) {
            showToast(`💬 Lesly novia de Jesús: "Ahorita seguimos platicando (${Math.ceil(state.leslyBuffCD)}s)."`, "#ff4d8d");
            return;
          }
          state.leslyBuffCD = DIFFICULTY.bossHealCD;
          state.hp = Math.min(state.maxHp, state.hp + 35);
          audio.playMoney(); updateHUD();
          showToast("💬 ¡Buena vibra con Lesly novia de Jesús! (+35 HP)", "#ff4d8d");
        },
        reply: "¡Suerte salvando la escuela!"
      },
      { label: "Seguir recorriendo", close: true }
    ]
  }), "💬");

  // 2. KEVIN
  const kevinProf = {
    name: "Kevin", hasHoodie: true, hoodieColor: "#14213d", hoodUp: false, hasCap: true, capColor: "#fca311",
    hairStyle: "messy", skinColor: "#d9a482", pantsColor: 0x16181f, backpackColor: 0xe63946,
    bgTop: "#14213d", bgBot: "#0b0f1c"
  };
  addCastNPC(new THREE.Vector3(-4, 0, 38), kevinProf, "El Conector • Compa del 011", () => ({
    text: state.kevinQuestDone
      ? "¡Qué rollo bro! Con el varo que te pasé ya vas en camino al KAMEJA ($1,200) en la Tienda (B). ¡Úsalo contra Electro Mateo o el Señor Demonio!"
      : "¡Qué onda carnal, soy Kevin! Mateo se convirtió en Electro afuera de Talleres, Juan Carlos Bodoque graba su Nota Verde en el Huerto y anda Sergio de Obregón por la cafetería. Toma una lanita para armarte bien.",
    choices: [
      {
        label: state.kevinQuestDone ? "🤜 Chocarla con Kevin" : "💵 Aceptar respaldo inicial de Kevin (+$220 y +40 Escudo)",
        action: () => {
          if (!state.kevinQuestDone) {
            state.kevinQuestDone = true;
            state.money += 220; state.shield = Math.min(100, state.shield + 40); state.rep += 16; gainXP(70);
            audio.playMoney(); updateHUD();
            unlockEgg('kevin_ally', 'Respaldo de Kevin', '¡Kevin te financió para enfrentar a Electro Mateo y los jefes! +$220.');
            showToast("💵 ¡Kevin te pasó $220 y +40 Escudo! Ahorra para el KAMEJA en la Tienda (B).", "#fca311");
          } else showToast("🤜 Kevin: '¡Puro pa delante compa!'", "#fca311");
        },
        reply: "¡Ahí está bro! Dale al Billar, ventas o jefes para juntar rápido."
      },
      { label: "⚡ ¿Dónde encuentro a Electro Mateo?", reply: "Afuera de los Talleres de Especialidad (24, -56). ¡Lleva escudo porque tiene 4 fases brutales!" }
    ]
  }), "🔥");

  // 3. JUAN CARLOS BODOQUE
  const bodoqueProf = {
    name: "Juan Carlos Bodoque", isRabbit: true, voicePitch: 220, voiceType: 'sawtooth',
    scale: 0.96, bgTop: "#6a040f", bgBot: "#12060a"
  };
  addCastNPC(new THREE.Vector3(54, 0, -34), bodoqueProf, "Reportero • La Nota Verde 31 Minutos", () => ({
    text: state.bodoqueDone
      ? "¡Excelente trabajo, muchacho! Gracias a ti el CBTIS 011 ya no parece basurero radiactivo... aunque todavía me debes lana para las carreras de caballos."
      : "Soy Juan Carlos Bodoque, y esto es... ¡LA NOTA VERDE! Vine a Hermosillo a denunciar la contaminación tras la explosión del Lab 102. Hay 4 barriles tóxicos ♻️ por el plantel. ¡Ayúdame a limpiarlos!",
    choices: state.bodoqueDone ? [
      { label: "🐰 ¡Grande Bodoque!", reply: "¡Nunca había visto un estudiante tan comprometido con el planeta! *se acomoda la corbata*" }
    ] : [
      {
        label: `♻️ ¡Cuenta conmigo Bodoque! (Progreso: ${state.bodoqueTrashFound}/4)`,
        action: () => {
          if (audio.playBodoqueVoice) audio.playBodoqueVoice();
          showToast(`🐰 Bodoque: "Busca los 4 barriles verdes ♻️ por el plantel (Llevas ${state.bodoqueTrashFound}/4)."`, "#06d6a0");
        },
        reply: "¡Así me gusta! Limpia esos 4 focos tóxicos y te recompensaré generosamente."
      },
      { label: "Luego grabamos la nota", close: true }
    ]
  }), "🐰");
  spawnBodoqueNotaVerdeTrash();

  // 4. SERGIO (DE CIUDAD OBREGÓN)
  addCastNPC(new THREE.Vector3(-12, 0, 44), sergioProfile, "Niño de Ciudad Obregón • Visita Cajeme", () => ({
    text: "¡Qué tranza plebe! Soy Sergio, recién llegado de Ciudad Obregón. Está bien chida su prepa aquí en Hermosillo, aunque allá en Obregón también le sabemos al calorón y al béisbol.",
    choices: [
      { label: "⚾ ¡Aceptar Reto Sonorense de Sergio! (+$210 y +60 Escudo)", action: () => startSergioObregonChallenge() },
      { label: "🌵 ¿Qué te pareció Plaza Dila?", reply: "¡Los tacos de El Pariente están al cien compa, casi tan buenos como los de Obregón!" }
    ]
  }), "⚾");

  // 5. EUGENIO
  const eugenioProf = {
    name: "Eugenio", hasHoodie: true, hoodieColor: "#3c096c", hoodUp: false, hasGlasses: true,
    hairStyle: "bangs", skinColor: "#e2b08d", pantsColor: 0x16181f, backpackColor: 0xffd166,
    bgTop: "#3c096c", bgBot: "#10002b"
  };
  addCastNPC(new THREE.Vector3(24, 0, 32), eugenioProf, "Cazador de Secretos & Maestro del Ki", () => ({
    text: state.eugenioDone
      ? "¡Qué onda! Recuerda que el KAMEJA se compra en la Tienda (B) por $1,200 y se dispara con la tecla O. Es de 1 uso por compra: úsalo contra Electro Mateo, El Calaca o el Señor Demonio."
      : "¡Psst! Soy Eugenio. Investigué los fenómenos del CBTIS 011: el Inframundo de 5 fases, Electro Mateo y una técnica legendaria llamada KAMEJA que ya metimos a la Tienda (B).",
    choices: [
      {
        label: state.eugenioDone ? "✨ Repasar consejos de jefes" : "🥋 Recibir entrenamiento de Ki de Eugenio (+$160 y +25 Vida Máx)",
        action: () => {
          if (!state.eugenioDone) {
            state.eugenioDone = true;
            state.money += 160; state.maxHp += 25; state.hp = state.maxHp; state.rep += 18; gainXP(80);
            audio.playFanfare(); updateHUD();
            unlockEgg('eugenio_ki', 'Discípulo de Eugenio', '¡Eugenio aumentó tu Ki y Vida Máxima (+25 HP y +$160)!');
            showToast("🥋✨ ¡Eugenio elevó tu Ki! +25 Vida Máx y +$160.", "#9b5de5");
          } else showToast("🥋 Eugenio: 'Compra el KAMEJA en la Tienda (B) y actívalo con la tecla O!'", "#9b5de5");
        },
        reply: "¡Excelente! Ahora tu cuerpo soporta el poder del KAMEJA."
      },
      { label: "Seguir investigando", close: true }
    ]
  }), "🥋");

  // 6. KATIA (EX DE ALONSO)
  const katiaProf = {
    name: "Katia (Ex de Alonso)", poloColor: "#5a189a", hasHoodie: true, hoodieColor: "#7209b7", hoodUp: false,
    longHair: true, hairColor: "#1b1412", skinColor: "#dfab87", pantsColor: 0x16181f,
    bgTop: "#5a189a", bgBot: "#12091c"
  };
  addCastNPC(new THREE.Vector3(-16, 0, 38), katiaProf, "Ex de Alonso • Drama del 011", () => {
    if (state.charId === 1) {
      return {
        text: state.katiaConfronted
          ? "Bueno Alonso... admito que ya no eres el mismo nervioso que dejaba las partidas a medias. Qué bueno que andes ayudando a salvar la escuela con tus amigos."
          : "¿Alonso? 🙄 ¿En serio sigues aquí con tu sudadera negra y la espalda chueca de jugar 14 horas seguidas? ¿A poco ya te atreves a sostenerme la mirada sin salir corriendo?",
        choices: state.katiaConfronted ? [
          { label: "😎 Ya superado Katia, puro enfoque.", close: true }
        ] : [
          {
            label: "😎 'Ya te superé Katia, ahora soy leyenda del 011' (+$260 y +35 Rep)",
            action: () => {
              state.katiaConfronted = true;
              state.money += 260; state.rep += 35; gainXP(120);
              state.hp = state.maxHp; state.shield = 100;
              audio.playFanfare(); updateHUD();
              unlockEgg('katia_closure', 'Desarrollo de Personaje', '¡Alonso encaró a su ex Katia con total seguridad! +$260 y +35 Rep.');
              showToast("😎🔥 ¡DESARROLLO DE PERSONAJE PARA ALONSO! Superó a Katia (+$260 y Escudo 100%).", "#9b5de5");
            },
            reply: "😳 Ok... no me esperaba esa seguridad tuya Alonso. Mis respetos, cuídate."
          },
          { label: "😱 *Salir corriendo hacia la PC*", action: () => { player.panicTimer = 3.5; showToast("😱 ¡Alonso entró en pánico por ver a su ex!", "#ff4d8d"); } }
        ]
      };
    }
    return {
      text: "Hola... soy Katia, la ex de Alonso. Si lo ves por ahí (cambia a él con F2) dile que venga a hablar en vez de esconderse detrás de Derek.",
      choices: [{ label: "Yo le aviso a Alonso (F2)", close: true }]
    };
  }, "💔");

  // 7. CUVONTES, DEREK Y MATI
  addCastNPC(new THREE.Vector3(44, 0, 14), cuvontesProfile, "El Flojo Filósofo • Amante de la Lectura", () => ({
    text: state.cuvontesDone
      ? "*Bosteza leyendo a Séneca*... ¿Todavía corriendo por toda la escuela? Qué agotador."
      : "*Bosteza sosteniendo dos libros gruesos*... Soy Cuvontes. Me da demasiada flojera pelear, pero si respondes mis 2 preguntas filosóficas te doy +20 Vida Máx.",
    choices: state.cuvontesDone ? [
      { label: "📖 ¿Algún consejo?", reply: "Ahorra para el KAMEJA de la tienda y úsalo contra el Señor Demonio o Electro Mateo." }
    ] : [
      { label: "📚 ¡Acepto tu reto filosófico, Cuvontes!", action: () => askCuvontes(state.cuvontesStep) },
      { label: "Te dejo leer", close: true }
    ]
  }), "📚");

  const derekProf = {
    name: "Derek", hoodieColor: "#0d1b2a", hasHoodie: true, hoodUp: true, hasGlasses: true,
    hairStyle: "messy", skinColor: "#d9a482", pantsColor: 0x111111, backpackColor: 0x06d6a0,
    hunch: 0.30, shirtText: "</CODE>", bgTop: "#0d1b2a", bgBot: "#081c15"
  };
  addCastNPC(new THREE.Vector3(46, 0, -3), derekProf, "Programación • Tipo Raro con Escoliosis", () => ({
    text: state.charId === 1
      ? "01001000 01101111... ¡ALONSO! *cruje la espalda* Mi hermano de escoliosis en forma de S. ¿Instalamos mi parche de Overclock?"
      : "*Se truena la columna torcida mientras teclea en el aire*... Soy Derek de Programación. Detecté picos de 100,000 voltios por Electro Mateo en Talleres.",
    choices: [
      {
        label: state.derekBugFixed ? "💻 Overclock activo (+15% Daño)" : "💻 Instalar Overclock de Derek (+15% Daño y Dash rápido)",
        action: () => {
          if (!state.derekBugFixed) {
            state.derekBugFixed = true; state.money += 120; state.rep += 15; gainXP(60);
            audio.playCorrect(); updateHUD();
            unlockEgg('derek', 'Compilador de Escoliosis', '¡Derek instaló su Overclock! +15% daño en combate y Dash optimizado.');
          } else showToast("💻 El Overclock de Derek ya está corriendo a 0 bugs.", "#06d6a0");
        },
        reply: "¡Compilación exitosa sin warnings!"
      },
      { label: "🦴 ¿Te duele la espalda Derek?", reply: "No es dolor, es una característica física no documentada." }
    ]
  }), "💻");

  const matiProf = {
    name: "Mati", hoodieColor: "#ff9f1c", hasHoodie: true, hoodUp: false, hasCap: true, capColor: "#111111",
    hairStyle: "curly", skinColor: "#dfab87", pantsColor: 0x2b2d42, backpackColor: 0xef476f
  };
  addCastNPC(new THREE.Vector3(-18, 0, 62), matiProf, "Skater & Fotógrafo del Plantel", () => ({
    text: "¡Qué tranza, banda! Soy Mati. Ando sacando fotos perronas y retando a todos en el Skatepark del 011.",
    choices: [
      { label: "🛹 ¡Aceptar Reto Mati's Pro Skater (2,500 pts en 45s • +$320)!", action: () => { if (typeof skateSys !== 'undefined') skateSys.startChallenge(); } },
      { label: "📸 ¡Tómame una foto épica! (+4 Rep)", action: () => { state.rep += 4; audio.playClick(); updateHUD(); showToast("📸 Mati capturó tu mejor ángulo (+4 Rep). Usa P para Modo Foto.", "#ff9f1c"); }, reply: "¡Quedó de portada!" },
      { label: "Seguir explorando", close: true }
    ]
  }), "🛹");

  // 8. LOS 4 PERROS EN LA ENTRADA
  const dogSpecs = [
    { id: 'chilaquil', name: 'Chilaquil', pos: new THREE.Vector3(-7, 0, 96), fur: 0xd4a373, ear: 0x7f5539, col: 0xe63946, sc: 1.08, bio: 'El perrito gordito consentido de la entrada.' },
    { id: 'mazapan', name: 'Mazapán', pos: new THREE.Vector3(6, 0, 96), fur: 0xf8edeb, ear: 0xd5bdaf, col: 0x4cc9f0, sc: 0.88, bio: 'Hiperactivo, le ladra a la Línea 4.' },
    { id: 'solovino', name: 'Solovino', pos: new THREE.Vector3(-10, 0, 90), fur: 0x2b2d42, ear: 0x8d5b3e, col: 0xffd166, sc: 1.12, bio: 'Guardaespaldas de Don Chema en la caseta.' },
    { id: 'canela', name: 'Canela', pos: new THREE.Vector3(10, 0, 92), fur: 0xbc6c25, ear: 0x603808, col: 0xff4d8d, sc: 0.96, bio: 'Mueve la cola a mil por hora cuando te ve.' }
  ];
  dogSpecs.forEach((ds, idx) => {
    const built = buildDogMesh(ds.fur, ds.ear, ds.sc, ds.col);
    built.group.position.copy(ds.pos); built.group.rotation.y = (idx % 2 === 0 ? 0.5 : -0.5);
    scene.add(built.group);
    const dTag = makeTag(built.group, ds.name, "🐶"); dTag.position.y = 1.65;
    entranceDogs.push({ id: ds.id, name: ds.name, mesh: built.group, tail: built.tail, tag: dTag, pos: ds.pos.clone(), basePos: ds.pos.clone(), phase: idx * 1.7 });
    const dogProfile = { isDog: true, furColor: '#' + ds.fur.toString(16).padStart(6, '0'), earColor: '#' + ds.ear.toString(16).padStart(6, '0') };
    npcs.push({
      isSquadAI: false, name: ds.name, role: "Perrito de la Entrada • CBTIS 011",
      profile: dogProfile, mesh: null, tag: dTag, pos: ds.pos.clone(),
      getDialogue: () => ({
        text: `¡Guau guau! 🐾 (${ds.name}: ${ds.bio})`,
        choices: [
          {
            label: `🐾 Acariciar a ${ds.name} (+10 HP)`,
            action: () => {
              audio.playBark(); state.hp = Math.min(state.maxHp, state.hp + 10);
              spawnParticles(ds.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 10, 0xff4d8d, 3, 3, 0.55, 0.14);
              if (!state.dogsPetted.has(ds.id)) {
                state.dogsPetted.add(ds.id); state.rep += 4; gainXP(15);
                showToast(`🐶 ¡Acariciaste a ${ds.name}! (${state.dogsPetted.size}/4 perros)`, "#f4a261");
                if (state.dogsPetted.size >= 4) { state.money += 120; unlockEgg('jauria011', 'Jauría del CBTIS 011', '¡Te ganaste el cariño de los 4 perritos! +$120.'); }
              } else showToast(`🐶 ${ds.name} mueve la colita feliz (+10 HP).`, "#f4a261");
              updateHUD();
            },
            reply: `¡Guau! (${ds.name} te da la patita).`
          },
          { label: "Seguir caminando", close: true }
        ]
      })
    });
  });

  // 9. LAS 4 PISTAS PRINCIPALES (ANDRÉS, KIKE, IZAK Y ROQUE ENROQUE)
  const andresProf = { name: "Andrés", poloColor: "#7b1e32", hasHoodie: false, hairStyle: "messy", skinColor: "#d9a482", pantsColor: 0x1b1d24 };
  addCastNPC(new THREE.Vector3(12, 0, 22), andresProf, "Líder Estudiantil • Resistencia 011", () => {
    const readyFinale = state.storyClues.size >= 4 && state.bullyDefeated && state.hulkDefeated && state.carChaseDone && state.hellQuestDone;
    return {
      text: readyFinale
        ? "¡HICIMOS HISTORIA EN EL CBTIS 011! Completa el Gran Festival de la Victoria o revisa los 8 Finales en tu Celular (L)."
        : `¡Qué onda carnal! Soy Andrés, líder de la Resistencia 011. Alguien robó el Expediente Guinda de Dirección. Llevamos ${state.storyClues.size}/4 pistas iniciales.`,
      choices: readyFinale ? [
        { label: "🎉 ¡Iniciar Gran Festival de la Victoria!", action: () => triggerFestivalEnding() },
        { label: "Seguir explorando Hermosillo", close: true }
      ] : [
        { label: "🔎 Registrar Pista #1 de Andrés (Plano de Seguridad)", action: () => addStoryClue('andres', 'Plano de Seguridad de Andrés'), reply: "¡Listo! Ahora junta las pistas de Kike, Izak y Roque Enroque." },
        { label: "📋 ¿Qué sigue después de las 4 pistas?", reply: "1) Derrota a Fer. 2) Cura a Hulk Rudolf. 3) Fuga en Auto. 4) Conquista el Infierno. ¡Y no te pierdas al Jefe Eléctrico Electro Mateo!" }
      ]
    };
  }, "🌟");

  const kikeProf = { name: "Kike", poloColor: "#e63946", hasHoodie: true, hoodieColor: "#3a0ca3", hasGlasses: true, hairStyle: "curly", skinColor: "#dfab87", pantsColor: 0x2b2d42 };
  addCastNPC(new THREE.Vector3(-8, 0, 22), kikeProf, "Testigo Clave • Resistencia 011", () => ({
    text: "¡A mí nadie me ve la cara carnal! Soy Kike. Vi cuando le entregaron la Llave Maestra a Fer en las canchas y arrojaron las boletas al Portal del Inframundo.",
    choices: [
      { label: "🔎 Registrar Pista #2 de Kike (Testimonio Ocular)", action: () => addStoryClue('kike', 'Testimonio Ocular de Kike'), reply: "¡Anotado bro! Dale con todo a Fer y a Electro Mateo." },
      { label: "Seguir", close: true }
    ]
  }), "🔥");

  const izakProf = { name: "Izak", hoodieColor: "#1d3557", hasHoodie: true, hoodUp: false, hasCap: true, capColor: "#e63946", hairStyle: "messy", skinColor: "#d9a482", pantsColor: 0x16181f, backpackColor: 0xffd166 };
  addCastNPC(new THREE.Vector3(38, 0, 6), izakProf, "Estratega Digital & Hacker del 011", () => ({
    text: state.hulkDefeated && !state.carChaseDone
      ? "¡BRO, QUÉ LOCURA CURAR A HULK RUDOLF! Ya tengo el disco duro listo en el Auto Deportivo afuera de Alfredo Eguiarte. ¡Súbete y arranca la fuga!"
      : "¡Qué onda bro! Conecté mi laptop con Derek y descifré la clave del sabotaje. Toma mi pista y mi Escudo Electromagnético (Tecla N).",
    choices: [
      {
        label: "🔎 Registrar Pista #3 de Izak + Escudo (Tecla N)",
        action: () => {
          addStoryClue('izak', 'Clave Cifrada de Izak');
          if (!state.shieldPower) { state.shieldPower = true; updateHUD(); showToast("🛡️ ¡Poder desbloqueado: Escudo Electromagnético (Tecla N)!", "#4cc9f0"); }
        },
        reply: "¡Listo! Presiona N en combate para activar una barrera que refleja proyectiles."
      },
      state.hulkDefeated ? { label: "🚗 ¡Iniciar Persecución en Auto ahora!", action: () => startCarChaseMission() } : { label: "Cerrar", close: true }
    ]
  }), "🎧");

  const roqueProf = { name: "Roque Enroque", poloColor: "#2a9d8f", hasHoodie: false, hasGlasses: true, hairStyle: "bangs", skinColor: "#e2b08d", pantsColor: 0x1b1d24, shirtText: "AJEDREZ" };
  addCastNPC(new THREE.Vector3(20, 0, -4), roqueProf, "Gran Maestro del Ajedrez", () => ({
    text: "¡Jaque al aburrimiento! Soy Roque Enroque. Todo en el CBTIS 011 es estrategia pura.",
    choices: [
      {
        label: "♟️ Registrar Pista #4 de Roque (+$120)",
        action: () => {
          if (!state.roqueChessSolved) { state.roqueChessSolved = true; state.money += 120; addStoryClue('roque', 'Estrategia Maestra de Roque Enroque'); }
          else showToast("♟️ Ya completaste el enroque maestro.", "#4cc9f0");
        },
        reply: "¡Brillante jugada!"
      },
      { label: "Cerrar", close: true }
    ]
  }), "♟️");

  // 10. GUARDIA, MERCADO NEGRO, VENDEDORES OCULTOS Y COMPRADORES
  addCastNPC(new THREE.Vector3(-12, 0, 94), { name: "Guardia Don Chema", poloColor: "#2b9348", hasCap: true, capColor: "#1b4332", shirtText: "SEGURIDAD" }, "Guardia de la Puerta", () => ({
    text: "Qué onda mijo, pásale bien chill... ya viste a mis 4 perritos cuidando la entrada. Y afuera en Alfredo Eguiarte está el Auto Deportivo V8.",
    choices: [{ label: "😎 ¡Gracias Don Chema!", close: true }]
  }), "😎");

  const conP = { name: "El Contacto", hoodieColor: "#111", hoodUp: true, hasHoodie: true, hasGlasses: true };
  const conM = buildCharMesh(conP); conM.root.position.copy(contactoPos); scene.add(conM.root);
  npcs.push({
    name: "El Contacto", role: "Mercado Negro • Zona Norte", profile: conP, mesh: conM, tag: makeTag(conM.root, "El Contacto", "🕶️"), pos: contactoPos,
    getDialogue: () => ({
      text: "Psst... Traigo Tareas Resueltas y Dulces Prohibidos. Compra barato aquí ($60) y véndelos en los aros verdes ($145+) para juntar rápido para el KAMEJA ($1,200).",
      choices: [
        { label: "📦 Comprar 1 Paquete ($60)", action: () => { if (state.money >= 60) { state.money -= 60; state.cargo++; audio.playMoney(); updateHUD(); showToast("📦 ¡Mercancía adquirida!", "#4cc9f0"); } else showToast("❌ No te alcanza ($60).", "#ef476f"); } },
        { label: "📦 Comprar Lote de 3 Paquetes ($150)", action: () => { if (state.money >= 150) { state.money -= 150; state.cargo += 3; audio.playMoney(); updateHUD(); showToast("📦 ¡3 paquetes listos!", "#4cc9f0"); } else showToast("❌ No te alcanza ($150).", "#ef476f"); } },
        { label: "Luego regreso", close: true }
      ]
    })
  });

  addCastNPC(new THREE.Vector3(52, 0, 36), { name: "El Alquimista del Patio", hoodieColor: "#3a0ca3", hasHoodie: true, hoodUp: true, hasGlasses: true }, "Vendedor Oculto", () => ({
    text: "Shhh... encontré un reloj cuántico. Congela el tiempo con la tecla Z contra Electro Mateo, Hulk y el Señor Demonio.",
    choices: [
      { label: "⏳ Comprar Poder Crono-Z ($180)", action: () => { if (state.chronoUnlocked) { showToast("⏳ Ya tienes Crono-Z.", "#4cc9f0"); return; } if (state.money >= 180) { state.money -= 180; state.chronoUnlocked = true; updateHUD(); unlockEgg('chrono', 'Maestro del Tiempo', '¡Desbloqueaste Crono-Congelación con Z!'); } else showToast("❌ Te faltan $180.", "#ef476f"); } },
      { label: "Cerrar", close: true }
    ]
  }), "🔮");

  addCastNPC(new THREE.Vector3(-82, 0, -48), { name: "Don Chuy de los Tacos", poloColor: "#f77f00", hasCap: true, capColor: "#d62828", shirtText: "TACOS" }, "Vendedor Oculto", () => ({
    text: "¡Pásele güero! Tacos de carne asada con todo (+100% Vida y +50 Escudo).",
    choices: [
      { label: "🌮 Orden Especial ($55)", action: () => { if (state.money >= 55) { state.money -= 55; state.hp = state.maxHp; state.shield = Math.min(100, state.shield + 50); audio.playMoney(); updateHUD(); showToast("🌮 ¡Vida 100% y +50 Escudo!", "#06d6a0"); } else showToast("❌ Te faltan $55.", "#ef476f"); } },
      { label: "Cerrar", close: true }
    ]
  }), "🌮");

  addCastNPC(new THREE.Vector3(78, 0, -78), { name: "Sastre Clandestino", hoodieColor: "#2b2d42", hasHoodie: true, hasGlasses: true }, "Vendedor Oculto", () => ({
    text: "Te modifico la mochila con doble fondo invisible contra Moto Moto.",
    choices: [
      { label: "🎒 Mochila Doble Fondo ($140)", action: () => { if (state.doubleBag) { showToast("🎒 Ya la tienes.", "#4cc9f0"); return; } if (state.money >= 140) { state.money -= 140; state.doubleBag = true; audio.playMoney(); updateHUD(); showToast("🎒 ¡Sigilo mejorado!", "#06d6a0"); } else showToast("❌ Te faltan $140.", "#ef476f"); } },
      { label: "Cerrar", close: true }
    ]
  }), "🧵");

  [new THREE.Vector3(-12, 0, 62), new THREE.Vector3(22, 0, 52), new THREE.Vector3(-38, 0.16, -22), new THREE.Vector3(38, 4.34, 30), new THREE.Vector3(14, 0, -22)].forEach((bp, idx) => {
    const bm = buildCharMesh({ poloColor: "#d62828", hasHoodie: false });
    bm.root.position.copy(bp); scene.add(bm.root);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.1, 8, 20), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(bp.x, bp.y + 0.15, bp.z); scene.add(ring);
    buyers.push({ pos: bp, mesh: bm, ring, tag: makeTag(bm.root, `Cliente #${idx + 1}`, "💵") });
  });

  // 11. LAS CHAVAS DE 4TO + EL GÜERO SÁNCHEZ
  const chavaP = { name: "Las Chavas de 4to", poloColor: "#d62828", hasHoodie: false, longHair: true, hairColor: "#3d1e10" };
  const c1 = buildCharMesh(chavaP); c1.root.position.set(6, 0.16, -24); scene.add(c1.root);
  npcs.push({
    name: "Las Chavas de 4to", role: "Jardín Central • Trama de Alonso", profile: chavaP, mesh: c1, tag: makeTag(c1.root, "Las Chavas de 4to", "💅"), pos: new THREE.Vector3(6, 0.16, -24),
    getDialogue: () => {
      if (state.charId === 1) {
        if (state.alonsoRingFound || state.alonsoStage >= 2) {
          return {
            text: state.alonsoGalantBuff
              ? "¡Alonso! Ya te quitaste el miedo por completo y eres leyenda del plantel. ¡Qué crack!"
              : "¡Oye Alonso! ¡Encontraste el Aro de Luz que se nos perdió en el Parque Ecológico! Qué detallazo, ya nos caes súper bien.",
            choices: [
              {
                label: "😎 ¡De nada! Completar Trama de Alonso (+Relámpago M y +$320)",
                action: () => {
                  if (!state.alonsoGalantBuff) {
                    state.alonsoGalantBuff = true; state.alonsoStage = 4; state.chainPower = true;
                    state.money += 320; state.rep += 42; gainXP(150); audio.playFanfare(); updateHUD();
                    showToast("💘⚡ ¡Alonso superó su miedo! Ganó Galán Gamer y Relámpago en Cadena (M)!", "#ff4d8d");
                  }
                },
                reply: "¡Ahora ve a encarar a tu ex Katia cerca de la Cafetería para cerrar tu arco!"
              }
            ]
          };
        }
        return {
          text: "¡Hola Alonso! Qué milagro que no sales corriendo jaja. Se nos perdió un Aro de Luz profesional en el Parque Ecológico (62, -36). Si nos lo traes, te ganaste todo nuestro respeto.",
          choices: [
            {
              label: "💪 ¡Yo se los busco ahorita! (Activar Misión de Alonso)",
              action: () => { state.alonsoStage = 1; if (lalaRingItem) lalaRingItem.mesh.visible = true; showToast("💡 Sigue la flecha hasta el Aro de Luz en el Parque Ecológico (62, -36).", "#ffd166"); },
              reply: "¡Mil gracias Alonso! Aquí te esperamos."
            },
            { label: "😳 Ahorita vuelvo", close: true }
          ]
        };
      }
      return {
        text: "¡Hola! Dile a Alonso (cambia a él con F2) que venga a hablar con nosotras y que no salga huyendo de Katia tampoco.",
        choices: [{ label: "Yo le aviso a Alonso (F2)", close: true }]
      };
    }
  });

  addCastNPC(new THREE.Vector3(14, 0, -18), {
    name: "El Güero Sánchez", hasHoodie: true, hoodieColor: "#ff9f1c", hasCap: true, capColor: "#111111",
    pantsColor: 0x16181f, skinColor: "#e2b08d"
  }, "Streamer Oficial del 011", () => ({
    text: "¡Qué tranza familia! Aquí El Güero Sánchez transmitiendo en vivo desde el CBTIS 011. ¿Sales en el stream o qué?",
    choices: [
      { label: "📸 ¡Saludar al stream! (+5 Rep)", action: () => { state.rep += 5; gainXP(20); updateHUD(); audio.playMoney(); showToast("📸 ¡El chat explotó! +5 Rep", "#ff9f1c"); }, reply: "¡Puro fuego en el chat!" },
      { label: "Cerrar", close: true }
    ]
  }), "📸");

  const ringG = new THREE.Group();
  const rLight = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 8, 20), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  rLight.position.y = 1.1; ringG.add(rLight);
  const rStand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.0, 6), new THREE.MeshLambertMaterial({ color: 0x212529 }));
  rStand.position.y = 0.5; ringG.add(rStand);
  ringG.position.set(62, 0.14, -36); ringG.visible = false; scene.add(ringG);
  lalaRingItem = { mesh: ringG, tag: makeTag(ringG, "Aro de Luz (Misión Alonso)", "💡"), pos: new THREE.Vector3(62, 0.14, -36) };

  // 12. PREFECTO MOTO MOTO, FER (840 HP v8) Y HULK RUDOLF (1,280 HP v8)
  const pProf = { name: "Prefecto Moto Moto", poloColor: "#1d3557", shirtText: "MOTO MOTO", buildW: 1.28, scale: 1.15 };
  const pM = buildCharMesh(pProf);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4.8, 12.6, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xef476f, transparent: true, opacity: 0.28, side: THREE.DoubleSide }));
  cone.rotation.x = -Math.PI / 2; cone.position.set(0, 0.4, 6.3); pM.root.add(cone);
  scene.add(pM.root);
  prefecto = {
    mesh: pM, pos: new THREE.Vector3(0, 0, 48), rotY: 0, susp: 0,
    wps: [new THREE.Vector3(-22, 0, 56), new THREE.Vector3(24, 0, 56), new THREE.Vector3(24, 0, 2), new THREE.Vector3(-22, 0, 2)],
    wpIdx: 0
  };
  pM.root.position.copy(prefecto.pos);

  const bProf = { name: "Fer", isBully: true, hasHoodie: true, hoodieColor: "#3b0d11", buildW: 1.26, scale: 1.22 };
  const bM = buildCharMesh(bProf);
  const bPos = ARENA_COORDS.fer.clone(); bM.root.position.copy(bPos);
  const bTag = makeTag(bM.root, "Fer (El Bully)", "🥊"); scene.add(bM.root);
  bully = { mesh: bM, tag: bTag, pos: bPos, active: false, enraged: false, hp: 840, maxHp: 840, timer: 1.3 };
  npcs.push({
    name: "Fer", role: "El Bully de 6to • Canchas", profile: bProf, mesh: bM, tag: bTag, pos: bPos, isBullyNpc: true,
    getDialogue: () => ({
      text: state.bullyDefeated
        ? "Ya estuvo compa, mis respetos... tienes la Llave Maestra. ¡Aguas con Hulk Rudolf en el Lab 102 y con Electro Mateo en Talleres!"
        : "¡Órale! Soy Fer y aquí en las canchas se paga piso. Nadie me quita la Llave Maestra.",
      choices: [
        { label: "🥊 ¡Órale Fer, pelea 1v1 (Modo Pesadilla • 840 HP)!", action: () => startBullyFight() },
        { label: "Luego", close: true }
      ]
    })
  });

  const barrelG = new THREE.Group();
  const barCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 12), new THREE.MeshLambertMaterial({ color: 0x38b000 }));
  barCyl.position.y = 0.6; barrelG.add(barCyl);
  const barGlow = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.08, 8, 18), new THREE.MeshBasicMaterial({ color: 0xd9ed92 }));
  barGlow.rotation.x = Math.PI / 2; barGlow.position.y = 1.25; barrelG.add(barGlow);
  barrelG.position.set(-48, 0, -40); scene.add(barrelG);
  radioactiveBarrel = { mesh: barrelG, pos: new THREE.Vector3(-48, 0, -40) };

  const hProf = { name: "Hulk Rudolf", isHulk: true, hairColor: "#1b4332", buildW: 1.52, scale: 1.74, bgTop: "#1b4332", bgBot: "#081c15" };
  const hM = buildCharMesh(hProf);
  const hPos = ARENA_COORDS.hulk.clone(); hM.root.position.copy(hPos);
  const hTag = makeTag(hM.root, "Hulk Rudolf (Lab 102)", "☢️"); scene.add(hM.root);
  hulkBoss = { mesh: hM, tag: hTag, pos: hPos, active: false, enraged: false, hp: 1280, maxHp: 1280, timer: 1.35 };
  npcs.push({
    name: "Hulk Rudolf", role: "Accidente Gamma • Lab 102", profile: hProf, mesh: hM, tag: hTag, pos: hPos, isHulkNpc: true,
    getDialogue: () => ({
      text: state.hulkDefeated
        ? "(El efecto gamma desapareció y Rudolf volvió con la banda)."
        : "¡GRRRRRR! ¡HULK RUDOLF APLASTAR TODO EL PLANTEL... Y DAR ABRAZO ATÓMICO! 👀💚",
      choices: [
        { label: "☢️ ¡Enfrentar y curar a Hulk Rudolf (4 Fases • 1,280 HP)!", action: () => startHulkFight() },
        { label: "Retroceder", close: true }
      ]
    })
  });

  // 13. RESTO DEL ELENCO DEL CAMPUS
  addCastNPC(new THREE.Vector3(-44, 0, -10), { name: "Octavio", poloColor: "#2a9d8f", hasGlasses: true, hairStyle: "bangs", skinColor: "#e2b08d" }, "El Cerebrito • Aula 101", () => ({
    text: "Analicé el voltaje en Talleres: ¡Mateo absorbió 100,000 voltios y mutó en ELECTRO MATEO! Destruye sus 4 generadores cuando se ponga escudo.",
    choices: [{ label: "🤓 ¡Buen dato Octavio!", close: true }]
  }), "🤓");

  const shimuurProfile = { name: "Shimuur", isBully: true, hoodieColor: "#2b2320", hasHoodie: true, hairStyle: "messy", pantsColor: 0x111111, skinColor: "#c98f66", buildW: 1.1 };
  addCastNPC(new THREE.Vector3(-46, 0, 58), shimuurProfile, "Voleibol & Rival de Alonso", () => ({
    text: state.charId === 1
      ? (state.alonsoQuestDone ? "Ya estuvo Alonso, mis respetos." : "Ahí está Alonso... ¿a que no me ganas un duelo de reflejos?")
      : "Estamos echando reta de voleibol con Bush y compañía. Mateo se fue a los Talleres y dicen que le cayó un rayo.",
    choices: state.charId === 1 ? [
      { label: "💻 ¡Acepto el duelo contra Shimuur!", action: () => { if (!state.alonsoQuestDone) { state.alonsoQuestDone = true; state.money += 220; state.rep += 30; gainXP(95); updateHUD(); audio.playFanfare(); showToast("🏆 ¡Alonso humilló a Shimuur! +$220", "#06d6a0"); } else showToast("😎 Ya le ganaste.", "#4cc9f0"); } },
      { label: "Cerrar", close: true }
    ] : [{ label: "Buen partido", close: true }]
  }), "😠");

  addCastNPC(new THREE.Vector3(-42, 0, 40), { name: "Gera", poloColor: "#f77f00", hairStyle: "curly", skinColor: "#c98f66", buildW: 1.08 }, "Leyenda de las Canchas", () => ({
    text: "¡Qué onda! Fer anda pesadísimo hoy. También date la vuelta al Skatepark y al Billar El 011.",
    choices: [{ label: "🏀 ¡Al cien Gera!", close: true }]
  }), "🏀");

  addCastNPC(new THREE.Vector3(-10, 0, 55), { name: "Chuy Moreno", poloColor: "#3a86ff", hairStyle: "messy", pantsColor: 0x2f3542, skinColor: "#dfab87" }, "El Chisme Oficial del Plantel", () => ({
    text: "¡Qué onda carnal, soy Chuy Moreno! 1) Mateo se convirtió en ELECTRO en Talleres. 2) Juan Carlos Bodoque anda en el Huerto. 3) En la Tienda (B) venden el KAMEJA y la Genkidama.",
    choices: [{ label: "Gracias por el chisme Chuy", close: true }]
  }), "🗣️");

  addCastNPC(new THREE.Vector3(14, 0, 55), { name: "Román", hoodieColor: "#2b9348", hasHoodie: true, hoodUp: true, hairStyle: "messy", skinColor: "#c98f66" }, "Líder de Los Traviesos", () => ({
    text: state.travesurasUnlocked
      ? `Llevas ${state.pranksDone}/${state.pranksTotal} travesuras. ¡Busca los iconos 🎭 y presiona E!`
      : "¿Se te antoja un poco de caos sano? Únete a Los Traviesos para completar las 5 travesuras (requisito del Final 3).",
    choices: state.travesurasUnlocked ? [{ label: "¡Sigo en eso!", close: true }] : [
      { label: "😈 ¡Me uno a Los Traviesos!", action: () => { state.travesurasUnlocked = true; pranks.forEach(p => { p.mesh.visible = true; }); updateHUD(); audio.playPrank(); showToast("🎭 ¡Busca los 5 iconos 🎭 por el plantel!", "#2b9348"); } },
      { label: "Paso", close: true }
    ]
  }), "😈");

  addCastNPC(new THREE.Vector3(74, 0, 47), jaramilloProfile, "Expo de Filosofía", () => ({
    text: state.philoDone ? "Ya alcanzaste la iluminación conmigo." : "Bienvenido a mi Expo de Filosofía. 3 acertijos existenciales por $220.",
    choices: state.philoDone ? [{ label: "Hasta luego", close: true }] : [
      { label: "🧠 ¡Hazme tus acertijos!", action: () => askPhilosophy(state.philoStep) },
      { label: "Ahorita no", close: true }
    ]
  }), "🧠");

  addCastNPC(new THREE.Vector3(-32, 0, -30), { name: "Profe Benavides", poloColor: "#1d3557", hairStyle: "bangs", skinColor: "#dfab87", shirtText: "MAESTRO" }, "Profesor de Cálculo y Lab 102", () => ({
    text: state.hulkDefeated ? "¡Estabilizaron a Rudolf! Ahora sigue con la fuga en auto." : "¡EMERGENCIA EN EL LAB 102! Rudolf mutó en Hulk detrás del laboratorio.",
    choices: [
      { label: "🏃 ¡Reta al Profe: Escapa del Examen Sorpresa (35s • +$240)!", action: () => startTeacherChaseMission() },
      { label: "🧪 ¡Vamos!", close: true }
    ]
  }), "📚");

  addCastNPC(new THREE.Vector3(6, 0, 74), { name: "Profe Elodio", poloColor: "#a4161a", hasGlasses: true, hairStyle: "bangs", skinColor: "#d9a482", shirtText: "MAESTRO" }, "Prefecto Honorario de Pasillos", () => ({
    text: "Soy el Profe Elodio. Caminen, no corran en los pasillos guindas y participen en la Operación Mochila.",
    choices: [{ label: "Sí profe", close: true }]
  }), "📖");

  addCastNPC(new THREE.Vector3(244, 0.34, 22), { name: "Don Satán de Cálculo", isBully: true, hasHoodie: true, hoodieColor: "#3b0008", skinColor: "#e63946", hairColor: "#111", hasGlasses: true, scale: 1.15 }, "Rector del Inframundo", () => ({
    text: state.hellQuestDone ? "¡Increíble! Venciste al Colosal Señor Demonio de 5 Fases y salvaste las boletas." : "¡MUAJAJA! El Inframundo ahora es más grande y el Señor Demonio tiene 5 Fases brutales. ¡Trae el KAMEJA si puedes!",
    choices: [{ label: "🔥 ¡Al ataque!", close: true }, { label: "🌀 Regresar al CBTIS 011", action: () => exitHell() }]
  }), "😈");

  buildPrankSpot(-40, -21, 'cushion', 'Cojín chistoso en Aula 101', 'cushion', { risky: false });
  buildPrankSpot(2, 24, 'bell', 'Hackear el timbre del Domo', 'bell', { risky: true });
  buildPrankSpot(0, 56, 'balloons', 'Emboscada de globos de agua', 'balloons', { risky: true });
  buildPrankSpot(20, 72, 'locker', 'Trampa en los casilleros', 'locker', { risky: false });
  buildPrankSpot(-34, -6, 'shimuur_glue', 'Pegamento en la silla de Shimuur', 'chair', { risky: false });

  buildPhilosophyKiosk(74, 46);
  const bannerRoman = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshBasicMaterial({ map: signTex("LOS TRAVIESOS", "Club Secreto • Pregúntale a Román", "#2b9348") }));
  bannerRoman.position.set(14, 2.0, 57); scene.add(bannerRoman);

  const axProf = { name: "Ajolote Rosa", hoodieColor: "#ff70a6", hasHoodie: true, hoodUp: true, skinColor: "#ff9ebb", scale: 1.12 };
  addCastNPC(new THREE.Vector3(-51, 0, 8), axProf, "Mascota Oficial • Carrera por la Paz", () => ({
    text: state.raceDone ? "¡Ya tienes el récord oficial de la Carrera por la Paz! ¿Otro intento?" : "¡Hola! ¿Te animas a correr los 10 aros brillantes de la CARRERA POR LA PAZ?",
    choices: [{ label: "🏁 ¡Iniciar Carrera por la Paz!", action: () => startPeaceRace() }, { label: "Luego", close: true }]
  }), "🦎");

  const poolNpc = npcs.find(n => n.name === "Mesa de Billar Pro");
  if (poolNpc) {
    poolNpc.getDialogue = () => ({
      text: "¡Mesa profesional lista en Billar El 011! Apunta con el taco y la bola fantasma, mide la potencia y mete 4+ bolas (cada bola embocada te da +1 tiro).",
      choices: [
        { label: "🎱 ¡Jugar Partida de Billar Bola 8 Pro!", action: () => openPoolMinigame() },
        { label: "Salir de la mesa", close: true }
      ]
    });
  }

  initElectroMateoBoss();
  cleanupLegacyWorldExtras();
}

function cleanupLegacyWorldExtras() {
  if (typeof mcSonoraNPC !== 'undefined' && mcSonoraNPC) {
    if (mcSonoraNPC.mesh && mcSonoraNPC.mesh.root) {
      scene.remove(mcSonoraNPC.mesh.root);
      disposeVFXObject(mcSonoraNPC.mesh.root);
    }
    npcs = npcs.filter(n => n.name !== 'MC Sonora');
  }
  if (typeof boomboxSpeakers !== 'undefined' && Array.isArray(boomboxSpeakers)) {
    boomboxSpeakers.forEach(sp => {
      if (sp && sp.parent) sp.parent.remove(sp);
      disposeVFXObject(sp);
    });
    boomboxSpeakers.length = 0;
  }
}
// ==================== FIN PARTE 2 DE 3 DE JS/PERSONAJES.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/PERSONAJES.JS (EDICIÓN UNIFICADA v8) — PARTE 3 DE 4
// =================================================================================================
// Incluye:
//  [8] JEFE ÉPICO DE 4 FASES: ELECTRO MATEO (1,420 HP • Arcos 3D, 4 Generadores Tesla, Escudo,
//      UIController, postureSys, clases body.boss-electro/shielded/titan y disposeVFXObject)
// =================================================================================================

// ==================== 8. JEFE ÉPICO DE 4 FASES: ELECTRO MATEO (v8) ====================
let electroBoss = null;
const electroGenerators = [];
const electroStrikes = [];
const electroOrbs = [];

function initElectroMateoBoss() {
  const arena = ARENA_COORDS.electro;
  const eProf = {
    name: "Electro Mateo", isElectro: true, buildW: 1.16, scale: 1.32,
    bgTop: "#003566", bgBot: "#040814"
  };
  const em = buildCharMesh(eProf);
  em.root.position.copy(arena);
  const eTag = makeTag(em.root, "ELECTRO MATEO (4 Fases)", "⚡");
  eTag.position.y = 3.5;
  scene.add(em.root);

  electroGenerators.length = 0;
  const genOffsets = [[-11, -9], [11, -9], [-11, 9], [11, 9]];
  const genMetal = new THREE.MeshStandardMaterial({ color: 0x1d3557, metalness: 0.85, roughness: 0.22 });
  const coilGlow = new THREE.MeshBasicMaterial({ color: 0x00f5ff });

  genOffsets.forEach(([ox, oz], idx) => {
    const gg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 2.2, 10), genMetal);
    base.position.y = 1.1; base.castShadow = true; gg.add(base);
    [1.6, 2.3, 3.0].forEach(ry => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.09, 6, 16), coilGlow);
      r.rotation.x = Math.PI / 2; r.position.y = ry; gg.add(r);
    });
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    orb.position.y = 3.85; gg.add(orb);
    const pos = new THREE.Vector3(arena.x + ox, 0, arena.z + oz);
    gg.position.copy(pos); scene.add(gg);

    const beam = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        pos.clone().add(new THREE.Vector3(0, 3.8, 0)),
        arena.clone().add(new THREE.Vector3(0, 2.2, 0))
      ]),
      new THREE.LineBasicMaterial({ color: 0x00f5ff })
    );
    beam.visible = false; scene.add(beam);

    electroGenerators.push({ idx, group: gg, orb, beam, pos, hp: 115, alive: false, arcTick: 0 });
  });

  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.30, wireframe: true })
  );
  shieldMesh.position.y = 1.6; shieldMesh.visible = false;
  em.root.add(shieldMesh);

  electroBoss = {
    mesh: em, tag: eTag, profile: eProf, shieldMesh,
    pos: arena.clone(), homePos: arena.clone(),
    active: false, hp: 1420, maxHp: 1420, phase: 1,
    timer: 1.4, blinkCD: 3.4, strikeCD: 2.6, ringCD: 4.5, stunTimer: 0
  };
  window.electroBoss = electroBoss;

  npcs.push({
    isSquadAI: false, name: "Electro Mateo", role: "Jefe Eléctrico • 4 Fases (1,420 HP)",
    profile: eProf, mesh: em, tag: eTag, pos: arena.clone(), isElectroNpc: true,
    getDialogue: () => ({
      text: state.electroDefeated
        ? "⚡ Mateo: 'Ufff compas... me sacaron los 100,000 voltios a puro trancazo. Ya puedo volver a jugar voleibol normal... ¿o quieren revancha eléctrica?'"
        : "⚡⚡⚡ ¡SOY ELECTRO MATEO! ¡Toqué el transformador de los Talleres y ahora SOY ELECTRICIDAD PURA! ¡Voy a provocar un APAGÓN TOTAL en todo el CBTIS 011!",
      choices: [
        { label: "⚡ ¡DESAFIAR A ELECTRO MATEO! (4 Fases • 1,420 HP)", action: () => startElectroMateoFight() },
        { label: "Prepararme antes en la Tienda (B)", reply: "⚡ ¡Vuelve cuando aguantes un millón de voltios!" }
      ]
    })
  });
}

function resetElectroMateo() {
  if (!electroBoss) return;
  electroBoss.active = false;
  electroBoss.stunTimer = 0;
  electroBoss.shieldMesh.visible = false;
  electroBoss.pos.copy(ARENA_COORDS.electro);
  electroBoss.mesh.root.position.copy(electroBoss.pos);
  electroBoss.mesh.bodyWrap.scale.setScalar(1.32);
  if (electroBoss.mesh.upper) electroBoss.mesh.upper.rotation.set(0, 0, 0);

  electroGenerators.forEach(g => {
    g.alive = false;
    g.hp = 115;
    g.beam.visible = false;
    g.orb.visible = true;
  });

  electroStrikes.forEach(s => {
    scene.remove(s.warn);
    scene.remove(s.bolt);
    disposeVFXObject(s.warn);
    disposeVFXObject(s.bolt);
  });
  electroStrikes.length = 0;

  electroOrbs.forEach(o => {
    scene.remove(o.mesh);
    disposeVFXObject(o.mesh);
  });
  electroOrbs.length = 0;

  if (document && document.body) {
    document.body.classList.remove('boss-electro', 'boss-shielded', 'boss-titan');
  }
  if (window.UIController && typeof window.UIController.setBossStagger === 'function') {
    window.UIController.setBossStagger(0, false);
  }
}

function spawnElectroLightningStrike(x, z, radius = 2.8, delay = 0.85) {
  const warn = new THREE.Mesh(
    new THREE.RingGeometry(0.4, radius, 22),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  );
  warn.rotation.x = -Math.PI / 2; warn.position.set(x, 0.12, z); scene.add(warn);

  const bolt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 1.15, 28, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
  );
  bolt.position.set(x, 14, z); bolt.visible = false; scene.add(bolt);

  electroStrikes.push({
    warn, bolt, pos: new THREE.Vector3(x, 0, z),
    radius, timer: delay, struck: false, life: 0.45, hit: false
  });
}

function spawnElectroHomingOrb(origin) {
  const m = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.65, 1),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff })
  );
  m.position.copy(origin);
  scene.add(m);
  electroOrbs.push({ mesh: m, pos: origin.clone(), hp: 48, life: 7.5 });
}

function startElectroMateoFight() {
  if (!electroBoss) return;
  if (state.inCar && typeof exitCar === 'function') exitCar();
  if (state.inHell && typeof exitHell === 'function') exitHell();
  if (state.inMoon && window.U10 && window.U10.moon && typeof window.U10.moon.exitMoon === 'function') {
    window.U10.moon.exitMoon();
  }
  if ((state.inTunnel || state.inMoleTunnel) && window.U10 && window.U10.moleTunnel && typeof window.U10.moleTunnel.exitTunnel === 'function') {
    window.U10.moleTunnel.exitTunnel();
  }

  const arena = ARENA_COORDS.electro;
  resetElectroMateo();
  player.pos.set(arena.x, 0, arena.z + 13);
  player.rotY = Math.PI; player.velX = 0; player.velY = 0; player.velZ = 0;

  electroBoss.hp = electroBoss.maxHp = 1420;
  electroBoss.phase = 1;
  electroBoss.stunTimer = 0;
  electroBoss.timer = 1.3;
  electroBoss.blinkCD = 3.2;
  electroBoss.strikeCD = 2.5;
  electroBoss.ringCD = 4.6;
  electroBoss.mesh.root.visible = true;

  const beginFight = () => {
    electroBoss.active = true;
    qte.cooldown = 4.0;
    if (document && document.body) document.body.classList.add('boss-electro');
    const bh = document.getElementById('boss-hud');
    if (bh) bh.classList.add('active');
    const bt = document.getElementById('boss-title');
    if (bt) bt.textContent = '⚡ ELECTRO MATEO (FASE 1/4 — ALTO VOLTAJE • 1,420 HP)';
    if (typeof updateBossBar === 'function') updateBossBar(electroBoss.hp, electroBoss.maxHp);

    if (window.UIController) {
      if (typeof window.UIController.setBossMeta === 'function') {
        window.UIController.setBossMeta({ title: 'Electro Mateo', phase: '1/4', key: 'electro', titan: false });
      }
      if (typeof window.UIController.setBossTelegraph === 'function') {
        window.UIController.setBossTelegraph('Esquiva ráfagas y prepara Tab para sus generadores Tesla');
      }
    }

    if (typeof audio !== 'undefined') {
      if (audio.setMode) audio.setMode('boss');
      if (audio.playElectroStorm) audio.playElectroStorm();
      if (audio.playBossVoice) audio.playBossVoice('electro');
    }
    if (typeof liveComms !== 'undefined' && liveComms.say) {
      liveComms.say('Electro Mateo', '¡Siente la corriente de 100,000 voltios! ¡Nadie en Hermosillo puede atrapar un rayo!', electroBoss.profile, '#00f5ff', 4.6);
    }
    if (typeof showToast === 'function') {
      showToast("⚡ ¡ELECTRO MATEO (4 FASES)! Fija objetivo con Tab y usa Escudo (N) o el Kameja.", "#00f5ff");
    }
  };

  if (typeof startCinematic === 'function') {
    startCinematic('electro_intro', 8.0, '⚡ JEFE ELÉCTRICO: ELECTRO MATEO', beginFight, 'SOBRECARGA EN TALLERES • 4 FASES');
  } else {
    beginFight();
  }
}

function damageElectroGenerator(idx, dmg) {
  const g = electroGenerators[idx];
  if (!g || !g.alive) return;
  g.hp -= dmg;
  spawnFloatingNum(g.pos.clone().add(new THREE.Vector3(0, 3.8, 0)), `⚡ -${dmg}`, '#ffd166');
  if (g.hp <= 0) {
    g.alive = false; g.beam.visible = false; g.orb.visible = false;
    if (typeof audio !== 'undefined' && audio.playExplosion) audio.playExplosion();
    shakeTimer = 0.35;
    spawnShockwave3D(g.pos, 0x00f5ff, 6.5, 0.42);
    spawnParticles(g.pos.clone().add(new THREE.Vector3(0, 3.2, 0)), 26, 0x00f5ff, 8, 7, 0.75, 0.24);

    const remaining = electroGenerators.filter(x => x.alive).length;
    if (remaining === 0 && electroBoss && electroBoss.active) {
      electroBoss.shieldMesh.visible = false;
      electroBoss.stunTimer = 3.8;
      if (document && document.body) document.body.classList.remove('boss-shielded');
      if (typeof audio !== 'undefined' && audio.playPostureBreak) audio.playPostureBreak();
      if (window.UIController) {
        if (typeof window.UIController.setBossStagger === 'function') window.UIController.setBossStagger(100, true);
        if (typeof window.UIController.setBossTelegraph === 'function') {
          window.UIController.setBossTelegraph('💫 ¡ESCUDO ROTO! Atácalo ahora (x1.7 daño)');
        }
      }
      spawnFloatingNum(electroBoss.pos.clone().add(new THREE.Vector3(0, 3.5, 0)), '💫 ¡ESCUDO ROTO! (x1.7 DAÑO)', '#ffd166');
      showToast("💥⚡ ¡DESTRUISTE LOS 4 GENERADORES! Electro Mateo cayó aturdido — ¡ATÁCALO CON TODO!", "#ffd166");
    } else {
      showToast(`💥 ¡Generador destruido! Quedan ${remaining} alimentando el escudo de Electro.`, "#00f5ff");
    }
  }
}

function damageElectroMateo(dmg) {
  if (!electroBoss || !electroBoss.active) return;
  const activeGens = electroGenerators.filter(g => g.alive).length;
  let actual = dmg;

  if (activeGens > 0) {
    actual = Math.max(4, Math.round(dmg * 0.15));
    if (typeof audio !== 'undefined' && audio.playShieldHit) audio.playShieldHit();
    spawnFloatingNum(electroBoss.pos.clone().add(new THREE.Vector3(0, 3.2, 0)), `🛡️ ESCUDO -${actual}`, '#00f5ff');
    showToast(`⚡ ¡Destruye los ${activeGens} Generadores con rayos azules para romper su escudo!`, "#00f5ff");
  } else {
    const postureMult = (typeof postureSys !== 'undefined' && postureSys && typeof postureSys.getBonusMult === 'function')
      ? postureSys.getBonusMult('electro')
      : 1.0;
    const stunMult = electroBoss.stunTimer > 0 ? 1.7 : 1.0;
    actual = Math.max(1, Math.round(dmg * Math.max(stunMult, postureMult)));
    if (typeof postureSys !== 'undefined' && postureSys && typeof postureSys.add === 'function') {
      postureSys.add(Math.min(20, actual * 0.08), 'electro');
    }
    spawnFloatingNum(
      electroBoss.pos.clone().add(new THREE.Vector3(0, 3.2, 0)),
      `-${actual}`,
      actual > dmg ? '#ffd166' : '#00f5ff'
    );
  }

  electroBoss.hp = Math.max(0, electroBoss.hp - actual);
  if (typeof updateBossBar === 'function') updateBossBar(electroBoss.hp, electroBoss.maxHp);
  const pct = electroBoss.hp / Math.max(1, electroBoss.maxHp);

  if (pct <= 0.75 && electroBoss.phase === 1) {
    electroBoss.phase = 2;
    electroBoss.shieldMesh.visible = true;
    if (document && document.body) document.body.classList.add('boss-shielded');
    electroGenerators.forEach(g => { g.alive = true; g.hp = 115; g.orb.visible = true; g.beam.visible = true; });
    const bt = document.getElementById('boss-title');
    if (bt) bt.textContent = '⚡ ELECTRO MATEO (FASE 2/4 — SOBRECARGA DE GENERADORES)';
    if (window.UIController) {
      if (typeof window.UIController.setBossPhase === 'function') window.UIController.setBossPhase('2/4');
      if (typeof window.UIController.setBossTelegraph === 'function') {
        window.UIController.setBossTelegraph('⚡ Rompe los 4 generadores Tesla para bajar el escudo');
      }
    }
    if (typeof audio !== 'undefined') {
      if (audio.playPhaseShift) audio.playPhaseShift();
      if (audio.playElectroStorm) audio.playElectroStorm();
    }
    if (typeof startCinematic === 'function') {
      startCinematic('electro_phase2', 3.8, '⚡ FASE 2: SOBRECARGA DE TALLERES', () => {
        if (typeof liveComms !== 'undefined' && liveComms.say) {
          liveComms.say('Octavio', '¡Se conectó a los 4 generadores! Usa Tab para fijarlos y rómpelos para bajarle el escudo.', null, '#ffd166', 5.0);
        }
      }, 'ELECTRO MATEO • ESCUDO DE VOLTAJE');
    }
  } else if (pct <= 0.50 && electroBoss.phase === 2) {
    electroBoss.phase = 3;
    if (document && document.body) document.body.classList.remove('boss-shielded');
    if (typeof setWeather === 'function') setWeather(3);
    const bt = document.getElementById('boss-title');
    if (bt) bt.textContent = '⚡ ELECTRO MATEO (FASE 3/4 — APAGÓN TOTAL DEL 011)';
    if (window.UIController && typeof window.UIController.setBossPhase === 'function') {
      window.UIController.setBossPhase('3/4');
    }
    if (typeof audio !== 'undefined') {
      if (audio.playPhaseShift) audio.playPhaseShift();
      if (audio.playElectroStorm) audio.playElectroStorm();
    }
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2;
      spawnElectroHomingOrb(electroBoss.pos.clone().add(new THREE.Vector3(Math.cos(ang) * 4, 2.2, Math.sin(ang) * 4)));
    }
    if (typeof startCinematic === 'function') {
      startCinematic('electro_phase3', 4.0, '🌩️ FASE 3: ¡APAGÓN TOTAL EN HERMOSILLO!', () => {
        if (typeof liveComms !== 'undefined' && liveComms.say) {
          liveComms.say('Electro Mateo', '¡EL CIELO ENTERO ME OBEDECE! ¡ESQUIVEN MIS ORBES Y RELÁMPAGOS EN CRUZ!', electroBoss.profile, '#ffd166', 4.8);
        }
      }, 'ELECTRO MATEO • TORMENTA');
    }
  } else if (pct <= 0.25 && electroBoss.phase === 3) {
    electroBoss.phase = 4;
    electroBoss.mesh.bodyWrap.scale.setScalar(1.75);
    if (document && document.body) document.body.classList.add('boss-titan');
    const bt = document.getElementById('boss-title');
    if (bt) bt.textContent = '⚡👑 ELECTRO MATEO (FASE 4/4 — TORMENTA VIVIENTE)';
    if (window.UIController && typeof window.UIController.setBossPhase === 'function') {
      window.UIController.setBossPhase('4/4 TITÁN');
    }
    if (typeof audio !== 'undefined') {
      if (audio.setMode) audio.setMode('titan', true);
      if (audio.playPhaseShift) audio.playPhaseShift();
      if (audio.playElectroStorm) audio.playElectroStorm();
    }
    shakeTimer = 0.7;
    spawnShockwave3D(electroBoss.pos, 0x00f5ff, 15, 0.6);
    if (typeof liveComms !== 'undefined' && liveComms.say) {
      liveComms.say('Electro Mateo', '¡FASE FINAL! ¡MIL MILLONES DE VOLTIOS! ¡O ME DETIENEN AHORA O EXPLOTO EL PLANTEL!', electroBoss.profile, '#ffffff', 5.0);
    }
    for (let k = 0; k < 4; k++) {
      spawnElectroLightningStrike(
        player.pos.x + (Math.random() - 0.5) * 10,
        player.pos.z + (Math.random() - 0.5) * 10,
        3.0, 0.75
      );
    }
  }

  if (electroBoss.hp <= 0) {
    resetElectroMateo();
    if (typeof resolveQTE === 'function') resolveQTE(false);
    const bh = document.getElementById('boss-hud');
    if (bh) bh.classList.remove('active');
    state.electroDefeated = true; state.electroPower = true;
    state.money += 850; state.rep += 85;
    if (typeof gainXP === 'function') gainXP(360);
    if (typeof setWeather === 'function') setWeather(0);
    if (typeof audio !== 'undefined') {
      if (audio.setMode) audio.setMode('chill');
      if (audio.playVictorySting) audio.playVictorySting();
      else if (audio.playFanfare) audio.playFanfare();
    }
    if (typeof achSys !== 'undefined' && achSys.scanState) achSys.scanState();
    unlockEgg('electro_mateo', 'Pararrayos del CBTIS 011', '¡Derrotaste las 4 Fases de ELECTRO MATEO! +$850 y +85 Rep.');
    showToast("⚡🏆 ¡DERROTASTE A ELECTRO MATEO (4 FASES)! +$850 y +85 Rep.", "#00f5ff");
    updateHUD();
  }
}

function updateElectroMateoBoss(dt, enemyDt, elapsed) {
  if (!electroBoss) return;
  const arena = ARENA_COORDS.electro;

  if (electroBoss.mesh && electroBoss.mesh.electroRings) {
    electroBoss.mesh.electroRings.rotation.y += dt * (electroBoss.active ? 5.5 : 2.0);
    electroBoss.mesh.electroRings.rotation.z += dt * 2.8;
  }

  electroGenerators.forEach(g => {
    if (g.orb.visible) {
      g.orb.rotation.y += dt * 3.5;
      g.orb.position.y = 3.85 + Math.sin(elapsed * 5 + g.idx) * 0.16;
    }
    if (g.alive && g.beam.visible) {
      const posAttr = g.beam.geometry.attributes.position;
      posAttr.setXYZ(1, electroBoss.pos.x, electroBoss.pos.y + 2.2, electroBoss.pos.z);
      posAttr.needsUpdate = true;
      g.arcTick -= dt;
      if (g.arcTick <= 0) {
        g.arcTick = 0.24;
        spawnLightningArc3D(
          g.pos.clone().add(new THREE.Vector3(0, 3.8, 0)),
          electroBoss.pos.clone().add(new THREE.Vector3(0, 2.2, 0)),
          0x00f5ff, 0.22, 0.9
        );
      }
    }
  });

  // Rayos telegrafiados del cielo con dispose real
  for (let i = electroStrikes.length - 1; i >= 0; i--) {
    const s = electroStrikes[i];
    if (!s.struck) {
      s.timer -= enemyDt;
      s.warn.scale.setScalar(0.85 + Math.sin(elapsed * 26) * 0.16);
      if (s.timer <= 0) {
        s.struck = true; s.warn.visible = false; s.bolt.visible = true;
        if (typeof audio !== 'undefined' && audio.playElectroZap) audio.playElectroZap();
        shakeTimer = 0.28;
        spawnLightningArc3D(
          s.pos.clone().add(new THREE.Vector3(0, 24, 0)),
          s.pos.clone().add(new THREE.Vector3(0, 0.3, 0)),
          0xffd166, 0.35, 1.4
        );
        spawnShockwave3D(s.pos, 0x00f5ff, s.radius * 1.4, 0.36);
        spawnParticles(s.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 16, 0x00f5ff, 7, 8, 0.55, 0.22);
      }
    } else {
      s.life -= dt;
      s.bolt.scale.x = s.bolt.scale.z = Math.max(0.1, s.life / 0.45);
      if (!s.hit && player.pos.distanceTo(s.pos) < s.radius && player.dashTimer <= 0) {
        s.hit = true;
        damagePlayer(22);
      }
      if (s.life <= 0) {
        scene.remove(s.warn);
        scene.remove(s.bolt);
        disposeVFXObject(s.warn);
        disposeVFXObject(s.bolt);
        electroStrikes.splice(i, 1);
      }
    }
  }

  // Orbes perseguidores de Fase 3/4 con dispose real
  for (let i = electroOrbs.length - 1; i >= 0; i--) {
    const o = electroOrbs[i];
    o.life -= enemyDt;
    const toP = player.pos.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(o.pos);
    const d = toP.length();
    if (d > 0.4) o.pos.addScaledVector(toP.normalize(), 6.8 * enemyDt);
    o.mesh.position.copy(o.pos); o.mesh.rotation.y += dt * 6;
    if (d < 1.5 && player.dashTimer <= 0) { damagePlayer(18); o.life = 0; }
    if (o.life <= 0 || o.hp <= 0) {
      spawnParticles(o.pos.clone(), 12, 0x00f5ff, 5, 4, 0.45, 0.16);
      scene.remove(o.mesh);
      disposeVFXObject(o.mesh);
      electroOrbs.splice(i, 1);
    }
  }

  if (!electroBoss.active || (typeof cine !== 'undefined' && cine.active)) return;
  const em = electroBoss.mesh;

  if (electroBoss.stunTimer > 0) {
    electroBoss.stunTimer -= dt;
    electroBoss.pos.y = 0;
    em.upper.rotation.x = 0.45;
    em.root.position.copy(electroBoss.pos);
    if (electroBoss.stunTimer <= 0 && window.UIController && typeof window.UIController.setBossStagger === 'function') {
      window.UIController.setBossStagger(0, false);
    }
    return;
  }

  const hoverH = electroBoss.phase >= 3 ? 2.4 : 1.3;
  electroBoss.pos.y = hoverH + Math.sin(elapsed * 4.2) * 0.42;
  const toP = new THREE.Vector3(player.pos.x - electroBoss.pos.x, 0, player.pos.z - electroBoss.pos.z);
  const dist = toP.length();
  em.root.rotation.y = Math.atan2(toP.x, toP.z);
  em.upper.rotation.x = 0.08;
  em.leftArm.rotation.x = -1.2 + Math.sin(elapsed * 6) * 0.25;
  em.rightArm.rotation.x = -1.2 - Math.sin(elapsed * 6) * 0.25;

  if (dist > 6.5) {
    const spd = (6.2 + electroBoss.phase * 1.1) * DIFFICULTY.enemySpdMult;
    electroBoss.pos.x += (toP.x / dist) * spd * enemyDt;
    electroBoss.pos.z += (toP.z / dist) * spd * enemyDt;
  }
  electroBoss.pos.x = Math.max(arena.x - 16, Math.min(arena.x + 16, electroBoss.pos.x));
  electroBoss.pos.z = Math.max(arena.z - 14, Math.min(arena.z + 14, electroBoss.pos.z));
  em.root.position.copy(electroBoss.pos);

  if (Math.random() < 0.35) {
    spawnParticles(
      electroBoss.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 1.5, (Math.random() - 0.5) * 1.6)),
      1, 0x00f5ff, 3, 2, 0.35, 0.13
    );
  }

  electroBoss.blinkCD -= enemyDt;
  if (electroBoss.blinkCD <= 0) {
    electroBoss.blinkCD = Math.max(1.8, 4.2 - electroBoss.phase * 0.6);
    const oldPos = electroBoss.pos.clone().add(new THREE.Vector3(0, 1.6, 0));
    const ang = Math.random() * Math.PI * 2;
    electroBoss.pos.x = arena.x + Math.cos(ang) * 11;
    electroBoss.pos.z = arena.z + Math.sin(ang) * 9;
    spawnLightningArc3D(oldPos, electroBoss.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 0xffd166, 0.28, 1.2);
    if (typeof audio !== 'undefined' && audio.playElectroZap) audio.playElectroZap();
    spawnFloatingNum(electroBoss.pos.clone().add(new THREE.Vector3(0, 3.0, 0)), "⚡ [VOLT BLINK]", "#00f5ff");
  }

  electroBoss.timer -= enemyDt;
  if (electroBoss.timer <= 0) {
    electroBoss.timer = Math.max(0.95, 1.85 - electroBoss.phase * 0.22);
    const orig = electroBoss.pos.clone().add(new THREE.Vector3(0, 1.6, 0));
    const bolts = electroBoss.phase >= 3 ? 5 : 3;
    for (let k = 0; k < bolts; k++) {
      const spread = (k - (bolts - 1) / 2) * 0.22;
      spawnEnemyProjectile(orig, 22 + electroBoss.phase * 1.8, k % 2 ? 0xffd166 : 0x00f5ff, 15, 0.38, spread);
    }
    if (typeof audio !== 'undefined' && audio.playElectroZap) audio.playElectroZap();
  }

  if (electroBoss.phase >= 2) {
    electroBoss.strikeCD -= enemyDt;
    if (electroBoss.strikeCD <= 0) {
      electroBoss.strikeCD = electroBoss.phase === 4 ? 1.55 : 2.55;
      spawnElectroLightningStrike(player.pos.x, player.pos.z, 2.9, 0.8);
      if (electroBoss.phase >= 3) {
        [[4.5, 0], [-4.5, 0], [0, 4.5], [0, -4.5]].forEach(([ox, oz]) => {
          spawnElectroLightningStrike(player.pos.x + ox, player.pos.z + oz, 2.4, 0.95);
        });
      }
    }
  }

  if (electroBoss.phase >= 4) {
    electroBoss.ringCD -= enemyDt;
    if (electroBoss.ringCD <= 0) {
      electroBoss.ringCD = 3.6;
      spawnShockwave3D(electroBoss.pos, 0x00f5ff, 16, 0.55);
      if (typeof audio !== 'undefined' && audio.playElectroStorm) audio.playElectroStorm();
      if (dist < 13 && player.pos.y < 1.2 && player.dashTimer <= 0) damagePlayer(24);
    }
  }
}
// ==================== FIN PARTE 3 DE 4 DE JS/PERSONAJES.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/PERSONAJES.JS (EDICIÓN UNIFICADA v8) — PARTE 4 DE 5
// =================================================================================================
// Incluye:
//  [9] Adaptador ligero kamejaSys (delegado a window.V7.kameja — cero duplicación de rayos/botones)
// [10] Expansión física del Inframundo (hellDemon armonizado a 1,850 HP • 5 Fases)
// =================================================================================================

// ==================== 9. ADAPTADOR KAMEJA v8 (DELEGA EN window.V7.kameja) ====================
const kamejaSys = {
  get btnEl() {
    return (window.V7 && window.V7.kameja) ? window.V7.kameja.btnEl : null;
  },
  get targetDir() {
    return (window.V7 && window.V7.kameja && window.V7.kameja.stateObj && window.V7.kameja.stateObj.dir)
      ? window.V7.kameja.stateObj.dir
      : new THREE.Vector3(Math.sin(player.rotY || 0), 0, Math.cos(player.rotY || 0));
  },
  initUI() {
    if (window.V7 && window.V7.kameja && typeof window.V7.kameja.initUI === 'function') {
      window.V7.kameja.initUI();
    }
  },
  refreshBtn() {
    if (window.V7 && window.V7.kameja && typeof window.V7.kameja.refreshBtn === 'function') {
      window.V7.kameja.refreshBtn();
    }
  },
  buildFX() {
    // El renderizado visual de doble hélice y partículas vive exclusivamente en V7.kameja (audio.js v8)
    if (window.V7 && window.V7.kameja && typeof window.V7.kameja.buildVisuals === 'function') {
      const dir = new THREE.Vector3(Math.sin(player.rotY || 0), 0, Math.cos(player.rotY || 0)).normalize();
      window.V7.kameja.buildVisuals(dir);
    }
  },
  cleanupFX() {
    // Evita apagar state.kamejaActive si V7.kameja está preservando el estado durante buildVisuals()
    if (typeof player !== 'undefined' && player && player.mesh) {
      if (player.mesh.leftArm) player.mesh.leftArm.rotation.set(0, 0, 0);
      if (player.mesh.rightArm) player.mesh.rightArm.rotation.set(0, 0, 0);
      if (player.mesh.upper) player.mesh.upper.rotation.set(0, 0, 0);
    }
    if (window.V7 && window.V7.kameja && window.V7.kameja.stateObj) {
      return;
    }
    if (typeof state !== 'undefined') state.kamejaActive = false;
  },
  applyMassiveDamage() {
    if (window.V7 && window.V7.kameja && typeof window.V7.kameja.applyDamage === 'function') {
      window.V7.kameja.applyDamage();
    }
  }
};
window.kamejaSys = kamejaSys;

function triggerKamejaPower() {
  if (window.V7 && window.V7.kameja && typeof window.V7.kameja.cast === 'function') {
    window.V7.kameja.cast();
    return;
  }
  if (typeof showToast === 'function') {
    showToast('⚠️ El motor de Kameja aún se está cargando.', '#ffd166');
  }
}
window.triggerKamejaPower = triggerKamejaPower;

// ==================== 10. EXPANSIÓN FÍSICA DEL INFRAMUNDO (v8 — 1,850 HP • 5 FASES) ====================
let hellExpandedV7 = false;

function expandHellDimension() {
  if (hellExpandedV7 || typeof scene === 'undefined') return;
  hellExpandedV7 = true;
  const hX = 240, hZ = 0;

  if (typeof hellLavaMesh !== 'undefined' && hellLavaMesh && hellLavaMesh.scale) {
    hellLavaMesh.scale.set(1.58, 1.58, 1);
  }

  const obsM = (typeof MAP_MATS !== 'undefined' && MAP_MATS.obsidian)
    ? MAP_MATS.obsidian
    : new THREE.MeshStandardMaterial({ color: 0x1a0d1f, roughness: 0.78 });
  const trimM = new THREE.MeshLambertMaterial({ color: 0xd00000 });

  function addExtraHellPlatform(px, pz, w, d) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.85, d), obsM);
    p.position.set(px, -0.1, pz);
    p.receiveShadow = true;
    scene.add(p);
    const r = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.22, d + 0.36), trimM);
    r.position.set(px, 0.25, pz);
    scene.add(r);
    if (typeof addWalkable === 'function') {
      addWalkable(px - w / 2, px + w / 2, pz - d / 2, pz + d / 2, () => 0.34);
    }
  }

  addExtraHellPlatform(hX, hZ - 58, 38, 22);
  addExtraHellPlatform(hX - 28, hZ - 35, 20, 10);
  addExtraHellPlatform(hX + 28, hZ - 35, 20, 10);
  addExtraHellPlatform(hX - 42, hZ - 35, 16, 18);
  addExtraHellPlatform(hX + 42, hZ - 35, 16, 18);

  [[hX - 42, hZ - 35], [hX + 42, hZ - 35], [hX - 18, hZ - 64], [hX + 18, hZ - 64]].forEach(([tx, tz]) => {
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.6, 12, 6), obsM);
    spire.position.set(tx, 6.0, tz);
    scene.add(spire);
    if (typeof spawnVolumetricFire === 'function') spawnVolumetricFire(tx, 11.6, tz, 1.35);
  });

  // Alinear Señor Demonio a valores oficiales v8 sin reiniciar HP si ya está herido
  if (typeof hellDemon !== 'undefined' && hellDemon) {
    hellDemon.maxHp = 1850;
    if (!hellDemon.hp || hellDemon.hp > 1850) hellDemon.hp = 1850;
    if (!hellDemon.phase) hellDemon.phase = 1;
    if (hellDemon.mesh && hellDemon.mesh.bodyWrap) {
      hellDemon.mesh.bodyWrap.scale.setScalar(2.15);
      hellDemon.mesh.baseScale = 2.15;
    }
    if (hellDemon.tag) {
      hellDemon.tag.position.y = 4.6;
      if (typeof signTex === 'function' && hellDemon.tag.material) {
        hellDemon.tag.material.map = signTex('👹 SEÑOR DEMONIO (5 FASES)', '', '#370617', '#ffd166', '#ff5400');
        hellDemon.tag.material.needsUpdate = true;
      }
    }
  }
}
window.expandHellDimension = expandHellDimension;
// ==================== FIN PARTE 4 DE 5 DE JS/PERSONAJES.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS — JS/PERSONAJES.JS (EDICIÓN UNIFICADA v8) — PARTE 5 DE 5 (FINAL)
// =================================================================================================
// Incluye:
// [11] Billar Bola 8 Pro v3 (Taco, Bola Fantasma, Spin/Efecto Real, 2 Modos, Partículas y RAF limpio)
// [12] Sistema de Vínculos del Escuadrón (squadBondSys — Afinidad 0–100 y Bonos Pasivos Reales)
// [13] Ataque Combinado Cooperativo (teamComboSys — Tecla G según héroe activo F1–F4)
// [14] Actualizador de Animaciones del Elenco (updateCastVisuals — Perritos, Bodoque, Aro y Tags)
// =================================================================================================

// ==================== 11. BILLAR BOLA 8 PRO v3 ====================
const pool = {
  open: false,
  modal: null,
  canvas: null,
  ctx: null,
  balls: [],
  sparks: [],
  mode: 'classic', // 'classic' | 'eightball'
  dragging: false,
  dragStart: null,
  dragNow: null,
  spinX: 0, // -1 (izquierda) .. +1 (derecha)
  spinY: 0, // -1 (retroceso/backspin) .. +1 (corrido/topspin)
  pottedCount: 0,
  shotsLeft: 9,
  streak: 0,
  rafId: null,
  _escBound: false,
  _spinCanvas: null,
  _spinCtx: null
};

function drawSpinSelector() {
  const sc = pool._spinCanvas;
  const sctx = pool._spinCtx;
  if (!sc || !sctx) return;
  const w = sc.width, h = sc.height, r = w * 0.42;
  const cx = w * 0.5, cy = h * 0.5;
  sctx.clearRect(0, 0, w, h);

  sctx.fillStyle = 'rgba(0,0,0,0.35)';
  sctx.beginPath(); sctx.arc(cx, cy, r + 2, 0, Math.PI * 2); sctx.fill();
  sctx.fillStyle = '#f8fafc';
  sctx.beginPath(); sctx.arc(cx, cy, r, 0, Math.PI * 2); sctx.fill();
  sctx.strokeStyle = '#cbd5e1'; sctx.lineWidth = 1.5;
  sctx.beginPath(); sctx.moveTo(cx - r, cy); sctx.lineTo(cx + r, cy); sctx.stroke();
  sctx.beginPath(); sctx.moveTo(cx, cy - r); sctx.lineTo(cx, cy + r); sctx.stroke();

  const px = cx + pool.spinX * (r * 0.72);
  const py = cy - pool.spinY * (r * 0.72);
  sctx.fillStyle = '#e63946';
  sctx.beginPath(); sctx.arc(px, py, 5.2, 0, Math.PI * 2); sctx.fill();
  sctx.strokeStyle = '#ffffff'; sctx.lineWidth = 1.5;
  sctx.stroke();
}

function spawnPoolSparks(x, y, color = '#ffd166', count = 12) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const sp = 1.2 + Math.random() * 3.4;
    pool.sparks.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.45 + Math.random() * 0.25, maxLife: 0.7, color
    });
  }
}

function initPoolModal() {
  if (pool.modal) return;
  const ov = document.createElement('div');
  ov.className = 'modal-overlay';
  ov.id = 'pool-modal';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.innerHTML = `
    <div class="modal-box" style="max-width:740px;text-align:center;background:linear-gradient(180deg,#1b1628,#100d18);border:2.5px solid #ffd166;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
        <h3 style="margin:0;">🎱 Billar El 011 — Bola 8 PRO v3</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="choice-btn accent" id="btn-pool-mode-classic" style="padding:5px 10px;font-size:0.72rem;">Clásico</button>
          <button type="button" class="choice-btn" id="btn-pool-mode-8" style="padding:5px 10px;font-size:0.72rem;">Reta Bola 8</button>
        </div>
      </div>
      <p id="pool-hud-txt" style="font-size:0.78rem;color:#ffd166;margin-bottom:8px;">Arrastra hacia atrás desde la bola blanca para apuntar con el taco y soltar el tiro</p>
      <div style="display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;">
        <canvas id="pool-canvas" width="640" height="340" style="width:100%;max-width:600px;border-radius:16px;border:4px solid #ffd166;background:#0e5c39;cursor:crosshair;touch-action:none;"></canvas>
        <div style="display:flex;flex-direction:column;align-items:center;gap:4px;min-width:72px;">
          <span style="font-size:0.65rem;color:#cbd5e1;font-weight:900;">EFECTO</span>
          <canvas id="pool-spin-canvas" width="64" height="64" style="cursor:pointer;touch-action:none;" title="Haz clic para aplicar efecto (Top/Back/Izq/Der)"></canvas>
          <button type="button" class="choice-btn" id="btn-pool-spin-reset" style="padding:2px 7px;font-size:0.62rem;">Centro</button>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin-top:8px;">
        <span style="font-size:0.72rem;color:#94a3b8;font-weight:800;">POTENCIA:</span>
        <div style="flex:1;height:10px;background:rgba(255,255,255,0.12);border-radius:6px;overflow:hidden;">
          <div id="pool-pwr-bar" style="width:0%;height:100%;background:linear-gradient(90deg,#06d6a0,#ffd166,#ef476f);"></div>
        </div>
        <span id="pool-streak" style="font-size:0.72rem;color:#06d6a0;font-weight:900;">Racha: 0</span>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;">
        <span id="pool-goal-txt" style="font-size:0.72rem;color:#cbd5e1;">Emboca 4+ bolas (cada bola da +1 tiro) para ganar <b>$180 + 22 Rep</b></span>
        <div style="display:flex;gap:8px;">
          <button type="button" class="choice-btn" id="btn-pool-reset">🔄 Reiniciar</button>
          <button type="button" class="choice-btn accent" id="btn-pool-close">Salir [ESC]</button>
        </div>
      </div>
    </div>
  `;
  (document.getElementById('game-container') || document.body).appendChild(ov);
  pool.modal = ov;
  pool.canvas = document.getElementById('pool-canvas');
  pool.ctx = pool.canvas.getContext('2d');
  pool._spinCanvas = document.getElementById('pool-spin-canvas');
  pool._spinCtx = pool._spinCanvas.getContext('2d');

  ov.addEventListener('click', (e) => { if (e.target === ov) closePoolMinigame(); });
  document.getElementById('btn-pool-close').onclick = closePoolMinigame;
  document.getElementById('btn-pool-reset').onclick = resetPoolRack;

  const btnClassic = document.getElementById('btn-pool-mode-classic');
  const btnEight = document.getElementById('btn-pool-mode-8');
  const goalTxt = document.getElementById('pool-goal-txt');
  const syncModeUI = () => {
    btnClassic.classList.toggle('accent', pool.mode === 'classic');
    btnEight.classList.toggle('accent', pool.mode === 'eightball');
    goalTxt.innerHTML = pool.mode === 'eightball'
      ? 'Reta Bola 8: emboca la <b>bola negra #8</b> en 5 tiros para ganar <b>$340 + 40 Rep</b>'
      : 'Clásico: emboca 4+ bolas (cada bola da +1 tiro) para ganar <b>$180 + 22 Rep</b>';
  };
  btnClassic.onclick = () => { pool.mode = 'classic'; syncModeUI(); resetPoolRack(); };
  btnEight.onclick = () => { pool.mode = 'eightball'; syncModeUI(); resetPoolRack(); };

  // Selector de efecto / spin en la bola blanca
  const updateSpin = (e) => {
    const r = pool._spinCanvas.getBoundingClientRect();
    const cx = ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width;
    const cy = ((e.touches ? e.touches[0].clientY : e.clientY) - r.top) / r.height;
    let nx = (cx - 0.5) * 2.4;
    let ny = (0.5 - cy) * 2.4;
    const len = Math.hypot(nx, ny);
    if (len > 1) { nx /= len; ny /= len; }
    pool.spinX = nx; pool.spinY = ny;
    drawSpinSelector();
  };
  pool._spinCanvas.addEventListener('pointerdown', updateSpin);
  document.getElementById('btn-pool-spin-reset').onclick = () => {
    pool.spinX = 0; pool.spinY = 0; drawSpinSelector();
  };

  const getPos = (e) => {
    const r = pool.canvas.getBoundingClientRect();
    const src = e.touches && e.touches[0] ? e.touches[0] : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0] : e);
    return {
      x: ((src.clientX - r.left) / r.width) * 640,
      y: ((src.clientY - r.top) / r.height) * 340
    };
  };

  pool.canvas.addEventListener('pointerdown', (e) => {
    if (pool.balls.some(b => !b.potted && Math.hypot(b.vx, b.vy) > 0.14) || pool.shotsLeft <= 0) return;
    pool.dragging = true;
    pool.dragStart = getPos(e);
    pool.dragNow = pool.dragStart;
  });
  pool.canvas.addEventListener('pointermove', (e) => {
    if (pool.dragging) pool.dragNow = getPos(e);
  });
  window.addEventListener('pointerup', () => {
    if (!pool.dragging) return;
    pool.dragging = false;
    const cue = pool.balls[0];
    if (!cue || cue.potted) return;
    const dx = pool.dragStart.x - pool.dragNow.x;
    const dy = pool.dragStart.y - pool.dragNow.y;
    const dist = Math.min(165, Math.hypot(dx, dy));
    if (dist > 10) {
      const ang = Math.atan2(dy, dx);
      const spd = (dist / 165) * 18.0;
      cue.vx = Math.cos(ang) * spd;
      cue.vy = Math.sin(ang) * spd;
      cue.spinX = pool.spinX;
      cue.spinY = pool.spinY;
      pool.shotsLeft--;
      if (typeof audio !== 'undefined' && audio.playPoolClack) audio.playPoolClack(dist / 165);
    }
    const pb = document.getElementById('pool-pwr-bar');
    if (pb) pb.style.width = '0%';
  });

  if (!pool._escBound) {
    pool._escBound = true;
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && pool.open) closePoolMinigame();
    });
  }

  syncModeUI();
  drawSpinSelector();
}

function resetPoolRack() {
  pool.pottedCount = 0;
  pool.shotsLeft = pool.mode === 'eightball' ? 5 : 9;
  pool.streak = 0;
  pool.sparks = [];
  pool.dragging = false;

  const specs = [
    { num: 0, col: '#ffffff', stripe: false }, { num: 1, col: '#ffd166', stripe: false },
    { num: 2, col: '#3a86ff', stripe: false }, { num: 3, col: '#e63946', stripe: false },
    { num: 4, col: '#9b5de5', stripe: false }, { num: 5, col: '#f77f00', stripe: true },
    { num: 6, col: '#06d6a0', stripe: true }, { num: 7, col: '#b5179e', stripe: true },
    { num: 8, col: '#111116', stripe: false, isEight: true }
  ];

  pool.balls = [{ x: 165, y: 170, vx: 0, vy: 0, spinX: 0, spinY: 0, ...specs[0], isCue: true, potted: false }];
  if (pool.mode === 'eightball') {
    pool.balls.push({ x: 472, y: 170, vx: 0, vy: 0, ...specs[8], isCue: false, potted: false });
    pool.balls.push({ x: 444, y: 152, vx: 0, vy: 0, ...specs[1], isCue: false, potted: false });
    pool.balls.push({ x: 444, y: 188, vx: 0, vy: 0, ...specs[3], isCue: false, potted: false });
  } else {
    const order = [1, 2, 3, 4, 8, 5, 6, 7];
    const coords = [[430, 170], [452, 157], [452, 183], [474, 144], [474, 170], [474, 196], [496, 157], [496, 183]];
    order.forEach((si, i) => {
      pool.balls.push({ x: coords[i][0], y: coords[i][1], vx: 0, vy: 0, ...specs[si], isCue: false, potted: false });
    });
  }
  drawSpinSelector();
}

function openPoolMinigame() {
  initPoolModal();
  resetPoolRack();
  pool.open = true;
  if (window.UIController && typeof window.UIController.openModal === 'function') {
    window.UIController.openModal('pool-modal');
  } else {
    pool.modal.classList.add('open');
    document.body.classList.add('modal-open');
  }
  if (pool.rafId) cancelAnimationFrame(pool.rafId);
  pool.rafId = requestAnimationFrame(stepPoolMinigame);
}

function closePoolMinigame() {
  pool.open = false;
  pool.dragging = false;
  if (pool.rafId) {
    cancelAnimationFrame(pool.rafId);
    pool.rafId = null;
  }
  if (pool.modal) {
    if (window.UIController && typeof window.UIController.closeModal === 'function') {
      window.UIController.closeModal('pool-modal');
    } else {
      pool.modal.classList.remove('open');
      document.body.classList.remove('modal-open');
    }
  }
}

function stepPoolMinigame() {
  if (!pool.open) {
    pool.rafId = null;
    return;
  }
  const ctx = pool.ctx, W = 640, H = 340, RAIL = 26, R = 11.5;
  const pockets = [
    [RAIL + 2, RAIL + 2], [W / 2, RAIL - 3], [W - RAIL - 2, RAIL + 2],
    [RAIL + 2, H - RAIL - 2], [W / 2, H - RAIL + 3], [W - RAIL - 2, H - RAIL - 2]
  ];

  // Mesa de madera y paño con iluminación radial
  ctx.fillStyle = '#4a2511'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.strokeRect(4, 4, W - 8, H - 8);
  const feltG = ctx.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, 360);
  feltG.addColorStop(0, '#198754'); feltG.addColorStop(1, '#0b4a2d');
  ctx.fillStyle = feltG; ctx.fillRect(RAIL, RAIL, W - RAIL * 2, H - RAIL * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(165, RAIL); ctx.lineTo(165, H - RAIL); ctx.stroke();

  pockets.forEach(([px, py]) => {
    ctx.fillStyle = '#c89b3c'; ctx.beginPath(); ctx.arc(px, py, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#07070c'; ctx.beginPath(); ctx.arc(px, py, 16.5, 0, Math.PI * 2); ctx.fill();
  });

  // 2 sub-pasos físicos por frame
  let eightPottedThisFrame = false;
  for (let sub = 0; sub < 2; sub++) {
    for (let i = 0; i < pool.balls.length; i++) {
      const b = pool.balls[i];
      if (b.potted) continue;
      b.x += b.vx * 0.5; b.y += b.vy * 0.5;
      b.vx *= 0.991; b.vy *= 0.991;
      if (b.isCue && (b.spinX || b.spinY)) {
        b.spinX *= 0.96; b.spinY *= 0.96;
      }
      if (Math.hypot(b.vx, b.vy) < 0.05) { b.vx = 0; b.vy = 0; }

      if (b.x < RAIL + R) { b.x = RAIL + R; b.vx = Math.abs(b.vx) * 0.86; }
      if (b.x > W - RAIL - R) { b.x = W - RAIL - R; b.vx = -Math.abs(b.vx) * 0.86; }
      if (b.y < RAIL + R) { b.y = RAIL + R; b.vy = Math.abs(b.vy) * 0.86; }
      if (b.y > H - RAIL - R) { b.y = H - RAIL - R; b.vy = -Math.abs(b.vy) * 0.86; }

      for (const [px, py] of pockets) {
        if (Math.hypot(b.x - px, b.y - py) < 18.5) {
          if (b.isCue) {
            b.x = 165; b.y = 170; b.vx = 0; b.vy = 0; b.spinX = 0; b.spinY = 0;
            pool.streak = 0;
            spawnPoolSparks(px, py, '#ef476f', 10);
            if (typeof audio !== 'undefined' && audio.playWrong) audio.playWrong();
          } else {
            b.potted = true;
            pool.pottedCount++;
            pool.streak++;
            state.poolBestStreak = Math.max(state.poolBestStreak || 0, pool.streak);
            if (pool.mode === 'classic') pool.shotsLeft = Math.min(9, pool.shotsLeft + 1);
            if (b.isEight) eightPottedThisFrame = true;
            spawnPoolSparks(px, py, b.col || '#ffd166', 14);
            if (typeof audio !== 'undefined' && audio.playPoolPocket) audio.playPoolPocket();
          }
        }
      }
    }

    for (let i = 0; i < pool.balls.length; i++) {
      for (let j = i + 1; j < pool.balls.length; j++) {
        const a = pool.balls[i], b = pool.balls[j];
        if (a.potted || b.potted) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d > 0 && d < R * 2) {
          const nx = dx / d, ny = dy / d, ov = (R * 2 - d) * 0.52;
          a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
          const p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (p > 0) {
            a.vx -= p * nx * 0.96; a.vy -= p * ny * 0.96;
            b.vx += p * nx * 0.96; b.vy += p * ny * 0.96;

            // Aplicar efecto real (topspin / backspin / english lateral) si golpeó la bola blanca
            if (a.isCue && (Math.abs(a.spinX) > 0.05 || Math.abs(a.spinY) > 0.05)) {
              a.vx += (nx * a.spinY - ny * a.spinX) * Math.min(4.5, p * 0.45);
              a.vy += (ny * a.spinY + nx * a.spinX) * Math.min(4.5, p * 0.45);
              a.spinX *= 0.2; a.spinY *= 0.2;
            }
            if (p > 1.2 && typeof audio !== 'undefined' && audio.playPoolClack) {
              audio.playPoolClack(Math.min(1, p / 10));
            }
          }
        }
      }
    }
  }

  // Dibujar bolas
  pool.balls.forEach(b => {
    if (b.potted) return;
    ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.beginPath(); ctx.arc(b.x + 2.5, b.y + 3, R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.stripe ? '#f8f9fa' : b.col; ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, Math.PI * 2); ctx.fill();
    if (b.stripe) { ctx.fillStyle = b.col; ctx.fillRect(b.x - R + 1, b.y - 5.5, R * 2 - 2, 11); }
    if (!b.isCue) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, 5.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#111'; ctx.font = 'bold 8.5px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(b.num), b.x, b.y + 3);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(b.x - 3.8, b.y - 4.2, 2.8, 0, Math.PI * 2); ctx.fill();
  });

  // Partículas 2D al embocar
  for (let i = pool.sparks.length - 1; i >= 0; i--) {
    const sp = pool.sparks[i];
    sp.x += sp.vx; sp.y += sp.vy;
    sp.life -= 0.016;
    if (sp.life <= 0) { pool.sparks.splice(i, 1); continue; }
    ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
    ctx.fillStyle = sp.color;
    ctx.beginPath(); ctx.arc(sp.x, sp.y, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Guía de tiro, bola fantasma y taco animado
  const cue = pool.balls[0];
  if (pool.dragging && cue && !cue.potted) {
    const dx = pool.dragStart.x - pool.dragNow.x, dy = pool.dragStart.y - pool.dragNow.y;
    const ang = Math.atan2(dy, dx), pull = Math.min(165, Math.hypot(dx, dy));
    const pb = document.getElementById('pool-pwr-bar');
    if (pb) pb.style.width = `${Math.round((pull / 165) * 100)}%`;
    const dirX = Math.cos(ang), dirY = Math.sin(ang);
    let bestT = 260, hitBall = null;
    for (let i = 1; i < pool.balls.length; i++) {
      const ob = pool.balls[i]; if (ob.potted) continue;
      const ox = ob.x - cue.x, oy = ob.y - cue.y, proj = ox * dirX + oy * dirY;
      if (proj <= 0) continue;
      const perpSq = ox * ox + oy * oy - proj * proj, minD = R * 2;
      if (perpSq < minD * minD) {
        const tHit = proj - Math.sqrt(minD * minD - perpSq);
        if (tHit > 0 && tHit < bestT) { bestT = tHit; hitBall = ob; }
      }
    }
    const gx = cue.x + dirX * bestT, gy = cue.y + dirY * bestT;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cue.x, cue.y); ctx.lineTo(gx, gy); ctx.stroke(); ctx.setLineDash([]);
    if (hitBall) {
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(gx, gy, R, 0, Math.PI * 2); ctx.stroke();
      const hdx = hitBall.x - gx, hdy = hitBall.y - gy, hd = Math.hypot(hdx, hdy) || 1;
      ctx.strokeStyle = '#00f5d4'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(hitBall.x, hitBall.y); ctx.lineTo(hitBall.x + (hdx / hd) * 80, hitBall.y + (hdy / hd) * 80); ctx.stroke();
    }
    const gap = 18 + pull * 0.48;
    ctx.strokeStyle = '#e0a96d'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cue.x - dirX * gap, cue.y - dirY * gap); ctx.lineTo(cue.x - dirX * (gap + 150), cue.y - dirY * (gap + 150)); ctx.stroke();
    ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cue.x - dirX * gap, cue.y - dirY * gap); ctx.lineTo(cue.x - dirX * (gap + 8), cue.y - dirY * gap - dirY * 8); ctx.stroke();
  }

  const anyMoving = pool.balls.some(b => !b.potted && Math.hypot(b.vx, b.vy) > 0.08);
  const hudEl = document.getElementById('pool-hud-txt');
  if (hudEl) {
    hudEl.textContent = `Bolas: ${pool.pottedCount} • Tiros: ${pool.shotsLeft} • Victorias: ${state.poolWins} • Mejor Racha: ${state.poolBestStreak || 0}`;
  }
  const stEl = document.getElementById('pool-streak');
  if (stEl) stEl.textContent = `Racha: ${pool.streak}`;

  // Resolución de victoria o derrota
  if (pool.mode === 'eightball' && eightPottedThisFrame) {
    state.poolWins++;
    const bonus = 340 + pool.streak * 25;
    state.money += bonus; state.rep += 40;
    if (typeof gainXP === 'function') gainXP(125);
    if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
    if (typeof updateHUD === 'function') updateHUD();
    if (typeof showToast === 'function') showToast(`🎱👑 ¡BOLA 8 ENCONTRADA! +$${bonus} y +40 Rep`, '#ffd166');
    if (typeof checkCapoEnding === 'function') checkCapoEnding();
    resetPoolRack();
  } else if (!anyMoving && ((pool.mode === 'classic' && pool.pottedCount >= 4) || pool.shotsLeft <= 0)) {
    if (pool.mode === 'classic' && pool.pottedCount >= 4) {
      state.poolWins++;
      const bonus = 180 + pool.streak * 15;
      state.money += bonus; state.rep += 22;
      if (typeof gainXP === 'function') gainXP(80);
      if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
      if (typeof updateHUD === 'function') updateHUD();
      if (typeof showToast === 'function') showToast(`🎱🏆 ¡VICTORIA PRO EN BILLAR EL 011! +$${bonus} y +22 Rep`, '#06d6a0');
      if (typeof checkCapoEnding === 'function') checkCapoEnding();
    } else if (typeof showToast === 'function') {
      showToast('🎱 Se acabaron los tiros. ¡Inténtalo de nuevo!', '#ef476f');
    }
    resetPoolRack();
  }

  pool.rafId = requestAnimationFrame(stepPoolMinigame);
}
window.openPoolMinigame = openPoolMinigame;
window.closePoolMinigame = closePoolMinigame;

// ==================== 12. SISTEMA DE VÍNCULOS DEL ESCUADRÓN (squadBondSys) ====================
const squadBondSys = {
  bonds: [25, 25, 25, 25], // 0: Jesús, 1: Alonso, 2: Frank, 3: Rudolf
  _healTick: 0,

  ensureState() {
    if (typeof state === 'undefined') return;
    if (!Array.isArray(state.squadBonds) || state.squadBonds.length !== 4) {
      state.squadBonds = [...this.bonds];
    }
    this.bonds = state.squadBonds;
  },

  getRankLabel(val) {
    if (val >= 90) return 'Leyendas del 011';
    if (val >= 65) return 'Banda Firme';
    if (val >= 35) return 'Compas';
    return 'Conocidos';
  },

  addBond(charId, amount = 5, reason = '') {
    this.ensureState();
    if (charId < 0 || charId > 3) return;
    const prev = this.bonds[charId];
    this.bonds[charId] = Math.max(0, Math.min(100, prev + amount));
    if (Math.floor(this.bonds[charId] / 25) > Math.floor(prev / 25) && typeof showToast === 'function') {
      const name = SQUAD[charId] ? SQUAD[charId].name : 'Compa';
      showToast(`🤝 ¡Vínculo con ${name} subió a "${this.getRankLabel(this.bonds[charId])}"! ${reason}`, '#ffd166');
    }
  },

  getTeamPassiveBonus() {
    this.ensureState();
    const avg = (this.bonds[0] + this.bonds[1] + this.bonds[2] + this.bonds[3]) / 4;
    return {
      dmgMult: 1 + (avg / 100) * 0.12,   // hasta +12% daño
      dashRegen: (avg / 100) * 4.5,      // hasta +4.5 energía/s
      passiveHeal: avg >= 60 ? 2 : 0     // +2 HP cada 6s en Banda Firme+
    };
  },

  update(dt) {
    if (typeof state === 'undefined' || !state.started) return;
    const bonus = this.getTeamPassiveBonus();
    if (typeof player !== 'undefined' && player && bonus.dashRegen > 0) {
      player.dashEnergy = Math.min(100, player.dashEnergy + bonus.dashRegen * dt);
    }
    if (bonus.passiveHeal > 0 && state.hp < state.maxHp) {
      this._healTick += dt;
      if (this._healTick >= 6.0) {
        this._healTick = 0;
        state.hp = Math.min(state.maxHp, state.hp + bonus.passiveHeal);
      }
    }
  }
};
window.squadBondSys = squadBondSys;

// ==================== 13. ATAQUE COMBINADO COOPERATIVO (TECLA G) ====================
const teamComboSys = {
  cooldown: 0,
  maxCooldown: 14.0,
  _keyBound: false,

  bindKey() {
    if (this._keyBound) return;
    this._keyBound = true;
    window.addEventListener('keydown', (e) => {
      if (typeof state === 'undefined' || !state.started || state.inCar) return;
      if (typeof isDialogueOpen !== 'undefined' && isDialogueOpen) return;
      if (typeof cine !== 'undefined' && cine && cine.active) return;
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'KeyG') this.trigger();
    });
  },

  trigger() {
    if (typeof state === 'undefined' || !state.started || state.inCar) return;
    if (this.cooldown > 0) {
      if (typeof showToast === 'function') {
        showToast(`🤝 Combo de Banda recargando (${this.cooldown.toFixed(1)}s)...`, '#ffd166');
      }
      return;
    }

    const mult = (typeof getDmgMult === 'function' ? getDmgMult() : 1) * squadBondSys.getTeamPassiveBonus().dmgMult;
    const dmg = Math.round(145 * mult);
    const charId = state.charId || 0;
    this.cooldown = this.maxCooldown * ((window.U10 && window.U10.talents) ? window.U10.talents.getCooldownMultiplier() : 1);

    const origin = player.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
    let label = '🤝 COMBO 011';
    let colorHex = 0xffd166;

    if (charId === 0) {
      label = '👑 IMPACTOS PAPI GOD'; colorHex = 0xffd166;
      spawnShockwave3D(player.pos, colorHex, 14, 0.55);
      spawnParticles(origin, 26, colorHex, 9, 6, 0.7, 0.24);
    } else if (charId === 1) {
      label = '⚡ SOBRECARGA GAMER 999MS'; colorHex = 0x00f5ff;
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + player.rotY;
        const end = origin.clone().add(new THREE.Vector3(Math.sin(ang) * 12, 0.4, Math.cos(ang) * 12));
        spawnLightningArc3D(origin, end, colorHex, 0.34, 1.1);
      }
    } else if (charId === 2) {
      label = '🛡️ ONDA CHILL + ESCUDO'; colorHex = 0x4cc9f0;
      state.shield = Math.min(100, state.shield + 35);
      spawnShockwave3D(player.pos, colorHex, 12, 0.5);
    } else {
      label = '☢️ ABRAZO SÍSMICO GAMMA'; colorHex = 0x70e000;
      spawnShockwave3D(player.pos, colorHex, 15, 0.6);
      spawnParticles(origin, 28, colorHex, 8, 8, 0.75, 0.25);
    }

    if (typeof shakeTimer !== 'undefined') shakeTimer = 0.32;
    if (typeof audio !== 'undefined' && audio.playShockwave) audio.playShockwave();
    const hits = (typeof hitNearbyEnemiesAoE === 'function')
      ? hitNearbyEnemiesAoE(player.pos, 13.5, dmg, label)
      : 0;

    squadAI.forEach(ai => {
      squadBondSys.addBond(ai.profile.id, 3, '');
      if (typeof sayBubble === 'function') sayBubble(ai, '¡Puro CBTIS 011 compa! 🔥', 2.6);
    });

    if (typeof styleSys !== 'undefined' && hits > 0) styleSys.add(160, label);
    if (typeof showToast === 'function') {
      showToast(`${label} ${hits > 0 ? `(${hits} impacto/s • ${dmg} dmg)` : '(Escuadrón sincronizado)'}`, '#' + colorHex.toString(16).padStart(6, '0'));
    }
    if (typeof updateHUD === 'function') updateHUD();
  },

  update(dt) {
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
  }
};
window.teamComboSys = teamComboSys;
window.triggerTeamCombo = () => teamComboSys.trigger();
teamComboSys.bindKey();

// ==================== 14. ANIMACIÓN DE ELENCO, PERRITOS Y ETIQUETAS (CON CULLING) ====================
function updateCastVisuals(dt, elapsed) {
  squadBondSys.update(dt);
  teamComboSys.update(dt);

  const pPos = (typeof player !== 'undefined' && player && player.pos) ? player.pos : null;
  const camPos = (typeof camera !== 'undefined' && camera) ? camera.position : null;

  // Perritos de la entrada (mueven cola cuando te acercas)
  for (let i = 0; i < entranceDogs.length; i++) {
    const d = entranceDogs[i];
    if (!d.mesh) continue;
    if (pPos && d.pos.distanceToSquared(pPos) > 70 * 70) continue;
    const near = pPos && d.pos.distanceToSquared(pPos) < 12 * 12;
    if (d.tail) d.tail.rotation.y = Math.sin(elapsed * (near ? 14 : 4.5) + d.phase) * (near ? 0.55 : 0.25);
    if (d.tag && camPos) d.tag.lookAt(camPos);
  }

  // Barriles de La Nota Verde (Juan Carlos Bodoque)
  for (let i = 0; i < bodoqueTrashItems.length; i++) {
    const t = bodoqueTrashItems[i];
    if (!t.mesh || !t.mesh.visible) continue;
    if (t.halo) t.halo.rotation.z += dt * 2.2;
    if (t.tag && camPos) t.tag.lookAt(camPos);
  }

  // Aro de Luz de la misión de Alonso
  if (lalaRingItem && lalaRingItem.mesh && lalaRingItem.mesh.visible) {
    lalaRingItem.mesh.rotation.y += dt * 1.8;
    if (lalaRingItem.tag && camPos) lalaRingItem.tag.lookAt(camPos);
  }
}
window.updateCastVisuals = updateCastVisuals;
// ==================== FIN DE JS/PERSONAJES.JS (EDICIÓN UNIFICADA v8 — 5/5 ARCHIVO COMPLETO) ====================