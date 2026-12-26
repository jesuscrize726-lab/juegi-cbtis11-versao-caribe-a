// =================================================================================================
// CBTIS 011 — MÓDULO SUKUNA [5/5]: TIENDA ($2,500 • 1 USO) + BUFF x5 VIDA BOSSES (sukuna_integration.js)
// =================================================================================================
window.SUKUNA_SYS = (() => {
  const SUKUNA_PRICE = 2500;       // El ataque más caro de toda la tienda (1 solo uso)
  const BOSS_HP_MULTIPLIER = 5;    // Multiplicador x5 de vida a todos los bosses
  const SANS_DODGE_MULT = 3;       // Para El Calaca (que funciona por esquives): 35 -> 105 esquives

  let btnEl = null;

  // Asegurar propiedades en el estado global
  function ensureState() {
    if (typeof state === 'undefined') return;
    if (typeof state.sukunaOwned === 'undefined') state.sukunaOwned = false;
    if (typeof state.sukunaActive === 'undefined') state.sukunaActive = false;
    if (typeof state.sukunaUsesTotal === 'undefined') state.sukunaUsesTotal = 0;
  }

  // Botón flotante dedicado (posicionado encima del botón de KAMEJA para no encimarse)
  function initUI() {
    if (btnEl) return;
    const container = document.getElementById('game-container') || document.body;
    const b = document.createElement('button');
    b.id = 'btn-sukuna-cast';
    Object.assign(b.style, {
      position: 'fixed',
      bottom: '124px',
      right: '18px',
      zIndex: '48',
      display: 'none',
      background: 'linear-gradient(135deg, #2b0007, #c90024, #090002)',
      color: '#fff0f3',
      border: '2.5px solid #ff2a4b',
      borderRadius: '999px',
      padding: '10px 18px',
      fontFamily: "'Fredoka', sans-serif",
      fontSize: '0.9rem',
      fontWeight: '900',
      cursor: 'pointer',
      letterSpacing: '0.5px',
      boxShadow: '0 0 28px rgba(255, 0, 43, 0.9), inset 0 0 12px rgba(255, 42, 75, 0.5)'
    });
    b.innerHTML = '⛩️ DOMINIO SUKUNA [U]';
    b.onclick = () => triggerSukunaDomain();
    container.appendChild(b);
    btnEl = b;
  }

  function refreshBtn() {
    if (!btnEl) initUI();
    ensureState();
    const visible = !!(
      typeof state !== 'undefined' &&
      state.started &&
      state.sukunaOwned &&
      !state.inCar &&
      !(typeof cine !== 'undefined' && cine.active)
    );
    btnEl.style.display = visible ? 'block' : 'none';
  }

  // Daño progresivo en 4 oleadas (Total base ~3,400 daño — brutal contra bosses x5 HP)
  function applyWaveDamage(waveNumber) {
    const mult = (typeof getDmgMult === 'function') ? getDmgMult() : 1;
    const waveDmg = Math.round((waveNumber === 4 ? 1150 : 750) * mult);
    let hits = 0;

    if (typeof bully !== 'undefined' && bully && bully.active) {
      damageBully(waveDmg); hits++;
    }
    if (typeof hulkBoss !== 'undefined' && hulkBoss && hulkBoss.active) {
      damageHulk(waveDmg); hits++;
    }
    if (typeof electroBoss !== 'undefined' && electroBoss && electroBoss.active) {
      if (typeof electroGenerators !== 'undefined') {
        electroGenerators.forEach((g, idx) => { if (g.alive) damageElectroGenerator(idx, 9999); });
      }
      damageElectroMateo(waveDmg); hits++;
    }
    if (typeof psychoAlonso !== 'undefined' && psychoAlonso && psychoAlonso.active) {
      if (typeof psychoClones !== 'undefined') psychoClones.forEach(c => { c.hp = 0; });
      damagePsychoAlonso(waveDmg); hits++;
    }
    if (typeof sansBoss !== 'undefined' && sansBoss && sansBoss.active) {
      // Cada oleada de cortes agota 10 esquives de El Calaca (40 en total)
      for (let s = 0; s < 10; s++) {
        if (sansBoss.active) { sansBoss.dodgeCD = 0; tryHitSans(waveDmg); }
      }
      hits++;
    }
    if (typeof state !== 'undefined' && state.inHell) {
      if (typeof hellImps !== 'undefined') {
        hellImps.forEach((imp, i) => { if (imp.alive) { damageHellImp(i, waveDmg); hits++; } });
      }
      if (typeof hellDemon !== 'undefined' && hellDemon && hellDemon.alive) {
        damageHellDemon(waveDmg); hits++;
      }
    }
    if (typeof state !== 'undefined' && state.ufoActive) {
      if (typeof ufoDrones !== 'undefined') {
        for (let i = ufoDrones.length - 1; i >= 0; i--) damageDrone(i, waveDmg);
      }
      if (typeof damageUfo === 'function') damageUfo(waveDmg);
      hits++;
    }
    if (typeof cafeZombies !== 'undefined') {
      for (let i = cafeZombies.length - 1; i >= 0; i--) { damageCafeZombie(i, waveDmg); hits++; }
    }

    if (hits > 0 && typeof styleSys !== 'undefined' && waveNumber === 4) {
      styleSys.add(750, '⛩️ ¡RELICARIO MALDITO!');
    }
    if (typeof spawnFloatingNum === 'function') {
      spawnFloatingNum(
        player.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 2.8 + waveNumber * 0.4, (Math.random() - 0.5) * 3)),
        `⚔️ CORTE OLA ${waveNumber}: -${waveDmg}`,
        '#ff002b'
      );
    }
  }

  // Activación del poder (consume el único uso comprado)
  function triggerSukunaDomain() {
    ensureState();
    if (!state.started || state.inCar || (typeof isDialogueOpen !== 'undefined' && isDialogueOpen) || (typeof cine !== 'undefined' && cine.active)) return;
    if (!state.sukunaOwned) {
      showToast(`🔒 No tienes el Dominio de Sukuna. Cómpralo en la Tienda (B) por $${SUKUNA_PRICE.toLocaleString()}.`, "#ff002b");
      return;
    }

    if (typeof window.purgeAllCinematicFX === 'function') window.purgeAllCinematicFX('sukuna_domain');

    // Orientar hacia el jefe activo automáticamente
    const activeTgt = (typeof getActiveCombatTarget === 'function') ? getActiveCombatTarget() : null;
    if (activeTgt && activeTgt.pos) {
      const toT = activeTgt.pos.clone().sub(player.pos);
      player.rotY = Math.atan2(toT.x, toT.z);
    }

    state.sukunaOwned = false;
    state.sukunaActive = true;
    state.sukunaUsesTotal++;
    refreshBtn();

    window.SUKUNA_CINE.startDomainSequence(() => {
      state.sukunaActive = false;
      showToast(`⛩️ ¡Dominio de Sukuna consumido! Vuelve a comprarlo en la Tienda (B) por $${SUKUNA_PRICE.toLocaleString()} si lo ocupas de nuevo.`, "#ff2a4b");
      if (typeof updateHUD === 'function') updateHUD();
    });
  }

  // ==================== MULTIPLICADOR x5 DE VIDA PARA TODOS LOS BOSSES ====================
  function scaleBossObj(boss, label) {
    if (!boss || boss._hp5xApplied) return;
    if (typeof boss.maxHp === 'number' && boss.maxHp > 0) {
      const baseMax = boss.maxHp;
      boss.maxHp = Math.round(baseMax * BOSS_HP_MULTIPLIER);
      boss.hp = boss.maxHp;
      boss._hp5xApplied = true;
      boss._scaledMaxHp = boss.maxHp;
      if (boss.active && typeof updateBossBar === 'function') {
        updateBossBar(boss.hp, boss.maxHp);
      }
    }
  }

  function applyBoss5xHP() {
    // 1. Escalar bosses ya instanciados en el mapa
    if (typeof bully !== 'undefined' && bully) scaleBossObj(bully, 'Fer');
    if (typeof hulkBoss !== 'undefined' && hulkBoss) scaleBossObj(hulkBoss, 'Hulk Rudolf');
    if (typeof hellDemon !== 'undefined' && hellDemon) scaleBossObj(hellDemon, 'Señor Demonio');
    if (typeof electroBoss !== 'undefined' && electroBoss) scaleBossObj(electroBoss, 'Electro Mateo');
    if (typeof psychoAlonso !== 'undefined' && psychoAlonso) scaleBossObj(psychoAlonso, 'Alonso Psicópata');

    // 2. Envolver las funciones de inicio de pelea para garantizar x5 aunque reinicien su vida
    const wrapBossStart = (fnName, getter) => {
      if (typeof window[fnName] === 'function' && !window[fnName]._hp5xWrapped) {
        const orig = window[fnName];
        window[fnName] = function (...args) {
          const res = orig.apply(this, args);
          const b = getter();
          if (b) {
            if (!b._hp5xApplied || b.maxHp !== b._scaledMaxHp) {
              b._hp5xApplied = false;
              scaleBossObj(b, fnName);
            }
            if (typeof updateBossBar === 'function') updateBossBar(b.hp, b.maxHp);
          }
          return res;
        };
        window[fnName]._hp5xWrapped = true;
      }
    };

    wrapBossStart('startBullyFight', () => (typeof bully !== 'undefined' ? bully : null));
    wrapBossStart('startHulkFight', () => (typeof hulkBoss !== 'undefined' ? hulkBoss : null));
    wrapBossStart('startElectroMateoFight', () => (typeof electroBoss !== 'undefined' ? electroBoss : null));
    wrapBossStart('startPsychoAlonsoFight', () => (typeof psychoAlonso !== 'undefined' ? psychoAlonso : null));

    // Escalar esquives de El Calaca (Sans)
    if (typeof window.startSansFight === 'function' && !window.startSansFight._hp5xWrapped) {
      const origSans = window.startSansFight;
      window.startSansFight = function (...args) {
        const res = origSans.apply(this, args);
        if (typeof sansBoss !== 'undefined' && sansBoss) {
          const baseDodges = sansBoss._baseMaxDodges || sansBoss.maxDodges || 35;
          const scaledDodges = Math.round(baseDodges * SANS_DODGE_MULT);
          if (sansBoss.maxDodges !== scaledDodges) {
            sansBoss._baseMaxDodges = baseDodges;
            sansBoss.maxDodges = scaledDodges;
            sansBoss.dodgesLeft = scaledDodges;
          } else if (sansBoss.dodgesLeft <= 0) {
            sansBoss.dodgesLeft = scaledDodges;
          }
          sansBoss._hp5xApplied = true;
          if (typeof updateBossBar === 'function') updateBossBar(sansBoss.dodgesLeft, sansBoss.maxDodges);
          const titleEl = document.getElementById('boss-title');
          if (titleEl) titleEl.textContent = `💀 EL CALACA (MODO PESADILLA • ${sansBoss.maxDodges} ESQUIVES)`;
        }
        return res;
      };
      window.startSansFight._hp5xWrapped = true;
    }

    // Escalar OVNI si aplica
    if (typeof state !== 'undefined' && typeof state.ufoMaxHp === 'number' && !state._ufo5xApplied) {
      state.ufoMaxHp = Math.round(state.ufoMaxHp * BOSS_HP_MULTIPLIER);
      state.ufoHp = state.ufoMaxHp;
      state._ufo5xApplied = true;
    }
  }

  // ==================== INTEGRACIÓN CON TIENDA (B) Y CINEMÁTICAS ====================
  function hookShopAndCinematics() {
    ensureState();
    initUI();

    // 1. Agregar Dominio de Sukuna al catálogo como el ítem MÁS CARO ($2,500)
    if (typeof SHOP_CATALOG !== 'undefined' && !SHOP_CATALOG.some(i => i.id === 'sukuna_domain')) {
      SHOP_CATALOG.push({
        id: 'sukuna_domain',
        name: '⛩️ DOMINIO DE SUKUNA: RELICARIO MALDITO (Tecla U • 1 Uso)',
        desc: 'EL ATAQUE MÁS CARO Y SUPREMO. Oscurece todo el mundo, invoca el Templo de Bocas y Cráneos Bovinos y desata una lluvia infernal de cortes (1 solo uso por compra).',
        price: SUKUNA_PRICE
      });
    }

    // 2. Envolver openShop respetando KAMEJA y todos los demás artículos
    if (typeof window.openShop === 'function' && !window.openShop._sukunaWrapped) {
      window.openShop = function () {
        const disc = state.charId === 2 ? 0.75 : 1.0;
        document.getElementById('shop-money').textContent = state.money;
        document.getElementById('shop-discount').textContent = disc < 1 ? '(25% desc. por Frank!)' : '';
        const list = document.getElementById('shop-list');
        list.innerHTML = '';

        SHOP_CATALOG.forEach(it => {
          const isFullHp = (it.id === 'pizza' && state.hp >= state.maxHp);
          const isFullShield = (it.id === 'shield' && state.shield >= 100);
          const isKamejaReady = (it.id === 'kameja' && state.kamejaOwned);
          const isSukunaReady = (it.id === 'sukuna_domain' && state.sukunaOwned);
          const owned = (it.isWep && state.weapons[it.isWep]) || (it.id === 'pyro' && state.pyroKit) || (it.id === 'skate' && state.skateboardOwned);
          const blocked = owned || isFullHp || isFullShield || isKamejaReady || isSukunaReady;

          // KAMEJA ($1,200) y SUKUNA ($2,500) mantienen precio fijo élite
          const fixedPrice = (it.id === 'kameja' || it.id === 'sukuna_domain');
          const p = fixedPrice ? it.price : Math.round(it.price * disc);

          const row = document.createElement('div');
          row.className = 'shop-item';
          if (it.id === 'kameja') row.style.border = '2px solid #00f5ff';
          if (it.id === 'sukuna_domain') {
            row.style.border = '2.5px solid #ff002b';
            row.style.background = 'linear-gradient(135deg, rgba(45,0,10,0.92), rgba(14,0,4,0.96))';
            row.style.boxShadow = '0 0 18px rgba(255,0,43,0.42)';
          }
          row.innerHTML = `<div><b>${it.name}</b><p>${it.desc}</p></div>`;

          const btn = document.createElement('button');
          btn.className = 'choice-btn' + (!blocked && state.money >= p ? ' accent' : '');
          btn.textContent = isSukunaReady
            ? 'LISTO [TECLA U]'
            : (isKamejaReady
              ? 'LISTO [TECLA O]'
              : (owned ? 'COMPRADO' : (isFullHp ? 'VIDA LLENA' : (isFullShield ? 'ESCUDO LLENO' : `$${p}`))));
          btn.disabled = blocked || state.money < p;

          btn.onclick = () => {
            state.money -= p;
            if (typeof audio !== 'undefined' && audio.playMoney) audio.playMoney();
            if (it.isWep) unlockWeapon(it.isWep, it.name);
            else if (it.id === 'sukuna_domain') {
              state.sukunaOwned = true;
              refreshBtn();
              window.SUKUNA_AUDIO.playShrineBell();
              showToast("⛩️🩸 ¡DOMINIO DE SUKUNA LISTO! Presiona [U] o el botón rojo para abrir el Relicario Maldito.", "#ff002b");
            }
            else if (it.id === 'kameja') {
              state.kamejaOwned = true;
              if (typeof kamejaSys !== 'undefined') kamejaSys.refreshBtn();
              if (audio.playFanfare) audio.playFanfare();
              showToast("🔥⚡ ¡KAMEJA COMPRADO! Presiona [O] para lanzarlo.", "#00f5ff");
            }
            else if (it.id === 'skate') { state.skateboardOwned = true; toggleSkateboard(); showToast("🛹 ¡Patineta Pro desbloqueada! Presiona K.", "#00f5d4"); }
            else if (it.id === 'pizza') { state.hp = state.maxHp; showToast("🍕 ¡Vida al 100%!", "#06d6a0"); }
            else if (it.id === 'shield') { state.shield = 100; showToast("🛡️ ¡Escudo al 100%!", "#4cc9f0"); }
            else if (it.id === 'energy') { player.energyDrinkTimer = 30; showToast("⚡ ¡Turbo de velocidad x1.5!", "#ffd166"); }
            else if (it.id === 'pyro') { state.pyroKit = true; showToast("🧨 ¡Pirotecnia lista!", "#ef476f"); }
            updateHUD();
            window.openShop();
          };

          row.appendChild(btn);
          list.appendChild(row);
        });
        document.getElementById('shop-modal').classList.add('open');
      };
      window.openShop._sukunaWrapped = true;
    }

    // 3. Conectar cinemática 'sukuna_domain' al director de cinemáticas
    const prevUpdateCine = window.updateCinematicV3 || window.updateCinematic;
    if (prevUpdateCine && !prevUpdateCine._sukunaCineWrapped) {
      const wrapped = function (dt) {
        if (typeof cine !== 'undefined' && cine && cine.active && cine.type === 'sukuna_domain') {
          window.SUKUNA_CINE.tickCinematic(dt);
          return;
        }
        return prevUpdateCine(dt);
      };
      wrapped._sukunaCineWrapped = true;
      window.updateCinematicV3 = window.updateCinematic = wrapped;
    }

    // 4. Atajo de teclado [U]
    window.addEventListener('keydown', e => {
      if (e.code === 'KeyU' && state.started && !(typeof isDialogueOpen !== 'undefined' && isDialogueOpen) && !(typeof cine !== 'undefined' && cine.active)) {
        triggerSukunaDomain();
      }
    });

    // 5. Aplicar Buff x5 a todos los bosses + vigilante ligero
    applyBoss5xHP();
    setInterval(() => {
      refreshBtn();
      applyBoss5xHP();
    }, 350);
  }

  // Espera a que personajes.js termine su inicialización (620ms) antes de engancharse encima
  window.addEventListener('load', () => {
    // Corre después de los puentes de cinemática U10.
    setTimeout(hookShopAndCinematics, 1450);
  });

  return {
    triggerSukunaDomain,
    applyWaveDamage,
    refreshBtn,
    BOSS_HP_MULTIPLIER
  };
})();
