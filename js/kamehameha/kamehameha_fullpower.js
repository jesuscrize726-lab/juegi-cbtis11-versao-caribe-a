// =================================================================================================
// CBTIS 011 — KAMEHAMEHA FULL POWER ULTRA (20 SEGUNDOS) (js/kamehameha/kamehameha_fullpower.js)
// Cielo apagado + Vórtice de tormenta 3D + Truenos cayendo del cielo + Rocas levitando +
// Rayo 3D de 5 capas (Mach rings, 3 hélices, 6 relámpagos, cono de retroceso) + Explosión 3D.
// =================================================================================================
window.KAMEHAMEHA_FP = (() => {
  'use strict';

  const DEFAULT_CONFIG = {
    enabled: true,
    cost: 5000,
    cooldown: 60,
    beamTickDmg: 450,
    impactDmg: 4800
  };
  const config = { ...DEFAULT_CONFIG };

  // Duración extendida a 20.0 segundos exactos (6 fases épicas)
  const PHASE_DURATIONS = {
    FASE_1: 3.0, // Despertar (0 - 3s): cielo se apaga, vórtice de tormenta, primeros truenos
    FASE_2: 4.0, // Concentración (3 - 7s): postura clásica, esfera 3D, rocas levitando, rayos
    FASE_3: 3.0, // Sobrecarga (7 - 10s): columnas, grietas, tormenta eléctrica intensa
    FASE_4: 4.5, // Liberación (10 - 14.5s): rayo 3D colosal 5 capas + truenos sobre el haz
    FASE_5: 3.5, // Impacto (14.5 - 18s): cámara lenta TIME_MGR + explosión multicapa 3D
    FASE_6: 2.0  // Silencio (18 - 20s): tormenta se disipa y todo vuelve limpio
  };
  const PHASE_ORDER = ['FASE_1', 'FASE_2', 'FASE_3', 'FASE_4', 'FASE_5', 'FASE_6'];
  const TOTAL_DURATION = 20.0;

  let cachedTex = null;
  function getPlasmaTextures() {
    if (cachedTex) return cachedTex;

    const makeTex = (w, h, fn) => {
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      fn(cv.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    };

    // Corriente de plasma azul eléctrico de alta velocidad
    const beamPlasma = makeTex(256, 256, (c, w, h) => {
      c.fillStyle = '#001540';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 48; i++) {
        const x = Math.random() * w;
        const bw = 3 + Math.random() * 16;
        const g = c.createLinearGradient(x - bw, 0, x + bw, 0);
        g.addColorStop(0, 'rgba(0,119,255,0)');
        g.addColorStop(0.5, i % 3 === 0 ? 'rgba(255,255,255,0.94)' : 'rgba(0,245,255,0.88)');
        g.addColorStop(1, 'rgba(0,119,255,0)');
        c.fillStyle = g;
        c.fillRect(x - bw, 0, bw * 2, h);
      }
      for (let k = 0; k < 34; k++) {
        c.fillStyle = 'rgba(224,251,255,0.26)';
        c.fillRect(0, Math.random() * h, w, 2 + Math.random() * 4);
      }
    });
    beamPlasma.repeat.set(2, 7);

    // Energía turbulenta para esfera de Ki y explosión
    const orbPlasma = makeTex(256, 256, (c, w, h) => {
      const bg = c.createRadialGradient(w * 0.5, h * 0.5, 8, w * 0.5, h * 0.5, w * 0.56);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.36, '#00f5ff');
      bg.addColorStop(0.76, '#0066ff');
      bg.addColorStop(1, '#02153d');
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,255,255,0.62)';
      c.lineWidth = 3;
      for (let i = 0; i < 20; i++) {
        c.beginPath();
        c.arc(Math.random() * w, Math.random() * h, 14 + Math.random() * 34, 0, Math.PI * 1.45);
        c.stroke();
      }
    });

    // Flamas verticales transparentes en bordes (cero bordes cuadrados)
    const auraFlame = makeTex(256, 256, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) {
        const x = (i / 26) * w;
        const g = c.createLinearGradient(0, h, 0, 0);
        g.addColorStop(0.0, 'rgba(0,119,255,0)');
        g.addColorStop(0.16, 'rgba(0,245,255,0.72)');
        g.addColorStop(0.52, i % 2 === 0 ? 'rgba(255,255,255,0.62)' : 'rgba(0,180,255,0.48)');
        g.addColorStop(1.0, 'rgba(0,245,255,0)');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x - 10, h);
        c.quadraticCurveTo(x + (Math.random() - 0.5) * 18, h * 0.44, x, h * (0.04 + Math.random() * 0.22));
        c.quadraticCurveTo(x + 12, h * 0.56, x + 12, h);
        c.closePath();
        c.fill();
      }
    });

    // Vórtice de nubes de tormenta en el cielo
    const stormTex = makeTex(512, 512, (c, w, h) => {
      const cx = w * 0.5, cy = h * 0.5;
      const g = c.createRadialGradient(cx, cy, 24, cx, cy, w * 0.5);
      g.addColorStop(0.0, 'rgba(0, 140, 255, 0.35)');
      g.addColorStop(0.28, 'rgba(5, 18, 48, 0.92)');
      g.addColorStop(0.65, 'rgba(2, 6, 18, 0.96)');
      g.addColorStop(1.0, 'rgba(1, 2, 8, 0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let s = 0; s < 36; s++) {
        const ang = (s / 36) * Math.PI * 2;
        c.strokeStyle = s % 3 === 0 ? 'rgba(0, 245, 255, 0.26)' : 'rgba(14, 34, 82, 0.55)';
        c.lineWidth = 8 + (s % 4) * 5;
        c.beginPath();
        c.arc(cx, cy, 55 + s * 5.2, ang, ang + 1.35);
        c.stroke();
      }
    });

    cachedTex = { beamPlasma, orbPlasma, auraFlame, stormTex };
    return cachedTex;
  }

  const rt = {
    state: 'IDLE',
    phaseTime: 0,
    totalTime: 0,
    cooldownLeft: 0,
    thunderCD: 0,
    originPos: new THREE.Vector3(),
    forwardDir: new THREE.Vector3(0, 0, 1),
    impactPos: new THREE.Vector3(),
    targetEnemy: null,
    beamTicksDone: 0,
    hadBat: false,
    hadGun: false,
    savedWorld: null,
    fxGroup3D: null,
    skyDome3D: null,
    stormVortex3D: null,
    skyThunderBolts: [],
    levitatingRocks: [],
    auraGroup3D: null,
    auraFlames: [],
    auraRings: [],
    sphereGroup3D: null,
    pillars3D: [],
    cracks3D: [],
    beamGroup3D: null,
    beamBolts3D: [],
    beamRings3D: [],
    beamMachRings3D: [],
    recoilCone3D: null,
    explosionGroup3D: null,
    expShards3D: [],
    keyLight3D: null,
    btnEl: null
  };

  // ==================== AUDIO PROCEDURAL (CON TRUENO REAL DEL CIELO) ====================
  const sfx = (() => {
    let chargeNodes = null;
    let beamNodes = null;

    function getCtx() {
      if (typeof audio !== 'undefined' && audio && audio.ctx) {
        if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
        return audio.ctx;
      }
      return null;
    }
    function gMul() {
      if (typeof audio !== 'undefined' && audio) {
        if (audio.muted) return 0;
        return (typeof audio.masterScale === 'number' ? audio.masterScale : 1) * (typeof audio.sfxScale === 'number' ? audio.sfxScale : 1);
      }
      return 1;
    }

    // Trueno procedural real: chasquido eléctrico agudo + estruendo subgrave con cola
    function playThunderCrack(intensity = 1.0) {
      const c = getCtx(), v = gMul();
      if (!c || v <= 0.001) return;
      const now = c.currentTime;

      // 1) Chasquido inicial de rayo rompiendo el aire
      const crackLen = Math.floor(c.sampleRate * 0.22);
      const crackBuf = c.createBuffer(1, crackLen, c.sampleRate);
      const cd = crackBuf.getChannelData(0);
      for (let i = 0; i < crackLen; i++) cd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (crackLen * 0.22));
      const crackSrc = c.createBufferSource();
      crackSrc.buffer = crackBuf;
      const hp = c.createBiquadFilter();
      hp.type = 'bandpass'; hp.frequency.value = 1850; hp.Q.value = 1.2;
      const cg = c.createGain();
      cg.gain.setValueAtTime(0.42 * intensity * v, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      crackSrc.connect(hp); hp.connect(cg); cg.connect(c.destination);
      crackSrc.start(now);

      // 2) Estruendo grave retumbando por el cielo (1.6s)
      const rumbleLen = Math.floor(c.sampleRate * 1.65);
      const rumbleBuf = c.createBuffer(1, rumbleLen, c.sampleRate);
      const rd = rumbleBuf.getChannelData(0);
      for (let i = 0; i < rumbleLen; i++) {
        const env = Math.exp(-i / (rumbleLen * 0.42)) * (0.65 + 0.35 * Math.sin(i * 0.0028));
        rd[i] = (Math.random() * 2 - 1) * env;
      }
      const rumSrc = c.createBufferSource();
      rumSrc.buffer = rumbleBuf;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(240, now);
      lp.frequency.exponentialRampToValueAtTime(68, now + 1.55);
      const rg = c.createGain();
      rg.gain.setValueAtTime(0.55 * intensity * v, now + 0.04);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 1.65);
      rumSrc.connect(lp); lp.connect(rg); rg.connect(c.destination);
      rumSrc.start(now + 0.04);
    }

    function playAwaken() {
      const c = getCtx(), v = gMul();
      if (!c || v <= 0.001) return;
      const now = c.currentTime;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(62, now); o.frequency.exponentialRampToValueAtTime(360, now + 0.75);
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.42 * v, now + 0.09); g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      o.connect(g); g.connect(c.destination); o.start(now); o.stop(now + 1.1);
    }

    function startCharge() {
      stopCharge();
      const c = getCtx(), v = gMul();
      if (!c || v <= 0.001) return;
      const now = c.currentTime;
      const o1 = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o1.type = 'sawtooth'; o2.type = 'triangle';
      o1.frequency.setValueAtTime(105, now); o1.frequency.exponentialRampToValueAtTime(590, now + 6.9);
      o2.frequency.setValueAtTime(158, now); o2.frequency.exponentialRampToValueAtTime(880, now + 6.9);
      f.type = 'bandpass'; f.frequency.setValueAtTime(300, now); f.frequency.exponentialRampToValueAtTime(2400, now + 6.9); f.Q.value = 2.4;
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.24 * v, now + 1.4); g.gain.linearRampToValueAtTime(0.38 * v, now + 6.8);
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(c.destination);
      o1.start(now); o2.start(now);
      chargeNodes = { o1, o2, g };
    }

    function stopCharge() {
      if (!chargeNodes) return;
      const c = getCtx();
      try {
        if (c) {
          chargeNodes.g.gain.cancelScheduledValues(c.currentTime);
          chargeNodes.g.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.14);
          chargeNodes.o1.stop(c.currentTime + 0.18); chargeNodes.o2.stop(c.currentTime + 0.18);
        }
      } catch (_) {}
      chargeNodes = null;
    }

    function startBeam() {
      stopCharge(); stopBeam();
      const c = getCtx(), v = gMul();
      if (!c || v <= 0.001) return;
      const now = c.currentTime;
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * 4.6), c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = c.createBufferSource(); n.buffer = buf;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 950; bp.Q.value = 0.72;
      const sub = c.createOscillator(); sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(92, now); sub.frequency.linearRampToValueAtTime(52, now + 4.4);
      const g = c.createGain();
      g.gain.setValueAtTime(0.01, now); g.gain.linearRampToValueAtTime(0.42 * v, now + 0.08);
      g.gain.setValueAtTime(0.36 * v, now + 4.0); g.gain.exponentialRampToValueAtTime(0.001, now + 4.55);
      n.connect(bp); bp.connect(g); sub.connect(g); g.connect(c.destination);
      n.start(now); sub.start(now); n.stop(now + 4.6); sub.stop(now + 4.6);
      beamNodes = { n, sub, g };
    }

    function stopBeam() {
      if (!beamNodes) return;
      const c = getCtx();
      try {
        if (c) {
          beamNodes.g.gain.cancelScheduledValues(c.currentTime);
          beamNodes.g.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.16);
          beamNodes.n.stop(c.currentTime + 0.2); beamNodes.sub.stop(c.currentTime + 0.2);
        }
      } catch (_) {}
      beamNodes = null;
    }

    function playImpact() {
      stopBeam();
      playThunderCrack(1.25);
      const c = getCtx(), v = gMul();
      if (!c || v <= 0.001) return;
      const now = c.currentTime;
      const sub = c.createOscillator(), g = c.createGain();
      sub.type = 'sine'; sub.frequency.setValueAtTime(145, now); sub.frequency.exponentialRampToValueAtTime(16, now + 2.8);
      g.gain.setValueAtTime(0.64 * v, now); g.gain.exponentialRampToValueAtTime(0.001, now + 2.9);
      sub.connect(g); g.connect(c.destination); sub.start(now); sub.stop(now + 2.95);
    }

    function speak(text, pitch = 0.96, rate = 0.78) {
      if (!('speechSynthesis' in window) || (typeof audio !== 'undefined' && audio && audio.muted)) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'es-MX'; u.pitch = pitch; u.rate = rate; u.volume = 1;
        window.speechSynthesis.speak(u);
      } catch (_) {}
    }

    return { playThunderCrack, playAwaken, startCharge, stopCharge, startBeam, stopBeam, playImpact, speak, stopAll: () => { stopCharge(); stopBeam(); } };
  })();

  // ==================== DISPOSE SEGURO (RESPETANDO TEXTURAS COMPARTIDAS) ====================
  function disposeTree(obj) {
    if (!obj) return;
    const shared = cachedTex ? Object.values(cachedTex) : [];
    obj.traverse(n => {
      if (n.geometry && n.geometry.dispose) n.geometry.dispose();
      if (n.material) {
        const list = Array.isArray(n.material) ? n.material : [n.material];
        list.forEach(m => {
          if (!m) return;
          if (m.map && !shared.includes(m.map) && m.map.dispose) m.map.dispose();
          if (m.dispose) m.dispose();
        });
      }
    });
  }

  // ==================== TRUENO GIGANTE 3D CAYENDO DEL CIELO CON RAMIFICACIONES ====================
  function spawnSkyThunderbolt3D(targetPos, intensity = 1.0) {
    if (!rt.fxGroup3D) return;
    const g = new THREE.Group();
    const topY = 44;
    const botY = Math.max(0.1, targetPos.y || 0);
    const segs = 16;

    const mainPts = [];
    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const sway = Math.sin(f * Math.PI) * 3.2;
      mainPts.push(new THREE.Vector3(
        targetPos.x + (Math.random() - 0.5) * sway,
        topY - (topY - botY) * f,
        targetPos.z + (Math.random() - 0.5) * sway
      ));
    }

    // Tronco principal grueso (blanco + halo cian)
    const curve = new THREE.CatmullRomCurve3(mainPts);
    const coreMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 22, 0.22 * intensity, 5, false),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const glowMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 22, 0.58 * intensity, 6, false),
      new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    g.add(glowMesh, coreMesh);

    // 2–3 ramificaciones secundarias saliéndose hacia los lados
    const branches = 2 + Math.floor(Math.random() * 2);
    for (let b = 0; b < branches; b++) {
      const startIdx = 3 + Math.floor(Math.random() * 8);
      const p0 = mainPts[startIdx];
      const bPts = [p0.clone()];
      const dirX = (Math.random() - 0.5) * 9;
      const dirZ = (Math.random() - 0.5) * 9;
      for (let s = 1; s <= 5; s++) {
        const f = s / 5;
        bPts.push(new THREE.Vector3(
          p0.x + dirX * f + (Math.random() - 0.5) * 1.4,
          p0.y - f * 10,
          p0.z + dirZ * f + (Math.random() - 0.5) * 1.4
        ));
      }
      const bCurve = new THREE.CatmullRomCurve3(bPts);
      const bMesh = new THREE.Mesh(
        new THREE.TubeGeometry(bCurve, 10, 0.09 * intensity, 4, false),
        new THREE.MeshBasicMaterial({ color: 0x90e0ef, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      g.add(bMesh);
    }

    // Anillo eléctrico expansivo + flash de luz en el impacto
    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 1.5, 24),
      new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.set(targetPos.x, botY + 0.14, targetPos.z);
    g.add(groundRing);

    const flashLight = new THREE.PointLight(0x8be9fd, 14 * intensity, 45);
    flashLight.position.set(targetPos.x, botY + 3.5, targetPos.z);
    g.add(flashLight);

    rt.fxGroup3D.add(g);
    rt.skyThunderBolts.push({ group: g, groundRing, flashLight, life: 0.36, maxLife: 0.36 });

    sfx.playThunderCrack(intensity);
    if (window.NEON_VFX) {
      window.NEON_VFX.triggerFlash('#c8f7ff', 0.24 * intensity, 7.5);
      window.NEON_VFX.addShake(8 * intensity);
      const sc = window.NEON_VFX.project3DToScreen(new THREE.Vector3(targetPos.x, botY + 1.0, targetPos.z));
      if (sc.visible) window.NEON_VFX.spawnBurst(sc.x, sc.y, 12, 'goku', 120, 420, 20, 0.38, true);
    }
  }

  function buildHelixTube(beamLen, radius, turns, phaseOffset, tubeRad, colorHex) {
    const pts = [];
    const segs = 48;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const ang = t * Math.PI * 2 * turns + phaseOffset;
      const r = radius * (0.55 + Math.min(1, t * 4) * 0.45);
      pts.push(new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r, t * beamLen));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.Mesh(
      new THREE.TubeGeometry(curve, 56, tubeRad, 6, false),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })
    );
  }

  function build3DAssets() {
    cleanup3DAssets();
    const tex = getPlasmaTextures();
    const g = new THREE.Group();
    rt.fxGroup3D = g;

    // 0. CÚPULA DE CIELO APAGADO + VÓRTICE DE NUBES DE TORMENTA 3D
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(175, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0x01040f, side: THREE.BackSide, transparent: true, opacity: 0.0 })
    );
    skyDome.position.copy(rt.originPos);
    g.add(skyDome);
    rt.skyDome3D = skyDome;

    const stormG = new THREE.Group();
    stormG.position.set(rt.originPos.x, 30, rt.originPos.z);
    for (let layer = 0; layer < 2; layer++) {
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(64 + layer * 24, 36),
        new THREE.MeshBasicMaterial({
          map: tex.stormTex,
          color: layer === 0 ? 0x00aaff : 0x091a3d,
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      disc.rotation.x = Math.PI / 2;
      disc.position.y = layer * 4.5;
      stormG.add(disc);
    }
    g.add(stormG);
    rt.stormVortex3D = stormG;

    // Piedras arrancadas del piso levitando por la presión del Ki
    rt.levitatingRocks = [];
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x2b3142, roughness: 0.85, metalness: 0.15 });
    for (let i = 0; i < 20; i++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + Math.random() * 0.28, 0), rockMat);
      const ang = (i / 20) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const rad = 2.0 + Math.random() * 6.5;
      rock.position.set(rt.originPos.x + Math.cos(ang) * rad, rt.originPos.y + 0.15, rt.originPos.z + Math.sin(ang) * rad);
      rock.userData = { ang, rad, baseY: rt.originPos.y + 0.15, liftSpd: 0.6 + Math.random() * 1.4, rotSpd: (Math.random() - 0.5) * 4, blasted: false };
      g.add(rock);
      rt.levitatingRocks.push(rock);
    }

    // 1. AURA 3D CON FLAMAS TRANSPARENTES + ANILLOS ASCENDENTES
    const auraG = new THREE.Group();
    auraG.position.copy(rt.originPos);
    rt.auraFlames = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.85, 3.6),
        new THREE.MeshBasicMaterial({
          map: tex.auraFlame,
          color: i % 2 === 0 ? 0x00f5ff : 0xffffff,
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      plane.position.set(Math.cos(ang) * 0.58, 1.6, Math.sin(ang) * 0.58);
      plane.rotation.y = ang + Math.PI / 2;
      auraG.add(plane);
      rt.auraFlames.push(plane);
    }
    rt.auraRings = [];
    for (let r = 0; r < 4; r++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.95 + r * 0.52, 0.036, 8, 32),
        new THREE.MeshBasicMaterial({ color: r % 2 === 0 ? 0xffffff : 0x00f5ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.2 + r * 0.7;
      auraG.add(ring);
      rt.auraRings.push(ring);
    }
    g.add(auraG);
    rt.auraGroup3D = auraG;

    // 2. ESFERA VOLUMÉTRICA 3D EN LAS MANOS (3 capas plasma + 2 anillos orbitales)
    const sg = new THREE.Group();
    const sCore = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const sMid = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 24, 20),
      new THREE.MeshBasicMaterial({ map: tex.orbPlasma, color: 0x00f5ff, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const sOuter = new THREE.Mesh(
      new THREE.SphereGeometry(0.64, 24, 20),
      new THREE.MeshBasicMaterial({ map: tex.orbPlasma, color: 0x0077ff, transparent: true, opacity: 0.40, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    const orbRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.028, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false }));
    const orbRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.024, 8, 36), new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.76, blending: THREE.AdditiveBlending, depthWrite: false }));
    orbRing2.rotation.set(Math.PI * 0.44, Math.PI * 0.25, 0);
    sg.add(sOuter, sMid, sCore, orbRing1, orbRing2);
    sg.visible = false;
    sg.userData = { sCore, sMid, sOuter, orbRing1, orbRing2 };
    g.add(sg);
    rt.sphereGroup3D = sg;

    // 3. COLUMNAS DE SOBRECARGA + 12 GRIETAS LUMINOSAS EN EL SUELO (Fase 3)
    rt.pillars3D = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const dist = 3.4 + (i % 2) * 2.2;
      const pil = new THREE.Mesh(
        new THREE.ConeGeometry(0.48, 22, 12, 1, true),
        new THREE.MeshBasicMaterial({ map: tex.auraFlame, color: i % 2 === 0 ? 0x00f5ff : 0xffffff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      pil.position.set(rt.originPos.x + Math.cos(ang) * dist, rt.originPos.y + 11, rt.originPos.z + Math.sin(ang) * dist);
      pil.visible = false;
      g.add(pil);
      rt.pillars3D.push(pil);
    }

    rt.cracks3D = [];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
      const len = 5.0 + Math.random() * 6.5;
      const crack = new THREE.Mesh(
        new THREE.PlaneGeometry(0.20, len),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00f5ff : 0xffffff, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      crack.rotation.x = -Math.PI / 2;
      crack.rotation.z = -ang;
      crack.position.set(rt.originPos.x + Math.sin(ang) * (len * 0.5 + 0.5), rt.originPos.y + 0.08, rt.originPos.z + Math.cos(ang) * (len * 0.5 + 0.5));
      crack.visible = false;
      g.add(crack);
      rt.cracks3D.push(crack);
    }

    // 4. RAYO 3D COLOSAL DE 5 CAPAS INDEPENDIENTES (Fase 4)
    const beamDist = Math.max(26, Math.min(76, rt.originPos.distanceTo(rt.impactPos) + 5));
    const bg = new THREE.Group();

    // Capa 1: Núcleo celestial blanco puro + 7 diamantes/anillos Mach internos pulsando
    const c1Core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.62, beamDist, 22, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98, side: THREE.DoubleSide })
    );
    c1Core.rotation.x = Math.PI / 2; c1Core.position.z = beamDist * 0.5;

    rt.beamMachRings3D = [];
    for (let m = 0; m < 7; m++) {
      const mach = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 2.6, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xe0fbff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      mach.rotation.x = Math.PI / 2;
      mach.position.z = (m / 7) * beamDist;
      bg.add(mach);
      rt.beamMachRings3D.push(mach);
    }

    // Capa 2: Corriente azul eléctrica con textura de plasma animada
    const c2Stream = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.32, beamDist, 24, 1, true),
      new THREE.MeshBasicMaterial({ map: tex.beamPlasma, color: 0x00f5ff, transparent: true, opacity: 0.84, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    c2Stream.rotation.x = Math.PI / 2; c2Stream.position.z = beamDist * 0.5;

    // Capa 3: Envoltura turbulenta (3 hélices 3D en blanco, cian y azul eléctrico girando distinto)
    const c3HelixA = buildHelixTube(beamDist, 2.05, 5.5, 0, 0.17, 0xffffff);
    const c3HelixB = buildHelixTube(beamDist, 2.35, 4.5, Math.PI * 0.66, 0.15, 0x00f5ff);
    const c3HelixC = buildHelixTube(beamDist, 2.65, 3.5, Math.PI * 1.33, 0.14, 0x0077ff);

    // Capa 4: Electricidad 3D (6 relámpagos quebrados recorriendo toda la longitud)
    rt.beamBolts3D = [];
    for (let b = 0; b < 6; b++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(20 * 3), 3));
      const line = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({ color: b % 2 === 0 ? 0xffffff : 0x00f5ff, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending })
      );
      bg.add(line);
      rt.beamBolts3D.push({ line, geo, phase: (b / 6) * Math.PI * 2 });
    }

    // Capa 5: Aura exterior + 10 anillos de choque + Cono de retroceso detrás del jugador + Boca + Trinchera
    const c5Outer = new THREE.Mesh(
      new THREE.CylinderGeometry(3.25, 2.45, beamDist, 24, 1, true),
      new THREE.MeshBasicMaterial({ map: tex.beamPlasma, color: 0x0077ff, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    c5Outer.rotation.x = Math.PI / 2; c5Outer.position.z = beamDist * 0.5;

    const muzzle = new THREE.Mesh(
      new THREE.SphereGeometry(2.15, 20, 16),
      new THREE.MeshBasicMaterial({ map: tex.orbPlasma, color: 0xe0fbff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    muzzle.position.z = 0.7;

    // Cono de retroceso de aire/energía detrás de las manos
    const recoilCone = new THREE.Mesh(
      new THREE.ConeGeometry(3.8, 7.5, 20, 1, true),
      new THREE.MeshBasicMaterial({ map: tex.auraFlame, color: 0x00f5ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    recoilCone.rotation.x = Math.PI / 2;
    recoilCone.position.z = -3.6;
    bg.add(recoilCone);
    rt.recoilCone3D = recoilCone;

    rt.beamRings3D = [];
    for (let r = 0; r < 10; r++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.65 + (r % 2) * 0.55, 0.12, 8, 32),
        new THREE.MeshBasicMaterial({ color: r % 2 === 0 ? 0xffffff : 0x00f5ff, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      ring.position.z = (r / 10) * beamDist;
      bg.add(ring);
      rt.beamRings3D.push(ring);
    }

    // Trinchera luminosa en el suelo quemado bajo el rayo
    const scorch = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, beamDist),
      new THREE.MeshBasicMaterial({ color: 0x00c8ff, transparent: true, opacity: 0.48, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    scorch.rotation.x = -Math.PI / 2;
    scorch.position.set(0, -1.24, beamDist * 0.5);
    bg.add(scorch);

    bg.add(c5Outer, c2Stream, c3HelixA, c3HelixB, c3HelixC, c1Core, muzzle);
    bg.visible = false;
    bg.userData = { beamDist, c1Core, c2Stream, c3HelixA, c3HelixB, c3HelixC, c5Outer, muzzle };
    g.add(bg);
    rt.beamGroup3D = bg;

    // 5. EXPLOSIÓN 3D MULTICAPA REAL (Fase 5)
    const eg = new THREE.Group();
    const eCore = new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false }));
    const eMid = new THREE.Mesh(new THREE.SphereGeometry(4.8, 24, 20), new THREE.MeshBasicMaterial({ map: tex.orbPlasma, color: 0x00f5ff, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false }));
    const eOuter = new THREE.Mesh(new THREE.SphereGeometry(7.2, 24, 20), new THREE.MeshBasicMaterial({ map: tex.orbPlasma, color: 0x0077ff, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    const eRingA = new THREE.Mesh(new THREE.TorusGeometry(7.6, 0.36, 10, 42), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false }));
    eRingA.rotation.x = Math.PI / 2;
    const eRingB = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.28, 10, 42), new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    eRingB.rotation.set(Math.PI * 0.34, Math.PI * 0.22, 0);
    const expPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(2.0, 5.6, 44, 20, 1, true),
      new THREE.MeshBasicMaterial({ map: tex.auraFlame, color: 0x00f5ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    expPillar.position.y = 21;

    rt.expShards3D = [];
    for (let s = 0; s < 24; s++) {
      const sh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32 + Math.random() * 0.42, 0),
        new THREE.MeshBasicMaterial({ color: s % 2 === 0 ? 0xffffff : 0x00f5ff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
      );
      const a = Math.random() * Math.PI * 2;
      const spd = 9 + Math.random() * 16;
      sh.userData = { vel: new THREE.Vector3(Math.cos(a) * spd, 7 + Math.random() * 15, Math.sin(a) * spd) };
      eg.add(sh);
      rt.expShards3D.push(sh);
    }

    eg.add(eOuter, eMid, eCore, eRingA, eRingB, expPillar);
    eg.position.copy(rt.impactPos).add(new THREE.Vector3(0, 1.8, 0));
    eg.visible = false;
    eg.userData = { eCore, eMid, eOuter, eRingA, eRingB, expPillar };
    g.add(eg);
    rt.explosionGroup3D = eg;

    const kl = new THREE.PointLight(0x00f5ff, 0, 90);
    kl.position.copy(rt.originPos).add(new THREE.Vector3(0, 3.5, 0));
    g.add(kl);
    rt.keyLight3D = kl;

    scene.add(g);
  }

  function updateBeamBolts3D() {
    if (!rt.beamGroup3D || !rt.beamBolts3D.length) return;
    const len = rt.beamGroup3D.userData.beamDist;
    for (let b = 0; b < rt.beamBolts3D.length; b++) {
      const item = rt.beamBolts3D[b];
      const arr = item.geo.attributes.position.array;
      const baseAng = item.phase + rt.totalTime * (b % 2 === 0 ? 6.4 : -6.4);
      for (let i = 0; i < 20; i++) {
        const f = i / 19;
        const ang = baseAng + f * 8.2;
        const rad = (1.3 + Math.random() * 1.65) * Math.sin(Math.min(1, f * 5) * Math.PI * 0.5);
        arr[i * 3]     = Math.cos(ang) * rad + (Math.random() - 0.5) * 0.5;
        arr[i * 3 + 1] = Math.sin(ang) * rad + (Math.random() - 0.5) * 0.5;
        arr[i * 3 + 2] = f * len;
      }
      item.geo.attributes.position.needsUpdate = true;
    }
  }

  function updateSkyThunderBolts(dt) {
    for (let i = rt.skyThunderBolts.length - 1; i >= 0; i--) {
      const tb = rt.skyThunderBolts[i];
      tb.life -= dt;
      if (tb.life <= 0) {
        if (tb.group.parent) tb.group.parent.remove(tb.group);
        disposeTree(tb.group);
        rt.skyThunderBolts.splice(i, 1);
        continue;
      }
      const p = tb.life / tb.maxLife;
      tb.groundRing.scale.setScalar(1 + (1 - p) * 7.5);
      tb.groundRing.material.opacity = p * 0.9;
      tb.flashLight.intensity = 16 * p;
      tb.group.visible = p > 0.25 || Math.floor(p * 40) % 2 === 0;
    }
  }

  function cleanup3DAssets() {
    rt.skyThunderBolts = [];
    if (rt.fxGroup3D) {
      scene.remove(rt.fxGroup3D);
      disposeTree(rt.fxGroup3D);
      rt.fxGroup3D = null;
    }
    rt.skyDome3D = null;
    rt.stormVortex3D = null;
    rt.levitatingRocks = [];
    rt.auraGroup3D = null;
    rt.auraFlames = [];
    rt.auraRings = [];
    rt.sphereGroup3D = null;
    rt.pillars3D = [];
    rt.cracks3D = [];
    rt.beamGroup3D = null;
    rt.beamBolts3D = [];
    rt.beamRings3D = [];
    rt.beamMachRings3D = [];
    rt.recoilCone3D = null;
    rt.explosionGroup3D = null;
    rt.expShards3D = [];
    rt.keyLight3D = null;
  }

  function captureWorldLighting() {
    const saved = { bg: scene.background ? scene.background.clone() : null, fog: scene.fog, lights: [] };
    scene.traverse(obj => {
      if (obj.isLight && (!rt.fxGroup3D || obj !== rt.keyLight3D)) {
        saved.lights.push({ light: obj, color: obj.color.clone(), intensity: obj.intensity });
      }
    });
    return saved;
  }

  // Apaga el cielo y las luces del campus para lograr un contraste eléctrico dramático
  function setStormDarkness(darkFactor, blueGlow) {
    if (!rt.savedWorld) return;
    const baseBg = rt.savedWorld.bg || new THREE.Color(0x1b263b);
    const stormBg = new THREE.Color(0x01030b).lerp(new THREE.Color(0x031838), blueGlow);
    scene.background = baseBg.clone().lerp(stormBg, darkFactor);
    scene.fog = new THREE.FogExp2(0x020817, 0.008 + darkFactor * 0.009);
    if (rt.skyDome3D) rt.skyDome3D.material.opacity = Math.min(0.95, darkFactor * 0.95);
    if (rt.stormVortex3D) {
      rt.stormVortex3D.children.forEach((disc, idx) => {
        disc.material.opacity = darkFactor * (idx === 0 ? 0.85 : 0.65);
      });
    }
    for (let i = 0; i < rt.savedWorld.lights.length; i++) {
      const item = rt.savedWorld.lights[i];
      if (!item.light) continue;
      item.light.intensity = item.intensity * (1 - darkFactor * 0.86);
      item.light.color.copy(item.color).lerp(new THREE.Color(0x6be8ff), blueGlow * 0.75);
    }
  }

  function restoreWorldLighting() {
    if (!rt.savedWorld) return;
    scene.background = rt.savedWorld.bg;
    scene.fog = rt.savedWorld.fog;
    rt.savedWorld.lights.forEach(item => {
      if (item.light) { item.light.color.copy(item.color); item.light.intensity = item.intensity; }
    });
    rt.savedWorld = null;
  }

  // ==================== DAÑO REAL ====================
  function locateEnemyTarget() {
    if (window.DIO_AI && window.DIO_AI.dioBoss && window.DIO_AI.dioBoss.active) return window.DIO_AI.dioBoss;
    if (typeof bully !== 'undefined' && bully && bully.active) return bully;
    if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.active) return hulkBoss;
    if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) return electroBoss;
    if (typeof psychoAlonso !== 'undefined' && psychoAlonso && psychoAlonso.active) return psychoAlonso;
    if (typeof sansBoss !== 'undefined' && sansBoss && sansBoss.active) return sansBoss;
    if (typeof hellDemon !== 'undefined' && hellDemon && hellDemon.alive) return hellDemon;
    return null;
  }

  function applyRealDamage(amount, isImpact = false) {
    const mult = typeof getDmgMult === 'function' ? getDmgMult() : 1;
    const dmg = Math.round(amount * mult);
    let hits = 0;

    if (window.DIO_AI && window.DIO_AI.dioBoss && window.DIO_AI.dioBoss.active) {
      window.DIO_AI.damageDio(dmg, isImpact ? '💥 FULL POWER' : '💠 KAMEHAMEHA'); hits++;
    }
    if (typeof bully !== 'undefined' && bully && bully.active) { damageBully(dmg); hits++; }
    if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.active) { damageHulk(dmg); hits++; }
    if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
      if (typeof electroGenerators !== 'undefined') electroGenerators.forEach((g, idx) => { if (g.alive) damageElectroGenerator(idx, 9999); });
      damageElectroMateo(dmg); hits++;
    }
    if (typeof psychoAlonso !== 'undefined' && psychoAlonso && psychoAlonso.active) {
      if (typeof psychoClones !== 'undefined') psychoClones.forEach(c => { c.hp = 0; });
      damagePsychoAlonso(dmg); hits++;
    }
    if (typeof sansBoss !== 'undefined' && sansBoss && sansBoss.active) {
      for (let s = 0; s < (isImpact ? 26 : 8); s++) { if (sansBoss.active) { sansBoss.dodgeCD = 0; tryHitSans(dmg); } }
      hits++;
    }
    if (typeof state !== 'undefined' && state.inHell) {
      if (typeof hellImps !== 'undefined') hellImps.forEach((imp, i) => { if (imp.alive) { damageHellImp(i, dmg); hits++; } });
      if (typeof hellDemon !== 'undefined' && hellDemon && hellDemon.alive) { damageHellDemon(dmg); hits++; }
    }
    if (typeof state !== 'undefined' && state.ufoActive) {
      if (typeof ufoDrones !== 'undefined') for (let i = ufoDrones.length - 1; i >= 0; i--) damageDrone(i, dmg);
      if (typeof damageUfo === 'function') damageUfo(dmg);
      hits++;
    }
    if (typeof cafeZombies !== 'undefined') {
      for (let i = cafeZombies.length - 1; i >= 0; i--) { damageCafeZombie(i, dmg); hits++; }
    }

    if (rt.targetEnemy && rt.targetEnemy.pos) {
      rt.targetEnemy.pos.addScaledVector(rt.forwardDir, isImpact ? 5.6 : 0.6);
      rt.targetEnemy.pos.y = Math.max(0, rt.targetEnemy.pos.y || 0);
      if (rt.targetEnemy.mesh && rt.targetEnemy.mesh.root) rt.targetEnemy.mesh.root.position.copy(rt.targetEnemy.pos);
    }
    if (isImpact && hits > 0 && typeof styleSys !== 'undefined' && styleSys.add) styleSys.add(1800, '💠 ¡KAMEHAMEHA FULL POWER!');
    if (typeof spawnFloatingNum === 'function') {
      spawnFloatingNum(rt.impactPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.5, 3.2, (Math.random() - 0.5) * 2.5)), isImpact ? `💥 IMPACTO FINAL: -${dmg}` : `💠 -${dmg}`, '#00f5ff');
    }
  }

  // ==================== CAPA 2D SUTIL (LENS FLARE + RELÁMPAGOS DE SILUETA) ====================
  function drawSubtle2DLayer(ctx, w, h) {
    if (rt.state === 'IDLE') return;
    const pt = rt.phaseTime;
    const handPos = rt.sphereGroup3D ? rt.sphereGroup3D.position : rt.originPos.clone().add(new THREE.Vector3(0, 1.3, 0));
    const handScr = window.NEON_VFX.project3DToScreen(handPos);
    const plyScr = window.NEON_VFX.project3DToScreen(rt.originPos.clone().add(new THREE.Vector3(0, 1.35, 0)));

    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.34, w * 0.5, h * 0.5, Math.max(w, h) * 0.76);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, rt.state === 'FASE_6' ? `rgba(0,119,255,${0.22 * (1 - pt / 2)})` : 'rgba(0, 24, 72, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    if (rt.state === 'FASE_1' && plyScr.visible && Math.random() < 0.55) {
      const a = Math.random() * Math.PI * 2;
      window.NEON_VFX.drawLightning(ctx, plyScr.x + Math.cos(a) * 22, plyScr.y + Math.sin(a) * 48, plyScr.x + Math.cos(a + 1.2) * 42, plyScr.y + Math.sin(a + 1.2) * 60, '#ffffff', '#00f5ff', 1.8, 14, 5);
    } else if ((rt.state === 'FASE_2' || rt.state === 'FASE_3') && handScr.visible) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const flareW = rt.state === 'FASE_3' ? 280 : 145;
      const fl = ctx.createLinearGradient(handScr.x - flareW, handScr.y, handScr.x + flareW, handScr.y);
      fl.addColorStop(0, 'rgba(0,245,255,0)');
      fl.addColorStop(0.5, 'rgba(255,255,255,0.75)');
      fl.addColorStop(1, 'rgba(0,245,255,0)');
      ctx.fillStyle = fl;
      ctx.fillRect(handScr.x - flareW, handScr.y - 2.5, flareW * 2, 5);
      ctx.restore();

      if (Math.random() < (rt.state === 'FASE_3' ? 0.85 : 0.5)) {
        const a = Math.random() * Math.PI * 2;
        const reach = rt.state === 'FASE_3' ? 130 : 68;
        window.NEON_VFX.drawLightning(ctx, handScr.x, handScr.y, handScr.x + Math.cos(a) * reach, handScr.y + Math.sin(a) * reach, '#ffffff', '#00f5ff', 2.0, 18, 6);
      }
    }
  }

  // ==================== TRANSICIONES DE LAS 6 FASES (20 SEGUNDOS) ====================
  function enterPhase(nextPhase) {
    rt.state = nextPhase;
    rt.phaseTime = 0;
    rt.thunderCD = 0.25;

    if (nextPhase === 'FASE_1') {
      sfx.playAwaken();
      spawnSkyThunderbolt3D(rt.originPos.clone().add(new THREE.Vector3(6, 0, -5)), 1.0);
      if (typeof spawnCineRing === 'function') spawnCineRing(rt.originPos.x, rt.originPos.y + 0.18, rt.originPos.z, 0x00f5ff, 16, 20);
      if (window.NEON_VFX) window.NEON_VFX.triggerDistortion(0.45, 3.0);
    } else if (nextPhase === 'FASE_2') {
      sfx.startCharge();
      sfx.speak('¡Kaaa... meee... haaa... meee...!', 0.94, 0.68);
      if (rt.sphereGroup3D) rt.sphereGroup3D.visible = true;
    } else if (nextPhase === 'FASE_3') {
      sfx.playAwaken();
      rt.pillars3D.forEach(p => { p.visible = true; });
      rt.cracks3D.forEach(c => { c.visible = true; });
      spawnSkyThunderbolt3D(rt.originPos.clone().add(new THREE.Vector3(-5, 0, 5)), 1.25);
      if (window.NEON_VFX) { window.NEON_VFX.triggerFlash('#00f5ff', 0.32, 5.5); window.NEON_VFX.triggerDistortion(0.8, 3.5); }
    } else if (nextPhase === 'FASE_4') {
      sfx.startBeam();
      sfx.speak('¡¡¡HAAAAAAAAAAAAAA!!!', 1.08, 0.78);
      rt.beamTicksDone = 0;
      if (rt.beamGroup3D) {
        rt.beamGroup3D.visible = true;
        rt.beamGroup3D.position.copy(rt.originPos).add(new THREE.Vector3(0, 1.36, 0)).addScaledVector(rt.forwardDir, 0.75);
        rt.beamGroup3D.lookAt(rt.impactPos.clone().add(new THREE.Vector3(0, 1.36, 0)));
      }
      // Lanzar rocas levitando hacia atrás y los lados por la presión del disparo
      rt.levitatingRocks.forEach(rk => { rk.userData.blasted = true; });
      spawnSkyThunderbolt3D(rt.originPos.clone().addScaledVector(rt.forwardDir, 12), 1.35);
      if (window.NEON_VFX) { window.NEON_VFX.triggerFlash('#ffffff', 0.55, 6.0); window.NEON_VFX.triggerDistortion(1.0, 4.0); }
      if (typeof shakeTimer !== 'undefined') shakeTimer = 4.2;
    } else if (nextPhase === 'FASE_5') {
      sfx.playImpact();
      if (rt.beamGroup3D) rt.beamGroup3D.visible = false;
      if (rt.sphereGroup3D) rt.sphereGroup3D.visible = false;
      if (rt.explosionGroup3D) {
        rt.explosionGroup3D.visible = true;
        rt.explosionGroup3D.position.copy(rt.impactPos).add(new THREE.Vector3(0, 1.8, 0));
      }
      spawnSkyThunderbolt3D(rt.impactPos.clone(), 1.5);
      if (window.TIME_MGR) {
        window.TIME_MGR.setEffect('kamehameha_impact_slowmo', {
          priority: window.TIME_MGR.PRIORITIES.KAMEHAMEHA_SLOWMO,
          duration: 1.35,
          scales: { player: 1, camera: 1, ui: 1, world: 0.22, enemy: 0.18, projectile: 0.18 }
        });
      }
      if (window.NEON_VFX) {
        window.NEON_VFX.triggerFlash('#ffffff', 0.76, 3.8);
        window.NEON_VFX.triggerDistortion(1.15, 3.5);
        window.NEON_VFX.addShake(22);
        const sc = window.NEON_VFX.project3DToScreen(rt.impactPos);
        if (sc.visible) window.NEON_VFX.spawnBurst(sc.x, sc.y, 46, 'goku', 190, 720, 26, 1.0, true);
      }
      if (typeof shakeTimer !== 'undefined') shakeTimer = 2.8;
      applyRealDamage(config.impactDmg, true);
    } else if (nextPhase === 'FASE_6') {
      rt.pillars3D.forEach(p => { p.visible = false; });
      rt.cracks3D.forEach(c => { c.visible = false; });
      if (rt.explosionGroup3D) rt.explosionGroup3D.visible = false;
    }
  }

  function tickCinematic(rawDt) {
    if (rt.state === 'IDLE') return;
    const dt = Math.min(0.05, Math.max(0.0001, rawDt));
    cine.t += dt;
    rt.totalTime += dt;
    rt.phaseTime += dt;
    if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
    updateSkyThunderBolts(dt);

    const tex = getPlasmaTextures();
    tex.beamPlasma.offset.y -= dt * 4.5;
    tex.orbPlasma.offset.x += dt * 1.6;
    tex.orbPlasma.offset.y -= dt * 1.2;
    tex.auraFlame.offset.y -= dt * 2.6;

    // Girar el vórtice de nubes oscuras sobre el cielo del CBTIS 011
    if (rt.stormVortex3D) {
      rt.stormVortex3D.children[0].rotation.z -= dt * 0.55;
      rt.stormVortex3D.children[1].rotation.z += dt * 0.35;
    }

    const curDur = PHASE_DURATIONS[rt.state] || 2.0;
    if (rt.phaseTime >= curDur) {
      const idx = PHASE_ORDER.indexOf(rt.state);
      if (idx >= 0 && idx < PHASE_ORDER.length - 1) enterPhase(PHASE_ORDER[idx + 1]);
      else { endCinematic(); return; }
    }

    const pt = rt.phaseTime;
    const px = rt.originPos.x, py = rt.originPos.y, pz = rt.originPos.z;
    const fwd = rt.forwardDir;
    const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
    const hero = (typeof SQUAD !== 'undefined' && SQUAD[state.charId]) ? SQUAD[state.charId] : { name: 'Héroe' };

    // Actualizar rocas del piso levitando o saliendo despedidas
    rt.levitatingRocks.forEach(rk => {
      const u = rk.userData;
      rk.rotation.x += dt * u.rotSpd;
      rk.rotation.y += dt * (u.rotSpd * 0.8);
      if (u.blasted) {
        rk.position.addScaledVector(fwd, -14 * dt);
        rk.position.y += 4.5 * dt;
      } else if (rt.state === 'FASE_2' || rt.state === 'FASE_3') {
        const maxLift = rt.state === 'FASE_3' ? 4.8 : 2.2;
        rk.position.y = Math.min(u.baseY + maxLift, rk.position.y + u.liftSpd * dt);
        u.ang += dt * (rt.state === 'FASE_3' ? 1.4 : 0.6);
        rk.position.x = px + Math.cos(u.ang) * u.rad;
        rk.position.z = pz + Math.sin(u.ang) * u.rad;
      } else if (rt.state === 'FASE_6') {
        rk.position.y = Math.max(u.baseY, rk.position.y - 6.0 * dt);
      }
    });

    // ==================== FASE 1: DESPERTAR (0–3s) ====================
    if (rt.state === 'FASE_1') {
      const k = cineEase(Math.min(1, pt / PHASE_DURATIONS.FASE_1));
      setStormDarkness(0.35 + k * 0.55, k * 0.35);

      rt.thunderCD -= dt;
      if (rt.thunderCD <= 0) {
        rt.thunderCD = 0.95;
        const a = Math.random() * Math.PI * 2;
        spawnSkyThunderbolt3D(new THREE.Vector3(px + Math.cos(a) * (8 + Math.random() * 10), py, pz + Math.sin(a) * (8 + Math.random() * 10)), 0.95);
      }

      rt.auraFlames.forEach((p, i) => {
        p.material.opacity = 0.42 * k;
        p.scale.set(0.8 + k * 0.3, 0.7 + k * 0.5 + Math.sin(rt.totalTime * 16 + i) * 0.08, 1);
      });
      rt.auraRings.forEach((r, i) => { r.material.opacity = 0.5 * k; r.rotation.z += dt * (4 + i * 2); });
      if (rt.keyLight3D) rt.keyLight3D.intensity = 4.5 * k;
      if (player.mesh) {
        player.mesh.root.rotation.y = player.rotY;
        player.mesh.upper.rotation.set(0.10 * k, 0, 0);
        player.mesh.leftArm.rotation.set(-0.35 * k, 0, -0.3 * k);
        player.mesh.rightArm.rotation.set(-0.35 * k, 0, 0.3 * k);
      }

      const camPos = rt.originPos.clone().addScaledVector(fwd, cineLerp(10.5, 4.4, k)).addScaledVector(right, cineLerp(2.8, 1.3, k)).add(new THREE.Vector3(0, cineLerp(3.6, 1.7, k), 0));
      cineSetCam(camPos.x, camPos.y, camPos.z, px, py + 1.4, pz, cineLerp(58, 38, k), -0.03 * k);
      setCineSubtitle('🌩️ FASE 1 — DESPERTAR: El cielo se apaga por completo y los primeros truenos caen sobre el CBTIS 011...', `${hero.name} • KAMEHAMEHA FULL POWER`, hero);
    }

    // ==================== FASE 2: CONCENTRACIÓN (3–7s) ====================
    else if (rt.state === 'FASE_2') {
      const k = cineEase(Math.min(1, pt / PHASE_DURATIONS.FASE_2));
      setStormDarkness(0.92, 0.48);

      rt.thunderCD -= dt;
      if (rt.thunderCD <= 0) {
        rt.thunderCD = 0.82;
        const a = Math.random() * Math.PI * 2;
        spawnSkyThunderbolt3D(new THREE.Vector3(px + Math.cos(a) * (6 + Math.random() * 11), py, pz + Math.sin(a) * (6 + Math.random() * 11)), 1.05);
      }

      if (player.mesh) {
        player.mesh.upper.rotation.set(0.12, -0.58, 0);
        player.mesh.leftArm.rotation.set(-0.84, 0.50, 0.66);
        player.mesh.rightArm.rotation.set(-0.90, -0.44, -0.25);
      }
      if (rt.sphereGroup3D) {
        const handPos = rt.originPos.clone().addScaledVector(right, 0.56).addScaledVector(fwd, 0.34).add(new THREE.Vector3(0, 1.18, 0));
        rt.sphereGroup3D.position.copy(handPos);
        rt.sphereGroup3D.scale.setScalar(0.28 + k * 1.28 + Math.sin(rt.totalTime * 28) * 0.07);
        rt.sphereGroup3D.userData.sMid.rotation.y += dt * 7.8;
        rt.sphereGroup3D.userData.sOuter.rotation.y -= dt * 5.2;
        rt.sphereGroup3D.userData.orbRing1.rotation.z += dt * 9.0;
        rt.sphereGroup3D.userData.orbRing2.rotation.y -= dt * 7.8;

        if (window.NEON_VFX && Math.random() < 0.65) {
          const sp = window.NEON_VFX.project3DToScreen(handPos);
          if (sp.visible) {
            const ang = Math.random() * Math.PI * 2;
            const dist = 80 + Math.random() * 115;
            window.NEON_VFX.spawnParticle(sp.x + Math.cos(ang) * dist, sp.y + Math.sin(ang) * dist, -Math.cos(ang) * 260, -Math.sin(ang) * 260, { size: 15, endSize: 2, life: 0.38, spriteKey: Math.random() > 0.4 ? 'cyan' : 'white', isStreak: true, stretch: 1.5 });
          }
        }
      }
      if (rt.keyLight3D) rt.keyLight3D.intensity = 5.5 + k * 7.0;
      const camPos = rt.originPos.clone().addScaledVector(fwd, cineLerp(4.4, 3.4, k)).addScaledVector(right, cineLerp(1.8, 2.6, k)).add(new THREE.Vector3(0, cineLerp(1.7, 1.42, k), 0));
      cineSetCam(camPos.x, camPos.y, camPos.z, px + right.x * 0.35, py + 1.25, pz + right.z * 0.35, cineLerp(38, 34, k), 0.03);
      setCineSubtitle('💠 FASE 2 — CONCENTRACIÓN: "Ka... me... ha... me..." ¡Las rocas flotan mientras el cielo retumba en truenos!', `${hero.name} • CARGANDO KI`, hero);
    }

    // ==================== FASE 3: SOBRECARGA (7–10s) ====================
    else if (rt.state === 'FASE_3') {
      const k = cineEase(Math.min(1, pt / PHASE_DURATIONS.FASE_3));
      setStormDarkness(0.96, 0.78);

      rt.thunderCD -= dt;
      if (rt.thunderCD <= 0) {
        rt.thunderCD = 0.42;
        const a = Math.random() * Math.PI * 2;
        spawnSkyThunderbolt3D(new THREE.Vector3(px + Math.cos(a) * (4.5 + Math.random() * 9), py, pz + Math.sin(a) * (4.5 + Math.random() * 9)), 1.2);
      }

      rt.auraFlames.forEach((p, i) => {
        p.material.opacity = 0.6 + k * 0.35;
        p.scale.set(1.2 + k * 0.85, 1.5 + k * 2.1 + Math.sin(rt.totalTime * 24 + i) * 0.16, 1);
      });
      rt.auraRings.forEach((r, i) => {
        r.material.opacity = 0.8;
        const p = (rt.totalTime * 2.0 + i * 0.25) % 1.0;
        r.scale.setScalar(1.0 + p * 2.4);
        r.position.y = 0.2 + p * 4.2;
      });
      rt.pillars3D.forEach((p, i) => { p.material.opacity = 0.35 + k * 0.55; p.rotation.y += dt * (i % 2 ? 6 : -6); });
      rt.cracks3D.forEach(c => { c.material.opacity = 0.4 + k * 0.6; });
      if (rt.keyLight3D) rt.keyLight3D.intensity = 12 + k * 12;
      if (typeof shakeTimer !== 'undefined') shakeTimer = Math.max(shakeTimer, 0.35);

      cineOrbitCam(px, py + 1.8, pz, cineLerp(5.4, 11.5, k), player.rotY + 0.4, player.rotY + 2.4, 1.8, 4.8, k, cineLerp(42, 60, k), -0.05);
      setCineSubtitle('🌩️⚡ FASE 3 — SOBRECARGA: ¡TORMENTA ELÉCTRICA TOTAL! Columnas de energía y relámpagos parten el suelo.', `${hero.name} • SOBRECARGA TOTAL`, hero);
    }

    // ==================== FASE 4: LIBERACIÓN (10–14.5s) — RAYO 3D COLOSAL 5 CAPAS ====================
    else if (rt.state === 'FASE_4') {
      const k = Math.min(1, pt / PHASE_DURATIONS.FASE_4);
      setStormDarkness(0.96, 0.85);

      // Truenos del cielo cayendo directamente sobre el rayo en avance
      rt.thunderCD -= dt;
      if (rt.thunderCD <= 0) {
        rt.thunderCD = 0.58;
        const dAlong = 6 + Math.random() * Math.max(12, rt.beamGroup3D ? rt.beamGroup3D.userData.beamDist * 0.7 : 20);
        spawnSkyThunderbolt3D(rt.originPos.clone().addScaledVector(fwd, dAlong).addScaledVector(right, (Math.random() - 0.5) * 4), 1.3);
      }

      if (player.mesh) {
        player.mesh.upper.rotation.set(0.18, 0, 0);
        player.mesh.leftArm.rotation.set(-1.55, 0.16, 0.10);
        player.mesh.rightArm.rotation.set(-1.55, -0.16, -0.10);
      }
      if (rt.sphereGroup3D) {
        rt.sphereGroup3D.position.copy(rt.originPos).add(new THREE.Vector3(0, 1.36, 0)).addScaledVector(fwd, 0.85);
        rt.sphereGroup3D.scale.setScalar(1.65 + Math.sin(rt.totalTime * 38) * 0.22);
      }
      if (rt.beamGroup3D) {
        const exp = Math.min(1, pt / 0.30);
        const pulse = 1.0 + Math.sin(rt.totalTime * 40) * 0.09;
        rt.beamGroup3D.scale.set((0.35 + exp * 0.92) * pulse, (0.35 + exp * 0.92) * pulse, Math.min(1, pt / 0.18));
        rt.beamGroup3D.userData.c3HelixA.rotation.z += dt * 13;
        rt.beamGroup3D.userData.c3HelixB.rotation.z -= dt * 10;
        rt.beamGroup3D.userData.c3HelixC.rotation.z += dt * 7;
        rt.beamGroup3D.userData.c2Stream.rotation.z += dt * 5;
        if (rt.recoilCone3D) {
          rt.recoilCone3D.rotation.z -= dt * 10;
          rt.recoilCone3D.scale.set(1 + Math.sin(rt.totalTime * 30) * 0.12, 1, 1 + Math.sin(rt.totalTime * 30) * 0.12);
        }
        const len = rt.beamGroup3D.userData.beamDist;
        rt.beamRings3D.forEach((ring, i) => {
          const prog = (rt.totalTime * 2.1 + i / rt.beamRings3D.length) % 1.0;
          ring.position.z = prog * len;
          ring.scale.setScalar(0.85 + prog * 0.85);
          ring.material.opacity = (1 - prog) * 0.88;
        });
        rt.beamMachRings3D.forEach((mach, i) => {
          const prog = (rt.totalTime * 3.2 + i / rt.beamMachRings3D.length) % 1.0;
          mach.position.z = prog * len;
          mach.scale.setScalar(0.75 + Math.sin(prog * Math.PI) * 0.45);
        });
        updateBeamBolts3D();
      }
      if (rt.keyLight3D) rt.keyLight3D.intensity = 22 + Math.sin(rt.totalTime * 32) * 5;

      const expectedTicks = Math.min(7, Math.floor(k * 7) + 1);
      if (expectedTicks > rt.beamTicksDone) {
        rt.beamTicksDone = expectedTicks;
        applyRealDamage(config.beamTickDmg, false);
        if (window.NEON_VFX) window.NEON_VFX.triggerDistortion(0.6, 6.0);
      }

      if (window.NEON_VFX && Math.random() < 0.78) {
        const { width: w, height: h } = window.NEON_VFX.getSize();
        window.NEON_VFX.spawnParticle(w * 0.2 + Math.random() * w * 0.6, h * 0.2 + Math.random() * h * 0.6, -520 - Math.random() * 480, (Math.random() - 0.5) * 220, {
          size: 22, endSize: 3, life: 0.36, spriteKey: Math.random() > 0.35 ? 'streak_cyan' : 'white', isStreak: true, stretch: 2.1
        });
      }

      const camPos = rt.originPos.clone().addScaledVector(fwd, cineLerp(3.0, 15.0, k)).addScaledVector(right, cineLerp(9.2, 13.5, k)).add(new THREE.Vector3(0, cineLerp(3.1, 6.0, k), 0));
      const lookPos = rt.originPos.clone().addScaledVector(fwd, cineLerp(10, 22, k)).add(new THREE.Vector3(0, 1.8, 0));
      cineSetCam(camPos.x, camPos.y, camPos.z, lookPos.x, lookPos.y, lookPos.z, 62, -0.04);
      setCineSubtitle('💠🔥 FASE 4 — LIBERACIÓN: ¡¡¡KAMEHAMEHAAAAAAAAA!!! El rayo de 5 capas y los truenos parten el cielo.', `${hero.name} • RAYO FULL POWER`, hero);
    }

    // ==================== FASE 5: IMPACTO (14.5–18s) — EXPLOSIÓN 3D MULTICAPA ====================
    else if (rt.state === 'FASE_5') {
      const k = Math.min(1, pt / PHASE_DURATIONS.FASE_5);
      setStormDarkness(0.85 * (1 - k * 0.3), 0.78);
      if (rt.explosionGroup3D) {
        const sc = 0.6 + Math.sin(Math.min(1, k * 1.12) * Math.PI * 0.8) * 2.8;
        rt.explosionGroup3D.scale.setScalar(Math.max(0.25, sc));
        rt.explosionGroup3D.userData.eMid.rotation.y += dt * 4.5;
        rt.explosionGroup3D.userData.eOuter.rotation.x -= dt * 3.0;
        rt.explosionGroup3D.userData.eRingA.scale.setScalar(1 + k * 2.9);
        rt.explosionGroup3D.userData.eRingB.scale.setScalar(1 + k * 2.4);
        rt.explosionGroup3D.userData.eRingB.rotation.z += dt * 3.8;
        rt.explosionGroup3D.userData.expPillar.material.opacity = Math.max(0, 0.8 * (1 - k * 0.82));
        rt.expShards3D.forEach(sh => {
          sh.position.addScaledVector(sh.userData.vel, dt * 0.42);
          sh.rotation.x += dt * 6; sh.rotation.y += dt * 5;
          sh.material.opacity = Math.max(0, 1 - k);
        });
      }
      if (rt.targetEnemy && rt.targetEnemy.mesh && rt.targetEnemy.mesh.root) {
        rt.targetEnemy.mesh.root.position.set(
          rt.targetEnemy.pos.x + (Math.random() - 0.5) * 0.55 * (1 - k),
          rt.targetEnemy.pos.y,
          rt.targetEnemy.pos.z + (Math.random() - 0.5) * 0.55 * (1 - k)
        );
        rt.targetEnemy.mesh.root.visible = Math.floor(rt.totalTime * 26) % 2 === 0 || k > 0.72;
      }
      cineOrbitCam(rt.impactPos.x, rt.impactPos.y + 3.4, rt.impactPos.z, cineLerp(19, 30, k), player.rotY + 0.3, player.rotY + 2.1, 6.2, 12.2, k, 64, 0.04);
      setCineSubtitle('💥✨ FASE 5 — IMPACTO: ¡DETONACIÓN CELESTIAL EN CÁMARA LENTA!', 'IMPACTO MÁXIMO', hero);
    }

    // ==================== FASE 6: SILENCIO (18–20s) ====================
    else if (rt.state === 'FASE_6') {
      const k = cineEase(Math.min(1, pt / PHASE_DURATIONS.FASE_6));
      setStormDarkness(0.65 * (1 - k), 0.6 * (1 - k));
      rt.auraFlames.forEach(p => { p.material.opacity = Math.max(0, 0.35 * (1 - k)); });
      rt.auraRings.forEach(r => { r.material.opacity = Math.max(0, 0.4 * (1 - k)); });
      if (rt.keyLight3D) rt.keyLight3D.intensity = Math.max(0, 8 * (1 - k));
      if (rt.targetEnemy && rt.targetEnemy.mesh && rt.targetEnemy.mesh.root) rt.targetEnemy.mesh.root.visible = true;
      if (player.mesh) {
        player.mesh.upper.rotation.set(0.18 * (1 - k), 0, 0);
        player.mesh.leftArm.rotation.set(-1.55 * (1 - k), 0, 0);
        player.mesh.rightArm.rotation.set(-1.55 * (1 - k), 0, 0);
      }
      if (window.NEON_VFX && Math.random() < 0.42 * (1 - k)) {
        const { width: w } = window.NEON_VFX.getSize();
        window.NEON_VFX.spawnParticle(Math.random() * w, -10, (Math.random() - 0.5) * 28, 55 + Math.random() * 80, { size: 14, endSize: 2, life: 1.1, drag: 0.99, spriteKey: Math.random() > 0.5 ? 'cyan' : 'white' });
      }
      const camPos = rt.originPos.clone().addScaledVector(fwd, cineLerp(-9.5, -7.2, k)).add(new THREE.Vector3(0, cineLerp(5.4, 3.5, k), 0));
      cineSetCam(camPos.x, camPos.y, camPos.z, px, py + 1.45, pz, cineLerp(60, 54, k), 0);
      setCineSubtitle('🌌 FASE 6 — SILENCIO: La tormenta eléctrica se disipa y el cielo del CBTIS 011 recupera su color.', `${hero.name} • ESTADO NORMAL`, hero);
    }
  }

  function finishAndCleanup() {
    rt.state = 'IDLE';
    rt.phaseTime = 0;
    rt.totalTime = 0;
    sfx.stopAll();
    if (window.TIME_MGR) window.TIME_MGR.clearEffect('kamehameha_impact_slowmo', false);
    if (window.NEON_VFX) window.NEON_VFX.unregisterLayer('kamehameha_fp_layer');
    cleanup3DAssets();
    restoreWorldLighting();

    if (rt.targetEnemy && rt.targetEnemy.mesh && rt.targetEnemy.mesh.root) rt.targetEnemy.mesh.root.visible = true;
    rt.targetEnemy = null;

    if (typeof player !== 'undefined' && player && player.mesh) {
      player.mesh.upper.rotation.set(0, 0, 0);
      player.mesh.leftArm.rotation.set(0, 0, 0);
      player.mesh.rightArm.rotation.set(0, 0, 0);
      if (player.mesh.batMesh) player.mesh.batMesh.visible = rt.hadBat;
      if (player.mesh.gunMesh) player.mesh.gunMesh.visible = rt.hadGun;
    }
    refreshBtn();
    if (typeof updateHUD === 'function') updateHUD();
  }

  function trigger(forceFree = false) {
    if (rt.state !== 'IDLE') return false;
    if (!config.enabled && !forceFree) {
      if (typeof showToast === 'function') showToast('🔒 Kamehameha Full Power desactivado en el Mod Menu.', '#4cc9f0');
      return false;
    }
    if (typeof state === 'undefined' || !state.started || state.inCar) return false;
    if ((typeof isDialogueOpen !== 'undefined' && isDialogueOpen) || (typeof cine !== 'undefined' && cine.active)) return false;

    const vault = (typeof papayaVaultSys !== 'undefined') ? papayaVaultSys : window.papayaVaultSys;
    const infUlt = !!(vault && vault.infiniteUltimates);
    const zeroCD = !!(vault && vault.zeroCooldowns);

    if (!forceFree && !zeroCD && rt.cooldownLeft > 0) {
      if (typeof showToast === 'function') showToast(`💠 Kamehameha Full Power enfriándose (${Math.ceil(rt.cooldownLeft)}s)...`, '#00f5ff');
      return false;
    }
    if (!forceFree && !state.kamehamehaFPOwned) {
      if (typeof showToast === 'function') showToast(`🔒 Compra Kamehameha Full Power en la Tienda (B) por $${config.cost.toLocaleString()}.`, '#00f5ff');
      return false;
    }

    if (typeof window.purgeAllCinematicFX === 'function') window.purgeAllCinematicFX();
    else {
      if (window.SUKUNA_CINE && window.SUKUNA_CINE.cleanupDomain) window.SUKUNA_CINE.cleanupDomain();
      if (window.TIME_MGR) window.TIME_MGR.clearEffect('dio_enemy_timestop', false);
    }

    rt.targetEnemy = locateEnemyTarget();
    rt.originPos.copy(player.pos);
    if (rt.targetEnemy && rt.targetEnemy.pos) {
      const toT = rt.targetEnemy.pos.clone().sub(rt.originPos);
      toT.y = 0;
      if (toT.lengthSq() > 0.04) player.rotY = Math.atan2(toT.x, toT.z);
      rt.impactPos.copy(rt.targetEnemy.pos);
    } else {
      rt.impactPos.copy(rt.originPos).addScaledVector(new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY)), 32);
    }
    rt.forwardDir.set(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();

    if (!forceFree && !infUlt) state.kamehamehaFPOwned = false;
    if (!zeroCD) rt.cooldownLeft = config.cooldown;

    if (player.mesh) {
      rt.hadBat = !!(player.mesh.batMesh && player.mesh.batMesh.visible);
      rt.hadGun = !!(player.mesh.gunMesh && player.mesh.gunMesh.visible);
      if (player.mesh.batMesh) player.mesh.batMesh.visible = false;
      if (player.mesh.gunMesh) player.mesh.gunMesh.visible = false;
    }

    rt.savedWorld = captureWorldLighting();
    build3DAssets();

    if (window.NEON_VFX) {
      window.NEON_VFX.ensureCanvases();
      window.NEON_VFX.registerLayer('kamehameha_fp_layer', 40, drawSubtle2DLayer);
    }

    rt.totalTime = 0;
    enterPhase('FASE_1');
    refreshBtn();

    if (typeof startCinematic === 'function') {
      startCinematic('kamehameha_fp', TOTAL_DURATION, '💠 KAMEHAMEHA FULL POWER', () => finishAndCleanup(), 'ATAQUE DEFINITIVO • 6 FASES (20 SEGUNDOS)');
    } else {
      applyRealDamage(config.impactDmg, true);
      finishAndCleanup();
    }
    return true;
  }

  function initUI() {
    if (rt.btnEl) return;
    const container = document.getElementById('game-container') || document.body;
    const b = document.createElement('button');
    b.id = 'btn-kamehameha-fp';
    Object.assign(b.style, {
      position: 'fixed', bottom: '228px', right: '18px', zIndex: '48', display: 'none',
      background: 'linear-gradient(135deg, #023e8a, #0077ff, #00f5ff)', color: '#ffffff',
      border: '2.5px solid #e0fbff', borderRadius: '999px', padding: '10px 18px',
      fontFamily: "'Fredoka', sans-serif", fontSize: '0.88rem', fontWeight: '900',
      cursor: 'pointer', letterSpacing: '0.5px', boxShadow: '0 0 24px rgba(0, 245, 255, 0.85)'
    });
    b.innerHTML = '💠 KAMEHAMEHA FULL POWER [9]';
    b.onclick = () => trigger(false);
    container.appendChild(b);
    rt.btnEl = b;
  }

  function refreshBtn() {
    if (!rt.btnEl) initUI();
    const visible = !!(config.enabled && typeof state !== 'undefined' && state.started && state.kamehamehaFPOwned && !state.inCar && rt.state === 'IDLE' && !(typeof cine !== 'undefined' && cine.active));
    rt.btnEl.style.display = visible ? 'block' : 'none';
    if (visible) {
      rt.btnEl.textContent = rt.cooldownLeft > 0 ? `💠 KAMEHAMEHA FP (${Math.ceil(rt.cooldownLeft)}s)` : '💠 KAMEHAMEHA FULL POWER [9]';
      rt.btnEl.style.opacity = rt.cooldownLeft > 0 ? '0.68' : '1';
    }
  }

  function syncShopPrice() {
    if (typeof SHOP_CATALOG === 'undefined') return;
    let entry = SHOP_CATALOG.find(i => i.id === 'kamehameha_fp');
    const desc = `EL ATAQUE MÁS CARO Y DEVASTADOR (Cielo apagado + Truenos 3D + Rayo 5 capas • 20s • Cooldown ${config.cooldown}s).`;
    if (!entry) {
      SHOP_CATALOG.push({ id: 'kamehameha_fp', name: '💠 KAMEHAMEHA FULL POWER (Tecla 9 • 20s)', desc, price: config.cost });
    } else {
      entry.price = config.cost;
      entry.desc = desc;
    }
  }

  function hookShopAndEngine() {
    if (typeof state !== 'undefined' && typeof state.kamehamehaFPOwned === 'undefined') state.kamehamehaFPOwned = false;
    initUI();
    syncShopPrice();

    // Pulir y blindar también el KAMEJA clásico (Tecla O) para que lance truenos y jamás deje FX pegados
    if (window.V7 && window.V7.kameja && typeof window.V7.kameja.cast === 'function' && !window.V7.kameja.cast._fixedKamejaUltra) {
      const origCast = window.V7.kameja.cast.bind(window.V7.kameja);
      window.V7.kameja.cast = function () {
        if (typeof window.purgeAllCinematicFX === 'function') window.purgeAllCinematicFX();
        sfx.playThunderCrack(0.85);
        return origCast();
      };
      window.V7.kameja.cast._fixedKamejaUltra = true;
    }

    if (typeof window.openShop === 'function' && !window.openShop._kfpWrapped) {
      const prevShop = window.openShop;
      window.openShop = function () {
        syncShopPrice();
        prevShop.apply(this, arguments);
        const list = document.getElementById('shop-list');
        if (!list) return;
        const rows = Array.from(list.querySelectorAll('.shop-item'));
        const idx = SHOP_CATALOG.findIndex(i => i.id === 'kamehameha_fp');
        const row = rows[idx];
        if (!row) return;
        if (!config.enabled) { row.style.display = 'none'; return; }
        row.style.border = '2.5px solid #00f5ff';
        row.style.background = 'linear-gradient(135deg, rgba(2,62,138,0.92), rgba(0,22,54,0.96))';
        row.style.boxShadow = '0 0 22px rgba(0,245,255,0.45)';
        const btn = row.querySelector('button');
        if (!btn) return;
        const ready = !!state.kamehamehaFPOwned;
        btn.textContent = ready ? 'LISTO [TECLA 9]' : `$${config.cost}`;
        btn.disabled = ready || state.money < config.cost;
        btn.className = 'choice-btn' + (!btn.disabled ? ' accent' : '');
        btn.onclick = () => {
          if (state.money < config.cost || state.kamehamehaFPOwned) return;
          state.money -= config.cost;
          state.kamehamehaFPOwned = true;
          if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
          refreshBtn();
          if (typeof showToast === 'function') showToast('💠⚡ ¡KAMEHAMEHA FULL POWER (20s) LISTO! Presiona [9].', '#00f5ff');
          if (typeof updateHUD === 'function') updateHUD();
          window.openShop();
        };
      };
      window.openShop._kfpWrapped = true;
    }

    const prevUpdateCine = window.updateCinematicV3 || window.updateCinematic;
    if (prevUpdateCine && !prevUpdateCine._kfpCineWrapped) {
      const wrapped = function (dt) {
        if (typeof cine !== 'undefined' && cine && cine.active && cine.type === 'kamehameha_fp') {
          tickCinematic(dt);
          return;
        }
        return prevUpdateCine(dt);
      };
      wrapped._kfpCineWrapped = true;
      window.updateCinematicV3 = window.updateCinematic = wrapped;
    }

    if (typeof window.endCinematic === 'function' && !window.endCinematic._kfpEndWrapped) {
      const prevEnd = window.endCinematic;
      window.endCinematic = function () {
        if (typeof cine !== 'undefined' && cine && cine.active && cine.type === 'kamehameha_fp') finishAndCleanup();
        return prevEnd.apply(this, arguments);
      };
      window.endCinematic._kfpEndWrapped = true;
    }

    window.addEventListener('keydown', e => {
      if (e.code === 'Digit9' && typeof state !== 'undefined' && state.started && !(typeof isDialogueOpen !== 'undefined' && isDialogueOpen)) {
        trigger(false);
      }
    });
  }

  function update(rawDt) {
    if (rt.cooldownLeft > 0) {
      const vault = (typeof papayaVaultSys !== 'undefined') ? papayaVaultSys : window.papayaVaultSys;
      rt.cooldownLeft = (vault && vault.zeroCooldowns) ? 0 : Math.max(0, rt.cooldownLeft - rawDt);
    }
    refreshBtn();
  }

  function restoreDefaults() {
    Object.assign(config, DEFAULT_CONFIG);
    rt.cooldownLeft = 0;
    syncShopPrice();
    refreshBtn();
  }

  window.addEventListener('load', () => { setTimeout(hookShopAndEngine, 1850); });

  return {
    config,
    DEFAULT_CONFIG,
    trigger,
    update,
    refreshBtn,
    syncShopPrice,
    restoreDefaults,
    forceCleanup: finishAndCleanup,
    playThunderCrack: sfx.playThunderCrack,
    getState: () => rt.state,
    getCooldownLeft: () => rt.cooldownLeft
  };
})();