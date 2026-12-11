/**
 * Utilitários centralizados para exibição de status de apps.
 *
 * O backend devolve status em UPPER_CASE ("RUNNING", "STOPPED", …).
 * Para exibição nos chips usamos capitalização legível ("Running", "Stopped").
 */

import type { AppIcon } from '@/shared/icons'
import { icons } from '@/shared/icons'

const STATUS_COLORS: Record<string, string> = {
  RUNNING: 'success',
  STOPPED: 'grey',
  ERROR: 'error',
  STARTING: 'warning',
  DELETING: 'pink',
  STOPPING: 'warning',
  RESTARTING: 'info',
  DEPLOYING: 'info',
  FAILED: 'error',
}

// Ícones Kubai; STARTING e DELETING seguem no MDI (spinner e lixeira com relógio não têm par no Kubai).
const STATUS_ICONS: Record<string, AppIcon | string> = {
  RUNNING: icons.circleCheck,
  STOPPED: icons.circleStop,
  ERROR: icons.circleAlert,
  STARTING: 'mdi-loading',
  DELETING: 'mdi-delete-clock',
  STOPPING: icons.circleStop,
  RESTARTING: icons.restart,
  DEPLOYING: icons.deploy,
  FAILED: icons.circleAlert,
}

/**
 * Retorna a cor Vuetify para um dado status.
 */
export function getStatusColor (status?: string): string {
  return STATUS_COLORS[(status || 'STOPPED').toUpperCase()] || 'grey'
}

/**
 * Retorna o ícone (Kubai ou MDI) para um dado status.
 */
export function getStatusIcon (status?: string): AppIcon | string {
  return STATUS_ICONS[(status || 'STOPPED').toUpperCase()] || icons.circle
}

// Status de processo em andamento: o ícone pulsa enquanto o backend trabalha.
const STATUS_EM_ANDAMENTO = new Set(['STARTING', 'STOPPING', 'RESTARTING', 'DEPLOYING', 'DELETING'])

/**
 * Diz se o status é de um processo em andamento (deploy, reinício, parada...).
 */
export function isStatusInProgress (status?: string): boolean {
  return STATUS_EM_ANDAMENTO.has((status || '').toUpperCase())
}

/**
 * Formata o status para exibição nos chips.
 * "RUNNING" → "Running", "STOPPED" → "Stopped", undefined → "Stopped"
 */
export function formatStatus (status?: string): string {
  const s = (status || 'STOPPED').toUpperCase()
  return s.charAt(0) + s.slice(1).toLowerCase()
}
