import { motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Handoff, HoldButton, Magnetic, OriginMenu, ProgressButton, SearchExpand, Skeleton, VelocityTilt } from '../fx/controls'
import { scatter } from '../fx/particles'
import { LetterPortal, Modal, shatter } from '../fx/scenes'
import { money } from '../lib/settle'
import type { Group } from '../lib/types'
import { useStore } from '../store'

let loadedOnce = false
const TINTS = ['tint-blue', 'tint-red', 'tint-green', 'tint-yellow'] as const
const EMOJIS = ['🏝️', '🍲', '🏠', '✈️', '🎉', '🚗', '🛒', '⚽']

export function Avatar({ name, color }: { name: string; color: string }) {
  return <span className="avatar" style={{ background: color }} title={name}>{name.slice(0, 1).toUpperCase()}</span>
}

function GroupSkeleton() {
  return (
    <div className="grid">
      {[0, 1, 2].map((i) => (
        <div key={i} className="glass pad stack" style={{ minHeight: 210 }}>
          <Skeleton h={44} w={44} r={22} />
          <Skeleton h={28} w="70%" />
          <Skeleton h={18} w="45%" />
          <Skeleton h={38} w="100%" r={19} />
        </div>
      ))}
    </div>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const groups = useStore((s) => s.groups)
  const addGroup = useStore((s) => s.addGroup)
  const deleteGroup = useStore((s) => s.deleteGroup)
  const exportJson = useStore((s) => s.exportJson)
  const importJson = useStore((s) => s.importJson)

  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(!loadedOnce)
  const [creating, setCreating] = useState(false)
  const [toDelete, setToDelete] = useState<Group | null>(null)
  const [name, setName] = useState('')
  const [members, setMembers] = useState('You, ')
  const [emoji, setEmoji] = useState(EMOJIS[0])
  const [note, setNote] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const cardRefs = useRef<Record<string, HTMLElement | null>>({})

  useEffect(() => {
    if (loadedOnce) return
    const t = setTimeout(() => { loadedOnce = true; setLoading(false) }, 1100)
    return () => clearTimeout(t)
  }, [])

  const shown = useMemo(() => groups.filter((g) => g.name.toLowerCase().includes(q.toLowerCase())), [groups, q])

  const open = (id: string) => shatter(() => navigate(`/g/${id}`))

  const doExport = () => {
    const url = URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'splitwise-lite.json' })
    a.click()
    URL.revokeObjectURL(url)
  }
  const doImport = async (f?: File | null) => {
    if (!f) return
    const ok = importJson(await f.text())
    setNote(ok ? 'Imported your groups.' : 'That file is not a valid export.')
    setTimeout(() => setNote(''), 2600)
  }

  const nameOk = () => name.trim().length > 0
  const create = () => {
    const names = members.split(',').map((m) => m.trim()).filter(Boolean)
    const id = addGroup(name.trim(), emoji, names.length ? names : ['You'])
    setCreating(false)
    setName('')
    setMembers('You, ')
    setTimeout(() => open(id), 250)
  }

  return (
    <div className="shell">
      <div className="topbar">
        <h1 className="stroke liquid" style={{ fontSize: 'clamp(2rem, 7vw, 4rem)', color: 'var(--yellow-hi)' }}>
          <LetterPortal text="Splitwise" />
          <br />
          <span style={{ color: '#fff' }}><LetterPortal text="Lite" delay={0.5} /></span>
        </h1>
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <SearchExpand value={q} onChange={setQ} />
          <OriginMenu
            items={[
              { label: '⬇ Export JSON', onSelect: doExport },
              { label: '⬆ Import JSON', onSelect: () => fileRef.current?.click() },
            ]}
            trigger={({ onClick }) => <button className="icon-btn" aria-label="More" onClick={onClick}>⋯</button>}
          />
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => { doImport(e.target.files?.[0]); e.target.value = '' }} />
        </div>
      </div>

      {note && <p className="badge green" role="status" style={{ marginBottom: '1rem' }}>{note}</p>}

      <div className="row" style={{ justifyContent: 'space-between', margin: '0 0 1.6rem' }}>
        <h2>Your groups <span className="badge">{groups.length}</span></h2>
        <Magnetic>
          <button className="btn" onClick={() => setCreating(true)}>＋ New group</button>
        </Magnetic>
      </div>

      <Handoff loading={loading} skeleton={<GroupSkeleton />}>
        {shown.length === 0 ? (
          <div className="glass pad" style={{ textAlign: 'center' }}>
            <h3>{q ? `Nothing matches “${q}”` : 'No groups yet'}</h3>
            <p className="muted" style={{ marginTop: '.5rem' }}>{q ? 'Try another word.' : 'Create one to start splitting.'}</p>
          </div>
        ) : (
          <div className="grid">
            {shown.map((g, i) => {
              const total = g.expenses.reduce((s, e) => s + e.amount, 0)
              return (
                <motion.div key={g.id} layout initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, type: 'spring', stiffness: 220, damping: 20 }}>
                  <VelocityTilt>
                    <article
                      ref={(el) => { cardRefs.current[g.id] = el }}
                      className={`glass pad stack ${TINTS[i % TINTS.length]}`}
                      style={{ minHeight: 210, cursor: 'pointer' }}
                      onClick={() => open(g.id)}
                      onKeyDown={(e) => e.key === 'Enter' && open(g.id)}
                      tabIndex={0}
                    >
                      <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                        <span className="liquid" style={{ fontSize: '2.4rem' }}>{g.emoji}</span>
                        <OriginMenu
                          items={[
                            { label: 'Open', onSelect: () => open(g.id) },
                            { label: 'Delete…', danger: true, onSelect: () => setToDelete(g) },
                          ]}
                          trigger={({ onClick }) => (
                            <button className="icon-btn" style={{ width: '2.4rem', height: '2.4rem' }} aria-label={`Options for ${g.name}`} onClick={(e) => { e.stopPropagation(); onClick(e) }}>⋯</button>
                          )}
                        />
                      </div>
                      <h2>{g.name}</h2>
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <div className="row" style={{ gap: '.2rem' }}>
                          {g.members.slice(0, 5).map((m) => <Avatar key={m.id} name={m.name} color={m.color} />)}
                        </div>
                        <span className="badge mono">{money(total)}</span>
                      </div>
                      <span className="muted" style={{ fontWeight: 700 }}>{g.expenses.length} expense{g.expenses.length === 1 ? '' : 's'} · {g.members.length} people</span>
                    </article>
                  </VelocityTilt>
                </motion.div>
              )
            })}
          </div>
        )}
      </Handoff>

      <Modal open={creating} onClose={() => setCreating(false)}>
        <div className="stack">
          <h2>New group</h2>
          <label className="lbl">Name<input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Abuja trip" autoFocus /></label>
          <label className="lbl">People (comma separated)<input className="field" value={members} onChange={(e) => setMembers(e.target.value)} placeholder="You, Ada, Tunde" /></label>
          <div className="row" role="radiogroup" aria-label="Emoji">
            {EMOJIS.map((e) => (
              <button key={e} role="radio" aria-checked={emoji === e} className="icon-btn" style={{ outline: emoji === e ? '3px solid var(--yellow-hi)' : 'none' }} onClick={() => setEmoji(e)}>{e}</button>
            ))}
          </div>
          <ProgressButton label="Create group" loadingLabel="Creating…" doneLabel="Created" canRun={nameOk} onRun={create} variant="green" />
        </div>
      </Modal>

      <Modal open={!!toDelete} onClose={() => setToDelete(null)}>
        {toDelete && (
          <div className="stack">
            <h2>Delete {toDelete.name}?</h2>
            <p className="muted">All {toDelete.expenses.length} expenses in this group will be removed. This can’t be undone.</p>
            <div className="row">
              <button className="btn black" onClick={() => setToDelete(null)}>Cancel</button>
              <HoldButton
                label="Hold to delete"
                onConfirm={() => {
                  const g = toDelete
                  const el = cardRefs.current[g.id]
                  setToDelete(null)
                  if (el) scatter(el)
                  setTimeout(() => deleteGroup(g.id), 120)
                }}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
