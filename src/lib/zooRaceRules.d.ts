import type { DecisionResponse } from '../types/decisions';

export type HeadStartMode = 'raw' | 'fair';
export type RacePhase = 'title' | 'playing' | 'gameover';
export type RaceWinner = 'player' | 'system' | null;
export type OutcomeBannerDock = 'top' | 'bottom';
export type PlayViewportTier = 'sm' | 'md' | 'lg' | 'xl';

export interface PlayViewportLayout {
  tier: PlayViewportTier;
  maxWidthPx: number;
  portraitSizePx: number;
}

export interface ZooRaceState {
  phase: RacePhase;
  actualSector: string;
  winner: RaceWinner;
  playerScore: number;
  systemScore: number;
  playerTimeMs: number | null;
  systemElapsedMs: number | null;
  systemLatencyMs?: number | null;
  systemPredictedSector?: string | null;
  systemConfidence?: number | null;
  systemSource?: 'live' | null;
  systemMissed?: boolean;
  missedSectors: string[];
  lastMissSector: string | null;
  systemSearchQueue?: string[];
  systemSearchIndex?: number;
  systemNextSearchTime?: number;
  roundStartMs?: number;
}

export interface ConfettiParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export const RAW_HEAD_START_MS: number;
export const FAIR_FIGHT_HEAD_START_MS: number;
export const RACE_HEAD_START_MS: number;
export const SYSTEM_MIN_THINK_MS: number;

export function resolvePlayViewportTier(vw: number, vh: number): PlayViewportTier;
export function resolvePlayViewportLayout(
  vw: number,
  vh: number,
): PlayViewportLayout;
export function resolveZooCanvasRenderScale(clientWidth: number): 3 | 4;

export function getHeadStartDelayMs(mode: HeadStartMode): number;
export function formatStopwatchSeconds(elapsedMs: number): string;
export function getOutcomeBannerDock(sector: string): OutcomeBannerDock;
export function formatOutcomeBannerText(state: ZooRaceState): string;
export function formatOutcomeTitle(state: ZooRaceState): string;
export function formatOutcomeDetail(state: ZooRaceState): string;
export function createInitialRaceState(
  actualSector: string,
  options?: { autostart?: boolean },
): ZooRaceState;
export function startRaceRound(
  prevState: ZooRaceState,
  nextActualSector: string,
): ZooRaceState;
export function applyHumanSectorClick(
  state: ZooRaceState,
  guessedSector: string,
  elapsedMs: number,
  liveSector?: string,
): {
  state: ZooRaceState;
  event: 'ignored' | 'player_win' | 'miss';
};
export function applyDecisionResponse(
  state: ZooRaceState,
  response: DecisionResponse,
  elapsedMs: number,
): {
  state: ZooRaceState;
  event: 'ignored' | 'telemetry_only' | 'system_win' | 'system_miss';
};
export function stepSystemSearch(
  state: ZooRaceState,
  now: number,
  liveSector?: string,
  difficulty?: 'easy' | 'medium' | 'hard',
  paceMultiplier?: number,
): {
  state: ZooRaceState;
  event: 'ignored' | 'system_win' | 'system_search_miss';
};
export function createConfettiPool(capacity?: number): ConfettiParticle[];
export function clearConfettiPool(pool: ConfettiParticle[]): void;
export function spawnConfettiBurst(
  pool: ConfettiParticle[],
  originX: number,
  originY: number,
): void;
export function stepConfettiPool(pool: ConfettiParticle[], rawDt: number): number;

declare global {
  interface Window {
    __ZOO_ROUND_START_MS__?: number;
  }
}
