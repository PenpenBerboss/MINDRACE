export type GameScreen =
  | 'title'
  | 'world_map'
  | 'playing'
  | 'paused'
  | 'dialogue'
  | 'victory'
  | 'game_over'
  | 'ending'
  | 'character'
  | 'codex';

export type WorldId =
  | 'forgotten_lands'
  | 'depths_of_ash'
  | 'sky_kingdom'
  | 'whispering_forest'
  | 'kings_ruins'
  | 'shadow_realm'
  | 'heart_of_eternity';

export type EndingId = 'destroy' | 'restore' | 'balance';

export type EnemyKind =
  | 'bat'
  | 'soldier'
  | 'forest_spirit'
  | 'mage'
  | 'armored_knight'
  | 'fire_imp'
  | 'lava_golem'
  | 'ash_demon'
  | 'ash_knight';

export type BossKind =
  | 'root_guardian'
  | 'ignar'
  | 'aurelion'
  | 'whisper_queen'
  | 'faceless_knight'
  | 'first_guardian'
  | 'aldric';

export type PlatformKind = 'stone' | 'moss' | 'bridge' | 'volcanic' | 'moving' | 'destructible' | 'sky';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  moveRangeX?: number;
  moveRangeY?: number;
  moveSpeed?: number;
  hasTorch?: boolean;
  hasTree?: 'autumn' | 'birch' | 'dead' | 'fern' | 'mushroom' | 'bonsai';
  hasRuin?: boolean;
}

export interface HazardDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'spikes' | 'lava' | 'thorns';
}

export interface WindZoneDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  forceY: number; // negative lifts upward
}

export interface SwitchDef {
  id: string;
  x: number;
  y: number;
  rewardCoins: number;
  spawnDrop?: 'apple' | 'aether_orb' | 'relic';
  label: string;
}

export interface CollectibleDef {
  id: string;
  x: number;
  y: number;
  kind: 'coin' | 'apple' | 'aether_orb' | 'chest' | 'relic';
  secret?: boolean;
}

export interface BreakableDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'crate' | 'barrel' | 'crystal';
  drop: 'coin' | 'apple' | 'aether_orb';
}

export interface EnemySpawnDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  dialogueId: string;
}

export interface DialogueChoice {
  label: string;
  effectText: string;
  oathDelta: number;
  bonusCoins?: number;
  nextLine?: string;
  endingId?: EndingId;
  requiresBalanced?: boolean;
}

export interface DialogueDef {
  id: string;
  speaker: string;
  title: string;
  lines: string[];
  choices?: DialogueChoice[];
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
}

export interface LevelDef {
  id: string;
  number: number;
  world: WorldId;
  worldLabel: string;
  title: string;
  subtitle: string;
  objective: string;
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  exitX: number;
  exitY: number;
  gravityScale?: number;
  bossKind?: BossKind;
  bossIntroDialogueId?: string;
  bossVictoryDialogueId?: string;
  fragmentReward?: boolean;
  platforms: PlatformDef[];
  hazards: HazardDef[];
  windZones?: WindZoneDef[];
  switches?: SwitchDef[];
  collectibles: CollectibleDef[];
  breakables: BreakableDef[];
  enemies: EnemySpawnDef[];
  npcs: NpcDef[];
  checkpoints: CheckpointDef[];
  ambientLore?: string;
  isPremiumExtra?: boolean;
}

export interface EquipmentItem {
  id: string;
  slot: 'weapon' | 'armor' | 'accessory' | 'skin';
  name: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  cost: number;
  attackBonus: number;
  defenseBonus: number;
  hpBonus: number;
  aetherBonus: number;
  bladeColor?: string;
  cloakColor?: string;
  description: string;
  premiumOnly?: boolean;
}

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  kind: 'main' | 'side' | 'daily' | 'weekly';
  target: number;
  rewardCoins: number;
  rewardXp: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  secret?: boolean;
}

export interface LevelRecord {
  completed: boolean;
  stars: 0 | 1 | 2 | 3;
  bestTimeSec: number | null;
  chestsOpened: number;
}

