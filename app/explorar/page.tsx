import type { Metadata } from 'next'
import { PageHeader } from '@/components/page-header'
import { ProductExplorer } from '@/components/explorer/product-explorer'
import { catalogService } from '@/lib/data/catalog-service'

export const metadata: Metadata = { title: 'Explorar produtos' }

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>
}) {
  const { q } = await searchParams
  const query = (Array.isArray(q) ? q[0] : q)?.slice(0, 120) ?? ''
  const [d30, d7] = await Promise.all([
    catalogService.getRankedProducts(30),
    catalogService.getRankedProducts(7),
  ])
  return (
    <>
      <PageHeader
        title="Explorar produtos"
        description="Pesquise, filtre e compare todos os produtos do catálogo por período, faturamento, comissão e crescimento."
      />
      <ProductExplorer key={query} datasets={{ 30: d30, 7: d7 }} initialQuery={query} />
    </>
  )
}
