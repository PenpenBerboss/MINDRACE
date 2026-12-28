export type CityPropKind =
  | 'building_shop'
  | 'building_tall'
  | 'building_glass'
  | 'building_brick'
  | 'taxi'
  | 'car_red'
  | 'car_blue'
  | 'bus'
  | 'street_lamp'
  | 'kiosk'
  | 'bench'
  | 'tree_planter';

export interface CityProp {
  kind: CityPropKind;
  x: number; // baseline center X
  y: number; // baseline foot Y (used for Y-sorting)
  w: number;
  h: number;
  accent?: string;
}

export interface CityObstacleRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Crisp pixel-art City layout obstacles (buildings & vehicles).
 * Leaves generous avenues, sidewalks, crosswalks, and central plaza so the
 * crowd and the disguised keeper walk naturally through ALL 16 sectors.
 */
export function getCityLayoutProps(width: number = 960, height: number = 600): CityProp[] {
  const sx = width / 960;
  const sy = height / 600;
  const p = (
    kind: CityPropKind,
    cx: number,
    fy: number,
    w: number,
    h: number,
    accent?: string,
  ): CityProp => ({
    kind,
    x: Math.round(cx * sx),
    y: Math.round(fy * sy),
    w: Math.round(w * sx),
    h: Math.round(h * sy),
    accent,
  });

  return [
    // --- Quartier Marché (top-left: A1, A2, B1, B2) ---
    p('building_shop', 92, 108, 92, 74, '#DC2626'),
    p('building_brick', 206, 102, 78, 80, '#B45309'),
    p('building_shop', 346, 104, 86, 72, '#0D9488'),
    p('kiosk', 148, 224, 44, 42, '#EA580C'),
    p('tree_planter', 274, 210, 28, 36),
    p('bench', 356, 228, 36, 18),

    // --- Avenue Centrale (top-right: A3, A4, B3, B4) ---
    p('building_brick', 588, 104, 86, 76, '#7C2D12'),
    p('building_tall', 706, 112, 82, 92, '#334155'),
    p('building_shop', 852, 106, 94, 74, '#2563EB'),
    p('building_shop', 626, 222, 80, 62, '#16A34A'),
    p('street_lamp', 540, 232, 10, 44),
    p('kiosk', 822, 222, 46, 40, '#2563EB'),
    p('tree_planter', 906, 230, 28, 36),

    // --- Quartier d'Affaires (bottom-left: C1, C2, D1, D2) ---
    p('building_glass', 96, 406, 86, 88, '#0EA5E9'),
    p('building_tall', 224, 400, 78, 90, '#475569'),
    p('building_glass', 358, 404, 80, 82, '#14B8A6'),
    p('building_brick', 112, 536, 90, 76, '#9A3412'),
    p('building_glass', 330, 534, 88, 78, '#0284C7'),
    p('tree_planter', 228, 520, 28, 36),
    p('bench', 274, 540, 36, 18),

    // --- Tour Métropole (bottom-right: C3, C4, D3, D4) ---
    p('building_tall', 606, 406, 86, 96, '#1E293B'),
    p('building_glass', 736, 402, 84, 92, '#0369A1'),
    p('building_tall', 868, 408, 90, 100, '#0F172A'),
    p('building_glass', 636, 538, 92, 84, '#0891B2'),
    p('building_brick', 834, 536, 96, 78, '#334155'),
    p('tree_planter', 736, 528, 28, 36),

    // --- Cars, Taxis & City Bus along the avenues ---
    p('taxi', 162, 294, 54, 24),
    p('car_red', 318, 294, 52, 22),
    p('bus', 666, 296, 92, 32),
    p('car_blue', 834, 294, 52, 22),
    p('taxi', 476, 148, 30, 48),
    p('car_red', 476, 476, 30, 46),

    // --- Street lamps along main boulevard ---
    p('street_lamp', 428, 178, 10, 42),
    p('street_lamp', 428, 364, 10, 42),
    p('street_lamp', 534, 364, 10, 42),
    p('street_lamp', 534, 514, 10, 42),
    p('street_lamp', 148, 344, 10, 40),
    p('street_lamp', 852, 344, 10, 40),
  ];
}

