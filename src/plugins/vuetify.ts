import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import { createVuetify, type ThemeDefinition } from 'vuetify'
import { pt } from 'vuetify/locale'

const marrecadaLight: ThemeDefinition = {
  dark: false,
  colors: {
    background: '#F6F8F7',
    surface: '#FFFFFF',
    'surface-variant': '#E6F0EE',
    primary: '#0F766E',
    secondary: '#D97706',
    accent: '#DC2626',
    error: '#C62828',
    info: '#0277BD',
    success: '#2E7D32',
    warning: '#EF6C00',
  },
}

const marrecadaDark: ThemeDefinition = {
  dark: true,
  colors: {
    background: '#0D1716',
    surface: '#142422',
    'surface-variant': '#1E3330',
    primary: '#2DD4BF',
    secondary: '#FBBF24',
    accent: '#F87171',
    error: '#EF5350',
    info: '#4FC3F7',
    success: '#66BB6A',
    warning: '#FFA726',
  },
}

const prefersDark =
  typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches

export const vuetify = createVuetify({
  locale: {
    locale: 'pt',
    messages: { pt },
  },
  theme: {
    defaultTheme: prefersDark ? 'marrecadaDark' : 'marrecadaLight',
    themes: {
      marrecadaLight,
      marrecadaDark,
    },
  },
  defaults: {
    VCard: {
      rounded: 'xl',
      elevation: 2,
    },
    VBtn: {
      rounded: 'lg',
    },
    VTextField: {
      variant: 'outlined',
      density: 'comfortable',
      color: 'primary',
    },
    VTextarea: {
      variant: 'outlined',
      density: 'comfortable',
      color: 'primary',
    },
  },
})
