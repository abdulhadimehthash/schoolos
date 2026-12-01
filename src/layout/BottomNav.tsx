import React from 'react';
import { Home, Wallet, School, BedDouble, User } from 'lucide-react';
import type { TabRoute } from '../types';

const NAV_ITEMS: { id: TabRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'money', label: 'Money', icon: Wallet },
  { id: 'campus', label: 'Campus', icon: School },
  { id: 'hostel', label: 'Hostel', icon: BedDouble },
  { id: 'profile', label: 'Profile', icon: User },
];

export const BottomNav: React.FC<{
  activeTab: TabRoute;
  onSelect: (tab: TabRoute) => void;
}> = ({ activeTab, onSelect }) => (
  <nav
    aria-label="Primary navigation"
    className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] border-t border-border bg-card/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]"
  >
    <div className="grid grid-cols-5 px-2 py-1.5">
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            aria-current={active ? 'page' : undefined}
            className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl transition-transform active:scale-95 cursor-pointer"
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                active ? 'bg-butter text-charcoal' : 'text-muted'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <span
              className={`text-[11px] leading-none ${
                active ? 'font-semibold text-charcoal' : 'font-medium text-muted'
              }`}
            >
              {label}
            </span>
          </button>
        );
      })}
    </div>
  </nav>
);
