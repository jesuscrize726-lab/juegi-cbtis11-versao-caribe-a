// =================================================================================================
// CBTIS 011 — JEFE FINAL DIO [4/6]: IA TÁCTICA DEFINITIVA + ANTI-BUG TIME STOP (js/dio/dio_ai.js)
// - Cola pendingTransition: jamás interrumpe cinemáticas de Sukuna ni Kamehameha.
// - Fail-safe en ZA WARUDO: jamás se queda congelado aunque cambie de fase o inicie un ultimate.
// - 4 Dificultades reales (hasta 30,000 HP + Combos Encadenados + Counter-TimeSkip en Pesadilla).
// - 9 Ataques con avisos previos justos (incluye Pilares del Juicio Temporal y Lluvia Celestial).
// =================================================================================================
window.DIO_AI = (() => {
  const DIO_SPAWN_POS = new THREE.Vector3(44, 0, 18);

  const DIFFICULTY_PRESETS = {
    facil:     { label: 'Fácil',     maxHp: 11000, dmgMult: 0.80, spdMult: 0.90, cdMult: 1.25, warnMult: 1.20, combos: false, counter: false },
    normal:    { label: 'Normal',    maxHp: 16500, dmgMult: 1.15, spdMult: 1.08, cdMult: 0.92, warnMult: 0.95, combos: false, counter: false },
    dificil:   { label: 'Difícil',   maxHp: 22500, dmgMult: 1.45, spdMult: 1.22, cdMult: 0.75, warnMult: 0.85, combos: true,  counter: false },
    pesadilla: { label: 'Pesadilla', maxHp: 30000, dmgMult: 1.80, spdMult: 1.36, cdMult: 0.60, warnMult: 0.74, combos: true,  counter: true  }
  };

  const config = {
    difficulty: 'normal',
    enabledAttacks: {
      muda: true,
      knives: true,
      worldDash: true,
      teleportBackstab: true,
      chronoPillars: true,     // NUEVO: Pilares del Juicio Temporal (Fase 2+)
      heavenKnives: true,      // NUEVO: Lluvia Celestial de Cuchillos 360° (Fase 3)
      roadRoller: true,
      zaWarudo: true,
      eyeBeams: true
    }
  };
  const DEFAULT_CONFIG = JSON.parse(JSON.stringify(config));

  const attackCooldowns = {
    muda: 0, knives: 0, worldDash: 0, teleportBackstab: 0,
    chronoPillars: 0, heavenKnives: 0, roadRoller: 0, zaWarudo: 0, eyeBeams: 0
  };

  const dioBoss = {
    name: 'DIO (El Vampiro del Tiempo)',
    active: false,
    defeated: false,
    hp: DIFFICULTY_PRESETS.normal.maxHp,
    maxHp: DIFFICULTY_PRESETS.normal.maxHp,
    _hp5xApplied: true,
    _scaledMaxHp: DIFFICULTY_PRESETS.normal.maxHp,
    phase: 1,                  // 1: 100-66% | 2: 66-33% | 3: 33-0% (HIGH DIO)
    pendingTransition: null,   // Cola antibug: 'phase2' | 'phase3' | 'defeat'
    pos: DIO_SPAWN_POS.clone(),
    rotY: 0,
    mesh: null,
    stand: null,
    altar: null,
    // Estados de combate
    action: 'stalk',
    subStage: 0,
    stateTimer: 0,
    globalCD: 1.4,
    invuln: false,
    hurtFlash: 0,
    lastAttack: '',
    comboNext: null,
    // Counter-TimeSkip defensivo (Pesadilla)
    recentDmg: 0,
    recentDmgTimer: 0,
    counterCD: 0,
    // Variables de ataques activos
    aimDir: new THREE.Vector3(0, 0, 1),
    targetPos: new THREE.Vector3(),
    dashStartPos: new THREE.Vector3(),
    mudaAccum: 0,
    mudaHitCD: 0,
    zaWarudoElapsed: 0,
    timeStopKnivesPlaced: 0,
    timeStopMaxDur: 3.4,
    savedPlayerPos: new THREE.Vector3(),
    pillarQueue: [],
    pillarSpawnTimer: 0,
    pillarCountLeft: 0,
    heavenKnifeList: [],
    rollerObj: null,
    knives: []
  };

  const playerTimeStop = {
    active: false,
    cooldown: 0,
    maxCooldown: 26,
    duration: 5.5
  };

  window.dioBoss = dioBoss;

  function getDiff() { return DIFFICULTY_PRESETS[config.difficulty] || DIFFICULTY_PRESETS.normal; }
  function getPhaseScale() {
    if (dioBoss.phase === 3) return { dmg: 1.42, spd: 1.30, cd: 0.70 };
    if (dioBoss.phase === 2) return { dmg: 1.20, spd: 1.15, cd: 0.84 };
    return { dmg: 1.0, spd: 1.0, cd: 1.0 };
  }
  function calcDmg(base) { return Math.round(base * getPhaseScale().dmg * getDiff().dmgMult); }
  function calcWarn(baseSec) { return Math.max(0.36, baseSec * getDiff().warnMult); }

  function disposeLocalMesh(obj) {
    if (!obj) return;
    obj.traverse(n => {
      if (n.geometry && n.geometry.dispose) n.geometry.dispose();
      if (n.material) {
        const mats = Array.isArray(n.material) ? n.material : [n.material];
        mats.forEach(m => { if (m && !m.map && m.dispose) m.dispose(); });
      }
    });
  }

  function initWorldActors() {
    if (dioBoss.altar || typeof scene === 'undefined') return;
    dioBoss.altar = window.DIO_MODELS.buildDioAltar(DIO_SPAWN_POS);
    scene.add(dioBoss.altar.group);
    dioBoss.mesh = window.DIO_MODELS.buildDioMesh();
    dioBoss.mesh.root.position.copy(DIO_SPAWN_POS);
    scene.add(dioBoss.mesh.root);
    dioBoss.stand = window.DIO_MODELS.buildTheWorldMesh();
    dioBoss.stand.root.position.copy(DIO_SPAWN_POS);
    dioBoss.stand.root.visible = false;
    scene.add(dioBoss.stand.root);
  }

  function updateBossHud() {
    const hud = document.getElementById('boss-hud');
    const title = document.getElementById('boss-title');
    if (hud) hud.classList.add('active');
    const dLbl = getDiff().label.toUpperCase();
    const titles = {
      1: `⏳ DIO — FASE 1 (100-66%) • ${dLbl}`,
      2: `🌍 DIO & THE WORLD — FASE 2 (66-33%) • ${dLbl}`,
      3: `🩸 HIGH DIO — FASE FINAL (33-0%) • ${dLbl}`
    };
    if (title) title.textContent = titles[dioBoss.phase] || '⏳ DIO';
    if (typeof updateBossBar === 'function') updateBossBar(dioBoss.hp, dioBoss.maxHp);
  }

  function resetCooldowns() { Object.keys(attackCooldowns).forEach(k => { attackCooldowns[k] = 0; }); }

  function clearKnives() {
    for (let i = dioBoss.knives.length - 1; i >= 0; i--) {
      scene.remove(dioBoss.knives[i].mesh);
      disposeLocalMesh(dioBoss.knives[i].mesh);
    }
    dioBoss.knives.length = 0;
  }

  function clearHeavenKnives() {
    for (let i = dioBoss.heavenKnifeList.length - 1; i >= 0; i--) {
      scene.remove(dioBoss.heavenKnifeList[i].mesh);
      disposeLocalMesh(dioBoss.heavenKnifeList[i].mesh);
    }
    dioBoss.heavenKnifeList.length = 0;
  }

  function clearCombatRoller() {
    if (dioBoss.rollerObj) { scene.remove(dioBoss.rollerObj); disposeLocalMesh(dioBoss.rollerObj); dioBoss.rollerObj = null; }
  }

  // Cancelación segura del Time Stop de DIO (usada por fail-safe o al iniciar una cinemática)
  function forceExitDioTimeStop(releaseKnives = true) {
    if (window.TIME_MGR && window.TIME_MGR.hasEffect('dio_enemy_timestop')) {
      window.TIME_MGR.clearEffect('dio_enemy_timestop', false);
    }
    window.DIO_AUDIO.stopClockTick();
    window.DIO_VFX.exitTimeStopVisuals();
    if (releaseKnives) {
      window.DIO_AUDIO.playTimeResume();
      dioBoss.knives.forEach(k => { if (k.frozen) { k.frozen = false; k.delayLaunch = 0.28; } });
    } else {
      clearKnives();
    }
    if (dioBoss.action === 'zaWarudo') {
      const chainNext = (dioBoss.phase === 3 && (getDiff().combos || config.difficulty === 'normal') && config.enabledAttacks.heavenKnives && releaseKnives);
      finishAction(1.55);
      if (chainNext) dioBoss.comboNext = 'heavenKnives';
    }
  }

  function startDioBossFight(skipIntro = false) {
    initWorldActors();
    if (typeof state !== 'undefined' && state.inCar && typeof exitCar === 'function') exitCar();
    if (typeof window.purgeAllCinematicFX === 'function') window.purgeAllCinematicFX();

    const d = getDiff();
    dioBoss.active = true;
    dioBoss.defeated = false;
    dioBoss.maxHp = d.maxHp;
    dioBoss.hp = d.maxHp;
    dioBoss._scaledMaxHp = d.maxHp;
    dioBoss.phase = 1;
    dioBoss.pendingTransition = null;
    dioBoss.action = 'stalk';
    dioBoss.subStage = 0;
    dioBoss.stateTimer = 0;
    dioBoss.globalCD = 1.25;
    dioBoss.invuln = false;
    dioBoss.lastAttack = '';
    dioBoss.comboNext = null;
    dioBoss.recentDmg = 0;
    dioBoss.counterCD = 0;
    dioBoss.pillarQueue.length = 0;
    resetCooldowns();
    clearKnives();
    clearHeavenKnives();
    clearCombatRoller();

    dioBoss.pos.copy(DIO_SPAWN_POS);
    dioBoss.mesh.root.position.copy(dioBoss.pos);
    dioBoss.mesh.root.visible = true;
    dioBoss.mesh.setHighMode(false);
    dioBoss.mesh.setEyeGlow(false);
    dioBoss.stand.root.visible = false;

    const beginCombat = () => {
      dioBoss.invuln = false;
      updateBossHud();
      window.DIO_VFX.setMenacing(0.5);
      window.DIO_AUDIO.startDioTheme(1);
      if (typeof showToast === 'function') {
        showToast(`⏳ ¡JEFE FINAL DIO (${d.label} • ${d.maxHp.toLocaleString()} HP)! Esquiva los avisos dorados con SHIFT.`, '#ffd60a');
      }
    };

    if (!skipIntro && window.DIO_CINE) {
      dioBoss.invuln = true;
      window.DIO_CINE.playIntro(beginCombat);
    } else {
      beginCombat();
    }
  }

  function resetDioFight() {
    dioBoss.active = false;
    dioBoss.invuln = false;
    dioBoss.pendingTransition = null;
    dioBoss.comboNext = null;
    dioBoss.pillarQueue.length = 0;
    forceExitDioTimeStop(false);
    if (window.TIME_MGR) window.TIME_MGR.clearEffect('player_zawarudo', false);
    playerTimeStop.active = false;
    clearKnives();
    clearHeavenKnives();
    clearCombatRoller();
    window.DIO_AUDIO.stopDioTheme();
    window.DIO_AUDIO.stopClockTick();
    window.DIO_VFX.resetAll();

    if (dioBoss.mesh) {
      dioBoss.pos.copy(DIO_SPAWN_POS);
      dioBoss.mesh.root.position.copy(DIO_SPAWN_POS);
      dioBoss.mesh.root.visible = !dioBoss.defeated;
      dioBoss.mesh.setHighMode(false);
    }
    if (dioBoss.stand) dioBoss.stand.root.visible = false;
  }

  // ==================== EJECUTOR LIMPIO DE TRANSICIONES (COLA ANTI-COLISIÓN) ====================
  function executeTransition(kind) {
    dioBoss.pendingTransition = null;
    forceExitDioTimeStop(false);
    clearKnives();
    clearHeavenKnives();
    clearCombatRoller();
    dioBoss.pillarQueue.length = 0;
    dioBoss.comboNext = null;
    window.DIO_VFX.clearTelegraphs();
    window.DIO_AUDIO.stopDioTheme();

    if (kind === 'defeat') {
      dioBoss.active = false;
      dioBoss.defeated = true;
      dioBoss.invuln = true;
      dioBoss.hp = 0;
      const bh = document.getElementById('boss-hud');
      if (bh) bh.classList.remove('active');
      if (window.DIO_CINE) window.DIO_CINE.playDefeat(() => onDioVictoryRewards());
      else onDioVictoryRewards();
      return;
    }

    if (kind === 'phase2') {
      dioBoss.phase = 2;
      dioBoss.invuln = true;
      dioBoss.action = 'stalk';
      const resumeP2 = () => {
        dioBoss.invuln = false;
        dioBoss.pos.y = 0;
        updateBossHud();
        window.DIO_VFX.setMenacing(0.75);
        window.DIO_AUDIO.startDioTheme(2);
        if (typeof showToast === 'function') {
          showToast('🌍 ¡FASE 2 DE DIO! Ahora usa ZA WARUDO, Teletransporte y Pilares del Juicio Temporal.', '#ffd60a');
        }
      };
      if (window.DIO_CINE) window.DIO_CINE.playTimeStopCinematic(resumeP2);
      else resumeP2();
      return;
    }

    if (kind === 'phase3') {
      dioBoss.phase = 3;
      dioBoss.invuln = true;
      dioBoss.action = 'stalk';
      const resumeP3 = () => {
        dioBoss.invuln = false;
        dioBoss.pos.y = 0;
        dioBoss.mesh.setHighMode(true);
        updateBossHud();
        window.DIO_VFX.setMenacing(1.0);
        window.DIO_AUDIO.startDioTheme(4);
        if (typeof showToast === 'function') {
          showToast('🩸 ¡FASE FINAL: HIGH DIO! Desbloquea ROADA ROLLA DA!!, Lluvia Celestial de Cuchillos y Space Ripper.', '#ffea00');
        }
      };
      if (window.DIO_CINE) window.DIO_CINE.playHighDioTransform(resumeP3);
      else resumeP3();
    }
  }

  // ==================== DAÑO A DIO (RESPETANDO CINEMÁTICAS ACTIVAS) ====================
  function damageDio(rawDmg, tag = '') {
    if (!dioBoss.active || dioBoss.invuln || dioBoss.hp <= 0) return false;
    const dmg = Math.max(1, Math.round(rawDmg));
    dioBoss.hp = Math.max(0, dioBoss.hp - dmg);
    dioBoss.hurtFlash = 0.16;
    dioBoss.recentDmg += dmg;
    dioBoss.recentDmgTimer = 1.6;

    updateBossHud();
    if (typeof spawnFloatingNum === 'function') {
      spawnFloatingNum(
        dioBoss.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, 2.7, (Math.random() - 0.5) * 1.4)),
        tag ? `${tag} -${dmg}` : `-${dmg}`,
        '#ffd60a'
      );
    }
    if (window.NEON_VFX) {
      const sc = window.NEON_VFX.project3DToScreen(dioBoss.pos.clone().add(new THREE.Vector3(0, 1.6, 0)));
      if (sc.visible) window.NEON_VFX.spawnBurst(sc.x, sc.y, 7, 'dio', 90, 300, 18, 0.35, true);
    }

    const inCine = (typeof cine !== 'undefined' && cine && cine.active);
    const hpPct = dioBoss.hp / Math.max(1, dioBoss.maxHp);

    // Determinar si cruzó umbral de fase o derrota
    let trig = null;
    if (dioBoss.hp <= 0) trig = 'defeat';
    else if (dioBoss.phase < 3 && hpPct <= 0.33) trig = 'phase3';
    else if (dioBoss.phase < 2 && hpPct <= 0.66) trig = 'phase2';

    if (trig) {
      if (inCine) {
        // CRÍTICO ANTI-BUG: Si estamos en medio de Sukuna o Kamehameha, ENCOLAMOS la transición en vez de pisar la cinemática
        const prio = { defeat: 3, phase3: 2, phase2: 1 };
        if (!dioBoss.pendingTransition || prio[trig] > prio[dioBoss.pendingTransition]) {
          dioBoss.pendingTransition = trig;
        }
        if (trig === 'defeat') dioBoss.hp = 1; // Se remata limpio apenas termine tu ultimate
      } else {
        executeTransition(trig);
      }
      return true;
    }

    // Counter-TimeSkip defensivo en dificultad PESADILLA si recibe ráfaga rápida de cerca
    if (!inCine && getDiff().counter && dioBoss.action === 'stalk' && dioBoss.counterCD <= 0 && dioBoss.recentDmg >= 900) {
      const dist = dioBoss.pos.distanceTo(player.pos);
      if (dist < 10.5) {
        dioBoss.recentDmg = 0;
        dioBoss.counterCD = 8.5;
        startTeleportBackstabAttack(true);
      }
    }

    return true;
  }

  function onDioVictoryRewards() {
    if (typeof state !== 'undefined') {
      state.dioDefeated = true;
      state.zaWarudoPower = true;
      state.money = (state.money || 0) + 5000;
    }
    if (typeof gainXP === 'function') gainXP(1000);
    if (typeof styleSys !== 'undefined' && styleSys.add) styleSys.add(2500, '👑 ¡LEYENDA DE LOS CRUSADERS!');
    if (typeof updateHUD === 'function') updateHUD();
    if (dioBoss.mesh) dioBoss.mesh.root.visible = false;
    if (dioBoss.stand) dioBoss.stand.root.visible = false;
    window.DIO_VFX.resetAll();
    if (typeof showToast === 'function') {
      showToast('👑⏱️ ¡DERROTASTE A DIO! Ganaste $5,000, +1,000 XP y el poder ZA WARUDO [Tecla 0].', '#ffd60a');
    }
    if (window.DIO_INTEGRATION) window.DIO_INTEGRATION.refreshZaWarudoBtn();
  }

  // ==================== CUCHILLOS 3D ====================
  function spawnKnife(origin, velocity, frozen = false, delayLaunch = 0) {
    const mesh = window.DIO_MODELS.buildKnifeMesh();
    mesh.position.copy(origin);
    mesh.lookAt(origin.clone().add(velocity));
    scene.add(mesh);
    dioBoss.knives.push({ mesh, vel: velocity.clone(), frozen, delayLaunch, life: 6.2, dmg: calcDmg(15) });
  }

  // ==================== 9 ATAQUES ICÓNICOS CON AVISOS PREVIOS ====================

  // 1) RÁFAGA MUDA MUDA
  function startMudaAttack(isCombo = false) {
    dioBoss.action = 'muda';
    dioBoss.subStage = 0;
    dioBoss.stateTimer = calcWarn(isCombo ? 0.42 : 0.56);
    dioBoss.mudaAccum = 0;
    dioBoss.mudaHitCD = 0;
    dioBoss.lastAttack = 'muda';
    attackCooldowns.muda = 5.2 * getPhaseScale().cd * getDiff().cdMult;

    const toP = player.pos.clone().sub(dioBoss.pos); toP.y = 0;
    dioBoss.aimDir.copy(toP.lengthSq() > 0.01 ? toP.normalize() : new THREE.Vector3(0, 0, 1));
    dioBoss.stand.root.visible = true;

    window.DIO_VFX.spawnTelegraphLine(dioBoss.pos, dioBoss.aimDir, 8.2, 3.8, dioBoss.stateTimer, 0xffd60a);
    window.DIO_VFX.showJojoBanner('👊 ¡MUDA MUDA!', '¡APÁRTATE DEL FRENTE DE THE WORLD!', 1.0);
    window.DIO_AUDIO.speakDio('¡Inútil, inútil!', 0.56, 1.18);
  }

  // 2) CUCHILLOS EN ABANICO
  function startKnifeFanAttack() {
    dioBoss.action = 'knives';
    dioBoss.subStage = 0;
    dioBoss.stateTimer = calcWarn(0.60);
    dioBoss.lastAttack = 'knives';
    attackCooldowns.knives = 4.4 * getPhaseScale().cd * getDiff().cdMult;

    const toP = player.pos.clone().sub(dioBoss.pos); toP.y = 0;
    dioBoss.aimDir.copy(toP.lengthSq() > 0.01 ? toP.normalize() : new THREE.Vector3(0, 0, 1));
    const baseAng = Math.atan2(dioBoss.aimDir.x, dioBoss.aimDir.z);
    const count = dioBoss.phase === 3 ? 11 : (dioBoss.phase === 2 ? 7 : 5);
    dioBoss._knifeCount = count;
    dioBoss._knifeBaseAng = baseAng;

    window.DIO_VFX.spawnTelegraphFan(dioBoss.pos, baseAng, count, 0.92, 23, dioBoss.stateTimer);
    window.DIO_VFX.showJojoBanner('🔪 ¡CHECKMATE DA!', '¡ESQUIVA EL ABANICO DE CUCHILLOS!', 1.0);
    window.DIO_AUDIO.speakDio('¡Jaque mate!', 0.54, 1.06);
  }

  // 3) EMBESTIDA DE THE WORLD CON ONDA DE CHOQUE
  function startWorldDashAttack() {
    dioBoss.action = 'worldDash';
    dioBoss.subStage = 0;
    dioBoss.stateTimer = calcWarn(0.65);
    dioBoss.lastAttack = 'worldDash';
    attackCooldowns.worldDash = 6.2 * getPhaseScale().cd * getDiff().cdMult;

    const toP = player.pos.clone().sub(dioBoss.pos); toP.y = 0;
    const dist = Math.min(22, Math.max(8, toP.length() + 2.6));
    dioBoss.aimDir.copy(toP.lengthSq() > 0.01 ? toP.normalize() : new THREE.Vector3(0, 0, 1));
    dioBoss.dashStartPos.copy(dioBoss.pos);
    dioBoss.targetPos.copy(dioBoss.pos).addScaledVector(dioBoss.aimDir, dist);
    dioBoss.targetPos.y = 0;
    dioBoss.stand.root.visible = true;

    window.DIO_VFX.spawnTelegraphLine(dioBoss.pos, dioBoss.aimDir, dist, 3.4, dioBoss.stateTimer, 0xffaa00);
    window.DIO_VFX.spawnTelegraphCircle(dioBoss.targetPos, 6.6, dioBoss.stateTimer + 0.34, 0xffd60a);
    window.DIO_VFX.showJojoBanner('⚡ EMBESTIDA DE THE WORLD', '¡ESQUIVA LA TRAYECTORIA Y LA ONDA!', 1.1);
    window.DIO_AUDIO.playMenacingChord();
  }

  // 4) TELETRANSPORTE DETRÁS DEL JUGADOR (Fase 2+ o Counter en Pesadilla)
  function startTeleportBackstabAttack(isCounter = false) {
    dioBoss.action = 'teleportBackstab';
    dioBoss.subStage = 0;
    dioBoss.stateTimer = calcWarn(isCounter ? 0.44 : 0.54);
    dioBoss.lastAttack = 'teleportBackstab';
    attackCooldowns.teleportBackstab = 7.2 * getPhaseScale().cd * getDiff().cdMult;

    const oldPos = dioBoss.pos.clone();
    const pFwd = new THREE.Vector3(Math.sin(player.rotY), 0, Math.cos(player.rotY));
    dioBoss.pos.copy(player.pos).addScaledVector(pFwd, -3.5);
    dioBoss.pos.y = 0;
    dioBoss.stand.root.visible = true;

    window.DIO_VFX.spawnTeleportTrail3D(oldPos, dioBoss.pos);
    window.DIO_VFX.spawnTelegraphCircle(dioBoss.pos, 4.8, dioBoss.stateTimer, isCounter ? 0xff0044 : 0xffea00);
    window.DIO_VFX.showJojoBanner(isCounter ? '⚡ CONTRAATAQUE TEMPORAL' : '⚡ DETRÁS DE TI...', '¡DASH INMEDIATO CON SHIFT!', 0.95);
    window.DIO_AUDIO.playTimeResume();
    window.DIO_AUDIO.speakDio('¡Demasiado lento!', 0.52, 1.15);

    // En Difícil/Pesadilla encadena directo a una ráfaga MUDA corta si está habilitada
    if (getDiff().combos && dioBoss.phase >= 2 && config.enabledAttacks.muda) {
      dioBoss.comboNext = 'muda';
    }
  }

  // 5) NUEVO — PILARES DEL JUICIO TEMPORAL (Fase 2+): 5 columnas doradas/violetas persiguiendo al jugador
  function startChronoPillarsAttack() {
    dioBoss.action = 'chronoPillars';
    dioBoss.subStage = 0;
    dioBoss.stateTimer = 2.6;
    dioBoss.pillarCountLeft = dioBoss.phase === 3 ? 6 : 5;
    dioBoss.pillarSpawnTimer = 0.05;
    dioBoss.lastAttack = 'chronoPillars';
    attackCooldowns.chronoPillars = 9.5 * getPhaseScale().cd * getDiff().cdMult;
    dioBoss.stand.root.visible = true;

    window.DIO_VFX.showJojoBanner('🏛️⚡ PILARES DEL JUICIO TEMPORAL', '¡NO DEJES DE CORRER! 5 ERUPCIONES DORADAS', 1.4);
    window.DIO_AUDIO.playMenacingChord();
    window.DIO_AUDIO.speakDio('¡Desaparece en la eternidad!', 0.48, 0.98);
  }

  // 6) NUEVO — LLUVIA CELESTIAL DE CUCHILLOS 360° (Fase 3): DIO levita y llueven 18 cuchillos con láser
  function startHeavenKnivesAttack() {
    clearHeavenKnives();
    dioBoss.action = 'heavenKnives';
    dioBoss.subStage = 0; // 0 = levitación + aparición de 18 cuchillos con láser aviso, 1 = cascada
    dioBoss.stateTimer = calcWarn(0.85);
    dioBoss.lastAttack = 'heavenKnives';
    attackCooldowns.heavenKnives = 11.5 * getPhaseScale().cd * getDiff().cdMult;
    dioBoss.stand.root.visible = true;

    // DIO levita 6.5m en el aire
    dioBoss.pos.y = 6.5;
    const count = 18;
    const center = player.pos.clone();
    for (let i = 0; i < count; i++) {
      const ring = i < 10 ? 4.2 : 9.2;
      const ang = ((i < 10 ? i / 10 : (i - 10) / 8) * Math.PI * 2) + (Math.random() - 0.5) * 0.2;
      const dropX = center.x + Math.cos(ang) * ring;
      const dropZ = center.z + Math.sin(ang) * ring;
      const spawnPos = new THREE.Vector3(dropX + (Math.random() - 0.5) * 2.5, 16 + Math.random() * 5, dropZ + (Math.random() - 0.5) * 2.5);
      const landPos = new THREE.Vector3(dropX, 0.12, dropZ);

      const mesh = window.DIO_MODELS.buildKnifeMesh();
      mesh.position.copy(spawnPos);
      mesh.lookAt(landPos);
      scene.add(mesh);

      window.DIO_VFX.spawnLaserAim3D(spawnPos, landPos, dioBoss.stateTimer + 0.15, i % 2 === 0 ? 0xffd60a : 0xff0044);
      window.DIO_VFX.spawnTelegraphCircle(landPos, 2.0, dioBoss.stateTimer + i * 0.03, 0xffd60a);

      dioBoss.heavenKnifeList.push({
        mesh,
        target: landPos,
        vel: landPos.clone().sub(spawnPos).normalize().multiplyScalar(38),
        delay: i * 0.045,
        launched: false
      });
    }

    window.DIO_VFX.showJojoBanner('🔪✨ LLUVIA CELESTIAL DE CUCHILLOS', '¡ESQUIVA LOS LÁSERES DE PUNTERÍA!', 1.5);
    window.DIO_AUDIO.playKnifeThrow(true);
    window.DIO_AUDIO.speakDio('¡Un destino sin escape! ¡Jaque mate absoluto!', 0.52, 1.02);
  }

  // 7) RODILLO APLASTANTE ("ROADA ROLLA DA!!") (Fase 3)
  function startRoadRollerAttack() {
    clearCombatRoller();
    dioBoss.action = 'roadRoller';
    dioBoss.subStage = 0;
    dioBoss.stateTimer = calcWarn(1.30);
    dioBoss.lastAttack = 'roadRoller';
    attackCooldowns.roadRoller = 12.0 * getPhaseScale().cd * getDiff().cdMult;

    dioBoss.targetPos.set(player.pos.x, 0, player.pos.z);
    window.DIO_VFX.spawnTelegraphCircle(dioBoss.targetPos, 7.8, dioBoss.stateTimer, 0xff0044);

    const roller = window.DIO_MODELS.buildRoadRollerMesh();
    roller.position.set(dioBoss.targetPos.x, 36, dioBoss.targetPos.z);
    roller.rotation.y = dioBoss.rotY;
    scene.add(roller);
    dioBoss.rollerObj = roller;

    window.DIO_VFX.showJojoBanner('🚜 ¡ROADA ROLLA DA!!', '¡SAL DEL CÍRCULO ROJO DE IMPACTO!', 1.5);
    window.DIO_AUDIO.speakDio('¡Roada Rolla Da!', 0.48, 0.96);
  }

  // 8) ZA WARUDO DE DIO (BLINDADO CONTRA BUGS)
  function startDioTimeStopAttack() {
    if ((typeof cine !== 'undefined' && cine && cine.active) || (window.TIME_MGR && window.TIME_MGR.hasEffect('dio_enemy_timestop'))) {
      finishAction(0.8);
      return;
    }
    dioBoss.action = 'zaWarudo';
    dioBoss.subStage = 0;
    dioBoss.stateTimer = calcWarn(0.55);
    dioBoss.zaWarudoElapsed = 0;
    dioBoss.timeStopKnivesPlaced = 0;
    dioBoss.timeStopMaxDur = dioBoss.phase >= 3 ? 3.8 : 3.1;
    dioBoss.lastAttack = 'zaWarudo';
    attackCooldowns.zaWarudo = 13.5 * getPhaseScale().cd * getDiff().cdMult;
    dioBoss.stand.root.visible = true;

    window.DIO_VFX.spawnTelegraphCircle(dioBoss.pos, 9.2, dioBoss.stateTimer, 0xffd60a);
    window.DIO_VFX.showJojoBanner('⏱️ ¡ZA WARUDO!', 'PREPARANDO DETENCIÓN TEMPORAL...', 1.2);
    window.DIO_AUDIO.speakDio('¡ZA WARUDO! ¡Detén el tiempo!', 0.44, 0.94);
  }

  // 9) SPACE RIPPER STINGY EYES
  function startEyeBeamsAttack() {
    dioBoss.action = 'eyeBeams';
    dioBoss.subStage = 0;
    dioBoss.stateTimer = calcWarn(0.64);
    dioBoss.lastAttack = 'eyeBeams';
    attackCooldowns.eyeBeams = 6.0 * getPhaseScale().cd * getDiff().cdMult;

    const toP = player.pos.clone().sub(dioBoss.pos); toP.y = 0;
    dioBoss.aimDir.copy(toP.lengthSq() > 0.01 ? toP.normalize() : new THREE.Vector3(0, 0, 1));
    dioBoss.mesh.setEyeGlow(true);

    window.DIO_VFX.spawnTelegraphLine(dioBoss.pos, dioBoss.aimDir, 38, 2.3, dioBoss.stateTimer, 0xffea00);
    window.DIO_VFX.showJojoBanner('👁️ SPACE RIPPER STINGY EYES', '¡SAL DE LA LÍNEA DE FUEGO!', 1.0);
  }

  // ==================== IA TÁCTICA (DISTANCIA + VIDA DEL JUGADOR + COOLDOWNS + FASE) ====================
  function selectTacticalAttack(distToPlayer) {
    // Si hay un combo encadenado pendiente, ejecútalo primero
    if (dioBoss.comboNext) {
      const next = dioBoss.comboNext;
      dioBoss.comboNext = null;
      if (next === 'muda' && config.enabledAttacks.muda) { startMudaAttack(true); return true; }
      if (next === 'heavenKnives' && config.enabledAttacks.heavenKnives) { startHeavenKnivesAttack(); return true; }
    }

    const playerHpPct = (typeof state !== 'undefined' && state.maxHp > 0) ? (state.hp / state.maxHp) : 1.0;
    const scored = [];

    const consider = (key, unlockedPhase, score) => {
      if (dioBoss.phase < unlockedPhase) return;
      if (!config.enabledAttacks[key]) return;
      if (attackCooldowns[key] > 0) return;
      scored.push({ key, score: score - (dioBoss.lastAttack === key ? 36 : 0) });
    };

    consider('muda', 1, distToPlayer < 7.5 ? 92 : (distToPlayer < 11.5 ? 46 : 8));
    consider('knives', 1, distToPlayer >= 8 ? 82 : 40);
    consider('worldDash', 1, (distToPlayer >= 6.5 && distToPlayer <= 23) ? 88 : 34);
    consider('teleportBackstab', 2, distToPlayer > 10.5 ? 96 : (playerHpPct < 0.45 ? 82 : 52));
    consider('chronoPillars', 2, distToPlayer >= 5 ? 98 : 74);
    consider('zaWarudo', 2, (playerHpPct < 0.55 ? 102 : 88) + (dioBoss.phase === 3 ? 10 : 0));
    consider('heavenKnives', 3, 106);
    consider('roadRoller', 3, distToPlayer < 25 ? 110 : 68);
    consider('eyeBeams', 3, distToPlayer > 8.5 ? 90 : 38);

    if (scored.length === 0) return false;
    scored.sort((a, b) => b.score - a.score);
    const pick = scored[0].key;

    if (pick === 'muda') startMudaAttack(false);
    else if (pick === 'knives') startKnifeFanAttack();
    else if (pick === 'worldDash') startWorldDashAttack();
    else if (pick === 'teleportBackstab') startTeleportBackstabAttack(false);
    else if (pick === 'chronoPillars') startChronoPillarsAttack();
    else if (pick === 'heavenKnives') startHeavenKnivesAttack();
    else if (pick === 'roadRoller') startRoadRollerAttack();
    else if (pick === 'zaWarudo') startDioTimeStopAttack();
    else if (pick === 'eyeBeams') startEyeBeamsAttack();
    return true;
  }

  // ==================== PODER JUGABLE DEL JUGADOR: ZA WARUDO [TECLA 0] ====================
  function castPlayerZaWarudo() {
    if (typeof state === 'undefined' || !state.started || !state.zaWarudoPower) return;
    if (typeof cine !== 'undefined' && cine.active) return;
    if (!window.TIME_MGR) return;

    if (window.TIME_MGR.hasEffect('player_zawarudo') || playerTimeStop.cooldown > 0) {
      if (typeof showToast === 'function') showToast(`⏱️ ZA WARUDO recargando (${Math.ceil(playerTimeStop.cooldown)}s)...`, '#ffd60a');
      return;
    }

    playerTimeStop.active = true;
    playerTimeStop.cooldown = playerTimeStop.maxCooldown;

    window.DIO_AUDIO.playTimeStop();
    window.DIO_AUDIO.startClockTick();
    window.DIO_AUDIO.speakDio('¡ZA WARUDO! ¡Tiempo detenido!', 0.46, 0.95);
    window.DIO_VFX.enterTimeStopVisuals(player.pos, true);
    window.DIO_VFX.showJojoBanner('⏱️ ¡ZA WARUDO!', 'ENEMIGOS Y PROYECTILES CONGELADOS (5.5s)', 2.0);
    if (typeof shakeTimer !== 'undefined') shakeTimer = 0.45;

    window.TIME_MGR.setEffect('player_zawarudo', {
      priority: window.TIME_MGR.PRIORITIES.PLAYER_ZAWARUDO,
      duration: playerTimeStop.duration,
      scales: { player: 1, camera: 1, ui: 1, world: 0.08, enemy: 0, projectile: 0 },
      onEnd: () => {
        playerTimeStop.active = false;
        window.DIO_AUDIO.stopClockTick();
        window.DIO_AUDIO.playTimeResume();
        window.DIO_VFX.exitTimeStopVisuals();
        window.DIO_VFX.showJojoBanner('¡TOKI WA UGOKIDASU!', 'El tiempo vuelve a correr...', 1.2);
      }
    });
  }

  // ==================== UPDATE PRINCIPAL (CON FAIL-SAFE ANTI-BUG) ====================
  function update(rawDt) {
    const uiDt = window.TIME_MGR ? window.TIME_MGR.getDelta('ui', rawDt) : rawDt;
    const enemyDt = window.TIME_MGR ? window.TIME_MGR.getDelta('enemy', rawDt) : rawDt;
    const projDt = window.TIME_MGR ? window.TIME_MGR.getDelta('projectile', rawDt) : rawDt;

    if (dioBoss.altar && dioBoss.altar.floorClock) {
      dioBoss.altar.floorClock.rotation.z += uiDt * (dioBoss.active ? 0.72 : 0.18);
    }

    if (playerTimeStop.cooldown > 0) {
      const vault = (typeof papayaVaultSys !== 'undefined') ? papayaVaultSys : window.papayaVaultSys;
      playerTimeStop.cooldown = (vault && vault.zeroCooldowns) ? 0 : Math.max(0, playerTimeStop.cooldown - uiDt);
    }

    // Si arrancó cualquier cinemática mientras DIO tenía Time Stop activo, cancelarlo limpiamente
    if (typeof cine !== 'undefined' && cine && cine.active) {
      if (window.TIME_MGR && window.TIME_MGR.hasEffect('dio_enemy_timestop')) {
        forceExitDioTimeStop(false);
      }
      return;
    }

    // Si había una transición de fase/derrota encolada esperando que terminara Sukuna/Kamehameha, ejecutarla YA
    if (dioBoss.active && dioBoss.pendingTransition) {
      executeTransition(dioBoss.pendingTransition);
      return;
    }

    updateKnives(projDt, uiDt);
    updatePendingPillars(enemyDt);

    if (!dioBoss.active || !dioBoss.mesh) return;

    const isDioTS = window.TIME_MGR && window.TIME_MGR.hasEffect('dio_enemy_timestop');
    const actDt = isDioTS ? rawDt : enemyDt;
    if (actDt <= 0.00001) return;

    // Cooldowns y rastreo de counter Pesadilla
    Object.keys(attackCooldowns).forEach(k => { if (attackCooldowns[k] > 0) attackCooldowns[k] = Math.max(0, attackCooldowns[k] - actDt); });
    if (dioBoss.counterCD > 0) dioBoss.counterCD = Math.max(0, dioBoss.counterCD - actDt);
    if (dioBoss.recentDmgTimer > 0) {
      dioBoss.recentDmgTimer -= actDt;
      if (dioBoss.recentDmgTimer <= 0) dioBoss.recentDmg = 0;
    }

    const t = window.TIME_MGR ? window.TIME_MGR.getGameTime() : performance.now() * 0.001;
    dioBoss.mesh.auraRing.rotation.z += actDt * 3.2;
    dioBoss.mesh.auraInner.rotation.z -= actDt * 4.8;
    if (dioBoss.hurtFlash > 0) { dioBoss.hurtFlash -= actDt; dioBoss.mesh.dioLight.intensity = 8.5; }
    else dioBoss.mesh.dioLight.intensity = dioBoss.phase === 3 ? 4.6 : 2.8;

    const toPlayer = player.pos.clone().sub(dioBoss.pos);
    toPlayer.y = 0;
    const distToPlayer = toPlayer.length();
    if (distToPlayer > 0.1 && dioBoss.action !== 'worldDash') dioBoss.rotY = Math.atan2(toPlayer.x, toPlayer.z);
    dioBoss.mesh.root.position.copy(dioBoss.pos);
    dioBoss.mesh.root.rotation.y = dioBoss.rotY;

    if (dioBoss.stand && dioBoss.stand.root.visible) {
      const fwd = new THREE.Vector3(Math.sin(dioBoss.rotY), 0, Math.cos(dioBoss.rotY));
      const right = new THREE.Vector3(fwd.z, 0, -fwd.x);
      const standOffset = (dioBoss.action === 'muda' || dioBoss.action === 'worldDash') ? 1.55 : -1.1;
      dioBoss.stand.root.position.copy(dioBoss.pos)
        .addScaledVector(fwd, standOffset)
        .addScaledVector(right, standOffset > 0 ? 0 : 1.05)
        .add(new THREE.Vector3(0, 0.35 + Math.sin(t * 4.5) * 0.16, 0));
      dioBoss.stand.root.rotation.y = dioBoss.rotY;
      dioBoss.stand.halo.rotation.z += actDt * 3.8;
    }

    // ==================== MÁQUINA DE ESTADOS DE COMBATE ====================
    if (dioBoss.action === 'stalk') {
      dioBoss.pos.y = 0;
      dioBoss.stand.root.visible = dioBoss.phase >= 2;
      dioBoss.mesh.setEyeGlow(dioBoss.phase === 3);

      const moveSpd = 6.6 * getPhaseScale().spd * getDiff().spdMult;
      if (distToPlayer > 4.2) {
        dioBoss.pos.addScaledVector(toPlayer.clone().normalize(), moveSpd * actDt);
        const stride = Math.sin(t * 8.2);
        dioBoss.mesh.leftLeg.rotation.x = stride * 0.48;
        dioBoss.mesh.rightLeg.rotation.x = -stride * 0.48;
        dioBoss.mesh.leftArm.rotation.x = -stride * 0.25;
        dioBoss.mesh.rightArm.rotation.x = stride * 0.25;
      } else {
        dioBoss.mesh.leftLeg.rotation.x *= 0.85;
        dioBoss.mesh.rightLeg.rotation.x *= 0.85;
      }

      dioBoss.globalCD -= actDt;
      if (dioBoss.globalCD <= 0 && !selectTacticalAttack(distToPlayer)) dioBoss.globalCD = 0.4;
    }

    // --- 1) MUDA MUDA ---
    else if (dioBoss.action === 'muda') {
      dioBoss.stateTimer -= actDt;
      if (dioBoss.subStage === 0) {
        if (dioBoss.stateTimer <= 0) {
          dioBoss.subStage = 1;
          dioBoss.stateTimer = 1.85;
          window.DIO_VFX.triggerMudaOverlay(1.8);
          window.DIO_AUDIO.playMudaBarrage(16, 105);
        }
      } else {
        dioBoss.mudaAccum += actDt;
        dioBoss.mudaHitCD -= actDt;
        if (distToPlayer > 2.4) dioBoss.pos.addScaledVector(toPlayer.clone().normalize(), 6.0 * getPhaseScale().spd * actDt);
        if (dioBoss.stand) {
          dioBoss.stand.leftArm.rotation.x = -1.6 + Math.sin(t * 54) * 0.85;
          dioBoss.stand.rightArm.rotation.x = -1.6 - Math.sin(t * 54) * 0.85;
        }
        if (dioBoss.mudaAccum >= 0.055) {
          dioBoss.mudaAccum = 0;
          window.DIO_VFX.spawnMudaFist3D(dioBoss.pos, new THREE.Vector3(Math.sin(dioBoss.rotY), 0, Math.cos(dioBoss.rotY)));
        }
        if (dioBoss.mudaHitCD <= 0 && distToPlayer < 6.8) {
          dioBoss.mudaHitCD = 0.26;
          if (typeof damagePlayer === 'function') damagePlayer(calcDmg(10), '👊 ¡MUDA MUDA!', dioBoss.pos);
        }
        if (dioBoss.stateTimer <= 0) {
          if (dioBoss.stand) { dioBoss.stand.leftArm.rotation.x = 0; dioBoss.stand.rightArm.rotation.x = 0; }
          finishAction(1.15);
        }
      }
    }

    // --- 2) CUCHILLOS EN ABANICO ---
    else if (dioBoss.action === 'knives') {
      dioBoss.stateTimer -= actDt;
      dioBoss.mesh.rightArm.rotation.x = -1.55; dioBoss.mesh.leftArm.rotation.x = -1.35;
      if (dioBoss.subStage === 0 && dioBoss.stateTimer <= 0) {
        dioBoss.subStage = 1; dioBoss.stateTimer = 0.42;
        window.DIO_AUDIO.playKnifeThrow(true);
        const count = dioBoss._knifeCount || 7, baseAng = dioBoss._knifeBaseAng || dioBoss.rotY;
        const spd = (25 + dioBoss.phase * 3) * getDiff().spdMult;
        for (let i = 0; i < count; i++) {
          const f = count === 1 ? 0 : (i / (count - 1) - 0.5);
          const ang = baseAng + f * 0.92;
          const dir = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));
          spawnKnife(dioBoss.pos.clone().add(new THREE.Vector3(0, 1.65, 0)).addScaledVector(dir, 1.2), dir.multiplyScalar(spd), false, 0);
        }
      } else if (dioBoss.subStage === 1 && dioBoss.stateTimer <= 0) finishAction(1.05);
    }

    // --- 3) EMBESTIDA DE THE WORLD ---
    else if (dioBoss.action === 'worldDash') {
      dioBoss.stateTimer -= actDt;
      if (dioBoss.subStage === 0) {
        dioBoss.mesh.upper.rotation.x = 0.22;
        if (dioBoss.stateTimer <= 0) {
          dioBoss.subStage = 1; dioBoss.stateTimer = 0.34;
          window.DIO_AUDIO.playMudaPunch(true);
          window.DIO_VFX.spawnGoldRing3D(dioBoss.pos, 9, 0xffd60a, 0.35);
        }
      } else if (dioBoss.subStage === 1) {
        const k = 1 - Math.max(0, dioBoss.stateTimer / 0.34);
        dioBoss.pos.lerpVectors(dioBoss.dashStartPos, dioBoss.targetPos, k);
        if (dioBoss.pos.distanceTo(player.pos) < 2.6 && typeof damagePlayer === 'function') damagePlayer(calcDmg(20), '⚡ Embestida The World', dioBoss.pos);
        if (dioBoss.stateTimer <= 0) {
          dioBoss.subStage = 2; dioBoss.stateTimer = 0.42;
          window.DIO_AUDIO.playRoadRollerImpact(false);
          window.DIO_VFX.spawnGoldRing3D(dioBoss.pos, 16, 0xffea00, 0.55);
          if (window.NEON_VFX) { window.NEON_VFX.addShake(14); window.NEON_VFX.triggerDistortion(0.75, 5.0); }
          if (typeof shakeTimer !== 'undefined') shakeTimer = 0.45;
          if (dioBoss.pos.distanceTo(player.pos) < 6.6 && typeof damagePlayer === 'function') damagePlayer(calcDmg(26), '💥 Onda de Choque The World', dioBoss.pos);
        }
      } else if (dioBoss.stateTimer <= 0) {
        dioBoss.mesh.upper.rotation.x = 0;
        finishAction(1.2);
      }
    }

    // --- 4) TELETRANSPORTE DETRÁS DEL JUGADOR ---
    else if (dioBoss.action === 'teleportBackstab') {
      dioBoss.stateTimer -= actDt;
      if (dioBoss.subStage === 0 && dioBoss.stateTimer <= 0) {
        dioBoss.subStage = 1; dioBoss.stateTimer = 0.40;
        window.DIO_AUDIO.playMudaPunch(true);
        window.DIO_VFX.spawnGoldRing3D(dioBoss.pos, 11, 0xffea00, 0.42);
        const fwd = new THREE.Vector3(Math.sin(dioBoss.rotY), 0, Math.cos(dioBoss.rotY));
        for (let f = 0; f < 4; f++) window.DIO_VFX.spawnMudaFist3D(dioBoss.pos, fwd);
        if (dioBoss.pos.distanceTo(player.pos) < 4.9 && typeof damagePlayer === 'function') damagePlayer(calcDmg(24), '⚡ Golpe Sorpresa de DIO', dioBoss.pos);
      } else if (dioBoss.subStage === 1 && dioBoss.stateTimer <= 0) finishAction(dioBoss.comboNext ? 0.25 : 1.05);
    }

    // --- 5) PILARES DEL JUICIO TEMPORAL ---
    else if (dioBoss.action === 'chronoPillars') {
      dioBoss.stateTimer -= actDt;
      dioBoss.mesh.leftArm.rotation.x = -2.3;
      dioBoss.mesh.rightArm.rotation.x = -2.3;

      if (dioBoss.pillarCountLeft > 0) {
        dioBoss.pillarSpawnTimer -= actDt;
        if (dioBoss.pillarSpawnTimer <= 0) {
          dioBoss.pillarSpawnTimer = 0.34;
          dioBoss.pillarCountLeft--;
          const pPos = player.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.4, 0, (Math.random() - 0.5) * 2.4));
          pPos.y = 0;
          const warnDur = calcWarn(0.66);
          window.DIO_VFX.spawnTelegraphCircle(pPos, 4.0, warnDur, 0xffd60a);
          dioBoss.pillarQueue.push({ pos: pPos, timer: warnDur, radius: 4.0 });
        }
      }
      if (dioBoss.stateTimer <= 0 && dioBoss.pillarCountLeft <= 0) finishAction(1.35);
    }

    // --- 6) LLUVIA CELESTIAL DE CUCHILLOS 360° ---
    else if (dioBoss.action === 'heavenKnives') {
      dioBoss.mesh.leftArm.rotation.set(-0.6, 0, -1.2);
      dioBoss.mesh.rightArm.rotation.set(-0.6, 0, 1.2);
      if (dioBoss.subStage === 0) {
        dioBoss.stateTimer -= actDt;
        dioBoss.heavenKnifeList.forEach(hk => { hk.mesh.rotation.z += actDt * 4; });
        if (dioBoss.stateTimer <= 0) {
          dioBoss.subStage = 1;
          dioBoss.stateTimer = 2.0;
          window.DIO_AUDIO.playKnifeThrow(true);
        }
      } else {
        dioBoss.stateTimer -= actDt;
        for (let i = dioBoss.heavenKnifeList.length - 1; i >= 0; i--) {
          const hk = dioBoss.heavenKnifeList[i];
          if (hk.delay > 0) { hk.delay -= actDt; continue; }
          hk.mesh.position.addScaledVector(hk.vel, actDt);
          if (hk.mesh.position.y <= 0.35) {
            window.DIO_VFX.spawnGoldRing3D(hk.target, 4.2, 0xffd60a, 0.32);
            if (player.pos.distanceTo(hk.target) < 2.2 && typeof damagePlayer === 'function') {
              damagePlayer(calcDmg(18), '🔪 Lluvia Celestial de DIO', hk.target);
            }
            scene.remove(hk.mesh);
            disposeLocalMesh(hk.mesh);
            dioBoss.heavenKnifeList.splice(i, 1);
          }
        }
        if (dioBoss.heavenKnifeList.length === 0 || dioBoss.stateTimer <= 0) {
          clearHeavenKnives();
          dioBoss.pos.y = 0;
          finishAction(1.45);
        }
      }
    }

    // --- 7) RODILLO APLASTANTE ---
    else if (dioBoss.action === 'roadRoller') {
      dioBoss.stateTimer -= actDt;
      if (dioBoss.subStage === 0) {
        const totalW = calcWarn(1.30);
        const k = 1 - Math.max(0, dioBoss.stateTimer / totalW);
        if (dioBoss.rollerObj) {
          dioBoss.rollerObj.position.y = 36 * (1 - k * k);
          dioBoss.pos.set(dioBoss.targetPos.x, dioBoss.rollerObj.position.y + 4.9, dioBoss.targetPos.z);
        }
        if (dioBoss.stateTimer <= 0) {
          dioBoss.subStage = 1; dioBoss.stateTimer = 1.25;
          window.DIO_AUDIO.playRoadRollerImpact(false);
          window.DIO_AUDIO.playMudaBarrage(10, 95);
          window.DIO_VFX.spawnGoldRing3D(dioBoss.targetPos, 17, 0xffd60a, 0.55);
          window.DIO_VFX.triggerMudaOverlay(1.2);
          if (typeof shakeTimer !== 'undefined') shakeTimer = 0.65;
          if (player.pos.distanceTo(dioBoss.targetPos) < 7.8 && typeof damagePlayer === 'function') damagePlayer(calcDmg(34), '🚜 ¡ROADA ROLLA DA!!', dioBoss.targetPos);
        }
      } else if (dioBoss.subStage === 1) {
        dioBoss.pos.set(dioBoss.targetPos.x, 4.9, dioBoss.targetPos.z);
        if (dioBoss.rollerObj) dioBoss.rollerObj.position.y = Math.sin(t * 50) * 0.12;
        dioBoss.mesh.leftArm.rotation.x = -1.6 + Math.sin(t * 46) * 0.85;
        dioBoss.mesh.rightArm.rotation.x = -1.6 - Math.sin(t * 46) * 0.85;
        if (dioBoss.stateTimer <= 0) {
          window.DIO_AUDIO.playRoadRollerImpact(true);
          window.DIO_VFX.triggerFlash('#ffaa00', 0.28);
          window.DIO_VFX.spawnGoldRing3D(dioBoss.targetPos, 24, 0xffaa00, 0.65);
          if (typeof shakeTimer !== 'undefined') shakeTimer = 0.8;
          if (player.pos.distanceTo(dioBoss.targetPos) < 11.4 && typeof damagePlayer === 'function') damagePlayer(calcDmg(30), '💥 ¡Explosión Road Roller!', dioBoss.targetPos);
          clearCombatRoller();
          dioBoss.pos.set(dioBoss.targetPos.x + 7, 0, dioBoss.targetPos.z + 4);
          finishAction(1.55);
        }
      }
    }

    // --- 8) ZA WARUDO DE DIO (CON FAIL-SAFE QUE IMPIDE BUGS PARA SIEMPRE) ---
    else if (dioBoss.action === 'zaWarudo') {
      if (dioBoss.subStage === 0) {
        dioBoss.stateTimer -= actDt;
        if (dioBoss.stateTimer <= 0) {
          dioBoss.subStage = 1;
          dioBoss.zaWarudoElapsed = 0;
          dioBoss.savedPlayerPos.copy(player.pos);
          dioBoss.timeStopKnivesPlaced = 0;
          window.DIO_AUDIO.playTimeStop();
          window.DIO_AUDIO.startClockTick();
          window.DIO_VFX.enterTimeStopVisuals(dioBoss.pos, true);
          window.DIO_VFX.showJojoBanner('⏱️ ¡TOKI WO TOMARE!', 'PREPÁRATE PARA HACER SHIFT AL REANUDAR', 1.8);

          if (window.TIME_MGR) {
            window.TIME_MGR.setEffect('dio_enemy_timestop', {
              priority: window.TIME_MGR.PRIORITIES.DIO_ENEMY_TIMESTOP,
              duration: dioBoss.timeStopMaxDur,
              scales: { player: 0, enemy: 1, projectile: 0, world: 0, camera: 1, ui: 1 },
              onEnd: () => { forceExitDioTimeStop(true); }
            });
          }
        }
      } else if (dioBoss.subStage === 1) {
        dioBoss.zaWarudoElapsed += rawDt;
        player.pos.lerp(dioBoss.savedPlayerPos, Math.min(1, rawDt * 14));

        const prog = Math.min(1, dioBoss.zaWarudoElapsed / Math.max(0.5, dioBoss.timeStopMaxDur));
        const totalKnives = dioBoss.phase === 3 ? 14 : 10;
        const expected = Math.floor(prog * totalKnives);

        if (expected > dioBoss.timeStopKnivesPlaced && dioBoss.timeStopKnivesPlaced < totalKnives) {
          const idx = dioBoss.timeStopKnivesPlaced++;
          if (idx !== 0) {
            const ang = (idx / totalKnives) * Math.PI * 2 + player.rotY;
            const kPos = new THREE.Vector3(dioBoss.savedPlayerPos.x + Math.sin(ang) * 6.8, 1.45 + (idx % 2) * 0.35, dioBoss.savedPlayerPos.z + Math.cos(ang) * 6.8);
            const kVel = dioBoss.savedPlayerPos.clone().add(new THREE.Vector3(0, 1.3, 0)).sub(kPos).normalize().multiplyScalar(27);
            spawnKnife(kPos, kVel, true, 0);
            window.DIO_AUDIO.playKnifeThrow(false);
            dioBoss.pos.set(dioBoss.savedPlayerPos.x + Math.sin(ang + 0.5) * 9.5, 0, dioBoss.savedPlayerPos.z + Math.cos(ang + 0.5) * 9.5);
          }
        }

        // Fail-safe absoluto: si se perdió el efecto en TIME_MGR o superó la duración, sale limpio
        const stillInTS = window.TIME_MGR ? window.TIME_MGR.hasEffect('dio_enemy_timestop') : false;
        if (!stillInTS || dioBoss.zaWarudoElapsed >= dioBoss.timeStopMaxDur + 0.35) {
          forceExitDioTimeStop(true);
        }
      }
    }

    // --- 9) SPACE RIPPER STINGY EYES ---
    else if (dioBoss.action === 'eyeBeams') {
      dioBoss.stateTimer -= actDt;
      if (dioBoss.subStage === 0 && dioBoss.stateTimer <= 0) {
        dioBoss.subStage = 1; dioBoss.stateTimer = 0.48;
        const eyeOrig = dioBoss.pos.clone().add(new THREE.Vector3(0, 2.15, 0));
        window.DIO_VFX.spawnEyeBeams3D(eyeOrig, dioBoss.aimDir, 38);
        window.DIO_AUDIO.playEyeBeam();
        if (typeof shakeTimer !== 'undefined') shakeTimer = 0.35;

        const rel = player.pos.clone().add(new THREE.Vector3(0, 1.0, 0)).sub(eyeOrig);
        const proj = rel.dot(dioBoss.aimDir);
        if (proj > 0 && proj < 38) {
          const perpDist = rel.sub(dioBoss.aimDir.clone().multiplyScalar(proj)).length();
          if (perpDist < 1.8 && typeof damagePlayer === 'function') damagePlayer(calcDmg(26), '👁️ Space Ripper Stingy Eyes', dioBoss.pos);
        }
      } else if (dioBoss.subStage === 1 && dioBoss.stateTimer <= 0) {
        dioBoss.mesh.setEyeGlow(dioBoss.phase === 3);
        finishAction(1.2);
      }
    }
  }

  function updatePendingPillars(enemyDt) {
    if (enemyDt <= 0.00001 || dioBoss.pillarQueue.length === 0) return;
    for (let i = dioBoss.pillarQueue.length - 1; i >= 0; i--) {
      const p = dioBoss.pillarQueue[i];
      p.timer -= enemyDt;
      if (p.timer <= 0) {
        window.DIO_VFX.spawnChronoPillar3D(p.pos, p.radius, 0.9);
        window.DIO_AUDIO.playRoadRollerImpact(false);
        if (typeof shakeTimer !== 'undefined') shakeTimer = Math.max(shakeTimer, 0.3);
        if (player.pos.distanceTo(p.pos) < p.radius + 0.5 && typeof damagePlayer === 'function') {
          damagePlayer(calcDmg(28), '🏛️ Pilar del Juicio Temporal', p.pos);
        }
        dioBoss.pillarQueue.splice(i, 1);
      }
    }
  }

  function finishAction(baseCd) {
    dioBoss.action = 'stalk';
    dioBoss.subStage = 0;
    dioBoss.globalCD = baseCd * getPhaseScale().cd * getDiff().cdMult;
    if (dioBoss.mesh) {
      dioBoss.mesh.leftArm.rotation.set(0, 0, 0);
      dioBoss.mesh.rightArm.rotation.set(0, 0, 0);
      dioBoss.mesh.upper.rotation.x = 0;
    }
  }

  function updateKnives(projDt, uiDt) {
    for (let i = dioBoss.knives.length - 1; i >= 0; i--) {
      const k = dioBoss.knives[i];
      if (k.frozen) { k.mesh.rotation.z += uiDt * 4; continue; }
      if (projDt <= 0.00001) continue;
      if (k.delayLaunch > 0) { k.delayLaunch -= projDt; continue; }
      k.life -= projDt;
      k.mesh.position.addScaledVector(k.vel, projDt);
      const pCenter = player.pos.clone().add(new THREE.Vector3(0, 1.15, 0));
      if (k.mesh.position.distanceTo(pCenter) < 1.15) {
        if (typeof damagePlayer === 'function') damagePlayer(k.dmg, '🔪 Cuchillo de DIO', k.mesh.position);
        scene.remove(k.mesh); disposeLocalMesh(k.mesh); dioBoss.knives.splice(i, 1);
        continue;
      }
      if (k.life <= 0) { scene.remove(k.mesh); disposeLocalMesh(k.mesh); dioBoss.knives.splice(i, 1); }
    }
  }

  function setDifficulty(level) {
    if (!DIFFICULTY_PRESETS[level]) return;
    config.difficulty = level;
    if (dioBoss.active) {
      const pct = dioBoss.hp / Math.max(1, dioBoss.maxHp);
      dioBoss.maxHp = DIFFICULTY_PRESETS[level].maxHp;
      dioBoss._scaledMaxHp = dioBoss.maxHp;
      dioBoss.hp = Math.max(1, Math.round(dioBoss.maxHp * pct));
      updateBossHud();
    }
  }

  function setAttackEnabled(attackKey, enabled) {
    if (Object.prototype.hasOwnProperty.call(config.enabledAttacks, attackKey)) config.enabledAttacks[attackKey] = !!enabled;
  }

  function restoreDefaults() {
    config.difficulty = DEFAULT_CONFIG.difficulty;
    Object.keys(DEFAULT_CONFIG.enabledAttacks).forEach(k => { config.enabledAttacks[k] = DEFAULT_CONFIG.enabledAttacks[k]; });
    if (dioBoss.active) setDifficulty(config.difficulty);
  }

  return {
    DIO_SPAWN_POS,
    DIFFICULTY_PRESETS,
    config,
    dioBoss,
    playerTimeStop,
    initWorldActors,
    startDioBossFight,
    resetDioFight,
    forceExitDioTimeStop,
    damageDio,
    castPlayerZaWarudo,
    update,
    setDifficulty,
    setAttackEnabled,
    restoreDefaults,
    isTimeStopped: () => window.TIME_MGR ? window.TIME_MGR.isTimeStopped() : false
  };
})();