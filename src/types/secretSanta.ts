export interface DrawInfo {
  id: number
  title: string
  notes: string | null
  suggested_value: string | null
  event_date: string | null
  created_at?: string
}

export interface OrganizerParticipant {
  id: number
  name: string
  wishlist: string | null
  has_pin: boolean
  revealed_at: string | null
  reveal_token: string
  is_locked?: boolean
}

export interface CreateDrawPayload {
  title: string
  participantNames: string[]
  notes?: string | null
  suggestedValue?: string | null
  eventDate?: string | null
}

export interface CreateDrawResponse {
  draw_id: number
  title: string
  notes: string | null
  suggested_value: string | null
  event_date: string | null
  admin_token: string
  participants: OrganizerParticipant[]
}

export interface OrganizerDashboardData {
  draw: DrawInfo
  participants: OrganizerParticipant[]
}

export interface ParticipantTicket {
  participant_id: number
  participant_name: string
  wishlist: string | null
  has_pin: boolean
  revealed_at: string | null
  is_locked: boolean
  locked_until: string | null
  draw: DrawInfo
}

export interface UnlockFriendResponse {
  ok: boolean
  first_time?: boolean
  friend_id?: number
  friend_name?: string
  friend_wishlist?: string | null
  locked?: boolean
  locked_until?: string | null
  remaining_attempts?: number
  message?: string
}

export interface SavedDrawBookmark {
  drawId: number
  title: string
  adminToken: string
  participantCount: number
  createdAt: string
}
