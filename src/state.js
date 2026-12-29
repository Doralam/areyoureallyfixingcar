import { loadSave, saveData, resetSave } from './utils/storage.js';
import { soundManager } from './audio/SoundManager.js';
import { getChassis } from './data/chassis.js';
import { getModItem, RARE_PART_TO_MOD_MAP } from './data/mods.js';
import { getPartDef, getRepairTaskDef, GENERIC_REVIEWS, FAKE_BADGE_REVIEWS } from './data/parts.js';
import { getCustomerDef, pickCustomerVariant, randomBetween, pickRandom } from './data/customers.js';
import { CUSTOMER_CARS, pickCustomerCar, buildShiftParts, buildShiftRepairs } from './data/customerCars.js';
import {
  SHOP_CONSUMABLES,
  getNextDrillTier,
  getShopPrice,
  getLemonTeaCap,
  getFakeBadgeCap,
} from './data/shop.js';

export function getPrestigeLevel(reputation = 0, totalVictims = 0) {
  if (reputation >= 850 || totalVictims >= 12) return 4;
  if (reputation >= 420 || totalVictims >= 7) return 3;
  if (reputation >= 140 || totalVictims >= 3) return 2;
  return 1;
}

const listeners = new Set();

const initialSave = loadSave();
soundManager.setMuted(Boolean(initialSave.settings.muted));

const state = {
  save: initialSave,
  screen: 'title', // 'title' | 'select_chassis' | 'garage' | 'play'
  overlayModal: null, // null | 'shop' | 'codex' | 'logo_maker' | 'share_card'
  toast: null,
  shift: null,
};

let toastTimer = null;

