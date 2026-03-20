import type { FollowUpType, LdctCase } from '@/api/types'
import { deriveReportResult } from '@/domain/report'

function parseYmd(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDaysYmd(ymd: string, days: number): string {
  const d = parseYmd(ymd)
  d.setDate(d.getDate() + days)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 策略所需電訪次數（PRD 4.5 簡化） */
export function requiredCallCount(followUpType: FollowUpType): number {
  if (followUpType === 'followup_6m') return 1
  if (followUpType === 'chest_clinic' || followUpType === 'followup_3m') return 2
  return 0
}

export function countCallEvents(c: LdctCase): number {
  return c.events.filter((e) => e.channel === 'call').length
}

export function countSmsEvents(c: LdctCase): number {
  return c.events.filter((e) => e.channel === 'sms').length
}

/**
 * 逾期：異常追蹤中、超過 T0+90 日，且電訪未達策略門檻。
 * 1 年追蹤與正常個案不適用逾期規則。
 */
export function isFollowUpOverdue(c: LdctCase, todayYmd: string): boolean {
  if (c.trackingStatus !== 'active') return false
  if (deriveReportResult(c.followUpType) !== 'abnormal') return false
  if (c.followUpType === 'followup_1y') return false

  const deadline = addDaysYmd(c.baselineDate, 90)
  if (todayYmd <= deadline) return false

  return countCallEvents(c) < requiredCallCount(c.followUpType)
}

export interface NextActionHint {
  label: string
  /** ISO date 建議動作日或區間說明 */
  dueYmd?: string
  kind: 'sms' | 'call' | 'closure' | 'none'
}

/** 供個案頁顯示「下一步」 */
export function nextFollowUpHint(c: LdctCase, todayYmd: string): NextActionHint {
  if (c.trackingStatus === 'closed' || deriveReportResult(c.followUpType) === 'normal') {
    return { label: '無需追蹤或已結案', kind: 'none' }
  }
  if (c.followUpType === 'followup_1y') {
    return { label: '可依院內流程直接結案', kind: 'closure' }
  }

  const smsDue = addDaysYmd(c.baselineDate, 30)
  if (countSmsEvents(c) < 1) {
    const overdueSms = todayYmd > smsDue
    return {
      label: overdueSms ? '應發送第一次簡訊（已逾建議日）' : '建議發送第一次簡訊',
      dueYmd: smsDue,
      kind: 'sms',
    }
  }

  const windowEnd = addDaysYmd(c.baselineDate, 90)
  const need = requiredCallCount(c.followUpType)
  const have = countCallEvents(c)
  if (have < need) {
    const overdueCall = todayYmd > windowEnd
    return {
      label: overdueCall
        ? `應完成電訪（${have}/${need}，已逾 90 日窗口）`
        : `電訪窗口內（${have}/${need}）`,
      dueYmd: windowEnd,
      kind: 'call',
    }
  }

  return { label: '追蹤動作已滿足策略門檻', kind: 'none' }
}

export function todayYmd(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
