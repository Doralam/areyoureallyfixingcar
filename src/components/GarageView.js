import { CHASSIS_LIST, getChassis } from '../data/chassis.js';
import { MOD_CATEGORIES, MOD_ITEMS, getModItem } from '../data/mods.js';
import { soundManager } from '../audio/SoundManager.js';
import {
  getState,
  getActiveChassisMods,
  isModUnlocked,
  equipOrBuyMod,
  switchOrBuyChassis,
  setScreen,
  startFromTitle,
  toggleMute,
  showToast,
} from '../state.js';

export function mountGarageView(container, sceneManager) {
  const root = document.createElement('div');
  root.className = 'screen-layer garage-layer';
  container.innerHTML = '';
  container.appendChild(root);

  let activeCat = 'paint';
  let previewChassisId = getState().save.activeChassisId || 'hatchback';
  let previewMods = getActiveChassisMods(previewChassisId);

  sceneManager.setMode('garage');
  sceneManager.setShowcaseChassis(getChassis(previewChassisId), previewMods);

  function render() {
    const s = getState();
    const cash = s.save.cash;
    const isChassisCat = activeCat === 'chassis';
    const previewChassis = getChassis(previewChassisId);

    const activeEquippedChassis = s.save.activeChassisId || 'hatchback';
    const activeEquippedMods = getActiveChassisMods(activeEquippedChassis);

    let pendingBuy = null; // { type: 'mod'|'chassis', id, name, price, category }
    if (isChassisCat) {
      if (!s.save.ownedChassis.includes(previewChassisId)) {
        pendingBuy = {
          type: 'chassis',
          id: previewChassis.id,
          name: previewChassis.name,
          price: previewChassis.unlockPrice,
        };
      }
    } else {
      const selectedId = previewMods[activeCat];
      if (!isModUnlocked(activeCat, selectedId)) {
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

    root.innerHTML = `
      <div class="garage-top">
        <button type="button" class="chip-btn" id="garage-back-btn" aria-label="返回">←</button>
        <div class="garage-title-pill">我的車庫 · 360° 預覽</div>
        <span class="hud-pill is-cash" id="garage-cash">$${cash.toLocaleString()}</span>
        <button type="button" class="chip-btn" id="garage-mute-btn" aria-label="開關音效">
          ${s.save.settings.muted ? '🔇' : '🔊'}
        </button>
      </div>

      <div style="flex:1 1 auto;"></div>

      <div class="garage-drawer">
        <div class="garage-tabs">
          ${MOD_CATEGORIES.map(
            (cat) => `
            <button type="button" class="garage-tab ${cat.id === activeCat ? 'is-active' : ''} ${cat.live ? '' : 'is-locked'}" data-cat="${cat.id}" data-live="${cat.live}">
              <span>${cat.icon}</span><span>${cat.label}</span>
            </button>
          `,
          ).join('')}
        </div>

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

    root.querySelectorAll('.garage-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        soundManager.unlock();
        if (tab.dataset.live !== 'true') {
          soundManager.playUiClick();
          showToast('呢個改裝項目將於第 3 階段開放！');
          return;
        }
        soundManager.playUiClick();
        activeCat = tab.dataset.cat;
        render();
      });
    });

    root.querySelectorAll('[data-mod-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modId = btn.dataset.modId;
        previewMods = { ...previewMods, [activeCat]: modId };
        if (isModUnlocked(activeCat, modId) && previewChassisId === getState().save.activeChassisId) {
          equipOrBuyMod(activeCat, modId);
        } else {
          soundManager.unlock();
          soundManager.playChassisSelect();
        }
        sceneManager.setShowcaseChassis(getChassis(previewChassisId), previewMods);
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
        sceneManager.setShowcaseChassis(getChassis(previewChassisId), previewMods);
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
        sceneManager.setShowcaseChassis(getChassis(previewChassisId), previewMods);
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

  render();

  return {
    update: () => {
      const s = getState();
      const cashEl = root.querySelector('#garage-cash');
      if (cashEl) cashEl.textContent = `$${s.save.cash.toLocaleString()}`;
      const muteBtn = root.querySelector('#garage-mute-btn');
      if (muteBtn) muteBtn.textContent = s.save.settings.muted ? '🔇' : '🔊';
    },
    cleanup: () => {},
  };
}
