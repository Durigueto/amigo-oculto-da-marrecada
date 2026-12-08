<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { createSecretSantaDraw } from '@/services/supabase'
import { generateDerangement, verifyDerangement } from '@/utils/derangement'
import { getSavedDraws, removeDrawBookmark, saveDrawBookmark } from '@/utils/savedDraws'
import type { SavedDrawBookmark } from '@/types/secretSanta'

const router = useRouter()

const title = ref('Amigo Oculto da Marrecada')
const suggestedValue = ref('')
const eventDate = ref('')
const notes = ref('')

const newName = ref('')
const bulkText = ref('')
const showBulkDialog = ref(false)
const participants = ref<string[]>([])

const nameInputError = ref('')
const submitError = ref('')
const isSubmitting = ref(false)
const savedDraws = ref<SavedDrawBookmark[]>([])
const nameFieldRef = ref<{ focus?: () => void } | null>(null)

onMounted(() => {
  savedDraws.value = getSavedDraws()
})

const participantCount = computed(() => participants.value.length)

function normalizeName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim()
}

function clearFeedbackOnInput() {
  if (nameInputError.value) nameInputError.value = ''
  if (submitError.value) submitError.value = ''
}

function addSingleParticipant() {
  const cleaned = normalizeName(newName.value)
  if (!cleaned) {
    nameInputError.value = 'Digite o nome ou apelido do participante antes de adicionar.'
    return
  }
  if (cleaned.length > 80) {
    nameInputError.value = 'Use no máximo 80 caracteres por nome.'
    return
  }
  const exists = participants.value.some((p) => p.toLowerCase() === cleaned.toLowerCase())
  if (exists) {
    nameInputError.value = `"${cleaned}" já está na lista. Adicione sobrenome ou apelido para diferenciar.`
    return
  }

  participants.value.push(cleaned)
  newName.value = ''
  nameInputError.value = ''
  submitError.value = ''
}

function handleNameKeydown(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'Enter') {
    event.preventDefault()
    addSingleParticipant()
  }
}

function removeParticipant(index: number) {
  participants.value.splice(index, 1)
  if (submitError.value) submitError.value = ''
}

function clearAllParticipants() {
  participants.value = []
  submitError.value = ''
}

function importBulkNames() {
  const tokens = bulkText.value
    .split(/[\n,;]+/)
    .map((item) => normalizeName(item))
    .filter(Boolean)

  let added = 0
  for (const candidate of tokens) {
    if (candidate.length <= 80) {
      const exists = participants.value.some((p) => p.toLowerCase() === candidate.toLowerCase())
      if (!exists) {
        participants.value.push(candidate)
        added++
      }
    }
  }

  if (added > 0) {
    submitError.value = ''
    nameInputError.value = ''
  }
  bulkText.value = ''
  showBulkDialog.value = false
}

async function handleCreateDraw() {
  submitError.value = ''

  // If the user typed a name in the field and forgot to click "Adicionar", include it gracefully
  if (normalizeName(newName.value)) {
    addSingleParticipant()
    if (nameInputError.value) {
      nameFieldRef.value?.focus?.()
      return
    }
  }

  const cleanTitle = normalizeName(title.value)
  if (cleanTitle.length < 2 || cleanTitle.length > 120) {
    submitError.value = 'Informe um título para o sorteio entre 2 e 120 caracteres.'
    return
  }

  if (participants.value.length < 2) {
    submitError.value =
      'Adicione pelo menos 2 participantes na lista para realizar o sorteio da Marrecada.'
    nameFieldRef.value?.focus?.()
    return
  }

  // Pre-verify local derangement feasibility before calling the backend RPC
  const precheck = verifyDerangement(
    participants.value,
    generateDerangement(participants.value),
  )
  if (!precheck.valid) {
    submitError.value = precheck.reason ?? 'Não foi possível validar a lista de participantes.'
    return
  }

  isSubmitting.value = true
  try {
    const created = await createSecretSantaDraw({
      title: cleanTitle,
      participantNames: participants.value,
      suggestedValue: normalizeName(suggestedValue.value) || null,
      eventDate: eventDate.value || null,
      notes: notes.value.trim() || null,
    })

    saveDrawBookmark({
      drawId: created.draw_id,
      title: created.title,
      adminToken: created.admin_token,
      participantCount: created.participants.length,
      createdAt: new Date().toISOString(),
    })

    await router.push({
      name: 'organizer',
      params: { adminToken: created.admin_token },
    })
  } catch (err) {
    submitError.value =
      err instanceof Error ? err.message : 'Ocorreu um erro ao realizar o sorteio.'
  } finally {
    isSubmitting.value = false
  }
}

