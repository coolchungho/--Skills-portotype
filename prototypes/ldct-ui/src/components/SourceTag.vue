<script setup lang="ts">
import type { DataSource } from '@/api/types'

defineProps<{ source: DataSource }>()
</script>

<template>
  <span class="tag" :data-s="source">{{ source }}</span>
</template>

<style scoped>
.tag {
  display: inline-block;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 0.1rem 0.35rem;
  border-radius: 4px;
  background: var(--tag-bg, #e8eef6);
  color: var(--tag-fg, #334155);
}
.tag[data-s='HIS'] {
  --tag-bg: #dbeafe;
  --tag-fg: #1e40af;
}
.tag[data-s='BI'] {
  --tag-bg: #ede9fe;
  --tag-fg: #5b21b6;
}
.tag[data-s='問卷'] {
  --tag-bg: #d1fae5;
  --tag-fg: #065f46;
}
.tag[data-s='個管師'] {
  --tag-bg: #ffedd5;
  --tag-fg: #9a3412;
}
</style>
