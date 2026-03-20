/** 追蹤類型（PRD：分流後寫入之欄位） */
export type FollowUpType =
  | 'chest_clinic'
  | 'followup_3m'
  | 'followup_6m'
  | 'followup_1y'
  | 'none'

export type ReportResult = 'normal' | 'abnormal'

export type TrackingStatus = 'none' | 'active' | 'closed'

export type DataSource = 'HIS' | 'BI' | '問卷' | '個管師'

export type TouchChannel = 'sms' | 'call'

export interface TouchpointEvent {
  id: string
  channel: TouchChannel
  at: string
  outcome?: string
  note?: string
}

export interface LdctCase {
  id: string
  pendingConfirm: boolean
  /** 批價碼 */
  billingCode: string
  payType: 'self' | 'nhi'
  patient: {
    mrn: string
    idNumber: string
    name: string
    birthDate?: string
    phone?: string
  }
  exams: { examDate: string; modality: string; summary?: string }[]
  latestExamDate: string
  intakeDate: string
  /** T0：異常判定／收案確認基準日（ISO 日期） */
  baselineDate: string
  followUpType: FollowUpType
  reportResult: ReportResult
  trackingStatus: TrackingStatus
  closureCode?: number
  nodule: {
    count: number
    maxMm: number
    biAdvice: string
  } | null
  questionnaire: {
    q100Score: number
    riskLabel: string
    filledAt: string
  } | null
  events: TouchpointEvent[]
  diagnosis: {
    confirmed: boolean
    diagnosisText?: string
    date?: string
    method?: string
    pathologyCode?: string
    stage?: string
    pathologyMalignant?: boolean
  } | null
}

export interface CaseListQuery {
  examDateFrom?: string
  examDateTo?: string
  intakeDateFrom?: string
  intakeDateTo?: string
  mrn?: string
  idNumber?: string
  name?: string
  reportResult?: ReportResult | ''
  followUpType?: FollowUpType | ''
  pendingConfirm?: boolean
  page?: number
  pageSize?: number
}

export interface CaseListResponse {
  items: LdctCase[]
  total: number
  page: number
  pageSize: number
}

export type UserRole = 'coordinator' | 'readonly'

export interface KpiSnapshot {
  totalCases: number
  abnormalCount: number
  screeningPositiveRate: number
  malignantCount: number
  lungCancerDetectionRate: number
  /** 確診惡性 / 異常（若異常為 0 則 0） */
  positivePredictiveValue: number
  smsSentCount: number
  abnormalWithSmsRate: number
  overdueCount: number
  overdueRateAmongAbnormalActive: number
  lostCount: number
  lostRate: number
}
