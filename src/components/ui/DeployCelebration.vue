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
  import { watch } from 'vue'
  import { tocarSucesso } from '@/shared/celebration/chime'
  import { soltarConfete } from '@/shared/celebration/confetti'
  import { useCelebrationPrefs } from '@/shared/composables/useCelebrationPrefs'
  import { useDeployCelebration } from '@/shared/composables/useDeployCelebration'

  const { atual } = useDeployCelebration()
  const { somAoConcluir } = useCelebrationPrefs()

  // Cores do tema atual, lidas das variáveis do Vuetify ("r,g,b").
  function coresDoTema () {
    const raiz = document.querySelector('.v-application') ?? document.documentElement
    const estilo = getComputedStyle(raiz)
    return ['primary', 'success', 'secondary', 'warning', 'info']
      .map(nome => estilo.getPropertyValue(`--v-theme-${nome}`).trim())
      .filter(Boolean)
      .map(rgb => `rgb(${rgb})`)
  }

  watch(atual, celebracao => {
    if (celebracao?.tipo !== 'success') return
    // O confete sai do ícone de status do app; sem ele na tela, do alto, no centro.
    const alvo = document.querySelector('.app-header__status')?.getBoundingClientRect()
    const x = alvo ? alvo.left + alvo.width / 2 : window.innerWidth / 2
    const y = alvo ? alvo.top + alvo.height / 2 : window.innerHeight / 3
    soltarConfete(x, y, coresDoTema())
    if (somAoConcluir.value) tocarSucesso()
  })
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
  animation: deploy-sweep 1400ms cubic-bezier(0.22, 0.8, 0.24, 1) forwards;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(var(--v-theme-primary), 0.5) 35%,
    rgba(var(--v-theme-success), 0.45) 65%,
    transparent
  );
  bottom: -20%;
  content: '';
  filter: blur(18px);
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

/* Movimento reduzido: sem deslocamento, só um brilho que aparece e some na borda da tela. */
@keyframes deploy-glow {
  30% {
    box-shadow: inset 0 0 120px rgba(var(--v-theme-success), 0.35);
  }
}

@media (prefers-reduced-motion: reduce) {
  .deploy-sweep {
    animation: deploy-glow 1400ms ease-out;
  }

  .deploy-sweep::before {
    display: none;
  }
}
</style>
