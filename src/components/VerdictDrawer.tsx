import React, { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Package,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ChildProfile, ScanResult } from '../types/tendly';
import { calculateAgeMonths } from '../lib/safetyEngine';

interface VerdictDrawerProps {
  scan: ScanResult | null;
  child: ChildProfile;
  onClose: () => void;
  onAskAi: (scan: ScanResult) => void;
  onDelete?: (scanId: string) => void;
}

const VERDICT_THEME = {
  SAFE: {
    bg: 'bg-tendly-mint',
    border: 'border-tendly-green/30',
    badge: 'bg-tendly-green-dark text-white',
    text: 'text-tendly-forest',
    title: 'Looks Safe',
    subtitle: 'No age, allergen, or material hazards triggered.',
    Icon: ShieldCheck,
  },
  CAUTION: {
    bg: 'bg-tendly-amber-soft',
    border: 'border-tendly-amber/30',
    badge: 'bg-tendly-amber text-white',
    text: 'text-amber-900',
    title: 'Use With Caution',
    subtitle: 'Review prep guidance or sensitivity notes below.',
    Icon: AlertTriangle,
  },
  AVOID: {
    bg: 'bg-tendly-crimson-soft',
    border: 'border-tendly-crimson/30',
    badge: 'bg-tendly-crimson text-white',
    text: 'text-red-900',
    title: 'Avoid For Now',
    subtitle: 'Matched one or more strict child safety rules.',
    Icon: ShieldAlert,
  },
};

