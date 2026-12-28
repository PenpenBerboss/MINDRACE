import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  type PlayerAdventureProgress,
  type SurrealModeId,
} from '../lib/adventureProgress';
import {
  playContagionPopSound,
  playFlashlightAlertSound,
  playGavelSound,
  playMissSound,
  playRealityShiftSound,
  playTimeWarpSound,
  playWinSound,
  playZoomDiveSound,
} from '../lib/soundFx';
import {
  clearConfettiPool,
  createConfettiPool,
  resolveZooCanvasRenderScale,
  spawnConfettiBurst,
  stepConfettiPool,
} from '../lib/zooRaceRules';
import {
  DEFAULT_ZOO_HEIGHT,
  DEFAULT_ZOO_WIDTH,
  generateZooScene,
  pointToSector,
  renderZooScene,
  renderZookeeperPortrait,
  resolveCharacterStateAtTime,
  resolveZookeeperPositionAtTime,
  type SectorId,
  type SurrealPlayerAvatar,
  type ZooScene,
  type ZooWorldTheme,
} from './zooEngine';

export interface SurrealModeMeta {
  id: SurrealModeId;
  title: string;
  tagline: string;
  rule: string;
  icon: string;
  worldTheme: ZooWorldTheme;
  toneClass: string;
}

export const SURREAL_MODES: readonly SurrealModeMeta[] = [
  {
    id: 'paradox',
    title: 'Paradoxe du Double',
    tagline: 'Chasseur et proie en même temps',
    rule: 'Déplacez votre avatar (flèches / ZQSD ou pavé tactile) pour fuir la lampe du Système tout en cliquant sur la case du gardien.',
    icon: 'contrast',
    worldTheme: 'city',
    toneClass: 'is-cyan',
  },
  {
    id: 'dream',
    title: 'La Ville qui Rêve',
    tagline: 'Gravité, couleurs & miroir toutes les 4s',
    rule: 'Toutes les 4 secondes, la ville bascule : immeubles qui s’envolent, foule qui échange ses couleurs, puis monde miroir !',
    icon: 'auto_awesome',
    worldTheme: 'city',
    toneClass: 'is-purple',
  },
  {
    id: 'contagion',
    title: 'Contagion du Gardien',
    tagline: 'Remontez jusqu’au patient zéro',
    rule: 'Chaque passant croisé par le gardien devient son sosie ! Repérez l’original (seul à parcourir toute la ville) avant la saturation.',
    icon: 'groups_3',
    worldTheme: 'city',
    toneClass: 'is-amber',
  },
  {
    id: 'chrono',
    title: 'Chasse dans le Passé',
    tagline: 'Passé -5s · Présent · Futur +5s',
    rule: 'Voyagez dans le temps : le Passé rend les immeubles transparents et révèle ses pas ; dans le Futur, cliquez pour poser un piège !',
    icon: 'history_toggle_off',
    worldTheme: 'city',
    toneClass: 'is-teal',
  },
  {
    id: 'tribunal',
    title: 'Le Gardien est un Mensonge',
    tagline: 'Interrogez les suspects absurdes',
    rule: 'Cliquez sur une case pour entendre l’alibi du suspect. Arrêtez le menteur… ou osez fouiller sa poche !',
    icon: 'gavel',
    worldTheme: 'zoo',
    toneClass: 'is-rose',
  },
  {
    id: 'infinite_zoom',
    title: 'Le Zoom Infini',
    tagline: 'Plongez dans sa poche à l’infini',
    rule: 'Chaque fois que vous repérez le gardien, vous plongez dans la poche de son manteau vers une mini-ville encore plus profonde.',
    icon: 'all_inclusive',
    worldTheme: 'city',
    toneClass: 'is-indigo',
  },
];

const DREAM_CYCLE: ReadonlyArray<{
  id: 'none' | 'float' | 'palette_swap' | 'mirror';
  label: string;
}> = [
  { id: 'none', label: 'Réalité stable' },
  { id: 'float', label: 'Gravité inversée' },
  { id: 'palette_swap', label: 'Échange de couleurs' },
  { id: 'mirror', label: 'Monde miroir' },
];

