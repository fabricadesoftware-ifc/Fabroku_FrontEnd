<template>
  <v-card class="mb-4">
    <v-card-title>Ações</v-card-title>

    <v-card-text>
      <!-- Cada botão mostra o andamento da própria ação (barra por dentro), no lugar do
           antigo card de progresso no topo da página. -->

      <!-- Iniciar / Parar (ou Cancelar deploy) -->
      <ProgressButton
        v-if="status === 'STOPPED' || status === 'STARTING'"
        block
        :busy="status === 'STARTING'"
        class="mb-2"
        color="success"
        :icon="icons.play"
        :label="status === 'STARTING' ? `Iniciando…${porcentagem}` : 'Iniciar'"
        :label-key="status"
        :loading="starting"
        :progress="taskProgress"
        @click="emit('start')"
      />

      <ProgressButton
        v-else
        block
        :busy="status === 'STOPPING'"
        class="mb-2"
        color="warning"
        :disabled="status === 'DELETING' || status === 'RESTARTING'"
        :icon="status === 'DEPLOYING' ? icons.circleX : icons.stop"
        :label="status === 'STOPPING' ? `Parando…${porcentagem}` : status === 'DEPLOYING' ? 'Cancelar deploy' : 'Parar'"
        :label-key="status"
        :loading="stopping"
        :progress="taskProgress"
        @click="emit('stop')"
      />

      <ProgressButton
        block
        :busy="status === 'RESTARTING'"
        class="mb-2"
        color="info"
        :disabled="status !== 'RUNNING' && status !== 'RESTARTING'"
        :icon="icons.restart"
        :label="status === 'RESTARTING' ? `Reiniciando…${porcentagem}` : 'Reiniciar'"
        :label-key="status === 'RESTARTING' ? 'busy' : 'idle'"
        :loading="restarting"
        :progress="taskProgress"
        @click="emit('restart')"
      />

      <!-- Redeploy: "Publicando… N%" com a barra enchendo e, no fim, "No ar" ou "Falhou". -->
      <ProgressButton
        block
        :busy="redeployFase === 'publicando'"
        class="mb-2 redeploy-btn"
        :class="`redeploy-btn--${redeployFase}`"
        :color="redeployCor"
        :disabled="isTransientAppStatus(status) && redeployFase !== 'publicando'"
        :icon="redeployIcone"
        :label="redeployTexto"
        :label-key="redeployFase"
        :loading="redeploying"
        :progress="progressoDeploy"
        @click="redeployFase === 'pronto' && emit('redeploy')"
      />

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

      <!-- Deletar -->
      <ProgressButton
        block
        :busy="status === 'DELETING'"
        color="error"
        :icon="icons.delete"
        :label="status === 'DELETING' ? `Excluindo…${porcentagem}` : 'Deletar App'"
        :label-key="status === 'DELETING' ? 'busy' : 'idle'"
        :progress="taskProgress"
        :variant="status === 'DELETING' ? 'flat' : 'outlined'"
        @click="confirmDelete = true"
      />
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
    /** Progresso da task em andamento (0–100), vindo do get_app_status. */
    taskProgress?: number | null
  }>()

  const emit = defineEmits<{
    start: []
    stop: []
    restart: []
    redeploy: []
    delete: []
    diagnose: []
  }>()

  // " 40%" quando há progresso conhecido; vazio quando não há.
  const porcentagem = computed(() => {
    const valor = props.status === 'DEPLOYING' ? progressoDeploy.value : props.taskProgress
    return valor == null ? '' : ` ${Math.round(valor)}%`
  })

  // No deploy, o maior entre os logs (etapas) e a task: os dois avançam em ritmos diferentes.
  const progressoDeploy = computed(() => {
    const valores = [props.deployProgress, props.taskProgress].filter((v): v is number => typeof v === 'number')
    return valores.length > 0 ? Math.max(...valores) : null
  })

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
    'publicando': `Publicando…${porcentagem.value}`,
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
/* A barra e a troca de rótulo ficam no ProgressButton; aqui só o fim do redeploy. */
.redeploy-btn--no-ar {
  animation: btn-pop 500ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.redeploy-btn--falhou {
  animation: btn-shake 450ms cubic-bezier(0.36, 0.07, 0.19, 0.97);
}

/* "Abrir App" depois do deploy: anel pulsando por alguns segundos. */
.open-app-btn--destaque {
  animation: open-ring 1600ms ease-out 3;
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
  .open-app-btn--destaque {
    animation: none;
  }
}
</style>
