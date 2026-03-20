<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { KpiSnapshot } from '@/api/types'
import { fetchKpi } from '@/api/client'

const loading = ref(true)
const err = ref<string | null>(null)
const k = ref<KpiSnapshot | null>(null)

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`
}

onMounted(async () => {
  loading.value = true
  err.value = null
  try {
    k.value = await fetchKpi()
  } catch (e) {
    err.value = e instanceof Error ? e.message : '載入失敗'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="page">
    <header class="page-head">
      <h1>KPI 儀表板（雛型）</h1>
      <p class="muted">指標由 Mock 資料即時聚合，對齊 PRD 5.1／5.2 精神（簡化定義）。</p>
    </header>

    <p v-if="loading" class="muted">載入中…</p>
    <p v-else-if="err" class="error">{{ err }}</p>

    <div v-else-if="k" class="grid">
      <section class="card kpi">
        <h3>個案總數</h3>
        <p class="num">{{ k.totalCases }}</p>
      </section>
      <section class="card kpi">
        <h3>異常筆數</h3>
        <p class="num">{{ k.abnormalCount }}</p>
      </section>
      <section class="card kpi">
        <h3>篩檢陽性率（異常／總數）</h3>
        <p class="num">{{ pct(k.screeningPositiveRate) }}</p>
      </section>
      <section class="card kpi">
        <h3>惡性病理筆數</h3>
        <p class="num">{{ k.malignantCount }}</p>
      </section>
      <section class="card kpi">
        <h3>肺癌偵測率（惡性／總數）</h3>
        <p class="num">{{ pct(k.lungCancerDetectionRate) }}</p>
      </section>
      <section class="card kpi">
        <h3>陽性預測值（惡性／異常）</h3>
        <p class="num">{{ pct(k.positivePredictiveValue) }}</p>
      </section>
      <section class="card kpi">
        <h3>簡訊發送次數（累計）</h3>
        <p class="num">{{ k.smsSentCount }}</p>
      </section>
      <section class="card kpi">
        <h3>異常個案至少一封簡訊比例</h3>
        <p class="num">{{ pct(k.abnormalWithSmsRate) }}</p>
      </section>
      <section class="card kpi">
        <h3>逾期筆數（異常且追蹤中）</h3>
        <p class="num">{{ k.overdueCount }}</p>
      </section>
      <section class="card kpi">
        <h3>逾期率（逾期／異常追蹤中）</h3>
        <p class="num">{{ pct(k.overdueRateAmongAbnormalActive) }}</p>
      </section>
      <section class="card kpi">
        <h3>失聯結案數（代碼 0）</h3>
        <p class="num">{{ k.lostCount }}</p>
      </section>
      <section class="card kpi">
        <h3>失聯率（失聯／已結案）</h3>
        <p class="num">{{ pct(k.lostRate) }}</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.page-head h1 {
  margin: 0 0 0.25rem;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 1rem;
}
.kpi h3 {
  margin: 0 0 0.35rem;
  font-size: 0.85rem;
  color: var(--muted);
  font-weight: 600;
}
.num {
  margin: 0;
  font-size: 1.45rem;
  font-weight: 700;
}
</style>
