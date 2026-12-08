import type { SavedDrawBookmark } from '@/types/secretSanta'

const STORAGE_KEY = 'marrecada_saved_draws_v1'

export function getSavedDraws(): SavedDrawBookmark[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is SavedDrawBookmark =>
        typeof item?.drawId === 'number' &&
        typeof item?.title === 'string' &&
        typeof item?.adminToken === 'string',
    )
  } catch {
    return []
  }
}

export function saveDrawBookmark(bookmark: SavedDrawBookmark): void {
  try {
    const current = getSavedDraws().filter((item) => item.adminToken !== bookmark.adminToken)
    current.unshift(bookmark)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current.slice(0, 15)))
  } catch {
    // Ignore storage quota / private mode restrictions gracefully
  }
}

export function removeDrawBookmark(adminToken: string): void {
  try {
    const filtered = getSavedDraws().filter((item) => item.adminToken !== adminToken)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered))
  } catch {
    // Ignore storage errors
  }
}
