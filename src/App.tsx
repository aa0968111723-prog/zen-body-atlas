import { useEffect } from 'react'
import { Scene } from './three/Scene'
import { ChakraLabels } from './ui/ChakraLabels'
import { TagLayer } from './three/Tag'
import { startBodyLoad } from './three/useBody'
import { TopBar } from './ui/TopBar'
import { Sheet } from './ui/Sheet'
import { ViewPad } from './ui/ViewPad'
import { MeditationFocus, MeditationRunner } from './ui/Meditation'
import { MicroHud } from './ui/MicroHud'
import { About } from './ui/About'
import { AccuracyPanel } from './ui/Accuracy'
import { MoleculeViewer } from './ui/Molecule'
import { Loader } from './ui/Loader'
import { Disclaimer, HudFrame, SelfHud } from './ui/Hud'
import { useStore } from './store'

export default function App() {
  const mode = useStore((s) => s.mode)
  const sel = useStore((s) => s.selection)
  const sex = useStore((s) => s.sex)
  useEffect(() => { startBodyLoad(useStore.getState().sex) }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const st = useStore.getState()
      if (st.mode === 'meditate' && st.medFocus) return // handled by the focus overlay (two-step)
      if (st.aboutOpen || st.accuracyOpen || st.molOpen) return
      if (st.selection) st.select(null)
      else if (st.sheet !== 'closed') st.setSheet('closed')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { document.documentElement.dataset.mode = mode }, [mode])
  const onDbl = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement
    if (t.tagName === 'CANVAS' && useStore.getState().mode === 'self') { useStore.getState().selfRecenter(); return }
    if (t.tagName !== 'CANVAS' || useStore.getState().mode !== 'atlas') return
    if (useStore.getState().hover) return
    useStore.getState().select(null)
    useStore.getState().requestView('reset')
  }
  return (
    <div className={'app mode-' + mode + ' sex-' + sex + (sel ? ' has-sel' : '')} onDoubleClick={onDbl}>
      <Scene />
      <TagLayer />
      <ChakraLabels />
      <HudFrame />
      <SelfHud />
      <TopBar />
      <Sheet />
      <ViewPad />
      <MeditationFocus />
      <MeditationRunner />
      <MicroHud />
      <About />
      <AccuracyPanel />
      <MoleculeViewer />
      <Loader />
      <Disclaimer />
    </div>
  )
}
