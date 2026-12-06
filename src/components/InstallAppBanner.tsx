import React from 'react';
import { Download, Share, X } from 'lucide-react';
import { TendlyAppIcon } from './TendlyLogo';

interface InstallAppBannerProps {
  canPromptInstall: boolean;
  isIosInstallable: boolean;
  isInstalled: boolean;
  dismissed: boolean;
  onInstall: () => void;
  onDismiss: () => void;
}

export const InstallAppBanner: React.FC<InstallAppBannerProps> = ({
  canPromptInstall,
  isIosInstallable,
  isInstalled,
  dismissed,
  onInstall,
  onDismiss,
}) => {
  if (isInstalled || dismissed || (!canPromptInstall && !isIosInstallable)) {
    return null;
  }

  return (
    <div className="mx-4 mt-2 flex items-center justify-between gap-3 rounded-[24px] border border-tendly-green/35 bg-tendly-sage p-3.5 shadow-editorial">
      <div className="flex min-w-0 items-center gap-3">
        <TendlyAppIcon className="h-10 w-10 shrink-0 rounded-xl shadow-sm" />
        <div className="min-w-0">
          <div className="font-heading text-xs font-extrabold text-tendly-ink">
            Install Tendly App
          </div>
          {canPromptInstall ? (
            <p className="text-[11px] text-tendly-subink">
              Add to your home screen or desktop for 1-tap aisle scanning.
            </p>
          ) : (
            <p className="flex items-center gap-1 text-[11px] text-tendly-subink">
              Tap <Share className="inline h-3 w-3 text-tendly-forest" /> then &ldquo;Add to Home Screen&rdquo;.
            </p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {canPromptInstall && (
          <button
            type="button"
            onClick={onInstall}
            className="flex min-h-[40px] items-center gap-1.5 rounded-full bg-tendly-forest px-3.5 text-xs font-bold text-white transition hover:bg-tendly-forest/90"
          >
            <Download className="h-3.5 w-3.5" />
            Install
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss install banner"
          className="flex h-10 w-10 items-center justify-center rounded-full text-tendly-muted hover:bg-white hover:text-tendly-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
