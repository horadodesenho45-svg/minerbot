/**
 * Garimpo Score — deterministic 0–100 ranking of products relative to the
 * monitored catalog. Pure module: no I/O, no UI, no runtime imports, so it can
 * run on the server, in the browser, or directly under Node for tests.
 *
 * Every indicator is converted to a percentile among products of the SAME
 * analysis window (7 and 30-day metrics are never mixed). Unknown values are
 * never treated as zero: their criterion is dropped and its weight is
 * redistributed across the available criteria. Below MIN_COVERAGE of the
 * original weights, no definitive score is produced.
 */
import type { ProductEnrichment, RankingEntry } from '../data/types'

export type CriterionKey = 'growth' | 'video' | 'commission' | 'demand' | 'reputation'
export type ScoreTier = 'excellent' | 'high' | 'good' | 'moderate' | 'low'
export type ScoreStatus = 'scored' | 'insufficient'

/** Minimal shape needed to score a product; RankedProduct satisfies it. */
export interface ScoreInput {
  product: { id: string; enrichment: ProductEnrichment | null }
  entry: RankingEntry
  earningPerSaleBrl: number | null
}

export interface ScoreIndicator {
  key: string
  label: string
  /** Raw value used for ranking (after cleaning); null when unknown. */
  value: number | null
  /** Human-readable raw metric. */
  display: string
  /** 0–100 percentile among products of the same window; null when unknown. */
  percentile: number | null
}

export interface CriterionResult {
  key: CriterionKey
  label: string
  /** Original weight (sums to 100 across criteria). */
  weight: number
  /** Weight after redistribution, in % of the final score; null when unavailable. */
  effectiveWeight: number | null
  /** 0–100; null when no indicator of this criterion has valid data. */
  score: number | null
  indicators: ScoreIndicator[]
  /** Data-quality caveat specific to this product (e.g. 0 creators). */
  note: string | null
}

export type ReasonTone = 'positive' | 'neutral' | 'negative' | 'unknown'

export interface ScoreReason {
  criterion: CriterionKey
  tone: ReasonTone
  text: string
}

export interface GarimpoScore {
  windowDays: number
  status: ScoreStatus
  /** Integer 0–100; null when status is 'insufficient'. */
  score: number | null
  /** Weighted score computed even when coverage is insufficient (indicative only). */
  partialScore: number | null
  tier: ScoreTier | null
  tierLabel: string
  /** Share (0–1) of the original weights backed by valid data. */
  coverage: number
  criteria: CriterionResult[]
  reasons: ScoreReason[]
  /** Number of products in the window used as the percentile population. */
  populationSize: number
}

export const SCORE_VERSION = '1.0'
export const MIN_COVERAGE = 0.7
/** Growth flagged as "10x or more" is ranked as at least this percentage. */
export const TEN_X_GROWTH_PCT = 1000

export const CRITERIA: { key: CriterionKey; label: string; weight: number; description: string }[] = [
  { key: 'growth', label: 'Crescimento', weight: 25, description: 'Crescimento do faturamento em relação ao período anterior.' },
  { key: 'video', label: 'Desempenho em vídeos', weight: 25, description: 'Faturamento gerado por vídeos e sua participação no faturamento total.' },
  { key: 'commission', label: 'Comissão', weight: 20, description: 'Comissão percentual e ganho estimado por venda.' },
  { key: 'demand', label: 'Demanda vs. concorrência', weight: 20, description: 'Unidades vendidas por criador que divulga o produto.' },
  { key: 'reputation', label: 'Avaliações', weight: 10, description: 'Nota média e quantidade de avaliações do anúncio.' },
]

export const TIERS: { key: ScoreTier; label: string; min: number }[] = [
  { key: 'excellent', label: 'Excelente oportunidade', min: 90 },
  { key: 'high', label: 'Alto potencial', min: 80 },
  { key: 'good', label: 'Bom potencial', min: 60 },
  { key: 'moderate', label: 'Potencial moderado', min: 40 },
  { key: 'low', label: 'Baixo potencial', min: 0 },
]

export const INSUFFICIENT_LABEL = 'Informações insuficientes'

export function tierFor(score: number): { key: ScoreTier; label: string } {
  const tier = TIERS.find((t) => score >= t.min) ?? TIERS[TIERS.length - 1]
  return { key: tier.key, label: tier.label }
}

/* ------------------------------------------------------------------ */
/* Cleaning helpers                                                     */
/* ------------------------------------------------------------------ */

const finite = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const nonNegative = (v: unknown): number | null => {
  const n = finite(v)
  return n !== null && n >= 0 ? n : null
}

