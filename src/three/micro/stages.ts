/** Micro-zoom journey definition: physical log10 sizes (metres) and visual nesting anchors. */
export interface StageDef {
  id: string
  name: string
  levelId: string // micro.json level id for texts
  L: number // log10 of the representative physical size (m)
  anchor: [number, number, number] // where the NEXT stage sits, in this stage's unit frame
}
export const D = 1 // visual nesting factor per stage (10x); physical readout stays true log-scale

export function stagesFor(branch: 'heart' | 'liver'): StageDef[] {
  return [
    { id: 'body', name: '人體', levelId: 'body', L: Math.log10(1.7), anchor: branch === 'heart' ? [0.012, 0.262, 0.019] : [-0.006, 0.19, 0.022] },
    branch === 'heart'
      ? { id: 'organ', name: '心臟', levelId: 'organ-heart', L: Math.log10(0.12), anchor: [0.12, -0.08, 0.3] }
      : { id: 'organ', name: '肝', levelId: 'organ-liver', L: Math.log10(0.2), anchor: [-0.1, 0.05, 0.28] },
    { id: 'tissue', name: branch === 'heart' ? '心肌組織' : '肝小葉', levelId: 'tissue', L: Math.log10(5e-4), anchor: [0.05, 0.02, 0.12] },
    { id: 'cell', name: branch === 'heart' ? '心肌細胞' : '肝細胞', levelId: 'cell', L: Math.log10(2e-5), anchor: [0.06, 0.025, 0.04] },
    { id: 'nucleus', name: '細胞核', levelId: 'organelle', L: Math.log10(6e-6), anchor: [0.08, 0.06, 0.18] },
    { id: 'chromosome', name: '染色體', levelId: 'chromosome', L: Math.log10(2e-6), anchor: [0.21, 0.43, 0.0] },
    { id: 'telocap', name: '端粒末端', levelId: 'telomere', L: Math.log10(2e-7), anchor: [0.0, -0.18, 0.02] },
    { id: 'nucleosome', name: '核小體', levelId: 'nucleosome', L: Math.log10(1.1e-8), anchor: [0.05, 0.0, 0.12] },
    { id: 'dna', name: 'DNA 雙螺旋', levelId: 'dna', L: Math.log10(2e-9), anchor: [0.0, 0.0, 0.0] },
    { id: 'ttaggg', name: '端粒 TTAGGG', levelId: 'telomere', L: Math.log10(3.4e-10), anchor: [0.0, 0.0, 0.0] },
  ]
}
export const Z_MAX = 9.7
export const L_END = -10 // ~0.1 nm (atomic scale)

/** physical log10 size at journey position z */
export function physicalLog(z: number, st: StageDef[]): number {
  if (z <= 0) return st[0].L
  const n = st.length - 1
  if (z >= n) return st[n].L + ((L_END - st[n].L) * Math.min(1, (z - n) / (Z_MAX - n)))
  const i = Math.floor(z)
  const t = z - i
  return st[i].L + (st[i + 1].L - st[i].L) * t
}
export function stageIndexAt(z: number) {
  return Math.max(0, Math.min(9, Math.round(z - 0.15)))
}
/** format a length in metres with a sensible unit */
export function fmtLen(m: number): string {
  const units: [number, string][] = [[1, 'm'], [1e-2, 'cm'], [1e-3, 'mm'], [1e-6, 'μm'], [1e-9, 'nm'], [1e-12, 'pm']]
  for (const [u, n] of units) {
    if (m >= u * 0.999) {
      const v = m / u
      return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.0+$/, '') + ' ' + n
    }
  }
  return (m / 1e-12).toFixed(2) + ' pm'
}
