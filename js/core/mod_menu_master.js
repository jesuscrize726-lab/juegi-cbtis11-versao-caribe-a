// =================================================================================================
// CBTIS 011 — MOD MENU MAESTRO + BLINDAJE DE CINEMÁTICAS, TIME STOP Y MODO FOTO
// (js/core/mod_menu_master.js)
// =================================================================================================
window.MOD_MENU_MASTER = (() => {
  'use strict';

  const DIO_ATTACK_LABELS = [
    { key: 'muda',             label: '👊 Ráfaga MUDA MUDA' },
    { key: 'knives',           label: '🔪 Cuchillos en Abanico' },
    { key: 'worldDash',        label: '⚡ Embestida The World + Onda' },
    { key: 'teleportBackstab', label: '🌀 Teletransporte Detrás' },
    { key: 'chronoPillars',    label: '🏛️ Pilares del Juicio Temporal' },
    { key: 'heavenKnives',     label: '✨ Lluvia Celestial de Cuchillos' },
    { key: 'roadRoller',       label: '🚜 Rodillo Aplastante' },
    { key: 'zaWarudo',         label: '⏱️ ZA WARUDO (Detener Tiempo)' },
    { key: 'eyeBeams',         label: '👁️ Space Ripper Stingy Eyes' }
  ];

  // ==================== 1. LIMPIEZA GLOBAL BLINDADA (CERO EMPALMES DE PODERES) ====================
  function purgeAllCinematicFX(keepType = null) {
    if (keepType !== 'sukuna_domain') {
      if (window.SUKUNA_CINE && window.SUKUNA_CINE.cleanupDomain) window.SUKUNA_CINE.cleanupDomain();
      if (window.SUKUNA_SLASHES && window.SUKUNA_SLASHES.hideOverlay) window.SUKUNA_SLASHES.hideOverlay();
    }
    if (keepType !== 'kamehameha_fp') {
      if (window.KAMEHAMEHA_FP && window.KAMEHAMEHA_FP.forceCleanup) window.KAMEHAMEHA_FP.forceCleanup();
    }
    if (!keepType || !(window.DIO_CINE && window.DIO_CINE.isDioCinematicType(keepType))) {
      if (window.DIO_CINE && window.DIO_CINE.cleanupCineProps) window.DIO_CINE.cleanupCineProps();
    }
    if (window.DIO_AI && window.DIO_AI.forceExitDioTimeStop) {
      window.DIO_AI.forceExitDioTimeStop(false);
    }
    if (window.TIME_MGR) {
      window.TIME_MGR.clearEffect('dio_enemy_timestop', false);
      if (keepType !== 'kamehameha_fp') window.TIME_MGR.clearEffect('kamehameha_impact_slowmo', false);
    }
    if (window.NEON_VFX) {
      window.NEON_VFX.clearParticles();
      const keep = ['dio_neon_layer'];
      if (keepType === 'sukuna_domain') keep.push('sukuna_domain_vfx');
      if (keepType === 'kamehameha_fp') keep.push('kamehameha_fp_layer');
      window.NEON_VFX.clearLayersExcept(keep);
    }
    disableAccidentalPhotoMode();
  }
  window.purgeAllCinematicFX = purgeAllCinematicFX;

  // ==================== 2. PARCHES DE UI: DOBLE TÍTULO, SUBTÍTULOS Y MARCO MODO FOTO ====================
  function injectCinematicUIFixes() {
    if (document.getElementById('cbtis-cine-ui-fix-css')) return;
    const style = document.createElement('style');
    style.id = 'cbtis-cine-ui-fix-css';
    style.textContent = `
      /* Un solo título limpio en cinemáticas */
      #cine-tag-badge, #cine-chapter-card, #cine-title-card, .v7-cine-title, #v7-cine-banner {
        display: none !important;
      }
      /* Separa la insignia del hablante del subtítulo para que nunca se encimen */
      #cine-subtitle-box, .cine-subtitle-box, #cine-sub-wrap {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        gap: 6px !important;
        padding: 10px 20px !important;
        z-index: 62 !important;
      }
      #cine-speaker-pill, #cine-speaker, .cine-speaker-pill, #cine-sub-speaker {
        position: static !important;
        transform: none !important;
        margin: 0 auto 2px auto !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
      }
      #cine-sub, #cine-sub-text, .cine-sub-text {
        position: static !important;
        margin-top: 0 !important;
        text-align: center !important;
        line-height: 1.35 !important;
      }
      /* Oculta siempre el marco dorado y cuadrícula del Modo Foto durante cinemáticas o modales */
      body.cine-active #photo-mode-overlay,
      body.cine-active #photo-overlay,
      body.cine-active .photo-mode-frame,
      body.cine-active #photo-mode-hint,
      body.cine-active #photo-hint,
      body.cinematic-mode #photo-mode-hint,
      body.cinematic-mode #photo-hint,
      body.cinematic-mode #game-container::before,
      body.cine-active #game-container::before,
      body.modal-open #photo-mode-overlay,
      body.modal-open #photo-overlay,
      body.modal-open .photo-mode-frame {
        display: none !important;
        opacity: 0 !important;
      }
    `;
    document.head.appendChild(style);
    const subtitleWrap = document.getElementById('cine-sub-wrap');
    const speaker = document.getElementById('cine-speaker-pill');
    if (subtitleWrap && speaker && speaker.parentElement !== subtitleWrap) subtitleWrap.prepend(speaker);
  }

  function disableAccidentalPhotoMode() {
    if (typeof state !== 'undefined' && state) {
      if (state.photoMode) state.photoMode = false;
      if (typeof window.photoMode !== 'undefined') window.photoMode = false;
    }
    document.body.classList.remove('photo-mode', 'in-photo-mode');
    ['photo-mode-overlay', 'photo-overlay', 'photo-mode-hint', 'photo-hint', 'photo-frame'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.classList.remove('active', 'open');
        el.style.display = 'none';
      }
    });
  }

  function installPhotoModeGuard() {
    if (window._photoModeGuardInstalled) return;
    window._photoModeGuardInstalled = true;
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'KeyP') return;
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      const inInput = (tag === 'input' || tag === 'textarea' || tag === 'select');
      const modalOpen = document.body.classList.contains('modal-open') || !!document.querySelector('.modal-overlay.open');
      const inCine = (typeof cine !== 'undefined' && cine && cine.active);
      if (inInput || modalOpen || inCine) {
        e.stopImmediatePropagation();
      }
    }, true);
  }

  // ==================== 3. BLINDAJE DE startCinematic Y updateCinematic CONTRA dt = 0 ====================
  function installCinematicSafetyWrappers() {
    if (typeof window.startCinematic === 'function' && !window.startCinematic._mmSafeWrapped) {
      const origStart = window.startCinematic;
      window.startCinematic = function (type, ...rest) {
        purgeAllCinematicFX(type);
        document.body.classList.add('cine-active');
        return origStart.call(this, type, ...rest);
      };
      window.startCinematic._mmSafeWrapped = true;
    }

    if (typeof window.endCinematic === 'function' && !window.endCinematic._mmSafeWrapped) {
      const origEnd = window.endCinematic;
      window.endCinematic = function () {
        document.body.classList.remove('cine-active');
        return origEnd.apply(this, arguments);
      };
      window.endCinematic._mmSafeWrapped = true;
    }

    // Garantiza que ninguna cinemática reciba dt = 0 aunque TIME_MGR tenga player = 0
    const prevUpd = window.updateCinematicV3 || window.updateCinematic;
    if (prevUpd && !prevUpd._mmRawDtGuard) {
      const safeUpd = function (dt) {
        const realDt = (dt && dt > 0.0005)
          ? dt
          : (window.TIME_MGR ? window.TIME_MGR.getLastRawDt() : 0.016);
        return prevUpd.call(this, realDt);
      };
      safeUpd._mmRawDtGuard = true;
      window.updateCinematicV3 = window.updateCinematic = safeUpd;
    }
  }

  // ==================== 4. MOD MENU MAESTRO EXTENDIDO SOBRE papayaVaultSys ====================
  function getVault() {
    if (typeof papayaVaultSys !== 'undefined' && papayaVaultSys) return papayaVaultSys;
    if (window.papayaVaultSys) return window.papayaVaultSys;
    return null;
  }

  function restoreAllDefaults() {
    if (window.DIO_AI && window.DIO_AI.restoreDefaults) window.DIO_AI.restoreDefaults();
    if (window.KAMEHAMEHA_FP && window.KAMEHAMEHA_FP.restoreDefaults) window.KAMEHAMEHA_FP.restoreDefaults();
    if (window.NEON_VFX && window.NEON_VFX.setQuality) window.NEON_VFX.setQuality('alta');
    purgeAllCinematicFX(null);
    if (typeof showToast === 'function') {
      showToast('♻️ Valores restaurados (DIO Normal 16,500 HP, Kamehameha $5,000 / 60s, VFX Alta).', '#06d6a0');
    }
  }

  function injectMasterControls(bodyEl, rerenderFn) {
    if (!bodyEl) return;
    const oldSec = bodyEl.querySelector('#mod-menu-master-ext');
    if (oldSec) oldSec.remove();

    const dioCfg = window.DIO_AI ? window.DIO_AI.config : null;
    const kfpCfg = window.KAMEHAMEHA_FP ? window.KAMEHAMEHA_FP.config : null;
    const vfxInfo = window.NEON_VFX ? window.NEON_VFX.getQuality() : { user: 'alta', effective: 'alta', fps: 60, activeParticles: 0 };

    const wrap = document.createElement('div');
    wrap.id = 'mod-menu-master-ext';
    wrap.style.marginTop = '14px';
    wrap.style.paddingTop = '12px';
    wrap.style.borderTop = '2px solid rgba(255, 214, 10, 0.45)';

    wrap.innerHTML = `
      <h4 style="font-family:'Fredoka',sans-serif;color:#00f5ff;margin:0 0 8px;">
        ⚡ MOD MENU MAESTRO — PRUEBAS RÁPIDAS ULTRA
      </h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <button type="button" class="choice-btn accent" id="mm-spawn-dio">⏳ Invocar DIO (Jefe Final)</button>
        <button type="button" class="choice-btn" id="mm-cast-sukuna" style="border:1.5px solid #ff003c;color:#ff8fa3;">⛩️ Probar Sukuna (18s)</button>
        <button type="button" class="choice-btn" id="mm-cast-kfp" style="border:1.5px solid #00f5ff;color:#00f5ff;">💠 Probar Kamehameha FP (20s)</button>
        <button type="button" class="choice-btn" id="mm-cast-zw" style="border:1.5px solid #ffd60a;color:#ffd60a;">⏱️ Probar ZA WARUDO [0]</button>
        <button type="button" class="choice-btn" id="mm-clean-fx" style="border:1.5px solid #06d6a0;color:#06d6a0;">🧹 Limpiar Todo FX</button>
      </div>

      <h4 style="font-family:'Fredoka',sans-serif;color:#ffd60a;margin:10px 0 6px;">
        ⏳ DIFICULTAD DE DIO (SOLO AFECTA A DIO)
      </h4>
      <div class="papaya-grid">
        ${['facil', 'normal', 'dificil', 'pesadilla'].map(lvl => {
          const labels = {
            facil: '🟢 Fácil (11,000 HP)',
            normal: '🟡 Normal (16,500 HP)',
            dificil: '🟠 Difícil (22,500 HP + Combos)',
            pesadilla: '🔴 Pesadilla (30,000 HP + Counter)'
          };
          const isSel = dioCfg && dioCfg.difficulty === lvl;
          return `<button type="button" class="papaya-chip ${isSel ? 'active' : ''}" data-mm-diff="${lvl}"><span>${labels[lvl]}</span><span>${isSel ? 'ACTIVA' : ''}</span></button>`;
        }).join('')}
      </div>

      <h4 style="font-family:'Fredoka',sans-serif;color:#ffea00;margin:12px 0 6px;">
        🎛️ ACTIVAR / DESACTIVAR ATAQUES DE DIO Y KAMEHAMEHA FP
      </h4>
      <div class="papaya-grid">
        ${DIO_ATTACK_LABELS.map(item => {
          const on = dioCfg ? !!dioCfg.enabledAttacks[item.key] : true;
          return `<button type="button" class="papaya-chip ${on ? 'active' : ''}" data-mm-dio-atk="${item.key}"><span>${item.label}</span><span>${on ? 'ON' : 'OFF'}</span></button>`;
        }).join('')}
        <button type="button" class="papaya-chip ${kfpCfg && kfpCfg.enabled ? 'active' : ''}" id="mm-tog-kfp">
          <span>💠 Kamehameha Full Power</span><span>${kfpCfg && kfpCfg.enabled ? 'ON' : 'OFF'}</span>
        </button>
      </div>

      <h4 style="font-family:'Fredoka',sans-serif;color:#00f5ff;margin:12px 0 6px;">
        💠 PARÁMETROS DEL KAMEHAMEHA FULL POWER (20s)
      </h4>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;background:rgba(0,20,48,0.65);border:1px solid rgba(0,245,255,0.38);border-radius:12px;padding:10px;">
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.8rem;font-weight:800;color:#e0fbff;">
          <span>Costo en Tienda ($): <b id="mm-kfp-cost-val" style="color:#00f5ff;">$${kfpCfg ? kfpCfg.cost : 5000}</b></span>
          <input type="number" id="mm-kfp-cost-inp" min="0" max="50000" step="250" value="${kfpCfg ? kfpCfg.cost : 5000}"
            style="background:#081224;border:1.5px solid #00f5ff;border-radius:8px;padding:6px 8px;color:#fff;font-weight:800;">
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.8rem;font-weight:800;color:#e0fbff;">
          <span>Cooldown (segundos): <b id="mm-kfp-cd-val" style="color:#00f5ff;">${kfpCfg ? kfpCfg.cooldown : 60}s</b></span>
          <input type="number" id="mm-kfp-cd-inp" min="0" max="300" step="5" value="${kfpCfg ? kfpCfg.cooldown : 60}"
            style="background:#081224;border:1.5px solid #00f5ff;border-radius:8px;padding:6px 8px;color:#fff;font-weight:800;">
        </label>
      </div>

      <h4 style="font-family:'Fredoka',sans-serif;color:#b5179e;margin:12px 0 6px;">
        ✨ CALIDAD DE EFECTOS NEÓN (FPS: ${vfxInfo.fps} • Partículas: ${vfxInfo.activeParticles}/400 • Efectiva: ${vfxInfo.effective.toUpperCase()})
      </h4>
      <div class="papaya-grid">
        ${['alta', 'media', 'baja'].map(q => {
          const labels = { alta: '🔥 Alta (400 + Bloom)', media: '⚡ Media (240 + Bloom)', baja: '💨 Baja (120 sin Bloom)' };
          const isSel = vfxInfo.user === q;
          return `<button type="button" class="papaya-chip ${isSel ? 'active' : ''}" data-mm-vfx="${q}"><span>${labels[q]}</span><span>${isSel ? 'ACTIVA' : ''}</span></button>`;
        }).join('')}
      </div>

      <div style="margin-top:12px;display:flex;justify-content:flex-end;">
        <button type="button" class="choice-btn" id="mm-restore-defaults" style="border:1.5px solid #06d6a0;color:#06d6a0;">
          ♻️ Restaurar valores por defecto
        </button>
      </div>
    `;

    bodyEl.appendChild(wrap);

    const vault = getVault();
    const closeMenu = () => { if (vault && vault.closeVault) vault.closeVault(); };

    wrap.querySelector('#mm-spawn-dio').onclick = () => {
      purgeAllCinematicFX(null);
      closeMenu();
      setTimeout(() => { if (window.DIO_AI) window.DIO_AI.startDioBossFight(false); }, 80);
    };
    wrap.querySelector('#mm-cast-sukuna').onclick = () => {
      purgeAllCinematicFX(null);
      if (typeof state !== 'undefined') state.sukunaOwned = true;
      closeMenu();
      setTimeout(() => { if (window.SUKUNA_SYS) window.SUKUNA_SYS.triggerSukunaDomain(); }, 80);
    };
    wrap.querySelector('#mm-cast-kfp').onclick = () => {
      purgeAllCinematicFX(null);
      if (typeof state !== 'undefined') state.kamehamehaFPOwned = true;
      closeMenu();
      setTimeout(() => { if (window.KAMEHAMEHA_FP) window.KAMEHAMEHA_FP.trigger(true); }, 80);
    };
    wrap.querySelector('#mm-cast-zw').onclick = () => {
      if (typeof state !== 'undefined') state.zaWarudoPower = true;
      if (window.DIO_AI) window.DIO_AI.playerTimeStop.cooldown = 0;
      closeMenu();
      setTimeout(() => { if (window.DIO_AI) window.DIO_AI.castPlayerZaWarudo(); }, 80);
    };
    wrap.querySelector('#mm-clean-fx').onclick = () => {
      purgeAllCinematicFX(null);
      if (typeof showToast === 'function') showToast('🧹 Todos los efectos y capas limpiados.', '#06d6a0');
    };

    wrap.querySelectorAll('[data-mm-diff]').forEach(btn => {
      btn.onclick = () => { if (window.DIO_AI) window.DIO_AI.setDifficulty(btn.dataset.mmDiff); rerenderFn(); };
    });
    wrap.querySelectorAll('[data-mm-dio-atk]').forEach(btn => {
      btn.onclick = () => {
        if (!window.DIO_AI) return;
        const k = btn.dataset.mmDioAtk;
        window.DIO_AI.setAttackEnabled(k, !window.DIO_AI.config.enabledAttacks[k]);
        rerenderFn();
      };
    });
    wrap.querySelector('#mm-tog-kfp').onclick = () => {
      if (!window.KAMEHAMEHA_FP) return;
      window.KAMEHAMEHA_FP.config.enabled = !window.KAMEHAMEHA_FP.config.enabled;
      window.KAMEHAMEHA_FP.refreshBtn();
      rerenderFn();
    };

    const costInp = wrap.querySelector('#mm-kfp-cost-inp');
    const cdInp = wrap.querySelector('#mm-kfp-cd-inp');
    costInp.onchange = costInp.oninput = () => {
      if (!window.KAMEHAMEHA_FP) return;
      const val = Math.max(0, Math.round(Number(costInp.value) || 0));
      window.KAMEHAMEHA_FP.config.cost = val;
      window.KAMEHAMEHA_FP.syncShopPrice();
      const lbl = wrap.querySelector('#mm-kfp-cost-val');
      if (lbl) lbl.textContent = `$${val}`;
    };
    cdInp.onchange = cdInp.oninput = () => {
      if (!window.KAMEHAMEHA_FP) return;
      const val = Math.max(0, Math.round(Number(cdInp.value) || 0));
      window.KAMEHAMEHA_FP.config.cooldown = val;
      window.KAMEHAMEHA_FP.syncShopPrice();
      const lbl = wrap.querySelector('#mm-kfp-cd-val');
      if (lbl) lbl.textContent = `${val}s`;
    };

    wrap.querySelectorAll('[data-mm-vfx]').forEach(btn => {
      btn.onclick = () => { if (window.NEON_VFX) window.NEON_VFX.setQuality(btn.dataset.mmVfx); rerenderFn(); };
    });
    wrap.querySelector('#mm-restore-defaults').onclick = () => { restoreAllDefaults(); rerenderFn(); };
  }

  function installVaultUpgrade() {
    const vault = getVault();
    if (!vault) return;

    if (typeof vault.openVault === 'function' && !vault.openVault._mmPhotoFix) {
      const origOpen = vault.openVault.bind(vault);
      vault.openVault = function () { disableAccidentalPhotoMode(); return origOpen(); };
      vault.openVault._mmPhotoFix = true;
    }

    if (typeof vault.grantEverything === 'function' && !vault.grantEverything._mmWrapped) {
      const origGrant = vault.grantEverything.bind(vault);
      vault.grantEverything = function () {
        origGrant();
        if (typeof state !== 'undefined') {
          state.sukunaOwned = true;
          state.kamehamehaFPOwned = true;
          state.zaWarudoPower = true;
        }
        if (window.SUKUNA_SYS) window.SUKUNA_SYS.refreshBtn();
        if (window.KAMEHAMEHA_FP) window.KAMEHAMEHA_FP.refreshBtn();
        if (window.DIO_INTEGRATION) window.DIO_INTEGRATION.refreshZaWarudoBtn();
      };
      vault.grantEverything._mmWrapped = true;
    }

    if (typeof vault.renderVault === 'function' && !vault.renderVault._mmWrapped) {
      const origRender = vault.renderVault.bind(vault);
      vault.renderVault = function () {
        origRender();
        const body = document.getElementById('papaya-vault-body');
        injectMasterControls(body, () => vault.renderVault());
      };
      vault.renderVault._mmWrapped = true;
    }
  }

  function attachUnifiedFrameBridge() {
    if (window._masterLoopPatched) return;
    if (window.V7 && typeof window.V7.updateFrame === 'function' && !window.V7.updateFrame._neonMasterBridge) {
      const origV7 = window.V7.updateFrame.bind(window.V7);
      window.V7.updateFrame = function (dt, t) {
        if (!window._masterLoopPatched) {
          const rawDt = Math.min(0.05, Math.max(0.0001, dt || 0.016));
          if (window.TIME_MGR) window.TIME_MGR.step(rawDt);
          origV7(dt, t);
          if (window.KAMEHAMEHA_FP) window.KAMEHAMEHA_FP.update(rawDt);
          if (window.NEON_VFX) window.NEON_VFX.updateAndRender(rawDt);
          window._neonMasterLoopHooked = true;
        } else {
          origV7(dt, t);
        }
      };
      window.V7.updateFrame._neonMasterBridge = true;
    }
  }

  window.addEventListener('load', () => {
    injectCinematicUIFixes();
    installPhotoModeGuard();
    setTimeout(() => {
      installCinematicSafetyWrappers();
      installVaultUpgrade();
      attachUnifiedFrameBridge();
    }, 2050);
  });

  return {
    restoreAllDefaults,
    purgeAllCinematicFX,
    installVaultUpgrade,
    attachUnifiedFrameBridge
  };
})();
