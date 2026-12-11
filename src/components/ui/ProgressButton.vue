<template>
  <!-- Botão que mostra o andamento da própria ação: a barra enche por dentro (progress)
       ou corre de um lado a outro (sem progress) e o rótulo troca com uma leve subida. -->
  <v-btn class="progress-btn" :readonly="busy">
    <span
      v-if="busy"
      aria-hidden="true"
      class="progress-btn__fill"
      :class="{ 'progress-btn__fill--indeterminate': progress == null }"
      :style="progress == null ? undefined : { width: `${Math.max(progress, 4)}%` }"
    />

    <Transition mode="out-in" name="progress-btn-label">
      <span :key="labelKey ?? label" class="progress-btn__label">
        <v-icon v-if="icon" :icon="icon" size="18" start />
        {{ label }}
      </span>
    </Transition>
  </v-btn>
</template>

<script setup lang="ts">
  import type { AppIcon } from '@/shared/icons'

  defineProps<{
    label: string
    icon?: AppIcon | string
    /** Em andamento: mostra a barra e não aceita clique. */
    busy?: boolean
    /** 0–100; sem valor, a barra fica indeterminada. */
    progress?: number | null
    /** Troca o rótulo com animação só quando esta chave muda (não a cada %). */
    labelKey?: string
  }>()
</script>

<style scoped>
.progress-btn {
  overflow: hidden;
  transition: background-color 300ms;
}

.progress-btn__fill {
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.28));
  inset: 0 auto 0 0;
  position: absolute;
  transition: width 600ms cubic-bezier(0.22, 0.8, 0.24, 1);
}

.progress-btn__fill--indeterminate {
  animation: fill-indeterminate 1400ms ease-in-out infinite;
  width: 35%;
}

/* Brilho que corre dentro da barra enquanto a ação acontece. */
.progress-btn__fill::after {
  animation: fill-shine 1400ms linear infinite;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.35), transparent);
  content: '';
  inset: 0;
  position: absolute;
  transform: translateX(-100%);
}

.progress-btn__label {
  align-items: center;
  display: inline-flex;
  position: relative;
}

.progress-btn-label-enter-active,
.progress-btn-label-leave-active {
  transition: opacity 180ms, transform 180ms;
}

.progress-btn-label-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.progress-btn-label-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@keyframes fill-shine {
  to {
    transform: translateX(100%);
  }
}

@keyframes fill-indeterminate {
  0% {
    transform: translateX(-100%);
  }

  100% {
    transform: translateX(290%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .progress-btn__fill::after {
    animation: none;
  }

  .progress-btn__fill--indeterminate {
    animation: none;
    width: 100%;
  }
}
</style>