function handleRemoveSavedDraw(adminToken: string) {
  removeDrawBookmark(adminToken)
  savedDraws.value = getSavedDraws()
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}
</script>

<template>
  <div class="d-flex flex-column ga-6">
    <!-- Hero Banner -->
    <v-card class="hero-gradient pa-6 pa-md-8" elevation="3">
      <v-row align="center">
        <v-col cols="12" md="8">
          <v-chip
            color="secondary"
            variant="elevated"
            size="small"
            class="mb-3 font-weight-bold"
            prepend-icon="mdi-shield-check"
          >
            Sorteio 100% Fechado &amp; Secreto
          </v-chip>
          <h1 class="text-h4 text-md-h3 font-weight-bold mb-3">
            Amigo Oculto da Marrecada
          </h1>
          <p class="text-body-1 opacity-90 mb-0">
            Cadastre a galera, sorteie em um clique e envie o link individual no WhatsApp.
            Cada pessoa tira exatamente uma, todo mundo é sorteado e ninguém vê o papelzinho do
            outro — nem quem organizou!
          </p>
        </v-col>
        <v-col cols="12" md="4" class="d-none d-md-flex justify-center">
          <img
            src="/marreco.png"
            alt="Ilustração do Marreco Natalino"
            width="136"
            height="136"
            fetchpriority="high"
            class="marreco-img marreco-hero"
          />
        </v-col>
      </v-row>

      <v-divider class="my-5 border-opacity-25" color="white" />

      <v-row dense>
        <v-col cols="12" sm="4">
          <div class="d-flex align-start ga-2">
            <v-icon icon="mdi-numeric-1-circle" color="secondary" />
            <div class="text-body-2">
              <strong>Monte a lista:</strong> adicione os nomes um a um ou cole direto do grupo.
            </div>
          </div>
        </v-col>
        <v-col cols="12" sm="4">
          <div class="d-flex align-start ga-2">
            <v-icon icon="mdi-numeric-2-circle" color="secondary" />
            <div class="text-body-2">
              <strong>Bijeção garantida:</strong> algoritmo impede auto-sorteio ou alguém sobrar.
            </div>
          </div>
        </v-col>
        <v-col cols="12" sm="4">
          <div class="d-flex align-start ga-2">
            <v-icon icon="mdi-numeric-3-circle" color="secondary" />
            <div class="text-body-2">
              <strong>PIN no 1º acesso:</strong> cada marreco trava seu link com 4 dígitos.
            </div>
          </div>
        </v-col>
      </v-row>
    </v-card>

    <!-- Main Creation Form -->
    <v-card class="pa-5 pa-md-7">
      <h2 id="create-draw-heading" class="text-h5 font-weight-bold mb-1">
        Criar Novo Sorteio
      </h2>
      <p class="text-body-2 text-medium-emphasis mb-6">
        Preencha os dados da confraternização e adicione todos os participantes antes de sortear.
      </p>

      <v-form
        aria-labelledby="create-draw-heading"
        validate-on="blur"
        @submit.prevent="handleCreateDraw"
      >
        <v-row>
          <v-col cols="12" md="6">
            <v-text-field
              v-model="title"
              name="draw_title"
              label="Nome do sorteio *"
              hint="Ex: Amigo Oculto da Marrecada 2026"
              persistent-hint
              required
              maxlength="120"
              :rules="[
                (v: string) =>
                  (v && v.trim().length >= 2) || 'Informe um título com pelo menos 2 letras.',
              ]"
              @update:model-value="clearFeedbackOnInput"
            />
          </v-col>

          <v-col cols="12" sm="6" md="3">
            <v-text-field
              v-model="suggestedValue"
              name="suggested_value"
              label="Valor sugerido (opcional)"
              hint="Ex: R$ 50 a R$ 80"
              persistent-hint
              maxlength="80"
            />
          </v-col>

          <v-col cols="12" sm="6" md="3">
            <v-text-field
              v-model="eventDate"
              name="event_date"
              type="date"
              label="Data da revelação (opcional)"
              hint="Quando será a entrega"
              persistent-hint
            />
          </v-col>

          <v-col cols="12">
            <v-textarea
              v-model="notes"
              name="draw_notes"
              label="Recado ou regras para a Marrecada (opcional)"
              hint="Ex: Vale presente criativo! Entrega no churrasco de sábado."
              persistent-hint
              rows="2"
              auto-grow
              maxlength="500"
              counter
            />
          </v-col>
        </v-row>

        <v-divider class="my-5" />

        <!-- Participant Adder Section -->
        <div class="d-flex flex-wrap align-center justify-space-between ga-2 mb-3">
          <div>
            <h3 class="text-h6 font-weight-bold">
              Participantes
              <v-chip
                size="small"
                :color="participantCount >= 3 ? 'primary' : 'default'"
                class="ml-2 font-weight-bold"
              >
                {{ participantCount }}
              </v-chip>
            </h3>
            <p class="text-caption text-medium-emphasis mb-0">
              Use nomes únicos ou apelidos (ex: "João Pedro", "João Lucas") para ninguém confundir.
            </p>
          </div>

          <div class="d-flex ga-2">
            <v-btn
              type="button"
              variant="tonal"
              color="primary"
              size="small"
              prepend-icon="mdi-playlist-plus"
              @click="showBulkDialog = true"
            >
              Colar vários nomes
            </v-btn>
            <v-btn
              v-if="participantCount > 0"
              type="button"
              variant="text"
              color="error"
              size="small"
              prepend-icon="mdi-delete-sweep-outline"
              @click="clearAllParticipants"
            >
              Limpar lista
            </v-btn>
          </div>
        </div>

        <div class="d-flex flex-column flex-sm-row align-stretch align-sm-start ga-3 mb-4">
          <v-text-field
            ref="nameFieldRef"
            v-model="newName"
            name="participant_name"
            label="Nome ou apelido do participante"
            hint="Pressione Enter ou clique em Adicionar"
            persistent-hint
            maxlength="80"
            enterkeyhint="done"
            :error-messages="nameInputError ? [nameInputError] : []"
            class="flex-grow-1"
            prepend-inner-icon="mdi-account-plus-outline"
            @update:model-value="clearFeedbackOnInput"
            @keydown="handleNameKeydown"
          />

          <v-btn
            type="button"
            color="secondary"
            variant="elevated"
            size="large"
            height="48"
            prepend-icon="mdi-plus"
            @click="addSingleParticipant"
          >
            Adicionar
          </v-btn>
        </div>

        <!-- Participant List -->
        <v-sheet
          v-if="participantCount === 0"
          rounded="lg"
          border
          class="pa-6 text-center text-medium-emphasis mb-5 bg-surface-light"
        >
          <v-icon icon="mdi-account-group-outline" size="36" class="mb-2 opacity-70" />
          <div class="text-body-2 font-weight-medium">
            Nenhum marreco adicionado ainda.
          </div>
          <div class="text-caption">
            Adicione pelo menos 3 pessoas para um sorteio com mistério (mínimo técnico: 2).
          </div>
        </v-sheet>

        <div v-else class="mb-5">
          <v-alert
            v-if="participantCount === 2"
            type="info"
            variant="tonal"
            density="compact"
            class="mb-3"
          >
            Com apenas 2 pessoas, cada uma tirará a outra automaticamente. Recomendamos
            <strong>3 ou mais participantes</strong> para manter o segredo!
          </v-alert>

          <v-sheet rounded="lg" border class="pa-3">
            <div class="d-flex flex-wrap ga-2" role="list" aria-label="Participantes cadastrados">
              <v-chip
                v-for="(person, index) in participants"
                :key="person"
                role="listitem"
                color="primary"
                variant="tonal"
                size="large"
                closable
                :close-label="`Remover ${person}`"
                @click:close="removeParticipant(index)"
              >
                <template #prepend>
                  <v-avatar color="primary" size="22" class="mr-2 text-caption font-weight-bold">
                    {{ index + 1 }}
                  </v-avatar>
                </template>
                <span class="font-weight-medium">{{ person }}</span>
              </v-chip>
            </div>
          </v-sheet>
        </div>

        <v-alert
          v-if="submitError"
          type="error"
          variant="tonal"
          role="alert"
          class="mb-5"
          prepend-icon="mdi-alert-circle-outline"
        >
          {{ submitError }}
        </v-alert>

        <div class="d-flex flex-column flex-sm-row align-center justify-space-between ga-4 pt-2">
          <div class="text-caption text-medium-emphasis d-flex align-center ga-2">
            <v-icon icon="mdi-lock-check-outline" size="18" color="primary" />
            <span>
              O sorteio acontece direto no servidor (Supabase Postgres) sem expor os pares.
            </span>
          </div>

          <v-btn
            type="submit"
            color="primary"
            size="x-large"
            prepend-icon="mdi-shuffle-variant"
            :loading="isSubmitting"
            :disabled="isSubmitting"
            class="px-8 font-weight-bold w-100 w-sm-auto"
          >
            Sortear Amigo Oculto
          </v-btn>
        </div>
      </v-form>
    </v-card>

    <!-- Saved Draws on This Browser -->
    <v-card v-if="savedDraws.length > 0" class="pa-5 pa-md-6">
      <div class="d-flex align-center ga-2 mb-3">
        <v-icon icon="mdi-history" color="primary" />
        <h2 class="text-h6 font-weight-bold">Sorteios criados neste aparelho</h2>
      </div>
      <p class="text-body-2 text-medium-emphasis mb-4">
        Atalhos salvos no seu navegador para acompanhar quem já visualizou ou reenviar links:
      </p>

      <v-list lines="two" border rounded="lg" class="py-0">
        <template v-for="(item, idx) in savedDraws" :key="item.adminToken">
          <v-divider v-if="idx > 0" />
          <v-list-item :to="{ name: 'organizer', params: { adminToken: item.adminToken } }">
            <template #prepend>
              <v-avatar color="primary" variant="tonal">
                <v-icon icon="mdi-gift-outline" />
              </v-avatar>
            </template>

            <v-list-item-title class="font-weight-bold">
              {{ item.title }}
            </v-list-item-title>
            <v-list-item-subtitle>
              {{ item.participantCount }} participantes · Criado em
              {{ formatDateTime(item.createdAt) }}
            </v-list-item-subtitle>

            <template #append>
              <div class="d-flex align-center ga-1">
                <v-btn
                  type="button"
                  variant="tonal"
                  color="primary"
                  size="small"
                  :to="{ name: 'organizer', params: { adminToken: item.adminToken } }"
                >
                  Abrir Painel
                </v-btn>
                <v-btn
                  type="button"
                  icon="mdi-close"
                  variant="text"
                  size="small"
                  :aria-label="`Remover atalho de ${item.title} deste navegador`"
                  @click.prevent="handleRemoveSavedDraw(item.adminToken)"
                />
              </div>
            </template>
          </v-list-item>
        </template>
      </v-list>
    </v-card>

    <!-- Bulk Paste Dialog -->
    <v-dialog v-model="showBulkDialog" max-width="520">
      <v-card class="pa-5">
        <h3 class="text-h6 font-weight-bold mb-1">Colar Lista de Participantes</h3>
        <p class="text-body-2 text-medium-emphasis mb-4">
          Cole um nome por linha (ou separados por vírgula). Nomes repetidos são ignorados
          automaticamente.
        </p>

        <v-textarea
          v-model="bulkText"
          name="bulk_participants"
          label="Lista de nomes"
          placeholder="João Pedro&#10;Gabriel&#10;Mariana&#10;Lucas"
          rows="6"
          autofocus
        />

        <div class="d-flex justify-end ga-2 mt-2">
          <v-btn type="button" variant="text" @click="showBulkDialog = false">
            Cancelar
          </v-btn>
          <v-btn
            type="button"
            color="primary"
            variant="elevated"
            prepend-icon="mdi-check"
            @click="importBulkNames"
          >
            Adicionar à Lista
          </v-btn>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>
