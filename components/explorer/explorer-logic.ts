import type { RankedProduct } from '@/lib/data/types'

export type SortKey =
  | 'rank'
  | 'score'
  | 'revenue'
  | 'units'
  | 'price'
  | 'commission'
  | 'growth'
  | 'creators'
  | 'earning'

export const SORT_LABELS: Record<SortKey, string> = {
  rank: 'Posição no ranking',
  score: 'Garimpo Score',
  revenue: 'Faturamento estimado',
  units: 'Unidades vendidas',
  price: 'Preço médio',
  commission: 'Comissão',
  growth: 'Crescimento',
  creators: 'Criadores',
  earning: 'Ganho por venda',
}

export interface Filters {
  query: string
  category: string
  minPrice: string
  maxPrice: string
  minRevenue: string
  minUnits: string
  minCommission: string
  minGrowth: string
  minCreators: string
  minScore: string
  /** 'all' | ScoreTier | 'insufficient' */
  tier: string
}

export const EMPTY_FILTERS: Filters = {
  minScore: '',
  tier: 'all',
  query: '',
  category: 'all',
  minPrice: '',
  maxPrice: '',
  minRevenue: '',
  minUnits: '',
  minCommission: '',
  minGrowth: '',
  minCreators: '',
}

const toNum = (v: string): number | null => {
  if (v.trim() === '') return null
  const n = Number(v.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

/** 10x+ products are treated as at least 1000% for filtering/sorting. */
export function growthValue(p: RankedProduct): number | null {
  if (p.entry.growth10xOrMore) return Math.max(p.entry.growthPct ?? 0, 1000)
  return p.entry.growthPct
}

function sortValue(p: RankedProduct, key: SortKey): number | null {
  const e = p.entry
  switch (key) {
    case 'rank':
      return e.rank
    case 'score':
      return p.score.score
    case 'revenue':
      return e.estimatedRevenueBrl
    case 'units':
      return e.estimatedUnits
    case 'price':
      return e.avgPriceBrl
    case 'commission':
      return e.commissionPct
    case 'growth':
      return growthValue(p)
    case 'creators':
      return e.creators
    case 'earning':
      return p.earningPerSaleBrl
  }
}

const normalize = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function passesMin(value: number | null, min: number | null) {
  return min === null || (value !== null && value >= min)
}

export function applyFilters(items: RankedProduct[], f: Filters): RankedProduct[] {
  const q = normalize(f.query.trim())
  const minPrice = toNum(f.minPrice)
  const maxPrice = toNum(f.maxPrice)
  const minRevenue = toNum(f.minRevenue)
  const minUnits = toNum(f.minUnits)
  const minCommission = toNum(f.minCommission)
  const minGrowth = toNum(f.minGrowth)
  const minCreators = toNum(f.minCreators)
  const minScore = toNum(f.minScore)

  return items.filter((p) => {
    const e = p.entry
    if (!passesMin(p.score.score, minScore)) return false
    if (f.tier === 'insufficient' && p.score.status !== 'insufficient') return false
    if (f.tier !== 'all' && f.tier !== 'insufficient' && p.score.tier !== f.tier) return false
    if (q && !normalize(`${p.product.name} ${p.product.categoryLabel}`).includes(q)) return false
    if (f.category !== 'all' && p.product.category !== f.category) return false
    if (!passesMin(e.avgPriceBrl, minPrice)) return false
    if (maxPrice !== null && (e.avgPriceBrl === null || e.avgPriceBrl > maxPrice)) return false
    if (!passesMin(e.estimatedRevenueBrl, minRevenue)) return false
    if (!passesMin(e.estimatedUnits, minUnits)) return false
    if (!passesMin(e.commissionPct, minCommission)) return false
    if (!passesMin(growthValue(p), minGrowth)) return false
    if (!passesMin(e.creators, minCreators)) return false
    return true
  })
}

/** Null values always sink to the bottom regardless of direction. */
export function applySort(items: RankedProduct[], key: SortKey, dir: 'asc' | 'desc') {
  return [...items].sort((a, b) => {
    const va = sortValue(a, key)
    const vb = sortValue(b, key)
    if (va === null && vb === null) return 0
    if (va === null) return 1
    if (vb === null) return -1
    return dir === 'asc' ? va - vb : vb - va
  })
}

export function countActiveFilters(f: Filters) {
  return (Object.keys(f) as (keyof Filters)[]).filter(
    (k) => k !== 'query' && f[k] !== EMPTY_FILTERS[k],
  ).length
}
