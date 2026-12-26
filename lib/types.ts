export type GradeRow = {
  grader: string;
  grade: string;
  median: number | null;
  sales: number | null;
  windowDays: number | null;
  basis: string | null;
  low: number | null;
  high: number | null;
  newestSale: { date: string; usd: number } | null;
};

export type CardRecord = {
  id: string;
  setSlug: string;
  name: string;
  number: string | null;
  localId: string | null;
  rarity: string | null;
  tcgplayerId: number;
  image: {
    low: string | null;
    high: string | null;
    source: string;
  };
  prices: {
    raw: number | null;
    psa10: number | null;
    bgsBlack: number | null;
  };
  sources: {
    tcgplayerMarket: number | null;
    tcgplayerLow: number | null;
    soldRawMedian: number | null;
    soldRawCount: number | null;
    psa10Sales: number | null;
    psa10WindowDays: number | null;
    bgsBlackSales: number | null;
    bgsBlackBasis: string | null;
    gradedSource?: string | null;
  };
  grades: GradeRow[];
  population: {
    cgc_total?: number;
    psa_10?: number;
    psa_last_updated?: string;
    psa_total?: number;
  } | null;
};

export type SetRecord = {
  slug: string;
  name: string;
  code: string;
  series: string;
  released: string;
  tcgcsvGroupId: number;
  tcgdexSetId: string;
  tcgdexSeries: string;
  cardCount: number;
};

export type Snapshot = {
  generatedAt: string;
  tcgcsvUpdatedAt: string;
  currency: string;
  notes: {
    raw: string;
    graded: string;
  };
  sets: SetRecord[];
  cards: CardRecord[];
};
