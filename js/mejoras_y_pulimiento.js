// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MEJORAS_Y_PULIMIENTO.JS (EDICIÓN UNIFICADA v8)
// PARTE 1 DE 7: NÚCLEO U10 v8, SYNC HUD/RELOJ NATIVO, GUARDADO CON PROPS + EXPORT/IMPORT JSON,
//               CONFIRMACIÓN SEGURA (UIController.askConfirm), TALENTOS Y BUGFIXER RESPETUOSO
// =================================================================================================
// Compatibilidad directa con:
//   index.html v8, styles.css v8, main.js v8, mapa.js v8, audio.js v8
// Orden de carga: audio.js -> mapa.js -> personajes.js -> cinematicas.js -> main.js -> mejoras_y_pulimiento.js
// =================================================================================================

(function initUltimatePart1() {
  'use strict';

  if (window.U10 && window.U10._part1Loaded) return;

  // ===============================================================================================
  // 1. ESPACIO DE NOMBRES MAESTRO (window.U10) Y CONFIGURACIÓN GLOBAL v8
  // ===============================================================================================
  const U10 = (window.U10 = window.U10 || {});
  U10._part1Loaded = true;
  U10.version = '8.0.0-UNIFIED-ULTRA';
  U10.booted = false;
  U10.debugLog = [];
  U10.modules = {};
  U10.disposables = new Set();

  U10.CONFIG = {
    AUTO_SAVE_INTERVAL_SEC: 35,
    CLOCK_REAL_SECONDS_PER_GAME_HOUR: 28,
    MAX_SAVE_SLOTS: 3,
    SAVE_PREFIX: 'cbtis011_u10_slot_',
    GLOBAL_META_KEY: 'cbtis011_u10_global_meta',
    TALENTS_MAX_RANK: 5,
    HUD_SYNC_MS: 120,
    AMBIENT_STUDENT_COUNT: 18,
    MOON_GRAVITY: 7.4,
    EARTH_GRAVITY: 22.0,
    MOON_CENTER: { x: 0, y: 210, z: -260 },
    CENTRO_CENTER: { x: 0, y: 0, z: 220 },
    MOLE_TUNNEL_CENTER: { x: -240, y: 0, z: -120 }
  };

  U10.log = function (tag, msg, level = 'info') {
    const entry = {
      ts: new Date().toLocaleTimeString('es-MX', { hour12: false }),
      tag,
      msg,
      level
    };
    U10.debugLog.unshift(entry);
    if (U10.debugLog.length > 80) U10.debugLog.pop();
    if (level === 'error' && typeof console !== 'undefined' && console.warn) {
      console.warn(`[U10:${tag}]`, msg);
    }
  };

  U10.safe = function (tag, fn, fallback = null) {
    try {
      return fn();
    } catch (err) {
      U10.log(tag, err && err.message ? err.message : String(err), 'error');
      return fallback;
    }
  };

  U10.track3D = function (obj) {
    if (!obj || typeof scene === 'undefined') return obj;
    scene.add(obj);
    U10.disposables.add(obj);
    return obj;
  };

  U10.dispose3D = function (obj) {
    if (!obj) return;
    try {
      if (obj.parent) obj.parent.remove(obj);
      else if (typeof scene !== 'undefined') scene.remove(obj);
      obj.traverse(ch => {
        if (ch.geometry && typeof ch.geometry.dispose === 'function') ch.geometry.dispose();
        if (ch.material) {
          if (Array.isArray(ch.material)) {
            ch.material.forEach(m => { if (m && typeof m.dispose === 'function') m.dispose(); });
          } else if (typeof ch.material.dispose === 'function') {
            ch.material.dispose();
          }
        }
      });
    } catch (_) {}
    U10.disposables.delete(obj);
  };

  U10.escapeHtml = function (str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  // Mantiene coherencia entre inTunnel (audio.js/main.js v8) e inMoleTunnel (U10)
  U10.isInTunnel = function () {
    return typeof state !== 'undefined' && Boolean(state.inTunnel || state.inMoleTunnel);
  };

  U10.setTunnelFlag = function (active) {
    if (typeof state === 'undefined') return;
    const val = Boolean(active);
    state.inTunnel = val;
    state.inMoleTunnel = val;
  };

  // Wrapper compatible para UIController.askConfirm (soporta Promise o callback)
  U10.confirmAction = function ({ title = 'Confirmar acción', message = '¿Seguro?', confirmText = 'Confirmar', cancelText = 'Cancelar', danger = false } = {}, onConfirmed) {
    const ui = window.UIController;
    if (ui && typeof ui.askConfirm === 'function') {
      try {
        let called = false;
        const fire = () => {
          if (called) return;
          called = true;
          if (typeof onConfirmed === 'function') onConfirmed();
        };
        const ret = ui.askConfirm({
          title,
          message,
          body: message,
          confirmText,
          cancelText,
          danger,
          onConfirm: fire
        });
        if (ret && typeof ret.then === 'function') {
          ret.then(ok => { if (ok) fire(); }).catch(() => {});
          return;
        }
        // Si la implementación invocó onConfirm síncronamente o devolvió boolean explícito
        if (ret === true) fire();
        return;
      } catch (_) {}
    }
    if (typeof window.confirm === 'function' && window.confirm(`${title}\n\n${message}`)) {
      if (typeof onConfirmed === 'function') onConfirmed();
    }
  };

  // ===============================================================================================
  // 2. EXTENSIONES DEFENSIVAS DEL ESTADO GLOBAL (state)
  // ===============================================================================================
  U10.ensureStateFields = function () {
    if (typeof state === 'undefined') return;
    const defaults = {
      // Dimensión Lunar (Proyecto Cuvontes)
      inMoon: false,
      moonQuestStarted: false,
      moonPartsFound: 0,
      moonPartsSet: new Set(),
      rocketBuilt: false,
      moonBossDefeated: false,
      lunarGravityPower: false,
      // Expansión Hermosillo (Centro + Túnel Topo)
      inCentro: false,
      inTunnel: false,
      inMoleTunnel: false,
      moleBossDefeated: false,
      molesDefeated: 0,
      centroVisited: false,
      catedralEggFound: false,
      // Auto con Armas
      carTurretAmmo: 100,
      carEmpCD: 0,
      carPatrolsDestroyed: 0,
      carChaseActive: false,
      // Minijuegos Pro
      hoopsBlitzBest: 0,
      skateRingBest: 0,
      hackTerminalWins: 0,
      volleyMatchScoreA: 0,
      volleyMatchScoreB: 0,
      volleyMatchesWon: 0,
      // Talentos, Skins y Tiempo Escolar
      talentPoints: 1,
      talents: {
        vitality: 0,
        power: 0,
        agility: 0,
        greed: 0,
        cooldown: 0,
        shieldMaster: 0
      },
      activeSkin: 'default',
      unlockedSkins: ['default'],
      activeAura: 'none',
      unlockedAuras: ['none'],
      // Reloj y Ciclo Dinámico
      autoDayNight: false,
      schoolHour: 9.5,
      hermosilloTempC: 39,
      currentWeather: 'day',
      // Eventos Dinámicos
      worldEventsCompleted: 0,
      loyaltyScore: 50,
      // Final 8 Secreto
      lunarEndingUnlocked: false
    };

    Object.keys(defaults).forEach(k => {
      if (state[k] === undefined || state[k] === null) {
        state[k] = defaults[k];
      }
    });
    if (!(state.moonPartsSet instanceof Set)) {
      state.moonPartsSet = new Set(Array.isArray(state.moonPartsSet) ? state.moonPartsSet : []);
    }
    if (!state.talents || typeof state.talents !== 'object') {
      state.talents = Object.assign({}, defaults.talents);
    }
    if (!Array.isArray(state.unlockedSkins)) state.unlockedSkins = ['default'];
    if (!Array.isArray(state.unlockedAuras)) state.unlockedAuras = ['none'];

    // Alinear ambos flags de túnel
    const tun = Boolean(state.inTunnel || state.inMoleTunnel);
    state.inTunnel = tun;
    state.inMoleTunnel = tun;
  };

  // ===============================================================================================
  // 3. TELEMETRÍA Y ESTADÍSTICAS GLOBALES DEL JUGADOR (U10.stats)
  // ===============================================================================================
  U10.stats = {
    data: {
      totalDamageDealt: 0,
      totalDamageTaken: 0,
      totalMoneyEarned: 0,
      totalMoneySpent: 0,
      qteCritsLanded: 0,
      perfectDodges: 0,
      distanceWalkedM: 0,
      distanceDrivenM: 0,
      jumpsPerformed: 0,
      dashesPerformed: 0,
      bossesDefeatedCount: 0,
      kamejasFired: 0,
      genkidamasFired: 0,
      turretShotsFired: 0,
      empBlastsFired: 0,
      highestCombo: 0,
      highestStyleRank: 'D',
      sessionsPlayed: 1
    },
    _lastPos: null,

    loadGlobal() {
      U10.safe('stats.load', () => {
        const raw = localStorage.getItem(U10.CONFIG.GLOBAL_META_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.stats) {
            Object.assign(this.data, parsed.stats);
            this.data.sessionsPlayed = (this.data.sessionsPlayed || 0) + 1;
          }
        }
      });
    },

    saveGlobal() {
      U10.safe('stats.save', () => {
        localStorage.setItem(U10.CONFIG.GLOBAL_META_KEY, JSON.stringify({
          stats: this.data,
          updatedAt: Date.now()
        }));
      });
    },

    trackMovement(dt) {
      void dt;
      if (typeof player === 'undefined' || !player || !player.pos || typeof state === 'undefined' || !state.started) return;
      if (!this._lastPos) {
        this._lastPos = player.pos.clone();
        return;
      }
      const d = player.pos.distanceTo(this._lastPos);
      if (d > 0.02 && d < 18) {
        if (state.inCar) this.data.distanceDrivenM += d;
        else this.data.distanceWalkedM += d;
      }
      this._lastPos.copy(player.pos);

      if ((state.combo || 0) > this.data.highestCombo) {
        this.data.highestCombo = state.combo;
      }
      if (typeof styleSys !== 'undefined' && styleSys && styleSys.ranks && styleSys.ranks[styleSys.rankIdx]) {
        const curCode = styleSys.ranks[styleSys.rankIdx].code;
        const order = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
        if (order.indexOf(curCode) > order.indexOf(this.data.highestStyleRank)) {
          this.data.highestStyleRank = curCode;
        }
      }
    },

    getSummaryHTML() {
      const d = this.data;
      return `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:8px;">
          <div class="codex-card"><div class="codex-card-title">⚔️ Combate</div><div class="codex-text">
            Daño total: <b>${Math.round(d.totalDamageDealt).toLocaleString()}</b><br>
            Críticos QTE: <b>${d.qteCritsLanded}</b><br>
            Esquives Perfectos: <b>${d.perfectDodges}</b><br>
            Combo Máx: <b>x${d.highestCombo}</b> (${U10.escapeHtml(d.highestStyleRank)})
          </div></div>
          <div class="codex-card electro-card"><div class="codex-card-title">🏃 Exploración</div><div class="codex-text">
            A pie / Skate: <b>${Math.round(d.distanceWalkedM)} m</b><br>
            En Supercar: <b>${Math.round(d.distanceDrivenM)} m</b><br>
            Saltos: <b>${d.jumpsPerformed}</b> • Dashes: <b>${d.dashesPerformed}</b><br>
            Tiempo: <b>${Math.floor((state.playTime || 0) / 60)}m ${Math.floor((state.playTime || 0) % 60)}s</b>
          </div></div>
          <div class="codex-card hulk-card"><div class="codex-card-title">🔥 Técnicas Supremas</div><div class="codex-text">
            Kamejas lanzados: <b>${d.kamejasFired}</b><br>
            Genkidamas: <b>${d.genkidamasFired}</b><br>
            Disparos Torreta: <b>${d.turretShotsFired}</b><br>
            Pulsos EMP: <b>${d.empBlastsFired}</b>
          </div></div>
          <div class="codex-card boss-card"><div class="codex-card-title">💵 Economía y Récords</div><div class="codex-text">
            Ganado: <b>$${Math.round(d.totalMoneyEarned).toLocaleString()}</b><br>
            Gastado: <b>$${Math.round(d.totalMoneySpent).toLocaleString()}</b><br>
            Jefes vencidos: <b>${d.bossesDefeatedCount}</b><br>
            Eventos Mundo: <b>${state.worldEventsCompleted || 0}</b>
          </div></div>
        </div>
      `;
    }
  };

  // ===============================================================================================
  // 4. SISTEMA DE GUARDADO PERSISTENTE v8 (PROPS 3D, EXPORT/IMPORT JSON Y ASKCONFIRM)
  // ===============================================================================================
  U10.saveSystem = {
    autoTimer: 0,
    lastSaveLabel: 'Sin guardar aún',

    _getBodoqueList() {
      if (typeof bodoqueTrashItems !== 'undefined' && Array.isArray(bodoqueTrashItems)) return bodoqueTrashItems;
      if (typeof window.bodoqueTrashItems !== 'undefined' && Array.isArray(window.bodoqueTrashItems)) return window.bodoqueTrashItems;
      return null;
    },

    _captureWorldPropsFlags() {
      const pranksFlags = (typeof pranks !== 'undefined' && Array.isArray(pranks))
        ? pranks.map(p => Boolean(p && p.done))
        : [];
      const bodoqueList = this._getBodoqueList();
      const bodoqueFlags = bodoqueList
        ? bodoqueList.map(it => Boolean(it && (it.collected || it.done || it.taken)))
        : [];
      const hellSoulsFlags = (typeof hellSouls !== 'undefined' && Array.isArray(hellSouls))
        ? hellSouls.map(s => Boolean(s && s.collected))
        : [];
      const hellImpsFlags = (typeof hellImps !== 'undefined' && Array.isArray(hellImps))
        ? hellImps.map(imp => Boolean(imp && !imp.alive))
        : [];
      const demonAlive = (typeof hellDemon !== 'undefined' && hellDemon) ? Boolean(hellDemon.alive) : !state.hellQuestDone;
      const demonHp = (typeof hellDemon !== 'undefined' && hellDemon)
        ? Math.max(0, Math.round(hellDemon.hp || 0))
        : (state.hellQuestDone ? 0 : 1850);

      return {
        pranksFlags,
        bodoqueFlags,
        hellSoulsFlags,
        hellImpsFlags,
        demonAlive,
        demonHp
      };
    },

    syncWorldPropsFromState(savedProps = null) {
      U10.safe('syncWorldProps', () => {
        // 1) Travesuras (pranks)
        if (typeof pranks !== 'undefined' && Array.isArray(pranks)) {
          const flags = savedProps && Array.isArray(savedProps.pranksFlags) ? savedProps.pranksFlags : null;
          let countDone = 0;
          pranks.forEach((p, idx) => {
            if (!p) return;
            const done = flags ? Boolean(flags[idx]) : (idx < (state.pranksDone || 0));
            p.done = done;
            if (done) countDone++;
            if (p.mesh) p.mesh.visible = !done;
            if (p.marker) p.marker.visible = !done;
            if (p.tag) p.tag.visible = !done;
          });
          if (flags) state.pranksDone = countDone;
        }

        // 2) Basura de Juan Carlos Bodoque (bodoqueTrashItems)
        const bodoqueList = this._getBodoqueList();
        if (bodoqueList) {
          const flags = savedProps && Array.isArray(savedProps.bodoqueFlags) ? savedProps.bodoqueFlags : null;
          let found = 0;
          bodoqueList.forEach((it, idx) => {
            if (!it) return;
            const taken = flags
              ? Boolean(flags[idx])
              : (Boolean(state.bodoqueDone) || idx < (state.bodoqueTrashFound || 0));
            it.collected = taken;
            if ('done' in it) it.done = taken;
            if ('taken' in it) it.taken = taken;
            if (taken) found++;
            if (it.mesh) it.mesh.visible = !taken;
            if (it.group) it.group.visible = !taken;
            if (it.tag) it.tag.visible = !taken;
          });
          if (flags) state.bodoqueTrashFound = found;
        }

        // 3) Boletas Perdidas del Inframundo (hellSouls)
        if (typeof hellSouls !== 'undefined' && Array.isArray(hellSouls)) {
          const flags = savedProps && Array.isArray(savedProps.hellSoulsFlags) ? savedProps.hellSoulsFlags : null;
          let collected = 0;
          hellSouls.forEach((s, idx) => {
            if (!s) return;
            const done = flags
              ? Boolean(flags[idx])
              : (Boolean(state.hellQuestDone) || idx < (state.hellSoulsFound || 0));
            s.collected = done;
            if (done) collected++;
            if (s.mesh) s.mesh.visible = !done;
            if (s.group) s.group.visible = !done;
            if (s.tag) s.tag.visible = !done;
            if (s.light) s.light.visible = !done;
          });
          if (flags) state.hellSoulsFound = collected;
        }

        // 4) Demonios menores del Inframundo (hellImps)
        if (typeof hellImps !== 'undefined' && Array.isArray(hellImps)) {
          const flags = savedProps && Array.isArray(savedProps.hellImpsFlags) ? savedProps.hellImpsFlags : null;
          let deadCount = 0;
          hellImps.forEach((imp, idx) => {
            if (!imp) return;
            const dead = flags
              ? Boolean(flags[idx])
              : (Boolean(state.hellQuestDone) || idx < (state.hellImpsDefeated || 0));
            imp.alive = !dead;
            if (dead) {
              deadCount++;
              imp.hp = 0;
            } else if (!imp.hp || imp.hp <= 0) {
              imp.hp = imp.maxHp || 120;
            }
            if (imp.mesh && imp.mesh.root) imp.mesh.root.visible = !dead;
            else if (imp.mesh) imp.mesh.visible = !dead;
            if (imp.tag) imp.tag.visible = !dead;
          });
          if (flags) state.hellImpsDefeated = deadCount;
        }

        // 5) Jefe Señor Demonio (hellDemon — 1,850 HP • 5 Fases unificados v8)
        if (typeof hellDemon !== 'undefined' && hellDemon) {
          hellDemon.maxHp = 1850;
          const shouldBeAlive = savedProps && typeof savedProps.demonAlive === 'boolean'
            ? (savedProps.demonAlive && !state.hellQuestDone)
            : !state.hellQuestDone;
          hellDemon.alive = shouldBeAlive;
          if (!shouldBeAlive) {
            hellDemon.hp = 0;
            if (hellDemon.mesh && hellDemon.mesh.root) hellDemon.mesh.root.visible = false;
            else if (hellDemon.mesh) hellDemon.mesh.visible = false;
            if (hellDemon.tag) hellDemon.tag.visible = false;
          } else {
            const restoredHp = (savedProps && savedProps.demonHp > 0) ? savedProps.demonHp : 1850;
            hellDemon.hp = Math.min(1850, restoredHp);
            if (hellDemon.mesh && hellDemon.mesh.root) hellDemon.mesh.root.visible = true;
            else if (hellDemon.mesh) hellDemon.mesh.visible = true;
            if (hellDemon.tag) hellDemon.tag.visible = true;
          }
        }

        // 6) Piezas del cohete lunar y estado del campus
        if (U10.moon && typeof U10.moon.refreshCampusRocketVisuals === 'function') {
          U10.moon.refreshCampusRocketVisuals();
        }
      });
    },

    serializeState() {
      U10.ensureStateFields();
      const safePos = (typeof player !== 'undefined' && player && player.pos)
        ? { x: Number(player.pos.x.toFixed(2)), y: Number(player.pos.y.toFixed(2)), z: Number(player.pos.z.toFixed(2)) }
        : { x: 0, y: 0, z: 88 };

      return {
        v: U10.version,
        savedAt: Date.now(),
        savedLabel: new Date().toLocaleString('es-MX', { hour12: true }),
        zone: state.currentZone || 'CBTIS 011',
        heroName: (typeof SQUAD !== 'undefined' && SQUAD[state.charId]) ? SQUAD[state.charId].name : 'Jesús',
        pos: safePos,
        weatherMode: typeof weatherMode !== 'undefined' ? weatherMode : 0,
        worldProps: this._captureWorldPropsFlags(),
        data: {
          charId: state.charId,
          money: state.money,
          loyaltyScore: state.loyaltyScore || 50,
          xp: state.xp,
          level: state.level,
          rep: state.rep,
          hp: state.hp,
          maxHp: state.maxHp,
          shield: state.shield,
          cargo: state.cargo,
          cargoSoldTotal: state.cargoSoldTotal,
          baskets: state.baskets,
          volleyHits: state.volleyHits,
          eggs: [...(state.eggs || [])],
          storyClues: [...(state.storyClues || [])],
          dogsPetted: [...(state.dogsPetted || [])],
          moonPartsSet: [...(state.moonPartsSet || [])],
          weapons: Array.isArray(state.weapons) ? [...state.weapons] : [true, false, false, false, false],
          curWeapon: state.curWeapon || 0,
          superPower: !!state.superPower,
          pyroKit: !!state.pyroKit,
          doubleBag: !!state.doubleBag,
          chronoUnlocked: !!state.chronoUnlocked,
          hellAura: !!state.hellAura,
          hellQuestStarted: !!state.hellQuestStarted,
          hellQuestDone: !!state.hellQuestDone,
          hellSoulsFound: state.hellSoulsFound || 0,
          hellImpsDefeated: state.hellImpsDefeated || 0,
          bullyDefeated: !!state.bullyDefeated,
          hulkDefeated: !!state.hulkDefeated,
          rudolfInfected: !!state.rudolfInfected,
          electroDefeated: !!state.electroDefeated,
          electroPower: !!state.electroPower,
          sansDefeated: !!state.sansDefeated,
          boneBlasterPower: !!state.boneBlasterPower,
          psychoAlonsoDefeated: !!state.psychoAlonsoDefeated,
          psychoPower: !!state.psychoPower,
          carChaseDone: !!state.carChaseDone,
          carQuestUnlocked: !!state.carQuestUnlocked,
          explosionDone: !!state.explosionDone,
          rescuedCount: state.rescuedCount || 0,
          travesurasUnlocked: !!state.travesurasUnlocked,
          pranksDone: state.pranksDone || 0,
          philoDone: !!state.philoDone,
          cuvontesDone: !!state.cuvontesDone,
          derekBugFixed: !!state.derekBugFixed,
          kevinQuestDone: !!state.kevinQuestDone,
          bodoqueDone: !!state.bodoqueDone,
          bodoqueTrashFound: state.bodoqueTrashFound || 0,
          sergioDone: !!state.sergioDone,
          eugenioDone: !!state.eugenioDone,
          katiaConfronted: !!state.katiaConfronted,
          alonsoGalantBuff: !!state.alonsoGalantBuff,
          alonsoRingFound: !!state.alonsoRingFound,
          alonsoStage: state.alonsoStage || 0,
          frankQuestDone: !!state.frankQuestDone,
          roqueChessSolved: !!state.roqueChessSolved,
          storyResolved: !!state.storyResolved,
          raceDone: !!state.raceDone,
          poolWins: state.poolWins || 0,
          skateboardOwned: !!state.skateboardOwned,
          skateChallengeDone: !!state.skateChallengeDone,
          cafeDefenseDone: !!state.cafeDefenseDone,
          gammaPower: !!state.gammaPower,
          shieldPower: !!state.shieldPower,
          chainPower: !!state.chainPower,
          kamejaOwned: !!state.kamejaOwned,
          genkidamaOwned: !!state.genkidamaOwned,
          // Campos U10 / v8
          moonQuestStarted: !!state.moonQuestStarted,
          moonPartsFound: state.moonPartsFound || 0,
          rocketBuilt: !!state.rocketBuilt,
          moonBossDefeated: !!state.moonBossDefeated,
          lunarGravityPower: !!state.lunarGravityPower,
          moleBossDefeated: !!state.moleBossDefeated,
          molesDefeated: state.molesDefeated || 0,
          centroVisited: !!state.centroVisited,
          catedralEggFound: !!state.catedralEggFound,
          carPatrolsDestroyed: state.carPatrolsDestroyed || 0,
          hoopsBlitzBest: state.hoopsBlitzBest || 0,
          skateRingBest: state.skateRingBest || 0,
          hackTerminalWins: state.hackTerminalWins || 0,
          volleyMatchesWon: state.volleyMatchesWon || 0,
          talentPoints: state.talentPoints || 0,
          talents: Object.assign({}, state.talents),
          activeSkin: state.activeSkin || 'default',
          unlockedSkins: [...(state.unlockedSkins || ['default'])],
          activeAura: state.activeAura || 'none',
          unlockedAuras: [...(state.unlockedAuras || ['none'])],
          schoolHour: state.schoolHour || 9.5,
          hermosilloTempC: state.hermosilloTempC || 39,
          autoDayNight: !!state.autoDayNight,
          worldEventsCompleted: state.worldEventsCompleted || 0,
          lunarEndingUnlocked: !!state.lunarEndingUnlocked,
          playTime: state.playTime || 0
        },
        stats: Object.assign({}, U10.stats.data)
      };
    },

    saveSlot(slotIdx = 1, silent = false) {
      if (typeof state === 'undefined' || !state.started) return false;
      return U10.safe('saveSlot', () => {
        const payload = this.serializeState();
        localStorage.setItem(U10.CONFIG.SAVE_PREFIX + slotIdx, JSON.stringify(payload));
        U10.stats.saveGlobal();
        this.lastSaveLabel = `Ranura ${slotIdx === 0 ? 'Auto' : slotIdx} • ${payload.savedLabel}`;
        if (typeof saveBridge !== 'undefined' && saveBridge && typeof saveBridge.markClean === 'function') {
          saveBridge.markClean(slotIdx === 0 ? 'Autoguardado al día' : `Ranura ${slotIdx} guardada`);
        }
        if (!silent && typeof showToast === 'function') {
          showToast(`💾 Partida guardada en Ranura ${slotIdx} (${payload.heroName} • Nv.${state.level} • $${state.money})`, '#06d6a0');
        }
        if (!silent && typeof audio !== 'undefined' && audio.playSave) audio.playSave();
        return true;
      }, false);
    },

    getSlotMeta(slotIdx = 1) {
      return U10.safe('getSlotMeta', () => {
        const raw = localStorage.getItem(U10.CONFIG.SAVE_PREFIX + slotIdx);
        if (raw) return JSON.parse(raw);
        const legacy = localStorage.getItem(`cbtis011_save_v2_slot_${slotIdx}`);
        if (!legacy) return null;
        const old = JSON.parse(legacy);
        const d = old.data || old;
        return {
          v: 'legacy-v2',
          savedAt: Date.now(),
          savedLabel: old.savedAt || 'Guardado anterior',
          zone: old.zone || 'CBTIS 011',
          heroName: (typeof SQUAD !== 'undefined' && SQUAD[d.charId || 0]) ? SQUAD[d.charId || 0].name : 'Jesús',
          pos: old.pos || null,
          weatherMode: typeof old.weatherMode === 'number' ? old.weatherMode : 0,
          worldProps: old.worldProps || null,
          data: d
        };
      }, null);
    },

    loadSlot(slotIdx = 1) {
      return U10.safe('loadSlot', () => {
        const meta = this.getSlotMeta(slotIdx);
        if (!meta || !meta.data) {
          if (typeof showToast === 'function') showToast(`📂 La Ranura ${slotIdx} está vacía.`, '#f77f00');
          return false;
        }
        const d = meta.data;
        if (state.inCar && typeof exitCar === 'function') exitCar();
        if (state.inHell && typeof exitHell === 'function') exitHell();
        if (state.inMoon && U10.moon && U10.moon.exitMoon) U10.moon.exitMoon();
        if (U10.isInTunnel() && U10.moleTunnel && U10.moleTunnel.exitTunnel) U10.moleTunnel.exitTunnel();
        if (typeof resetAllBossesSafely === 'function') resetAllBossesSafely();

        Object.keys(d).forEach(k => {
          if (k === 'eggs' || k === 'storyClues' || k === 'dogsPetted' || k === 'moonPartsSet') {
            state[k] = new Set(Array.isArray(d[k]) ? d[k] : []);
          } else if (k === 'weapons' && Array.isArray(d[k])) {
            state.weapons = [...d[k]];
          } else if (k === 'talents' && d[k]) {
            state.talents = Object.assign({}, state.talents, d[k]);
          } else if (k === 'unlockedSkins') {
            state[k] = Array.isArray(d[k]) && d[k].length ? [...d[k]] : ['default'];
          } else if (k === 'unlockedAuras') {
            state[k] = Array.isArray(d[k]) && d[k].length ? [...d[k]] : ['none'];
          } else {
            state[k] = d[k];
          }
        });

        // Evitar usar a Rudolf mientras siga infectado por Hulk
        if (state.charId === 3 && state.rudolfInfected && !state.hulkDefeated) {
          state.charId = 0;
        }

        if (meta.stats) Object.assign(U10.stats.data, meta.stats);
        U10.ensureStateFields();

        if (Array.isArray(state.weapons)) {
          state.weapons.forEach((owned, idx) => {
            const slotEl = document.querySelector(`.wep-slot[data-wep="${idx}"]`);
            if (slotEl) slotEl.classList.toggle('locked', !owned);
          });
        }

        // Posición segura al cargar (campus / Plaza Dila / El Centro)
        if (meta.pos && meta.pos.x < 150 && meta.pos.x > -150 && meta.pos.y < 60 && meta.pos.z < 260) {
          player.pos.set(meta.pos.x, Math.max(0, meta.pos.y), meta.pos.z);
        } else {
          player.pos.set(2, 0, 22);
        }
        player.velX = 0; player.velY = 0; player.velZ = 0;
        state.inCentro = player.pos.z > 172;
        U10.setTunnelFlag(false);

        if (!state.started) {
          state.started = true;
          const sm = document.getElementById('start-modal');
          if (sm) sm.classList.add('hidden');
        }

        if (typeof spawnSquad === 'function') spawnSquad(state.charId || 0);
        if (typeof equipWeapon === 'function') equipWeapon(state.curWeapon || 0);
        if (typeof setWeather === 'function' && typeof meta.weatherMode === 'number') setWeather(meta.weatherMode);

        // Sincronizar visibilidad de props del mundo (pranks, basura, boletas, demonios y cohete)
        this.syncWorldPropsFromState(meta.worldProps || null);

        if (U10.talents && U10.talents.applyPassiveBonuses) U10.talents.applyPassiveBonuses();
        if (U10.cosmetics && U10.cosmetics.applyCurrent) U10.cosmetics.applyCurrent();
        if (typeof saveBridge !== 'undefined' && saveBridge && typeof saveBridge.markClean === 'function') {
          saveBridge.markClean(`Ranura ${slotIdx === 0 ? 'Auto' : slotIdx} cargada`);
        }
        if (typeof updateHUD === 'function') updateHUD();
        if (typeof audio !== 'undefined' && audio.playLoad) audio.playLoad();
        else if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
        if (typeof showToast === 'function') {
          showToast(`📂 ¡Partida cargada de Ranura ${slotIdx}! (${meta.heroName} • Nv.${state.level} • $${state.money})`, '#4cc9f0');
        }
        return true;
      }, false);
    },

    deleteSlot(slotIdx = 1, onDone = null) {
      const meta = this.getSlotMeta(slotIdx);
      const label = meta ? `${meta.heroName} • Nv.${meta.data.level} • $${meta.data.money}` : `Ranura ${slotIdx}`;
      U10.confirmAction(
        {
          title: `Borrar Ranura #${slotIdx}`,
          message: `¿Seguro que deseas eliminar permanentemente la partida "${label}"? Esta acción no se puede deshacer.`,
          confirmText: 'Sí, borrar',
          cancelText: 'Cancelar',
          danger: true
        },
        () => {
          U10.safe('deleteSlot', () => {
            localStorage.removeItem(U10.CONFIG.SAVE_PREFIX + slotIdx);
            localStorage.removeItem(`cbtis011_save_v2_slot_${slotIdx}`);
            if (typeof showToast === 'function') showToast(`🗑️ Ranura ${slotIdx} borrada.`, '#ef476f');
            if (typeof onDone === 'function') onDone();
          });
        }
      );
    },

    exportSlotJSON(slotIdx = 1) {
      return U10.safe('exportSlotJSON', () => {
        const raw = slotIdx === 'current'
          ? JSON.stringify(this.serializeState(), null, 2)
          : localStorage.getItem(U10.CONFIG.SAVE_PREFIX + slotIdx);
        if (!raw) {
          if (typeof showToast === 'function') showToast(`📂 Ranura ${slotIdx} vacía.`, '#f77f00');
          return null;
        }
        const blob = new Blob([raw], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cbtis011_save_${slotIdx}_${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1200);
        if (typeof showToast === 'function') showToast(`📤 Respaldo JSON exportado (Ranura ${slotIdx}).`, '#06d6a0');
        return raw;
      }, null);
    },

    importSlotJSON(jsonText, targetSlotIdx = 1) {
      return U10.safe('importSlotJSON', () => {
        const parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
        if (!parsed || typeof parsed !== 'object' || (!parsed.data && typeof parsed.money !== 'number')) {
          throw new Error('Formato de guardado inválido.');
        }
        const normalized = parsed.data ? parsed : {
          v: 'imported',
          savedAt: Date.now(),
          savedLabel: new Date().toLocaleString('es-MX', { hour12: true }),
          zone: 'CBTIS 011',
          heroName: (typeof SQUAD !== 'undefined' && SQUAD[parsed.charId || 0]) ? SQUAD[parsed.charId || 0].name : 'Jesús',
          pos: null,
          weatherMode: 0,
          data: parsed
        };
        localStorage.setItem(U10.CONFIG.SAVE_PREFIX + targetSlotIdx, JSON.stringify(normalized));
        if (typeof showToast === 'function') showToast(`📥 Partida importada en Ranura ${targetSlotIdx}.`, '#4cc9f0');
        return true;
      }, false);
    },

    tickAutoSave(dt) {
      if (typeof state === 'undefined' || !state.started || (typeof cine !== 'undefined' && cine.active)) return;
      this.autoTimer += dt;
      if (this.autoTimer >= U10.CONFIG.AUTO_SAVE_INTERVAL_SEC) {
        this.autoTimer = 0;
        this.saveSlot(0, true);
      }
    }
  };

  // Exponer puentes globales para #phone-saves de index.html v8
  window.exportSaveJSON = (slot = 1) => U10.saveSystem.exportSlotJSON(slot);
  window.importSaveJSON = (text, slot = 1) => U10.saveSystem.importSlotJSON(text, slot);

  // ===============================================================================================
  // 5. ÁRBOL DE TALENTOS PERMANENTES DEL ESTUDIANTE (U10.talents)
  // ===============================================================================================
  U10.talents = {
    catalog: [
      { id: 'vitality', icon: '❤️', name: 'Resistencia de Sonora', desc: '+25 Vida Máxima permanente por rango (máx +125 HP).', costMoney: 140 },
      { id: 'power', icon: '🥊', name: 'Fuerza del 011', desc: '+10% Daño en combos, armas y súper poderes por rango.', costMoney: 180 },
      { id: 'agility', icon: '⚡', name: 'Reflejos de Recreo', desc: '+7% Velocidad de movimiento y +18% recarga de energía Dash.', costMoney: 160 },
      { id: 'greed', icon: '💵', name: 'Mente de Tiburón Escolar', desc: '+15% Dinero extra al ganar recompensas, ventas y minijuegos.', costMoney: 150 },
      { id: 'cooldown', icon: '⏳', name: 'Overclock Cuántico', desc: 'Reduce -12% el tiempo de recarga de todos los poderes (Y/N/M/U/EMP).', costMoney: 210 },
      { id: 'shieldMaster', icon: '🛡️', name: 'Blindaje Guinda', desc: 'Regenera +2 puntos de Escudo cada 3 segundos fuera de peligro.', costMoney: 190 }
    ],
    _shieldRegenAcc: 0,

    getRank(id) {
      return (typeof state !== 'undefined' && state.talents && state.talents[id]) ? state.talents[id] : 0;
    },

    upgrade(id) {
      U10.ensureStateFields();
      const item = this.catalog.find(t => t.id === id);
      if (!item) return false;
      const cur = this.getRank(id);
      if (cur >= U10.CONFIG.TALENTS_MAX_RANK) {
        if (typeof showToast === 'function') showToast('⭐ ¡Talento ya está al nivel máximo (5/5)!', '#ffd166');
        return false;
      }
      const price = Math.round(item.costMoney * (1 + cur * 0.55));
      const usePoint = (state.talentPoints || 0) > 0;

      if (!usePoint && state.money < price) {
        if (typeof showToast === 'function') showToast(`❌ Necesitas 1 Punto de Talento (sube de nivel) o $${price}.`, '#ef476f');
        return false;
      }
      if (usePoint) state.talentPoints--;
      else {
        state.money -= price;
        U10.stats.data.totalMoneySpent += price;
      }

      state.talents[id] = cur + 1;
      if (id === 'vitality') {
        state.maxHp += 25;
        state.hp = Math.min(state.maxHp, state.hp + 25);
      }
      if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
      if (typeof updateHUD === 'function') updateHUD();
      if (typeof showToast === 'function') showToast(`🌟 ¡Talento mejorado: ${item.name} (Rango ${state.talents[id]}/5)!`, '#06d6a0');
      return true;
    },

    getDamageMultiplier() { return 1 + this.getRank('power') * 0.10; },
    getCooldownMultiplier() { return Math.max(0.4, 1 - this.getRank('cooldown') * 0.12); },
    getMoneyMultiplier() { return 1 + this.getRank('greed') * 0.15; },

    applyPassiveBonuses() {
      const vitRank = this.getRank('vitality');
      const expectedMinMaxHp = 100 + ((state.level || 1) - 1) * 15 + vitRank * 25;
      if (state.maxHp < expectedMinMaxHp) {
        state.maxHp = expectedMinMaxHp;
        state.hp = Math.min(state.maxHp, state.hp + 25);
      }
    },

    tick(dt) {
      if (typeof state === 'undefined' || !state.started) return;
      const agi = this.getRank('agility');
      if (agi > 0 && typeof player !== 'undefined' && player) {
        player.dashEnergy = Math.min(100, player.dashEnergy + agi * 4.5 * dt);
      }
      const shRank = this.getRank('shieldMaster');
      if (shRank > 0 && state.shield < 100) {
        this._shieldRegenAcc += dt;
        if (this._shieldRegenAcc >= 3.0) {
          this._shieldRegenAcc = 0;
          state.shield = Math.min(100, state.shield + shRank * 2);
        }
      }
    }
  };

  // ===============================================================================================
  // 6. RELOJ ESCOLAR (REUTILIZA #school-clock-pill NATIVO DE INDEX.HTML v8 — SIN DUPLICAR)
  // ===============================================================================================
  U10.clock = {
    pillEl: null,
    lastBellHour: -1,
    _usingNative: false,

    initUI() {
      const nativePill = document.getElementById('school-clock-pill');
      if (nativePill) {
        this.pillEl = nativePill;
        this._usingNative = true;
        const dup = document.getElementById('u10-clock-pill');
        if (dup) dup.remove();
        return;
      }
      if (this.pillEl) return;
      const musicPill = document.getElementById('music-pill');
      if (!musicPill || !musicPill.parentElement) return;
      const el = document.createElement('div');
      el.id = 'u10-clock-pill';
      el.className = 'indie-card';
      el.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:5px 11px;font-size:0.68rem;font-weight:800;border-left-color:#ffd166;cursor:pointer;';
      el.title = 'Clic para activar/pausar ciclo Día/Noche automático de Hermosillo';
      el.innerHTML = `<span id="u10-clock-time">🕒 09:30 AM • 39°C</span><span id="u10-clock-mode" style="color:#06d6a0;font-size:0.62rem;">MANUAL</span>`;
      el.onclick = () => {
        state.autoDayNight = !state.autoDayNight;
        if (typeof audio !== 'undefined' && audio.playClick) audio.playClick();
        if (typeof showToast === 'function') {
          showToast(
            state.autoDayNight ? '🕒 Ciclo Día/Noche automático ACTIVADO.' : '🕒 Ciclo Día/Noche MANUAL (tecla T para clima).',
            '#ffd166'
          );
        }
        this.render();
      };
      musicPill.insertAdjacentElement('afterend', el);
      this.pillEl = el;
    },

    formatHour(hFloat) {
      const h24 = Math.floor(hFloat) % 24;
      const mins = Math.floor((hFloat - Math.floor(hFloat)) * 60);
      const ampm = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
    },

    computeHermosilloTemp(hFloat) {
      const peak = Math.sin(((hFloat - 8) / 24) * Math.PI * 2);
      return Math.round(36 + peak * 9.5);
    },

    render() {
      if (this._usingNative && typeof syncSchoolClockUI === 'function') {
        syncSchoolClockUI();
        return;
      }
      const tEl = document.getElementById(this._usingNative ? 'clock-time-txt' : 'u10-clock-time');
      const mEl = document.getElementById(this._usingNative ? 'clock-mode-txt' : 'u10-clock-mode');
      if (!tEl || !mEl || typeof state === 'undefined') return;
      let dimTag = `${this.formatHour(state.schoolHour)} • ${state.hermosilloTempC}°C`;
      if (state.inMoon) dimTag = '🌕 LUNA • -120°C';
      else if (state.inHell) dimTag = '🔥 INFRAMUNDO • 666°C';
      else if (U10.isInTunnel()) dimTag = '⛏️ SUBSUELO • 29°C';
      tEl.textContent = (state.inMoon || state.inHell || U10.isInTunnel()) ? dimTag : `🕒 ${dimTag}`;
      mEl.textContent = state.autoDayNight ? 'AUTO' : 'MANUAL';
      if (!this._usingNative) mEl.style.color = state.autoDayNight ? '#06d6a0' : '#94a3b8';
    },

    update(dt) {
      if (typeof state === 'undefined' || !state.started) return;
      const inAltDim = Boolean(state.inHell || state.inMoon || U10.isInTunnel());
      if (state.autoDayNight && !inAltDim && !(typeof cine !== 'undefined' && cine.active)) {
        state.schoolHour = (state.schoolHour + dt / U10.CONFIG.CLOCK_REAL_SECONDS_PER_GAME_HOUR) % 24;
        state.hermosilloTempC = this.computeHermosilloTemp(state.schoolHour);

        const h = state.schoolHour;
        let targetWeather = 0;
        let wName = 'day';
        if (h >= 18.2 && h < 20.0) { targetWeather = 1; wName = 'sunset'; }
        else if (h >= 20.0 || h < 6.0) { targetWeather = 2; wName = 'night'; }
        else if (h >= 13.5 && h < 16.5) { targetWeather = 5; wName = 'heatwave'; }

        if (typeof weatherMode !== 'undefined' && weatherMode !== targetWeather && weatherMode !== 3 && weatherMode !== 4) {
          state.currentWeather = wName;
          if (typeof setWeather === 'function') setWeather(targetWeather);
        }

        const wholeH = Math.floor(h);
        if (wholeH >= 7 && wholeH <= 14 && wholeH !== this.lastBellHour) {
          this.lastBellHour = wholeH;
          if (typeof audio !== 'undefined') {
            if (typeof audio.playBell === 'function') audio.playBell();
            else if (typeof audio.playSchoolBell === 'function') audio.playSchoolBell();
          }
          if (typeof paSystem !== 'undefined' && paSystem.announce) {
            paSystem.announce(`TIMBRE ESCOLAR (${this.formatHour(wholeH)}): Cambio de módulo en el CBTIS 011 Hermosillo.`);
          }
        }
      }
      this.render();
    }
  };

  // ===============================================================================================
  // 7. SINCRONIZADOR HUD v8 (SIN DUPLICADOS, CLASES BODY Y MODO CONTEXTUAL)
  // ===============================================================================================
  U10.hudSync = {
    _acc: 0,
    _lastContextMode: '',

    update(dt) {
      this._acc += dt;
      if (this._acc < U10.CONFIG.HUD_SYNC_MS / 1000) return;
      this._acc = 0;
      if (typeof state === 'undefined' || !state.started) return;

      const kmBadge = document.getElementById('hud-kameja-badge');
      if (kmBadge) {
        if (state.genkidamaOwned) {
          kmBadge.style.display = 'inline-flex';
          kmBadge.textContent = '🌌 Genkidama [I]';
        } else if (state.kamejaOwned) {
          kmBadge.style.display = 'inline-flex';
          kmBadge.textContent = '🔵 Kameja [O]';
        } else {
          kmBadge.style.display = 'none';
        }
      }

      const comboPill = document.getElementById('combo-pill');
      if (comboPill && typeof styleSys !== 'undefined' && styleSys && styleSys.ranks) {
        comboPill.classList.remove('rank-d', 'rank-c', 'rank-b', 'rank-a', 'rank-s', 'rank-ss', 'rank-sss');
        if (styleSys.pts > 10) {
          const rk = styleSys.ranks[styleSys.rankIdx];
          if (rk) comboPill.classList.add('rank-' + rk.code.toLowerCase());
        }
      }

      const carHud = document.getElementById('car-hud');
      if (carHud && typeof playerCar !== 'undefined' && playerCar) {
        const showCar = !!state.inCar && !(typeof cine !== 'undefined' && cine.active);
        carHud.classList.toggle('active', showCar);
        if (showCar) {
          const sp = document.getElementById('car-speed-val');
          const nf = document.getElementById('car-nitro-fill');
          if (sp) sp.textContent = String(Math.round(Math.abs(playerCar.speed || 0) * 4.5));
          if (nf) nf.style.width = `${Math.max(0, Math.min(100, state.carNitro || 0))}%`;
        }
      }

      const skateHud = document.getElementById('skate-hud');
      if (skateHud && typeof skateSys !== 'undefined') {
        const showSk = !!(state.skateboardOn && (skateSys.comboPts > 0 || skateSys.challengeActive));
        skateHud.classList.toggle('active', showSk);
        if (showSk) {
          const sv = document.getElementById('skate-score-val');
          if (sv) {
            const pts = skateSys.challengeActive ? skateSys.challengeScore : (skateSys.comboPts * Math.max(1, skateSys.trickCount));
            sv.textContent = `${pts} PTS`;
          }
        }
      }

      const guideHud = document.getElementById('intuitive-guide-hud');
      if (guideHud && typeof seniorGuide !== 'undefined' && typeof player !== 'undefined') {
        const hideGuide = (typeof cine !== 'undefined' && cine.active)
          || state.photoMode
          || (document.getElementById('boss-hud') && document.getElementById('boss-hud').classList.contains('active'))
          || (document.getElementById('emergency-hud') && document.getElementById('emergency-hud').classList.contains('active'));
        guideHud.classList.toggle('active', !hideGuide);
        if (!hideGuide) {
          const list = seniorGuide.getMissions();
          const m = list[(state.trackedMissionIdx >= 0 && state.trackedMissionIdx < list.length) ? state.trackedMissionIdx : 0];
          if (m && m.pos) {
            const lbl = document.getElementById('guide-label-text');
            const mts = document.getElementById('guide-meters-pill');
            const arr = document.getElementById('guide-arrow-icon');
            if (lbl) lbl.textContent = m.title;
            if (mts) mts.textContent = `${Math.round(player.pos.distanceTo(m.pos))}m`;
            if (arr) {
              const ang = Math.atan2(m.pos.x - player.pos.x, m.pos.z - player.pos.z) - (player.rotY || 0);
              arr.style.transform = `rotate(${Math.round((-ang * 180) / Math.PI)}deg)`;
            }
          }
        }
      }

      // Sincronizar clases <body> oficiales de styles.css v8
      const inTun = U10.isInTunnel();
      const inCen = !state.inHell && !state.inMoon && !inTun && typeof player !== 'undefined' && player.pos && player.pos.z > 172;
      state.inCentro = inCen;

      const body = document.body;
      body.classList.toggle('chrono-active', (state.chronoTimer || 0) > 0);
      body.classList.toggle('kameja-active', !!state.kamejaActive);
      body.classList.toggle('genkidama-active', !!state.genkidamaActive);
      body.classList.toggle('in-hell', !!state.inHell);
      body.classList.toggle('theme-hell', !!state.inHell);
      body.classList.toggle('in-moon', !!state.inMoon);
      body.classList.toggle('theme-moon', !!state.inMoon);
      body.classList.toggle('in-tunnel', inTun);
      body.classList.toggle('theme-tunnel', inTun);
      body.classList.toggle('in-centro', inCen);
      body.classList.toggle('theme-centro', inCen);
      body.classList.toggle('driving-mode', !!state.inCar);
      body.classList.toggle('first-person', !!state.firstPerson);
      body.classList.toggle('low-hp', (state.hp / Math.max(1, state.maxHp)) <= 0.28);

      // Notificar modo contextual al UIController solo cuando cambia
      if (window.UIController && typeof window.UIController.setContextMode === 'function') {
        const ctxMode = state.inCar ? 'drive' : (state.skateboardOn ? 'skate' : (document.getElementById('boss-hud')?.classList.contains('active') ? 'boss' : 'foot'));
        if (ctxMode !== this._lastContextMode) {
          this._lastContextMode = ctxMode;
          window.UIController.setContextMode(ctxMode);
        }
      }

      const cdMap = {
        KeyX: !state.superPower,
        KeyV: !state.hellAura,
        KeyZ: !state.chronoUnlocked || (state.chronoTimer > 0),
        KeyK: !state.skateboardOwned
      };
      document.querySelectorAll('#power-cooldowns-bar [data-simkey]').forEach(btn => {
        const key = btn.getAttribute('data-simkey');
        if (key in cdMap) btn.classList.toggle('on-cooldown', !!cdMap[key]);
      });
    }
  };

  // ===============================================================================================
  // 8. DEPURADOR ANTI-CONFLICTOS (RESPETA TODOS LOS FLAGS _u10* DE MAIN.JS v8)
  // ===============================================================================================
  U10.bugfixer = {
    applied: false,

    apply() {
      if (this.applied) return;
      this.applied = true;

      // Compatibilidad de alias de audio faltantes en versiones previas
      if (typeof audio !== 'undefined' && audio) {
        if (typeof audio.playSchoolBell !== 'function' && typeof audio.playBell === 'function') {
          audio.playSchoolBell = () => audio.playBell();
        }
        if (typeof audio.playAchievement !== 'function') {
          audio.playAchievement = () => (typeof audio.playTrophy === 'function' ? audio.playTrophy() : (audio.playFanfare && audio.playFanfare()));
        }
        if (typeof audio.playPhaseShift !== 'function') {
          audio.playPhaseShift = () => audio.playShockwave && audio.playShockwave();
        }
      }

      // 1) Talento "Fuerza del 011"
      if (typeof window.getDmgMult === 'function' && !window.getDmgMult._u10Wrapped) {
        const _origDmgMult = window.getDmgMult;
        window.getDmgMult = function () {
          return _origDmgMult() * U10.talents.getDamageMultiplier();
        };
        window.getDmgMult._u10Wrapped = true;
      }

      // 2) +1 Punto de Talento por cada nivel ganado
      if (typeof window.gainXP === 'function' && !window.gainXP._u10Wrapped) {
        const _origGainXP = window.gainXP;
        window.gainXP = function (amount) {
          const prevLvl = state.level || 1;
          _origGainXP(amount);
          const gainedLvls = (state.level || 1) - prevLvl;
          if (gainedLvls > 0) {
            state.talentPoints = (state.talentPoints || 0) + gainedLvls;
            if (typeof showToast === 'function') {
              showToast(`🌟 +${gainedLvls} Punto(s) de Talento! Abre el Hub (F9) o Celular (L).`, '#ffd166');
            }
          }
        };
        window.gainXP._u10Wrapped = true;
      }

      // 3) Respetar flags _u10Wrapped que main.js v8 ya pueda haber instalado
      if (typeof window.resolveQTE === 'function' && !window.resolveQTE._u10Wrapped) {
        const _origQTE = window.resolveQTE;
        window.resolveQTE = function (success) {
          if (success && typeof qte !== 'undefined' && qte.active) U10.stats.data.qteCritsLanded++;
          _origQTE(success);
        };
        window.resolveQTE._u10Wrapped = true;
      }

      if (typeof window.triggerJump === 'function' && !window.triggerJump._u10Wrapped) {
        const _origJump = window.triggerJump;
        window.triggerJump = function () {
          U10.stats.data.jumpsPerformed++;
          _origJump();
        };
        window.triggerJump._u10Wrapped = true;
      }

      if (typeof window.triggerDash === 'function' && !window.triggerDash._u10Wrapped) {
        const _origDash = window.triggerDash;
        window.triggerDash = function () {
          const beforePerfect = state.perfectDodgeTimer || 0;
          U10.stats.data.dashesPerformed++;
          _origDash();
          if ((state.perfectDodgeTimer || 0) > beforePerfect) U10.stats.data.perfectDodges++;
        };
        window.triggerDash._u10Wrapped = true;
      }

      if (typeof window.damagePlayer === 'function' && !window.damagePlayer._u10Wrapped) {
        const _origDmgP = window.damagePlayer;
        window.damagePlayer = function (dmg) {
          U10.stats.data.totalDamageTaken += Number(dmg) || 0;
          document.body.classList.add('damage-flash');
          setTimeout(() => document.body.classList.remove('damage-flash'), 170);
          _origDmgP(dmg);
        };
        window.damagePlayer._u10Wrapped = true;
      }

      // 4) Quitar entradas residuales del rapero excluido si existieran
      if (typeof npcs !== 'undefined' && Array.isArray(npcs)) {
        for (let i = npcs.length - 1; i >= 0; i--) {
          if (npcs[i] && npcs[i].name === 'MC Sonora') {
            if (npcs[i].mesh && npcs[i].mesh.root && typeof scene !== 'undefined') scene.remove(npcs[i].mesh.root);
            npcs.splice(i, 1);
          }
        }
      }

      // 5) Evitar solape entre carHudEl legado de main.js y #car-hud nativo
      if (typeof carHudEl !== 'undefined' && carHudEl && document.getElementById('car-hud')) {
        carHudEl.style.display = 'none';
      }

      U10.log('bugfixer', 'Hooks v8 aplicados respetando flags _u10* de main.js.');
    }
  };

  U10.modules.part1 = {
    init() {
      U10.ensureStateFields();
      U10.stats.loadGlobal();
      U10.clock.initUI();
      U10.bugfixer.apply();
    },
    update(dt) {
      U10.stats.trackMovement(dt);
      U10.talents.tick(dt);
      U10.clock.update(dt);
      U10.hudSync.update(dt);
      U10.saveSystem.tickAutoSave(dt);
    }
  };
})();
// ==================== FIN DE PARTE 1 DE 7 DE JS/MEJORAS_Y_PULIMIENTO.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MEJORAS_Y_PULIMIENTO.JS (EDICIÓN UNIFICADA v8)
// PARTE 2 DE 7: PROYECTO ESPACIAL CUVONTES, COHETE 3D, DIMENSIÓN LA LUNA (LAZY BUILD)
//               Y EMPERADOR OVNI LUNAR (5 FASES • 2,400 HP • AUDIO Y LIMPIEZA v8)
// =================================================================================================

(function initUltimatePart2() {
  'use strict';

  const U10 = (window.U10 = window.U10 || {});
  if (U10._part2Loaded) return;
  U10._part2Loaded = true;

  // ===============================================================================================
  // 1. AUDIO ESPACIAL Y LUNAR PROCEDURAL (USANDO BUSES DE AUDIO.JS v8)
  // ===============================================================================================
  U10.installMoonAudio = function () {
    if (typeof audio === 'undefined' || !audio || audio._u10MoonReady) return;
    audio._u10MoonReady = true;

    audio.labels = audio.labels || {};
    audio.labels.moon = '🌕 LA LUNA • ÓRBITA SONORENSE';

    if (typeof audio.playCountdownBeep !== 'function') {
      audio.playCountdownBeep = function (finalGo = false) {
        if (finalGo) {
          this.tone(880, 1320, 0.45, 'sawtooth', 0.11, 0, 'sfx', { priority: true });
          this.tone(440, 880, 0.55, 'triangle', 0.09, 0.04, 'sfx', { priority: true });
        } else {
          this.tone(660, 660, 0.16, 'sine', 0.085, 0, 'sfx');
          this.tone(1320, 1320, 0.09, 'triangle', 0.035, 0.02, 'sfx');
        }
      };
    }

    if (typeof audio.playRocketIgnition !== 'function') {
      audio.playRocketIgnition = function () {
        this.init();
        this.tone(64, 28, 3.6, 'sawtooth', 0.16, 0, 'sfx', { priority: true });
        this.tone(128, 52, 3.4, 'square', 0.09, 0.08, 'sfx', { priority: true });
        this.tone(48, 22, 3.8, 'sine', 0.18, 0.05, 'sfx', { priority: true });
        if (typeof this.noiseBurst === 'function') {
          this.noiseBurst(3.8, 420, 0.7, 0.20, 0, 'sfx', 'lowpass', 120, 'brown');
          this.noiseBurst(3.2, 950, 1.1, 0.11, 0.4, 'sfx', 'bandpass', 280, 'pink');
        }
      };
    }

    if (typeof audio.playLunarOrbitalBeam !== 'function') {
      audio.playLunarOrbitalBeam = function () {
        this.init();
        this.tone(180, 1180, 0.55, 'sawtooth', 0.08, 0, 'sfx', { priority: true });
        this.tone(960, 120, 0.78, 'sawtooth', 0.13, 0.52, 'sfx', { priority: true });
        this.tone(110, 32, 0.85, 'square', 0.11, 0.55, 'sfx', { priority: true });
        if (typeof this.noiseBurst === 'function') {
          this.noiseBurst(0.75, 1100, 0.9, 0.14, 0.52, 'sfx', 'bandpass', 240, 'white');
        }
      };
    }

    if (typeof audio.playLunarPulse !== 'function') {
      audio.playLunarPulse = function () {
        this.init();
        [330, 495, 660, 990].forEach((f, i) => {
          this.tone(f, f * 1.45, 0.34, 'sine', 0.065, i * 0.045, 'sfx', { priority: true });
        });
        this.tone(165, 55, 0.55, 'triangle', 0.12, 0.08, 'sfx', { priority: true });
      };
    }

    if (typeof audio.playCrystalShatter !== 'function') {
      audio.playCrystalShatter = function () {
        [1680, 2120, 1420, 2640].forEach((f, i) => {
          this.tone(f, f * 0.62, 0.18, 'triangle', 0.07, i * 0.03, 'sfx', { priority: true });
        });
        this.tone(140, 40, 0.35, 'sawtooth', 0.10, 0.02, 'sfx', { priority: true });
      };
    }
  };

  // ===============================================================================================
  // 2. SISTEMA LUNAR PRINCIPAL (U10.moon)
  // ===============================================================================================
  const MOON_C = new THREE.Vector3(
    U10.CONFIG.MOON_CENTER.x,
    U10.CONFIG.MOON_CENTER.y,
    U10.CONFIG.MOON_CENTER.z
  );
  const LAUNCHPAD_POS = new THREE.Vector3(76, 0, -88);
  const CONSOLE_POS = new THREE.Vector3(76, 0, -78.5);
  const MOON_RADIUS = 72;

  U10.moon = {
    launchpadGroup: null,
    campusRocketGroup: null,
    rocketStages: { hull: null, thruster: null, navcore: null, flame: null, navRing: null },
    partPickups: [],
    moonRoot: null,
    earthMesh: null,
    moonReturnRocket: null,
    moonFlagMesh: null,
    moonAmbientLight: null,
    savedWeatherBeforeMoon: 0,
    lunarPulseCD: 0,
    _bossHitInCast: false,

    // Jefe Final Lunar de 5 Fases: EMPERADOR OVNI LUNAR (2,400 HP unificados v8)
    boss: {
      active: false,
      group: null,
      coreOrb: null,
      outerRing: null,
      crownRing: null,
      shieldMesh: null,
      bossLight: null,
      tag: null,
      pos: new THREE.Vector3(MOON_C.x, MOON_C.y + 6.2, MOON_C.z - 28),
      hp: 2400,
      maxHp: 2400,
      phase: 1,
      timer: 1.5,
      beamCD: 4.5,
      meteorCD: 5.0,
      spiralCD: 3.4,
      teleportCD: 6.2,
      stunTimer: 0,
      profile: {
        name: 'Emperador OVNI Lunar',
        isUfo: true,
        bgTop: '#240046',
        bgBot: '#040614'
      }
    },
    shieldCrystals: [],
    lunarDrones: [],
    orbitalBeams: [],
    lunarMeteors: [],
    lunarWaves: [],
    lunarCratersMeta: [],

    // ---------------------------------------------------------------------------------------------
    // 2.1 TEXTURAS PROCEDURALES (SOLO SE CREAN AL ENTRAR EN LA LUNA POR PRIMERA VEZ)
    // ---------------------------------------------------------------------------------------------
    createMoonSurfaceTex() {
      if (typeof makeTex !== 'function') return null;
      return makeTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#8b909c';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 4200; i++) {
          ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.12)' : (i % 3 === 1 ? 'rgba(40,44,56,0.16)' : 'rgba(155,93,229,0.04)');
          ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 2 + Math.random() * 3);
        }
        for (let c = 0; c < 38; c++) {
          const cx = Math.random() * w;
          const cy = Math.random() * h;
          const r = 10 + Math.random() * 34;
          const g = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.15, cx, cy, r);
          g.addColorStop(0, '#5d626e');
          g.addColorStop(0.75, '#737987');
          g.addColorStop(0.92, '#b4b9c7');
          g.addColorStop(1, 'rgba(139,144,156,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }, 9, 9);
    },

    createEarthTex() {
      if (typeof makeTex !== 'function') return null;
      return makeTex(512, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#1d4ed8');
        g.addColorStop(0.5, '#0284c7');
        g.addColorStop(1, '#1e3a8a');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#2b9348';
        [
          [110, 88, 52, 34], [148, 132, 34, 42], [175, 180, 26, 48],
          [295, 76, 68, 36], [312, 134, 46, 52], [415, 96, 62, 40], [440, 178, 34, 24]
        ].forEach(([cx, cy, rx, ry]) => {
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0.25, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#f4a261';
        ctx.beginPath();
        ctx.ellipse(132, 108, 18, 11, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, w, 16);
        ctx.fillRect(0, h - 16, w, 16);
        ctx.fillStyle = 'rgba(255,255,255,0.46)';
        for (let i = 0; i < 36; i++) {
          ctx.beginPath();
          ctx.ellipse(Math.random() * w, 24 + Math.random() * (h - 48), 16 + Math.random() * 38, 4 + Math.random() * 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    },

    // ---------------------------------------------------------------------------------------------
    // 2.2 FÁBRICA DE COHETE ESPACIAL 3D "CBTIS-011 APOLLO SONORA"
    // ---------------------------------------------------------------------------------------------
    buildRocketMesh(fullAssembled = true) {
      const root = new THREE.Group();
      const whiteM = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.35, roughness: 0.35 });
      const guindaM = new THREE.MeshStandardMaterial({ color: 0x7b1e32, metalness: 0.45, roughness: 0.32 });
      const goldM = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.85, roughness: 0.2 });
      const darkM = new THREE.MeshStandardMaterial({ color: 0x1e2230, metalness: 0.72, roughness: 0.3 });
      const cyanM = new THREE.MeshBasicMaterial({ color: 0x00f5ff });

      const thrusterG = new THREE.Group();
      const mainBell = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.85, 2.2, 16), darkM);
      mainBell.position.y = 1.1; thrusterG.add(mainBell);
      const innerGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.35, 0.35, 14), cyanM);
      innerGlow.position.y = 0.2; thrusterG.add(innerGlow);

      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        const booster = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 4.6, 12), i % 2 === 0 ? guindaM : whiteM);
        booster.position.set(Math.cos(ang) * 2.15, 2.6, Math.sin(ang) * 2.15);
        booster.castShadow = true;
        thrusterG.add(booster);

        const bTip = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.2, 12), goldM);
        bTip.position.set(Math.cos(ang) * 2.15, 5.5, Math.sin(ang) * 2.15);
        thrusterG.add(bTip);

        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 1.4), guindaM);
        fin.position.set(Math.cos(ang + Math.PI / 4) * 2.25, 1.6, Math.sin(ang + Math.PI / 4) * 2.25);
        fin.rotation.y = -(ang + Math.PI / 4);
        thrusterG.add(fin);
      }
      thrusterG.visible = fullAssembled;
      root.add(thrusterG);

      const hullG = new THREE.Group();
      const lowerBody = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.8, 6.2, 20), whiteM);
      lowerBody.position.y = 5.3; lowerBody.castShadow = true; hullG.add(lowerBody);

      const band1 = new THREE.Mesh(new THREE.CylinderGeometry(1.70, 1.72, 1.15, 20), guindaM);
      band1.position.y = 3.5; hullG.add(band1);
      const band2 = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.68, 0.45, 20), goldM);
      band2.position.y = 7.9; hullG.add(band2);

      for (let w = 0; w < 4; w++) {
        const ang = (w * Math.PI) / 2;
        const winFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.14, 14), goldM);
        winFrame.rotation.z = Math.PI / 2;
        winFrame.rotation.y = ang;
        winFrame.position.set(Math.cos(ang) * 1.66, 6.4, Math.sin(ang) * 1.66);
        hullG.add(winFrame);

        const winGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.18, 14), cyanM);
        winGlass.rotation.z = Math.PI / 2;
        winGlass.rotation.y = ang;
        winGlass.position.set(Math.cos(ang) * 1.68, 6.4, Math.sin(ang) * 1.68);
        hullG.add(winGlass);
      }
      hullG.visible = fullAssembled;
      root.add(hullG);

      const navG = new THREE.Group();
      const capsule = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.65, 2.8, 20), guindaM);
      capsule.position.y = 9.8; capsule.castShadow = true; navG.add(capsule);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.8, 20), goldM);
      nose.position.y = 12.6; navG.add(nose);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 2.2, 8), whiteM);
      spire.position.y = 14.9; navG.add(spire);
      const tipOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), cyanM);
      tipOrb.position.y = 16.0; navG.add(tipOrb);

      const navRing = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.12, 8, 24), cyanM);
      navRing.rotation.x = Math.PI / 2; navRing.position.y = 10.6; navG.add(navRing);
      navG.visible = fullAssembled;
      root.add(navG);

      const flameG = new THREE.Group();
      const fOuter = new THREE.Mesh(
        new THREE.ConeGeometry(2.3, 9.5, 14),
        new THREE.MeshBasicMaterial({ color: 0xff5400, transparent: true, opacity: 0.85 })
      );
      fOuter.rotation.x = Math.PI; fOuter.position.y = -4.6;
      const fCore = new THREE.Mesh(
        new THREE.ConeGeometry(1.3, 6.8, 12),
        new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
      );
      fCore.rotation.x = Math.PI; fCore.position.y = -3.3;
      const fLight = new THREE.PointLight(0xff7b00, 5.5, 50);
      fLight.position.y = -3.0;
      flameG.add(fOuter, fCore, fLight);
      flameG.visible = false;
      root.add(flameG);

      return { root, thrusterG, hullG, navG, flameG, navRing };
    },

    // ---------------------------------------------------------------------------------------------
    // 2.3 PLATAFORMA DE LANZAMIENTO EN EL CAMPUS + 3 PIEZAS DEL COHETE
    // ---------------------------------------------------------------------------------------------
    buildCampusLaunchpad() {
      if (this.launchpadGroup || typeof scene === 'undefined') return;

      const g = new THREE.Group();
      const padMat = (typeof MAP_MATS !== 'undefined' && MAP_MATS.indFloor)
        ? MAP_MATS.indFloor
        : new THREE.MeshLambertMaterial({ color: 0x495057 });
      const steelM = (typeof MAP_MATS !== 'undefined' && MAP_MATS.darkSteel)
        ? MAP_MATS.darkSteel
        : new THREE.MeshStandardMaterial({ color: 0x2b303a, metalness: 0.7, roughness: 0.3 });
      const goldM = new THREE.MeshBasicMaterial({ color: 0xffd166 });
      const cyanM = new THREE.MeshBasicMaterial({ color: 0x00f5ff });

      const pad = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 9.4, 0.7, 8), padMat);
      pad.position.y = 0.35; pad.receiveShadow = true; pad.castShadow = true; g.add(pad);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.18, 8, 32), goldM);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.74; g.add(ring);

      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.4, 6), steelM);
        post.position.set(Math.cos(ang) * 7.8, 1.3, Math.sin(ang) * 7.8); g.add(post);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), i % 2 ? cyanM : new THREE.MeshBasicMaterial({ color: 0xff0054 }));
        bulb.position.set(Math.cos(ang) * 7.8, 2.1, Math.sin(ang) * 7.8); g.add(bulb);
      }

      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.2, 15.5, 2.2), steelM);
      tower.position.set(6.2, 8.1, -3.5); tower.castShadow = true; g.add(tower);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 1.3), goldM);
      arm.position.set(3.2, 9.6, -1.8); g.add(arm);

      if (typeof signTex === 'function') {
        const board = new THREE.Mesh(
          new THREE.PlaneGeometry(7.8, 1.8),
          new THREE.MeshBasicMaterial({ map: signTex('PROYECTO LUNAR CUVONTES', 'PLATAFORMA COHETE CBTIS-011', '#1a0b2e', '#00f5ff', '#ffd166') })
        );
        board.position.set(0, 4.4, 8.4);
        g.add(board);
      }

      const rk = this.buildRocketMesh(false);
      rk.root.position.y = 0.72;
      g.add(rk.root);
      this.campusRocketGroup = rk.root;
      this.rocketStages = {
        thruster: rk.thrusterG,
        hull: rk.hullG,
        navcore: rk.navG,
        flame: rk.flameG,
        navRing: rk.navRing
      };

      g.position.copy(LAUNCHPAD_POS);
      scene.add(g);
      this.launchpadGroup = g;

      if (typeof mapFeatures !== 'undefined') {
        mapFeatures.push({ x: LAUNCHPAD_POS.x, z: LAUNCHPAD_POS.z, w: 18, d: 18, color: '#9b5de5' });
      }
      if (typeof addCollider === 'function') {
        addCollider(LAUNCHPAD_POS.x + 6.2, LAUNCHPAD_POS.z - 3.5, 2.6, 2.6, 15.5);
      }
      if (typeof addWalkable === 'function') {
        addWalkable(LAUNCHPAD_POS.x - 8.5, LAUNCHPAD_POS.x + 8.5, LAUNCHPAD_POS.z - 8.5, LAUNCHPAD_POS.z + 8.5, () => 0.72);
      }

      const conG = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.15, 1.0), steelM);
      base.position.y = 0.58; base.castShadow = true; conG.add(base);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.72), new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
      scr.position.set(0, 1.38, 0.25); scr.rotation.x = -0.45; conG.add(scr);
      conG.position.copy(CONSOLE_POS);
      scene.add(conG);

      const conTag = (typeof makeTag === 'function') ? makeTag(conG, 'Cohete Lunar (E)', '🚀') : null;
      if (conTag) conTag.position.y = 2.65;

      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Consola Espacial de Cuvontes',
          role: 'Misión Lunar • Proyecto Cohete CBTIS-011',
          tag: conTag,
          pos: CONSOLE_POS.clone(),
          profile: {
            name: 'Cuvontes Espacial',
            hoodieColor: '#344e41',
            hasHoodie: true,
            hasGlasses: true,
            bgTop: '#10002b',
            bgBot: '#050814'
          },
          getDialogue: () => this.getConsoleDialogue()
        });
      }

      this.spawnRocketParts();
      this.refreshCampusRocketVisuals();
    },

    spawnRocketParts() {
      const specs = [
        {
          id: 'thruster',
          name: 'Propulsor de Plasma',
          place: 'Junto a Talleres de Especialidad',
          pos: new THREE.Vector3(38.5, 0.2, -62),
          color: 0xff5400,
          desc: 'Motor de combustible termonuclear modificado por los alumnos de Mecatrónica.'
        },
        {
          id: 'hull',
          name: 'Fuselaje Titanio-Guinda',
          place: 'Bulevar Este / Estacionamiento',
          pos: new THREE.Vector3(84, 0.2, 52),
          color: 0xffd166,
          desc: 'Blindaje aeroespacial pintado con los colores oficiales del CBTIS 011.'
        },
        {
          id: 'navcore',
          name: 'Módulo Cuántico Lunar',
          place: 'Azotea Edificio 2 Pisos',
          pos: new THREE.Vector3(44, 8.85, 34),
          color: 0x00f5ff,
          desc: 'Computadora orbital programada por Derek y Cuvontes para aterrizar en la Luna.'
        }
      ];

      specs.forEach((sp, idx) => {
        const g = new THREE.Group();
        const crate = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.62, 1),
          new THREE.MeshBasicMaterial({ color: sp.color })
        );
        crate.position.y = 1.3; g.add(crate);

        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.95, 0.08, 8, 22),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        halo.position.y = 1.3; g.add(halo);

        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.45, 14, 10, 1, true),
          new THREE.MeshBasicMaterial({ color: sp.color, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
        );
        beam.position.y = 7.0; g.add(beam);

        g.position.copy(sp.pos);
        scene.add(g);

        const tag = (typeof makeTag === 'function') ? makeTag(g, `Pieza Cohete #${idx + 1}`, '🚀') : null;
        if (tag) tag.position.y = 2.6;

        const item = { id: sp.id, name: sp.name, place: sp.place, pos: sp.pos.clone(), group: g, crate, halo, tag, color: sp.color };
        this.partPickups.push(item);

        if (typeof registerInteractiveProp === 'function') {
          registerInteractiveProp({
            name: sp.name,
            role: `Pieza del Cohete Lunar (${idx + 1}/3) • ${sp.place}`,
            tag,
            pos: sp.pos.clone(),
            getDialogue: () => ({
              text: state.moonPartsSet.has(sp.id)
                ? `Ya instalaste el ${sp.name} en la Plataforma de Lanzamiento.`
                : `¡Encontraste "${sp.name}"! ${sp.desc}\n¿Enviarlo a la plataforma del Cohete Lunar de Cuvontes?`,
              choices: state.moonPartsSet.has(sp.id)
                ? [{ label: 'Cerrar', close: true }]
                : [
                    {
                      label: `🚀 Instalar pieza en el Cohete (${state.moonPartsSet.size + 1}/3 • +$120)`,
                      action: () => this.collectPart(item)
                    },
                    { label: 'Luego', close: true }
                  ]
            })
          });
        }
      });
    },

    collectPart(item) {
      if (state.moonPartsSet.has(item.id)) return;
      state.moonQuestStarted = true;
      state.moonPartsSet.add(item.id);
      state.moonPartsFound = state.moonPartsSet.size;
      item.group.visible = false;

      const reward = Math.round(120 * U10.talents.getMoneyMultiplier());
      state.money += reward;
      state.rep += 16;
      U10.stats.data.totalMoneyEarned += reward;
      if (typeof gainXP === 'function') gainXP(65);
      if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
      if (typeof spawnParticles === 'function') {
        spawnParticles(item.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 24, item.color, 6, 5, 0.75, 0.22);
      }

      if (state.moonPartsFound >= 3) {
        state.rocketBuilt = true;
        showToast('🚀✨ ¡COHETE CBTIS-011 ENSAMBLADO! Ve a la Plataforma Noreste (76, -88) para despegar a LA LUNA.', '#00f5ff');
      } else {
        showToast(`🚀 Pieza instalada: ${item.name} (${state.moonPartsFound}/3) • +$${reward}`, '#ffd166');
      }
      this.refreshCampusRocketVisuals();
      if (typeof updateHUD === 'function') updateHUD();
    },

    refreshCampusRocketVisuals() {
      if (!this.rocketStages) return;
      const set = state.moonPartsSet || new Set();
      if (this.rocketStages.thruster) this.rocketStages.thruster.visible = state.rocketBuilt || set.has('thruster');
      if (this.rocketStages.hull) this.rocketStages.hull.visible = state.rocketBuilt || set.has('hull');
      if (this.rocketStages.navcore) this.rocketStages.navcore.visible = state.rocketBuilt || set.has('navcore');
      this.partPickups.forEach(p => {
        if (p.group) p.group.visible = !set.has(p.id);
      });
    },

    getConsoleDialogue() {
      const count = state.moonPartsSet ? state.moonPartsSet.size : 0;
      const ready = state.rocketBuilt || count >= 3;
      if (!ready) {
        const missing = this.partPickups
          .filter(p => !state.moonPartsSet.has(p.id))
          .map(p => `• ${p.name} (${p.place})`)
          .join('\n');
        return {
          text: `🚀 CONSOLA ESPACIAL DE CUVONTES (Piezas: ${count}/3):\n"Me dio flojera subir las piezas solo... pero si me traes las 3 partes del cohete nos lanzamos directo a LA LUNA a tumbar al Emperador OVNI."\n\nTe falta recoger:\n${missing}`,
          choices: [
            {
              label: '🛠️ Activar Rastreo de Piezas del Cohete',
              action: () => {
                state.moonQuestStarted = true;
                showToast('🚀 Busca los 3 haces de luz (Talleres, Bulevar Este y Azotea 2 Pisos).', '#00f5ff');
              }
            },
            {
              label: '💵 Comprar Ensamblaje Express ($450 — Armar Cohete Ya)',
              action: () => {
                if (state.money >= 450) {
                  state.money -= 450;
                  U10.stats.data.totalMoneySpent += 450;
                  this.partPickups.forEach(p => state.moonPartsSet.add(p.id));
                  state.moonPartsFound = 3;
                  state.rocketBuilt = true;
                  this.refreshCampusRocketVisuals();
                  if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
                  if (typeof updateHUD === 'function') updateHUD();
                  showToast('🚀 ¡COHETE ARMADO! Habla de nuevo con la Consola para despegar a LA LUNA.', '#00f5ff');
                } else {
                  showToast('❌ Te faltan $450 (o busca las 3 piezas gratis en el campus).', '#ef476f');
                }
              }
            },
            { label: 'Luego vuelvo', close: true }
          ]
        };
      }

      return {
        text: `🚀 ¡COHETE CBTIS-011 APOLLO SONORA LISTO!\nCombustible: lleno • Gravedad destino: ~33% (Saltos Lunares)\nEmperador OVNI Lunar: ${state.moonBossDefeated ? '✅ DERROTADO (Puedes volver o pedir revancha)' : '☠️ AMENAZA ACTIVA (5 FASES • 2,400 HP)'}`,
        choices: [
          { label: '🚀🌕 ¡INICIAR DESPEGUE HACIA LA LUNA!', action: () => this.launchToMoon() },
          { label: 'Todavía no', close: true }
        ]
      };
    },

    // ---------------------------------------------------------------------------------------------
    // 2.4 CONSTRUCCIÓN DIFERIDA (LAZY BUILD) DE LA DIMENSIÓN "LA LUNA"
    // ---------------------------------------------------------------------------------------------
    buildMoonDimension() {
      if (this.moonRoot || typeof scene === 'undefined') return;

      const root = new THREE.Group();
      root.position.copy(MOON_C);
      root.visible = false;
      scene.add(root);
      this.moonRoot = root;

      const moonTex = this.createMoonSurfaceTex();
      const groundMat = new THREE.MeshLambertMaterial({
        map: moonTex || null,
        color: moonTex ? 0xffffff : 0x9aa0ad
      });
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(MOON_RADIUS + 12, MOON_RADIUS + 16, 4.0, 48), groundMat);
      floor.position.y = -2.0;
      floor.receiveShadow = true;
      root.add(floor);

      const rimMat = new THREE.MeshLambertMaterial({ color: 0x7a808f });
      const darkPitMat = new THREE.MeshLambertMaterial({ color: 0x474c59 });
      const crystalMat = new THREE.MeshBasicMaterial({ color: 0x9b5de5 });
      const cyanCrystalMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff });

      const craterDefs = [
        [-28, 22, 7.5], [26, 20, 8.2], [-34, -12, 9.0], [34, -14, 8.4],
        [-18, -42, 7.0], [20, -44, 7.8], [0, -54, 10.5], [-48, 8, 6.8],
        [48, 6, 7.2], [-16, 38, 6.2], [18, 40, 6.6], [-42, -36, 8.0],
        [42, -34, 7.5], [0, 8, 5.2]
      ];
      craterDefs.forEach(([cx, cz, r], idx) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.14, 8, 24), rimMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(cx, 0.28, cz);
        root.add(rim);

        const pit = new THREE.Mesh(new THREE.CircleGeometry(r * 0.88, 20), darkPitMat);
        pit.rotation.x = -Math.PI / 2;
        pit.position.set(cx, 0.04, cz);
        root.add(pit);

        if (idx % 2 === 0) {
          const cry = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.8, 5), idx % 4 === 0 ? cyanCrystalMat : crystalMat);
          cry.position.set(cx + r * 0.85, 1.3, cz);
          cry.rotation.z = -0.25;
          root.add(cry);
        }
        this.lunarCratersMeta.push({ x: MOON_C.x + cx, z: MOON_C.z + cz, r });
      });

      const earthG = new THREE.Group();
      const earthTex = this.createEarthTex();
      const earthSphere = new THREE.Mesh(
        new THREE.SphereGeometry(26, 32, 24),
        new THREE.MeshBasicMaterial({ map: earthTex || null, color: earthTex ? 0xffffff : 0x2563eb })
      );
      const earthAtmo = new THREE.Mesh(
        new THREE.SphereGeometry(27.8, 28, 20),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.BackSide })
      );
      earthG.add(earthSphere, earthAtmo);
      earthG.position.set(0, 62, -135);
      root.add(earthG);
      this.earthMesh = earthSphere;

      const mStarPos = [];
      for (let i = 0; i < 360; i++) {
        const ang = Math.random() * Math.PI * 2;
        const elev = 12 + Math.random() * 95;
        const dist = 110 + Math.random() * 85;
        mStarPos.push(Math.cos(ang) * dist, elev, Math.sin(ang) * dist);
      }
      const mStarGeo = new THREE.BufferGeometry();
      mStarGeo.setAttribute('position', new THREE.Float32BufferAttribute(mStarPos, 3));
      root.add(new THREE.Points(mStarGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.4 })));

      const flagG = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 6.2, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.2 }));
      pole.position.y = 3.1; flagG.add(pole);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.8, roughness: 0.2 }));
      bar.rotation.z = Math.PI / 2; bar.position.set(1.6, 5.9, 0); flagG.add(bar);
      const cloth = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 1.9),
        new THREE.MeshBasicMaterial({
          map: typeof signTex === 'function' ? signTex('CBTIS 011', 'PRIMER PLANTEL EN LA LUNA', '#7b1e32', '#ffffff', '#ffd166') : null,
          side: THREE.DoubleSide
        })
      );
      cloth.position.set(1.6, 4.95, 0);
      flagG.add(cloth);
      flagG.position.set(-10, 0, 22);
      root.add(flagG);
      this.moonFlagMesh = cloth;

      const archM = new THREE.MeshStandardMaterial({ color: 0x1e1633, metalness: 0.75, roughness: 0.28 });
      const neonM = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
      [[-24, -28], [24, -28], [-18, -46], [18, -46]].forEach(([ax, az]) => {
        const ob = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.8, 12.5, 6), archM);
        ob.position.set(ax, 6.2, az); root.add(ob);
        const top = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), neonM);
        top.position.set(ax, 13.4, az); root.add(top);
      });

      const retRk = this.buildRocketMesh(true);
      retRk.root.position.set(0, 0, 30);
      root.add(retRk.root);
      this.moonReturnRocket = retRk.root;
      const retTag = (typeof makeTag === 'function') ? makeTag(retRk.root, 'Volver a Hermosillo (E)', '🌍') : null;
      if (retTag) retTag.position.y = 4.2;

      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Cohete de Regreso a Hermosillo',
          role: 'Módulo Lunar • CBTIS-011',
          tag: retTag,
          pos: new THREE.Vector3(MOON_C.x, MOON_C.y, MOON_C.z + 25.5),
          getDialogue: () => ({
            text: '🌍 Módulo Apollo Sonora listo para reingreso atmosférico rumbo a Calle Alfredo Eguiarte. ¿Regresamos al CBTIS 011?',
            choices: [
              { label: '🌍 ¡Regresar al CBTIS 011 en Hermosillo!', action: () => this.exitMoon() },
              { label: 'Quedarme explorando la Luna', close: true }
            ]
          })
        });
      }

      // Luz dedicada que se apaga cuando no estás en la Luna
      const mLight = new THREE.PointLight(0xb8c0ff, 2.2, 160);
      mLight.position.set(0, 38, 10);
      mLight.visible = false;
      root.add(mLight);
      this.moonAmbientLight = mLight;

      this.buildLunarEmperorBoss(root);
      U10.log('moon', 'Dimensión La Luna construida bajo demanda (lazy build).');
    },

    // ---------------------------------------------------------------------------------------------
    // 2.5 JEFE FINAL LUNAR: EMPERADOR OVNI LUNAR (5 FASES • 2,400 HP)
    // ---------------------------------------------------------------------------------------------
    buildLunarEmperorBoss(moonRoot) {
      const g = new THREE.Group();
      const hullM = new THREE.MeshStandardMaterial({ color: 0x240046, metalness: 0.85, roughness: 0.2 });
      const goldM = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.9, roughness: 0.18 });
      const cyanM = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
      const pinkM = new THREE.MeshBasicMaterial({ color: 0xff0054 });

      const mainDisc = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 8.8, 2.6, 28), hullM);
      mainDisc.castShadow = true; g.add(mainDisc);

      const upperDome = new THREE.Mesh(
        new THREE.SphereGeometry(4.2, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshBasicMaterial({ color: 0x9b5de5, transparent: true, opacity: 0.8 })
      );
      upperDome.position.y = 1.1; g.add(upperDome);

      const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 1), cyanM);
      coreOrb.position.y = -1.6; g.add(coreOrb);

      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(9.8, 0.42, 10, 36), goldM);
      outerRing.rotation.x = Math.PI / 2; g.add(outerRing);

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 6), i % 2 ? pinkM : cyanM);
        spike.position.set(Math.cos(ang) * 10.6, 0, Math.sin(ang) * 10.6);
        spike.rotation.z = -Math.PI / 2;
        spike.rotation.y = -ang;
        outerRing.add(spike);
      }

      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.25, 8, 24), pinkM);
      crownRing.rotation.x = Math.PI / 2; crownRing.position.y = 4.9; g.add(crownRing);

      const shieldMesh = new THREE.Mesh(
        new THREE.SphereGeometry(11.6, 22, 18),
        new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.24, wireframe: true })
      );
      shieldMesh.visible = false;
      g.add(shieldMesh);

      const bossLight = new THREE.PointLight(0x9b5de5, 4.2, 52);
      bossLight.position.y = 2.0;
      g.add(bossLight);

      g.position.set(0, 6.2, -28);
      moonRoot.add(g);

      const bTag = (typeof makeTag === 'function') ? makeTag(g, 'EMPERADOR OVNI LUNAR', '👑') : null;
      if (bTag) bTag.position.y = 7.4;

      this.boss.group = g;
      this.boss.coreOrb = coreOrb;
      this.boss.outerRing = outerRing;
      this.boss.crownRing = crownRing;
      this.boss.shieldMesh = shieldMesh;
      this.boss.bossLight = bossLight;
      this.boss.tag = bTag;
      this.boss.pos.set(MOON_C.x, MOON_C.y + 6.2, MOON_C.z - 28);

      // Exponer alias globales para compatibilidad con audio.js v8 y main.js v8
      window.lunarBoss = this.boss;
      window.damageLunarBoss = (dmg) => this.damageLunarBoss(dmg);

      // 4 Cristales de Escudo con rayos en coordenadas locales de moonRoot (se ocultan al salir)
      this.shieldCrystals = [];
      [[-18, -14], [18, -14], [-18, -40], [18, -40]].forEach(([cx, cz], idx) => {
        const cg = new THREE.Group();
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 1.6, 8), hullM);
        ped.position.y = 0.8; cg.add(ped);
        const cry = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), cyanM);
        cry.position.y = 3.0; cg.add(cry);

        const beam = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(cx, 3.0, cz),
            new THREE.Vector3(this.boss.pos.x - MOON_C.x, this.boss.pos.y - MOON_C.y, this.boss.pos.z - MOON_C.z)
          ]),
          new THREE.LineBasicMaterial({ color: 0x00f5ff })
        );
        beam.visible = false;
        moonRoot.add(beam);

        cg.position.set(cx, 0, cz);
        moonRoot.add(cg);
        this.shieldCrystals.push({
          idx,
          group: cg,
          cry,
          beam,
          localX: cx,
          localZ: cz,
          pos: new THREE.Vector3(MOON_C.x + cx, MOON_C.y, MOON_C.z + cz),
          hp: 150,
          alive: false
        });
      });

      // Altar de desafío al Emperador
      const challG = new THREE.Group();
      const pedC = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 0.9, 8), hullM);
      pedC.position.y = 0.45; challG.add(pedC);
      const orbC = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), pinkM);
      orbC.position.y = 1.6; challG.add(orbC);
      challG.position.set(0, 0, -6);
      moonRoot.add(challG);

      const chTag = (typeof makeTag === 'function') ? makeTag(challG, 'Desafiar Emperador Lunar (E)', '👑') : null;
      if (chTag) chTag.position.y = 2.8;

      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Trono del Emperador OVNI Lunar',
          role: 'Jefe Final Lunar • 5 Fases • 2,400 HP',
          tag: chTag,
          pos: new THREE.Vector3(MOON_C.x, MOON_C.y, MOON_C.z - 6),
          profile: this.boss.profile,
          getDialogue: () => ({
            text: state.moonBossDefeated
              ? '👑 El Emperador OVNI Lunar ya fue derrotado y la Luna es territorio del CBTIS 011. ¿Quieres una revancha espacial?'
              : '👑🛸 "INSOLENTES ESTUDIANTES DE HERMOSILLO... ¿CONSTRUYERON UN COHETE PARA INVADIR MI LUNA? ¡PRUEBEN MIS 5 FASES ORBITALES!"',
            choices: [
              { label: '⚔️👑 ¡DESAFIAR AL EMPERADOR OVNI LUNAR! (5 Fases • 2,400 HP)', action: () => this.startLunarBossFight() },
              { label: 'Explorar la Luna un poco más', close: true }
            ]
          })
        });
      }
    },

    // ---------------------------------------------------------------------------------------------
    // 2.6 VIAJE A LA LUNA Y REGRESO A HERMOSILLO
    // ---------------------------------------------------------------------------------------------
    launchToMoon() {
      this.buildMoonDimension();
      if (state.inCar && typeof exitCar === 'function') exitCar();
      if (state.inHell && typeof exitHell === 'function') exitHell();
      if (U10.isInTunnel() && U10.moleTunnel && U10.moleTunnel.exitTunnel) U10.moleTunnel.exitTunnel();

      const portalOverlay = document.getElementById('portal-transition');
      const arrive = () => {
        if (portalOverlay) {
          portalOverlay.classList.add('active', 'moon-warp');
          setTimeout(() => portalOverlay.classList.remove('active', 'moon-warp'), 650);
        }
        this.enterMoonSurface();
      };

      if (typeof startCinematic === 'function') {
        if (this.rocketStages.flame) this.rocketStages.flame.visible = true;
        startCinematic('u10_rocket_launch', 6.8, '🚀 ¡DESPEGUE RUMBO A LA LUNA!', () => {
          if (this.campusRocketGroup) this.campusRocketGroup.position.set(0, 0.72, 0);
          if (this.rocketStages.flame) this.rocketStages.flame.visible = false;
          arrive();
        }, 'PROYECTO ESPACIAL CUVONTES • APOLLO 011');
      } else {
        arrive();
      }
    },

    enterMoonSurface() {
      this.buildMoonDimension();
      this.savedWeatherBeforeMoon = typeof weatherMode !== 'undefined' ? weatherMode : 0;
      state.inMoon = true;
      state.inCentro = false;
      U10.setTunnelFlag(false);

      if (this.moonRoot) this.moonRoot.visible = true;
      if (this.moonAmbientLight) this.moonAmbientLight.visible = true;
      if (this.boss.bossLight) this.boss.bossLight.visible = true;
      document.body.classList.add('in-moon', 'theme-moon');

      player.pos.set(MOON_C.x, MOON_C.y + 0.5, MOON_C.z + 20);
      player.velX = 0; player.velY = 0; player.velZ = 0;
      player.rotY = Math.PI;

      if (typeof squadAI !== 'undefined') {
        squadAI.forEach((ai, idx) => {
          ai.pos.set(MOON_C.x + (idx - 1) * 3.2, MOON_C.y + 0.5, MOON_C.z + 22);
          ai.target.copy(ai.pos);
          if (ai.mesh) ai.mesh.root.position.copy(ai.pos);
          if (typeof sayBubble === 'function') sayBubble(ai, '¡NO MANCHES, ESTAMOS EN LA LUNA! 🌕🚀', 4.5);
        });
      }

      if (typeof skyUniforms !== 'undefined') {
        skyUniforms.topColor.value.setHex(0x020208);
        skyUniforms.bottomColor.value.setHex(0x090d24);
        skyUniforms.aurora.value = 0.28;
      }
      if (typeof starsMesh !== 'undefined' && starsMesh) starsMesh.material.opacity = 1.0;
      if (typeof weatherMat !== 'undefined' && weatherMat) weatherMat.opacity = 0;
      scene.fog = new THREE.FogExp2(0x050714, 0.0022);
      if (typeof sunLight !== 'undefined') { sunLight.color.setHex(0xdbeafe); sunLight.intensity = 1.05; }
      if (typeof hemiLight !== 'undefined') { hemiLight.color.setHex(0x94a3b8); hemiLight.groundColor.setHex(0x1e1b2e); hemiLight.intensity = 0.55; }

      if (typeof audio !== 'undefined' && audio.setMode) audio.setMode('moon');
      if (typeof updateHUD === 'function') updateHUD();
      if (typeof unlockEgg === 'function') {
        unlockEgg('moon_landing', 'Un Gran Paso para el 011', '¡Aterrizaste en LA LUNA con el Cohete de Cuvontes! Disfruta la baja gravedad lunar.');
      }
      showToast('🌕🚀 ¡BIENVENIDO A LA LUNA! Gravedad reducida (saltos altos). Acércate al Trono del Emperador OVNI (E)!', '#9b5de5');
    },

    exitMoon() {
      state.inMoon = false;
      this.cleanupBossHazards();
      this.resetBoss();

      if (this.moonRoot) this.moonRoot.visible = false;
      if (this.moonAmbientLight) this.moonAmbientLight.visible = false;
      if (this.boss.bossLight) this.boss.bossLight.visible = false;
      document.body.classList.remove('in-moon', 'theme-moon', 'boss-ovni', 'boss-shielded', 'boss-titan');

      player.pos.set(CONSOLE_POS.x, 0, CONSOLE_POS.z + 4.5);
      player.velX = 0; player.velY = 0; player.velZ = 0;

      if (typeof squadAI !== 'undefined') {
        squadAI.forEach((ai, idx) => {
          ai.pos.set(CONSOLE_POS.x + (idx - 1) * 3, 0, CONSOLE_POS.z + 6);
          ai.target.copy(ai.pos);
          if (ai.mesh) ai.mesh.root.position.copy(ai.pos);
        });
      }
      if (typeof skyUniforms !== 'undefined') skyUniforms.aurora.value = 0;
      if (typeof setWeather === 'function') setWeather(this.savedWeatherBeforeMoon || 0);
      if (typeof audio !== 'undefined') {
        if (audio.playPortal) audio.playPortal();
        if (audio.setMode) audio.setMode('chill');
      }
      if (typeof updateHUD === 'function') updateHUD();
      showToast('🌍 Aterrizaje completado de vuelta en el CBTIS 011 Hermosillo.', '#06d6a0');
    },

    // ---------------------------------------------------------------------------------------------
    // 2.7 COMBATE DE 5 FASES Y LIMPIEZA REAL CON .dispose()
    // ---------------------------------------------------------------------------------------------
    cleanupBossHazards() {
      this.orbitalBeams.forEach(b => { U10.dispose3D(b.warn); U10.dispose3D(b.beam); });
      this.orbitalBeams = [];
      this.lunarMeteors.forEach(m => U10.dispose3D(m.mesh));
      this.lunarMeteors = [];
      this.lunarDrones.forEach(d => U10.dispose3D(d.mesh));
      this.lunarDrones = [];
      this.lunarWaves.forEach(w => U10.dispose3D(w.mesh));
      this.lunarWaves = [];
      this.shieldCrystals.forEach(c => {
        c.alive = false;
        if (c.beam) c.beam.visible = false;
        if (c.cry) c.cry.visible = !state.moonBossDefeated;
      });
      if (this.boss.shieldMesh) this.boss.shieldMesh.visible = false;
      document.body.classList.remove('boss-shielded');
    },

    resetBoss() {
      const b = this.boss;
      b.active = false;
      b.stunTimer = 0;
      if (b.group) b.group.scale.setScalar(1.0);
      if (b.shieldMesh) b.shieldMesh.visible = false;
      document.body.classList.remove('boss-ovni', 'boss-shielded', 'boss-titan');
      const bh = document.getElementById('boss-hud');
      if (bh) bh.classList.remove('active');
    },

    startLunarBossFight() {
      if (!state.inMoon) return;
      this.cleanupBossHazards();

      const b = this.boss;
      b.active = true;
      b.hp = b.maxHp = 2400;
      b.phase = 1;
      b.stunTimer = 0;
      b.timer = 1.4;
      b.beamCD = 4.2;
      b.meteorCD = 4.8;
      b.spiralCD = 3.6;
      b.teleportCD = 6.0;
      b.pos.set(MOON_C.x, MOON_C.y + 6.2, MOON_C.z - 28);
      if (b.group) { b.group.visible = true; b.group.scale.setScalar(1.0); }

      player.pos.set(MOON_C.x, MOON_C.y + 0.5, MOON_C.z + 8);
      player.rotY = Math.PI;

      document.body.classList.add('boss-ovni');
      document.body.classList.remove('boss-shielded', 'boss-titan');

      const bh = document.getElementById('boss-hud');
      if (bh) bh.classList.add('active');
      const bt = document.getElementById('boss-title');
      if (bt) bt.textContent = '👑🛸 EMPERADOR OVNI LUNAR (FASE 1/5 — ÓRBITA IMPERIAL)';
      if (typeof updateBossBar === 'function') updateBossBar(b.hp, b.maxHp);

      if (window.UIController) {
        if (window.UIController.setBossMeta) {
          window.UIController.setBossMeta({ title: 'Emperador OVNI Lunar', phase: '1/5', key: 'ovni', titan: false });
        }
        if (window.UIController.setBossTelegraph) {
          window.UIController.setBossTelegraph('Aprovecha la baja gravedad para saltar sobre ondas orbitales');
        }
      }

      if (typeof audio !== 'undefined') {
        if (audio.setMode) audio.setMode('boss');
        if (audio.playLunarOrbitalBeam) audio.playLunarOrbitalBeam();
        if (audio.playBossVoice) audio.playBossVoice('ovni');
      }
      if (typeof liveComms !== 'undefined' && liveComms.say) {
        liveComms.say('Emperador OVNI', '¡BIENVENIDOS A MI TRONO LUNAR! ¡EN 5 FASES SERÁN POLVO ESTELAR!', b.profile, '#9b5de5', 4.8);
      }
      showToast('👑🛸 ¡COMBATE FINAL LUNAR (5 FASES)! Usa la baja gravedad para esquivar rayos y ondas.', '#9b5de5');
    },

    spawnLunarOrbitalBeam(x, z, radius = 3.2, delay = 1.0) {
      const warn = new THREE.Mesh(
        new THREE.RingGeometry(0.5, radius, 26),
        new THREE.MeshBasicMaterial({ color: 0xff0054, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
      );
      warn.rotation.x = -Math.PI / 2;
      warn.position.set(x, MOON_C.y + 0.14, z);
      scene.add(warn);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.55, radius * 0.8, 42, 14, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      beam.position.set(x, MOON_C.y + 21, z);
      beam.visible = false;
      scene.add(beam);

      this.orbitalBeams.push({ warn, beam, pos: new THREE.Vector3(x, MOON_C.y, z), radius, timer: delay, fired: false, life: 0.6, hit: false });
    },

    spawnLunarDrone(angleOffset) {
      const dg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), new THREE.MeshStandardMaterial({ color: 0x9b5de5, metalness: 0.7, roughness: 0.25 }));
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff0054 }));
      eye.position.z = 0.9; dg.add(body, eye);
      dg.position.set(this.boss.pos.x + Math.cos(angleOffset) * 14, MOON_C.y + 4.5, this.boss.pos.z + Math.sin(angleOffset) * 14);
      scene.add(dg);
      this.lunarDrones.push({ mesh: dg, hp: 140, angle: angleOffset, fireCD: 1.4 });
    },

    spawnLunarMeteor(targetPos) {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.3, 0),
        new THREE.MeshBasicMaterial({ color: 0x9b5de5 })
      );
      m.position.set(targetPos.x + (Math.random() - 0.5) * 10, MOON_C.y + 32, targetPos.z + (Math.random() - 0.5) * 10);
      scene.add(m);
      const vel = targetPos.clone().sub(m.position).normalize().multiplyScalar(20);
      this.lunarMeteors.push({ mesh: m, vel, life: 3.0 });
    },

    spawnLunarShockwave() {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(2.5, 0.32, 8, 32),
        new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.9 })
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(this.boss.pos.x, MOON_C.y + 0.55, this.boss.pos.z);
      scene.add(mesh);
      this.lunarWaves.push({ mesh, radius: 2.5, maxR: 34, speed: 15.5, hit: false });
    },

    damageCrystal(idx, dmg) {
      const c = this.shieldCrystals[idx];
      if (!c || !c.alive) return;
      c.hp -= dmg;
      U10.stats.data.totalDamageDealt += dmg;
      if (typeof spawnFloatingNum === 'function') spawnFloatingNum(c.pos.clone().add(new THREE.Vector3(0, 3.4, 0)), `💎 -${dmg}`, '#00f5ff');
      if (c.hp <= 0) {
        c.alive = false;
        c.cry.visible = false;
        c.beam.visible = false;
        if (typeof audio !== 'undefined' && audio.playCrystalShatter) audio.playCrystalShatter();
        shakeTimer = 0.35;
        if (typeof spawnParticles === 'function') spawnParticles(c.pos.clone().add(new THREE.Vector3(0, 3.0, 0)), 24, 0x00f5ff, 8, 6, 0.75, 0.24);
        const rem = this.shieldCrystals.filter(x => x.alive).length;
        if (rem === 0 && this.boss.active) {
          if (this.boss.shieldMesh) this.boss.shieldMesh.visible = false;
          this.boss.stunTimer = 4.2;
          document.body.classList.remove('boss-shielded');
          if (typeof audio !== 'undefined' && audio.playPostureBreak) audio.playPostureBreak();
          if (window.UIController && window.UIController.setBossStagger) window.UIController.setBossStagger(100, true);
          showToast('💎💥 ¡CRISTALES DESTRUIDOS! El Emperador perdió el escudo (x1.75 daño)!', '#ffd166');
        } else {
          showToast(`💎 ¡Cristal Lunar destruido! Quedan ${rem} alimentando el escudo.`, '#00f5ff');
        }
      }
    },

    damageLunarDrone(idx, dmg) {
      const d = this.lunarDrones[idx];
      if (!d) return;
      d.hp -= dmg;
      U10.stats.data.totalDamageDealt += dmg;
      if (typeof spawnFloatingNum === 'function') spawnFloatingNum(d.mesh.position.clone(), `-${dmg}`, '#9b5de5');
      if (d.hp <= 0) {
        if (typeof audio !== 'undefined' && audio.playExplosion) audio.playExplosion();
        if (typeof spawnParticles === 'function') spawnParticles(d.mesh.position.clone(), 16, 0x9b5de5, 6, 5, 0.6, 0.22);
        U10.dispose3D(d.mesh);
        this.lunarDrones.splice(idx, 1);
      }
    },

    damageLunarBoss(dmg) {
      const b = this.boss;
      if (!b.active) return;
      this._bossHitInCast = true;

      const aliveCrystals = this.shieldCrystals.filter(c => c.alive).length;
      let actual = dmg;
      if (aliveCrystals > 0) {
        actual = Math.max(5, Math.round(dmg * 0.14));
        if (typeof audio !== 'undefined' && audio.playShieldHit) audio.playShieldHit();
        if (typeof spawnFloatingNum === 'function') spawnFloatingNum(b.pos.clone(), `🛡️ ESCUDO -${actual}`, '#00f5ff');
        showToast(`🛡️ ¡Destruye los ${aliveCrystals} Cristales Lunares para bajar el escudo!`, '#00f5ff');
      } else {
        if (b.stunTimer > 0) actual = Math.round(dmg * 1.75);
        if (typeof spawnFloatingNum === 'function') spawnFloatingNum(b.pos.clone(), `-${actual}`, b.stunTimer > 0 ? '#ffd166' : '#ff0054');
      }

      b.hp = Math.max(0, b.hp - actual);
      U10.stats.data.totalDamageDealt += actual;
      if (typeof updateBossBar === 'function') updateBossBar(b.hp, b.maxHp);
      const pct = b.hp / Math.max(1, b.maxHp);

      if (pct <= 0.80 && b.phase === 1) {
        b.phase = 2;
        if (b.shieldMesh) b.shieldMesh.visible = true;
        document.body.classList.add('boss-shielded');
        this.shieldCrystals.forEach(c => { c.alive = true; c.hp = 150; c.cry.visible = true; c.beam.visible = true; });
        const bt = document.getElementById('boss-title');
        if (bt) bt.textContent = '👑🛸 EMPERADOR OVNI LUNAR (FASE 2/5 — BARRERA DE CRISTALES)';
        if (window.UIController && window.UIController.setBossPhase) window.UIController.setBossPhase('2/5');
        if (typeof audio !== 'undefined' && audio.playPhaseShift) audio.playPhaseShift();
        showToast('💎 ¡FASE 2/5! 4 Cristales de Escudo activos — ¡destrúyelos primero!', '#00f5ff');
      } else if (pct <= 0.60 && b.phase === 2) {
        b.phase = 3;
        document.body.classList.remove('boss-shielded');
        const bt = document.getElementById('boss-title');
        if (bt) bt.textContent = '👑🛸 EMPERADOR OVNI LUNAR (FASE 3/5 — ESCUADRÓN ORBITAL)';
        if (window.UIController && window.UIController.setBossPhase) window.UIController.setBossPhase('3/5');
        if (typeof audio !== 'undefined' && audio.playPhaseShift) audio.playPhaseShift();
        for (let k = 0; k < 4; k++) this.spawnLunarDrone((k / 4) * Math.PI * 2);
        this.spawnLunarShockwave();
        showToast('🛸 ¡FASE 3/5! Drones Imperiales y Ondas de Choque — ¡Salta alto!', '#9b5de5');
      } else if (pct <= 0.40 && b.phase === 3) {
        b.phase = 4;
        const bt = document.getElementById('boss-title');
        if (bt) bt.textContent = '👑🛸 EMPERADOR OVNI LUNAR (FASE 4/5 — LLUVIA DE METEOROS)';
        if (window.UIController && window.UIController.setBossPhase) window.UIController.setBossPhase('4/5');
        if (typeof audio !== 'undefined' && audio.playPhaseShift) audio.playPhaseShift();
        for (let k = 0; k < 4; k++) this.spawnLunarMeteor(player.pos.clone().add(new THREE.Vector3((k - 1.5) * 6, 0, (k % 2 ? 5 : -5))));
        this.spawnLunarOrbitalBeam(player.pos.x, player.pos.z, 3.6, 0.95);
        showToast('☄️ ¡FASE 4/5! Lluvia de Meteoritos y Rayos Orbitales — ¡Usa Dash!', '#ff0054');
      } else if (pct <= 0.20 && b.phase === 4) {
        b.phase = 5;
        document.body.classList.add('boss-titan');
        const bt = document.getElementById('boss-title');
        if (bt) bt.textContent = '👑🌌 EMPERADOR OVNI OMEGA (FASE 5/5 — COLAPSO GALÁCTICO)';
        if (window.UIController && window.UIController.setBossPhase) window.UIController.setBossPhase('5/5 TITÁN');
        if (typeof audio !== 'undefined') {
          if (audio.setMode) audio.setMode('titan', true);
          if (audio.playTitanTransform) audio.playTitanTransform();
        }
        if (b.group) b.group.scale.setScalar(1.38);
        shakeTimer = 0.9;
        this.spawnLunarShockwave();
        for (let k = 0; k < 3; k++) {
          this.spawnLunarOrbitalBeam(player.pos.x + (k - 1) * 6, player.pos.z + (k % 2 ? 4 : -4), 3.0, 0.85);
        }
        showToast('👑🌌 ¡FASE FINAL 5/5! EMPERADOR OMEGA — ¡Remátalo con QTE (Q), Kameja (O) o Genkidama (I)!', '#ffd166');
      }

      if (b.hp <= 0) {
        this.cleanupBossHazards();
        this.resetBoss();
        if (b.group) b.group.visible = false;
        if (typeof resolveQTE === 'function') resolveQTE(false);

        state.moonBossDefeated = true;
        state.lunarGravityPower = true;
        state.lunarEndingUnlocked = true;
        U10.stats.data.bossesDefeatedCount++;

        const cash = Math.round(1400 * U10.talents.getMoneyMultiplier());
        state.money += cash;
        state.rep += 140;
        U10.stats.data.totalMoneyEarned += cash;
        if (typeof gainXP === 'function') gainXP(520);
        if (typeof audio !== 'undefined') {
          if (audio.playVictorySting) audio.playVictorySting();
          else if (audio.playFanfare) audio.playFanfare();
          if (audio.setMode) audio.setMode('moon');
        }
        if (typeof spawnParticles === 'function') {
          spawnParticles(b.pos.clone(), 48, 0xffd166, 14, 12, 1.3, 0.4);
          spawnParticles(b.pos.clone(), 40, 0x00f5ff, 12, 10, 1.2, 0.35);
        }
        if (typeof unlockEgg === 'function') {
          unlockEgg('moon_emperor', 'Conquistador de la Luna', `¡Derrotaste las 5 Fases del Emperador OVNI Lunar! +$${cash}, +140 Rep y Final 8 Secreto.`);
        }
        if (typeof updateHUD === 'function') updateHUD();
        showToast(`👑🌕 ¡EMPERADOR OVNI LUNAR DERROTADO! +$${cash} y Final 8 disponible en Celular (L) / Hub (F9).`, '#ffd166');
      }
    },

    castLunarPulse() {
      if (!state.lunarGravityPower || (typeof cine !== 'undefined' && cine.active) || state.inCar) {
        showToast('🔒 Derrota al Emperador OVNI Lunar para desbloquear el Pulso Gravitatorio Lunar.', '#9b5de5');
        return;
      }
      if (this.lunarPulseCD > 0) {
        showToast(`🌕 Pulso Lunar recargando (${this.lunarPulseCD.toFixed(1)}s)...`, '#9b5de5');
        return;
      }
      this.lunarPulseCD = 9.0 * U10.talents.getCooldownMultiplier();
      if (typeof audio !== 'undefined' && audio.playLunarPulse) audio.playLunarPulse();
      shakeTimer = 0.38;
      if (typeof spawnCineRing === 'function') spawnCineRing(player.pos.x, player.pos.y + 0.6, player.pos.z, 0x9b5de5, 18, 26);
      if (typeof spawnParticles === 'function') spawnParticles(player.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 32, 0x00f5ff, 10, 8, 0.8, 0.24);
      const dmg = Math.round(165 * (typeof getDmgMult === 'function' ? getDmgMult() : 1));
      if (typeof hitNearbyEnemiesAoE === 'function') hitNearbyEnemiesAoE(player.pos, 16, dmg, '🌕 PULSO LUNAR');
      showToast('🌕🌌 ¡PULSO GRAVITATORIO LUNAR DESATADO!', '#9b5de5');
    },

    // ---------------------------------------------------------------------------------------------
    // 2.8 ACTUALIZACIÓN FRAME A FRAME DE PIEZAS Y DIMENSIÓN LUNAR
    // ---------------------------------------------------------------------------------------------
    update(dt, elapsed) {
      if (this.lunarPulseCD > 0) this.lunarPulseCD = Math.max(0, this.lunarPulseCD - dt);

      // Piezas en el campus (solo animar si estás en Tierra/Campus)
      if (!state.inMoon && !state.inHell && !U10.isInTunnel()) {
        this.partPickups.forEach((p, idx) => {
          if (!p.group || !p.group.visible) return;
          p.crate.rotation.y += dt * 2.5;
          p.crate.position.y = 1.3 + Math.sin(elapsed * 3.5 + idx) * 0.22;
          p.halo.rotation.x = elapsed * 2.0 + idx;
          p.halo.rotation.y = elapsed * 1.4;
          if (p.tag && typeof camera !== 'undefined') p.tag.lookAt(camera.position);
        });
        if (this.rocketStages && this.rocketStages.navRing && this.rocketStages.navcore && this.rocketStages.navcore.visible) {
          this.rocketStages.navRing.rotation.z += dt * 2.2;
        }
      }

      if (!state.inMoon || !this.moonRoot) return;

      if (this.earthMesh) this.earthMesh.rotation.y += dt * 0.06;

      // Baja gravedad lunar suavizada con tope superior para saltos controlables
      if (!player.onGround && !state.inCar && !(typeof cine !== 'undefined' && cine.active)) {
        const lift = (U10.CONFIG.EARTH_GRAVITY - U10.CONFIG.MOON_GRAVITY) * dt;
        player.velY = Math.min(18, player.velY + lift);
      }

      // Cristales de escudo (en coordenadas locales de moonRoot)
      this.shieldCrystals.forEach((c, idx) => {
        if (!c.cry || !c.cry.visible) return;
        c.cry.rotation.y += dt * 2.8;
        c.cry.position.y = 3.0 + Math.sin(elapsed * 4 + idx) * 0.25;
        if (c.alive && c.beam && c.beam.visible) {
          const attr = c.beam.geometry.attributes.position;
          attr.setXYZ(1, this.boss.pos.x - MOON_C.x, this.boss.pos.y - MOON_C.y, this.boss.pos.z - MOON_C.z);
          attr.needsUpdate = true;
        }
      });

      const eDt = state.chronoTimer > 0 ? dt * 0.25 : dt;

      // Rayos orbitales telegrafiados
      for (let i = this.orbitalBeams.length - 1; i >= 0; i--) {
        const ob = this.orbitalBeams[i];
        if (!ob.fired) {
          ob.timer -= eDt;
          ob.warn.scale.setScalar(0.85 + Math.sin(elapsed * 24) * 0.16);
          if (ob.timer <= 0) {
            ob.fired = true;
            ob.warn.visible = false;
            ob.beam.visible = true;
            if (typeof audio !== 'undefined' && audio.playLunarOrbitalBeam) audio.playLunarOrbitalBeam();
            shakeTimer = 0.32;
            if (typeof spawnParticles === 'function') spawnParticles(ob.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 20, 0x00f5ff, 8, 9, 0.65, 0.26);
          }
        } else {
          ob.life -= eDt;
          ob.beam.scale.x = ob.beam.scale.z = Math.max(0.08, ob.life / 0.6);
          const dist2d = Math.hypot(player.pos.x - ob.pos.x, player.pos.z - ob.pos.z);
          if (!ob.hit && dist2d < ob.radius && player.dashTimer <= 0) {
            ob.hit = true;
            if (typeof damagePlayer === 'function') damagePlayer(25);
          }
          if (ob.life <= 0) {
            U10.dispose3D(ob.warn);
            U10.dispose3D(ob.beam);
            this.orbitalBeams.splice(i, 1);
          }
        }
      }

      // Meteoritos lunares
      for (let i = this.lunarMeteors.length - 1; i >= 0; i--) {
        const m = this.lunarMeteors[i];
        m.life -= eDt;
        m.mesh.position.addScaledVector(m.vel, eDt);
        m.mesh.rotation.x += dt * 5;
        m.mesh.rotation.z += dt * 4;
        if (m.mesh.position.y <= MOON_C.y + 0.8 || m.life <= 0) {
          if (typeof audio !== 'undefined' && audio.playRockSmash) audio.playRockSmash();
          if (typeof spawnParticles === 'function') spawnParticles(m.mesh.position.clone(), 16, 0x9b5de5, 7, 6, 0.65, 0.24);
          if (player.pos.distanceTo(m.mesh.position) < 3.8 && player.dashTimer <= 0 && typeof damagePlayer === 'function') damagePlayer(22);
          U10.dispose3D(m.mesh);
          this.lunarMeteors.splice(i, 1);
        }
      }

      // Ondas de choque lunares (saltables con baja gravedad)
      for (let i = this.lunarWaves.length - 1; i >= 0; i--) {
        const w = this.lunarWaves[i];
        w.radius += w.speed * eDt;
        w.mesh.scale.setScalar(w.radius / 2.5);
        w.mesh.material.opacity = Math.max(0, 1 - w.radius / w.maxR);
        const dist2d = Math.hypot(player.pos.x - w.mesh.position.x, player.pos.z - w.mesh.position.z);
        if (!w.hit && Math.abs(dist2d - w.radius) < 1.5 && (player.pos.y - MOON_C.y) < 1.5 && player.dashTimer <= 0) {
          w.hit = true;
          if (typeof damagePlayer === 'function') damagePlayer(20);
        }
        if (w.radius >= w.maxR) {
          U10.dispose3D(w.mesh);
          this.lunarWaves.splice(i, 1);
        }
      }

      // Drones lunares
      this.lunarDrones.forEach(d => {
        d.angle += eDt * 1.35;
        d.mesh.position.set(
          this.boss.pos.x + Math.cos(d.angle) * 14,
          MOON_C.y + 4.8 + Math.sin(elapsed * 3 + d.angle) * 1.4,
          this.boss.pos.z + Math.sin(d.angle) * 14
        );
        d.mesh.lookAt(player.pos);
        d.fireCD -= eDt;
        if (d.fireCD <= 0) {
          d.fireCD = 2.1;
          if (typeof spawnEnemyProjectile === 'function') spawnEnemyProjectile(d.mesh.position.clone(), 20, 0x9b5de5, 13, 0.36);
        }
      });

      // IA del Emperador OVNI Lunar
      const b = this.boss;
      if (!b.active || !b.group || (typeof cine !== 'undefined' && cine.active)) return;

      if (b.outerRing) b.outerRing.rotation.z += dt * (1.8 + b.phase * 0.45);
      if (b.crownRing) b.crownRing.rotation.z -= dt * 2.6;
      if (b.coreOrb) b.coreOrb.rotation.y += dt * 3.8;
      if (b.tag && typeof camera !== 'undefined') b.tag.lookAt(camera.position);

      if (b.stunTimer > 0) {
        b.stunTimer -= dt;
        b.pos.y = MOON_C.y + 2.4;
        b.group.position.set(b.pos.x - MOON_C.x, b.pos.y - MOON_C.y, b.pos.z - MOON_C.z);
        if (b.stunTimer <= 0 && window.UIController && window.UIController.setBossStagger) {
          window.UIController.setBossStagger(0, false);
        }
        return;
      }

      const orbSpd = 0.45 + b.phase * 0.14;
      b.pos.x = MOON_C.x + Math.sin(elapsed * orbSpd) * 18;
      b.pos.z = MOON_C.z - 22 + Math.cos(elapsed * orbSpd * 0.85) * 12;
      b.pos.y = MOON_C.y + 5.6 + Math.sin(elapsed * 2.6) * 0.9;
      b.group.position.set(b.pos.x - MOON_C.x, b.pos.y - MOON_C.y, b.pos.z - MOON_C.z);

      b.timer -= eDt;
      if (b.timer <= 0) {
        b.timer = Math.max(0.85, 1.85 - b.phase * 0.2);
        const bolts = b.phase >= 4 ? 5 : 3;
        for (let k = 0; k < bolts; k++) {
          const sp = (k - (bolts - 1) / 2) * 0.24;
          if (typeof spawnEnemyProjectile === 'function') {
            spawnEnemyProjectile(b.pos.clone(), 22 + b.phase * 1.4, k % 2 ? 0xff0054 : 0x00f5ff, 15, 0.4, sp);
          }
        }
      }

      b.beamCD -= eDt;
      if (b.beamCD <= 0) {
        b.beamCD = Math.max(2.2, 5.0 - b.phase * 0.55);
        this.spawnLunarOrbitalBeam(player.pos.x, player.pos.z, 3.3, 0.95);
        if (b.phase >= 4) {
          this.spawnLunarOrbitalBeam(player.pos.x + 5.5, player.pos.z, 2.5, 1.05);
          this.spawnLunarOrbitalBeam(player.pos.x - 5.5, player.pos.z, 2.5, 1.05);
        }
      }

      if (b.phase >= 3) {
        b.spiralCD -= eDt;
        if (b.spiralCD <= 0) {
          b.spiralCD = b.phase === 5 ? 3.2 : 4.8;
          this.spawnLunarShockwave();
        }
      }

      if (b.phase >= 4) {
        b.meteorCD -= eDt;
        if (b.meteorCD <= 0) {
          b.meteorCD = b.phase === 5 ? 2.4 : 3.8;
          this.spawnLunarMeteor(player.pos.clone());
        }
      }

      if (typeof qte !== 'undefined' && !qte.active) {
        qte.cooldown -= dt;
        if (qte.cooldown <= 0) {
          qte.cooldown = 5.4;
          if (typeof triggerQTE === 'function') triggerQTE(b);
        }
      }
    }
  };

  // ===============================================================================================
  // 3. HOOKS DE COLISIÓN, COMBATE, KAMEJA/GENKIDAMA (SIN DOBLE DAÑO) Y CINEMÁTICA DE DESPEGUE
  // ===============================================================================================
  U10.installMoonHooks = function () {
    // 1) Altura del suelo lunar
    if (typeof window.getFloorHeight === 'function' && !window.getFloorHeight._u10Moon) {
      const _origFloor = window.getFloorHeight;
      window.getFloorHeight = function (x, z, curY) {
        if (typeof state !== 'undefined' && state.inMoon) return MOON_C.y;
        return _origFloor(x, z, curY);
      };
      window.getFloorHeight._u10Moon = true;
    }

    // 2) Límites caminables en la Luna
    if (typeof window.moveWithSlide === 'function' && !window.moveWithSlide._u10Moon) {
      const _origSlide = window.moveWithSlide;
      window.moveWithSlide = function (pos, dx, dz, r = 0.48) {
        if (typeof state !== 'undefined' && state.inMoon) {
          const nx = pos.x + dx;
          const nz = pos.z + dz;
          const dist = Math.hypot(nx - MOON_C.x, nz - MOON_C.z);
          if (dist < MOON_RADIUS - 2) {
            pos.x = nx; pos.z = nz;
          } else {
            const ang = Math.atan2(nz - MOON_C.z, nx - MOON_C.x);
            pos.x = MOON_C.x + Math.cos(ang) * (MOON_RADIUS - 2.2);
            pos.z = MOON_C.z + Math.sin(ang) * (MOON_RADIUS - 2.2);
          }
          return;
        }
        _origSlide(pos, dx, dz, r);
      };
      window.moveWithSlide._u10Moon = true;
    }

    // 3) Detección de zona lunar y plataforma
    if (typeof window.detectZone === 'function' && !window.detectZone._u10Moon) {
      const _origZone = window.detectZone;
      window.detectZone = function (x, y, z) {
        if (state.inMoon) return '🌕 La Luna — Base del Emperador OVNI';
        if (Math.hypot(x - LAUNCHPAD_POS.x, z - LAUNCHPAD_POS.z) < 14) return '🚀 Plataforma Espacial Cuvontes';
        return _origZone(x, y, z);
      };
      window.detectZone._u10Moon = true;
    }

    // 4) Hooks respetando banderas _u10Moon ya establecidas por main.js v8
    if (typeof window.hitNearbyEnemiesAoE === 'function' && !window.hitNearbyEnemiesAoE._u10Moon) {
      const _origAoE = window.hitNearbyEnemiesAoE;
      window.hitNearbyEnemiesAoE = function (center, radius, dmg, label) {
        let hits = _origAoE(center, radius, dmg, label);
        if (state.inMoon && U10.moon.boss.active) {
          U10.moon.shieldCrystals.forEach((c, ci) => {
            if (c.alive && center.distanceTo(c.pos) < radius + 2.4) { U10.moon.damageCrystal(ci, dmg); hits++; }
          });
          for (let di = U10.moon.lunarDrones.length - 1; di >= 0; di--) {
            if (center.distanceTo(U10.moon.lunarDrones[di].mesh.position) < radius + 3.0) {
              U10.moon.damageLunarDrone(di, dmg); hits++;
            }
          }
          if (Math.hypot(center.x - U10.moon.boss.pos.x, center.z - U10.moon.boss.pos.z) < radius + 9.0) {
            U10.moon.damageLunarBoss(dmg); hits++;
          }
        }
        return hits;
      };
      window.hitNearbyEnemiesAoE._u10Moon = true;
    }

    if (typeof window.getActiveCombatTarget === 'function' && !window.getActiveCombatTarget._u10Moon) {
      const _origTgt = window.getActiveCombatTarget;
      window.getActiveCombatTarget = function () {
        if (state.inMoon && U10.moon.boss.active) {
          const cry = U10.moon.shieldCrystals.find(c => c.alive);
          if (cry) return { pos: cry.pos, hit: d => U10.moon.damageCrystal(cry.idx, d), name: 'Cristal Lunar' };
          return { pos: U10.moon.boss.pos, hit: d => U10.moon.damageLunarBoss(d), name: 'Emperador OVNI Lunar' };
        }
        return _origTgt();
      };
      window.getActiveCombatTarget._u10Moon = true;
    }

    if (typeof window.resolveQTE === 'function' && !window.resolveQTE._u10Moon) {
      const _origQTE = window.resolveQTE;
      window.resolveQTE = function (success) {
        const hitMoonBoss = qte.active && success && state.inMoon && U10.moon.boss.active;
        _origQTE(success);
        if (hitMoonBoss) {
          U10.moon.damageLunarBoss(Math.round(180 * (typeof getDmgMult === 'function' ? getDmgMult() : 1)));
        }
      };
      window.resolveQTE._u10Moon = true;
    }

    // Kameja y Genkidama: romper cristales en línea/área ANTES del golpe, y evitar doble daño con audio.js v8
    if (window.V7 && window.V7.kameja && !window.V7.kameja._u10Moon) {
      const _origKm = window.V7.kameja.applyDamage.bind(window.V7.kameja);
      window.V7.kameja.applyDamage = function () {
        U10.stats.data.kamejasFired++;
        U10.moon._bossHitInCast = false;

        if (state.inMoon && U10.moon.boss.active) {
          const so = window.V7.kameja.stateObj;
          U10.moon.shieldCrystals.forEach((c, i) => {
            if (!c.alive) return;
            const hit = (so && window.V7.isTargetHitByBeam)
              ? window.V7.isTargetHitByBeam(so.origin || player.pos, so.dir, c.pos, 68, 7.2)
              : true;
            if (hit) U10.moon.damageCrystal(i, 999);
          });
        }

        _origKm();

        // Fallback solo si audio.js no es v8 y no aplicó daño al jefe lunar
        if (state.inMoon && U10.moon.boss.active && !window.AUDIO_V8_LOADED && !U10.moon._bossHitInCast) {
          U10.moon.damageLunarBoss(Math.round(780 * (typeof getDmgMult === 'function' ? getDmgMult() : 1)));
        }
      };
      window.V7.kameja._u10Moon = true;
    }

    if (window.V7 && window.V7.genkidama && !window.V7.genkidama._u10Moon) {
      const _origGk = window.V7.genkidama.applySupernovaDamage.bind(window.V7.genkidama);
      window.V7.genkidama.applySupernovaDamage = function () {
        U10.stats.data.genkidamasFired++;
        U10.moon._bossHitInCast = false;

        if (state.inMoon && U10.moon.boss.active) {
          const so = window.V7.genkidama.stateObj;
          const ip = so && so.impactPos ? so.impactPos : player.pos;
          U10.moon.shieldCrystals.forEach((c, i) => {
            if (c.alive && c.pos.distanceTo(ip) <= 46) U10.moon.damageCrystal(i, 9999);
          });
        }

        _origGk();

        if (state.inMoon && U10.moon.boss.active && !window.AUDIO_V8_LOADED && !U10.moon._bossHitInCast) {
          U10.moon.damageLunarBoss(Math.round(1450 * (typeof getDmgMult === 'function' ? getDmgMult() : 1)));
        }
      };
      window.V7.genkidama._u10Moon = true;
    }

    // 5) Cinemática de Despegue del Cohete CBTIS-011
    const _prevCine = window.updateCinematicV3 || window.updateCinematic;
    if (typeof _prevCine === 'function') {
      window.updateCinematicV3 = window.updateCinematic = function (dt) {
        if (typeof cine !== 'undefined' && cine && cine.active && cine.type === 'u10_rocket_launch') {
          cine.t += dt;
          if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
          const lx = LAUNCHPAD_POS.x, lz = LAUNCHPAD_POS.z;

          cineCue('u10_cd3', 0.2, () => audio.playCountdownBeep && audio.playCountdownBeep(false));
          cineCue('u10_cd2', 1.1, () => audio.playCountdownBeep && audio.playCountdownBeep(false));
          cineCue('u10_cd1', 2.0, () => audio.playCountdownBeep && audio.playCountdownBeep(false));
          cineCue('u10_go', 2.9, () => {
            if (audio.playCountdownBeep) audio.playCountdownBeep(true);
            if (audio.playRocketIgnition) audio.playRocketIgnition();
            cineFlash('#ff9f1c', 0.72);
            shakeTimer = 3.5;
            if (typeof spawnCineRing === 'function') spawnCineRing(lx, 1.0, lz, 0xff9f1c, 26, 22);
          });

          if (cine.t < 2.9) {
            const k = cineEase(cine.t / 2.9);
            const num = cine.t < 1.1 ? '3' : (cine.t < 2.0 ? '2' : '1');
            if (U10.moon.campusRocketGroup) {
              U10.moon.campusRocketGroup.position.x = (Math.random() - 0.5) * 0.14;
              U10.moon.campusRocketGroup.position.z = (Math.random() - 0.5) * 0.14;
            }
            if (typeof spawnParticles === 'function') spawnParticles(new THREE.Vector3(lx, 1.0, lz), 5, 0xe2e8f0, 6, 3, 0.7, 0.35);
            cineOrbitCam(lx, 4, lz, 20, 0.2, 1.8, 4, 8, k, 54);
            setCineSubtitle(`🚀 ¡CUENTA REGRESIVA EN EL CBTIS 011... ${num}! Motores termonucleares encendidos.`, 'Cuvontes • Control Espacial', null);
          } else {
            const k = cineEaseIn((cine.t - 2.9) / Math.max(0.1, cine.dur - 2.9));
            const ry = 0.72 + k * 145;
            if (U10.moon.campusRocketGroup) U10.moon.campusRocketGroup.position.set(0, ry, 0);
            if (typeof spawnParticles === 'function') spawnParticles(new THREE.Vector3(lx, ry, lz), 7, 0xff5400, 9, -6, 0.85, 0.45);
            cineSetCam(lx + 24, 10 + k * 28, lz + 26, lx, ry + 5, lz, 64, 0.04, 0.14);
            setCineSubtitle('🔥🌕 ¡¡¡DESPEGUE EXITOSO!!! ¡El Cohete CBTIS-011 abandona Hermosillo rumbo a LA LUNA!', 'Apollo Sonora 011', null);
          }

          if (cine.t >= cine.dur) endCinematic();
          return;
        }
        return _prevCine(dt);
      };
    }

    // 6) Minimapa Radar Lunar (solo se envuelve si main.js v8 no lo hizo ya)
    if (typeof window.drawMinimap === 'function' && !window.drawMinimap._u10Moon) {
      const _origMap = window.drawMinimap;
      window.drawMinimap = function () {
        if (state.inMoon && typeof mCanvas !== 'undefined' && typeof mCtx !== 'undefined') {
          const w = mCanvas.width, h = mCanvas.height;
          mCtx.fillStyle = '#070917';
          mCtx.fillRect(0, 0, w, h);
          const tx = wx => ((wx - (MOON_C.x - MOON_RADIUS)) / (MOON_RADIUS * 2)) * w;
          const tz = wz => ((wz - (MOON_C.z - MOON_RADIUS)) / (MOON_RADIUS * 2)) * h;

          mCtx.fillStyle = '#26293a';
          mCtx.beginPath();
          mCtx.arc(w / 2, h / 2, Math.min(w, h) * 0.46, 0, Math.PI * 2);
          mCtx.fill();

          mCtx.strokeStyle = 'rgba(155,93,229,0.35)';
          mCtx.lineWidth = 1.2;
          U10.moon.lunarCratersMeta.forEach(c => {
            mCtx.beginPath();
            mCtx.arc(tx(c.x), tz(c.z), (c.r / (MOON_RADIUS * 2)) * w, 0, Math.PI * 2);
            mCtx.stroke();
          });

          mCtx.fillStyle = '#06d6a0';
          mCtx.beginPath(); mCtx.arc(tx(MOON_C.x), tz(MOON_C.z + 28), 5, 0, Math.PI * 2); mCtx.fill();
          U10.moon.shieldCrystals.forEach(c => {
            if (!c.alive) return;
            mCtx.fillStyle = '#00f5ff';
            mCtx.beginPath(); mCtx.arc(tx(c.pos.x), tz(c.pos.z), 4.2, 0, Math.PI * 2); mCtx.fill();
          });

          if (U10.moon.boss.active || !state.moonBossDefeated) {
            mCtx.fillStyle = '#ff0054';
            mCtx.beginPath(); mCtx.arc(tx(U10.moon.boss.pos.x), tz(U10.moon.boss.pos.z), 6.5, 0, Math.PI * 2); mCtx.fill();
          }

          mCtx.save();
          mCtx.translate(tx(player.pos.x), tz(player.pos.z));
          mCtx.rotate(-player.rotY + Math.PI);
          mCtx.fillStyle = '#ffd166';
          mCtx.beginPath();
          mCtx.moveTo(0, -7); mCtx.lineTo(5, 5); mCtx.lineTo(0, 2.5); mCtx.lineTo(-5, 5);
          mCtx.closePath(); mCtx.fill();
          mCtx.restore();
          return;
        }
        return _origMap();
      };
      window.drawMinimap._u10Moon = true;
    }

    // 7) Limpiar jefe lunar al ejecutar resetAllBossesSafely()
    if (typeof window.resetAllBossesSafely === 'function' && !window.resetAllBossesSafely._u10MoonReset) {
      const _origReset = window.resetAllBossesSafely;
      window.resetAllBossesSafely = function () {
        if (U10.moon) {
          U10.moon.cleanupBossHazards();
          U10.moon.resetBoss();
        }
        return _origReset();
      };
      window.resetAllBossesSafely._u10MoonReset = true;
    }
  };

  U10.modules.part2 = {
    init() {
      U10.installMoonAudio();
      U10.moon.buildCampusLaunchpad();
      U10.installMoonHooks();
      U10.log('moon', 'Plataforma Espacial Cuvontes lista (dimensión lunar en carga diferida).');
    },
    update(dt, elapsed) {
      U10.moon.update(dt, elapsed);
    }
  };
})();
// ==================== FIN DE PARTE 2 DE 7 DE JS/MEJORAS_Y_PULIMIENTO.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MEJORAS_Y_PULIMIENTO.JS (EDICIÓN UNIFICADA v8)
// PARTE 3 DE 7: SUPERCAR ARMADO (POOL + SWEPT SEGMENT + EMP), CIRCUITO PERIMETRAL TURBO
//               Y SKINS/AURAS 3D CON DISPOSE REAL
// =================================================================================================

(function initUltimatePart3() {
  'use strict';

  const U10 = (window.U10 = window.U10 || {});
  if (U10._part3Loaded) return;
  U10._part3Loaded = true;

  // Helper matemático: distancia mínima al cuadrado de un punto P al segmento A-B (anti-tunneling)
  function distSqPointToSegment(px, py, pz, ax, ay, az, bx, by, bz) {
    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;
    const apx = px - ax;
    const apy = py - ay;
    const apz = pz - az;
    const abLenSq = abx * abx + aby * aby + abz * abz;
    if (abLenSq <= 1e-6) {
      return apx * apx + apy * apy + apz * apz;
    }
    let t = (apx * abx + apy * aby + apz * abz) / abLenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const cx = ax + abx * t - px;
    const cy = ay + aby * t - py;
    const cz = az + abz * t - pz;
    return cx * cx + cy * cy + cz * cz;
  }

  function isInBlockedOverlay() {
    if (typeof isDialogueOpen !== 'undefined' && isDialogueOpen) return true;
    if (typeof cine !== 'undefined' && cine && cine.active) return true;
    if (typeof state !== 'undefined' && state.photoMode) return true;
    if (typeof document !== 'undefined' && document.body) {
      if (document.body.classList.contains('modal-open') ||
          document.body.classList.contains('paused') ||
          document.body.classList.contains('paused-modal')) {
        return true;
      }
    }
    return false;
  }

  // ===============================================================================================
  // 1. AUDIO DE TORRETAS, PULSO EMP, BANDAS TURBO Y COSMÉTICOS (BUSES AUDIO.JS v8)
  // ===============================================================================================
  U10.installCarAndCosmeticAudio = function () {
    if (typeof audio === 'undefined' || !audio || audio._u10CarReady) return;
    audio._u10CarReady = true;

    if (typeof audio.playCarTurret !== 'function') {
      audio.playCarTurret = function () {
        this.tone(920, 260, 0.09, 'sawtooth', 0.065, 0, 'sfx');
        this.tone(1480, 420, 0.07, 'square', 0.035, 0.015, 'sfx');
      };
    }

    if (typeof audio.playCarEmp !== 'function') {
      audio.playCarEmp = function () {
        this.init();
        this.tone(420, 48, 0.72, 'sawtooth', 0.14, 0, 'sfx', { priority: true });
        this.tone(1280, 180, 0.48, 'sine', 0.09, 0.03, 'sfx', { priority: true });
        this.tone(860, 120, 0.55, 'triangle', 0.08, 0.08, 'sfx', { priority: true });
        if (typeof this.noiseBurst === 'function') {
          this.noiseBurst(0.55, 880, 1.4, 0.13, 0, 'sfx', 'bandpass', 220, 'white');
        }
      };
    }

    if (typeof audio.playTurboStrip !== 'function') {
      audio.playTurboStrip = function () {
        this.tone(260, 960, 0.24, 'triangle', 0.08, 0, 'sfx');
        this.tone(520, 1340, 0.20, 'sine', 0.055, 0.04, 'sfx');
      };
    }

    if (typeof audio.playSkinEquip !== 'function') {
      audio.playSkinEquip = function () {
        [523.2, 659.2, 784, 1046.5].forEach((f, i) => {
          this.tone(f, f * 1.04, 0.16, 'triangle', 0.065, i * 0.05, 'sfx');
        });
      };
    }
  };

  // ===============================================================================================
  // 2. SISTEMA DE SUPERCAR ARMADO + CIRCUITO PERIMETRAL TURBO (U10.carCombat)
  // ===============================================================================================
  const CIRCUIT_WAYPOINTS = [
    new THREE.Vector3(34, 0, 111),
    new THREE.Vector3(96, 0, 111),
    new THREE.Vector3(114, 0, 62),
    new THREE.Vector3(114, 0, 0),
    new THREE.Vector3(114, 0, -68),
    new THREE.Vector3(106, 0, -124),
    new THREE.Vector3(42, 0, -124),
    new THREE.Vector3(-28, 0, -124),
    new THREE.Vector3(-109, 0, -92),
    new THREE.Vector3(-109, 0, -18),
    new THREE.Vector3(-109, 0, 56),
    new THREE.Vector3(-42, 0, 111)
  ];

  const ROUNDABOUT_CENTER = { x: 114, z: 111, safeRadius: 9.2 };
  const UP_VEC = new THREE.Vector3(0, 1, 0);
  const MAX_TURRET_POOL = 36;

  U10.carCombat = {
    turretsMounted: false,
    leftTurret: null,
    rightTurret: null,
    empRingMesh: null,
    fireCD: 0,
    recoilL: 0,
    recoilR: 0,
    sideToggle: false,
    turretHeat: 0,
    turretOverheated: false,

    // Pool reutilizable de proyectiles de torreta (cero churn de geometría/materiales)
    boltPool: [],
    activeBolts: [],
    sharedBoltGeo: null,
    sharedBoltMatCyan: null,
    sharedBoltMatGold: null,
    _tmpOrigin: new THREE.Vector3(),
    _tmpFwd: new THREE.Vector3(),
    _tmpRight: new THREE.Vector3(),
    _tmpDir: new THREE.Vector3(),
    _tmpPrev: new THREE.Vector3(),
    _tmpTarget: new THREE.Vector3(),

    boostPads: [],
    circuitActive: false,
    circuitIdx: 0,
    circuitTimer: 110,
    circuitRing: null,
    circuitBestTime: 0,

    ensureBoltPool() {
      if (this.sharedBoltGeo || typeof scene === 'undefined') return;
      this.sharedBoltGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.55, 6);
      this.sharedBoltMatCyan = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
      this.sharedBoltMatGold = new THREE.MeshBasicMaterial({ color: 0xffd166 });

      for (let i = 0; i < MAX_TURRET_POOL; i++) {
        const mesh = new THREE.Mesh(this.sharedBoltGeo, this.sharedBoltMatCyan);
        mesh.visible = false;
        mesh.frustumCulled = false;
        scene.add(mesh);
        this.boltPool.push({
          mesh,
          vel: new THREE.Vector3(),
          prevPos: new THREE.Vector3(),
          life: 0,
          dmg: 0,
          inUse: false
        });
      }
    },

    acquireBolt(isLeft) {
      this.ensureBoltPool();
      let slot = this.boltPool.find(b => !b.inUse);
      if (!slot && this.activeBolts.length > 0) {
        // Reciclar el disparo más antiguo si el pool está lleno
        slot = this.activeBolts.shift();
      }
      if (!slot) return null;
      slot.inUse = true;
      slot.mesh.material = isLeft ? this.sharedBoltMatCyan : this.sharedBoltMatGold;
      slot.mesh.visible = true;
      return slot;
    },

    releaseBolt(slot) {
      if (!slot) return;
      slot.inUse = false;
      slot.life = 0;
      slot.mesh.visible = false;
    },

    clearActiveBolts() {
      for (let i = 0; i < this.activeBolts.length; i++) {
        this.releaseBolt(this.activeBolts[i]);
      }
      this.activeBolts.length = 0;
    },

    mountWeaponsOnCar() {
      if (this.turretsMounted || typeof playerCar === 'undefined' || !playerCar || !playerCar.bodyPivot) return;
      this.turretsMounted = true;

      const darkM = new THREE.MeshStandardMaterial({ color: 0x1b1e29, metalness: 0.85, roughness: 0.22 });
      const goldM = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.9, roughness: 0.2 });
      const cyanM = new THREE.MeshBasicMaterial({ color: 0x00f5ff });

      const buildTurret = (side) => {
        const g = new THREE.Group();
        const mount = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.56), darkM);
        g.add(mount);
        const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.05, 8), goldM);
        barrel1.rotation.x = Math.PI / 2;
        barrel1.position.set(0, 0.06, 0.62);
        g.add(barrel1);
        const barrel2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 8), darkM);
        barrel2.rotation.x = Math.PI / 2;
        barrel2.position.set(0, -0.05, 0.56);
        g.add(barrel2);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), cyanM);
        tip.position.set(0, 0.06, 1.16);
        g.add(tip);

        g.position.set(side * 0.94, 0.96, 1.05);
        playerCar.bodyPivot.add(g);
        return { group: g, tip, baseZ: 1.05 };
      };

      this.leftTurret = buildTurret(-1);
      this.rightTurret = buildTurret(1);

      if (!this.empRingMesh && typeof scene !== 'undefined') {
        const empRing = new THREE.Mesh(
          new THREE.TorusGeometry(2.2, 0.28, 10, 36),
          new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.9 })
        );
        empRing.rotation.x = Math.PI / 2;
        empRing.visible = false;
        scene.add(empRing);
        this.empRingMesh = empRing;
      }
      this.ensureBoltPool();
    },

    buildPerimeterTurboCircuit() {
      if (this.boostPads.length || typeof scene === 'undefined') return;

      const padSpecs = [
        { x: 18, z: 109, rot: Math.PI / 2 },
        { x: 74, z: 111, rot: Math.PI / 2 },
        { x: 114, z: 54, rot: 0 },
        { x: 114, z: -18, rot: 0 },
        { x: 114, z: -86, rot: 0 },
        { x: 64, z: -124, rot: Math.PI / 2 },
        { x: 0, z: -124, rot: Math.PI / 2 },
        { x: -64, z: -124, rot: Math.PI / 2 },
        { x: -109, z: -64, rot: 0 },
        { x: -109, z: 12, rot: 0 },
        { x: -109, z: 74, rot: 0 },
        { x: -54, z: 111, rot: Math.PI / 2 }
      ];

      // Geometrías y material de chevrones compartidos entre las 12 bandas turbo
      const sharedPlateGeo = new THREE.PlaneGeometry(4.6, 8.2);
      const sharedChevGeo = new THREE.BoxGeometry(3.2, 0.06, 0.55);
      const stripMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.78 });
      const chevMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });

      padSpecs.forEach((sp, idx) => {
        const g = new THREE.Group();
        const plate = new THREE.Mesh(sharedPlateGeo, stripMat);
        plate.rotation.x = -Math.PI / 2;
        plate.position.y = 0.08;
        g.add(plate);

        for (let k = -1; k <= 1; k++) {
          const ch = new THREE.Mesh(sharedChevGeo, chevMat);
          ch.position.set(0, 0.10, k * 2.1);
          g.add(ch);
        }

        g.position.set(sp.x, 0, sp.z);
        g.rotation.y = sp.rot;
        scene.add(g);
        this.boostPads.push({ group: g, plate, pos: new THREE.Vector3(sp.x, 0, sp.z), cd: 0, idx });
      });

      this._sharedPadMat = stripMat;

      const cRing = new THREE.Mesh(
        new THREE.TorusGeometry(4.6, 0.36, 10, 32),
        new THREE.MeshBasicMaterial({ color: 0xffd166 })
      );
      cRing.visible = false;
      scene.add(cRing);
      this.circuitRing = cRing;
    },

    startPerimeterTimeTrial() {
      if (typeof playerCar === 'undefined' || !playerCar) return;
      if (state.inHell && typeof exitHell === 'function') exitHell();
      if (state.inMoon && U10.moon && typeof U10.moon.exitMoon === 'function') U10.moon.exitMoon();
      if (U10.isInTunnel() && U10.moleTunnel && typeof U10.moleTunnel.exitTunnel === 'function') U10.moleTunnel.exitTunnel();

      playerCar.pos.set(-10, 0, 111);
      playerCar.rotY = Math.PI / 2;
      playerCar.speed = 0;
      if (!state.inCar && typeof enterCar === 'function') enterCar();

      this.circuitActive = true;
      this.circuitIdx = 0;
      this.circuitTimer = 110;
      state.carNitro = 100;
      state.carHp = 100;
      this.turretHeat = 0;
      this.turretOverheated = false;
      state.carTurretAmmo = 100;

      if (this.circuitRing) {
        this.circuitRing.position.copy(CIRCUIT_WAYPOINTS[0]).add(new THREE.Vector3(0, 3.2, 0));
        this.circuitRing.visible = true;
      }
      if (typeof carGpsArrow !== 'undefined' && carGpsArrow) carGpsArrow.visible = true;
      if (typeof audio !== 'undefined' && audio.setMode) {
        audio.setMode(audio.labels && audio.labels.chase ? 'chase' : 'alert');
      }
      if (typeof showToast === 'function') {
        showToast('🏁🏎️ ¡CONTRARRELOJ CIRCUITO PERIMETRAL (12 AROS)! Usa las Bandas Turbo cian para velocidad extra.', '#ffd166');
      }
    },

    stopCircuit() {
      this.circuitActive = false;
      if (this.circuitRing) this.circuitRing.visible = false;
    },

    fireTurrets() {
      if (typeof state === 'undefined' || !state.inCar || typeof playerCar === 'undefined' || !playerCar || !this.turretsMounted) return;
      if (this.fireCD > 0 || isInBlockedOverlay()) return;
      if (this.turretOverheated) {
        if (typeof showToast === 'function') showToast('🔥 Torretas enfriándose un segundo...', '#ff9f1c');
        return;
      }

      this.fireCD = 0.14;
      this.turretHeat = Math.min(100, this.turretHeat + 6.5);
      if (this.turretHeat >= 100) {
        this.turretOverheated = true;
        if (typeof showToast === 'function') showToast('🔥 ¡Torretas sobrecalentadas! Esperando enfriamiento...', '#ef476f');
      }
      state.carTurretAmmo = Math.max(0, Math.round(100 - this.turretHeat));

      this.sideToggle = !this.sideToggle;
      const isLeft = this.sideToggle;
      const side = isLeft ? -1 : 1;
      if (isLeft) this.recoilL = 0.36; else this.recoilR = 0.36;

      this._tmpFwd.set(Math.sin(playerCar.rotY), 0, Math.cos(playerCar.rotY)).normalize();
      this._tmpRight.set(this._tmpFwd.z, 0, -this._tmpFwd.x);
      this._tmpOrigin.copy(playerCar.pos)
        .add(new THREE.Vector3(0, 1.05, 0))
        .addScaledVector(this._tmpFwd, 2.35)
        .addScaledVector(this._tmpRight, side * 0.94);

      this._tmpDir.copy(this._tmpFwd);
      let bestDist = 44;
      let hasTarget = false;
      if (typeof patrolCars !== 'undefined' && Array.isArray(patrolCars)) {
        for (let i = 0; i < patrolCars.length; i++) {
          const p = patrolCars[i];
          if (!p || !p.mesh || !p.mesh.visible || (p.stunTimer || 0) > 0) continue;
          const d = this._tmpOrigin.distanceTo(p.pos);
          if (d < bestDist) {
            const toP = p.pos.clone().sub(this._tmpOrigin).normalize();
            if (toP.dot(this._tmpFwd) > 0.45) {
              bestDist = d;
              this._tmpTarget.set(p.pos.x, p.pos.y + 0.9, p.pos.z);
              hasTarget = true;
            }
          }
        }
      }
      if (hasTarget) this._tmpDir.copy(this._tmpTarget).sub(this._tmpOrigin).normalize();

      const slot = this.acquireBolt(isLeft);
      if (!slot) return;

      slot.mesh.position.copy(this._tmpOrigin);
      slot.prevPos.copy(this._tmpOrigin);
      slot.mesh.quaternion.setFromUnitVectors(UP_VEC, this._tmpDir);
      slot.vel.copy(this._tmpDir).multiplyScalar(72);
      slot.life = 1.3;
      slot.dmg = Math.round(42 * (typeof getDmgMult === 'function' ? getDmgMult() : 1));
      this.activeBolts.push(slot);

      U10.stats.data.turretShotsFired++;
      if (typeof audio !== 'undefined' && audio.playCarTurret) audio.playCarTurret();
      if (typeof spawnParticles === 'function') {
        spawnParticles(this._tmpOrigin.clone(), 3, isLeft ? 0x00f5ff : 0xffd166, 3, 2, 0.22, 0.14);
      }
    },

    triggerCarEMP() {
      if (typeof state === 'undefined' || !state.inCar || typeof playerCar === 'undefined' || !playerCar || isInBlockedOverlay()) return;
      if ((state.carEmpCD || 0) > 0) {
        if (typeof showToast === 'function') showToast(`⚡ Pulso EMP recargando (${state.carEmpCD.toFixed(1)}s)...`, '#00f5ff');
        return;
      }

      state.carEmpCD = 8.5 * U10.talents.getCooldownMultiplier();
      U10.stats.data.empBlastsFired++;
      if (typeof audio !== 'undefined' && audio.playCarEmp) audio.playCarEmp();
      shakeTimer = 0.42;

      if (this.empRingMesh) {
        this.empRingMesh.visible = true;
        this.empRingMesh.position.set(playerCar.pos.x, 0.75, playerCar.pos.z);
        this.empRingMesh.scale.setScalar(1.0);
        this.empRingMesh.material.opacity = 0.95;
        this.empRingMesh.userData.radius = 2.2;
      }

      let stunned = 0;
      if (typeof patrolCars !== 'undefined' && Array.isArray(patrolCars)) {
        patrolCars.forEach(p => {
          if (!p || !p.mesh || !p.mesh.visible) return;
          const d = playerCar.pos.distanceTo(p.pos);
          if (d < 24) {
            p.stunTimer = 4.2;
            const away = p.pos.clone().sub(playerCar.pos);
            const len = Math.max(0.01, away.length());
            p.pos.x += (away.x / len) * 7.5;
            p.pos.z += (away.z / len) * 5.5;
            stunned++;
            state.carPatrolsDestroyed = (state.carPatrolsDestroyed || 0) + 1;
            if (typeof spawnParticles === 'function') {
              spawnParticles(p.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 18, 0x00f5ff, 8, 6, 0.65, 0.24);
            }
          }
        });
      }

      // Reciclar proyectiles enemigos usando el pool de main.js v8 cuando exista
      if (typeof enemyProjectiles !== 'undefined' && Array.isArray(enemyProjectiles)) {
        for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
          const ep = enemyProjectiles[i];
          if (ep && ep.mesh && ep.mesh.position.distanceTo(playerCar.pos) < 22) {
            if (typeof releaseProjectileMesh === 'function') releaseProjectileMesh(ep.mesh);
            else U10.dispose3D(ep.mesh);
            enemyProjectiles.splice(i, 1);
          }
        }
      }

      state.carNitro = Math.min(100, (state.carNitro || 0) + 35);
      if (stunned > 0) {
        const cash = Math.round(65 * stunned * U10.talents.getMoneyMultiplier());
        state.money += cash;
        U10.stats.data.totalMoneyEarned += cash;
        if (typeof styleSys !== 'undefined') styleSys.add(140 * stunned, '⚡ ¡EMP VEHICULAR!');
        if (window.UIController && window.UIController.triggerHitMarker) window.UIController.triggerHitMarker(true);
        if (typeof showToast === 'function') showToast(`⚡💥 ¡PULSO EMP! ${stunned} patrulla(s) aturdida(s) (+$${cash} y +35% Nitro)!`, '#00f5ff');
        if (typeof updateHUD === 'function') updateHUD();
      } else if (typeof showToast === 'function') {
        showToast('⚡ ¡PULSO EMP DESCARGADO! (+35% Nitro)', '#00f5ff');
      }
    },

    _isInPerimeterCorridor(x, z) {
      const onSouthRoad = z >= 101 && z <= 124 && x >= -118 && x <= 124;
      const onEastBlvd = x >= 104 && x <= 123 && z >= -133 && z <= 124;
      const onNorthBlvd = z >= -133 && z <= -114 && x >= -118 && x <= 124;
      const onWestBlvd = x >= -118 && x <= -100 && z >= -133 && z <= 124;
      return onSouthRoad || onEastBlvd || onNorthBlvd || onWestBlvd;
    },

    // Sin doble avance: solo libera el movimiento en los bulevares externos cuando _origCarPhys recortó el paso
    installPerimeterDrivingHook() {
      if (typeof window.updateCarPhysics !== 'function' || window.updateCarPhysics._u10Circuit) return;
      const _origCarPhys = window.updateCarPhysics;

      window.updateCarPhysics = function (dt, mx, mz, elapsed) {
        if (typeof playerCar === 'undefined' || !playerCar) {
          return _origCarPhys(dt, mx, mz, elapsed);
        }
        const prevX = playerCar.pos.x;
        const prevZ = playerCar.pos.z;

        _origCarPhys(dt, mx, mz, elapsed);

        const speed = playerCar.speed || 0;
        const expectedStep = Math.abs(speed) * dt;
        if (expectedStep <= 0.01) return;

        const movedDist = Math.hypot(playerCar.pos.x - prevX, playerCar.pos.z - prevZ);
        // Si _origCarPhys ya avanzó con normalidad, no volver a sumar desplazamiento
        if (movedDist >= expectedStep * 0.52) return;

        let rawX = prevX + Math.sin(playerCar.rotY) * speed * dt;
        let rawZ = prevZ + Math.cos(playerCar.rotY) * speed * dt;

        if (!U10.carCombat._isInPerimeterCorridor(rawX, rawZ)) return;

        // Respetar isla central de la Glorieta 011 (114, 111)
        const rdx = rawX - ROUNDABOUT_CENTER.x;
        const rdz = rawZ - ROUNDABOUT_CENTER.z;
        const rDist = Math.hypot(rdx, rdz);
        if (rDist < ROUNDABOUT_CENTER.safeRadius) {
          const inv = rDist > 0.001 ? ROUNDABOUT_CENTER.safeRadius / rDist : 1;
          rawX = ROUNDABOUT_CENTER.x + (rDist > 0.001 ? rdx * inv : -ROUNDABOUT_CENTER.safeRadius);
          rawZ = ROUNDABOUT_CENTER.z + (rDist > 0.001 ? rdz * inv : 0);
        }

        playerCar.pos.x = rawX;
        playerCar.pos.z = rawZ;
        if (playerCar.mesh) playerCar.mesh.position.copy(playerCar.pos);
        if (typeof player !== 'undefined' && player && player.pos) player.pos.copy(playerCar.pos);
      };
      window.updateCarPhysics._u10Circuit = true;
    },

    update(dt, elapsed) {
      if (!this.turretsMounted) this.mountWeaponsOnCar();
      if (this.fireCD > 0) this.fireCD = Math.max(0, this.fireCD - dt);
      if ((state.carEmpCD || 0) > 0) state.carEmpCD = Math.max(0, state.carEmpCD - dt);

      // Enfriamiento automático progresivo de las torretas
      if (this.turretHeat > 0) {
        const coolRate = this.turretOverheated ? 42 : 24;
        this.turretHeat = Math.max(0, this.turretHeat - coolRate * dt);
        if (this.turretOverheated && this.turretHeat <= 22) this.turretOverheated = false;
        state.carTurretAmmo = Math.max(0, Math.round(100 - this.turretHeat));
      }

      if (this.recoilL > 0) {
        this.recoilL = Math.max(0, this.recoilL - dt * 2.8);
        if (this.leftTurret) this.leftTurret.group.position.z = this.leftTurret.baseZ - this.recoilL;
      }
      if (this.recoilR > 0) {
        this.recoilR = Math.max(0, this.recoilR - dt * 2.8);
        if (this.rightTurret) this.rightTurret.group.position.z = this.rightTurret.baseZ - this.recoilR;
      }

      if (this.empRingMesh && this.empRingMesh.visible) {
        this.empRingMesh.userData.radius += 34 * dt;
        const r = this.empRingMesh.userData.radius;
        this.empRingMesh.scale.setScalar(r / 2.2);
        this.empRingMesh.material.opacity = Math.max(0, 1 - r / 24);
        if (r >= 24) this.empRingMesh.visible = false;
      }

      // Actualizar proyectiles del pool con detección continua de segmento (anti-tunneling)
      const stepDt = Math.min(0.05, Math.max(0, dt));
      for (let i = this.activeBolts.length - 1; i >= 0; i--) {
        const b = this.activeBolts[i];
        b.life -= dt;
        b.prevPos.copy(b.mesh.position);
        b.mesh.position.addScaledVector(b.vel, stepDt);
        const ax = b.prevPos.x, ay = b.prevPos.y, az = b.prevPos.z;
        const bx = b.mesh.position.x, by = b.mesh.position.y, bz = b.mesh.position.z;
        let hit = false;

        if (typeof patrolCars !== 'undefined' && Array.isArray(patrolCars)) {
          for (let pi = 0; pi < patrolCars.length; pi++) {
            const p = patrolCars[pi];
            if (!p || !p.mesh || !p.mesh.visible) continue;
            const dSq = distSqPointToSegment(p.pos.x, p.pos.y + 0.9, p.pos.z, ax, ay, az, bx, by, bz);
            if (dSq <= 2.95 * 2.95) {
              hit = true;
              p.hp = (p.hp || 120) - b.dmg;
              U10.stats.data.totalDamageDealt += b.dmg;
              if (window.UIController && window.UIController.triggerHitMarker) window.UIController.triggerHitMarker(false);
              if (typeof spawnParticles === 'function') {
                spawnParticles(b.mesh.position.clone(), 8, 0x00f5ff, 6, 4, 0.4, 0.18);
              }
              if (p.hp <= 0) {
                p.hp = 120;
                p.stunTimer = 5.0;
                state.carPatrolsDestroyed = (state.carPatrolsDestroyed || 0) + 1;
                const cash = Math.round(95 * U10.talents.getMoneyMultiplier());
                state.money += cash;
                U10.stats.data.totalMoneyEarned += cash;
                if (typeof audio !== 'undefined' && audio.playExplosion) audio.playExplosion();
                if (typeof styleSys !== 'undefined') styleSys.add(150, '🔫 ¡PATRULLA K.O.!');
                if (window.UIController && window.UIController.triggerHitMarker) window.UIController.triggerHitMarker(true);
                if (typeof showToast === 'function') showToast(`💥🔫 ¡PATRULLA NEUTRALIZADA CON TORRETAS! +$${cash}`, '#ffd166');
                if (typeof updateHUD === 'function') updateHUD();
              }
              break;
            }
          }
        }

        if (!hit && typeof hitNearbyEnemiesAoE === 'function' && by < 6) {
          const midX = (ax + bx) * 0.5;
          const midY = (ay + by) * 0.5;
          const midZ = (az + bz) * 0.5;
          this._tmpTarget.set(midX, midY, midZ);
          if (hitNearbyEnemiesAoE(this._tmpTarget, 2.45, b.dmg, '🔫 TORRETA V8') > 0) {
            hit = true;
          }
        }

        if (hit || b.life <= 0) {
          this.releaseBolt(b);
          this.activeBolts.splice(i, 1);
        }
      }

      // Animar bandas turbo solo en exteriores de Hermosillo
      const outdoors = !(state.inMoon || state.inHell || U10.isInTunnel());
      if (outdoors && this._sharedPadMat) {
        this._sharedPadMat.opacity = 0.56 + Math.sin(elapsed * 6) * 0.22;
      }
      if (outdoors && state.inCar && typeof playerCar !== 'undefined' && playerCar) {
        for (let i = 0; i < this.boostPads.length; i++) {
          const pad = this.boostPads[i];
          if (pad.cd > 0) pad.cd -= dt;
          if (pad.cd <= 0 && playerCar.pos.distanceTo(pad.pos) < 4.5) {
            pad.cd = 2.0;
            playerCar.speed = Math.min(52, Math.max((playerCar.speed || 0) + 18, 36));
            state.carNitro = Math.min(100, (state.carNitro || 0) + 35);
            if (typeof audio !== 'undefined' && audio.playTurboStrip) audio.playTurboStrip();
            if (typeof spawnParticles === 'function') {
              spawnParticles(playerCar.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 14, 0x00f5ff, 8, 3, 0.4, 0.2);
            }
            if (typeof styleSys !== 'undefined') styleSys.add(45, '⚡ BANDA TURBO');
          }
        }
      }

      // Contrarreloj Circuito Perimetral
      if (this.circuitActive && state.inCar && typeof playerCar !== 'undefined' && playerCar && this.circuitRing) {
        this.circuitTimer -= dt;
        this.circuitRing.rotation.y += dt * 3.0;
        const tgt = CIRCUIT_WAYPOINTS[this.circuitIdx];
        if (typeof carGpsArrow !== 'undefined' && carGpsArrow && tgt) {
          carGpsArrow.visible = true;
          carGpsArrow.position.set(playerCar.pos.x, 3.2 + Math.sin(elapsed * 6) * 0.15, playerCar.pos.z);
          carGpsArrow.rotation.y = Math.atan2(tgt.x - playerCar.pos.x, tgt.z - playerCar.pos.z);
        }
        if (tgt && Math.hypot(playerCar.pos.x - tgt.x, playerCar.pos.z - tgt.z) < 9.5) {
          this.circuitIdx++;
          state.carNitro = Math.min(100, (state.carNitro || 0) + 25);
          if (typeof audio !== 'undefined' && audio.playCheckpoint) audio.playCheckpoint();
          if (this.circuitIdx >= CIRCUIT_WAYPOINTS.length) {
            this.stopCircuit();
            const timeUsed = Math.round(110 - this.circuitTimer);
            if (this.circuitBestTime === 0 || timeUsed < this.circuitBestTime) {
              this.circuitBestTime = timeUsed;
            }
            const cash = Math.round(480 * U10.talents.getMoneyMultiplier());
            state.money += cash;
            state.rep += 45;
            U10.stats.data.totalMoneyEarned += cash;
            if (typeof gainXP === 'function') gainXP(180);
            if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
            if (typeof updateHUD === 'function') updateHUD();
            if (typeof showToast === 'function') {
              showToast(`🏁🏆 ¡CIRCUITO PERIMETRAL COMPLETADO EN ${timeUsed}s! +$${cash} y +45 Rep`, '#ffd166');
            }
          } else {
            this.circuitRing.position.copy(CIRCUIT_WAYPOINTS[this.circuitIdx]).add(new THREE.Vector3(0, 3.2, 0));
            if (typeof showToast === 'function') {
              showToast(`🏁 Aro Perimetral ${this.circuitIdx}/${CIRCUIT_WAYPOINTS.length} • Tiempo: ${this.circuitTimer.toFixed(1)}s`, '#00f5ff');
            }
          }
        } else if (this.circuitTimer <= 0) {
          this.stopCircuit();
          if (typeof showToast === 'function') showToast('⏱️ Se acabó el tiempo del Circuito Perimetral.', '#ef476f');
        }
      } else if (this.circuitActive && !state.inCar) {
        this.stopCircuit();
      }
    }
  };

  // ===============================================================================================
  // 3. SISTEMA DE SKINS Y AURAS 3D DESBLOQUEABLES (CON .dispose() EN CADA CAMBIO)
  // ===============================================================================================
  U10.cosmetics = {
    skins: [
      { id: 'default', name: 'Uniforme Oficial 011', price: 0, badge: 'Gratis', desc: 'Aspecto original de Jesús, Alonso, Frank o Rudolf.' },
      { id: 'gold_god', name: '👑 Papi God Dorado', price: 320, badge: 'Épico', desc: 'Corona dorada 3D y hombreras metálicas de oro puro.' },
      { id: 'cyber_neon', name: '🕶️ Cyberpunk Hermosillo', price: 380, badge: 'Neón', desc: 'Visor LED cian futurista y detalles holográficos.' },
      { id: 'astronaut', name: '👨‍🚀 Astronauta Apollo 011', price: 420, badge: 'Espacial', desc: 'Casco espacial transparente con visor dorado reflejante y tanque O2.' },
      { id: 'infernal_knight', name: '🔥 Caballero Infernal', price: 480, badge: 'Legendario', desc: 'Cuernos volcánicos y hombreras de obsidiana con brasas.' },
      { id: 'glitch_master', name: '💻 Hacker Glitch RGB', price: 520, badge: 'Mítico', desc: 'Halos de código RGB flotando detrás de la espalda.' }
    ],

    auras: [
      { id: 'none', name: 'Sin Aura', price: 0, color: 0x000000, desc: 'Aspecto limpio sin efectos orbitales.' },
      { id: 'gold_ki', name: '✨ Aura Ki Dorada', price: 220, color: 0xffd166, desc: 'Anillo dorado y chispas ascendentes estilo Super Guerrero.' },
      { id: 'electro_arc', name: '⚡ Aura Electro 100kV', price: 260, color: 0x00f5ff, desc: 'Doble anillo eléctrico cian giratorio.' },
      { id: 'hell_flame', name: '🔥 Aura Volcánica', price: 290, color: 0xff5400, desc: 'Anillo de magma ardiente alrededor de tus pies.' },
      { id: 'gamma_rad', name: '☢️ Aura Gamma Verde', price: 280, color: 0x70e000, desc: 'Energía radiactiva inspirada en Hulk Rudolf.' },
      { id: 'lunar_galaxy', name: '🌌 Aura Galaxia Lunar', price: 360, color: 0x9b5de5, desc: 'Órbita de estrellas y anillos púrpuras espaciales.' }
    ],

    activeSkinGroup: null,
    activeAuraGroup: null,

    unlockOrEquipSkin(skinId) {
      U10.ensureStateFields();
      const sk = this.skins.find(s => s.id === skinId);
      if (!sk) return false;
      const owned = state.unlockedSkins.includes(skinId);
      if (!owned) {
        if (state.money < sk.price) {
          if (typeof showToast === 'function') showToast(`❌ Necesitas $${sk.price} para desbloquear "${sk.name}".`, '#ef476f');
          return false;
        }
        state.money -= sk.price;
        U10.stats.data.totalMoneySpent += sk.price;
        state.unlockedSkins.push(skinId);
        if (typeof updateHUD === 'function') updateHUD();
      }
      state.activeSkin = skinId;
      this.applyCurrent();
      if (typeof audio !== 'undefined' && audio.playSkinEquip) audio.playSkinEquip();
      if (typeof showToast === 'function') showToast(`👕 Skin equipada: ${sk.name}`, '#ffd166');
      return true;
    },

    unlockOrEquipAura(auraId) {
      U10.ensureStateFields();
      const au = this.auras.find(a => a.id === auraId);
      if (!au) return false;
      const owned = state.unlockedAuras.includes(auraId);
      if (!owned) {
        if (state.money < au.price) {
          if (typeof showToast === 'function') showToast(`❌ Necesitas $${au.price} para desbloquear "${au.name}".`, '#ef476f');
          return false;
        }
        state.money -= au.price;
        U10.stats.data.totalMoneySpent += au.price;
        state.unlockedAuras.push(auraId);
        if (typeof updateHUD === 'function') updateHUD();
      }
      state.activeAura = auraId;
      this.applyCurrent();
      if (typeof audio !== 'undefined' && audio.playSkinEquip) audio.playSkinEquip();
      if (typeof showToast === 'function') showToast(`✨ Aura equipada: ${au.name}`, '#00f5ff');
      return true;
    },

    clearAttached() {
      if (this.activeSkinGroup) {
        U10.dispose3D(this.activeSkinGroup);
        this.activeSkinGroup = null;
      }
      if (this.activeAuraGroup) {
        U10.dispose3D(this.activeAuraGroup);
        this.activeAuraGroup = null;
      }
    },

    applyCurrent() {
      if (typeof player === 'undefined' || !player || !player.mesh) return;
      this.clearAttached();

      const m = player.mesh;
      const skinId = (typeof state !== 'undefined' && state.activeSkin) ? state.activeSkin : 'default';
      const auraId = (typeof state !== 'undefined' && state.activeAura) ? state.activeAura : 'none';

      if (skinId !== 'default' && m.upper) {
        const sg = new THREE.Group();
        if (skinId === 'gold_god') {
          const goldM = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.9, roughness: 0.15 });
          const crown = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 18), goldM);
          crown.rotation.x = Math.PI / 2; crown.position.set(0, 1.54, 0); sg.add(crown);
          const padGeo = new THREE.OctahedronGeometry(0.22, 0);
          [-0.48, 0.48].forEach(sx => {
            const p = new THREE.Mesh(padGeo, goldM);
            p.position.set(sx, 0.78, 0); sg.add(p);
          });
        } else if (skinId === 'cyber_neon') {
          const visor = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.16, 0.14), new THREE.MeshBasicMaterial({ color: 0x00f5ff }));
          visor.position.set(0, 1.14, 0.28); sg.add(visor);
          const wingGeo = new THREE.BoxGeometry(0.06, 0.65, 0.28);
          const wingMat = new THREE.MeshBasicMaterial({ color: 0xff0054 });
          const wingL = new THREE.Mesh(wingGeo, wingMat);
          wingL.position.set(-0.34, 0.56, -0.32); wingL.rotation.z = 0.35; sg.add(wingL);
          const wingR = new THREE.Mesh(wingGeo, wingMat);
          wingR.position.set(0.34, 0.56, -0.32); wingR.rotation.z = -0.35; sg.add(wingR);
        } else if (skinId === 'astronaut') {
          const helm = new THREE.Mesh(
            new THREE.SphereGeometry(0.46, 16, 14),
            new THREE.MeshStandardMaterial({ color: 0xfff8ec, transparent: true, opacity: 0.42, metalness: 0.6, roughness: 0.1 })
          );
          helm.position.set(0, 1.14, 0); sg.add(helm);
          const goldVisor = new THREE.Mesh(
            new THREE.SphereGeometry(0.38, 14, 12, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.25, Math.PI * 0.45),
            new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.95, roughness: 0.08 })
          );
          goldVisor.rotation.y = Math.PI / 2; goldVisor.position.set(0, 1.14, 0.08); sg.add(goldVisor);
          const o2 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.26), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
          o2.position.set(0, 0.48, -0.34); sg.add(o2);
        } else if (skinId === 'infernal_knight') {
          const obsM = new THREE.MeshStandardMaterial({ color: 0x1a080f, metalness: 0.8, roughness: 0.25 });
          const lavaM = new THREE.MeshBasicMaterial({ color: 0xff5400 });
          const hornGeo = new THREE.ConeGeometry(0.09, 0.48, 6);
          const paGeo = new THREE.DodecahedronGeometry(0.26, 0);
          [-1, 1].forEach(s => {
            const h = new THREE.Mesh(hornGeo, lavaM);
            h.position.set(s * 0.24, 1.52, 0.04); h.rotation.z = -s * 0.45; sg.add(h);
            const pa = new THREE.Mesh(paGeo, obsM);
            pa.position.set(s * 0.52, 0.78, 0); sg.add(pa);
          });
        } else if (skinId === 'glitch_master') {
          const cols = [0x00f5ff, 0xff0054, 0xffd166];
          const pGeo = new THREE.BoxGeometry(0.42, 0.28, 0.04);
          for (let i = 0; i < 3; i++) {
            const panel = new THREE.Mesh(
              pGeo,
              new THREE.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0.8 })
            );
            panel.position.set((i - 1) * 0.55, 0.85 + (i === 1 ? 0.32 : 0), -0.44);
            sg.add(panel);
          }
        }
        m.upper.add(sg);
        this.activeSkinGroup = sg;
      }

      if (auraId !== 'none' && m.root) {
        const auSpec = this.auras.find(a => a.id === auraId);
        if (auSpec) {
          const ag = new THREE.Group();
          const r1 = new THREE.Mesh(
            new THREE.TorusGeometry(0.95, 0.055, 8, 28),
            new THREE.MeshBasicMaterial({ color: auSpec.color, transparent: true, opacity: 0.8 })
          );
          r1.rotation.x = Math.PI / 2; r1.position.y = 0.16; ag.add(r1);

          const r2 = new THREE.Mesh(
            new THREE.TorusGeometry(1.18, 0.035, 8, 28),
            new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })
          );
          r2.rotation.x = Math.PI / 3; r2.position.y = 1.05; ag.add(r2);

          ag.userData = { r1, r2, color: auSpec.color };
          m.root.add(ag);
          this.activeAuraGroup = ag;
        }
      }
    },

    update(dt, elapsed) {
      if (this.activeSkinGroup) {
        this.activeSkinGroup.visible = !state.firstPerson;
      }
      if (!this.activeAuraGroup || !state.started || state.inCar) {
        if (this.activeAuraGroup) this.activeAuraGroup.visible = false;
        return;
      }
      this.activeAuraGroup.visible = !state.firstPerson;
      const { r1, r2, color } = this.activeAuraGroup.userData;
      if (r1) r1.rotation.z += dt * 3.2;
      if (r2) { r2.rotation.y += dt * 2.8; r2.rotation.z -= dt * 1.9; }
      if (!state.firstPerson && Math.random() < 0.14 && typeof spawnParticles === 'function') {
        void elapsed;
        spawnParticles(
          player.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.3, (Math.random() - 0.5) * 1.2)),
          1, color, 1.2, 3.2, 0.45, 0.11
        );
      }
    }
  };

  // ===============================================================================================
  // 4. EVENTOS DE TECLADO/MOUSE Y RE-APLICACIÓN DE SKINS AL CAMBIAR PERSONAJE (F1–F4)
  // ===============================================================================================
  U10.installCarAndCosmeticHooks = function () {
    if (typeof canvas !== 'undefined' && canvas && !canvas._u10TurretBound) {
      canvas._u10TurretBound = true;
      canvas.addEventListener('mousedown', e => {
        if (e.button === 0 && typeof state !== 'undefined' && state.started && state.inCar && !isInBlockedOverlay()) {
          U10.carCombat.fireTurrets();
        }
      });
    }

    if (!U10._carKeyBound) {
      U10._carKeyBound = true;
      window.addEventListener('keydown', e => {
        if (typeof state === 'undefined' || !state.started || !state.inCar || isInBlockedOverlay()) return;
        const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        if (e.code === 'KeyF') U10.carCombat.fireTurrets();
        if (e.code === 'KeyQ') U10.carCombat.triggerCarEMP();
      });
    }

    if (typeof window.spawnSquad === 'function' && !window.spawnSquad._u10Cosm) {
      const _origSpawn = window.spawnSquad;
      window.spawnSquad = function (charId) {
        _origSpawn(charId);
        U10.cosmetics.applyCurrent();
      };
      window.spawnSquad._u10Cosm = true;
    }

    U10.carCombat.installPerimeterDrivingHook();
  };

  U10.modules.part3 = {
    init() {
      U10.installCarAndCosmeticAudio();
      U10.carCombat.buildPerimeterTurboCircuit();
      U10.carCombat.mountWeaponsOnCar();
      U10.installCarAndCosmeticHooks();
      U10.cosmetics.applyCurrent();
      U10.log('car+cosmetics', 'Torretas con pool/swept-segment, EMP, Circuito Perimetral Turbo y Skins/Auras v8 listos.');
    },
    update(dt, elapsed) {
      U10.carCombat.update(dt, elapsed);
      U10.cosmetics.update(dt, elapsed);
    }
  };
})();
// ==================== FIN DE PARTE 3 DE 7 DE JS/MEJORAS_Y_PULIMIENTO.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MEJORAS_Y_PULIMIENTO.JS (EDICIÓN UNIFICADA v8)
// PARTE 4 DE 7: EXPANSIÓN HERMOSILLO (EL CENTRO + CATEDRAL) Y TÚNEL DE LOS HOMBRES TOPO
//               (LAZY BUILD, EL REY TOPO 1,850 HP • 3 FASES, SINCRONÍA v8 Y .dispose() REAL)
// =================================================================================================

(function initUltimatePart4() {
  'use strict';

  const U10 = (window.U10 = window.U10 || {});
  if (U10._part4Loaded) return;
  U10._part4Loaded = true;

  const CENTRO_C = new THREE.Vector3(
    U10.CONFIG.CENTRO_CENTER.x,
    U10.CONFIG.CENTRO_CENTER.y,
    U10.CONFIG.CENTRO_CENTER.z
  );
  const TUNNEL_C = new THREE.Vector3(
    U10.CONFIG.MOLE_TUNNEL_CENTER.x,
    U10.CONFIG.MOLE_TUNNEL_CENTER.y,
    U10.CONFIG.MOLE_TUNNEL_CENTER.z
  );
  const SEWER_ENTRANCE_POS = new THREE.Vector3(-8, 0, -48);
  const TUNNEL_WALK_RADIUS = 42;

  // ===============================================================================================
  // 1. AUDIO DE EXPANSIÓN HERMOSILLO (COMPATIBLE CON BUSES DE AUDIO.JS v8)
  // ===============================================================================================
  U10.installHermosilloAudio = function () {
    if (typeof audio === 'undefined' || !audio || audio._u10HmoReady) return;
    audio._u10HmoReady = true;

    audio.labels = audio.labels || {};
    if (!audio.labels.centro) audio.labels.centro = '🏛️ EL CENTRO: PLAZA ZARAGOZA';
    if (!audio.labels.tunnel) audio.labels.tunnel = '⛏️ TÚNEL DE LOS HOMBRES TOPO';

    if (typeof audio.playCathedralBell !== 'function') {
      audio.playCathedralBell = function () {
        this.init();
        [293.66, 440, 587.33].forEach((f, i) => {
          this.tone(f, f * 0.99, 1.9, 'sine', 0.08 / (i + 1), i * 0.05, 'sfx', { priority: true });
          this.tone(f * 2, f * 1.98, 1.1, 'triangle', 0.03, i * 0.06, 'sfx');
        });
      };
    }

    if (typeof audio.playMoleDig !== 'function') {
      audio.playMoleDig = function () {
        this.init();
        this.tone(130, 48, 0.35, 'sawtooth', 0.11, 0, 'sfx', { priority: true });
        this.tone(90, 32, 0.42, 'square', 0.08, 0.06, 'sfx');
        if (typeof this.noiseBurst === 'function') {
          this.noiseBurst(0.42, 340, 0.9, 0.14, 0, 'sfx', 'lowpass', 120, 'brown');
        }
      };
    }

    if (typeof audio.playMoleRoar !== 'function') {
      audio.playMoleRoar = function () {
        this.init();
        this.tone(165, 58, 0.65, 'sawtooth', 0.13, 0, 'sfx', { priority: true });
        this.tone(240, 82, 0.52, 'square', 0.07, 0.08, 'sfx');
        if (typeof this.playBossVoice === 'function') this.playBossVoice('mole');
      };
    }
  };

  // ===============================================================================================
  // 2. EL CENTRO DE HERMOSILLO (PLAZA ZARAGOZA, KIOSKO, CATEDRAL, PALACIO Y COYOTAS)
  // ===============================================================================================
  U10.centro = {
    built: false,
    root: null,
    kioskoRoof: null,
    bellMarker: null,
    fountainRings: [],

    build() {
      if (this.built || typeof scene === 'undefined') return;
      this.built = true;

      const root = new THREE.Group();
      root.position.copy(CENTRO_C);
      scene.add(root);
      this.root = root;

      const paveM = (typeof MAP_MATS !== 'undefined' && MAP_MATS.plazaPave)
        ? MAP_MATS.plazaPave
        : new THREE.MeshLambertMaterial({ color: 0xd6cfc2 });
      const stoneM = (typeof MAP_MATS !== 'undefined' && MAP_MATS.stone)
        ? MAP_MATS.stone
        : new THREE.MeshLambertMaterial({ color: 0x9c8870 });
      const creamM = new THREE.MeshLambertMaterial({ color: 0xf4ead5 });
      const terracottaM = new THREE.MeshLambertMaterial({ color: 0xb5533c });
      const guindaM = (typeof MAP_MATS !== 'undefined' && MAP_MATS.guinda)
        ? MAP_MATS.guinda
        : new THREE.MeshLambertMaterial({ color: 0x7b1e32 });
      const goldM = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.85, roughness: 0.22 });
      const grassM = (typeof MAP_MATS !== 'undefined' && MAP_MATS.grass)
        ? MAP_MATS.grass
        : new THREE.MeshLambertMaterial({ color: 0x2d8246 });
      const darkSteelM = new THREE.MeshStandardMaterial({ color: 0x1e242e, metalness: 0.7, roughness: 0.35 });

      // Avenida conectora desde el sur de Plaza Dila hasta Plaza Zaragoza
      const connRoad = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 34),
        (typeof MAP_MATS !== 'undefined' && MAP_MATS.asphalt)
          ? MAP_MATS.asphalt
          : new THREE.MeshLambertMaterial({ color: 0x242832 })
      );
      connRoad.rotation.x = -Math.PI / 2;
      connRoad.position.set(0, 0.03, -52);
      connRoad.receiveShadow = true;
      root.add(connRoad);

      // Explanada principal de Plaza Zaragoza (92m x 74m)
      const plaza = new THREE.Mesh(new THREE.BoxGeometry(92, 0.22, 74), paveM);
      plaza.position.set(0, 0.11, 0);
      plaza.receiveShadow = true;
      root.add(plaza);

      if (typeof addWalkable === 'function') {
        addWalkable(CENTRO_C.x - 46, CENTRO_C.x + 46, CENTRO_C.z - 38, CENTRO_C.z + 38, () => 0.22);
      }

      // 4 Jardineras arboladas simétricas con geometría compartida
      const trunkGeo = new THREE.CylinderGeometry(0.42, 0.58, 4.2, 8);
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 });
      const crownGeo = new THREE.DodecahedronGeometry(3.4, 1);
      const crownMat = new THREE.MeshLambertMaterial({ color: 0x2b9348 });
      const lawnGeo = new THREE.BoxGeometry(16, 0.36, 14);
      const rimGeo = new THREE.BoxGeometry(16.5, 0.42, 14.5);

      [[-24, -18], [24, -18], [-24, 18], [24, 18]].forEach(([jx, jz]) => {
        const lawn = new THREE.Mesh(lawnGeo, grassM);
        lawn.position.set(jx, 0.28, jz);
        root.add(lawn);
        const rim = new THREE.Mesh(rimGeo, stoneM);
        rim.position.set(jx, 0.21, jz);
        root.add(rim);

        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.set(jx, 2.3, jz);
        trunk.castShadow = true;
        root.add(trunk);

        const crown = new THREE.Mesh(crownGeo, crownMat);
        crown.position.set(jx, 5.2, jz);
        crown.castShadow = true;
        root.add(crown);
      });

      // 2 Fuentes coloniales decorativas en el eje Norte-Sur
      const waterMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 });
      const fBaseGeo = new THREE.CylinderGeometry(2.8, 3.1, 0.65, 16);
      const fWaterGeo = new THREE.CircleGeometry(2.45, 16);
      const fRingGeo = new THREE.TorusGeometry(1.1, 0.08, 6, 18);
      [[0, -18], [0, 18]].forEach(([fx, fz]) => {
        const fb = new THREE.Mesh(fBaseGeo, stoneM);
        fb.position.set(fx, 0.54, fz);
        root.add(fb);
        const fw = new THREE.Mesh(fWaterGeo, waterMat);
        fw.rotation.x = -Math.PI / 2;
        fw.position.set(fx, 0.88, fz);
        root.add(fw);
        const fr = new THREE.Mesh(fRingGeo, new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65 }));
        fr.rotation.x = Math.PI / 2;
        fr.position.set(fx, 0.90, fz);
        root.add(fr);
        this.fountainRings.push(fr);
      });

      // Kiosko Morisco histórico al centro de Plaza Zaragoza
      const kioskG = new THREE.Group();
      const kBase = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 7.0, 1.3, 8), stoneM);
      kBase.position.y = 0.65;
      kBase.castShadow = true;
      kBase.receiveShadow = true;
      kioskG.add(kBase);
      const kFloor = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 0.16, 8), creamM);
      kFloor.position.y = 1.34;
      kioskG.add(kFloor);

      const colGeo = new THREE.CylinderGeometry(0.14, 0.16, 4.6, 8);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const col = new THREE.Mesh(colGeo, darkSteelM);
        col.position.set(Math.cos(ang) * 5.2, 3.6, Math.sin(ang) * 5.2);
        kioskG.add(col);
      }
      const kRoof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.4, 8), terracottaM);
      kRoof.position.y = 7.4;
      kRoof.castShadow = true;
      kioskG.add(kRoof);
      const kFinial = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), goldM);
      kFinial.position.y = 9.4;
      kioskG.add(kFinial);

      if (typeof signTex === 'function') {
        const kSign = new THREE.Mesh(
          new THREE.PlaneGeometry(5.6, 1.25),
          new THREE.MeshBasicMaterial({ map: signTex('PLAZA ZARAGOZA', 'CENTRO HISTÓRICO • HERMOSILLO', '#7b1e32', '#ffffff', '#ffd166') })
        );
        kSign.position.set(0, 5.6, -5.85);
        kSign.rotation.y = Math.PI;
        kioskG.add(kSign);
      }
      root.add(kioskG);
      this.kioskoRoof = kFinial;

      if (typeof addWalkable === 'function') {
        addWalkable(CENTRO_C.x - 6.2, CENTRO_C.x + 6.2, CENTRO_C.z - 6.2, CENTRO_C.z + 6.2, () => 1.42);
      }

      // Catedral Metropolitana de la Asunción de Hermosillo (Oeste)
      const catG = new THREE.Group();
      const catMain = new THREE.Mesh(new THREE.BoxGeometry(16, 15, 28), creamM);
      catMain.position.set(0, 7.5, 0);
      catMain.castShadow = true;
      catMain.receiveShadow = true;
      catG.add(catMain);

      const pedi = new THREE.Mesh(new THREE.ConeGeometry(9.5, 4.8, 4), terracottaM);
      pedi.rotation.y = Math.PI / 4;
      pedi.position.set(2.5, 16.8, 0);
      catG.add(pedi);
      const portal = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.8, 5.4), new THREE.MeshLambertMaterial({ color: 0x5c3a21 }));
      portal.position.set(8.1, 3.0, 0);
      catG.add(portal);
      const roseWin = new THREE.Mesh(new THREE.CircleGeometry(2.1, 16), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      roseWin.rotation.y = Math.PI / 2;
      roseWin.position.set(8.12, 9.6, 0);
      catG.add(roseWin);

      [-10.2, 10.2].forEach(tz => {
        const tBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 22, 5.6), creamM);
        tBase.position.set(5.2, 11, tz);
        tBase.castShadow = true;
        catG.add(tBase);
        const tBand = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.8, 6.0), terracottaM);
        tBand.position.set(5.2, 15.5, tz);
        catG.add(tBand);
        const tDome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), terracottaM);
        tDome.position.set(5.2, 22, tz);
        catG.add(tDome);
        const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.6, 0.28), goldM);
        crossV.position.set(5.2, 25.4, tz);
        catG.add(crossV);
        const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 1.5), goldM);
        crossH.position.set(5.2, 25.8, tz);
        catG.add(crossH);
      });

      const mainDome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), creamM);
      mainDome.position.set(-2.5, 15.0, 0);
      catG.add(mainDome);

      if (typeof signTex === 'function') {
        const cSign = new THREE.Mesh(
          new THREE.PlaneGeometry(11.5, 2.0),
          new THREE.MeshBasicMaterial({ map: signTex('CATEDRAL DE HERMOSILLO', 'ASUNCIÓN • MONUMENTO SONORENSE', '#f4ead5', '#7b1e32', '#b5533c') })
        );
        cSign.position.set(8.2, 13.6, 0);
        cSign.rotation.y = Math.PI / 2;
        catG.add(cSign);
      }

      catG.position.set(-40, 0.22, 0);
      root.add(catG);

      // Campana interactiva frente a Catedral
      const bellTriggerPos = new THREE.Vector3(CENTRO_C.x - 29.5, 0.22, CENTRO_C.z);
      const bellMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      bellMarker.position.set(-29.5, 1.8, 0);
      root.add(bellMarker);
      this.bellMarker = bellMarker;

      const bellTag = (typeof makeTag === 'function') ? makeTag(bellMarker, 'Catedral de Hermosillo (E)', '🔔') : null;
      if (bellTag) bellTag.position.y = 1.6;

      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Catedral Metropolitana de Hermosillo',
          role: 'Centro Histórico • Patrimonio Sonorense',
          tag: bellTag,
          pos: bellTriggerPos,
          getDialogue: () => ({
            text: '🔔 Estás frente a la histórica Catedral de la Asunción en Plaza Zaragoza. Las campanas retumban sobre todo Hermosillo y restauran tu ánimo.',
            choices: [
              {
                label: '🔔 Tocar las Campanas (Vida llena, +50 Escudo y Secreto)',
                action: () => {
                  if (typeof audio !== 'undefined' && audio.playCathedralBell) audio.playCathedralBell();
                  state.hp = state.maxHp;
                  state.shield = Math.min(100, state.shield + 50);
                  state.centroVisited = true;
                  if (!state.catedralEggFound) {
                    state.catedralEggFound = true;
                    const cash = Math.round(180 * U10.talents.getMoneyMultiplier());
                    state.money += cash;
                    state.rep += 25;
                    U10.stats.data.totalMoneyEarned += cash;
                    if (typeof unlockEgg === 'function') {
                      unlockEgg('catedral_hmo', 'Orgullo de Hermosillo', `¡Visitaste la Catedral y Plaza Zaragoza! +$${cash} y +25 Rep.`);
                    }
                  }
                  if (typeof updateHUD === 'function') updateHUD();
                  if (typeof showToast === 'function') {
                    showToast('🔔✨ ¡Las campanas de Catedral resuenan! Vida llena y +50 Escudo.', '#ffd166');
                  }
                }
              },
              { label: 'Volver a Plaza Zaragoza', close: true }
            ]
          })
        });
      }

      // Palacio de Gobierno de Sonora (Este)
      const palG = new THREE.Group();
      const palBody = new THREE.Mesh(new THREE.BoxGeometry(14, 11.5, 34), creamM);
      palBody.position.y = 5.75;
      palBody.castShadow = true;
      palG.add(palBody);
      const palTrim = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.1, 34.5), guindaM);
      palTrim.position.y = 11.6;
      palG.add(palTrim);
      if (typeof signTex === 'function') {
        const pSign = new THREE.Mesh(
          new THREE.PlaneGeometry(13.5, 2.2),
          new THREE.MeshBasicMaterial({ map: signTex('PALACIO DE GOBIERNO', 'ESTADO DE SONORA • HERMOSILLO', '#7b1e32', '#ffffff', '#ffd166') })
        );
        pSign.position.set(-7.15, 8.8, 0);
        pSign.rotation.y = -Math.PI / 2;
        palG.add(pSign);
      }
      palG.position.set(40, 0.22, 0);
      root.add(palG);

      // Puesto tradicional de Coyotas y Nieve de Garrafa
      const coyG = new THREE.Group();
      const cart = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 1.6), new THREE.MeshLambertMaterial({ color: 0xe63946 }));
      cart.position.y = 0.65;
      coyG.add(cart);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.16, 2.2), goldM);
      roof.position.y = 2.7;
      coyG.add(roof);
      const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.6, 6);
      [[-1.6, -0.7], [1.6, -0.7], [-1.6, 0.7], [1.6, 0.7]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(poleGeo, darkSteelM);
        p.position.set(px, 1.4, pz);
        coyG.add(p);
      });
      coyG.position.set(10, 0.22, 12);
      root.add(coyG);

      const coyTag = (typeof makeTag === 'function') ? makeTag(coyG, 'Coyotas y Nieve (E)', '🥧') : null;
      if (coyTag) coyTag.position.y = 3.6;

      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Coyotas de Villa de Seris & Nieve',
          role: 'Tradición Sonorense • Plaza Zaragoza',
          tag: coyTag,
          pos: new THREE.Vector3(CENTRO_C.x + 10, 0.22, CENTRO_C.z + 12),
          getDialogue: () => ({
            text: '🥧 ¡Pásele compita! Coyotas de piloncillo y cajeta recién horneadas + Nieve de Garrafa de limón y mango para aguantar el calor de Hermosillo.',
            choices: [
              {
                label: '🥧 Paquete de Coyotas ($40 • Vida llena + Turbo 30s)',
                action: () => {
                  if (state.money >= 40) {
                    state.money -= 40;
                    U10.stats.data.totalMoneySpent += 40;
                    state.hp = state.maxHp;
                    player.energyDrinkTimer = 30;
                    if (typeof audio !== 'undefined' && audio.playMoney) audio.playMoney();
                    if (typeof updateHUD === 'function') updateHUD();
                    if (typeof showToast === 'function') showToast('🥧 ¡Coyotas calientitas! Vida llena y Turbo 30s.', '#ffd166');
                  } else if (typeof showToast === 'function') showToast('❌ Te faltan $40.', '#ef476f');
                }
              },
              {
                label: '🍧 Nieve de Garrafa ($30 • +60 Escudo + Dash lleno)',
                action: () => {
                  if (state.money >= 30) {
                    state.money -= 30;
                    U10.stats.data.totalMoneySpent += 30;
                    state.shield = Math.min(100, state.shield + 60);
                    player.dashEnergy = 100;
                    if (typeof audio !== 'undefined' && audio.playMoney) audio.playMoney();
                    if (typeof updateHUD === 'function') updateHUD();
                    if (typeof showToast === 'function') showToast('🍧 ¡Nieve bien fría! +60 Escudo y Dash al máximo.', '#00f5ff');
                  } else if (typeof showToast === 'function') showToast('❌ Te faltan $30.', '#ef476f');
                }
              },
              {
                label: '🚌 Regresar al CBTIS 011 (Gratis)',
                action: () => {
                  player.pos.set(0, 0, 88);
                  state.inCentro = false;
                  if (typeof audio !== 'undefined' && audio.playPortal) audio.playPortal();
                  if (typeof showToast === 'function') showToast('🚌 De regreso en la entrada del CBTIS 011.', '#4cc9f0');
                }
              }
            ]
          })
        });
      }

      // Parada Línea 4 de regreso al CBTIS 011 o Plaza Dila
      const stopPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6), darkSteelM);
      stopPost.position.set(-12, 1.8, -26);
      root.add(stopPost);
      const stopTag = (typeof makeTag === 'function') ? makeTag(stopPost, 'Camión al CBTIS 011 (E)', '🚌') : null;
      if (stopTag) stopTag.position.y = 2.4;

      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Parada Plaza Zaragoza',
          role: 'Ruta Línea 4 • Regreso al CBTIS 011',
          tag: stopTag,
          pos: new THREE.Vector3(CENTRO_C.x - 12, 0.22, CENTRO_C.z - 26),
          getDialogue: () => ({
            text: '🚌 Camión Línea 4 listo para llevarte de regreso al plantel CBTIS 011 o a Plaza Dila.',
            choices: [
              { label: '🏫 Volver al Gran Domo CBTIS 011', action: () => { player.pos.set(2, 0, 22); state.inCentro = false; if (typeof audio !== 'undefined' && audio.playPortal) audio.playPortal(); } },
              { label: '🎱 Ir al Billar El 011 (Plaza Dila)', action: () => { player.pos.set(52, 0, 124); state.inCentro = false; if (typeof audio !== 'undefined' && audio.playPortal) audio.playPortal(); } },
              { label: 'Quedarme en El Centro', close: true }
            ]
          })
        });
      }
    },

    update(dt, elapsed) {
      if (!this.root) return;
      const hidden = Boolean(state.inMoon || state.inHell || U10.isInTunnel());
      this.root.visible = !hidden;
      if (hidden) return;

      // Solo animar props de El Centro cuando el jugador está cerca (LOD simple)
      if (typeof player !== 'undefined' && player.pos && player.pos.z < 120) return;

      if (this.kioskoRoof) this.kioskoRoof.rotation.y += dt * 1.8;
      if (this.bellMarker) {
        this.bellMarker.rotation.y += dt * 2.2;
        this.bellMarker.position.y = 1.8 + Math.sin(elapsed * 3.5) * 0.16;
      }
      for (let i = 0; i < this.fountainRings.length; i++) {
        const sc = 0.65 + ((elapsed * 0.8 + i * 0.5) % 1.0) * 1.4;
        this.fountainRings[i].scale.setScalar(sc);
      }
    }
  };

  // ===============================================================================================
  // 3. TÚNEL SUBTERRÁNEO DE LOS HOMBRES TOPO (LAZY BUILD • EL REY TOPO 1,850 HP • 3 FASES)
  // ===============================================================================================
  U10.moleTunnel = {
    sewerBuilt: false,
    cavernBuilt: false,
    sewerEntrance: null,
    root: null,
    cavLight: null,
    rematchAltar: null,
    moles: [],
    rockPillars: [],
    savedWeather: 0,
    _bossHitInCast: false,

    boss: {
      active: false,
      group: null,
      drillCone: null,
      crownMesh: null,
      tag: null,
      pos: new THREE.Vector3(TUNNEL_C.x, 0, TUNNEL_C.z - 22),
      hp: 1850,
      maxHp: 1850,
      phase: 1,
      burrowed: false,
      burrowTimer: 0,
      atkTimer: 1.6,
      pillarCD: 4.0,
      profile: {
        name: 'El Rey Topo',
        isBully: true,
        hoodieColor: '#5c3a21',
        hasHoodie: true,
        skinColor: '#8d5b3e',
        bgTop: '#3d1e0a',
        bgBot: '#120804'
      }
    },

    buildMoleCharacterMesh(isKing = false) {
      const g = new THREE.Group();
      const sc = isKing ? 1.85 : 1.0;
      const furM = new THREE.MeshLambertMaterial({ color: isKing ? 0x4a2c18 : 0x6b4423 });
      const bellyM = new THREE.MeshLambertMaterial({ color: 0xb08968 });
      const snoutM = new THREE.MeshLambertMaterial({ color: 0xffb5a7 });
      const clawM = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 });
      const goldM = new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.9, roughness: 0.18 });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 1.15, 10), furM);
      body.position.y = 0.78;
      body.castShadow = true;
      g.add(body);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), bellyM);
      belly.position.set(0, 0.72, 0.26);
      g.add(belly);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), furM);
      head.position.set(0, 1.56, 0.05);
      g.add(head);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 8), snoutM);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, 1.52, 0.48);
      g.add(snout);

      const goggleM = new THREE.MeshBasicMaterial({ color: isKing ? 0xff9f1c : 0x00f5ff });
      [-0.16, 0.16].forEach(gx => {
        const gg = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), goggleM);
        gg.position.set(gx, 1.64, 0.36);
        g.add(gg);
      });

      [-0.58, 0.58].forEach(sx => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.24), furM);
        arm.position.set(sx, 0.96, 0.14);
        arm.rotation.x = -0.6;
        g.add(arm);
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.52, 5), clawM);
        claw.rotation.x = Math.PI / 2;
        claw.position.set(sx, 0.78, 0.52);
        g.add(claw);
      });

      let crownMesh = null;
      let drillCone = null;
      if (isKing) {
        crownMesh = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 8, 16), goldM);
        crownMesh.rotation.x = Math.PI / 2;
        crownMesh.position.set(0, 2.02, 0.05);
        g.add(crownMesh);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
        lamp.position.set(0, 2.02, 0.42);
        g.add(lamp);

        drillCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.25, 8), goldM);
        drillCone.rotation.x = Math.PI / 2;
        drillCone.position.set(0.62, 0.85, 0.98);
        g.add(drillCone);
      }

      g.scale.setScalar(sc);
      return { root: g, crownMesh, drillCone };
    },

    buildSewerEntrance() {
      if (this.sewerBuilt || typeof scene === 'undefined') return;
      this.sewerBuilt = true;

      const sewG = new THREE.Group();
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(1.55, 0.24, 10, 24),
        new THREE.MeshStandardMaterial({ color: 0x495057, metalness: 0.7, roughness: 0.35 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.16;
      sewG.add(rim);
      const hole = new THREE.Mesh(
        new THREE.CircleGeometry(1.4, 20),
        new THREE.MeshBasicMaterial({ color: 0xff9f1c, transparent: true, opacity: 0.75 })
      );
      hole.rotation.x = -Math.PI / 2;
      hole.position.y = 0.14;
      sewG.add(hole);
      sewG.position.copy(SEWER_ENTRANCE_POS);
      scene.add(sewG);
      this.sewerEntrance = sewG;

      const sewTag = (typeof makeTag === 'function') ? makeTag(sewG, 'Túnel Hombres Topo (E)', '⛏️') : null;
      if (sewTag) sewTag.position.y = 2.2;

      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Alcantarilla Secreta del CBTIS 011',
          role: 'Acceso al Túnel de los Hombres Topo',
          tag: sewTag,
          pos: SEWER_ENTRANCE_POS.clone(),
          getDialogue: () => ({
            text: state.moleBossDefeated
              ? '⛏️ El Túnel Subterráneo ya está asegurado tras vencer al Rey Topo. ¿Quieres bajar a explorar o pedir una revancha?'
              : '⛏️ De esta alcantarilla salen temblores y risas subterráneas. ¡El Rey Topo y sus 4 Hombres Topo están cavando debajo del plantel!',
            choices: [
              { label: '⛏️ ¡Bajar al Túnel de los Hombres Topo!', action: () => this.enterTunnel() },
              { label: 'Mejor me quedo arriba', close: true }
            ]
          })
        });
      }
    },

    // Carga diferida: solo se construye cuando el jugador entra por primera vez
    buildCavern() {
      if (this.cavernBuilt || typeof scene === 'undefined') return;
      this.cavernBuilt = true;

      const root = new THREE.Group();
      root.position.copy(TUNNEL_C);
      root.visible = false;
      scene.add(root);
      this.root = root;

      const dirtM = new THREE.MeshLambertMaterial({ color: 0x3b2618 });
      const rockM = new THREE.MeshLambertMaterial({ color: 0x261a14 });
      const crystalGoldM = new THREE.MeshBasicMaterial({ color: 0xffb703 });
      const crystalPurpleM = new THREE.MeshBasicMaterial({ color: 0x9b5de5 });

      const floor = new THREE.Mesh(new THREE.CylinderGeometry(48, 50, 2.0, 32), dirtM);
      floor.position.y = -1.0;
      floor.receiveShadow = true;
      root.add(floor);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(52, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshLambertMaterial({ color: 0x1b120d, side: THREE.BackSide })
      );
      root.add(dome);

      const cryGeo = new THREE.OctahedronGeometry(1.1, 0);
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const r = 38 + (i % 3) * 3;
        const stal = new THREE.Mesh(new THREE.ConeGeometry(2.2, 11 + (i % 4) * 2, 6), rockM);
        stal.position.set(Math.cos(ang) * r, 5.5, Math.sin(ang) * r);
        root.add(stal);

        const cry = new THREE.Mesh(cryGeo, i % 2 ? crystalGoldM : crystalPurpleM);
        cry.position.set(Math.cos(ang) * (r - 4), 1.4, Math.sin(ang) * (r - 4));
        root.add(cry);
      }

      const cavLight = new THREE.PointLight(0xffb703, 2.6, 110);
      cavLight.position.set(0, 18, 0);
      cavLight.visible = false;
      root.add(cavLight);
      this.cavLight = cavLight;

      // Escalera de regreso al campus
      const exitG = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.22, 10, 24), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
      ring.position.y = 2.0;
      exitG.add(ring);
      exitG.position.set(0, 0, 28);
      root.add(exitG);
      const exTag = (typeof makeTag === 'function') ? makeTag(exitG, 'Salir al CBTIS 011 (E)', '🪜') : null;
      if (exTag) exTag.position.y = 4.2;

      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Escalera de Salida del Túnel',
          role: 'Regreso al Patio Norte CBTIS 011',
          tag: exTag,
          pos: new THREE.Vector3(TUNNEL_C.x, 0, TUNNEL_C.z + 28),
          getDialogue: () => ({
            text: '🪜 Escalera metálica directa hacia la alcantarilla del patio norte.',
            choices: [
              { label: '🪜 Subir de regreso al CBTIS 011', action: () => this.exitTunnel() },
              { label: 'Seguir en la caverna', close: true }
            ]
          })
        });
      }

      // Altar opcional para revancha cuando ya derrotaste al Rey Topo
      const altarG = new THREE.Group();
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.3, 0.85, 8), rockM);
      ped.position.y = 0.42;
      altarG.add(ped);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 1), crystalGoldM);
      orb.position.y = 1.5;
      altarG.add(orb);
      altarG.position.set(0, 0, -24);
      altarG.visible = Boolean(state.moleBossDefeated);
      root.add(altarG);
      this.rematchAltar = altarG;

      const altTag = (typeof makeTag === 'function') ? makeTag(altarG, 'Revancha Rey Topo (E)', '👑') : null;
      if (altTag) altTag.position.y = 2.6;
      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Trono Subterráneo del Rey Topo',
          role: 'Desafío de Revancha • 3 Fases • 1,850 HP',
          tag: altTag,
          pos: new THREE.Vector3(TUNNEL_C.x, 0, TUNNEL_C.z - 24),
          getDialogue: () => ({
            text: '⛏️ El taladro dorado del Rey Topo vibra en la roca. ¿Quieres invocarlo para una revancha?',
            choices: [
              { label: '⚔️ Invocar al Rey Topo (1,850 HP • 3 Fases)', action: () => this.startBossFight() },
              { label: 'Cancelar', close: true }
            ]
          })
        });
      }

      // 4 Hombres Topo secuaces (hijos de this.root en coordenadas locales)
      this.moles = [];
      [[-14, 4], [14, 4], [-12, -14], [12, -14]].forEach(([mx, mz], idx) => {
        const mm = this.buildMoleCharacterMesh(false);
        const pos = new THREE.Vector3(TUNNEL_C.x + mx, 0, TUNNEL_C.z + mz);
        mm.root.position.set(mx, 0, mz);
        root.add(mm.root);
        const tag = (typeof makeTag === 'function') ? makeTag(mm.root, `Hombre Topo #${idx + 1}`, '⛏️') : null;
        this.moles.push({ idx, mesh: mm, tag, pos, hp: 165, alive: true, atkCD: 1.2 + idx * 0.25 });
      });

      // Jefe EL REY TOPO (hijo de this.root en coordenadas locales)
      const kingM = this.buildMoleCharacterMesh(true);
      kingM.root.position.set(0, 0, -22);
      root.add(kingM.root);
      const kTag = (typeof makeTag === 'function') ? makeTag(kingM.root, 'EL REY TOPO (3 Fases)', '👑') : null;
      if (kTag) kTag.position.y = 2.8;
      this.boss.group = kingM.root;
      this.boss.drillCone = kingM.drillCone;
      this.boss.crownMesh = kingM.crownMesh;
      this.boss.tag = kTag;
      this.boss.pos.set(TUNNEL_C.x, 0, TUNNEL_C.z - 22);

      // Alias globales para compatibilidad con audio.js v8 y main.js v8
      window.moleBoss = this.boss;
      window.damageMoleBoss = (dmg) => this.damageMoleKing(dmg);
      U10.log('moleTunnel', 'Caverna de los Hombres Topo construida bajo demanda (lazy build).');
    },

    clearRockPillars() {
      this.rockPillars.forEach(p => {
        U10.dispose3D(p.warn);
        U10.dispose3D(p.mesh);
      });
      this.rockPillars = [];
    },

    resetBoss() {
      this.clearRockPillars();
      const b = this.boss;
      b.active = false;
      b.burrowed = false;
      b.burrowTimer = 0;
      if (b.group) {
        b.group.scale.setScalar(1.85);
        b.group.position.set(b.pos.x - TUNNEL_C.x, 0, b.pos.z - TUNNEL_C.z);
      }
      document.body.classList.remove('boss-mole', 'boss-titan');
      const bh = document.getElementById('boss-hud');
      if (bh) bh.classList.remove('active');
    },

    startBossFight() {
      if (!this.cavernBuilt) this.buildCavern();
      this.clearRockPillars();

      const b = this.boss;
      b.active = true;
      b.hp = b.maxHp = 1850;
      b.phase = 1;
      b.burrowed = false;
      b.burrowTimer = 0;
      b.atkTimer = 1.6;
      b.pillarCD = 4.0;
      b.pos.set(TUNNEL_C.x, 0, TUNNEL_C.z - 22);
      if (b.group) {
        b.group.visible = true;
        b.group.scale.setScalar(1.85);
        b.group.position.set(0, 0, -22);
      }
      if (this.rematchAltar) this.rematchAltar.visible = false;

      document.body.classList.add('boss-mole');
      document.body.classList.remove('boss-titan');
      const bh = document.getElementById('boss-hud');
      if (bh) bh.classList.add('active');
      const bt = document.getElementById('boss-title');
      if (bt) bt.textContent = '⛏️👑 JEFE: EL REY TOPO (FASE 1/3 • 1,850 HP)';
      if (typeof updateBossBar === 'function') updateBossBar(b.hp, b.maxHp);

      if (window.UIController) {
        if (window.UIController.setBossMeta) {
          window.UIController.setBossMeta({ title: 'El Rey Topo', phase: '1/3', key: 'mole', titan: false });
        }
        if (window.UIController.setBossTelegraph) {
          window.UIController.setBossTelegraph('Esquiva sus cargas subterráneas y picos de roca');
        }
      }
      if (typeof audio !== 'undefined') {
        if (audio.playMoleRoar) audio.playMoleRoar();
        if (audio.setMode) audio.setMode('boss');
      }
    },

    enterTunnel() {
      this.buildCavern();
      if (state.inCar && typeof exitCar === 'function') exitCar();
      if (state.inHell && typeof exitHell === 'function') exitHell();
      if (state.inMoon && U10.moon && typeof U10.moon.exitMoon === 'function') U10.moon.exitMoon();

      this.savedWeather = typeof weatherMode !== 'undefined' ? weatherMode : 0;
      U10.setTunnelFlag(true);
      state.inCentro = false;

      if (this.root) this.root.visible = true;
      if (this.cavLight) this.cavLight.visible = true;
      if (this.sewerEntrance) this.sewerEntrance.visible = false;
      document.body.classList.add('in-tunnel', 'theme-tunnel');

      player.pos.set(TUNNEL_C.x, 0, TUNNEL_C.z + 22);
      player.rotY = Math.PI;
      player.velX = 0; player.velY = 0; player.velZ = 0;

      if (typeof squadAI !== 'undefined') {
        squadAI.forEach((ai, idx) => {
          ai.pos.set(TUNNEL_C.x + (idx - 1) * 3, 0, TUNNEL_C.z + 24);
          ai.target.copy(ai.pos);
          if (ai.mesh) ai.mesh.root.position.copy(ai.pos);
        });
      }

      if (!state.moleBossDefeated) {
        this.startBossFight();
      } else {
        if (this.boss.group) this.boss.group.visible = false;
        if (this.rematchAltar) this.rematchAltar.visible = true;
        if (typeof audio !== 'undefined' && audio.setMode) audio.setMode('tunnel');
      }

      scene.fog = new THREE.FogExp2(0x1a0f08, 0.012);
      if (typeof audio !== 'undefined' && audio.playPortal) audio.playPortal();
      if (typeof updateHUD === 'function') updateHUD();
      if (typeof showToast === 'function') {
        showToast(
          state.moleBossDefeated
            ? '⛏️ Regresaste al Túnel Subterráneo. Usa el trono del fondo para revancha.'
            : '⛏️ ¡BAJASTE AL TÚNEL SUBTERRÁNEO! Derrota a los 4 Hombres Topo y al REY TOPO.',
          '#ffb703'
        );
      }
    },

    exitTunnel() {
      U10.setTunnelFlag(false);
      this.resetBoss();

      if (this.root) this.root.visible = false;
      if (this.cavLight) this.cavLight.visible = false;
      if (this.sewerEntrance) this.sewerEntrance.visible = true;
      document.body.classList.remove('in-tunnel', 'theme-tunnel', 'boss-mole', 'boss-titan');

      player.pos.set(SEWER_ENTRANCE_POS.x, 0, SEWER_ENTRANCE_POS.z + 3.5);
      player.velX = 0; player.velY = 0; player.velZ = 0;
      if (typeof squadAI !== 'undefined') {
        squadAI.forEach((ai, idx) => {
          ai.pos.set(SEWER_ENTRANCE_POS.x + (idx - 1) * 3, 0, SEWER_ENTRANCE_POS.z + 5);
          ai.target.copy(ai.pos);
          if (ai.mesh) ai.mesh.root.position.copy(ai.pos);
        });
      }
      if (typeof setWeather === 'function') setWeather(this.savedWeather || 0);
      if (typeof audio !== 'undefined') {
        if (audio.playPortal) audio.playPortal();
        if (audio.setMode) audio.setMode('chill');
      }
      if (typeof updateHUD === 'function') updateHUD();
      if (typeof showToast === 'function') showToast('🪜 Saliste del Túnel Subterráneo de vuelta al CBTIS 011.', '#06d6a0');
    },

    spawnRockSpike(x, z, delay = 0.85) {
      if (!this.root) return;
      const lx = x - TUNNEL_C.x;
      const lz = z - TUNNEL_C.z;

      const warn = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 2.6, 20),
        new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
      );
      warn.rotation.x = -Math.PI / 2;
      warn.position.set(lx, 0.1, lz);
      this.root.add(warn);

      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(1.55, 6.2, 6),
        new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
      );
      spike.position.set(lx, -3.2, lz);
      this.root.add(spike);

      this.rockPillars.push({ warn, mesh: spike, pos: new THREE.Vector3(x, 0, z), timer: delay, erupted: false, life: 1.2, hit: false });
    },

    damageMole(idx, dmg) {
      const m = this.moles[idx];
      if (!m || !m.alive) return;
      m.hp -= dmg;
      U10.stats.data.totalDamageDealt += dmg;
      if (typeof spawnFloatingNum === 'function') {
        spawnFloatingNum(m.pos.clone().add(new THREE.Vector3(0, 2.0, 0)), `-${dmg}`, '#ffb703');
      }
      if (m.hp <= 0) {
        m.alive = false;
        m.hp = 0;
        m.mesh.root.visible = false;
        state.molesDefeated = (state.molesDefeated || 0) + 1;
        const cash = Math.round(75 * U10.talents.getMoneyMultiplier());
        state.money += cash;
        U10.stats.data.totalMoneyEarned += cash;
        if (typeof gainXP === 'function') gainXP(50);
        if (typeof audio !== 'undefined' && audio.playExplosion) audio.playExplosion();
        if (typeof spawnParticles === 'function') {
          spawnParticles(m.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 18, 0xffb703, 6, 5, 0.65, 0.22);
        }
        if (typeof showToast === 'function') showToast(`⛏️ ¡Hombre Topo derrotado (${state.molesDefeated}/4)! +$${cash}`, '#ffb703');
        if (typeof updateHUD === 'function') updateHUD();
      }
    },

    damageMoleKing(dmg) {
      const b = this.boss;
      if (!b.active) return;
      this._bossHitInCast = true;

      if (b.burrowed) {
        if (typeof spawnFloatingNum === 'function') {
          spawnFloatingNum(b.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), '⛏️ BAJO TIERRA', '#94a3b8');
        }
        return;
      }

      const postureMult = (typeof postureSys !== 'undefined' && postureSys && typeof postureSys.getBonusMult === 'function')
        ? postureSys.getBonusMult('mole')
        : 1.0;
      const actual = Math.max(1, Math.round(dmg * postureMult));

      b.hp = Math.max(0, b.hp - actual);
      U10.stats.data.totalDamageDealt += actual;
      if (typeof postureSys !== 'undefined' && postureSys && typeof postureSys.add === 'function') {
        postureSys.add(Math.min(20, actual * 0.08), 'mole');
      }
      if (typeof spawnFloatingNum === 'function') {
        spawnFloatingNum(b.pos.clone().add(new THREE.Vector3(0, 3.2, 0)), `-${actual}`, postureMult > 1 ? '#ffd166' : '#ff9f1c');
      }
      if (typeof updateBossBar === 'function') updateBossBar(b.hp, b.maxHp);

      const pct = b.hp / Math.max(1, b.maxHp);
      if (pct <= 0.66 && b.phase === 1) {
        b.phase = 2;
        const bt = document.getElementById('boss-title');
        if (bt) bt.textContent = '⛏️👑 EL REY TOPO (FASE 2/3 — EXCAVACIÓN SORPRESA)';
        if (window.UIController && window.UIController.setBossPhase) window.UIController.setBossPhase('2/3');
        if (typeof audio !== 'undefined' && audio.playMoleRoar) audio.playMoleRoar();
        if (typeof showToast === 'function') showToast('⛏️ ¡FASE 2! El Rey Topo se entierra y emerge debajo de ti — ¡aléjate!', '#ffb703');
      } else if (pct <= 0.33 && b.phase === 2) {
        b.phase = 3;
        document.body.classList.add('boss-titan');
        const bt = document.getElementById('boss-title');
        if (bt) bt.textContent = '⛏️👑 EL REY TOPO TITÁN (FASE 3/3 — TERREMOTO)';
        if (window.UIController && window.UIController.setBossPhase) window.UIController.setBossPhase('3/3 TITÁN');
        if (b.group) b.group.scale.setScalar(2.15);
        if (typeof audio !== 'undefined') {
          if (audio.setMode) audio.setMode('titan', true);
          if (audio.playMoleRoar) audio.playMoleRoar();
        }
        shakeTimer = 0.7;
        for (let k = 0; k < 4; k++) {
          this.spawnRockSpike(player.pos.x + (k - 1.5) * 4.5, player.pos.z + (k % 2 ? 3.5 : -3.5), 0.75);
        }
        if (typeof showToast === 'function') showToast('💥⛏️ ¡FASE 3! Terremoto subterráneo — ¡esquiva los picos de roca!', '#ff5400');
      }

      if (b.hp <= 0) {
        this.resetBoss();
        if (b.group) b.group.visible = false;
        if (this.rematchAltar) this.rematchAltar.visible = true;
        state.moleBossDefeated = true;
        U10.stats.data.bossesDefeatedCount++;
        if (typeof resolveQTE === 'function') resolveQTE(false);

        const cash = Math.round(920 * U10.talents.getMoneyMultiplier());
        state.money += cash;
        state.rep += 90;
        U10.stats.data.totalMoneyEarned += cash;
        if (typeof gainXP === 'function') gainXP(380);
        if (typeof audio !== 'undefined') {
          if (audio.playVictorySting) audio.playVictorySting();
          else if (audio.playFanfare) audio.playFanfare();
          if (audio.setMode) audio.setMode('tunnel');
        }
        if (typeof unlockEgg === 'function') {
          unlockEgg('mole_king', 'Conquistador del Subsuelo', `¡Derrotaste al Rey Topo y salvaste los cimientos del CBTIS 011! +$${cash} y +90 Rep.`);
        }
        if (typeof updateHUD === 'function') updateHUD();
        if (typeof showToast === 'function') {
          showToast(`👑⛏️ ¡DERROTASTE AL REY TOPO! +$${cash} y +90 Rep. ¡Sube por la escalera verde (E)!`, '#06d6a0');
        }
      }
    },

    update(dt, elapsed) {
      if (this.sewerEntrance) {
        this.sewerEntrance.visible = !(state.inMoon || state.inHell || U10.isInTunnel());
      }
      if (!U10.isInTunnel() || !this.cavernBuilt || !this.root) return;

      const eDt = (state.chronoTimer || 0) > 0 ? dt * 0.25 : dt;

      // Actualizar picos de roca con limpieza real U10.dispose3D()
      for (let i = this.rockPillars.length - 1; i >= 0; i--) {
        const rp = this.rockPillars[i];
        if (!rp.erupted) {
          rp.timer -= eDt;
          rp.warn.scale.setScalar(0.85 + Math.sin(elapsed * 22) * 0.16);
          if (rp.timer <= 0) {
            rp.erupted = true;
            rp.warn.visible = false;
            rp.mesh.position.y = 2.8;
            if (typeof audio !== 'undefined' && audio.playMoleDig) audio.playMoleDig();
            shakeTimer = 0.28;
            if (typeof spawnParticles === 'function') {
              spawnParticles(rp.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), 16, 0x8d5b3e, 7, 7, 0.6, 0.24);
            }
          }
        } else {
          rp.life -= eDt;
          if (!rp.hit && player.pos.distanceTo(rp.pos) < 2.6 && player.dashTimer <= 0 && typeof damagePlayer === 'function') {
            rp.hit = true;
            damagePlayer(22);
          }
          if (rp.life <= 0) {
            U10.dispose3D(rp.warn);
            U10.dispose3D(rp.mesh);
            this.rockPillars.splice(i, 1);
          }
        }
      }

      // IA de los 4 Hombres Topo
      this.moles.forEach(m => {
        if (!m.alive) return;
        if (m.tag && typeof camera !== 'undefined') m.tag.lookAt(camera.position);
        const dx = player.pos.x - m.pos.x;
        const dz = player.pos.z - m.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 26) {
          m.mesh.root.rotation.y = Math.atan2(dx, dz);
          if (d > 2.2) {
            m.pos.x += (dx / d) * 5.2 * eDt;
            m.pos.z += (dz / d) * 5.2 * eDt;
          }
          m.mesh.root.position.set(
            m.pos.x - TUNNEL_C.x,
            d > 2.2 ? Math.abs(Math.sin(elapsed * 10 + m.idx)) * 0.18 : 0,
            m.pos.z - TUNNEL_C.z
          );
          m.atkCD -= eDt;
          if (m.atkCD <= 0 && d < 2.8 && typeof damagePlayer === 'function') {
            m.atkCD = 1.4;
            damagePlayer(15);
          }
        }
      });

      // IA del Jefe EL REY TOPO
      const b = this.boss;
      if (!b.active || !b.group || (typeof cine !== 'undefined' && cine.active)) return;
      if (b.drillCone) b.drillCone.rotation.y += dt * 16;
      if (b.tag && typeof camera !== 'undefined') b.tag.lookAt(camera.position);

      const dx = player.pos.x - b.pos.x;
      const dz = player.pos.z - b.pos.z;
      const d = Math.hypot(dx, dz);

      if (b.burrowed) {
        b.burrowTimer -= eDt;
        const safeD = Math.max(0.5, d);
        b.pos.x += (dx / safeD) * 9.5 * eDt;
        b.pos.z += (dz / safeD) * 9.5 * eDt;
        b.group.position.set(b.pos.x - TUNNEL_C.x, -4.2, b.pos.z - TUNNEL_C.z);
        if (Math.random() < 0.4 && typeof spawnParticles === 'function') {
          spawnParticles(b.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 2, 0x8d5b3e, 3, 4, 0.4, 0.22);
        }
        if (b.burrowTimer <= 0) {
          b.burrowed = false;
          b.group.position.set(b.pos.x - TUNNEL_C.x, 0, b.pos.z - TUNNEL_C.z);
          if (typeof audio !== 'undefined' && audio.playMoleDig) audio.playMoleDig();
          shakeTimer = 0.45;
          if (typeof spawnParticles === 'function') {
            spawnParticles(b.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 24, 0xffb703, 9, 8, 0.7, 0.28);
          }
          if (d < 4.5 && player.dashTimer <= 0 && typeof damagePlayer === 'function') damagePlayer(26);
        }
        return;
      }

      b.group.rotation.y = Math.atan2(dx, dz);
      if (d > 3.2) {
        const spd = 5.4 + b.phase * 0.9;
        b.pos.x += (dx / d) * spd * eDt;
        b.pos.z += (dz / d) * spd * eDt;
      }
      b.group.position.set(
        b.pos.x - TUNNEL_C.x,
        Math.abs(Math.sin(elapsed * 7)) * 0.2,
        b.pos.z - TUNNEL_C.z
      );

      b.atkTimer -= eDt;
      if (b.atkTimer <= 0) {
        b.atkTimer = Math.max(1.0, 1.9 - b.phase * 0.25);
        if (d < 3.8 && typeof damagePlayer === 'function') {
          damagePlayer(22 + b.phase * 3);
        } else if (b.phase >= 2 && Math.random() < 0.42) {
          b.burrowed = true;
          b.burrowTimer = 2.1;
          b.group.position.y = -4.2;
          if (typeof audio !== 'undefined' && audio.playMoleDig) audio.playMoleDig();
          if (window.UIController && window.UIController.setBossTelegraph) {
            window.UIController.setBossTelegraph('⛏️ ¡Bajo tierra! Sigue corriendo hasta que emerja');
          }
          if (typeof showToast === 'function') showToast('⛏️ ¡EL REY TOPO SE EXCAVÓ BAJO TIERRA! ¡Corre sin parar!', '#ffb703');
        } else if (typeof spawnEnemyProjectile === 'function') {
          spawnEnemyProjectile(b.pos.clone().add(new THREE.Vector3(0, 2.2, 0)), 20, 0xffb703, 16, 0.45, 0);
        }
      }

      b.pillarCD -= eDt;
      if (b.pillarCD <= 0) {
        b.pillarCD = b.phase === 3 ? 2.4 : 4.2;
        this.spawnRockSpike(player.pos.x, player.pos.z, 0.85);
      }

      // Colisión de proyectiles del jugador con pool de main.js v8 si está disponible
      if (typeof projectiles !== 'undefined' && Array.isArray(projectiles)) {
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const pr = projectiles[i];
          if (!pr || !pr.mesh) continue;
          let hit = false;
          for (let mi = 0; mi < this.moles.length; mi++) {
            const m = this.moles[mi];
            if (m.alive && pr.mesh.position.distanceTo(m.pos.clone().add(new THREE.Vector3(0, 1.2, 0))) < 2.0) {
              this.damageMole(mi, pr.dmg);
              hit = true;
              break;
            }
          }
          if (!hit && !b.burrowed && pr.mesh.position.distanceTo(b.pos.clone().add(new THREE.Vector3(0, 2.0, 0))) < 3.0) {
            if (typeof addCombo === 'function') addCombo(44, '⛏️ IMPACTO TOPO');
            this.damageMoleKing(pr.dmg);
            hit = true;
          }
          if (hit) {
            if (typeof releaseProjectileMesh === 'function') releaseProjectileMesh(pr.mesh);
            else U10.dispose3D(pr.mesh);
            projectiles.splice(i, 1);
          }
        }
      }

      if (typeof qte !== 'undefined' && !qte.active && !b.burrowed) {
        qte.cooldown -= dt;
        if (qte.cooldown <= 0) {
          qte.cooldown = 5.2;
          if (typeof triggerQTE === 'function') triggerQTE(b);
        }
      }
    }
  };

  // ===============================================================================================
  // 4. HOOKS v8 PARA EL CENTRO Y TÚNEL TOPO (RESPETANDO FLAGS _u10* DE MAIN.JS v8)
  // ===============================================================================================
  U10.installHermosilloHooks = function () {
    // 1) Altura exacta de suelo en Plaza Zaragoza (0.22), Kiosko (1.42) y Túnel (0)
    if (typeof window.getFloorHeight === 'function' && !window.getFloorHeight._u10Hmo) {
      const _origFloor = window.getFloorHeight;
      window.getFloorHeight = function (x, z, curY) {
        if (U10.isInTunnel()) return 0;
        if (!state.inHell && !state.inMoon && z >= 183 && z <= 257 && x >= -46 && x <= 46) {
          if (Math.hypot(x - CENTRO_C.x, z - CENTRO_C.z) < 6.2) return 1.42;
          return 0.22;
        }
        return _origFloor(x, z, curY);
      };
      window.getFloorHeight._u10Hmo = true;
    }

    // 2) Deslizamiento suave en la caverna y acceso libre hacia Plaza Zaragoza sin cortar Plaza Dila
    if (typeof window.moveWithSlide === 'function' && !window.moveWithSlide._u10Hmo) {
      const _origSlide = window.moveWithSlide;
      window.moveWithSlide = function (pos, dx, dz, r = 0.48) {
        if (U10.isInTunnel()) {
          let nx = pos.x + dx;
          let nz = pos.z + dz;
          const dist = Math.hypot(nx - TUNNEL_C.x, nz - TUNNEL_C.z);
          if (dist > TUNNEL_WALK_RADIUS) {
            const ang = Math.atan2(nz - TUNNEL_C.z, nx - TUNNEL_C.x);
            nx = TUNNEL_C.x + Math.cos(ang) * TUNNEL_WALK_RADIUS;
            nz = TUNNEL_C.z + Math.sin(ang) * TUNNEL_WALK_RADIUS;
          }
          pos.x = nx;
          pos.z = nz;
          return;
        }

        if (!state.inHell && !state.inMoon && pos.z + dz > 164) {
          let nx = Math.max(-44, Math.min(44, pos.x + dx));
          let nz = Math.max(162, Math.min(256, pos.z + dz));
          // Topes frontales limpios frente a Catedral (Oeste) y Palacio (Este)
          if (nz > 205 && nz < 235 && nx < -30.5) nx = -30.5;
          if (nz > 202 && nz < 238 && nx > 31.5) nx = 31.5;
          pos.x = nx;
          pos.z = nz;
          return;
        }
        _origSlide(pos, dx, dz, r);
      };
      window.moveWithSlide._u10Hmo = true;
    }

    // 3) Zonas dinámicas y sincronización de flags
    if (typeof window.detectZone === 'function' && !window.detectZone._u10Hmo) {
      const _origZone = window.detectZone;
      window.detectZone = function (x, y, z) {
        if (U10.isInTunnel()) return '⛏️ Túnel de los Hombres Topo';
        if (!state.inHell && !state.inMoon && z > 172) {
          state.inCentro = true;
          return '🏛️ El Centro • Plaza Zaragoza y Catedral';
        }
        state.inCentro = false;
        return _origZone(x, y, z);
      };
      window.detectZone._u10Hmo = true;
    }

    // 4) Combate AoE, Target Activo y QTE (respeta flags _u10Hmo de main.js v8)
    if (typeof window.hitNearbyEnemiesAoE === 'function' && !window.hitNearbyEnemiesAoE._u10Hmo) {
      const _origAoE = window.hitNearbyEnemiesAoE;
      window.hitNearbyEnemiesAoE = function (center, radius, dmg, label) {
        let hits = _origAoE(center, radius, dmg, label);
        if (U10.isInTunnel()) {
          U10.moleTunnel.moles.forEach((m, i) => {
            if (m.alive && center.distanceTo(m.pos) < radius + 1.5) {
              U10.moleTunnel.damageMole(i, dmg);
              hits++;
            }
          });
          if (U10.moleTunnel.boss.active && !U10.moleTunnel.boss.burrowed && center.distanceTo(U10.moleTunnel.boss.pos) < radius + 2.8) {
            U10.moleTunnel.damageMoleKing(dmg);
            hits++;
          }
        }
        return hits;
      };
      window.hitNearbyEnemiesAoE._u10Hmo = true;
    }

    if (typeof window.getActiveCombatTarget === 'function' && !window.getActiveCombatTarget._u10Hmo) {
      const _origTgt = window.getActiveCombatTarget;
      window.getActiveCombatTarget = function () {
        if (U10.isInTunnel()) {
          const b = U10.moleTunnel.boss;
          if (b.active && !b.burrowed) {
            return { pos: b.pos, hit: d => U10.moleTunnel.damageMoleKing(d), name: 'El Rey Topo' };
          }
          const mole = U10.moleTunnel.moles.find(m => m.alive);
          if (mole) {
            return { pos: mole.pos, hit: d => U10.moleTunnel.damageMole(mole.idx, d), name: `Hombre Topo #${mole.idx + 1}` };
          }
        }
        return _origTgt();
      };
      window.getActiveCombatTarget._u10Hmo = true;
    }

    if (typeof window.resolveQTE === 'function' && !window.resolveQTE._u10Hmo) {
      const _origQTE = window.resolveQTE;
      window.resolveQTE = function (success) {
        const hitMole = typeof qte !== 'undefined' && qte.active && success && U10.isInTunnel() && U10.moleTunnel.boss.active;
        _origQTE(success);
        if (hitMole) {
          U10.moleTunnel.damageMoleKing(Math.round(165 * (typeof getDmgMult === 'function' ? getDmgMult() : 1)));
        }
      };
      window.resolveQTE._u10Hmo = true;
    }

    // 5) Kameja y Genkidama sin doble daño con audio.js v8
    if (window.V7 && window.V7.kameja && !window.V7.kameja._u10Hmo) {
      const _origKm = window.V7.kameja.applyDamage.bind(window.V7.kameja);
      window.V7.kameja.applyDamage = function () {
        U10.moleTunnel._bossHitInCast = false;
        const dmg = Math.round(780 * (typeof getDmgMult === 'function' ? getDmgMult() : 1));
        const so = window.V7.kameja.stateObj;

        if (U10.isInTunnel()) {
          U10.moleTunnel.moles.forEach((m, i) => {
            if (!m.alive) return;
            const hit = (so && window.V7.isTargetHitByBeam)
              ? window.V7.isTargetHitByBeam(so.origin || player.pos, so.dir, m.pos, 68, 6.2)
              : true;
            if (hit) U10.moleTunnel.damageMole(i, dmg);
          });
          const b = U10.moleTunnel.boss;
          if (b.active && b.burrowed) {
            const aimed = (so && window.V7.isTargetHitByBeam)
              ? window.V7.isTargetHitByBeam(so.origin || player.pos, so.dir, b.pos, 68, 7.6)
              : true;
            if (aimed) b.burrowed = false;
          }
        }

        _origKm();

        if (U10.isInTunnel() && U10.moleTunnel.boss.active && !window.AUDIO_V8_LOADED && !U10.moleTunnel._bossHitInCast) {
          U10.moleTunnel.damageMoleKing(dmg);
        }
      };
      window.V7.kameja._u10Hmo = true;
    }

    if (window.V7 && window.V7.genkidama && !window.V7.genkidama._u10Hmo) {
      const _origGk = window.V7.genkidama.applySupernovaDamage.bind(window.V7.genkidama);
      window.V7.genkidama.applySupernovaDamage = function () {
        U10.moleTunnel._bossHitInCast = false;
        const dmg = Math.round(1450 * (typeof getDmgMult === 'function' ? getDmgMult() : 1));
        const so = window.V7.genkidama.stateObj;
        const ip = (so && so.impactPos) ? so.impactPos : player.pos;

        if (U10.isInTunnel()) {
          U10.moleTunnel.moles.forEach((m, i) => {
            if (m.alive && m.pos.distanceTo(ip) <= 38) U10.moleTunnel.damageMole(i, dmg);
          });
          const b = U10.moleTunnel.boss;
          if (b.active && b.burrowed && b.pos.distanceTo(ip) <= 38) b.burrowed = false;
        }

        _origGk();

        if (U10.isInTunnel() && U10.moleTunnel.boss.active && !window.AUDIO_V8_LOADED && !U10.moleTunnel._bossHitInCast) {
          U10.moleTunnel.damageMoleKing(dmg);
        }
      };
      window.V7.genkidama._u10Hmo = true;
    }

    // 6) Minimapa subterráneo (solo si main.js v8 no lo envolvió ya)
    if (typeof window.drawMinimap === 'function' && !window.drawMinimap._u10Hmo) {
      const _origMap = window.drawMinimap;
      window.drawMinimap = function () {
        if (U10.isInTunnel() && typeof mCanvas !== 'undefined' && typeof mCtx !== 'undefined') {
          const w = mCanvas.width, h = mCanvas.height;
          mCtx.fillStyle = '#18100a';
          mCtx.fillRect(0, 0, w, h);
          const tx = wx => ((wx - (TUNNEL_C.x - 48)) / 96) * w;
          const tz = wz => ((wz - (TUNNEL_C.z - 48)) / 96) * h;

          mCtx.fillStyle = '#332014';
          mCtx.beginPath(); mCtx.arc(w / 2, h / 2, Math.min(w, h) * 0.45, 0, Math.PI * 2); mCtx.fill();

          mCtx.fillStyle = '#06d6a0';
          mCtx.beginPath(); mCtx.arc(tx(TUNNEL_C.x), tz(TUNNEL_C.z + 28), 5, 0, Math.PI * 2); mCtx.fill();

          U10.moleTunnel.moles.forEach(m => {
            if (!m.alive) return;
            mCtx.fillStyle = '#ffb703';
            mCtx.beginPath(); mCtx.arc(tx(m.pos.x), tz(m.pos.z), 4, 0, Math.PI * 2); mCtx.fill();
          });
          if (U10.moleTunnel.boss.active) {
            mCtx.fillStyle = '#ff003c';
            mCtx.beginPath(); mCtx.arc(tx(U10.moleTunnel.boss.pos.x), tz(U10.moleTunnel.boss.pos.z), 6.5, 0, Math.PI * 2); mCtx.fill();
          }

          mCtx.save();
          mCtx.translate(tx(player.pos.x), tz(player.pos.z));
          mCtx.rotate(-player.rotY + Math.PI);
          mCtx.fillStyle = '#ffd166';
          mCtx.beginPath(); mCtx.moveTo(0, -7); mCtx.lineTo(5, 5); mCtx.lineTo(0, 2.5); mCtx.lineTo(-5, 5); mCtx.closePath(); mCtx.fill();
          mCtx.restore();
          return;
        }
        return _origMap();
      };
      window.drawMinimap._u10Hmo = true;
    }

    // 7) Limpiar Rey Topo y picos de roca en resetAllBossesSafely()
    if (typeof window.resetAllBossesSafely === 'function' && !window.resetAllBossesSafely._u10MoleReset) {
      const _origReset = window.resetAllBossesSafely;
      window.resetAllBossesSafely = function () {
        if (U10.moleTunnel) U10.moleTunnel.resetBoss();
        return _origReset();
      };
      window.resetAllBossesSafely._u10MoleReset = true;
    }
  };

  U10.modules.part4 = {
    init() {
      U10.installHermosilloAudio();
      U10.centro.build();
      U10.moleTunnel.buildSewerEntrance();
      U10.installHermosilloHooks();
      U10.log('hermosillo', 'El Centro (Plaza Zaragoza + Catedral) y acceso al Túnel Topo listos (caverna lazy build).');
    },
    update(dt, elapsed) {
      U10.centro.update(dt, elapsed);
      U10.moleTunnel.update(dt, elapsed);
    }
  };
})();
// ==================== FIN DE PARTE 4 DE 7 DE JS/MEJORAS_Y_PULIMIENTO.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MEJORAS_Y_PULIMIENTO.JS (EDICIÓN UNIFICADA v8)
// PARTE 5 DE 7: MINIJUEGOS PRO AAA (TRIPLES SIN setTimeout, SKATE RINGS, HACKEO CON LIMPIEZA DE
//               TIMERS, VOLEIBOL 2v2) Y TIENDA ALINEADA CON SHOP_CATALOG v8 (SIN PISAR openShop)
// =================================================================================================

(function initUltimatePart5() {
  'use strict';

  const U10 = (window.U10 = window.U10 || {});
  if (U10._part5Loaded) return;
  U10._part5Loaded = true;

  // ===============================================================================================
  // 1. AUDIO PARA MINIJUEGOS PRO (USANDO BUSES DE AUDIO.JS v8)
  // ===============================================================================================
  U10.installMinigameAudio = function () {
    if (typeof audio === 'undefined' || !audio || audio._u10MiniReady) return;
    audio._u10MiniReady = true;

    if (typeof audio.playSwish !== 'function') {
      audio.playSwish = function () {
        this.tone(540, 880, 0.12, 'sine', 0.07, 0, 'sfx');
        this.tone(920, 1280, 0.14, 'triangle', 0.055, 0.05, 'sfx');
      };
    }

    if (typeof audio.playHackNode !== 'function') {
      audio.playHackNode = function (step = 0) {
        const f = 440 * Math.pow(1.12, step);
        this.tone(f, f * 1.05, 0.09, 'square', 0.05, 0, 'sfx');
      };
    }

    if (typeof audio.playHackSuccess !== 'function') {
      audio.playHackSuccess = function () {
        [523.2, 659.2, 784, 1046.5, 1318.5].forEach((f, i) => {
          this.tone(f, f, 0.16, 'triangle', 0.07, i * 0.055, 'sfx', { priority: true });
        });
      };
    }

    if (typeof audio.playVolleyPoint !== 'function') {
      audio.playVolleyPoint = function (ours = true) {
        if (ours) {
          this.tone(587.3, 880, 0.16, 'triangle', 0.08, 0, 'sfx');
          this.tone(880, 1174.6, 0.22, 'sine', 0.07, 0.08, 'sfx');
        } else {
          this.tone(320, 190, 0.24, 'sawtooth', 0.065, 0, 'sfx');
        }
      };
    }
  };

  // Helper para abortar minijuegos de campus si el jugador entra al auto o a otra dimensión
  function isOutsideCampusActivity() {
    if (typeof state === 'undefined' || !state.started) return true;
    return Boolean(state.inCar || state.inHell || state.inMoon || U10.isInTunnel());
  }

  // ===============================================================================================
  // 2. MÓDULO DE MINIJUEGOS PRO AAA (U10.minigames)
  // ===============================================================================================
  U10.minigames = {
    built: false,
    bannerEl: null,
    _tags: [],

    ensureBanner() {
      if (this.bannerEl) return this.bannerEl;
      const container = document.getElementById('game-container') || document.body;
      const existing = document.getElementById('u10-minigame-hud');
      if (existing) {
        this.bannerEl = existing;
        return existing;
      }
      const el = document.createElement('div');
      el.id = 'u10-minigame-hud';
      Object.assign(el.style, {
        position: 'absolute',
        top: '62px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: '36',
        display: 'none',
        flexDirection: 'column',
        gap: '4px',
        minWidth: 'min(92vw, 300px)',
        maxWidth: 'min(92vw, 460px)',
        padding: '9px 16px',
        borderRadius: '15px',
        background: 'linear-gradient(180deg, rgba(22,18,38,0.95), rgba(12,10,22,0.97))',
        border: '2px solid #ffd166',
        boxShadow: '0 10px 28px rgba(0,0,0,0.65)',
        fontFamily: "'Nunito', sans-serif",
        color: '#fff',
        pointerEvents: 'none'
      });
      el.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;font-family:'Fredoka',sans-serif;font-size:0.86rem;color:#ffd166;gap:12px;">
          <span id="u10-mg-title">🏆 MINIJUEGO</span>
          <span id="u10-mg-timer" style="font-family:'JetBrains Mono',monospace;">45.0s</span>
        </div>
        <div id="u10-mg-desc" style="font-size:0.74rem;color:#e2e8f0;font-weight:800;">...</div>
      `;
      container.appendChild(el);
      this.bannerEl = el;
      return el;
    },

    showBanner(title, timerTxt, desc, borderHex = '#ffd166') {
      const b = this.ensureBanner();
      b.style.display = 'flex';
      b.style.borderColor = borderHex;
      const tEl = document.getElementById('u10-mg-title');
      const tmEl = document.getElementById('u10-mg-timer');
      const dEl = document.getElementById('u10-mg-desc');
      if (tEl) tEl.textContent = title;
      if (tmEl) tmEl.textContent = timerTxt;
      if (dEl) dEl.textContent = desc;
    },

    hideBanner() {
      if (this.bannerEl) this.bannerEl.style.display = 'none';
    },

    // ---------------------------------------------------------------------------------------------
    // 2.1 MINIJUEGO A: TORNEO DE TRIPLES CONTRARRELOJ (EVALUADO EN update(), SIN setTimeout)
    // ---------------------------------------------------------------------------------------------
    hoopsBlitz: {
      active: false,
      timer: 45,
      score: 0,
      streak: 0,
      bonusRing: null,
      bonusPos: new THREE.Vector3(-51, 0, 24),
      _pendingShots: [],
      _lastScoredBall: null,

      start() {
        if (this.active) return;
        if (U10.minigames.skateRings.active) U10.minigames.skateRings.stop(true);
        if (state.inCar && typeof exitCar === 'function') exitCar();
        if (state.inHell && typeof exitHell === 'function') exitHell();
        if (state.inMoon && U10.moon && typeof U10.moon.exitMoon === 'function') U10.moon.exitMoon();
        if (U10.isInTunnel() && U10.moleTunnel && typeof U10.moleTunnel.exitTunnel === 'function') U10.moleTunnel.exitTunnel();

        this.active = true;
        this.timer = 45.0;
        this.score = 0;
        this.streak = 0;
        this._pendingShots = [];
        this._lastScoredBall = (typeof activeBall !== 'undefined') ? activeBall : null;
        if (typeof player !== 'undefined' && player.pos) player.pos.set(-51, 0, 24);
        this.moveBonusSpot();
        if (typeof audio !== 'undefined' && audio.setMode) audio.setMode('boss');
        if (typeof showToast === 'function') {
          showToast('🏀🔥 ¡TORNEO DE TRIPLES (45s)! Tira en los aros (E) o párate en el círculo dorado para puntos x2.', '#ff9f1c');
        }
      },

      stop(aborted = false) {
        this.active = false;
        this._pendingShots = [];
        this._lastScoredBall = null;
        if (this.bonusRing) this.bonusRing.visible = false;
        if (!U10.minigames.skateRings.active) U10.minigames.hideBanner();
        if (aborted && typeof audio !== 'undefined' && audio.setMode) audio.setMode('chill');
      },

      moveBonusSpot() {
        const spots = [
          new THREE.Vector3(-60, 0.14, 17),
          new THREE.Vector3(-60, 0.14, 31),
          new THREE.Vector3(-42, 0.14, 17),
          new THREE.Vector3(-42, 0.14, 31)
        ];
        this.bonusPos.copy(spots[Math.floor(Math.random() * spots.length)]);
        if (!this.bonusRing && typeof scene !== 'undefined') {
          this.bonusRing = new THREE.Mesh(
            new THREE.RingGeometry(1.1, 1.85, 24),
            new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
          );
          this.bonusRing.rotation.x = -Math.PI / 2;
          scene.add(this.bonusRing);
        }
        if (this.bonusRing) {
          this.bonusRing.visible = true;
          this.bonusRing.position.copy(this.bonusPos);
        }
      },

      // Registra un lanzamiento desde launchBasketball() para evaluarlo por frames (sin setTimeout)
      registerShot(ballRef) {
        if (!this.active || !ballRef) return;
        const inBonusZone = typeof player !== 'undefined' && player.pos && player.pos.distanceTo(this.bonusPos) < 4.5;
        this._pendingShots.push({
          ball: ballRef,
          scored: Boolean(ballRef.scored),
          inBonusZone,
          elapsed: 0,
          awarded: false
        });
      },

      onBasketScored(inBonusOverride = null) {
        if (!this.active) return;
        this.streak++;
        const inBonusZone = typeof inBonusOverride === 'boolean'
          ? inBonusOverride
          : (typeof player !== 'undefined' && player.pos && player.pos.distanceTo(this.bonusPos) < 4.5);
        const pts = (inBonusZone ? 4 : 2) + Math.min(3, Math.floor(this.streak / 2));
        this.score += pts;
        if (typeof audio !== 'undefined' && audio.playSwish) audio.playSwish();
        if (typeof spawnFloatingNum === 'function' && typeof player !== 'undefined' && player.pos) {
          spawnFloatingNum(
            player.pos.clone().add(new THREE.Vector3(0, 2.8, 0)),
            `🏀 +${pts} PTS (Racha x${this.streak})`,
            '#ffd166'
          );
        }
        this.moveBonusSpot();
      },

      _evaluateShots(dt) {
        const curBall = (typeof activeBall !== 'undefined') ? activeBall : null;

        // Evaluar tiros pendientes registrados en launchBasketball
        for (let i = this._pendingShots.length - 1; i >= 0; i--) {
          const shot = this._pendingShots[i];
          shot.elapsed += dt;
          const sameBall = Boolean(curBall && curBall === shot.ball);
          if (sameBall && curBall.scored) shot.scored = true;
          if (!sameBall && shot.ball && shot.ball.scored) shot.scored = true;

          const readyToScore = shot.scored && (shot.elapsed >= 0.68 || !sameBall);
          if (readyToScore && !shot.awarded) {
            shot.awarded = true;
            this._lastScoredBall = shot.ball;
            this.onBasketScored(shot.inBonusZone);
            this._pendingShots.splice(i, 1);
            continue;
          }

          // Descartar si el balón falló y ya se limpió o excedió el tiempo de vuelo
          if ((!sameBall && !shot.scored) || shot.elapsed > 3.2) {
            if (!shot.scored && shot.elapsed > 0.4 && this.streak > 0) this.streak = 0;
            this._pendingShots.splice(i, 1);
          }
        }

        // Respaldo por si activeBall se marcó como anotado fuera del hook directo
        if (curBall && curBall.scored && curBall !== this._lastScoredBall) {
          const alreadyTracked = this._pendingShots.some(s => s.ball === curBall);
          if (!alreadyTracked) {
            this.registerShot(curBall);
          }
        }
      },

      update(dt, elapsed) {
        if (!this.active) return;
        if (isOutsideCampusActivity()) {
          this.stop(true);
          if (typeof showToast === 'function') showToast('🏀 Torneo de Triples cancelado al salir de la cancha.', '#94a3b8');
          return;
        }

        this.timer -= dt;
        this._evaluateShots(dt);

        if (this.bonusRing && this.bonusRing.visible) {
          this.bonusRing.scale.setScalar(0.92 + Math.sin(elapsed * 8) * 0.14);
        }

        U10.minigames.showBanner(
          '🏀 TORNEO DE TRIPLES 011',
          `${Math.max(0, this.timer).toFixed(1)}s`,
          `Puntos: ${this.score} • Racha: x${this.streak} • Récord: ${state.hoopsBlitzBest || 0}`,
          '#ff9f1c'
        );

        if (this.timer <= 0) {
          const finalScore = this.score;
          this.stop(false);
          if (typeof audio !== 'undefined' && audio.setMode) audio.setMode('chill');

          if (finalScore > (state.hoopsBlitzBest || 0)) {
            state.hoopsBlitzBest = finalScore;
          }
          const cash = Math.round((60 + finalScore * 14) * U10.talents.getMoneyMultiplier());
          state.money += cash;
          state.rep += Math.max(8, Math.floor(finalScore * 1.5));
          U10.stats.data.totalMoneyEarned += cash;
          if (typeof gainXP === 'function') gainXP(40 + finalScore * 6);
          if (typeof updateHUD === 'function') updateHUD();
          if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
          if (typeof showToast === 'function') {
            showToast(`🏀🏆 ¡FIN DEL TORNEO DE TRIPLES! Hiciste ${finalScore} pts • +$${cash}`, '#ffd166');
          }
        }
      }
    },

    // ---------------------------------------------------------------------------------------------
    // 2.2 MINIJUEGO B: CIRCUITO AÉREO DEL SKATEPARK 011 (10 AROS SOBRE RAMPAS)
    // ---------------------------------------------------------------------------------------------
    skateRings: {
      active: false,
      timer: 50,
      idx: 0,
      ringMesh: null,
      coords: [
        new THREE.Vector3(-76, 1.5, -31),
        new THREE.Vector3(-76, 3.6, -34),
        new THREE.Vector3(-75, 2.6, -20),
        new THREE.Vector3(-76, 1.5, -9),
        new THREE.Vector3(-76, 3.6, -6),
        new THREE.Vector3(-86, 2.8, -20),
        new THREE.Vector3(-68.5, 2.2, -20),
        new THREE.Vector3(-75, 2.8, -20),
        new THREE.Vector3(-76, 3.8, -33),
        new THREE.Vector3(-76, 3.8, -7)
      ],

      start() {
        if (this.active) return;
        if (U10.minigames.hoopsBlitz.active) U10.minigames.hoopsBlitz.stop(true);
        if (state.inCar && typeof exitCar === 'function') exitCar();
        if (state.inHell && typeof exitHell === 'function') exitHell();
        if (state.inMoon && U10.moon && typeof U10.moon.exitMoon === 'function') U10.moon.exitMoon();
        if (U10.isInTunnel() && U10.moleTunnel && typeof U10.moleTunnel.exitTunnel === 'function') U10.moleTunnel.exitTunnel();

        if (!state.skateboardOwned) {
          state.skateboardOwned = true;
          if (typeof showToast === 'function') showToast('🛹 ¡Mati te prestó una Patineta Pro para el Circuito Aéreo!', '#00f5d4');
        }
        if (!state.skateboardOn && typeof toggleSkateboard === 'function') toggleSkateboard();

        this.active = true;
        this.timer = 50.0;
        this.idx = 0;
        if (typeof player !== 'undefined' && player.pos) player.pos.set(-76, 0.2, -20);

        if (!this.ringMesh && typeof scene !== 'undefined') {
          this.ringMesh = new THREE.Mesh(
            new THREE.TorusGeometry(2.2, 0.24, 10, 26),
            new THREE.MeshBasicMaterial({ color: 0x00f5d4 })
          );
          scene.add(this.ringMesh);
        }
        if (this.ringMesh) {
          this.ringMesh.visible = true;
          this.ringMesh.position.copy(this.coords[0]);
        }
        if (typeof audio !== 'undefined' && audio.setMode) audio.setMode('boss');
        if (typeof showToast === 'function') {
          showToast('🛹🔥 ¡CIRCUITO AÉREO SKATEPARK (10 AROS)! Usa las rampas y salta con Espacio.', '#00f5d4');
        }
      },

      stop(aborted = false) {
        this.active = false;
        if (this.ringMesh) this.ringMesh.visible = false;
        if (!U10.minigames.hoopsBlitz.active) U10.minigames.hideBanner();
        if (aborted && typeof audio !== 'undefined' && audio.setMode) audio.setMode('chill');
      },

      update(dt) {
        if (!this.active) return;
        if (isOutsideCampusActivity()) {
          this.stop(true);
          if (typeof showToast === 'function') showToast('🛹 Circuito Aéreo cancelado al salir del Skatepark.', '#94a3b8');
          return;
        }

        this.timer -= dt;
        if (this.ringMesh) {
          this.ringMesh.rotation.y += dt * 3.4;
          const target = this.coords[this.idx];
          U10.minigames.showBanner(
            '🛹 CIRCUITO AÉREO SKATEPARK 011',
            `${Math.max(0, this.timer).toFixed(1)}s`,
            `Aros cruzados: ${this.idx} / ${this.coords.length} • Récord: ${state.skateRingBest || 0}s`,
            '#00f5d4'
          );

          if (target && typeof player !== 'undefined' && player.pos && player.pos.distanceTo(target) < 3.4) {
            this.idx++;
            this.timer = Math.min(55, this.timer + 2.5);
            if (typeof audio !== 'undefined' && audio.playCheckpoint) audio.playCheckpoint();
            if (typeof spawnParticles === 'function') {
              spawnParticles(target.clone(), 16, 0x00f5d4, 6, 4, 0.55, 0.2);
            }
            if (this.idx >= this.coords.length) {
              const timeLeft = Math.round(this.timer);
              this.stop(false);
              if (typeof audio !== 'undefined' && audio.setMode) audio.setMode('chill');
              if (timeLeft > (state.skateRingBest || 0)) state.skateRingBest = timeLeft;

              const cash = Math.round(340 * U10.talents.getMoneyMultiplier());
              state.money += cash;
              state.rep += 32;
              U10.stats.data.totalMoneyEarned += cash;
              if (typeof gainXP === 'function') gainXP(145);
              if (typeof updateHUD === 'function') updateHUD();
              if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
              if (typeof showToast === 'function') showToast(`🛹🏆 ¡CIRCUITO AÉREO COMPLETADO! +$${cash} y +32 Rep`, '#00f5d4');
              return;
            }
            this.ringMesh.position.copy(this.coords[this.idx]);
          }
        }

        if (this.timer <= 0) {
          this.stop(false);
          if (typeof audio !== 'undefined' && audio.setMode) audio.setMode('chill');
          if (typeof showToast === 'function') showToast('⏱️ Se acabó el tiempo del Circuito Aéreo del Skatepark.', '#ef476f');
        }
      }
    },

    // ---------------------------------------------------------------------------------------------
    // 2.3 MINIJUEGO C: HACKEO DE SERVIDORES (CON GESTIÓN LIMPIA DE TIMERS Y SOPORTE ESCAPE)
    // ---------------------------------------------------------------------------------------------
    serverHack: {
      modal: null,
      open: false,
      sequence: [],
      userStep: 0,
      round: 1,
      lockedInput: false,
      _timers: [],
      _escBound: false,

      _schedule(fn, ms) {
        const id = setTimeout(() => {
          const i = this._timers.indexOf(id);
          if (i >= 0) this._timers.splice(i, 1);
          fn();
        }, ms);
        this._timers.push(id);
        return id;
      },

      _clearTimers() {
        for (let i = 0; i < this._timers.length; i++) {
          clearTimeout(this._timers[i]);
        }
        this._timers = [];
      },

      _resetAllNodeStyles() {
        if (!this.modal) return;
        this.modal.querySelectorAll('.u10-hack-node').forEach(btn => {
          btn.style.background = 'rgba(255,255,255,0.06)';
          btn.style.color = '#4cc9f0';
          btn.style.transform = 'scale(1)';
          btn.style.boxShadow = 'none';
        });
      },

      ensureModal() {
        if (this.modal) return;
        const container = document.getElementById('game-container') || document.body;
        const ov = document.createElement('div');
        ov.id = 'u10-hack-modal';
        ov.className = 'modal-overlay';
        ov.setAttribute('role', 'dialog');
        ov.setAttribute('aria-modal', 'true');
        ov.setAttribute('aria-labelledby', 'u10-hack-title');
        ov.innerHTML = `
          <div class="modal-box" style="max-width:480px;text-align:center;border-color:#00f5ff;">
            <h3 id="u10-hack-title" style="color:#00f5ff;">💻 Terminal de Cómputo CBTIS 011 — Hackeo de Nodos</h3>
            <p id="u10-hack-status" style="font-size:0.78rem;color:#cbd5e1;margin-bottom:12px;">
              Memoriza la secuencia luminosa de los 9 nodos y repítela para desbloquear la bóveda digital.
            </p>
            <div id="u10-hack-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;max-width:290px;margin:0 auto 14px;">
              ${Array.from({ length: 9 }, (_, i) => `
                <button type="button" class="u10-hack-node" data-hnode="${i}" style="height:74px;border-radius:14px;border:2px solid rgba(76,201,240,0.45);background:rgba(255,255,255,0.06);font-family:'JetBrains Mono',monospace;font-size:1.1rem;font-weight:900;color:#4cc9f0;cursor:pointer;transition:all 0.14s ease;">
                  0${i + 1}
                </button>
              `).join('')}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <span id="u10-hack-round" style="font-size:0.74rem;color:#ffd166;font-weight:900;">Nivel de Firewall: 1 / 3</span>
              <button type="button" class="choice-btn accent" id="u10-hack-close">Desconectar</button>
            </div>
          </div>
        `;
        container.appendChild(ov);
        this.modal = ov;

        ov.addEventListener('click', (e) => {
          if (e.target === ov) this.close();
        });
        const closeBtn = document.getElementById('u10-hack-close');
        if (closeBtn) closeBtn.onclick = () => this.close();
        ov.querySelectorAll('.u10-hack-node').forEach(btn => {
          btn.onclick = () => this.onNodeClick(parseInt(btn.dataset.hnode, 10));
        });

        if (!this._escBound) {
          this._escBound = true;
          window.addEventListener('keydown', (e) => {
            if (e.code === 'Escape' && this.open) this.close();
          });
        }
      },

      launch() {
        this.ensureModal();
        this._clearTimers();
        this._resetAllNodeStyles();
        this.open = true;
        this.round = 1;
        this.sequence = [];

        if (window.UIController && typeof window.UIController.openModal === 'function') {
          window.UIController.openModal('u10-hack-modal');
        } else {
          this.modal.classList.add('open');
          document.body.classList.add('modal-open');
        }
        this.nextRound();
      },

      close() {
        this._clearTimers();
        this.open = false;
        this.lockedInput = false;
        this._resetAllNodeStyles();
        if (this.modal) {
          if (window.UIController && typeof window.UIController.closeModal === 'function') {
            window.UIController.closeModal('u10-hack-modal');
          } else {
            this.modal.classList.remove('open');
            document.body.classList.remove('modal-open');
          }
        }
      },

      flashNode(idx, color = '#00f5ff', ms = 340) {
        if (!this.modal || !this.open) return;
        const btn = this.modal.querySelector(`[data-hnode="${idx}"]`);
        if (!btn) return;
        btn.style.background = color;
        btn.style.color = '#13111c';
        btn.style.transform = 'scale(1.07)';
        btn.style.boxShadow = `0 0 22px ${color}`;
        this._schedule(() => {
          if (!this.open) return;
          btn.style.background = 'rgba(255,255,255,0.06)';
          btn.style.color = '#4cc9f0';
          btn.style.transform = 'scale(1)';
          btn.style.boxShadow = 'none';
        }, ms);
      },

      nextRound() {
        this._clearTimers();
        this._resetAllNodeStyles();
        this.lockedInput = true;
        this.userStep = 0;
        const len = 2 + this.round;
        this.sequence = Array.from({ length: len }, () => Math.floor(Math.random() * 9));

        const rEl = document.getElementById('u10-hack-round');
        const sEl = document.getElementById('u10-hack-status');
        if (rEl) rEl.textContent = `Nivel de Firewall: ${this.round} / 3`;
        if (sEl) sEl.textContent = '👀 Observa atentamente la secuencia del servidor...';

        this.sequence.forEach((nodeIdx, step) => {
          this._schedule(() => {
            if (!this.open) return;
            this.flashNode(nodeIdx, '#ffd166', 360);
            if (typeof audio !== 'undefined' && audio.playHackNode) audio.playHackNode(step);
            if (step === this.sequence.length - 1) {
              this._schedule(() => {
                if (!this.open) return;
                this.lockedInput = false;
                if (sEl) sEl.textContent = '⚡ ¡Tu turno! Repite la secuencia en orden.';
              }, 420);
            }
          }, 550 + step * 520);
        });
      },

      onNodeClick(idx) {
        if (!this.open || this.lockedInput) return;
        const expected = this.sequence[this.userStep];
        if (idx === expected) {
          this.flashNode(idx, '#06d6a0', 220);
          if (typeof audio !== 'undefined' && audio.playHackNode) audio.playHackNode(this.userStep);
          this.userStep++;
          if (this.userStep >= this.sequence.length) {
            if (this.round >= 3) {
              this.close();
              state.hackTerminalWins = (state.hackTerminalWins || 0) + 1;
              const cash = Math.round(240 * U10.talents.getMoneyMultiplier());
              state.money += cash;
              state.rep += 26;
              state.shield = Math.min(100, state.shield + 45);
              U10.stats.data.totalMoneyEarned += cash;
              if (typeof gainXP === 'function') gainXP(110);
              if (typeof audio !== 'undefined' && audio.playHackSuccess) audio.playHackSuccess();
              if (typeof updateHUD === 'function') updateHUD();
              if (typeof showToast === 'function') {
                showToast(`💻🏆 ¡FIREWALL HACKEADO! +$${cash}, +26 Rep y +45 Escudo`, '#00f5ff');
              }
            } else {
              this.round++;
              this.lockedInput = true;
              this._schedule(() => { if (this.open) this.nextRound(); }, 320);
            }
          }
        } else {
          this.flashNode(idx, '#ef476f', 360);
          if (typeof audio !== 'undefined' && audio.playWrong) audio.playWrong();
          const sEl = document.getElementById('u10-hack-status');
          if (sEl) sEl.textContent = '❌ ¡Acceso denegado! Reiniciando secuencia...';
          this.lockedInput = true;
          this._schedule(() => { if (this.open) this.nextRound(); }, 950);
        }
      }
    },

    // ---------------------------------------------------------------------------------------------
    // 2.4 MINIJUEGO D: TORNEO DE VOLEIBOL 2v2 CONECTADO A #volley-scoreboard
    // ---------------------------------------------------------------------------------------------
    volleyPro: {
      active: false,
      rivalTimer: 5.5,
      _spikeCD: 0,

      startMatch() {
        this.active = true;
        this._spikeCD = 0;
        state.volleyMatchScoreA = 0;
        state.volleyMatchScoreB = 0;
        this.rivalTimer = 5.5;
        this.syncScoreboard();
        if (typeof showToast === 'function') {
          showToast('🏐🔥 ¡PARTIDO OFICIAL 2v2 A 7 PUNTOS! Presiona E junto a la red para rematar y anotar.', '#ffd166');
        }
      },

      stopMatch() {
        this.active = false;
        this.syncScoreboard();
      },

      syncScoreboard() {
        const sb = document.getElementById('volley-scoreboard');
        if (sb) sb.classList.toggle('active', this.active);
        const sa = document.getElementById('volley-score-a');
        const sbEl = document.getElementById('volley-score-b');
        if (sa) sa.textContent = String(state.volleyMatchScoreA || 0);
        if (sbEl) sbEl.textContent = String(state.volleyMatchScoreB || 0);
      },

      onPlayerSpike() {
        if (!this.active || this._spikeCD > 0) return;
        this._spikeCD = 0.85;
        state.volleyMatchScoreA++;
        this.rivalTimer = 5.8;
        if (typeof audio !== 'undefined' && audio.playVolleyPoint) audio.playVolleyPoint(true);
        this.syncScoreboard();

        if (state.volleyMatchScoreA >= 7) {
          const oppScore = state.volleyMatchScoreB;
          this.stopMatch();
          state.volleyMatchesWon = (state.volleyMatchesWon || 0) + 1;
          const cash = Math.round(220 * U10.talents.getMoneyMultiplier());
          state.money += cash;
          state.rep += 25;
          U10.stats.data.totalMoneyEarned += cash;
          if (typeof gainXP === 'function') gainXP(100);
          if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
          if (typeof updateHUD === 'function') updateHUD();
          if (typeof showToast === 'function') {
            showToast(`🏐🏆 ¡GANASTE EL TORNEO DE VOLEIBOL 7-${oppScore}! +$${cash} y +25 Rep`, '#06d6a0');
          }
        }
      },

      update(dt) {
        if (this._spikeCD > 0) this._spikeCD = Math.max(0, this._spikeCD - dt);
        if (!this.active) return;

        if (isOutsideCampusActivity() ||
            (typeof volleyState !== 'undefined' && volleyState && volleyState.center &&
             typeof player !== 'undefined' && player.pos && player.pos.distanceTo(volleyState.center) > 22)) {
          this.stopMatch();
          return;
        }

        this.rivalTimer -= dt;
        if (this.rivalTimer <= 0) {
          this.rivalTimer = 5.4;
          state.volleyMatchScoreB++;
          if (typeof audio !== 'undefined' && audio.playVolleyPoint) audio.playVolleyPoint(false);
          this.syncScoreboard();
          if (state.volleyMatchScoreB >= 7) {
            this.stopMatch();
            if (typeof showToast === 'function') {
              showToast('🏐 Shimuur y Mateo ganaron el set a 7 puntos. ¡Vuelve a retarlos!', '#ef476f');
            }
          }
        }
      }
    },

    // ---------------------------------------------------------------------------------------------
    // 2.5 PUNTOS INTERACTIVOS Y HOOKS LIMPIOS
    // ---------------------------------------------------------------------------------------------
    installPropsAndHooks() {
      if (this.built || typeof scene === 'undefined') return;
      this.built = true;

      // 1) Mesa de inscripción Torneo de Triples en Canchas
      const bSpot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.0, 0.25, 16),
        new THREE.MeshBasicMaterial({ color: 0xff9f1c })
      );
      bSpot.position.set(-51, 0.13, 12);
      scene.add(bSpot);
      const bTag = (typeof makeTag === 'function') ? makeTag(bSpot, 'Torneo Triples (E)', '🏀') : null;
      if (bTag) { bTag.position.y = 1.8; this._tags.push(bTag); }

      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Torneo de Triples 011',
          role: 'Canchas de Básquetbol • Contrarreloj 45s',
          tag: bTag,
          pos: new THREE.Vector3(-51, 0, 12),
          getDialogue: () => ({
            text: `🏀 ¡Torneo Relámpago de Triples del CBTIS 011!\nRécord actual: ${state.hoopsBlitzBest || 0} pts. Tira en cualquiera de las canchas (E) durante 45 segundos y busca el círculo dorado x2.`,
            choices: [
              { label: '🏀🔥 ¡Iniciar Torneo de Triples (45s)!', action: () => this.hoopsBlitz.start() },
              { label: 'Luego tiro', close: true }
            ]
          })
        });
      }

      // 2) Rampa de salida Circuito Aéreo en el Skatepark
      const sSpot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 1.0, 0.25, 16),
        new THREE.MeshBasicMaterial({ color: 0x00f5d4 })
      );
      sSpot.position.set(-68, 0.13, -20);
      scene.add(sSpot);
      const sTag = (typeof makeTag === 'function') ? makeTag(sSpot, 'Circuito Aéreo Skate (E)', '🛹') : null;
      if (sTag) { sTag.position.y = 1.8; this._tags.push(sTag); }

      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Circuito Aéreo Skatepark 011',
          role: 'Skatepark Oeste • 10 Aros Flotantes',
          tag: sTag,
          pos: new THREE.Vector3(-68, 0, -20),
          getDialogue: () => ({
            text: '🛹 ¡Desafío Aéreo del Skatepark! Cruza los 10 aros flotantes usando las rampas antes de que se agote el reloj.',
            choices: [
              { label: '🛹⚡ ¡Arrancar Circuito Aéreo (10 Aros)!', action: () => this.skateRings.start() },
              { label: 'Más tarde', close: true }
            ]
          })
        });
      }

      // 3) Terminal de Hackeo dentro de Biblioteca y Cómputo
      const hTerm = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 1.25, 0.8),
        new THREE.MeshBasicMaterial({ color: 0x00f5ff })
      );
      hTerm.position.set(60, 0.78, 10);
      scene.add(hTerm);
      const hTag = (typeof makeTag === 'function') ? makeTag(hTerm, 'Hackear Servidor (E)', '💻') : null;
      if (hTag) { hTag.position.y = 1.9; this._tags.push(hTag); }

      if (typeof registerInteractiveProp === 'function') {
        registerInteractiveProp({
          name: 'Servidor Central de Cómputo',
          role: 'Biblioteca y Cómputo • Hackeo de Nodos',
          tag: hTag,
          pos: new THREE.Vector3(60, 0.16, 10),
          getDialogue: () => ({
            text: '💻 Terminal conectada al servidor escolar. Descifra 3 niveles de firewall para obtener $240 y +45 Escudo.',
            choices: [
              { label: '💻⚡ ¡Iniciar Hackeo de Servidor!', action: () => this.serverHack.launch() },
              { label: 'Salir de la terminal', close: true }
            ]
          })
        });
      }

      // 4) Hook en launchBasketball SIN setTimeout: registra el balón activo para evaluarlo en update()
      if (typeof window.launchBasketball === 'function' && !window.launchBasketball._u10Mini) {
        const _origBasket = window.launchBasketball;
        window.launchBasketball = function (hoopBase) {
          _origBasket(hoopBase);
          if (U10.minigames.hoopsBlitz.active && typeof activeBall !== 'undefined' && activeBall) {
            U10.minigames.hoopsBlitz.registerShot(activeBall);
          }
        };
        window.launchBasketball._u10Mini = true;
      }

      // 5) Hook en spikeVolleyball para iniciar/sumar en el Torneo 2v2
      if (typeof window.spikeVolleyball === 'function' && !window.spikeVolleyball._u10Mini) {
        const _origSpike = window.spikeVolleyball;
        window.spikeVolleyball = function () {
          if (typeof state !== 'undefined' && state.started && !isOutsideCampusActivity()) {
            if (!U10.minigames.volleyPro.active) {
              U10.minigames.volleyPro.startMatch();
            }
          }
          _origSpike();
          if (U10.minigames.volleyPro.active) {
            U10.minigames.volleyPro.onPlayerSpike();
          }
        };
        window.spikeVolleyball._u10Mini = true;
      }
    },

    update(dt, elapsed) {
      if (typeof camera !== 'undefined' && this._tags.length) {
        for (let i = 0; i < this._tags.length; i++) {
          this._tags[i].lookAt(camera.position);
        }
      }
      this.hoopsBlitz.update(dt, elapsed);
      this.skateRings.update(dt);
      this.volleyPro.update(dt);
    }
  };

  // ===============================================================================================
  // 3. TIENDA ALINEADA CON SHOP_CATALOG v8 (SIN SOBRESCRIBIR openShop())
  // ===============================================================================================
  U10.shopUltimate = {
    activeFilter: 'all',

    catalog: [
      { id: 'bat', cat: 'weapons', category: 'weapons', rarity: 'rare', name: '🏏 Bat de Aluminio (Arma 2)', desc: 'Golpes pesados cuerpo a cuerpo + Air Slam sísmico.', price: 120, isWep: 1 },
      { id: 'sling', cat: 'weapons', category: 'weapons', rarity: 'rare', name: '🪃 Resortera Táctica (Arma 3)', desc: 'Dispara canicas rápidas con auto-apuntado Lock-On (Tab).', price: 180, isWep: 2 },
      { id: 'soda', cat: 'weapons', category: 'weapons', rarity: 'epic', name: '🥤 Cañón SodaBoom (Arma 4)', desc: 'Proyectiles explosivos de soda agitada con daño en área.', price: 280, isWep: 3 },
      { id: 'blaster', cat: 'weapons', category: 'weapons', rarity: 'legendary', name: '🔫 Blaster Alienígena (Arma 5)', desc: 'Tecnología OVNI de plasma de alta cadencia.', price: 460, isWep: 4 },
      { id: 'skate', cat: 'items', category: 'items', rarity: 'rare', name: '🛹 Patineta Pro Urbana (Tecla K)', desc: 'Trucos aéreos, Manual con Shift y combos por dinero.', price: 140 },
      { id: 'pizza', cat: 'items', category: 'items', rarity: 'common', name: '🍕 Pizza Hot-N-Ready', desc: 'Cura la totalidad de tu salud (HP) al instante.', price: 85 },
      { id: 'shield', cat: 'items', category: 'items', rarity: 'rare', name: '🛡️ Chaleco Escudo Titán', desc: 'Otorga +100 puntos de escudo protector.', price: 115 },
      { id: 'energy', cat: 'items', category: 'items', rarity: 'common', name: '⚡ Bebida Energética Sonora', desc: 'Velocidad x1.5 durante 30 segundos.', price: 90 },
      { id: 'pyro', cat: 'items', category: 'items', rarity: 'epic', name: '🧨 Pirotecnia Clandestina', desc: 'Requisito del Final 3 (junto con 5 Travesuras + Fuga Auto).', price: 300 },
      { id: 'kameja', cat: 'powers', category: 'powers', rarity: 'kameja', name: '🔥 KAMEJA v2 (Tecla O • 1 Uso)', desc: 'Rayo de plasma de doble hélice con alcance real. Se consume al usarlo; puedes volver a comprarlo.', price: 1200, fixedPrice: true },
      { id: 'genkidama', cat: 'powers', category: 'powers', rarity: 'legendary', name: '🌌 LA GENKIDAMA (Tecla I • 1 Uso)', desc: 'Reúne energía del escuadrón y desata una Supernova. Se consume al usarla.', price: 2200, fixedPrice: true }
    ],

    getCatalog() {
      return (typeof SHOP_CATALOG !== 'undefined' && Array.isArray(SHOP_CATALOG))
        ? SHOP_CATALOG
        : this.catalog;
    },

    getFiltered(filterKey = 'all') {
      this.activeFilter = filterKey || 'all';
      const list = this.getCatalog();
      if (this.activeFilter === 'all') return list;
      return list.filter(it => (it.cat || it.category || 'items') === this.activeFilter);
    },

    install() {
      // No sobrescribe window.openShop(); solo sincroniza campos faltantes en SHOP_CATALOG v8
      if (typeof SHOP_CATALOG === 'undefined' || !Array.isArray(SHOP_CATALOG)) return;

      this.catalog.forEach(item => {
        const existing = SHOP_CATALOG.find(e => e && e.id === item.id);
        if (!existing) {
          SHOP_CATALOG.push(Object.assign({}, item));
        } else {
          if (!existing.cat) existing.cat = item.cat;
          if (!existing.category) existing.category = item.category;
          if (!existing.rarity) existing.rarity = item.rarity;
          if (typeof item.isWep === 'number' && typeof existing.isWep !== 'number') existing.isWep = item.isWep;
          if (item.fixedPrice && existing.fixedPrice === undefined) existing.fixedPrice = true;
        }
      });
    }
  };

  U10.modules.part5 = {
    init() {
      U10.installMinigameAudio();
      U10.minigames.installPropsAndHooks();
      U10.shopUltimate.install();
      U10.log('minigames+shop', 'Minijuegos Pro (sin setTimeout en triples, timers limpios en hackeo) y catálogo alineado.');
    },
    update(dt, elapsed) {
      U10.minigames.update(dt, elapsed);
    }
  };
})();
// ==================== FIN DE PARTE 5 DE 7 DE JS/MEJORAS_Y_PULIMIENTO.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MEJORAS_Y_PULIMIENTO.JS (EDICIÓN UNIFICADA v8)
// PARTE 6 DE 7: EVENTOS DINÁMICOS DE MUNDO ABIERTO (GEOMETRÍA COMPARTIDA + DESBLOQUEO PROGRESIVO)
//               Y MULTITUD DE 18 ESTUDIANTES CON LOD, COLISIONES SUAVES, IDLES Y BURBUJAS POOLED
// =================================================================================================

(function initUltimatePart6() {
  'use strict';

  const U10 = (window.U10 = window.U10 || {});
  if (U10._part6Loaded) return;
  U10._part6Loaded = true;

  // ===============================================================================================
  // 1. AUDIO PARA EVENTOS DINÁMICOS (USANDO BUSES DE AUDIO.JS v8)
  // ===============================================================================================
  U10.installWorldEventsAudio = function () {
    if (typeof audio === 'undefined' || !audio || audio._u10EventsReady) return;
    audio._u10EventsReady = true;

    if (typeof audio.playEventAlert !== 'function') {
      audio.playEventAlert = function () {
        this.init();
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.tone(f, f * 1.03, 0.14, 'triangle', 0.065, i * 0.06, 'sfx', { priority: true });
        });
      };
    }

    if (typeof audio.playFuseRepair !== 'function') {
      audio.playFuseRepair = function () {
        this.init();
        this.tone(320, 960, 0.22, 'sawtooth', 0.07, 0, 'sfx');
        this.tone(640, 1280, 0.25, 'sine', 0.06, 0.08, 'sfx');
      };
    }

    if (typeof audio.playTacoPickup !== 'function') {
      audio.playTacoPickup = function () {
        this.tone(660, 990, 0.10, 'sine', 0.065, 0, 'sfx');
        this.tone(990, 1320, 0.12, 'triangle', 0.05, 0.04, 'sfx');
      };
    }
  };

  function isOverlayBlockingWorld() {
    if (typeof cine !== 'undefined' && cine && cine.active) return true;
    if (typeof isDialogueOpen !== 'undefined' && isDialogueOpen) return true;
    if (typeof state !== 'undefined' && state.photoMode) return true;
    if (typeof document !== 'undefined' && document.body) {
      if (document.body.classList.contains('modal-open') ||
          document.body.classList.contains('paused') ||
          document.body.classList.contains('paused-modal')) {
        return true;
      }
    }
    return false;
  }

  function isAnyBossActiveNow() {
    if (typeof bully !== 'undefined' && bully && bully.active) return true;
    if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.active) return true;
    if (typeof sansBoss !== 'undefined' && sansBoss && sansBoss.active) return true;
    if (typeof psychoAlonso !== 'undefined' && psychoAlonso && psychoAlonso.active) return true;
    if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) return true;
    if (typeof lunarBoss !== 'undefined' && lunarBoss && lunarBoss.active) return true;
    if (typeof moleBoss !== 'undefined' && moleBoss && moleBoss.active) return true;
    if (typeof state !== 'undefined' && state.ufoActive) return true;
    return false;
  }

  function isAnyMinigameActiveNow() {
    if (!U10.minigames) return false;
    return Boolean(
      (U10.minigames.hoopsBlitz && U10.minigames.hoopsBlitz.active) ||
      (U10.minigames.skateRings && U10.minigames.skateRings.active) ||
      (U10.minigames.volleyPro && U10.minigames.volleyPro.active) ||
      (U10.minigames.serverHack && U10.minigames.serverHack.open)
    );
  }

  // ===============================================================================================
  // 2. EVENTOS DINÁMICOS DE MUNDO ABIERTO (U10.worldEvents)
  // ===============================================================================================
  U10.worldEvents = {
    activeEvent: null,
    nextEventTimer: 68.0,
    eventIndex: 0,
    bannerEl: null,
    _titleEl: null,
    _timerEl: null,
    _descEl: null,
    _lastBannerBorder: '',
    _lastBannerTitle: '',
    _lastBannerTimer: '',
    _lastBannerDesc: '',
    entities: [],
    savedWeather: 0,
    _shared: null,
    _blackoutActiveWeather: false,

    ensureSharedAssets() {
      if (this._shared || typeof THREE === 'undefined') return this._shared;
      this._shared = {
        tacoShellGeo: new THREE.CylinderGeometry(0.32, 0.32, 0.78, 10),
        tacoMeatGeo: new THREE.BoxGeometry(0.72, 0.24, 0.36),
        tacoSalsaGeo: new THREE.BoxGeometry(0.68, 0.08, 0.28),
        tacoAuraGeo: new THREE.RingGeometry(0.55, 0.78, 16),
        tacoShellMat: new THREE.MeshLambertMaterial({ color: 0xffd166 }),
        tacoMeatMat: new THREE.MeshLambertMaterial({ color: 0x8d5b3e }),
        tacoSalsaMat: new THREE.MeshBasicMaterial({ color: 0x06d6a0 }),
        tacoAuraMat: new THREE.MeshBasicMaterial({ color: 0xff9f1c, side: THREE.DoubleSide }),

        fuseBoxGeo: new THREE.BoxGeometry(0.9, 1.35, 0.55),
        fuseBoxMat: new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 }),
        fuseSparkGeo: new THREE.OctahedronGeometry(0.45, 0),
        fuseBeamGeo: new THREE.CylinderGeometry(0.18, 0.55, 18, 10, 1, true),
        fuseRingGeo: new THREE.RingGeometry(1.1, 1.75, 22),
        fuseRingMat: new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),

        droneCoreGeo: new THREE.OctahedronGeometry(0.95, 1),
        droneCoreMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 }),
        droneEyeGeo: new THREE.SphereGeometry(0.38, 8, 8),
        droneEyeMat: new THREE.MeshBasicMaterial({ color: 0xff0054 }),
        droneConeGeo: new THREE.ConeGeometry(1.8, 4.2, 12, 1, true),
        droneConeMat: new THREE.MeshBasicMaterial({ color: 0xff0054, transparent: true, opacity: 0.22, side: THREE.DoubleSide }),

        badgeCardGeo: new THREE.BoxGeometry(0.85, 1.1, 0.14),
        badgeCardMat: new THREE.MeshBasicMaterial({ color: 0xffd166 }),
        badgeRingGeo: new THREE.TorusGeometry(0.95, 0.08, 8, 20),
        badgeRingMat: new THREE.MeshBasicMaterial({ color: 0x00f5d4 })
      };
      return this._shared;
    },

    ensureBanner() {
      if (this.bannerEl) return this.bannerEl;
      const container = document.getElementById('game-container') || document.body;
      const existing = document.getElementById('u10-world-event-hud');
      if (existing) {
        this.bannerEl = existing;
        this._titleEl = document.getElementById('u10-ev-title');
        this._timerEl = document.getElementById('u10-ev-timer');
        this._descEl = document.getElementById('u10-ev-desc');
        return existing;
      }

      const el = document.createElement('div');
      el.id = 'u10-world-event-hud';
      Object.assign(el.style, {
        position: 'absolute',
        top: '62px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: '35',
        display: 'none',
        flexDirection: 'column',
        gap: '4px',
        minWidth: 'min(92vw, 310px)',
        maxWidth: 'min(92vw, 480px)',
        padding: '9px 16px',
        borderRadius: '15px',
        background: 'linear-gradient(180deg, rgba(28,16,44,0.95), rgba(14,10,24,0.97))',
        border: '2px solid #00f5ff',
        boxShadow: '0 10px 28px rgba(0,0,0,0.65)',
        fontFamily: "'Nunito', sans-serif",
        color: '#fff',
        pointerEvents: 'none'
      });
      el.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;font-family:'Fredoka',sans-serif;font-size:0.86rem;color:#ffd166;">
          <span id="u10-ev-title">⚡ EVENTO EN VIVO</span>
          <span id="u10-ev-timer" style="font-family:'JetBrains Mono',monospace;">40.0s</span>
        </div>
        <div id="u10-ev-desc" style="font-size:0.74rem;color:#e2e8f0;font-weight:800;">...</div>
      `;
      container.appendChild(el);
      this.bannerEl = el;
      this._titleEl = document.getElementById('u10-ev-title');
      this._timerEl = document.getElementById('u10-ev-timer');
      this._descEl = document.getElementById('u10-ev-desc');
      return el;
    },

    updateBanner(title, timerTxt, desc, borderHex = '#00f5ff') {
      const b = this.ensureBanner();
      if (b.style.display !== 'flex') b.style.display = 'flex';
      if (this._lastBannerBorder !== borderHex) {
        this._lastBannerBorder = borderHex;
        b.style.borderColor = borderHex;
      }
      if (this._titleEl && this._lastBannerTitle !== title) {
        this._lastBannerTitle = title;
        this._titleEl.textContent = title;
      }
      if (this._timerEl && this._lastBannerTimer !== timerTxt) {
        this._lastBannerTimer = timerTxt;
        this._timerEl.textContent = timerTxt;
      }
      if (this._descEl && this._lastBannerDesc !== desc) {
        this._lastBannerDesc = desc;
        this._descEl.textContent = desc;
      }
    },

    hideBanner() {
      if (this.bannerEl) this.bannerEl.style.display = 'none';
    },

    // Libera solo los materiales clonados por entidad; conserva geometrías/materiales compartidos
    _cleanupEntity(ent) {
      if (!ent) return;
      if (ent.mesh && ent.mesh.parent) ent.mesh.parent.remove(ent.mesh);
      else if (ent.mesh && typeof scene !== 'undefined') scene.remove(ent.mesh);
      if (ent.ring && ent.ring.parent) ent.ring.parent.remove(ent.ring);
      else if (ent.ring && typeof scene !== 'undefined') scene.remove(ent.ring);
      if (Array.isArray(ent.ownedDisposables)) {
        for (let i = 0; i < ent.ownedDisposables.length; i++) {
          const obj = ent.ownedDisposables[i];
          if (obj && typeof obj.dispose === 'function') {
            try { obj.dispose(); } catch (_) {}
          }
        }
        ent.ownedDisposables.length = 0;
      }
    },

    clearEntities() {
      for (let i = 0; i < this.entities.length; i++) {
        this._cleanupEntity(this.entities[i]);
      }
      this.entities = [];
    },

    // Desbloqueo progresivo: evita interrumpir los primeros momentos del Acto I
    isAutoUnlockReady() {
      if (typeof state === 'undefined' || !state.started) return false;
      if ((state.playTime || 0) >= 45) return true;
      if (state.storyClues && state.storyClues.size > 0) return true;
      if (state.bullyDefeated || state.worldEventsCompleted > 0) return true;
      return false;
    },

    canTriggerAutoEvent() {
      if (!this.isAutoUnlockReady()) return false;
      if (this.activeEvent) return false;
      if (state.inHell || state.inMoon || U10.isInTunnel() || state.inCar) return false;
      if (state.explosionActive || state.carChaseActive || state.raceActive || state.backpackOpActive) return false;
      if (isOverlayBlockingWorld() || isAnyBossActiveNow() || isAnyMinigameActiveNow()) return false;
      return true;
    },

    shouldAbortActiveEvent() {
      if (!this.activeEvent || typeof state === 'undefined' || !state.started) return false;
      if (state.inHell || state.inMoon || U10.isInTunnel()) return true;
      if (state.explosionActive || state.carChaseActive || isAnyBossActiveNow() || isAnyMinigameActiveNow()) return true;
      return false;
    },

    // ---------------------------------------------------------------------------------------------
    // 2.1 EVENTO 1: LLUVIA DE TACOS DE HERMOSILLO (35s)
    // ---------------------------------------------------------------------------------------------
    startTacoRain() {
      if (typeof scene === 'undefined') return;
      this.clearEntities();
      const s = this.ensureSharedAssets();
      this.activeEvent = { type: 'taco_rain', timer: 35.0, collected: 0, goal: 10 };
      if (typeof audio !== 'undefined' && audio.playEventAlert) audio.playEventAlert();

      for (let i = 0; i < 24; i++) {
        const g = new THREE.Group();
        const shell = new THREE.Mesh(s.tacoShellGeo, s.tacoShellMat);
        shell.rotation.z = Math.PI / 2;
        const filling = new THREE.Mesh(s.tacoMeatGeo, s.tacoMeatMat);
        filling.position.y = 0.14;
        const salsa = new THREE.Mesh(s.tacoSalsaGeo, s.tacoSalsaMat);
        salsa.position.y = 0.26;
        const aura = new THREE.Mesh(s.tacoAuraGeo, s.tacoAuraMat);
        aura.rotation.x = -Math.PI / 2;
        aura.position.y = -0.25;
        g.add(shell, filling, salsa, aura);

        g.position.set((Math.random() - 0.5) * 64, 10 + Math.random() * 22, -10 + Math.random() * 72);
        scene.add(g);

        this.entities.push({
          kind: 'taco',
          mesh: g,
          fallSpeed: 3.2 + Math.random() * 2.4,
          phase: Math.random() * 6.28,
          taken: false
        });
      }

      if (typeof showToast === 'function') {
        showToast('🌮🌧️ ¡EVENTO MUNDIAL: LLUVIA DE TACOS DE HERMOSILLO! Recoge 10 tacos antes de 35s.', '#ffd166');
      }
    },

    // ---------------------------------------------------------------------------------------------
    // 2.2 EVENTO 2: APAGÓN ELÉCTRICO DEL PLANTEL (50s • 4 CAJAS DE FUSIBLES)
    // ---------------------------------------------------------------------------------------------
    startBlackout() {
      if (typeof scene === 'undefined') return;
      this.clearEntities();
      const s = this.ensureSharedAssets();
      if (!this._blackoutActiveWeather) {
        this.savedWeather = typeof weatherMode !== 'undefined' ? weatherMode : 0;
        this._blackoutActiveWeather = true;
      }
      if (typeof setWeather === 'function') setWeather(2);

      this.activeEvent = { type: 'blackout', timer: 50.0, repaired: 0, total: 4 };
      if (typeof audio !== 'undefined' && audio.playEventAlert) audio.playEventAlert();

      const fuseSpots = [
        { pos: new THREE.Vector3(-28, 0, 52), label: 'Caja Cafetería' },
        { pos: new THREE.Vector3(24, 0, 32), label: 'Caja Edif. Amarillo' },
        { pos: new THREE.Vector3(-32, 0, -24), label: 'Caja Aula 101' },
        { pos: new THREE.Vector3(44, 0, -14), label: 'Caja Biblioteca' }
      ];

      fuseSpots.forEach(sp => {
        const g = new THREE.Group();
        const box = new THREE.Mesh(s.fuseBoxGeo, s.fuseBoxMat);
        box.position.y = 1.2;
        // Materiales clonados por caja porque cambian de rojo -> verde al repararse
        const sparkMat = new THREE.MeshBasicMaterial({ color: 0xff0054 });
        const beamMat = new THREE.MeshBasicMaterial({ color: 0xff0054, transparent: true, opacity: 0.25, side: THREE.DoubleSide });
        const spark = new THREE.Mesh(s.fuseSparkGeo, sparkMat);
        spark.position.y = 2.25;
        const beam = new THREE.Mesh(s.fuseBeamGeo, beamMat);
        beam.position.y = 9.0;
        g.add(box, spark, beam);
        g.position.copy(sp.pos);
        scene.add(g);

        const ring = new THREE.Mesh(s.fuseRingGeo, s.fuseRingMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(sp.pos.x, 0.14, sp.pos.z);
        scene.add(ring);

        this.entities.push({
          kind: 'fuse',
          mesh: g,
          ring,
          spark,
          beam,
          pos: sp.pos.clone(),
          label: sp.label,
          fixed: false,
          ownedDisposables: [sparkMat, beamMat]
        });
      });

      if (typeof showToast === 'function') {
        showToast('⚡🌑 ¡APAGÓN EN EL CBTIS 011! Repara las 4 cajas de fusibles marcadas en rojo.', '#ff0054');
      }
    },

    // ---------------------------------------------------------------------------------------------
    // 2.3 EVENTO 3: PATRULLA DE DRONES ESPÍA (45s • 5 DRONES)
    // ---------------------------------------------------------------------------------------------
    startDronePatrol() {
      if (typeof scene === 'undefined') return;
      this.clearEntities();
      const s = this.ensureSharedAssets();
      this.activeEvent = { type: 'drone_patrol', timer: 45.0, destroyed: 0, total: 5 };
      if (typeof audio !== 'undefined' && audio.playEventAlert) audio.playEventAlert();

      for (let i = 0; i < 5; i++) {
        const g = new THREE.Group();
        const core = new THREE.Mesh(s.droneCoreGeo, s.droneCoreMat);
        const eye = new THREE.Mesh(s.droneEyeGeo, s.droneEyeMat);
        eye.position.z = 0.78;
        const scanCone = new THREE.Mesh(s.droneConeGeo, s.droneConeMat);
        scanCone.position.y = -2.2;
        g.add(core, eye, scanCone);

        const ang = (i / 5) * Math.PI * 2;
        const cx = Math.cos(ang) * 24;
        const cz = 18 + Math.sin(ang) * 24;
        g.position.set(cx, 3.2, cz);
        scene.add(g);

        this.entities.push({
          kind: 'spy_drone',
          mesh: g,
          center: new THREE.Vector3(cx, 3.2, cz),
          angle: ang,
          hp: 65,
          alive: true
        });
      }

      if (typeof showToast === 'function') {
        showToast('🛸🚨 ¡PATRULLA DE DRONES ESPÍA! Derríbalos con tus armas (2–5) o poderes (X/V/M/U).', '#ff0054');
      }
    },

    // ---------------------------------------------------------------------------------------------
    // 2.4 EVENTO 4: RETO RELÁMPAGO DE MOTO MOTO (40s • 8 PASES DORADOS)
    // ---------------------------------------------------------------------------------------------
    startMotoSprint() {
      if (typeof scene === 'undefined') return;
      this.clearEntities();
      const s = this.ensureSharedAssets();
      this.activeEvent = { type: 'moto_sprint', timer: 40.0, collected: 0, total: 8 };
      if (typeof audio !== 'undefined' && audio.playEventAlert) audio.playEventAlert();

      const badgeCoords = [
        [-24, 72], [0, 72], [24, 72], [26, 42],
        [-26, 42], [-24, 14], [24, 14], [0, -10]
      ];

      badgeCoords.forEach(([bx, bz]) => {
        const g = new THREE.Group();
        const card = new THREE.Mesh(s.badgeCardGeo, s.badgeCardMat);
        card.position.y = 1.4;
        const ring = new THREE.Mesh(s.badgeRingGeo, s.badgeRingMat);
        ring.position.y = 1.4;
        g.add(card, ring);
        g.position.set(bx, 0, bz);
        scene.add(g);

        this.entities.push({
          kind: 'pass_badge',
          mesh: g,
          card,
          ring,
          pos: new THREE.Vector3(bx, 0, bz),
          taken: false
        });
      });

      if (typeof showToast === 'function') {
        showToast('🚨🏃 ¡RETO RELÁMPAGO DE MOTO MOTO! Recoge los 8 Pases Dorados en 40 segundos.', '#ffd166');
      }
    },

    launchByType(type) {
      if (typeof state !== 'undefined' && (state.inHell || state.inMoon || U10.isInTunnel())) {
        if (typeof showToast === 'function') showToast('⚡ Regresa al campus del CBTIS 011 para lanzar este evento.', '#f77f00');
        return;
      }
      if (this.activeEvent) this.finishEvent(false, true);
      if (type === 'taco_rain') this.startTacoRain();
      else if (type === 'blackout') this.startBlackout();
      else if (type === 'drone_patrol') this.startDronePatrol();
      else if (type === 'moto_sprint') this.startMotoSprint();
    },

    launchRandom() {
      const order = ['taco_rain', 'blackout', 'drone_patrol', 'moto_sprint'];
      const chosen = order[this.eventIndex % order.length];
      this.eventIndex++;
      this.launchByType(chosen);
    },

    finishEvent(success, aborted = false) {
      const ev = this.activeEvent;
      if (!ev) return;

      if (ev.type === 'blackout' && this._blackoutActiveWeather) {
        this._blackoutActiveWeather = false;
        if (!state.inHell && !state.inMoon && !U10.isInTunnel() && typeof setWeather === 'function') {
          setWeather(this.savedWeather || 0);
        }
      }

      this.clearEntities();
      this.hideBanner();
      this.activeEvent = null;
      this.nextEventTimer = 78.0;

      if (aborted) return;

      if (success) {
        state.worldEventsCompleted = (state.worldEventsCompleted || 0) + 1;
        const baseCash = ev.type === 'blackout' ? 280 : (ev.type === 'drone_patrol' ? 240 : 220);
        const cash = Math.round(baseCash * U10.talents.getMoneyMultiplier());
        state.money += cash;
        state.rep += 28;
        U10.stats.data.totalMoneyEarned += cash;
        if (typeof gainXP === 'function') gainXP(115);
        if (typeof audio !== 'undefined' && audio.playFanfare) audio.playFanfare();
        if (typeof updateHUD === 'function') updateHUD();
        if (typeof showToast === 'function') showToast(`🏆 ¡EVENTO COMPLETADO! +$${cash} y +28 Reputación`, '#06d6a0');
      } else if (typeof showToast === 'function') {
        showToast('⏱️ Terminó el evento dinámico del plantel.', '#94a3b8');
      }
    },

    damageSpyDrone(ent, dmg) {
      if (!ent || !ent.alive) return;
      ent.hp -= dmg;
      U10.stats.data.totalDamageDealt += dmg;
      if (window.UIController && window.UIController.triggerHitMarker) {
        window.UIController.triggerHitMarker(ent.hp <= 0);
      }
      if (typeof spawnFloatingNum === 'function') {
        spawnFloatingNum(ent.mesh.position.clone(), `-${dmg}`, '#ff0054');
      }
      if (ent.hp <= 0) {
        ent.alive = false;
        ent.mesh.visible = false;
        const cash = Math.round(60 * U10.talents.getMoneyMultiplier());
        state.money += cash;
        U10.stats.data.totalMoneyEarned += cash;
        if (typeof audio !== 'undefined' && audio.playExplosion) audio.playExplosion();
        if (typeof spawnParticles === 'function') {
          spawnParticles(ent.mesh.position.clone(), 16, 0xff0054, 6, 5, 0.55, 0.2);
        }
        if (this.activeEvent && this.activeEvent.type === 'drone_patrol') {
          this.activeEvent.destroyed++;
          if (this.activeEvent.destroyed >= this.activeEvent.total) {
            this.finishEvent(true);
            return;
          }
        }
        if (typeof updateHUD === 'function') updateHUD();
      }
    },

    update(dt, elapsed) {
      if (typeof state === 'undefined' || !state.started) return;

      if (!this.activeEvent) {
        if (this.canTriggerAutoEvent()) {
          this.nextEventTimer -= dt;
          if (this.nextEventTimer <= 0) {
            this.launchRandom();
          }
        }
        return;
      }

      if (this.shouldAbortActiveEvent()) {
        this.finishEvent(false, true);
        return;
      }

      if (isOverlayBlockingWorld()) return;

      const ev = this.activeEvent;
      ev.timer -= dt;
      const pPos = (typeof player !== 'undefined' && player.pos) ? player.pos : null;

      if (ev.type === 'taco_rain') {
        this.updateBanner(
          '🌮🌧️ LLUVIA DE TACOS DE HERMOSILLO',
          `${Math.max(0, ev.timer).toFixed(1)}s`,
          `Tacos recogidos: ${ev.collected} / ${ev.goal} (+$25 y +15 HP c/u)`,
          '#ffd166'
        );

        for (let i = 0; i < this.entities.length; i++) {
          const ent = this.entities[i];
          if (ent.taken) continue;
          ent.mesh.rotation.y += dt * 2.5;
          if (ent.mesh.position.y > 0.65) {
            ent.mesh.position.y = Math.max(0.65, ent.mesh.position.y - ent.fallSpeed * dt);
            ent.mesh.position.x += Math.sin(elapsed * 2 + ent.phase) * 0.4 * dt;
          } else {
            ent.mesh.position.y = 0.65 + Math.sin(elapsed * 4 + ent.phase) * 0.14;
          }

          if (pPos && pPos.distanceToSquared(ent.mesh.position) < 2.3 * 2.3) {
            ent.taken = true;
            ent.mesh.visible = false;
            ev.collected++;
            const cash = Math.round(25 * U10.talents.getMoneyMultiplier());
            state.money += cash;
            state.hp = Math.min(state.maxHp, state.hp + 15);
            if (typeof player !== 'undefined') player.dashEnergy = Math.min(100, player.dashEnergy + 12);
            U10.stats.data.totalMoneyEarned += cash;
            if (typeof audio !== 'undefined' && audio.playTacoPickup) audio.playTacoPickup();
            if (typeof spawnFloatingNum === 'function') {
              spawnFloatingNum(ent.mesh.position.clone().add(new THREE.Vector3(0, 1.2, 0)), `🌮 +$${cash} +15HP`, '#ffd166');
            }
            if (typeof updateHUD === 'function') updateHUD();
          }
        }

        if (ev.collected >= ev.goal) {
          this.finishEvent(true);
          return;
        }
      } else if (ev.type === 'blackout') {
        this.updateBanner(
          '⚡🌑 APAGÓN EN EL CBTIS 011',
          `${Math.max(0, ev.timer).toFixed(1)}s`,
          `Cajas de fusibles reparadas: ${ev.repaired} / ${ev.total}`,
          '#ff0054'
        );

        for (let i = 0; i < this.entities.length; i++) {
          const ent = this.entities[i];
          if (ent.fixed) continue;
          ent.spark.rotation.y += dt * 6;
          ent.ring.scale.setScalar(0.9 + Math.sin(elapsed * 8) * 0.16);
          if (pPos && pPos.distanceToSquared(ent.pos) < 2.6 * 2.6) {
            ent.fixed = true;
            ent.spark.material.color.setHex(0x06d6a0);
            ent.beam.material.color.setHex(0x06d6a0);
            ent.ring.visible = false;
            ev.repaired++;
            if (typeof audio !== 'undefined' && audio.playFuseRepair) audio.playFuseRepair();
            if (typeof spawnParticles === 'function') {
              spawnParticles(ent.pos.clone().add(new THREE.Vector3(0, 1.8, 0)), 16, 0x06d6a0, 6, 5, 0.6, 0.2);
            }
            if (typeof showToast === 'function') showToast(`🔌 ¡${ent.label} reparada! (${ev.repaired}/${ev.total})`, '#06d6a0');
          }
        }

        if (ev.repaired >= ev.total) {
          this.finishEvent(true);
          return;
        }
      } else if (ev.type === 'drone_patrol') {
        this.updateBanner(
          '🛸🚨 PATRULLA DE DRONES ESPÍA',
          `${Math.max(0, ev.timer).toFixed(1)}s`,
          `Drones derribados: ${ev.destroyed} / ${ev.total} (Armas 2–5 o Rayo X)`,
          '#ff0054'
        );

        for (let i = 0; i < this.entities.length; i++) {
          const ent = this.entities[i];
          if (!ent.alive) continue;
          ent.angle += dt * 1.15;
          ent.mesh.position.set(
            ent.center.x + Math.cos(ent.angle) * 9.5,
            3.0 + Math.sin(elapsed * 3 + ent.angle) * 0.6,
            ent.center.z + Math.sin(ent.angle) * 9.5
          );
          if (pPos) ent.mesh.lookAt(pPos);

          if (typeof projectiles !== 'undefined' && Array.isArray(projectiles)) {
            for (let pi = projectiles.length - 1; pi >= 0; pi--) {
              const pr = projectiles[pi];
              if (!pr || !pr.mesh) continue;
              if (pr.mesh.position.distanceToSquared(ent.mesh.position) < 2.2 * 2.2) {
                const dmg = pr.dmg || 25;
                if (typeof releaseProjectileMesh === 'function') releaseProjectileMesh(pr.mesh);
                else U10.dispose3D(pr.mesh);
                projectiles.splice(pi, 1);
                this.damageSpyDrone(ent, dmg);
                break;
              }
            }
          }
        }
      } else if (ev.type === 'moto_sprint') {
        this.updateBanner(
          '🚨🏃 RETO RELÁMPAGO DE MOTO MOTO',
          `${Math.max(0, ev.timer).toFixed(1)}s`,
          `Pases Dorados recogidos: ${ev.collected} / ${ev.total}`,
          '#ffd166'
        );

        for (let i = 0; i < this.entities.length; i++) {
          const ent = this.entities[i];
          if (ent.taken) continue;
          ent.card.rotation.y += dt * 3.2;
          ent.ring.rotation.x = elapsed * 2.4;
          if (pPos && pPos.distanceToSquared(ent.pos) < 2.3 * 2.3) {
            ent.taken = true;
            ent.mesh.visible = false;
            ev.collected++;
            if (typeof audio !== 'undefined' && audio.playCheckpoint) audio.playCheckpoint();
            if (typeof spawnParticles === 'function') {
              spawnParticles(ent.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), 14, 0xffd166, 5, 4, 0.5, 0.18);
            }
          }
        }

        if (ev.collected >= ev.total) {
          this.finishEvent(true);
          return;
        }
      }

      if (this.activeEvent && ev.timer <= 0) {
        this.finishEvent(false);
      }
    }
  };

  // ===============================================================================================
  // 3. MULTITUD VIVA DE 18 ESTUDIANTES (LOD POR DISTANCIA, EVASIÓN, IDLES Y BURBUJAS POOLED)
  // ===============================================================================================
  U10.crowd = {
    built: false,
    students: [],
    bubblePool: [],
    maxBubbles: 4,
    chatTimer: 3.5,
    _frameTick: 0,
    _projVec: new THREE.Vector3(),

    routes: [
      {
        bounds: { minX: -28, maxX: 28, minZ: 30, maxZ: 88 },
        pts: [new THREE.Vector3(-16, 0, 68), new THREE.Vector3(16, 0, 68), new THREE.Vector3(16, 0, 38), new THREE.Vector3(-16, 0, 38)]
      },
      {
        bounds: { minX: -34, maxX: 34, minZ: -16, maxZ: 32 },
        pts: [new THREE.Vector3(-26, 0, 26), new THREE.Vector3(26, 0, 26), new THREE.Vector3(26, 0, -6), new THREE.Vector3(-26, 0, -6)]
      },
      {
        bounds: { minX: -14, maxX: 26, minZ: 48, maxZ: 92 },
        pts: [new THREE.Vector3(-6, 0, 86), new THREE.Vector3(18, 0, 86), new THREE.Vector3(18, 0, 56), new THREE.Vector3(-6, 0, 56)]
      },
      {
        bounds: { minX: -62, maxX: -26, minZ: 6, maxZ: 52 },
        pts: [new THREE.Vector3(-34, 0, 44), new THREE.Vector3(-34, 0, 12), new THREE.Vector3(-51, 0, 12), new THREE.Vector3(-51, 0, 44)]
      },
      {
        bounds: { minX: -72, maxX: 84, minZ: 118, maxZ: 138 },
        pts: [new THREE.Vector3(-64, 0, 126), new THREE.Vector3(-12, 0, 126), new THREE.Vector3(44, 0, 126), new THREE.Vector3(78, 0, 126)]
      },
      {
        bounds: { minX: -28, maxX: 28, minZ: 192, maxZ: 248 },
        pts: [new THREE.Vector3(-18, 0.22, 206), new THREE.Vector3(18, 0.22, 206), new THREE.Vector3(18, 0.22, 234), new THREE.Vector3(-18, 0.22, 234)]
      }
    ],

    studentQuotes: [
      '¿Ya viste el Cohete de Cuvontes detrás de Talleres?',
      'Qué calorón en Hermosillo y yo con sudadera negra.',
      'Dicen que Electro Mateo tiene 4 generadores.',
      'Vamos por unos dogos saliendo de clase.',
      '¡Qué buen nivel traes hoy compa!',
      'Aguas con Moto Moto en el pasillo guinda.',
      'El Billar El 011 se pone buenísimo.',
      'Puro CBTIS 011 rifando en Sonora.'
    ],

    panicQuotes: [
      '¡CORRAN, SE ARMÓ LA PELEA CON UN JEFE!',
      '¡Aguas con los rayos y explosiones!',
      '¡¡NO MANCHES, ESTÁ GIGANTE!!'
    ],

    spawn() {
      if (this.built || typeof scene === 'undefined' || typeof buildCharMesh !== 'function') return;
      this.built = true;

      const hoodieCols = ['#7b1e32', '#1d3557', '#2b2d42', '#3a0ca3', '#2d6a4f', '#d97c29'];
      const poloCols = ['#d62828', '#7b1e32', '#f8f9fa', '#0077b6', '#e76f51'];
      const skinCols = ['#dfab87', '#d49a74', '#c98f66', '#e2b08d'];
      const hairStyles = ['messy', 'curly', 'bangs'];

      const fl = document.getElementById('floating-layer');
      if (fl) {
        for (let b = 0; b < this.maxBubbles; b++) {
          const div = document.createElement('div');
          div.className = 'npc-bubble';
          Object.assign(div.style, {
            display: 'none',
            left: '0px',
            top: '0px',
            willChange: 'transform',
            pointerEvents: 'none'
          });
          fl.appendChild(div);
          this.bubblePool.push({
            el: div,
            owner: null,
            timer: 0,
            visible: false,
            lastX: -9999,
            lastY: -9999
          });
        }
      }

      const count = U10.CONFIG.AMBIENT_STUDENT_COUNT || 18;
      for (let i = 0; i < count; i++) {
        const routeDef = this.routes[i % this.routes.length];
        const route = routeDef.pts;
        const wpIdx = i % route.length;
        const startPos = route[wpIdx].clone().add(
          new THREE.Vector3((Math.random() - 0.5) * 4, 0, (Math.random() - 0.5) * 4)
        );

        const useHoodie = i % 2 === 0;
        const prof = {
          name: `Alumno #${i + 1}`,
          hasHoodie: useHoodie,
          hoodieColor: hoodieCols[i % hoodieCols.length],
          hoodUp: i % 5 === 0,
          poloColor: poloCols[i % poloCols.length],
          hasCap: i % 4 === 1,
          capColor: i % 2 ? '#7b1e32' : '#1d3557',
          hasGlasses: i % 3 === 0,
          hairStyle: hairStyles[i % hairStyles.length],
          skinColor: skinCols[i % skinCols.length],
          pantsColor: i % 2 ? 0x1b1d24 : 0x2b3a55,
          backpackColor: i % 3 === 0 ? 0x2b2d42 : (i % 3 === 1 ? 0x7b1e32 : 0x0077b6),
          scale: 0.94 + (i % 4) * 0.03
        };

        const mesh = buildCharMesh(prof);
        mesh.root.position.copy(startPos);
        scene.add(mesh.root);

        this.students.push({
          id: i,
          mesh,
          pos: startPos,
          baseY: route[0].y || 0,
          route,
          bounds: routeDef.bounds,
          wpIdx: (wpIdx + 1) % route.length,
          speed: 2.3 + (i % 4) * 0.35,
          waitTimer: Math.random() * 2.5,
          idleStyle: i % 4, // 0: mirar alrededor, 1: revisar cel, 2: respirar/estirarse, 3: asentir
          idlePhase: Math.random() * 6.28
        });
      }
    },

    resetAllBubbles() {
      for (let i = 0; i < this.bubblePool.length; i++) {
        const slot = this.bubblePool[i];
        slot.timer = 0;
        slot.owner = null;
        if (slot.visible) {
          slot.el.style.display = 'none';
          slot.visible = false;
        }
      }
    },

    showBubbleFor(student, text, duration = 3.2) {
      if (!this.bubblePool.length || !student) return;
      let slot = this.bubblePool.find(b => b.timer <= 0);
      if (!slot) slot = this.bubblePool[0];
      slot.owner = student;
      slot.timer = duration;
      if (slot.el.textContent !== text) slot.el.textContent = text;
      slot.lastX = -9999;
      slot.lastY = -9999;
    },

    _applyIdleAnimation(st, elapsed) {
      const m = st.mesh;
      const p = elapsed * 2.0 + st.idlePhase;
      if (m.leftLeg) m.leftLeg.rotation.x *= 0.85;
      if (m.rightLeg) m.rightLeg.rotation.x *= 0.85;

      if (st.idleStyle === 0) {
        if (m.headG) m.headG.rotation.y = Math.sin(p * 0.8) * 0.36;
        if (m.leftArm) m.leftArm.rotation.x *= 0.86;
        if (m.rightArm) m.rightArm.rotation.x *= 0.86;
      } else if (st.idleStyle === 1) {
        // Revisar el celular
        if (m.headG) m.headG.rotation.x = 0.24 + Math.sin(p * 1.4) * 0.04;
        if (m.rightArm) m.rightArm.rotation.x += (-0.85 - m.rightArm.rotation.x) * 0.14;
        if (m.leftArm) m.leftArm.rotation.x += (-0.35 - m.leftArm.rotation.x) * 0.12;
      } else if (st.idleStyle === 2) {
        if (m.upper) m.upper.rotation.x = Math.sin(p * 1.5) * 0.04;
        if (m.leftArm) m.leftArm.rotation.z = 0.08 + Math.sin(p * 1.1) * 0.05;
        if (m.rightArm) m.rightArm.rotation.z = -0.08 - Math.sin(p * 1.1) * 0.05;
      } else {
        if (m.headG) m.headG.rotation.x = Math.sin(p * 2.4) * 0.09;
        if (m.upper) m.upper.rotation.y = Math.sin(p * 0.6) * 0.12;
      }
    },

    update(dt, elapsed) {
      if (!this.built || typeof state === 'undefined' || !state.started) return;

      this._frameTick = (this._frameTick + 1) & 1023;
      const hideOutdoors = Boolean(state.inMoon || state.inHell || U10.isInTunnel());
      const hideBubbles = hideOutdoors || isOverlayBlockingWorld();

      // Pool de burbujas con caché y translate3d para evitar recálculos innecesarios de layout
      if (typeof camera !== 'undefined' && this.bubblePool.length) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        for (let i = 0; i < this.bubblePool.length; i++) {
          const slot = this.bubblePool[i];
          if (slot.timer <= 0 || !slot.owner || hideBubbles || !slot.owner.mesh.root.visible) {
            if (slot.visible) {
              slot.el.style.display = 'none';
              slot.visible = false;
            }
            if (slot.timer > 0) slot.timer -= dt;
            continue;
          }
          slot.timer -= dt;
          this._projVec.set(slot.owner.pos.x, slot.owner.pos.y + 2.38, slot.owner.pos.z).project(camera);
          if (this._projVec.z < 1 && this._projVec.z > -1 && slot.timer > 0) {
            const sx = Math.round((this._projVec.x * 0.5 + 0.5) * vw);
            const sy = Math.round((-this._projVec.y * 0.5 + 0.5) * vh);
            if (!slot.visible) {
              slot.el.style.display = 'block';
              slot.visible = true;
            }
            if (Math.abs(sx - slot.lastX) >= 1 || Math.abs(sy - slot.lastY) >= 1) {
              slot.lastX = sx;
              slot.lastY = sy;
              slot.el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
            }
          } else if (slot.visible) {
            slot.el.style.display = 'none';
            slot.visible = false;
          }
        }
      }

      if (hideOutdoors) {
        for (let i = 0; i < this.students.length; i++) {
          this.students[i].mesh.root.visible = false;
        }
        return;
      }

      const bossActive = isAnyBossActiveNow();
      const rainyWeather = typeof weatherMode !== 'undefined' && (weatherMode === 3 || weatherMode === 4);
      const pPos = (typeof player !== 'undefined' && player.pos) ? player.pos : null;
      const nearStudents = [];

      // Comentarios ambientales periódicos solo cerca del jugador
      this.chatTimer -= dt;
      if (this.chatTimer <= 0 && !hideBubbles && pPos) {
        this.chatTimer = 4.8;
        const pool = bossActive ? this.panicQuotes : this.studentQuotes;
        const candidates = [];
        for (let i = 0; i < this.students.length; i++) {
          const st = this.students[i];
          const dx = st.pos.x - pPos.x;
          const dz = st.pos.z - pPos.z;
          if (dx * dx + dz * dz < 18 * 18) candidates.push(st);
        }
        if (candidates.length > 0) {
          const chosen = candidates[Math.floor(Math.random() * candidates.length)];
          this.showBubbleFor(chosen, pool[Math.floor(Math.random() * pool.length)], 3.4);
        }
      }

      for (let i = 0; i < this.students.length; i++) {
        const st = this.students[i];
        const distSq = pPos
          ? ((st.pos.x - pPos.x) * (st.pos.x - pPos.x) + (st.pos.z - pPos.z) * (st.pos.z - pPos.z))
          : 0;

        // LOD 0: Ocultar fuera de 72m
        if (distSq > 72 * 72) {
          st.mesh.root.visible = false;
          continue;
        }
        st.mesh.root.visible = true;

        const isNear = distSq < 36 * 36;
        // LOD 1 (36–72m): actualizar posición en frames alternos sin animaciones finas
        if (!isNear && ((this._frameTick + st.id) & 1) === 1) continue;
        const stepDt = isNear ? dt : dt * 2.0;

        if (isNear) nearStudents.push(st);

        if (st.waitTimer > 0 && !bossActive && !rainyWeather) {
          st.waitTimer -= stepDt;
          if (isNear) this._applyIdleAnimation(st, elapsed);
          continue;
        }

        let target = st.route[st.wpIdx];
        let spd = st.speed;

        if (bossActive && distSq < 22 * 22 && pPos) {
          const distP = Math.max(0.01, Math.sqrt(distSq));
          const awayX = (st.pos.x - pPos.x) / distP;
          const awayZ = (st.pos.z - pPos.z) / distP;
          target = {
            x: Math.max(st.bounds.minX, Math.min(st.bounds.maxX, st.pos.x + awayX * 10)),
            z: Math.max(st.bounds.minZ, Math.min(st.bounds.maxZ, st.pos.z + awayZ * 10))
          };
          spd = 5.2;
        } else if (rainyWeather && st.pos.z < 100) {
          target = { x: 2, z: 14 };
          spd = 4.1;
        }

        const dx = target.x - st.pos.x;
        const dz = target.z - st.pos.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 1.1) {
          if (!bossActive && !rainyWeather) {
            st.wpIdx = (st.wpIdx + 1) % st.route.length;
            st.waitTimer = 1.0 + Math.random() * 2.2;
          }
          if (isNear) this._applyIdleAnimation(st, elapsed);
        } else {
          let vx = (dx / dist) * spd;
          let vz = (dz / dist) * spd;

          // Separación suave del jugador para que no atraviesen el modelo
          if (isNear && pPos && distSq < 1.65 * 1.65 && distSq > 0.001) {
            const pd = Math.sqrt(distSq);
            vx += ((st.pos.x - pPos.x) / pd) * 2.6;
            vz += ((st.pos.z - pPos.z) / pd) * 2.6;
          }

          st.pos.x = Math.max(st.bounds.minX - 6, Math.min(st.bounds.maxX + 6, st.pos.x + vx * stepDt));
          st.pos.z = Math.max(st.bounds.minZ - 6, Math.min(st.bounds.maxZ + 6, st.pos.z + vz * stepDt));
          st.pos.y = st.baseY;
          st.mesh.root.rotation.y = Math.atan2(dx, dz);

          if (isNear) {
            st.mesh.walkPhase += stepDt * spd * 2.2;
            const sw = Math.sin(st.mesh.walkPhase) * 0.52;
            if (st.mesh.leftLeg) st.mesh.leftLeg.rotation.x = sw;
            if (st.mesh.rightLeg) st.mesh.rightLeg.rotation.x = -sw;
            if (st.mesh.leftArm) {
              st.mesh.leftArm.rotation.x = -sw * 0.65;
              st.mesh.leftArm.rotation.z *= 0.85;
            }
            if (st.mesh.rightArm) {
              st.mesh.rightArm.rotation.x = sw * 0.65;
              st.mesh.rightArm.rotation.z *= 0.85;
            }
            if (st.mesh.headG) {
              st.mesh.headG.rotation.x *= 0.85;
              st.mesh.headG.rotation.y *= 0.85;
            }
            if (st.mesh.upper) {
              st.mesh.upper.rotation.x *= 0.85;
              st.mesh.upper.rotation.y *= 0.85;
            }
          }
        }

        st.mesh.root.position.copy(st.pos);
      }

      // Evasión ligera entre pares de estudiantes cercanos (< 36m del jugador)
      for (let i = 0; i < nearStudents.length; i++) {
        const a = nearStudents[i];
        for (let j = i + 1; j < nearStudents.length; j++) {
          const b = nearStudents[j];
          const sx = b.pos.x - a.pos.x;
          const sz = b.pos.z - a.pos.z;
          const dSq = sx * sx + sz * sz;
          if (dSq > 0.0004 && dSq < 1.3 * 1.3) {
            const d = Math.sqrt(dSq);
            const push = (1.3 - d) * 0.35;
            const nx = sx / d;
            const nz = sz / d;
            a.pos.x -= nx * push;
            a.pos.z -= nz * push;
            b.pos.x += nx * push;
            b.pos.z += nz * push;
            a.mesh.root.position.copy(a.pos);
            b.mesh.root.position.copy(b.pos);
          }
        }
      }
    }
  };

  // ===============================================================================================
  // 4. HOOK PARA QUE ATAQUES AoE GOLPEEN DRONES (RESPETA FLAG _u10Events DE MAIN.JS v8)
  // ===============================================================================================
  U10.installEventsHooks = function () {
    if (typeof window.hitNearbyEnemiesAoE === 'function' && !window.hitNearbyEnemiesAoE._u10Events) {
      const _origAoE = window.hitNearbyEnemiesAoE;
      window.hitNearbyEnemiesAoE = function (center, radius, dmg, label) {
        let hits = _origAoE(center, radius, dmg, label);
        if (U10.worldEvents.activeEvent && U10.worldEvents.activeEvent.type === 'drone_patrol') {
          for (let i = 0; i < U10.worldEvents.entities.length; i++) {
            const ent = U10.worldEvents.entities[i];
            if (ent.kind === 'spy_drone' && ent.alive && center.distanceTo(ent.mesh.position) < radius + 2.8) {
              U10.worldEvents.damageSpyDrone(ent, dmg);
              hits++;
            }
          }
        }
        return hits;
      };
      window.hitNearbyEnemiesAoE._u10Events = true;
    }
  };

  U10.modules.part6 = {
    init() {
      U10.installWorldEventsAudio();
      U10.crowd.spawn();
      U10.installEventsHooks();
      U10.log('events+crowd', 'Eventos Dinámicos (geometría compartida + desbloqueo progresivo) y 18 Estudiantes con LOD listos.');
    },
    update(dt, elapsed) {
      U10.worldEvents.update(dt, elapsed);
      U10.crowd.update(dt, elapsed);
    }
  };
})();
// ==================== FIN DE PARTE 6 DE 7 DE JS/MEJORAS_Y_PULIMIENTO.JS ====================
// =================================================================================================
// CBTIS 011: CAOS Y LEYENDAS DEL PLANTEL — JS/MEJORAS_Y_PULIMIENTO.JS (EDICIÓN UNIFICADA v8)
// PARTE 7 DE 7 (FINAL): FINAL 8 SECRETO, CENTRO DE CONTROL F9 (EXPORT/IMPORT JSON + SCROLL SAFE),
//                       BOTONES TÁCTILES CONTEXTUALES, GUÍA SENIOR Y BOOT MAESTRO v8
// =================================================================================================

(function initUltimatePart7() {
  'use strict';

  const U10 = (window.U10 = window.U10 || {});
  if (U10._part7Loaded) return;
  U10._part7Loaded = true;

  // ===============================================================================================
  // 1. FINAL 8 SECRETO: CONQUISTADOR LUNAR DEL CBTIS 011 (U10.lunarEnding)
  // ===============================================================================================
  U10.lunarEnding = {
    install() {
      if (typeof window.showEnding === 'function' && !window.showEnding._u10End8) {
        const _origShowEnding = window.showEnding;
        window.showEnding = function (id) {
          if (id === 8) {
            const unlocked = (typeof saveUnlockedEnding === 'function') ? saveUnlockedEnding(8) : [8];
            const badge = document.getElementById('end-badge');
            const title = document.getElementById('end-title');
            const desc = document.getElementById('end-desc');
            const statsEl = document.getElementById('end-stats');
            const modal = document.getElementById('ending-modal');

            if (badge) badge.textContent = `FINAL SECRETO 8 / 8 — CONQUISTADOR LUNAR (${unlocked.length}/8 DESBLOQUEADOS)`;
            if (title) title.textContent = '👑🌕 Conquistadores Lunares del CBTIS 011';
            if (desc) {
              desc.textContent =
                '¡Hazaña histórica para Hermosillo, Sonora! Con el Cohete Apollo Sonora de Cuvontes aterrizaron en la Luna, ' +
                'quebraron los 4 Cristales de Escudo, sobrevivieron a las 5 Fases del Emperador OVNI Lunar y plantaron la bandera ' +
                'guinda del CBTIS 011 mirando hacia el Cerro de la Campana desde el espacio.';
            }
            if (statsEl) {
              const d = U10.stats.data;
              statsEl.innerHTML = `
                💵 Dinero: <b>$${state.money}</b> • Nivel: <b>Nv.${state.level}</b> • Rep: <b>${state.rep}</b><br>
                🌕 Jefe Lunar: <b>✅ Derrotado (5 Fases)</b> • ⛏️ Rey Topo: <b>${state.moleBossDefeated ? '✅' : '⏳'}</b> • 🏛️ Catedral: <b>${state.catedralEggFound ? '✅' : '⏳'}</b><br>
                ⚔️ Daño Total: <b>${Math.round(d.totalDamageDealt).toLocaleString()}</b> • Combo Máx: <b>x${d.highestCombo} (${U10.escapeHtml(d.highestStyleRank)})</b><br>
                🎬 Finales Desbloqueados: <b>${unlocked.sort((a, b) => a - b).join(', ')} (${unlocked.length}/8)</b>
              `;
            }
            if (modal) {
              if (window.UIController && typeof window.UIController.openModal === 'function') {
                window.UIController.openModal('ending-modal');
              } else {
                modal.classList.add('open');
              }
            }
            return;
          }
          _origShowEnding(id);
        };
        window.showEnding._u10End8 = true;
      }

      const _prevCine = window.updateCinematicV3 || window.updateCinematic;
      if (typeof _prevCine === 'function') {
        window.updateCinematicV3 = window.updateCinematic = function (dt) {
          if (typeof cine !== 'undefined' && cine && cine.active && cine.type === 'u10_lunar_ending') {
            cine.t += dt;
            if (typeof tickCineTempObjects === 'function') tickCineTempObjects(dt);
            const mc = U10.CONFIG.MOON_CENTER;

            cineCue('u10_end8_fan', 0.25, () => {
              if (typeof cineFlash === 'function') cineFlash('#9b5de5', 0.78);
              if (typeof audio !== 'undefined') {
                if (typeof audio.playTrophy === 'function') audio.playTrophy();
                else if (typeof audio.playFanfare === 'function') audio.playFanfare();
              }
            });
            cineCue('u10_end8_fw1', 2.4, () => {
              if (typeof spawnCineFireworkBurst === 'function') spawnCineFireworkBurst(mc.x - 10, mc.y + 16, mc.z + 16);
            });
            cineCue('u10_end8_fw2', 5.2, () => {
              if (typeof spawnCineFireworkBurst === 'function') spawnCineFireworkBurst(mc.x + 12, mc.y + 18, mc.z + 10);
            });

            if (cine.t < 4.5) {
              cineOrbitCam(mc.x - 10, mc.y + 3, mc.z + 22, 16, 0.2, 2.8, 3, 7, cine.t / 4.5, 50);
              setCineSubtitle(
                '🌕 La bandera del CBTIS 011 ondea sobre la superficie lunar mientras la Tierra gira azul y brillante en el horizonte...',
                'Final 8 • Conquista Lunar',
                null
              );
            } else {
              cineOrbitCam(
                mc.x, mc.y + 6, mc.z + 10, 28, 2.8, 5.8, 8, 16,
                (cine.t - 4.5) / Math.max(0.1, cine.dur - 4.5), 58
              );
              setCineSubtitle(
                '👑🚀 Jesús, Alonso, Frank, Rudolf y Cuvontes ponen a Hermosillo, Sonora en la historia galáctica. ¡LEYENDAS INTERPLANETARIAS!',
                'CBTIS 011 • Edición Unificada v8',
                null
              );
            }

            if (cine.t >= cine.dur) endCinematic();
            return;
          }
          return _prevCine(dt);
        };
      }
    },

    trigger() {
      if (!state.moonBossDefeated && !state.lunarEndingUnlocked) {
        if (typeof showToast === 'function') {
          showToast('🔒 Primero construye el Cohete de Cuvontes y derrota al Emperador OVNI Lunar (5 Fases).', '#9b5de5');
        }
        return;
      }
      if (!state.inMoon && U10.moon && typeof U10.moon.enterMoonSurface === 'function') {
        U10.moon.enterMoonSurface();
      }
      if (typeof audio !== 'undefined' && audio.setMode) audio.setMode('victory');
      if (typeof startCinematic === 'function') {
        startCinematic('u10_lunar_ending', 8.8, '👑🌕 FINAL 8: CONQUISTADORES LUNARES', () => {
          if (typeof showEnding === 'function') showEnding(8);
        }, 'FINAL SECRETO 8 / 8 • EDICIÓN UNIFICADA v8');
      } else if (typeof showEnding === 'function') {
        showEnding(8);
      }
    }
  };

  window.triggerLunarEnding = () => U10.lunarEnding.trigger();

  // ===============================================================================================
  // 2. CENTRO DE CONTROL DEFINITIVO (TECLA F9 — 6 PESTAÑAS + EXPORT/IMPORT JSON)
  // ===============================================================================================
  U10.commandCenter = {
    modal: null,
    open: false,
    activeTab: 'saves',
    _keyBound: false,

    ensureModal() {
      if (this.modal) return;
      const container = document.getElementById('game-container') || document.body;
      const existing = document.getElementById('u10-hub-modal');
      if (existing) {
        this.modal = existing;
        return;
      }

      const ov = document.createElement('div');
      ov.id = 'u10-hub-modal';
      ov.className = 'modal-overlay';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-modal', 'true');
      ov.innerHTML = `
        <div class="modal-box aaa-modal-wide" style="max-width:860px;border-color:#00f5ff;">
          <div class="aaa-modal-header">
            <h3 style="color:#00f5ff;">⚡ Centro de Control — CBTIS 011 (v8)</h3>
            <button type="button" class="aaa-close-x" id="u10-hub-close" aria-label="Cerrar centro de control">✕</button>
          </div>

          <div class="aaa-tab-bar" id="u10-hub-tabs">
            <button type="button" class="aaa-tab-btn active" data-u10tab="saves">💾 Guardado</button>
            <button type="button" class="aaa-tab-btn" data-u10tab="talents">🌟 Talentos</button>
            <button type="button" class="aaa-tab-btn" data-u10tab="cosmetics">👕 Skins & Auras</button>
            <button type="button" class="aaa-tab-btn" data-u10tab="travel">🚀 Viaje Rápido</button>
            <button type="button" class="aaa-tab-btn" data-u10tab="events">⚡ Eventos & Juegos</button>
            <button type="button" class="aaa-tab-btn" data-u10tab="stats">📊 Stats & Final 8</button>
          </div>

          <div id="u10-hub-body" style="min-height:320px;max-height:62vh;overflow-y:auto;"></div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;flex-wrap:wrap;border-top:1px solid rgba(255,255,255,0.12);padding-top:10px;">
            <span id="u10-hub-footer-info" style="font-size:0.7rem;color:#94a3b8;font-weight:800;">Atajo PC: Tecla F9 • Compatible Celular</span>
            <button type="button" class="choice-btn accent" id="u10-hub-close-2">Cerrar [F9]</button>
          </div>
        </div>
      `;
      container.appendChild(ov);
      this.modal = ov;

      ov.addEventListener('click', e => { if (e.target === ov) this.close(); });
      document.getElementById('u10-hub-close').onclick = () => this.close();
      document.getElementById('u10-hub-close-2').onclick = () => this.close();

      ov.querySelectorAll('[data-u10tab]').forEach(btn => {
        btn.onclick = () => {
          this.activeTab = btn.dataset.u10tab;
          ov.querySelectorAll('[data-u10tab]').forEach(b => b.classList.toggle('active', b === btn));
          if (typeof audio !== 'undefined' && audio.playUITab) audio.playUITab();
          else if (typeof audio !== 'undefined' && audio.playClick) audio.playClick();
          this.render(false);
        };
      });

      if (!this._keyBound) {
        this._keyBound = true;
        window.addEventListener('keydown', (e) => {
          if (typeof state === 'undefined' || !state.started) return;
          if (e.code === 'F9') {
            e.preventDefault();
            this.toggle();
          } else if (e.code === 'Escape' && this.open) {
            this.close();
          }
        });
      }
    },

    toggle(tabName = null) {
      if (this.open && !tabName) this.close();
      else this.show(tabName);
    },

    show(tabName = null) {
      this.ensureModal();
      if (tabName) {
        this.activeTab = tabName;
        this.modal.querySelectorAll('[data-u10tab]').forEach(b => b.classList.toggle('active', b.dataset.u10tab === tabName));
      }
      this.open = true;
      if (window.UIController && typeof window.UIController.openModal === 'function') {
        window.UIController.openModal('u10-hub-modal');
      } else {
        this.modal.classList.add('open');
        document.body.classList.add('modal-open');
      }
      if (typeof audio !== 'undefined' && audio.playMenuOpen) audio.playMenuOpen();
      this.render(false);
    },

    close() {
      this.open = false;
      if (this.modal) {
        if (window.UIController && typeof window.UIController.closeModal === 'function') {
          window.UIController.closeModal('u10-hub-modal');
        } else {
          this.modal.classList.remove('open');
          document.body.classList.remove('modal-open');
        }
      }
      if (typeof audio !== 'undefined' && audio.playMenuClose) audio.playMenuClose();
    },

    render(preserveScroll = true) {
      const body = document.getElementById('u10-hub-body');
      if (!body) return;
      const prevScroll = preserveScroll ? body.scrollTop : 0;
      U10.ensureStateFields();

      const foot = document.getElementById('u10-hub-footer-info');
      if (foot) {
        foot.textContent = `💵 $${state.money} • Nv.${state.level} • 🌟 Puntos Talento: ${state.talentPoints || 0} • ${U10.saveSystem.lastSaveLabel}`;
      }

      if (this.activeTab === 'saves') this.renderSaves(body);
      else if (this.activeTab === 'talents') this.renderTalents(body);
      else if (this.activeTab === 'cosmetics') this.renderCosmetics(body);
      else if (this.activeTab === 'travel') this.renderTravel(body);
      else if (this.activeTab === 'events') this.renderEvents(body);
      else this.renderStatsAndCredits(body);

      body.scrollTop = prevScroll;
    },

    renderSaves(body) {
      const slots = [0, 1, 2, 3];
      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <p style="font-size:0.76rem;color:#cbd5e1;margin:0;flex:1;">
            Guarda, carga, exporta o importa tu progreso completo (incluyendo props de mundo, cohete, talentos y skins).
          </p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="choice-btn cyan" id="u10-export-cur">📤 Exportar JSON</button>
            <label class="choice-btn" style="cursor:pointer;display:inline-flex;align-items:center;">
              📥 Importar JSON
              <input type="file" id="u10-import-file" accept=".json,application/json" style="display:none;">
            </label>
          </div>
        </div>
        <div class="codex-grid" id="u10-saves-grid"></div>
      `;

      const expBtn = body.querySelector('#u10-export-cur');
      if (expBtn) expBtn.onclick = () => U10.saveSystem.exportSlotJSON('current');

      const impInput = body.querySelector('#u10-import-file');
      if (impInput) {
        impInput.onchange = (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (U10.saveSystem.importSlotJSON(String(reader.result || ''), 1)) {
              this.render(true);
            }
          };
          reader.readAsText(file);
        };
      }

      const grid = body.querySelector('#u10-saves-grid');
      slots.forEach(idx => {
        const meta = U10.saveSystem.getSlotMeta(idx);
        const isAuto = idx === 0;
        const card = document.createElement('div');
        card.className = 'codex-card ' + (isAuto ? 'electro-card' : (meta ? 'ending-guide-card' : ''));
        card.innerHTML = `
          <div class="codex-card-top">
            <div class="codex-card-title">${isAuto ? '🔄 Autoguardado (Cada 35s)' : `💾 Ranura de Guardado #${idx}`}</div>
            <span class="codex-pill ${meta ? 'menta' : ''}">${meta ? 'CON DATOS' : 'VACÍA'}</span>
          </div>
          <div class="codex-text">
            ${meta
              ? `👤 <b>${U10.escapeHtml(meta.heroName)}</b> • Nv.${meta.data.level} • 💵 $${meta.data.money}<br>📍 ${U10.escapeHtml(meta.zone)}<br>🕒 ${U10.escapeHtml(meta.savedLabel)}`
              : 'Todavía no hay una partida guardada en esta ranura.'}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
            ${!isAuto ? `<button type="button" class="choice-btn accent" data-save="${idx}">💾 Guardar</button>` : ''}
            ${meta ? `<button type="button" class="choice-btn cyan" data-load="${idx}">📂 Cargar</button>` : ''}
            ${meta ? `<button type="button" class="choice-btn" data-exp="${idx}" title="Exportar ranura">📤</button>` : ''}
            ${meta && !isAuto ? `<button type="button" class="choice-btn" data-del="${idx}" title="Borrar ranura">🗑️</button>` : ''}
          </div>
        `;
        grid.appendChild(card);
      });

      grid.querySelectorAll('[data-save]').forEach(b => {
        b.onclick = () => { U10.saveSystem.saveSlot(Number(b.dataset.save), false); this.render(true); };
      });
      grid.querySelectorAll('[data-load]').forEach(b => {
        b.onclick = () => { if (U10.saveSystem.loadSlot(Number(b.dataset.load))) this.close(); };
      });
      grid.querySelectorAll('[data-exp]').forEach(b => {
        b.onclick = () => U10.saveSystem.exportSlotJSON(Number(b.dataset.exp));
      });
      grid.querySelectorAll('[data-del]').forEach(b => {
        b.onclick = () => U10.saveSystem.deleteSlot(Number(b.dataset.del), () => this.render(true));
      });
    },

    renderTalents(body) {
      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:rgba(255,209,102,0.1);border:1px solid rgba(255,209,102,0.4);border-radius:12px;padding:9px 13px;margin-bottom:10px;">
          <span style="font-size:0.78rem;font-weight:800;color:#fff8ec;">Sube de nivel para ganar Puntos de Talento gratis o mejora directo con efectivo.</span>
          <span class="codex-pill">🌟 Puntos Gratis: ${state.talentPoints || 0}</span>
        </div>
        <div class="codex-grid" id="u10-talents-grid"></div>
      `;
      const grid = body.querySelector('#u10-talents-grid');

      U10.talents.catalog.forEach(t => {
        const rank = U10.talents.getRank(t.id);
        const maxR = U10.CONFIG.TALENTS_MAX_RANK;
        const price = Math.round(t.costMoney * (1 + rank * 0.55));
        const usePt = (state.talentPoints || 0) > 0;

        const card = document.createElement('div');
        card.className = 'codex-card ' + (rank >= maxR ? 'ending-guide-card' : '');
        card.innerHTML = `
          <div class="codex-card-top">
            <div class="codex-card-title">${t.icon} ${t.name}</div>
            <span class="codex-pill ${rank >= maxR ? 'menta' : 'cyan'}">${rank} / ${maxR}</span>
          </div>
          <div class="codex-text">${t.desc}</div>
          <div class="char-stat-track" style="height:7px;margin:4px 0;"><div class="char-stat-fill" style="width:${(rank / maxR) * 100}%;"></div></div>
          <button type="button" class="choice-btn ${rank < maxR ? 'accent' : ''}" ${rank >= maxR ? 'disabled' : ''}>
            ${rank >= maxR ? '✅ NIVEL MÁXIMO' : (usePt ? '🌟 Mejorar (1 Punto Gratis)' : `💵 Mejorar ($${price})`)}
          </button>
        `;
        const btn = card.querySelector('button');
        if (btn && rank < maxR) btn.onclick = () => { U10.talents.upgrade(t.id); this.render(true); };
        grid.appendChild(card);
      });
    },

    renderCosmetics(body) {
      body.innerHTML = `
        <h4 style="font-family:'Fredoka',sans-serif;color:#ffd166;margin-bottom:7px;">👕 Skins y Accesorios 3D</h4>
        <div class="codex-grid" id="u10-skins-grid" style="margin-bottom:14px;"></div>
        <h4 style="font-family:'Fredoka',sans-serif;color:#00f5ff;margin-bottom:7px;">✨ Auras Orbitales 3D</h4>
        <div class="codex-grid" id="u10-auras-grid"></div>
      `;
      const sGrid = body.querySelector('#u10-skins-grid');
      const aGrid = body.querySelector('#u10-auras-grid');

      U10.cosmetics.skins.forEach(sk => {
        const owned = state.unlockedSkins.includes(sk.id);
        const equipped = state.activeSkin === sk.id;
        const card = document.createElement('div');
        card.className = 'codex-card ' + (equipped ? 'ending-guide-card' : '');
        card.innerHTML = `
          <div class="codex-card-top">
            <div class="codex-card-title">${sk.name}</div>
            <span class="codex-pill ${equipped ? 'menta' : ''}">${equipped ? 'EQUIPADA' : sk.badge}</span>
          </div>
          <div class="codex-text">${sk.desc}</div>
          <button type="button" class="choice-btn ${equipped ? '' : 'accent'}" ${equipped ? 'disabled' : ''}>
            ${equipped ? '✅ Activa' : (owned ? '👕 Equipar' : `💵 Comprar ($${sk.price})`)}
          </button>
        `;
        const btn = card.querySelector('button');
        if (btn && !equipped) btn.onclick = () => { U10.cosmetics.unlockOrEquipSkin(sk.id); this.render(true); };
        sGrid.appendChild(card);
      });

      U10.cosmetics.auras.forEach(au => {
        const owned = state.unlockedAuras.includes(au.id);
        const equipped = state.activeAura === au.id;
        const card = document.createElement('div');
        card.className = 'codex-card ' + (equipped ? 'electro-card' : '');
        card.innerHTML = `
          <div class="codex-card-top">
            <div class="codex-card-title">${au.name}</div>
            <span class="codex-pill ${equipped ? 'cyan' : ''}">${equipped ? 'ACTIVA' : (owned ? 'TUYA' : `$${au.price}`)}</span>
          </div>
          <div class="codex-text">${au.desc}</div>
          <button type="button" class="choice-btn ${equipped ? '' : 'cyan'}" ${equipped ? 'disabled' : ''}>
            ${equipped ? '✅ Equipada' : (owned ? '✨ Equipar Aura' : `💵 Comprar ($${au.price})`)}
          </button>
        `;
        const btn = card.querySelector('button');
        if (btn && !equipped) btn.onclick = () => { U10.cosmetics.unlockOrEquipAura(au.id); this.render(true); };
        aGrid.appendChild(card);
      });
    },

    renderTravel(body) {
      const destinations = [
        { icon: '🏟️', name: 'Gran Domo Central', desc: 'Corazón del CBTIS 011 y reunión de la banda.', fn: () => this.tpEarth(2, 0, 20, 'Gran Domo Central') },
        { icon: '🚀', name: 'Plataforma Cohete Cuvontes', desc: `Cohete Lunar (${state.moonPartsSet.size}/3 piezas).`, fn: () => this.tpEarth(76, 0, -75, 'Plataforma Espacial Cuvontes') },
        { icon: '🌕', name: 'LA LUNA (Baja Gravedad)', desc: state.rocketBuilt ? '¡Cohete listo! Despega directo hacia el Emperador OVNI.' : 'Arma el Cohete (3 piezas o Express) para despegar.', fn: () => { this.close(); if (state.rocketBuilt) U10.moon.launchToMoon(); else this.tpEarth(76, 0, -75, 'Consola Espacial Cuvontes'); } },
        { icon: '🏛️', name: 'El Centro • Plaza Zaragoza', desc: 'Kiosko Histórico, Catedral de Hermosillo y Coyotas.', fn: () => this.tpEarth(0, 0.22, 204, 'El Centro (Plaza Zaragoza)') },
        { icon: '⛏️', name: 'Túnel de los Hombres Topo', desc: 'Caverna subterránea y Jefe EL REY TOPO (3 Fases).', fn: () => { this.close(); U10.moleTunnel.enterTunnel(); } },
        { icon: '🔥', name: 'El Inframundo del 011', desc: 'Fortaleza volcánica y Señor Demonio (5 Fases).', fn: () => { this.close(); if (typeof enterHell === 'function') enterHell(); } },
        { icon: '🏎️', name: 'Supercar Armado V8', desc: 'Alfredo Eguiarte — Torretas dobles, Pulso EMP y Circuito.', fn: () => this.tpEarth(-6, 0, 104, 'Supercar Armado V8') },
        { icon: '🎱', name: 'Plaza Dila & Billar El 011', desc: 'Billar Pro, OXXO 24h, Taquería, Pizza y Dogos.', fn: () => this.tpEarth(52, 0, 124, 'Plaza Dila / Billar El 011') },
        { icon: '⚡', name: 'Arena Electro Mateo', desc: 'Jefe Eléctrico de 4 Fases afuera de Talleres.', fn: () => this.tpEarth(24, 0, -44, 'Arena de Electro Mateo') },
        { icon: '🛹', name: 'Skatepark 011 & Fut 7', desc: 'Rampas Pro, Circuito Aéreo y Tanda de Penales.', fn: () => this.tpEarth(-72, 0, -20, 'Skatepark 011') },
        { icon: '💀', name: 'Arena del Juicio (El Calaca)', desc: 'Jefe oculto estilo Sans (5 Etapas).', fn: () => this.tpEarth(0, 0, -44, 'Arena del Juicio') },
        { icon: '🧠', name: 'PC Maldita (Alonso Psicópata)', desc: 'Jefe secreto BSOD (5 Etapas).', fn: () => this.tpEarth(26, 0, -42, 'PC Maldita') }
      ];

      body.innerHTML = `<div class="codex-grid" id="u10-travel-grid"></div>`;
      const grid = body.querySelector('#u10-travel-grid');
      destinations.forEach(d => {
        const card = document.createElement('div');
        card.className = 'codex-card';
        card.innerHTML = `
          <div class="codex-card-title">${d.icon} ${d.name}</div>
          <div class="codex-text">${d.desc}</div>
          <button type="button" class="choice-btn cyan" style="margin-top:4px;">📍 Viajar Ahora</button>
        `;
        card.querySelector('button').onclick = d.fn;
        grid.appendChild(card);
      });
    },

    tpEarth(x, y, z, label) {
      if (state.inCar && typeof exitCar === 'function') exitCar();
      if (state.inHell && typeof exitHell === 'function') exitHell();
      if (state.inMoon && U10.moon && typeof U10.moon.exitMoon === 'function') U10.moon.exitMoon();
      if (U10.isInTunnel() && U10.moleTunnel && typeof U10.moleTunnel.exitTunnel === 'function') U10.moleTunnel.exitTunnel();
      player.pos.set(x, y, z);
      player.velX = 0; player.velY = 0; player.velZ = 0;
      state.inCentro = z > 172;
      this.close();
      if (typeof audio !== 'undefined' && audio.playPortal) audio.playPortal();
      if (typeof showToast === 'function') showToast(`🚀 Viaje Rápido: ${label}`, '#00f5ff');
    },

    renderEvents(body) {
      body.innerHTML = `
        <h4 style="font-family:'Fredoka',sans-serif;color:#ffd166;margin-bottom:8px;">⚡ Eventos Dinámicos de Mundo Abierto</h4>
        <div class="codex-grid" style="margin-bottom:14px;">
          <div class="codex-card"><div class="codex-card-title">🌮🌧️ Lluvia de Tacos</div><div class="codex-text">Recoge 10 tacos cayendo del cielo (+$25 y +15 HP c/u).</div><button type="button" class="choice-btn accent" data-ev="taco_rain">▶ Iniciar</button></div>
          <div class="codex-card boss-card"><div class="codex-card-title">⚡🌑 Apagón Escolar</div><div class="codex-text">Repara 4 cajas de fusibles en la oscuridad (+$280).</div><button type="button" class="choice-btn accent" data-ev="blackout">▶ Iniciar</button></div>
          <div class="codex-card electro-card"><div class="codex-card-title">🛸🚨 Patrulla de Drones</div><div class="codex-text">Derriba 5 drones espía con tus armas o poderes.</div><button type="button" class="choice-btn accent" data-ev="drone_patrol">▶ Iniciar</button></div>
          <div class="codex-card hulk-card"><div class="codex-card-title">🚨🏃 Reto Moto Moto</div><div class="codex-text">Junta 8 Pases Dorados en 40 segundos.</div><button type="button" class="choice-btn accent" data-ev="moto_sprint">▶ Iniciar</button></div>
        </div>

        <h4 style="font-family:'Fredoka',sans-serif;color:#00f5ff;margin-bottom:8px;">🎮 Minijuegos Pro & Modo Circuito</h4>
        <div class="codex-grid">
          <div class="codex-card"><div class="codex-card-title">🏀 Torneo de Triples</div><div class="codex-text">Récord: <b>${state.hoopsBlitzBest || 0} pts</b> (45s contrarreloj).</div><button type="button" class="choice-btn cyan" id="u10-go-hoops">▶ Jugar</button></div>
          <div class="codex-card electro-card"><div class="codex-card-title">🛹 Circuito Aéreo Skate</div><div class="codex-text">10 aros flotantes sobre rampas del Skatepark.</div><button type="button" class="choice-btn cyan" id="u10-go-skate">▶ Jugar</button></div>
          <div class="codex-card hulk-card"><div class="codex-card-title">💻 Hackeo de Servidores</div><div class="codex-text">Victorias: <b>${state.hackTerminalWins || 0}</b> (+$240 y +45 Escudo).</div><button type="button" class="choice-btn cyan" id="u10-go-hack">▶ Hackear</button></div>
          <div class="codex-card boss-card"><div class="codex-card-title">🏁 Circuito Perimetral V8</div><div class="codex-text">12 aros turbo rodeando todo el CBTIS 011 (+$480).</div><button type="button" class="choice-btn cyan" id="u10-go-circuit">▶ Correr</button></div>
        </div>
      `;

      body.querySelectorAll('[data-ev]').forEach(btn => {
        btn.onclick = () => { this.close(); U10.worldEvents.launchByType(btn.dataset.ev); };
      });
      body.querySelector('#u10-go-hoops').onclick = () => { this.close(); U10.minigames.hoopsBlitz.start(); };
      body.querySelector('#u10-go-skate').onclick = () => { this.close(); U10.minigames.skateRings.start(); };
      body.querySelector('#u10-go-hack').onclick = () => { this.close(); U10.minigames.serverHack.launch(); };
      body.querySelector('#u10-go-circuit').onclick = () => { this.close(); U10.carCombat.startPerimeterTimeTrial(); };
    },

    renderStatsAndCredits(body) {
      const canEnd8 = Boolean(state.moonBossDefeated || state.lunarEndingUnlocked);
      body.innerHTML = `
        ${U10.stats.getSummaryHTML()}
        <div class="codex-card ending-guide-card" style="margin-top:12px;">
          <div class="codex-card-top">
            <div class="codex-card-title">👑🌕 Final 8 Secreto: Conquistador Lunar del CBTIS 011</div>
            <span class="codex-pill ${canEnd8 ? 'menta' : 'danger'}">${canEnd8 ? 'DESBLOQUEADO' : 'BLOQUEADO'}</span>
          </div>
          <div class="codex-text">
            Construye el Cohete de Cuvontes (3 piezas), viaja a LA LUNA y derrota las 5 Fases del Emperador OVNI Lunar.
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
            <button type="button" class="choice-btn accent" id="u10-launch-end8" ${canEnd8 ? '' : 'disabled'}>🎬 Ver Final 8 Secreto</button>
            <button type="button" class="choice-btn cyan" id="u10-cast-lunar" ${state.lunarGravityPower ? '' : 'disabled'}>🌕 Usar Pulso Lunar</button>
          </div>
        </div>

        <div class="codex-card" style="margin-top:10px;border-left-color:#ffd166;">
          <div class="codex-card-title">🎬 Créditos — CBTIS 011: Caos y Leyendas del Plantel</div>
          <div class="codex-text">
            <b>Ambientación:</b> CBTIS 011, Plaza Dila, Calle Alfredo Eguiarte, Plaza Zaragoza y Catedral — Hermosillo, Sonora, México.<br>
            <b>Protagonistas:</b> Jesús, Alonso, Frank y Rudolf.<br>
            <b>Versión del Motor:</b> Edición Unificada v8 (${U10.version}) • Three.js r128 + Web Audio Procedural.
          </div>
        </div>
      `;

      const b8 = body.querySelector('#u10-launch-end8');
      if (b8 && canEnd8) b8.onclick = () => { this.close(); U10.lunarEnding.trigger(); };
      const bL = body.querySelector('#u10-cast-lunar');
      if (bL && state.lunarGravityPower) bL.onclick = () => { this.close(); U10.moon.castLunarPulse(); };
    }
  };

  // ===============================================================================================
  // 3. CONTROLES TÁCTILES CONTEXTUALES (SIN SOLAPAMIENTOS)
  // ===============================================================================================
  U10.mobileExtras = {
    carTurretBtn: null,
    carEmpBtn: null,
    lunarBtn: null,

    initUI() {
      const container = document.getElementById('game-container') || document.body;

      if (!document.getElementById('btn-u10-car-turret')) {
        const bt = document.createElement('button');
        bt.id = 'btn-u10-car-turret';
        bt.type = 'button';
        Object.assign(bt.style, {
          position: 'fixed', bottom: '148px', right: '18px', zIndex: '47', display: 'none',
          padding: '10px 16px', borderRadius: '999px', border: '2px solid #ffd166',
          background: 'linear-gradient(135deg, #e63946, #7b1e32)', color: '#fff',
          fontFamily: "'Fredoka', sans-serif", fontSize: '0.84rem', fontWeight: '800',
          cursor: 'pointer', boxShadow: '0 6px 20px rgba(230,57,70,0.55)'
        });
        bt.textContent = '🔫 TORRETA [F]';
        bt.onclick = () => U10.carCombat.fireTurrets();
        container.appendChild(bt);
        this.carTurretBtn = bt;
      }

      if (!document.getElementById('btn-u10-car-emp')) {
        const be = document.createElement('button');
        be.id = 'btn-u10-car-emp';
        be.type = 'button';
        Object.assign(be.style, {
          position: 'fixed', bottom: '198px', right: '18px', zIndex: '47', display: 'none',
          padding: '10px 16px', borderRadius: '999px', border: '2px solid #ffffff',
          background: 'linear-gradient(135deg, #0077b6, #00f5ff)', color: '#090912',
          fontFamily: "'Fredoka', sans-serif", fontSize: '0.84rem', fontWeight: '900',
          cursor: 'pointer', boxShadow: '0 6px 20px rgba(0,245,255,0.55)'
        });
        be.textContent = '⚡ PULSO EMP [Q]';
        be.onclick = () => U10.carCombat.triggerCarEMP();
        container.appendChild(be);
        this.carEmpBtn = be;
      }

      if (!document.getElementById('btn-u10-lunar-pulse')) {
        const bl = document.createElement('button');
        bl.id = 'btn-u10-lunar-pulse';
        bl.type = 'button';
        Object.assign(bl.style, {
          position: 'fixed', bottom: '176px', right: '18px', zIndex: '47', display: 'none',
          padding: '9px 15px', borderRadius: '999px', border: '2px solid #ffd166',
          background: 'linear-gradient(135deg, #5a189a, #9b5de5)', color: '#ffffff',
          fontFamily: "'Fredoka', sans-serif", fontSize: '0.82rem', fontWeight: '800',
          cursor: 'pointer', boxShadow: '0 6px 20px rgba(155,93,229,0.58)'
        });
        bl.textContent = '🌕 PULSO LUNAR';
        bl.onclick = () => U10.moon.castLunarPulse();
        container.appendChild(bl);
        this.lunarBtn = bl;
      }
    },

    update() {
      if (typeof state === 'undefined') return;
      const inCineOrPhoto = (typeof cine !== 'undefined' && cine.active) || state.photoMode || !state.started;

      if (this.carTurretBtn) {
        this.carTurretBtn.style.display = (!inCineOrPhoto && state.inCar) ? 'block' : 'none';
      }
      if (this.carEmpBtn) {
        this.carEmpBtn.style.display = (!inCineOrPhoto && state.inCar) ? 'block' : 'none';
      }
      if (this.lunarBtn) {
        this.lunarBtn.style.display = (!inCineOrPhoto && !state.inCar && state.lunarGravityPower) ? 'block' : 'none';
      }
    }
  };

  // ===============================================================================================
  // 4. INTEGRACIÓN DE NUEVAS MISIONES EN LA GUÍA INTUITIVA 3D (seniorGuide)
  // ===============================================================================================
  U10.extendSeniorGuide = function () {
    if (typeof seniorGuide === 'undefined' || !seniorGuide || seniorGuide._u10Extended) return;
    seniorGuide._u10Extended = true;

    const _origGetMissions = seniorGuide.getMissions.bind(seniorGuide);
    seniorGuide.getMissions = function () {
      const list = _origGetMissions();

      if (!state.moonBossDefeated) {
        const nextPart = U10.moon && U10.moon.partPickups
          ? U10.moon.partPickups.find(p => !state.moonPartsSet.has(p.id))
          : null;
        if (nextPart && !state.rocketBuilt) {
          list.push({
            title: `🚀 Proyecto Espacial Cuvontes (${state.moonPartsSet.size}/3 Piezas)`,
            step: `Recoge "${nextPart.name}" en ${nextPart.place} (E).`,
            pos: nextPart.pos.clone(),
            color: 0x00f5ff
          });
        } else {
          list.push({
            title: '🌕 Misión Lunar: Emperador OVNI (5 Fases)',
            step: state.inMoon
              ? 'Acércate al Trono del Emperador OVNI Lunar (E) y destrózalo.'
              : 'Ve a la Plataforma Noreste (76, -78) para despegar a LA LUNA.',
            pos: state.inMoon
              ? new THREE.Vector3(U10.CONFIG.MOON_CENTER.x, U10.CONFIG.MOON_CENTER.y, U10.CONFIG.MOON_CENTER.z - 6)
              : new THREE.Vector3(76, 0, -78.5),
            color: 0x9b5de5
          });
        }
      }

      if (!state.moleBossDefeated) {
        const inTun = U10.isInTunnel();
        list.push({
          title: '⛏️ Túnel Subterráneo: El Rey Topo (3 Fases)',
          step: inTun
            ? 'Derrota a los Hombres Topo y al Rey Topo en la caverna.'
            : 'Baja por la Alcantarilla Secreta del patio norte (-8, -48) con E.',
          pos: inTun
            ? U10.moleTunnel.boss.pos.clone()
            : new THREE.Vector3(-8, 0, -48),
          color: 0xffb703
        });
      }

      if (!state.catedralEggFound) {
        list.push({
          title: '🏛️ Visita El Centro de Hermosillo',
          step: 'Cruza al sur de Plaza Dila hacia Plaza Zaragoza y toca la campana de Catedral (E).',
          pos: new THREE.Vector3(-29.5, 0.22, 220),
          color: 0xffd166
        });
      }

      return list;
    };
  };

  // ===============================================================================================
  // 5. REGISTRO DE PARTE 7 Y BOOT MAESTRO (SIN BUCLES rAF DUPLICADOS)
  // ===============================================================================================
  U10.modules.part7 = {
    init() {
      U10.lunarEnding.install();
      U10.mobileExtras.initUI();
      U10.extendSeniorGuide();
      U10.log('part7', 'Final 8, Centro de Control F9 y botones táctiles contextuales listos.');
    },
    update() {
      U10.mobileExtras.update();
    }
  };

  U10.updateFrame = function (dt, elapsed) {
    if (!U10.booted) return;
    const order = ['part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7'];
    for (let i = 0; i < order.length; i++) {
      const mod = U10.modules[order[i]];
      if (mod && typeof mod.update === 'function') {
        U10.safe(`update.${order[i]}`, () => mod.update(dt, elapsed));
      }
    }
  };

  U10.bootAll = function () {
    if (U10.booted) return;
    U10.booted = true;

    const order = ['part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7'];
    order.forEach(key => {
      const mod = U10.modules[key];
      if (mod && typeof mod.init === 'function') {
        U10.safe(`init.${key}`, () => mod.init());
      }
    });

    window.MEJORAS_V8_LOADED = true;
    U10.log('boot', `CBTIS 011 Edición Unificada v8 (${U10.version}) inicializado.`);
    if (typeof showToast === 'function') {
      showToast('🚀✨ Extensiones v8 activadas: La Luna, El Centro, Túnel Topo, Torretas y F9.', '#00f5ff');
    }
  };
})();
// =================================================================================================
// FIN DE JS/MEJORAS_Y_PULIMIENTO.JS — EDICIÓN UNIFICADA v8 (PARTES 1 A 7 COMPLETAS)
// =================================================================================================