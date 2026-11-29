import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Scene } from './three/Scene'
import { ChakraLabels } from './ui/ChakraLabels'
import { TagLayer } from './three/Tag'
import { startBodyLoad } from './three/useBody'
import { TopBar } from './ui/TopBar'
import { Panel } from './ui/Panel'
import { InfoCard } from './ui/InfoCard'
import { ViewPad } from './ui/ViewPad'
import { MeditationPanel, MeditationRunner } from './ui/Meditation'
import { MicroHud } from './ui/MicroHud'
import { About } from './ui/About'
import { Loader } from './ui/Loader'
import { Disclaimer, HudFrame } from './ui/Hud'
import { useStore } from './store'

export default function App() {
  const mode = useStore((s) => s.mode)
  const sel = useStore((s) => s.selection)
  useEffect(() => { startBodyLoad() }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { useStore.getState().select(null); useStore.getState().setAbout(false) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => { document.documentElement.dataset.mode = mode }, [mode])
  return (
    <div className={'app mode-' + mode + (sel ? ' has-sel' : '')}>
      <Scene />
      <TagLayer />
      <ChakraLabels />
      <HudFrame />
      <TopBar />
      {mode === 'atlas' && <Panel />}
      <AnimatePresence mode="wait">
        {sel && mode === 'atlas' && (
          <motion.div key={sel.kind + sel.id} className="card-wrap" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.22 }}>
            <InfoCard />
          </motion.div>
        )}
      </AnimatePresence>
      <ViewPad />
      <MeditationPanel />
      <MeditationRunner />
      <MicroHud />
      <About />
      <Loader />
      <Disclaimer />
    </div>
  )
}
