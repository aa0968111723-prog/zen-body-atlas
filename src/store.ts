import { create } from 'zustand'

export type Mode = 'atlas' | 'meditate' | 'micro'
export type SelKind = 'organ' | 'meridian' | 'chakra' | 'sanjiao'
export interface Selection { kind: SelKind; id: string }
export type ViewName = 'front' | 'back' | 'left' | 'right' | 'reset' | 'focus'
export interface Layers {
  skin: boolean; zang: boolean; fu: boolean; other: boolean
  m12: boolean; m8: boolean; chakras: boolean; sanjiao: boolean; labels: boolean
}
export const LAYER_LABEL: Record<keyof Layers, string> = {
  skin: '皮膚', zang: '五臟', fu: '六腑', other: '其他器官', m12: '十二正經', m8: '奇經八脈',
  chakras: '十脈輪', sanjiao: '三焦分區', labels: '標籤',
}

interface State {
  mode: Mode
  layers: Layers
  selection: Selection | null
  hover: string | null
  view: { name: ViewName; nonce: number }
  aboutOpen: boolean
  sheetOpen: boolean
  loaded: boolean
  progress: number
  loadError: string | null
  // meditation
  medRunning: boolean; medOrder: 'practice' | 'keyuan' | 'lo'; medStep: number; medSeconds: number; medIndex: number
  medTotal: number; medElapsed: number
  // micro
  microZ: number; microZView: number; microBranch: 'heart' | 'liver'; microAuto: boolean
  setMode: (m: Mode) => void
  toggleLayer: (k: keyof Layers) => void
  setLayer: (k: keyof Layers, v: boolean) => void
  select: (s: Selection | null) => void
  setHover: (h: string | null) => void
  requestView: (v: ViewName) => void
  setAbout: (v: boolean) => void
  setSheet: (v: boolean) => void
  setLoad: (p: Partial<Pick<State, 'loaded' | 'progress' | 'loadError'>>) => void
  setMed: (p: Partial<Pick<State, 'medRunning' | 'medOrder' | 'medStep' | 'medIndex' | 'medTotal' | 'medElapsed' | 'medSeconds'>>) => void
  setMicro: (p: Partial<Pick<State, 'microZ' | 'microZView' | 'microBranch' | 'microAuto'>>) => void
}

export const useStore = create<State>((set) => ({
  mode: 'atlas',
  layers: { skin: true, zang: true, fu: true, other: false, m12: false, m8: false, chakras: true, sanjiao: false, labels: true },
  selection: null,
  hover: null,
  view: { name: 'reset', nonce: 0 },
  aboutOpen: false,
  sheetOpen: false,
  loaded: false,
  progress: 0,
  loadError: null,
  medRunning: false, medOrder: 'practice', medStep: 20, medSeconds: 0, medIndex: -1, medTotal: 0, medElapsed: 0,
  microZ: 0, microZView: 0, microBranch: 'heart', microAuto: false,
  setMode: (mode) => set({ mode, selection: null, medRunning: false, medIndex: -1, microAuto: false }),
  toggleLayer: (k) => set((s) => ({ layers: { ...s.layers, [k]: !s.layers[k] } })),
  setLayer: (k, v) => set((s) => ({ layers: { ...s.layers, [k]: v } })),
  select: (selection) => set({ selection }),
  setHover: (hover) => set({ hover }),
  requestView: (name) => set((s) => ({ view: { name, nonce: s.view.nonce + 1 } })),
  setAbout: (aboutOpen) => set({ aboutOpen }),
  setSheet: (sheetOpen) => set({ sheetOpen }),
  setLoad: (p) => set(p),
  setMed: (p) => set(p),
  setMicro: (p) => set(p),
}))
