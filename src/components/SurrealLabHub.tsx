import { SURREAL_MODES } from '../game/SurrealModesLab';
import type { PlayerAdventureProgress, SurrealModeId } from '../lib/adventureProgress';

export interface SurrealLabHubProps {
  progress: PlayerAdventureProgress;
  onLaunchSurrealMode: (modeId: SurrealModeId) => void;
}

export function SurrealLabHub({ progress, onLaunchSurrealMode }: SurrealLabHubProps) {
  return (
    <div className="hub-lab-layout" data-testid="lab-view">
      <div className="hub-summary-line">
        <div>
          <h1 className="hub-page-title">Labo Surréaliste</h1>
          <p className="hub-summary-lead">
            Six expériences inattendues qui détournent les règles du jeu : réalité instable, clones, voyage temporel, tribunal absurde et zoom infini.
          </p>
          <p className="hub-summary-meta tabular-nums">
            <span>{progress.surrealModesPlayed.length} / {SURREAL_MODES.length} modes explorés</span>
            <span aria-hidden="true">·</span>
            <span>{progress.surrealWins} victoires</span>
            <span aria-hidden="true">·</span>
            <span>Record Zoom Infini : niveau {progress.infiniteZoomBestDepth || 0}</span>
          </p>
        </div>
        <span className="hub-eco-chip is-coins tabular-nums" title="Solde en FCFA">
          <span className="material-symbols-outlined" aria-hidden="true">
            payments
          </span>
          <span>{progress.coins} FCFA</span>
        </span>
      </div>

      <div className="surreal-cards-grid">
        {SURREAL_MODES.map((mode) => {
          const played = progress.surrealModesPlayed.includes(mode.id);
          return (
            <article
              key={mode.id}
              className={`card surreal-mode-card ${mode.toneClass}`}
              data-testid={`surreal-card-${mode.id}`}
            >
              <div className="surreal-card-top">
                <div className={`surreal-card-icon ${mode.toneClass}`}>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {mode.icon}
                  </span>
                </div>
                <div className="surreal-card-heading">
                  <h2 className="surreal-card-title">{mode.title}</h2>
                  <p className="surreal-card-tagline">{mode.tagline}</p>
                </div>
              </div>
              <p className="surreal-card-rule">{mode.rule}</p>
              <div className="surreal-card-footer">
                <span className="surreal-card-meta">
                  {mode.id === 'infinite_zoom' && progress.infiniteZoomBestDepth > 0
                    ? `Record : prof. ${progress.infiniteZoomBestDepth}`
                    : played
                      ? 'Déjà testé · +FCFA'
                      : 'Nouveau mode · +FCFA'}
                </span>
                <button
                  type="button"
                  className="btn-primary surreal-launch-btn"
                  onClick={() => onLaunchSurrealMode(mode.id)}
                  data-testid={`launch-surreal-${mode.id}`}
                >
                  <span>Jouer</span>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
