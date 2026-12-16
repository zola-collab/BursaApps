import { useEffect, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CandlestickChart,
  CheckCircle2,
  LineChart,
  PieChart,
  Plus,
  Settings,
} from 'lucide-react';
import { NavTab } from './types/bursa';
import { useBursaStore } from './hooks/useBursaStore';
import { PortfolioView } from './components/PortfolioView';
import { DcaScheduleView } from './components/DcaScheduleView';
import { SimulationView } from './components/SimulationView';
import { SettingsView } from './components/SettingsView';
import { TransactionSheet } from './components/TransactionSheet';
import { NotificationsSheet } from './components/NotificationsSheet';
import { BrokerHubSheet } from './components/BrokerHubSheet';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof PieChart }[] = [
  { id: 'portfolio', label: 'Portfolio', icon: PieChart },
  { id: 'dca', label: 'DCA Schedule', icon: CalendarDays },
  { id: 'simulasi', label: 'Simulation', icon: LineChart },
  { id: 'tetapan', label: 'Settings', icon: Settings },
];

export default function App() {
  const {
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
  } = useBursaStore();

  const [activeTab, setActiveTab] = useState<NavTab>('portfolio');
  const [txSheetOpen, setTxSheetOpen] = useState(false);
  const [txInitialMode, setTxInitialMode] = useState<'beli' | 'jual'>('beli');
  const [txInitialCode, setTxInitialCode] = useState<string | undefined>(
    undefined
  );
  const [brokerHubOpen, setBrokerHubOpen] = useState(false);
  const [brokerHubTab, setBrokerHubTab] = useState<'csv' | 'portals'>('csv');
  const [notifOpen, setNotifOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(timer);
  }, [toastMsg]);

  const openTransactionSheet = (
    prefillCode?: string,
    prefillMode: 'beli' | 'jual' = 'beli'
  ) => {
    setTxInitialCode(prefillCode);
    setTxInitialMode(prefillMode);
    setTxSheetOpen(true);
  };

  const openBrokerHub = (tab: 'csv' | 'portals' = 'csv') => {
    setBrokerHubTab(tab);
    setBrokerHubOpen(true);
  };

  const handleRefreshPrices = async () => {
    const ok = await refreshMarketPrices();
    setToastMsg(
      ok
        ? 'Live Bursa Malaysia prices updated'
        : 'Showing latest cached market prices'
    );
  };

  const handleTransactionSubmit = (payload: {
    type: 'beli' | 'jual';
    stockName: string;
    stockCode: string;
    price: number;
    units: number;
    cutLossLimitPct: number;
  }) => {
    const res = recordTransaction(payload);
    if (res.ok) {
      const actionLabel = payload.type === 'beli' ? 'Buy' : 'Sell';
      setToastMsg(`${actionLabel} order for ${payload.stockName} saved to Portfolio`);
    }
    return res;
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      {/* TopAppBar: Clean 3-zone header on desktop, compact mobile bar */}
      <header className="sticky top-0 z-40 bg-surface-container border-b border-outline-variant/20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('portfolio')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
          >
            <div className="w-9 h-9 rounded-xl bg-primary-container/15 flex items-center justify-center text-primary">
              <CandlestickChart className="w-5 h-5" />
            </div>
            <span className="font-display text-xl font-extrabold tracking-tight text-on-surface">
              BursaTrack
            </span>
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-2 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    isActive
                      ? 'text-primary border-primary font-semibold'
                      : 'text-on-surface-variant border-transparent hover:text-on-surface'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Actions (Notifications + Desktop Primary CTA) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative w-10 h-10 rounded-xl flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface active:scale-95 transition-all duration-150"
            >
              <Bell className="w-5 h-5" />
              {metrics.unreadCount > 0 && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-secondary" />
              )}
            </button>

            <button
              type="button"
              onClick={() => openTransactionSheet(undefined, 'beli')}
              className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-semibold hover:bg-primary active:scale-95 transition-all duration-150 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Log Trade</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-28 md:pb-12">
        {activeTab === 'portfolio' && (
          <PortfolioView
            holdings={state.holdings}
            transactions={state.transactions}
            marketQuotes={marketQuotes}
            isRefreshingPrices={isRefreshingPrices}
            lastPricesUpdatedAt={lastPricesUpdatedAt}
            totalCapital={metrics.totalCapital}
            totalCurrentValue={metrics.totalCurrentValue}
            totalProfitRM={metrics.totalProfitRM}
            totalProfitPct={metrics.totalProfitPct}
            circuitBreakerFloor={metrics.circuitBreakerFloor}
            isCircuitBreakerTriggered={metrics.isCircuitBreakerTriggered}
            isCircuitBreakerNear={metrics.isCircuitBreakerNear}
            allocations={metrics.allocations}
            settings={state.settings}
            onRefreshPrices={handleRefreshPrices}
            onOpenTransaction={openTransactionSheet}
            onUpdateHoldingPrice={updateHoldingPrice}
            onOpenBrokerHub={openBrokerHub}
          />
        )}

        {activeTab === 'dca' && (
          <DcaScheduleView
            dcaItems={state.dcaItems}
            marketQuotes={marketQuotes}
            dcaTotalBudget={metrics.dcaTotalBudget}
            dcaInvested={metrics.dcaInvested}
            dcaProgressPct={metrics.dcaProgressPct}
            emergencyReserve={state.settings.emergencyReserve}
            onToggleItem={toggleDcaItem}
          />
        )}

        {activeTab === 'simulasi' && (
          <SimulationView
            simulation={state.simulation}
            onUpdate={updateSimulation}
            onReset={resetSimulation}
          />
        )}

        {activeTab === 'tetapan' && (
          <SettingsView
            settings={state.settings}
            transactions={state.transactions}
            onUpdateSettings={updateSettings}
            onResetAllData={resetAllData}
            onShowToast={setToastMsg}
            onOpenBrokerHub={openBrokerHub}
          />
        )}
      </main>

      {/* Floating Primary CTA Button (Mobile only on Portfolio screen) */}
      {activeTab === 'portfolio' && (
        <button
          type="button"
          onClick={() => openTransactionSheet(undefined, 'beli')}
          className="md:hidden fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-primary-container text-on-primary-container text-sm font-semibold shadow-lg active:scale-95 transition-all duration-150"
        >
          <Plus className="w-5 h-5" />
          <span>Log Trade</span>
        </button>
      )}

      {/* BottomNavBar (Mobile) */}
      <nav
        aria-label="Bottom navigation"
        className="md:hidden fixed bottom-0 left-0 w-full z-40 flex justify-around items-center px-2 h-16 pb-safe bg-surface-container border-t border-outline-variant/20"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center rounded-xl px-3 py-1.5 active:scale-95 transition-all duration-150 min-w-[64px] ${
                isActive
                  ? 'bg-primary-container/15 text-primary'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <Icon className="w-[22px] h-[22px]" />
              <span
                className={`text-[11px] mt-0.5 whitespace-nowrap ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Transaction Modal / Bottom Sheet */}
      <TransactionSheet
        isOpen={txSheetOpen}
        initialMode={txInitialMode}
        initialStockCode={txInitialCode}
        holdings={state.holdings}
        marketQuotes={marketQuotes}
        defaultCutLossPct={state.settings.defaultCutLossPct}
        onClose={() => setTxSheetOpen(false)}
        onSubmit={handleTransactionSubmit}
      />

      {/* Notifications Popover */}
      <NotificationsSheet
        isOpen={notifOpen}
        alerts={metrics.alerts}
        onClose={() => setNotifOpen(false)}
        onMarkAllRead={markAllNotificationsRead}
      />

      {/* Malaysian Broker Hub & CSV Importer */}
      <BrokerHubSheet
        isOpen={brokerHubOpen}
        initialTab={brokerHubTab}
        onClose={() => setBrokerHubOpen(false)}
        onImportTrades={importTransactions}
        onShowToast={setToastMsg}
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] bg-surface-container-highest text-on-surface px-4 py-2.5 rounded-xl border border-primary/40 shadow-lg flex items-center gap-2 whitespace-nowrap"
        >
          <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
          <span className="text-xs font-medium">{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
