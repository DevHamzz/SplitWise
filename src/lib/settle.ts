import type { Expense, Settlement } from './types'

/**
 * Split `total` cents across ids by integer weights using the largest-remainder
 * method so the parts always sum to exactly `total`.
 */
export function allocate(total: number, weights: Record<string, number>): Record<string, number> {
  const ids = Object.keys(weights)
  const sum = ids.reduce((s, id) => s + weights[id], 0)
  const out: Record<string, number> = {}
  if (ids.length === 0) return out
  if (sum <= 0) {
    ids.forEach((id) => (out[id] = 0))
    return out
  }
  let assigned = 0
  const remainders: { id: string; rem: number }[] = []
  for (const id of ids) {
    const raw = (total * weights[id]) / sum
    const floor = Math.floor(raw)
    out[id] = floor
    assigned += floor
    remainders.push({ id, rem: raw - floor })
  }
  remainders.sort((a, b) => b.rem - a.rem)
  let left = total - assigned
  for (let i = 0; left > 0 && i < remainders.length; i++, left--) {
    out[remainders[i].id] += 1
  }
  return out
}

/** How much each participant owes for one expense, in cents. */
export function sharesFor(expense: Expense): Record<string, number> {
  const { amount, mode, values, participants } = expense
  switch (mode) {
    case 'equal': {
      const w: Record<string, number> = {}
      participants.forEach((id) => (w[id] = 1))
      return allocate(amount, w)
    }
    case 'exact': {
      const out: Record<string, number> = {}
      participants.forEach((id) => (out[id] = Math.round(values[id] ?? 0)))
      return out
    }
    case 'percent': {
      const w: Record<string, number> = {}
      // percent has 2 decimals of precision -> scale to integers
      participants.forEach((id) => (w[id] = Math.round((values[id] ?? 0) * 100)))
      return allocate(amount, w)
    }
    case 'shares': {
      const w: Record<string, number> = {}
      participants.forEach((id) => (w[id] = values[id] ?? 0))
      return allocate(amount, w)
    }
  }
}

/** Validate that the split inputs actually describe the whole amount. */
export function validateExpense(expense: Expense): string | null {
  if (!expense.title.trim()) return 'Give it a title'
  if (expense.amount <= 0) return 'Amount must be above zero'
  if (expense.participants.length === 0) return 'Pick at least one person'
  if (expense.mode === 'exact') {
    const total = expense.participants.reduce((s, id) => s + Math.round(expense.values[id] ?? 0), 0)
    if (total !== expense.amount) return 'Exact amounts must add up to the total'
  }
  if (expense.mode === 'percent') {
    const total = expense.participants.reduce((s, id) => s + (expense.values[id] ?? 0), 0)
    if (Math.abs(total - 100) > 0.001) return 'Percentages must add up to 100'
  }
  if (expense.mode === 'shares') {
    const total = expense.participants.reduce((s, id) => s + (expense.values[id] ?? 0), 0)
    if (total <= 0) return 'Give at least one person a share'
  }
  return null
}

/** Net balance per member: positive = is owed money, negative = owes money. */
export function balances(
  memberIds: string[],
  expenses: Expense[],
  settled: Settlement[] = [],
): Record<string, number> {
  const bal: Record<string, number> = {}
  memberIds.forEach((id) => (bal[id] = 0))
  for (const e of expenses) {
    bal[e.paidBy] = (bal[e.paidBy] ?? 0) + e.amount
    const owed = sharesFor(e)
    for (const id of Object.keys(owed)) bal[id] = (bal[id] ?? 0) - owed[id]
  }
  for (const s of settled) {
    bal[s.from] = (bal[s.from] ?? 0) + s.amount
    bal[s.to] = (bal[s.to] ?? 0) - s.amount
  }
  return bal
}

/**
 * Greedy minimal-transfer settlement: repeatedly match the biggest debtor with
 * the biggest creditor. Produces at most n-1 transfers.
 */
export function calculateSettlements(bal: Record<string, number>): Settlement[] {
  const creditors = Object.entries(bal)
    .filter(([, v]) => v > 0)
    .map(([id, v]) => ({ id, v }))
  const debtors = Object.entries(bal)
    .filter(([, v]) => v < 0)
    .map(([id, v]) => ({ id, v: -v }))
  const out: Settlement[] = []
  while (creditors.length && debtors.length) {
    creditors.sort((a, b) => b.v - a.v)
    debtors.sort((a, b) => b.v - a.v)
    const c = creditors[0]
    const d = debtors[0]
    const amt = Math.min(c.v, d.v)
    out.push({ from: d.id, to: c.id, amount: amt })
    c.v -= amt
    d.v -= amt
    if (c.v === 0) creditors.shift()
    if (d.v === 0) debtors.shift()
  }
  return out
}

export const toCents = (n: number) => Math.round(n * 100)
export const fromCents = (c: number) => c / 100
export const money = (cents: number, currency = '₦') =>
  `${currency}${(cents / 100).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
