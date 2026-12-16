import React, { useState } from 'react';
import { Check, Shield } from 'lucide-react';
import { DcaItem, DcaMonthKey, MarketQuote } from '../types/bursa';
import { STOCK_CATALOG } from '../data/initialData';
import { formatRM, formatRMInteger } from '../utils/formatters';

interface DcaScheduleViewProps {
  dcaItems: DcaItem[];
  marketQuotes: Record<string, MarketQuote>;
  dcaTotalBudget: number;
  dcaInvested: number;
  dcaProgressPct: number;
  emergencyReserve: number;
  onToggleItem: (itemId: string) => void;
}

const MONTH_TABS: { key: DcaMonthKey; label: string; title: string }[] = [
  { key: 'jan', label: 'Jan 2027 (RM15k)', title: 'Jan 2027' },
  { key: 'feb', label: 'Feb 2027 (RM15k)', title: 'Feb 2027' },
  { key: 'mac', label: 'Mar 2027 (RM15k)', title: 'Mar 2027' },
];

export const DcaScheduleView: React.FC<DcaScheduleViewProps> = ({
  dcaItems,
  marketQuotes,
  dcaTotalBudget,
  dcaInvested,
  dcaProgressPct,
  emergencyReserve,
  onToggleItem,
}) => {
  const [activeMonth, setActiveMonth] = useState<DcaMonthKey>('jan');

  const monthItems = dcaItems.filter((item) => item.month === activeMonth);
  const checkedCount = monthItems.filter((item) => item.checked).length;
  const activeTabMeta =
    MONTH_TABS.find((t) => t.key === activeMonth) || MONTH_TABS[0];

  return (
    <div className="space-y-5">
      {/* Page Title & Subtitle */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-medium text-primary uppercase tracking-wider">
            3-Month Execution Planner
          </span>
          <h1 className="font-display text-2xl font-bold text-on-surface mt-0.5">
            Q1 2027 DCA Schedule
          </h1>
        </div>
        <div className="text-right shrink-0">
          <span className="text-[11px] font-medium text-on-surface-variant">
            Quarter Status
          </span>
          <p className="text-sm font-semibold text-primary tabular-nums">
            {dcaProgressPct}% Complete
          </p>
        </div>
      </div>

      {/* Header Progress Card & Emergency Cash Badge */}
      <section className="bg-surface-container rounded-xl p-4 sm:p-5 border border-on-surface/10 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-on-surface-variant">
              Q1 2027 Capital Deployment
            </span>
            <span className="text-[11px] font-medium bg-primary-container/15 text-primary px-2.5 py-0.5 rounded-full tabular-nums">
              {dcaProgressPct}%
            </span>
          </div>

          <div className="flex items-baseline justify-between">
            <p className="font-display text-xl font-semibold text-on-surface tabular-nums">
              {formatRMInteger(dcaInvested)}{' '}
              <span className="text-sm font-normal text-on-surface-variant">
                / {formatRMInteger(dcaTotalBudget)} Invested
              </span>
            </p>
          </div>

          {/* Sleek Emerald Progress Bar */}
          <div className="w-full h-2.5 bg-surface-container-lowest rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-container rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, dcaProgressPct)}%` }}
            />
          </div>
        </div>

        {/* Separate Badge for Emergency Cash Reserve */}
        <div className="pt-3 border-t border-on-surface/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-secondary/15 flex items-center justify-center text-secondary">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-on-surface-variant">
                Emergency Cash Reserve
              </p>
              <p className="text-sm font-semibold text-on-surface tabular-nums">
                {formatRMInteger(emergencyReserve)}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-medium text-secondary bg-secondary/10 px-2.5 py-1 rounded-full">
            Protected
          </span>
        </div>
      </section>

      {/* Month Selector Tabs */}
      <section aria-label="Month selector">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {MONTH_TABS.map((tab) => {
            const isActive = activeMonth === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveMonth(tab.key)}
                className={`shrink-0 px-3.5 py-2.5 rounded-full text-xs font-medium transition-all duration-150 active:scale-95 whitespace-nowrap ${
                  isActive
                    ? 'bg-primary-container/15 text-primary border border-primary/30'
                    : 'bg-surface-container text-on-surface-variant border border-on-surface/10 hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Monthly Summary Strip */}
      <div className="flex items-center justify-between px-1">
        <h2 className="font-display text-lg font-semibold text-on-surface">
          {activeTabMeta.title} Checklist
        </h2>
        <span className="text-xs font-medium text-on-surface-variant tabular-nums">
          {checkedCount} / {monthItems.length} Stocks
        </span>
      </div>

      {/* Interactive Checklist Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {monthItems.map((item) => {
          const liveQuote = item.code ? marketQuotes[item.code] : undefined;
          const catalogMeta = item.code
            ? STOCK_CATALOG.find((c) => c.code === item.code)
            : undefined;
          const estUnits = liveQuote && liveQuote.price > 0
            ? Math.floor(item.targetAmount / liveQuote.price)
            : null;

          return (
            <div
              key={item.id}
              className={`bg-surface-container rounded-xl p-4 border transition-all duration-200 ${
                item.checked ? 'border-primary/25' : 'border-on-surface/10'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    aria-label={`Mark ${item.name}`}
                    aria-pressed={item.checked}
                    onClick={() => onToggleItem(item.id)}
                    className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 transition-all active:scale-90 ${
                      item.checked
                        ? 'bg-primary-container text-on-primary-fixed'
                        : 'border border-outline bg-surface-container-lowest text-transparent hover:border-primary/60'
                    }`}
                  >
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  </button>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-on-surface truncate">
                        {item.name}
                      </h3>
                      {item.code && (
                        <span className="text-[11px] font-medium text-on-surface-variant bg-surface-container-high px-1.5 py-0.5 rounded tabular-nums shrink-0">
                          {item.code}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                      Target:{' '}
                      <span className="text-on-surface font-medium">
                        {formatRMInteger(item.targetAmount)}
                      </span>
                      {liveQuote && (
                        <>
                          {' '}
                          · Current:{' '}
                          <span className="text-primary font-medium">
                            {formatRM(liveQuote.price)}
                          </span>
                          {estUnits !== null && (
                            <span className="text-on-surface-variant/80">
                              {' '}
                              (~{estUnits.toLocaleString('en-MY')} units)
                            </span>
                          )}
                        </>
                      )}
                    </p>
                    {catalogMeta && (
                      <p className="text-[11px] text-on-surface-variant tabular-nums mt-0.5">
                        Call:{' '}
                        <span className="text-primary font-semibold">
                          {catalogMeta.buyCall}
                        </span>{' '}
                        · TP:{' '}
                        <span className="text-on-surface font-medium">
                          {formatRM(catalogMeta.targetPrice)}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                {item.checked ? (
                  <button
                    type="button"
                    onClick={() => onToggleItem(item.id)}
                    className="shrink-0 text-[11px] font-medium text-primary bg-primary-container/15 px-2.5 py-1.5 rounded-full hover:bg-primary-container/25 transition-colors"
                  >
                    Bought
                  </button>
                ) : item.actionStyle === 'button' ? (
                  <button
                    type="button"
                    onClick={() => onToggleItem(item.id)}
                    className="shrink-0 bg-primary-container text-on-primary-fixed text-xs font-medium px-3 py-2 rounded-lg hover:bg-primary transition-all active:scale-95 whitespace-nowrap"
                  >
                    Mark Bought
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleItem(item.id)}
                    className="shrink-0 text-[11px] font-medium text-on-surface-variant bg-surface-container-high px-2.5 py-1.5 rounded-full hover:text-on-surface transition-colors"
                  >
                    Pending
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
