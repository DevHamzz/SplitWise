import { useMemo, useState } from 'react'
import { PillTabs, ProgressButton, Toggle } from '../fx/controls'
import { Modal } from '../fx/scenes'
import { money, sharesFor, toCents, validateExpense } from '../lib/settle'
import type { Expense, Group, SplitMode } from '../lib/types'
import { useStore } from '../store'
import { Avatar } from './Home'

const MODES: { id: SplitMode; label: string }[] = [
  { id: 'equal', label: 'Equal' },
  { id: 'exact', label: 'Exact' },
  { id: 'percent', label: '%' },
  { id: 'shares', label: 'Shares' },
]

const HINT: Record<SplitMode, string> = {
  equal: '',
  exact: '₦ each',
  percent: '% each',
  shares: 'shares',
}

export default function AddExpense({ group, open, onClose }: { group: Group; open: boolean; onClose: () => void }) {
  const addExpense = useStore((s) => s.addExpense)
  const [title, setTitle] = useState('')
  const [amountStr, setAmountStr] = useState('')
  const [paidBy, setPaidBy] = useState(group.members[0]?.id ?? '')
  const [mode, setMode] = useState<SplitMode>('equal')
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(group.members.map((m) => [m.id, true])))
  const [vals, setVals] = useState<Record<string, string>>({})
  const [error, setError] = useState('')

  const draft = useMemo<Omit<Expense, 'id' | 'createdAt'>>(() => {
    const participants = group.members.filter((m) => on[m.id]).map((m) => m.id)
    const values: Record<string, number> = {}
    for (const id of participants) {
      const n = parseFloat(vals[id] ?? '')
      const v = Number.isFinite(n) ? n : 0
      values[id] = mode === 'exact' ? toCents(v) : v
    }
    const amt = parseFloat(amountStr)
    return { title, amount: Number.isFinite(amt) ? toCents(amt) : 0, paidBy, mode, values, participants }
  }, [group.members, on, vals, mode, amountStr, title, paidBy])

  const check = () => {
    const err = validateExpense({ ...draft, id: '', createdAt: 0 })
    setError(err ?? '')
    return !err
  }

  const preview = useMemo(() => {
    if (draft.amount <= 0 || draft.participants.length === 0) return null
    return sharesFor({ ...draft, id: '', createdAt: 0 })
  }, [draft])

  const save = () => {
    addExpense(group.id, draft)
    setTimeout(() => {
      onClose()
      setTitle('')
      setAmountStr('')
      setVals({})
      setMode('equal')
    }, 350)
  }

  return (
    <Modal open={open} onClose={onClose}>
      <div className="stack">
        <h2>Add expense</h2>
        <label className="lbl">What for?<input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Dinner at Yellow Chilli" /></label>
        <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'end' }}>
          <label className="lbl" style={{ flex: 1 }}>Amount (₦)<input className="field mono" inputMode="decimal" value={amountStr} onChange={(e) => setAmountStr(e.target.value)} placeholder="0.00" /></label>
          <label className="lbl" style={{ flex: 1 }}>Paid by
            <select className="field" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
              {group.members.map((m) => <option key={m.id} value={m.id} style={{ color: '#000' }}>{m.name}</option>)}
            </select>
          </label>
        </div>

        <div className="stack" style={{ gap: '.6rem' }}>
          <span className="lbl">Split</span>
          <PillTabs tabs={MODES} value={mode} onChange={(m) => { setMode(m); setError('') }} />
        </div>

        <div className="stack" style={{ gap: '.5rem' }}>
          {group.members.map((m) => (
            <div key={m.id} className="row" style={{ flexWrap: 'nowrap', justifyContent: 'space-between' }}>
              <div className="row" style={{ flexWrap: 'nowrap', gap: '.6rem' }}>
                <Toggle on={!!on[m.id]} onChange={(v) => setOn((o) => ({ ...o, [m.id]: v }))} label={`Include ${m.name}`} />
                <Avatar name={m.name} color={m.color} />
                <strong>{m.name}</strong>
              </div>
              <div className="row" style={{ flexWrap: 'nowrap', gap: '.5rem' }}>
                {mode !== 'equal' && on[m.id] && (
                  <input className="field mono" style={{ width: 92, padding: '.5rem .7rem' }} inputMode="decimal" aria-label={`${m.name} ${HINT[mode]}`} placeholder={HINT[mode]} value={vals[m.id] ?? ''} onChange={(e) => setVals((v) => ({ ...v, [m.id]: e.target.value }))} />
                )}
                {preview && on[m.id] && <span className="badge mono">{money(preview[m.id] ?? 0)}</span>}
              </div>
            </div>
          ))}
        </div>

        {error && <p className="badge red" role="alert">{error}</p>}
        <ProgressButton label="Save expense" loadingLabel="Saving…" doneLabel="Saved" canRun={check} onRun={save} variant="blue" />
      </div>
    </Modal>
  )
}
