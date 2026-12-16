import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  MinusCircle,
  PlusCircle,
  Shield,
  X,
} from 'lucide-react';
import { STOCK_CATALOG } from '../data/initialData';
import { MarketQuote, StockHolding } from '../types/bursa';
import { formatRM } from '../utils/formatters';

interface TransactionSheetProps {
  isOpen: boolean;
  initialMode?: 'beli' | 'jual';
  initialStockCode?: string;
  holdings: StockHolding[];
  marketQuotes: Record<string, MarketQuote>;
  defaultCutLossPct: number;
  onClose: () => void;
  onSubmit: (payload: {
    type: 'beli' | 'jual';
    stockName: string;
    stockCode: string;
    price: number;
    units: number;
    cutLossLimitPct: number;
  }) => { ok: boolean; error?: string };
}

export const TransactionSheet: React.FC<TransactionSheetProps> = ({
  isOpen,
  initialMode = 'beli',
  initialStockCode,
  holdings,
  marketQuotes,
  defaultCutLossPct,
  onClose,
  onSubmit,
}) => {
  const [mode, setMode] = useState<'beli' | 'jual'>(initialMode);
  const [selectedCode, setSelectedCode] = useState<string>(
    initialStockCode || '5398'
  );
  const [priceStr, setPriceStr] = useState<string>('4.35');
  const [unitsStr, setUnitsStr] = useState<string>('1000');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stockOptions = useMemo(() => {
    const map = new Map<
      string,
      { name: string; code: string; price: number; cutLossPct: number }
    >();
    for (const item of STOCK_CATALOG) {
      map.set(item.code, {
        name: item.name,
        code: item.code,
        price: marketQuotes[item.code]?.price ?? item.defaultPrice,
        cutLossPct: item.defaultCutLossPct,
      });
    }
    for (const h of holdings) {
      map.set(h.code, {
        name: h.name,
        code: h.code,
        price: marketQuotes[h.code]?.price ?? h.currentPrice,
        cutLossPct: h.cutLossLimitPct,
      });
    }
    return Array.from(map.values());
  }, [holdings, marketQuotes]);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    const targetCode = initialStockCode || '5398';
    setSelectedCode(targetCode);
    const match = stockOptions.find((s) => s.code === targetCode);
    if (match) {
      setPriceStr(String(match.price));
    }
    setUnitsStr(initialMode === 'jual' ? '100' : '1000');
    setErrorMsg(null);
  }, [isOpen, initialMode, initialStockCode, stockOptions]);

  if (!isOpen) return null;

  const selectedStock =
    stockOptions.find((s) => s.code === selectedCode) || stockOptions[0];
  const currentHolding = holdings.find((h) => h.code === selectedCode);
  const catalogMeta = STOCK_CATALOG.find((c) => c.code === selectedCode);

  const price = parseFloat(priceStr) || 0;
  const units = parseInt(unitsStr, 10) || 0;
  const totalValue = price * units;
  const cutLossPct = selectedStock?.cutLossPct ?? defaultCutLossPct;
  const cutLossPrice = price * (1 + cutLossPct / 100);

  const handleStockChange = (newCode: string) => {
    setSelectedCode(newCode);
    setErrorMsg(null);
    const match = stockOptions.find((s) => s.code === newCode);
    if (match) {
      setPriceStr(String(match.price));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!selectedStock) return;

    const res = onSubmit({
      type: mode,
      stockName: selectedStock.name,
      stockCode: selectedStock.code,
      price,
      units,
      cutLossLimitPct: cutLossPct,
    });

    if (!res.ok) {
      setErrorMsg(res.error || 'Please check your transaction input.');
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-surface-container-lowest/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Bottom Sheet / Desktop Modal */}
      <section
        aria-labelledby="sheet-title"
        aria-modal="true"
        role="dialog"
        className="relative z-10 w-full max-w-md md:max-w-lg bg-surface-container rounded-t-2xl md:rounded-2xl border-t md:border border-outline-variant/40 shadow-2xl flex flex-col max-h-[90dvh]"
      >
        {/* Drag Handle (mobile) */}
        <div className="flex justify-center pt-3 pb-1 md:hidden">
          <div className="w-10 h-1 rounded-full bg-outline-variant/60" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-outline-variant/25">
          <div>
            <h2
              id="sheet-title"
              className="font-display text-xl font-semibold text-on-surface"
            >
              Log Buy / Sell Trade
            </h2>
            <p className="text-xs text-on-surface-variant">
              Bursa Malaysia · Main Market
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface-variant hover:text-on-surface flex items-center justify-center transition-colors active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="px-4 sm:px-5 pb-5 pt-4 space-y-4 overflow-y-auto flex-1"
        >
          {/* Segmented Toggle: Buy / Sell */}
          <div className="bg-surface-container-lowest p-1 rounded-xl grid grid-cols-2 gap-1 border border-outline-variant/30">
            <button
              type="button"
              onClick={() => {
                setMode('beli');
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 flex items-center justify-center gap-1.5 active:scale-95 ${
                mode === 'beli'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>Buy</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('jual');
                setErrorMsg(null);
              }}
              className={`py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 flex items-center justify-center gap-1.5 active:scale-95 ${
                mode === 'jual'
                  ? 'bg-error-container text-on-error-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <MinusCircle className="w-4 h-4" />
              <span>Sell</span>
            </button>
          </div>

          {/* Dropdown: Stock Counter */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="stock-select"
                className="block text-xs font-medium text-on-surface-variant"
              >
                Stock Counter
              </label>
              {currentHolding && (
                <span className="text-[11px] text-primary tabular-nums">
                  Held: {currentHolding.units.toLocaleString('en-MY')} units
                </span>
              )}
            </div>

            <div className="relative">
              <select
                id="stock-select"
                value={selectedCode}
                onChange={(e) => handleStockChange(e.target.value)}
                className="w-full appearance-none bg-surface-container-lowest text-on-surface text-base rounded-xl border border-outline-variant/60 px-3.5 py-3 pr-10 focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors"
              >
                {stockOptions.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code}) — {formatRM(s.price)}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-5 h-5 absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" />
            </div>

            {catalogMeta && (
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant px-1 pt-0.5 tabular-nums">
                <span>
                  Analyst Call:{' '}
                  <span className="text-primary font-semibold">
                    {catalogMeta.buyCall}
                  </span>
                </span>
                <span>
                  Target Price:{' '}
                  <span className="text-on-surface font-medium">
                    {formatRM(catalogMeta.targetPrice)}
                  </span>{' '}
                  {selectedStock && selectedStock.price > 0 && (
                    <span className="text-primary">
                      (
                      {((catalogMeta.targetPrice - selectedStock.price) /
                        selectedStock.price) *
                        100 >=
                      0
                        ? '+'
                        : ''}
                      {(
                        ((catalogMeta.targetPrice - selectedStock.price) /
                          selectedStock.price) *
                        100
                      ).toFixed(1)}
                      %)
                    </span>
                  )}
                </span>
              </div>
            )}
          </div>

          {/* Two-Column Numeric Inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="price-input"
                className="block text-xs font-medium text-on-surface-variant"
              >
                Unit Price (RM)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-on-surface-variant">
                  RM
                </span>
                <input
                  id="price-input"
                  type="number"
                  min="0.005"
                  step="0.005"
                  value={priceStr}
                  onChange={(e) => setPriceStr(e.target.value)}
                  className="w-full bg-surface-container-lowest text-on-surface font-display text-lg font-semibold tabular-nums rounded-xl border border-outline-variant/60 pl-10 pr-3 py-3 focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="units-input"
                className="block text-xs font-medium text-on-surface-variant"
              >
                Total Units
              </label>
              <input
                id="units-input"
                type="number"
                min="1"
                step="100"
                value={unitsStr}
                onChange={(e) => setUnitsStr(e.target.value)}
                className="w-full bg-surface-container-lowest text-on-surface font-display text-lg font-semibold tabular-nums rounded-xl border border-outline-variant/60 px-3.5 py-3 focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-colors"
              />
            </div>
          </div>

          {/* Auto-Calculated Total Value (RM) */}
          <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/30 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-on-surface-variant">
                Total Value (RM)
              </p>
              <p className="text-xs text-on-surface-variant/80">
                Excludes brokerage fees
              </p>
            </div>
            <p className="font-display text-2xl font-bold text-on-surface tabular-nums">
              {formatRM(totalValue)}
            </p>
          </div>

          {/* Auto-Preview Card: Cut-Loss Trigger Price */}
          {mode === 'beli' && (
            <div className="bg-error-container/20 rounded-xl p-4 border border-tertiary-container/30 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-error-container/40 text-tertiary flex items-center justify-center shrink-0 mt-0.5">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-tertiary">
                    Cut-Loss Limit ({cutLossPct}%)
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Automatic alert if price drops to this level
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-display text-lg font-semibold text-tertiary tabular-nums">
                  {formatRM(cutLossPrice)}
                </p>
              </div>
            </div>
          )}

          {/* Error Feedback */}
          {errorMsg && (
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-error-container/50 border border-tertiary-container/40 text-error text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Primary Action Button */}
          <div className="pt-1 pb-safe">
            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-primary-container text-on-primary-container text-sm font-semibold hover:bg-primary transition-all duration-150 active:scale-[0.98] flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Save to Portfolio</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
