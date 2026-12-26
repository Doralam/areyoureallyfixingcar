// Stage 3 complete 9-category customization catalog (53 mod items across 9 categories + chassis & logo tabs).
// All categories are live!

export const MOD_CATEGORIES = [
  { id: 'paint', label: '塗裝', icon: '🎨', live: true },
  { id: 'body', label: '包圍車門', icon: '🧰', live: true },
  { id: 'lights', label: '頭尾燈', icon: '💡', live: true },
  { id: 'wheels', label: '輪軨', icon: '🛞', live: true },
  { id: 'stance', label: '懸掛姿態', icon: '📐', live: true },
  { id: 'spoiler', label: '尾翼', icon: '🪽', live: true },
  { id: 'exhaust', label: '死氣喉', icon: '💨', live: true },
  { id: 'decal', label: '貼紙車牌', icon: '🪪', live: true },
  { id: 'special', label: '特色彩蛋', icon: '✨', live: true },
  { id: 'logo', label: '自畫車章', icon: '✏️', live: true },
  { id: 'chassis', label: '換車型', icon: '🚗', live: true },
];

export const MOD_ITEMS = {
  paint: [
    { id: 'stock', name: '原廠色', price: 0, rep: 0, swatch: 'linear-gradient(135deg,#94A3B8,#E2E8F0)' },
    { id: 'matte_black', name: '街車啞黑', price: 480, rep: 25, color: '#24262B', matte: true, swatch: '#24262B' },
    { id: 'pearl_white', name: '珍珠白', price: 560, rep: 25, color: '#F5F3EE', swatch: '#F5F3EE' },
    { id: 'panda_tofu', name: '熊貓豆腐拉花', price: 1500, rep: 45, color: '#F5F3EE', isPanda: true, swatch: 'linear-gradient(180deg,#F5F3EE 58%,#1C1917 58%)' },
    { id: 'rwb_bag', name: '港式紅白藍', price: 1680, rep: 50, color: '#2563EB', isRwbBag: true, swatch: 'repeating-linear-gradient(45deg,#DC2626 0 6px,#FFFFFF 6px 12px,#2563EB 12px 18px)' },
    { id: 'hk_taxi', name: '紅的紅銀雙色', price: 1450, rep: 45, color: '#B91C1C', isTaxiPaint: true, swatch: 'linear-gradient(180deg,#D1D5DB 42%,#B91C1C 42%)' },
    { id: 'full_carbon', name: '全車碳纖維', price: 2900, rep: 65, color: '#26292E', isCarbon: true, swatch: 'repeating-linear-gradient(45deg,#18181B 0 4px,#3F3F46 4px 8px)' },
    { id: 'chameleon', name: '幻彩變色龍', price: 3600, rep: 75, color: '#8B5CF6', isChameleon: true, swatch: 'linear-gradient(135deg,#06B6D4,#8B5CF6,#EC4899,#F59E0B)' },
    { id: 'gold_chrome', name: '24K 土豪金', price: 4800, rep: 85, color: '#FACC15', metallic: true, swatch: 'linear-gradient(135deg,#CA8A04,#FEF08A,#EAB308)' },
  ],
  body: [
    { id: 'stock', name: '原裝素身', price: 0, rep: 0, icon: '—' },
    { id: 'drift_stitch', name: '牛皮膠紙索帶', price: 420, rep: 20, icon: '🩹' },
    { id: 'carbon_hood', name: '碳纖頭冚', price: 1280, rep: 40, icon: '⬛' },
    { id: 'widebody', name: '爆龜寬體包圍', price: 2650, rep: 65, icon: '🛡️' },
    { id: 'scissor_doors', name: '狂牛剪刀門', price: 4200, rep: 90, rarePartId: 'scissor_door_strut', icon: '🦋' },
  ],
  lights: [
    { id: 'stock', name: '原裝頭尾燈', price: 0, rep: 0, icon: '—' },
    { id: 'popup_86', name: '86 經典跳燈', price: 1180, rep: 40, icon: '😉' },
    { id: 'frog_911', name: '911 青蛙眼', price: 1550, rep: 48, icon: '🐸' },
    { id: 'cyber_led', name: '賽博貫穿 LED', price: 2150, rep: 58, icon: '⚡' },
    { id: 'mk_rgb', name: 'MK 爆閃七彩燈', price: 2450, rep: 60, icon: '🌈' },
  ],
  wheels: [
    { id: 'stock', name: '原廠銀軨', price: 0, rep: 0, rimColor: '#E2E4E8', icon: '⚙️' },
    { id: 'watanabe_black', name: '86 香蕉軨', price: 650, rep: 25, rimColor: '#27272A', style: 'banana', icon: '🍌' },
    { id: 'subaru_gold', name: '掃把佬金軨', price: 1150, rep: 35, rimColor: '#EAB308', style: 'mesh', icon: '✨' },
    { id: 'drift_pink', name: '粉紅飄移軨', price: 1650, rep: 40, rimColor: '#EC4899', style: 'five', icon: '💗' },
    { id: 'carbon_race', name: '碳纖賽車軨', price: 2400, rep: 55, rimColor: '#18181B', style: 'carbon', yellowLip: true, icon: '🏁' },
    { id: 'chrome_brembo', name: '電鍍軨＋紅鉗', price: 3200, rep: 65, rimColor: '#F8FAFC', brembo: true, chrome: true, icon: '🔴' },
  ],
  stance: [
    { id: 'stock', name: '原裝高度', price: 0, rep: 0, rideDelta: 0, camber: 0, icon: '🚗' },
    { id: 'low', name: '貼地 Low 低', price: 780, rep: 30, rideDelta: -0.085, camber: 0, icon: '⬇️' },
    { id: 'camber', name: '外八字鬼面', price: 2400, rep: 50, rideDelta: -0.07, camber: 0.24, icon: '📐' },
    { id: 'lifted', name: '越野升高', price: 1200, rep: 35, rideDelta: 0.14, camber: 0, icon: '⬆️' },
  ],
  spoiler: [
    { id: 'stock', name: '無／原廠', price: 0, rep: 0, icon: '—' },
    { id: 'cardboard_wing', name: '紙皮手工尾翼', price: 280, rep: 18, icon: '📦' },
    { id: 'ducktail', name: '低調小鴨尾', price: 520, rep: 25, icon: '🦆' },
    { id: 'active_wing', name: '電動升降尾翼', price: 1350, rep: 40, rarePartId: 'active_ev_wing', icon: '📐' },
    { id: 'evo_rack', name: '巨型晾衫架', price: 2200, rep: 55, rarePartId: 'evo_wing_part', icon: '🧺' },
    { id: 'gt_double', name: '雙層碳纖 GT 翼', price: 3600, rep: 75, icon: '🏎️' },
  ],
  exhaust: [
    { id: 'stock', name: '原裝單出', price: 0, rep: 0, icon: '—' },
    { id: 'cannon', name: '街車大炮筒', price: 620, rep: 24, icon: '📣' },
    { id: 'center_dual', name: '中置雙出', price: 1180, rep: 35, icon: '✌️' },
    { id: 'titanium_quad', name: '燒藍鈦四出噴火', price: 2850, rep: 70, rarePartId: 'titanium_quad_exhaust', icon: '🔥' },
    { id: 'bosozoku', name: '暴走族竹槍喉', price: 1980, rep: 55, icon: '🎋' },
  ],
  decal: [
    { id: 'none', name: '無貼紙', price: 0, rep: 0, icon: '—' },
    { id: 'p_plate', name: '新手「P 牌」', price: 180, rep: 12, icon: '🅿️' },
    { id: 'tofu_decal', name: '藤原豆腐店', price: 680, rep: 30, icon: '🧈' },
    { id: 'akina_god', name: '秋名山車神', price: 980, rep: 38, icon: '⛰️' },
    { id: 'angry_cat', name: '內有惡貓', price: 540, rep: 24, icon: '😼' },
    { id: 'gold_plate', name: '自訂黃金車牌', price: 1880, rep: 55, icon: '🥇' },
  ],
  special: [
    { id: 'none', name: '無彩蛋', price: 0, rep: 0, icon: '—' },
    { id: 'taxi_dash', name: '招財貓＋5手機架', price: 580, rep: 22, icon: '🐱' },
    { id: 'takumi_cup', name: '拓海紙杯', price: 1280, rep: 42, rarePartId: 'takumi_cup', icon: '🥤' },
    { id: 'mk_underglow', name: '車底七彩霓虹', price: 1680, rep: 50, icon: '🌌' },
    { id: 'taxi_sign', name: '車頂的士燈箱', price: 1950, rep: 58, rarePartId: 'taxi_sign', icon: '🚕' },
    { id: 'roof_cargo', name: '車頂行李箱套裝', price: 2480, rep: 62, rarePartId: 'spare_hard_cover', icon: '🧳' },
    { id: 'subwoofer', name: '重低音震動音響', price: 2800, rep: 68, icon: '🔊' },
  ],
};

