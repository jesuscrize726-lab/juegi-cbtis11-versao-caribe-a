// =================================================================================================
// CBTIS 011 — MOTOR CANVAS 2D NEÓN CALIBRADO + POOL 400 (js/core/neon_vfx_engine.js)
// Bloom sutil sin quemar la pantalla en blanco + limpieza limpia de capas.
// =================================================================================================
(function initNeonVfxEngine() {
  'use strict';

  const MAX_POOL = 400;

  const PALETTES = {
    goku: {
      core: '#ffffff',
      primary: '#00f5ff',
      secondary: '#0077ff',
      deep: '#023e8a',
      sprites: ['white', 'cyan', 'blue']
    },
    sukuna: {
      core: '#fff0f5',
      primary: '#ff003c',
      secondary: '#b5179e',
      deep: '#3c096c',
      sprites: ['crimson', 'violet', 'white']
    },
    dio: {
      core: '#fffbe6',
      primary: '#ffd60a',
      secondary: '#ffaa00',
      deep: '#6b4c00',
      sprites: ['gold', 'yellow', 'white']
    }
  };

  // Bloom calibrado para conservar detalle 3D sin manchones blancos
  const QUALITY_PRESETS = {
    alta:  { maxActive: 400, bloomScale: 0.28, bloomAlpha: 0.34, bloomPasses: 1, boltDetail: 1.0,  distortion: true },
    media: { maxActive: 240, bloomScale: 0.22, bloomAlpha: 0.24, bloomPasses: 1, boltDetail: 0.72, distortion: true },
    baja:  { maxActive: 120, bloomScale: 0.0,  bloomAlpha: 0.0,  bloomPasses: 0, boltDetail: 0.45, distortion: false }
  };

  let mainCanvas = null;
  let ctx = null;
  let bloomCanvas = null;
  let bctx = null;
  let width = 1280;
  let height = 720;

  let userQuality = 'alta';
  let effectiveQuality = 'alta';
  let fpsSmooth = 60;
  let lowFpsTimer = 0;
  let highFpsTimer = 0;

  let flashAlpha = 0;
  let flashColor = '#ffffff';
  let flashDecay = 5.0;
  let distortStrength = 0;
  let distortDecay = 5.5;
  let shake2D = 0;
  let screenPulseColor = null;
  let screenPulseSecondary = null;
  let screenPulseAlpha = 0;

  const spriteCache = {};

  function buildGlowSprite(innerHex, midHex, outerRgba, size = 64) {
    const cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    const c = cv.getContext('2d');
    const half = size * 0.5;
    const g = c.createRadialGradient(half, half, 1, half, half, half);
    g.addColorStop(0.0, innerHex);
    g.addColorStop(0.22, midHex);
    g.addColorStop(0.55, outerRgba);
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);
    return cv;
  }

  function buildStreakSprite(coreHex, glowRgba, w = 96, h = 22) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(w * 0.5, h * 0.5, 1, w * 0.5, h * 0.5, w * 0.5);
    g.addColorStop(0, coreHex);
    g.addColorStop(0.32, glowRgba);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save();
    c.scale(1, h / w);
    c.fillStyle = g;
    c.beginPath();
    c.arc(w * 0.5, w * 0.5, w * 0.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
    return cv;
  }

  function initSprites() {
    if (spriteCache.white) return;
    spriteCache.white   = buildGlowSprite('#ffffff', '#e0fbff', 'rgba(180,240,255,0.42)', 64);
    spriteCache.cyan    = buildGlowSprite('#ffffff', '#00f5ff', 'rgba(0,180,255,0.44)', 64);
    spriteCache.blue    = buildGlowSprite('#e0fbff', '#0077ff', 'rgba(2,62,138,0.46)', 64);
    spriteCache.crimson = buildGlowSprite('#fff0f5', '#ff003c', 'rgba(255,0,60,0.46)', 64);
    spriteCache.violet  = buildGlowSprite('#ffe5ff', '#b5179e', 'rgba(157,78,221,0.46)', 64);
    spriteCache.gold    = buildGlowSprite('#fffbe6', '#ffd60a', 'rgba(255,170,0,0.48)', 64);
    spriteCache.yellow  = buildGlowSprite('#ffffff', '#ffea00', 'rgba(255,214,10,0.44)', 64);

    spriteCache.streak_cyan    = buildStreakSprite('#ffffff', 'rgba(0,245,255,0.72)', 96, 22);
    spriteCache.streak_crimson = buildStreakSprite('#fff0f5', 'rgba(255,0,60,0.75)', 96, 22);
    spriteCache.streak_violet  = buildStreakSprite('#ffffff', 'rgba(181,23,158,0.75)', 96, 22);
    spriteCache.streak_gold    = buildStreakSprite('#fffbe6', 'rgba(255,214,10,0.78)', 96, 22);
  }

  // Pool fijo de 400 partículas (cero alocado en loop)
  const pool = new Array(MAX_POOL);
  let activeCount = 0;

  for (let i = 0; i < MAX_POOL; i++) {
    pool[i] = {
      active: false, x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0,
      drag: 0.96, size: 16, endSize: 4, rot: 0, vrot: 0,
      alpha: 1, life: 0, maxLife: 1, spriteKey: 'white', isStreak: false, stretch: 1
    };
  }

  const customLayers = [];

  function registerLayer(id, zOrder, drawFn) {
    const idx = customLayers.findIndex(l => l.id === id);
    const entry = { id, zOrder, drawFn };
    if (idx >= 0) customLayers[idx] = entry;
    else customLayers.push(entry);
    customLayers.sort((a, b) => a.zOrder - b.zOrder);
  }

  function unregisterLayer(id) {
    const idx = customLayers.findIndex(l => l.id === id);
    if (idx >= 0) customLayers.splice(idx, 1);
  }

  function clearLayersExcept(keepIds = []) {
    for (let i = customLayers.length - 1; i >= 0; i--) {
      if (!keepIds.includes(customLayers[i].id)) customLayers.splice(i, 1);
    }
    flashAlpha = 0;
    distortStrength = 0;
    screenPulseAlpha = 0;
    if (ctx && mainCanvas) ctx.clearRect(0, 0, width, height);
  }

  function ensureCanvases() {
    if (mainCanvas) return;
    initSprites();
    const existing = document.getElementById('neon-vfx-master-canvas');
    if (existing) existing.remove();

    const container = document.getElementById('game-container') || document.body;
    mainCanvas = document.createElement('canvas');
    mainCanvas.id = 'neon-vfx-master-canvas';
    Object.assign(mainCanvas.style, {
      position: 'fixed',
      inset: '0',
      width: '100vw',
      height: '100vh',
      pointerEvents: 'none',
      zIndex: '46', // Debajo de subtítulos/modales y botones para jamás tapar texto ni controles
      display: 'block'
    });
    container.appendChild(mainCanvas);
    ctx = mainCanvas.getContext('2d', { alpha: true });

    bloomCanvas = document.createElement('canvas');
    bctx = bloomCanvas.getContext('2d', { alpha: true });

    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    if (!mainCanvas) return;
    width = Math.max(320, window.innerWidth);
    height = Math.max(240, window.innerHeight);
    mainCanvas.width = width;
    mainCanvas.height = height;
    const preset = getPreset();
    const scale = Math.max(0.14, preset.bloomScale || 0.22);
    bloomCanvas.width = Math.max(64, Math.floor(width * scale));
    bloomCanvas.height = Math.max(48, Math.floor(height * scale));
  }

  function getPreset() {
    return QUALITY_PRESETS[effectiveQuality] || QUALITY_PRESETS.alta;
  }

  function setQuality(q) {
    if (!QUALITY_PRESETS[q]) return;
    userQuality = q;
    effectiveQuality = q;
    lowFpsTimer = 0;
    highFpsTimer = 0;
    resize();
  }

  function getQuality() {
    return { user: userQuality, effective: effectiveQuality, fps: Math.round(fpsSmooth), activeParticles: activeCount };
  }

  function updateFpsGovernor(rawDt) {
    if (rawDt <= 0.0001 || rawDt > 0.25) return;
    fpsSmooth = fpsSmooth * 0.9 + Math.min(120, 1 / rawDt) * 0.1;

    if (fpsSmooth < 44) {
      lowFpsTimer += rawDt;
      highFpsTimer = 0;
      if (lowFpsTimer >= 2.2) {
        lowFpsTimer = 0;
        if (effectiveQuality === 'alta') { effectiveQuality = 'media'; resize(); }
        else if (effectiveQuality === 'media') { effectiveQuality = 'baja'; resize(); }
      }
    } else if (fpsSmooth > 55 && effectiveQuality !== userQuality) {
      highFpsTimer += rawDt;
      lowFpsTimer = 0;
      if (highFpsTimer >= 4.0) {
        highFpsTimer = 0;
        effectiveQuality = userQuality;
        resize();
      }
    } else {
      lowFpsTimer = Math.max(0, lowFpsTimer - rawDt * 0.5);
    }
  }

  function spawnParticle(x, y, vx, vy, opts = null) {
    const preset = getPreset();
    if (activeCount >= preset.maxActive) return null;

    let slot = null;
    for (let i = 0; i < MAX_POOL; i++) {
      if (!pool[i].active) { slot = pool[i]; break; }
    }
    if (!slot) return null;

    slot.active = true;
    slot.x = x; slot.y = y;
    slot.vx = vx; slot.vy = vy;
    slot.ax = opts && opts.ax ? opts.ax : 0;
    slot.ay = opts && opts.ay ? opts.ay : 0;
    slot.drag = opts && typeof opts.drag === 'number' ? opts.drag : 0.96;
    slot.size = opts && opts.size ? opts.size : 20;
    slot.endSize = opts && typeof opts.endSize === 'number' ? opts.endSize : 3;
    slot.rot = opts && typeof opts.rot === 'number' ? opts.rot : Math.atan2(vy, vx);
    slot.vrot = opts && opts.vrot ? opts.vrot : 0;
    slot.alpha = opts && typeof opts.alpha === 'number' ? opts.alpha : 0.9;
    slot.maxLife = opts && opts.life ? opts.life : 0.5;
    slot.life = slot.maxLife;
    slot.spriteKey = opts && opts.spriteKey && spriteCache[opts.spriteKey] ? opts.spriteKey : 'white';
    slot.isStreak = !!(opts && opts.isStreak);
    slot.stretch = opts && opts.stretch ? opts.stretch : 1.0;

    activeCount++;
    return slot;
  }

  const _burstOpts = { ax: 0, ay: 0, drag: 0.95, size: 20, endSize: 3, life: 0.45, spriteKey: 'white', isStreak: false, stretch: 1 };
  function spawnBurst(x, y, count, paletteName = 'goku', speedMin = 80, speedMax = 360, size = 20, life = 0.45, isStreak = false) {
    const pal = PALETTES[paletteName] || PALETTES.goku;
    const preset = getPreset();
    const scaleCount = effectiveQuality === 'baja' ? 0.35 : (effectiveQuality === 'media' ? 0.65 : 1.0);
    const actual = Math.max(1, Math.round(count * scaleCount));

    for (let i = 0; i < actual; i++) {
      if (activeCount >= preset.maxActive) break;
      const ang = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const spKey = isStreak
        ? (paletteName === 'sukuna' ? (Math.random() > 0.4 ? 'streak_crimson' : 'streak_violet')
          : (paletteName === 'dio' ? 'streak_gold' : 'streak_cyan'))
        : pal.sprites[i % pal.sprites.length];

      _burstOpts.ax = 0;
      _burstOpts.ay = isStreak ? 0 : 80;
      _burstOpts.drag = isStreak ? 0.93 : 0.96;
      _burstOpts.size = size * (0.7 + Math.random() * 0.6);
      _burstOpts.endSize = size * 0.12;
      _burstOpts.life = life * (0.65 + Math.random() * 0.5);
      _burstOpts.spriteKey = spKey;
      _burstOpts.isStreak = isStreak;
      _burstOpts.stretch = isStreak ? 1.35 + Math.random() * 1.0 : 1.0;

      spawnParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd, _burstOpts);
    }
  }

  function drawLightning(targetCtx, x1, y1, x2, y2, coreColor, glowColor, widthPx = 2.5, jitter = 18, segments = 8) {
    const preset = getPreset();
    const segs = Math.max(3, Math.round(segments * preset.boltDetail));
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;

    targetCtx.save();
    targetCtx.globalCompositeOperation = 'lighter';
    targetCtx.lineCap = 'round';
    targetCtx.lineJoin = 'round';

    const ptsX = new Float32Array(segs + 1);
    const ptsY = new Float32Array(segs + 1);
    ptsX[0] = x1; ptsY[0] = y1;
    ptsX[segs] = x2; ptsY[segs] = y2;

    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const off = (Math.random() - 0.5) * 2 * jitter * Math.sin(t * Math.PI);
      ptsX[i] = x1 + dx * t + nx * off;
      ptsY[i] = y1 + dy * t + ny * off;
    }

    targetCtx.strokeStyle = glowColor;
    targetCtx.lineWidth = widthPx * 3.0;
    targetCtx.globalAlpha = 0.48;
    targetCtx.beginPath();
    targetCtx.moveTo(ptsX[0], ptsY[0]);
    for (let i = 1; i <= segs; i++) targetCtx.lineTo(ptsX[i], ptsY[i]);
    targetCtx.stroke();

    targetCtx.strokeStyle = coreColor;
    targetCtx.lineWidth = widthPx;
    targetCtx.globalAlpha = 0.95;
    targetCtx.beginPath();
    targetCtx.moveTo(ptsX[0], ptsY[0]);
    for (let i = 1; i <= segs; i++) targetCtx.lineTo(ptsX[i], ptsY[i]);
    targetCtx.stroke();
    targetCtx.restore();
  }

  const _projVec = new THREE.Vector3();
  function project3DToScreen(pos3D, outObj = null) {
    const res = outObj || { x: width * 0.5, y: height * 0.5, visible: false, depth: 1 };
    if (typeof camera === 'undefined' || !camera || !pos3D) {
      res.x = width * 0.5; res.y = height * 0.5; res.visible = false;
      return res;
    }
    _projVec.copy(pos3D).project(camera);
    res.visible = _projVec.z >= -1 && _projVec.z <= 1;
    res.x = (_projVec.x * 0.5 + 0.5) * width;
    res.y = (-_projVec.y * 0.5 + 0.5) * height;
    res.depth = _projVec.z;
    return res;
  }

  function triggerFlash(hex = '#ffffff', alpha = 0.55, decay = 5.0) {
    ensureCanvases();
    flashColor = hex;
    flashAlpha = Math.max(flashAlpha, Math.min(0.82, alpha));
    flashDecay = Math.max(2.2, decay);
  }

  function triggerDistortion(strength = 0.9, decay = 5.5) {
    ensureCanvases();
    distortStrength = Math.max(distortStrength, Math.min(1.3, strength));
    distortDecay = decay;
  }

  function addShake(amount = 8) {
    shake2D = Math.max(shake2D, Math.min(24, amount));
  }

  function setScreenAura(primaryHex, secondaryHex, alpha = 0) {
    screenPulseColor = primaryHex;
    screenPulseSecondary = secondaryHex;
    screenPulseAlpha = Math.max(0, Math.min(0.85, alpha));
  }

  function clearParticles() {
    for (let i = 0; i < MAX_POOL; i++) pool[i].active = false;
    activeCount = 0;
  }

  function updateAndRender(rawDt) {
    ensureCanvases();
    updateFpsGovernor(rawDt);

    const uiDt = window.TIME_MGR ? window.TIME_MGR.getDelta('ui', rawDt) : rawDt;
    const preset = getPreset();

    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - uiDt * flashDecay);
    if (distortStrength > 0) distortStrength = Math.max(0, distortStrength - uiDt * distortDecay);
    if (shake2D > 0) shake2D = Math.max(0, shake2D - uiDt * 36);

    let countAlive = 0;
    const dragPow = uiDt * 60;
    for (let i = 0; i < MAX_POOL; i++) {
      const p = pool[i];
      if (!p.active) continue;
      p.life -= uiDt;
      if (p.life <= 0) { p.active = false; continue; }
      const d = Math.pow(p.drag, dragPow);
      p.vx = (p.vx + p.ax * uiDt) * d;
      p.vy = (p.vy + p.ay * uiDt) * d;
      p.x += p.vx * uiDt;
      p.y += p.vy * uiDt;
      p.rot += p.vrot * uiDt;
      countAlive++;
    }
    activeCount = countAlive;

    const hasCustom = customLayers.length > 0;
    const hasGlobal = flashAlpha > 0.005 || distortStrength > 0.01 || screenPulseAlpha > 0.01;
    if (!hasCustom && activeCount === 0 && !hasGlobal) {
      ctx.clearRect(0, 0, width, height);
      return;
    }

    ctx.clearRect(0, 0, width, height);
    ctx.save();

    if (shake2D > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake2D, (Math.random() - 0.5) * shake2D);
    }

    if (screenPulseAlpha > 0.01 && screenPulseColor) {
      const t = performance.now() * 0.005;
      const pulse = 0.78 + Math.sin(t * 2.4) * 0.22;
      const rad = ctx.createRadialGradient(width * 0.5, height * 0.5, Math.min(width, height) * 0.24, width * 0.5, height * 0.5, Math.max(width, height) * 0.74);
      rad.addColorStop(0, 'rgba(0,0,0,0)');
      rad.addColorStop(0.66, screenPulseSecondary || 'rgba(40,0,30,0.28)');
      rad.addColorStop(1, screenPulseColor);
      ctx.save();
      ctx.globalAlpha = screenPulseAlpha * pulse;
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    for (let i = 0; i < customLayers.length; i++) {
      try { customLayers[i].drawFn(ctx, width, height, uiDt); } catch (_) {}
    }

    if (activeCount > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < MAX_POOL; i++) {
        const p = pool[i];
        if (!p.active) continue;
        const spr = spriteCache[p.spriteKey];
        if (!spr) continue;
        const norm = p.life / p.maxLife;
        const sz = p.endSize + (p.size - p.endSize) * norm;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * norm));
        if (p.isStreak) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.drawImage(spr, -sz * p.stretch, -sz * 0.34, sz * 2 * p.stretch, sz * 0.68);
          ctx.restore();
        } else {
          ctx.drawImage(spr, p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
        }
      }
      ctx.restore();
    }

    // Bloom offscreen limpio y sutil (1 pase suave que resalta sin lavar el 3D)
    if (preset.bloomPasses > 0 && bloomCanvas && bctx && (activeCount > 0 || hasCustom)) {
      bctx.clearRect(0, 0, bloomCanvas.width, bloomCanvas.height);
      bctx.drawImage(mainCanvas, 0, 0, bloomCanvas.width, bloomCanvas.height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = preset.bloomAlpha;
      ctx.drawImage(bloomCanvas, -3, -3, width + 6, height + 6);
      ctx.restore();
    }

    if (preset.distortion && distortStrength > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const shift = distortStrength * 10;
      ctx.globalAlpha = Math.min(0.32, distortStrength * 0.24);
      ctx.strokeStyle = '#ff003c';
      ctx.lineWidth = 3;
      ctx.strokeRect(shift, 0, width - shift * 2, height);
      ctx.strokeStyle = '#00f5ff';
      ctx.strokeRect(-shift, 0, width + shift * 2, height);
      ctx.restore();
    }

    if (flashAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = flashAlpha;
      ctx.fillStyle = flashColor;
      ctx.fillRect(-30, -30, width + 60, height + 60);
      ctx.restore();
    }

    ctx.restore();
  }

  window.NEON_VFX = {
    _ready: true,
    PALETTES,
    QUALITY_PRESETS,
    ensureCanvases,
    registerLayer,
    unregisterLayer,
    clearLayersExcept,
    spawnParticle,
    spawnBurst,
    drawLightning,
    project3DToScreen,
    triggerFlash,
    triggerDistortion,
    addShake,
    setScreenAura,
    clearParticles,
    setQuality,
    getQuality,
    updateAndRender,
    getSize: () => ({ width, height })
  };
})();