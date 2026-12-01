import React, { useMemo, useState } from 'react';
import { PiggyBank, Plus, Minus, Trash2, Sparkles, Calendar } from 'lucide-react';
import { useSchoolOS } from '../../store/SchoolOSContext';
import type { SavingsGoal } from '../../types';
import { formatDateLabel, formatINRCompact, todayISO, toPaise } from '../../utils/money';
import { ScreenHeader } from '../../layout/ScreenHeader';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  ProgressBar,
  inputClass,
} from '../../components/ui/Primitives';
import { Sheet } from '../../components/ui/Dialog';
import { useToast } from '../../components/ui/Toast';

const CONFETTI_COLORS = ['#F5E58B', '#16794C', '#E07A5F', '#3D85C6', '#6B5B95'];

function getSavingPace(goal: SavingsGoal): string | null {
  if (!goal.targetDate || goal.completed) return null;
  const remaining = Math.max(0, goal.targetPaise - goal.savedPaise);
  if (remaining === 0) return null;

  const today = new Date(todayISO() + 'T00:00:00').getTime();
  const target = new Date(goal.targetDate + 'T00:00:00').getTime();
  const daysLeft = Math.max(1, Math.ceil((target - today) / (1000 * 60 * 60 * 24)));
  const daily = Math.ceil(remaining / daysLeft);
  const weekly = Math.ceil(remaining / Math.max(1, daysLeft / 7));
  return `${formatINRCompact(daily)}/day · ${formatINRCompact(weekly)}/week (${daysLeft}d left)`;
}

