import React, { useState } from 'react';
import { Bell, Download, RotateCcw, ShieldAlert } from 'lucide-react';
import { AppSettings, TransactionRecord } from '../types/bursa';
import { formatRMInteger } from '../utils/formatters';

interface SettingsViewProps {
  settings: AppSettings;
  transactions: TransactionRecord[];
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onResetAllData: () => void;
  onShowToast: (msg: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  transactions,
  onUpdateSettings,
  onResetAllData,
  onShowToast,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExportCsv = () => {
    const header = 'Tarikh,Jenis,Kaunter,Kod,Kategori,Harga (RM),Unit,Jumlah (RM)\n';
    const rows = transactions
      .map(
        (t) =>
          `"${t.timestamp}","${t.type.toUpperCase()}","${t.stockName}","${t.stockCode}","${t.category}",${t.price.toFixed(
            2
          )},${t.units},${t.totalValue.toFixed(2)}`
      )
      .join('\n');

    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bursatrack-transaksi.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast('Rekod transaksi dieksport ke CSV');
  };

  return (
    <div className="space-y-5">
      <div>
        <span className="text-[11px] font-medium text-primary uppercase tracking-wider">
          Konfigurasi Portfolio
        </span>
        <h1 className="font-display text-2xl font-bold text-on-surface mt-0.5">
          Tetapan &amp; Kawalan Risiko
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Risk & Cut-Loss Rules */}
        <section className="lg:col-span-7 bg-surface-container rounded-xl p-4 sm:p-5 border border-outline-variant/40 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary-container/15 text-primary flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-on-surface">
                Parameter Risiko &amp; Cut-Loss
              </h2>
              <p className="text-xs text-on-surface-variant">
                Menyelaraskan ambang amaran Circuit Breaker dan kunci untung
              </p>
            </div>
          </div>

          {/* Circuit Breaker Threshold */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="set-cb"
                className="text-sm text-on-surface-variant"
              >
                Had Circuit Breaker Portfolio
              </label>
              <span className="text-sm font-semibold text-tertiary tabular-nums">
                {settings.circuitBreakerPct}%
              </span>
            </div>
            <input
              id="set-cb"
              type="range"
              min="-30"
              max="-5"
              step="1"
              value={settings.circuitBreakerPct}
              onChange={(e) =>
                onUpdateSettings({ circuitBreakerPct: Number(e.target.value) })
              }
              className="w-full bursa-slider"
            />
            <div className="flex justify-between text-[11px] text-on-surface-variant/70 tabular-nums">
              <span>-30%</span>
              <span>-5%</span>
            </div>
          </div>

          {/* Default Cut-Loss */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="set-cl"
                className="text-sm text-on-surface-variant"
              >
                Had Cut-Loss Lalai (Kaunter Baharu)
              </label>
              <span className="text-sm font-semibold text-on-surface tabular-nums">
                {settings.defaultCutLossPct}%
              </span>
            </div>
            <input
              id="set-cl"
              type="range"
              min="-25"
              max="-5"
              step="1"
              value={settings.defaultCutLossPct}
              onChange={(e) =>
                onUpdateSettings({ defaultCutLossPct: Number(e.target.value) })
              }
              className="w-full bursa-slider"
            />
            <div className="flex justify-between text-[11px] text-on-surface-variant/70 tabular-nums">
              <span>-25%</span>
              <span>-5%</span>
            </div>
          </div>

          {/* Profit Lock Trigger */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="set-pl"
                className="text-sm text-on-surface-variant"
              >
                Sasaran Kunci Untung 50%
              </label>
              <span className="text-sm font-semibold text-primary tabular-nums">
                +{settings.profitLockTriggerPct}%
              </span>
            </div>
            <input
              id="set-pl"
              type="range"
              min="10"
              max="60"
              step="5"
              value={settings.profitLockTriggerPct}
              onChange={(e) =>
                onUpdateSettings({
                  profitLockTriggerPct: Number(e.target.value),
                })
              }
              className="w-full bursa-slider"
            />
            <div className="flex justify-between text-[11px] text-on-surface-variant/70 tabular-nums">
              <span>+10%</span>
              <span>+60%</span>
            </div>
          </div>

          {/* Emergency Reserve */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="set-res"
                className="text-sm text-on-surface-variant"
              >
                Sasaran Rizab Tunai Kecemasan
              </label>
              <span className="text-sm font-semibold text-secondary tabular-nums">
                {formatRMInteger(settings.emergencyReserve)}
              </span>
            </div>
            <input
              id="set-res"
              type="range"
              min="1000"
              max="20000"
              step="1000"
              value={settings.emergencyReserve}
              onChange={(e) =>
                onUpdateSettings({ emergencyReserve: Number(e.target.value) })
              }
              className="w-full bursa-slider"
            />
            <div className="flex justify-between text-[11px] text-on-surface-variant/70 tabular-nums">
              <span>RM 1k</span>
              <span>RM 20k</span>
            </div>
          </div>
        </section>

        {/* Notifications & Data Management */}
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-surface-container rounded-xl p-4 sm:p-5 border border-outline-variant/40 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-secondary/15 text-secondary flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <h2 className="font-display text-lg font-semibold text-on-surface">
                Keutamaan Notifikasi
              </h2>
            </div>

            <div className="space-y-3 divide-y divide-outline-variant/20">
              <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-on-surface">
                    Amaran Cut-Loss Automatik
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Notifikasi apabila harga menghampiri had susut
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.autoCutLossAlert}
                  onChange={(e) =>
                    onUpdateSettings({ autoCutLossAlert: e.target.checked })
                  }
                  className="w-5 h-5 rounded border-outline-variant bg-surface-container-lowest text-primary-container focus:ring-primary-container"
                />
              </label>

              <label className="flex items-center justify-between gap-3 pt-3 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-on-surface">
                    Notifikasi Kunci Untung 50%
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Peringatan apabila kaunter melepasi sasaran untung
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.profitLockAlert}
                  onChange={(e) =>
                    onUpdateSettings({ profitLockAlert: e.target.checked })
                  }
                  className="w-5 h-5 rounded border-outline-variant bg-surface-container-lowest text-primary-container focus:ring-primary-container"
                />
              </label>

              <label className="flex items-center justify-between gap-3 pt-3 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-on-surface">
                    Peringatan Bulanan DCA
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Papar baki kaunter Jadual DCA Q1 2027
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.monthlyDcaReminder}
                  onChange={(e) =>
                    onUpdateSettings({ monthlyDcaReminder: e.target.checked })
                  }
                  className="w-5 h-5 rounded border-outline-variant bg-surface-container-lowest text-primary-container focus:ring-primary-container"
                />
              </label>
            </div>
          </section>

          <section className="bg-surface-container rounded-xl p-4 sm:p-5 border border-outline-variant/40 space-y-3">
            <h2 className="font-display text-lg font-semibold text-on-surface">
              Pengurusan Data
            </h2>
            <p className="text-xs text-on-surface-variant">
              Data portfolio, jadual DCA, dan simulasi disimpan secara automatik dalam pelayar anda.
            </p>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleExportCsv}
                className="w-full py-2.5 px-4 rounded-xl bg-surface-container-high hover:bg-surface-bright text-on-surface text-sm font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4 text-primary" />
                Eksport Rekod Transaksi (CSV)
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full py-2.5 px-4 rounded-xl bg-error-container/25 hover:bg-error-container/40 text-tertiary text-sm font-medium flex items-center justify-center gap-2 transition-colors border border-tertiary-container/30"
                >
                  <RotateCcw className="w-4 h-4" />
                  Set Semula Data Demo
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-error-container/30 border border-tertiary-container/40 space-y-2">
                  <p className="text-xs text-on-error-container">
                    Sahkan set semula semua rekod ke tetapan asal BursaTrack?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetAllData();
                        setConfirmReset(false);
                        onShowToast('Data portfolio telah diset semula');
                      }}
                      className="flex-1 py-2 px-3 rounded-lg bg-error-container text-on-error-container text-xs font-semibold hover:opacity-90 transition-opacity"
                    >
                      Ya, Set Semula
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 py-2 px-3 rounded-lg bg-surface-container-high text-on-surface text-xs font-medium"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
