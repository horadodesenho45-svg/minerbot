// Run with: node --test lib/score/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  MIN_COVERAGE,
  percentileOf,
  growthValue,
  unitsPerCreator,
  scoreRankedProducts,
  tierFor,
} from './garimpo-score.ts'
import { buildOpportunitySections } from './opportunities.ts'

let seq = 0
function item(overrides = {}, { enrichment = 'ok', availability = 'available', windowDays = 30 } = {}) {
  const id = String(++seq)
  return {
    product: {
      id,
      availability,
      enrichment:
        enrichment === 'ok'
          ? { error: null, rating: 4.5, reviewsCount: 100 }
          : enrichment === 'none'
            ? null
            : { error: 'Product not for sale', rating: null, reviewsCount: null },
    },
    entry: {
      windowDays,
      rank: seq,
      growthPct: 10,
      growth10xOrMore: false,
      estimatedRevenueBrl: 1000,
      videoRevenueBrl: 500,
      liveRevenueBrl: 300,
      showcaseRevenueBrl: 200,
      estimatedUnits: 100,
      creators: 10,
      commissionPct: 5,
      avgPriceBrl: 10,
      ...overrides,
    },
    earningPerSaleBrl: overrides.commissionPct === null ? null : 0.5,
  }
}

test('percentileOf: mid-rank, ties and single population', () => {
  assert.equal(percentileOf(1, [1, 2, 3]), 0)
  assert.equal(percentileOf(3, [1, 2, 3]), 100)
  assert.equal(percentileOf(2, [1, 2, 3]), 50)
  assert.equal(percentileOf(5, [5, 5, 5]), 50)
  assert.equal(percentileOf(9, [9]), 50)
})

test('extreme values do not distort others (rank-based)', () => {
  const a = percentileOf(20, [10, 20, 30])
  const b = percentileOf(20, [10, 20, 30_000_000])
  assert.equal(a, b)
})

test('10x growth is ranked at the top, unknown growth stays null', () => {
  assert.equal(growthValue({ growthPct: null, growth10xOrMore: true }), 1000)
  assert.equal(growthValue({ growthPct: 1500, growth10xOrMore: true }), 1500)
  assert.equal(growthValue({ growthPct: null, growth10xOrMore: null }), null)
})

test('zero creators does not divide by zero', () => {
  assert.equal(unitsPerCreator({ estimatedUnits: 50, creators: 0 }), 50)
  assert.equal(unitsPerCreator({ estimatedUnits: null, creators: 3 }), null)
})

test('missing commission is not zero: weight is redistributed', () => {
  const items = [item(), item({ commissionPct: 30 }), item({ commissionPct: null })]
  const [, , missing] = scoreRankedProducts(items)
  const commission = missing.score.criteria.find((c) => c.key === 'commission')
  assert.equal(commission.score, null)
  assert.equal(commission.effectiveWeight, null)
  const total = missing.score.criteria.reduce((s, c) => s + (c.effectiveWeight ?? 0), 0)
  assert.ok(Math.abs(total - 100) < 1e-9)
  assert.equal(missing.score.coverage, 0.8)
  assert.equal(missing.score.status, 'scored')
  assert.ok(missing.score.reasons.some((r) => r.criterion === 'commission' && r.tone === 'unknown'))
})

test('coverage below the minimum yields no definitive score', () => {
  const items = [item(), item({ growthPct: null, growth10xOrMore: null, videoRevenueBrl: null })]
  const s = scoreRankedProducts(items)[1].score
  assert.ok(s.coverage < MIN_COVERAGE)
  assert.equal(s.status, 'insufficient')
  assert.equal(s.score, null)
  assert.equal(s.tier, null)
  assert.equal(s.tierLabel, 'Informações insuficientes')
})

test('missing listing data only removes the reputation criterion', () => {
  const s = scoreRankedProducts([item(), item({}, { enrichment: 'error' })])[1].score
  assert.equal(s.criteria.find((c) => c.key === 'reputation').score, null)
  assert.equal(s.coverage, 0.9)
  assert.equal(s.status, 'scored')
})

test('7 and 30-day windows are never mixed', () => {
  const w30 = [item({ growthPct: 1 }), item({ growthPct: 2 })]
  const w7 = [item({ growthPct: 500 }, { windowDays: 7 }), item({ growthPct: 900 }, { windowDays: 7 })]
  const scored = scoreRankedProducts([...w30, ...w7])
  const growth = (i) => i.score.criteria.find((c) => c.key === 'growth').score
  assert.equal(growth(scored[1]), 100) // best of 30d even with 2%
  assert.equal(growth(scored[2]), 0) // worst of 7d even with 500%
  assert.equal(scored[0].score.populationSize, 2)
})

test('dominant product scores higher and is deterministic', () => {
  const build = () => [
    item({ growthPct: 5, videoRevenueBrl: 100, commissionPct: 2, estimatedUnits: 50 }),
    item({ growthPct: 200, videoRevenueBrl: 900, commissionPct: 15, estimatedUnits: 900 }),
  ]
  const first = scoreRankedProducts(build()).map((i) => i.score.score)
  seq = 0
  const second = scoreRankedProducts(build()).map((i) => i.score.score)
  assert.ok(first[1] > first[0])
  assert.deepEqual(first.map(Number.isInteger), [true, true])
  assert.ok(first.every((v) => v >= 0 && v <= 100))
  seq = 0
  assert.deepEqual(scoreRankedProducts(build()).map((i) => i.score.score), second)
})

test('tier thresholds', () => {
  assert.equal(tierFor(90).key, 'excellent')
  assert.equal(tierFor(89).key, 'high')
  assert.equal(tierFor(80).key, 'high')
  assert.equal(tierFor(60).key, 'good')
  assert.equal(tierFor(40).key, 'moderate')
  assert.equal(tierFor(39).key, 'low')
})

test('opportunity sections exclude unavailable products', () => {
  const items = scoreRankedProducts([
    item({ growthPct: 999, commissionPct: 40 }, { availability: 'unavailable' }),
    item({ growthPct: 50 }),
    item({ growthPct: 20 }, { availability: 'unknown' }),
  ])
  const sections = buildOpportunitySections(items)
  for (const s of sections) {
    assert.ok(s.items.every((i) => i.product.availability !== 'unavailable'), s.key)
  }
  assert.equal(sections.find((s) => s.key === 'growth').items[0].entry.growthPct, 50)
})