/** 10x+ growth is ranked as at least TEN_X_GROWTH_PCT; unknown stays null. */
export function growthValue(entry: Pick<RankingEntry, 'growthPct' | 'growth10xOrMore'>): number | null {
  const pct = finite(entry.growthPct)
  if (entry.growth10xOrMore === true) return Math.max(pct ?? 0, TEN_X_GROWTH_PCT)
  return pct
}

/** Video revenue share of total; prefers the channel sum, falls back to total revenue. */
export function videoShare(entry: RankingEntry): number | null {
  const video = nonNegative(entry.videoRevenueBrl)
  if (video === null) return null
  const live = nonNegative(entry.liveRevenueBrl)
  const showcase = nonNegative(entry.showcaseRevenueBrl)
  const channelSum = live !== null && showcase !== null ? video + live + showcase : null
  const total = channelSum !== null && channelSum > 0 ? channelSum : nonNegative(entry.estimatedRevenueBrl)
  if (total === null || total <= 0) return null
  return Math.min(Math.max(video / total, 0), 1)
}

/**
 * Units per creator. 0 creators with sales is treated as a single creator
 * (avoids division by zero / infinity); unknown units or creators stay null.
 */
export function unitsPerCreator(entry: RankingEntry): number | null {
  const units = nonNegative(entry.estimatedUnits)
  const creators = nonNegative(entry.creators)
  if (units === null || creators === null) return null
  return units / Math.max(creators, 1)
}

function usableListing(e: ProductEnrichment | null): ProductEnrichment | null {
  return e && e.error === null ? e : null
}

/** Rating only counts when backed by at least one review and within 0–5. */
function ratingValue(e: ProductEnrichment | null): number | null {
  const l = usableListing(e)
  if (!l) return null
  const rating = finite(l.rating)
  const reviews = nonNegative(l.reviewsCount)
  if (rating === null || rating < 0 || rating > 5 || !reviews) return null
  return rating
}

/** Log scale keeps a few listings with huge review counts from dominating. */
function reviewsValue(e: ProductEnrichment | null): number | null {
  const reviews = nonNegative(usableListing(e)?.reviewsCount)
  return reviews === null ? null : Math.log1p(reviews)
}

/* ------------------------------------------------------------------ */
/* Percentiles                                                          */
/* ------------------------------------------------------------------ */

/**
 * Mid-rank percentile (0–100) of `value` among `population` (higher is
 * better). Ties share the same percentile; a single-member population is 50.
 * Rank-based, so extreme outliers cannot distort other products' scores.
 */
export function percentileOf(value: number, population: number[]): number {
  const n = population.length
  if (n <= 1) return 50
  let less = 0
  let equal = 0
  for (const v of population) {
    if (v < value) less++
    else if (v === value) equal++
  }
  return ((less + (Math.max(equal, 1) - 1) / 2) / (n - 1)) * 100
}

/* ------------------------------------------------------------------ */
/* Formatting for reasons (local to keep the module dependency-free)    */
/* ------------------------------------------------------------------ */

const fmtInt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })
const fmtDec = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const fmtRating = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const fmtBrl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtBrlCompact = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 2,
})
const NA = 'Não disponível'
const show = (v: number | null, f: (n: number) => string) => (v === null ? NA : f(v))
const signedPct = (v: number) => `${v > 0 ? '+' : ''}${fmtDec.format(v)}%`

/* ------------------------------------------------------------------ */
/* Indicator extraction                                                 */
/* ------------------------------------------------------------------ */

type RawIndicator = Omit<ScoreIndicator, 'percentile'>