export const VerdictDrawer: React.FC<VerdictDrawerProps> = ({
  scan,
  child,
  onClose,
  onAskAi,
  onDelete,
}) => {
  useEffect(() => {
    if (!scan) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scan, onClose]);

  if (!scan) return null;

  const theme = VERDICT_THEME[scan.verdict];
  const VerdictIcon = theme.Icon;
  const ageMonths = calculateAgeMonths(child.birth_date);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verdict-drawer-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-up max-h-[88dvh] w-full max-w-[430px] overflow-y-auto overscroll-contain rounded-t-[28px] bg-white p-5 pb-safe shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-tendly-line" />
        {/* Drag handle & Close */}
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-tendly-muted">
            Tendly Scan Verdict · {child.name} ({ageMonths}m)
          </span>
          <div className="flex items-center gap-1">
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(scan.id)}
                aria-label="Remove scan from history"
                className="flex h-11 w-11 items-center justify-center rounded-full text-tendly-muted transition hover:bg-tendly-crimson-soft hover:text-tendly-crimson"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close verdict details"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-tendly-canvas text-tendly-ink transition hover:bg-zinc-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Traffic-Light Verdict Banner */}
        <div className={`rounded-[24px] border p-4 ${theme.bg} ${theme.border}`}>
          <div className="flex items-start gap-3">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${theme.badge}`}>
              <VerdictIcon className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${theme.badge}`}>
                  {scan.verdict}
                </span>
                <span className="text-xs font-medium capitalize text-tendly-subink">
                  {scan.category} · {scan.scan_method.replace('_', ' ')}
                </span>
              </div>
              <h2 id="verdict-drawer-title" className={`mt-1 text-lg font-bold leading-snug ${theme.text}`}>
                {theme.title}
              </h2>
              <p className="mt-0.5 text-xs text-tendly-subink">{theme.subtitle}</p>
            </div>
          </div>
        </div>

        {/* Product Header */}
        <div className="mt-4 flex items-start gap-3 rounded-[22px] bg-tendly-canvas/70 p-3.5">
          {scan.image_url ? (
            <img
              src={scan.image_url}
              alt={scan.item_name}
              className="h-14 w-14 shrink-0 rounded-2xl bg-white object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-tendly-forest">
              <Package className="h-6 w-6" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-tendly-ink">{scan.item_name}</h3>
            <p className="text-xs text-tendly-muted">
              {scan.brand ? `${scan.brand} · ` : ''}
              {scan.source || 'Tendly Verification'}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {scan.recycling_code && (
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-tendly-ink">
                  Resin {scan.recycling_code}
                </span>
              )}
              {scan.barcode && (
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-tendly-muted">
                  UPC {scan.barcode}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Triggered Safety Flags */}
        {scan.triggered_flags.length > 0 && (
          <div className="mt-4 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-tendly-muted">
              Triggered Safety Checks ({scan.triggered_flags.length})
            </h4>
            {scan.triggered_flags.map((flag) => {
              const isAvoid = flag.severity === 'AVOID';
              return (
                <div
                  key={flag.code}
                  className={`rounded-[20px] border p-3.5 ${
                    isAvoid
                      ? 'border-tendly-crimson/20 bg-tendly-crimson-soft/60'
                      : 'border-tendly-amber/20 bg-tendly-amber-soft/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isAvoid ? 'bg-tendly-crimson text-white' : 'bg-tendly-amber text-white'
                      }`}
                    >
                      {flag.severity}
                    </span>
                    <span className="text-[11px] font-mono text-tendly-muted">{flag.code}</span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-tendly-ink">{flag.reason}</p>
                  {flag.matched_term && (
                    <p className="mt-1 text-xs text-tendly-subink">
                      Detected term: <span className="font-semibold">{flag.matched_term}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Age-Appropriate Prep Tips */}
        {scan.prep_tips.length > 0 && (
          <div className="mt-4 rounded-[22px] bg-tendly-mint-soft p-3.5 border border-tendly-green/20">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-tendly-forest">
              <CheckCircle2 className="h-4 w-4 text-tendly-green-dark" />
              Age-Appropriate Guidance
            </div>
            <ul className="mt-2 space-y-1.5 text-sm text-tendly-ink">
              {scan.prep_tips.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-tendly-green-dark" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Nutrition & Ingredients / Materials */}
        {scan.nutrition_per_100g && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {typeof scan.nutrition_per_100g.sugars_g === 'number' && (
              <div className="rounded-2xl bg-tendly-canvas/70 p-2.5 text-center">
                <div className="text-[11px] text-tendly-muted">Sugars / 100g</div>
                <div className="text-sm font-bold text-tendly-ink">{scan.nutrition_per_100g.sugars_g}g</div>
              </div>
            )}
            {typeof scan.nutrition_per_100g.sodium_mg === 'number' && (
              <div className="rounded-2xl bg-tendly-canvas/70 p-2.5 text-center">
                <div className="text-[11px] text-tendly-muted">Sodium / 100g</div>
                <div className="text-sm font-bold text-tendly-ink">{scan.nutrition_per_100g.sodium_mg}mg</div>
              </div>
            )}
            {typeof scan.nutrition_per_100g.calories_kcal === 'number' && (
              <div className="rounded-2xl bg-tendly-canvas/70 p-2.5 text-center">
                <div className="text-[11px] text-tendly-muted">Energy / 100g</div>
                <div className="text-sm font-bold text-tendly-ink">{scan.nutrition_per_100g.calories_kcal} kcal</div>
              </div>
            )}
          </div>
        )}

        {(scan.raw_ingredients.length > 0 || (scan.materials?.length ?? 0) > 0) && (
          <div className="mt-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-tendly-muted">
              {scan.category === 'material' ? 'Detected Materials' : 'Extracted Ingredients'}
            </h4>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[...scan.raw_ingredients, ...(scan.materials ?? [])].map((token, idx) => (
                <span
                  key={`${token}-${idx}`}
                  className="rounded-full border border-tendly-line bg-tendly-canvas/50 px-2.5 py-1 text-xs text-tendly-subink"
                >
                  {token}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Primary 1-tap Ask Tendly AI Action */}
        <button
          type="button"
          onClick={() => onAskAi(scan)}
          className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-tendly-green-dark px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-tendly-forest focus:outline-none focus:ring-2 focus:ring-tendly-green"
        >
          <Sparkles className="h-4 w-4" />
          Ask Tendly AI about this item
        </button>

        {/* Required Medical Disclaimer */}
        <p className="mt-3.5 text-center text-[11px] leading-relaxed text-tendly-muted">
          Tendly flags ingredients and materials based on published guidelines and your child&apos;s
          profile. Always consult your pediatrician for medical or allergy advice.
        </p>
      </div>
    </div>
  );
};
