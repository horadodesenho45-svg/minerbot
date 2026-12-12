import type { Product, RankedProduct } from '../data/types'
import type { StudioProduct } from './types'

/** Serializable catalog snapshot passed from the server to the Studio UI. */
export interface StudioCatalogItem {
  id: string
  name: string
  categoryLabel: string
  imageUrl: string | null
  imageUrls: string[]
  description: string | null
  /** Listing price at scrape time, falling back to the ranking average. */
  price: number | null
  priceSource: 'listing' | 'ranking-average' | null
  commissionPct: number | null
  scoreValue: number | null
  scoreLabel: string | null
  availability: Product['availability']
}

/** Prefers the 30-day ranking (broader context) for commission and score. */
export function toStudioCatalog(products: Product[], ranked30: RankedProduct[], ranked7: RankedProduct[]): StudioCatalogItem[] {
  const byId = new Map<string, RankedProduct>()
  for (const r of ranked7) byId.set(r.product.id, r)
  for (const r of ranked30) byId.set(r.product.id, r)

  return products
    .map((p) => {
      const r = byId.get(p.id)
      const listingPrice = p.enrichment?.price ?? null
      const avg = r?.entry.avgPriceBrl ?? null
      return {
        id: p.id,
        name: p.name,
        categoryLabel: p.categoryLabel,
        imageUrl: p.imageUrl,
        imageUrls: p.imageUrls,
        description: p.description,
        price: listingPrice ?? avg,
        priceSource: listingPrice !== null ? 'listing' : avg !== null ? 'ranking-average' : null,
        commissionPct: r?.entry.commissionPct ?? null,
        scoreValue: r?.score.score ?? null,
        scoreLabel: r?.score.tierLabel ?? null,
        availability: p.availability,
      } satisfies StudioCatalogItem
    })
    .sort((a, b) => (b.scoreValue ?? -1) - (a.scoreValue ?? -1))
}

export function catalogItemToStudioProduct(item: StudioCatalogItem): StudioProduct {
  return {
    source: 'catalog',
    catalogId: item.id,
    name: item.name,
    description: item.description,
    price: item.price,
    commissionPct: item.commissionPct,
    scoreValue: item.scoreValue,
    scoreLabel: item.scoreLabel,
    categoryLabel: item.categoryLabel,
    images: item.imageUrls.map((url, index) => ({
      id: `img_${index}`,
      url,
      origin: 'catalog' as const,
      selected: index < 3,
    })),
    imageRightsConfirmed: false,
  }
}

export function emptyManualProduct(): StudioProduct {
  return {
    source: 'manual',
    catalogId: null,
    name: '',
    description: null,
    price: null,
    commissionPct: null,
    scoreValue: null,
    scoreLabel: null,
    categoryLabel: null,
    images: [],
    imageRightsConfirmed: false,
  }
}
