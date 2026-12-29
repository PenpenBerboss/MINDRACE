import type {
  BossState,
  EnemyState,
  HazardDef,
  NpcDef,
  PlayerState,
  ProjectileState,
  RuntimeBreakable,
  RuntimeCollectible,
  RuntimePlatform,
  RuntimeSwitch,
  WindZoneDef,
  WorldId,
} from './types';

const INK = '#130e17';
const CREAM = '#f5eedc';
const PALE_GOLD = '#f4c84d';

/** Draws a classic 1930s pie-cut cartoon eye. */
function drawPieEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  pupilColor = INK,
  glowColor = CREAM,
  lookDir = 1,
) {
  ctx.fillStyle = glowColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pie-cut pupil wedge
  const px = x + lookDir * rx * 0.25;
  ctx.fillStyle = pupilColor;
  ctx.beginPath();
  ctx.moveTo(px, y);
  ctx.arc(px, y, Math.min(rx, ry) * 0.56, -0.35, Math.PI * 1.48);
  ctx.closePath();
  ctx.fill();
}

/** Draws a wobbly hand-inked oval outline with subtle shadow fill. */
function inkStroke(ctx: CanvasRenderingContext2D, width = 1.8) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

export function drawTorch(ctx: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const flicker = Math.sin(time * 9 + x * 0.13) * 2.2;

  // Soft warm gouache halo
  const g = ctx.createRadialGradient(x, y - 14, 2, x, y - 14, 38 + flicker);
  g.addColorStop(0, 'rgba(255, 224, 140, 0.45)');
  g.addColorStop(0.5, 'rgba(218, 120, 145, 0.18)');
  g.addColorStop(1, 'rgba(218, 120, 145, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y - 14, 38 + flicker, 0, Math.PI * 2);
  ctx.fill();

  // Wrought-iron crooked lantern post
  ctx.beginPath();
  ctx.moveTo(x - 2, y);
  ctx.quadraticCurveTo(x - 4, y - 14, x + 2, y - 22);
  ctx.lineTo(x + 6, y - 22);
  inkStroke(ctx, 2.4);

  // Hanging lantern bulb
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(x + 6, y - 15, 4.5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.5);

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.ellipse(x + 6, y - 14, 2.4, 3.2 + flicker * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: 'autumn' | 'birch' | 'dead' | 'fern' | 'mushroom' | 'bonsai',
  time: number,
) {
  const sway = Math.sin(time * 1.4 + x * 0.03) * 2;
  ctx.save();
  ctx.translate(x, y);

  if (kind === 'fern') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 3, 0);
      ctx.quadraticCurveTo(i * 6 + sway * 0.4, -10, i * 9 + sway, -13 + Math.abs(i) * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (kind === 'mushroom') {
    // Giant glowing bioluminescent cyan mushroom (World 4: La Forêt des Murmures!)
    const glow = ctx.createRadialGradient(0, -48, 6, 0, -48, 56);
    glow.addColorStop(0, 'rgba(94, 234, 212, 0.48)');
    glow.addColorStop(1, 'rgba(45, 212, 191, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -48, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.quadraticCurveTo(-6, -24, -8 + sway * 0.4, -46);
    ctx.lineTo(8 + sway * 0.4, -46);
    ctx.quadraticCurveTo(6, -24, 10, 2);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 2);

    const capGrad = ctx.createRadialGradient(sway - 8, -56, 4, sway, -48, 34);
    capGrad.addColorStop(0, '#99f6e4');
    capGrad.addColorStop(0.55, '#14b8a6');
    capGrad.addColorStop(1, '#115e59');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.ellipse(sway, -48, 32, 18, 0, Math.PI, 0);
    ctx.quadraticCurveTo(sway, -38, sway - 32, -48);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 2.2);

    ctx.fillStyle = '#ccfbf1';
    ctx.beginPath();
    ctx.arc(sway - 12, -56, 3.5, 0, Math.PI * 2);
    ctx.arc(sway + 9, -58, 4.5, 0, Math.PI * 2);
    ctx.arc(sway + 2, -51, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (kind === 'bonsai') {
    // Twisted sunlit sky-tree (World 3: Le Royaume suspendu!)
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.quadraticCurveTo(-4, -28, -14 + sway * 0.4, -52);
    ctx.lineTo(-4 + sway * 0.4, -54);
    ctx.quadraticCurveTo(6, -32, 11, 2);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 2);

    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(-10 + sway, -58, 22, 11, -0.1, 0, Math.PI * 2);
    ctx.ellipse(12 + sway, -48, 17, 9, 0.1, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 2);
    ctx.restore();
    return;
  }

  // Twisted spooky purple-plum inked tree (matching reference!)
  const barkDark = kind === 'birch' ? '#584863' : '#3a223f';
  const barkMid = kind === 'birch' ? '#826c8c' : '#5e3963';
  const barkHi = kind === 'birch' ? '#b395b8' : '#9c628b';

  const grad = ctx.createLinearGradient(-16, 0, 16, 0);
  grad.addColorStop(0, barkDark);
  grad.addColorStop(0.55, barkMid);
  grad.addColorStop(1, barkHi);

  // Main gnarled trunk
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-16, 2);
  ctx.quadraticCurveTo(-9, -24, -12, -52);
  ctx.quadraticCurveTo(-24 + sway * 0.5, -66, -34 + sway, -76);
  ctx.quadraticCurveTo(-18 + sway * 0.5, -69, -8, -58);
  ctx.quadraticCurveTo(-2 + sway * 0.4, -76, -10 + sway, -96);
  ctx.quadraticCurveTo(4 + sway * 0.4, -78, 8, -58);
  ctx.quadraticCurveTo(22 + sway * 0.5, -70, 32 + sway, -82);
  ctx.quadraticCurveTo(20 + sway * 0.5, -62, 11, -48);
  ctx.quadraticCurveTo(9, -22, 18, 2);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 2);

  // Bark cross-hatch ink lines
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.quadraticCurveTo(-4, -24, -7, -42);
  ctx.moveTo(4, -8);
  ctx.quadraticCurveTo(2, -26, 6, -46);
  ctx.stroke();

  // Dripping vintage moss tendrils from branches
  ctx.strokeStyle = '#3b402c';
  ctx.lineWidth = 1.6;
  for (let i = -1; i <= 1; i++) {
    const bx = i * 20 + sway * 0.7;
    const by = -68 - Math.abs(i) * 4;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + sway * 0.6, by + 10, bx + sway * 0.9, by + 16);
    ctx.stroke();
  }

  // Some autumn/dead trees get the signature spooky cartoon face from the reference!
  if (kind === 'autumn' && Math.round(x) % 2 === 0) {
    // Yellow glowing cartoon eyes
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-4, -36, 3.2, 4.4, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(4, -37, 3.2, 4.4, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.fillRect(-3.5, -37, 1.8, 2.6);
    ctx.fillRect(3, -38, 1.8, 2.6);

    // Goofy crooked grin
    ctx.fillStyle = '#241427';
    ctx.beginPath();
    ctx.moveTo(-6, -24);
    ctx.quadraticCurveTo(1, -18, 7, -26);
    ctx.quadraticCurveTo(1, -24, -6, -24);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.3);
  }

  ctx.restore();
}

