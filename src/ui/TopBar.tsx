import { useEffect, useState } from 'react'
import { Atom, BadgeCheck, HeartPulse, Info, Orbit, Search, Sparkles, X, PersonStanding } from 'lucide-react'
import { useStore, type Mode } from '../store'
import { addPoints, search } from '../lib/search'
import { pick } from '../lib/select'
import { loadAcu } from '../data/body'
import { startBodyLoad } from '../three/useBody'

const MODES: { id: Mode; label: string; icon: React.ReactNode }[] = [
  { id: 'atlas', label: '圖譜', icon: <Orbit size={16} /> },
  { id: 'anim', label: '醫學動畫', icon: <HeartPulse size={16} /> },
  { id: 'self', label: '我的視角', icon: <PersonStanding size={16} /> },
  { id: 'meditate', label: '禪定', icon: <Sparkles size={16} /> },
  { id: 'micro', label: '微觀', icon: <Atom size={16} /> },
]

export function SexSwitch() {
  const sex = useStore((s) => s.sex)
  const loaded = useStore((s) => s.loaded)
  const set = (v: 'm' | 'f') => {
    if (v === sex) return
    useStore.getState().setSex(v)
    const u = new URL(location.href)
    if (v === 'f') u.searchParams.set('sex', 'f'); else u.searchParams.delete('sex')
    history.replaceState(history.state, '', u)
    startBodyLoad(v)
  }
  return (
    <div className="sexsw" role="radiogroup" aria-label="人體模型" data-testid="sex-switch">
      {(['m', 'f'] as const).map((v) => (
        <button key={v} role="radio" aria-checked={sex === v} className={sex === v ? 'on' : ''} onClick={() => set(v)} data-testid={'sex-' + v} aria-busy={sex === v && !loaded}>
          {v === 'm' ? '男' : '女'}
        </button>
      ))}
    </div>
  )
}

export function TopBar() {
  const mode = useStore((s) => s.mode)
  const setMode = useStore((s) => s.setMode)
  const setAbout = useStore((s) => s.setAbout)
  const setAcc = useStore((s) => s.setAccuracy)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [, bump] = useState(0)
  useEffect(() => { loadAcu().then((a) => { addPoints(a); bump((x) => x + 1) }) }, [])
  const results = q.trim() ? search(q) : []
  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo" aria-hidden><i /></span>
        <div><b>氣脈人體圖譜</b><small>ZEN BODY ATLAS</small></div>
      </div>
      <nav className="modes" role="tablist" aria-label="模式">
        {MODES.map((m) => (
          <button key={m.id} role="tab" aria-selected={mode === m.id} className={mode === m.id ? 'on' : ''} data-testid={'mode-' + m.id} onClick={() => setMode(m.id)}>
            {m.icon}<span>{m.label}</span>
          </button>
        ))}
      </nav>
      {mode !== 'micro' && <SexSwitch />}
      <div className={'search' + (open ? ' open' : '')}>
        <button className="icon-btn search-toggle" aria-label={open ? '關閉搜尋' : '搜尋'} aria-expanded={open} onClick={() => setOpen((v) => !v)} data-testid="search-toggle">
          {open ? <X size={18} /> : <Search size={18} />}
        </button>
        <div className="search-box">
          <Search size={15} className="s-ico" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜尋 器官・穴位代碼・經絡・脈輪" aria-label="搜尋" data-testid="search"
            onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) { pick(results[0].kind, results[0].id); setQ(''); setOpen(false) } }} />
          {results.length > 0 && (
            <ul className="results" data-testid="search-results">
              {results.map((r) => (
                <li key={r.kind + r.id}>
                  <button onClick={() => { pick(r.kind, r.id); setQ(''); setOpen(false) }}><b>{r.label}</b><small>{r.sub}</small></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <button className="icon-btn acc-btn" aria-label="準確度說明" data-testid="accuracy-open" onClick={() => setAcc(true)}><BadgeCheck size={18} /><span>準確度</span></button>
      <button className="icon-btn" aria-label="關於與授權" data-testid="about-open" onClick={() => setAbout(true)}><Info size={18} /></button>
    </header>
  )
}
