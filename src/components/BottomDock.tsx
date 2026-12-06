import React from 'react';
import { Clock3, Home, ScanBarcode, Sparkles } from 'lucide-react';
import type { AppTab } from '../types/tendly';

interface BottomDockProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

const TABS: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'scan', label: 'Scan', icon: ScanBarcode },
  { id: 'history', label: 'History', icon: Clock3 },
  { id: 'ai', label: 'Tendly AI', icon: Sparkles },
];

export const BottomDock: React.FC<BottomDockProps> = ({ activeTab, onChangeTab }) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="sticky bottom-3 z-30 mx-auto mt-auto w-[calc(100%-2rem)] max-w-[396px] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 gap-1 rounded-full border border-white/90 bg-white/88 p-1.5 shadow-pill backdrop-blur-xl">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-[11px] font-semibold transition active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-tendly-forest ${
                active
                  ? 'bg-tendly-sage text-tendly-forest shadow-sm'
                  : 'text-tendly-muted hover:bg-tendly-canvas hover:text-tendly-ink'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
