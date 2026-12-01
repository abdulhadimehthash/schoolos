import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  BorrowRecord,
  FindItItem,
  FindItStage,
  Friend,
  GroupFund,
  GroupFundContribution,
  GroupFundExpense,
  HostelComplaint,
  ComplaintStatus,
  MessFeedback,
  SavingsGoal,
  SchoolOSStore,
  SettlementRecord,
  SplitExpense,
  SplitGroup,
  WalletTransaction,
} from '../types';
import { isSameMonth, todayISO, uid } from '../utils/money';
import { computeNetBalances, simplifySettlements } from '../utils/split';
import { createSeedStore } from './seed';

const STORAGE_KEY = 'schoolos_v1';

interface SchoolOSContextValue {
  store: SchoolOSStore;
  // Derived home metrics
  walletBalancePaise: number;
  monthlyExpensesPaise: number;
  totalIncomePaise: number;
  totalExpensesPaise: number;
  pendingSettlementsPaise: number;
  unreadNotificationsCount: number;

  // Helpers
  getFriendName: (id: string) => string;
  addFriend: (name: string, options?: { tag?: string; isRoommate?: boolean }) => Friend;

  // Wallet
  addWalletTransaction: (tx: Omit<WalletTransaction, 'id' | 'createdAt'>) => boolean;
  updateWalletTransaction: (id: string, patch: Partial<Omit<WalletTransaction, 'id'>>) => void;
  deleteWalletTransaction: (id: string) => void;

  // Split Bill & Roommates
  addSplitGroup: (name: string, participantIds: string[], kind?: 'split' | 'roommates') => SplitGroup;
  addSplitExpense: (exp: Omit<SplitExpense, 'id' | 'createdAt'>) => void;
  deleteSplitExpense: (id: string) => void;
  recordSettlement: (
    settlement: Omit<SettlementRecord, 'id' | 'createdAt'>,
    options?: { logToWallet?: boolean; groupName?: string }
  ) => void;

  // Savings
  addSavingsGoal: (goal: Omit<SavingsGoal, 'id' | 'createdAt' | 'completed'>) => void;
  updateSavingsAmount: (id: string, deltaPaise: number) => { justCompleted: boolean };
  deleteSavingsGoal: (id: string) => void;

  // Borrow & Return
  addBorrowRecord: (record: Omit<BorrowRecord, 'id' | 'createdAt' | 'returned'>) => void;
  markBorrowReturned: (id: string) => void;
  addPartialRepayment: (id: string, amountPaise: number) => void;
  deleteBorrowRecord: (id: string) => void;

  // Group Funds
  addGroupFund: (fund: Omit<GroupFund, 'id' | 'createdAt'>) => GroupFund;
  addFundContribution: (
    contrib: Omit<GroupFundContribution, 'id' | 'createdAt'>,
    options?: { logToWallet?: boolean; fundName?: string }
  ) => void;
  addFundExpense: (expense: Omit<GroupFundExpense, 'id' | 'createdAt'>) => void;
  deleteGroupFund: (id: string) => void;

  // FindIt
  addFindItItem: (item: Omit<FindItItem, 'id' | 'createdAt'>) => void;
  updateFindItStage: (id: string, stage: FindItStage, finderName?: string) => void;
  deleteFindItItem: (id: string) => void;

  // Mess Menu
  addMessFeedback: (fb: Omit<MessFeedback, 'id' | 'createdAt'>) => void;

  // Complaints
  addComplaint: (c: Omit<HostelComplaint, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => void;
  updateComplaintStatus: (id: string, status: ComplaintStatus) => void;
  deleteComplaint: (id: string) => void;

  // Notifications & Reset
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const SchoolOSContext = createContext<SchoolOSContextValue | null>(null);

function loadStore(): SchoolOSStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedStore();
    const parsed = JSON.parse(raw) as SchoolOSStore;
    if (!parsed || parsed.version !== 1) return createSeedStore();
    return parsed;
  } catch {
    return createSeedStore();
  }
}

