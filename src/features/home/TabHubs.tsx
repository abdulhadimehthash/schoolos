import React, { useState } from 'react';
import { ChevronRight, RotateCcw, ShieldCheck, Sparkles, BedDouble, GraduationCap } from 'lucide-react';
import { APP_TILES } from './HomeScreen';
import type { FeatureRoute } from '../../types';
import { useSchoolOS } from '../../store/SchoolOSContext';
import { formatINR } from '../../utils/money';
import { Button, Card, ConfirmDialog } from '../../components/ui/Primitives';
import { useToast } from '../../components/ui/Toast';

const FEATURE_DESCRIPTIONS: Record<FeatureRoute, string> = {
  wallet: 'Track pocket money, daily expenses & category budgets',
  'split-bill': 'Split food & outings with minimum settlements',
  savings: 'Goal buckets for headphones, trips & gadgets',
  borrow: 'Track money & items borrowed or lent to friends',
  'group-funds': 'Class trips, farewell & fest collection pools',
  findit: 'Report lost or found items across campus',
  'mess-menu': 'Weekly Kerala hostel menu & meal ratings',
  complaints: 'Log room, water, Wi-Fi & mess maintenance issues',
  roommates: 'Shared room B-204 expenses & monthly settle-up',
};

const TabFeatureList: React.FC<{
  title: string;
  subtitle: string;
  featureIds: FeatureRoute[];
  onOpenFeature: (f: FeatureRoute) => void;
}> = ({ title, subtitle, featureIds, onOpenFeature }) => {
  const tiles = APP_TILES.filter((t) => featureIds.includes(t.id));

  return (
    <div className="px-4 pt-5 pb-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        SCHOOLOS MODULE
      </p>
      <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-charcoal">
        {title}
      </h1>
      <p className="mt-1 text-xs text-muted">{subtitle}</p>

      <div className="mt-5 space-y-2.5">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onOpenFeature(tile.id)}
              className="flex min-h-[72px] w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-transform active:scale-[0.99] cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tile.chipClass}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[15px] font-bold text-charcoal">{tile.label}</p>
                  <p className="truncate text-xs text-muted">{FEATURE_DESCRIPTIONS[tile.id]}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const MoneyTabScreen: React.FC<{ onOpenFeature: (f: FeatureRoute) => void }> = ({
  onOpenFeature,
}) => (
  <TabFeatureList
    title="Money"
    subtitle="Pocket money, shared bills, savings & class funds."
    featureIds={['wallet', 'split-bill', 'savings', 'borrow', 'group-funds']}
    onOpenFeature={onOpenFeature}
  />
);

export const CampusTabScreen: React.FC<{ onOpenFeature: (f: FeatureRoute) => void }> = ({
  onOpenFeature,
}) => (
  <TabFeatureList
    title="Campus"
    subtitle="Campus utilities and lost & found recovery."
    featureIds={['findit']}
    onOpenFeature={onOpenFeature}
  />
);

export const HostelTabScreen: React.FC<{ onOpenFeature: (f: FeatureRoute) => void }> = ({
  onOpenFeature,
}) => (
  <TabFeatureList
    title="Hostel"
    subtitle="Mess menu, maintenance complaints & Room B-204."
    featureIds={['mess-menu', 'complaints', 'roommates']}
    onOpenFeature={onOpenFeature}
  />
);

export const ProfileTabScreen: React.FC = () => {
  const { store, walletBalancePaise, resetDemoData } = useSchoolOS();
  const { showToast } = useToast();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="px-4 pt-5 pb-6 space-y-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          STUDENT PROFILE
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-charcoal">
          {store.profile.name}
        </h1>
      </div>

      {/* Student ID Card */}
      <div className="rounded-2xl bg-butter p-5 text-charcoal">
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-charcoal font-display text-2xl font-bold text-butter">
            {store.profile.name.charAt(0)}
          </div>
          <div>
            <p className="font-display text-lg font-bold">{store.profile.name}</p>
            <p className="text-xs font-medium text-charcoal/80">
              {store.profile.grade} · {store.profile.stream}
            </p>
            <p className="mt-0.5 text-xs font-medium text-charcoal/75">
              {store.profile.school}
            </p>
          </div>
        </div>

        <div className="my-4 border-t border-charcoal/12" />

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="flex items-center gap-2">
            <BedDouble className="h-4 w-4 text-charcoal/75" />
            <span>
              {store.profile.residence} · Room {store.profile.room}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-charcoal/75" />
            <span className="tabular-nums">Balance {formatINR(walletBalancePaise)}</span>
          </div>
        </div>
      </div>

      <Card className="space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-4 w-4 text-success" />
          <p className="text-sm font-semibold text-charcoal">Local-only demo mode</p>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          All data is stored locally in your browser via <code className="rounded bg-cream px-1 py-0.5">localStorage</code> (<code className="rounded bg-cream px-1 py-0.5">schoolos_v1</code>). No real payments, bank links, or external syncing are active.
        </p>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-4 w-4 text-warning" />
          <p className="text-sm font-semibold text-charcoal">About schoolOS</p>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          Built for Plus One & Plus Two students in Kerala — solving everyday money, shared expenses, group funds, lost & found, and hostel life in one minimal workspace.
        </p>
      </Card>

      <Button
        variant="danger"
        fullWidth
        onClick={() => setConfirmReset(true)}
      >
        <RotateCcw className="h-4 w-4" />
        Reset Demo Data
      </Button>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
          showToast('Demo data restored to defaults');
        }}
        title="Reset demo data?"
        description="This will erase any changes you made and restore Adithyan's default seeded data."
        confirmLabel="Reset data"
      />
    </div>
  );
};
