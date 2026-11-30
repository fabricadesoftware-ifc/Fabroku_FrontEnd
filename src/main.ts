/**
 * main.ts
 *
 * Bootstraps Vuetify and other plugins then mounts the App`
 */

// Composables
import { createApp } from 'vue'

// Plugins
import { registerPlugins } from '@/plugins'

// Components
import App from './App.vue'

// Styles
import 'unfonts.css'

const app = createApp(App)

registerPlugins(app)

// Matomo: erro dentro de componente Vue não chega no window.onerror, então registra aqui
app.config.errorHandler = (err, _instance, info) => {
  console.error(err)
  const paq = (window as unknown as { _paq?: unknown[][] })._paq
  const msg = err instanceof Error ? err.stack || err.message : String(err)
  paq?.push(['trackEvent', 'JavaScript Errors', location.href, `Vue (${info}): ${msg.slice(0, 500)}`])
}

app.mount('#app')
