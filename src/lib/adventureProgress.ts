import type { ZooDifficulty, ZooHabitatId } from '../game/zooEngine';
import type { ZooAnimalKind } from '../game/zooSprites';

export type TacticalToolId = 'radar' | 'whistle' | 'spyglass';

export interface TacticalToolSpec {
  id: TacticalToolId;
  name: string;
  description: string;
  icon: string;
  unlockStageNumber: number;
}

export interface CampaignStage {
  id: string;
  number: number;
  title: string;
  regionLabel: string;
  biome: ZooHabitatId;
  difficulty: ZooDifficulty;
  winsNeeded: number; // 1 = single round, 2 = best of 3, 3 = best of 5
  isBoss: boolean;
  threeStarMaxSec: number;
  systemPaceMultiplier: number;
  description: string;
  rewardAnimals: readonly ZooAnimalKind[];
  unlocksTool?: TacticalToolId;
  mapX: number; // SVG 0..1000
  mapY: number; // SVG 0..420
}

export interface AnimalGuideEntry {
  kind: ZooAnimalKind;
  name: string;
  biome: ZooHabitatId;
  biomeLabel: string;
  fact: string;
  unlockStageNumber: number;
}

export interface LeagueTier {
  id: string;
  name: string;
  minTrophies: number;
  icon: string;
  paceBonus: number;
}

export interface StageRecord {
  stars: 0 | 1 | 2 | 3;
  bestTimeMs: number | null;
  attempts: number;
  wins: number;
}

export interface PlayerAdventureProgress {
  stageRecords: Record<string, StageRecord>;
  unlockedAnimals: ZooAnimalKind[];
  trophies: number;
  rankedWins: number;
  rankedLosses: number;
  winStreak: number;
  bestStreak: number;
  soundEnabled: boolean;
}

export const TACTICAL_TOOLS: readonly TacticalToolSpec[] = [
  {
    id: 'radar',
    name: 'Radar',
    description: 'Élimine 4 cases vides d’un coup sur la carte.',
    icon: 'radar',
    unlockStageNumber: 1,
  },
  {
    id: 'whistle',
    name: 'Sifflet',
    description: 'Immobilise le gardien pendant 2,5 secondes.',
    icon: 'notifications_active',
    unlockStageNumber: 3,
  },
  {
    id: 'spyglass',
    name: 'Longue-vue',
    description: 'Zoome directement sur l’habitat actuel du gardien.',
    icon: 'explore',
    unlockStageNumber: 5,
  },
];

