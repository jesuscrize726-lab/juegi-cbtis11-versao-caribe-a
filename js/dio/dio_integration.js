// =================================================================================================
// CBTIS 011 — JEFE FINAL DIO [6/6]: INTEGRACIÓN UNIFICADA EN LOOP ÚNICO (js/dio/dio_integration.js)
// Sin requestAnimationFrame duplicado | Usa TIME_MGR y NEON_VFX centrales.
// =================================================================================================
window.DIO_INTEGRATION = (() => {
  let zaWarudoBtn = null;
  let booted = false;

  function initZaWarudoUI() {
    if (zaWarudoBtn) return;
    const container = document.getElementById('game-container') || document.body;
    const b = document.createElement('button');
    b.id = 'btn-za-warudo';
    Object.assign(b.style, {
      position: 'fixed',
      bottom: '176px',
      right: '18px',
      zIndex: '48',
      display: 'none',
      background: 'linear-gradient(135deg, #240046, #7b2cbf, #ffd60a)',
      color: '#ffffff',
      border: '2.5px solid #ffd60a',
      borderRadius: '999px',
      padding: '10px 18px',
      fontFamily: "'Fredoka', sans-serif",
      fontSize: '0.9rem',
      fontWeight: '900',
      cursor: 'pointer',
      letterSpacing: '0.5px',
      boxShadow: '0 0 24px rgba(255, 214, 10, 0.85), inset 0 0 12px rgba(255, 234, 0, 0.45)'
    });
    b.innerHTML = '⏱️ ZA WARUDO [0]';
    b.onclick = () => window.DIO_AI.castPlayerZaWarudo();
    container.appendChild(b);
    zaWarudoBtn = b;
  }

  function refreshZaWarudoBtn() {
    if (!zaWarudoBtn) initZaWarudoUI();
    const visible = !!(
      typeof state !== 'undefined' &&
      state.started &&
      state.zaWarudoPower &&
      !state.inCar &&
      !(typeof cine !== 'undefined' && cine.active)
    );
    zaWarudoBtn.style.display = visible ? 'block' : 'none';
    if (visible) {
      const pts = window.DIO_AI.playerTimeStop;
      const remTS = window.TIME_MGR ? window.TIME_MGR.getRemaining('player_zawarudo') : 0;
      if (remTS > 0) {
        zaWarudoBtn.textContent = `⏱️ TIEMPO DETENIDO (${remTS.toFixed(1)}s)`;
        zaWarudoBtn.style.opacity = '1';
      } else if (pts.cooldown > 0) {
        zaWarudoBtn.textContent = `⏱️ ZA WARUDO (${Math.ceil(pts.cooldown)}s)`;
        zaWarudoBtn.style.opacity = '0.68';
      } else {
        zaWarudoBtn.textContent = '⏱️ ZA WARUDO [0]';
        zaWarudoBtn.style.opacity = '1';
      }
    }
  }

  function registerDioAltarNpc() {
    if (typeof npcs === 'undefined' || !Array.isArray(npcs)) return;
    if (npcs.some(n => n.id === 'dio_final_boss')) return;

    const db = window.DIO_AI.dioBoss;
    if (db.mesh && typeof makeTag === 'function') {
      makeTag(db.mesh.root, 'DIO (JEFE FINAL)', '⏳');
    }

    npcs.push({
      id: 'dio_final_boss',
      name: 'DIO (Jefe Final Supremo)',
      role: 'Rey del Tiempo • Stardust Crusaders',
      pos: window.DIO_AI.DIO_SPAWN_POS.clone(),
      profile: {
        name: 'DIO',
        skinColor: '#f4dcc4',
        hairColor: '#ffe066',
        hoodieColor: '#f59f00',
        hasHoodie: true,
        isBully: true,
        bgTop: '#3c096c',
        bgBot: '#10002b'
      },
      getDialogue: () => {
        if (db.active) {
          return {
            text: "¡Hoho! ¿Intentas hablar en medio del combate? ¡Demuéstrame tu poder!",
            choices: [{ label: "⚔️ ¡Seguir peleando!", action: () => {} }]
          };
        }
        return {
          text: db.defeated
            ? "⏳ DIO (Eco del Tiempo): '¿Has vuelto al Altar del Reloj para desafiar a THE WORLD una vez más?'"
            : "⏳ DIO: '¿Oh? ¿Te acercas a mí? Ante THE WORLD, todo el CBTIS 011 es inútil. ¿Te atreves a enfrentar al JEFE FINAL SUPREMO (12,500 HP • 3 Fases tácticas)?'",
          choices: [
            {
              label: "🔥 ¡No puedo darte una paliza sin acercarme! (INICIAR JEFE FINAL)",
              action: () => window.DIO_AI.startDioBossFight(false)
            },
            {
              label: "📖 Ver fases, avisos y recompensa",
              reply: "FASE 1 (100-66%): Cuchillos en abanico, Embestida de The World y MUDA MUDA.\nFASE 2 (66-33%): +ZA WARUDO y Teletransporte detrás de ti.\nFASE 3 (33-0%): HIGH DIO con Rodillo Aplastante y Space Ripper.\nTodos sus ataques muestran aviso dorado previo.\nRECOMPENSA: $5,000 + ZA WARUDO jugable [Tecla 0]."
            },
            { label: "🏃 Mejor vuelvo luego...", reply: "Hmph... vuelve cuando estés preparado." }
          ]
        };
      }
    });
  }

  function installEngineHooks() {
    // 1. Cinemáticas de DIO
    const prevUpdateCine = window.updateCinematicV3 || window.updateCinematic;
    if (prevUpdateCine && !prevUpdateCine._dioCineWrapped) {
      const wrappedCine = function (dt) {
        if (typeof cine !== 'undefined' && cine && cine.active && window.DIO_CINE.isDioCinematicType(cine.type)) {
          window.DIO_CINE.tickCinematic(dt);
          return;
        }
        return prevUpdateCine(dt);
      };
      wrappedCine._dioCineWrapped = true;
      window.updateCinematicV3 = window.updateCinematic = wrappedCine;
    }

    if (typeof window.endCinematic === 'function' && !window.endCinematic._dioEndWrapped) {
      const prevEnd = window.endCinematic;
      window.endCinematic = function () {
        if (typeof cine !== 'undefined' && cine && cine.active && window.DIO_CINE.isDioCinematicType(cine.type)) {
          window.DIO_CINE.cleanupCineProps();
        }
        return prevEnd.apply(this, arguments);
      };
      window.endCinematic._dioEndWrapped = true;
    }

    // 2. Lock-On / Objetivo activo
    if (typeof window.getActiveCombatTarget === 'function' && !window.getActiveCombatTarget._dioWrapped) {
      const prevTarget = window.getActiveCombatTarget;
      window.getActiveCombatTarget = function () {
        if (window.DIO_AI.dioBoss.active) {
          return { pos: window.DIO_AI.dioBoss.pos, mesh: window.DIO_AI.dioBoss.mesh, name: 'DIO', isDio: true };
        }
        return prevTarget.apply(this, arguments);
      };
      window.getActiveCombatTarget._dioWrapped = true;
    }

    // 3. Daño en área y melee directo
    if (typeof window.hitNearbyEnemiesAoE === 'function' && !window.hitNearbyEnemiesAoE._dioWrapped) {
      const prevAoE = window.hitNearbyEnemiesAoE;
      window.hitNearbyEnemiesAoE = function (origin, radius, dmg, ...rest) {
        const res = prevAoE.call(this, origin, radius, dmg, ...rest);
        const db = window.DIO_AI.dioBoss;
        if (db.active && !db.invuln && origin && origin.distanceTo(db.pos) <= (radius + 2.2)) {
          const boost = (window.TIME_MGR && window.TIME_MGR.isPlayerTimeStopActive()) ? 1.6 : 1.0;
          window.DIO_AI.damageDio(dmg * boost);
        }
        return res;
      };
      window.hitNearbyEnemiesAoE._dioWrapped = true;
    }

    if (typeof window.fireWeapon === 'function' && !window.fireWeapon._dioWrapped) {
      const prevFire = window.fireWeapon;
      window.fireWeapon = function (...args) {
        const res = prevFire.apply(this, args);
        const db = window.DIO_AI.dioBoss;
        if (db.active && !db.invuln && typeof player !== 'undefined') {
          const toDio = db.pos.clone().sub(player.pos);
          const dist = toDio.length();
          const fwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
          const align = dist > 0.01 ? toDio.clone().normalize().dot(fwd) : 1;
          const curW = (typeof state !== 'undefined' && typeof state.curWeapon === 'number') ? state.curWeapon : 0;
          if (curW <= 1 && dist < 4.8 && align > 0.35) {
            const mult = (typeof getDmgMult === 'function' ? getDmgMult() : 1) * ((window.TIME_MGR && window.TIME_MGR.isPlayerTimeStopActive()) ? 1.6 : 1);
            window.DIO_AI.damageDio((curW === 1 ? 65 : 42) * mult);
          }
        }
        return res;
      };
      window.fireWeapon._dioWrapped = true;
    }

    // 4. Sukuna, KAMEJA v2 y Genkidama golpeando a DIO
    if (window.SUKUNA_SYS && typeof window.SUKUNA_SYS.applyWaveDamage === 'function' && !window.SUKUNA_SYS.applyWaveDamage._dioWrapped) {
      const prevSukunaWave = window.SUKUNA_SYS.applyWaveDamage;
      window.SUKUNA_SYS.applyWaveDamage = function (waveNumber) {
        const res = prevSukunaWave.call(this, waveNumber);
        if (window.DIO_AI.dioBoss.active) {
          const mult = typeof getDmgMult === 'function' ? getDmgMult() : 1;
          window.DIO_AI.damageDio(Math.round((waveNumber === 4 ? 1200 : 800) * mult), '⛩️ CORTE');
        }
        return res;
      };
      window.SUKUNA_SYS.applyWaveDamage._dioWrapped = true;
    }

    if (window.V7 && window.V7.kameja && typeof window.V7.kameja.applyDamage === 'function' && !window.V7.kameja.applyDamage._dioWrapped) {
      const prevKm = window.V7.kameja.applyDamage;
      window.V7.kameja.applyDamage = function () {
        const res = prevKm.apply(this, arguments);
        if (window.DIO_AI.dioBoss.active) {
          window.DIO_AI.damageDio(1950 * (typeof getDmgMult === 'function' ? getDmgMult() : 1), '🔥 KAMEJA');
        }
        return res;
      };
      window.V7.kameja.applyDamage._dioWrapped = true;
    }

    if (window.V7 && window.V7.genkidama && typeof window.V7.genkidama.applySupernovaDamage === 'function' && !window.V7.genkidama.applySupernovaDamage._dioWrapped) {
      const prevGk = window.V7.genkidama.applySupernovaDamage;
      window.V7.genkidama.applySupernovaDamage = function () {
        const res = prevGk.apply(this, arguments);
        if (window.DIO_AI.dioBoss.active) {
          window.DIO_AI.damageDio(3200 * (typeof getDmgMult === 'function' ? getDmgMult() : 1), '🌌 GENKIDAMA');
        }
        return res;
      };
      window.V7.genkidama.applySupernovaDamage._dioWrapped = true;
    }

    if (typeof window.resetAllBossesSafely === 'function' && !window.resetAllBossesSafely._dioWrapped) {
      const prevReset = window.resetAllBossesSafely;
      window.resetAllBossesSafely = function () {
        window.DIO_AI.resetDioFight();
        return prevReset.apply(this, arguments);
      };
      window.resetAllBossesSafely._dioWrapped = true;
    }

    window.addEventListener('keydown', e => {
      if (e.code === 'Digit0' && typeof state !== 'undefined' && state.started && !(typeof isDialogueOpen !== 'undefined' && isDialogueOpen)) {
        window.DIO_AI.castPlayerZaWarudo();
      }
    });
  }

  function checkPlayerProjectilesHitDio() {
    const db = window.DIO_AI.dioBoss;
    if (!db.active || db.invuln || typeof projectiles === 'undefined' || !Array.isArray(projectiles)) return;

    const dioCenter = db.pos.clone().add(new THREE.Vector3(0, 1.5, 0));
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      if (!p || p.fromEnemy || !p.mesh) continue;
      if (p.mesh.position.distanceTo(dioCenter) < 1.9) {
        const base = typeof p.dmg === 'number' ? p.dmg : 48;
        const boost = (window.TIME_MGR && window.TIME_MGR.isPlayerTimeStopActive()) ? 1.6 : 1.0;
        window.DIO_AI.damageDio(base * boost);
        scene.remove(p.mesh);
        projectiles.splice(i, 1);
      }
    }
  }

  // Tick único invocado desde el bucle principal del juego (CERO requestAnimationFrame extra)
  function tickFrame(rawDt) {
    if (!booted || typeof state === 'undefined' || !state.started) return;
    refreshZaWarudoBtn();
    window.DIO_AI.update(rawDt);
    if (!(typeof cine !== 'undefined' && cine && cine.active && window.DIO_CINE.isDioCinematicType(cine.type))) {
      window.DIO_VFX.update(rawDt);
    }
    checkPlayerProjectilesHitDio();
  }

  // Enganche al puente de frame de V7 / main.js (sin crear otro requestAnimationFrame)
  function attachToMainLoop() {
    if (window._masterLoopPatched) return false;
    if (window.V7 && typeof window.V7.updateFrame === 'function' && !window.V7.updateFrame._dioMasterBridge) {
      const origV7 = window.V7.updateFrame.bind(window.V7);
      window.V7.updateFrame = function (dt, t) {
        origV7(dt, t);
        if (!window._masterLoopPatched) {
          tickFrame(window.TIME_MGR ? window.TIME_MGR.getLastRawDt() : dt);
        }
      };
      window.V7.updateFrame._dioMasterBridge = true;
      return true;
    }
    return false;
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      window.DIO_AI.initWorldActors();
      initZaWarudoUI();
      registerDioAltarNpc();
      installEngineHooks();
      booted = true;
      attachToMainLoop();
    }, 1650);
  });

  return {
    tickFrame,
    attachToMainLoop,
    refreshZaWarudoBtn,
    startDioBossFight: (skip) => window.DIO_AI.startDioBossFight(skip),
    castPlayerZaWarudo: () => window.DIO_AI.castPlayerZaWarudo()
  };
})();
