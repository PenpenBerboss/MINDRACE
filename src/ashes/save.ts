import type { SaveData } from './types';

const SAVE_KEY = 'ashes_of_the_oath_save_v1';

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    level: 1,
    xp: 0,
    coins: 40,
    apples: 3,
    relics: 0,
    oathAffinity: 0,
    unlockedLevels: ['fl-1'],
    levelRecords: {},
    ownedEquipment: ['sword_iron', 'armor_traveler', 'acc_none', 'skin_classic'],
    equippedWeapon: 'sword_iron',
    equippedArmor: 'armor_traveler',
    equippedAccessory: 'acc_none',
    equippedSkin: 'skin_classic',
    weaponUpgradeLevels: { sword_iron: 1 },
    completedDialogues: [],
    enemiesDefeatedTotal: 0,
    bossesDefeated: [],
    unlockedEndings: [],
    chestsOpenedTotal: 0,
    secretsFoundTotal: 0,
    maxComboBest: 0,
    unlockedAchievements: [],
    dailyChallengeDate: getTodayKey(),
    dailyChallengeDone: false,
    weeklyBossDone: false,
    premiumPassPreview: false,
    audioEnabled: true,
    musicVolume: 0.45,
    sfxVolume: 0.7,
  };
}

export function loadSave(): SaveData {
  if (typeof window === 'undefined') return createDefaultSave();
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    const today = getTodayKey();
    const isSameDay = parsed.dailyChallengeDate === today;
    return {
      ...defaults,
      ...parsed,
      version: 1,
      unlockedLevels:
        Array.isArray(parsed.unlockedLevels) && parsed.unlockedLevels.length > 0
          ? parsed.unlockedLevels
          : defaults.unlockedLevels,
      ownedEquipment:
        Array.isArray(parsed.ownedEquipment) && parsed.ownedEquipment.length > 0
          ? parsed.ownedEquipment
          : defaults.ownedEquipment,
      levelRecords:
        parsed.levelRecords && typeof parsed.levelRecords === 'object' ? parsed.levelRecords : {},
      weaponUpgradeLevels:
        parsed.weaponUpgradeLevels && typeof parsed.weaponUpgradeLevels === 'object'
          ? parsed.weaponUpgradeLevels
          : defaults.weaponUpgradeLevels,
      completedDialogues: Array.isArray(parsed.completedDialogues) ? parsed.completedDialogues : [],
      bossesDefeated: Array.isArray(parsed.bossesDefeated) ? parsed.bossesDefeated : [],
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
      maxComboBest: typeof parsed.maxComboBest === 'number' ? parsed.maxComboBest : 0,
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements)
        ? parsed.unlockedAchievements
        : [],
      dailyChallengeDate: today,
      dailyChallengeDone: isSameDay ? Boolean(parsed.dailyChallengeDone) : false,
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: SaveData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export function xpNeededForLevel(level: number): number {
  return Math.round(90 + (level - 1) * 65 + Math.pow(Math.max(0, level - 1), 1.35) * 25);
}

export function addXpToSave(save: SaveData, amount: number): { next: SaveData; leveledUp: boolean } {
  let xp = save.xp + amount;
  let level = save.level;
  let leveledUp = false;
  while (xp >= xpNeededForLevel(level) && level < 50) {
    xp -= xpNeededForLevel(level);
    level += 1;
    leveledUp = true;
  }
  const next: SaveData = { ...save, level, xp };
  return { next, leveledUp };
}
