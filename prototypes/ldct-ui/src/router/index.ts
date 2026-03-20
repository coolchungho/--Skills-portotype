import { createRouter, createWebHistory } from 'vue-router'
import WorkListView from '@/views/WorkListView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/worklist' },
    { path: '/worklist', name: 'worklist', component: WorkListView, meta: { title: '工作清單' } },
    {
      path: '/cases/:id',
      name: 'case',
      component: () => import('@/views/CaseDetailView.vue'),
      meta: { title: '個案詳情' },
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('@/views/DashboardView.vue'),
      meta: { title: 'KPI 儀表板' },
    },
  ],
})

export default router
