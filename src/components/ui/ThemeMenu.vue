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
          <v-icon :icon="icons.check" size="18" />
        </template>
      </v-list-item>
    </v-list>
  </v-menu>
</template>

<script setup lang="ts">
  import type { ThemeMode } from '@/composables/useThemeMode'
  import type { AppIcon } from '@/shared/icons'
  import { computed } from 'vue'
  import { useThemeMode } from '@/composables/useThemeMode'
  import { icons } from '@/shared/icons'

  const { mode } = useThemeMode()

  const opcoes: { value: ThemeMode, icon: AppIcon, label: string }[] = [
    { value: 'light', icon: icons.sun, label: 'Claro' },
    { value: 'dark', icon: icons.moon, label: 'Escuro' },
    { value: 'system', icon: icons.monitor, label: 'Seguir o sistema' },
  ]

  // O botão mostra o ícone da escolha atual, como no GitHub e na Vercel.
  const atual = computed(() => opcoes.find(o => o.value === mode.value) ?? opcoes[1]!)
</script>