function rawIndicators(item: ScoreInput): Record<CriterionKey, RawIndicator[]> {
  const e = item.entry
  const growth = growthValue(e)
  const share = videoShare(e)
  const upc = unitsPerCreator(e)
  const listing = usableListing(item.product.enrichment)
  const rating = ratingValue(item.product.enrichment)
  const reviewsCount = nonNegative(listing?.reviewsCount)
  return {
    growth: [
      {
        key: 'growthPct',
        label: 'Crescimento do faturamento',
        value: growth,
        display: e.growth10xOrMore === true ? '10x ou mais' : show(growth, signedPct),
      },
    ],
    video: [
      {
        key: 'videoRevenue',
        label: 'Faturamento por vídeos',
        value: nonNegative(e.videoRevenueBrl),
        display: show(nonNegative(e.videoRevenueBrl), (v) => fmtBrlCompact.format(v)),
      },
      {
        key: 'videoShare',
        label: 'Participação dos vídeos',
        value: share,
        display: show(share, (v) => `${fmtDec.format(v * 100)}%`),
      },
    ],
    commission: [
      {
        key: 'commissionPct',
        label: 'Comissão',
        value: nonNegative(e.commissionPct),
        display: show(nonNegative(e.commissionPct), (v) => `${fmtDec.format(v)}%`),
      },
      {
        key: 'earningPerSale',
        label: 'Ganho por venda',
        value: nonNegative(item.earningPerSaleBrl),
        display: show(nonNegative(item.earningPerSaleBrl), (v) => fmtBrl.format(v)),
      },
    ],
    demand: [
      {
        key: 'unitsPerCreator',
        label: 'Unidades por criador',
        value: upc,
        display: show(upc, (v) => fmtDec.format(v)),
      },
    ],
    reputation: [
      { key: 'rating', label: 'Nota média', value: rating, display: show(rating, (v) => fmtRating.format(v)) },
      {
        key: 'reviews',
        label: 'Quantidade de avaliações',
        value: reviewsValue(item.product.enrichment),
        display: show(reviewsCount, (v) => fmtInt.format(v)),
      },
    ],
  }
}

/* ------------------------------------------------------------------ */
/* Reasons                                                              */
/* ------------------------------------------------------------------ */

function toneFor(score: number): ReasonTone {
  if (score >= 70) return 'positive'
  if (score <= 35) return 'negative'
  return 'neutral'
}

const UNKNOWN_TEXT: Record<CriterionKey, string> = {
  growth: 'Crescimento do faturamento não informado para este período.',
  video: 'Faturamento por vídeos não informado para este período.',
  commission: 'Comissão não informada para este período.',
  demand: 'Unidades ou número de criadores não informados para este período.',
  reputation: 'Anúncio sem avaliações disponíveis na coleta.',
}

function relative(score: number, n: number): string {
  const p = Math.round(score)
  if (p >= 50) return `acima de ${p}% dos ${n} produtos do mesmo período`
  return `abaixo de ${100 - p}% dos ${n} produtos do mesmo período`
}

function reasonFor(c: CriterionResult, item: ScoreInput, n: number): ScoreReason {
  if (c.score === null) {
    return { criterion: c.key, tone: 'unknown', text: `${UNKNOWN_TEXT[c.key]} O peso foi redistribuído.` }
  }
  const tone = toneFor(c.score)
  const rel = relative(c.score, n)
  const e = item.entry
  const ind = (k: string) => c.indicators.find((i) => i.key === k)!
  let text: string
  switch (c.key) {
    case 'growth': {
      if (e.growth10xOrMore === true) text = `Faturamento cresceu 10x ou mais em relação ao período anterior (${rel}).`
      else {
        const g = ind('growthPct').value!
        text =
          g < 0
            ? `Faturamento recuou ${fmtDec.format(Math.abs(g))}% em relação ao período anterior (${rel}).`
            : `Faturamento variou ${signedPct(g)} em relação ao período anterior (${rel}).`
      }
      break
    }
    case 'video': {
      const rev = ind('videoRevenue')
      const share = ind('videoShare')
      const parts = [rev.value !== null && `${rev.display} gerados por vídeos`, share.value !== null && `${share.display} do faturamento`]
        .filter(Boolean)
        .join(', ')
      text =
        tone === 'negative'
          ? `Vídeos têm papel pequeno nas vendas: ${parts} (${rel}).`
          : `${parts.charAt(0).toUpperCase()}${parts.slice(1)} (${rel}).`
      break
    }
    case 'commission': {
      const pct = ind('commissionPct')
      const earn = ind('earningPerSale')
      const detail = [pct.value !== null && `comissão de ${pct.display}`, earn.value !== null && `${earn.display} estimados por venda`]
        .filter(Boolean)
        .join(', ')
      text = `${detail.charAt(0).toUpperCase()}${detail.slice(1)} (${rel}).`
      break
    }
    case 'demand': {
      const upc = ind('unitsPerCreator')
      const base = `${upc.display} unidades por criador (${fmtInt.format(e.estimatedUnits ?? 0)} un. ÷ ${fmtInt.format(e.creators ?? 0)} criadores)`
      text =
        tone === 'positive'
          ? `${base}: demanda alta para a concorrência atual, ${rel}.`
          : tone === 'negative'
            ? `${base}: muitos criadores disputam as vendas, ${rel}.`
            : `${base}, ${rel}.`
      break
    }
    case 'reputation': {
      const rating = ind('rating')
      const reviews = ind('reviews')
      text =
        rating.value !== null
          ? `Nota ${rating.display} com ${reviews.display} avaliações (${rel}).`
          : `Anúncio com ${reviews.display} avaliações e sem nota média (${rel}).`
      break
    }
  }
  return { criterion: c.key, tone, text }
}

