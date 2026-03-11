'use client';

import { useEffect, useRef, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Card } from '@/types';

interface TierCardProps {
  card: Card;
  onRemove: (id: string) => void;
  onRename: (id: string, name: string) => void;
}

export default function TierCard({ card, onRemove, onRename }: TierCardProps) {
  const isPointerDownRef = useRef(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(card.name);

  useEffect(() => {
    setDraftName(card.name);
  }, [card.name]);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id, disabled: isEditingName });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const nx = px * 2 - 1;
    const ny = py * 2 - 1;
    const dist = Math.min(1, Math.hypot(nx, ny));
    const pressureBase = 0.38 + (1 - dist) * 0.52;
    const pressure = Math.min(
      1,
      pressureBase + (isPointerDownRef.current ? 0.25 : 0)
    );

    const rotateX = (0.5 - py) * 16;
    const rotateY = (px - 0.5) * 18;

    el.style.setProperty('--card-rotate-x', `${rotateX.toFixed(2)}deg`);
    el.style.setProperty('--card-rotate-y', `${rotateY.toFixed(2)}deg`);
    el.style.setProperty('--card-glow-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--card-glow-y', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--card-dent-x', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--card-dent-y', `${(py * 100).toFixed(1)}%`);
    el.style.setProperty('--card-press', pressure.toFixed(3));
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) return;
    e.currentTarget.style.setProperty('--card-press', '0.45');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isPointerDownRef.current = true;
    e.currentTarget.style.setProperty('--card-press', '0.9');
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    isPointerDownRef.current = false;
    e.currentTarget.style.setProperty('--card-press', '0.55');
  };

  const resetParallax = (e: React.PointerEvent<HTMLDivElement>) => {
    isPointerDownRef.current = false;
    const el = e.currentTarget;
    el.style.setProperty('--card-rotate-x', '0deg');
    el.style.setProperty('--card-rotate-y', '0deg');
    el.style.setProperty('--card-glow-x', '50%');
    el.style.setProperty('--card-glow-y', '50%');
    el.style.setProperty('--card-dent-x', '50%');
    el.style.setProperty('--card-dent-y', '50%');
    el.style.setProperty('--card-press', '0');
  };

  const cardClassName = `tier-card ${isDragging ? 'tier-card-dragging' : ''}`;

  const commitName = () => {
    const nextName = draftName.trim();
    if (nextName.length > 0 && nextName !== card.name) {
      onRename(card.id, nextName);
    } else {
      setDraftName(card.name);
    }
    setIsEditingName(false);
  };

  const cancelNameEdit = () => {
    setDraftName(card.name);
    setIsEditingName(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cardClassName}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={resetParallax}
      onPointerLeave={resetParallax}
      {...attributes}
      {...listeners}
    >
      <div className="tier-card-inner">
        <img src={card.imageUrl} alt={card.name} draggable={false} />
        <div className="tier-card-dent" />
        <button
          className="tier-card-remove"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(card.id);
          }}
          title="Удалить"
        >
          ×
        </button>
        {!isEditingName && (
          <button
            type="button"
            className="tier-card-name tier-card-name-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setDraftName(card.name);
              setIsEditingName(true);
            }}
            title="Нажмите, чтобы изменить название"
          >
            {card.name || 'Без названия'}
          </button>
        )}

        {isEditingName && (
          <input
            className="tier-card-name-input"
            value={draftName}
            maxLength={42}
            autoFocus
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitName();
              }
              if (e.key === 'Escape') {
                e.preventDefault();
                cancelNameEdit();
              }
            }}
          />
        )}
      </div>
    </div>
  );
}

export function TierCardOverlay({ card }: { card: Card }) {
  return (
    <div className="tier-card tier-card-overlay">
      <img src={card.imageUrl} alt={card.name} draggable={false} />
      {card.name && (
        <span className="tier-card-name" style={{ opacity: 1 }}>
          {card.name}
        </span>
      )}
    </div>
  );
}
