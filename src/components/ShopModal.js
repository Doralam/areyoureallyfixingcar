import {
  DRILL_TIERS,
  SHOP_CONSUMABLES,
  getDrillSpeedMult,
  getNextDrillTier,
  getShopPrice,
  getLemonTeaCap,
  getFakeBadgeCap,
} from '../data/shop.js';
import {
  getState,
  buyDrillUpgrade,
  buyConsumable,
  closeOverlayModal,
} from '../state.js';

export function renderShopModal(slotEl) {
  const s = getState();
  const cash = s.save.cash || 0;
  const chassisId = s.save.activeChassisId;
  const hasDiscount = chassisId === 'hatchback';
  const hasTeaBonus = chassisId === 'suv';
  const tools = s.save.tools || {};

  const drillLevel = tools.drillLevel || 0;
  const nextDrill = getNextDrillTier(drillLevel);
  const drillPrice = nextDrill ? getShopPrice(nextDrill.price, chassisId) : 0;
  const drillMult = getDrillSpeedMult(drillLevel);

  const teaDef = SHOP_CONSUMABLES.lemon_tea;
  const teaCount = tools.lemonTeaCount || 0;
  const teaCap = getLemonTeaCap(chassisId);
  const teaPrice = getShopPrice(teaDef.price, chassisId);

  const badgeDef = SHOP_CONSUMABLES.fake_badge;
  const badgeCount = tools.fakeBadgeCount || 0;
  const badgeCap = getFakeBadgeCap();
  const badgePrice = getShopPrice(badgeDef.price, chassisId);

  const drillPips = DRILL_TIERS.map(
    (t) => `<span class="shop-pip ${drillLevel >= t.level ? 'is-on' : ''}">Lv.${t.level}</span>`,
  ).join('');

  slotEl.innerHTML = `
    <div class="modal-backdrop overlay-backdrop" data-shop-close="backdrop">
      <div class="modal-card shop-modal-card">
        <div class="overlay-head">
          <div>
            <span class="modal-kicker">🛒 五金士多・架撐舖</span>
            <h2 class="modal-title" style="margin-top:4px;">秘撈工具商店</h2>
          </div>
          <button type="button" class="chip-btn" id="shop-close-btn" aria-label="關閉">✕</button>
        </div>

        <div class="shop-wallet-row">
          <span class="shop-cash-badge">💰 現金：<strong>$${cash.toLocaleString()}</strong></span>
          ${hasDiscount ? `<span class="shop-perk-tag">揭背車 9 折優惠</span>` : ''}
        </div>

        <div class="shop-list">
          <div class="shop-item-card">
            <div class="shop-item-top">
              <div class="shop-item-ico">🪛</div>
              <div class="shop-item-info">
                <div class="shop-item-title-row">
                  <span class="shop-item-name">無聲電批</span>
                  <span class="shop-item-sub">永久・現時 ×${drillMult.toFixed(2)}</span>
                </div>
                <div class="shop-pips">${drillPips}</div>
                <p class="shop-item-desc">${nextDrill ? nextDrill.desc : '已升滿終極靜音電批！全場最靜最快！'}</p>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-sm btn-block ${nextDrill ? (cash >= drillPrice ? 'btn-gold' : 'is-disabled') : 'btn-jade'}"
              id="buy-drill-btn"
              ${!nextDrill ? 'disabled' : ''}
            >
              ${
                nextDrill
                  ? `升級 ${nextDrill.name}（$${drillPrice.toLocaleString()}）`
                  : '✅ 已升滿 MAX'
              }
            </button>
          </div>

          <div class="shop-item-card">
            <div class="shop-item-top">
              <div class="shop-item-ico">${teaDef.icon}</div>
              <div class="shop-item-info">
                <div class="shop-item-title-row">
                  <span class="shop-item-name">${teaDef.name} <span class="shop-hot-tag">🔥 支開客人神技</span></span>
                  <span class="shop-item-sub">持有 ${teaCount}/${teaCap}${hasTeaBonus ? ' (吉普+1)' : ''}</span>
                </div>
                <p class="shop-item-desc">${teaDef.desc}</p>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-sm btn-block ${teaCount >= teaCap ? '' : cash >= teaPrice ? 'btn-primary' : 'is-disabled'}"
              id="buy-tea-btn"
              ${teaCount >= teaCap ? 'disabled' : ''}
            >
              ${
                teaCount >= teaCap
                  ? `已帶滿（${teaCount}/${teaCap}）`
                  : `買入 1 支（$${teaPrice.toLocaleString()}）`
              }
            </button>
          </div>

          <div class="shop-item-card">
            <div class="shop-item-top">
              <div class="shop-item-ico">${badgeDef.icon}</div>
              <div class="shop-item-info">
                <div class="shop-item-title-row">
                  <span class="shop-item-name">${badgeDef.name}</span>
                  <span class="shop-item-sub">持有 ${badgeCount}/${badgeCap}</span>
                </div>
                <p class="shop-item-desc">${badgeDef.desc}</p>
              </div>
            </div>
            <button
              type="button"
              class="btn btn-sm btn-block ${badgeCount >= badgeCap ? '' : cash >= badgePrice ? 'btn-primary' : 'is-disabled'}"
              id="buy-badge-btn"
              ${badgeCount >= badgeCap ? 'disabled' : ''}
            >
              ${
                badgeCount >= badgeCap
                  ? `已帶滿（${badgeCount}/${badgeCap}）`
                  : `買入 1 支（$${badgePrice.toLocaleString()}）`
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  slotEl.querySelector('#shop-close-btn').addEventListener('click', () => closeOverlayModal());
  slotEl.querySelector('[data-shop-close="backdrop"]').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeOverlayModal();
  });

  const drillBtn = slotEl.querySelector('#buy-drill-btn');
  if (drillBtn && nextDrill) drillBtn.addEventListener('click', () => buyDrillUpgrade());

  const teaBtn = slotEl.querySelector('#buy-tea-btn');
  if (teaBtn && teaCount < teaCap) teaBtn.addEventListener('click', () => buyConsumable('lemon_tea'));

  const badgeBtn = slotEl.querySelector('#buy-badge-btn');
  if (badgeBtn && badgeCount < badgeCap) badgeBtn.addEventListener('click', () => buyConsumable('fake_badge'));
}
