import 'server-only'
import { jsonCatalogRepository } from './sources/json-repository'
import type {
  CatalogRepository,
  DashboardSummary,
  DataWindow,
  Product,
  ProductDetail,
  RankedProduct,
  RankingEntry,
  WindowDays,
} from './types'

/** Replace with a Supabase/API-backed repository in a future stage. */
const repository: CatalogRepository = jsonCatalogRepository

function earningPerSale(entry: RankingEntry): number | null {
  if (entry.avgPriceBrl === null || entry.commissionPct === null) return null
  return (entry.avgPriceBrl * entry.commissionPct) / 100
}

function join(entries: RankingEntry[], products: Product[]): RankedProduct[] {
  const index = new Map(products.map((p) => [p.id, p]))
  return entries.flatMap((entry) => {
    const product = index.get(entry.productId)
    return product ? [{ product, entry, earningPerSaleBrl: earningPerSale(entry) }] : []
  })
}

function isGrowing(e: RankingEntry): boolean {
  return e.growth10xOrMore === true || (e.growthPct !== null && e.growthPct > 0)
}

function windowOf(entries: RankingEntry[]): DataWindow | null {
  const first = entries[0]
  return first ? { days: first.windowDays, start: first.windowStart, end: first.windowEnd } : null
}

export const catalogService = {
  getMeta: () => repository.getMeta(),
  getCategoryTotals: () => repository.getCategoryTotals(),

  async getRankedProducts(windowDays: WindowDays): Promise<RankedProduct[]> {
    const [entries, products] = await Promise.all([
      repository.getRankingEntries(windowDays),
      repository.getProducts(),
    ])
    return join(entries, products)
  },

  async getProductDetail(id: string): Promise<ProductDetail | null> {
    const product = await repository.getProductById(id)
    if (!product) return null
    const entries = await repository.getRankingEntriesForProduct(id)
    return {
      product,
      rankings: entries
        .sort((a, b) => b.windowDays - a.windowDays)
        .map((entry) => ({ product, entry, earningPerSaleBrl: earningPerSale(entry) })),
    }
  },

  async getDashboardSummary(): Promise<DashboardSummary> {
    const [products, e30, e7] = await Promise.all([
      repository.getProducts(),
      repository.getRankingEntries(30),
      repository.getRankingEntries(7),
    ])
    const bestsellers = e30.filter((e) => e.ranking === 'bestsellers')
    const rising = e7.filter((e) => e.ranking === 'rising')
    return {
      totalProducts: products.length,
      totalRankingRecords: e30.length + e7.length,
      top50Revenue30d: bestsellers
        .slice(0, 50)
        .reduce((sum, e) => sum + (e.estimatedRevenueBrl ?? 0), 0),
      bestsellersCount: Math.min(bestsellers.length, 50),
      growingCount7d: rising.filter(isGrowing).length,
      risingCount7d: rising.length,
      growingCount30d: bestsellers.filter(isGrowing).length,
      categoriesCount: new Set(products.map((p) => p.category).filter(Boolean)).size,
      window30: windowOf(bestsellers),
      window7: windowOf(rising),
    }
  },
}
