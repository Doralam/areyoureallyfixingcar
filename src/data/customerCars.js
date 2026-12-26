import { COMMON_SAFE_IDS, FATAL_PART_IDS } from './parts.js';

// Stage 1: 4 representative customer cars (1 per prestige level Lv.1-Lv.4).
// Stage 2 will expand this exact schema to all 15 customer cars.
export const CUSTOMER_CARS = [
  {
    id: 'jazz',
    name: '「飛雞」Jazz',
    level: 1,
    chassisRef: 'hatchback',
    defaultCustomer: 'uncle',
    paint: '#38BDF8',
    trimColor: '#0F172A',
    tagline: '旺角街車王・佛系阿叔買餸車',
    specialtyParts: ['loud_exhaust', 'red_emblem', 'fake_carbon_mirror'],
    rarePart: null,
  },
  {
    id: 'ae86',
    name: '「豆腐店」86',
    level: 2,
    chassisRef: 'coupe',
    defaultCustomer: 'enthusiast',
    paint: '#F8FAFC',
    trimColor: '#1E293B',
    isPanda: true,
    tagline: '經典熊貓黑白・小心拓海紙杯！',
    specialtyParts: ['popup_motor', 'watanabe_cap'],
    rarePart: 'takumi_cup',
  },
  {
    id: 'gtr',
    name: '「戰神」GT-R',
    level: 3,
    chassisRef: 'sport_sedan',
    defaultCustomer: 'rich_kid',
    paint: '#94A3B8',
    trimColor: '#1E293B',
    tagline: '東瀛戰神・富二代成日擰轉頭',
    specialtyParts: ['gtr_badge', 'brembo_cover'],
    rarePart: 'titanium_quad_exhaust',
  },
  {
    id: 'ferrari',
    name: '「躍馬」紅跑',
    level: 4,
    chassisRef: 'coupe',
    defaultCustomer: 'cctv',
    paint: '#EF4444',
    trimColor: '#111827',
    isExotic: true,
    tagline: '頂級超跑・小心人肉 CCTV 假動作',
    specialtyParts: ['carbon_hood_vent', 'v8_sound_booster'],
    rarePart: 'gold_horse_badge',
  },
];

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Selects a customer car appropriate for current prestige level.
 * Coupe starter chassis slightly boosts odds of higher-tier cars appearing.
 */
export function pickCustomerCar(prestigeLevel, activeChassisId) {
  const eligible = CUSTOMER_CARS.filter((c) => c.level <= prestigeLevel);
  if (eligible.length === 0) return CUSTOMER_CARS[0];
  if (eligible.length === 1) return eligible[0];

  const boostHighTier = activeChassisId === 'coupe';
  const weights = eligible.map((car) => {
    let w = car.level === prestigeLevel ? 1.8 : 1.0;
    if (boostHighTier && car.level >= 2) {
      w += 0.55;
    }
    return w;
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < eligible.length; i += 1) {
    r -= weights[i];
    if (r <= 0) return eligible[i];
  }
  return eligible[eligible.length - 1];
}

/**
 * Builds exactly 8 non-overlapping dismantle nodes arranged in 2 crisp rows (4 top, 4 bottom):
 * - 2 specialty parts (always includes car's rare part if it has one)
 * - 2 common safe parts (avoiding duplicate obvious logo if specialty already has one)
 * - wheel_lugnut (5-bolt cluster)
 * - headlight_left & headlight_right
 * - 1 fatal red-line part (or 2 if car has rare part? Keep exact 8: brake_pads or random fatal!)
 */
export function buildShiftParts(customerCar) {
  const chosen = [];

  // 1. Rare part if present
  if (customerCar.rarePart) {
    chosen.push(customerCar.rarePart);
  }

  // Fill specialty up to 2 total specialty slots
  for (const partId of shuffle(customerCar.specialtyParts)) {
    if (chosen.length >= 2) break;
    if (!chosen.includes(partId)) chosen.push(partId);
  }

  // 2. Limit-testing cluster: 1 wheel_lugnut + left/right headlights
  chosen.push('headlight_left', 'headlight_right', 'wheel_lugnut');

  // 3. Fatal red-line trap (1 guaranteed high-value temptation)
  const fatalPick = shuffle(FATAL_PART_IDS)[0];
  chosen.push(fatalPick);

  // 4. Fill remaining slots (to reach 8) with common safe parts (avoid double front badge)
  const hasLogoBadge = chosen.some((id) =>
    ['red_emblem', 'gtr_badge', 'gold_horse_badge', 'front_logo'].includes(id),
  );
  const safePool = shuffle(
    COMMON_SAFE_IDS.filter((id) => !(hasLogoBadge && id === 'front_logo')),
  );
  for (const safeId of safePool) {
    if (chosen.length >= 8) break;
    if (!chosen.includes(safeId)) chosen.push(safeId);
  }

  // Arrange deterministically: top 4, bottom 4 shuffled slightly for replayability
  const orderedIds = shuffle(chosen).slice(0, 8);
  return orderedIds.map((partId, slotIndex) => ({
    slotIndex,
    partId,
    removed: false,
    lugnutsRemoved: 0,
  }));
}

export function getCustomerCarById(id) {
  return CUSTOMER_CARS.find((c) => c.id === id) || CUSTOMER_CARS[0];
}
