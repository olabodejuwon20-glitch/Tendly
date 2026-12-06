import React from 'react';
import {
  ArrowRight,
  Baby,
  CheckCircle2,
  ScanBarcode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AppTab, ChildProfile, ScanResult } from '../types/tendly';
import { COMMON_ALLERGIES, COMMON_SENSITIVITIES } from '../types/tendly';
import { calculateAgeMonths } from '../lib/safetyEngine';
import { EditorialHeroIllustration } from './EditorialHeroIllustration';

interface HomeViewProps {
  activeChild: ChildProfile;
  scansForChild: ScanResult[];
  onNavigate: (tab: AppTab) => void;
  onSelectScan: (scan: ScanResult) => void;
  onEditChild: (child: ChildProfile) => void;
}

function getLabelForTag(id: string, list: Array<{ id: string; label: string }>): string {
  return list.find((item) => item.id === id)?.label ?? id;
}

function getAgeRulesSummary(ageMonths: number): string[] {
  const notes: string[] = [];
  if (ageMonths < 12) {
    notes.push('Honey blocked (<12m botulism guard)');
    notes.push('Added sugars & high sodium blocked (<12m)');
  } else if (ageMonths < 24) {
    notes.push('Added sugar caution active (<24m AAP)');
    notes.push('12m+ honey milestone cleared');
  } else {
    notes.push('Low-sodium & dye checks active');
  }

  if (ageMonths < 48) {
    notes.push('Choking shapes & small parts guard (<48m)');
  }
  return notes;
}

