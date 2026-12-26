import { CHASSIS_LIST } from '../data/chassis.js';
import { renderChassisPreviewSvg } from './BlueprintCar.js';
import { soundManager } from '../audio/SoundManager.js';
import { getState, selectStarterChassis, setScreen, toggleMute } from '../state.js';

export function mountChassisSelectView(container) {
  const state = getState();
  const initialIdx = Math.max(
    0,
    CHASSIS_LIST.findIndex((c) => c.id === state.save.activeChassisId),
  );
  let activeIndex = initialIdx;

  const root = document.createElement('div');
  root.className = 'screen picker-screen';

  root.innerHTML = `
    <div class="picker-header">
      <div class="picker-header-top">
        <span class="picker-kicker">CHASSIS SELECT // 7 款起家藍圖</span>
        <div style="display:flex;gap:5px;align-items:center;">
          <button type="button" class="icon-btn" id="picker-back-btn" aria-label="返回標題">←</button>
          <button type="button" class="icon-btn" id="picker-mute-btn" aria-label="開關音效">
            ${state.save.settings.muted ? '🔇' : '🔊'}
          </button>
        </div>
      </div>
      <h1 class="picker-title">揀定你架起家戰車（生鏽但仲行得）</h1>
      <p class="picker-subtitle">左右滑動或撳下面掣切換；每架車都有獨立被動同改裝錨點</p>
    </div>

    <div class="chassis-tabs" id="chassis-tabs">
      ${CHASSIS_LIST.map(
        (c, i) => `
        <button type="button" class="chassis-tab ${i === activeIndex ? 'is-active' : ''}" data-idx="${i}">
          ${c.name.replace(/「|」/g, '')}
        </button>
      `,
      ).join('')}
    </div>

    <div class="carousel-wrap">
      <div class="carousel-track" id="carousel-track">
        ${CHASSIS_LIST.map(
          (c, i) => `
          <article class="chassis-card" data-card-idx="${i}">
            <div class="chassis-card-head">
              <div>
                <div class="chassis-index">NO.0${i + 1} / 07 :: ${c.id.toUpperCase()}</div>
                <h2 class="chassis-name">${c.name}</h2>
                <div class="chassis-ref">${c.refLabel}</div>
              </div>
              <span class="rust-badge">${c.rustStatus}</span>
            </div>

            <div class="chassis-svg-box">
              ${renderChassisPreviewSvg(c, { showMountCrosshairs: true })}
            </div>

            <p class="chassis-flavor">${c.flavor}</p>

            <div class="passive-box">
              <div>
                <span class="passive-label">專屬被動技能</span>
                <span class="passive-text">${c.passiveText}</span>
              </div>
              <span class="passive-stat">${c.passiveTag}</span>
            </div>
          </article>
        `,
        ).join('')}
      </div>
    </div>

    <div class="carousel-nav-row">
      <button type="button" class="btn btn-sm" id="carousel-prev-btn">‹ 上一款</button>
      <div class="carousel-dots" id="carousel-dots">
        ${CHASSIS_LIST.map(
          (_, i) => `<button type="button" class="carousel-dot ${i === activeIndex ? 'is-active' : ''}" data-dot="${i}" aria-label="第 ${i + 1} 款"></button>`,
        ).join('')}
      </div>
      <button type="button" class="btn btn-sm" id="carousel-next-btn">下一款 ›</button>
    </div>

    <div class="picker-footer">
      <button type="button" class="btn btn-primary btn-block" id="confirm-chassis-btn">
        就揀呢架！著車開工
      </button>
    </div>
  `;

  container.innerHTML = '';
  container.appendChild(root);

  const track = root.querySelector('#carousel-track');
  const tabsWrap = root.querySelector('#chassis-tabs');
  const confirmBtn = root.querySelector('#confirm-chassis-btn');

  function syncActiveUi(idx, { scroll = false, playSfx = false } = {}) {
    activeIndex = Math.max(0, Math.min(CHASSIS_LIST.length - 1, idx));
    const chosen = CHASSIS_LIST[activeIndex];

    root.querySelectorAll('.chassis-tab').forEach((el, i) => {
      el.classList.toggle('is-active', i === activeIndex);
    });
    root.querySelectorAll('.carousel-dot').forEach((el, i) => {
      el.classList.toggle('is-active', i === activeIndex);
    });

    const activeTab = tabsWrap.querySelector(`.chassis-tab[data-idx="${activeIndex}"]`);
    if (activeTab) {
      activeTab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }

    confirmBtn.textContent = `就揀「${chosen.name.replace(/「|」/g, '')}」！著車開工`;

    if (scroll) {
      const card = track.querySelector(`[data-card-idx="${activeIndex}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
    if (playSfx) {
      soundManager.unlock();
      soundManager.playChassisSelect();
    }
  }

  // Initial scroll snap alignment
  window.requestAnimationFrame(() => {
    const card = track.querySelector(`[data-card-idx="${activeIndex}"]`);
    if (card) {
      track.scrollLeft = card.offsetLeft;
    }
    syncActiveUi(activeIndex);
  });

  let scrollDebounce = null;
  track.addEventListener('scroll', () => {
    if (scrollDebounce !== null) window.clearTimeout(scrollDebounce);
    scrollDebounce = window.setTimeout(() => {
      const width = track.clientWidth || 1;
      const newIdx = Math.round(track.scrollLeft / width);
      if (newIdx !== activeIndex && newIdx >= 0 && newIdx < CHASSIS_LIST.length) {
        syncActiveUi(newIdx, { playSfx: true });
      }
    }, 60);
  });

  root.querySelectorAll('.chassis-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = Number(tab.dataset.idx);
      syncActiveUi(idx, { scroll: true, playSfx: true });
    });
  });

  root.querySelectorAll('.carousel-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      const idx = Number(dot.dataset.dot);
      syncActiveUi(idx, { scroll: true, playSfx: true });
    });
  });

  root.querySelector('#carousel-prev-btn').addEventListener('click', () => {
    const next = (activeIndex - 1 + CHASSIS_LIST.length) % CHASSIS_LIST.length;
    syncActiveUi(next, { scroll: true, playSfx: true });
  });

  root.querySelector('#carousel-next-btn').addEventListener('click', () => {
    const next = (activeIndex + 1) % CHASSIS_LIST.length;
    syncActiveUi(next, { scroll: true, playSfx: true });
  });

  root.querySelector('#picker-back-btn').addEventListener('click', () => {
    soundManager.playUiClick();
    setScreen('title');
  });

  root.querySelector('#picker-mute-btn').addEventListener('click', () => {
    toggleMute();
  });

  confirmBtn.addEventListener('click', () => {
    const chosen = CHASSIS_LIST[activeIndex];
    selectStarterChassis(chosen.id);
  });

  return () => {
    if (scrollDebounce !== null) window.clearTimeout(scrollDebounce);
  };
}
