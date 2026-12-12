export type RankingType = 'bestsellers' | 'rising'
export type WindowDays = 7 | 30

export interface DataWindow {
  days: number
  start: string
  end: string
}

export interface CatalogMeta {
  source: string
  market: string
  currency: string
  usageNote: string
  retrievedOn: string
  dataEnd: string
  categoryWindow: DataWindow
  risingPriorWindow: DataWindow | null
}

export interface Product {
  /** Always a string: TikTok IDs exceed Number.MAX_SAFE_INTEGER. */
  id: string
  name: string
  category: string
  categoryLabel: string
  launchDate: string | null
  tiktokUrl: string | null
  imageUrl: string | null
  description: string | null
}

export interface RankingEntry {
  productId: string
  ranking: RankingType
  rank: number
  windowDays: WindowDays
  windowStart: string
  windowEnd: string
  retrievedOn: string
  avgPriceBrl: number | null
  estimatedRevenueBrl: number | null
  estimatedUnits: number | null
  growthPct: number | null
  growth10xOrMore: boolean | null
  commissionPct: number | null
  creators: number | null
  videoRevenueBrl: number | null
  liveRevenueBrl: number | null
  showcaseRevenueBrl: number | null
  addedRevenueBrl: number | null
  isNew: boolean | null
}

export interface RankedProduct {
  product: Product
  entry: RankingEntry
  /** avg price × commission %; null when either input is unavailable. */
  earningPerSaleBrl: number | null
}

export interface CategoryTotal {
  category: string
  categoryLabel: string
  revenue: number | null
  growth: number | null
  shops: number | null
  videoRevenue: number | null
  liveRevenue: number | null
  showcaseRevenue: number | null
}

export interface ProductDetail {
  product: Product
  rankings: RankedProduct[]
}

export interface DashboardSummary {
  totalProducts: number
  totalRankingRecords: number
  top50Revenue30d: number
  bestsellersCount: number
  growingCount7d: number
  risingCount7d: number
  growingCount30d: number
  categoriesCount: number
  window30: DataWindow | null
  window7: DataWindow | null
}

/**
 * Contract every data source must implement. Swap the JSON implementation
 * for a Supabase or HTTP-backed one without touching the UI.
 */
export interface CatalogRepository {
  getMeta(): Promise<CatalogMeta>
  getProducts(): Promise<Product[]>
  getProductById(id: string): Promise<Product | null>
  getRankingEntries(windowDays: WindowDays): Promise<RankingEntry[]>
  getRankingEntriesForProduct(id: string): Promise<RankingEntry[]>
  getCategoryTotals(): Promise<CategoryTotal[]>
}
