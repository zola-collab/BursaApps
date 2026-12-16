import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  AppSettings,
  AssetCategory,
  BursaState,
  DcaItem,
  MarketQuote,
  SimulationParams,
  StockHolding,
  TransactionRecord,
} from '../types/bursa';
import {
  CATEGORY_COLORS,
  CATEGORY_ORDER,
  INITIAL_BURSA_STATE,
  INITIAL_MARKET_QUOTES,
  STOCK_CATALOG,
} from '../data/initialData';

const STORAGE_KEY = 'bursatrack_state_v2';

const CATEGORY_MIGRATION_MAP: Record<string, AssetCategory> = {
  'Teras DC & Utiliti': 'Core DC & Utilities',
  Semikonduktor: 'Semiconductors',
  'Penampan Dividen & Tunai': 'Dividend Buffer & Cash',
  'Satelit Digital': 'Digital Satellites',
};

const DCA_NAME_MIGRATION_MAP: Record<string, string> = {
  'Kaunter Dividen / REIT': 'Dividend / REIT Counter',
  'Keselamatan Siber': 'Cybersecurity',
};

function migrateCategory(cat: string): AssetCategory {
  return CATEGORY_MIGRATION_MAP[cat] || (cat as AssetCategory);
}

export interface NotificationItem {
  id: string;
  severity: 'danger' | 'success' | 'info';
  title: string;
  detail: string;
  read: boolean;
}

export interface AllocationSlice {
  category: AssetCategory;
  amount: number;
  pct: number;
  color: string;
}

function loadState(): BursaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_BURSA_STATE;
    const parsed = JSON.parse(raw) as Partial<BursaState>;
    const holdings = (parsed.holdings || INITIAL_BURSA_STATE.holdings).map(
      (h) => ({
        ...h,
        category: migrateCategory(h.category),
      })
    );
    const transactions = (
      parsed.transactions || INITIAL_BURSA_STATE.transactions
    ).map((t) => ({
      ...t,
      category: migrateCategory(t.category),
    }));
    const dcaItems = (parsed.dcaItems || INITIAL_BURSA_STATE.dcaItems).map(
      (d) => ({
        ...d,
        name: DCA_NAME_MIGRATION_MAP[d.name] || d.name,
      })
    );

    return {
      ...INITIAL_BURSA_STATE,
      ...parsed,
      holdings,
      transactions,
      dcaItems,
      settings: {
        ...INITIAL_BURSA_STATE.settings,
        ...(parsed.settings || {}),
      },
      simulation: {
        ...INITIAL_BURSA_STATE.simulation,
        ...(parsed.simulation || {}),
      },
    };
  } catch {
    return INITIAL_BURSA_STATE;
  }
}

