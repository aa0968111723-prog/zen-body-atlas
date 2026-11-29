/**
 * Physiology timing used by the medical-animation mode. Every number here is cited in ANIM_FACTS.
 * Visual amplitudes (how much a mesh scales) are NOT physiological measurements; they are labelled 示意.
 */
import { useStore } from '../store'

/** shared animation clock (seconds of physiological time); advanced by <AnimClock/> */
export const animClock = { t: 0 }

/** OpenStax A&P 2e §19.3: atrial systole ≈100 ms, ventricular systole ≈270 ms, ventricular diastole ≈430 ms (sum 0.8 s ≈ 75 bpm) */
export const CARDIAC_MS = { atrial: 100, vsys: 270, vdia: 430 }
export type HeartPhase = 'atrial' | 'vsys' | 'vdia'
export const HEART_PHASE_LABEL: Record<HeartPhase, string> = { atrial: '心房收縮', vsys: '心室收縮（射血）', vdia: '心室舒張（充盈）' }

export function heartState(t: number, bpm: number) {
  const T = 60 / bpm
  const ph = ((t % T) + T) % T / T // 0..1, proportional scaling of the 75-bpm template (示意)
  const a = CARDIAC_MS.atrial / 800, v = (CARDIAC_MS.atrial + CARDIAC_MS.vsys) / 800
  const phase: HeartPhase = ph < a ? 'atrial' : ph < v ? 'vsys' : 'vdia'
  // visual volume proxy: slight dip at atrial kick, strong dip during ventricular systole, refill in diastole
  let vol: number
  if (ph < a) vol = 1 - 0.15 * Math.sin((ph / a) * Math.PI)
  else if (ph < v) vol = 1 - Math.sin(((ph - a) / (v - a)) * Math.PI * 0.5)
  else vol = Math.min(1, ((ph - v) / (1 - v)) * 1.4)
  return { phase, ph, vol: Math.max(0, Math.min(1, vol)) }
}

/** OpenStax A&P 2e §22.3: adult resting rate 12–18 breaths/min; diaphragm contracts and moves inferiorly on inspiration; tidal volume ≈500 mL */
export type BreathPhase = 'in' | 'out'
export const BREATH_PHASE_LABEL: Record<BreathPhase, string> = { in: '吸氣：橫膈收縮下移', out: '吐氣：橫膈放鬆上移' }
export const INSP_FRACTION = 0.4 // 示意：吸／吐時間比未取特定文獻值
export function breathState(t: number, perMin: number) {
  const T = 60 / perMin
  const ph = ((t % T) + T) % T / T
  const phase: BreathPhase = ph < INSP_FRACTION ? 'in' : 'out'
  const v = ph < INSP_FRACTION ? 0.5 - 0.5 * Math.cos((ph / INSP_FRACTION) * Math.PI) : 0.5 + 0.5 * Math.cos(((ph - INSP_FRACTION) / (1 - INSP_FRACTION)) * Math.PI)
  return { phase, ph, v }
}

/** OpenStax A&P 2e §12.4: resting −70 mV, peak +30 mV, whole action potential ≈2 ms; saltatory conduction along myelinated axons is faster than continuous conduction */
export const AP = { rest: -70, peak: 30, ms: 2 }
/** membrane potential (mV) at time x ms after threshold (shape is a smooth 示意 of depolarisation / repolarisation / hyperpolarisation) */
export function apAt(x: number) {
  if (x < 0) return AP.rest
  if (x < 0.5) return AP.rest + (AP.peak - AP.rest) * Math.sin((x / 0.5) * Math.PI / 2)
  if (x < 1.4) return AP.peak - (AP.peak + 80) * ((x - 0.5) / 0.9)
  if (x < AP.ms) return -80 + 10 * ((x - 1.4) / 0.6)
  return AP.rest
}
export type NervePhase = 'rest' | 'depol' | 'repol' | 'hyper'
export const NERVE_PHASE_LABEL: Record<NervePhase, string> = { rest: '靜止電位 −70 mV', depol: '去極化：鈉離子流入', repol: '再極化：鉀離子流出', hyper: '過極化後回到靜止' }
export function nervePhase(x: number): NervePhase {
  if (x < 0 || x >= AP.ms) return 'rest'
  return x < 0.5 ? 'depol' : x < 1.4 ? 'repol' : 'hyper'
}
/** nerve demo: one impulse travels the cord/root in `travel` seconds of animation time, then rests */
export const NERVE_CYCLE = 3

export interface AnimFact { t: string; src: string; url: string }
export const ANIM_FACTS: Record<'heart' | 'breath' | 'nerve', AnimFact[]> = {
  heart: [
    { t: '平均靜止心率約 75 次／分，可在 60–100 之間。', src: 'OpenStax A&P 2e §19.4', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-4-cardiac-physiology' },
    { t: '心房收縮約 100 ms，心室收縮約 270 ms，心室舒張約 430 ms（合計約 0.8 秒）。', src: 'OpenStax A&P 2e §19.3', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-3-cardiac-cycle' },
    { t: '靜止成人心室舒張末約 130 mL，每搏輸出量約 70–80 mL。', src: 'OpenStax A&P 2e §19.3', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/19-3-cardiac-cycle' },
  ],
  breath: [
    { t: '成人靜止呼吸約每分鐘 12–18 次。', src: 'OpenStax A&P 2e §22.3', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/22-3-the-process-of-breathing' },
    { t: '吸氣時橫膈收縮、向腹腔下移，胸腔變大，肺得以擴張。', src: 'OpenStax A&P 2e §22.3', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/22-3-the-process-of-breathing' },
    { t: '安靜呼吸的潮氣量約 500 mL。', src: 'OpenStax A&P 2e §22.3', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/22-3-the-process-of-breathing' },
  ],
  nerve: [
    { t: '靜止膜電位約 −70 mV；鈉離子流入後可達 +30 mV。', src: 'OpenStax A&P 2e §12.4', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/12-4-the-action-potential' },
    { t: '整個動作電位約 2 毫秒內完成。', src: 'OpenStax A&P 2e §12.4', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/12-4-the-action-potential' },
    { t: '有髓鞘軸突為跳躍式傳導，比無髓鞘的連續傳導快。', src: 'OpenStax A&P 2e §12.4', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/12-4-the-action-potential' },
  ],
}

/** time source: animation mode uses the shared (pausable) clock, atlas mode uses wall time */
export function physioTime(wall: number) {
  return useStore.getState().mode === 'anim' ? animClock.t : wall
}
