import { organById } from '../data'
import { useStore, type SelKind } from '../store'

/** Single entry point for every picker (3D, labels, lists, search, meditation "看說明"). */
export function pick(kind: SelKind, id: string, side?: 'L' | 'R' | 'M') {
  const st = useStore.getState()
  if (st.mode !== 'atlas') st.setMode('atlas')
  if (kind === 'organ' && id === 'sanjiao') { st.setLayer('sanjiao', true); return useStore.getState().pick('sanjiao', 'upper') }
  if (kind === 'organ') {
    const o = organById.get(id)
    if (o && !o.noMesh) st.setLayer(o.group, true)
  }
  if (kind === 'sanjiao') st.setLayer('sanjiao', true)
  useStore.getState().pick(kind, id, side)
}
