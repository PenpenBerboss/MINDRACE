import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ANIMAL_GUIDE,
  TACTICAL_TOOLS,
  getLeagueForTrophies,
  isToolUnlocked,
  type CampaignStage,
  type PlayerAdventureProgress,
  type TacticalToolId,
} from '../lib/adventureProgress';
import {
  ZOOKEEPER_QUESTIONS,
  ZOOKEEPER_VISION_PROMPT,
  createDecision,
} from '../lib/decideClient';
import {
  playMissSound,
  playRadarSound,
  playSpyglassSound,
  playSystemWinSound,
  playWhistleSound,
  playWinSound,
} from '../lib/soundFx';
import {
  RACE_HEAD_START_MS,
  applyDecisionResponse,
  applyHumanSectorClick,
  clearConfettiPool,
  createConfettiPool,
  createInitialRaceState,
  formatOutcomeDetail,
  formatOutcomeTitle,
  resolveZooCanvasRenderScale,
  spawnConfettiBurst,
  startRaceRound,
  stepConfettiPool,
  stepSystemSearch,
  type ZooRaceState,
} from '../lib/zooRaceRules';
import type {
  DecisionRequest,
  DecisionResponse,
  GameStageProps,
  ReadoutQuestionMeta,
} from '../types/decisions';
import {
  ALL_SECTORS,
  DEFAULT_ZOO_HEIGHT,
  DEFAULT_ZOO_WIDTH,
  generateZooScene,
  getTopPredictedSectors,
  pointToSector,
  renderZooScene,
  renderZookeeperPortrait,
  resolveZookeeperPositionAtTime,
  rowColToSector,
  sectorToHabitat,
  sectorToRowCol,
  type PredictedSectorHighlight,
  type SectorId,
  type ZooDifficulty,
  type ZooHabitatId,
  type ZooScene,
} from './zooEngine';
import type { ZooAnimalKind } from './zooSprites';

type ZoomFocus = 'all' | ZooHabitatId;

interface CameraViewport {
  viewX: number;
  viewY: number;
  zoom: number;
}

export interface CampaignStageResultSummary {
  won: boolean;
  earnedStars: 0 | 1 | 2 | 3;
  newlyUnlockedAnimals: ZooAnimalKind[];
  newlyUnlockedTool: TacticalToolId | null;
}

export interface WhereIsZookeeperGameProps extends GameStageProps {
  mode: 'campaign' | 'ranked';
  campaignStage?: CampaignStage | null;
  hasNextCampaignStage?: boolean;
  rankedDifficulty?: ZooDifficulty;
  progress: PlayerAdventureProgress;
  onToggleSound: () => void;
  onCampaignStageComplete?: (
    stage: CampaignStage,
    won: boolean,
    totalMisses: number,
    bestTimeMs: number | null,
  ) => CampaignStageResultSummary;
  onRankedRoundComplete?: (
    won: boolean,
    elapsedMs: number | null,
    misses: number,
  ) => { trophyDelta: number };
  onExitToHub: () => void;
  onAdvanceNextStage?: () => void;
}

const HABITAT_ZOOM_TARGETS: Record<ZoomFocus, CameraViewport> = {
  all: { viewX: 0, viewY: 0, zoom: 1 },
  savanna: { viewX: 0, viewY: 0, zoom: 2.15 },
  jungle: { viewX: DEFAULT_ZOO_WIDTH / 2, viewY: 0, zoom: 2.15 },
  polar: { viewX: 0, viewY: DEFAULT_ZOO_HEIGHT / 2, zoom: 2.15 },
  lagoon: { viewX: DEFAULT_ZOO_WIDTH / 2, viewY: DEFAULT_ZOO_HEIGHT / 2, zoom: 2.15 },
};

const HABITAT_ZOOM_OPTIONS: ReadonlyArray<{ id: ZoomFocus; label: string }> = [
  { id: 'all', label: 'Tout' },
  { id: 'savanna', label: 'Savane' },
  { id: 'jungle', label: 'Jungle' },
  { id: 'polar', label: 'Polaire' },
  { id: 'lagoon', label: 'Lagon' },
];

const HABITAT_LABELS: Record<ZooHabitatId, string> = {
  savanna: 'Savane',
  jungle: 'Jungle',
  polar: 'Polaire',
  lagoon: 'Lagon',
};

function clampCameraViewport(
  cam: CameraViewport,
  sceneWidth: number,
  sceneHeight: number,
): CameraViewport {
  if (cam.zoom <= 1) {
    return { viewX: 0, viewY: 0, zoom: 1 };
  }
  const viewW = sceneWidth / cam.zoom;
  const viewH = sceneHeight / cam.zoom;
  return {
    zoom: cam.zoom,
    viewX: Math.max(0, Math.min(sceneWidth - viewW, cam.viewX)),
    viewY: Math.max(0, Math.min(sceneHeight - viewH, cam.viewY)),
  };
}

function prefersReducedMotionNow(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const DEFAULT_PORTRAIT_SIZE_PX = 60;

const QUESTION_ORDER: ReadoutQuestionMeta[] = [
  {
    key: 'zookeeper_sector',
    label: 'Which grid sector contains the zookeeper?',
    optionLabels: Object.fromEntries(ALL_SECTORS.map((s) => [s, s])),
  },
];

function getInitialSeed(): number {
  if (typeof window !== 'undefined') {
    const raw = new URLSearchParams(window.location.search).get('seed');
    if (raw) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed >>> 0;
      }
    }
  }
  return ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 20261103;
}

