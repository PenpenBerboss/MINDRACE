import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ANIMAL_GUIDE,
  CAMPAIGN_STAGES,
  LEAGUE_TIERS,
  TACTICAL_TOOLS,
  getHighestUnlockedStageNumber,
  getLeagueForTrophies,
  getNextLeagueTier,
  getTotalCampaignStars,
  isStageUnlocked,
  isToolUnlocked,
  type CampaignStage,
  type PlayerAdventureProgress,
} from '../lib/adventureProgress';
import type { ZooDifficulty } from '../game/zooEngine';
import {
  drawZooAnimalSprite,
  renderZookeeperPortraitBadge,
  type ZooAnimalKind,
} from '../game/zooSprites';

export type HubTab = 'campaign' | 'ranked' | 'guide';

export interface AdventureHubProps {
  activeTab: HubTab;
  progress: PlayerAdventureProgress;
  selectedStageId: string;
  onSelectStage: (stageId: string) => void;
  onStartCampaignStage: (stage: CampaignStage) => void;
  rankedDifficulty: ZooDifficulty;
  onChangeRankedDifficulty: (difficulty: ZooDifficulty) => void;
  onStartRankedDuel: () => void;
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

function KeeperMiniAvatar() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    renderZookeeperPortraitBadge(ctx, 48, 'bucket');
  }, []);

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
  rankedDifficulty,
  onChangeRankedDifficulty,
  onStartRankedDuel,
}: AdventureHubProps) {
  const totalStars = getTotalCampaignStars(progress);
  const maxStars = CAMPAIGN_STAGES.length * 3;
  const highestStageNum = getHighestUnlockedStageNumber(progress);

  const selectedStage =
    CAMPAIGN_STAGES.find((s) => s.id === selectedStageId) ??
    CAMPAIGN_STAGES.find((s) => s.number === highestStageNum) ??
    CAMPAIGN_STAGES[0];

  const selectedUnlocked = isStageUnlocked(progress, selectedStage.number);
  const selectedRecord = progress.stageRecords[selectedStage.id];

  const trailPath = buildTrailPathD(CAMPAIGN_STAGES);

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

  if (activeTab === 'campaign') {
    // Fog boundary: reveal up to highestStageNum + a margin
    const highestStage =
      CAMPAIGN_STAGES.find((s) => s.number === highestStageNum) ?? CAMPAIGN_STAGES[0];
    const fogStartX = Math.min(1000, highestStage.mapX + 78);

    return (
      <div className="hub-campaign-layout" data-testid="campaign-view">
        <div className="hub-summary-line">
          <div className="hub-summary-identity">
            <KeeperMiniAvatar />
            <div>
              <h1 className="hub-page-title">Expédition du Zoo</h1>
              <p className="hub-summary-meta tabular-nums">
                <span>{totalStars} / {maxStars} étoiles</span>
                <span aria-hidden="true">·</span>
                <span>Étape {highestStageNum} / {CAMPAIGN_STAGES.length}</span>
                <span aria-hidden="true">·</span>
                <span>{progress.unlockedAnimals.length} / {ANIMAL_GUIDE.length} espèces découvertes</span>
              </p>
            </div>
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
                aria-label="Carte d'expédition à travers les 5 régions du zoo"
              >
                <defs>
                  <linearGradient id="fogGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--md-sys-color-surface-container-high)" stopOpacity="0" />
                    <stop offset="28%" stopColor="var(--md-sys-color-surface-container-high)" stopOpacity="0.82" />
                    <stop offset="100%" stopColor="var(--md-sys-color-surface-container-highest)" stopOpacity="0.94" />
                  </linearGradient>
                </defs>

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

                {/* Base winding expedition road */}
                <path d={trailPath} className="map-trail-underlay" fill="none" />
                <path d={trailPath} className="map-trail-dashes" fill="none" />

                {/* Fog of war covering locked territories */}
                {highestStageNum < CAMPAIGN_STAGES.length && (
                  <g className="map-fog-layer" aria-hidden="true">
                    <rect
                      x={Math.max(0, fogStartX - 45)}
                      y="0"
                      width={Math.max(0, 1000 - Math.max(0, fogStartX - 45))}
                      height="420"
                      fill="url(#fogGrad)"
                    />
                  </g>
                )}
              </svg>

              {/* Accessible HTML Stage Nodes overlaid cleanly by percentage coordinates */}
              <div className="campaign-nodes-layer">
                {CAMPAIGN_STAGES.map((stage) => {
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

            <h2 className="briefing-title">{selectedStage.title}</h2>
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
                <span className="spec-label">Densité du parc</span>
                <span className="spec-value">
                  {selectedStage.difficulty === 'easy'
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

  // Guide / Carnet du Zoo
  return (
    <div className="hub-guide-layout" data-testid="guide-view">
      <section className="card guide-section-card">
        <div className="guide-section-header">
          <div>
            <h1 className="hub-page-title">Outils d’éclaireur</h1>
            <p className="hub-summary-meta">
              Utilisables une fois par manche en Campagne et en Duel classé
            </p>
          </div>
        </div>

        <div className="tools-grid">
          {TACTICAL_TOOLS.map((tool) => {
            const unlocked = isToolUnlocked(progress, tool.id);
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
                  <div className="tool-guide-title">{tool.name}</div>
                  <p className="tool-guide-desc">{tool.description}</p>
                  <p className="tool-guide-status">
                    {unlocked
                      ? 'Débloqué et prêt en duel'
                      : `Débloqué à l’étape ${tool.unlockStageNumber}`}
                  </p>
                </div>
              </div>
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
