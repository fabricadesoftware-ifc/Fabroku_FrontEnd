<template>
  <v-card class="mb-4">
    <v-card-title class="d-flex justify-space-between align-center flex-wrap ga-2">
      <span class="d-flex align-center">
        <v-icon class="mr-2" :icon="icons.layers" />
        Processos
      </span>

      <div class="d-flex align-center ga-3">
        <span v-if="ultimaSincronizacao" class="text-caption text-medium-emphasis">
          Sincronizado {{ ultimaSincronizacao }}
        </span>

        <v-btn
          :disabled="loading || saving"
          :loading="loading"
          :prepend-icon="icons.restart"
          size="small"
          variant="tonal"
          @click="emit('refresh')"
        >
          Atualizar do Dokku
        </v-btn>
      </div>
    </v-card-title>

    <v-card-text>
      <v-alert
        v-if="error"
        class="mb-4"
        density="compact"
        type="error"
        variant="tonal"
      >
        {{ error }}
      </v-alert>

      <v-alert
        v-if="hasStoppedWorker && !locked"
        class="mb-4"
        color="warning"
        density="compact"
        :icon="icons.circleAlert"
        variant="tonal"
      >
        O worker existe, mas não está rodando. Use o <strong>+</strong> para subir uma instância.
      </v-alert>

      <template v-if="loading && managedProcesses.length === 0">
        <v-skeleton-loader class="bg-transparent" type="list-item-two-line@2" />
      </template>

      <div v-else-if="managedProcesses.length === 0" class="text-center py-6 text-medium-emphasis">
        <v-icon class="mb-2" :icon="icons.layers" size="40" />
        <p class="mb-1">Nenhum processo gerenciável detectado.</p>

        <p class="text-caption">
          Faça um deploy com <code>Procfile</code> contendo processos como
          <code>web</code> ou <code>worker</code>.
        </p>
      </div>

      <template v-else>
        <div
          v-for="(process, i) in managedProcesses"
          :key="process.process_name"
          class="process-row stagger-item"
          :style="{ '--i': i }"
        >
          <!-- Quem é o processo -->
          <div class="process-row__info">
            <div class="process-row__icon" :class="`process-row__icon--${tipo(process.process_name)}`">
              <v-icon :icon="process.process_name === 'web' ? icons.globe : icons.cpu" size="20" />
            </div>

            <div style="min-width: 0;">
              <div class="font-weight-bold">{{ process.process_name }}</div>
              <div class="text-caption text-medium-emphasis">{{ descricao(process.process_name) }}</div>
            </div>
          </div>

          <!-- Vagas: uma por instância possível -->
          <div
            :aria-label="`${process.current_quantity} rodando de ${maxInstances}`"
            class="process-row__slots"
            role="img"
          >
            <span
              v-for="n in maxInstances"
              :key="n"
              class="slot"
              :class="`slot--${estadoVaga(process, n - 1)}`"
            />
          </div>

          <!-- Quantidade desejada -->
          <div class="process-row__stepper">
            <v-btn
              aria-label="Diminuir"
              density="comfortable"
              :disabled="locked || saving || valor(process) <= minimo(process)"
              :icon="icons.minus"
              size="small"
              variant="tonal"
              @click="ajustar(process, -1)"
            />

            <div class="process-row__count">
              <Transition mode="out-in" name="count">
                <span :key="valor(process)" class="text-h6 font-weight-bold">{{ valor(process) }}</span>
              </Transition>

              <span class="text-caption text-medium-emphasis">
                {{ process.current_quantity === valor(process) ? 'rodando' : `${process.current_quantity} rodando` }}
              </span>
            </div>

            <v-btn
              aria-label="Aumentar"
              density="comfortable"
              :disabled="locked || saving || valor(process) >= maxInstances"
              :icon="icons.add"
              size="small"
              variant="tonal"
              @click="ajustar(process, 1)"
            />
          </div>
        </div>

        <!-- Rodapé: aviso de bloqueio, ou resumo + aplicar quando há mudança -->
        <p v-if="locked" class="text-caption text-medium-emphasis mt-3 mb-0">
          A escala fica bloqueada enquanto o app está em operação.
        </p>

        <v-expand-transition>
          <div v-if="hasChanges && !locked" class="process-footer">
            <span class="text-body-2">
              <span v-for="(m, i) in mudancas" :key="m.nome">
                <span v-if="i > 0">, </span>
                <strong>{{ m.nome }}</strong> {{ m.de }} → {{ m.para }}
              </span>
            </span>

            <div class="d-flex ga-2">
              <v-btn
                :disabled="saving"
                :prepend-icon="icons.undo"
                size="small"
                variant="text"
                @click="desfazer"
              >
                Desfazer
              </v-btn>

              <ProgressButton
                :busy="saving"
                color="primary"
                :icon="icons.save"
                :label="saving ? 'Aplicando…' : 'Aplicar escala'"
                :label-key="saving ? 'busy' : 'idle'"
                size="small"
                @click="emitApply"
              />
            </div>
          </div>
        </v-expand-transition>
      </template>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
  import type { AppProcessScale } from '@/modules/applications/domain/models'
  import { computed, ref, watch } from 'vue'

  import { icons } from '@/shared/icons'

  const props = withDefaults(defineProps<{
    processes: AppProcessScale[]
    loading?: boolean
    saving?: boolean
    locked?: boolean
    error?: string
    maxInstances?: number
  }>(), {
    error: '',
    maxInstances: 5,
  })

  const emit = defineEmits<{
    refresh: []
    apply: [processes: Record<string, number>]
  }>()

  const draft = ref<Record<string, number>>({})

  const managedProcesses = computed(() =>
    props.processes.filter(process => process.process_name !== 'release'),
  )

  const hasStoppedWorker = computed(() =>
    managedProcesses.value.some(process =>
      process.process_name === 'worker' && process.current_quantity === 0,
    ),
  )

  const mudancas = computed(() =>
    managedProcesses.value
      .filter(process => valor(process) !== process.desired_quantity)
      .map(process => ({ nome: process.process_name, de: process.desired_quantity, para: valor(process) })),
  )

  const hasChanges = computed(() => mudancas.value.length > 0)

  // A sincronização mais recente entre os processos, em texto relativo ("há 5 min").
  const ultimaSincronizacao = computed(() => {
    const datas = managedProcesses.value
      .map(process => process.last_synced_at ? new Date(process.last_synced_at).getTime() : 0)
      .filter(Boolean)
    if (datas.length === 0) return ''
    const minutos = Math.round((Date.now() - Math.max(...datas)) / 60_000)
    if (minutos < 1) return 'agora'
    if (minutos < 60) return `há ${minutos} min`
    const horas = Math.round(minutos / 60)
    return horas < 24 ? `há ${horas} h` : `há ${Math.round(horas / 24)} d`
  })

  watch(
    () => props.processes,
    processes => {
      draft.value = Object.fromEntries(
        processes
          .filter(process => process.process_name !== 'release')
          .map(process => [process.process_name, process.desired_quantity]),
      )
    },
    { immediate: true },
  )

  function minimo (process: AppProcessScale) {
    return process.process_name === 'web' ? 1 : 0
  }

  function valor (process: AppProcessScale) {
    const bruto = Number(draft.value[process.process_name])
    return Number.isFinite(bruto) ? bruto : process.desired_quantity
  }

  function ajustar (process: AppProcessScale, delta: number) {
    const novo = Math.min(props.maxInstances, Math.max(minimo(process), valor(process) + delta))
    draft.value = { ...draft.value, [process.process_name]: novo }
  }

  function desfazer () {
    draft.value = Object.fromEntries(
      managedProcesses.value.map(process => [process.process_name, process.desired_quantity]),
    )
  }

  /**
   * Cada vaga: rodando (cheia), sobe (vai ligar ao aplicar), desce (vai desligar) ou vazia.
   */
  function estadoVaga (process: AppProcessScale, indice: number) {
    const rodando = indice < process.current_quantity
    const desejada = indice < valor(process)
    if (rodando && desejada) return 'on'
    if (desejada) return 'sobe'
    if (rodando) return 'desce'
    return 'vazia'
  }

  function tipo (nome: string) {
    return nome === 'web' ? 'web' : 'worker'
  }

  function descricao (nome: string) {
    if (nome === 'web') return 'Recebe as requisições HTTP'
    if (nome === 'worker') return 'Tarefas em segundo plano'
    return 'Processo do Procfile'
  }

  function emitApply () {
    emit('apply', Object.fromEntries(
      managedProcesses.value.map(process => [process.process_name, valor(process)]),
    ))
  }
