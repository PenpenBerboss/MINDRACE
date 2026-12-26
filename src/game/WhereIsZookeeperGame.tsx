import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ZOOKEEPER_QUESTIONS,
  ZOOKEEPER_VISION_PROMPT,
  createDecision,
} from '../lib/decideClient';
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
  sectorToRowCol,
  type PredictedSectorHighlight,
  type SectorId,
  type ZooDifficulty,
  type ZooHabitatId,
  type ZooScene,
} from './zooEngine';

type ZoomFocus = 'all' | ZooHabitatId;

interface CameraViewport {
  viewX: number;
  viewY: number;
  zoom: number;
}

const HABITAT_ZOOM_TARGETS: Record<ZoomFocus, CameraViewport> = {
  all: { viewX: 0, viewY: 0, zoom: 1 },
  savanna: { viewX: 0, viewY: 0, zoom: 2 },
  jungle: { viewX: DEFAULT_ZOO_WIDTH / 2, viewY: 0, zoom: 2 },
  polar: { viewX: 0, viewY: DEFAULT_ZOO_HEIGHT / 2, zoom: 2 },
  lagoon: { viewX: DEFAULT_ZOO_WIDTH / 2, viewY: DEFAULT_ZOO_HEIGHT / 2, zoom: 2 },
};

