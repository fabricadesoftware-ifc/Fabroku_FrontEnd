import type { AppLog } from './models'

/**
 * Progresso de um deploy (0–100) pelo maior `progress` gravado nos logs da task.
 * Os números vêm do backend (deploy_app.py): 10 git, 90 release, 95 SSL, 100 fim.
 * Sem taskId, considera todos os logs recebidos.
 */
export function getDeployProgress (logs: readonly AppLog[], taskId?: string | null): number {
  let maior = 0
  for (const log of logs) {
    if (taskId && log.task_id !== taskId) {
      continue
    }
    if (typeof log.progress === 'number' && log.progress > maior) {
      maior = log.progress
    }
  }
  return Math.min(100, maior)
}
