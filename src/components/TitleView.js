import { CHASSIS_LIST } from '../data/chassis.js';
import { hasExistingSave } from '../utils/storage.js';
import { canAffordAnyShopItem } from '../data/shop.js';
import { soundManager } from '../audio/SoundManager.js';
import {
  getState,
  getActiveChassisMods,
  getPersonalRepBonus,
  startFromTitle,
  setScreen,
  openOverlayModal,
  hasUnseenCodex,
  resetAllProgress,
  toggleMute,
} from '../state.js';

export function mountTitleView(container, sceneManager) {
  const state = getState();
  const hasSave = hasExistingSave();
  const showcaseChassis = hasSave
    ? CHASSIS_LIST.find((c) => c.id === state.save.activeChassisId) || CHASSIS_LIST[0]
    : CHASSIS_LIST[0];
  const showcaseMods = getActiveChassisMods(showcaseChassis.id);

  sceneManager.setMode('title');
  sceneManager.setShowcaseChassis(showcaseChassis, showcaseMods, state.save.customLogo);

  const root = document.createElement('div');
  root.className = 'screen-layer title-layer';
  let resetArmed = false;

  const shopNotify = canAffordAnyShopItem(state.save);
  const codexNotify = hasUnseenCodex(state.save);
  const pRep = state.save.personalRep || 0;
  const pBonus = getPersonalRepBonus(state.save);

  root.innerHTML = `
    <div class="title-top-row">
      ${
        hasSave
          ? `<div class="title-save-pill">
              <span>💰 <strong>$${state.save.cash.toLocaleString()}</strong></span>
              <span>⭐ 聲望 <strong>${pRep}</strong>${pBonus > 0 ? `<small class="title-rep-bonus">底薪 +$${pBonus}</small>` : ''}</span>
            </div>`
          : ''
      }
      <button type="button" class="chip-btn" id="title-shop-btn" aria-label="工具商店">
        🛒${shopNotify ? '<span class="chip-dot is-notify"></span>' : ''}
      </button>
      <button type="button" class="chip-btn" id="title-codex-btn" aria-label="黑心圖鑑">
        📖${codexNotify ? '<span class="chip-dot is-notify"></span>' : ''}
      </button>
      <button type="button" class="chip-btn" id="title-mute-btn" aria-label="開關音效">
        ${state.save.settings.muted ? '🔇' : '🔊'}
      </button>
    </div>

    <div class="title-brand">
      <div class="title-signboard">
        <h1 class="title-name">有職業道德嘅<br /><span>黑心車房</span></h1>
      </div>
      <p class="title-subtitle">拆到唔死人，就係好師傅</p>
    </div>

    <div style="flex:1 1 auto;"></div>

    <div class="title-drag-hint">👆 左右拖曳 360° 睇全車</div>

    <div class="title-bottom">
      <button type="button" class="btn btn-primary title-cta" id="title-start-btn">
        ${hasSave ? '繼續開工' : '開始開工'}
      </button>
      <div class="title-secondary-row">
        <button type="button" class="btn btn-jade title-garage-cta" id="title-garage-btn">
          🔧 改裝愛車
        </button>
        <button type="button" class="btn btn-gold title-share-cta" id="title-share-btn">
          📸 晒車名片
        </button>
      </div>
      <div class="title-corner-footer">
        ${
          hasSave
            ? `<button type="button" class="mini-link-btn" id="title-reset-btn">重設存檔</button>`
            : '<span></span>'
        }
        <a
          class="kofi-corner-btn"
          id="title-kofi-btn"
          href="https://ko-fi.com/wishyouallthebest"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Buy me a coffee"
        >
          <svg class="kofi-cup-ico" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
            <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8z" />
            <line x1="6" y1="2" x2="6" y2="4" />
            <line x1="10" y1="2" x2="10" y2="4" />
            <line x1="14" y1="2" x2="14" y2="4" />
          </svg>
          <span>Buy me a coffee</span>
        </a>
      </div>
    </div>
  `;

  container.innerHTML = '';
  container.appendChild(root);

  root.querySelector('#title-shop-btn').addEventListener('click', () => openOverlayModal('shop'));
  root.querySelector('#title-codex-btn').addEventListener('click', () => openOverlayModal('codex'));
  root.querySelector('#title-mute-btn').addEventListener('click', () => toggleMute());
  root.querySelector('#title-start-btn').addEventListener('click', () => startFromTitle());
  root.querySelector('#title-garage-btn').addEventListener('click', () => setScreen('garage'));
  root.querySelector('#title-share-btn').addEventListener('click', () => {
    soundManager.playUiClick();
    openOverlayModal('share_card');
  });
  root.querySelector('#title-kofi-btn').addEventListener('click', () => {
    soundManager.playUiClick();
  });

  const resetBtn = root.querySelector('#title-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = '再撳確認清空';
        window.setTimeout(() => {
          if (resetBtn.isConnected) {
            resetArmed = false;
            resetBtn.textContent = '重設存檔';
          }
        }, 3000);
        return;
      }
      resetAllProgress();
    });
  }

  return () => {};
}
