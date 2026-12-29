import { soundManager } from './audio/SoundManager.js';
import { createSceneManager } from './three/SceneManager.js';
import { canAffordAnyShopItem } from './data/shop.js';
import { getState, subscribe, hasUnseenCodex } from './state.js';
import { mountTitleView } from './components/TitleView.js';
import { mountChassisSelectView } from './components/ChassisSelectView.js';
import { mountGarageView } from './components/GarageView.js';
import { mountPlayView } from './components/PlayView.js';
import { renderShopModal } from './components/ShopModal.js';
import { renderCodexModal } from './components/CodexModal.js';
import { renderLogoMakerModal } from './components/LogoMakerModal.js';
import { renderShareCardModal } from './components/ShareCardModal.js';

// ===== Dynamic Visual Viewport Height Lock (iOS Safari / Mobile Browser Safe) =====
function syncAppHeight() {
  const vvH = window.visualViewport ? window.visualViewport.height : 0;
  const h = Math.round(vvH || window.innerHeight || document.documentElement.clientHeight || 640);
  if (h > 200) {
    document.documentElement.style.setProperty('--app-h', `${h}px`);
  }
}
syncAppHeight();
window.addEventListener('resize', syncAppHeight, { passive: true });
window.addEventListener('orientationchange', () => window.setTimeout(syncAppHeight, 120), { passive: true });
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncAppHeight, { passive: true });
  window.visualViewport.addEventListener('scroll', syncAppHeight, { passive: true });
}

// ===== Bulletproof Mobile / iOS Safari Anti-Zoom Guards =====
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gestureend', (e) => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault());

let lastTouchEndMs = 0;
document.addEventListener(
  'touchend',
  (e) => {
    const now = Date.now();
    if (now - lastTouchEndMs <= 320) {
      const target = e.target instanceof Element ? e.target : null;
      if (!target || !target.closest('button, input, a, canvas')) {
        e.preventDefault();
      }
    }
    lastTouchEndMs = now;
  },
  { passive: false },
);

document.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches && e.touches.length > 1) {
      e.preventDefault();
    }
  },
  { passive: false },
);

// ===== App Mount =====
const appEl = document.getElementById('app');

const frameEl = document.createElement('main');
frameEl.className = 'phone-frame';

const canvasEl = document.createElement('canvas');
canvasEl.className = 'webgl-canvas';
frameEl.appendChild(canvasEl);

const overlayEl = document.createElement('div');
overlayEl.className = 'ui-overlay';
frameEl.appendChild(overlayEl);

const globalModalSlot = document.createElement('div');
globalModalSlot.id = 'overlay-modal-slot';
frameEl.appendChild(globalModalSlot);

appEl.appendChild(frameEl);

const sceneManager = createSceneManager(canvasEl);

let currentScreen = null;
let currentCleanup = null;
let playController = null;
let garageController = null;
let toastEl = null;
let lastOverlayKey = '';

// Persistent synchronous iOS Safari audio unlock on every gesture type
const unlockAudioSync = () => soundManager.unlock();
['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach((evt) => {
  window.addEventListener(evt, unlockAudioSync, { passive: true });
});
document.addEventListener('visibilitychange', () => {
  soundManager.handleVisibilityChange(document.hidden);
});

function renderToast(message) {
  if (!message) {
    if (toastEl) {
      toastEl.remove();
      toastEl = null;
    }
    return;
  }
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast-banner';
    frameEl.appendChild(toastEl);
  }
  toastEl.textContent = message;
}

function syncGlobalOverlay(state) {
  const modal = state.overlayModal;
  const sig = modal
    ? `${modal}|${state.save.cash}|${state.save.activeChassisId}|${state.save.tools.drillLevel}|${state.save.tools.lemonTeaCount}|${state.save.tools.fakeBadgeCount}|${Object.keys(state.save.codex || {}).length}|${state.save.customLogo && state.save.customLogo.dataUrl ? state.save.customLogo.dataUrl.length : 0}`
    : '';
  if (sig === lastOverlayKey) return;
  lastOverlayKey = sig;
  if (!modal) {
    globalModalSlot.innerHTML = '';
    return;
  }
  if (modal === 'shop') renderShopModal(globalModalSlot);
  else if (modal === 'codex') renderCodexModal(globalModalSlot);
  else if (modal === 'logo_maker') {
    renderLogoMakerModal(globalModalSlot, {
      onSaved: () => {
        if (garageController) garageController.update(getState());
      },
    });
  } else if (modal === 'share_card') {
    renderShareCardModal(globalModalSlot, sceneManager);
  }
}

