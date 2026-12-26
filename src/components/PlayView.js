import { soundManager } from '../audio/SoundManager.js';
import { getPartDef } from '../data/parts.js';
import { getChassis } from '../data/chassis.js';
import { renderXrayCarSvg } from './BlueprintCar.js';
import { renderGarageSupervisorSvg, getCustomerStateBadge } from './GarageSupervisorScene.js';
import {
  getState,
  getPrestigeLevel,
  getPrestigeNextThreshold,
  toggleMute,
  toggleAiPopover,
  setTestCustomerOverride,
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

const RING_CIRCUMFERENCE = 2 * Math.PI * 19; // r=19

function renderPartNodeInner(slot) {
  const def = getPartDef(slot.partId);
  if (!def) return '';

  const isLugnut = def.hiddenCategory === 'limit_lugnut';
  const remainingCount = isLugnut ? def.maxCount - slot.lugnutsRemoved : slot.removed ? 0 : 1;

  if (slot.removed) {
    return `
      <span class="part-name">${def.name}</span>
      <span class="part-price">$${def.price.toLocaleString()}</span>
      <span class="part-done-tag">已拆</span>
    `;
  }

  const dotsMarkup = isLugnut
    ? `<div class="lugnut-dots" aria-label="剩餘 ${remainingCount} 粒螺絲">
        ${Array.from({ length: def.maxCount }, (_, i) => {
          const gone = i < slot.lugnutsRemoved;
          const warn = !gone && slot.lugnutsRemoved >= 2;
          return `<span class="lugnut-dot ${gone ? 'is-gone' : warn ? 'is-warn' : ''}"></span>`;
        }).join('')}
       </div>`
    : '';

  return `
    <span class="part-name">${def.name}</span>
    <span class="part-price">$${def.price.toLocaleString()}</span>
    ${dotsMarkup}
  `;
}

function buildModalHtml(shift) {
  const modal = shift.modal;
  if (!modal) return '';

  if (modal.type === 'rare_choice') {
    const p = modal.part;
    return `
      <div class="modal-backdrop">
        <div class="modal-card is-gold">
          <div class="modal-kicker">RARE PART CAPTURED // 稀有件二選一</div>
          <h2 class="modal-title">你順手拆到寶物呀師傅！</h2>
          <div class="rare-showcase">
            <div class="rare-showcase-name">★ ${p.name} ★</div>
            <div class="rare-showcase-price">劏車場回收價：$${p.price.toLocaleString()}</div>
          </div>
          <p class="modal-body">
            呢件嘢好搶手！你可以直接賣出去套現，或者留返入庫（第 3 階段「我的車庫」可以裝落自己架車度）。
          </p>
          <div class="modal-actions">
            <button type="button" class="btn btn-gold btn-block" data-modal-action="rare-sell">
              賣去劏車場套現 (+$${p.price.toLocaleString()})
            </button>
            <button type="button" class="btn btn-cyan btn-block" data-modal-action="rare-keep">
              留返裝落自己架車（入庫）
            </button>
          </div>
        </div>
      </div>
    `;
  }

  if (modal.type === 'review') {
    const starsStr = '★'.repeat(modal.stars) + '☆'.repeat(Math.max(0, 5 - modal.stars));
    const rareSummary = (modal.rareDecisions || [])
      .map(
        (d) => `
      <div class="breakdown-row">
        <span>稀有件：${d.part.name}</span>
        <span class="val">${d.choice === 'keep' ? '已入庫' : '已賣出'}</span>
      </div>`,
      )
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-kicker">SHIFT COMPLETE // 安全交車結算</div>
          <h2 class="modal-title">好彩冇炒車！袋錢走人</h2>

          <div class="review-box">
            <div class="review-head">
              <span>${modal.reviewerName}</span>
              <span class="review-stars" aria-label="${modal.stars} 星">${starsStr}</span>
            </div>
            <p class="review-quote">「${modal.reviewText}」</p>
          </div>

          <div class="breakdown-grid">
            <div class="breakdown-row">
              <span>拆走零件數</span>
              <span class="val">${modal.removedCount} 件</span>
            </div>
            <div class="breakdown-row">
              <span>今轉基礎收益</span>
              <span class="val">+$${modal.baseEarnings.toLocaleString()}</span>
            </div>
            ${
              modal.bonusEarnings > 0
                ? `<div class="breakdown-row is-bonus">
                    <span>盒仔 Van 加成 (+10%)</span>
                    <span class="val">+$${modal.bonusEarnings.toLocaleString()}</span>
                  </div>`
                : ''
            }
            ${rareSummary}
            <div class="breakdown-row is-bonus">
              <span>車房威望</span>
              <span class="val">+${modal.repGain}${modal.leveledUp ? ` → 升到 Lv.${modal.newLevel}!` : ''}</span>
            </div>
          </div>

          <div class="modal-actions">
            <button type="button" class="btn btn-primary btn-block" data-modal-action="next-shift">
              接下一架客車開工
            </button>
            <button type="button" class="btn btn-sm btn-block" data-modal-action="go-title">
              返標題畫面
            </button>
          </div>
        </div>
      </div>
    `;
  }

  if (modal.type === 'caught') {
    return `
      <div class="modal-backdrop">
        <div class="modal-card is-caught">
          <div class="modal-kicker" style="color:#FB923C;">BUSTED // ${modal.variant === 'midshift' ? '當場斷正' : '交車踢爆'}</div>
          <h2 class="modal-title">${modal.title}</h2>
          <div class="review-box" style="background:#FFF7ED;border-color:#F97316;">
            <p class="review-quote" style="color:#7C2D12;">「${modal.quote}」</p>
          </div>
          <div class="breakdown-grid">
            <div class="breakdown-row is-loss">
              <span>沒收今轉收益</span>
              <span class="val">-$${modal.forfeited.toLocaleString()}</span>
            </div>
            <div class="breakdown-row is-loss">
              <span>車房聲譽扣減</span>
              <span class="val">-${modal.repPenalty}</span>
            </div>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-primary btn-block" data-modal-action="next-shift">
              頂硬上，接下一架車！
            </button>
            <button type="button" class="btn btn-sm btn-block" data-modal-action="go-title">
              返標題畫面
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // Game Over — Breaking News Tabloid
  return `
    <div class="modal-backdrop">
      <div class="newspaper-card">
        <div class="newspaper-siren-strip"></div>
        <div class="newspaper-masthead">
          <span class="newspaper-paper">香港車壇日報</span>
          <span class="newspaper-meta">EXTRA // 號外</span>
        </div>
        <span class="newspaper-tag">突發新聞・黑心車房</span>
        <h2 class="newspaper-headline">${modal.headline}</h2>
        <div class="newspaper-sketch">
          <svg viewBox="0 0 240 68" width="220" height="62" aria-hidden="true">
            <rect x="0" y="54" width="240" height="14" fill="#CBD5E1" />
            <!-- Crushed flowerbed -->
            <rect x="160" y="38" width="66" height="18" fill="#475569" stroke="#111827" stroke-width="2" />
            <circle cx="176" cy="34" r="9" fill="#15803D" />
            <circle cx="198" cy="31" r="11" fill="#166534" />
            <circle cx="215" cy="36" r="7" fill="#15803D" />
            <!-- Crashed car nose tilted -->
            <g transform="translate(46,16) rotate(9)">
              <path d="M 0 32 L 4 12 L 26 2 L 74 2 L 96 14 L 118 20 L 118 32 Z" fill="#94A3B8" stroke="#111827" stroke-width="2" />
              <circle cx="24" cy="32" r="9" fill="#111827" />
              <circle cx="96" cy="32" r="9" fill="#111827" stroke="#DC2626" stroke-width="2" />
              <text x="122" y="14" fill="#DC2626" font-size="14" font-weight="900">嘭!</text>
            </g>
            <!-- Rolling wheel -->
            <circle cx="152" cy="48" r="7" fill="#111827" stroke="#F8FAFC" stroke-width="1.5" />
          </svg>
        </div>
        <p class="newspaper-lead">
          <strong>出事原因：</strong>${modal.reasonText}。<br />
          ${modal.body}
        </p>
        <div class="newspaper-keep">
          ✓ 唔洗驚！「我的車庫」、稀有件庫存、現金同圖鑑紀錄全部保留。
        </div>
        <button type="button" class="btn btn-primary btn-block" data-modal-action="next-shift">
          換個招牌重新開工
        </button>
      </div>
    </div>
  `;
}

export function mountPlayView(container) {
  const root = document.createElement('div');
  root.className = 'screen play-screen';
  container.innerHTML = '';
  container.appendChild(root);

  let holdSlot = null;
  let holdElapsedMs = 0;
  let holdDurationMs = 1500;
  let particleCooldownMs = 0;
  let rafId = null;
  let lastTs = null;
  let lastAiState = null;
  let lastBubble = null;
  let lastMechPose = null;
  let lastHudTimerStr = '';
  let lastModalRef = undefined;
  let lastCarRef = null;
  let lastPopoverOpen = null;
  let lastCashStr = '';
  let lastShiftSignature = '';

  function spawnFxFloat(xPct, yPct, text, variant = '') {
    const layer = root.querySelector('#fx-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = `fx-float-text ${variant}`;
    el.style.left = `${xPct}%`;
    el.style.top = `${yPct}%`;
    el.textContent = text;
    layer.appendChild(el);
    window.setTimeout(() => el.remove(), 1100);
  }

  function spawnDismantleParticles(slotIndex) {
    const layer = root.querySelector('#fx-layer');
    const node = root.querySelector(`.part-node[data-slot="${slotIndex}"]`);
    if (!layer || !node) return;
    const lr = layer.getBoundingClientRect();
    const nr = node.getBoundingClientRect();
    const cx = nr.left - lr.left + nr.width / 2;
    const cy = nr.top - lr.top + nr.height / 2;

    const isSweat = Math.random() < 0.42;
    const p = document.createElement('div');
    p.className = 'fx-particle';
    p.style.left = `${cx}px`;
    p.style.top = `${cy}px`;
    p.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 90)}px`);
    p.style.setProperty('--dy', `${Math.round(-25 - Math.random() * 55)}px`);
    p.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 420)}deg`);
    p.innerHTML = isSweat
      ? `<svg viewBox="0 0 14 14" width="12" height="12"><path d="M7 1 C11 6 12 10 7 13 C2 10 3 6 7 1 Z" fill="#38BDF8" /></svg>`
      : `<svg viewBox="0 0 14 14" width="12" height="12"><polygon points="7,1 12,4 12,10 7,13 2,10 2,4" fill="#FACC15" stroke="#0F172A" stroke-width="1.2" /><circle cx="7" cy="7" r="2" fill="#0F172A" /></svg>`;
    layer.appendChild(p);
    window.setTimeout(() => p.remove(), 620);
  }

  function spawnFlyPart(slotIndex, label) {
    const layer = root.querySelector('#fx-layer');
    const node = root.querySelector(`.part-node[data-slot="${slotIndex}"]`);
    if (!layer || !node) return;
    const lr = layer.getBoundingClientRect();
    const nr = node.getBoundingClientRect();
    const cx = nr.left - lr.left + nr.width / 2;
    const cy = nr.top - lr.top + nr.height / 2;

    const el = document.createElement('div');
    el.className = 'fx-fly-part';
    el.style.left = `${cx}px`;
    el.style.top = `${cy}px`;
    el.style.setProperty('--tx', `${Math.round(-cx + 42)}px`);
    el.style.setProperty('--ty', `${Math.round(-cy - 180)}px`);
    el.textContent = label;
    layer.appendChild(el);
    window.setTimeout(() => el.remove(), 660);
  }

  function removeProgressRing() {
    root.querySelectorAll('.part-ring-wrap').forEach((el) => el.remove());
    root.querySelectorAll('.part-node.is-holding').forEach((el) => el.classList.remove('is-holding'));
  }

  function updateProgressRing(slotIndex, progress01) {
    const node = root.querySelector(`.part-node[data-slot="${slotIndex}"]`);
    if (!node) return;
    let wrap = node.querySelector('.part-ring-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'part-ring-wrap';
      wrap.innerHTML = `
        <svg class="part-ring-svg" viewBox="0 0 46 46">
          <circle class="part-ring-bg" cx="23" cy="23" r="19" />
          <circle class="part-ring-fg" cx="23" cy="23" r="19"
            stroke-dasharray="${RING_CIRCUMFERENCE.toFixed(1)}"
            stroke-dashoffset="${RING_CIRCUMFERENCE.toFixed(1)}" />
        </svg>
      `;
      node.appendChild(wrap);
    }
    const fg = wrap.querySelector('.part-ring-fg');
    if (fg) {
      const offset = RING_CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, progress01)));
      fg.setAttribute('stroke-dashoffset', offset.toFixed(1));
    }
  }

  function stopHolding() {
    if (holdSlot !== null) {
      soundManager.stopDismantle();
      holdSlot = null;
      holdElapsedMs = 0;
      particleCooldownMs = 0;
      removeProgressRing();
      const s = getState();
      if (s.shift) {
        s.shift.holdingSlotIndex = null;
        s.shift.holdingProgress = 0;
        updateSupervisorDom(s.shift);
        updateXraySvg(s.shift);
      }
    }
  }

  function startHolding(slotIndex) {
    const s = getState();
    const shift = s.shift;
    if (!shift || isShiftPaused()) return;
    const slot = shift.parts[slotIndex];
    if (!slot || slot.removed) return;
    const def = getPartDef(slot.partId);
    if (!def) return;

    soundManager.unlock();

    // Instant bust if customer is watching or peeking!
    if (isCustomerWatchingNow(shift)) {
      triggerCaughtMidShift();
      return;
    }

    stopHolding();
    holdSlot = slotIndex;
    holdElapsedMs = 0;
    const drillBonus = 1 + (s.save.tools.drillLevel || 0) * 0.5;
    holdDurationMs = Math.max(520, Math.round(def.holdMs / drillBonus));
    particleCooldownMs = 80;

    shift.holdingSlotIndex = slotIndex;
    shift.holdingProgress = 0;

    const node = root.querySelector(`.part-node[data-slot="${slotIndex}"]`);
    if (node) node.classList.add('is-holding');
    updateProgressRing(slotIndex, 0);
    soundManager.startDismantle(s.save.tools.drillLevel || 0);
    updateSupervisorDom(shift);
    updateXraySvg(shift);
  }

  function updateSupervisorDom(shift) {
    const zone = root.querySelector('#supervisor-zone');
    if (!zone) return;
    const aiState = shift.ai.state;
    const mechPose =
      shift.modal && shift.modal.type === 'caught'
        ? 'caught'
        : holdSlot !== null
          ? 'working'
          : 'idle';

    if (aiState === lastAiState && shift.ai.bubbleText === lastBubble && mechPose === lastMechPose) {
      return;
    }
    lastAiState = aiState;
    lastBubble = shift.ai.bubbleText;
    lastMechPose = mechPose;

    zone.className = `supervisor-zone state-${aiState}`;
    const svgSlot = zone.querySelector('#supervisor-svg-slot');
    if (svgSlot) {
      svgSlot.innerHTML = renderGarageSupervisorSvg(shift.customer, aiState, mechPose);
    }
    const badge = getCustomerStateBadge(aiState);
    const pill = zone.querySelector('#customer-state-pill');
    if (pill) {
      pill.textContent = badge.text;
      pill.className = `state-pill ${badge.cls}`;
    }
    const bubble = zone.querySelector('#customer-bubble');
    if (bubble) {
      bubble.textContent = shift.ai.bubbleText;
      const bCls =
        aiState === 'fakeout_peek'
          ? 'is-fakeout'
          : aiState === 'watching'
            ? 'is-danger'
            : aiState === 'warning' || aiState === 'fakeout_warning'
              ? 'is-warning'
              : '';
      bubble.className = `customer-bubble ${bCls}`;
    }
    const bang = zone.querySelector('#alert-bang');
    if (bang) {
      const showBang = aiState === 'warning' || aiState === 'fakeout_warning' || aiState === 'fakeout_peek';
      bang.style.display = showBang ? 'flex' : 'none';
      bang.className = `alert-bang ${aiState === 'fakeout_peek' ? 'is-red' : ''}`;
    }
  }

  function updateXraySvg(shift) {
    const wrap = root.querySelector('#xray-svg-wrap');
    if (!wrap) return;
    wrap.innerHTML = renderXrayCarSvg(shift.car, shift.parts, holdSlot);
  }

  function buildStaticPlayShell() {
    const s = getState();
    const shift = s.shift;
    if (!shift) return;
    const lv = getPrestigeLevel(s.save.reputation);
    const nextReq = getPrestigeNextThreshold(lv);
    const chassis = getChassis(s.save.activeChassisId);

    const topRow = shift.parts.slice(0, 4);
    const bottomRow = shift.parts.slice(4, 8);

    const renderRow = (list) =>
      list
        .map((slot) => {
          const def = getPartDef(slot.partId);
          const cls = [
            'part-node',
            def && def.isRare ? 'is-rare' : '',
            slot.removed ? 'is-removed' : '',
            def && def.hiddenCategory === 'limit_lugnut' && slot.lugnutsRemoved >= 2 && !slot.removed
              ? 'is-wobbling'
              : '',
          ]
            .filter(Boolean)
            .join(' ');
          return `
            <button type="button" class="${cls}" data-slot="${slot.slotIndex}" ${slot.removed ? 'disabled' : ''}>
              ${renderPartNodeInner(slot)}
            </button>
          `;
        })
        .join('');

    root.innerHTML = `
      <header class="hud-bar">
        <div class="hud-group">
          <div class="hud-stat">
            <span class="hud-stat-label">現金</span>
            <span class="hud-stat-value" id="hud-cash">$${s.save.cash.toLocaleString()}</span>
          </div>
          <button type="button" class="hud-lv-btn" id="hud-lv-btn" aria-label="切換威望／測試客人">
            <span class="hud-lv-main">Lv.${lv} ▾</span>
            <span class="hud-lv-sub">${s.testCustomerOverride === 'auto' ? (nextReq ? `${s.save.reputation}/${nextReq}` : 'MAX') : '測試中'}</span>
          </button>
          <div class="hud-stat">
            <span class="hud-stat-label">限時</span>
            <span class="hud-stat-value is-timer" id="hud-timer">${Math.ceil(shift.timeLeft)}s</span>
          </div>
        </div>

        <div class="hud-group">
          <button type="button" class="icon-btn" id="nav-garage-btn" title="我的車庫（第 3 階段開放）" aria-label="我的車庫">
            🔧<span class="lock-dot">3</span>
          </button>
          <button type="button" class="icon-btn" id="nav-shop-btn" title="工具商店（第 2 階段開放）" aria-label="商店">
            🛒<span class="lock-dot">2</span>
          </button>
          <button type="button" class="icon-btn" id="nav-codex-btn" title="黑心圖鑑（第 2 階段開放）" aria-label="黑心圖鑑">
            📖<span class="lock-dot">2</span>
          </button>
          <button type="button" class="icon-btn" id="hud-mute-btn" aria-label="開關音效">
            ${s.save.settings.muted ? '🔇' : '🔊'}
          </button>
        </div>

        <div class="ai-popover" id="ai-popover" style="display:${s.aiPopoverOpen ? 'flex' : 'none'}">
          <div class="ai-popover-title">
            <span>第 1 階段・客人 AI 試玩切換</span>
            <button type="button" class="icon-btn" id="ai-popover-close" style="width:22px;height:22px;font-size:11px;">✕</button>
          </div>
          ${[
            { id: 'auto', label: '自動配對（跟威望）', sub: `目前 Lv.${lv}` },
            { id: 'uncle', label: 'Lv.1 佛系阿叔', sub: '睇馬經少望人' },
            { id: 'enthusiast', label: 'Lv.2 醒目車迷', sub: '交車查顯眼位' },
            { id: 'rich_kid', label: 'Lv.3 奄尖富二代', sub: '神經質猛擰頭' },
            { id: 'cctv', label: 'Lv.4 人肉 CCTV', sub: '反向＋假動作' },
          ]
            .map(
              (opt) => `
            <button type="button" class="ai-option ${s.testCustomerOverride === opt.id ? 'is-active' : ''}" data-ai-mode="${opt.id}">
              <span>${opt.label}</span>
              <small>${opt.sub}</small>
            </button>
          `,
            )
            .join('')}
        </div>
      </header>

      <section class="supervisor-zone state-${shift.ai.state}" id="supervisor-zone">
        <div class="supervisor-status-bar">
          <span class="car-tag">
            <span class="tier">Lv.${shift.car.level}</span>
            <span>${shift.car.name}・${shift.customer.name}</span>
          </span>
          <span class="state-pill is-safe" id="customer-state-pill"></span>
        </div>
        <div class="alert-bang" id="alert-bang" style="display:none;">!</div>
        <div class="customer-bubble" id="customer-bubble"></div>
        <div id="supervisor-svg-slot" style="width:100%;height:100%;"></div>
      </section>

      <section class="blueprint-zone" id="blueprint-zone">
        <div class="blueprint-banner">
          <span>X-RAY // ${chassis.name.replace(/「|」/g, '')}駐場</span>
          <span class="hint">長按零件拆解・見 ! 即放手</span>
        </div>

        <div class="blueprint-stage" id="blueprint-stage">
          <div class="xray-svg-wrap" id="xray-svg-wrap"></div>

          <div class="parts-overlay">
            <div class="parts-row" id="parts-row-top">${renderRow(topRow)}</div>
            <div class="parts-row" id="parts-row-bottom">${renderRow(bottomRow)}</div>
          </div>

          <div class="fx-layer" id="fx-layer"></div>
        </div>

        <footer class="play-footer">
          <div class="shift-tally">
            <span class="shift-tally-main" id="shift-tally-main">
              已拆 ${shift.removedPartIds.length} 件｜今轉 <strong>$${shift.shiftCash.toLocaleString()}</strong>
            </span>
            <span class="shift-tally-sub">
              ${chassis.passiveText}
            </span>
          </div>
          <button type="button" class="btn btn-primary handover-btn" id="handover-btn">
            交車結算
          </button>
        </footer>
      </section>

      <div id="modal-slot"></div>
    `;

    // Bind static events
    root.querySelector('#hud-mute-btn').addEventListener('click', () => {
      toggleMute();
    });
    root.querySelector('#hud-lv-btn').addEventListener('click', () => {
      toggleAiPopover();
    });
    root.querySelector('#ai-popover-close').addEventListener('click', () => {
      toggleAiPopover(false);
    });
    root.querySelectorAll('[data-ai-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setTestCustomerOverride(btn.dataset.aiMode);
      });
    });

    root.querySelector('#nav-garage-btn').addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      showToast('「我的車庫（9大改裝＋自畫車章）」會喺第 3 階段開放！');
    });
    root.querySelector('#nav-shop-btn').addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      showToast('「工具商店（電批・凍檸茶・貼牌筆）」會喺第 2 階段開放！');
    });
    root.querySelector('#nav-codex-btn').addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      showToast('「黑心圖鑑＋15 款客車」會喺第 2 階段開放！');
    });

    root.querySelector('#handover-btn').addEventListener('click', () => {
      soundManager.unlock();
      resolveHandover();
    });

    const bpZone = root.querySelector('#blueprint-zone');
    bpZone.addEventListener('contextmenu', (e) => e.preventDefault());

    root.querySelectorAll('.part-node').forEach((node) => {
      const slotIndex = Number(node.dataset.slot);
      node.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        e.preventDefault();
        startHolding(slotIndex);
      });
      node.addEventListener('pointerup', () => stopHolding());
      node.addEventListener('pointercancel', () => stopHolding());
      node.addEventListener('pointerleave', () => {
        if (holdSlot === slotIndex) stopHolding();
      });
      node.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    // Reset dirty trackers
    lastAiState = null;
    lastBubble = null;
    lastMechPose = null;
    lastHudTimerStr = '';
    lastModalRef = undefined;
    lastPopoverOpen = s.aiPopoverOpen;
    lastCashStr = `$${s.save.cash.toLocaleString()}`;
    lastCarRef = shift;
    lastShiftSignature = shift.parts.map((p) => `${p.removed ? 1 : 0}:${p.lugnutsRemoved}`).join('|');

    updateSupervisorDom(shift);
    updateXraySvg(shift);
    syncModalSlot(shift);
  }

  function syncPartNodes(shift) {
    const sig = shift.parts.map((p) => `${p.removed ? 1 : 0}:${p.lugnutsRemoved}`).join('|');
    if (sig === lastShiftSignature) return;
    lastShiftSignature = sig;

    shift.parts.forEach((slot) => {
      const node = root.querySelector(`.part-node[data-slot="${slot.slotIndex}"]`);
      if (!node) return;
      const def = getPartDef(slot.partId);
      node.innerHTML = renderPartNodeInner(slot);
      node.disabled = slot.removed;
      node.classList.toggle('is-removed', slot.removed);
      node.classList.toggle(
        'is-wobbling',
        Boolean(def && def.hiddenCategory === 'limit_lugnut' && slot.lugnutsRemoved >= 2 && !slot.removed),
      );
    });

    const tally = root.querySelector('#shift-tally-main');
    if (tally) {
      tally.innerHTML = `已拆 ${shift.removedPartIds.length} 件｜今轉 <strong>$${shift.shiftCash.toLocaleString()}</strong>`;
    }
    updateXraySvg(shift);
  }

  function syncModalSlot(shift) {
    if (lastModalRef === shift.modal) return;
    lastModalRef = shift.modal;
    const slot = root.querySelector('#modal-slot');
    if (!slot) return;
    slot.innerHTML = buildModalHtml(shift);

    slot.querySelectorAll('[data-modal-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.modalAction;
        if (action === 'rare-sell') decideRarePart('sell');
        else if (action === 'rare-keep') decideRarePart('keep');
        else if (action === 'next-shift') startNewShift();
        else if (action === 'go-title') setScreen('title');
      });
    });
  }

  function handleStateUpdate(s) {
    if (s.screen !== 'play' || !s.shift) return;
    if (lastCarRef !== s.shift) {
      stopHolding();
      buildStaticPlayShell();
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

    syncPartNodes(s.shift);
    updateSupervisorDom(s.shift);
    syncModalSlot(s.shift);
  }

  const onWindowRelease = () => stopHolding();
  window.addEventListener('pointerup', onWindowRelease);
  window.addEventListener('pointercancel', onWindowRelease);
  window.addEventListener('blur', onWindowRelease);

  function frame(ts) {
    if (lastTs === null) lastTs = ts;
    const dtMs = Math.min(80, Math.max(0, ts - lastTs));
    lastTs = ts;
    const dtSec = dtMs / 1000;

    const s = getState();
    const shift = s.shift;
    if (s.screen === 'play' && shift && !isShiftPaused()) {
      // 1. Timer countdown
      shift.timeLeft = Math.max(0, shift.timeLeft - dtSec);
      const timerStr = `${Math.ceil(shift.timeLeft)}s`;
      if (timerStr !== lastHudTimerStr) {
        lastHudTimerStr = timerStr;
        const tEl = root.querySelector('#hud-timer');
        if (tEl) {
          tEl.textContent = timerStr;
          tEl.classList.toggle('is-urgent', shift.timeLeft <= 8);
        }
      }
      if (shift.timeLeft <= 0) {
        stopHolding();
        resolveHandover();
      } else {
        // 2. Customer AI tick
        const { stateChanged, cue } = tickCustomerAi(dtSec);
        if (stateChanged) {
          if (cue === 'warning') soundManager.playCustomerWarning();
          if (cue === 'fakeout') soundManager.playCctvFakeout();
          updateSupervisorDom(shift);
        }

        // 3. Check caught while holding
        if (holdSlot !== null && isCustomerWatchingNow(shift)) {
          stopHolding();
          triggerCaughtMidShift();
        } else if (holdSlot !== null) {
          // 4. Advance hold progress
          holdElapsedMs += dtMs;
          const progress = Math.min(1, holdElapsedMs / holdDurationMs);
          shift.holdingProgress = progress;
          soundManager.updateDismantleProgress(progress);
          updateProgressRing(holdSlot, progress);

          particleCooldownMs -= dtMs;
          if (particleCooldownMs <= 0) {
            particleCooldownMs = 155;
            spawnDismantleParticles(holdSlot);
          }

          if (progress >= 1) {
            const finishedIdx = holdSlot;
            stopHolding();
            const res = completePartRemoval(finishedIdx);
            if (res) {
              const label = res.def.isRare
                ? '【稀有件入庫】'
                : `+$${res.earned.toLocaleString()}`;
              spawnFlyPart(finishedIdx, res.def.name);
              const xPos = 14 + (finishedIdx % 4) * 24;
              const yPos = finishedIdx < 4 ? 22 : 76;
              spawnFxFloat(
                xPos,
                yPos,
                label,
                res.def.isRare ? 'is-rare' : '',
              );
              if (res.triggeredCreak) {
                const msg =
                  res.def.hiddenCategory === 'limit_lugnut'
                    ? '吱呀…個轆開始歪歪哋！'
                    : '吱呀…剩返一盞燈咋！';
                spawnFxFloat(50, 48, msg, 'is-warn');
              }
            }
          }
        }
      }
    }

    rafId = window.requestAnimationFrame(frame);
  }

  buildStaticPlayShell();
  rafId = window.requestAnimationFrame(frame);

  return {
    update: handleStateUpdate,
    cleanup: () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      stopHolding();
      window.removeEventListener('pointerup', onWindowRelease);
      window.removeEventListener('pointercancel', onWindowRelease);
      window.removeEventListener('blur', onWindowRelease);
    },
  };
}