export function drawRuinPillar(ctx: CanvasRenderingContext2D, x: number, y: number, isVolcanic: boolean) {
  ctx.save();
  ctx.translate(x, y);

  // Hand-inked leaning tombstone or gothic ruin stone!
  const isCross = Math.round(x) % 3 === 0 && !isVolcanic;
  if (isCross) {
    ctx.fillStyle = '#474340';
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(-4, -38);
    ctx.lineTo(4, -38);
    ctx.lineTo(5, 0);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.8);

    ctx.fillStyle = '#57524f';
    ctx.beginPath();
    ctx.rect(-15, -31, 30, 8);
    ctx.fill();
    inkStroke(ctx, 1.8);
    ctx.restore();
    return;
  }

  const grad = ctx.createLinearGradient(-14, -40, 14, 0);
  grad.addColorStop(0, isVolcanic ? '#3d283d' : '#586270');
  grad.addColorStop(1, isVolcanic ? '#241626' : '#8591a0');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-13, 1);
  ctx.quadraticCurveTo(-15, -24, -10, -34);
  ctx.quadraticCurveTo(0, -42, 10, -33);
  ctx.quadraticCurveTo(15, -20, 13, 1);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 1.8);

  // Subtle hatching cracks
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.lineTo(-3, -10);
  ctx.moveTo(5, -26);
  ctx.lineTo(2, -19);
  ctx.lineTo(7, -15);
  ctx.stroke();

  // Quirky mustachioed tombstone face from the user's screenshot!
  if (!isVolcanic && Math.round(x) % 2 === 1) {
    drawPieEye(ctx, -4.5, -22, 2.8, 3.6, INK, CREAM, 1);
    drawPieEye(ctx, 4.5, -22, 2.8, 3.6, INK, CREAM, 1);
    // Cute vintage handlebar mustache
    ctx.fillStyle = '#1e1922';
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.quadraticCurveTo(-5, -18, -9, -13);
    ctx.quadraticCurveTo(-4, -12, 0, -13);
    ctx.quadraticCurveTo(4, -12, 9, -13);
    ctx.quadraticCurveTo(5, -18, 0, -15);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#1c1821';
    ctx.font = '700 8px "Pixelify Sans", serif';
    ctx.textAlign = 'center';
    ctx.fillText('RIP', 0, -18);
  }

  ctx.restore();
}

