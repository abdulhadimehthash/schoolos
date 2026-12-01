import type { SettlementRecord, SplitExpense, SplitShare } from '../types';

export interface SuggestedSettlement {
  fromId: string;
  toId: string;
  amountPaise: number;
}

/**
 * Distributes totalPaise equally across participantIds.
 * Leftover paise (e.g., 10000 / 3 -> 3334, 3333, 3333) are assigned 1 paisa at a time
 * from the start so the sum always equals totalPaise.
 */
export function computeEqualSplit(totalPaise: number, participantIds: string[]): SplitShare[] {
  if (participantIds.length === 0 || totalPaise <= 0) return [];
  const count = participantIds.length;
  const base = Math.floor(totalPaise / count);
  const remainder = totalPaise % count;

  return participantIds.map((participantId, idx) => ({
    participantId,
    amountPaise: base + (idx < remainder ? 1 : 0),
  }));
}

/**
 * Distributes totalPaise by percentage shares (e.g. 50, 25, 25).
 * Adjusts rounding difference on the largest share so sum === totalPaise.
 */
export function computePercentSplit(
  totalPaise: number,
  entries: { participantId: string; percent: number }[]
): { shares: SplitShare[]; totalPercent: number; isValid: boolean } {
  const totalPercent = Math.round(entries.reduce((sum, e) => sum + (Number.isFinite(e.percent) ? e.percent : 0), 0) * 100) / 100;
  const isValid = Math.abs(totalPercent - 100) < 0.01 && entries.length > 0;

  if (entries.length === 0) {
    return { shares: [], totalPercent, isValid: false };
  }

  const shares: SplitShare[] = entries.map((e) => ({
    participantId: e.participantId,
    percent: e.percent,
    amountPaise: Math.round((totalPaise * e.percent) / 100),
  }));

  if (isValid && shares.length > 0) {
    const sum = shares.reduce((s, sh) => s + sh.amountPaise, 0);
    const diff = totalPaise - sum;
    if (diff !== 0) {
      let maxIdx = 0;
      for (let i = 1; i < shares.length; i++) {
        if (shares[i].amountPaise > shares[maxIdx].amountPaise) maxIdx = i;
      }
      shares[maxIdx] = {
        ...shares[maxIdx],
        amountPaise: shares[maxIdx].amountPaise + diff,
      };
    }
  }

  return { shares, totalPercent, isValid };
}

/**
 * Validates custom paise amounts against totalPaise.
 * Returns remainingPaise (>0 means under-allocated, <0 means over-allocated).
 */
export function validateCustomSplit(
  totalPaise: number,
  shares: SplitShare[]
): { allocatedPaise: number; remainingPaise: number; isValid: boolean } {
  const allocatedPaise = shares.reduce((sum, s) => sum + s.amountPaise, 0);
  const remainingPaise = totalPaise - allocatedPaise;
  return {
    allocatedPaise,
    remainingPaise,
    isValid: totalPaise > 0 && remainingPaise === 0,
  };
}

/**
 * Computes net balance per participant in paise.
 * Positive = owed to this person; Negative = this person owes others.
 */
export function computeNetBalances(
  expenses: SplitExpense[],
  settlements: SettlementRecord[],
  participantIds: string[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const id of participantIds) balances[id] = 0;

  for (const exp of expenses) {
    balances[exp.paidById] = (balances[exp.paidById] ?? 0) + exp.amountPaise;
    for (const share of exp.shares) {
      balances[share.participantId] = (balances[share.participantId] ?? 0) - share.amountPaise;
    }
  }

  for (const st of settlements) {
    // Paying a settlement reduces debtor's negative balance (+amountPaise)
    // and reduces creditor's positive balance (-amountPaise)
    balances[st.fromId] = (balances[st.fromId] ?? 0) + st.amountPaise;
    balances[st.toId] = (balances[st.toId] ?? 0) - st.amountPaise;
  }

  return balances;
}

/**
 * Greedy debt simplification: produces the minimum number of transfers
 * needed to settle all net balances.
 */
export function simplifySettlements(balances: Record<string, number>): SuggestedSettlement[] {
  const debtors: { id: string; amount: number }[] = [];
  const creditors: { id: string; amount: number }[] = [];

  for (const [id, bal] of Object.entries(balances)) {
    if (bal < -1) debtors.push({ id, amount: -bal });
    else if (bal > 1) creditors.push({ id, amount: bal });
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const result: SuggestedSettlement[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const transfer = Math.min(d.amount, c.amount);

    if (transfer > 0) {
      result.push({ fromId: d.id, toId: c.id, amountPaise: transfer });
    }

    d.amount -= transfer;
    c.amount -= transfer;

    if (d.amount <= 1) i++;
    if (c.amount <= 1) j++;
  }

  return result;
}