export const SavingsScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { store, addSavingsGoal, updateSavingsAmount, deleteSavingsGoal } = useSchoolOS();
  const { showToast } = useToast();

  const [newSheetOpen, setNewSheetOpen] = useState(false);
  const [adjustGoal, setAdjustGoal] = useState<{ goal: SavingsGoal; mode: 'add' | 'withdraw' } | null>(null);
  const [adjustAmountStr, setAdjustAmountStr] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [celebratingId, setCelebratingId] = useState<string | null>(null);

  // New goal form
  const [name, setName] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [initialStr, setInitialStr] = useState('');
  const [targetDate, setTargetDate] = useState('');

  const totalSavedPaise = useMemo(
    () => store.savingsGoals.reduce((s, g) => s + g.savedPaise, 0),
    [store.savingsGoals]
  );

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPaise = toPaise(targetStr);
    const savedPaise = toPaise(initialStr || '0');
    if (!name.trim() || targetPaise <= 0) return;
    addSavingsGoal({
      name: name.trim(),
      targetPaise,
      savedPaise,
      targetDate: targetDate || undefined,
    });
    setName('');
    setTargetStr('');
    setInitialStr('');
    setTargetDate('');
    setNewSheetOpen(false);
    showToast('Savings goal created');
  };

  const handleAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustGoal) return;
    const paise = toPaise(adjustAmountStr);
    if (paise <= 0) return;

    const delta = adjustGoal.mode === 'add' ? paise : -paise;
    const { justCompleted } = updateSavingsAmount(adjustGoal.goal.id, delta);
    if (justCompleted) {
      setCelebratingId(adjustGoal.goal.id);
      showToast(`Goal completed: ${adjustGoal.goal.name}!`);
      setTimeout(() => setCelebratingId(null), 1600);
    } else {
      showToast(adjustGoal.mode === 'add' ? 'Added to goal' : 'Withdrawn from goal');
    }
    setAdjustGoal(null);
    setAdjustAmountStr('');
  };

  return (
    <div>
      <ScreenHeader
        title="Savings Goals"
        subtitle="Allocations separate from expenses"
        onBack={onBack}
        right={
          <Button size="sm" onClick={() => setNewSheetOpen(true)}>
            <Plus className="h-4 w-4" />
            New goal
          </Button>
        }
      />

      <div className="space-y-4 p-4">
        {/* Total Saved Card */}
        <div className="rounded-2xl bg-butter p-4 text-charcoal">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-charcoal/80">Total allocated</span>
            <PiggyBank className="h-5 w-5 text-charcoal/75" />
          </div>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums">
            {formatINRCompact(totalSavedPaise)}
          </p>
          <p className="mt-1 text-[11px] text-charcoal/75">
            {store.savingsGoals.filter((g) => g.completed).length} of {store.savingsGoals.length} goals completed
          </p>
        </div>

        {/* Goals List */}
        {store.savingsGoals.length === 0 ? (
          <EmptyState
            icon={<PiggyBank className="h-6 w-6" />}
            title="No savings goals yet"
            description="Create a goal bucket for gadgets, trips, or books."
            action={
              <Button size="sm" onClick={() => setNewSheetOpen(true)}>
                <Plus className="h-4 w-4" /> New goal
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {store.savingsGoals.map((goal) => {
              const pct = goal.targetPaise > 0
                ? Math.min(100, Math.round((goal.savedPaise / goal.targetPaise) * 100))
                : 0;
              const remaining = Math.max(0, goal.targetPaise - goal.savedPaise);
              const pace = getSavingPace(goal);

              return (
                <Card key={goal.id} className="relative overflow-hidden space-y-3">
                  {celebratingId === goal.id && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 flex justify-around">
                      {CONFETTI_COLORS.map((c, idx) => (
                        <span
                          key={idx}
                          className="confetti-piece h-2.5 w-2.5 rounded-sm"
                          style={{ backgroundColor: c, animationDelay: `${idx * 60}ms` }}
                        />
                      ))}
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-base font-bold text-charcoal">
                          {goal.name}
                        </h3>
                        {goal.completed && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-success-bg px-2 py-0.5 text-[10px] font-bold text-success">
                            <Sparkles className="h-3 w-3" /> Done
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted tabular-nums">
                        {formatINRCompact(goal.savedPaise)} of {formatINRCompact(goal.targetPaise)} ({pct}%)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteId(goal.id)}
                      aria-label={`Delete ${goal.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-danger-bg hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <ProgressBar
                    value={goal.savedPaise}
                    max={goal.targetPaise}
                    colorClass={goal.completed ? 'bg-success' : 'bg-butter'}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                    <span>
                      {goal.completed
                        ? 'Target reached!'
                        : `${formatINRCompact(remaining)} remaining`}
                    </span>
                    {goal.targetDate && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        By {formatDateLabel(goal.targetDate)}
                      </span>
                    )}
                  </div>

                  {pace && (
                    <p className="rounded-xl bg-cream px-3 py-2 text-[11px] font-medium text-charcoal tabular-nums">
                      Pace needed: {pace}
                    </p>
                  )}

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      fullWidth
                      onClick={() => {
                        setAdjustAmountStr('100');
                        setAdjustGoal({ goal, mode: 'add' });
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add money
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      fullWidth
                      disabled={goal.savedPaise <= 0}
                      onClick={() => {
                        setAdjustAmountStr('100');
                        setAdjustGoal({ goal, mode: 'withdraw' });
                      }}
                    >
                      <Minus className="h-3.5 w-3.5" /> Withdraw
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* New Goal Sheet */}
      <Sheet open={newSheetOpen} onClose={() => setNewSheetOpen(false)} title="New savings goal">
        <form onSubmit={handleCreateGoal} className="space-y-4">
          <Field label="Goal name">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Casio Watch"
              required
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target (₹)">
              <input
                type="number"
                step="0.01"
                min="1"
                value={targetStr}
                onChange={(e) => setTargetStr(e.target.value)}
                placeholder="2000"
                required
                className={`${inputClass} tabular-nums`}
              />
            </Field>
            <Field label="Already saved (₹)" hint="Optional">
              <input
                type="number"
                step="0.01"
                min="0"
                value={initialStr}
                onChange={(e) => setInitialStr(e.target.value)}
                placeholder="0"
                className={`${inputClass} tabular-nums`}
              />
            </Field>
          </div>
          <Field label="Target date" hint="Optional">
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Button type="submit" fullWidth>
            Create goal
          </Button>
        </form>
      </Sheet>

      {/* Add / Withdraw Sheet */}
      <Sheet
        open={Boolean(adjustGoal)}
        onClose={() => setAdjustGoal(null)}
        title={adjustGoal?.mode === 'add' ? 'Add to savings' : 'Withdraw from savings'}
      >
        {adjustGoal && (
          <form onSubmit={handleAdjust} className="space-y-4">
            <p className="text-xs text-muted">
              Goal: <span className="font-semibold text-charcoal">{adjustGoal.goal.name}</span>
            </p>
            <Field label="Amount (₹)">
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={adjustAmountStr}
                onChange={(e) => setAdjustAmountStr(e.target.value)}
                required
                autoFocus
                className={`${inputClass} tabular-nums`}
              />
            </Field>
            <div className="flex gap-2">
              {[50, 100, 200, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAdjustAmountStr(String(preset))}
                  className="flex-1 rounded-xl border border-border bg-cream py-2 text-xs font-semibold text-charcoal hover:bg-butter/40 cursor-pointer tabular-nums"
                >
                  ₹{preset}
                </button>
              ))}
            </div>
            <Button type="submit" fullWidth>
              {adjustGoal.mode === 'add' ? 'Add amount' : 'Withdraw amount'}
            </Button>
          </form>
        )}
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            deleteSavingsGoal(deleteId);
            showToast('Savings goal deleted');
          }
        }}
        title="Delete savings goal?"
        description="This goal bucket will be removed."
        confirmLabel="Delete"
      />
    </div>
  );
};
