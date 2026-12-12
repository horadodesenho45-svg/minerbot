import 'server-only'
import raw from '@/data/catalogo-tiktok-shop-br.json'
import { translateCategory } from '../categories'
import type {
  CatalogMeta,
  CatalogRepository,
  CategoryTotal,
  DataWindow,
  Product,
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

function toProduct(r: RawRecord): Product {
  const category = str(r.category) ?? ''
  return {
    id: id(r.id),
    name: str(r.name) ?? 'Não disponível',
    category,
    categoryLabel: translateCategory(category),
    launchDate: str(r.launch_date),
    tiktokUrl: str(r.tiktok_url),
    imageUrl: str(r.image_url),
    description: str(r.description),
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
