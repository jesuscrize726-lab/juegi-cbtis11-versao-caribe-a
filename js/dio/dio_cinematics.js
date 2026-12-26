// =================================================================================================
// CBTIS 011 — JEFE FINAL DIO [5/6]: 5 CINEMÁTICAS ÉPICAS JOJO (js/dio/dio_cinematics.js)
// =================================================================================================
window.DIO_CINE = (() => {
  const DIO_PROFILE = {
    name: 'DIO',
    skinColor: '#f4dcc4',
    hairColor: '#ffe066',
    hoodieColor: '#f59f00',
    hasHoodie: true,
    isBully: true,
    bgTop: '#3c096c',
    bgBot: '#10002b'
  };

  let tempGroup = null;
  let cineRoller = null;
  let cineKnives = [];
  let savedSky = null;
  let activeOrigin = new THREE.Vector3();

  function makeTempGroup() {
    cleanupCineProps();
    tempGroup = new THREE.Group();
    scene.add(tempGroup);
    return tempGroup;
  }

  function cleanupCineProps() {
    if (tempGroup) {
      scene.remove(tempGroup);
      tempGroup.traverse(n => {
        if (n.geometry && n.geometry.dispose) n.geometry.dispose();
        if (n.material && !n.material.map && n.material.dispose) n.material.dispose();
      });
      tempGroup = null;
    }
    cineRoller = null;
    cineKnives = [];
    window.DIO_AUDIO.stopClockTick();
    window.DIO_VFX.exitTimeStopVisuals();
    if (savedSky) {
      scene.background = savedSky.bg;
      scene.fog = savedSky.fog;
      savedSky = null;
    }
  }

  function setCairoNightSky() {
    if (!savedSky) {
      savedSky = {
        bg: scene.background ? scene.background.clone() : null,
        fog: scene.fog
      };
    }
    scene.background = new THREE.Color(0x0b0518);
    scene.fog = new THREE.FogExp2(0x160928, 0.011);
  }

  // ==================== LANZADORES DE LAS 5 CINEMÁTICAS ====================
  function playIntro(onDone) {
    activeOrigin.copy(window.DIO_AI.dioBoss.pos);
    setCairoNightSky();
    window.DIO_VFX.setMenacing(0.95);
    window.DIO_AUDIO.playMenacingChord();
    startCinematic('dio_intro', 7.4, '⏳ JEFE FINAL: DIO — EL REY DEL TIEMPO', () => {
      cleanupCineProps();
      if (onDone) onDone();
    }, 'STARDUST CRUSADERS • CBTIS 011');
  }

  function playTimeStopCinematic(onDone) {
    activeOrigin.copy(window.DIO_AI.dioBoss.pos);
    makeTempGroup();
    startCinematic('dio_timestop_cine', 6.2, '⏱️ ¡ZA WARUDO! ¡TOKI WO TOMARE!', () => {
      cleanupCineProps();
      if (onDone) onDone();
    }, 'FASE 2 • DOMINIO DEL TIEMPO');
  }

  function playRoadRollerCinematic(onDone) {
    activeOrigin.copy(player.pos);
    const tg = makeTempGroup();
    cineRoller = window.DIO_MODELS.buildRoadRollerMesh();
    cineRoller.position.set(activeOrigin.x, 38, activeOrigin.z);
    tg.add(cineRoller);
    startCinematic('dio_roadroller', 7.4, '🚜💥 ¡¡¡ROADA ROLLA DA!!!', () => {
      cleanupCineProps();
      if (onDone) onDone();
    }, 'FASE 3 • APLANADORA DEL DESTINO');
  }

  function playHighDioTransform(onDone) {
    activeOrigin.copy(window.DIO_AI.dioBoss.pos);
    setCairoNightSky();
    startCinematic('dio_high_transform', 5.6, '🩸⚡ ¡HIGH DIO! ¡SAIKOU NI HIGH!', () => {
      cleanupCineProps();
      if (onDone) onDone();
    }, 'FASE FINAL • MÁXIMO ÉXTASIS');
  }

  function playDefeat(onDone) {
    activeOrigin.copy(window.DIO_AI.dioBoss.pos);
    makeTempGroup();
    startCinematic('dio_defeat', 8.0, '🌅 ¡EL FIN DE DIO! AMANECER EN EL CBTIS 011', () => {
      cleanupCineProps();
      if (onDone) onDone();
    }, 'JEFE FINAL DERROTADO');
  }

  // ==================== DIRECTOR CUADRO A CUADRO ====================
  function tickCinematic(dt) {
    cine.t += dt;
    if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
    window.DIO_VFX.update(dt);

    const t = cine.t;
    const db = window.DIO_AI.dioBoss;
    const dx = db.pos.x, dz = db.pos.z;
    const px = player.pos.x, pz = player.pos.z;
    const hero = (typeof SQUAD !== 'undefined' && SQUAD[state.charId]) ? SQUAD[state.charId] : { name: 'Héroe' };

    // ---------------------------------------------------------------------------------------------
    // 1) DIO INTRO: "¿OH? ¿TE ACERCAS A MÍ?" + APARICIÓN DE THE WORLD
    // ---------------------------------------------------------------------------------------------
    if (cine.type === 'dio_intro') {
      if (db.mesh) {
        db.mesh.root.position.set(dx, 0, dz);
        db.mesh.root.lookAt(px, 0, pz);
      }

      if (t < 3.6) {
        const k = cineEase(t / 3.6);
        cineCue('dio_in_1', 0.25, () => {
          window.DIO_AUDIO.speakDio('¿Oh? ¿Te acercas a mí? En lugar de huir, vienes directo hacia DIO.', 0.50, 0.90);
          window.DIO_VFX.showJojoBanner('ゴゴゴゴ DIO ゴゴゴゴ', '¿OH? ¿TE ACERCAS A MÍ?', 2.8);
        });
        // Pose icónica arrogante: brazo extendido y torso inclinado atrás
        if (db.mesh) {
          db.mesh.upper.rotation.x = -0.18 * k;
          db.mesh.rightArm.rotation.set(-1.1 * k, 0, 0.45 * k);
          db.mesh.leftArm.rotation.set(-0.3 * k, 0, -0.5 * k);
        }
        cineOrbitCam(dx, 1.5, dz, cineLerp(11.5, 5.2, k), 0.1, 1.75, 2.2, 2.5, k, cineLerp(52, 38, k), -0.05);
        setCineSubtitle("⏳ DIO: '¿Oh? ¿Te acercas a mí? En lugar de huir del CBTIS 011, vienes directo hacia DIO...'", 'DIO (Jefe Final)', DIO_PROFILE);
      } else {
        const k = cineEase((t - 3.6) / 3.8);
        cineCue('dio_in_stand', 3.65, () => {
          if (db.stand) db.stand.root.visible = true;
          window.DIO_AUDIO.playTimeStop();
          window.DIO_AUDIO.speakDio('¡Ven tan cerca como quieras! ¡THE WORLD!', 0.46, 0.96);
          window.DIO_VFX.triggerFlash('#ffd166', 0.28);
          window.DIO_VFX.spawnGoldRing3D(db.pos, 26, 0xffd166, 0.8);
          window.DIO_VFX.showJojoBanner('🌍 THE WORLD', 'EL STAND SUPREMO DEL TIEMPO', 2.4);
          if (typeof shakeTimer !== 'undefined') shakeTimer = 1.1;
        });

        if (db.stand) {
          const back = new THREE.Vector3(dx - px, 0, dz - pz).normalize();
          db.stand.root.position.set(dx + back.x * 1.4, cineLerp(-1.2, 0.65, k), dz + back.z * 1.4);
          db.stand.root.lookAt(px, 0.65, pz);
          db.stand.halo.rotation.z += dt * 5;
          db.stand.leftArm.rotation.set(-0.9, 0, -0.6);
          db.stand.rightArm.rotation.set(-0.9, 0, 0.6);
        }
        cineOrbitCam(dx, 2.0, dz, cineLerp(6.0, 12.5, k), 1.75, 3.6, 2.4, 4.8, k, cineLerp(42, 58, k), 0.04);
        setCineSubtitle(`🔥 ${hero.name}: '¡No puedo darte una paliza sin acercarme!' — ⏳ DIO: '¡Hoho! ¡Entonces acércate todo lo que quieras!'`, 'Duelo Destinado', DIO_PROFILE);
      }
      if (t >= cine.dur) endCinematic();
      return;
    }

    // ---------------------------------------------------------------------------------------------
    // 2) FASE 2: ¡ZA WARUDO! ¡TOKI WO TOMARE! (TIEMPO DETENIDO + ANILLO DE CUCHILLOS)
    // ---------------------------------------------------------------------------------------------
    if (cine.type === 'dio_timestop_cine') {
      if (t < 2.2) {
        const k = cineEase(t / 2.2);
        cineCue('dio_ts_shout', 0.15, () => {
          window.DIO_AUDIO.speakDio('¡ZA WARUDO! ¡TOKI WO TOMARE!', 0.42, 0.90);
          window.DIO_VFX.showJojoBanner('⏱️ ¡ZA WARUDO!', '¡TOKI WO TOMARE!', 2.0);
        });
        cineCue('dio_ts_drop', 1.1, () => {
          window.DIO_AUDIO.playTimeStop();
          window.DIO_AUDIO.startClockTick();
          window.DIO_VFX.enterTimeStopVisuals(db.pos, true);
          if (typeof shakeTimer !== 'undefined') shakeTimer = 0.8;
        });
        if (db.mesh) {
          db.mesh.leftArm.rotation.set(-0.4, 0, -1.45 * k);
          db.mesh.rightArm.rotation.set(-0.4, 0, 1.45 * k);
          db.mesh.upper.rotation.x = -0.22 * k;
        }
        cineOrbitCam(dx, 1.8, dz, cineLerp(8.5, 4.4, k), 0.2, 2.1, 2.0, 2.8, k, cineLerp(52, 34, k), -0.06);
        setCineSubtitle("⏱️ DIO: '¡¡¡ZA WARUDO!!! ¡¡¡DETÉN EL TIEMPO!!!'", 'DIO • Fase 2', DIO_PROFILE);
      } else {
        const k = cineEase((t - 2.2) / 4.0);
        cineCue('dio_ts_knives', 2.4, () => {
          window.DIO_AUDIO.speakDio('Un segundo ha pasado... Dos segundos... ¡Cuchillos de jaque mate!', 0.48, 0.95);
          if (tempGroup) {
            for (let i = 0; i < 14; i++) {
              const ang = (i / 14) * Math.PI * 2;
              const kn = window.DIO_MODELS.buildKnifeMesh();
              kn.position.set(px + Math.sin(ang) * 4.5, 1.4 + (i % 2) * 0.45, pz + Math.cos(ang) * 4.5);
              kn.lookAt(px, 1.4, pz);
              tempGroup.add(kn);
              cineKnives.push(kn);
            }
            window.DIO_AUDIO.playKnifeThrow(true);
          }
        });
        cineCue('dio_ts_resume', 5.3, () => {
          window.DIO_AUDIO.stopClockTick();
          window.DIO_AUDIO.playTimeResume();
          window.DIO_VFX.exitTimeStopVisuals();
          window.DIO_VFX.showJojoBanner('¡TOKI WA UGOKIDASU!', '¡FASE 2 DESATADA!', 1.3);
        });
        cineKnives.forEach(kn => { kn.rotation.z += dt * 3; });
        cineOrbitCam(px, 1.5, pz, 8.8, 0.3, 3.2, 2.8, 4.6, k, 52, 0.05);
        setCineSubtitle("🔪 En el silencio absoluto del tiempo congelado, DIO rodea tu cuerpo con cuchillos dorados...", 'El Mundo Detenido', DIO_PROFILE);
      }
      if (t >= cine.dur) endCinematic();
      return;
    }

    // ---------------------------------------------------------------------------------------------
    // 3) FASE 3: ¡¡¡ROADA ROLLA DA!!! (APLANADORA 3D + PUÑETAZOS MUDA)
    // ---------------------------------------------------------------------------------------------
    if (cine.type === 'dio_roadroller') {
      const rx = activeOrigin.x, rz = activeOrigin.z;

      if (t < 2.8) {
        const k = cineEaseIn(t / 2.8);
        cineCue('dio_rr_start', 0.15, () => {
          window.DIO_AUDIO.playTimeStop();
          window.DIO_VFX.enterTimeStopVisuals(activeOrigin, true);
          window.DIO_AUDIO.speakDio('¡Siete segundos han pasado! ¡¡¡ROADA ROLLA DA!!!', 0.46, 0.98);
          window.DIO_VFX.showJojoBanner('🚜 ¡¡¡ROADA ROLLA DA!!!', '¡APLASTAMIENTO SUPREMO!', 2.4);
        });
        if (cineRoller) {
          cineRoller.position.set(rx, cineLerp(38, 0.2, k), rz);
          cineRoller.rotation.x = cineLerp(0.35, 0, k);
        }
        if (db.mesh) {
          db.mesh.root.position.set(rx, cineLerp(43, 5.1, k), rz);
          db.mesh.leftArm.rotation.x = -2.8;
          db.mesh.rightArm.rotation.x = -2.8;
        }
        cineSetCam(rx + 12, cineLerp(3.0, 8.5, k), rz + 14, rx, cineLerp(18, 3.5, k), rz, 60, -0.06);
        setCineSubtitle("🚜🔥 DIO cae desde el cielo cargando una APLANADORA INDUSTRIAL entera sobre el CBTIS 011!", 'DIO • Fase 3', DIO_PROFILE);
      } else if (t < 5.8) {
        const k = (t - 2.8) / 3.0;
        cineCue('dio_rr_slam', 2.82, () => {
          window.DIO_AUDIO.playRoadRollerImpact(false);
          window.DIO_AUDIO.playMudaBarrage(22, 110);
          window.DIO_AUDIO.speakDio('¡MUDA MUDA MUDA MUDA MUDA! ¡Te aplastaré por completo!', 0.56, 1.25);
          window.DIO_VFX.triggerFlash('#ffc300', 0.26);
          window.DIO_VFX.triggerMudaOverlay(2.8);
          window.DIO_VFX.spawnGoldRing3D(activeOrigin, 26, 0xffc300, 0.8);
          if (typeof shakeTimer !== 'undefined') shakeTimer = 2.8;
        });
        if (cineRoller) cineRoller.position.y = 0.2 + Math.sin(t * 55) * 0.14;
        if (db.mesh) {
          db.mesh.root.position.set(rx, 5.1, rz);
          db.mesh.leftArm.rotation.x = -1.6 + Math.sin(t * 55) * 0.9;
          db.mesh.rightArm.rotation.x = -1.6 - Math.sin(t * 55) * 0.9;
        }
        if (db.stand) {
          db.stand.root.visible = true;
          db.stand.root.position.set(rx, 5.5, rz + 1.2);
          db.stand.leftArm.rotation.x = -1.7 + Math.sin(t * 60) * 0.95;
          db.stand.rightArm.rotation.x = -1.7 - Math.sin(t * 60) * 0.95;
        }
        window.DIO_VFX.spawnMudaFist3D(new THREE.Vector3(rx, 4.4, rz), new THREE.Vector3(0, -1, 0));
        cineOrbitCam(rx, 3.2, rz, 14.5, 0.3, 2.6, 5.5, 8.8, k, 58, 0.07);
        setCineSubtitle("👊💥 ¡MUDA MUDA MUDA MUDA MUDA! ¡DIO y THE WORLD pulverizan la aplanadora sobre el patio!", '¡LLUVIA DE GOLPES!', DIO_PROFILE);
      } else {
        const k = cineEase((t - 5.8) / 1.6);
        cineCue('dio_rr_boom', 5.82, () => {
          window.DIO_VFX.exitTimeStopVisuals();
          window.DIO_AUDIO.playRoadRollerImpact(true);
          window.DIO_VFX.triggerFlash('#ffffff', 0.32);
          window.DIO_VFX.spawnGoldRing3D(activeOrigin, 34, 0xff5400, 0.9);
          if (typeof spawnParticles === 'function') {
            spawnParticles(activeOrigin.clone().add(new THREE.Vector3(0, 2.5, 0)), 45, 0xff9f1c, 18, 14, 1.0, 0.45);
          }
          if (cineRoller) cineRoller.visible = false;
          if (db.mesh) db.mesh.root.position.set(rx + 8, 0, rz + 6);
          db.pos.set(rx + 8, 0, rz + 6);
        });
        cineSetCam(rx + 18, 9, rz + 18, rx, 2.5, rz, cineLerp(62, 52, k), 0);
        setCineSubtitle("💥 ¡SOBREVIVISTE A LA APLANADORA! ¡Ahora DIO desatará Road Rollers en pleno combate!", 'Fase 3 Activa', DIO_PROFILE);
      }
      if (t >= cine.dur) endCinematic();
      return;
    }

    // ---------------------------------------------------------------------------------------------
    // 4) FASE 4: TRANSFORMACIÓN HIGH DIO ("¡SAIKOU NI HIGH!")
    // ---------------------------------------------------------------------------------------------
    if (cine.type === 'dio_high_transform') {
      const k = cineEase(t / cine.dur);
      cineCue('dio_high_1', 0.2, () => {
        window.DIO_AUDIO.playMenacingChord();
        window.DIO_AUDIO.speakDio('¡JAJAJAJA! ¡Este poder encaja a la perfección! ¡ESTOY EN EL MÁXIMO ÉXTASIS!', 0.64, 1.08);
        window.DIO_VFX.showJojoBanner('🩸 ¡SAIKOU NI HIGH!', 'TRANSFORMACIÓN: HIGH DIO', 2.6);
      });
      cineCue('dio_high_burst', 2.4, () => {
        if (db.mesh) db.mesh.setHighMode(true);
        window.DIO_AUDIO.playTimeStop();
        window.DIO_VFX.triggerFlash('#ff0044', 0.35);
        window.DIO_VFX.spawnGoldRing3D(db.pos, 30, 0xff0044, 0.9);
        window.DIO_VFX.setMenacing(1.0);
        if (typeof shakeTimer !== 'undefined') shakeTimer = 1.4;
      });
      if (db.mesh) {
        db.mesh.upper.rotation.x = -0.35 * Math.sin(k * Math.PI);
        db.mesh.leftArm.rotation.set(-2.2 * Math.sin(k * Math.PI), 0, -0.7);
        db.mesh.rightArm.rotation.set(-2.2 * Math.sin(k * Math.PI), 0, 0.7);
      }
      if (typeof spawnParticles === 'function' && Math.random() < 0.75) {
        spawnParticles(db.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 1.2, (Math.random() - 0.5) * 3)), 5, 0xff0044, 8, 9, 0.75, 0.25);
      }
      cineOrbitCam(dx, 1.8, dz, cineLerp(9.0, 5.2, k), 0.2, 3.4, 2.0, 3.8, k, cineLerp(50, 38, k), -0.07);
      setCineSubtitle("🩸⚡ ¡HIGH DIO! Se arranca la chaqueta dorada, su cabello se eriza y el límite de su tiempo detenido se dispara!", 'Fase Final (25% HP)', DIO_PROFILE);
      if (t >= cine.dur) endCinematic();
      return;
    }

    // ---------------------------------------------------------------------------------------------
    // 5) DERROTA AL AMANECER: THE WORLD SE AGRIETA Y DIO SE DESINTEGRA
    // ---------------------------------------------------------------------------------------------
    if (cine.type === 'dio_defeat') {
      if (t < 4.5) {
        const k = cineEase(t / 4.5);
        cineCue('dio_def_1', 0.25, () => {
          window.DIO_AUDIO.speakDio('¡I-IMPOSIBLE! ¡Yo soy DIO! ¡Yo soy DIOOOO!', 0.54, 0.86);
          window.DIO_VFX.showJojoBanner('💥 ¡THE WORLD DESTRUIDO!', '¡KONO DIO GA...!', 2.8);
          if (typeof shakeTimer !== 'undefined') shakeTimer = 2.0;
        });
        if (db.stand) {
          db.stand.root.visible = true;
          db.stand.root.position.set(dx + (Math.random() - 0.5) * 0.25, 0.5 + k * 0.8, dz + (Math.random() - 0.5) * 0.25);
          db.stand.root.scale.setScalar(1.25 * (1 + k * 0.25));
        }
        if (db.mesh) {
          db.mesh.root.position.set(dx + (Math.random() - 0.5) * 0.16, 0, dz + (Math.random() - 0.5) * 0.16);
          db.mesh.upper.rotation.x = -0.32 * k;
        }
        if (typeof spawnParticles === 'function') {
          spawnParticles(db.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), 6, 0xfff3b0, 9, 10, 0.8, 0.26);
        }
        cineOrbitCam(dx, 1.8, dz, cineLerp(7.2, 11.5, k), 0.1, 2.5, 2.2, 4.4, k, 46, -0.05);
        setCineSubtitle("⚡💀 DIO: '¡I-IMPOSIBLE! ¡Nadie puede derrotar a THE WORLD! ¡YO SOY DIOOOO!'", 'Colapso del Stand', DIO_PROFILE);
      } else {
        const k = cineEase((t - 4.5) / 3.5);
        cineCue('dio_def_dawn', 4.55, () => {
          window.DIO_AUDIO.playRoadRollerImpact(true);
          window.DIO_VFX.triggerFlash('#fff3b0', 0.55);
          window.DIO_VFX.spawnGoldRing3D(db.pos, 40, 0xffd166, 1.2);
          if (db.mesh) db.mesh.root.visible = false;
          if (db.stand) db.stand.root.visible = false;
          // Amanecer dorado sobre Hermosillo
          scene.background = new THREE.Color(0xffb703);
          scene.fog = new THREE.FogExp2(0xffd166, 0.004);
          if (typeof spawnParticles === 'function') {
            spawnParticles(db.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), 60, 0xffd166, 16, 16, 1.4, 0.32);
          }
        });
        cineSetCam(dx + 14, 4.5 + k * 5, dz + 14, dx, 2.5, dz, 58, 0);
        setCineSubtitle("🌅 El sol del amanecer en Hermosillo reduce a DIO a cenizas doradas... ¡Has heredado el poder de ZA WARUDO [Tecla 0]!", '¡VICTORIA SUPREMA!', hero);
      }
      if (t >= cine.dur) endCinematic();
      return;
    }
  }

  return {
    playIntro,
    playTimeStopCinematic,
    playRoadRollerCinematic,
    playHighDioTransform,
    playDefeat,
    tickCinematic,
    cleanupCineProps,
    isDioCinematicType: (type) => ['dio_intro', 'dio_timestop_cine', 'dio_roadroller', 'dio_high_transform', 'dio_defeat'].includes(type)
  };
})();