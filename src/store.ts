import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Expense, Group, Member, Settlement } from './lib/types'

export const PALETTE = ['#ffd23f', '#e0343c', '#2a55c9', '#1f8f5a', '#f4efe3', '#ff8a3d']
export const uid = () => Math.random().toString(36).slice(2, 10)

interface State {
  groups: Group[]
  addGroup: (name: string, emoji: string, memberNames: string[]) => string
  deleteGroup: (id: string) => void
  addExpense: (groupId: string, e: Omit<Expense, 'id' | 'createdAt'>) => void
  deleteExpense: (groupId: string, expenseId: string) => void
  recordSettlement: (groupId: string, s: Settlement) => void
  exportJson: () => string
  importJson: (json: string) => boolean
}

const mkMembers = (names: string[]): Member[] =>
  names.map((name, i) => ({ id: uid(), name, color: PALETTE[i % PALETTE.length] }))

function seed(): Group[] {
  const members = mkMembers(['You', 'Ada', 'Tunde', 'Zainab'])
  const [you, ada, tunde, zainab] = members.map((m) => m.id)
  const now = Date.now()
  return [
    {
      id: uid(),
      name: 'Lagos Weekend',
      emoji: '🏝️',
      members,
      createdAt: now,
      settled: [],
      expenses: [
        { id: uid(), title: 'Airbnb', amount: 18000000, paidBy: you, mode: 'equal', values: {}, participants: [you, ada, tunde, zainab], createdAt: now - 4e5 },
        { id: uid(), title: 'Suya night', amount: 2400000, paidBy: ada, mode: 'shares', values: { [you]: 1, [ada]: 2, [tunde]: 1, [zainab]: 1 }, participants: [you, ada, tunde, zainab], createdAt: now - 3e5 },
        { id: uid(), title: 'Uber to island', amount: 1500000, paidBy: tunde, mode: 'equal', values: {}, participants: [you, tunde, zainab], createdAt: now - 2e5 },
        { id: uid(), title: 'Drinks', amount: 3200000, paidBy: zainab, mode: 'percent', values: { [you]: 40, [ada]: 20, [tunde]: 20, [zainab]: 20 }, participants: [you, ada, tunde, zainab], createdAt: now - 1e5 },
      ],
    },
  ]
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      groups: seed(),
      addGroup: (name, emoji, memberNames) => {
        const id = uid()
        const g: Group = {
          id,
          name,
          emoji,
          members: mkMembers(memberNames.length ? memberNames : ['You']),
          expenses: [],
          settled: [],
          createdAt: Date.now(),
        }
        set((s) => ({ groups: [g, ...s.groups] }))
        return id
      },
      deleteGroup: (id) => set((s) => ({ groups: s.groups.filter((g) => g.id !== id) })),
      addExpense: (groupId, e) =>
        set((s) => ({
          groups: s.groups.map((g) =>
            g.id === groupId ? { ...g, expenses: [{ ...e, id: uid(), createdAt: Date.now() }, ...g.expenses] } : g,
          ),
        })),
      deleteExpense: (groupId, expenseId) =>
        set((s) => ({
          groups: s.groups.map((g) =>
            g.id === groupId ? { ...g, expenses: g.expenses.filter((x) => x.id !== expenseId) } : g,
          ),
        })),
      recordSettlement: (groupId, st) =>
        set((s) => ({
          groups: s.groups.map((g) => (g.id === groupId ? { ...g, settled: [...g.settled, st] } : g)),
        })),
      exportJson: () => JSON.stringify(get().groups, null, 2),
      importJson: (json) => {
        try {
          const parsed = JSON.parse(json)
          if (!Array.isArray(parsed)) return false
          set({ groups: parsed as Group[] })
          return true
        } catch {
          return false
        }
      },
    }),
    { name: 'splitwise-lite' },
  ),
)
