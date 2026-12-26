// Hardware tool shop catalog (permanent drill upgrades + consumables)

export const DRILL_TIERS = [
  { level: 1, name: '無聲電批 Lv.1', speedMult: 1.45, price: 550, desc: '偷拆速度 +45%，改用高頻電批聲' },
  { level: 2, name: '無聲電批 Lv.2', speedMult: 1.9, price: 1650, desc: '偷拆速度 +90%，摩打更順更靜' },
  { level: 3, name: '無聲電批 Lv.3', speedMult: 2.45, price: 3800, desc: '終極靜音電批！偷拆速度 +145%' },
];

export const SHOP_CONSUMABLES = {
  lemon_tea: {
    id: 'lemon_tea',
    name: '凍檸茶',
    icon: '🧋',
    price: 140,
    baseCap: 3,
    desc: '局內一鍵請客飲茶，強制支開任何客人（包括人肉 CCTV）5 秒！',
  },
  fake_badge: {
    id: 'fake_badge',
    name: '山寨貼牌筆',
    icon: '🖍️',
    price: 180,
    baseCap: 3,
    desc: '偷完車頭章即場手畫頂替，大幅減低被醒目車迷踢爆機率！',
  },
};

export function getDrillSpeedMult(level = 0) {
  if (!level || level <= 0) return 1;
  const tier = DRILL_TIERS.find((t) => t.level === level) || DRILL_TIERS[DRILL_TIERS.length - 1];
  return tier ? tier.speedMult : 1;
}

export function getNextDrillTier(level = 0) {
  return DRILL_TIERS.find((t) => t.level === level + 1) || null;
}

export function getShopPrice(basePrice, activeChassisId) {
  const discounted = activeChassisId === 'hatchback' ? Math.round(basePrice * 0.9) : basePrice;
  return Math.max(10, discounted);
}

export function getLemonTeaCap(activeChassisId) {
  return SHOP_CONSUMABLES.lemon_tea.baseCap + (activeChassisId === 'suv' ? 1 : 0);
}

export function getFakeBadgeCap() {
  return SHOP_CONSUMABLES.fake_badge.baseCap;
}

export function canAffordAnyShopItem(save) {
  if (!save) return false;
  const cash = save.cash || 0;
  const chassisId = save.activeChassisId;
  const tools = save.tools || {};

  const nextDrill = getNextDrillTier(tools.drillLevel || 0);
  if (nextDrill && cash >= getShopPrice(nextDrill.price, chassisId)) {
    return true;
  }

  const teaCap = getLemonTeaCap(chassisId);
  if ((tools.lemonTeaCount || 0) < teaCap && cash >= getShopPrice(SHOP_CONSUMABLES.lemon_tea.price, chassisId)) {
    return true;
  }

  const badgeCap = getFakeBadgeCap();
  if ((tools.fakeBadgeCount || 0) < badgeCap && cash >= getShopPrice(SHOP_CONSUMABLES.fake_badge.price, chassisId)) {
    return true;
  }

  return false;
}
