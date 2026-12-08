<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { claimOrUnlockSecretFriend, fetchParticipantTicket } from '@/services/supabase'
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

async function loadTicket() {
  isLoading.value = true
  loadError.value = ''
  unlockedData.value = null
  pin.value = ''
  pinError.value = ''

  try {
    const data = await fetchParticipantTicket(props.revealToken)
    ticket.value = data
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
  <div class="mx-auto" style="max-width: 620px">
    <!-- Loading -->
    <v-card v-if="isLoading" class="pa-8 text-center">
      <v-progress-circular indeterminate color="primary" size="44" class="mb-4" />
      <div class="section-title" style="font-size: 1.1rem">Buscando seu papelzinho...</div>
    </v-card>

    <!-- Invalid Token -->
    <v-card v-else-if="loadError" class="pa-6 pa-md-8 text-center">
      <v-icon icon="mdi-link-off" color="error" size="46" class="mb-3" />
      <h1 class="section-title mb-2">Link inválido ou expirado</h1>
      <p class="text-body-1 text-medium-emphasis mb-6">
        {{ loadError }} Peça ao organizador da Marrecada para reenviar seu link individual.
      </p>
      <v-btn color="primary" to="/" prepend-icon="mdi-home-outline">
        Ir para a página inicial
      </v-btn>
    </v-card>

    <!-- Participant Ticket -->
    <div v-else-if="ticket" class="d-flex flex-column ga-6">
      <!-- Greeting Header -->
      <section class="hero-panel pa-6 pa-md-7">
        <div class="d-flex align-center ga-4 mb-4">
          <div class="hero-emblem hero-emblem--sm">
            <img
              src="/marreco.png"
              alt="Marreco Natalino"
              width="54"
              height="54"
              class="marreco-img"
            />
          </div>
          <div>
            <p class="eyebrow eyebrow--light mb-1">{{ ticket.draw.title }}</p>
            <h1 class="text-h5 font-weight-bold mb-0">Olá, {{ ticket.participant_name }}!</h1>
          </div>
        </div>

        <div
          v-if="ticket.draw.suggested_value || ticket.draw.event_date"
          class="hero-meta mt-4"
        >
          <div v-if="ticket.draw.suggested_value" class="meta-item">
            <span class="meta-label">Valor sugerido</span>
            <span>{{ ticket.draw.suggested_value }}</span>
          </div>
          <div v-if="ticket.draw.event_date" class="meta-item">
            <span class="meta-label">Data</span>
            <span>{{ formatEventDate(ticket.draw.event_date) }}</span>
          </div>
        </div>

        <p v-if="ticket.draw.notes" class="hero-lead mt-4 mb-0">
          {{ ticket.draw.notes }}
        </p>
      </section>

      <!-- Step A: Locked / First-Time PIN Form -->
      <v-card v-if="!unlockedData" class="pa-6 pa-md-8">
        <div class="mb-5">
          <p class="eyebrow mb-2">
            {{ isFirstAccess ? 'Primeiro acesso' : 'Acesso protegido' }}
          </p>
          <h2 id="pin-form-heading" class="section-title mb-3">
            {{
              isFirstAccess
                ? 'Crie seu PIN de 4 números'
                : 'Digite seu PIN para revelar'
            }}
          </h2>

          <p class="text-body-2 text-medium-emphasis mb-0">
            <template v-if="isFirstAccess">
              Confirme que você é <strong>{{ ticket.participant_name }}</strong> criando um PIN de
              <strong>4 números</strong>. Assim ninguém mais poderá espiar seu link, e você poderá
              consultar quem tirou sempre que precisar.
            </template>
            <template v-else>
              Digite o <strong>PIN de 4 números</strong> que você cadastrou no primeiro acesso para
              revelar novamente seu amigo oculto.
            </template>
          </p>
        </div>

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
            class="pin-single-input mb-5"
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
            variant="flat"
            size="x-large"
            block
            :prepend-icon="isFirstAccess ? 'mdi-gift-open-outline' : 'mdi-lock-open-check-outline'"
            :loading="isUnlocking"
            :disabled="isUnlocking"
          >
            {{
              isFirstAccess
                ? 'Salvar PIN e ver quem eu tirei'
                : 'Destravar meu amigo oculto'
            }}
          </v-btn>
        </v-form>
      </v-card>

      <!-- Step B: Unlocked Secret Friend Card -->
      <template v-else>
        <section class="reveal-card pa-6 pa-md-8 text-center">
          <p class="eyebrow eyebrow--light mb-3">Psiu, não mostre a tela</p>
          <p class="reveal-kicker mb-4">Você tirou</p>

          <div v-if="isFriendNameVisible" class="reveal-name">
            {{ unlockedData.friend_name }}
          </div>
          <div v-else class="reveal-name reveal-name--hidden">
            Nome oculto na tela
          </div>

          <div class="d-flex flex-wrap justify-center ga-3 mt-7">
            <v-btn
              type="button"
              color="white"
              variant="outlined"
              :prepend-icon="isFriendNameVisible ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
              :aria-pressed="!isFriendNameVisible"
              @click="isFriendNameVisible = !isFriendNameVisible"
            >
              {{ isFriendNameVisible ? 'Esconder nome' : 'Mostrar nome novamente' }}
            </v-btn>
          </div>
        </section>
      </template>
    </div>
  </div>
</template>
