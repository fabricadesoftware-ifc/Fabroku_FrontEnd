<template>
  <Teleport to="body">
    <div
      v-if="atual?.tipo === 'success'"
      :key="atual.id"
      aria-hidden="true"
      class="deploy-sweep"
    />
  </Teleport>
</template>

<script setup lang="ts">
  import { useDeployCelebration } from '@/shared/composables/useDeployCelebration'

  const { atual } = useDeployCelebration()
</script>

<style scoped>
/* Uma faixa de luz (primary → success) cruza a tela uma vez. Não bloqueia cliques. */
.deploy-sweep {
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  position: fixed;
  z-index: 2400;
}

.deploy-sweep::before {
  animation: deploy-sweep 1200ms cubic-bezier(0.22, 0.8, 0.24, 1) forwards;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(var(--v-theme-primary), 0.26) 35%,
    rgba(var(--v-theme-success), 0.22) 65%,
    transparent
  );
  bottom: -20%;
  content: '';
  filter: blur(28px);
  left: 0;
  position: absolute;
  top: -20%;
  transform: translateX(-70vw) skewX(-16deg);
  width: 55vw;
}

@keyframes deploy-sweep {
  to {
    transform: translateX(140vw) skewX(-16deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .deploy-sweep {
    display: none;
  }
}
</style>
