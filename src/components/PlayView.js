import { soundManager } from '../audio/SoundManager.js';
import { getPartDef, getRepairTaskDef } from '../data/parts.js';
import {
  getState,
  getPrestigeLevel,
  getShiftEconomics,
  getRepairProgress,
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
  completeRepairTask,
  completePartRemoval,
  triggerCaughtMidShift,
  resolveHandover,
  decideRarePart,
} from '../state.js';

const RING_CIRC = 2 * Math.PI * 16;

function formatSignedMoney(val) {
  return val >= 0 ? `+$${val.toLocaleString()}` : `-$${Math.abs(val).toLocaleString()}`;
}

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
          <p class="modal-body">直接賣出去補貼盈虧，定係留返第 3 階段裝落自己架車？</p>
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
        <div class="modal-card ${modal.isLoss ? 'is-caught' : ''}">
          <span class="modal-kicker ${modal.isLoss ? 'is-red' : ''}">
            ${modal.isLoss ? `蝕本生意 ${formatSignedMoney(modal.finalDelta)}` : `交車成功 ${formatSignedMoney(modal.finalDelta)}`}
          </span>
          <h2 class="modal-title">${modal.isLoss ? '整得好靚，但計錯數蝕錢…' : '安全過關，回本又賺到錢！'}</h2>
          <div class="review-box">
            <div class="review-head">
              <span>${modal.reviewerName}</span>
              <span class="review-stars">${starsStr}</span>
            </div>
            <p class="review-quote">「${modal.reviewText}」</p>
          </div>
          <div class="breakdown-box">
            <div class="breakdown-row">
              <span>正價維修費</span>
              <span class="val">+$${modal.honestFee.toLocaleString()}</span>
            </div>
            <div class="breakdown-row is-loss">
              <span>燈油火蠟＋零件成本</span>
              <span class="val">-$${modal.operatingCost.toLocaleString()}</span>
            </div>
            <div class="breakdown-row">
              <span>偷拆外快（${modal.removedCount} 件）</span>
              <span class="val">+$${modal.stolenCash.toLocaleString()}</span>
            </div>
            ${
              modal.bonusEarnings > 0
                ? `<div class="breakdown-row is-bonus">
                    <span>盒仔 Van 加成</span>
                    <span class="val">+$${modal.bonusEarnings.toLocaleString()}</span>
                  </div>`
                : ''
            }
            <div class="breakdown-row ${modal.isLoss ? 'is-loss' : 'is-bonus'}" style="border-top:1.5px dashed #C9B293;padding-top:5px;">
              <span>本轉淨盈虧</span>
              <span class="val">${formatSignedMoney(modal.finalDelta)}</span>
            </div>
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
    const tag = modal.variant === 'midshift' ? '當場斷正' : modal.variant === 'timeout' ? '超時走客' : '交車穿煲';
    return `
      <div class="modal-backdrop">
        <div class="modal-card is-caught">
          <span class="modal-kicker is-red">${tag}</span>
          <h2 class="modal-title">${modal.title}</h2>
          <div class="review-box" style="border-color:#DC2626;background:#FEF2F2;">
            <p class="review-quote" style="color:#991B1B;">「${modal.quote}」</p>
          </div>
          <div class="breakdown-box">
            <div class="breakdown-row is-loss">
              <span>損失偷拆外快</span>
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
  let holdTarget = null; // { kind: 'repair'|'steal', slotIndex, lugnutIndex, repairIndex, def, elapsedMs, durationMs, sparkCd, screenX, screenY }
  let lastAiState = null;
  let lastBubble = null;
  let lastTimerStr = '';
  let lastCashStr = '';
  let lastModalRef = undefined;
  let lastPopoverOpen = null;
  let lastView = null;
  let lastCountsSig = '';
  let lastObjSig = '';

  function loadShiftInto3D(shift) {
    loadedShiftRef = shift;
    sceneManager.setMode('play');
    sceneManager.loadPlayShift(shift.car, shift.customer, shift.parts, shift.repairs);
    buildHudShell();
  }

  function spawnFloatText(xPx, yPx, text, variant = '') {
    const fx = root.querySelector('#fx-layer');
    if (!fx) return;
    const el = document.createElement('div');
    el.className = `fx-float ${variant}`;
    el.style.left = `${Math.max(52, Math.min(fx.clientWidth - 52, xPx))}px`;
    el.style.top = `${Math.max(82, Math.min(fx.clientHeight - 100, yPx))}px`;
    el.textContent = text;
    fx.appendChild(el);
    window.setTimeout(() => el.remove(), 1180);
  }

  function hideHoldPill() {
    const pill = root.querySelector('#hold-pill');
    if (pill) pill.style.display = 'none';
  }

  function showOrUpdateHoldPill(xPx, yPx, target, progress01) {
    const pill = root.querySelector('#hold-pill');
    if (!pill) return;
    const frameW = root.clientWidth || 360;
    const clampedX = Math.max(96, Math.min(frameW - 96, xPx));
    const clampedY = Math.max(132, yPx);
    const isRepair = target.kind === 'repair';
    const isRare = !isRepair && Boolean(target.def.isRare);

    pill.style.display = 'inline-flex';
    pill.style.left = `${clampedX}px`;
    pill.style.top = `${clampedY}px`;
    pill.classList.toggle('is-repair', isRepair);
    pill.classList.toggle('is-steal', !isRepair);
    pill.classList.toggle('is-rare', isRare);

    pill.querySelector('#hold-mode').textContent = isRepair
      ? '🔧 維修中・望住都整得'
      : '🕵️ 偷拆中・睇水！';
    pill.querySelector('#hold-name').textContent = isRepair
      ? target.def.name
      : `${target.def.name} $${target.def.price.toLocaleString()}`;

    const fg = pill.querySelector('#hold-ring-fg');
    if (fg) {
      fg.setAttribute('stroke-dashoffset', (RING_CIRC * (1 - Math.min(1, progress01))).toFixed(1));
    }
  }

  function stopHolding() {
    if (!holdTarget) return;
    soundManager.stopDismantle();
    if (holdTarget.kind === 'repair') {
      sceneManager.setRepairHolding(holdTarget.repairIndex, false);
    } else {
      sceneManager.setPartHolding(holdTarget.slotIndex, holdTarget.lugnutIndex, false);
    }
    holdTarget = null;
    hideHoldPill();
    const s = getState();
    if (s.shift) {
      s.shift.holdingKind = null;
      s.shift.holdingSlotIndex = null;
      s.shift.holdingLugnutIndex = null;
      s.shift.holdingRepairIndex = null;
      s.shift.holdingProgress = 0;
    }
  }

  function onCanvasPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    const s = getState();
    const shift = s.shift;
    if (s.screen !== 'play' || !shift || isShiftPaused()) return;

    soundManager.unlock();
    const hit = sceneManager.pickAtClientPoint(e.clientX, e.clientY);
    if (!hit) return;

    e.preventDefault();
    const rect = canvasEl.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    if (hit.kind === 'repair') {
      const rep = shift.repairs[hit.repairIndex];
      if (!rep || rep.fixed) return;
      const def = getRepairTaskDef(hit.taskId);
      if (!def) return;

      // SAFE! Repairing NEVER gets busted even while customer is staring!
      stopHolding();
      holdTarget = {
        kind: 'repair',
        repairIndex: hit.repairIndex,
        def,
        elapsedMs: 0,
        durationMs: def.holdMs,
        sparkCd: 90,
        screenX,
        screenY,
      };
      shift.holdingKind = 'repair';
      shift.holdingRepairIndex = hit.repairIndex;
      shift.holdingProgress = 0;
      sceneManager.setRepairHolding(hit.repairIndex, true);
      showOrUpdateHoldPill(screenX, screenY, holdTarget, 0);
      soundManager.startDismantle(0);
      return;
    }

    // Stealable part
    const slot = shift.parts[hit.partSlotIndex];
    if (!slot || slot.removed) return;
    const def = getPartDef(hit.partId);
    if (!def) return;

    if (isCustomerWatchingNow(shift)) {
      triggerCaughtMidShift();
      return;
    }

    stopHolding();
    const drillBonus = 1 + (s.save.tools.drillLevel || 0) * 0.5;
    holdTarget = {
      kind: 'steal',
      slotIndex: hit.partSlotIndex,
      lugnutIndex: hit.lugnutIndex,
      def,
      elapsedMs: 0,
      durationMs: Math.max(520, Math.round(def.holdMs / drillBonus)),
      sparkCd: 70,
      screenX,
      screenY,
    };

    shift.holdingKind = 'steal';
    shift.holdingSlotIndex = hit.partSlotIndex;
    shift.holdingLugnutIndex = hit.lugnutIndex;
    shift.holdingProgress = 0;

    sceneManager.setPartHolding(hit.partSlotIndex, hit.lugnutIndex, true);
    showOrUpdateHoldPill(screenX, screenY, holdTarget, 0);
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
            <button type="button" class="hud-pill" id="hud-lv-btn">Lv.${lv} ▾</button>
            <span class="hud-pill is-timer" id="hud-timer">${Math.ceil(shift.timeLeft)}s</span>
          </div>

          <div class="hud-pills-right">
            <button type="button" class="chip-btn" id="nav-garage-btn" title="我的車庫（第 3 階段）">🔧<span class="chip-dot">3</span></button>
            <button type="button" class="chip-btn" id="nav-shop-btn" title="商店（第 2 階段）">🛒<span class="chip-dot">2</span></button>
            <button type="button" class="chip-btn" id="nav-codex-btn" title="圖鑑（第 2 階段）">📖<span class="chip-dot">2</span></button>
            <button type="button" class="chip-btn" id="hud-mute-btn" aria-label="開關音效">${s.save.settings.muted ? '🔇' : '🔊'}</button>
          </div>
        </div>

        <div class="obj-bar">
          <div class="obj-pill is-repair-todo" id="obj-repair"></div>
          <div class="obj-pill is-loss" id="obj-profit"></div>
        </div>

        <div class="hud-sub-row">
          <span class="shift-tag">Lv.${shift.car.level} ${shift.car.name} · ${shift.customer.name}</span>
          <span class="shift-cost-mini">正價 $${shift.honestFee} / 成本 $${shift.operatingCost}</span>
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

      <div class="repair-markers-layer" id="repair-markers-layer"></div>

      <div class="hold-pill" id="hold-pill" style="display:none;">
        <svg class="hold-ring-svg" viewBox="0 0 40 40">
          <circle class="hold-ring-bg" cx="20" cy="20" r="16" />
          <circle class="hold-ring-fg" id="hold-ring-fg" cx="20" cy="20" r="16"
            stroke-dasharray="${RING_CIRC.toFixed(1)}"
            stroke-dashoffset="${RING_CIRC.toFixed(1)}" />
        </svg>
        <div class="hold-meta">
          <span class="hold-mode" id="hold-mode"></span>
          <span class="hold-name" id="hold-name"></span>
        </div>
      </div>

      <div class="fx-layer" id="fx-layer"></div>

      <div class="bottom-area">
        ${
          shift.showFirstCarGuide
            ? `<div class="first-car-guide" id="first-car-guide">
                <div>① 長按綠色 🔧 整好架車（個客望住都整得）</div>
                <div>② 正價唔夠回本！趁個客唔望偷拆其他零件賺錢</div>
              </div>`
            : ''
        }

        <div class="play-bottom-dock">
          <div class="view-tabs view-tabs-3">
            <button type="button" class="view-tab" data-view="front">
              <span class="v-ico">🚗</span><span>車頭</span>
              <span class="repair-pip" id="rpip-front" style="display:none;">🔧</span>
              <span class="view-count-pip" id="pip-front"></span>
            </button>
            <button type="button" class="view-tab" data-view="wheel">
              <span class="v-ico">🛞</span><span>車轆</span>
              <span class="repair-pip" id="rpip-wheel" style="display:none;">🔧</span>
              <span class="view-count-pip" id="pip-wheel"></span>
            </button>
            <button type="button" class="view-tab" data-view="cabin">
              <span class="v-ico">🪑</span><span>車廂</span>
              <span class="repair-pip" id="rpip-cabin" style="display:none;">🔧</span>
              <span class="view-count-pip" id="pip-cabin"></span>
            </button>
          </div>
          <button type="button" class="btn handover-dock-btn is-locked" id="handover-btn">
            <span class="h-main" id="handover-main">未整完</span>
            <span class="h-sub" id="handover-sub">按綠色🔧</span>
          </button>
        </div>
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
      resolveHandover({ timedOut: false });
    });

    lastAiState = null;
    lastBubble = null;
    lastTimerStr = '';
    lastCashStr = '';
    lastModalRef = undefined;
    lastPopoverOpen = s.aiPopoverOpen;
    lastView = null;
    lastCountsSig = '';
    lastObjSig = '';

    syncObjectives(shift);
    syncAlertUi(shift);
    syncViewTabs(shift);
    syncModal(shift);
  }

  function syncObjectives(shift) {
    const rep = getRepairProgress(shift);
    const eco = getShiftEconomics(shift);
    const sig = `${rep.done}/${rep.total}|${eco.netProfit}`;
    if (sig === lastObjSig) return;
    lastObjSig = sig;

    const repEl = root.querySelector('#obj-repair');
    if (repEl) {
      if (rep.allDone) {
        repEl.className = 'obj-pill is-repair-done';
        repEl.textContent = '✅ 可交車';
      } else {
        repEl.className = 'obj-pill is-repair-todo';
        repEl.textContent = `🔧 整車進度：${rep.done}/${rep.total}`;
      }
    }

    const profEl = root.querySelector('#obj-profit');
    if (profEl) {
      if (eco.netProfit < 0) {
        profEl.className = 'obj-pill is-loss';
        profEl.textContent = `💰 盈虧：${formatSignedMoney(eco.netProfit)}（仲蝕緊！）`;
      } else {
        profEl.className = 'obj-pill is-profit';
        profEl.textContent = `💰 盈虧：${formatSignedMoney(eco.netProfit)}（有錢賺！）`;
      }
    }

    const hBtn = root.querySelector('#handover-btn');
    const hMain = root.querySelector('#handover-main');
    const hSub = root.querySelector('#handover-sub');
    if (hBtn && hMain && hSub) {
      if (!rep.allDone) {
        hBtn.className = 'btn handover-dock-btn is-locked';
        hMain.textContent = '未整完';
        hSub.textContent = '按綠色🔧';
      } else if (eco.netProfit < 0) {
        hBtn.className = 'btn btn-primary handover-dock-btn';
        hMain.textContent = '交車結算';
        hSub.textContent = '仲蝕緊，偷多件？';
      } else {
        hBtn.className = 'btn btn-gold handover-dock-btn';
        hMain.textContent = '交車結算';
        hSub.textContent = `賺 ${formatSignedMoney(eco.netProfit)}`;
      }
    }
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

    if (banner) {
      if (aiState === 'watching') {
        banner.className = 'alert-banner is-danger';
        banner.innerHTML = `<span class="alert-badge-icon">!</span><span>𥄫實你！快放手（整車照整得）</span>`;
      } else if (aiState === 'fakeout_peek') {
        banner.className = 'alert-banner is-danger';
        banner.innerHTML = `<span class="alert-badge-icon">!</span><span>陰濕伸頭！偷拆快縮手</span>`;
      } else if (aiState === 'warning' || aiState === 'fakeout_warning') {
        banner.className = 'alert-banner is-warn';
        banner.innerHTML = `<span class="alert-badge-icon">!</span><span>${aiState === 'fakeout_warning' ? '有人閃返嚟！' : '眉頭一皺・準備望過嚟！'}</span>`;
      } else if (aiState === 'away') {
        banner.className = 'alert-banner is-safe';
        banner.textContent = '行開咗・趁機快拆！';
      } else {
        banner.className = 'alert-banner is-safe';
        banner.textContent = '冇望住・整車偷件都得';
      }
    }

    if (speech) {
      speech.textContent = bubble;
      speech.classList.toggle('is-fakeout', aiState === 'fakeout_peek');
    }

    if (vig) {
      vig.classList.toggle('is-warn', aiState === 'warning' || aiState === 'fakeout_warning');
      vig.classList.toggle('is-danger', aiState === 'watching' || aiState === 'fakeout_peek');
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
    const sig = ['front', 'wheel', 'cabin'].map((k) => `${counts[k].steal}:${counts[k].repair}`).join('|');
    if (sig !== lastCountsSig) {
      lastCountsSig = sig;
      ['front', 'wheel', 'cabin'].forEach((k) => {
        const pip = root.querySelector(`#pip-${k}`);
        const rpip = root.querySelector(`#rpip-${k}`);
        if (pip) {
          pip.textContent = String(counts[k].steal);
          pip.style.display = counts[k].steal > 0 ? 'inline-flex' : 'none';
        }
        if (rpip) {
          rpip.style.display = counts[k].repair > 0 ? 'inline-flex' : 'none';
        }
      });
    }
  }

  function syncRepairMarkers() {
    const layer = root.querySelector('#repair-markers-layer');
    if (!layer) return;
    const markers = sceneManager.getActiveRepairScreenMarkers();
    if (markers.length === 0) {
      layer.innerHTML = '';
      return;
    }
    const w = layer.clientWidth || 360;
    const h = layer.clientHeight || 640;
    layer.innerHTML = markers
      .filter((m) => m.inFront && m.x > -40 && m.x < w + 40 && m.y > 40 && m.y < h - 40)
      .map(
        (m) => `
        <div class="repair-marker" style="left:${Math.max(46, Math.min(w - 46, m.x)).toFixed(0)}px;top:${Math.max(120, Math.min(h - 110, m.y)).toFixed(0)}px;">
          🔧 維修
        </div>
      `,
      )
      .join('');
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

    const muteBtn = root.querySelector('#hud-mute-btn');
    if (muteBtn) muteBtn.textContent = s.save.settings.muted ? '🔇' : '🔊';

    if (lastPopoverOpen !== s.aiPopoverOpen) {
      lastPopoverOpen = s.aiPopoverOpen;
      const pop = root.querySelector('#ai-popover');
      if (pop) pop.style.display = s.aiPopoverOpen ? 'flex' : 'none';
      if (s.aiPopoverOpen) stopHolding();
    }

    syncObjectives(s.shift);
    syncAlertUi(s.shift);
    syncViewTabs(s.shift);
    syncModal(s.shift);
  }

  function tick(dtSec) {
    const s = getState();
    const shift = s.shift;
    if (s.screen !== 'play' || !shift) {
      return { aiState: 'distracted', handPose: 'idle', holdProgress: 0, wheelWobble: false };
    }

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
        resolveHandover({ timedOut: true });
      } else {
        const { stateChanged, cue } = tickCustomerAi(dtSec);
        if (stateChanged) {
          if (cue === 'warning') soundManager.playCustomerWarning();
          if (cue === 'fakeout') soundManager.playCctvFakeout();
          syncAlertUi(shift);
        }

        // ONLY stealing gets caught while watched! Repairing is 100% legit cover!
        if (holdTarget && holdTarget.kind === 'steal' && isCustomerWatchingNow(shift)) {
          stopHolding();
          triggerCaughtMidShift();
        } else if (holdTarget) {
          const dtMs = dtSec * 1000;
          holdTarget.elapsedMs += dtMs;
          const p = Math.min(1, holdTarget.elapsedMs / holdTarget.durationMs);
          shift.holdingProgress = p;
          soundManager.updateDismantleProgress(p);
          showOrUpdateHoldPill(holdTarget.screenX, holdTarget.screenY, holdTarget, p);

          holdTarget.sparkCd -= dtMs;
          if (holdTarget.sparkCd <= 0) {
            holdTarget.sparkCd = 145;
            const wp =
              holdTarget.kind === 'repair'
                ? sceneManager.getRepairWorldPos(holdTarget.repairIndex)
                : sceneManager.getPartWorldPos(holdTarget.slotIndex, holdTarget.lugnutIndex);
            sceneManager.spawnHoldSpark(wp, holdTarget.kind === 'repair');
          }

          if (p >= 1) {
            const done = holdTarget;
            stopHolding();
            if (done.kind === 'repair') {
              const pos = sceneManager.spawnRepairBurst(done.repairIndex);
              completeRepairTask(done.repairIndex);
              const pt = pos ? sceneManager.projectWorldToScreen(pos) : { x: done.screenX, y: done.screenY };
              spawnFloatText(pt.x, pt.y - 20, `✅ 修好：${done.def.name}`, 'is-fixed');
            } else {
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
                  spawnFloatText(root.clientWidth * 0.5, root.clientHeight * 0.42, warnMsg, 'is-creak');
                }
              }
            }
          }
        }
      }
    }

    syncRepairMarkers();

    const lugSlot = shift.parts.find((p) => p.partId === 'wheel_lugnut');
    const handPose =
      shift.modal && shift.modal.type === 'caught'
        ? 'caught'
        : holdTarget
          ? holdTarget.kind === 'repair'
            ? 'repairing'
            : 'working'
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