export function WhereIsZookeeperGame({
  onDecisionUpdate,
  portraitSizePx = DEFAULT_PORTRAIT_SIZE_PX,
  mode,
  campaignStage = null,
  hasNextCampaignStage = false,
  rankedDifficulty = 'medium',
  progress,
  onToggleSound,
  onCampaignStageComplete,
  onRankedRoundComplete,
  onExitToHub,
  onAdvanceNextStage,
}: WhereIsZookeeperGameProps) {
  const initialDifficulty: ZooDifficulty =
    mode === 'campaign' && campaignStage ? campaignStage.difficulty : rankedDifficulty;
  const [difficulty, setDifficulty] = useState<ZooDifficulty>(initialDifficulty);

  const [scene, setScene] = useState<ZooScene>(() =>
    generateZooScene({
      width: DEFAULT_ZOO_WIDTH,
      height: DEFAULT_ZOO_HEIGHT,
      difficulty: initialDifficulty,
      seed: getInitialSeed(),
      zookeeperPose: 'bucket',
    }),
  );

  const [raceState, setRaceState] = useState<ZooRaceState>(() =>
    createInitialRaceState(scene.trueSector, { autostart: true }),
  );
  const [roundNumber, setRoundNumber] = useState(1);
  const [hoveredSector, setHoveredSector] = useState<SectorId | null>(null);
  const [topPredictions, setTopPredictions] = useState<PredictedSectorHighlight[]>([]);
  const [zoomFocus, setZoomFocus] = useState<ZoomFocus>('all');
  const [camera, setCamera] = useState<CameraViewport>(HABITAT_ZOOM_TARGETS.all);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [usedTools, setUsedTools] = useState<Record<TacticalToolId, boolean>>({
    radar: false,
    whistle: false,
    spyglass: false,
  });
  const [toolFeedback, setToolFeedback] = useState<string | null>(null);
  const [isWhistleFrozen, setIsWhistleFrozen] = useState(false);
  const [stageSummary, setStageSummary] = useState<CampaignStageResultSummary | null>(null);
  const [rankedTrophyDelta, setRankedTrophyDelta] = useState<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const portraitCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerSpanRef = useRef<HTMLSpanElement | null>(null);

  const sceneRef = useRef<ZooScene>(scene);
  sceneRef.current = scene;

  const raceStateRef = useRef<ZooRaceState>(raceState);
  raceStateRef.current = raceState;

  const hoveredSectorRef = useRef<SectorId | null>(hoveredSector);
  hoveredSectorRef.current = hoveredSector;

  const topPredictionsRef = useRef<PredictedSectorHighlight[]>(topPredictions);
  topPredictionsRef.current = topPredictions;

  const cameraRef = useRef<CameraViewport>(camera);
  cameraRef.current = camera;

  const soundEnabledRef = useRef<boolean>(progress.soundEnabled);
  soundEnabledRef.current = progress.soundEnabled;

  const roundStartRef = useRef<number>(performance.now());
  const roundResolvedRef = useRef<boolean>(false);
  const resolvedAnimTimeRef = useRef<number | null>(null);
  const resolvedZkAnimTimeRef = useRef<number | null>(null);
  const reducedMotionRef = useRef<boolean>(prefersReducedMotionNow());
  const scanInFlightRef = useRef<boolean>(false);
  const lastResponseRef = useRef<DecisionResponse | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const raceTimeoutRef = useRef<number | null>(null);
  const confettiPoolRef = useRef(createConfettiPool(36));
  const playLoopRafRef = useRef<number | null>(null);
  const animRafRef = useRef<number | null>(null);
  const pulsePhaseRef = useRef<number>(0);
  const difficultyRef = useRef<ZooDifficulty>(difficulty);
  difficultyRef.current = difficulty;
  const autoNextTimerRef = useRef<number | null>(null);
  const [autoNextCountdown, setAutoNextCountdown] = useState<number | null>(null);
  const handleNewZooRef = useRef<() => void>(() => {});

  // Whistle freeze timing state
  const zkFreezeUntilMsRef = useRef<number>(0);
  const zkFrozenAtSecRef = useRef<number>(0);
  const zkCumulativeFrozenSecRef = useRef<number>(0);
  const zkFreezeTimerRef = useRef<number | null>(null);

  // Campaign series accumulators
  const stageMissesRef = useRef<number>(0);
  const stageBestWinMsRef = useRef<number | null>(null);
  const stageSummaryRef = useRef<CampaignStageResultSummary | null>(stageSummary);
  stageSummaryRef.current = stageSummary;

  const dragStateRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    startViewX: number;
    startViewY: number;
    moved: boolean;
    pointerType: string;
  }>({
    pointerId: null,
    startX: 0,
    startY: 0,
    startViewX: 0,
    startViewY: 0,
    moved: false,
    pointerType: 'mouse',
  });
  const suppressNextClickRef = useRef<boolean>(false);

  const onDecisionUpdateRef = useRef(onDecisionUpdate);
  onDecisionUpdateRef.current = onDecisionUpdate;

  const paceMultiplier =
    mode === 'campaign' && campaignStage
      ? campaignStage.systemPaceMultiplier
      : getLeagueForTrophies(progress.trophies).paceBonus;
  const paceMultiplierRef = useRef<number>(paceMultiplier);
  paceMultiplierRef.current = paceMultiplier;

  const getCurrentAnimTimeSec = useCallback((): number => {
    if (reducedMotionRef.current) return 0;
    if (resolvedAnimTimeRef.current !== null) {
      return resolvedAnimTimeRef.current;
    }
    return Math.max(0, (performance.now() - roundStartRef.current) / 1000);
  }, []);

  const getZookeeperAnimTimeSec = useCallback((): number => {
    if (reducedMotionRef.current) return 0;
    if (resolvedZkAnimTimeRef.current !== null) {
      return resolvedZkAnimTimeRef.current;
    }
    const now = performance.now();
    if (now < zkFreezeUntilMsRef.current) {
      return zkFrozenAtSecRef.current;
    }
    const rawSec = Math.max(0, (now - roundStartRef.current) / 1000);
    return Math.max(0, rawSec - zkCumulativeFrozenSecRef.current);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.body) {
      document.body.dataset.state = raceState.phase;
    }
    if (typeof window !== 'undefined') {
      window.__ZOO_RACE_STATE__ = {
        actualSector: scene.trueSector,
        phase: raceState.phase,
        winner: raceState.winner,
        playerScore: raceState.playerScore,
        systemScore: raceState.systemScore,
      };
    }
  }, [
    raceState.systemScore,
    raceState.phase,
    raceState.playerScore,
    raceState.winner,
    scene.trueSector,
  ]);

  useLayoutEffect(() => {
    const pCanvas = portraitCanvasRef.current;
    if (!pCanvas) return;
    pCanvas.width = portraitSizePx;
    pCanvas.height = portraitSizePx;
    const ctx = pCanvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    renderZookeeperPortrait(ctx, portraitSizePx, 'bucket');
  }, [scene.seed, portraitSizePx]);

  const drawMainCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const currentScene = sceneRef.current;
    const currentRace = raceStateRef.current;
    const currentCam = cameraRef.current;
    const clientWidth =
      canvas.getBoundingClientRect().width || canvas.clientWidth || currentScene.width;
    const renderScale = resolveZooCanvasRenderScale(clientWidth);
    const targetW = currentScene.width * renderScale;
    const targetH = currentScene.height * renderScale;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const totalScale = renderScale * currentCam.zoom;
    ctx.setTransform(
      totalScale,
      0,
      0,
      totalScale,
      -currentCam.viewX * totalScale,
      -currentCam.viewY * totalScale,
    );
    ctx.imageSmoothingEnabled = false;

    renderZooScene(ctx, currentScene, {
      includeGrid: true,
      hoveredSector: hoveredSectorRef.current,
      missedSectors: currentRace.missedSectors as SectorId[],
      topPredictions: topPredictionsRef.current,
      revealTarget: currentRace.winner !== null,
      winnerMode: currentRace.winner,
      confetti: confettiPoolRef.current,
      pulsePhase: pulsePhaseRef.current,
      animTimeSec: getCurrentAnimTimeSec(),
      zookeeperAnimTimeSec: getZookeeperAnimTimeSec(),
    });
  }, [getCurrentAnimTimeSec, getZookeeperAnimTimeSec]);

  useLayoutEffect(() => {
    drawMainCanvas();
  }, [drawMainCanvas, scene, hoveredSector, raceState, topPredictions, camera]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return undefined;
    const obs = new ResizeObserver(() => {
      const nextScale = resolveZooCanvasRenderScale(
        canvas.getBoundingClientRect().width || canvas.clientWidth,
      );
      if (canvas.width !== sceneRef.current.width * nextScale) {
        drawMainCanvas();
      }
    });
    obs.observe(canvas);
    return () => obs.disconnect();
  }, [drawMainCanvas]);

  const stopPlayAnimationLoop = useCallback(() => {
    if (playLoopRafRef.current !== null) {
      window.cancelAnimationFrame(playLoopRafRef.current);
      playLoopRafRef.current = null;
    }
  }, []);

  const startPlayAnimationLoop = useCallback(() => {
    stopPlayAnimationLoop();
    if (reducedMotionRef.current) return;

    const tick = () => {
      if (roundResolvedRef.current) {
        playLoopRafRef.current = null;
        return;
      }
      drawMainCanvas();
      playLoopRafRef.current = window.requestAnimationFrame(tick);
    };
    playLoopRafRef.current = window.requestAnimationFrame(tick);
  }, [drawMainCanvas, stopPlayAnimationLoop]);

  const stopCelebrationLoop = useCallback(() => {
    if (animRafRef.current !== null) {
      window.cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
  }, []);

  const startOutcomeAnimationLoop = useCallback(
    (durationMs: number = 1400) => {
      stopPlayAnimationLoop();
      stopCelebrationLoop();
      let prevTime = performance.now();
      const startedAt = prevTime;

      const step = (now: number) => {
        const dt = (now - prevTime) / 1000;
        prevTime = now;
        pulsePhaseRef.current = ((now - startedAt) / 900) % 1;
        const activeConfetti = stepConfettiPool(confettiPoolRef.current, dt);
        drawMainCanvas();

        if (activeConfetti > 0 || now - startedAt < durationMs) {
          animRafRef.current = window.requestAnimationFrame(step);
        } else {
          animRafRef.current = null;
        }
      };

      animRafRef.current = window.requestAnimationFrame(step);
    },
    [drawMainCanvas, stopCelebrationLoop, stopPlayAnimationLoop],
  );

  const triggerRoundAutoContinue = useCallback(() => {
    if (autoNextTimerRef.current !== null) {
      window.clearInterval(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
    setAutoNextCountdown(3);
    let remaining = 3;
    const interval = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setAutoNextCountdown(remaining);
      } else {
        window.clearInterval(interval);
        autoNextTimerRef.current = null;
        setAutoNextCountdown(null);
        handleNewZooRef.current();
      }
    }, 1000);
    autoNextTimerRef.current = interval;
  }, []);

  const finalizeRoundOutcome = useCallback(
    (nextRaceState: ZooRaceState, won: boolean, elapsedMs: number | null) => {
      if (won) {
        playWinSound(soundEnabledRef.current);
      } else {
        playSystemWinSound(soundEnabledRef.current);
      }

      if (mode === 'campaign' && campaignStage) {
        const winsNeeded = campaignStage.winsNeeded;
        const totalMisses = stageMissesRef.current + nextRaceState.missedSectors.length;
        stageMissesRef.current = totalMisses;
        if (won && elapsedMs !== null) {
          stageBestWinMsRef.current =
            stageBestWinMsRef.current !== null
              ? Math.min(stageBestWinMsRef.current, elapsedMs)
              : elapsedMs;
        }

        const seriesComplete =
          nextRaceState.playerScore >= winsNeeded ||
          nextRaceState.systemScore >= winsNeeded;

        if (seriesComplete) {
          const playerWonStage = nextRaceState.playerScore >= winsNeeded;
          if (onCampaignStageComplete) {
            const summary = onCampaignStageComplete(
              campaignStage,
              playerWonStage,
              totalMisses,
              stageBestWinMsRef.current,
            );
            setStageSummary(summary);
          }
          return;
        }
        // Multi-round series continues
        triggerRoundAutoContinue();
        return;
      }

      // Ranked mode
      if (mode === 'ranked' && onRankedRoundComplete) {
        const { trophyDelta } = onRankedRoundComplete(
          won,
          elapsedMs,
          nextRaceState.missedSectors.length,
        );
        setRankedTrophyDelta(trophyDelta);
      }
      triggerRoundAutoContinue();
    },
    [
      campaignStage,
      mode,
      onCampaignStageComplete,
      onRankedRoundComplete,
      triggerRoundAutoContinue,
    ],
  );

  const finalizeRoundOutcomeRef = useRef(finalizeRoundOutcome);
  finalizeRoundOutcomeRef.current = finalizeRoundOutcome;

  // Live elapsed timer & silent System search updated via interval
  useEffect(() => {
    let lastText = '';
    window.__ZOO_ROUND_START_MS__ = roundStartRef.current;

    const tick = () => {
      const now = performance.now();
      if (!roundResolvedRef.current) {
        const curScene = sceneRef.current;
        const animTime = getCurrentAnimTimeSec();
        const zkAnimTime = getZookeeperAnimTimeSec();
        const silentPos = resolveZookeeperPositionAtTime(curScene, zkAnimTime);
        const liveSector = pointToSector(silentPos.x, silentPos.y, curScene.width, curScene.height);

        const searchResult = stepSystemSearch(
          raceStateRef.current,
          now,
          liveSector,
          difficultyRef.current,
          paceMultiplierRef.current,
        );
        raceStateRef.current = searchResult.state;

        if (searchResult.event === 'system_win') {
          setRaceState(searchResult.state);
          resolvedAnimTimeRef.current = animTime;
          resolvedZkAnimTimeRef.current = zkAnimTime;
          roundResolvedRef.current = true;
          if (timerSpanRef.current && searchResult.state.systemElapsedMs) {
            const elapsedSec = Math.max(0.1, searchResult.state.systemElapsedMs / 1000);
            timerSpanRef.current.textContent = `${elapsedSec.toFixed(1)}s`;
          }
          cameraRef.current = HABITAT_ZOOM_TARGETS.all;
          setZoomFocus('all');
          setCamera(HABITAT_ZOOM_TARGETS.all);
          startOutcomeAnimationLoop(1200);
          finalizeRoundOutcomeRef.current(
            searchResult.state,
            false,
            searchResult.state.systemElapsedMs ?? null,
          );
        }

        if (timerSpanRef.current) {
          const elapsedSec = Math.max(0, (now - roundStartRef.current) / 1000);
          const formatted = `${elapsedSec.toFixed(1)}s`;
          if (formatted !== lastText) {
            lastText = formatted;
            timerSpanRef.current.textContent = formatted;
          }
        }
      }
    };

    const intervalId = window.setInterval(tick, 100);
    return () => window.clearInterval(intervalId);
  }, [getCurrentAnimTimeSec, getZookeeperAnimTimeSec, startOutcomeAnimationLoop]);

  const runGeminiScan = useCallback(
    async (targetScene: ZooScene) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      scanInFlightRef.current = true;

      const offscreen = document.createElement('canvas');
      offscreen.width = targetScene.width;
      offscreen.height = targetScene.height;
      const offCtx = offscreen.getContext('2d');
      if (!offCtx) {
        scanInFlightRef.current = false;
        return;
      }
      offCtx.imageSmoothingEnabled = false;
      renderZooScene(offCtx, targetScene, {
        includeGrid: true,
        animTimeSec: getCurrentAnimTimeSec(),
        zookeeperAnimTimeSec: getZookeeperAnimTimeSec(),
      });

      const dataUrl = offscreen.toDataURL('image/png');
      const base64Png = dataUrl.replace(/^data:image\/png;base64,/, '');

      const request: DecisionRequest = {
        model: 'gemini-decision-2',
        input: [
          { type: 'text', text: ZOOKEEPER_VISION_PROMPT },
          {
            type: 'image',
            data: base64Png,
            mime_type: 'image/png',
            resolution: 'high',
          },
        ],
        questions: ZOOKEEPER_QUESTIONS,
      };

      onDecisionUpdateRef.current({
        request,
        response: lastResponseRef.current,
        questionOrder: QUESTION_ORDER,
        isPending: true,
        error: null,
      });

      try {
        const response = await createDecision(request, controller.signal);
        if (controller.signal.aborted) return;

        scanInFlightRef.current = false;
        lastResponseRef.current = response;

        const elapsedMs = Math.max(10, performance.now() - roundStartRef.current);
        const resolved = applyDecisionResponse(
          raceStateRef.current,
          response,
          elapsedMs,
        );
        raceStateRef.current = resolved.state;
        setRaceState(resolved.state);

        const sectorAns = response.answers?.zookeeper_sector;
        if (sectorAns?.type === 'choice') {
          const ranked = getTopPredictedSectors(sectorAns.probabilities, 3);
          topPredictionsRef.current = ranked;
          setTopPredictions(ranked);
        } else {
          topPredictionsRef.current = [];
          setTopPredictions([]);
        }

        onDecisionUpdateRef.current({
          request,
          response,
          questionOrder: QUESTION_ORDER,
          isPending: false,
          error: null,
        });
      } catch (err) {
        if (controller.signal.aborted) {
          if (abortControllerRef.current === controller) {
            scanInFlightRef.current = false;
          }
          return;
        }
        scanInFlightRef.current = false;
        onDecisionUpdateRef.current({
          request,
          response: lastResponseRef.current,
          questionOrder: QUESTION_ORDER,
          isPending: false,
          error:
            err instanceof Error
              ? err.message
              : 'System scan failed.',
        });
      }
    },
    [getCurrentAnimTimeSec, getZookeeperAnimTimeSec],
  );

  const scheduleHeadStartScan = useCallback(
    (targetScene: ZooScene) => {
      if (raceTimeoutRef.current !== null) {
        window.clearTimeout(raceTimeoutRef.current);
        raceTimeoutRef.current = null;
      }

      onDecisionUpdateRef.current({
        request: {
          model: 'gemini-decision-2',
          input: [{ type: 'text', text: ZOOKEEPER_VISION_PROMPT }],
          questions: ZOOKEEPER_QUESTIONS,
        },
        response: null,
        questionOrder: QUESTION_ORDER,
        isPending: false,
        error: null,
      });

      raceTimeoutRef.current = window.setTimeout(() => {
        raceTimeoutRef.current = null;
        if (!roundResolvedRef.current) {
          void runGeminiScan(targetScene);
        }
      }, RACE_HEAD_START_MS);
    },
    [runGeminiScan],
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      reducedMotionRef.current = mq.matches;
      if (mq.matches) {
        stopPlayAnimationLoop();
        drawMainCanvas();
      } else if (!roundResolvedRef.current) {
        startPlayAnimationLoop();
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [drawMainCanvas, startPlayAnimationLoop, stopPlayAnimationLoop]);

  const initialSceneRef = useRef(scene);
  useEffect(() => {
    roundResolvedRef.current = false;
    resolvedAnimTimeRef.current = null;
    resolvedZkAnimTimeRef.current = null;
    roundStartRef.current = performance.now();
    if (timerSpanRef.current) {
      timerSpanRef.current.textContent = '0.0s';
    }
    startPlayAnimationLoop();
    scheduleHeadStartScan(initialSceneRef.current);

    return () => {
      stopPlayAnimationLoop();
      stopCelebrationLoop();
      abortControllerRef.current?.abort();
      if (raceTimeoutRef.current !== null) {
        window.clearTimeout(raceTimeoutRef.current);
        raceTimeoutRef.current = null;
      }
      if (autoNextTimerRef.current !== null) {
        window.clearInterval(autoNextTimerRef.current);
        autoNextTimerRef.current = null;
      }
      if (zkFreezeTimerRef.current !== null) {
        window.clearTimeout(zkFreezeTimerRef.current);
        zkFreezeTimerRef.current = null;
      }
    };
  }, [
    scheduleHeadStartScan,
    startPlayAnimationLoop,
    stopCelebrationLoop,
    stopPlayAnimationLoop,
  ]);

  const startNewRound = useCallback(
    (nextDifficulty: ZooDifficulty, prevSector: SectorId, fullResetSeries: boolean = false) => {
      if (autoNextTimerRef.current !== null) {
        window.clearInterval(autoNextTimerRef.current);
        autoNextTimerRef.current = null;
      }
      setAutoNextCountdown(null);
      if (zkFreezeTimerRef.current !== null) {
        window.clearTimeout(zkFreezeTimerRef.current);
        zkFreezeTimerRef.current = null;
      }
      zkFreezeUntilMsRef.current = 0;
      zkFrozenAtSecRef.current = 0;
      zkCumulativeFrozenSecRef.current = 0;
      setIsWhistleFrozen(false);

      stopPlayAnimationLoop();
      stopCelebrationLoop();
      clearConfettiPool(confettiPoolRef.current);
      pulsePhaseRef.current = 0;
      abortControllerRef.current?.abort();
      scanInFlightRef.current = false;
      if (raceTimeoutRef.current !== null) {
        window.clearTimeout(raceTimeoutRef.current);
        raceTimeoutRef.current = null;
      }

      const nextSeed = ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 1;
      const nextScene = generateZooScene({
        width: DEFAULT_ZOO_WIDTH,
        height: DEFAULT_ZOO_HEIGHT,
        difficulty: nextDifficulty,
        seed: nextSeed,
        avoidSector: prevSector,
        zookeeperPose: 'bucket',
      });

      roundResolvedRef.current = false;
      resolvedAnimTimeRef.current = null;
      resolvedZkAnimTimeRef.current = null;
      roundStartRef.current = performance.now();
      window.__ZOO_ROUND_START_MS__ = roundStartRef.current;
      if (timerSpanRef.current) {
        timerSpanRef.current.textContent = '0.0s';
      }

      lastResponseRef.current = null;
      const baseRaceState = fullResetSeries
        ? createInitialRaceState(nextScene.trueSector, { autostart: true })
        : startRaceRound(raceStateRef.current, nextScene.trueSector);

      if (fullResetSeries) {
        stageMissesRef.current = 0;
        stageBestWinMsRef.current = null;
        setStageSummary(null);
        setRoundNumber(1);
      } else {
        setRoundNumber((r) => r + 1);
      }

      setRankedTrophyDelta(null);
      setUsedTools({ radar: false, whistle: false, spyglass: false });
      setToolFeedback(null);

      sceneRef.current = nextScene;
      raceStateRef.current = baseRaceState;
      hoveredSectorRef.current = null;
      topPredictionsRef.current = [];
      cameraRef.current = HABITAT_ZOOM_TARGETS.all;

      setScene(nextScene);
      setRaceState(baseRaceState);
      setHoveredSector(null);
      setTopPredictions([]);
      setZoomFocus('all');
      setCamera(HABITAT_ZOOM_TARGETS.all);

      startPlayAnimationLoop();
      scheduleHeadStartScan(nextScene);
    },
    [
      scheduleHeadStartScan,
      startPlayAnimationLoop,
      stopCelebrationLoop,
      stopPlayAnimationLoop,
    ],
  );

  const handleNewZoo = useCallback(() => {
    const shouldFullReset = mode === 'campaign' && stageSummaryRef.current !== null;
    startNewRound(difficultyRef.current, sceneRef.current.trueSector, shouldFullReset);
  }, [mode, startNewRound]);
  handleNewZooRef.current = handleNewZoo;

  const handleDifficultyChange = useCallback(
    (nextDiff: ZooDifficulty) => {
      if (nextDiff === difficulty || mode === 'campaign') return;
      setDifficulty(nextDiff);
      startNewRound(nextDiff, sceneRef.current.trueSector, false);
    },
    [difficulty, mode, startNewRound],
  );

  const handleSelectZoomFocus = useCallback((focus: ZoomFocus) => {
    setZoomFocus(focus);
    const nextCam = HABITAT_ZOOM_TARGETS[focus];
    cameraRef.current = nextCam;
    setCamera(nextCam);
    setHoveredSector(null);
  }, []);

  const handleUseTool = useCallback(
    (toolId: TacticalToolId) => {
      if (roundResolvedRef.current) return;
      if (!isToolUnlocked(progress, toolId) || usedTools[toolId]) return;

      const curScene = sceneRef.current;
      const zkAnimTime = getZookeeperAnimTimeSec();
      const liveZk = resolveZookeeperPositionAtTime(curScene, zkAnimTime);
      const liveSector = pointToSector(liveZk.x, liveZk.y, curScene.width, curScene.height);

      setUsedTools((prev) => ({ ...prev, [toolId]: true }));

      if (toolId === 'radar') {
        playRadarSound(soundEnabledRef.current);
        const candidates = ALL_SECTORS.filter(
          (sec) => sec !== liveSector && !raceStateRef.current.missedSectors.includes(sec),
        );
        const shuffled = [...candidates].sort(() => Math.random() - 0.5);
        const eliminated = shuffled.slice(0, 4);
        const nextMissed = [...raceStateRef.current.missedSectors, ...eliminated];
        const nextRace = {
          ...raceStateRef.current,
          missedSectors: nextMissed,
        };
        raceStateRef.current = nextRace;
        setRaceState(nextRace);
        setToolFeedback(
          eliminated.length > 0
            ? `Radar : ${eliminated.length} cases vides éliminées`
            : 'Radar : aucun secteur supplémentaire à éliminer',
        );
        return;
      }

      if (toolId === 'whistle') {
        playWhistleSound(soundEnabledRef.current);
        const now = performance.now();
        const freezeMs = 2500;
        zkFrozenAtSecRef.current = zkAnimTime;
        zkFreezeUntilMsRef.current = now + freezeMs;
        zkCumulativeFrozenSecRef.current += freezeMs / 1000;
        setIsWhistleFrozen(true);
        setToolFeedback('Sifflet : le gardien est figé pendant 2,5 secondes');
        if (zkFreezeTimerRef.current !== null) {
          window.clearTimeout(zkFreezeTimerRef.current);
        }
        zkFreezeTimerRef.current = window.setTimeout(() => {
          setIsWhistleFrozen(false);
          zkFreezeTimerRef.current = null;
        }, freezeMs);
        return;
      }

      if (toolId === 'spyglass') {
        playSpyglassSound(soundEnabledRef.current);
        const targetHabitat = sectorToHabitat(liveSector);
        handleSelectZoomFocus(targetHabitat);
        setToolFeedback(`Longue-vue : gardien repéré vers ${HABITAT_LABELS[targetHabitat]}`);
      }
    },
    [getZookeeperAnimTimeSec, handleSelectZoomFocus, progress, usedTools],
  );

  const submitHumanSectorGuess = useCallback(
    (guessedSector: SectorId) => {
      if (roundResolvedRef.current) return;

      const elapsedMs = Math.max(10, performance.now() - roundStartRef.current);
      const winAnimTime = getCurrentAnimTimeSec();
      const zkAnimTime = getZookeeperAnimTimeSec();
      const currentScene = sceneRef.current;
      const liveZk = resolveZookeeperPositionAtTime(currentScene, zkAnimTime);
      const liveSector = pointToSector(liveZk.x, liveZk.y, currentScene.width, currentScene.height);

      const result = applyHumanSectorClick(
        raceStateRef.current,
        guessedSector,
        elapsedMs,
        liveSector,
      );
      if (result.event === 'ignored') return;

      raceStateRef.current = result.state;
      setRaceState(result.state);

      if (result.event === 'miss') {
        playMissSound(soundEnabledRef.current);
        return;
      }

      if (result.event === 'player_win') {
        resolvedAnimTimeRef.current = winAnimTime;
        resolvedZkAnimTimeRef.current = zkAnimTime;
        roundResolvedRef.current = true;
        if (raceTimeoutRef.current !== null) {
          window.clearTimeout(raceTimeoutRef.current);
          raceTimeoutRef.current = null;
        }
        if (timerSpanRef.current) {
          const secs = Math.max(0.1, (result.state.playerTimeMs ?? elapsedMs) / 1000);
          timerSpanRef.current.textContent = `${secs.toFixed(1)}s`;
        }

        spawnConfettiBurst(
          confettiPoolRef.current,
          liveZk.x,
          liveZk.y - 24,
        );
        cameraRef.current = HABITAT_ZOOM_TARGETS.all;
        setZoomFocus('all');
        setCamera(HABITAT_ZOOM_TARGETS.all);
        startOutcomeAnimationLoop(1500);

        finalizeRoundOutcomeRef.current(
          result.state,
          true,
          result.state.playerTimeMs ?? elapsedMs,
        );

        if (!scanInFlightRef.current && topPredictionsRef.current.length === 0) {
          void runGeminiScan(currentScene);
        }
      }
    },
    [
      getCurrentAnimTimeSec,
      getZookeeperAnimTimeSec,
      runGeminiScan,
      startOutcomeAnimationLoop,
    ],
  );

  const handleZoomIn = useCallback(() => {
    setCamera((prev) => {
      const nextZoom = Math.min(2.8, Number((prev.zoom + 0.35).toFixed(2)));
      const sceneW = sceneRef.current.width;
      const sceneH = sceneRef.current.height;
      const centerX = prev.zoom <= 1 ? sceneW * 0.5 : prev.viewX + (sceneW / prev.zoom) * 0.5;
      const centerY = prev.zoom <= 1 ? sceneH * 0.5 : prev.viewY + (sceneH / prev.zoom) * 0.5;
      const newW = sceneW / nextZoom;
      const newH = sceneH / nextZoom;
      const nextCam = clampCameraViewport(
        {
          zoom: nextZoom,
          viewX: centerX - newW * 0.5,
          viewY: centerY - newH * 0.5,
        },
        sceneW,
        sceneH,
      );
      cameraRef.current = nextCam;
      return nextCam;
    });
  }, []);

  const handleZoomOut = useCallback(() => {
    setCamera((prev) => {
      const nextZoom = Math.max(1, Number((prev.zoom - 0.35).toFixed(2)));
      if (nextZoom <= 1.02) {
        setZoomFocus('all');
        cameraRef.current = HABITAT_ZOOM_TARGETS.all;
        return HABITAT_ZOOM_TARGETS.all;
      }
      const sceneW = sceneRef.current.width;
      const sceneH = sceneRef.current.height;
      const centerX = prev.viewX + (sceneW / prev.zoom) * 0.5;
      const centerY = prev.viewY + (sceneH / prev.zoom) * 0.5;
      const newW = sceneW / nextZoom;
      const newH = sceneH / nextZoom;
      const nextCam = clampCameraViewport(
        {
          zoom: nextZoom,
          viewX: centerX - newW * 0.5,
          viewY: centerY - newH * 0.5,
        },
        sceneW,
        sceneH,
      );
      cameraRef.current = nextCam;
      return nextCam;
    });
  }, []);

  const handleCanvasWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const zoomDelta = e.deltaY < 0 ? 0.25 : -0.25;
      setCamera((prev) => {
        const nextZoom = Math.max(1, Math.min(2.8, Number((prev.zoom + zoomDelta).toFixed(2))));
        if (nextZoom <= 1.02) {
          setZoomFocus('all');
          cameraRef.current = HABITAT_ZOOM_TARGETS.all;
          return HABITAT_ZOOM_TARGETS.all;
        }
        const canvas = canvasRef.current;
        if (!canvas) return prev;
        const rect = canvas.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return prev;

        const mouseFracX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const mouseFracY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

        const sceneW = sceneRef.current.width;
        const sceneH = sceneRef.current.height;

        const currentW = sceneW / prev.zoom;
        const currentH = sceneH / prev.zoom;
        const targetWorldX = prev.viewX + mouseFracX * currentW;
        const targetWorldY = prev.viewY + mouseFracY * currentH;

        const nextW = sceneW / nextZoom;
        const nextH = sceneH / nextZoom;
        const nextCam = clampCameraViewport(
          {
            zoom: nextZoom,
            viewX: targetWorldX - mouseFracX * nextW,
            viewY: targetWorldY - mouseFracY * nextH,
          },
          sceneW,
          sceneH,
        );
        cameraRef.current = nextCam;
        return nextCam;
      });
    },
    [],
  );

  const getSectorFromPointer = useCallback(
    (clientX: number, clientY: number): SectorId | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const currentCam = cameraRef.current;
      const viewW = scene.width / currentCam.zoom;
      const viewH = scene.height / currentCam.zoom;
      const relX = currentCam.viewX + ((clientX - rect.left) / rect.width) * viewW;
      const relY = currentCam.viewY + ((clientY - rect.top) / rect.height) * viewH;
      return pointToSector(relX, relY, scene.width, scene.height);
    },
    [scene.height, scene.width],
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;
        return;
      }
      const sector = getSectorFromPointer(e.clientX, e.clientY);
      if (sector) {
        submitHumanSectorGuess(sector);
      }
    },
    [getSectorFromPointer, submitHumanSectorGuess],
  );

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (cameraRef.current.zoom <= 1 || raceStateRef.current.winner !== null) {
        dragStateRef.current.pointerId = null;
        return;
      }
      dragStateRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startViewX: cameraRef.current.viewX,
        startViewY: cameraRef.current.viewY,
        moved: false,
        pointerType: e.pointerType,
      };
      if (e.currentTarget.setPointerCapture) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors
        }
      }
    },
    [],
  );

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const drag = dragStateRef.current;
      if (drag.pointerId === e.pointerId && cameraRef.current.zoom > 1) {
        const dxScreen = e.clientX - drag.startX;
        const dyScreen = e.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dxScreen, dyScreen) >= 8) {
          drag.moved = true;
          setIsDraggingCanvas(true);
          setHoveredSector(null);
        }
        if (drag.moved) {
          const canvas = canvasRef.current;
          if (canvas) {
            const rect = canvas.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              const viewW = scene.width / cameraRef.current.zoom;
              const viewH = scene.height / cameraRef.current.zoom;
              const nextCam = clampCameraViewport(
                {
                  zoom: cameraRef.current.zoom,
                  viewX: drag.startViewX - (dxScreen / rect.width) * viewW,
                  viewY: drag.startViewY - (dyScreen / rect.height) * viewH,
                },
                scene.width,
                scene.height,
              );
              cameraRef.current = nextCam;
              setCamera(nextCam);
            }
          }
          return;
        }
      }

      if (e.pointerType === 'touch') {
        return;
      }
      const sector = getSectorFromPointer(e.clientX, e.clientY);
      setHoveredSector((prev) => (prev === sector ? prev : sector));
    },
    [getSectorFromPointer, scene.height, scene.width],
  );

  const handleCanvasPointerUpOrCancel = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const drag = dragStateRef.current;
      if (drag.pointerId === e.pointerId) {
        if (drag.moved) {
          suppressNextClickRef.current = true;
        }
        drag.pointerId = null;
        drag.moved = false;
        setIsDraggingCanvas(false);
      }
      if (e.pointerType === 'touch') {
        setHoveredSector(null);
      }
    },
    [],
  );

  const handleCanvasKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLCanvasElement>) => {
      if (raceStateRef.current.winner !== null && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        e.stopPropagation();
        if (!stageSummaryRef.current) {
          handleNewZoo();
        }
        return;
      }
      const current = hoveredSector ?? 'B2';
      const { row, col } = sectorToRowCol(current);
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHoveredSector(rowColToSector(row - 1, col));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHoveredSector(rowColToSector(row + 1, col));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setHoveredSector(rowColToSector(row, col - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setHoveredSector(rowColToSector(row, col + 1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        submitHumanSectorGuess(current);
      }
    },
    [handleNewZoo, hoveredSector, submitHumanSectorGuess],
  );

  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (raceStateRef.current.winner === null) return;
      if (stageSummaryRef.current !== null) return;
      if (e.defaultPrevented || e.repeat) return;
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target instanceof Element ? e.target : null;
      if (
        target?.closest(
          'button, a, input, select, textarea, [role="button"], [role="tab"], [contenteditable="true"], .api-drawer',
        )
      ) {
        return;
      }
      e.preventDefault();
      handleNewZoo();
    };
    window.addEventListener('keydown', onWindowKeyDown);
    return () => window.removeEventListener('keydown', onWindowKeyDown);
  }, [handleNewZoo]);

  const currentLeague = getLeagueForTrophies(progress.trophies);
  const toolbarSubtitle =
    mode === 'campaign' && campaignStage
      ? `Étape ${campaignStage.number} · ${campaignStage.title}${
          campaignStage.winsNeeded > 1
            ? ` · Manche ${roundNumber} (sur ${campaignStage.winsNeeded * 2 - 1})`
            : ''
        }`
      : `Duel classé · ${currentLeague.name} · ${progress.trophies} trophées`;

  return (
    <div className="game-stage-root" data-game="zookeeper">
      <div className="game-toolbar">
        <div className="game-toolbar-left">
          <canvas
            ref={portraitCanvasRef}
            className="zookeeper-portrait"
            width={portraitSizePx}
            height={portraitSizePx}
            aria-label="Portrait pixel du gardien du zoo"
            data-testid="zookeeper-portrait-canvas"
          />
          <div>
            <h2 className="game-toolbar-title">
              {mode === 'campaign' && campaignStage
                ? campaignStage.title
                : 'Duel contre le Système'}
            </h2>
            <p className="meta-inline tabular-nums">{toolbarSubtitle}</p>
          </div>
        </div>

        <div className="meta-inline tabular-nums game-toolbar-stats">
          <span>
            Temps{' '}
            <span
              ref={timerSpanRef}
              className="tabular-nums game-stat-strong"
              data-testid="race-timer"
            >
              0.0s
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span data-testid="race-scoreboard">
            Vous <span className="game-stat-strong">{raceState.playerScore}</span> –{' '}
            <span className="game-stat-strong">{raceState.systemScore}</span> Système
            {mode === 'campaign' && campaignStage && campaignStage.winsNeeded > 1
              ? ` (objectif ${campaignStage.winsNeeded})`
              : ''}
          </span>
          <button
            type="button"
            className="btn-sound-toggle"
            onClick={onToggleSound}
            aria-label={progress.soundEnabled ? 'Couper le son' : 'Activer le son'}
            title={progress.soundEnabled ? 'Son activé' : 'Son coupé'}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {progress.soundEnabled ? 'volume_up' : 'volume_off'}
            </span>
          </button>
        </div>
      </div>

      <div
        className={`game-canvas-frame${camera.zoom > 1 ? ' is-zoomed' : ''}${
          isDraggingCanvas ? ' is-dragging' : ''
        }`}
      >
        <canvas
          ref={canvasRef}
          className={raceState.winner !== null ? 'is-resolved' : undefined}
          width={DEFAULT_ZOO_WIDTH * 2}
          height={DEFAULT_ZOO_HEIGHT * 2}
          data-testid="zookeeper-canvas"
          tabIndex={0}
          aria-label="Carte interactive du zoo divisée en secteurs A1 à D4"
          onClick={handleCanvasClick}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUpOrCancel}
          onPointerCancel={handleCanvasPointerUpOrCancel}
          onPointerLeave={() => setHoveredSector(null)}
          onKeyDown={handleCanvasKeyDown}
          onWheel={handleCanvasWheel}
        />

        {camera.zoom > 1 && raceState.winner === null && (
          <button
            type="button"
            className="canvas-zoom-reset-btn"
            onClick={() => handleSelectZoomFocus('all')}
            aria-label="Réinitialiser le zoom sur le zoo complet"
            data-testid="reset-zoom-btn"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              zoom_out_map
            </span>
            <span>1× Vue complète</span>
          </button>
        )}

        {raceState.winner !== null && stageSummary && mode === 'campaign' && (
          <div className="zoo-outcome-overlay">
            <div
              className="zoo-outcome-card zoo-stage-summary-card tabular-nums"
              role="status"
              aria-live="polite"
              data-testid="stage-summary-banner"
            >
              <div className="summary-stars-row" aria-label={`${stageSummary.earnedStars} étoiles obtenues`}>
                {[1, 2, 3].map((idx) => (
                  <span
                    key={idx}
                    className={`material-symbols-outlined summary-star${
                      stageSummary.earnedStars >= idx ? ' is-earned' : ''
                    }`}
                    aria-hidden="true"
                  >
                    star
                  </span>
                ))}
              </div>

              <div className="zoo-outcome-title">
                {stageSummary.won ? 'Étape réussie !' : 'Le Système remporte l’étape'}
              </div>

              <p className="zoo-outcome-detail">
                {stageSummary.won
                  ? `Score ${raceState.playerScore} – ${raceState.systemScore} · ${stageSummary.earnedStars} / 3 étoiles`
                  : `Score ${raceState.playerScore} – ${raceState.systemScore} · Réessayez pour débloquer la suite`}
              </p>

              {(stageSummary.newlyUnlockedAnimals.length > 0 || stageSummary.newlyUnlockedTool) && (
                <div className="summary-unlocks">
                  {stageSummary.newlyUnlockedAnimals.map((animalKind) => {
                    const info = ANIMAL_GUIDE.find((a) => a.kind === animalKind);
                    return (
                      <span key={animalKind} className="summary-unlock-line">
                        Nouvelle espèce : {info?.name ?? animalKind}
                      </span>
                    );
                  })}
                  {stageSummary.newlyUnlockedTool && (
                    <span className="summary-unlock-line">
                      Outil débloqué :{' '}
                      {TACTICAL_TOOLS.find((t) => t.id === stageSummary.newlyUnlockedTool)?.name}
                    </span>
                  )}
                </div>
              )}

              <div className="summary-actions-row">
                {stageSummary.won && hasNextCampaignStage && onAdvanceNextStage ? (
                  <button
                    type="button"
                    className="btn-primary zoo-outcome-cta"
                    onClick={onAdvanceNextStage}
                    data-testid="next-stage-btn"
                  >
                    <span>Étape suivante</span>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-primary zoo-outcome-cta"
                    onClick={handleNewZoo}
                    data-testid="replay-stage-btn"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      refresh
                    </span>
                    <span>Rejouer l’étape</span>
                  </button>
                )}

                <button
                  type="button"
                  className="btn-tonal zoo-outcome-secondary"
                  onClick={onExitToHub}
                  data-testid="back-to-map-btn"
                >
                  <span>Carte de campagne</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {raceState.winner !== null && !stageSummary && (
          <div className="zoo-outcome-overlay">
            <div
              className="zoo-outcome-card tabular-nums"
              role="status"
              aria-live="polite"
              data-testid="outcome-banner"
              data-winner={raceState.winner}
            >
              <span
                className={`zoo-outcome-icon-badge ${
                  raceState.winner === 'player' ? 'is-player' : 'is-system'
                }`}
                aria-hidden="true"
              >
                <span className="material-symbols-outlined">
                  {raceState.winner === 'player' ? 'emoji_events' : 'bolt'}
                </span>
              </span>

              <div className="zoo-outcome-title">
                {formatOutcomeTitle(raceState)}
              </div>

              <p className="zoo-outcome-detail">
                {formatOutcomeDetail(raceState)}
              </p>

              {mode === 'ranked' && rankedTrophyDelta !== null && (
                <p className={`ranked-delta-line ${rankedTrophyDelta >= 0 ? 'is-pos' : 'is-neg'}`}>
                  {rankedTrophyDelta >= 0 ? `+${rankedTrophyDelta}` : rankedTrophyDelta} trophées
                </p>
              )}

              {autoNextCountdown !== null && (
                <p className="zoo-outcome-countdown" aria-live="polite">
                  {mode === 'campaign'
                    ? `Prochaine manche dans ${autoNextCountdown}s…`
                    : `Prochain duel dans ${autoNextCountdown}s…`}
                </p>
              )}

              <div className="summary-actions-row">
                <button
                  type="button"
                  className="btn-primary zoo-outcome-cta"
                  onClick={handleNewZoo}
                  data-testid="new-zoo-btn"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    skip_next
                  </span>
                  <span>{mode === 'campaign' ? 'Manche suivante' : 'Duel suivant'}</span>
                </button>
                <button
                  type="button"
                  className="btn-tonal zoo-outcome-secondary"
                  onClick={onExitToHub}
                >
                  <span>Quitter</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tactical Tools & Status Feedback */}
      <div className="game-tactical-bar" aria-label="Outils d'éclaireur">
        <span className="game-zoom-label">Outils</span>
        <div className="tactical-tools-group">
          {TACTICAL_TOOLS.map((tool) => {
            const unlocked = isToolUnlocked(progress, tool.id);
            const used = usedTools[tool.id];
            const disabled = !unlocked || used || raceState.winner !== null;
            return (
              <button
                key={tool.id}
                type="button"
                className={`btn-tactical-tool${!unlocked ? ' is-locked' : ''}${
                  used ? ' is-used' : ''
                }${tool.id === 'whistle' && isWhistleFrozen ? ' is-active-fx' : ''}`}
                disabled={disabled}
                onClick={() => handleUseTool(tool.id)}
                title={unlocked ? tool.description : `Débloqué à l’étape ${tool.unlockStageNumber}`}
                data-testid={`tool-${tool.id}`}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {unlocked ? tool.icon : 'lock'}
                </span>
                <span>{tool.name}</span>
              </button>
            );
          })}
        </div>
        {(toolFeedback || (raceState.lastMissSector && raceState.winner === null)) && (
          <p className="game-inline-feedback" role="status" aria-live="polite">
            {toolFeedback ?? `Secteur ${raceState.lastMissSector} vide`}
          </p>
        )}
      </div>

      <div className="game-zoom-bar" role="group" aria-label="Zoom par habitat">
        <span className="game-zoom-label">Zoom</span>
        <div className="m3-tonal-group game-zoom-group">
          {HABITAT_ZOOM_OPTIONS.map((opt) => {
            const active =
              zoomFocus === opt.id &&
              (opt.id === 'all' ? camera.zoom <= 1.05 : camera.zoom > 1.05);
            return (
              <button
                key={opt.id}
                type="button"
                className={`m3-tonal-seg${active ? ' active' : ''}`}
                aria-pressed={active}
                onClick={() => handleSelectZoomFocus(opt.id)}
                data-testid={`zoom-${opt.id}`}
              >
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        <div className="game-zoom-steppers" aria-label="Ajuster le niveau de zoom">
          <button
            type="button"
            className="btn-zoom-step"
            onClick={handleZoomIn}
            aria-label="Agrandir la carte"
            title="Agrandir (+)"
            disabled={camera.zoom >= 2.8}
            data-testid="zoom-in-btn"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              zoom_in
            </span>
          </button>
          <button
            type="button"
            className="btn-zoom-step"
            onClick={handleZoomOut}
            aria-label="Réduire la carte"
            title="Réduire (-)"
            disabled={camera.zoom <= 1.05}
            data-testid="zoom-out-btn"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              zoom_out
            </span>
          </button>
        </div>
      </div>

      <div className="game-controls-row">
        {mode === 'ranked' ? (
          <div className="m3-tonal-group" role="group" aria-label="Densité des visiteurs">
            {(['easy', 'medium', 'hard'] as const).map((level) => {
              const active = difficulty === level;
              const label =
                level === 'easy'
                  ? 'Facile'
                  : level === 'medium'
                    ? 'Moyen'
                    : 'Difficile';
              return (
                <button
                  key={level}
                  type="button"
                  className={`m3-tonal-seg${active ? ' active' : ''}`}
                  aria-pressed={active}
                  onClick={() => handleDifficultyChange(level)}
                  data-testid={`difficulty-${level}`}
                >
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="meta-inline">
            Le gardien patrouille sans arrêt à travers toute la carte.
          </p>
        )}

        {raceState.winner === null && (
          <button
            type="button"
            className="btn-tonal"
            onClick={handleNewZoo}
            data-testid="new-zoo-btn"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              refresh
            </span>
            <span>Nouveau plateau</span>
          </button>
        )}
      </div>
    </div>
  );
}
