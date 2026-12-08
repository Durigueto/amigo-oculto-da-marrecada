import '@mdi/font/css/materialdesignicons.css'
import 'vuetify/styles'
import { createVuetify, type ThemeDefinition } from 'vuetify'
import { pt } from 'vuetify/locale'

const marrecadaLight: ThemeDefinition = {
  dark: false,
  colors: {
    background: '#F6F1E7',
    surface: '#FFFCF5',
    'surface-variant': '#EDE4D3',
    'surface-bright': '#FFFCF5',
    'on-background': '#1F2A24',
    'on-surface': '#1F2A24',
    primary: '#1B4332',
    'on-primary': '#FBF7ED',
    secondary: '#A67C3D',
    'on-secondary': '#FFFCF5',
    accent: '#B4552D',
    error: '#9F3B2E',
    info: '#3C5A6B',
    success: '#2F6B4F',
    warning: '#A86B1F',
  },
}

const marrecadaDark: ThemeDefinition = {
  dark: true,
  colors: {
    background: '#0E1713',
    surface: '#15211C',
    'surface-variant': '#1F2E27',
    'surface-bright': '#1B2A23',
    'on-background': '#ECE5D7',
    'on-surface': '#ECE5D7',
    primary: '#D3A95E',
    'on-primary': '#221A0C',
    secondary: '#8FB8A0',
    'on-secondary': '#0E1713',
    accent: '#E0A17F',
    error: '#E08A7D',
    info: '#8FB3C4',
    success: '#7FBF9B',
    warning: '#E0B26A',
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
      rounded: 'lg',
      elevation: 0,
      border: true,
    },
    VBtn: {
      rounded: 'md',
    },
    VChip: {
      rounded: 'md',
    },
    VAlert: {
      rounded: 'md',
      variant: 'tonal',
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
