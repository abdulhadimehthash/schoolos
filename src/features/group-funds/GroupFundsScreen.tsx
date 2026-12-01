import React, { useMemo, useState } from 'react';
import { Users, Plus, Eye, Trash2, ArrowDownLeft, ArrowUpRight, Info } from 'lucide-react';
import { useSchoolOS } from '../../store/SchoolOSContext';
import { formatDateLabel, formatINRCompact, todayISO, toPaise } from '../../utils/money';
import { ScreenHeader } from '../../layout/ScreenHeader';
import {
  Button,
  Card,
  Chip,
  ConfirmDialog,
  Field,
  ProgressBar,
  Tabs,
  inputClass,
} from '../../components/ui/Primitives';
import { Sheet } from '../../components/ui/Dialog';
import { useToast } from '../../components/ui/Toast';

export const GroupFundsScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const {
    store,
    getFriendName,
    addGroupFund,
    addFundContribution,
    addFundExpense,
    deleteGroupFund,
  } = useSchoolOS();
  const { showToast } = useToast();
  const myId = store.profile.id;

  const [selectedFundId, setSelectedFundId] = useState<string>(store.groupFunds[0]?.id ?? '');
  const activeFund = store.groupFunds.find((f) => f.id === selectedFundId) ?? store.groupFunds[0];

  const [viewAsMember, setViewAsMember] = useState(false);
  const [tab, setTab] = useState<'members' | 'ledger'>('members');

  const [newFundOpen, setNewFundOpen] = useState(false);
  const [contribSheetOpen, setContribSheetOpen] = useState(false);
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [deleteFundId, setDeleteFundId] = useState<string | null>(null);

  // New Fund Form
  const [fName, setFName] = useState('');
  const [fDesc, setFDesc] = useState('');
  const [fExpectedStr, setFExpectedStr] = useState('250');
  const [fTargetStr, setFTargetStr] = useState('');
  const [fMembers, setFMembers] = useState<string[]>(store.friends.map((f) => f.id));

  // Contribution Form
  const [cFriendId, setCFriendId] = useState(myId);
  const [cAmountStr, setCAmountStr] = useState('');
  const [cDate, setCDate] = useState(todayISO());
  const [cLogWallet, setCLogWallet] = useState(true);

  // Expense Form
  const [eDesc, setEDesc] = useState('');
  const [eAmountStr, setEAmountStr] = useState('');
  const [eDate, setEDate] = useState(todayISO());

  const { collectedPaise, spentPaise, remainingPaise, pendingPaise, memberStatus, ledger } =
    useMemo(() => {
      if (!activeFund) {
        return {
          collectedPaise: 0,
          spentPaise: 0,
          remainingPaise: 0,
          pendingPaise: 0,
          memberStatus: [],
          ledger: [],
        };
      }

      const contribs = store.fundContributions.filter((c) => c.fundId === activeFund.id);
      const exps = store.fundExpenses.filter((e) => e.fundId === activeFund.id);

      const collected = contribs.reduce((s, c) => s + c.amountPaise, 0);
      const spent = exps.reduce((s, e) => s + e.amountPaise, 0);

      const paidByMember = new Map<string, number>();
      for (const c of contribs) {
        paidByMember.set(c.friendId, (paidByMember.get(c.friendId) ?? 0) + c.amountPaise);
      }

      const mStatus = activeFund.memberIds.map((id) => {
        const paid = paidByMember.get(id) ?? 0;
        const expected = activeFund.expectedPerMemberPaise;
        const status: 'Paid' | 'Partial' | 'Unpaid' =
          paid >= expected ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';
        return { id, paid, expected, status };
      });
      const pending = mStatus.reduce(
        (sum, m) => sum + Math.max(0, m.expected - m.paid),
        0
      );

      const combinedLedger = [
        ...contribs.map((c) => ({
          id: c.id,
          kind: 'in' as const,
          title: `${c.friendId === myId ? 'Adithyan (You)' : getFriendName(c.friendId)} contributed`,
          amountPaise: c.amountPaise,
          date: c.date,
        })),
        ...exps.map((e) => ({
          id: e.id,
          kind: 'out' as const,
          title: e.description,
          amountPaise: e.amountPaise,
          date: e.date,
        })),
      ].sort((a, b) => b.date.localeCompare(a.date));

      return {
        collectedPaise: collected,
        spentPaise: spent,
        remainingPaise: collected - spent,
        pendingPaise: pending,
        memberStatus: mStatus,
        ledger: combinedLedger,
      };
    }, [activeFund, store.fundContributions, store.fundExpenses, getFriendName, myId]);

  const handleCreateFund = (e: React.FormEvent) => {
    e.preventDefault();
    const expectedPaise = toPaise(fExpectedStr);
    if (!fName.trim() || expectedPaise <= 0 || fMembers.length === 0) return;
    const created = addGroupFund({
      name: fName.trim(),
      description: fDesc.trim() || 'Shared class pool',
      expectedPerMemberPaise: expectedPaise,
      targetPaise: fTargetStr ? toPaise(fTargetStr) : expectedPaise * fMembers.length,
      memberIds: fMembers,
    });
    setSelectedFundId(created.id);
    setNewFundOpen(false);
    setFName('');
    setFDesc('');
    showToast('Group fund created');
  };

  const handleAddContrib = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFund) return;
    const paise = toPaise(cAmountStr);
    if (paise <= 0) return;
    addFundContribution(
      {
        fundId: activeFund.id,
        friendId: cFriendId,
        amountPaise: paise,
        date: cDate,
      },
      { logToWallet: cLogWallet, fundName: activeFund.name }
    );
    setContribSheetOpen(false);
    setCAmountStr('');
    showToast('Contribution recorded');
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFund) return;
    const paise = toPaise(eAmountStr);
    if (!eDesc.trim() || paise <= 0) return;
    addFundExpense({
      fundId: activeFund.id,
      description: eDesc.trim(),
      amountPaise: paise,
      date: eDate,
    });
    setExpenseSheetOpen(false);
    setEDesc('');
    setEAmountStr('');
    showToast('Fund expense recorded');
  };

  return (
    <div>
      <ScreenHeader
        title="Group Funds"
        subtitle="Transparent class & event pools"
        onBack={onBack}
        right={
          <Chip active={viewAsMember} onClick={() => setViewAsMember((v) => !v)}>
            <Eye className="h-3.5 w-3.5" />
            {viewAsMember ? 'Member view' : 'View as member'}
          </Chip>
        }
      />

      <div className="space-y-4 p-4">
        {viewAsMember && (
          <div className="flex items-start gap-2.5 rounded-xl border border-butter bg-butter-soft/70 px-3.5 py-2.5 text-xs text-charcoal">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <span>
              <strong>Demo simulation (read-only):</strong> Viewing how classmates see this fund’s live ledger. No real sync.
            </span>
          </div>
        )}

        {/* Fund Switcher */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {store.groupFunds.map((f) => (
            <Chip
              key={f.id}
              active={activeFund?.id === f.id}
              onClick={() => setSelectedFundId(f.id)}
            >
              {f.name}
            </Chip>
          ))}
          {!viewAsMember && (
            <Chip onClick={() => setNewFundOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New fund
            </Chip>
          )}
        </div>

        {activeFund && (
          <>
            <Card className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-charcoal">
                    {activeFund.name}
                  </h2>
                  <p className="text-xs text-muted">{activeFund.description}</p>
                </div>
                {!viewAsMember && (
                  <button
                    type="button"
                    onClick={() => setDeleteFundId(activeFund.id)}
                    aria-label="Delete fund"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-danger-bg hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {activeFund.targetPaise && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs tabular-nums">
                    <span className="font-semibold text-charcoal">
                      {formatINRCompact(collectedPaise)} collected
                    </span>
                    <span className="text-muted">
                      Target {formatINRCompact(activeFund.targetPaise)}
                    </span>
                  </div>
                  <ProgressBar value={collectedPaise} max={activeFund.targetPaise} />
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
                <div>
                  <p className="text-[10px] font-medium text-muted">Spent</p>
                  <p className="font-display text-sm font-bold text-charcoal tabular-nums">
                    {formatINRCompact(spentPaise)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-muted">In pool</p>
                  <p className="font-display text-sm font-bold text-success tabular-nums">
                    {formatINRCompact(remainingPaise)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium text-muted">Pending</p>
                  <p className="font-display text-sm font-bold text-warning tabular-nums">
                    {formatINRCompact(pendingPaise)}
                  </p>
                </div>
              </div>

              {!viewAsMember && (
                <div className="flex gap-2 pt-1">
                  <Button
                    size="sm"
                    fullWidth
                    onClick={() => {
                      setCFriendId(activeFund.memberIds[0] ?? myId);
                      setCAmountStr(String(Math.round(activeFund.expectedPerMemberPaise / 100)));
                      setContribSheetOpen(true);
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" /> Contribution
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth
                    onClick={() => setExpenseSheetOpen(true)}
                  >
                    <Plus className="h-3.5 w-3.5" /> Expense
                  </Button>
                </div>
              )}
            </Card>

            <Tabs
              activeId={tab}
              onChange={(t) => setTab(t as 'members' | 'ledger')}
              tabs={[
                { id: 'members', label: 'Members', count: memberStatus.length },
                { id: 'ledger', label: 'Ledger', count: ledger.length },
              ]}
            />

            {tab === 'members' && (
              <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                {memberStatus.map((m) => (
                  <div key={m.id} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-charcoal">
                        {m.id === myId ? 'Adithyan (You)' : getFriendName(m.id)}
                      </p>
                      <p className="text-[11px] text-muted tabular-nums">
                        Paid {formatINRCompact(m.paid)} / {formatINRCompact(m.expected)}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        m.status === 'Paid'
                          ? 'bg-success-bg text-success'
                          : m.status === 'Partial'
                            ? 'bg-warning-bg text-warning'
                            : 'bg-danger-bg text-danger'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {tab === 'ledger' && (
              <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
                {ledger.length === 0 ? (
                  <p className="p-6 text-center text-xs text-muted">No entries recorded yet.</p>
                ) : (
                  ledger.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                            item.kind === 'in'
                              ? 'bg-success-bg text-success'
                              : 'bg-cream text-charcoal'
                          }`}
                        >
                          {item.kind === 'in' ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-charcoal">{item.title}</p>
                          <p className="text-[11px] text-muted">{formatDateLabel(item.date)}</p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 text-xs font-bold tabular-nums ${
                          item.kind === 'in' ? 'text-success' : 'text-charcoal'
                        }`}
                      >
                        {item.kind === 'in' ? '+' : '−'}
                        {formatINRCompact(item.amountPaise)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Record Contribution Sheet */}
      <Sheet
        open={contribSheetOpen}
        onClose={() => setContribSheetOpen(false)}
        title="Record contribution"
      >
        {activeFund && (
          <form onSubmit={handleAddContrib} className="space-y-4">
            <Field label="Member">
              <select
                value={cFriendId}
                onChange={(e) => setCFriendId(e.target.value)}
                className={inputClass}
              >
                {activeFund.memberIds.map((id) => (
                  <option key={id} value={id}>
                    {id === myId ? 'Adithyan (You)' : getFriendName(id)}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount (₹)">
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={cAmountStr}
                  onChange={(e) => setCAmountStr(e.target.value)}
                  required
                  className={`${inputClass} tabular-nums`}
                />
              </Field>
              <Field label="Date">
                <input
                  type="date"
                  value={cDate}
                  onChange={(e) => setCDate(e.target.value)}
                  required
                  className={inputClass}
                />
              </Field>
            </div>
            {cFriendId === myId && (
              <label className="flex items-center gap-2.5 rounded-xl border border-border bg-cream/60 p-3 text-xs text-charcoal cursor-pointer">
                <input
                  type="checkbox"
                  checked={cLogWallet}
                  onChange={(e) => setCLogWallet(e.target.checked)}
                  className="h-4 w-4 accent-charcoal"
                />
                <span>Also log my contribution to Wallet (no duplicates)</span>
              </label>
            )}
            <Button type="submit" fullWidth>
              Save contribution
            </Button>
          </form>
        )}
      </Sheet>

      {/* Record Expense Sheet */}
      <Sheet
        open={expenseSheetOpen}
        onClose={() => setExpenseSheetOpen(false)}
        title="Record fund expense"
      >
        <form onSubmit={handleAddExpense} className="space-y-4">
          <Field label="Description">
            <input
              type="text"
              value={eDesc}
              onChange={(e) => setEDesc(e.target.value)}
              placeholder="e.g. Stage banner printing"
              required
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount (₹)">
              <input
                type="number"
                step="0.01"
                min="1"
                value={eAmountStr}
                onChange={(e) => setEAmountStr(e.target.value)}
                required
                className={`${inputClass} tabular-nums`}
              />
            </Field>
            <Field label="Date">
              <input
                type="date"
                value={eDate}
                onChange={(e) => setEDate(e.target.value)}
                required
                className={inputClass}
              />
            </Field>
          </div>
          <Button type="submit" fullWidth>
            Save expense
          </Button>
        </form>
      </Sheet>

      {/* Create Fund Sheet */}
      <Sheet open={newFundOpen} onClose={() => setNewFundOpen(false)} title="Create group fund">
        <form onSubmit={handleCreateFund} className="space-y-4">
          <Field label="Fund name">
            <input
              type="text"
              value={fName}
              onChange={(e) => setFName(e.target.value)}
              placeholder="e.g. Onam Sadhya Pool"
              required
              className={inputClass}
            />
          </Field>
          <Field label="Description">
            <input
              type="text"
              value={fDesc}
              onChange={(e) => setFDesc(e.target.value)}
              placeholder="What is this fund for?"
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Per student (₹)">
              <input
                type="number"
                min="1"
                value={fExpectedStr}
                onChange={(e) => setFExpectedStr(e.target.value)}
                required
                className={`${inputClass} tabular-nums`}
              />
            </Field>
            <Field label="Target (₹)" hint="Optional">
              <input
                type="number"
                min="1"
                value={fTargetStr}
                onChange={(e) => setFTargetStr(e.target.value)}
                placeholder="Auto"
                className={`${inputClass} tabular-nums`}
              />
            </Field>
          </div>
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-charcoal">
              Members ({fMembers.length})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {store.friends.map((f) => (
                <Chip
                  key={f.id}
                  active={fMembers.includes(f.id)}
                  onClick={() =>
                    setFMembers((prev) =>
                      prev.includes(f.id) ? prev.filter((x) => x !== f.id) : [...prev, f.id]
                    )
                  }
                >
                  {f.id === myId ? 'You' : f.name}
                </Chip>
              ))}
            </div>
          </div>
          <Button type="submit" fullWidth disabled={fMembers.length === 0}>
            <Users className="h-4 w-4" /> Create fund
          </Button>
        </form>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteFundId)}
        onClose={() => setDeleteFundId(null)}
        onConfirm={() => {
          if (deleteFundId) {
            deleteGroupFund(deleteFundId);
            showToast('Group fund deleted');
          }
        }}
        title="Delete group fund?"
        description="This removes the fund and its contribution/expense ledger."
        confirmLabel="Delete"
      />
    </div>
  );
};
