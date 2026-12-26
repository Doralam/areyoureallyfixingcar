import { soundManager } from './audio/SoundManager.js';
import { getState, subscribe } from './state.js';
import { mountTitleView } from './components/TitleView.js';
import { mountChassisSelectView } from './components/ChassisSelectView.js';
import { mountPlayView } from './components/PlayView.js';

const appEl = document.getElementById('app');

// Create centered 9:16 mobile frame container
const frameEl = document.createElement('main');
frameEl.className = 'phone-frame';
appEl.appendChild(frameEl);

let currentScreen = null;
let currentCleanup = null;
let playController = null;
let toastEl = null;

// Unlock Web Audio on first user gesture
const unlockAudioOnce = () => {
  soundManager.unlock();
};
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

  const contentWrap = document.createElement('div');
  contentWrap.style.cssText = 'flex:1 1 auto;min-height:0;display:flex;flex-direction:column;';

  // Clear previous children except toast
  frameEl.innerHTML = '';
  frameEl.appendChild(contentWrap);
  toastEl = null;

  if (state.screen === 'title') {
    currentCleanup = mountTitleView(contentWrap);
  } else if (state.screen === 'select_chassis') {
    currentCleanup = mountChassisSelectView(contentWrap);
  } else {
    playController = mountPlayView(contentWrap);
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
    // Re-render title if mute or save reset toggled
    mountScreen(state);
    return;
  }
  if (state.screen === 'select_chassis') {
    const muteBtn = frameEl.querySelector('#picker-mute-btn');
    if (muteBtn) muteBtn.textContent = state.save.settings.muted ? '🔇' : '🔊';
  } else if (state.screen === 'play' && playController) {
    playController.update(state);
  }
  renderToast(state.toast);
});

mountScreen(getState());
