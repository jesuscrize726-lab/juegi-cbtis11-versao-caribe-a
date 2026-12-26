// =================================================================================================
// CBTIS 011 — GESTOR DE TIEMPO CENTRAL CON PRIORIDADES (js/core/time_manager.js)
// Controla Detener el Tiempo (DIO), Cámara Lenta (Kamehameha), Crono-Z y SlowMo sin colisiones.
// =================================================================================================
(function initTimeManager() {
  'use strict';

  if (window.TIME_MGR && window.TIME_MGR._ready) return;

  // Prioridades fijas (mayor número = mayor prioridad)
  const PRIORITIES = {
    DIO_ENEMY_TIMESTOP: 110,   // DIO detiene el tiempo contra el jugador
    PLAYER_ZAWARUDO: 100,      // El jugador detiene el tiempo (enemigos/proyectiles = 0)
    KAMEHAMEHA_SLOWMO: 80,     // Cámara lenta cinematográfica en Fase 5 (Impacto)
    PLAYER_CHRONO: 60,         // Crono-Z del jugador (enemigos = 0.25)
    COMBAT_SLOWMO: 40          // SlowMo de esquive perfecto / QTE
  };

  // Canales independientes de tiempo
  const CHANNELS = ['player', 'enemy', 'projectile', 'world', 'camera', 'ui'];

  const effects = new Map();
  const frozenSnapshots = new WeakMap();
  const frozenEntities = new Set();

  let gameTime = 0;       // Tiempo real acumulado en juego (en segundos)
  let worldTime = 0;      // Tiempo escalado del mundo
  let lastRawDt = 0.016;
  let activeTopId = null;

  // Escalas efectivas actuales por canal
  const currentScales = {
    player: 1,
    enemy: 1,
    projectile: 1,
    world: 1,
    camera: 1,
    ui: 1
  };

  // Congela una entidad guardando su velocidad/posición/estado para restaurarlos al terminar
  function freezeEntity(entity) {
    if (!entity || frozenSnapshots.has(entity)) return;
    const snap = {
      velX: typeof entity.velX === 'number' ? entity.velX : null,
      velY: typeof entity.velY === 'number' ? entity.velY : null,
      velZ: typeof entity.velZ === 'number' ? entity.velZ : null,
      vel: entity.vel && typeof entity.vel.clone === 'function' ? entity.vel.clone() : null,
      pos: entity.pos && typeof entity.pos.clone === 'function' ? entity.pos.clone() : null,
      meshPos: entity.mesh && entity.mesh.position && typeof entity.mesh.position.clone === 'function'
        ? entity.mesh.position.clone()
        : null,
      speed: typeof entity.speed === 'number' ? entity.speed : null,
      animPhase: entity.mesh && typeof entity.mesh.walkPhase === 'number' ? entity.mesh.walkPhase : null
    };
    frozenSnapshots.set(entity, snap);
    frozenEntities.add(entity);
  }

  // Restaura todas las entidades congeladas al reanudar el tiempo
  function restoreAllFrozenEntities() {
    frozenEntities.forEach(entity => {
      const snap = frozenSnapshots.get(entity);
      if (!snap || !entity) return;
      // Solo restauramos velocidad/animación; si la entidad recibió daño o empujón mientras estaba congelada, se respeta su posición
      if (snap.velX !== null && Number.isFinite(snap.velX)) entity.velX = snap.velX;
      if (snap.velY !== null && Number.isFinite(snap.velY)) entity.velY = snap.velY;
      if (snap.velZ !== null && Number.isFinite(snap.velZ)) entity.velZ = snap.velZ;
      if (snap.vel && entity.vel && typeof entity.vel.copy === 'function') {
        entity.vel.copy(snap.vel);
      }
      if (snap.speed !== null && Number.isFinite(snap.speed)) entity.speed = snap.speed;
      if (snap.animPhase !== null && entity.mesh) entity.mesh.walkPhase = snap.animPhase;
      frozenSnapshots.delete(entity);
    });
    frozenEntities.clear();
  }

  // Captura proyectiles y jefes activos cuando enemy/projectile llegan a escala 0
  function captureActiveFreezables() {
    if (typeof enemyProjectiles !== 'undefined' && Array.isArray(enemyProjectiles)) {
      for (let i = 0; i < enemyProjectiles.length; i++) {
        if (enemyProjectiles[i]) freezeEntity(enemyProjectiles[i]);
      }
    }
    if (typeof projectiles !== 'undefined' && Array.isArray(projectiles)) {
      for (let i = 0; i < projectiles.length; i++) {
        if (projectiles[i] && projectiles[i].fromEnemy) freezeEntity(projectiles[i]);
      }
    }
    const candidates = [
      typeof bully !== 'undefined' ? bully : null,
      typeof hulkBoss !== 'undefined' ? hulkBoss : null,
      typeof electroBoss !== 'undefined' ? electroBoss : null,
      typeof psychoAlonso !== 'undefined' ? psychoAlonso : null,
      typeof sansBoss !== 'undefined' ? sansBoss : null,
      typeof hellDemon !== 'undefined' ? hellDemon : null
    ];
    for (let i = 0; i < candidates.length; i++) {
      if (candidates[i] && (candidates[i].active || candidates[i].alive)) {
        freezeEntity(candidates[i]);
      }
    }
    if (typeof hellImps !== 'undefined' && Array.isArray(hellImps)) {
      for (let i = 0; i < hellImps.length; i++) {
        if (hellImps[i] && hellImps[i].alive) freezeEntity(hellImps[i]);
      }
    }
    if (typeof gammaMinions !== 'undefined' && Array.isArray(gammaMinions)) {
      for (let i = 0; i < gammaMinions.length; i++) {
        if (gammaMinions[i]) freezeEntity(gammaMinions[i]);
      }
    }
  }

  // Recomputa las escalas ganadoras según prioridad (sin pisarse entre sí)
  function recomputeScales() {
    const prevEnemyFrozen = currentScales.enemy === 0;
    const winnerByChannel = {};
    CHANNELS.forEach(ch => {
      currentScales[ch] = 1;
      winnerByChannel[ch] = -Infinity;
    });

    let highestPriority = -Infinity;
    let topId = null;

    effects.forEach((ef, id) => {
      if (ef.priority > highestPriority) {
        highestPriority = ef.priority;
        topId = id;
      }
      for (let i = 0; i < CHANNELS.length; i++) {
        const ch = CHANNELS[i];
        if (typeof ef.scales[ch] === 'number' && ef.priority >= winnerByChannel[ch]) {
          winnerByChannel[ch] = ef.priority;
          currentScales[ch] = ef.scales[ch];
        }
      }
    });

    activeTopId = topId;

    const nowEnemyFrozen = currentScales.enemy === 0;
    if (!prevEnemyFrozen && nowEnemyFrozen) {
      captureActiveFreezables();
    } else if (prevEnemyFrozen && !nowEnemyFrozen) {
      restoreAllFrozenEntities();
    }
  }

  // Registra o actualiza un efecto temporal con duración basada en tiempo acumulado
  function setEffect(id, {
    priority = 50,
    duration = 1.0,
    scales = {},
    onEnd = null,
    meta = null
  } = {}) {
    const safeScales = {
      player: typeof scales.player === 'number' ? scales.player : undefined,
      enemy: typeof scales.enemy === 'number' ? scales.enemy : undefined,
      projectile: typeof scales.projectile === 'number' ? scales.projectile : undefined,
      world: typeof scales.world === 'number' ? scales.world : undefined,
      camera: typeof scales.camera === 'number' ? scales.camera : 1,
      ui: typeof scales.ui === 'number' ? scales.ui : 1
    };

    effects.set(id, {
      id,
      priority,
      duration: Math.max(0.01, Number(duration) || 0.01),
      elapsed: 0,
      scales: safeScales,
      onEnd,
      meta
    });
    recomputeScales();
  }

  function clearEffect(id, invokeOnEnd = false) {
    const ef = effects.get(id);
    if (!ef) return;
    effects.delete(id);
    recomputeScales();
    if (invokeOnEnd && typeof ef.onEnd === 'function') {
      try { ef.onEnd(); } catch (_) {}
    }
  }

  function clearAll() {
    effects.clear();
    recomputeScales();
    restoreAllFrozenEntities();
  }

  // Avanza todos los temporizadores usando tiempo de juego acumulado (jamás setTimeout)
  function step(rawDt) {
    const clamped = Number.isFinite(rawDt) ? Math.min(0.05, Math.max(0.0001, rawDt)) : 0.016;
    lastRawDt = clamped;
    gameTime += clamped;

    // Sincronizar efectos legados del juego (chronoTimer y slowMo) con el gestor central
    if (typeof state !== 'undefined' && state && state.chronoTimer > 0) {
      if (!effects.has('player_chrono')) {
        setEffect('player_chrono', {
          priority: PRIORITIES.PLAYER_CHRONO,
          duration: state.chronoTimer,
          scales: { enemy: 0.25, projectile: 0.25, world: 0.85, player: 1, camera: 1, ui: 1 }
        });
      } else {
        const ef = effects.get('player_chrono');
        ef.duration = ef.elapsed + state.chronoTimer;
      }
    } else if (effects.has('player_chrono')) {
      clearEffect('player_chrono', false);
    }

    if (typeof slowMo !== 'undefined' && slowMo > 0) {
      if (!effects.has('combat_slowmo')) {
        setEffect('combat_slowmo', {
          priority: PRIORITIES.COMBAT_SLOWMO,
          duration: slowMo,
          scales: { player: 0.55, enemy: 0.35, projectile: 0.35, world: 0.35, camera: 1, ui: 1 }
        });
      } else {
        const ef = effects.get('combat_slowmo');
        ef.duration = ef.elapsed + slowMo;
      }
    } else if (effects.has('combat_slowmo')) {
      clearEffect('combat_slowmo', false);
    }

    // Avanzar duraciones por tiempo acumulado
    const finished = [];
    effects.forEach((ef, id) => {
      if (id === 'player_chrono' || id === 'combat_slowmo') return;
      ef.elapsed += clamped;
      if (ef.elapsed >= ef.duration) {
        finished.push(ef);
      }
    });

    if (finished.length > 0) {
      for (let i = 0; i < finished.length; i++) {
        effects.delete(finished[i].id);
      }
      recomputeScales();
      for (let i = 0; i < finished.length; i++) {
        if (typeof finished[i].onEnd === 'function') {
          try { finished[i].onEnd(); } catch (_) {}
        }
      }
    }

    // Si enemigos/proyectiles están congelados en 0, asegurar que nuevos proyectiles queden congelados
    if (currentScales.enemy === 0 || currentScales.projectile === 0) {
      captureActiveFreezables();
    }

    worldTime += clamped * currentScales.world;
    return clamped;
  }

  function getScale(channel = 'world') {
    return typeof currentScales[channel] === 'number' ? currentScales[channel] : 1;
  }

  function getDelta(channel = 'world', rawDt = lastRawDt) {
    return rawDt * getScale(channel);
  }

  function hasEffect(id) {
    return effects.has(id);
  }

  function getRemaining(id) {
    const ef = effects.get(id);
    return ef ? Math.max(0, ef.duration - ef.elapsed) : 0;
  }

  function isTimeStopped() {
    return currentScales.enemy === 0 || currentScales.projectile === 0;
  }

  function isEnemyTimeStopActive() {
    return effects.has('dio_enemy_timestop');
  }

  function isPlayerTimeStopActive() {
    return effects.has('player_zawarudo');
  }

  window.TIME_MGR = {
    _ready: true,
    PRIORITIES,
    setEffect,
    clearEffect,
    clearAll,
    step,
    getScale,
    getDelta,
    hasEffect,
    getRemaining,
    isTimeStopped,
    isEnemyTimeStopActive,
    isPlayerTimeStopActive,
    freezeEntity,
    restoreAllFrozenEntities,
    getGameTime: () => gameTime,
    getWorldTime: () => worldTime,
    getLastRawDt: () => lastRawDt,
    getActiveTopId: () => activeTopId
  };
})();