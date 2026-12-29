import { CABIN_FATAL_IDS } from './parts.js';

// Stage 2: All 15 customer cars across Lv.1–Lv.4 prestige tiers.
// Employee role ("車房打工仔"): baseWage is modest ($35–$90); stealing parts is side-hustle cash ("秘撈外快").
// EVs (tcar, taycan) strictly have NO exhaustPipe and NO combustion engineBay parts or combustion repairs!
export const CUSTOMER_CARS = [
  // ===== Lv.1 街車（佛系阿叔） =====
  {
    id: 'jazz',
    name: '「飛雞」Jazz',
    level: 1,
    chassisRef: 'hatchback',
    defaultCustomer: 'uncle',
    paint: '#2E86C1',
    accentColor: '#F97316',
    plateText: 'MK 888',
    baseWage: 35,
    repairs: ['radiator_steam', 'oil_hose_leak'],
    tagline: '旺角街車王・佛系阿叔買餸車',
    loadout: {
      frontBadge: 'red_emblem',
      engineBay: 'ac_compressor',
      exhaustPipe: 'loud_exhaust',
      sideExt: 'fake_carbon_mirror',
      dashItem: 'stereo',
      cabinFloor: 'floor_mats',
    },
    rarePart: null,
  },
  {
    id: 'redvan',
    name: '「搵食」紅 Van',
    level: 1,
    chassisRef: 'van',
    defaultCustomer: 'uncle',
    paint: '#F3EFE4',
    accentColor: '#C81E1E',
    isRedVan: true,
    plateText: 'VB 24H',
    baseWage: 40,
    repairs: ['radiator_steam', 'blown_fuse_box'],
    tagline: '旺角直達觀塘・頭頂冷氣夠晒重',
    loadout: {
      frontBadge: 'front_logo',
      engineBay: 'ac_compressor',
      roofFront: 'van_roof_ac',
      exhaustPipe: 'muffler',
      dashItem: 'route_sign',
      cabinFloor: 'octopus_reader',
    },
    rarePart: null,
  },
  {
    id: 'taxi',
    name: '「紅的」皇冠',
    level: 1,
    chassisRef: 'sedan',
    defaultCustomer: 'uncle',
    paint: '#B91C1C',
    accentColor: '#D1D5DB',
    isTaxi: true,
    plateText: 'TA 188',
    baseWage: 45,
    repairs: ['battery_spark', 'oil_hose_leak'],
    tagline: '五部手機齊陣・稀有車頂的士燈箱',
    loadout: {
      frontBadge: 'front_logo',
      engineBay: 'ac_compressor',
      roofFront: 'taxi_sign',
      exhaustPipe: 'muffler',
      dashItem: 'lucky_cat',
      cabinFloor: 'phone_mounts_5',
    },
    rarePart: 'taxi_sign',
  },

  // ===== Lv.2 經典 JDM / 頭文字 D / 開篷（醒目車迷） =====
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
    baseWage: 50,
    repairs: ['battery_spark', 'blown_fuse_box'],
    tagline: '經典熊貓黑白・小心拓海紙杯！',
    loadout: {
      frontBadge: 'front_logo',
      engineBay: 'popup_motor',
      exhaustPipe: 'muffler',
      sideExt: 'watanabe_cap',
      dashItem: 'takumi_cup',
      cabinFloor: 'floor_mats',
    },
    rarePart: 'takumi_cup',
  },
  {
    id: 'rx7',
    name: '「黃色彗星」RX-7',
    level: 2,
    chassisRef: 'coupe',
    defaultCustomer: 'enthusiast',
    paint: '#EAB308',
    accentColor: '#1C1917',
    plateText: 'FD 3S',
    spoilerStyle: 'ducktail',
    baseWage: 55,
    repairs: ['radiator_steam', 'blown_fuse_box'],
    tagline: '轉子高轉吼叫・醒目車迷成日Check位',
    loadout: {
      frontBadge: 'front_logo',
      engineBay: 'rotary_cover',
      exhaustPipe: 'muffler',
      rearWing: 'rx7_double_wing',
      dashItem: 'stereo',
      cabinFloor: 'bucket_seat',
    },
    rarePart: null,
  },
  {
    id: 'evo',
    name: '「掃把佬」EVO / WRX',
    level: 2,
    chassisRef: 'sedan',
    defaultCustomer: 'enthusiast',
    paint: '#1D4ED8',
    accentColor: '#FACC15',
    goldRims: true,
    plateText: 'ST 199',
    baseWage: 58,
    repairs: ['oil_hose_leak', 'battery_spark'],
    tagline: '拉力藍配金軨・稀有巨型晾衫架尾翼',
    loadout: {
      frontBadge: 'front_logo',
      engineBay: 'ac_compressor',
      exhaustPipe: 'cannon_exhaust',
      sideExt: 'gold_rim_cap',
      rearWing: 'evo_wing_part',
      dashItem: 'stereo',
    },
    rarePart: 'evo_wing_part',
  },
  {
    id: 'roadster',
    name: '「沙灘」開篷小跑',
    level: 2,
    chassisRef: 'convertible',
    defaultCustomer: 'enthusiast',
    paint: '#0EA5E9',
    accentColor: '#F5F3EE',
    plateText: 'SUN 5',
    baseWage: 52,
    repairs: ['radiator_steam', 'blown_fuse_box'],
    tagline: '石澳吹風必備・偷埋軟篷馬達變手動',
    loadout: {
      frontBadge: 'front_logo',
      engineBay: 'ac_compressor',
      exhaustPipe: 'muffler',
      sideExt: 'wind_deflector',
      cabinFloor: 'leather_bucket',
      cabinRoof: 'softtop_motor',
    },
    rarePart: 'softtop_motor',
  },

  // ===== Lv.3 豪車 / 電車 / 硬派吉普（奄尖富二代） =====
  {
    id: 'gtr',
    name: '「戰神」GT-R',
    level: 3,
    chassisRef: 'sport_sedan',
    defaultCustomer: 'rich_kid',
    paint: '#9CA3AF',
    accentColor: '#DC2626',
    plateText: 'GT 35',
    baseWage: 68,
    repairs: ['radiator_steam', 'oil_hose_leak'],
    tagline: '東瀛戰神・富二代成日擰轉頭',
    loadout: {
      frontBadge: 'gtr_badge',
      engineBay: 'ac_compressor',
      exhaustPipe: 'titanium_quad_exhaust',
      sideExt: 'brembo_cover',
      dashItem: 'stereo',
      cabinFloor: 'floor_mats',
    },
    rarePart: 'titanium_quad_exhaust',
  },
  {
    id: 'tcar',
    name: '「靜音電車」T-Car',
    level: 3,
    chassisRef: 'sedan',
    defaultCustomer: 'rich_kid',
    paint: '#F8FAFC',
    accentColor: '#38BDF8',
    isEv: true,
    plateText: 'EV 17',
    baseWage: 65,
    repairs: ['ev_inverter_spark', 'ev_coolant_valve'],
    tagline: '純電車無引擎無死氣喉！瞄準 17 吋大 Mon',
    loadout: {
      frontBadge: 'front_logo',
      sideExt: 'popup_door_handle',
      dashItem: 'ev_screen_17',
      cabinFloor: 'floor_mats',
    },
    rarePart: 'ev_screen_17',
  },
  {
    id: 'alphard',
    name: '「老闆」七人車',
    level: 3,
    chassisRef: 'van',
    defaultCustomer: 'rich_kid',
    paint: '#1F2937',
    accentColor: '#E5E7EB',
    plateText: 'VV 777',
    baseWage: 70,
    repairs: ['battery_spark', 'blown_fuse_box'],
    tagline: '中環老闆專車・後座電視按摩椅任你睇',
    loadout: {
      frontBadge: 'chrome_grille',
      engineBay: 'ac_compressor',
      exhaustPipe: 'muffler',
      dashItem: 'stereo',
      cabinFloor: 'massage_remote',
      cabinRoof: 'roof_tv',
    },
    rarePart: null,
  },
  {
    id: 'gclass',
    name: '「潮人」方盒 G 仔',
    level: 3,
    chassisRef: 'suv',
    defaultCustomer: 'rich_kid',
    paint: '#2D5A43',
    accentColor: '#111827',
    plateText: 'G 630',
    baseWage: 75,
    repairs: ['radiator_steam', 'oil_hose_leak'],
    tagline: '爬梯射燈齊晒・稀有烤漆備胎硬殼',
    loadout: {
      frontBadge: 'front_logo',
      roofFront: 'roof_spotlights',
      exhaustPipe: 'side_twin_exhaust',
      sideExt: 'side_ladder_part',
      rearWing: 'spare_hard_cover',
      dashItem: 'stereo',
    },
    rarePart: 'spare_hard_cover',
  },

  // ===== Lv.4 頂級超跑 / 旗艦電跑（人肉 CCTV） =====
  {
    id: 'porsche911',
    name: '「青蛙眼」911',
    level: 4,
    chassisRef: 'coupe',
    defaultCustomer: 'cctv',
    paint: '#065F46',
    accentColor: '#FACC15',
    isExotic: true,
    plateText: '911 GT',
    baseWage: 82,
    repairs: ['oil_hose_leak', 'blown_fuse_box'],
    tagline: '德系經典超跑・稀有波子盾牌章',
    loadout: {
      frontBadge: 'porsche_crest',
      engineBay: 'frog_headlight_kit',
      exhaustPipe: 'muffler',
      rearWing: 'lift_wing_part',
      dashItem: 'stereo',
      cabinFloor: 'floor_mats',
    },
    rarePart: 'porsche_crest',
  },
  {
    id: 'ferrari',
    name: '「躍馬」紅跑',
    level: 4,
    chassisRef: 'coupe',
    defaultCustomer: 'cctv',
    paint: '#C81E1E',
    accentColor: '#FACC15',
    isExotic: true,
    plateText: 'FA 24K',
    baseWage: 88,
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
  {
    id: 'lambo',
    name: '「狂牛」黃跑',
    level: 4,
    chassisRef: 'coupe',
    defaultCustomer: 'cctv',
    paint: '#FACC15',
    accentColor: '#111827',
    isExotic: true,
    plateText: 'SVJ 88',
    baseWage: 90,
    repairs: ['radiator_steam', 'oil_hose_leak'],
    tagline: '極稀有剪刀門油壓桿・全場最高難度',
    loadout: {
      frontBadge: 'front_logo',
      engineBay: 'carbon_hood_vent',
      exhaustPipe: 'v8_sound_booster',
      sideExt: 'scissor_door_strut',
      rearWing: 'carbon_diffuser',
      dashItem: 'jet_start_button',
    },
    rarePart: 'scissor_door_strut',
  },
  {
    id: 'taycan',
    name: '「暴走」四門電跑',
    level: 4,
    chassisRef: 'sport_sedan',
    defaultCustomer: 'cctv',
    paint: '#E0F2FE',
    accentColor: '#0284C7',
    isEv: true,
    isExotic: true,
    plateText: 'EV 999',
    baseWage: 86,
    repairs: ['ev_inverter_spark', 'ev_coolant_valve'],
    tagline: '旗艦純電四門・無死氣喉！稀有電動尾翼',
    loadout: {
      frontBadge: 'front_logo',
      sideExt: 'led_tail_bar',
      rearWing: 'active_ev_wing',
      dashItem: 'stereo',
      cabinFloor: 'ev_carbon_diffuser',
    },
    rarePart: 'active_ev_wing',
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

const ICE_REPAIR_POOLS = {
  front: ['radiator_steam', 'battery_spark', 'snapped_belt', 'jammed_fan'],
  wheel: ['oil_hose_leak', 'squeaky_shock', 'rear_brake_line'],
  cabin: ['blown_fuse_box', 'stuck_shifter', 'ac_vent_leak'],
};

const EV_REPAIR_POOLS = {
  front: ['ev_inverter_spark', 'ev_charge_port', 'jammed_fan'],
  wheel: ['ev_coolant_valve', 'ev_battery_tray'],
  cabin: ['ev_dash_glitch', 'ac_vent_leak'],
};

export function buildShiftRepairs(customerCar) {
  const pools = customerCar && customerCar.isEv ? EV_REPAIR_POOLS : ICE_REPAIR_POOLS;
  const zones = ['front', 'wheel', 'cabin'];
  // Shuffle zones so every shift picks 2 tasks from 2 DIFFERENT areas
  for (let i = zones.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [zones[i], zones[j]] = [zones[j], zones[i]];
  }
  const pickedZones = zones.slice(0, 2);
  const taskIds = pickedZones.map((zone) => pickOne(pools[zone]));

  return taskIds.map((taskId, repairIndex) => ({
    repairIndex,
    taskId,
    fixed: false,
    elapsedMs: 0,
  }));
}

export function buildShiftParts(customerCar) {
  const { loadout } = customerCar;
  const cabinFatal = pickOne(CABIN_FATAL_IDS);

  const ids = [
    loadout.frontBadge,
    loadout.engineBay,
    loadout.roofFront,
    'headlight_left',
    'headlight_right',
    'wheel_lugnut',
    'brake_pads',
    loadout.exhaustPipe,
    loadout.sideExt,
    loadout.rearWing,
    loadout.dashItem,
    loadout.cabinFloor,
    loadout.cabinRoof,
    cabinFatal,
  ].filter(Boolean);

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