export const CAMPAIGN_STAGES: readonly CampaignStage[] = [
  {
    id: 'stage-1',
    number: 1,
    title: 'Clairière d’entrée',
    regionLabel: 'Savane dorée',
    biome: 'savanna',
    difficulty: 'easy',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 11,
    systemPaceMultiplier: 1.2,
    description: 'Première patrouille dans les allées du zoo. Repérez le gardien avant le Système.',
    rewardAnimals: ['tortoise'],
    mapX: 84,
    mapY: 318,
  },
  {
    id: 'stage-2',
    number: 2,
    title: 'Piste de la Savane',
    regionLabel: 'Savane dorée',
    biome: 'savanna',
    difficulty: 'easy',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 10,
    systemPaceMultiplier: 1.12,
    description: 'Les visiteurs se mêlent aux troupeaux de zèbres. Gardez l’œil vif.',
    rewardAnimals: ['zebra', 'giraffe'],
    mapX: 176,
    mapY: 224,
  },
  {
    id: 'stage-3',
    number: 3,
    title: 'Rochers du Kopje',
    regionLabel: 'Bastion Savane',
    biome: 'savanna',
    difficulty: 'medium',
    winsNeeded: 2,
    isBoss: true,
    threeStarMaxSec: 9.5,
    systemPaceMultiplier: 1.05,
    description: 'Duel en 2 manches gagnantes. Débloque le Sifflet pour figer le gardien.',
    rewardAnimals: ['lion'],
    unlocksTool: 'whistle',
    mapX: 274,
    mapY: 132,
  },
  {
    id: 'stage-4',
    number: 4,
    title: 'Lisière de Bambou',
    regionLabel: 'Jungle luxuriante',
    biome: 'jungle',
    difficulty: 'medium',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 9,
    systemPaceMultiplier: 1.0,
    description: 'Le feuillage dense cache les passages entre les cases. Utilisez vos outils.',
    rewardAnimals: ['monkey', 'macaw'],
    mapX: 368,
    mapY: 256,
  },
  {
    id: 'stage-5',
    number: 5,
    title: 'Temple de la Jungle',
    regionLabel: 'Bastion Jungle',
    biome: 'jungle',
    difficulty: 'medium',
    winsNeeded: 2,
    isBoss: true,
    threeStarMaxSec: 8.5,
    systemPaceMultiplier: 0.96,
    description: 'Duel en 2 manches gagnantes au cœur des bambous. Débloque la Longue-vue.',
    rewardAnimals: ['panda', 'tiger'],
    unlocksTool: 'spyglass',
    mapX: 468,
    mapY: 144,
  },
  {
    id: 'stage-6',
    number: 6,
    title: 'Anse des Manchots',
    regionLabel: 'Banquise polaire',
    biome: 'polar',
    difficulty: 'medium',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 8,
    systemPaceMultiplier: 0.92,
    description: 'Arches de glace et reflets blancs trompent le regard pendant la course.',
    rewardAnimals: ['penguin', 'seal'],
    mapX: 564,
    mapY: 286,
  },
  {
    id: 'stage-7',
    number: 7,
    title: 'Banquise Sauvage',
    regionLabel: 'Bastion Polaire',
    biome: 'polar',
    difficulty: 'hard',
    winsNeeded: 2,
    isBoss: true,
    threeStarMaxSec: 8,
    systemPaceMultiplier: 0.9,
    description: 'Foule dense et sosies sur la glace. 2 manches gagnantes pour percer le froid.',
    rewardAnimals: ['polar_bear'],
    mapX: 658,
    mapY: 170,
  },
  {
    id: 'stage-8',
    number: 8,
    title: 'Rives du Lagon',
    regionLabel: 'Lagon tropical',
    biome: 'lagoon',
    difficulty: 'hard',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 7.5,
    systemPaceMultiplier: 0.88,
    description: 'Le Système accélère son scan le long des bassins de flamants roses.',
    rewardAnimals: ['flamingo'],
    mapX: 748,
    mapY: 298,
  },
  {
    id: 'stage-9',
    number: 9,
    title: 'Marais des Géants',
    regionLabel: 'Lagon tropical',
    biome: 'lagoon',
    difficulty: 'hard',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 7,
    systemPaceMultiplier: 0.84,
    description: 'Dernière ligne droite avant la Réserve. Zéro marge d’erreur permise.',
    rewardAnimals: ['hippo', 'elephant'],
    mapX: 834,
    mapY: 204,
  },
  {
    id: 'stage-10',
    number: 10,
    title: 'La Réserve Secrète',
    regionLabel: 'Citadelle finale',
    biome: 'lagoon',
    difficulty: 'hard',
    winsNeeded: 3,
    isBoss: true,
    threeStarMaxSec: 6.8,
    systemPaceMultiplier: 0.8,
    description: 'Le défi ultime en 3 manches gagnantes contre le Système à pleine puissance.',
    rewardAnimals: [],
    mapX: 918,
    mapY: 112,
  },
];

