'use client';

import TierRow from './TierRow';
import type { Tier, Card } from '@/types';

interface TierListProps {
  tiers: Tier[];
  cards: Record<string, Card>;
  onRemoveTier: (id: string) => void;
  onRenameTier: (id: string, label: string) => void;
  onRecolorTier: (id: string, color: string) => void;
  onRemoveCard: (id: string) => void;
  onRenameCard: (id: string, name: string) => void;
  onAddTier: () => void;
}

export default function TierList({
  tiers,
  cards,
  onRemoveTier,
  onRenameTier,
  onRecolorTier,
  onRemoveCard,
  onRenameCard,
  onAddTier,
}: TierListProps) {
  return (
    <div className="tier-list">
      {tiers.length === 0 && (
        <div className="tier-list-empty">
          <p>Нет тиров. Добавьте первый!</p>
        </div>
      )}
      {tiers.map((tier) => (
        <TierRow
          key={tier.id}
          tier={tier}
          cards={cards}
          onRemoveTier={onRemoveTier}
          onRenameTier={onRenameTier}
          onRecolorTier={onRecolorTier}
          onRemoveCard={onRemoveCard}
          onRenameCard={onRenameCard}
        />
      ))}
      <button className="add-tier-btn" onClick={() => onAddTier()}>
        + Добавить тир
      </button>
    </div>
  );
}