</script>

<style scoped>
.process-row {
  align-items: center;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr) auto auto;
  padding: 14px 0;
}

.process-row:last-of-type {
  border-bottom: 0;
}

.process-row__info {
  align-items: center;
  display: flex;
  gap: 12px;
  min-width: 0;
}

.process-row__icon {
  align-items: center;
  border-radius: 10px;
  display: flex;
  flex-shrink: 0;
  height: 38px;
  justify-content: center;
  width: 38px;
}

.process-row__icon--web {
  background: rgba(var(--v-theme-primary), 0.14);
  color: rgb(var(--v-theme-primary));
}

.process-row__icon--worker {
  background: rgba(0, 150, 136, 0.16);
  color: #26a69a;
}

/* Vagas de instância */
.process-row__slots {
  display: flex;
  gap: 5px;
}

.slot {
  border-radius: 4px;
  height: 18px;
  transition: background-color 250ms, border-color 250ms, opacity 250ms;
  width: 10px;
}

.slot--on {
  background: rgb(var(--v-theme-success));
}

.slot--sobe {
  animation: slot-pulse 1200ms ease-in-out infinite;
  border: 1.5px dashed rgb(var(--v-theme-success));
}

.slot--desce {
  background: rgba(var(--v-theme-error), 0.45);
}

.slot--vazia {
  background: rgba(var(--v-theme-on-surface), 0.1);
}

/* − N + */
.process-row__stepper {
  align-items: center;
  display: flex;
  gap: 8px;
}

.process-row__count {
  align-items: center;
  display: flex;
  flex-direction: column;
  line-height: 1.1;
  min-width: 64px;
}

.count-enter-active,
.count-leave-active {
  transition: opacity 120ms, transform 120ms;
}

.count-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.count-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* Barra de aplicar: só aparece com mudança pendente. */
.process-footer {
  align-items: center;
  background: rgba(var(--v-theme-primary), 0.08);
  border-radius: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: space-between;
  margin-top: 12px;
  padding: 10px 12px;
}

@keyframes slot-pulse {
  50% {
    opacity: 0.4;
  }
}

@media (max-width: 600px) {
  .process-row {
    grid-template-columns: 1fr auto;
  }

  .process-row__slots {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .slot--sobe {
    animation: none;
  }
}
</style>
