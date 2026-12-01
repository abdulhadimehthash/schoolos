import React, { useMemo, useState } from 'react';
import { Handshake, Plus, CheckCircle2, Trash2, Clock, AlertTriangle } from 'lucide-react';
import { useSchoolOS } from '../../store/SchoolOSContext';
import type { BorrowRecord } from '../../types';
import { formatDateLabel, formatINRCompact, todayISO, toPaise } from '../../utils/money';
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
import { Sheet } from '../../components/ui/Dialog';
import { useToast } from '../../components/ui/Toast';

function computeStatus(record: BorrowRecord): 'Returned' | 'Overdue' | 'Pending' {
  if (record.returned) return 'Returned';
  if (record.dueDate && record.dueDate < todayISO()) return 'Overdue';
  return 'Pending';
}

export const BorrowScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const {
    store,
    getFriendName,
    addFriend,
    addBorrowRecord,
    markBorrowReturned,
    addPartialRepayment,
    deleteBorrowRecord,
  } = useSchoolOS();
  const { showToast } = useToast();
  const myId = store.profile.id;

  const [tab, setTab] = useState<'borrowed' | 'lent' | 'history'>('borrowed');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [repayRecord, setRepayRecord] = useState<BorrowRecord | null>(null);
  const [repayAmountStr, setRepayAmountStr] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form
  const [direction, setDirection] = useState<'borrowed' | 'lent'>('borrowed');
  const [kind, setKind] = useState<'money' | 'item'>('money');
  const [friendId, setFriendId] = useState(
    store.friends.find((f) => f.id !== myId)?.id ?? ''
  );
  const [newFriendName, setNewFriendName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [itemName, setItemName] = useState('');
  const [date, setDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState(todayISO());
  const [notes, setNotes] = useState('');

  const { borrowedActive, lentActive, historyList, totalBorrowedPending, totalLentPending } =
    useMemo(() => {
      const activeBorrowed: BorrowRecord[] = [];
      const activeLent: BorrowRecord[] = [];
      const hist: BorrowRecord[] = [];
      let bSum = 0;
      let lSum = 0;

      for (const r of store.borrowRecords) {
        if (r.returned) {
          hist.push(r);
        } else if (r.direction === 'borrowed') {
          activeBorrowed.push(r);
          if (r.kind === 'money') bSum += Math.max(0, (r.amountPaise ?? 0) - (r.repaidPaise ?? 0));
        } else {
          activeLent.push(r);
          if (r.kind === 'money') lSum += Math.max(0, (r.amountPaise ?? 0) - (r.repaidPaise ?? 0));
        }
      }
      return {
        borrowedActive: activeBorrowed,
        lentActive: activeLent,
        historyList: hist,
        totalBorrowedPending: bSum,
        totalLentPending: lSum,
      };
    }, [store.borrowRecords]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    let targetFriendId = friendId;
    if (newFriendName.trim()) {
      const f = addFriend(newFriendName.trim());
      targetFriendId = f.id;
    }
    if (!targetFriendId) return;

    if (kind === 'money') {
      const paise = toPaise(amountStr);
      if (paise <= 0) return;
      addBorrowRecord({
        direction,
        kind: 'money',
        friendId: targetFriendId,
        amountPaise: paise,
        repaidPaise: 0,
        date,
        dueDate,
        notes: notes.trim() || undefined,
      });
    } else {
      if (!itemName.trim()) return;
      addBorrowRecord({
        direction,
        kind: 'item',
        friendId: targetFriendId,
        itemName: itemName.trim(),
        date,
        dueDate,
        notes: notes.trim() || undefined,
      });
    }

    setSheetOpen(false);
    setNewFriendName('');
    setAmountStr('');
    setItemName('');
    setNotes('');
    showToast('Borrow record saved');
  };

  const handlePartialRepay = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repayRecord) return;
    const paise = toPaise(repayAmountStr);
    if (paise <= 0) return;
    addPartialRepayment(repayRecord.id, paise);
    setRepayRecord(null);
    setRepayAmountStr('');
    showToast('Repayment recorded');
  };

  const visibleList =
    tab === 'borrowed' ? borrowedActive : tab === 'lent' ? lentActive : historyList;

  return (
    <div>
      <ScreenHeader
        title="Borrow & Return"
        subtitle="Track money & items with friends"
        onBack={onBack}
        right={
          <Button
            size="sm"
            onClick={() => {
              setDirection(tab === 'lent' ? 'lent' : 'borrowed');
              setSheetOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add
          </Button>
        }
      />

      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-2.5">
          <Card className="border-red-200/80 bg-danger-bg/50 p-3.5">
            <p className="text-[11px] font-medium text-danger">You borrowed</p>
            <p className="mt-1 font-display text-xl font-bold text-danger tabular-nums">
              {formatINRCompact(totalBorrowedPending)}
            </p>
          </Card>
          <Card className="border-emerald-200/80 bg-success-bg/50 p-3.5">
            <p className="text-[11px] font-medium text-success">You lent</p>
            <p className="mt-1 font-display text-xl font-bold text-success tabular-nums">
              {formatINRCompact(totalLentPending)}
            </p>
          </Card>
        </div>

        <Tabs
          activeId={tab}
          onChange={(id) => setTab(id as 'borrowed' | 'lent' | 'history')}
          tabs={[
            { id: 'borrowed', label: 'Borrowed', count: borrowedActive.length },
            { id: 'lent', label: 'Lent', count: lentActive.length },
            { id: 'history', label: 'History', count: historyList.length },
          ]}
        />

        {visibleList.length === 0 ? (
          <EmptyState
            icon={<Handshake className="h-6 w-6" />}
            title={tab === 'history' ? 'No returned items yet' : 'Nothing pending here'}
            description="Add money or items you borrowed or lent so nothing gets forgotten."
          />
        ) : (
          <div className="space-y-2.5">
            {visibleList.map((rec) => {
              const status = computeStatus(rec);
              const remainingPaise =
                rec.kind === 'money'
                  ? Math.max(0, (rec.amountPaise ?? 0) - (rec.repaidPaise ?? 0))
                  : 0;

              return (
                <Card key={rec.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            status === 'Returned'
                              ? 'bg-success-bg text-success'
                              : status === 'Overdue'
                                ? 'bg-danger-bg text-danger'
                                : 'bg-warning-bg text-warning'
                          }`}
                        >
                          {status === 'Overdue' && <AlertTriangle className="h-3 w-3" />}
                          {status === 'Pending' && <Clock className="h-3 w-3" />}
                          {status === 'Returned' && <CheckCircle2 className="h-3 w-3" />}
                          {status}
                        </span>
                        <span className="text-[11px] text-muted capitalize">
                          {rec.direction} · {rec.kind}
                        </span>
                      </div>

                      <p className="mt-1.5 font-display text-base font-bold text-charcoal">
                        {rec.kind === 'money'
                          ? `${formatINRCompact(remainingPaise)} ${
                              rec.direction === 'borrowed' ? 'from' : 'to'
                            } ${getFriendName(rec.friendId)}`
                          : `${rec.itemName} (${
                              rec.direction === 'borrowed' ? 'from' : 'to'
                            } ${getFriendName(rec.friendId)})`}
                      </p>

                      {rec.kind === 'money' && (rec.repaidPaise ?? 0) > 0 && !rec.returned && (
                        <p className="text-[11px] text-muted tabular-nums">
                          Repaid {formatINRCompact(rec.repaidPaise ?? 0)} of{' '}
                          {formatINRCompact(rec.amountPaise ?? 0)}
                        </p>
                      )}

                      <p className="mt-0.5 text-xs text-muted">
                        Given {formatDateLabel(rec.date)} · Due {formatDateLabel(rec.dueDate)}
                        {rec.notes ? ` · ${rec.notes}` : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeleteId(rec.id)}
                      aria-label="Delete record"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-danger-bg hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {!rec.returned && (
                    <div className="flex gap-2">
                      {rec.kind === 'money' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          fullWidth
                          onClick={() => {
                            setRepayAmountStr(String(Math.round(remainingPaise / 100)));
                            setRepayRecord(rec);
                          }}
                        >
                          Partial repay
                        </Button>
                      )}
                      <Button
                        size="sm"
                        fullWidth
                        onClick={() => {
                          markBorrowReturned(rec.id);
                          showToast('Marked as returned');
                        }}
                      >
                        Mark returned
                      </Button>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Borrow/Lent Sheet */}
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Add borrow / lent">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(['borrowed', 'lent'] as const).map((d) => (
              <Chip key={d} active={direction === d} onClick={() => setDirection(d)} className="justify-center">
                {d === 'borrowed' ? 'I borrowed' : 'I lent'}
              </Chip>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(['money', 'item'] as const).map((k) => (
              <Chip key={k} active={kind === k} onClick={() => setKind(k)} className="justify-center">
                {k === 'money' ? 'Money (₹)' : 'Item'}
              </Chip>
            ))}
          </div>

          <Field label="Friend">
            <select
              value={friendId}
              onChange={(e) => setFriendId(e.target.value)}
              className={inputClass}
            >
              {store.friends
                .filter((f) => f.id !== myId)
                .map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
            </select>
          </Field>

          <Field label="Or add new friend" hint="Optional">
            <input
              type="text"
              value={newFriendName}
              onChange={(e) => setNewFriendName(e.target.value)}
              placeholder="Type a new name..."
              className={inputClass}
            />
          </Field>

          {kind === 'money' ? (
            <Field label="Amount (₹)">
              <input
                type="number"
                step="0.01"
                min="1"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="150"
                required
                className={`${inputClass} tabular-nums`}
              />
            </Field>
          ) : (
            <Field label="Item name">
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Casio Calculator"
                required
                className={inputClass}
              />
            </Field>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Date">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className={inputClass}
              />
            </Field>
            <Field label="Expected return">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Notes" hint="Optional">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Bus fare"
              className={inputClass}
            />
          </Field>

          <Button type="submit" fullWidth>
            Save record
          </Button>
        </form>
      </Sheet>

      {/* Partial Repayment Sheet */}
      <Sheet
        open={Boolean(repayRecord)}
        onClose={() => setRepayRecord(null)}
        title="Record partial repayment"
      >
        {repayRecord && (
          <form onSubmit={handlePartialRepay} className="space-y-4">
            <p className="text-xs text-muted">
              Remaining:{' '}
              <span className="font-bold text-charcoal tabular-nums">
                {formatINRCompact(
                  Math.max(0, (repayRecord.amountPaise ?? 0) - (repayRecord.repaidPaise ?? 0))
                )}
              </span>
            </p>
            <Field label="Amount repaid (₹)">
              <input
                type="number"
                step="0.01"
                min="1"
                value={repayAmountStr}
                onChange={(e) => setRepayAmountStr(e.target.value)}
                required
                className={`${inputClass} tabular-nums`}
              />
            </Field>
            <Button type="submit" fullWidth>
              Save repayment
            </Button>
          </form>
        )}
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            deleteBorrowRecord(deleteId);
            showToast('Record deleted');
          }
        }}
        title="Delete borrow record?"
        description="This entry will be permanently removed."
        confirmLabel="Delete"
      />
    </div>
  );
};
