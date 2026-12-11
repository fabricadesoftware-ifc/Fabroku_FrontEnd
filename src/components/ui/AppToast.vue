<template>
  <!-- Um aviso por vez; ao fechar, o próximo da fila entra. A :key reinicia o tempo. -->
  <v-snackbar
    :key="atual?.id"
    :color="atual ? CORES[atual.tipo] : undefined"
    location="bottom right"
    :model-value="Boolean(atual)"
    :timeout="atual?.tipo === 'error' ? 6000 : 3000"
    @update:model-value="aberto => { if (!aberto) proximo() }"
  >
    <div class="d-flex align-center ga-2">
      <v-icon v-if="atual" :icon="ICONES[atual.tipo]" size="20" />
      <span>{{ atual?.texto }}</span>
    </div>
  </v-snackbar>
</template>

<script setup lang="ts">
  import type { ToastTipo } from '@/shared/composables/useToast'
  import type { AppIcon } from '@/shared/icons'
  import { computed } from 'vue'
  import { useToast } from '@/shared/composables/useToast'
  import { icons } from '@/shared/icons'

  const CORES: Record<ToastTipo, string> = { success: 'success', error: 'error', info: 'primary' }
  const ICONES: Record<ToastTipo, AppIcon> = { success: icons.circleCheck, error: icons.circleAlert, info: icons.info }

  const { fila, proximo } = useToast()
  const atual = computed(() => fila.value[0])
</script>
