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
    <v-app-bar flat class="app-bar" height="72">
      <v-container class="d-flex align-center py-0" style="max-width: 1000px">
        <router-link
          to="/"
          class="d-flex align-center text-decoration-none ga-3 brand-link"
        >
          <img
            src="/marreco.png"
            alt="Logo Amigo Oculto da Marrecada"
            width="36"
            height="36"
            class="marreco-img"
          />
          <span class="d-flex flex-column">
            <span class="brand-name">Amigo Oculto da Marrecada</span>
            <span class="brand-sub">Sorteio de confraternização</span>
          </span>
        </router-link>
      </v-container>
    </v-app-bar>

    <v-main>
      <v-container class="py-7 py-md-11" style="max-width: 1000px">
        <router-view />
      </v-container>

      <footer class="app-footer">
        <span class="footer-rule" />
        <span>Amigo Oculto da Marrecada</span>
        <span class="footer-rule" />
      </footer>
    </v-main>
  </v-app>
</template>

<style scoped>
.app-bar {
  background: rgb(var(--v-theme-surface)) !important;
  background: color-mix(in srgb, rgb(var(--v-theme-surface)) 88%, transparent) !important;
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--line) !important;
}

.brand-link {
  color: rgb(var(--v-theme-on-surface)) !important;
}

.brand-name {
  font-family: var(--font-display);
  font-size: 1.02rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.15;
}

.brand-sub {
  font-family: var(--font-body);
  font-size: 0.58rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--gold-ink);
  line-height: 1.3;
}

.app-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 2.25rem 1rem 3rem;
  color: var(--ink-soft);
  font-size: 0.64rem;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
}

.footer-rule {
  height: 1px;
  width: 44px;
  background: var(--line-strong);
}

@media (max-width: 420px) {
  .brand-sub {
    display: none;
  }

  .brand-name {
    font-size: 0.92rem;
  }
}
</style>
