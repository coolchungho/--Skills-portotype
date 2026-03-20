import type { FollowUpType, ReportResult } from '@/api/types'

const ABNORMAL_FOLLOW_UP: FollowUpType[] = [
  'chest_clinic',
  'followup_3m',
  'followup_6m',
]

export function deriveReportResult(followUpType: FollowUpType): ReportResult {
  return ABNORMAL_FOLLOW_UP.includes(followUpType) ? 'abnormal' : 'normal'
}

export function followUpTypeLabel(t: FollowUpType): string {
  const map: Record<FollowUpType, string> = {
    chest_clinic: '胸內外門診',
    followup_3m: '3 個月追蹤',
    followup_6m: '6 個月追蹤',
    followup_1y: '1 年追蹤',
    none: '無／正常結案',
  }
  return map[t]
}