export const ANIMAL_GUIDE: readonly AnimalGuideEntry[] = [
  {
    kind: 'tortoise',
    name: 'Tortue géante',
    biome: 'lagoon',
    biomeLabel: 'Lagon',
    fact: 'Toujours calme près des berges ensoleillées, même quand le gardien court partout.',
    unlockStageNumber: 1,
  },
  {
    kind: 'zebra',
    name: 'Zèbre des plaines',
    biome: 'savanna',
    biomeLabel: 'Savane',
    fact: 'Ses rayures créent un camouflage optique redoutable au milieu de la foule.',
    unlockStageNumber: 2,
  },
  {
    kind: 'giraffe',
    name: 'Girafe réticulée',
    biome: 'savanna',
    biomeLabel: 'Savane',
    fact: 'Son long cou dépasse souvent au-dessus des clôtures et des visiteurs.',
    unlockStageNumber: 2,
  },
  {
    kind: 'lion',
    name: 'Lion d’Afrique',
    biome: 'savanna',
    biomeLabel: 'Savane',
    fact: 'Roi des rochers kopje, il veille sur la zone nord-ouest du parc.',
    unlockStageNumber: 3,
  },
  {
    kind: 'monkey',
    name: 'Singe malicieux',
    biome: 'jungle',
    biomeLabel: 'Jungle',
    fact: 'Il sautille sans arrêt au pied des massifs de bambou.',
    unlockStageNumber: 4,
  },
  {
    kind: 'macaw',
    name: 'Ara écarlate',
    biome: 'jungle',
    biomeLabel: 'Jungle',
    fact: 'Ses plumes vives attirent le regard loin du véritable gilet vert du gardien.',
    unlockStageNumber: 4,
  },
  {
    kind: 'panda',
    name: 'Panda géant',
    biome: 'jungle',
    biomeLabel: 'Jungle',
    fact: 'Amateur de pousses de bambou fraîches livrées par le gardien.',
    unlockStageNumber: 5,
  },
  {
    kind: 'tiger',
    name: 'Tigre du Bengale',
    biome: 'jungle',
    biomeLabel: 'Jungle',
    fact: 'Furtif entre les herbes hautes et les enclos en bois.',
    unlockStageNumber: 5,
  },
  {
    kind: 'penguin',
    name: 'Manchot empereur',
    biome: 'polar',
    biomeLabel: 'Polaire',
    fact: 'Dandine en groupe autour du bassin glacé.',
    unlockStageNumber: 6,
  },
  {
    kind: 'seal',
    name: 'Phoque gris',
    biome: 'polar',
    biomeLabel: 'Polaire',
    fact: 'Adore se prélasser juste au bord de la banquise turquoise.',
    unlockStageNumber: 6,
  },
  {
    kind: 'polar_bear',
    name: 'Ours polaire',
    biome: 'polar',
    biomeLabel: 'Polaire',
    fact: 'Gardien silencieux des arches de glace du secteur sud-ouest.',
    unlockStageNumber: 7,
  },
  {
    kind: 'flamingo',
    name: 'Flamant rose',
    biome: 'lagoon',
    biomeLabel: 'Lagon',
    fact: 'Forme des nuées roses autour des nénuphars du lagon.',
    unlockStageNumber: 8,
  },
  {
    kind: 'hippo',
    name: 'Hippopotame',
    biome: 'lagoon',
    biomeLabel: 'Lagon',
    fact: 'Massif et paisible sur les bancs de sable chaud.',
    unlockStageNumber: 9,
  },
  {
    kind: 'elephant',
    name: 'Éléphant de savane',
    biome: 'savanna',
    biomeLabel: 'Savane',
    fact: 'Le plus imposant pensionnaire du parc, parfois capable de masquer un passant.',
    unlockStageNumber: 9,
  },
];

export const LEAGUE_TIERS: readonly LeagueTier[] = [
  { id: 'bronze', name: 'Éclaireur Bronze', minTrophies: 0, icon: 'shield', paceBonus: 1.08 },
  { id: 'silver', name: 'Pisteur Argent', minTrophies: 100, icon: 'military_tech', paceBonus: 1.0 },
  { id: 'gold', name: 'Guetteur Or', minTrophies: 250, icon: 'workspace_premium', paceBonus: 0.94 },
  { id: 'crystal', name: 'Chasseur Cristal', minTrophies: 450, icon: 'diamond', paceBonus: 0.88 },
  { id: 'elite', name: 'Gardien Élite', minTrophies: 700, icon: 'stars', paceBonus: 0.82 },
  { id: 'master', name: 'Maître de la Réserve', minTrophies: 1000, icon: 'emoji_events', paceBonus: 0.76 },
];

