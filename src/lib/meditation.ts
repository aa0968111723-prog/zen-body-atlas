import { content } from '../data'

export type MedOrder = 'practice' | 'keyuan' | 'lo'
export function medSequence(order: MedOrder): string[] {
  const m = content.meditation
  if (order === 'keyuan') return m.bottom_up_order_conflict.keyuan
  if (order === 'lo') return m.bottom_up_order_conflict.lo_huang_2015
  return m.practice_order
}
export const ORDER_LABEL: Record<MedOrder, string> = { practice: '修持次序', keyuan: '由下而上・科園', lo: '由下而上・2015 論文' }