const TONE_ORDER: Record<ReasonTone, number> = { positive: 0, neutral: 1, negative: 2, unknown: 3 }

/* ------------------------------------------------------------------ */
/* Scoring                                                              */
/* ------------------------------------------------------------------ */

function scoreWindow(items: ScoreInput[]): Map<string, GarimpoScore> {
  const raws = items.map(rawIndicators)
  const populations = new Map<string, number[]>()
  for (const raw of raws) {
    for (const list of Object.values(raw)) {
      for (const ind of list) {
        if (ind.value === null) continue
        const pop = populations.get(ind.key) ?? []
        pop.push(ind.value)
        populations.set(ind.key, pop)
      }
    }
  }

  const result = new Map<string, GarimpoScore>()
  items.forEach((item, idx) => {
    const raw = raws[idx]
    const partial: Omit<CriterionResult, 'effectiveWeight'>[] = CRITERIA.map((def) => {
      const indicators: ScoreIndicator[] = raw[def.key].map((ind) => ({
        ...ind,
        percentile: ind.value === null ? null : percentileOf(ind.value, populations.get(ind.key) ?? []),
      }))
      const valid = indicators.filter((i) => i.percentile !== null).map((i) => i.percentile!)
      const score = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null
      let note: string | null = null
      if (def.key === 'demand' && item.entry.creators === 0 && score !== null)
        note = 'Nenhum criador registrado; considerado como 1 criador para evitar divisão por zero.'
      if (def.key === 'growth' && item.entry.growth10xOrMore === true)
        note = `Crescimento sinalizado como 10x ou mais; tratado como ${fmtInt.format(TEN_X_GROWTH_PCT)}% para comparação.`
      return { key: def.key, label: def.label, weight: def.weight, score, indicators, note }
    })

    const availableWeight = partial.reduce((s, c) => s + (c.score === null ? 0 : c.weight), 0)
    const totalWeight = CRITERIA.reduce((s, c) => s + c.weight, 0)
    const coverage = availableWeight / totalWeight
    const weighted =
      availableWeight > 0
        ? partial.reduce((s, c) => s + (c.score === null ? 0 : c.score * c.weight), 0) / availableWeight
        : null

    const criteria: CriterionResult[] = partial.map((c) => ({
      ...c,
      effectiveWeight: c.score === null || availableWeight === 0 ? null : (c.weight / availableWeight) * 100,
    }))

    const sufficient = coverage >= MIN_COVERAGE - 1e-9 && weighted !== null
    const score = sufficient ? Math.round(weighted) : null
    const tier = score === null ? null : tierFor(score)
    const reasons = criteria
      .map((c) => reasonFor(c, item, items.length))
      .sort((a, b) => {
        const t = TONE_ORDER[a.tone] - TONE_ORDER[b.tone]
        if (t !== 0) return t
        const sa = criteria.find((c) => c.key === a.criterion)!.score ?? 0
        const sb = criteria.find((c) => c.key === b.criterion)!.score ?? 0
        return a.tone === 'negative' ? sa - sb : sb - sa
      })

    result.set(item.product.id, {
      windowDays: item.entry.windowDays,
      status: sufficient ? 'scored' : 'insufficient',
      score,
      partialScore: weighted === null ? null : Math.round(weighted),
      tier: tier?.key ?? null,
      tierLabel: tier?.label ?? INSUFFICIENT_LABEL,
      coverage,
      criteria,
      reasons,
      populationSize: items.length,
    })
  })
  return result
}

/**
 * Scores every item, grouping by analysis window so 7 and 30-day metrics are
 * never compared with each other. Returns the items with `score` attached in
 * their original order. Pure and deterministic: same catalog, same scores.
 */
export function scoreRankedProducts<T extends ScoreInput>(items: T[]): (T & { score: GarimpoScore })[] {
  const byWindow = new Map<number, T[]>()
  for (const item of items) {
    const list = byWindow.get(item.entry.windowDays) ?? []
    list.push(item)
    byWindow.set(item.entry.windowDays, list)
  }
  const scores = new Map<number, Map<string, GarimpoScore>>()
  for (const [days, list] of byWindow) scores.set(days, scoreWindow(list))
  return items.map((item) => ({ ...item, score: scores.get(item.entry.windowDays)!.get(item.product.id)! }))
}