export const NINE_MOD_CATEGORY_KEYS = [
  'paint',
  'body',
  'lights',
  'wheels',
  'stance',
  'spoiler',
  'exhaust',
  'decal',
  'special',
];

export const RARE_PART_TO_MOD_MAP = {
  taxi_sign: { category: 'special', id: 'taxi_sign' },
  takumi_cup: { category: 'special', id: 'takumi_cup' },
  evo_wing_part: { category: 'spoiler', id: 'evo_rack' },
  titanium_quad_exhaust: { category: 'exhaust', id: 'titanium_quad' },
  spare_hard_cover: { category: 'special', id: 'roof_cargo' },
  scissor_door_strut: { category: 'body', id: 'scissor_doors' },
  active_ev_wing: { category: 'spoiler', id: 'active_wing' },
};

export function getModItem(category, modId) {
  const list = MOD_ITEMS[category];
  if (!list) return null;
  return list.find((m) => m.id === modId) || list[0];
}

export function getTotalModItemCount() {
  return NINE_MOD_CATEGORY_KEYS.reduce((sum, key) => sum + (MOD_ITEMS[key] ? MOD_ITEMS[key].length : 0), 0);
}

export function calculateBuildValue(chassis, mods = {}) {
  let total = (chassis && chassis.unlockPrice) || 2800;
  for (const key of NINE_MOD_CATEGORY_KEYS) {
    const item = getModItem(key, mods[key]);
    if (item && item.price > 0) total += item.price;
  }
  return total;
}

export function getPlayerTitle(buildValue, totalVictims, unlockedModCount) {
  if (buildValue >= 18000 || unlockedModCount >= 32) return '黑心超跑教父';
  if (buildValue >= 11000 || totalVictims >= 15) return '合法改裝大師';
  if (buildValue >= 5500 || totalVictims >= 6) return '旺角車神';
  return '素車學徒';
}
