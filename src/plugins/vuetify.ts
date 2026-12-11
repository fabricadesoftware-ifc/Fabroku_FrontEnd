/**
 * plugins/vuetify.ts
 *
 * Framework documentation: https://vuetifyjs.com`
 */

// Styles
import { createVuetify } from 'vuetify'
import { initialThemeName } from '@/composables/useThemeMode'
import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import '@/styles/global.scss'
import '@/styles/motion.scss'

// Composables

// https://vuetifyjs.com/en/introduction/why-vuetify/#feature-guides
export default createVuetify({
  theme: {
    defaultTheme: initialThemeName(),
    themes: {
      light: {
        dark: false,
        colors: {
          'primary': '#4357e0',
          'primary-hover': '#3445b8',
          'background': '#f4f5fa',
          'surface': '#ffffff',
          'surface-variant': '#e8eaf3',
          'on-surface-variant': '#3a3a52',
          // #9d9db9 sobre fundo claro não passa de 2,6:1; este passa de 4,5:1 (WCAG AA).
          'text-muted': '#62627c',
          'text-primary': '#12121f',
        },
      },
      dark: {
        dark: true,
        colors: {
          'primary': '#4357e0',
          'primary-hover': '#3445b8',
          'background': '#101022',
          'surface': '#1a1a2e',
          'text-muted': '#9d9db9',
          'text-primary': '#ffffff',
        },
      },
    },
  },
})
