export const stockStatuses = ["in_stock", "sold_out", "unknown"] as const;

export type StockStatus = (typeof stockStatuses)[number];

export type MatchaProduct = Readonly<{
  id: string;
  name: string;
  sourceUrl: string;
  status: StockStatus;
}>;

export type RestockOverview = Readonly<{
  detectedToday: boolean;
  eventsToday: number;
  productsDetected: number;
  lastDetectedAt: string | null;
  lastDetectedLabel: string | null;
}>;
