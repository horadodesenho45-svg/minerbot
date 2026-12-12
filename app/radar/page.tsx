import type { Metadata } from 'next'
import { PageHeader } from '@/components/page-header'
import { ProductExplorer } from '@/components/explorer/product-explorer'
import { catalogService } from '@/lib/data/catalog-service'
import { formatRange } from '@/lib/format'

export const metadata: Metadata = { title: 'Radar de oportunidades' }

export default async function RadarPage() {
  const [items, meta] = await Promise.all([catalogService.getRankedProducts(7), catalogService.getMeta()])
  const e = items[0]?.entry
  const prior = meta.risingPriorWindow
  return (
    <>
      <PageHeader
        title="Radar de oportunidades"
        description={
          e
            ? `Produtos em alta nos últimos ${e.windowDays} dias (${formatRange(e.windowStart, e.windowEnd)})${
                prior ? `, comparados a ${formatRange(prior.start, prior.end)}` : ''
              }. Ordenado pelo crescimento estimado.`
            : 'Radar não disponível.'
        }
      />
      <ProductExplorer datasets={{ 7: items }} defaultPeriod={7} lockPeriod defaultSort="growth" />
    </>
  )
}
