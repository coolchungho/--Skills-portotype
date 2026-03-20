import type {
  CaseListQuery,
  CaseListResponse,
  KpiSnapshot,
  LdctCase,
  TouchpointEvent,
} from '@/api/types'

function toSearchParams(q: CaseListQuery): string {
  const p = new URLSearchParams()
  const entries: [string, string | number | boolean | undefined][] = [
    ['examDateFrom', q.examDateFrom],
    ['examDateTo', q.examDateTo],
    ['intakeDateFrom', q.intakeDateFrom],
    ['intakeDateTo', q.intakeDateTo],
    ['mrn', q.mrn],
    ['idNumber', q.idNumber],
    ['name', q.name],
    ['reportResult', q.reportResult || undefined],
    ['followUpType', q.followUpType || undefined],
    ['pendingConfirm', q.pendingConfirm === true ? 'true' : undefined],
    ['page', q.page],
    ['pageSize', q.pageSize],
  ]
  for (const [k, v] of entries) {
    if (v !== undefined && v !== '') p.set(k, String(v))
  }
  const s = p.toString()
  return s ? `?${s}` : ''
}

export async function fetchCases(q: CaseListQuery): Promise<CaseListResponse> {
  const res = await fetch(`/api/cases${toSearchParams(q)}`)
  if (!res.ok) throw new Error(`cases ${res.status}`)
  return res.json() as Promise<CaseListResponse>
}

export async function fetchCaseById(id: string): Promise<LdctCase> {
  const res = await fetch(`/api/cases/${encodeURIComponent(id)}`)
  if (!res.ok) throw new Error(`case ${res.status}`)
  return res.json() as Promise<LdctCase>
}

export async function fetchKpi(): Promise<KpiSnapshot> {
  const res = await fetch('/api/kpi')
  if (!res.ok) throw new Error(`kpi ${res.status}`)
  return res.json() as Promise<KpiSnapshot>
}

export async function patchCase(
  id: string,
  body: {
    pendingConfirm?: boolean
    trackingStatus?: LdctCase['trackingStatus']
    closureCode?: number
    appendEvents?: TouchpointEvent[]
  },
): Promise<LdctCase> {
  const res = await fetch(`/api/cases/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`patch ${res.status}`)
  return res.json() as Promise<LdctCase>
}
