/**
 * Preferências da celebração de deploy, salvas no navegador.
 * O som vem desligado: só toca para quem ligou no menu de preferências.
 */
import { useStorage } from '@vueuse/core'

const somAoConcluir = useStorage('fabroku-som-deploy', false)

export function useCelebrationPrefs () {
  return { somAoConcluir }
}