const INFINITE_ZOOM_LAYERS: ReadonlyArray<{ label: string; tint: string | null; theme: ZooWorldTheme }> = [
  { label: 'Ville réelle', tint: null, theme: 'city' },
  { label: 'Poche émeraude', tint: 'rgba(16, 185, 129, 0.14)', theme: 'zoo' },
  { label: 'Micro-horloge ambrée', tint: 'rgba(245, 158, 11, 0.16)', theme: 'city' },
  { label: 'Quartier quantique', tint: 'rgba(139, 92, 246, 0.18)', theme: 'city' },
  { label: 'Néon abyssal', tint: 'rgba(6, 182, 212, 0.18)', theme: 'zoo' },
];

const ABSURD_ALIBIS_INNOCENT: readonly string[] = [
  '« Je suis un immeuble, monsieur. Je n’ai même pas de genoux. »',
  '« Je cherchais le Wi-Fi près du lampadaire, c’est tout ! »',
  '« Ce seau ? Non, c’est un chapeau très tendance cette saison. »',
  '« Je nourrissais un pigeon invisible. Il est très timide. »',
  '« Je fais partie du décor, j’ai mon badge officiel ! »',
];

const ABSURD_ALIBIS_KEEPER: readonly string[] = [
  '« Moi ? Le gardien ? Euh… je promenais ma girafe imaginaire ! »',
  '« Je ne fuis pas, je fais un jogging… dans 16 secteurs différents. »',
  '« Ne fouillez surtout pas ma poche gauche. Il y a toute une ville dedans. »',
];

interface TribunalPrompt {
  sector: SectorId;
  isKeeper: boolean;
  quote: string;
}

export interface SurrealModesLabProps {
  modeId: SurrealModeId;
  progress: PlayerAdventureProgress;
  portraitSizePx?: number;
  onSwitchMode: (nextMode: SurrealModeId) => void;
  onOutcome: (
    modeId: SurrealModeId,
    won: boolean,
    depth?: number,
  ) => { coinsEarned: number; chestEarned: boolean; newTitle: string | null };
  onOpenChest?: () => void;
  onToggleSound: () => void;
  onExitToLab: () => void;
}

function makeSeed(): number {
  return ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 424242;
}

