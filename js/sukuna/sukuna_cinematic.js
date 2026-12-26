// =================================================================================================
// CBTIS 011 — MÓDULO SUKUNA [4/5]: SELLO ENMATEN + CINEMÁTICA 18 SEGUNDOS (js/sukuna/sukuna_cinematic.js)
// Duración: 18.0s | Luna de Sangre + Relámpagos Malditos + Telaraña Cleave + Vórtice Final.
// =================================================================================================
window.SUKUNA_CINE = (() => {
  const TOTAL_DURATION = 18.0;

  const runtime = {
    active: false,
    savedWorld: null,
    domainObj: null,
    sealGroup: null,
    markingsGroup: null,
    forwardDir: new THREE.Vector3(0, 0, 1),
    originPos: new THREE.Vector3(),
    damageWavesDone: 0,
    slashAccum: 0,
    boltCD: 0,
    hadBat: false,
    hadGun: false
  };

  function buildHandSealMesh() {
    const g = new THREE.Group();
    const skinHex = (typeof SQUAD !== 'undefined' && SQUAD[state.charId]) ? SQUAD[state.charId].skinColor : '#dfab87';
    const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.65 });
    const markMat = new THREE.MeshBasicMaterial({ color: 0x090002 });
    const auraMat = new THREE.MeshBasicMaterial({ color: 0xff003c, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const violetMat = new THREE.MeshBasicMaterial({ color: 0xb5179e, transparent: true, opacity: 0.85, side: THREE.DoubleSide });

    [-0.075, 0.075].forEach(side => {
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.16), skinMat);
      palm.position.set(side, 0, 0); palm.rotation.z = side < 0 ? -0.15 : 0.15; g.add(palm);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 14), markMat);
      band.position.set(side * 1.4, -0.12, -0.02); band.rotation.x = Math.PI / 2; g.add(band);
      const midFinger = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 8), skinMat);
      midFinger.position.set(side * 0.42, 0.19, 0.02); midFinger.rotation.z = side < 0 ? -0.14 : 0.14; g.add(midFinger);
      const curled = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 6, 10, Math.PI * 1.3), skinMat);
      curled.position.set(side * 1.15, 0.07, 0.05); curled.rotation.y = side < 0 ? 0.5 : -0.5; g.add(curled);
    });

    const sigil = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 28), auraMat); sigil.position.set(0, 0.08, 0.05); g.add(sigil);
    const sigilInner = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 6, 24), violetMat); sigilInner.position.set(0, 0.08, 0.06); g.add(sigilInner);
    const glow = new THREE.PointLight(0xff003c, 4.5, 9.0); glow.position.set(0, 0.1, 0.2); g.add(glow);
    g.userData = { sigil, sigilInner };
    return g;
  }

  function buildCursedAuraOnHead() {
    const g = new THREE.Group();
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff003c });
    [-0.12, 0.12].forEach(ex => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), eyeMat); e.position.set(ex, 0.02, 0.31); g.add(e); });
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 6, 24), new THREE.MeshBasicMaterial({ color: 0xb5179e, transparent: true, opacity: 0.85 }));
    crown.rotation.x = Math.PI / 2; crown.position.set(0, 0.42, 0); g.add(crown);
    return g;
  }

  function startDomainSequence(onFinishCallback) {
    if (typeof window.purgeAllCinematicFX === 'function') window.purgeAllCinematicFX();
    else cleanupDomain();

    runtime.active = true;
    runtime.damageWavesDone = 0;
    runtime.slashAccum = 0;
    runtime.boltCD = 0.4;
    runtime.originPos.copy(player.pos);
    runtime.forwardDir.set(Math.sin(player.rotY), 0, Math.cos(player.rotY)).normalize();

    runtime.savedWorld = window.SUKUNA_SHRINE.captureAndBlackoutWorld();
    runtime.domainObj = window.SUKUNA_SHRINE.createDomainSceneObjects(runtime.originPos, runtime.forwardDir);
    scene.add(runtime.domainObj.root);

    if (player.mesh) {
      runtime.hadBat = !!(player.mesh.batMesh && player.mesh.batMesh.visible);
      runtime.hadGun = !!(player.mesh.gunMesh && player.mesh.gunMesh.visible);
      if (player.mesh.batMesh) player.mesh.batMesh.visible = false;
      if (player.mesh.gunMesh) player.mesh.gunMesh.visible = false;

      runtime.sealGroup = buildHandSealMesh();
      runtime.sealGroup.position.set(0, 0.56, 0.48);
      player.mesh.upper.add(runtime.sealGroup);

      runtime.markingsGroup = buildCursedAuraOnHead();
      player.mesh.headG.add(runtime.markingsGroup);
    }

    window.SUKUNA_SLASHES.showOverlay();
    window.SUKUNA_AUDIO.playBlackoutDrop();
    window.SUKUNA_AUDIO.startCursedDrone();

    const finishAll = () => {
      cleanupDomain();
      if (typeof onFinishCallback === 'function') onFinishCallback();
    };

    if (typeof startCinematic === 'function') {
      startCinematic('sukuna_domain', TOTAL_DURATION, '⛩️ EXTENSIÓN DE DOMINIO: RELICARIO MALDITO', finishAll, 'TÉCNICA SUPREMA • 18 SEGUNDOS');
    } else {
      if (window.SUKUNA_SYS) for (let w = 1; w <= 4; w++) window.SUKUNA_SYS.applyWaveDamage(w);
      finishAll();
    }
  }

  function cleanupDomain() {
    runtime.active = false;
    window.SUKUNA_AUDIO.stopCursedDrone();
    window.SUKUNA_SLASHES.hideOverlay();
    if (window.SUKUNA_SHRINE && window.SUKUNA_SHRINE.cleanupDomainFX) window.SUKUNA_SHRINE.cleanupDomainFX();

    if (runtime.domainObj && runtime.domainObj.root) {
      scene.remove(runtime.domainObj.root);
      runtime.domainObj = null;
    }
    if (runtime.savedWorld) {
      window.SUKUNA_SHRINE.restoreWorld(runtime.savedWorld);
      runtime.savedWorld = null;
    }
    if (typeof player !== 'undefined' && player && player.mesh) {
      if (runtime.sealGroup) { player.mesh.upper.remove(runtime.sealGroup); runtime.sealGroup = null; }
      if (runtime.markingsGroup) { player.mesh.headG.remove(runtime.markingsGroup); runtime.markingsGroup = null; }
      player.mesh.leftArm.rotation.set(0, 0, 0);
      player.mesh.rightArm.rotation.set(0, 0, 0);
      player.mesh.upper.rotation.set(0, 0, 0);
      player.mesh.headG.rotation.set(0, 0, 0);
      if (player.mesh.batMesh) player.mesh.batMesh.visible = runtime.hadBat;
      if (player.mesh.gunMesh) player.mesh.gunMesh.visible = runtime.hadGun;
    }
  }

  function tickCinematic(rawDt) {
    const dt = Math.min(0.05, Math.max(0.0001, rawDt));
    cine.t += dt;
    if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
    window.SUKUNA_SLASHES.update(dt);
    window.SUKUNA_SHRINE.updateDomainFX(runtime.domainObj, dt, cine.t, runtime.originPos);

    const t = cine.t;
    const px = runtime.originPos.x, py = runtime.originPos.y, pz = runtime.originPos.z;
    const fwd = runtime.forwardDir;
    const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
    const charProf = (typeof SQUAD !== 'undefined' && SQUAD[state.charId]) ? SQUAD[state.charId] : null;
    const charName = charProf ? charProf.name : 'Jugador';

    if (runtime.domainObj) {
      runtime.domainObj.coreOrb.rotation.y += dt * 4.5;
      runtime.domainObj.coreOrb.rotation.x += dt * 2.8;
      runtime.domainObj.coreLight.intensity = 9.5 + Math.sin(t * 15) * 3.8;
      runtime.domainObj.rippleRings.forEach((r, idx) => {
        const s = 0.85 + ((t * 0.55 + idx * 0.2) % 1.0) * 2.2;
        r.scale.setScalar(s);
        r.material.opacity = Math.max(0, 0.62 * (1 - ((s - 0.85) / 2.2)));
      });
    }
    if (runtime.sealGroup) {
      runtime.sealGroup.userData.sigil.rotation.z += dt * 5.8;
      runtime.sealGroup.userData.sigilInner.rotation.z -= dt * 8.4;
      runtime.sealGroup.scale.setScalar(1.0 + Math.sin(t * 20) * 0.08);
    }

    if (player.mesh) {
      player.mesh.root.rotation.y = player.rotY;
      const sealBlend = Math.min(1, t / 0.85);
      player.mesh.upper.rotation.x = 0.08 * sealBlend;
      player.mesh.headG.rotation.x = -0.10 * sealBlend;
      player.mesh.leftArm.rotation.set(-1.32 * sealBlend, 0.28 * sealBlend, 0.62 * sealBlend);
      player.mesh.rightArm.rotation.set(-1.32 * sealBlend, -0.28 * sealBlend, -0.62 * sealBlend);
    }

    // ==================== FASE 1 (0.0s - 3.2s): OSCURIDAD TOTAL + SELLO ENMATEN ====================
    if (t < 3.2) {
      const k = cineEase(t / 3.2);
      window.SUKUNA_SLASHES.setVignette(0.5 + k * 0.45);
      window.SUKUNA_SLASHES.setKanjiAlpha(0);

      cineCue('sk_voice1', 0.25, () => { window.SUKUNA_AUDIO.speakSukuna('Extensión de Dominio...', 0.34, 0.68); });
      if (Math.random() < 0.72) window.SUKUNA_SLASHES.spawnCursedEmbers(runtime.originPos, 3);

      const camPos = runtime.originPos.clone().addScaledVector(fwd, cineLerp(4.8, 2.35, k)).addScaledVector(right, cineLerp(1.9, 0.45, k)).add(new THREE.Vector3(0, cineLerp(1.85, 1.38, k), 0));
      const lookPos = runtime.originPos.clone().addScaledVector(fwd, 0.38).add(new THREE.Vector3(0, 1.32, 0));
      cineSetCam(camPos.x, camPos.y, camPos.z, lookPos.x, lookPos.y, lookPos.z, cineLerp(46, 31, k), -0.04);
      setCineSubtitle(t < 1.6 ? "🖤 Todo el campus se sumerge en oscuridad absoluta... ¡Juntas las manos formando el sello Enmaten!" : "⛩️ \"Extensión de Dominio...\"", `${charName} (Rey de las Maldiciones)`, charProf);
    }

    // ==================== FASE 2 (3.2s - 7.0s): EMERGE EL RELICARIO + LUNA DE SANGRE ====================
    else if (t < 7.0) {
      const k = cineEase((t - 3.2) / 3.8);
      window.SUKUNA_SLASHES.setVignette(0.95);
      window.SUKUNA_SLASHES.setKanjiAlpha(Math.sin(k * Math.PI));

      cineCue('sk_shrine_rise', 3.24, () => {
        window.SUKUNA_AUDIO.playShrineBell();
        window.SUKUNA_AUDIO.speakSukuna('¡Relicario Maldito!', 0.28, 0.65);
        window.SUKUNA_SLASHES.triggerImpactFrame(0.15);
        if (runtime.domainObj) window.SUKUNA_SHRINE.spawnCursedLightning3D(runtime.domainObj.shrine.position, false);
        shakeTimer = 2.6;
        if (typeof spawnCineRing === 'function') spawnCineRing(px, py + 0.4, pz, 0xff003c, 34, 28);
      });

      runtime.boltCD -= dt;
      if (runtime.boltCD <= 0 && runtime.domainObj) {
        runtime.boltCD = 0.72;
        const off = new THREE.Vector3((Math.random() - 0.5) * 20, 0, (Math.random() - 0.5) * 20);
        window.SUKUNA_SHRINE.spawnCursedLightning3D(runtime.domainObj.shrine.position.clone().add(off), Math.random() > 0.5);
      }

      if (runtime.domainObj) {
        runtime.domainObj.shrine.position.y = cineLerp(runtime.domainObj.shrineStartY, runtime.domainObj.shrineTargetY, k);
        runtime.domainObj.eclipseGroup.position.y = cineLerp(py + 6, runtime.domainObj.eclipseTargetY, k);
      }
      window.SUKUNA_SLASHES.spawnCursedEmbers(runtime.originPos, 4);

      const camPos = runtime.originPos.clone().addScaledVector(fwd, cineLerp(4.2, 16.5, k)).addScaledVector(right, cineLerp(0.8, 5.2, k)).add(new THREE.Vector3(0, cineLerp(1.5, 5.6, k), 0));
      const lookPos = runtime.originPos.clone().addScaledVector(fwd, -8.5).add(new THREE.Vector3(0, cineLerp(2.4, 8.6, k), 0));
      cineSetCam(camPos.x, camPos.y, camPos.z, lookPos.x, lookPos.y, lookPos.z, cineLerp(48, 68, k), 0.05);
      setCineSubtitle("⛩️🩸 ¡¡¡RELICARIO MALDITO!!! La Luna de Sangre y el templo de bocas y cuernos rasgan el cielo.", `${charName} • DOMINIO ACTIVO`, charProf);
    }

    // ==================== FASE 3 (7.0s - 15.2s): 8.2 SEGUNDOS DE TORMENTA DE CORTES + TELARAÑA CLEAVE ====================
    else if (t < 15.2) {
      const k = (t - 7.0) / 8.2;
      window.SUKUNA_SLASHES.setKanjiAlpha(0);
      window.SUKUNA_SLASHES.setVignette(1.0);
      if (runtime.domainObj) runtime.domainObj.shrine.position.y = runtime.domainObj.shrineTargetY;

      cineCue('sk_barrage_1', 7.02, () => { window.SUKUNA_AUDIO.playSlashBarrage(24, 120); shakeTimer = 3.2; });
      cineCue('sk_barrage_2', 10.2, () => { window.SUKUNA_AUDIO.playSlashBarrage(24, 115); window.SUKUNA_AUDIO.speakSukuna('¡Cortar y desmantelar!', 0.30, 0.76); shakeTimer = 3.2; });
      cineCue('sk_barrage_3', 13.0, () => { window.SUKUNA_AUDIO.playSlashBarrage(20, 105); shakeTimer = 2.4; });

      runtime.boltCD -= dt;
      if (runtime.boltCD <= 0) {
        runtime.boltCD = 0.55;
        const a = Math.random() * Math.PI * 2;
        window.SUKUNA_SHRINE.spawnCursedLightning3D(new THREE.Vector3(px + Math.cos(a) * 14, py, pz + Math.sin(a) * 14), Math.random() > 0.45);
      }

      runtime.slashAccum += dt;
      while (runtime.slashAccum >= 0.036) {
        runtime.slashAccum -= 0.036;
        window.SUKUNA_SLASHES.spawnSlash3D(runtime.originPos, 24, 1.24);
        window.SUKUNA_SLASHES.spawnSlash3D(runtime.originPos.clone().addScaledVector(fwd, 12), 19, 1.42);
        if (Math.random() < 0.52) window.SUKUNA_SLASHES.spawnSlash2D(false);
      }
      window.SUKUNA_SLASHES.spawnCursedEmbers(runtime.originPos, 5);

      const waveIdx = Math.min(4, Math.floor(k * 4) + 1);
      if (waveIdx > runtime.damageWavesDone) {
        runtime.damageWavesDone = waveIdx;
        window.SUKUNA_SHRINE.spawnCleaveWeb3D(runtime.originPos, 22);
        window.SUKUNA_SLASHES.spawnSlash2D(true);
        window.SUKUNA_SLASHES.triggerImpactFrame(waveIdx === 4 ? 0.14 : 0.09);
        if (window.SUKUNA_SYS) window.SUKUNA_SYS.applyWaveDamage(waveIdx);
      }

      cineOrbitCam(px, py + 2.2, pz, cineLerp(17, 25.5, k), player.rotY - 0.6, player.rotY + 5.2, 4.8, 11.8, k, 68, -0.07);
      setCineSubtitle("⚔️🟣 ¡CORTAR Y DESMANTELAR! Telarañas Cleave, relámpagos carmesí y cortes neón destrozan todo.", `${charName} • CORTES INFINITOS (${Math.ceil(15.2 - t)}s)`, charProf);
    }

    // ==================== FASE 4 (15.2s - 18.0s): VÓRTICE FINAL Y FRACTURA DEL DOMINIO ====================
    else {
      const k = cineEase((t - 15.2) / 2.8);
      window.SUKUNA_SLASHES.setVignette(1.0 - k);

      cineCue('sk_finisher', 15.22, () => {
        if (runtime.domainObj && runtime.domainObj.vortexGroup) runtime.domainObj.vortexGroup.visible = true;
        window.SUKUNA_SHRINE.spawnCleaveWeb3D(runtime.originPos, 28);
        window.SUKUNA_SLASHES.triggerImpactFrame(0.18);
        window.SUKUNA_SLASHES.spawnSlash2D(true);
        window.SUKUNA_SLASHES.spawnSlash2D(true);
        window.SUKUNA_SLASHES.spawnSlash2D(true);
        window.SUKUNA_AUDIO.playSlashCut(1.5);
        window.SUKUNA_AUDIO.playBlackoutDrop();
        shakeTimer = 1.6;
      });

      if (runtime.domainObj) {
        runtime.domainObj.shrine.position.y = cineLerp(runtime.domainObj.shrineTargetY, runtime.domainObj.shrineStartY * 0.72, k);
        if (runtime.domainObj.vortexGroup) runtime.domainObj.vortexGroup.scale.setScalar(1 + k * 1.4);
      }

      const camPos = runtime.originPos.clone().addScaledVector(fwd, cineLerp(18, 9, k)).add(new THREE.Vector3(0, cineLerp(6.8, 3.2, k), 0));
      cineSetCam(camPos.x, camPos.y, camPos.z, px, py + 1.8, pz, cineLerp(66, 54, k), 0);
      setCineSubtitle("🩸 El vórtice maldito se quiebra en cenizas... Silencio absoluto en el CBTIS 011.", "Dominio Finalizado", charProf);
    }

    if (cine.t >= cine.dur) endCinematic();
  }

  // Failsafe en endCinematic() para garantizar limpieza si se salta o interrumpe Sukuna
  window.addEventListener('load', () => {
    setTimeout(() => {
      if (typeof window.endCinematic === 'function' && !window.endCinematic._sukunaEndWrapped) {
        const prevEnd = window.endCinematic;
        window.endCinematic = function () {
          if (typeof cine !== 'undefined' && cine && cine.active && cine.type === 'sukuna_domain') cleanupDomain();
          return prevEnd.apply(this, arguments);
        };
        window.endCinematic._sukunaEndWrapped = true;
      }
    }, 1500);
  });

  return {
    TOTAL_DURATION,
    startDomainSequence,
    tickCinematic,
    cleanupDomain,
    isActive: () => runtime.active
  };
})();