export interface SaveData {
  version: 1;
  level: number;
  xp: number;
  coins: number;
  apples: number;
  relics: number;
  oathAffinity: number; // positif = Restaurateur, négatif = Chercheur de vérité
  unlockedLevels: string[];
  levelRecords: Record<string, LevelRecord>;
  ownedEquipment: string[];
  equippedWeapon: string;
  equippedArmor: string;
  equippedAccessory: string;
  equippedSkin: string;
  weaponUpgradeLevels: Record<string, number>;
  completedDialogues: string[];
  enemiesDefeatedTotal: number;
  bossesDefeated: BossKind[];
  unlockedEndings: EndingId[];
  chestsOpenedTotal: number;
  secretsFoundTotal: number;
  maxComboBest: number;
  unlockedAchievements: string[];
  dailyChallengeDate: string | null;
  dailyChallengeDone: boolean;
  weeklyBossDone: boolean;
  premiumPassPreview: boolean;
  audioEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  onWall: -1 | 0 | 1;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsLeft: number;
  airDashLeft: number;
  hp: number;
  maxHp: number;
  aether: number;
  maxAether: number;
  invulnTimer: number;
  hurtTimer: number;
  dodgeTimer: number;
  dodgeCooldown: number;
  attackTimer: number;
  attackDuration: number;
  attackKind: 'light' | 'heavy' | 'special' | 'aerial';
  attackCooldown: number;
  comboStep: number;
  comboResetTimer: number;
  attackHitIds: Set<string>;
  animTimer: number;
  afterimages: Array<{ x: number; y: number; facing: 1 | -1; life: number }>;
  state: 'idle' | 'run' | 'jump' | 'fall' | 'attack' | 'dodge' | 'hurt' | 'dead' | 'victory';
}

export interface EnemyState {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  damage: number;
  patrolMinX: number;
  patrolMaxX: number;
  baseY: number;
  attackTimer: number;
  telegraphTimer: number;
  hurtTimer: number;
  animTimer: number;
  dead: boolean;
  xpReward: number;
  coinReward: number;
}

export interface BossState {
  kind: BossKind;
  name: string;
  title: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  action: 'idle' | 'telegraph' | 'slam' | 'fire_breath' | 'orb_volley' | 'meteor' | 'charge' | 'roar';
  actionTimer: number;
  cooldown: number;
  hurtTimer: number;
  animTimer: number;
  introActive: boolean;
  introTimer: number;
  defeated: boolean;
  homeX: number;
  homeY: number;
}

export interface ProjectileState {
  id: string;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  kind: 'aether_wave' | 'fire_orb' | 'flame_breath' | 'meteor' | 'shockwave' | 'spore_orb' | 'wind_blade';
  life: number;
  maxLife: number;
  hitIds: Set<string>;
}

export interface ParticleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingTextState {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  crit?: boolean;
}

export interface RuntimePlatform {
  def: PlatformDef;
  x: number;
  y: number;
  dx: number;
  dy: number;
  hp: number;
  broken: boolean;
}

export interface RuntimeBreakable {
  def: BreakableDef;
  hp: number;
  broken: boolean;
  hurtTimer: number;
}

export interface RuntimeCollectible {
  def: CollectibleDef;
  collected: boolean;
  bobOffset: number;
}

export interface RuntimeSwitch {
  def: SwitchDef;
  activated: boolean;
}

export interface GameSnapshot {
  levelId: string;
  hp: number;
  maxHp: number;
  aether: number;
  maxAether: number;
  coins: number;
  runCoins: number;
  apples: number;
  chestsOpened: number;
  chestsTotal: number;
  enemiesKilled: number;
  enemiesTotal: number;
  elapsedSec: number;
  comboStep: number;
  comboHits: number;
  boss: {
    name: string;
    title: string;
    hp: number;
    maxHp: number;
    phase: 1 | 2 | 3;
    introActive: boolean;
  } | null;
  nearbyNpc: NpcDef | null;
  checkpointReached: boolean;
  stageCleared: boolean;
  playerDead: boolean;
  hitLabel: string | null;
  inWindZone: boolean;
  lowGravity: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  attackPressed: boolean;
  heavyPressed: boolean;
  dodgePressed: boolean;
  specialPressed: boolean;
  healPressed: boolean;
  interactPressed: boolean;
}
