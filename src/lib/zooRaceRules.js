export const RAW_HEAD_START_MS = 0;
export const FAIR_FIGHT_HEAD_START_MS = 1500;
export const RACE_HEAD_START_MS = 1900;
export const SYSTEM_MIN_THINK_MS = 5000;

export const ALL_SECTORS = [
  'A1', 'A2', 'A3', 'A4',
  'B1', 'B2', 'B3', 'B4',
  'C1', 'C2', 'C3', 'C4',
  'D1', 'D2', 'D3', 'D4',
];

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function resolvePlayViewportTier(vw, vh) {
  const safeVw = Math.max(320, Number(vw) || 1440);
  const safeVh = Math.max(360, Number(vh) || 900);
  if (safeVw <= 860) {
    return 'sm';
  }
  if (safeVw >= 1800 && safeVh >= 1080) {
    return 'xl';
  }
  if (safeVw >= 1400 && safeVh >= 880) {
    return 'lg';
  }
  return 'md';
}

export function resolvePlayViewportLayout(vw, vh) {
  const safeVw = Math.max(320, Number(vw) || 1440);
  const safeVh = Math.max(360, Number(vh) || 900);
  const tier = resolvePlayViewportTier(safeVw, safeVh);

  if (tier === 'sm') {
    return {
      tier,
      maxWidthPx: Math.round(safeVw),
      portraitSizePx: 56,
    };
  }

  if (tier === 'xl') {
    const maxWidthPx = Math.round(Math.min(safeVw * 0.94, 1680));
    return {
      tier,
      maxWidthPx,
      portraitSizePx: 72,
    };
  }

  if (tier === 'lg') {
    const maxWidthPx = Math.round(Math.min(safeVw * 0.94, 1420));
    return {
      tier,
      maxWidthPx,
      portraitSizePx: 64,
    };
  }

  const maxWidthPx = Math.round(Math.min(safeVw * 0.95, 1200));
  return {
    tier,
    maxWidthPx,
    portraitSizePx: 60,
  };
}

export function resolveZooCanvasRenderScale(clientWidth) {
  return Number(clientWidth) > 960 ? 4 : 3;
}

const CONFETTI_COLORS = [
  '#1B6B3A',
  '#8A5100',
  '#EA580C',
  '#FACC15',
  '#16A34A',
  '#FFFFFF',
];

export function getHeadStartDelayMs(mode) {
  return mode === 'fair' ? FAIR_FIGHT_HEAD_START_MS : RAW_HEAD_START_MS;
}

export function formatStopwatchSeconds(elapsedMs) {
  const centiseconds = Math.round(Math.max(0, Number(elapsedMs) || 0) / 10);
  return `${(centiseconds / 100).toFixed(2)}s`;
}

export function getOutcomeBannerDock(sector) {
  const rowChar = typeof sector === 'string' && sector.length > 0 ? sector[0].toUpperCase() : 'A';
  return rowChar === 'A' || rowChar === 'B' ? 'bottom' : 'top';
}

export function formatOutcomeBannerText(state) {
  if (!state || !state.winner) {
    return '';
  }
  if (state.winner === 'player') {
    const secs = Math.max(0.1, (Number(state.playerTimeMs) || 100) / 1000).toFixed(1);
    return `Vous avez gagné · Secteur ${state.actualSector} en ${secs}s`;
  }
  const secs = Math.max(0.1, (Number(state.systemElapsedMs) || 100) / 1000).toFixed(1);
  return `Le Système a gagné · Secteur ${state.actualSector} en ${secs}s`;
}

export function formatOutcomeTitle(state) {
  if (!state || !state.winner) {
    return '';
  }
  return state.winner === 'player' ? 'Vous avez gagné !' : 'Le Système a gagné !';
}

export function formatOutcomeDetail(state) {
  if (!state || !state.winner) {
    return '';
  }
  if (state.winner === 'player') {
    const secs = (Math.max(0, Number(state.playerTimeMs) || 0) / 1000).toFixed(2);
    return `Trouvé dans le secteur ${state.actualSector} · ${secs}s`;
  }
  const secs = (Math.max(0, Number(state.systemElapsedMs) || 0) / 1000).toFixed(2);
  return `Trouvé dans le secteur ${state.actualSector} · ${secs}s`;
}

export function createInitialRaceState(actualSector, options = {}) {
  const autostart = Boolean(options.autostart);
  const now = typeof performance !== 'undefined' ? performance.now() : 0;
  return {
    phase: autostart ? 'playing' : 'title',
    actualSector,
    winner: null,
    playerScore: 0,
    systemScore: 0,
    playerTimeMs: null,
    systemElapsedMs: null,
    systemSearchQueue: shuffleArray(ALL_SECTORS),
    systemSearchIndex: 0,
    systemNextSearchTime: now + 1200,
    roundStartMs: now,
    missedSectors: [],
    lastMissSector: null,
  };
}

export function startRaceRound(prevState, nextActualSector) {
  const now = typeof performance !== 'undefined' ? performance.now() : 0;
  return {
    ...prevState,
    phase: 'playing',
    actualSector: nextActualSector,
    winner: null,
    playerTimeMs: null,
    systemElapsedMs: null,
    systemSearchQueue: shuffleArray(ALL_SECTORS),
    systemSearchIndex: 0,
    systemNextSearchTime: now + 1200,
    roundStartMs: now,
    missedSectors: [],
    lastMissSector: null,
  };
}

