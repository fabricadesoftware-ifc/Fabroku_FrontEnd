<template>
  <v-menu location="bottom end" offset="6">
    <template #activator="{ props: menuProps }">
      <v-btn
        v-bind="menuProps"
        :aria-label="`Preferências (tema: ${atual.label})`"
        density="comfortable"
        :icon="atual.icon"
        size="small"
        variant="text"
      />
    </template>

    <v-list density="compact" min-width="220" nav rounded="lg">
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

      <v-divider class="my-1" />
      <v-list-subheader>Deploy</v-list-subheader>

      <v-list-item
        :prepend-icon="somAoConcluir ? icons.soundOn : icons.soundOff"
        rounded="lg"
        title="Som ao concluir"
        @click="somAoConcluir = !somAoConcluir"
      >
        <template #append>
          <v-switch
            color="primary"
            density="compact"
            hide-details
            inset
            :model-value="somAoConcluir"
            tabindex="-1"
            @click.stop="somAoConcluir = !somAoConcluir"
          />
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
  import { useCelebrationPrefs } from '@/shared/composables/useCelebrationPrefs'
  import { icons } from '@/shared/icons'

  const { mode } = useThemeMode()
  const { somAoConcluir } = useCelebrationPrefs()

  const opcoes: { value: ThemeMode, icon: AppIcon, label: string }[] = [
    { value: 'light', icon: icons.sun, label: 'Claro' },
    { value: 'dark', icon: icons.moon, label: 'Escuro' },
    { value: 'system', icon: icons.monitor, label: 'Seguir o sistema' },
  ]

  // O botão mostra o ícone da escolha atual, como no GitHub e na Vercel.
  const atual = computed(() => opcoes.find(o => o.value === mode.value) ?? opcoes[1]!)
</script>
