'use client';

import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';
import type { Card, Tier, TierListState } from '@/types';

const TIER_COLORS = [
  '#ff7f7f', '#ffbf7f', '#ffdf7f', '#ffff7f', '#bfff7f',
  '#7fff7f', '#7fffff', '#7fbfff', '#7f7fff', '#bf7fff',
];

let counter = 0;
function generateId(): string {
  return `${Date.now()}_${++counter}_${Math.random().toString(36).slice(2, 7)}`;
}

const defaultState: TierListState = {
  tiers: [],
  pool: [],
  cards: {},
};

export function useTierList() {
  const [state, setState] = useLocalStorage<TierListState>('tier-list-data', defaultState);

  const addTier = useCallback((label?: string) => {
    setState(prev => {
      const index = prev.tiers.length;
      const color = TIER_COLORS[index % TIER_COLORS.length];
      const safeLabel =
        typeof label === 'string' && label.trim().length > 0
          ? label.trim()
          : String.fromCharCode(65 + index);
      const newTier: Tier = {
        id: generateId(),
        label: safeLabel,
        color,
        cardIds: [],
      };
      return { ...prev, tiers: [...prev.tiers, newTier] };
    });
  }, [setState]);

  const removeTier = useCallback((tierId: string) => {
    setState(prev => {
      const tier = prev.tiers.find(t => t.id === tierId);
      if (!tier) return prev;
      return {
        ...prev,
        tiers: prev.tiers.filter(t => t.id !== tierId),
        pool: [...prev.pool, ...tier.cardIds],
      };
    });
  }, [setState]);

  const renameTier = useCallback((tierId: string, newLabel: string) => {
    setState(prev => ({
      ...prev,
      tiers: prev.tiers.map(t =>
        t.id === tierId ? { ...t, label: newLabel } : t
      ),
    }));
  }, [setState]);

  const recolorTier = useCallback((tierId: string, newColor: string) => {
    setState(prev => ({
      ...prev,
      tiers: prev.tiers.map(t =>
        t.id === tierId ? { ...t, color: newColor } : t
      ),
    }));
  }, [setState]);

  const addCards = useCallback((newCards: Card[]) => {
    setState(prev => {
      const cardsMap = { ...prev.cards };
      const newPoolIds: string[] = [];
      for (const card of newCards) {
        cardsMap[card.id] = card;
        newPoolIds.push(card.id);
      }
      return {
        ...prev,
        cards: cardsMap,
        pool: [...prev.pool, ...newPoolIds],
      };
    });
  }, [setState]);

  const removeCard = useCallback((cardId: string) => {
    setState(prev => {
      const { [cardId]: _, ...restCards } = prev.cards;
      return {
        ...prev,
        cards: restCards,
        tiers: prev.tiers.map(t => ({
          ...t,
          cardIds: t.cardIds.filter(id => id !== cardId),
        })),
        pool: prev.pool.filter(id => id !== cardId),
      };
    });
  }, [setState]);

  const renameCard = useCallback((cardId: string, newName: string) => {
    setState(prev => {
      const card = prev.cards[cardId];
      if (!card) return prev;

      const trimmed = newName.trim();
      const safeName = trimmed.length > 0 ? trimmed : card.name;

      return {
        ...prev,
        cards: {
          ...prev.cards,
          [cardId]: {
            ...card,
            name: safeName,
          },
        },
      };
    });
  }, [setState]);

  const resetAll = useCallback(() => {
    setState(defaultState);
  }, [setState]);

  return {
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
  };
}
