<template>
  <v-menu location="bottom end" offset="6">
    <template #activator="{ props: menuProps }">
      <v-btn
        v-bind="menuProps"
        :aria-label="`Tema: ${atual.label}`"
        density="comfortable"
        :icon="atual.icon"
        size="small"
        variant="text"
      />
    </template>

    <v-list density="compact" min-width="200" nav rounded="lg">
      <v-list-subheader>Tema</v-list-subheader>

      <v-list-item
        v-for="opcao in opcoes"
        :key="opcao.value"
        :active="mode === opcao.value"
        color="primary"
        :prepend-icon="opcao.icon"
        rounded="lg"
        :title="opcao.label"
        @click="mode = opcao.value"
      >
        <template v-if="mode === opcao.value" #append>
          <v-icon icon="mdi-check" size="18" />
        </template>
      </v-list-item>
    </v-list>
  </v-menu>
</template>

<script setup lang="ts">
  import type { ThemeMode } from '@/composables/useThemeMode'
  import { computed } from 'vue'
  import { useThemeMode } from '@/composables/useThemeMode'

  const { mode } = useThemeMode()

  const opcoes: { value: ThemeMode, icon: string, label: string }[] = [
    { value: 'light', icon: 'mdi-white-balance-sunny', label: 'Claro' },
    { value: 'dark', icon: 'mdi-weather-night', label: 'Escuro' },
    { value: 'system', icon: 'mdi-monitor', label: 'Seguir o sistema' },
  ]

  // O botão mostra o ícone da escolha atual, como no GitHub e na Vercel.
  const atual = computed(() => opcoes.find(o => o.value === mode.value) ?? opcoes[1]!)
</script>
