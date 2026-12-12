<template>
  <div class="unified-log-panel">
    <div class="unified-log-panel__toolbar">
      <v-text-field
        v-model="search"
        class="unified-log-panel__search"
        clearable
        density="compact"
        hide-details
        placeholder="Filtrar logs..."
        :prepend-inner-icon="icons.search"
        variant="solo-filled"
      />

      <div aria-label="Filtro por fonte" class="unified-log-panel__group">
        <button
          v-for="source in sourceFilters"
          :key="source.value"
          class="unified-log-panel__filter"
          :class="{ 'unified-log-panel__filter--active': selectedSource === source.value }"
          type="button"
          @click="selectedSource = source.value"
        >
          {{ source.label }}
        </button>
      </div>

      <div aria-label="Filtro por nivel" class="unified-log-panel__group">
        <button
          v-for="level in levelFilters"
          :key="level.value"
          class="unified-log-panel__filter"
          :class="{ 'unified-log-panel__filter--active': selectedLevel === level.value }"
          type="button"
          @click="selectedLevel = level.value"
        >
          {{ level.label }}
          <span v-if="level.value !== 'all'" class="unified-log-panel__count" :class="`unified-log-panel__count--${level.value}`">
            {{ contagemNivel[level.value] }}
          </span>
        </button>
      </div>

      <v-select
        v-model="selectedRange"
        class="unified-log-panel__range"
        density="compact"
        hide-details
        :items="rangeOptions"
        variant="solo-filled"
      />
    </div>

    <div v-if="operationRunning" class="unified-log-panel__deploy-state">
      <div>
        <strong>{{ operationTitle }}</strong>
        <span>{{ operationDescription }}</span>
      </div>

      <div class="unified-log-panel__deploy-steps">
        <span
          v-for="step in operationSteps"
          :key="step.label"
          class="unified-log-panel__deploy-step"
          :class="`unified-log-panel__deploy-step--${step.status}`"
        >
          {{ step.label }}
        </span>
      </div>
    </div>

    <div class="unified-terminal">
      <div class="unified-terminal__bar">
        <div aria-hidden="true" class="unified-terminal__dots">
          <span class="unified-terminal__dot unified-terminal__dot--red" />
          <span class="unified-terminal__dot unified-terminal__dot--yellow" />
          <span class="unified-terminal__dot unified-terminal__dot--green" />
        </div>

        <span class="unified-terminal__title">
          {{ title || 'Logs' }}
          <span v-if="isLive" class="unified-terminal__live">ao vivo</span>
          <span v-else-if="taskId || liveAvailable" class="unified-terminal__paused">pausado</span>
        </span>

        <div class="unified-terminal__actions">
          <v-btn
            v-if="taskId || liveAvailable"
            density="compact"
            :prepend-icon="isLive ? icons.pause : icons.play"
            size="small"
            variant="text"
            @click="toggleLive"
          >
            {{ isLive ? 'Pausar' : 'Retomar' }}
          </v-btn>

          <v-btn
            density="compact"
            icon
            size="x-small"
            variant="text"
            @click="copyVisibleLogs"
          >
            <v-icon :icon="copied ? icons.check : icons.copy" size="16" />
            <v-tooltip activator="parent" location="top">Copiar o que está visível</v-tooltip>
          </v-btn>

          <v-btn
            density="compact"
            icon
            size="x-small"
            variant="text"
            @click="downloadVisibleLogs"
          >
            <v-icon :icon="icons.download" size="16" />
            <v-tooltip activator="parent" location="top">Baixar como .txt</v-tooltip>
          </v-btn>

          <v-btn
            v-if="output"
            density="compact"
            icon
            size="x-small"
            variant="text"
            @click="emit('clear-output')"
          >
            <v-icon :icon="icons.close" size="16" />
            <v-tooltip activator="parent" location="top">Limpar saída do comando</v-tooltip>
          </v-btn>
        </div>
      </div>

      <div
        ref="terminalBody"
        class="unified-terminal__body"
        :class="{ 'unified-terminal__body--compact': loading && filteredEntries.length === 0 }"
        @scroll="aoRolar"
      >
        <div
          v-for="entry in filteredEntries"
          :key="entry.key"
          class="terminal-line"
          :class="[
            `terminal-line--${entry.level}`,
            `terminal-line--${entry.source}`,
            { 'terminal-line--focus': entry.focus },
          ]"
        >
          <span class="terminal-line__time" :title="entry.time">{{ hora(entry.time) }}</span>
          <span class="terminal-line__level">{{ ROTULO_NIVEL[entry.level] ?? entry.level }}</span>
          <span class="terminal-line__source">{{ getSourceLabel(entry.source) }}</span>
          <span class="terminal-line__message">{{ entry.message }}</span>
        </div>

        <div v-if="filteredEntries.length === 0 && !loading" class="unified-terminal__empty">
          Nenhum log encontrado com os filtros atuais.
        </div>

        <div v-if="loading" class="unified-terminal__loading">
          <v-progress-circular color="primary" indeterminate size="16" width="2" />
          <span>Carregando logs...</span>
        </div>
      </div>

      <!-- Rolou para cima: para de seguir os logs novos e oferece voltar ao fim. -->
      <Transition name="fade-transition">
        <v-btn
          v-if="!seguindo"
          class="unified-terminal__to-bottom"
          color="primary"
          :prepend-icon="icons.toBottom"
          rounded="pill"
          size="small"
          variant="flat"
          @click="voltarAoFim"
        >
          {{ novosAbaixo > 0 ? `${novosAbaixo} novos` : 'Ir para o fim' }}
        </v-btn>
      </Transition>
    </div>
  </div>
