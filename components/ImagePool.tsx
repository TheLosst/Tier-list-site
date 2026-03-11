'use client';

import { useDroppable } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import TierCard from './TierCard';
import type { Card } from '@/types';

interface ImagePoolProps {
  poolIds: string[];
  cards: Record<string, Card>;
  onRemoveCard: (id: string) => void;
  onRenameCard: (id: string, name: string) => void;
}

export default function ImagePool({
  poolIds,
  cards,
  onRemoveCard,
  onRenameCard,
}: ImagePoolProps) {
  const { setNodeRef, isOver } = useDroppable({ id: 'pool' });

  return (
    <div className={`image-pool glass-panel ${isOver ? 'pool-over' : ''}`}>
      <h3 className="section-title">Список изображений</h3>
      <div ref={setNodeRef} className="pool-cards">
        <SortableContext items={poolIds} strategy={rectSortingStrategy}>
          {poolIds.map((id) => {
            const card = cards[id];
            if (!card) return null;
            return (
              <TierCard
                key={id}
                card={card}
                onRemove={onRemoveCard}
                onRename={onRenameCard}
              />
            );
          })}
        </SortableContext>
        {poolIds.length === 0 && (
          <span className="pool-empty-hint">
            Загрузите изображения ниже, чтобы начать
          </span>
        )}
      </div>
    </div>
  );
}