export function drawPlatform(
  ctx: CanvasRenderingContext2D,
  plat: RuntimePlatform,
  world: WorldId,
  time: number,
) {
  if (plat.broken) return;
  const x = plat.x;
  const y = plat.y;
  const w = plat.def.w;
  const h = plat.def.h;
  const { kind } = plat.def;

  // Environmental storytelling props sitting behind platform top edge
  if (plat.def.hasRuin) {
    drawRuinPillar(ctx, x + 32, y + 2, world === 'depths_of_ash');
  }
  if (plat.def.hasTree) {
    drawTree(ctx, x + Math.min(w - 34, Math.max(44, w * 0.72)), y + 4, plat.def.hasTree, time);
  }
  if (plat.def.hasTorch) {
    drawTorch(ctx, x + 22, y + 2, time);
    if (w > 190) drawTorch(ctx, x + w - 22, y + 2, time + 1.3);
  }

  // Timber plank bridge (hand-inked wobbly planks)
  if (kind === 'bridge') {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, '#78484f');
    grad.addColorStop(1, '#3d222b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h - 2, 6);
    ctx.fill();
    inkStroke(ctx, 2);

    for (let bx = x + 16; bx < x + w - 8; bx += 22) {
      ctx.beginPath();
      ctx.moveTo(bx, y + 1);
      ctx.lineTo(bx - 1, y + h - 3);
      inkStroke(ctx, 1.4);
      // Nail dots
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(bx - 6, y + 7, 1.3, 0, Math.PI * 2);
      ctx.arc(bx - 6, y + h - 7, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // Breakable cracked pillar
  if (kind === 'destructible') {
    const damaged = plat.hp < 40;
    ctx.fillStyle = '#57364e';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    inkStroke(ctx, 2.2);

    ctx.strokeStyle = damaged ? '#fef08a' : '#f472b6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.28, y + 2);
    ctx.lineTo(x + w * 0.36, y + h * 0.5);
    ctx.lineTo(x + w * 0.22, y + h - 2);
    ctx.moveTo(x + w * 0.68, y + 3);
    ctx.lineTo(x + w * 0.6, y + h * 0.6);
    ctx.lineTo(x + w * 0.74, y + h - 3);
    ctx.stroke();
    return;
  }

  if (kind === 'sky') {
    // Floating sunlit sky island with trailing waterfall ribbon!
    const grad = ctx.createLinearGradient(x, y, x, y + h + 18);
    grad.addColorStop(0, '#94a3b8');
    grad.addColorStop(0.5, '#64748b');
    grad.addColorStop(1, '#334155');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y + 6);
    ctx.lineTo(x + w, y + 6);
    ctx.lineTo(x + w - 12, y + h + 12);
    ctx.lineTo(x + w * 0.5, y + h + 26);
    ctx.lineTo(x + 12, y + h + 10);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 2.2);

    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.roundRect(x - 2, y, w + 4, 12, 6);
    ctx.fill();
    inkStroke(ctx, 2);

    if (w >= 180) {
      const wfX = x + w * 0.68;
      ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.fillRect(wfX, y + 10, 14, h + 75);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(wfX, y + 10, 14, h + 75);
    }
    return;
  }

  const isVolc = kind === 'volcanic' || world === 'depths_of_ash' || world === 'shadow_realm';
  const isWhisper = world === 'whispering_forest';
  const isRuins = world === 'kings_ruins' || world === 'heart_of_eternity';

  // Painted watercolor earth mound / cliff adapted per world!
  const bodyGrad = ctx.createLinearGradient(x, y, x, y + Math.min(120, h));
  if (world === 'shadow_realm') {
    bodyGrad.addColorStop(0, '#473c58');
    bodyGrad.addColorStop(0.35, '#2b2038');
    bodyGrad.addColorStop(1, '#130d1d');
  } else if (isWhisper) {
    bodyGrad.addColorStop(0, '#3a665a');
    bodyGrad.addColorStop(0.32, '#28404a');
    bodyGrad.addColorStop(1, '#121d2b');
  } else if (isRuins) {
    bodyGrad.addColorStop(0, '#5a5061');
    bodyGrad.addColorStop(0.35, '#3b3042');
    bodyGrad.addColorStop(1, '#1b1420');
  } else if (isVolc) {
    bodyGrad.addColorStop(0, '#733447');
    bodyGrad.addColorStop(0.28, '#461e2e');
    bodyGrad.addColorStop(1, '#1e0d18');
  } else {
    bodyGrad.addColorStop(0, '#a86462');
    bodyGrad.addColorStop(0.22, '#7d4447');
    bodyGrad.addColorStop(0.65, '#4c2631');
    bodyGrad.addColorStop(1, '#26121b');
  }

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(x, y + 10);
  // Gently undulating hand-drawn top edge
  for (let px = 0; px <= w; px += 28) {
    const wave = Math.sin((px + x) * 0.05) * 2.5;
    ctx.lineTo(x + Math.min(w, px), y + wave);
  }
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();

  // Thick top rim ink line
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Glossy painted top soil highlight / moss ridge
  ctx.strokeStyle = isVolc ? 'rgba(244, 158, 180, 0.38)' : 'rgba(248, 198, 178, 0.42)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 4);
  ctx.lineTo(x + w - 6, y + 4);
  ctx.stroke();

  // Slate-blue puddles on wider platforms (exact callback to user's reference!)
  if (!isVolc && w >= 190 && kind !== 'moving') {
    const puddleX = x + w * 0.56;
    const puddleW = Math.min(54, w * 0.22);
    ctx.fillStyle = '#7e93a8';
    ctx.beginPath();
    ctx.ellipse(puddleX, y + 7, puddleW * 0.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.3);
    // Subtle shimmer
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(puddleX - puddleW * 0.14, y + 6, puddleW * 0.18, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hand-inked soil squiggles & pebbles
  ctx.strokeStyle = 'rgba(19, 14, 23, 0.65)';
  ctx.lineWidth = 1.2;
  for (let rx = x + 18; rx < x + w - 20; rx += 42) {
    ctx.beginPath();
    ctx.moveTo(rx, y + 18);
    ctx.quadraticCurveTo(rx + 6, y + 15, rx + 12, y + 19);
    ctx.stroke();
    if (h > 44) {
      ctx.beginPath();
      ctx.ellipse(rx + 18, y + 32, 7, 4.5, 0.1, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Moving platform glowing cyan rune ribbon
  if (kind === 'moving') {
    const pulse = 0.55 + Math.sin(time * 5) * 0.35;
    ctx.fillStyle = `rgba(186, 230, 253, ${pulse})`;
    ctx.beginPath();
    ctx.roundRect(x + 12, y + h - 8, w - 24, 4, 2);
    ctx.fill();
  }
}

export function drawHazard(ctx: CanvasRenderingContext2D, h: HazardDef, time: number) {
  const x = h.x;
  const y = h.y;
  const w = h.w;

  if (h.kind === 'spikes' || h.kind === 'thorns') {
    const count = Math.max(1, Math.floor(w / 12));
    for (let i = 0; i < count; i++) {
      const sx = x + i * 12;
      ctx.fillStyle = h.kind === 'thorns' ? '#be123c' : '#9ca3af';
      ctx.beginPath();
      ctx.moveTo(sx, y + h.h);
      ctx.quadraticCurveTo(sx + 4, y + 3, sx + 6, y - 2);
      ctx.quadraticCurveTo(sx + 8, y + 4, sx + 12, y + h.h);
      ctx.closePath();
      ctx.fill();
      inkStroke(ctx, 1.5);
    }
    return;
  }

  // Painted vintage magma river with thick cartoon ink crests & bubbles!
  const glow = ctx.createLinearGradient(0, y - 34, 0, y + 26);
  glow.addColorStop(0, 'rgba(244, 114, 182, 0)');
  glow.addColorStop(0.55, 'rgba(239, 68, 68, 0.34)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0.65)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y - 34, w, 60);

  const lavaGrad = ctx.createLinearGradient(0, y, 0, y + h.h);
  lavaGrad.addColorStop(0, '#fb923c');
  lavaGrad.addColorStop(0.35, '#e11d48');
  lavaGrad.addColorStop(1, '#4c0519');
  ctx.fillStyle = lavaGrad;

  ctx.beginPath();
  ctx.moveTo(x, y + h.h);
  ctx.lineTo(x, y);
  for (let lx = x; lx <= x + w; lx += 22) {
    const wy = Math.sin(time * 3.8 + lx * 0.05) * 4.5;
    ctx.quadraticCurveTo(lx + 11, y + wy - 4, lx + 22, y + wy);
  }
  ctx.lineTo(x + w, y + h.h);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 2.2);

  // Cream-yellow foam highlights & popping bubbles
  for (let lx = x + 16; lx < x + w - 10; lx += 56) {
    const bob = Math.sin(time * 4.2 + lx * 0.1) * 3;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(lx, y + bob + 2, 10, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    if (Math.sin(time * 2.8 + lx) > 0.55) {
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.arc(lx + 20, y - 4 + bob, 4.5, 0, Math.PI * 2);
      ctx.fill();
      inkStroke(ctx, 1.3);
    }
  }
}

export function drawCollectible(ctx: CanvasRenderingContext2D, c: RuntimeCollectible, time: number) {
  if (c.collected) return;
  const x = c.def.x;
  const bob = Math.sin(time * 4 + c.bobOffset) * 3.5;
  const y = c.def.y + bob;

  if (c.def.kind === 'coin') {
    const squash = Math.max(0.32, Math.abs(Math.cos(time * 3.5 + c.bobOffset)));
    ctx.fillStyle = PALE_GOLD;
    ctx.beginPath();
    ctx.ellipse(x, y, 7.5 * squash, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.8);
    if (squash > 0.55) {
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.ellipse(x - 1.5, y - 2, 2.2 * squash, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (c.def.kind === 'apple') {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 7.5, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.8);
    // White cartoon shine crescent
    ctx.fillStyle = '#fecaca';
    ctx.beginPath();
    ctx.ellipse(x - 2.6, y - 1.6, 2, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Leaf
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(x + 3.5, y - 7.5, 4.5, 2.5, -0.45, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.2);
    return;
  }

  if (c.def.kind === 'aether_orb') {
    const g = ctx.createRadialGradient(x, y, 2, x, y, 18);
    g.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.8);
    ctx.fillStyle = CREAM;
    ctx.beginPath();
    ctx.arc(x - 2, y - 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (c.def.kind === 'relic') {
    const g = ctx.createRadialGradient(x, y, 2, x, y, 22);
    g.addColorStop(0, 'rgba(232, 121, 249, 0.8)');
    g.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d946ef';
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x + 8, y);
    ctx.lineTo(x, y + 12);
    ctx.lineTo(x - 8, y);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.8);
    return;
  }

  // Hand-inked treasure chest (no bob)
  const cy = c.def.y;
  if (c.def.secret) {
    const g = ctx.createRadialGradient(x, cy - 6, 3, x, cy - 6, 26);
    g.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
    g.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, cy - 6, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7c3f2c';
  ctx.beginPath();
  ctx.roundRect(x - 13, cy - 16, 26, 20, 5);
  ctx.fill();
  inkStroke(ctx, 2);
  ctx.fillStyle = PALE_GOLD;
  ctx.fillRect(x - 12, cy - 8, 24, 3);
  ctx.beginPath();
  ctx.roundRect(x - 3.5, cy - 10, 7, 7, 2);
  ctx.fill();
  inkStroke(ctx, 1.5);
}

export function drawBreakable(ctx: CanvasRenderingContext2D, b: RuntimeBreakable) {
  if (b.broken) return;
  const x = b.def.x;
  const y = b.def.y;
  const w = b.def.w;
  const h = b.def.h;
  const flash = b.hurtTimer > 0;

  if (b.def.kind === 'crystal') {
    ctx.fillStyle = flash ? '#ffffff' : '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y);
    ctx.lineTo(x + w, y + h * 0.45);
    ctx.lineTo(x + w * 0.8, y + h);
    ctx.lineTo(x + w * 0.2, y + h);
    ctx.lineTo(x, y + h * 0.45);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 2);
    return;
  }

  ctx.fillStyle = flash ? '#fef3c7' : b.def.kind === 'barrel' ? '#6d3b32' : '#854d39';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, b.def.kind === 'barrel' ? 8 : 3);
  ctx.fill();
  inkStroke(ctx, 2);

  if (b.def.kind === 'barrel') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 1, y + 7);
    ctx.lineTo(x + w - 1, y + 7);
    ctx.moveTo(x + 1, y + h - 7);
    ctx.lineTo(x + w - 1, y + h - 7);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 3);
    ctx.lineTo(x + w - 3, y + h - 3);
    ctx.moveTo(x + w - 3, y + 3);
    ctx.lineTo(x + 3, y + h - 3);
    inkStroke(ctx, 1.4);
  }
}

export function drawNpc(ctx: CanvasRenderingContext2D, npc: NpcDef, time: number, nearby: boolean) {
  const x = npc.x;
  const y = npc.y;
  const bob = Math.sin(time * 2.5 + x) * 1.5;

  ctx.save();
  ctx.translate(x, y + bob);

  // Expressive friendly ghost-stonemason / mustachioed lantern sage!
  ctx.fillStyle = '#7e7694';
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.quadraticCurveTo(-13, -24, -8, -32);
  ctx.quadraticCurveTo(0, -39, 8, -32);
  ctx.quadraticCurveTo(13, -24, 12, 0);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 2);

  drawPieEye(ctx, -4, -22, 3.2, 4.2, INK, CREAM, 1);
  drawPieEye(ctx, 4, -22, 3.2, 4.2, INK, CREAM, 1);

  // Charming handlebar mustache
  ctx.fillStyle = '#1b1422';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.quadraticCurveTo(-6, -18, -11, -12);
  ctx.quadraticCurveTo(-5, -10, 0, -12);
  ctx.quadraticCurveTo(5, -10, 11, -12);
  ctx.quadraticCurveTo(6, -18, 0, -14);
  ctx.closePath();
  ctx.fill();

  // Floating rubber-hose gloved waving hand holding glowing cheese/lantern pouch
  const wave = Math.sin(time * 5) * 4;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(11, -14);
  ctx.quadraticCurveTo(18, -20 + wave, 19, -28 + wave);
  ctx.stroke();

  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.arc(19, -29 + wave, 4, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.4);

  // Talk bubble above head
  const by = -46 + Math.sin(time * 4.5) * 2;
  ctx.fillStyle = nearby ? PALE_GOLD : CREAM;
  ctx.beginPath();
  ctx.roundRect(-10, by - 10, 20, 13, 6);
  ctx.fill();
  inkStroke(ctx, 1.6);
  ctx.fillStyle = INK;
  ctx.font = '700 9px "Pixelify Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(nearby ? '!' : '?', 0, by);

  ctx.restore();
}

export function drawExitPortal(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, locked: boolean) {
  ctx.save();
  ctx.translate(x, y);

  // Ornate crooked cartoon cemetery arch portal
  ctx.fillStyle = '#3f364d';
  ctx.beginPath();
  ctx.moveTo(-24, 2);
  ctx.quadraticCurveTo(-28, -38, 0, -60);
  ctx.quadraticCurveTo(28, -38, 24, 2);
  ctx.lineTo(14, 2);
  ctx.quadraticCurveTo(16, -32, 0, -46);
  ctx.quadraticCurveTo(-16, -32, -14, 2);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 2.4);

  // Swirling hypnosis vortex inside
  if (!locked) {
    const g = ctx.createRadialGradient(0, -24, 3, 0, -24, 34);
    g.addColorStop(0, 'rgba(224, 242, 254, 0.92)');
    g.addColorStop(0.5, 'rgba(186, 130, 224, 0.55)');
    g.addColorStop(1, 'rgba(186, 130, 224, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -24, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let t = 0; t < Math.PI * 3.5; t += 0.25) {
      const r = t * 1.4;
      const sx = Math.cos(t - time * 4) * r;
      const sy = -24 + Math.sin(t - time * 4) * r * 1.25;
      if (t === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, -32);
    ctx.lineTo(12, -14);
    ctx.moveTo(12, -32);
    ctx.lineTo(-12, -14);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawKael(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  bladeColor: string,
  cloakColor: string,
  time: number,
) {
  // Ghostly rubber-hose dodge afterimages
  for (const img of p.afterimages) {
    ctx.globalAlpha = Math.max(0, img.life * 0.42);
    ctx.fillStyle = '#c4b5fd';
    ctx.beginPath();
    ctx.ellipse(img.x + p.w / 2, img.y + p.h / 2, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (p.invulnTimer > 0 && Math.floor(time * 24) % 2 === 0 && p.dodgeTimer <= 0) {
    ctx.globalAlpha = 0.55;
  }

  const cx = p.x + p.w / 2;
  const by = p.y + p.h;
  const flash = p.hurtTimer > 0;
  const runBob = p.state === 'run' ? Math.abs(Math.sin(p.animTimer * 13)) * 2.5 : 0;
  const stride = p.state === 'run' ? Math.sin(p.animTimer * 13) * 6 : 0;
  const squashX = p.state === 'dodge' ? 1.24 : p.state === 'jump' ? 0.9 : 1;
  const squashY = p.state === 'dodge' ? 0.78 : p.state === 'jump' ? 1.12 : 1;

  ctx.save();
  ctx.translate(cx, by);
  ctx.scale(p.facing * squashX, squashY);

  // Flowing rubber-hose scarf / cloak behind Kael (inherits equipped gear/skin color!)
  const wave = Math.sin(time * 11) * 3;
  ctx.fillStyle = flash ? '#ffffff' : cloakColor;
  ctx.beginPath();
  ctx.moveTo(-4, -18 - runBob);
  ctx.quadraticCurveTo(-15, -20 + wave - runBob, -21, -11 + wave * 0.7 - runBob);
  ctx.quadraticCurveTo(-12, -10 - runBob, -4, -13 - runBob);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 1.5);

  // Curly little rubber-hose tail (playful Felix callback!)
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-5, -8 - runBob);
  ctx.quadraticCurveTo(-13, -7 - runBob, -12, -14 - runBob + wave * 0.4);
  ctx.stroke();

  // Rubber-hose noodle legs & chunky vintage boots
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, -9 - runBob);
  ctx.lineTo(-4 - stride, -2);
  ctx.moveTo(3, -9 - runBob);
  ctx.lineTo(4 + stride, -2);
  ctx.stroke();

  ctx.fillStyle = flash ? '#ffffff' : '#14101a';
  ctx.beginPath();
  ctx.ellipse(-3 - stride, -2, 4.8, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(5 + stride, -2, 4.8, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ink-black rounded torso
  ctx.fillStyle = flash ? '#ffffff' : '#14101a';
  ctx.beginPath();
  ctx.ellipse(0, -13 - runBob, 7.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.4);

  // Big expressive 1930s round head with pointed ears/plume crest
  ctx.fillStyle = flash ? '#ffffff' : '#14101a';
  ctx.beginPath();
  ctx.ellipse(0, -23.5 - runBob, 9.5, 8.8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Iconic twin pointed silhouette ears
  ctx.beginPath();
  ctx.moveTo(-7, -28 - runBob);
  ctx.lineTo(-9, -37 - runBob);
  ctx.lineTo(-1, -31 - runBob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1, -31 - runBob);
  ctx.lineTo(7, -37 - runBob);
  ctx.lineTo(8, -28 - runBob);
  ctx.closePath();
  ctx.fill();

  // Cream expressive muzzle / face mask
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.ellipse(1.5, -21 - runBob, 7.8, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 1.3);

  // Classic giant pie-cut eyes!
  drawPieEye(ctx, -1, -24.5 - runBob, 3.2, 4.5, INK, CREAM, 1);
  drawPieEye(ctx, 5, -24.5 - runBob, 3.1, 4.5, INK, CREAM, 1);

  // Expressive wide cartoon smile
  ctx.fillStyle = '#1b111c';
  ctx.beginPath();
  ctx.moveTo(-2, -19 - runBob);
  ctx.quadraticCurveTo(3, -15 - runBob, 7.5, -19 - runBob);
  ctx.closePath();
  ctx.fill();

  // Little cream gloves & glowing sword
  if (p.attackTimer > 0) {
    const progress = 1 - p.attackTimer / Math.max(0.01, p.attackDuration);
    const isHeavy = p.attackKind === 'heavy';
    const isSpecial = p.attackKind === 'special';
    const arcRadius = isHeavy ? 38 : isSpecial ? 42 : 30;
    const startA = -1.4 + progress * 0.45;
    const endA = Math.min(1.35, startA + 1.95);

    ctx.save();
    ctx.translate(4, -14 - runBob);

    // Bold hand-inked comic smear arc!
    ctx.strokeStyle = INK;
    ctx.lineWidth = isHeavy || isSpecial ? 12 : 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, arcRadius, startA, endA);
    ctx.stroke();

    ctx.strokeStyle = isHeavy || isSpecial ? '#fb923c' : PALE_GOLD;
    ctx.lineWidth = isHeavy || isSpecial ? 8 : 5.5;
    ctx.beginPath();
    ctx.arc(0, 0, arcRadius, startA, endA);
    ctx.stroke();

    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, arcRadius - 1, startA + 0.14, endA - 0.12);
    ctx.stroke();

    // Blade thrust
    ctx.fillStyle = bladeColor;
    ctx.beginPath();
    ctx.roundRect(4, -2.5, isHeavy ? 32 : 24, 5, 2);
    ctx.fill();
    inkStroke(ctx, 1.5);
    ctx.restore();
  } else {
    // Cream gloved fist + little golden magic pouch/sword resting at side
    ctx.fillStyle = bladeColor;
    ctx.beginPath();
    ctx.roundRect(2, -16 - runBob, 15, 4, 2);
    ctx.fill();
    inkStroke(ctx, 1.4);

    ctx.fillStyle = PALE_GOLD;
    ctx.beginPath();
    ctx.arc(2, -14 - runBob, 2.8, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.2);

    ctx.fillStyle = CREAM;
    ctx.beginPath();
    ctx.arc(4, -12 - runBob, 3.2, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.3);
  }

  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawEnemy(ctx: CanvasRenderingContext2D, e: EnemyState, time: number) {
  if (e.dead) return;
  const cx = e.x + e.w / 2;
  const by = e.y + e.h;
  const flash = e.hurtTimer > 0;
  const telegraph = e.telegraphTimer > 0;

  ctx.save();
  ctx.translate(cx, by);
  ctx.scale(e.facing, 1);

  if (e.kind === 'forest_spirit') {
    // Signature glistening pink-mauve jelly slime dome from the user's screenshot!
    const squish = Math.sin(time * 7 + e.animTimer) * 2;
    const grad = ctx.createRadialGradient(-3, -16, 2, 0, -10, 18);
    grad.addColorStop(0, flash ? '#ffffff' : '#d8b4fe');
    grad.addColorStop(0.55, flash ? '#ffffff' : '#9c5a7a');
    grad.addColorStop(1, flash ? '#ffffff' : '#4a233d');

    // Wavy ruffled slime base
    ctx.fillStyle = '#d4a3bc';
    ctx.beginPath();
    ctx.ellipse(0, -3, 15 + squish * 0.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.8);

    // Glossy jelly dome
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -4, 12.5 - squish * 0.35, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.8);

    // Shiny white cartoon specular highlight
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(-4.5, -10, 3.5, 1.8, -0.5, 0, Math.PI * 2);
    ctx.fill();
    drawPieEye(ctx, 2, -8, 2.2, 2.8, INK, CREAM, 1);
  } else if (e.kind === 'bat' || e.kind === 'fire_imp' || e.kind === 'ash_demon') {
    const flap = Math.sin(time * 16 + e.animTimer) * 7;
    const wingCol =
      e.kind === 'bat' ? '#4c2c52' : e.kind === 'fire_imp' ? '#ea580c' : '#6d28d9';
    const bodyCol =
      e.kind === 'bat' ? '#241428' : e.kind === 'fire_imp' ? '#9a3412' : '#312e81';

    // Scalloped bat/demon wings
    ctx.fillStyle = flash ? '#fff' : wingCol;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 4, -14);
      ctx.quadraticCurveTo(s * 16, -24 + flap, s * 22, -10 + flap);
      ctx.quadraticCurveTo(s * 13, -6 + flap * 0.5, s * 5, -9);
      ctx.closePath();
      ctx.fill();
      inkStroke(ctx, 1.5);
    }

    ctx.fillStyle = flash ? '#fff' : bodyCol;
    ctx.beginPath();
    ctx.ellipse(0, -13, 8.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.7);

    drawPieEye(ctx, -2.5, -14, 2.6, 3.6, telegraph ? '#ef4444' : INK, CREAM, 1);
    drawPieEye(ctx, 3.2, -14, 2.6, 3.6, telegraph ? '#ef4444' : INK, CREAM, 1);
  } else if (e.kind === 'soldier' || e.kind === 'ash_knight') {
    // Rattling 1930s rubber-hose skeleton warrior (matching dangling spooky vibe!)
    const walk = Math.sin(e.animTimer * 8) * 5;
    const armor = e.kind === 'ash_knight' ? '#7f1d1d' : '#71715a';

    // Noodle bone legs
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-3, -10);
    ctx.lineTo(-4 - walk, -1);
    ctx.moveTo(3, -10);
    ctx.lineTo(4 + walk, -1);
    ctx.stroke();

    // Tattered tunic torso
    ctx.fillStyle = flash ? '#fff' : armor;
    ctx.beginPath();
    ctx.roundRect(-8, -23, 16, 14, 5);
    ctx.fill();
    inkStroke(ctx, 1.7);

    // Big expressive skeleton head
    ctx.fillStyle = flash ? '#fff' : CREAM;
    ctx.beginPath();
    ctx.ellipse(0, -29, 8.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.8);

    drawPieEye(ctx, -2.5, -30, 2.8, 3.5, INK, '#fef08a', 1);
    drawPieEye(ctx, 3.5, -30, 2.8, 3.5, INK, '#fef08a', 1);

    // Grinning teeth jaw
    ctx.fillStyle = INK;
    ctx.fillRect(-4, -25, 8, 2.2);

    // Curved cartoon sabre
    ctx.fillStyle = e.kind === 'ash_knight' ? '#fb923c' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(8, -16);
    ctx.quadraticCurveTo(18, -22, 22, -13);
    ctx.lineTo(10, -13);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.5);
  } else if (e.kind === 'mage') {
    // Floating spooky rag-doll puppet skeleton/ghost casting fire orbs!
    const bob = Math.sin(time * 4 + e.animTimer) * 4;
    ctx.translate(0, bob);

    // Hanging spectral tether line hint
    ctx.fillStyle = flash ? '#fff' : '#8b8362';
    ctx.beginPath();
    ctx.moveTo(-10, -26);
    ctx.quadraticCurveTo(-14, -4, -6, 0);
    ctx.lineTo(6, 0);
    ctx.quadraticCurveTo(14, -4, 10, -26);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.8);

    ctx.fillStyle = flash ? '#fff' : CREAM;
    ctx.beginPath();
    ctx.ellipse(0, -30, 8, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.8);
    drawPieEye(ctx, -2.5, -31, 2.6, 3.5, INK, '#fde047', 1);
    drawPieEye(ctx, 3, -31, 2.6, 3.5, INK, '#fde047', 1);

    // Glowing orb hovering in cream glove
    ctx.fillStyle = telegraph ? '#ffffff' : '#fb923c';
    ctx.beginPath();
    ctx.arc(13, -18, 5, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 1.4);
  } else {
    // Armored Knight & Lava Golem: hulking 1930s inked brutes!
    const isLava = e.kind === 'lava_golem';
    const walk = Math.sin(e.animTimer * 6) * 3;
    ctx.fillStyle = flash ? '#fff' : isLava ? '#7f1d1d' : '#4b5563';
    ctx.beginPath();
    ctx.roundRect(-14, -36, 28, 28, 9);
    ctx.fill();
    inkStroke(ctx, 2.2);

    ctx.fillStyle = '#1f1622';
    ctx.fillRect(-10 - walk, -10, 8, 10);
    ctx.fillRect(2 + walk, -10, 8, 10);

    // Horned head
    ctx.fillStyle = flash ? '#fff' : isLava ? '#450a0a' : '#374151';
    ctx.beginPath();
    ctx.arc(0, -38, 10, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 2);

    drawPieEye(ctx, -3, -39, 3, 3.8, INK, isLava ? '#fde047' : CREAM, 1);
    drawPieEye(ctx, 4, -39, 3, 3.8, INK, isLava ? '#fde047' : CREAM, 1);

    // Big crooked cleaver
    ctx.fillStyle = isLava ? '#fb923c' : '#d1d5db';
    ctx.beginPath();
    ctx.roundRect(12, -26, 20, 7, 3);
    ctx.fill();
    inkStroke(ctx, 1.8);
  }

  ctx.restore();

  // Hand-inked micro HP bar
  if (e.hp < e.maxHp) {
    const bw = Math.max(22, e.w);
    const pct = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = '#1a121f';
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2 - 1, e.y - 11, bw + 2, 5, 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(cx - bw / 2, e.y - 10, bw * pct, 3, 1.5);
    ctx.fill();
  }
}

export function drawWindZone(ctx: CanvasRenderingContext2D, wz: WindZoneDef, time: number) {
  const grad = ctx.createLinearGradient(wz.x, wz.y + wz.h, wz.x, wz.y);
  grad.addColorStop(0, 'rgba(186, 230, 253, 0.24)');
  grad.addColorStop(1, 'rgba(186, 230, 253, 0.02)');
  ctx.fillStyle = grad;
  ctx.fillRect(wz.x, wz.y, wz.w, wz.h);

  ctx.strokeStyle = 'rgba(245, 238, 220, 0.65)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const lx = wz.x + 14 + (i * (wz.w - 28)) / 3;
    const progress = ((time * 1.6 + i * 0.28) % 1);
    const sy = wz.y + wz.h - progress * wz.h;
    ctx.beginPath();
    ctx.moveTo(lx, sy);
    ctx.quadraticCurveTo(lx + Math.sin(time * 6 + i) * 7, sy - 16, lx, sy - 32);
    ctx.stroke();
  }
}

