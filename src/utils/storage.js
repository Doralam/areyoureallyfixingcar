const STORAGE_KEY = 'ethical_shady_garage_v1';

export const MOD_UNLOCK_DEFAULTS = {
  paint: ['stock'],
  body: ['stock'],
  lights: ['stock'],
  wheels: ['stock'],
  stance: ['stock'],
  spoiler: ['stock'],
  exhaust: ['stock'],
  decal: ['none'],
  special: ['none'],
};

export function createDefaultSave() {
  return {
    version: 3,
    ownedChassis: [],
    activeChassisId: null,
    chassisMods: {},
    unlockedMods: Object.fromEntries(
      Object.entries(MOD_UNLOCK_DEFAULTS).map(([k, v]) => [k, [...v]]),
    ),
    customLogo: {
      dataUrl: null,
      rawDrawUrl: null,
      frame: 'shield',
      metallic: true,
      brandName: '黑心車廠',
    },
    cash: 0,
    reputation: 0,
    personalRep: 0,
    onboardingDone: false,
    tools: {
      drillLevel: 0,
      lemonTeaCount: 0,
      fakeBadgeCount: 0,
    },
    codex: {},
    seenCars: {},
    inventoryRareParts: [],
    stats: {
      totalVictims: 0,
      bestShiftEarnings: 0,
      totalEarned: 0,
      totalCrashes: 0,
      caughtCount: 0,
      jobChanges: 0,
    },
    settings: {
      muted: false,
    },
  };
}

function mergeWithDefaults(raw) {
  const defaults = createDefaultSave();
  if (!raw || typeof raw !== 'object') return defaults;

  const rawUnlocked = raw.unlockedMods && typeof raw.unlockedMods === 'object' ? raw.unlockedMods : {};
  const unlockedMods = {};
  for (const [key, baseList] of Object.entries(MOD_UNLOCK_DEFAULTS)) {
    const arr = Array.isArray(rawUnlocked[key]) ? [...rawUnlocked[key]] : [];
    for (const defId of baseList) {
      if (!arr.includes(defId)) arr.unshift(defId);
    }
    unlockedMods[key] = arr;
  }

  return {
    ...defaults,
    ...raw,
    version: 3,
    personalRep:
      typeof raw.personalRep === 'number' && Number.isFinite(raw.personalRep)
        ? Math.max(0, raw.personalRep)
        : Math.max(0, ((raw.stats && raw.stats.totalVictims) || 0) * 10),
    ownedChassis: Array.isArray(raw.ownedChassis) ? raw.ownedChassis : [],
    chassisMods: raw.chassisMods && typeof raw.chassisMods === 'object' ? raw.chassisMods : {},
    unlockedMods,
    onboardingDone: Boolean(raw.onboardingDone),
    customLogo: {
      ...defaults.customLogo,
      ...(raw.customLogo && typeof raw.customLogo === 'object' ? raw.customLogo : {}),
    },
    tools: {
      ...defaults.tools,
      ...(raw.tools && typeof raw.tools === 'object' ? raw.tools : {}),
    },
    codex: raw.codex && typeof raw.codex === 'object' ? raw.codex : {},
    seenCars: raw.seenCars && typeof raw.seenCars === 'object' ? raw.seenCars : {},
    inventoryRareParts: Array.isArray(raw.inventoryRareParts) ? raw.inventoryRareParts : [],
    stats: {
      ...defaults.stats,
      ...(raw.stats && typeof raw.stats === 'object' ? raw.stats : {}),
    },
    settings: {
      ...defaults.settings,
      ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}),
    },
  };
}

export function hasExistingSave() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed && parsed.activeChassisId && Array.isArray(parsed.ownedChassis) && parsed.ownedChassis.length > 0);
  } catch {
    return false;
  }
}

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    return mergeWithDefaults(JSON.parse(raw));
  } catch {
    return createDefaultSave();
  }
}

export function saveData(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function resetSave() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors in private mode
  }
  return createDefaultSave();
}
