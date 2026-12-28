import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { AdventureHub, type HubTab } from './components/AdventureHub';
import { GameRulesModal } from './components/GameRulesModal';
import { OpeningCinematic } from './components/OpeningCinematic';
import { RewardChestModal } from './components/RewardChestModal';
import { ZooAmbientBackdrop } from './components/ZooAmbientBackdrop';
import {
  WhereIsZookeeperGame,
  type CampaignStageResultSummary,
  type ZooGameMode,
} from './game/WhereIsZookeeperGame';
import { SurrealModesLab } from './game/SurrealModesLab';
import type { ZooDifficulty } from './game/zooEngine';
import {
  CAMPAIGN_STAGES,
  applyCampaignStageOutcome,
  applyDailyChallengeOutcome,
  applyRankedDuelOutcome,
  applySurrealOutcome,
  applyZenFindOutcome,
  claimDailyQuestReward,
  claimDailyStreakReward,
  getHighestUnlockedStageNumber,
  loadAdventureProgress,
  openNextPendingChest,
  recordToolUsedInProgress,
  saveAdventureProgress,
  setActivePlayerTitle,
  upgradeToolLevel,
  type CampaignStage,
  type ChestReward,
  type DailyQuestId,
  type PlayerAdventureProgress,
  type SurrealModeId,
  type TacticalToolId,
} from './lib/adventureProgress';
import {
  playChestOpenSound,
  playCoinSound,
  playUpgradeSound,
} from './lib/soundFx';
import { shouldSkipIntroFromSearch } from './lib/zooHomeIntroRules';
import {
  resolvePlayViewportLayout,
  type PlayViewportLayout,
} from './lib/zooRaceRules';

type ThemeMode = 'auto' | 'dark' | 'light';
type AppView = 'hub' | 'playing' | 'surreal';

interface ActiveCinematic {
  variant: 'opening' | 'region';
  stage: CampaignStage | null;
  launchStageAfter: boolean;
}

interface GameSession {
  mode: ZooGameMode;
  stageId: string;
  nonce: number;
}

function getInitialView(): AppView {
  if (typeof window === 'undefined') {
    return 'hub';
  }
  return shouldSkipIntroFromSearch(window.location.search) ? 'playing' : 'hub';
}

function getInitialCinematic(initialProgress: PlayerAdventureProgress): ActiveCinematic | null {
  if (typeof window === 'undefined') return null;
  if (shouldSkipIntroFromSearch(window.location.search)) return null;
  if (!initialProgress.hasSeenOpeningCinematic) {
    return {
      variant: 'opening',
      stage: CAMPAIGN_STAGES[0],
      launchStageAfter: true,
    };
  }
  return null;
}

function getInitialThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const saved = localStorage.getItem('gm3_theme_mode');
    if (saved === 'dark' || saved === 'light' || saved === 'auto') {
      return saved;
    }
  } catch {
    // Ignore storage errors in sandboxed iframes
  }
  return 'auto';
}

function getCurrentPlayViewportLayout(): PlayViewportLayout {
  if (typeof window === 'undefined') {
    return resolvePlayViewportLayout(1440, 900);
  }
  return resolvePlayViewportLayout(window.innerWidth, window.innerHeight);
}

