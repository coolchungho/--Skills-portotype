import type { FollowUpType, LdctCase, TouchpointEvent } from '@/api/types'
import { deriveReportResult } from '@/domain/report'
import { addDaysYmd } from '@/domain/followUp'

const BILLING_SELF = ['7422066', 'PE00041'] as const
const BILLING_NHI = '7422046'

const SURNAMES = ['王', '李', '張', '陳', '林', '黃', '吳', '劉']
const GIVEN = ['志明', '淑芬', '俊傑', '雅婷', '家豪', '怡君', '冠宇', '欣怡']

function pad(n: number, w: number): string {
  return String(n).padStart(w, '0')
}

function isoDate(y: number, m: number, d: number): string {
  return `${y}-${pad(m, 2)}-${pad(d, 2)}`
}

function buildEvents(
  baseline: string,
  opts: { sms?: number; calls?: number; callOutcomes?: string[] },
): TouchpointEvent[] {
  const out: TouchpointEvent[] = []
  let id = 0
  const smsDays = [28, 30, 32]
  for (let i = 0; i < (opts.sms ?? 0); i++) {
    const day = smsDays[i] ?? 30 + i
    out.push({
      id: `e-${++id}`,
      channel: 'sms',
      at: `${addDaysYmd(baseline, day)}T09:00:00`,
      outcome: '已送',
      note: 'LDCT 追蹤提醒',
    })
  }
  const callStarts = [35, 55, 75]
  for (let i = 0; i < (opts.calls ?? 0); i++) {
    const day = callStarts[i] ?? 40 + i * 15
    out.push({
      id: `e-${++id}`,
      channel: 'call',
      at: `${addDaysYmd(baseline, day)}T14:20:00`,
      outcome: opts.callOutcomes?.[i] ?? (i === 0 ? '接通' : '留言'),
      note: '電訪紀錄（雛型）',
    })
  }
  return out
}

function mkCase(i: number): LdctCase {
  const y = 2024 + ((i % 12) % 2)
  const m = 1 + (i % 12)
  const examD = 3 + (i % 20)
  const latestExam = isoDate(y, m, Math.min(examD, 28))
  const intake = addDaysYmd(latestExam, 1 + (i % 5))

  const payNhi = i % 4 === 0
  const billingCode = payNhi ? BILLING_NHI : BILLING_SELF[i % 2]

  const types: FollowUpType[] = [
    'none',
    'chest_clinic',
    'followup_3m',
    'followup_6m',
    'followup_1y',
  ]
  const followUpType = types[i % types.length]

  const baseline = addDaysYmd(intake, i % 3 === 0 ? 0 : 1)

  let events: TouchpointEvent[] = []
  let trackingStatus: LdctCase['trackingStatus'] = 'none'
  let closureCode: number | undefined
  let pendingConfirm = false

  if (followUpType === 'none') {
    trackingStatus = 'closed'
    closureCode = i % 2 === 0 ? 5 : 3
    events = []
  } else if (followUpType === 'followup_1y') {
    trackingStatus = i % 6 === 0 ? 'active' : 'closed'
    closureCode = trackingStatus === 'closed' ? 3 : undefined
    events = trackingStatus === 'active' ? buildEvents(baseline, { sms: 1 }) : []
  } else {
    trackingStatus = i % 9 === 0 ? 'closed' : 'active'
    if (trackingStatus === 'closed') {
      closureCode = [2, 1, 4, 0][i % 4]
      events = buildEvents(baseline, { sms: 1, calls: followUpType === 'followup_6m' ? 1 : 2 })
    } else {
      if (i % 11 === 0) {
        events = buildEvents(baseline, { sms: 0, calls: 0 })
      } else if (i % 7 === 0) {
        events = buildEvents(baseline, { sms: 1, calls: 0 })
      } else if (followUpType === 'followup_6m') {
        events = buildEvents(baseline, { sms: 1, calls: i % 5 === 0 ? 1 : 0 })
      } else {
        events = buildEvents(baseline, {
          sms: 1,
          calls: i % 5 === 0 ? 2 : i % 5 === 1 ? 1 : 0,
        })
      }
    }
  }

  if (i % 13 === 0) {
    pendingConfirm = true
    trackingStatus = 'active'
    // 強制回到「追蹤中／待確認」時應清除結案代碼，避免沿用先前分支的 stale 值
    closureCode = undefined
  }

  const oldBaseline = i % 17 === 0 && followUpType !== 'none' && followUpType !== 'followup_1y'
  const effectiveBaseline = oldBaseline ? addDaysYmd(baseline, -120) : baseline
  if (oldBaseline) {
    events = buildEvents(effectiveBaseline, { sms: 1, calls: 0 })
    trackingStatus = 'active'
    closureCode = undefined
  }

  const mrn = `MRN${pad(100000 + i, 6)}`
  const idNumber = `A${1 + (i % 9)}${pad(2345678 + i, 8)}`
  const name = `${SURNAMES[i % SURNAMES.length]}${GIVEN[i % GIVEN.length]}`

  const malignant = i === 7 || i === 21

  const c: LdctCase = {
    id: `case-${pad(i + 1, 4)}`,
    pendingConfirm,
    billingCode,
    payType: payNhi ? 'nhi' : 'self',
    patient: { mrn, idNumber, name, birthDate: isoDate(1965 + (i % 40), 4, 11), phone: `09${pad(i, 8)}` },
    exams: [
      { examDate: latestExam, modality: 'LDCT', summary: '雛型檢查摘要' },
      { examDate: addDaysYmd(latestExam, -365), modality: 'LDCT', summary: '前次（示意）' },
    ],
    latestExamDate: latestExam,
    intakeDate: intake,
    baselineDate: effectiveBaseline,
    followUpType,
    reportResult: deriveReportResult(followUpType),
    trackingStatus,
    closureCode,
    nodule:
      followUpType === 'none'
        ? { count: 0, maxMm: 0, biAdvice: '未見需追蹤結節（示意）' }
        : { count: 1 + (i % 3), maxMm: 4 + (i % 8), biAdvice: '建議依追蹤策略追蹤（Power BI 示意）' },
    questionnaire: {
      q100Score: 30 + (i % 60),
      riskLabel: i % 3 === 0 ? '高風險' : i % 3 === 1 ? '中風險' : '低風險',
      filledAt: `${intake}T10:00:00`,
    },
    events,
    diagnosis: malignant
      ? {
          confirmed: true,
          diagnosisText: '肺腺癌（示意）',
          date: addDaysYmd(intake, 40),
          method: '手術',
          pathologyCode: '8070/3',
          stage: 'IA2',
          pathologyMalignant: true,
        }
      : i % 8 === 0
        ? {
            confirmed: true,
            diagnosisText: '良性結節（示意）',
            date: addDaysYmd(intake, 25),
            method: '切片',
            pathologyCode: '良性',
            stage: '-',
            pathologyMalignant: false,
          }
        : { confirmed: false },
  }

  c.reportResult = deriveReportResult(c.followUpType)
  return c
}

export function buildFixtureCases(): LdctCase[] {
  return Array.from({ length: 42 }, (_, i) => mkCase(i))
}

export function cloneCases(cases: LdctCase[]): LdctCase[] {
  return JSON.parse(JSON.stringify(cases)) as LdctCase[]
}