export function SurrealModesLab({
  modeId,
  progress,
  portraitSizePx = 60,
  onSwitchMode,
  onOutcome,
  onOpenChest,
  onToggleSound,
  onExitToLab,
}: SurrealModesLabProps) {
  const meta = SURREAL_MODES.find((m) => m.id === modeId) ?? SURREAL_MODES[0];
  const [depth, setDepth] = useState(1);
  const [scene, setScene] = useState<ZooScene>(() =>
    generateZooScene({
      width: DEFAULT_ZOO_WIDTH,
      height: DEFAULT_ZOO_HEIGHT,
      worldTheme: meta.worldTheme,
      difficulty: modeId === 'infinite_zoom' ? 'medium' : 'medium',
      seed: makeSeed(),
      zookeeperPose: 'bucket',
      zookeeperDisguise: modeId === 'dream' ? 'visitor' : modeId === 'contagion' ? 'classic' : 'explorer',
      zookeeperSpeedMultiplier: 1.0,
    }),
  );

  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [resultNote, setResultNote] = useState<string>('');
  const [earnedCoins, setEarnedCoins] = useState<number | null>(null);
  const [earnedChest, setEarnedChest] = useState(false);
  const [earnedTitle, setEarnedTitle] = useState<string | null>(null);
  const [hoveredSector, setHoveredSector] = useState<SectorId | null>(null);
  const [missedSectors, setMissedSectors] = useState<SectorId[]>([]);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Mode-specific live UI state
  const [dreamLabel, setDreamLabel] = useState(DREAM_CYCLE[0].label);
  const [dreamEventUi, setDreamEventUi] = useState<'none' | 'float' | 'palette_swap' | 'mirror'>('none');
  const [cloneCount, setCloneCount] = useState(0);
  const [stealthPct, setStealthPct] = useState(100);
  const [timeLayer, setTimeLayer] = useState<'past' | 'present' | 'future'>('present');
  const [trapSector, setTrapSector] = useState<SectorId | null>(null);
  const [tribunalPrompt, setTribunalPrompt] = useState<TribunalPrompt | null>(null);
  const [isDiving, setIsDiving] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const portraitCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(performance.now());
  const resolvedRef = useRef(false);
  const sceneRef = useRef<ZooScene>(scene);
  sceneRef.current = scene;
  const soundEnabledRef = useRef(progress.soundEnabled);
  soundEnabledRef.current = progress.soundEnabled;

  // Refs updated per animation frame (zero React re-render lag)
  const hoveredRef = useRef<SectorId | null>(null);
  hoveredRef.current = hoveredSector;
  const missedRef = useRef<SectorId[]>([]);
  missedRef.current = missedSectors;
  const timeLayerRef = useRef<'past' | 'present' | 'future'>('present');
  timeLayerRef.current = timeLayer;
  const trapSectorRef = useRef<SectorId | null>(null);
  trapSectorRef.current = trapSector;
  const infectedSetRef = useRef<Set<string>>(new Set());
  const lastDreamIdxRef = useRef(0);
  const dreamEventRef = useRef<'none' | 'float' | 'palette_swap' | 'mirror'>('none');
  const confettiRef = useRef(createConfettiPool(42));
  const playerAvatarRef = useRef<SurrealPlayerAvatar>({ x: 140, y: 460, facing: 1, walkFrame: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const stealthRef = useRef(100);
  const lastAlertRef = useRef(0);
  const depthRef = useRef(depth);
  depthRef.current = depth;

  const MAX_CLONES = 12;

  const finishRound = useCallback(
    (won: boolean, note: string, finalDepth: number = depthRef.current) => {
      if (resolvedRef.current) return;
      resolvedRef.current = true;
      setStatus(won ? 'won' : 'lost');
      setResultNote(note);
      if (won) {
        playWinSound(soundEnabledRef.current);
        const zk = resolveZookeeperPositionAtTime(
          sceneRef.current,
          (performance.now() - startTimeRef.current) / 1000,
        );
        spawnConfettiBurst(confettiRef.current, zk.x, zk.y - 24);
      } else {
        playMissSound(soundEnabledRef.current);
      }
      const res = onOutcome(modeId, won, modeId === 'infinite_zoom' ? finalDepth : 0);
      setEarnedCoins(res.coinsEarned);
      setEarnedChest(res.chestEarned);
      setEarnedTitle(res.newTitle);
    },
    [modeId, onOutcome],
  );

  const resetRound = useCallback(
    (nextDepth: number = 1, nextTheme?: ZooWorldTheme) => {
      const layerMeta = INFINITE_ZOOM_LAYERS[(nextDepth - 1) % INFINITE_ZOOM_LAYERS.length];
      const targetTheme = nextTheme ?? (modeId === 'infinite_zoom' ? layerMeta.theme : meta.worldTheme);
      const nextScene = generateZooScene({
        width: DEFAULT_ZOO_WIDTH,
        height: DEFAULT_ZOO_HEIGHT,
        worldTheme: targetTheme,
        difficulty: modeId === 'infinite_zoom' && nextDepth >= 3 ? 'hard' : 'medium',
        seed: makeSeed(),
        zookeeperPose: 'bucket',
        zookeeperDisguise:
          modeId === 'dream' ? 'visitor' : modeId === 'contagion' ? 'classic' : nextDepth >= 3 ? 'shadow' : 'explorer',
        zookeeperSpeedMultiplier: 1.0,
      });
      sceneRef.current = nextScene;
      setScene(nextScene);
      setDepth(nextDepth);
      depthRef.current = nextDepth;
      resolvedRef.current = false;
      startTimeRef.current = performance.now();
      setStatus('playing');
      setResultNote('');
      setEarnedCoins(null);
      setEarnedChest(false);
      setEarnedTitle(null);
      setMissedSectors([]);
      missedRef.current = [];
      setHoveredSector(null);
      setElapsedSec(0);
      infectedSetRef.current = new Set();
      setCloneCount(0);
      lastDreamIdxRef.current = 0;
      dreamEventRef.current = 'none';
      setDreamEventUi('none');
      setDreamLabel(DREAM_CYCLE[0].label);
      stealthRef.current = 100;
      setStealthPct(100);
      playerAvatarRef.current = { x: 140, y: 460, facing: 1, walkFrame: 0 };
      setTimeLayer('present');
      timeLayerRef.current = 'present';
      setTrapSector(null);
      trapSectorRef.current = null;
      setTribunalPrompt(null);
      clearConfettiPool(confettiRef.current);
    },
    [meta.worldTheme, modeId],
  );

  // Portrait badge
  useLayoutEffect(() => {
    const pCanvas = portraitCanvasRef.current;
    if (!pCanvas) return;
    pCanvas.width = portraitSizePx;
    pCanvas.height = portraitSizePx;
    const ctx = pCanvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    renderZookeeperPortrait(ctx, portraitSizePx, 'bucket', scene.zookeeperDisguise ?? 'classic');
  }, [portraitSizePx, scene.seed, scene.zookeeperDisguise]);

  // Keyboard movement for Paradox mode
  useEffect(() => {
    if (modeId !== 'paradox') return undefined;
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'z', 'q'].includes(k)) {
        keysRef.current.add(k);
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      keysRef.current.clear();
    };
  }, [modeId]);

  const nudgeAvatar = (dx: number, dy: number) => {
    const av = playerAvatarRef.current;
    const nx = Math.max(32, Math.min(DEFAULT_ZOO_WIDTH - 32, av.x + dx));
    const ny = Math.max(66, Math.min(DEFAULT_ZOO_HEIGHT - 16, av.y + dy));
    av.x = nx;
    av.y = ny;
    if (dx !== 0) av.facing = dx > 0 ? 1 : -1;
    av.walkFrame = ((av.walkFrame + 1) % 4) as 0 | 1 | 2 | 3;
  };

  // Main 60fps simulation & render loop
  useEffect(() => {
    let prevTs = performance.now();
    let lastUiTick = prevTs;

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - prevTs) / 1000);
      prevTs = now;
      const elapsed = Math.max(0, (now - startTimeRef.current) / 1000);
      const curScene = sceneRef.current;

      // Mode-specific simulation updates
      let flashlight: { x: number; y: number; radius: number; alert?: boolean } | null = null;
      let timeTrail: Array<{ x: number; y: number; kind: 'past' | 'future' }> = [];
      let sampleTime = elapsed;

      if (modeId === 'dream' && !resolvedRef.current) {
        const cycleIdx = Math.floor(elapsed / 4) % DREAM_CYCLE.length;
        if (cycleIdx !== lastDreamIdxRef.current) {
          lastDreamIdxRef.current = cycleIdx;
          const evt = DREAM_CYCLE[cycleIdx];
          dreamEventRef.current = evt.id;
          setDreamEventUi(evt.id);
          setDreamLabel(evt.label);
          playRealityShiftSound(soundEnabledRef.current);
        }
      }

      if (modeId === 'contagion' && !resolvedRef.current) {
        const zkPos = resolveZookeeperPositionAtTime(curScene, elapsed);
        const infected = infectedSetRef.current;
        if (infected.size < MAX_CLONES) {
          for (const ch of curScene.characters) {
            if (ch.role === 'zookeeper' || infected.has(ch.id)) continue;
            const live = resolveCharacterStateAtTime(ch, elapsed);
            if (Math.hypot(live.x - zkPos.x, live.y - zkPos.y) < 38) {
              infected.add(ch.id);
              setCloneCount(infected.size);
              playContagionPopSound(soundEnabledRef.current);
              if (infected.size >= MAX_CLONES) {
                finishRound(false, 'Toute la ville a été contaminée par des sosies !');
              }
              break;
            }
          }
        }
      }

      if (modeId === 'paradox' && !resolvedRef.current) {
        const av = playerAvatarRef.current;
        const speed = 135;
        let vx = 0;
        let vy = 0;
        if (keysRef.current.has('arrowleft') || keysRef.current.has('a') || keysRef.current.has('q')) vx -= 1;
        if (keysRef.current.has('arrowright') || keysRef.current.has('d')) vx += 1;
        if (keysRef.current.has('arrowup') || keysRef.current.has('w') || keysRef.current.has('z')) vy -= 1;
        if (keysRef.current.has('arrowdown') || keysRef.current.has('s')) vy += 1;
        if (vx !== 0 || vy !== 0) {
          const len = Math.hypot(vx, vy) || 1;
          av.x = Math.max(32, Math.min(curScene.width - 32, av.x + (vx / len) * speed * dt));
          av.y = Math.max(66, Math.min(curScene.height - 16, av.y + (vy / len) * speed * dt));
          if (vx !== 0) av.facing = vx > 0 ? 1 : -1;
          av.walkFrame = (Math.floor(elapsed * 8) % 4) as 0 | 1 | 2 | 3;
        }
        // System's sweeping searchlight
        const fx = curScene.width * 0.5 + Math.sin(elapsed * 0.85) * 340;
        const fy = curScene.height * 0.52 + Math.cos(elapsed * 1.15) * 195;
        const fr = 72;
        const caught = Math.hypot(fx - av.x, fy - av.y) < fr;
        flashlight = { x: fx, y: fy, radius: fr, alert: caught };
        if (caught) {
          stealthRef.current = Math.max(0, stealthRef.current - dt * 36);
          if (now - lastAlertRef.current > 650) {
            lastAlertRef.current = now;
            playFlashlightAlertSound(soundEnabledRef.current);
          }
          if (stealthRef.current <= 0) {
            finishRound(false, 'Le Système vous a repéré avec sa lampe torche !');
          }
        } else {
          stealthRef.current = Math.min(100, stealthRef.current + dt * 8);
        }
      }

      if (modeId === 'chrono') {
        const layer = timeLayerRef.current;
        if (layer === 'past') {
          sampleTime = Math.max(0, elapsed - 5);
          for (let i = 1; i <= 6; i++) {
            const pt = resolveZookeeperPositionAtTime(curScene, Math.max(0, sampleTime + i * 0.8));
            timeTrail.push({ x: pt.x, y: pt.y - 12, kind: 'past' });
          }
        } else if (layer === 'future') {
          sampleTime = elapsed + 5;
          for (let i = 1; i <= 6; i++) {
            const pt = resolveZookeeperPositionAtTime(curScene, elapsed + i * 0.85);
            timeTrail.push({ x: pt.x, y: pt.y - 12, kind: 'future' });
          }
        }
        if (!resolvedRef.current && trapSectorRef.current) {
          const liveZk = resolveZookeeperPositionAtTime(curScene, elapsed);
          const liveSec = pointToSector(liveZk.x, liveZk.y, curScene.width, curScene.height);
          if (liveSec === trapSectorRef.current) {
            finishRound(true, `Piège temporel déclenché en ${liveSec} !`);
          }
        }
      }

      if (resolvedRef.current) {
        stepConfettiPool(confettiRef.current, dt);
      }

      // Draw frame
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const clientWidth = canvas.getBoundingClientRect().width || curScene.width;
          const renderScale = resolveZooCanvasRenderScale(clientWidth);
          const targetW = curScene.width * renderScale;
          const targetH = curScene.height * renderScale;
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
          ctx.imageSmoothingEnabled = false;

          const layerMeta = INFINITE_ZOOM_LAYERS[(depthRef.current - 1) % INFINITE_ZOOM_LAYERS.length];

          renderZooScene(ctx, curScene, {
            includeGrid: true,
            hoveredSector: hoveredRef.current,
            missedSectors: missedRef.current,
            revealTarget: resolvedRef.current,
            winnerMode: resolvedRef.current ? 'player' : null,
            confetti: confettiRef.current,
            pulsePhase: (elapsed * 0.9) % 1,
            animTimeSec: sampleTime,
            zookeeperAnimTimeSec: sampleTime,
            dreamEvent: modeId === 'dream' ? dreamEventRef.current : 'none',
            dreamPhase: (elapsed % 4) / 4,
            infectedIds: modeId === 'contagion' ? infectedSetRef.current : undefined,
            playerAvatar: modeId === 'paradox' ? playerAvatarRef.current : null,
            flashlight,
            timeLayer: modeId === 'chrono' ? timeLayerRef.current : 'present',
            timeTrail: modeId === 'chrono' ? timeTrail : undefined,
            trapSector: modeId === 'chrono' ? trapSectorRef.current : null,
            worldTint: modeId === 'infinite_zoom' ? layerMeta.tint : null,
          });
        }
      }

      if (now - lastUiTick > 160) {
        lastUiTick = now;
        if (!resolvedRef.current) {
          setElapsedSec(elapsed);
          if (modeId === 'paradox') {
            setStealthPct(Math.round(stealthRef.current));
          }
        }
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [finishRound, modeId]);

  const sectorFromPointer = (clientX: number, clientY: number): SectorId | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    let fracX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const fracY = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    // Invert X in Dream mirror wave so clicking matches the visually flipped world!
    if (modeId === 'dream' && dreamEventRef.current === 'mirror') {
      fracX = 1 - fracX;
    }
    const worldX = fracX * sceneRef.current.width;
    const worldY = fracY * sceneRef.current.height;
    return pointToSector(worldX, worldY, sceneRef.current.width, sceneRef.current.height);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (resolvedRef.current || tribunalPrompt) return;
    const sec = sectorFromPointer(e.clientX, e.clientY);
    if (!sec) return;

    const elapsed = Math.max(0, (performance.now() - startTimeRef.current) / 1000);
    const liveZk = resolveZookeeperPositionAtTime(sceneRef.current, elapsed);
    const trueSec = pointToSector(liveZk.x, liveZk.y, sceneRef.current.width, sceneRef.current.height);

    // Chrono Future lets you place a predictive trap
    if (modeId === 'chrono' && timeLayer === 'future') {
      setTrapSector(sec);
      trapSectorRef.current = sec;
      playTimeWarpSound(soundEnabledRef.current, 'future');
      return;
    }

    // Tribunal opens an absurd courtroom interrogation instead of instant resolve
    if (modeId === 'tribunal') {
      playGavelSound(soundEnabledRef.current);
      const isKeeper = sec === trueSec;
      const pool = isKeeper ? ABSURD_ALIBIS_KEEPER : ABSURD_ALIBIS_INNOCENT;
      const quote = pool[Math.floor(Math.random() * pool.length)];
      setTribunalPrompt({ sector: sec, isKeeper, quote });
      return;
    }

    if (sec === trueSec) {
      if (modeId === 'infinite_zoom') {
        playZoomDiveSound(soundEnabledRef.current);
        setIsDiving(true);
        const nextDepth = depthRef.current + 1;
        onOutcome('infinite_zoom', true, nextDepth - 1);
        window.setTimeout(() => {
          setIsDiving(false);
          resetRound(nextDepth);
        }, 620);
        return;
      }
      finishRound(true, `Gardien démasqué en ${sec} !`);
    } else {
      playMissSound(soundEnabledRef.current);
      setMissedSectors((prev) => (prev.includes(sec) ? prev : [...prev, sec]));
    }
  };

  const handleTribunalVerdict = (verdict: 'arrest' | 'acquit' | 'pocket') => {
    if (!tribunalPrompt) return;
    const { isKeeper, sector } = tribunalPrompt;
    setTribunalPrompt(null);
    if (verdict === 'pocket') {
      onSwitchMode('infinite_zoom');
      return;
    }
    if (verdict === 'arrest') {
      if (isKeeper) {
        finishRound(true, `Verdict parfait ! Le gardien de ${sector} devient votre informateur.`);
      } else {
        playMissSound(soundEnabledRef.current);
        setMissedSectors((prev) => (prev.includes(sector) ? prev : [...prev, sector]));
      }
    } else {
      if (isKeeper) {
        finishRound(false, 'Vous avez acquitté le vrai gardien ! Il s’échappe en riant.');
      } else {
        playWinSound(soundEnabledRef.current);
        setMissedSectors((prev) => (prev.includes(sector) ? prev : [...prev, sector]));
      }
    }
  };

  const currentLayerInfo = INFINITE_ZOOM_LAYERS[(depth - 1) % INFINITE_ZOOM_LAYERS.length];

  return (
    <div className="game-stage-root surreal-stage-root" data-testid={`surreal-stage-${modeId}`}>
      <div className="game-toolbar">
        <div className="game-toolbar-left">
          <div className="zookeeper-portrait-wrap">
            <canvas
              ref={portraitCanvasRef}
              className="zookeeper-portrait"
              width={portraitSizePx}
              height={portraitSizePx}
              aria-label="Portrait du gardien à trouver"
            />
            <span className="portrait-target-label">
              {modeId === 'contagion' ? 'Original' : 'À trouver'}
            </span>
          </div>
          <div>
            <h2 className="game-toolbar-title">{meta.title}</h2>
            <p className="meta-inline tabular-nums">
              {modeId === 'dream' && `Onde : ${dreamLabel}`}
              {modeId === 'contagion' && `Sosies : ${cloneCount} / ${MAX_CLONES}`}
              {modeId === 'paradox' && `Discrétion : ${stealthPct}%`}
              {modeId === 'chrono' &&
                `Époque : ${
                  timeLayer === 'past' ? 'Passé (-5s)' : timeLayer === 'future' ? 'Futur (+5s)' : 'Présent'
                }${trapSector ? ` · Piège ${trapSector}` : ''}`}
              {modeId === 'tribunal' && 'Cliquez une case pour interroger un suspect'}
              {modeId === 'infinite_zoom' &&
                `Profondeur ${depth} · ${currentLayerInfo.label} · Record ${Math.max(
                  progress.infiniteZoomBestDepth,
                  depth,
                )}`}
            </p>
          </div>
        </div>

        <div className="meta-inline tabular-nums game-toolbar-stats">
          <span>
            Temps <strong className="game-stat-strong">{elapsedSec.toFixed(1)}s</strong>
          </span>
          <button
            type="button"
            className="btn-sound-toggle"
            onClick={onToggleSound}
            aria-label={progress.soundEnabled ? 'Couper le son' : 'Activer le son'}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {progress.soundEnabled ? 'volume_up' : 'volume_off'}
            </span>
          </button>
        </div>
      </div>

      <p className="game-objective-line" role="note">
        <span className="material-symbols-outlined" aria-hidden="true">
          {meta.icon}
        </span>
        <span>{meta.rule}</span>
      </p>

      {/* Chrono Timeline Switcher */}
      {modeId === 'chrono' && (
        <div className="surreal-control-bar" role="group" aria-label="Sélecteur temporel">
          <div className="m3-tonal-group">
            {([
              { id: 'past', label: 'Passé (-5s)' },
              { id: 'present', label: 'Présent' },
              { id: 'future', label: 'Futur (+5s) · Piège' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                className={`m3-tonal-seg${timeLayer === item.id ? ' active' : ''}`}
                onClick={() => {
                  setTimeLayer(item.id);
                  timeLayerRef.current = item.id;
                  playTimeWarpSound(soundEnabledRef.current, item.id);
                }}
                data-testid={`chrono-${item.id}`}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Contagion live bar */}
      {modeId === 'contagion' && (
        <div className="surreal-meter-row" aria-label="Niveau de contagion">
          <span className="meta-inline tabular-nums">Contamination</span>
          <div className="ranked-progress-track">
            <div
              className="ranked-progress-fill is-warn"
              style={{ width: `${Math.min(100, Math.round((cloneCount / MAX_CLONES) * 100))}%` }}
            />
          </div>
          <span className="meta-inline tabular-nums">
            {cloneCount}/{MAX_CLONES}
          </span>
        </div>
      )}

      {/* Paradox stealth bar + mobile directional pad */}
      {modeId === 'paradox' && (
        <div className="surreal-meter-row" aria-label="Discrétion de votre avatar">
          <span className="meta-inline tabular-nums">Discrétion</span>
          <div className="ranked-progress-track">
            <div className="ranked-progress-fill" style={{ width: `${stealthPct}%` }} />
          </div>
          <div className="surreal-dpad" aria-label="Déplacer votre avatar">
            <button type="button" className="btn-icon" onClick={() => nudgeAvatar(-26, 0)} aria-label="Gauche">
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <button type="button" className="btn-icon" onClick={() => nudgeAvatar(0, -24)} aria-label="Haut">
              <span className="material-symbols-outlined">arrow_upward</span>
            </button>
            <button type="button" className="btn-icon" onClick={() => nudgeAvatar(0, 24)} aria-label="Bas">
              <span className="material-symbols-outlined">arrow_downward</span>
            </button>
            <button type="button" className="btn-icon" onClick={() => nudgeAvatar(26, 0)} aria-label="Droite">
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
          </div>
        </div>
      )}

      <div
        className={`game-canvas-frame${
          modeId === 'dream' && dreamEventUi === 'mirror' ? ' is-dream-mirror' : ''
        }${isDiving ? ' is-zoom-diving' : ''}`}
      >
        <canvas
          ref={canvasRef}
          width={DEFAULT_ZOO_WIDTH * 2}
          height={DEFAULT_ZOO_HEIGHT * 2}
          onClick={handleCanvasClick}
          onPointerMove={(e) => {
            if (resolvedRef.current) return;
            setHoveredSector(sectorFromPointer(e.clientX, e.clientY));
          }}
          onPointerLeave={() => setHoveredSector(null)}
          aria-label={`Plateau interactif — ${meta.title}`}
          data-testid="surreal-canvas"
        />

        {isDiving && (
          <div className="surreal-dive-banner" role="status">
            <span className="material-symbols-outlined" aria-hidden="true">
              all_inclusive
            </span>
            <span>Plongée dans la poche… Niveau {depth + 1}</span>
          </div>
        )}

        {/* Tribunal Interrogation Modal */}
        {tribunalPrompt && (
          <div className="zoo-outcome-overlay">
            <div className="zoo-outcome-card surreal-tribunal-card" role="dialog" aria-modal="true">
              <div className="zoo-outcome-title">Suspect · Secteur {tribunalPrompt.sector}</div>
              <p className="surreal-alibi-quote">{tribunalPrompt.quote}</p>
              <div className="summary-actions-row">
                <button
                  type="button"
                  className="btn-primary zoo-outcome-cta"
                  onClick={() => handleTribunalVerdict('arrest')}
                >
                  <span>Arrêter</span>
                </button>
                <button
                  type="button"
                  className="btn-tonal zoo-outcome-secondary"
                  onClick={() => handleTribunalVerdict('acquit')}
                >
                  <span>Acquitter</span>
                </button>
                {tribunalPrompt.isKeeper && (
                  <button
                    type="button"
                    className="btn-tonal zoo-outcome-secondary"
                    onClick={() => handleTribunalVerdict('pocket')}
                    data-testid="tribunal-pocket-btn"
                  >
                    <span>Fouiller sa poche</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* End of Round Outcome Overlay */}
        {status !== 'playing' && (
          <div className="zoo-outcome-overlay">
            <div className="zoo-outcome-card tabular-nums" role="status" aria-live="polite">
              <span
                className={`zoo-outcome-icon-badge ${status === 'won' ? 'is-player' : 'is-system'}`}
                aria-hidden="true"
              >
                <span className="material-symbols-outlined">
                  {status === 'won' ? 'auto_awesome' : 'bolt'}
                </span>
              </span>
              <div className="zoo-outcome-title">
                {status === 'won' ? 'Expérience réussie !' : 'La réalité a gagné…'}
              </div>
              <p className="zoo-outcome-detail">{resultNote}</p>
              {(earnedCoins !== null || earnedTitle || earnedChest) && (
                <div className="summary-unlocks">
                  {earnedCoins !== null && (
                    <span className="summary-unlock-line">+{earnedCoins} FCFA</span>
                  )}
                  {earnedTitle && (
                    <span className="summary-unlock-line">Nouveau titre : {earnedTitle}</span>
                  )}
                  {earnedChest && (
                    <span className="summary-unlock-line">Coffre de victoire prêt !</span>
                  )}
                </div>
              )}
              <div className="summary-actions-row">
                {earnedChest && onOpenChest ? (
                  <button type="button" className="btn-primary zoo-outcome-cta" onClick={onOpenChest}>
                    <span>Ouvrir le coffre</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn-primary zoo-outcome-cta"
                    onClick={() => resetRound(1)}
                  >
                    <span>Rejouer</span>
                  </button>
                )}
                <button type="button" className="btn-tonal zoo-outcome-secondary" onClick={onExitToLab}>
                  <span>Autres modes</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="game-controls-row">
        <button type="button" className="btn-tonal" onClick={onExitToLab}>
          <span className="material-symbols-outlined" aria-hidden="true">
            arrow_back
          </span>
          <span>Labo Surréaliste</span>
        </button>
        <button type="button" className="btn-tonal" onClick={() => resetRound(1)}>
          <span className="material-symbols-outlined" aria-hidden="true">
            refresh
          </span>
          <span>Nouvelle scène</span>
        </button>
      </div>
    </div>
  );
}