export function App() {
  const [view, setView] = useState<AppView>(getInitialView);
  const [hubTab, setHubTab] = useState<HubTab>('campaign');
  const [progress, setProgress] = useState<PlayerAdventureProgress>(loadAdventureProgress);
  const progressRef = useRef<PlayerAdventureProgress>(progress);
  progressRef.current = progress;
  const [cinematic, setCinematic] = useState<ActiveCinematic | null>(() =>
    getInitialCinematic(loadAdventureProgress()),
  );

  const [selectedStageId, setSelectedStageId] = useState<string>(() => {
    const initialProgress = loadAdventureProgress();
    const highestNum = getHighestUnlockedStageNumber(initialProgress);
    return (
      CAMPAIGN_STAGES.find((s) => s.number === highestNum)?.id ??
      CAMPAIGN_STAGES[0].id
    );
  });
  const [rankedDifficulty, setRankedDifficulty] = useState<ZooDifficulty>('medium');
  const [gameSession, setGameSession] = useState<GameSession>({
    mode: 'ranked',
    stageId: CAMPAIGN_STAGES[0].id,
    nonce: 1,
  });
  const [activeSurrealMode, setActiveSurrealMode] = useState<SurrealModeId>('dream');
  const [surrealNonce, setSurrealNonce] = useState(1);

  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialThemeMode);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [chestModalOpen, setChestModalOpen] = useState(false);
  const [activeChestReward, setActiveChestReward] = useState<ChestReward | null>(null);
  const [playLayout, setPlayLayout] = useState<PlayViewportLayout>(
    getCurrentPlayViewportLayout,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => {
      const next = resolvePlayViewportLayout(
        window.innerWidth,
        window.innerHeight,
      );
      setPlayLayout((prev) =>
        prev.tier === next.tier &&
        prev.maxWidthPx === next.maxWidthPx &&
        prev.portraitSizePx === next.portraitSizePx
          ? prev
          : next,
      );
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.body) {
      document.body.dataset.state = view === 'hub' ? 'hub' : 'playing';
    }
  }, [view]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const resolved =
        themeMode === 'auto' ? (media.matches ? 'dark' : 'light') : themeMode;
      document.documentElement.setAttribute('data-theme', resolved);
      if (document.body) {
        document.body.setAttribute('data-theme', resolved);
      }
    };
    applyTheme();

    try {
      localStorage.setItem('gm3_theme_mode', themeMode);
    } catch {
      // Ignore storage errors
    }

    if (themeMode === 'auto') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
    return undefined;
  }, [themeMode]);

  const cycleThemeMode = () => {
    setThemeMode((prev) => {
      if (prev === 'auto') return 'dark';
      if (prev === 'dark') return 'light';
      return 'auto';
    });
  };

  const handleToggleSound = useCallback(() => {
    const next: PlayerAdventureProgress = {
      ...progressRef.current,
      soundEnabled: !progressRef.current.soundEnabled,
    };
    progressRef.current = next;
    saveAdventureProgress(next);
    setProgress(next);
  }, []);

  const handleAcknowledgeReveal = useCallback((revealedStageNumber: number) => {
    if (revealedStageNumber <= progressRef.current.lastRevealedStage) return;
    const next: PlayerAdventureProgress = {
      ...progressRef.current,
      lastRevealedStage: revealedStageNumber,
    };
    progressRef.current = next;
    saveAdventureProgress(next);
    setProgress(next);
  }, []);

  const launchCampaignStageNow = useCallback((stage: CampaignStage) => {
    setSelectedStageId(stage.id);
    setGameSession((prev) => ({
      mode: 'campaign',
      stageId: stage.id,
      nonce: prev.nonce + 1,
    }));
    setView('playing');
  }, []);

  const handleStartCampaignStage = useCallback(
    (stage: CampaignStage) => {
      const seenRegions = progressRef.current.seenRegionIntros;
      const shouldPlayRegionIntro =
        stage.biome !== 'savanna' && !seenRegions.includes(stage.biome);

      if (shouldPlayRegionIntro) {
        setCinematic({
          variant: 'region',
          stage,
          launchStageAfter: true,
        });
        return;
      }
      launchCampaignStageNow(stage);
    },
    [launchCampaignStageNow],
  );

  const handleCinematicComplete = useCallback(() => {
    const active = cinematic;
    setCinematic(null);
    if (!active) return;

    if (active.variant === 'opening') {
      const seen = new Set(progressRef.current.seenRegionIntros);
      seen.add('savanna');
      const next: PlayerAdventureProgress = {
        ...progressRef.current,
        hasSeenOpeningCinematic: true,
        seenRegionIntros: Array.from(seen),
      };
      progressRef.current = next;
      saveAdventureProgress(next);
      setProgress(next);
      if (active.launchStageAfter && active.stage) {
        launchCampaignStageNow(active.stage);
      }
      return;
    }

    if (active.variant === 'region' && active.stage) {
      const seen = new Set(progressRef.current.seenRegionIntros);
      seen.add(active.stage.biome);
      const next: PlayerAdventureProgress = {
        ...progressRef.current,
        seenRegionIntros: Array.from(seen),
      };
      progressRef.current = next;
      saveAdventureProgress(next);
      setProgress(next);
      if (active.launchStageAfter) {
        launchCampaignStageNow(active.stage);
      }
    }
  }, [cinematic, launchCampaignStageNow]);

  const handleReplayOpening = useCallback(() => {
    setCinematic({
      variant: 'opening',
      stage: CAMPAIGN_STAGES[0],
      launchStageAfter: false,
    });
  }, []);

  const handleStartRankedDuel = useCallback(() => {
    setGameSession((prev) => ({
      mode: 'ranked',
      stageId: prev.stageId,
      nonce: prev.nonce + 1,
    }));
    setView('playing');
  }, []);

  const handleStartDailyChallenge = useCallback(() => {
    setGameSession((prev) => ({
      mode: 'daily',
      stageId: prev.stageId,
      nonce: prev.nonce + 1,
    }));
    setView('playing');
  }, []);

  const handleStartZenMode = useCallback(() => {
    setGameSession((prev) => ({
      mode: 'zen',
      stageId: prev.stageId,
      nonce: prev.nonce + 1,
    }));
    setView('playing');
  }, []);

  const handleStartTwoPlayerMode = useCallback(() => {
    setGameSession((prev) => ({
      mode: 'duo',
      stageId: prev.stageId,
      nonce: prev.nonce + 1,
    }));
    setView('playing');
  }, []);

  const handleLaunchSurrealMode = useCallback((modeId: SurrealModeId) => {
    setActiveSurrealMode(modeId);
    setSurrealNonce((n) => n + 1);
    setView('surreal');
  }, []);

  const handleSurrealOutcome = useCallback(
    (modeId: SurrealModeId, won: boolean, depth: number = 0) => {
      const outcome = applySurrealOutcome(progressRef.current, modeId, won, depth);
      progressRef.current = outcome.next;
      setProgress(outcome.next);
      return {
        coinsEarned: outcome.coinsEarned,
        chestEarned: outcome.chestEarned,
        newTitle: outcome.newTitle,
      };
    },
    [],
  );

  const handleClaimStreak = useCallback(() => {
    const res = claimDailyStreakReward(progressRef.current);
    if (res.coinsEarned > 0) {
      progressRef.current = res.next;
      setProgress(res.next);
      playCoinSound(res.next.soundEnabled);
    }
  }, []);

  const handleClaimQuest = useCallback((questId: DailyQuestId) => {
    const res = claimDailyQuestReward(progressRef.current, questId);
    if (res.coinsEarned > 0) {
      progressRef.current = res.next;
      setProgress(res.next);
      playCoinSound(res.next.soundEnabled);
    }
  }, []);

  const handleOpenChest = useCallback(() => {
    const res = openNextPendingChest(progressRef.current);
    if (res.reward) {
      progressRef.current = res.next;
      setProgress(res.next);
      setActiveChestReward(res.reward);
      setChestModalOpen(true);
      playChestOpenSound(res.next.soundEnabled);
    }
  }, []);

  const handleUpgradeTool = useCallback((toolId: TacticalToolId) => {
    const res = upgradeToolLevel(progressRef.current, toolId);
    if (res.ok) {
      progressRef.current = res.next;
      setProgress(res.next);
      playUpgradeSound(res.next.soundEnabled);
    }
  }, []);

  const handleSelectTitle = useCallback((title: string) => {
    const next = setActivePlayerTitle(progressRef.current, title);
    progressRef.current = next;
    setProgress(next);
  }, []);

  const handleToolUsed = useCallback(() => {
    const next = recordToolUsedInProgress(progressRef.current);
    progressRef.current = next;
    setProgress(next);
  }, []);

  const handleCampaignStageComplete = useCallback(
    (
      stage: CampaignStage,
      won: boolean,
      totalMisses: number,
      bestTimeMs: number | null,
    ): CampaignStageResultSummary => {
      const outcome = applyCampaignStageOutcome(
        progressRef.current,
        stage,
        won,
        totalMisses,
        bestTimeMs,
      );
      progressRef.current = outcome.next;
      setProgress(outcome.next);
      return {
        won,
        earnedStars: outcome.earnedStars,
        newlyUnlockedAnimals: outcome.newlyUnlockedAnimals,
        newlyUnlockedTool: outcome.newlyUnlockedTool,
        coinsEarned: outcome.coinsEarned,
        chestEarned: outcome.chestEarned,
      };
    },
    [],
  );

  const handleRankedRoundComplete = useCallback(
    (won: boolean, elapsedMs: number | null, misses: number) => {
      const outcome = applyRankedDuelOutcome(
        progressRef.current,
        won,
        elapsedMs,
        misses,
      );
      progressRef.current = outcome.next;
      setProgress(outcome.next);
      return {
        trophyDelta: outcome.trophyDelta,
        coinsEarned: outcome.coinsEarned,
        chestEarned: outcome.chestEarned,
      };
    },
    [],
  );

  const handleDailyRoundComplete = useCallback(
    (won: boolean, elapsedMs: number | null, misses: number) => {
      const outcome = applyDailyChallengeOutcome(
        progressRef.current,
        won,
        elapsedMs,
        misses,
      );
      progressRef.current = outcome.next;
      setProgress(outcome.next);
      return {
        coinsEarned: outcome.coinsEarned,
        isNewDailyRecord: outcome.isNewDailyRecord,
      };
    },
    [],
  );

  const handleZenFindComplete = useCallback(() => {
    const outcome = applyZenFindOutcome(progressRef.current);
    progressRef.current = outcome.next;
    setProgress(outcome.next);
    return { coinsEarned: outcome.coinsEarned };
  }, []);

  const activeCampaignStage =
    gameSession.mode === 'campaign'
      ? CAMPAIGN_STAGES.find((s) => s.id === gameSession.stageId) ??
        CAMPAIGN_STAGES[0]
      : null;

  const nextCampaignStage = activeCampaignStage
    ? CAMPAIGN_STAGES.find((s) => s.number === activeCampaignStage.number + 1) ??
      null
    : null;

  const handleAdvanceNextStage = useCallback(() => {
    if (!nextCampaignStage) {
      setView('hub');
      setHubTab('campaign');
      return;
    }
    handleStartCampaignStage(nextCampaignStage);
  }, [handleStartCampaignStage, nextCampaignStage]);

  const themeIcon =
    themeMode === 'auto'
      ? 'brightness_auto'
      : themeMode === 'dark'
        ? 'dark_mode'
        : 'light_mode';
  const themeAriaLabel =
    themeMode === 'auto'
      ? 'Thème : Auto (système)'
      : themeMode === 'dark'
        ? 'Thème : Sombre'
        : 'Thème : Clair';

  const playStyle =
    view === 'playing' || view === 'surreal'
      ? ({ '--play-max-width': `${playLayout.maxWidthPx}px` } as CSSProperties)
      : undefined;

  return (
    <>
      <ZooAmbientBackdrop />
      <header
        className={`studio-header ${view === 'hub' ? 'is-home' : ''}`}
        data-play-tier={view === 'playing' ? playLayout.tier : undefined}
        style={playStyle}
      >
        <div className="top-bar-inner">
          <button
            type="button"
            className="brand-title-btn"
            onClick={() => setView('hub')}
          >
            <span className="brand-title">Trouvez le gardien du zoo</span>
          </button>

          {view === 'hub' && (
            <nav className="hub-nav-links" aria-label="Navigation principale">
              <button
                type="button"
                className={`hub-nav-link${hubTab === 'campaign' ? ' is-active' : ''}`}
                aria-current={hubTab === 'campaign' ? 'page' : undefined}
                onClick={() => setHubTab('campaign')}
                data-testid="nav-campaign"
              >
                Campagne
              </button>
              <button
                type="button"
                className={`hub-nav-link${hubTab === 'ranked' ? ' is-active' : ''}`}
                aria-current={hubTab === 'ranked' ? 'page' : undefined}
                onClick={() => setHubTab('ranked')}
                data-testid="nav-ranked"
              >
                Duel classé
              </button>
              <button
                type="button"
                className={`hub-nav-link${hubTab === 'lab' ? ' is-active' : ''}`}
                aria-current={hubTab === 'lab' ? 'page' : undefined}
                onClick={() => setHubTab('lab')}
                data-testid="nav-lab"
              >
                Labo
              </button>
              <button
                type="button"
                className={`hub-nav-link${hubTab === 'guide' ? ' is-active' : ''}`}
                aria-current={hubTab === 'guide' ? 'page' : undefined}
                onClick={() => setHubTab('guide')}
                data-testid="nav-guide"
              >
                Carnet du zoo
              </button>
            </nav>
          )}

          <div className="top-bar-right">
            {view === 'playing' || view === 'surreal' ? (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  if (view === 'surreal') setHubTab('lab');
                  setView('hub');
                }}
                data-testid="back-to-home-btn"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  arrow_back
                </span>
                <span>
                  {view === 'surreal'
                    ? 'Labo'
                    : gameSession.mode === 'campaign'
                      ? 'Carte'
                      : 'Retour'}
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="btn-icon"
                  onClick={handleReplayOpening}
                  aria-label="Revoir la cinématique d’introduction"
                  title="Revoir l’intro"
                  data-testid="replay-intro-btn"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    movie
                  </span>
                </button>
                <button
                  type="button"
                  className="btn-icon"
                  onClick={handleToggleSound}
                  aria-label={progress.soundEnabled ? 'Couper le son' : 'Activer le son'}
                  title={progress.soundEnabled ? 'Son activé' : 'Son coupé'}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {progress.soundEnabled ? 'volume_up' : 'volume_off'}
                  </span>
                </button>
              </>
            )}

            <button
              type="button"
              className="btn-icon"
              onClick={() => setRulesOpen(true)}
              aria-label="Afficher les règles du jeu"
              title="Aide & règles"
              data-testid="open-rules-btn"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                help
              </span>
            </button>

            <button
              id="theme-toggle-btn"
              type="button"
              className="btn-icon"
              onClick={cycleThemeMode}
              aria-label={themeAriaLabel}
              title={themeAriaLabel}
              data-theme-mode={themeMode}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {themeIcon}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main
        className={`studio-main ${view === 'hub' ? 'is-home' : ''}`}
        data-play-tier={view === 'playing' ? playLayout.tier : undefined}
        style={playStyle}
      >
        {view === 'hub' ? (
          <div className="hub-shell">
            <AdventureHub
              activeTab={hubTab}
              progress={progress}
              selectedStageId={selectedStageId}
              onSelectStage={setSelectedStageId}
              onStartCampaignStage={handleStartCampaignStage}
              onAcknowledgeReveal={handleAcknowledgeReveal}
              rankedDifficulty={rankedDifficulty}
              onChangeRankedDifficulty={setRankedDifficulty}
              onStartRankedDuel={handleStartRankedDuel}
              onOpenRules={() => setRulesOpen(true)}
              onClaimStreak={handleClaimStreak}
              onClaimQuest={handleClaimQuest}
              onOpenChest={handleOpenChest}
              onUpgradeTool={handleUpgradeTool}
              onSelectTitle={handleSelectTitle}
              onStartDailyChallenge={handleStartDailyChallenge}
              onStartZenMode={handleStartZenMode}
              onStartTwoPlayerMode={handleStartTwoPlayerMode}
              onLaunchSurrealMode={handleLaunchSurrealMode}
            />
          </div>
        ) : view === 'surreal' ? (
          <div className="studio-single-stage">
            <section className="card stage-card" aria-label="Labo Surréaliste">
              <SurrealModesLab
                key={`${activeSurrealMode}-${surrealNonce}`}
                modeId={activeSurrealMode}
                progress={progress}
                portraitSizePx={playLayout.portraitSizePx}
                onSwitchMode={handleLaunchSurrealMode}
                onOutcome={handleSurrealOutcome}
                onOpenChest={handleOpenChest}
                onToggleSound={handleToggleSound}
                onExitToLab={() => {
                  setHubTab('lab');
                  setView('hub');
                }}
              />
            </section>
          </div>
        ) : (
          <div className="studio-single-stage">
            <section
              className="card stage-card"
              aria-label="Aire de jeu"
              data-testid="game-stage-card"
            >
              <WhereIsZookeeperGame
                key={`${gameSession.mode}-${gameSession.stageId}-${gameSession.nonce}`}
                mode={gameSession.mode}
                campaignStage={activeCampaignStage}
                hasNextCampaignStage={Boolean(nextCampaignStage)}
                rankedDifficulty={rankedDifficulty}
                progress={progress}
                onToggleSound={handleToggleSound}
                onToolUsed={handleToolUsed}
                onOpenChest={handleOpenChest}
                onCampaignStageComplete={handleCampaignStageComplete}
                onRankedRoundComplete={handleRankedRoundComplete}
                onDailyRoundComplete={handleDailyRoundComplete}
                onZenFindComplete={handleZenFindComplete}
                onExitToHub={() => setView('hub')}
                onAdvanceNextStage={handleAdvanceNextStage}
                onDecisionUpdate={() => {}}
                portraitSizePx={playLayout.portraitSizePx}
              />
            </section>
          </div>
        )}
      </main>

      {cinematic && (
        <OpeningCinematic
          variant={cinematic.variant}
          regionStage={cinematic.stage}
          soundEnabled={progress.soundEnabled}
          onComplete={handleCinematicComplete}
        />
      )}

      <GameRulesModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        onReplayIntro={handleReplayOpening}
      />

      <RewardChestModal
        open={chestModalOpen}
        reward={activeChestReward}
        remainingCount={progress.pendingChests.length}
        onClose={() => {
          setChestModalOpen(false);
          setActiveChestReward(null);
        }}
        onOpenAnother={handleOpenChest}
      />
    </>
  );
}

export default App;
