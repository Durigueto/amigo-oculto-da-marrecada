<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useTheme } from 'vuetify'

const theme = useTheme()
let mediaQuery: MediaQueryList | null = null

function handleColorSchemeChange(event: MediaQueryListEvent) {
  void theme.change(event.matches ? 'marrecadaDark' : 'marrecadaLight')
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    void theme.change(mediaQuery.matches ? 'marrecadaDark' : 'marrecadaLight')
    mediaQuery.addEventListener('change', handleColorSchemeChange)
  }
})

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', handleColorSchemeChange)
})
</script>

<template>
  <v-app>
    <v-app-bar flat border="b" color="surface">
      <v-container class="d-flex align-center py-0" style="max-width: 960px">
        <router-link
          to="/"
          class="d-flex align-center text-decoration-none text-high-emphasis ga-3"
        >
          <img
            src="/marreco.png"
            alt="Logo Amigo Oculto da Marrecada"
            width="38"
            height="38"
            class="marreco-img"
          />
          <div>
            <div class="text-subtitle-1 font-weight-bold lh-tight">
              Amigo Oculto da Marrecada
            </div>
            <div class="text-caption text-medium-emphasis d-none d-sm-block">
              Sorteio justo, secreto e protegido por PIN
            </div>
          </div>
        </router-link>

        <v-spacer />

        <v-btn
          to="/"
          variant="tonal"
          color="primary"
          size="small"
          prepend-icon="mdi-plus-circle-outline"
        >
          Novo Sorteio
        </v-btn>
      </v-container>
    </v-app-bar>

    <v-main>
      <v-container class="py-6 py-md-10" style="max-width: 960px">
        <router-view />
      </v-container>
    </v-main>

    <v-footer border="t" color="surface" class="py-4">
      <v-container
        class="d-flex flex-column flex-sm-row align-center justify-space-between ga-2 text-caption text-medium-emphasis py-0"
        style="max-width: 960px"
      >
        <span>🦆 Amigo Oculto da Marrecada — Todos tiram um, ninguém fica de fora.</span>
        <span>Pares protegidos com criptografia e PIN individual</span>
      </v-container>
    </v-footer>
  </v-app>
</template>

<style scoped>
.lh-tight {
  line-height: 1.2;
}
</style>