export function drawSwitch(ctx: CanvasRenderingContext2D, sw: RuntimeSwitch, time: number) {
  const x = sw.def.x;
  const y = sw.def.y;
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(-10, -24, 20, 24, 6);
  ctx.fill();
  inkStroke(ctx, 2);

  const glowColor = sw.activated ? '#4ade80' : '#f4c84d';
  const pulse = sw.activated ? 10 : 12 + Math.sin(time * 5) * 4;
  const g = ctx.createRadialGradient(0, -14, 2, 0, -14, pulse * 1.8);
  g.addColorStop(0, sw.activated ? 'rgba(74, 222, 128, 0.7)' : 'rgba(244, 200, 77, 0.75)');
  g.addColorStop(1, 'rgba(244, 200, 77, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, -14, pulse * 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = glowColor;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(6, -14);
  ctx.lineTo(0, -6);
  ctx.lineTo(-6, -14);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 1.5);

  ctx.restore();
}

export function drawBoss(ctx: CanvasRenderingContext2D, b: BossState, time: number) {
  if (b.defeated) return;
  const flash = b.hurtTimer > 0;
  const telegraph = b.action === 'telegraph' || b.action === 'roar';

  if (b.kind === 'root_guardian') {
    const cx = b.x + b.w / 2;
    const by = b.y + b.h;
    const breathe = Math.sin(time * 3.2) * 3;
    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(b.facing, 1);

    // Colossal twisted woodland root guardian!
    ctx.fillStyle = flash ? '#fff' : '#52342c';
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.quadraticCurveTo(-40, -48, -28, -86 + breathe);
    ctx.quadraticCurveTo(0, -108 + breathe, 28, -84 + breathe);
    ctx.quadraticCurveTo(40, -46, 36, 0);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 3);

    // Moss crown & golden heart crystal in chest
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.ellipse(0, -88 + breathe, 38, 16, 0, Math.PI, 0);
    ctx.fill();
    inkStroke(ctx, 2.2);

    drawPieEye(ctx, -11, -66 + breathe, 5.5, 6.5, INK, telegraph ? '#ffffff' : '#fde047', 1);
    drawPieEye(ctx, 12, -66 + breathe, 5.5, 6.5, INK, telegraph ? '#ffffff' : '#fde047', 1);

    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.moveTo(0, -46 + breathe);
    ctx.lineTo(10, -34 + breathe);
    ctx.lineTo(0, -20 + breathe);
    ctx.lineTo(-10, -34 + breathe);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.8);
    ctx.restore();
    return;
  }

  if (b.kind === 'aurelion') {
    const cx = b.x + b.w / 2;
    const by = b.y + b.h;
    const flap = Math.sin(time * 7) * 14;
    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(b.facing, 1);

    // Radiant winged wind guardian!
    for (const s of [-1, 1]) {
      ctx.fillStyle = flash ? '#fff' : '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(s * 8, -58);
      ctx.quadraticCurveTo(s * 56, -98 + flap, s * 66, -42 + flap);
      ctx.quadraticCurveTo(s * 34, -46, s * 10, -38);
      ctx.closePath();
      ctx.fill();
      inkStroke(ctx, 2.4);
    }

    ctx.fillStyle = flash ? '#fff' : '#0284c7';
    ctx.beginPath();
    ctx.ellipse(0, -46, 22, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 2.6);

    ctx.fillStyle = '#f4c84d';
    ctx.beginPath();
    ctx.arc(0, -76, 15, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 2.4);

    drawPieEye(ctx, -4, -78, 3.8, 4.8, INK, CREAM, 1);
    drawPieEye(ctx, 6, -78, 3.8, 4.8, INK, CREAM, 1);
    ctx.restore();
    return;
  }

  if (b.kind === 'whisper_queen') {
    const cx = b.x + b.w / 2;
    const by = b.y + b.h;
    const bob = Math.sin(time * 3.5) * 4;
    ctx.save();
    ctx.translate(cx, by + bob);
    ctx.scale(b.facing, 1);

    // Bioluminescent royal gown & mushroom-halo crown!
    ctx.fillStyle = flash ? '#fff' : '#0f766e';
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.quadraticCurveTo(-18, -48, -12, -74);
    ctx.lineTo(12, -74);
    ctx.quadraticCurveTo(18, -48, 28, 0);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 2.6);

    ctx.fillStyle = '#99f6e4';
    ctx.beginPath();
    ctx.ellipse(0, -88, 36, 14, 0, Math.PI, 0);
    ctx.fill();
    inkStroke(ctx, 2.4);

    ctx.fillStyle = flash ? '#fff' : CREAM;
    ctx.beginPath();
    ctx.arc(0, -76, 13, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 2.2);
    drawPieEye(ctx, -4, -77, 3.5, 4.2, INK, '#5eead4', 1);
    drawPieEye(ctx, 5, -77, 3.5, 4.2, INK, '#5eead4', 1);
    ctx.restore();
    return;
  }

  if (b.kind === 'faceless_knight' || b.kind === 'aldric') {
    const isAldric = b.kind === 'aldric';
    const cx = b.x + b.w / 2;
    const by = b.y + b.h;
    const breathe = Math.sin(time * 4) * 2.5;
    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(b.facing, 1);

    // Regal crimson/gold cape
    ctx.fillStyle = isAldric ? '#9f1239' : '#334155';
    ctx.beginPath();
    ctx.moveTo(-16, -64 + breathe);
    ctx.quadraticCurveTo(-42, -30, -34, -2);
    ctx.lineTo(-4, -18);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 2.4);

    ctx.fillStyle = flash ? '#fff' : isAldric ? '#f4c84d' : '#475569';
    ctx.beginPath();
    ctx.roundRect(-24, -68 + breathe, 48, 50, 14);
    ctx.fill();
    inkStroke(ctx, 2.8);

    ctx.fillStyle = '#1e1b2e';
    ctx.beginPath();
    ctx.roundRect(-16, -20, 12, 20, 4);
    ctx.roundRect(4, -20, 12, 20, 4);
    ctx.fill();
    inkStroke(ctx, 2.2);

    ctx.fillStyle = flash ? '#fff' : isAldric ? CREAM : '#130e17';
    ctx.beginPath();
    ctx.arc(0, -78 + breathe, 15, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 2.6);

    if (isAldric) {
      // Golden sovereign crown
      ctx.fillStyle = '#f4c84d';
      ctx.beginPath();
      ctx.moveTo(-14, -88 + breathe);
      ctx.lineTo(-10, -104 + breathe);
      ctx.lineTo(-2, -93 + breathe);
      ctx.lineTo(0, -106 + breathe);
      ctx.lineTo(4, -93 + breathe);
      ctx.lineTo(12, -104 + breathe);
      ctx.lineTo(14, -88 + breathe);
      ctx.closePath();
      ctx.fill();
      inkStroke(ctx, 2);
      drawPieEye(ctx, -4, -79 + breathe, 3.6, 4.4, INK, '#5eead4', 1);
      drawPieEye(ctx, 6, -79 + breathe, 3.6, 4.4, INK, '#5eead4', 1);
    } else {
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(-7, -80 + breathe, 14, 3);
    }

    const swing = b.action === 'slam' ? 14 : b.action === 'telegraph' ? -26 : 0;
    ctx.fillStyle = isAldric ? '#5eead4' : '#fb7185';
    ctx.beginPath();
    ctx.roundRect(18, -46 + swing + breathe, 46, 10, 4);
    ctx.fill();
    inkStroke(ctx, 2.2);
    ctx.restore();
    return;
  }

  if (b.kind === 'first_guardian') {
    const cx = b.x + b.w / 2;
    const by = b.y + b.h;
    const breathe = Math.sin(time * 3.8) * 4;
    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(b.facing, 1);

    // Towering shadow-beast boss echoing World 6 attachment!
    ctx.fillStyle = flash ? '#fff' : '#1f1928';
    ctx.beginPath();
    ctx.ellipse(0, -58 + breathe, 44, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    inkStroke(ctx, 3.2);

    // Jagged dorsal shadow spines
    ctx.fillStyle = '#3b2e4d';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 12 - 12, -96 + breathe);
      ctx.lineTo(i * 12 - 4, -124 + breathe);
      ctx.lineTo(i * 12 + 8, -96 + breathe);
      ctx.closePath();
      ctx.fill();
      inkStroke(ctx, 2);
    }

    // Glowing violet monster eye & wide fang grin
    drawPieEye(ctx, 14, -76 + breathe, 8, 9, INK, telegraph ? '#f0abfc' : '#a855f7', 1);
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.moveTo(-4, -56 + breathe);
    ctx.quadraticCurveTo(18, -42 + breathe, 36, -58 + breathe);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 2);
    ctx.restore();
    return;
  }

  // ============== IGNAR, LE DÉVOREUR DE ROYAUMES ==============
  const cx = b.x + b.w / 2;
  const by = b.y + b.h;
  const flap = Math.sin(time * 5.2) * 16;
  const breathe = Math.sin(time * 3.1) * 4;
  const jawOpen = b.action === 'fire_breath' || b.action === 'roar' || b.action === 'telegraph' ? 14 : 2;

  ctx.save();
  ctx.translate(cx, by);
  ctx.scale(b.facing, 1);

  for (const dir of [-1, 1]) {
    ctx.fillStyle = flash ? '#fff' : dir === -1 ? '#9f1239' : '#be123c';
    ctx.beginPath();
    ctx.moveTo(dir * 12, -112 + breathe);
    ctx.quadraticCurveTo(dir * 86, -182 + flap, dir * 108, -96 + flap);
    ctx.quadraticCurveTo(dir * 72, -104 + flap * 0.6, dir * 56, -78 + flap * 0.4);
    ctx.quadraticCurveTo(dir * 32, -88, dir * 10, -76);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 3);
  }

  ctx.strokeStyle = INK;
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(28, -26);
  ctx.quadraticCurveTo(78, -26, 94, -52 + breathe);
  ctx.stroke();
  ctx.strokeStyle = '#4c263f';
  ctx.lineWidth = 14;
  ctx.stroke();

  const bodyGrad = ctx.createRadialGradient(-16, -86, 12, 0, -72, 74);
  bodyGrad.addColorStop(0, flash ? '#fff' : '#6f3e59');
  bodyGrad.addColorStop(1, flash ? '#fff' : '#311a2c');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, -74 + breathe, 54, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 3.2);

  ctx.fillStyle = b.phase === 3 ? '#fef08a' : '#f4a261';
  ctx.beginPath();
  ctx.ellipse(0, -64 + breathe, 24, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 2);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-20, -64 + i * 13 + breathe);
    ctx.quadraticCurveTo(0, -58 + i * 13 + breathe, 20, -64 + i * 13 + breathe);
    inkStroke(ctx, 1.6);
  }

  ctx.fillStyle = flash ? '#fff' : '#582c42';
  ctx.beginPath();
  ctx.ellipse(18, -138 + breathe, 42, 28, -0.08, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 3);

  ctx.fillStyle = PALE_GOLD;
  ctx.beginPath();
  ctx.moveTo(-4, -158 + breathe);
  ctx.quadraticCurveTo(-22, -196 + breathe, 4, -200 + breathe);
  ctx.quadraticCurveTo(6, -172 + breathe, 10, -158 + breathe);
  ctx.closePath();
  ctx.fill();
  inkStroke(ctx, 2.4);

  drawPieEye(ctx, 14, -142 + breathe, 8, 10, INK, telegraph ? '#ffffff' : '#fef08a', 1);
  drawPieEye(ctx, 34, -140 + breathe, 7, 9, INK, telegraph ? '#ffffff' : '#fef08a', 1);

  ctx.fillStyle = '#fb923c';
  ctx.beginPath();
  ctx.ellipse(26, -118 + breathe + jawOpen * 0.4, 24, jawOpen + 3, 0, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 2);

  ctx.fillStyle = CREAM;
  for (let t = 0; t < 4; t++) {
    ctx.beginPath();
    ctx.moveTo(8 + t * 11, -124 + breathe);
    ctx.lineTo(13 + t * 11, -115 + breathe);
    ctx.lineTo(18 + t * 11, -124 + breathe);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 1.3);
  }

  ctx.restore();
}

