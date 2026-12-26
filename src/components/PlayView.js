import { soundManager } from '../audio/SoundManager.js';
import { getPartDef, getRepairTaskDef } from '../data/parts.js';
import { canAffordAnyShopItem, getDrillSpeedMult } from '../data/shop.js';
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
} from '../state.js';

const RING_CIRC = 2 * Math.PI * 16;
const PIN_RING_CIRC = 2 * Math.PI * 12;
const VIEW_LABELS = { front: '車頭', wheel: '車轆', cabin: '車廂' };

function buildMagicNewspaperPhotoHtml(crashKind) {
  let sceneSvg = '';
  if (crashKind === 'wheel') {
    sceneSvg = `
      <svg class="magic-svg magic-wheel" viewBox="0 0 280 128" aria-hidden="true">
        <rect width="280" height="128" fill="#DED5C1" />
        <rect y="88" width="280" height="40" fill="#78716C" />
        <line class="mp-road-dash" x1="0" y1="108" x2="280" y2="108" stroke="#F4EFE1" stroke-width="4" stroke-dasharray="22 18" />
        <g transform="translate(232,76)">
          <g class="mp-cone">
            <polygon points="8,0 16,24 0,24" fill="#44403C" />
            <rect x="2" y="13" width="12" height="4" fill="#F4EFE1" />
          </g>
        </g>
        <g transform="translate(52,48)">
          <g class="mp-car-tilt">
            <path d="M12,32 L26,12 L80,10 L102,26 L124,28 L128,44 L6,44 Z" fill="#292524" />
            <rect x="34" y="15" width="38" height="13" rx="2" fill="#A8A29E" />
            <circle cx="28" cy="44" r="12" fill="#1C1917" stroke="#E7E5E4" stroke-width="3" />
            <circle cx="102" cy="44" r="4" fill="#57534E" />
          </g>
        </g>
        <g class="mp-sparks">
          <circle cx="152" cy="96" r="3" fill="#F5F5F4" />
          <line x1="148" y1="95" x2="132" y2="85" stroke="#1C1917" stroke-width="2" />
          <line x1="150" y1="97" x2="128" y2="92" stroke="#57534E" stroke-width="2" />
        </g>
        <g transform="translate(154,82)">
          <g class="mp-loose-wheel">
            <circle cx="0" cy="0" r="13" fill="#1C1917" stroke="#D6D3D1" stroke-width="3" />
            <line x1="-6" y1="0" x2="6" y2="0" stroke="#A8A29E" stroke-width="2" />
            <line x1="0" y1="-6" x2="0" y2="6" stroke="#A8A29E" stroke-width="2" />
          </g>
        </g>
      </svg>`;
  } else if (crashKind === 'lights') {
    sceneSvg = `
      <svg class="magic-svg magic-lights" viewBox="0 0 280 128" aria-hidden="true">
        <rect width="280" height="128" fill="#292524" />
        <circle cx="44" cy="28" r="14" fill="#E7E1D1" />
        <circle cx="50" cy="24" r="12" fill="#292524" />
        <circle cx="96" cy="22" r="2" fill="#E7E1D1" />
        <circle cx="182" cy="30" r="1.8" fill="#E7E1D1" />
        <circle cx="242" cy="20" r="2" fill="#E7E1D1" />
        <rect y="88" width="280" height="40" fill="#1C1917" />
        <g transform="translate(212,32)">
          <g class="mp-sign">
            <rect x="11" y="28" width="5" height="46" fill="#A8A29E" />
            <polygon points="13.5,2 28,28 -1,28" fill="#E7E1D1" stroke="#1C1917" stroke-width="2.5" />
            <text x="13.5" y="24" text-anchor="middle" font-size="16" font-weight="900" fill="#1C1917">!</text>
          </g>
        </g>
        <g transform="translate(12,52)">
          <g class="mp-car-blind">
            <path d="M12,28 L26,10 L76,8 L96,24 L118,26 L122,40 L6,40 Z" fill="#A8A29E" />
            <rect x="34" y="13" width="36" height="11" rx="2" fill="#1C1917" />
            <circle cx="28" cy="40" r="10" fill="#0C0A09" stroke="#D6D3D1" stroke-width="2.5" />
            <circle cx="96" cy="40" r="10" fill="#0C0A09" stroke="#D6D3D1" stroke-width="2.5" />
            <text x="122" y="28" font-size="14" font-weight="900" fill="#E7E1D1">✕</text>
          </g>
        </g>
        <g transform="translate(210,36)">
          <g class="mp-stars">
            <text x="-8" y="0" font-size="15" fill="#F4EFE1">★</text>
            <text x="14" y="8" font-size="12" fill="#D6D3D1">✦</text>
            <text x="2" y="-10" font-size="11" fill="#F4EFE1">★</text>
          </g>
        </g>
      </svg>`;
  } else {
    sceneSvg = `
      <svg class="magic-svg magic-crash" viewBox="0 0 280 128" aria-hidden="true">
        <rect width="280" height="128" fill="#DED5C1" />
        <polygon points="0,44 220,104 280,104 280,128 0,128" fill="#78716C" />
        <g class="mp-siren-bg">
          <rect width="280" height="128" fill="#1C1917" opacity="0.16" />
        </g>
        <g transform="translate(202,68)">
          <rect x="6" y="22" width="66" height="22" rx="3" fill="#57534E" stroke="#1C1917" stroke-width="2" />
          <text x="39" y="37" text-anchor="middle" font-size="11" font-weight="900" fill="#F4EFE1">花槽</text>
          <ellipse cx="22" cy="18" rx="14" ry="12" fill="#44403C" />
          <ellipse cx="42" cy="14" rx="16" ry="14" fill="#292524" />
          <ellipse cx="58" cy="19" rx="12" ry="11" fill="#57534E" />
        </g>
        <g class="mp-smoke">
          <circle cx="96" cy="84" r="9" fill="#F4EFE1" opacity="0.72" />
          <circle cx="78" cy="76" r="12" fill="#E7E1D1" opacity="0.62" />
          <circle cx="62" cy="68" r="8" fill="#F4EFE1" opacity="0.52" />
        </g>
        <g transform="translate(12,20)">
          <g class="mp-car-skid">
            <g transform="rotate(14 60 36)">
              <path d="M10,30 L24,12 L74,10 L96,24 L118,26 L122,42 L4,42 Z" fill="#292524" />
              <rect x="30" y="15" width="38" height="12" rx="2" fill="#A8A29E" />
              <circle cx="26" cy="42" r="11" fill="#1C1917" stroke="#E7E1D1" stroke-width="2.5" />
              <circle cx="96" cy="42" r="11" fill="#1C1917" stroke="#E7E1D1" stroke-width="2.5" />
            </g>
          </g>
        </g>
        <g class="mp-leaves">
          <ellipse cx="216" cy="60" rx="5" ry="3" fill="#292524" />
          <ellipse cx="236" cy="50" rx="4" ry="2.5" fill="#44403C" />
          <ellipse cx="250" cy="62" rx="5" ry="3" fill="#1C1917" />
        </g>
        <g transform="translate(204,56)">
          <g class="mp-boom">
            <polygon points="0,-20 8,-6 22,-10 12,2 22,14 6,10 0,24 -6,10 -22,14 -12,2 -22,-10 -8,-6" fill="#F4EFE1" stroke="#1C1917" stroke-width="2.5" />
            <text x="0" y="5" text-anchor="middle" font-size="13" font-weight="900" fill="#1C1917">嘭!</text>
          </g>
        </g>
      </svg>`;
  }

  return `
    <div class="magic-photo-frame">
      <div class="magic-photo-stage">
        ${sceneSvg}
        <div class="magic-halftone"></div>
        <div class="magic-flicker"></div>
        <div class="magic-scratch"></div>
      </div>
      <div class="magic-photo-caption">▲ 現場閉路電視直擊（動態相片）</div>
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

    return `
      <div class="modal-backdrop">
        <div class="modal-card job-order-card">
          <span class="modal-kicker">📋 派工單（車房打工仔）</span>
          <h2 class="modal-title">Lv.${shift.car.level} ${shift.car.name} · ${shift.customer.name}</h2>
          <div class="review-box">
            <p class="review-quote">「${shift.customer.introLine || '師傅唔該幫手整好佢！'}」</p>
          </div>
          <div class="job-tasks-box">
            <div class="job-box-label">老細交帶正經整車（個客望住都整得・進度唔歸零）</div>
            ${taskListHtml}
          </div>
          <div class="breakdown-box">
            <div class="breakdown-row">
              <span>基本人工</span>
              <span class="val">+$${(shift.baseWage || 0).toLocaleString()}</span>
            </div>
            <div class="job-side-hint">
              靠呢份人工儲到幾時？趁個客唔覺意「秘撈外快」拆幾件補數！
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
        ${buildMagicNewspaperPhotoHtml(modal.crashKind)}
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
  let holdTarget = null;
  let selectedRepairIndex = null;
  let lastAiState = null;
  let lastBubble = null;
  let lastTimerStr = '';
  let lastCashStr = '';
  let lastModalRef = undefined;
  let lastView = null;
  let lastCountsSig = '';
  let lastObjSig = '';
  let lastTickSlot = null;

  function loadShiftInto3D(shift) {
    loadedShiftRef = shift;
    selectedRepairIndex = null;
    lastTickSlot = null;
    sceneManager.setMode('play');
    sceneManager.loadPlayShift(shift.car, shift.customer, shift.parts, shift.repairs);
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

  function showOrUpdateHoldPill(xPx, yPx, target, progress01) {
    const pill = root.querySelector('#hold-pill');
    if (!pill) return;
    const frameW = root.clientWidth || 360;
    const clampedX = Math.max(96, Math.min(frameW - 96, xPx));
    // Always float 86px ABOVE fingertip so thumb never covers the label or ring!
    const offsetY = Math.max(122, yPx - 86);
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
    hideHoldPill();
    if (s.shift) {
      s.shift.holdingKind = null;
      s.shift.holdingSlotIndex = null;
      s.shift.holdingLugnutIndex = null;
      s.shift.holdingRepairIndex = null;
      s.shift.holdingProgress = 0;
      // Preserve cumulative progress visually after releasing repair hold!
      syncRepairThumbBtn(s.shift);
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
      selectedRepairIndex = hit.repairIndex;
      syncRepairThumbBtn(shift);
      beginRepairHold(hit.repairIndex, { viaThumb: false, screenX, screenY });
      return;
    }

    const slot = shift.parts[hit.partSlotIndex];
    if (!slot || slot.removed) return;
    const def = getPartDef(hit.partId);
    if (!def) return;

    if (isCustomerWatchingNow(shift)) {
      triggerCaughtMidShift();
      return;
    }

    stopHolding();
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
  }

  function buildHudShell() {
    const s = getState();
    const shift = s.shift;
    if (!shift) return;
    const lv = getPrestigeLevel(s.save.reputation, s.save.stats.totalVictims);

    root.innerHTML = `
      <div class="danger-vignette" id="danger-vignette"></div>

      <div class="hud-top-wrap">
        <div class="hud-bar hud-bar-slim">
          <div class="hud-pills-left">
            <span class="hud-pill is-cash" id="hud-cash">$${s.save.cash.toLocaleString()}</span>
            <span class="hud-pill is-lv-static">Lv.${lv}</span>
          </div>

          <div class="timer-badge" id="hud-timer">⏱ ${Math.ceil(shift.timeLeft)}s</div>

          <div class="hud-pills-right">
            <button type="button" class="chip-btn" id="nav-garage-btn" title="我的車庫" aria-label="我的車庫">🔧</button>
            <button type="button" class="chip-btn" id="nav-shop-btn" title="工具商店" aria-label="工具商店">🛒</button>
            <button type="button" class="chip-btn" id="nav-codex-btn" title="黑心圖鑑" aria-label="黑心圖鑑">📖</button>
            <button type="button" class="chip-btn" id="hud-mute-btn" aria-label="開關音效">${s.save.settings.muted ? '🔇' : '🔊'}</button>
          </div>
        </div>

        <div class="timer-bar-track">
          <div class="timer-bar-fill" id="timer-bar-fill" style="width:100%;"></div>
        </div>

        <div class="obj-bar">
          <div class="obj-pill is-repair-todo" id="obj-repair"></div>
          <div class="obj-pill is-cash-side" id="obj-profit"></div>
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

      <div class="bottom-area">
        <div class="thumb-action-row">
          <div class="tool-quick-group">
            <button type="button" class="tool-quick-btn" id="use-tea-btn">🧋 凍檸茶 ×0</button>
            <button type="button" class="tool-quick-btn is-badge" id="use-badge-btn" style="display:none;">🖍️ 貼牌筆 ×0</button>
          </div>
          <button type="button" class="repair-thumb-btn" id="repair-thumb-btn" style="display:none;">
            <span class="repair-thumb-fill" id="repair-thumb-fill"></span>
            <span class="repair-thumb-content">
              <span class="rt-title" id="rt-title">🔧 長按維修</span>
              <span class="rt-sub">望住都整得・進度唔歸零</span>
            </span>
          </button>
        </div>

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
            <span class="h-sub" id="handover-sub">按右下🔧</span>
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

    root.querySelector('#use-tea-btn').addEventListener('click', () => {
      stopHolding();
      const res = useLemonTea();
      if (res.ok) {
        spawnFloatText(root.clientWidth * 0.5, root.clientHeight * 0.3, '🧋 請客飲凍檸茶 5s！', 'is-fixed');
      }
    });

    root.querySelector('#use-badge-btn').addEventListener('click', () => {
      stopHolding();
      const res = useFakeBadge();
      if (res.ok) {
        const sNow = getState();
        sceneManager.applyFakeBadge(sNow.save.customLogo && sNow.save.customLogo.dataUrl);
        spawnFloatText(root.clientWidth * 0.5, root.clientHeight * 0.44, '🖍️ 山寨車章印好！', 'is-rare');
      }
    });

    root.querySelectorAll('.view-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        stopHolding();
        selectedRepairIndex = null;
        setCameraView(tab.dataset.view);
      });
    });

    const thumbBtn = root.querySelector('#repair-thumb-btn');
    thumbBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const sNow = getState();
      const activeRep = getActiveViewRepair(sNow.shift);
      if (activeRep) {
        beginRepairHold(activeRep.repairIndex, { viaThumb: true });
      }
    });
    thumbBtn.addEventListener('pointerup', () => stopHolding());
    thumbBtn.addEventListener('pointercancel', () => stopHolding());
    thumbBtn.addEventListener('contextmenu', (e) => e.preventDefault());

    root.querySelector('#handover-btn').addEventListener('click', () => {
      soundManager.unlock();
      resolveHandover({ timedOut: false });
    });

    lastAiState = null;
    lastBubble = null;
    lastTimerStr = '';
    lastCashStr = '';
    lastModalRef = undefined;
    lastView = null;
    lastCountsSig = '';
    lastObjSig = '';

    syncObjectives(shift);
    syncAlertUi(shift);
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
    const teaBtn = root.querySelector('#use-tea-btn');
    if (teaBtn) {
      teaBtn.textContent = `🧋 凍檸茶 ×${teaCount}`;
      teaBtn.classList.toggle('is-empty', teaCount <= 0);
    }
    const badgeBtn = root.querySelector('#use-badge-btn');
    if (badgeBtn) {
      const showBadge = Boolean(s.shift && isFrontBadgeStolen(s.shift) && !s.shift.fakeBadgeApplied);
      badgeBtn.style.display = showBadge ? 'inline-flex' : 'none';
      badgeBtn.textContent = `🖍️ 貼牌筆 ×${badgeCount}`;
      badgeBtn.classList.toggle('is-empty', badgeCount <= 0);
    }
    syncChipNotifyDot(root.querySelector('#nav-shop-btn'), canAffordAnyShopItem(s.save));
    syncChipNotifyDot(root.querySelector('#nav-codex-btn'), hasUnseenCodex(s.save));
  }

  function syncRepairThumbBtn(shift) {
    const btn = root.querySelector('#repair-thumb-btn');
    const titleEl = root.querySelector('#rt-title');
    if (!btn || !titleEl) return;
    const activeRep = getActiveViewRepair(shift);
    if (!activeRep) {
      btn.style.display = 'none';
      return;
    }
    const progress01 = Math.max(0, Math.min(1, (activeRep.elapsedMs || 0) / activeRep.def.holdMs));
    const pct = Math.round(progress01 * 100);
    btn.style.display = 'flex';
    updateRepairThumbProgress(progress01);
    titleEl.textContent =
      pct > 0 ? `🔧 繼續維修：${activeRep.def.name} ${pct}%` : `🔧 長按維修：${activeRep.def.name}`;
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
        repEl.className = 'obj-pill is-repair-done';
        repEl.textContent = '✅ 可交車';
      } else {
        repEl.className = 'obj-pill is-repair-todo';
        repEl.textContent = `🔧 整車 ${rep.done}/${rep.total}`;
      }
    }

    const profEl = root.querySelector('#obj-profit');
    if (profEl) {
      if (pay.stolenCash <= 0) {
        profEl.className = 'obj-pill is-cash-side';
        profEl.textContent = `💵 外快：$0`;
      } else {
        profEl.className = 'obj-pill is-profit';
        profEl.textContent = `💵 外快：+$${pay.stolenCash.toLocaleString()}`;
      }
    }

    const hBtn = root.querySelector('#handover-btn');
    const hMain = root.querySelector('#handover-main');
    const hSub = root.querySelector('#handover-sub');
    if (hBtn && hMain && hSub) {
      if (!rep.allDone) {
        hBtn.className = 'btn handover-dock-btn is-locked';
        hMain.textContent = '未整完';
        hSub.textContent = '按右下🔧';
      } else if (pay.stolenCash <= 0) {
        hBtn.className = 'btn btn-primary handover-dock-btn';
        hMain.textContent = '交車收工';
        hSub.textContent = '未秘撈喎？';
      } else {
        hBtn.className = 'btn btn-gold handover-dock-btn';
        hMain.textContent = '交車收工';
        hSub.textContent = `袋 +$${pay.totalPreview.toLocaleString()}`;
      }
    }
  }

  function syncAlertUi(shift) {
    const aiState = shift.ai.state;
    const bubble = shift.ai.bubbleText;
    if (aiState === lastAiState && bubble === lastBubble) return;
    lastAiState = aiState;
    lastBubble = bubble;

    const wrap = root.querySelector('#customer-alert-wrap');
    const banner = root.querySelector('#alert-banner');
    const speech = root.querySelector('#speech-bubble');
    const vig = root.querySelector('#danger-vignette');

    // Keep upper-middle clean when customer is distracted; show bold banners when warning/watching/away!
    const showAlert = aiState !== 'distracted';
    if (wrap) wrap.style.display = showAlert ? 'flex' : 'none';

    if (banner && showAlert) {
      if (aiState === 'watching') {
        banner.className = 'alert-banner is-danger';
        banner.innerHTML = `<span class="alert-badge-icon">!</span><span>𥄫實你！快放手</span>`;
      } else if (aiState === 'fakeout_peek') {
        banner.className = 'alert-banner is-danger';
        banner.innerHTML = `<span class="alert-badge-icon">!</span><span>陰濕伸頭！偷拆快縮手</span>`;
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
      syncRepairThumbBtn(shift);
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
        if (rpip) rpip.style.display = counts[k].repair > 0 ? 'inline-flex' : 'none';
      });
      syncRepairThumbBtn(shift);
    }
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
    const visible = markers.filter((m) => m.inFront && m.x > 14 && m.x < w - 14 && m.y > 88 && m.y < h - 86);
    const keepKeys = new Set();

    for (const m of visible) {
      const key = `${m.slotIndex}:${m.lugnutIndex === null ? 'x' : m.lugnutIndex}`;
      keepKeys.add(key);
      let el = layer.querySelector(`[data-dot-key="${key}"]`);
      if (!el) {
        el = document.createElement('div');
        el.className = `steal-dot${m.isRare ? ' is-rare' : ''}`;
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
    const visible = markers.filter((m) => m.inFront && m.x > 16 && m.x < w - 16 && m.y > 76 && m.y < h - 86);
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

    slot.querySelectorAll('[data-modal-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.modalAction;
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
    const cashStr = `$${s.save.cash.toLocaleString()}`;
    if (cashEl && cashStr !== lastCashStr) {
      lastCashStr = cashStr;
      cashEl.textContent = cashStr;
    }

    const muteBtn = root.querySelector('#hud-mute-btn');
    if (muteBtn) muteBtn.textContent = s.save.settings.muted ? '🔇' : '🔊';

    syncObjectives(s.shift);
    syncAlertUi(s.shift);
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
        const { stateChanged, cue } = tickCustomerAi(dtSec);
        if (stateChanged) {
          if (cue === 'warning') soundManager.playCustomerWarning();
          if (cue === 'fakeout') soundManager.playCctvFakeout();
          syncAlertUi(shift);
        }

        if (holdTarget && holdTarget.kind === 'steal' && isCustomerWatchingNow(shift)) {
          stopHolding();
          triggerCaughtMidShift();
        } else if (holdTarget) {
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

    syncStealDots(shift);
    syncRepairMarkers(shift);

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