</template>

<script setup lang="ts">
  import type { AppLog, LogCategory, LogLevel } from '@/modules/logs/domain/models'
  import { computed, nextTick, ref, watch } from 'vue'
  import { getDeployProgress } from '@/modules/logs/domain/deploy-progress'
  import { icons } from '@/shared/icons'
  type UnifiedLogLevel = 'info' | 'warning' | 'error' | 'success'
  type LogSource = 'app' | 'deploy' | 'command'
  type SourceFilter = 'all' | LogSource
  type LevelFilter = 'all' | UnifiedLogLevel

  interface Props {
    logs: AppLog[]
    loading?: boolean
    taskId?: string
    title?: string
    status?: string
    running?: boolean
    output?: string
    success?: boolean
    autoScroll?: boolean
    liveAvailable?: boolean
    liveActive?: boolean
    taskStreamActive?: boolean
  }

  interface UnifiedLogEntry {
    key: string
    time: string
    level: UnifiedLogLevel
    source: LogSource
    message: string
    focus: boolean
    createdAt?: Date
  }

  const props = withDefaults(defineProps<Props>(), {
    loading: false,
    title: 'Logs',
    status: '',
    output: '',
    success: true,
    autoScroll: true,
    liveAvailable: false,
    liveActive: false,
  })

  const emit = defineEmits<{
    'start-stream': []
    'stop-stream': []
    'start-live': []
    'stop-live': []
    'clear-output': []
  }>()

  const terminalBody = ref<HTMLElement | null>(null)
  const search = ref('')
  const selectedSource = ref<SourceFilter>('all')
  const selectedLevel = ref<LevelFilter>('all')
  const selectedRange = ref('Última 1 hora')
  const copied = ref(false)
  const streaming = ref(false)

  // "erro"/"error" só como palavra solta: não pega nomes como demo-erro, exemplo-erro
  // nem identificadores como add_error_messages.
  const ERROR_PATTERNS = /(?<![\w./-])(?:errors?|erros?)(?![\w./-])|failed|failure|falhou|fatal|denied|cannot|couldn't|could not|exception|traceback|no such file|exit status|healthcheck failed|timeout/i
  const WARNING_PATTERNS = /\bwarning\b|aviso|deprecated|skipping|already exists|unhealthy|timeout|not found/i
  const SUCCESS_PATTERNS = /\bsuccess\b|successful|sucesso|deployed|created|configured|linked|done|complete|completed|\bok\b|all checks successful/i
  const STEP_PATTERNS = /^[-=]+>\s|^----->|^=====>|^running |^building |^installing |^applying /i
  const COMMAND_PATTERNS = /run command|comando|manage\.py|migrate|loaddata|dumpdata|createsuperuser|fabroku run|python\s+/i
  const HTTP_STATUS_PATTERNS = [
    /"(?:GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)\s+[^"]+\s+HTTP\/[\d.]+"\s+(\d{3})\b/i,
    /\b(?:GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)\s+\S+.*?\s[-–—]\s*(\d{3})\b/i,
  ]

  const sourceFilters: Array<{ label: string, value: SourceFilter }> = [
    { label: 'Tudo', value: 'all' },
    { label: 'App', value: 'app' },
    { label: 'Deploy', value: 'deploy' },
    { label: 'Comandos', value: 'command' },
  ]

  const levelFilters: Array<{ label: string, value: LevelFilter }> = [
    { label: 'Todos', value: 'all' },
    { label: 'Info', value: 'info' },
    { label: 'Avisos', value: 'warning' },
    { label: 'Erros', value: 'error' },
  ]

  const rangeOptions = ['Tudo', 'Última 1 hora', 'Últimas 6 horas', 'Hoje', '7 dias']

  const ROTULO_NIVEL: Record<string, string> = { info: 'INFO', success: 'OK', warning: 'AVISO', error: 'ERRO' }

  /** Só a hora na linha; a data completa fica no title (passar o mouse). */
  function hora (time: string): string {
    return time.match(/\d{2}:\d{2}:\d{2}/)?.[0] ?? time
  }

  const taskStreamLive = computed(() => props.taskStreamActive ?? streaming.value)
  const isLive = computed(() => (props.liveAvailable ? props.liveActive : taskStreamLive.value))

  const operationRunning = computed(() =>
    ['DEPLOYING', 'STARTING', 'DELETING', 'RESTARTING', 'STOPPING'].includes(props.status),
  )

  const operationTitle = computed(() => {
    if (props.status === 'DEPLOYING') return 'Deploy em andamento'
    if (props.status === 'STARTING') return 'App iniciando'
    if (props.status === 'DELETING') return 'App sendo removido'
    if (props.status === 'RESTARTING') return 'App reiniciando'
    if (props.status === 'STOPPING') return 'App parando'
    return 'Operacao em andamento'
  })

  const operationDescription = computed(() => {
    if (props.status === 'DEPLOYING') {
      return 'Logs da aplicacao ficam em segundo plano enquanto o Fabroku acompanha build, release e healthcheck.'
    }
    return 'O Fabroku esta acompanhando a tarefa atual e destacando os eventos mais importantes.'
  })

  const DEPLOY_STEPS = [
    { label: 'Recebido', doneAt: 1 },
    { label: 'Git', doneAt: 10 },
    { label: 'Build', doneAt: 90 },
    { label: 'Release', doneAt: 95 },
    { label: 'SSL', doneAt: 100 },
  ]

  const deployProgress = computed(() => getDeployProgress(props.logs, props.taskId))

  const operationSteps = computed(() => {
    if (props.status === 'DEPLOYING') {
      // Cada etapa termina quando o deploy grava um log com progress a partir desse valor
      // (os mesmos números do backend: 10 git, 90 release, 95 SSL, 100 fim).
      const progresso = deployProgress.value
      let ativaMarcada = false
      return DEPLOY_STEPS.map(step => {
        if (progresso >= step.doneAt) return { label: step.label, status: 'done' }
        if (ativaMarcada) return { label: step.label, status: 'waiting' }
        ativaMarcada = true
        return { label: step.label, status: 'active' }
      })
    }

    return [
      { label: 'Solicitado', status: 'done' },
      { label: 'Dokku', status: 'active' },
      { label: 'Status', status: 'waiting' },
    ]
  })

  const entries = computed<UnifiedLogEntry[]>(() => {
    const normalized: UnifiedLogEntry[] = []

    for (const [logIndex, log] of props.logs.entries()) {
      for (const [chunkIndex, message] of splitLogMessage(log).entries()) {
        const cleanText = cleanMessage(message)
        if (!cleanText) continue

        const source = getLogSource(log, cleanText)
        const level = getLogLevel(log.level, cleanText)

        normalized.push({
          key: `${log.id ?? logIndex}-${chunkIndex}-${source}-${level}`,
          time: formatTime(log.created_at, cleanText),
          level,
          source,
          message: makeTerminalText(cleanText),
          focus: operationRunning.value && source !== 'app',
          createdAt: log.created_at ? new Date(log.created_at) : undefined,
        })
      }
    }

    if (props.running) {
      normalized.push({
        key: 'command-running',
        time: currentTime(),
        level: 'info',
        source: 'command',
        message: 'Executando comando no container...',
        focus: true,
      })
    }

    if (props.output) {
      normalized.push({
        key: `command-output-${props.success ? 'success' : 'error'}`,
        time: currentTime(),
        level: props.success ? 'success' : 'error',
        source: 'command',
        message: props.output,
        focus: true,
      })
    }

    return normalized
  })

  const entriesSemNivel = computed(() => {
    const query = search.value.trim().toLowerCase()
    const minDate = getRangeStartDate(selectedRange.value)

    return entries.value.filter(entry => {
      if (selectedSource.value !== 'all' && entry.source !== selectedSource.value) return false
      if (minDate && entry.createdAt && entry.createdAt < minDate) return false

      if (!query) return true

      const haystack = [
        entry.time,
        entry.level,
        entry.source,
        getSourceLabel(entry.source),
        entry.message,
      ].join(' ').toLowerCase()

      return haystack.includes(query)
    })
  })

  const filteredEntries = computed(() => entriesSemNivel.value.filter(entry =>
    selectedLevel.value === 'all' || entry.level === selectedLevel.value,
  ))

  function splitLogMessage (log: AppLog): string[] {
    if (log.level === 'DOKKU') {
      return log.message
        .split(/\n|(?=----->)|(?======>)/)
        .filter(Boolean)
    }

    return log.message.split('\n')
  }

  function getLogSource (log: AppLog, message: string): LogSource {
    const metadataSource = String(log.metadata?.source || '').toLowerCase()
    if (['app', 'deploy', 'command'].includes(metadataSource)) {
      return metadataSource as LogSource
    }

    if (COMMAND_PATTERNS.test(message) || COMMAND_PATTERNS.test(String(log.metadata?.command || ''))) {
      return 'command'
    }

    if (props.status === 'RUNNING' && !log.created_at) {
      return 'app'
    }

    if (isDeployCategory(log.category) || log.level === 'DOKKU') {
      return 'deploy'
    }

    return 'app'
  }

  function isDeployCategory (category?: LogCategory): boolean {
    return [
      'CREATE',
      'DEPLOY',
      'CONFIG',
      'GIT',
      'DATABASE',
      'DOMAIN',
      'SSL',
    ].includes(category || '')
  }

  function getLogLevel (level: LogLevel, message: string): UnifiedLogLevel {
    const httpLevel = getHttpStatusLevel(message)
    if (httpLevel) return httpLevel

    if (level === 'ERROR') return 'error'
    if (level === 'WARNING') return 'warning'
    if (level === 'SUCCESS') return 'success'

    if (isErrorLine(message)) return 'error'
    if (isWarningLine(message)) return 'warning'
    if (SUCCESS_PATTERNS.test(message)) return 'success'

    return 'info'
  }

  function getHttpStatusLevel (message: string): UnifiedLogLevel | null {
    const statusCode = getHttpStatusCode(message)
    if (!statusCode) return null

    if (statusCode >= 500) return 'error'
    if (statusCode >= 400) return 'warning'
    if (statusCode >= 200 && statusCode < 400) return 'success'

    return 'info'
  }

  function getHttpStatusCode (message: string): number | null {
    for (const pattern of HTTP_STATUS_PATTERNS) {
      const match = message.match(pattern)
      if (match?.[1]) return Number(match[1])
    }

    return null
  }

  function isErrorLine (message: string): boolean {
    if (WARNING_PATTERNS.test(message) && !ERROR_PATTERNS.test(message)) return false
    return ERROR_PATTERNS.test(message)
  }

  function isWarningLine (message: string): boolean {
    return WARNING_PATTERNS.test(message)
  }

  // Data no começo da mensagem repete a coluna de hora: sai da mensagem.
  const LEADING_TIMESTAMP = /^\[?\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?\]?\s*/

  function makeTerminalText (message: string): string {
    const semData = message.replace(LEADING_TIMESTAMP, '')
    if (STEP_PATTERNS.test(semData)) return semData.trim()
    return semData.replace(/\s+/g, ' ').trim()
  }

  function cleanMessage (message: string): string {
    return message
      .replace(/\u001B\[[0-9;]*[A-Za-z]/g, '')
      .replace(/\u001B\].*?(?:\u0007|\u001B\\)/g, '')
      .replace(/\u001B/g, '')
      .replace(/\r/g, '')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim()
  }

  function getSourceLabel (source: LogSource): string {
    if (source === 'deploy') return 'DEPLOY'
    if (source === 'command') return 'CMD'
    return 'APP'
  }

  function formatTime (timestamp?: string, fallbackMessage = ''): string {
    const inlineTimestamp = fallbackMessage.match(/\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:[.,]\d+)?(?:Z|[+-]\d{2}:?\d{2})?/)?.[0]
    // Com fuso (o Docker manda em UTC, com Z), vira hora local como os outros logs.
    const comFuso = inlineTimestamp && /(?:Z|[+-]\d{2}:?\d{2})$/.test(inlineTimestamp) ? inlineTimestamp : undefined

    if (timestamp || comFuso) {
      return new Date((timestamp || comFuso)!).toLocaleString('pt-BR', {
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        month: '2-digit',
        second: '2-digit',
      })
    }

    if (inlineTimestamp) return inlineTimestamp.slice(0, 19).replace('T', ' ')
    return '--:--:--'
  }

  function currentTime (): string {
    return new Date().toLocaleString('pt-BR', {
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      month: '2-digit',
      second: '2-digit',
    })
  }

  function getRangeStartDate (range: string): Date | null {
    const now = Date.now()
    if (range === 'Última 1 hora') return new Date(now - 60 * 60 * 1000)
    if (range === 'Últimas 6 horas') return new Date(now - 6 * 60 * 60 * 1000)
    if (range === 'Hoje') {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      return today
    }
    if (range === '7 dias') return new Date(now - 7 * 24 * 60 * 60 * 1000)
    return null
  }

  function serializeVisibleLogs (): string {
    return filteredEntries.value
      .map(entry => `[${entry.time}] ${entry.level.toUpperCase()} ${getSourceLabel(entry.source)} ${entry.message}`)
      .join('\n')
  }

  async function copyVisibleLogs () {
    const text = serializeVisibleLogs()
    if (!text) return

    await navigator.clipboard.writeText(text)
    copied.value = true
    window.setTimeout(() => {
      copied.value = false
    }, 1200)
  }

  function downloadVisibleLogs () {
    const text = serializeVisibleLogs()
    if (!text) return

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `fabroku-logs-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.txt`
    document.body.append(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  function startStream () {
    if (!props.taskId) return

    streaming.value = true
    emit('start-stream')
  }

  function toggleLive () {
    if (props.liveAvailable) {
      if (props.liveActive) {
        emit('stop-live')
        return
      }

      emit('start-live')
      return
    }

    if (taskStreamLive.value) {
      stopStream()
      return
    }

    startStream()
  }

  function stopStream () {
    streaming.value = false
    emit('stop-stream')
  }

  function scrollToBottom () {
    if (!terminalBody.value) return
    terminalBody.value.scrollTop = terminalBody.value.scrollHeight
  }

  // Segue o fim só enquanto o usuário está lá; rolar para cima pausa a rolagem automática.
  const seguindo = ref(true)
  const novosAbaixo = ref(0)

  function aoRolar () {
    const el = terminalBody.value
    if (!el) return
    const noFim = el.scrollHeight - el.scrollTop - el.clientHeight < 24
    seguindo.value = noFim
    if (noFim) novosAbaixo.value = 0
  }

  function voltarAoFim () {
    seguindo.value = true
    novosAbaixo.value = 0
    nextTick(scrollToBottom)
  }

  watch(
    () => [filteredEntries.value.length, props.output, props.running] as const,
    (agora, antes) => {
      if (!props.autoScroll) return
      if (seguindo.value) {
        nextTick(scrollToBottom)
      } else {
        novosAbaixo.value += Math.max(0, agora[0] - (antes?.[0] ?? agora[0]))
      }
    },
  )

  // Contagem por nível com os outros filtros aplicados (fonte, busca, período).
  const contagemNivel = computed(() => {
    const c: Record<string, number> = { info: 0, warning: 0, error: 0 }
    for (const e of entriesSemNivel.value) {
      if (e.level in c) c[e.level]!++
    }
    return c
  })

</script>

<style scoped lang="scss">
.unified-log-panel {
  --logs-border: rgba(var(--v-theme-primary), 0.18);
  --logs-field: rgba(var(--v-theme-background), 0.72);
  --logs-muted: rgba(var(--v-theme-on-surface), 0.58);
  --logs-terminal: #121226;
  --logs-terminal-bar: #1d1d35;
  --logs-text: rgba(var(--v-theme-on-surface), 0.88);

  border: 1px solid var(--logs-border);
  border-radius: 8px;
  color: var(--logs-text);
  overflow: hidden;

  &__toolbar {
    align-items: center;
    border-bottom: 1px solid rgba(var(--v-theme-primary), 0.12);
    display: grid;
    gap: 10px;
    grid-template-columns: minmax(220px, 1fr) auto auto 160px;
    padding: 12px;
  }

  &__search :deep(.v-field),
  &__range :deep(.v-field) {
    background: var(--logs-field);
    border: 1px solid rgba(var(--v-theme-primary), 0.16);
    border-radius: 6px;
    box-shadow: none;
    color: var(--logs-text);
    min-height: 32px;
  }

  &__search :deep(.v-field__input),
  &__range :deep(.v-field__input) {
    color: var(--logs-text);
    font-size: 12px;
    min-height: 32px;
    padding-bottom: 0;
    padding-top: 0;
  }

  &__group {
    background: var(--logs-field);
    border: 1px solid rgba(var(--v-theme-primary), 0.14);
    border-radius: 6px;
    display: flex;
    overflow: hidden;
  }

  &__count {
    border-radius: 999px;
    font-size: 10px;
    margin-left: 4px;
    opacity: 0.7;
    padding: 0 5px;

    &--warning:not(:empty) {
      color: #f0b429;
    }

    &--error {
      color: #ff6b6b;
    }
  }

  &__filter {
    background: rgba(var(--v-theme-background), 0.72);
    border: 0;
    border-right: 1px solid rgba(var(--v-theme-primary), 0.12);
    color: var(--logs-text);
    cursor: pointer;
    font-size: 11px;
    font-weight: 700;
    min-height: 30px;
    padding: 0 10px;

    &:last-child {
      border-right: 0;
    }

    &:hover {
      background: rgba(var(--v-theme-surface), 0.6);
    }

    &--active {
      background: rgba(var(--v-theme-surface), 0.3);
      color: rgb(var(--v-theme-primary));
    }
  }

  &__deploy-state {
    align-items: center;
    background: rgba(var(--v-theme-primary), 0.1);
    border-bottom: 1px solid rgba(var(--v-theme-primary), 0.18);
    display: flex;
    gap: 16px;
    justify-content: space-between;
    padding: 10px 14px;

    strong {
      color: rgb(var(--v-theme-on-surface));
      display: block;
      font-size: 12px;
      margin-bottom: 2px;
    }

    span {
      color: var(--logs-muted);
      font-size: 11px;
    }
  }

  &__deploy-steps {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: flex-end;
  }

  &__deploy-step {
    align-items: center;
    border: 1px solid rgba(var(--v-theme-primary), 0.16);
    border-radius: 999px;
    color: var(--logs-muted);
    display: inline-flex;
    font-size: 10px;
    font-weight: 700;
    gap: 6px;
    padding: 4px 8px;
    transition: background-color 300ms, border-color 300ms, color 300ms;

    // Ponto: vazio esperando, pulsando na etapa ativa, cheio quando termina.
    &::before {
      border: 1.5px solid currentColor;
      border-radius: 50%;
      content: '';
      height: 7px;
      width: 7px;
    }

    &--done {
      animation: step-done 450ms cubic-bezier(0.34, 1.56, 0.64, 1);
      background: rgba(63, 185, 80, 0.1);
      border-color: rgba(63, 185, 80, 0.32);
      color: #3fb950;

      &::before {
        background: currentColor;
      }
    }

    &--active {
      border-color: rgba(var(--v-theme-primary), 0.42);
      color: rgb(var(--v-theme-primary));

      &::before {
        animation: step-pulse 1100ms ease-in-out infinite;
        background: currentColor;
      }
    }
  }
}

.unified-terminal {
  // O terminal segue o tema: escuro no tema escuro, claro no tema claro (ver abaixo).
  // As variáveis --logs-* do painel já vêm calculadas com a cor do tema: redefinir aqui.
  --terminal-ink: 255, 255, 255;
  --terminal-ok: #3fb950;
  --terminal-warn: #f0b429;
  --terminal-err: #ff6b6b;
  --terminal-info: rgba(169, 151, 255, 0.7);
  --terminal-deploy: #a997ff;
  --terminal-cmd: #d6ccff;
  --v-theme-on-surface: var(--terminal-ink);
  --logs-muted: rgba(var(--terminal-ink), 0.58);
  --logs-text: rgba(var(--terminal-ink), 0.88);

  background: var(--logs-terminal);
  color: var(--logs-text);

  &__bar {
    align-items: center;

    border-bottom: 1px solid rgba(var(--v-theme-primary), 0.16);
    display: grid;
    gap: 12px;
    grid-template-columns: auto 1fr auto;
    min-height: 34px;
    padding: 0 14px;
  }

  &__dots {
    display: flex;
    gap: 6px;
  }

  &__dot {
    border-radius: 999px;
    box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.18);
    height: 9px;
    opacity: 0.9;
    width: 9px;

    &--red {
      background: #ff5f57;
    }

    &--yellow {
      background: #febc2e;
    }

    &--green {
      background: #28c840;
    }
  }

  &__title {
    color: var(--logs-muted);
    font-family: "JetBrains Mono", "Fira Code", "Consolas", monospace;
    font-size: 11px;
    text-align: center;
  }

  &__actions {
    align-items: center;
    display: flex;
    gap: 16px;
  }

  &__body {
    font-family: "JetBrains Mono", "Fira Code", "Consolas", monospace;
    font-size: 12px;
    max-height: 520px;
    min-height: 420px;
    overflow: auto;
    padding: 14px;
    scrollbar-color: rgba(var(--v-theme-primary), 0.42) transparent;
    scrollbar-width: thin;

    &--compact {
      min-height: 86px;
    }
  }

  &__empty,
  &__loading {
    align-items: center;
    color: var(--logs-muted);
    display: flex;
    gap: 8px;
    justify-content: center;
    min-height: 58px;
  }
}

.terminal-line {
  display: grid;
  gap: 12px;
  grid-template-columns: 64px 44px 56px max-content;
  line-height: 1.75;
  min-width: max-content;

  &--focus {
    background: rgba(var(--v-theme-primary), 0.12);
    margin-left: -6px;
    padding-left: 6px;
  }

  &__time {
    color: rgba(var(--terminal-ink), 0.5);
  }

  &__level {
    font-weight: 800;
  }

  &__source {
    color: rgba(var(--v-theme-on-surface), 0.48);
    font-weight: 700;
  }

  &__message {
    color: rgba(var(--v-theme-on-surface), 0.9);
    white-space: pre;
  }

  &--info &__level {
    color: var(--terminal-info);
  }

  &--success &__level {
    color: var(--terminal-ok);
  }

  &--warning &__level {
    color: var(--terminal-warn);
  }

  &--error &__level,
  &--error &__message {
    color: var(--terminal-err);
  }

  &--deploy &__source {
    color: var(--terminal-deploy);
  }

  &--command &__source {
    color: var(--terminal-cmd);
  }
}

@keyframes step-done {
  50% {
    transform: scale(1.12);
  }
}

@keyframes step-pulse {
  50% {
    box-shadow: 0 0 0 4px rgba(var(--v-theme-primary), 0.25);
    opacity: 0.6;
  }
}

@media (prefers-reduced-motion: reduce) {
  .unified-log-panel__deploy-step,
  .unified-log-panel__deploy-step::before {
    animation: none !important;
  }
}

@media (max-width: 960px) {
  .unified-log-panel {
    &__toolbar {
      align-items: stretch;
      grid-template-columns: 1fr;
    }

    &__group,
    &__deploy-steps {
      justify-content: flex-start;
    }

    &__deploy-state {
      align-items: flex-start;
      flex-direction: column;
    }
  }
}
.unified-terminal {
  position: relative;
}

.unified-terminal__live,
.unified-terminal__paused {
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  margin-left: 8px;
  padding: 1px 8px 1px 18px;
  position: relative;
  text-transform: uppercase;
}

.unified-terminal__live {
  background: rgba(63, 185, 80, 0.16);
  color: var(--terminal-ok);
}

.unified-terminal__paused {
  background: rgba(var(--terminal-ink), 0.08);
  color: rgba(var(--terminal-ink), 0.55);
}

.unified-terminal__live::before,
.unified-terminal__paused::before {
  background: currentColor;
  border-radius: 50%;
  content: '';
  height: 6px;
  left: 8px;
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 6px;
}

.unified-terminal__live::before {
  animation: live-dot 1.6s ease-in-out infinite;
}

@keyframes live-dot {
  50% {
    box-shadow: 0 0 0 4px rgba(63, 185, 80, 0.25);
  }
}

.unified-terminal__to-bottom {
  bottom: 14px;
  left: 50%;
  position: absolute;
  transform: translateX(-50%);
  z-index: 2;
}

@media (prefers-reduced-motion: reduce) {
  .unified-terminal__live::before {
    animation: none;
  }
}
</style>

<style>
/* Fora do scoped: o terminal segue o tema claro. */
.v-theme--light .unified-terminal.unified-terminal {
  --logs-terminal: #f6f8fa;
  --logs-terminal-bar: #eaeef2;
  --terminal-ink: 31, 35, 40;
  --terminal-ok: #1a7f37;
  --terminal-warn: #9a6700;
  --terminal-err: #cf222e;
  --terminal-info: #6639ba;
  --terminal-deploy: #6639ba;
  --terminal-cmd: #8250df;
}
</style>
