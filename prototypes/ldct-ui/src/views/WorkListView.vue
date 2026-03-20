<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import type { CaseListQuery, FollowUpType, LdctCase } from '@/api/types'

/** 清單狀態：分頁欄位固定為 number，避免 vue-tsc 在模板推斷為 undefined */
type WorkListQuery = CaseListQuery & { page: number; pageSize: number }
import { fetchCases } from '@/api/client'
import { useAppPrefs } from '@/composables/useAppPrefs'
import { followUpTypeLabel } from '@/domain/report'
import { isFollowUpOverdue, todayYmd } from '@/domain/followUp'
import SourceTag from '@/components/SourceTag.vue'

const router = useRouter()
const { displayName } = useAppPrefs()

const loading = ref(false)
const err = ref<string | null>(null)
const rows = ref<LdctCase[]>([])
const total = ref(0)

const q = reactive<WorkListQuery>({
  examDateFrom: '',
  examDateTo: '',
  intakeDateFrom: '',
  intakeDateTo: '',
  mrn: '',
  idNumber: '',
  name: '',
  reportResult: '',
  followUpType: '' as FollowUpType | '',
  pendingConfirm: undefined,
  page: 1,
  pageSize: 10,
})

const followTypes: { value: FollowUpType | ''; label: string }[] = [
  { value: '', label: '全部' },
  { value: 'chest_clinic', label: followUpTypeLabel('chest_clinic') },
  { value: 'followup_3m', label: followUpTypeLabel('followup_3m') },
  { value: 'followup_6m', label: followUpTypeLabel('followup_6m') },
  { value: 'followup_1y', label: followUpTypeLabel('followup_1y') },
  { value: 'none', label: followUpTypeLabel('none') },
]

async function load() {
  loading.value = true
  err.value = null
  try {
    const res = await fetchCases({ ...q })
    rows.value = res.items
    total.value = res.total
  } catch (e) {
    err.value = e instanceof Error ? e.message : '載入失敗'
  } finally {
    loading.value = false
  }
}

function search() {
  q.page = 1
  void load()
}

function goPage(p: number) {
  q.page = p
  void load()
}

onMounted(() => void load())

watch(
  () => [q.pageSize],
  () => void load(),
)

const tToday = todayYmd()

function rowClass(c: LdctCase) {
  return isFollowUpOverdue(c, tToday) ? 'row-overdue' : ''
}
</script>

<template>
  <div class="page">
    <header class="page-head">
      <h1>工作清單</h1>
      <p class="muted">
        欄位來源以標籤示意：
        <SourceTag source="HIS" />
        <SourceTag source="BI" />
        <SourceTag source="問卷" />
        <SourceTag source="個管師" />
      </p>
    </header>

    <section class="card filters">
      <div class="grid">
        <label>檢查日（起）<input v-model="q.examDateFrom" type="date" /></label>
        <label>檢查日（迄）<input v-model="q.examDateTo" type="date" /></label>
        <label>收案日（起）<input v-model="q.intakeDateFrom" type="date" /></label>
        <label>收案日（迄）<input v-model="q.intakeDateTo" type="date" /></label>
        <label>病歷號 <input v-model="q.mrn" type="text" placeholder="MRN" /></label>
        <label>身分證 <input v-model="q.idNumber" type="text" /></label>
        <label>姓名 <input v-model="q.name" type="text" /></label>
        <label>
          報告結果
          <select v-model="q.reportResult">
            <option value="">全部</option>
            <option value="normal">正常</option>
            <option value="abnormal">異常</option>
          </select>
        </label>
        <label>
          追蹤類型
          <select v-model="q.followUpType">
            <option v-for="o in followTypes" :key="o.value || 'all'" :value="o.value">
              {{ o.label }}
            </option>
          </select>
        </label>
        <label class="chk">
          <input
            type="checkbox"
            :checked="q.pendingConfirm === true"
            @change="
              q.pendingConfirm = ($event.target as HTMLInputElement).checked ? true : undefined
            "
          />
          僅待確認
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn primary" @click="search">查詢</button>
        <button type="button" class="btn" @click="load">重新整理</button>
      </div>
    </section>

    <p v-if="err" class="error">{{ err }}</p>
    <p v-else-if="loading" class="muted">載入中…</p>

    <section v-else class="card table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>姓名 <SourceTag source="HIS" /></th>
            <th>病歷號 <SourceTag source="HIS" /></th>
            <th>最近檢查 <SourceTag source="HIS" /></th>
            <th>收案日 <SourceTag source="HIS" /></th>
            <th>批價碼</th>
            <th>報告 <SourceTag source="個管師" /></th>
            <th>追蹤類型</th>
            <th>狀態</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in rows" :key="c.id" :class="rowClass(c)">
            <td>{{ displayName(c.patient.name) }}</td>
            <td>{{ c.patient.mrn }}</td>
            <td>{{ c.latestExamDate }}</td>
            <td>{{ c.intakeDate }}</td>
            <td>
              <span class="mono">{{ c.billingCode }}</span>
              <span class="pill">{{ c.payType === 'nhi' ? '公費' : '自費' }}</span>
            </td>
            <td>
              <span :class="['badge', c.reportResult === 'abnormal' ? 'bad' : 'ok']">
                {{ c.reportResult === 'abnormal' ? '異常' : '正常' }}
              </span>
            </td>
            <td>{{ followUpTypeLabel(c.followUpType) }}</td>
            <td>
              <span v-if="c.pendingConfirm" class="pill warn">待確認</span>
              <span v-if="isFollowUpOverdue(c, tToday)" class="pill danger">逾期</span>
              <span v-if="c.trackingStatus === 'closed'" class="pill">已結案</span>
              <span v-if="c.trackingStatus === 'active' && !isFollowUpOverdue(c, tToday)" class="pill subtle"
                >追蹤中</span
              >
            </td>
            <td>
              <button type="button" class="btn link" @click="router.push({ name: 'case', params: { id: c.id } })">
                詳情
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <div class="pager">
        <span class="muted">共 {{ total }} 筆</span>
        <button type="button" class="btn" :disabled="q.page <= 1" @click="goPage(q.page - 1)">上一頁</button>
        <span>第 {{ q.page }} 頁</span>
        <button
          type="button"
          class="btn"
          :disabled="q.page * q.pageSize >= total"
          @click="goPage(q.page + 1)"
        >
          下一頁
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.page-head h1 {
  margin: 0 0 0.25rem;
}
.filters .grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 0.75rem 1rem;
}
.filters label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: var(--muted);
}
.filters input,
.filters select {
  padding: 0.45rem 0.5rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--surface);
  color: var(--text);
}
.chk {
  flex-direction: row !important;
  align-items: center;
  gap: 0.5rem !important;
}
.actions {
  margin-top: 1rem;
  display: flex;
  gap: 0.5rem;
}
.table-wrap {
  overflow: auto;
}
.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}
.table th,
.table td {
  text-align: left;
  padding: 0.55rem 0.5rem;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}
.row-overdue td {
  background: #fff1f2;
}
.pager {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.75rem;
}
.mono {
  font-family: ui-monospace, monospace;
  margin-right: 0.35rem;
}
</style>
