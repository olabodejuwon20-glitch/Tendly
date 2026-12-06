import React, { useMemo, useState } from 'react';
import { Clock3, Search } from 'lucide-react';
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
  const safeCount = scansForChild.filter((s) => s.verdict === 'SAFE').length;
  const cautionCount = scansForChild.filter((s) => s.verdict === 'CAUTION').length;
  const avoidCount = scansForChild.filter((s) => s.verdict === 'AVOID').length;
  const safeRate = totalCount > 0 ? Math.round((safeCount / totalCount) * 100) : 100;

  // Build 7-day trend buckets strictly in Safety Green / Amber / Crimson
  const trendBars = useMemo(() => {
    const days: Array<{ label: string; safe: number; caution: number; avoid: number }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayLabel = d.toLocaleDateString([], { weekday: 'narrow' });
      const matching = scansForChild.filter((s) => s.created_at.slice(0, 10) === key);
      days.push({
        label: dayLabel,
        safe: matching.filter((s) => s.verdict === 'SAFE').length,
        caution: matching.filter((s) => s.verdict === 'CAUTION').length,
        avoid: matching.filter((s) => s.verdict === 'AVOID').length,
      });
    }
    return days;
  }, [scansForChild]);

  const maxDayTotal = Math.max(1, ...trendBars.map((d) => d.safe + d.caution + d.avoid));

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
    <div className="space-y-4 px-4 pt-4 pb-28">
      <div className="px-1">
        <h1 className="font-heading text-2xl font-extrabold text-tendly-ink">Safety History</h1>
        <p className="text-xs text-tendly-muted">
          Chronological scan timeline &amp; trends for {activeChild.name}.
        </p>
      </div>

      {/* Visual Safety Rate & 7-Day Trend Card */}
      <section className="rounded-[28px] border border-tendly-line bg-tendly-sage p-5 shadow-editorial">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-tendly-muted">
              Safety Rate
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-heading text-3xl font-extrabold text-tendly-ink">{safeRate}%</span>
              <span className="text-xs text-tendly-subink">{totalCount} total scans</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-1.5">
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-tendly-forest">
              {safeCount} Safe
            </span>
            <span className="rounded-full bg-tendly-amber-soft px-2.5 py-1 text-[11px] font-bold text-tendly-amber">
              {cautionCount} Caution
            </span>
            <span className="rounded-full bg-tendly-crimson-soft px-2.5 py-1 text-[11px] font-bold text-tendly-crimson">
              {avoidCount} Avoid
            </span>
          </div>
        </div>

        {/* 7-Day Daily Scan Distribution */}
        <div className="mt-4 grid grid-cols-7 gap-2 rounded-2xl bg-white/80 p-3">
          {trendBars.map((day, idx) => {
            const total = day.safe + day.caution + day.avoid;
            const heightPct = total === 0 ? 10 : Math.max(20, Math.round((total / maxDayTotal) * 100));
            return (
              <div key={`${day.label}-${idx}`} className="flex flex-col items-center gap-1.5">
                <div className="flex h-16 w-4 flex-col justify-end overflow-hidden rounded-full bg-tendly-sage">
                  {total > 0 ? (
                    <div className="flex w-full flex-col justify-end" style={{ height: `${heightPct}%` }}>
                      {day.avoid > 0 && (
                        <div className="w-full bg-tendly-crimson" style={{ flexGrow: day.avoid }} />
                      )}
                      {day.caution > 0 && (
                        <div className="w-full bg-tendly-amber" style={{ flexGrow: day.caution }} />
                      )}
                      {day.safe > 0 && (
                        <div className="w-full bg-tendly-green" style={{ flexGrow: day.safe }} />
                      )}
                    </div>
                  ) : (
                    <div className="h-1.5 w-full rounded-full bg-tendly-line" />
                  )}
                </div>
                <span className="text-[10px] font-semibold text-tendly-muted">{day.label}</span>
              </div>
            );
          })}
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

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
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
                className={`min-h-[44px] shrink-0 rounded-full px-4 text-xs font-semibold transition ${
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
              <h2 className="px-1 text-xs font-bold uppercase tracking-wider text-tendly-muted">
                {groupName}
              </h2>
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
                      className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-[24px] border border-tendly-line/80 bg-white px-4 py-3 text-left shadow-editorial transition hover:bg-tendly-sage/45"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-bold text-tendly-ink">
                            {scan.item_name}
                          </span>
                          {scan.recycling_code && (
                            <span className="rounded-full bg-tendly-canvas px-2 py-0.5 text-[10px] font-semibold text-tendly-subink">
                              {scan.recycling_code}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-tendly-muted">
                          {scan.brand ? `${scan.brand} · ` : ''}
                          <span className="capitalize">{scan.category}</span> · {formatTimeShort(scan.created_at)}
                        </p>
                        {scan.triggered_flags[0] && (
                          <p className="mt-1 truncate text-[11px] font-medium text-tendly-subink">
                            {scan.triggered_flags[0].reason}
                          </p>
                        )}
                      </div>

                      <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${badgeStyle}`}>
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
