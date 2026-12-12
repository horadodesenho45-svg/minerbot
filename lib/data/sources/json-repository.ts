import 'server-only'
import raw from '@/data/catalogo-garimpo-completo.json'
import { translateCategory } from '../categories'
import type {
  CatalogMeta,
  CatalogRepository,
  CategoryTotal,
  DataWindow,
  EnrichmentMeta,
  Product,
  ProductEnrichment,
  ProductVariant,
  RankingEntry,
  RankingType,
  WindowDays,
} from '../types'

type RawRecord = Record<string, unknown>

const num = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null
const str = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : null)
const bool = (v: unknown): boolean | null => (typeof v === 'boolean' ? v : null)
/** IDs must stay strings; coercing numbers would lose precision. */
const id = (v: unknown): string => (typeof v === 'string' ? v : String(v))

function toWindow(v: unknown): DataWindow | null {
  if (!v || typeof v !== 'object') return null
  const w = v as RawRecord
  const days = num(w.days)
  const start = str(w.start)
  const end = str(w.end)
  return days && start && end ? { days, start, end } : null
}

function toVariant(v: unknown): ProductVariant | null {
  if (!v || typeof v !== 'object') return null
  const r = v as RawRecord
  const options = str(r.options)
  if (!options) return null
  return {
    skuId: id(r.skuId),
    options,
    price: num(r.price),
    listPrice: num(r.listPrice),
    discountPercent: num(r.discountPercent),
    stock: num(r.stock),
    available: bool(r.available),
  }
}

function toEnrichment(v: unknown): ProductEnrichment | null {
  if (!v || typeof v !== 'object') return null
  const r = v as RawRecord
  const range = Array.isArray(r.priceRange) ? r.priceRange.map(num) : null
  const specs =
    r.specifications && typeof r.specifications === 'object'
      ? Object.entries(r.specifications as RawRecord)
          // Brand is presented separately with its verification status.
          .filter(([label]) => label.toLowerCase() !== 'brand')
          .map(([label, value]) => ({ label, value: str(value) }))
          .filter((s): s is { label: string; value: string } => s.value !== null)
      : []
  return {
    source: str(r.source) ?? 'Apify',
    scrapedAt: str(r.scrapedAt),
    title: str(r.title),
    price: num(r.price),
    listPrice: num(r.listPrice),
    discountPercent: num(r.discountPercent),
    priceRange: range && range.length === 2 && range[0] !== null && range[1] !== null ? [range[0], range[1]] : null,
    url: str(r.url),
    seller: str(r.seller),
    listingSoldCount: num(r.sold),
    rating: num(r.rating),
    reviewsCount: num(r.reviewsCount),
    stock: num(r.stock),
    variants: Array.isArray(r.variants)
      ? r.variants.map(toVariant).filter((x): x is ProductVariant => x !== null)
      : [],
    specifications: specs,
    brandFromSpecifications: str(r.brand_from_specifications),
    brandListed: str(r.brand),
    brandConflict: r.brand_conflict === true,
    categoryPath: Array.isArray(r.categories) ? r.categories.map(str).filter((c): c is string => c !== null) : [],
    error: str(r.error),
  }
}

function toProduct(r: RawRecord): Product {
  const category = str(r.category) ?? ''
  const imageUrl = str(r.image_url)
  const gallery = Array.isArray(r.image_urls) ? r.image_urls.map(str).filter((u): u is string => u !== null) : []
  const imageUrls = [...new Set(imageUrl ? [imageUrl, ...gallery] : gallery)]
  const details = r.product_details as RawRecord | undefined
  const available = details ? bool(details.available) : null
  return {
    id: id(r.id),
    name: str(r.name) ?? 'Não disponível',
    category,
    categoryLabel: translateCategory(category),
    launchDate: str(r.launch_date),
    tiktokUrl: str(r.tiktok_url),
    imageUrl: imageUrl ?? imageUrls[0] ?? null,
    imageUrls,
    description: str(r.description),
    availability: available === true ? 'available' : available === false ? 'unavailable' : 'unknown',
    enrichment: toEnrichment(details),
  }
}

