import { CABIN_FATAL_IDS } from './parts.js';

// Stage 1: 4 representative customer cars (1 per prestige level Lv.1-Lv.4).
// Dual-objective economics: honestFee is ALWAYS lower than operatingCost so honest-only work loses money!
export const CUSTOMER_CARS = [
  {
    id: 'jazz',
    name: '「飛雞」Jazz',
    level: 1,
    chassisRef: 'hatchback',
    defaultCustomer: 'uncle',
    paint: '#2E86C1',
    accentColor: '#F97316',
    plateText: 'MK 888',
    honestFee: 150,
    operatingCost: 300,
    repairs: ['radiator_steam', 'oil_hose_leak'],
    tagline: '旺角街車王・佛系阿叔買餸車',
    loadout: {
      frontBadge: 'red_emblem',
      engineBay: 'ac_compressor',
      exhaustPipe: 'loud_exhaust',
      dashItem: 'stereo',
      cabinFloor: 'fake_carbon_mirror',
    },
    rarePart: null,
  },
  {
    id: 'ae86',
    name: '「豆腐店」86',
    level: 2,
    chassisRef: 'coupe',
    defaultCustomer: 'enthusiast',
    paint: '#F5F3EE',
    accentColor: '#1E1B18',
    plateText: 'HK 86',
    isPanda: true,
    honestFee: 250,
    operatingCost: 550,
    repairs: ['battery_spark', 'blown_fuse_box'],
    tagline: '經典熊貓黑白・小心拓海紙杯！',
    loadout: {
      frontBadge: 'front_logo',
      engineBay: 'popup_motor',
      exhaustPipe: 'muffler',
      dashItem: 'takumi_cup',
      cabinFloor: 'watanabe_cap',
    },
    rarePart: 'takumi_cup',
  },
  {
    id: 'gtr',
    name: '「戰神」GT-R',
    level: 3,
    chassisRef: 'sport_sedan',
    defaultCustomer: 'rich_kid',
    paint: '#9CA3AF',
    accentColor: '#DC2626',
    plateText: 'GT 35',
    honestFee: 400,
    operatingCost: 900,
    repairs: ['radiator_steam', 'oil_hose_leak'],
    tagline: '東瀛戰神・富二代成日擰轉頭',
    loadout: {
      frontBadge: 'gtr_badge',
      engineBay: 'ac_compressor',
      exhaustPipe: 'titanium_quad_exhaust',
      dashItem: 'stereo',
      cabinFloor: 'brembo_cover',
    },
    rarePart: 'titanium_quad_exhaust',
  },
  {
    id: 'ferrari',
    name: '「躍馬」紅跑',
    level: 4,
    chassisRef: 'coupe',
    defaultCustomer: 'cctv',
    paint: '#C81E1E',
    accentColor: '#FACC15',
    plateText: 'FA 24K',
    isExotic: true,
    honestFee: 600,
    operatingCost: 1400,
    repairs: ['battery_spark', 'blown_fuse_box'],
    tagline: '頂級超跑・小心人肉 CCTV 假動作',
    loadout: {
      frontBadge: 'gold_horse_badge',
      engineBay: 'carbon_hood_vent',
      exhaustPipe: 'v8_sound_booster',
      dashItem: 'stereo',
      cabinFloor: 'floor_mats',
    },
    rarePart: 'gold_horse_badge',
  },
];

function pickOne(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function pickCustomerCar(prestigeLevel, activeChassisId) {
  const eligible = CUSTOMER_CARS.filter((c) => c.level <= prestigeLevel);
  if (eligible.length <= 1) return eligible[0] || CUSTOMER_CARS[0];

  const boostHighTier = activeChassisId === 'coupe';
  const weights = eligible.map((car) => {
    let w = car.level === prestigeLevel ? 1.8 : 1.0;
    if (boostHighTier && car.level >= 2) w += 0.55;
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

export function buildShiftRepairs(customerCar) {
  const taskIds = Array.isArray(customerCar.repairs) && customerCar.repairs.length > 0
    ? customerCar.repairs
    : ['radiator_steam', 'oil_hose_leak'];
  return taskIds.map((taskId, repairIndex) => ({
    repairIndex,
    taskId,
    fixed: false,
  }));
}

export function buildShiftParts(customerCar) {
  const { loadout } = customerCar;
  const cabinFatal = pickOne(CABIN_FATAL_IDS);

  const ids = [
    loadout.frontBadge,
    loadout.engineBay,
    'headlight_left',
    'headlight_right',
    'wheel_lugnut',
    'brake_pads',
    loadout.exhaustPipe,
    loadout.dashItem,
    loadout.cabinFloor,
    cabinFatal,
  ];

  return ids.map((partId, slotIndex) => ({
    slotIndex,
    partId,
    removed: false,
    lugnutsRemoved: 0,
    removedLugnutIndices: [],
  }));
}

export function getCustomerCarById(id) {
  return CUSTOMER_CARS.find((c) => c.id === id) || CUSTOMER_CARS[0];
}
