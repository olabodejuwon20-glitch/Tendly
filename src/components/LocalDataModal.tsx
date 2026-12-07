import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  FileDown,
  RotateCcw,
  Share,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import type { LocalDbStats } from '../lib/localDb';
import { TendlyAppIcon } from './TendlyLogo';

interface LocalDataModalProps {
  isOpen: boolean;
  stats: LocalDbStats;
  canPromptInstall: boolean;
  isIosInstallable: boolean;
  isInstalled: boolean;
  onPromptInstall: () => void;
  onExportData: () => string;
  onClearHistory: () => void;
  onResetAllData: () => void;
  onClose: () => void;
}

export const LocalDataModal: React.FC<LocalDataModalProps> = ({
  isOpen,
  stats,
  canPromptInstall,
  isIosInstallable,
  isInstalled,
  onPromptInstall,
  onExportData,
  onClearHistory,
  onResetAllData,
  onClose,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setStatusMsg(null);
    setConfirmReset(false);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleExport = () => {
    const json = onExportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tendly-local-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMsg('Local database snapshot exported (.json).');
  };

  const handleClearHistoryClick = () => {
    onClearHistory();
    setConfirmReset(false);
    setStatusMsg('Scan & chat history cleared. Child profiles preserved.');
  };

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetAllData();
    setConfirmReset(false);
    setStatusMsg('Local storage database reset to fresh defaults.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-900/40 backdrop-blur-[2px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="local-db-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up max-h-[88dvh] w-full max-w-[430px] overflow-y-auto overscroll-contain rounded-t-[28px] bg-white p-5 pb-safe shadow-2xl sm:rounded-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-tendly-line sm:hidden" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TendlyAppIcon className="h-10 w-10 shrink-0 rounded-xl shadow-sm" />
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-tendly-forest">
                Tendly · Local Testing Mode
              </span>
              <h2 id="local-db-modal-title" className="font-heading text-xl font-extrabold text-tendly-ink">
                Local Database
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close local database settings"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-tendly-canvas text-tendly-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Local Storage Database Info */}
        <div className="mt-4 rounded-[22px] border border-tendly-green/20 bg-tendly-mint-soft p-4">
          <div className="flex items-start gap-2.5">
            <Database className="mt-0.5 h-5 w-5 shrink-0 text-tendly-forest" />
            <div className="text-xs text-tendly-subink">
              <div className="font-bold text-tendly-forest">On-Device Storage · No Login Required</div>
              <p className="mt-0.5 leading-relaxed">
                Child profiles, scan logs, and Tendly AI chat history are stored locally on this browser so you
                can test freely without authentication or third-party database logging.
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-white px-2 py-2.5 shadow-sm">
              <div className="font-heading text-lg font-extrabold text-tendly-ink">{stats.childCount}</div>
              <div className="text-[10px] font-semibold text-tendly-muted">Profiles</div>
            </div>
            <div className="rounded-2xl bg-white px-2 py-2.5 shadow-sm">
              <div className="font-heading text-lg font-extrabold text-tendly-forest">{stats.scanCount}</div>
              <div className="text-[10px] font-semibold text-tendly-muted">Saved Scans</div>
            </div>
            <div className="rounded-2xl bg-white px-2 py-2.5 shadow-sm">
              <div className="font-heading text-lg font-extrabold text-tendly-ink">{stats.messageCount}</div>
              <div className="text-[10px] font-semibold text-tendly-muted">Messages</div>
            </div>
          </div>

          <div className="mt-2.5 text-right text-[11px] font-medium text-tendly-muted">
            Using ~{stats.approxKb} KB in browser localStorage
          </div>
        </div>

        {statusMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-tendly-mint px-3.5 py-2.5 text-xs font-semibold text-tendly-forest">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {statusMsg}
          </div>
        )}

        {/* Local Database Actions */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={handleExport}
            className="flex min-h-[46px] w-full items-center justify-between rounded-2xl border border-tendly-line bg-tendly-canvas px-4 text-xs font-bold text-tendly-ink transition hover:border-tendly-green hover:bg-tendly-mint-soft"
          >
            <span className="flex items-center gap-2">
              <FileDown className="h-4 w-4 text-tendly-forest" />
              Export Local Database (.json)
            </span>
            <span className="text-[11px] font-semibold text-tendly-forest">Backup</span>
          </button>

          <button
            type="button"
            onClick={handleClearHistoryClick}
            className="flex min-h-[46px] w-full items-center justify-between rounded-2xl border border-tendly-line bg-white px-4 text-xs font-bold text-tendly-subink transition hover:border-tendly-amber/40 hover:bg-tendly-amber-soft/50"
          >
            <span className="flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-tendly-amber" />
              Clear Scans &amp; Chat History
            </span>
            <span className="text-[11px] font-medium text-tendly-muted">Keep profiles</span>
          </button>

          <button
            type="button"
            onClick={handleResetClick}
            className={`flex min-h-[46px] w-full items-center justify-between rounded-2xl border px-4 text-xs font-bold transition ${
              confirmReset
                ? 'border-tendly-crimson bg-tendly-crimson-soft text-tendly-crimson'
                : 'border-tendly-line bg-white text-tendly-crimson hover:bg-tendly-crimson-soft/50'
            }`}
          >
            <span className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4" />
              {confirmReset ? 'Tap again to confirm full reset' : 'Reset All Local Data'}
            </span>
            <span className="text-[11px] font-semibold">Fresh start</span>
          </button>
        </div>

        {/* Installable Web App (PWA) Section */}
        <div className="mt-4 rounded-[22px] border border-tendly-line bg-tendly-sage/60 p-4">
          <div className="flex items-start gap-2.5">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-tendly-forest" />
            <div className="flex-1 text-xs text-tendly-subink">
              <div className="font-bold text-tendly-ink">Install Tendly App</div>
              {isInstalled ? (
                <p className="mt-0.5 text-tendly-forest">
                  Running as an installed standalone web app.
                </p>
              ) : canPromptInstall ? (
                <>
                  <p className="mt-0.5">
                    Install Tendly onto your device for quick standalone launch and offline shell support.
                  </p>
                  <button
                    type="button"
                    onClick={onPromptInstall}
                    className="mt-2.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-tendly-forest px-4 text-xs font-bold text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Install Now
                  </button>
                </>
              ) : isIosInstallable ? (
                <p className="mt-0.5 flex flex-wrap items-center gap-1">
                  In Safari, tap <Share className="inline h-3.5 w-3.5 text-tendly-forest" /> then choose{' '}
                  <strong className="text-tendly-ink">Add to Home Screen</strong>.
                </p>
              ) : (
                <p className="mt-0.5">
                  Install anytime via your browser&apos;s address-bar install icon or menu (&ldquo;Install Tendly&rdquo;).
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