export function drawProjectile(ctx: CanvasRenderingContext2D, pr: ProjectileState, time: number) {
  const x = pr.x;
  const y = pr.y;

  if (pr.kind === 'aether_wave' || pr.kind === 'wind_blade') {
    const dir = pr.vx >= 0 ? 1 : -1;
    const isWind = pr.kind === 'wind_blade';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-6, 0, pr.radius, -1.25, 1.25);
    ctx.stroke();

    ctx.strokeStyle = isWind ? '#7dd3fc' : '#fb923c';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(-6, 0, pr.radius, -1.2, 1.2);
    ctx.stroke();

    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-4, 0, pr.radius - 1, -1.05, 1.05);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (pr.kind === 'shockwave') {
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(x - pr.radius, y);
    ctx.quadraticCurveTo(x, y - 22 - Math.sin(time * 18) * 3, x + pr.radius, y);
    ctx.closePath();
    ctx.fill();
    inkStroke(ctx, 2);
    return;
  }

  const isSpore = pr.kind === 'spore_orb';
  ctx.fillStyle = isSpore ? '#14b8a6' : '#ef4444';
  ctx.beginPath();
  ctx.arc(x, y, pr.radius + 2, 0, Math.PI * 2);
  ctx.fill();
  inkStroke(ctx, 2);

  ctx.fillStyle = isSpore ? '#ccfbf1' : '#fef08a';
  ctx.beginPath();
  ctx.arc(x - 1, y - 1, Math.max(2, pr.radius * 0.58), 0, Math.PI * 2);
  ctx.fill();
}
