/**
 * plugins/index.ts
 *
 * Automatically included in `./src/main.ts`
 */

// Types
import type { App } from 'vue'
import { createPinia } from 'pinia'
import router from '../router'
// Plugins
import vuetify from './vuetify'
import { openReplayPinia } from './openreplayPinia'

const pinia = createPinia()
// estado dos stores nas gravações do OpenReplay (sem token/senha)
pinia.use(openReplayPinia)

export function registerPlugins (app: App) {
  app.use(pinia).use(vuetify).use(router)
}
