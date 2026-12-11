/**
 * Celebração de fim de deploy: uma onda de cor atravessa a tela (sucesso) e a tela do app
 * desenha um check no lugar do ícone de status. Em falha, só o cabeçalho "treme".
 * O <DeployCelebration /> do App.vue desenha a onda; a página lê `atual` para o resto.
 */
import { ref } from 'vue'

export type CelebracaoTipo = 'success' | 'error'

export interface Celebracao {
  id: number
  tipo: CelebracaoTipo
}

const DURACAO_MS = 2400

// Estado de módulo: uma celebração por vez, para o app inteiro.
const atual = ref<Celebracao | null>(null)
let proximoId = 1
let timer: ReturnType<typeof setTimeout> | undefined

function celebrar (tipo: CelebracaoTipo) {
  clearTimeout(timer)
  const id = proximoId++
  atual.value = { id, tipo }
  timer = setTimeout(() => {
    if (atual.value?.id === id) {
      atual.value = null
    }
  }, DURACAO_MS)
}

export function useDeployCelebration () {
  return { atual, celebrar }
}
