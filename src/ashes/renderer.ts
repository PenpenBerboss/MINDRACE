import {
  drawBoss,
  drawBreakable,
  drawCollectible,
  drawEnemy,
  drawExitPortal,
  drawHazard,
  drawKael,
  drawNpc,
  drawPlatform,
  drawProjectile,
  drawSwitch,
  drawWindZone,
} from './sprites';
import type {
  BossState,
  EnemyState,
  FloatingTextState,
  LevelDef,
  ParticleState,
  PlayerState,
  ProjectileState,
  RuntimeBreakable,
  RuntimeCollectible,
  RuntimePlatform,
  RuntimeSwitch,
  WorldId,
} from './types';

export interface RenderContextState {
  level: LevelDef;
  player: PlayerState;
  platforms: RuntimePlatform[];
  breakables: RuntimeBreakable[];
  collectibles: RuntimeCollectible[];
  switches: RuntimeSwitch[];
  enemies: EnemyState[];
  boss: BossState | null;
  projectiles: ProjectileState[];
  particles: ParticleState[];
  floatingTexts: FloatingTextState[];
  checkpointReached: boolean;
  nearbyNpcId: string | null;
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  time: number;
  bladeColor: string;
  cloakColor: string;
}

const INK = '#130e17';
let cachedPaperPattern: CanvasPattern | null = null;

function getPaperPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedPaperPattern) return cachedPaperPattern;
  if (typeof document === 'undefined') return null;

  const tile = document.createElement('canvas');
  tile.width = 160;
  tile.height = 160;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 650; i++) {
    const x = rand() * 160;
    const y = rand() * 160;
    const r = 0.5 + rand() * 1.4;
    const dark = rand() > 0.45;
    tctx.fillStyle = dark ? `rgba(18, 12, 22, ${0.03 + rand() * 0.05})` : `rgba(255, 244, 222, ${0.03 + rand() * 0.045})`;
    tctx.beginPath();
    tctx.arc(x, y, r, 0, Math.PI * 2);
    tctx.fill();
  }

  tctx.strokeStyle = 'rgba(255, 238, 210, 0.028)';
  tctx.lineWidth = 0.7;
  for (let i = 0; i < 24; i++) {
    const x = rand() * 160;
    const y = rand() * 160;
    tctx.beginPath();
    tctx.moveTo(x, y);
    tctx.lineTo(x + 12 + rand() * 18, y + (rand() - 0.5) * 6);
    tctx.stroke();
  }

  cachedPaperPattern = ctx.createPattern(tile, 'repeat');
  return cachedPaperPattern;
}

