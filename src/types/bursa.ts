export type AssetCategory =
  | 'Core DC & Utilities'
  | 'Semiconductors'
  | 'Dividend Buffer & Cash'
  | 'Digital Satellites';

export type NavTab = 'portfolio' | 'dca' | 'simulasi' | 'tetapan';

export type DcaMonthKey = 'jan' | 'feb' | 'mac';

export interface MarketQuote {
  code: string;
  price: number;
  prevClose: number | null;
  changePct: number | null;
}

export interface StockHolding {
  id: string;
  name: string;
  code: string;
  category: AssetCategory;
  units: number;
  avgBuyPrice: number;
  currentPrice: number;
  cutLossLimitPct: number; // negative e.g. -12
}

export type AnalystCall = 'Strong Buy' | 'Buy' | 'Outperform' | 'Hold' | 'Sell';

export interface StockCatalogItem {
  name: string;
  code: string;
  defaultPrice: number;
  category: AssetCategory;
  defaultCutLossPct: number;
  buyCall: AnalystCall;
  targetPrice: number;
  catalyst?: string;
}

export interface TransactionRecord {
  id: string;
  type: 'beli' | 'jual';
  stockName: string;
  stockCode: string;
  category: AssetCategory;
  price: number;
  units: number;
  totalValue: number;
  cutLossLimitPct: number;
  timestamp: string;
}

export interface DcaItem {
  id: string;
  month: DcaMonthKey;
  name: string;
  code?: string;
  targetAmount: number;
  checked: boolean;
  actionStyle: 'status' | 'button';
}

export interface SimulationParams {
  principal: number;
  monthlyDca: number;
  years: 1 | 2 | 3;
}

export interface AppSettings {
  circuitBreakerPct: number; // e.g. -15
  defaultCutLossPct: number; // e.g. -12
  profitLockTriggerPct: number; // e.g. 25
  emergencyReserve: number; // e.g. 5000
  autoCutLossAlert: boolean;
  profitLockAlert: boolean;
  monthlyDcaReminder: boolean;
}

export interface BursaState {
  holdings: StockHolding[];
  cashReserveCapital: number;
  cashDividendEarned: number;
  transactions: TransactionRecord[];
  dcaItems: DcaItem[];
  simulation: SimulationParams;
  settings: AppSettings;
  readNotificationIds: string[];
}
