<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import type { LdctCase } from '@/api/types'
import { fetchCaseById, patchCase } from '@/api/client'
import { useAppPrefs } from '@/composables/useAppPrefs'
import { followUpTypeLabel } from '@/domain/report'
import { isFollowUpOverdue, nextFollowUpHint, todayYmd } from '@/domain/followUp'
import { CLOSURE_LABELS } from '@/constants/closure'
import SourceTag from '@/components/SourceTag.vue'

const route = useRoute()
const { displayName, displayId, canEdit } = useAppPrefs()

const loading = ref(true)
const err = ref<string | null>(null)
const c = ref<LdctCase | null>(null)
const closing = ref(false)

const tToday = todayYmd()

const hint = computed(() => (c.value ? nextFollowUpHint(c.value, tToday) : null))
const overdue = computed(() => (c.value ? isFollowUpOverdue(c.value, tToday) : false))
const malignantAlert = computed(() => c.value?.diagnosis?.pathologyMalignant === true)

async function reload() {
  const id = String(route.params.id)
  loading.value = true
  err.value = null
  try {
    c.value = await fetchCaseById(id)
  } catch (e) {
    err.value = e instanceof Error ? e.message : '載入失敗'
    c.value = null
  } finally {
    loading.value = false
  }
}

onMounted(() => void reload())

async function confirmIntake() {
  if (!c.value || !canEdit()) return
  c.value = await patchCase(c.value.id, { pendingConfirm: false })
}

async function addCall() {
  if (!c.value || !canEdit()) return
  const id = `e-${Date.now()}`
  c.value = await patchCase(c.value.id, {
    appendEvents: [
      {
        id,
        channel: 'call',
        at: new Date().toISOString(),
        outcome: '接通',
        note: '雛型：手動新增電訪',
      },
    ],
  })
}

