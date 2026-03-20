<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { useAppPrefs } from '@/composables/useAppPrefs'

const route = useRoute()
const { role, deidentify, canEdit } = useAppPrefs()

const crumbs = computed(() => [
  { label: '醫療資訊專區', to: null },
  { label: '健檢專區', to: null },
  { label: 'LDCT 個管（雛型）', to: '/worklist' },
  ...(route.name === 'worklist'
    ? [{ label: '工作清單', to: '/worklist' as const }]
    : route.name === 'case'
      ? [{ label: '個案詳情', to: null }]
      : route.name === 'dashboard'
        ? [{ label: 'KPI', to: '/dashboard' as const }]
        : []),
])
</script>

<template>
  <div class="app">
    <header class="top">
      <div class="brand">
        <span class="logo">LDCT</span>
        <span class="title">肺癌個案管理（雛型）</span>
      </div>
      <nav class="nav">
        <RouterLink to="/worklist">工作清單</RouterLink>
        <RouterLink to="/dashboard">KPI</RouterLink>
      </nav>
      <div class="prefs">
        <label class="pref">
          角色
          <select v-model="role">
            <option value="coordinator">個管師</option>
            <option value="readonly">唯讀</option>
          </select>
        </label>
        <label class="pref chk">
          <input v-model="deidentify" type="checkbox" />
          去識別預覽
        </label>
        <span v-if="!canEdit()" class="pill subtle">唯讀模式</span>
      </div>
    </header>

    <div class="breadcrumb">
      <template v-for="(cr, i) in crumbs" :key="i">
        <span v-if="cr.to === null" class="crumb muted">{{ cr.label }}</span>
        <RouterLink v-else :to="cr.to" class="crumb">{{ cr.label }}</RouterLink>
        <span v-if="i < crumbs.length - 1" class="sep">/</span>
      </template>
    </div>

    <main class="main">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1.25rem;
  background: var(--top-bg);
  border-bottom: 1px solid var(--border);
}
.brand {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
}
.logo {
  font-weight: 800;
  letter-spacing: 0.04em;
  color: var(--accent);
}
.title {
  font-weight: 600;
}
.nav {
  display: flex;
  gap: 0.75rem;
}
.nav a {
  color: var(--text);
  text-decoration: none;
  font-weight: 600;
  padding: 0.35rem 0.5rem;
  border-radius: 6px;
}
.nav a.router-link-active {
  background: var(--surface);
  color: var(--accent);
}
.prefs {
  margin-left: auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}
.pref select {
  margin-left: 0.35rem;
  padding: 0.25rem 0.35rem;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
}
.pref.chk {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.9rem;
}
.breadcrumb {
  padding: 0.5rem 1.25rem;
  font-size: 0.85rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
}
.crumb {
  color: var(--accent);
  text-decoration: none;
  font-weight: 600;
}
.sep {
  color: var(--muted);
}
.main {
  flex: 1;
  padding: 1rem 1.25rem 2rem;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
}
</style>
