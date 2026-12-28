import type { ZooDifficulty, ZooHabitatId } from '../game/zooEngine';
import type { ZooAnimalKind, ZookeeperDisguise } from '../game/zooSprites';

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
  chapter: 1 | 2;
  worldTheme: 'zoo' | 'city';
  title: string;
  regionLabel: string;
  biome: ZooHabitatId;
  difficulty: ZooDifficulty;
  winsNeeded: number; // 1 = single round, 2 = best of 3, 3 = best of 5
  isBoss: boolean;
  threeStarMaxSec: number;
  systemPaceMultiplier: number;
  zookeeperSpeedMultiplier: number;
  disguise: ZookeeperDisguise;
  disguiseLabel: string;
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

export type DailyQuestId = 'win_2' | 'flawless_1' | 'use_tool_2' | 'fast_find_1' | 'zen_find_1';

export interface DailyQuestState {
  id: DailyQuestId;
  title: string;
  target: number;
  progress: number;
  rewardCoins: number;
  claimed: boolean;
  icon: string;
}

export interface ChestReward {
  kind: 'standard' | 'boss' | 'streak';
  coins: number;
  bonusTitle?: string | null;
  bonusLabel?: string | null;
}

export type SurrealModeId =
  | 'paradox'
  | 'dream'
  | 'contagion'
  | 'chrono'
  | 'tribunal'
  | 'infinite_zoom';

