import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Pencil, ArrowDownLeft, ArrowUpRight, Wallet as WalletIcon } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useSchoolOS } from '../../store/SchoolOSContext';
import type { WalletCategory, WalletTransaction } from '../../types';
import {
  formatDateLabel,
  formatINR,
  formatINRCompact,
  isSameMonth,
  isWithinDays,
  todayISO,
  toPaise,
} from '../../utils/money';
import { ScreenHeader } from '../../layout/ScreenHeader';
import {
  Button,
  Card,
  Chip,
  ConfirmDialog,
  EmptyState,
  Field,
  inputClass,
} from '../../components/ui/Primitives';
import { Sheet } from '../../components/ui/Dialog';
import { useToast } from '../../components/ui/Toast';

const CATEGORIES: WalletCategory[] = [
  'Food',
  'Transportation',
  'Stationery',
  'School',
  'Entertainment',
  'Mobile recharge',
  'Hostel',
  'Other',
];

const CATEGORY_COLORS: Record<WalletCategory, string> = {
  Food: '#E07A5F',
  Transportation: '#3D85C6',
  Stationery: '#E6B83A',
  School: '#6B5B95',
  Entertainment: '#2A9D8F',
  'Mobile recharge': '#457B9D',
  Hostel: '#C95D63',
  Other: '#8C8980',
};

