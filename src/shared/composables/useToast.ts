/**
 * Avisos rápidos ("Variável salva", "App excluído") num snackbar só, para o app inteiro.
 * O <AppToast /> do App.vue mostra a fila; qualquer tela chama useToast().success('...').
 */
import { ref } from 'vue'

export type ToastTipo = 'success' | 'error' | 'info'

export interface Toast {
  id: number
  texto: string
  tipo: ToastTipo
}

// Estado de módulo: todas as telas usam a mesma fila.
const fila = ref<Toast[]>([])
let proximoId = 1

function mostrar (texto: string, tipo: ToastTipo) {
  fila.value.push({ id: proximoId++, texto, tipo })
}

export function useToast () {
  return {
    fila,
    success: (texto: string) => mostrar(texto, 'success'),
    error: (texto: string) => mostrar(texto, 'error'),
    info: (texto: string) => mostrar(texto, 'info'),
    /** Tira o primeiro aviso da fila (o snackbar chama ao fechar). */
    proximo: () => {
      fila.value.shift()
    },
  }
}