export interface PlayerAdventureProgress {
  stageRecords: Record<string, StageRecord>;
  unlockedAnimals: ZooAnimalKind[];
  trophies: number;
  rankedWins: number;
  rankedLosses: number;
  winStreak: number;
  bestStreak: number;
  soundEnabled: boolean;
  lastRevealedStage: number;
  hasSeenOpeningCinematic: boolean;
  seenRegionIntros: ZooHabitatId[];
  // Retention & progression economy (Clash-of-Clans-inspired loop)
  coins: number;
  totalWins: number;
  toolLevels: Record<TacticalToolId, number>; // 1..5
  chestWinsProgress: number; // 0..3
  pendingChests: ('standard' | 'boss' | 'streak')[];
  dailyStreak: number; // consecutive days claimed
  lastStreakClaimDate: string | null; // YYYY-MM-DD
  dailyQuestsDate: string | null; // YYYY-MM-DD
  dailyQuests: DailyQuestState[];
  dailyChallengeDate: string | null; // YYYY-MM-DD
  dailyChallengeBestMs: number | null;
  zenFindsTotal: number;
  unlockedTitles: string[];
  activeTitle: string;
  // Surreal Lab progress
  surrealWins: number;
  infiniteZoomBestDepth: number;
  surrealModesPlayed: SurrealModeId[];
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
    chapter: 1,
    worldTheme: 'zoo',
    title: 'Clairière d’entrée',
    regionLabel: 'Savane dorée',
    biome: 'savanna',
    difficulty: 'easy',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 11,
    systemPaceMultiplier: 1.25,
    zookeeperSpeedMultiplier: 1.0,
    disguise: 'classic',
    disguiseLabel: 'Tenue de gardien',
    description: 'Première patrouille dans les allées du zoo. Repérez le gardien avant le Système.',
    rewardAnimals: ['tortoise'],
    mapX: 84,
    mapY: 318,
  },
  {
    id: 'stage-2',
    number: 2,
    chapter: 1,
    worldTheme: 'zoo',
    title: 'Piste de la Savane',
    regionLabel: 'Savane dorée',
    biome: 'savanna',
    difficulty: 'easy',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 10,
    systemPaceMultiplier: 1.15,
    zookeeperSpeedMultiplier: 1.05,
    disguise: 'classic',
    disguiseLabel: 'Tenue de gardien',
    description: 'Les visiteurs se mêlent aux troupeaux de zèbres. Gardez l’œil ouvert sur les 16 secteurs.',
    rewardAnimals: ['zebra', 'giraffe'],
    mapX: 176,
    mapY: 224,
  },
  {
    id: 'stage-3',
    number: 3,
    chapter: 1,
    worldTheme: 'zoo',
    title: 'Rochers du Kopje',
    regionLabel: 'Bastion Savane',
    biome: 'savanna',
    difficulty: 'medium',
    winsNeeded: 2,
    isBoss: true,
    threeStarMaxSec: 9.5,
    systemPaceMultiplier: 1.08,
    zookeeperSpeedMultiplier: 1.1,
    disguise: 'explorer',
    disguiseLabel: 'Camouflage savane',
    description: 'En uniforme kaki discret, le gardien traverse toutes les zones au même rythme que la foule. Débloque le Sifflet.',
    rewardAnimals: ['lion'],
    unlocksTool: 'whistle',
    mapX: 274,
    mapY: 132,
  },
  {
    id: 'stage-4',
    number: 4,
    chapter: 1,
    worldTheme: 'zoo',
    title: 'Lisière de Bambou',
    regionLabel: 'Jungle luxuriante',
    biome: 'jungle',
    difficulty: 'medium',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 9,
    systemPaceMultiplier: 1.02,
    zookeeperSpeedMultiplier: 1.15,
    disguise: 'explorer',
    disguiseLabel: 'Camouflage savane',
    description: 'Le feuillage dense masque sa tenue olive. Utilisez vos outils au bon moment.',
    rewardAnimals: ['monkey', 'macaw'],
    mapX: 368,
    mapY: 256,
  },
  {
    id: 'stage-5',
    number: 5,
    chapter: 1,
    worldTheme: 'zoo',
    title: 'Temple de la Jungle',
    regionLabel: 'Bastion Jungle',
    biome: 'jungle',
    difficulty: 'medium',
    winsNeeded: 2,
    isBoss: true,
    threeStarMaxSec: 8.5,
    systemPaceMultiplier: 0.96,
    zookeeperSpeedMultiplier: 1.2,
    disguise: 'visitor',
    disguiseLabel: 'Déguisement visiteur',
    description: 'Il porte désormais une veste bleue de visiteur pour se fondre dans la foule !',
    rewardAnimals: ['panda', 'tiger'],
    unlocksTool: 'spyglass',
    mapX: 468,
    mapY: 144,
  },
  {
    id: 'stage-6',
    number: 6,
    chapter: 1,
    worldTheme: 'zoo',
    title: 'Anse des Manchots',
    regionLabel: 'Banquise polaire',
    biome: 'polar',
    difficulty: 'medium',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 8,
    systemPaceMultiplier: 0.92,
    zookeeperSpeedMultiplier: 1.22,
    disguise: 'visitor',
    disguiseLabel: 'Déguisement visiteur',
    description: 'Déguisé en simple visiteur, il circule naturellement entre les arches de glace.',
    rewardAnimals: ['penguin', 'seal'],
    mapX: 564,
    mapY: 286,
  },
  {
    id: 'stage-7',
    number: 7,
    chapter: 1,
    worldTheme: 'zoo',
    title: 'Banquise Sauvage',
    regionLabel: 'Bastion Polaire',
    biome: 'polar',
    difficulty: 'hard',
    winsNeeded: 2,
    isBoss: true,
    threeStarMaxSec: 8,
    systemPaceMultiplier: 0.9,
    zookeeperSpeedMultiplier: 1.25,
    disguise: 'polar',
    disguiseLabel: 'Parka polaire',
    description: 'Sa parka glacée se confond avec la neige. 2 manches gagnantes pour percer le froid.',
    rewardAnimals: ['polar_bear'],
    mapX: 658,
    mapY: 170,
  },
  {
    id: 'stage-8',
    number: 8,
    chapter: 1,
    worldTheme: 'zoo',
    title: 'Rives du Lagon',
    regionLabel: 'Lagon tropical',
    biome: 'lagoon',
    difficulty: 'hard',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 7.5,
    systemPaceMultiplier: 0.88,
    zookeeperSpeedMultiplier: 1.28,
    disguise: 'polar',
    disguiseLabel: 'Parka polaire',
    description: 'Très discret autour des bassins, pendant que le Système accélère son scan.',
    rewardAnimals: ['flamingo'],
    mapX: 748,
    mapY: 298,
  },
  {
    id: 'stage-9',
    number: 9,
    chapter: 1,
    worldTheme: 'zoo',
    title: 'Marais des Géants',
    regionLabel: 'Lagon tropical',
    biome: 'lagoon',
    difficulty: 'hard',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 7,
    systemPaceMultiplier: 0.84,
    zookeeperSpeedMultiplier: 1.32,
    disguise: 'shadow',
    disguiseLabel: 'Tenue furtive',
    description: 'Manteau gris sombre ultra-discret au milieu de la foule. Zéro marge d’erreur.',
    rewardAnimals: ['hippo', 'elephant'],
    mapX: 834,
    mapY: 204,
  },
  {
    id: 'stage-10',
    number: 10,
    chapter: 1,
    worldTheme: 'zoo',
    title: 'La Réserve Secrète',
    regionLabel: 'Citadelle finale',
    biome: 'lagoon',
    difficulty: 'hard',
    winsNeeded: 3,
    isBoss: true,
    threeStarMaxSec: 6.8,
    systemPaceMultiplier: 0.8,
    zookeeperSpeedMultiplier: 1.35,
    disguise: 'shadow',
    disguiseLabel: 'Tenue furtive',
    description: 'Défi final du zoo en 3 manches gagnantes. La suite vous mène… en pleine ville !',
    rewardAnimals: [],
    mapX: 918,
    mapY: 112,
  },
  // --- CHAPITRE 2 : LA VILLE (Étapes 11 à 18) ---
  {
    id: 'stage-11',
    number: 11,
    chapter: 2,
    worldTheme: 'city',
    title: 'Place du Marché',
    regionLabel: 'Quartier Marché',
    biome: 'savanna',
    difficulty: 'medium',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 11,
    systemPaceMultiplier: 0.94,
    zookeeperSpeedMultiplier: 1.0,
    disguise: 'visitor',
    disguiseLabel: 'Tenue citadine',
    description: 'Le gardien a quitté le zoo ! Retrouvez-le entre les boutiques, kiosques et passants du marché.',
    rewardAnimals: [],
    mapX: 92,
    mapY: 312,
  },
  {
    id: 'stage-12',
    number: 12,
    chapter: 2,
    worldTheme: 'city',
    title: 'Avenue des Cafés',
    regionLabel: 'Quartier Marché',
    biome: 'savanna',
    difficulty: 'medium',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 10.5,
    systemPaceMultiplier: 0.9,
    zookeeperSpeedMultiplier: 1.05,
    disguise: 'visitor',
    disguiseLabel: 'Tenue citadine',
    description: 'La foule s’épaissit sur les trottoirs. Il marche au même pas que les autres piétons.',
    rewardAnimals: [],
    mapX: 204,
    mapY: 190,
  },
  {
    id: 'stage-13',
    number: 13,
    chapter: 2,
    worldTheme: 'city',
    title: 'Carrefour Central',
    regionLabel: 'Avenue Centrale',
    biome: 'jungle',
    difficulty: 'medium',
    winsNeeded: 2,
    isBoss: true,
    threeStarMaxSec: 10,
    systemPaceMultiplier: 0.87,
    zookeeperSpeedMultiplier: 1.1,
    disguise: 'explorer',
    disguiseLabel: 'Veste de ville',
    description: 'Boss urbain au rond-point central. Entre bus et taxis, repérez-le sur 2 manches !',
    rewardAnimals: [],
    mapX: 326,
    mapY: 126,
  },
  {
    id: 'stage-14',
    number: 14,
    chapter: 2,
    worldTheme: 'city',
    title: 'Boulevard des Taxis',
    regionLabel: 'Avenue Centrale',
    biome: 'polar',
    difficulty: 'hard',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 9.5,
    systemPaceMultiplier: 0.84,
    zookeeperSpeedMultiplier: 1.12,
    disguise: 'polar',
    disguiseLabel: 'Manteau gris urbain',
    description: 'Circulation dense et trottoirs bondés. Son manteau clair se perd dans les immeubles.',
    rewardAnimals: [],
    mapX: 448,
    mapY: 286,
  },
  {
    id: 'stage-15',
    number: 15,
    chapter: 2,
    worldTheme: 'city',
    title: 'Esplanade d’Affaires',
    regionLabel: 'Quartier d’Affaires',
    biome: 'polar',
    difficulty: 'hard',
    winsNeeded: 2,
    isBoss: true,
    threeStarMaxSec: 9,
    systemPaceMultiplier: 0.82,
    zookeeperSpeedMultiplier: 1.15,
    disguise: 'shadow',
    disguiseLabel: 'Costume furtif',
    description: 'Au pied des tours de verre, le gardien se fond parmi les cadres pressés.',
    rewardAnimals: [],
    mapX: 572,
    mapY: 156,
  },
  {
    id: 'stage-16',
    number: 16,
    chapter: 2,
    worldTheme: 'city',
    title: 'Rue des Gratte-ciel',
    regionLabel: 'Quartier d’Affaires',
    biome: 'lagoon',
    difficulty: 'hard',
    winsNeeded: 1,
    isBoss: false,
    threeStarMaxSec: 8.5,
    systemPaceMultiplier: 0.79,
    zookeeperSpeedMultiplier: 1.18,
    disguise: 'shadow',
    disguiseLabel: 'Costume furtif',
    description: 'Des centaines de silhouettes traversent les passages piétons. Exploitez le Radar !',
    rewardAnimals: [],
    mapX: 694,
    mapY: 298,
  },
  {
    id: 'stage-17',
    number: 17,
    chapter: 2,
    worldTheme: 'city',
    title: 'Carrefour Métropole',
    regionLabel: 'Tour Métropole',
    biome: 'lagoon',
    difficulty: 'hard',
    winsNeeded: 2,
    isBoss: false,
    threeStarMaxSec: 8,
    systemPaceMultiplier: 0.77,
    zookeeperSpeedMultiplier: 1.2,
    disguise: 'shadow',
    disguiseLabel: 'Costume furtif',
    description: 'Double manche sous haute tension dans l’artère la plus fréquentée de la métropole.',
    rewardAnimals: [],
    mapX: 808,
    mapY: 184,
  },
  {
    id: 'stage-18',
    number: 18,
    chapter: 2,
    worldTheme: 'city',
    title: 'Sommet de la Ville',
    regionLabel: 'Tour Métropole',
    biome: 'lagoon',
    difficulty: 'hard',
    winsNeeded: 3,
    isBoss: true,
    threeStarMaxSec: 7.5,
    systemPaceMultiplier: 0.74,
    zookeeperSpeedMultiplier: 1.25,
    disguise: 'shadow',
    disguiseLabel: 'Costume furtif',
    description: 'Grand final urbain en 3 manches gagnantes face au Système au maximum de sa vitesse.',
    rewardAnimals: [],
    mapX: 912,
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

export const COLLECTIBLE_TITLES: readonly string[] = [
  'Visiteur curieux',
  'Œil de lynx',
  'Gardien fantôme',
  'Pisteur du matin',
  'Ami des bêtes',
  'Champion du parc',
  'Légende du zoo',
  'Rêveur lucide',
  'Agent du Temps',
  'Maître de l’Infini',
];

export const MAX_TOOL_LEVEL = 5;

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(now: Date = new Date()): string {
  const prev = new Date(now.getTime());
  prev.setDate(prev.getDate() - 1);
  return getTodayDateKey(prev);
}

export function getDailyChallengeConfig(dateKey: string = getTodayDateKey()): {
  dateKey: string;
  seed: number;
  difficulty: ZooDifficulty;
  disguise: ZookeeperDisguise;
  disguiseLabel: string;
  speedMultiplier: number;
  rewardCoins: number;
} {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const seed = ((hash >>> 0) % 9000000) + 1000000;
  const disguises: ReadonlyArray<{ id: ZookeeperDisguise; label: string }> = [
    { id: 'classic', label: 'Tenue de gardien' },
    { id: 'explorer', label: 'Camouflage savane' },
    { id: 'visitor', label: 'Déguisement visiteur' },
    { id: 'polar', label: 'Parka polaire' },
    { id: 'shadow', label: 'Tenue furtive' },
  ];
  const pick = disguises[seed % disguises.length];
  return {
    dateKey,
    seed,
    difficulty: seed % 3 === 0 ? 'hard' : 'medium',
    disguise: pick.id,
    disguiseLabel: pick.label,
    speedMultiplier: 1.2 + (seed % 4) * 0.1,
    rewardCoins: 75,
  };
}

export function getToolUpgradeCost(currentLevel: number): number | null {
  if (currentLevel >= MAX_TOOL_LEVEL) return null;
  const costs: Record<number, number> = {
    1: 60,
    2: 120,
    3: 220,
    4: 360,
  };
  return costs[currentLevel] ?? null;
}

export function getToolEffectStats(toolId: TacticalToolId, level: number): {
  level: number;
  radarEliminateCount: number;
  whistleFreezeMs: number;
  spyglassShowSectorHint: boolean;
  summary: string;
} {
  const safeLevel = Math.max(1, Math.min(MAX_TOOL_LEVEL, Math.round(level)));
  if (toolId === 'radar') {
    const count = 3 + safeLevel; // 4..8 cases
    return {
      level: safeLevel,
      radarEliminateCount: count,
      whistleFreezeMs: 0,
      spyglassShowSectorHint: false,
      summary: `Élimine ${count} cases vides`,
    };
  }
  if (toolId === 'whistle') {
    const freezeMs = 1500 + safeLevel * 1000; // 2.5s..6.5s
    const secStr = (freezeMs / 1000).toFixed(1).replace('.', ',');
    return {
      level: safeLevel,
      radarEliminateCount: 0,
      whistleFreezeMs: freezeMs,
      spyglassShowSectorHint: false,
      summary: `Fige le gardien ${secStr}s`,
    };
  }
  return {
    level: safeLevel,
    radarEliminateCount: 0,
    whistleFreezeMs: 0,
    spyglassShowSectorHint: safeLevel >= 2,
    summary:
      safeLevel >= 4
        ? 'Zoome + indique la ligne exacte'
        : safeLevel >= 2
          ? 'Zoome + indice de colonne'
          : 'Zoome sur l’habitat du gardien',
  };
}

export function buildDailyQuestsForDate(dateKey: string): DailyQuestState[] {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i++) {
    seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const pool: Omit<DailyQuestState, 'progress' | 'claimed'>[] = [
    {
      id: 'win_2',
      title: 'Remporter 2 parties',
      target: 2,
      rewardCoins: 45,
      icon: 'emoji_events',
    },
    {
      id: 'flawless_1',
      title: 'Gagner sans aucune erreur',
      target: 1,
      rewardCoins: 40,
      icon: 'verified',
    },
    {
      id: 'use_tool_2',
      title: 'Utiliser 2 outils d’éclaireur',
      target: 2,
      rewardCoins: 35,
      icon: 'radar',
    },
    {
      id: 'fast_find_1',
      title: 'Repérer le gardien en ≤ 12 s',
      target: 1,
      rewardCoins: 50,
      icon: 'timer',
    },
    {
      id: 'zen_find_1',
      title: 'Trouver le gardien en mode Zen',
      target: 1,
      rewardCoins: 30,
      icon: 'spa',
    },
  ];
  // Always include win_2 plus 2 rotating quests for fun variety
  const rest = pool.slice(1);
  const firstIdx = seed % rest.length;
  const secondIdx = (firstIdx + 1 + ((seed >>> 3) % (rest.length - 1))) % rest.length;
  return [pool[0], rest[firstIdx], rest[secondIdx]].map((q) => ({
    ...q,
    progress: 0,
    claimed: false,
  }));
}

export function ensureDailyQuestsFresh(
  progress: PlayerAdventureProgress,
  dateKey: string = getTodayDateKey(),
): PlayerAdventureProgress {
  if (progress.dailyQuestsDate === dateKey && progress.dailyQuests.length === 3) {
    return progress;
  }
  return {
    ...progress,
    dailyQuestsDate: dateKey,
    dailyQuests: buildDailyQuestsForDate(dateKey),
  };
}

export function canClaimDailyStreak(
  progress: PlayerAdventureProgress,
  dateKey: string = getTodayDateKey(),
): boolean {
  return progress.lastStreakClaimDate !== dateKey;
}

export function claimDailyStreakReward(
  prev: PlayerAdventureProgress,
  now: Date = new Date(),
): {
  next: PlayerAdventureProgress;
  coinsEarned: number;
  newStreak: number;
  chestGranted: 'streak' | null;
} {
  const today = getTodayDateKey(now);
  if (prev.lastStreakClaimDate === today) {
    return { next: prev, coinsEarned: 0, newStreak: prev.dailyStreak, chestGranted: null };
  }
  const yesterday = getYesterdayDateKey(now);
  const newStreak = prev.lastStreakClaimDate === yesterday ? prev.dailyStreak + 1 : 1;
  const dayInCycle = ((newStreak - 1) % 7) + 1;
  const coinsEarned = 25 + dayInCycle * 10;
  const chestGranted: 'streak' | null = dayInCycle === 3 || dayInCycle === 7 ? 'streak' : null;
  const nextPending = chestGranted ? [...prev.pendingChests, chestGranted] : prev.pendingChests;

  const unlockedTitles = new Set(prev.unlockedTitles);
  if (newStreak >= 3) unlockedTitles.add('Pisteur du matin');

  const next: PlayerAdventureProgress = {
    ...prev,
    coins: prev.coins + coinsEarned,
    dailyStreak: newStreak,
    lastStreakClaimDate: today,
    pendingChests: nextPending,
    unlockedTitles: Array.from(unlockedTitles),
  };
  saveAdventureProgress(next);
  return { next, coinsEarned, newStreak, chestGranted };
}

function advanceQuests(
  quests: DailyQuestState[],
  events: Partial<Record<DailyQuestId, number>>,
): DailyQuestState[] {
  return quests.map((q) => {
    const delta = events[q.id];
    if (!delta || q.claimed) return q;
    return { ...q, progress: Math.min(q.target, q.progress + delta) };
  });
}

export function recordToolUsedInProgress(
  prev: PlayerAdventureProgress,
): PlayerAdventureProgress {
  const fresh = ensureDailyQuestsFresh(prev);
  const next: PlayerAdventureProgress = {
    ...fresh,
    dailyQuests: advanceQuests(fresh.dailyQuests, { use_tool_2: 1 }),
  };
  saveAdventureProgress(next);
  return next;
}

export function claimDailyQuestReward(
  prev: PlayerAdventureProgress,
  questId: DailyQuestId,
): { next: PlayerAdventureProgress; coinsEarned: number } {
  const fresh = ensureDailyQuestsFresh(prev);
  const target = fresh.dailyQuests.find((q) => q.id === questId);
  if (!target || target.claimed || target.progress < target.target) {
    return { next: fresh, coinsEarned: 0 };
  }
  const next: PlayerAdventureProgress = {
    ...fresh,
    coins: fresh.coins + target.rewardCoins,
    dailyQuests: fresh.dailyQuests.map((q) =>
      q.id === questId ? { ...q, claimed: true } : q,
    ),
  };
  saveAdventureProgress(next);
  return { next, coinsEarned: target.rewardCoins };
}

export function upgradeToolLevel(
  prev: PlayerAdventureProgress,
  toolId: TacticalToolId,
): { next: PlayerAdventureProgress; ok: boolean; newLevel: number } {
  const current = prev.toolLevels[toolId] ?? 1;
  const cost = getToolUpgradeCost(current);
  if (cost === null || prev.coins < cost) {
    return { next: prev, ok: false, newLevel: current };
  }
  const newLevel = current + 1;
  const next: PlayerAdventureProgress = {
    ...prev,
    coins: prev.coins - cost,
    toolLevels: {
      ...prev.toolLevels,
      [toolId]: newLevel,
    },
  };
  saveAdventureProgress(next);
  return { next, ok: true, newLevel };
}

export function openNextPendingChest(
  prev: PlayerAdventureProgress,
): { next: PlayerAdventureProgress; reward: ChestReward | null } {
  if (prev.pendingChests.length === 0) {
    return { next: prev, reward: null };
  }
  const [kind, ...rest] = prev.pendingChests;
  const baseCoins = kind === 'boss' ? 95 : kind === 'streak' ? 85 : 55;
  const variance = Math.floor(Math.random() * 26);
  const coins = baseCoins + variance;

  const unlockedTitles = new Set(prev.unlockedTitles);
  let bonusTitle: string | null = null;
  const lockedTitles = COLLECTIBLE_TITLES.filter((t) => !unlockedTitles.has(t));
  if (lockedTitles.length > 0 && (kind === 'boss' || Math.random() < 0.4)) {
    bonusTitle = lockedTitles[0];
    unlockedTitles.add(bonusTitle);
  }

  const next: PlayerAdventureProgress = {
    ...prev,
    coins: prev.coins + coins,
    pendingChests: rest,
    unlockedTitles: Array.from(unlockedTitles),
  };
  saveAdventureProgress(next);
  return {
    next,
    reward: {
      kind,
      coins,
      bonusTitle,
      bonusLabel: bonusTitle ? `Nouveau titre : ${bonusTitle}` : null,
    },
  };
}

export function setActivePlayerTitle(
  prev: PlayerAdventureProgress,
  title: string,
): PlayerAdventureProgress {
  if (!prev.unlockedTitles.includes(title)) return prev;
  const next: PlayerAdventureProgress = { ...prev, activeTitle: title };
  saveAdventureProgress(next);
  return next;
}

export function applyZenFindOutcome(
  prev: PlayerAdventureProgress,
): { next: PlayerAdventureProgress; coinsEarned: number } {
  const fresh = ensureDailyQuestsFresh(prev);
  const coinsEarned = 15;
  const nextZen = fresh.zenFindsTotal + 1;
  const unlockedTitles = new Set(fresh.unlockedTitles);
  if (nextZen >= 5) unlockedTitles.add('Ami des bêtes');

  const next: PlayerAdventureProgress = {
    ...fresh,
    coins: fresh.coins + coinsEarned,
    zenFindsTotal: nextZen,
    dailyQuests: advanceQuests(fresh.dailyQuests, { zen_find_1: 1 }),
    unlockedTitles: Array.from(unlockedTitles),
  };
  saveAdventureProgress(next);
  return { next, coinsEarned };
}

export function applyDailyChallengeOutcome(
  prev: PlayerAdventureProgress,
  won: boolean,
  elapsedMs: number | null,
  misses: number,
): { next: PlayerAdventureProgress; coinsEarned: number; isNewDailyRecord: boolean } {
  const fresh = ensureDailyQuestsFresh(prev);
  const cfg = getDailyChallengeConfig();
  if (!won) {
    return { next: fresh, coinsEarned: 0, isNewDailyRecord: false };
  }
  const alreadyCompletedToday = fresh.dailyChallengeDate === cfg.dateKey && fresh.dailyChallengeBestMs !== null;
  const isNewDailyRecord =
    elapsedMs !== null &&
    (!alreadyCompletedToday ||
      fresh.dailyChallengeBestMs === null ||
      elapsedMs < fresh.dailyChallengeBestMs);
  const coinsEarned = alreadyCompletedToday ? 20 : cfg.rewardCoins;
  const nextBest =
    elapsedMs !== null
      ? fresh.dailyChallengeDate === cfg.dateKey && fresh.dailyChallengeBestMs !== null
        ? Math.min(fresh.dailyChallengeBestMs, elapsedMs)
        : elapsedMs
      : fresh.dailyChallengeBestMs;

  const questEvents: Partial<Record<DailyQuestId, number>> = { win_2: 1 };
  if (misses === 0) questEvents.flawless_1 = 1;
  if (elapsedMs !== null && elapsedMs <= 12000) questEvents.fast_find_1 = 1;

  const unlockedTitles = new Set(fresh.unlockedTitles);
  if (elapsedMs !== null && elapsedMs <= 6000) unlockedTitles.add('Œil de lynx');

  let chestProgress = fresh.chestWinsProgress + 1;
  const pendingChests = [...fresh.pendingChests];
  if (chestProgress >= 3) {
    chestProgress = 0;
    pendingChests.push('standard');
  }

  const next: PlayerAdventureProgress = {
    ...fresh,
    coins: fresh.coins + coinsEarned,
    totalWins: fresh.totalWins + 1,
    chestWinsProgress: chestProgress,
    pendingChests,
    dailyChallengeDate: cfg.dateKey,
    dailyChallengeBestMs: nextBest,
    dailyQuests: advanceQuests(fresh.dailyQuests, questEvents),
    unlockedTitles: Array.from(unlockedTitles),
  };
  saveAdventureProgress(next);
  return { next, coinsEarned, isNewDailyRecord };
}

const STORAGE_KEY = 'zoo_adventure_progress_v1';

export function createDefaultAdventureProgress(): PlayerAdventureProgress {
  const today = getTodayDateKey();
  return {
    stageRecords: {},
    unlockedAnimals: [],
    trophies: 0,
    rankedWins: 0,
    rankedLosses: 0,
    winStreak: 0,
    bestStreak: 0,
    soundEnabled: true,
    lastRevealedStage: 1,
    hasSeenOpeningCinematic: false,
    seenRegionIntros: [],
    coins: 50,
    totalWins: 0,
    toolLevels: { radar: 1, whistle: 1, spyglass: 1 },
    chestWinsProgress: 0,
    pendingChests: [],
    dailyStreak: 0,
    lastStreakClaimDate: null,
    dailyQuestsDate: today,
    dailyQuests: buildDailyQuestsForDate(today),
    dailyChallengeDate: null,
    dailyChallengeBestMs: null,
    zenFindsTotal: 0,
    unlockedTitles: ['Visiteur curieux'],
    activeTitle: 'Visiteur curieux',
    surrealWins: 0,
    infiniteZoomBestDepth: 0,
    surrealModesPlayed: [],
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
    const defaults = createDefaultAdventureProgress();
    const toolLevels = {
      radar: Math.max(1, Math.min(MAX_TOOL_LEVEL, Number(parsed.toolLevels?.radar) || 1)),
      whistle: Math.max(1, Math.min(MAX_TOOL_LEVEL, Number(parsed.toolLevels?.whistle) || 1)),
      spyglass: Math.max(1, Math.min(MAX_TOOL_LEVEL, Number(parsed.toolLevels?.spyglass) || 1)),
    };
    const merged: PlayerAdventureProgress = {
      stageRecords: parsed.stageRecords && typeof parsed.stageRecords === 'object' ? parsed.stageRecords : {},
      unlockedAnimals: Array.isArray(parsed.unlockedAnimals) ? parsed.unlockedAnimals : [],
      trophies: typeof parsed.trophies === 'number' && parsed.trophies >= 0 ? Math.round(parsed.trophies) : 0,
      rankedWins: typeof parsed.rankedWins === 'number' ? Math.max(0, Math.round(parsed.rankedWins)) : 0,
      rankedLosses: typeof parsed.rankedLosses === 'number' ? Math.max(0, Math.round(parsed.rankedLosses)) : 0,
      winStreak: typeof parsed.winStreak === 'number' ? Math.max(0, Math.round(parsed.winStreak)) : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? Math.max(0, Math.round(parsed.bestStreak)) : 0,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      lastRevealedStage:
        typeof parsed.lastRevealedStage === 'number' && parsed.lastRevealedStage >= 1
          ? Math.round(parsed.lastRevealedStage)
          : 1,
      hasSeenOpeningCinematic: Boolean(parsed.hasSeenOpeningCinematic),
      seenRegionIntros: Array.isArray(parsed.seenRegionIntros)
        ? parsed.seenRegionIntros.filter(
            (r): r is ZooHabitatId =>
              r === 'savanna' || r === 'jungle' || r === 'polar' || r === 'lagoon',
          )
        : [],
      coins: typeof parsed.coins === 'number' && parsed.coins >= 0 ? Math.round(parsed.coins) : defaults.coins,
      totalWins: typeof parsed.totalWins === 'number' ? Math.max(0, Math.round(parsed.totalWins)) : 0,
      toolLevels,
      chestWinsProgress:
        typeof parsed.chestWinsProgress === 'number'
          ? Math.max(0, Math.min(2, Math.round(parsed.chestWinsProgress)))
          : 0,
      pendingChests: Array.isArray(parsed.pendingChests)
        ? parsed.pendingChests.filter(
            (c): c is 'standard' | 'boss' | 'streak' =>
              c === 'standard' || c === 'boss' || c === 'streak',
          )
        : [],
      dailyStreak: typeof parsed.dailyStreak === 'number' ? Math.max(0, Math.round(parsed.dailyStreak)) : 0,
      lastStreakClaimDate: typeof parsed.lastStreakClaimDate === 'string' ? parsed.lastStreakClaimDate : null,
      dailyQuestsDate: typeof parsed.dailyQuestsDate === 'string' ? parsed.dailyQuestsDate : null,
      dailyQuests: Array.isArray(parsed.dailyQuests) ? parsed.dailyQuests : defaults.dailyQuests,
      dailyChallengeDate: typeof parsed.dailyChallengeDate === 'string' ? parsed.dailyChallengeDate : null,
      dailyChallengeBestMs:
        typeof parsed.dailyChallengeBestMs === 'number' ? parsed.dailyChallengeBestMs : null,
      zenFindsTotal: typeof parsed.zenFindsTotal === 'number' ? Math.max(0, Math.round(parsed.zenFindsTotal)) : 0,
      unlockedTitles:
        Array.isArray(parsed.unlockedTitles) && parsed.unlockedTitles.length > 0
          ? parsed.unlockedTitles
          : defaults.unlockedTitles,
      activeTitle:
        typeof parsed.activeTitle === 'string' && parsed.activeTitle.length > 0
          ? parsed.activeTitle
          : defaults.activeTitle,
      surrealWins:
        typeof parsed.surrealWins === 'number' && parsed.surrealWins >= 0
          ? Math.round(parsed.surrealWins)
          : 0,
      infiniteZoomBestDepth:
        typeof parsed.infiniteZoomBestDepth === 'number' && parsed.infiniteZoomBestDepth >= 0
          ? Math.round(parsed.infiniteZoomBestDepth)
          : 0,
      surrealModesPlayed: Array.isArray(parsed.surrealModesPlayed)
        ? parsed.surrealModesPlayed.filter(
            (m): m is SurrealModeId =>
              m === 'paradox' ||
              m === 'dream' ||
              m === 'contagion' ||
              m === 'chrono' ||
              m === 'tribunal' ||
              m === 'infinite_zoom',
          )
        : [],
    };
    return ensureDailyQuestsFresh(merged);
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
  coinsEarned: number;
  chestEarned: boolean;
} {
  const fresh = ensureDailyQuestsFresh(prev);
  const earnedStars = computeCampaignStars(stage, won, totalMisses, bestTimeMs);
  const existing = fresh.stageRecords[stage.id] ?? {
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

  const nextAnimals = new Set<ZooAnimalKind>(fresh.unlockedAnimals);
  const newlyUnlockedAnimals: ZooAnimalKind[] = [];
  if (won) {
    for (const animal of stage.rewardAnimals) {
      if (!nextAnimals.has(animal)) {
        nextAnimals.add(animal);
        newlyUnlockedAnimals.push(animal);
      }
    }
  }

  const hadToolBefore = stage.unlocksTool ? isToolUnlocked(fresh, stage.unlocksTool) : true;
  const newlyUnlockedTool =
    won && stage.unlocksTool && !hadToolBefore ? stage.unlocksTool : null;

  const coinsEarned = won
    ? (stage.isBoss ? 45 : 25) + earnedStars * 10
    : 5;

  let chestProgress = fresh.chestWinsProgress;
  const pendingChests = [...fresh.pendingChests];
  let chestEarned = false;

  if (won) {
    if (stage.isBoss) {
      pendingChests.push('boss');
      chestEarned = true;
    }
    chestProgress += 1;
    if (chestProgress >= 3) {
      chestProgress = 0;
      pendingChests.push('standard');
      chestEarned = true;
    }
  }

  const questEvents: Partial<Record<DailyQuestId, number>> = {};
  if (won) {
    questEvents.win_2 = 1;
    if (totalMisses === 0) questEvents.flawless_1 = 1;
    if (bestTimeMs !== null && bestTimeMs <= 12000) questEvents.fast_find_1 = 1;
  }

  const unlockedTitles = new Set(fresh.unlockedTitles);
  if (won && bestTimeMs !== null && bestTimeMs <= 6000) unlockedTitles.add('Œil de lynx');
  if (won && stage.number >= 5) unlockedTitles.add('Champion du parc');
  if (won && stage.number >= 10) unlockedTitles.add('Légende du zoo');

  const next: PlayerAdventureProgress = {
    ...fresh,
    stageRecords: {
      ...fresh.stageRecords,
      [stage.id]: updatedRecord,
    },
    unlockedAnimals: Array.from(nextAnimals),
    coins: fresh.coins + coinsEarned,
    totalWins: fresh.totalWins + (won ? 1 : 0),
    chestWinsProgress: chestProgress,
    pendingChests,
    dailyQuests: advanceQuests(fresh.dailyQuests, questEvents),
    unlockedTitles: Array.from(unlockedTitles),
  };

  saveAdventureProgress(next);
  return {
    next,
    earnedStars,
    newlyUnlockedAnimals,
    newlyUnlockedTool,
    coinsEarned,
    chestEarned,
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
  coinsEarned: number;
  chestEarned: boolean;
} {
  const fresh = ensureDailyQuestsFresh(prev);
  let trophyDelta = 0;
  let coinsEarned = 5;
  if (won) {
    const speedBonus = elapsedMs !== null && elapsedMs < 6000 ? 6 : elapsedMs !== null && elapsedMs < 9000 ? 3 : 0;
    const accuracyBonus = misses === 0 ? 4 : 0;
    trophyDelta = 24 + speedBonus + accuracyBonus + Math.min(8, fresh.winStreak * 2);
    coinsEarned = 25 + (misses === 0 ? 10 : 0) + (speedBonus > 0 ? 10 : 0);
  } else {
    trophyDelta = fresh.trophies > 0 ? -Math.min(fresh.trophies, 12) : 0;
  }

  let chestProgress = fresh.chestWinsProgress;
  const pendingChests = [...fresh.pendingChests];
  let chestEarned = false;
  if (won) {
    chestProgress += 1;
    if (chestProgress >= 3) {
      chestProgress = 0;
      pendingChests.push('standard');
      chestEarned = true;
    }
  }

  const questEvents: Partial<Record<DailyQuestId, number>> = {};
  if (won) {
    questEvents.win_2 = 1;
    if (misses === 0) questEvents.flawless_1 = 1;
    if (elapsedMs !== null && elapsedMs <= 12000) questEvents.fast_find_1 = 1;
  }

  const unlockedTitles = new Set(fresh.unlockedTitles);
  if (won && elapsedMs !== null && elapsedMs <= 6000) unlockedTitles.add('Œil de lynx');
  if (won && fresh.winStreak + 1 >= 3) unlockedTitles.add('Gardien fantôme');

  const nextStreak = won ? fresh.winStreak + 1 : 0;
  const next: PlayerAdventureProgress = {
    ...fresh,
    trophies: Math.max(0, fresh.trophies + trophyDelta),
    rankedWins: fresh.rankedWins + (won ? 1 : 0),
    rankedLosses: fresh.rankedLosses + (won ? 0 : 1),
    winStreak: nextStreak,
    bestStreak: Math.max(fresh.bestStreak, nextStreak),
    coins: fresh.coins + coinsEarned,
    totalWins: fresh.totalWins + (won ? 1 : 0),
    chestWinsProgress: chestProgress,
    pendingChests,
    dailyQuests: advanceQuests(fresh.dailyQuests, questEvents),
    unlockedTitles: Array.from(unlockedTitles),
  };
  saveAdventureProgress(next);
  return { next, trophyDelta, coinsEarned, chestEarned };
}

export function applySurrealOutcome(
  prev: PlayerAdventureProgress,
  modeId: SurrealModeId,
  won: boolean,
  depth: number = 0,
): {
  next: PlayerAdventureProgress;
  coinsEarned: number;
  chestEarned: boolean;
  newTitle: string | null;
} {
  const fresh = ensureDailyQuestsFresh(prev);
  const modesPlayed = new Set<SurrealModeId>(fresh.surrealModesPlayed);
  modesPlayed.add(modeId);

  const coinsEarned =
    modeId === 'infinite_zoom'
      ? Math.max(15, Math.min(180, depth * 20))
      : won
        ? modeId === 'dream' || modeId === 'contagion'
          ? 55
          : 45
        : 10;

  let chestProgress = fresh.chestWinsProgress;
  const pendingChests = [...fresh.pendingChests];
  let chestEarned = false;

  if (won || depth >= 3) {
    chestProgress += 1;
    if (chestProgress >= 3) {
      chestProgress = 0;
      pendingChests.push('standard');
      chestEarned = true;
    }
  }

  const unlockedTitles = new Set(fresh.unlockedTitles);
  let newTitle: string | null = null;
  const unlockTitle = (title: string) => {
    if (!unlockedTitles.has(title)) {
      unlockedTitles.add(title);
      newTitle = title;
    }
  };
  if (won && modeId === 'dream') unlockTitle('Rêveur lucide');
  if (won && modeId === 'chrono') unlockTitle('Agent du Temps');
  if (depth >= 4) unlockTitle('Maître de l’Infini');

  const questEvents: Partial<Record<DailyQuestId, number>> = {};
  if (won || depth >= 2) questEvents.win_2 = 1;

  const next: PlayerAdventureProgress = {
    ...fresh,
    coins: fresh.coins + coinsEarned,
    totalWins: fresh.totalWins + (won ? 1 : 0),
    surrealWins: fresh.surrealWins + (won ? 1 : 0),
    infiniteZoomBestDepth: Math.max(fresh.infiniteZoomBestDepth, depth),
    surrealModesPlayed: Array.from(modesPlayed),
    chestWinsProgress: chestProgress,
    pendingChests,
    dailyQuests: advanceQuests(fresh.dailyQuests, questEvents),
    unlockedTitles: Array.from(unlockedTitles),
  };

  saveAdventureProgress(next);
  return { next, coinsEarned, chestEarned, newTitle };
}
