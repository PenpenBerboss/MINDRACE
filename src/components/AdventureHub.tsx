import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ANIMAL_GUIDE,
  CAMPAIGN_STAGES,
  COLLECTIBLE_TITLES,
  LEAGUE_TIERS,
  MAX_TOOL_LEVEL,
  TACTICAL_TOOLS,
  getHighestUnlockedStageNumber,
  getLeagueForTrophies,
  getNextLeagueTier,
  getToolEffectStats,
  getToolUpgradeCost,
  getTotalCampaignStars,
  isStageUnlocked,
  isToolUnlocked,
  type CampaignStage,
  type DailyQuestId,
  type PlayerAdventureProgress,
  type SurrealModeId,
  type TacticalToolId,
} from '../lib/adventureProgress';
import { DailyMissionsPanel } from './DailyMissionsPanel';
import { SurrealLabHub } from './SurrealLabHub';
import type { ZooDifficulty } from '../game/zooEngine';
import {
  drawZooAnimalSprite,
  renderZookeeperPortraitBadge,
  type ZooAnimalKind,
} from '../game/zooSprites';

export type HubTab = 'campaign' | 'ranked' | 'lab' | 'guide';

export interface AdventureHubProps {
  activeTab: HubTab;
  progress: PlayerAdventureProgress;
  selectedStageId: string;
  onSelectStage: (stageId: string) => void;
  onStartCampaignStage: (stage: CampaignStage) => void;
  onAcknowledgeReveal?: (revealedStageNumber: number) => void;
  rankedDifficulty: ZooDifficulty;
  onChangeRankedDifficulty: (difficulty: ZooDifficulty) => void;
  onStartRankedDuel: () => void;
  onOpenRules?: () => void;
  onClaimStreak?: () => void;
  onClaimQuest?: (questId: DailyQuestId) => void;
  onOpenChest?: () => void;
  onUpgradeTool?: (toolId: TacticalToolId) => void;
  onSelectTitle?: (title: string) => void;
  onStartDailyChallenge?: () => void;
  onStartZenMode?: () => void;
  onStartTwoPlayerMode?: () => void;
  onLaunchSurrealMode?: (modeId: SurrealModeId) => void;
}

function AnimalSpriteBadge({
  animal,
  unlocked,
  size = 56,
}: {
  animal: ZooAnimalKind;
  unlocked: boolean;
  size?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);

    const scale = animal === 'giraffe' ? 1.5 : 2;
    const cx = Math.round(size * 0.5);
    const fy = Math.round(size * 0.82);
    drawZooAnimalSprite(ctx, animal, cx, fy, {
      pixelScale: scale,
      facing: 1,
    });

    if (!unlocked) {
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = 'rgba(42, 36, 26, 0.72)';
      ctx.fillRect(0, 0, size, size);
      ctx.globalCompositeOperation = 'source-over';
    }
  }, [animal, size, unlocked]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className={`animal-guide-canvas${unlocked ? '' : ' is-locked'}`}
      aria-hidden="true"
    />
  );
}

function KeeperMiniAvatar({
  disguise = 'classic',
}: {
  disguise?: CampaignStage['disguise'];
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    renderZookeeperPortraitBadge(ctx, 48, 'bucket', disguise);
  }, [disguise]);

  return (
    <canvas
      ref={ref}
      width={48}
      height={48}
      className="hub-keeper-mini"
      aria-hidden="true"
    />
  );
}

/** Fluffy volumetric white cloud cluster SVG (matches user's white cloud reference with true transparency) */
function VolumetricCloudCluster({
  x,
  y,
  scale = 1,
  variant = 0,
  className = '',
}: {
  x: number;
  y: number;
  scale?: number;
  variant?: number;
  className?: string;
}) {
  const flip = variant % 2 === 1 ? -1 : 1;
  return (
    <g
      className={`map-cloud-cluster ${className}`}
      transform={`translate(${x} ${y}) scale(${scale * flip} ${scale})`}
    >
      {/* Soft shadow underside base */}
      <ellipse cx="0" cy="18" rx="68" ry="22" fill="url(#cloudShadowGrad)" />
      <ellipse cx="-32" cy="14" rx="44" ry="18" fill="url(#cloudShadowGrad)" />
      <ellipse cx="30" cy="15" rx="46" ry="19" fill="url(#cloudShadowGrad)" />

      {/* Outer feathered billowing puffs */}
      <ellipse cx="-48" cy="4" rx="34" ry="22" fill="url(#cloudPuffGrad)" />
      <ellipse cx="48" cy="6" rx="36" ry="22" fill="url(#cloudPuffGrad)" />
      <ellipse cx="-22" cy="-12" rx="38" ry="27" fill="url(#cloudPuffGrad)" />
      <ellipse cx="22" cy="-8" rx="36" ry="26" fill="url(#cloudPuffGrad)" />
      <ellipse cx="0" cy="4" rx="52" ry="28" fill="url(#cloudPuffGrad)" />

      {/* Bright sunlit cloud crown */}
      <ellipse cx="-14" cy="-18" rx="28" ry="18" fill="url(#cloudHighlightGrad)" />
      <ellipse cx="14" cy="-14" rx="24" ry="16" fill="url(#cloudHighlightGrad)" />
      <ellipse cx="0" cy="-2" rx="42" ry="18" fill="url(#cloudHighlightGrad)" />
      <ellipse cx="-38" cy="0" rx="22" ry="12" fill="url(#cloudHighlightGrad)" />
      <ellipse cx="38" cy="2" rx="22" ry="12" fill="url(#cloudHighlightGrad)" />
    </g>
  );
}

