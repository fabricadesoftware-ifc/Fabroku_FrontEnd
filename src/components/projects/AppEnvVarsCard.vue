<template>
  <v-card class="mb-4">
    <v-card-title class="d-flex justify-space-between align-center flex-wrap ga-2">
      <span class="d-flex align-center">
        <v-icon class="mr-2" :icon="icons.variable" />
        Variáveis de Ambiente
      </span>

      <div class="d-flex ga-2">
        <v-btn
          :disabled="locked"
          :prepend-icon="icons.fileImport"
          size="small"
          variant="tonal"
          @click="abrirImportar"
        >
          Importar .env
        </v-btn>

        <v-btn
          :disabled="total === 0"
          :prepend-icon="icons.fileExport"
          size="small"
          variant="tonal"
          @click="handleExportEnv"
        >
          Exportar .env
        </v-btn>

        <v-btn
          color="primary"
          :disabled="locked"
          :prepend-icon="icons.add"
          size="small"
          variant="flat"
          @click="openAddDialog"
        >
          Adicionar
        </v-btn>
      </div>
    </v-card-title>

    <v-card-text>
      <!-- Enquanto o app reinicia o backend recusa alterações: avisa em vez de falhar. -->
      <v-expand-transition>
        <div v-if="locked" class="env-locked">
          <v-progress-circular indeterminate size="14" width="2" />
          <span>{{ textoBloqueio }}</span>
        </div>
      </v-expand-transition>

      <template v-if="linhas.length > 0">
        <div class="env-head">
          <span>Chave</span>
          <span>Valor</span>

          <v-btn
            :prepend-icon="mostrarTodos ? icons.eyeOff : icons.eye"
            size="x-small"
            variant="text"
            @click="alternarTodos"
          >
            {{ mostrarTodos ? 'Esconder valores' : 'Mostrar valores' }}
          </v-btn>
        </div>

        <TransitionGroup name="env-row">
          <div
            v-for="linha in linhas"
            :key="linha.key"
            class="env-row"
            :class="`env-row--${linha.estado}`"
          >
            <div class="env-row__key">
              <code>{{ linha.key }}</code>

              <span v-if="linha.estado !== 'igual'" class="env-tag" :class="`env-tag--${linha.estado}`">
                {{ ROTULO_ESTADO[linha.estado] }}
              </span>
            </div>

            <div class="env-row__value">
              <code :class="{ 'env-row__secret': !visivel(linha.key) }">
                {{ visivel(linha.key) ? (linha.value === '' ? '(vazio)' : linha.value) : '••••••••' }}
              </code>
            </div>

            <div v-if="linha.estado === 'removida'" class="env-row__actions">
              <v-btn
                :prepend-icon="icons.undo"
                size="small"
                variant="text"
                @click="restaurar(linha.key)"
              >
                Restaurar
              </v-btn>
            </div>

            <div v-else class="env-row__actions">
              <v-btn
                :aria-label="visivel(linha.key) ? 'Esconder valor' : 'Mostrar valor'"
                density="comfortable"
                :icon="visivel(linha.key) ? icons.eyeOff : icons.eye"
                size="small"
                variant="text"
                @click="alternar(linha.key)"
              />

              <v-btn
                aria-label="Copiar valor"
                density="comfortable"
                :icon="copiado === linha.key ? icons.check : icons.copy"
                size="small"
                variant="text"
                @click="copiar(linha.key, linha.value)"
              />

              <v-btn
                aria-label="Editar"
                density="comfortable"
                :disabled="locked"
                :icon="icons.edit"
                size="small"
                variant="text"
                @click="openEditDialog(linha.key, linha.value)"
              />

              <v-btn
                aria-label="Remover"
                color="error"
                density="comfortable"
                :disabled="locked"
                :icon="icons.delete"
                size="small"
                variant="text"
                @click="remover(linha.key)"
              />
            </div>
          </div>
        </TransitionGroup>
      </template>

      <div v-else class="text-center py-6 text-medium-emphasis">
        <v-icon class="mb-2" :icon="icons.variable" size="36" />
        <p class="mb-1">Nenhuma variável configurada</p>
        <p class="text-caption mb-0">Use "Adicionar" ou cole um arquivo .env em "Importar .env".</p>
      </div>

      <!-- Mudanças pendentes: só vão para o servidor no Aplicar, com um reinício só. -->
      <v-expand-transition>
        <div v-if="pendentes > 0" class="env-apply">
          <div class="env-apply__resumo">
            <strong>{{ pendentes === 1 ? '1 alteração' : `${pendentes} alterações` }} sem aplicar</strong>
            <span class="text-caption text-medium-emphasis">{{ resumo }} · aplicar reinicia o app</span>
          </div>

          <div class="d-flex ga-2">
            <v-btn
              :disabled="aplicando"
              :prepend-icon="icons.undo"
              size="small"
              variant="text"
              @click="descartar"
            >
              Descartar
            </v-btn>

            <ProgressButton
              :busy="aplicando"
              color="primary"
              :disabled="locked"
              :icon="icons.save"
              :label="aplicando ? 'Aplicando…' : 'Aplicar e reiniciar'"
              :label-key="aplicando ? 'busy' : 'idle'"
              size="small"
              @click="aplicar"
            />
          </div>
        </div>
      </v-expand-transition>

      <p v-if="pendentes === 0 && linhas.length > 0" class="text-caption text-medium-emphasis mt-3 mb-0">
        As alterações ficam pendentes até você clicar em "Aplicar".
      </p>
    </v-card-text>
  </v-card>

  <!-- Dialog Adicionar Variáveis (suporta múltiplas) -->
  <v-dialog v-model="dialogEnvVar" max-width="600">
    <v-card>
      <v-card-title>Adicionar variáveis de ambiente</v-card-title>

      <v-card-text>
        <v-alert
          class="mb-4"
          density="compact"
          type="info"
          variant="tonal"
        >
          Cole o conteúdo de um arquivo .env em qualquer campo para preencher várias variáveis de uma vez.
        </v-alert>

        <div
          v-for="(entry, index) in newEnvVars"
          :key="index"
          class="d-flex ga-3 align-center mb-3"
        >
          <v-text-field
            v-model="entry.key"
            :autofocus="index === 0"
            density="compact"
            hide-details
            label="Chave"
            placeholder="DATABASE_URL"
            variant="outlined"
            @paste="handleEnvPaste"
          />

          <v-text-field
            v-model="entry.value"
            density="compact"
            hide-details
            label="Valor"
            placeholder="postgres://..."
            variant="outlined"
            @paste="handleEnvPaste"
          />

          <v-btn
            v-if="newEnvVars.length > 1"
            color="error"
            icon
            size="small"
            variant="text"
            @click="newEnvVars.splice(index, 1)"
          >
            <v-icon :icon="icons.close" size="small" />
          </v-btn>
        </div>

        <v-btn
          class="mt-1"
          :prepend-icon="icons.add"
          size="small"
          variant="text"
          @click="newEnvVars.push({ key: '', value: '' })"
        >
          Mais uma variável
        </v-btn>
      </v-card-text>

      <v-card-actions>
        <span class="text-caption text-medium-emphasis ml-2">Fica pendente até você aplicar.</span>
        <v-spacer />
        <v-btn variant="text" @click="dialogEnvVar = false">Cancelar</v-btn>

        <v-btn
          color="primary"
          :disabled="!hasValidEntries"
          @click="handleAddMultiple"
        >
          Adicionar {{ validCount > 1 ? `(${validCount})` : "" }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <!-- Dialog Editar Variavel -->
  <v-dialog v-model="dialogEditEnvVar" max-width="520">
    <v-card>
      <v-card-title>Editar variável de ambiente</v-card-title>

      <v-card-text>
        <v-text-field
          v-model="editingEnvVar.key"
          autofocus
          class="mb-3"
          label="Chave"
          variant="outlined"
        />

        <v-text-field
          v-model="editingEnvVar.value"
          label="Valor"
          variant="outlined"
        />
      </v-card-text>

      <v-card-actions>
        <span class="text-caption text-medium-emphasis ml-2">Fica pendente até você aplicar.</span>
        <v-spacer />
        <v-btn variant="text" @click="dialogEditEnvVar = false">Cancelar</v-btn>

        <v-btn
          color="primary"
          :disabled="!editingEnvVar.key.trim()"
          @click="handleUpdateEnvVar"
        >
          OK
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <!-- Dialog Importar .env -->
  <v-dialog v-model="dialogImportEnv" max-width="600">
    <v-card>
      <v-card-title>Importar variáveis do .env</v-card-title>

      <v-card-text>
        <v-textarea
          v-model="envFileContent"
          autofocus
          hint="Cole o conteúdo do seu arquivo .env aqui"
          label="Conteúdo do .env"
          placeholder="DATABASE_URL=postgres://...
API_KEY=sk-...
PORT=3000"
          rows="10"
          variant="outlined"
        />

        <v-alert
          v-if="importError"
          class="mt-2"
          closable
          color="error"
          type="error"
          @click:close="importError = ''"
        >
          {{ importError }}
        </v-alert>
      </v-card-text>

      <v-card-actions>
        <span class="text-caption text-medium-emphasis ml-2">Fica pendente até você aplicar.</span>
        <v-spacer />
        <v-btn variant="text" @click="dialogImportEnv = false">Cancelar</v-btn>

        <v-btn
          color="primary"
          :disabled="!envFileContent"
          @click="handleImportEnv"
        >
          Importar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
  import ProgressButton from '@/components/ui/ProgressButton.vue'
  import { useToast } from '@/shared/composables/useToast'
  import { icons } from '@/shared/icons'

  type EnvVar = { key: string, value: string }
  /** A página chama com true quando salvou; só então o rascunho é limpo. */
  type Done = (ok: boolean) => void
  type Estado = 'igual' | 'nova' | 'alterada' | 'removida'

  const props = defineProps<{
    variables?: Record<string, string>
    saving?: boolean
    /** App em operação (reiniciando etc.): o backend recusa alterações. */
    locked?: boolean
    status?: string
  }>()

  const emit = defineEmits<{
    apply: [variables: Record<string, string>, done: Done]
  }>()

  const toast = useToast()
  const total = computed(() => Object.keys(props.variables ?? {}).length)

  // --- Rascunho: as mudanças ficam aqui até "Aplicar" ---
  const ROTULO_ESTADO: Record<Estado, string> = { igual: '', nova: 'nova', alterada: 'alterada', removida: 'removida' }
  const rascunho = ref<Record<string, string> | null>(null)
  const aplicando = ref(false)

  const original = computed(() => props.variables ?? {})
  const atual = computed(() => rascunho.value ?? original.value)

  function editar (mudar: (vars: Record<string, string>) => void) {
    const vars = { ...atual.value }
    mudar(vars)
    rascunho.value = vars
  }

  const linhas = computed(() => {
    const lista: Array<EnvVar & { estado: Estado }> = []
    for (const [key, value] of Object.entries(atual.value)) {
      let estado: Estado = 'igual'
      if (!(key in original.value)) estado = 'nova'
      else if (original.value[key] !== value) estado = 'alterada'
      lista.push({ key, value, estado })
    }
    for (const [key, value] of Object.entries(original.value)) {
      if (!(key in atual.value)) lista.push({ key, value, estado: 'removida' })
    }
    return lista
  })

  const contagem = computed(() => {
    const c = { nova: 0, alterada: 0, removida: 0 }
    for (const l of linhas.value) {
      if (l.estado !== 'igual') c[l.estado]++
    }
    return c
  })
  const pendentes = computed(() => contagem.value.nova + contagem.value.alterada + contagem.value.removida)
  const resumo = computed(() => {
    const partes: string[] = []
    const { nova, alterada, removida } = contagem.value
    if (nova) partes.push(nova === 1 ? '1 nova' : `${nova} novas`)
    if (alterada) partes.push(alterada === 1 ? '1 alterada' : `${alterada} alteradas`)
    if (removida) partes.push(removida === 1 ? '1 removida' : `${removida} removidas`)
    return partes.join(', ')
  })

  // Sem nada pendente, o rascunho volta a acompanhar o servidor.
  watch(pendentes, n => {
    if (n === 0) rascunho.value = null
  })

  function remover (key: string) {
    editar(vars => {
      delete vars[key]
    })
  }

  function restaurar (key: string) {
    editar(vars => {
      vars[key] = original.value[key] ?? ''
    })
  }

  function descartar () {
    rascunho.value = null
  }

  function aplicar () {
    if (!rascunho.value || aplicando.value) return
    aplicando.value = true
    emit('apply', { ...rascunho.value }, ok => {
      aplicando.value = false
      if (ok) rascunho.value = null
    })
  }

  // Sair da página com mudanças sem aplicar: o navegador pergunta antes.
  function avisarSaida (event: BeforeUnloadEvent) {
    if (pendentes.value > 0) event.preventDefault()
  }
  onMounted(() => window.addEventListener('beforeunload', avisarSaida))
  onBeforeUnmount(() => window.removeEventListener('beforeunload', avisarSaida))

  const textoBloqueio = computed(() => props.status === 'RESTARTING'
    ? 'Reiniciando o app para aplicar as variáveis. Dá para editar de novo quando terminar.'
    : 'O app está em operação. Dá para editar as variáveis quando terminar.')

  // --- Valores: mostrar por linha ou todos ---
  const mostrarTodos = ref(false)
  const visiveis = ref(new Set<string>())

  function visivel (key: string) {
    return mostrarTodos.value || visiveis.value.has(key)
  }

  function alternar (key: string) {
    const novo = new Set(visiveis.value)
    if (novo.has(key)) novo.delete(key)
    else novo.add(key)
    visiveis.value = novo
  }

  function alternarTodos () {
    mostrarTodos.value = !mostrarTodos.value
    visiveis.value = new Set()
  }

  const copiado = ref<string | null>(null)
  async function copiar (key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      copiado.value = key
      setTimeout(() => {
        if (copiado.value === key) copiado.value = null
      }, 1500)
    } catch {
      toast.error('Não foi possível copiar.')
    }
  }

  function abrirImportar () {
    importError.value = ''
    dialogImportEnv.value = true
  }
  const dialogEnvVar = ref(false)
  const dialogEditEnvVar = ref(false)
  const dialogImportEnv = ref(false)
  const newEnvVars = ref<Array<{ key: string, value: string }>>([
    { key: '', value: '' },
  ])
  const editingOriginalKey = ref('')
  const editingEnvVar = ref({ key: '', value: '' })
  const envFileContent = ref('')
  const importError = ref('')

  const validEntries = computed(() =>
    newEnvVars.value.filter(e => e.key.trim()),
  )

  const hasValidEntries = computed(() => validEntries.value.length > 0)
  const validCount = computed(() => validEntries.value.length)

  function openAddDialog () {
    newEnvVars.value = [{ key: '', value: '' }]
    dialogEnvVar.value = true
  }

  function handleAddMultiple () {
    const entries = validEntries.value.map(e => ({
      key: e.key.trim(),
      value: e.value,
    }))
    if (entries.length === 0) return

    editar(vars => {
      for (const e of entries) vars[e.key] = e.value
    })
    dialogEnvVar.value = false
    newEnvVars.value = [{ key: '', value: '' }]
  }

  function openEditDialog (key: string, value: string) {
    editingOriginalKey.value = key
    editingEnvVar.value = { key, value }
    dialogEditEnvVar.value = true
  }

  function handleUpdateEnvVar () {
    const key = editingEnvVar.value.key.trim()
    if (!key) return

    const antiga = editingOriginalKey.value
    editar(vars => {
      if (antiga !== key) delete vars[antiga]
      vars[key] = editingEnvVar.value.value
    })
    dialogEditEnvVar.value = false
  }

  function handleEnvPaste (event: ClipboardEvent) {
    const content = event.clipboardData?.getData('text') ?? ''
    const parsed = parseEnvContent(content)
    if (parsed.length === 0) return

    event.preventDefault()
    const currentEntries = validEntries.value.map(e => ({
      key: e.key.trim(),
      value: e.value,
    }))

    newEnvVars.value = currentEntries.length > 0
      ? [...currentEntries, ...parsed]
      : parsed
  }

  function parseEnvContent (
    content: string,
  ): Array<{ key: string, value: string }> {
    const results: Array<{ key: string, value: string }> = []
    const lines = content.split('\n')

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue

      const equalIndex = trimmed.indexOf('=')
      if (equalIndex === -1) continue

      const rawKey = trimmed.slice(0, equalIndex).trim()
      const key = rawKey.startsWith('export ')
        ? rawKey.slice('export '.length).trim()
        : rawKey
      let value = trimmed.slice(equalIndex + 1).trim()

      if (
        (value.startsWith('\'') && value.endsWith('\''))
        || (value.startsWith('"') && value.endsWith('"'))
      ) {
        value = value.slice(1, -1)
      }

      if (key) {
        results.push({ key, value })
      }
    }
    return results
  }

  function formatEnvValue (value: string): string {
    if (value === '') return '""'
    if (!/[\s#"'\\]/.test(value)) return value
    const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, String.raw`\"`)
    return `"${escaped}"`
  }

  function serializeEnvContent (vars: Record<string, string>): string {
    return Object.entries(vars)
      .map(([key, value]) => `${key}=${formatEnvValue(value)}`)
      .join('\n')
  }

  function handleExportEnv () {
    if (!props.variables || Object.keys(props.variables).length === 0) return

    const content = serializeEnvContent(props.variables)
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = '.env'
    document.body.append(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  function handleImportEnv () {
    importError.value = ''
    if (!envFileContent.value.trim()) {
      importError.value = 'Por favor, cole o conteúdo do arquivo .env'
      return
    }

    const parsed = parseEnvContent(envFileContent.value)

    if (parsed.length === 0) {
      importError.value
        = 'Nenhuma variável válida encontrada no formato KEY=VALUE'
      return
    }

    editar(vars => {
      for (const e of parsed) vars[e.key] = e.value
    })
    dialogImportEnv.value = false
    envFileContent.value = ''
  }
</script>

<style scoped>
.env-locked {
  align-items: center;
  background: rgba(var(--v-theme-info), 0.1);
  border-radius: 8px;
  color: rgb(var(--v-theme-info));
  display: flex;
  font-size: 13px;
  gap: 10px;
  margin-bottom: 12px;
  padding: 8px 12px;
}

.env-head,
.env-row {
  align-items: center;
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(140px, 0.9fr) minmax(0, 1.3fr) auto;
}

.env-head {
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  color: rgba(var(--v-theme-on-surface), 0.6);
  font-size: 12px;
  font-weight: 600;
  padding: 0 0 6px;
}

.env-head > :last-child {
  justify-self: end;
}

.env-row {
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  min-height: 48px;
  padding: 4px 0;
  transition: background-color 200ms;
}

.env-row:hover {
  background: rgba(var(--v-theme-on-surface), 0.03);
}

.env-row--nova,
.env-row--alterada {
  background: rgba(var(--v-theme-primary), 0.06);
  box-shadow: inset 3px 0 0 rgb(var(--v-theme-primary));
}

.env-row--removida {
  background: rgba(var(--v-theme-error), 0.06);
  box-shadow: inset 3px 0 0 rgb(var(--v-theme-error));
}

.env-row--removida .env-row__key code,
.env-row--removida .env-row__value code {
  opacity: 0.55;
  text-decoration: line-through;
}

.env-row--nova .env-row__key,
.env-row--alterada .env-row__key,
.env-row--removida .env-row__key {
  padding-left: 10px;
}

.env-tag {
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
  margin-left: 8px;
  padding: 1px 6px;
}

.env-tag--nova,
.env-tag--alterada {
  background: rgba(var(--v-theme-primary), 0.16);
  color: rgb(var(--v-theme-primary));
}

.env-tag--removida {
  background: rgba(var(--v-theme-error), 0.16);
  color: rgb(var(--v-theme-error));
}

.env-apply {
  align-items: center;
  background: rgba(var(--v-theme-primary), 0.08);
  border: 1px solid rgba(var(--v-theme-primary), 0.3);
  border-radius: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: space-between;
  margin-top: 14px;
  padding: 10px 12px;
}

.env-apply__resumo {
  display: flex;
  flex-direction: column;
}

.env-row-enter-active,
.env-row-leave-active {
  transition: opacity 200ms, transform 200ms;
}

.env-row-enter-from,
.env-row-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.env-row__key {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.env-row__value {
  min-width: 0;
}

.env-row__value code {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.env-row__secret {
  color: rgba(var(--v-theme-on-surface), 0.5);
  letter-spacing: 2px;
}

.env-row__actions {
  align-items: center;
  display: flex;
  gap: 2px;
  justify-content: flex-end;
}

.env-row code,
.env-head code {
  background: none;
  padding: 0;
}
</style>
