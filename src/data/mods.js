// Garage v1 playable customization catalog (5 live categories + Stage 3 teaser tabs)
// Rebalanced pricing so players save up across multiple shifts and high-tier cars.

export const MOD_CATEGORIES = [
  { id: 'paint', label: '車漆', icon: '🎨', live: true },
  { id: 'wheels', label: '輪軨', icon: '🛞', live: true },
  { id: 'spoiler', label: '尾翼', icon: '🪽', live: true },
  { id: 'stance', label: '姿態', icon: '📐', live: true },
  { id: 'chassis', label: '車型', icon: '🚗', live: true },
  { id: 'body', label: '包圍', icon: '🧰', live: false },
  { id: 'lights', label: '頭尾燈', icon: '💡', live: false },
  { id: 'exhaust', label: '死氣喉', icon: '💨', live: false },
  { id: 'logo', label: '自畫車章', icon: '✏️', live: false },
];

export const MOD_ITEMS = {
  paint: [
    { id: 'stock', name: '原廠色', price: 0, rep: 0, swatch: 'linear-gradient(135deg,#94A3B8,#E2E8F0)' },
    { id: 'matte_black', name: '街車啞黑', price: 480, rep: 25, color: '#24262B', matte: true, swatch: '#24262B' },
    { id: 'pearl_white', name: '珍珠白', price: 560, rep: 25, color: '#F5F3EE', swatch: '#F5F3EE' },
    { id: 'racing_red', name: '賽車紅', price: 680, rep: 30, color: '#C81E1E', swatch: '#C81E1E' },
    { id: 'ocean_blue', name: '深海藍', price: 880, rep: 35, color: '#1E4E79', swatch: '#1E4E79' },
    { id: 'panda_tofu', name: '熊貓豆腐拉花', price: 1500, rep: 45, color: '#F5F3EE', isPanda: true, swatch: 'linear-gradient(180deg,#F5F3EE 58%,#1C1917 58%)' },
    { id: 'gold_chrome', name: '24K 土豪金', price: 4800, rep: 70, color: '#FACC15', metallic: true, swatch: 'linear-gradient(135deg,#CA8A04,#FEF08A,#EAB308)' },
  ],
  wheels: [
    { id: 'stock', name: '原廠銀軨', price: 0, rep: 0, rimColor: '#E2E4E8', icon: '⚙️' },
    { id: 'watanabe_black', name: '黑色香蕉軨', price: 650, rep: 25, rimColor: '#27272A', style: 'banana', icon: '🍌' },
    { id: 'subaru_gold', name: '掃把佬金軨', price: 1150, rep: 35, rimColor: '#EAB308', style: 'mesh', icon: '✨' },
    { id: 'drift_pink', name: '粉紅飄移軨', price: 1650, rep: 40, rimColor: '#EC4899', style: 'five', icon: '💗' },
    { id: 'chrome_brembo', name: '電鍍軨＋紅鉗', price: 3200, rep: 60, rimColor: '#F8FAFC', brembo: true, chrome: true, icon: '🔴' },
  ],
  spoiler: [
    { id: 'stock', name: '無／原廠', price: 0, rep: 0, icon: '—' },
    { id: 'ducktail', name: '低調小鴨尾', price: 520, rep: 25, icon: '🦆' },
    { id: 'active_wing', name: '升降尾翼', price: 1350, rep: 40, icon: '📐' },
    { id: 'evo_rack', name: '巨型晾衫架', price: 2200, rep: 50, icon: '🧺' },
    { id: 'gt_double', name: '雙層 GT 翼', price: 3600, rep: 70, icon: '🏎️' },
  ],
  stance: [
    { id: 'stock', name: '原裝高度', price: 0, rep: 0, rideDelta: 0, camber: 0, icon: '🚗' },
    { id: 'low', name: '貼地 Low 低', price: 780, rep: 30, rideDelta: -0.085, camber: 0, icon: '⬇️' },
    { id: 'lifted', name: '越野升高', price: 1200, rep: 35, rideDelta: 0.12, camber: 0, icon: '⬆️' },
    { id: 'camber', name: '外八字鬼面', price: 2400, rep: 50, rideDelta: -0.07, camber: 0.22, icon: '📐' },
  ],
};

export function getModItem(category, modId) {
  const list = MOD_ITEMS[category];
  if (!list) return null;
  return list.find((m) => m.id === modId) || list[0];
}
