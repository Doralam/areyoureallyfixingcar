import { soundManager } from '../audio/SoundManager.js';
import { getPartDef } from '../data/parts.js';
import {
  getState,
  getPrestigeLevel,
  toggleMute,
  toggleAiPopover,
  setTestCustomerOverride,
  setCameraView,
  getRemainingCountByView,
  showToast,
  setScreen,
  startNewShift,
  isCustomerWatchingNow,
  isShiftPaused,
  tickCustomerAi,
  completePartRemoval,
  triggerCaughtMidShift,
  resolveHandover,
  decideRarePart,
} from '../state.js';

const RING_CIRC = 2 * Math.PI * 16; // r=16

function buildModalHtml(shift) {
  const modal = shift.modal;
  if (!modal) return '';

  if (modal.type === 'rare_choice') {
    const p = modal.part;
    return `
      <div class="modal-backdrop">
        <div class="modal-card is-gold">
          <span class="modal-kicker is-gold">★ 稀有件二選一</span>
          <h2 class="modal-title">順手拆到好嘢呀師傅！</h2>
          <div class="rare-showcase">
            <div class="rare-showcase-name">${p.name}</div>
            <div class="rare-showcase-price">劏車場回收價：$${p.price.toLocaleString()}</div>
          </div>
          <p class="modal-body">直接賣出去袋錢，定係留返第 3 階段裝落自己架車？</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-gold btn-block" data-modal-action="rare-sell">
              賣去劏車場 (+$${p.price.toLocaleString()})
            </button>
            <button type="button" class="btn btn-jade btn-block" data-modal-action="rare-keep">
              留返自用（入庫）
            </button>
          </div>
        </div>
      </div>
    `;
  }

  if (modal.type === 'review') {
    const starsStr = '★'.repeat(modal.stars) + '☆'.repeat(Math.max(0, 5 - modal.stars));
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <span class="modal-kicker">交車成功</span>
          <h2 class="modal-title">安全過關，袋錢走人！</h2>
          <div class="review-box">
            <div class="review-head">
              <span>${modal.reviewerName}</span>
              <span class="review-stars">${starsStr}</span>
            </div>
            <p class="review-quote">「${modal.reviewText}」</p>
          </div>
          <div class="breakdown-box">
            <div class="breakdown-row">
              <span>拆走零件</span>
              <span class="val">${modal.removedCount} 件</span>
            </div>
            <div class="breakdown-row">
              <span>今轉收益</span>
              <span class="val">+$${modal.baseEarnings.toLocaleString()}</span>
            </div>
            ${
              modal.bonusEarnings > 0
                ? `<div class="breakdown-row is-bonus">
                    <span>盒仔 Van 加成</span>
                    <span class="val">+$${modal.bonusEarnings.toLocaleString()}</span>
                  </div>`
                : ''
            }
            <div class="breakdown-row is-bonus">
              <span>車房威望</span>
              <span class="val">+${modal.repGain}${modal.leveledUp ? ` → Lv.${modal.newLevel}!` : ''}</span>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-primary btn-block" data-modal-action="next-shift">接下一架車</button>
            <button type="button" class="btn btn-ghost btn-block" data-modal-action="go-title">返門口</button>
          </div>
        </div>
      </div>
    `;
  }

  if (modal.type === 'caught') {
    return `
      <div class="modal-backdrop">
        <div class="modal-card is-caught">
          <span class="modal-kicker is-red">${modal.variant === 'midshift' ? '當場斷正' : '交車穿煲'}</span>
          <h2 class="modal-title">${modal.title}</h2>
          <div class="review-box" style="border-color:#DC2626;background:#FEF2F2;">
            <p class="review-quote" style="color:#991B1B;">「${modal.quote}」</p>
          </div>
          <div class="breakdown-box">
            <div class="breakdown-row is-loss">
              <span>沒收今轉收益</span>
              <span class="val">-$${modal.forfeited.toLocaleString()}</span>
            </div>
            <div class="breakdown-row is-loss">
              <span>扣減聲譽</span>
              <span class="val">-${modal.repPenalty}</span>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-primary btn-block" data-modal-action="next-shift">頂硬上，再整下一架</button>
            <button type="button" class="btn btn-ghost btn-block" data-modal-action="go-title">返門口</button>
          </div>
        </div>
      </div>
    `;
  }

  return `
    <div class="modal-backdrop">
      <div class="newspaper-card">
        <div class="newspaper-siren-strip"></div>
        <div class="newspaper-masthead">
          <span class="newspaper-paper">香港車壇日報</span>
          <span class="newspaper-meta">號外 EXTRA</span>
        </div>
        <span class="newspaper-tag">突發新聞</span>
        <h2 class="newspaper-headline">${modal.headline}</h2>
        <p class="newspaper-lead"><strong>出事原因：</strong>${modal.reasonText}。<br />${modal.body}</p>
        <div class="newspaper-keep">✓ 車庫、現金、稀有件同圖鑑紀錄全部保留。</div>
        <button type="button" class="btn btn-primary btn-block" data-modal-action="next-shift">換個招牌重新開工</button>
      </div>
    </div>
  `;
}

export function mountPlayView(container, sceneManager, canvasEl) {
  const root = document.createElement('div');
  root.className = 'screen-layer play-layer';
  container.innerHTML = '';
  container.appendChild(root);

  let loadedShiftRef = null;
  let holdTarget = null; // { slotIndex, lugnutIndex, partId, def, elapsedMs, durationMs, sparkCd, screenX, screenY }
  let lastAiState = null;
  let lastBubble = null;
  let lastTimerStr = '';
  let lastCashStr = '';
  let lastModalRef = undefined;
  let lastPopoverOpen = null;
  let lastView = null;
  let lastCountsSig = '';
  let lastOnboardStep = null;

  function loadShiftInto3D(shift) {
    loadedShiftRef = shift;
    sceneManager.setMode('play');
    sceneManager.loadPlayShift(shift.car, shift.customer, shift.parts);
    buildHudShell();
  }

  function spawnFloatText(xPx, yPx, text, variant = '') {
    const fx = root.querySelector('#fx-layer');
    if (!fx) return;
    const el = document.createElement('div');
    el.className = `fx-float ${variant}`;
    el.style.left = `${Math.max(48, Math.min(fx.clientWidth - 48, xPx))}px`;
    el.style.top = `${Math.max(70, Math.min(fx.clientHeight - 90, yPx))}px`;
    el.textContent = text;
    fx.appendChild(el);
    window.setTimeout(() => el.remove(), 1180);
  }

  function hideHoldPill() {
    const pill = root.querySelector('#hold-pill');
    if (pill) pill.style.display = 'none';
  }

  function showOrUpdateHoldPill(xPx, yPx, def, progress01) {
    const pill = root.querySelector('#hold-pill');
    if (!pill) return;
    const frameW = root.clientWidth || 360;
    const clampedX = Math.max(82, Math.min(frameW - 82, xPx));
    const clampedY = Math.max(108, yPx);
    pill.style.display = 'inline-flex';
    pill.style.left = `${clampedX}px`;
    pill.style.top = `${clampedY}px`;
    pill.classList.toggle('is-rare', Boolean(def.isRare));
    pill.querySelector('#hold-name').textContent = def.name;
    pill.querySelector('#hold-price').textContent = `$${def.price.toLocaleString()}`;
    const fg = pill.querySelector('#hold-ring-fg');
    if (fg) {
      fg.setAttribute('stroke-dashoffset', (RING_CIRC * (1 - Math.min(1, progress01))).toFixed(1));
    }
  }

  function stopHolding() {
    if (!holdTarget) return;
    soundManager.stopDismantle();
    sceneManager.setPartHolding(holdTarget.slotIndex, holdTarget.lugnutIndex, false);
    holdTarget = null;
    hideHoldPill();
    const s = getState();
    if (s.shift) {
      s.shift.holdingSlotIndex = null;
      s.shift.holdingLugnutIndex = null;
      s.shift.holdingProgress = 0;
    }
  }

  function onCanvasPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    const s = getState();
    const shift = s.shift;
    if (s.screen !== 'play' || !shift || isShiftPaused()) return;

    soundManager.unlock();
    const hit = sceneManager.pickPartAtClientPoint(e.clientX, e.clientY);
    if (!hit) return;

    e.preventDefault();
    const slot = shift.parts[hit.partSlotIndex];
    if (!slot || slot.removed) return;
    const def = getPartDef(hit.partId);
    if (!def) return;

    if (isCustomerWatchingNow(shift)) {
      triggerCaughtMidShift();
      return;
    }

    stopHolding();
    const rect = canvasEl.getBoundingClientRect();
    const drillBonus = 1 + (s.save.tools.drillLevel || 0) * 0.5;
    holdTarget = {
      slotIndex: hit.partSlotIndex,
      lugnutIndex: hit.lugnutIndex,
      partId: hit.partId,
      def,
      elapsedMs: 0,
      durationMs: Math.max(520, Math.round(def.holdMs / drillBonus)),
      sparkCd: 70,
      screenX: e.clientX - rect.left,
      screenY: e.clientY - rect.top,
    };

    shift.holdingSlotIndex = hit.partSlotIndex;
    shift.holdingLugnutIndex = hit.lugnutIndex;
    shift.holdingProgress = 0;

    sceneManager.setPartHolding(hit.partSlotIndex, hit.lugnutIndex, true);
    showOrUpdateHoldPill(holdTarget.screenX, holdTarget.screenY, def, 0);
    soundManager.startDismantle(s.save.tools.drillLevel || 0);
  }

  function buildHudShell() {
    const s = getState();
    const shift = s.shift;
    if (!shift) return;
    const lv = getPrestigeLevel(s.save.reputation);

    root.innerHTML = `
      <div class="danger-vignette" id="danger-vignette"></div>

      <div class="hud-top-wrap">
        <div class="hud-bar">
          <div class="hud-pills-left">
            <span class="hud-pill is-cash" id="hud-cash">$${s.save.cash.toLocaleString()}</span>
            <button type="button" class="hud-pill" id="hud-lv-btn">
              Lv.${lv} ▾
            </button>
            <span class="hud-pill is-timer" id="hud-timer">${Math.ceil(shift.timeLeft)}s</span>
          </div>

          <div class="hud-pills-right">
            <button type="button" class="chip-btn" id="nav-garage-btn" title="我的車庫（第 3 階段）">
              🔧<span class="chip-dot">3</span>
            </button>
            <button type="button" class="chip-btn" id="nav-shop-btn" title="商店（第 2 階段）">
              🛒<span class="chip-dot">2</span>
            </button>
            <button type="button" class="chip-btn" id="nav-codex-btn" title="圖鑑（第 2 階段）">
              📖<span class="chip-dot">2</span>
            </button>
            <button type="button" class="chip-btn" id="hud-mute-btn" aria-label="開關音效">
              ${s.save.settings.muted ? '🔇' : '🔊'}
            </button>
          </div>
        </div>

        <div class="hud-sub-row">
          <span class="shift-tag" id="shift-car-tag">
            Lv.${shift.car.level} ${shift.car.name} · ${shift.customer.name}
          </span>
          <span class="shift-cash-mini" id="shift-cash-mini">今轉 $${shift.shiftCash.toLocaleString()}</span>
        </div>

        <div class="ai-popover" id="ai-popover" style="display:${s.aiPopoverOpen ? 'flex' : 'none'}">
          <div class="ai-popover-head">
            <span>客人 AI 試玩切換</span>
            <button type="button" class="chip-btn" id="ai-popover-close" style="width:24px;height:24px;font-size:12px;">✕</button>
          </div>
          ${[
            { id: 'auto', label: '跟威望自動配對', sub: `Lv.${lv}` },
            { id: 'uncle', label: 'Lv.1 佛系阿叔', sub: '睇馬經' },
            { id: 'enthusiast', label: 'Lv.2 醒目車迷', sub: '查車章' },
            { id: 'rich_kid', label: 'Lv.3 奄尖富二代', sub: '成日擰頭' },
            { id: 'cctv', label: 'Lv.4 人肉 CCTV', sub: '假動作' },
          ]
            .map(
              (o) => `
            <button type="button" class="ai-opt ${s.testCustomerOverride === o.id ? 'is-active' : ''}" data-ai-mode="${o.id}">
              <span>${o.label}</span>
              <small>${o.sub}</small>
            </button>
          `,
            )
            .join('')}
        </div>

        <div class="customer-alert-wrap">
          <div class="alert-banner is-safe" id="alert-banner"></div>
          <div class="speech-bubble" id="speech-bubble"></div>
        </div>
      </div>

      <div class="onboard-hint" id="onboard-hint" style="display:none;"></div>

      <div class="hold-pill" id="hold-pill" style="display:none;">
        <svg class="hold-ring-svg" viewBox="0 0 40 40">
          <circle class="hold-ring-bg" cx="20" cy="20" r="16" />
          <circle class="hold-ring-fg" id="hold-ring-fg" cx="20" cy="20" r="16"
            stroke-dasharray="${RING_CIRC.toFixed(1)}"
            stroke-dashoffset="${RING_CIRC.toFixed(1)}" />
        </svg>
        <div class="hold-meta">
          <span class="hold-name" id="hold-name"></span>
          <span class="hold-price" id="hold-price"></span>
        </div>
      </div>

      <div class="fx-layer" id="fx-layer"></div>

      <div class="play-bottom-dock">
        <div class="view-tabs">
          <button type="button" class="view-tab" data-view="front">
            <span class="v-ico">🚗</span><span>車頭</span>
            <span class="view-count-pip" id="pip-front"></span>
          </button>
          <button type="button" class="view-tab" data-view="wheel">
            <span class="v-ico">🛞</span><span>車轆</span>
            <span class="view-count-pip" id="pip-wheel"></span>
          </button>
          <button type="button" class="view-tab" data-view="cabin">
            <span class="v-ico">🪑</span><span>車廂</span>
            <span class="view-count-pip" id="pip-cabin"></span>
          </button>
          <button type="button" class="view-tab" data-view="customer" id="tab-customer">
            <span class="v-ico">👀</span><span>望客</span>
          </button>
        </div>
        <button type="button" class="btn btn-primary handover-dock-btn" id="handover-btn">
          <span class="h-ico">🔑</span><span>交車</span>
        </button>
      </div>

      <div id="modal-slot"></div>
    `;

    root.querySelector('#hud-mute-btn').addEventListener('click', () => toggleMute());
    root.querySelector('#hud-lv-btn').addEventListener('click', () => toggleAiPopover());
    root.querySelector('#ai-popover-close').addEventListener('click', () => toggleAiPopover(false));
    root.querySelectorAll('[data-ai-mode]').forEach((btn) => {
      btn.addEventListener('click', () => setTestCustomerOverride(btn.dataset.aiMode));
    });
    root.querySelector('#nav-garage-btn').addEventListener('click', () => {
      soundManager.playUiClick();
      showToast('「我的車庫（9大改裝＋自畫車章）」第 3 階段開放');
    });
    root.querySelector('#nav-shop-btn').addEventListener('click', () => {
      soundManager.playUiClick();
      showToast('「工具商店（電批・凍檸茶・貼牌筆）」第 2 階段開放');
    });
    root.querySelector('#nav-codex-btn').addEventListener('click', () => {
      soundManager.playUiClick();
      showToast('「黑心圖鑑＋15 款客車」第 2 階段開放');
    });
    root.querySelectorAll('.view-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        stopHolding();
        setCameraView(tab.dataset.view);
      });
    });
    root.querySelector('#handover-btn').addEventListener('click', () => {
      soundManager.unlock();
      resolveHandover();
    });

    lastAiState = null;
    lastBubble = null;
    lastTimerStr = '';
    lastCashStr = '';
    lastModalRef = undefined;
    lastPopoverOpen = s.aiPopoverOpen;
    lastView = null;
    lastCountsSig = '';
    lastOnboardStep = null;

    syncAlertUi(shift);
    syncViewTabs(shift);
    syncModal(shift);
    syncOnboarding(shift);
  }

  function syncAlertUi(shift) {
    const aiState = shift.ai.state;
    const bubble = shift.ai.bubbleText;
    if (aiState === lastAiState && bubble === lastBubble) return;
    lastAiState = aiState;
    lastBubble = bubble;

    const banner = root.querySelector('#alert-banner');
    const speech = root.querySelector('#speech-bubble');
    const vig = root.querySelector('#danger-vignette');
    const custTab = root.querySelector('#tab-customer');

    if (banner) {
      if (aiState === 'watching') {
        banner.className = 'alert-banner is-danger';
        banner.innerHTML = `<span class="alert-badge-icon">!</span><span>𥄫實你！快放手</span>`;
      } else if (aiState === 'fakeout_peek') {
        banner.className = 'alert-banner is-danger';
        banner.innerHTML = `<span class="alert-badge-icon">!</span><span>陰濕伸頭！縮手</span>`;
      } else if (aiState === 'warning' || aiState === 'fakeout_warning') {
        banner.className = 'alert-banner is-warn';
        banner.innerHTML = `<span class="alert-badge-icon">!</span><span>${aiState === 'fakeout_warning' ? '有人閃返嚟！' : '準備望過嚟！'}</span>`;
      } else if (aiState === 'away') {
        banner.className = 'alert-banner is-safe';
        banner.textContent = '行開咗・趁機快拆！';
      } else {
        banner.className = 'alert-banner is-safe';
        banner.textContent = '冇望住・安心開工';
      }
    }

    if (speech) {
      speech.textContent = bubble;
      speech.classList.toggle('is-fakeout', aiState === 'fakeout_peek');
      speech.style.display = aiState === 'away' || aiState === 'distracted' || aiState === 'fakeout_peek' || aiState === 'warning' || aiState === 'fakeout_warning' || aiState === 'watching' ? 'block' : 'none';
    }

    if (vig) {
      vig.classList.toggle('is-warn', aiState === 'warning' || aiState === 'fakeout_warning');
      vig.classList.toggle('is-danger', aiState === 'watching' || aiState === 'fakeout_peek');
    }

    if (custTab) {
      custTab.classList.toggle('is-alert', aiState === 'warning' || aiState === 'fakeout_warning' || aiState === 'fakeout_peek');
    }
  }

  function syncViewTabs(shift) {
    if (shift.cameraView !== lastView) {
      lastView = shift.cameraView;
      sceneManager.setCameraView(shift.cameraView);
      root.querySelectorAll('.view-tab').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.view === shift.cameraView);
      });
    }

    const counts = getRemainingCountByView(shift);
    const sig = `${counts.front}|${counts.wheel}|${counts.cabin}`;
    if (sig !== lastCountsSig) {
      lastCountsSig = sig;
      ['front', 'wheel', 'cabin'].forEach((k) => {
        const pip = root.querySelector(`#pip-${k}`);
        if (!pip) return;
        pip.textContent = String(counts[k]);
        pip.style.display = counts[k] > 0 ? 'inline-flex' : 'none';
      });
    }
  }

  function syncOnboarding(shift) {
    if (shift.onboardingStep === lastOnboardStep) return;
    lastOnboardStep = shift.onboardingStep;
    const hint = root.querySelector('#onboard-hint');
    if (!hint) return;
    if (shift.onboardingStep === 'dismantle') {
      hint.textContent = '👆 直接長按車頭大燈或車章試拆';
      hint.style.display = 'inline-block';
    } else if (shift.onboardingStep === 'dodge') {
      hint.textContent = '👀 彈出紅白 ! 就即刻放手扮抹車';
      hint.style.display = 'inline-block';
    } else {
      hint.style.display = 'none';
    }
  }

  function syncModal(shift) {
    if (lastModalRef === shift.modal) return;
    lastModalRef = shift.modal;
    const slot = root.querySelector('#modal-slot');
    if (!slot) return;
    slot.innerHTML = buildModalHtml(shift);

    slot.querySelectorAll('[data-modal-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.modalAction;
        if (act === 'rare-sell') decideRarePart('sell');
        else if (act === 'rare-keep') decideRarePart('keep');
        else if (act === 'next-shift') startNewShift();
        else if (act === 'go-title') setScreen('title');
      });
    });
  }

  function updateFromState(s) {
    if (s.screen !== 'play' || !s.shift) return;
    if (loadedShiftRef !== s.shift) {
      stopHolding();
      loadShiftInto3D(s.shift);
      return;
    }

    const cashEl = root.querySelector('#hud-cash');
    const cashStr = `$${s.save.cash.toLocaleString()}`;
    if (cashEl && cashStr !== lastCashStr) {
      lastCashStr = cashStr;
      cashEl.textContent = cashStr;
    }

    const shiftMini = root.querySelector('#shift-cash-mini');
    if (shiftMini) shiftMini.textContent = `今轉 $${s.shift.shiftCash.toLocaleString()}`;

    const muteBtn = root.querySelector('#hud-mute-btn');
    if (muteBtn) muteBtn.textContent = s.save.settings.muted ? '🔇' : '🔊';

    if (lastPopoverOpen !== s.aiPopoverOpen) {
      lastPopoverOpen = s.aiPopoverOpen;
      const pop = root.querySelector('#ai-popover');
      if (pop) pop.style.display = s.aiPopoverOpen ? 'flex' : 'none';
      if (s.aiPopoverOpen) stopHolding();
    }

    syncAlertUi(s.shift);
    syncViewTabs(s.shift);
    syncOnboarding(s.shift);
    syncModal(s.shift);
  }

  function tick(dtSec) {
    const s = getState();
    const shift = s.shift;
    if (s.screen !== 'play' || !shift) return { aiState: 'distracted', handPose: 'idle', holdProgress: 0, wheelWobble: false };

    if (!isShiftPaused()) {
      shift.timeLeft = Math.max(0, shift.timeLeft - dtSec);
      const tStr = `${Math.ceil(shift.timeLeft)}s`;
      if (tStr !== lastTimerStr) {
        lastTimerStr = tStr;
        const tEl = root.querySelector('#hud-timer');
        if (tEl) {
          tEl.textContent = tStr;
          tEl.classList.toggle('is-urgent', shift.timeLeft <= 8);
        }
      }

      if (shift.timeLeft <= 0) {
        stopHolding();
        resolveHandover();
      } else {
        const { stateChanged, cue } = tickCustomerAi(dtSec);
        if (stateChanged) {
          if (cue === 'warning') soundManager.playCustomerWarning();
          if (cue === 'fakeout') soundManager.playCctvFakeout();
          syncAlertUi(shift);
        }

        if (holdTarget && isCustomerWatchingNow(shift)) {
          stopHolding();
          triggerCaughtMidShift();
        } else if (holdTarget) {
          const dtMs = dtSec * 1000;
          holdTarget.elapsedMs += dtMs;
          const p = Math.min(1, holdTarget.elapsedMs / holdTarget.durationMs);
          shift.holdingProgress = p;
          soundManager.updateDismantleProgress(p);
          showOrUpdateHoldPill(holdTarget.screenX, holdTarget.screenY, holdTarget.def, p);

          holdTarget.sparkCd -= dtMs;
          if (holdTarget.sparkCd <= 0) {
            holdTarget.sparkCd = 145;
            sceneManager.spawnHoldSpark(holdTarget.slotIndex, holdTarget.lugnutIndex);
          }

          if (p >= 1) {
            const done = holdTarget;
            stopHolding();
            const worldPos = sceneManager.detachPartWithPhysics(done.slotIndex, done.lugnutIndex);
            const res = completePartRemoval(done.slotIndex, done.lugnutIndex);
            if (res) {
              const pt = worldPos ? sceneManager.projectWorldToScreen(worldPos) : { x: done.screenX, y: done.screenY };
              const label = res.def.isRare ? '★ 稀有件！' : `+$${res.earned.toLocaleString()}`;
              spawnFloatText(pt.x, pt.y - 18, label, res.def.isRare ? 'is-rare' : '');
              if (res.triggeredCreak) {
                const warnMsg =
                  res.def.hiddenCategory === 'limit_lugnut'
                    ? '吱呀…個轆鬆歪咗！'
                    : '吱呀…剩返一盞燈！';
                spawnFloatText(root.clientWidth * 0.5, root.clientHeight * 0.38, warnMsg, 'is-creak');
              }
            }
          }
        }
      }
    }

    const lugSlot = shift.parts.find((p) => p.partId === 'wheel_lugnut');
    const handPose =
      shift.modal && shift.modal.type === 'caught'
        ? 'caught'
        : holdTarget
          ? 'working'
          : 'idle';

    return {
      aiState: shift.ai.state,
      handPose,
      holdProgress: holdTarget ? holdTarget.elapsedMs / holdTarget.durationMs : 0,
      wheelWobble: Boolean(lugSlot && lugSlot.lugnutsRemoved >= 2),
    };
  }

  const onWindowRelease = () => stopHolding();
  const onContext = (e) => e.preventDefault();

  canvasEl.addEventListener('pointerdown', onCanvasPointerDown);
  canvasEl.addEventListener('contextmenu', onContext);
  window.addEventListener('pointerup', onWindowRelease);
  window.addEventListener('pointercancel', onWindowRelease);
  window.addEventListener('blur', onWindowRelease);

  loadShiftInto3D(getState().shift);

  return {
    update: updateFromState,
    tick,
    cleanup: () => {
      stopHolding();
      canvasEl.removeEventListener('pointerdown', onCanvasPointerDown);
      canvasEl.removeEventListener('contextmenu', onContext);
      window.removeEventListener('pointerup', onWindowRelease);
      window.removeEventListener('pointercancel', onWindowRelease);
      window.removeEventListener('blur', onWindowRelease);
    },
  };
}