const STORAGE_KEY = 'zoo_adventure_progress_v1';

export function createDefaultAdventureProgress(): PlayerAdventureProgress {
  return {
    stageRecords: {},
    unlockedAnimals: [],
    trophies: 0,
    rankedWins: 0,
    rankedLosses: 0,
    winStreak: 0,
    bestStreak: 0,
    soundEnabled: true,
  };
}

export function loadAdventureProgress(): PlayerAdventureProgress {
  if (typeof window === 'undefined') {
    return createDefaultAdventureProgress();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultAdventureProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerAdventureProgress>;
    return {
      stageRecords: parsed.stageRecords && typeof parsed.stageRecords === 'object' ? parsed.stageRecords : {},
      unlockedAnimals: Array.isArray(parsed.unlockedAnimals) ? parsed.unlockedAnimals : [],
      trophies: typeof parsed.trophies === 'number' && parsed.trophies >= 0 ? Math.round(parsed.trophies) : 0,
      rankedWins: typeof parsed.rankedWins === 'number' ? Math.max(0, Math.round(parsed.rankedWins)) : 0,
      rankedLosses: typeof parsed.rankedLosses === 'number' ? Math.max(0, Math.round(parsed.rankedLosses)) : 0,
      winStreak: typeof parsed.winStreak === 'number' ? Math.max(0, Math.round(parsed.winStreak)) : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? Math.max(0, Math.round(parsed.bestStreak)) : 0,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    };
  } catch {
    return createDefaultAdventureProgress();
  }
}

