import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Plus, Settings2, Users } from 'lucide-react';
import type { ChildProfile } from '../types/tendly';
import { calculateAgeMonths, formatAgeLabel } from '../lib/safetyEngine';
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
    <header className="sticky top-0 z-30 bg-tendly-canvas/90 px-4 pt-3 pb-2 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-2 rounded-full border border-tendly-line/80 bg-white px-3 py-1.5 shadow-pill">
        {/* Brand Mark */}
        <div className="flex items-center gap-2 pl-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-tendly-sage">
            <TendlyMark className="h-7 w-7" />
          </div>
          <div className="leading-tight">
            <span className="font-heading text-base font-extrabold tracking-tight text-tendly-forest">
              Tendly
            </span>
            <span className="block text-[10px] font-medium text-tendly-muted">
              {isLiveMode ? 'Cloud Synced' : 'Demo Mode'}
            </span>
          </div>
        </div>

        {/* Child Switcher & Account Controls */}
        <div className="flex items-center gap-1.5" ref={menuRef}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Switch active child profile"
              className="flex min-h-[44px] items-center gap-2 rounded-full bg-tendly-sage px-3.5 py-2 text-sm font-semibold text-tendly-forest transition hover:bg-tendly-green/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-tendly-forest"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-tendly-forest text-xs font-bold text-white">
                {activeChild.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-[82px] truncate">{activeChild.name}</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-tendly-forest">
                {formatAgeLabel(activeAgeMonths)}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-tendly-forest transition-transform ${menuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-[24px] border border-tendly-line bg-white p-2 shadow-pill">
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
            aria-label="Family access and account settings"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-tendly-sage/80 text-tendly-forest transition hover:bg-tendly-sage focus:outline-none focus-visible:ring-2 focus-visible:ring-tendly-forest"
          >
            <Users className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
