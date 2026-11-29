import { useStore } from '../store'

export function Loader() {
  const loaded = useStore((s) => s.loaded)
  const progress = useStore((s) => s.progress)
  const err = useStore((s) => s.loadError)
  if (loaded && !err) return null
  const pct = Math.round(progress * 100)
  return (
    <div className="loader" data-testid="loader">
      <div className="ring"><i style={{ ['--p' as string]: `${pct * 3.6}deg` }} /><b>{pct}%</b></div>
      <p>{err ? '模型載入失敗，請重新整理' : '載入人體模型…'}</p>
      {err && <small>{err}</small>}
    </div>
  )
}
