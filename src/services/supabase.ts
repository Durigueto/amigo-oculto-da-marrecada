import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type {
  CreateDrawPayload,
  CreateDrawResponse,
  OrganizerDashboardData,
  ParticipantTicket,
  UnlockFriendResponse,
} from '@/types/secretSanta'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!supabaseUrl || !supabasePublishableKey) {
  console.error(
    'Variáveis VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY não configuradas no ambiente.',
  )
}

interface ScopedHeaders {
  adminToken?: string
  revealToken?: string
}

function createScopedSupabaseClient(headers: ScopedHeaders = {}): SupabaseClient {
  const customHeaders: Record<string, string> = {}
  if (headers.adminToken) {
    customHeaders['x-admin-token'] = headers.adminToken
  }
  if (headers.revealToken) {
    customHeaders['x-reveal-token'] = headers.revealToken
  }

  return createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: customHeaders,
    },
  })
}

export async function createSecretSantaDraw(
  payload: CreateDrawPayload,
): Promise<CreateDrawResponse> {
  const client = createScopedSupabaseClient()
  const { data, error } = await client.rpc('create_secret_santa_draw', {
    p_title: payload.title,
    p_participant_names: payload.participantNames,
    p_notes: payload.notes ?? null,
    p_suggested_value: payload.suggestedValue ?? null,
    p_event_date: payload.eventDate || null,
  })

  if (error) {
    throw new Error(error.message || 'Não foi possível criar o sorteio.')
  }

  return data as CreateDrawResponse
}

export async function fetchOrganizerDashboard(
  adminToken: string,
): Promise<OrganizerDashboardData> {
  const client = createScopedSupabaseClient({ adminToken })
  const { data, error } = await client.rpc('get_organizer_dashboard')

  if (error) {
    throw new Error(error.message || 'Não foi possível carregar o painel do sorteio.')
  }

  return data as OrganizerDashboardData
}

export async function resetParticipantPin(
  adminToken: string,
  participantId: number,
): Promise<void> {
  const client = createScopedSupabaseClient({ adminToken })
  const { error } = await client.rpc('organizer_reset_participant_pin', {
    p_participant_id: participantId,
  })

  if (error) {
    throw new Error(error.message || 'Não foi possível resetar o PIN deste participante.')
  }
}

export async function deleteOrganizerDraw(adminToken: string, drawId: number): Promise<void> {
  const client = createScopedSupabaseClient({ adminToken })
  const { error } = await client.from('draws').delete().eq('id', drawId)

  if (error) {
    throw new Error(error.message || 'Não foi possível excluir o sorteio.')
  }
}

export async function fetchParticipantTicket(revealToken: string): Promise<ParticipantTicket> {
  const client = createScopedSupabaseClient({ revealToken })
  const { data, error } = await client.rpc('get_participant_ticket')

  if (error) {
    throw new Error(error.message || 'Link inválido ou sorteio não encontrado.')
  }

  return data as ParticipantTicket
}

export async function claimOrUnlockSecretFriend(
  revealToken: string,
  pin: string,
): Promise<UnlockFriendResponse> {
  const client = createScopedSupabaseClient({ revealToken })
  const { data, error } = await client.rpc('claim_or_unlock_secret_friend', {
    p_pin: pin,
  })

  if (error) {
    throw new Error(error.message || 'Não foi possível validar o PIN.')
  }

  return data as UnlockFriendResponse
}

export async function updateParticipantWishlist(
  revealToken: string,
  wishlist: string,
): Promise<string | null> {
  const client = createScopedSupabaseClient({ revealToken })
  const { data, error } = await client.rpc('update_my_wishlist', {
    p_wishlist: wishlist,
  })

  if (error) {
    throw new Error(error.message || 'Não foi possível salvar sua dica de presente.')
  }

  return (data as { wishlist: string | null }).wishlist
}
