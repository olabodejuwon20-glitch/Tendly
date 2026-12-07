import React, { useMemo, useState } from 'react';
import { Apple, Clock3, Recycle, Search, Sparkles } from 'lucide-react';
import type { ChildProfile, ItemCategory, ScanResult } from '../types/tendly';

interface HistoryViewProps {
  activeChild: ChildProfile;
  scansForChild: ScanResult[];
  onSelectScan: (scan: ScanResult) => void;
}

type CategoryFilter = 'all' | ItemCategory;

function getTimelineGroup(isoDate: string): 'Today Timeline' | 'Yesterday Timeline' | 'Earlier' {
  const target = new Date(isoDate);
  const now = new Date();

  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startYesterday = startToday - 86400 * 1000;
  const time = target.getTime();

  if (time >= startToday) return 'Today Timeline';
  if (time >= startYesterday) return 'Yesterday Timeline';
  return 'Earlier';
}

function formatTimeShort(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function safeRateForCategory(scans: ScanResult[], category?: ItemCategory): number | null {
  const subset = category ? scans.filter((s) => s.category === category) : scans;
  if (subset.length === 0) return null;
  const safe = subset.filter((s) => s.verdict === 'SAFE').length;
  return Math.round((safe / subset.length) * 100);
}

function CategoryBadgeIcon({ category }: { category: ItemCategory }) {
  if (category === 'food') return <Apple className="h-4 w-4 text-tendly-forest" />;
  if (category === 'material') return <Recycle className="h-4 w-4 text-tendly-forest" />;
  return <Sparkles className="h-4 w-4 text-tendly-forest" />;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  activeChild,
  scansForChild,
  onSelectScan,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');

  const filteredScans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scansForChild.filter((scan) => {
      if (categoryFilter !== 'all' && scan.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        scan.item_name,
        scan.brand ?? '',
        ...scan.raw_ingredients,
        ...(scan.materials ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [scansForChild, categoryFilter, query]);

  const totalCount = scansForChild.length;
  const safeRate = safeRateForCategory(scansForChild);
  const foodSafePct = safeRateForCategory(scansForChild, 'food');
  const productSafePct = safeRateForCategory(scansForChild, 'product');
  const materialSafePct = safeRateForCategory(scansForChild, 'material');

  // Build 7-day trend buckets strictly in Forest Green / Fresh Green / Soft Sage
  const trendBars = useMemo(() => {
    const days: Array<{ label: string; total: number; safe: number; isToday: boolean }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString([], { weekday: 'narrow' });
      const matching = scansForChild.filter((s) => s.created_at.slice(0, 10) === key);
      days.push({
        label: dayLabel,
        total: matching.length,
        safe: matching.filter((s) => s.verdict === 'SAFE').length,
        isToday: i === 0,
      });
    }
    return days;
  }, [scansForChild]);

  const maxDayTotal = Math.max(1, ...trendBars.map((d) => d.total));
  const peakIndex = trendBars.reduce(
    (best, cur, idx, arr) => (cur.total >= arr[best].total ? idx : best),
    trendBars.length - 1
  );

  const grouped = useMemo(() => {
    const sections: Record<'Today Timeline' | 'Yesterday Timeline' | 'Earlier', ScanResult[]> = {
      'Today Timeline': [],
      'Yesterday Timeline': [],
      Earlier: [],
    };
    for (const scan of filteredScans) {
      sections[getTimelineGroup(scan.created_at)].push(scan);
    }
    return sections;
  }, [filteredScans]);

  return (
    <div className="space-y-4 px-4 pt-2 pb-6">
      <div className="px-1">
        <h1 className="font-heading text-2xl font-extrabold text-tendly-ink">History</h1>
        <p className="text-xs text-tendly-muted">
          Safety timeline &amp; trends for {activeChild.name}.
        </p>
      </div>

      {/* Today Timeline Hero Analytics Card (Right Phone Style) */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-heading text-sm font-bold text-tendly-ink">Today Timeline</h2>
          <span className="text-xs font-semibold text-tendly-forest">
            {totalCount} {totalCount === 1 ? 'scan' : 'scans'}
          </span>
        </div>

        <div className="rounded-[28px] border border-tendly-line bg-gradient-to-b from-white via-[#F4F8F5] to-[#E5F0E8] p-4 shadow-editorial">
          {/* 2x2 Floating Breakdown Pills */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Food Safe', pct: foodSafePct },
              { label: 'Products Safe', pct: productSafePct },
              { label: 'Materials Safe', pct: materialSafePct },
              { label: 'Overall Safe', pct: safeRate },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-full bg-white px-3 py-1.5 text-[11px] shadow-sm"
              >
                <span className="font-semibold text-tendly-ink">{item.label}</span>
                <span className="font-bold text-tendly-forest">
                  {item.pct !== null ? `${item.pct}%` : '--'}
                </span>
              </div>
            ))}
          </div>

          {/* Vertical Capsule Bar Chart with Dashed Avg Line */}
          <div className="relative mt-4 pt-5">
            {safeRate !== null ? (
              <div
                className="pointer-events-none absolute right-0 left-0 z-10 border-t border-dashed border-tendly-forest/35"
                style={{ bottom: `${Math.min(82, Math.max(24, safeRate * 0.72))}%` }}
              >
                <span className="absolute -top-3.5 right-0 z-20 rounded-full border border-tendly-line bg-white px-2 py-0.5 text-[10px] font-bold text-tendly-forest shadow-sm">
                  {safeRate}% Safe Avg
                </span>
              </div>
            ) : (
              <div className="pointer-events-none absolute top-0 right-0 z-20">
                <span className="rounded-full border border-tendly-line bg-white px-2 py-0.5 text-[10px] font-bold text-tendly-muted shadow-sm">
                  No scans yet
                </span>
              </div>
            )}

            <div className="grid grid-cols-7 items-end gap-2 pt-2">
              {trendBars.map((day, idx) => {
                const isHighlight = day.total > 0 && idx === peakIndex;
                const heightPct =
                  day.total === 0 ? 12 : Math.max(28, Math.round((day.total / maxDayTotal) * 100));

                return (
                  <div key={`${day.label}-${idx}`} className="flex flex-col items-center gap-1.5">
                    <div className="flex h-28 w-full items-end justify-center">
                      <div
                        className={`relative w-6 sm:w-7 rounded-t-full transition-all duration-300 ${
                          isHighlight
                            ? 'bg-gradient-to-b from-[#246B4B] to-[#72B889] shadow-sm'
                            : 'bg-[#CEE0D4]/85'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      >
                        {isHighlight && (
                          <span className="absolute top-2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-white ring-4 ring-white/40" />
                        )}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold ${
                        day.isToday ? 'text-tendly-forest' : 'text-tendly-muted'
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Search & Category Filter Pills */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-tendly-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by product, brand, or ingredient..."
            aria-label="Filter scan history"
            className="min-h-[44px] w-full rounded-full border border-tendly-line bg-white pl-10 pr-4 text-xs text-tendly-ink shadow-editorial placeholder:text-tendly-muted focus:border-tendly-green focus:outline-none focus:ring-2 focus:ring-tendly-green/30"
          />
        </div>

        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'food', label: 'Food' },
              { id: 'product', label: 'Products' },
              { id: 'material', label: 'Materials' },
            ] as const
          ).map((pill) => {
            const active = categoryFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setCategoryFilter(pill.id)}
                className={`min-h-[42px] shrink-0 rounded-full px-4 text-xs font-semibold transition active:scale-[0.96] ${
                  active
                    ? 'bg-tendly-forest text-white shadow-sm'
                    : 'border border-tendly-line bg-white text-tendly-subink shadow-editorial hover:bg-tendly-sage'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Timelines */}
      {filteredScans.length === 0 ? (
        <div className="rounded-[28px] border border-tendly-line bg-tendly-sage/60 p-8 text-center shadow-editorial">
          <Clock3 className="mx-auto h-7 w-7 text-tendly-forest" />
          <p className="mt-2 text-sm font-semibold text-tendly-ink">No matching scans found</p>
          <p className="mt-1 text-xs text-tendly-muted">
            Try clearing the filter or scan a new food, care product, or toy tag.
          </p>
        </div>
      ) : (
        (['Today Timeline', 'Yesterday Timeline', 'Earlier'] as const).map((groupName) => {
          const items = grouped[groupName];
          if (items.length === 0) return null;

          return (
            <section key={groupName} className="space-y-2">
              <h3 className="px-1 font-heading text-xs font-bold uppercase tracking-wider text-tendly-muted">
                {groupName}
              </h3>
              <div className="space-y-2">
                {items.map((scan) => {
                  const badgeStyle =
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
                      className="flex min-h-[66px] w-full items-center justify-between gap-3 rounded-[24px] border border-tendly-line/85 bg-white px-3.5 py-3 text-left shadow-editorial transition active:scale-[0.99] hover:bg-tendly-sage/40"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tendly-sage">
                          <CategoryBadgeIcon category={scan.category} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-tendly-ink">
                              {scan.item_name}
                            </span>
                            {scan.recycling_code && (
                              <span className="shrink-0 rounded-full bg-tendly-canvas px-2 py-0.5 text-[10px] font-semibold text-tendly-subink">
                                {scan.recycling_code}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-tendly-muted">
                            {formatTimeShort(scan.created_at)} ·{' '}
                            {scan.triggered_flags[0]?.reason ?? (scan.brand || scan.category)}
                          </p>
                        </div>
                      </div>

                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${badgeStyle}`}>
                        {scan.verdict}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
};