export const SchoolOSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<SchoolOSStore>(loadStore);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota errors
    }
  }, [store]);

  const getFriendName = useCallback(
    (id: string) => store.friends.find((f) => f.id === id)?.name ?? 'Unknown',
    [store.friends]
  );

  const addFriend = useCallback(
    (name: string, options?: { tag?: string; isRoommate?: boolean }): Friend => {
      const trimmed = name.trim();
      const existing = store.friends.find(
        (f) => f.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (existing) {
        if (options?.isRoommate && !existing.isRoommate) {
          setStore((prev) => ({
            ...prev,
            friends: prev.friends.map((f) =>
              f.id === existing.id ? { ...f, isRoommate: true, tag: options.tag ?? f.tag } : f
            ),
          }));
        }
        return existing;
      }
      const created: Friend = {
        id: uid('u'),
        name: trimmed,
        tag: options?.tag,
        isRoommate: options?.isRoommate,
      };
      setStore((prev) => ({
        ...prev,
        friends: [...prev.friends, created],
      }));
      return created;
    },
    [store.friends]
  );

  const addWalletTransaction = useCallback(
    (tx: Omit<WalletTransaction, 'id' | 'createdAt'>): boolean => {
      let added = false;
      setStore((prev) => {
        if (tx.linkedId && prev.walletTransactions.some((t) => t.linkedId === tx.linkedId)) {
          return prev;
        }
        added = true;
        const item: WalletTransaction = {
          ...tx,
          id: uid('wt'),
          createdAt: todayISO(),
        };
        return {
          ...prev,
          walletTransactions: [item, ...prev.walletTransactions],
        };
      });
      return added;
    },
    []
  );

  const updateWalletTransaction = useCallback(
    (id: string, patch: Partial<Omit<WalletTransaction, 'id'>>) => {
      setStore((prev) => ({
        ...prev,
        walletTransactions: prev.walletTransactions.map((t) =>
          t.id === id ? { ...t, ...patch } : t
        ),
      }));
    },
    []
  );

  const deleteWalletTransaction = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      walletTransactions: prev.walletTransactions.filter((t) => t.id !== id),
    }));
  }, []);

  const addSplitGroup = useCallback(
    (name: string, participantIds: string[], kind: 'split' | 'roommates' = 'split'): SplitGroup => {
      const group: SplitGroup = {
        id: uid('sg'),
        name: name.trim(),
        kind,
        participantIds,
        createdAt: todayISO(),
      };
      setStore((prev) => ({
        ...prev,
        splitGroups: [group, ...prev.splitGroups],
      }));
      return group;
    },
    []
  );

  const addSplitExpense = useCallback((exp: Omit<SplitExpense, 'id' | 'createdAt'>) => {
    const newExp: SplitExpense = {
      ...exp,
      id: uid('se'),
      createdAt: todayISO(),
    };
    setStore((prev) => ({
      ...prev,
      splitExpenses: [newExp, ...prev.splitExpenses],
    }));
  }, []);

  const deleteSplitExpense = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      splitExpenses: prev.splitExpenses.filter((e) => e.id !== id),
    }));
  }, []);

  const recordSettlement = useCallback(
    (
      settlement: Omit<SettlementRecord, 'id' | 'createdAt'>,
      options?: { logToWallet?: boolean; groupName?: string }
    ) => {
      const stId = uid('st');
      const myId = store.profile.id;
      const involvesMe = settlement.fromId === myId || settlement.toId === myId;
      const shouldLog = Boolean(options?.logToWallet && involvesMe);

      setStore((prev) => {
        const record: SettlementRecord = {
          ...settlement,
          id: stId,
          loggedToWallet: shouldLog,
          createdAt: todayISO(),
        };

        let nextWallet = prev.walletTransactions;
        const linkedId = `settlement_${stId}`;
        if (shouldLog && !prev.walletTransactions.some((t) => t.linkedId === linkedId)) {
          const isPaying = settlement.fromId === myId;
          const otherId = isPaying ? settlement.toId : settlement.fromId;
          const otherName = prev.friends.find((f) => f.id === otherId)?.name ?? 'Friend';
          const tx: WalletTransaction = {
            id: uid('wt'),
            type: isPaying ? 'expense' : 'income',
            title: isPaying
              ? `Settled with ${otherName}`
              : `Received from ${otherName}`,
            amountPaise: settlement.amountPaise,
            category: 'Other',
            date: settlement.date,
            note: options?.groupName ? `Split: ${options.groupName}` : 'Split settlement',
            linkedId,
            createdAt: todayISO(),
          };
          nextWallet = [tx, ...nextWallet];
        }

        return {
          ...prev,
          settlements: [record, ...prev.settlements],
          walletTransactions: nextWallet,
        };
      });
    },
    [store.profile.id]
  );

  const addSavingsGoal = useCallback(
    (goal: Omit<SavingsGoal, 'id' | 'createdAt' | 'completed'>) => {
      const completed = goal.savedPaise >= goal.targetPaise;
      setStore((prev) => ({
        ...prev,
        savingsGoals: [
          {
            ...goal,
            id: uid('sav'),
            completed,
            createdAt: todayISO(),
          },
          ...prev.savingsGoals,
        ],
      }));
    },
    []
  );

  const updateSavingsAmount = useCallback(
    (id: string, deltaPaise: number): { justCompleted: boolean } => {
      let justCompleted = false;
      setStore((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.map((g) => {
          if (g.id !== id) return g;
          const nextSaved = Math.max(0, g.savedPaise + deltaPaise);
          const nowCompleted = nextSaved >= g.targetPaise;
          if (!g.completed && nowCompleted) justCompleted = true;
          return {
            ...g,
            savedPaise: nextSaved,
            completed: nowCompleted,
          };
        }),
      }));
      return { justCompleted };
    },
    []
  );

  const deleteSavingsGoal = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
    }));
  }, []);

  const addBorrowRecord = useCallback(
    (record: Omit<BorrowRecord, 'id' | 'createdAt' | 'returned'>) => {
      setStore((prev) => ({
        ...prev,
        borrowRecords: [
          {
            ...record,
            id: uid('br'),
            returned: false,
            createdAt: todayISO(),
          },
          ...prev.borrowRecords,
        ],
      }));
    },
    []
  );

  const markBorrowReturned = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      borrowRecords: prev.borrowRecords.map((b) =>
        b.id === id
          ? {
              ...b,
              returned: true,
              repaidPaise: b.amountPaise ?? b.repaidPaise,
              returnedDate: todayISO(),
            }
          : b
      ),
    }));
  }, []);

  const addPartialRepayment = useCallback((id: string, amountPaise: number) => {
    setStore((prev) => ({
      ...prev,
      borrowRecords: prev.borrowRecords.map((b) => {
        if (b.id !== id || b.kind !== 'money') return b;
        const total = b.amountPaise ?? 0;
        const nextRepaid = Math.min(total, (b.repaidPaise ?? 0) + amountPaise);
        const isDone = nextRepaid >= total;
        return {
          ...b,
          repaidPaise: nextRepaid,
          returned: isDone,
          returnedDate: isDone ? todayISO() : b.returnedDate,
        };
      }),
    }));
  }, []);

  const deleteBorrowRecord = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      borrowRecords: prev.borrowRecords.filter((b) => b.id !== id),
    }));
  }, []);

  const addGroupFund = useCallback((fund: Omit<GroupFund, 'id' | 'createdAt'>): GroupFund => {
    const newFund: GroupFund = {
      ...fund,
      id: uid('gf'),
      createdAt: todayISO(),
    };
    setStore((prev) => ({
      ...prev,
      groupFunds: [newFund, ...prev.groupFunds],
    }));
    return newFund;
  }, []);

  const addFundContribution = useCallback(
    (
      contrib: Omit<GroupFundContribution, 'id' | 'createdAt'>,
      options?: { logToWallet?: boolean; fundName?: string }
    ) => {
      const fcId = uid('fc');
      const isMe = contrib.friendId === store.profile.id;
      const shouldLog = Boolean(options?.logToWallet && isMe);

      setStore((prev) => {
        let nextWallet = prev.walletTransactions;
        const linkedId = `fund_contrib_${fcId}`;
        if (shouldLog && !prev.walletTransactions.some((t) => t.linkedId === linkedId)) {
          nextWallet = [
            {
              id: uid('wt'),
              type: 'expense',
              title: options?.fundName ? `${options.fundName} contribution` : 'Group fund contribution',
              amountPaise: contrib.amountPaise,
              category: 'School',
              date: contrib.date,
              linkedId,
              createdAt: todayISO(),
            },
            ...nextWallet,
          ];
        }

        return {
          ...prev,
          fundContributions: [
            {
              ...contrib,
              id: fcId,
              loggedToWallet: shouldLog,
              createdAt: todayISO(),
            },
            ...prev.fundContributions,
          ],
          walletTransactions: nextWallet,
        };
      });
    },
    [store.profile.id]
  );

  const addFundExpense = useCallback((expense: Omit<GroupFundExpense, 'id' | 'createdAt'>) => {
    setStore((prev) => ({
      ...prev,
      fundExpenses: [
        {
          ...expense,
          id: uid('fe'),
          createdAt: todayISO(),
        },
        ...prev.fundExpenses,
      ],
    }));
  }, []);

  const deleteGroupFund = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      groupFunds: prev.groupFunds.filter((f) => f.id !== id),
      fundContributions: prev.fundContributions.filter((c) => c.fundId !== id),
      fundExpenses: prev.fundExpenses.filter((e) => e.fundId !== id),
    }));
  }, []);

  const addFindItItem = useCallback((item: Omit<FindItItem, 'id' | 'createdAt'>) => {
    setStore((prev) => ({
      ...prev,
      findItItems: [
        {
          ...item,
          id: uid('fi'),
          createdAt: todayISO(),
        },
        ...prev.findItItems,
      ],
    }));
  }, []);

  const updateFindItStage = useCallback((id: string, stage: FindItStage, finderName?: string) => {
    setStore((prev) => {
      const target = prev.findItItems.find((i) => i.id === id);
      const nextNotifs =
        target && stage === 'found'
          ? [
              {
                id: uid('nt'),
                title: `${target.name} marked Found`,
                subtitle: `${finderName || 'Someone'} found this item near ${target.location}.`,
                feature: 'findit' as const,
                read: false,
                createdAt: todayISO(),
              },
              ...prev.notifications,
            ]
          : prev.notifications;

      return {
        ...prev,
        findItItems: prev.findItItems.map((i) =>
          i.id === id ? { ...i, stage, finderName: finderName ?? i.finderName } : i
        ),
        notifications: nextNotifs,
      };
    });
  }, []);

  const deleteFindItItem = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      findItItems: prev.findItItems.filter((i) => i.id !== id),
    }));
  }, []);

  const addMessFeedback = useCallback((fb: Omit<MessFeedback, 'id' | 'createdAt'>) => {
    setStore((prev) => ({
      ...prev,
      messFeedback: [
        {
          ...fb,
          id: uid('mf'),
          createdAt: todayISO(),
        },
        ...prev.messFeedback,
      ],
    }));
  }, []);

  const addComplaint = useCallback(
    (c: Omit<HostelComplaint, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => {
      const now = todayISO();
      setStore((prev) => ({
        ...prev,
        complaints: [
          {
            ...c,
            id: uid('hc'),
            status: 'Submitted',
            createdAt: now,
            updatedAt: now,
          },
          ...prev.complaints,
        ],
      }));
    },
    []
  );

  const updateComplaintStatus = useCallback((id: string, status: ComplaintStatus) => {
    const now = todayISO();
    setStore((prev) => {
      const target = prev.complaints.find((c) => c.id === id);
      const nextNotifs = target
        ? [
            {
              id: uid('nt'),
              title: `Complaint status: ${status}`,
              subtitle: target.title,
              feature: 'complaints' as const,
              read: false,
              createdAt: now,
            },
            ...prev.notifications,
          ]
        : prev.notifications;

      return {
        ...prev,
        complaints: prev.complaints.map((c) =>
          c.id === id ? { ...c, status, updatedAt: now } : c
        ),
        notifications: nextNotifs,
      };
    });
  }, []);

  const deleteComplaint = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      complaints: prev.complaints.filter((c) => c.id !== id),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedStore();
    setStore(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  // Computed metrics
  const { totalIncomePaise, totalExpensesPaise, walletBalancePaise, monthlyExpensesPaise } = useMemo(() => {
    let income = 0;
    let expense = 0;
    let monthly = 0;
    for (const tx of store.walletTransactions) {
      if (tx.type === 'income') income += tx.amountPaise;
      else {
        expense += tx.amountPaise;
        if (isSameMonth(tx.date)) monthly += tx.amountPaise;
      }
    }
    return {
      totalIncomePaise: income,
      totalExpensesPaise: expense,
      walletBalancePaise: income - expense,
      monthlyExpensesPaise: monthly,
    };
  }, [store.walletTransactions]);

  const pendingSettlementsPaise = useMemo(() => {
    const myId = store.profile.id;
    let splitPending = 0;
    for (const group of store.splitGroups) {
      const gExpenses = store.splitExpenses.filter((e) => e.groupId === group.id);
      const gSettlements = store.settlements.filter((s) => s.groupId === group.id);
      const balances = computeNetBalances(gExpenses, gSettlements, group.participantIds);
      const simplified = simplifySettlements(balances);
      for (const s of simplified) {
        if (s.fromId === myId || s.toId === myId) {
          splitPending += s.amountPaise;
        }
      }
    }

    let borrowPending = 0;
    for (const b of store.borrowRecords) {
      if (!b.returned && b.kind === 'money') {
        borrowPending += Math.max(0, (b.amountPaise ?? 0) - (b.repaidPaise ?? 0));
      }
    }

    return splitPending + borrowPending;
  }, [store.splitGroups, store.splitExpenses, store.settlements, store.borrowRecords, store.profile.id]);

  const unreadNotificationsCount = useMemo(
    () => store.notifications.filter((n) => !n.read).length,
    [store.notifications]
  );

  const value: SchoolOSContextValue = {
    store,
    walletBalancePaise,
    monthlyExpensesPaise,
    totalIncomePaise,
    totalExpensesPaise,
    pendingSettlementsPaise,
    unreadNotificationsCount,
    getFriendName,
    addFriend,
    addWalletTransaction,
    updateWalletTransaction,
    deleteWalletTransaction,
    addSplitGroup,
    addSplitExpense,
    deleteSplitExpense,
    recordSettlement,
    addSavingsGoal,
    updateSavingsAmount,
    deleteSavingsGoal,
    addBorrowRecord,
    markBorrowReturned,
    addPartialRepayment,
    deleteBorrowRecord,
    addGroupFund,
    addFundContribution,
    addFundExpense,
    deleteGroupFund,
    addFindItItem,
    updateFindItStage,
    deleteFindItItem,
    addMessFeedback,
    addComplaint,
    updateComplaintStatus,
    deleteComplaint,
    markAllNotificationsRead,
    resetDemoData,
  };

  return <SchoolOSContext.Provider value={value}>{children}</SchoolOSContext.Provider>;
};

export function useSchoolOS(): SchoolOSContextValue {
  const ctx = useContext(SchoolOSContext);
  if (!ctx) throw new Error('useSchoolOS must be used inside SchoolOSProvider');
  return ctx;
}
