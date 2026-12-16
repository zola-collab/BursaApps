import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Info,
  Upload,
  X,
} from 'lucide-react';
import {
  MALAYSIAN_BROKERS,
  parseBrokerCsv,
  ParsedBrokerTrade,
  SAMPLE_BROKER_CSV,
} from '../data/brokers';
import { formatRM } from '../utils/formatters';

interface BrokerHubSheetProps {
  isOpen: boolean;
  initialTab?: 'csv' | 'portals';
  onClose: () => void;
  onImportTrades: (rows: ParsedBrokerTrade[]) => {
    importedCount: number;
    skippedCount: number;
  };
  onShowToast: (msg: string) => void;
}

export const BrokerHubSheet: React.FC<BrokerHubSheetProps> = ({
  isOpen,
  initialTab = 'csv',
  onClose,
  onImportTrades,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<'csv' | 'portals'>(initialTab);
  const [selectedBrokerId, setSelectedBrokerId] = useState<string>('mplus');
  const [csvText, setCsvText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  const parsed = useMemo(() => parseBrokerCsv(csvText), [csvText]);

  if (!isOpen) return null;

  const selectedBroker =
    MALAYSIAN_BROKERS.find((b) => b.id === selectedBrokerId) ||
    MALAYSIAN_BROKERS[0];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_BROKER_CSV], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bursatrack-sample-broker.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast('Sample broker CSV downloaded');
  };

  const handleConfirmImport = () => {
    if (parsed.trades.length === 0) return;
    const { importedCount, skippedCount } = onImportTrades(parsed.trades);
    if (importedCount > 0) {
      onShowToast(
        skippedCount > 0
          ? `Imported ${importedCount} trades (${skippedCount} skipped)`
          : `Imported ${importedCount} broker trades to Portfolio`
      );
      setCsvText('');
      onClose();
    } else {
      onShowToast('No trades could be imported (check held units for sells)');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-surface-container-lowest/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal / Bottom Sheet */}
      <section
        aria-labelledby="broker-hub-title"
        aria-modal="true"
        role="dialog"
        className="relative z-10 w-full max-w-md md:max-w-2xl bg-surface-container rounded-t-2xl md:rounded-2xl border-t md:border border-outline-variant/40 shadow-2xl flex flex-col max-h-[90dvh]"
      >
        <div className="flex justify-center pt-3 pb-1 md:hidden">
          <div className="w-10 h-1 rounded-full bg-outline-variant/60" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-outline-variant/25">
          <div>
            <h2
              id="broker-hub-title"
              className="font-display text-xl font-semibold text-on-surface"
            >
              Malaysian Brokers &amp; CSV Sync
            </h2>
            <p className="text-xs text-on-surface-variant">
              Import broker contract notes or open official Bursa portals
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

        {/* Segmented Tabs */}
        <div className="px-4 sm:px-5 pt-3">
          <div className="bg-surface-container-lowest p-1 rounded-xl grid grid-cols-2 gap-1 border border-outline-variant/30">
            <button
              type="button"
              onClick={() => setActiveTab('csv')}
              className={`py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'csv'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Import Broker CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('portals')}
              className={`py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'portals'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <ExternalLink className="w-4 h-4" />
              <span>Broker Portals ({MALAYSIAN_BROKERS.length})</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="px-4 sm:px-5 py-4 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'csv' ? (
            <>
              {/* Broker Selector + Tip */}
              <div className="bg-surface-container-low rounded-xl p-3.5 border border-outline-variant/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="broker-format-select"
                    className="text-xs font-medium text-on-surface-variant"
                  >
                    Source Platform
                  </label>
                  <button
                    type="button"
                    onClick={handleDownloadSample}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Sample CSV
                  </button>
                </div>

                <select
                  id="broker-format-select"
                  value={selectedBrokerId}
                  onChange={(e) => setSelectedBrokerId(e.target.value)}
                  className="w-full bg-surface-container-lowest text-on-surface text-sm rounded-lg border border-outline-variant/50 px-3 py-2 focus:outline-none focus:border-primary-container"
                >
                  {MALAYSIAN_BROKERS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} — {b.institution}
                    </option>
                  ))}
                </select>

                <p className="text-[11px] text-on-surface-variant flex items-start gap-1.5">
                  <Info className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                  <span>{selectedBroker.csvTip}</span>
                </p>
              </div>

              {/* Upload / Paste Controls */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-on-surface-variant">
                    Upload CSV File or Paste Trade Rows
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCsvText(SAMPLE_BROKER_CSV)}
                      className="px-2.5 py-1.5 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface text-xs font-medium transition-colors"
                    >
                      Load Sample
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-container/15 text-primary hover:bg-primary-container/25 text-xs font-semibold transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Choose CSV File
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.txt"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                <textarea
                  rows={4}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={`Date,Type,Stock,Code,Price,Units\n2026-12-15,BUY,Gamuda,5398,4.35,500`}
                  className="w-full bg-surface-container-lowest text-on-surface text-xs font-mono rounded-xl border border-outline-variant/50 p-3 focus:outline-none focus:border-primary-container"
                />
              </div>

              {/* Parse Errors */}
              {parsed.errors.length > 0 && (
                <div className="bg-error-container/30 border border-tertiary-container/40 rounded-xl p-3 space-y-1">
                  {parsed.errors.slice(0, 3).map((err, idx) => (
                    <p
                      key={idx}
                      className="text-xs text-error flex items-center gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{err}</span>
                    </p>
                  ))}
                </div>
              )}

              {/* Preview Table */}
              {parsed.trades.length > 0 && (
                <div className="bg-surface-container-low rounded-xl border border-outline-variant/30 overflow-hidden">
                  <div className="px-3.5 py-2 border-b border-outline-variant/25 flex items-center justify-between">
                    <span className="text-xs font-semibold text-on-surface">
                      Ready to Import
                    </span>
                    <span className="text-[11px] text-primary tabular-nums">
                      {parsed.trades.length} valid{' '}
                      {parsed.trades.length === 1 ? 'trade' : 'trades'}
                    </span>
                  </div>
                  <div className="divide-y divide-outline-variant/20 max-h-40 overflow-y-auto">
                    {parsed.trades.map((t, i) => (
                      <div
                        key={i}
                        className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs tabular-nums"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                              t.type === 'beli'
                                ? 'bg-primary-container/20 text-primary'
                                : 'bg-error-container/50 text-error'
                            }`}
                          >
                            {t.type === 'beli' ? 'BUY' : 'SELL'}
                          </span>
                          <span className="font-medium text-on-surface truncate">
                            {t.stockName} ({t.stockCode})
                          </span>
                        </div>
                        <span className="text-on-surface-variant shrink-0">
                          {t.units.toLocaleString('en-MY')} × {formatRM(t.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Confirm Import Button */}
              <div className="pt-1 pb-safe">
                <button
                  type="button"
                  disabled={parsed.trades.length === 0}
                  onClick={handleConfirmImport}
                  className="w-full py-3 rounded-xl bg-primary-container text-on-primary-container text-sm font-semibold hover:bg-primary transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {parsed.trades.length > 0
                      ? `Import ${parsed.trades.length} Trades to Portfolio`
                      : 'Paste or Upload CSV to Import'}
                  </span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="bg-surface-container-low rounded-xl p-3.5 border border-outline-variant/30 flex items-start gap-2.5 text-xs text-on-surface-variant">
                <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <p>
                  Malaysian licensed stockbrokers do not provide public retail OAuth/API auto-sync. Open your broker portal below to execute orders or download your CSV contract notes, then import them here.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pb-safe">
                {MALAYSIAN_BROKERS.map((broker) => (
                  <a
                    key={broker.id}
                    href={broker.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-surface-container-low hover:bg-surface-container-high rounded-xl p-3.5 border border-outline-variant/30 hover:border-primary/40 flex items-center justify-between gap-3 transition-colors group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-on-surface group-hover:text-primary transition-colors truncate">
                        {broker.name}
                      </p>
                      <p className="text-xs text-on-surface-variant truncate mt-0.5">
                        {broker.institution}
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-on-surface-variant group-hover:text-primary shrink-0" />
                  </a>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};
