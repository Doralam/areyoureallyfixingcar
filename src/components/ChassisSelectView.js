import { CHASSIS_LIST } from '../data/chassis.js';
import { soundManager } from '../audio/SoundManager.js';
import { getState, selectStarterChassis, setScreen, toggleMute } from '../state.js';

export function mountChassisSelectView(container, sceneManager) {
  const state = getState();
  let activeIndex = Math.max(
    0,
    CHASSIS_LIST.findIndex((c) => c.id === state.save.activeChassisId),
  );

  sceneManager.setMode('select_chassis');
  sceneManager.setShowcaseChassis(CHASSIS_LIST[activeIndex]);

  const root = document.createElement('div');
  root.className = 'screen-layer picker-layer';

  root.innerHTML = `
    <div>
      <div class="picker-top">
        <button type="button" class="chip-btn" id="picker-back-btn" aria-label="返回">←</button>
        <div class="picker-title-pill">
          <h1>揀架起家原裝車</h1>
        </div>
        <button type="button" class="chip-btn" id="picker-mute-btn" aria-label="開關音效">
          ${state.save.settings.muted ? '🔇' : '🔊'}
        </button>
      </div>
      <div style="text-align:center;">
        <span class="picker-drag-badge">👆 360° 手指拖曳睇全車</span>
      </div>
    </div>

    <div class="picker-bottom">
      <div class="picker-card">
        <div class="picker-car-row">
          <button type="button" class="picker-arrow" id="picker-prev" aria-label="上一款">‹</button>
          <div class="picker-car-meta">
            <h2 class="picker-car-name" id="picker-name"></h2>
            <div class="picker-car-sub" id="picker-sub"></div>
          </div>
          <button type="button" class="picker-arrow" id="picker-next" aria-label="下一款">›</button>
        </div>

        <div class="picker-perk" id="picker-perk"></div>

        <div class="picker-dots">
          ${CHASSIS_LIST.map(
            (_, i) => `<button type="button" class="picker-dot ${i === activeIndex ? 'is-active' : ''}" data-dot="${i}" aria-label="第 ${i + 1} 款"></button>`,
          ).join('')}
        </div>
      </div>

      <button type="button" class="btn btn-primary btn-block" id="picker-confirm-btn">
        就揀呢架！著車開工
      </button>
    </div>
  `;

  container.innerHTML = '';
  container.appendChild(root);

  function syncUi(playSfx = false) {
    const c = CHASSIS_LIST[activeIndex];
    root.querySelector('#picker-name').textContent = c.name;
    root.querySelector('#picker-sub').textContent = `${c.refLabel} · ${c.stockColorLabel}`;
    root.querySelector('#picker-perk').textContent = `✨ ${c.passiveText}`;
    root.querySelector('#picker-confirm-btn').textContent = `就揀「${c.name.replace(/「|」/g, '')}」！著車開工`;

    root.querySelectorAll('.picker-dot').forEach((el, i) => {
      el.classList.toggle('is-active', i === activeIndex);
    });

    sceneManager.setShowcaseChassis(c);
    if (playSfx) {
      soundManager.unlock();
      soundManager.playChassisSelect();
    }
  }

  syncUi(false);

  root.querySelector('#picker-prev').addEventListener('click', () => {
    activeIndex = (activeIndex - 1 + CHASSIS_LIST.length) % CHASSIS_LIST.length;
    syncUi(true);
  });

  root.querySelector('#picker-next').addEventListener('click', () => {
    activeIndex = (activeIndex + 1) % CHASSIS_LIST.length;
    syncUi(true);
  });

  root.querySelectorAll('.picker-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      activeIndex = Number(dot.dataset.dot);
      syncUi(true);
    });
  });

  root.querySelector('#picker-back-btn').addEventListener('click', () => {
    soundManager.playUiClick();
    setScreen('title');
  });

  root.querySelector('#picker-mute-btn').addEventListener('click', () => toggleMute());

  root.querySelector('#picker-confirm-btn').addEventListener('click', () => {
    selectStarterChassis(CHASSIS_LIST[activeIndex].id);
  });

  return () => {};
}
