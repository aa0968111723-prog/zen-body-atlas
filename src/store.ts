import { create } from 'zustand'
import type { Sex } from './data/body'

export type Mode = 'atlas' | 'anim' | 'self' | 'meditate' | 'micro'
export type AnimKind = 'heart' | 'breath' | 'nerve'
export type SelKind = 'organ' | 'part' | 'meridian' | 'chakra' | 'sanjiao' | 'point'
export interface Selection { kind: SelKind; id: string; side?: 'L' | 'R' | 'M' }
export type ViewName = 'front' | 'back' | 'left' | 'right' | 'reset' | 'focus'
export type SheetState = 'closed' | 'half' | 'full'
export type ChakraTab = 'find' | 'focus' | 'method'
export type Breath = 'off' | '4-4' | '4-6'

export type LayerKey =
  | 'skin' | 'zang' | 'fu' | 'other' | 'spine' | 'skeleton' | 'neuro' | 'vessels' | 'repro'
  | 'm12' | 'm8' | 'points' | 'chakras' | 'sanjiao' | 'labels' | 'anim'
export type Layers = Record<LayerKey, boolean>
export const LAYER_LABEL: Record<LayerKey, string> = {
  skin: '皮膚', zang: '五臟', fu: '六腑', other: '其他器官', spine: '脊椎', skeleton: '骨骼', neuro: '神經', vessels: '血管與氣道', repro: '生殖',
  m12: '十二正經', m8: '奇經八脈', points: '361 經穴', chakras: '十脈輪', sanjiao: '三焦分區', labels: '標籤', anim: '生理動畫',
}
export const LAYER_GROUPS: { id: string; label: string; keys: LayerKey[] }[] = [
  { id: 'structure', label: '身體結構', keys: ['skin', 'skeleton', 'spine'] },
  { id: 'systems', label: '器官與系統', keys: ['zang', 'fu', 'other', 'neuro', 'vessels', 'repro'] },
  { id: 'energy', label: '能量與經絡', keys: ['chakras', 'm12', 'm8', 'points', 'sanjiao'] },
  { id: 'display', label: '顯示', keys: ['labels', 'anim'] },
]
export const DEFAULT_LAYERS: Layers = {
  skin: true, zang: true, fu: true, other: false, spine: false, skeleton: false, neuro: false, vessels: false, repro: false,
  m12: false, m8: false, points: false, chakras: true, sanjiao: false, labels: true, anim: true,
}
export const DEFAULT_OPACITY: Partial<Record<LayerKey, number>> = { skin: 0.32, zang: 1, fu: 1, other: 1, spine: 1, skeleton: 0.9, neuro: 1, vessels: 1, repro: 1 }

const qs = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search)
const initSex: Sex = qs.get('sex') === 'f' ? 'f' : 'm'

interface State {
  mode: Mode
  sex: Sex
  layers: Layers
  opacity: Partial<Record<LayerKey, number>>
  selection: Selection | null
  hover: string | null
  view: { name: ViewName; nonce: number }
  aboutOpen: boolean
  accuracyOpen: boolean
  sheet: SheetState
  panelTab: 'layers' | 'list'
  listTab: 'chakra' | 'organ' | 'meridian' | 'spine'
  chakraTab: ChakraTab
  loaded: boolean
  progress: number
  loadError: string | null
  // meditation
  medRunning: boolean; medOrder: 'practice' | 'keyuan' | 'lo'; medStep: number; medIndex: number
  medTotal: number; medElapsed: number; medBreath: Breath; medFocus: boolean; medChrome: boolean
  // medical animation
  animKind: AnimKind; animPlaying: boolean; animRate: number; animSlow: number; molOpen: string | null
  // micro
  microZ: number; microZView: number; microBranch: 'heart' | 'liver'; microAuto: boolean
  // first-person (我的視角)
  selfInner: boolean; selfLook: number
  setSelf: (p: Partial<Pick<State, 'selfInner'>>) => void
  /** switch between 我的視角 and 第三人稱 keeping the current target */
  swapPerson: () => void
  selfRecenter: () => void
  setMode: (m: Mode) => void
  setSex: (s: Sex) => void
  toggleLayer: (k: LayerKey) => void
  setLayer: (k: LayerKey, v: boolean) => void
  setOpacity: (k: LayerKey, v: number) => void
  resetLayers: () => void
  select: (s: Selection | null) => void
  pick: (kind: SelKind, id: string, side?: 'L' | 'R' | 'M') => void
  setHover: (h: string | null) => void
  requestView: (v: ViewName) => void
  setAbout: (v: boolean) => void
  setAccuracy: (v: boolean) => void
  setSheet: (v: SheetState) => void
  setPanelTab: (t: 'layers' | 'list') => void
  setListTab: (t: State['listTab']) => void
  setChakraTab: (t: ChakraTab) => void
  setLoad: (p: Partial<Pick<State, 'loaded' | 'progress' | 'loadError'>>) => void
  setMed: (p: Partial<Pick<State, 'medRunning' | 'medOrder' | 'medStep' | 'medIndex' | 'medTotal' | 'medElapsed' | 'medBreath' | 'medFocus' | 'medChrome'>>) => void
  setMicro: (p: Partial<Pick<State, 'microZ' | 'microZView' | 'microBranch' | 'microAuto'>>) => void
  setAnim: (p: Partial<Pick<State, 'animKind' | 'animPlaying' | 'animRate' | 'animSlow' | 'molOpen'>>) => void
}

