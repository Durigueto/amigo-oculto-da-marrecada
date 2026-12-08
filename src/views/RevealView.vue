<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  claimOrUnlockSecretFriend,
  fetchParticipantTicket,
  updateParticipantWishlist,
} from '@/services/supabase'
import type { ParticipantTicket, UnlockFriendResponse } from '@/types/secretSanta'

const props = defineProps<{
  revealToken: string
}>()

const ticket = ref<ParticipantTicket | null>(null)
const isLoading = ref(true)
const loadError = ref('')

const pin = ref('')
const showPin = ref(false)
const pinError = ref('')
const isUnlocking = ref(false)

const unlockedData = ref<UnlockFriendResponse | null>(null)
const isFriendNameVisible = ref(true)

const myWishlist = ref('')
const isSavingWishlist = ref(false)
const wishlistMessage = ref('')
const wishlistError = ref('')

async function loadTicket() {
  isLoading.value = true
  loadError.value = ''
  unlockedData.value = null
  pin.value = ''
  pinError.value = ''

  try {
    const data = await fetchParticipantTicket(props.revealToken)
    ticket.value = data
    myWishlist.value = data.wishlist ?? ''
  } catch (err) {
    loadError.value =
      err instanceof Error
        ? err.message
        : 'Link inválido ou o sorteio não existe mais.'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  void loadTicket()
})

watch(
  () => props.revealToken,
  () => {
    void loadTicket()
  },
)

const isFirstAccess = computed(() => ticket.value !== null && !ticket.value.has_pin)

function handlePinInput(val: string) {
  // Keep only digits while preserving smooth single-field typing/pasting
  const digitsOnly = val.replace(/\D+/g, '').slice(0, 4)
  if (digitsOnly !== pin.value) {
    pin.value = digitsOnly
  }
  if (pinError.value) {
    pinError.value = ''
  }
}

function validatePinOnBlur() {
  if (pin.value.length > 0 && !/^\d{4}$/.test(pin.value)) {
    pinError.value = 'Digite exatamente 4 números para o seu PIN (ex: 2580).'
  }
}

async function handleUnlockSubmit() {
  pinError.value = ''
  if (!/^\d{4}$/.test(pin.value)) {
    pinError.value = 'Informe um PIN numérico de exatamente 4 dígitos.'
    return
  }

  isUnlocking.value = true
  try {
    const result = await claimOrUnlockSecretFriend(props.revealToken, pin.value)
    if (!result.ok) {
      pinError.value = result.message ?? 'PIN incorreto. Tente novamente.'
      if (result.locked && ticket.value) {
        ticket.value.is_locked = true
        ticket.value.locked_until = result.locked_until ?? null
      }
      return
    }

    unlockedData.value = result
    isFriendNameVisible.value = true
    if (ticket.value) {
      ticket.value.has_pin = true
      ticket.value.is_locked = false
    }
  } catch (err) {
    pinError.value = err instanceof Error ? err.message : 'Erro ao validar seu PIN.'
  } finally {
    isUnlocking.value = false
  }
}