export const HomeView: React.FC<HomeViewProps> = ({
  activeChild,
  scansForChild,
  onNavigate,
  onSelectScan,
  onEditChild,
}) => {
  const ageMonths = calculateAgeMonths(activeChild.birth_date);
  const totalScans = scansForChild.length;
  const safeCount = scansForChild.filter((s) => s.verdict === 'SAFE').length;
  const flaggedCount = scansForChild.filter((s) => s.verdict !== 'SAFE').length;
  const safeRate = totalScans > 0 ? Math.round((safeCount / totalScans) * 100) : 100;

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayCount = scansForChild.filter((s) => s.created_at.slice(0, 10) === todayKey).length;
  const recentScans = scansForChild.slice(0, 3);
  const ageNotes = getAgeRulesSummary(ageMonths);

  return (
    <div className="space-y-4 px-4 pt-3 pb-28">
      {/* Overlapping Editorial Hero Card in Soft Sage */}
      <section className="relative mt-2 rounded-[28px] border border-tendly-line bg-tendly-sage p-5 shadow-editorial">
        <div className="flex items-start justify-between gap-2">
          <div className="max-w-[56%]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-tendly-forest shadow-sm">
              <Baby className="h-3.5 w-3.5 text-tendly-green" />
              Tendly Grow · {ageMonths}m
            </span>
            <h1 className="mt-3 font-heading text-2xl font-extrabold leading-tight tracking-tight text-tendly-ink">
              Care smarter. Grow together.
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-tendly-subink">
              Personalized safety checks for <span className="font-semibold text-tendly-forest">{activeChild.name}</span>&apos;s age, allergies, and materials.
            </p>
          </div>
          <div className="-mt-6 -mr-3 shrink-0">
            <EditorialHeroIllustration />
          </div>
        </div>

        {/* Active Age-Gated Guardrails */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {ageNotes.map((note) => (
            <span
              key={note}
              className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-tendly-forest"
            >
              <CheckCircle2 className="h-3 w-3 text-tendly-green" />
              {note}
            </span>
          ))}
        </div>

        {/* Active Allergies & Sensitivities */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-tendly-green/20 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {activeChild.allergies.map((allergy) => (
              <span
                key={allergy}
                className="rounded-full bg-tendly-crimson-soft px-2.5 py-0.5 text-[11px] font-semibold text-tendly-crimson"
              >
                No {getLabelForTag(allergy, COMMON_ALLERGIES)}
              </span>
            ))}
            {activeChild.sensitivities.map((sens) => (
              <span
                key={sens}
                className="rounded-full bg-tendly-amber-soft px-2.5 py-0.5 text-[11px] font-semibold text-tendly-amber"
              >
                Avoid {getLabelForTag(sens, COMMON_SENSITIVITIES)}
              </span>
            ))}
            {activeChild.allergies.length === 0 && activeChild.sensitivities.length === 0 && (
              <span className="text-xs text-tendly-muted">No allergies or sensitivities configured yet.</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onEditChild(activeChild)}
            className="min-h-[44px] px-2 text-xs font-bold text-tendly-forest hover:underline"
          >
            Edit profile
          </button>
        </div>
      </section>

      {/* Stacked Metric Cards */}
      <section className="space-y-3" aria-label="Safety summary metrics">
        <div className="rounded-[28px] border border-tendly-line/80 bg-white p-5 shadow-editorial">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-tendly-muted">
                Safe Rate · {activeChild.name}
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-heading text-3xl font-extrabold tracking-tight text-tendly-ink">
                  {safeRate}%
                </span>
                <span className="text-xs font-semibold text-tendly-forest">
                  {safeCount} of {totalScans} verified safe
                </span>
              </div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-tendly-sage text-tendly-forest">
              <ShieldCheck className="h-6 w-6" />
            </div>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-tendly-sage">
            <div
              className="h-full rounded-full bg-tendly-green transition-all duration-500"
              style={{ width: `${safeRate}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[28px] border border-tendly-line/80 bg-tendly-sage/65 p-4 shadow-editorial">
            <span className="text-xs font-semibold text-tendly-muted">Today&apos;s Scans</span>
            <div className="mt-1 flex items-end justify-between">
              <span className="font-heading text-2xl font-extrabold text-tendly-ink">{todayCount}</span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-tendly-forest">
                {totalScans} total
              </span>
            </div>
          </div>

          <div className="rounded-[28px] border border-tendly-line/80 bg-tendly-sage/65 p-4 shadow-editorial">
            <span className="text-xs font-semibold text-tendly-muted">Flagged Items</span>
            <div className="mt-1 flex items-end justify-between">
              <span className="font-heading text-2xl font-extrabold text-tendly-ink">{flaggedCount}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-tendly-amber-soft px-2.5 py-0.5 text-[11px] font-semibold text-tendly-amber">
                <ShieldAlert className="h-3 w-3" />
                Reviewed
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Primary Quick Actions */}
      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('scan')}
          className="flex min-h-[56px] flex-col justify-between rounded-[28px] bg-tendly-forest p-4 text-left text-white shadow-editorial transition hover:bg-tendly-forest/95"
        >
          <ScanBarcode className="h-5 w-5 text-tendly-green" />
          <div className="mt-3 flex items-center justify-between gap-1">
            <span className="font-heading text-sm font-bold leading-tight">Tendly Scan</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('ai')}
          className="flex min-h-[56px] flex-col justify-between rounded-[28px] border border-tendly-line bg-tendly-sage p-4 text-left text-tendly-ink shadow-editorial transition hover:bg-tendly-green/20"
        >
          <Sparkles className="h-5 w-5 text-tendly-forest" />
          <div className="mt-3 flex items-center justify-between gap-1">
            <span className="font-heading text-sm font-bold leading-tight">Ask Tendly AI</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-tendly-forest" />
          </div>
        </button>
      </section>

      {/* Recent Checks */}
      <section className="rounded-[28px] border border-tendly-line/80 bg-white p-5 shadow-editorial">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-sm font-bold text-tendly-ink">Recent Checks</h2>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="min-h-[44px] px-2 text-xs font-bold text-tendly-forest hover:underline"
          >
            View all
          </button>
        </div>

        {recentScans.length === 0 ? (
          <p className="mt-3 text-xs text-tendly-muted">
            No scans yet for {activeChild.name}. Tap Tendly Scan to verify food, lotion, or plastic codes.
          </p>
        ) : (
          <div className="mt-2 divide-y divide-tendly-line/70">
            {recentScans.map((scan) => {
              const badgeClass =
                scan.verdict === 'SAFE'
                  ? 'bg-tendly-sage text-tendly-forest'
                  : scan.verdict === 'CAUTION'
                    ? 'bg-tendly-amber-soft text-tendly-amber'
                    : 'bg-tendly-crimson-soft text-tendly-crimson';

              return (
                <button
                  key={scan.id}
                  type="button"
                  onClick={() => onSelectScan(scan)}
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 py-2.5 text-left transition hover:opacity-80"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-tendly-ink">{scan.item_name}</div>
                    <div className="text-xs text-tendly-muted">
                      {scan.brand || scan.category} · {scan.triggered_flags.length} flag
                      {scan.triggered_flags.length === 1 ? '' : 's'}
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${badgeClass}`}>
                    {scan.verdict}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
