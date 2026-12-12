import 'server-only'
import { catalogService } from '../data/catalog-service'
import { toStudioCatalog, type StudioCatalogItem } from './catalog-bridge'

export async function loadStudioCatalog(): Promise<StudioCatalogItem[]> {
  const [products, ranked30, ranked7] = await Promise.all([
    catalogService.getProducts(),
    catalogService.getRankedProducts(30),
    catalogService.getRankedProducts(7),
  ])
  return toStudioCatalog(products, ranked30, ranked7)
}
