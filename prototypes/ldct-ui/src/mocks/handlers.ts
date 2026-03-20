import { http, HttpResponse } from 'msw'
import type { FollowUpType, LdctCase, ReportResult, TouchpointEvent } from '@/api/types'
import { isFollowUpOverdue, todayYmd } from '@/domain/followUp'
import { buildFixtureCases, cloneCases } from '@/mocks/fixtures'

let db: LdctCase[] = cloneCases(buildFixtureCases())

function matchesFilters(c: LdctCase, q: URLSearchParams): boolean {
  const examFrom = q.get('examDateFrom') ?? ''
  const examTo = q.get('examDateTo') ?? ''
  if (examFrom && c.latestExamDate < examFrom) return false
  if (examTo && c.latestExamDate > examTo) return false

  const intakeFrom = q.get('intakeDateFrom') ?? ''
  const intakeTo = q.get('intakeDateTo') ?? ''
  if (intakeFrom && c.intakeDate < intakeFrom) return false
  if (intakeTo && c.intakeDate > intakeTo) return false

  const mrn = q.get('mrn')?.trim()
  if (mrn && !c.patient.mrn.toLowerCase().includes(mrn.toLowerCase())) return false

  const idNumber = q.get('idNumber')?.trim()
  if (idNumber && !c.patient.idNumber.toLowerCase().includes(idNumber.toLowerCase())) return false

  const name = q.get('name')?.trim()
  if (name && !c.patient.name.includes(name)) return false

  const rr = q.get('reportResult') as ReportResult | ''
  if (rr && c.reportResult !== rr) return false

  const ft = q.get('followUpType') as FollowUpType | ''
  if (ft && c.followUpType !== ft) return false

  const pc = q.get('pendingConfirm')
  if (pc === 'true' && !c.pendingConfirm) return false
  if (pc === 'false' && c.pendingConfirm) return false

  return true
}

export const handlers = [
  http.get('/api/cases', ({ request }) => {
    const url = new URL(request.url)
    const q = url.searchParams
    const page = Math.max(1, Number(q.get('page') ?? '1') || 1)
    const pageSize = Math.min(100, Math.max(5, Number(q.get('pageSize') ?? '10') || 10))

    const filtered = db.filter((c) => matchesFilters(c, q))
    const total = filtered.length
    const start = (page - 1) * pageSize
    const items = filtered.slice(start, start + pageSize)

    return HttpResponse.json({ items, total, page, pageSize })
  }),

  http.get('/api/cases/:id', ({ params }) => {
    const id = String(params.id)
    const c = db.find((x) => x.id === id)
    if (!c) return new HttpResponse(null, { status: 404 })
    return HttpResponse.json(c)
  }),

  http.get('/api/kpi', () => {
    const t = todayYmd()
    const total = db.length
    const abnormal = db.filter((c) => c.reportResult === 'abnormal')
    const abnormalCount = abnormal.length
    const malignantCount = db.filter((c) => c.diagnosis?.pathologyMalignant).length

    const screeningPositiveRate = total ? abnormalCount / total : 0
    const lungCancerDetectionRate = total ? malignantCount / total : 0
    const positivePredictiveValue = abnormalCount ? malignantCount / abnormalCount : 0

    const smsSentCount = db.reduce((a, c) => a + c.events.filter((e) => e.channel === 'sms').length, 0)
    const abnormalWithSms = abnormal.filter((c) => c.events.some((e) => e.channel === 'sms')).length
    const abnormalWithSmsRate = abnormalCount ? abnormalWithSms / abnormalCount : 0

    const abnormalActive = abnormal.filter((c) => c.trackingStatus === 'active')
    const overdueActive = abnormalActive.filter((c) => isFollowUpOverdue(c, t))
    const overdueRateAmongAbnormalActive = abnormalActive.length
      ? overdueActive.length / abnormalActive.length
      : 0

    const lostCount = db.filter((c) => c.closureCode === 0).length
    const closed = db.filter((c) => c.trackingStatus === 'closed').length
    const lostRate = closed ? lostCount / closed : 0

    return HttpResponse.json({
      totalCases: total,
      abnormalCount,
      screeningPositiveRate,
      malignantCount,
      lungCancerDetectionRate,
      positivePredictiveValue,
      smsSentCount,
      abnormalWithSmsRate,
      overdueCount: overdueActive.length,
      overdueRateAmongAbnormalActive,
      lostCount,
      lostRate,
    })
  }),

  http.patch('/api/cases/:id', async ({ params, request }) => {
    const id = String(params.id)
    const idx = db.findIndex((x) => x.id === id)
    if (idx === -1) return new HttpResponse(null, { status: 404 })

    const body = (await request.json()) as {
      pendingConfirm?: boolean
      trackingStatus?: LdctCase['trackingStatus']
      closureCode?: number
      appendEvents?: TouchpointEvent[]
    }

    const cur = db[idx]
    if (typeof body.pendingConfirm === 'boolean') cur.pendingConfirm = body.pendingConfirm
    if (body.trackingStatus) cur.trackingStatus = body.trackingStatus
    if (typeof body.closureCode === 'number') cur.closureCode = body.closureCode
    if (body.appendEvents?.length) {
      cur.events = [...cur.events, ...body.appendEvents]
    }
    db[idx] = { ...cur }
    return HttpResponse.json(db[idx])
  }),
]

/** 測試或熱重載時可重置（雛型未暴露 UI） */
export function __resetMockDb() {
  db = cloneCases(buildFixtureCases())
}