function emit() {
  for (const fn of listeners) {
    fn(state);
  }
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function persist() {
  saveData(state.save);
}

function syncRarePartsToUnlockedMods() {
  if (!state.save || !Array.isArray(state.save.inventoryRareParts)) return;
  if (!state.save.unlockedMods || typeof state.save.unlockedMods !== 'object') {
    state.save.unlockedMods = {};
  }
  let changed = false;
  for (const partId of state.save.inventoryRareParts) {
    const mapped = RARE_PART_TO_MOD_MAP[partId];
    if (!mapped) continue;
    const base = mapped.category === 'decal' || mapped.category === 'special' ? 'none' : 'stock';
    if (!Array.isArray(state.save.unlockedMods[mapped.category])) {
      state.save.unlockedMods[mapped.category] = [base];
      changed = true;
    }
    if (!state.save.unlockedMods[mapped.category].includes(mapped.id)) {
      state.save.unlockedMods[mapped.category].push(mapped.id);
      changed = true;
    }
  }
  if (changed) persist();
}

syncRarePartsToUnlockedMods();

function defaultModLoadout() {
  return {
    paint: 'stock',
    wheels: 'stock',
    spoiler: 'stock',
    stance: 'stock',
    body: 'stock',
    lights: 'stock',
    exhaust: 'stock',
    decal: 'none',
    plate: 'HK888',
    special: 'none',
    softTopOpen: false,
    scissorDoorsOpen: false,
  };
}

export function ensureStarterInitialized() {
  if (!state.save.activeChassisId || state.save.ownedChassis.length === 0) {
    state.save.activeChassisId = 'hatchback';
    if (!state.save.ownedChassis.includes('hatchback')) {
      state.save.ownedChassis.push('hatchback');
    }
  }
  const id = state.save.activeChassisId;
  if (!state.save.chassisMods[id]) {
    state.save.chassisMods[id] = defaultModLoadout();
  }
  persist();
}

export function getActiveChassisMods(chassisId = state.save.activeChassisId) {
  const id = chassisId || 'hatchback';
  return {
    ...defaultModLoadout(),
    ...(state.save.chassisMods[id] || {}),
  };
}

export function isModUnlocked(category, modId) {
  if (modId === 'stock' || modId === 'none') return true;
  const list = state.save.unlockedMods[category];
  return Array.isArray(list) && list.includes(modId);
}

export function equipOrBuyMod(category, modId) {
  soundManager.unlock();
  ensureStarterInitialized();
  const item = getModItem(category, modId);
  if (!item) return { ok: false, reason: 'missing' };

  const activeId = state.save.activeChassisId;
  if (!state.save.chassisMods[activeId]) {
    state.save.chassisMods[activeId] = defaultModLoadout();
  }

  if (isModUnlocked(category, modId)) {
    state.save.chassisMods[activeId][category] = modId;
    if (category === 'body' && modId === 'scissor_doors') {
      state.save.chassisMods[activeId].scissorDoorsOpen = true;
    }
    soundManager.playChassisSelect();
    persist();
    emit();
    return { ok: true, bought: false };
  }

  if (state.save.cash < item.price) {
    soundManager.playUiClick();
    showToast(`唔夠現金！仲爭 $${(item.price - state.save.cash).toLocaleString()}`);
    return { ok: false, reason: 'cash' };
  }

  state.save.cash -= item.price;
  if (!Array.isArray(state.save.unlockedMods[category])) {
    state.save.unlockedMods[category] = ['stock'];
  }
  state.save.unlockedMods[category].push(modId);
  state.save.chassisMods[activeId][category] = modId;
  if (category === 'body' && modId === 'scissor_doors') {
    state.save.chassisMods[activeId].scissorDoorsOpen = true;
  }
  state.save.reputation += item.rep || 25;
  soundManager.playModInstall();
  showToast(`已裝好「${item.name}」！威望 +${item.rep || 25}`);
  persist();
  emit();
  return { ok: true, bought: true };
}

export function switchOrBuyChassis(chassisId) {
  soundManager.unlock();
  const chassis = getChassis(chassisId);
  if (!chassis) return { ok: false };

  if (state.save.ownedChassis.includes(chassis.id)) {
    state.save.activeChassisId = chassis.id;
    if (!state.save.chassisMods[chassis.id]) {
      state.save.chassisMods[chassis.id] = defaultModLoadout();
    }
    soundManager.playChassisSelect();
    persist();
    emit();
    return { ok: true, bought: false };
  }

  if (state.save.cash < chassis.unlockPrice) {
    soundManager.playUiClick();
    showToast(`唔夠現金！仲爭 $${(chassis.unlockPrice - state.save.cash).toLocaleString()}`);
    return { ok: false, reason: 'cash' };
  }

  state.save.cash -= chassis.unlockPrice;
  state.save.ownedChassis.push(chassis.id);
  state.save.activeChassisId = chassis.id;
  state.save.chassisMods[chassis.id] = defaultModLoadout();
  state.save.reputation += 60;
  soundManager.playModInstall();
  showToast(`成功入手「${chassis.name}」！威望 +60`);
  persist();
  emit();
  return { ok: true, bought: true };
}

export function showToast(text, durationMs = 2400) {
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  state.toast = text;
  emit();
  toastTimer = window.setTimeout(() => {
    state.toast = null;
    toastTimer = null;
    emit();
  }, durationMs);
}

export function toggleMute() {
  soundManager.unlock();
  const next = !state.save.settings.muted;
  state.save.settings.muted = next;
  soundManager.setMuted(next);
  persist();
  if (!next) soundManager.playConfirmChime();
  emit();
}

export function setCustomPlateText(plateText) {
  ensureStarterInitialized();
  const clean = String(plateText || '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .slice(0, 8);
  const activeId = state.save.activeChassisId;
  if (!state.save.chassisMods[activeId]) {
    state.save.chassisMods[activeId] = defaultModLoadout();
  }
  state.save.chassisMods[activeId].plate = clean || 'HK888';
  persist();
  emit();
}

export function toggleSoftTop() {
  soundManager.unlock();
  ensureStarterInitialized();
  const activeId = state.save.activeChassisId;
  if (!state.save.chassisMods[activeId]) {
    state.save.chassisMods[activeId] = defaultModLoadout();
  }
  const next = !Boolean(state.save.chassisMods[activeId].softTopOpen);
  state.save.chassisMods[activeId].softTopOpen = next;
  soundManager.playChassisSelect();
  showToast(next ? '軟篷已打開，吹下石澳海風！' : '軟篷已冚好，落雨唔怕濕！');
  persist();
  emit();
}

export function toggleScissorDoors() {
  soundManager.unlock();
  ensureStarterInitialized();
  const activeId = state.save.activeChassisId;
  if (!state.save.chassisMods[activeId]) {
    state.save.chassisMods[activeId] = defaultModLoadout();
  }
  const next = !Boolean(state.save.chassisMods[activeId].scissorDoorsOpen);
  state.save.chassisMods[activeId].scissorDoorsOpen = next;
  soundManager.playChassisSelect();
  showToast(next ? '剪刀門昇起！型到震！' : '剪刀門已關好！');
  persist();
  emit();
}

export function saveCustomLogo({ dataUrl, rawDrawUrl, frame, metallic, brandName }) {
  soundManager.unlock();
  const cleanName = String(brandName || '黑心車廠').trim().slice(0, 10) || '黑心車廠';
  state.save.customLogo = {
    dataUrl: dataUrl || null,
    rawDrawUrl: rawDrawUrl || null,
    frame: frame || 'shield',
    metallic: Boolean(metallic),
    brandName: cleanName,
  };
  soundManager.playLogoInstall();
  showToast(`已印好自家車章「${cleanName}」！車頭車尾已同步！`);
  persist();
  emit();
}

export function hasUnseenCodex(save = state.save) {
  if (!save || !save.codex) return false;
  return Object.values(save.codex).some((entry) => Boolean(entry && entry.unseen));
}

export function openOverlayModal(type) {
  soundManager.unlock();
  soundManager.stopDismantle();
  soundManager.playUiClick();
  if (type === 'codex' && state.save.codex) {
    let changed = false;
    for (const entry of Object.values(state.save.codex)) {
      if (entry && entry.unseen) {
        entry.unseen = false;
        changed = true;
      }
    }
    if (changed) persist();
  }
  state.overlayModal = ['shop', 'codex', 'logo_maker', 'share_card'].includes(type) ? type : null;
  emit();
}

export function closeOverlayModal() {
  if (!state.overlayModal) return;
  soundManager.playUiClick();
  state.overlayModal = null;
  emit();
}

export function setScreen(screen) {
  soundManager.stopDismantle();
  state.overlayModal = null;
  if (screen === 'garage') {
    ensureStarterInitialized();
  }
  state.screen = screen;
  if (screen === 'play' && !state.shift) {
    startNewShift({ silent: true });
    return;
  }
  emit();
}

export function setCameraView(view) {
  if (!state.shift || state.shift.modal) return;
  if (!['front', 'wheel', 'cabin'].includes(view)) return;
  if (state.shift.cameraView === view) return;
  soundManager.unlock();
  soundManager.playUiClick();
  state.shift.cameraView = view;
  emit();
}

export function getPersonalRepRank(personalRep = 0) {
  const rep = Math.max(0, Number(personalRep) || 0);
  if (rep >= 250) return { title: '傳奇車房王牌', nextAt: null };
  if (rep >= 150) return { title: '首席總師傅', nextAt: 250 };
  if (rep >= 80) return { title: '高級大偈', nextAt: 150 };
  if (rep >= 30) return { title: '正式師傅', nextAt: 80 };
  return { title: '學徒仔', nextAt: 30 };
}

export function getPersonalRepBonus(save = state.save) {
  const rep = Math.max(0, (save && save.personalRep) || 0);
  return Math.min(120, Math.floor(rep / 10) * 2);
}

export function getWagePenalty(save = state.save) {
  const changes = save && save.stats ? save.stats.jobChanges || 0 : 0;
  return changes * 2;
}

export function getEffectiveBaseWage(carBaseWage, save = state.save) {
  return Math.max(5, (carBaseWage || 35) + getPersonalRepBonus(save) - getWagePenalty(save));
}

export function getShiftPay(shift = state.shift) {
  if (!shift) {
    return { baseWage: 0, stolenCash: 0, totalPreview: 0 };
  }
  const baseWage = shift.baseWage || 0;
  const stolenCash = shift.stolenCash || 0;
  return {
    baseWage,
    stolenCash,
    totalPreview: baseWage + stolenCash,
  };
}

export function getRepairProgress(shift = state.shift) {
  if (!shift || !Array.isArray(shift.repairs)) {
    return { done: 0, total: 0, allDone: true };
  }
  const total = shift.repairs.length;
  const done = shift.repairs.filter((r) => r.fixed).length;
  return { done, total, allDone: done >= total };
}

export function getRemainingCountByView(shift = state.shift) {
  const counts = {
    front: { steal: 0, repair: 0 },
    wheel: { steal: 0, repair: 0 },
    cabin: { steal: 0, repair: 0 },
  };
  if (!shift) return counts;
  for (const slot of shift.parts) {
    if (slot.removed) continue;
    const def = getPartDef(slot.partId);
    if (def && counts[def.viewZone]) {
      counts[def.viewZone].steal += 1;
    }
  }
  for (const rep of shift.repairs || []) {
    if (rep.fixed) continue;
    const def = getRepairTaskDef(rep.taskId);
    if (def && counts[def.viewZone]) {
      counts[def.viewZone].repair += 1;
    }
  }
  return counts;
}

export function startFromTitle() {
  soundManager.unlock();
  soundManager.playConfirmChime();
  if (state.save.activeChassisId && state.save.ownedChassis.length > 0) {
    startNewShift({ silent: true });
  } else {
    state.screen = 'select_chassis';
    emit();
  }
}

export function selectStarterChassis(chassisId) {
  soundManager.unlock();
  soundManager.playEngineStart();
  const chassis = getChassis(chassisId);
  if (!state.save.ownedChassis.includes(chassis.id)) {
    state.save.ownedChassis.push(chassis.id);
  }
  state.save.activeChassisId = chassis.id;
  if (!state.save.chassisMods[chassis.id]) {
    state.save.chassisMods[chassis.id] = defaultModLoadout();
  }
  persist();
  startNewShift({ silent: true });
}

export function resetAllProgress() {
  soundManager.unlock();
  soundManager.playUiClick();
  soundManager.stopDismantle();
  const keepMuted = state.save.settings.muted;
  state.save = resetSave();
  state.save.settings.muted = keepMuted;
  state.shift = null;
  state.screen = 'title';
  persist();
  showToast('存檔已清空，可以由零再揀戰車！');
}

function recordCodex(partId, { removed = false, crash = false } = {}) {
  const prev = state.save.codex[partId];
  const wasDiscovered = Boolean(prev && (prev.removedCount > 0 || prev.causedCrash));
  const nextRemoved = (prev ? prev.removedCount : 0) + (removed ? 1 : 0);
  const nextCrash = Boolean(prev && prev.causedCrash) || crash;
  const nowDiscovered = nextRemoved > 0 || nextCrash;
  state.save.codex[partId] = {
    removedCount: nextRemoved,
    causedCrash: nextCrash,
    unseen: Boolean(prev && prev.unseen) || (!wasDiscovered && nowDiscovered),
  };
}

function computeGraceBonus() {
  return state.save.activeChassisId === 'convertible' ? 0.25 : 0;
}

function computeRepPenalty(basePenalty) {
  return state.save.activeChassisId === 'sedan'
    ? Math.round(basePenalty * 0.6)
    : basePenalty;
}

export function buyDrillUpgrade() {
  soundManager.unlock();
  const level = state.save.tools.drillLevel || 0;
  const nextTier = getNextDrillTier(level);
  if (!nextTier) {
    showToast('無聲電批已經升到滿級啦！');
    return { ok: false, reason: 'max' };
  }
  const price = getShopPrice(nextTier.price, state.save.activeChassisId);
  if (state.save.cash < price) {
    soundManager.playUiClick();
    showToast(`唔夠現金！仲爭 $${(price - state.save.cash).toLocaleString()}`);
    return { ok: false, reason: 'cash' };
  }
  state.save.cash -= price;
  state.save.tools.drillLevel = nextTier.level;
  soundManager.playModInstall();
  showToast(`已升級「${nextTier.name}」！拆件飛快！`);
  persist();
  emit();
  return { ok: true, level: nextTier.level };
}

export function buyConsumable(itemId) {
  soundManager.unlock();
  const def = SHOP_CONSUMABLES[itemId];
  if (!def) return { ok: false, reason: 'missing' };

  const countKey = itemId === 'lemon_tea' ? 'lemonTeaCount' : 'fakeBadgeCount';
  const cap = itemId === 'lemon_tea' ? getLemonTeaCap(state.save.activeChassisId) : getFakeBadgeCap();
  const current = state.save.tools[countKey] || 0;
  if (current >= cap) {
    soundManager.playUiClick();
    showToast(`已達攜帶上限 (${cap}/${cap})！`);
    return { ok: false, reason: 'cap' };
  }
  const price = getShopPrice(def.price, state.save.activeChassisId);
  if (state.save.cash < price) {
    soundManager.playUiClick();
    showToast(`唔夠現金！仲爭 $${(price - state.save.cash).toLocaleString()}`);
    return { ok: false, reason: 'cash' };
  }
  state.save.cash -= price;
  state.save.tools[countKey] = current + 1;
  soundManager.playPartSuccess(false);
  showToast(`買入「${def.name}」（持有 ${current + 1}/${cap}）`);
  persist();
  emit();
  return { ok: true, count: current + 1 };
}

export function isFrontBadgeStolen(shift = state.shift) {
  if (!shift || !Array.isArray(shift.parts)) return false;
  return shift.parts.some((slot) => {
    if (!slot.removed) return false;
    const def = getPartDef(slot.partId);
    return Boolean(def && def.slotKey === 'front_badge');
  });
}

export function useLemonTea() {
  const shift = state.shift;
  if (!shift || isShiftPaused()) return { ok: false };
  const count = state.save.tools.lemonTeaCount || 0;
  if (count <= 0) {
    soundManager.playUiClick();
    showToast('冇凍檸茶啦！去🛒商店買支先');
    return { ok: false, reason: 'empty' };
  }
  soundManager.unlock();
  state.save.tools.lemonTeaCount = count - 1;
  shift.ai.state = 'away';
  shift.ai.stateTimer = 5.0;
  shift.ai.teaDistractSec = 5.0;
  shift.ai.fakeoutUsed = true;
  shift.ai.bubbleText = '嘩！凍檸茶少甜！我去旁邊嘆返杯先～';
  soundManager.playLemonTea();
  persist();
  emit();
  return { ok: true };
}

export function useFakeBadge() {
  const shift = state.shift;
  if (!shift || isShiftPaused()) return { ok: false };
  if (shift.fakeBadgeApplied) {
    showToast('呢架車已經貼咗山寨車章啦！');
    return { ok: false, reason: 'applied' };
  }
  if (!isFrontBadgeStolen(shift)) {
    showToast('要偷咗車頭章先可以用貼牌筆頂替！');
    return { ok: false, reason: 'no_badge' };
  }
  const count = state.save.tools.fakeBadgeCount || 0;
  if (count <= 0) {
    soundManager.playUiClick();
    showToast('冇山寨貼牌筆啦！去🛒商店補貨');
    return { ok: false, reason: 'empty' };
  }
  soundManager.unlock();
  state.save.tools.fakeBadgeCount = count - 1;
  shift.fakeBadgeApplied = true;
  soundManager.playFakeBadgeStamp();
  persist();
  emit();
  return { ok: true };
}

export function startNewShift({ silent = false } = {}) {
  soundManager.stopDismantle();
  state.overlayModal = null;
  const prestigeLevel = getPrestigeLevel(state.save.reputation, state.save.stats.totalVictims);
  const car = pickCustomerCar(prestigeLevel, state.save.activeChassisId);
  const customer = getCustomerDef(car.defaultCustomer);
  const parts = buildShiftParts(car);
  const repairs = buildShiftRepairs(car);
  const startsWatching = Boolean(customer.startsWatching);

  if (!state.save.seenCars || typeof state.save.seenCars !== 'object') {
    state.save.seenCars = {};
  }
  const prevSeen = state.save.seenCars[car.id] || { seenCount: 0, servicedCount: 0 };
  state.save.seenCars[car.id] = {
    seenCount: (prevSeen.seenCount || 0) + 1,
    servicedCount: prevSeen.servicedCount || 0,
  };
  persist();

  const initialAiState = startsWatching ? 'watching' : 'distracted';
  const initialTimer = startsWatching
    ? randomBetween(customer.watchingRange[0], customer.watchingRange[1])
    : randomBetween(customer.distractedRange[0], customer.distractedRange[1]);
  const initialBubble = startsWatching
    ? pickRandom(customer.watchingBubbles)
    : pickRandom(customer.idleBubbles);

  const rawBaseWage = car.baseWage;
  const personalRep = state.save.personalRep || 0;
  const personalRepBonus = getPersonalRepBonus(state.save);
  const personalRepRank = getPersonalRepRank(personalRep).title;
  const wagePenalty = getWagePenalty(state.save);
  const baseWage = getEffectiveBaseWage(rawBaseWage, state.save);

  state.shift = {
    car,
    customer,
    customerVariant: pickCustomerVariant(customer),
    cameraView: 'front',
    timeLeft: customer.shiftSeconds,
    maxTime: customer.shiftSeconds,
    rawBaseWage,
    personalRep,
    personalRepBonus,
    personalRepRank,
    wagePenalty,
    jobChanges: state.save.stats.jobChanges || 0,
    baseWage,
    stolenCash: 0,
    fakeBadgeApplied: false,
    repairs,
    parts,
    removedPartIds: [],
    ai: {
      state: initialAiState,
      stateTimer: initialTimer,
      teaDistractSec: 0,
      bubbleText: initialBubble,
      fakeoutUsed: false,
    },
    pendingRareQueue: [],
    rareDecisions: [],
    modal: { type: 'job_order' },
    finished: false,
    holdingKind: null,
    holdingSlotIndex: null,
    holdingLugnutIndex: null,
    holdingRepairIndex: null,
    holdingProgress: 0,
  };

  state.screen = 'play';
  if (!silent) {
    soundManager.playUiClick();
  }
  emit();
}

export function beginShiftWork() {
  if (!state.shift || !state.shift.modal || state.shift.modal.type !== 'job_order') return;
  soundManager.unlock();
  soundManager.playUiClick();
  state.shift.modal = null;
  emit();
}

export function isCustomerWatchingNow(shift = state.shift) {
  if (!shift) return false;
  return shift.ai.state === 'watching' || shift.ai.state === 'fakeout_peek';
}

export function isShiftPaused() {
  return !state.shift || Boolean(state.shift.modal) || Boolean(state.overlayModal) || state.shift.finished;
}

export function tickCustomerAi(dtSec) {
  const shift = state.shift;
  if (!shift || shift.modal || state.overlayModal || shift.finished) return { stateChanged: false, cue: null };

  const ai = shift.ai;
  const c = shift.customer;
  if ((ai.teaDistractSec || 0) > 0) {
    ai.teaDistractSec = Math.max(0, ai.teaDistractSec - dtSec);
  }
  const grace = computeGraceBonus();
  ai.stateTimer -= dtSec;
  if (ai.stateTimer > 0) return { stateChanged: false, cue: null };

  let cue = null;

  if (c.id === 'cctv') {
    if (ai.state === 'watching') {
      ai.state = 'away';
      ai.stateTimer = randomBetween(c.awayRange[0], c.awayRange[1]);
      ai.bubbleText = pickRandom(c.awayExcuses);
      ai.fakeoutUsed = false;
    } else if (ai.state === 'away') {
      if (!ai.fakeoutUsed && Math.random() < c.fakeoutChance) {
        ai.fakeoutUsed = true;
        ai.state = 'fakeout_warning';
        ai.stateTimer = c.fakeoutWarningSec + grace;
        ai.bubbleText = pickRandom(c.fakeoutWarningBubbles);
        cue = 'fakeout';
      } else {
        ai.state = 'warning';
        ai.stateTimer = c.warningSec + grace;
        ai.bubbleText = pickRandom(c.warningBubbles);
        cue = 'warning';
      }
    } else if (ai.state === 'fakeout_warning') {
      ai.state = 'fakeout_peek';
      ai.stateTimer = c.fakeoutPeekSec;
      ai.bubbleText = pickRandom(c.fakeoutPeekBubbles);
      cue = 'watching';
    } else if (ai.state === 'fakeout_peek') {
      ai.state = 'away';
      ai.stateTimer = randomBetween(1.4, 2.5);
      ai.bubbleText = '…算啦，我去買支凍飲先。';
    } else if (ai.state === 'warning') {
      ai.state = 'watching';
      ai.stateTimer = randomBetween(c.watchingRange[0], c.watchingRange[1]);
      ai.bubbleText = pickRandom(c.watchingBubbles);
      cue = 'watching';
    }
  } else {
    if (ai.state === 'distracted') {
      ai.state = 'warning';
      ai.stateTimer = c.warningSec + grace;
      ai.bubbleText = pickRandom(c.warningBubbles);
      cue = 'warning';
    } else if (ai.state === 'warning') {
      ai.state = 'watching';
      ai.stateTimer = randomBetween(c.watchingRange[0], c.watchingRange[1]);
      ai.bubbleText = pickRandom(c.watchingBubbles);
      cue = 'watching';
    } else if (ai.state === 'watching') {
      ai.state = 'distracted';
      ai.stateTimer = randomBetween(c.distractedRange[0], c.distractedRange[1]);
      ai.bubbleText = pickRandom(c.idleBubbles);
    }
  }

  return { stateChanged: true, cue };
}

export function completeRepairTask(repairIndex) {
  const shift = state.shift;
  if (!shift || shift.modal || shift.finished) return null;
  const rep = shift.repairs[repairIndex];
  if (!rep || rep.fixed) return null;
  const def = getRepairTaskDef(rep.taskId);
  rep.fixed = true;
  rep.elapsedMs = def ? def.holdMs : 0;
  soundManager.playModInstall();
  persist();
  emit();
  return { def, rep };
}

export function completePartRemoval(slotIndex, lugnutIndex = null) {
  const shift = state.shift;
  if (!shift || shift.modal || shift.finished) return null;
  const slot = shift.parts[slotIndex];
  if (!slot || slot.removed) return null;
  const def = getPartDef(slot.partId);
  if (!def) return null;

  let triggeredCreak = false;

  if (def.hiddenCategory === 'limit_lugnut') {
    const idx = typeof lugnutIndex === 'number' ? lugnutIndex : slot.lugnutsRemoved;
    if (slot.removedLugnutIndices.includes(idx)) return null;
    slot.removedLugnutIndices.push(idx);
    slot.lugnutsRemoved = slot.removedLugnutIndices.length;
    shift.stolenCash += def.price;
    shift.removedPartIds.push(slot.partId);
    recordCodex(slot.partId, { removed: true });
    if (slot.lugnutsRemoved >= def.maxCount) {
      slot.removed = true;
    }
    if (slot.lugnutsRemoved === 2) {
      triggeredCreak = true;
      soundManager.playLimitCreak();
    } else {
      soundManager.playPartSuccess(false);
    }
    persist();
    emit();
    return { def, slot, lugnutIndex: idx, triggeredCreak, earned: def.price };
  }

  slot.removed = true;
  shift.stolenCash += def.price;
  shift.removedPartIds.push(slot.partId);
  recordCodex(slot.partId, { removed: true });

  if (def.hiddenCategory === 'limit_headlight') {
    const removedHeadlights = shift.parts.filter((p) => {
      const pd = getPartDef(p.partId);
      return pd && pd.hiddenCategory === 'limit_headlight' && p.removed;
    }).length;
    if (removedHeadlights === 1) {
      triggeredCreak = true;
      soundManager.playLimitCreak();
    } else {
      soundManager.playPartSuccess(false);
    }
  } else {
    soundManager.playPartSuccess(def.isRare);
  }

  persist();
  emit();
  return { def, slot, lugnutIndex: null, triggeredCreak, earned: def.price };
}

export function triggerCaughtMidShift() {
  const shift = state.shift;
  if (!shift || shift.modal || shift.finished) return;
  soundManager.stopDismantle();
  soundManager.playCaughtBuzzer();

  const forfeited = shift.stolenCash;
  const repPenalty = computeRepPenalty(25);
  const personalRepLoss = computeRepPenalty(10);
  state.save.reputation = Math.max(0, state.save.reputation - repPenalty);
  state.save.personalRep = Math.max(0, (state.save.personalRep || 0) - personalRepLoss);
  state.save.stats.caughtCount += 1;
  persist();

  shift.holdingKind = null;
  shift.holdingSlotIndex = null;
  shift.holdingLugnutIndex = null;
  shift.holdingRepairIndex = null;
  shift.holdingProgress = 0;
  shift.finished = true;
  shift.modal = {
    type: 'caught',
    variant: 'midshift',
    title: '當場斷正！斷到正一正！',
    quote: pickRandom(shift.customer.caughtLines),
    forfeited,
    repPenalty,
    personalRepLoss,
    personalRep: state.save.personalRep,
    personalRepBonus: getPersonalRepBonus(state.save),
  };
  emit();
}

function getCrashKindForPart(partDef) {
  if (!partDef) return 'brakes';
  if (partDef.id === 'wheel_lugnut') return 'wheel';
  if (partDef.hiddenCategory === 'limit_headlight') return 'lights';
  if (partDef.id === 'brake_pads') return 'brakes';
  if (partDef.id === 'airbag') return 'airbag';
  if (partDef.id === 'steering_shaft') return 'steering';
  if (partDef.id === 'seatbelt_buckle') return 'seatbelt';
  return 'brakes';
}

export function resolveHandover({ timedOut = false } = {}) {
  const shift = state.shift;
  if (!shift || shift.modal || shift.finished) return { blocked: false };

  const progress = getRepairProgress(shift);
  if (!progress.allDone) {
    if (!timedOut) {
      soundManager.playUiClick();
      showToast(`仲未整完車（${progress.done}/${progress.total}）！用右下角綠色 🔧 掣維修！`);
      return { blocked: true };
    }
    soundManager.stopDismantle();
    soundManager.playCaughtBuzzer();
    const repPenalty = computeRepPenalty(10);
    const personalRepLoss = computeRepPenalty(5);
    state.save.reputation = Math.max(0, state.save.reputation - repPenalty);
    state.save.personalRep = Math.max(0, (state.save.personalRep || 0) - personalRepLoss);
    persist();
    shift.finished = true;
    shift.modal = {
      type: 'caught',
      variant: 'timeout',
      title: '超時未整完！客走咗佬！',
      quote: `等到頸都長埋，仲未整好（${progress.done}/${progress.total}）！唔整啦，搵第二間！`,
      forfeited: shift.stolenCash,
      repPenalty,
      personalRepLoss,
      personalRep: state.save.personalRep,
      personalRepBonus: getPersonalRepBonus(state.save),
    };
    emit();
    return { blocked: false };
  }

  soundManager.stopDismantle();
  shift.holdingKind = null;
  shift.holdingSlotIndex = null;
  shift.holdingLugnutIndex = null;
  shift.holdingRepairIndex = null;
  shift.holdingProgress = 0;
  shift.finished = true;

  const fatalRemoved = shift.parts.find((p) => {
    const d = getPartDef(p.partId);
    return d && d.hiddenCategory === 'fatal' && p.removed;
  });
  if (fatalRemoved) {
    const d = getPartDef(fatalRemoved.partId);
    triggerCrashGameOver(d, `你偷拆咗「${d.name}」`);
    return { blocked: false };
  }

  const lugnutSlot = shift.parts.find((p) => p.partId === 'wheel_lugnut');
  if (lugnutSlot && lugnutSlot.lugnutsRemoved >= 3) {
    const d = getPartDef('wheel_lugnut');
    triggerCrashGameOver(d, `前轆俾你拆走咗 ${lugnutSlot.lugnutsRemoved} 粒螺絲`);
    return { blocked: false };
  }

  const headlightsRemoved = shift.parts.filter((p) => {
    const d = getPartDef(p.partId);
    return d && d.hiddenCategory === 'limit_headlight' && p.removed;
  }).length;
  if (headlightsRemoved >= 2) {
    const d = getPartDef('headlight_left');
    triggerCrashGameOver(d, '左右兩盞車頭大燈俾你拆晒');
    return { blocked: false };
  }

  const spotBase = shift.customer.obviousSpotChance || 0;
  const spotChance =
    state.save.activeChassisId === 'sport_sedan' ? Math.max(0.15, spotBase - 0.35) : spotBase;

  if (spotChance > 0) {
    const obviousRemoved = shift.parts.filter((p) => {
      const d = getPartDef(p.partId);
      return d && d.isObvious && p.removed;
    });
    for (const slot of obviousRemoved) {
      const d = getPartDef(slot.partId);
      const effectiveChance =
        d && d.slotKey === 'front_badge' && shift.fakeBadgeApplied
          ? spotChance * 0.12
          : spotChance;
      if (Math.random() < effectiveChance) {
        soundManager.playCaughtBuzzer();
        const forfeited = shift.stolenCash;
        const repPenalty = computeRepPenalty(20);
        const personalRepLoss = computeRepPenalty(10);
        state.save.reputation = Math.max(0, state.save.reputation - repPenalty);
        state.save.personalRep = Math.max(0, (state.save.personalRep || 0) - personalRepLoss);
        state.save.stats.caughtCount += 1;
        persist();
        const template =
          (shift.customer.handoverCaughtLines && pickRandom(shift.customer.handoverCaughtLines)) ||
          '等陣！我個「{part}」去咗邊呀？';
        shift.modal = {
          type: 'caught',
          variant: 'handover',
          title: '交車俾客睇穿咗！',
          quote: template.replace('{part}', d.name),
          forfeited,
          repPenalty,
          personalRepLoss,
          personalRep: state.save.personalRep,
          personalRepBonus: getPersonalRepBonus(state.save),
        };
        emit();
        return { blocked: false };
      }
    }
  }

  const rareRemoved = shift.parts
    .filter((p) => {
      const d = getPartDef(p.partId);
      return d && d.isRare && p.removed;
    })
    .map((p) => getPartDef(p.partId));

  if (rareRemoved.length > 0) {
    shift.pendingRareQueue = rareRemoved;
    shift.rareDecisions = [];
    shift.modal = {
      type: 'rare_choice',
      part: rareRemoved[0],
    };
    soundManager.playUiClick();
    emit();
    return { blocked: false };
  }

  finalizeSafeReview();
  return { blocked: false };
}

export function decideRarePart(choice) {
  const shift = state.shift;
  if (!shift || !shift.modal || shift.modal.type !== 'rare_choice') return;
  soundManager.unlock();
  const part = shift.modal.part;

  if (choice === 'keep') {
    soundManager.playModInstall();
    shift.stolenCash = Math.max(0, shift.stolenCash - part.price);
    if (!state.save.inventoryRareParts.includes(part.id)) {
      state.save.inventoryRareParts.push(part.id);
    }
    if (part.unlocksMod && part.unlocksMod.category && part.unlocksMod.id) {
      const { category, id } = part.unlocksMod;
      if (!Array.isArray(state.save.unlockedMods[category])) {
        state.save.unlockedMods[category] = ['stock'];
      }
      if (!state.save.unlockedMods[category].includes(id)) {
        state.save.unlockedMods[category].push(id);
        showToast(`已解鎖車庫改裝件：「${part.name}」！`);
      }
    }
    shift.rareDecisions.push({ part, choice: 'keep' });
  } else {
    soundManager.playPartSuccess(true);
    shift.rareDecisions.push({ part, choice: 'sell' });
  }

  shift.pendingRareQueue.shift();
  if (shift.pendingRareQueue.length > 0) {
    shift.modal = {
      type: 'rare_choice',
      part: shift.pendingRareQueue[0],
    };
    emit();
    return;
  }

  finalizeSafeReview();
}

function finalizeSafeReview() {
  const shift = state.shift;
  const { baseWage, stolenCash } = getShiftPay(shift);
  const isVan = state.save.activeChassisId === 'van';
  const bonusEarnings = isVan && stolenCash > 0 ? Math.round(stolenCash * 0.1) : 0;
  const finalDelta = baseWage + stolenCash + bonusEarnings;

  const uniqueRemoved = [...new Set(shift.removedPartIds)];
  const repGain = Math.max(
    10,
    uniqueRemoved.length * 10 + shift.car.level * 12 + (stolenCash > 0 ? 15 : 0),
  );
  const prevPersonalBonus = getPersonalRepBonus(state.save);
  const personalRepGain = 8 + shift.car.level * 2 + (stolenCash === 0 ? 6 : 0);

  const prevLevel = getPrestigeLevel(state.save.reputation, state.save.stats.totalVictims);
  state.save.cash += finalDelta;
  state.save.reputation += repGain;
  state.save.personalRep = (state.save.personalRep || 0) + personalRepGain;
  const newPersonalBonus = getPersonalRepBonus(state.save);
  const raiseGained = Math.max(0, newPersonalBonus - prevPersonalBonus);
  const personalRepRank = getPersonalRepRank(state.save.personalRep).title;
  state.save.onboardingDone = true;
  state.save.stats.totalVictims += 1;
  state.save.stats.totalEarned += finalDelta;
  if (finalDelta > state.save.stats.bestShiftEarnings) {
    state.save.stats.bestShiftEarnings = finalDelta;
  }
  if (!state.save.seenCars || typeof state.save.seenCars !== 'object') {
    state.save.seenCars = {};
  }
  const prevSeen = state.save.seenCars[shift.car.id] || { seenCount: 1, servicedCount: 0 };
  state.save.seenCars[shift.car.id] = {
    seenCount: Math.max(1, prevSeen.seenCount || 1),
    servicedCount: (prevSeen.servicedCount || 0) + 1,
  };
  const newLevel = getPrestigeLevel(state.save.reputation, state.save.stats.totalVictims);
  persist();

  let reviewText = '';
  let stars = 4;
  if (stolenCash === 0) {
    stars = 5;
    reviewText = `師傅好老實一粒螺絲都唔偷，不過靠嗰 $${baseWage} 基本人工，儲到下世紀先夠錢改車呀！`;
  } else if (shift.fakeBadgeApplied && (shift.customer.id === 'uncle' || Math.random() < 0.55)) {
    stars = shift.customer.id === 'uncle' ? 5 : 4;
    reviewText = pickRandom(FAKE_BADGE_REVIEWS);
  } else {
    const withLines = uniqueRemoved
      .map((id) => getPartDef(id))
      .filter((d) => d && d.reviewLines && d.reviewLines.length > 0);
    if (withLines.length > 0) {
      const pickedPart = pickRandom(withLines);
      reviewText = pickRandom(pickedPart.reviewLines);
      stars = pickedPart.isRare ? 3 : 4;
    } else {
      const g = pickRandom(GENERIC_REVIEWS);
      reviewText = g.text;
      stars = g.stars;
    }
  }

  soundManager.playPartSuccess(finalDelta >= 500);

  shift.modal = {
    type: 'review',
    reviewerName: shift.customer.reviewerName,
    stars,
    reviewText,
    removedCount: shift.removedPartIds.length,
    baseWage,
    stolenCash,
    bonusEarnings,
    finalDelta,
    repGain,
    personalRep: state.save.personalRep,
    personalRepGain,
    personalRepBonus: newPersonalBonus,
    raiseGained,
    personalRepRank,
    leveledUp: newLevel > prevLevel,
    newLevel,
    rareDecisions: shift.rareDecisions,
  };
  emit();
}

function triggerCrashGameOver(partDef, reasonText) {
  soundManager.playCrashGameOver();
  recordCodex(partDef.id, { crash: true });
  state.save.stats.totalCrashes += 1;

  const car = state.shift && state.shift.car;
  const fineAmount = Math.max(180, ((car && car.level) || 1) * 180);
  const finePaid = Math.min(state.save.cash || 0, fineAmount);
  state.save.cash = Math.max(0, (state.save.cash || 0) - finePaid);
  state.save.stats.jobChanges = (state.save.stats.jobChanges || 0) + 1;
  const personalRepLoss = 20;
  state.save.personalRep = Math.max(0, (state.save.personalRep || 0) - personalRepLoss);
  const jobChanges = state.save.stats.jobChanges;
  const wagePenalty = getWagePenalty(state.save);
  persist();

  state.shift.modal = {
    type: 'gameover',
    crashKind: getCrashKindForPart(partDef),
    headline: partDef.crashHeadline || '【突發】黑心車房出大事，車主直衝花槽！',
    body: partDef.crashBody || '警方已圍封現場，網民瘋傳呢單離譜維修事故。',
    reasonText,
    partName: partDef.name,
    fineAmount,
    finePaid,
    jobChanges,
    wagePenalty,
    personalRepLoss,
    personalRep: state.save.personalRep,
    personalRepBonus: getPersonalRepBonus(state.save),
  };
  emit();
}
