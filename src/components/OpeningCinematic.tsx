import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_ZOO_DECOYS,
  ALL_ZOO_VISITORS,
  DEFAULT_ZOO_HEIGHT,
  DEFAULT_ZOO_WIDTH,
  generateZooScene,
  renderZooScene,
  type ZooHabitatId,
} from '../game/zooEngine';
import {
  drawZooAnimalSprite,
  drawZooCrowdSprite,
  drawZooPropSprite,
  drawZookeeperSprite,
  type ZooCrowdVariant,
  type ZooAnimalKind,
} from '../game/zooSprites';
import type { CampaignStage } from '../lib/adventureProgress';
import {
  playCrowdBellSound,
  playDisguiseChimeSound,
  playGateOpenSound,
  playScanPulseSound,
  playVanishPuffSound,
} from '../lib/soundFx';

export interface OpeningCinematicProps {
  variant: 'opening' | 'region';
  regionStage?: CampaignStage | null;
  soundEnabled: boolean;
  onComplete: () => void;
}

const OPENING_DURATION_MS = 10500;
const REGION_DURATION_MS = 3800;

interface RushVisitorSpec {
  variant: ZooCrowdVariant;
  delayMs: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  speed: number;
  topColor: string;
  pantsColor: string;
  accentColor: string;
}

const VISITOR_VARIANTS: readonly ZooCrowdVariant[] = [
  ...ALL_ZOO_VISITORS,
  ...ALL_ZOO_DECOYS,
];

const SHIRT_COLORS = ['#DC2626', '#2563EB', '#EA580C', '#9333EA', '#0D9488', '#D97706', '#4F46E5', '#15803D'];
const PANTS_COLORS = ['#1E293B', '#334155', '#475569', '#57534E', '#3F3F46'];
const ACCENT_COLORS = ['#FACC15', '#F43F5E', '#38BDF8', '#A855F7', '#FB923C'];

