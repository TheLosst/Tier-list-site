'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  pointerWithin,
  rectIntersection,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useTierList } from '@/hooks/useTierList';
import TierList from '@/components/TierList';
import ImagePool from '@/components/ImagePool';
import ImageUploader from '@/components/ImageUploader';
import ExportButton from '@/components/ExportButton';
import { TierCardOverlay } from '@/components/TierCard';
import type { TierListState } from '@/types';

interface TierListExportPayload {
  version: 1;
  exportedAt: string;
  data: TierListState;
}

function isTierListState(value: unknown): value is TierListState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<TierListState>;

  if (!Array.isArray(candidate.tiers) || !Array.isArray(candidate.pool)) {
    return false;
  }
  if (!candidate.cards || typeof candidate.cards !== 'object') {
    return false;
  }

  return candidate.tiers.every(
    (tier) =>
      tier &&
      typeof tier.id === 'string' &&
      typeof tier.label === 'string' &&
      typeof tier.color === 'string' &&
      Array.isArray(tier.cardIds) &&
      tier.cardIds.every((id) => typeof id === 'string')
  );
}

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const tierListRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const {
    state,
    setState,
    addTier,
    removeTier,
    renameTier,
    recolorTier,
    addCards,
    removeCard,
    renameCard,
    resetAll,
  } = useTierList();

  useEffect(() => setMounted(true), []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Pointer-based hit testing makes the full tier area reliably droppable.
  const collisionDetectionStrategy: CollisionDetection = useCallback((args) => {
    const pointerCollisions = pointerWithin(args);
    if (pointerCollisions.length > 0) {
      return pointerCollisions;
    }

    const rectCollisions = rectIntersection(args);
    if (rectCollisions.length > 0) {
      return rectCollisions;
    }

    return closestCorners(args);
  }, []);

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  }, []);

  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      const { active, over } = event;
      if (!over) return;
      const aId = String(active.id);
      const oId = String(over.id);

      setState((prev) => {
        const findCont = (cardId: string): string | null => {
          if (prev.pool.includes(cardId)) return 'pool';
          for (const t of prev.tiers) {
            if (t.cardIds.includes(cardId)) return t.id;
          }
          return null;
        };
        const isCont = (id: string) =>
          id === 'pool' || prev.tiers.some((t) => t.id === id);

        const activeCont = findCont(aId);
        const overCont = findCont(oId) || (isCont(oId) ? oId : null);

        if (!activeCont || !overCont || activeCont === overCont) return prev;

        const srcItems = (
          activeCont === 'pool'
            ? prev.pool
            : prev.tiers.find((t) => t.id === activeCont)?.cardIds || []
        ).filter((id) => id !== aId);

        const dstItems = [
          ...(overCont === 'pool'
            ? prev.pool
            : prev.tiers.find((t) => t.id === overCont)?.cardIds || []),
        ];
        const overIdx = dstItems.indexOf(oId);
        const insertAt = overIdx >= 0 ? overIdx : dstItems.length;
        dstItems.splice(insertAt, 0, aId);

        const newTiers = prev.tiers.map((t) => {
          if (t.id === activeCont) return { ...t, cardIds: srcItems };
          if (t.id === overCont) return { ...t, cardIds: dstItems };
          return t;
        });

        let newPool = prev.pool;
        if (activeCont === 'pool') newPool = srcItems;
        else if (overCont === 'pool') newPool = dstItems;

        return { ...prev, tiers: newTiers, pool: newPool };
      });
    },
    [setState]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveId(null);
      if (!over) return;

      const aId = String(active.id);
      const oId = String(over.id);
      if (aId === oId) return;

      setState((prev) => {
        const findCont = (cardId: string): string | null => {
          if (prev.pool.includes(cardId)) return 'pool';
          for (const t of prev.tiers) {
            if (t.cardIds.includes(cardId)) return t.id;
          }
          return null;
        };
        const isCont = (id: string) =>
          id === 'pool' || prev.tiers.some((t) => t.id === id);

        const activeCont = findCont(aId);
        const overCont = findCont(oId) || (isCont(oId) ? oId : null);

        if (!activeCont || !overCont || activeCont !== overCont) return prev;

        const items = [
          ...(activeCont === 'pool'
            ? prev.pool
            : prev.tiers.find((t) => t.id === activeCont)?.cardIds || []),
        ];
        const oldIdx = items.indexOf(aId);
        const newIdx = items.indexOf(oId);
        if (oldIdx === -1 || newIdx === -1) return prev;

        items.splice(oldIdx, 1);
        items.splice(newIdx, 0, aId);

        if (activeCont === 'pool') return { ...prev, pool: items };
        return {
          ...prev,
          tiers: prev.tiers.map((t) =>
            t.id === activeCont ? { ...t, cardIds: items } : t
          ),
        };
      });
    },
    [setState]
  );

  const activeCard = activeId ? state.cards[activeId] : null;

  const clearStatusLater = useCallback(() => {
    window.setTimeout(() => setStatusMessage(''), 3500);
  }, []);

  const handleExportJson = useCallback(() => {
    const payload: TierListExportPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      data: state,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tier-list-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);

    setStatusMessage('JSON экспортирован (включая изображения).');
    clearStatusLater();
  }, [clearStatusLater, state]);

  const handleImportClick = useCallback(() => {
    importInputRef.current?.click();
  }, []);

  const handleImportJson = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;

      try {
        const text = await file.text();
        const parsed = JSON.parse(text) as unknown;

        const imported =
          parsed &&
          typeof parsed === 'object' &&
          'data' in parsed &&
          isTierListState((parsed as { data: unknown }).data)
            ? (parsed as TierListExportPayload).data
            : isTierListState(parsed)
              ? parsed
              : null;

        if (!imported) {
          throw new Error('Неверный формат файла');
        }

        setState(imported);
        setStatusMessage('Тир-лист успешно импортирован.');
        clearStatusLater();
      } catch {
        setStatusMessage('Ошибка импорта: некорректный JSON файл.');
        clearStatusLater();
      }
    },
    [clearStatusLater, setState]
  );

  if (!mounted) {
    return (
      <div className="loading">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header glass-panel">
        <h1 className="app-title">🏆 Tier List</h1>
        <div className="header-actions">
          <button className="glass-btn" onClick={handleImportClick}>
            📥 Импорт JSON
          </button>
          <button className="glass-btn" onClick={handleExportJson}>
            📦 Экспорт JSON
          </button>
          <button className="glass-btn reset-btn" onClick={resetAll}>
            🗑️ Сброс
          </button>
          <ExportButton targetRef={tierListRef} />
        </div>
      </header>

      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportJson}
        style={{ display: 'none' }}
      />

      {statusMessage && <div className="status-banner">{statusMessage}</div>}

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetectionStrategy}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div ref={tierListRef} className="tier-list-wrapper">
          <TierList
            tiers={state.tiers}
            cards={state.cards}
            onRemoveTier={removeTier}
            onRenameTier={renameTier}
            onRecolorTier={recolorTier}
            onRemoveCard={removeCard}
            onRenameCard={renameCard}
            onAddTier={addTier}
          />
        </div>

        <ImagePool
          poolIds={state.pool}
          cards={state.cards}
          onRemoveCard={removeCard}
          onRenameCard={renameCard}
        />

        <DragOverlay dropAnimation={null}>
          {activeCard ? <TierCardOverlay card={activeCard} /> : null}
        </DragOverlay>
      </DndContext>

      <ImageUploader onUpload={addCards} />
    </div>
  );
}