async function handleSaveWishlist() {
  wishlistMessage.value = ''
  wishlistError.value = ''
  isSavingWishlist.value = true

  try {
    const saved = await updateParticipantWishlist(props.revealToken, myWishlist.value)
    myWishlist.value = saved ?? ''
    if (ticket.value) {
      ticket.value.wishlist = saved
    }
    wishlistMessage.value = saved
      ? 'Sua dica de presente foi salva! Quem tirou você já consegue visualizar.'
      : 'Dica de presente removida.'
  } catch (err) {
    wishlistError.value =
      err instanceof Error ? err.message : 'Não foi possível salvar sua dica.'
  } finally {
    isSavingWishlist.value = false
  }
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
</script>

<template>
  <div class="mx-auto" style="max-width: 640px">
    <!-- Loading -->
    <v-card v-if="isLoading" class="pa-8 text-center">
      <v-progress-circular indeterminate color="primary" size="48" class="mb-4" />
      <div class="text-h6 font-weight-medium">Buscando seu papelzinho...</div>
    </v-card>

    <!-- Invalid Token -->
    <v-card v-else-if="loadError" class="pa-6 pa-md-8 text-center">
      <v-icon icon="mdi-link-off" color="error" size="56" class="mb-3" />
      <h1 class="text-h5 font-weight-bold mb-2">Link inválido ou expirado</h1>
      <p class="text-body-1 text-medium-emphasis mb-6">
        {{ loadError }} Peça ao organizador da Marrecada para reenviar seu link individual.
      </p>
      <v-btn color="primary" to="/" prepend-icon="mdi-home-outline">
        Ir para a Página Inicial
      </v-btn>
    </v-card>

    <!-- Participant Ticket -->
    <div v-else-if="ticket" class="d-flex flex-column ga-5">
      <!-- Greeting Header -->
      <v-card class="hero-gradient pa-6">
        <div class="d-flex align-center ga-3 mb-3">
          <img
            src="/marreco.png"
            alt="Marreco Natalino"
            width="48"
            height="48"
            class="marreco-img"
          />
          <div>
            <div class="text-overline opacity-90 lh-tight">
              {{ ticket.draw.title }}
            </div>
            <h1 class="text-h5 font-weight-bold">
              Olá, {{ ticket.participant_name }}!
            </h1>
          </div>
        </div>

        <div class="d-flex flex-wrap ga-2 mt-2">
          <v-chip
            v-if="ticket.draw.suggested_value"
            size="small"
            variant="tonal"
            color="white"
            prepend-icon="mdi-cash-multiple"
          >
            Valor: {{ ticket.draw.suggested_value }}
          </v-chip>
          <v-chip
            v-if="ticket.draw.event_date"
            size="small"
            variant="tonal"
            color="white"
            prepend-icon="mdi-calendar-star"
          >
            {{ formatEventDate(ticket.draw.event_date) }}
          </v-chip>
        </div>

        <p v-if="ticket.draw.notes" class="text-body-2 opacity-90 mt-3 mb-0">
          {{ ticket.draw.notes }}
        </p>
      </v-card>

      <!-- Step A: Locked / First-Time PIN Form -->
      <v-card v-if="!unlockedData" class="pa-6 pa-md-7">
        <div class="d-flex align-center ga-3 mb-2">
          <v-avatar :color="isFirstAccess ? 'secondary' : 'primary'" variant="tonal">
            <v-icon :icon="isFirstAccess ? 'mdi-key-plus' : 'mdi-lock-outline'" />
          </v-avatar>
          <h2 id="pin-form-heading" class="text-h6 font-weight-bold">
            {{
              isFirstAccess
                ? '1º Acesso: Crie seu PIN de 4 números'
                : 'Papelzinho Protegido por PIN'
            }}
          </h2>
        </div>

        <p class="text-body-2 text-medium-emphasis mb-5">
          <template v-if="isFirstAccess">
            Confirme que você é <strong>{{ ticket.participant_name }}</strong> criando um PIN de
            <strong>4 números</strong>. Assim ninguém mais poderá espiar seu link, e você poderá
            consultar quem tirou sempre que precisar!
          </template>
          <template v-else>
            Digite o <strong>PIN de 4 números</strong> que você cadastrou no primeiro acesso para
            revelar novamente seu amigo oculto.
          </template>
        </p>

        <v-alert
          v-if="ticket.is_locked"
          type="warning"
          variant="tonal"
          role="alert"
          class="mb-5"
          prepend-icon="mdi-timer-lock-outline"
        >
          O acesso está temporariamente bloqueado após 5 tentativas incorretas. Aguarde alguns
          minutos ou peça ao organizador para resetar seu PIN.
        </v-alert>

        <v-form
          aria-labelledby="pin-form-heading"
          validate-on="blur"
          @submit.prevent="handleUnlockSubmit"
        >
          <v-text-field
            :model-value="pin"
            name="participant_pin"
            :label="isFirstAccess ? 'Crie um PIN de 4 números *' : 'Seu PIN de 4 números *'"
            hint="Use apenas números (exemplo: 2580)"
            persistent-hint
            :type="showPin ? 'text' : 'password'"
            inputmode="numeric"
            pattern="\d{4}"
            maxlength="4"
            required
            :autocomplete="isFirstAccess ? 'new-password' : 'current-password'"
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
            enterkeyhint="done"
            :error-messages="pinError ? [pinError] : []"
            class="pin-single-input mb-4"
            @update:model-value="handlePinInput"
            @blur="validatePinOnBlur"
          >
            <template #append-inner>
              <v-btn
                type="button"
                variant="text"
                size="small"
                :icon="showPin ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
                :aria-pressed="showPin"
                :aria-label="showPin ? 'Ocultar PIN' : 'Mostrar PIN na tela'"
                @click="showPin = !showPin"
              />
            </template>
          </v-text-field>

          <v-btn
            type="submit"
            color="primary"
            size="x-large"
            block
            :prepend-icon="isFirstAccess ? 'mdi-gift-open-outline' : 'mdi-lock-open-check-outline'"
            :loading="isUnlocking"
            :disabled="isUnlocking"
            class="font-weight-bold"
          >
            {{
              isFirstAccess
                ? 'Salvar PIN e Ver Quem Eu Tirei'
                : 'Destravar Meu Amigo Oculto'
            }}
          </v-btn>
        </v-form>
      </v-card>

      <!-- Step B: Unlocked Secret Friend Card -->
      <template v-else>
        <v-card class="reveal-mystery-card pa-6 pa-md-8 text-center" elevation="4">
          <v-chip
            v-if="unlockedData.first_time"
            color="white"
            variant="tonal"
            size="small"
            class="mb-3 font-weight-bold"
            prepend-icon="mdi-shield-lock-outline"
          >
            PIN salvo! Seu link agora está protegido
          </v-chip>

          <div class="text-subtitle-1 opacity-90 mb-2">
            🤫 Psiu! Não mostre a tela para ninguém... Você tirou:
          </div>

          <v-sheet
            rounded="xl"
            color="rgba(255, 255, 255, 0.16)"
            class="pa-6 my-4 backdrop-card"
          >
            <div v-if="isFriendNameVisible" class="text-h3 font-weight-black tracking-wide">
              🎁 {{ unlockedData.friend_name }}
            </div>
            <div v-else class="text-h5 font-weight-bold opacity-85 py-2">
              🙈 Nome oculto na tela
            </div>
          </v-sheet>

          <div class="d-flex flex-wrap justify-center ga-3 mt-4">
            <v-btn
              type="button"
              color="white"
              variant="tonal"
              :prepend-icon="isFriendNameVisible ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
              :aria-pressed="!isFriendNameVisible"
              @click="isFriendNameVisible = !isFriendNameVisible"
            >
              {{ isFriendNameVisible ? 'Esconder Nome na Tela' : 'Mostrar Nome Novamente' }}
            </v-btn>
          </div>
        </v-card>

        <!-- Friend's Gift Tips -->
        <v-card v-if="isFriendNameVisible" class="pa-5 pa-md-6">
          <div class="d-flex align-center ga-2 mb-2">
            <v-icon icon="mdi-lightbulb-on-outline" color="secondary" />
            <h2 class="text-subtitle-1 font-weight-bold">
              Dicas de presente de {{ unlockedData.friend_name }}
            </h2>
          </div>

          <p v-if="unlockedData.friend_wishlist" class="text-body-1 mb-0">
            "{{ unlockedData.friend_wishlist }}"
          </p>
          <p v-else class="text-body-2 text-medium-emphasis mb-0">
            {{ unlockedData.friend_name }} ainda não escreveu nenhuma dica de presente. Volte aqui
            mais tarde com seu PIN para conferir!
          </p>
        </v-card>
      </template>

      <!-- Participant's Own Wishlist Form (available anytime on their link) -->
      <v-card class="pa-5 pa-md-6">
        <h2 id="wishlist-heading" class="text-subtitle-1 font-weight-bold mb-1">
          🎁 Suas dicas de presente (opcional)
        </h2>
        <p class="text-body-2 text-medium-emphasis mb-4">
          Ajude quem tirou <strong>você</strong>! Escreva tamanho de roupa, gostos ou ideias de
          presente. Somente o seu amigo secreto verá esta mensagem.
        </p>

        <v-form aria-labelledby="wishlist-heading" @submit.prevent="handleSaveWishlist">
          <v-textarea
            v-model="myWishlist"
            name="my_wishlist"
            label="O que você gostaria de ganhar?"
            hint="Ex: Camiseta tamanho G, livros de suspense, chocolate 70% ou acessórios para PC."
            persistent-hint
            rows="2"
            auto-grow
            maxlength="400"
            counter
            class="mb-3"
            @update:model-value="
              () => {
                wishlistMessage = ''
                wishlistError = ''
              }
            "
          />

          <v-alert
            v-if="wishlistMessage"
            type="success"
            variant="tonal"
            density="compact"
            role="status"
            class="mb-3"
          >
            {{ wishlistMessage }}
          </v-alert>

          <v-alert
            v-if="wishlistError"
            type="error"
            variant="tonal"
            density="compact"
            role="alert"
            class="mb-3"
          >
            {{ wishlistError }}
          </v-alert>

          <div class="d-flex justify-end">
            <v-btn
              type="submit"
              color="secondary"
              variant="tonal"
              prepend-icon="mdi-content-save-outline"
              :loading="isSavingWishlist"
              :disabled="isSavingWishlist"
            >
              Salvar Minha Dica
            </v-btn>
          </div>
        </v-form>
      </v-card>
    </div>
  </div>
</template>

<style scoped>
.lh-tight {
  line-height: 1.2;
}

.backdrop-card {
  border: 1px solid rgba(255, 255, 255, 0.3);
}
</style>
