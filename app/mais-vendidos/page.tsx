import type { Metadata } from 'next'
import { PageHeader } from '@/components/page-header'
import { ProductExplorer } from '@/components/explorer/product-explorer'
import { catalogService } from '@/lib/data/catalog-service'
import { formatRange } from '@/lib/format'

export const metadata: Metadata = { title: 'Produtos mais vendidos' }

export default async function BestsellersPage() {
  const items = await catalogService.getRankedProducts(30)
  const e = items[0]?.entry
  return (
    <>
      <PageHeader
        title="Produtos mais vendidos"
        description={
          e
            ? `Ranking de ${e.windowDays} dias (${formatRange(e.windowStart, e.windowEnd)}) por faturamento estimado no TikTok Shop Brasil.`
            : 'Ranking não disponível.'
        }
      />
      <ProductExplorer datasets={{ 30: items }} defaultPeriod={30} lockPeriod />
    </>
  )
}
