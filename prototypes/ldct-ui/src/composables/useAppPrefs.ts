import { ref, watch } from 'vue'
import type { UserRole } from '@/api/types'

const ROLE_KEY = 'ldct-role'
const DE_KEY = 'ldct-de'

function loadRole(): UserRole {
  const v = localStorage.getItem(ROLE_KEY) as UserRole | null
  return v === 'readonly' || v === 'coordinator' ? v : 'coordinator'
}

export function useAppPrefs() {
  const role = ref<UserRole>(loadRole())
  const deidentify = ref(localStorage.getItem(DE_KEY) === '1')

  watch(role, (v) => localStorage.setItem(ROLE_KEY, v))
  watch(deidentify, (v) => localStorage.setItem(DE_KEY, v ? '1' : '0'))

  function displayName(full: string): string {
    if (!deidentify.value || full.length < 2) return full
    return `${full[0]}＊`
  }

  function displayId(id: string): string {
    if (!deidentify.value || id.length < 4) return id
    return `${id.slice(0, 2)}＊＊＊＊${id.slice(-2)}`
  }

  const canEdit = () => role.value === 'coordinator'

  return { role, deidentify, displayName, displayId, canEdit }
}
