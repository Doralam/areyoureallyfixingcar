import { soundManager } from '../audio/SoundManager.js';
import { getPartDef, getRepairTaskDef } from '../data/parts.js';
import {
  SHOP_CONSUMABLES,
  canAffordAnyShopItem,
  getDrillSpeedMult,
  getShopPrice,
} from '../data/shop.js';
import { buildNewspaperShareCanvas, shareOrDownloadNewspaper } from './NewspaperShare.js';
import {
  getState,
  getPrestigeLevel,
  getShiftPay,
  getRepairProgress,
  beginShiftWork,
  toggleMute,
  setCameraView,
  getRemainingCountByView,
  setScreen,
  openOverlayModal,
  hasUnseenCodex,
  useLemonTea,
  useFakeBadge,
  isFrontBadgeStolen,
  startNewShift,
  isCustomerWatchingNow,
  isShiftPaused,
  tickCustomerAi,
  completeRepairTask,
  completePartRemoval,
  triggerCaughtMidShift,
  resolveHandover,
  decideRarePart,
  showToast,
} from '../state.js';

const RING_CIRC = 2 * Math.PI * 16;
const PIN_RING_CIRC = 2 * Math.PI * 12;
const VIEW_LABELS = { front: '車頭', wheel: '車轆', cabin: '車廂' };
const VIEW_ORDER = ['front', 'wheel', 'cabin'];

function buildMagicNewspaperPhotoHtml() {
  return `
    <div class="magic-photo-frame is-color-3d">
      <div class="magic-photo-stage is-color-3d">
        <canvas id="crash-3d-canvas" width="560" height="300"></canvas>
        <div class="magic-color-grain"></div>
      </div>
      <div class="magic-photo-caption">▲ 現場彩色 3D 閉路電視直擊（循環動新聞）</div>
    </div>
  `;
}