function toEntry(r: RawRecord): RankingEntry | null {
  const windowDays = num(r.window_days)
  const ranking = str(r.ranking)
  if ((windowDays !== 7 && windowDays !== 30) || (ranking !== 'bestsellers' && ranking !== 'rising')) {
    return null
  }
  return {
    productId: id(r.product_id),
    ranking: ranking as RankingType,
    rank: num(r.rank) ?? 0,
    windowDays: windowDays as WindowDays,
    windowStart: str(r.window_start) ?? '',
    windowEnd: str(r.window_end) ?? '',
    retrievedOn: str(r.retrieved_on) ?? '',
    avgPriceBrl: num(r.avg_price_brl),
    estimatedRevenueBrl: num(r.estimated_revenue_brl),
    estimatedUnits: num(r.estimated_units),
    growthPct: num(r.growth_pct),
    growth10xOrMore: bool(r.growth_10x_or_more),
    commissionPct: num(r.commission_pct),
    creators: num(r.creators),
    videoRevenueBrl: num(r.video_revenue_brl),
    liveRevenueBrl: num(r.live_revenue_brl),
    showcaseRevenueBrl: num(r.showcase_revenue_brl),
    addedRevenueBrl: num(r.added_revenue_brl),
    isNew: bool(r.is_new),
  }
}

const data = raw as unknown as RawRecord

const products: Product[] = ((data.products as RawRecord[]) ?? []).map(toProduct)
const productIndex = new Map(products.map((p) => [p.id, p]))
const entries: RankingEntry[] = ((data.rankings as RawRecord[]) ?? [])
  .map(toEntry)
  .filter((e): e is RankingEntry => e !== null)
  .sort((a, b) => a.rank - b.rank)

const meta: CatalogMeta = {
  source: str(data.source) ?? 'Não disponível',
  market: str(data.market) ?? 'BR',
  currency: str(data.currency) ?? 'BRL',
  usageNote: str(data.usage_note) ?? '',
  retrievedOn: str(data.retrieved_on) ?? '',
  dataEnd: str(data.data_end) ?? '',
  categoryWindow: toWindow(data.category_window) ?? { days: 7, start: '', end: '' },
  risingPriorWindow: toWindow(data.rising_prior_window),
  enrichment: toEnrichmentMeta(),
}

function toEnrichmentMeta(): EnrichmentMeta | null {
  const summary = (data.enrichment_summary as RawRecord | undefined) ?? null
  const scraped = products
    .map((p) => p.enrichment?.scrapedAt?.slice(0, 10) ?? null)
    .filter((d): d is string => d !== null)
    .sort()
  if (!summary && scraped.length === 0) return null
  return {
    source: products.find((p) => p.enrichment)?.enrichment?.source ?? 'Apify',
    scrapedOn: scraped.at(-1) ?? null,
    note: str(data.enrichment_note),
    queried: summary ? num(summary.queried) : null,
    ok: summary ? num(summary.ok) : null,
    notFound: summary ? num(summary.not_found) : null,
    available: summary ? num(summary.available) : null,
    unavailable: summary ? num(summary.unavailable) : null,
  }
}

const categoryTotals: CategoryTotal[] = ((data.category_totals as RawRecord[]) ?? []).map((c) => {
  const category = str(c.category) ?? ''
  return {
    category,
    categoryLabel: translateCategory(category),
    revenue: num(c.revenue),
    growth: num(c.growth),
    shops: num(c.shops),
    videoRevenue: num(c.videoRevenue),
    liveRevenue: num(c.liveRevenue),
    showcaseRevenue: num(c.showcaseRevenue),
  }
})

export const jsonCatalogRepository: CatalogRepository = {
  async getMeta() {
    return meta
  },
  async getProducts() {
    return products
  },
  async getProductById(productId) {
    return productIndex.get(productId) ?? null
  },
  async getRankingEntries(windowDays) {
    return entries.filter((e) => e.windowDays === windowDays)
  },
  async getRankingEntriesForProduct(productId) {
    return entries.filter((e) => e.productId === productId)
  },
  async getCategoryTotals() {
    return categoryTotals
  },
}

export { productIndex }