export const WalletScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const {
    store,
    walletBalancePaise,
    totalIncomePaise,
    totalExpensesPaise,
    addWalletTransaction,
    updateWalletTransaction,
    deleteWalletTransaction,
  } = useSchoolOS();
  const { showToast } = useToast();

  const [categoryFilter, setCategoryFilter] = useState<'All' | WalletCategory>('All');
  const [rangeFilter, setRangeFilter] = useState<'all' | 'week' | 'month'>('all');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<WalletTransaction | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form state
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [category, setCategory] = useState<WalletCategory>('Food');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const openAddSheet = () => {
    setEditingTx(null);
    setTxType('expense');
    setTitle('');
    setAmountStr('');
    setCategory('Food');
    setDate(todayISO());
    setNote('');
    setFormError('');
    setSheetOpen(true);
  };

  const openEditSheet = (tx: WalletTransaction) => {
    setEditingTx(tx);
    setTxType(tx.type);
    setTitle(tx.title);
    setAmountStr((tx.amountPaise / 100).toString());
    setCategory(tx.category);
    setDate(tx.date);
    setNote(tx.note ?? '');
    setFormError('');
    setSheetOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = toPaise(amountStr);
    if (!title.trim()) {
      setFormError('Please enter a title.');
      return;
    }
    if (paise <= 0) {
      setFormError('Enter an amount greater than ₹0.');
      return;
    }

    if (editingTx) {
      updateWalletTransaction(editingTx.id, {
        type: txType,
        title: title.trim(),
        amountPaise: paise,
        category,
        date,
        note: note.trim() || undefined,
      });
      showToast('Transaction updated');
    } else {
      addWalletTransaction({
        type: txType,
        title: title.trim(),
        amountPaise: paise,
        category,
        date,
        note: note.trim() || undefined,
      });
      showToast(txType === 'income' ? 'Income added' : 'Expense added');
    }
    setSheetOpen(false);
  };

  const weeklyExpensePaise = useMemo(
    () =>
      store.walletTransactions
        .filter((t) => t.type === 'expense' && isWithinDays(t.date, 7))
        .reduce((s, t) => s + t.amountPaise, 0),
    [store.walletTransactions]
  );

  const monthlyExpensePaise = useMemo(
    () =>
      store.walletTransactions
        .filter((t) => t.type === 'expense' && isSameMonth(t.date))
        .reduce((s, t) => s + t.amountPaise, 0),
    [store.walletTransactions]
  );

  const filteredTx = useMemo(() => {
    return store.walletTransactions
      .filter((t) => (categoryFilter === 'All' ? true : t.category === categoryFilter))
      .filter((t) => {
        if (rangeFilter === 'week') return isWithinDays(t.date, 7);
        if (rangeFilter === 'month') return isSameMonth(t.date);
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [store.walletTransactions, categoryFilter, rangeFilter]);

  const breakdownData = useMemo(() => {
    const map = new Map<WalletCategory, number>();
    for (const t of filteredTx) {
      if (t.type === 'expense') {
        map.set(t.category, (map.get(t.category) ?? 0) + t.amountPaise);
      }
    }
    return Array.from(map.entries())
      .map(([name, paise]) => ({
        name,
        paise,
        value: Math.round(paise / 100),
        color: CATEGORY_COLORS[name],
      }))
      .sort((a, b) => b.paise - a.paise);
  }, [filteredTx]);

  return (
    <div>
      <ScreenHeader
        title="Wallet"
        subtitle="Pocket money & daily spends"
        onBack={onBack}
        right={
          <Button size="sm" onClick={openAddSheet}>
            <Plus className="h-4 w-4" />
            Add
          </Button>
        }
      />

      <div className="space-y-4 p-4">
        {/* Balance Summary Card */}
        <div className="rounded-2xl bg-butter p-4 text-charcoal">
          <p className="text-xs font-medium text-charcoal/80">Current balance</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums">
            {formatINR(walletBalancePaise)}
          </p>
          <div className="my-3 border-t border-charcoal/12" />
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-charcoal/75">Total income</span>
              <p className="mt-0.5 font-display text-sm font-bold text-success tabular-nums">
                +{formatINRCompact(totalIncomePaise)}
              </p>
            </div>
            <div>
              <span className="text-charcoal/75">Total expenses</span>
              <p className="mt-0.5 font-display text-sm font-bold text-charcoal tabular-nums">
                −{formatINRCompact(totalExpensesPaise)}
              </p>
            </div>
          </div>
        </div>

        {/* Weekly & Monthly Summary */}
        <div className="grid grid-cols-2 gap-2.5">
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted">Last 7 days spent</p>
            <p className="mt-1 font-display text-base font-bold text-charcoal tabular-nums">
              {formatINRCompact(weeklyExpensePaise)}
            </p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[11px] font-medium text-muted">This month spent</p>
            <p className="mt-1 font-display text-base font-bold text-charcoal tabular-nums">
              {formatINRCompact(monthlyExpensePaise)}
            </p>
          </Card>
        </div>

        {/* Spending Breakdown Chart */}
        {breakdownData.length > 0 && (
          <Card>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-charcoal">Spending breakdown</h2>
              <span className="text-[11px] text-muted">By category</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-32 w-32 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdownData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={34}
                      outerRadius={54}
                      paddingAngle={2}
                      strokeWidth={0}
                    >
                      {breakdownData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Spent']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E4E1D8',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                {breakdownData.slice(0, 4).map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate text-charcoal">{item.name}</span>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums text-charcoal">
                      {formatINRCompact(item.paise)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}

        {/* Filters */}
        <div className="space-y-2">
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {(['all', 'week', 'month'] as const).map((r) => (
              <Chip
                key={r}
                active={rangeFilter === r}
                onClick={() => setRangeFilter(r)}
              >
                {r === 'all' ? 'All dates' : r === 'week' ? 'Last 7 days' : 'This month'}
              </Chip>
            ))}
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            <Chip
              active={categoryFilter === 'All'}
              onClick={() => setCategoryFilter('All')}
            >
              All categories
            </Chip>
            {CATEGORIES.map((c) => (
              <Chip
                key={c}
                active={categoryFilter === c}
                onClick={() => setCategoryFilter(c)}
              >
                {c}
              </Chip>
            ))}
          </div>
        </div>

        {/* Transactions List */}
        <div>
          <h2 className="mb-2.5 font-display text-sm font-bold text-charcoal">
            Transactions ({filteredTx.length})
          </h2>
          {filteredTx.length === 0 ? (
            <EmptyState
              icon={<WalletIcon className="h-6 w-6" />}
              title="No transactions here"
              description="Try another filter or add a new income or expense entry."
              action={
                <Button size="sm" onClick={openAddSheet}>
                  <Plus className="h-4 w-4" /> Add transaction
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {filteredTx.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-2 px-3.5 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        tx.type === 'income' ? 'bg-success-bg text-success' : 'bg-cream text-charcoal'
                      }`}
                    >
                      {tx.type === 'income' ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-charcoal">{tx.title}</p>
                      <p className="truncate text-[11px] text-muted">
                        {tx.category} · {formatDateLabel(tx.date)}
                        {tx.note ? ` · ${tx.note}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span
                      className={`mr-1 text-sm font-bold tabular-nums ${
                        tx.type === 'income' ? 'text-success' : 'text-charcoal'
                      }`}
                    >
                      {tx.type === 'income'
                        ? `+${formatINRCompact(tx.amountPaise)}`
                        : `−${formatINRCompact(tx.amountPaise)}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditSheet(tx)}
                      aria-label={`Edit ${tx.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-cream hover:text-charcoal cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(tx.id)}
                      aria-label={`Delete ${tx.title}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-danger-bg hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Transaction Sheet */}
      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingTx ? 'Edit transaction' : 'Add transaction'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-cream p-1">
            {(['expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTxType(t)}
                className={`min-h-[38px] rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  txType === t ? 'bg-card text-charcoal border border-border' : 'text-muted'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <Field label="Title">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={txType === 'expense' ? 'e.g. Canteen lunch' : 'e.g. Pocket money'}
              required
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (₹)">
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                required
                className={`${inputClass} tabular-nums`}
              />
            </Field>
            <Field label="Date">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Category">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as WalletCategory)}
              className={inputClass}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Note" hint="Optional">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Short note..."
              className={inputClass}
            />
          </Field>

          {formError && <p className="text-xs font-medium text-danger">{formError}</p>}

          <Button type="submit" fullWidth>
            {editingTx ? 'Save changes' : 'Save transaction'}
          </Button>
        </form>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            deleteWalletTransaction(deleteId);
            showToast('Transaction deleted');
          }
        }}
        title="Delete transaction?"
        description="This entry will be removed from your Wallet balance and history."
        confirmLabel="Delete"
      />
    </div>
  );
};
