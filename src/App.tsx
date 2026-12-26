import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { AdventureHub, type HubTab } from './components/AdventureHub';
import { ZooAmbientBackdrop } from './components/ZooAmbientBackdrop';
import {
  WhereIsZookeeperGame,
  type CampaignStageResultSummary,
} from './game/WhereIsZookeeperGame';
import type { ZooDifficulty } from './game/zooEngine';
import {
  CAMPAIGN_STAGES,
  applyCampaignStageOutcome,
  applyRankedDuelOutcome,
  getHighestUnlockedStageNumber,
  loadAdventureProgress,
  saveAdventureProgress,
  type CampaignStage,
  type PlayerAdventureProgress,
} from './lib/adventureProgress';
import { shouldSkipIntroFromSearch } from './lib/zooHomeIntroRules';
import {
  resolvePlayViewportLayout,
  type PlayViewportLayout,
} from './lib/zooRaceRules';

type ThemeMode = 'auto' | 'dark' | 'light';
type AppView = 'hub' | 'playing';

interface GameSession {
  mode: 'campaign' | 'ranked';
  stageId: string;
  nonce: number;
}

function getInitialView(): AppView {
  if (typeof window === 'undefined') {
    return 'hub';
  }
  return shouldSkipIntroFromSearch(window.location.search) ? 'playing' : 'hub';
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

  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialThemeMode);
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

  const handleStartCampaignStage = useCallback((stage: CampaignStage) => {
    setSelectedStageId(stage.id);
    setGameSession((prev) => ({
      mode: 'campaign',
      stageId: stage.id,
      nonce: prev.nonce + 1,
    }));
    setView('playing');
  }, []);

  const handleStartRankedDuel = useCallback(() => {
    setGameSession((prev) => ({
      mode: 'ranked',
      stageId: prev.stageId,
      nonce: prev.nonce + 1,
    }));
    setView('playing');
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
      return { trophyDelta: outcome.trophyDelta };
    },
    [],
  );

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
    setSelectedStageId(nextCampaignStage.id);
    setGameSession((prev) => ({
      mode: 'campaign',
      stageId: nextCampaignStage.id,
      nonce: prev.nonce + 1,
    }));
  }, [nextCampaignStage]);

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
    view === 'playing'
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
            {view === 'playing' ? (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setView('hub')}
                data-testid="back-to-home-btn"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  arrow_back
                </span>
                <span>{gameSession.mode === 'campaign' ? 'Carte' : 'Retour'}</span>
              </button>
            ) : (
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
            )}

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
              rankedDifficulty={rankedDifficulty}
              onChangeRankedDifficulty={setRankedDifficulty}
              onStartRankedDuel={handleStartRankedDuel}
            />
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
                onCampaignStageComplete={handleCampaignStageComplete}
                onRankedRoundComplete={handleRankedRoundComplete}
                onExitToHub={() => setView('hub')}
                onAdvanceNextStage={handleAdvanceNextStage}
                onDecisionUpdate={() => {}}
                portraitSizePx={playLayout.portraitSizePx}
              />
            </section>
          </div>
        )}
      </main>
    </>
  );
}

export default App;
