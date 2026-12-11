<template>
  <v-card class="mb-4">
    <v-card-title>Ações</v-card-title>

    <v-card-text>
      <!-- Alerta quando está deletando -->
      <v-alert
        v-if="status === 'DELETING'"
        class="mb-4"
        color="pink"
        icon="mdi-delete-clock"
        type="warning"
        variant="tonal"
      >
        Este app está sendo deletado...
      </v-alert>

      <!-- Botão Iniciar/Parar -->
      <v-btn
        v-if="status === 'STOPPED'"
        block
        class="mb-2"
        color="success"
        :loading="starting"
        :prepend-icon="icons.play"
        @click="emit('start')"
      >
        Iniciar
      </v-btn>

      <v-btn
        v-else
        block
        class="mb-2"
        color="warning"
        :disabled="status === 'DELETING' || status === 'STARTING' || status === 'STOPPING' || status === 'RESTARTING'"
        :loading="stopping"
        :prepend-icon="status === 'DEPLOYING' ? icons.circleX : icons.stop"
        @click="emit('stop')"
      >
        {{ status === 'DEPLOYING' ? 'Cancelar deploy' : 'Parar' }}
      </v-btn>

      <v-btn
        block
        class="mb-2"
        color="info"
        :disabled="status !== 'RUNNING'"
        :loading="restarting"
        :prepend-icon="icons.restart"
        @click="emit('restart')"
      >
        Reiniciar
      </v-btn>

      <!-- Redeploy: vira "Publicando… N%" com a barra enchendo e, no fim, "No ar" ou "Falhou". -->
      <v-btn
        block
        class="mb-2 redeploy-btn"
        :class="`redeploy-btn--${redeployFase}`"
        :color="redeployCor"
        :disabled="isTransientAppStatus(status) && redeployFase !== 'publicando'"
        :loading="redeploying"
        @click="redeployFase === 'pronto' && emit('redeploy')"
      >
        <span
          v-if="redeployFase === 'publicando'"
          aria-hidden="true"
          class="redeploy-btn__fill"
          :style="{ width: `${Math.max(deployProgress ?? 0, 4)}%` }"
        />

        <Transition mode="out-in" name="redeploy-label">
          <span :key="redeployFase" class="redeploy-btn__label">
            <v-icon :icon="redeployIcone" size="18" start />
            {{ redeployTexto }}
          </span>
        </Transition>
      </v-btn>

      <!-- Botão Diagnosticar (só quando há erro) -->
      <v-btn
        v-if="status === 'ERROR' || status === 'FAILED'"
        block
        class="mb-2"
        color="warning"
        :prepend-icon="icons.lifebuoy"
        variant="tonal"
        @click="emit('diagnose')"
      >
        Diagnosticar problema
      </v-btn>

      <v-divider class="my-3" />

      <!-- Botão Deletar -->
      <v-btn
        block
        color="error"
        :disabled="status === 'DELETING'"
        :prepend-icon="icons.delete"
        variant="outlined"
        @click="confirmDelete = true"
      >
        Deletar App
      </v-btn>
    </v-card-text>
  </v-card>

  <!-- Acesso Rápido -->
  <v-card v-if="domain">
    <v-card-title>Acesso Rápido</v-card-title>

    <v-card-text>
      <p v-if="destacarAbrir" class="text-caption text-success mb-2">
        Deploy concluído: o app já está no ar.
      </p>

      <v-btn
        block
        :class="{ 'open-app-btn--destaque': destacarAbrir }"
        color="primary"
        :href="getAppUrl(domain)"
        :prepend-icon="icons.openExternal"
        target="_blank"
        variant="flat"
      >
        Abrir App
      </v-btn>
    </v-card-text>
  </v-card>

  <!-- Dialog Confirmar Exclusão -->
  <v-dialog v-model="confirmDelete" max-width="400" persistent>
    <v-card>
      <v-card-title class="text-error">
        <v-icon class="mr-2" :icon="icons.triangleAlert" />
        Confirmar Exclusão
      </v-card-title>

      <v-card-text>
        <p class="mb-3">
          Para deletar o app <strong>{{ appName }}</strong>, digite o nome abaixo:
        </p>

        <v-text-field
          v-model="deleteConfirmName"
          density="compact"
          hide-details
          placeholder="Nome do app"
          variant="outlined"
          @keyup.enter="canConfirmDelete && handleDelete()"
        />

        <p class="text-error text-caption mt-2">
          Esta ação não pode ser desfeita.
        </p>
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="closeDeleteDialog">Cancelar</v-btn>

        <v-btn
          color="error"
          :disabled="!canConfirmDelete"
          :loading="deleting"
          @click="handleDelete"
        >
          Deletar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
  import { computed, onUnmounted, ref, watch } from 'vue'
  import { isTransientAppStatus } from '@/modules/applications/domain/models'
  import { useDeployCelebration } from '@/shared/composables/useDeployCelebration'
  import { icons } from '@/shared/icons'

  const props = defineProps<{
    status?: string
    domain?: string | null
    appName?: string
    starting?: boolean
    stopping?: boolean
    restarting?: boolean
    deleting?: boolean
    redeploying?: boolean
    /** Progresso do deploy em andamento (0–100), tirado dos logs da task. */
    deployProgress?: number
  }>()

  const emit = defineEmits<{
    start: []
    stop: []
    restart: []
    redeploy: []
    delete: []
    diagnose: []
  }>()

  // --- Botão de Redeploy com estados ---
  const { atual: celebracao } = useDeployCelebration()

  const redeployFase = computed(() => {
    if (celebracao.value?.tipo === 'success') return 'no-ar'
    if (celebracao.value?.tipo === 'error') return 'falhou'
    if (props.status === 'DEPLOYING') return 'publicando'
    return 'pronto'
  })

  const redeployTexto = computed(() => ({
    'pronto': 'Redeploy',
    'publicando': `Publicando… ${props.deployProgress ?? 0}%`,
    'no-ar': 'No ar',
    'falhou': 'Deploy falhou',
  })[redeployFase.value])

  const redeployIcone = computed(() => ({
    'pronto': icons.cloudUpload,
    'publicando': icons.deploy,
    'no-ar': icons.circleCheck,
    'falhou': icons.circleX,
  })[redeployFase.value])

  const redeployCor = computed(() => ({
    'pronto': 'deep-purple',
    'publicando': 'deep-purple',
    'no-ar': 'success',
    'falhou': 'error',
  })[redeployFase.value])

  // "Abrir App" fica em destaque por alguns segundos depois de um deploy concluído.
  const destacarAbrir = ref(false)
  let destaqueTimer: ReturnType<typeof setTimeout> | undefined
  watch(celebracao, atual => {
    if (atual?.tipo !== 'success') return
    destacarAbrir.value = true
    clearTimeout(destaqueTimer)
    destaqueTimer = setTimeout(() => {
      destacarAbrir.value = false
    }, 8000)
  })
  onUnmounted(() => clearTimeout(destaqueTimer))

  const confirmDelete = ref(false)
  const deleteConfirmName = ref('')

  const canConfirmDelete = computed(() => {
    return props.appName
      ? deleteConfirmName.value.trim() === props.appName
      : false
  })

  function closeDeleteDialog () {
    confirmDelete.value = false
    deleteConfirmName.value = ''
  }

  watch(confirmDelete, open => {
    if (open) deleteConfirmName.value = ''
  })

  function handleDelete () {
    if (!canConfirmDelete.value) return
    emit('delete')
    closeDeleteDialog()
  }

  function getAppUrl (domain?: string | null): string {
    if (!domain) return ''
    if (domain.startsWith('http://') || domain.startsWith('https://'))
      return domain
    return `https://${domain}`
  }
