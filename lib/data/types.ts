import type { GarimpoScore } from '../score/garimpo-score'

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
  enrichment: EnrichmentMeta | null
}

export interface EnrichmentMeta {
  source: string
  /** ISO date (YYYY-MM-DD) of the most recent listing snapshot. */
  scrapedOn: string | null
  note: string | null
  queried: number | null
  ok: number | null
  notFound: number | null
  available: number | null
  unavailable: number | null
}

export type Availability = 'available' | 'unavailable' | 'unknown'

export interface ProductVariant {
  skuId: string
  options: string
  price: number | null
  listPrice: number | null
  discountPercent: number | null
  stock: number | null
  available: boolean | null
}

/**
 * Listing snapshot collected from the TikTok Shop page (Apify).
 * Kept apart from the TokConnect ranking metrics: `price` is the price seen at
 * scrape time, not the historical average, and `listingSoldCount` has no
 * confirmed period, so it must never be shown as 7/30-day sales.
 */
export interface ProductEnrichment {
  source: string
  scrapedAt: string | null
  title: string | null
  price: number | null
  listPrice: number | null
  discountPercent: number | null
  priceRange: [number, number] | null
  url: string | null
  seller: string | null
  listingSoldCount: number | null
  rating: number | null
  reviewsCount: number | null
  stock: number | null
  variants: ProductVariant[]
  specifications: { label: string; value: string }[]
  /** Brand as declared in the listing specifications. */
  brandFromSpecifications: string | null
  /** Brand field returned by the scraper; may contradict the specifications. */
  brandListed: string | null
  brandConflict: boolean
  categoryPath: string[]
  error: string | null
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
  /** Deduplicated gallery, cover image first. */
  imageUrls: string[]
  description: string | null
  availability: Availability
  enrichment: ProductEnrichment | null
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
  /** Garimpo Score relative to products of the same window. */
  score: GarimpoScore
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
