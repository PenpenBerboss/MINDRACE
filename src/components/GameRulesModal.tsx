import { useEffect } from 'react';
import { TACTICAL_TOOLS } from '../lib/adventureProgress';

export interface GameRulesModalProps {
  open: boolean;
  onClose: () => void;
  onReplayIntro?: () => void;
}

export function GameRulesModal({ open, onClose, onReplayIntro }: GameRulesModalProps) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="rules-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-testid="rules-modal"
    >
      <div className="card rules-modal-card">
        <div className="rules-modal-header">
          <div>
            <p className="briefing-kicker">Guide rapide</p>
            <h2 id="rules-modal-title" className="rules-modal-title">
              Comment jouer ?
            </h2>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Fermer les règles"
            data-testid="close-rules-btn"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="rules-lead">
          <strong>Où est le gardien du zoo ?</strong> est une course d’observation face au{' '}
          <strong>Système</strong> : retrouvez le gardien caché et en mouvement dans la foule avant qu’il ne soit repéré par votre adversaire.
        </p>

        <div className="rules-steps-grid">
          <div className="rules-step-item">
            <span className="rules-step-num" aria-hidden="true">1</span>
            <div>
              <h3 className="rules-step-title">Regardez son portrait</h3>
              <p className="rules-step-desc">
                Le portrait en haut à gauche montre toujours la tenue actuelle du gardien (il se déguise au fil de la campagne).
              </p>
            </div>
          </div>

          <div className="rules-step-item">
            <span className="rules-step-num" aria-hidden="true">2</span>
            <div>
              <h3 className="rules-step-title">Traquez-le sur la carte</h3>
              <p className="rules-step-desc">
                Il ne s’arrête jamais et traverse tous les secteurs (<strong>A1</strong> à <strong>D4</strong>). Zoomez par région ou faites glisser la carte pour mieux voir.
              </p>
            </div>
          </div>

          <div className="rules-step-item">
            <span className="rules-step-num" aria-hidden="true">3</span>
            <div>
              <h3 className="rules-step-title">Touchez sa case le premier</h3>
              <p className="rules-step-desc">
                Cliquez la case où il se trouve avant la fin du scan silencieux du Système (le Système cherche toujours au moins 5 secondes).
              </p>
            </div>
          </div>
        </div>

        <div className="rules-section">
          <h3 className="rules-section-title">Les 3 outils d’éclaireur (1 fois par manche)</h3>
          <div className="rules-tools-list">
            {TACTICAL_TOOLS.map((tool) => (
              <div key={tool.id} className="rules-tool-row">
                <span className="material-symbols-outlined rules-tool-icon" aria-hidden="true">
                  {tool.icon}
                </span>
                <div>
                  <span className="rules-tool-name">{tool.name}</span>
                  <span className="rules-tool-sep" aria-hidden="true"> · </span>
                  <span className="rules-tool-desc">{tool.description}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rules-section">
          <h3 className="rules-section-title">Modes de jeu & étoiles</h3>
          <ul className="rules-bullets">
            <li>
              <strong>Campagne (10 étapes) :</strong> gagnez une étape pour dissiper les nuages de brouillard, découvrir de nouveaux animaux et affronter les défis Boss en plusieurs manches.
            </li>
            <li>
              <strong>Étoiles :</strong> 1★ Victoire · 2★ Sans erreur · 3★ Sans erreur sous le temps cible.
            </li>
            <li>
              <strong>Duel classé :</strong> remportez des trophées face au Système pour grimper à travers les 6 ligues compétitives.
            </li>
          </ul>
        </div>

        <div className="rules-modal-footer">
          {onReplayIntro && (
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                onClose();
                onReplayIntro();
              }}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                movie
              </span>
              <span>Revoir l’histoire</span>
            </button>
          )}
          <button type="button" className="btn-primary" onClick={onClose}>
            <span>J’ai compris</span>
          </button>
        </div>
      </div>
    </div>
  );
}