function drawMoon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, style: 'mint' | 'blood' | 'amber' | 'yellow' | 'eclipse') {
  const halo = ctx.createRadialGradient(x, y, r * 0.68, x, y, r * 1.9);
  halo.addColorStop(
    0,
    style === 'blood' || style === 'eclipse'
      ? 'rgba(244, 63, 94, 0.45)'
      : style === 'amber'
        ? 'rgba(253, 186, 116, 0.44)'
        : style === 'yellow'
          ? 'rgba(254, 240, 138, 0.42)'
          : 'rgba(216, 236, 224, 0.45)',
  );
  halo.addColorStop(1, 'rgba(216, 236, 224, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  const disc = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r);
  if (style === 'blood') {
    disc.addColorStop(0, '#fda4af');
    disc.addColorStop(0.65, '#e11d48');
    disc.addColorStop(1, '#881337');
  } else if (style === 'amber') {
    disc.addColorStop(0, '#fef3c7');
    disc.addColorStop(0.65, '#f59e0b');
    disc.addColorStop(1, '#b45309');
  } else if (style === 'yellow') {
    disc.addColorStop(0, '#fef9c3');
    disc.addColorStop(0.7, '#eab308');
    disc.addColorStop(1, '#a16207');
  } else if (style === 'eclipse') {
    disc.addColorStop(0, '#130e17');
    disc.addColorStop(0.78, '#130e17');
    disc.addColorStop(0.95, '#fb7185');
    disc.addColorStop(1, '#f4c84d');
  } else {
    disc.addColorStop(0, '#eff7f2');
    disc.addColorStop(0.68, '#d4e5db');
    disc.addColorStop(1, '#a9c7be');
  }
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  if (style !== 'eclipse') {
    ctx.fillStyle = 'rgba(20, 14, 24, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.28, y - r * 0.2, r * 0.22, r * 0.18, -0.3, 0, Math.PI * 2);
    ctx.ellipse(x + r * 0.26, y + r * 0.22, r * 0.18, r * 0.15, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#f4c84d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSpookyForestSilhouette(
  ctx: CanvasRenderingContext2D,
  vw: number,
  offsetX: number,
  color: string,
  baseY: number,
  scale: number,
  inkOutline: boolean,
) {
  const step = 138 * scale;
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  const count = Math.ceil(vw / step) + 3;
  for (let i = -1; i < count; i++) {
    const x = i * step - ((offsetX % step) + step) % step;
    const h = (115 + ((Math.abs(i) * 47) % 58)) * scale;
    const w = (16 + ((Math.abs(i) * 19) % 14)) * scale;
    ctx.beginPath();
    ctx.moveTo(x - w, baseY);
    ctx.quadraticCurveTo(x - w * 0.65, baseY - h * 0.45, x - w * 0.55, baseY - h * 0.85);
    ctx.quadraticCurveTo(x - w * 2.2, baseY - h * 0.95, x - w * 2.6, baseY - h * 1.15);
    ctx.quadraticCurveTo(x - w * 1.4, baseY - h * 1.0, x - w * 0.3, baseY - h * 0.95);
    ctx.quadraticCurveTo(x - w * 0.1, baseY - h * 1.35, x + w * 0.15, baseY - h * 1.38);
    ctx.quadraticCurveTo(x + w * 0.35, baseY - h * 1.0, x + w * 0.6, baseY - h * 0.92);
    ctx.quadraticCurveTo(x + w * 1.9, baseY - h * 1.12, x + w * 2.4, baseY - h * 0.9);
    ctx.quadraticCurveTo(x + w * 1.2, baseY - h * 0.86, x + w * 0.55, baseY - h * 0.72);
    ctx.quadraticCurveTo(x + w * 0.7, baseY - h * 0.35, x + w * 1.15, baseY);
    ctx.closePath();
    ctx.fill();
    if (inkOutline) ctx.stroke();
  }
}

function drawMistBank(ctx: CanvasRenderingContext2D, vw: number, y: number, h: number, offsetX: number, color: string, topColor: string) {
  const g = ctx.createLinearGradient(0, y - h * 0.4, 0, y + h);
  g.addColorStop(0, topColor);
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, y + h);
  for (let x = 0; x <= vw + 40; x += 36) {
    const wave = Math.sin((x + offsetX) * 0.018) * 14 + Math.cos((x + offsetX) * 0.042) * 7;
    ctx.lineTo(x, y + wave);
  }
  ctx.lineTo(vw + 40, y + h);
  ctx.closePath();
  ctx.fill();
}

function drawSkyCastles(ctx: CanvasRenderingContext2D, vw: number, camX: number, time: number) {
  // Distant sunlit clouds
  ctx.fillStyle = 'rgba(245, 248, 255, 0.82)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 155 + time * 6 - camX * 0.08) % (vw + 180) + vw + 180) % (vw + 180) - 90;
    const cy = 62 + (i % 3) * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 22, cy - 10, 26, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Iconic floating castle silhouette + tiny vintage airship!
  const shipX = ((180 + time * 14 - camX * 0.05) % (vw + 140) + vw + 140) % (vw + 140) - 70;
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(shipX, 112 + Math.sin(time * 2) * 3, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#78350f';
  ctx.fillRect(shipX - 8, 124 + Math.sin(time * 2) * 3, 16, 6);
}

function drawGothicCastle(ctx: CanvasRenderingContext2D, vw: number, vh: number, camX: number, redWindows: boolean) {
  ctx.fillStyle = '#1d1526';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  const count = Math.ceil(vw / 190) + 3;
  for (let i = -1; i < count; i++) {
    const x = i * 190 - ((camX * 0.14) % 190) + 40;
    const h = 155 + (Math.abs(i * 31) % 65);
    ctx.beginPath();
    ctx.rect(x, vh - h, 64, h);
    ctx.moveTo(x - 6, vh - h);
    ctx.lineTo(x + 32, vh - h - 52);
    ctx.lineTo(x + 70, vh - h);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (redWindows) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x + 22, vh - h + 28, 7, 11);
      ctx.fillRect(x + 38, vh - h + 52, 6, 10);
      ctx.fillStyle = '#1d1526';
    }
  }
}

function drawStorybookBackdrop(ctx: CanvasRenderingContext2D, world: WorldId, vw: number, vh: number, camX: number, time: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, vh);
  if (world === 'depths_of_ash') {
    sky.addColorStop(0, '#161124'); sky.addColorStop(0.45, '#3a1c34'); sky.addColorStop(0.8, '#6e283b'); sky.addColorStop(1, '#31131e');
  } else if (world === 'sky_kingdom') {
    sky.addColorStop(0, '#2a8bbd'); sky.addColorStop(0.55, '#68bce0'); sky.addColorStop(1, '#e6f2e8');
  } else if (world === 'whispering_forest') {
    sky.addColorStop(0, '#0a1628'); sky.addColorStop(0.5, '#112a40'); sky.addColorStop(1, '#1f4a4f');
  } else if (world === 'kings_ruins') {
    sky.addColorStop(0, '#1e1326'); sky.addColorStop(0.52, '#3d1e32'); sky.addColorStop(1, '#5f2d38');
  } else if (world === 'shadow_realm') {
    sky.addColorStop(0, '#121826'); sky.addColorStop(0.55, '#1f2b3a'); sky.addColorStop(1, '#2b1e36');
  } else if (world === 'heart_of_eternity') {
    sky.addColorStop(0, '#120816'); sky.addColorStop(0.45, '#3d122d'); sky.addColorStop(0.8, '#6f1d35'); sky.addColorStop(1, '#210c19');
  } else {
    sky.addColorStop(0, '#365260'); sky.addColorStop(0.38, '#4e6775'); sky.addColorStop(0.68, '#956888'); sky.addColorStop(1, '#c58ab0');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, vw, vh);

  if (world === 'sky_kingdom') {
    drawSkyCastles(ctx, vw, camX, time);
    drawMistBank(ctx, vw, vh * 0.72, vh * 0.34, camX * 0.2 + time * 14, 'rgba(240, 249, 255, 0.85)', 'rgba(255,255,255,0)');
    return;
  }

  const moonStyle =
    world === 'kings_ruins'
      ? 'blood'
      : world === 'depths_of_ash'
        ? 'amber'
        : world === 'shadow_realm'
          ? 'yellow'
          : world === 'heart_of_eternity'
            ? 'eclipse'
            : 'mint';

  drawMoon(ctx, world === 'heart_of_eternity' ? vw * 0.5 : vw * 0.72 - camX * 0.025, vh * 0.27, world === 'heart_of_eternity' ? 68 : 58, moonStyle);

  if (world === 'kings_ruins' || world === 'shadow_realm') {
    drawGothicCastle(ctx, vw, vh, camX, world === 'shadow_realm');
  }

  if (world === 'heart_of_eternity') {
    // Rotating golden-magenta Aether rings behind Aldric's throne!
    ctx.save();
    ctx.translate(vw * 0.5, vh * 0.27);
    ctx.strokeStyle = 'rgba(244, 200, 77, 0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 118, 34, time * 0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 102, 28, -time * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawSpookyForestSilhouette(
    ctx,
    vw,
    camX * 0.09,
    world === 'whispering_forest'
      ? '#134e4a'
      : world === 'depths_of_ash'
        ? '#4d233c'
        : world === 'shadow_realm'
          ? '#272f40'
          : '#a87a9c',
    vh * 0.8,
    0.92,
    false,
  );

  drawMistBank(
    ctx,
    vw,
    vh * 0.58,
    vh * 0.46,
    camX * 0.14 + time * 8,
    world === 'whispering_forest'
      ? 'rgba(20, 184, 166, 0.36)'
      : world === 'depths_of_ash'
        ? 'rgba(98, 34, 58, 0.72)'
        : world === 'shadow_realm'
          ? 'rgba(46, 30, 62, 0.65)'
          : 'rgba(176, 118, 162, 0.68)',
    'rgba(232, 188, 218, 0.08)',
  );

  drawSpookyForestSilhouette(
    ctx,
    vw,
    camX * 0.22,
    world === 'whispering_forest' ? '#0f2933' : world === 'depths_of_ash' ? '#2d1527' : '#4a2e4d',
    vh * 0.92,
    1.18,
    true,
  );

  // Floating atmospheric particles (cyan spores in Whispering Forest, embers in Ash/Eclipse)
  for (let i = 0; i < 18; i++) {
    const px = ((i * 53 + time * 10 - camX * 0.18) % vw + vw) % vw;
    const py =
      world === 'depths_of_ash' || world === 'heart_of_eternity'
        ? vh - (((i * 31 + time * (22 + (i % 4) * 5)) % vh + vh) % vh)
        : ((i * 41 + Math.sin(time * 1.4 + i) * 18) % vh + vh) % vh;
    ctx.fillStyle =
      world === 'whispering_forest'
        ? 'rgba(94, 234, 212, 0.78)'
        : world === 'depths_of_ash'
          ? 'rgba(253, 224, 71, 0.72)'
          : world === 'heart_of_eternity'
            ? 'rgba(253, 164, 175, 0.72)'
            : 'rgba(238, 246, 232, 0.44)';
    ctx.beginPath();
    ctx.arc(px, py, world === 'whispering_forest' ? 2.2 : 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function renderAshesFrame(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState,
  vw: number,
  vh: number,
  renderScaleX = 2,
  renderScaleY = renderScaleX,
) {
  ctx.save();
  ctx.setTransform(renderScaleX, 0, 0, renderScaleY, 0, 0);
  ctx.imageSmoothingEnabled = true;

  drawStorybookBackdrop(ctx, state.level.world, vw, vh, state.cameraX, state.time);

  ctx.save();
  ctx.translate(-(state.cameraX - state.shakeX), -(state.cameraY - state.shakeY));

  if (state.level.windZones) {
    for (const wz of state.level.windZones) {
      drawWindZone(ctx, wz, state.time);
    }
  }

  const portalLocked = Boolean(state.boss && !state.boss.defeated);
  drawExitPortal(ctx, state.level.exitX, state.level.exitY, state.time, portalLocked);

  for (const plat of state.platforms) {
    drawPlatform(ctx, plat, state.level.world, state.time);
  }

  for (const sw of state.switches) {
    drawSwitch(ctx, sw, state.time);
  }

  for (const cp of state.level.checkpoints) {
    const lit = state.checkpointReached;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cp.x, cp.y);
    ctx.lineTo(cp.x, cp.y - 34);
    ctx.lineTo(cp.x + 12, cp.y - 34);
    ctx.stroke();
    ctx.fillStyle = lit ? '#7dd3fc' : '#64748b';
    ctx.beginPath();
    ctx.roundRect(cp.x + 7, cp.y - 32, 10, 12, 4);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  for (const npc of state.level.npcs) {
    drawNpc(ctx, npc, state.time, state.nearbyNpcId === npc.id);
  }

  for (const br of state.breakables) drawBreakable(ctx, br);
  for (const col of state.collectibles) drawCollectible(ctx, col, state.time);
  for (const enemy of state.enemies) drawEnemy(ctx, enemy, state.time);
  if (state.boss) drawBoss(ctx, state.boss, state.time);

  drawKael(ctx, state.player, state.bladeColor, state.cloakColor, state.time);

  for (const pr of state.projectiles) drawProjectile(ctx, pr, state.time);
  for (const haz of state.level.hazards) drawHazard(ctx, haz, state.time);

  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / Math.max(0.01, pt.maxLife));
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, Math.max(1.2, pt.size * 0.72), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  for (const ft of state.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / Math.max(0.01, ft.maxLife));
    ctx.font = ft.crit ? '700 13px "Pixelify Sans", sans-serif' : '700 10.5px "Pixelify Sans", sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore();

  // Vintage paper grain overlay across every world
  const pattern = getPaperPattern(ctx);
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, vw, vh);
  }

  // Soft vignette
  const vig = ctx.createRadialGradient(vw * 0.5, vh * 0.48, vh * 0.36, vw * 0.5, vh * 0.5, vw * 0.68);
  vig.addColorStop(0, 'rgba(12, 8, 16, 0)');
  vig.addColorStop(1, 'rgba(12, 8, 16, 0.46)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, vw, vh);

  // Deep floor wash below level bounds during camera shake
  if (state.level.height - state.cameraY < vh + 24) {
    ctx.fillStyle = state.level.world === 'depths_of_ash' ? '#3a1019' : '#1b1121';
    ctx.fillRect(-16, state.level.height - state.cameraY - 4, vw + 32, vh + 64);
  }

  // Cinematic Boss Intro Letterbox & Title Banner!
  if (state.boss?.introActive) {
    const barH = Math.min(42, Math.max(28, vh * 0.12));
    ctx.fillStyle = 'rgba(12, 8, 16, 0.9)';
    ctx.fillRect(0, 0, vw, barH);
    ctx.fillRect(0, vh - barH, vw, barH);
    ctx.textAlign = 'center';
    ctx.font = '700 18px "Pixelify Sans", sans-serif';
    ctx.fillStyle = '#f4c84d';
    ctx.fillText(state.boss.name, vw / 2, vh - barH * 0.5);
    ctx.font = '600 10.5px "Inter", sans-serif';
    ctx.fillStyle = '#f5eedc';
    ctx.fillText(state.boss.title, vw / 2, vh - barH * 0.18);
  }

  ctx.restore();
}