async function closeCase() {
  if (!c.value || !canEdit()) return
  const codeStr = window.prompt('結案代碼 0–6（見下方對照）', '2')
  if (codeStr === null) return
  const code = Number(codeStr)
  if (!Number.isInteger(code) || code < 0 || code > 6) {
    window.alert('代碼無效')
    return
  }
  closing.value = true
  try {
    c.value = await patchCase(c.value.id, {
      trackingStatus: 'closed',
      closureCode: code,
    })
  } finally {
    closing.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="page-head">
      <h1>個案詳情</h1>
      <p v-if="c" class="muted mono">{{ c.id }}</p>
    </header>

    <p v-if="loading" class="muted">載入中…</p>
    <p v-else-if="err" class="error">{{ err }}</p>

    <template v-else-if="c">
      <div v-if="malignantAlert" class="alert danger">
        <strong>病理惡性</strong>：請通知個管師並啟動院內流程（雛型提示）。
      </div>
      <div v-if="overdue" class="alert warn">此個案依規則判定為 <strong>追蹤逾期</strong>（T0+90 且電訪未達標）。</div>

      <section class="card">
        <h2>下一步 <SourceTag source="個管師" /></h2>
        <p v-if="hint">{{ hint.label }}</p>
        <p v-if="hint?.dueYmd" class="muted">參考日：{{ hint.dueYmd }}</p>
        <div class="row">
          <button v-if="canEdit() && c.pendingConfirm" type="button" class="btn primary" @click="confirmIntake">
            確認收案（取消待確認）
          </button>
          <button v-if="canEdit() && c.trackingStatus === 'active'" type="button" class="btn" @click="addCall">
            新增電訪紀錄
          </button>
          <button
            v-if="canEdit() && c.trackingStatus === 'active'"
            type="button"
            class="btn"
            :disabled="closing"
            @click="closeCase"
          >
            結案（示意）
          </button>
        </div>
      </section>

      <section class="card">
        <h2>基本資料 <SourceTag source="HIS" /></h2>
        <dl class="dl">
          <dt>姓名</dt>
          <dd>{{ displayName(c.patient.name) }}</dd>
          <dt>身分證</dt>
          <dd>{{ displayId(c.patient.idNumber) }}</dd>
          <dt>病歷號</dt>
          <dd>{{ c.patient.mrn }}</dd>
          <dt>電話</dt>
          <dd>{{ c.patient.phone ?? '—' }}</dd>
          <dt>收案日</dt>
          <dd>{{ c.intakeDate }}</dd>
          <dt>批價碼</dt>
          <dd>
            <span class="mono">{{ c.billingCode }}</span>（{{ c.payType === 'nhi' ? '公費' : '自費' }}）
          </dd>
          <dt>待確認</dt>
          <dd>{{ c.pendingConfirm ? '是' : '否' }}</dd>
        </dl>
      </section>

      <section class="card">
        <h2>檢查資料 <SourceTag source="HIS" /></h2>
        <ul class="list">
          <li v-for="(ex, i) in c.exams" :key="i">
            {{ ex.examDate }} · {{ ex.modality }}
            <span class="muted">— {{ ex.summary }}</span>
          </li>
        </ul>
      </section>

      <section class="card">
        <h2>結節／BI 摘要 <SourceTag source="BI" /></h2>
        <dl v-if="c.nodule" class="dl">
          <dt>結節數</dt>
          <dd>{{ c.nodule.count }}</dd>
          <dt>最大徑（mm）</dt>
          <dd>{{ c.nodule.maxMm }}</dd>
          <dt>建議</dt>
          <dd>{{ c.nodule.biAdvice }}</dd>
        </dl>
        <p v-else class="muted">無資料</p>
      </section>

      <section class="card">
        <h2>問卷（Q100） <SourceTag source="問卷" /></h2>
        <dl v-if="c.questionnaire" class="dl">
          <dt>分數</dt>
          <dd>{{ c.questionnaire.q100Score }}</dd>
          <dt>風險</dt>
          <dd>{{ c.questionnaire.riskLabel }}</dd>
          <dt>填寫時間</dt>
          <dd>{{ c.questionnaire.filledAt }}</dd>
        </dl>
        <p v-else class="muted">無資料</p>
      </section>

      <section class="card">
        <h2>分流與追蹤 <SourceTag source="個管師" /></h2>
        <dl class="dl">
          <dt>追蹤類型</dt>
          <dd>{{ followUpTypeLabel(c.followUpType) }}</dd>
          <dt>報告結果（規則）</dt>
          <dd>
            <span :class="['badge', c.reportResult === 'abnormal' ? 'bad' : 'ok']">
              {{ c.reportResult === 'abnormal' ? '異常' : '正常' }}
            </span>
          </dd>
          <dt>基準日 T0</dt>
          <dd>{{ c.baselineDate }}</dd>
          <dt>追蹤狀態</dt>
          <dd>{{ c.trackingStatus === 'closed' ? '已結案' : c.trackingStatus === 'active' ? '追蹤中' : '無' }}</dd>
          <dt>結案代碼</dt>
          <dd>
            <template v-if="typeof c.closureCode === 'number'">
              {{ c.closureCode }} · {{ CLOSURE_LABELS[c.closureCode] ?? '—' }}
            </template>
            <template v-else>—</template>
          </dd>
        </dl>
      </section>

      <section class="card">
        <h2>簡訊／電訪 <SourceTag source="個管師" /></h2>
        <table v-if="c.events.length" class="table">
          <thead>
            <tr>
              <th>時間</th>
              <th>通道</th>
              <th>結果</th>
              <th>備註</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in c.events" :key="e.id">
              <td>{{ e.at }}</td>
              <td>{{ e.channel === 'sms' ? '簡訊' : '電訪' }}</td>
              <td>{{ e.outcome ?? '—' }}</td>
              <td>{{ e.note ?? '—' }}</td>
            </tr>
          </tbody>
        </table>
        <p v-else class="muted">尚無紀錄</p>
      </section>

      <section class="card">
        <h2>確診／病理 <SourceTag source="HIS" /></h2>
        <dl v-if="c.diagnosis?.confirmed" class="dl">
          <dt>診斷</dt>
          <dd>{{ c.diagnosis.diagnosisText }}</dd>
          <dt>日期</dt>
          <dd>{{ c.diagnosis.date }}</dd>
          <dt>方式</dt>
          <dd>{{ c.diagnosis.method }}</dd>
          <dt>病理碼</dt>
          <dd>{{ c.diagnosis.pathologyCode }}</dd>
          <dt>分期</dt>
          <dd>{{ c.diagnosis.stage }}</dd>
          <dt>惡性</dt>
          <dd>{{ c.diagnosis.pathologyMalignant ? '是' : '否' }}</dd>
        </dl>
        <p v-else class="muted">尚未確診（雛型）</p>
      </section>
    </template>
  </div>
</template>

<style scoped>
.page-head h1 {
  margin: 0 0 0.25rem;
}
.alert {
  padding: 0.75rem 1rem;
  border-radius: 8px;
  margin-bottom: 1rem;
}
.alert.danger {
  background: #fee2e2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
.alert.warn {
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #fde68a;
}
.card h2 {
  margin: 0 0 0.75rem;
  font-size: 1.05rem;
}
.dl {
  display: grid;
  grid-template-columns: 140px 1fr;
  gap: 0.35rem 1rem;
  margin: 0;
}
.dl dt {
  color: var(--muted);
  font-weight: 600;
}
.dl dd {
  margin: 0;
}
.list {
  margin: 0;
  padding-left: 1.2rem;
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}
.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;
}
.table th,
.table td {
  text-align: left;
  padding: 0.45rem 0.35rem;
  border-bottom: 1px solid var(--border);
}
</style>