export function getCityObstacleRects(width: number = 960, height: number = 600): CityObstacleRect[] {
  const props = getCityLayoutProps(width, height);
  const rects: CityObstacleRect[] = [];
  for (const prop of props) {
    if (prop.kind === 'street_lamp' || prop.kind === 'bench') continue;
    // Footprints only cover the solid base so characters walk naturally in front of tall roofs
    const baseH = prop.kind.startsWith('building_')
      ? Math.round(prop.h * 0.42)
      : prop.kind === 'kiosk'
        ? Math.round(prop.h * 0.65)
        : Math.round(prop.h * 0.85);
    rects.push({
      x: prop.x - Math.round(prop.w * 0.5),
      y: prop.y - baseH,
      w: prop.w,
      h: baseH,
    });
  }
  return rects;
}

/**
 * Draws the crisp pixel-art City streetscape backdrop (asphalt avenues, dashed lanes,
 * white crosswalks, sidewalks with slab lines, and central plaza fountain).
 */
export function drawPixelCityBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  ctx.imageSmoothingEnabled = false;
  const halfW = Math.round(width * 0.5);
  const halfH = Math.round(height * 0.5);
  const roadW = Math.round(88 * (width / 960));
  const roadH = Math.round(80 * (height / 600));
  const curb = 4;

  // 1. Base light-stone sidewalks tinted subtly per urban district
  // Top-left: Quartier Marché (warm limestone)
  ctx.fillStyle = '#D9D2C5';
  ctx.fillRect(0, 0, halfW, halfH);
  // Top-right: Avenue Centrale (clean cream concrete)
  ctx.fillStyle = '#CFD4D8';
  ctx.fillRect(halfW, 0, width - halfW, halfH);
  // Bottom-left: Quartier d'Affaires (cool slate stone)
  ctx.fillStyle = '#C7D0D9';
  ctx.fillRect(0, halfH, halfW, height - halfH);
  // Bottom-right: Tour Métropole (polished plaza granite)
  ctx.fillStyle = '#BCC5CE';
  ctx.fillRect(halfW, halfH, width - halfW, height - halfH);

  // Subtle sidewalk paving tile joints
  ctx.fillStyle = 'rgba(15, 23, 42, 0.055)';
  for (let x = 0; x < width; x += 24) {
    ctx.fillRect(x, 0, 1, height);
  }
  for (let y = 0; y < height; y += 24) {
    ctx.fillRect(0, y, width, 1);
  }

  // Market colorful plaza carpet strip (Quartier Marché)
  ctx.fillStyle = '#E5DAC6';
  ctx.fillRect(16, 130, 400, 118);
  ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
  ctx.fillRect(24, 138, 384, 4);

  // 2. Sidewalk curbs bordering the two main asphalt avenues
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(halfW - roadW * 0.5 - curb, 0, roadW + curb * 2, height);
  ctx.fillRect(0, halfH - roadH * 0.5 - curb, width, roadH + curb * 2);

  // 3. Asphalt roadways
  ctx.fillStyle = '#334155';
  ctx.fillRect(Math.round(halfW - roadW * 0.5), 0, roadW, height);
  ctx.fillRect(0, Math.round(halfH - roadH * 0.5), width, roadH);

  // Subtle asphalt edge darkening
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(Math.round(halfW - roadW * 0.5), 0, 3, height);
  ctx.fillRect(Math.round(halfW + roadW * 0.5) - 3, 0, 3, height);
  ctx.fillRect(0, Math.round(halfH - roadH * 0.5), width, 3);
  ctx.fillRect(0, Math.round(halfH + roadH * 0.5) - 3, width, 3);

  // 4. Crisp dashed yellow/white lane markings
  ctx.fillStyle = '#E2E8F0';
  for (let y = 10; y < height; y += 30) {
    if (Math.abs(y - halfH) < roadH * 0.65) continue;
    ctx.fillRect(halfW - 2, y, 4, 16);
  }
  for (let x = 10; x < width; x += 30) {
    if (Math.abs(x - halfW) < roadW * 0.65) continue;
    ctx.fillRect(x, halfH - 2, 16, 4);
  }

  // 5. Bold white crosswalks (passages piétons) around the central intersection
  ctx.fillStyle = '#F8FAFC';
  const cwOffset = 52;
  for (let i = -3; i <= 3; i++) {
    // North & South crosswalks across vertical avenue
    ctx.fillRect(halfW + i * 11 - 3, halfH - roadH * 0.5 - 24, 6, 18);
    ctx.fillRect(halfW + i * 11 - 3, halfH + roadH * 0.5 + 6, 6, 18);
    // West & East crosswalks across horizontal avenue
    ctx.fillRect(halfW - roadW * 0.5 - 24, halfH + i * 10 - 3, 18, 6);
    ctx.fillRect(halfW + roadW * 0.5 + 6, halfH + i * 10 - 3, 18, 6);
  }
  // Extra crosswalks midway down avenues for rich street realism
  for (let i = -3; i <= 3; i++) {
    ctx.fillRect(190, halfH + i * 10 - 3, 14, 6);
    ctx.fillRect(764, halfH + i * 10 - 3, 14, 6);
    ctx.fillRect(halfW + i * 11 - 3, cwOffset + 42, 6, 14);
    ctx.fillRect(halfW + i * 11 - 3, height - cwOffset - 56, 6, 14);
  }

  // 6. Central intersection crisp urban roundabout medallion
  ctx.fillStyle = '#475569';
  ctx.fillRect(halfW - 22, halfH - 22, 44, 44);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(halfW - 18, halfH - 18, 36, 36);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(halfW - 12, halfH - 12, 24, 24);
  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(halfW - 6, halfH - 6, 12, 12);
}