export function saveAdventureProgress(progress: PlayerAdventureProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function isStageUnlocked(progress: PlayerAdventureProgress, stageNumber: number): boolean {
  if (stageNumber <= 1) return true;
  const prevStage = CAMPAIGN_STAGES.find((s) => s.number === stageNumber - 1);
  if (!prevStage) return false;
  const rec = progress.stageRecords[prevStage.id];
  return Boolean(rec && rec.stars >= 1);
}

export function getHighestUnlockedStageNumber(progress: PlayerAdventureProgress): number {
  let highest = 1;
  for (const stage of CAMPAIGN_STAGES) {
    if (isStageUnlocked(progress, stage.number)) {
      highest = Math.max(highest, stage.number);
    }
  }
  return highest;
}

export function isToolUnlocked(progress: PlayerAdventureProgress, toolId: TacticalToolId): boolean {
  const spec = TACTICAL_TOOLS.find((t) => t.id === toolId);
  if (!spec) return false;
  if (spec.unlockStageNumber <= 1) return true;
  const reqStage = CAMPAIGN_STAGES.find((s) => s.number === spec.unlockStageNumber);
  if (!reqStage) return false;
  const rec = progress.stageRecords[reqStage.id];
  return Boolean(rec && rec.stars >= 1);
}

export function getTotalCampaignStars(progress: PlayerAdventureProgress): number {
  return CAMPAIGN_STAGES.reduce((acc, stage) => {
    const stars = progress.stageRecords[stage.id]?.stars ?? 0;
    return acc + stars;
  }, 0);
}

export function getLeagueForTrophies(trophies: number): LeagueTier {
  let current = LEAGUE_TIERS[0];
  for (const tier of LEAGUE_TIERS) {
    if (trophies >= tier.minTrophies) {
      current = tier;
    }
  }
  return current;
}

export function getNextLeagueTier(trophies: number): LeagueTier | null {
  for (const tier of LEAGUE_TIERS) {
    if (trophies < tier.minTrophies) {
      return tier;
    }
  }
  return null;
}

export function computeCampaignStars(
  stage: CampaignStage,
  won: boolean,
  totalMisses: number,
  bestTimeMs: number | null,
): 0 | 1 | 2 | 3 {
  if (!won) return 0;
  if (totalMisses > 0) return 1;
  if (bestTimeMs !== null && bestTimeMs <= stage.threeStarMaxSec * 1000) {
    return 3;
  }
  return 2;
}

export function applyCampaignStageOutcome(
  prev: PlayerAdventureProgress,
  stage: CampaignStage,
  won: boolean,
  totalMisses: number,
  bestTimeMs: number | null,
): {
  next: PlayerAdventureProgress;
  earnedStars: 0 | 1 | 2 | 3;
  newlyUnlockedAnimals: ZooAnimalKind[];
  newlyUnlockedTool: TacticalToolId | null;
} {
  const earnedStars = computeCampaignStars(stage, won, totalMisses, bestTimeMs);
  const existing = prev.stageRecords[stage.id] ?? {
    stars: 0,
    bestTimeMs: null,
    attempts: 0,
    wins: 0,
  };

  const nextBestTime =
    bestTimeMs !== null
      ? existing.bestTimeMs !== null
        ? Math.min(existing.bestTimeMs, bestTimeMs)
        : bestTimeMs
      : existing.bestTimeMs;

  const updatedRecord: StageRecord = {
    stars: Math.max(existing.stars, earnedStars) as 0 | 1 | 2 | 3,
    bestTimeMs: nextBestTime,
    attempts: existing.attempts + 1,
    wins: existing.wins + (won ? 1 : 0),
  };

  const nextAnimals = new Set<ZooAnimalKind>(prev.unlockedAnimals);
  const newlyUnlockedAnimals: ZooAnimalKind[] = [];
  if (won) {
    for (const animal of stage.rewardAnimals) {
      if (!nextAnimals.has(animal)) {
        nextAnimals.add(animal);
        newlyUnlockedAnimals.push(animal);
      }
    }
  }

  const hadToolBefore = stage.unlocksTool ? isToolUnlocked(prev, stage.unlocksTool) : true;
  const newlyUnlockedTool =
    won && stage.unlocksTool && !hadToolBefore ? stage.unlocksTool : null;

  const next: PlayerAdventureProgress = {
    ...prev,
    stageRecords: {
      ...prev.stageRecords,
      [stage.id]: updatedRecord,
    },
    unlockedAnimals: Array.from(nextAnimals),
  };

  saveAdventureProgress(next);
  return {
    next,
    earnedStars,
    newlyUnlockedAnimals,
    newlyUnlockedTool,
  };
}

export function applyRankedDuelOutcome(
  prev: PlayerAdventureProgress,
  won: boolean,
  elapsedMs: number | null,
  misses: number,
): {
  next: PlayerAdventureProgress;
  trophyDelta: number;
} {
  let trophyDelta = 0;
  if (won) {
    const speedBonus = elapsedMs !== null && elapsedMs < 6000 ? 6 : elapsedMs !== null && elapsedMs < 9000 ? 3 : 0;
    const accuracyBonus = misses === 0 ? 4 : 0;
    trophyDelta = 24 + speedBonus + accuracyBonus + Math.min(8, prev.winStreak * 2);
  } else {
    trophyDelta = prev.trophies > 0 ? -Math.min(prev.trophies, 12) : 0;
  }

  const nextStreak = won ? prev.winStreak + 1 : 0;
  const next: PlayerAdventureProgress = {
    ...prev,
    trophies: Math.max(0, prev.trophies + trophyDelta),
    rankedWins: prev.rankedWins + (won ? 1 : 0),
    rankedLosses: prev.rankedLosses + (won ? 0 : 1),
    winStreak: nextStreak,
    bestStreak: Math.max(prev.bestStreak, nextStreak),
  };
  saveAdventureProgress(next);
  return { next, trophyDelta };
}
