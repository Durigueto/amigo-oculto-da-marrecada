export interface Pairing<T> {
  giver: T
  receiver: T
}

export interface DerangementValidation {
  valid: boolean
  reason?: string
}

function secureRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0
  const array = new Uint32Array(1)
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive
  let value = 0
  do {
    crypto.getRandomValues(array)
    value = array[0]!
  } while (value >= limit)
  return value % maxExclusive
}

/**
 * Generates an unbiased random derangement (permutation with zero fixed points)
 * using CSPRNG Fisher-Yates rejection sampling with a deterministic cycle fallback.
 *
 * Mathematical guarantees:
 * 1. Every participant draws exactly one friend.
 * 2. Every participant is drawn by exactly one friend (bijection).
 * 3. No participant ever draws themselves.
 */
export function generateDerangement<T>(items: readonly T[]): Pairing<T>[] {
  const n = items.length
  if (n < 2) {
    throw new Error('São necessários pelo menos 2 participantes para realizar o sorteio.')
  }

  const indices = Array.from({ length: n }, (_, idx) => idx)

  for (let attempt = 0; attempt < 60; attempt++) {
    const perm = [...indices]
    for (let i = n - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1)
      const tmp = perm[i]!
      perm[i] = perm[j]!
      perm[j] = tmp
    }

    let hasFixedPoint = false
    for (let i = 0; i < n; i++) {
      if (perm[i] === i) {
        hasFixedPoint = true
        break
      }
    }

    if (!hasFixedPoint) {
      return indices.map((giverIdx) => ({
        giver: items[giverIdx]!,
        receiver: items[perm[giverIdx]!]!,
      }))
    }
  }

  // Deterministic CSPRNG cycle fallback if 60 rejection attempts ever miss
  const cycle = [...indices]
  for (let i = n - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1)
    const tmp = cycle[i]!
    cycle[i] = cycle[j]!
    cycle[j] = tmp
  }

  const fallbackPerm = new Array<number>(n)
  for (let i = 0; i < n; i++) {
    fallbackPerm[cycle[i]!] = cycle[(i + 1) % n]!
  }

  return indices.map((giverIdx) => ({
    giver: items[giverIdx]!,
    receiver: items[fallbackPerm[giverIdx]!]!,
  }))
}

/**
 * Verifies that a set of pairings forms a strict derangement over all participants.
 */
export function verifyDerangement<T>(
  participants: readonly T[],
  pairings: readonly Pairing<T>[],
): DerangementValidation {
  if (participants.length < 2) {
    return { valid: false, reason: 'O sorteio exige no mínimo 2 participantes.' }
  }

  if (pairings.length !== participants.length) {
    return {
      valid: false,
      reason: 'A quantidade de pares sorteados difere da quantidade de participantes.',
    }
  }

  const participantSet = new Set(participants)
  if (participantSet.size !== participants.length) {
    return { valid: false, reason: 'Existem participantes duplicados na lista.' }
  }

  const seenGivers = new Set<T>()
  const seenReceivers = new Set<T>()

  for (const { giver, receiver } of pairings) {
    if (!participantSet.has(giver) || !participantSet.has(receiver)) {
      return { valid: false, reason: 'Par contém participante fora da lista original.' }
    }
    if (giver === receiver) {
      return { valid: false, reason: 'Um participante tirou a si mesmo.' }
    }
    if (seenGivers.has(giver)) {
      return { valid: false, reason: 'Um participante tirou mais de uma pessoa.' }
    }
    if (seenReceivers.has(receiver)) {
      return { valid: false, reason: 'Um participante foi sorteado mais de uma vez.' }
    }
    seenGivers.add(giver)
    seenReceivers.add(receiver)
  }

  if (seenGivers.size !== participants.length || seenReceivers.size !== participants.length) {
    return { valid: false, reason: 'Algum participante ficou de fora do sorteio.' }
  }

  return { valid: true }
}
