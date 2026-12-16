import React from 'react';
import { AlertTriangle, Bell, CheckCheck, Info, TrendingUp, X } from 'lucide-react';
import { NotificationItem } from '../hooks/useBursaStore';

interface NotificationsSheetProps {
  isOpen: boolean;
  alerts: NotificationItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
}

export const NotificationsSheet: React.FC<NotificationsSheetProps> = ({
  isOpen,
  alerts,
  onClose,
  onMarkAllRead,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end p-4 sm:p-6">
      <div
        className="fixed inset-0 bg-surface-container-lowest/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <section
        aria-label="Notifikasi Portfolio"
        className="relative z-10 w-full max-w-sm mt-12 bg-surface-container rounded-2xl border border-outline-variant/40 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-outline-variant/30">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-primary" />
            <h2 className="font-display text-base font-semibold text-on-surface">
              Notifikasi &amp; Amaran
            </h2>
          </div>
          <div className="flex items-center gap-1">
            {alerts.some((a) => !a.read) && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-primary hover:bg-primary-container/15 transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Tanda Dibaca
              </button>
            )}
            <button
              type="button"
              aria-label="Tutup notifikasi"
              onClick={onClose}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="max-h-[60dvh] overflow-y-auto divide-y divide-outline-variant/20">
          {alerts.length === 0 ? (
            <div className="p-6 text-center text-sm text-on-surface-variant">
              Tiada amaran aktif buat masa ini. Semua kaunter berada dalam julat selamat.
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-4 flex items-start gap-3 ${
                  alert.read ? 'opacity-65' : 'bg-surface-container-low/50'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    alert.severity === 'danger'
                      ? 'bg-error-container/50 text-error'
                      : alert.severity === 'success'
                      ? 'bg-primary-container/20 text-primary'
                      : 'bg-secondary/15 text-secondary'
                  }`}
                >
                  {alert.severity === 'danger' ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : alert.severity === 'success' ? (
                    <TrendingUp className="w-4 h-4" />
                  ) : (
                    <Info className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-on-surface">
                    {alert.title}
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                    {alert.detail}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
