<template>
  <v-card class="mb-4">
    <v-card-title class="d-flex justify-space-between align-center">
      <span>Variáveis de Ambiente</span>

      <div class="d-flex ga-2">
        <v-btn
          :prepend-icon="icons.fileImport"
          size="small"
          variant="tonal"
          @click="dialogImportEnv = true"
        >
          Importar .env
        </v-btn>

        <v-btn
          :disabled="!variables || Object.keys(variables).length === 0"
          :prepend-icon="icons.fileExport"
          size="small"
          variant="tonal"
          @click="handleExportEnv"
        >
          Exportar .env
        </v-btn>

        <v-btn
          color="primary"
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
      <v-table
        v-if="variables && Object.keys(variables).length > 0"
        density="compact"
      >
        <thead>
          <tr>
            <th>Chave</th>
            <th>Valor</th>
            <th width="112">Acoes</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="(value, key) in variables" :key="key">
            <td>
              <code>{{ key }}</code>
            </td>

            <td>
              <code>{{ showSecrets ? value : "••••••••" }}</code>
            </td>

            <td>
              <v-btn
                icon
                size="small"
                variant="text"
                @click="openEditDialog(String(key), String(value))"
              >
                <v-icon :icon="icons.edit" />
              </v-btn>

              <v-btn
                color="error"
                icon
                size="small"
                variant="text"
                @click="emit('remove', String(key))"
              >
                <v-icon :icon="icons.delete" />
              </v-btn>
            </td>
          </tr>
        </tbody>
      </v-table>

      <div v-else class="text-center py-4 text-grey">
        <v-icon class="mb-2" :icon="icons.variable" size="32" />
        <p>Nenhuma variável configurada</p>
      </div>

      <v-switch
        v-if="variables && Object.keys(variables).length > 0"
        v-model="showSecrets"
        class="mt-2"
        density="compact"
        hide-details
        label="Mostrar valores"
      />
    </v-card-text>
  </v-card>

  <!-- Dialog Adicionar Variáveis (suporta múltiplas) -->
  <v-dialog v-model="dialogEnvVar" max-width="600">
    <v-card>
      <v-card-title>Adicionar Variáveis de Ambiente</v-card-title>

      <v-card-text>
        <v-alert
          class="mb-4"
          density="compact"
          type="info"
          variant="tonal"
        >
          Cole o conteudo de um arquivo .env em qualquer campo para preencher varias variaveis automaticamente.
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
        <v-spacer />
        <v-btn variant="text" @click="dialogEnvVar = false">Cancelar</v-btn>

        <v-btn
          color="primary"
          :disabled="!hasValidEntries"
          :loading="saving"
          @click="handleAddMultiple"
        >
          Salvar {{ validCount > 1 ? `(${validCount})` : "" }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <!-- Dialog Editar Variavel -->
  <v-dialog v-model="dialogEditEnvVar" max-width="520">
    <v-card>
      <v-card-title>Editar Variavel de Ambiente</v-card-title>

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
        <v-spacer />
        <v-btn variant="text" @click="dialogEditEnvVar = false">Cancelar</v-btn>

        <v-btn
          color="primary"
          :disabled="!editingEnvVar.key.trim()"
          :loading="saving"
          @click="handleUpdateEnvVar"
        >
          Salvar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <!-- Dialog Importar .env -->
  <v-dialog v-model="dialogImportEnv" max-width="600">
    <v-card>
      <v-card-title>Importar Variáveis do .env</v-card-title>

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
        <v-spacer />
        <v-btn variant="text" @click="dialogImportEnv = false">Cancelar</v-btn>

        <v-btn
          color="primary"
          :disabled="!envFileContent"
          :loading="saving"
          @click="handleImportEnv"
        >
          Importar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
  import { computed, ref } from 'vue'
  import { icons } from '@/shared/icons'

  const props = defineProps<{
    variables?: Record<string, string>
    saving?: boolean
  }>()

  const emit = defineEmits<{
    'add': [envVar: { key: string, value: string }]
    'add-multiple': [envVars: Array<{ key: string, value: string }>]
    'update': [oldKey: string, envVar: { key: string, value: string }]
    'remove': [key: string]
  }>()

  const showSecrets = ref(false)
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

    if (entries.length === 1 && entries[0]) {
      emit('add', entries[0])
    } else {
      emit('add-multiple', entries)
    }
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

    emit('update', editingOriginalKey.value, {
      key,
      value: editingEnvVar.value.value,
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

    emit('add-multiple', parsed)
    dialogImportEnv.value = false
    envFileContent.value = ''
  }
</script>
