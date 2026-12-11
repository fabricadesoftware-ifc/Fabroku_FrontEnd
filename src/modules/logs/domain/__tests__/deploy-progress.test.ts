import type { AppLog } from '../models.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { getDeployProgress } from '../deploy-progress.ts'

const log = (task_id: string, progress?: number) => ({ task_id, progress, message: '', level: 'INFO', category: 'DEPLOY' }) as unknown as AppLog

test('usa o maior progress da task atual', () => {
  assert.equal(getDeployProgress([log('a', 10), log('a', 90), log('b', 100)], 'a'), 90)
})

test('sem logs ou sem progress é 0', () => {
  assert.equal(getDeployProgress([], 'a'), 0)
  assert.equal(getDeployProgress([log('a')], 'a'), 0)
})

test('sem taskId considera todos os logs', () => {
  assert.equal(getDeployProgress([log('a', 10), log('b', 95)]), 95)
})