function buildModalHtml(shift) {
  const modal = shift.modal;
  if (!modal) return '';

  if (modal.type === 'job_order') {
    const taskListHtml = (shift.repairs || [])
      .map((r, idx) => {
        const def = getRepairTaskDef(r.taskId);
        if (!def) return '';
        const num = idx === 0 ? '①' : idx === 1 ? '②' : `${idx + 1}.`;
        return `
          <div class="job-task-row">
            <span><strong>${num}</strong> 修補「${def.name}」</span>
            <span class="job-zone-tag">${VIEW_LABELS[def.viewZone] || ''}</span>
          </div>
        `;
      })
      .join('');
    const pRep = shift.personalRep || 0;
    const pBonus = shift.personalRepBonus || 0;
    const pRank = shift.personalRepRank || '學徒仔';

    return `
      <div class="modal-backdrop">
        <div class="modal-card job-order-card">
          <span class="modal-kicker">📋 派工單</span>
          <h2 class="modal-title">Lv.${shift.car.level} ${shift.car.name} · ${shift.customer.name}</h2>
          <div class="job-tasks-box">
            <div class="job-box-label">正經整車項目（望住都整得・進度唔歸零）</div>
            ${taskListHtml}
          </div>
          <div class="breakdown-box">
            <div class="breakdown-row">
              <span>基本人工</span>
              <span class="val">+$${(shift.baseWage || 0).toLocaleString()}</span>
            </div>
            <div class="job-rep-badge">
              ${
                pBonus > 0
                  ? `⭐ 個人聲望 ${pRep}（${pRank} · 底薪 +$${pBonus}）`
                  : `⭐ 個人聲望 ${pRep}（每 10 聲望底薪 +$2）`
              }
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-block" data-modal-action="begin-work">
            開始動工（${shift.maxTime}s）
          </button>
        </div>
      </div>
    `;
  }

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
          <p class="modal-body">直接賣出去袋外快，定係留返日後裝落自己架車？</p>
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
    const hasSide = (modal.stolenCash || 0) > 0;
    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <span class="modal-kicker">
            收工袋 +$${modal.finalDelta.toLocaleString()}
          </span>
          <h2 class="modal-title">${hasSide ? '交到貨又秘撈到外快！' : '老實交到貨，人工照出！'}</h2>
          <div class="review-box">
            <div class="review-head">
              <span>${modal.reviewerName}</span>
              <span class="review-stars">${starsStr}</span>
            </div>
            <p class="review-quote">「${modal.reviewText}」</p>
          </div>
          <div class="breakdown-box">
            <div class="breakdown-row">
              <span>基本人工</span>
              <span class="val">+$${modal.baseWage.toLocaleString()}</span>
            </div>
            <div class="breakdown-row">
              <span>秘撈外快（${modal.removedCount} 件）</span>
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
            <div class="breakdown-row is-bonus" style="border-top:1.5px dashed #C9B293;padding-top:5px;">
              <span>本轉實袋總數</span>
              <span class="val">+$${modal.finalDelta.toLocaleString()}</span>
            </div>
            <div class="breakdown-row is-bonus">
              <span>車房威望</span>
              <span class="val">+${modal.repGain}${modal.leveledUp ? ` → Lv.${modal.newLevel}!` : ''}</span>
            </div>
            <div class="breakdown-row is-bonus">
              <span>個人聲望（${modal.personalRepRank || '學徒仔'}）</span>
              <span class="val">+${modal.personalRepGain || 0}${modal.raiseGained > 0 ? ` · 底薪再加 +$${modal.raiseGained}！` : ''}</span>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-primary btn-block" data-modal-action="next-shift">接下一架車</button>
            <button type="button" class="btn btn-jade btn-block" data-modal-action="go-garage">🔧 去車庫改車</button>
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
              <span>沒收秘撈外快</span>
              <span class="val">-$${modal.forfeited.toLocaleString()}</span>
            </div>
            <div class="breakdown-row is-loss">
              <span>扣減車房威望</span>
              <span class="val">-${modal.repPenalty}</span>
            </div>
            <div class="breakdown-row is-loss">
              <span>個人聲望</span>
              <span class="val">-${modal.personalRepLoss || 0}</span>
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
      <div class="newspaper-card" id="newspaper-main-card">
        <div class="newspaper-siren-strip"></div>
        <div class="newspaper-masthead">
          <span class="newspaper-paper">香港車壇日報</span>
          <span class="newspaper-meta">號外 EXTRA</span>
        </div>
        <span class="newspaper-tag">突發新聞</span>
        <h2 class="newspaper-headline">${modal.headline}</h2>
        ${buildMagicNewspaperPhotoHtml()}
        <p class="newspaper-lead"><strong>出事原因：</strong>${modal.reasonText}。<br />${modal.body}</p>
        <div class="crash-penalty-box">
          <div class="breakdown-row is-loss">
            <span>事故罰款（應繳 $${(modal.fineAmount || 180).toLocaleString()}）</span>
            <span class="val">-$${(modal.finePaid || 0).toLocaleString()}</span>
          </div>
          <div class="breakdown-row is-loss">
            <span>累計出事轉工</span>
            <span class="val">${modal.jobChanges || 1} 次（底薪 -$${modal.wagePenalty || 2}）</span>
          </div>
          <div class="breakdown-row is-loss">
            <span>個人聲望</span>
            <span class="val">-${modal.personalRepLoss || 20}（現時 ${modal.personalRep ?? 0}）</span>
          </div>
        </div>
        <div class="newspaper-keep">✓ 車庫、稀有件同圖鑑紀錄保留；但每次重新搵工底薪永久減 $2（最低 $5）。</div>
        <div class="modal-actions">
          <button type="button" class="btn btn-gold btn-block" data-modal-action="share-news">📸 分享／儲存呢份號外</button>
          <button type="button" class="btn btn-primary btn-block" data-modal-action="next-shift">💼 交罰款・重新搵工（底薪 -$2）</button>
          <button type="button" class="btn btn-ghost btn-block" data-modal-action="go-title">🏠 返回主頁</button>
        </div>
      </div>
      <div class="modal-card share-card-modal news-share-overlay" id="news-share-overlay" style="display:none;">
        <div class="overlay-head">
          <h2 class="modal-title" style="margin:0;">📰 分享號外圖片</h2>
          <button type="button" class="chip-btn" id="news-share-back-btn" aria-label="返回報紙">✕</button>
        </div>
        <div class="share-card-preview-wrap">
          <img id="news-share-img" class="share-card-img" src="" alt="香港車壇日報號外" />
        </div>
        <div class="share-card-tip">💡 手機可直接長按圖片儲存相片，或者撳掣分享</div>
        <div class="modal-actions">
          <button type="button" class="btn btn-gold btn-block" id="news-share-dl-btn">📤 立即分享 / 下載圖片</button>
          <button type="button" class="btn btn-ghost btn-block" id="news-share-close-btn">← 返回報紙</button>
        </div>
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
  let holdTarget = null;
  let dragState = null;
  let stealWatchedSec = 0;
  let selectedRepairIndex = null;
  let lastAlertSig = '';
  let lastTimerStr = '';
  let lastCashStr = '';
  let lastModalRef = undefined;
  let lastView = null;
  let lastCountsSig = '';
  let lastObjSig = '';
  let lastTickSlot = null;
  let lastBgmMode = 'work';

  function loadShiftInto3D(shift) {
    loadedShiftRef = shift;
    selectedRepairIndex = null;
    dragState = null;
    stealWatchedSec = 0;
    lastAlertSig = '';
    lastTickSlot = null;
    lastBgmMode = 'work';
    soundManager.setBgmMode('work');
    sceneManager.stopCrashPhoto();
    sceneManager.setMode('play');
    sceneManager.loadPlayShift(shift.car, shift.customer, shift.parts, shift.repairs, shift.customerVariant);
    buildHudShell();
  }

  function getActiveViewRepair(shift) {
    if (!shift) return null;
    const candidates = (shift.repairs || []).filter((r) => {
      if (r.fixed) return false;
      const def = getRepairTaskDef(r.taskId);
      return def && def.viewZone === shift.cameraView;
    });
    if (candidates.length === 0) return null;
    const chosen = candidates.find((c) => c.repairIndex === selectedRepairIndex) || candidates[0];
    selectedRepairIndex = chosen.repairIndex;
    return { ...chosen, def: getRepairTaskDef(chosen.taskId) };
  }

  function spawnFloatText(xPx, yPx, text, variant = '') {
    const fx = root.querySelector('#fx-layer');
    if (!fx) return;
    const el = document.createElement('div');
    el.className = `fx-float ${variant}`;
    el.style.left = `${Math.max(52, Math.min(fx.clientWidth - 52, xPx))}px`;
    el.style.top = `${Math.max(82, Math.min(fx.clientHeight - 110, yPx))}px`;
    el.textContent = text;
    fx.appendChild(el);
    window.setTimeout(() => el.remove(), 1180);
  }

  function hideHoldPill() {
    const pill = root.querySelector('#hold-pill');
    if (pill) pill.style.display = 'none';
  }

  function updateRepairThumbProgress(progress01) {
    const fill = root.querySelector('#repair-thumb-fill');
    if (fill) {
      fill.style.width = `${Math.min(100, Math.max(0, progress01 * 100)).toFixed(1)}%`;
    }
  }

  function syncResetPill() {
    const resetBtn = root.querySelector('#cam-reset-btn');
    if (resetBtn) {
      resetBtn.style.display = sceneManager.isPlayCameraOffset() ? 'inline-flex' : 'none';
    }
  }

  function showOrUpdateHoldPill(xPx, yPx, target, progress01) {
    const pill = root.querySelector('#hold-pill');
    if (!pill) return;
    const frameW = root.clientWidth || 360;
    const clampedX = Math.max(96, Math.min(frameW - 96, xPx));
    // Always float 86px ABOVE fingertip so thumb never covers the label or ring!
    const offsetY = Math.max(128, yPx - 86);
    const isRepair = target.kind === 'repair';
    const isRare = !isRepair && Boolean(target.def.isRare);

    pill.style.display = 'inline-flex';
    pill.style.left = `${clampedX}px`;
    pill.style.top = `${offsetY}px`;
    pill.classList.toggle('is-repair', isRepair);
    pill.classList.toggle('is-steal', !isRepair);
    pill.classList.toggle('is-rare', isRare);
    pill.classList.toggle('is-heavy', Boolean(!isRepair && target.isHeavy));

    pill.querySelector('#hold-mode').textContent = isRepair
      ? '🔧 維修中・望住都整得'
      : '🕵️ 偷拆中・睇水！';
    pill.querySelector('#hold-name').textContent = isRepair
      ? `${target.def.name} ${Math.round(Math.min(1, progress01) * 100)}%`
      : `${target.def.name} $${target.def.price.toLocaleString()}`;

    const fg = pill.querySelector('#hold-ring-fg');
    if (fg) {
      fg.setAttribute('stroke-dashoffset', (RING_CIRC * (1 - Math.min(1, progress01))).toFixed(1));
    }
  }

  function stopHolding() {
    if (!holdTarget) return;
    soundManager.stopDismantle();
    const s = getState();
    if (holdTarget.kind === 'repair') {
      sceneManager.setRepairHolding(holdTarget.repairIndex, false);
      const tb = root.querySelector('#repair-thumb-btn');
      if (tb) tb.classList.remove('is-holding');
    } else {
      sceneManager.setPartHolding(holdTarget.slotIndex, holdTarget.lugnutIndex, false);
    }
    holdTarget = null;
    stealWatchedSec = 0;
    hideHoldPill();
    if (s.shift) {
      s.shift.holdingKind = null;
      s.shift.holdingSlotIndex = null;
      s.shift.holdingLugnutIndex = null;
      s.shift.holdingRepairIndex = null;
      s.shift.holdingProgress = 0;
      // Preserve cumulative progress visually after releasing repair hold!
      syncRepairThumbBtn(s.shift);
      syncAlertUi(s.shift, { isStealing: false, isRepairing: false, stealWatchedSec: 0 });
    }
  }

  function beginRepairHold(repairIndex, { viaThumb = false, screenX = 180, screenY = 360 } = {}) {
    const s = getState();
    const shift = s.shift;
    if (!shift || isShiftPaused()) return;
    const rep = shift.repairs[repairIndex];
    if (!rep || rep.fixed) return;
    const def = getRepairTaskDef(rep.taskId);
    if (!def) return;

    soundManager.unlock();
    stopHolding();
    const startMs = Math.max(0, Math.min(def.holdMs, rep.elapsedMs || 0));
    const startP = startMs / def.holdMs;
    holdTarget = {
      kind: 'repair',
      repairIndex,
      viaThumb,
      def,
      elapsedMs: startMs,
      durationMs: def.holdMs,
      isHeavy: false,
      sparkCd: 90,
      screenX,
      screenY,
    };
    shift.holdingKind = 'repair';
    shift.holdingRepairIndex = repairIndex;
    shift.holdingProgress = startP;
    sceneManager.setRepairHolding(repairIndex, true);
    if (viaThumb) {
      const tb = root.querySelector('#repair-thumb-btn');
      if (tb) tb.classList.add('is-holding');
      updateRepairThumbProgress(startP);
      const titleEl = root.querySelector('#rt-title');
      if (titleEl) {
        const pct = Math.round(startP * 100);
        titleEl.textContent = pct > 0 ? `🔧 繼續維修：${def.name} ${pct}%` : `🔧 長按維修：${def.name}`;
      }
    } else {
      showOrUpdateHoldPill(screenX, screenY, holdTarget, startP);
    }
    soundManager.startDismantle(0, { heavy: false });
    soundManager.updateDismantleProgress(startP);
    syncAlertUi(shift, { isStealing: false, isRepairing: true, stealWatchedSec: 0 });
  }

  function onCanvasPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    const s = getState();
    const shift = s.shift;
    if (s.screen !== 'play' || !shift || isShiftPaused()) return;

    soundManager.unlock();
    const hit = sceneManager.pickAtClientPoint(e.clientX, e.clientY);
    if (!hit) {
      // Empty space drag adjusts camera viewing angle in play screen!
      dragState = { pointerId: e.pointerId, lastX: e.clientX, lastY: e.clientY };
      e.preventDefault();
      return;
    }

    e.preventDefault();
    dragState = null;
    const rect = canvasEl.getBoundingClientRect();
    const screenX = e.clientX - rect.left;
    const screenY = e.clientY - rect.top;

    if (hit.kind === 'repair') {
      selectedRepairIndex = hit.repairIndex;
      syncRepairThumbBtn(shift);
      beginRepairHold(hit.repairIndex, { viaThumb: false, screenX, screenY });
      return;
    }

    const slot = shift.parts[hit.partSlotIndex];
    if (!slot || slot.removed) return;
    const def = getPartDef(hit.partId);
    if (!def) return;

    stopHolding();
    stealWatchedSec = 0;
    const removedHeadlights = shift.parts.filter((p) => {
      const pd = getPartDef(p.partId);
      return pd && pd.hiddenCategory === 'limit_headlight' && p.removed;
    }).length;
    const isHeavy =
      def.hiddenCategory === 'fatal' ||
      (def.hiddenCategory === 'limit_lugnut' && slot.lugnutsRemoved >= 2) ||
      (def.hiddenCategory === 'limit_headlight' && removedHeadlights >= 1);

    const drillSpeed = getDrillSpeedMult(s.save.tools.drillLevel || 0);
    holdTarget = {
      kind: 'steal',
      slotIndex: hit.partSlotIndex,
      lugnutIndex: hit.lugnutIndex,
      def,
      elapsedMs: 0,
      durationMs: Math.max(420, Math.round(def.holdMs / drillSpeed)),
      isHeavy,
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
    soundManager.startDismantle(s.save.tools.drillLevel || 0, { heavy: isHeavy });
    syncAlertUi(shift, { isStealing: true, isRepairing: false, stealWatchedSec: 0 });
  }

  function onCanvasPointerMove(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const dx = e.clientX - dragState.lastX;
    const dy = e.clientY - dragState.lastY;
    dragState.lastX = e.clientX;
    dragState.lastY = e.clientY;
    sceneManager.nudgePlayCamera(dx, dy);
    syncResetPill();
  }

  function buildHudShell() {
    const s = getState();
    const shift = s.shift;
    if (!shift) return;

    root.innerHTML = `
      <div class="danger-vignette" id="danger-vignette"></div>

      <div class="hud-top-wrap">
        <div class="hud-bar hud-bar-slim hud-row-1">
          <div class="hud-pill is-cash" id="hud-cash-pill">
            <span id="hud-cash">💰 $${s.save.cash.toLocaleString()}</span>
            <span class="hud-side-bonus" id="hud-side-bonus" style="display:none;"></span>
          </div>

          <div class="timer-badge" id="hud-timer">⏱ ${Math.ceil(shift.timeLeft)}s</div>

          <div class="hud-top-right">
            <button type="button" class="hud-nav-pill is-shop" id="nav-shop-btn" aria-label="工具商店">🛒 商店</button>
            <button type="button" class="chip-btn hud-mute-solo" id="hud-mute-btn" aria-label="開關音效">${s.save.settings.muted ? '🔇' : '🔊'}</button>
          </div>
        </div>

        <div class="timer-bar-track">
          <div class="timer-bar-fill" id="timer-bar-fill" style="width:100%;"></div>
        </div>

        <div class="hud-second-row">
          <button type="button" class="obj-pill is-repair-todo obj-pill-btn" id="obj-repair"></button>
          <div class="hud-nav-group">
            <button type="button" class="hud-nav-pill" id="nav-garage-btn" aria-label="我的車庫">🚗 車庫</button>
            <button type="button" class="hud-nav-pill" id="nav-codex-btn" aria-label="黑心圖鑑">📖 圖鑑</button>
          </div>
        </div>

        <div class="customer-alert-wrap" id="customer-alert-wrap" style="display:none;">
          <div class="alert-banner is-safe" id="alert-banner"></div>
          <div class="speech-bubble" id="speech-bubble"></div>
        </div>
      </div>

      <div class="steal-dots-layer" id="steal-dots-layer"></div>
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

      <button type="button" class="side-view-arrow is-left" id="view-arrow-left" style="display:none;" aria-label="向左轉視角">
        <span class="sva-chevron">❮</span>
        <span class="sva-label" id="view-arrow-left-label">車頭</span>
        <span class="sva-dot" id="view-arrow-left-dot" style="display:none;"></span>
      </button>
      <button type="button" class="side-view-arrow is-right" id="view-arrow-right" style="display:none;" aria-label="向右轉視角">
        <span class="sva-chevron">❯</span>
        <span class="sva-label" id="view-arrow-right-label">車轆</span>
        <span class="sva-dot" id="view-arrow-right-dot" style="display:none;"></span>
      </button>

      <div class="bottom-area">
        <div class="cam-utility-row">
          <button type="button" class="cam-reset-pill" id="cam-reset-btn" style="display:none;">↺ 回正視角</button>
          <button type="button" class="tool-quick-btn is-badge is-two-line" id="use-badge-btn" style="display:none;"></button>
        </div>

        <div class="view-tabs view-tabs-3 view-tabs-clean view-tabs-hero">
          <button type="button" class="view-tab" data-view="front">
            <span class="v-ico">🚗</span><span>睇車頭</span>
            <span class="repair-pip" id="rpip-front" style="display:none;">待修</span>
            <span class="view-count-pip" id="pip-front"></span>
          </button>
          <button type="button" class="view-tab" data-view="wheel">
            <span class="v-ico">🛞</span><span>睇車轆</span>
            <span class="repair-pip" id="rpip-wheel" style="display:none;">待修</span>
            <span class="view-count-pip" id="pip-wheel"></span>
          </button>
          <button type="button" class="view-tab" data-view="cabin">
            <span class="v-ico">🪑</span><span>睇車廂</span>
            <span class="repair-pip" id="rpip-cabin" style="display:none;">待修</span>
            <span class="view-count-pip" id="pip-cabin"></span>
          </button>
        </div>

        <div class="play-action-dock">
          <button type="button" class="tool-quick-btn is-two-line" id="use-tea-btn"></button>
          <button type="button" class="repair-thumb-btn" id="repair-thumb-btn" style="display:none;">
            <span class="repair-thumb-fill" id="repair-thumb-fill"></span>
            <span class="repair-thumb-content">
              <span class="rt-title" id="rt-title">🔧 長按維修</span>
              <span class="rt-sub" id="rt-sub">望住都整得・進度唔歸零</span>
            </span>
          </button>
          <button type="button" class="btn handover-dock-btn is-locked" id="handover-btn">
            <span class="h-main" id="handover-main">交車</span>
            <span class="h-sub" id="handover-sub">0/2</span>
          </button>
        </div>
      </div>

      <div id="modal-slot"></div>
    `;

    root.querySelector('#hud-mute-btn').addEventListener('click', () => toggleMute());
    root.querySelector('#nav-garage-btn').addEventListener('click', () => {
      stopHolding();
      soundManager.playUiClick();
      setScreen('garage');
    });
    root.querySelector('#nav-shop-btn').addEventListener('click', () => {
      stopHolding();
      openOverlayModal('shop');
    });
    root.querySelector('#nav-codex-btn').addEventListener('click', () => {
      stopHolding();
      openOverlayModal('codex');
    });

    root.querySelector('#obj-repair').addEventListener('click', () => {
      const sNow = getState();
      const shiftNow = sNow.shift;
      if (!shiftNow || isShiftPaused()) return;
      const nextRep = (shiftNow.repairs || []).find((r) => !r.fixed);
      if (!nextRep) return;
      const def = getRepairTaskDef(nextRep.taskId);
      if (def && def.viewZone !== shiftNow.cameraView) {
        stopHolding();
        selectedRepairIndex = nextRep.repairIndex;
        setCameraView(def.viewZone);
      }
    });

    root.querySelector('#cam-reset-btn').addEventListener('click', () => {
      soundManager.playUiClick();
      sceneManager.resetPlayCameraOffset();
      syncResetPill();
    });

    ['#view-arrow-left', '#view-arrow-right'].forEach((sel) => {
      const arrowBtn = root.querySelector(sel);
      if (!arrowBtn) return;
      arrowBtn.addEventListener('click', (e) => {
        if (isShiftPaused()) return;
        const targetView = e.currentTarget.dataset.targetView;
        if (!targetView) return;
        stopHolding();
        selectedRepairIndex = null;
        setCameraView(targetView);
      });
    });

    root.querySelector('#use-tea-btn').addEventListener('click', () => {
      stopHolding();
      const sNow = getState();
      if ((sNow.save.tools.lemonTeaCount || 0) <= 0) {
        showToast('去士多買支凍檸茶，可以支開個客 5 秒！');
        openOverlayModal('shop');
        return;
      }
      const res = useLemonTea();
      if (res.ok) {
        spawnFloatText(root.clientWidth * 0.5, root.clientHeight * 0.3, '🧋 請客飲凍檸茶 5s！', 'is-fixed');
      }
    });

    root.querySelector('#use-badge-btn').addEventListener('click', () => {
      stopHolding();
      const sNow = getState();
      if ((sNow.save.tools.fakeBadgeCount || 0) <= 0) {
        showToast('去士多買支山寨貼牌筆，頂替車頭章！');
        openOverlayModal('shop');
        return;
      }
      const res = useFakeBadge();
      if (res.ok) {
        sceneManager.applyFakeBadge(sNow.save.customLogo && sNow.save.customLogo.dataUrl);
        spawnFloatText(root.clientWidth * 0.5, root.clientHeight * 0.44, '🖍️ 山寨車章印好！', 'is-rare');
      }
    });

    root.querySelectorAll('.view-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        stopHolding();
        const targetView = tab.dataset.view;
        const sNow = getState();
        if (sNow.shift && sNow.shift.cameraView === targetView) {
          soundManager.playUiClick();
          sceneManager.resetPlayCameraOffset();
          syncResetPill();
        } else {
          selectedRepairIndex = null;
          setCameraView(targetView);
        }
      });
    });

    const thumbBtn = root.querySelector('#repair-thumb-btn');
    thumbBtn.addEventListener('pointerdown', (e) => {
      if (thumbBtn.dataset.mode === 'jump') return;
      e.preventDefault();
      const sNow = getState();
      const activeRep = getActiveViewRepair(sNow.shift);
      if (activeRep) {
        beginRepairHold(activeRep.repairIndex, { viaThumb: true });
      }
    });
    thumbBtn.addEventListener('click', () => {
      if (thumbBtn.dataset.mode !== 'jump') return;
      const targetView = thumbBtn.dataset.targetView;
      if (targetView) {
        stopHolding();
        selectedRepairIndex = null;
        setCameraView(targetView);
      }
    });
    thumbBtn.addEventListener('pointerup', () => stopHolding());
    thumbBtn.addEventListener('pointercancel', () => stopHolding());
    thumbBtn.addEventListener('contextmenu', (e) => e.preventDefault());

    root.querySelector('#handover-btn').addEventListener('click', () => {
      soundManager.unlock();
      resolveHandover({ timedOut: false });
    });

    lastAlertSig = '';
    lastTimerStr = '';
    lastCashStr = '';
    lastModalRef = undefined;
    lastView = null;
    lastCountsSig = '';
    lastObjSig = '';

    syncObjectives(shift);
    syncAlertUi(shift, { isStealing: false, isRepairing: false, stealWatchedSec: 0 });
    syncViewTabs(shift);
    syncRepairThumbBtn(shift);
    syncToolButtons(s);
    syncModal(shift);
  }

  function syncChipNotifyDot(btn, show) {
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

  function syncToolButtons(s) {
    const tools = s.save.tools || {};
    const teaCount = tools.lemonTeaCount || 0;
    const badgeCount = tools.fakeBadgeCount || 0;
    const teaPrice = getShopPrice(SHOP_CONSUMABLES.lemon_tea.price, s.save.activeChassisId);
    const badgePrice = getShopPrice(SHOP_CONSUMABLES.fake_badge.price, s.save.activeChassisId);
    const isWatched = Boolean(s.shift && isCustomerWatchingNow(s.shift));

    const teaBtn = root.querySelector('#use-tea-btn');
    if (teaBtn) {
      if (teaCount > 0) {
        teaBtn.innerHTML = `<span class="tq-main">🧋 請飲檸茶 ×${teaCount}</span><span class="tq-sub">支開個客 5 秒！</span>`;
      } else {
        teaBtn.innerHTML = `<span class="tq-main">🧋 凍檸茶</span><span class="tq-sub">買凍檸茶 $${teaPrice}</span>`;
      }
      teaBtn.classList.toggle('is-empty', teaCount <= 0);
      teaBtn.classList.toggle('is-recommended', teaCount > 0 && isWatched);
    }
    const badgeBtn = root.querySelector('#use-badge-btn');
    if (badgeBtn) {
      const showBadge = Boolean(s.shift && isFrontBadgeStolen(s.shift) && !s.shift.fakeBadgeApplied);
      badgeBtn.style.display = showBadge ? 'inline-flex' : 'none';
      if (badgeCount > 0) {
        badgeBtn.innerHTML = `<span class="tq-main">🖍️ 貼牌筆 ×${badgeCount}</span><span class="tq-sub">頂替車頭章</span>`;
      } else {
        badgeBtn.innerHTML = `<span class="tq-main">🖍️ 貼牌筆</span><span class="tq-sub">買 $${badgePrice}</span>`;
      }
      badgeBtn.classList.toggle('is-empty', badgeCount <= 0);
    }
    syncChipNotifyDot(root.querySelector('#nav-shop-btn'), canAffordAnyShopItem(s.save));
    syncChipNotifyDot(root.querySelector('#nav-codex-btn'), hasUnseenCodex(s.save));
  }

  function syncRepairThumbBtn(shift) {
    const btn = root.querySelector('#repair-thumb-btn');
    const titleEl = root.querySelector('#rt-title');
    const subEl = root.querySelector('#rt-sub');
    if (!btn || !titleEl || !subEl) return;
    const activeRep = getActiveViewRepair(shift);
    if (activeRep) {
      const progress01 = Math.max(0, Math.min(1, (activeRep.elapsedMs || 0) / activeRep.def.holdMs));
      const pct = Math.round(progress01 * 100);
      btn.dataset.mode = 'hold';
      btn.dataset.targetView = '';
      btn.classList.remove('is-jump');
      btn.style.display = 'flex';
      updateRepairThumbProgress(progress01);
      titleEl.textContent =
        pct > 0 ? `🔧 繼續修：${activeRep.def.name} ${pct}%` : `🔧 長按修：${activeRep.def.name}`;
      subEl.textContent = '望住都整得・進度唔歸零';
      return;
    }

    const nextRep = shift && (shift.repairs || []).find((r) => !r.fixed);
    const nextDef = nextRep ? getRepairTaskDef(nextRep.taskId) : null;
    if (nextDef) {
      btn.dataset.mode = 'jump';
      btn.dataset.targetView = nextDef.viewZone;
      btn.classList.add('is-jump');
      btn.classList.remove('is-holding');
      btn.style.display = 'flex';
      updateRepairThumbProgress(0);
      titleEl.textContent = `👉 去睇${VIEW_LABELS[nextDef.viewZone] || ''}修：${nextDef.name}`;
      subEl.textContent = '點一下跳去下一個待修位';
      return;
    }

    btn.dataset.mode = '';
    btn.dataset.targetView = '';
    btn.classList.remove('is-jump', 'is-holding');
    btn.style.display = 'none';
  }

  function syncObjectives(shift) {
    const rep = getRepairProgress(shift);
    const pay = getShiftPay(shift);
    const sig = `${rep.done}/${rep.total}|${pay.stolenCash}|${pay.baseWage}`;
    if (sig === lastObjSig) return;
    lastObjSig = sig;

    const repEl = root.querySelector('#obj-repair');
    if (repEl) {
      if (rep.allDone) {
        repEl.className = 'obj-pill is-repair-done obj-pill-btn';
        repEl.textContent = '✅ 可交車';
      } else {
        repEl.className = 'obj-pill is-repair-todo obj-pill-btn';
        repEl.textContent = `🔧 整車 ${rep.done}/${rep.total}`;
      }
    }

    const bonusEl = root.querySelector('#hud-side-bonus');
    if (bonusEl) {
      if (pay.stolenCash > 0) {
        bonusEl.textContent = `+$${pay.stolenCash.toLocaleString()}`;
        bonusEl.style.display = 'inline-flex';
      } else {
        bonusEl.textContent = '';
        bonusEl.style.display = 'none';
      }
    }

    const hBtn = root.querySelector('#handover-btn');
    const hMain = root.querySelector('#handover-main');
    const hSub = root.querySelector('#handover-sub');
    if (hBtn && hMain && hSub) {
      if (!rep.allDone) {
        hBtn.className = 'btn handover-dock-btn is-locked';
        hMain.textContent = '交車';
        hSub.textContent = `${rep.done}/${rep.total}`;
      } else if (pay.stolenCash <= 0) {
        hBtn.className = 'btn btn-primary handover-dock-btn is-ready';
        hMain.textContent = '交車收工';
        hSub.textContent = '未秘撈喎？';
      } else {
        hBtn.className = 'btn btn-gold handover-dock-btn is-ready';
        hMain.textContent = '✅ 交車收工';
        hSub.textContent = `+$${pay.totalPreview.toLocaleString()}`;
      }
    }
  }

  function syncAlertUi(shift, { isStealing = false, isRepairing = false, stealWatchedSec: watched = 0 } = {}) {
    const aiState = shift.ai.state;
    const bubble = shift.ai.bubbleText;
    const secTick = Math.ceil(Math.max(0, 2.0 - watched) * 5);
    const sig = `${aiState}|${bubble}|${isStealing ? 1 : 0}|${isRepairing ? 1 : 0}|${isStealing ? secTick : 0}`;
    if (sig === lastAlertSig) return;
    lastAlertSig = sig;

    const wrap = root.querySelector('#customer-alert-wrap');
    const banner = root.querySelector('#alert-banner');
    const speech = root.querySelector('#speech-bubble');
    const vig = root.querySelector('#danger-vignette');

    const showAlert = aiState !== 'distracted';
    if (wrap) wrap.style.display = showAlert ? 'flex' : 'none';

    const watchingNow = aiState === 'watching' || aiState === 'fakeout_peek';
    const dangerStealing = watchingNow && isStealing;

    if (banner && showAlert) {
      if (watchingNow) {
        if (isStealing) {
          const leftStr = Math.max(0, 2.0 - watched).toFixed(1);
          banner.className = 'alert-banner is-danger';
          banner.innerHTML = `<span class="alert-badge-icon">!</span><span>${aiState === 'fakeout_peek' ? '陰濕伸頭！' : '𥄫實你！'}快放手 (${leftStr}s)</span>`;
        } else if (isRepairing) {
          banner.className = 'alert-banner is-safe';
          banner.textContent = '🔧 客人望緊你・正經維修冇事';
        } else {
          banner.className = 'alert-banner is-calm';
          banner.textContent = aiState === 'fakeout_peek' ? '👀 客人突然伸頭望返入嚟' : '👀 客人望緊過嚟';
        }
      } else if (aiState === 'warning' || aiState === 'fakeout_warning') {
        banner.className = 'alert-banner is-warn';
        banner.innerHTML = `<span class="alert-badge-icon">!</span><span>${aiState === 'fakeout_warning' ? '有人閃返嚟！' : '眉頭一皺・準備望過嚟！'}</span>`;
      } else if (aiState === 'away') {
        banner.className = 'alert-banner is-safe';
        banner.textContent =
          (shift.ai.teaDistractSec || 0) > 0
            ? '🧋 凍檸茶嘆緊！放心拆 5s'
            : '行開咗・趁機快拆！';
      }
    }

    if (speech && showAlert) {
      speech.textContent = bubble;
      speech.classList.toggle('is-fakeout', aiState === 'fakeout_peek');
    }

    if (vig) {
      vig.classList.toggle('is-warn', (aiState === 'warning' || aiState === 'fakeout_warning') && isStealing);
      vig.classList.toggle('is-danger', dangerStealing);
    }

    // Keep iced lemon tea highlight pulse synced when customer watches!
    const teaBtn = root.querySelector('#use-tea-btn');
    if (teaBtn) {
      const hasTea = ((getState().save.tools && getState().save.tools.lemonTeaCount) || 0) > 0;
      teaBtn.classList.toggle('is-recommended', hasTea && watchingNow);
    }
  }

  function syncSideArrows(shift, counts = null) {
    const leftBtn = root.querySelector('#view-arrow-left');
    const rightBtn = root.querySelector('#view-arrow-right');
    if (!leftBtn || !rightBtn) return;
    if (!shift || isShiftPaused()) {
      leftBtn.style.display = 'none';
      rightBtn.style.display = 'none';
      return;
    }
    const c = counts || getRemainingCountByView(shift);
    const idx = VIEW_ORDER.indexOf(shift.cameraView);
    const leftTarget = idx > 0 ? VIEW_ORDER[idx - 1] : null;
    const rightTarget = idx >= 0 && idx < VIEW_ORDER.length - 1 ? VIEW_ORDER[idx + 1] : null;

    if (leftTarget) {
      const hasTodo = Boolean(c[leftTarget] && c[leftTarget].repair > 0);
      leftBtn.dataset.targetView = leftTarget;
      leftBtn.style.display = 'inline-flex';
      leftBtn.classList.toggle('has-repair-todo', hasTodo);
      const lbl = root.querySelector('#view-arrow-left-label');
      if (lbl) lbl.textContent = VIEW_LABELS[leftTarget] || '';
      const dot = root.querySelector('#view-arrow-left-dot');
      if (dot) dot.style.display = hasTodo ? 'block' : 'none';
    } else {
      leftBtn.style.display = 'none';
      leftBtn.dataset.targetView = '';
    }

    if (rightTarget) {
      const hasTodo = Boolean(c[rightTarget] && c[rightTarget].repair > 0);
      rightBtn.dataset.targetView = rightTarget;
      rightBtn.style.display = 'inline-flex';
      rightBtn.classList.toggle('has-repair-todo', hasTodo);
      const lbl = root.querySelector('#view-arrow-right-label');
      if (lbl) lbl.textContent = VIEW_LABELS[rightTarget] || '';
      const dot = root.querySelector('#view-arrow-right-dot');
      if (dot) dot.style.display = hasTodo ? 'block' : 'none';
    } else {
      rightBtn.style.display = 'none';
      rightBtn.dataset.targetView = '';
    }
  }

  function syncViewTabs(shift) {
    const viewChanged = shift.cameraView !== lastView;
    if (viewChanged) {
      lastView = shift.cameraView;
      sceneManager.setCameraView(shift.cameraView);
      syncResetPill();
      root.querySelectorAll('.view-tab').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.view === shift.cameraView);
      });
      syncRepairThumbBtn(shift);
    }

    const counts = getRemainingCountByView(shift);
    const sig = ['front', 'wheel', 'cabin'].map((k) => `${counts[k].steal}:${counts[k].repair}`).join('|');
    if (sig !== lastCountsSig || viewChanged) {
      lastCountsSig = sig;
      ['front', 'wheel', 'cabin'].forEach((k) => {
        const pip = root.querySelector(`#pip-${k}`);
        const rpip = root.querySelector(`#rpip-${k}`);
        const tabEl = root.querySelector(`.view-tab[data-view="${k}"]`);
        const hasTodo = counts[k].repair > 0;
        if (pip) {
          pip.textContent = String(counts[k].steal);
          pip.style.display = counts[k].steal > 0 ? 'inline-flex' : 'none';
        }
        if (rpip) rpip.style.display = hasTodo ? 'inline-flex' : 'none';
        if (tabEl) tabEl.classList.toggle('has-repair-todo', hasTodo && k !== shift.cameraView);
      });
      syncRepairThumbBtn(shift);
    }
    syncSideArrows(shift, counts);
  }

  function syncStealDots(shift) {
    const layer = root.querySelector('#steal-dots-layer');
    if (!layer) return;
    if (!shift || isShiftPaused()) {
      if (layer.childElementCount > 0) layer.innerHTML = '';
      return;
    }
    const markers = sceneManager.getActiveStealScreenMarkers();
    const w = layer.clientWidth || 360;
    const h = layer.clientHeight || 640;
    const visible = markers.filter((m) => m.inFront && m.x > 14 && m.x < w - 14 && m.y > 106 && m.y < h - 152);
    const keepKeys = new Set();

    for (const m of visible) {
      const key = `${m.slotIndex}:${m.lugnutIndex === null ? 'x' : m.lugnutIndex}`;
      keepKeys.add(key);
      let el = layer.querySelector(`[data-dot-key="${key}"]`);
      if (!el) {
        el = document.createElement('div');
        el.className = `steal-dot${m.isRare ? ' is-rare' : ''}${m.lugnutIndex !== null ? ' is-lugnut' : ''}`;
        el.dataset.dotKey = key;
        layer.appendChild(el);
      }
      el.style.left = `${m.x.toFixed(1)}px`;
      el.style.top = `${m.y.toFixed(1)}px`;
    }

    Array.from(layer.children).forEach((child) => {
      if (!keepKeys.has(child.dataset.dotKey)) child.remove();
    });
  }

  function syncRepairMarkers(shift) {
    const layer = root.querySelector('#repair-markers-layer');
    if (!layer) return;
    if (!shift || isShiftPaused()) {
      if (layer.childElementCount > 0) layer.innerHTML = '';
      return;
    }
    const markers = sceneManager.getActiveRepairScreenMarkers();
    const w = layer.clientWidth || 360;
    const h = layer.clientHeight || 640;
    const visible = markers.filter((m) => m.inFront && m.x > 16 && m.x < w - 16 && m.y > 96 && m.y < h - 152);
    const keepKeys = new Set();

    for (const m of visible) {
      const key = String(m.repairIndex);
      keepKeys.add(key);
      const rep = shift.repairs[m.repairIndex];
      const def = rep ? getRepairTaskDef(rep.taskId) : null;
      const p = rep && def ? Math.max(0, Math.min(1, (rep.elapsedMs || 0) / def.holdMs)) : 0;
      const dashOffset = (PIN_RING_CIRC * (1 - p)).toFixed(1);

      let el = layer.querySelector(`[data-pin-key="${key}"]`);
      if (!el) {
        el = document.createElement('div');
        el.className = 'repair-pin';
        el.dataset.pinKey = key;
        el.innerHTML = `
          <svg class="repair-pin-ring" viewBox="0 0 30 30" aria-hidden="true">
            <circle class="rp-bg" cx="15" cy="15" r="12" />
            <circle class="rp-fg" cx="15" cy="15" r="12"
              stroke-dasharray="${PIN_RING_CIRC.toFixed(1)}"
              stroke-dashoffset="${PIN_RING_CIRC.toFixed(1)}" />
          </svg>
          <span class="repair-pin-ico">🔧</span>
        `;
        layer.appendChild(el);
      }
      el.classList.toggle('is-selected', m.repairIndex === selectedRepairIndex);
      el.classList.toggle('has-progress', p > 0);
      el.style.left = `${m.x.toFixed(1)}px`;
      el.style.top = `${m.y.toFixed(1)}px`;
      const fg = el.querySelector('.rp-fg');
      if (fg) fg.setAttribute('stroke-dashoffset', dashOffset);
    }

    Array.from(layer.children).forEach((child) => {
      if (!keepKeys.has(child.dataset.pinKey)) child.remove();
    });
  }

  function syncModal(shift) {
    if (lastModalRef === shift.modal) return;
    lastModalRef = shift.modal;
    const slot = root.querySelector('#modal-slot');
    if (!slot) return;
    slot.innerHTML = buildModalHtml(shift);
    syncSideArrows(shift);

    if (shift.modal && shift.modal.type === 'gameover') {
      const crashCanvas = slot.querySelector('#crash-3d-canvas');
      if (crashCanvas) {
        sceneManager.startCrashPhoto(shift.modal.crashKind, shift.car, crashCanvas);
      }
      if (lastBgmMode !== 'chill') {
        lastBgmMode = 'chill';
        soundManager.setBgmMode('off');
      }

      const mainCard = slot.querySelector('#newspaper-main-card');
      const shareOverlay = slot.querySelector('#news-share-overlay');
      const shareImg = slot.querySelector('#news-share-img');
      const shareDlBtn = slot.querySelector('#news-share-dl-btn');
      let lastShareCanvas = null;

      const closeNewsShare = () => {
        if (shareOverlay) shareOverlay.style.display = 'none';
        if (mainCard) mainCard.style.display = 'flex';
      };

      const backBtn = slot.querySelector('#news-share-back-btn');
      const closeBtn = slot.querySelector('#news-share-close-btn');
      if (backBtn) backBtn.addEventListener('click', closeNewsShare);
      if (closeBtn) closeBtn.addEventListener('click', closeNewsShare);
      if (shareDlBtn) {
        shareDlBtn.addEventListener('click', () => {
          if (lastShareCanvas) {
            shareOrDownloadNewspaper(lastShareCanvas, shift.modal.headline);
          }
        });
      }

      const shareBtn = slot.querySelector('[data-modal-action="share-news"]');
      if (shareBtn && crashCanvas && shareOverlay && shareImg) {
        shareBtn.addEventListener('click', () => {
          soundManager.playUiClick();
          lastShareCanvas = buildNewspaperShareCanvas(crashCanvas, shift, getState());
          shareImg.src = lastShareCanvas.toDataURL('image/png');
          if (mainCard) mainCard.style.display = 'none';
          shareOverlay.style.display = 'flex';
        });
      }
    } else {
      sceneManager.stopCrashPhoto();
    }

    slot.querySelectorAll('[data-modal-action]').forEach((btn) => {
      const act = btn.dataset.modalAction;
      if (act === 'share-news') return;
      btn.addEventListener('click', () => {
        if (act === 'begin-work') beginShiftWork();
        else if (act === 'rare-sell') decideRarePart('sell');
        else if (act === 'rare-keep') decideRarePart('keep');
        else if (act === 'next-shift') startNewShift();
        else if (act === 'go-garage') setScreen('garage');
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
    const cashStr = `💰 $${s.save.cash.toLocaleString()}`;
    if (cashEl && cashStr !== lastCashStr) {
      lastCashStr = cashStr;
      cashEl.textContent = cashStr;
    }

    const muteBtn = root.querySelector('#hud-mute-btn');
    if (muteBtn) muteBtn.textContent = s.save.settings.muted ? '🔇' : '🔊';

    syncObjectives(s.shift);
    syncAlertUi(s.shift, {
      isStealing: Boolean(holdTarget && holdTarget.kind === 'steal'),
      isRepairing: Boolean(holdTarget && holdTarget.kind === 'repair'),
      stealWatchedSec,
    });
    syncViewTabs(s.shift);
    syncToolButtons(s);
    syncModal(s.shift);
  }

  function tick(dtSec) {
    const s = getState();
    const shift = s.shift;
    if (s.screen !== 'play' || !shift) {
      return { aiState: 'distracted', handPose: 'idle', holdProgress: 0, wheelWobble: false, heavyHold: false, drillLevel: 0, drinkingTea: false };
    }

    if (!isShiftPaused()) {
      shift.timeLeft = Math.max(0, shift.timeLeft - dtSec);
      const tSecInt = Math.ceil(shift.timeLeft);
      const isUrgent = shift.timeLeft <= 10;
      const desiredBgm = isUrgent ? 'urgent' : 'work';
      if (desiredBgm !== lastBgmMode) {
        lastBgmMode = desiredBgm;
        soundManager.setBgmMode(desiredBgm);
      }
      const tStr = `⏱ ${tSecInt}s`;

      const barFill = root.querySelector('#timer-bar-fill');
      if (barFill) {
        const pct = Math.max(0, Math.min(100, (shift.timeLeft / shift.maxTime) * 100));
        barFill.style.width = `${pct.toFixed(1)}%`;
        barFill.classList.toggle('is-urgent', isUrgent);
      }

      if (tStr !== lastTimerStr) {
        lastTimerStr = tStr;
        const tEl = root.querySelector('#hud-timer');
        if (tEl) {
          tEl.textContent = tStr;
          tEl.classList.toggle('is-urgent', isUrgent);
        }
      }

      // Heartbeat + tick sound escalating during final 10 seconds!
      if (isUrgent && shift.timeLeft > 0) {
        const tickSlot = shift.timeLeft <= 5 ? Math.floor(shift.timeLeft * 2) : Math.floor(shift.timeLeft);
        if (tickSlot !== lastTickSlot) {
          lastTickSlot = tickSlot;
          soundManager.playCountdownTick(tSecInt);
        }
      }

      if (shift.timeLeft <= 0) {
        stopHolding();
        resolveHandover({ timedOut: true });
      } else {
        const { cue } = tickCustomerAi(dtSec);
        if (cue === 'warning') soundManager.playCustomerWarning();
        if (cue === 'fakeout') soundManager.playCctvFakeout();

        const isStealingNow = Boolean(holdTarget && holdTarget.kind === 'steal');
        const isRepairingNow = Boolean(holdTarget && holdTarget.kind === 'repair');

        if (isStealingNow && isCustomerWatchingNow(shift)) {
          stealWatchedSec += dtSec;
          if (stealWatchedSec >= 2.0) {
            stopHolding();
            triggerCaughtMidShift();
          }
        } else {
          stealWatchedSec = 0;
        }

        syncAlertUi(shift, {
          isStealing: Boolean(holdTarget && holdTarget.kind === 'steal'),
          isRepairing: Boolean(holdTarget && holdTarget.kind === 'repair'),
          stealWatchedSec,
        });

        if (holdTarget) {
          const dtMs = dtSec * 1000;
          holdTarget.elapsedMs += dtMs;
          const p = Math.min(1, holdTarget.elapsedMs / holdTarget.durationMs);
          shift.holdingProgress = p;
          soundManager.updateDismantleProgress(p);

          if (holdTarget.kind === 'repair') {
            const rep = shift.repairs[holdTarget.repairIndex];
            if (rep) {
              rep.elapsedMs = Math.min(holdTarget.durationMs, holdTarget.elapsedMs);
            }
          }

          if (holdTarget.viaThumb) {
            updateRepairThumbProgress(p);
            const titleEl = root.querySelector('#rt-title');
            if (titleEl) {
              titleEl.textContent = `🔧 維修中：${holdTarget.def.name} ${Math.round(p * 100)}%`;
            }
          } else {
            showOrUpdateHoldPill(holdTarget.screenX, holdTarget.screenY, holdTarget, p);
          }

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
                  spawnFloatText(root.clientWidth * 0.5, root.clientHeight * 0.4, warnMsg, 'is-creak');
                }
              }
            }
          }
        }
      }
    }

    syncResetPill();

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
      heavyHold: Boolean(holdTarget && holdTarget.isHeavy),
      drillLevel: s.save.tools.drillLevel || 0,
      drinkingTea: Boolean((shift.ai.teaDistractSec || 0) > 0),
    };
  }

  const onWindowRelease = () => {
    dragState = null;
    stopHolding();
  };
  const onContext = (e) => e.preventDefault();

  canvasEl.addEventListener('pointerdown', onCanvasPointerDown);
  window.addEventListener('pointermove', onCanvasPointerMove);
  canvasEl.addEventListener('contextmenu', onContext);
  window.addEventListener('pointerup', onWindowRelease);
  window.addEventListener('pointercancel', onWindowRelease);
  window.addEventListener('blur', onWindowRelease);

  loadShiftInto3D(getState().shift);

  return {
    update: updateFromState,
    tick,
    syncMarkers: () => {
      const s = getState();
      if (s.screen === 'play' && s.shift) {
        syncStealDots(s.shift);
        syncRepairMarkers(s.shift);
      }
    },
    cleanup: () => {
      dragState = null;
      stopHolding();
      sceneManager.stopCrashPhoto();
      canvasEl.removeEventListener('pointerdown', onCanvasPointerDown);
      window.removeEventListener('pointermove', onCanvasPointerMove);
      canvasEl.removeEventListener('contextmenu', onContext);
      window.removeEventListener('pointerup', onWindowRelease);
      window.removeEventListener('pointercancel', onWindowRelease);
      window.removeEventListener('blur', onWindowRelease);
    },
  };
}
