export type SplitMode = 'equal' | 'exact' | 'percent' | 'shares'

export interface Member {
  id: string
  name: string
  color: string
}

export interface Expense {
  id: string
  title: string
  amount: number // minor units (cents)
  paidBy: string
  mode: SplitMode
  /** per-member input: exact cents, percent, or share count. Ignored for equal. */
  values: Record<string, number>
  participants: string[]
  createdAt: number
}

export interface Settlement {
  from: string
  to: string
  amount: number // cents
}

export interface Group {
  id: string
  name: string
  emoji: string
  members: Member[]
  expenses: Expense[]
  settled: Settlement[]
  createdAt: number
}