export function applyHumanSectorClick(state, guessedSector, elapsedMs, liveSector) {
  if (!state || state.phase !== 'playing' || state.winner !== null) {
    return { state, event: 'ignored' };
  }

  const cleanElapsedMs = Math.max(10, Math.round(Number(elapsedMs) || 0));
  const isMatch = guessedSector === state.actualSector || (liveSector && guessedSector === liveSector);

  if (isMatch) {
    return {
      event: 'player_win',
      state: {
        ...state,
        phase: 'gameover',
        winner: 'player',
        playerScore: state.playerScore + 1,
        playerTimeMs: cleanElapsedMs,
        lastMissSector: null,
        actualSector: liveSector || state.actualSector,
      },
    };
  }

  const alreadyMissed = state.missedSectors.includes(guessedSector);
  return {
    event: 'miss',
    state: {
      ...state,
      missedSectors: alreadyMissed
        ? state.missedSectors
        : [...state.missedSectors, guessedSector],
      lastMissSector: guessedSector,
    },
  };
}

export function stepSystemSearch(
  state,
  now,
  liveSector,
  difficulty = 'medium',
  paceMultiplier = 1,
) {
  if (!state || state.phase !== 'playing' || state.winner !== null) {
    return { state, event: 'ignored' };
  }
  if (now < (state.systemNextSearchTime || 0)) {
    return { state, event: 'ignored' };
  }

  // Pace intervals per difficulty (speed of system inspecting sectors):
  // hard: ~550ms - 800ms
  // medium: ~700ms - 950ms
  // easy: ~950ms - 1300ms
  const paceBase = difficulty === 'hard' ? 550 : difficulty === 'easy' ? 950 : 700;
  const paceJitter = difficulty === 'hard' ? 250 : difficulty === 'easy' ? 350 : 250;
  const safeMult = Math.max(0.55, Math.min(1.6, Number(paceMultiplier) || 1));
  const nextSearchTime = now + (paceBase + Math.random() * paceJitter) * safeMult;

  let queue = state.systemSearchQueue;
  let idx = state.systemSearchIndex || 0;

  if (!queue || queue.length === 0 || idx >= queue.length) {
    queue = shuffleArray(ALL_SECTORS);
    idx = 0;
  }

  const inspectedSector = queue[idx];
  const nextIndex = idx + 1;

  // Hard safety guard: the System MUST spend at least 5 seconds searching/thinking
  // before it is allowed to claim victory, even if it hits the right sector earlier.
  const roundStart = Number.isFinite(state.roundStartMs)
    ? state.roundStartMs
    : ((typeof window !== 'undefined' && window.__ZOO_ROUND_START_MS__) || now);
  const elapsedMs = Math.max(0, Math.round(now - roundStart));
  const canClaimWin = elapsedMs >= SYSTEM_MIN_THINK_MS;

  // Does the zookeeper currently occupy this inspected sector (via silent pointer or initial)?
  const isTargetHere = inspectedSector === liveSector || inspectedSector === state.actualSector;
  const spotRate = difficulty === 'hard' ? 0.95 : difficulty === 'easy' ? 0.75 : 0.88;

  if (canClaimWin && isTargetHere && Math.random() < spotRate) {
    return {
      event: 'system_win',
      state: {
        ...state,
        phase: 'gameover',
        winner: 'system',
        systemScore: state.systemScore + 1,
        systemElapsedMs: Math.max(SYSTEM_MIN_THINK_MS, elapsedMs),
        systemSearchIndex: nextIndex,
        systemNextSearchTime: nextSearchTime,
        actualSector: liveSector || state.actualSector,
      },
    };
  }

  return {
    event: 'system_search_miss',
    state: {
      ...state,
      systemSearchQueue: queue,
      systemSearchIndex: nextIndex,
      systemNextSearchTime: nextSearchTime,
    },
  };
}

export function createConfettiPool(capacity = 36) {
  const pool = [];
  for (let i = 0; i < capacity; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 4,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      life: 0,
      maxLife: 1,
    });
  }
  return pool;
}

export function clearConfettiPool(pool) {
  for (let i = 0; i < pool.length; i++) {
    pool[i].active = false;
    pool[i].life = 0;
  }
}

export function spawnConfettiBurst(pool, originX, originY) {
  const count = pool.length;
  for (let i = 0; i < count; i++) {
    const p = pool[i];
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.19;
    const speed = 75 + (i % 5) * 34;
    p.active = true;
    p.x = originX + ((i % 5) - 2) * 3;
    p.y = originY + ((i % 3) - 1) * 3;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed - 95;
    p.size = i % 3 === 0 ? 6 : 4;
    p.color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    p.maxLife = 0.95 + (i % 4) * 0.18;
    p.life = p.maxLife;
  }
}

export function stepConfettiPool(pool, rawDt) {
  const dt = Math.min(Math.max(0, Number(rawDt) || 0), 0.05);
  let activeCount = 0;
  for (let i = 0; i < pool.length; i++) {
    const p = pool[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      p.life = 0;
      continue;
    }
    p.vy += 240 * dt;
    p.vx *= 1 - 1.4 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    activeCount++;
  }
  return activeCount;
}

export function applyDecisionResponse(state, response, elapsedMs) {
  if (!state || !response) {
    return { state, event: 'ignored' };
  }
  return { state, event: 'ignored' };
}
