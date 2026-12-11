<template>
  <!-- Grade de cards fantasmas no formato dos cards reais, enquanto a lista carrega. -->
  <v-row aria-busy="true" aria-label="Carregando">
    <v-col
      v-for="i in count"
      :key="i"
      class="stagger-item"
      cols="12"
      :md="md"
      :style="{ '--i': i - 1 }"
    >
      <v-card class="h-100">
        <v-skeleton-loader :type="type" />
      </v-card>
    </v-col>
  </v-row>
</template>

<script setup lang="ts">
  withDefaults(defineProps<{
    /** Quantos cards fantasmas mostrar. */
    count?: number
    /** Largura de cada card no grid md (12 = linha inteira). */
    md?: number | string
    /** Ossos do v-skeleton-loader, no formato do card real. */
    type?: string
  }>(), {
    count: 3,
    md: 4,
    type: 'heading, subtitle, chip, button',
  })
</script>
