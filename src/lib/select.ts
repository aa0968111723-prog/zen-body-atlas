import { meridianById, organById } from '../data'
import { useStore, type SelKind } from '../store'

/** Select an item, make sure its layer is visible and fly the camera to it. */
export function pick(kind: SelKind, id: string, focus = true) {
  const st = useStore.getState()
  if (st.mode !== 'atlas') st.setMode('atlas')
  if (kind === 'meridian') {
    const g = meridianById.get(id)?.group
    st.setLayer(g === 'twelve_regular' ? 'm12' : 'm8', true)
  }
  if (kind === 'chakra') st.setLayer('chakras', true)
  if (kind === 'organ' && id === 'sanjiao') st.setLayer('sanjiao', true)
  if (kind === 'organ') {
    const o = organById.get(id)
    if (o && !o.noMesh) st.setLayer(o.group, true)
  }
  useStore.getState().select({ kind, id })
  if (focus) useStore.getState().requestView('focus')
}