function buildRushCrowd(count: number, seed: number): RushVisitorSpec[] {
  let s = seed >>> 0;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const out: RushVisitorSpec[] = [];
  for (let i = 0; i < count; i++) {
    const fromLeft = i % 3 !== 0;
    out.push({
      variant: VISITOR_VARIANTS[Math.floor(rnd() * VISITOR_VARIANTS.length)],
      delayMs: Math.floor(rnd() * 1450),
      startX: fromLeft ? -40 - rnd() * 240 : 520 + (rnd() - 0.5) * 340,
      startY: fromLeft ? 340 + rnd() * 190 : 620 + rnd() * 90,
      targetX: 260 + rnd() * 680,
      targetY: 200 + rnd() * 360,
      speed: 0.72 + rnd() * 0.5,
      topColor: SHIRT_COLORS[Math.floor(rnd() * SHIRT_COLORS.length)],
      pantsColor: PANTS_COLORS[Math.floor(rnd() * PANTS_COLORS.length)],
      accentColor: ACCENT_COLORS[Math.floor(rnd() * ACCENT_COLORS.length)],
    });
  }
  return out;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuad(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function drawFluffyPuff(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha: number,
  tint: string = '#FFFFFF',
): void {
  if (alpha <= 0.01 || radius <= 0.5) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.arc(x - radius * 0.72, y + radius * 0.14, radius * 0.68, 0, Math.PI * 2);
  ctx.arc(x + radius * 0.76, y + radius * 0.1, radius * 0.72, 0, Math.PI * 2);
  ctx.arc(x - radius * 0.28, y - radius * 0.45, radius * 0.62, 0, Math.PI * 2);
  ctx.arc(x + radius * 0.32, y - radius * 0.38, radius * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDawnSceneBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tSec: number,
  gateOpenFrac: number,
  signOpen: boolean,
  doorOpenFrac: number,
): void {
  // Warm golden morning sky
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 260);
  skyGrad.addColorStop(0, '#78B2E0');
  skyGrad.addColorStop(0.55, '#BFDDF0');
  skyGrad.addColorStop(1, '#FDE3B8');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, 260);

  // Soft morning sun halo
  ctx.save();
  ctx.fillStyle = 'rgba(255, 241, 184, 0.45)';
  ctx.beginPath();
  ctx.arc(760, 128, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF5CC';
  ctx.beginPath();
  ctx.arc(760, 128, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Slowly drifting dawn clouds
  const drift = (tSec * 14) % (w + 260);
  drawFluffyPuff(ctx, ((180 + drift) % (w + 260)) - 130, 86, 28, 0.85);
  drawFluffyPuff(ctx, ((560 + drift * 0.7) % (w + 260)) - 130, 62, 22, 0.78);
  drawFluffyPuff(ctx, ((840 + drift * 0.45) % (w + 260)) - 130, 108, 24, 0.7);

  // Distant park rolling hills behind the fence
  ctx.fillStyle = '#6EA665';
  ctx.fillRect(0, 220, w, 80);
  ctx.fillStyle = '#7FB670';
  ctx.beginPath();
  ctx.moveTo(0, 248);
  ctx.quadraticCurveTo(220, 188, 480, 232);
  ctx.quadraticCurveTo(730, 178, w, 228);
  ctx.lineTo(w, 310);
  ctx.lineTo(0, 310);
  ctx.closePath();
  ctx.fill();

  // Foreground sunlit meadow
  ctx.fillStyle = '#9BC278';
  ctx.fillRect(0, 275, w, h - 275);
  ctx.fillStyle = '#8FB66C';
  for (let gx = 0; gx < w; gx += 48) {
    ctx.fillRect(gx, 286 + ((gx * 7) % 18), 28, 4);
  }

  // Cobblestone walkway from the cabin door straight through the zoo gate
  ctx.fillStyle = '#C9B391';
  ctx.fillRect(140, 372, w - 140, 96);
  ctx.fillStyle = '#B59E7C';
  ctx.fillRect(140, 368, w - 140, 6);
  ctx.fillRect(140, 468, w - 140, 6);
  // Subtle paving stones
  ctx.fillStyle = '#D9C7A8';
  for (let sx = 158; sx < w - 10; sx += 34) {
    ctx.fillRect(sx, 386, 22, 16);
    ctx.fillRect(sx - 12, 412, 24, 16);
    ctx.fillRect(sx + 4, 438, 22, 16);
  }

  // Waking zoo animals visible INSIDE the park behind the gate fence
  drawZooAnimalSprite(ctx, 'giraffe', 760, 326, { pixelScale: 2, facing: -1 });
  drawZooAnimalSprite(ctx, 'lion', 845, 344, { pixelScale: 2, facing: -1 });
  drawZooAnimalSprite(ctx, 'flamingo', 690, 336, { pixelScale: 2, facing: 1 });
  drawZooAnimalSprite(ctx, 'penguin', 895, 362, { pixelScale: 2, facing: -1 });

  // Stone wall & wooden fence spanning across the zoo entrance
  const gateLeft = 560;
  const gateRight = 668;
  ctx.fillStyle = '#7D5432';
  for (let fx = 0; fx < gateLeft - 24; fx += 28) {
    ctx.fillRect(fx, 294, 8, 74);
  }
  for (let fx = gateRight + 24; fx < w; fx += 28) {
    ctx.fillRect(fx, 294, 8, 74);
  }
  ctx.fillStyle = '#9E6E44';
  ctx.fillRect(0, 310, gateLeft - 14, 10);
  ctx.fillRect(0, 342, gateLeft - 14, 10);
  ctx.fillRect(gateRight + 14, 310, w - gateRight - 14, 10);
  ctx.fillRect(gateRight + 14, 342, w - gateRight - 14, 10);

  // Foreground fence below the road (right side)
  ctx.fillStyle = '#7D5432';
  for (let fx = gateRight + 24; fx < w; fx += 28) {
    ctx.fillRect(fx, 474, 8, 66);
  }
  ctx.fillStyle = '#9E6E44';
  ctx.fillRect(gateRight + 14, 488, w - gateRight - 14, 10);
  ctx.fillRect(gateRight + 14, 516, w - gateRight - 14, 10);

  // Trees framing the scene
  drawZooPropSprite(ctx, 'acacia_tree', 430, 304, { pixelScale: 2 });
  drawZooPropSprite(ctx, 'palm_tree', 715, 298, { pixelScale: 2 });
  drawZooPropSprite(ctx, 'bamboo_clump', 825, 302, { pixelScale: 2 });
  drawZooPropSprite(ctx, 'acacia_tree', 48, 326, { pixelScale: 2 });

  // Grand stone pillars flanking the entrance archway
  const drawPillar = (px: number) => {
    ctx.fillStyle = '#6E6659';
    ctx.fillRect(px, 232, 34, 240);
    ctx.fillStyle = '#9C9282';
    ctx.fillRect(px + 4, 236, 26, 230);
    ctx.fillStyle = '#B8AEA0';
    ctx.fillRect(px - 4, 224, 42, 14);
    ctx.fillRect(px + 4, 246, 26, 6);
    ctx.fillRect(px + 4, 326, 26, 6);
  };
  drawPillar(gateLeft - 24);
  drawPillar(gateRight - 10);

  // Overhead wooden arch sign ("ZOO" -> flips to "OUVERT !")
  ctx.fillStyle = '#5C3A21';
  ctx.fillRect(gateLeft - 28, 200, gateRight - gateLeft + 56, 36);
  ctx.fillStyle = signOpen ? '#1B6B3A' : '#8B5A2B';
  ctx.fillRect(gateLeft - 22, 205, gateRight - gateLeft + 44, 26);
  ctx.fillStyle = signOpen ? '#FACC15' : '#FFF7E0';
  ctx.font = 'bold 18px "Pixelify Sans", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(signOpen ? 'OUVERT !' : 'ZOO', (gateLeft + gateRight) * 0.5, 219);

  // Swinging double gate doors (open outward / shrink horizontally to simulate perspective swing)
  const gateW = (gateRight - gateLeft - 10) * 0.5;
  const doorScaleX = Math.max(0.14, 1 - gateOpenFrac * 0.86);
  const currentDoorW = gateW * doorScaleX;

  ctx.fillStyle = '#4A2F1B';
  ctx.fillRect(gateLeft + 10, 294, currentDoorW, 174);
  ctx.fillRect(gateRight - 10 - currentDoorW, 294, currentDoorW, 174);

  // Brass iron bars on each gate leaf
  ctx.fillStyle = '#2B2B2F';
  if (currentDoorW > 12) {
    ctx.fillRect(gateLeft + 10 + currentDoorW * 0.35, 298, 4, 166);
    ctx.fillRect(gateRight - 10 - currentDoorW * 0.35, 298, 4, 166);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(gateLeft + 10 + currentDoorW - 6, 382, 4, 10);
    ctx.fillRect(gateRight - 10 - currentDoorW + 2, 382, 4, 10);
  }

  // Cozy Wooden Keeper Cabin on the left (origin story!)
  const cabX = 96;
  const cabY = 236;
  // Smoke puffs rising gently from the chimney
  const smokeCycle = (tSec * 0.9) % 1;
  ctx.fillStyle = '#6B5B53';
  ctx.fillRect(cabX + 122, cabY - 46, 22, 46);
  drawFluffyPuff(ctx, cabX + 133 + smokeCycle * 22, cabY - 56 - smokeCycle * 36, 9 + smokeCycle * 8, (1 - smokeCycle) * 0.72);
  const s2 = (smokeCycle + 0.5) % 1;
  drawFluffyPuff(ctx, cabX + 133 + s2 * 22, cabY - 56 - s2 * 36, 9 + s2 * 8, (1 - s2) * 0.6);

  // Cabin walls & trim
  ctx.fillStyle = '#7A4F2B';
  ctx.fillRect(cabX, cabY + 42, 164, 128);
  ctx.fillStyle = '#9C6839';
  ctx.fillRect(cabX + 6, cabY + 48, 152, 116);
  // Horizontal log lines
  ctx.fillStyle = '#83542C';
  for (let ly = cabY + 66; ly < cabY + 160; ly += 20) {
    ctx.fillRect(cabX + 6, ly, 152, 3);
  }
  // Cozy pitched timber roof
  ctx.fillStyle = '#3F2817';
  ctx.beginPath();
  ctx.moveTo(cabX - 18, cabY + 50);
  ctx.lineTo(cabX + 82, cabY - 12);
  ctx.lineTo(cabX + 182, cabY + 50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5C3A21';
  ctx.beginPath();
  ctx.moveTo(cabX - 10, cabY + 46);
  ctx.lineTo(cabX + 82, cabY - 4);
  ctx.lineTo(cabX + 174, cabY + 46);
  ctx.closePath();
  ctx.fill();

  // Warm sunlit cabin window
  ctx.fillStyle = '#3F2817';
  ctx.fillRect(cabX + 24, cabY + 78, 38, 36);
  ctx.fillStyle = '#FFE08A';
  ctx.fillRect(cabX + 28, cabY + 82, 30, 28);
  ctx.fillStyle = '#3F2817';
  ctx.fillRect(cabX + 42, cabY + 82, 3, 28);
  ctx.fillRect(cabX + 28, cabY + 95, 30, 3);

  // Cabin front door (swings open when keeper leaves)
  ctx.fillStyle = '#2B1B10';
  ctx.fillRect(cabX + 90, cabY + 84, 42, 80);
  const doorW = Math.max(8, 42 * (1 - doorOpenFrac * 0.78));
  ctx.fillStyle = '#6B4226';
  ctx.fillRect(cabX + 90, cabY + 84, doorW, 80);
  if (doorW > 14) {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cabX + 90 + doorW - 8, cabY + 124, 5, 5);
  }
}

const REGION_TINT: Record<ZooHabitatId, string> = {
  savanna: '#E8D5A3',
  jungle: '#B7D9A8',
  polar: '#CBE2F2',
  lagoon: '#B2E2DB',
};

const REGION_ANIMALS: Record<ZooHabitatId, readonly ZooAnimalKind[]> = {
  savanna: ['lion', 'giraffe', 'zebra', 'elephant'],
  jungle: ['panda', 'tiger', 'monkey', 'macaw'],
  polar: ['polar_bear', 'penguin', 'seal'],
  lagoon: ['flamingo', 'hippo', 'tortoise'],
};

export function OpeningCinematic({
  variant,
  regionStage = null,
  soundEnabled,
  onComplete,
}: OpeningCinematicProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const durationMs = variant === 'opening' ? OPENING_DURATION_MS : REGION_DURATION_MS;

  const [caption, setCaption] = useState<string>(
    variant === 'opening'
      ? '7h58. Dernière ronde avant l’ouverture…'
      : `${regionStage?.regionLabel ?? 'Nouvelle région'} — Approche furtive`,
  );
  const [heroTitle, setHeroTitle] = useState<string | null>(null);
  const [progressPct, setProgressPct] = useState<number>(0);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Pre-generate real preview zoo scene for the seamless zoom-out & scan finale!
  const finaleScene = useMemo(
    () =>
      generateZooScene({
        width: DEFAULT_ZOO_WIDTH,
        height: DEFAULT_ZOO_HEIGHT,
        difficulty: variant === 'region' && regionStage ? regionStage.difficulty : 'medium',
        seed: variant === 'region' && regionStage ? regionStage.number * 7919 + 42 : 20261227,
        zookeeperPose: 'bucket',
        zookeeperDisguise: variant === 'region' && regionStage ? regionStage.disguise : 'classic',
        zookeeperSpeedMultiplier:
          variant === 'region' && regionStage ? regionStage.zookeeperSpeedMultiplier : 1,
      }),
    [regionStage, variant],
  );

  const rushCrowd = useMemo(
    () => buildRushCrowd(variant === 'opening' ? 52 : 28, variant === 'opening' ? 9123 : 4451),
    [variant],
  );

  useEffect(() => {
    if (reducedMotion) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let rafId = 0;
    const startMs = performance.now();
    let firedGate = false;
    let firedBell = false;
    let firedVanish = false;
    let firedScan = false;
    let firedDisguise = false;
    let lastCaption = '';
    let lastHero: string | null = null;
    let finished = false;

    const updateCaption = (text: string) => {
      if (text !== lastCaption) {
        lastCaption = text;
        setCaption(text);
      }
    };

    const updateHero = (text: string | null) => {
      if (text !== lastHero) {
        lastHero = text;
        setHeroTitle(text);
      }
    };

    const renderOpeningFrame = (elapsedMs: number) => {
      const tSec = elapsedMs / 1000;
      const w = DEFAULT_ZOO_WIDTH;
      const h = DEFAULT_ZOO_HEIGHT;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);

      // Audio cues synced to key beats
      if (elapsedMs >= 2650 && !firedGate) {
        firedGate = true;
        playGateOpenSound(soundEnabledRef.current);
      }
      if (elapsedMs >= 4500 && !firedBell) {
        firedBell = true;
        playCrowdBellSound(soundEnabledRef.current);
      }
      if (elapsedMs >= 5420 && !firedVanish) {
        firedVanish = true;
        playVanishPuffSound(soundEnabledRef.current);
      }
      if (elapsedMs >= 7700 && !firedScan) {
        firedScan = true;
        playScanPulseSound(soundEnabledRef.current);
      }

      if (elapsedMs < 7500) {
        // Scenes 1 -> 3: Cabin -> Gate -> Crowd Rush & Zookeeper Vanishing
        const doorOpenFrac = easeOutCubic((elapsedMs - 250) / 550);
        const gateOpenFrac = easeOutCubic((elapsedMs - 2700) / 950);
        const signOpen = elapsedMs >= 4500;

        // Subtle camera zoom/pan for Clash-of-Clans cinema feel
        let camScale = 1.18;
        let camCenterX = 330;
        let camCenterY = 365;
        if (elapsedMs < 2500) {
          const p = easeInOutQuad(elapsedMs / 2500);
          camScale = 1.18 - p * 0.04;
          camCenterX = 290 + p * 165;
          camCenterY = 362;
        } else if (elapsedMs < 4500) {
          const p = easeInOutQuad((elapsedMs - 2500) / 2000);
          camScale = 1.14 - p * 0.06;
          camCenterX = 455 + p * 145;
          camCenterY = 358;
        } else {
          const p = easeOutCubic((elapsedMs - 4500) / 2400);
          camScale = 1.08 - p * 0.08;
          camCenterX = 600 - p * 120;
          camCenterY = 358 - p * 58;
        }

        ctx.save();
        ctx.translate(w * 0.5, h * 0.5);
        ctx.scale(camScale, camScale);
        ctx.translate(-camCenterX, -camCenterY);

        drawDawnSceneBase(ctx, w, h, tSec, gateOpenFrac, signOpen, doorOpenFrac);

        // Keeper path & disappearance moment!
        const keeperVisible = elapsedMs >= 580 && elapsedMs < 5520;
        let zkX = 206;
        let zkY = 418;
        let zkPose: 'bucket' | 'keys' = 'bucket';
        let zkWalk: 0 | 1 | 2 | 3 = 0;

        if (elapsedMs < 2500) {
          const p = easeInOutQuad((elapsedMs - 580) / 1920);
          zkX = 206 + p * 308;
          zkY = 418;
          zkWalk = ((Math.floor(tSec * 8) % 2) === 0 ? 1 : 3);
        } else if (elapsedMs < 3500) {
          zkX = 514;
          zkY = 418;
          zkPose = 'keys';
          zkWalk = 0;
        } else {
          const p = easeInOutQuad((elapsedMs - 3500) / 2020);
          zkX = 514 + p * 230;
          zkY = 418;
          zkWalk = ((Math.floor(tSec * 9) % 2) === 0 ? 1 : 3);
        }

        if (keeperVisible) {
          drawZookeeperSprite(ctx, zkX, zkY, {
            pixelScale: 2,
            pose: zkPose,
            facing: 1,
            walkFrame: zkWalk,
            disguise: 'classic',
          });
        }

        // Dust puff when opening the gate
        if (elapsedMs >= 2700 && elapsedMs < 3650) {
          const dp = (elapsedMs - 2700) / 950;
          drawFluffyPuff(ctx, 565, 456, 12 + dp * 14, (1 - dp) * 0.65, '#EAE0CC');
          drawFluffyPuff(ctx, 655, 456, 12 + dp * 14, (1 - dp) * 0.65, '#EAE0CC');
        }

        // Scene 3: Sudden wave of visitors rushing in from left & bottom!
        if (elapsedMs >= 4500) {
          const rushMs = elapsedMs - 4500;
          for (const v of rushCrowd) {
            const localMs = rushMs - v.delayMs;
            if (localMs <= 0) continue;
            const travel = easeOutCubic((localMs * v.speed) / 1850);
            const vx = v.startX + (v.targetX - v.startX) * travel;
            const vy = v.startY + (v.targetY - v.startY) * travel;
            const wf: 0 | 1 | 2 | 3 = (Math.floor(tSec * 10 + v.delayMs) % 2 === 0 ? 1 : 3);
            drawZooCrowdSprite(ctx, v.variant, vx, vy, {
              pixelScale: 2,
              facing: v.targetX >= v.startX ? 1 : -1,
              walkFrame: wf,
              topColor: v.topColor,
              pantsColor: v.pantsColor,
              accentColor: v.accentColor,
            });
          }
        }

        // Big dramatic billowing dust/cloud burst that swallows the zookeeper so he disappears!
        if (elapsedMs >= 5220 && elapsedMs < 6350) {
          const p = (elapsedMs - 5220) / 1130;
          const radius = p < 0.35 ? 18 + (p / 0.35) * 62 : 80 + (p - 0.35) * 32;
          const alpha = p < 0.35 ? 0.96 : Math.max(0, 0.96 * (1 - (p - 0.35) / 0.65));
          drawFluffyPuff(ctx, zkX, zkY - 22, radius, alpha, '#FFFFFF');
          drawFluffyPuff(ctx, zkX - 38, zkY - 10, radius * 0.72, alpha * 0.85, '#F2ECE1');
          drawFluffyPuff(ctx, zkX + 40, zkY - 12, radius * 0.75, alpha * 0.85, '#F2ECE1');
        }

        ctx.restore();

        // Smooth cloud-wash crossfade into the REAL full zoo map (6.2s -> 7.5s)
        if (elapsedMs >= 6200) {
          const blend = easeInOutQuad((elapsedMs - 6200) / 1300);
          ctx.save();
          ctx.globalAlpha = blend;
          renderZooScene(ctx, finaleScene, {
            includeGrid: true,
            animTimeSec: tSec,
          });
          ctx.restore();
        }

        if (elapsedMs < 2500) {
          updateCaption('7h58. Dernière ronde avant l’ouverture…');
        } else if (elapsedMs < 4500) {
          updateCaption('Le portail s’ouvre. Les enclos s’éveillent…');
        } else {
          updateCaption('La foule envahit le parc… Où est passé le gardien ?');
        }
        updateHero(null);
      } else {
        // Scenes 4 & 5: Real live zoo board with secret wandering zookeeper + System scan beam
        renderZooScene(ctx, finaleScene, {
          includeGrid: true,
          animTimeSec: tSec,
        });

        // Subtle sweeping System scan beam (7.5s -> 9.6s)
        if (elapsedMs < 9600) {
          const sp = clamp01((elapsedMs - 7500) / 1950);
          const beamX = -80 + sp * (w + 160);
          const beamGrad = ctx.createLinearGradient(beamX - 90, 0, beamX + 20, 0);
          beamGrad.addColorStop(0, 'rgba(27, 107, 58, 0)');
          beamGrad.addColorStop(0.8, 'rgba(27, 107, 58, 0.24)');
          beamGrad.addColorStop(1, 'rgba(134, 217, 159, 0.65)');
          ctx.fillStyle = beamGrad;
          ctx.fillRect(beamX - 90, 0, 110, h);
          ctx.fillStyle = 'rgba(196, 238, 208, 0.85)';
          ctx.fillRect(beamX + 16, 0, 4, h);
          updateCaption('Le Système vient de lancer le scan…');
          updateHero(null);
        } else {
          updateCaption('C’est parti !');
          updateHero('Retrouvez-le avant le Système !');
        }
      }

      ctx.restore();
    };

    const renderRegionFrame = (elapsedMs: number) => {
      const tSec = elapsedMs / 1000;
      const w = DEFAULT_ZOO_WIDTH;
      const h = DEFAULT_ZOO_HEIGHT;
      const biome = regionStage?.biome ?? 'jungle';
      const animals = REGION_ANIMALS[biome];

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);

      if (elapsedMs >= 1350 && !firedDisguise) {
        firedDisguise = true;
        playDisguiseChimeSound(soundEnabledRef.current);
      }
      if (elapsedMs >= 2450 && !firedVanish) {
        firedVanish = true;
        playVanishPuffSound(soundEnabledRef.current);
      }

      // Soft biome tinted stage backdrop
      ctx.fillStyle = REGION_TINT[biome];
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(0, 345, w, 110);

      // Region showcase animals gently hopping
      animals.forEach((animalKind, idx) => {
        const ax = 200 + idx * 185;
        const hop = Math.max(0, Math.sin(tSec * 4 + idx * 1.1)) * 10;
        drawZooAnimalSprite(ctx, animalKind, ax, 320 - hop, {
          pixelScale: animalKind === 'giraffe' ? 2 : 3,
          facing: idx % 2 === 0 ? 1 : -1,
        });
      });

      // Zookeeper enters, changes disguise with a sparkle cloud, then vanishes into rush crowd
      if (elapsedMs < 2600) {
        const zkX = elapsedMs < 1100
          ? 240 + easeOutCubic(elapsedMs / 1100) * 240
          : 480;
        const zkY = 448;
        const useNewDisguise = elapsedMs >= 1350;
        drawZookeeperSprite(ctx, zkX, zkY, {
          pixelScale: 3,
          pose: useNewDisguise ? 'keys' : 'bucket',
          facing: 1,
          walkFrame: elapsedMs < 1100 ? ((Math.floor(tSec * 9) % 2) === 0 ? 1 : 3) : 0,
          disguise: useNewDisguise ? (regionStage?.disguise ?? 'classic') : 'classic',
        });

        // Disguise change cloud puff
        if (elapsedMs >= 1200 && elapsedMs < 1900) {
          const dp = (elapsedMs - 1200) / 700;
          drawFluffyPuff(ctx, zkX, zkY - 38, 22 + dp * 44, (1 - dp) * 0.9, '#FFFFFF');
        }
      }

      // Crowd burst hiding him at 2.3s -> 3.8s
      if (elapsedMs >= 2250) {
        const rushMs = elapsedMs - 2250;
        for (const v of rushCrowd) {
          const travel = easeOutCubic((rushMs * v.speed) / 950);
          const vx = v.startX + (v.targetX - v.startX) * travel;
          const vy = 320 + (v.targetY - 320) * 0.55;
          drawZooCrowdSprite(ctx, v.variant, vx, vy, {
            pixelScale: 2,
            facing: 1,
            walkFrame: (Math.floor(tSec * 12 + v.delayMs) % 2 === 0 ? 1 : 3),
            topColor: v.topColor,
            pantsColor: v.pantsColor,
            accentColor: v.accentColor,
          });
        }
        const cp = clamp01(rushMs / 900);
        drawFluffyPuff(ctx, 480, 410, 45 + cp * 120, (1 - cp * 0.65) * 0.95, '#FFFFFF');
      }

      // Opening white cloud curtain parting outward (0.0 -> 1.15s)
      if (elapsedMs < 1200) {
        const openP = easeOutCubic(elapsedMs / 1200);
        const offset = openP * 540;
        const alpha = 1 - openP * 0.95;
        drawFluffyPuff(ctx, 300 - offset, 280, 210, alpha, '#FFFFFF');
        drawFluffyPuff(ctx, 660 + offset, 290, 210, alpha, '#FFFFFF');
      }

      if (elapsedMs < 1350) {
        updateCaption(`Nouvelle région : ${regionStage?.regionLabel ?? ''}`);
        updateHero(regionStage?.regionLabel ?? null);
      } else if (elapsedMs < 2450) {
        updateCaption(`Attention ! Le gardien enfile : ${regionStage?.disguiseLabel ?? 'un déguisement'}`);
        updateHero(null);
      } else {
        updateCaption('Il disparaît dans la foule…');
        updateHero('À vous de jouer !');
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      if (finished) return;
      const elapsedMs = Math.max(0, now - startMs);
      setProgressPct(Math.min(100, (elapsedMs / durationMs) * 100));

      if (variant === 'opening') {
        renderOpeningFrame(elapsedMs);
      } else {
        renderRegionFrame(elapsedMs);
      }

      if (elapsedMs >= durationMs) {
        finished = true;
        onCompleteRef.current();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      finished = true;
      window.cancelAnimationFrame(rafId);
    };
  }, [durationMs, finaleScene, reducedMotion, regionStage, rushCrowd, variant]);

  if (reducedMotion) {
    return (
      <div className="cinematic-overlay" role="dialog" aria-label="Introduction du jeu">
        <div className="cinematic-stage-card cinematic-reduced-card">
          <h1 className="cinematic-hero-title">
            {variant === 'opening'
              ? 'Trouvez le gardien du zoo'
              : regionStage?.regionLabel ?? 'Nouveau chapitre'}
          </h1>
          <p className="cinematic-caption-text">
            {variant === 'opening'
              ? 'Le portail s’ouvre, la foule envahit le parc et le gardien disparaît… Retrouvez-le avant le Système !'
              : `Déguisement : ${regionStage?.disguiseLabel ?? 'Tenue de gardien'}. Retrouvez-le avant le Système !`}
          </p>
          <button type="button" className="btn-primary cinematic-start-btn" onClick={onComplete}>
            <span>Commencer</span>
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="cinematic-overlay"
      role="dialog"
      aria-label={variant === 'opening' ? 'Cinématique d’ouverture' : 'Introduction de chapitre'}
      data-testid="opening-cinematic"
    >
      <div className="cinematic-frame">
        <button
          type="button"
          className="cinematic-skip-btn"
          onClick={onComplete}
          data-testid="skip-cinematic-btn"
        >
          <span>Passer</span>
          <span className="material-symbols-outlined" aria-hidden="true">
            skip_next
          </span>
        </button>

        <canvas
          ref={canvasRef}
          width={DEFAULT_ZOO_WIDTH}
          height={DEFAULT_ZOO_HEIGHT}
          className="cinematic-canvas"
        />

        {heroTitle && (
          <div className="cinematic-hero-banner" aria-live="polite">
            <span className="cinematic-hero-title">{heroTitle}</span>
          </div>
        )}

        <div className="cinematic-caption-bar" aria-live="polite">
          <p className="cinematic-caption-text">{caption}</p>
          <div className="cinematic-progress-track" aria-hidden="true">
            <div
              className="cinematic-progress-fill"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
