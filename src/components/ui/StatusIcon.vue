<template>
  <!-- A :key recria o ícone quando o status muda, e o novo entra com o "pop" (motion.scss). -->
  <v-icon
    :key="chave"
    class="status-icon"
    :class="{ 'status-icon--pulse': isStatusInProgress(status) }"
    :color="getStatusColor(status)"
    :icon="getStatusIcon(status)"
    :size="size"
  />
</template>

<script setup lang="ts">
  import { computed } from 'vue'
  import { getStatusColor, getStatusIcon, isStatusInProgress } from '@/utils/status'

  const props = defineProps<{
    status?: string
    size?: string | number
  }>()

  const chave = computed(() => (props.status || 'STOPPED').toUpperCase())
</script>
