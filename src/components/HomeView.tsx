import React, { useMemo, useState } from 'react';
import {
  Apple,
  ArrowRight,
  Baby,
  CheckCircle2,
  LayoutGrid,
  Recycle,
  ScanBarcode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AppTab, ChildProfile, ItemCategory, ScanResult } from '../types/tendly';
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

type HomeCategoryFilter = 'all' | ItemCategory;

function getLabelForTag(id: string, list: Array<{ id: string; label: string }>): string {
  return list.find((item) => item.id === id)?.label ?? id;
}

function getAgeRulesSummary(ageMonths: number): string[] {
  const notes: string[] = [];
  if (ageMonths < 12) {
    notes.push('Honey blocked (<12m)');
    notes.push('Added sugars & high sodium blocked (<12m)');
  } else if (ageMonths < 24) {
    notes.push('Added sugar caution (<24m AAP)');
    notes.push('12m+ honey milestone cleared');
  } else {
    notes.push('Low-sodium & dye checks active');
  }

  if (ageMonths < 48) {
    notes.push('Choking shapes guard (<48m)');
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
  const [categoryFilter, setCategoryFilter] = useState<HomeCategoryFilter>('all');

  const ageMonths = calculateAgeMonths(activeChild.birth_date);
  const filteredScans = useMemo(
    () =>
      categoryFilter === 'all'
        ? scansForChild
        : scansForChild.filter((s) => s.category === categoryFilter),
    [scansForChild, categoryFilter]
  );

  const totalScans = filteredScans.length;
  const safeCount = filteredScans.filter((s) => s.verdict === 'SAFE').length;
  const flaggedCount = filteredScans.filter((s) => s.verdict !== 'SAFE').length;
  const safeRate = totalScans > 0 ? Math.round((safeCount / totalScans) * 100) : null;

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayCount = filteredScans.filter((s) => s.created_at.slice(0, 10) === todayKey).length;
  const recentScans = filteredScans.slice(0, 3);
  const ageNotes = getAgeRulesSummary(ageMonths);

  const filterChips: Array<{
    id: HomeCategoryFilter;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'all', label: 'All', Icon: LayoutGrid },
    { id: 'food', label: 'Food', Icon: Apple },
    { id: 'product', label: 'Care', Icon: Sparkles },
    { id: 'material', label: 'Materials', Icon: Recycle },
  ];

  return (
    <div className="space-y-4 px-4 pt-2 pb-6">
      {/* Horizontal Category Shortcut Pills (4-up responsive row at 360px+) */}
      <div className="grid grid-cols-4 gap-1.5">
        {filterChips.map(({ id, label, Icon }) => {
          const active = categoryFilter === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setCategoryFilter(id)}
              className={`flex min-h-[40px] items-center justify-center gap-1 rounded-full px-2 text-[11px] sm:text-xs font-semibold transition active:scale-[0.96] ${
                active
                  ? 'bg-tendly-forest text-white shadow-sm'
                  : 'border border-tendly-line bg-white text-tendly-subink hover:bg-tendly-sage/60'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-white' : 'text-tendly-forest'}`} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Editorial Split Hero + Stacked Metric Cards + Loving Parent Illustration */}
      <section className="relative overflow-hidden rounded-[28px] border border-tendly-line/90 bg-white p-4 sm:p-5 shadow-editorial">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-tendly-sage px-2.5 py-1 text-[11px] font-bold text-tendly-forest">
            <Baby className="h-3.5 w-3.5 text-tendly-forest" />
            Tendly Grow · {ageMonths}m
          </span>
          <button
            type="button"
            onClick={() => onEditChild(activeChild)}
            className="min-h-[36px] rounded-full px-2.5 text-xs font-bold text-tendly-forest hover:bg-tendly-sage/60"
          >
            Edit {activeChild.name}
          </button>
        </div>

        <h1 className="mt-2.5 max-w-[260px] font-heading text-[24px] sm:text-[26px] font-extrabold leading-[1.15] tracking-tight text-tendly-ink">
          Every Safe Choice Matters
        </h1>
        <p className="mt-1 text-xs text-tendly-muted">
          Care smarter. Grow together with {activeChild.name}.
        </p>

        {/* Split Metric Cards (left) + Overlapping Parent & Toddler Illustration (right) */}
        <div className="mt-3 grid grid-cols-12 items-end gap-2.5">
          <div className="col-span-6 space-y-2.5">
            {/* Primary Forest Green Metric Card */}
            <div className="rounded-[24px] bg-gradient-to-br from-[#246B4B] to-[#34855F] p-3.5 text-white shadow-editorial">
              <div className="flex items-start justify-between gap-1">
                <span className="font-heading text-2xl sm:text-[26px] font-extrabold leading-none">
                  {safeRate !== null ? `${safeRate}%` : '--'}
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-tendly-forest">
                  <ShieldCheck className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 text-[11px] font-medium text-emerald-100">
                {totalScans > 0 ? `Safe Rate · ${safeCount}/${totalScans}` : 'Safe Rate · 0 scans yet'}
              </div>
            </div>

            {/* Secondary Warm White / Sage Metric Card */}
            <div className="rounded-[24px] border border-tendly-line bg-tendly-canvas p-3.5 shadow-sm">
              <div className="flex items-start justify-between gap-1">
                <span className="font-heading text-2xl sm:text-[26px] font-extrabold leading-none text-tendly-ink">
                  {todayCount}
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-tendly-sage text-tendly-forest">
                  <ScanBarcode className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-3 text-[11px] font-medium text-tendly-subink">
                {totalScans > 0 ? `Today · ${flaggedCount} flagged` : 'Today · ready to scan'}
              </div>
            </div>
          </div>

          <div className="col-span-6 -mr-2 -mb-4 flex items-end justify-end">
            <EditorialHeroIllustration />
          </div>
        </div>
      </section>

      {/* Active Guardrails & Triggers */}
      <section className="rounded-[24px] border border-tendly-line/80 bg-tendly-sage/65 p-3.5">
        <div className="flex flex-wrap gap-1.5">
          {ageNotes.map((note) => (
            <span
              key={note}
              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-tendly-forest shadow-sm"
            >
              <CheckCircle2 className="h-3 w-3 text-tendly-green" />
              {note}
            </span>
          ))}
          {activeChild.allergies.map((allergy) => (
            <span
              key={allergy}
              className="rounded-full bg-tendly-crimson-soft px-2.5 py-1 text-[11px] font-semibold text-tendly-crimson"
            >
              No {getLabelForTag(allergy, COMMON_ALLERGIES)}
            </span>
          ))}
          {activeChild.sensitivities.map((sens) => (
            <span
              key={sens}
              className="rounded-full bg-tendly-amber-soft px-2.5 py-1 text-[11px] font-semibold text-tendly-amber"
            >
              Avoid {getLabelForTag(sens, COMMON_SENSITIVITIES)}
            </span>
          ))}
        </div>
      </section>

      {/* Primary Quick Actions */}
      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('scan')}
          className="flex min-h-[56px] flex-col justify-between rounded-[26px] bg-tendly-forest p-4 text-left text-white shadow-editorial transition active:scale-[0.98] hover:bg-tendly-forest/95"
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
          className="flex min-h-[56px] flex-col justify-between rounded-[26px] border border-tendly-line bg-tendly-sage p-4 text-left text-tendly-ink shadow-editorial transition active:scale-[0.98] hover:bg-tendly-green/20"
        >
          <Sparkles className="h-5 w-5 text-tendly-forest" />
          <div className="mt-3 flex items-center justify-between gap-1">
            <span className="font-heading text-sm font-bold leading-tight">Ask Tendly AI</span>
            <ArrowRight className="h-4 w-4 shrink-0 text-tendly-forest" />
          </div>
        </button>
      </section>

      {/* Recent Checks */}
      <section className="rounded-[28px] border border-tendly-line/80 bg-white p-4 sm:p-5 shadow-editorial">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-sm font-bold text-tendly-ink">Recent Checks</h2>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="min-h-[40px] px-2 text-xs font-bold text-tendly-forest hover:underline"
          >
            View all
          </button>
        </div>

        {recentScans.length === 0 ? (
          <p className="mt-2.5 text-xs text-tendly-muted">
            No {categoryFilter === 'all' ? '' : `${categoryFilter} `}scans yet for {activeChild.name}. Tap Tendly Scan to check an item.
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
                  className="flex min-h-[54px] w-full items-center justify-between gap-3 py-2.5 text-left transition active:scale-[0.99] hover:opacity-85"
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
