export interface Card {
  id: string;
  imageUrl: string;
  name: string;
}

export interface Tier {
  id: string;
  label: string;
  color: string;
  cardIds: string[];
}

export interface TierListState {
  tiers: Tier[];
  pool: string[];
  cards: Record<string, Card>;
}
