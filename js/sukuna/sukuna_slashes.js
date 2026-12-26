// =================================================================================================
// CBTIS 011 — MÓDULO SUKUNA [3/5]: VFX NEÓN CARMESÍ & VIOLETA (js/sukuna/sukuna_slashes.js)
// Mantiene intactos la duración (~9s), el daño y el costo ($2,500).
// =================================================================================================
window.SUKUNA_SLASHES = (() => {
  let active = false;
  let slashes3D = [];
  let slashes2D = [];
  let embers3D = [];
  let invertFrames = 0;
  let kanjiAlpha = 0;
  let vignetteStrength = 0;
  let darkAuraPhase = 0;

  // Registra la capa 2D de Sukuna dentro del motor maestro NEON_VFX (bloom + aditivo + 60 FPS)
  function ensureLayer() {
    if (!window.NEON_VFX) return;
    window.NEON_VFX.ensureCanvases();
    window.NEON_VFX.registerLayer('sukuna_domain_vfx', 30, drawSukunaLayer2D);
  }

  function showOverlay() {
    ensureLayer();
    active = true;
    slashes2D.length = 0;
    invertFrames = 0;
    kanjiAlpha = 0;
    vignetteStrength = 0.65;
    darkAuraPhase = 0;
  }

  function hideOverlay() {
    active = false;
    slashes2D.length = 0;
    invertFrames = 0;
    kanjiAlpha = 0;
    vignetteStrength = 0;
    if (window.NEON_VFX) {
      window.NEON_VFX.setScreenAura(null, null, 0);
      window.NEON_VFX.unregisterLayer('sukuna_domain_vfx');
    }
    cleanup3D();
  }

  function triggerImpactFrame(durationSec = 0.12) {
    invertFrames = Math.max(invertFrames, durationSec);
    if (window.NEON_VFX) {
      window.NEON_VFX.triggerFlash('#ff003c', 0.42, 6.5);
      window.NEON_VFX.triggerDistortion(1.15, 5.5);
      window.NEON_VFX.addShake(16);
    }
    if (typeof shakeTimer !== 'undefined') shakeTimer = Math.max(shakeTimer, 0.38);
  }

  function setKanjiAlpha(a) {
    kanjiAlpha = Math.max(0, Math.min(1, a));
  }

  function setVignette(v) {
    vignetteStrength = Math.max(0, Math.min(1, v));
  }

  // Corte 3D tridimensional con doble paleta neón carmesí (#ff003c) y violeta (#b5179e)
  function spawnSlash3D(centerPos, radiusSpread = 16, scaleMult = 1.0) {
    const g = new THREE.Group();
    const len = (6.0 + Math.random() * 12.5) * scaleMult;
    const thick = (0.15 + Math.random() * 0.25) * scaleMult;
    const isViolet = Math.random() < 0.38;

    const core = new THREE.Mesh(
      new THREE.PlaneGeometry(len, thick),
      new THREE.MeshBasicMaterial({
        color: 0xfff0f5,
        transparent: true,
        opacity: 0.98,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(len * 1.22, thick * 4.2),
      new THREE.MeshBasicMaterial({
        color: isViolet ? 0xb5179e : 0xff003c,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const outerViolet = new THREE.Mesh(
      new THREE.PlaneGeometry(len * 1.32, thick * 6.0),
      new THREE.MeshBasicMaterial({
        color: isViolet ? 0x7209b7 : 0x590d22,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    outerViolet.position.z = -0.02;

    g.add(outerViolet, glow, core);

    const ang = Math.random() * Math.PI * 2;
    const dist = 1.2 + Math.random() * radiusSpread;
    g.position.set(
      centerPos.x + Math.cos(ang) * dist,
      centerPos.y + 0.6 + Math.random() * 7.8,
      centerPos.z + Math.sin(ang) * dist
    );
    g.rotation.set(
      (Math.random() - 0.5) * Math.PI,
      Math.random() * Math.PI * 2,
      (Math.random() - 0.5) * Math.PI
    );

    scene.add(g);
    const maxLife = 0.24 + Math.random() * 0.22;
    slashes3D.push({
      group: g,
      coreMat: core.material,
      glowMat: glow.material,
      outerMat: outerViolet.material,
      life: maxLife,
      maxLife,
      vel: new THREE.Vector3((Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 3.5, (Math.random() - 0.5) * 4.5)
    });

    // Proyectar chispas carmesí/violeta en el Canvas 2D Neón si el corte está en pantalla
    if (window.NEON_VFX && Math.random() < 0.55) {
      const sc = window.NEON_VFX.project3DToScreen(g.position);
      if (sc.visible) {
        window.NEON_VFX.spawnBurst(sc.x, sc.y, 4, 'sukuna', 120, 420, 18, 0.34, true);
      }
    }
  }

  // Corte 2D neón curvo (carmesí + violeta) + chispas + distorsión de impacto
  function spawnSlash2D(isBig = false) {
    if (!window.NEON_VFX) return;
    const { width: w, height: h } = window.NEON_VFX.getSize();
    const cx = w * (0.14 + Math.random() * 0.72);
    const cy = h * (0.14 + Math.random() * 0.72);
    const angle = (Math.random() - 0.5) * Math.PI;
    const len = (isBig ? 1.05 : 0.45 + Math.random() * 0.52) * Math.hypot(w, h);
    const curveOffset = (Math.random() - 0.5) * (isBig ? 140 : 75);

    const x1 = cx - Math.cos(angle) * len * 0.5;
    const y1 = cy - Math.sin(angle) * len * 0.5;
    const x2 = cx + Math.cos(angle) * len * 0.5;
    const y2 = cy + Math.sin(angle) * len * 0.5;
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);

    slashes2D.push({
      x1, y1, x2, y2,
      mx: cx + nx * curveOffset,
      my: cy + ny * curveOffset,
      width: isBig ? 11 : 3.2 + Math.random() * 4.8,
      life: isBig ? 0.34 : 0.20 + Math.random() * 0.14,
      maxLife: isBig ? 0.34 : 0.28,
      isViolet: Math.random() < 0.42
    });

    // Chispas en el centro y extremos del corte usando el pool (sin alocar objetos)
    window.NEON_VFX.spawnBurst(cx, cy, isBig ? 14 : 5, 'sukuna', 160, 560, isBig ? 26 : 16, 0.38, true);

    if (isBig) {
      window.NEON_VFX.triggerDistortion(0.85, 6.0);
      window.NEON_VFX.triggerFlash('#ff003c', 0.28, 7.0);
      window.NEON_VFX.addShake(14);
    } else {
      window.NEON_VFX.addShake(4.5);
    }
  }

  // Cenizas malditas 3D + partículas neón ascendentes en el borde
  function spawnCursedEmbers(centerPos, count = 6) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11 + Math.random() * 0.14, 0),
        new THREE.MeshBasicMaterial({
          color: Math.random() > 0.38 ? 0xff003c : 0xb5179e,
          transparent: true,
          opacity: 0.92
        })
      );
      const a = Math.random() * Math.PI * 2;
      const r = 1 + Math.random() * 22;
      m.position.set(centerPos.x + Math.cos(a) * r, centerPos.y + 0.2, centerPos.z + Math.sin(a) * r);
      scene.add(m);
      embers3D.push({
        mesh: m,
        vy: 2.0 + Math.random() * 4.5,
        vx: (Math.random() - 0.5) * 2.4,
        vz: (Math.random() - 0.5) * 2.4,
        life: 1.0 + Math.random() * 0.8,
        maxLife: 1.8
      });
    }

    if (window.NEON_VFX && Math.random() < 0.6) {
      const { width: w, height: h } = window.NEON_VFX.getSize();
      window.NEON_VFX.spawnParticle(
        Math.random() * w,
        h + 10,
        (Math.random() - 0.5) * 55,
        -110 - Math.random() * 190,
        {
          size: 16 + Math.random() * 18,
          endSize: 2,
          life: 1.1,
          drag: 0.99,
          spriteKey: Math.random() > 0.45 ? 'crimson' : 'violet'
        }
      );
    }
  }

  // Dibuja la capa 2D completa dentro de NEON_VFX
  function drawSukunaLayer2D(ctx, w, h, dt) {
    if (!active) return;
    darkAuraPhase += dt * 4.2;

    // 1. Aura oscura pulsante carmesí + violeta durante los ~9 segundos del dominio
    const pulse = 0.65 + Math.sin(darkAuraPhase) * 0.35;
    const rad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.18, w * 0.5, h * 0.5, Math.max(w, h) * 0.74);
    rad.addColorStop(0, 'rgba(0,0,0,0)');
    rad.addColorStop(0.58, `rgba(60, 9, 108, ${0.32 * vignetteStrength * pulse})`);
    rad.addColorStop(0.84, `rgba(145, 0, 40, ${0.58 * vignetteStrength})`);
    rad.addColorStop(1, `rgba(12, 0, 14, ${0.86 * vignetteStrength})`);
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    // Halo oscuro/neón pulsante proyectado alrededor del jugador en pantalla
    if (typeof player !== 'undefined' && player && player.pos) {
      const pScr = window.NEON_VFX.project3DToScreen(player.pos.clone().add(new THREE.Vector3(0, 1.3, 0)));
      if (pScr.visible) {
        const auraR = (95 + Math.sin(darkAuraPhase * 1.8) * 26) * Math.max(0.5, vignetteStrength);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const ag = ctx.createRadialGradient(pScr.x, pScr.y, auraR * 0.15, pScr.x, pScr.y, auraR);
        ag.addColorStop(0, 'rgba(181, 23, 158, 0.25)');
        ag.addColorStop(0.55, 'rgba(255, 0, 60, 0.32)');
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(pScr.x, pScr.y, auraR, 0, Math.PI * 2);
        ctx.fill();

        // Pequeños arcos malditos carmesí/violeta rodeando la silueta
        if (Math.random() < 0.35) {
          const a0 = Math.random() * Math.PI * 2;
          const a1 = a0 + 0.8 + Math.random() * 1.2;
          window.NEON_VFX.drawLightning(
            ctx,
            pScr.x + Math.cos(a0) * auraR * 0.55,
            pScr.y + Math.sin(a0) * auraR * 0.55,
            pScr.x + Math.cos(a1) * auraR * 0.72,
            pScr.y + Math.sin(a1) * auraR * 0.72,
            '#fff0f5',
            Math.random() > 0.5 ? '#ff003c' : '#b5179e',
            2.2,
            14,
            5
          );
        }
        ctx.restore();
      }
    }

    // 2. Impact Frame estilo Jujutsu Kaisen (blanco/negro + carmesí + violeta)
    if (invertFrames > 0) {
      invertFrames -= dt;
      const even = Math.floor(invertFrames * 60) % 2 === 0;
      ctx.fillStyle = even ? 'rgba(255,245,250,0.86)' : 'rgba(10,0,16,0.92)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = even ? '#140018' : '#ff003c';
      ctx.lineWidth = 4;
      for (let k = 0; k < 24; k++) {
        const ang = (k / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + Math.cos(ang) * 85, h * 0.5 + Math.sin(ang) * 85);
        ctx.lineTo(w * 0.5 + Math.cos(ang) * Math.max(w, h), h * 0.5 + Math.sin(ang) * Math.max(w, h));
        ctx.stroke();
      }
    }

    // 3. Trazos de corte 2D curvos en neón carmesí y violeta con brillo aditivo
    if (slashes2D.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = slashes2D.length - 1; i >= 0; i--) {
        const s = slashes2D[i];
        s.life -= dt;
        if (s.life <= 0) { slashes2D.splice(i, 1); continue; }
        const p = s.life / s.maxLife;

        // Aura externa violeta/carmesí amplia
        ctx.globalAlpha = p * 0.55;
        ctx.strokeStyle = s.isViolet ? '#b5179e' : '#ff003c';
        ctx.lineWidth = s.width * 5.2 * p;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.quadraticCurveTo(s.mx, s.my, s.x2, s.y2);
        ctx.stroke();

        // Doble línea neón complementaria (carmesí <-> violeta)
        ctx.globalAlpha = p * 0.85;
        ctx.strokeStyle = s.isViolet ? '#ff003c' : '#9d4edd';
        ctx.lineWidth = s.width * 2.4 * p;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.quadraticCurveTo(s.mx, s.my, s.x2, s.y2);
        ctx.stroke();

        // Filo blanco incandescente
        ctx.globalAlpha = p;
        ctx.strokeStyle = '#fff0f5';
        ctx.lineWidth = Math.max(1.2, s.width * 0.9 * p);
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.quadraticCurveTo(s.mx, s.my, s.x2, s.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Caligrafía Kanji gigante de Expansión de Dominio
    if (kanjiAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = kanjiAlpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const mainSize = Math.min(72, Math.max(36, w * 0.055));
      ctx.font = `900 ${mainSize}px serif`;
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#140018';
      ctx.strokeText('領域展開・伏魔御廚子', w * 0.5, h * 0.22);
      ctx.fillStyle = '#fff0f5';
      ctx.fillText('領域展開・伏魔御廚子', w * 0.5, h * 0.22);

      ctx.font = `900 ${Math.round(mainSize * 0.34)}px 'Fredoka', sans-serif`;
      ctx.strokeText('EXTENSIÓN DE DOMINIO: RELICARIO MALDITO', w * 0.5, h * 0.22 + mainSize * 0.78);
      ctx.fillStyle = '#ff003c';
      ctx.fillText('EXTENSIÓN DE DOMINIO: RELICARIO MALDITO', w * 0.5, h * 0.22 + mainSize * 0.78);
      ctx.restore();
    }
  }

  function update(dt) {
    // 1. Actualizar cortes 3D
    for (let i = slashes3D.length - 1; i >= 0; i--) {
      const s = slashes3D[i];
      s.life -= dt;
      if (s.life <= 0) {
        scene.remove(s.group);
        slashes3D.splice(i, 1);
        continue;
      }
      const p = s.life / s.maxLife;
      const stretch = 1.0 + (1.0 - p) * 1.5;
      s.group.scale.set(stretch, Math.max(0.06, p * 1.2), 1);
      s.group.position.addScaledVector(s.vel, dt);
      s.coreMat.opacity = p;
      s.glowMat.opacity = p * 0.85;
      s.outerMat.opacity = p * 0.5;
    }

    // 2. Actualizar cenizas 3D
    for (let i = embers3D.length - 1; i >= 0; i--) {
      const e = embers3D[i];
      e.life -= dt;
      if (e.life <= 0) {
        scene.remove(e.mesh);
        embers3D.splice(i, 1);
        continue;
      }
      e.mesh.position.x += e.vx * dt;
      e.mesh.position.y += e.vy * dt;
      e.mesh.position.z += e.vz * dt;
      e.mesh.rotation.y += dt * 4.5;
      e.mesh.material.opacity = Math.min(1, e.life / e.maxLife);
    }

    // Si NEON_VFX no está corriendo desde el loop aún, renderizar un pase aquí durante la cinemática
    if (window.NEON_VFX && !window._neonMasterLoopHooked) {
      window.NEON_VFX.updateAndRender(dt);
    }
  }

  function cleanup3D() {
    slashes3D.forEach(s => scene.remove(s.group));
    slashes3D.length = 0;
    embers3D.forEach(e => scene.remove(e.mesh));
    embers3D.length = 0;
  }

  return {
    showOverlay,
    hideOverlay,
    triggerImpactFrame,
    setKanjiAlpha,
    setVignette,
    spawnSlash3D,
    spawnSlash2D,
    spawnCursedEmbers,
    update,
    cleanup3D
  };
})();