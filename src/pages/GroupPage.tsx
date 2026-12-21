import { AnimatePresence, motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { HoldButton, Magnetic, PillTabs } from '../fx/controls'
import { burst } from '../fx/particles'
import { BookFlip, ExplodedView, LetterPortal, Modal, shatter, type Layer } from '../fx/scenes'
import { balances, calculateSettlements, money } from '../lib/settle'
import type { Group } from '../lib/types'
import { useStore } from '../store'
import AddExpense from './AddExpense'
import { Avatar } from './Home'

type Tab = 'overview' | 'expenses' | 'settle'
const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'expenses', label: 'Book' },
  { id: 'settle', label: 'Settle' },
]

export default function GroupPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const group = useStore((s) => s.groups.find((g) => g.id === id))
  if (!group) {
    return (
      <div className="shell">
        <div className="glass pad stack">
          <h2>Group not found</h2>
          <button className="btn" onClick={() => navigate('/')}>← Back home</button>
        </div>
      </div>
    )
  }
  return <GroupView key={group.id} group={group} />
}

function GroupView({ group }: { group: Group }) {
  const navigate = useNavigate()
  const deleteExpense = useStore((s) => s.deleteExpense)
  const recordSettlement = useStore((s) => s.recordSettlement)
  const deleteGroup = useStore((s) => s.deleteGroup)
  const [tab, setTab] = useState<Tab>('overview')
  const [adding, setAdding] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const bal = useMemo(
    () => balances(group.members.map((m) => m.id), group.expenses, group.settled),
    [group],
  )
  const transfers = useMemo(() => calculateSettlements(bal), [bal])

  const name = (mid: string) => group.members.find((m) => m.id === mid)?.name ?? '?'
  const member = (mid: string) => group.members.find((m) => m.id === mid)
  const total = group.expenses.reduce((s, e) => s + e.amount, 0)
  const biggest = group.expenses.reduce<typeof group.expenses[number] | null>((b, e) => (!b || e.amount > b.amount ? e : b), null)
  const topCreditor = Object.entries(bal).sort((a, b) => b[1] - a[1])[0]
  const maxAbs = Math.max(1, ...Object.values(bal).map(Math.abs))

  const layers: Layer[] = [
    { title: 'Total spent', value: money(total), tint: 'blue' },
    { title: 'Biggest expense', value: biggest ? money(biggest.amount) : '—', tint: 'red' },
    { title: 'Owed to', value: topCreditor && topCreditor[1] > 0 ? name(topCreditor[0]) : 'nobody', tint: 'yellow' },
    { title: 'Transfers left', value: String(transfers.length), tint: 'green' },
  ]

  // book pages: 5 entries per page
  const pages = useMemo(() => {
    const out = []
    const per = 5
    for (let i = 0; i < Math.max(group.expenses.length, 1); i += per) {
      const slice = group.expenses.slice(i, i + per)
      out.push(
        <div key={i}>
          <h3>Ledger · p.{out.length + 1}</h3>
          {slice.length === 0 && <p className="muted" style={{ fontWeight: 700 }}>Nothing written yet.</p>}
          {slice.map((e) => (
            <div key={e.id} className="entry" style={{ alignItems: 'center' }}>
              <span style={{ minWidth: 0 }}>
                {e.title}
                <small style={{ display: 'block', opacity: 0.65 }}>{name(e.paidBy)} paid · {e.mode}</small>
              </span>
              <span className="row" style={{ flexWrap: 'nowrap', gap: '.4rem' }}>
                <span className="mono">{money(e.amount)}</span>
                <HoldButton size="sm" label="🗑" holdLabel="…" holdMs={700} onConfirm={() => deleteExpense(group.id, e.id)} />
              </span>
            </div>
          ))}
        </div>,
      )
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group.expenses, group.id])

  return (
    <div className="shell">
      <div className="topbar">
        <button className="btn black sm" onClick={() => shatter(() => navigate('/'))}>← Groups</button>
        <Magnetic><button className="btn" onClick={() => setAdding(true)}>＋ Expense</button></Magnetic>
      </div>

      <div className="stack" style={{ marginBottom: '1.8rem' }}>
        <span style={{ fontSize: '2.6rem' }} className="liquid">{group.emoji}</span>
        <h1 className="stroke" style={{ color: 'var(--yellow-hi)', fontSize: 'clamp(2rem, 7vw, 4.2rem)' }}>
          <LetterPortal text={group.name} />
        </h1>
        <PillTabs tabs={TABS} value={tab} onChange={setTab} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 24, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -16, filter: 'blur(6px)' }} transition={{ duration: 0.25 }}>
          {tab === 'overview' && (
            <div className="stack" style={{ gap: '1.6rem' }}>
              <section className="glass pad stack tint-black">
                <h3>Balances</h3>
                {group.members.map((m) => {
                  const v = bal[m.id] ?? 0
                  return (
                    <div key={m.id} className="row" style={{ flexWrap: 'nowrap' }}>
                      <Avatar name={m.name} color={m.color} />
                      <strong style={{ width: 72 }}>{m.name}</strong>
                      <div style={{ flex: 1, height: 18, borderRadius: 9, border: '3px solid var(--ink)', background: 'rgba(0,0,0,.4)', overflow: 'hidden' }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(Math.abs(v) / maxAbs) * 100}%` }}
                          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
                          style={{ height: '100%', background: v >= 0 ? 'var(--green-hi)' : 'var(--red-hi)' }}
                        />
                      </div>
                      <span className={`badge mono ${v < 0 ? 'red' : 'green'}`}>{v >= 0 ? '+' : '−'}{money(Math.abs(v))}</span>
                    </div>
                  )
                })}
              </section>
              <section className="glass pad"><ExplodedView layers={layers} /></section>
              <div className="row">
                <button className="btn red sm" onClick={() => setConfirmDelete(true)}>Delete group</button>
              </div>
            </div>
          )}

          {tab === 'expenses' && <BookFlip pages={pages} title={group.name} subtitle={`${group.expenses.length} entries`} />}

          {tab === 'settle' && (
            <div className="stack" style={{ gap: '1.4rem' }}>
              {transfers.length === 0 ? (
                <div className="glass pad tint-green stack" style={{ textAlign: 'center' }}>
                  <h2>All square 🎉</h2>
                  <p className="muted">Nobody owes anybody anything.</p>
                </div>
              ) : (
                transfers.map((t) => (
                  <motion.div layout key={`${t.from}-${t.to}`} className="glass pad tint-yellow" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}>
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div className="row" style={{ gap: '.6rem' }}>
                        <Avatar name={name(t.from)} color={member(t.from)?.color ?? '#fff'} />
                        <strong>{name(t.from)}</strong>
                        <span style={{ fontSize: '1.4rem' }}>→</span>
                        <Avatar name={name(t.to)} color={member(t.to)?.color ?? '#fff'} />
                        <strong>{name(t.to)}</strong>
                      </div>
                      <div className="row">
                        <span className="badge mono" style={{ fontSize: '1rem' }}>{money(t.amount)}</span>
                        <HoldButton
                          variant="green"
                          size="sm"
                          label="Hold to settle"
                          holdLabel="Settling…"
                          onConfirm={() => {
                            recordSettlement(group.id, t)
                            burst(innerWidth / 2, innerHeight / 2, 60, 1.5)
                          }}
                        />
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
              {group.settled.length > 0 && (
                <section className="glass pad stack tint-black">
                  <h3>Paid back</h3>
                  {group.settled.map((s, i) => (
                    <div key={i} className="row" style={{ justifyContent: 'space-between' }}>
                      <span>{name(s.from)} → {name(s.to)}</span>
                      <span className="badge green mono">{money(s.amount)}</span>
                    </div>
                  ))}
                </section>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AddExpense key={group.id} group={group} open={adding} onClose={() => setAdding(false)} />

      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)}>
        <div className="stack">
          <h2>Delete {group.name}?</h2>
          <p className="muted">This removes the group and all its expenses.</p>
          <div className="row">
            <button className="btn black" onClick={() => setConfirmDelete(false)}>Cancel</button>
            <HoldButton label="Hold to delete" onConfirm={() => { setConfirmDelete(false); shatter(() => { navigate('/'); deleteGroup(group.id) }) }} />
          </div>
        </div>
      </Modal>
    </div>
  )
}
