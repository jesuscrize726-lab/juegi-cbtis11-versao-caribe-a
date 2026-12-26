// =================================================================================================
// CBTIS 011 — JEFE FINAL DIO [3/6]: MEGA-VFX 3D + PILARES TEMPORALES + LÁSERES (js/dio/dio_vfx.js)
// =================================================================================================
window.DIO_VFX = (() => {
  let layerRegistered = false;

  let timeStopBlend = 0;
  let targetTimeStopBlend = 0;
  let clockAngle = 0;
  let menacingIntensity = 0;
  let mudaOverlayTimer = 0;
  let bannerText = '';
  let bannerSub = '';
  let bannerTimer = 0;

  const glyphs2D = [];
  const tempMeshes3D = [];
  const telegraphs3D = [];
  const afterimages3D = [];
  let savedWorld = null;
  let timeDomeMesh = null;

  // Sistemas 3D permanentes de DIO
  let skyGearsGroup = null;
  let frozenDustPoints = null;
  let dioAuraGroup = null;
  let dioAuraFlames = [];
  let dioAuraBolts = [];
  let afterimageAccum = 0;
  let rollerSparkAccum = 0;
  let knifeRuneRingPool = [];
  let cachedFlameTex = null;

  function getFlameTex() {
    if (cachedFlameTex) return cachedFlameTex;
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const c = cv.getContext('2d');
    for (let i = 0; i < 16; i++) {
      const x = (i / 16) * 128;
      const g = c.createLinearGradient(0, 128, 0, 0);
      g.addColorStop(0.0, 'rgba(255,170,0,0)');
      g.addColorStop(0.22, 'rgba(255,214,10,0.78)');
      g.addColorStop(0.62, 'rgba(255,245,180,0.52)');
      g.addColorStop(1.0, 'rgba(157,78,221,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - 8, 128);
      c.quadraticCurveTo(x + (Math.random() - 0.5) * 14, 52, x, 8 + Math.random() * 24);
      c.quadraticCurveTo(x + 9, 64, x + 9, 128);
      c.closePath();
      c.fill();
    }
    cachedFlameTex = new THREE.CanvasTexture(cv);
    cachedFlameTex.wrapS = cachedFlameTex.wrapT = THREE.RepeatWrapping;
    return cachedFlameTex;
  }

  function ensureLayer() {
    if (layerRegistered || !window.NEON_VFX) return;
    window.NEON_VFX.ensureCanvases();
    window.NEON_VFX.registerLayer('dio_neon_layer', 20, drawDioLayer2D);
    layerRegistered = true;
  }

  function safeDispose(obj) {
    if (!obj) return;
    obj.traverse(n => {
      if (n.geometry && typeof n.geometry.dispose === 'function') n.geometry.dispose();
      if (n.material) {
        const mats = Array.isArray(n.material) ? n.material : [n.material];
        mats.forEach(m => { if (m && m.map !== cachedFlameTex && !m.map && m.dispose) m.dispose(); });
      }
    });
  }

  // ==================== 1. ENGRANAJES GIGANTES 3D + POLVO CONGELADO (ZA WARUDO) ====================
  function buildClockworkGear3D(outerR, innerR, teeth, colorHex) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex, transparent: true, opacity: 0.44, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const rim = new THREE.Mesh(new THREE.RingGeometry(innerR, outerR, 36), mat);
    rim.rotation.x = Math.PI / 2;
    g.add(rim);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(outerR * 0.14, 0.25, outerR * 0.22), mat);
      tooth.position.set(Math.sin(a) * (outerR + outerR * 0.08), 0, Math.cos(a) * (outerR + outerR * 0.08));
      tooth.rotation.y = a;
      g.add(tooth);
    }
    for (let s = 0; s < 6; s++) {
      const a = (s / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(outerR * 0.07, 0.18, innerR * 2), mat);
      spoke.rotation.y = a;
      g.add(spoke);
    }
    return g;
  }

  function spawnSkyTimeStopProps(centerPos) {
    removeSkyTimeStopProps();
    const grp = new THREE.Group();
    grp.position.set(centerPos.x, 19, centerPos.z);

    const g1 = buildClockworkGear3D(16, 12.2, 18, 0xffd60a);
    const g2 = buildClockworkGear3D(10.5, 7.6, 14, 0xffea00); g2.position.set(17, -2.5, -10);
    const g3 = buildClockworkGear3D(12.0, 8.8, 16, 0x9d4edd); g3.position.set(-16, 2.2, 9);

    grp.add(g1, g2, g3);
    grp.userData = { g1, g2, g3 };
    scene.add(grp);
    skyGearsGroup = grp;

    const cnt = 120;
    const arr = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) {
      arr[i * 3]     = centerPos.x + (Math.random() - 0.5) * 42;
      arr[i * 3 + 1] = 0.6 + Math.random() * 14;
      arr[i * 3 + 2] = centerPos.z + (Math.random() - 0.5) * 42;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    frozenDustPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xffea00, size: 0.34, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    scene.add(frozenDustPoints);
  }

  function removeSkyTimeStopProps() {
    if (skyGearsGroup) { scene.remove(skyGearsGroup); safeDispose(skyGearsGroup); skyGearsGroup = null; }
    if (frozenDustPoints) { scene.remove(frozenDustPoints); safeDispose(frozenDustPoints); frozenDustPoints = null; }
  }

  // ==================== 2. AURA VAMPÍRICA 3D PERMANENTE ====================
  function ensureDioAura3D() {
    if (dioAuraGroup || typeof scene === 'undefined') return;
    const g = new THREE.Group();
    const fTex = getFlameTex();
    dioAuraFlames = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const fl = new THREE.Mesh(
        new THREE.PlaneGeometry(1.65, 3.4),
        new THREE.MeshBasicMaterial({ map: fTex, color: 0xffd60a, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      fl.position.set(Math.cos(ang) * 0.68, 1.55, Math.sin(ang) * 0.68);
      fl.rotation.y = ang + Math.PI / 2;
      g.add(fl);
      dioAuraFlames.push(fl);
    }

    dioAuraBolts = [];
    for (let b = 0; b < 3; b++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 3), 3));
      const line = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })
      );
      g.add(line);
      dioAuraBolts.push({ line, geo });
    }

    g.visible = false;
    scene.add(g);
    dioAuraGroup = g;
  }

  // ==================== 3. NUEVOS VFX DE ATAQUES ÉPICOS DE DIO ====================

  // A) PILAR DEL JUICIO TEMPORAL (Columna 3D colosal dorada/violeta al cielo + anillos + relámpagos)
  function spawnChronoPillar3D(pos, radius = 3.8, dur = 0.85) {
    const fTex = getFlameTex();
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.36, radius * 0.48, 42, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfffbe6, transparent: true, opacity: 0.96, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    core.position.y = 21;

    const midGold = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.72, radius * 0.95, 42, 18, 1, true),
      new THREE.MeshBasicMaterial({ map: fTex, color: 0xffd60a, transparent: true, opacity: 0.82, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    midGold.position.y = 21;

    const outerViolet = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.12, radius * 1.35, 38, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x9d4edd, transparent: true, opacity: 0.38, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    outerViolet.position.y = 19;

    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.05, 0.24, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.35;

    const flashLight = new THREE.PointLight(0xffd60a, 10, 32);
    flashLight.position.y = 4.0;

    g.add(outerViolet, midGold, core, baseRing, flashLight);
    scene.add(g);

    tempMeshes3D.push({ mesh: g, baseRing, flashLight, life: dur, maxLife: dur, kind: 'pillar' });

    // Relámpagos y grietas en la base
    spawnGroundCracks3D(pos, radius * 1.35, 0xffd60a, 1.3);
    spawnLightning3D(new THREE.Vector3(pos.x, 32, pos.z), new THREE.Vector3(pos.x, 0.4, pos.z), 0xffea00, 0.28);
    spawnLightning3D(new THREE.Vector3(pos.x + 1.5, 28, pos.z - 1.5), new THREE.Vector3(pos.x, 0.4, pos.z), 0x9d4edd, 0.25);

    if (window.NEON_VFX) {
      const sc = window.NEON_VFX.project3DToScreen(new THREE.Vector3(pos.x, 1.4, pos.z));
      if (sc.visible) window.NEON_VFX.spawnBurst(sc.x, sc.y, 16, 'dio', 140, 520, 24, 0.5, true);
      window.NEON_VFX.addShake(10);
    }
  }

  // B) LÁSER DE PUNTERÍA AÉREO (aviso antes de la Lluvia Celestial de Cuchillos)
  function spawnLaserAim3D(fromPos, toPos, duration = 0.8, colorHex = 0xffd60a) {
    const geo = new THREE.BufferGeometry().setFromPoints([fromPos.clone(), toPos.clone()]);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
    const line = new THREE.Line(geo, mat);
    scene.add(line);
    tempMeshes3D.push({ mesh: line, life: duration, maxLife: duration, kind: 'bolt' });
  }

  function spawnAfterimage3D(pos, rotY, colorHex = 0xffd60a) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.5), mat); torso.position.y = 1.65;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.52, 0.5), mat); head.position.y = 2.55;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.05, 0.45), mat); legs.position.y = 0.55;
    g.add(legs, torso, head);
    g.position.copy(pos);
    g.rotation.y = rotY;
    scene.add(g);
    afterimages3D.push({ group: g, mat, life: 0.42, maxLife: 0.42 });
  }

  function spawnLightning3D(p1, p2, colorHex = 0xffea00, dur = 0.18) {
    const segs = 9;
    const arr = new Float32Array(segs * 3);
    for (let i = 0; i < segs; i++) {
      const f = i / (segs - 1);
      const env = Math.sin(f * Math.PI);
      arr[i * 3]     = p1.x + (p2.x - p1.x) * f + (Math.random() - 0.5) * 0.95 * env;
      arr[i * 3 + 1] = p1.y + (p2.y - p1.y) * f + (Math.random() - 0.5) * 0.95 * env;
      arr[i * 3 + 2] = p1.z + (p2.z - p1.z) * f + (Math.random() - 0.5) * 0.95 * env;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending }));
    scene.add(line);
    tempMeshes3D.push({ mesh: line, life: dur, maxLife: dur, kind: 'bolt' });
  }

  function spawnGroundCracks3D(pos, radius = 7.5, colorHex = 0xffd60a, dur = 1.5) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const len = radius * (0.6 + Math.random() * 0.5);
      const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.22, len), mat);
      crack.rotation.x = -Math.PI / 2; crack.rotation.z = -a;
      crack.position.set(Math.sin(a) * len * 0.5, 0.12, Math.cos(a) * len * 0.5);
      g.add(crack);
    }
    g.position.set(pos.x, 0, pos.z);
    scene.add(g);
    tempMeshes3D.push({ mesh: g, life: dur, maxLife: dur, kind: 'cracks', sharedMat: mat });
  }

  // ==================== 4. ZA WARUDO VISUALS ====================
  function enterTimeStopVisuals(originPos, inverted = true) {
    ensureLayer();
    targetTimeStopBlend = 1.0;
    spawnSkyTimeStopProps(originPos);

    if (window.NEON_VFX) {
      window.NEON_VFX.triggerFlash('#ffd60a', 0.42, 4.5);
      window.NEON_VFX.triggerDistortion(1.1, 3.8);
      window.NEON_VFX.addShake(14);
      const sc = window.NEON_VFX.project3DToScreen(originPos);
      if (sc.visible) window.NEON_VFX.spawnBurst(sc.x, sc.y, 28, 'dio', 160, 560, 26, 0.65, true);
    }

    if (timeDomeMesh) { scene.remove(timeDomeMesh); safeDispose(timeDomeMesh); timeDomeMesh = null; }
    const domeGroup = new THREE.Group();
    const domeOuter = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    const domeInner = new THREE.Mesh(new THREE.SphereGeometry(0.86, 24, 16), new THREE.MeshBasicMaterial({ color: 0x7b2cbf, transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    domeGroup.add(domeOuter, domeInner);
    domeGroup.position.copy(originPos).add(new THREE.Vector3(0, 1.8, 0));
    domeGroup.userData = { age: 0, phase: 'expand', domeOuter, domeInner };
    scene.add(domeGroup);
    timeDomeMesh = domeGroup;

    if (!savedWorld && typeof scene !== 'undefined') {
      savedWorld = { bg: scene.background ? scene.background.clone() : null, fog: scene.fog, lights: [] };
      scene.traverse(obj => {
        if (obj.isLight) {
          savedWorld.lights.push({ light: obj, color: obj.color.clone(), intensity: obj.intensity });
          obj.color.setHex(0xa5b1c2);
          obj.intensity = Math.min(obj.intensity, 0.72);
        }
      });
      scene.background = new THREE.Color(0x130e24);
      scene.fog = new THREE.FogExp2(0x18112b, 0.011);
    }

    const glCanvas = (typeof renderer !== 'undefined' && renderer && renderer.domElement) ? renderer.domElement : document.querySelector('canvas');
    if (glCanvas && glCanvas.id !== 'neon-vfx-master-canvas') {
      glCanvas.dataset.dioPrevFilter = glCanvas.style.filter || '';
      glCanvas.style.transition = 'filter 0.28s ease';
      glCanvas.style.filter = inverted ? 'grayscale(0.84) contrast(1.24) hue-rotate(195deg) brightness(0.94)' : 'grayscale(0.9) contrast(1.18)';
    }
  }

  function exitTimeStopVisuals() {
    targetTimeStopBlend = 0.0;
    removeSkyTimeStopProps();
    if (window.NEON_VFX) window.NEON_VFX.triggerFlash('#ffea00', 0.24, 5.5);

    if (timeDomeMesh) { timeDomeMesh.userData.phase = 'collapse'; timeDomeMesh.userData.age = 0; }
    if (savedWorld && typeof scene !== 'undefined') {
      scene.background = savedWorld.bg;
      scene.fog = savedWorld.fog;
      savedWorld.lights.forEach(l => { if (l.light) { l.light.color.copy(l.color); l.light.intensity = l.intensity; } });
      savedWorld = null;
    }
    const glCanvas = (typeof renderer !== 'undefined' && renderer && renderer.domElement) ? renderer.domElement : document.querySelector('canvas');
    if (glCanvas && glCanvas.id !== 'neon-vfx-master-canvas') {
      glCanvas.style.filter = glCanvas.dataset.dioPrevFilter || '';
    }
  }

  // ==================== 5. AVISOS TELEGRAFIADOS DE ATAQUE ====================
  function spawnTelegraphCircle(centerPos, radius = 6.5, duration = 0.75, colorHex = 0xffd60a) {
    const g = new THREE.Group();
    const fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.24, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    fill.rotation.x = -Math.PI / 2;
    const border = new THREE.Mesh(new THREE.RingGeometry(radius - 0.34, radius, 36), new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.94, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    border.rotation.x = -Math.PI / 2;
    const innerPulse = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.45, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    innerPulse.rotation.x = -Math.PI / 2;
    g.add(fill, border, innerPulse);
    g.position.set(centerPos.x, 0.14, centerPos.z);
    scene.add(g);
    const rec = { group: g, innerPulse, radius, life: duration, maxLife: duration, kind: 'circle' };
    telegraphs3D.push(rec);
    return rec;
  }

  function spawnTelegraphLine(originPos, dirVec, length = 18, width = 2.6, duration = 0.65, colorHex = 0xffd60a) {
    const g = new THREE.Group();
    const rect = new THREE.Mesh(new THREE.PlaneGeometry(width, length), new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.28, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    rect.rotation.x = -Math.PI / 2; rect.position.z = length * 0.5;
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
    [-width * 0.5, width * 0.5].forEach(ex => {
      const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.18, length), edgeMat);
      edge.rotation.x = -Math.PI / 2; edge.position.set(ex, 0.02, length * 0.5); g.add(edge);
    });
    g.add(rect);
    g.position.set(originPos.x, 0.16, originPos.z);
    g.rotation.y = Math.atan2(dirVec.x, dirVec.z);
    scene.add(g);
    const rec = { group: g, fillMesh: rect, life: duration, maxLife: duration, kind: 'line' };
    telegraphs3D.push(rec);
    return rec;
  }

  function spawnTelegraphFan(originPos, baseAngle, count = 7, spread = 0.85, length = 22, duration = 0.62) {
    for (let i = 0; i < count; i++) {
      const f = count === 1 ? 0 : (i / (count - 1) - 0.5);
      const ang = baseAngle + f * spread;
      spawnTelegraphLine(originPos, new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)), length, 0.52, duration, 0xffd60a);
    }
  }

  function clearTelegraphs() {
    for (let i = telegraphs3D.length - 1; i >= 0; i--) { scene.remove(telegraphs3D[i].group); safeDispose(telegraphs3D[i].group); }
    telegraphs3D.length = 0;
  }

  // ==================== 6. BANNERS, MUDA, EYE BEAMS, TELEPORT ====================
  function showJojoBanner(mainText, subText = '', duration = 1.8) { ensureLayer(); bannerText = mainText; bannerSub = subText; bannerTimer = Math.max(duration, 1.0); }
  function setMenacing(level) { ensureLayer(); menacingIntensity = Math.max(0, Math.min(1, level)); }
  function triggerMudaOverlay(dur = 1.2) { ensureLayer(); mudaOverlayTimer = Math.max(mudaOverlayTimer, dur); }
  function triggerFlash(hex = '#ffd60a', dur = 0.16) { ensureLayer(); if (window.NEON_VFX) window.NEON_VFX.triggerFlash(hex, Math.min(0.72, dur * 3.0), 5.2); }

  function spawnGlyph2D(char = 'ゴ', color = '#ffd60a', big = false) {
    ensureLayer();
    if (!window.NEON_VFX || glyphs2D.length >= 26) return;
    const { width: w, height: h } = window.NEON_VFX.getSize();
    const side = Math.random() > 0.5 ? 1 : -1;
    glyphs2D.push({
      char, x: side > 0 ? w * (0.74 + Math.random() * 0.2) : w * (0.06 + Math.random() * 0.2),
      y: h * (0.24 + Math.random() * 0.58), vy: -28 - Math.random() * 30,
      size: big ? (48 + Math.random() * 20) : (32 + Math.random() * 18),
      color, rot: (Math.random() - 0.5) * 0.35, life: 1.2 + Math.random() * 0.6, maxLife: 1.8
    });
  }

  function spawnMudaFist3D(originPos, forwardDir) {
    const right = new THREE.Vector3(forwardDir.z, 0, -forwardDir.x);
    const up = new THREE.Vector3(0, 1, 0);
    const g = new THREE.Group();
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.36, 0.48), new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false }));
    const streak = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.5, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    streak.rotation.x = -Math.PI / 2; streak.position.z = -1.25;
    const sonic = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.48, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    sonic.position.z = 0.28;
    g.add(fist, streak, sonic);

    g.position.copy(originPos).addScaledVector(forwardDir, 0.95).addScaledVector(right, (Math.random() - 0.5) * 2.5).addScaledVector(up, 0.65 + Math.random() * 1.9);
    g.lookAt(g.position.clone().add(forwardDir));
    scene.add(g);
    tempMeshes3D.push({ mesh: g, vel: forwardDir.clone().multiplyScalar(27 + Math.random() * 12), life: 0.19, maxLife: 0.19, kind: 'fist' });

    if (Math.random() < 0.35) spawnLightning3D(g.position, g.position.clone().addScaledVector(forwardDir, 3.2), 0xffea00, 0.12);
    if (window.NEON_VFX && Math.random() < 0.55) {
      const sc = window.NEON_VFX.project3DToScreen(g.position);
      if (sc.visible) window.NEON_VFX.spawnBurst(sc.x, sc.y, 4, 'dio', 120, 380, 18, 0.26, true);
    }
  }

  function spawnEyeBeams3D(originPos, dirVec, length = 38) {
    const group = new THREE.Group();
    [-0.14, 0.14].forEach(offset => {
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, length, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 }));
      const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, length, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.76, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      const redShell = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, length, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff0044, transparent: true, opacity: 0.36, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
      core.rotation.x = aura.rotation.x = redShell.rotation.x = Math.PI / 2;
      core.position.set(offset, 0, length * 0.5); aura.position.set(offset, 0, length * 0.5); redShell.position.set(offset, 0, length * 0.5);
      group.add(redShell, aura, core);
    });
    group.position.copy(originPos);
    group.lookAt(originPos.clone().add(dirVec));
    scene.add(group);
    tempMeshes3D.push({ mesh: group, vel: new THREE.Vector3(), life: 0.48, maxLife: 0.48, kind: 'beam' });

    const endPt = originPos.clone().addScaledVector(dirVec, length * 0.65);
    spawnLightning3D(originPos, endPt, 0xffea00, 0.28);
    spawnLightning3D(originPos, endPt, 0xff0044, 0.24);
  }

  function spawnGoldRing3D(pos, maxRadius = 18, colorHex = 0xffd60a, dur = 0.58) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.55, 36), new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, pos.y + 0.18, pos.z);
    scene.add(ring);
    tempMeshes3D.push({ mesh: ring, life: dur, maxLife: dur, maxRadius, kind: 'ring' });
    if (maxRadius >= 14) spawnGroundCracks3D(pos, maxRadius * 0.48, colorHex, 1.4);
    if (window.NEON_VFX) {
      const sc = window.NEON_VFX.project3DToScreen(pos);
      if (sc.visible) window.NEON_VFX.spawnBurst(sc.x, sc.y, 14, 'dio', 130, 460, 24, 0.46, true);
    }
  }

  function spawnTeleportTrail3D(fromPos, toPos) {
    spawnAfterimage3D(fromPos, Math.atan2(toPos.x - fromPos.x, toPos.z - fromPos.z), 0xffd60a);
    spawnGoldRing3D(fromPos, 9, 0xffd60a, 0.36);
    spawnGoldRing3D(toPos, 11, 0xffea00, 0.44);
    spawnLightning3D(fromPos.clone().add(new THREE.Vector3(0, 1.6, 0)), toPos.clone().add(new THREE.Vector3(0, 1.6, 0)), 0xffea00, 0.26);
    if (window.NEON_VFX) {
      const a = window.NEON_VFX.project3DToScreen(fromPos.clone().add(new THREE.Vector3(0, 1.5, 0)));
      const b = window.NEON_VFX.project3DToScreen(toPos.clone().add(new THREE.Vector3(0, 1.5, 0)));
      if (a.visible) window.NEON_VFX.spawnBurst(a.x, a.y, 12, 'dio', 110, 340, 22, 0.35, true);
      if (b.visible) window.NEON_VFX.spawnBurst(b.x, b.y, 18, 'dio', 150, 480, 26, 0.44, true);
      window.NEON_VFX.triggerDistortion(0.65, 6.0);
    }
  }

  // ==================== 7. CAPA 2D NEÓN ====================
  function drawDioLayer2D(ctx, w, h, dt) {
    timeStopBlend += (targetTimeStopBlend - timeStopBlend) * Math.min(1, dt * 6);
    if (timeStopBlend > 0.05) clockAngle -= dt * 0.72;

    if (menacingIntensity > 0.05 && Math.random() < menacingIntensity * dt * 4.5) {
      spawnGlyph2D(Math.random() > 0.3 ? 'ゴ' : 'ド', Math.random() > 0.4 ? '#ffd60a' : '#ffaa00', false);
    }
    if (mudaOverlayTimer > 0) {
      mudaOverlayTimer -= dt;
      if (Math.random() < dt * 16) spawnGlyph2D(Math.random() > 0.28 ? '無駄' : 'WRY', '#ffea00', true);
    }

    if (timeStopBlend > 0.02) {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.22, w * 0.5, h * 0.5, Math.max(w, h) * 0.74);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.7, `rgba(60, 42, 0, ${0.22 * timeStopBlend})`);
      grad.addColorStop(1, `rgba(18, 10, 32, ${0.72 * timeStopBlend})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(w * 0.5, h * 0.5);
      ctx.globalAlpha = 0.22 * timeStopBlend;
      const rad = Math.min(w, h) * 0.34;
      ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.88, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * rad * 0.88, Math.sin(a) * rad * 0.88); ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); ctx.stroke();
      }
      ctx.rotate(clockAngle);
      ctx.strokeStyle = '#ffea00'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -rad * 0.72); ctx.stroke();
      ctx.rotate(1.9); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -rad * 0.5); ctx.stroke();
      ctx.restore();
    }

    if (glyphs2D.length > 0) {
      ctx.save();
      for (let i = glyphs2D.length - 1; i >= 0; i--) {
        const g = glyphs2D[i];
        g.life -= dt;
        if (g.life <= 0) { glyphs2D.splice(i, 1); continue; }
        g.y += g.vy * dt;
        const alpha = Math.min(1, g.life / (g.maxLife * 0.35));
        ctx.save();
        ctx.translate(g.x + (Math.random() - 0.5) * 4, g.y + (Math.random() - 0.5) * 4);
        ctx.rotate(g.rot);
        ctx.globalAlpha = alpha;
        ctx.font = `900 ${Math.round(g.size)}px serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 6; ctx.strokeStyle = '#120800';
        ctx.strokeText(g.char, 0, 0);
        ctx.fillStyle = g.color;
        ctx.fillText(g.char, 0, 0);
        ctx.restore();
      }
      ctx.restore();
    }

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      const a = Math.min(1, bannerTimer * 1.5);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const sz = Math.min(52, Math.max(26, w * 0.038));
      ctx.font = `900 ${sz}px 'Fredoka', serif`;
      ctx.lineWidth = 7; ctx.strokeStyle = '#180c00';
      ctx.strokeText(bannerText, w * 0.5, h * 0.19);
      ctx.fillStyle = '#ffea00';
      ctx.fillText(bannerText, w * 0.5, h * 0.19);
      if (bannerSub) {
        ctx.font = `900 ${Math.round(sz * 0.38)}px 'Fredoka', sans-serif`;
        ctx.lineWidth = 5;
        ctx.strokeText(bannerSub, w * 0.5, h * 0.19 + sz * 0.78);
        ctx.fillStyle = '#fffbe6';
        ctx.fillText(bannerSub, w * 0.5, h * 0.19 + sz * 0.78);
      }
      ctx.restore();
    }
  }

  // ==================== 8. UPDATE 3D CONTINUO ====================
  function update(dt) {
    ensureLayer();
    ensureDioAura3D();
    const t = performance.now() * 0.001;
    if (cachedFlameTex) cachedFlameTex.offset.y -= dt * 2.4;

    const db = window.DIO_AI ? window.DIO_AI.dioBoss : null;
    if (dioAuraGroup) {
      const showAura = !!(db && db.active && db.mesh && db.mesh.root.visible);
      dioAuraGroup.visible = showAura;
      if (showAura) {
        dioAuraGroup.position.copy(db.pos);
        const isHigh = db.phase >= 3;
        const auraHex = isHigh ? 0xff0044 : (db.phase === 2 ? 0xffea00 : 0xffd60a);

        dioAuraFlames.forEach((fl, i) => {
          fl.material.color.setHex(i % 2 === 0 ? auraHex : (isHigh ? 0xffd60a : 0x9d4edd));
          fl.material.opacity = isHigh ? 0.85 : (db.phase === 2 ? 0.65 : 0.48);
          fl.scale.set(isHigh ? 1.38 : 1.0, (isHigh ? 1.6 : 1.08) + Math.sin(t * 16 + i) * 0.16, 1);
        });

        dioAuraBolts.forEach((b, idx) => {
          b.line.visible = isHigh || (db.phase === 2 && idx < 2) || Math.random() < 0.28;
          if (!b.line.visible) return;
          b.line.material.color.setHex(isHigh && idx === 0 ? 0xff0044 : 0xffea00);
          const arr = b.geo.attributes.position.array;
          const a0 = t * (4 + idx * 2) + idx * 2.1;
          for (let i = 0; i < 9; i++) {
            const f = i / 8, ang = a0 + f * 2.4, rad = 0.85 + Math.random() * 0.58;
            arr[i * 3] = Math.cos(ang) * rad;
            arr[i * 3 + 1] = 0.25 + f * 2.8 + (Math.random() - 0.5) * 0.25;
            arr[i * 3 + 2] = Math.sin(ang) * rad;
          }
          b.geo.attributes.position.needsUpdate = true;
        });

        if (db.action === 'worldDash' && db.subStage === 1) {
          afterimageAccum += dt;
          if (afterimageAccum >= 0.05) {
            afterimageAccum = 0;
            spawnAfterimage3D(db.pos, db.rotY, isHigh ? 0xff0044 : 0xffd60a);
          }
        }

        if (db.action === 'roadRoller' && db.subStage === 1) {
          rollerSparkAccum += dt;
          if (rollerSparkAccum >= 0.085 && window.NEON_VFX) {
            rollerSparkAccum = 0;
            const sc = window.NEON_VFX.project3DToScreen(db.targetPos.clone().add(new THREE.Vector3(0, 3.6, 0)));
            if (sc.visible) window.NEON_VFX.spawnBurst(sc.x, sc.y, 9, 'dio', 160, 500, 18, 0.36, true);
          }
        }

        const frozenKnives = db.knives ? db.knives.filter(k => k.frozen) : [];
        while (knifeRuneRingPool.length < frozenKnives.length) {
          const r = new THREE.Mesh(
            new THREE.RingGeometry(0.42, 0.58, 20),
            new THREE.MeshBasicMaterial({ color: 0xffea00, transparent: true, opacity: 0.84, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
          );
          scene.add(r);
          knifeRuneRingPool.push(r);
        }
        for (let i = 0; i < knifeRuneRingPool.length; i++) {
          const r = knifeRuneRingPool[i];
          if (i < frozenKnives.length) {
            r.visible = true;
            r.position.copy(frozenKnives[i].mesh.position);
            r.quaternion.copy(frozenKnives[i].mesh.quaternion);
            r.rotation.z += dt * 5;
          } else {
            r.visible = false;
          }
        }
      }
    }

    if (skyGearsGroup) {
      skyGearsGroup.userData.g1.rotation.y -= dt * 0.25;
      skyGearsGroup.userData.g2.rotation.y += dt * 0.42;
      skyGearsGroup.userData.g3.rotation.y -= dt * 0.32;
    }

    if (timeDomeMesh) {
      timeDomeMesh.userData.age += dt;
      if (timeDomeMesh.userData.phase === 'expand') {
        const k = Math.min(1, timeDomeMesh.userData.age / 0.62);
        timeDomeMesh.scale.setScalar(1 + k * 78);
        timeDomeMesh.userData.domeOuter.material.opacity = Math.max(0, 0.38 * (1 - k));
        timeDomeMesh.userData.domeInner.material.opacity = Math.max(0, 0.30 * (1 - k));
        if (k >= 1) timeDomeMesh.visible = false;
      } else {
        const k = Math.min(1, timeDomeMesh.userData.age / 0.34);
        timeDomeMesh.visible = true;
        timeDomeMesh.scale.setScalar(Math.max(0.1, 46 * (1 - k)));
        timeDomeMesh.userData.domeOuter.material.opacity = 0.32 * (1 - k);
        timeDomeMesh.userData.domeInner.material.opacity = 0.24 * (1 - k);
        if (k >= 1) { scene.remove(timeDomeMesh); safeDispose(timeDomeMesh); timeDomeMesh = null; }
      }
    }

    for (let i = afterimages3D.length - 1; i >= 0; i--) {
      const af = afterimages3D[i];
      af.life -= dt;
      if (af.life <= 0) { scene.remove(af.group); safeDispose(af.group); afterimages3D.splice(i, 1); continue; }
      af.mat.opacity = 0.65 * (af.life / af.maxLife);
    }

    for (let i = telegraphs3D.length - 1; i >= 0; i--) {
      const tg = telegraphs3D[i];
      tg.life -= dt;
      if (tg.life <= 0) { scene.remove(tg.group); safeDispose(tg.group); telegraphs3D.splice(i, 1); continue; }
      const prog = 1 - (tg.life / tg.maxLife);
      if (tg.kind === 'circle' && tg.innerPulse) tg.innerPulse.scale.setScalar(Math.max(0.1, prog * (tg.radius / 0.45)));
      else if (tg.kind === 'line' && tg.fillMesh) tg.fillMesh.material.opacity = 0.22 + Math.sin(prog * Math.PI * 6) * 0.14 + prog * 0.24;
    }

    for (let i = tempMeshes3D.length - 1; i >= 0; i--) {
      const it = tempMeshes3D[i];
      it.life -= dt;
      if (it.life <= 0) { scene.remove(it.mesh); safeDispose(it.mesh); tempMeshes3D.splice(i, 1); continue; }
      const p = it.life / it.maxLife;
      if (it.kind === 'fist') { it.mesh.position.addScaledVector(it.vel, dt); it.mesh.scale.setScalar(0.85 + (1 - p) * 0.65); }
      else if (it.kind === 'beam') { it.mesh.scale.set(p, p, 1); }
      else if (it.kind === 'ring') { it.mesh.scale.setScalar(1 + (1 - p) * (it.maxRadius || 16)); it.mesh.material.opacity = p * 0.92; }
      else if (it.kind === 'bolt') { it.mesh.material.opacity = p; }
      else if (it.kind === 'cracks' && it.sharedMat) { it.sharedMat.opacity = p * 0.85; }
      else if (it.kind === 'pillar') {
        it.mesh.scale.set(Math.max(0.15, p * 1.15), 1, Math.max(0.15, p * 1.15));
        it.mesh.rotation.y += dt * 7;
        if (it.baseRing) it.baseRing.scale.setScalar(1 + (1 - p) * 2.2);
        if (it.flashLight) it.flashLight.intensity = 10 * p;
      }
    }
  }

  function resetAll() {
    exitTimeStopVisuals();
    timeStopBlend = 0; menacingIntensity = 0; mudaOverlayTimer = 0; bannerTimer = 0;
    glyphs2D.length = 0;
    clearTelegraphs();
    afterimages3D.forEach(a => { scene.remove(a.group); safeDispose(a.group); }); afterimages3D.length = 0;
    tempMeshes3D.forEach(it => { scene.remove(it.mesh); safeDispose(it.mesh); }); tempMeshes3D.length = 0;
    knifeRuneRingPool.forEach(r => { r.visible = false; });
    if (dioAuraGroup) dioAuraGroup.visible = false;
    if (timeDomeMesh) { scene.remove(timeDomeMesh); safeDispose(timeDomeMesh); timeDomeMesh = null; }
  }

  return {
    enterTimeStopVisuals,
    exitTimeStopVisuals,
    spawnTelegraphCircle,
    spawnTelegraphLine,
    spawnTelegraphFan,
    clearTelegraphs,
    showJojoBanner,
    setMenacing,
    triggerMudaOverlay,
    triggerFlash,
    spawnGlyph2D,
    spawnMudaFist3D,
    spawnEyeBeams3D,
    spawnGoldRing3D,
    spawnTeleportTrail3D,
    spawnAfterimage3D,
    spawnLightning3D,
    spawnGroundCracks3D,
    spawnChronoPillar3D,
    spawnLaserAim3D,
    update,
    resetAll
  };
})();