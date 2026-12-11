<template>
  <div class="logs-and-console">
    <div class="logs-tabs">
      <div class="logs-title">
        <v-icon :icon="icons.terminal" size="18" />
        <span>Logs</span>
      </div>
    </div>

    <v-tabs-window v-model="activeTab">
      <v-tabs-window-item value="logs">
        <UnifiedLogsMock
          :live-active="liveActive"
          :live-available="liveAvailable"
          :loading="loading"
          :logs="logs"
          :output="output"
          :running="running"
          :status="status"
          :success="success"
          :task-id="taskId"
          :task-stream-active="taskStreamActive"
          :title="title"
          @clear-output="emit('clear')"
          @start-live="emit('start-live')"
          @start-stream="emit('start-stream')"
          @stop-live="emit('stop-live')"
          @stop-stream="emit('stop-stream')"
        />
      </v-tabs-window-item>
    </v-tabs-window>

    <div
      v-if="activeTab === 'logs'"
      class="logs-console__prompt"
    >
      <span v-if="running" class="logs-console__prompt-spinner">
        <v-progress-circular indeterminate size="14" width="2" />
      </span>

      <span v-else class="logs-console__prompt-icon">$</span>

      <input
        v-model="commandInput"
        class="logs-console__input"
        :disabled="running || isTransientAppStatus(status)"
        :placeholder="isTransientAppStatus(status) ? 'Aguarde a operação atual terminar' : 'python manage.py migrate'"
        type="text"
        @keydown.enter="submitCommand"
      >

      <span v-if="commandInput.trim()" class="logs-console__hint">Enter para rodar</span>
    </div>

  </div>
</template>

<script setup lang="ts">
  import type { AppLog } from '@/modules/logs/domain/models'
  import { ref } from 'vue'
  import UnifiedLogsMock from '@/components/logs/UnifiedLogsMock.vue'
  import { isTransientAppStatus } from '@/modules/applications/domain/models'
  import { icons } from '@/shared/icons'

  defineProps<{
    logs: AppLog[]
    loading?: boolean
    taskId?: string
    title?: string
    running?: boolean
    output?: string
    success?: boolean
    status?: string
    liveAvailable?: boolean
    liveActive?: boolean
    taskStreamActive?: boolean
  }>()

  const emit = defineEmits<{
    'start-stream': []
    'stop-stream': []
    'start-live': []
    'stop-live': []
    'run': [command: string]
    'clear': []
  }>()

  const commandInput = ref('')
  const activeTab = ref<'logs'>('logs')

  function submitCommand () {
    const cmd = commandInput.value.trim()
    if (!cmd) return
    emit('run', cmd)
    commandInput.value = ''
  }
</script>

<style scoped>
.logs-and-console {
  /* Cores do terminal: escuras no tema escuro, claras no tema claro (abaixo). */
  --logs-border: rgba(255, 255, 255, 0.08);
  --logs-head: #0d1117;
  --logs-prompt: #161b22;
  --logs-ink: #c9d1d9;
  --logs-ink-soft: #8b949e;
  --logs-ink-faint: #484f58;
  --logs-ok: #3fb950;

  border-radius: 8px;
  overflow: hidden;
}

.logs-tabs {
  background: var(--logs-head);
  border: 1px solid var(--logs-border);
  border-bottom: 0;
  border-radius: 8px 8px 0 0;
  padding: 0 8px;
}

.logs-tabs :deep(.v-tab) {
  color: var(--logs-ink-soft);
  font-size: 12px;
  letter-spacing: 0;
  min-height: 38px;
  text-transform: none;
}

.logs-tabs :deep(.v-tab--selected) {
  color: var(--logs-ink);
}

.logs-tabs + :deep(.v-window) .unified-log-panel {
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  border-top-left-radius: 0;
  border-top-right-radius: 0;
}

.logs-console__prompt {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: var(--logs-prompt);
  border: 1px solid var(--logs-border);
  border-radius: 0 0 8px 8px;
  border-top: 0;
  font-family: "JetBrains Mono", "Fira Code", "Consolas", monospace;
  font-size: 13px;
}

.logs-console__prompt-icon,
.logs-console__prompt-spinner {
  flex-shrink: 0;
}

.logs-console__prompt-icon {
  color: var(--logs-ok);
}

.logs-console__input {
  flex: 1;
  background: transparent;
  border: none;
  color: var(--logs-ink);
  font-family: inherit;
  font-size: inherit;
  outline: none;
}

.logs-console__input::placeholder {
  color: var(--logs-ink-faint);
}

.logs-console__input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.logs-title {
  align-items: center;
  display: flex;
  color: var(--logs-ink);
  font-weight: 600;
  gap: 8px;
  padding: 12px 16px;
}

.logs-console__hint {
  color: var(--logs-ink-soft);
  flex-shrink: 0;
  font-size: 11px;
}

</style>

<style>
/* Fora do scoped: o terminal segue o tema claro. */
.v-theme--light .logs-and-console.logs-and-console {
  --logs-border: rgba(31, 35, 40, 0.12);
  --logs-head: #f6f8fa;
  --logs-prompt: #f6f8fa;
  --logs-ink: #1f2328;
  --logs-ink-soft: #59636e;
  --logs-ink-faint: #818b98;
  --logs-ok: #1a7f37;
}
</style>
