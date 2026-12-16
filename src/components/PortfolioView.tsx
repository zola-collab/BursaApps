import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Pencil,
  Plus,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  AppSettings,
  StockHolding,
  TransactionRecord,
} from '../types/bursa';
import { AllocationSlice } from '../hooks/useBursaStore';
import {
  formatDateShort,
  formatPct,
  formatRM,
  formatRMCompact,
  formatRMInteger,
} from '../utils/formatters';

interface PortfolioViewProps {
  holdings: StockHolding[];
  transactions: TransactionRecord[];
  totalCapital: number;
  totalCurrentValue: number;
  totalProfitRM: number;
  totalProfitPct: number;
  circuitBreakerFloor: number;
  isCircuitBreakerTriggered: boolean;
  isCircuitBreakerNear: boolean;
  allocations: AllocationSlice[];
  settings: AppSettings;
  onOpenTransaction: (prefillCode?: string, prefillMode?: 'beli' | 'jual') => void;
  onUpdateHoldingPrice: (holdingId: string, newPrice: number, newCutLoss?: number) => void;
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  holdings,
  transactions,
  totalCapital,
  totalCurrentValue,
  totalProfitRM,
  totalProfitPct,
  circuitBreakerFloor,
  isCircuitBreakerTriggered,
  isCircuitBreakerNear,
  allocations,
  settings,
  onOpenTransaction,
  onUpdateHoldingPrice,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState<string>('');
  const [draftCutLoss, setDraftCutLoss] = useState<string>('');

  const isPositiveTotal = totalProfitRM >= 0;

  // Build conic-gradient string dynamically from allocations
  const gradientStops = React.useMemo(() => {
    let cursor = 0;
    const parts: string[] = [];
    for (const slice of allocations) {
      const start = cursor;
      const end = cursor + slice.pct;
      parts.push(`${slice.color} ${start.toFixed(2)}% ${end.toFixed(2)}%`);
      cursor = end;
    }
    return `conic-gradient(${parts.join(', ')})`;
  }, [allocations]);

  const startEdit = (h: StockHolding) => {
    setEditingId(h.id);
    setDraftPrice(h.currentPrice.toFixed(2));
    setDraftCutLoss(String(h.cutLossLimitPct));
  };

  const saveEdit = (h: StockHolding) => {
    const parsedPrice = parseFloat(draftPrice);
    const parsedCutLoss = parseFloat(draftCutLoss);
    if (!Number.isNaN(parsedPrice) && parsedPrice > 0) {
      onUpdateHoldingPrice(
        h.id,
        parsedPrice,
        !Number.isNaN(parsedCutLoss) && parsedCutLoss < 0
          ? parsedCutLoss
          : h.cutLossLimitPct
      );
    }
    setEditingId(null);
  };

  return (
    <div className="space-y-5">
      {/* Top Grid on Desktop: Summary Card + Asset Allocation side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Top Summary Card */}
        <section className="lg:col-span-7 bg-surface-container rounded-xl p-4 sm:p-5 border border-outline-variant/40 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium tracking-[0.03em] text-on-surface-variant">
                  Nilai Semasa Portfolio
                </p>
                <h1 className="font-display text-[32px] leading-[40px] tracking-[-0.02em] font-bold text-on-surface tabular-nums mt-0.5">
                  {formatRM(totalCurrentValue)}
                </h1>
              </div>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium tracking-[0.02em] tabular-nums shrink-0 ${
                  isPositiveTotal
                    ? 'bg-primary-container/15 text-primary'
                    : 'bg-error-container/60 text-error'
                }`}
              >
                {isPositiveTotal ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {formatPct(totalProfitPct)} ({isPositiveTotal ? '+' : '-'}
                {formatRMInteger(Math.abs(totalProfitRM))})
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-outline-variant/30">
              <div>
                <p className="text-[11px] font-medium tracking-[0.03em] text-on-surface-variant">
                  Modal Keseluruhan
                </p>
                <p className="font-display text-lg font-semibold text-on-surface tabular-nums mt-0.5">
                  {formatRM(totalCapital)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-medium tracking-[0.03em] text-on-surface-variant">
                  Status Pasaran
                </p>
                <p className="text-sm font-semibold text-primary mt-0.5">
                  Bursa Malaysia · Dibuka
                </p>
              </div>
            </div>
          </div>

          {/* Risk Status Badge (Circuit Breaker) */}
          <div
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border ${
              isCircuitBreakerTriggered
                ? 'bg-error-container/35 border-tertiary-container/50 text-error'
                : isCircuitBreakerNear
                ? 'bg-secondary/10 border-secondary/35 text-secondary'
                : 'bg-primary-container/10 border-primary/25 text-primary'
            }`}
          >
            {isCircuitBreakerTriggered || isCircuitBreakerNear ? (
              <AlertTriangle className="w-5 h-5 shrink-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 shrink-0" />
            )}
            <p className="text-xs font-medium tracking-[0.02em] tabular-nums">
              {isCircuitBreakerTriggered
                ? `Circuit Breaker: Aktif (Susut melepasi ${settings.circuitBreakerPct}% / ${formatRMInteger(circuitBreakerFloor)})`
                : isCircuitBreakerNear
                ? `Circuit Breaker: Berjaga-jaga (Had Susut ${settings.circuitBreakerPct}% / ${formatRMInteger(circuitBreakerFloor)})`
                : `Circuit Breaker: Selamat (Had Susut ${settings.circuitBreakerPct}% / ${formatRMInteger(circuitBreakerFloor)})`}
            </p>
          </div>
        </section>

