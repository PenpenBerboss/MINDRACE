import {
  canClaimDailyStreak,
  getDailyChallengeConfig,
  getTodayDateKey,
  type DailyQuestId,
  type PlayerAdventureProgress,
} from '../lib/adventureProgress';

export interface DailyMissionsPanelProps {
  progress: PlayerAdventureProgress;
  onClaimStreak: () => void;
  onClaimQuest: (questId: DailyQuestId) => void;
  onOpenChest: () => void;
  onStartDailyChallenge: () => void;
  onStartZenMode: () => void;
  onStartTwoPlayerMode: () => void;
}

export function DailyMissionsPanel({
  progress,
  onClaimStreak,
  onClaimQuest,
  onOpenChest,
  onStartDailyChallenge,
  onStartZenMode,
  onStartTwoPlayerMode,
}: DailyMissionsPanelProps) {
  const today = getTodayDateKey();
  const streakAvailable = canClaimDailyStreak(progress, today);
  const dayInCycle = streakAvailable
    ? (progress.dailyStreak % 7) + 1
    : Math.max(1, ((progress.dailyStreak - 1) % 7) + 1);
  const dailyCfg = getDailyChallengeConfig(today);
  const dailyDoneToday =
    progress.dailyChallengeDate === today && progress.dailyChallengeBestMs !== null;

  const pendingChests = progress.pendingChests.length;
  const chestPct = Math.round((progress.chestWinsProgress / 3) * 100);

  return (
    <div className="daily-hub-stack" aria-label="Activités quotidiennes et modes spéciaux">
      {/* Row 1: Streak + Chest + Daily Challenge */}
      <div className="daily-cards-grid">
        {/* Daily Streak */}
        <article className="card daily-mini-card" data-testid="daily-streak-card">
          <div className="daily-mini-top">
            <span className="material-symbols-outlined daily-mini-icon is-amber" aria-hidden="true">
              local_fire_department
            </span>
            <div>
              <h3 className="daily-mini-title">Série du jour</h3>
              <p className="daily-mini-sub tabular-nums">
                {progress.dailyStreak} jour{progress.dailyStreak > 1 ? 's' : ''} · Jour {dayInCycle}/7
              </p>
            </div>
          </div>
          <p className="daily-mini-desc">
            {streakAvailable
              ? `Bonus du jour prêt : +${25 + dayInCycle * 10} FCFA${
                  dayInCycle === 3 || dayInCycle === 7 ? ' + Coffre' : ''
                }`
              : 'Revenez demain pour prolonger votre série.'}
          </p>
          <button
            type="button"
            className={streakAvailable ? 'btn-primary daily-mini-btn' : 'btn-tonal daily-mini-btn'}
            disabled={!streakAvailable}
            onClick={onClaimStreak}
            data-testid="claim-streak-btn"
          >
            <span>{streakAvailable ? 'Récupérer le bonus' : 'Récupéré aujourd’hui'}</span>
          </button>
        </article>

        {/* Reward Chests */}
        <article className="card daily-mini-card" data-testid="chest-card">
          <div className="daily-mini-top">
            <span className="material-symbols-outlined daily-mini-icon is-primary" aria-hidden="true">
              {pendingChests > 0 ? 'redeem' : 'inventory_2'}
            </span>
            <div>
              <h3 className="daily-mini-title">Coffres de victoire</h3>
              <p className="daily-mini-sub tabular-nums">
                {pendingChests > 0
                  ? `${pendingChests} coffre${pendingChests > 1 ? 's' : ''} prêt${pendingChests > 1 ? 's' : ''} !`
                  : `${progress.chestWinsProgress} / 3 victoires`}
              </p>
            </div>
          </div>
          <div className="ranked-progress-track" aria-hidden="true">
            <div
              className="ranked-progress-fill"
              style={{ width: `${pendingChests > 0 ? 100 : chestPct}%` }}
            />
          </div>
          <button
            type="button"
            className={pendingChests > 0 ? 'btn-primary daily-mini-btn' : 'btn-tonal daily-mini-btn'}
            disabled={pendingChests === 0}
            onClick={onOpenChest}
            data-testid="open-chest-btn"
          >
            <span>{pendingChests > 0 ? `Ouvrir un coffre (${pendingChests})` : 'Gagnez 3 manches'}</span>
          </button>
        </article>

        {/* Daily Challenge */}
        <article className="card daily-mini-card" data-testid="daily-challenge-card">
          <div className="daily-mini-top">
            <span className="material-symbols-outlined daily-mini-icon is-teal" aria-hidden="true">
              today
            </span>
            <div>
              <h3 className="daily-mini-title">Défi du jour</h3>
              <p className="daily-mini-sub tabular-nums">
                {dailyDoneToday && progress.dailyChallengeBestMs !== null
                  ? `Record : ${(progress.dailyChallengeBestMs / 1000).toFixed(1)}s`
                  : `${dailyCfg.disguiseLabel} · +${dailyCfg.rewardCoins} FCFA`}
              </p>
            </div>
          </div>
          <p className="daily-mini-desc">
            Même carte et même déguisement pour tout le monde aujourd’hui.
          </p>
          <button
            type="button"
            className="btn-primary daily-mini-btn"
            onClick={onStartDailyChallenge}
            data-testid="launch-daily-btn"
          >
            <span>{dailyDoneToday ? 'Battre mon record' : 'Relever le défi'}</span>
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </article>
      </div>

      {/* Row 2: Daily Quests + Fun Modes for All Ages */}
      <div className="daily-split-grid">
        <section className="card quests-card" aria-label="Quêtes du jour">
          <div className="quests-header">
            <h3 className="daily-mini-title">Quêtes du jour</h3>
            <span className="daily-mini-sub tabular-nums">
              {progress.dailyQuests.filter((q) => q.claimed).length} / {progress.dailyQuests.length} terminées
            </span>
          </div>
          <div className="quests-list">
            {progress.dailyQuests.map((q) => {
              const ready = !q.claimed && q.progress >= q.target;
              const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
              return (
                <div
                  key={q.id}
                  className={`quest-row${ready ? ' is-ready' : ''}${q.claimed ? ' is-claimed' : ''}`}
                >
                  <span className="material-symbols-outlined quest-icon" aria-hidden="true">
                    {q.claimed ? 'check_circle' : q.icon}
                  </span>
                  <div className="quest-body">
                    <div className="quest-title-line">
                      <span className="quest-title">{q.title}</span>
                      <span className="quest-count tabular-nums">
                        {q.progress}/{q.target}
                      </span>
                    </div>
                    <div className="quest-track" aria-hidden="true">
                      <div className="quest-track-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <button
                    type="button"
                    className={ready ? 'btn-primary quest-claim-btn' : 'btn-tonal quest-claim-btn'}
                    disabled={!ready}
                    onClick={() => onClaimQuest(q.id)}
                    data-testid={`claim-quest-${q.id}`}
                  >
                    {q.claimed ? 'Fait' : `+${q.rewardCoins} FCFA`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card family-modes-card" aria-label="Modes pour tous les âges">
          <div className="quests-header">
            <h3 className="daily-mini-title">Pour tous les âges</h3>
            <span className="daily-mini-sub">Enfants · Famille · Amis</span>
          </div>
          <div className="family-modes-list">
            <button
              type="button"
              className="family-mode-tile"
              onClick={onStartZenMode}
              data-testid="launch-zen-btn"
            >
              <span className="material-symbols-outlined family-mode-icon is-zen" aria-hidden="true">
                spa
              </span>
              <div className="family-mode-copy">
                <span className="family-mode-title">Mode Zen / Famille</span>
                <span className="family-mode-desc">
                  Sans pression ni adversaire. Indices doux pour jouer tranquillement.
                </span>
              </div>
              <span className="material-symbols-outlined family-mode-arrow" aria-hidden="true">
                arrow_forward
              </span>
            </button>

            <button
              type="button"
              className="family-mode-tile"
              onClick={onStartTwoPlayerMode}
              data-testid="launch-2p-btn"
            >
              <span className="material-symbols-outlined family-mode-icon is-duo" aria-hidden="true">
                groups
              </span>
              <div className="family-mode-copy">
                <span className="family-mode-title">2 Joueurs (même écran)</span>
                <span className="family-mode-desc">
                  Défiez un proche à tour de rôle sur le même appareil (meilleur des 3).
                </span>
              </div>
              <span className="material-symbols-outlined family-mode-arrow" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