export function useBursaStore() {
  const [state, setState] = useState<BursaState>(loadState);
  const [marketQuotes, setMarketQuotes] = useState<Record<string, MarketQuote>>(
    INITIAL_MARKET_QUOTES
  );
  const [isRefreshingPrices, setIsRefreshingPrices] = useState(false);
  const [lastPricesUpdatedAt, setLastPricesUpdatedAt] = useState<string | null>(
    null
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const refreshMarketPrices = useCallback(async (): Promise<boolean> => {
    setIsRefreshingPrices(true);
    try {
      const allCodes = Array.from(
        new Set([
          ...STOCK_CATALOG.map((c) => c.code),
          ...state.holdings.map((h) => h.code),
        ])
      ).filter((c) => /^\d{4}$/.test(c));

      const response = await fetch(
        `/api/bursa-prices?codes=${encodeURIComponent(allCodes.join(','))}`
      );
      if (!response.ok) return false;

      const data = (await response.json()) as {
        updatedAt?: string;
        prices?: Record<string, MarketQuote>;
      };

      if (!data.prices || Object.keys(data.prices).length === 0) {
        return false;
      }

      const incomingPrices = data.prices;
      setMarketQuotes((prev) => ({ ...prev, ...incomingPrices }));
      setLastPricesUpdatedAt(data.updatedAt || new Date().toISOString());

      setState((prev) => ({
        ...prev,
        holdings: prev.holdings.map((h) => {
          const live = incomingPrices[h.code];
          return live ? { ...h, currentPrice: live.price } : h;
        }),
      }));

      return true;
    } catch {
      return false;
    } finally {
      setIsRefreshingPrices(false);
    }
  }, [state.holdings]);

  // Fetch live Bursa Malaysia quotes on initial load
  useEffect(() => {
    void refreshMarketPrices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const metrics = useMemo(() => {
    const holdingsCapital = state.holdings.reduce(
      (sum, h) => sum + h.units * h.avgBuyPrice,
      0
    );
    const holdingsCurrent = state.holdings.reduce(
      (sum, h) => sum + h.units * h.currentPrice,
      0
    );

    const totalCapital = holdingsCapital + state.cashReserveCapital;
    const totalCurrentValue =
      holdingsCurrent + state.cashReserveCapital + state.cashDividendEarned;
    const totalProfitRM = totalCurrentValue - totalCapital;
    const totalProfitPct =
      totalCapital > 0 ? (totalProfitRM / totalCapital) * 100 : 0;

    const circuitBreakerFloor =
      totalCapital * (1 + state.settings.circuitBreakerPct / 100);
    const isCircuitBreakerTriggered = totalCurrentValue <= circuitBreakerFloor;
    const isCircuitBreakerNear =
      !isCircuitBreakerTriggered &&
      totalProfitPct <= state.settings.circuitBreakerPct + 3;

    // Allocation breakdown by capital
    const categoryTotals: Record<AssetCategory, number> = {
      'Core DC & Utilities': 0,
      Semiconductors: 0,
      'Dividend Buffer & Cash': state.cashReserveCapital,
      'Digital Satellites': 0,
    };

    for (const h of state.holdings) {
      const cat = migrateCategory(h.category);
      categoryTotals[cat] =
        (categoryTotals[cat] || 0) + h.units * h.avgBuyPrice;
    }

    const allocations: AllocationSlice[] = CATEGORY_ORDER.map((category) => {
      const amount = categoryTotals[category];
      const pct = totalCapital > 0 ? (amount / totalCapital) * 100 : 0;
      return {
        category,
        amount,
        pct,
        color: CATEGORY_COLORS[category],
      };
    });

    // DCA Q1 Progress
    const dcaTotalBudget = state.dcaItems.reduce(
      (sum, item) => sum + item.targetAmount,
      0
    );
    const dcaInvested = state.dcaItems
      .filter((item) => item.checked)
      .reduce((sum, item) => sum + item.targetAmount, 0);
    const dcaProgressPct =
      dcaTotalBudget > 0 ? Math.round((dcaInvested / dcaTotalBudget) * 100) : 0;

    // Notifications derived from live holdings & DCA status
    const alerts: NotificationItem[] = [];
    for (const h of state.holdings) {
      const gainPct =
        h.avgBuyPrice > 0
          ? ((h.currentPrice - h.avgBuyPrice) / h.avgBuyPrice) * 100
          : 0;
      const dist = gainPct - h.cutLossLimitPct;
      if (state.settings.autoCutLossAlert && dist <= 2.5) {
        const id = `alert-cl-${h.code}-${Math.round(gainPct * 10)}`;
        alerts.push({
          id,
          severity: 'danger',
          title:
            gainPct <= h.cutLossLimitPct
              ? `Cut-Loss Limit Reached: ${h.name} (${h.code})`
              : `Cut-Loss Alert: ${h.name} (${h.code})`,
          detail: `Performance is ${gainPct.toFixed(1)}% vs ${h.cutLossLimitPct}% limit. Review position promptly.`,
          read: state.readNotificationIds.includes(id),
        });
      }
      if (
        state.settings.profitLockAlert &&
        gainPct >= state.settings.profitLockTriggerPct
      ) {
        const id = `alert-pl-${h.code}`;
        alerts.push({
          id,
          severity: 'success',
          title: `Lock 50% Profit: ${h.name} (${h.code})`,
          detail: `Counter gained +${gainPct.toFixed(1)}%, exceeding the +${state.settings.profitLockTriggerPct}% target.`,
          read: state.readNotificationIds.includes(id),
        });
      }
    }

    if (state.settings.monthlyDcaReminder) {
      const janPending = state.dcaItems.filter(
        (d) => d.month === 'jan' && !d.checked
      ).length;
      if (janPending > 0) {
        const id = `alert-dca-jan-${janPending}`;
        alerts.push({
          id,
          severity: 'info',
          title: 'Jan 2027 DCA Schedule Active',
          detail: `${janPending} counters remaining for January DCA allocation.`,
          read: state.readNotificationIds.includes(id),
        });
      }
    }

    const unreadCount = alerts.filter((a) => !a.read).length;

    return {
      totalCapital,
      totalCurrentValue,
      totalProfitRM,
      totalProfitPct,
      circuitBreakerFloor,
      isCircuitBreakerTriggered,
      isCircuitBreakerNear,
      allocations,
      dcaTotalBudget,
      dcaInvested,
      dcaProgressPct,
      alerts,
      unreadCount,
    };
  }, [state]);

  const recordTransaction = useCallback(
    (payload: {
      type: 'beli' | 'jual';
      stockName: string;
      stockCode: string;
      category?: AssetCategory;
      price: number;
      units: number;
      cutLossLimitPct?: number;
    }): { ok: boolean; error?: string } => {
      const { type, stockName, stockCode, price, units } = payload;
      if (price <= 0 || units <= 0) {
        return {
          ok: false,
          error: 'Price and unit quantity must be greater than zero.',
        };
      }

      const catalogMatch = STOCK_CATALOG.find(
        (c) =>
          c.code === stockCode ||
          c.name.toLowerCase() === stockName.toLowerCase()
      );
      const category =
        payload.category || catalogMatch?.category || 'Core DC & Utilities';
      const cutLossLimitPct =
        payload.cutLossLimitPct ??
        catalogMatch?.defaultCutLossPct ??
        state.settings.defaultCutLossPct;

      const existing = state.holdings.find(
        (h) =>
          h.code === stockCode ||
          h.name.toLowerCase() === stockName.toLowerCase()
      );

      if (type === 'jual') {
        if (!existing || existing.units < units) {
          const available = existing ? existing.units : 0;
          return {
            ok: false,
            error: `Insufficient units held (available: ${available.toLocaleString('en-MY')} units).`,
          };
        }
      }

      const totalValue = price * units;
      const newTx: TransactionRecord = {
        id: `tx-${Date.now()}`,
        type,
        stockName,
        stockCode,
        category,
        price,
        units,
        totalValue,
        cutLossLimitPct,
        timestamp: new Date().toISOString(),
      };

      setState((prev) => {
        let nextHoldings = [...prev.holdings];
        let nextCashCapital = prev.cashReserveCapital;

        if (type === 'beli') {
          if (existing) {
            nextHoldings = nextHoldings.map((h) => {
              if (h.id !== existing.id) return h;
              const newTotalUnits = h.units + units;
              const newAvgBuy =
                (h.units * h.avgBuyPrice + units * price) / newTotalUnits;
              return {
                ...h,
                units: newTotalUnits,
                avgBuyPrice: Number(newAvgBuy.toFixed(4)),
                currentPrice: marketQuotes[h.code]?.price ?? price,
              };
            });
          } else {
            const created: StockHolding = {
              id: `${stockName.toLowerCase().replace(/\s+/g, '-')}-${stockCode || Date.now()}`,
              name: stockName,
              code: stockCode || '0000',
              category,
              units,
              avgBuyPrice: price,
              currentPrice: marketQuotes[stockCode]?.price ?? price,
              cutLossLimitPct,
            };
            nextHoldings.push(created);
          }
        } else if (existing) {
          const remaining = existing.units - units;
          if (remaining <= 0) {
            nextHoldings = nextHoldings.filter((h) => h.id !== existing.id);
          } else {
            nextHoldings = nextHoldings.map((h) =>
              h.id === existing.id
                ? {
                    ...h,
                    units: remaining,
                    currentPrice: marketQuotes[h.code]?.price ?? price,
                  }
                : h
            );
          }
          nextCashCapital += totalValue;
        }

        return {
          ...prev,
          holdings: nextHoldings,
          cashReserveCapital: nextCashCapital,
          transactions: [newTx, ...prev.transactions],
        };
      });

      return { ok: true };
    },
    [state.holdings, state.settings.defaultCutLossPct, marketQuotes]
  );

  const importTransactions = useCallback(
    (
      rows: Array<{
        type: 'beli' | 'jual';
        stockName: string;
        stockCode: string;
        price: number;
        units: number;
        timestamp?: string;
      }>
    ): { importedCount: number; skippedCount: number } => {
      if (rows.length === 0) {
        return { importedCount: 0, skippedCount: 0 };
      }

      let importedCount = 0;
      let skippedCount = 0;

      setState((prev) => {
        let nextHoldings = [...prev.holdings];
        let nextCashCapital = prev.cashReserveCapital;
        const newTxs: TransactionRecord[] = [];

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          if (row.price <= 0 || row.units <= 0) {
            skippedCount++;
            continue;
          }

          const catalogMatch = STOCK_CATALOG.find(
            (c) =>
              c.code === row.stockCode ||
              c.name.toLowerCase() === row.stockName.toLowerCase()
          );
          const category = catalogMatch?.category || 'Core DC & Utilities';
          const cutLossLimitPct =
            catalogMatch?.defaultCutLossPct ?? prev.settings.defaultCutLossPct;

          const existingIdx = nextHoldings.findIndex(
            (h) =>
              h.code === row.stockCode ||
              h.name.toLowerCase() === row.stockName.toLowerCase()
          );

          if (row.type === 'jual') {
            if (existingIdx === -1 || nextHoldings[existingIdx].units < row.units) {
              skippedCount++;
              continue;
            }
          }

          const totalValue = row.price * row.units;
          newTxs.push({
            id: `tx-csv-${Date.now()}-${i}`,
            type: row.type,
            stockName: row.stockName,
            stockCode: row.stockCode,
            category,
            price: row.price,
            units: row.units,
            totalValue,
            cutLossLimitPct,
            timestamp: row.timestamp || new Date().toISOString(),
          });

          if (row.type === 'beli') {
            if (existingIdx !== -1) {
              const existing = nextHoldings[existingIdx];
              const newTotalUnits = existing.units + row.units;
              const newAvgBuy =
                (existing.units * existing.avgBuyPrice + row.units * row.price) /
                newTotalUnits;
              nextHoldings[existingIdx] = {
                ...existing,
                units: newTotalUnits,
                avgBuyPrice: Number(newAvgBuy.toFixed(4)),
                currentPrice: marketQuotes[existing.code]?.price ?? row.price,
              };
            } else {
              nextHoldings.push({
                id: `${row.stockName.toLowerCase().replace(/\s+/g, '-')}-${row.stockCode || Date.now()}-${i}`,
                name: row.stockName,
                code: row.stockCode || '0000',
                category,
                units: row.units,
                avgBuyPrice: row.price,
                currentPrice: marketQuotes[row.stockCode]?.price ?? row.price,
                cutLossLimitPct,
              });
            }
          } else if (existingIdx !== -1) {
            const existing = nextHoldings[existingIdx];
            const remaining = existing.units - row.units;
            if (remaining <= 0) {
              nextHoldings = nextHoldings.filter((_, idx) => idx !== existingIdx);
            } else {
              nextHoldings[existingIdx] = {
                ...existing,
                units: remaining,
                currentPrice: marketQuotes[existing.code]?.price ?? row.price,
              };
            }
            nextCashCapital += totalValue;
          }

          importedCount++;
        }

        return {
          ...prev,
          holdings: nextHoldings,
          cashReserveCapital: nextCashCapital,
          transactions: [...newTxs.reverse(), ...prev.transactions],
        };
      });

      return { importedCount, skippedCount };
    },
    [marketQuotes]
  );

  const updateHoldingPrice = useCallback(
    (holdingId: string, newPrice: number, newCutLossLimitPct?: number) => {
      if (newPrice <= 0) return;
      setState((prev) => ({
        ...prev,
        holdings: prev.holdings.map((h) =>
          h.id === holdingId
            ? {
                ...h,
                currentPrice: newPrice,
                cutLossLimitPct:
                  newCutLossLimitPct !== undefined
                    ? newCutLossLimitPct
                    : h.cutLossLimitPct,
              }
            : h
        ),
      }));
    },
    []
  );

  const toggleDcaItem = useCallback((itemId: string) => {
    setState((prev) => ({
      ...prev,
      dcaItems: prev.dcaItems.map((item: DcaItem) =>
        item.id === itemId ? { ...item, checked: !item.checked } : item
      ),
    }));
  }, []);

  const updateSimulation = useCallback(
    (partial: Partial<SimulationParams>) => {
      setState((prev) => ({
        ...prev,
        simulation: { ...prev.simulation, ...partial },
      }));
    },
    []
  );

  const resetSimulation = useCallback(() => {
    setState((prev) => ({
      ...prev,
      simulation: INITIAL_BURSA_STATE.simulation,
    }));
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      readNotificationIds: Array.from(
        new Set([
          ...prev.readNotificationIds,
          ...metrics.alerts.map((a) => a.id),
        ])
      ),
    }));
  }, [metrics.alerts]);

  const resetAllData = useCallback(() => {
    setState(INITIAL_BURSA_STATE);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return {
    state,
    metrics,
    marketQuotes,
    isRefreshingPrices,
    lastPricesUpdatedAt,
    refreshMarketPrices,
    recordTransaction,
    importTransactions,
    updateHoldingPrice,
    toggleDcaItem,
    updateSimulation,
    resetSimulation,
    updateSettings,
    markAllNotificationsRead,
    resetAllData,
  };
}
