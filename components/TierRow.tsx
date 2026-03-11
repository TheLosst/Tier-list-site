'use client';

import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import TierCard from './TierCard';
import type { Tier, Card } from '@/types';

interface TierRowProps {
  tier: Tier;
  cards: Record<string, Card>;
  onRemoveTier: (id: string) => void;
  onRenameTier: (id: string, label: string) => void;
  onRecolorTier: (id: string, color: string) => void;
  onRemoveCard: (id: string) => void;
  onRenameCard: (id: string, name: string) => void;
}

function getContrastColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

export default function TierRow({
  tier,
  cards,
  onRemoveTier,
  onRenameTier,
  onRecolorTier,
  onRemoveCard,
  onRenameCard,
}: TierRowProps) {
  const { setNodeRef, isOver } = useDroppable({ id: tier.id });

  return (
    <div className={`tier-row ${isOver ? 'tier-row-over' : ''}`}>
      <div className="tier-label" style={{ backgroundColor: tier.color }}>
        <input
          className="tier-label-input"
          value={tier.label}
          onChange={(e) => onRenameTier(tier.id, e.target.value)}
          style={{ color: getContrastColor(tier.color) }}
          maxLength={10}
        />
        <div className="tier-label-actions">
          <input
            type="color"
            value={tier.color}
            onChange={(e) => onRecolorTier(tier.id, e.target.value)}
            className="tier-color-picker"
            title="Изменить цвет"
          />
          <button
            className="tier-delete-btn"
            onClick={() => onRemoveTier(tier.id)}
            title="Удалить тир"
          >
            ×
          </button>
        </div>
      </div>
      <div ref={setNodeRef} className="tier-cards-area">
        <SortableContext
          items={tier.cardIds}
          strategy={horizontalListSortingStrategy}
        >
          {tier.cardIds.map((cardId) => {
            const card = cards[cardId];
            if (!card) return null;
            return (
              <TierCard
                key={cardId}
                card={card}
                onRemove={onRemoveCard}
                onRename={onRenameCard}
              />
            );
          })}
        </SortableContext>
        {tier.cardIds.length === 0 && (
          <span className="tier-empty-hint">Перетащите сюда</span>
        )}
      </div>
    </div>
  );
}
