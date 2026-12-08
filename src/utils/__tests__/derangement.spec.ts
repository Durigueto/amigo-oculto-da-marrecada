import { describe, expect, it } from 'vitest'
import { generateDerangement, verifyDerangement } from '../derangement'

describe('Algoritmo de Amigo Oculto (Derangement)', () => {
  it('rejeita listas com menos de 2 participantes', () => {
    expect(() => generateDerangement([])).toThrow()
    expect(() => generateDerangement(['João'])).toThrow()
  })

  it('garante que ninguém tira a si mesmo, cada um tira 1 e todos são sorteados em centenas de rodadas', () => {
    const sizes = [2, 3, 4, 5, 8, 15, 40]

    for (const size of sizes) {
      const group = Array.from({ length: size }, (_, i) => `Marreco ${i + 1}`)
      for (let run = 0; run < 100; run++) {
        const pairings = generateDerangement(group)
        const check = verifyDerangement(group, pairings)
        expect(check.valid).toBe(true)
      }
    }
  })

  it('permite subciclos (ex: A->B e B->A em grupos de 4 pessoas), provando distribuição não viciada', () => {
    const group = ['Ana', 'Bruno', 'Carlos', 'Daniela']
    let sawTwoCycle = false
    let sawFourCycle = false

    for (let i = 0; i < 150; i++) {
      const pairings = generateDerangement(group)
      const map = new Map(pairings.map((p) => [p.giver, p.receiver]))
      const firstTarget = map.get('Ana')!
      if (map.get(firstTarget) === 'Ana') {
        sawTwoCycle = true
      } else {
        sawFourCycle = true
      }
      if (sawTwoCycle && sawFourCycle) break
    }

    expect(sawTwoCycle).toBe(true)
    expect(sawFourCycle).toBe(true)
  })

  it('detecta violações caso alguém tire a si mesmo ou alguém fique sem ser sorteado', () => {
    const group = ['João', 'Pedro', 'Lucas']

    expect(
      verifyDerangement(group, [
        { giver: 'João', receiver: 'João' },
        { giver: 'Pedro', receiver: 'Lucas' },
        { giver: 'Lucas', receiver: 'Pedro' },
      ]).valid,
    ).toBe(false)

    expect(
      verifyDerangement(group, [
        { giver: 'João', receiver: 'Pedro' },
        { giver: 'Pedro', receiver: 'Lucas' },
        { giver: 'Lucas', receiver: 'Pedro' },
      ]).valid,
    ).toBe(false)
  })
})
