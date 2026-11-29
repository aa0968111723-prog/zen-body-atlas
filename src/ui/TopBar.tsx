import { useState } from 'react'
import { Atom, Info, Orbit, Search, Sparkles, X } from 'lucide-react'
import { useStore, type Mode } from '../store'
import { search } from '../lib/search'
import { pick } from '../lib/select'

const MODES: { id: Mode; label: string; icon: React.ReactNode }[] = [
  { id: 'atlas', label: '圖譜', icon: <Orbit size={15} /> },
  { id: 'meditate', label: '禪定', icon: <Sparkles size={15} /> },
  { id: 'micro', label: '微觀', icon: <Atom size={15} /> },
]

export function TopBar() {
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)
  const setAbout = useStore((s) => s.setAbout)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const results = search(q)
  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo" aria-hidden><i /></span>
        <div>
          <b>氣脈人體圖譜</b>
          <small>ZEN BODY ATLAS</small>
        </div>
      </div>
      <nav className="modes" role="tablist">
        {MODES.map((m) => (
          <button key={m.id} role="tab" aria-selected={mode === m.id} className={mode === m.id ? 'on' : ''} data-testid={'mode-' + m.id} onClick={() => setMode(m.id)}>
            {m.icon}<span>{m.label}</span>
          </button>
        ))}
      </nav>
      <div className={'search' + (open ? ' open' : '')}>
        <button className="icon-btn search-toggle" aria-label="搜尋" onClick={() => setOpen((v) => !v)}>
          {open ? <X size={16} /> : <Search size={16} />}
        </button>
        <div className="search-box">
          <Search size={14} className="s-ico" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜尋 器官・經絡・穴位・脈輪" aria-label="搜尋" data-testid="search" />
          {results.length > 0 && (
            <ul className="results">
              {results.map((r) => (
                <li key={r.kind + r.id}>
                  <button onClick={() => { pick(r.kind, r.id); setQ(''); setOpen(false) }}>
                    <b>{r.label}</b><small>{r.sub}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <button className="icon-btn" aria-label="關於與授權" data-testid="about-open" onClick={() => setAbout(true)}>
        <Info size={17} />
      </button>
    </header>
  )
}
