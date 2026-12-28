import { useEffect, useState } from 'react';
import type { ChestReward } from '../lib/adventureProgress';

export interface RewardChestModalProps {
  open: boolean;
  reward: ChestReward | null;
  remainingCount: number;
  onClose: () => void;
  onOpenAnother?: () => void;
}

const CHEST_KIND_LABELS: Record<ChestReward['kind'], string> = {
  standard: 'Coffre de victoire',
  boss: 'Coffre de Boss',
  streak: 'Coffre de fidélité',
};

export function RewardChestModal({
  open,
  reward,
  remainingCount,
  onClose,
  onOpenAnother,
}: RewardChestModalProps) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!open || !reward) {
      setRevealed(false);
      return undefined;
    }
    setRevealed(false);
    const t = window.setTimeout(() => setRevealed(true), 420);
    return () => window.clearTimeout(t);
  }, [open, reward]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !reward) return null;

  return (
    <div
      className="rules-modal-overlay chest-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chest-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && revealed) onClose();
      }}
      data-testid="reward-chest-modal"
    >
      <div className={`card chest-modal-card${revealed ? ' is-revealed' : ' is-shaking'}`}>
        <div className="chest-icon-stage" aria-hidden="true">
          <span className="material-symbols-outlined chest-main-icon">
            {revealed ? 'redeem' : 'inventory_2'}
          </span>
        </div>

        <p className="briefing-kicker">{CHEST_KIND_LABELS[reward.kind]}</p>
        <h2 id="chest-modal-title" className="rules-modal-title">
          {revealed ? 'Récompense gagnée !' : 'Ouverture…'}
        </h2>

        {revealed ? (
          <div className="chest-rewards-stack">
            <div className="chest-reward-coin-line tabular-nums">
              <span className="material-symbols-outlined" aria-hidden="true">
                payments
              </span>
              <span>+{reward.coins} FCFA</span>
            </div>
            {reward.bonusLabel && (
              <div className="chest-reward-bonus-line">
                <span className="material-symbols-outlined" aria-hidden="true">
                  workspace_premium
                </span>
                <span>{reward.bonusLabel}</span>
              </div>
            )}
          </div>
        ) : (
          <p className="rules-lead">Le loquet du coffre s’ouvre…</p>
        )}

        <div className="chest-modal-actions">
          {revealed && remainingCount > 0 && onOpenAnother && (
            <button
              type="button"
              className="btn-tonal"
              onClick={onOpenAnother}
              data-testid="open-next-chest-btn"
            >
              <span>Ouvrir le suivant ({remainingCount})</span>
            </button>
          )}
          <button
            type="button"
            className="btn-primary"
            disabled={!revealed}
            onClick={onClose}
            data-testid="close-chest-modal-btn"
          >
            <span>Super !</span>
          </button>
        </div>
      </div>
    </div>
  );
}
