import React, { useMemo, useState } from 'react';
import {
  Bell,
  Wallet,
  Receipt,
  PiggyBank,
  Handshake,
  Users,
  Search,
  Utensils,
  MessageSquareWarning,
  BedDouble,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';
import { useSchoolOS } from '../../store/SchoolOSContext';
import type { FeatureRoute } from '../../types';
import { formatDateLabel, formatINR, formatINRCompact } from '../../utils/money';
import { Sheet } from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Primitives';

interface AppTile {
  id: FeatureRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  chipClass: string;
}

export const APP_TILES: AppTile[] = [
  { id: 'wallet', label: 'Wallet', icon: Wallet, chipClass: 'bg-[#E5F4EC] text-[#227C51]' },
  { id: 'split-bill', label: 'Split Bill', icon: Receipt, chipClass: 'bg-[#E4F4F2] text-[#1D7A72]' },
  { id: 'savings', label: 'Savings', icon: PiggyBank, chipClass: 'bg-[#FBF3CF] text-[#9E7B16]' },
  { id: 'borrow', label: 'Borrow', icon: Handshake, chipClass: 'bg-[#E7F0FB] text-[#2B64A8]' },
  { id: 'group-funds', label: 'Group Funds', icon: Users, chipClass: 'bg-[#EFEAFB] text-[#6949B8]' },
  { id: 'findit', label: 'FindIt', icon: Search, chipClass: 'bg-[#FCEEE0] text-[#B8631B]' },
  { id: 'mess-menu', label: 'Mess Menu', icon: Utensils, chipClass: 'bg-[#F8EAE4] text-[#A84D2E]' },
  { id: 'complaints', label: 'Complaints', icon: MessageSquareWarning, chipClass: 'bg-[#FCE8E8] text-[#B53A3A]' },
  { id: 'roommates', label: 'Roommates', icon: BedDouble, chipClass: 'bg-[#EAEBFB] text-[#454BA8]' },
];

interface ActivityItem {
  id: string;
  title: string;
  subtitle: string;
  rightText: string;
  rightTone: 'neutral' | 'positive' | 'negative';
  icon: 'out' | 'in' | 'search';
  feature: FeatureRoute;
  sortDate: string;
}

export const HomeScreen: React.FC<{
  onOpenFeature: (feature: FeatureRoute) => void;
  onOpenProfile: () => void;
}> = ({ onOpenFeature, onOpenProfile }) => {
  const {
    store,
    walletBalancePaise,
    monthlyExpensesPaise,
    pendingSettlementsPaise,
    unreadNotificationsCount,
    markAllNotificationsRead,
  } = useSchoolOS();

  const [notifOpen, setNotifOpen] = useState(false);

  const recentActivity = useMemo<ActivityItem[]>(() => {
    const items: ActivityItem[] = [];
    const myId = store.profile.id;

    // Latest split expense involving Adithyan
    for (const exp of store.splitExpenses.slice(0, 3)) {
      const myShare = exp.shares.find((s) => s.participantId === myId)?.amountPaise ?? 0;
      const isPayer = exp.paidById === myId;
      const group = store.splitGroups.find((g) => g.id === exp.groupId);
      const feature: FeatureRoute = group?.kind === 'roommates' ? 'roommates' : 'split-bill';
      const net = isPayer ? exp.amountPaise - myShare : -myShare;
      items.push({
        id: `act_${exp.id}`,
        title: exp.title,
        subtitle: `${formatDateLabel(exp.date)} · ${feature === 'roommates' ? 'Roommates' : 'Split Bill'}`,
        rightText: net >= 0 ? `+${formatINRCompact(net)}` : formatINRCompact(net),
        rightTone: net >= 0 ? 'positive' : 'neutral',
        icon: net >= 0 ? 'in' : 'out',
        feature,
        sortDate: exp.date,
      });
    }

    // Latest FindIt lost/found items
    for (const fi of store.findItItems.slice(0, 2)) {
      items.push({
        id: `act_${fi.id}`,
        title: `${fi.type === 'lost' ? 'Lost' : 'Found'} ${fi.name.toLowerCase()}`,
        subtitle: `${fi.location} · FindIt`,
        rightText: fi.rewardPaise > 0 ? `${formatINRCompact(fi.rewardPaise)} reward` : fi.stage === 'resolved' ? 'Resolved' : 'No reward',
        rightTone: fi.rewardPaise > 0 ? 'positive' : 'neutral',
        icon: 'search',
        feature: 'findit',
        sortDate: fi.date,
      });
    }

    // Latest wallet transaction
    if (store.walletTransactions[0]) {
      const tx = store.walletTransactions[0];
      items.push({
        id: `act_${tx.id}`,
        title: tx.title,
        subtitle: `${formatDateLabel(tx.date)} · Wallet`,
        rightText: tx.type === 'income' ? `+${formatINRCompact(tx.amountPaise)}` : `−${formatINRCompact(tx.amountPaise)}`,
        rightTone: tx.type === 'income' ? 'positive' : 'neutral',
        icon: tx.type === 'income' ? 'in' : 'out',
        feature: 'wallet',
        sortDate: tx.date,
      });
    }

    return items
      .sort((a, b) => b.sortDate.localeCompare(a.sortDate))
      .slice(0, 4);
  }, [store.splitExpenses, store.splitGroups, store.findItItems, store.walletTransactions, store.profile.id]);

  return (
    <div className="px-4 pt-3 pb-4">
      {/* Top Bar */}
      <header className="flex items-center justify-between py-1">
        <div className="font-display text-[22px] font-bold tracking-tight text-charcoal">
          schoolOS<span className="text-[#E6C53B]">.</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNotifOpen(true)}
            aria-label="Notifications"
            className="relative flex h-11 w-11 items-center justify-center rounded-full text-charcoal transition-colors hover:bg-card cursor-pointer"
          >
            <Bell className="h-5 w-5" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-danger ring-2 ring-cream" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Open profile"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-butter font-display text-sm font-bold text-charcoal transition-transform active:scale-95 cursor-pointer"
          >
            {store.profile.name.charAt(0).toUpperCase()}
          </button>
        </div>
      </header>

      {/* Hero Greeting */}
      <section className="mt-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          YOUR STUDENT WORKSPACE
        </p>
        <h1 className="mt-1 font-display text-[28px] font-bold leading-tight tracking-tight text-charcoal">
          Student life, sorted.
        </h1>
        <p className="mt-1 text-[13px] text-muted">
          Everything you need. All in one place.
        </p>
      </section>

      {/* Butter Yellow Balance Card */}
      <section className="mt-4 rounded-2xl bg-butter p-5 text-charcoal">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-charcoal/80">Available balance</span>
          <Wallet className="h-[18px] w-[18px] text-charcoal/75" />
        </div>
        <div className="mt-1 font-display text-[32px] font-bold leading-none tracking-tight tabular-nums">
          {formatINR(walletBalancePaise)}
        </div>

        <div className="my-4 border-t border-charcoal/12" />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-[11px] font-medium text-charcoal/75">Monthly expenses</p>
            <p className="mt-0.5 font-display text-base font-bold tabular-nums">
              {formatINRCompact(monthlyExpensesPaise)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-charcoal/75">Pending settlements</p>
            <p className="mt-0.5 font-display text-base font-bold tabular-nums">
              {formatINRCompact(pendingSettlementsPaise)}
            </p>
          </div>
        </div>
      </section>

      {/* Your Apps 3x3 Grid */}
      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-[17px] font-bold tracking-tight text-charcoal">
            Your apps
          </h2>
          <span className="text-xs font-medium text-muted">9 tools</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {APP_TILES.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => onOpenFeature(tile.id)}
                className="flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card px-2 py-3 text-center transition-transform active:scale-[0.96] hover:border-charcoal/25 cursor-pointer"
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tile.chipClass}`}>
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="text-xs font-semibold tracking-tight text-charcoal">
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Activity */}
      <section className="mt-6">
        <h2 className="mb-3 font-display text-[17px] font-bold tracking-tight text-charcoal">
          Recent activity
        </h2>

        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {recentActivity.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenFeature(item.feature)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-cream/60 active:bg-cream cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cream text-muted">
                  {item.icon === 'in' && <ArrowDownLeft className="h-4 w-4 text-success" />}
                  {item.icon === 'out' && <ArrowUpRight className="h-4 w-4 text-muted" />}
                  {item.icon === 'search' && <Search className="h-4 w-4 text-[#B8631B]" />}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-charcoal">{item.title}</p>
                  <p className="truncate text-[11px] text-muted">{item.subtitle}</p>
                </div>
              </div>
              <span
                className={`shrink-0 text-[13px] font-semibold tabular-nums ${
                  item.rightTone === 'positive' ? 'text-success' : 'text-charcoal'
                }`}
              >
                {item.rightText}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Notifications Bottom Sheet */}
      <Sheet open={notifOpen} onClose={() => setNotifOpen(false)} title="Notifications">
        <div className="space-y-3">
          {store.notifications.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">You’re all caught up.</p>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted">
                  {unreadNotificationsCount} unread
                </span>
                {unreadNotificationsCount > 0 && (
                  <Button variant="ghost" size="sm" onClick={markAllNotificationsRead}>
                    Mark all read
                  </Button>
                )}
              </div>
              <div className="space-y-2">
                {store.notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onOpenFeature(n.feature);
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      n.read ? 'border-border bg-cream/40' : 'border-butter bg-butter-soft/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-charcoal">{n.title}</p>
                      {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-danger" />}
                    </div>
                    <p className="mt-1 text-xs text-muted">{n.subtitle}</p>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </Sheet>
    </div>
  );
};
