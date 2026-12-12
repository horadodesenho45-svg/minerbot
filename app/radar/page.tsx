import type { Metadata } from 'next'
import { PageHeader } from '@/components/page-header'
import { ProductExplorer } from '@/components/explorer/product-explorer'
import { OpportunitySections } from '@/components/score/opportunity-sections'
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
              }. Ordenado pelo Garimpo Score.`
            : 'Radar não disponível.'
        }
      />
      <OpportunitySections items={items} />
      <h2 className="pt-2 text-sm font-medium text-foreground">Todos os produtos do radar</h2>
      <ProductExplorer datasets={{ 7: items }} defaultPeriod={7} lockPeriod defaultSort="score" />
    </>
  )
}
