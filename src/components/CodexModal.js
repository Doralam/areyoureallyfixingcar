import { PARTS_LIST } from '../data/parts.js';
import { CUSTOMER_CARS } from '../data/customerCars.js';
import { soundManager } from '../audio/SoundManager.js';
import { getState, closeOverlayModal } from '../state.js';

let activeTab = 'all';

function isDiscovered(entry) {
  return Boolean(entry && (entry.removedCount > 0 || entry.causedCrash));
}

function getCategoryMeta(part) {
  if (part.hiddenCategory === 'fatal') {
    return { label: '☠️ 致命紅線', cls: 'is-fatal' };
  }
  if (part.hiddenCategory === 'limit_lugnut' || part.hiddenCategory === 'limit_headlight') {
    return { label: '⚠️ 極限試探', cls: 'is-limit' };
  }
  if (part.isRare) {
    return { label: '★ 稀有改裝', cls: 'is-rare' };
  }
  return { label: '✅ 安全閹割', cls: 'is-safe' };
}

function matchesTab(part, tab) {
  if (tab === 'all') return true;
  if (tab === 'safe') return part.hiddenCategory === 'safe' && !part.isRare;
  if (tab === 'limit') return part.hiddenCategory === 'limit_lugnut' || part.hiddenCategory === 'limit_headlight';
  if (tab === 'fatal') return part.hiddenCategory === 'fatal';
  if (tab === 'rare') return Boolean(part.isRare);
  return false;
}

export function renderCodexModal(slotEl) {
  const s = getState();
  const codex = s.save.codex || {};
  const seenCars = s.save.seenCars || {};

  const discoveredTotal = PARTS_LIST.filter((p) => isDiscovered(codex[p.id])).length;
  const carsEncountered = CUSTOMER_CARS.filter((c) => seenCars[c.id] && seenCars[c.id].seenCount > 0).length;

  const tabs = [
    { id: 'all', label: '全部零件' },
    { id: 'safe', label: '安全件' },
    { id: 'limit', label: '極限件' },
    { id: 'fatal', label: '致命紅線' },
    { id: 'rare', label: '稀有件' },
    { id: 'cars', label: '15 款客車' },
  ];

  let bodyHtml = '';
  if (activeTab === 'cars') {
    bodyHtml = [1, 2, 3, 4]
      .map((lv) => {
        const group = CUSTOMER_CARS.filter((c) => c.level === lv);
        const lvTitle =
          lv === 1
            ? 'Lv.1 街車（佛系阿叔）'
            : lv === 2
              ? 'Lv.2 經典 JDM / 開篷（醒目車迷）'
              : lv === 3
                ? 'Lv.3 豪車 / 電車 / 吉普（富二代）'
                : 'Lv.4 頂級超跑 / 電跑（人肉 CCTV）';
        const cards = group
          .map((car) => {
            const rec = seenCars[car.id];
            if (!rec || !rec.seenCount) {
              return `
                <div class="codex-car-card is-locked">
                  <span class="codex-car-swatch is-mystery">?</span>
                  <div class="codex-car-meta">
                    <div class="codex-car-name">Lv.${car.level} 神秘客車 ???</div>
                    <div class="codex-car-sub">未曾接過此車入廠</div>
                  </div>
                </div>
              `;
            }
            return `
              <div class="codex-car-card">
                <span class="codex-car-swatch" style="background:${car.paint};border-color:${car.accentColor};"></span>
                <div class="codex-car-meta">
                  <div class="codex-car-name">
                    ${car.name}
                    ${car.isEv ? `<span class="codex-ev-tag">⚡ 電車</span>` : ''}
                    <span class="codex-plate">${car.plateText}</span>
                  </div>
                  <div class="codex-car-sub">${car.tagline}</div>
                  <div class="codex-car-stats">入廠 ${rec.seenCount} 次 · 交車 ${rec.servicedCount || 0} 次</div>
                </div>
              </div>
            `;
          })
          .join('');
        return `
          <div class="codex-lv-group">
            <div class="codex-lv-head">${lvTitle}</div>
            ${cards}
          </div>
        `;
      })
      .join('');
  } else {
    // STRICT NO-SPOILER RULE:
    // - 'all' lists every part; undiscovered entries show ONLY neutral silhouette "?" + "???" with ZERO category or price hint!
    // - Specific category tabs ONLY render ALREADY-DISCOVERED entries belonging to that category.
    const candidates =
      activeTab === 'all'
        ? PARTS_LIST
        : PARTS_LIST.filter((p) => isDiscovered(codex[p.id]) && matchesTab(p, activeTab));

    if (candidates.length === 0) {
      bodyHtml = `
        <div class="codex-empty">
          仲未發掘到呢一類零件！<br />大膽去拆或者試錯下先解鎖紀錄。
        </div>
      `;
    } else {
      bodyHtml = candidates
        .map((part) => {
          const entry = codex[part.id];
          if (!isDiscovered(entry)) {
            return `
              <div class="codex-part-card is-locked">
                <div class="codex-part-ico is-mystery">?</div>
                <div class="codex-part-info">
                  <div class="codex-part-name">???</div>
                  <div class="codex-part-desc">未發掘（偷拆或出事後記錄）</div>
                </div>
              </div>
            `;
          }
          const meta = getCategoryMeta(part);
          return `
            <div class="codex-part-card ${meta.cls}">
              <div class="codex-part-top">
                <span class="codex-part-name">${part.name}</span>
                <span class="codex-cat-pill ${meta.cls}">${meta.label}</span>
              </div>
              <div class="codex-part-stats">
                <span>參考價 $${part.price.toLocaleString()}</span>
                ${entry.removedCount > 0 ? `<span>偷拆 ${entry.removedCount} 次</span>` : ''}
                ${entry.causedCrash ? `<span class="codex-crash-flag">💥 曾累炒車</span>` : ''}
              </div>
              <p class="codex-part-desc">${part.codexDesc}</p>
            </div>
          `;
        })
        .join('');
    }
  }

  slotEl.innerHTML = `
    <div class="modal-backdrop overlay-backdrop" data-codex-close="backdrop">
      <div class="modal-card codex-modal-card">
        <div class="overlay-head">
          <div>
            <span class="modal-kicker">📖 黑心圖鑑</span>
            <h2 class="modal-title" style="margin-top:4px;">拆車紀錄簿</h2>
          </div>
          <button type="button" class="chip-btn" id="codex-close-btn" aria-label="關閉">✕</button>
        </div>

        <div class="codex-summary-row">
          <span>零件解鎖 <strong>${discoveredTotal}/${PARTS_LIST.length}</strong></span>
          <span>客車遇過 <strong>${carsEncountered}/${CUSTOMER_CARS.length}</strong></span>
        </div>

        <div class="codex-tabs">
          ${tabs
            .map(
              (t) => `<button type="button" class="codex-tab ${activeTab === t.id ? 'is-active' : ''}" data-codex-tab="${t.id}">${t.label}</button>`,
            )
            .join('')}
        </div>

        <div class="codex-scroll">
          ${bodyHtml}
        </div>
      </div>
    </div>
  `;

  slotEl.querySelector('#codex-close-btn').addEventListener('click', () => closeOverlayModal());
  slotEl.querySelector('[data-codex-close="backdrop"]').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeOverlayModal();
  });
  slotEl.querySelectorAll('[data-codex-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      soundManager.unlock();
      soundManager.playUiClick();
      activeTab = btn.dataset.codexTab;
      renderCodexModal(slotEl);
    });
  });
}