/**
 * Draws a single crisp pixel-art urban prop (building, vehicle, street lamp, kiosk, etc.).
 */
export function drawCityPropSprite(ctx: CanvasRenderingContext2D, prop: CityProp): void {
  const left = Math.round(prop.x - prop.w * 0.5);
  const top = Math.round(prop.y - prop.h);
  const w = prop.w;
  const h = prop.h;
  ctx.imageSmoothingEnabled = false;

  // Ground contact shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.fillRect(left + 3, prop.y - 3, w, 6);

  if (prop.kind === 'street_lamp') {
    const px = Math.round(prop.x);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(px - 3, prop.y - 4, 6, 4);
    ctx.fillStyle = '#334155';
    ctx.fillRect(px - 1, prop.y - h, 3, h - 2);
    ctx.fillRect(px - 6, prop.y - h, 13, 3);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(px - 4, prop.y - h + 3, 8, 5);
    return;
  }

  if (prop.kind === 'bench') {
    ctx.fillStyle = '#475569';
    ctx.fillRect(left + 4, prop.y - 6, 4, 6);
    ctx.fillRect(left + w - 8, prop.y - 6, 4, 6);
    ctx.fillStyle = '#78350F';
    ctx.fillRect(left, prop.y - 12, w, 5);
    ctx.fillStyle = '#92400E';
    ctx.fillRect(left, prop.y - 18, w, 4);
    return;
  }

  if (prop.kind === 'tree_planter') {
    // Stone planter box
    ctx.fillStyle = '#64748B';
    ctx.fillRect(left + 2, prop.y - 10, w - 4, 10);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(left + 2, prop.y - 10, w - 4, 2);
    // Trunk
    ctx.fillStyle = '#78350F';
    ctx.fillRect(Math.round(prop.x) - 3, prop.y - 20, 6, 11);
    // Crisp foliage crown
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(left - 1, top - 1, w + 2, 20);
    ctx.fillStyle = '#15803D';
    ctx.fillRect(left + 1, top + 1, w - 2, 16);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(left + 4, top + 2, w - 10, 7);
    return;
  }

  if (prop.kind === 'kiosk') {
    const accent = prop.accent ?? '#EA580C';
    ctx.fillStyle = '#090D16';
    ctx.fillRect(left, top, w, h);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(left + 2, top + 12, w - 4, h - 14);
    // Service window
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(left + 6, top + 18, w - 12, 12);
    // Striped awning roof
    for (let sx = 0; sx < w; sx += 8) {
      ctx.fillStyle = (sx / 8) % 2 === 0 ? accent : '#FFFFFF';
      ctx.fillRect(left + sx, top + 2, Math.min(8, w - sx), 10);
    }
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(left - 2, top, w + 4, 3);
    return;
  }

  if (prop.kind === 'taxi' || prop.kind === 'car_red' || prop.kind === 'car_blue' || prop.kind === 'bus') {
    const bodyColor =
      prop.kind === 'taxi'
        ? '#FACC15'
        : prop.kind === 'car_red'
          ? '#DC2626'
          : prop.kind === 'car_blue'
            ? '#2563EB'
            : '#0D9488';
    const shadeColor =
      prop.kind === 'taxi'
        ? '#CA8A04'
        : prop.kind === 'car_red'
          ? '#991B1B'
          : prop.kind === 'car_blue'
            ? '#1E40AF'
            : '#0F766E';

    // Crisp outer ink box
    ctx.fillStyle = '#090D16';
    ctx.fillRect(left, top, w, h);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(left + 2, top + 2, w - 4, h - 4);
    ctx.fillStyle = shadeColor;
    ctx.fillRect(left + 2, prop.y - 6, w - 4, 4);

    // Windows
    ctx.fillStyle = '#0EA5E9';
    if (prop.kind === 'bus') {
      for (let wx = left + 8; wx < left + w - 14; wx += 14) {
        ctx.fillRect(wx, top + 6, 10, 10);
      }
      // Stripe
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(left + 2, top + 19, w - 4, 3);
    } else if (w >= h) {
      ctx.fillRect(left + 10, top + 5, w - 20, Math.max(6, h - 13));
      if (prop.kind === 'taxi') {
        ctx.fillStyle = '#090D16';
        ctx.fillRect(left + Math.round(w * 0.5) - 5, top - 3, 10, 4);
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(left + Math.round(w * 0.5) - 4, top - 2, 8, 2);
      }
    } else {
      ctx.fillRect(left + 5, top + 10, w - 10, Math.max(8, h - 22));
    }

    // Wheels
    ctx.fillStyle = '#090D16';
    if (w >= h) {
      ctx.fillRect(left + 6, prop.y - 3, 9, 4);
      ctx.fillRect(left + w - 15, prop.y - 3, 9, 4);
    } else {
      ctx.fillRect(left - 2, top + 8, 3, 9);
      ctx.fillRect(left + w - 1, top + 8, 3, 9);
      ctx.fillRect(left - 2, prop.y - 16, 3, 9);
      ctx.fillRect(left + w - 1, prop.y - 16, 3, 9);
    }
    return;
  }

  // --- Buildings / Immeubles ---
  const wallColor =
    prop.kind === 'building_glass'
      ? '#38BDF8'
      : prop.kind === 'building_tall'
        ? '#475569'
        : prop.kind === 'building_brick'
          ? '#B45309'
          : '#E2D6C3';
  const roofColor =
    prop.kind === 'building_glass'
      ? '#0C4A6E'
      : prop.kind === 'building_tall'
        ? '#1E293B'
        : prop.kind === 'building_brick'
          ? '#7C2D12'
          : '#64748B';
  const windowColor =
    prop.kind === 'building_glass' ? '#E0F2FE' : '#FEF3C7';
  const awningColor = prop.accent ?? '#DC2626';

  // Crisp outer ink border
  ctx.fillStyle = '#090D16';
  ctx.fillRect(left, top, w, h);

  // Roof deck
  ctx.fillStyle = roofColor;
  ctx.fillRect(left + 2, top + 2, w - 4, 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.fillRect(left + 4, top + 4, w - 8, 3);
  // Rooftop AC unit
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(left + 10, top + 6, 12, 7);

  // Main facade
  ctx.fillStyle = wallColor;
  ctx.fillRect(left + 2, top + 16, w - 4, h - 18);

  // Crisp window grid
  const winW = 10;
  const winH = 9;
  for (let wy = top + 22; wy < prop.y - 24; wy += 14) {
    for (let wx = left + 8; wx < left + w - 14; wx += 16) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(wx - 1, wy - 1, winW + 2, winH + 2);
      ctx.fillStyle = windowColor;
      ctx.fillRect(wx, wy, winW, winH);
      // Specular corner shine
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(wx + 1, wy + 1, 3, 2);
    }
  }

  // Ground-floor storefront awning & entrance door
  ctx.fillStyle = awningColor;
  ctx.fillRect(left + 4, prop.y - 20, w - 8, 7);
  for (let sx = left + 4; sx < left + w - 8; sx += 10) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(sx, prop.y - 20, 4, 7);
  }
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(prop.x - 7, prop.y - 13, 14, 13);
  ctx.fillStyle = '#BAE6FD';
  ctx.fillRect(prop.x - 5, prop.y - 11, 4, 9);
  ctx.fillRect(prop.x + 1, prop.y - 11, 4, 9);
}
