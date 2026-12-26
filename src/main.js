import { soundManager } from './audio/SoundManager.js';
import { createSceneManager } from './three/SceneManager.js';
import { getState, subscribe } from './state.js';
import { mountTitleView } from './components/TitleView.js';
import { mountChassisSelectView } from './components/ChassisSelectView.js';
import { mountPlayView } from './components/PlayView.js';

const appEl = document.getElementById('app');

// Persistent 9:16 mobile frame housing fullscreen WebGL canvas + non-blocking UI overlay
const frameEl = document.createElement('main');
frameEl.className = 'phone-frame';

const canvasEl = document.createElement('canvas');
canvasEl.className = 'webgl-canvas';
frameEl.appendChild(canvasEl);

const overlayEl = document.createElement('div');
overlayEl.className = 'ui-overlay';
frameEl.appendChild(overlayEl);

appEl.appendChild(frameEl);

const sceneManager = createSceneManager(canvasEl);

let currentScreen = null;
let currentCleanup = null;
let playController = null;
let toastEl = null;

// Unlock Web Audio on first user interaction
const unlockAudioOnce = () => soundManager.unlock();
window.addEventListener('pointerdown', unlockAudioOnce, { passive: true, once: true });
window.addEventListener('keydown', unlockAudioOnce, { passive: true, once: true });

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

function mountScreen(state) {
  if (currentCleanup) {
    currentCleanup();
    currentCleanup = null;
  }
  playController = null;
  currentScreen = state.screen;
  overlayEl.innerHTML = '';

  if (state.screen === 'title') {
    currentCleanup = mountTitleView(overlayEl, sceneManager);
  } else if (state.screen === 'select_chassis') {
    currentCleanup = mountChassisSelectView(overlayEl, sceneManager);
  } else {
    playController = mountPlayView(overlayEl, sceneManager, canvasEl);
    currentCleanup = playController.cleanup;
  }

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
    if (!state.save.activeChassisId) {
      const savePill = overlayEl.querySelector('.title-save-pill');
      const miniLinks = overlayEl.querySelector('.title-mini-links');
      const startBtn = overlayEl.querySelector('#title-start-btn');
      if (savePill) savePill.remove();
      if (miniLinks) miniLinks.remove();
      if (startBtn) startBtn.textContent = '開始開工';
    }
    renderToast(state.toast);
    return;
  }
  if (state.screen === 'select_chassis') {
    const muteBtn = overlayEl.querySelector('#picker-mute-btn');
    if (muteBtn) muteBtn.textContent = state.save.settings.muted ? '🔇' : '🔊';
    renderToast(state.toast);
    return;
  }
  if (state.screen === 'play' && playController) {
    playController.update(state);
  }
  renderToast(state.toast);
});

mountScreen(getState());

// Single unified render & gameplay loop
let lastTs = null;
function animate(ts) {
  if (lastTs === null) lastTs = ts;
  const dtSec = Math.min(0.06, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  const elapsedSec = ts / 1000;

  let playParams = undefined;
  if (playController) {
    playParams = playController.tick(dtSec);
  }
  sceneManager.update(dtSec, elapsedSec, playParams);
  window.requestAnimationFrame(animate);
}
window.requestAnimationFrame(animate);
