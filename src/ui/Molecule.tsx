import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useStore } from '../store'

const BASE = import.meta.env.BASE_URL
export interface MolInfo { id: string; zh: string; en: string; why: string; cite: string; doi: string }
export const MOLS: Record<string, MolInfo> = {
  '4HHB': { id: '4HHB', zh: '人類去氧血紅素', en: 'Human deoxyhaemoglobin, 1.74 Å', why: '紅血球內運送氧氣的蛋白：四條鏈各帶一個血基質（紅色棒狀）。', cite: 'Fermi G., Perutz M.F. et al. J Mol Biol 1984;175:159–174', doi: 'https://doi.org/10.1016/0022-2836(84)90472-8' },
  '6AGF': { id: '6AGF', zh: '人類電壓門控鈉離子通道 Nav1.4＋β1', en: 'Human Nav1.4–β1 complex (cryo-EM)', why: '動作電位去極化時打開、讓鈉離子流入的通道（骨骼肌型）。為減少檔案只保留主鏈。', cite: 'Pan X. et al. Science 2018;362:eaau2486', doi: 'https://doi.org/10.1126/science.aau2486' },
  '1BNA': { id: '1BNA', zh: 'B 型 DNA 十二聚體', en: 'B-DNA dodecamer', why: '經典右手雙螺旋，一圈約 10 個鹼基對。', cite: 'Drew H.R. et al. PNAS 1981;78:2179–2183', doi: 'https://doi.org/10.1073/pnas.78.4.2179' },
  '1AOI': { id: '1AOI', zh: '核小體核心顆粒', en: 'Nucleosome core particle, 146 bp DNA', why: '八個組蛋白外纏約 146 bp DNA，是染色質的基本單位。為減少檔案只保留蛋白主鏈。', cite: 'Luger K. et al. Nature 1997;389:251–260', doi: 'https://doi.org/10.1038/38444' },
}

/** lazy 3Dmol.js (BSD-3-Clause) viewer in its own canvas; PDB coordinates are CC0 (wwPDB). */
export function MoleculeViewer() {
  const id = useStore((s) => s.molOpen)
  const close = () => useStore.getState().setAnim({ molOpen: null })
  const box = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'err'>('loading')
  useEffect(() => {
    if (!id || !box.current) return
    let viewer: { clear: () => void } | null = null
    let alive = true
    setState('loading')
    Promise.all([import('3dmol'), fetch(BASE + 'pdb/' + id + '.pdb').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text() })])
      .then(([mod, pdb]) => {
        if (!alive || !box.current) return
        const $3Dmol = (mod as unknown as { default?: unknown }).default ?? mod
        const lib = $3Dmol as { createViewer: (el: HTMLElement, o: object) => any }
        const v = lib.createViewer(box.current, { backgroundColor: 'white', antialias: true })
        v.addModel(pdb, 'pdb')
        v.setStyle({}, { cartoon: { color: 'spectrum' } })
        v.setStyle({ hetflag: true }, { stick: { colorscheme: 'redCarbon', radius: 0.25 } })
        if (id === '1BNA' || id === '1AOI') v.setStyle({ resn: ['DA', 'DT', 'DG', 'DC'] }, { cartoon: { color: '#0f766e' }, stick: { radius: 0.12, colorscheme: 'grayCarbon' } })
        v.zoomTo(); v.render(); v.spin('y', 0.4)
        viewer = v
        setState('ok')
      })
      .catch((e) => { console.warn('[mol] load failed', e); if (alive) setState('err') })
    return () => { alive = false; try { viewer?.clear() } catch { /* noop */ } }
  }, [id])
  useEffect(() => {
    if (!id) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [id])
  if (!id) return null
  const m = MOLS[id]
  return (
    <div className="about-wrap" role="dialog" aria-modal="true" aria-label={m.zh + ' 分子結構'} onClick={close}>
      <article className="about mol" onClick={(e) => e.stopPropagation()} data-testid="mol-viewer">
        <button className="close icon-btn" onClick={close} aria-label="關閉" data-testid="mol-close"><X size={18} /></button>
        <h2>{m.zh}<small> PDB {m.id}</small></h2>
        <p className="mut">{m.en}</p>
        <div className="mol-box" ref={box} data-state={state} data-testid="mol-canvas">{state === 'loading' && <span>載入分子結構…</span>}{state === 'err' && <span>無法載入分子檔</span>}</div>
        <p>{m.why}</p>
        <p className="fine">座標：Protein Data Bank（wwPDB）{m.id}，CC0 1.0。原論文：<a href={m.doi} target="_blank" rel="noreferrer">{m.cite}</a>。檢視器：3Dmol.js（BSD-3-Clause）。已刪除水分子與氫原子。</p>
      </article>
    </div>
  )
}