        {/* Allocation Donut Chart */}
        <section className="lg:col-span-5 bg-surface-container rounded-xl p-4 sm:p-5 border border-outline-variant/40 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-on-surface">
              Peruntukan Aset
            </h2>
            <span className="text-[11px] font-medium tracking-[0.03em] text-on-surface-variant tabular-nums">
              {allocations.length} Kategori
            </span>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5">
            {/* Donut Chart */}
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <div
                className="w-full h-full rounded-full transition-all duration-300"
                style={{ background: gradientStops }}
                aria-label="Carta pai peruntukan aset"
              />
              <div className="absolute w-24 h-24 rounded-full bg-surface-container flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-medium text-on-surface-variant">
                  Modal
                </span>
                <span className="text-sm font-semibold text-on-surface tabular-nums">
                  {formatRMCompact(totalCapital)}
                </span>
              </div>
            </div>

            {/* Legend */}
            <div className="w-full space-y-2.5">
              {allocations.map((slice) => (
                <div
                  key={slice.category}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="text-sm text-on-surface truncate">
                      {slice.category}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-on-surface-variant tabular-nums shrink-0">
                    {Math.round(slice.pct)}% ({formatRMCompact(slice.amount)})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Stock Watchlist & Holdings Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-lg font-semibold text-on-surface">
            Pegangan &amp; Pantauan Cut-Loss
          </h2>
          <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
            {holdings.length} Kaunter
          </span>
        </div>

        {holdings.length === 0 ? (
          <div className="bg-surface-container rounded-xl p-8 border border-outline-variant/40 text-center space-y-3">
            <p className="text-sm text-on-surface-variant">
              Tiada pegangan saham direkodkan buat masa ini.
            </p>
            <button
              type="button"
              onClick={() => onOpenTransaction(undefined, 'beli')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-container text-on-primary-container text-sm font-semibold hover:bg-primary transition-colors"
            >
              <Plus className="w-4 h-4" />
              Rekod Belian Pertama
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {holdings.map((h) => {
              const gainPct =
                h.avgBuyPrice > 0
                  ? ((h.currentPrice - h.avgBuyPrice) / h.avgBuyPrice) * 100
                  : 0;
              const bufferPct = gainPct - h.cutLossLimitPct;

              const isProfitLock = gainPct >= settings.profitLockTriggerPct;
              const isCutLossBreached = gainPct <= h.cutLossLimitPct;
              const isCutLossWarning = !isCutLossBreached && bufferPct <= 2.5;

              let cardBorder = 'border-outline-variant/40';
              if (isCutLossBreached || isCutLossWarning) {
                cardBorder = 'border-tertiary-container/50';
              } else if (isProfitLock) {
                cardBorder = 'border-primary/40';
              }

              // Progress bar fill & color matching Stitch visual
              let barWidth = 70;
              let barColor = 'bg-primary-container';
              if (isProfitLock) {
                barWidth = 100;
                barColor = 'bg-primary';
              } else if (isCutLossBreached) {
                barWidth = 100;
                barColor = 'bg-tertiary-container';
              } else if (isCutLossWarning) {
                barWidth = Math.min(98, Math.max(85, 100 - bufferPct * 8));
                barColor = 'bg-tertiary-container';
              } else {
                barWidth = Math.min(92, Math.max(45, 50 + bufferPct * 1.65));
                barColor = 'bg-primary-container';
              }

              const isEditing = editingId === h.id;

              return (
                <article
                  key={h.id}
                  className={`bg-surface-container rounded-xl p-4 border ${cardBorder} space-y-3 transition-colors`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-lg font-semibold text-on-surface truncate">
                          {h.name}
                        </h3>
                        <span className="px-2 py-0.5 rounded bg-surface-container-high text-[11px] font-medium text-on-surface-variant tabular-nums shrink-0">
                          {h.code}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant tabular-nums mt-0.5">
                        Beli: {formatRM(h.avgBuyPrice)} · Semasa:{' '}
                        <span className="text-on-surface font-medium">
                          {formatRM(h.currentPrice)}
                        </span>{' '}
                        · {h.units.toLocaleString('en-MY')} unit
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      {isProfitLock ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container text-[11px] font-semibold">
                          KUNCI UNTUNG 50%
                        </span>
                      ) : isCutLossBreached ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-error-container text-on-error-container text-[11px] font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          LAKSANA CUT-LOSS
                        </span>
                      ) : isCutLossWarning ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-error-container/60 text-error text-[11px] font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          AMARAN CUT-LOSS
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-primary-container/15 text-primary text-[11px] font-medium">
                          PEGANG
                        </span>
                      )}

                      <p
                        className={`text-sm font-semibold tabular-nums mt-1 ${
                          gainPct >= 0 ? 'text-primary' : 'text-tertiary-container'
                        }`}
                      >
                        {formatPct(gainPct)}
                      </p>
                    </div>
                  </div>

                  {/* Cut-Loss Gauge */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-medium">
                      <span className="text-on-surface-variant">
                        Had Cut-Loss:{' '}
                        <span
                          className={`tabular-nums ${
                            isCutLossBreached || isCutLossWarning
                              ? 'text-tertiary-container'
                              : 'text-on-surface'
                          }`}
                        >
                          {h.cutLossLimitPct}%
                        </span>
                      </span>

                      {isProfitLock ? (
                        <span className="text-primary tabular-nums">
                          Untung Terkunci (+{bufferPct.toFixed(1)}% penampan)
                        </span>
                      ) : isCutLossBreached ? (
                        <span className="text-error tabular-nums">
                          Melepasi Had ({bufferPct.toFixed(1)}%)
                        </span>
                      ) : isCutLossWarning ? (
                        <span className="text-secondary tabular-nums">
                          Hampir Had (-{bufferPct.toFixed(1)}% lagi)
                        </span>
                      ) : (
                        <span className="text-primary tabular-nums">
                          Jarak Selamat (+{bufferPct.toFixed(1)}%)
                        </span>
                      )}
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                      <div
                        className={`h-full ${barColor} rounded-full transition-all duration-300`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>

                  {/* Quick Inline Actions */}
                  {isEditing ? (
                    <div className="pt-2 border-t border-outline-variant/25 flex flex-wrap items-end gap-2">
                      <div className="flex-1 min-w-[110px]">
                        <label className="block text-[11px] text-on-surface-variant mb-1">
                          Harga Semasa (RM)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={draftPrice}
                          onChange={(e) => setDraftPrice(e.target.value)}
                          className="w-full bg-surface-container-lowest text-on-surface text-xs tabular-nums rounded-lg border border-outline-variant/60 px-2.5 py-1.5 focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div className="w-24">
                        <label className="block text-[11px] text-on-surface-variant mb-1">
                          Cut-Loss (%)
                        </label>
                        <input
                          type="number"
                          step="1"
                          max="-1"
                          min="-50"
                          value={draftCutLoss}
                          onChange={(e) => setDraftCutLoss(e.target.value)}
                          className="w-full bg-surface-container-lowest text-on-surface text-xs tabular-nums rounded-lg border border-outline-variant/60 px-2.5 py-1.5 focus:outline-none focus:border-primary-container"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => saveEdit(h)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold hover:bg-primary transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Simpan
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-surface-container-high text-on-surface-variant text-xs hover:text-on-surface transition-colors"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => startEdit(h)}
                        className="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-on-surface py-1 px-1.5 -ml-1.5 rounded-md hover:bg-surface-container-high transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Semak / Ubah Harga</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenTransaction(h.code, 'beli')}
                          className="px-2.5 py-1 rounded-md bg-primary-container/15 text-primary font-medium hover:bg-primary-container/25 transition-colors"
                        >
                          + Beli
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenTransaction(h.code, 'jual')}
                          className="px-2.5 py-1 rounded-md bg-surface-container-high text-on-surface-variant font-medium hover:text-on-surface transition-colors"
                        >
                          Jual
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Transactions Ledger */}
      <section className="bg-surface-container rounded-xl p-4 border border-outline-variant/40 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-on-surface">
            Sejarah Transaksi Terkini
          </h2>
          <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
            {transactions.length} Rekod
          </span>
        </div>

        <div className="divide-y divide-outline-variant/20">
          {transactions.slice(0, 6).map((tx) => (
            <div
              key={tx.id}
              className="py-2.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    tx.type === 'beli'
                      ? 'bg-primary-container/15 text-primary'
                      : 'bg-error-container/40 text-tertiary'
                  }`}
                >
                  {tx.type === 'beli' ? (
                    <ArrowDownRight className="w-4 h-4" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-on-surface truncate">
                    {tx.type === 'beli' ? 'Beli' : 'Jual'} {tx.stockName}{' '}
                    <span className="text-xs text-on-surface-variant tabular-nums">
                      ({tx.stockCode})
                    </span>
                  </p>
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    {tx.units.toLocaleString('en-MY')} unit @ {formatRM(tx.price)} ·{' '}
                    {formatDateShort(tx.timestamp)}
                  </p>
                </div>
              </div>
              <p
                className={`text-sm font-semibold tabular-nums shrink-0 ${
                  tx.type === 'beli' ? 'text-on-surface' : 'text-secondary'
                }`}
              >
                {formatRM(tx.totalValue)}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
