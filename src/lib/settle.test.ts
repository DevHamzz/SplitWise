import { describe, expect, it } from 'vitest'
import { allocate, balances, calculateSettlements, sharesFor, validateExpense } from './settle'
import type { Expense } from './types'

const mk = (p: Partial<Expense>): Expense => ({
  id: 'e',
  title: 't',
  amount: 10000,
  paidBy: 'a',
  mode: 'equal',
  values: {},
  participants: ['a', 'b', 'c'],
  createdAt: 0,
  ...p,
})

describe('allocate', () => {
  it('always sums to the total', () => {
    const r = allocate(10000, { a: 1, b: 1, c: 1 })
    expect(Object.values(r).reduce((s, v) => s + v, 0)).toBe(10000)
  })
  it('handles zero weights', () => {
    expect(allocate(100, { a: 0, b: 0 })).toEqual({ a: 0, b: 0 })
  })
})

describe('sharesFor', () => {
  it('splits equally with penny rounding', () => {
    const s = sharesFor(mk({}))
    expect(Object.values(s).reduce((x, y) => x + y, 0)).toBe(10000)
    expect(Math.max(...Object.values(s)) - Math.min(...Object.values(s))).toBeLessThanOrEqual(1)
  })
  it('splits by percent', () => {
    const s = sharesFor(mk({ mode: 'percent', values: { a: 50, b: 30, c: 20 } }))
    expect(s).toEqual({ a: 5000, b: 3000, c: 2000 })
  })
  it('splits by shares', () => {
    const s = sharesFor(mk({ mode: 'shares', values: { a: 2, b: 1, c: 1 } }))
    expect(s).toEqual({ a: 5000, b: 2500, c: 2500 })
  })
  it('uses exact amounts', () => {
    const s = sharesFor(mk({ mode: 'exact', values: { a: 7000, b: 2000, c: 1000 } }))
    expect(s).toEqual({ a: 7000, b: 2000, c: 1000 })
  })
})

describe('validateExpense', () => {
  it('rejects exact amounts that do not add up', () => {
    expect(validateExpense(mk({ mode: 'exact', values: { a: 1, b: 1, c: 1 } }))).toMatch(/add up/)
  })
  it('rejects percent not totalling 100', () => {
    expect(validateExpense(mk({ mode: 'percent', values: { a: 50, b: 30, c: 10 } }))).toMatch(/100/)
  })
  it('accepts a valid equal split', () => {
    expect(validateExpense(mk({}))).toBeNull()
  })
})

describe('balances + settlements', () => {
  it('payer is owed the others share', () => {
    const b = balances(['a', 'b', 'c'], [mk({ amount: 9000 })])
    expect(b).toEqual({ a: 6000, b: -3000, c: -3000 })
  })
  it('nets to zero and uses at most n-1 transfers', () => {
    const expenses = [
      mk({ amount: 9000, paidBy: 'a' }),
      mk({ amount: 6000, paidBy: 'b' }),
      mk({ amount: 3000, paidBy: 'c', participants: ['a', 'c'] }),
    ]
    const b = balances(['a', 'b', 'c'], expenses)
    expect(Object.values(b).reduce((s, v) => s + v, 0)).toBe(0)
    const t = calculateSettlements(b)
    expect(t.length).toBeLessThanOrEqual(2)
    // applying the transfers clears every balance
    const after = { ...b }
    t.forEach((s) => {
      after[s.from] += s.amount
      after[s.to] -= s.amount
    })
    Object.values(after).forEach((v) => expect(v).toBe(0))
  })
  it('recorded payments reduce what is owed', () => {
    const b = balances(['a', 'b'], [mk({ amount: 4000, participants: ['a', 'b'] })], [
      { from: 'b', to: 'a', amount: 2000 },
    ])
    expect(b).toEqual({ a: 0, b: 0 })
  })
})