function buildTrailPathD(stages: readonly CampaignStage[]): string {
  if (stages.length === 0) return '';
  let d = `M ${stages[0].mapX} ${stages[0].mapY}`;
  for (let i = 1; i < stages.length; i++) {
    const prev = stages[i - 1];
    const curr = stages[i];
    const midX = Math.round((prev.mapX + curr.mapX) * 0.5);
    d += ` C ${midX} ${prev.mapY}, ${midX} ${curr.mapY}, ${curr.mapX} ${curr.mapY}`;
  }
  return d;
}

export function AdventureHub({
  activeTab,
  progress,
  selectedStageId,
  onSelectStage,
  onStartCampaignStage,
  onAcknowledgeReveal,
  rankedDifficulty,
  onChangeRankedDifficulty,
  onStartRankedDuel,
  onOpenRules,
  onClaimStreak,
  onClaimQuest,
  onOpenChest,
  onUpgradeTool,
  onSelectTitle,
  onStartDailyChallenge,
  onStartZenMode,
  onStartTwoPlayerMode,
  onLaunchSurrealMode,
}: AdventureHubProps) {
  const totalStars = getTotalCampaignStars(progress);
  const maxStars = CAMPAIGN_STAGES.length * 3;
  const highestStageNum = getHighestUnlockedStageNumber(progress);

  const selectedStage =
    CAMPAIGN_STAGES.find((s) => s.id === selectedStageId) ??
    CAMPAIGN_STAGES.find((s) => s.number === highestStageNum) ??
    CAMPAIGN_STAGES[0];

  const [activeChapter, setActiveChapter] = useState<1 | 2>(() =>
    selectedStage.chapter === 2 || highestStageNum >= 11 ? 2 : 1,
  );

  useEffect(() => {
    setActiveChapter(selectedStage.chapter);
  }, [selectedStage.chapter]);

  const chapterStages = CAMPAIGN_STAGES.filter((s) => s.chapter === activeChapter);
  const selectedUnlocked = isStageUnlocked(progress, selectedStage.number);
  const selectedRecord = progress.stageRecords[selectedStage.id];

  const trailPath = buildTrailPathD(chapterStages);

  const handleSwitchChapter = (chapter: 1 | 2) => {
    setActiveChapter(chapter);
    const list = CAMPAIGN_STAGES.filter((s) => s.chapter === chapter);
    if (list.length === 0) return;
    const unlockedInChapter = list.filter((s) => isStageUnlocked(progress, s.number));
    const nextUnbeaten = unlockedInChapter.find((s) => (progress.stageRecords[s.id]?.stars ?? 0) === 0);
    const target = nextUnbeaten ?? unlockedInChapter[unlockedInChapter.length - 1] ?? list[0];
    onSelectStage(target.id);
  };

  // Fog-of-war dissipation tracking when player defeats a stage and returns to the map
  const [dissipatingRange, setDissipatingRange] = useState<{
    from: number;
    to: number;
  } | null>(null);

  useEffect(() => {
    if (activeTab !== 'campaign') return undefined;
    if (highestStageNum > progress.lastRevealedStage) {
      const from = progress.lastRevealedStage + 1;
      const to = highestStageNum;
      setDissipatingRange({ from, to });
      const timer = window.setTimeout(() => {
        setDissipatingRange(null);
        onAcknowledgeReveal?.(highestStageNum);
      }, 2600);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [activeTab, highestStageNum, onAcknowledgeReveal, progress.lastRevealedStage]);

  // League stats
  const currentLeague = getLeagueForTrophies(progress.trophies);
  const nextLeague = getNextLeagueTier(progress.trophies);
  const leagueSpan = nextLeague
    ? Math.max(1, nextLeague.minTrophies - currentLeague.minTrophies)
    : 1;
  const leaguePct = nextLeague
    ? Math.min(
        100,
        Math.round(((progress.trophies - currentLeague.minTrophies) / leagueSpan) * 100),
      )
    : 100;

  // Keyboard Enter on campaign tab starts the selected unlocked stage
  const [mountReady, setMountReady] = useState(false);
  useEffect(() => {
    setMountReady(true);
  }, []);

  // Collapsible 3-step onboarding guide (open by default for immediate clarity)
  const [howToOpen, setHowToOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      return localStorage.getItem('zoo_howto_collapsed') !== '1';
    } catch {
      return true;
    }
  });

  const toggleHowTo = () => {
    setHowToOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('zoo_howto_collapsed', next ? '0' : '1');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  if (activeTab === 'campaign') {
    const newlyRevealedStage = dissipatingRange
      ? CAMPAIGN_STAGES.find((s) => s.number === dissipatingRange.to) ?? null
      : null;
    const newlyRevealedAnimals = newlyRevealedStage
      ? newlyRevealedStage.rewardAnimals
          .map((kind) => ANIMAL_GUIDE.find((a) => a.kind === kind)?.name ?? kind)
          .join(', ')
      : '';

    return (
      <div className="hub-campaign-layout" data-testid="campaign-view">
        <div className="hub-summary-line">
          <div className="hub-summary-identity">
            <KeeperMiniAvatar />
            <div>
              <h1 className="hub-page-title">Expédition du Zoo</h1>
              <p className="hub-summary-lead">
                Repérez le gardien en mouvement dans la foule avant le Système pour dissiper le brouillard.
              </p>
              <p className="hub-summary-meta tabular-nums">
                <span>{totalStars} / {maxStars} étoiles</span>
                <span aria-hidden="true">·</span>
                <span>Étape {highestStageNum} / {CAMPAIGN_STAGES.length}</span>
                <span aria-hidden="true">·</span>
                <span>{progress.unlockedAnimals.length} / {ANIMAL_GUIDE.length} espèces</span>
                <span aria-hidden="true">·</span>
                <span>Titre : <strong>{progress.activeTitle}</strong></span>
              </p>
            </div>
          </div>
          <div className="hub-economy-badges tabular-nums" aria-label="Ressources du joueur">
            <span className="hub-eco-chip is-coins" title="Solde en FCFA">
              <span className="material-symbols-outlined" aria-hidden="true">
                payments
              </span>
              <span>{progress.coins} FCFA</span>
            </span>
            {progress.dailyStreak > 0 && (
              <span className="hub-eco-chip is-streak" title="Série quotidienne">
                <span className="material-symbols-outlined" aria-hidden="true">
                  local_fire_department
                </span>
                <span>{progress.dailyStreak}j</span>
              </span>
            )}
            {progress.pendingChests.length > 0 && onOpenChest && (
              <button
                type="button"
                className="hub-eco-chip is-chest"
                onClick={onOpenChest}
                data-testid="hub-open-chest-chip"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  redeem
                </span>
                <span>{progress.pendingChests.length}</span>
              </button>
            )}
          </div>
        </div>

        <section className="card hub-howto-strip" aria-label="Comment jouer">
          <div className="hub-howto-header">
            <button
              type="button"
              className="hub-howto-toggle"
              onClick={toggleHowTo}
              aria-expanded={howToOpen}
              data-testid="howto-toggle-btn"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                help
              </span>
              <span>Comment jouer en 3 étapes</span>
              <span className="material-symbols-outlined hub-howto-chevron" aria-hidden="true">
                {howToOpen ? 'expand_less' : 'expand_more'}
              </span>
            </button>
            <div className="hub-howto-actions">
              {onOpenRules && (
                <button
                  type="button"
                  className="hub-howto-rules-link"
                  onClick={onOpenRules}
                  data-testid="howto-open-rules-btn"
                >
                  <span>Voir toutes les règles</span>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              )}
            </div>
          </div>

          {howToOpen && (
            <div className="hub-howto-steps">
              <div className="hub-howto-step">
                <span className="hub-howto-num" aria-hidden="true">1</span>
                <div>
                  <div className="hub-howto-step-title">Observez</div>
                  <p className="hub-howto-step-desc">
                    Regardez le portrait du gardien et son déguisement : il marche sans arrêt.
                  </p>
                </div>
              </div>
              <div className="hub-howto-step">
                <span className="hub-howto-num" aria-hidden="true">2</span>
                <div>
                  <div className="hub-howto-step-title">Cliquez sa case</div>
                  <p className="hub-howto-step-desc">
                    Touchez le secteur <strong>A1–D4</strong> avant le Système (au moins 5s de recherche).
                  </p>
                </div>
              </div>
              <div className="hub-howto-step">
                <span className="hub-howto-num" aria-hidden="true">3</span>
                <div>
                  <div className="hub-howto-step-title">Débloquez la suite</div>
                  <p className="hub-howto-step-desc">
                    Outils (Radar, Sifflet, Longue-vue), nouveaux animaux et régions cachées.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        <div className="hub-chapter-switcher" role="tablist" aria-label="Chapitres de la campagne">
          <div className="m3-tonal-group">
            <button
              type="button"
              role="tab"
              aria-selected={activeChapter === 1}
              className={`m3-tonal-seg${activeChapter === 1 ? ' active' : ''}`}
              onClick={() => handleSwitchChapter(1)}
              data-testid="chapter-tab-1"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                forest
              </span>
              <span>Chapitre 1 · Le Zoo (1–10)</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeChapter === 2}
              className={`m3-tonal-seg${activeChapter === 2 ? ' active' : ''}`}
              onClick={() => handleSwitchChapter(2)}
              data-testid="chapter-tab-2"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                location_city
              </span>
              <span>Chapitre 2 · La Ville (11–18)</span>
            </button>
          </div>
        </div>

        <div className="campaign-workspace">
          {/* Interactive Expedition Trail Map */}
          <section
            className="card campaign-map-card"
            aria-label="Carte de campagne"
          >
            <div className="campaign-map-viewport">
              <svg
                className="campaign-map-svg"
                viewBox="0 0 1000 420"
                role="img"
                aria-label={
                  activeChapter === 2
                    ? 'Carte urbaine de la ville : quartiers Marché, Centre, Affaires et Métropole'
                    : 'Carte d\'expédition à travers les régions du zoo'
                }
              >
                <defs>
                  <radialGradient id="cloudPuffGrad" cx="50%" cy="42%" r="55%">
                    <stop offset="0%" stopColor="var(--fog-cloud-bright)" stopOpacity="0.98" />
                    <stop offset="68%" stopColor="var(--fog-cloud-mid)" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="var(--fog-cloud-edge)" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="cloudHighlightGrad" cx="50%" cy="35%" r="55%">
                    <stop offset="0%" stopColor="var(--fog-cloud-bright)" stopOpacity="1" />
                    <stop offset="70%" stopColor="var(--fog-cloud-bright)" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="var(--fog-cloud-bright)" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="cloudShadowGrad" cx="50%" cy="55%" r="55%">
                    <stop offset="0%" stopColor="var(--fog-cloud-shadow)" stopOpacity="0.55" />
                    <stop offset="70%" stopColor="var(--fog-cloud-shadow)" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="var(--fog-cloud-shadow)" stopOpacity="0" />
                  </radialGradient>
                  <filter id="cloudSoftBlur" x="-25%" y="-25%" width="150%" height="150%">
                    <feGaussianBlur stdDeviation="3.5" />
                  </filter>
                </defs>

                {activeChapter === 2 ? (
                  <>
                    {/* 4 Urban City Districts */}
                    <rect x="0" y="0" width="265" height="420" className="map-city-market" />
                    <rect x="265" y="0" width="245" height="420" className="map-city-center" />
                    <rect x="510" y="0" width="240" height="420" className="map-city-business" />
                    <rect x="750" y="0" width="250" height="420" className="map-city-metro" />

                    {/* Subtle city avenues grid */}
                    <g className="map-city-avenues" aria-hidden="true">
                      <line x1="0" y1="210" x2="1000" y2="210" />
                      <line x1="265" y1="0" x2="265" y2="420" />
                      <line x1="510" y1="0" x2="510" y2="420" />
                      <line x1="750" y1="0" x2="750" y2="420" />
                    </g>

                    {/* Urban district labels */}
                    <text x="132" y="34" textAnchor="middle" className="map-region-text">Marché</text>
                    <text x="387" y="34" textAnchor="middle" className="map-region-text">Centre</text>
                    <text x="630" y="34" textAnchor="middle" className="map-region-text">Affaires</text>
                    <text x="875" y="34" textAnchor="middle" className="map-region-text">Métropole</text>

                    {/* Building block silhouettes */}
                    <g className="map-city-buildings" aria-hidden="true">
                      <rect x="44" y="102" width="46" height="58" rx="3" />
                      <rect x="108" y="294" width="54" height="44" rx="3" />
                      <rect x="180" y="88" width="42" height="52" rx="3" />
                      <rect x="294" y="280" width="60" height="68" rx="3" />
                      <rect x="372" y="82" width="54" height="42" rx="3" />
                      <rect x="446" y="114" width="40" height="72" rx="3" />
                      <rect x="540" y="286" width="58" height="66" rx="3" />
                      <rect x="616" y="80" width="52" height="74" rx="3" />
                      <rect x="682" y="128" width="44" height="58" rx="3" />
                      <rect x="786" y="284" width="56" height="76" rx="3" />
                      <rect x="854" y="250" width="64" height="84" rx="3" />
                      <rect x="802" y="72" width="46" height="62" rx="3" />
                    </g>
                  </>
                ) : (
                  <>
                    {/* 5 Biome Zones softly tinted */}
                    <rect x="0" y="0" width="320" height="420" className="map-biome-savanna" />
                    <rect x="320" y="0" width="200" height="420" className="map-biome-jungle" />
                    <rect x="520" y="0" width="190" height="420" className="map-biome-polar" />
                    <rect x="710" y="0" width="290" height="420" className="map-biome-lagoon" />

                    {/* Region subtle labels */}
                    <text x="160" y="34" textAnchor="middle" className="map-region-text">Savane</text>
                    <text x="420" y="34" textAnchor="middle" className="map-region-text">Jungle</text>
                    <text x="615" y="34" textAnchor="middle" className="map-region-text">Banquise</text>
                    <text x="855" y="34" textAnchor="middle" className="map-region-text">Lagon & Réserve</text>

                    {/* Decorative pixel-inspired terrain blocks */}
                    <g className="map-terrain-props" aria-hidden="true">
                      <rect x="52" y="128" width="46" height="16" rx="4" />
                      <rect x="210" y="310" width="60" height="18" rx="4" />
                      <rect x="355" y="102" width="42" height="16" rx="4" />
                      <rect x="442" y="316" width="54" height="18" rx="4" />
                      <rect x="560" y="110" width="56" height="18" rx="4" />
                      <rect x="640" y="318" width="50" height="16" rx="4" />
                      <rect x="765" y="106" width="48" height="16" rx="4" />
                    </g>
                  </>
                )}

                {/* Base winding expedition road */}
                <path d={trailPath} className="map-trail-underlay" fill="none" />
                <path d={trailPath} className="map-trail-dashes" fill="none" />

                {/* Volumetric Clash-of-Clans white cloud fog covering locked territories */}
                <g className="map-fog-clouds-layer" filter="url(#cloudSoftBlur)" aria-hidden="true">
                  {chapterStages.map((stage, idx) => {
                    const isLocked = stage.number > highestStageNum;
                    const isDissipating =
                      dissipatingRange !== null &&
                      stage.number >= dissipatingRange.from &&
                      stage.number <= dissipatingRange.to;

                    if (!isLocked && !isDissipating) return null;

                    const animClass = isDissipating
                      ? 'is-dissipating'
                      : idx % 2 === 0
                        ? 'is-drifting-a'
                        : 'is-drifting-b';

                    return (
                      <g key={`fog-${stage.id}`}>
                        {/* Main billowing cloud directly shrouding the locked stage */}
                        <VolumetricCloudCluster
                          x={stage.mapX + 10}
                          y={stage.mapY - 6}
                          scale={1.35}
                          variant={idx}
                          className={animClass}
                        />
                        {/* Upper fluffy cloud bank */}
                        <VolumetricCloudCluster
                          x={stage.mapX + (idx % 2 === 0 ? 22 : -14)}
                          y={Math.max(46, stage.mapY - 125)}
                          scale={1.5}
                          variant={idx + 1}
                          className={animClass}
                        />
                        {/* Lower fluffy cloud bank */}
                        <VolumetricCloudCluster
                          x={stage.mapX + (idx % 2 === 0 ? -10 : 28)}
                          y={Math.min(375, stage.mapY + 120)}
                          scale={1.55}
                          variant={idx + 2}
                          className={animClass}
                        />
                      </g>
                    );
                  })}

                  {/* Extra far-east cloud wall when final stage of chapter is still locked */}
                  {chapterStages.length > 0 &&
                    highestStageNum < chapterStages[chapterStages.length - 1].number && (
                      <>
                        <VolumetricCloudCluster x={965} y={70} scale={1.7} variant={0} className="is-drifting-a" />
                        <VolumetricCloudCluster x={980} y={210} scale={1.85} variant={1} className="is-drifting-b" />
                        <VolumetricCloudCluster x={960} y={350} scale={1.8} variant={0} className="is-drifting-a" />
                      </>
                    )}
                </g>
              </svg>

              {newlyRevealedStage && (
                <div className="map-fog-reveal-toast" role="status" aria-live="polite">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    cloud_off
                  </span>
                  <span>
                    Brouillard dissipé ! <strong>{newlyRevealedStage.regionLabel}</strong> révélée
                    {newlyRevealedAnimals ? ` · ${newlyRevealedAnimals}` : ''}
                  </span>
                </div>
              )}

              {/* Accessible HTML Stage Nodes overlaid cleanly by percentage coordinates */}
              <div className="campaign-nodes-layer">
                {chapterStages.map((stage) => {
                  const unlocked = isStageUnlocked(progress, stage.number);
                  const rec = progress.stageRecords[stage.id];
                  const stars = rec?.stars ?? 0;
                  const isSelected = stage.id === selectedStage.id;
                  const isCurrentTarget = unlocked && stars === 0;

                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => onSelectStage(stage.id)}
                      className={`campaign-node${isSelected ? ' is-selected' : ''}${
                        unlocked ? ' is-unlocked' : ' is-locked'
                      }${stage.isBoss ? ' is-boss' : ''}${isCurrentTarget ? ' is-next' : ''}`}
                      style={{
                        left: `${(stage.mapX / 1000) * 100}%`,
                        top: `${(stage.mapY / 420) * 100}%`,
                      }}
                      aria-label={`Étape ${stage.number} : ${stage.title}${
                        unlocked ? `, ${stars} sur 3 étoiles` : ', verrouillée'
                      }`}
                      aria-pressed={isSelected}
                      data-testid={`campaign-node-${stage.number}`}
                    >
                      <span className="campaign-node-badge">
                        {unlocked ? (
                          stage.isBoss ? (
                            <span className="material-symbols-outlined" aria-hidden="true">
                              military_tech
                            </span>
                          ) : (
                            <span className="tabular-nums">{stage.number}</span>
                          )
                        ) : (
                          <span className="material-symbols-outlined" aria-hidden="true">
                            lock
                          </span>
                        )}
                      </span>
                      <span className="campaign-node-stars" aria-hidden="true">
                        {[1, 2, 3].map((idx) => (
                          <span
                            key={idx}
                            className={`material-symbols-outlined node-star${
                              stars >= idx ? ' is-earned' : ''
                            }`}
                          >
                            star
                          </span>
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Selected Stage Briefing Panel */}
          <aside className="card campaign-briefing-card" aria-label="Détails de l’étape">
            <div className="briefing-kicker">
              <span>Étape {String(selectedStage.number).padStart(2, '0')}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedStage.regionLabel}</span>
              {selectedStage.isBoss && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Défi Boss</span>
                </>
              )}
            </div>

            <div className="briefing-title-row">
              <KeeperMiniAvatar disguise={selectedUnlocked ? selectedStage.disguise : 'shadow'} />
              <div>
                <h2 className="briefing-title">{selectedStage.title}</h2>
                <p className="briefing-disguise-hint">
                  {selectedStage.disguiseLabel} · Vitesse naturelle (toute la foule)
                </p>
              </div>
            </div>
            <p className="briefing-desc">{selectedStage.description}</p>

            <div className="briefing-specs">
              <div className="briefing-spec-row">
                <span className="spec-label">Format du duel</span>
                <span className="spec-value">
                  {selectedStage.winsNeeded === 1
                    ? '1 manche gagnante'
                    : `${selectedStage.winsNeeded} manches gagnantes`}
                </span>
              </div>
              <div className="briefing-spec-row">
                <span className="spec-label">
                  {selectedStage.worldTheme === 'city' ? 'Décor urbain' : 'Densité du parc'}
                </span>
                <span className="spec-value">
                  {selectedStage.worldTheme === 'city'
                    ? selectedStage.difficulty === 'hard'
                      ? 'Métropole dense'
                      : 'Ville animée'
                    : selectedStage.difficulty === 'easy'
                      ? 'Calme'
                      : selectedStage.difficulty === 'medium'
                        ? 'Animée'
                        : 'Foule dense'}
                </span>
              </div>
              <div className="briefing-spec-row">
                <span className="spec-label">Objectif 3 étoiles</span>
                <span className="spec-value tabular-nums">
                  Sans erreur · ≤ {selectedStage.threeStarMaxSec}s
                </span>
              </div>
              {selectedRecord?.bestTimeMs && (
                <div className="briefing-spec-row">
                  <span className="spec-label">Votre record</span>
                  <span className="spec-value tabular-nums">
                    {(selectedRecord.bestTimeMs / 1000).toFixed(2)}s
                  </span>
                </div>
              )}
            </div>

            {(selectedStage.rewardAnimals.length > 0 || selectedStage.unlocksTool) && (
              <div className="briefing-rewards">
                <div className="spec-label">Récompenses à débloquer</div>
                <div className="briefing-reward-items">
                  {selectedStage.rewardAnimals.map((animalKind) => {
                    const info = ANIMAL_GUIDE.find((a) => a.kind === animalKind);
                    const hasAnimal = progress.unlockedAnimals.includes(animalKind);
                    return (
                      <div key={animalKind} className="briefing-reward-chip">
                        <AnimalSpriteBadge
                          animal={animalKind}
                          unlocked={hasAnimal || selectedUnlocked}
                          size={36}
                        />
                        <span>{info?.name ?? animalKind}</span>
                      </div>
                    );
                  })}
                  {selectedStage.unlocksTool && (
                    <div className="briefing-reward-chip">
                      <span className="material-symbols-outlined" aria-hidden="true">
                        {TACTICAL_TOOLS.find((t) => t.id === selectedStage.unlocksTool)?.icon}
                      </span>
                      <span>
                        Outil : {TACTICAL_TOOLS.find((t) => t.id === selectedStage.unlocksTool)?.name}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="briefing-stars-row" aria-label="Étoiles obtenues">
              {[1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={`material-symbols-outlined briefing-star${
                    (selectedRecord?.stars ?? 0) >= idx ? ' is-earned' : ''
                  }`}
                  aria-hidden="true"
                >
                  star
                </span>
              ))}
              <span className="briefing-stars-text tabular-nums">
                {selectedRecord?.stars ?? 0} / 3 étoiles
              </span>
            </div>

            <button
              type="button"
              className="btn-primary briefing-launch-btn"
              disabled={!selectedUnlocked || !mountReady}
              onClick={() => onStartCampaignStage(selectedStage)}
              data-testid="launch-stage-btn"
            >
              <span>
                {selectedUnlocked
                  ? selectedRecord?.stars
                    ? 'Rejouer l’étape'
                    : 'Lancer l’étape'
                  : `Terminez l’étape ${selectedStage.number - 1}`}
              </span>
              <span className="material-symbols-outlined" aria-hidden="true">
                {selectedUnlocked ? 'arrow_forward' : 'lock'}
              </span>
            </button>
          </aside>
        </div>

        {onClaimStreak &&
          onClaimQuest &&
          onOpenChest &&
          onStartDailyChallenge &&
          onStartZenMode &&
          onStartTwoPlayerMode && (
            <DailyMissionsPanel
              progress={progress}
              onClaimStreak={onClaimStreak}
              onClaimQuest={onClaimQuest}
              onOpenChest={onOpenChest}
              onStartDailyChallenge={onStartDailyChallenge}
              onStartZenMode={onStartZenMode}
              onStartTwoPlayerMode={onStartTwoPlayerMode}
            />
          )}
      </div>
    );
  }

  if (activeTab === 'ranked') {
    return (
      <div className="hub-ranked-layout" data-testid="ranked-view">
        <section className="card ranked-hero-card">
          <div className="ranked-league-header">
            <div className="ranked-emblem">
              <span className="material-symbols-outlined" aria-hidden="true">
                {currentLeague.icon}
              </span>
            </div>
            <div>
              <p className="briefing-kicker">Duel Classé · Joueur contre Système</p>
              <h1 className="hub-page-title">{currentLeague.name}</h1>
              <p className="hub-summary-lead">
                Affrontez le Système en manche rapide : chaque victoire vous rapporte des trophées pour gravir les 6 ligues.
              </p>
              <p className="hub-summary-meta tabular-nums">
                <span>{progress.trophies} trophées</span>
                <span aria-hidden="true">·</span>
                <span>{progress.rankedWins} victoires</span>
                <span aria-hidden="true">·</span>
                <span>{progress.rankedLosses} défaites</span>
                <span aria-hidden="true">·</span>
                <span>Série : {progress.winStreak} (record {progress.bestStreak})</span>
              </p>
            </div>
          </div>

          <div className="ranked-progress-block">
            <div className="ranked-progress-labels tabular-nums">
              <span>{currentLeague.name} ({currentLeague.minTrophies})</span>
              <span>
                {nextLeague
                  ? `Prochaine ligue : ${nextLeague.name} (${nextLeague.minTrophies})`
                  : 'Ligue maximale atteinte'}
              </span>
            </div>
            <div className="ranked-progress-track" role="progressbar" aria-valuenow={leaguePct} aria-valuemin={0} aria-valuemax={100}>
              <div className="ranked-progress-fill" style={{ width: `${leaguePct}%` }} />
            </div>
          </div>

          <div className="ranked-setup-row">
            <div className="ranked-difficulty-box">
              <span className="spec-label">Densité du zoo</span>
              <div className="m3-tonal-group" role="group" aria-label="Densité du duel classé">
                {(['easy', 'medium', 'hard'] as const).map((level) => {
                  const active = rankedDifficulty === level;
                  const label =
                    level === 'easy' ? 'Facile' : level === 'medium' ? 'Moyen' : 'Difficile';
                  return (
                    <button
                      key={level}
                      type="button"
                      className={`m3-tonal-seg${active ? ' active' : ''}`}
                      aria-pressed={active}
                      onClick={() => onChangeRankedDifficulty(level)}
                    >
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              className="btn-primary ranked-launch-btn"
              onClick={onStartRankedDuel}
              data-testid="launch-ranked-btn"
            >
              <span>Lancer un duel classé</span>
              <span className="material-symbols-outlined" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </section>

        <section className="card ranked-leagues-card" aria-label="Paliers des ligues">
          <h2 className="section-subheading">Échelons compétitifs</h2>
          <div className="leagues-list">
            {LEAGUE_TIERS.map((tier) => {
              const reached = progress.trophies >= tier.minTrophies;
              const isCurrent = currentLeague.id === tier.id;
              return (
                <div
                  key={tier.id}
                  className={`league-row${isCurrent ? ' is-current' : ''}${
                    reached ? ' is-reached' : ''
                  }`}
                >
                  <span className="material-symbols-outlined league-row-icon" aria-hidden="true">
                    {tier.icon}
                  </span>
                  <span className="league-row-name">{tier.name}</span>
                  <span className="league-row-threshold tabular-nums">
                    {tier.minTrophies}+ trophées
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  if (activeTab === 'lab') {
    return (
      <SurrealLabHub
        progress={progress}
        onLaunchSurrealMode={(modeId) => onLaunchSurrealMode?.(modeId)}
      />
    );
  }

  // Guide / Carnet du Zoo & Atelier d'amélioration
  return (
    <div className="hub-guide-layout" data-testid="guide-view">
      <section className="card guide-section-card">
        <div className="guide-section-header">
          <div>
            <h1 className="hub-page-title">Outils & Améliorations</h1>
            <p className="hub-summary-meta">
              Dépensez vos FCFA pour renforcer vos outils jusqu’au niveau {MAX_TOOL_LEVEL}
            </p>
          </div>
          <span className="hub-eco-chip is-coins tabular-nums" title="Solde disponible">
            <span className="material-symbols-outlined" aria-hidden="true">
              payments
            </span>
            <span>{progress.coins} FCFA</span>
          </span>
        </div>

        <div className="tools-grid">
          {TACTICAL_TOOLS.map((tool) => {
            const unlocked = isToolUnlocked(progress, tool.id);
            const level = progress.toolLevels[tool.id] ?? 1;
            const stats = getToolEffectStats(tool.id, level);
            const upgradeCost = getToolUpgradeCost(level);
            const canAfford = upgradeCost !== null && progress.coins >= upgradeCost;

            return (
              <div
                key={tool.id}
                className={`tool-guide-item${unlocked ? ' is-unlocked' : ' is-locked'}`}
              >
                <div className="tool-guide-icon">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {unlocked ? tool.icon : 'lock'}
                  </span>
                </div>
                <div className="tool-guide-body">
                  <div className="tool-guide-title-row">
                    <span className="tool-guide-title">{tool.name}</span>
                    {unlocked && (
                      <span className="tool-level-badge tabular-nums">
                        Niv. {level}/{MAX_TOOL_LEVEL}
                      </span>
                    )}
                  </div>
                  <p className="tool-guide-desc">
                    {unlocked ? stats.summary : tool.description}
                  </p>
                  {unlocked && onUpgradeTool ? (
                    <div className="tool-upgrade-action">
                      {upgradeCost !== null ? (
                        <button
                          type="button"
                          className={canAfford ? 'btn-primary tool-upgrade-btn' : 'btn-tonal tool-upgrade-btn'}
                          disabled={!canAfford}
                          onClick={() => onUpgradeTool(tool.id)}
                          data-testid={`upgrade-tool-${tool.id}`}
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            upgrade
                          </span>
                          <span className="tabular-nums">Améliorer · {upgradeCost} FCFA</span>
                        </button>
                      ) : (
                        <span className="tool-guide-status">Niveau maximal atteint</span>
                      )}
                    </div>
                  ) : (
                    <p className="tool-guide-status">
                      {unlocked
                        ? 'Débloqué et prêt en duel'
                        : `Débloqué à l’étape ${tool.unlockStageNumber}`}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card guide-section-card" aria-label="Titres à collectionner">
        <div className="guide-section-header">
          <div>
            <h2 className="section-subheading">Titres & Distinctions</h2>
            <p className="hub-summary-meta tabular-nums">
              {progress.unlockedTitles.length} / {COLLECTIBLE_TITLES.length} titres débloqués
            </p>
          </div>
        </div>
        <div className="titles-grid">
          {COLLECTIBLE_TITLES.map((title) => {
            const owned = progress.unlockedTitles.includes(title);
            const active = progress.activeTitle === title;
            return (
              <button
                key={title}
                type="button"
                disabled={!owned || !onSelectTitle}
                onClick={() => onSelectTitle?.(title)}
                className={`title-chip${owned ? ' is-owned' : ' is-locked'}${
                  active ? ' is-active' : ''
                }`}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {active ? 'verified' : owned ? 'workspace_premium' : 'lock'}
                </span>
                <span>{title}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card guide-section-card">
        <div className="guide-section-header">
          <div>
            <h2 className="section-subheading">Carnet du Zoo</h2>
            <p className="hub-summary-meta tabular-nums">
              {progress.unlockedAnimals.length} / {ANIMAL_GUIDE.length} espèces répertoriées
            </p>
          </div>
        </div>

        <div className="animals-grid">
          {ANIMAL_GUIDE.map((entry) => {
            const unlocked = progress.unlockedAnimals.includes(entry.kind);
            return (
              <article
                key={entry.kind}
                className={`animal-guide-item${unlocked ? ' is-unlocked' : ' is-locked'}`}
              >
                <div className="animal-guide-thumb">
                  <AnimalSpriteBadge animal={entry.kind} unlocked={unlocked} size={56} />
                </div>
                <div className="animal-guide-info">
                  <h3 className="animal-guide-name">
                    {unlocked ? entry.name : 'Espèce inconnue'}
                  </h3>
                  <p className="animal-guide-meta">
                    <span>{entry.biomeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {unlocked ? 'Découvert' : `Étape ${entry.unlockStageNumber}`}
                    </span>
                  </p>
                  <p className="animal-guide-fact">
                    {unlocked
                      ? entry.fact
                      : 'Terminez l’étape correspondante de la campagne pour révéler cette fiche.'}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
