<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  deleteOrganizerDraw,
  fetchOrganizerDashboard,
  resetParticipantPin,
} from '@/services/supabase'
import { removeDrawBookmark, saveDrawBookmark } from '@/utils/savedDraws'
import type { OrganizerDashboardData, OrganizerParticipant } from '@/types/secretSanta'

const props = defineProps<{
  adminToken: string
}>()

const router = useRouter()

const dashboard = ref<OrganizerDashboardData | null>(null)
const isLoading = ref(true)
const isRefreshing = ref(false)
const loadError = ref('')
const searchQuery = ref('')

const snackbarText = ref('')
const showSnackbar = ref(false)

const participantToReset = ref<OrganizerParticipant | null>(null)
const isResettingPin = ref(false)

const showDeleteDialog = ref(false)
const isDeletingDraw = ref(false)

async function loadDashboard(silent = false) {
  if (silent) {
    isRefreshing.value = true
  } else {
    isLoading.value = true
  }
  loadError.value = ''

  try {
    const data = await fetchOrganizerDashboard(props.adminToken)
    dashboard.value = data

    saveDrawBookmark({
      drawId: data.draw.id,
      title: data.draw.title,
      adminToken: props.adminToken,
      participantCount: data.participants.length,
      createdAt: data.draw.created_at ?? new Date().toISOString(),
    })
  } catch (err) {
    loadError.value =
      err instanceof Error ? err.message : 'Não foi possível carregar este sorteio.'
  } finally {
    isLoading.value = false
    isRefreshing.value = false
  }
}

onMounted(() => {
  void loadDashboard()
})

watch(
  () => props.adminToken,
  () => {
    void loadDashboard()
  },
)

const participants = computed(() => dashboard.value?.participants ?? [])

const filteredParticipants = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return participants.value
  return participants.value.filter((p) => p.name.toLowerCase().includes(q))
})

const revealedCount = computed(
  () => participants.value.filter((p) => p.has_pin || p.revealed_at !== null).length,
)

const progressPercent = computed(() => {
  if (participants.value.length === 0) return 0
  return Math.round((revealedCount.value / participants.value.length) * 100)
})

function buildParticipantUrl(revealToken: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const resolved = router.resolve({
    name: 'reveal',
    params: { revealToken },
  })
  return `${origin}${resolved.href}`
}

function buildOrganizerUrl(): string {
  return typeof window !== 'undefined' ? window.location.href : ''
}

function notify(message: string) {
  snackbarText.value = message
  showSnackbar.value = true
}

async function copyText(text: string, successMessage: string) {
  try {
    await navigator.clipboard.writeText(text)
    notify(successMessage)
  } catch {
    notify('Não foi possível copiar automaticamente. Selecione e copie o link manualmente.')
  }
}

function copyParticipantLink(person: OrganizerParticipant) {
  const url = buildParticipantUrl(person.reveal_token)
  void copyText(url, `Link individual de ${person.name} copiado!`)
}

function copyAllParticipantLinks() {
  if (!dashboard.value) return
  const lines = [
    `🦆 *${dashboard.value.draw.title}* — Links individuais:`,
    '(Cada pessoa deve abrir APENAS o seu próprio link e criar um PIN de 4 números)',
    '',
    ...participants.value.map(
      (p) => `• *${p.name}*: ${buildParticipantUrl(p.reveal_token)}`,
    ),
  ]
  void copyText(lines.join('\n'), 'Lista com todos os links copiada!')
}

function buildWhatsAppUrl(person: OrganizerParticipant): string {
  const drawTitle = dashboard.value?.draw.title ?? 'Amigo Oculto da Marrecada'
  const url = buildParticipantUrl(person.reveal_token)
  const extra: string[] = []
  if (dashboard.value?.draw.suggested_value) {
    extra.push(`💰 Valor sugerido: ${dashboard.value.draw.suggested_value}`)
  }
  if (dashboard.value?.draw.event_date) {
    extra.push(`📅 Data: ${formatEventDate(dashboard.value.draw.event_date)}`)
  }

  const detailsBlock = extra.length > 0 ? `\n${extra.join('\n')}\n` : '\n'
  const message =
    `🦆 Olá, *${person.name}*!\n` +
    `Seu papelzinho do *${drawTitle}* já foi sorteado!${detailsBlock}\n` +
    `Abra seu link exclusivo abaixo, crie seu PIN de 4 números e veja quem você tirou:\n${url}`

  return `https://wa.me/?text=${encodeURIComponent(message)}`
}

