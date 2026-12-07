import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Database, Plus, Settings2, Users } from 'lucide-react';
import type { ChildProfile } from '../types/tendly';
import { ENABLE_SUPABASE_AUTH } from '../lib/appConfig';
import { calculateAgeMonths } from '../lib/safetyEngine';
import { TendlyMark } from './TendlyLogo';

interface TopHeaderProps {
  childrenList: ChildProfile[];
  activeChild: ChildProfile;
  onSelectChild: (childId: string) => void;
  onAddChild: () => void;
  onEditChild: (child: ChildProfile) => void;
  onOpenAccount: () => void;
  isLiveMode: boolean;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  childrenList,
  activeChild,
  onSelectChild,
  onAddChild,
  onEditChild,
  onOpenAccount,
  isLiveMode,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const activeAgeMonths = calculateAgeMonths(activeChild.birth_date);

  return (
    <header className="sticky top-0 z-30 bg-tendly-canvas/90 px-4 pt-safe pb-2 backdrop-blur-md">
      <div className="flex items-center justify-between gap-2 rounded-full border border-tendly-line/90 bg-white px-2.5 py-1.5 shadow-pill">
        {/* Brand Mark */}
        <div className="flex min-w-0 items-center gap-1.5 pl-0.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tendly-sage">
            <TendlyMark className="h-5 w-5" />
          </div>
          <div className="min-w-0 leading-tight">
            <span className="font-heading text-[15px] font-extrabold tracking-tight text-tendly-forest">
              Tendly
            </span>
            {isLiveMode && (
              <span className="block text-[9px] font-semibold text-tendly-green-dark">
                Synced
              </span>
            )}
          </div>
        </div>

        {/* Child Switcher & Circular Forest Green Action Icon */}
        <div className="flex shrink-0 items-center gap-1.5" ref={menuRef}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Switch active child profile"
              className="flex min-h-[42px] items-center gap-1.5 rounded-full bg-tendly-sage px-2.5 py-1.5 text-xs font-semibold text-tendly-forest transition active:scale-[0.97] hover:bg-tendly-green/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-tendly-forest"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-tendly-forest text-[11px] font-bold text-white">
                {activeChild.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-[64px] truncate font-bold">{activeChild.name}</span>
              <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-tendly-forest">
                {activeAgeMonths}m
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-tendly-forest transition-transform ${menuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-[26px] border border-tendly-line bg-white p-2 shadow-pill">
                <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-tendly-muted">
                  Tendly Grow Profiles
                </div>
                <div className="space-y-1">
                  {childrenList.map((child) => {
                    const months = calculateAgeMonths(child.birth_date);
                    const isActive = child.id === activeChild.id;
                    return (
                      <div
                        key={child.id}
                        className={`flex items-center justify-between rounded-2xl px-2 py-1 transition ${
                          isActive ? 'bg-tendly-sage' : 'hover:bg-tendly-canvas'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectChild(child.id);
                            setMenuOpen(false);
                          }}
                          className="flex min-h-[44px] flex-1 items-center gap-2.5 text-left"
                        >
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                              isActive
                                ? 'bg-tendly-forest text-white'
                                : 'bg-tendly-sage text-tendly-forest'
                            }`}
                          >
                            {child.name.slice(0, 1).toUpperCase()}
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-tendly-ink">{child.name}</div>
                            <div className="text-xs text-tendly-muted">
                              {months} months · {child.allergies.length}{' '}
                              {child.allergies.length === 1 ? 'allergy' : 'allergies'}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onEditChild(child);
                          }}
                          aria-label={`Edit ${child.name}`}
                          className="flex h-10 w-10 items-center justify-center rounded-full text-tendly-muted hover:bg-white hover:text-tendly-forest"
                        >
                          <Settings2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-2 border-t border-tendly-line pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onAddChild();
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-tendly-sage text-sm font-semibold text-tendly-forest transition hover:bg-tendly-forest hover:text-white"
                  >
                    <Plus className="h-4 w-4" />
                    Add Child
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={
              ENABLE_SUPABASE_AUTH
                ? 'Family access and app settings'
                : 'Local database and app settings'
            }
            className="flex h-10 w-10 items-center justify-center rounded-full bg-tendly-forest text-white shadow-sm transition active:scale-[0.95] hover:bg-tendly-forest/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-tendly-green"
          >
            {ENABLE_SUPABASE_AUTH ? (
              <Users className="h-4 w-4" />
            ) : (
              <Database className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
