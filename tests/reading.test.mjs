import test from 'node:test'
import assert from 'node:assert/strict'
import { deck, deal, detail, reading } from '../src/reading.ts'

test('22 unique Major Arcana with text for all positions', () => {
  assert.equal(deck.length, 22)
  assert.equal(new Set(deck.map((c) => c.name)).size, 22)
  for (const card of deck) {
    for (let i = 0; i < 3; i++) {
      const phrase = detail(card, i)
      assert.ok(phrase.length > 20)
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
        assert.ok(story.text.includes(a.origin) && story.text.includes(b.now))
        assert.ok(story.title.length && story.advice === c.path)
        assert.deepEqual(story, reading([a, b, c]))
        results.add(story.text + story.advice)
      }
  assert.equal(results.size, 9240)
})