const HABITAT_ZOOM_OPTIONS: ReadonlyArray<{ id: ZoomFocus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'savanna', label: 'Savanna' },
  { id: 'jungle', label: 'Jungle' },
  { id: 'polar', label: 'Polar' },
  { id: 'lagoon', label: 'Lagoon' },
];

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
}: GameStageProps) {
  const [difficulty, setDifficulty] = useState<ZooDifficulty>('medium');
  const [scene, setScene] = useState<ZooScene>(() =>
    generateZooScene({
      width: DEFAULT_ZOO_WIDTH,
      height: DEFAULT_ZOO_HEIGHT,
      difficulty: 'medium',
      seed: getInitialSeed(),
      zookeeperPose: 'bucket',
    }),
  );

  const [raceState, setRaceState] = useState<ZooRaceState>(() =>
    createInitialRaceState(scene.trueSector, { autostart: true }),
  );
  const [hoveredSector, setHoveredSector] = useState<SectorId | null>(null);
  const [topPredictions, setTopPredictions] = useState<PredictedSectorHighlight[]>([]);
  const [zoomFocus, setZoomFocus] = useState<ZoomFocus>('all');
  const [camera, setCamera] = useState<CameraViewport>(HABITAT_ZOOM_TARGETS.all);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);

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

  const roundStartRef = useRef<number>(performance.now());
  const roundResolvedRef = useRef<boolean>(false);
  const resolvedAnimTimeRef = useRef<number | null>(null);
  const reducedMotionRef = useRef<boolean>(prefersReducedMotionNow());
  const scanInFlightRef = useRef<boolean>(false);
  const lastResponseRef = useRef<DecisionResponse | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const raceTimeoutRef = useRef<number | null>(null);
  const confettiPoolRef = useRef(createConfettiPool(36));
  const playLoopRafRef = useRef<number | null>(null);
  const animRafRef = useRef<number | null>(null);
  const pulsePhaseRef = useRef<number>(0);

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

  const getCurrentAnimTimeSec = useCallback((): number => {
    if (reducedMotionRef.current) return 0;
    if (resolvedAnimTimeRef.current !== null) {
      return resolvedAnimTimeRef.current;
    }
    return Math.max(0, (performance.now() - roundStartRef.current) / 1000);
  }, []);

  // Mirror state cleanly on document.body.dataset.state & window.__ZOO_RACE_STATE__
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

  // Render crisp integer-scaled pixel portrait of the Zookeeper (60x60 3x or 80x80 4x)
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

  // Draw main 4-habitat zoo canvas at 2x (1920x1200) or 3x (2880x1800) supersampled buffer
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
    });
  }, [getCurrentAnimTimeSec]);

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

  // Live 10Hz elapsed timer updated via DOM ref (zero React re-render churn)
  useEffect(() => {
    let lastText = '';

    const tick = () => {
      if (!roundResolvedRef.current && timerSpanRef.current) {
        const elapsedSec = Math.max(0, (performance.now() - roundStartRef.current) / 1000);
        const formatted = `${elapsedSec.toFixed(1)}s`;
        if (formatted !== lastText) {
          lastText = formatted;
          timerSpanRef.current.textContent = formatted;
        }
      }
    };

    const intervalId = window.setInterval(tick, 100);
    return () => window.clearInterval(intervalId);
  }, []);

  // Capture lossless 1x PNG snapshot (with A1..D4 grid, zero answer overlays) and query Vision Decision API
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

        const sectorAns = response.answers.zookeeper_sector;
        if (sectorAns?.type === 'choice') {
          const ranked = getTopPredictedSectors(sectorAns.probabilities, 3);
          topPredictionsRef.current = ranked;
          setTopPredictions(ranked);
        } else {
          topPredictionsRef.current = [];
          setTopPredictions([]);
        }

        if (resolved.event === 'system_win') {
          resolvedAnimTimeRef.current = getCurrentAnimTimeSec();
          roundResolvedRef.current = true;
          if (timerSpanRef.current) {
            const elapsedSec = Math.max(0.1, elapsedMs / 1000);
            timerSpanRef.current.textContent = `${elapsedSec.toFixed(1)}s`;
          }
          cameraRef.current = HABITAT_ZOOM_TARGETS.all;
          setZoomFocus('all');
          setCamera(HABITAT_ZOOM_TARGETS.all);
          startOutcomeAnimationLoop(1100);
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
              : 'System scan failed. Please try again.',
          onRetry: () => {
            void runGeminiScan(sceneRef.current);
          },
        });
      }
    },
    [getCurrentAnimTimeSec, startOutcomeAnimationLoop],
  );

  // Schedule fair ~1.9s human head-start before Gemini Decision scans the zoo automatically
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

  // Track prefers-reduced-motion changes dynamically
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

  // Round 1 mount
  const initialSceneRef = useRef(scene);
  useEffect(() => {
    roundResolvedRef.current = false;
    resolvedAnimTimeRef.current = null;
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
    };
  }, [
    scheduleHeadStartScan,
    startPlayAnimationLoop,
    stopCelebrationLoop,
    stopPlayAnimationLoop,
  ]);

  const startNewRound = useCallback(
    (nextDifficulty: ZooDifficulty, prevSector: SectorId) => {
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
      roundStartRef.current = performance.now();
      if (timerSpanRef.current) {
        timerSpanRef.current.textContent = '0.0s';
      }

      lastResponseRef.current = null;
      const nextRaceState = startRaceRound(raceStateRef.current, nextScene.trueSector);
      sceneRef.current = nextScene;
      raceStateRef.current = nextRaceState;
      hoveredSectorRef.current = null;
      topPredictionsRef.current = [];
      cameraRef.current = HABITAT_ZOOM_TARGETS.all;

      setScene(nextScene);
      setRaceState(nextRaceState);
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
    startNewRound(difficulty, sceneRef.current.trueSector);
  }, [difficulty, startNewRound]);

  const handleDifficultyChange = useCallback(
    (nextDiff: ZooDifficulty) => {
      if (nextDiff === difficulty) return;
      setDifficulty(nextDiff);
      startNewRound(nextDiff, sceneRef.current.trueSector);
    },
    [difficulty, startNewRound],
  );

  const submitHumanSectorGuess = useCallback(
    (guessedSector: SectorId) => {
      if (roundResolvedRef.current) return;

      const elapsedMs = Math.max(10, performance.now() - roundStartRef.current);
      const result = applyHumanSectorClick(
        raceStateRef.current,
        guessedSector,
        elapsedMs,
      );
      if (result.event === 'ignored') return;

      raceStateRef.current = result.state;
      setRaceState(result.state);

      if (result.event === 'player_win') {
        const winAnimTime = getCurrentAnimTimeSec();
        resolvedAnimTimeRef.current = winAnimTime;
        roundResolvedRef.current = true;
        if (raceTimeoutRef.current !== null) {
          window.clearTimeout(raceTimeoutRef.current);
          raceTimeoutRef.current = null;
        }
        if (timerSpanRef.current) {
          const secs = Math.max(0.1, (result.state.playerTimeMs ?? elapsedMs) / 1000);
          timerSpanRef.current.textContent = `${secs.toFixed(1)}s`;
        }

        const currentScene = sceneRef.current;
        const liveZk = resolveZookeeperPositionAtTime(currentScene, winAnimTime);
        spawnConfettiBurst(
          confettiPoolRef.current,
          liveZk.x,
          liveZk.y - 24,
        );
        cameraRef.current = HABITAT_ZOOM_TARGETS.all;
        setZoomFocus('all');
        setCamera(HABITAT_ZOOM_TARGETS.all);
        startOutcomeAnimationLoop(1500);

        if (!scanInFlightRef.current && topPredictionsRef.current.length === 0) {
          void runGeminiScan(currentScene);
        }
      }
    },
    [getCurrentAnimTimeSec, runGeminiScan, startOutcomeAnimationLoop],
  );

  const handleSelectZoomFocus = useCallback((focus: ZoomFocus) => {
    setZoomFocus(focus);
    const nextCam = HABITAT_ZOOM_TARGETS[focus];
    cameraRef.current = nextCam;
    setCamera(nextCam);
    setHoveredSector(null);
  }, []);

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
        handleNewZoo();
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

  // Instant Enter / Space replay once a winner is decided (when not focused on another control)
  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (raceStateRef.current.winner === null) return;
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

  return (
    <div className="game-stage-root" data-game="zookeeper">
      <div className="game-toolbar">
        <div className="game-toolbar-left">
          <canvas
            ref={portraitCanvasRef}
            className="zookeeper-portrait"
            width={portraitSizePx}
            height={portraitSizePx}
            aria-label="Zoomed pixel portrait of the zookeeper"
            data-testid="zookeeper-portrait-canvas"
          />
          <div>
            <h2 className="game-toolbar-title">Zoo keeper</h2>
            <p className="meta-inline">
              Tan safari hat, forest-green vest, silver bucket with orange carrot
            </p>
          </div>
        </div>

        <div className="meta-inline tabular-nums game-toolbar-stats">
          <span>
            Time{' '}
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
            You <span className="game-stat-strong">{raceState.playerScore}</span> –{' '}
            <span className="game-stat-strong">{raceState.systemScore}</span> System
          </span>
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
          aria-label="Pixel-art four-habitat zoo divided into sectors A1 through D4"
          onClick={handleCanvasClick}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUpOrCancel}
          onPointerCancel={handleCanvasPointerUpOrCancel}
          onPointerLeave={() => setHoveredSector(null)}
          onKeyDown={handleCanvasKeyDown}
        />

        {camera.zoom > 1 && raceState.winner === null && (
          <button
            type="button"
            className="canvas-zoom-reset-btn"
            onClick={() => handleSelectZoomFocus('all')}
            aria-label="Reset zoom to full zoo"
            data-testid="reset-zoom-btn"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              zoom_out_map
            </span>
            <span>1× Full zoo</span>
          </button>
        )}

        {raceState.winner !== null && (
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

              <button
                type="button"
                className="btn-primary zoo-outcome-cta"
                onClick={handleNewZoo}
                data-testid="new-zoo-btn"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  refresh
                </span>
                <span>Play again</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {raceState.lastMissSector && raceState.winner === null && (
        <p className="game-miss-feedback" role="status" aria-live="polite">
          <span>Sector {raceState.lastMissSector} empty</span>
          <span aria-hidden="true">·</span>
          <span>
            {camera.zoom > 1 ? 'Drag to pan or tap another square' : 'Keep looking'}
          </span>
        </p>
      )}

      <div className="game-zoom-bar" role="group" aria-label="Habitat zoom focus">
        <span className="game-zoom-label">Zoom</span>
        <div className="m3-tonal-group game-zoom-group">
          {HABITAT_ZOOM_OPTIONS.map((opt) => {
            const active = zoomFocus === opt.id;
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
      </div>

      <div className="game-controls-row">
        <div className="m3-tonal-group" role="group" aria-label="Visitor density">
          {(['easy', 'medium', 'hard'] as const).map((level) => {
            const active = difficulty === level;
            const label =
              level === 'easy'
                ? 'Easy'
                : level === 'medium'
                  ? 'Medium'
                  : 'Hard';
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
            <span>New zoo</span>
          </button>
        )}
      </div>
    </div>
  );
}
