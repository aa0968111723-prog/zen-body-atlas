import { chakraById, content, guides, organById, organByMesh, partName, type GuideLine } from '../data'
import type { BodyGeo, SelfTarget } from '../data/body'
import type { Selection } from '../store'

/** 我的視角 target order: chakras in practice order (only the ones with a sourced position), then organs top -> bottom */
export const SELF_CHAKRAS = ['mingse', 'wushi', 'wuming', 'mingxin', 'ruyi', 'fayan', 'zhihui', 'chanxin']
export const SELF_UNCONFIRMED = ['jixiang', 'erkong']
export const SELF_ORGANS = ['thymus', 'heart', 'left_lung', 'right_lung', 'liver', 'gallbladder', 'stomach', 'spleen', 'pancreas', 'left_kidney', 'right_kidney', 'small_intestine', 'large_intestine', 'appendix', 'bladder', 'uterus']

/** mesh key (organs) or chakra id of the current selection */
export function selfKey(sel: Selection | null): string | null {
  if (!sel) return null
  if (sel.kind === 'chakra') return sel.id
  if (sel.kind === 'organ') return organById.get(sel.id)?.mesh ?? null
  if (sel.kind === 'part') return sel.id
  return null
}
export function selfSelect(key: string): { kind: 'organ' | 'part' | 'chakra'; id: string } {
  if (chakraById.has(key)) return { kind: 'chakra', id: key }
  const o = organByMesh.get(key)
  return o ? { kind: 'organ', id: o.id } : { kind: 'part', id: key }
}
export function targetName(key: string, sex: 'm' | 'f'): string {
  const c = chakraById.get(key)
  if (c) return c.name_zh
  const o = organByMesh.get(key) as { name?: string } | undefined
  return o?.name ?? partName(key, sex)
}

/** WHO 一夫法: four fingers side by side = 3 cun -> 1 finger = 0.75 cun. Rounded to half fingers. */
export const fingers = (cun: number) => Math.round((Math.abs(cun) * 4) / 3 * 2) / 2
const sideZh = (s: SelfTarget['side']) => (s === 'left' ? '我的左側' : s === 'right' ? '我的右側' : '正中線上')

export interface SelfStep { n: number; title: string; text: string; lines?: GuideLine[]; note?: string }

export function selfSteps(g: BodyGeo, key: string): { steps: SelfStep[]; visible: boolean; t: SelfTarget | null } {
  const S = g.self
  const t = S?.targets[key] ?? null
  if (!S || !t) return { steps: [], visible: false, t: null }
  const lm = S.landmarks[t.anchor]
  const steps: SelfStep[] = []
  const up = t.dyCm >= 0 ? '上' : '下'
  // 1. landmark
  const touch: Record<string, string> = {
    jugular_notch: '用食指沿著胸骨往上滑，摸到喉嚨下方、兩側鎖骨之間的凹處。',
    xiphoid: '沿著胸骨往下摸到最下端的小尖骨（劍突），兩側肋骨在這裡分開。',
    umbilicus: '找到肚臍中心。',
    pubic: '從肚臍沿正中線往下，摸到下腹最下方橫向的硬骨緣。',
    iliac_line: '雙手叉腰，拇指在背後，手掌下緣碰到的兩側骨盆最高點（髂嵴）連成一條線。',
    glabella: '兩眉之間、鼻根上方的平坦處。',
    perineum: '坐姿時與坐墊接觸的身體最下方中心（肛門與外生殖器之間）。',
  }
  steps.push({ n: 1, title: '摸到起點', text: `${lm?.label ?? t.anchor}：${touch[t.anchor] ?? ''}` })
  // 2. direction + distance in my own frame
  let dir = ''
  if (t.face === 'front' && t.dyCun !== undefined && t.dxCun !== undefined) {
    const v = Math.abs(t.dyCun) < 0.3 ? `與${lm?.label.replace(/（.*$/, '')}同高` : `往${up}約 ${fingers(t.dyCun)} 指（${Math.abs(t.dyCun).toFixed(1)} 寸，約 ${Math.abs(t.dyCm).toFixed(0)} cm）`
    const h = t.side === 'mid' ? '留在正中線上' : `再往${sideZh(t.side)}約 ${fingers(t.dxCun)} 指（${t.dxCun.toFixed(1)} 寸，約 ${t.dxCm.toFixed(0)} cm）`
    dir = `${v}，${h}。`
  } else if (t.face === 'back') {
    const v = `從這條線往${up}約 ${Math.abs(t.dyCm).toFixed(0)} cm`
    const h = t.side === 'mid' ? '在脊椎正中' : `離脊椎往${sideZh(t.side)}約 ${fingers(t.dxCun ?? 0)} 指（${(t.dxCun ?? 0).toFixed(1)} 寸，約 ${t.dxCm.toFixed(0)} cm）`
    dir = `手放在背後：${v}，${h}。${key === 'ruyi' ? '如意是兩個腎的位置，左右各一。' : ''}`
  } else if (t.face === 'head') {
    dir = `從眉心往${t.dyCm >= 0 ? '上' : '下'}約 ${Math.abs(t.dyCm).toFixed(0)} cm 的高度，直直往頭的後方。`
  } else {
    dir = '就在會陰皮膚的正上方。'
  }
  steps.push({ n: 2, title: '方向與距離（以我的身體為準）', text: dir })
  // 3. depth
  const into = t.face === 'front' ? '朝背後方向' : t.face === 'back' ? '朝肚子方向' : t.face === 'head' ? '朝後腦方向' : '朝頭頂方向'
  let depth = t.depthCm === null ? '本模型無法量深度。' : `從皮膚${into}往身體裡約 ${t.depthCm.toFixed(0)} cm。`
  if (key === 'mingse') depth += '出處有兩種說法：肚臍後方約一寸三分，或約三指寬；本模型採 4.2 cm，兩者並列。'
  steps.push({ n: 3, title: '多深', text: depth })
  // 4. focus method
  const gd = guides.guides[key]
  if (gd) {
    const pick = (ls: GuideLine[]) => ls.filter((l) => l.lv !== '待確認').slice(0, 2)
    steps.push({ n: 4, title: '專注方法（依出處）', text: '', lines: [...pick(gd.focus), ...pick(gd.method)] })
  } else {
    steps.push({ n: 4, title: '認識練習（本站建議，非出處）', text: '手掌輕放在第 2 步的皮膚位置，安靜做 3–5 次自然呼吸，感覺手下的位置與起伏，再閉眼回想它在身體裡的深度。', note: '器官位置會隨呼吸、姿勢與個人體型改變；這裡是本模型量到的位置，僅供學習。' })
  }
  const visible = t.face !== 'head'
  return { steps, visible, t }
}

/** short tag text shown next to the highlighted target in the 3-D view */
export function targetTag(t: SelfTarget, lmLabel: string): string {
  if (t.face === 'front' && t.dyCun !== undefined) {
    const v = Math.abs(t.dyCun) < 0.3 ? `平${lmLabel}` : `${lmLabel}${t.dyCm >= 0 ? '上' : '下'} ${fingers(t.dyCun)} 指`
    return `${v}・深 ${t.depthCm?.toFixed(0)} cm`
  }
  if (t.face === 'back') return `背後・深 ${t.depthCm?.toFixed(0)} cm`
  return t.depthCm === null ? '' : `深 ${t.depthCm.toFixed(0)} cm`
}
export const SELF_ORGAN_CARDS = content.organs
