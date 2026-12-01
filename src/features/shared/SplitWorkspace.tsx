import React, { useMemo, useState } from 'react';
import {
  Plus,
  CheckCircle2,
  ArrowRight,
  Trash2,
  UserPlus,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { useSchoolOS } from '../../store/SchoolOSContext';
import type { SplitMode, SplitShare } from '../../types';
import { formatDateLabel, formatINRCompact, todayISO, toPaise } from '../../utils/money';
import {
  computeEqualSplit,
  computeNetBalances,
  computePercentSplit,
  simplifySettlements,
  validateCustomSplit,
} from '../../utils/split';
import { ScreenHeader } from '../../layout/ScreenHeader';
import {
  Button,
  Card,
  Chip,
  ConfirmDialog,
  EmptyState,
  Field,
  Tabs,
  inputClass,
} from '../../components/ui/Primitives';
import { Modal, Sheet } from '../../components/ui/Dialog';
import { useToast } from '../../components/ui/Toast';

interface SplitWorkspaceProps {
  kind: 'split' | 'roommates';
  title: string;
  subtitle: string;
  onBack: () => void;
}

export const SplitWorkspace: React.FC<SplitWorkspaceProps> = ({
  kind,
  title,
  subtitle,
  onBack,
}) => {
  const {
    store,
    getFriendName,
    addFriend,
    addSplitGroup,
    addSplitExpense,
    deleteSplitExpense,
    recordSettlement,
  } = useSchoolOS();
  const { showToast } = useToast();
  const myId = store.profile.id;

  const groups = useMemo(
    () => store.splitGroups.filter((g) => g.kind === kind),
    [store.splitGroups, kind]
  );

  const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id ?? '');
  const activeGroup = groups.find((g) => g.id === selectedGroupId) ?? groups[0];

  const [activeTab, setActiveTab] = useState<'settle' | 'expenses' | 'history'>('settle');

  // Sheets & Modals
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [groupSheetOpen, setGroupSheetOpen] = useState(false);
  const [settleModal, setSettleModal] = useState<{
    fromId: string;
    toId: string;
    amountPaise: number;
  } | null>(null);
  const [logToWallet, setLogToWallet] = useState(true);
  const [deleteExpId, setDeleteExpId] = useState<string | null>(null);

  // Add Expense Form
  const [expTitle, setExpTitle] = useState('');
  const [expAmountStr, setExpAmountStr] = useState('');
  const [paidById, setPaidById] = useState(myId);
  const [expDate, setExpDate] = useState(todayISO());
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [percentAmounts, setPercentAmounts] = useState<Record<string, string>>({});
  const [expError, setExpError] = useState('');

  // Add Group / Roommate Form
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupMembers, setNewGroupMembers] = useState<string[]>([myId]);
  const [newFriendInput, setNewFriendInput] = useState('');

  const groupExpenses = useMemo(
    () =>
      activeGroup
        ? store.splitExpenses
            .filter((e) => e.groupId === activeGroup.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [store.splitExpenses, activeGroup]
  );

  const groupSettlements = useMemo(
    () =>
      activeGroup
        ? store.settlements
            .filter((s) => s.groupId === activeGroup.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [store.settlements, activeGroup]
  );

  const netBalances = useMemo(() => {
    if (!activeGroup) return {};
    return computeNetBalances(groupExpenses, groupSettlements, activeGroup.participantIds);
  }, [activeGroup, groupExpenses, groupSettlements]);

  const simplified = useMemo(() => simplifySettlements(netBalances), [netBalances]);

  const { youOwePaise, owedToYouPaise, totalGroupSpendPaise } = useMemo(() => {
    let owe = 0;
    let owed = 0;
    for (const s of simplified) {
      if (s.fromId === myId) owe += s.amountPaise;
      if (s.toId === myId) owed += s.amountPaise;
    }
    const total = groupExpenses.reduce((sum, e) => sum + e.amountPaise, 0);
    return { youOwePaise: owe, owedToYouPaise: owed, totalGroupSpendPaise: total };
  }, [simplified, groupExpenses, myId]);

  const openAddExpense = () => {
    if (!activeGroup) return;
    setExpTitle('');
    setExpAmountStr('');
    setPaidById(myId);
    setExpDate(todayISO());
    setSplitMode('equal');
    setSelectedParticipants(activeGroup.participantIds);
    const initCustom: Record<string, string> = {};
    const initPct: Record<string, string> = {};
    const evenPct = activeGroup.participantIds.length
      ? (100 / activeGroup.participantIds.length).toFixed(1)
      : '0';
    for (const id of activeGroup.participantIds) {
      initCustom[id] = '';
      initPct[id] = evenPct;
    }
    setCustomAmounts(initCustom);
    setPercentAmounts(initPct);
    setExpError('');
    setExpenseSheetOpen(true);
  };

  const totalPaisePreview = toPaise(expAmountStr);

  const liveSplitPreview = useMemo(() => {
    if (selectedParticipants.length === 0 || totalPaisePreview <= 0) {
      return { shares: [] as SplitShare[], isValid: false, hint: 'Select participants and enter an amount.' };
    }
    if (splitMode === 'equal') {
      const shares = computeEqualSplit(totalPaisePreview, selectedParticipants);
      return { shares, isValid: true, hint: '' };
    }
    if (splitMode === 'custom') {
      const shares: SplitShare[] = selectedParticipants.map((id) => ({
        participantId: id,
        amountPaise: toPaise(customAmounts[id] || '0'),
      }));
      const check = validateCustomSplit(totalPaisePreview, shares);
      let hint = '';
      if (check.remainingPaise > 0) hint = `${formatINRCompact(check.remainingPaise)} remaining to assign`;
      else if (check.remainingPaise < 0) hint = `${formatINRCompact(Math.abs(check.remainingPaise))} over total`;
      return { shares, isValid: check.isValid, hint };
    }
    const entries = selectedParticipants.map((id) => ({
      participantId: id,
      percent: parseFloat(percentAmounts[id] || '0') || 0,
    }));
    const pctResult = computePercentSplit(totalPaisePreview, entries);
    const diff = Math.round((100 - pctResult.totalPercent) * 100) / 100;
    const hint = pctResult.isValid
      ? ''
      : diff > 0
        ? `${diff}% remaining`
        : `${Math.abs(diff)}% over 100%`;
    return { shares: pctResult.shares, isValid: pctResult.isValid, hint };
  }, [splitMode, selectedParticipants, totalPaisePreview, customAmounts, percentAmounts]);

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    if (!expTitle.trim()) {
      setExpError('Please enter an expense title.');
      return;
    }
    if (totalPaisePreview <= 0) {
      setExpError('Enter an amount greater than ₹0.');
      return;
    }
    if (!liveSplitPreview.isValid) {
      setExpError(liveSplitPreview.hint || 'Split shares do not match total.');
      return;
    }

    addSplitExpense({
      groupId: activeGroup.id,
      title: expTitle.trim(),
      amountPaise: totalPaisePreview,
      paidById,
      splitMode,
      shares: liveSplitPreview.shares,
      date: expDate,
    });
    showToast('Expense split & balances updated');
    setExpenseSheetOpen(false);
  };

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || newGroupMembers.length < 2) return;
    const g = addSplitGroup(newGroupName.trim(), newGroupMembers, kind);
    setSelectedGroupId(g.id);
    setNewGroupName('');
    setGroupSheetOpen(false);
    showToast(`Created "${g.name}"`);
  };

  const handleAddInlineFriend = () => {
    if (!newFriendInput.trim()) return;
    const f = addFriend(newFriendInput.trim(), { isRoommate: kind === 'roommates' });
    if (!newGroupMembers.includes(f.id)) {
      setNewGroupMembers((prev) => [...prev, f.id]);
    }
    setNewFriendInput('');
  };

  const toggleParticipant = (id: string) => {
    setSelectedParticipants((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  return (
    <div>
      <ScreenHeader
        title={title}
        subtitle={subtitle}
        onBack={onBack}
        right={
          <Button size="sm" onClick={openAddExpense} disabled={!activeGroup}>
            <Plus className="h-4 w-4" />
            Add bill
          </Button>
        }
      />

      <div className="space-y-4 p-4">
        {/* Group Switcher */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {groups.map((g) => (
            <Chip
              key={g.id}
              active={activeGroup?.id === g.id}
              onClick={() => setSelectedGroupId(g.id)}
            >
              {g.name}
            </Chip>
          ))}
          <Chip
            onClick={() => {
              setNewGroupName('');
              setNewGroupMembers([myId]);
              setGroupSheetOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            {kind === 'roommates' ? 'New room' : 'New group'}
          </Chip>
        </div>

        {/* Summary Balance Card */}
        {activeGroup && (
          <div className="grid grid-cols-2 gap-2.5">
            <Card className="border-red-200/80 bg-danger-bg/50 p-3.5">
              <p className="text-[11px] font-medium text-danger">You owe</p>
              <p className="mt-1 font-display text-xl font-bold text-danger tabular-nums">
                {formatINRCompact(youOwePaise)}
              </p>
            </Card>
            <Card className="border-emerald-200/80 bg-success-bg/50 p-3.5">
              <p className="text-[11px] font-medium text-success">Owed to you</p>
              <p className="mt-1 font-display text-xl font-bold text-success tabular-nums">
                {formatINRCompact(owedToYouPaise)}
              </p>
            </Card>
          </div>
        )}

        {/* Group Total Spend Strip */}
        {activeGroup && (
          <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs">
            <span className="text-muted">
              {activeGroup.participantIds.length} members · Total group spend
            </span>
            <span className="font-display font-bold text-charcoal tabular-nums">
              {formatINRCompact(totalGroupSpendPaise)}
            </span>
          </div>
        )}

        <Tabs
          activeId={activeTab}
          onChange={(id) => setActiveTab(id as 'settle' | 'expenses' | 'history')}
          tabs={[
            { id: 'settle', label: 'Settle Up', count: simplified.length },
            { id: 'expenses', label: 'Expenses', count: groupExpenses.length },
            { id: 'history', label: 'Settled', count: groupSettlements.length },
          ]}
        />

        {/* TAB 1: SETTLE UP */}
        {activeTab === 'settle' && (
          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-charcoal">
                  Simplified settlements
                </h2>
                <span className="flex items-center gap-1 text-[11px] text-muted">
                  <Sparkles className="h-3 w-3 text-warning" />
                  Minimum transfers
                </span>
              </div>

              {simplified.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle2 className="h-6 w-6 text-success" />}
                  title="All settled up!"
                  description="No pending repayments in this group right now."
                />
              ) : (
                <div className="space-y-2.5">
                  {simplified.map((s) => {
                    const isMyDebt = s.fromId === myId;
                    const isOwedToMe = s.toId === myId;
                    return (
                      <Card
                        key={`${s.fromId}_${s.toId}`}
                        className="flex items-center justify-between gap-3 p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-charcoal">
                            <span className={isMyDebt ? 'text-danger' : ''}>
                              {s.fromId === myId ? 'You' : getFriendName(s.fromId)}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted" />
                            <span className={isOwedToMe ? 'text-success' : ''}>
                              {s.toId === myId ? 'You' : getFriendName(s.toId)}
                            </span>
                          </div>
                          <p
                            className={`mt-0.5 font-display text-base font-bold tabular-nums ${
                              isMyDebt ? 'text-danger' : isOwedToMe ? 'text-success' : 'text-charcoal'
                            }`}
                          >
                            {formatINRCompact(s.amountPaise)}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant={isMyDebt || isOwedToMe ? 'primary' : 'secondary'}
                          onClick={() => {
                            setLogToWallet(isMyDebt || isOwedToMe);
                            setSettleModal(s);
                          }}
                        >
                          Mark paid
                        </Button>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Member Net Balances */}
            {activeGroup && (
              <Card className="space-y-2.5">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-muted">
                  Net balances
                </h3>
                <div className="divide-y divide-border">
                  {activeGroup.participantIds.map((pid) => {
                    const bal = netBalances[pid] ?? 0;
                    return (
                      <div key={pid} className="flex items-center justify-between py-2 text-xs">
                        <span className="font-medium text-charcoal">
                          {pid === myId ? 'Adithyan (You)' : getFriendName(pid)}
                        </span>
                        <span
                          className={`font-semibold tabular-nums ${
                            bal > 1 ? 'text-success' : bal < -1 ? 'text-danger' : 'text-muted'
                          }`}
                        >
                          {bal > 1
                            ? `Gets ${formatINRCompact(bal)}`
                            : bal < -1
                              ? `Owes ${formatINRCompact(-bal)}`
                              : 'Settled'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}
          </div>
        )}

        {/* TAB 2: EXPENSES */}
        {activeTab === 'expenses' && (
          <div className="space-y-2.5">
            {groupExpenses.length === 0 ? (
              <EmptyState
                icon={<Receipt className="h-6 w-6" />}
                title="No shared bills yet"
                description="Tap 'Add bill' to split food, groceries, or room essentials."
                action={
                  <Button size="sm" onClick={openAddExpense}>
                    <Plus className="h-4 w-4" /> Add bill
                  </Button>
                }
              />
            ) : (
              groupExpenses.map((exp) => (
                <Card key={exp.id} className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-charcoal">{exp.title}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        Paid by{' '}
                        <span className="font-semibold text-charcoal">
                          {exp.paidById === myId ? 'You' : getFriendName(exp.paidById)}
                        </span>{' '}
                        · {formatDateLabel(exp.date)} · {exp.splitMode}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-sm font-bold text-charcoal tabular-nums">
                        {formatINRCompact(exp.amountPaise)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDeleteExpId(exp.id)}
                        aria-label={`Delete ${exp.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-danger-bg hover:text-danger cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {exp.shares.map((sh) => (
                      <span
                        key={sh.participantId}
                        className="rounded-lg bg-cream px-2 py-1 text-[11px] text-charcoal tabular-nums"
                      >
                        {sh.participantId === myId ? 'You' : getFriendName(sh.participantId)}:{' '}
                        {formatINRCompact(sh.amountPaise)}
                      </span>
                    ))}
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {/* TAB 3: SETTLEMENT HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-2.5">
            {groupSettlements.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6" />}
                title="No settlement history"
                description="When someone marks a repayment as paid, it will appear here."
              />
            ) : (
              groupSettlements.map((st) => (
                <Card key={st.id} className="flex items-center justify-between gap-3 p-3.5">
                  <div>
                    <p className="text-sm font-semibold text-charcoal">
                      {st.fromId === myId ? 'You' : getFriendName(st.fromId)} paid{' '}
                      {st.toId === myId ? 'You' : getFriendName(st.toId)}
                    </p>
                    <p className="text-[11px] text-muted">
                      {formatDateLabel(st.date)}
                      {st.loggedToWallet ? ' · Logged to Wallet' : ''}
                    </p>
                  </div>
                  <span className="font-display text-sm font-bold text-success tabular-nums">
                    {formatINRCompact(st.amountPaise)}
                  </span>
                </Card>
              ))
            )}
          </div>
        )}
      </div>

      {/* Add Bill Bottom Sheet */}
      <Sheet open={expenseSheetOpen} onClose={() => setExpenseSheetOpen(false)} title="Split a bill">
        <form onSubmit={handleSaveExpense} className="space-y-4">
          <Field label="Description">
            <input
              type="text"
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="e.g. Canteen Biriyani"
              required
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Total amount (₹)">
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={expAmountStr}
                onChange={(e) => setExpAmountStr(e.target.value)}
                placeholder="800"
                required
                className={`${inputClass} tabular-nums`}
              />
            </Field>
            <Field label="Date">
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                required
                className={inputClass}
              />
            </Field>
          </div>

          {activeGroup && (
            <>
              <Field label="Paid by">
                <select
                  value={paidById}
                  onChange={(e) => setPaidById(e.target.value)}
                  className={inputClass}
                >
                  {activeGroup.participantIds.map((id) => (
                    <option key={id} value={id}>
                      {id === myId ? 'Adithyan (You)' : getFriendName(id)}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-charcoal">
                  Split between ({selectedParticipants.length})
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {activeGroup.participantIds.map((id) => (
                    <Chip
                      key={id}
                      active={selectedParticipants.includes(id)}
                      onClick={() => toggleParticipant(id)}
                    >
                      {id === myId ? 'You' : getFriendName(id)}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-charcoal">Split mode</label>
                <Tabs
                  activeId={splitMode}
                  onChange={(m) => setSplitMode(m as SplitMode)}
                  tabs={[
                    { id: 'equal', label: 'Equal' },
                    { id: 'custom', label: 'Custom ₹' },
                    { id: 'percent', label: 'Percent %' },
                  ]}
                />
              </div>

              {splitMode === 'equal' && liveSplitPreview.shares.length > 0 && (
                <div className="rounded-xl border border-border bg-cream/60 p-3 space-y-1.5">
                  {liveSplitPreview.shares.map((sh) => (
                    <div key={sh.participantId} className="flex justify-between text-xs">
                      <span>{sh.participantId === myId ? 'You' : getFriendName(sh.participantId)}</span>
                      <span className="font-semibold tabular-nums">
                        {formatINRCompact(sh.amountPaise)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {splitMode === 'custom' && (
                <div className="space-y-2">
                  {selectedParticipants.map((id) => (
                    <div key={id} className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-charcoal">
                        {id === myId ? 'You' : getFriendName(id)}
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={customAmounts[id] ?? ''}
                        onChange={(e) =>
                          setCustomAmounts((prev) => ({ ...prev, [id]: e.target.value }))
                        }
                        placeholder="0"
                        className="h-10 w-28 rounded-xl border border-border bg-cream/60 px-3 text-right text-sm tabular-nums focus:border-charcoal focus:outline-none"
                      />
                    </div>
                  ))}
                  {liveSplitPreview.hint && (
                    <p className="text-xs font-medium text-danger">{liveSplitPreview.hint}</p>
                  )}
                </div>
              )}

              {splitMode === 'percent' && (
                <div className="space-y-2">
                  {selectedParticipants.map((id) => (
                    <div key={id} className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-charcoal">
                        {id === myId ? 'You' : getFriendName(id)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          value={percentAmounts[id] ?? ''}
                          onChange={(e) =>
                            setPercentAmounts((prev) => ({ ...prev, [id]: e.target.value }))
                          }
                          className="h-10 w-24 rounded-xl border border-border bg-cream/60 px-3 text-right text-sm tabular-nums focus:border-charcoal focus:outline-none"
                        />
                        <span className="text-xs text-muted">%</span>
                      </div>
                    </div>
                  ))}
                  {liveSplitPreview.hint && (
                    <p className="text-xs font-medium text-danger">{liveSplitPreview.hint}</p>
                  )}
                </div>
              )}
            </>
          )}

          {expError && <p className="text-xs font-medium text-danger">{expError}</p>}

          <Button type="submit" fullWidth>
            Save split
          </Button>
        </form>
      </Sheet>

      {/* Create Group Sheet */}
      <Sheet
        open={groupSheetOpen}
        onClose={() => setGroupSheetOpen(false)}
        title={kind === 'roommates' ? 'New room group' : 'New split group'}
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <Field label="Group name">
            <input
              type="text"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder={kind === 'roommates' ? 'e.g. Room B-205' : 'e.g. Canteen Gang'}
              required
              className={inputClass}
            />
          </Field>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-charcoal">
              Select members ({newGroupMembers.length})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {store.friends.map((f) => {
                const active = newGroupMembers.includes(f.id);
                return (
                  <Chip
                    key={f.id}
                    active={active}
                    onClick={() =>
                      setNewGroupMembers((prev) =>
                        prev.includes(f.id) ? prev.filter((x) => x !== f.id) : [...prev, f.id]
                      )
                    }
                  >
                    {f.id === myId ? 'You' : f.name}
                  </Chip>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newFriendInput}
              onChange={(e) => setNewFriendInput(e.target.value)}
              placeholder="Add new friend name..."
              className={inputClass}
            />
            <Button variant="secondary" onClick={handleAddInlineFriend}>
              <UserPlus className="h-4 w-4" />
            </Button>
          </div>

          <Button type="submit" fullWidth disabled={newGroupMembers.length < 2}>
            Create group
          </Button>
        </form>
      </Sheet>

      {/* Settle Confirmation Modal */}
      <Modal
        open={Boolean(settleModal)}
        onClose={() => setSettleModal(null)}
        title="Confirm settlement"
      >
        {settleModal && (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              Mark{' '}
              <span className="font-semibold text-charcoal">
                {settleModal.fromId === myId ? 'You' : getFriendName(settleModal.fromId)}
              </span>{' '}
              paying{' '}
              <span className="font-semibold text-charcoal">
                {settleModal.toId === myId ? 'You' : getFriendName(settleModal.toId)}
              </span>{' '}
              <span className="font-bold text-charcoal tabular-nums">
                {formatINRCompact(settleModal.amountPaise)}
              </span>{' '}
              as paid?
            </p>

            {(settleModal.fromId === myId || settleModal.toId === myId) && (
              <label className="flex items-center gap-2.5 rounded-xl border border-border bg-cream/60 p-3 text-xs text-charcoal cursor-pointer">
                <input
                  type="checkbox"
                  checked={logToWallet}
                  onChange={(e) => setLogToWallet(e.target.checked)}
                  className="h-4 w-4 accent-charcoal"
                />
                <span>Also record this in my Wallet (logged once, no duplicates)</span>
              </label>
            )}

            <div className="flex gap-2.5">
              <Button variant="secondary" fullWidth onClick={() => setSettleModal(null)}>
                Cancel
              </Button>
              <Button
                fullWidth
                onClick={() => {
                  if (!activeGroup) return;
                  recordSettlement(
                    {
                      groupId: activeGroup.id,
                      fromId: settleModal.fromId,
                      toId: settleModal.toId,
                      amountPaise: settleModal.amountPaise,
                      date: todayISO(),
                    },
                    { logToWallet, groupName: activeGroup.name }
                  );
                  setSettleModal(null);
                  showToast('Settlement marked as paid');
                }}
              >
                Confirm paid
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteExpId)}
        onClose={() => setDeleteExpId(null)}
        onConfirm={() => {
          if (deleteExpId) {
            deleteSplitExpense(deleteExpId);
            showToast('Split expense deleted');
          }
        }}
        title="Delete shared bill?"
        description="This will remove the bill and recalculate group balances."
        confirmLabel="Delete"
      />
    </div>
  );
};