function formatEventDate(dateStr: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(
      new Date(`${dateStr}T12:00:00`),
    )
  } catch {
    return dateStr
  }
}

function formatRevealedAt(iso: string | null): string {
  if (!iso) return ''
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

async function confirmResetPin() {
  if (!participantToReset.value) return
  isResettingPin.value = true
  try {
    await resetParticipantPin(props.adminToken, participantToReset.value.id)
    notify(`PIN de ${participantToReset.value.name} resetado! Ele(a) poderá criar um novo PIN.`)
    participantToReset.value = null
    await loadDashboard(true)
  } catch (err) {
    notify(err instanceof Error ? err.message : 'Erro ao resetar o PIN.')
  } finally {
    isResettingPin.value = false
  }
}

async function confirmDeleteDraw() {
  if (!dashboard.value) return
  isDeletingDraw.value = true
  try {
    await deleteOrganizerDraw(props.adminToken, dashboard.value.draw.id)
    removeDrawBookmark(props.adminToken)
    showDeleteDialog.value = false
    await router.push({ name: 'home' })
  } catch (err) {
    notify(err instanceof Error ? err.message : 'Erro ao excluir o sorteio.')
  } finally {
    isDeletingDraw.value = false
  }
}
</script>

<template>
  <div>
    <!-- Loading State -->
    <v-card v-if="isLoading" class="pa-8 text-center">
      <v-progress-circular indeterminate color="primary" size="48" class="mb-4" />
      <div class="text-h6 font-weight-medium">Carregando painel do sorteio...</div>
    </v-card>

    <!-- Error State -->
    <v-card v-else-if="loadError" class="pa-6 pa-md-8 text-center">
      <v-icon icon="mdi-alert-octagon-outline" color="error" size="56" class="mb-3" />
      <h1 class="text-h5 font-weight-bold mb-2">Não encontramos este painel</h1>
      <p class="text-body-1 text-medium-emphasis mb-6">
        {{ loadError }}
      </p>
      <v-btn color="primary" to="/" prepend-icon="mdi-home-outline">
        Voltar ao Início
      </v-btn>
    </v-card>

    <!-- Dashboard Content -->
    <div v-else-if="dashboard" class="d-flex flex-column ga-6">
      <!-- Header Summary Card -->
      <v-card class="hero-gradient pa-6 pa-md-7">
        <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-3">
          <v-chip
            color="secondary"
            variant="elevated"
            size="small"
            class="font-weight-bold"
            prepend-icon="mdi-crown-outline"
          >
            Painel do Organizador
          </v-chip>

          <v-btn
            type="button"
            variant="tonal"
            color="white"
            size="small"
            prepend-icon="mdi-content-copy"
            @click="copyText(buildOrganizerUrl(), 'Link do painel do organizador copiado!')"
          >
            Salvar Link deste Painel
          </v-btn>
        </div>

        <h1 class="text-h4 font-weight-bold mb-2">
          {{ dashboard.draw.title }}
        </h1>

        <div class="d-flex flex-wrap ga-3 mt-3">
          <v-chip
            v-if="dashboard.draw.suggested_value"
            variant="tonal"
            color="white"
            prepend-icon="mdi-cash-multiple"
          >
            Valor: {{ dashboard.draw.suggested_value }}
          </v-chip>
          <v-chip
            v-if="dashboard.draw.event_date"
            variant="tonal"
            color="white"
            prepend-icon="mdi-calendar-star"
          >
            {{ formatEventDate(dashboard.draw.event_date) }}
          </v-chip>
          <v-chip variant="tonal" color="white" prepend-icon="mdi-account-group">
            {{ participants.length }} participantes
          </v-chip>
        </div>

        <p v-if="dashboard.draw.notes" class="text-body-2 opacity-90 mt-4 mb-0">
          <strong>Recado:</strong> {{ dashboard.draw.notes }}
        </p>
      </v-card>

      <!-- Privacy Guarantee + Progress Bar -->
      <v-card class="pa-5 pa-md-6">
        <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-3">
          <div>
            <h2 class="text-h6 font-weight-bold">
              Acompanhamento da Marrecada
            </h2>
            <p class="text-body-2 text-medium-emphasis mb-0">
              <strong>{{ revealedCount }} de {{ participants.length }}</strong> participantes já
              abriram seu link e criaram seu PIN.
            </p>
          </div>

          <div class="d-flex flex-wrap ga-2">
            <v-btn
              type="button"
              variant="tonal"
              color="primary"
              size="small"
              prepend-icon="mdi-refresh"
              :loading="isRefreshing"
              @click="loadDashboard(true)"
            >
              Atualizar Status
            </v-btn>
            <v-btn
              type="button"
              variant="outlined"
              color="primary"
              size="small"
              prepend-icon="mdi-content-copy"
              @click="copyAllParticipantLinks"
            >
              Copiar Todos os Links
            </v-btn>
          </div>
        </div>

        <v-progress-linear
          :model-value="progressPercent"
          color="success"
          height="12"
          rounded
          class="mb-4"
        />

        <v-alert
          type="info"
          variant="tonal"
          density="comfortable"
          prepend-icon="mdi-eye-off-outline"
        >
          <strong>Sigilo Total Ativo:</strong> Os pares sorteados ficam isolados no banco de dados
          e exigem o PIN individual de cada participante. Nem este painel de organizador tem acesso
          a quem tirou quem.
        </v-alert>
      </v-card>

      <!-- Individual Participant Links -->
      <v-card class="pa-5 pa-md-6">
        <div class="d-flex flex-column flex-sm-row align-sm-center justify-space-between ga-3 mb-4">
          <div>
            <h2 class="text-h6 font-weight-bold">Links Individuais</h2>
            <p class="text-body-2 text-medium-emphasis mb-0">
              Envie para cada pessoa o seu respectivo link pelo WhatsApp.
            </p>
          </div>

          <search v-if="participants.length >= 6" style="min-width: 240px">
            <v-text-field
              v-model="searchQuery"
              name="participant_filter"
              type="search"
              label="Filtrar participante"
              prepend-inner-icon="mdi-magnify"
              density="compact"
              hide-details
              clearable
            />
          </search>
        </div>

        <v-list lines="two" border rounded="lg" class="py-0">
          <template v-for="(person, index) in filteredParticipants" :key="person.id">
            <v-divider v-if="index > 0" />
            <v-list-item class="py-3">
              <template #prepend>
                <v-avatar :color="person.has_pin ? 'success' : 'secondary'" variant="tonal">
                  <v-icon
                    :icon="
                      person.is_locked
                        ? 'mdi-lock-alert-outline'
                        : person.has_pin
                          ? 'mdi-check-decagram'
                          : 'mdi-clock-outline'
                    "
                  />
                </v-avatar>
              </template>

              <v-list-item-title class="font-weight-bold text-body-1 mb-1">
                {{ person.name }}
              </v-list-item-title>

              <v-list-item-subtitle class="d-flex flex-wrap align-center ga-2">
                <v-chip
                  v-if="person.is_locked"
                  size="x-small"
                  color="warning"
                  variant="tonal"
                  prepend-icon="mdi-timer-lock-outline"
                >
                  PIN bloqueado temporariamente
                </v-chip>
                <v-chip
                  v-else-if="person.has_pin"
                  size="x-small"
                  color="success"
                  variant="tonal"
                  prepend-icon="mdi-lock-check"
                >
                  Já viu · Protegido por PIN
                </v-chip>
                <v-chip
                  v-else
                  size="x-small"
                  color="secondary"
                  variant="tonal"
                  prepend-icon="mdi-email-outline"
                >
                  Aguardando 1º acesso
                </v-chip>

                <v-chip
                  v-if="person.wishlist"
                  size="x-small"
                  color="primary"
                  variant="outlined"
                  prepend-icon="mdi-gift-open-outline"
                >
                  Deixou dica de presente
                </v-chip>

                <span v-if="person.revealed_at" class="text-caption text-medium-emphasis">
                  Aberto em {{ formatRevealedAt(person.revealed_at) }}
                </span>
              </v-list-item-subtitle>

              <template #append>
                <div class="d-flex flex-wrap align-center justify-end ga-2 ml-2">
                  <v-btn
                    type="button"
                    variant="tonal"
                    color="primary"
                    size="small"
                    prepend-icon="mdi-content-copy"
                    @click="copyParticipantLink(person)"
                  >
                    Copiar Link
                  </v-btn>

                  <v-btn
                    :href="buildWhatsAppUrl(person)"
                    target="_blank"
                    rel="noopener noreferrer"
                    color="success"
                    variant="elevated"
                    size="small"
                    prepend-icon="mdi-whatsapp"
                  >
                    WhatsApp
                  </v-btn>

                  <v-btn
                    v-if="person.has_pin"
                    type="button"
                    variant="text"
                    color="warning"
                    size="small"
                    prepend-icon="mdi-lock-reset"
                    @click="participantToReset = person"
                  >
                    Resetar PIN
                  </v-btn>
                </div>
              </template>
            </v-list-item>
          </template>
        </v-list>
      </v-card>

      <!-- Danger Zone -->
      <div class="d-flex justify-end">
        <v-btn
          type="button"
          variant="text"
          color="error"
          size="small"
          prepend-icon="mdi-delete-outline"
          @click="showDeleteDialog = true"
        >
          Excluir este sorteio
        </v-btn>
      </div>
    </div>

    <!-- Reset PIN Confirmation Dialog -->
    <v-dialog
      :model-value="participantToReset !== null"
      max-width="460"
      @update:model-value="(val) => !val && (participantToReset = null)"
    >
      <v-card v-if="participantToReset" class="pa-5">
        <h3 class="text-h6 font-weight-bold mb-2">
          Resetar PIN de {{ participantToReset.name }}?
        </h3>
        <p class="text-body-2 text-medium-emphasis mb-4">
          O amigo oculto sorteado <strong>continuará exatamente o mesmo</strong>, mas o PIN atual
          será removido para que {{ participantToReset.name }} cadastre um novo PIN de 4 números ao
          abrir o link.
        </p>
        <div class="d-flex justify-end ga-2">
          <v-btn
            type="button"
            variant="text"
            :disabled="isResettingPin"
            @click="participantToReset = null"
          >
            Cancelar
          </v-btn>
          <v-btn
            type="button"
            color="warning"
            variant="elevated"
            :loading="isResettingPin"
            :disabled="isResettingPin"
            @click="confirmResetPin"
          >
            Confirmar Reset de PIN
          </v-btn>
        </div>
      </v-card>
    </v-dialog>

    <!-- Delete Draw Confirmation Dialog -->
    <v-dialog v-model="showDeleteDialog" max-width="460">
      <v-card class="pa-5">
        <h3 class="text-h6 font-weight-bold mb-2">Excluir sorteio permanentemente?</h3>
        <p class="text-body-2 text-medium-emphasis mb-4">
          Todos os links individuais e os pares deste sorteio serão apagados do banco de dados e
          não poderão ser recuperados.
        </p>
        <div class="d-flex justify-end ga-2">
          <v-btn
            type="button"
            variant="text"
            :disabled="isDeletingDraw"
            @click="showDeleteDialog = false"
          >
            Cancelar
          </v-btn>
          <v-btn
            type="button"
            color="error"
            variant="elevated"
            :loading="isDeletingDraw"
            :disabled="isDeletingDraw"
            @click="confirmDeleteDraw"
          >
            Sim, Excluir Sorteio
          </v-btn>
        </div>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="showSnackbar" :timeout="3200" color="primary">
      {{ snackbarText }}
    </v-snackbar>
  </div>
</template>