</script>

<style scoped>
/* Botão de Redeploy: barra de progresso por dentro e troca de rótulo animada. */
.redeploy-btn {
  overflow: hidden;
  transition: background-color 300ms;
}

.redeploy-btn__fill {
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.28));
  inset: 0 auto 0 0;
  position: absolute;
  transition: width 600ms cubic-bezier(0.22, 0.8, 0.24, 1);
}

/* Brilho que corre dentro da barra enquanto publica. */
.redeploy-btn__fill::after {
  animation: fill-shine 1400ms linear infinite;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.35), transparent);
  content: '';
  inset: 0;
  position: absolute;
  transform: translateX(-100%);
}

.redeploy-btn__label {
  align-items: center;
  display: inline-flex;
  position: relative;
}

.redeploy-btn--no-ar {
  animation: btn-pop 500ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.redeploy-btn--falhou {
  animation: btn-shake 450ms cubic-bezier(0.36, 0.07, 0.19, 0.97);
}

.redeploy-label-enter-active,
.redeploy-label-leave-active {
  transition: opacity 180ms, transform 180ms;
}

.redeploy-label-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.redeploy-label-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* "Abrir App" depois do deploy: anel pulsando por alguns segundos. */
.open-app-btn--destaque {
  animation: open-ring 1600ms ease-out 3;
}

@keyframes fill-shine {
  to {
    transform: translateX(100%);
  }
}

@keyframes btn-pop {
  50% {
    transform: scale(1.04);
  }
}

@keyframes btn-shake {
  20%,
  60% {
    transform: translateX(-5px);
  }

  40%,
  80% {
    transform: translateX(5px);
  }
}

@keyframes open-ring {
  0% {
    box-shadow: 0 0 0 0 rgba(var(--v-theme-primary), 0.5);
  }

  100% {
    box-shadow: 0 0 0 14px rgba(var(--v-theme-primary), 0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .redeploy-btn--no-ar,
  .redeploy-btn--falhou,
  .redeploy-btn__fill::after,
  .open-app-btn--destaque {
    animation: none;
  }
}
</style>
