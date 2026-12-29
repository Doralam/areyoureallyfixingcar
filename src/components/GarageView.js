import { CHASSIS_LIST, getChassis } from '../data/chassis.js';
import { MOD_CATEGORIES, MOD_ITEMS, getModItem } from '../data/mods.js';
import { soundManager } from '../audio/SoundManager.js';
import {
  getState,
  getActiveChassisMods,
  isModUnlocked,
  equipOrBuyMod,
  switchOrBuyChassis,
  setCustomPlateText,
  toggleSoftTop,
  toggleScissorDoors,
  openOverlayModal,
  setScreen,
  startFromTitle,
  toggleMute,
} from '../state.js';

export function mountGarageView(container, sceneManager) {
  const root = document.createElement('div');
  root.className = 'screen-layer garage-layer';
  container.innerHTML = '';
  container.appendChild(root);

  let activeCat = 'paint';
  let previewChassisId = getState().save.activeChassisId || 'hatchback';
  let previewMods = getActiveChassisMods(previewChassisId);

  function refresh3D() {
    sceneManager.setShowcaseChassis(getChassis(previewChassisId), previewMods, getState().save.customLogo);
  }

  sceneManager.setMode('garage');
  refresh3D();

  function render() {
    const s = getState();
    const cash = s.save.cash;
    const isChassisCat = activeCat === 'chassis';
    const isLogoCat = activeCat === 'logo';
    const isDecalCat = activeCat === 'decal';
    const previewChassis = getChassis(previewChassisId);

    const activeEquippedChassis = s.save.activeChassisId || 'hatchback';
    const activeEquippedMods = getActiveChassisMods(activeEquippedChassis);
    const customLogo = s.save.customLogo || {};

    let pendingBuy = null;
    if (isChassisCat) {
      if (!s.save.ownedChassis.includes(previewChassisId)) {
        pendingBuy = {
          type: 'chassis',
          id: previewChassis.id,
          name: previewChassis.name,
          price: previewChassis.unlockPrice,
        };
      }
    } else if (!isLogoCat) {
      const selectedId = previewMods[activeCat];
      if (selectedId && !isModUnlocked(activeCat, selectedId)) {
        const modDef = getModItem(activeCat, selectedId);
        if (modDef) {
          pendingBuy = {
            type: 'mod',
            category: activeCat,
            id: modDef.id,
            name: modDef.name,
            price: modDef.price,
          };
        }
      }
    }

    const itemsHtml = isChassisCat
      ? CHASSIS_LIST.map((c) => {
          const owned = s.save.ownedChassis.includes(c.id);
          const isSelected = previewChassisId === c.id;
          const isEquipped = activeEquippedChassis === c.id;
          return `
            <button type="button" class="mod-chip ${isSelected ? 'is-selected' : ''}" data-chassis-id="${c.id}">
              <span class="mod-swatch" style="background:${c.model3d.basePaint};"></span>
              <span class="mod-chip-name">${c.name.replace(/「|」/g, '')}</span>
              <span class="mod-chip-tag ${isEquipped ? 'is-on' : owned ? 'is-owned' : ''}">
                ${isEquipped ? '使用中' : owned ? '已擁有' : `$${c.unlockPrice.toLocaleString()}`}
              </span>
            </button>
          `;
        }).join('')
      : isLogoCat
        ? `
          <div class="garage-logo-strip">
            <div class="garage-logo-preview">
              ${
                customLogo.dataUrl
                  ? `<img src="${customLogo.dataUrl}" alt="自家車章" />`
                  : `<span>${(customLogo.brandName || '黑心').slice(0, 2)}</span>`
              }
            </div>
            <div class="garage-logo-meta">
              <strong>${customLogo.brandName || '黑心車廠'}</strong>
              <small>同步車頭章、車尾章、名片同貼牌筆！</small>
            </div>
            <button type="button" class="btn btn-gold btn-sm" id="open-logo-maker-btn">
              ✏️ 打開工坊
            </button>
          </div>
        `
        : (MOD_ITEMS[activeCat] || [])
            .map((item) => {
              const owned = isModUnlocked(activeCat, item.id);
              const isSelected = previewMods[activeCat] === item.id;
              const isEquipped = activeEquippedMods[activeCat] === item.id && previewChassisId === activeEquippedChassis;
              const visual = item.swatch
                ? `<span class="mod-swatch" style="background:${item.swatch};"></span>`
                : `<span class="mod-icon-badge">${item.icon || '🔧'}</span>`;
              return `
                <button type="button" class="mod-chip ${isSelected ? 'is-selected' : ''}" data-mod-id="${item.id}">
                  ${visual}
                  <span class="mod-chip-name">${item.name}</span>
                  <span class="mod-chip-tag ${isEquipped ? 'is-on' : owned ? 'is-owned' : ''}">
                    ${isEquipped ? '已裝' : owned ? '已擁有' : `$${item.price.toLocaleString()}`}
                  </span>
                </button>
              `;
            })
            .join('');

    const plateEditorHtml = isDecalCat
      ? `
        <div class="garage-plate-row">
          <label for="garage-plate-input">車牌文字（英數最多 8 字）</label>
          <input id="garage-plate-input" class="plate-input" type="text" maxlength="8" value="${(previewMods.plate || 'HK888').replace(/"/g, '&quot;')}" placeholder="AE86" />
          <button type="button" class="btn btn-sm btn-jade" id="garage-plate-apply">套用</button>
        </div>
      `
      : '';

    const ctaHtml = pendingBuy
      ? cash >= pendingBuy.price
        ? `<button type="button" class="btn btn-gold btn-block" id="garage-buy-btn">
             買入並安裝「${pendingBuy.name.replace(/「|」/g, '')}」($${pendingBuy.price.toLocaleString()})
           </button>`
        : `<div class="garage-cta-row">
             <button type="button" class="btn btn-sm" style="flex:1;opacity:0.65;" disabled>
               差 $${(pendingBuy.price - cash).toLocaleString()}
             </button>
             <button type="button" class="btn btn-primary btn-sm" style="flex:1.2;" id="garage-work-btn">
               開工賺錢
             </button>
           </div>`
      : `<button type="button" class="btn btn-primary btn-block" id="garage-work-btn">
           開工整車！
         </button>`;

    const showSoftTopToggle = previewChassisId === 'convertible';
    const showScissorToggle = previewMods.body === 'scissor_doors';

    root.innerHTML = `
      <div class="garage-top">
        <button type="button" class="chip-btn" id="garage-back-btn" aria-label="返回">←</button>
        <div class="garage-title-pill">我的車庫 · 360°</div>
        <span class="hud-pill is-cash" id="garage-cash">$${cash.toLocaleString()}</span>
        <button type="button" class="chip-btn" id="garage-mute-btn" aria-label="開關音效">
          ${s.save.settings.muted ? '🔇' : '🔊'}
        </button>
      </div>

      <div class="garage-float-actions">
        ${showSoftTopToggle ? `<button type="button" class="garage-pill-btn" id="toggle-softtop-btn">☂️ ${previewMods.softTopOpen ? '關軟篷' : '開軟篷'}</button>` : ''}
        ${showScissorToggle ? `<button type="button" class="garage-pill-btn" id="toggle-scissor-btn">🦋 ${previewMods.scissorDoorsOpen ? '關剪刀門' : '開剪刀門'}</button>` : ''}
        <button type="button" class="garage-pill-btn is-share" id="garage-share-btn">📸 晒車名片</button>
      </div>

      <div style="flex:1 1 auto;"></div>

      <div class="garage-drawer">
        <div class="garage-tabs">
          ${MOD_CATEGORIES.map(
            (cat) => `
            <button type="button" class="garage-tab ${cat.id === activeCat ? 'is-active' : ''}" data-cat="${cat.id}">
              <span>${cat.icon}</span><span>${cat.label}</span>
            </button>
          `,
          ).join('')}
        </div>

        ${plateEditorHtml}

        <div class="garage-items-strip">
          ${itemsHtml}
        </div>

        <div class="garage-cta-wrap">
          ${ctaHtml}
        </div>
      </div>
    `;

    root.querySelector('#garage-back-btn').addEventListener('click', () => {
      soundManager.playUiClick();
      setScreen('title');
    });

    root.querySelector('#garage-mute-btn').addEventListener('click', () => toggleMute());

    const shareBtn = root.querySelector('#garage-share-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => openOverlayModal('share_card'));
    }

    const softTopBtn = root.querySelector('#toggle-softtop-btn');
    if (softTopBtn) {
      softTopBtn.addEventListener('click', () => {
        if (previewChassisId === getState().save.activeChassisId) {
          toggleSoftTop();
          previewMods = getActiveChassisMods(previewChassisId);
        } else {
          previewMods = { ...previewMods, softTopOpen: !previewMods.softTopOpen };
        }
        refresh3D();
        render();
      });
    }

    const scissorBtn = root.querySelector('#toggle-scissor-btn');
    if (scissorBtn) {
      scissorBtn.addEventListener('click', () => {
        if (previewChassisId === getState().save.activeChassisId) {
          toggleScissorDoors();
          previewMods = getActiveChassisMods(previewChassisId);
        } else {
          previewMods = { ...previewMods, scissorDoorsOpen: !previewMods.scissorDoorsOpen };
        }
        refresh3D();
        render();
      });
    }

    const openLogoBtn = root.querySelector('#open-logo-maker-btn');
    if (openLogoBtn) {
      openLogoBtn.addEventListener('click', () => openOverlayModal('logo_maker'));
    }

    const plateApplyBtn = root.querySelector('#garage-plate-apply');
    const plateInput = root.querySelector('#garage-plate-input');
    if (plateApplyBtn && plateInput) {
      const applyPlate = () => {
        const clean = plateInput.value.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 8) || 'HK888';
        plateInput.value = clean;
        previewMods = { ...previewMods, plate: clean };
        if (previewChassisId === getState().save.activeChassisId) {
          setCustomPlateText(clean);
        }
        soundManager.playChassisSelect();
        refresh3D();
      };
      plateApplyBtn.addEventListener('click', applyPlate);
      plateInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') applyPlate();
      });
    }

    root.querySelectorAll('.garage-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        soundManager.unlock();
        soundManager.playUiClick();
        activeCat = tab.dataset.cat;
        render();
      });
    });

    root.querySelectorAll('[data-mod-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modId = btn.dataset.modId;
        previewMods = { ...previewMods, [activeCat]: modId };
        if (activeCat === 'body' && modId === 'scissor_doors') {
          previewMods.scissorDoorsOpen = true;
        }
        if (isModUnlocked(activeCat, modId) && previewChassisId === getState().save.activeChassisId) {
          equipOrBuyMod(activeCat, modId);
          previewMods = getActiveChassisMods(previewChassisId);
        } else {
          soundManager.unlock();
          soundManager.playChassisSelect();
        }
        refresh3D();
        render();
      });
    });

    root.querySelectorAll('[data-chassis-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cId = btn.dataset.chassisId;
        previewChassisId = cId;
        previewMods = getActiveChassisMods(cId);
        if (getState().save.ownedChassis.includes(cId)) {
          switchOrBuyChassis(cId);
        } else {
          soundManager.unlock();
          soundManager.playChassisSelect();
        }
        refresh3D();
        render();
      });
    });

    const buyBtn = root.querySelector('#garage-buy-btn');
    if (buyBtn && pendingBuy) {
      buyBtn.addEventListener('click', () => {
        if (pendingBuy.type === 'chassis') {
          const res = switchOrBuyChassis(pendingBuy.id);
          if (res.ok) previewMods = getActiveChassisMods(pendingBuy.id);
        } else {
          const res = equipOrBuyMod(pendingBuy.category, pendingBuy.id);
          if (res.ok) previewMods = getActiveChassisMods(previewChassisId);
        }
        refresh3D();
        render();
      });
    }

    const workBtn = root.querySelector('#garage-work-btn');
    if (workBtn) {
      workBtn.addEventListener('click', () => {
        startFromTitle();
      });
    }
  }

  let lastLogoUrl = getState().save.customLogo ? getState().save.customLogo.dataUrl : null;
  render();

  return {
    update: () => {
      const s = getState();
      const cashEl = root.querySelector('#garage-cash');
      if (cashEl) cashEl.textContent = `$${s.save.cash.toLocaleString()}`;
      const muteBtn = root.querySelector('#garage-mute-btn');
      if (muteBtn) muteBtn.textContent = s.save.settings.muted ? '🔇' : '🔊';
      const curLogoUrl = s.save.customLogo ? s.save.customLogo.dataUrl : null;
      if (curLogoUrl !== lastLogoUrl) {
        lastLogoUrl = curLogoUrl;
        refresh3D();
        render();
      }
    },
    cleanup: () => {},
  };
}