/** chakras that have no sourced position: card opens, camera does not fly */
const NO_FLY = new Set(['jixiang', 'erkong'])

export const useStore = create<State>((set, get) => ({
  mode: 'atlas',
  sex: initSex,
  layers: { ...DEFAULT_LAYERS },
  opacity: { ...DEFAULT_OPACITY },
  selection: null,
  hover: null,
  view: { name: 'reset', nonce: 0 },
  aboutOpen: false,
  accuracyOpen: false,
  sheet: 'closed',
  panelTab: 'layers',
  listTab: 'chakra',
  chakraTab: 'find',
  loaded: false,
  progress: 0,
  loadError: null,
  medRunning: false, medOrder: 'practice', medStep: 30, medIndex: -1, medTotal: 0, medElapsed: 0, medBreath: 'off', medFocus: false, medChrome: true,
  animKind: 'heart', animPlaying: true, animRate: 75, animSlow: 1, molOpen: null,
  microZ: 0, microZView: 0, microBranch: 'heart', microAuto: false,
  selfInner: true, selfLook: 0,
  setSelf: (p) => set(p),
  selfRecenter: () => set((s) => ({ selfLook: s.selfLook + 1 })),
  swapPerson: () => {
    const s = get()
    const sel = s.selection && (s.selection.kind === 'organ' || s.selection.kind === 'chakra') ? s.selection : null
    if (s.mode === 'self') { set({ mode: 'atlas', selection: sel, sheet: sel ? 'half' : s.sheet }); if (sel) get().requestView('focus'); else get().requestView('reset') }
    else set({ mode: 'self', selection: sel, sheet: 'half', medRunning: false, medFocus: false, microAuto: false })
  },
  setMode: (mode) => set({ mode, selection: null, medRunning: false, medIndex: -1, medFocus: false, microAuto: false, sheet: mode === 'meditate' || mode === 'anim' || mode === 'self' ? 'half' : 'closed' }),
  setSex: (sex) => {
    if (sex === get().sex) return
    set({ sex, loaded: false, progress: 0 })
  },
  toggleLayer: (k) => set((s) => ({ layers: { ...s.layers, [k]: !s.layers[k] } })),
  setLayer: (k, v) => set((s) => ({ layers: { ...s.layers, [k]: v } })),
  setOpacity: (k, v) => set((s) => ({ opacity: { ...s.opacity, [k]: v } })),
  resetLayers: () => set({ layers: { ...DEFAULT_LAYERS }, opacity: { ...DEFAULT_OPACITY } }),
  select: (selection) => set({ selection }),
  pick: (kind, id, side) => {
    const s = get()
    const patch: Partial<State> = { selection: { kind, id, side }, sheet: s.sheet === 'full' ? 'full' : 'half' }
    if (kind === 'chakra') patch.chakraTab = s.selection?.kind === 'chakra' ? s.chakraTab : 'find'
    if (kind === 'chakra' && !s.layers.chakras) patch.layers = { ...s.layers, chakras: true }
    if (kind === 'point' && !s.layers.points) patch.layers = { ...(patch.layers ?? s.layers), points: true }
    if (kind === 'meridian') {
      const m8 = ['CV', 'GV', 'CHONG', 'DAI', 'YINQIAO', 'YANGQIAO', 'YINWEI', 'YANGWEI'].includes(id)
      const l = patch.layers ?? s.layers
      if (m8 && !l.m8) patch.layers = { ...l, m8: true }
      if (!m8 && !l.m12) patch.layers = { ...l, m12: true }
    }
    set(patch)
    if (!(kind === 'chakra' && NO_FLY.has(id))) get().requestView('focus')
  },
  setHover: (hover) => set({ hover }),
  requestView: (name) => set((s) => ({ view: { name, nonce: s.view.nonce + 1 } })),
  setAbout: (aboutOpen) => set({ aboutOpen }),
  setAccuracy: (accuracyOpen) => set({ accuracyOpen }),
  setSheet: (sheet) => set({ sheet }),
  setPanelTab: (panelTab) => set({ panelTab }),
  setListTab: (listTab) => set({ listTab }),
  setChakraTab: (chakraTab) => set({ chakraTab }),
  setLoad: (p) => set(p),
  setMed: (p) => set(p),
  setMicro: (p) => set(p),
  setAnim: (p) => set(p),
}))
