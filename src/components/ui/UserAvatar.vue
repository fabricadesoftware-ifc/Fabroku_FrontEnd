<template>
  <v-avatar
    class="user-avatar"
    :color="src ? undefined : color"
    :size="size"
    :start="start"
  >
    <v-img
      v-if="src"
      :alt="alt"
      cover
      :src="src"
    >
      <template #placeholder>
        <div class="user-avatar__fallback">
          <v-icon :icon="fallbackIcon" :size="fallbackIconSize" />
        </div>
      </template>

      <template #error>
        <div class="user-avatar__fallback">
          <v-icon :icon="fallbackIcon" :size="fallbackIconSize" />
        </div>
      </template>
    </v-img>

    <div v-else class="user-avatar__fallback">
      <v-icon :icon="fallbackIcon" :size="fallbackIconSize" />
    </div>
  </v-avatar>
</template>

<script setup lang="ts">
  import type { AppIcon } from '@/shared/icons'
  import { computed } from 'vue'
  import { icons } from '@/shared/icons'

  const props = withDefaults(defineProps<{
    src?: string | null
    alt?: string
    size?: string | number
    start?: boolean
    /** Cor do avatar sem foto. Sem cor, usa o fundo neutro do tema. */
    color?: string
    /**
     * Padrão: icons.user. Fica fora do withDefaults: o ícone é uma função, e o Vue
     * chamaria a função como fábrica do valor padrão.
     */
    icon?: AppIcon | string
    /** Padrão: 60% do avatar, para a pessoa caber no círculo em qualquer tamanho. */
    iconSize?: string | number
  }>(), {
    alt: 'Avatar do usuario',
    size: 32,
    start: false,
  })

  const fallbackIcon = computed(() => props.icon ?? icons.user)

  const fallbackIconSize = computed(() => {
    if (props.iconSize !== undefined) {
      return props.iconSize
    }
    const px = Number(props.size)
    return Number.isFinite(px) ? Math.round(px * 0.6) : 'default'
  })
</script>

<style scoped>
.user-avatar__fallback {
  align-items: center;
  background: rgba(var(--v-theme-on-surface), 0.1);
  color: rgba(var(--v-theme-on-surface), 0.6);
  display: flex;
  height: 100%;
  justify-content: center;
  width: 100%;
}
</style>
