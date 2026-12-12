import type { Metadata } from 'next'
import { PageHeader } from '@/components/page-header'
import { FavoritesList } from '@/components/favorites-list'
import { catalogService } from '@/lib/data/catalog-service'

export const metadata: Metadata = { title: 'Favoritos' }

export default async function FavoritesPage() {
  const [d30, d7] = await Promise.all([
    catalogService.getRankedProducts(30),
    catalogService.getRankedProducts(7),
  ])
  return (
    <>
      <PageHeader
        title="Favoritos"
        description="Produtos que você marcou para acompanhar. Salvos apenas neste navegador durante o protótipo."
      />
      <FavoritesList items={[...d30, ...d7]} />
    </>
  )
}