function syncChipDot(btn, show) {
  if (!btn) return;
  let dot = btn.querySelector('.chip-dot');
  if (show && !dot) {
    dot = document.createElement('span');
    dot.className = 'chip-dot is-notify';
    btn.appendChild(dot);
  } else if (!show && dot) {
    dot.remove();
  }
}

function mountScreen(state) {
  if (currentCleanup) {
    currentCleanup();
    currentCleanup = null;
  }
  playController = null;
  garageController = null;
  currentScreen = state.screen;
  overlayEl.innerHTML = '';

  if (state.screen === 'title') {
    soundManager.setBgmMode('chill');
    currentCleanup = mountTitleView(overlayEl, sceneManager);
  } else if (state.screen === 'select_chassis') {
    soundManager.setBgmMode('chill');
    currentCleanup = mountChassisSelectView(overlayEl, sceneManager);
  } else if (state.screen === 'garage') {
    soundManager.setBgmMode('chill');
    garageController = mountGarageView(overlayEl, sceneManager);
    currentCleanup = garageController.cleanup;
  } else {
    soundManager.setBgmMode('work');
    playController = mountPlayView(overlayEl, sceneManager, canvasEl);
    currentCleanup = playController.cleanup;
  }

  syncGlobalOverlay(state);
  renderToast(state.toast);
}

subscribe((state) => {
  if (state.screen !== currentScreen) {
    mountScreen(state);
    return;
  }
  if (state.screen === 'title') {
    const muteBtn = overlayEl.querySelector('#title-mute-btn');
    if (muteBtn) muteBtn.textContent = state.save.settings.muted ? '🔇' : '🔊';
    syncChipDot(overlayEl.querySelector('#title-shop-btn'), canAffordAnyShopItem(state.save));
    syncChipDot(overlayEl.querySelector('#title-codex-btn'), hasUnseenCodex(state.save));
    const cashStrong = overlayEl.querySelector('.title-save-pill strong');
    if (cashStrong) cashStrong.textContent = `$${state.save.cash.toLocaleString()}`;
    if (!state.save.activeChassisId) {
      const savePill = overlayEl.querySelector('.title-save-pill');
      const miniLinks = overlayEl.querySelector('.title-mini-links');
      const startBtn = overlayEl.querySelector('#title-start-btn');
      if (savePill) savePill.remove();
      if (miniLinks) miniLinks.remove();
      if (startBtn) startBtn.textContent = '開始開工';
    }
    syncGlobalOverlay(state);
    renderToast(state.toast);
    return;
  }
  if (state.screen === 'select_chassis') {
    const muteBtn = overlayEl.querySelector('#picker-mute-btn');
    if (muteBtn) muteBtn.textContent = state.save.settings.muted ? '🔇' : '🔊';
    syncGlobalOverlay(state);
    renderToast(state.toast);
    return;
  }
  if (state.screen === 'garage' && garageController) {
    garageController.update(state);
    syncGlobalOverlay(state);
    renderToast(state.toast);
    return;
  }
  if (state.screen === 'play' && playController) {
    playController.update(state);
  }
  syncGlobalOverlay(state);
  renderToast(state.toast);
});

mountScreen(getState());

let lastTs = null;
function animate(ts) {
  if (lastTs === null) lastTs = ts;
  const dtSec = Math.min(0.06, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  const elapsedSec = ts / 1000;

  let playParams = {};
  if (playController) {
    playParams = playController.tick(dtSec) || {};
  }
  playParams.beatPulse = soundManager.getBeatPulse();
  sceneManager.update(dtSec, elapsedSec, playParams);
  if (playController && playController.syncMarkers) playController.syncMarkers();
  window.requestAnimationFrame(animate);
}
window.requestAnimationFrame(animate);
