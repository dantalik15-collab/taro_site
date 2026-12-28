import test from 'node:test'
import assert from 'node:assert/strict'
import { deck, deal, detail, positions, reading } from '../src/reading.ts'

test('22 unique Major Arcana with text for all positions', () => {
  assert.deepEqual(positions, ['Прошлое', 'Настоящее', 'Будущее'])
  assert.equal(deck.length, 22)
  assert.equal(new Set(deck.flatMap((card) => card.interpretations)).size, 66)
  assert.equal(new Set(deck.flatMap((card) => Object.values(card.outlook))).size, 110)
  assert.equal(new Set(deck.map((c) => c.name)).size, 22)
  for (const card of deck) {
    for (let i = 0; i < 3; i++) {
      const phrase = detail(card, i)
      assert.ok(phrase.length > 20 && phrase.length <= 105, phrase)
      assert.ok(phrase.split(/\s+/).length <= 15, phrase)
      assert.equal(phrase, card.interpretations[i])
      assert.doesNotMatch(phrase, /undefined/)
    }
  }
})

test('draws without replacement even with a constant random source', () => {
  for (const r of [0, 0.2, 0.9, 0.99999]) assert.equal(new Set(deal(() => r)).size, 3)
})

test('all 9240 spreads are distinct, complete and deterministic', () => {
  const results = new Set()
  for (const a of deck)
    for (const b of deck)
      for (const c of deck) {
        if (new Set([a, b, c]).size !== 3) continue
        const story = reading([a, b, c])
        assert.ok(story.text.includes(a.summary[0]) && story.text.includes(b.summary[1]))
        assert.ok(story.title.length && story.outlook === c.outlook[b.theme])
        assert.notEqual(story.outlook, detail(c, 2))
        const full = story.text + ' ' + story.outlook
        assert.equal(full.match(/[.!?]/g)?.length, 2)
        assert.ok(full.split(/\s+/).length <= 24, full)
        assert.deepEqual(story, reading([a, b, c]))
        results.add(full)
      }
  assert.equal(results.size, 9240)
})
