import { useRef } from 'react'
import { useStore } from '../store'

export function Loader() {
  const loaded = useStore((s) => s.loaded)
  const progress = useStore((s) => s.progress)
  const err = useStore((s) => s.loadError)
  const sex = useStore((s) => s.sex)
  const first = useRef(true)
  if (loaded && !err) { first.current = false; return null }
  const pct = Math.round(progress * 100)
  const who = sex === 'f' ? '女性' : '男性'
  if (!first.current && !err) return <div className="loader-pill" role="status" data-testid="loader">載入{who}模型… {pct}%<i style={{ width: pct + '%' }} /></div>
  return (
    <div className="loader" data-testid="loader" role="status">
      <div className="bar"><i style={{ width: pct + '%' }} /></div>
      <p>{err ? '模型載入失敗，請重新整理' : `載入${who}人體模型… ${pct}%`}</p>
      {err && <small>{err}</small>}
    </div>
  )
}
